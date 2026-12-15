import React, { useEffect } from 'react';
import { Play } from 'lucide-react';
import StatsStrip from '../components/StatsStrip';
import ShareButtons from '../components/ShareButtons';
import stats from '../data/stats.json';
import { CHARITY, DONATIONS, CAUSE_PATH, CAUSE_STEPS, sumStreams } from '../data/charity';
import './HomeV2.css';

// Σελίδα που εξηγεί πού πάνε τα έσοδα από τα streams. Φτιαγμένη για να τη στέλνεις σε οργανισμούς και κόσμο.
const MONTHS = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
const fmtDate = (d) => { const x = new Date(d); return isNaN(x) ? '' : `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`; };
const eur = (n) => n.toLocaleString('el-GR', { style: 'currency', currency: 'EUR' });

const TITLE = 'Κάθε stream μετράει | Black Vybez';
const DESC = 'Όλα τα έσοδα από τα streams του Black Vybez στο Spotify πάνε σε φιλανθρωπικό σκοπό. Πώς λειτουργεί, τα νούμερα και κάθε δωρεά με απόδειξη.';

export default function Cause() {
  useEffect(() => {
    const prev = document.title;
    document.title = TITLE;
    const m = document.querySelector('meta[name="description"]');
    const prevDesc = m?.getAttribute('content');
    m?.setAttribute('content', DESC);
    return () => { document.title = prev; if (m && prevDesc) m.setAttribute('content', prevDesc); };
  }, []);

  const total = sumStreams(stats);
  const given = DONATIONS.reduce((s, d) => s + (d.amount || 0), 0);

  return (
    <div className="h2">
      <section className="h2-sec" style={{ borderTop: 0, paddingTop: 140 }}>
        <div className="h2-in" style={{ maxWidth: 860 }}>
          <div className="h2-eyebrow">Black Vybez · Κάθε stream μετράει</div>
          <h1 className="h2-h2">Ακούς.<br />Και βοηθάς.</h1>
          <p className="h2-lead" style={{ maxWidth: '58ch' }}>
            Όλα τα έσοδα από τα streams της μουσικής μου στο Spotify πάνε σε {CHARITY ? <a className="h2-link" href={CHARITY.url} target="_blank" rel="noreferrer">{CHARITY.name}</a> : 'φιλανθρωπικό σκοπό'}.
            Δεν χρειάζεται να πληρώσεις, να γραφτείς ή να κάνεις κάτι άλλο. Απλά ακούς.
          </p>
          <div className="h2-cta">
            <a className="h2-btn pri" href="https://open.spotify.com/artist/6I1CYhPF8JMoaCh2zIeGe3" target="_blank" rel="noreferrer"><Play size={18} /> Άκου στο Spotify</a>
          </div>
        </div>
      </section>

      <section className="h2-sec tight">
        <div className="h2-in" style={{ maxWidth: 860 }}>
          <div className="h2-eyebrow">Πώς λειτουργεί</div>
          <h2 className="h2-h3">3 βήματα, κανένα κόστος για σένα</h2>
          <ol className="h2-steps">
            {CAUSE_STEPS.map(([t, d], i) => <li key={t}><span>{i + 1}</span><b>{t}</b><p>{d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="h2-sec tight">
        <div className="h2-in" style={{ maxWidth: 860 }}>
          <div className="h2-eyebrow">Τα νούμερα</div>
          <h2 className="h2-h3">{total.toLocaleString('el-GR')}+ streams μέχρι τώρα</h2>
          <p className="h2-lead" style={{ margin: '10px 0 0' }}>Black Vybez (rapper) και VMT (Vybezmadethis, producer). Ενημέρωση: {fmtDate(stats.updated)}.</p>
          <StatsStrip who={[['blackvybez', 'Black Vybez'], ['vmt', 'VMT']]} only="streams" inline />
        </div>
      </section>

      <section className="h2-sec tight">
        <div className="h2-in" style={{ maxWidth: 860 }}>
          <div className="h2-eyebrow">Διαφάνεια</div>
          <h2 className="h2-h3">Κάθε δωρεά, με απόδειξη</h2>
          {DONATIONS.length ? (
            <>
              <p className="h2-lead" style={{ margin: '10px 0 18px' }}>Σύνολο μέχρι σήμερα: <b style={{ color: 'var(--a)' }}>{eur(given)}</b></p>
              <ul className="cz-list">
                {DONATIONS.map((d) => (
                  <li key={d.date + d.amount}>
                    <span>{fmtDate(d.date)}</span>
                    <b>{eur(d.amount)}</b>
                    <em>{d.note}</em>
                    {d.proof && <a className="h2-link" href={d.proof} target="_blank" rel="noreferrer">Απόδειξη</a>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="h2-lead" style={{ margin: '10px 0 0' }}>Κάθε δωρεά θα δημοσιεύεται εδώ, με ημερομηνία, ποσό και απόδειξη. Έτσι βλέπεις ακριβώς πού πήγε κάθε stream.</p>
          )}
        </div>
      </section>

      <section className="h2-sec tight">
        <div className="h2-in" style={{ maxWidth: 860 }}>
          <div className="h2-eyebrow">Θες να βοηθήσεις κι άλλο;</div>
          <h2 className="h2-h3">Πες το σε έναν φίλο</h2>
          <p className="h2-lead" style={{ margin: '10px 0 18px' }}>Βάλε ένα κομμάτι σε playlist ή στείλε αυτή τη σελίδα. Κάθε νέος ακροατής μετράει.</p>
          <ShareButtons url={`https://blackvybez.gr${CAUSE_PATH}`} title="Ακούς και βοηθάς: όλα τα έσοδα από τα streams του Black Vybez στο Spotify πάνε σε φιλανθρωπικό σκοπό" />
        </div>
      </section>
    </div>
  );
}
