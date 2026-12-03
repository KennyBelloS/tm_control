/* Credencial digital con QR (TIC). Toda la seguridad real vive en la base (supabase/migracion_credenciales_qr.sql):
   aquí solo se fabrica el token, se guarda su huella y se arma el enlace.
   · El token son 32 bytes aleatorios (43 caracteres). Solo viaja dentro del enlace — en el FRAGMENTO (#), que el navegador no envía a ningún servidor —
     y en la base queda únicamente su SHA-256. */
import { supabase } from './supabaseClient';

export const DURACIONES = [
  { id: 'h1', etiqueta: '1 hora', minutos: 60 },
  { id: 'h8', etiqueta: '8 horas (un turno)', minutos: 480 },
  { id: 'd1', etiqueta: '24 horas', minutos: 1440 },
  { id: 'd7', etiqueta: '7 días', minutos: 10080 },
  { id: 'd30', etiqueta: '30 días', minutos: 43200 },
];
export const ALCANCES = [
  { id: 'rendimiento', etiqueta: 'Rendimiento (últimos 30 días)', detalle: 'Tallos, promedio por hora y mejor día' },
  { id: 'equipo', etiqueta: 'Equipo', detalle: 'Línea y formadora actuales' },
];

const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function fabricarToken() { return b64url(crypto.getRandomValues(new Uint8Array(32))); }
export async function huella(token) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
/** Dirección pública de la app para los enlaces. Si se genera desde el computador (localhost) y existe VITE_URL_PUBLICA, se usa esa:
    un QR que apunta a «localhost» no abre en ningún celular. */
const urlPublica = () => { const v = String(import.meta.env?.VITE_URL_PUBLICA || '').trim().replace(/\/+$/, ''); return /^https:\/\/[^\s/]+/.test(v) ? v : ''; };
const hostLocal = () => typeof location !== 'undefined' && /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(location.hostname);
export const baseEnlaces = () => (hostLocal() && urlPublica()) || location.origin;
/** true cuando el QR quedaría apuntando al computador (no abre en el celular). */
export const enlaceSoloLocal = () => hostLocal() && !urlPublica();
export const enlace = token => `${baseEnlaces()}/credencial#${token}`;
export const tokenDelEnlace = (hash = typeof location !== 'undefined' ? location.hash : '') => String(hash || '').replace(/^#/, '').trim();
/** Toma el token del enlace y lo guarda en la pestaña: si la persona recarga la página (el enlace ya se limpió), no se pierde. */
export function tokenDePagina(clave) {
  const t = tokenDelEnlace();
  try { if (tokenValido(t)) { sessionStorage.setItem(clave, t); return t; } return sessionStorage.getItem(clave) || t; } catch { return t; }
}
export const tokenValido = t => /^[A-Za-z0-9_-]{43}$/.test(t || '');

/** Crea una credencial por persona. Devuelve [{ persona, token, url, expira_en, id }] (el token SOLO se puede ver ahora). */
export async function crearCredenciales({ personas, minutos, alcance, datosDe }) {
  const { data: ses } = await supabase.auth.getSession(); const yo = ses?.session?.user?.id;
  if (!yo) throw new Error('Tu sesión terminó. Entra de nuevo.');
  const expira = new Date(Date.now() + minutos * 60000).toISOString(), hechas = [];
  for (const persona of personas) {
    const token = fabricarToken(), h = await huella(token), datos = datosDe ? await datosDe(persona) : null;
    const { data, error } = await supabase.from('credenciales_qr').insert({ persona_id: persona.id, token_hash: h, creado_por: yo, expira_en: expira, alcance, codigo_visible: persona.codigo != null ? String(persona.codigo).slice(0, 12) : null, ...(datos ? { datos } : {}) }).select('id,expira_en').single();
    if (error) throw new Error(/row-level|permission|denied/i.test(error.message || '') ? 'Tu rol no puede crear credenciales.' : /datos|schema cache|PGRST204|does not exist|42P01/i.test(`${error.code || ''} ${error.message || ''}`) ? 'Falta activar las credenciales en la base de datos: el administrador debe ejecutar el SQL de «credenciales QR (TIC)».' : (error.message || 'No se pudo crear la credencial.'));
    hechas.push({ persona, token, url: enlace(token), expira_en: data.expira_en, id: data.id });
  }
  return hechas;
}
export async function listarCredenciales() {
  const { data, error } = await supabase.from('credenciales_qr').select('id,persona_id,creado_en,expira_en,revocada_en,alcance,vistas,ultima_vista').order('creado_en', { ascending: false }).limit(60);
  if (error) throw new Error(/schema cache|does not exist|42P01|PGRST205|todavía no está activada/i.test(`${error.code || ''} ${error.message || ''}`) ? 'SIN_ACTIVAR' : (error.message || 'No se pudo leer la lista.')); return data || [];
}
export async function revocarCredencial(id) {
  const { data, error } = await supabase.rpc('revocar_credencial', { p_id: id });
  if (error) throw new Error(error.message || 'No se pudo revocar.'); return data === true;
}
/** Lectura pública (sin sesión). null = inválida, vencida o revocada (la base no distingue). */
export async function leerCredencial(token) {
  if (!tokenValido(token)) return null;
  const { data, error } = await supabase.rpc('credencial_publica', { p_token: token });
  if (error) throw new Error('sin-conexion'); return data || null;
}
export const estadoDe = c => (c.revocada_en ? 'revocada' : new Date(c.expira_en) <= new Date() ? 'vencida' : 'activa');

/* ---------- Puesto de consulta (QR general): la persona escanea, escribe su nombre y ve su TIC ----------
   Misma seguridad que la credencial: el token solo vive en el enlace (fragmento #) y la base guarda su huella; vence y se revoca. */
export const enlaceConsulta = token => `${baseEnlaces()}/consulta#${token}`;
const cargarEnLotes = async (tabla, filas, tam = 25) => { for (let i = 0; i < filas.length; i += tam) { const { error } = await supabase.from(tabla).insert(filas.slice(i, i + tam)); if (error) throw error; } };
/** Crea el puesto de consulta con la foto del TIC de cada persona (datos = [{ persona, datos }]). Devuelve { id, token, url, expira_en }. */
export async function crearConsulta({ minutos, exigeCodigo, periodo, personas }) {
  const { data: ses } = await supabase.auth.getSession(); const yo = ses?.session?.user?.id;
  if (!yo) throw new Error('Tu sesión terminó. Entra de nuevo.');
  const token = fabricarToken(), h = await huella(token), expira = new Date(Date.now() + minutos * 60000).toISOString();
  const { data, error } = await supabase.from('consultas_tic').insert({ token_hash: h, creado_por: yo, expira_en: expira, exige_codigo: !!exigeCodigo, periodo }).select('id,expira_en').single();
  if (error) throw new Error(mensajeConsulta(error));
  try { await cargarEnLotes('consultas_tic_personas', personas.map(x => ({ consulta_id: data.id, persona_id: x.persona.id, nombre: x.persona.nombre, codigo: x.persona.codigo != null ? String(x.persona.codigo).slice(0, 12) : null, datos: x.datos }))); }
  catch (e) { await supabase.rpc('revocar_consulta_tic', { p_id: data.id }); throw new Error(mensajeConsulta(e)); }
  return { id: data.id, token, url: enlaceConsulta(token), expira_en: data.expira_en };
}
const mensajeConsulta = e => (/schema cache|does not exist|42P01|PGRST205|PGRST204/i.test(`${e?.code || ''} ${e?.message || ''}`) ? 'SIN_ACTIVAR' : /row-level|permission|denied/i.test(e?.message || '') ? 'Tu rol no puede crear puestos de consulta.' : (e?.message || 'No se pudo crear el puesto de consulta.'));
export async function listarConsultas() {
  const { data, error } = await supabase.from('consultas_tic').select('id,creado_en,expira_en,revocada_en,exige_codigo,vistas,periodo').order('creado_en', { ascending: false }).limit(30);
  if (error) throw new Error(mensajeConsulta(error)); return data || [];
}
export async function revocarConsulta(id) { const { data, error } = await supabase.rpc('revocar_consulta_tic', { p_id: id }); if (error) throw new Error(error.message || 'No se pudo revocar.'); return data === true; }
/** Lectura pública. Sin nombre → solo valida el QR. Devuelve null si el QR no sirve (inválido, vencido o revocado). */
export async function buscarEnConsulta(token, { nombre = null, codigo = null, persona = null } = {}) {
  if (!tokenValido(token)) return null;
  const { data, error } = await supabase.rpc('consulta_tic_buscar', { p_token: token, p_nombre: nombre, p_codigo: codigo, p_persona: persona });
  if (error) throw new Error('sin-conexion'); return data || null;
}

/* Credenciales ya emitidas en ESTA pestaña: al volver a abrir el generador de una persona se muestra la misma, no se crea otra (el sistema no guarda el enlace). */
const CLAVE = 'tm_cred_sesion';
const leerSesion = () => { try { return JSON.parse(sessionStorage.getItem(CLAVE) || '{}'); } catch { return {}; } };
export function recordarCredencial(c) { try { const m = leerSesion(); m[c.persona.id] = { id: c.id, token: c.token, expira_en: c.expira_en, persona: c.persona, url: c.url }; sessionStorage.setItem(CLAVE, JSON.stringify(m)); } catch { /* sin almacenamiento */ } }
export function credencialDeSesion(personaId) { const c = leerSesion()[personaId]; return c && new Date(c.expira_en) > new Date() ? c : null; }
export function olvidarCredencial(personaId) { try { const m = leerSesion(); delete m[personaId]; sessionStorage.setItem(CLAVE, JSON.stringify(m)); } catch { /* sin almacenamiento */ } }
