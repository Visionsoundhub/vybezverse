// Ο οργανισμός που παίρνει τα έσοδα από τα streams.
// Μένει null μέχρι να συμφωνήσει επίσημα ο οργανισμός. Μετά: { name: '...', url: 'https://...' }
export const CHARITY = null;

// Κάθε δωρεά που έγινε, με απόδειξη. Νεότερη πρώτη.
// { date: '2027-01-15', amount: 120, note: 'Streams Οκτ-Δεκ 2026', proof: 'https://...' }
export const DONATIONS = [];

export const CAUSE_PATH = '/kathe-stream-metraei';

export const CAUSE_STEPS = [
  ['Ακούς στο Spotify', 'Βάζεις ένα κομμάτι του Black Vybez ή του VMT. Δεν πληρώνεις τίποτα παραπάνω.'],
  ['Το Spotify πληρώνει', 'Για κάθε stream, το Spotify δίνει ένα μικρό ποσό στον καλλιτέχνη.'],
  ['Όλο το ποσό δίνεται', 'Δεν κρατάω τίποτα. Όλα τα έσοδα από τα streams στο Spotify πάνε σε φιλανθρωπικό σκοπό.'],
];

// Σύνολο streams Spotify (Black Vybez + VMT) από το stats.json
export const sumStreams = (stats) => ['blackvybez', 'vmt']
  .flatMap((k) => stats[k] || [])
  .filter((r) => /streams/i.test(r.label))
  .reduce((s, r) => s + r.value, 0);
