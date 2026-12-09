/**
 * EMPAQUE — datos y cuentas. Todo vive en la SEGUNDA base (tablas emp_*), por /api/bonificaciones.
 * Horas trabajadas = (hora de salida − hora de entrada) − almuerzo (el mismo descanso de Configuración que usa el boncheo) − tiempos muertos.
 */
import { bon } from '../bonificaciones/baseBon';
import { minutosEntreBloque, minutosDescansoAplicable } from '../calculos';

export const ROLES_PERSONA = [['bonchador', 'Bonchador'], ['clasificador', 'Clasificador'], ['lider', 'Líder'], ['patinador', 'Patinador'], ['patinador_vof', 'Patinador VoF'], ['nacional', 'Nacional'],
  ['lider_empaque', 'Líder empaque'], ['lider_encapuche', 'Líder encapuche'], ['torre_control', 'Torre de control'], ['lider_verdes', 'Líder de verdes'], ['formador_empaque', 'Formador empaque'], ['formador_normal', 'Formador normal'],
  ['empacador', 'Empacador'], ['encapuchador', 'Encapuchador']];
export const ROL_PERSONA_LABEL = Object.fromEntries(ROLES_PERSONA);
/** Roles que producen: cuentan rendimiento de empaque. */
export const ROLES_PRODUCEN = ['empacador', 'encapuchador', 'lider_empaque', 'lider_encapuche', 'formador_empaque'];
export const TIPOS = [['empaque', 'Empaque', 'fules', 'fa-box'], ['encapuche', 'Encapuche', 'encapuchados', 'fa-boxes-stacked'], ['upc', 'UPC / LBON', 'pegados', 'fa-barcode']];
export const METAS_DEFECTO = { meta_empaque: 12, meta_encapuche: 140, meta_upc: 1000 };
export const META_DE = { empaque: 'meta_empaque', encapuche: 'meta_encapuche', upc: 'meta_upc' };

export const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hhmm = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const lanzar = r => { if (r.error) throw new Error(r.error.message || 'Error de Empaque'); return r.data; };
/** Por qué no se pudo leer una tabla nueva: 'sin-tabla' (falta el SQL), 'servidor' (Vercel tiene una versión anterior que no conoce la tabla) u 'otro'. */
export function problemaTabla(e) {
  if (!e) return null;
  const m = String(e.message || ''), c = String(e.code || '');
  if (['42P01', 'PGRST205'].includes(c) || /does not exist|schema cache|Could not find the table/i.test(m)) return { tipo: 'sin-tabla', mensaje: m };
  if (c === 'SIN_API' || /Consulta no permitida/i.test(m)) return { tipo: 'servidor', mensaje: m };
  return { tipo: 'otro', mensaje: m || 'No se pudo leer.' };
}
/** Mensaje claro si todavía no se corrió el SQL de Empaque. */
export function textoError(e) {
  const m = String(e?.message || e || '');
  return /emp_|schema cache|does not exist|PGRST205|42P01/i.test(m) && !/permiso/i.test(m) ? 'Falta correr el SQL de Empaque en la base de Bonificaciones (empaque_base_bonificaciones.sql).' : m;
}

export async function leerMetas() {
  const d = lanzar(await bon.from('emp_config').select('clave, valor').limit(50)) || [];
  const m = { ...METAS_DEFECTO };
  for (const r of d) if (r.clave in m && Number(r.valor) > 0) m[r.clave] = Number(r.valor);
  return m;
}
export async function guardarMeta(clave, valor) {
  if (!(clave in METAS_DEFECTO) || !(Number(valor) > 0)) throw new Error('La meta debe ser un número mayor que cero.');
  lanzar(await bon.from('emp_config').upsert([{ clave, valor: Number(valor), actualizado: new Date().toISOString() }], { onConflict: 'clave' }));
}

export async function leerRolesPersonas() {
  const d = lanzar(await bon.from('emp_persona').select('persona_id, rol').range(0, 999)) || [];
  return new Map(d.map(r => [Number(r.persona_id), r.rol]));
}
export async function guardarRolPersona(id, nombre, rol) {
  if (!rol) { lanzar(await bon.from('emp_persona').delete().eq('persona_id', id)); return; }
  lanzar(await bon.from('emp_persona').upsert([{ persona_id: id, nombre, rol, actualizado: new Date().toISOString() }], { onConflict: 'persona_id' }));
}
export async function guardarDiaPersona(fecha, id, nombre, cambios) {
  lanzar(await bon.from('emp_dia_persona').upsert([{ fecha, persona_id: id, nombre, ...cambios }], { onConflict: 'fecha,persona_id' }));
}

/** Todo lo de un día. */
export async function cargarDia(fecha) {
  const [dp, hs, tm, ca, ro, rp, rg] = await Promise.all([
    bon.from('emp_dia_persona').select('*').eq('fecha', fecha).range(0, 999),
    bon.from('emp_hora').select('*').eq('fecha', fecha).order('hora').order('id').range(0, 999),
    bon.from('emp_tiempo_muerto').select('*').eq('fecha', fecha).order('id').range(0, 999),
    bon.from('emp_calidad').select('*').eq('fecha', fecha).range(0, 999),
    leerRolesPersonas(),
    bon.from('emp_reporte').select('*').eq('fecha', fecha).range(0, 999),
    bon.from('emp_registro').select('*').eq('fecha', fecha).order('id').range(0, 1999)
  ]);
  // emp_reporte (Excel de empaque) es nuevo: si su tabla aún no existe en la base, el día se sigue viendo con lo demás
  return { fecha, diaPersona: lanzar(dp) || [], horas: lanzar(hs) || [], muertos: lanzar(tm) || [], calidad: lanzar(ca) || [], roles: ro, reporte: rp?.error ? [] : (rp?.data || []), problemaReporte: problemaTabla(rp?.error), registros: rg?.error ? [] : (rg?.data || []), problemaRegistro: problemaTabla(rg?.error) };
}

/** «Registrar rendimiento»: cantidad + tiempo (minutos, o de una hora a otra) de una persona en un tipo. */
export async function agregarRendimiento({ fecha, persona, tipo, cantidad, minutos, desde, hasta, orden }) {
  const fila = { fecha, persona_id: Number(persona.id), nombre: persona.nombre, tipo, cantidad: Number(cantidad), minutos: Math.round(Number(minutos)), desde: desde || null, hasta: hasta || null, orden: String(orden || '').trim().slice(0, 40) || null };
  if (!TIPOS.some(t => t[0] === tipo)) throw new Error('Elige qué hizo: empaque, encapuche o UPC.');
  if (!(fila.cantidad > 0)) throw new Error('Escribe una cantidad mayor que cero.');
  if (!(fila.minutos > 0 && fila.minutos <= 1440)) throw new Error('El tiempo debe estar entre 1 minuto y 24 horas.');
  return lanzar(await bon.from('emp_registro').insert([fila]).select('*'))?.[0];
}
export async function borrarRendimiento(id) { lanzar(await bon.from('emp_registro').delete().eq('id', id)); }
/** Minutos entre dos horas «hh:mm» (si la salida es menor, se entiende que pasó la medianoche). */
export function minutosEntre(desde, hasta) {
  const a = /^(\d{1,2}):(\d{2})$/.exec(desde || ''), b = /^(\d{1,2}):(\d{2})$/.exec(hasta || '');
  if (!a || !b) return 0;
  let m = (Number(b[1]) * 60 + Number(b[2])) - (Number(a[1]) * 60 + Number(a[2]));
  if (m < 0) m += 1440;
  return m;
}

export async function agregarRegistroHora({ fecha, persona, hora, tipo, orden, cantidad, usuario }) {
  const fila = { fecha, persona_id: persona.id, nombre: persona.nombre, hora: Number(hora), tipo, orden: String(orden || '').trim().slice(0, 40) || null, cantidad: Number(cantidad) };
  if (!(fila.cantidad > 0) || fila.hora < 0 || fila.hora > 23) throw new Error('Escribe una cantidad mayor que cero y una hora válida.');
  return lanzar(await bon.from('emp_hora').insert([fila]).select('*'))?.[0];
}
/** Varias personas de una vez (la hora completa): [{ persona, cantidad }] con la misma hora, tipo y orden. */
export async function agregarRegistrosHora({ fecha, hora, tipo, orden, filas }) {
  const o = String(orden || '').trim().slice(0, 40) || null;
  const datos = filas.filter(f => Number(f.cantidad) > 0).map(f => ({ fecha, persona_id: f.persona.id, nombre: f.persona.nombre, hora: Number(hora), tipo, orden: o, cantidad: Number(f.cantidad) }));
  if (!datos.length) throw new Error('Escribe la cantidad de al menos una persona.');
  return lanzar(await bon.from('emp_hora').insert(datos).select('*')) || [];
}
/** Personas que hacen trabajo de empaque (por su rol): el equipo que se anota cada hora. */
export const equipoEmpaque = (personas, roles) => personas.filter(p => p.activo !== false && ROLES_PRODUCEN.includes(roles.get(Number(p.id))));
/** Total por hora del día: [{ hora, empaque, encapuche, upc }] de la primera a la última hora con registros. */
export function totalesPorHora(D) {
  if (!D.horas.length) return [];
  const hs = D.horas.map(r => Number(r.hora)), a = Math.min(...hs), z = Math.max(...hs), out = [];
  for (let h = a; h <= z; h++) { const x = { hora: h, empaque: 0, encapuche: 0, upc: 0 }; D.horas.filter(r => Number(r.hora) === h).forEach(r => { x[r.tipo] += Number(r.cantidad || 0); }); out.push(x); }
  return out;
}
export async function cambiarRegistroHora(id, cambios) {
  const c = {};
  if (cambios.cantidad !== undefined) { c.cantidad = Number(cambios.cantidad); if (!(c.cantidad > 0)) throw new Error('La cantidad debe ser mayor que cero.'); }
  if (cambios.orden !== undefined) c.orden = String(cambios.orden || '').trim().slice(0, 40) || null;
  if (cambios.hora !== undefined) c.hora = Number(cambios.hora);
  if (cambios.tipo !== undefined) c.tipo = cambios.tipo;
  lanzar(await bon.from('emp_hora').update(c).eq('id', id));
}
export async function borrarRegistroHora(id) { lanzar(await bon.from('emp_hora').delete().eq('id', id)); }
export async function agregarTiempoMuerto({ fecha, persona, hora, minutos }) {
  const m = Math.round(Number(minutos));
  if (!(m > 0 && m <= 720)) throw new Error('Los minutos deben estar entre 1 y 720.');
  return lanzar(await bon.from('emp_tiempo_muerto').insert([{ fecha, persona_id: persona.id, nombre: persona.nombre, hora: hora === '' || hora == null ? null : Number(hora), minutos: m }]).select('*'))?.[0];
}
export async function cambiarTiempoMuerto(id, minutos) {
  const m = Math.round(Number(minutos));
  if (!(m > 0 && m <= 720)) throw new Error('Los minutos deben estar entre 1 y 720.');
  lanzar(await bon.from('emp_tiempo_muerto').update({ minutos: m }).eq('id', id));
}
export async function borrarTiempoMuerto(id) { lanzar(await bon.from('emp_tiempo_muerto').delete().eq('id', id)); }

/**
 * Cuenta de cada persona del día: rol del día, cantidades por tipo, horas trabajadas y rendimiento contra la meta de cada tipo.
 * `personas` = catálogo [{id, nombre, codigo_empleado}], `cfg` = configuración (hora de entrada/salida por defecto y descansos).
 */
export function resumenDia(D, personas, metas, cfg, hoy = hoyISO()) {
  const porId = new Map(personas.map(p => [Number(p.id), p]));
  const ids = new Set();
  D.horas.forEach(r => ids.add(Number(r.persona_id))); D.muertos.forEach(r => ids.add(Number(r.persona_id)));
  D.diaPersona.forEach(r => { if (r.hora_inicio || r.hora_fin) ids.add(Number(r.persona_id)); });
  const rep = new Map((D.reporte || []).map(r => [Number(r.persona_id), r]));   // Excel de empaque: fules y minutos trabajados ya medidos por el sistema
  rep.forEach((_, id) => ids.add(id));
  // «Registrar rendimiento»: cantidad y minutos propios de cada tipo (se suman los del día)
  const reg = new Map();
  for (const r of D.registros || []) { const id = Number(r.persona_id); ids.add(id); const m = reg.get(id) || {}; const t = m[r.tipo] || { cant: 0, min: 0, n: 0 }; t.cant += Number(r.cantidad || 0); t.min += Number(r.minutos || 0); t.n++; m[r.tipo] = t; reg.set(id, m); }
  const dpMap = new Map(D.diaPersona.map(r => [Number(r.persona_id), r]));
  const descansos = cfg?.descansosActivosActual === false ? [] : (cfg?.descansosActual || cfg?.descansos || []);
  const filas = [];
  for (const id of ids) {
    const p = porId.get(id) || { id, nombre: rep.get(id)?.nombre || (D.registros || []).find(r => Number(r.persona_id) === id)?.nombre || D.horas.find(r => Number(r.persona_id) === id)?.nombre || D.muertos.find(r => Number(r.persona_id) === id)?.nombre || `Persona ${id}` };
    const dp = dpMap.get(id) || {};
    const rol = dp.rol || D.roles.get(id) || null;
    const ini = dp.hora_inicio || cfg?.horaInicioDefault || '06:00';
    const fin = dp.hora_fin || (D.fecha === hoy ? hhmm() : (cfg?.horaFinDefault || '16:00'));
    const bruto = minutosEntreBloque(ini, fin), alm = minutosDescansoAplicable(ini, fin, descansos);
    const muerto = D.muertos.filter(r => Number(r.persona_id) === id).reduce((a, r) => a + Number(r.minutos || 0), 0);
    const x = rep.get(id), rg = reg.get(id) || {};
    const conHorario = !!(dp.hora_inicio || dp.hora_fin) || D.horas.some(r => Number(r.persona_id) === id);
    // tiempo y cantidad propios de cada tipo: lo del Excel (empaque) y lo de «Registrar rendimiento» se suman; ganan sobre el registro por hora de ese tipo
    const propio = {};
    for (const [t] of TIPOS) {
      const e = { cant: 0, min: 0, fuentes: [] };
      if (t === 'empaque' && x) { e.cant += Number(x.fules || 0); e.min += Number(x.minutos || 0); e.fuentes.push('excel'); }
      if (rg[t]) { e.cant += rg[t].cant; e.min += rg[t].min; e.fuentes.push('manual'); }
      if (e.fuentes.length) propio[t] = e;
    }
    const minPropios = Object.values(propio).reduce((a, e) => a + e.min, 0);
    const minutosGen = Math.max(0, bruto - alm - muerto);
    const minutos = !conHorario && minPropios > 0 ? minPropios : (x && Number(x.minutos) > 0 && !Object.keys(propio).some(t => t !== 'empaque') && !conHorario ? Number(x.minutos) : minutosGen);
    const horas = Math.round(minutos / 60 * 100) / 100;
    const cant = { empaque: 0, encapuche: 0, upc: 0 }, horasTipo = {}, fuente = {};
    D.horas.filter(r => Number(r.persona_id) === id).forEach(r => { cant[r.tipo] = (cant[r.tipo] || 0) + Number(r.cantidad || 0); });
    const rend = {}, pct = {};
    for (const [t] of TIPOS) {
      if (propio[t]) { cant[t] = propio[t].cant; horasTipo[t] = propio[t].min / 60; fuente[t] = propio[t].fuentes; }
      else { horasTipo[t] = horas; fuente[t] = cant[t] > 0 ? ['hora'] : []; }
      rend[t] = horasTipo[t] > 0 ? cant[t] / horasTipo[t] : 0;
      pct[t] = cant[t] > 0 && metas[META_DE[t]] > 0 ? rend[t] / metas[META_DE[t]] : null;
    }
    const cal = D.calidad.filter(r => Number(r.persona_id) === id);
    filas.push({ id, nombre: p.nombre, codigo: p.codigo_empleado || null, rol, inicio: ini, fin, horas, minutosMuertos: muerto, minutosAlmuerzo: alm, cant, rend, pct, calidad: cal.length ? cal.reduce((a, r) => a + Number(r.puntaje), 0) / cal.length : null, editadoRol: !!dp.rol, excel: x ? { fules: Number(x.fules || 0), minutos: Number(x.minutos || 0) } : null, horasTipo, fuente, manual: Object.keys(rg).length > 0 });
  }
  filas.sort((a, b) => (Math.max(...Object.values(b.pct).map(v => v || 0))) - (Math.max(...Object.values(a.pct).map(v => v || 0))) || a.nombre.localeCompare(b.nombre));
  return filas;
}
export const fmt = (n, d = 1) => (n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('es-CO', { maximumFractionDigits: d }));
