// Θέλει ΔΩΡΕΑΝ beat; Μόνο ολόκληρες λέξεις, ώστε το «τι beats έχεις» ή το «freestyle» να πηγαίνουν κανονικά στο AI.
const WORDS = new Set(['FREE', 'FREEBEAT', 'GIFT', 'ΔΩΡΟ', 'ΔΩΡΕΑΝ']);
export function wantsFreeBeat(message) {
  const plain = String(message).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  return plain.split(/[^A-ZΑ-Ω0-9]+/).some((w) => WORDS.has(w));
}
