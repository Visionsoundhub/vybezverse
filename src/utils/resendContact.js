// Κάθε νέος συνδρομητής μπαίνει στη λίστα ΚΑΙ στο σωστό segment του Resend, για ξεχωριστά email ανά γλώσσα.
//   Ελλάδα/Κύπρος → «Ελλάδα (ελληνικά)» · όλοι οι άλλοι ή όποιος ήταν στις αγγλικές σελίδες (/en) → «Εξωτερικό (English)»
// Η χώρα έρχεται από το Cloudflare (request.cf.country). Δεν αποθηκεύεται IP.
const API = 'https://api.resend.com';
export const SEGMENTS = { el: 'Ελλάδα (ελληνικά)', en: 'Εξωτερικό (English)' };
const GREEK = new Set(['GR', 'CY']);

export function whereFrom(request, lang) {
  const c = String(request.cf?.country || request.headers.get('cf-ipcountry') || '').toUpperCase();
  const country = /^[A-Z]{2}$/.test(c) && c !== 'XX' ? c : '';
  let enPage = lang === 'en';
  if (!lang) {
    try { enPage = /^\/en(\/|$)/.test(new URL(request.headers.get('referer')).pathname); } catch { /* χωρίς referer */ }
  }
  return { country, lang: enPage || (country && !GREEK.has(country)) ? 'en' : 'el' };
}

let segmentIds = null; // μένει στη μνήμη όσο ζει το worker
async function segmentId(call, lang) {
  if (!segmentIds?.[lang]) {
    const list = await call('GET', '/segments');
    if (!list.ok) throw new Error(`segments ${list.status}`);
    const found = (list.data.data || []).find((s) => s.name === SEGMENTS[lang]);
    const id = found?.id || (await call('POST', '/segments', { name: SEGMENTS[lang] })).data.id;
    if (!id) throw new Error('segment create');
    segmentIds = { ...segmentIds, [lang]: id };
  }
  return segmentIds[lang];
}

// Βάζει τη χώρα και το segment σε επαφή που υπάρχει ήδη. Δεν ρίχνει ποτέ την εγγραφή: επιστρέφει τι πέτυχε.
export async function placeContact(env, email, { country, lang }) {
  const call = async (method, path, body) => {
    const r = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
  };
  const who = encodeURIComponent(email);
  const out = { segment: '', country: '' };
  try {
    const id = await segmentId(call, lang);
    const r = await call('POST', `/contacts/${who}/segments/${id}`);
    if (!r.ok) throw new Error(`add ${r.status} ${r.data.message || ''}`);
    out.segment = lang;
    // Αν είχε γραφτεί παλιά με την άλλη γλώσσα, φεύγει από εκεί για να μην παίρνει το ίδιο email δύο φορές.
    const other = await segmentId(call, lang === 'en' ? 'el' : 'en');
    const d = await call('DELETE', `/contacts/${who}/segments/${other}`);
    out.movedFrom = d.status;
  } catch (e) { console.error('Resend segment:', e.message); }
  if (country) {
    try {
      let r = await call('PATCH', `/contacts/${who}`, { properties: { country } });
      if (!r.ok) { // πρώτη φορά: το πεδίο δεν υπάρχει ακόμα στο Resend
        await call('POST', '/contact-properties', { key: 'country', type: 'string', fallback_value: '' });
        r = await call('PATCH', `/contacts/${who}`, { properties: { country } });
      }
      if (!r.ok) throw new Error(`${r.status} ${r.data.message || ''}`);
      out.country = country;
    } catch (e) { console.error('Resend country:', e.message); }
  }
  return out;
}
