/**
 * GAMA DEL EQUIPO. Decide, una sola vez por equipo y sin pedir nada, si hay que correr la app en modo ligero.
 * Modo ligero ('baja') = televisores, celulares con poca memoria o procesador, ahorro de datos, conexión lenta o un equipo que de verdad se traba (prueba de cuadros por segundo).
 * Pone html[data-gama="baja"]; gama-baja.css quita sombras grandes, desenfoques, animaciones continuas, capas ambientales y simplifica la pantalla de carga.
 * Los colores, textos, datos y funciones NO cambian: solo se quita el adorno que cuesta. Se recuerda en el equipo; ?gama=baja / ?gama=alta / ?gama=auto lo fuerzan o lo reinician.
 */
const K = 'tm_gama';
const TV = /SMART-?TV|SmartTV|Tizen|Web0S|WebOS|NetCast|HbbTV|BRAVIA|AFT[A-Z]{1,3}\b|Android TV|GoogleTV|CrKey|AppleTV|VIDAA|Roku|Hisense|Philips.*TV|\bTV\b|Large Screen|PlayStation|Xbox|Nintendo/i;
const leer = () => { try { return localStorage.getItem(K); } catch { return null; } };
const guardar = v => { try { if (v) localStorage.setItem(K, v); else localStorage.removeItem(K); } catch { /* sin almacenamiento */ } };
const poner = g => { try { document.documentElement.dataset.gama = g; } catch { /* nada */ } };

/** Computador de escritorio/portátil (puntero fino, sin celular ni TV): ahí la prueba de fluidez NO lo manda a modo ligero; la rosa y los efectos siguen como siempre. */
export const esPC = () => { try { return matchMedia('(pointer:fine)').matches && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') && !TV.test(navigator.userAgent || ''); } catch { return false; } };

function porHardware() {
  const n = typeof navigator === 'undefined' ? {} : navigator, c = n.connection || {};
  const ua = n.userAgent || '';
  if (TV.test(ua)) return 'baja';
  if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '') || c.effectiveType === '3g') return 'baja';
  if (!esPC()) {
    if (n.deviceMemory && n.deviceMemory <= 2) return 'baja';
    if (n.hardwareConcurrency && n.hardwareConcurrency <= 2) return 'baja';
  }
  if (/Android/i.test(ua) && ((n.deviceMemory && n.deviceMemory <= 3) || (n.hardwareConcurrency && n.hardwareConcurrency <= 4))) return 'baja';
  if (/iPhone|iPad|iPod/i.test(ua) && /OS (9|1[0-3])_/.test(ua)) return 'baja';           // iPhone muy viejo
  if (!esPC() && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return 'baja';
  return 'alta';
}

/** Mide cuadros por segundo durante ~1,2 s; si el equipo no llega a ~28 fps, pasa a modo ligero y lo recuerda. Si anda muy sobrado (≥ 50 fps) y estaba en ligero por la prueba, vuelve. */
function probarFluidez() {
  if (typeof requestAnimationFrame !== 'function') return;
  let previo = 0, n = 0, suma = 0;
  const paso = t => {
    if (previo) { const d = t - previo; if (d < 500) { suma += d; n++; } }
    previo = t;
    if (n < 40 && t < 6000 + (window.__gamaT0 || 0)) { requestAnimationFrame(paso); return; }
    if (n < 12) return;
    const fps = 1000 / (suma / n);
    if (fps < 28 && document.documentElement.dataset.gama !== 'baja') { guardar('baja-medida'); poner('baja'); }
    else if (fps >= 50 && leer() === 'baja-medida') { guardar(null); poner('alta'); }
  };
  window.__gamaT0 = performance.now();
  setTimeout(() => requestAnimationFrame(paso), 1500);        // deja pasar la carga inicial: se mide la app ya abierta
}


export function iniciarGama() {
  let forzada = null;
  try { forzada = new URLSearchParams(location.search).get('gama'); } catch { /* nada */ }
  if (forzada === 'auto') guardar(null);
  else if (forzada === 'baja' || forzada === 'alta') guardar(forzada);
  const g = leer();
  if (esPC() && g === 'baja-medida') guardar(null);                               // marca vieja puesta por la medición: en PC se borra
  if (g === 'baja' || g === 'alta') { poner(g); return; }                       // forzada a mano
  if (g === 'baja-medida' && !esPC()) { poner('baja'); probarFluidez(); return; }
  poner(porHardware());
  if (!esPC()) probarFluidez();
}
export const gamaBaja = () => document.documentElement.dataset.gama === 'baja';
