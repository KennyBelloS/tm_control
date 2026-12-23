import { lazy, Suspense, useEffect, useState } from 'react';
const FichaCurvaEsperada = lazy(() => import('./FichaCurvaEsperada'));   // v1.70.3 · «Descargar esta tabla» (lo que está en pantalla)
import { PROCESOS_CURVA, CURVA_POR_DEFECTO, leerCurva, guardarCurva, metaDeProceso, normalizarCurva, filasProgresivas } from '../lib/curvaParametros';

/**
 * Configuración → dos tablas (bonchador y clasificador). v1.58.0: la tabla la genera sola la CURVA PROGRESIVA:
 * con la meta, los días de formación (9) y el % del último día (80 %) reparte el % día a día (curva S de aprendizaje).
 * Si se cambia una celda a mano, la tabla queda «ajustada a mano» hasta volver a la curva automática.
 */
export default function ParametrosCurva({ metaGeneral, puedeEditar = true }) {
  const [curva, setCurva] = useState(null);
  const [estado, setEstado] = useState({ faltaColumna: false });
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg] = useState(null);
  useEffect(() => { let vivo = true; leerCurva().then(r => { if (vivo) { setCurva(r.curva); setEstado(r); } }).catch(() => { if (vivo) setCurva(normalizarCurva(null)); }); return () => { vivo = false; }; }, []);
  if (!curva) return <p style={{ fontSize: 13 }}>Cargando tablas…</p>;

  const cambiar = (proc, fn) => { setCurva(c => ({ ...c, [proc]: fn(c[proc]) })); setMsg(null); };
  // v1.55.1: % y tallos van AMARRADOS a la meta del proceso: si cambias los tallos se recalcula el %; si cambias el %, los tallos;
  // si cambias la meta, se recalcula el % de todas las filas (los tallos se quedan).
  const metaDe = p => Number(p.metaHora) || 0;
  const celda = (proc, i, campo, v) => cambiar(proc, p => ({ ...p, auto: false, filas: p.filas.map((f, j) => {
    if (j !== i) return f;
    const n = v === '' ? '' : Number(v), m = metaDe(p);
    if (campo === 'tallos') return { ...f, tallos: n, pct: n === '' || !m ? f.pct : Math.round(n / m * 100) };
    if (campo === 'pct') return { ...f, pct: n, tallos: n === '' || !m ? f.tallos : Math.round(m * n / 100) };
    return { ...f, [campo]: n };
  }) }));
  const cambiarMeta = (proc, v) => cambiar(proc, x => { const m = v === '' ? null : Number(v);
    if (x.auto) return { ...x, metaHora: m, filas: m ? filasProgresivas(m, x.dias, x.pctFinal) : x.filas };      // automática: se recalcula toda la curva
    return { ...x, metaHora: m, filas: m ? x.filas.map(f => ({ ...f, pct: f.tallos === '' ? f.pct : Math.round(Number(f.tallos) / m * 100) })) : x.filas }; });
  const cambiarAuto = (proc, campo, v) => cambiar(proc, x => { const n = { ...x, [campo]: v === '' ? '' : Number(v), auto: true }; const d = Number(n.dias) || 9, pf = Number(n.pctFinal) || 80; return { ...n, filas: filasProgresivas(Number(n.metaHora) || CURVA_POR_DEFECTO[proc].metaHora, d, pf) }; });
  async function guardar() {
    setGuardando(true); setMsg(null);
    try {
      const r = await guardarCurva(curva);
      setCurva(normalizarCurva(curva));
      setMsg(r.enBase ? { ok: true, t: 'Tablas guardadas para todos.' } : { ok: false, t: 'Se guardaron solo en este navegador: falta la columna en la base. Corre supabase/migracion_curva_parametros.sql en el SQL Editor de Supabase y vuelve a guardar.' });
    } finally { setGuardando(false); }
  }
  const est = { width: 64, padding: '6px 8px', textAlign: 'center' };
  return <>
    {estado.faltaColumna && <p className="alert warning" style={{ fontSize: 12 }}><i className="fa-solid fa-triangle-exclamation"></i> Falta la columna <code>curva_aprendizaje</code> en la base: las tablas se ven y se editan, pero se guardan solo en este navegador hasta correr <code>supabase/migracion_curva_parametros.sql</code>.</p>}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 18 }}>
      {PROCESOS_CURVA.map(([proc, titulo, quien]) => { const p = curva[proc], meta = metaDeProceso(curva, proc, metaGeneral); return (
        <div key={proc} style={{ minWidth: 0 }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>{titulo} <small style={{ fontSize: 12, fontWeight: 400 }}>· {quien}</small></h3>
          <label style={{ fontSize: 12 }}>Meta de tallos por hora del {quien}</label>
          <input type="number" min="1" disabled={!puedeEditar} value={p.metaHora ?? ''} placeholder={`${CURVA_POR_DEFECTO[proc].metaHora}`} onChange={e => cambiarMeta(proc, e.target.value)} style={{ maxWidth: 200, display: 'block', marginBottom: 10 }} />
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end', marginBottom: 8 }}>
            <label style={{ fontSize: 12 }}>Días de formación<input type="number" min="2" max="60" disabled={!puedeEditar} value={p.dias ?? 9} onChange={e => cambiarAuto(proc, 'dias', e.target.value)} style={{ ...est, display: 'block', width: 90 }} /></label>
            <label style={{ fontSize: 12 }}>% de la meta el último día<input type="number" min="1" max="150" disabled={!puedeEditar} value={p.pctFinal ?? 80} onChange={e => cambiarAuto(proc, 'pctFinal', e.target.value)} style={{ ...est, display: 'block', width: 90 }} /></label>
            <span className={`alert ${p.auto ? 'ok' : 'warning'}`} style={{ fontSize: 11.5, padding: '4px 8px' }}>{p.auto ? <><i className="fa-solid fa-wand-magic-sparkles"></i> Curva automática</> : <><i className="fa-solid fa-hand-pointer"></i> Ajustada a mano</>}</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="tabla-curva" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead><tr><th>Día</th><th>% mín. <br />calidad</th><th>% mín. <br />rendimiento</th><th>Rendimiento <br />mín. esperado</th></tr></thead>
              <tbody>{p.filas.map((f, i) => <tr key={i}>
                <td><input type="number" min="1" disabled={!puedeEditar} value={f.dia} onChange={e => celda(proc, i, 'dia', e.target.value)} style={{ ...est, width: 58 }} aria-label={`${titulo}: día`} /></td>
                <td><input type="number" min="0" max="100" disabled={!puedeEditar} value={f.calidad} onChange={e => celda(proc, i, 'calidad', e.target.value)} style={est} aria-label={`${titulo} día ${f.dia}: % mínimo de calidad`} /> %</td>
                <td style={{ textAlign: 'center' }}><input type="number" min="0" max="1000" disabled={!puedeEditar} value={f.pct ?? ''} onChange={e => celda(proc, i, 'pct', e.target.value)} style={est} aria-label={`${titulo} día ${f.dia}: % mínimo de rendimiento`} /> %</td>
                <td style={{ textAlign: 'center' }}><input type="number" min="0" disabled={!puedeEditar} value={f.tallos} onChange={e => celda(proc, i, 'tallos', e.target.value)} style={{ ...est, width: 72 }} aria-label={`${titulo} día ${f.dia}: rendimiento mínimo esperado en tallos`} /> <small>tallos/h</small></td>
              </tr>)}</tbody>
            </table>
          </div>
          <Suspense fallback={null}><FichaCurvaEsperada curvaActual={curva} metaGeneral={metaGeneral} laborFija={proc} soloBotones /></Suspense>
          {puedeEditar && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <button type="button" className="btn-secondary" onClick={() => cambiar(proc, x => { const u = x.filas[x.filas.length - 1]; return { ...x, filas: [...x.filas, { dia: (u?.dia || 1) + 1, calidad: u?.calidad ?? 90, pct: u?.pct ?? 0, tallos: u?.tallos ?? 0 }] }; })}><i className="fa-solid fa-plus"></i> Agregar día</button>
            {p.filas.length > 1 && <button type="button" className="btn-secondary" onClick={() => cambiar(proc, x => ({ ...x, filas: x.filas.slice(0, -1) }))}><i className="fa-solid fa-minus"></i> Quitar el último día</button>}
            <button type="button" className="btn-secondary" onClick={() => cambiarAuto(proc, 'dias', p.dias ?? 9)}><i className="fa-solid fa-wand-magic-sparkles"></i> Volver a la curva automática</button>
          </div>}
          <p style={{ fontSize: 11, margin: '6px 0 0', color: 'var(--gray)' }}>Curva automática: el día {p.dias ?? 9} llega al {p.pctFinal ?? 80} % de la meta de {meta} t/h; el % de cada día sale de una curva S de aprendizaje (arranca lento en los días de adaptación, sube rápido a mitad y se asienta al final). Si cambias una celda, la tabla queda ajustada a mano.</p>
        </div>); })}
    </div>
    {puedeEditar && <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 14, flexWrap: 'wrap' }}>
      <button className={`btn-primary ${guardando ? 'btn-cargando' : ''}`} disabled={guardando} onClick={guardar}><i className="fa-solid fa-floppy-disk"></i> {guardando ? 'Guardando…' : 'Guardar tablas'}</button>
      {msg && <span className={`alert ${msg.ok ? 'ok' : 'warning'}`}>{msg.t}</span>}
    </div>}
  </>;
}
