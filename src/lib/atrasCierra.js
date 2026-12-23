/**
 * v1.69.1 · EL BOTÓN «ATRÁS» DEL TELÉFONO CIERRA LA VENTANA ABIERTA (Android; y el gesto de volver en iPhone).
 * Antes, con una presentación, un visor o un panel abierto, «atrás» sacaba del módulo y la ventana quedaba a medias.
 * Al abrir se agrega una entrada al historial (misma dirección, no cambia la ruta); «atrás» la quita y cierra la ventana.
 * Si se cierra con la ✕, se quita esa entrada para que el historial quede como estaba. Varias ventanas una encima de otra
 * se cierran de la de arriba hacia abajo. Funciona igual con React.StrictMode (el pushState espera un instante y se cancela).
 */
import { useEffect, useRef } from 'react';

let pila = [];                                   // ventanas abiertas, de abajo hacia arriba

export function useAtrasCierra(activo, cerrar) {
  const ref = useRef(cerrar);
  ref.current = cerrar;
  useEffect(() => {
    if (!activo || typeof window === 'undefined' || !window.history?.pushState) return undefined;
    const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    let empujado = false, porAtras = false;
    const t = setTimeout(() => {
      try { window.history.pushState({ ...(window.history.state || {}), tmCapa: id }, ''); empujado = true; pila.push(id); } catch { /* sin historial */ }
    }, 0);
    const alVolver = () => {
      if (!empujado || porAtras) return;
      if (window.history.state?.tmCapa === id) return;          // se cerró una ventana de más arriba: esta sigue
      if (pila.at(-1) !== id) return;                            // no es la de arriba
      porAtras = true; pila = pila.filter(x => x !== id);
      ref.current?.();
    };
    window.addEventListener('popstate', alVolver);
    return () => {
      clearTimeout(t);
      window.removeEventListener('popstate', alVolver);
      if (empujado && !porAtras) {
        pila = pila.filter(x => x !== id);
        if (window.history.state?.tmCapa === id) { try { window.history.back(); } catch { /* nada */ } }
      }
    };
  }, [activo]);
}
