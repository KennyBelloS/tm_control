import { clasificar, pct } from '../../lib/indirectos/analisisInd';

export const nf = n => (n == null ? '—' : Math.round(n).toLocaleString('es-CO'));
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const fCorta = f => (f ? `${Number(f.slice(8, 10))} ${MESES[Number(f.slice(5, 7)) - 1]}` : '—');
export const corto = n => String(n || '').split(' ').slice(0, 2).join(' ');

/** Etiqueta de clasificación: siempre icono + palabra (el color nunca va solo). */
export function Clase({ c, pocos }) {
  const k = typeof c === 'number' || c === null || c === undefined ? clasificar(c) : c;
  return <span className={`fo-chip ind-k-${k.id}`} title={pocos ? 'Pocas auditorías: la calificación es orientativa' : undefined}><i className={`fa-solid ${k.icono}`}></i> {k.nombre}{pocos ? ' *' : ''}</span>;
}

/** Barra de % con su número adentro. */
export function BarraPct({ v, marca }) {
  const k = clasificar(v);
  return <div className="fo-barra-pct" aria-label={pct(v)}>
    <i className={`ind-b-${k.id}`} style={{ transform: `scaleX(${Math.max(0, Math.min(1, v || 0))})` }}></i>
    {marca != null && <u style={{ left: `${Math.min(100, marca * 100)}%` }} title={`Referencia ${pct(marca)}`}></u>}
    <b>{pct(v, 1)}</b>
  </div>;
}

export function Variacion({ d, invertir = false, sufijo = 'pts' }) {
  if (d == null || Number.isNaN(d)) return <small className="ind-var">sin período anterior</small>;
  const v = Math.round(d * 100);
  const bueno = invertir ? v < 0 : v > 0;
  if (v === 0) return <small className="ind-var">igual que el período anterior</small>;
  return <small className={`ind-var ${bueno ? 'ind-sube' : 'ind-baja'}`}><i className={`fa-solid ${v > 0 ? 'fa-arrow-up' : 'fa-arrow-down'}`}></i> {v > 0 ? '+' : '−'}{Math.abs(v)} {sufijo} frente al período anterior</small>;
}
