/**
 * Una persona se identifica por su Emp.Cod (= "Colaborador Id" del reporte de boncheo).
 * La MESA es solo un dato más: es el "código" que se ve en pantalla.
 * Versiones anteriores guardaron por error a algunas personas con la mesa como id;
 * esas filas se reconocen porque su Emp.Cod (codigo_empleado) no coincide con su id.
 */
export const esFilaMesaLegada = p =>
  !!p?.codigo_empleado && /^\d+$/.test(String(p.codigo_empleado)) && Number(p.codigo_empleado) !== Number(p.id);

/**
 * ¿El texto buscado coincide con alguno de los códigos (mesas)? Un código puede venir solo ("4")
 * o varios juntos ("4, 6"). Con un dígito debe ser exacto (el "4" no trae el 14 ni el 40);
 * desde dos dígitos basta con que el código empiece así (el "12" trae el 12 y el 120).
 */
export function coincideCodigo(codigos, texto) {
  const q = String(texto || '').trim();
  if (!/^\d+$/.test(q)) return false;
  const lista = String(codigos ?? '').split(/[^0-9]+/).filter(Boolean);
  return lista.some(c => (q.length === 1 ? c === q : c.startsWith(q)));
}

const minSinTildes = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/**
 * Búsqueda de personas: cada palabra escrita debe aparecer en el nombre, EN CUALQUIER ORDEN y sin importar tildes
 * («lorena bus» encuentra «BUSTOS SALINAS LORENA ROCIO»), o ser el código de mesa. Un número solo también busca por mesa.
 */
function coincideTexto(nombre, codigos, texto) {
  const q = minSinTildes(texto).trim();
  if (!q) return true;
  const n = minSinTildes(nombre);
  if (n.includes(q) || coincideCodigo(codigos, q)) return true;
  const palabras = q.split(/\s+/).filter(Boolean);
  return palabras.length > 0 && palabras.every(w => n.includes(w) || coincideCodigo(codigos, w.replace(/^m(?:esa)?(\d+)$/, '$1')));
}
/** true si TODAS las palabras de q están en el texto, en cualquier orden y sin importar tildes. */
export function contienePalabras(texto, q) {
  const n = minSinTildes(texto), ps = minSinTildes(q).trim().split(/\s+/).filter(Boolean);
  return !ps.length || ps.every(w => n.includes(w));
}
/** Busca por NOMBRE (palabras en cualquier orden) o por CÓDIGO (mesa). El id interno (Emp.Cod) se busca aparte. */
export function coincidePersona(p, texto) {
  return coincideTexto(p.nombre, p.mesa, texto);
}

/** Igual que coincidePersona, para filas de rendimientos (nombre + códigos/mesa de la fila). */
export function coincideFila(nombre, codigos, texto) {
  return coincideTexto(nombre, codigos, texto);
}

/**
 * Una persona puede traer varios códigos ("4, 6"). Se muestra el MÁS CORTO (y si empatan, el primero):
 * es el que se usa en el piso y el más fácil de buscar.
 */
export function codigoMasCorto(codigos) {
  const lista = String(codigos ?? '').split(/[^0-9A-Za-z]+/).filter(Boolean);
  if (!lista.length) return null;
  return lista.reduce((mejor, c) => (c.length < mejor.length ? c : mejor));
}

/**
 * PERSONAS SIN CÓDIGO (indirectas, clasificadoras…): no traen Emp.Cod, así que no tienen boncheo propio, pero se necesitan en el catálogo
 * para asignarles bonchadores o ponerlas en una línea. Como el catálogo exige un número de identificación, se les da uno FIJO calculado a
 * partir del nombre (siempre el mismo al volver a subir el archivo), en un rango alto que nunca se cruza con un Emp.Cod real.
 */
export const ID_SIN_CODIGO_BASE = 900000000;
const sinTildes = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export function idSinCodigo(nombre) {
  let h = 2166136261;                                            // FNV-1a de 32 bits sobre el nombre normalizado
  for (const c of sinTildes(nombre)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return ID_SIN_CODIGO_BASE + (h % 99999999);
}
export const esSinCodigo = p => Number(p?.id) >= ID_SIN_CODIGO_BASE && !p?.codigo_empleado;

/* ---------- Inactivas: se deducen del listado de activas que se sube; se guardan 7 meses ---------- */
export const MESES_RETENCION_INACTIVAS = 7;
const hoyLocalISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** Suma meses a una fecha ISO (si el día no existe en el mes destino, queda el último día de ese mes). */
export function sumarMeses(iso, n) {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1)); const ultimo = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, ultimo)); return t.toISOString().slice(0, 10);
}
const fichaNombre = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
/** Parecido entre dos nombres (0 a 1), sin importar el orden de las palabras ni las tildes. */
export function parecidoNombres(a, b) {
  const A = new Set(fichaNombre(a)), B = new Set(fichaNombre(b)); if (!A.size || !B.size) return 0;
  let c = 0; for (const x of A) if (B.has(x)) c++;
  return c / (A.size + B.size - c);
}
/**
 * Compara el listado de ACTIVAS recién subido con el catálogo.
 *  - inactivar: activas del catálogo que NO aparecen en el listado.
 *  - reactivar: inactivas del catálogo que SÍ aparecen.
 *  - nuevas: aparecen en el listado y no existen.
 *  - otroNombre: mismo código pero un nombre muy distinto (puede ser otra persona con el código reasignado).
 * omitirSinCodigo: el PDF no trae a las personas sin código; no se inactivan por no verlas.
 */
export function planInactivacion(lista, actuales, { omitirSinCodigo = false } = {}) {
  const enLista = new Map(lista.map(p => [p.id, p])), cat = new Map(actuales.map(p => [p.id, p]));
  const inactivar = actuales.filter(p => p.activo && !enLista.has(p.id) && !(omitirSinCodigo && esSinCodigo(p)));
  const reactivar = actuales.filter(p => !p.activo && enLista.has(p.id));
  const nuevas = lista.filter(p => !cat.has(p.id));
  const otroNombre = lista.filter(p => cat.has(p.id) && p.nombre && parecidoNombres(p.nombre, cat.get(p.id).nombre) < 0.34).map(p => ({ id: p.id, antes: cat.get(p.id).nombre, ahora: p.nombre }));
  const activasAntes = actuales.filter(p => p.activo).length;
  return { inactivar, reactivar, nuevas, otroNombre, activasAntes, proporcion: activasAntes ? inactivar.length / activasAntes : 0 };
}
/**
 * Estado de una persona INACTIVA frente al plazo de 7 meses.
 * tipo: 'conservar' (alguien canceló la eliminación) · 'vencida' (pasó el plazo: se pide confirmar) · 'plazo' (faltan días) · 'sin-fecha' (aún no se sabe desde cuándo)
 */
export function estadoRetencion(p, hoy = hoyLocalISO()) {
  if (p.activo) return null;
  if (p.no_eliminar) return { tipo: 'conservar' };
  if (!p.inactivo_desde) return { tipo: 'sin-fecha' };
  const limite = sumarMeses(p.inactivo_desde, MESES_RETENCION_INACTIVAS);
  const dias = Math.round((new Date(`${limite}T12:00:00Z`) - new Date(`${hoy}T12:00:00Z`)) / 86400000);
  return dias <= 0 ? { tipo: 'vencida', limite, dias } : { tipo: 'plazo', limite, dias };
}

/* ---------- Nómina («ACTIVOS TM»): quién figura RETIRADO ---------- */
/**
 * Una misma persona puede tener VARIAS filas en la nómina (un contrato anterior RETIRADO y el actual ACTIVO, con el mismo ID).
 * Antes se quedaba con la última fila que apareciera, y si la vieja estaba más abajo la persona salía RETIRADA aunque estuviera activa.
 * Ahora: si CUALQUIER fila de ese ID está ACTIVO, la persona está ACTIVA (y se toma el área de esa fila); si no, TRASLADO; si no, la última.
 * → [{ id, nombre, estado, puesto, area, filas }]
 */
export function consolidarNomina(filas) {
  const porId = new Map();
  for (const f of filas) { const l = porId.get(f.id); if (l) l.push(f); else porId.set(f.id, [f]); }
  const out = [];
  for (const [id, l] of porId) {
    const elegida = l.find(f => f.estado === 'ACTIVO') || l.find(f => f.estado === 'TRASLADO') || l[l.length - 1];
    out.push({ ...elegida, id, filas: l.length });
  }
  return out;
}
/** De la nómina solo cuentan las personas de estas áreas (columna AREA). Las demás (administración, cultivo, MIPE…) no se tocan. */
export const AREAS_NOMINA = ['MANUFACTURA', 'EMPAQUE', 'FORMACION'];   // v1.53.2: también FORMACIÓN (personas nuevas en sus días de formación)
export const esAreaNomina = area => AREAS_NOMINA.includes(String(area || '').toUpperCase().trim());
const ESTADO_RETIRADO = /^(RETIRAD|INACTIV|TERMINAD|LIQUIDAD)/;
export const nominaRetirado = estado => ESTADO_RETIRADO.test(String(estado || ''));
export const clavePorNombre = n => fichaNombre(n).sort().join(' ');
/**
 * Cruza el catálogo con la nómina por Emp.Cod (= ID de nómina) y revisa que de verdad sean las mismas personas (el nombre debe parecerse).
 * Si los códigos no coinciden con los de la nómina (menos de la mitad de los nombres se parecen), NO se usa nada de ella.
 * Las personas sin código se buscan por nombre exacto (sin importar el orden de las palabras).
 */
export function cruzarNomina(filasCrudas, actuales) {
  const filas = consolidarNomina(filasCrudas);                                // una fila por persona: si alguna de sus filas dice ACTIVO, está activa
  const porId = new Map(filas.map(f => [f.id, f])), porNombre = new Map();
  for (const f of filas) { const k = clavePorNombre(f.nombre); if (!porNombre.has(k)) porNombre.set(k, f); }
  const encontradas = [];                                                     // { p, fila, porNombre }
  for (const p of actuales) {
    if (esSinCodigo(p)) { const f = porNombre.get(clavePorNombre(p.nombre)); if (f) encontradas.push({ p, fila: f, porNombre: true }); continue; }
    const f = porId.get(p.id); if (f) encontradas.push({ p, fila: f, porNombre: false });
  }
  const porCodigo = encontradas.filter(e => !e.porNombre);
  const iguales = porCodigo.filter(e => parecidoNombres(e.p.nombre, e.fila.nombre) >= 0.5).length;
  const coincidencia = porCodigo.length ? iguales / porCodigo.length : 0;
  const usable = porCodigo.length >= 5 && coincidencia >= 0.5;
  const buenas = encontradas.filter(e => e.porNombre || parecidoNombres(e.p.nombre, e.fila.nombre) >= 0.5);
  const estadoDe = new Map(buenas.map(e => [e.p.id, e.fila.estado]));
  const areaDe = new Map(buenas.map(e => [e.p.id, e.fila.area]));
  // Solo manufactura y empaque: a nadie de otra área lo inactiva ni lo reactiva la nómina.
  const retirar = usable ? buenas.filter(e => e.p.activo && nominaRetirado(e.fila.estado) && esAreaNomina(e.fila.area)) : [];
  const reactivar = usable ? buenas.filter(e => !e.p.activo && e.fila.estado === 'ACTIVO' && esAreaNomina(e.fila.area)).map(e => e.p) : [];
  const fueraDeArea = buenas.filter(e => !esAreaNomina(e.fila.area)).length;
  const enCatalogo = new Set(buenas.map(e => e.fila.id));
  const conArea = filas.some(f => f.area);                                    // el «ACTIVOS TM» corto (solo ID y NOMBRE) no trae área
  const areaValida = f => (conArea ? esAreaNomina(f.area) : true);
  const activasArea = filas.filter(f => f.estado === 'ACTIVO' && areaValida(f));
  // v1.47: las ACTIVAS que no están en el catálogo se AGREGAN (antes solo se avisaba): así cualquiera de la base subida se puede asignar
  // (p. ej. como clasificadora). No se agrega a quien ya existe con otro código pero el mismo nombre. Con menos de 5 coincidencias por código
  // no se puede verificar el cruce, pero los ID de la nómina son los Emp.Cod; si hay 5 o más y menos de la mitad coinciden, no se agrega nadie.
  const nombresCatalogo = new Set(actuales.map(p => clavePorNombre(p.nombre)));
  const idsCatalogo = new Set(actuales.map(p => Number(p.id)));
  const confiable = porCodigo.length < 5 || coincidencia >= 0.5;
  const faltanEnCatalogo = activasArea.filter(f => !enCatalogo.has(f.id) && !idsCatalogo.has(f.id) && !nombresCatalogo.has(clavePorNombre(f.nombre))).map(f => ({ id: f.id, nombre: f.nombre, area: f.area }));
  // v1.57.0: de OTRAS áreas (cultivo, administración, MIPE…) no se agrega a nadie, ni activa ni inactiva: no ocupan espacio en la base.
  const otrasAreas = [];
  const repetidas = filasCrudas.length - filas.length;
  // v1.53.3: nadie ACTIVO en nómina se queda «perdido» sin avisar.
  // · Está en la app pero INACTIVO → se lista para activarlo (lo decide la persona que sube, nunca solo).
  const inactivasEnApp = encontradas.filter(e => !e.p.activo && e.fila.estado === 'ACTIVO' && areaValida(e.fila) && (e.porNombre || parecidoNombres(e.p.nombre, e.fila.nombre) >= 0.5))
    .map(e => ({ id: e.p.id, nombre: e.p.nombre, nombreNomina: e.fila.nombre, area: e.fila.area }));
  // · Su ID ya está en la app pero con OTRO nombre (por eso no se encuentra buscando su nombre) → se propone poner el de la nómina.
  const otroNombreNomina = porCodigo.filter(e => e.fila.estado === 'ACTIVO' && areaValida(e.fila) && parecidoNombres(e.p.nombre, e.fila.nombre) < 0.5)
    .map(e => ({ id: e.p.id, antes: e.p.nombre, nombre: e.fila.nombre, activo: e.p.activo, area: e.fila.area }));
  // v1.53.4: el HISTÓRICO de la nómina (RETIRADO / TRASLADO) que no está en la app: se puede agregar como INACTIVA para que todo el libro se vea.
  const retiradasFaltan = filas.filter(f => f.estado !== 'ACTIVO' && areaValida(f) && !idsCatalogo.has(f.id) && !nombresCatalogo.has(clavePorNombre(f.nombre))).map(f => ({ id: f.id, nombre: f.nombre, area: f.area, estado: f.estado, activo: false }));
  return { retiradasFaltan, inactivasEnApp, otroNombreNomina, usable, confiable, evaluadas: porCodigo.length, iguales, coincidencia, retirar, reactivar, estadoDe, areaDe, fueraDeArea, activasArea: activasArea.length, faltanEnCatalogo, otrasAreas, conArea, repetidas, porNombreHalladas: encontradas.filter(e => e.porNombre).length };
}
/**
 * Plan completo con una o dos fuentes: el listado de ACTIVAS de Boncheo (quien no aparece se inactiva) y la nómina (quien figura RETIRADO se inactiva).
 * Si alguien está en el listado de Boncheo pero RETIRADO en nómina, manda la nómina: no se reactiva y, si estaba activo, se inactiva.
 * razon: 'listado' | 'retirado' | 'ambos'. nota: lo que conviene saber al revisar (p. ej. «sigue ACTIVO en nómina»).
 */
export function planCompleto({ listas = [], nomina = null, actuales, omitirSinCodigo = false }) {
  const union = new Map(); for (const l of listas) for (const p of l) union.set(p.id, p);
  const base = listas.length ? planInactivacion([...union.values()], actuales, { omitirSinCodigo }) : { inactivar: [], reactivar: [], nuevas: [], otroNombre: [], activasAntes: actuales.filter(p => p.activo).length };
  // v1.48: el listado de Boncheo (solo trae a quien tiene código de bonchador) NO inactiva a nadie por no aparecer, y NINGUNA carga reactiva a nadie:
  // una persona inactiva solo vuelve a estar activa a mano (botón de la fila). El listado sirve para agregar personas y para asociar el código a quien no lo tenía.
  base.inactivar = []; base.reactivar = [];
  const cruce = nomina ? cruzarNomina(nomina.filas, actuales) : null;
  const retiradasIds = new Set((cruce?.retirar || []).map(e => e.p.id));
  // Quien figura ACTIVO en nómina (manufactura/empaque) NO se inactiva solo por no venir en el listado de Boncheo: clasificadoras, indirectas…
  const activaEnNomina = p => cruce?.usable && cruce.estadoDe.get(p.id) === 'ACTIVO' && esAreaNomina(cruce.areaDe.get(p.id));
  const mantenidas = base.inactivar.filter(activaEnNomina);
  base.inactivar = base.inactivar.filter(p => !activaEnNomina(p));
  const inact = new Map(base.inactivar.map(p => {
    const est = cruce?.estadoDe.get(p.id);
    return [p.id, { ...p, razon: retiradasIds.has(p.id) ? 'ambos' : 'listado', nota: est && !nominaRetirado(est) ? `sigue ${est} en nómina` : '' }];
  }));
  for (const e of cruce?.retirar || []) if (!inact.has(e.p.id)) inact.set(e.p.id, { ...e.p, razon: 'retirado', nota: union.has(e.p.id) ? 'aparece en el listado de Boncheo pero figura RETIRADO en nómina' : '' });
  const reactivarMap = new Map(base.reactivar.filter(p => !(cruce && nominaRetirado(cruce.estadoDe.get(p.id)))).map(p => [p.id, { ...p, razon: 'listado' }]));
  for (const p of cruce?.reactivar || []) if (!reactivarMap.has(p.id) && !inact.has(p.id)) reactivarMap.set(p.id, { ...p, razon: 'nomina' });
  const reactivar = [];                                                       // nunca se reactiva solo (ver arriba)
  const inactivar = [...inact.values()];
  return { inactivar, reactivar, nuevas: base.nuevas, otroNombre: base.otroNombre, activasAntes: base.activasAntes, proporcion: base.activasAntes ? inactivar.length / base.activasAntes : 0, mantenidas,
    agregar: cruce?.confiable ? cruce.faltanEnCatalogo : [], inactivasEnApp: cruce?.inactivasEnApp || [], agregarRetiradas: cruce?.confiable ? cruce.retiradasFaltan : [], otroNombreNomina: cruce?.confiable ? cruce.otroNombreNomina : [], agregarOtras: cruce?.confiable ? cruce.otrasAreas : [],
    nomina: cruce && { usable: cruce.usable, confiable: cruce.confiable, tipo: nomina.tipo || 'nomina', hoja: nomina.hoja, conArea: cruce.conArea, evaluadas: cruce.evaluadas, iguales: cruce.iguales, coincidencia: cruce.coincidencia, retiradas: cruce.retirar.length, porNombre: cruce.porNombreHalladas, total: nomina.total, estados: nomina.estados, activosNomina: nomina.estados?.ACTIVO ?? null,
      activasArea: cruce.activasArea, fueraDeArea: cruce.fueraDeArea, faltanEnCatalogo: cruce.faltanEnCatalogo, repetidas: cruce.repetidas, estadoDe: cruce.estadoDe, areaDe: cruce.areaDe } };
}

/* ---------- La misma persona dos veces: una «sin código» y otra con su Emp.Cod ---------- */
/**
 * Parejas a unir: persona SIN código (id fijo calculado del nombre) y persona CON código cuyo nombre es el mismo (sin importar el orden de las
 * palabras, tildes ni «{}»). Solo cuando hay UNA sola persona con código con ese nombre; si hay dos o más, no se adivina (va en «dudosas»).
 * → { unir: [{ origen, destino }], dudosas: [{ origen, candidatos }] }
 */
export function repetidasSinCodigo(actuales = []) {
  const clave = n => clavePorNombre(String(n || '').replace(/\{\}/g, ' '));
  const conCodigo = new Map();
  for (const p of actuales) { if (esSinCodigo(p) || Number(p.id) >= ID_SIN_CODIGO_BASE) continue; const k = clave(p.nombre); if (!k) continue; if (!conCodigo.has(k)) conCodigo.set(k, []); conCodigo.get(k).push(p); }
  const unir = [], dudosas = [];
  for (const p of actuales) {
    if (!esSinCodigo(p)) continue;
    const c = conCodigo.get(clave(p.nombre)) || [];
    if (c.length === 1) unir.push({ origen: p, destino: c[0] }); else if (c.length > 1) dudosas.push({ origen: p, candidatos: c });
  }
  return { unir, dudosas };
}

/* ---------- v1.53.4: cuadre del libro de nómina contra Personas (lo hace la app, sin consultas a mano) ---------- */
/**
 * Toma TODAS las personas del libro (una por ID: si alguna fila dice ACTIVO, está activa) y mira cómo está cada una en la app.
 * → { archivo, fecha, activasExcel, activasBien, faltanActivas[], inactivasEnApp[], historicoExcel, historicoEnApp, faltanHistorico[], activasRetiradas[] }
 */
export function cuadrarConNomina(filasCrudas, personasApp, archivo = '') {
  const todas = consolidarNomina(filasCrudas);
  const conArea = todas.some(f => f.area);
  // v1.57.0: el cuadre solo mira manufactura, empaque (y formación, que son las nuevas de manufactura). Las de otras áreas que ya están en la app
  // se listan aparte para poder eliminarlas de la base (con clave; solo las que no tienen ningún registro).
  const filas = conArea ? todas.filter(f => esAreaNomina(f.area)) : todas;
  const otraArea = new Map(conArea ? todas.filter(f => !esAreaNomina(f.area)).map(f => [Number(f.id), f]) : []);
  const otrasAreasEnApp = personasApp.filter(p => !esSinCodigo(p)).map(p => ({ p, f: otraArea.get(Number(p.id)) }))
    .filter(x => x.f && parecidoNombres(x.p.nombre, x.f.nombre) >= 0.5).map(x => ({ id: x.p.id, nombre: x.p.nombre, area: x.f.area, estado: x.p.activo === false ? 'inactiva' : 'activa' }));
  const porId = new Map(personasApp.map(p => [Number(p.id), p]));
  const porNombre = new Map(personasApp.map(p => [clavePorNombre(p.nombre), p]));
  const enApp = f => porId.get(Number(f.id)) || porNombre.get(clavePorNombre(f.nombre)) || null;
  const activas = filas.filter(f => f.estado === 'ACTIVO');
  const historico = filas.filter(f => f.estado !== 'ACTIVO');
  const faltanActivas = [], inactivasEnApp = [];
  let activasBien = 0;
  for (const f of activas) {
    const p = enApp(f);
    if (!p) faltanActivas.push({ id: f.id, nombre: f.nombre, area: f.area });
    else if (p.activo === false) inactivasEnApp.push({ id: p.id, nombre: p.nombre, area: f.area });
    else activasBien++;
  }
  const faltanHistorico = historico.filter(f => !enApp(f)).map(f => ({ id: f.id, nombre: f.nombre, area: f.area, estado: f.estado }));
  const estadoNomina = new Map(filas.map(f => [Number(f.id), f]));
  const activasRetiradas = personasApp.filter(p => p.activo !== false && !esSinCodigo(p)).map(p => ({ p, f: estadoNomina.get(Number(p.id)) }))
    .filter(x => x.f && nominaRetirado(x.f.estado) && parecidoNombres(x.p.nombre, x.f.nombre) >= 0.5).map(x => ({ id: x.p.id, nombre: x.p.nombre, area: x.f.area }));
  return { archivo, fecha: new Date().toISOString(), activasExcel: activas.length, activasBien, faltanActivas, inactivasEnApp,
    historicoExcel: historico.length, historicoEnApp: historico.length - faltanHistorico.length, faltanHistorico, activasRetiradas, otrasAreasEnApp };
}


/**
 * v1.57.4 · Códigos (mesa) repetidos: dos o más personas ACTIVAS con la misma mesa. (El Emp.Cod/ID no se puede repetir: la base no lo deja.)
 * También el «código de empleado» antiguo repetido entre activas. Devuelve [{ tipo:'mesa'|'codigo', valor, personas:[{id,nombre,activo}] }]
 * y, aparte, las mesas de una persona activa que también tiene alguna INACTIVA (normal cuando la mesa se reasignó; solo informativo).
 */
export function codigosRepetidos(personas) {
  const vis = m => { const n = Number(m); return Number.isFinite(n) && n > 0 ? n : null; };
  const agrupar = (lista, clave) => { const g = new Map(); for (const p of lista) { const k = clave(p); if (k == null || k === '') continue; if (!g.has(k)) g.set(k, []); g.get(k).push(p); } return g; };
  const activas = personas.filter(p => p.activo !== false);
  const repetidos = [];
  for (const [valor, ps] of agrupar(activas, p => vis(p.mesa))) if (ps.length > 1) repetidos.push({ tipo: 'mesa', valor, personas: ps.map(p => ({ id: p.id, nombre: p.nombre, activo: true })) });
  for (const [valor, ps] of agrupar(activas, p => String(p.codigo_empleado ?? '').trim() || null)) {
    if (ps.length > 1 && new Set(ps.map(p => String(p.id))).size > 1) repetidos.push({ tipo: 'codigo', valor, personas: ps.map(p => ({ id: p.id, nombre: p.nombre, activo: true })) });
  }
  repetidos.sort((a, b) => (a.tipo === b.tipo ? Number(a.valor) - Number(b.valor) : a.tipo === 'mesa' ? -1 : 1));
  const mesasActivas = new Set(activas.map(p => vis(p.mesa)).filter(v => v != null));
  const conInactivas = [];
  for (const [valor, ps] of agrupar(personas.filter(p => p.activo === false && mesasActivas.has(vis(p.mesa))), p => vis(p.mesa))) {
    conInactivas.push({ valor, activas: activas.filter(a => vis(a.mesa) === valor).map(a => a.nombre), inactivas: ps.map(p => p.nombre) });
  }
  conInactivas.sort((a, b) => a.valor - b.valor);
  return { repetidos, conInactivas };
}
