/**
 * Acceso a la SEGUNDA base de datos (la de Bonificaciones). Se escribe igual que con Supabase —
 * bon.from('bon_personas').select('*').eq('temporada_id', 1).order('nombre').range(0, 999) — pero NO se conecta directo:
 * cada consulta viaja a /api/bonificaciones con la sesión de la base principal, y el servidor decide si se permite.
 * Liviano a propósito (lo usa el arranque para saber si hay temporada activa).
 */
import { supabase } from '../supabaseClient';

async function token() {
  try { const { data } = await supabase.auth.getSession(); return data?.session?.access_token || ''; } catch { return ''; }
}
async function ejecutar(cuerpo) {
  const t = await token();
  if (!t) return { data: null, error: { message: 'No hay sesión.', code: '401' } };
  let r;
  try { r = await fetch('/api/bonificaciones', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` }, body: JSON.stringify(cuerpo), cache: 'no-store' }); }
  catch { return { data: null, error: { message: 'Sin conexión con el servidor de Bonificaciones.', code: 'RED' } }; }
  let j = null;
  try { j = await r.json(); } catch { /* respuesta vacía */ }
  if (!r.ok) {
    if (r.status === 404 && !j) return { data: null, error: { message: 'El servidor todavía no tiene la función de Bonificaciones (falta subir esta versión a Vercel).', code: 'SIN_API' } };
    return { data: null, error: { message: j?.error || `Error ${r.status}`, code: j?.codigo || String(r.status) } };
  }
  return { data: j?.data ?? null, error: null };
}

class Consulta {
  constructor(tabla) { this.c = { tabla, op: 'select', select: '*', filtros: [], orden: [] }; }
  select(cols = '*') { if (this.c.op === 'select') this.c.select = cols; else { this.c.devolver = true; this.c.select = cols; } return this; }
  insert(datos) { this.c.op = 'insert'; this.c.datos = datos; return this; }
  upsert(datos, o = {}) { this.c.op = 'upsert'; this.c.datos = datos; if (o.onConflict) this.c.onConflict = o.onConflict; if (o.ignorarDuplicados) this.c.ignorarDuplicados = true; return this; }
  update(datos) { this.c.op = 'update'; this.c.datos = datos; return this; }
  delete() { this.c.op = 'delete'; return this; }
  conClave(clave) { this.c.clave = String(clave ?? ''); return this; }   // v1.56.3: borrados grandes piden la clave
  eq(col, v) { this.c.filtros.push([col, 'eq', v]); return this; }
  in(col, v) { this.c.filtros.push([col, 'in', v]); return this; }
  gte(col, v) { this.c.filtros.push([col, 'gte', v]); return this; }
  lte(col, v) { this.c.filtros.push([col, 'lte', v]); return this; }
  order(col, o = {}) { this.c.orden.push([col, o.ascending !== false]); return this; }
  range(a, z) { this.c.rango = [a, z]; return this; }
  limit(n) { this.c.limite = n; return this; }
  single() { this.c.unico = 'single'; return this; }
  maybeSingle() { this.c.unico = 'maybe'; return this; }
  then(ok, mal) { return ejecutar(this.c).then(ok, mal); }
}

export const bon = { from: tabla => new Consulta(tabla) };
/** Recetas de ramos: sube una foto (JPEG en base64, ya achicada) → { id, ruta, tipo, creado }. */
export const fotoRamoSubir = ({ receta_id, base64 }) => ejecutar({ op: 'ram_foto_subir', receta_id, base64 });
/** Recetas de ramos: enlaces temporales (1 hora) para ver fotos → [{ ruta, url }]. */
export const fotoRamoUrls = rutas => ejecutar({ op: 'ram_foto_urls', rutas });
/** (Administrador) Revisa la conexión con la base de Bonificaciones: variables, que conecte y que existan las tablas. */
export const diagnosticarBon = () => ejecutar({ op: 'diagnostico' });
/** Espacio que usa la base de Bonificaciones y lo que ocupa cada tabla: { usado_mb, tablas: [{ tabla, bytes, filas }] }. */
export const almacenamientoBon = () => ejecutar({ op: 'almacenamiento' });
