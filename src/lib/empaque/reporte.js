/**
 * EMPAQUE DESDE EL EXCEL «PackingReport» (el reporte que sale del sistema de empaque).
 * Trae, por día, cada empleado con: FEB (fules), Minutos Trabajados y Rendimiento (fules por hora).
 * El archivo .xls en realidad es una tabla de página web; también sirve si lo guardan como .xlsx o .csv.
 * Cada persona se reconoce por su nombre en el catálogo de Personas; lo que no se reconoce queda pendiente para asignarlo a mano.
 * Volver a subir el mismo día reemplaza los datos de esa persona en ese día (no se duplican).
 */
import { bon } from '../bonificaciones/baseBon';
import { emparejador } from './calidad';
import { leerRolesPersonas, guardarRolPersona } from './datos';
import { claveParaBorrar } from '../claveBorrado';

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const limpio = s => String(s ?? '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

/** Número escrito como «99.000», «1,5», «26.40», «1.234,5» o ya número. */
export function aNumero(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let t = limpio(v).replace(/[^\d.,-]/g, '');
  if (!t) return null;
  const p = t.lastIndexOf('.'), c = t.lastIndexOf(',');
  if (p >= 0 && c >= 0) t = p > c ? t.replace(/,/g, '') : t.replace(/\./g, '').replace(',', '.');
  else if (c >= 0) t = (t.match(/,/g).length > 1) ? t.replace(/,/g, '') : t.replace(',', '.');
  else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
function aFecha(v) {
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
  const t = limpio(v);
  let m = t.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = t.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

/** Filas (arreglos de celdas) del archivo, sea tabla de página web (.xls del sistema), .xlsx o .csv. */
async function celdas(file) {
  const buf = await file.arrayBuffer();
  const inicio = new TextDecoder('latin1').decode(buf.slice(0, 2048)).toLowerCase();
  if (/<table|<div|<html|<tr/.test(inicio) && typeof DOMParser !== 'undefined') {
    let txt = new TextDecoder('utf-8').decode(buf);
    if (txt.includes('�')) txt = new TextDecoder('latin1').decode(buf);
    const doc = new DOMParser().parseFromString(txt, 'text/html');
    return [...doc.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('td,th')].map(td => limpio(td.textContent)));
  }
  const XLSX = await import('xlsx');
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const out = [];
  for (const n of wb.SheetNames) out.push(...XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' }).map(r => r.map(limpio)));
  return out;
}

/** Lee el archivo → { filas:[{ fecha, nombre, fules, minutos, rendimiento }], fechas, descartadas }. */
export async function leerExcelEmpaque(file) {
  if (!file) throw new Error('No se eligió ningún archivo.');
  if (!/\.(xls|xlsx|xlsm|ods|csv|htm|html)$/i.test(file.name || '')) throw new Error('El archivo debe ser el Excel de empaque (PackingReport .xls o .xlsx).');
  if (file.size === 0 || file.size > 25 * 1024 * 1024) throw new Error('El archivo está vacío o pesa más de 25 MB.');
  const filas = await celdas(file);
  let fecha = null, col = null, descartadas = 0;
  const out = [];
  for (const r of filas) {
    const n = r.map(norm);
    if (n.some(x => x.includes('nombre')) && n.some(x => x === 'feb' || x.includes('fules') || x.includes('feb'))) {
      col = { nombre: n.findIndex(x => x.includes('nombre')), fules: n.findIndex(x => x === 'feb' || x.includes('feb') || x.includes('fules')), minutos: n.findIndex(x => x.includes('minuto')), rend: n.findIndex(x => x.includes('rendimiento')), fecha: n.findIndex(x => x === 'fecha') };
      continue;
    }
    const f = r.map(aFecha).find(Boolean);
    if (!col || (f && r.filter(Boolean).length <= 2)) { if (f) fecha = f; continue; }   // fila con solo la fecha: empieza un día
    const nombre = r[col.nombre];
    if (!nombre || /^total/i.test(norm(nombre))) continue;
    const dia = (col.fecha >= 0 && aFecha(r[col.fecha])) || fecha;
    let fules = aNumero(r[col.fules]); const minutos = col.minutos >= 0 ? aNumero(r[col.minutos]) : null; const rend = col.rend >= 0 ? aNumero(r[col.rend]) : null;
    if (!dia || fules == null) { descartadas++; continue; }
    // «99.000» es 99 con tres decimales; si el rendimiento del archivo dice otra cosa, se usa la lectura que cuadra con él.
    if (rend != null && minutos > 0) { const alt = fules * 1000; if (Math.abs(alt * 60 / minutos - rend) < Math.abs(fules * 60 / minutos - rend)) fules = alt; }
    out.push({ fecha: dia, nombre: nombre.replace(/\s+/g, ' '), fules, minutos: minutos ?? 0, rendimiento: minutos > 0 ? Math.round(fules * 60 / minutos * 100) / 100 : rend });
  }
  if (!col) throw new Error('No encontré la tabla del reporte (columnas «Nombre del Empleado», «FEB», «Minutos Trabajados» y «Rendimiento»).');
  if (!out.length) throw new Error(fecha ? 'El reporte no trae empleados.' : 'No encontré la fecha del reporte.');
  // el mismo nombre dos veces el mismo día: se suman
  const m = new Map();
  for (const x of out) { const k = `${x.fecha}|${norm(x.nombre)}`; const a = m.get(k); if (a) { a.fules += x.fules; a.minutos += x.minutos; a.rendimiento = a.minutos > 0 ? Math.round(a.fules * 60 / a.minutos * 100) / 100 : null; } else m.set(k, { ...x }); }
  const lista = [...m.values()];
  return { filas: lista, fechas: [...new Set(lista.map(x => x.fecha))].sort(), descartadas };
}

/** Reconoce cada nombre en el catálogo. */
export function prepararReporte(filas, personas) {
  const buscar = emparejador(personas);
  return filas.map(f => { const hit = buscar(f.nombre); return { ...f, nombreArchivo: f.nombre, persona: hit?.p || null, via: hit?.via || null }; });
}

async function porLotes(tabla, filas, conflicto) {
  for (let i = 0; i < filas.length; i += 400) {
    const r = await bon.from(tabla).upsert(filas.slice(i, i + 400), { onConflict: conflicto });
    if (r.error) throw new Error(r.error.message);
  }
}
/** Guarda: las reconocidas en emp_reporte (mismo día + persona se reemplaza) y las demás quedan pendientes. A quien no tenía rol de empaque se le pone «Empacador». */
export async function guardarReporte(filas, archivo) {
  const asig = filas.filter(f => f.persona), pend = filas.filter(f => !f.persona);
  await porLotes('emp_reporte', asig.map(f => ({ fecha: f.fecha, persona_id: Number(f.persona.id), nombre: f.persona.nombre, fules: f.fules, minutos: f.minutos, rendimiento: f.rendimiento, archivo: archivo || null })), 'fecha,persona_id');
  if (pend.length) await porLotes('emp_reporte_pendiente', pend.map(f => ({ fecha: f.fecha, nombre: f.nombreArchivo, fules: f.fules, minutos: f.minutos, rendimiento: f.rendimiento, archivo: archivo || null })), 'fecha,nombre');
  for (const f of asig) {                                    // limpiar un pendiente viejo de ese mismo nombre y día (ya quedó reconocido)
    if (f.nombreArchivo) await bon.from('emp_reporte_pendiente').delete().eq('fecha', f.fecha).eq('nombre', f.nombreArchivo);
  }
  try {
    const roles = await leerRolesPersonas();
    for (const f of asig) if (!roles.get(Number(f.persona.id))) await guardarRolPersona(Number(f.persona.id), f.persona.nombre, 'empacador');
  } catch { /* el rol es una ayuda; si falla, los datos ya quedaron guardados */ }
  return { guardadas: asig.length, pendientes: pend.length };
}
export async function leerPendientesReporte() {
  const r = await bon.from('emp_reporte_pendiente').select('*').order('fecha', { ascending: false }).order('nombre').range(0, 999);
  if (r.error) throw new Error(r.error.message);
  return r.data || [];
}
/** Asigna a mano todos los días pendientes de ese nombre a una persona del catálogo. */
export async function asignarPendienteReporte(nombreArchivo, persona) {
  const q = await bon.from('emp_reporte_pendiente').select('*').eq('nombre', nombreArchivo).range(0, 999);
  if (q.error) throw new Error(q.error.message);
  const suyas = q.data || [];
  await porLotes('emp_reporte', suyas.map(f => ({ fecha: f.fecha, persona_id: Number(persona.id), nombre: persona.nombre, fules: f.fules, minutos: f.minutos, rendimiento: f.rendimiento, archivo: f.archivo })), 'fecha,persona_id');
  for (const f of suyas) { const r = await bon.from('emp_reporte_pendiente').delete().eq('fecha', f.fecha).eq('nombre', f.nombre); if (r.error) throw new Error(r.error.message); }
  try { const roles = await leerRolesPersonas(); if (!roles.get(Number(persona.id))) await guardarRolPersona(Number(persona.id), persona.nombre, 'empacador'); } catch { /* opcional */ }
}
export async function descartarPendienteReporte(fecha, nombre) {
  const r = await bon.from('emp_reporte_pendiente').delete().eq('fecha', fecha).eq('nombre', nombre); if (r.error) throw new Error(r.error.message);
}
/** Borra lo cargado del Excel para un día (por si se subió el archivo equivocado). */
export async function borrarReporteDia(fecha) {
  const c = await claveParaBorrar('Borrar lo cargado de ese día', `Se elimina de la base el reporte de Empaque del ${fecha}.`);
  const r = await bon.from('emp_reporte').delete().eq('fecha', fecha).conClave(c); if (r.error) throw new Error(r.error.message);
}
