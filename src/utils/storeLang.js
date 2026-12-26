// Αυτόματη γλώσσα στο beat store. Τα ίδια σημεία τα διαβάζουν ο server (functions/_middleware.js) και το React (App.jsx).
// Ελλάδα και Κύπρος: ελληνικά. Αλλού: αγγλικά, εκτός αν το κινητό του έχει και ελληνικά. Το κουμπί EL/EN υπερισχύει πάντα.
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-external|whatsapp|telegram|preview|embed|lighthouse|pagespeed|headless|curl|wget|python|monitor|uptime/i;
const LOCAL = ['GR', 'CY', 'XX', 'T1']; // XX και T1: άγνωστη χώρα ή Tor, δεν μαντεύουμε

// Η αγγλική διεύθυνση μιας ελληνικής σελίδας του store, ή null όπου δεν υπάρχει αγγλική (όροι, υπόλοιπο site)
export const enPath = (p = '') => {
  const m = p.match(/^\/(beats(?:\/[a-z0-9-]+)?|account)\/?$/i);
  return m && !/^beats\/oroi$/i.test(m[1]) ? `/en/${m[1]}` : null;
};

export const isForeign = ({ country, languages, agent }) =>
  !!country && !LOCAL.includes(country) && !!languages && !/(^|[\s,])el\b/i.test(languages) && !!agent && !BOT.test(agent);

// Πού πρέπει να πάει ο επισκέπτης, ή null αν μένει εκεί που είναι. choice = τι πάτησε ο ίδιος, foreign = τι δείχνει η χώρα.
export const storeTarget = ({ path, search = '', choice, foreign }) => {
  const to = enPath(path);
  if (!to || choice === 'el') return null;
  if (choice === 'en') return to;
  return foreign && !/[?&]from=mail/.test(search) ? to : null; // τα links στα ελληνικά email μένουν ελληνικά
};

export const readCookie = (all, name) => (all || '').match(new RegExp(`(?:^|;\\s*)${name}=([a-z]+)`))?.[1];
export const chooseLang = (lang) => { document.cookie = `vmt_lang=${lang}; path=/; max-age=31536000; samesite=lax; secure`; };
