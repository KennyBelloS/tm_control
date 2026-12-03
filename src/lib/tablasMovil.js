/**
 * Tablas → tarjetas COMPACTAS en el celular, SIN perder columnas.
 * A cada celda se le pone su encabezado (data-label) y un papel (data-rol):
 *   · «titulo»: la columna que identifica la fila (colaborador, nombre, período, causa…) → va arriba, en grande y sin etiqueta;
 *   · «accion»: botones o campos para editar → ocupan su propia línea, al final;
 *   · el resto se acomoda en una rejilla de 3 columnas con la etiqueta pequeña encima del valor (movil-compacto.css).
 * Así una fila de 8 datos ocupa ~3 líneas en vez de 8. También se etiquetan las filas de totales (tfoot).
 * No toca las tablas de horas ni las de exportación, ni las que tienen celdas combinadas.
 */
const EXCLUIR = '.cls-tabla, .tablero-export-tabla, .ay-tabla, .bon-movil, .vp-hoja table, .vp-zona, .vp-ventana, .vp-interno, [data-sin-tarjetas]';   // las vistas previas son la FOTO tal cual se descarga: nunca se convierten
const MAX_COLUMNAS = 14;
const TITULO = /^(colaborador|nombre|nombre completo|persona|formadora|período|periodo|tipo de defecto|causa|motivo|l[ií]nea|equipo|módulo|usuario|rol|día|dia|fecha)$/i;
const PRIORIDAD = [/colaborador|nombre|persona|usuario/i, /formadora|equipo/i, /per[ií]odo|tipo de defecto|causa|motivo|m[oó]dulo/i, /l[ií]nea/i, /^d[ií]a$|^fecha$/i, /^rol$/i];

function columnaTitulo(etiquetas) {
  for (const re of PRIORIDAD) { const i = etiquetas.findIndex(e => TITULO.test(e) && re.test(e)); if (i >= 0) return i; }
  return -1;
}
function esAccion(td) {
  if (!td.children.length) return false;
  const texto = (td.textContent || '').replace(/\s+/g, '');
  return !!td.querySelector('button, select, input:not([type=hidden]), textarea') && texto.length < 40;
}
function procesar(t) {
  if (t.matches(EXCLUIR) || t.closest(EXCLUIR)) return quitar(t);
  const ths = t.querySelectorAll('thead tr:last-child th');
  const filas = t.querySelectorAll('tbody tr, tfoot tr');
  if (!ths.length || !filas.length || ths.length > MAX_COLUMNAS) return quitar(t);
  if (t.querySelector('thead tr:nth-child(2)') || t.querySelector('tbody [colspan], tbody [rowspan], thead [colspan]')) return quitar(t);
  const etiquetas = Array.from(ths, th => (th.textContent || '').trim());
  const iTitulo = columnaTitulo(etiquetas);
  filas.forEach(tr => {
    if (tr.children.length === 1 && tr.children[0].colSpan > 1) { tr.children[0].dataset.rol = 'aviso'; return; }      // fila «sin datos» de ancho completo
    Array.from(tr.children).forEach((td, i) => {
      const e = etiquetas[i] || '';
      if (td.dataset.label !== e) td.dataset.label = e;
      const rol = i === iTitulo ? 'titulo' : esAccion(td) ? 'accion' : '';
      if ((td.dataset.rol || '') !== rol) { if (rol) td.dataset.rol = rol; else delete td.dataset.rol; }
    });
    tr.classList.toggle('tt-sin-titulo', iTitulo < 0);
  });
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
