/**
 * Calidad de empaque: lee el Excel «BD_APP» (hoja BD), empareja cada operario con el catálogo de Personas por nombre
 * (sin importar el orden de las palabras ni las tildes), le asigna su código/ID y promedia las evaluaciones repetidas
 * (misma fecha + persona + labor). Lo que no se reconoce queda en una lista para asignar a mano.
 */
import { bon } from '../bonificaciones/baseBon';
import { clavePorNombre, parecidoNombres } from '../personasUtil';

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const aNum = v => { if (v == null || v === '') return null; const t = String(v).replace('%', '').replace(',', '.').trim(); const n = Number(t); if (!Number.isFinite(n)) return null; return /%/.test(String(v)) || n > 1 ? n : n * 100; };
const aFecha = v => {
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
  const m = String(v || '').trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const i = String(v || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/); return i ? `${i[1]}-${i[2]}-${i[3]}` : null;
};
export const LABORES = { clasificacion: 'Clasificación', boncheo: 'Boncheo', encapuche: 'Encapuche', empaque: 'Empaque' };

/** Lee el archivo y devuelve las evaluaciones: [{ fecha, nombre, labor, proceso, producto }]. */
export async function leerExcelCalidad(file) {
  if (!file) throw new Error('No se eligió ningún archivo.');
  if (!/\.(ods|xlsx|xlsm|xls)$/i.test(file.name || '')) throw new Error('El archivo debe ser el Excel de calidad (.ods, .xlsx o .xls).');
  if (file.size === 0 || file.size > 25 * 1024 * 1024) throw new Error('El archivo está vacío o pesa más de 25 MB.');
  const XLSX = await import('xlsx');
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true, dense: false });
  const hoja = wb.Sheets.BD || wb.Sheets[wb.SheetNames.find(n => norm(n) === 'bd')];
  if (!hoja) throw new Error('No encontré la hoja «BD» en el archivo.');
  const filas = XLSX.utils.sheet_to_json(hoja, { raw: false, dateNF: 'dd/mm/yyyy', defval: '' });
  if (!filas.length) throw new Error('La hoja BD no tiene filas.');
  const cols = Object.keys(filas[0]), buscar = re => cols.find(c => re.test(norm(c)));
  const cF = buscar(/^fecha$/), cO = buscar(/^operario$/), cL = buscar(/^labor$/), cP = buscar(/^% conformidad proceso\/sst$/), cQ = buscar(/^% conformidad producto$/);
  if (!cF || !cO || !cL || !cP || !cQ) throw new Error('Faltan columnas en la hoja BD (FECHA, OPERARIO, LABOR, % Conformidad Proceso/SST y % Conformidad Producto).');
  const out = []; let sin = 0;
  for (const f of filas) {
    const fecha = aFecha(f[cF]), nombre = String(f[cO] || '').trim().replace(/\s+/g, ' '), l = norm(f[cL]);
    const labor = l.startsWith('clasif') ? LABORES.clasificacion : l.startsWith('bonch') ? LABORES.boncheo : l.startsWith('encap') ? LABORES.encapuche : l.startsWith('empaq') ? LABORES.empaque : null;
    const proceso = aNum(f[cP]), producto = aNum(f[cQ]);
    if (!fecha || !nombre || !labor || (proceso == null && producto == null)) { sin++; continue; }
    out.push({ fecha, nombre, labor, proceso, producto });
  }
  return { evaluaciones: out, descartadas: sin, total: filas.length };
}

/** Busca a una persona del catálogo por nombre (sin importar orden de palabras ni tildes; o casi igual si hay UNA candidata clara). Devuelve { p, via } o null. */
export function emparejador(personas) {
  const porClave = new Map();
  for (const p of personas) { const k = clavePorNombre(p.nombre); if (k && !porClave.has(k)) porClave.set(k, p); }
  const memo = new Map();
  return nombre => {
    const k = clavePorNombre(nombre);
    if (memo.has(k)) return memo.get(k);
    let p = porClave.get(k) || null, via = p ? 'nombre' : null;
    if (!p) {                                    // casi igual (una palabra de más o de menos): solo si hay UNA candidata clara
      let mejor = null, seg = 0;
      for (const c of personas) { const s = parecidoNombres(nombre, c.nombre); if (s > (mejor?.s ?? 0)) { seg = mejor?.s ?? 0; mejor = { c, s }; } else if (s > seg) seg = s; }
      if (mejor && mejor.s >= 0.75 && mejor.s - seg >= 0.15) { p = mejor.c; via = 'parecido'; }
    }
    memo.set(k, p ? { p, via } : null);
    return memo.get(k);
  };
}

/** Promedia las repetidas por fecha + persona + labor y empareja con el catálogo. */
export function prepararCalidad(evaluaciones, personas) {
  const buscar = emparejador(personas);
  const grupos = new Map();
  for (const e of evaluaciones) {
    const hit = buscar(e.nombre);
    const llave = `${e.fecha}|${hit ? hit.p.id : 'N:' + clavePorNombre(e.nombre)}|${e.labor}`;
    const g = grupos.get(llave) || { fecha: e.fecha, labor: e.labor, nombre: hit ? hit.p.nombre : e.nombre, persona: hit?.p || null, via: hit?.via || null, nombreArchivo: e.nombre, s: [], pr: [], po: [], n: 0 };
    const v = [e.proceso, e.producto].filter(x => x != null);
    g.s.push(v.reduce((a, b) => a + b, 0) / v.length); if (e.proceso != null) g.pr.push(e.proceso); if (e.producto != null) g.po.push(e.producto); g.n++;
    grupos.set(llave, g);
  }
  const media = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 100) / 100 : null);
  const filas = [...grupos.values()].map(g => ({ fecha: g.fecha, labor: g.labor, nombre: g.nombre, nombreArchivo: g.nombreArchivo, persona: g.persona, via: g.via, puntaje: media(g.s), proceso: media(g.pr), producto: media(g.po), n: g.n }));
  return { asignadas: filas.filter(f => f.persona), pendientes: filas.filter(f => !f.persona) };
}

async function porLotes(tabla, filas, conflicto) {
  for (let i = 0; i < filas.length; i += 400) {
    const r = await bon.from(tabla).upsert(filas.slice(i, i + 400), { onConflict: conflicto });
    if (r.error) throw new Error(r.error.message);
  }
}
/** Guarda lo ya asignado (se suma a lo que había: la misma fecha + persona + labor se reemplaza) y deja aparte lo pendiente. */
export async function guardarCalidad({ asignadas, pendientes }) {
  await porLotes('emp_calidad', asignadas.map(f => ({ fecha: f.fecha, persona_id: f.persona.id, nombre: f.nombre, labor: f.labor, puntaje: f.puntaje, proceso: f.proceso, producto: f.producto, n: f.n })), 'fecha,persona_id,labor');
  if (pendientes.length) await porLotes('emp_calidad_pendiente', pendientes.map(f => ({ fecha: f.fecha, nombre: f.nombreArchivo, labor: f.labor, puntaje: f.puntaje, proceso: f.proceso, producto: f.producto, n: f.n })), 'fecha,nombre,labor');
}
export async function leerPendientes() {
  const out = [];
  for (let a = 0; a < 5000; a += 1000) {
    const r = await bon.from('emp_calidad_pendiente').select('*').order('nombre').range(a, a + 999);
    if (r.error) throw new Error(r.error.message);
    out.push(...(r.data || []));
    if ((r.data || []).length < 1000) break;
  }
  return out;
}
/** Asigna a mano todas las evaluaciones pendientes de ese nombre a una persona del catálogo. */
export async function asignarPendiente(nombreArchivo, persona) {
  const q = await bon.from('emp_calidad_pendiente').select('*').eq('nombre', nombreArchivo).range(0, 999);
  if (q.error) throw new Error(q.error.message);
  const suyas = q.data || [];
  await porLotes('emp_calidad', suyas.map(f => ({ fecha: f.fecha, persona_id: persona.id, nombre: persona.nombre, labor: f.labor, puntaje: f.puntaje, proceso: f.proceso, producto: f.producto, n: f.n })), 'fecha,persona_id,labor');
  for (const f of suyas) { const r = await bon.from('emp_calidad_pendiente').delete().eq('fecha', f.fecha).eq('nombre', f.nombre).eq('labor', f.labor); if (r.error) throw new Error(r.error.message); }
}
/** Calidad guardada de un rango (para la pantalla y el QR): [{ fecha, persona_id, labor, puntaje, n }]. */
export async function leerCalidadRango(desde, hasta, personaId) {
  let q = bon.from('emp_calidad').select('*').gte('fecha', desde).lte('fecha', hasta);
  if (personaId != null) q = q.eq('persona_id', personaId);
  const r = await q.order('fecha').range(0, 999);
  if (r.error) throw new Error(r.error.message);
  return r.data || [];
}
