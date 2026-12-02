/* Profundidad y tablas en el celular. Todo opcional y reversible: no toca datos.
   1) Inclinación suave (máx. ±4°) de las tarjetas de indicadores, solo con ratón y sin «reducir movimiento».
   2) Etiqueta cada celda de las tablas marcadas «tabla-tarjetas» con el nombre de su columna, para mostrarlas como tarjetas en pantallas pequeñas sin perder columnas. */
export function activarProfundidad() {
  if (typeof window === 'undefined' || typeof matchMedia !== 'function') return;
  const fino = matchMedia('(hover: hover) and (pointer: fine)'), red = matchMedia('(prefers-reduced-motion: reduce)');
  let activa = null;
  const soltar = () => { if (activa) { activa.classList.remove('inclina'); activa.style.removeProperty('--rx'); activa.style.removeProperty('--ry'); activa = null; } };
  document.addEventListener('pointermove', e => {
    if (!fino.matches || red.matches || e.pointerType !== 'mouse') return;
    const c = e.target.closest ? e.target.closest('.cards .card') : null;
    if (activa && activa !== c) soltar();
    if (!c) return;
    activa = c;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    c.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg'); c.classList.add('inclina');
  }, { passive: true });
  document.addEventListener('pointerleave', soltar, true);

  let pendiente = false;
  const etiquetar = () => {
    pendiente = false;
    document.querySelectorAll('table.tabla-tarjetas').forEach(t => {
      const hs = [...t.querySelectorAll('thead th')].map(h => h.textContent.trim());
      t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => {
        if (td.tagName === 'TD' && td.colSpan <= 1 && hs[i] && td.getAttribute('data-label') !== hs[i]) td.setAttribute('data-label', hs[i]);
      }));
    });
  };
  new MutationObserver(() => { if (!pendiente) { pendiente = true; requestAnimationFrame(etiquetar); } }).observe(document.body, { childList: true, subtree: true });
}
