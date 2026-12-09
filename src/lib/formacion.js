/**
 * FORMACIÓN — personas en sus días de formación (por defecto 10) con su formadora, línea y proceso.
 * Tabla `bon_formacion` en la BASE DE BONIFICACIONES (supabase/formacion_bonificaciones.sql), por el servidor /api/bonificaciones como el resto de la temporada.
 *
 * Reglas (todas visibles en pantalla):
 *  · Días de formación = días hábiles desde la fecha de inicio (el domingo no cuenta). Día 1 = la fecha de inicio.
 *  · Lo esperado de cada día sale de la tabla «Curva de aprendizaje» de Configuración (por proceso, del día 3 al 10, en tallos/hora).
 *    Días 1 y 2: adaptación, sin mínimo. Días después del último de la tabla: se usa el último (el «estándar de salida»).
 *  · % de lo esperado = rendimiento real del día ÷ esperado de ese día.
 *  · Semáforo del último día trabajado: ≥110 % destacado · 90–110 % en camino · 75–90 % atención · <75 % en riesgo.
 *  · También queda «en riesgo» con 2 días seguidos bajo el 90 %, con 2 o más días hábiles sin registro, o si la proyección al último día no llega al 90 % del estándar.
 *  · Mientras está en formación, la persona NO cuenta en el Ranking ni en las alertas de bajo rendimiento (lib/db.js).
 */
import { bon } from './bonificaciones/baseBon';
import { getHistorico } from './db';
import { agruparBoncheoPorDia } from './colaboradorCalculos';
import { puntosDia } from './curvaAprendizaje';
import { listarManual } from './curvaDatos';
import { leerCurva, CURVA_POR_DEFECTO } from './curvaParametros';
import { traerDevolucionesRango, emparejarConDevoluciones } from './devoluciones';

export const ESTADOS = { formacion: 'En formación', aprobada: 'Aprobada', no_continua: 'No continúa', cancelada: 'Cancelada' };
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
export function fechasFormacion(inicio, n) {
  const out = []; const d = aFecha(inicio);
  while (out.length < n) { if (d.getUTCDay() !== 0) out.push(aISO(d)); d.setUTCDate(d.getUTCDate() + 1); }
  return out;
}
export const finPrevisto = f => fechasFormacion(f.fecha_inicio, Number(f.dias) || 10).at(-1);
/** Período en que la persona estuvo (o está) en formación: del inicio al último día previsto o al cierre, lo que pase primero. */
export function periodoFormacion(f) {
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
  if (/uq_bon_formacion_abierta|duplicate key/i.test(error?.message || '')) return new Error('Esa persona ya tiene una formación abierta. Ciérrala antes de empezar otra.');
  if (error?.code === '42501' || /row-level security/i.test(error?.message || '')) return new Error('Tu usuario no tiene permiso para cambiar la formación (solo quien puede editar).');
  if (sinTabla(error)) return new Error('Falta preparar la base: corre supabase/formacion_bonificaciones.sql en la base de BONIFICACIONES.');
  return error instanceof Error ? error : new Error(error?.message || 'No se pudo guardar.');
}
export async function crearFormacion(r) {
  const fila = { persona_id: Number(r.persona_id), formadora_id: r.formadora_id ? Number(r.formadora_id) : null, linea_id: r.linea_id ? Number(r.linea_id) : null, proceso: r.proceso || 'boncheo', fecha_inicio: r.fecha_inicio, dias: Number(r.dias) || 10, nota: r.nota || null };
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
export const reabrirFormacion = id => actualizarFormacion(id, { estado: 'formacion', fecha_cierre: null });
export async function borrarFormacion(id) {
  const { error } = await bon.from('bon_formacion').delete().eq('id', id);
  if (error) throw errorAmigable(error);
  olvidarPeriodos();
}

/* ------- Quién está en formación en una fecha (para sacarlos del Ranking y de las alertas) ------- */
let cache = null, cacheT = 0;
function olvidarPeriodos() { cache = null; cacheT = 0; }
export async function periodosFormacion() {
  if (cache && Date.now() - cacheT < 60000) return cache;
  const m = new Map();
  try {
    const { data, error } = await bon.from('bon_formacion').select('persona_id, fecha_inicio, dias, estado, fecha_cierre').limit(5000);
    if (!error) for (const f of (data || []).filter(x => x.estado !== 'cancelada')) { const p = periodoFormacion(f); const l = m.get(Number(f.persona_id)) || []; l.push(p); m.set(Number(f.persona_id), l); }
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
  const ids = [...new Set(formaciones.map(f => Number(f.persona_id)))];
  const rango = new Map();
  for (const f of formaciones) { const p = periodoFormacion(f); const r = rango.get(Number(f.persona_id)); rango.set(Number(f.persona_id), r ? { desde: p.desde < r.desde ? p.desde : r.desde, hasta: p.hasta > r.hasta ? p.hasta : r.hasta } : p); }
  let hechas = 0;
  for (let i = 0; i < ids.length; i += 5) {
    await Promise.all(ids.slice(i, i + 5).map(async id => {
      const r = rango.get(id);
      try { const filas = await getHistorico({ desde: r.desde, hasta: r.hasta < hoy ? r.hasta : hoy, colaboradorId: id }); porPersona.set(id, new Map(puntosDia(agruparBoncheoPorDia(filas)).map(p => [p.clave, p]))); } catch { porPersona.set(id, new Map()); }
    }));
    hechas += Math.min(5, ids.length - i); avance?.(`Leyendo el rendimiento… ${hechas} de ${ids.length}`);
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
      const app = (personas || []).filter(p => ids.includes(Number(p.id)));
      const emp = emparejarConDevoluciones(app, pDev.map(p => ({ id: p.colaborador_id, nombre: p.nombre, codigo: p.codigo })));
      const porDev = new Map();
      for (const d of dias) { const m = porDev.get(d.colaborador_id) || new Map(); m.set(d.fecha, (m.get(d.fecha) || 0) + Number(d.total || 0)); porDev.set(d.colaborador_id, m); }
      for (const p of app) { const dv = emp.get(p.id); devPorPersona.set(Number(p.id), dv ? (porDev.get(dv.id) || new Map()) : null); }
    }
  } catch { /* sin módulo de devoluciones: se muestra «sin datos» */ }
  return { curva, porPersona, devPorPersona, hayDevoluciones, hoy };
}

/** Día a día y diagnóstico de UNA formación. */
export function analizarFormacion(f, base) {
  const { curva, porPersona, devPorPersona, hayDevoluciones, hoy } = base;
  const n = Number(f.dias) || 10;
  const fechas = fechasFormacion(f.fecha_inicio, n);
  const per = periodoFormacion(f);
  const pts = porPersona.get(Number(f.persona_id)) || new Map();
  const dev = devPorPersona.get(Number(f.persona_id));
  const dias = fechas.map((fecha, i) => {
    const d = i + 1, p = pts.get(fecha), esp = esperadoDia(curva, f.proceso, d);
    const futuro = fecha > hoy, cerrado = fecha > per.hasta;
    const rend = p ? Math.round(p.y) : null;
    return { n: d, fecha, futuro, cerrado, esperado: esp, rend, tallos: p?.tallos ?? null, horas: p?.horas ?? null, manual: !!p?.manual,
      pct: rend != null && esp ? Math.round(rend / esp * 100) : null, dev: dev ? (dev.get(fecha) ?? 0) : null, sinRegistro: !p && !futuro && !cerrado && fecha < hoy };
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
  const ausencias = pasados.filter(d => d.sinRegistro).length;
  const ultimas2 = conMeta.slice(-2);
  const dosBajo = ultimas2.length === 2 && ultimas2.every(d => d.pct < 90);
  const devTotal = hayDevoluciones && dev ? trabajados.reduce((a, d) => a + (d.dev || 0), 0) : null;
  const promPct = conMeta.length ? Math.round(conMeta.reduce((a, d) => a + d.pct, 0) / conMeta.length) : null;
  // tendencia: cuánto sube (o baja) por día trabajado, en tallos/hora (mínimos cuadrados)
  let pendiente = null;
  if (trabajados.length >= 2) { const xs = trabajados.map(d => d.n), ys = trabajados.map(d => d.rend), mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length; const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0); pendiente = den ? Math.round(xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den) : 0; }

  let semaforo = ultimoMeta ? pctTono(ultimoMeta.pct) : trabajados.length ? 'en_camino' : 'sin_datos';
  const razones = [];
  if (ultimoMeta) razones.push(`Último día con mínimo (día ${ultimoMeta.n}): ${ultimoMeta.rend} t/h = ${ultimoMeta.pct} % de lo esperado (${ultimoMeta.esperado}).`);
  else if (trabajados.length) razones.push('Va en los días de adaptación (sin mínimo todavía).');
  if (dosBajo) { semaforo = semaforo === 'destacado' || semaforo === 'en_camino' ? 'atencion' : 'riesgo'; razones.push('Dos días seguidos por debajo del 90 % de lo esperado.'); }
  if (ausencias >= 2) { semaforo = 'riesgo'; razones.push(`${ausencias} días hábiles sin registro de producción.`); } else if (ausencias === 1) razones.push('Un día hábil sin registro de producción.');
  if (proy != null && estandar && f.estado === 'formacion' && diaActual < n && proy < estandar * 0.9) { if (semaforo !== 'riesgo') semaforo = semaforo === 'destacado' ? 'en_camino' : 'atencion'; if (proy < estandar * 0.75) semaforo = 'riesgo'; razones.push(`A este ritmo llegaría al día ${n} con ≈${proy} t/h; el estándar de salida es ${estandar}.`); }
  if (alcanzo) razones.push(`Alcanzó el estándar de salida (${estandar} t/h) el día ${alcanzo.n}.`);

  // qué hacer (decisión sugerida)
  let accion = null;
  const termina = f.estado === 'formacion' && per.hasta <= hoy;
  if (f.estado !== 'formacion') accion = null;
  else if (termina) accion = (ultimo && estandar && ultimo.rend >= estandar * 0.9) ? { t: 'Terminó sus días: lista para aprobar', tipo: 'aprobar' } : { t: 'Terminó sus días sin llegar al estándar: decidir si se extiende o no continúa', tipo: 'decidir' };
  else if (alcanzo && diaActual < n) accion = { t: `Ya produce al estándar de salida desde el día ${alcanzo.n}: se puede aprobar antes`, tipo: 'aprobar' };
  else if (ausencias >= 2) accion = { t: 'Verificar asistencia: varios días sin registro', tipo: 'asistencia' };
  else if (semaforo === 'riesgo') accion = { t: 'Reforzar con la formadora: va por debajo de lo esperado', tipo: 'reforzar' };
  else if (semaforo === 'atencion') accion = { t: 'Seguimiento cercano mañana', tipo: 'seguir' };
  if (accion == null && f.estado === 'formacion' && devTotal != null && devTotal > 0 && trabajados.length) { const dpd = devTotal / trabajados.length; if (dpd >= 3) accion = { t: `Revisar calidad: ${dpd.toFixed(1).replace('.', ',')} devoluciones por día`, tipo: 'calidad' }; }

  return { f, dias, fechas, periodo: per, diaActual, n, estandar, trabajados: trabajados.length, ausencias, ultimo, ultimoMeta, proy, alcanzo, devTotal, promPct, pendiente, semaforo, razones, accion, termina };
}
