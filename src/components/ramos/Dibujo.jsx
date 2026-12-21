import { useMemo } from 'react';
import { oscurecer, aclarar, esClaro } from '../../lib/ramos/colores';
import { pasosArmado } from '../../lib/ramos/distancia';
import { disponer } from '../../lib/ramos/disposicion';
import { activos } from '../../lib/ramos/conteo';

/**
 * El ramo visto desde arriba (rosas en espiral áurea, verdes alrededor). Sin librerías de animación:
 * cada pieza entra con transform/opacity por CSS (.rd-pieza), así respeta las reglas de fluidez de la app.
 */
export function useDisposicion(ramo) {
  return useMemo(() => {
    const renglones = activos(ramo.verdes);
    const pasos = pasosArmado({ ...ramo, verdes: renglones });
    return { pasos, renglones, ...disponer(pasos, renglones) };
  }, [ramo]);
}

const rad = a => (a * Math.PI) / 180;

function Rosa({ x, y, r, color }) {
  const base = color.hex;
  const p1 = oscurecer(base, 0.72), p2 = oscurecer(base, 0.86), luz = aclarar(base, 0.2);
  const sw = Math.max(0.8, r * 0.045);
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r * 1.04} cx={r * 0.07} cy={r * 0.12} fill="rgba(20,30,20,.22)" />
      {[0, 72, 144, 216, 288].map(a => { const cx = Math.cos(rad(a)) * r * 0.5, cy = Math.sin(rad(a)) * r * 0.5;
        return <ellipse key={a} cx={cx} cy={cy} rx={r * 0.53} ry={r * 0.46} transform={`rotate(${a + 90} ${cx} ${cy})`} fill={p2} stroke={p1} strokeWidth={sw} />; })}
      {[36, 108, 180, 252, 324].map(a => { const cx = Math.cos(rad(a)) * r * 0.3, cy = Math.sin(rad(a)) * r * 0.3;
        return <ellipse key={a} cx={cx} cy={cy} rx={r * 0.4} ry={r * 0.34} transform={`rotate(${a + 90} ${cx} ${cy})`} fill={base} stroke={p1} strokeWidth={sw} />; })}
      <circle r={r * 0.27} fill={luz} stroke={p1} strokeWidth={sw} />
      <path d={`M ${-r * 0.12} ${r * 0.02} A ${r * 0.14} ${r * 0.14} 0 1 1 ${r * 0.1} ${r * 0.11}`} fill="none" stroke={p1} strokeWidth={sw} strokeLinecap="round" />
      <ellipse cx={-r * 0.36} cy={-r * 0.46} rx={r * 0.2} ry={r * 0.09} fill="rgba(255,255,255,.4)" transform={`rotate(-35 ${-r * 0.36} ${-r * 0.46})`} />
    </g>
  );
}

function Verde({ x, y, ang, tx, ty, tono, tipoV }) {
  const g = (ang * 180) / Math.PI;
  const oscuro = oscurecer(tono, 0.62);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 0 L ${tx} ${ty}`} stroke={oscuro} strokeWidth="3.2" strokeLinecap="round" opacity=".55" />
      {tipoV === 'follaje' ? (
        <g transform={`rotate(${g})`}>
          {[-30, 0, 30].map(a => (
            <g key={a} transform={`rotate(${a}) translate(-6 0)`}>
              <path d="M0 0 C 8 -10 28 -10 40 0 C 28 10 8 10 0 0 Z" fill={tono} stroke={oscuro} strokeWidth="1" />
              <path d="M2 0 L 36 0" stroke={oscuro} strokeWidth="1" opacity=".55" />
            </g>
          ))}
        </g>
      ) : (
        <g>
          {[0, 72, 144, 216, 288].map(a => <circle key={a} r="7.5" cx={Math.cos(rad(a)) * 8.5} cy={Math.sin(rad(a)) * 8.5} fill={tono} stroke={esClaro(tono) ? '#B8AE90' : oscuro} strokeWidth="1" />)}
          <circle r="4.6" fill={aclarar(tono, 0.5)} stroke={esClaro(tono) ? '#B8AE90' : oscuro} strokeWidth=".8" />
        </g>
      )}
    </g>
  );
}

// verdes abajo, rosas encima: los tallos quedan bajo las flores
const capas = piezas => [...piezas].sort((a, b) => (a.tipo === b.tipo ? a.idx - b.idx : a.tipo === 'verde' ? -1 : 1));

/** Dibujo grande. visibles = cuántos pasos se ven (para el armado paso a paso). resaltar = renglón de verde a destacar. */
export function RamoDibujo({ disp, visibles = Infinity, etiqueta, resaltar = null, entrada = false }) {
  const { piezas, extension } = disp;
  return (
    <svg viewBox={`${-extension} ${-extension} ${extension * 2} ${extension * 2}`} role="img" aria-label={etiqueta} className={`rd-svg ${entrada ? 'rd-entra' : ''} ${resaltar != null ? 'rd-con-foco' : ''}`}>
      <defs>
        <radialGradient id="rd-halo"><stop offset="0%" stopColor="#FFFFFF" stopOpacity=".95" /><stop offset="70%" stopColor="#F1EBDA" stopOpacity=".55" /><stop offset="100%" stopColor="#F1EBDA" stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={extension} fill="url(#rd-halo)" />
      <circle r={disp.anillo + 6} fill="none" stroke="#C9B98F" strokeDasharray="2 6" strokeWidth="1.5" />
      {capas(piezas).map(p => (
        <g key={p.idx} className={`rd-pieza ${p.idx < visibles ? 'on' : ''} ${resaltar != null && p.tipo === 'verde' && p.renglon === resaltar ? 'foco' : ''}`} style={{ '--i': p.idx }}>
          {p.tipo === 'rosa' ? <Rosa {...p} /> : <Verde {...p} />}
        </g>
      ))}
    </svg>
  );
}

/** Dibujo chico para las tarjetas (sin animación). */
export function RamoMini({ ramo }) {
  const disp = useDisposicion(ramo);
  const { piezas, extension } = disp;
  return (
    <svg viewBox={`${-extension} ${-extension} ${extension * 2} ${extension * 2}`} aria-hidden="true" className="rd-mini">
      {capas(piezas).map(p => (p.tipo === 'rosa' ? <Rosa key={p.idx} {...p} /> : <Verde key={p.idx} {...p} />))}
    </svg>
  );
}
