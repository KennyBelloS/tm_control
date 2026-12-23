import { useEffect, useMemo, useRef, useState } from 'react';
import { RamoDibujo, useDisposicion } from './Dibujo';
import { fasesDe } from '../../lib/ramos/distancia';
import { colorRosa } from '../../lib/ramos/colores';
import { conteo } from '../../lib/ramos/conteo';
import { tonoVerde } from '../../lib/ramos/disposicion';
import { useAtrasCierra } from '../../lib/atrasCierra';

const vibrar = ms => { try { navigator.vibrate?.(ms); } catch { /* nada */ } };

/** Modo «Armar ahora»: pantalla completa, una instrucción grande por vez, la pantalla no se apaga. Flechas, espacio o deslizar. */
export default function Guia({ ramo, modo, onCerrar }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const disp = useDisposicion(ramo);
  const fases = useMemo(() => fasesDe(disp.pasos), [disp.pasos]);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const toque = useRef(null);
  const fin = i >= fases.length;
  const fase = fases[i];
  const visibles = fin ? disp.pasos.length : i === 0 ? 0 : fases[i - 1].hasta;
  const c = conteo(ramo, modo);
  const usadas = disp.pasos.slice(0, visibles);
  const rosasUsadas = usadas.filter(p => p.tipo === 'rosa').length;

  const ir = d => setI(x => { const n = Math.max(0, Math.min(fases.length, x + d)); if (n !== x) { setDir(d); vibrar(12); } return n; });
  useEffect(() => {
    const k = e => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); ir(1); } else if (e.key === 'ArrowLeft') ir(-1); else if (e.key === 'Escape') onCerrar(); };
    addEventListener('keydown', k); document.documentElement.classList.add('rm-bloqueo');
    return () => { removeEventListener('keydown', k); document.documentElement.classList.remove('rm-bloqueo'); };
  }, [onCerrar]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let lock; navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {});
    return () => { lock?.release?.().catch(() => {}); };
  }, []);
  useEffect(() => { if (fin) vibrar([30, 40, 30]); }, [fin]);

  return (
    <div className="rm-guia" role="dialog" aria-modal="true" aria-label={`Armar ${ramo.codigo} paso a paso`}
      onTouchStart={e => { toque.current = e.touches[0].clientX; }}
      onTouchEnd={e => { if (toque.current == null) return; const dx = e.changedTouches[0].clientX - toque.current; toque.current = null; if (dx < -60) ir(1); else if (dx > 60) ir(-1); }}>
      <header className="rm-guia-cab">
        <button type="button" className="rm-ico" onClick={onCerrar} aria-label="Salir del modo armar"><i className="fa-solid fa-xmark" /></button>
        <div className="rm-guia-tit"><b>{ramo.codigo}</b><span>{ramo.variante ? `Receta ${ramo.variante}` : 'Receta única'}</span></div>
        <span className="rm-guia-paso">{fin ? 'Listo' : `Paso ${i + 1} de ${fases.length}`}</span>
        <div className="rm-guia-prog" aria-hidden="true"><i style={{ transform: `scaleX(${fases.length ? (fin ? 1 : i / fases.length) : 0})` }} /></div>
      </header>

      <div className="rm-guia-cuerpo">
        <div className="rm-guia-dib"><RamoDibujo disp={disp} visibles={visibles} etiqueta="Así va quedando el ramo" /></div>
        <div className="rm-guia-lado">
          <div key={i} className={`rm-guia-tarjeta ${fin ? 'fin' : ''}`} style={{ '--dir': dir }} aria-live="polite">
            {fin ? <Fin c={c} /> : fase.tipo === 'rosas' ? <Rosas f={fase} /> : <VerdePaso f={fase} v={disp.renglones[fase.p.renglon]} />}
          </div>
          <div className="rm-guia-cuenta" aria-label="Lo que llevas">
            <span><b>{rosasUsadas}</b>/{c.rosas} rosas</span><span><b>{usadas.length - rosasUsadas}</b>/{disp.pasos.length - c.rosas} verdes</span>
          </div>
        </div>
      </div>

      <footer className="rm-guia-pie">
        <button type="button" className="btn-secondary rm-guia-atras" onClick={() => ir(-1)} disabled={i === 0} aria-label="Paso anterior"><i className="fa-solid fa-chevron-left" /></button>
        {fin ? <button type="button" className="btn-primary rm-guia-sig" onClick={onCerrar}>Terminé</button>
          : <button type="button" className="btn-primary rm-guia-sig" onClick={() => ir(1)}>{i === fases.length - 1 ? 'Último paso hecho' : 'Listo, siguiente'} <i className="fa-solid fa-chevron-right" /></button>}
      </footer>
    </div>
  );
}

function Rosas({ f }) {
  return (
    <>
      <p className="rm-guia-etq">Toma</p>
      <h2 className="rm-guia-gran"><span className="rm-guia-num">{f.cant}</span> {f.cant === 1 ? 'rosa' : 'rosas'}</h2>
      <ul className="rm-guia-cols">{[...f.colores.entries()].map(([k, n]) => { const c = colorRosa(k === '—' ? null : k); return <li key={k}><span className="rm-muestra g" style={{ background: c.hex, borderColor: c.borde }} /><b>{n}</b> {c.nombre}</li>; })}</ul>
      <p className="rm-guia-sub">{f.primera === f.ultima ? `Rosa ${f.primera}` : `Rosas ${f.primera} a ${f.ultima}`}</p>
    </>
  );
}
function VerdePaso({ f, v }) {
  const { p } = f;
  return (
    <>
      <p className="rm-guia-etq">Agrega · {v.tipo === 'follaje' ? 'follaje' : 'flor de relleno'}</p>
      <h2 className="rm-guia-gran"><span className="rm-guia-hoja" style={{ background: tonoVerde(v, p.renglon) }} aria-hidden="true" />{v.nombre}</h2>
      <div className="rm-etqs">
        {v.cantidad > 1 && <span className="rm-etq">tallo {p.k + 1} de {v.cantidad}</span>}
        {v.color && <span className="rm-etq">{v.color}</span>}
        {v.distancia && <span className="rm-etq">distancia {v.distancia}</span>}
      </div>
      <p className="rm-guia-sub">{p.ancla ? <>Después de la rosa <b>{p.ancla}</b></> : <>Al final · <b>{v.posicion || 'encima'}</b></>}</p>
      {v.posicion && p.ancla && <p className="rm-guia-sub">Va: {v.posicion}</p>}
      {v.nota && <p className="rm-nota-mano chica">{v.nota}</p>}
    </>
  );
}
function Fin({ c }) {
  return (
    <>
      <svg viewBox="0 0 64 64" className="rm-guia-check" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="var(--m-vivo,#2F9E4F)" /><path d="M18 33 l9 9 l19-20" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <h2 className="rm-guia-gran">Ramo listo</h2>
      <p className="rm-guia-sub"><b>{c.rosas}</b> rosas + <b>{c.verdes}</b> verdes = <b>{c.total}</b> tallos</p>
    </>
  );
}
