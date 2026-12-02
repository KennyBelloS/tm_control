import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import NumeroAnimado from './NumeroAnimado';
import CaraTurno from '../identidad/CaraTurno';
import '../identidad/deck.css';
/* Cubierta de mando del Turno actual. Los mismos datos que antes (mesas, tallos, rendimiento, cumplimiento, meta, faltan, horas) en una composición
   asimétrica de paneles de cristal sobre un escenario con perspectiva. Al entrar, los paneles reales se separan en el espacio, giran a distintas
   profundidades y se reorganizan hasta quedar planos y legibles (misma secuencia del video de referencia). «Recomponer» la repite; con puntero fino
   los paneles se inclinan un poco. Con «reducir movimiento» no hay animación. Solo presentación: no calcula ni inventa nada. */
const menosMov = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Trayectorias de cada panel (determinísticas): [x, y, z, rotX, rotY, rotZ] del punto «separado».
const SEP = [
  [-260, -40, 180, 24, 38, -14], [200, -150, 260, 62, -10, 12], [-90, 120, 90, 78, 8, -22], [150, 90, 210, 30, -42, 16],
  [-170, -120, 150, 50, 22, 20], [260, 60, 120, 85, 0, -8], [-40, 200, 240, 36, -30, -18], [120, -60, 60, 70, 18, 24]
];
const num = n => (Number(n) || 0).toLocaleString();
export default function DeckProduccion({ actual, cfg, metaHoy, hoy, horas, vivo }) {
  const escena = useRef(null), [n, setN] = useState(0);
  const pct = Math.max(0, Math.min(100, Number(actual.cumplimiento) || 0)), metaHora = Number(cfg.metaHora) || 0;
  const sup = (Number(actual.cumplimiento) || 0) >= 100;
  const rendPct = Math.round((Number(actual.rendimientoPromedio) || 0) / Math.max(1, metaHora) * 100);
  const lista = [...(horas || [])].reverse(), max = Math.max(1, ...lista.map(h => h.tallos));
  const compone = useCallback((rapido) => {
    const el = escena.current; if (!el || menosMov() || !el.animate) return;
    const paneles = [...el.querySelectorAll('.dk-p')], movil = window.innerWidth < 720, k = movil ? .55 : 1;
    el.getAnimations({ subtree: true }).forEach(a => a.cancel());
    paneles.forEach((p, i) => {
      const [x, y, z, rx, ry, rz] = SEP[i % SEP.length];
      const sale = `translate3d(${x * k * 1.6}px, ${y * k * 1.6}px, ${z * 2.4}px) rotateX(${rx + 30}deg) rotateY(${ry}deg) rotateZ(${rz * 1.6}deg) scale(1.25)`;
      const sep = `translate3d(${x * k}px, ${y * k}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
      p.animate([
        { transform: sale, opacity: 0, filter: 'blur(16px)', offset: 0 },
        { transform: sep, opacity: 1, filter: 'blur(0px)', offset: .38 },
        { transform: `translate3d(${x * k * .35}px, ${y * k * .35}px, ${z * .35}px) rotateX(${rx * .3}deg) rotateY(${ry * .3}deg) rotateZ(${rz * .3}deg)`, opacity: 1, filter: 'blur(0px)', offset: .72 },
        { transform: 'translate3d(0,0,0) rotateX(0) rotateY(0) rotateZ(0)', opacity: 1, filter: 'blur(0px)', offset: 1 }
      ], { duration: rapido ? 1700 : 2700, delay: i * 70, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' });
    });
    el.animate([{ transform: 'scale(1.18) rotateX(8deg)' }, { transform: 'scale(1) rotateX(0)' }], { duration: rapido ? 1700 : 2700, easing: 'cubic-bezier(.22,.8,.24,1)' });
  }, []);
  /* espera a que se cierre la presentación para que la animación se vea completa */
  useEffect(() => { let v = true, t; const mira = () => { if (!v) return; if (document.querySelector('.splash')) t = setTimeout(mira, 120); else t = setTimeout(() => v && compone(false), 80); }; mira(); return () => { v = false; clearTimeout(t); }; }, [compone]);
  useEffect(() => { if (n) compone(true); }, [n, compone]);
  const mover = e => {
    if (e.pointerType !== 'mouse' || menosMov()) return; const el = escena.current; if (!el) return; const r = el.getBoundingClientRect();
    el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 7}deg`); el.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - .5) * 5}deg`);
  };
  const quieto = () => { const el = escena.current; if (el) { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); } };
  return <section id="sec-turno" className="dk" aria-label="Turno actual en vivo">
      <header className="dk-cab">
        <div><span className="dk-vivo"><i></i> En vivo</span><h2>Turno actual</h2><p>{actual.bloques} bloques cargados · {hoy}</p></div>
        <button type="button" className="dk-recomponer" onClick={() => setN(v => v + 1)} title="Repite la animación de los paneles"><i className="fa-solid fa-rotate"></i> Recomponer</button>
      </header>
      <div className="dk-escena" ref={escena} onPointerMove={mover} onPointerLeave={quieto}>
        <div className="dk-rejilla">
          <article className="dk-p dk-anillo" style={{ '--z': '34px' }}>
            <span className="dk-etq">Cumplimiento</span>
            <div className="dk-aro"><svg viewBox="0 0 120 120" aria-hidden="true"><circle className="dk-pista" cx="60" cy="60" r="52" /><circle className="dk-arco" cx="60" cy="60" r="52" pathLength="100" strokeDasharray={`${pct} 100`} />{[0, 25, 50, 75].map(g => <line key={g} x1="60" y1="3" x2="60" y2="9" transform={`rotate(${g * 3.6} 60 60)`} />)}</svg>
              <b><NumeroAnimado valor={Number(actual.cumplimiento) || 0} formato={v => `${v}%`} /></b></div>
            <p className="dk-frase">{sup ? '¡Meta alcanzada!' : pct >= 60 ? 'Vamos bien, sigue así' : pct >= 30 ? 'A mitad de camino' : 'Falta bastante para la meta'}</p>
            <div className="dk-cara" aria-hidden="true"><CaraTurno pct={actual.cumplimiento} size={54} /></div>
          </article>
          <article className="dk-p dk-tallos" style={{ '--z': '18px' }}>
            <span className="dk-etq">Tallos de hoy</span>
            <div className="dk-grande"><b><NumeroAnimado valor={actual.totalTallos} /></b><span>de {num(metaHoy)} tallos</span></div>
            <div className="dk-carril" role="img" aria-label={`${pct}% de la meta`}><i style={{ width: `${pct}%` }}></i>{[25, 50, 75].map(g => <u key={g} style={{ left: `${g}%` }}><em>{g}</em></u>)}</div>
            <p className="dk-faltan">{sup ? `¡Meta superada por ${num(actual.totalTallos - metaHoy)} tallos!` : `Faltan ${num(Math.max(0, metaHoy - actual.totalTallos))} tallos para la meta`}</p>
            <p className="dk-nota"><i className="fa-solid fa-circle-info"></i> La meta de hoy se define en <Link to="/configuracion">Configuración</Link>.</p>
          </article>
          <article className="dk-p dk-kpi" style={{ '--z': '48px' }}><i className="fa-solid fa-users"></i><span>Mesas activas</span><b><NumeroAnimado valor={actual.personas} /></b><small>{hoy}</small></article>
          <article className="dk-p dk-kpi" style={{ '--z': '26px' }}><i className="fa-solid fa-seedling"></i><span>Total tallos</span><b><NumeroAnimado valor={actual.totalTallos} /></b><small>última carga por hora</small></article>
          <article className="dk-p dk-kpi oro" style={{ '--z': '56px' }}><i className="fa-solid fa-gauge-high"></i><span>Rendimiento promedio</span><b><NumeroAnimado valor={actual.rendimientoPromedio} /></b>
            <div className="dk-mini" style={{ '--p': Math.min(100, rendPct) }}><i></i></div><small>meta/hora {metaHora} · {rendPct}% de la meta</small></article>
          <article className="dk-p dk-kpi" style={{ '--z': '30px' }}><i className="fa-solid fa-user-group"></i><span>Tallos / persona</span><b><NumeroAnimado valor={actual.promedioPersona} /></b><small>promedio del turno</small></article>
          <article className="dk-p dk-horas" style={{ '--z': '22px' }}>
            <span className="dk-etq">Tallos por hora del turno</span>
            {lista.length === 0 ? <p className="dk-vacio">Todavía no hay horas cargadas en el turno de hoy.</p>
              : <div className="dk-barras" role="img" aria-label="Tallos cargados en cada hora del turno">{lista.map((h, i) => <div key={h.hora} title={`${h.hora} · ${num(h.tallos)} tallos · ${h.mesas} mesas`} style={{ '--h': Math.max(4, Math.round(h.tallos / max * 100)), '--i': i }}><i></i><em>{h.hora}</em><b>{num(h.tallos)}</b></div>)}</div>}
          </article>
          <article className="dk-p dk-vivo-p" style={{ '--z': '40px' }}>{vivo}</article>
        </div>
      </div>
    </section>;
}
