/**
 * CURVA DE APRENDIZAJE — datos. Con código: Personas + Histórico de rendimientos (+ las horas de hoy). Manual: tabla curva_manual
 * (si todavía no se corrió el SQL, los puntos manuales se guardan solo en este navegador y la pantalla lo avisa).
 */
import { supabase } from './supabaseClient';
import { getHistorico, getHorasPersonaHoy, getConfig } from './db';
import { agruparBoncheoPorDia } from './colaboradorCalculos';
import { puntosDia, puntosHora } from './curvaAprendizaje';

const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const restar = (iso, dias) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - dias); return d.toISOString().slice(0, 10); };
const sinTabla = e => ['42P01', 'PGRST205'].includes(e?.code) || /does not exist|schema cache|Could not find/i.test(e?.message || '');

/** Lo que la base sabe de una persona: un punto por día trabajado (último año), sus horas de hoy y la meta por hora. */
export async function cargarCurvaPersona(persona, { dias = 400 } = {}) {
  const hasta = hoyISO(), desde = restar(hasta, dias);
  const [filas, cfg, horas] = await Promise.all([
    getHistorico({ desde, hasta, colaboradorId: persona.id }),
    getConfig().catch(() => ({ metaHora: 470 })),
    getHorasPersonaHoy(persona.id).catch(() => [])
  ]);
  return { dia: puntosDia(agruparBoncheoPorDia(filas)), hora: puntosHora(horas), fechaHoras: horas[0]?.fecha || null, metaHora: cfg.metaHora || 470 };
}

/* ---------------- Puntos manuales ---------------- */
const LOCAL = 'tm_curva_manual';
const leerLocal = () => { try { const v = JSON.parse(localStorage.getItem(LOCAL)); return Array.isArray(v) ? v : []; } catch { return []; } };
const guardarLocal = l => { try { localStorage.setItem(LOCAL, JSON.stringify(l)); } catch { /* sin almacenamiento */ } };

/** { filas, enBase }: enBase=false si todavía no existe la tabla (se usan los guardados en este navegador). */
export async function listarManual() {
  const { data, error } = await supabase.from('curva_manual').select('id, persona_id, nombre, fecha, hora, tallos, horas, rend, nota').order('fecha', { ascending: true }).limit(5000);
  if (error) { if (sinTabla(error)) return { filas: leerLocal(), enBase: false }; throw error; }
  return { filas: data || [], enBase: true };
}
export async function agregarManual(reg) {
  const fila = { persona_id: reg.persona_id ?? null, nombre: reg.nombre, fecha: reg.fecha, hora: reg.hora || null, tallos: reg.tallos ?? null, horas: reg.horas ?? null, rend: reg.rend, nota: reg.nota || null };
  const { error } = await supabase.from('curva_manual').insert(fila);
  if (!error) return { enBase: true };
  if (!sinTabla(error)) throw error;
  guardarLocal([...leerLocal(), { ...fila, id: `l${Date.now()}${Math.floor(Math.random() * 1e4)}` }]);
  return { enBase: false };
}
export async function borrarManual(id) {
  if (String(id).startsWith('l')) { guardarLocal(leerLocal().filter(f => f.id !== id)); return; }
  const { error } = await supabase.from('curva_manual').delete().eq('id', id);
  if (error) throw error;
}
/** Los puntos manuales que pertenecen a una persona (por id del catálogo o, si no está, por nombre). */
/** Nombre comparable: sin tildes, sin mayúsculas ni espacios de más («  JOSÉ  Pérez » = «jose perez»). */
export const normNombre = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const manualDe = (filas, { id = null, nombre = '' }) => filas.filter(f => (id != null && f.persona_id === id) || (f.persona_id == null && normNombre(f.nombre) === normNombre(nombre)));
/** Pasa a una persona del catálogo (con su código) los puntos que se guardaron solo con su nombre, y su «esperado» si lo tenía. → { n } puntos asociados. */
export async function asociarManual(nombre, persona) {
  const { filas } = await listarManual();
  const suyas = filas.filter(f => f.persona_id == null && normNombre(f.nombre) === normNombre(nombre));
  const ids = suyas.filter(f => !String(f.id).startsWith('l')).map(f => f.id), locales = suyas.filter(f => String(f.id).startsWith('l')).map(f => f.id);
  if (ids.length) { const { error } = await supabase.from('curva_manual').update({ persona_id: persona.id, nombre: persona.nombre }).in('id', ids); if (error) throw error; }
  if (locales.length) guardarLocal(leerLocal().map(f => (locales.includes(f.id) ? { ...f, persona_id: persona.id, nombre: persona.nombre } : f)));
  // lo esperado que se había puesto con el nombre pasa al código (si el código no tenía uno propio)
  try {
    const porNombre = { nombre }, antes = await leerEsperado(claveSujeto(porNombre)), ya = await leerEsperado(claveSujeto(persona));
    if (antes.reg && !ya.reg) await guardarEsperado(persona, { esperado: antes.reg.esperado, fecha_objetivo: antes.reg.fecha_objetivo });
    if (antes.reg) await quitarEsperado(porNombre);
  } catch { /* lo esperado es opcional: los puntos ya quedaron asociados */ }
  return { n: suyas.length };
}
export const nombresManuales = filas => [...new Set(filas.filter(f => f.persona_id == null).map(f => f.nombre))].sort((a, b) => a.localeCompare(b));

/** Todo el equipo junto, un punto por día (tallos ÷ horas de todas las personas ese día): sirve para comparar a una persona contra el promedio. */
export async function cargarCurvaEquipo({ dias = 400 } = {}) {
  const hasta = hoyISO(), desde = restar(hasta, dias);
  const filas = await getHistorico({ desde, hasta });
  return puntosDia(agruparBoncheoPorDia(filas));
}

/* ---------------- Lo que se espera de una persona (tabla curva_esperado; sin ella, solo en este navegador) ---------------- */
const LOCAL_ESP = 'tm_curva_esperado';
const leerLocalEsp = () => { try { const v = JSON.parse(localStorage.getItem(LOCAL_ESP)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const guardarLocalEsp = o => { try { localStorage.setItem(LOCAL_ESP, JSON.stringify(o)); } catch { /* sin almacenamiento */ } };
/** Clave de la persona: su código si está en el catálogo, o su nombre si se escribió a mano. */
export const claveSujeto = s => (s?.id != null ? `p:${s.id}` : `n:${String(s?.nombre || '').trim().toLowerCase()}`);
/** → { reg: {esperado, fecha_objetivo} | null, enBase } */
export async function leerEsperado(clave) {
  const { data, error } = await supabase.from('curva_esperado').select('clave, esperado, fecha_objetivo').eq('clave', clave).maybeSingle();
  if (error) { if (sinTabla(error)) return { reg: leerLocalEsp()[clave] || null, enBase: false }; throw error; }
  return { reg: data ? { esperado: Number(data.esperado), fecha_objetivo: data.fecha_objetivo || null } : null, enBase: true };
}
export async function guardarEsperado(sujeto, { esperado, fecha_objetivo }) {
  const clave = claveSujeto(sujeto), fila = { clave, persona_id: sujeto.id ?? null, nombre: sujeto.nombre, esperado, fecha_objetivo: fecha_objetivo || null, actualizado_en: new Date().toISOString() };
  const { error } = await supabase.from('curva_esperado').upsert(fila, { onConflict: 'clave' });
  if (!error) return { enBase: true };
  if (!sinTabla(error)) throw error;
  guardarLocalEsp({ ...leerLocalEsp(), [clave]: { esperado, fecha_objetivo: fecha_objetivo || null } });
  return { enBase: false };
}
export async function quitarEsperado(sujeto) {
  const clave = claveSujeto(sujeto);
  const { error } = await supabase.from('curva_esperado').delete().eq('clave', clave);
  if (error && !sinTabla(error)) throw error;
  const l = leerLocalEsp(); delete l[clave]; guardarLocalEsp(l);
}
