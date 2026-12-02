/**
 * Tablas → tarjetas en el celular, SIN perder columnas: a cada celda se le pone su encabezado (data-label)
 * y el CSS (experiencia.css, solo ≤640 px) la muestra como «etiqueta · valor».
 * No toca las tablas de horas ni las de exportación, ni las que tienen celdas combinadas o muchas columnas.
 */
const EXCLUIR = '.cls-tabla, .tablero-export-tabla, .ay-tabla, [data-sin-tarjetas]';
const MAX_COLUMNAS = 7;

function procesar(t) {
  if (t.matches(EXCLUIR) || t.closest(EXCLUIR)) return quitar(t);
  const ths = t.querySelectorAll('thead tr:last-child th');
  const filas = t.querySelectorAll('tbody tr');
  if (!ths.length || !filas.length || ths.length > MAX_COLUMNAS) return quitar(t);
  if (t.querySelector('thead tr:nth-child(2)') || t.querySelector('[colspan], [rowspan]')) return quitar(t);
  const etiquetas = Array.from(ths, th => (th.textContent || '').trim());
  filas.forEach(tr => Array.from(tr.children).forEach((td, i) => { const e = etiquetas[i] || ''; if (td.dataset.label !== e) td.dataset.label = e; }));
  t.classList.add('tabla-tarjetas');
}
function quitar(t) { t.classList.remove('tabla-tarjetas'); }

export function activarTablasMovil() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
  let raf = 0;
  const pasar = () => { raf = 0; document.querySelectorAll('table').forEach(procesar); };
  const programar = () => { if (!raf) raf = requestAnimationFrame(pasar); };
  const mo = new MutationObserver(programar);
  mo.observe(document.body, { childList: true, subtree: true });
  programar();
  return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
}
