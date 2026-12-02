/**
 * CONTROL DE ACCESOS (navegador). Cada equipo (navegador o celular) guarda un código aleatorio; con él el servidor sabe qué equipo es,
 * lo anota cuando alguien entra y puede negarle la entrada. Si la consulta falla (sin internet, servidor no listo) NO se bloquea a nadie,
 * salvo que ese equipo ya se hubiera marcado como denegado antes: esa marca se recuerda para que siga sin ver ni el inicio de sesión.
 */
import { supabase } from './supabaseClient';

const K = 'tm_dispositivo', KB = 'tm_acceso_negado', OK = /^[A-Za-z0-9-]{16,64}$/;
const leerCookie = () => { try { return (document.cookie.match(/(?:^|;\s*)tm_dispositivo=([A-Za-z0-9-]+)/) || [])[1] || null; } catch { return null; } };
const nuevoId = () => { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch { /* sin crypto */ } return `d${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 8)}`; };

/** El código de este equipo (se crea la primera vez). Vive en el almacenamiento del navegador y en una cookie, por si se borra uno de los dos. */
export function idDispositivo() {
  let v = null;
  try { v = localStorage.getItem(K); } catch { /* sin almacenamiento */ }
  if (!OK.test(v || '')) v = leerCookie();
  if (!OK.test(v || '')) v = nuevoId();
  try { localStorage.setItem(K, v); } catch { /* nada */ }
  try { document.cookie = `${K}=${v}; max-age=63072000; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`; } catch { /* nada */ }
  return v;
}
export const marcadoNegado = () => { try { return localStorage.getItem(KB) === '1'; } catch { return false; } };
const marcar = si => { try { if (si) localStorage.setItem(KB, '1'); else localStorage.removeItem(KB); } catch { /* nada */ } };

async function llamar(cuerpo, { token = null, ms = 4500 } = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch('/api/acceso', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(cuerpo), signal: c.signal, cache: 'no-store' });
    if (!(r.headers.get('content-type') || '').includes('json')) return null;                  // el servidor de pruebas devuelve la página: se ignora
    return { status: r.status, datos: await r.json().catch(() => null) };
  } catch { return null; } finally { clearTimeout(t); }
}
const tokenActual = async () => { try { return (await supabase.auth.getSession())?.data?.session?.access_token || null; } catch { return null; } };

/** ¿Este equipo tiene la entrada denegada? true / false, o null si no se pudo saber (se usa lo último que se sabía). */
export async function consultarAcceso() {
  const r = await llamar({ accion: 'consultar', dispositivoId: idDispositivo() }, { token: await tokenActual() });
  if (!r || r.status >= 500 || typeof r.datos?.bloqueado !== 'boolean') return null;
  marcar(r.datos.bloqueado); return r.datos.bloqueado;
}
/** Anota que esta persona entró desde este equipo (una vez cada 15 min como máximo; lo llama el registro de actividad). Devuelve true si resulta denegado. */
export async function registrarDispositivo() {
  const token = await tokenActual(); if (!token) return false;
  const r = await llamar({ accion: 'registrar', dispositivoId: idDispositivo() }, { token });
  if (r?.datos?.bloqueado === true) { marcar(true); return true; }
  return false;
}
/** Solo Administrador. accion: 'bloquear' | 'permitir'. cuenta=true también cierra (o reabre) la cuenta de la persona. */
export async function cambiarAcceso({ accion, usuarioId, dispositivoId, cuenta = false }) {
  const token = await tokenActual(); if (!token) throw new Error('Tu sesión venció. Entra de nuevo.');
  const r = await llamar({ accion, usuarioId, dispositivoId, cuenta }, { token, ms: 12000 });
  if (!r) throw new Error('No se pudo contactar al servidor. Revisa tu conexión.');
  if (r.status !== 200 || !r.datos?.ok) throw new Error(r.datos?.error || 'No se pudo cambiar el acceso.');
  return r.datos;
}
