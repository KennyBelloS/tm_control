/* Producción acumulada del turno por hora (línea suave + puntos) con la meta del día como referencia. Solo lectura. */
import { useMemo, useRef, useState } from 'react';

export default function ProduccionAcumulada({ horas = [], metaHoy = 0 }) {
  const [act, setAct] = useState(null), ref = useRef(null);
  const pts = useMemo(() => {
    const asc = [...horas].filter(h => h.hora && h.hora !== 'Sin hora').sort((a, b) => (a.hora < b.hora ? -1 : 1));
    let acc = 0; return asc.map(h => { acc += h.tallos || 0; return { hora: h.hora, v: acc }; });
  }, [horas]);
  if (pts.length < 2) return null;
  const W = 760, H = 220, px = 46, py = 22, max = Math.max(metaHoy, pts[pts.length - 1].v) * 1.08 || 1;
  const x = i => px + (i / (pts.length - 1)) * (W - px - 16), y = v => H - py - (v / max) * (H - py * 2);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  const area = `${d} L${x(pts.length - 1).toFixed(1)} ${H - py} L${x(0).toFixed(1)} ${H - py} Z`;
  const difs = pts.map((p, i) => ({ hora: p.hora, v: p.v - (i ? pts[i - 1].v : 0) }));
  const prom = difs.reduce((s2, d2) => s2 + d2.v, 0) / difs.length;
  const mejor = difs.reduce((m, d2) => (d2.v > m.v ? d2 : m), difs[0]);
  const bajas = difs.filter(d2 => d2.v < prom * 0.6);
  const total = pts[pts.length - 1].v, nf = n => Math.round(n).toLocaleString('es-CO');
  const mover = e => {
    const r = ref.current.getBoundingClientRect(), fx = ((e.clientX - r.left) / r.width) * W;
    setAct(Math.max(0, Math.min(pts.length - 1, Math.round((fx - px) / ((W - px - 16) / (pts.length - 1))))));
  };
  const ticks = [0, .5, 1].map(f => Math.round(max * f / 1000) * 1000);
  return <section className="pa" aria-label="Producción acumulada del turno">
    <header><h2><i className="fa-solid fa-chart-line"></i> Producción acumulada</h2><small>{pts[pts.length - 1].v.toLocaleString('es-CO')} tallos · meta del día {Number(metaHoy).toLocaleString('es-CO')}</small></header>
    <div className="pa-lienzo">
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Línea de producción acumulada por hora" onPointerDown={mover} onPointerMove={e => { if (e.pointerType === 'mouse' || e.buttons) mover(e); }} onPointerLeave={e => { if (e.pointerType === 'mouse') setAct(null); }}>
      {ticks.map(t => <g key={t}><line x1={px} x2={W - 16} y1={y(t)} y2={y(t)} className="pa-g" /><text x={px - 8} y={y(t) + 4} className="pa-t" textAnchor="end">{t / 1000}k</text></g>)}
      {metaHoy > 0 && <g><line x1={px} x2={W - 16} y1={y(metaHoy)} y2={y(metaHoy)} className="pa-meta" /><text x={W - 18} y={y(metaHoy) - 6} className="pa-t" textAnchor="end">Meta del día</text></g>}
      <path d={area} className="pa-area" /><path d={d} className="pa-l" />
      {pts.length > 0 && <circle cx={x(pts.length - 1)} cy={y(pts[pts.length - 1].v)} r="6" className="pa-vivo" aria-hidden="true" />}
      {pts.map((p, i) => <g key={p.hora}><circle cx={x(i)} cy={y(p.v)} r="4.5" className="pa-p" /><text x={x(i)} y={H - 4} className="pa-t" textAnchor="middle">{p.hora}</text></g>)}
      {act !== null && <g><line x1={x(act)} x2={x(act)} y1={py - 6} y2={H - py} className="pa-guia" /><circle cx={x(act)} cy={y(pts[act].v)} r="8" className="pa-sel" /></g>}
    </svg>
    {act !== null && <div className="pa-tip" style={{ left: `${Math.min(86, Math.max(14, (x(act) / W) * 100))}%`, top: `${(y(pts[act].v) / H) * 100}%` }} role="status">
      <b>{pts[act].hora}</b><span>Acumulado {nf(pts[act].v)}</span><span>Esta hora {difs[act].v >= 0 ? '+' : ''}{nf(difs[act].v)}</span>{metaHoy > 0 && <span>{Math.round(pts[act].v / metaHoy * 100)}% de la meta</span>}
    </div>}
    </div>
    <ul className="pa-lectura" aria-label="Lectura del gráfico">
      <li><b>Qué pasa</b>{metaHoy > 0 ? (total >= metaHoy ? ` Meta del día superada por ${nf(total - metaHoy)} tallos.` : ` Faltan ${nf(metaHoy - total)} tallos para la meta del día (${Math.round(total / metaHoy * 100)} % logrado).`) : ` Van ${nf(total)} tallos.`}</li>
      <li><b>Cómo cambió</b> Mejor hora: {mejor.hora} con {nf(mejor.v)} tallos ({prom ? Math.round((mejor.v / prom - 1) * 100) : 0} % sobre el promedio de {nf(prom)} por hora).</li>
      <li className={bajas.length ? 'aten' : ''}><b>Qué requiere atención</b> {bajas.length ? `${bajas.map(b => b.hora).join(', ')} quedó por debajo del 60 % del promedio por hora.` : 'Ninguna hora quedó por debajo del 60 % del promedio por hora.'} <small>Regla: se marca una hora baja si produce menos del 60 % del promedio de las horas cargadas.</small></li>
    </ul></section>;
}
