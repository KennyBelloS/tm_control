/** COPIA AUTOMÁTICA (cada 5 días) DESDE EL SERVIDOR: no depende de que un administrador abra la app. Mismo formato .tmbackup que genera y lee la app. */
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { TABLAS } from '../src/lib/respaldoGlobal.js';
import { armarBackup, archivoBackup, debeRespaldoAutomatico } from '../src/lib/respaldoBD.js';
import { createClient } from '@supabase/supabase-js';
import { configBon } from './bonificaciones.js';

async function leerTabla(cliente, tabla) {
  const out = [];
  for (let d = 0; ; d += 1000) {
    let q = cliente.from(tabla).select('*').range(d, d + 999);
    if (typeof AbortSignal?.timeout === 'function' && q.abortSignal) q = q.abortSignal(AbortSignal.timeout(15000));   // nunca se queda colgada
    const { data, error } = await q;
    if (error) { if (['42P01', 'PGRST205'].includes(error.code) || /does not exist|schema cache|Could not find/i.test(error.message || '')) return []; throw new Error(`${tabla}: ${error.message}`); }
    out.push(...(data || [])); if (!data || data.length < 1000) break;
  }
  return out;
}

/** Cliente de la base de Bonificaciones con la llave de servicio (o null si no está configurada). */
function clienteBonServidor() {
  const { url, llave, problemas } = configBon();
  return url && llave && !problemas.length ? createClient(url, llave, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

/**
 * v1.56.1 · COPIA COMPLETA: TODAS las tablas de la base principal y de la base de Bonificaciones.
 * Se guarda en el almacenamiento «respaldos» de la base principal Y TAMBIÉN en el de la base de Bonificaciones
 * (si una de las dos se pierde, la copia sigue en la otra). NINGUNA copia se borra.
 */
export async function crearBackupServidor(cliente, hoy) {
  const bonC = clienteBonServidor();
  const filas = {}, hashes = {}; let errorBon = null;
  for (const t of TABLAS) {
    const c = t.base === 'bon' ? bonC : cliente;
    if (t.base === 'bon') { if (errorBon) { filas[t.tabla] = []; hashes[t.tabla] = createHash('sha256').update('[]').digest('hex'); continue; } try { filas[t.tabla] = c ? await leerTabla(c, t.tabla) : []; } catch (e) { filas[t.tabla] = []; errorBon = e.message; } }   // si Bonificaciones falla, la copia principal igual se guarda
    else filas[t.tabla] = c ? await leerTabla(c, t.tabla) : [];
    hashes[t.tabla] = createHash('sha256').update(JSON.stringify(filas[t.tabla])).digest('hex');
  }
  const objeto = armarBackup({ filas, hashes, origen: 'automatica' });
  const gz = gzipSync(JSON.stringify(objeto)), nombre = archivoBackup(objeto.rango, hoy);
  const sub = await cliente.storage.from('respaldos').upload(`auto/${nombre}`, gz, { contentType: 'application/gzip', upsert: true });
  if (sub.error) throw new Error(`No se pudo guardar la copia en el almacenamiento: ${sub.error.message}`);
  let segunda = false;
  if (bonC) { try { const r2 = await bonC.storage.from('respaldos').upload(`principal/${nombre}`, gz, { contentType: 'application/gzip', upsert: true }); segunda = !r2.error; } catch { /* sin bucket todavía */ } }
  const ev = await cliente.from('respaldo_eventos').insert({ usuario_nombre: 'Automático (servidor)', accion: 'backup_mensual', detalle: { nombre: nombre.replace(/\.tmbackup$/, ''), filas: objeto.resumen.total, bytes: gz.length, desde: objeto.rango.primero, hasta: objeto.rango.ultimo, origen: 'servidor', con_bonificaciones: !!bonC && !errorBon, segunda_copia: segunda, ...(errorBon ? { error_bonificaciones: errorBon } : {}) } });
  if (ev.error) throw new Error(ev.error.message);
  return { nombre: nombre.replace(/\.tmbackup$/, ''), total: objeto.resumen.total, bytes: gz.length, segundaCopia: segunda };
}

/** Fecha de hoy en Colombia (UTC−5 todo el año). */
export const hoyColombia = (ahora = new Date()) => new Date(ahora.getTime() - 5 * 3600e3).toISOString().slice(0, 10);

/** La copia automática (cada día): solo si la última automática tiene 15 días o más. `respaldo` y `ahora` se pueden inyectar para probarlo. */
export async function respaldoMensual(cliente, { ahora = new Date(), respaldo = crearBackupServidor } = {}) {
  const hoy = hoyColombia(ahora);
  const { data } = await cliente.from('respaldo_eventos').select('fecha').eq('accion', 'backup_mensual').order('fecha', { ascending: false }).limit(1);
  if (!debeRespaldoAutomatico({ hoy, ultimoAutomatico: data?.[0]?.fecha || null })) return { hecho: false };
  return { hecho: true, ...(await respaldo(cliente, hoy)) };
}
