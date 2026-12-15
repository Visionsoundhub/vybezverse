import { useState, useContext, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Play, Pause, Music, Disc3, ShoppingBag, ExternalLink, ArrowRight, ArrowUpRight, Download, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import releasesData from '../data/releases.json';
import stats from '../data/stats.json';
import { CAUSE_PATH, sumStreams } from '../data/charity';
import { AudioContext } from '../context/AudioContext';
import { openCheckout } from '../utils/lemon';
import './ReleasesPage.css';

const BUY = 'https://blackvybez.lemonsqueezy.com';
const BUNDLE_TIP = 'MP3 (κανονική έκδοση) + Slowed & Reverb + Sped Up εκδόσεις.';

const SPOTIFY = 'https://open.spotify.com/artist/6I1CYhPF8JMoaCh2zIeGe3';
const APPLE = 'https://music.apple.com/gr/artist/black-vybez/1510069891';
const YOUTUBE = 'https://www.youtube.com/@BlackVybezwiththeflow';

const totalStreams = sumStreams(stats).toLocaleString('el-GR');
const fmtDate = (d, year = true) => { const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('el-GR', { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}) }); };
const isFuture = (d) => d && d > new Date().toISOString().slice(0, 10);

// Τα links ακρόασης μιας κυκλοφορίας, ίδια λογική με πριν
function streamLinks(it) {
  if (it.noStreaming) return [it.presave && ['Pre-save', it.presave], ['YouTube', it.youtube || YOUTUBE]].filter(Boolean);
  return [!it.noSpotify && ['Spotify', it.spotify || SPOTIFY], ['Apple', it.apple || APPLE], ['YouTube', it.youtube || YOUTUBE]].filter(Boolean);
}

// Εμφάνιση με το scroll
function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setOn(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: '0px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`rl-rv${on ? ' on' : ''} ${className}`} style={{ transitionDelay: `${delay}s` }}>{children}</div>;
}

const Eq = () => <span className="rl-eq"><i /><i /><i /><i /></span>;

// Το εξώφυλλο είναι το κουμπί play. Χωρίς ήχο στο site, πάει στη σελίδα της κυκλοφορίας.
function Cover({ it, on, play, big }) {
  const inner = (
    <>
      {it.cover ? <img src={it.cover} alt={it.title} loading={big ? 'eager' : 'lazy'} /> : <Disc3 size={big ? 80 : 52} className="rl-disc" />}
      {it.type && <span className="rl-badge">{it.type}</span>}
      {it.audioSrc && <span className="rl-play">{on ? <Eq /> : <Play size={big ? 30 : 22} fill="currentColor" />}</span>}
    </>
  );
  if (it.localAudio && it.audioSrc) return <button type="button" className={'rl-cover' + (big ? ' big' : '')} onClick={play} aria-label={`${on ? 'Παύση' : 'Άκου το'} ${it.title}`}>{inner}</button>;
  if (it.slug && !it.comingSoon) return <Link to={`/releases/${it.slug}`} className={'rl-cover' + (big ? ' big' : '')}>{inner}</Link>;
  return <div className={'rl-cover' + (big ? ' big' : '')}>{inner}</div>;
}

function Chips({ it }) {
  return (
    <div className="rl-chips">
      {streamLinks(it).map(([l, u]) => <a key={l} href={u} target="_blank" rel="noreferrer" data-track={l === 'Pre-save' ? `presave:${it.slug}` : undefined}>{l} <ArrowUpRight size={11} /></a>)}
    </div>
  );
}

function Buy({ it, small }) {
  return (
    <div className={'rl-buy' + (small ? ' sm' : '')}>
      <a href={it.buy || BUY} onClick={(e) => openCheckout(e, it.buy || BUY)} target="_blank" rel="noreferrer" className="btn-primary tip rl-btn" data-tip={BUNDLE_TIP}>
        <ShoppingBag size={14} /> Αγόρασε{it.price ? ` ${it.price}` : ''}
      </a>
      {it.downloadSrc && (
        <a href={it.freeLink || it.downloadSrc} {...(it.freeLink ? { target: '_blank', rel: 'noreferrer' } : { download: `${it.title}.mp3` })} className="btn-outline rl-btn">
          <Download size={14} /> Δωρεάν
        </a>
      )}
    </div>
  );
}

function Soon({ it }) {
  return it.presave ? (
    <div className="rl-soon">
      <span>Βγαίνει {fmtDate(it.date, false)}</span>
      <a href={it.presave} target="_blank" rel="noreferrer" data-track={`presave:${it.slug}`} className="btn-primary rl-btn">Pre-save</a>
    </div>
  ) : <div className="rl-soon dash">Coming soon</div>;
}

function Releases() {
  const [tab, setTab] = useState('singles');
  const reduce = useReducedMotion();
  const { playTrack, currentTrack, isPlaying } = useContext(AudioContext);
  const singles = releasesData.releases || [];
  const latest = singles[0];
  const items = tab === 'singles' ? singles.slice(1) : releasesData.upcoming || [];
  const isOn = (it) => !!it.audioSrc && currentTrack?.audioSrc === it.audioSrc && isPlaying;
  const play = (it) => playTrack({ title: it.title, cover: it.cover, audioSrc: it.audioSrc, artist: 'Black Vybez' });

  return (
    <div className="container hm rl" style={{ paddingTop: '130px', paddingBottom: '110px', background: 'none' }}>

      <div className="rl-kicker">Music catalog</div>
      <h1 className="rl-h1">Κάθε track, μια <span>συχνότητα</span></h1>

      {/* Listen everywhere */}
      <div className="rl-everywhere">
        <a href={SPOTIFY} target="_blank" rel="noreferrer"><button className="btn-primary"><Play size={16} style={{ marginRight: 8, verticalAlign: -3 }} />Spotify</button></a>
        <a href={APPLE} target="_blank" rel="noreferrer"><button className="btn-outline"><Music size={16} style={{ marginRight: 8, verticalAlign: -3 }} />Apple Music</button></a>
        <a href={YOUTUBE} target="_blank" rel="noreferrer"><button className="btn-outline"><ExternalLink size={16} style={{ marginRight: 8, verticalAlign: -3 }} />YouTube</button></a>
      </div>

      {/* Η ιστορία: τα streams πάνε σε φιλανθρωπικό σκοπό */}
      <Link to={CAUSE_PATH} className="rl-cause">
        <i><Heart size={16} /></i>
        <span><b>Κάθε stream μετράει.</b> Όλα τα έσοδα από τα streams μου στο Spotify πάνε σε φιλανθρωπικό σκοπό. Μέχρι τώρα: <em>{totalStreams}+ streams</em>.</span>
        <u>Πώς λειτουργεί <ArrowRight size={14} /></u>
      </Link>

      {/* Το νέο, μεγάλο */}
      {latest && (
        <Reveal className="rl-new">
          <Cover it={latest} on={isOn(latest)} play={() => play(latest)} big />
          <div className="rl-new-txt">
            <div className="rl-kicker">{isFuture(latest.date) ? 'Έρχεται' : 'Νέο'} {latest.tag || 'single'} · {fmtDate(latest.date)}</div>
            <h2>{latest.title}</h2>
            {latest.artists && <p className="rl-artists">{latest.artists}</p>}
            {latest.description && <p className="rl-desc">{latest.description}</p>}
            <div className="rl-new-acts">
              {latest.localAudio && latest.audioSrc && (
                <button type="button" className={'btn-primary rl-btn rl-big' + (isOn(latest) ? ' on' : '')} onClick={() => play(latest)}>
                  {isOn(latest) ? <><Pause size={16} fill="currentColor" /> Παίζει</> : <><Play size={16} fill="currentColor" /> Άκουσέ το</>}
                </button>
              )}
              {latest.slug && <Link to={`/releases/${latest.slug}`} className="btn-outline rl-btn rl-big">Προβολή <ArrowRight size={14} /></Link>}
            </div>
            <Chips it={latest} />
            {latest.comingSoon ? <Soon it={latest} /> : <Buy it={latest} />}
            {!latest.comingSoon && latest.acapella && <a className="rl-extra" href={latest.acapella} target="_blank" rel="noreferrer"><Download size={12} /> Δωρεάν acapella</a>}
          </div>
        </Reveal>
      )}

      {/* Tabs */}
      <div className="rl-tabs">
        {['singles', 'albums'].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={tab === t ? 'btn-primary' : 'btn-outline'}>
            {t === 'singles' ? 'Όλα τα singles' : 'EPs / Albums'}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab}
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? {} : { opacity: 0, y: -16 }}
          transition={{ duration: 0.28 }}
          className="rl-grid">
          {items.map((it, i) => (
            <Reveal key={it.slug || i} delay={(i % 4) * 0.07} className={'rl-card' + (isOn(it) ? ' playing' : '')}>
              <Cover it={it} on={isOn(it)} play={() => play(it)} />
              <div className="rl-body">
                {it.slug && !it.comingSoon
                  ? <Link to={`/releases/${it.slug}`} className="rl-title">{it.title}</Link>
                  : <span className="rl-title">{it.title}</span>}
                <p className="rl-meta">{it.tag}{it.tracks ? ` · ${it.tracks} tracks` : ''}{it.date && !it.comingSoon ? ` · ${fmtDate(it.date)}` : ''}</p>
                {it.comingSoon ? <Soon it={it} /> : (
                  <>
                    <Chips it={it} />
                    <Buy it={it} small />
                    {it.acapella && <a className="rl-extra" href={it.acapella} target="_blank" rel="noreferrer"><Download size={12} /> Δωρεάν acapella</a>}
                  </>
                )}
              </div>
            </Reveal>
          ))}
        </motion.div>
      </AnimatePresence>

    </div>
  );
}

export default Releases;
