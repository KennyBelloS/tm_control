/**
 * v1.70.0 · TABLERO DE FORMADORES (módulo Tableros → «Formadores»).
 * Lee lo mismo que Formación (bon_formacion + rendimiento + parejas + bitácora + calidad) y lo resume por formador.
 * Nada se inventa: cada número sale de `analizarFormacion` (las mismas reglas de Formación) y las reglas se muestran en pantalla.
 *  · `cargarTableroFormadores(temporada, avance)` → { todos, nacional, calidad, hoy }
 *  · `resumenFormadores(todos, nacional, calidad, opciones)` → una fila por formador (puro).
 */
import { listarPersonasModulo } from './db';
import { listarFormadoras, listarLineas } from './lineas';
import { listarFormaciones, cargarAnalisis, analizarFormacion, datosIngreso, cargarCalidad, resumenCalidad, hoyISO } from './formacion';
import { TEMAS } from './formacionContenido';

const restar = (iso, d) => { const x = new Date(`${iso}T12:00:00Z`); x.setUTCDate(x.getUTCDate() - d); return x.toISOString().slice(0, 10); };
export const DIAS_VENTANA = 120;          // como Formación: abiertas + cerradas de los últimos 120 días

export async function cargarTableroFormadores(temporada, avance) {
  const [ps, fs, ls, fm] = await Promise.all([listarPersonasModulo(), listarFormadoras().catch(() => []), listarLineas().catch(() => []), listarFormaciones()]);
  if (fm.sinTabla) return { sinTabla: true, todos: [], nacional: [], calidad: null, hoy: hoyISO() };
  const hoy = hoyISO(), desde = restar(hoy, DIAS_VENTANA);
  const analizar = fm.filas.filter(f => f.fecha_inicio && (f.estado === 'formacion' || String(f.fecha_inicio) >= desde) && f.estado !== 'cancelada');
  avance?.('Leyendo el rendimiento de las personas en formación…');
  const base = await cargarAnalisis(analizar, ps, avance);
  const porId = new Map(ps.map(p => [Number(p.id), p]));
  const nomF = new Map(fs.map(f => [Number(f.id), f.nombre])), nomL = new Map(ls.map(l => [Number(l.id), l.nombre]));
  const persona = f => porId.get(Number(f.persona_id)) || { id: f.persona_id, nombre: `Código ${f.persona_id}` };
  const todos = analizar.map(f => ({ ...analizarFormacion(f, base), persona: persona(f), formadora: nomF.get(Number(f.formadora_id)) || 'Sin formador', linea: nomL.get(Number(f.linea_id)) || 'Sin línea' }));
  const nacional = fm.filas.filter(f => f.estado === 'nacional').map(f => ({ f, ...datosIngreso(f, hoy), persona: persona(f), formadora: nomF.get(Number(f.formadora_id)) || 'Sin formador' }));
  avance?.('Leyendo la calidad…');
  let calidad = null;
  try { calidad = await cargarCalidad(temporada, [...analizar.map(f => f.persona_id), ...nacional.map(x => x.f.persona_id)], base.parejas); } catch { calidad = { porPersona: new Map(), sinBase: true }; }
  return { todos, nacional, calidad, hoy, curva: base.curva, hayDevoluciones: !!base.hayDevoluciones };
}

const prom = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const r0 = v => (v == null ? null : Math.round(v));

/** Una persona, resumida para el tablero (y para el Excel). */
export function filaPersona(a, calidad) {
  const pasados = a.dias.filter(d => !d.futuro && !d.cerrado);
  const anotados = pasados.filter(d => d.bitacora).length;
  const cal = resumenCalidad(calidad?.porPersona?.get(Number(a.persona.id)), a.fechas.filter(f => f <= a.periodo.hasta));
  return {
    a, id: a.f.id, nombre: a.persona.nombre, formadora: a.formadora, linea: a.linea, proceso: a.f.proceso, estado: a.f.estado,
    inicio: a.f.fecha_inicio, ingreso: a.f.fecha_ingreso || null, dia: a.diaActual, n: a.n, semaforo: a.semaforo,
    ultimo: a.ultimo?.rend ?? null, ultimoPct: a.ultimoMeta?.pct ?? null, promPct: a.promPct, promDesv: a.promDesv, proy: a.proy, estandar: a.estandar,
    alcanzo: a.alcanzo?.n ?? null, trabajados: a.trabajados, ausencias: a.ausencias, devTotal: a.devTotal, afProm: a.afProm,
    calidad: cal.prom, calDias: cal.dias, diasPareja: a.diasPareja || 0,
    bitacora: pasados.length ? anotados / pasados.length : null, anotados, pasados: pasados.length,
    temas: (a.temasVistos?.size || 0) / TEMAS.length, accion: a.accion?.t || null,
  };
}

/**
 * Resumen por formador. opciones.ver = 'curso' (solo en formación ahora) | 'todas' (también las cerradas de la ventana).
 * Reglas (se muestran en pantalla):
 *  · «En meta» = semáforo Destacado o En camino.   · Aprobación = aprobadas ÷ (aprobadas + no continúa), de las cerradas en la ventana.
 *  · Bitácora al día = días pasados con bitácora ÷ días pasados.   · Curva del grupo = % de lo esperado promedio de sus personas en cada día de curva.
 */
export function resumenFormadores(todos, nacional, calidad, { ver = 'curso', proceso = '' } = {}) {
  const m = new Map();
  const dentro = a => (!proceso || a.f.proceso === proceso);
  for (const a of todos) {
    if (!dentro(a)) continue;
    const k = a.formadora;
    const g = m.get(k) || { formadora: k, filas: [], cerradas: [], nacional: 0 };
    const fila = filaPersona(a, calidad);
    if (a.f.estado === 'formacion') g.filas.push(fila); else g.cerradas.push(fila);
    m.set(k, g);
  }
  for (const x of nacional) { if (proceso && x.f.proceso !== proceso) continue; const g = m.get(x.formadora) || { formadora: x.formadora, filas: [], cerradas: [], nacional: 0 }; g.nacional++; m.set(x.formadora, g); }
  const filas = [...m.values()].map(g => {
    const vista = ver === 'todas' ? [...g.filas, ...g.cerradas] : g.filas;
    const sem = { destacado: 0, en_camino: 0, atencion: 0, riesgo: 0, sin_datos: 0 };
    for (const f of g.filas) sem[f.semaforo] = (sem[f.semaforo] || 0) + 1;
    const conDatos = g.filas.filter(f => f.semaforo !== 'sin_datos');
    const aprob = g.cerradas.filter(f => f.estado === 'aprobada').length, noCont = g.cerradas.filter(f => f.estado === 'no_continua').length;
    const N = Math.max(0, ...vista.map(f => f.n));
    const curva = Array.from({ length: N }, (_, i) => {
      const v = vista.map(f => f.a.dias.find(d => d.n === i + 1)?.pct).filter(x => x != null);
      return { n: i + 1, pct: r0(prom(v)), cuantos: v.length };
    });
    const bit = vista.filter(f => f.bitacora != null);
    return {
      formadora: g.formadora, personas: vista, activos: g.filas.length, nacional: g.nacional, cerradas: g.cerradas.length, aprobadas: aprob, noContinua: noCont,
      aprobacion: aprob + noCont ? aprob / (aprob + noCont) : null, sem,
      enMeta: conDatos.length ? (sem.destacado + sem.en_camino) / conDatos.length : null,
      promPct: r0(prom(vista.map(f => f.promPct).filter(v => v != null))), promDesv: r0(prom(vista.map(f => f.promDesv).filter(v => v != null))),
      diasEstandar: prom(vista.map(f => f.alcanzo).filter(v => v != null)), alcanzaron: vista.filter(f => f.alcanzo != null).length,
      calidad: prom(vista.map(f => f.calidad).filter(v => v != null)), afProm: r0(prom(vista.map(f => f.afProm).filter(v => v != null))),
      devTotal: vista.some(f => f.devTotal != null) ? vista.reduce((s, f) => s + (f.devTotal || 0), 0) : null,
      bitacora: bit.length ? bit.reduce((s, f) => s + f.anotados, 0) / Math.max(1, bit.reduce((s, f) => s + f.pasados, 0)) : null,
      temas: prom(vista.map(f => f.temas)), riesgo: g.filas.filter(f => f.semaforo === 'riesgo' || f.semaforo === 'atencion'), curva,
    };
  });
  // orden: primero quien más personas tiene en meta; luego el % de lo esperado
  return filas.sort((x, y) => (y.enMeta ?? -1) - (x.enMeta ?? -1) || (y.promPct ?? -1) - (x.promPct ?? -1) || x.formadora.localeCompare(y.formadora));
}

/** Totales de toda la operación (la franja de arriba del tablero). */
export function totalesTablero(filas) {
  const activos = filas.reduce((s, f) => s + f.activos, 0);
  const sem = filas.reduce((o, f) => { for (const k of Object.keys(f.sem)) o[k] = (o[k] || 0) + f.sem[k]; return o; }, {});
  const con = activos - (sem.sin_datos || 0);
  const aprob = filas.reduce((s, f) => s + f.aprobadas, 0), noC = filas.reduce((s, f) => s + f.noContinua, 0);
  const pcts = filas.flatMap(f => f.personas.map(p => p.promPct)).filter(v => v != null);
  return { formadores: filas.length, activos, nacional: filas.reduce((s, f) => s + f.nacional, 0), sem, enMeta: con ? ((sem.destacado || 0) + (sem.en_camino || 0)) / con : null,
    aprobadas: aprob, noContinua: noC, aprobacion: aprob + noC ? aprob / (aprob + noC) : null, promPct: r0(prom(pcts)) };
}
