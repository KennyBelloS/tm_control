/* CENTRO DE INCIDENTES — parte PURA y solo de presentación.
   Toma los errores recientes que la app YA registra (fecha, usuario_id, ruta, dispositivo, mensaje, ref, origen), agrupa los equivalentes
   y los ordena por gravedad. No cambia el registro, las consultas ni las tablas: los registros originales viajan dentro de cada grupo (trazabilidad).
   Una repetición NO sube la gravedad por sí sola: la gravedad sale de QUÉ falló, no de cuántas veces. */
import { mensajeAmigable } from './mensajesError.js';

export const SEVERIDAD = {
  critico: { orden: 0, texto: 'Crítico', grupo: 'incidencia', ayuda: 'Impide operaciones importantes o compromete un servicio.' },
  alto: { orden: 1, texto: 'Alto', grupo: 'incidencia', ayuda: 'Un fallo que afecta un proceso de trabajo.' },
  medio: { orden: 2, texto: 'Medio', grupo: 'incidencia', ayuda: 'Afecta parcialmente una sección.' },
  rendimiento: { orden: 3, texto: 'Rendimiento', grupo: 'advertencia', ayuda: 'Operaciones lentas; no son un fallo funcional.' },
  info: { orden: 4, texto: 'Informativo', grupo: 'advertencia', ayuda: 'No requiere intervención.' },
};
const MODULOS = { ramos: 'Recetas de ramos', aprendizaje: 'Formación · Aprendizaje', '': 'Inicio', personas: 'Personas', rendimientos: 'Rendimientos', reportes: 'Reportes', ranking: 'Ranking', lineas: 'Líneas', clasificacion: 'Clasificación', devoluciones: 'Devoluciones', colaborador: 'TIC', tableros: 'Tableros', ayuda: 'Cómo se usa', indirectos: 'Indirectos', gerencia: 'Gerencia', configuracion: 'Configuración', usuarios: 'Usuarios', auditoria: 'Auditoría', seguridad: 'Seguridad', resumenes: 'Resúmenes', login: 'Inicio de sesión' };
export const moduloDe = ruta => { const k = String(ruta || '/').split('?')[0].split('/').filter(Boolean)[0] || ''; return MODULOS[k] || (k ? k[0].toUpperCase() + k.slice(1) : 'Inicio'); };

/** Qué falló, en una sola etiqueta (la misma para los registros equivalentes). */
export function clasificar(r) {
  const m = String(r.mensaje || ''), o = String(r.origen || '');
  if (o === 'lento' || /^lento:/i.test(m)) return { sev: 'rendimiento', tipo: 'lento', titulo: 'Respuesta lenta al tocar' };
  const am = mensajeAmigable(m);
  const f = am.clase;
  if (f === 'red' || f === 'sin-guardar') return { sev: 'info', tipo: f, titulo: f === 'red' ? 'Dispositivo sin conexión' : 'Pantalla sin datos guardados (sin internet)' };
  if (f === 'sesion') return { sev: 'info', tipo: f, titulo: 'Sesión vencida o renovándose' };
  if (f === 'duplicado' || f === 'formato' || f === 'relacionado' || f === 'tasa') return { sev: 'medio', tipo: f, titulo: { duplicado: 'Registro duplicado al guardar', formato: 'Dato con formato inválido', relacionado: 'Borrado bloqueado por datos relacionados', tasa: 'Demasiados intentos seguidos' }[f] };
  if (f === 'permiso') return { sev: 'critico', tipo: f, titulo: 'Operación rechazada por permisos de la base' };
  if (f === 'config') return { sev: 'critico', tipo: f, titulo: 'Servicio sin configurar en el servidor' };
  if (f === 'servidor') return { sev: 'alto', tipo: f, titulo: 'El servidor respondió con un fallo' };
  if (f === 'lento') return { sev: 'rendimiento', tipo: 'timeout', titulo: 'El servidor tardó demasiado en responder' };
  if (f === 'no-activada') {
    const t = /(?:table|tabla)\s+'?(?:public\.)?([a-z_0-9]+)'?/i.exec(m) || /(?:function|funci[oó]n)\s+'?(?:public\.)?([a-z_0-9]+)/i.exec(m);
    return { sev: 'alto', tipo: 'no-activada', titulo: t ? `Falta «${t[1]}» en la base de datos` : 'Falta una función en la base de datos', objeto: t?.[1] || null };
  }
  if (o === 'pantalla' || o === 'promesa') return { sev: 'alto', tipo: 'pantalla', titulo: 'Una pantalla falló al dibujarse' };
  return { sev: 'medio', tipo: 'otro', titulo: 'Error sin clasificar' };
}
const normal = m => String(m || '').toLowerCase().replace(/\d+([.,]\d+)?/g, '#').replace(/\s+/g, ' ').trim().slice(0, 140);

/** recientes: filas del registro · nombres: {usuario_id: nombre} → grupos ordenados (gravedad, luego lo más reciente). */
export function agruparIncidentes(recientes = [], nombres = {}) {
  const grupos = new Map();
  for (const r of recientes) {
    const c = clasificar(r), modulo = moduloDe(r.ruta), clave = `${c.sev}|${c.tipo}|${c.objeto || normal(r.mensaje)}|${modulo}`;
    let g = grupos.get(clave);
    if (!g) { g = { id: clave, sev: c.sev, tipo: c.tipo, titulo: c.titulo, modulo, mensaje: r.mensaje || '', registros: [], usuarios: new Map(), dispositivos: new Set(), refs: new Set(), primera: r.fecha, ultima: r.fecha, amigable: mensajeAmigable(r.mensaje || '').texto }; grupos.set(clave, g); }
    g.registros.push(r); g.refs.add(r.ref || '—'); if (r.dispositivo) g.dispositivos.add(r.dispositivo);
    const uid = r.usuario_id || '—'; g.usuarios.set(uid, { id: uid, nombre: nombres[uid] || 'Cuenta sin nombre', veces: (g.usuarios.get(uid)?.veces || 0) + 1 });
    if (new Date(r.fecha) < new Date(g.primera)) g.primera = r.fecha;
    if (new Date(r.fecha) > new Date(g.ultima)) { g.ultima = r.fecha; g.mensaje = r.mensaje || g.mensaje; }
  }
  return [...grupos.values()].map(g => ({ ...g, ocurrencias: g.registros.length, usuarios: [...g.usuarios.values()].sort((a, b) => b.veces - a.veces), dispositivos: [...g.dispositivos], refs: [...g.refs], registros: g.registros.slice().sort((a, b) => new Date(b.fecha) - new Date(a.fecha)) }))
    .sort((a, b) => SEVERIDAD[a.sev].orden - SEVERIDAD[b.sev].orden || new Date(b.ultima) - new Date(a.ultima));
}
export function resumenIncidentes(grupos) {
  const por = Object.fromEntries(Object.keys(SEVERIDAD).map(k => [k, { grupos: 0, ocurrencias: 0 }]));
  for (const g of grupos) { por[g.sev].grupos++; por[g.sev].ocurrencias += g.ocurrencias; }
  const incidencias = grupos.filter(g => SEVERIDAD[g.sev].grupo === 'incidencia'), afectados = new Set(incidencias.flatMap(g => g.usuarios.map(u => u.id)));
  return { por, activos: incidencias.length, advertencias: grupos.length - incidencias.length, afectados: afectados.size, total: grupos.reduce((s, g) => s + g.ocurrencias, 0), registros: grupos.reduce((s, g) => s + g.registros.length, 0) };
}
