/** Inclinación 3D suave (máx. ±5°) en las tarjetas destacadas, solo con puntero fino y sin «reducir movimiento». En táctil no hace nada. */
const SEL = '#sec-turno + .cards .card:nth-child(2), .performance-summary, .hero-banner, .saludo-dia';
export function activarInclinacion() {
  const fino = window.matchMedia('(hover:hover) and (pointer:fine)'), quieto = window.matchMedia('(prefers-reduced-motion:reduce)');
  if (!fino.matches || quieto.matches) return () => {};
  let actual = null;
  const mover = e => {
    const el = e.target.closest?.(SEL);
    if (actual && actual !== el) { actual.style.transform = ''; actual = null; }
    if (!el) return;
    actual = el; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    el.style.transform = `perspective(1100px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateZ(0)`;
    el.style.transition = 'transform .12s ease-out';
  };
  const fuera = () => { if (actual) { actual.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)'; actual.style.transform = ''; actual = null; } };
  document.addEventListener('pointermove', mover, { passive: true }); document.addEventListener('pointerleave', fuera);
  return () => { document.removeEventListener('pointermove', mover); document.removeEventListener('pointerleave', fuera); };
}
