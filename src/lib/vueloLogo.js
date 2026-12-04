/* Vuelo del logo: el MISMO logo de la pantalla de presentación viaja hasta su sitio, arriba en la barra lateral.
   Técnica FLIP: se mide el logo del splash (origen) y el de la barra (destino); una copia fija vuela entre los dos con transform
   (solo GPU, sin reflujo) y al aterrizar se le da paso al logo real. Nunca desaparece ni se cambia por otro.
   Con "reducir movimiento" o sin barra visible (celular, hasta la fase 2) el logo simplemente se desvanece. */
const reducir = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.gama === 'baja';   // equipo ligero: sin vuelo
export function volarLogo({ duracion = 950 } = {}) {
  const origen = document.querySelector('.splash .sp-logo');
  const destino = [...document.querySelectorAll('[data-logo-destino]')].find(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right > 0; });   // el logo de la barra (escritorio) o el de la cabecera (celular)
  if (!origen || !destino || reducir()) return;
  const a = origen.getBoundingClientRect(), b = destino.getBoundingClientRect();
  if (!a.width || !b.width || b.right <= 0 || b.left < 0) return;       // barra fuera de la pantalla (celular): sin vuelo
  const copia = origen.cloneNode(false);
  copia.removeAttribute('class'); copia.removeAttribute('style'); copia.setAttribute('aria-hidden', 'true'); copia.alt = '';
  Object.assign(copia.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: 0, zIndex: 120,
    borderRadius: '50%', objectFit: 'cover', background: '#fff', transformOrigin: '0 0', willChange: 'transform', pointerEvents: 'none',
    boxShadow: '0 0 0 2px rgba(255,255,255,.4), 0 14px 30px -10px rgba(0,0,0,.5)' });
  (origen.closest('.sp-logo-wrap') || origen).style.visibility = 'hidden'; destino.style.visibility = 'hidden';
  document.body.appendChild(copia);
  document.documentElement.dataset.vuelo = '1';
  const k = b.width / a.width;
  document.documentElement.dataset.rielEntra = '1';                          // los módulos esperan (invisibles) a que el logo aterrice
  const fin = () => { destino.style.visibility = ''; copia.remove(); delete document.documentElement.dataset.vuelo;
    setTimeout(() => { delete document.documentElement.dataset.rielEntra; }, 1300); };
  const anim = copia.animate([
    { transform: 'translate(0,0) scale(1)' },
    { transform: `translate(${(b.left - a.left) * .55}px,${(b.top - a.top) * .55 - 24}px) scale(${1 + (k - 1) * .5})`, offset: .5 },
    { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${k})` }
  ], { duration: duracion, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
  anim.onfinish = fin; anim.oncancel = fin;
  setTimeout(() => { if (copia.isConnected) fin(); }, duracion + 400);   // seguro por si la animación no termina
}
