export const fmt$ = n => '$ ' + Math.round(Number(n) || 0).toLocaleString('es-CO');
export const fmtN = (n, d = 0) => (n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString('es-CO', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
export const fmtPct = n => (n == null || !Number.isFinite(Number(n)) ? '—' : `${Math.round(Number(n) * 100)} %`);
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export function fFecha(iso, conDia = false) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number), dt = new Date(Date.UTC(y, m - 1, d, 12));
  return `${conDia ? DIAS[dt.getUTCDay()] + ' ' : ''}${d} ${MESES[m - 1]}${conDia ? '' : ' ' + y}`;
}
export const numONull = v => (v === '' || v == null || !Number.isFinite(Number(String(v).replace(',', '.'))) ? null : Number(String(v).replace(',', '.')));
export const lineaTxt = n => (n == null ? 'Sin línea' : `Línea ${n}`);
export const FUENTE_CORTA = { individual: 'Tallos/h', linea: '% línea', formadores: '% formadores', empaque: '% empaque', general: 'General' };
export function valorRend(f) {
  if (f.rendValor == null) return '—';
  return ['linea', 'formadores', 'empaque'].includes(f.fuente) ? fmtPct(f.rendValor) : fmtN(f.rendValor);
}

/**
 * Guarda un cambio de una persona en un día (bon_dia_persona) y lo refleja al instante. Solo escribe las columnas indicadas:
 * las demás quedan como estaban. Si falla, deshace el cambio en pantalla y avisa.
 */
export async function guardarCambioDia({ D, t, actualizar }, fecha, id, cambios, columnas) {
  const { guardarDiaPersona } = await import('../../lib/bonificaciones/datos');
  const { avisar } = await import('../../lib/avisos');
  const k = `${fecha}|${id}`, previo = D.diaPersona.get(k) || { fecha, colaborador_id: id };
  const fila = { ...previo, ...cambios, fecha, colaborador_id: id };
  actualizar(prev => ({ ...prev, diaPersona: new Map(prev.diaPersona).set(k, fila) }));
  try { await guardarDiaPersona(t.id, [fila], columnas); return true; }
  catch (e) {
    actualizar(prev => ({ ...prev, diaPersona: new Map(prev.diaPersona).set(k, previo) }));
    avisar(/pareja/i.test(e?.message || '') ? 'Falta correr el SQL nuevo de Bonificaciones (columna «pareja»). Mientras tanto se usan las parejas de Líneas.' : (e.message || 'No se pudo guardar el cambio.'), 'error');
    return false;
  }
}
/** Nombre de la novedad para mostrar (A1 = vino y cobra). */
export const TIPO_ASIS = { A1: 'Vino (cobra)', AUS: 'Ausencia', INC: 'Incapacidad', LIC: 'Licencia', PERMISO: 'Permiso', NO: 'No vino', 'SIN MARCACIÓN': 'Sin marcación', RETIRO: 'Retiro' };
export const nombreTipo = k => TIPO_ASIS[k] || k;
