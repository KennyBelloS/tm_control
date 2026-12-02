/**
 * Celular: los filtros de cada pantalla (.filters) se abren en una HOJA INFERIOR con un botón «Filtros».
 * No se quita ni cambia ningún filtro: solo se muestran en otra presentación (≤640 px). Arrastrar hacia abajo o tocar fuera la cierra.
 */
let fondo = null;
function cerrar() { document.querySelectorAll('.filters[data-abierta]').forEach(f => f.removeAttribute('data-abierta')); if (fondo) fondo.removeAttribute('data-on'); document.documentElement.classList.remove('hoja-abierta'); }
function abrir(f) { f.setAttribute('data-abierta', '1'); fondo.setAttribute('data-on', '1'); document.documentElement.classList.add('hoja-abierta'); }

const botones = new WeakMap();
function botonDe(f) {
  let btn = botones.get(f);
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'hoja-btn';
    btn.innerHTML = '<i class="fa-solid fa-sliders" aria-hidden="true"></i> Filtros <i class="fa-solid fa-chevron-up hoja-flecha" aria-hidden="true"></i>';
    btn.addEventListener('click', () => abrir(f));
    botones.set(f, btn);
  }
  return btn;
}

/* Idempotente: garantiza botón antes de .filters y «Listo» dentro; si React mueve o quita algo, se repone. */
function preparar(f) {
  if (!f.parentNode) return;
  const btn = botonDe(f);
  if (f.previousElementSibling !== btn) f.parentNode.insertBefore(btn, f);
  f.dataset.hoja = '1';
  if (!f.querySelector(':scope > .hoja-listo')) {
    const listo = document.createElement('button');
    listo.type = 'button'; listo.className = 'btn-primary hoja-listo'; listo.textContent = 'Listo';
    listo.addEventListener('click', cerrar);
    f.appendChild(listo);
  }
  if (!f.dataset.hojaGestos) {
    f.dataset.hojaGestos = '1';
    let y0 = null;
    f.addEventListener('touchstart', e => { const r = f.getBoundingClientRect(); y0 = e.touches[0].clientY - r.top < 36 ? e.touches[0].clientY : null; }, { passive: true });
    f.addEventListener('touchmove', e => { if (y0 !== null && e.touches[0].clientY - y0 > 60) { y0 = null; cerrar(); } }, { passive: true });
  }
}

export function activarHojaFiltros() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
  fondo = document.createElement('div'); fondo.className = 'hoja-fondo'; fondo.addEventListener('click', cerrar); document.body.appendChild(fondo);
  const esc = e => { if (e.key === 'Escape') cerrar(); }; document.addEventListener('keydown', esc);
  let raf = 0;
  const pasar = () => {
    raf = 0;
    document.querySelectorAll('.hoja-btn').forEach(b => { if (!b.nextElementSibling || !b.nextElementSibling.matches('.filters')) b.remove(); });
    document.querySelectorAll('.filters').forEach(preparar);
    if (!document.querySelector('.filters[data-abierta]') && fondo.hasAttribute('data-on')) cerrar();
  };
  const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(pasar); });
  mo.observe(document.body, { childList: true, subtree: true });
  pasar();
  return () => { mo.disconnect(); document.removeEventListener('keydown', esc); fondo?.remove(); fondo = null; };
}
