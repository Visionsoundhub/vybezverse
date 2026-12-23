import { useEffect } from 'react';
import { Play, ArrowRight } from 'lucide-react';
import data from '../data/vmt_links.json';
import beatsData from '../data/beats.json';
import { slugOf, priceFor, euro } from '../data/vmtPricing';
import './VmtStore.css';
import './VmtLinks.css';

// Η σελίδα για το link στο bio του vybezmadethis: μόνο beats.
// Ποιο beat είναι πρώτο: αλλάζεις το "featured" στο src/data/vmt_links.json. Νέο beat με live pads: μία γραμμή στο "playable".
const styleOf = (b) => { const t = b.tags?.includes('afrotrap') ? 'afrotrap' : b.tags?.[0] || 'beat'; return t[0].toUpperCase() + t.slice(1); };
const items = data.playable
  .map((p) => ({ ...p, beat: beatsData.beatslist.find((b) => b.title === p.title && b.status !== 'sold') }))
  .filter((p) => p.beat)
  .sort((a, b) => (b.title === data.featured) - (a.title === data.featured));
// Όλα τα άλλα beats του store, έρχονται μόνα τους από το beats.json
const others = beatsData.beatslist.filter((b) => b.status !== 'sold' && !items.some((p) => p.title === b.title));

export default function VmtLinks() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Παίξε τα beats | vybezmadethis';
    return () => { document.title = prev; };
  }, []);

  // Κρατάει από πού ήρθε (?from=ig, ?from=tiktok) και το περνάει στα επόμενα links, για να μετράμε σωστά
  const from = (new URLSearchParams(window.location.search).get('from') || 'bio').replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'bio';
  const playUrl = (p) => `https://play.blackvybez.gr/${p.play}/?from=${from}`;
  const buyUrl = (p) => `/beats/${slugOf(p.title)}?from=${from}`;
  const specs = (b) => `${styleOf(b)}, ${b.bpm} BPM`;
  const [first, ...rest] = items;

  return (
    <div className="vmt vml">
      <div className="vml-wrap">
        <header className="vml-head">
          <img src="/assets/vmt/vmt-logo-white.png" alt="" />
          <h1>VYBEZMADETHIS</h1>
          <p>Παίξε με το beat πριν το πάρεις</p>
        </header>

        {first && (
          <section className="vml-first">
            <a href={playUrl(first)} aria-label={`Παίξε το ${first.title}`}><img src={first.beat.cover} width="1000" height="1000" alt={`Εξώφυλλο ${first.title}`} /></a>
            <div className="vml-first-body">
              <div><h2>{first.title}</h2><p>{specs(first.beat)}</p></div>
              <a className="vml-play" href={playUrl(first)}><Play size={22} fill="currentColor" aria-hidden="true" /> Παίξ’ το δωρεάν</a>
              <a className="vml-buy" href={buyUrl(first)}>Πάρ’ το από {euro(priceFor(first.beat, 'mp3'))}</a>
            </div>
          </section>
        )}

        <h3 className="vml-more">Παίξε κι αυτά</h3>
        <ul className="vml-list">
          {rest.map((p) => (
            <li key={p.play} className="vml-row">
              <a className="vml-row-cover" href={playUrl(p)} tabIndex={-1} aria-hidden="true"><img src={p.beat.cover} width="104" height="104" loading="lazy" alt="" /></a>
              <div className="vml-row-body">
                <div className="vml-row-text"><strong>{p.title}</strong><span>{specs(p.beat)}</span></div>
                <div className="vml-row-btns">
                  <a className="vml-mini on" href={playUrl(p)} aria-label={`Παίξε το ${p.title}`}><Play size={15} fill="currentColor" aria-hidden="true" /> Παίξ’ το</a>
                  <a className="vml-mini" href={buyUrl(p)} aria-label={`Πάρε το ${p.title} από ${euro(priceFor(p.beat, 'mp3'))}`}>Πάρ’ το</a>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <h3 className="vml-more">Όλα τα άλλα beats</h3>
        <ul className="vml-grid">
          {others.map((b) => (
            <li key={b.title}>
              <a className="vml-tile" href={buyUrl(b)}>
                <img src={b.cover} width="220" height="220" loading="lazy" alt="" />
                <span className="vml-tile-text"><strong>{b.title}</strong><span>{specs(b)}</span><em>από {euro(priceFor(b, 'mp3'))}</em></span>
              </a>
            </li>
          ))}
        </ul>

        <a className="vml-all" href={`/beats?from=${from}`}>Πήγαινε στο store <ArrowRight size={20} aria-hidden="true" /></a>
      </div>
    </div>
  );
}
