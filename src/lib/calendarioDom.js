/**
 * Calendario propio para TODA la app: cada <input type="date"> se esconde (sigue ahí: guarda el valor, la validación y los eventos de React)
 * y, a su lado, aparece un botón con la fecha escrita en español. Al tocarlo se abre <CalendarioGlobal/>, que al elegir escribe el valor
 * en el input y dispara los mismos eventos «input» y «change» que el selector del navegador. Mismo formato (AAAA-MM-DD) y mismas reglas (min, max, required, disabled).
 */
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const etiquetaFecha = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${+m[3]} ${MES[+m[2] - 1]} ${m[1]}` : null; };
const botones = new WeakMap();

/** Escribe un valor en un input controlado por React (setter nativo + eventos que React escucha). */
export function ponerValor(inp, iso) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  set.call(inp, iso);
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.dispatchEvent(new Event('change', { bubbles: true }));
}

function textoAria(inp) {
  const prop = inp.getAttribute('aria-label') || inp.title; if (prop) return prop;
  const grupo = inp.closest('.form-group, label, div'); const et = grupo?.querySelector('label'); return et ? `${et.textContent.trim()}: elegir fecha` : 'Elegir fecha';
}
function sincronizar(inp, btn) {
  const t = etiquetaFecha(inp.value);
  const txt = btn.querySelector('.fecha-txt');
  if (btn.dataset.v !== inp.value) { btn.dataset.v = inp.value; txt.textContent = t || (inp.getAttribute('placeholder') || 'Elegir fecha'); btn.classList.toggle('vacia', !t); }
  if (btn.disabled !== inp.disabled) btn.disabled = inp.disabled;
  if (inp.required) btn.setAttribute('aria-required', 'true');
}
function preparar(inp) {
  let btn = botones.get(inp);
  if (!btn) {
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fecha-btn';
    btn.innerHTML = '<i class="fa-regular fa-calendar" aria-hidden="true"></i><span class="fecha-txt"></span><i class="fa-solid fa-chevron-down fecha-flecha" aria-hidden="true"></i>';
    btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-label', textoAria(inp));
    btn.addEventListener('click', () => window.dispatchEvent(new CustomEvent('tm:calendario', { detail: { inp, btn } })));
    botones.set(inp, btn); inp.dataset.calendario = '1'; inp.tabIndex = -1; inp.classList.add('fecha-nativa');
    // Si alguien enfoca el input escondido (p. ej. el aviso de «campo obligatorio»), se abre el calendario
    inp.addEventListener('focus', () => { if (document.activeElement === inp) btn.focus(); });
  }
  if (inp.parentNode && inp.nextElementSibling !== btn) inp.insertAdjacentElement('afterend', btn);
  sincronizar(inp, btn);
}
export function activarCalendarios() {
  const todos = () => document.querySelectorAll('input[type="date"]');
  const pasada = () => {
    todos().forEach(preparar);
    document.querySelectorAll('.fecha-btn').forEach(b => { const prev = b.previousElementSibling; if (!prev || prev.type !== 'date' || botones.get(prev) !== b) b.remove(); });   // el input se fue: se va su botón
  };
  let raf = 0; const pedir = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; pasada(); }); };
  const obs = new MutationObserver(pedir); obs.observe(document.body, { childList: true, subtree: true });
  const reloj = setInterval(() => { if (!document.hidden) todos().forEach(i => { const b = botones.get(i); if (b) sincronizar(i, b); }); }, 300);   // React cambia el valor sin avisar: se refleja en el botón
  pasada();
  return () => { obs.disconnect(); clearInterval(reloj); if (raf) cancelAnimationFrame(raf); document.querySelectorAll('.fecha-btn').forEach(b => b.remove()); todos().forEach(i => { i.classList.remove('fecha-nativa'); i.tabIndex = 0; delete i.dataset.calendario; botones.delete(i); }); };
}
