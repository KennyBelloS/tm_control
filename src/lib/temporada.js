/**
 * TEMPORADA DE BONIFICACIONES (liviano: se usa en el arranque, sin librerías pesadas).
 *  - Si hay una temporada ACTIVA (se activa en Configuración), aparece el módulo Bonificaciones y la app entra en «modo rendimiento»:
 *    se apagan los adornos que cuestan (aurora, ambiente, entradas 3D…) porque en temporada se mueven muchos más datos.
 *  - Se recuerda en el navegador (tm_temporada) para que el menú y el modo rendimiento salgan bien desde el primer instante.
 */
import { useEffect, useState } from 'react';
import { bon } from './bonificaciones/baseBon';

const CLAVE = 'tm_temporada';
const EVENTO = 'tm-temporada';

export function leerTemporadaGuardada() {
  try { const t = JSON.parse(localStorage.getItem(CLAVE) || 'null'); return t && t.id && t.inicio && t.fin ? t : null; } catch { return null; }
}
export function aplicarModoRendimiento(t = leerTemporadaGuardada()) {
  if (typeof document === 'undefined') return;
  const h = document.documentElement;
  if (t) h.dataset.modoRendimiento = '1'; else delete h.dataset.modoRendimiento;
}
function recordar(t) {
  try { if (t) localStorage.setItem(CLAVE, JSON.stringify({ id: t.id, nombre: t.nombre, inicio: t.inicio, fin: t.fin })); else localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
  aplicarModoRendimiento(t);
  try { window.dispatchEvent(new CustomEvent(EVENTO, { detail: t })); } catch { /* sin ventana */ }
}

/** Pregunta a la base cuál es la temporada activa. Si la tabla aún no existe (falta el SQL) o no hay conexión, no cambia lo recordado. */
export async function refrescarTemporada() {
  try {
    const { data, error } = await bon.from('bon_temporadas').select('id, nombre, inicio, fin, activa').eq('activa', true).limit(1);
    if (error) { if (error.code !== 'RED' && error.code !== '401' && (faltaSqlBonificaciones(error) || ['SIN_BASE', 'SIN_API', 'SIN_CONEXION', 'LLAVE', '503', '42501'].includes(error.code))) recordar(null); return leerTemporadaGuardada(); }
    const t = data?.[0] || null;
    recordar(t);
    return t;
  } catch { return leerTemporadaGuardada(); }
}

/** { temporada, refrescar } — se actualiza sola cuando se activa o se cierra (en esta pestaña o al volver a la app). */
export function useTemporada() {
  const [t, setT] = useState(leerTemporadaGuardada);
  useEffect(() => {
    const f = e => setT(e.detail ?? leerTemporadaGuardada());
    window.addEventListener(EVENTO, f);
    return () => window.removeEventListener(EVENTO, f);
  }, []);
  return { temporada: t, refrescar: refrescarTemporada };
}

/** (Administrador) Activa una temporada nueva o una ya creada. Solo puede haber una activa: las demás se apagan antes. */
export async function activarTemporada({ id = null, nombre, inicio, fin }) {
  const nom = String(nombre || '').trim().slice(0, 80);
  if (!nom) throw new Error('Escribe el nombre de la temporada (por ejemplo «Día de la Madre 2027»).');
  if (!inicio || !fin || fin < inicio) throw new Error('Revisa las fechas: el fin no puede ser antes del inicio.');
  if ((Date.parse(fin) - Date.parse(inicio)) / 864e5 > 120) throw new Error('Una temporada no puede durar más de 120 días.');
  const { error: e1 } = await bon.from('bon_temporadas').update({ activa: false }).eq('activa', true);
  if (e1) throw traducir(e1);
  let fila;
  if (id) {
    const { data, error } = await bon.from('bon_temporadas').update({ nombre: nom, inicio, fin, activa: true, cerrada_en: null }).eq('id', id).select().single();
    if (error) throw traducir(error); fila = data;
  } else {
    const { data, error } = await bon.from('bon_temporadas').insert({ nombre: nom, inicio, fin, activa: true }).select().single();
    if (error) throw traducir(error); fila = data;
  }
  recordar(fila);
  return fila;
}
/** (Administrador) Cambia nombre o fechas de la temporada activa sin apagarla. */
export async function editarTemporada(id, { nombre, inicio, fin }) {
  if (!inicio || !fin || fin < inicio) throw new Error('Revisa las fechas: el fin no puede ser antes del inicio.');
  const { data, error } = await bon.from('bon_temporadas').update({ nombre: String(nombre || '').trim().slice(0, 80), inicio, fin }).eq('id', id).select().single();
  if (error) throw traducir(error);
  if (data?.activa) recordar(data);
  return data;
}
/** (Administrador) Cierra la temporada: el módulo se oculta y la app sale del modo rendimiento. Los datos NO se borran. */
export async function cerrarTemporada(id) {
  const { error } = await bon.from('bon_temporadas').update({ activa: false, cerrada_en: new Date().toISOString() }).eq('id', id);
  if (error) throw traducir(error);
  recordar(null);
}
/** (Administrador) Elimina una temporada y TODO lo suyo (parámetros, personas, días, cortes). No se puede deshacer. */
export async function eliminarTemporada(id, clave) {
  const { error } = await bon.from('bon_temporadas').delete().eq('id', id).conClave(clave);   // v1.56.3: pide la clave y queda anotado
  if (error) throw traducir(error);
  const g = leerTemporadaGuardada();
  if (g && g.id === id) recordar(null);
}
export async function listarTemporadas() {
  const { data, error } = await bon.from('bon_temporadas').select('id, nombre, inicio, fin, activa, creado_en, cerrada_en').order('inicio', { ascending: false });
  if (error) throw traducir(error);
  return data || [];
}

export function faltaSqlBonificaciones(e) {
  const m = String(e?.message || e || '');
  return e?.code === '42P01' || e?.code === 'PGRST205' || /schema cache|does not exist|relation "?bon_/i.test(m);
}
/** Mensaje claro cuando la segunda base todavía no está conectada. */
export function mensajeConexionBon(e) {
  if (['SIN_BASE', 'SIN_CONEXION', 'LLAVE'].includes(e?.code)) return e.message || 'Falta conectar la base de datos de Bonificaciones (variables BON_SUPABASE_URL y BON_SUPABASE_SERVICE_ROLE_KEY en Vercel).';
  if (e?.code === 'SIN_API') return 'Falta subir esta versión a Vercel: la función /api/bonificaciones aún no existe en el servidor.';
  if (faltaSqlBonificaciones(e)) return 'Falta correr el SQL de Bonificaciones en la base de Bonificaciones (supabase/bonificaciones_base_aparte.sql).';
  return null;
}
function traducir(e) {
  const c = mensajeConexionBon(e); if (c) return new Error(c);
  if (/row-level security|permission|42501/i.test(e?.message || '') || e?.code === '42501') return new Error('Solo el Administrador puede activar, cambiar o cerrar la temporada.');
  if (/bon_una_activa|duplicate key/i.test(e?.message || '')) return new Error('Ya hay otra temporada activa. Ciérrala primero.');
  return new Error(e?.message || 'No se pudo guardar la temporada.');
}
