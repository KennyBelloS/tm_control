/**
 * /api/bonificaciones — puente seguro hacia la SEGUNDA base de datos (proyecto de Supabase solo para Bonificaciones).
 *
 * El navegador nunca habla con esa base: le manda aquí la consulta con su sesión de la base principal.
 * Esta función: 1) comprueba la sesión y el rol en la base PRINCIPAL (perfiles), 2) revisa que la consulta sea una de las permitidas
 * (solo tablas bon_*, columnas con nombres simples, operaciones conocidas) y 3) la ejecuta en la base de Bonificaciones con su llave privada.
 *
 * Variables en Vercel (Settings → Environment Variables):
 *   BON_SUPABASE_URL               URL del proyecto de Bonificaciones (https://xxxx.supabase.co)
 *   BON_SUPABASE_SERVICE_ROLE_KEY  su llave service_role (secreta: nunca lleva VITE_ delante)
 * Permisos: saber si hay temporada activa → cualquier usuario activo · activar/cambiar/cerrar temporada → Administrador ·
 *           todo lo demás → Administrador e Ingeniero.
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { prepararRespuesta, origenValido, excedeTasa, crearClienteAdmin, extraerToken, cuerpoObjeto } from './_comun.js';

const BORRADO_INTERNO = ['emp_reporte_pendiente', 'emp_calidad_pendiente', 'emp_persona'];   // v1.57.0: arreglos internos: nunca piden clave
const TABLAS = ['bon_temporadas', 'bon_parametros', 'bon_personas', 'bon_dia_persona', 'bon_dia_linea', 'bon_dia', 'bon_cortes',
  'emp_config', 'emp_persona', 'emp_dia_persona', 'emp_hora', 'emp_tiempo_muerto', 'emp_calidad', 'emp_calidad_pendiente', 'emp_reporte', 'emp_reporte_pendiente', 'emp_registro', 'bon_formacion', 'bon_formacion_dia', 'ind_auditoria', 'ind_lista',
  'ram_catalogo', 'ram_receta', 'ram_rosa', 'ram_verde', 'ram_foto', 'ram_version'];
const OPS = ['select', 'insert', 'upsert', 'update', 'delete'];
const FILTROS = ['eq', 'in', 'gte', 'lte'];
const COL = /^[a-z_]{1,40}$/;
const SELECT = /^[a-z_*,\s]{1,400}$/;
const EDITAN = ['administrador', 'ingeniero'];
// Empaque (tablas emp_*): lo ven Administrador, Ingeniero, Supervisora de empaque y Formador de empaque. Lo de cada día (horas, tiempos muertos, rol del día, rol de la persona) también lo registra el Formador de empaque;
// metas y calidad solo Administrador, Ingeniero y Supervisora de empaque.
const EMP_VEN = ['administrador', 'ingeniero', 'super_empaque', 'formador_empaque'];
// Formación (bon_formacion, módulo de temporada): la LEEN todos (el Ranking y las alertas la usan para no contar a quien está en formación);
// asignar, cambiar o cerrar: Administrador, Ingeniero, Digitador o quien tenga permiso de edición propio («editar»).
const FORMACION_EDITAN = ['administrador', 'ingeniero', 'digitador'];
// v1.58.0 · Bitácora diaria de formación (bon_formacion_dia): la llenan también Supervisor y Formador (son quienes acompañan a la persona nueva).
const BITACORA_EDITAN = ['administrador', 'ingeniero', 'digitador', 'supervisor', 'formador'];
// v1.66.0 · Calidad en Formación: los roles de Formación LEEN solo fecha, código y % de calidad de bon_dia_persona (nada de dinero ni horas).
const FORMACION_VEN = ['administrador', 'ingeniero', 'supervisor', 'formador'];
const SEL_CALIDAD = 'fecha,colaborador_id,calidad';
// Indirectos · Aseguramiento (ind_*): lo ven los roles del módulo Indirectos; subir el Excel: Administrador, Ingeniero, Digitador o quien tenga edición propia («editar»).
const IND_VEN = ['administrador', 'ingeniero', 'profesional', 'digitador'];
const IND_EDITAN = ['administrador', 'ingeniero', 'digitador'];
// Recetas de ramos (ram_*, «Mesa de armado»): la LEEN todos los usuarios activos; corregir, crear, archivar y subir fotos: Administrador, Ingeniero,
// Digitador, Supervisor, Formador, Supervisora y Formador de empaque, o quien tenga edición propia «editar». NADA se borra (la base también lo impide).
const RAM_EDITAN = ['administrador', 'ingeniero', 'digitador', 'supervisor', 'formador', 'super_empaque', 'formador_empaque'];
const ramEdita = yo => yo.rol === 'administrador' || yo.edicion === 'editar' || (yo.edicion !== 'ver' && RAM_EDITAN.includes(yo.rol));
const RAM_BUCKET = 'ramos-fotos';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMP_DIA = ['emp_persona', 'emp_dia_persona', 'emp_hora', 'emp_tiempo_muerto', 'emp_reporte', 'emp_reporte_pendiente', 'emp_registro'];   // el Excel de empaque (PackingReport) también lo sube el Formador de empaque

/** Lee las variables quitando espacios, comillas y saltos de línea que a veces quedan al pegarlas en Vercel. */
const limpiarEnv = v => String(v || '').trim().replace(/^['"]|['"]$/g, '').trim();
export function configBon() {
  const url = limpiarEnv(process.env.BON_SUPABASE_URL).replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  const llave = limpiarEnv(process.env.BON_SUPABASE_SERVICE_ROLE_KEY);
  const problemas = [];
  if (!url) problemas.push('Falta la variable BON_SUPABASE_URL.');
  else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) problemas.push(/^(sb_|eyJ)/.test(url) ? 'En BON_SUPABASE_URL quedó una LLAVE en vez de la URL: pon ahí la Project URL (https://xxxx.supabase.co) y la llave en BON_SUPABASE_SERVICE_ROLE_KEY.' : 'BON_SUPABASE_URL no tiene la forma https://xxxx.supabase.co.');
  if (!llave) problemas.push('Falta la variable BON_SUPABASE_SERVICE_ROLE_KEY.');
  else if (/^sb_publishable_/.test(llave)) problemas.push('BON_SUPABASE_SERVICE_ROLE_KEY tiene la llave PUBLISHABLE; debe ser la SECRET (sb_secret_…) o la service_role.');
  else if (!/^sb_secret_|^eyJ/.test(llave)) problemas.push('BON_SUPABASE_SERVICE_ROLE_KEY no parece una llave de Supabase (debe empezar por sb_secret_ o eyJ).');
  else if (llave.startsWith('eyJ')) { try { const rol = JSON.parse(Buffer.from(llave.split('.')[1], 'base64url').toString()).role; if (rol !== 'service_role') problemas.push(`BON_SUPABASE_SERVICE_ROLE_KEY es una llave «${rol}»; debe ser la service_role.`); } catch { /* formato raro: lo dirá la conexión */ } }
  if (url && process.env.VITE_SUPABASE_URL && url === limpiarEnv(process.env.VITE_SUPABASE_URL).replace(/\/+$/, '')) problemas.push('BON_SUPABASE_URL es la MISMA URL de la base principal: debe ser la del proyecto de Bonificaciones.');
  return { url, llave, problemas, host: url.replace(/^https:\/\//, '') };
}
function clienteBon() {
  const c = configBon();
  return c.problemas.length ? null : createClient(c.url, c.llave, { auth: { persistSession: false, autoRefreshToken: false } });
}
/** Traduce los errores de conexión a algo que se pueda arreglar. */
function errorBon(error) {
  const m = String(error?.message || '');
  if (/fetch failed|ENOTFOUND|getaddrinfo|ECONNREFUSED|ETIMEDOUT|network/i.test(m)) return { error: `No se pudo conectar con la base de Bonificaciones (${configBon().host}). Revisa que BON_SUPABASE_URL sea la Project URL del proyecto de Bonificaciones y que ese proyecto esté activo (no pausado ni creándose).`, codigo: 'SIN_CONEXION' };
  if (/Invalid API key|invalid.*key|JWS|JWT|401|unauthorized|No API key/i.test(m) || error?.code === 'PGRST301') return { error: 'La base de Bonificaciones rechazó la llave: revisa BON_SUPABASE_SERVICE_ROLE_KEY (la SECRET sb_secret_… del proyecto de Bonificaciones).', codigo: 'LLAVE' };
  return { error: m || 'Error de la base de Bonificaciones.', codigo: error?.code || null };
}
/** Sesión y rol en la base principal. Con la llave de servicio si está; si no, con la propia sesión del usuario. */
async function quienLlama(req) {
  const token = extraerToken(req);
  if (!token || token.length > 4096) return { motivo: 'No llegó tu sesión al servidor. Cierra sesión y vuelve a entrar.' };
  const admin = crearClienteAdmin();
  if (!admin && (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY)) return { motivo: 'Al servidor le faltan las variables de la base principal (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY) en Vercel → Settings → Environment Variables (marca Production). Después haz Redeploy.' };
  const cli = admin || createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data, error } = await cli.auth.getUser(token);
  if (error || !data?.user) return { motivo: admin ? 'El servidor no pudo validar tu sesión con la base principal. Revisa que SUPABASE_SERVICE_ROLE_KEY y VITE_SUPABASE_URL en Vercel sean del MISMO proyecto de la app (la base principal), o cierra sesión y vuelve a entrar.' : 'El servidor no pudo validar tu sesión. Cierra sesión y vuelve a entrar; si sigue, revisa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en Vercel.' };
  let { data: perfil, error: ep } = await cli.from('perfiles').select('rol, activo, edicion').eq('id', data.user.id).single();
  if (!perfil && /edicion/i.test(ep?.message || '')) ({ data: perfil, error: ep } = await cli.from('perfiles').select('rol, activo').eq('id', data.user.id).single());
  if (!perfil) return { motivo: `El servidor no pudo leer tu perfil en la base principal${ep?.message ? ` (${ep.message})` : ''}.` };
  if (!perfil.activo) return { motivo: 'Tu usuario está inactivo.' };
  return { id: data.user.id, rol: perfil.rol, edicion: perfil.edicion || 'rol' };
}
const limpioFila = o => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(k => COL.test(k));

export default async function handler(req, res) {
  prepararRespuesta(res);
  try {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Método no permitido' }); }
    if (!origenValido(req)) return res.status(403).json({ error: 'Origen no permitido.' });
    if (excedeTasa(req, 'bonificaciones', 600)) return res.status(429).json({ error: 'Demasiadas solicitudes. Espera un minuto.' });
    const yo = await quienLlama(req);
    if (!yo?.id) return res.status(401).json({ error: yo?.motivo || 'Sesión inválida o usuario inactivo.' });
    const b = cuerpoObjeto(req);
    const cfg = configBon();
    if (b?.op === 'diagnostico') {                                    // Configuración → «Revisar conexión» (solo Administrador)
      if (yo.rol !== 'administrador') return res.status(403).json({ error: 'Solo el Administrador puede revisar la conexión.' });
      const d = { host: cfg.host || null, problemas: [...cfg.problemas], conecta: false, tablas: false };
      if (!cfg.problemas.length) {
        const r = await clienteBon().from('bon_temporadas').select('id').limit(1);
        if (!r.error) { d.conecta = true; d.tablas = true; }
        else if (r.error.code === 'PGRST205' || r.error.code === '42P01' || /schema cache|does not exist/i.test(r.error.message || '')) { d.conecta = true; d.problemas.push('La conexión funciona, pero faltan las tablas: corre bonificaciones_base_aparte.sql en el SQL Editor del proyecto de Bonificaciones.'); }
        else d.problemas.push(errorBon(r.error).error);
      }
      return res.status(200).json({ data: d });
    }
    if (b?.op === 'almacenamiento') {                                 // Auditoría → «Almacenamiento de Bonificaciones» (Administrador e Ingeniero)
      if (!EDITAN.includes(yo.rol)) return res.status(403).json({ error: 'Solo el Administrador y el Ingeniero ven el almacenamiento.' });
      const bonA = clienteBon();
      if (!bonA) return res.status(503).json({ error: `Falta conectar bien la base de datos de Bonificaciones: ${cfg.problemas.join(' ')}`, codigo: 'SIN_BASE' });
      let r; try { r = await bonA.rpc('bon_almacenamiento'); } catch (e) { r = { error: e }; }
      if (r.error) {
        if (r.error.code === 'PGRST202' || r.error.code === '42883' || /schema cache|does not exist|Could not find/i.test(r.error.message || '')) return res.status(400).json({ error: 'Falta correr el SQL «bonificaciones_almacenamiento.sql» en el SQL Editor del proyecto de Bonificaciones.', codigo: 'SIN_SQL' });
        return res.status(400).json(errorBon(r.error));
      }
      return res.status(200).json({ data: r.data });
    }
    const bon = clienteBon();
    if (!bon) return res.status(503).json({ error: `Falta conectar bien la base de datos de Bonificaciones: ${cfg.problemas.join(' ')}`, codigo: 'SIN_BASE' });

    if (b?.op === 'ram_foto_subir') {                                 // Recetas de ramos → «Tomar foto» (la foto llega ya achicada desde el equipo)
      if (!ramEdita(yo)) return res.status(403).json({ error: 'Tu usuario solo puede ver las recetas.', codigo: '42501' });
      if (!UUID.test(String(b.receta_id || '')) || typeof b.base64 !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(b.base64)) return res.status(400).json({ error: 'Foto no válida.' });
      const bytes = Buffer.from(b.base64, 'base64');
      if (bytes.length < 200 || bytes.length > 3 * 1024 * 1024) return res.status(400).json({ error: 'La foto pesa demasiado (máximo 3 MB).' });
      if (!(bytes[0] === 0xff && bytes[1] === 0xd8)) return res.status(400).json({ error: 'La foto debe ser JPEG.' });
      const r0 = await bon.from('ram_receta').select('id').eq('id', b.receta_id).maybeSingle();
      if (r0.error) return res.status(400).json(errorBon(r0.error));
      if (!r0.data) return res.status(404).json({ error: 'Esa receta no existe.' });
      const id = crypto.randomUUID(), ruta = `${b.receta_id}/${id}.jpg`;
      const up = await bon.storage.from(RAM_BUCKET).upload(ruta, bytes, { contentType: 'image/jpeg', upsert: false });
      if (up.error) return res.status(400).json({ error: /not found|bucket/i.test(up.error.message || '') ? 'Falta el almacenamiento «ramos-fotos»: corre ramos_bonificaciones.sql en la base de BONIFICACIONES.' : up.error.message });
      const ins = await bon.from('ram_foto').insert({ id, receta_id: b.receta_id, ruta, tipo: 'ramo', creado_por: yo.id }).select('id, ruta, tipo, creado_en').single();
      if (ins.error) return res.status(400).json(errorBon(ins.error));
      return res.status(200).json({ data: { id: ins.data.id, ruta: ins.data.ruta, tipo: ins.data.tipo, creado: ins.data.creado_en } });
    }
    if (b?.op === 'ram_foto_urls') {                                  // enlaces temporales (1 hora) para ver las fotos; cualquiera con sesión
      const rutas = Array.isArray(b.rutas) ? b.rutas.filter(x => typeof x === 'string' && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/i.test(x)).slice(0, 200) : [];
      if (!rutas.length) return res.status(200).json({ data: [] });
      const r = await bon.storage.from(RAM_BUCKET).createSignedUrls(rutas, 3600);
      if (r.error) return res.status(400).json({ error: r.error.message });
      return res.status(200).json({ data: (r.data || []).map(x => ({ ruta: x.path, url: x.signedUrl || null })) });
    }

    if (!b || !TABLAS.includes(b.tabla) || !OPS.includes(b.op)) return res.status(400).json({ error: 'Consulta no permitida.' });
    const lectura = b.op === 'select';
    if (b.tabla.startsWith('emp_')) {
      if (!EMP_VEN.includes(yo.rol)) return res.status(403).json({ error: 'Tu usuario no tiene permiso para Empaque.', codigo: '42501' });
      if (!lectura && !(EDITAN.includes(yo.rol) || yo.rol === 'super_empaque' || (yo.rol === 'formador_empaque' && EMP_DIA.includes(b.tabla)))) return res.status(403).json({ error: 'Tu usuario solo puede ver esta parte de Empaque.', codigo: '42501' });
    } else if (b.tabla === 'bon_formacion') {
      const edita = yo.rol === 'administrador' || yo.edicion === 'editar' || (yo.edicion !== 'ver' && FORMACION_EDITAN.includes(yo.rol));
      if (!lectura && !edita) return res.status(403).json({ error: 'Tu usuario no tiene permiso para cambiar la formación (solo quien puede editar).', codigo: '42501' });
    } else if (b.tabla === 'bon_formacion_dia') {
      const edita = yo.rol === 'administrador' || yo.edicion === 'editar' || (yo.edicion !== 'ver' && BITACORA_EDITAN.includes(yo.rol));
      if (!lectura && !edita) return res.status(403).json({ error: 'Tu usuario no tiene permiso para llenar la bitácora de formación.', codigo: '42501' });
    } else if (b.tabla.startsWith('ind_')) {
      if (!IND_VEN.includes(yo.rol) && yo.edicion !== 'editar') return res.status(403).json({ error: 'Tu usuario no tiene permiso para Indirectos.', codigo: '42501' });
      const edita = yo.rol === 'administrador' || yo.edicion === 'editar' || (yo.edicion !== 'ver' && IND_EDITAN.includes(yo.rol));
      if (!lectura && !edita) return res.status(403).json({ error: 'Tu usuario solo puede ver Indirectos (subir el Excel: Administrador, Ingeniero o Digitador).', codigo: '42501' });
    } else if (b.tabla.startsWith('ram_')) {
      if (b.op === 'delete') return res.status(403).json({ error: 'En Recetas de ramos no se borra nada: se quita (desactiva) o se archiva.', codigo: '42501' });
      if (b.tabla === 'ram_version' && b.op !== 'select' && b.op !== 'insert') return res.status(403).json({ error: 'El respaldo de las recetas no se cambia.', codigo: '42501' });
      if (!lectura && !ramEdita(yo)) return res.status(403).json({ error: 'Tu usuario solo puede ver las recetas (corregir: Administrador, Ingeniero, Digitador, Supervisor, Formador o empaque).', codigo: '42501' });
    } else if (b.tabla === 'bon_temporadas') { if (!lectura && yo.rol !== 'administrador') return res.status(403).json({ error: 'Solo el Administrador puede activar, cambiar o cerrar la temporada.', codigo: '42501' }); }
    else if (b.tabla === 'bon_dia_persona' && lectura && FORMACION_VEN.includes(yo.rol) && String(b.select || '').replace(/\s+/g, '') === SEL_CALIDAD) { /* solo la calidad, para Formación */ }
    else if (!EDITAN.includes(yo.rol)) return res.status(403).json({ error: 'Tu usuario no tiene permiso para Bonificaciones (solo Administrador e Ingeniero).', codigo: '42501' });

    const sel = typeof b.select === 'string' ? b.select : '*';
    if (!SELECT.test(sel)) return res.status(400).json({ error: 'Columnas no permitidas.' });

    // v1.56.3 · BORRADOS GRANDES (una temporada entera o todo lo de una temporada): solo Administrador + CLAVE.
    // La clave la revisa la base principal; el borrado se hace con permiso en la base de Bonificaciones y queda anotado con quién lo hizo.
    const filtrosB = Array.isArray(b.filtros) ? b.filtros : [];
    const grande = b.op === 'delete' && (b.tabla === 'bon_temporadas' || (filtrosB.length === 1 && Array.isArray(filtrosB[0]) && filtrosB[0][0] === 'temporada_id'));
    if (grande) {
      if (yo.rol !== 'administrador') return res.status(403).json({ error: 'Solo el Administrador puede eliminar esto.', codigo: '42501' });
      const f = filtrosB[0];
      if (filtrosB.length !== 1 || !Array.isArray(f) || f[1] !== 'eq' || !COL.test(f[0])) return res.status(400).json({ error: 'Para eliminar hay que decir qué temporada.' });
      const adm = crearClienteAdmin();
      if (!adm) return res.status(500).json({ error: 'El servidor no tiene la llave de servicio de la base principal (SUPABASE_SERVICE_ROLE_KEY) para revisar la clave.' });
      const { data: ok, error: ec } = await adm.rpc('tm_clave_valida', { p_usuario: yo.id, p_clave: String(b.clave || '') });
      if (ec) return res.status(403).json({ error: /tm_clave_valida|schema cache/i.test(ec.message || '') ? 'Falta correr el SQL de protección v1.56.3 en la base PRINCIPAL.' : ec.message, codigo: '42501' });
      if (!ok) return res.status(403).json({ error: 'Clave equivocada: no se eliminó nada.', codigo: '42501' });
      const { data: n, error: eb } = await bon.rpc('tm_borrar_permitido', { p_tabla: b.tabla, p_col: f[0], p_valor: String(f[2]) });
      if (eb) return res.status(400).json(errorBon(eb));
      try { await adm.rpc('tm_anotar_borrado', { p_usuario: yo.id, p_accion: b.tabla === 'bon_temporadas' ? 'temporada' : 'eliminar', p_tabla: b.tabla, p_filas: Number(n) || 0, p_detalle: { base: 'bonificaciones', filtro: f } }); } catch { /* el borrado ya quedó en la papelera de Bonificaciones */ }
      return res.status(200).json({ data: null });
    }

    // v1.57.0 · Borrar VARIAS filas de una vez pide la CLAVE (la revisa la base principal y queda anotado quién fue).
    // Quitar UNA cosa (una pareja, un registro, un corte…) no pide clave; igual queda en la papelera.
    // Sin clave siempre: arreglos internos de la carga (pendientes ya procesados) y quitar el rol de Empaque.
    if (b.op === 'delete' && !BORRADO_INTERNO.includes(b.tabla)) {
      const fl = Array.isArray(b.filtros) ? b.filtros : [];
      if (!fl.length) return res.status(400).json({ error: 'Para cambiar o borrar hay que decir qué filas.' });
      let cq = bon.from(b.tabla).select('*', { count: 'exact', head: true });
      for (const f of fl) {
        if (!Array.isArray(f) || f.length !== 3 || !COL.test(f[0]) || !FILTROS.includes(f[1])) return res.status(400).json({ error: 'Filtro no permitido.' });
        if (f[1] === 'in') { if (!Array.isArray(f[2]) || f[2].length > 500) return res.status(400).json({ error: 'Filtro no permitido.' }); cq = cq.in(f[0], f[2]); }
        else cq = cq[f[1]](f[0], f[2]);
      }
      const { count: cuantas, error: eq } = await cq;
      if (eq) return res.status(400).json({ error: eq.message });
      if ((cuantas ?? 0) > 1) {
        const adm = crearClienteAdmin();
        if (!adm) return res.status(500).json({ error: 'El servidor no tiene la llave de servicio de la base principal (SUPABASE_SERVICE_ROLE_KEY) para revisar la clave.' });
        if (!b.clave) return res.status(403).json({ error: `Se van a eliminar ${cuantas} filas: para eliminar varias a la vez se necesita la clave.`, codigo: '42501' });
        const { data: ok, error: ec } = await adm.rpc('tm_clave_valida', { p_usuario: yo.id, p_clave: String(b.clave) });
        if (ec) return res.status(403).json({ error: /tm_clave_valida|schema cache/i.test(ec.message || '') ? 'Falta correr el SQL de protección v1.56.3 en la base PRINCIPAL.' : ec.message, codigo: '42501' });
        if (!ok) return res.status(403).json({ error: 'Clave equivocada: no se eliminó nada.', codigo: '42501' });
      }
    }

    let q = bon.from(b.tabla);
    if (b.op === 'select') q = q.select(sel);
    else {
      let datos = b.datos;
      const filas = Array.isArray(datos) ? datos : [datos];
      if (b.op !== 'delete') {
        if (!filas.length || filas.length > 1000 || !filas.every(limpioFila)) return res.status(400).json({ error: 'Datos no permitidos.' });
        if (b.op === 'insert' && (b.tabla === 'bon_temporadas' || b.tabla === 'bon_cortes' || b.tabla === 'bon_formacion' || b.tabla === 'bon_formacion_dia')) datos = filas.map(f => ({ ...f, creado_por: yo.id }));
        if (b.op === 'upsert' && b.tabla === 'bon_formacion_dia') datos = filas.map(f => ({ ...f, creado_por: yo.id }));      // quién la llenó por última vez
        if ((b.op === 'insert' || b.op === 'upsert') && b.tabla === 'ind_auditoria') datos = filas.map(f => ({ ...f, cargado_por: yo.id }));
        if ((b.op === 'insert' || b.op === 'upsert') && b.tabla === 'bon_parametros') datos = filas.map(f => ({ ...f, actualizado_por: yo.id }));
        if ((b.op === 'insert' || b.op === 'upsert') && b.tabla === 'ram_receta') datos = filas.map(f => ({ ...f, actualizado_por: yo.id, creado_por: f.creado_por || yo.id }));
        if (b.op === 'update' && b.tabla === 'ram_receta') datos = { ...filas[0], actualizado_por: yo.id };
        if (b.op === 'insert' && (b.tabla === 'ram_version' || b.tabla === 'ram_foto')) datos = filas.map(f => ({ ...f, creado_por: yo.id }));
      }
      if (b.op === 'insert') q = q.insert(datos);
      else if (b.op === 'upsert') {
        if (b.onConflict && !/^[a-z_,]{1,80}$/.test(b.onConflict)) return res.status(400).json({ error: 'Conflicto no permitido.' });
        if (b.ignorarDuplicados && yo.rol !== 'administrador') return res.status(403).json({ error: 'Solo el Administrador restaura copias.', codigo: '42501' });
        const o = { ...(b.onConflict ? { onConflict: b.onConflict } : {}), ...(b.ignorarDuplicados ? { ignoreDuplicates: true } : {}) };   // v1.56.1: restaurar sin pisar nada
        q = q.upsert(datos, Object.keys(o).length ? o : undefined);
      }
      else if (b.op === 'update') q = q.update(datos);
      else q = q.delete({ count: 'exact' });
      if (b.devolver) q = q.select(sel);
    }
    const filtros = Array.isArray(b.filtros) ? b.filtros : [];
    if ((b.op === 'update' || b.op === 'delete') && !filtros.length) return res.status(400).json({ error: 'Para cambiar o borrar hay que decir qué filas.' });
    for (const f of filtros) {
      if (!Array.isArray(f) || f.length !== 3 || !COL.test(f[0]) || !FILTROS.includes(f[1])) return res.status(400).json({ error: 'Filtro no permitido.' });
      if (f[1] === 'in') { if (!Array.isArray(f[2]) || f[2].length > 500) return res.status(400).json({ error: 'Filtro no permitido.' }); q = q.in(f[0], f[2]); }
      else q = q[f[1]](f[0], f[2]);
    }
    for (const o of Array.isArray(b.orden) ? b.orden.slice(0, 4) : []) { if (!Array.isArray(o) || !COL.test(o[0])) return res.status(400).json({ error: 'Orden no permitido.' }); q = q.order(o[0], { ascending: o[1] !== false }); }
    if (Array.isArray(b.rango) && b.rango.length === 2) { const [a, z] = b.rango.map(Number); if (!(a >= 0 && z >= a && z - a < 1000)) return res.status(400).json({ error: 'Rango no permitido.' }); q = q.range(a, z); }
    if (Number.isInteger(b.limite) && b.limite > 0 && b.limite <= 1000) q = q.limit(b.limite);
    if (b.unico === 'single') q = q.single(); else if (b.unico === 'maybe') q = q.maybeSingle();
    let data, error, count;
    try { ({ data, error, count } = await q); } catch (e) { error = e; }
    if (error) return res.status(400).json(errorBon(error));
    if (b.op === 'delete') {   // v1.56.3: todo lo que se elimina en Bonificaciones queda anotado con quién lo hizo
      try { const adm = crearClienteAdmin(); if (adm) await adm.rpc('tm_anotar_borrado', { p_usuario: yo.id, p_accion: 'eliminar', p_tabla: b.tabla, p_filas: Number(count) || 0, p_detalle: { base: 'bonificaciones', filtros } }); } catch { /* no impide el borrado */ }
    }
    return res.status(200).json({ data: data ?? null });
  } catch (e) {
    console.error('bonificaciones:', e);
    return res.status(500).json({ error: 'Error inesperado del servidor.' });
  }
}
