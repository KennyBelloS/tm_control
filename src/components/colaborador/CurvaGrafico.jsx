import { useMemo, useRef, useState } from 'react';
import { valorCurva } from '../../lib/curvaAprendizaje';

const W = 780, H = 350, ML = 52, MR = 20, MT = 22, MB = 58;
const nf = n => Math.round(n).toLocaleString('es-CO');
const suave = p => p.map(([x, y], i) => { if (!i) return `M${x},${y}`; const [px, py] = p[i - 1], cx = (px + x) / 2; return `C${cx},${py} ${cx},${y} ${x},${y}`; }).join(' ');

/**
 * Curva de aprendizaje: puntos reales, promedio móvil, curva ajustada con su proyección y la meta. Se explora con el cursor, el dedo o el teclado (← →).
 * Nada se dibuja que no venga de los datos: sin ajuste (pocos puntos) solo se ven los puntos y su promedio.
 */
export default function CurvaGrafico({ pts, movil, meta, ajuste, proyectar = 0, unidad = 'tallos/h', clave, extras = [], esperado = 0, minimos = [] }) {
  const [sel, setSel] = useState(null);
  const caja = useRef(null);
  const n = pts.length, total = n + proyectar;
  const g = useMemo(() => {
    const ys = pts.map(p => p.y), cur = ajuste ? Array.from({ length: total }, (_, i) => valorCurva(ajuste, i + 1)) : [];
    const max = Math.max(1, ...ys, meta || 0, esperado || 0, ...minimos.map(m => m?.min || 0), ...extras.flatMap(e => e.valores.filter(v => v != null)), ...(ajuste ? cur.slice(0, total) : [])) * 1.1;
    const x = i => ML + (total <= 1 ? (W - ML - MR) / 2 : (i * (W - ML - MR)) / (total - 1));
    const y = v => MT + (H - MT - MB) * (1 - v / max);
    return { max, x, y, cur };
  }, [pts, meta, esperado, ajuste, total, extras, minimos]);
  if (!n) return null;
  const real = pts.map((p, i) => [g.x(i), g.y(p.y)]), mv = movil.map((v, i) => [g.x(i), g.y(v)]);
  const ajReal = ajuste ? g.cur.slice(0, n).map((v, i) => [g.x(i), g.y(v)]) : [], ajProy = ajuste && proyectar ? g.cur.slice(n - 1, total).map((v, i) => [g.x(n - 1 + i), g.y(v)]) : [];
  const area = `${suave(mv)} L${g.x(n - 1)},${g.y(0)} L${g.x(0)},${g.y(0)} Z`;
  const saltos = Math.max(1, Math.ceil(n / 9));
  // Modo seguimiento (hay tabla de Configuración): solo lo esencial — el rendimiento real de cada día unido con línea, su mínimo del día y la meta
  const seg = minimos.some(m => m?.min > 0);
  const recta = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  // Mínimo de la tabla de Configuración: escalones (un tramo por día de experiencia) y, debajo, la zona que no alcanza el mínimo
  const medio = n > 1 ? (g.x(1) - g.x(0)) / 2 : 30;
  const tramos = []; minimos.forEach((m, i) => { if (m?.min > 0) { const prev = tramos[tramos.length - 1]; const seg = [g.x(i) - medio, g.x(i) + medio, g.y(m.min)]; if (prev && prev.fin === i - 1) { prev.segs.push(seg); prev.fin = i; } else tramos.push({ ini: i, fin: i, segs: [seg] }); } });
  const escalon = segs => segs.map(([a, b, y], k) => `${k ? 'L' : 'M'}${Math.max(ML, a)},${y} L${Math.min(W - MR, b)},${y}`).join(' ');
  const zona = segs => `${escalon(segs)} L${Math.min(W - MR, segs[segs.length - 1][1])},${g.y(0)} L${Math.max(ML, segs[0][0])},${g.y(0)} Z`;
  const estadoPunto = i => { const m = minimos[i]; return m?.min > 0 ? (pts[i].y >= m.min ? ' cumple' : ' falla') : ''; };
  const trozos = valores => { const out = []; let t = []; valores.forEach((v, i) => { if (v == null) { if (t.length) out.push(t); t = []; } else t.push([g.x(i), g.y(v)]); }); if (t.length) out.push(t); return out; };
  const elegirDesde = e => {
    const r = caja.current.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
    let mejor = 0; for (let i = 1; i < n; i++) if (Math.abs(g.x(i) - px) < Math.abs(g.x(mejor) - px)) mejor = i;
    setSel(mejor);
  };
  const tecla = e => { if (e.key === 'ArrowRight') { e.preventDefault(); setSel(s => Math.min(n - 1, (s ?? -1) + 1)); } else if (e.key === 'ArrowLeft') { e.preventDefault(); setSel(s => Math.max(0, (s ?? n) - 1)); } else if (e.key === 'Escape') setSel(null); };
  const p = sel !== null ? pts[sel] : null, previo = sel > 0 ? pts[sel - 1] : null;
  const cambio = p && previo && previo.y > 0 ? (p.y / previo.y - 1) * 100 : null;
  const izquierda = p ? (g.x(sel) / W) * 100 : 0;
  return (
    <div className="cv-caja" ref={caja} onPointerMove={elegirDesde} onPointerDown={elegirDesde} onPointerLeave={e => { if (e.pointerType === 'mouse') setSel(null); }}>
      <svg key={clave} className="cv-svg" viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} onKeyDown={tecla} onBlur={() => setSel(null)}
        aria-label={`Curva de rendimiento: ${n} puntos, de ${nf(pts[0].y)} a ${nf(pts[n - 1].y)} ${unidad}${meta ? `, meta ${nf(meta)}` : ''}${esperado ? `, esperado ${nf(esperado)}` : ''}. Usa las flechas para recorrerla.`}>
        <defs>
          <linearGradient id="cv-rel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2F9E4F" stopOpacity=".34" /><stop offset="1" stopColor="#2F9E4F" stopOpacity="0" /></linearGradient>
        </defs>
        {[0, .25, .5, .75, 1].map(f => <g key={f}><line className="cv-rej" x1={ML} x2={W - MR} y1={g.y(g.max * f)} y2={g.y(g.max * f)} /><text className="cv-eje" x={ML - 8} y={g.y(g.max * f) + 4} textAnchor="end">{nf(g.max * f)}</text></g>)}
        {meta > 0 && <g><line className="cv-meta" x1={ML} x2={W - MR} y1={g.y(meta)} y2={g.y(meta)} /><text className="cv-meta-t" x={seg ? ML + 6 : W - MR} y={g.y(meta) + (seg ? 15 : -6)} textAnchor={seg ? 'start' : 'end'}>Meta {nf(meta)}</text></g>}
        {esperado > 0 && <g><line className="cv-esp" x1={ML} x2={W - MR} y1={g.y(esperado)} y2={g.y(esperado)} /><text className="cv-esp-t" x={ML + 6} y={g.y(esperado) - 6}>Esperado {nf(esperado)}</text></g>}
        {tramos.map((t, k) => <path key={`z${k}`} className="cv-min-zona" d={zona(t.segs)} />)}
        {!seg && <path className="cv-area" d={area} fill="url(#cv-rel)" />}
        {tramos.map((t, k) => <path key={`m${k}`} className="cv-min" d={escalon(t.segs)} />)}
        {!seg && tramos.map((t, k) => { const [a, , y] = t.segs[0]; return <text key={`mt${k}`} className="cv-min-t" x={Math.max(ML + 4, a + 4)} y={y - 7}>Mínimo de la tabla</text>; })}
        {seg && minimos.map((m, i) => m?.min > 0 ? <text key={`mv${i}`} className="cv-min-v" x={g.x(i)} y={g.y(m.min) - 7} textAnchor="middle">{nf(m.min)}</text> : null)}
        {ajProy.length > 1 && <path className="cv-proy" d={suave(ajProy)} pathLength="1" />}
        {ajReal.length > 1 && <path className="cv-ajuste" d={suave(ajReal)} pathLength="1" />}
        {extras.map((e, k) => trozos(e.valores).map((t, j) => t.length > 1 ? <path key={`${k}-${j}`} className={`cv-extra ${e.cls || `e${k + 1}`}`} d={suave(t)} /> : <circle key={`${k}-${j}`} className={`cv-extra-p ${e.cls || `e${k + 1}`}`} cx={t[0][0]} cy={t[0][1]} r="3" />))}
        {seg ? <path className="cv-linea cv-real" d={recta(real)} pathLength="1" /> : <path className="cv-linea" d={suave(mv)} pathLength="1" />}
        {real.map(([x, y], i) => <circle key={i} className={`cv-punto${pts[i].manual ? ' manual' : ''}${estadoPunto(i)}${sel === i ? ' on' : ''}`} cx={x} cy={y} r={sel === i ? 7 : 4.5} style={{ animationDelay: `${0.5 + (i / Math.max(n, 1)) * 0.9}s` }} />)}
        {seg && n <= 14 && real.map(([x, y], i) => <text key={`rv${i}`} className={`cv-real-v${estadoPunto(i)}`} x={x} y={y - 11} textAnchor="middle">{nf(pts[i].y)}</text>)}
        <circle className="cv-vivo" cx={real[n - 1][0]} cy={real[n - 1][1]} r="6" />
        {sel !== null && <line className="cv-guia" x1={g.x(sel)} x2={g.x(sel)} y1={MT} y2={H - MB} />}
        {seg
          ? pts.map((q, i) => { const m = minimos[i]; if (!m?.dia || !(i % saltos === 0 || i === n - 1)) return null; return <g key={`e${i}`}><text className={`cv-dia-g${m.min > 0 ? ' en-tabla' : ''}`} x={g.x(i)} y={H - MB + 20} textAnchor="middle">Día {m.dia}</text><text className="cv-eje cv-fecha" x={g.x(i)} y={H - MB + 36} textAnchor="middle">{q.etiqueta}</text></g>; })
          : <>
            {pts.map((q, i) => (i % saltos === 0 || i === n - 1) ? <text key={i} className="cv-eje" x={g.x(i)} y={H - MB + 20} textAnchor="middle">{q.etiqueta}</text> : null)}
            {minimos.some(m => m?.dia) && pts.map((q, i) => { const m = minimos[i]; if (!m?.dia || !(m.min > 0 || i % saltos === 0)) return null; return <text key={`d${i}`} className={`cv-dia${m.min > 0 ? ' en-tabla' : ''}`} x={g.x(i)} y={H - MB + 38} textAnchor="middle">Día {m.dia}</text>; })}
          </>}
      </svg>
      {p && (
        <div className="cv-tip" style={{ left: `${Math.min(82, Math.max(18, izquierda))}%` }} role="status">
          <b>{p.etiqueta}{p.manual ? ' · manual' : ''}</b>
          <span className="cv-tip-v">{nf(p.y)} <small>{unidad}</small></span>
          {p.tallos > 0 && <span>{nf(p.tallos)} tallos{p.horas > 0 ? ` en ${p.horas.toFixed(1)} h` : ''}</span>}
          {minimos[sel]?.dia && <span>Día {minimos[sel].dia} de experiencia</span>}
          {minimos[sel]?.min > 0 && <span className={p.y >= minimos[sel].min ? 'sube' : 'baja'}>Mínimo de la tabla: <b>{nf(minimos[sel].min)}</b> ({minimos[sel].pct} %) · {p.y >= minimos[sel].min ? 'cumple ✔' : `le faltan ${nf(minimos[sel].min - p.y)}`}</span>}
          {meta > 0 && <span>{Math.round((p.y / meta) * 100)} % de la meta</span>}
          {extras.map((e, k) => e.valores[sel] != null && <span key={k} className={`cv-tip-extra ${e.cls || `e${k + 1}`}`}>{e.nombre}: <b>{nf(e.valores[sel])}</b></span>)}
          {cambio !== null && <span className={cambio >= 0 ? 'sube' : 'baja'}>{cambio >= 0 ? '▲' : '▼'} {Math.abs(cambio).toFixed(1)} % vs. el punto anterior</span>}
        </div>
      )}
    </div>
  );
}
