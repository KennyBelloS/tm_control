import { useMemo, useState } from 'react';
import SelectorPersona from './SelectorPersona';
import { TIPOS, META_DE, agregarRendimiento, borrarRendimiento, minutosEntre, equipoEmpaque, fmt, textoError } from '../../lib/empaque/datos';
import { minutosDescansoAplicable } from '../../lib/calculos';
import { avisar } from '../../lib/avisos';

const ICONO = { empaque: 'fa-box', encapuche: 'fa-boxes-stacked', upc: 'fa-barcode' };
const RAPIDOS = [30, 60, 120, 240, 360, 480];
const hm = m => { m = Math.round(Number(m) || 0); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')} min` : ''}` : `${m} min`; };
const tono = p => (p == null ? 'sin' : p >= 1 ? 'ok' : p >= 0.8 ? 'medio' : 'bajo');
const veredicto = p => (p == null ? '' : p >= 1.1 ? 'Por encima de la meta' : p >= 1 ? 'Cumple la meta' : p >= 0.8 ? 'Cerca de la meta' : 'Por debajo de la meta');

/**
 * REGISTRAR RENDIMIENTO, en 3 pasos: qué hizo (Empaque, Encapuche o UPC) → quién → cuánto y en cuánto tiempo.
 * El rendimiento sale al instante (cantidad ÷ horas) contra la meta. Para Empaque también se puede subir el Excel PackingReport.
 */
export default function RegistrarEmp({ ctx }) {
  const { personas, D, metas, fecha, recargar, puedeEscribir, irA, cfg } = ctx;
  const [tipo, setTipo] = useState('empaque');
  const [persona, setPersona] = useState(null);
  const [cantidad, setCantidad] = useState('');
  const [modoT, setModoT] = useState('minutos');
  const [minutos, setMinutos] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [almuerzo, setAlmuerzo] = useState(true);
  const [orden, setOrden] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [verTipo, setVerTipo] = useState('todos');
  const [unidad, nombreTipo] = [TIPOS.find(t => t[0] === tipo)[2], TIPOS.find(t => t[0] === tipo)[1]];
  const meta = Number(metas[META_DE[tipo]]) || 0;
  const descansos = cfg?.descansosActivosActual === false ? [] : (cfg?.descansosActual || cfg?.descansos || []);
  const minAlm = modoT === 'rango' && desde && hasta ? minutosDescansoAplicable(desde, hasta, descansos) : 0;
  const min = modoT === 'minutos' ? Number(minutos) || 0 : Math.max(0, minutosEntre(desde, hasta) - (almuerzo ? minAlm : 0));
  const cant = Number(String(cantidad).replace(',', '.')) || 0;
  const rend = min > 0 && cant > 0 ? cant / (min / 60) : null;
  const pct = rend != null && meta > 0 ? rend / meta : null;
  const equipo = useMemo(() => equipoEmpaque(personas, D.roles).slice(0, 14), [personas, D]);
  const listo = puedeEscribir && persona && cant > 0 && min > 0;

  const guardar = async e => {
    e.preventDefault();
    if (!listo) return;
    setGuardando(true);
    try {
      await agregarRendimiento({ fecha, persona, tipo, cantidad: cant, minutos: min, desde: modoT === 'rango' ? desde : null, hasta: modoT === 'rango' ? hasta : null, orden });
      avisar(`${persona.nombre.split(' ')[0]}: ${fmt(cant, 1)} ${unidad} en ${hm(min)} = ${fmt(rend, 1)} por hora${pct != null ? ` (${fmt(pct * 100, 0)} % de la meta)` : ''}.`);
      setPersona(null); setCantidad(''); setOrden('');      // se quedan el tipo y el tiempo: así se anota rápido a la siguiente persona
      await recargar(true);
    } catch (er) { avisar(textoError(er), 'error'); } finally { setGuardando(false); }
  };
  const borrar = async r => {
    if (!window.confirm(`¿Borrar el registro de ${r.nombre}?`)) return;
    try { await borrarRendimiento(r.id); avisar('Registro borrado'); await recargar(true); } catch (er) { avisar(textoError(er), 'error'); }
  };
  const regs = (D.registros || []).filter(r => verTipo === 'todos' || r.tipo === verTipo).slice().reverse();

  return (
    <div className="emp-bloque">
      {D?.problemaRegistro && <p className="bon-error" role="alert">{D.problemaRegistro.tipo === 'sin-tabla' ? <>Para guardar los rendimientos falta crear su tabla: corre <b>supabase/empaque_registro_bonificaciones.sql</b> en la base de <b>BONIFICACIONES</b> (la que tiene las tablas bon_ y emp_). Si ya lo corriste, espera un minuto y recarga.</> : D.problemaRegistro.tipo === 'servidor' ? <>El servidor (Vercel) todavía tiene la versión anterior y no conoce esta tabla: sube esta versión (git push) y espera a que Vercel termine de publicar.</> : <>No se pudo leer los rendimientos: {D.problemaRegistro.mensaje}</>}</p>}
      {puedeEscribir && <form className="card emp-form emp-reg" onSubmit={guardar}>
        <div className="emp-paso"><span>1</span><h3>¿Qué hizo?</h3></div>
        <div className="emp-tipos" role="radiogroup" aria-label="Qué hizo">{TIPOS.map(([k, n, u]) => <button type="button" key={k} role="radio" aria-checked={tipo === k} className={`emp-tipo${tipo === k ? ' on' : ''}`} onClick={() => setTipo(k)}>
          <i className={`fa-solid ${ICONO[k]}`}></i><b>{n}</b><small>en {u} · meta {fmt(Number(metas[META_DE[k]]), 0)}/h</small></button>)}</div>
        {tipo === 'empaque' && <div className="emp-atajo"><i className="fa-solid fa-file-excel"></i><span>¿Tienes el <b>Excel PackingReport</b>? Súbelo y se calcula solo para todo el equipo. O escribe aquí los fules a mano.</span><button type="button" className="btn-secondary" onClick={() => irA('excel')}>Subir Excel</button></div>}

        <div className="emp-paso"><span>2</span><h3>¿Quién?</h3></div>
        {equipo.length > 0 && !persona && <div className="emp-rapidas" aria-label="Equipo de empaque">{equipo.map(p => <button type="button" key={p.id} onClick={() => setPersona(p)}>{p.nombre.split(/\s+/).slice(0, 2).join(' ')}</button>)}</div>}
        <SelectorPersona personas={personas} roles={D.roles} valor={persona} onElegir={setPersona} etiqueta="Buscar persona" />

        <div className="emp-paso"><span>3</span><h3>¿Cuánto y en cuánto tiempo?</h3></div>
        <div className="emp-fila emp-fila-grande">
          <label>Cantidad ({unidad})<input value={cantidad} onChange={e => setCantidad(e.target.value.replace(/[^\d.,]/g, ''))} inputMode="decimal" placeholder="0" /></label>
          <div className="emp-tiempo">
            <div className="emp-filtro emp-filtro-mini"><button type="button" className={modoT === 'minutos' ? 'on' : ''} onClick={() => setModoT('minutos')}>Minutos</button><button type="button" className={modoT === 'rango' ? 'on' : ''} onClick={() => setModoT('rango')}>De una hora a otra</button></div>
            {modoT === 'minutos'
              ? <><input value={minutos} onChange={e => setMinutos(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Minutos trabajados" aria-label="Minutos trabajados" />
                <div className="emp-rapidas emp-rapidas-min">{RAPIDOS.map(m => <button type="button" key={m} className={Number(minutos) === m ? 'on' : ''} onClick={() => setMinutos(String(m))}>{hm(m)}</button>)}</div></>
              : <><div className="emp-fila"><label>Desde<input type="time" value={desde} onChange={e => setDesde(e.target.value)} /></label><label>Hasta<input type="time" value={hasta} onChange={e => setHasta(e.target.value)} /></label></div>
                {minAlm > 0 && <label className="emp-check"><input type="checkbox" checked={almuerzo} onChange={e => setAlmuerzo(e.target.checked)} /> Descontar almuerzo ({minAlm} min)</label>}</>}
          </div>
        </div>
        <details className="emp-horario"><summary>Orden (opcional)</summary><input value={orden} onChange={e => setOrden(e.target.value)} placeholder="Número de orden" maxLength={40} /></details>

        <div className={`emp-resultado ${tono(pct)}`} aria-live="polite">
          {rend == null ? <p>Escribe la cantidad y el tiempo: aquí sale el rendimiento al instante.</p> : <>
            <div><small>Rendimiento</small><b>{fmt(rend, tipo === 'empaque' ? 1 : 0)}</b><em>{unidad} por hora · {hm(min)}</em></div>
            {meta > 0 && <div className="emp-res-meta"><div className="emp-barra"><i style={{ transform: `scaleX(${Math.min(1, pct / 1.4)})` }} /><u style={{ left: `${100 / 1.4}%` }} /></div>
              <span><b>{fmt(pct * 100, 0)} %</b> de la meta ({fmt(meta, 0)}/h) · {veredicto(pct)}</span></div>}
          </>}
        </div>
        <button className="btn-primary emp-guardar" disabled={!listo || guardando || !!D.problemaRegistro}>{guardando ? 'Guardando…' : !persona ? 'Elige la persona' : !(cant > 0) ? 'Escribe la cantidad' : !(min > 0) ? 'Escribe el tiempo' : `Guardar ${nombreTipo.toLowerCase()} de ${persona.nombre.split(' ')[0]}`}</button>
      </form>}

      <div className="card emp-tabla-caja">
        <h3><i className="fa-solid fa-list"></i> Rendimientos registrados este día ({(D.registros || []).length})</h3>
        <div className="emp-filtro"><button className={verTipo === 'todos' ? 'on' : ''} onClick={() => setVerTipo('todos')}>Todos</button>{TIPOS.map(([k, n]) => <button key={k} className={verTipo === k ? 'on' : ''} onClick={() => setVerTipo(k)}>{n}</button>)}</div>
        {!regs.length ? <p className="emp-vacio">Todavía no hay rendimientos registrados aquí este día.</p> :
          <table className="emp-tabla">
            <thead><tr><th>Persona</th><th>Qué</th><th>Cantidad</th><th>Tiempo</th><th>Rendimiento</th><th>% meta</th>{puedeEscribir && <th></th>}</tr></thead>
            <tbody>{regs.map(r => { const re = Number(r.cantidad) / (Number(r.minutos) / 60), m = Number(metas[META_DE[r.tipo]]) || 0, p = m ? re / m : null; return <tr key={r.id}>
              <td><b>{r.nombre}</b>{r.orden && <small className="emp-sub"> · orden {r.orden}</small>}</td><td>{TIPOS.find(t => t[0] === r.tipo)?.[1]}</td>
              <td className="emp-num">{fmt(Number(r.cantidad), 1)}</td><td className="emp-num">{hm(r.minutos)}{r.desde ? <small className="emp-sub"> {r.desde}–{r.hasta}</small> : null}</td>
              <td className="emp-num"><b>{fmt(re, r.tipo === 'empaque' ? 1 : 0)}/h</b></td><td className={`emp-num ${tono(p)}`}><b>{p == null ? '—' : `${fmt(p * 100, 0)} %`}</b></td>
              {puedeEscribir && <td className="emp-acc"><button className="btn-secondary" aria-label="Borrar" onClick={() => borrar(r)}><i className="fa-solid fa-trash"></i></button></td>}
            </tr>; })}</tbody>
          </table>}
      </div>
    </div>
  );
}
