import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ponerValor } from '../lib/calendarioDom';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const p2 = n => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${p2(m + 1)}-${p2(d)}`;
const hoyISO = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth(), d.getDate()); };
const partes = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null; };
const sumar = (s, n) => { const p = partes(s); const d = new Date(Date.UTC(p.y, p.m, p.d + n)); return iso(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
const mover = (s, meses) => { const p = partes(s); const t = new Date(Date.UTC(p.y, p.m + meses, 1)); const ult = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return iso(t.getUTCFullYear(), t.getUTCMonth(), Math.min(p.d, ult)); };
const ddmmaaaa = s => { const p = partes(s); return p ? `${p2(p.d)}/${p2(p.m + 1)}/${p.y}` : ''; };
const leerTexto = t => { const m = /^\s*(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})\s*$/.exec(t); if (!m) return null; const d = +m[1], mo = +m[2] - 1, y = +m[3]; const f = new Date(Date.UTC(y, mo, d)); return f.getUTCMonth() === mo && f.getUTCDate() === d ? iso(y, mo, d) : null; };

/**
 * El calendario de la app (un solo componente para todas las fechas). Se abre con el evento «tm:calendario» (ver calendarioDom.js).
 * Lunes primero, meses y años navegables, «Hoy», «Borrar» (si el campo no es obligatorio), fechas fuera de min/max deshabilitadas,
 * teclado (flechas, RePág/AvPág, Enter, Esc) y buena respuesta táctil. En el celular se abre centrado, con fondo.
 */
export default function CalendarioGlobal() {
  const [est, setEst] = useState(null);                       // { inp, btn, valor, min, max, req }
  const [vista, setVista] = useState('dias');                 // dias | meses | anios
  const [foco, setFoco] = useState(hoyISO());                 // día con el foco (y mes que se ve)
  const [dir, setDir] = useState(0), [pasoKey, setPasoKey] = useState(0);
  const [pos, setPos] = useState(null), [texto, setTexto] = useState(''), [malTexto, setMalTexto] = useState(false);
  const caja = useRef(null);

  useEffect(() => {
    const abrirEv = e => {
      const { inp, btn } = e.detail; if (inp.disabled) return;
      const v = partes(inp.value) ? inp.value : '';
      const base = v || (inp.max && inp.max < hoyISO() ? inp.max : inp.min && inp.min > hoyISO() ? inp.min : hoyISO());
      setEst({ inp, btn, valor: v, min: inp.min || '', max: inp.max || '', req: inp.required });
      setFoco(base); setVista('dias'); setTexto(ddmmaaaa(v)); setMalTexto(false); setDir(0);
    };
    window.addEventListener('tm:calendario', abrirEv); return () => window.removeEventListener('tm:calendario', abrirEv);
  }, []);
  const cerrar = useCallback((devolver = true) => { setEst(e => { if (e && devolver) e.btn?.focus?.(); return null; }); }, []);
  useEffect(() => {
    if (!est) return undefined;
    const t = e => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } };
    const fuera = e => { if (caja.current && !caja.current.contains(e.target) && !est.btn.contains(e.target)) cerrar(false); };
    const mover2 = () => cerrar(false);
    document.addEventListener('keydown', t, true); document.addEventListener('pointerdown', fuera, true); window.addEventListener('resize', mover2);
    return () => { document.removeEventListener('keydown', t, true); document.removeEventListener('pointerdown', fuera, true); window.removeEventListener('resize', mover2); };
  }, [est, cerrar]);

  const movil = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches;
  useLayoutEffect(() => {
    if (!est || movil) { setPos(null); return; }
    const r = est.btn.getBoundingClientRect(), w = 320, h = 396;
    let left = Math.min(Math.max(12, r.left), window.innerWidth - w - 12);
    let top = r.bottom + 8; if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 8);
    setPos({ left, top, abajo: top > r.top });
  }, [est, movil]);
  useEffect(() => { if (est && vista === 'dias') caja.current?.querySelector('[data-foco="1"]')?.focus({ preventScroll: true }); }, [est, foco, vista]);

  useEffect(() => { if (!est) return undefined; est.btn.setAttribute('aria-expanded', 'true'); return () => est.btn.setAttribute('aria-expanded', 'false'); }, [est]);
  if (!est) return null;
  const fueraRango = s => (est.min && s < est.min) || (est.max && s > est.max);
  const elegir = s => { if (fueraRango(s)) return; ponerValor(est.inp, s); cerrar(); };
  const irMes = n => { setDir(n); setPasoKey(k => k + 1); setFoco(f => mover(f, n)); };
  const pf = partes(foco), hoy = hoyISO();
  const primero = (new Date(Date.UTC(pf.y, pf.m, 1)).getUTCDay() + 6) % 7;
  const celdas = Array.from({ length: 42 }, (_, i) => sumar(iso(pf.y, pf.m, 1), i - primero));
  const tecla = e => {
    const mapa = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (mapa[e.key] != null) { e.preventDefault(); const n = sumar(foco, mapa[e.key]); if (partes(n).m !== pf.m) { setDir(mapa[e.key] > 0 ? 1 : -1); setPasoKey(k => k + 1); } setFoco(n); }
    else if (e.key === 'PageDown') { e.preventDefault(); irMes(e.shiftKey ? 12 : 1); } else if (e.key === 'PageUp') { e.preventDefault(); irMes(e.shiftKey ? -12 : -1); }
    else if (e.key === 'Home') { e.preventDefault(); setFoco(iso(pf.y, pf.m, 1)); } else if (e.key === 'End') { e.preventDefault(); setFoco(iso(pf.y, pf.m, new Date(Date.UTC(pf.y, pf.m + 1, 0)).getUTCDate())); }
  };
  const aplicarTexto = e => { e.preventDefault(); const v = leerTexto(texto); if (!v || fueraRango(v)) { setMalTexto(true); return; } elegir(v); };
  const anio0 = pf.y - 5;
  const panel = (
    <>
      {(movil || !pos) && <div className="cal-fondo" aria-hidden="true" onClick={() => cerrar()} />}
      <div ref={caja} className={`cal ${movil ? 'cal-movil' : ''} ${pos?.abajo === false ? 'cal-arriba' : ''}`} role="dialog" aria-label="Calendario" style={pos ? { left: pos.left, top: pos.top } : undefined}>
        <header className="cal-cab">
          <button type="button" className="cal-nav" aria-label={vista === 'anios' ? 'Años anteriores' : vista === 'meses' ? 'Año anterior' : 'Mes anterior'} onClick={() => vista === 'anios' ? setFoco(f => mover(f, -144)) : vista === 'meses' ? (setDir(-1), setPasoKey(k => k + 1), setFoco(f => mover(f, -12))) : irMes(-1)}><i className="fa-solid fa-chevron-left"></i></button>
          <button type="button" className="cal-titulo" onClick={() => setVista(v => v === 'dias' ? 'meses' : v === 'meses' ? 'anios' : 'dias')} aria-live="polite">
            {vista === 'dias' ? <>{MESES[pf.m]} <b>{pf.y}</b></> : vista === 'meses' ? <b>{pf.y}</b> : <b>{anio0} – {anio0 + 11}</b>}<i className="fa-solid fa-chevron-down" aria-hidden="true"></i>
          </button>
          <button type="button" className="cal-nav" aria-label={vista === 'anios' ? 'Años siguientes' : vista === 'meses' ? 'Año siguiente' : 'Mes siguiente'} onClick={() => vista === 'anios' ? setFoco(f => mover(f, 144)) : vista === 'meses' ? (setDir(1), setPasoKey(k => k + 1), setFoco(f => mover(f, 12))) : irMes(1)}><i className="fa-solid fa-chevron-right"></i></button>
        </header>
        <div className="cal-escena">
          {vista === 'dias' && (
            <div key={pasoKey} className={`cal-vista ${dir > 0 ? 'cal-sig' : dir < 0 ? 'cal-ant' : 'cal-abre'}`}>
              <div className="cal-sem" aria-hidden="true">{DIAS.map(d => <span key={d}>{d}</span>)}</div>
              <div className="cal-dias" role="grid" onKeyDown={tecla}>
                {celdas.map(s => { const p = partes(s), otro = p.m !== pf.m, off = fueraRango(s);
                  return <button type="button" key={s} role="gridcell" data-foco={s === foco ? '1' : undefined} tabIndex={s === foco ? 0 : -1} disabled={off} aria-selected={s === est.valor} aria-current={s === hoy ? 'date' : undefined}
                    aria-label={`${p.d} de ${MESES[p.m].toLowerCase()} de ${p.y}`} className={`cal-d${otro ? ' otro' : ''}${s === est.valor ? ' sel' : ''}${s === hoy ? ' hoy' : ''}`} onClick={() => elegir(s)}>{p.d}</button>; })}
              </div>
            </div>
          )}
          {vista === 'meses' && (
            <div key={`m${pasoKey}`} className={`cal-vista cal-rejilla ${dir > 0 ? 'cal-sig' : dir < 0 ? 'cal-ant' : 'cal-abre'}`}>
              {MESES.map((n, i) => <button type="button" key={n} className={`cal-m${i === pf.m ? ' sel' : ''}${pf.y === partes(hoy).y && i === partes(hoy).m ? ' hoy' : ''}`} onClick={() => { setFoco(f => mover(iso(pf.y, i, 1), 0) && iso(pf.y, i, Math.min(partes(f).d, new Date(Date.UTC(pf.y, i + 1, 0)).getUTCDate()))); setDir(0); setPasoKey(k => k + 1); setVista('dias'); }}>{n.slice(0, 3)}</button>)}
            </div>
          )}
          {vista === 'anios' && (
            <div key="a" className="cal-vista cal-rejilla cal-abre">
              {Array.from({ length: 12 }, (_, i) => anio0 + i).map(y => <button type="button" key={y} className={`cal-m${y === pf.y ? ' sel' : ''}${y === partes(hoy).y ? ' hoy' : ''}`} onClick={() => { setFoco(f => iso(y, partes(f).m, Math.min(partes(f).d, new Date(Date.UTC(y, partes(f).m + 1, 0)).getUTCDate()))); setVista('meses'); }}>{y}</button>)}
            </div>
          )}
        </div>
        <form className="cal-texto" onSubmit={aplicarTexto}>
          <label>o escríbela<input type="text" inputMode="numeric" autoComplete="off" placeholder="dd/mm/aaaa" value={texto} maxLength={10} aria-invalid={malTexto || undefined} onChange={e => { setTexto(e.target.value); setMalTexto(false); }} /></label>
          {malTexto && <small role="alert">Fecha no válida{est.min || est.max ? ' o fuera del rango permitido' : ''}.</small>}
        </form>
        <footer className="cal-pie">
          <button type="button" className="cal-acc" disabled={fueraRango(hoy)} onClick={() => elegir(hoy)}>Hoy</button>
          {!est.req && est.valor && <button type="button" className="cal-acc cal-borrar" onClick={() => { ponerValor(est.inp, ''); cerrar(); }}>Borrar</button>}
          <button type="button" className="cal-acc cal-cerrar" onClick={() => cerrar()}>Cerrar</button>
        </footer>
      </div>
    </>
  );
  return createPortal(panel, document.body);
}
