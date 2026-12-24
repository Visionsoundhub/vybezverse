// Αποστολές email από το Κέντρο (μόνο με Authorization: Bearer <POLAR_TOKEN>, που υπάρχει ήδη στον server και στο PC).
// GET  → λίστες με πλήθος + τα broadcasts.
// POST {action:'email', to, subject, html, at?}            → ένα email σε έναν άνθρωπο (at = προγραμματισμός)
// POST {action:'broadcast', list:'el'|'en', name, subject, html, at?} → σε ολόκληρη λίστα. Χωρίς at μένει πρόχειρο στο Resend.
// POST {action:'delete', id} → σβήνει πρόχειρο ή προγραμματισμένο broadcast · {action:'cancel', id} → ακυρώνει προγραμματισμένο email
// POST {action:'welcome', kind:'list'|'account', lang, to} → δοκιμή των αυτόματων email σε υπάρχουσα επαφή
// Στο html, το {{OFFER_KEY}} αλλάζει με το κλειδί της προσφοράς συνδρομητών.
import { json, fromStudio } from '../../src/utils/vmtServer';
import { offerKey } from '../../src/utils/offerServer';
import { sendListWelcome, sendAccountWelcome, unsubSig } from '../../src/utils/welcomeMail.js';
import { sendSecond } from '../../src/utils/secondMail.js';
import { beatBySlug } from '../../src/data/vmtPricing';
import { SEGMENTS } from '../../src/utils/resendContact.js';

const FROM = 'VMT Beats <beats@blackvybez.gr>';
const REPLY = 'support@blackvybez.gr';

const api = (env) => async (method, path, body) => {
  const r = await fetch(`https://api.resend.com${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
};
const segments = async (call) => {
  const all = (await call('GET', '/segments')).data.data || [];
  return Object.fromEntries(Object.entries(SEGMENTS).map(([k, name]) => [k, all.find((s) => s.name === name)?.id]));
};

export async function onRequestGet({ request, env }) {
  if (!(await fromStudio(request, env))) return json({ error: 'no' }, 403);
  const call = api(env);
  const ids = await segments(call);
  const lists = {};
  for (const [k, id] of Object.entries(ids)) {
    const c = id ? (await call('GET', `/contacts?segment_id=${id}&limit=100`)).data : {};
    const rows = c.data || [];
    lists[k] = { name: SEGMENTS[k], total: rows.length, active: rows.filter((x) => !x.unsubscribed).length, more: !!c.has_more, emails: rows.map((x) => x.email) };
  }
  const b = (await call('GET', '/broadcasts?limit=20')).data.data || [];
  return json({ lists, broadcasts: b.map(({ id, name, status, scheduled_at, sent_at }) => ({ id, name, status, scheduled_at, sent_at })) });
}

export async function onRequestPost({ request, env }) {
  if (!(await fromStudio(request, env))) return json({ error: 'no' }, 403);
  const o = await request.json().catch(() => ({}));
  const call = api(env);
  const html = String(o.html || '').replaceAll('{{OFFER_KEY}}', await offerKey(env));
  if (o.at && !(new Date(o.at) > new Date())) return json({ error: 'at στο παρελθόν' }, 400);
  let r;
  if (o.action === 'welcome') {
    const c = await call('GET', `/contacts/${encodeURIComponent(o.to)}`);
    return json({ unsub: `https://blackvybez.gr/api/vmt-unsub?c=${c.data.id}&s=${await unsubSig(env, c.data.id)}`, ok: o.kind === 'account' ? await sendAccountWelcome(env, o.to, o.lang) : await sendListWelcome(env, o.to, o.lang, c.data.id) });
  }
  if (o.action === 'second') { // δοκιμή του 2ου email (3 μέρες μετά το δωρεάν beat)
    const c = await call('GET', `/contacts/${encodeURIComponent(o.to)}`);
    const beat = beatBySlug(String(o.slug || ''));
    if (!beat) return json({ error: 'άγνωστο beat' }, 400);
    try { await sendSecond(env, o.to, beat, o.lang, c.data.id || '00000000-test'); return json({ ok: true }); } catch (e) { return json({ error: e.message }, 502); }
  }
  if (o.action === 'email') {
    r = await call('POST', '/emails', { from: FROM, reply_to: REPLY, to: [o.to], subject: o.subject, html, ...(o.at ? { scheduled_at: o.at } : {}) });
  } else if (o.action === 'broadcast') {
    const id = (await segments(call))[o.list];
    if (!id) return json({ error: 'άγνωστη λίστα' }, 400);
    if (!html.includes('{{{RESEND_UNSUBSCRIBE_URL}}}')) return json({ error: 'λείπει η διαγραφή' }, 400);
    r = await call('POST', '/broadcasts', { segment_id: id, from: FROM, reply_to: REPLY, name: o.name, subject: o.subject, html, ...(o.at ? { send: true, scheduled_at: o.at } : {}) });
  } else if (o.action === 'delete') r = await call('DELETE', `/broadcasts/${encodeURIComponent(o.id)}`);
  else if (o.action === 'cancel') r = await call('POST', `/emails/${encodeURIComponent(o.id)}/cancel`);
  else return json({ error: 'action;' }, 400);
  return json(r.data, r.ok ? 200 : 502);
}
