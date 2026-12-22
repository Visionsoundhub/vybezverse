// Accounts του beat store.
// GET  (από το Κέντρο, Authorization: Bearer <POLAR_TOKEN>) → τα τελευταία accounts: όνομα, email, πότε, από πού, συγκατάθεση, πόσα beats.
// POST (από το site, αμέσως μετά την εγγραφή, με το ID token του χρήστη) → γράφει από πού ήρθε και στέλνει μία ειδοποίηση στο support.
import { getGoogleAccessToken } from '../../src/utils/firebaseAdmin';
import { json, userFromRequest, firestoreToken, userDoc, fromStudio } from '../../src/utils/vmtServer';
import { whereFrom } from '../../src/utils/resendContact.js';
import { sendAccountWelcome } from '../../src/utils/welcomeMail.js';
import { notifyNewAccount } from '../../src/utils/notifySubscriber.js';

const base = (env) => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;

// Όλοι όσοι υπάρχουν στο Firebase Auth, ακόμα κι αν η καρτέλα τους (users) δεν γράφτηκε. null αν δεν επιτρέπεται.
async function authUsers(env) {
  try {
    const t = await getGoogleAccessToken(env, 'https://www.googleapis.com/auth/identitytoolkit');
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:query`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
      body: JSON.stringify({ returnUserInfo: true, limit: 200, sortBy: 'CREATED_AT', order: 'DESC' }),
    });
    if (!r.ok) { console.error('auth query', r.status); return null; }
    return (await r.json()).userInfo || [];
  } catch (e) { console.error('auth query', e.message); return null; }
}

export async function onRequestGet({ request, env }) {
  if (!(await fromStudio(request, env))) return json({ error: 'no' }, 403);
  const token = await firestoreToken(env);
  const r = await fetch(`${base(env)}:runQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'users' }], orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }], limit: 100 } }),
  });
  const rows = await r.json();
  if (!r.ok) return json({ error: 'firestore', status: r.status }, 502);
  const cards = rows.filter((x) => x.document).map(({ document: d }) => {
    const f = d.fields || {};
    return {
      uid: d.name.split('/').pop(), name: f.name?.stringValue || '', email: f.email?.stringValue || '', createdAt: f.createdAt?.stringValue || f.createdAt?.timestampValue || '',
      from: f.from?.stringValue || '', country: f.country?.stringValue || '', mailOk: !!f.marketingOptIn?.booleanValue,
      purchases: (f.purchases?.arrayValue?.values || []).length,
    };
  });
  const auth = await authUsers(env);
  const have = new Set(cards.map((c) => c.uid));
  const missing = (auth || []).filter((u) => !have.has(u.localId)).map((u) => ({ uid: u.localId, name: u.displayName || '', email: u.email || '', createdAt: new Date(Number(u.createdAt)).toISOString(), from: '', country: '', mailOk: false, purchases: 0, noCard: true }));
  const accounts = [...cards, ...missing].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).map(({ uid, ...a }) => a);
  return json({ accounts, auth: auth ? auth.length : 'no access' });
}

export async function onRequestPost({ request, env }) {
  const user = await userFromRequest(request, env);
  if (!user) return json({ error: 'no' }, 401);
  const uid = user.user_id || user.sub;
  const token = await firestoreToken(env);
  const f = (await userDoc(env, token, uid))?.fields;
  // Μόνο για account που μόλις έγινε, και μόνο μία φορά.
  const age = Date.now() - Date.parse(f?.createdAt?.stringValue || 0);
  if (!f || f.notifiedAt || !(age < 15 * 60e3)) return json({ ok: true, skipped: true });
  const body = await request.json().catch(() => ({}));
  const from = String(body.from || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
  const { country, lang } = whereFrom(request);
  const r = await fetch(`${base(env)}/users/${uid}?updateMask.fieldPaths=from&updateMask.fieldPaths=country&updateMask.fieldPaths=notifiedAt&currentDocument.exists=true`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ fields: { from: { stringValue: from }, country: { stringValue: country }, notifiedAt: { stringValue: new Date().toISOString() } } }),
  });
  if (!r.ok) { console.error('account mark failed', r.status); return json({ ok: false }, 502); }
  await notifyNewAccount(env, { name: f.name?.stringValue, email: f.email?.stringValue || user.email, from, country, mailOk: !!f.marketingOptIn?.booleanValue });
  // Όποιος τσέκαρε και τη λίστα παίρνει το καλωσόρισμα της λίστας από το /subscribe, όχι δύο email.
  if (!f.marketingOptIn?.booleanValue) await sendAccountWelcome(env, f.email?.stringValue || user.email, lang);
  return json({ ok: true });
}
