/* Presentación de la «mesa»: el valor 0 es un dato técnico (no existe una Mesa 0), así que nunca se muestra como mesa real.
   Solo afecta lo que se VE: no modifica registros ni totales. */
export const mesaVisible = m => {
  if (m === null || m === undefined || m === '') return null;
  const n = Number(m);
  return Number.isFinite(n) && n > 0 ? n : null;
};
export const mesaTexto = (m, vacio = '—') => { const v = mesaVisible(m); return v === null ? vacio : String(v); };
