/**
 * FORMACIÓN — personas en sus días de formación (por defecto 9) con su formador, línea y proceso.
 * Tabla `bon_formacion` en la BASE DE BONIFICACIONES (supabase/formacion_bonificaciones.sql), por el servidor /api/bonificaciones como el resto de la temporada.
 *
 * Reglas (todas visibles en pantalla):
 *  · Días de formación = días hábiles desde la fecha de inicio (el domingo no cuenta). Día 1 = la fecha de inicio.
 *  · Lo esperado de cada día sale de la «Curva de aprendizaje» de Configuración: curva progresiva que el último día (9) llega al 80 % de la meta.
 *    Días después del último de la tabla: se usa el último (el «estándar de salida»).
 *  · v1.58.0 · BITÁCORA (bon_formacion_dia): qué hizo cada día, flor nacional o exportación y CÓDIGO TEMPORAL. Los días con código temporal,
 *    el rendimiento y las devoluciones de ese código se le cuentan a la persona en formación (solo aquí, en Formación; nada cambia en otros módulos).
 *    Flor automática: con rendimiento ese día = exportación; asistió sin rendimiento = nacional. Un día con bitácora «asistió» no cuenta como falta.
 *  · % de lo esperado = rendimiento real del día ÷ esperado de ese día.
 *  · Semáforo del último día trabajado: ≥110 % destacado · 90–110 % en camino · 75–90 % atención · <75 % en riesgo.
 *  · También queda «en riesgo» con 2 días seguidos bajo el 90 %, con 2 o más días hábiles sin registro, o si la proyección al último día no llega al 90 % del estándar.
 *  · Mientras está en formación, la persona NO cuenta en el Ranking ni en las alertas de bajo rendimiento (lib/db.js).
 *  · v1.66.0 · DOS FECHAS: «fecha de ingreso» (entró a la poscosecha) y «fecha de formación» (= fecha_inicio: pasa a flor de exportación).
 *    Con solo la de ingreso la persona queda en la etapa 'nacional': se ve con sus datos pero NO cuenta en Formación (ni seguimiento, ni curva, ni semáforo).
 *    Desde el ingreso tampoco cuenta en el Ranking ni en las alertas. Al ponerle la fecha de formación pasa a 'formacion' y desde ahí cuentan sus días y su rendimiento.
 */
import { bon } from './bonificaciones/baseBon';
import { nombreFestivo } from './festivosColombia';
import { paresDeClasificador, paresDeBonchador } from './clasificadores';
import * as CL from './clasificadorCalculos';
import { getHistorico } from './db';
import { agruparBoncheoPorDia } from './colaboradorCalculos';
import { puntosDia } from './curvaAprendizaje';
import { listarManual } from './curvaDatos';
import { leerCurva, CURVA_POR_DEFECTO } from './curvaParametros';
import { traerDevolucionesRango, emparejarConDevoluciones } from './devoluciones';

export const ESTADOS = { nacional: 'Flor nacional · aún no cuenta', formacion: 'En formación', aprobada: 'Aprobada', no_continua: 'No continúa', cancelada: 'Cancelada' };
export const PROCESOS = { boncheo: 'Boncheo', clasificacion: 'Clasificación' };
export const SEMAFORO = {
  destacado: { t: 'Destacado', icono: 'fa-star', orden: 4 },
  en_camino: { t: 'En camino', icono: 'fa-circle-check', orden: 3 },
  atencion: { t: 'Atención', icono: 'fa-triangle-exclamation', orden: 2 },
  riesgo: { t: 'En riesgo', icono: 'fa-circle-exclamation', orden: 1 },
  sin_datos: { t: 'Sin datos aún', icono: 'fa-hourglass-half', orden: 0 },
};

const sinTabla = e => ['42P01', 'PGRST205'].includes(e?.code) || /bon_formacion/.test(e?.message || '') && /does not exist|schema cache|Could not find/i.test(e?.message || '');
const sinBase = e => ['SIN_BASE', 'SIN_API', 'SIN_CONEXION', 'LLAVE', '503'].includes(e?.code);
export const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const aFecha = iso => new Date(`${String(iso).slice(0, 10)}T12:00:00Z`);
const aISO = d => d.toISOString().slice(0, 10);
export const fCorta = iso => { const [, m, d] = String(iso).slice(0, 10).split('-'); return `${d}/${m}`; };
export const fLarga = iso => { const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };

/** Las fechas de los días de formación (hábiles: sin domingo), del día 1 al día `n`. */
/**
 * Los días de formación: desde el inicio, sin domingos. v1.67.0 · Un FESTIVO tampoco es día de curva, salvo que la persona lo haya
 * trabajado (producción, pareja, código temporal o bitácora que diga que vino): `trabajadas` = Set de esas fechas.
 * Sin `trabajadas` (todavía sin datos) se saltan todos los festivos: el fin previsto queda igual o más tarde, nunca antes.
 */
export function fechasFormacion(inicio, n, trabajadas = null) {
  const out = []; const d = aFecha(inicio);
  for (let guarda = 0; out.length < n && guarda < 400; guarda++) {
    const iso = aISO(d);
    if (d.getUTCDay() !== 0 && (!nombreFestivo(iso) || trabajadas?.has(iso))) out.push(iso);
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}
export const finPrevisto = f => fechasFormacion(f.fecha_inicio, Number(f.dias) || 9).at(-1);
/** Días hábiles (sin domingo) entre dos fechas, contando las dos puntas. */
export function diasHabiles(desde, hasta) {
  if (!desde || !hasta || hasta < desde) return 0;
  let n = 0; const d = aFecha(desde), z = aFecha(hasta);
  while (d <= z) { if (d.getUTCDay() !== 0) n++; d.setUTCDate(d.getUTCDate() + 1); }
  return n;
}
const diaAntes = iso => { const d = aFecha(iso); d.setUTCDate(d.getUTCDate() - 1); return aISO(d); };
/** v1.66.0 · Lo de la etapa de flor nacional y la antigüedad desde el ingreso (para la lista de nacional y el detalle). */
export function datosIngreso(f, hoy = hoyISO()) {
  const ingreso = f.fecha_ingreso ? String(f.fecha_ingreso).slice(0, 10) : null;
  const formacion = f.fecha_inicio ? String(f.fecha_inicio).slice(0, 10) : null;
  const finNacional = formacion ? diaAntes(formacion) : (f.estado === 'nacional' ? hoy : (f.fecha_cierre ? String(f.fecha_cierre).slice(0, 10) : hoy));
  return {
    ingreso, formacion,
    diasDesdeIngreso: ingreso ? diasHabiles(ingreso, hoy) : null,           // días hábiles desde que entró (incluye hoy)
    diasNacional: ingreso ? diasHabiles(ingreso, finNacional < hoy ? finNacional : hoy) : null,
    calendario: ingreso ? Math.round((aFecha(hoy) - aFecha(ingreso)) / 864e5) : null,
  };
}
/** Período en que la persona estuvo (o está) en formación: del inicio al último día previsto o al cierre, lo que pase primero. */
export function periodoFormacion(f) {
  if (!f.fecha_inicio) { const desde = String(f.fecha_ingreso || hoyISO()).slice(0, 10); return { desde, hasta: f.estado === 'nacional' ? hoyISO() : String(f.fecha_cierre || desde).slice(0, 10) }; }
  const fin = finPrevisto(f);
  const hasta = f.estado !== 'formacion' && f.fecha_cierre && f.fecha_cierre < fin ? f.fecha_cierre : fin;
  return { desde: String(f.fecha_inicio).slice(0, 10), hasta };
}

/* ------------------------------ Base ------------------------------ */
export async function listarFormaciones() {
  const { data, error } = await bon.from('bon_formacion').select('*').order('fecha_inicio', { ascending: false }).limit(3000);
  if (error) { if (sinTabla(error)) return { filas: [], sinTabla: true }; throw new Error(sinBase(error) ? `No hay conexión con la base de Bonificaciones: ${error.message}` : error.message || 'No se pudo leer la formación.'); }
  return { filas: data || [], sinTabla: false };
}
function errorAmigable(error) {
  if (/fecha_ingreso|bon_formacion_estado_check|bon_formacion_fechas_check|null value in column "fecha_inicio"/i.test(error?.message || '')) return new Error('Falta preparar la base para la fecha de ingreso y la etapa de flor nacional: corre supabase/formacion_ingreso_bonificaciones.sql en la base de BONIFICACIONES.');
  if (/uq_bon_formacion_abierta|duplicate key/i.test(error?.message || '')) return new Error('Esa persona ya está abierta (en flor nacional o en formación). Ciérrala antes de empezar otra.');
  if (error?.code === '42501' || /row-level security/i.test(error?.message || '')) return new Error('Tu usuario no tiene permiso para cambiar la formación (solo quien puede editar).');
  if (sinTabla(error)) return new Error('Falta preparar la base: corre supabase/formacion_bonificaciones.sql en la base de BONIFICACIONES.');
  return error instanceof Error ? error : new Error(error?.message || 'No se pudo guardar.');
}
export async function crearFormacion(r) {
  const ingreso = r.fecha_ingreso || null, inicio = r.fecha_inicio || null;
  if (!ingreso && !inicio) throw new Error('Pon la fecha de ingreso o la fecha de formación.');
  if (ingreso && inicio && ingreso > inicio) throw new Error('La fecha de ingreso no puede ser después de la fecha de formación.');
  const fila = { estado: inicio ? 'formacion' : 'nacional', persona_id: Number(r.persona_id), formadora_id: r.formadora_id ? Number(r.formadora_id) : null, linea_id: r.linea_id ? Number(r.linea_id) : null, proceso: r.proceso || 'boncheo', fecha_ingreso: ingreso, fecha_inicio: inicio, dias: Number(r.dias) || 9, nota: r.nota || null };
  const { error } = await bon.from('bon_formacion').insert(fila);
  if (error) throw errorAmigable(error);
  olvidarPeriodos();
}
export async function actualizarFormacion(id, cambios) {
  const { error } = await bon.from('bon_formacion').update({ ...cambios, actualizado_en: new Date().toISOString() }).eq('id', id);
  if (error) throw errorAmigable(error);
  olvidarPeriodos();
}
export const cerrarFormacion = (id, estado, nota) => actualizarFormacion(id, { estado, fecha_cierre: hoyISO(), ...(nota != null ? { nota } : {}) });
/** v1.66.0 · Pasa a alguien de flor nacional a formación (exportación): desde esa fecha cuentan sus días y su rendimiento. */
export async function pasarAFormacion(f, fecha, dias) {
  if (!fecha) throw new Error('Pon la fecha de formación.');
  if (f.fecha_ingreso && fecha < String(f.fecha_ingreso).slice(0, 10)) throw new Error('La fecha de formación no puede ser antes del ingreso.');
  return actualizarFormacion(f.id, { estado: 'formacion', fecha_inicio: fecha, ...(dias ? { dias: Number(dias) } : {}) });
}
/** v1.68.0 · El grupo de una persona = el día que INGRESÓ (si no hay fecha de ingreso, el día que empezó la formación). */
export const grupoDe = f => String(f.fecha_ingreso || f.fecha_inicio || '').slice(0, 10);
export const reabrirFormacion = (id, f) => actualizarFormacion(id, { estado: f && !f.fecha_inicio ? 'nacional' : 'formacion', fecha_cierre: null });
export async function borrarFormacion(id) {
  const { error } = await bon.from('bon_formacion').delete().eq('id', id);
  if (error) throw errorAmigable(error);
  olvidarPeriodos();
}

/* ------------------------------ Bitácora diaria (v1.58.0) ------------------------------ */
const sinTablaDia = e => ['42P01', 'PGRST205'].includes(e?.code) || /bon_formacion_dia/.test(e?.message || '') && /does not exist|schema cache|Could not find/i.test(e?.message || '');
/** Bitácora de varias formaciones → { porFormacion: Map(id → Map(fecha → fila)), sinTabla }. */
export async function listarBitacora(ids) {
  const porFormacion = new Map();
  const lista = [...new Set((ids || []).map(Number))];
  for (let i = 0; i < lista.length; i += 200) {
    const { data, error } = await bon.from('bon_formacion_dia').select('*').in('formacion_id', lista.slice(i, i + 200)).order('fecha').limit(5000);
    if (error) { if (sinTablaDia(error)) return { porFormacion, sinTabla: true }; throw new Error(error.message || 'No se pudo leer la bitácora.'); }
    for (const r of data || []) { const m = porFormacion.get(Number(r.formacion_id)) || new Map(); m.set(String(r.fecha).slice(0, 10), r); porFormacion.set(Number(r.formacion_id), m); }
  }
  return { porFormacion, sinTabla: false };
}
/** Guarda (o actualiza) lo de un día. */
export async function guardarDia(r) {
  const n = v => (v === '' || v == null ? null : Math.max(0, Math.min(1000, Math.round(Number(v)) || 0)));
  const fila = {
    formacion_id: Number(r.formacion_id), fecha: r.fecha, asistio: r.asistio !== false, labor: r.labor || null, flor: r.flor || null,
    codigo_temporal: r.codigo_temporal ? String(r.codigo_temporal).trim().slice(0, 20) : null, codigo_persona_id: r.codigo_persona_id ? Number(r.codigo_persona_id) : null,
    temas: Array.isArray(r.temas) ? r.temas.slice(0, 30) : [], af_muestra: n(r.af_muestra), af_defectos: n(r.af_defectos), af_items: Array.isArray(r.af_items) ? r.af_items.slice(0, 60) : [],
    nota: r.nota ? String(r.nota).slice(0, 500) : null, actualizado_en: new Date().toISOString(),
  };
  if (fila.af_muestra != null && fila.af_defectos != null && fila.af_defectos > fila.af_muestra) throw new Error('Los defectos no pueden ser más que la muestra revisada.');
  const { error } = await bon.from('bon_formacion_dia').upsert(fila, { onConflict: 'formacion_id,fecha' });
  if (error) {
    if (sinTablaDia(error)) throw new Error('Falta preparar la base: corre supabase/formacion_bitacora_bonificaciones.sql en la base de BONIFICACIONES.');
    if (error.code === '42501' || /permiso/i.test(error.message || '')) throw new Error(error.message || 'Tu usuario no puede llenar la bitácora.');
    throw new Error(error.message || 'No se pudo guardar el día.');
  }
}
export async function borrarDia(formacionId, fecha) {
  const { error } = await bon.from('bon_formacion_dia').delete().eq('formacion_id', Number(formacionId)).eq('fecha', fecha);
  if (error) throw new Error(error.message || 'No se pudo quitar el día.');
}
/** Conformidad de la ayuda frecuente: (muestra − defectos) ÷ muestra × 100. */
export const conformidad = r => (r && Number(r.af_muestra) > 0 && r.af_defectos != null ? Math.round((Number(r.af_muestra) - Number(r.af_defectos)) / Number(r.af_muestra) * 100) : null);

/* ------- Quién está en formación en una fecha (para sacarlos del Ranking y de las alertas) ------- */
let cache = null, cacheT = 0;
function olvidarPeriodos() { cache = null; cacheT = 0; }
export async function periodosFormacion() {
  if (cache && Date.now() - cacheT < 60000) return cache;
  const m = new Map();
  try {
    const { data, error } = await bon.from('bon_formacion').select('persona_id, fecha_ingreso, fecha_inicio, dias, estado, fecha_cierre').limit(5000);
    if (!error) for (const f of (data || []).filter(x => x.estado !== 'cancelada')) { const p = periodoFormacion(f); if (f.fecha_ingreso && String(f.fecha_ingreso).slice(0, 10) < p.desde) p.desde = String(f.fecha_ingreso).slice(0, 10); const l = m.get(Number(f.persona_id)) || []; l.push(p); m.set(Number(f.persona_id), l); }
  } catch { /* sin tabla o sin conexión: no se quita a nadie */ }
  cache = m; cacheT = Date.now();
  return m;
}
export const enFormacionEl = (periodos, id, fecha) => (periodos.get(Number(id)) || []).some(p => fecha >= p.desde && fecha <= p.hasta);
/** Quita de una lista las filas de personas que ese día estaban en formación. */
export async function quitarEnFormacion(filas, { id = r => r.colaborador_id, fecha }) {
  const periodos = await periodosFormacion();
  if (!periodos.size) return filas;
  return filas.filter(r => !enFormacionEl(periodos, id(r), typeof fecha === 'function' ? fecha(r) : fecha));
}

/* ------------------------------ Análisis ------------------------------ */
/** Tallos/hora esperados el día n de formación según la tabla de Configuración (null en los días de adaptación). */
export function esperadoDia(curva, proceso, n) {
  const filas = (curva?.[proceso] || CURVA_POR_DEFECTO[proceso] || CURVA_POR_DEFECTO.boncheo).filas;
  if (!filas.length || n < filas[0].dia) return null;
  let v = filas[0].tallos;
  for (const r of filas) if (r.dia <= n) v = r.tallos;
  return Number(v) || null;
}
/** Cuántos tallos/hora por día se espera que suba una persona (pendiente de la tabla de Configuración entre su primer día con mínimo y el último). */
export function ritmoEsperado(curva, proceso, n = 10) {
  const filas = (curva?.[proceso] || CURVA_POR_DEFECTO[proceso] || CURVA_POR_DEFECTO.boncheo).filas;
  if (filas.length < 2) return null;
  const a = filas[0], z = filas.filter(r => r.dia <= Math.max(n, a.dia + 1)).at(-1) || filas.at(-1);
  return z.dia > a.dia ? (z.tallos - a.tallos) / (z.dia - a.dia) : null;
}
const pctTono = p => (p == null ? 'sin' : p >= 110 ? 'destacado' : p >= 90 ? 'en_camino' : p >= 75 ? 'atencion' : 'riesgo');
export { pctTono };

/**
 * Carga todo lo que hace falta para analizar un grupo de formaciones:
 * rendimiento diario del Histórico (y los puntos manuales de la Curva para quien no tiene registros), devoluciones por día y la tabla de lo esperado.
 */
export async function cargarAnalisis(formaciones, personas, avance) {
  const hoy = hoyISO();
  const [cfg, manual] = await Promise.all([leerCurva().catch(() => ({ curva: CURVA_POR_DEFECTO })), listarManual().catch(() => ({ filas: [] }))]);
  const curva = cfg.curva || CURVA_POR_DEFECTO;
  // rendimiento por persona (de a 5 a la vez para no saturar la base)
  const porPersona = new Map();
  const ids = [...new Set(formaciones.filter(f => f.persona_id).map(f => Number(f.persona_id)))];
  const rango = new Map();
  for (const f of formaciones.filter(x => x.persona_id)) { const p = periodoFormacion(f); const r = rango.get(Number(f.persona_id)); rango.set(Number(f.persona_id), r ? { desde: p.desde < r.desde ? p.desde : r.desde, hasta: p.hasta > r.hasta ? p.hasta : r.hasta } : p); }
  let hechas = 0;
  for (let i = 0; i < ids.length; i += 5) {
    await Promise.all(ids.slice(i, i + 5).map(async id => {
      const r = rango.get(id);
      try { const filas = await getHistorico({ desde: r.desde, hasta: r.hasta < hoy ? r.hasta : hoy, colaboradorId: id }); porPersona.set(id, new Map(puntosDia(agruparBoncheoPorDia(filas)).map(p => [p.clave, p]))); } catch { porPersona.set(id, new Map()); }
    }));
    hechas += Math.min(5, ids.length - i); avance?.(`Leyendo el rendimiento… ${hechas} de ${ids.length}`);
  }
  // v1.67.0 · PAREJAS: el día que un clasificador trabaja con un bonchador (asignaciones_clasificador, la misma de Líneas y del TIC),
  // ese día toma el rendimiento y las devoluciones de ESE bonchador (reglas en clasificadorCalculos.js). Lo propio de ese día no se usa.
  const paresPorPersona = new Map();                                 // clasificador → Map(fecha → bonchador_id)
  for (let i = 0; i < ids.length; i += 5) {
    await Promise.all(ids.slice(i, i + 5).map(async id => {
      const r = rango.get(id);
      const pares = await paresDeClasificador(id, r.desde, r.hasta < hoy ? r.hasta : hoy).catch(() => []);
      if (pares.length) paresPorPersona.set(id, pares);
    }));
  }
  // v1.69.0 · y del otro lado: la persona en formación es el BONCHADOR (con qué clasificador trabajó cada día; su rendimiento es el suyo)
  const comoBonchador = new Map();                                   // bonchador → Map(fecha → clasificador_id)
  for (let i = 0; i < ids.length; i += 5) {
    await Promise.all(ids.slice(i, i + 5).map(async id => {
      const r = rango.get(id);
      const pares = await paresDeBonchador(id, r.desde, r.hasta < hoy ? r.hasta : hoy).catch(() => []);
      if (pares.length) comoBonchador.set(id, new Map(pares.map(p => [p.fecha, Number(p.clasificador_id)])));
    }));
  }
  const bonchadoresPar = [...new Set([...paresPorPersona.values()].flat().map(p => Number(p.bonchador_id)))];
  const historicoBonchador = new Map();
  for (let i = 0; i < bonchadoresPar.length; i += 5) {
    await Promise.all(bonchadoresPar.slice(i, i + 5).map(async b => {
      const fechas = [...paresPorPersona.values()].flat().filter(p => Number(p.bonchador_id) === b).map(p => p.fecha).sort();
      historicoBonchador.set(b, await getHistorico({ desde: fechas[0], hasta: fechas.at(-1), colaboradorId: b }).catch(() => []));
    }));
  }
  for (const [id, pares] of paresPorPersona) {
    const filas = CL.filasEfectivas(pares.map(p => ({ fecha: p.fecha, bonchador_id: Number(p.bonchador_id) })), [...new Set(pares.map(p => Number(p.bonchador_id)))].flatMap(b => historicoBonchador.get(b) || []), id);
    const mp = new Map(porPersona.get(id) || []);
    for (const p of pares) mp.delete(p.fecha);                       // ese día cuenta lo de la pareja (aunque tenga registros propios)
    for (const pt of puntosDia(agruparBoncheoPorDia(filas))) mp.set(pt.clave, { ...pt, pareja: true });
    porPersona.set(id, mp);
  }
  // v1.58.0 · bitácora y CÓDIGOS TEMPORALES: el rendimiento de ese código en esos días se le cuenta a la persona en formación
  let bitacora = { porFormacion: new Map(), sinTabla: false };
  try { bitacora = await listarBitacora(formaciones.map(f => f.id)); } catch { /* sin bitácora: se ve lo demás */ }
  const prestados = new Map();                                       // dueño del código → Set(fechas)
  for (const m of bitacora.porFormacion.values()) for (const [fecha, r] of m) if (r.codigo_persona_id) { const s = prestados.get(Number(r.codigo_persona_id)) || new Set(); s.add(fecha); prestados.set(Number(r.codigo_persona_id), s); }
  const porCodigo = new Map();                                       // dueño → Map(fecha → punto)
  for (const [id, fechas] of prestados) {
    const fs = [...fechas].sort();
    try { const filas = await getHistorico({ desde: fs[0], hasta: fs.at(-1), colaboradorId: id }); porCodigo.set(id, new Map(puntosDia(agruparBoncheoPorDia(filas)).filter(p => fechas.has(p.clave)).map(p => [p.clave, p]))); } catch { porCodigo.set(id, new Map()); }
  }
  for (const m of manual.filas || []) {                                  // puntos manuales: solo donde la base no tiene ese día
    if (m.persona_id == null || m.hora) continue;
    const mp = porPersona.get(Number(m.persona_id)); const fecha = String(m.fecha).slice(0, 10);
    if (mp && !mp.has(fecha) && Number(m.rend) > 0) mp.set(fecha, { clave: fecha, y: Number(m.rend), tallos: Number(m.tallos) || 0, horas: Number(m.horas) || 0, manual: true });
  }
  // devoluciones
  let devPorPersona = new Map(), hayDevoluciones = false;
  try {
    const desde = [...rango.values()].reduce((a, r) => (r.desde < a ? r.desde : a), hoy);
    const { dias, personas: pDev } = await traerDevolucionesRango(desde, hoy);
    if (pDev.length) {
      hayDevoluciones = true;
      const conPrestados = new Set([...ids, ...prestados.keys(), ...bonchadoresPar]);
      const app = (personas || []).filter(p => conPrestados.has(Number(p.id)));
      const emp = emparejarConDevoluciones(app, pDev.map(p => ({ id: p.colaborador_id, nombre: p.nombre, codigo: p.codigo })));
      const porDev = new Map();
      for (const d of dias) { const m = porDev.get(d.colaborador_id) || new Map(); m.set(d.fecha, (m.get(d.fecha) || 0) + Number(d.total || 0)); porDev.set(d.colaborador_id, m); }
      for (const p of app) { const dv = emp.get(p.id); devPorPersona.set(Number(p.id), dv ? (porDev.get(dv.id) || new Map()) : null); }
      // parejas: el día con bonchador, las devoluciones son las del bonchador (0 si ese día no tuvo)
      for (const [id, pares] of paresPorPersona) {
        const propio = devPorPersona.get(id); const m = new Map(propio || []); if (!propio) m.sinPropio = true;   // sin devoluciones propias: los demás días quedan «sin dato»
        for (const p of pares) { const dvB = emp.get(Number(p.bonchador_id)); m.set(p.fecha, dvB ? (porDev.get(dvB.id)?.get(p.fecha) ?? 0) : null); }
        devPorPersona.set(id, m);
      }
    }
  } catch { /* sin módulo de devoluciones: se muestra «sin datos» */ }
  const parejas = new Map([...paresPorPersona].map(([id, pares]) => [id, new Map(pares.map(p => [p.fecha, Number(p.bonchador_id)]))]));
  return { curva, porPersona, devPorPersona, hayDevoluciones, hoy, bitacora: bitacora.porFormacion, sinBitacora: bitacora.sinTabla, porCodigo, parejas, comoBonchador, nombres: new Map((personas || []).map(p => [Number(p.id), p.nombre])) };
}

/** Día a día y diagnóstico de UNA formación. */
export function analizarFormacion(f, base) {
  const { curva, porPersona, devPorPersona, hayDevoluciones, hoy } = base;
  const bit = base.bitacora?.get(Number(f.id)) || new Map();
  const n = Number(f.dias) || 9;
  const pts = porPersona.get(Number(f.persona_id)) || new Map();
  const dev = devPorPersona.get(Number(f.persona_id));
  const par = base.parejas?.get(Number(f.persona_id)) || new Map();
  // días que sí trabajó (para saber si un festivo cuenta como día de curva)
  const trabajadas = new Set([...pts.keys(), ...par.keys()]);
  for (const [fecha, r] of bit) if (r && (r.asistio !== false || r.codigo_persona_id)) trabajadas.add(fecha);
  const fechas = fechasFormacion(f.fecha_inicio, n, trabajadas);
  const per0 = periodoFormacion(f);
  const per = { desde: per0.desde, hasta: f.estado !== 'formacion' && f.fecha_cierre && String(f.fecha_cierre).slice(0, 10) < fechas.at(-1) ? String(f.fecha_cierre).slice(0, 10) : fechas.at(-1) };
  const dias = fechas.map((fecha, i) => {
    const d = i + 1, b = bit.get(fecha) || null, esp = esperadoDia(curva, f.proceso, d);
    const dueno = b?.codigo_persona_id ? Number(b.codigo_persona_id) : null;
    // con código temporal: lo de ese código ese día; si además tiene registros propios, se usan los propios
    const propio = pts.get(fecha), ajeno = dueno ? base.porCodigo?.get(dueno)?.get(fecha) : null;
    const p = propio || ajeno || null;
    const futuro = fecha > hoy, cerrado = fecha > per.hasta;
    const rend = p ? Math.round(p.y) : null;
    const devDueno = dueno && !propio ? devPorPersona.get(dueno) : null;
    const devDia = devDueno ? (devDueno.get(fecha) ?? 0) : dev ? (dev.has(fecha) ? dev.get(fecha) : (par.has(fecha) || dev.sinPropio ? null : 0)) : null;
    const flor = b?.flor || (rend != null ? 'exportacion' : b && b.asistio !== false && ['boncheo', 'clasificacion'].includes(b.labor || f.proceso) ? 'nacional' : null);
    const falta = b ? b.asistio === false : false;
    return { n: d, fecha, futuro, cerrado, esperado: esp, rend, tallos: p?.tallos ?? null, horas: p?.horas ?? null, manual: !!p?.manual,
      pct: rend != null && esp ? Math.round(rend / esp * 100) : null,
      desv: rend != null && esp ? rend - esp : null,   // v1.67.1 · DESVIACIÓN en t/h: hizo 130 y debía 135 → −5; hizo 140 → +5
      dev: devDia, bitacora: b, flor, falta,
      prestado: !propio && ajeno ? { id: dueno, codigo: b.codigo_temporal, nombre: base.nombres?.get(dueno) || `ID ${dueno}` } : null,
      codigoSinDatos: dueno && !propio && !ajeno ? { id: dueno, codigo: b.codigo_temporal, nombre: base.nombres?.get(dueno) || `ID ${dueno}` } : null,
      af: conformidad(b),
      pareja: par.has(fecha) ? { id: par.get(fecha), nombre: base.nombres?.get(par.get(fecha)) || `ID ${par.get(fecha)}` } : null,
      parejaClasificador: base.comoBonchador?.get(Number(f.persona_id))?.has(fecha) ? (c => ({ id: c, nombre: base.nombres?.get(c) || `ID ${c}` }))(base.comoBonchador.get(Number(f.persona_id)).get(fecha)) : null,
      sinRegistro: !p && !futuro && !cerrado && fecha < hoy && !(b && b.asistio !== false) && !par.has(fecha),
      festivo: nombreFestivo(fecha) };
  });
  const pasados = dias.filter(d => !d.futuro && !d.cerrado);
  const trabajados = dias.filter(d => d.rend != null);
  const conMeta = trabajados.filter(d => d.pct != null);
  const diaActual = Math.min(n, pasados.length || (fechas[0] <= hoy ? 1 : 0));
  const estandar = esperadoDia(curva, f.proceso, n) || esperadoDia(curva, f.proceso, 99);
  const ultimo = trabajados.at(-1) || null, ultimoMeta = conMeta.at(-1) || null;
  // proyección al último día con la curva de aprendizaje (potencia) sobre los días trabajados
  // proyección al último día: curva de aprendizaje log(t/h) = a + b·log(día de formación), con 3 o más días trabajados
  let proy = null;
  if (trabajados.length >= 3) {
    const xs = trabajados.map(d => Math.log(d.n)), ls = trabajados.map(d => Math.log(d.rend));
    const mx = xs.reduce((s2, v) => s2 + v, 0) / xs.length, my = ls.reduce((s2, v) => s2 + v, 0) / ls.length;
    const sxx = xs.reduce((s2, v) => s2 + (v - mx) ** 2, 0);
    if (sxx > 0) {
      const bb = xs.reduce((s2, v, i) => s2 + (v - mx) * (ls[i] - my), 0) / sxx, aa = my - bb * mx;
      const v = Math.exp(aa + bb * Math.log(n));
      if (Number.isFinite(v) && v > 0) proy = Math.round(Math.min(v, (estandar || v) * 2.5));
    }
  }
  const alcanzo = estandar ? trabajados.find(d => d.rend >= estandar) || null : null;
  const ausencias = pasados.filter(d => d.sinRegistro || d.falta).length;
  const conAF = dias.filter(d => d.af != null), afProm = conAF.length ? Math.round(conAF.reduce((a, d) => a + d.af, 0) / conAF.length) : null;
  const diasNacional = dias.filter(d => d.flor === 'nacional').length, diasPrestado = dias.filter(d => d.prestado).length;
  const temasVistos = new Set(dias.flatMap(d => (Array.isArray(d.bitacora?.temas) ? d.bitacora.temas : [])));
  const ultimas2 = conMeta.slice(-2);
  const dosBajo = ultimas2.length === 2 && ultimas2.every(d => d.pct < 90);
  const devTotal = hayDevoluciones && (dev || diasPrestado) ? trabajados.reduce((a, d) => a + (d.dev || 0), 0) : null;
  const promDesv = conMeta.length ? Math.round(conMeta.reduce((x, d) => x + d.desv, 0) / conMeta.length) : null;   // desviación promedio (t/h)
  const promPct = conMeta.length ? Math.round(conMeta.reduce((a, d) => a + d.pct, 0) / conMeta.length) : null;
  // tendencia: cuánto sube (o baja) por día trabajado, en tallos/hora (mínimos cuadrados)
  let pendiente = null;
  if (trabajados.length >= 2) { const xs = trabajados.map(d => d.n), ys = trabajados.map(d => d.rend), mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length; const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0); pendiente = den ? Math.round(xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den) : 0; }

  let semaforo = ultimoMeta ? pctTono(ultimoMeta.pct) : trabajados.length ? 'en_camino' : 'sin_datos';
  const razones = [];
  if (ultimoMeta) razones.push(`Último día con mínimo (día ${ultimoMeta.n}): ${ultimoMeta.rend} t/h = ${ultimoMeta.pct} % de lo esperado (${ultimoMeta.esperado}).`);
  else if (trabajados.length) razones.push('Va en los días de adaptación (sin mínimo todavía).');
  if (dosBajo) { semaforo = semaforo === 'destacado' || semaforo === 'en_camino' ? 'atencion' : 'riesgo'; razones.push('Dos días seguidos por debajo del 90 % de lo esperado.'); }
  if (ausencias >= 2) { semaforo = 'riesgo'; razones.push(`${ausencias} días hábiles sin registro (ni producción ni bitácora) o con falta.`); } else if (ausencias === 1) razones.push('Un día hábil sin registro (ni producción ni bitácora) o con falta.');
  const diasPareja = dias.filter(d => d.pareja).length;
  if (diasPareja) razones.push(`${diasPareja} día${diasPareja === 1 ? '' : 's'} en pareja: ese día el rendimiento y las devoluciones son los del bonchador (${[...new Set(dias.filter(d => d.pareja).map(d => d.pareja.nombre))].join(', ')}).`);
  if (diasPrestado) razones.push(`${diasPrestado} día${diasPrestado === 1 ? '' : 's'} con código temporal: su rendimiento sale de ese código.`);
  if (afProm != null) { razones.push(`Ayuda frecuente: conformidad promedio ${afProm} % (${conAF.length} revisión${conAF.length === 1 ? '' : 'es'}).`); if (afProm < 80 && semaforo === 'destacado') semaforo = 'en_camino'; }
  if (proy != null && estandar && f.estado === 'formacion' && diaActual < n && proy < estandar * 0.9) { if (semaforo !== 'riesgo') semaforo = semaforo === 'destacado' ? 'en_camino' : 'atencion'; if (proy < estandar * 0.75) semaforo = 'riesgo'; razones.push(`A este ritmo llegaría al día ${n} con ≈${proy} t/h; el estándar de salida es ${estandar}.`); }
  if (alcanzo) razones.push(`Alcanzó el estándar de salida (${estandar} t/h) el día ${alcanzo.n}${alcanzo.prestado ? ` con el código temporal ${alcanzo.prestado.codigo || alcanzo.prestado.id} (${alcanzo.prestado.nombre}): confirmar que lo bonchó sola` : ''}.`);

  // qué hacer (decisión sugerida)
  let accion = null;
  const termina = f.estado === 'formacion' && per.hasta <= hoy;
  if (f.estado !== 'formacion') accion = null;
  else if (termina) accion = (ultimo && estandar && ultimo.rend >= estandar * 0.9) ? { t: 'Terminó sus días: lista para aprobar', tipo: 'aprobar' } : { t: 'Terminó sus días sin llegar al estándar: decidir si se extiende o no continúa', tipo: 'decidir' };
  else if (alcanzo && diaActual < n) accion = alcanzo.prestado ? { t: `Llegó al estándar el día ${alcanzo.n} con un código temporal: confirmar con el formador antes de aprobar`, tipo: 'seguir' } : { t: `Ya produce al estándar de salida desde el día ${alcanzo.n}: se puede aprobar antes`, tipo: 'aprobar' };
  else if (ausencias >= 2) accion = { t: 'Verificar asistencia: varios días sin registro', tipo: 'asistencia' };
  else if (semaforo === 'riesgo') accion = { t: 'Reforzar con el formador: va por debajo de lo esperado', tipo: 'reforzar' };
  else if (semaforo === 'atencion') accion = { t: 'Seguimiento cercano mañana', tipo: 'seguir' };
  if (accion == null && f.estado === 'formacion' && devTotal != null && devTotal > 0 && trabajados.length) { const dpd = devTotal / trabajados.length; if (dpd >= 3) accion = { t: `Revisar calidad: ${dpd.toFixed(1).replace('.', ',')} devoluciones por día`, tipo: 'calidad' }; }

  return { f, dias, fechas, periodo: per, diaActual, n, estandar, trabajados: trabajados.length, ausencias, ultimo, ultimoMeta, proy, alcanzo, devTotal, promPct, pendiente, semaforo, razones, accion, termina, afProm, diasNacional, diasPrestado, diasPareja, promDesv, temasVistos };
}

/* ------------------------------ v1.66.0 · Calidad (la misma de Bonificaciones) ------------------------------ */
/** Mínimo de calidad que se marca en rojo (el de Bonificaciones por defecto: 70 %). */
export const CALIDAD_MINIMA = 0.7;
/**
 * Lee la calidad por día de unas personas en la temporada activa: la que se subió en Bonificaciones → Calidad (o desde Formación).
 * No copia nada: si ya está, solo se lee. Los roles de Formación leen SOLO fecha, código y % (el servidor no les deja ver dinero ni horas).
 * → { porPersona: Map(id → Map(fecha → 0..1)), sinPermiso, sinBase }
 */
export async function cargarCalidad(temporada, ids, parejas = null) {
  const porPersona = new Map();
  // v1.68.1 · TODO depende de la pareja: el día que un clasificador trabaja con un bonchador, su calidad es la del bonchador (si el bonchador no tiene, la suya)
  const bonchadores = parejas ? [...parejas.values()].flatMap(m => [...m.values()]) : [];
  const lista = [...new Set([...(ids || []), ...bonchadores].map(Number).filter(Boolean))];
  if (!temporada?.id || !lista.length) return { porPersona, sinPermiso: false, sinBase: false };
  for (let i = 0; i < lista.length; i += 150) {
    for (let desde = 0; desde < 20000; desde += 1000) {
      const { data, error } = await bon.from('bon_dia_persona').select('fecha,colaborador_id,calidad').eq('temporada_id', temporada.id).in('colaborador_id', lista.slice(i, i + 150)).order('fecha').range(desde, desde + 999);
      if (error) {
        if (error.code === '42501' || /permiso/i.test(error.message || '')) return { porPersona, sinPermiso: true, sinBase: false };
        if (sinBase(error) || sinTabla(error) || /bon_dia_persona/.test(error.message || '')) return { porPersona, sinPermiso: false, sinBase: true };
        throw new Error(error.message || 'No se pudo leer la calidad.');
      }
      for (const r of data || []) {
        if (r.calidad == null) continue;
        const m = porPersona.get(Number(r.colaborador_id)) || new Map();
        m.set(String(r.fecha).slice(0, 10), Number(r.calidad)); porPersona.set(Number(r.colaborador_id), m);
      }
      if (!data || data.length < 1000) break;
    }
  }
  const dePareja = new Map();                                         // clasificador → Map(fecha → nombre del bonchador) de los días que vienen de la pareja
  if (parejas) for (const [id, porFecha] of parejas) {
    const propia = porPersona.get(Number(id)) || new Map(), m = new Map(propia), dp = new Map();
    for (const [fecha, b] of porFecha) { const v = porPersona.get(Number(b))?.get(fecha); if (v != null) { m.set(fecha, v); dp.set(fecha, Number(b)); } }
    if (dp.size) { porPersona.set(Number(id), m); dePareja.set(Number(id), dp); }
  }
  return { porPersona, dePareja, sinPermiso: false, sinBase: false };
}
/** Resumen de calidad de una persona en unas fechas: días con dato, promedio y días bajo el mínimo. */
export function resumenCalidad(mapa, fechas) {
  if (!mapa) return { dias: 0, prom: null, bajos: 0, porDia: [] };
  const porDia = (fechas || [...mapa.keys()].sort()).map(f => ({ fecha: f, v: mapa.has(f) ? mapa.get(f) : null }));
  const con = porDia.filter(d => d.v != null);
  return { dias: con.length, prom: con.length ? con.reduce((a, d) => a + d.v, 0) / con.length : null, bajos: con.filter(d => d.v < CALIDAD_MINIMA - 1e-9).length, porDia };
}
/** Desviación con signo: +5, −5, ±0 (signo menos tipográfico). */
export const fDesv = v => (v == null ? '—' : v > 0 ? `+${v.toLocaleString('es-CO')}` : v < 0 ? `−${Math.abs(v).toLocaleString('es-CO')}` : '±0');
export const pctCal = v => (v == null ? '—' : `${(Math.round(v * 1000) / 10).toLocaleString('es-CO')} %`);
/** Personas de la temporada en Bonificaciones (para emparejar el Excel de calidad). Solo Administrador e Ingeniero (el servidor lo revisa). */
export async function personasTemporada(temporada) {
  const out = [];
  for (let desde = 0; desde < 20000; desde += 1000) {
    const { data, error } = await bon.from('bon_personas').select('*').eq('temporada_id', temporada.id).order('nombre').range(desde, desde + 999);
    if (error) throw new Error(error.message || 'No se pudo leer la lista de personas de la temporada.');
    out.push(...(data || [])); if (!data || data.length < 1000) break;
  }
  return out;
}
