// Έλεγχος κωδικού έκπτωσης πριν την πληρωμή. Το ποσό το βγάζει ξανά το /api/vmt-checkout.
// state: ok = μπαίνει, login = θέλει account, verify = θέλει επιβεβαίωση email, used = έχει ήδη αγορά, bad = άκυρος.
import { giftCode } from '../../src/data/vmtPricing';
import { json, userFromRequest, firestoreToken, licensesByEmail, userDoc, countBeats, codeEligible } from '../../src/utils/vmtServer';

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
  const gift = giftCode(body.code);
  if (!gift) return json({ state: 'bad' });
  const user = await userFromRequest(request, env);
  if (!user?.email) return json({ state: 'login' });
  if (!user.email_verified) return json({ state: 'verify' });
  const email = user.email.toLowerCase();
  try {
    const token = await firestoreToken(env);
    const [doc, licenses] = await Promise.all([userDoc(env, token, user.user_id || user.sub), licensesByEmail(env, token, email)]);
    return json({ state: (await codeEligible(env, email, countBeats(doc, licenses), licenses)) ? 'ok' : 'used' });
  } catch (e) {
    console.error('code check failed:', e);
    return json({ error: 'try again' }, 503);
  }
}
