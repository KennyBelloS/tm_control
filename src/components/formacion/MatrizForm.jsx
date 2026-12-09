import { useMemo, useState } from 'react';
import { ritmoEsperado, SEMAFORO } from '../../lib/formacion';
import { useAncho } from './CohorteForm';

const M = { t: 26, r: 18, b: 44, l: 54 };
const CUAD = [
  { k: 'lista', x: 1, y: 1, t: 'Adelantadas', d: 'Producen y suben: se pueden aprobar antes', i: 'fa-user-check' },
  { k: 'frena', x: 1, y: 0, t: 'Van bien, pero se frenan', d: 'Vigilar que no se estanquen', i: 'fa-magnifying-glass' },
  { k: 'aprende', x: 0, y: 1, t: 'Atrasadas, pero aprenden rápido', d: 'Darles tiempo: van a llegar', i: 'fa-arrow-trend-up' },
  { k: 'riesgo', x: 0, y: 0, t: 'Ni llegan ni suben', d: 'Reforzar con la formadora o decidir', i: 'fa-circle-exclamation' },
];

/**
 * MATRIZ DE DECISIÓN: cada punto es una persona.
 * → derecha: produce más de lo esperado para su día (último día con mínimo). ↑ arriba: sube más rápido de lo que pide la curva (tendencia vs ritmo esperado).
 * Los cuatro cuadrantes dicen qué hacer con cada una.
 */
export default function MatrizForm({ lista, curva, abrir }) {
  const [caja, W] = useAncho(620);
  const H = W < 520 ? 330 : 380;
  const [sobre, setSobre] = useState(null);
  const puntos = useMemo(() => lista.filter(a => a.f.estado === 'formacion' && a.ultimoMeta && a.trabajados >= 2 && a.pendiente != null).map(a => {
    const ritmo = ritmoEsperado(curva, a.f.proceso, a.n) || 1;
    return { a, x: a.ultimoMeta.pct, y: Math.round(a.pendiente / ritmo * 100) };
  }), [lista, curva]);
  const fuera = lista.filter(a => a.f.estado === 'formacion').length - puntos.length;
  const xMax = Math.max(200, ...puntos.map(p => p.x)) , yMin = Math.min(-50, ...puntos.map(p => p.y)), yMax = Math.max(250, ...puntos.map(p => p.y));
  const X = v => M.l + Math.min(v, xMax) / xMax * (W - M.l - M.r);
  const Y = v => M.t + (yMax - Math.max(yMin, Math.min(v, yMax))) / (yMax - yMin) * (H - M.t - M.b);
  const cuadDe = p => CUAD.find(c => c.x === (p.x >= 100 ? 1 : 0) && c.y === (p.y >= 100 ? 1 : 0));
  const conteo = Object.fromEntries(CUAD.map(c => [c.k, puntos.filter(p => cuadDe(p).k === c.k)]));
  // etiquetas: si dos puntos quedan cerca, el nombre del segundo va debajo para que no se monten
  const abajo = useMemo(() => { const set = new Set(), vistos = []; [...puntos].sort((p, q) => p.x - q.x).forEach(p => { const px = X(p.x), py = Y(p.y); if (vistos.some(v => Math.abs(v[0] - px) < 70 && Math.abs(v[1] - py) < 22)) set.add(p.a.f.id); else vistos.push([px, py]); }); return set; }, [puntos, W, H]);   // eslint-disable-line react-hooks/exhaustive-deps
  const s = sobre != null ? puntos.find(p => p.a.f.id === sobre) : null;

  return (
    <section className="fo-bloque fo-matriz" aria-label="Matriz de decisión">
      <header className="fo-cab"><h3><i className="fa-solid fa-bullseye"></i> Matriz de decisión</h3>
        <p>Cada punto es una persona. <b>Hacia la derecha</b>: produce más de lo esperado para su día. <b>Hacia arriba</b>: está subiendo más rápido de lo que pide la curva. El cuadrante dice qué hacer.</p></header>
      {!puntos.length ? <p className="fo-nada">Hace falta al menos 2 días trabajados con mínimo (desde el día 3) para ubicar a alguien aquí.</p> : <>
        <div className="fo-matriz-graf" ref={caja}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Matriz de ${puntos.length} personas`}>
            <rect x={X(100)} y={M.t} width={X(xMax) - X(100)} height={Y(100) - M.t} className="fo-q fo-q-lista" />
            <rect x={X(100)} y={Y(100)} width={X(xMax) - X(100)} height={Y(yMin) - Y(100)} className="fo-q fo-q-frena" />
            <rect x={M.l} y={M.t} width={X(100) - M.l} height={Y(100) - M.t} className="fo-q fo-q-aprende" />
            <rect x={M.l} y={Y(100)} width={X(100) - M.l} height={Y(yMin) - Y(100)} className="fo-q fo-q-riesgo" />
            <line x1={X(100)} x2={X(100)} y1={M.t} y2={H - M.b} className="fo-q-linea" />
            <line x1={M.l} x2={W - M.r} y1={Y(100)} y2={Y(100)} className="fo-q-linea" />
            <text x={X(100) + 6} y={M.t + 14} className="fo-q-tit">Adelantadas</text>
            <text x={W - M.r - 6} y={H - M.b - 8} className="fo-q-tit" textAnchor="end">Se frenan</text>
            <text x={M.l + 6} y={M.t + 14} className="fo-q-tit">Aprenden rápido</text>
            <text x={M.l + 6} y={H - M.b - 8} className="fo-q-tit fo-q-tit-r">Riesgo</text>
            {[0, 50, 100, 150, 200].filter(v => v <= xMax).map(v => <text key={v} x={X(v)} y={H - M.b + 18} textAnchor="middle" className="fo-g-eje">{v}%</text>)}
            <text x={(M.l + W - M.r) / 2} y={H - 6} textAnchor="middle" className="fo-g-eje fo-g-eje-t">% de lo esperado para su día →</text>
            <text transform={`translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle" className="fo-g-eje fo-g-eje-t">ritmo de aprendizaje →</text>
            {puntos.map(p => <g key={p.a.f.id} className={`fo-mp fo-mp-${p.a.semaforo}${sobre === p.a.f.id ? ' sel' : ''}`} transform={`translate(${X(p.x)} ${Y(p.y)})`}
              onMouseEnter={() => setSobre(p.a.f.id)} onMouseLeave={() => setSobre(null)} onClick={() => abrir(p.a.f.id)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && abrir(p.a.f.id)}>
              <circle r="16" className="fo-mp-area" /><circle r="8" /><text y={abajo.has(p.a.f.id) ? 24 : -13} textAnchor="middle">{p.a.persona.nombre.split(/\s+/)[0]}</text>
            </g>)}
          </svg>
          {s && <div className="fo-tip fo-tip-m" style={{ left: `${Math.min(80, Math.max(12, X(s.x) / W * 100))}%`, top: `${Math.max(2, Y(s.y) / H * 100 - 30)}%` }}>
            <b>{s.a.persona.nombre}</b><span>{s.x} % de lo esperado (día {s.a.ultimoMeta.n})</span><span>Sube {s.a.pendiente} t/h por día · {s.y} % del ritmo esperado</span><span className="fo-tip-sel">{cuadDe(s).t}</span></div>}
        </div>
        <ul className="fo-cuadrantes">{CUAD.map(c => <li key={c.k} className={`fo-cq-${c.k}`}><i className={`fa-solid ${c.i}`}></i><div><b>{c.t} · {conteo[c.k].length}</b><small>{c.d}</small>
          {conteo[c.k].length > 0 && <span>{conteo[c.k].map(p => <button key={p.a.f.id} onClick={() => abrir(p.a.f.id)}>{p.a.persona.nombre.split(/\s+/).slice(0, 2).join(' ')}</button>)}</span>}</div></li>)}</ul>
        {fuera > 0 && <p className="fo-nota-graf">{fuera} {fuera === 1 ? 'persona aún no aparece' : 'personas aún no aparecen'}: necesitan 2 días trabajados desde el día 3 ({SEMAFORO.sin_datos.t.toLowerCase()} o en adaptación).</p>}
      </>}
    </section>
  );
}
