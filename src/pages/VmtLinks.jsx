import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Play, ArrowRight } from 'lucide-react';
import data from '../data/vmt_links.json';
import beatsData from '../data/beats.json';
import { slugOf, priceFor } from '../data/vmtPricing';
import { VMT_TEXT, langFromPath, beatsBase, otherLangPath } from '../data/vmtI18n';
import { chooseLang } from '../utils/storeLang';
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

const TEXT = {
  el: {
    title: 'Παίξε τα beats | vybezmadethis', lead: 'Παίξε με το beat πριν το πάρεις', play: 'Παίξ’ το', playFree: 'Παίξ’ το δωρεάν', get: 'Πάρ’ το',
    getFrom: (p) => `Πάρ’ το από ${p}`, from: (p) => `από ${p}`, more: 'Παίξε κι αυτά', others: 'Όλα τα άλλα beats', store: 'Πήγαινε στο store',
    cover: (n) => `Εξώφυλλο ${n}`, playA: (n) => `Παίξε το ${n}`, getA: (n, p) => `Πάρε το ${n} από ${p}`,
  },
  en: {
    title: 'Play the beats | vybezmadethis', lead: 'Play with the beat before you get it', play: 'Play it', playFree: 'Play it for free', get: 'Get it',
    getFrom: (p) => `Get it from ${p}`, from: (p) => `from ${p}`, more: 'Play these too', others: 'All the other beats', store: 'Go to the store',
    cover: (n) => `${n} cover`, playA: (n) => `Play ${n}`, getA: (n, p) => `Get ${n} from ${p}`,
  },
};

export default function VmtLinks() {
  const { pathname, search } = useLocation();
  const lang = langFromPath(pathname);
  const t = TEXT[lang];
  const { money } = VMT_TEXT[lang];
  useEffect(() => {
    const prev = document.title;
    document.title = t.title;
    document.documentElement.lang = lang;
    return () => { document.title = prev; document.documentElement.lang = 'el'; };
  }, [lang, t]);

  // Κρατάει από πού ήρθε (?from=ig, ?from=tiktok) και το περνάει στα επόμενα links, για να μετράμε σωστά
  const from = (new URLSearchParams(window.location.search).get('from') || 'bio').replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'bio';
  const playUrl = (p) => `https://play.blackvybez.gr/${p.play}/?from=${from}`;
  const buyUrl = (p) => `${beatsBase(lang)}/${slugOf(p.title)}?from=${from}`;
  const specs = (b) => `${styleOf(b)}, ${b.bpm} BPM`;
  const [first, ...rest] = items;

  return (
    <div className="vmt vml">
      <div className="vml-wrap">
        <header className="vml-head">
          <Link className="vml-lang" to={otherLangPath(pathname, lang) + search} onClick={() => chooseLang(lang === 'en' ? 'el' : 'en')} hrefLang={lang === 'en' ? 'el' : 'en'} aria-label={lang === 'en' ? 'Ελληνικά' : 'English'}>{lang === 'en' ? 'EL' : 'EN'}</Link>
          <img src="/assets/vmt/vmt-logo-white.png" alt="" />
          <h1>VYBEZMADETHIS</h1>
          <p>{t.lead}</p>
        </header>

        {first && (
          <section className="vml-first">
            <a href={playUrl(first)} aria-label={t.playA(first.title)}><img src={first.beat.cover} width="1000" height="1000" alt={t.cover(first.title)} /></a>
            <div className="vml-first-body">
              <div><h2>{first.title}</h2><p>{specs(first.beat)}</p></div>
              <a className="vml-play" href={playUrl(first)}><Play size={22} fill="currentColor" aria-hidden="true" /> {t.playFree}</a>
              <a className="vml-buy" href={buyUrl(first)}>{t.getFrom(money(priceFor(first.beat, 'mp3')))}</a>
            </div>
          </section>
        )}

        <h3 className="vml-more">{t.more}</h3>
        <ul className="vml-list">
          {rest.map((p) => (
            <li key={p.play} className="vml-row">
              <a className="vml-row-cover" href={playUrl(p)} tabIndex={-1} aria-hidden="true"><img src={p.beat.cover} width="104" height="104" loading="lazy" alt="" /></a>
              <div className="vml-row-body">
                <div className="vml-row-text"><strong>{p.title}</strong><span>{specs(p.beat)}</span></div>
                <div className="vml-row-btns">
                  <a className="vml-mini on" href={playUrl(p)} aria-label={t.playA(p.title)}><Play size={15} fill="currentColor" aria-hidden="true" /> {t.play}</a>
                  <a className="vml-mini" href={buyUrl(p)} aria-label={t.getA(p.title, money(priceFor(p.beat, 'mp3')))}>{t.get}</a>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <h3 className="vml-more">{t.others}</h3>
        <ul className="vml-grid">
          {others.map((b) => (
            <li key={b.title}>
              <a className="vml-tile" href={buyUrl(b)}>
                <img src={b.cover} width="220" height="220" loading="lazy" alt="" />
                <span className="vml-tile-text"><strong>{b.title}</strong><span>{specs(b)}</span><em>{t.from(money(priceFor(b, 'mp3')))}</em></span>
              </a>
            </li>
          ))}
        </ul>

        <a className="vml-all" href={`${beatsBase(lang)}?from=${from}`}>{t.store} <ArrowRight size={20} aria-hidden="true" /></a>
      </div>
    </div>
  );
}
