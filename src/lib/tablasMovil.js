/**
 * Tablas → tarjetas COMPACTAS en el celular, SIN perder columnas.
 * A cada celda se le pone su encabezado (data-label) y un papel (data-rol):
 *   · «titulo»: la columna que identifica la fila (colaborador, nombre, período, causa…) → va arriba, en grande y sin etiqueta;
 *   · «campo»: listas y casillas para escribir → ocupan el ancho completo con su etiqueta encima (no quedan apretadas);
 *   · «accion»: botones → su propia línea al final, a la derecha y sin etiqueta;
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
function textoVisible(td) {                                                   // sin contar el texto de las opciones de una lista (antes una lista larga dejaba la celda como dato y quedaba apretada)
  let t = ''; td.childNodes.forEach(function rec(n) { if (n.nodeType === 3) t += n.textContent; else if (n.nodeType === 1 && n.tagName !== 'SELECT' && n.tagName !== 'OPTION') n.childNodes.forEach(rec); });
  return t.replace(/\s+/g, '');
}
function esCampo(td) { return !!td.querySelector('select, textarea, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])') && textoVisible(td).length < 40; }
function esAccion(td) {
  if (!td.children.length) return false;
  return !!td.querySelector('button, input[type=checkbox], input[type=radio], a.btn-primary, a.btn-secondary') && textoVisible(td).length < 40;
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
      const rol = i === iTitulo ? 'titulo' : esCampo(td) ? 'campo' : esAccion(td) ? 'accion' : '';
      if ((td.dataset.rol || '') !== rol) { if (rol) td.dataset.rol = rol; else delete td.dataset.rol; }
    });
    tr.classList.toggle('tt-sin-titulo', iTitulo < 0);
  });
  t.classList.add('tabla-tarjetas');
}
function quitar(t) { t.classList.remove('tabla-tarjetas'); }

/* v1.50.1 · El usuario pidió ver en el celular la información TAL CUAL se ve en el computador: las tablas ya NO se convierten en tarjetas.
   Se quedan como tablas (mismas columnas, mismo orden, mismos colores) y, si no caben, se deslizan de lado con el dedo.
   Para eso se marca el contenedor de cada tabla («tabla-desliza-caja») o, si la tabla no tiene un contenedor propio, la tabla misma («tabla-desliza»). */
const CEL = '(max-width:1023px) and (pointer:coarse), (max-width:640px)';
const FOTO = '.vp-hoja, .vp-zona, .vp-ventana, .vp-interno, .tablero-export-oculto, .tablero-export, [data-sin-tarjetas]';
function deslizable(el) { const o = getComputedStyle(el).overflowX; return o === 'auto' || o === 'scroll'; }
function marcar(t) {
  t.classList.remove('tabla-tarjetas');
  if (t.closest(FOTO) || !t.closest('.main')) return;
  const p = t.parentElement;
  if (!p || p.classList.contains('tabla-desliza-caja') || t.classList.contains('tabla-desliza')) return;
  if (deslizable(p)) return;                                                           // ya tiene su caja con desplazamiento
  const solo = Array.from(p.children).every(c => c === t || c.tagName === 'CAPTION' || getComputedStyle(c).position === 'absolute');
  if (solo && !p.matches('.main, .page, .panel, .card, section, form, td, li')) p.classList.add('tabla-desliza-caja');
  else t.classList.add('tabla-desliza');
}
export function activarTablasMovil() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined' || typeof matchMedia !== 'function') return undefined;
  const mq = matchMedia(CEL);
  let raf = 0;
  const pasar = () => { raf = 0; if (mq.matches) document.querySelectorAll('.main table').forEach(marcar); };
  const programar = () => { if (!raf) raf = requestAnimationFrame(pasar); };
  const mo = new MutationObserver(programar);
  mo.observe(document.body, { childList: true, subtree: true });
  programar();
  return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
}
