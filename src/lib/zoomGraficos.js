/**
 * Celular: las gráficas se pueden ACERCAR Y MOVER con los dedos.
 *  · Dos dedos (pellizcar) → acerca o aleja, desde el punto donde se pellizca (hasta 4 veces).
 *  · Un dedo, ya acercada → mueve la gráfica.
 *  · Doble toque → vuelve al tamaño normal.
 * Sirve para todas las gráficas (ApexCharts y las dibujadas en SVG). No cambia nada en computador.
 * No mueve elementos de lugar en la página: solo aplica una transformación a la gráfica, así React no se entera.
 */
const CEL = '(max-width:1023px) and (pointer:coarse), (max-width:640px)';
const SALTAR = 'button, a, .rail, .topbar, .fest, .fo-anillo, .fo-tj-dia, .fo-tj-spark, .emp-barra, [data-sin-zoom]';
const MAX = 4;
const estado = new WeakMap();

function aplicar(obj, st, suave = false) {
  obj.parentElement?.classList.add('zg-caja'); obj.classList.add('zg-obj');      // React puede rehacer las clases al redibujar: se vuelven a poner
  obj.style.transition = suave ? 'transform .25s cubic-bezier(.2,.8,.2,1)' : 'none';
  obj.style.transform = st.s === 1 ? '' : `translate(${st.x}px, ${st.y}px) scale(${st.s})`;
  obj.parentElement?.classList.toggle('zg-zoom', st.s > 1.01);
}
function limitar(st, w, h) {
  st.s = Math.min(MAX, Math.max(1, st.s));
  st.x = Math.min(0, Math.max(w - w * st.s, st.x));
  st.y = Math.min(0, Math.max(h - h * st.s, st.y));
}
function preparar(obj) {
  if (estado.has(obj)) return;
  const caja = obj.parentElement;
  if (!caja) return;
  const st = { s: 1, x: 0, y: 0 };
  estado.set(obj, st);
  caja.classList.add('zg-caja'); obj.classList.add('zg-obj');
  let ini = null, ultimoToque = 0;
  const punto = (t, r) => ({ x: t.clientX - r.left, y: t.clientY - r.top });
  caja.addEventListener('touchstart', e => {
    caja.classList.add('zg-caja'); obj.classList.add('zg-obj');
    const r = caja.getBoundingClientRect();
    if (e.touches.length === 2) {
      const a = punto(e.touches[0], r), b = punto(e.touches[1], r);
      ini = { modo: 'pinza', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, s: st.s, x: st.x, y: st.y };
    } else if (e.touches.length === 1) {
      const ahora = Date.now();
      if (ahora - ultimoToque < 300 && st.s > 1) { st.s = 1; st.x = 0; st.y = 0; aplicar(obj, st, true); ini = null; ultimoToque = 0; e.preventDefault(); return; }
      ultimoToque = ahora;
      ini = st.s > 1 ? { modo: 'mover', p: punto(e.touches[0], r), x: st.x, y: st.y } : null;
    }
  }, { passive: false });
  caja.addEventListener('touchmove', e => {
    if (!ini) return;
    const r = caja.getBoundingClientRect();
    if (ini.modo === 'pinza' && e.touches.length === 2) {
      e.preventDefault();
      const a = punto(e.touches[0], r), b = punto(e.touches[1], r);
      const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const s = Math.min(MAX, Math.max(1, ini.s * d / ini.d)), k = s / ini.s;
      st.s = s; st.x = m.x - (ini.m.x - ini.x) * k; st.y = m.y - (ini.m.y - ini.y) * k;
      limitar(st, r.width, r.height); aplicar(obj, st);
    } else if (ini.modo === 'mover' && e.touches.length === 1) {
      const p = punto(e.touches[0], r);
      const nx = ini.x + p.x - ini.p.x, ny = ini.y + p.y - ini.p.y;
      const antes = { x: st.x, y: st.y };
      st.x = nx; st.y = ny; limitar(st, r.width, r.height);
      // si ya llegó al borde en vertical, se deja desplazar la página
      if (st.x !== antes.x || st.y !== antes.y) e.preventDefault();
      aplicar(obj, st);
    }
  }, { passive: false });
  caja.addEventListener('touchend', e => { if (e.touches.length === 0) ini = null; else if (e.touches.length === 1 && st.s > 1) { const r = caja.getBoundingClientRect(); ini = { modo: 'mover', p: punto(e.touches[0], r), x: st.x, y: st.y }; } });
}

const SEL = '.main .apexcharts-canvas, .main svg[role="img"]';
const valido = el => el && !el.matches('svg.apexcharts-svg') && !el.closest(SALTAR) && (() => { const r = el.getBoundingClientRect(); return r.width >= 240 && r.height >= 50; })();
function candidatos() {
  const out = [];
  document.querySelectorAll('.main .apexcharts-canvas, .main svg[role="img"], .main svg.apexcharts-svg').forEach(el => {
    if (el.matches('svg.apexcharts-svg') || el.closest(SALTAR)) return;
    const r = el.getBoundingClientRect();
    if (r.width >= 240 && r.height >= 50) out.push(el);
  });
  return out;
}

export function activarZoomGraficos() {
  if (typeof document === 'undefined' || typeof matchMedia !== 'function' || typeof MutationObserver === 'undefined') return undefined;
  const mq = matchMedia(CEL);
  let raf = 0;
  const pasar = () => { raf = 0; if (mq.matches) candidatos().forEach(preparar); };
  const programar = () => { if (!raf) raf = requestAnimationFrame(pasar); };
  const mo = new MutationObserver(programar);
  mo.observe(document.body, { childList: true, subtree: true });
  programar();
  // por si la gráfica cambió de tamaño después: al poner el dedo encima se prepara en ese momento
  const alTocar = e => { if (!mq.matches || !e.target?.closest) return; const el = e.target.closest(SEL); if (valido(el)) preparar(el); };
  document.addEventListener('touchstart', alTocar, { capture: true, passive: true });
  return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); document.removeEventListener('touchstart', alTocar, { capture: true }); };
}
