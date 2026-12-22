// Κοινά για σύνδεση/εγγραφή: καθαρά μηνύματα και αναγνώριση browser μέσα σε εφαρμογή.

// Instagram, Facebook, TikTok κ.λπ. ανοίγουν τα links σε δικό τους browser, όπου η Google συχνά μπλοκάρει τη σύνδεση.
export const IN_APP = typeof navigator !== 'undefined'
  && /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\//i.test(navigator.userAgent);

const TEXT = {
  'auth/email-already-in-use': 'Υπάρχει ήδη account με αυτό το email. Πάτα Login από κάτω.',
  'auth/invalid-credential': 'Λάθος email ή κωδικός. Αν γράφτηκες με Google, πάτα «Συνέχεια με Google».',
  'auth/wrong-password': 'Λάθος email ή κωδικός. Αν γράφτηκες με Google, πάτα «Συνέχεια με Google».',
  'auth/user-not-found': 'Δεν βρέθηκε account με αυτό το email. Πάτα Sign Up από κάτω.',
  'auth/invalid-email': 'Το email δεν είναι σωστό. Έλεγξέ το.',
  'auth/weak-password': 'Ο κωδικός θέλει τουλάχιστον 6 χαρακτήρες.',
  'auth/too-many-requests': 'Πολλές προσπάθειες. Δοκίμασε ξανά σε λίγα λεπτά.',
  'auth/network-request-failed': 'Δεν υπάρχει σύνδεση. Δοκίμασε ξανά.',
};
export const authMessage = (e) => TEXT[e?.code] || 'Κάτι δεν πήγε καλά. Δοκίμασε ξανά.';

// '' = ο ίδιος έκλεισε το παράθυρο της Google, δεν χρειάζεται μήνυμα λάθους.
export function googleMessage(e) {
  if (IN_APP) return 'Η Google δεν ανοίγει μέσα από την εφαρμογή. Γράψου με το email σου ή άνοιξε τη σελίδα σε Safari ή Chrome.';
  if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return '';
  if (e?.code === 'auth/popup-blocked') return 'Ο browser μπλόκαρε το παράθυρο της Google. Επίτρεψέ το ή γράψου με email.';
  return 'Η σύνδεση με Google δεν έγινε. Δοκίμασε ξανά ή γράψου με email.';
}
