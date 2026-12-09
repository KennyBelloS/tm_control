import { pct, puntos, PUNTOS_CALIBRAR } from '../../lib/indirectos/analisisInd';
import { nf, fCorta, BarraPct } from './comunInd';

/** Supervisoras: cuánto auditan, a cuántas personas, cada semana, y si su criterio coincide con el de las demás. */
export default function SupervisoresInd({ supervisores }) {
  if (!supervisores.length) return <div className="fo-bloque fo-vacio"><i className="fa-solid fa-user-shield"></i><h3>Sin auditorías con estos filtros</h3><p>Cambia el período o los filtros.</p></div>;
  const sem = supervisores[0].semanas;
  const max = Math.max(1, ...supervisores.flatMap(s => s.porSem));
  return <div className="fo-resumen">
    <section className="fo-bloque">
      <div className="fo-cab"><h3><i className="fa-solid fa-user-shield"></i> Quién audita y con qué criterio</h3><p>Una supervisora que califica muy distinto a las demás en las mismas labores puede estar siendo más suave o más estricta.</p></div>
      <div className="fo-comp-caja"><table className="fo-comp"><thead><tr><th>Supervisora</th><th>Auditorías</th><th>Personas</th><th>Labores</th><th style={{ minWidth: 190 }}>Conformidad que da</th><th>Frente a las demás</th><th>Encuentra fallas en</th><th>Última</th></tr></thead>
        <tbody>{supervisores.map(s => <tr key={s.nombre}><th>{s.nombre}</th><td className="fo-num">{nf(s.n)}</td><td className="fo-num">{s.operarios}</td><td>{s.labores.join(', ')}</td><td><BarraPct v={s.conformidad} marca={s.demas} /></td>
          <td className={`fo-num ${s.diferencia != null && s.n >= 10 && Math.abs(s.diferencia) >= PUNTOS_CALIBRAR ? 'fo-rojo' : ''}`}>{s.diferencia == null ? <small>sin con quién comparar</small> : <>{puntos(s.diferencia)}<small style={{ display: 'block' }}>las demás: {pct(s.demas)}</small></>}</td>
          <td className="fo-num">{pct(s.hallazgo)}<small style={{ display: 'block' }}>de sus auditorías</small></td><td className="fo-num">{fCorta(s.ultima)}<small style={{ display: 'block' }}>hace {s.diasSin} d</small></td></tr>)}</tbody></table></div>
      <p className="ind-nota">La rayita en la barra es el promedio de las demás supervisoras en las mismas labores. En rojo: 10 o más auditorías y 8 puntos o más de diferencia.</p>
    </section>
    <section className="fo-bloque">
      <div className="fo-cab"><h3><i className="fa-solid fa-calendar-week"></i> Auditorías por semana</h3><p>Las últimas {sem.length} semanas del período: así se ve si alguien dejó de auditar.</p></div>
      <div className="fo-mapa-caja"><table className="fo-mapa"><thead><tr><th className="fo-m-nombre">Supervisora</th>{sem.map(s => <th key={s}>S{Number(s.slice(-2))}</th>)}</tr></thead>
        <tbody>{supervisores.map(s => <tr key={s.nombre}><th className="fo-m-nombre">{s.nombre}</th>{s.porSem.map((n, i) => <td key={i} style={n ? { background: `rgba(22,101,52,${0.12 + (n / max) * 0.7})`, color: n / max > 0.55 ? '#fff' : '#14532d' } : undefined} className={n ? '' : 'fo-c-falta'}><b>{n || '0'}</b></td>)}</tr>)}</tbody></table></div>
    </section>
  </div>;
}
