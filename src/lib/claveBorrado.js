/**
 * v1.57.0 · Eliminar VARIAS cosas a la vez pide la CLAVE (quitar una sola no).
 *
 * · Base PRINCIPAL: `permisoBorrado()` pide la clave y la manda a la base (pedir_permiso_borrado). La base la revisa, anota quién fue y
 *   da permiso a ese usuario por 2 minutos. Sin ese permiso la base RECHAZA el borrado aunque alguien se salte la app.
 * · Base de BONIFICACIONES: `claveParaBorrar()` pide la clave y se manda con el borrado (.conClave); la revisa el servidor.
 *
 * La clave nunca está en la app: solo la conoce la base (cifrada). Si se cancela, no se elimina nada.
 */
import { supabase } from './supabaseClient';
import { pedirClave } from '../components/PedirClave';

export class BorradoCancelado extends Error {
  constructor() { super('No se eliminó nada (cancelado).'); this.cancelado = true; }
}
export const esCancelado = e => !!e?.cancelado;

/** Pide la clave en pantalla. Devuelve lo escrito o lanza BorradoCancelado. */
export async function claveParaBorrar(titulo, detalle) {
  const clave = await pedirClave({ titulo, detalle });
  if (!clave) throw new BorradoCancelado();
  return clave;
}

const faltaSql = e => /pedir_permiso_borrado|PGRST202|42883|schema cache/i.test(`${e?.code || ''} ${e?.message || ''}`);

/** Pide la clave y la revisa la base PRINCIPAL. Si está bien, queda permiso por 2 minutos para eliminar. */
export async function permisoBorrado(titulo, detalle) {
  const clave = await claveParaBorrar(titulo, detalle);
  const { data, error } = await supabase.rpc('pedir_permiso_borrado', { p_clave: clave, p_que: String(titulo || '').slice(0, 200) });
  if (error) {
    if (faltaSql(error)) throw new Error('Falta correr en la base PRINCIPAL el SQL «clave en todo lo que se elimina» (v1.57.0). Hasta entonces no se elimina nada.');
    throw new Error(error.message || 'No se pudo revisar la clave.');
  }
  if (!data?.ok) throw new Error(data?.error || 'Clave equivocada: no se eliminó nada.');
  return true;
}
