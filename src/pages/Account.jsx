import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { saveOffer } from '../utils/useSubscriberOffer';
import { subscriberOfferActive } from '../data/vmtPricing';
import { IN_APP, authMessage, googleMessage } from '../utils/authHelp';
import { updateProfile, updatePassword } from 'firebase/auth';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ACCOUNT_TEXT } from '../data/accountI18n';
import { langFromPath, beatsBase } from '../data/vmtI18n';
import { chooseLang } from '../utils/storeLang';
import { LogOut, Ticket, Music, AlertCircle, ShoppingBag, Heart, Play, Pause } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import LoyaltyProgressBar from '../components/LoyaltyProgressBar';
import { tierForPurchases, discountLabel } from '../data/loyaltyTiers';
import useBeatPurchases from '../utils/useBeatPurchases';
import useVmtLikes from '../utils/useVmtLikes';
import beatsData from '../data/beats.json';
import { slugOf, currentSlug } from '../data/vmtPricing';
import './Account.css';

// Αγαπημένα beats (καρδιές από το store): ακρόαση εδώ, αγορά στη σελίδα του beat.
function Favorites({ t, base }) {
  const likes = useVmtLikes();
  const audio = useRef(null);
  const [playing, setPlaying] = useState('');
  useEffect(() => () => audio.current?.pause(), []);
  const bySlug = Object.fromEntries(beatsData.beatslist.map((b) => [slugOf(b.title), b]));
  const list = likes.mine.map((s) => bySlug[currentSlug(s)]).filter(Boolean);
  const play = (b) => {
    const slug = slugOf(b.title);
    if (playing === slug) { audio.current?.pause(); setPlaying(''); return; }
    audio.current?.pause();
    const a = new Audio(b.audioSrc);
    a.onended = () => setPlaying('');
    a.play().catch(() => setPlaying(''));
    audio.current = a;
    setPlaying(slug);
  };
  return (
    <div className="account-card account-favs">
      <div className="account-card-header">
        <Heart size={20} color="var(--accent)" />
        <h2>{t.favs}</h2>
      </div>
      {!likes.ready ? null : list.length > 0 ? (
        <ul className="account-fav-list">
          {list.map((b) => {
            const slug = slugOf(b.title);
            const sold = b.status === 'sold';
            return (
              <li key={slug}>
                <button className={`account-fav-play ${playing === slug ? 'on' : ''}`} onClick={() => play(b)} aria-label={playing === slug ? 'Pause' : 'Play'} data-track={`${playing === slug ? 'pause' : 'play'}:${slug}`}>
                  {playing === slug ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <img src={b.cover} alt="" loading="lazy" />
                <div className="account-fav-main">
                  <a href={`${base}/${slug}`}>{b.title}</a>
                  <span>{b.bpm} BPM · {b.key}</span>
                </div>
                <button className="account-fav-heart" onClick={() => likes.toggle(slug)} aria-label={t.unfav} title={t.unfav}>
                  <Heart size={16} fill="currentColor" />
                </button>
                {sold ? <span className="account-fav-sold">SOLD</span> : <a className="btn-primary account-fav-buy" href={`${base}/${slug}`}>{t.buy}</a>}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="account-empty-state">
          <Heart size={36} opacity={0.5} />
          <p>{t.favEmpty}</p>
          <a href={base} className="btn-outline" style={{ marginTop: 16, display: 'inline-block' }}>{t.seeBeats}</a>
        </div>
      )}
    </div>
  );
}

function Account() {
  const { currentUser, logout, login, signup, loginWithGoogle, resetPassword, authLoading } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const lang = langFromPath(pathname);
  const t = ACCOUNT_TEXT[lang];
  const base = beatsBase(lang);
  useEffect(() => { document.documentElement.lang = lang; return () => { document.documentElement.lang = 'el'; }; }, [lang]);
  const [userData, setUserData] = useState(null);
  const [discountCode, setDiscountCode] = useState(null);

  // Όποιος έρχεται από διαφήμιση ή το «Φτιάξε account» του παιχνιδιού (?from=…) βλέπει κατευθείαν εγγραφή.
  const [isLogin, setIsLogin] = useState(() => !new URLSearchParams(window.location.search).get('from'));
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [mail, setMail] = useState(null);   // null = δεν απάντησε ακόμα, true/false = ναι/όχι στα email
  const [askMail, setAskMail] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [updateMessage, setUpdateMessage] = useState('');
  const [optIn, setOptIn] = useState('');  // '' | 'busy' | 'ok' | 'err'
  const [updateError, setUpdateError] = useState('');

  // Αγορές από account + Polar (ίδια πηγή με τη μπάρα VIP).
  const merged = useBeatPurchases();

  useEffect(() => {
    if (!currentUser) return;

    const fetchAccountData = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          setUserData(userDoc.data());
        }

        // Optional site-wide promo code. No fallback: showing a made-up code
        // would send customers to checkout with something Lemon Squeezy
        // rejects.
        const discountDoc = await getDoc(doc(db, 'global_settings', 'discounts'));
        if (discountDoc.exists() && discountDoc.data().activeCode) {
          setDiscountCode(discountDoc.data().activeCode);
        }
      } catch (e) {
        console.error('Error fetching account data', e);
      }
    };

    fetchAccountData();
  }, [currentUser]);

  // Μετά τη σύνδεση γυρνάει εκεί που ήταν (π.χ. ?next=/beats από το beat store).
  useEffect(() => {
    if (!currentUser) return;
    const next = new URLSearchParams(window.location.search).get('next') || '';
    if (next.startsWith('/') && !next.startsWith('//')) navigate(next, { replace: true });
  }, [currentUser, navigate]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate(lang === 'en' ? base : '/');
    } catch (e) {
      console.error(e);
    }
  };

  // Στην εγγραφή απαντάει πρώτα αν θέλει email. Και τα δύο είναι δεκτά, αλλά πρέπει να διαλέξει.
  const mailAnswered = () => {
    if (isLogin || mail !== null) return true;
    setAskMail(true);
    document.getElementById('mail-q')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return false;
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!mailAnswered()) return;
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await signup(email, password, name, mail === true);
      }
    } catch (err) {
      console.error(err);
      setError(authMessage(err, lang));
    }
    setLoading(false);
  };

  const handleReset = async () => {
    setError(''); setNotice('');
    if (!email.includes('@')) { setError(t.needEmail); return; }
    try {
      await resetPassword(email.trim());
      setNotice(t.resetSent);
    } catch (err) {
      console.error(err);
      setError(authMessage(err, lang));
    }
  };

  const handleGoogleAuth = async () => {
    if (!mailAnswered()) return;
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle(!isLogin && mail === true);
    } catch (err) {
      console.error(err);
      setError(googleMessage(err, lang));
    }
    setLoading(false);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdateMessage('');
    setUpdateError('');
    try {
      if (newUsername) {
        await updateProfile(currentUser, { displayName: newUsername });
      }
      if (newPassword) {
        await updatePassword(currentUser, newPassword);
      }
      setUpdateMessage(t.saved);
      setNewUsername('');
      setNewPassword('');
    } catch (err) {
      console.error(err);
      setUpdateError(t.err + err.message);
    }
  };

  const { beats, releases: songs } = merged;

  if (authLoading) return <div style={{ minHeight: "70vh" }} />;
  if (!currentUser) {
    return (
      <div className="account-page container">
        <div className="account-auth-box">
          <h2>{isLogin ? t.hLogin : t.hSign}</h2>
          <p className="account-auth-sub">
            {isLogin ? t.sLogin : t.sSign}
          </p>

          {!isLogin && (
            <div id="mail-q" className={`account-mailq${askMail && mail === null ? ' need' : ''}`} role="radiogroup" aria-labelledby="mail-q-t">
              <p id="mail-q-t">{t.mailQ}</p>
              <div>
                {[[true, t.mailYes], [false, t.mailNo]].map(([v, txt]) => (
                  <button key={txt} type="button" role="radio" aria-checked={mail === v} className={mail === v ? 'on' : ''} onClick={() => { setMail(v); setAskMail(false); }}><i />{txt}</button>
                ))}
              </div>
              <small>{askMail && mail === null ? t.mailPick : subscriberOfferActive() ? t.mailOffer : t.mailNote}</small>
            </div>
          )}

          <button onClick={handleGoogleAuth} disabled={loading} type="button" className="account-google-btn">
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="18" />
            {t.google}
          </button>
          {IN_APP && <p style={{ fontSize: 13, lineHeight: 1.45, opacity: .8, margin: '10px 0 0' }}>{t.inApp}</p>}

          <div className="account-divider"><span /> {t.orEmail} <span /></div>

          <form onSubmit={handleAuthSubmit} className="account-form">
            {!isLogin && (
              <input type="text" placeholder={t.artist} value={name} onChange={e => setName(e.target.value)} required />
            )}
            <input type="email" placeholder="Email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />
            <input type="password" placeholder={isLogin ? t.pass : t.passNew} autoComplete={isLogin ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} required minLength="6" />
            {error && <div role="alert" className="account-alert account-alert-error" style={{ margin: 0 }}>{error}</div>}
            {notice && <div role="status" className="account-alert account-alert-success" style={{ margin: 0 }}>{notice}</div>}
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? t.busy : (isLogin ? t.login : t.signup)}
            </button>
          </form>
          {isLogin && <button type="button" onClick={handleReset} style={{ background: 'none', border: 0, color: 'inherit', opacity: .8, textDecoration: 'underline', cursor: 'pointer', fontSize: 14, padding: '12px 0 0' }}>{t.forgot}</button>}

          <p className="account-legal">
            {t.legal[0]}<a href="/beats/oroi">{t.legal[1]}</a>{t.legal[2]}<a href={lang === 'en' ? '/privacy#en' : '/privacy'}>{t.legal[3]}</a>{t.legal[4]}
          </p>

          <p className="account-toggle">
            {isLogin ? t.noAcc : t.hasAcc}
            <span role="button" tabIndex={0} onClick={() => { setIsLogin(!isLogin); setError(''); setNotice(''); }}>{isLogin ? 'Sign Up' : 'Login'}</span>
          </p>
          <p className="account-lang"><Link to={(lang === 'en' ? '/account' : '/en/account') + search} onClick={() => chooseLang(lang === 'en' ? 'el' : 'en')}>{t.other}</Link></p>
        </div>
      </div>
    );
  }

  const purchaseCount = beats.length;
  const { tier: vipTier, next: vipNext } = tierForPurchases(purchaseCount);
  const vipCode = merged.vipCode;

  return (
    <div className="account-page container">
      <div className="account-header">
        <div className="account-profile">
          <div className="account-avatar">
            {currentUser.displayName ? currentUser.displayName.charAt(0).toUpperCase() : 'V'}
          </div>
          <div>
            <h1>{t.hi}, {currentUser.displayName || 'Artist'}</h1>
            <p>{currentUser.email}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="btn-outline account-logout-btn">
          <LogOut size={16} /> {t.logout}
        </button>
      </div>

      {!currentUser.emailVerified && (
        <div className="account-alert account-alert-error">
          {t.verify}{' '}
          <button className="account-verify-btn" onClick={async () => {
            try {
              const { sendEmailVerification } = await import('firebase/auth');
              await sendEmailVerification(currentUser, { url: `${window.location.origin}${pathname}` });
              setUpdateMessage(t.verifySent);
            } catch { setUpdateError(t.verifyFail); }
          }}>{t.verifyBtn}</button>
        </div>
      )}
      <LoyaltyProgressBar lang={lang} />

      <div className="account-grid">
        <div className="account-card">
          <div className="account-card-header">
            <Ticket size={20} color="var(--accent)" />
            <h2>{t.vip}</h2>
          </div>
          <div className="account-discount-banner">
            {vipTier.percent > 0 ? (
              <>
                <p>{t.vipOn}</p>
                <div className="account-discount-code">−{discountLabel(vipTier)}</div>
              </>
            ) : discountCode ? (
              <>
                <p>{t.vipCode}</p>
                <div className="account-discount-code">{discountCode}</div>
              </>
            ) : (
              <p>{vipNext
                ? t.vipNext(vipNext.threshold - purchaseCount, discountLabel(vipNext), vipNext.name)
                : t.vipWait}</p>
            )}
          </div>
        </div>

        <div className="account-card">
          <div className="account-card-header">
            <Music size={20} color="var(--accent)" />
            <h2>{t.myBeats}</h2>
          </div>
          {beats.length > 0 ? (
            <ul className="account-purchases-list">
              {beats.map((purchase, idx) => (
                <li key={idx}>
                  <span><Music size={16} /> {purchase.product}</span>
                  <span className="account-purchase-type">
                    {purchase.amount ? `${purchase.amount}€` : ''}
                    {purchase.expiresAt && (() => {
                      const days = Math.ceil((new Date(purchase.expiresAt) - Date.now()) / 864e5);
                      return <> · {days > 0 ? t.left(days) : t.expired}</>;
                    })()}
                    {purchase.downloads?.length > 0 ? (
                      purchase.downloads.map((d) => (
                        <React.Fragment key={d.label}> · <a href={d.url}>{d.label}</a></React.Fragment>
                      ))
                    ) : purchase.source === 'polar' && (
                      <> · <a href="https://polar.sh/visionsound/portal" target="_blank" rel="noopener noreferrer">{t.files}</a></>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="account-empty-state">
              <AlertCircle size={36} opacity={0.5} />
              <p>{t.noBeats}</p>
              <a href={base} className="btn-outline" style={{ marginTop: 16, display: 'inline-block' }}>{t.seeBeats}</a>
            </div>
          )}
        </div>

        <Favorites t={t} base={base} />

        <div className="account-card">
          <div className="account-card-header">
            <ShoppingBag size={20} color="var(--accent)" />
            <h2>{t.mySongs}</h2>
          </div>
          {songs.length > 0 ? (
            <ul className="account-purchases-list">
              {songs.map((purchase, idx) => (
                <li key={idx}>
                  <span><ShoppingBag size={16} /> {purchase.product}</span>
                  <span className="account-purchase-type">{purchase.amount ? `${purchase.amount}€` : ''}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="account-empty-state">
              <AlertCircle size={36} opacity={0.5} />
              <p>{t.noSongs}</p>
            </div>
          )}
        </div>

        <div className="account-card">
          <div className="account-card-header">
            <Ticket size={20} color="var(--accent)" />
            <h2>{t.profile}</h2>
          </div>
          <form onSubmit={handleUpdateProfile} className="account-form account-form-inline">
            {updateMessage && <div className="account-alert account-alert-success">{updateMessage}</div>}
            {updateError && <div className="account-alert account-alert-error">{updateError}</div>}

            <input type="text" placeholder={t.newName} value={newUsername} onChange={e => setNewUsername(e.target.value)} />
            <input type="password" placeholder={t.newPass} value={newPassword} onChange={e => setNewPassword(e.target.value)} minLength="6" />
            <button type="submit" className="btn-primary">{t.save}</button>
          </form>
        </div>

        <div className="account-card">
          <div className="account-card-header">
            <Ticket size={20} color="var(--accent)" />
            <h2>{t.listH}</h2>
          </div>
          <p style={{ opacity: .8, lineHeight: 1.5, marginTop: 0 }}>{subscriberOfferActive() ? t.listOffer : ''}{t.list}</p>
          {optIn === 'ok' ? (
            <div className="account-alert account-alert-success">{subscriberOfferActive() ? <>{t.listOkOffer} <a href={base}>{t.seeBeats}</a></> : t.listOk}</div>
          ) : (
            <button type="button" className="btn-primary" disabled={optIn === 'busy' || !currentUser?.email}
              onClick={async () => {
                setOptIn('busy');
                try {
                  const r = await fetch('/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: currentUser.email, preference: 'beats', source: 'account_optin' }) });
                  if (r.ok) saveOffer((await r.json().catch(() => ({}))).offer);
                  setOptIn(r.ok ? 'ok' : 'err');
                } catch { setOptIn('err'); }
              }}>
              {optIn === 'busy' ? '...' : t.listBtn}
            </button>
          )}
          {optIn === 'err' && <div className="account-alert account-alert-error">{t.listErr}</div>}
        </div>
      </div>
    </div>
  );
}

export default Account;
