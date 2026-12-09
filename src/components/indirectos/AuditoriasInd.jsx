import { useState } from 'react';
import { pct } from '../../lib/indirectos/analisisInd';
import { fCorta, Clase } from './comunInd';

/** Detalle auditoría por auditoría («motivo de la baja del %»): fecha, quién auditó, a quién, % y lo que no cumplió. */
export default function AuditoriasInd({ auditorias, abrirPersona }) {
  const [solo, setSolo] = useState(true);
  const [n, setN] = useState(150);
  const filas = [...auditorias].filter(a => !solo || a.incumplimientos > 0).sort((a, b) => b.fecha.localeCompare(a.fecha) || a.operario.localeCompare(b.operario));
  if (!auditorias.length) return <div className="fo-bloque fo-vacio"><i className="fa-solid fa-clipboard-list"></i><h3>Sin auditorías con estos filtros</h3><p>Cambia el período o los filtros.</p></div>;
  return <section className="fo-bloque">
    <div className="fo-cab fo-cab-fila"><div><h3><i className="fa-solid fa-clipboard-list"></i> Auditoría por auditoría</h3><p>{solo ? 'Solo las que bajaron del 100 %, con el motivo.' : 'Todas las auditorías del período.'} {filas.length} en total.</p></div>
      <label className="ind-check"><input type="checkbox" checked={solo} onChange={e => setSolo(e.target.checked)} /> Solo con incumplimientos</label></div>
    <div className="fo-comp-caja"><table className="fo-comp"><thead><tr><th>Fecha</th><th>Persona</th><th>Labor</th><th>Supervisora</th><th>Conformidad</th><th>Motivo (lo que no cumplió)</th></tr></thead>
      <tbody>{filas.slice(0, n).map(a => { const nc = Object.entries(a.items).filter(([, v]) => v === 'No Cumple').map(([k]) => k); return <tr key={a.id}>
        <td className="fo-num">{fCorta(a.fecha)}<small style={{ display: 'block' }}>S{a.semana ?? '—'}</small></td>
        <th><button type="button" className="ind-link" onClick={() => abrirPersona(a.operario)}>{a.operario}</button></th><td>{a.labor}</td><td>{a.supervisor || '—'}</td>
        <td className="fo-num">{pct(a.conf_proceso)}<div style={{ marginTop: 3 }}><Clase c={a.conf_proceso} /></div></td>
        <td>{nc.length ? nc.join(' · ') : <span className="ind-sube">Cumple 100 %</span>}</td></tr>; })}</tbody></table></div>
    {filas.length > n && <button type="button" className="btn-secondary" style={{ marginTop: 10 }} onClick={() => setN(x => x + 300)}>Ver {Math.min(300, filas.length - n)} más (de {filas.length})</button>}
  </section>;
}
