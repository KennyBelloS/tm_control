/* Efecto de agua en botones — reconstruido a partir del video de referencia (Godly · botón «Publish»).
   Lo que hace la referencia, cuadro a cuadro: al apuntar al botón NO pasa nada al instante; enseguida el botón se «aplasta» y el borde del panel
   se dobla JUSTO ahí; la deformación se despliega como una onda que BAJA por el panel (los textos se estiran y se encogen línea por línea, el
   borde derecho serpentea) mientras detrás de ella todo vuelve a la calma. Es UN pulso de ~1,4 s por entrada del cursor, no un temblor continuo.
   Aquí: el contenedor del botón (data-agua="<selector>") se filtra con SVG: ruido de turbulencia → máscara de una «luz puntual» que viaja desde
   el botón hasta el extremo opuesto del panel y se ensancha → mapa de desplazamiento. Fuera de la onda el contenido no se mueve.
   Solo existe mientras dura el pulso (después se quita el filtro). Táctil: el pulso se dispara al tocar. Con «reducir movimiento» no hace nada.
   Se construye con primitivas básicas de filtro (sin feImage), así funciona igual en Chrome, Firefox y Safari. */
const ID = 'tm-agua', T = 1.45, RETARDO = .14;
let cuadro = 0, nodos = null, zona = null, boton = null, raf = 0, t0 = 0, en = false, fuerza = 1, ultimo = 0;
const reducir = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const lerp = (a, b, k) => a + (b - a) * k;

function filtroSvg(id) {
  return `<filter id="${id}" filterUnits="userSpaceOnUse" x="-40" y="-40" width="3000" height="3000" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.0055 0.0085" numOctaves="2" seed="11" result="ruido"/>
    <feColorMatrix in="ruido" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="opaco"/>
    <feDiffuseLighting in="SourceAlpha" surfaceScale="0" diffuseConstant="1" lighting-color="#fff" result="luz"><fePointLight x="0" y="0" z="60"/></feDiffuseLighting>
    <feComponentTransfer in="luz" result="mascara"><feFuncR type="gamma" amplitude="1" exponent="2" offset="0"/><feFuncG type="gamma" amplitude="1" exponent="2" offset="0"/><feFuncB type="gamma" amplitude="1" exponent="2" offset="0"/></feComponentTransfer>
    <feComposite in="opaco" in2="mascara" operator="arithmetic" k1="1" k2="0" k3="-0.5" k4="0.5" result="mapa"/>
    <feDisplacementMap in="SourceGraphic" in2="mapa" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>`;
}
function montar() {
  if (nodos || typeof document === 'undefined') return;
  const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none';
  d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" style="position:absolute">${filtroSvg(ID + '-a')}${filtroSvg(ID + '-b')}</svg>`;
  document.body.appendChild(d);
  nodos = ['a', 'b'].map(k => { const f = d.querySelector(`#${ID}-${k}`); return { id: `${ID}-${k}`, luz: f.querySelector('fePointLight'), turb: f.querySelector('feTurbulence'), desp: f.querySelector('feDisplacementMap'), filtro: f }; });
}
/* Onda visible que NO depende del filtro SVG: un anillo de luz que sale del botón y cruza el panel (así, si el navegador no pinta el filtro, el
   efecto se ve igual). Es un contenedor fijo recortado al panel, sin tocar su diseño. */
function anillo(z, bx, by, w, h) {
  const r = z.getBoundingClientRect(), o = document.createElement('div'), cs = getComputedStyle(z);
  o.setAttribute('aria-hidden', 'true'); o.className = 'agua-onda';
  Object.assign(o.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', overflow: 'hidden', borderRadius: cs.borderRadius, pointerEvents: 'none', zIndex: 60 });
  const far = Math.hypot(Math.max(bx, w - bx), Math.max(by, h - by)) * 2.2;
  for (let k = 0; k < 3; k++) {
    const a = document.createElement('i');
    Object.assign(a.style, { position: 'absolute', left: bx - far / 2 + 'px', top: by - far / 2 + 'px', width: far + 'px', height: far + 'px', borderRadius: '50%', transform: 'scale(0)', opacity: 0,
      background: 'radial-gradient(circle, transparent 58%, rgba(255,255,255,.0) 60%, rgba(255,255,255,.55) 65%, rgba(15,61,34,.26) 69%, rgba(255,255,255,.12) 73%, transparent 77%)', boxShadow: 'none' });
    o.appendChild(a);
    a.animate([{ transform: 'scale(.02)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'scale(1)', opacity: 0 }], { duration: T * 1000 * (.85 + k * .12), delay: (RETARDO + k * .16) * 1000, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' });
  }
  document.body.appendChild(o); return o;
}
let onda = null;
function soltar() { if (onda) { onda.remove(); onda = null; } if (zona) { zona.style.filter = ''; zona.style.willChange = ''; zona = null; } cancelAnimationFrame(raf); raf = 0; }
function fotograma(now) {
  raf = requestAnimationFrame(fotograma); if (!zona) return;
  let t = (now - t0) / 1000 - RETARDO; if (window.__aguaU !== undefined) t = window.__aguaU * T; if (t < 0) return;
  const u = t / T; if (u >= 1) { soltar(); return; }
  const zr = zona.getBoundingClientRect(), br = boton.getBoundingClientRect(), w = zr.width, h = zr.height;
  const bx = br.left + br.width / 2 - zr.left, by = br.top + br.height / 2 - zr.top;
  const ex = bx < w / 2 ? w : 0, ey = by < h / 2 ? h : 0, p = 1 - Math.pow(1 - Math.min(1, u * 1.05), 2.2) ;      // la onda sale del botón, frena al final
  const lx = lerp(bx, lerp(bx, ex, .8), p), ly = lerp(by, lerp(by, ey, .95), p), z = lerp(70, 230, Math.min(1, u * 1.2));
  const subida = u < .22 ? Math.sin(u / .22 * Math.PI / 2) : Math.cos((u - .22) / .78 * Math.PI / 2), escala = 120 * fuerza * Math.pow(Math.max(0, subida), 1.15);
  const n = nodos[(cuadro++) & 1];                  // dos filtros iguales que se alternan: obliga a Firefox a repintar con cada valor nuevo
  n.filtro.setAttribute('x', -40); n.filtro.setAttribute('y', -40); n.filtro.setAttribute('width', w + 80); n.filtro.setAttribute('height', h + 80);
  n.luz.setAttribute('x', lx.toFixed(1)); n.luz.setAttribute('y', ly.toFixed(1)); n.luz.setAttribute('z', z.toFixed(1));
  n.desp.setAttribute('scale', escala.toFixed(2));
  n.turb.setAttribute('baseFrequency', `${(.0055 + .0018 * Math.sin(t * 2.3)).toFixed(5)} ${(.0085 + .002 * Math.cos(t * 1.9)).toFixed(5)}`);
  zona.style.filter = `url(#${n.id})`;
}
function pulso(btn) {
  if (reducir() || !btn.isConnected) return; const z = btn.closest(btn.dataset.agua); if (!z) return;
  const ahora = performance.now(); if (en && ahora - ultimo < 400) return;          // un pulso por entrada; no se apila
  montar(); soltar(); zona = z; boton = btn; fuerza = Number(btn.dataset.aguaFuerza) || 1; t0 = ahora; ultimo = ahora; z.style.willChange = 'filter';
  { const zr = z.getBoundingClientRect(), br = btn.getBoundingClientRect(); try { onda = anillo(z, br.left + br.width / 2 - zr.left, br.top + br.height / 2 - zr.top, zr.width, zr.height); } catch { onda = null; } }
  raf = requestAnimationFrame(fotograma);
}
export function instalarAgua() {
  if (typeof document === 'undefined' || window.__tmAgua) return; window.__tmAgua = true;
  document.addEventListener('pointerover', ev => { if (ev.pointerType === 'touch') return; const b = ev.target.closest?.('[data-agua]'); if (b && !b.disabled && !b.contains(ev.relatedTarget)) { en = false; pulso(b); en = true; } }, true);
  document.addEventListener('pointerout', ev => { const b = ev.target.closest?.('[data-agua]'); if (b && !b.contains(ev.relatedTarget)) en = false; }, true);
  document.addEventListener('pointerdown', ev => { if (ev.pointerType !== 'touch') return; const b = ev.target.closest?.('[data-agua]'); if (b && !b.disabled) { en = false; pulso(b); } }, true);
  document.addEventListener('focusin', ev => { const b = ev.target.closest?.('[data-agua]'); if (b && ev.target.matches?.(':focus-visible') && !b.disabled) { en = false; pulso(b); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) soltar(); });
}
