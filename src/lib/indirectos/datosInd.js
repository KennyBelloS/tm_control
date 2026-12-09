/**
 * Indirectos · Aseguramiento — lectura y guardado en la BASE DE BONIFICACIONES (tablas ind_auditoria e ind_lista),
 * siempre por /api/bonificaciones (el navegador nunca habla directo con esa base).
 */
import { bon } from '../bonificaciones/baseBon';

export function problemaTabla(e) {
  if (!e) return null;
  const m = String(e.message || ''), c = String(e.code || '');
  if (['42P01', 'PGRST205'].includes(c) || /does not exist|schema cache|Could not find the table/i.test(m)) return { tipo: 'sin-tabla', mensaje: m };
  if (c === 'SIN_API' || /Consulta no permitida/i.test(m)) return { tipo: 'servidor', mensaje: m };
  return { tipo: 'otro', mensaje: m || 'No se pudo leer.' };
}

const SQL = 'supabase/indirectos_bonificaciones.sql';
export const textoSinTabla = `Falta preparar la base: corre ${SQL} en la base de BONIFICACIONES (no en la principal).`;
export function mensajeError(e) {
  const p = problemaTabla(e);
  if (p?.tipo === 'sin-tabla') return textoSinTabla;
  if (p?.tipo === 'servidor') return 'Vercel todavía tiene la versión anterior: sube esta versión y espera a que publique.';
  return e?.message || 'No se pudo leer Indirectos.';
}

async function todas(tabla, select, orden) {
  const out = [];
  for (let desde = 0; desde < 100000; desde += 1000) {
    let q = bon.from(tabla).select(select);
    for (const o of orden) q = q.order(o, { ascending: true });
    const { data, error } = await q.range(desde, desde + 999);
    if (error) return { data: null, error };
    out.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return { data: out, error: null };
}

/** → { auditorias, lista, problema } (problema: null | { tipo: 'sin-tabla' | 'servidor' | 'otro', mensaje }) */
export async function cargarIndirectos() {
  const [a, l] = await Promise.all([
    todas('ind_auditoria', 'id, fecha, semana, supervisor, operario, colaborador_id, labor, items, muestra, evaluados, incumplimientos, conf_proceso, conf_producto, archivo, cargado_en', ['fecha', 'id']),
    todas('ind_lista', 'tipo, nombre, codigo', ['tipo', 'nombre'])
  ]);
  if (a.error) return { auditorias: [], lista: [], problema: problemaTabla(a.error) };
  return {
    auditorias: (a.data || []).map(x => ({ ...x, conf_proceso: x.conf_proceso === null ? null : Number(x.conf_proceso), conf_producto: x.conf_producto === null ? null : Number(x.conf_producto), items: x.items || {}, muestra: x.muestra || {} })),
    lista: l.error ? [] : l.data || [], problema: null
  };
}

/**
 * Guarda lo leído del Excel. Una auditoría con el mismo ID se ACTUALIZA (subir el libro otra vez no duplica nada);
 * las listas OPERARIOS y SUPERVISORES se agregan o actualizan. Nada se borra.
 * → { nuevas, actualizadas, lista }
 */
export async function guardarIndirectos({ auditorias, operarios = [], supervisores = [] }, idsExistentes = new Set(), alAvanzar) {
  let hechas = 0;
  for (let i = 0; i < auditorias.length; i += 400) {
    const lote = auditorias.slice(i, i + 400);
    const { error } = await bon.from('ind_auditoria').upsert(lote, { onConflict: 'id' });
    if (error) throw new Error(mensajeError(error));
    hechas += lote.length; alAvanzar?.(hechas, auditorias.length);
  }
  const lista = [...operarios.map(o => ({ tipo: 'operario', nombre: o.nombre, codigo: o.codigo })), ...supervisores.map(o => ({ tipo: 'supervisor', nombre: o.nombre, codigo: o.codigo }))];
  for (let i = 0; i < lista.length; i += 500) {
    const { error } = await bon.from('ind_lista').upsert(lista.slice(i, i + 500), { onConflict: 'tipo,nombre' });
    if (error) throw new Error(mensajeError(error));
  }
  const nuevas = auditorias.filter(a => !idsExistentes.has(a.id)).length;
  return { nuevas, actualizadas: auditorias.length - nuevas, lista: lista.length };
}
