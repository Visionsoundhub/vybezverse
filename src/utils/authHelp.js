// Κοινά για σύνδεση/εγγραφή: καθαρά μηνύματα και αναγνώριση browser μέσα σε εφαρμογή.

// Instagram, Facebook, TikTok κ.λπ. ανοίγουν τα links σε δικό τους browser, όπου η Google συχνά μπλοκάρει τη σύνδεση.
export const IN_APP = typeof navigator !== 'undefined'
  && /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\//i.test(navigator.userAgent);

const EN = {
  'auth/email-already-in-use': 'There is already an account with this email. Tap Login below.',
  'auth/invalid-credential': 'Wrong email or password. If you signed up with Google, tap "Continue with Google".',
  'auth/wrong-password': 'Wrong email or password. If you signed up with Google, tap "Continue with Google".',
  'auth/user-not-found': 'No account with this email. Tap Sign Up below.',
  'auth/invalid-email': 'This email is not right. Check it.',
  'auth/weak-password': 'The password needs at least 6 characters.',
  'auth/too-many-requests': 'Too many tries. Try again in a few minutes.',
  'auth/network-request-failed': 'No connection. Try again.',
};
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
export const authMessage = (e, lang = 'el') => (lang === 'en' ? EN[e?.code] || 'Something went wrong. Try again.' : TEXT[e?.code] || 'Κάτι δεν πήγε καλά. Δοκίμασε ξανά.');

// '' = ο ίδιος έκλεισε το παράθυρο της Google, δεν χρειάζεται μήνυμα λάθους.
export function googleMessage(e, lang = 'el') {
  const en = lang === 'en';
  if (IN_APP) return en ? "Google doesn't open inside this app. Sign up with your email, or open the page in Safari or Chrome." : 'Η Google δεν ανοίγει μέσα από την εφαρμογή. Γράψου με το email σου ή άνοιξε τη σελίδα σε Safari ή Chrome.';
  if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return '';
  if (e?.code === 'auth/popup-blocked') return en ? 'Your browser blocked the Google window. Allow it, or sign up with your email.' : 'Ο browser μπλόκαρε το παράθυρο της Google. Επίτρεψέ το ή γράψου με email.';
  return en ? "Google login didn't work. Try again, or sign up with your email." : 'Η σύνδεση με Google δεν έγινε. Δοκίμασε ξανά ή γράψου με email.';
}
