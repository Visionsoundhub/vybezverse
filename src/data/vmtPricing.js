// Τιμές, προσφορές και υπολογισμός καλαθιού του VMT beat store.
// Το ίδιο αρχείο το χρησιμοποιούν το site (για να δείχνει το σύνολο) και ο server
// (/api/vmt-checkout, που είναι αυτός που αποφασίζει τι χρεώνεται). Αλλάζεις
// τιμές ή προσφορές μόνο εδώ.
import beatsData from './beats.json';
import { tierForPurchases } from './loyaltyTiers';

// Τιμές σε λεπτά.
export const LICENSE_PRICES = { mp3: 1999, wav: 2499, stems: 4999 };
export const LICENSE_NAMES = { mp3: 'MP3', wav: 'WAV', stems: 'Stems' };
// «Από το αρχείο»: παλιότερα beats χωρίς stems ή με πιο πρόχειρη μίξη (στο beats.json: "tier": "archive").
export const ARCHIVE_PRICES = { mp3: 1499, wav: 1799 };
export const isArchive = (beat) => beat?.tier === 'archive';
// Η τιμή μιας άδειας για ένα συγκεκριμένο beat.
export function priceFor(beat, lic) {
  return (isArchive(beat) && ARCHIVE_PRICES[lic]) || LICENSE_PRICES[lic];
}

export const PROMOS = {
  // Πάρε 2, το 3ο (το φθηνότερο) δωρεάν. Ισχύει για κάθε τριάδα στο καλάθι.
  bundle: { active: true, buy: 2, free: 1, label: 'Πάρε 2, το 3ο δώρο' },
  // Black Friday: όλοι παίρνουν percent. Οι VIP παίρνουν το μεγαλύτερο από τα δύο συν vipBonus.
  // Ημερομηνίες σε ώρα Ελλάδας (ISO με +02:00 / +03:00).
  // -20% στην πρώτη αγορά (MP3, WAV, Stems), μία φορά ανά πελάτη. Μόνο για συνδεδεμένο χρήστη με
  // επιβεβαιωμένο email, χωρίς προηγούμενη πληρωμένη παραγγελία στο Polar και χωρίς άδεια VMT.
  // end = η πρώτη στιγμή που ΔΕΝ ισχύει (20/10 00:00 ώρα Ελλάδας = ισχύει μέχρι και 19/10).
  firstOrder: { start: '2026-10-05T00:00:00+03:00', end: '2026-10-20T00:00:00+03:00', percent: 20, label: 'Πρώτη αγορά', until: '19/10' },
  // Black Friday 2026 (απόφαση Θοδωρή 05/10): Δευ έως Πεμ 30%, Παρασκευή 27/11 50%, Σαββατοκύριακο 30%,
  // Cyber Monday τριήμερο 20%. Ώρα Ελλάδας (+02:00 τον Νοέμβριο). end = πρώτη στιγμή που ΔΕΝ ισχύει.
  // Οι VIP παίρνουν το μεγαλύτερο από VIP και προσφορά, συν vipBonus.
  blackFriday: {
    vipBonus: 5,
    windows: [
      { start: '2026-11-23T00:00:00+02:00', end: '2026-11-27T00:00:00+02:00', percent: 30, label: 'Black Friday Week' },
      { start: '2026-11-27T00:00:00+02:00', end: '2026-11-28T00:00:00+02:00', percent: 50, label: 'Black Friday' },
      { start: '2026-11-28T00:00:00+02:00', end: '2026-11-30T00:00:00+02:00', percent: 30, label: 'Black Weekend' },
      { start: '2026-11-30T00:00:00+02:00', end: '2026-12-03T00:00:00+02:00', percent: 20, label: 'Cyber Monday' },
    ],
  },
};

// Προσφορά τέλους χρόνου μόνο για συνδρομητές (απόφαση Θοδωρή 22/12/2026): κάθε WAV με σταθερή τιμή.
// Δεν αθροίζεται με 2+1, VIP ή άλλη έκπτωση: ο πελάτης παίρνει όποιο βγαίνει φθηνότερο. end = πρώτη στιγμή που ΔΕΝ ισχύει.
export const SUBSCRIBER_OFFER = { id: 'xmas26', wav: 1499, start: '2026-12-28T00:00:00+02:00', end: '2027-01-01T00:00:00+02:00' };
export const subscriberOfferActive = (now = new Date()) => now >= new Date(SUBSCRIBER_OFFER.start) && now < new Date(SUBSCRIBER_OFFER.end);
export const offerPrice = (beat, lic) => (lic === 'wav' ? Math.min(priceFor(beat, lic), SUBSCRIBER_OFFER.wav) : priceFor(beat, lic));

// Κωδικός από το παιχνίδι με τη γιαγιά (Θοδωρής 26/12/2026): 10% στην πρώτη αγορά, με account και επιβεβαιωμένο email.
// Δεν αθροίζεται με VIP ή άλλη έκπτωση ποσοστού: μετράει η μεγαλύτερη.
export const GIFT_CODE = { active: true, code: 'YIAYIA10', percent: 10 };
// Δεκτός και με ελληνικά γράμματα (ΥΙΑΥΙΑ10, ΓΙΑΓΙΑ10), με κενά και με τόνους.
const latinCode = (raw) => String(raw || '').normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toUpperCase().replace(/[ΥΓ]/g, 'Y').replace(/Ι/g, 'I').replace(/Α/g, 'A');
export const giftCode = (raw) => (GIFT_CODE.active && latinCode(raw) === GIFT_CODE.code ? GIFT_CODE : null);

export const slugOf = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Beats που άλλαξαν όνομα: παλιό slug → νέο. Έτσι δουλεύουν παλιά links, καλάθια, αγορές και αγαπημένα.
export const RENAMED = { ginzu: 'ginsu' };
export const currentSlug = (slug) => RENAMED[slug] || slug;

// Ποιες άδειες μπορούν να μπουν στο καλάθι για κάθε beat (όσες έχουν αρχεία).
export function beatBySlug(slug) {
  const s = currentSlug(slug);
  return (beatsData.beatslist || []).find((b) => slugOf(b.title) === s) || null;
}
export function licensesFor(beat) {
  return Object.keys(LICENSE_PRICES).filter((k) => beat?.files?.[k]);
}

export function firstOrderActive(now = new Date()) {
  const f = PROMOS.firstOrder;
  return now >= new Date(f.start) && now < new Date(f.end);
}

// Το παράθυρο της Black Friday που τρέχει τώρα ({ percent, label }), ή null.
export function blackFridayActive(now = new Date()) {
  return PROMOS.blackFriday.windows.find((w) => now >= new Date(w.start) && now < new Date(w.end)) || null;
}

// Ποσοστό έκπτωσης για όλο το καλάθι (VIP και Black Friday δεν αθροίζονται,
// εκτός από το μπόνους των VIP στη Black Friday).
export function discountPercent(beatCount = 0, now = new Date(), firstEligible = false) {
  const vip = tierForPurchases(beatCount).tier.percent;
  // Πρώτη αγορά: μόνο χωρίς καμία προηγούμενη αγορά (άρα ποτέ μαζί με VIP). Αν τρέχει και άλλη
  // προσφορά (π.χ. Black Friday), κρατάμε τη μεγαλύτερη, ποτέ και τις δύο.
  if (firstEligible && beatCount === 0 && firstOrderActive(now)) {
    const f = PROMOS.firstOrder;
    const bf = blackFridayActive(now)?.percent || 0;
    if (f.percent >= bf) return { percent: f.percent, reason: `${f.label} -${f.percent}%, ως ${f.until}` };
  }
  const bf = blackFridayActive(now);
  if (!bf) return { percent: vip, reason: vip ? 'VIP' : '' };
  if (!vip) return { percent: bf.percent, reason: bf.label };
  return { percent: Math.max(vip, bf.percent) + PROMOS.blackFriday.vipBonus, reason: `${bf.label} + VIP` };
}

// items: [{ slug, license }]. Επιστρέφει γραμμές, δώρα, έκπτωση και σύνολο σε λεπτά.
export function priceCart(items, beatCount = 0, now = new Date(), firstEligible = false, subscriber = false, gift = null) {
  // Ένα beat μία φορά: αν έρθει δύο φορές, κρατάμε την τελευταία άδεια.
  const unique = [...new Map(items.map((it) => [it.slug, it])).values()];
  const lines = unique
    .map((it) => {
      const beat = beatBySlug(it.slug);
      if (!beat || beat.status === 'sold' || !licensesFor(beat).includes(it.license)) return null;
      return { slug: it.slug, title: beat.title, license: it.license, price: priceFor(beat, it.license), free: false };
    })
    .filter(Boolean);

  const { bundle } = PROMOS;
  if (bundle.active) {
    const group = bundle.buy + bundle.free;
    const freeCount = Math.floor(lines.length / group) * bundle.free;
    [...lines].sort((a, b) => a.price - b.price).slice(0, freeCount).forEach((l) => { l.free = true; });
  }

  const subtotal = lines.reduce((s, l) => s + l.price, 0);
  const afterBundle = lines.reduce((s, l) => s + (l.free ? 0 : l.price), 0);
  let { percent, reason } = discountPercent(beatCount, now, firstEligible);
  // gift = κωδικός που έχει ήδη ελεγχθεί ότι ισχύει για αυτόν τον πελάτη.
  if (gift && gift.percent > percent) { percent = gift.percent; reason = `Κωδικός ${gift.code} -${gift.percent}%`; }
  const discount = Math.round((afterBundle * percent) / 100);
  const total = afterBundle - discount;
  if (subscriber && subscriberOfferActive(now)) {
    const own = lines.map((l) => ({ ...l, free: false, price: offerPrice(beatBySlug(l.slug), l.license) }));
    const sum = own.reduce((s, l) => s + l.price, 0);
    if (sum < total) return { lines: own, subtotal: sum, bundleSaving: 0, percent: 0, reason: 'subscriber', discount: 0, total: sum };
  }
  return {
    lines,
    subtotal,
    bundleSaving: subtotal - afterBundle,
    percent,
    reason,
    discount,
    total,
  };
}

export const euro = (cents) => `${(cents / 100).toFixed(2).replace('.', ',')}€`;

// ---- Μετά την αγορά: ανανέωση MP3, «Κάν' το WAV», «Πάρε και τα stems» ----
// Τιμές σε λεπτά. Τα σκαλοπάτια των stems: έκπτωση στη διαφορά τιμής, ανάλογα με τις μέρες από την αγορά.
export const AFTER = {
  renewMp3: 500,
  toWav: 999,
  stemsSteps: [{ days: 7, off: 50 }, { days: 30, off: 25 }],
};
const DAY = 864e5;

// Τι μπορεί να πάρει ακόμα ο κάτοχος μιας άδειας. license: 'MP3' | 'WAV' | 'Stems'.
export function afterOffers({ license, createdAt, expiresAt, slug }, now = new Date()) {
  const lic = String(license || '').toLowerCase();
  const beat = beatBySlug(slug);
  const out = [];
  if (lic === 'mp3') {
    const left = expiresAt ? (new Date(expiresAt) - now) / DAY : 0;
    if (left < 60) out.push({ kind: 'renew', price: AFTER.renewMp3, label: 'Ανανέωση για 1 χρόνο' });
    if (beat?.files?.wav) out.push({ kind: 'wav', price: Math.min(AFTER.toWav, priceFor(beat, 'wav') - priceFor(beat, 'mp3')), label: "Κάν' το WAV για πάντα" });
  }
  if ((lic === 'mp3' || lic === 'wav') && beat?.files?.stems) {
    const diff = LICENSE_PRICES.stems - LICENSE_PRICES[lic];
    const age = (now - new Date(createdAt || now)) / DAY;
    const step = AFTER.stemsSteps.find((s) => age < s.days);
    const off = step ? step.off : 0;
    const price = off ? Math.round(diff * (1 - off / 100)) - 1 : diff; // 14,99 αντί για 15,00
    const until = step ? new Date(new Date(createdAt).getTime() + step.days * DAY).toISOString() : null;
    out.push({ kind: 'stems', price, full: diff, off, until, label: 'Πάρε και τα stems' });
  }
  return out;
}
