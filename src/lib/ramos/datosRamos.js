/**
 * Recetas de ramos · datos. Viven en la BASE DE BONIFICACIONES (tablas ram_*), siempre a través de /api/bonificaciones.
 *  · Lee todo (son pocas: ~90 recetas) y lo arma como «documentos»: { id, codigo, variante, …, rosas[], verdes[], fotos[] }.
 *  · Guarda una copia en este equipo: si se va el internet, la libreta se sigue viendo (los cambios sí necesitan conexión).
 *  · Si todavía no se corrió el SQL, muestra la libreta original (solo lectura) y lo dice.
 *  · Nada se borra: quitar = activo false; archivar = archivado true. Cada guardado deja su respaldo en ram_version.
 */
import { bon, fotoRamoSubir, fotoRamoUrls } from '../bonificaciones/baseBon';

const CACHE = 'tm_ramos_cache_v1';
export const SIGLAS = [['Ruscus', 'RS'], ['Lirope', 'LP'], ['Brillantina', 'BB'], ['Cocculus', 'CC'], ['Eucalipto baby', 'E2'], ['Silverdolar', 'E1'], ['Limpidium', '6R'], ['Palmas', 'PB'], ['Mirto', 'MM'], ['Leucadendro', 'RD'], ['Helecho', 'LL'], ['Green ball', '6E'], ['Pompon daisy', 'OA'], ['Limonium', 'LM'], ['Liatris', 'LZ'], ['Pompon cushion', 'CU'], ['Clavel', 'S2'], ['Minicavel', 'MC'], ['Pompon novedades', 'NV'], ['Lirios asiáticos', 'LA'], ['Verónicas', 'VC'], ['Spark', 'SZ'], ['Sinesis', 'SE'], ['Lirio oriental', 'LO'], ['Stock spray', 'SY'], ['Snapdragon', 'SN'], ['Pompon confetti', 'CF'], ['Girasol', 'SU'], ['Statice', 'JA']];

export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); }));
export const ramoVacio = () => ({ id: uuid(), codigo: '', variante: '', cliente: '', grado: '', nota: '', pagina: null, confianza: 'alta', archivado: false, rosas: [], verdes: [], fotos: [] });
const sinTabla = e => e && (e.code === 'PGRST205' || e.code === '42P01' || /schema cache|does not exist|Could not find the table/i.test(e.message || ''));

/** Lee una tabla completa por páginas de 1000. */
async function todo(tabla, orden = 'id') {
  const filas = [];
  for (let a = 0; a < 20000; a += 1000) {
    const { data, error } = await bon.from(tabla).select('*').order(orden).range(a, a + 999);
    if (error) throw error;
    filas.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return filas;
}

/** Filas de la base → documentos de receta. */
export function armar({ recetas, rosas, verdes, catalogo, fotos }) {
  const cat = new Map(catalogo.map(c => [c.id, c]));
  const por = (xs, k) => { const m = new Map(); for (const x of xs) { const l = m.get(x[k]) || []; l.push(x); m.set(x[k], l); } return m; };
  const R = por(rosas, 'receta_id'), V = por(verdes, 'receta_id'), F = por(fotos, 'receta_id');
  return recetas.map(r => ({
    id: r.id, codigo: r.codigo, variante: r.variante, cliente: r.cliente, grado: r.grado, nota: r.nota,
    pagina: r.libreta_pagina, confianza: r.confianza, archivado: !!r.archivado, actualizado: r.actualizado_en, creado: r.creado_en,
    rosas: (R.get(r.id) || []).sort((a, b) => a.orden - b.orden).map(x => ({ id: x.id, orden: x.orden, color: x.color, cantidad: x.cantidad, activo: x.activo })),
    verdes: (V.get(r.id) || []).sort((a, b) => a.orden - b.orden).map(v => {
      const c = cat.get(v.catalogo_id);
      return { id: v.id, orden: v.orden, verde_id: v.catalogo_id, nombre: c?.nombre ?? v.nombre_original ?? '—', tipo: c?.tipo ?? 'flor', sigla: c?.sigla || null,
        original: v.nombre_original, cantidad: v.cantidad, inferida: v.cantidad_inferida, color: v.color, distancia: v.distancia, posicion: v.posicion, nota: v.nota, activo: v.activo };
    }),
    fotos: (F.get(r.id) || []).filter(f => f.activo !== false).map(f => ({ id: f.id, ruta: f.ruta, tipo: f.tipo, creado: f.creado_en })),
  }));
}

function guardarCache(d) { try { localStorage.setItem(CACHE, JSON.stringify({ ...d, guardado: new Date().toISOString() })); } catch { /* sin espacio: no pasa nada */ } }
function leerCache() { try { return JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch { return null; } }

/** La libreta transcrita (la que trajo «ramos-finca»), para cuando aún no existen las tablas. */
async function libretaOriginal() {
  const { default: j } = await import('./libretaOriginal.json');
  const catalogo = [...new Map(j.ramos.flatMap(r => r.verdes).map(v => [v.nombre, { id: v.verde_id, nombre: v.nombre, tipo: v.tipo }])).values()];
  return { ramos: j.ramos.map(r => ({ ...r, verdes: r.verdes.map(v => ({ ...v, sigla: (SIGLAS.find(s => s[0] === v.nombre) || [])[1] || null })) })), catalogo };
}

/**
 * Carga la libreta. Devuelve { ramos, catalogo, origen, aviso }:
 *  origen 'base' (de la base de Bonificaciones) · 'copia' (sin conexión: la última copia del equipo) · 'libreta' (falta el SQL: solo lectura).
 */
export async function cargarRamos() {
  try {
    const [recetas, rosas, verdes, catalogo, fotos] = await Promise.all([
      todo('ram_receta'), todo('ram_rosa'), todo('ram_verde'), todo('ram_catalogo', 'nombre'), todo('ram_foto'),
    ]);
    const d = { ramos: armar({ recetas, rosas, verdes, catalogo, fotos }), catalogo };
    guardarCache(d);
    return { ...d, origen: 'base', aviso: null };
  } catch (e) {
    if (sinTabla(e)) {
      const l = await libretaOriginal();
      return { ...l, origen: 'libreta', aviso: 'Falta correr el SQL de Recetas de ramos en la base de BONIFICACIONES. Mientras tanto ves la libreta original y no se puede corregir.' };
    }
    const c = leerCache();
    if (c?.ramos?.length) return { ramos: c.ramos, catalogo: c.catalogo || [], origen: 'copia', aviso: `Sin conexión con la base: ves la copia guardada en este equipo (${new Date(c.guardado).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}). Para corregir hace falta internet.` };
    if (e?.code === '42501' || e?.code === '403') throw e;
    const l = await libretaOriginal();
    return { ...l, origen: 'libreta', aviso: `No se pudo leer la base (${e?.message || 'error'}). Ves la libreta original, solo lectura.` };
  }
}

/** Documento → filas, y las guarda. motivo: 'crear' | 'corregir' | 'archivar' | 'restaurar'. Devuelve el documento guardado. */
export async function guardarReceta(doc, catalogo, motivo = 'corregir') {
  const ok = r => { if (r.error) throw r.error; return r.data; };
  // 1) verdes nuevos al catálogo (por nombre)
  const conocidos = new Map(catalogo.map(c => [c.nombre.toLowerCase(), c]));
  const nuevos = [];
  const verdes = doc.verdes.map(v => {
    const c = conocidos.get(String(v.nombre).trim().toLowerCase());
    if (c) return { ...v, verde_id: c.id, nombre: c.nombre, tipo: v.tipo || c.tipo };
    const n = { id: v.verde_id || uuid(), nombre: String(v.nombre).trim(), tipo: v.tipo || 'flor' };
    conocidos.set(n.nombre.toLowerCase(), n); nuevos.push(n);
    return { ...v, verde_id: n.id, nombre: n.nombre };
  });
  if (nuevos.length) ok(await bon.from('ram_catalogo').upsert(nuevos.map(n => ({ id: n.id, nombre: n.nombre, tipo: n.tipo })), { onConflict: 'id' }));
  // 2) la receta y sus líneas (las «quitadas» se guardan con activo = false)
  ok(await bon.from('ram_receta').upsert({
    id: doc.id, codigo: doc.codigo, variante: doc.variante || null, cliente: doc.cliente || null, grado: doc.grado || null, nota: doc.nota || null,
    libreta_pagina: doc.pagina ?? null, confianza: doc.confianza || 'media', archivado: !!doc.archivado,
  }, { onConflict: 'id' }));
  if (doc.rosas.length) ok(await bon.from('ram_rosa').upsert(doc.rosas.map((r, i) => ({ id: r.id, receta_id: doc.id, orden: i, cantidad: Math.max(0, Number(r.cantidad) || 0), color: r.color || null, activo: r.activo !== false })), { onConflict: 'id' }));
  if (verdes.length) ok(await bon.from('ram_verde').upsert(verdes.map((v, i) => ({
    id: v.id, receta_id: doc.id, orden: i, catalogo_id: v.verde_id, cantidad: Math.max(0, Number(v.cantidad) || 0), cantidad_inferida: !!v.inferida,
    nombre_original: v.original || v.nombre, color: v.color || null, distancia: v.distancia || null, posicion: v.posicion || null, nota: v.nota || null, activo: v.activo !== false,
  })), { onConflict: 'id' }));
  const final = { ...doc, verdes, actualizado: new Date().toISOString() };
  // 3) el respaldo de este cambio
  ok(await bon.from('ram_version').insert({ receta_id: doc.id, motivo, datos: { ...final, fotos: undefined } }));
  return { doc: final, nuevos };
}

/** Historial de una receta (lo más nuevo primero). */
export async function historialReceta(id) {
  const { data, error } = await bon.from('ram_version').select('id, motivo, creado_por, creado_en, datos').eq('receta_id', id).order('creado_en', { ascending: false }).limit(40);
  if (error) throw error;
  return data || [];
}

/** Achica la foto en el equipo antes de subirla (lado largo 1400 px, JPEG ~80 %). */
async function reducir(file, max = 1400) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.82, blob;
  do { blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); q -= 0.12; } while (blob.size > 900000 && q > 0.3);
  return blob;
}
const aBase64 = blob => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = mal; r.readAsDataURL(blob); });

export async function subirFoto(recetaId, file) {
  const blob = await reducir(file);
  const { data, error } = await fotoRamoSubir({ receta_id: recetaId, base64: await aBase64(blob) });
  if (error) throw error;
  return data;   // { id, ruta, tipo, creado }
}
export async function quitarFoto(id) {
  const { error } = await bon.from('ram_foto').update({ activo: false }).eq('id', id);
  if (error) throw error;
}
const urlsCache = new Map();
export async function urlsFotos(rutas) {
  const faltan = rutas.filter(r => { const c = urlsCache.get(r); return !c || c.vence < Date.now(); });
  if (faltan.length) {
    const { data, error } = await fotoRamoUrls(faltan);
    if (error) throw error;
    for (const x of data || []) urlsCache.set(x.ruta, { url: x.url, vence: Date.now() + 50 * 60 * 1000 });
  }
  return Object.fromEntries(rutas.map(r => [r, urlsCache.get(r)?.url || null]));
}

/** Ajustes de este equipo. */
const AJ = 'tm_ramos_ajustes';
export const leerAjustes = () => { try { return { modoVerdes: 'todo', ...JSON.parse(localStorage.getItem(AJ) || '{}') }; } catch { return { modoVerdes: 'todo' }; } };
export const guardarAjustes = a => { try { localStorage.setItem(AJ, JSON.stringify(a)); } catch { /* nada */ } };
const REC = 'tm_ramos_recientes';
export const leerRecientes = () => { try { return JSON.parse(localStorage.getItem(REC) || '[]'); } catch { return []; } };
export const anotarReciente = id => { try { localStorage.setItem(REC, JSON.stringify([id, ...leerRecientes().filter(x => x !== id)].slice(0, 8))); } catch { /* nada */ } };

/** Quién puede corregir: Administrador, Ingeniero, Digitador, Supervisor, Formador, Supervisora y Formador de empaque, o edición propia «editar». */
export const RAM_EDITAN = ['administrador', 'ingeniero', 'digitador', 'supervisor', 'formador', 'super_empaque', 'formador_empaque'];
export const puedeCorregir = s => !!s && (s.rol === 'administrador' || s.edicion === 'editar' || (s.edicion !== 'ver' && RAM_EDITAN.includes(s.rol)));
