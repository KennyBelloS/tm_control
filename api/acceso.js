import { prepararRespuesta, origenValido, excedeTasa, crearClienteAdmin, extraerToken, exigirAdministrador, cuerpoObjeto } from './_comun.js';
import { limpiarTexto, esUuid } from '../src/lib/seguridad.js';

/**
 * CONTROL DE ACCESOS (servidor).
 *  · consultar (sin sesión): ¿este equipo tiene la entrada denegada? Solo responde sí/no, nunca el motivo ni datos de nadie.
 *  · registrar (con sesión): anota quién entró, desde qué ciudad/IP y con qué dispositivo.
 *  · bloquear / permitir (solo Administrador): niega o devuelve la entrada a una persona (su equipo y, si se pide, su cuenta).
 * La ciudad y el país los entrega Vercel con la petición (aproximados, por la IP); en el computador de desarrollo no hay.
 */
const ID = /^[A-Za-z0-9-]{16,64}$/;
const ACCIONES = ['consultar', 'registrar', 'bloquear', 'permitir'];

const decodificar = v => { try { return decodeURIComponent(String(v || '')); } catch { return String(v || ''); } };
const primero = v => String(Array.isArray(v) ? v[0] : v || '').split(',')[0].trim();
function pais(codigo) { try { return codigo ? new Intl.DisplayNames(['es'], { type: 'region' }).of(String(codigo).toUpperCase()) : null; } catch { return codigo || null; } }

/** Del texto «user agent» saca el tipo de equipo, el sistema y el navegador (sin librerías). */
export function describirDispositivo(ua = '') {
  const t = String(ua).slice(0, 400);
  const tipo = /iPad|Tablet|PlayBook|Silk/i.test(t) || (/Android/i.test(t) && !/Mobile/i.test(t)) ? 'tablet' : /Mobi|iPhone|iPod|Android/i.test(t) ? 'celular' : 'computador';
  let sistema = 'Desconocido', m;
  if ((m = t.match(/Android (\d+)/))) sistema = `Android ${m[1]}`;
  else if ((m = t.match(/(?:iPhone|CPU) OS (\d+)/))) sistema = `iOS ${m[1]}`;
  else if (/Windows NT/.test(t)) sistema = 'Windows';
  else if (/Mac OS X/.test(t)) sistema = 'macOS';
  else if (/CrOS/.test(t)) sistema = 'ChromeOS';
  else if (/Linux/.test(t)) sistema = 'Linux';
  let navegador = 'Desconocido';
  const v = r => (t.match(r) || [])[1];
  if (v(/EdgA?\/(\d+)/)) navegador = `Edge ${v(/EdgA?\/(\d+)/)}`;
  else if (v(/OPR\/(\d+)/)) navegador = `Opera ${v(/OPR\/(\d+)/)}`;
  else if (v(/SamsungBrowser\/(\d+)/)) navegador = `Samsung Internet ${v(/SamsungBrowser\/(\d+)/)}`;
  else if (v(/(?:Firefox|FxiOS)\/(\d+)/)) navegador = `Firefox ${v(/(?:Firefox|FxiOS)\/(\d+)/)}`;
  else if (v(/(?:Chrome|CriOS)\/(\d+)/)) navegador = `Chrome ${v(/(?:Chrome|CriOS)\/(\d+)/)}`;
  else if (/Safari/.test(t) && v(/Version\/(\d+)/)) navegador = `Safari ${v(/Version\/(\d+)/)}`;
  return { tipo, sistema, navegador };
}

async function usuarioDelToken(admin, req) {
  const token = extraerToken(req);
  if (!token || token.length > 4096) return null;
  const { data } = await admin.auth.getUser(token);
  return data?.user || null;
}
async function estaBloqueado(admin, dispositivoId, usuario) {
  if (dispositivoId && ID.test(dispositivoId)) {
    const { data } = await admin.from('dispositivos_bloqueados').select('dispositivo_id').eq('dispositivo_id', dispositivoId).maybeSingle();
    if (data) return true;
  }
  if (usuario) {
    const { data: p } = await admin.from('perfiles').select('activo').eq('id', usuario.id).maybeSingle();
    if (p && p.activo === false) return true;
  }
  return false;
}

export default async function handler(req, res) {
  prepararRespuesta(res);
  try {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Método no permitido' }); }
    if (!origenValido(req)) return res.status(403).json({ error: 'Origen no permitido.' });
    const b = cuerpoObjeto(req);
    if (!b || !ACCIONES.includes(b.accion)) return res.status(400).json({ error: 'Acción desconocida.' });
    if (excedeTasa(req, `acceso-${b.accion}`, b.accion === 'consultar' ? 90 : 40)) return res.status(429).json({ error: 'Demasiadas solicitudes.' });
    const admin = crearClienteAdmin();
    if (!admin) return res.status(200).json({ bloqueado: false, sinServidor: true });                  // sin llave de servicio no se puede controlar: se deja pasar

    if (b.accion === 'consultar') {
      const usuario = await usuarioDelToken(admin, req).catch(() => null);
      return res.status(200).json({ bloqueado: await estaBloqueado(admin, b.dispositivoId, usuario).catch(() => false) });
    }

    if (b.accion === 'registrar') {
      const usuario = await usuarioDelToken(admin, req);
      if (!usuario) return res.status(401).json({ error: 'Sesión inválida.' });
      if (!ID.test(String(b.dispositivoId || ''))) return res.status(400).json({ error: 'Dispositivo inválido.' });
      if (await estaBloqueado(admin, b.dispositivoId, usuario)) return res.status(200).json({ bloqueado: true });
      const { data: perfil } = await admin.from('perfiles').select('nombre').eq('id', usuario.id).maybeSingle();
      const h = req.headers, d = describirDispositivo(h['user-agent']);
      const fila = {
        dispositivo_id: b.dispositivoId, usuario_id: usuario.id, usuario_nombre: limpiarTexto(perfil?.nombre || usuario.email || '', 80) || null,
        ip: limpiarTexto(primero(h['x-forwarded-for']) || req.socket?.remoteAddress || '', 64) || null,
        ciudad: limpiarTexto(decodificar(h['x-vercel-ip-city']), 80) || null, region: limpiarTexto(decodificar(h['x-vercel-ip-country-region']), 40) || null,
        pais: pais(h['x-vercel-ip-country']), tipo: d.tipo, sistema: d.sistema, navegador: d.navegador, ultima_vez: new Date().toISOString()
      };
      const { data: previo } = await admin.from('accesos_dispositivos').select('id, entradas').eq('dispositivo_id', fila.dispositivo_id).eq('usuario_id', fila.usuario_id).maybeSingle();
      const { error } = previo
        ? await admin.from('accesos_dispositivos').update({ ...fila, entradas: (previo.entradas || 0) + 1 }).eq('id', previo.id)
        : await admin.from('accesos_dispositivos').insert(fila);
      if (error) return res.status(200).json({ bloqueado: false, registrado: false });
      return res.status(200).json({ bloqueado: false, registrado: true });
    }

    // bloquear / permitir: solo un Administrador
    const auth = await exigirAdministrador(req, admin);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    if (!esUuid(b.usuarioId)) return res.status(400).json({ error: 'Identificador inválido.' });
    if (b.usuarioId === auth.usuario.id) return res.status(400).json({ error: 'No puedes denegarte la entrada a ti mismo.' });
    const { data: objetivo } = await admin.from('perfiles').select('id, es_super_admin').eq('id', b.usuarioId).maybeSingle();
    if (!objetivo) return res.status(404).json({ error: 'No existe esa persona.' });
    if (objetivo.es_super_admin) return res.status(403).json({ error: 'Esta cuenta es el Super Administrador: no se le puede denegar la entrada.' });
    const cuenta = b.cuenta === true;
    const { data: suyos } = await admin.from('accesos_dispositivos').select('dispositivo_id').eq('usuario_id', b.usuarioId);
    const ids = [...new Set([...(suyos || []).map(x => x.dispositivo_id), ...(ID.test(String(b.dispositivoId || '')) ? [b.dispositivoId] : [])])];

    if (b.accion === 'bloquear') {
      if (ids.length) {
        const { error } = await admin.from('dispositivos_bloqueados').upsert(ids.map(id => ({ dispositivo_id: id, usuario_id: b.usuarioId, motivo: 'denegado por un administrador', bloqueado_por: auth.usuario.id })), { onConflict: 'dispositivo_id' });
        if (error) return res.status(400).json({ error: 'No se pudo denegar la entrada.' });
      }
      if (cuenta) {
        await admin.from('perfiles').update({ activo: false }).eq('id', b.usuarioId);
        await admin.auth.admin.updateUserById(b.usuarioId, { ban_duration: '876000h' });
      }
      return res.status(200).json({ ok: true, equipos: ids.length, cuenta });
    }
    if (ids.length) await admin.from('dispositivos_bloqueados').delete().in('dispositivo_id', ids);
    await admin.from('dispositivos_bloqueados').delete().eq('usuario_id', b.usuarioId);
    if (cuenta) {
      await admin.auth.admin.updateUserById(b.usuarioId, { ban_duration: 'none' });
      await admin.from('perfiles').update({ activo: true }).eq('id', b.usuarioId);
    }
    return res.status(200).json({ ok: true, equipos: ids.length, cuenta });
  } catch (e) {
    console.error('acceso:', e);
    return res.status(500).json({ error: 'Error inesperado del servidor.' });
  }
}
