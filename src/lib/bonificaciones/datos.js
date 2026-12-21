/**
 * BONIFICACIONES — lectura y escritura en Supabase (tablas bon_*) y lectura de lo que la app YA tiene
 * (rendimiento de boncheo, parejas clasificador-bonchador, línea del día, tallos por línea, meta del día). Nada se digita dos veces.
 * Todo se lee por páginas de 1.000 (Supabase entrega máximo 1.000 filas por consulta).
 */
import { supabase } from '../supabaseClient';
import { bon } from './baseBon';
import { getHistorico } from '../db';
import { numeroDeLinea } from '../lineas';
import { normalizarParametros, parametrosPorDefecto, normalizarRol } from './parametros.js';
import { clave, rangoFechas } from './calculo.js';
import { mensajeConexionBon } from '../temporada';

async function paginar(construir, tam = 1000) {
  const out = [];
  for (let desde = 0; desde < 200000; desde += tam) {
    const { data, error } = await construir().range(desde, desde + tam - 1);
    if (error) throw error;
    out.push(...(data || []));
    if (!data || data.length < tam) break;
  }
  return out;
}
const opcional = async (prom, vacio = []) => { try { return await prom; } catch { return vacio; } };
export const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function amigable(e) {
  const c = mensajeConexionBon(e); if (c) { const x = new Error(c); x.sinBase = true; return x; }
  if (/row-level security|permission denied|42501/i.test(e?.message || '')) return new Error('Tu usuario no tiene permiso para Bonificaciones (solo Administrador e Ingeniero).');
  return e instanceof Error ? e : new Error(e?.message || 'No se pudo completar la operación.');
}

/** Lee TODO lo de una temporada y lo de la app para sus fechas (hasta hoy). */
export async function cargarTemporada(t, { alAvanzar } = {}) {
  try {
    const id = t.id, fin = t.fin < hoyISO() ? t.fin : hoyISO();
    const fechasApp = rangoFechas(t.inicio, fin);
    const [par, personas, diaPersona, dia, diaLinea, cortes] = await Promise.all([
      bon.from('bon_parametros').select('parametros').eq('temporada_id', id).maybeSingle(),
      paginar(() => bon.from('bon_personas').select('*').eq('temporada_id', id).order('nombre').order('colaborador_id')),
      leerDiaPersona(id),
      paginar(() => bon.from('bon_dia').select('*').eq('temporada_id', id).order('fecha')),
      paginar(() => bon.from('bon_dia_linea').select('*').eq('temporada_id', id).order('fecha').order('linea')),
      paginar(() => bon.from('bon_cortes').select('*').eq('temporada_id', id).order('hasta').order('id'))
    ]);
    if (par.error) throw par.error;
    alAvanzar?.('Leyendo lo que ya tiene la app…');
    const app = await cargarDatosApp(t.inicio, fin, fechasApp, alAvanzar);
    return {
      temporada: t,
      sinColumnaPareja: diaPersona.sinPareja === true,
      parametrosGuardados: !!par.data,
      params: normalizarParametros(par.data?.parametros),
      personas,
      diaPersona: new Map(diaPersona.map(r => [clave(r.fecha, Number(r.colaborador_id)), r])),
      dia: new Map(dia.map(r => [r.fecha, r])),
      diaLinea: new Map(diaLinea.map(r => [clave(r.fecha, Number(r.linea)), r])),
      cortes,
      app
    };
  } catch (e) { throw amigable(e); }
}

/** bon_dia_persona con la columna «pareja» (v1.46). Si todavía no se corrió el SQL nuevo, se lee sin ella y se avisa en la pestaña Parejas. */
async function leerDiaPersona(id) {
  const cols = 'fecha, colaborador_id, asistencia, marcacion, horas, calidad, rol, linea, rend, nota';
  try { return await paginar(() => bon.from('bon_dia_persona').select(cols + ', pareja').eq('temporada_id', id).order('fecha').order('colaborador_id')); }
  catch (e) {
    if (!/pareja|column|42703|PGRST204/i.test(`${e?.code || ''} ${e?.message || ''}`)) throw e;
    const filas = await paginar(() => bon.from('bon_dia_persona').select(cols).eq('temporada_id', id).order('fecha').order('colaborador_id'));
    filas.sinPareja = true; return filas;
  }
}

/** Lo que la app ya sabe de esas fechas. Cada fuente es opcional: si una tabla no existe, simplemente no aporta. */
export async function cargarDatosApp(desde, hasta, fechas, alAvanzar) {
  const app = { rend: new Map(), pares: new Map(), lineaApp: new Map(), clasif: new Map(), clasifDia: new Map(), metaDia: new Map(), nombres: new Map(), inactivos: new Map(), catalogo: new Map() };
  if (!fechas.length) return app;
  // Rendimiento de boncheo: día por día con la MISMA regla del módulo Rendimientos (descansos y tiempo no productivo incluidos)
  let hechos = 0;
  const cola = [...fechas];
  const trabajador = async () => {
    while (cola.length) {
      const f = cola.shift();
      const filas = await opcional(getHistorico({ fecha: f }));
      for (const r of filas) { app.rend.set(clave(r.fecha, Number(r.colaborador_id)), Number(r.rendimiento) || 0); if (r.colaborador) app.nombres.set(Number(r.colaborador_id), r.colaborador); }
      hechos++; alAvanzar?.(`Rendimientos: ${hechos} de ${fechas.length} días`);
    }
  };
  await Promise.all([trabajador(), trabajador(), trabajador(), trabajador()]);
  const [pares, asig, clasif, metas, catalogo] = await Promise.all([
    opcional(paginar(() => supabase.from('asignaciones_clasificador').select('fecha, clasificador_id, bonchador_id').gte('fecha', desde).lte('fecha', hasta).order('fecha').order('clasificador_id'))),
    opcional(paginar(() => supabase.from('asignaciones_diarias').select('fecha, colaborador_id, linea_id, lineas(nombre)').gte('fecha', desde).lte('fecha', hasta).order('fecha').order('colaborador_id'))),
    opcional(paginar(() => supabase.from('clasificacion_historico').select('fecha, linea, total_tallos').gte('fecha', desde).lte('fecha', hasta).order('fecha').order('linea'))),
    opcional(paginar(() => supabase.from('metas_diarias').select('fecha, meta_tallos').gte('fecha', desde).lte('fecha', hasta).order('fecha'))),
    // Catálogo de Personas: quién está inactivo (y desde cuándo) para retirarlo solo de la temporada, como hacía la hoja ACTIVO4
    opcional(paginar(() => supabase.from('personas').select('id, nombre, rol, activo, inactivo_desde').order('id')), null).then(r => r ?? opcional(paginar(() => supabase.from('personas').select('id, nombre, rol, activo').order('id'))))
  ]);
  for (const p of catalogo || []) {
    app.catalogo.set(Number(p.id), { nombre: p.nombre, rol: p.rol, activo: p.activo !== false, desde: p.inactivo_desde || null });
    if (p.activo === false) app.inactivos.set(Number(p.id), { desde: p.inactivo_desde || null });
    if (p.nombre && !app.nombres.has(Number(p.id))) app.nombres.set(Number(p.id), p.nombre);
  }
  for (const p of pares) app.pares.set(clave(p.fecha, Number(p.clasificador_id)), Number(p.bonchador_id));
  for (const a of asig) { const n = numeroDeLinea(a.lineas?.nombre); if (n != null) app.lineaApp.set(clave(a.fecha, Number(a.colaborador_id)), Number(n)); }
  for (const c of clasif) { const n = Number(c.linea); app.clasif.set(clave(c.fecha, n), Number(c.total_tallos) || 0); app.clasifDia.set(c.fecha, (app.clasifDia.get(c.fecha) || 0) + (Number(c.total_tallos) || 0)); }
  for (const m of metas) app.metaDia.set(m.fecha, Number(m.meta_tallos));
  return app;
}

/* ---------------- Escritura ---------------- */
async function enLotes(filas, fn, tam = 500) { for (let i = 0; i < filas.length; i += tam) await fn(filas.slice(i, i + tam)); }

export async function asegurarParametros(temporadaId) {
  const { data, error } = await bon.from('bon_parametros').select('temporada_id').eq('temporada_id', temporadaId).maybeSingle();
  if (error) throw amigable(error);
  if (!data) { const { error: e2 } = await bon.from('bon_parametros').insert({ temporada_id: temporadaId, parametros: parametrosPorDefecto() }); if (e2) throw amigable(e2); }
}
export async function guardarParametros(temporadaId, parametros) {
  const { error } = await bon.from('bon_parametros').upsert({ temporada_id: temporadaId, parametros }, { onConflict: 'temporada_id' });
  if (error) throw amigable(error);
}

const CAMPOS_PERSONA = ['nombre', 'documento', 'fecha_ingreso', 'area', 'estado', 'rol', 'linea', 'restriccion', 'activo', 'fecha_retiro', 'nota'];
export function limpiarPersona(p, temporadaId) {
  const fila = { temporada_id: temporadaId, colaborador_id: Number(p.colaborador_id) };
  for (const k of CAMPOS_PERSONA) fila[k] = p[k] === undefined || p[k] === '' ? null : p[k];
  fila.nombre = String(fila.nombre || '').trim().slice(0, 160) || `Código ${fila.colaborador_id}`;
  fila.estado = fila.estado === 'NUEVO' ? 'NUEVO' : 'ANTIGUO';
  fila.rol = fila.rol ? normalizarRol(fila.rol) : null;
  fila.linea = fila.linea == null || fila.linea === '' ? null : Number(fila.linea);
  fila.restriccion = !!fila.restriccion; fila.activo = fila.activo !== false;
  return fila;
}
export async function guardarPersonas(temporadaId, personas) {
  try { await enLotes(personas.map(p => limpiarPersona(p, temporadaId)), async lote => { const { error } = await bon.from('bon_personas').upsert(lote, { onConflict: 'temporada_id,colaborador_id' }); if (error) throw error; }); }
  catch (e) { throw amigable(e); }
}
export async function quitarPersona(temporadaId, colaboradorId) {
  const { error } = await bon.from('bon_personas').delete().eq('temporada_id', temporadaId).eq('colaborador_id', colaboradorId);
  if (error) throw amigable(error);
}

/** Guarda columnas de bon_dia_persona. Todas las filas del lote llevan las mismas columnas (así no se borran las otras). */
export async function guardarDiaPersona(temporadaId, filas, columnas) {
  const lim = filas.map(f => { const o = { temporada_id: temporadaId, fecha: f.fecha, colaborador_id: Number(f.colaborador_id) }; for (const c of columnas) o[c] = f[c] ?? null; return o; });
  try { await enLotes(lim, async lote => { const { error } = await bon.from('bon_dia_persona').upsert(lote, { onConflict: 'temporada_id,fecha,colaborador_id' }); if (error) throw error; }); }
  catch (e) { throw amigable(e); }
}
/** Antes de volver a subir un archivo de esos días: deja en blanco SOLO esas columnas de esas fechas (lo demás se conserva). */
export async function limpiarColumnas(temporadaId, fechas, columnas) {
  if (!fechas.length) return;
  const cambio = Object.fromEntries(columnas.map(c => [c, null]));
  for (let i = 0; i < fechas.length; i += 50) {
    const { error } = await bon.from('bon_dia_persona').update(cambio).eq('temporada_id', temporadaId).in('fecha', fechas.slice(i, i + 50));
    if (error) throw amigable(error);
  }
}
export async function guardarDia(temporadaId, fecha, campos) {
  const { error } = await bon.from('bon_dia').upsert({ temporada_id: temporadaId, fecha, ...campos }, { onConflict: 'temporada_id,fecha' });
  if (error) throw amigable(error);
}
export async function guardarDiaLineas(temporadaId, filas) {
  const lim = filas.map(f => ({ temporada_id: temporadaId, fecha: f.fecha, linea: Number(f.linea), meta: f.meta ?? null, dato: f.dato ?? null, meta_formadores: f.meta_formadores ?? null, dato_formadores: f.dato_formadores ?? null }));
  const { error } = await bon.from('bon_dia_linea').upsert(lim, { onConflict: 'temporada_id,fecha,linea' });
  if (error) throw amigable(error);
}
export async function crearCorte(temporadaId, { nombre, hasta, total, personas, detalle }) {
  const { data, error } = await bon.from('bon_cortes').insert({ temporada_id: temporadaId, nombre: String(nombre).slice(0, 80), hasta, total: Math.round(total * 100) / 100, personas, detalle }).select().single();
  if (error) throw amigable(error);
  return data;
}
export async function borrarCorte(id) {
  const { error } = await bon.from('bon_cortes').delete().eq('id', id);
  if (error) throw amigable(error);
}
/** Libera espacio al terminar: borra lo diario de la temporada (personas, días, líneas). Parámetros y cortes de pago se conservan. */
export async function vaciarDiarioTemporada(temporadaId, clave) {
  for (const t of ['bon_dia_persona', 'bon_dia_linea', 'bon_dia', 'bon_personas']) {
    const { error } = await bon.from(t).delete().eq('temporada_id', temporadaId);   // v1.56.3: pide la clave
    if (error) throw amigable(error);
  }
}
/** Catálogo de Personas de la app (para sumar a la temporada sin escribir nombres). */
export async function personasDeLaApp() {
  try { return await paginar(() => supabase.from('personas').select('id, nombre, rol, activo').order('nombre').order('id')); }   // todas, no solo las primeras 1.000
  catch (e) { throw amigable(e); }
}
