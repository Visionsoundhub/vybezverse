import { saveOffer } from '../utils/useSubscriberOffer';
import React, { createContext, useContext, useState, useEffect } from 'react';

// Το Firebase (548KB) φορτώνει ΜΕΤΑ το πρώτο βάψιμο της σελίδας, όχι πριν.
// Έτσι το site ανοίγει αμέσως και οι λογαριασμοί ενεργοποιούνται λίγο μετά.
let fbPromise = null;
export function loadFirebase() {
  if (!fbPromise) {
    fbPromise = Promise.all([import('../firebase'), import('firebase/auth'), import('firebase/firestore')])
      .then(([base, a, f]) => {
        base.auth.languageCode = 'el'; // τα email επιβεβαίωσης και αλλαγής κωδικού στα ελληνικά
        return { auth: base.auth, db: base.db, ...a, ...f };
      });
  }
  return fbPromise;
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
    if ((await getDoc(ref)).exists() || signingUp) return;
    await setDoc(ref, { uid: user.uid, email: user.email || '', name: user.displayName || '', createdAt: new Date(user.metadata.creationTime || Date.now()).toISOString() });
    announceAccount(user);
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
    try { await sendEmailVerification(userCredential.user, { url: `${window.location.origin}/account` }); } catch (e) { console.error(e); }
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
        // Συγκατάθεση για διαφημιστικά email (κουτάκι στην εγγραφή, αρχικά ξετσέκαρο).
        marketingOptIn: !!marketing,
        marketingOptInAt: marketing ? new Date().toISOString() : null,
        marketingOptInText: marketing ? 'Θέλω να μαθαίνω με email για νέα beats και προσφορές. Φεύγω με ένα κλικ όποτε θέλω.' : null
      });
      announceAccount(userCredential.user);
    } catch (e) {
      console.error("Error saving user to DB", e);
    }
    signingUp = false;

    // Συγκατάθεση στην εγγραφή → λίστα email νέων beats (Resend, διαγραφή με ένα κλικ σε κάθε email).
    if (marketing) {
      try { const r = await fetch('/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, preference: 'beats', source: 'account_signup' }) }); saveOffer((await r.json().catch(() => ({}))).offer); } catch (e) { console.error(e); }
    }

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
    await sendPasswordResetEmail(auth, email, { url: `${window.location.origin}/account` });
  }

  async function loginWithGoogle() {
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
          createdAt: new Date().toISOString()
        });
        announceAccount(result.user);
      }
    } catch (e) {
      console.error("Error checking/saving Google user to DB", e);
    }
    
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
