/**
 * PARÁMETROS DE BONIFICACIONES — los valores de partida son los del Excel «BONIFICACION_MD_2026_POSCOSECHA» (Día de la Madre 2026),
 * es decir, los que de verdad pagaba RANGOS$ (columna VALOR = San Valentín × 0,65). Todo es editable desde el módulo (pestaña Parámetros) y se guarda por temporada.
 *
 * Paquete = la forma de pagar el rendimiento:
 *   fuente 'individual' → tallos/hora de la persona (bonchador; el clasificador toma el de su pareja bonchador ese día)
 *   fuente 'linea'      → % de cumplimiento de SU línea ese día (ejecutado ÷ meta), redondeado a 2 decimales
 *   fuente 'formadores' → igual que la línea, pero con su propia meta/ejecutado si se escribió (si no, la de la línea)
 *   fuente 'empaque'    → % de cumplimiento de empaque (cajas ÷ meta de cajas)
 *   fuente 'general'    → el rendimiento general del día (un número que se escribe cada día)
 * escalones = [[desde, $ por día], …] ordenados de menor a mayor: se paga el del escalón más alto alcanzado; por debajo del primero, $0.
 * tope = por encima de este valor el dato se considera errado: no se paga y queda en «Revisar» (igual que el Excel, que daba 0).
 */
export const FUENTES = {
  individual: 'Rendimiento individual (tallos/h)',
  linea: '% de cumplimiento de la línea',
  formadores: '% de la línea para formadores',
  empaque: '% de cumplimiento de empaque',
  general: 'Rendimiento general del día'
};
export const esPorcentaje = fuente => fuente === 'linea' || fuente === 'formadores' || fuente === 'empaque';

const E = (pares) => pares.map(([d, v]) => [d, v]);
const ESC_EQUIPO_BAJO = E([[0.4, 1137.5], [0.5, 3250], [0.6, 3575], [0.7, 3900], [0.8, 4225], [0.9, 4550], [1, 4875]]);
const ESC_EQUIPO_ALTO = E([[0.4, 2275], [0.5, 6500], [0.6, 7150], [0.7, 7800], [0.8, 8450], [0.9, 9100], [1, 9750]]);
const ESC_FORMADORES = E([[0.4, 5525], [0.5, 9750], [0.6, 10400], [0.7, 11050], [0.8, 11700], [0.9, 12350], [1, 13000]]);

export const PAQUETES_BASE = {
  '1':  { nombre: 'Rendimiento individual · antiguos', fuente: 'individual', tope: 1600, escalones: E([[350, 2275], [500, 6500], [550, 7150], [600, 7800], [650, 8450], [700, 9100], [750, 13000], [800, 16250], [900, 18000], [1000, 20000]]) },
  '11': { nombre: 'Rendimiento individual · nuevos', fuente: 'individual', tope: 1600, escalones: E([[200, 2275], [250, 3250], [300, 4875], [350, 7800], [400, 8450], [450, 9100], [500, 13000], [800, 16250]]) },
  '2':  { nombre: 'Rendimiento equipo (línea)', fuente: 'linea', tope: 3, escalones: ESC_EQUIPO_BAJO },
  '3':  { nombre: 'Rendimiento equipo (línea) · líderes', fuente: 'linea', tope: 3, escalones: ESC_EQUIPO_ALTO },
  '4':  { nombre: 'Evaluación de formadores', fuente: 'formadores', tope: 3, escalones: ESC_FORMADORES },
  '6':  { nombre: 'Rendimiento equipo empaque', fuente: 'empaque', tope: 3, escalones: ESC_EQUIPO_BAJO },
  '7':  { nombre: 'Rendimiento equipo empaque · líderes', fuente: 'empaque', tope: 3, escalones: ESC_EQUIPO_ALTO },
  '8':  { nombre: 'Evaluación formador empaque', fuente: 'formadores', tope: 3, escalones: ESC_FORMADORES },
  '9':  { nombre: 'Rendimiento general', fuente: 'general', tope: 1000, escalones: E([[200, 1137.5], [250, 1625], [300, 2437.5], [350, 3900], [400, 4225], [450, 4550], [500, 6500]]) },
  '10': { nombre: 'Rendimiento general · líderes', fuente: 'general', tope: 1000, escalones: E([[200, 2275], [250, 3250], [300, 4875], [350, 7800], [400, 8450], [450, 9100], [500, 13000]]) }
};

/** Rol → paquete para antiguos y nuevos (solo bonchador y clasificador cambian entre antiguo y nuevo). */
const R = (antiguo, nuevo = antiguo) => ({ antiguo: String(antiguo), nuevo: String(nuevo) });
export const ROLES_BASE = {
  'BONCHADOR': R(1, 11), 'CLASIFICADOR': R(1, 11),
  'PATINADOR': R(2), 'PATINADORES VOF': R(2), 'TOUCH': R(2), 'GUILLOTINA': R(2),
  'INVENTARIO VERDES': R(3), 'ALISTAMIENTO DE VERDES': R(3), 'LIDER DE LINEA': R(3), 'TORRE DE CONTROL': R(3),
  'FORMADORES': R(4), 'FORMADOR EMPAQUE': R(8),
  'ENCAPUCHE': R(6), 'SURTIDORES': R(6), 'RENDIMIENTOS': R(6), 'ZUNCHADORES': R(6), 'CAMBIO DE SOLUCIONES': R(6), 'PEGADO UPC': R(6),
  'ARMADO DE CARTON': R(6), 'PATINADOR DE CARROS': R(6), 'BANDAS': R(6),
  'EMPAQUE': R(6), 'LIDER BANDA': R(7), 'LIDER ENCAPUCHE': R(7), 'LIDER EMPAQUE': R(7), 'DESPACHADOR': R(7), 'CHECK LIST': R(7), 'LIDER DE UPC': R(7),
  'NACIONAL': R(9), 'ORGANIZADOR DE CARROS': R(9), 'RECEPCION DE RAMOS': R(9), 'RECEPCION( CUARTO FRIO)': R(9), 'PELADO VERDES': R(9),
  'MATERIAL VEGETAL': R(9), 'MATERIAL SECO': R(9), 'TERMOFORMADOS': R(9), 'ESCANEO RECEPCION': R(9),
  'LIDER RECEPCION': R(10), 'LIDER VERDES': R(10), 'LIDER CALIDAD': R(10)
};

export const ASISTENCIAS = {
  AUS: 'Ausencia', INC: 'Incapacidad', LIC: 'Licencia', PERMISO: 'Permiso', NO: 'No asistió', RETIRO: 'Retiro', PRESENTE: 'Presente (corregido a mano)'
};

export function parametrosPorDefecto() {
  return {
    version: 1,
    dias: 21,                          // días de la temporada sobre los que se reparten presentismo y calidad
    presentismo_total: 19500,          // 30.000 × 0,65
    calidad_total: 19500,
    calidad_minima: 0.7,               // con 70 % o más gana la calidad del día
    calidad_sin_dato: 1,               // si no hay dato de calidad ese día, cuenta como 100 %
    meta_global_valor: 2600,           // $ por cada…
    meta_global_cada: 25000,           // …tallos por encima de la meta global del día (4.000 × 0,65)
    empaque_divisor: 320,              // meta de cajas = meta global ÷ 320
    exigir_marcacion: false,           // v1.55.2: si no hay ningún dato de la persona ese día, se asume que vino (si se activa, debe aparecer en la marcación…)
    evidencia_rendimiento: true,       // …o tener rendimiento de boncheo ese día (prueba de que vino)
    tope_ausencias: null,              // con MÁS de este número de ausencias no se le da bonificación (vacío = sin tope)
    pagar_retirados: false,            // a los retirados no se les paga (como en la nómina del Excel)
    restriccion_descuento: 0,          // % que se descuenta a quien tiene restricción (0 = no se descuenta)
    paquetes: JSON.parse(JSON.stringify(PAQUETES_BASE)),
    roles: JSON.parse(JSON.stringify(ROLES_BASE))
  };
}

/** Mezcla lo guardado con lo de fábrica (si en una versión futura aparece un parámetro nuevo, toma su valor por defecto). */
export function normalizarParametros(p) {
  const d = parametrosPorDefecto();
  if (!p || typeof p !== 'object') return d;
  const r = { ...d, ...p };
  r.paquetes = p.paquetes && Object.keys(p.paquetes).length ? p.paquetes : d.paquetes;
  r.roles = p.roles && Object.keys(p.roles).length ? p.roles : d.roles;
  for (const k of ['dias', 'presentismo_total', 'calidad_total', 'calidad_minima', 'calidad_sin_dato', 'meta_global_valor', 'meta_global_cada', 'empaque_divisor', 'restriccion_descuento']) {
    const n = Number(r[k]); r[k] = Number.isFinite(n) ? n : d[k];
  }
  r.tope_ausencias = r.tope_ausencias === null || r.tope_ausencias === '' || r.tope_ausencias === undefined ? null : Math.max(0, Math.floor(Number(r.tope_ausencias)) || 0);
  return r;
}

/** Revisa que los parámetros tengan sentido antes de guardarlos. Devuelve la lista de problemas (vacía = bien). */
export function validarParametros(p) {
  const e = [];
  if (!(p.dias >= 1 && p.dias <= 120)) e.push('Los días de la temporada deben estar entre 1 y 120.');
  for (const k of ['presentismo_total', 'calidad_total', 'meta_global_valor']) if (!(p[k] >= 0)) e.push('Los montos no pueden ser negativos.');
  if (!(p.calidad_minima >= 0 && p.calidad_minima <= 1)) e.push('La calidad mínima debe estar entre 0 % y 100 %.');
  if (!(p.meta_global_cada > 0)) e.push('«Cada cuántos tallos» de la meta global debe ser mayor que 0.');
  if (!(p.empaque_divisor > 0)) e.push('El divisor de la meta de empaque debe ser mayor que 0.');
  if (!(p.restriccion_descuento >= 0 && p.restriccion_descuento <= 1)) e.push('El descuento por restricción debe estar entre 0 % y 100 %.');
  for (const [id, q] of Object.entries(p.paquetes || {})) {
    if (!FUENTES[q.fuente]) e.push(`El paquete ${id} no tiene una fuente válida.`);
    const esc = q.escalones || [];
    if (!esc.length) e.push(`El paquete ${id} no tiene escalones.`);
    for (let i = 0; i < esc.length; i++) {
      const [desde, valor] = esc[i];
      if (!(Number(desde) >= 0) || !(Number(valor) >= 0)) e.push(`Paquete ${id}: hay un escalón con valores vacíos o negativos.`);
      if (i && !(Number(desde) > Number(esc[i - 1][0]))) e.push(`Paquete ${id}: los escalones deben ir de menor a mayor (sin repetir «desde»).`);
    }
  }
  for (const [rol, m] of Object.entries(p.roles || {})) for (const k of ['antiguo', 'nuevo']) if (!p.paquetes?.[m?.[k]]) e.push(`El rol ${rol} apunta a un paquete que no existe (${k}).`);
  return [...new Set(e)];
}

export const normalizarRol = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
