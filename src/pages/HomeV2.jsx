import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import beatsDataRaw from '../data/beats.json';
import releasesData from '../data/releases.json';
import { slugOf } from '../data/vmtPricing';
import StatsStrip from '../components/StatsStrip';
import OrbitHero from '../components/OrbitHero';
import stats from '../data/stats.json';
import { CHARITY, CAUSE_PATH, CAUSE_STEPS, sumStreams } from '../data/charity';
import { AudioContext } from '../context/AudioContext';
import './HomeV2.css';

const totalStreams = sumStreams(stats);
const fmtNum = (n) => n.toLocaleString('el-GR');

// Δοκιμή νέας αρχικής: ένα θέμα ανά οθόνη, το νέο single πρώτο.
// Εμφάνιση με το scroll χωρίς βιβλιοθήκη (IntersectionObserver + CSS)
function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: '0px 0px -60px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`h2-rv${on ? ' on' : ''} ${className}`} style={{ transitionDelay: `${delay}s` }}>{children}</div>;
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState('idle'); // idle | busy | ok | err
  const [msg, setMsg] = useState('');
  const send = async (e) => {
    e.preventDefault();
    if (!email) return;
    setState('busy');
    try {
      const r = await fetch('/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, preference: 'beats_and_songs', source: 'home' }) });
      const d = await r.json();
      if (r.ok && (d.success || d.emailCaptured)) { setState('ok'); setEmail(''); }
      else { setState('err'); setMsg(d.error || 'Κάτι δεν πήγε καλά. Δοκίμασε ξανά.'); }
    } catch { setState('err'); setMsg('Δεν υπάρχει σύνδεση. Δοκίμασε ξανά.'); }
  };
  return (
    <section className="h2-sec tight">
      <div className="h2-in h2-news">
        <div>
          <div className="h2-eyebrow">Newsletter</div>
          <h2 className="h2-h3">Μάθε πρώτος για κάθε νέο κομμάτι.</h2>
          <p className="h2-lead" style={{ margin: '10px 0 0' }}>Ένα mail όταν βγαίνει κάτι καινούργιο, μαζί με εκπτώσεις στα beats. Τίποτα άλλο.</p>
        </div>
        {state === 'ok' ? (
          <p className="h2-news-ok" role="status">Μπήκες. Θα τα πούμε στο επόμενο drop.</p>
        ) : (
          <form className="h2-news-form" onSubmit={send}>
            <label htmlFor="h2-mail" className="h2-sr">Το email σου</label>
            <input id="h2-mail" type="email" required placeholder="το email σου" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <button className="h2-btn pri" type="submit" disabled={state === 'busy'}>{state === 'busy' ? 'Στέλνεται…' : 'Γράψου'}</button>
            <label className="h2-news-consent">
              <input type="checkbox" required />
              <span>Θέλω να μου στέλνετε email για νέα κομμάτια και beats. Φεύγω με ένα κλικ όποτε θέλω. <a href="/privacy">Απόρρητο</a></span>
            </label>
            {state === 'err' && <p className="h2-news-err" role="alert">{msg}</p>}
          </form>
        )}
      </div>
    </section>
  );
}

const MONTHS = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'];
const fmt = (d) => { const x = new Date(d); return isNaN(x) ? '' : `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`; };

function HomeV2() {
  const { playTrack, currentTrack, isPlaying } = React.useContext(AudioContext);
  const all = releasesData.releases || [];
  const single = all[0];
  const more = all.slice(1, 7);
  const beats = (beatsDataRaw.beatslist || []).slice(0, 4);
  const isOn = (t) => currentTrack?.audioSrc === t?.audioSrc && isPlaying;
  const soon = single?.date && single.date > new Date().toISOString().slice(0, 10);
  const playSingle = () => single?.audioSrc && playTrack({ ...single, artist: 'Black Vybez' });

  return (
    <div className="h2">
      {/* 1. ΤΙ ΓΙΝΕΤΑΙ ΕΔΩ: η ιστορία πρώτα, το νέο single δίπλα */}
      <section className="h2-hero h2-ohero">
        <div className="h2-in h2-ohero-txt h2-rise">
          <div className="h2-kicker"><i /> Black Vybez · rapper και producer</div>
          <h1 className="h2-title">Ακούς.<br /><em>Και βοηθάς.</em></h1>
          <p className="h2-lead">Όλα τα έσοδα από τα streams μου στο Spotify πάνε σε {CHARITY ? <a href={CHARITY.url} target="_blank" rel="noreferrer" className="h2-link">{CHARITY.name}</a> : 'φιλανθρωπικό σκοπό'}. Εσύ ακούς μουσική, κάποιος άλλος παίρνει βοήθεια.</p>
          <div className="h2-cta">
            {single?.audioSrc && (
              <button className="h2-btn pri" onClick={playSingle}>
                {isOn(single) ? <span className="h2-eq"><i /><i /><i /><i /></span> : <Play size={18} />} {isOn(single) ? 'Παίζει' : 'Άκου το νέο single'}
              </button>
            )}
            <Link className="h2-btn" to={CAUSE_PATH}>Πώς λειτουργεί <ArrowUpRight size={16} /></Link>
          </div>
        </div>
        <OrbitHero photo="/assets/uploads/bv-hero-cut.webp" covers={all.slice(0, 6).map((r) => r.cover).filter(Boolean)} streams={fmtNum(totalStreams)} />
        <div className="h2-in h2-ohero-foot">
          <button className="h2-ohero-single" onClick={playSingle} aria-label={`Άκου το ${single?.title}`}>
            <img src={single?.cover} alt="" width="56" height="56" />
            <span>{isOn(single) ? <Pause size={16} /> : <Play size={16} />}</span>
          </button>
          <div className="h2-now">
            <span className="h2-now-k">{soon ? 'Κυκλοφορεί' : 'Νέο single'} · {fmt(single?.date)}</span>
            <b>{single?.title}</b>
            <span className="h2-now-links">
              {soon && single?.presave && <a href={single.presave} target="_blank" rel="noreferrer">Pre-save</a>}
              {single?.spotify && <a href={single.spotify} target="_blank" rel="noreferrer">Spotify</a>}
              {single?.youtube && <a href={single.youtube} target="_blank" rel="noreferrer">YouTube</a>}
              {single?.buy && <a href={single.buy} target="_blank" rel="noreferrer">Αγόρασε</a>}
            </span>
          </div>
          <div className="h2-hero-stats"><b>{fmtNum(totalStreams)}+</b> streams μέχρι τώρα</div>
        </div>
      </section>

      {/* 2. ΚΑΘΕ STREAM ΜΕΤΡΑΕΙ: ψηλά, όχι στο τέλος */}
      <section className="h2-sec tight">
        <div className="h2-in">
          <Reveal>
            <div className="h2-eyebrow">Κάθε stream μετράει</div>
            <h2 className="h2-h3">Πώς βοηθάς σε 3 βήματα</h2>
          </Reveal>
          <ol className="h2-steps">
            {CAUSE_STEPS.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.06}>
                <li><span>{i + 1}</span><b>{t}</b><p>{d}</p></li>
              </Reveal>
            ))}
          </ol>
          <StatsStrip who={[['blackvybez', 'Black Vybez'], ['vmt', 'VMT']]} only="streams" inline />
          <div className="h2-cta">
            <a className="h2-btn pri" href="https://open.spotify.com/artist/6I1CYhPF8JMoaCh2zIeGe3" target="_blank" rel="noreferrer"><Play size={18} /> Άκου στο Spotify</a>
            <Link className="h2-btn" to={CAUSE_PATH}>Όλη η ιστορία <ArrowUpRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* 2. ΠΑΛΙΡΡΟΙΑ */}
      <section className="h2-sec">
        <div className="h2-in h2-album">
          <Reveal>
            <img className="h2-album-art" src="/assets/uploads/palirroia-artwork.webp" alt="ΠΑΛΙΡΡΟΙΑ, το album του Black Vybez" loading="lazy" width="800" height="800" />
          </Reveal>
          <Reveal delay={0.08}>
            <div className="h2-eyebrow">Το album</div>
            <h2 className="h2-h2">ΠΑΛΙΡΡΟΙΑ</h2>
            <p className="h2-lead">Το νερό δεν ρωτάει. Απλά παρασέρνει τα πάντα. Τα singles βγαίνουν ένα ένα, το album έρχεται.</p>
            <Link className="h2-btn" to="/releases">Όλες οι κυκλοφορίες <ArrowUpRight size={16} /></Link>
          </Reveal>
        </div>
      </section>

      {/* 3. ΚΥΚΛΟΦΟΡΙΕΣ */}
      <section className="h2-sec tight">
        <div className="h2-in">
          <div className="h2-row-head">
            <h2 className="h2-h3">Κυκλοφορίες</h2>
            <Link to="/releases" className="h2-more">Όλες <ArrowUpRight size={14} /></Link>
          </div>
          <div className="h2-rels">
            {more.map((r, i) => (
              <Reveal key={r.slug} delay={i * 0.04}>
                <Link to={`/releases/${r.slug}`} className="h2-rel">
                  <img src={r.cover} alt={r.title} loading="lazy" width="600" height="600" />
                  <b>{r.title}</b>
                  <span>{r.type || 'Single'}{r.date ? ` · ${r.date.slice(0, 4)}` : ''}</span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. BEATS */}
      <section className="h2-sec tight">
        <div className="h2-in">
          <div className="h2-row-head">
            <h2 className="h2-h3">Beats</h2>
            <Link to="/beats" className="h2-more">Beatstore <ArrowUpRight size={14} /></Link>
          </div>
          <div className="h2-beats">
            {beats.map((b) => (
              <div key={b.title} className={'h2-beat' + (isOn(b) ? ' on' : '')} onClick={() => playTrack(b)} data-track={`${isOn(b) ? 'pause' : 'play'}:${slugOf(b.title)}`}>
                <img src={b.cover} alt="" loading="lazy" width="56" height="56" />
                <button className="h2-play" aria-label="Play" data-track={`${isOn(b) ? 'pause' : 'play'}:${slugOf(b.title)}`}>{isOn(b) ? <Pause size={16} /> : <Play size={16} />}</button>
                <div className="h2-beat-t">
                  <b>{b.title}</b>
                  <span>{b.bpm} BPM · {b.key} · {(b.tags || []).join(' · ')}</span>
                </div>
                <Link to={`/beats/${slugOf(b.title)}`} className="h2-btn sm" onClick={(e) => e.stopPropagation()} data-track={`lease:${slugOf(b.title)}`}>Lease</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. NEWSLETTER */}
      <Newsletter />
    </div>
  );
}

export default HomeV2;
