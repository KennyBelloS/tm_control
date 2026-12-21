/**
 * NOTIFICACIONES — reglas puras: QUÉ avisar, A QUIÉN, con qué PRIORIDAD y CUÁNDO interrumpir. Sin base de datos ni pantalla.
 * Principios (para que no molesten):
 *   · Solo lo CRÍTICO interrumpe (un aviso flotante, una sola vez al día). Lo demás espera en la campana.
 *   · Cada aviso dice qué pasa y trae un botón para ir a resolverlo. Lo repetido se agrupa en uno solo.
 *   · Cada persona ve solo lo que le sirve según su rol. "No molestar" silencia hasta lo crítico.
 */
import { tipoDia, nombreFestivo } from './festivosColombia.js';

export const SEVERIDADES = ['critica', 'importante', 'info'];
const ORDEN = { critica: 0, importante: 1, info: 2 };
const ddmm = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const sumar = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const finDelDia = iso => `${iso}T23:59:59`;

/** Cuántos días ORDINARIOS (no domingo ni festivo) hay entre una fecha (sin incluirla) y hoy (sin incluirlo). */
export function diasOrdinariosPendientes(ultima, hoy) {
  let n = 0; for (let d = sumar(ultima, 1); d < hoy; d = sumar(d, 1)) if (tipoDia(d) === 'ordinario') n++; return n;
}

/**
 * Arma las notificaciones a partir de HECHOS ya consultados.
 * hechos: { hoy, hora, rol, puedeEditar, bajoRendimiento:[…], almacenamiento:{pct,usoMB,limiteMB}|null, devoluciones:{ultimaFecha}|null,
 *           respaldo:{ultimoMensual, semestral:{disponible,toca,corte}}|null, clasificadores:{existen,asignadosHoy}|null }
 */

/** Los días de trabajo (no domingo ni festivo) que faltan entre la última fecha cargada y hoy, sin incluirlos. */
const diasFaltantes = (ultima, hoy) => { const l = []; for (let d = sumar(ultima, 1); d < hoy; d = sumar(d, 1)) if (tipoDia(d) === 'ordinario') l.push(d); return l; };
const RANGO = { critica: 3, importante: 2, info: 1 };

/** Lo que se ve al TOCAR un aviso: el detalle (qué pasó y qué hacer) y la clave estable con la que se recuerda que ya se leyó. */
function ampliar(n, h, bajos) {
  const id = n.id, hoy = h.hoy;
  if (id.startsWith('bajo-rend-grupo-')) return { clave: `bajo-rend-grupo-${bajos[0].ultimaFecha}`, detalle: [...bajos.map(b => `${b.colaborador}: ${b.diasSeguidos} días seguidos · promedio ${b.promedioRend} tallos/hora`), 'El aviso desaparece cuando vuelvan a pasar del 90 % de la meta.'] };
  if (id.startsWith('bajo-rend-')) { const b = bajos.find(x => id === `bajo-rend-${x.colaborador_id}-${x.ultimaFecha}`); return b ? { detalle: [`Promedio: ${b.promedioRend} tallos por hora.`, `Días seguidos por debajo del 90 % de la meta: ${b.diasSeguidos}.`, `Último día: ${ddmm(b.ultimaFecha)}.`, 'Abre su tablero (TIC) para ver el detalle día por día.'] } : {}; }
  if (id.startsWith('devol-pendientes-')) { const u = h.devoluciones.ultimaFecha, f = diasFaltantes(u, hoy); return { clave: `devol-pendientes-${u}`, detalle: [`Último día cargado: ${ddmm(u)}.`, `Faltan: ${f.map(ddmm).join(', ') || 'ayer'}.`, 'En Devoluciones sube el Excel de devoluciones; solo se escribe lo nuevo o lo que cambió.'] }; }
  if (id.startsWith('historico-')) { const u = h.historico.ultimaFecha, f = diasFaltantes(u, hoy); return { clave: `historico-${u}`, detalle: [`Último día cargado: ${ddmm(u)}.`, `Días de trabajo sin cargar: ${f.map(ddmm).join(', ') || 'ayer'}.`, 'En Rendimientos sube el reporte de boncheo y guárdalo en Histórico; revisa también los descuentos de tiempo.'] }; }
  if (id.startsWith('clasif-sin-asignar-')) return { detalle: ['En Líneas elige un bonchador y un clasificador (se busca por nombre).', 'Ese día el clasificador toma la asistencia, el rendimiento y las devoluciones de su bonchador.'] };
  if (id.startsWith('almacenamiento-')) { const a = h.almacenamiento; return { clave: n.severidad === 'critica' ? 'almacenamiento-critico' : 'almacenamiento-alto', detalle: [`Usado: ${a.usoMB} MB de ${a.limiteMB} MB (${String(a.pct).replace('.', ',')} %).`, 'En Auditoría ves cuándo se llenaría y qué tablas pesan más.', 'Haz una copia (.tmbackup) y luego depura lo de más de 6 meses.'] }; }
  if (id.startsWith('backup-pendiente-')) return { detalle: ['La copia automática completa se genera sola cada 5 días.', 'Si no aparece: confirma que el almacenamiento «respaldos» y la tarea programada de Vercel estén configurados.', 'Mientras tanto, haz una copia manual en Auditoría → Copia de seguridad.'] };
  if (id.startsWith('backup-hecho-')) return { detalle: ['Se guardó en la nube y se puede importar desde Auditoría si hace falta recuperar datos.', 'Se conservan las últimas 12 copias.'] };
  if (id.startsWith('depuracion-')) return { detalle: ['La depuración borra lo anterior al corte, pero antes descarga dos respaldos (Excel y .tmbackup).', 'Te pedirá escribir una frase de seguridad para confirmar.'] };
  if (id.startsWith('novedades-')) return { detalle: ['Cada versión trae cosas nuevas o mejoradas.', 'Toca «Ver novedades» para ver todo lo que cambió, con dibujos.'] };
  if (id.startsWith('festivo-')) return { detalle: ['Domingos y festivos solo cuentan en el presentismo para quien fue citado ese día.', 'Un día sin ningún registro en la finca no se considera trabajado.'] };
  if (id.startsWith('fiesta-')) return { detalle: ['Cambia los colores y agrega detalles de la temporada.', 'Se apaga cuando quieras desde el menú de tu avatar.'] };
  return {};
}

export function construirNotificaciones(h) {
  const out = [], admin = h.rol === 'administrador', hoy = h.hoy;
  const add = n => out.push({ accion: null, caduca: null, fecha: `${hoy}T00:00:00`, ...n });

  // Avisos importantes (turno, clasificación y histórico cargados; resumen semanal y mensual listos): los ve TODA la gente en la campana, durante 3 días.
  for (const e of (h.eventosApp || [])) {
    const ini = new Date(e.creado_en).getTime(); if (!Number.isFinite(ini)) continue;
    add({ id: `evento-${e.clave}`, severidad: 'info', categoria: 'datos', icono: e.icono || 'fa-bell', titulo: e.titulo, descripcion: e.detalle, accion: { ruta: e.ruta || '/', etiqueta: 'Ver' }, fecha: new Date(ini).toISOString(), caduca: new Date(ini + 72 * 3600e3).toISOString() });
  }

  // Producción: rendimiento bajo sostenido (se agrupa si son varias personas)
  const bajos = [...(h.bajoRendimiento || [])].sort((a, b) => b.diasSeguidos - a.diasSeguidos);
  if (bajos.length >= 3) add({ id: `bajo-rend-grupo-${hoy}`, severidad: 'importante', categoria: 'produccion', icono: 'fa-triangle-exclamation', titulo: `${bajos.length} personas con rendimiento bajo sostenido`, descripcion: `${bajos.length === 3 ? `${bajos[0].colaborador}, ${bajos[1].colaborador} y ${bajos[2].colaborador}` : `${bajos.slice(0, 3).map(b => b.colaborador).join(', ')} y ${bajos.length - 3} más`} llevan 3 o más días seguidos por debajo del 90 % de la meta.`, accion: { ruta: '/ranking', etiqueta: 'Ver ranking' }, fecha: `${bajos[0].ultimaFecha}T12:00:00` });
  else for (const b of bajos) add({ id: `bajo-rend-${b.colaborador_id}-${b.ultimaFecha}`, severidad: 'importante', categoria: 'produccion', icono: 'fa-triangle-exclamation', titulo: 'Rendimiento bajo sostenido', descripcion: `${b.colaborador} lleva ${b.diasSeguidos} días seguidos por debajo del 90 % de la meta (promedio ${b.promedioRend} tallos/h).`, accion: { ruta: `/colaborador?id=${b.colaborador_id}`, etiqueta: 'Ver su tablero' }, fecha: `${b.ultimaFecha}T12:00:00` });

  // Datos pendientes: devoluciones sin cargar (solo quienes pueden cargarlas)
  if (h.puedeEditar && h.devoluciones?.ultimaFecha) {
    const n = diasOrdinariosPendientes(h.devoluciones.ultimaFecha, hoy);
    if (n >= 2) add({ id: `devol-pendientes-${h.devoluciones.ultimaFecha}-${hoy}`, severidad: 'importante', categoria: 'datos', icono: 'fa-rotate-left', titulo: 'Faltan devoluciones por cargar', descripcion: `El último día cargado es el ${ddmm(h.devoluciones.ultimaFecha)}: faltan ${n} días de trabajo.`, accion: { ruta: '/devoluciones', etiqueta: 'Cargar devoluciones' }, caduca: finDelDia(hoy) });
    else if (n === 1) add({ id: `devol-pendientes-${h.devoluciones.ultimaFecha}-${hoy}`, severidad: 'info', categoria: 'datos', icono: 'fa-rotate-left', titulo: 'Devoluciones de ayer pendientes', descripcion: `Falta cargar el día ${ddmm(sumar(h.devoluciones.ultimaFecha, 1))}.`, accion: { ruta: '/devoluciones', etiqueta: 'Cargar' }, caduca: finDelDia(hoy) });
  }
  // Datos pendientes: el Histórico lleva días sin actualizarse (antes era una franja flotante propia; ahora es un aviso más de la campana)
  if (h.puedeEditar && h.historico?.ultimaFecha) {
    const n = diasOrdinariosPendientes(h.historico.ultimaFecha, hoy);
    if (n >= 1) add({ id: `historico-${h.historico.ultimaFecha}-${hoy}`, severidad: n >= 2 ? 'importante' : 'info', categoria: 'datos', icono: 'fa-calendar-xmark', titulo: n >= 2 ? `El Histórico lleva ${n} días de trabajo sin actualizarse` : 'Falta un día en el Histórico', descripcion: `El último día cargado es el ${ddmm(h.historico.ultimaFecha)}. Revisa si falta cargar un día o ajustar tiempos muertos.`, accion: { ruta: '/rendimientos', etiqueta: 'Ir a Rendimientos' }, caduca: finDelDia(hoy) });
  }
  // v1.57.4 · Organización: códigos (mesa) repetidos entre personas activas
  if (h.puedeEditar && h.repetidos?.length) {
    const r = h.repetidos, primero = r[0];
    const ns = primero.personas.map(p => p.nombre), quien = ns.length > 1 ? `${ns.slice(0, -1).join(', ')} y ${ns.at(-1)}` : ns[0];
    add({ id: `codigos-repetidos-${r.map(x => `${x.tipo}${x.valor}`).join('_').slice(0, 120)}`, severidad: 'importante', categoria: 'organizacion', icono: 'fa-clone',
      titulo: r.length === 1 ? `El código ${primero.valor} está repetido` : `${r.length} códigos repetidos en Personas`,
      descripcion: r.length === 1 ? `Lo tienen ${quien}. Corrige la mesa de una de ellas en Personas.` : `Por ejemplo, el código ${primero.valor} lo tienen ${quien}. En Personas está la lista completa para corregirlos.`,
      accion: { ruta: '/personas', etiqueta: 'Revisar' } });
  }
  // Organización: nadie asignado como clasificador hoy (solo si ya se usa y es día de trabajo)
  if (h.puedeEditar && h.clasificadores?.existen && h.clasificadores.asignadosHoy === 0 && tipoDia(hoy) === 'ordinario' && h.hora >= 7)
    add({ id: `clasif-sin-asignar-${hoy}`, severidad: 'info', categoria: 'organizacion', icono: 'fa-people-arrows', titulo: 'Hoy no hay clasificadores asignados', descripcion: 'Asígnalos a un bonchador para que tomen su asistencia, rendimiento y devoluciones.', accion: { ruta: '/lineas', etiqueta: 'Asignar' }, caduca: finDelDia(hoy) });
  // Calendario: invitación a una festividad (ya no es una ventana flotante: espera en la campana, se ofrece una vez por festividad y año)
  if (h.fiesta) add({ id: `fiesta-${h.fiesta.id}-${hoy.slice(0, 4)}`, severidad: 'info', categoria: 'calendario', icono: 'fa-wand-magic-sparkles', titulo: `Es temporada de ${h.fiesta.nombre}`, descripcion: '¿Quieres darle un aire festivo a la aplicación? Puedes apagarlo cuando quieras.', accion: { tipo: 'activar_fiesta', etiqueta: 'Activar', dato: h.fiesta.clave } });
  // Novedades: una vez por versión nueva del manual ("qué cambió")
  if (h.novedades) add({ id: `novedades-${h.novedades.version}`, severidad: 'info', categoria: 'calendario', icono: 'fa-gift', titulo: `Novedades de la versión ${h.novedades.version}`, descripcion: h.novedades.titulo || 'Mira qué cambió en la aplicación.', accion: { ruta: '/ayuda?tab=novedades', etiqueta: 'Ver novedades' } });
  // Calendario: festivo
  const fest = nombreFestivo(hoy);
  if (fest) add({ id: `festivo-${hoy}`, severidad: 'info', categoria: 'calendario', icono: 'fa-calendar-day', titulo: `Hoy es festivo: ${fest}`, descripcion: 'Día no laborable en Colombia: si hay reporte, solo cuenta para quienes aparecen en él.', caduca: finDelDia(hoy) });

  // Sistema (solo administradores)
  if (admin && h.almacenamiento) {
    const { pct, usoMB, limiteMB } = h.almacenamiento;
    if (pct >= 90) add({ id: `almacenamiento-critico-${hoy}`, severidad: 'critica', categoria: 'sistema', icono: 'fa-database', titulo: `Base de datos al ${String(pct).replace('.', ',')} %`, descripcion: `Se está por llenar (${usoMB} de ${limiteMB} MB). Haz un respaldo y libera espacio.`, accion: { ruta: '/auditoria', etiqueta: 'Ir a Auditoría' }, caduca: finDelDia(hoy) });
    else if (pct >= 80) add({ id: `almacenamiento-alto-${hoy}`, severidad: 'importante', categoria: 'sistema', icono: 'fa-database', titulo: `Base de datos al ${String(pct).replace('.', ',')} %`, descripcion: `Llevas ${usoMB} de ${limiteMB} MB. Conviene planear un respaldo.`, accion: { ruta: '/auditoria', etiqueta: 'Ver Auditoría' }, caduca: finDelDia(hoy) });
  }
  if (admin && h.respaldo) {
    const ultimo = h.respaldo.ultimoMensual ? String(h.respaldo.ultimoMensual).slice(0, 10) : null, diasSin = ultimo ? Math.round((Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${ultimo}T12:00:00Z`)) / 864e5) : null;
    if (diasSin === null || diasSin >= 7) add({ id: `backup-pendiente-${hoy.slice(0, 7)}-${hoy.slice(8) < '16' ? 1 : 2}`, severidad: 'importante', categoria: 'sistema', icono: 'fa-box-archive', titulo: diasSin === null ? 'Todavía no hay copia automática' : `Hace ${diasSin} días que no hay copia automática`, descripcion: 'Se genera sola cada 15 días cuando un administrador abre la app. Si no aparece, revisa que la base esté preparada y haz una copia manual.', accion: { ruta: '/auditoria', etiqueta: 'Ir a Auditoría' } });
    // La copia automática que sale bien NO avisa: queda en Auditoría.
    if (false && h.respaldo.semestral?.toca) add({ id: `depuracion-${h.respaldo.semestral.corte}`, severidad: 'importante', categoria: 'sistema', icono: 'fa-broom', titulo: 'Toca la depuración semestral', descripcion: `Hay información anterior al ${ddmm(h.respaldo.semestral.corte)}/${h.respaldo.semestral.corte.slice(0, 4)} que puedes depurar, con respaldo en Excel y en base de datos.`, accion: { ruta: '/auditoria', etiqueta: 'Ir a Auditoría' } });
  }
  return out.map(n => ({ clave: n.id, detalle: [], ...n, ...ampliar(n, h, bajos) }));
}

/**
 * Lo que se ve en la campana. estado: { leidas:[ids], ocultas:{ id: hastaISO }, filtro:'todas'|'importantes'|'sin_leer' }.
 * Se quitan las caducadas y las ocultas ("recordar mañana" o eliminadas); orden: críticas, importantes, informativas, y lo más reciente primero.
 */
export function visibles(items, estado, ahora) {
  const t = new Date(ahora).getTime(), leidas = new Set(estado.leidas || []), mantener = new Set(estado.mantener || []);
  // "Leída" = la persona abrió el aviso completo. Mientras la situación siga igual (misma clave) no vuelve; si empeora (más grave) sí.
  const hecha = n => (estado.hechas?.[n.clave ?? n.id] ?? 0) >= RANGO[n.severidad];
  let l = items.filter(n => !(n.caduca && new Date(n.caduca).getTime() < t) && !(estado.ocultas?.[n.id] && new Date(estado.ocultas[n.id]).getTime() > t));
  l = estado.filtro === 'leidas' ? l.filter(hecha) : l.filter(n => !hecha(n) || mantener.has(n.id));
  if (estado.filtro === 'importantes') l = l.filter(n => n.severidad !== 'info');
  if (estado.filtro === 'sin_leer') l = l.filter(n => !leidas.has(n.id) || n.severidad === 'critica');
  return l.sort((a, b) => ORDEN[a.severidad] - ORDEN[b.severidad] || (a.fecha < b.fecha ? 1 : -1));
}
/** El globito de la campana: cuántas sin ver y de qué nivel es la más grave. Lo crítico sigue contando hasta que se atienda o se oculte. */
export function insignia(items, estado, ahora) {
  const v = visibles(items, { ...estado, filtro: 'todas' }, ahora), leidas = new Set(estado.leidas || []);
  const pend = v.filter(n => !leidas.has(n.id) || n.severidad === 'critica');
  return { cuenta: pend.length, nivel: pend.length ? pend.reduce((m, n) => (ORDEN[n.severidad] < ORDEN[m] ? n.severidad : m), 'info') : null };
}
/** ¿Cuáles interrumpen con un aviso flotante? SOLO las críticas, una vez al día, y nunca con "No molestar" activo. */
export function paraAvisoFlotante(items, estado, ahora, yaMostradas = []) {
  if (estado.noMolestarHasta && new Date(estado.noMolestarHasta).getTime() > new Date(ahora).getTime()) return [];
  const ya = new Set(yaMostradas);
  return visibles(items, { ...estado, filtro: 'todas' }, ahora).filter(n => n.severidad === 'critica' && !ya.has(n.id));
}
export const mananaTemprano = ahora => { const d = new Date(ahora); d.setDate(d.getDate() + 1); d.setHours(5, 0, 0, 0); return d.toISOString(); };
export function tiempoRelativo(fecha, ahora) {
  const min = Math.floor((new Date(ahora) - new Date(fecha)) / 60000);
  if (min < 1) return 'ahora'; if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60); if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24); return d === 1 ? 'ayer' : d < 7 ? `hace ${d} días` : new Date(fecha).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
}
