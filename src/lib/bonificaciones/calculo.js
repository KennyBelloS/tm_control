/**
 * MOTOR DE BONIFICACIONES (sin conexión, sin pantalla: solo cuentas). Reproduce la hoja «BASE RENDIMIENTO-ASISTENCIA» del Excel:
 *   total del día = presentismo + calidad + rendimiento (según su paquete) + meta global − descuento por restricción
 * pero toma de la app lo que ya existe (rendimiento de boncheo, parejas, línea del día, tallos por línea, meta del día) para no digitar dos veces.
 * Todas las entradas son mapas simples; así se prueba con números conocidos (ver scripts/probar-bonificaciones.mjs).
 */
import { esPorcentaje, ASISTENCIAS, normalizarRol } from './parametros.js';

export const clave = (fecha, x) => `${fecha}|${x}`;
const r2 = x => Math.round(x * 100) / 100;

/** Días entre dos fechas ISO (incluidas). */
export function rangoFechas(desde, hasta) {
  const out = [];
  if (!desde || !hasta || desde > hasta) return out;
  const d = new Date(desde + 'T12:00:00Z'), fin = new Date(hasta + 'T12:00:00Z');
  for (let i = 0; d <= fin && i < 400; i++) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  return out;
}

/** $ del escalón alcanzado. Devuelve { valor, fuera } (fuera = pasó el tope: no se paga y se revisa). */
export function escalon(paquete, valor) {
  if (valor == null || !Number.isFinite(valor) || !paquete) return { valor: 0, fuera: false, nivel: -1 };
  if (paquete.tope != null && valor > Number(paquete.tope)) return { valor: 0, fuera: true, nivel: -1 };
  const v = r2(valor);
  let pago = 0, nivel = -1;
  (paquete.escalones || []).forEach(([desde, monto], i) => { if (v >= r2(Number(desde))) { pago = Number(monto); nivel = i; } });
  return { valor: pago, fuera: false, nivel };
}

/** Lo que vale cada concepto ese día para alguien que cobra (útil para mostrar «cuánto gana por cada cosa»). */
export const valorDia = p => ({ presentismo: p.presentismo_total / p.dias, calidad: p.calidad_total / p.dias });

/** Datos de un día ya resueltos (lo escrito a mano manda; si no, lo que trae la app). */
export function datosDelDia(fecha, { dia, diaLinea, app, params, lineas }) {
  const d = dia.get(fecha) || {};
  const sumaClasif = app.clasifDia?.get(fecha);
  // La meta global y su ejecutado se CONFIRMAN en Bonificaciones (pagan a todos): lo de la app solo se sugiere (metaSug/datoSug).
  const metaG = d.meta_global ?? null;
  const datoG = d.dato_global ?? null;
  const metaGlobal = metaG != null && datoG != null ? Math.max(0, datoG - metaG) * params.meta_global_valor / params.meta_global_cada : 0;
  const empMeta = d.empaque_meta ?? (metaG ? metaG / params.empaque_divisor : null);
  const empCajas = d.empaque_cajas ?? null;
  const lin = {};
  for (const n of lineas) {
    const x = diaLinea.get(clave(fecha, n)) || {};
    const meta = x.meta ?? null, datoApp = app.clasif?.get(clave(fecha, n)) ?? null, dato = x.dato ?? datoApp;
    const metaF = x.meta_formadores ?? meta, datoF = x.dato_formadores ?? dato;
    lin[n] = { meta, dato, datoOrigen: x.dato != null ? 'mano' : datoApp != null ? 'clasificacion' : null, pct: meta > 0 && dato != null ? r2(dato / meta) : null,
      metaF: x.meta_formadores ?? null, datoF: x.dato_formadores ?? null, pctF: metaF > 0 && datoF != null ? r2(datoF / metaF) : null };
  }
  return {
    fecha, metaG, datoG, metaSug: app.metaDia?.get(fecha) ?? null, datoSug: sumaClasif ?? null,
    metaGlobal, empMeta, empMetaOrigen: d.empaque_meta != null ? 'mano' : empMeta != null ? 'calculada' : null, empCajas,
    empPct: empMeta > 0 && empCajas != null ? r2(empCajas / empMeta) : null, rendGeneral: d.rend_general ?? null, lineas: lin
  };
}

/**
 * Liquida la temporada hasta «hasta» (incluido).
 * entradas: { params, temporada:{inicio,fin}, hasta, personas:[bon_personas], diaPersona:Map, dia:Map, diaLinea:Map,
 *             app:{ rend:Map(fecha|id→tallos/h), pares:Map(fecha|clasificador→bonchador), lineaApp:Map(fecha|id→n), clasif:Map(fecha|n→tallos), clasifDia:Map(fecha→tallos), metaDia:Map(fecha→meta),
 *                   inactivos:Map(id→{desde}) (personas inactivas en el catálogo de la app), nombres:Map(id→nombre) } }
 * Parejas (hoja PAREJAS DIA): la del día la trae Líneas (asignaciones_clasificador); se puede cambiar en Bonificaciones (bon_dia_persona.pareja del
 * CLASIFICADOR = código de su bonchador; 0 = ese día no tuvo pareja). La pareja gana lo mismo por rendimiento: el clasificador toma el del bonchador.
 * Rol automático (hoja DIARIO): a quien en la base es bonchador o clasificador, el rol de cada día lo da su pareja; los demás roles se cambian a mano.
 */
export const ROLES_PAREJA = new Set(['BONCHADOR', 'CLASIFICADOR']);
/** Parejas efectivas: Map(fecha|clasificador → { b: bonchador|null, origen: 'app'|'mano' }) y su inverso Map(fecha|bonchador → [clasificadores]). */
export function parejasEfectivas(pares = new Map(), diaPersona = new Map()) {
  const ef = new Map(), inv = new Map();
  for (const [k, b] of pares) ef.set(k, { b: Number(b), origen: 'app' });
  for (const [k, dp] of diaPersona) if (dp && dp.pareja != null) ef.set(k, { b: Number(dp.pareja) > 0 ? Number(dp.pareja) : null, origen: 'mano' });
  for (const [k, x] of ef) { if (!x.b) continue; const [f, c] = k.split('|'); const kb = clave(f, x.b); if (!inv.has(kb)) inv.set(kb, []); inv.get(kb).push(Number(c)); }
  return { ef, inv };
}
export function liquidar({ params, temporada, hasta, personas, diaPersona = new Map(), dia = new Map(), diaLinea = new Map(), app = {} }) {
  const fin = !hasta || hasta > temporada.fin ? temporada.fin : hasta;
  const fechas = rangoFechas(temporada.inicio, fin);
  const vd = valorDia(params);
  const lineasSet = new Set();
  for (const p of personas) if (p.linea != null) lineasSet.add(Number(p.linea));
  for (const k of diaLinea.keys()) lineasSet.add(Number(k.split('|')[1]));
  for (const k of (app.clasif || new Map()).keys()) lineasSet.add(Number(k.split('|')[1]));
  for (const v of (app.lineaApp || new Map()).values()) if (v != null) lineasSet.add(Number(v));
  for (const v of diaPersona.values()) if (v.linea != null) lineasSet.add(Number(v.linea));
  const lineas = [...lineasSet].filter(n => Number.isFinite(n)).sort((a, b) => a - b);
  const dias = new Map(fechas.map(f => [f, datosDelDia(f, { dia, diaLinea, app, params, lineas })]));
  const rend = app.rend || new Map(), pares = app.pares || new Map(), lineaApp = app.lineaApp || new Map(), inactivos = app.inactivos || new Map();
  const { ef: parejas, inv: parejasInv } = parejasEfectivas(pares, diaPersona);
  const nombreDe = new Map(app.nombres || []); for (const p of personas) nombreDe.set(Number(p.colaborador_id), p.nombre);

  const filas = [], resumen = [];
  for (const p of personas) {
    const id = Number(p.colaborador_id);
    const desde = p.fecha_ingreso && p.fecha_ingreso > temporada.inicio ? p.fecha_ingreso : temporada.inicio;
    let retiro = p.fecha_retiro || null, retiroOrigen = retiro ? 'base' : null;
    const ina = inactivos.get(id);                                     // inactiva en Personas de la app (hoja ACTIVO4 del Excel): se retira sola
    if (!retiro && ina?.desde && ina.desde > desde && ina.desde <= temporada.fin) { retiro = ina.desde; retiroOrigen = 'personas'; }
    const filasP = [];
    for (const f of fechas) {
      if (f < desde) continue;
      if (retiro && f >= retiro) break;
      const dp = diaPersona.get(clave(f, id)) || {};
      if (dp.asistencia === 'RETIRO') { retiro = f; retiroOrigen = 'novedad'; break; }
      const D = dias.get(f);
      const rolBase = normalizarRol(p.rol), par = parejas.get(clave(f, id)), comoBonch = parejasInv.get(clave(f, id)) || [];
      let rol = rolBase, rolOrigen = 'base';
      if (dp.rol) { rol = normalizarRol(dp.rol); rolOrigen = 'mano'; }
      else if (ROLES_PAREJA.has(rolBase) && par?.b) { rol = 'CLASIFICADOR'; rolOrigen = 'pareja'; }
      else if (ROLES_PAREJA.has(rolBase) && comoBonch.length) { rol = 'BONCHADOR'; rolOrigen = 'pareja'; }
      const estado = p.estado === 'NUEVO' ? 'nuevo' : 'antiguo';
      const idPaq = params.roles?.[rol]?.[estado] ?? null;
      const paq = idPaq ? params.paquetes?.[idPaq] : null;
      const linea = dp.linea ?? lineaApp.get(clave(f, id)) ?? (p.linea ?? null);
      const propio = rend.get(clave(f, id));
      const fila = { fecha: f, id, nombre: p.nombre, rol, rolOrigen, estado: p.estado, linea: linea != null ? Number(linea) : null, lineaOrigen: dp.linea != null ? 'mano' : lineaApp.get(clave(f, id)) != null ? 'líneas' : p.linea != null ? 'base' : null,
        pareja: rol === 'CLASIFICADOR' ? (par?.b ?? null) : null, parejaOrigen: rol === 'CLASIFICADOR' && par ? par.origen : null, clasificadores: rol === 'BONCHADOR' ? comoBonch : [],
        parejaNombre: rol === 'CLASIFICADOR' && par?.b ? (nombreDe.get(par.b) || `Código ${par.b}`) : null, paquete: idPaq, fuente: paq?.fuente || null,
        asistencia: 'A', marcacion: !!dp.marcacion, horas: dp.horas ?? null, cobra: false, motivo: '', presentismo: 0, calidadPct: null, calidad: 0,
        rendValor: null, rendOrigen: '', rend: 0, nivel: -1, metaGlobal: 0, descuento: 0, total: 0, revisar: [] , nota: dp.nota || '' };
      // 1) Asistencia: una novedad (ausencia, incapacidad…) quita el día; si no hay novedad, se pide la prueba de que vino.
      if (dp.asistencia && dp.asistencia !== 'PRESENTE') { fila.asistencia = dp.asistencia; fila.motivo = ASISTENCIAS[dp.asistencia] || dp.asistencia; }
      else {
        const prueba = dp.asistencia === 'PRESENTE' || dp.marcacion === true || (params.evidencia_rendimiento && propio != null) || !params.exigir_marcacion;
        if (prueba) fila.cobra = true; else { fila.asistencia = 'SIN MARCACIÓN'; fila.motivo = 'No aparece en la marcación de horas'; }
      }
      // 2) Rendimiento según el paquete (se calcula aunque no cobre, para mostrarlo)
      if (!paq) fila.revisar.push(rol ? `El rol «${rol}» no tiene paquete` : 'Sin rol');
      else if (paq.fuente === 'individual') {
        if (dp.rend != null) { fila.rendValor = Math.round(Number(dp.rend)); fila.rendOrigen = 'mano'; }
        else if (rol === 'CLASIFICADOR') {
          const b = par?.b ?? null;
          if (b != null && rend.get(clave(f, b)) != null) { fila.rendValor = rend.get(clave(f, b)); fila.rendOrigen = `pareja ${b}`; }
          else if (propio != null) { fila.rendValor = propio; fila.rendOrigen = 'propio'; }
          else { fila.rendOrigen = b != null ? `pareja ${b} sin rendimiento` : 'sin pareja'; if (fila.cobra) fila.revisar.push(b != null ? 'Su pareja no tiene rendimiento ese día' : 'Clasificador sin pareja ese día'); }
        } else if (propio != null) { fila.rendValor = propio; fila.rendOrigen = 'boncheo'; }
        else { fila.rendOrigen = 'sin rendimiento'; if (fila.cobra && rol === 'BONCHADOR') fila.revisar.push('Bonchador sin rendimiento ese día'); }
      } else if (paq.fuente === 'linea' || paq.fuente === 'formadores') {
        if (fila.linea == null) { fila.rendOrigen = 'sin línea'; if (fila.cobra) fila.revisar.push('No tiene línea asignada'); }
        else { const L = D.lineas[fila.linea]; fila.rendValor = (paq.fuente === 'formadores' ? L?.pctF : L?.pct) ?? null; fila.rendOrigen = `línea ${fila.linea}`; if (fila.rendValor == null && fila.cobra) fila.revisar.push(`Falta meta o ejecutado de la línea ${fila.linea}`); }
      } else if (paq.fuente === 'empaque') { fila.rendValor = D.empPct; fila.rendOrigen = 'empaque'; if (D.empPct == null && fila.cobra) fila.revisar.push('Faltan las cajas o la meta de empaque'); }
      else if (paq.fuente === 'general') { fila.rendValor = D.rendGeneral; fila.rendOrigen = 'general'; if (D.rendGeneral == null && fila.cobra) fila.revisar.push('Falta el rendimiento general del día'); }
      const esc = escalon(paq, fila.rendValor);
      if (esc.fuera) fila.revisar.push(`Valor fuera de rango (${fila.rendValor}${esPorcentaje(paq?.fuente) ? ' = ' + Math.round(fila.rendValor * 100) + ' %' : ''})`);
      fila.nivel = esc.nivel; fila.rendPago = esc.valor;           // lo que paga su escalón (lo cobra solo si vino)
      fila.calidadPct = dp.calidad != null ? Number(dp.calidad) : params.calidad_sin_dato;
      if (fila.cobra) {
        fila.presentismo = vd.presentismo;
        fila.calidad = fila.calidadPct >= params.calidad_minima - 1e-9 ? vd.calidad : 0;
        fila.rend = esc.valor;
        fila.metaGlobal = D.metaGlobal;
        if (p.restriccion && params.restriccion_descuento > 0) fila.descuento = (fila.presentismo + fila.calidad + fila.rend) * params.restriccion_descuento;
        fila.total = fila.presentismo + fila.calidad + fila.rend + fila.metaGlobal - fila.descuento;
      }
      filasP.push(fila);
    }
    const s = { id, nombre: p.nombre, documento: p.documento || '', rol: normalizarRol(p.rol), estado: p.estado, linea: p.linea ?? null, area: p.area || '', activo: p.activo !== false && !retiro,
      restriccion: !!p.restriccion, dias: filasP.length, diasCobra: 0, ausencias: 0, novedades: 0, presentismo: 0, calidad: 0, rend: 0, metaGlobal: 0, descuento: 0, total: 0,
      pagable: 0, motivoNoPago: '', revisar: 0, retiro, retiroOrigen, desde, inactivoApp: !!ina, porTipo: {}, horasExtras: 0, diasExtras: 0, calidadSuma: 0, calidadDias: 0, bajoCalidad: 0 };
    if (ina && !retiro) s.activo = false;
    for (const x of filasP) {
      const tipo = x.cobra ? 'A1' : x.asistencia; s.porTipo[tipo] = (s.porTipo[tipo] || 0) + 1;
      if (x.horas > 0) { s.horasExtras += Number(x.horas); s.diasExtras++; }
      if (x.cobra) { s.calidadSuma += x.calidadPct; s.calidadDias++; if (x.calidadPct < params.calidad_minima - 1e-9) s.bajoCalidad++; }
      if (x.cobra) s.diasCobra++;
      if (x.asistencia === 'AUS' || x.asistencia === 'NO') s.ausencias++;
      if (!x.cobra) s.novedades++;
      s.presentismo += x.presentismo; s.calidad += x.calidad; s.rend += x.rend; s.metaGlobal += x.metaGlobal; s.descuento += x.descuento; s.total += x.total;
      if (x.revisar.length) s.revisar++;
    }
    s.calidadProm = s.calidadDias ? s.calidadSuma / s.calidadDias : null;
    s.pagable = s.total;
    if (params.tope_ausencias != null && s.ausencias > params.tope_ausencias) { s.pagable = 0; s.motivoNoPago = `Más de ${params.tope_ausencias} ausencias (${s.ausencias})`; }
    else if (!s.activo && !params.pagar_retirados) { s.pagable = 0; s.motivoNoPago = 'Retirado'; }
    resumen.push(s); filas.push(...filasP);
  }
  // Resumen por día
  const porFecha = new Map(fechas.map(f => [f, []])); for (const x of filas) porFecha.get(x.fecha)?.push(x);
  const porDia = fechas.map(f => {
    const fs = porFecha.get(f) || [], D = dias.get(f), porTipo = {};
    for (const x of fs) { const k = x.cobra ? 'A1' : x.asistencia; porTipo[k] = (porTipo[k] || 0) + 1; }
    const llegan = resumen.filter(s => s.desde === f && f > temporada.inicio), seVan = resumen.filter(s => s.retiro === f);
    return { ...D, personas: fs.length, cobran: fs.filter(x => x.cobra).length, total: fs.reduce((a, x) => a + x.total, 0),
      marcaciones: fs.filter(x => x.marcacion).length, conCalidad: fs.filter(x => diaPersona.get(clave(f, x.id))?.calidad != null).length, revisar: fs.filter(x => x.revisar.length).length,
      porTipo, ausencias: fs.filter(x => !x.cobra && x.asistencia !== 'SIN MARCACIÓN').length, sinMarcacion: porTipo['SIN MARCACIÓN'] || 0,
      horasExtras: fs.reduce((a, x) => a + (Number(x.horas) || 0), 0), conExtras: fs.filter(x => x.horas > 0).length,
      bajoCalidad: fs.filter(x => x.cobra && x.calidadPct < params.calidad_minima - 1e-9).length,
      activos: fs.length, llegan: llegan.map(s => s.id), seVan: seVan.map(s => s.id),
      parejas: fs.filter(x => x.rol === 'CLASIFICADOR' && x.pareja).length, promBonchadores: (() => { const v = fs.filter(x => x.rol === 'BONCHADOR' && x.rendValor != null && x.fuente === 'individual').map(x => x.rendValor); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; })() };
  });
  const totales = resumen.reduce((a, s) => ({ total: a.total + s.total, pagable: a.pagable + s.pagable, presentismo: a.presentismo + s.presentismo, calidad: a.calidad + s.calidad, rend: a.rend + s.rend, metaGlobal: a.metaGlobal + s.metaGlobal, descuento: a.descuento + s.descuento }),
    { total: 0, pagable: 0, presentismo: 0, calidad: 0, rend: 0, metaGlobal: 0, descuento: 0 });
  return { fechas, lineas, filas, resumen, porDia, totales, parejas, nombreDe };
}

/** Lo pagado en cortes anteriores por persona: Map(id → $). */
export function pagadoPorPersona(cortes = []) {
  const m = new Map();
  for (const c of cortes) for (const d of c.detalle || []) m.set(Number(d.id), (m.get(Number(d.id)) || 0) + Number(d.pagado ?? d.total ?? 0));
  return m;
}

/** Arma el detalle de un corte nuevo: lo pagable hasta hoy menos lo ya pagado (nunca negativo: un saldo a favor queda anotado como «ajuste»). */
export function armarCorte(resumen, cortes = []) {
  const ya = pagadoPorPersona(cortes);
  const detalle = resumen.map(s => {
    const previo = ya.get(s.id) || 0, saldo = Math.round((s.pagable - previo) * 100) / 100;
    return { id: s.id, nombre: s.nombre, documento: s.documento, rol: s.rol, total: Math.round(s.pagable * 100) / 100, previo: Math.round(previo * 100) / 100, pagado: Math.max(0, saldo), ajuste: saldo < 0 ? saldo : 0, dias: s.diasCobra };
  }).filter(d => d.pagado > 0 || d.ajuste < 0);
  return { detalle, total: detalle.reduce((a, d) => a + d.pagado, 0), personas: detalle.filter(d => d.pagado > 0).length };
}
