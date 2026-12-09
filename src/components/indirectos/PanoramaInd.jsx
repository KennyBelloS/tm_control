import { useState } from 'react';
import { pct, ESCALA, REINCIDENCIA, DIAS_SIN_AUDITAR } from '../../lib/indirectos/analisisInd';
import { nf, fCorta, Clase, BarraPct, Variacion } from './comunInd';

const ICONO = { reentrenar: 'fa-chalkboard-user', critico: 'fa-triangle-exclamation', item: 'fa-list-check', empeora: 'fa-arrow-trend-down', calibrar: 'fa-scale-balanced', cobertura: 'fa-calendar-days', antiguas: 'fa-user-clock', nunca: 'fa-user-slash' };
const TITULO = { reentrenar: 'Reentrenar', critico: 'Acompañar', item: 'Reforzar estándar', empeora: 'Vigilar', calibrar: 'Calibrar criterio', cobertura: 'Auditar', antiguas: 'Confirmar', nunca: 'Primera auditoría' };

/** Tendencia semanal de la conformidad (barras desde 0) con el número de auditorías debajo. Toca una barra para ver su detalle. */
function Tendencia({ semanas }) {
  const [sel, setSel] = useState(null);
  if (!semanas.length) return null;
  const W = Math.max(960, semanas.length * 64), H = 236, base = 192, alto = 160, izq = 44;
  const paso = (W - izq) / semanas.length, ancho = Math.min(34, paso * 0.6);
  const s = sel != null ? semanas[sel] : semanas.at(-1);
  return <div className="ind-tend">
    <div className="ind-tend-caja"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Conformidad por semana">
      {ESCALA.slice(0, 3).map(e => <g key={e.id}><line x1={izq} x2={W} y1={base - e.min * alto} y2={base - e.min * alto} className="fo-g-grid" /><text x={izq - 6} y={base - e.min * alto + 4} textAnchor="end" className="fo-g-eje">{Math.round(e.min * 100)} %</text></g>)}
      <line x1={izq} x2={W} y1={base} y2={base} className="fo-g-grid" />
      {semanas.map((w, i) => {
        const h = Math.max(2, (w.conformidad || 0) * alto), x = izq + i * paso + (paso - ancho) / 2;
        const k = ESCALA.find(e => (w.conformidad || 0) >= e.min);
        return <g key={w.clave} className="fo-click" onClick={() => setSel(i)} onMouseEnter={() => setSel(i)}>
          <rect x={izq + i * paso} y="0" width={paso} height={H} fill="transparent" />
          <rect x={x} y={base - h} width={ancho} height={h} rx="4" className={`ind-r-${k.id}${(sel ?? semanas.length - 1) === i ? ' ind-r-sel' : ''}`} />
          <text x={x + ancho / 2} y={base - h - 6} textAnchor="middle" className="fo-g-val">{Math.round((w.conformidad || 0) * 100)}</text>
          <text x={x + ancho / 2} y={base + 16} textAnchor="middle" className="fo-g-eje">S{w.num}</text>
          <text x={x + ancho / 2} y={base + 32} textAnchor="middle" className="fo-g-eje ind-n">{w.n}</text>
        </g>;
      })}
    </svg></div>
    <p className="ind-tend-det"><b>Semana {s.num}</b> (desde el {fCorta(s.lunes)}): {s.n} auditoría{s.n === 1 ? '' : 's'} a {s.operarios} persona{s.operarios === 1 ? '' : 's'} · conformidad <b>{pct(s.conformidad, 1)}</b> · {s.perfectas} al 100 % · {s.incumplimientos} incumplimiento{s.incumplimientos === 1 ? '' : 's'}.</p>
    <p className="ind-nota">Número de arriba: % de conformidad promedio de la semana. Número de abajo: auditorías hechas. Líneas: 75 %, 85 % y 95 % (Regular, Bueno, Excelente).</p>
  </div>;
}

export default function PanoramaInd({ k, kAnt, semanas, labores, decisiones, irA, abrirPersona }) {
  const [todas, setTodas] = useState(false);
  const vis = todas ? decisiones : decisiones.slice(0, 8);
  const ult = semanas.at(-1), prev = semanas.at(-2);
  return <div className="fo-resumen">
    <section className="fo-kpis ind-kpis" aria-label="Resumen del período">
      <div className="fo-kpi fo-t-bien"><small>Conformidad del proceso</small><b>{pct(k.conformidad, 1)}</b><Variacion d={k.conformidad != null && kAnt.conformidad != null ? k.conformidad - kAnt.conformidad : null} /><div className="fo-kpi-barra"><i style={{ transform: `scaleX(${k.conformidad || 0})` }}></i></div></div>
      <div className="fo-kpi"><small>Auditorías</small><b>{nf(k.n)}</b><em>{kAnt.n ? `${kAnt.n} en el período anterior` : 'en el período'}</em></div>
      <div className="fo-kpi"><small>Al 100 % (sin fallas)</small><b>{k.n ? pct(k.perfectas / k.n) : '—'}</b><em>{nf(k.perfectas)} de {nf(k.n)} auditorías</em></div>
      <div className="fo-kpi fo-t-riesgo"><small>Incumplimientos</small><b>{nf(k.incumplimientos)}</b><em>{k.n ? `${(k.incumplimientos / k.n).toFixed(1).replace('.', ',')} por auditoría` : '—'}</em></div>
      <div className="fo-kpi"><small>Personas auditadas</small><b>{nf(k.operarios)}</b><em>por {k.supervisores} supervisora{k.supervisores === 1 ? '' : 's'}</em></div>
      <div className="fo-kpi"><small>Última semana</small><b>{ult ? pct(ult.conformidad) : '—'}</b><em>{ult && prev ? `S${prev.num}: ${pct(prev.conformidad)}` : ult ? `S${ult.num}` : '—'}</em></div>
    </section>

    <section className="fo-bloque">
      <div className="fo-cab fo-cab-fila"><div><h3><i className="fa-solid fa-clipboard-check"></i> Qué hacer ahora</h3><p>Ordenado de lo más urgente a lo menos. Cada acción dice por qué, con los números del período.</p></div></div>
      {!decisiones.length ? <p className="fo-nada"><i className="fa-solid fa-circle-check"></i> Nada pendiente con estos filtros: sin reincidencias, sin personas en Crítico y sin ítems que empeoren.</p>
        : <ul className="fo-decisiones ind-decisiones">{vis.map((d, i) => <li key={i} className={`ind-d-${d.tipo}`}>
          <span className="fo-d-ico"><i className={`fa-solid ${ICONO[d.tipo]}`}></i></span>
          <button type="button" className="fo-d-quien" onClick={() => (d.tipo === 'reentrenar' || d.tipo === 'critico' ? abrirPersona(d.quien) : d.item ? irA('items') : d.tipo === 'calibrar' ? irA('supervisores') : irA('operarios'))}>
            <b>{d.quien}</b><small>{TITULO[d.tipo]} · {d.sub}</small></button>
          <span className="fo-d-que">{d.que}</span>
        </li>)}</ul>}
      {decisiones.length > 8 && <button type="button" className="btn-secondary" style={{ marginTop: 10 }} onClick={() => setTodas(t => !t)}>{todas ? 'Ver menos' : `Ver las ${decisiones.length} acciones`}</button>}
      <p className="ind-nota">Reglas: reincidencia = el mismo ítem incumplido {REINCIDENCIA.veces} o más veces en {REINCIDENCIA.dias} días · Crítico = menos de 75 % con 3 o más auditorías · empeora = sube 10 puntos o más su tasa de falla (últimas 4 semanas frente a las 4 anteriores) · calibrar = una supervisora con 10 o más auditorías que califica 8 puntos por encima o por debajo de las demás en las mismas labores · auditar = más de {DIAS_SIN_AUDITAR} días sin auditoría.</p>
    </section>

    <section className="fo-bloque">
      <div className="fo-cab"><h3><i className="fa-solid fa-chart-column"></i> Cómo va semana a semana</h3><p>Conformidad promedio de las auditorías de cada semana.</p></div>
      <Tendencia semanas={semanas} />
    </section>

    <section className="fo-bloque">
      <div className="fo-cab"><h3><i className="fa-solid fa-layer-group"></i> Por labor</h3><p>Dónde está el problema según el puesto.</p></div>
      <div className="fo-comp-caja"><table className="fo-comp"><thead><tr><th>Labor</th><th>Auditorías</th><th>Personas</th><th style={{ minWidth: 200 }}>Conformidad</th><th>Al 100 %</th><th>Incumplimientos</th><th>Clasificación</th></tr></thead>
        <tbody>{labores.map(l => <tr key={l.labor}><th>{l.labor}</th><td className="fo-num">{nf(l.n)}</td><td className="fo-num">{l.operarios}</td><td><BarraPct v={l.conformidad} /></td><td className="fo-num">{l.n ? pct(l.perfectas / l.n) : '—'}</td><td className="fo-num">{nf(l.incumplimientos)}</td><td><Clase c={l.conformidad} /></td></tr>)}</tbody></table></div>
    </section>
  </div>;
}
