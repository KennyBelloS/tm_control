import { useEffect, useState } from 'react';
import { fiestaDelDia, fiestaPorId } from './fiestas';
import { esPC } from './gama';
// (copia local: importarla de clasificacionCalculos arrastraba la librería de Excel al arranque)
export function fechaLocalISO(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Efectos visuales y festividades.
 *  - efectos: "alto" (todo), "suave" (pocos pétalos y aurora) o "apagado". Quien pide "reducir movimiento" en su sistema empieza en "apagado".
 *  - activo: ambiente festivo encendido o apagado (apagado por defecto: la app luce como siempre).
 *  - modo: "auto" (la festividad que toca hoy; si hoy no hay ninguna, se ve normal) o "manual" (la que se elija).
 * Todo se guarda en el navegador y se aplica a <html> con atributos que el CSS usa.
 */
const CLAVE = 'tm_efectos';
const reducirMovimiento = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const defecto = () => ({ activo: false, modo: 'auto', tema: 'halloween', efectos: reducirMovimiento() && !esPC() ? 'apagado' : 'alto' });          // en PC la rosa sale siempre (salvo que la persona apague los efectos a mano)

export function leerAjustesEfectos() {
  try {
    const j = JSON.parse(localStorage.getItem(CLAVE));
    const d = defecto();
    return {
      activo: typeof j?.activo === 'boolean' ? j.activo : d.activo,
      modo: j?.modo === 'manual' ? 'manual' : 'auto',
      tema: fiestaPorId(j?.tema) ? j.tema : d.tema,
      efectos: ['alto', 'suave', 'apagado'].includes(j?.efectos) ? j.efectos : d.efectos
    };
  } catch { return defecto(); }
}

/** La festividad que se ve ahora (o null si el ambiente festivo está apagado o hoy no toca ninguna). */
export function fiestaVigente(a = leerAjustesEfectos(), hoy = fechaLocalISO()) {
  if (!a.activo) return null;
  return a.modo === 'manual' ? fiestaPorId(a.tema) : fiestaDelDia(hoy);
}

/** Recuerda los colores de la festividad para que, al recargar, la pantalla de arranque (index.html + /tema-inicial.js) ya salga de ese color
    y no pase unos segundos en verde. Solo se guarda si el CSS ya los resolvió; sin festividad se borra. */
function guardarColoresPrearranque(f, a) {
  try {
    if (!f) { localStorage.removeItem('tm_fiesta_pre'); return; }
    const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
    const luz = v('--primary-light'), base = v('--primary'), osc = v('--primary-dark');
    if (!luz || !base || !osc) return;
    localStorage.setItem('tm_fiesta_pre', JSON.stringify({ id: f.id, a: `color-mix(in srgb, ${luz} 30%, ${base})`, b: base, c: osc, dia: a.modo === 'manual' ? '*' : fechaLocalISO() }));
  } catch { /* sin almacenamiento */ }
}

/** Pone en <html> los atributos que usa el CSS (data-fiesta, data-efectos) y el adorno del logo. */
export function aplicarAjustesEfectos() {
  const a = leerAjustesEfectos(), f = fiestaVigente(a), h = document.documentElement;
  if (f) { h.dataset.fiesta = f.id; h.style.setProperty('--fiesta-emoji', `"${f.emoji}"`); } else { delete h.dataset.fiesta; h.style.removeProperty('--fiesta-emoji'); }
  h.dataset.efectos = h.dataset.gama === 'baja' ? 'apagado' : a.efectos;       // equipo ligero: sin pétalos ni aurora
  guardarColoresPrearranque(f, a);
  window.dispatchEvent(new CustomEvent('tm-efectos', { detail: { ...a, fiesta: f } }));
  return a;
}

export function guardarAjustesEfectos(parcial) {
  const nuevo = { ...leerAjustesEfectos(), ...parcial };
  try { localStorage.setItem(CLAVE, JSON.stringify(nuevo)); } catch { /* sin almacenamiento */ }
  return aplicarAjustesEfectos();
}

/** Para los componentes: { ajustes, fiesta, cambiar(parcial) } y se actualiza solo cuando algo cambia. */
export function useEfectos() {
  const [ajustes, setAjustes] = useState(leerAjustesEfectos);
  useEffect(() => {
    const alCambiar = () => setAjustes(leerAjustesEfectos());
    window.addEventListener('tm-efectos', alCambiar);
    return () => window.removeEventListener('tm-efectos', alCambiar);
  }, []);
  return { ajustes, fiesta: fiestaVigente(ajustes), cambiar: guardarAjustesEfectos };
}

/** Abre el panel de "Efectos y festividades" (desde el menú de la persona, la paleta de comandos, etc.). */
export const abrirPanelEfectos = () => window.dispatchEvent(new Event('tm-abrir-efectos'));
