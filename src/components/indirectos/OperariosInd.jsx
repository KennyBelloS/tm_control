import { useMemo, useState } from 'react';
import { pct, puntos, MIN_AUDITORIAS, DIAS_SIN_AUDITAR, ESCALA } from '../../lib/indirectos/analisisInd';
import { nf, fCorta, Clase, BarraPct } from './comunInd';
import { useAtrasCierra } from '../../lib/atrasCierra';

const ORDEN = {
  conformidad: (a, b) => (a.conformidad ?? 2) - (b.conformidad ?? 2),
  n: (a, b) => b.n - a.n,
  incumplimientos: (a, b) => b.incumplimientos - a.incumplimientos,
  ultima: (a, b) => (b.diasSin ?? -1) - (a.diasSin ?? -1),
  nombre: (a, b) => a.nombre.localeCompare(b.nombre)
};

/** Calificación de cumplimiento por persona, con lo que más incumple, su tendencia y cuándo se auditó por última vez. */
export default function OperariosInd({ operarios, lista, abrirPersona }) {
  const [orden, setOrden] = useState('conformidad');
  const [clase, setClase] = useState('');
  const filas = useMemo(() => operarios.filter(o => !clase || o.clase.id === clase).sort(ORDEN[orden]), [operarios, orden, clase]);
  const cuenta = id => operarios.filter(o => o.clase.id === id).length;
  const auditados = new Set(operarios.map(o => o.nombre));
  const nunca = lista.filter(p => !auditados.has(p.nombre));
  if (!operarios.length) return <div className="fo-bloque fo-vacio"><i className="fa-solid fa-users"></i><h3>Sin auditorías con estos filtros</h3><p>Cambia el período o los filtros.</p></div>;
  return <div className="fo-resumen">
    <section className="fo-bloque">
      <div className="fo-cab fo-cab-fila"><div><h3><i className="fa-solid fa-user-check"></i> Calificación de cumplimiento</h3><p>Toca una persona para ver todas sus auditorías y qué reforzar.</p></div>
        <label className="ind-orden"><span>Ordenar por</span><select value={orden} onChange={e => setOrden(e.target.value)}>
          <option value="conformidad">Menor conformidad primero</option><option value="incumplimientos">Más incumplimientos</option><option value="n">Más auditorías</option><option value="ultima">Más días sin auditar</option><option value="nombre">Nombre</option></select></label></div>
      <div className="ind-clases" role="group" aria-label="Filtrar por clasificación">
        <button type="button" className={!clase ? 'on' : ''} onClick={() => setClase('')}>Todas <small>{operarios.length}</small></button>
        {ESCALA.map(e => <button key={e.id} type="button" className={clase === e.id ? 'on' : ''} onClick={() => setClase(c => (c === e.id ? '' : e.id))}><i className={`fa-solid ${e.icono}`}></i> {e.nombre} <small>{cuenta(e.id)}</small></button>)}
      </div>
      <div className="fo-comp-caja"><table className="fo-comp ind-tabla-op"><thead><tr><th>Persona</th><th>Labor</th><th>Auditorías</th><th style={{ minWidth: 190 }}>Conformidad</th><th>Clasificación</th><th>Tendencia</th><th>Lo que más incumple</th><th>Última</th></tr></thead>
        <tbody>{filas.map(o => <tr key={o.nombre} className="fo-click" onClick={() => abrirPersona(o.nombre)} tabIndex={0} onKeyDown={e => e.key === 'Enter' && abrirPersona(o.nombre)}>
          <th>{o.nombre}<small style={{ display: 'block' }}>{o.codigo ? `Emp.Cod ${o.codigo}` : 'sin código'}{o.reincide.length ? ' · ' : ''}{o.reincide.length ? <span className="fo-rojo">reincide en {o.reincide.length} ítem{o.reincide.length === 1 ? '' : 's'}</span> : null}</small></th>
          <td>{o.labores.join(', ')}</td><td className="fo-num">{o.n}<small> · {o.perfectas} al 100 %</small></td><td><BarraPct v={o.conformidad} /></td><td><Clase c={o.clase} pocos={o.pocos} /></td>
          <td className={`fo-num ${o.tendencia == null ? '' : o.tendencia > 0.02 ? 'ind-sube' : o.tendencia < -0.02 ? 'ind-baja' : ''}`}>{o.tendencia == null ? '—' : o.tendencia > 0.02 ? <><i className="fa-solid fa-arrow-up"></i> {puntos(o.tendencia)}</> : o.tendencia < -0.02 ? <><i className="fa-solid fa-arrow-down"></i> {puntos(o.tendencia)}</> : 'estable'}</td>
          <td>{o.top.length ? o.top.slice(0, 2).map(t => `${t.item} (${t.veces})`).join(' · ') : <span className="ind-sube">Nada</span>}</td>
          <td className={`fo-num ${o.diasSin > DIAS_SIN_AUDITAR ? 'fo-rojo' : ''}`}>{fCorta(o.ultima)}<small style={{ display: 'block' }}>hace {o.diasSin} d</small></td>
        </tr>)}</tbody></table></div>
      <p className="ind-nota">Clasificación por conformidad promedio: Excelente 95 % o más · Bueno 85 % a 94 % · Regular 75 % a 84 % · Crítico menos de 75 %. * = menos de {MIN_AUDITORIAS} auditorías (orientativa). Tendencia: promedio de las 3 últimas auditorías frente a las 3 anteriores.</p>
    </section>
    {lista.length > 0 && <details className="fo-bloque ind-plegable"><summary><b>Lista OPERARIOS del Excel sin ninguna auditoría en el período ({nunca.length} de {lista.length})</b></summary>
      <p className="ind-nota">Si alguien ya no está en indirectos, quítalo de la lista del Excel. Si sigue, prográmale su auditoría.</p>
      <ul className="ind-nunca">{nunca.map(p => <li key={p.nombre}>{p.nombre}{p.codigo ? <small> · {p.codigo}</small> : null}</li>)}</ul></details>}
  </div>;
}

/** Panel lateral de una persona: su línea de tiempo de auditorías, lo que reincide y una recomendación concreta. */
export function DetalleOperario({ o, onCerrar }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  if (!o) return null;
  const aud = [...o.auditorias].reverse();
  const W = Math.max(680, o.auditorias.length * 24), H = 120;
  const rec = o.reincide.length ? `Reentrenar en el puesto: ${o.reincide.map(r => r.item).join(', ')}. Volver a auditar en 7 días.`
    : o.clase.id === 'critico' ? 'Acompañamiento en el puesto y nueva auditoría esta semana.'
      : o.diasSin > DIAS_SIN_AUDITAR ? `Lleva ${o.diasSin} días sin auditoría: programarla.` : o.clase.id === 'excelente' ? 'Va muy bien: puede servir de referente para su labor.' : 'Seguir con la auditoría de rutina.';
  return <div className="fo-panel-fondo" onClick={onCerrar} role="presentation">
    <aside className="fo-panel" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={o.nombre}>
      <div className="fo-panel-cab"><div><small>{o.labores.join(', ')}{o.codigo ? ` · Emp.Cod ${o.codigo}` : ''}</small><h2>{o.nombre}</h2><p>{o.n} auditorías · última el {fCorta(o.ultima)} (hace {o.diasSin} d) · por {o.supervisores.join(', ')}</p></div>
        <button className="btn-secondary" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button></div>
      <section className="fo-kpis ind-kpis-3" style={{ marginTop: 14 }}>
        <div className="fo-kpi"><small>Conformidad</small><b>{pct(o.conformidad, 1)}</b><em><Clase c={o.clase} pocos={o.pocos} /></em></div>
        <div className="fo-kpi"><small>Al 100 %</small><b>{o.perfectas}</b><em>de {o.n} auditorías</em></div>
        <div className="fo-kpi fo-t-riesgo"><small>Incumplimientos</small><b>{nf(o.incumplimientos)}</b><em>{o.tendencia == null ? 'sin tendencia aún' : `tendencia ${puntos(o.tendencia)}`}</em></div>
      </section>
      <div className="fo-bloque" style={{ marginTop: 14 }}><div className="fo-cab"><h3><i className="fa-solid fa-lightbulb"></i> Qué hacer</h3></div><p style={{ margin: 0, fontSize: 15 }}>{rec}</p></div>
      <div className="fo-bloque" style={{ marginTop: 14 }}><div className="fo-cab"><h3><i className="fa-solid fa-chart-line"></i> Auditoría por auditoría</h3></div>
        <div className="ind-tend-caja"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Conformidad de cada auditoría">
          {[0.75, 0.85, 0.95].map(v => <line key={v} x1="0" x2={W} y1={100 - v * 90} y2={100 - v * 90} className="fo-g-grid" />)}
          {o.auditorias.map((a, i) => { const c = a.conf_proceso ?? 0, h = Math.max(2, c * 90); const k = ESCALA.find(e => c >= e.min); return <rect key={a.id} x={i * (W / o.auditorias.length) + 3} y={100 - h} width={Math.max(6, W / o.auditorias.length - 6)} height={h} rx="3" className={`ind-r-${k.id}`}><title>{`${fCorta(a.fecha)}: ${pct(c)}`}</title></rect>; })}
          <text x="2" y={H - 4} className="fo-g-eje">{fCorta(o.auditorias[0]?.fecha)}</text><text x={W - 2} y={H - 4} textAnchor="end" className="fo-g-eje">{fCorta(o.ultima)}</text>
        </svg></div></div>
      {o.top.length > 0 && <div className="fo-bloque" style={{ marginTop: 14 }}><div className="fo-cab"><h3><i className="fa-solid fa-list-check"></i> Lo que más incumple</h3></div>
        <ul className="ind-top">{o.top.map(t => <li key={t.item}><b>{t.veces}×</b> {t.item}{o.reincide.some(r => r.item === t.item) ? <span className="fo-rojo"> · reincide</span> : null}</li>)}</ul></div>}
      <div className="fo-bloque" style={{ marginTop: 14 }}><div className="fo-cab"><h3><i className="fa-solid fa-clipboard-list"></i> Todas sus auditorías</h3></div>
        <div className="fo-comp-caja"><table className="fo-comp"><thead><tr><th>Fecha</th><th>Supervisora</th><th>Conformidad</th><th>Lo que no cumplió</th></tr></thead>
          <tbody>{aud.map(a => { const nc = Object.entries(a.items).filter(([, v]) => v === 'No Cumple').map(([k]) => k); return <tr key={a.id}><td className="fo-num">{fCorta(a.fecha)}</td><td>{a.supervisor || '—'}</td><td className="fo-num">{pct(a.conf_proceso)}</td><td>{nc.length ? nc.join(' · ') : <span className="ind-sube">Cumple 100 %</span>}</td></tr>; })}</tbody></table></div></div>
    </aside>
  </div>;
}
