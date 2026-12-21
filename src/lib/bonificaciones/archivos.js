/**
 * BONIFICACIONES — lectura de los archivos que ya usan (sin cambiarles el formato):
 *   · Base de la temporada (como la hoja BASE INICIAL): ID, NOMBRE, NUMERO DOCUMENTO, FECHA INGRESO, AREA, ANTIGÜEDAD, ROL, LINEA, RESTRICCION, ESTADO
 *   · Ausencias (como la hoja AUSENCIAS / drive de asistencia): FECHA, CODIGO, NOMBRE, REPORTE (AUS, INC, LIC, PERMISO, NO, RETIRO…)
 *   · Marcación de horas (como la hoja EXTRAS: date/ced/trab/hours, o FECHA/DOCUMENTO/NOMBRE/HORAS)
 *   · Calidad (como la hoja CALIDAD): FECHA, CODIGO, NOMBRE, %
 * Se encuentra a la persona por código, por documento o por nombre (en cualquier orden de nombres y apellidos).
 */
import * as XLSX from 'xlsx';
import { OPCIONES_LECTURA_EXCEL, limpiarTexto } from '../seguridad.js';
import { normalizarRol } from './parametros.js';

const sinTildes = t => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const norm = t => sinTildes(t).toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim();
/** Nombre comparable: sin tildes ni «{}», palabras ordenadas (así «MARIA PEREZ» = «PEREZ MARIA»). */
export const claveNombre = t => sinTildes(t).toUpperCase().replace(/\{\}/g, ' ').replace(/[^A-ZÑ ]+/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
const soloDigitos = t => String(t ?? '').replace(/\D+/g, '');

/** Fecha ISO desde número de Excel, Date o texto (aaaa-mm-dd, dd/mm/aaaa, con o sin hora). */
export function fechaISO(v) {
  if (v == null || v === '') return null;
  if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 10);
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5).toISOString().slice(0, 10);
  const s = String(v).trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(s);
  if (m) {
    const y = m[3].length === 2 ? '20' + m[3] : m[3];
    // Fecha con «AM/PM» (sistemas de nómina en inglés): viene MES/DÍA/AÑO, salvo que el primer número no pueda ser mes.
    const usa = /\b(AM|PM)\b/i.test(s) && Number(m[1]) <= 12;
    return usa ? `${y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  if (/^\d{5}(\.\d+)?$/.test(s)) return fechaISO(Number(s));
  return null;
}

function leerMatriz(buffer) {
  const wb = XLSX.read(buffer, OPCIONES_LECTURA_EXCEL);
  const hojas = wb.SheetNames.map(n => ({ nombre: n, filas: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null }) }));
  return hojas;
}
/** Busca, en las primeras filas de cada hoja, la fila de títulos que tenga las columnas pedidas. */
function encontrarTabla(hojas, requeridas, opcionales = {}) {
  const todas = { ...requeridas, ...opcionales };
  for (const h of hojas) {
    for (let r = 0; r < Math.min(25, h.filas.length); r++) {
      const fila = (h.filas[r] || []).map(norm);
      const idx = {};
      for (const [campo, sinonimos] of Object.entries(todas)) {
        const i = fila.findIndex(c => c && sinonimos.some(s => c === s));
        const j = i >= 0 ? i : fila.findIndex(c => c && sinonimos.some(s => s.length > 3 && c.startsWith(s)));
        if (j >= 0) idx[campo] = j;
      }
      if (Object.keys(requeridas).every(k => idx[k] != null)) {
        const filas = h.filas.slice(r + 1);
        if (todas.fecha) {                                  // si hay varias columnas de fecha (FECHA vacía y «date» llena), se usa la que de verdad trae fechas
          const cands = fila.map((c, i) => (c && todas.fecha.some(s => c === s) ? i : -1)).filter(i => i >= 0);
          if (cands.length > 1) idx.fecha = cands.map(i => [i, filas.slice(0, 200).filter(x => fechaISO(x?.[i])).length]).sort((a, b) => b[1] - a[1])[0][0];
        }
        return { hoja: h.nombre, cabecera: r, idx, filas };
      }
    }
  }
  return null;
}
const faltan = (req) => new Error(`No encontré las columnas del archivo. Necesito: ${Object.values(req).map(s => s[0].toUpperCase()).join(', ')} (en la primera hoja que las tenga).`);

/** Índice de la base para encontrar a cada persona. */
export function indiceBase(personas) {
  const porId = new Map(), porDoc = new Map(), porNombre = new Map();
  for (const p of personas) {
    porId.set(Number(p.colaborador_id), p);
    const d = soloDigitos(p.documento); if (d) porDoc.set(d, p);
    const k = claveNombre(p.nombre); if (k) porNombre.set(k, porNombre.has(k) ? null : p);       // nombre repetido → no se usa para emparejar
  }
  return { porId, porDoc, porNombre, buscar({ id, doc, nombre }) {
    const n = Number(soloDigitos(id)); if (n && porId.has(n)) return porId.get(n);
    const d = soloDigitos(doc); if (d && porDoc.has(d)) return porDoc.get(d);
    const k = claveNombre(nombre); if (k && porNombre.get(k)) return porNombre.get(k);
    return null;
  } };
}

/* ---------------- Base de la temporada ---------------- */
const REQ_BASE = { id: ['id', 'codigo', 'cod', 'id empleado', 'emp cod'], nombre: ['nombre', 'colaborador', 'nombre completo'] };
const OPC_BASE = { documento: ['numero documento', 'documento', 'cedula', 'ced', 'n de documento', 'no documento'], ingreso: ['fecha ingreso', 'ingreso'], area: ['area'],
  antiguedad: ['antiguedad', 'antiguo nuevo', 'tipo'], rol: ['rol', 'cargo', 'labor'], linea: ['linea'], restriccion: ['restriccion'], estado: ['estado', 'estado actual', 'activo'] };
export function leerBase(buffer, { inicioTemporada } = {}) {
  const t = encontrarTabla(leerMatriz(buffer), REQ_BASE, OPC_BASE);
  if (!t) throw faltan(REQ_BASE);
  const out = new Map(); let sinCodigo = 0;
  for (const f of t.filas) {
    const get = k => (t.idx[k] != null ? f[t.idx[k]] : null);
    const id = Number(soloDigitos(get('id'))), nombre = limpiarTexto(get('nombre'), 160);
    if (!nombre) continue;
    if (!id) { sinCodigo++; continue; }
    const ing = fechaISO(get('ingreso'));
    const antig = norm(get('antiguedad'));
    let estado = antig.startsWith('nuev') ? 'NUEVO' : antig.startsWith('antig') ? 'ANTIGUO' : null;
    if (!estado) estado = ing && inicioTemporada && ing >= inicioTemporada ? 'NUEVO' : 'ANTIGUO';
    const lin = get('linea'), linea = lin == null || /^0?$/.test(String(lin).trim()) ? null : (Number(String(lin).match(/\d+/)?.[0]) || null);
    const est = norm(get('estado')), restr = norm(get('restriccion'));
    out.set(id, { colaborador_id: id, nombre, documento: soloDigitos(get('documento')) || null, fecha_ingreso: ing, area: limpiarTexto(get('area'), 60) || null, estado,
      rol: get('rol') && !/^#?n\/?a$|^0$/i.test(String(get('rol'))) ? normalizarRol(get('rol')) : null, linea, restriccion: !!restr && !/^(0|no|n a|false)$/.test(restr),
      activo: !(est.startsWith('retir') || est === 'inactivo' || est === 'no') });
  }
  return { hoja: t.hoja, personas: [...out.values()], sinCodigo };
}

/* ---------------- Ausencias ---------------- */
const REQ_AUS = { fecha: ['fecha', 'date', 'dia'], reporte: ['reporte', 'novedad', 'tipo', 'motivo', 'ausencia'] };
const OPC_AUS = { id: ['codigo', 'id', 'cod', 'id empleado', 'id hr', 'id rh'], nombre: ['nombre', 'colaborador'], documento: ['documento', 'cedula', 'ced'] };
export function normalizarNovedad(t) {
  const s = sinTildes(t).toUpperCase().replace(/[^A-Z]+/g, '');
  if (!s) return null;
  if (s.startsWith('AUS')) return 'AUS';
  if (s.startsWith('INC')) return 'INC';
  if (s.startsWith('LIC')) return 'LIC';
  if (s.startsWith('PERM')) return 'PERMISO';
  if (s.startsWith('RET') && !s.startsWith('RETARD')) return 'RETIRO';
  if (s === 'NO' || s.startsWith('NOASIS')) return 'NO';
  if (s.startsWith('PRES') || s === 'A' || s === 'ASISTIO') return 'PRESENTE';
  return s.slice(0, 20);
}
export function leerAusencias(buffer, base, temporada) {
  return leerPorPersonaDia(buffer, base, temporada, REQ_AUS, OPC_AUS, (get) => {
    const n = normalizarNovedad(get('reporte'));
    return n && n !== 'REPORTE' ? { asistencia: n } : null;
  });
}

/* ---------------- Marcación de horas ---------------- */
const REQ_MAR = { fecha: ['date', 'fecha', 'dia'] };
const OPC_MAR = { id: ['codigo', 'id', 'id empleado', 'idprog', 'id hr', 'id rh'], documento: ['ced', 'cedula', 'documento', 'numero documento', 'n de documento'], nombre: ['trab', 'nombre', 'trabajador', 'colaborador'], horas: ['hours', 'horas', 'horas trabajadas'] };
export function leerMarcacion(buffer, base, temporada) {
  const r = leerMarcacion0(buffer, base, temporada);
  if (r.idx?.horas == null) r.columnas = ['marcacion'];          // sin columna de horas: no se borran las horas extras ya subidas
  return r;
}
function leerMarcacion0(buffer, base, temporada) {
  return leerPorPersonaDia(buffer, base, temporada, REQ_MAR, OPC_MAR, (get, idx) => {
    if (idx.id == null && idx.documento == null && idx.nombre == null) return null;
    const h = Number(String(get('horas') ?? '').replace(',', '.'));
    return { marcacion: true, horas: Number.isFinite(h) && h >= 0 && h <= 24 ? h : null };
  }, (a, b) => ({ marcacion: true, horas: a.horas != null || b.horas != null ? Math.min(24, (a.horas || 0) + (b.horas || 0)) : null }));
}

/* ---------------- Horas extras ----------------
   Acepta los dos archivos del Excel: la marcación (hoja EXTRAS: date, ced, trab, hours) y el reporte de incidencias de nómina
   (hoja EXTRAS 13-16: Nº de documento, Nombre, Nombre de incidencia «HORA EXTRA DIURNA/NOCTURNA», Fecha inicio, Unidades).
   Si una persona tiene varias filas el mismo día, se suman. Solo cambia las HORAS: la asistencia (marcación) no se toca. */
const REQ_EXT = { fecha: ['fecha inicio', 'date', 'fecha', 'dia'] };
const OPC_EXT = { id: ['codigo', 'id', 'id empleado', 'idprog', 'id rh', 'id hr'], documento: ['n de documento', 'no de documento', 'numero documento', 'ced', 'cedula', 'documento'],
  nombre: ['trab', 'nombre', 'trabajador', 'colaborador'], horas: ['unidades', 'hours', 'horas extras', 'horas', 'cantidad'], incidencia: ['nombre de incidencia', 'incidencia', 'concepto'],
  codigoInc: ['id incidencia', 'codigo incidencia', 'cod incidencia', 'codigo de incidencia'], horaIni: ['hora inicio', 'hora inicial', 'desde'], horaFin: ['hora fin', 'hora final', 'hasta'] };
/** Códigos del reporte de incidencias (GHT) que son horas extra por defecto: 030 (después del turno, ej. 2:00–4:00 p. m.) y 032 (antes del turno, ej. 4:30–6:00 a. m.). */
export const CODIGOS_EXTRA_DEFECTO = ['030', '032'];
const hora = v => { const m = String(v ?? '').match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)?/i); if (!m) return null; let h = Number(m[1]); const ap = (m[3] || '').toUpperCase(); if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0; return `${String(h).padStart(2, '0')}:${m[2]}`; };
/**
 * Horas extras. Con el reporte de incidencias (columna ID_INCIDENCIA) solo se toman los códigos elegidos (por defecto 030 y 032);
 * el resumen `porCodigo` dice qué trae cada código (filas, horas y horario más común) para decidir cuáles son extra.
 */
export function leerExtras(buffer, base, temporada, { codigos = CODIGOS_EXTRA_DEFECTO } = {}) {
  const elegidos = new Set((codigos || []).map(c => String(c).trim().padStart(3, '0')));
  const porCodigo = new Map();
  const r = leerPorPersonaDia(buffer, base, temporada, REQ_EXT, OPC_EXT, (get, idx) => {
    if (idx.horas == null) return null;
    const h = Number(String(get('horas') ?? '').replace(',', '.'));
    if (idx.codigoInc != null) {
      const cod = String(get('codigoInc') ?? '').trim().padStart(3, '0');
      const x = porCodigo.get(cod) || { codigo: cod, filas: 0, horas: 0, horarios: new Map() };
      x.filas++; if (Number.isFinite(h)) x.horas += h;
      const hh = `${hora(get('horaIni')) || '?'}–${hora(get('horaFin')) || '?'}`; x.horarios.set(hh, (x.horarios.get(hh) || 0) + 1);
      porCodigo.set(cod, x);
      if (!elegidos.has(cod)) return null;
    } else if (idx.incidencia != null) { const inc = norm(get('incidencia')); if (inc && !/extra/.test(inc)) return null; }      // solo incidencias de horas extra
    return Number.isFinite(h) && h > 0 && h <= 24 ? { horas: h } : null;
  }, (a, b) => ({ horas: Math.min(24, Math.round(((a.horas || 0) + (b.horas || 0)) * 100) / 100) }));
  r.porCodigo = [...porCodigo.values()].map(x => ({ codigo: x.codigo, filas: x.filas, horas: Math.round(x.horas * 100) / 100, horario: [...x.horarios.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '', extra: elegidos.has(x.codigo) }))
    .sort((a, b) => b.filas - a.filas);
  r.codigos = [...elegidos];
  return r;
}

/* ---------------- Plantillas para subir (mismos títulos que reconoce la app) ---------------- */
const PLANTILLAS = {
  ausencias: { hoja: 'AUSENCIAS', archivo: 'Plantilla ausencias', cols: ['FECHA', 'CODIGO', 'NOMBRE', 'ROL', 'REPORTE'], nota: 'REPORTE: AUS, INC, LIC, PERMISO, NO, RETIRO (o PRESENTE para corregir). FECHA dd/mm/aaaa.' },
  marcacion: { hoja: 'MARCACION', archivo: 'Plantilla marcación de horas', cols: ['FECHA', 'DOCUMENTO', 'NOMBRE', 'HORAS'], nota: 'Una fila por persona que marcó ese día. HORAS = horas extras (opcional).' },
  calidad: { hoja: 'CALIDAD', archivo: 'Plantilla calidad', cols: ['FECHA', 'CODIGO', 'NOMBRE', '%'], nota: '% de calidad del día: 95 o 0,95. Quien no aparece cuenta como 100 %.' },
  extras: { hoja: 'HORAS EXTRAS', archivo: 'Plantilla horas extras', cols: ['FECHA', 'DOCUMENTO', 'NOMBRE', 'HORAS'], nota: 'Horas extras de cada persona ese día (si hay varias filas el mismo día, se suman).' }
};
export function descargarPlantilla(tipo, personas = [], fecha = '') {
  const pl = PLANTILLAS[tipo]; if (!pl) return;
  const wb = XLSX.utils.book_new();
  const filas = (personas.length ? personas : [{}]).slice(0, 2000).map(p => {
    const o = {}; for (const c of pl.cols) o[c] = c === 'FECHA' ? fecha : c === 'CODIGO' ? (p.colaborador_id ?? '') : c === 'DOCUMENTO' ? (p.documento ?? '') : c === 'NOMBRE' ? (p.nombre ?? '') : c === 'ROL' ? (p.rol ?? '') : '';
    return o;
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filas, { header: pl.cols }), pl.hoja);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Cómo llenarla'], [pl.nota], ['Puede traer varios días: la app guarda cada fila en su día.']]), 'Instrucciones');
  XLSX.writeFile(wb, `${pl.archivo}.xlsx`);
}
/** Exporta una tabla simple (lista de objetos) a Excel. */
export function exportarTabla(filas, hoja, archivo) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filas.length ? filas : [{ '': 'Sin datos' }]), hoja.slice(0, 31));
  XLSX.writeFile(wb, `${archivo}.xlsx`);
}

/* ---------------- Calidad ---------------- */
const REQ_CAL = { fecha: ['fecha', 'date', 'dia'], pct: ['%', 'calidad', 'porcentaje', 'pct', 'cumplimiento'] };
const OPC_CAL = { id: ['codigo', 'id', 'cod'], nombre: ['nombre', 'colaborador'], documento: ['documento', 'cedula'] };
export function aFraccion(v) {
  if (v == null || v === '') return null;
  let n = typeof v === 'number' ? v : Number(String(v).replace('%', '').replace(',', '.').trim());
  if (!Number.isFinite(n) || n < 0) return null;
  if (n > 1.0001 || /%/.test(String(v))) n = n / 100;
  return n > 1 ? null : Math.round(n * 10000) / 10000;
}
export function leerCalidad(buffer, base, temporada) {
  return leerPorPersonaDia(buffer, base, temporada, REQ_CAL, OPC_CAL, (get) => { const c = aFraccion(get('pct')); return c == null ? null : { calidad: c }; });
}

/** Lector común: una fila por persona y día. Devuelve lo que se guardaría, quién no se encontró y qué quedó fuera de la temporada. */
function leerPorPersonaDia(buffer, base, temporada, req, opc, extraer, unir = null) {
  const t = encontrarTabla(leerMatriz(buffer), req, opc);
  if (!t) throw faltan(req);
  if (t.idx.id == null && t.idx.documento == null && t.idx.nombre == null) throw new Error('El archivo no tiene columna de código, documento ni nombre para saber de quién es cada fila.');
  const ind = indiceBase(base);
  const res = new Map(), noEncontrados = new Map(); let fuera = 0, sinDato = 0, leidas = 0;
  for (const f of t.filas) {
    if (!f || f.every(c => c == null || c === '')) continue;
    const get = k => (t.idx[k] != null ? f[t.idx[k]] : null);
    const fecha = fechaISO(get('fecha'));
    if (!fecha) continue;
    leidas++;
    if (fecha < temporada.inicio || fecha > temporada.fin) { fuera++; continue; }
    const dato = extraer(get, t.idx);
    if (!dato) { sinDato++; continue; }
    const p = ind.buscar({ id: get('id'), doc: get('documento'), nombre: get('nombre') });
    if (!p) { const k = limpiarTexto(get('nombre') || get('id') || get('documento'), 80); const x = noEncontrados.get(k) || { nombre: limpiarTexto(get('nombre'), 80) || '', id: soloDigitos(get('id')) || '', doc: soloDigitos(get('documento')) || '', veces: 0 }; x.veces++; noEncontrados.set(k, x); continue; }
    const k = `${fecha}|${p.colaborador_id}`;
    res.set(k, res.has(k) && unir ? unir(res.get(k), dato) : { ...(res.get(k) || {}), ...dato, fecha, colaborador_id: Number(p.colaborador_id), nombre: p.nombre });
  }
  const filas = [...res.values()];
  return { hoja: t.hoja, idx: t.idx, filas, fechas: [...new Set(filas.map(x => x.fecha))].sort(), leidas, fuera, sinDato, noEncontrados: [...noEncontrados.values()].sort((a, b) => b.veces - a.veces) };
}

/* ---------------- Exportar ---------------- */
export function exportarLiquidacion({ temporada, resumen, filas, pagado, nombreArchivo }) {
  const wb = XLSX.utils.book_new();
  const r = n => Math.round((n || 0) * 100) / 100;
  const hoja1 = resumen.map(s => ({ 'Código': s.id, 'Nombre': s.nombre, 'Documento': s.documento, 'Rol': s.rol, 'Estado': s.estado, 'Línea': s.linea ?? '', 'Activo': s.activo ? 'ACTIVO' : 'RETIRO',
    'Días en temporada': s.dias, 'Días que cobra': s.diasCobra, 'Ausencias': s.ausencias, 'Presentismo': r(s.presentismo), 'Calidad': r(s.calidad), 'Rendimiento': r(s.rend), 'Meta global': r(s.metaGlobal),
    'Descuento restricción': r(s.descuento), 'Total ganado': r(s.total), 'Total a pagar': r(s.pagable), 'Motivo no pago': s.motivoNoPago, 'Ya pagado (cortes)': r(pagado?.get(s.id)), 'Pendiente': r(s.pagable - (pagado?.get(s.id) || 0)) }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(hoja1), 'Liquidación');
  const hoja2 = filas.map(f => ({ 'Fecha': f.fecha, 'Código': f.id, 'Nombre': f.nombre, 'Rol': f.rol, 'Estado': f.estado, 'Línea': f.linea ?? '', 'Paquete': f.paquete ?? '', 'Asistencia': f.asistencia,
    'Calidad %': f.calidadPct != null ? Math.round(f.calidadPct * 1000) / 10 : '', 'Rendimiento': f.rendValor ?? '', 'Origen rendimiento': f.rendOrigen, 'Presentismo': r(f.presentismo), '$ Calidad': r(f.calidad),
    '$ Rendimiento': r(f.rend), '$ Meta global': r(f.metaGlobal), 'Descuento': r(f.descuento), 'Total día': r(f.total), 'Revisar': f.revisar.join(' · ') }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(hoja2), 'Detalle diario');
  XLSX.writeFile(wb, nombreArchivo || `Bonificaciones ${temporada.nombre}.xlsx`);
}
export function exportarCorte(corte, temporada) {
  const wb = XLSX.utils.book_new();
  const filas = (corte.detalle || []).map(d => ({ 'Código': d.id, 'Nombre': d.nombre, 'Documento': d.documento || '', 'Rol': d.rol || '', 'Días que cobra': d.dias ?? '', 'Total ganado': d.total, 'Pagado antes': d.previo, 'A pagar en este corte': d.pagado, 'Ajuste (pagado de más)': d.ajuste || 0 }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filas), 'Corte');
  XLSX.writeFile(wb, `Corte ${corte.nombre} - ${temporada.nombre}.xlsx`);
}
/** Plantilla de la base para quien empieza de cero (mismos títulos que BASE INICIAL). */
export function descargarPlantillaBase(personas = []) {
  const wb = XLSX.utils.book_new();
  const filas = (personas.length ? personas : [{}]).map(p => ({ 'ID': p.colaborador_id ?? '', 'NOMBRE': p.nombre ?? '', 'NUMERO DOCUMENTO': p.documento ?? '', 'FECHA INGRESO': p.fecha_ingreso ?? '', 'AREA': p.area ?? '',
    'ANTIGÜEDAD': p.estado ?? 'ANTIGUO', 'ROL': p.rol ?? '', 'LINEA': p.linea != null ? `LINEA ${p.linea}` : '', 'RESTRICCION': p.restriccion ? 'SI' : '', 'ESTADO': p.activo === false ? 'RETIRO' : 'ACTIVO' }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filas), 'BASE INICIAL');
  XLSX.writeFile(wb, 'Base temporada bonificaciones.xlsx');
}
