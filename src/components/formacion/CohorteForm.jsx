import { useEffect, useMemo, useState } from 'react';
import { esperadoDia } from '../../lib/formacion';

const M = { t: 18, r: 18, b: 38, l: 52 };
/** Ancho real de la caja: el dibujo se arma a ese ancho para que las letras no se encojan en el celular. */
export function useAncho(inicial = 920) {
  const [el, setEl] = useState(null), [w, setW] = useState(inicial);          // ref por función: funciona aunque la caja aparezca después
  useEffect(() => { if (!el || typeof ResizeObserver === 'undefined') return undefined; const ro = new ResizeObserver(([e]) => setW(Math.max(300, Math.round(e.contentRect.width)))); ro.observe(el); return () => ro.disconnect(); }, [el]);
  return [setEl, w];
}
const mediana = xs => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/**
 * La curva del grupo alineada por DÍA DE FORMACIÓN (no por fecha): así se compara a quien empezó ayer con quien empezó hace dos semanas.
 * Cada persona es una línea fina; la gruesa verde es la mediana del grupo; la dorada punteada es lo esperado de la Curva de aprendizaje.
 */
export default function CohorteForm({ lista, maxDias, curva, abrir }) {
  const [caja, W] = useAncho(920);
  const H = W < 560 ? 260 : 330;
  const [hover, setHover] = useState(null);           // índice de día (0..maxDias-1)
  const [resalta, setResalta] = useState(null);       // id de formación
  const proceso = useMemo(() => { const b = lista.filter(a => a.f.proceso === 'boncheo').length; return b >= lista.length - b ? 'boncheo' : 'clasificacion'; }, [lista]);
  const series = useMemo(() => lista.map(a => ({ id: a.f.id, nombre: a.persona.nombre, pts: a.dias.filter(d => d.rend != null).map(d => ({ n: d.n, y: d.rend, pct: d.pct })) })).filter(s => s.pts.length), [lista]);
  const dias = Array.from({ length: maxDias }, (_, i) => i + 1);
  const esperado = dias.map(n => esperadoDia(curva, proceso, n));
  const porDia = dias.map(n => series.map(s => s.pts.find(p => p.n === n)?.y).filter(v => v != null));
  const med = porDia.map(v => (v.length >= 2 ? Math.round(mediana(v)) : v.length === 1 ? v[0] : null));
  const yMax = Math.max(100, ...series.flatMap(s => s.pts.map(p => p.y)), ...esperado.filter(Boolean)) * 1.08;
  const x = n => M.l + (n - 1) / Math.max(1, maxDias - 1) * (W - M.l - M.r);
  const y = v => H - M.b - v / yMax * (H - M.t - M.b);
  const paso = yMax > 600 ? 200 : yMax > 300 ? 100 : 50;
  const ticks = []; for (let v = 0; v <= yMax; v += paso) ticks.push(v);
  const linea = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.n).toFixed(1)},${y(p.y).toFixed(1)}`).join('');
  const espPts = dias.map((n, i) => ({ n, y: esperado[i] })).filter(p => p.y != null);
  const medPts = dias.map((n, i) => ({ n, y: med[i] })).filter(p => p.y != null);
  const solo = series.length === 1 ? series[0] : null;
  const destacada = resalta != null ? series.find(s => s.id === resalta) : solo;

  if (!series.length) return <section className="fo-bloque"><header className="fo-cab"><h3><i className="fa-solid fa-chart-line"></i> Curva del grupo por día de formación</h3></header><p className="fo-nada">Todavía no hay días con producción registrada para estas personas.</p></section>;
  const mover = e => { const r = e.currentTarget.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * W; const n = Math.round((px - M.l) / ((W - M.l - M.r) / Math.max(1, maxDias - 1))); setHover(Math.max(0, Math.min(maxDias - 1, n))); };
  const h = hover != null ? { n: hover + 1, esp: esperado[hover], med: med[hover], v: porDia[hover] } : null;

  return (
    <section className="fo-bloque" aria-label="Curva del grupo">
      <header className="fo-cab"><h3><i className="fa-solid fa-chart-line"></i> Curva del grupo por día de formación</h3>
        <p>Todas alineadas desde su día 1. Si la línea verde (mediana) va bajo la dorada (lo esperado), el grupo va atrasado; las líneas que quedan muy abajo son las personas a revisar.</p></header>
      <div className="fo-leyenda"><span><i className="fo-l-med"></i>Mediana del grupo</span><span><i className="fo-l-esp"></i>Esperado ({proceso === 'boncheo' ? 'Boncheo' : 'Clasificación'})</span><span><i className="fo-l-per"></i>Cada persona ({series.length})</span></div>
      <div className="fo-cohorte" ref={caja} onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Curva de ${series.length} personas por día de formación`}
          onPointerDown={e => mover(e)} onPointerMove={e => mover(e)}>
          {ticks.map(v => <g key={v}><line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} className="fo-g-grid" /><text x={M.l - 8} y={y(v) + 4} className="fo-g-eje" textAnchor="end">{v}</text></g>)}
          {dias.map(n => (W >= 560 || n % 2 === 1 || n === maxDias) && <text key={n} x={x(n)} y={H - M.b + 20} className="fo-g-eje" textAnchor="middle">D{n}</text>)}
          <text x={M.l - 40} y={M.t + 2} className="fo-g-eje">t/h</text>
          {series.map(s => <path key={s.id} d={linea(s.pts)} className={`fo-g-per${destacada?.id === s.id ? ' fo-g-sel' : ''}`} onMouseEnter={() => setResalta(s.id)} onMouseLeave={() => setResalta(null)} onClick={() => abrir(s.id)}><title>{s.nombre}</title></path>)}
          {espPts.length > 1 && <path d={linea(espPts)} className="fo-g-esp" />}
          {medPts.length > 1 && !solo && <path d={linea(medPts)} className="fo-g-med" />}
          {destacada && destacada.pts.map(p => <g key={p.n}><circle cx={x(p.n)} cy={y(p.y)} r="5" className="fo-g-punto" /><text x={x(p.n)} y={y(p.y) - 10} textAnchor="middle" className="fo-g-val">{p.y}</text></g>)}
          {h && <line x1={x(h.n)} x2={x(h.n)} y1={M.t} y2={H - M.b} className="fo-g-cruz" />}
        </svg>
        {h && <div className="fo-tip" style={{ left: `${Math.min(78, Math.max(4, (x(h.n) / W) * 100))}%` }}>
          <b>Día {h.n}</b>
          <span>Esperado: {h.esp ? `${h.esp} t/h` : 'adaptación'}</span>
          <span>Mediana: {h.med != null ? `${h.med} t/h` : '—'}{h.med != null && h.esp ? ` (${Math.round(h.med / h.esp * 100)} %)` : ''}</span>
          <span>{h.v.length ? `De ${Math.min(...h.v)} a ${Math.max(...h.v)} t/h · ${h.v.length} ${h.v.length === 1 ? 'persona' : 'personas'}` : 'Sin registros'}</span>
          {destacada && <span className="fo-tip-sel">{destacada.nombre}: {destacada.pts.find(p => p.n === h.n)?.y ?? '—'} t/h</span>}
        </div>}
      </div>
      <details className="fo-tabla-alt"><summary>Ver como tabla</summary>
        <div className="fo-comp-caja"><table className="fo-comp"><thead><tr><th>Día</th>{dias.map(n => <th key={n}>D{n}</th>)}</tr></thead>
          <tbody><tr><th scope="row">Esperado</th>{esperado.map((v, i) => <td key={i} className="fo-num">{v ?? '—'}</td>)}</tr>
            <tr><th scope="row">Mediana</th>{med.map((v, i) => <td key={i} className="fo-num">{v ?? '—'}</td>)}</tr>
            <tr><th scope="row">Personas</th>{porDia.map((v, i) => <td key={i} className="fo-num">{v.length}</td>)}</tr></tbody></table></div>
      </details>
    </section>
  );
}
