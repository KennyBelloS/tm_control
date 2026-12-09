import { useMemo, useState } from 'react';
import { ROLES_PERSONA, ROL_PERSONA_LABEL, TIPOS, META_DE, fmt, guardarDiaPersona, textoError, equipoEmpaque, totalesPorHora } from '../../lib/empaque/datos';
import { avisar } from '../../lib/avisos';
import RankingEmp from './RankingEmp';

const tono = p => (p == null ? 'sin' : p >= 1 ? 'ok' : p >= .8 ? 'medio' : 'bajo');
const iniciales = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const ICONO = { empaque: 'fa-box', encapuche: 'fa-boxes-stacked', upc: 'fa-barcode' };

/** Una medida de la persona: cifra grande, rendimiento por hora y barra contra la meta (la marca de la meta queda fija). */
function Medida({ t, nombre, unidad, f, meta }) {
  const c = f.cant[t];
  if (!(c > 0)) return null;
  const escala = Math.max(meta * 1.4, f.rend[t], 1), p = f.pct[t];
  return (
    <div className={`emp-med ${tono(p)}`}>
      <div className="emp-med-cab"><i className={`fa-solid ${ICONO[t]}`}></i><span>{nombre}</span><b>{fmt(c, t === 'empaque' ? 1 : 0)}</b><em>{unidad}</em></div>
      <div className="emp-barra" role="img" aria-label={`${fmt(f.rend[t], 1)} por hora de una meta de ${fmt(meta, 0)}`}>
        <i style={{ transform: `scaleX(${Math.min(1, f.rend[t] / escala)})` }} /><u style={{ left: `${meta / escala * 100}%` }} />
      </div>
      <div className="emp-med-pie"><strong>{fmt(f.rend[t], t === 'empaque' ? 1 : 0)}</strong><span>por hora · meta {fmt(meta, 0)}</span><b className="emp-pct">{fmt((p || 0) * 100, 0)} %</b></div>
    </div>
  );
}

export default function HoyEmp({ ctx }) {
  const { filas, metas, fecha, recargar, puedeEscribir, personas, D, irA } = ctx;
  const [verRol, setVerRol] = useState('todos');
  const roles = [...new Set(filas.map(f => f.rol).filter(Boolean))];
  const lista = filas.filter(f => verRol === 'todos' || f.rol === verRol);
  const cambiarRol = async (f, rol) => {
    try { await guardarDiaPersona(fecha, f.id, f.nombre, { rol: rol || null }); avisar(`${f.nombre}: rol de hoy ${rol ? ROL_PERSONA_LABEL[rol] : 'quitado'}`); recargar(true); }
    catch (e) { avisar(textoError(e), 'error'); }
  };
  const equipo = useMemo(() => TIPOS.map(([t, n, u]) => {
    const quienes = lista.filter(f => f.cant[t] > 0), cant = quienes.reduce((a, f) => a + f.cant[t], 0), horas = quienes.reduce((a, f) => a + (f.horasTipo?.[t] ?? f.horas), 0);
    const rend = horas > 0 ? cant / horas : 0, meta = metas[META_DE[t]];
    return { t, n, u, cant, personas: quienes.length, rend, meta, pct: meta > 0 && cant > 0 ? rend / meta : null };
  }), [lista, metas]);
  const horas = useMemo(() => totalesPorHora(D), [D]);
  const sinRegistro = useMemo(() => { const con = new Set(filas.map(f => f.id)); return equipoEmpaque(personas, D.roles).filter(p => !con.has(Number(p.id))); }, [personas, D, filas]);
  const lideres = useMemo(() => TIPOS.map(([t, n, u]) => { const x = filas.filter(f => f.cant[t] > 0 && (f.horasTipo?.[t] ?? f.horas) > 0).sort((a, b) => b.rend[t] - a.rend[t])[0]; return x ? { t, n, nombre: x.nombre, rend: x.rend[t], pct: x.pct[t] } : null; }).filter(Boolean), [filas]);
  return (
    <div className="emp-bloque">
      {lideres.length > 0 && <div className="emp-lideres">{lideres.map(l => <div key={l.t} className="emp-lider"><i className="fa-solid fa-medal"></i><div><small>Lidera {l.n.toLowerCase()}</small><b>{l.nombre}</b></div><span>{fmt(l.rend, l.t === 'empaque' ? 1 : 0)}/h</span></div>)}</div>}
      <div className="emp-kpis">
        {equipo.map(k => (
          <div key={k.t} className={`card emp-kpi ${tono(k.pct)}`}>
            <div className="emp-kpi-ico"><i className={`fa-solid ${ICONO[k.t]}`}></i></div>
            <small>{k.n}</small>
            <h2>{fmt(k.cant, k.t === 'empaque' ? 1 : 0)}</h2>
            <span>{k.u} hoy · {k.personas} {k.personas === 1 ? 'persona' : 'personas'}</span>
            <div className="emp-barra"><i style={{ transform: `scaleX(${k.pct == null ? 0 : Math.min(1, k.pct / 1.4)})` }} /><u style={{ left: `${100 / 1.4}%` }} /></div>
            <span className="emp-kpi-pie"><b>{fmt(k.rend, k.t === 'empaque' ? 1 : 0)}/h</b> del equipo · meta {fmt(k.meta, 0)}/h{k.pct == null ? '' : ` · ${fmt(k.pct * 100, 0)} %`}</span>
          </div>
        ))}
      </div>
      <DecidirEmp filas={lista} metas={metas} sinRegistro={sinRegistro} />
      <RankingEmp filas={lista} metas={metas} />
      {horas.length > 0 && <div className="card emp-horas"><h3><i className="fa-solid fa-chart-column"></i> Producción hora por hora</h3>
        <div className="emp-horas-grid">{TIPOS.filter(([t]) => horas.some(h => h[t] > 0)).map(([t, n, u]) => { const max = Math.max(...horas.map(h => h[t]), 1); return (
          <div key={t} className="emp-horas-col"><small>{n} ({u})</small>
            <div className="emp-horas-barras">{horas.map(h => <div key={h.hora} className="emp-hb" title={`${String(h.hora).padStart(2, '0')}:00 · ${fmt(h[t], 0)} ${u}`}><i style={{ transform: `scaleY(${h[t] / max})` }} /><b>{h[t] > 0 ? fmt(h[t], 0) : ''}</b><em>{h.hora}</em></div>)}</div>
          </div>); })}</div></div>}
      {roles.length > 0 && <div className="emp-filtro">
        <button className={verRol === 'todos' ? 'on' : ''} onClick={() => setVerRol('todos')}>Todos ({filas.length})</button>
        {roles.map(r => <button key={r} className={verRol === r ? 'on' : ''} onClick={() => setVerRol(r)}>{ROL_PERSONA_LABEL[r] || r}</button>)}
      </div>}
      {sinRegistro.length > 0 && <div className="card emp-pendientes"><b><i className="fa-solid fa-user-clock"></i> Del equipo, sin registro este día ({sinRegistro.length})</b><div>{sinRegistro.slice(0, 30).map(p => <span key={p.id} className="emp-chip">{p.nombre}</span>)}{sinRegistro.length > 30 && <span className="emp-sub">y {sinRegistro.length - 30} más</span>}</div>{puedeEscribir && irA && <span className="emp-pend-acc"><button className="btn-primary" onClick={() => irA('excel')}><i className="fa-solid fa-file-arrow-up"></i> Subir el Excel</button><button className="btn-secondary" onClick={() => irA('registrar')}>Registrar rendimiento</button></span>}</div>}
      {!lista.length
        ? <div className="card emp-vacio-grande"><i className="fa-solid fa-box-open"></i><b>Todavía no hay registros este día</b><span>Registra el rendimiento (empaque, encapuche o UPC: cantidad y tiempo) o sube el Excel de empaque (PackingReport), y aquí aparece el rendimiento de cada persona contra la meta, el ranking y qué decidir.</span>{puedeEscribir && irA && <button className="btn-primary" onClick={() => irA('excel')}><i className="fa-solid fa-file-arrow-up"></i> Subir el Excel</button>}</div>
        : <div className="emp-personas">{lista.map(f => (
          <article key={f.id} className="card emp-persona">
            <header>
              <span className="emp-av">{iniciales(f.nombre)}</span>
              <div><strong>{f.nombre}</strong><small>{f.codigo || 'sin código'} · {fmt(f.horas, 2)} h trabajadas{!f.excel && f.minutosMuertos ? ` · ${f.minutosMuertos} min muertos` : ''}</small>{f.excel && <span className="emp-chip emp-chip-excel"><i className="fa-solid fa-file-excel"></i> Del Excel</span>}{f.manual && <span className="emp-chip emp-chip-excel"><i className="fa-solid fa-circle-plus"></i> Registrado a mano</span>}</div>
              {f.calidad != null && <span className="emp-cal" title="Calidad promedio del día"><i className="fa-solid fa-clipboard-check"></i>{fmt(f.calidad, 1)} %</span>}
            </header>
            {puedeEscribir
              ? <select className="emp-rolsel" value={f.rol || ''} onChange={e => cambiarRol(f, e.target.value)} aria-label={`Rol de hoy de ${f.nombre}`}><option value="">Sin rol hoy</option>{ROLES_PERSONA.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
              : <span className="emp-chip">{ROL_PERSONA_LABEL[f.rol] || 'Sin rol'}</span>}
            {TIPOS.map(([t, n, u]) => <Medida key={t} t={t} nombre={n} unidad={u} f={f} meta={metas[META_DE[t]]} />)}
            {!TIPOS.some(([t]) => f.cant[t] > 0) && <p className="emp-sub">Sin cantidades registradas todavía.</p>}
          </article>
        ))}</div>}
    </div>
  );
}

/** Para decidir hoy: quién va bajo la meta en cada tipo, quién la supera, tiempos muertos altos, calidad baja y quién del equipo no tiene registro. */
function DecidirEmp({ filas, metas, sinRegistro }) {
  const items = [];
  for (const [t, n] of TIPOS) {
    const con = filas.filter(f => f.pct[t] != null);
    if (!con.length) continue;
    const bajo = con.filter(f => f.pct[t] < 0.8).sort((a, b) => a.pct[t] - b.pct[t]), sobre = con.filter(f => f.pct[t] >= 1);
    if (bajo.length) items.push({ k: `b${t}`, tono: 'bajo', i: 'fa-circle-exclamation', t: `${n}: ${bajo.length} bajo el 80 % de la meta`, d: 'Revisar con la líder: puesto, material o capacitación.', gente: bajo.map(f => `${f.nombre.split(' ')[0]} ${fmt(f.pct[t] * 100, 0)} %`) });
    items.push({ k: `s${t}`, tono: sobre.length === con.length ? 'ok' : 'medio', i: 'fa-medal', t: `${n}: ${sobre.length} de ${con.length} cumplen la meta (${fmt(metas[META_DE[t]], 0)}/h)`, d: sobre.length ? 'Reconocer y usar como referencia del equipo.' : 'Nadie llega todavía: revisar si la meta es realista para hoy.', gente: sobre.slice(0, 6).map(f => f.nombre.split(' ')[0]) });
  }
  const muertos = filas.filter(f => f.minutosMuertos >= 30).sort((a, b) => b.minutosMuertos - a.minutosMuertos);
  if (muertos.length) items.push({ k: 'm', tono: 'medio', i: 'fa-hourglass-half', t: `${muertos.length} con 30 min o más de tiempo muerto`, d: 'Ver la causa: falta de material, espera de flor, máquina.', gente: muertos.map(f => `${f.nombre.split(' ')[0]} ${f.minutosMuertos} min`) });
  const cal = filas.filter(f => f.calidad != null && f.calidad < 90);
  if (cal.length) items.push({ k: 'c', tono: 'bajo', i: 'fa-clipboard-check', t: `${cal.length} con calidad bajo 90 %`, d: 'Rendir más no sirve si la calidad baja: reforzar el proceso.', gente: cal.map(f => `${f.nombre.split(' ')[0]} ${fmt(f.calidad, 0)} %`) });
  if (sinRegistro.length) items.push({ k: 'r', tono: 'sin', i: 'fa-user-clock', t: `${sinRegistro.length} del equipo sin registro este día`, d: 'Registrar su rendimiento o confirmar si no vinieron.', gente: sinRegistro.slice(0, 8).map(p => p.nombre.split(' ')[0]) });
  if (!items.length) return null;
  return (
    <div className="card emp-decidir"><h3><i className="fa-solid fa-lightbulb"></i> Para decidir hoy</h3>
      <ul>{items.map(x => <li key={x.k} className={`emp-dc-${x.tono}`}><i className={`fa-solid ${x.i}`}></i><div><b>{x.t}</b><small>{x.d}</small>{x.gente.length > 0 && <span>{x.gente.map(g => <em key={g}>{g}</em>)}</span>}</div></li>)}</ul>
    </div>
  );
}
