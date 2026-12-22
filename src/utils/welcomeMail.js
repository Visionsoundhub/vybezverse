// Αυτόματα email: καλωσόρισμα σε νέο συνδρομητή και σε νέο account. Κείμενα/σχέδιο: src/emails/welcome.js.
// Κανένα λάθος εδώ δεν χαλάει την εγγραφή.
import { WELCOME } from '../emails/welcome.js';
import { subscriberOfferActive } from '../data/vmtPricing';
import { offerKey } from './offerServer.js';
import { sign } from './vmtServer';

const FROM = 'VMT Beats <beats@blackvybez.gr>';
const REPLY = 'support@blackvybez.gr';
const SITE = 'https://blackvybez.gr';
const resend = (env, method, path, body) => fetch(`https://api.resend.com${path}`, {
  method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}` }, body: body ? JSON.stringify(body) : undefined,
});

// Ρωτιέται ΠΡΙΝ γραφτεί στη λίστα: true μόνο αν το Resend λέει καθαρά ότι δεν τον ξέρει. Έτσι το καλωσόρισμα φεύγει μία φορά στον καθένα.
export async function isNewContact(env, email) {
  try { return (await resend(env, 'GET', `/contacts/${encodeURIComponent(email)}`)).status === 404; } catch { return false; }
}

// Στο link μπαίνει το id της επαφής, ποτέ το email.
export const unsubSig = async (env, id) => (await sign(env.VMT_DOWNLOAD_SECRET, `unsub|${id}`)).slice(0, 22);

export async function listWelcome(env, lang, contactId, now = new Date()) {
  const t = WELCOME.list[lang === 'en' ? 'en' : 'el'];
  const unsub = `${SITE}/api/vmt-unsub?c=${encodeURIComponent(contactId)}&s=${await unsubSig(env, contactId)}${lang === 'en' ? '&l=en' : ''}`;
  let html = t.html.replaceAll('{{UNSUBSCRIBE}}', unsub.replaceAll('&', '&amp;'));
  if (subscriberOfferActive(now)) {
    const key = await offerKey(env);
    html = html.replace('<!--OFFER-->', WELCOME.offer[lang === 'en' ? 'en' : 'el']).replace(/from=mail-welcome(-wav)?/g, `$&&amp;offer=${key}`);
  } else html = html.replace('<!--OFFER-->', '');
  return { subject: t.subject, html, headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
}

async function send(env, to, mail) {
  try {
    const r = await resend(env, 'POST', '/emails', { from: FROM, reply_to: REPLY, to: [to], ...mail });
    if (!r.ok) console.error('welcome mail', r.status);
    return r.ok;
  } catch (e) { console.error('welcome mail', e.message); return false; }
}
export const sendListWelcome = async (env, email, lang, contactId) => (contactId ? send(env, email, await listWelcome(env, lang, contactId)) : false);
export const sendAccountWelcome = (env, email, lang) => { const { subject, html } = WELCOME.account[lang === 'en' ? 'en' : 'el']; return send(env, email, { subject, html }); };
