/**
 * Celular: las explicaciones largas (párrafos de instrucciones arriba de cada módulo) ocupaban toda la pantalla.
 * Ahora se muestran 3 líneas con un botón «Leer más» / «Leer menos». No se borra nada: el texto completo sigue ahí.
 * En computador no hace nada.
 */
const CEL = '(max-width:1023px) and (pointer:coarse), (max-width:640px)';
const MIN = 200;                                                   // caracteres a partir de los cuales se recoge
const SALTAR = 'table, dialog, [role="dialog"], .modal, .vp-hoja, .mv-hoja, .rail, .topbar, .fest, .toast, .toasts, .notif-panel, .nt-panel, .menu-usuario-panel, .bon-error, .alert, .cu, .ac, [data-sin-recoger]';

function procesar(p) {
  if (p.dataset.mvLargo) return;
  if (p.closest(SALTAR) || p.querySelector('input, button, select, textarea')) { p.dataset.mvLargo = 'no'; return; }
  const txt = (p.textContent || '').replace(/\s+/g, ' ').trim();
  if (txt.length < MIN) return;                                    // puede crecer después: se revisa otra vez
  p.dataset.mvLargo = '1';
  p.classList.add('mv-largo');
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'mv-largo-btn'; b.textContent = 'Leer más'; b.setAttribute('aria-expanded', 'false');
  b.addEventListener('click', () => {
    const abierto = p.classList.toggle('mv-largo');
    b.textContent = abierto ? 'Leer más' : 'Leer menos'; b.setAttribute('aria-expanded', abierto ? 'false' : 'true');
  });
  p.after(b);
}

export function activarTextosLargos() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined' || typeof matchMedia !== 'function') return undefined;
  const mq = matchMedia(CEL);
  let raf = 0;
  const pasar = () => { raf = 0; if (!mq.matches) return; document.querySelectorAll('.main p').forEach(procesar); };
  const programar = () => { if (!raf) raf = requestAnimationFrame(pasar); };
  const mo = new MutationObserver(programar);
  mo.observe(document.body, { childList: true, subtree: true });
  programar();
  return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
}
