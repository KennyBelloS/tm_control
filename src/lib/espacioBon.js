/**
 * ESTIMACIÓN DEL ESPACIO de la BASE DE BONIFICACIONES: lo mismo que «¿Cuándo se llena la base de datos?» de la principal,
 * con los datos que entrega la función bon_almacenamiento() (versión 2: filas nuevas de los últimos 60 días por tabla).
 * Las reglas de la proyección son las mismas (espacioProyeccion.js).
 */
import { proyectarEspacio } from './espacioProyeccion';

export const NOMBRES_BON = {
  bon_temporadas: 'Temporadas', bon_parametros: 'Parámetros', bon_personas: 'Personas de la temporada', bon_dia_persona: 'Día por persona', bon_dia_linea: 'Día por línea',
  bon_dia: 'Día', bon_cortes: 'Cortes de pago', bon_formacion: 'Formación',
  emp_config: 'Empaque · metas', emp_persona: 'Empaque · personas', emp_dia_persona: 'Empaque · rol del día', emp_hora: 'Empaque · horas', emp_tiempo_muerto: 'Empaque · tiempos muertos',
  emp_calidad: 'Empaque · calidad', emp_calidad_pendiente: 'Empaque · calidad pendiente', emp_reporte: 'Empaque · Excel', emp_reporte_pendiente: 'Empaque · Excel pendiente', emp_registro: 'Empaque · rendimientos',
  ind_auditoria: 'Indirectos · auditorías', ind_lista: 'Indirectos · listas'
};
export const nombreBon = t => NOMBRES_BON[t] || t;

const VENTANA = 60;
const dias = (a, b) => Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / 864e5);

const CONSEJO_TABLA = {
  bon_dia_persona: 'Guarda una fila por persona y día de la temporada. Al cerrar una temporada ya liquidada se puede descargar y depurar.',
  emp_hora: 'Guarda cada hora de cada persona de empaque. Depurar lo antiguo la reduce rápido.',
  emp_reporte: 'Guarda las filas de cada Excel de empaque subido. Depurar lo de temporadas pasadas libera espacio.',
  ind_auditoria: 'Una fila por auditoría de aseguramiento; pesa poco por fila.',
  emp_registro: 'Una fila por rendimiento registrado; pesa poco por fila.'
};

/** d = respuesta de bon_almacenamiento() → { proyeccion, consejos, sinRitmo } */
export function estimarEspacioBon(d, { hoy, limiteMB }) {
  const tablas = (d?.tablas || []).map(t => ({ tabla: t.tabla, bytes: Number(t.bytes) || 0, filas: Number(t.filas) || 0, nuevas: t.nuevas_60d == null ? null : Number(t.nuevas_60d), antigua: t.antigua || null }));
  const sinRitmo = !(Number(d?.version) >= 2);
  const ritmo = {};
  for (const t of tablas) if (t.nuevas != null) {
    const n = t.antigua ? Math.max(1, Math.min(VENTANA, dias(t.antigua, hoy) + 1)) : VENTANA;
    ritmo[t.tabla] = t.nuevas / n;
  }
  const p = proyectarEspacio({ hoy, usoMB: Number(d?.usado_mb) || 0, limiteMB, tablas, ritmo });
  p.tablas = p.tablas.map(t => ({ ...t, hoja: nombreBon(t.tabla) }));
  return { proyeccion: p, sinRitmo, consejos: consejosBon(p) };
}

export function consejosBon(p) {
  const out = [];
  if (p.nivel === 'critico') out.push({ prioridad: 1, icono: 'fa-triangle-exclamation', titulo: 'Libera espacio ahora', texto: `La base de Bonificaciones ya está al ${String(p.pct).replace('.', ',')} %. Descarga en Excel lo de temporadas cerradas y depúralo, o sube de plan en Supabase.` });
  const mayor = p.tablas[0];
  if (mayor && mayor.pct >= 0.35) out.push({ prioridad: 2, icono: 'fa-chart-pie', titulo: `«${mayor.hoja}» ocupa el ${Math.round(mayor.pct * 100)} % de lo que ocupan las tablas`, texto: CONSEJO_TABLA[mayor.tabla] || 'Es la tabla que más pesa: revisa si necesitas guardar todo lo antiguo.' });
  const crece = [...p.tablas].sort((a, b) => b.mbPorMes - a.mbPorMes)[0];
  if (crece && crece.mbPorMes > 0.05 && crece !== mayor) out.push({ prioridad: 3, icono: 'fa-arrow-trend-up', titulo: `Lo que más crece: «${crece.hoja}»`, texto: `Entra a unos ${crece.mbPorMes.toFixed(2).replace('.', ',')} MB por mes. Si algún día hace falta espacio, es la primera a revisar.` });
  if (p.nivel === 'urgente' || p.nivel === 'atencion' || p.nivel === 'critico') out.push({ prioridad: 2, icono: 'fa-arrow-up-right-dots', titulo: 'Si necesitas más espacio, sube de plan', texto: 'Un plan mayor de Supabase para el proyecto de Bonificaciones aumenta el límite sin perder nada.' });
  out.push({ prioridad: 3, icono: 'fa-sliders', titulo: 'El límite es el de Configuración', texto: 'Se usa el mismo límite de la base principal (Configuración). Si el plan del proyecto de Bonificaciones es distinto, la fecha cambia en proporción.', ruta: '/configuracion' });
  return out.sort((a, b) => a.prioridad - b.prioridad);
}
