/**
 * Descarga como PNG o PDF lo que se ve en pantalla en un bloque, COMPLETO.
 *
 * Por qué una copia: si el bloque tiene una tabla ancha dentro de un contenedor con
 * scroll horizontal (o un ancho fijo), una captura directa solo "ve" la parte visible
 * y corta los costados. Aquí se hace una copia fuera de pantalla con el ancho que
 * realmente necesita el contenido, con margen alrededor (para que no se corten
 * sombras ni bordes), y de esa copia sale la imagen.
 */
import { descargarBlob } from './descargas';

/**
 * v1.70.1 · html2canvas no entiende los colores modernos (color-mix() se calcula como «color(srgb …)», y oklab/oklch/lab):
 * con uno solo, la descarga se cancelaba («unsupported color function»). Antes de la foto, en la COPIA, se pasan a rgb()/rgba().
 */
const MODERNO = /(color\(|oklab\(|oklch\(|lab\(|lch\()/i;
const PROPS = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'textDecorationColor', 'columnRuleColor', 'caretColor', 'fill', 'stroke', 'stopColor', 'floodColor', 'lightingColor', 'boxShadow', 'textShadow', 'backgroundImage', 'webkitTextStrokeColor', 'webkitTextFillColor', 'textEmphasisColor', 'accentColor'];
const CSS_PROP = p => p.replace(/^webkit/, '-webkit-').replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);
let lienzo = null;
function aRgb(c) {
  const m = c.match(/^color\(srgb\s+([\d.e+-]+)\s+([\d.e+-]+)\s+([\d.e+-]+)(?:\s*\/\s*([\d.e+-]+%?))?\s*\)$/i);
  const cl = v => Math.max(0, Math.min(255, Math.round(Number(v) * 255)));
  if (m) { const al = m[4] == null ? 1 : m[4].endsWith('%') ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]); return al >= 1 ? `rgb(${cl(m[1])}, ${cl(m[2])}, ${cl(m[3])})` : `rgba(${cl(m[1])}, ${cl(m[2])}, ${cl(m[3])}, ${al})`; }
  try {                                                         // oklab/oklch/lab/lch u otro espacio: se pinta un píxel y se lee
    lienzo ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
    const x = lienzo.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1);
    const [r, g, b, al] = x.getImageData(0, 0, 1, 1).data; return al >= 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Math.round(al / 255 * 1000) / 1000})`;
  } catch { return 'rgba(0, 0, 0, 0)'; }
}
const reemplazar = v => v.replace(/(color|oklab|oklch|lab|lch)\((?:[^()]|\([^()]*\))*\)/gi, aRgb);
/**
 * v1.70.4 · también los ADORNOS (::before/::after, que html2canvas sí dibuja) y los colores de texto de -webkit-.
 * Firefox escribe más colores como «color(srgb …)» que Chrome: el error «unsupported color function "color"» salía ahí.
 * `todo = true` (segundo intento, si el primero falla): revisa TODAS las propiedades de cada elemento, no solo las de color.
 */
export function convertirColoresModernos(raiz, todo = false) {
  const nodos = [raiz, ...raiz.querySelectorAll('*')];
  const reglas = []; let n = 0;
  const props = cs => (todo ? Array.from(cs) : PROPS.map(CSS_PROP));
  for (const el of nodos) {
    const cs = getComputedStyle(el);
    for (const p of props(cs)) { const v = cs.getPropertyValue(p); if (v && MODERNO.test(v)) el.style.setProperty(p, reemplazar(v), 'important'); }
    for (const ps of ['::before', '::after', '::marker']) {
      const c2 = getComputedStyle(el, ps);
      if (ps !== '::marker' && (!c2.content || c2.content === 'none' || c2.content === 'normal')) continue;
      const cambios = [];
      for (const p of props(c2)) { const v = c2.getPropertyValue(p); if (v && MODERNO.test(v)) cambios.push(`${p}:${reemplazar(v)} !important`); }
      if (cambios.length) { if (!el.dataset.hcColor) el.dataset.hcColor = String(++n); reglas.push(`[data-hc-color="${el.dataset.hcColor}"]${ps}{${cambios.join(';')}}`); }
    }
  }
  if (reglas.length) { const st = document.createElement('style'); st.textContent = reglas.join('\n'); raiz.appendChild(st); }
}

export async function capturarElemento(nodo, fondo = '#ffffff', { anchoMinimo = 900, relleno = 28 } = {}) {
  if (!nodo) throw new Error('No hay nada para descargar todavía.');
  const { default: html2canvas } = await import('html2canvas');

  const envoltura = document.createElement('div');
  Object.assign(envoltura.style, {
    position: 'fixed', left: '-100000px', top: '0', zIndex: '-1', pointerEvents: 'none',
    width: 'max-content', minWidth: `${anchoMinimo}px`, maxWidth: 'none', padding: `${relleno}px`, background: fondo, boxSizing: 'content-box'
  });
  const copia = nodo.cloneNode(true);
  Object.assign(copia.style, { width: 'auto', maxWidth: 'none', minWidth: '0', margin: '0' });
  envoltura.appendChild(copia);
  document.body.appendChild(envoltura);
  // Todo lo que tenía scroll se despliega completo
  envoltura.querySelectorAll('*').forEach(el => {
    const estilo = getComputedStyle(el);
    if (['auto', 'scroll', 'hidden'].includes(estilo.overflowX) && el.scrollWidth > el.clientWidth) el.style.overflowX = 'visible';
    if (['auto', 'scroll'].includes(estilo.overflowY) && el.scrollHeight > el.clientHeight) { el.style.overflowY = 'visible'; el.style.maxHeight = 'none'; }
  });
  convertirColoresModernos(envoltura);
  // v1.70.1 · los dibujos SVG sin ancho/alto propios (que se estiran con CSS) salían recortados: se les fija su tamaño real
  envoltura.querySelectorAll('svg').forEach(sv => { const r = sv.getBoundingClientRect(); if (r.width && r.height) { sv.setAttribute('width', String(Math.round(r.width))); sv.setAttribute('height', String(Math.round(r.height))); } });
  if (document.fonts?.ready) await document.fonts.ready;
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  try {
    const ancho = Math.ceil(envoltura.scrollWidth), alto = Math.ceil(envoltura.scrollHeight);
    const foto = () => html2canvas(envoltura, {
      backgroundColor: fondo, scale: 2, useCORS: true, logging: false,
      width: ancho, height: alto, windowWidth: ancho + 40, windowHeight: alto + 40, scrollX: 0, scrollY: 0
    });
    try { return await foto(); }
    catch (e) {
      if (!/color function|unsupported color|parse/i.test(String(e?.message || e))) throw e;
      convertirColoresModernos(envoltura, true);        // segundo intento: todas las propiedades, no solo las de color
      return await foto();
    }
  } finally {
    envoltura.remove();
  }
}

export async function exportarElemento(nodo, nombreBase, formato = 'png', fondo = '#ffffff', opciones = {}) {
  const canvas = await capturarElemento(nodo, fondo, opciones);
  if (formato === 'pdf') {
    const { default: jsPDF } = await import('jspdf');
    const w = canvas.width / 2, h = canvas.height / 2;
    const pdf = new jsPDF({ orientation: w >= h ? 'l' : 'p', unit: 'pt', format: [w, h] });
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, w, h, undefined, 'FAST');       // JPEG: el mismo PDF pesa ~30 veces menos que con PNG sin comprimir
    pdf.save(`${nombreBase}.pdf`);
    return;
  }
  // Como archivo en memoria (blob): una dirección data: de más de ~2 MB la rechaza Chrome y la descarga fallaría en silencio con imágenes grandes.
  const blob = await new Promise(ok => canvas.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('No se pudo generar la imagen.');
  descargarBlob(blob, `${nombreBase}.png`);
}

/** La foto que se descargaría, lista para mostrarla en pantalla (data-URL del PNG). */
export async function vistaPreviaElemento(nodo, fondo = '#ffffff') {
  return (await capturarElemento(nodo, fondo)).toDataURL('image/png');
}
