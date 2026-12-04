/* Entrada 3D de los paneles: al abrir una pantalla, las tarjetas y paneles reales aparecen desde el fondo, girados y a distinta profundidad, y se
   acomodan hasta quedar planos y legibles (misma idea del video de referencia). Solo transform/opacity temporales; no cambia la maquetación,
   los datos ni los colores. Cada elemento se anima UNA vez. Con «reducir movimiento» no hace nada. */
export const SELECTOR_3D = '.page .card, .page .panel, .page .table-panel, .page .step-panel, .page .saludo-dia, .page .performance-summary, .page .fuente-toggle, .page .plegable, .page .ct, .page .alert, .page .dashboard-section-title';
const menos = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/* La entrada de siempre: las tarjetas llegan desde el fondo, giradas, y se acomodan. Optimizada sin cambiar cómo se ve:
   · se animan como máximo 14 elementos por pantalla (los demás aparecen ya puestos, fuera de la vista inicial casi nunca se nota);
   · los paneles gigantes (tablas enteras) hacen el mismo gesto con menos giro para no repintar una superficie enorme en 3D;
   · mientras entran se pausa el movimiento de fondo (ver fluidez.css) y se limpia el estado al terminar. */
const MAX_POR_PANTALLA = 14;
let ronda = { ruta: '', n: 0 };
function anima(el, i) {
  if (ronda.ruta !== location.pathname) ronda = { ruta: location.pathname, n: 0 };
  const tope = document.documentElement.dataset.gama === 'baja' ? 0 : document.documentElement.dataset.modoRendimiento ? 6 : MAX_POR_PANTALLA;         // en temporada (modo rendimiento) se animan menos tarjetas
  if (ronda.n++ >= tope) return;
  const movil = window.innerWidth < 720, k = movil ? 0.5 : 1, s = ((i * 37) % 11) - 5;       // variación fija por posición: -5…5
  const grande = el.offsetHeight > 420 || el.offsetWidth * el.offsetHeight > 380000, g = grande ? 0.4 : 1;
  const dx = s * 11 * k, dy = (30 + (i % 4) * 14) * k, ry = s * 3.2 * k * g, rz = ((i % 5) - 2) * 3.4 * k * g, rx = (44 + (i % 3) * 8) * (movil ? .75 : 1) * g;
  const retraso = Math.min(i, 9) * 70, z = grande ? -120 : -280;
  el.animate([
    { transform: `perspective(1100px) translate3d(${dx * 1.6}px, ${dy * 1.8}px, ${z}px) rotateX(${rx}deg) rotateY(${ry * 1.6}deg) rotateZ(${rz * 1.4}deg)`, opacity: 0, offset: 0 },
    { transform: `perspective(1100px) translate3d(${dx * .35}px, ${-dy * .12}px, ${grande ? 20 : 46}px) rotateX(${-5 * g}deg) rotateY(${-ry * .3}deg) rotateZ(${rz * .3}deg)`, opacity: 1, offset: .5 },
    { transform: 'perspective(1100px) translate3d(0,0,0) rotateX(0) rotateY(0) rotateZ(0)', opacity: 1, offset: 1 }
  ], { duration: movil ? 900 : 1300, delay: retraso, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' });
}
/** Observa la zona principal: anima lo que ya se ve y lo que aparece después (datos que llegan, scroll). Devuelve una función para detener. */
export function iniciarEntrada3D(raiz) {
  if (!raiz || menos() || !raiz.animate) return () => {};
  let n = 0, vivo = true;
  const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); anima(e.target, n++ % 12); } }); }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
  const revisa = () => {
    if (!vivo || document.querySelector('.splash')) return;               // la presentación va primero
    raiz.querySelectorAll(SELECTOR_3D).forEach(el => {
      if (el.dataset.e3d || el.closest('.vb-overlay, .modal, .dk-escena')) return;
      el.dataset.e3d = '1'; io.observe(el);
    });
  };
  const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(revisa, 60); }); let t = setTimeout(revisa, 80);
  mo.observe(document.body, { childList: true, subtree: true });
  return () => { vivo = false; clearTimeout(t); mo.disconnect(); io.disconnect(); };
}
