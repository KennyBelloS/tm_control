import { useEffect, useMemo, useRef, useState } from 'react';
import SelectorPersona from './SelectorPersona';
import { leerExcelCalidad, prepararCalidad, guardarCalidad, leerPendientes, asignarPendiente, leerCalidadRango } from '../../lib/empaque/calidad';
import { fmt, textoError } from '../../lib/empaque/datos';
import { avisar } from '../../lib/avisos';

const fFecha = iso => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const haceDias = n => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export default function CalidadEmp({ ctx }) {
  const { personas, D, puedeEscribirCalidad, fecha } = ctx;
  const ref = useRef(null);
  const [plan, setPlan] = useState(null);          // { asignadas, pendientes, descartadas, total, evaluaciones }
  const [leyendo, setLeyendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [pend, setPend] = useState([]);
  const [rango, setRango] = useState([]);
  const [asignando, setAsignando] = useState(null);

  const refrescar = async () => {
    try { const [p, r] = await Promise.all([leerPendientes(), leerCalidadRango(haceDias(30), fecha)]); setPend(p); setRango(r); } catch (e) { avisar(textoError(e), 'error'); }
  };
  useEffect(() => { refrescar(); /* eslint-disable-next-line */ }, [fecha]);

  const elegir = async e => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setLeyendo(true); setPlan(null);
    try {
      const { evaluaciones, descartadas, total } = await leerExcelCalidad(f);
      const prep = prepararCalidad(evaluaciones, personas);
      setPlan({ ...prep, descartadas, total, evaluaciones: evaluaciones.length });
    } catch (er) { avisar(er.message || 'No se pudo leer el archivo.', 'error'); } finally { setLeyendo(false); }
  };
  const guardar = async () => {
    setGuardando(true);
    try { await guardarCalidad(plan); avisar(`Calidad guardada: ${plan.asignadas.length} evaluaciones asignadas${plan.pendientes.length ? ` y ${plan.pendientes.length} para asignar a mano` : ''}`); setPlan(null); await refrescar(); ctx.recargar(true); }
    catch (er) { avisar(textoError(er), 'error'); } finally { setGuardando(false); }
  };
  const nombresPend = useMemo(() => [...new Set(pend.map(p => p.nombre))], [pend]);
  const porPersona = useMemo(() => {
    const m = new Map();
    for (const r of rango) { const g = m.get(r.persona_id) || { nombre: r.nombre, labores: new Map() }; const l = g.labores.get(r.labor) || { s: 0, n: 0 }; l.s += Number(r.puntaje); l.n++; g.labores.set(r.labor, l); m.set(r.persona_id, g); }
    return [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [rango]);
  const parecidas = plan ? plan.asignadas.filter(f => f.via === 'parecido') : [];
  const repetidas = plan ? plan.asignadas.concat(plan.pendientes).filter(f => f.n > 1).length : 0;

  return (
    <div className="emp-bloque">
      {puedeEscribirCalidad && <div className="card emp-form">
        <h3><i className="fa-solid fa-file-arrow-up"></i> Subir el Excel de calidad</h3>
        <p className="emp-sub">Sube el archivo «BD_APP» (hoja BD). Como no trae código, cada nombre se busca en Personas y se le asigna su código. Si una persona tiene varias evaluaciones el mismo día en la misma labor, se promedian.</p>
        <input ref={ref} type="file" accept=".ods,.xlsx,.xlsm,.xls" hidden onChange={elegir} />
        <button className="btn-primary" disabled={leyendo} onClick={() => ref.current?.click()}>{leyendo ? 'Leyendo el archivo…' : 'Elegir archivo'}</button>
        {plan && <div className="emp-previa">
          <div className="emp-kpis">
            <div className="card emp-kpi"><small>Evaluaciones leídas</small><h2>{fmt(plan.evaluaciones, 0)}</h2><span>de {fmt(plan.total, 0)} filas{plan.descartadas ? ` · ${plan.descartadas} sin datos` : ''}</span></div>
            <div className="card emp-kpi"><small>Asignadas a una persona</small><h2>{fmt(plan.asignadas.length, 0)}</h2><span>fecha + persona + labor</span></div>
            <div className="card emp-kpi"><small>Promediadas</small><h2>{fmt(repetidas, 0)}</h2><span>tenían 2 o más evaluaciones</span></div>
            <div className="card emp-kpi"><small>Sin reconocer</small><h2 className={plan.pendientes.length ? 'emp-mal' : ''}>{fmt(plan.pendientes.length, 0)}</h2><span>se asignan a mano abajo</span></div>
          </div>
          {parecidas.length > 0 && <details className="emp-nota"><summary>{new Set(parecidas.map(f => f.persona.id)).size} personas se reconocieron por nombre parecido: revísalas</summary>
            <ul>{[...new Map(parecidas.map(f => [f.persona.id, f])).values()].map(f => <li key={f.persona.id}>«{f.nombreArchivo}» → <b>{f.persona.nombre}</b> ({f.persona.codigo_empleado || 'sin código'})</li>)}</ul></details>}
          <div className="emp-acciones"><button className="btn-primary" disabled={guardando || !plan.asignadas.length && !plan.pendientes.length} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar calidad'}</button><button className="btn-secondary" onClick={() => setPlan(null)}>Descartar</button></div>
        </div>}
      </div>}

      {nombresPend.length > 0 && <div className="card emp-tabla-caja">
        <h3><i className="fa-solid fa-user-magnifying-glass"></i> Nombres sin reconocer ({nombresPend.length})</h3>
        <p className="emp-sub">No se encontraron en Personas. Elige a quién corresponden y se les pasan todas sus evaluaciones.</p>
        {nombresPend.length > 40 && <p className="emp-sub">Se muestran 40; al asignarlos salen los siguientes.</p>}
        <ul className="emp-pend">{nombresPend.slice(0, 40).map(n => <li key={n}>
          <span><b>{n}</b><small className="emp-sub">{pend.filter(p => p.nombre === n).length} evaluaciones</small></span>
          {puedeEscribirCalidad && (asignando === n
            ? <SelectorPersona personas={personas} roles={D.roles} valor={null} etiqueta="Buscar a quién corresponde" onElegir={async p => { try { await asignarPendiente(n, p); avisar(`${n} asignado a ${p.nombre}`); setAsignando(null); await refrescar(); ctx.recargar(true); } catch (er) { avisar(textoError(er), 'error'); } }} />
            : <button className="btn-secondary" onClick={() => setAsignando(n)}>Asignar</button>)}
        </li>)}</ul>
      </div>}

      <div className="card emp-tabla-caja">
        <h3><i className="fa-solid fa-clipboard-check"></i> Calidad de los últimos 30 días</h3>
        {!porPersona.length ? <p className="emp-vacio">Todavía no hay calidad guardada en este periodo.</p> : <table className="emp-tabla">
          <thead><tr><th>Persona</th><th>Clasificación</th><th>Boncheo</th><th>Encapuche</th><th>Empaque</th></tr></thead>
          <tbody>{porPersona.map(g => <tr key={g.nombre}><td>{g.nombre}</td>{['Clasificación', 'Boncheo', 'Encapuche', 'Empaque'].map(l => { const x = g.labores.get(l); return <td key={l} className="emp-num">{x ? <><b>{fmt(x.s / x.n, 1)} %</b><small className="emp-sub">{x.n} {x.n === 1 ? 'día' : 'días'}</small></> : '—'}</td>; })}</tr>)}</tbody>
        </table>}
      </div>
    </div>
  );
}
