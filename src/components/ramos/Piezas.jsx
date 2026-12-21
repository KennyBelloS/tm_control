import { useEffect, useRef, useState } from 'react';
import { colorRosa } from '../../lib/ramos/colores';
import { tonoVerde } from '../../lib/ramos/disposicion';
import { activos } from '../../lib/ramos/conteo';

/** Cifra que sube hasta su valor (≤ 30 cuadros por segundo y se detiene sola). */
export function Numero({ valor, className = '' }) {
  const [v, setV] = useState(valor);
  const desde = useRef(valor);
  useEffect(() => {
    const quieto = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const a = desde.current, b = valor;
    if (quieto || a === b) { setV(b); desde.current = b; return undefined; }
    let raf, ult = 0; const t0 = performance.now(), dur = 520;
    const paso = t => {
      if (t - ult >= 33) { ult = t; const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); setV(Math.round(a + (b - a) * e)); if (k >= 1) { desde.current = b; return; } }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => { cancelAnimationFrame(raf); desde.current = b; };
  }, [valor]);
  return <span className={className} aria-live="polite">{v}</span>;
}

/** El código del ramo como en la libreta: resaltado con marcador (dorado de la app). */
export function Marca({ children, tam = '' }) {
  return <span className={`rm-marca ${tam ? `rm-marca-${tam}` : ''}`}><span>{children}</span></span>;
}

export function Muestra({ codigo, grande }) {
  const c = colorRosa(codigo);
  return <span className={`rm-muestra ${grande ? 'g' : ''}`} style={{ background: c.hex, borderColor: c.borde }} title={c.nombre} aria-hidden="true" />;
}

/** Barra apilada con la mezcla de colores de rosas de la receta. */
export function MezclaRosas({ ramo }) {
  const rs = activos(ramo.rosas).filter(r => r.cantidad > 0);
  const tot = rs.reduce((a, r) => a + r.cantidad, 0);
  if (!tot) return null;
  return (
    <div className="rm-mezcla" role="img" aria-label={`Mezcla de rosas: ${rs.map(r => `${r.cantidad} ${colorRosa(r.color).nombre}`).join(', ')}`}>
      {rs.map(r => { const c = colorRosa(r.color); return <i key={r.id} style={{ flexGrow: r.cantidad, background: c.hex, boxShadow: `inset 0 0 0 1px ${c.borde}` }} title={`${r.cantidad} ${c.nombre}`} />; })}
    </div>
  );
}

/**
 * Regla de armado: las rosas en fila (1, 2, 3…) y, entre ellas, cada verde donde lo pone la distancia de la libreta.
 * Lo que no trae posición numérica va al final («encima», «esparcido»). Tocar una pieza lleva el dibujo a ese paso.
 */
export function ReglaArmado({ disp, paso, onPaso, foco, onFoco }) {
  const { pasos, renglones } = disp;
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current?.querySelector('.rg-p.actual');
    if (el && ref.current) { const c = ref.current; const x = el.offsetLeft - c.clientWidth / 2 + el.clientWidth / 2; c.scrollTo({ left: Math.max(0, x), behavior: 'smooth' }); }
  }, [paso]);
  if (!pasos.length) return <p className="rm-vacio-linea">Esta receta no tiene nada anotado todavía.</p>;
  const finales = pasos.map((p, i) => ({ p, i })).filter(({ p }) => p.tipo === 'verde' && !p.ancla);
  const conAncla = pasos.map((p, i) => ({ p, i })).filter(({ p }) => !(p.tipo === 'verde' && !p.ancla));
  const pieza = ({ p, i }) => {
    const hecho = i < paso, actual = i === paso - 1;
    if (p.tipo === 'rosa') {
      const c = colorRosa(p.color);
      return (
        <button type="button" key={i} className={`rg-p rg-rosa ${hecho ? 'hecho' : ''} ${actual ? 'actual' : ''}`} onClick={() => onPaso(i + 1)} aria-label={`Rosa ${p.n} de ${p.de}, ${c.nombre}`}>
          <i style={{ background: c.hex, borderColor: c.borde }} /><small>{p.n}</small>
        </button>
      );
    }
    const v = renglones[p.renglon];
    const tono = tonoVerde(v, p.renglon);
    return (
      <button type="button" key={i} className={`rg-p rg-verde ${v.tipo === 'follaje' ? 'follaje' : 'flor'} ${hecho ? 'hecho' : ''} ${actual ? 'actual' : ''} ${foco === p.renglon ? 'foco' : ''}`}
        onClick={() => onPaso(i + 1)} onMouseEnter={() => onFoco?.(p.renglon)} onMouseLeave={() => onFoco?.(null)} aria-label={`${v.nombre}${p.ancla ? `, después de la rosa ${p.ancla}` : ''}`}>
        <i style={{ '--t': tono }} /><small>{v.sigla || v.nombre.slice(0, 3)}</small>
      </button>
    );
  };
  return (
    <div className="rg">
      <div className="rg-fila" ref={ref}>
        <span className="rg-eje" aria-hidden="true" />
        {conAncla.map(pieza)}
        {finales.length > 0 && <span className="rg-sep"><b>Al final</b><small>{finales.length} {finales.length === 1 ? 'tallo' : 'tallos'} · encima o esparcido</small></span>}
        {finales.map(pieza)}
      </div>
    </div>
  );
}
