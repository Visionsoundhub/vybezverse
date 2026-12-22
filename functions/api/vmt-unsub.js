// Διαγραφή από τη λίστα email. GET: δείχνει σελίδα με κουμπί (τα φίλτρα email ανοίγουν links μόνα τους, γι' αυτό δεν διαγράφει το GET).
// POST: διαγράφει. Το ίδιο POST κάνει και το κουμπί «Κατάργηση εγγραφής» του Gmail (List-Unsubscribe-Post).
import { unsubSig } from '../../src/utils/welcomeMail.js';

const TXT = {
  el: { q: 'Να μη σου ξαναστείλω email;', b: 'Ναι, βγάλε με από τη λίστα', ok: 'Έγινε. Δεν θα σου ξαναστείλω email.', bad: 'Το link δεν είναι σωστό. Γράψε μας στο support@blackvybez.gr και σε βγάζουμε εμείς.', store: 'Πίσω στα beats', url: '/beats' },
  en: { q: 'Stop getting emails from me?', b: 'Yes, take me off the list', ok: "Done. You won't get any more emails from me.", bad: 'This link is not right. Write to support@blackvybez.gr and we will take you off.', store: 'Back to the beats', url: '/en/beats' },
};
const page = (l, inner, status = 200) => new Response(`<!doctype html><html lang="${l}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>vybezmadethis</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0d0c10;color:#fff;font-family:Arial,sans-serif;text-align:center"><main style="padding:24px;max-width:420px"><img src="/assets/email/logo.png" width="72" alt=""><div style="font-size:22px;line-height:1.4;margin:18px 0">${inner}</div><a href="${TXT[l].url}" style="color:#FF6600">${TXT[l].store}</a></main></body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });

async function read(request, env) {
  const u = new URL(request.url); const c = u.searchParams.get('c') || ''; const s = u.searchParams.get('s') || '';
  const l = u.searchParams.get('l') === 'en' ? 'en' : 'el';
  if (!/^[a-z0-9-]{8,60}$/i.test(c) || s.length !== 22) return { l, ok: false };
  const good = await unsubSig(env, c); let d = 0;
  for (let i = 0; i < 22; i++) d |= good.charCodeAt(i) ^ s.charCodeAt(i);
  return { l, c, ok: d === 0 };
}
export async function onRequestGet({ request, env }) {
  const { l, ok } = await read(request, env);
  if (!ok) return page(l, TXT[l].bad, 400);
  return page(l, `${TXT[l].q}<form method="post" style="margin-top:20px"><button style="background:#FF6600;color:#0d0c10;border:0;border-radius:12px;padding:16px 22px;font-size:17px;font-weight:700;cursor:pointer">${TXT[l].b}</button></form>`);
}
export async function onRequestPost({ request, env }) {
  const { l, c, ok } = await read(request, env);
  if (!ok) return page(l, TXT[l].bad, 400);
  const r = await fetch(`https://api.resend.com/contacts/${c}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}` }, body: JSON.stringify({ unsubscribed: true }) });
  if (!r.ok) { console.error('unsub', r.status); return page(l, TXT[l].bad, 502); }
  return page(l, TXT[l].ok);
}
