import { useLayoutEffect, useMemo, useRef } from 'react';
import { Play, Heart, Music2, Disc3, Sparkles } from 'lucide-react';
import './OrbitHero.css';

// Δαχτυλίδι με κάρτες που γυρίζει γύρω από το κεφάλι. Η σκηνή είναι σταθερή 1440x600 και μικραίνει με το πλάτος.
// Κάθε κάρτα κόβεται σε λεπτές κάθετες λωρίδες πάνω σε κύλινδρο ακτίνας R, ώστε να καμπυλώνει.
const R = 390;
const MAXSTEP = 3.4;
const RAD = Math.PI / 180;
const ICONS = { play: Play, heart: Heart, note: Music2, disc: Disc3, spark: Sparkles };

function Panel({ k, x, W, H }) {
  if (k === 'card') {
    const Ic = ICONS[x.ic] || Music2;
    return (
      <div className={'oh-pn glass' + (x.hot ? ' hot' : '')} style={{ width: W, height: H }}>
        <div className="oh-ct">
          <i><Ic size={14} strokeWidth={2.4} /></i>
          <b style={{ top: H / 2 - 23 }}>{x.t}</b>
          <small style={{ top: H / 2 + 4 }}>{x.s}</small>
        </div>
      </div>
    );
  }
  if (k === 'tile') return <div className="oh-pn tile" style={{ width: W, height: H, backgroundImage: `url(${x})` }} />;
  return <div className={'oh-pn ' + k} style={{ width: W, height: H }} />;
}

export default function OrbitHero({ photo, covers = [], streams, seconds = 46 }) {
  const root = useRef(null);
  const spin = useRef(null);
  const pnls = useRef([]);
  // Κάρτες κειμένου και τετράγωνα εξώφυλλα εναλλάξ, χωρίς άδεια κουτιά. Το πλάτος κάθε κάρτας βγαίνει από το κείμενό της.
  // [γωνία, τόξο, y, ύψος, είδος, περιεχόμενο]
  const coverKey = covers.join('|'); // το covers έρχεται νέο array σε κάθε render: χωρίς αυτό το δαχτυλίδι ξεκινούσε από την αρχή
  const P = useMemo(() => {
    const cards = [
      [-40, { ic: 'note', t: `${streams}+`, s: 'streams μέχρι τώρα', hot: 1 }],
      [85, { ic: 'play', t: 'Ακούς', s: 'Στο Spotify, όπως πάντα.' }],
      [-25, { ic: 'heart', t: 'Βοηθάς', s: 'Τα έσοδα του Spotify δίνονται.' }],
      [90, { ic: 'disc', t: 'Beats', s: 'Για καλλιτέχνες.' }],
      [-35, { ic: 'spark', t: 'ΠΑΛΙΡΡΟΙΑ', s: 'Το album έρχεται.' }],
      [75, { ic: 'heart', t: 'Κάθε stream', s: 'μετράει.' }],
    ];
    const tileY = [70, -15, 60, -5, 75, -10];
    const T = 118, CH = 80;
    const items = [];
    cards.forEach(([y, x], i) => {
      items.push([Math.round(64 + Math.max(x.t.length * 15, x.s.length * 6.8) + 26), y, CH, 'card', x]);
      if (covers[i]) items.push([T, tileY[i], T, 'tile', covers[i]]);
    });
    const arcs = items.map((it) => it[0] / (R * RAD));
    const gap = (360 - arcs.reduce((a, b) => a + b, 0)) / items.length;
    let at = -arcs[0] / 2;
    return items.map((it, i) => {
      const phi = at + arcs[i] / 2; at += arcs[i] + gap;
      return [phi, arcs[i], it[1], it[2], it[3], it[4]];
    });
  }, [streams, coverKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Η σκηνή μικραίνει με το πλάτος. Στο κινητό δείχνει μόνο το κεντρικό κομμάτι (760px) με το κεφάλι.
  useLayoutEffect(() => {
    const el = root.current;
    const fit = (w) => {
      const mob = w < 900, view = mob ? 760 : 1440;
      el.style.setProperty('--oh-s', String(w / view));
      el.style.setProperty('--oh-x', mob ? '-340px' : '0px');
      el.classList.toggle('mob', mob);
    };
    fit(el.clientWidth);
    const ro = new ResizeObserver(([e]) => fit(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = root.current, sp = spin.current;
    const still = navigator.webdriver || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.classList.toggle('still', !!still);
    const back = P.map(() => null);
    const place = (a) => {
      sp.style.transform = `rotateY(${a.toFixed(2)}deg)`;
      P.forEach((p, i) => {
        const b = Math.cos((p[0] + a) * RAD) < 0.02;
        if (b !== back[i] && pnls.current[i]) { back[i] = b; pnls.current[i].classList.toggle('bk', b); }
      });
    };
    place(0);
    if (still) return undefined;
    let raf = 0, last = performance.now(), ang = 0, vis = true;
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; });
    io.observe(el);
    const f = (now) => {
      const dt = Math.min(now - last, 100); last = now;
      if (vis && !document.hidden) { ang += (dt / 1000) * (360 / seconds); place(ang); }
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [P, seconds]);

  return (
    <div ref={root} className="oh" aria-hidden="true">
      <div className="oh-stage">
        <div className="oh-glow" />
        <svg className="oh-lines" viewBox="0 0 1440 680">
          <path className="base" d="M215 375C215 450 290 520 520 535" />
          <path className="base" d="M1230 460C1228 510 1160 545 930 555" />
          <path className="pulse" d="M215 375C215 450 290 520 520 535" />
          <path className="pulse r" d="M1230 460C1228 510 1160 545 930 555" />
        </svg>
        <div className="oh-scene"><div className="oh-world">
          <img className="oh-man" src={photo} alt="" width="580" height="491" fetchPriority="high" />
          <div className="oh-ringwrap"><div className="oh-orb">
            <div className="oh-path" style={{ width: 2 * (R + 3), height: 2 * (R + 3), left: -(R + 3), top: -(R + 3) }} />
            <div className="oh-spin" ref={spin}>
              {P.map((p, pi) => {
                const [phi, arc, y, H, k, x] = p;
                const n = Math.ceil(arc / MAXSTEP), d = arc / n, W = R * arc * RAD, slice = W / n;
                const chord = 2 * R * Math.sin((d * RAD) / 2) + 1.2, z = R * Math.cos((d * RAD) / 2);
                return (
                  <div key={pi} className="oh-pnl" ref={(e) => { pnls.current[pi] = e; }}>
                    {Array.from({ length: n }, (_, i) => (
                      <div key={i} className="oh-st" style={{ width: chord, height: H, left: -chord / 2, top: y - H / 2, transform: `rotateY(${(phi - arc / 2 + d * (i + 0.5)).toFixed(3)}deg) translateZ(${z.toFixed(2)}px)` }}>
                        <div style={{ position: 'absolute', top: 0, left: -(i * slice) - (chord - slice) / 2 }}>
                          <Panel k={k} x={x} W={W} H={H} />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div></div>
        </div></div>

        <div className="oh-card L"><div className="oh-float">
          <span className="oh-wave"><b /><b /><b /><b /><b /></span>
          <h4>Κάθε stream<br />μετράει.</h4>
          <p>{streams}+ μέχρι<br />τώρα.</p>
        </div></div>
        <div className="oh-card R"><div className="oh-float">
          <span className="oh-stack">{covers.slice(0, 3).map((s) => <i key={s} style={{ backgroundImage: `url(${s})` }} />)}<i className="plus"><Heart size={13} /></i></span>
          <h4>Ακούς εσύ,<br />βοηθάει άλλος.</h4>
          <p>Τα έσοδα του Spotify<br />δίνονται όλα.</p>
        </div></div>

        <div className="oh-badge">
          <svg className="rot" viewBox="0 0 90 90"><defs><path id="oh-circ" d="M45 45m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0" /></defs>
            <text><textPath href="#oh-circ" textLength="222">ΑΚΟΥΣ • ΚΑΙ ΒΟΗΘΑΣ • BLACK VYBEZ •</textPath></text></svg>
          <svg className="star" viewBox="-15 -15 30 30"><path d="M0-15C1-4 3-1.6 13 0C3 1.6 1 4 0 15C-1 4-3 1.6-13 0C-3-1.6-1-4 0-15Z" /></svg>
        </div>
      </div>
    </div>
  );
}
