import { ACCOUNT_TEXT } from '../data/accountI18n';
import { saveOffer } from '../utils/useSubscriberOffer';
import React, { createContext, useContext, useState, useEffect } from 'react';

// Το Firebase (548KB) φορτώνει ΜΕΤΑ το πρώτο βάψιμο της σελίδας, όχι πριν.
// Έτσι το site ανοίγει αμέσως και οι λογαριασμοί ενεργοποιούνται λίγο μετά.
let fbPromise = null;
const onEn = () => /^\/en(\/|$)/.test(window.location.pathname);
const accountUrl = () => `${window.location.origin}${onEn() ? '/en' : ''}/account`;
export function loadFirebase() {
  if (!fbPromise) {
    fbPromise = Promise.all([import('../firebase'), import('firebase/auth'), import('firebase/firestore')])
      .then(([base, a, f]) => {
        base.auth.languageCode = onEn() ? 'en' : 'el'; // τα email επιβεβαίωσης και αλλαγής κωδικού στα ελληνικά
        return { auth: base.auth, db: base.db, ...a, ...f };
      });
  }
  return fbPromise;
}

// Συγκατάθεση για διαφημιστικά email. Ο επισκέπτης διαλέγει ναι ή όχι στην εγγραφή, τίποτα δεν είναι προεπιλεγμένο.
// Κρατάμε πότε και τι ακριβώς είδε. Η απάντηση μένει και στον browser, για όταν το παράθυρο της Google κλείνει τη σελίδα.
const consentText = () => { const t = ACCOUNT_TEXT[onEn() ? 'en' : 'el']; return `${t.mailQ} ${t.mailYes}`; };
const CONSENT_KEY = 'vmt-mail-yes';
const consentFields = (yes) => ({ marketingOptIn: !!yes, marketingOptInAt: yes ? new Date().toISOString() : null, marketingOptInText: yes ? consentText() : null });
const pendingYes = () => { try { return localStorage.getItem(CONSENT_KEY) === '1'; } catch { return false; } };
const setPending = (yes) => { try { if (yes) localStorage.setItem(CONSENT_KEY, '1'); else localStorage.removeItem(CONSENT_KEY); } catch { /* ιδιωτική περιήγηση */ } };
async function joinList(email) {
  try {
    const r = await fetch('/subscribe', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, preference: 'beats', source: 'account_signup' }) });
    if (r.ok) setPending(false);
    saveOffer((await r.json().catch(() => ({}))).offer);
  } catch (e) { console.error(e); }
}

// Λέει στον server ότι μόλις έγινε account: κρατάει από πού ήρθε (?from=…) και ειδοποιεί το support. Δεν μπλοκάρει την εγγραφή.
async function announceAccount(user) {
  try {
    const from = new URLSearchParams(window.location.search).get('from') || '';
    await fetch('/api/vmt-accounts', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` }, body: JSON.stringify({ from }) });
  } catch (e) { console.error(e); }
}

// Μέσα από Instagram/Facebook το παράθυρο της Google καμιά φορά κλείνει τη σελίδα πριν γραφτεί η καρτέλα του χρήστη.
// Την επόμενη φορά που μπαίνει, αν λείπει, τη φτιάχνουμε. Όσο τρέχει εγγραφή (signingUp) δεν πειράζουμε τίποτα.
let signingUp = false;
async function ensureProfile(user) {
  if (!user || signingUp) return;
  try {
    const { db, doc, getDoc, setDoc } = await loadFirebase();
    const ref = doc(db, 'users', user.uid);
    const exists = (await getDoc(ref)).exists();
    if (signingUp) return;
    if (exists) { if (pendingYes() && user.email) joinList(user.email); return; } // είπε ναι αλλά κόπηκε πριν γραφτεί στη λίστα
    await setDoc(ref, { uid: user.uid, email: user.email || '', name: user.displayName || '', createdAt: new Date(user.metadata.creationTime || Date.now()).toISOString(), ...consentFields(pendingYes()) });
    announceAccount(user);
    if (pendingYes() && user.email) joinList(user.email);
  } catch (e) { console.error(e); }
}

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Trigger modal when an action requires login
  const requireLogin = () => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return false;
    }
    return true;
  };

  async function signup(email, password, name, marketing = false) {
    const { auth, db, createUserWithEmailAndPassword, updateProfile, sendEmailVerification, doc, setDoc } = await loadFirebase();
    signingUp = true;
    let userCredential;
    try { userCredential = await createUserWithEmailAndPassword(auth, email, password); } catch (e) { signingUp = false; throw e; }
    // Επιβεβαίωση email: χωρίς αυτή δεν εμφανίζονται στο account οι αγορές beats με αυτό το email.
    try { await sendEmailVerification(userCredential.user, { url: accountUrl() }); } catch (e) { console.error(e); }
    // Update profile with name
    await updateProfile(userCredential.user, {
      displayName: name
    });
    
    // Save to Firestore for leads
    try {
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        uid: userCredential.user.uid,
        email: email,
        name: name,
        createdAt: new Date().toISOString(),
        ...consentFields(marketing)
      });
      announceAccount(userCredential.user);
    } catch (e) {
      console.error("Error saving user to DB", e);
    }
    signingUp = false;

    // «Ναι» στην εγγραφή → λίστα email νέων beats (Resend, διαγραφή με ένα κλικ σε κάθε email).
    if (marketing) await joinList(email);

    // Force context update by re-setting user with new displayName
    setCurrentUser({ ...userCredential.user, displayName: name });
    return userCredential;
  }

  async function login(email, password) {
    const { auth, signInWithEmailAndPassword } = await loadFirebase();
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function logout() {
    const { auth, signOut } = await loadFirebase();
    return signOut(auth);
  }

  async function resetPassword(email) {
    const { auth, sendPasswordResetEmail } = await loadFirebase();
    await sendPasswordResetEmail(auth, email, { url: accountUrl() });
  }

  async function loginWithGoogle(marketing = false) {
    setPending(marketing);
    const { auth, db, GoogleAuthProvider, signInWithPopup, doc, getDoc, setDoc } = await loadFirebase();
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    
    // Check if user exists in Firestore, if not create them
    try {
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', result.user.uid), {
          uid: result.user.uid,
          email: result.user.email,
          name: result.user.displayName,
          createdAt: new Date().toISOString(),
          ...consentFields(marketing)
        });
        announceAccount(result.user);
      }
    } catch (e) {
      console.error("Error checking/saving Google user to DB", e);
    }
    if (marketing && result.user.email) joinList(result.user.email);
    
    return result;
  }

  useEffect(() => {
    let unsubscribe = () => {};
    let alive = true;
    const start = () => loadFirebase().then(({ auth, onAuthStateChanged }) => {
      if (!alive) return;
      unsubscribe = onAuthStateChanged(auth, user => {
        setCurrentUser(user);
        setLoading(false);
        if (user) setTimeout(() => ensureProfile(user), 4000);
      });
    });
    // Περιμένει να ησυχάσει ο browser (ή 2,5″) πριν φέρει το Firebase
    const idle = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 1500);
    return () => { alive = false; unsubscribe(); if (window.cancelIdleCallback) window.cancelIdleCallback(idle); else clearTimeout(idle); };
  }, []);

  const value = {
    currentUser,
    signup,
    login,
    loginWithGoogle,
    resetPassword,
    logout,
    requireLogin,
    authLoading: loading,
    authModalOpen,
    setAuthModalOpen
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
