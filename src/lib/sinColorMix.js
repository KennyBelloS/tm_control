/**
 * COLORES EN NAVEGADORES VIEJOS (televisores). Muchos televisores traen un navegador que no entiende `color-mix()`: ahí cada fondo,
 * borde o texto que usa esa función queda inválido y la pantalla sale en blanco (sobre todo con una festividad activa, que tiñe todo
 * con color-mix). Este módulo SOLO actúa si el navegador no lo soporta: lee las hojas de estilo, calcula cada color-mix con los colores
 * reales del momento y agrega esas mismas reglas ya resueltas justo después de su hoja. Se recalcula al cambiar festividad o tema.
 */
const SOPORTA = () => { try { return !!(window.CSS && CSS.supports && CSS.supports('color', 'color-mix(in srgb, red 50%, blue)')); } catch { return false; } };

let lienzo = null;
function aRGBA(txt) {
  if (!lienzo) lienzo = document.createElement('canvas').getContext('2d');
  const t = String(txt || '').trim(); if (!t) return null;
  if (t === 'transparent') return [0, 0, 0, 0];
  lienzo.fillStyle = '#010203'; lienzo.fillStyle = t;
  const v = lienzo.fillStyle;
  if (v === '#010203' && !/^#010203$/i.test(t)) return null;
  if (v[0] === '#') return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1];
  const m = v.match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const p = m[1].split(',').map(x => parseFloat(x));
  return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]];
}
const txtRGBA = c => (c[3] >= 1 ? `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})` : `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${Math.round(c[3] * 1000) / 1000})`);

/** Parte un texto por comas que no estén dentro de paréntesis. */
function partir(s, sep = ',') {
  const out = []; let d = 0, ini = 0;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(') d++; else if (c === ')') d--; else if (c === sep && d === 0) { out.push(s.slice(ini, i)); ini = i + 1; } }
  out.push(s.slice(ini)); return out.map(x => x.trim());
}
/** Índice del paréntesis que cierra el que abre en `i`. */
function cierre(s, i) { let d = 0; for (let j = i; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')') { d--; if (d === 0) return j; } } return -1; }

function mezclar(args) {
  const [espacio, a, b] = partir(args);
  if (!/^in\s+(srgb|srgb-linear|oklab|oklch|lab|lch|hsl|hwb|xyz)/i.test(espacio || '') || !a || !b) return null;
  const leer = x => { const m = x.match(/^(.*?)\s+(-?[\d.]+)%$/) || x.match(/^(-?[\d.]+)%\s+(.*)$/); if (!m) return { c: aRGBA(x), p: null }; return /%$/.test(x) ? { c: aRGBA(m[1]), p: parseFloat(m[2]) } : { c: aRGBA(m[2]), p: parseFloat(m[1]) }; };
  const A = leer(a), B = leer(b);
  if (!A.c || !B.c) return null;
  let p1 = A.p, p2 = B.p;
  if (p1 == null && p2 == null) { p1 = 50; p2 = 50; } else if (p1 == null) p1 = 100 - p2; else if (p2 == null) p2 = 100 - p1;
  const suma = p1 + p2; if (suma <= 0) return null;
  const w1 = p1 / suma, w2 = p2 / suma, alfaExtra = Math.min(1, suma / 100);
  const a1 = A.c[3] * w1, a2 = B.c[3] * w2, alfa = a1 + a2;
  if (alfa <= 0) return [0, 0, 0, 0];
  return [0, 1, 2].map(k => (A.c[k] * a1 + B.c[k] * a2) / alfa).concat([alfa * alfaExtra]);
}

/** Resuelve var() (con los valores del documento o los definidos en las hojas) y luego cada color-mix(), de adentro hacia afuera. */
function resolver(valor, vars, prof = 0) {
  if (prof > 8) return null;
  let v = valor;
  for (let guarda = 0; v.includes('var(') && guarda < 40; guarda++) {
    const i = v.indexOf('var('), j = cierre(v, i + 3); if (j < 0) return null;
    const [nombre, ...resto] = partir(v.slice(i + 4, j));
    let r = vars(nombre.trim());
    if (!r && resto.length) r = resto.join(',');
    if (!r) return null;
    if (r.includes('var(') || r.includes('color-mix(')) { r = resolver(r, vars, prof + 1); if (r == null) return null; }
    v = v.slice(0, i) + r + v.slice(j + 1);
  }
  for (let guarda = 0; v.includes('color-mix(') && guarda < 40; guarda++) {
    const i = v.lastIndexOf('color-mix('), j = cierre(v, i + 9); if (j < 0) return null;
    const c = mezclar(v.slice(i + 10, j)); if (!c) return null;
    v = v.slice(0, i) + txtRGBA(c) + v.slice(j + 1);
  }
  return v;
}

/** Recorre el CSS y devuelve las reglas que tienen color-mix: [{ envoltura: ['@media …'], selector, decls: [[prop, valor, importante]] }] */
function reglasConMezcla(css) {
  const out = [], defs = new Map();
  const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '');
  (function recorrer(txt, envoltura) {
    let i = 0;
    while (i < txt.length) {
      const a = txt.indexOf('{', i); if (a < 0) break;
      const pre = txt.slice(i, a).trim().replace(/^[;}\s]+/, '');
      let d = 0, b = a;
      for (; b < txt.length; b++) { if (txt[b] === '{') d++; else if (txt[b] === '}') { d--; if (d === 0) break; } }
      const cuerpo = txt.slice(a + 1, b);
      if (/^@(media|supports|layer|container)/i.test(pre)) recorrer(cuerpo, [...envoltura, pre]);
      else if (!/^@/.test(pre) && pre) {
        const decls = [];
        for (const dcl of partir(cuerpo, ';')) {
          const k = dcl.indexOf(':'); if (k < 0) continue;
          const prop = dcl.slice(0, k).trim(); let val = dcl.slice(k + 1).trim(); const imp = /!important\s*$/i.test(val); if (imp) val = val.replace(/!important\s*$/i, '').trim();
          if (prop.startsWith('--')) defs.set(prop, val);
          if (val.includes('color-mix(')) decls.push([prop, val, imp]);
        }
        if (decls.length) out.push({ envoltura, selector: pre, decls });
      }
      i = b + 1;
    }
  })(limpio, []);
  return { reglas: out, defs };
}

export function iniciarSinColorMix() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  let probar = false; try { probar = localStorage.getItem('tm_probar_colormix') === '1'; } catch { /* nada */ }   // solo para revisar en un computador
  if (SOPORTA() && !probar) return;
  const h = document.documentElement; h.dataset.sinColormix = '1';
  const hojas = new Map();                        // elemento fuente → { reglas, defs, estilo }
  const defsGlobales = new Map();

  const vars = nombre => {
    const r = getComputedStyle(h).getPropertyValue(nombre).trim();
    return r || defsGlobales.get(nombre) || '';
  };
  const pintar = (fuente, d) => {
    const partes = [];
    for (const r of d.reglas) {
      const decls = r.decls.map(([p, v, imp]) => { const x = resolver(v, vars); return x == null ? null : `${p}:${x}${imp ? ' !important' : ''}`; }).filter(Boolean);
      if (!decls.length) continue;
      let txt = `${r.selector}{${decls.join(';')}}`;
      for (let k = r.envoltura.length - 1; k >= 0; k--) txt = `${r.envoltura[k]}{${txt}}`;
      partes.push(txt);
    }
    if (!d.estilo) { d.estilo = document.createElement('style'); d.estilo.dataset.colormix = '1'; }
    d.estilo.textContent = partes.join('\n');
    if (d.estilo.previousSibling !== fuente) fuente.parentNode?.insertBefore(d.estilo, fuente.nextSibling);
  };
  const repintar = () => { for (const [f, d] of hojas) if (f.isConnected) pintar(f, d); else { d.estilo?.remove(); hojas.delete(f); } };
  const leer = async fuente => {
    if (hojas.has(fuente)) return;
    hojas.set(fuente, { reglas: [], defs: new Map(), estilo: null });
    try {
      const css = fuente.tagName === 'LINK' ? await (await fetch(fuente.href, { credentials: 'same-origin' })).text() : fuente.textContent || '';
      if (!css.includes('color-mix(')) return;
      const d = reglasConMezcla(css);
      for (const [k, v] of d.defs) defsGlobales.set(k, v);
      Object.assign(hojas.get(fuente), d);
      repintar();
    } catch { /* hoja de otro origen o sin red: se queda como está */ }
  };
  const buscar = () => document.querySelectorAll('link[rel="stylesheet"], style:not([data-colormix])').forEach(el => { if (el.tagName !== 'LINK' || new URL(el.href, location.href).origin === location.origin) leer(el); });
  buscar();
  let t = null; const pronto = () => { clearTimeout(t); t = setTimeout(repintar, 120); };
  new MutationObserver(pronto).observe(h, { attributes: true, attributeFilter: ['data-fiesta', 'data-tema', 'data-modo-rendimiento', 'style'] });
  new MutationObserver(buscar).observe(document.head, { childList: true });
}

export const _pruebas = { resolver, reglasConMezcla, mezclar };
