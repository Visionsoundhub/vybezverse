// 2ο email: 3 μέρες μετά το δωρεάν beat, μία φορά στον καθένα. Σχέδιο και κείμενα: src/emails/second.js.
// Το καλεί το /api/vmt-reminders (κάθε μέρα 10:00). Δεν φεύγει όσο τρέχει η προσφορά συνδρομητών, ούτε σε όποιον διαγράφηκε ή αγόρασε ήδη το beat.
import beatsData from '../data/beats.json';
import { SECOND, SECOND_IMG } from '../emails/second.js';
import { beatBySlug, currentSlug, slugOf, subscriberOfferActive } from '../data/vmtPricing';
import { unsubSig } from './welcomeMail.js';

const SITE = 'https://blackvybez.gr';
const START = Date.parse('2026-12-24T00:00:00+02:00'); // όσοι πήραν δωρεάν beat πιο πριν δεν το παίρνουν
const DAY = 864e5;
const WAIT = 2.5 * DAY; // η δουλειά τρέχει μία φορά τη μέρα, άρα φτάνει 2,5 με 3,5 μέρες μετά
const MAX = 12;         // τόσα σε κάθε τρέξιμο, τα υπόλοιπα την επόμενη μέρα
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const img = (b) => (SECOND_IMG.includes(slugOf(b.title)) ? `${SITE}/assets/email/second/${slugOf(b.title)}.jpg` : SITE + b.cover);
const fill = (html, map) => html.replace(/\{\{([A-Z]+)\}\}/g, (all, k) => (k in map ? map[k] : all));

// 3 beats με τα περισσότερα κοινά tags, σε ισοπαλία το πιο κοντινό tempo.
export function likeBeats(beat, all = beatsData.beatslist) {
  const common = (b) => (b.tags || []).filter((t) => (beat.tags || []).includes(t)).length;
  const gap = (b) => Math.abs(Number(b.bpm) - Number(beat.bpm));
  return all.filter((b) => b.status === 'available' && b.title !== beat.title).sort((a, b) => common(b) - common(a) || gap(a) - gap(b)).slice(0, 3);
}

export async function secondMail(env, beat, lang, contactId) {
  const l = lang === 'en' ? 'en' : 'el';
  const t = SECOND[l];
  const unsub = `${SITE}/api/vmt-unsub?c=${encodeURIComponent(contactId)}&s=${await unsubSig(env, contactId)}${l === 'en' ? '&l=en' : ''}`;
  const cards = likeBeats(beat).map((b) => fill(t.card, { CS: slugOf(b.title), CIMG: img(b), CN: esc(b.title), CG: esc((b.tags || [''])[0]), CB: esc(b.bpm) })).join('\n');
  return {
    subject: fill(t.subject, { T: beat.title }),
    html: fill(t.html, { T: esc(beat.title), S: slugOf(beat.title), IMG: img(beat), CARDS: cards, UNSUBSCRIBE: esc(unsub) }),
    headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

// Ποιοι είναι στη σειρά τους. rows: { name, email, beat, lang, at, done }. bought: Set με «email|slug».
export function dueRows(rows, bought, now) {
  if (subscriberOfferActive(new Date(now))) return [];
  const seen = new Set(rows.filter((r) => r.done).map((r) => r.email));
  const out = [];
  for (const r of [...rows].sort((a, b) => a.at - b.at)) {
    if (!r.email || seen.has(r.email) || !(r.at >= START) || now - r.at < WAIT) continue;
    const beat = beatBySlug(r.beat);
    if (!beat || beat.status !== 'available' || bought.has(`${r.email}|${currentSlug(r.beat)}`)) continue;
    seen.add(r.email);
    out.push({ ...r, beat });
  }
  return out;
}

const resend = (env, method, path, body, extra) => fetch(`https://api.resend.com${path}`, {
  method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}`, ...extra }, body: body ? JSON.stringify(body) : undefined,
});

async function freeRows(env, token) {
  const out = [];
  let page = '';
  do {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/vmt_free?pageSize=300${page ? `&pageToken=${page}` : ''}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(`vmt_free ${r.status}`);
    const d = await r.json();
    for (const { name, fields: f = {} } of d.documents || []) {
      out.push({ name, email: (f.email?.stringValue || '').toLowerCase(), beat: f.beat?.stringValue || '', lang: f.lang?.stringValue || 'el', at: Date.parse(f.at?.timestampValue || ''), done: !!f.secondMail?.booleanValue });
    }
    page = d.nextPageToken || '';
  } while (page);
  return out;
}

export async function sendSecond(env, email, beat, lang, contactId, key) {
  const r = await resend(env, 'POST', '/emails', { from: 'VMT Beats <beats@blackvybez.gr>', reply_to: 'support@blackvybez.gr', to: [email], ...(await secondMail(env, beat, lang, contactId)) }, key ? { 'Idempotency-Key': key } : undefined);
  if (!r.ok) throw new Error(`Resend ${r.status}`);
}

async function setDone(token, name, value) {
  const r = await fetch(`https://firestore.googleapis.com/v1/${name}?updateMask.fieldPaths=secondMail`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ fields: { secondMail: { booleanValue: value } } }),
  });
  if (!r.ok) throw new Error(`mark ${r.status}`);
}
const pause = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

export async function runSecond(env, token, licenses, { dry, now }) {
  const bought = new Set(licenses.map((l) => `${l.email.toLowerCase()}|${currentSlug(l.slug)}`));
  const rows = await freeRows(env, token);
  const due = dueRows(rows, bought, now);
  const sent = [];
  for (const r of due.slice(0, MAX)) {
    try {
      const c = await resend(env, 'GET', `/contacts/${encodeURIComponent(r.email)}`);
      if (!c.ok && c.status !== 404) throw new Error(`contact ${c.status}`);
      const contact = c.ok ? await c.json() : null;
      if (!contact?.id || contact.unsubscribed) { // έφυγε από τη λίστα: δεν ξαναρωτιέται
        if (!dry) await setDone(token, r.name, true);
        sent.push(`second παράλειψη ${r.beat.title}`);
        continue;
      }
      if (!dry) {
        // Πρώτα το σημάδι: αν δεν γραφτεί, δεν φεύγει τίποτα, για να μην το πάρει κανείς δύο φορές.
        await setDone(token, r.name, true);
        try {
          await sendSecond(env, r.email, r.beat, r.lang, contact.id, `vmt-second-${r.name.split('/').pop()}`);
        } catch (e) { await setDone(token, r.name, false); throw e; }
        await pause(700); // όριο κλήσεων του Resend
      }
      sent.push(`second ${r.lang} ${r.beat.title}`);
    } catch (e) { console.error('second mail', e.message); sent.push(`second ΛΑΘΟΣ ${e.message}`); }
  }
  return { rows: rows.length, due: due.length, sent };
}
