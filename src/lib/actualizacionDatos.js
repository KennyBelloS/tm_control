/**
 * v1.70.4 · ¿CUÁNDO SE ACTUALIZARON LOS DATOS? (franja del Dashboard)
 *  · Turno actual (boncheo): `rendimiento_actual.cargado_en` (SQL `supabase/MODIFICACIONES_BASE_PRINCIPAL.sql`); si aún no existe
 *    esa columna, el aviso «Turno actual cargado» de `eventos_app` (no se repite si se sube otra vez la misma hora).
 *  · Clasificación: `clasificacion_cargas.cargado_en` (se pone en cada carga) y hasta qué hora llega (`corte_min`).
 *  · Histórico: el aviso «Histórico cargado» de `eventos_app` y la última fecha del histórico.
 * Nada de esto cambia datos: solo lee. Si una tabla no existe, ese dato queda en null (la franja dice «sin dato»).
 */
import { supabase } from './supabaseClient';

export async function leerActualizacion() {
  const r = { turno: null, clasificacion: null, historico: null };
  const [actual, eventos, clas] = await Promise.all([
    supabase.from('rendimiento_actual').select('cargado_en, fecha').order('cargado_en', { ascending: false }).limit(1).maybeSingle().then(x => x, () => ({ error: true })),
    supabase.from('eventos_app').select('tipo, fecha, creado_en').in('tipo', ['turno', 'clasificacion', 'historico']).order('creado_en', { ascending: false }).limit(40).then(x => x, () => ({ error: true })),
    supabase.from('clasificacion_cargas').select('fecha, corte_min, cargado_en').order('fecha', { ascending: false }).limit(1).maybeSingle().then(x => x, () => ({ error: true })),
  ]);
  if (!actual.error && actual.data?.cargado_en) r.turno = { en: actual.data.cargado_en, fecha: actual.data.fecha, exacto: true };
  const ev = !eventos.error ? eventos.data || [] : [];
  const primero = t => ev.find(e => e.tipo === t);
  if (!r.turno && primero('turno')) r.turno = { en: primero('turno').creado_en, fecha: primero('turno').fecha, exacto: false };
  if (!clas.error && clas.data) r.clasificacion = { en: clas.data.cargado_en, fecha: clas.data.fecha, corteMin: clas.data.corte_min };
  else if (primero('clasificacion')) r.clasificacion = { en: primero('clasificacion').creado_en, fecha: primero('clasificacion').fecha };
  if (primero('historico')) r.historico = { en: primero('historico').creado_en, fecha: primero('historico').fecha };
  return r;
}

const ZONA = 'America/Bogota';
export const horaCorta = iso => (iso ? new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: ZONA }).replace(/\s*a\.?\s*m\.?/i, ' a. m.').replace(/\s*p\.?\s*m\.?/i, ' p. m.') : '');
export const diaDe = iso => (iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: ZONA }) : '');
export const fechaCorta = f => { const [, m, d] = String(f || '').slice(0, 10).split('-'); return d ? `${d}/${m}` : ''; };
/** «hace 5 min», «hace 2 h», «ayer», «hace 3 días». */
export function hace(iso, ahora = Date.now()) {
  if (!iso) return '';
  const min = Math.max(0, Math.round((ahora - new Date(iso).getTime()) / 60000));
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60); if (h < 24) return `hace ${h} h${min % 60 && h < 3 ? ` ${min % 60} min` : ''}`;
  const d = Math.floor(h / 24); return d === 1 ? 'ayer' : `hace ${d} días`;
}
/** Minutos del día → «10:30 a. m.». */
export function minutosAHora(m) {
  if (m == null || !Number.isFinite(Number(m))) return '';
  const h = Math.floor(Number(m) / 60) % 24, mi = Number(m) % 60, h12 = h % 12 || 12;
  return `${h12}:${String(mi).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
