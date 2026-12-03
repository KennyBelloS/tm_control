/**
 * Lee el libro de NÓMINA «ACTIVOS TM» (.xlsm, ~17 MB) sin cargarlo entero en memoria: abre el zip, busca la hoja «BASE NOMINA» y la recorre
 * por pedazos quedándose SOLO con tres datos por persona: ID, NOMBRE y ESTADO (más el puesto). No se lee ni se guarda nada más
 * (salarios, documentos, direcciones, cuentas…): esas columnas se descartan al leer. Las macros nunca se ejecutan.
 * Se lee el XML de la hoja tal cual: las FILAS y COLUMNAS OCULTAS (o escondidas por un filtro) se leen igual, y las columnas se buscan por
 * su título (ID, NOMBRE, ESTADO, AREA), no por su posición, así que ocultar o mover columnas no cambia el resultado.
 * v1.47: también acepta el «ACTIVOS TM» corto, el que solo trae una hoja con ID y NOMBRE (p. ej. «Hoja4»): se busca la hoja por sus títulos
 * (primero BASE NOMINA; si no está, la hoja VISIBLE más grande que tenga ID y NOMBRE). Sin columna ESTADO todos cuentan como ACTIVO
 * (es un libro de activos) y el resultado viene marcado como lista (tipo: 'lista'), que solo AGREGA y reactiva: nunca retira a nadie.
 */
import { unzipSync, Unzip, UnzipInflate } from 'fflate';

const HOJA = 'BASE NOMINA';
const TOPE_HOJA_BYTES = 400 * 1024 * 1024;           // protección: una hoja que descomprima a más de esto se rechaza
const dec = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const aTexto = u8 => new TextDecoder('utf-8').decode(u8);
const pausa = () => new Promise(r => setTimeout(r, 0));

const TITULOS_ID = ['ID', 'ID RH', 'ID EMPLEADO', 'IDPROG', 'CODIGO EMPLEADO', 'COD EMPLEADO'];
const TITULOS_NOMBRE = ['NOMBRE', 'NOMBRES', 'NOMBRE COMPLETO', 'NOMBRE EMPLEADO', 'COLABORADOR'];
const esTitulo = (v, lista) => lista.includes(norm(v));
/** Hojas del libro en orden: [{ nombre, ruta, oculta }] */
function hojasDelLibro(libro, rels) {
  return (libro.match(/<sheet\b[^>]*>/g) || []).map(tag => {
    const nombre = dec(/name="([^"]+)"/.exec(tag)?.[1] || ''), rid = /r:id="([^"]+)"/.exec(tag)?.[1];
    const rel = (rels.match(/<Relationship\b[^>]*>/g) || []).find(t => new RegExp(`Id="${rid}"`).test(t));
    const dest = rel && /Target="([^"]+)"/.exec(rel)?.[1];
    return { nombre, ruta: dest ? (dest.startsWith('/') ? dest.slice(1) : `xl/${dest.replace(/^\.\//, '')}`) : null, oculta: /state="(hidden|veryHidden)"/.test(tag) };
  }).filter(h => h.ruta);
}
/**
 * Hoja de personas de un libro de activos SIN «BASE NOMINA»: la hoja visible (si no hay, cualquiera) más grande cuyo encabezado, en sus
 * primeras filas, tenga una columna de ID y una de NOMBRE (y no las del reporte de Boncheo: Mesa / Emp.Cod). Solo para hojas de menos de 8 MB.
 */
function hojaListaPersonas(bytes) {
  const base = unzipSync(bytes, { filter: f => ['xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/sharedStrings.xml'].includes(f.name) });
  if (!base['xl/workbook.xml']) return null;
  const hojas = hojasDelLibro(aTexto(base['xl/workbook.xml']), aTexto(base['xl/_rels/workbook.xml.rels'] || new Uint8Array()));
  const S = base['xl/sharedStrings.xml'] ? textosCompartidos(aTexto(base['xl/sharedStrings.xml'])) : [];
  const xmls = unzipSync(bytes, { filter: f => hojas.some(h => h.ruta === f.name) && f.originalSize < 8 * 1024 * 1024 });
  let mejor = null;
  for (const h of hojas) {
    const u8 = xmls[h.ruta]; if (!u8) continue;
    const xml = aTexto(u8), filas = (xml.match(/<row\b[^>]*?(?:\/>|>[\s\S]*?<\/row>)/g) || []);
    const enc = filas.slice(0, 40).some(f => {
      const vals = [...f.matchAll(/<c r="[A-Z]+\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map(c => { const v = /<v>([\s\S]*?)<\/v>/.exec(c[2] || ''); return v ? (/t="s"/.test(c[1]) ? S[+v[1]] : dec(v[1])) : dec((/<t\b[^>]*>([\s\S]*?)<\/t>/.exec(c[2] || '') || [])[1] || ''); });
      return vals.some(v => esTitulo(v, TITULOS_ID)) && vals.some(v => esTitulo(v, TITULOS_NOMBRE)) && !vals.some(v => ['MESA', 'EMP.COD', 'EMP COD', 'EMPCOD'].includes(norm(v)));
    });
    if (!enc) continue;
    const puntos = (h.oculta ? 0 : 1e7) + filas.length;
    if (!mejor || puntos > mejor.puntos) mejor = { ...h, puntos };
  }
  return mejor;
}
/** ¿Es un libro de activos/nómina? (tiene la hoja BASE NOMINA, o una hoja con ID y NOMBRE como el «ACTIVOS TM» corto). Un .xls antiguo o el reporte de Boncheo devuelven false. */
export function esLibroNomina(bytes) {
  try {
    const w = unzipSync(bytes, { filter: f => f.name === 'xl/workbook.xml' })['xl/workbook.xml'];
    if (!w) return false;
    if (new RegExp(`<sheet\\b[^>]*name="${HOJA}"`, 'i').test(aTexto(w))) return true;
    return !!hojaListaPersonas(bytes);
  } catch { return false; }
}

function rutaDeHoja(libro, rels) {
  const tag = (libro.match(/<sheet\b[^>]*>/g) || []).find(t => new RegExp(`name="${HOJA}"`, 'i').test(t));
  const rid = tag && /r:id="([^"]+)"/.exec(tag)?.[1];
  if (!rid) return null;
  const rel = (rels.match(/<Relationship\b[^>]*>/g) || []).find(t => new RegExp(`Id="${rid}"`).test(t));
  const dest = rel && /Target="([^"]+)"/.exec(rel)?.[1];
  if (!dest) return null;
  return dest.startsWith('/') ? dest.slice(1) : `xl/${dest}`;
}
function textosCompartidos(xml) {
  const out = [];
  for (const m of xml.matchAll(/<si>([\s\S]*?)<\/si>/g)) out.push(dec([...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('')));
  return out;
}

/** → { filas: [{ id, nombre, estado, puesto }], total, estados: {ACTIVO: n, RETIRADO: n…} } */
export async function leerNomina(bytes, { alAvanzar } = {}) {
  const chicos = unzipSync(bytes, { filter: f => ['xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/sharedStrings.xml'].includes(f.name) });
  if (!chicos['xl/workbook.xml']) throw new Error('El archivo no parece un libro de Excel de nómina.');
  let ruta = rutaDeHoja(aTexto(chicos['xl/workbook.xml']), aTexto(chicos['xl/_rels/workbook.xml.rels'] || new Uint8Array())), nombreHoja = HOJA;
  if (!ruta) { const h = hojaListaPersonas(bytes); if (h) { ruta = h.ruta; nombreHoja = h.nombre; } }
  if (!ruta) throw new Error(`No encontré la hoja «${HOJA}» ni otra hoja con las columnas ID y NOMBRE.`);
  const S = chicos['xl/sharedStrings.xml'] ? textosCompartidos(aTexto(chicos['xl/sharedStrings.xml'])) : [];

  let colEstado = null, colId = null, colNombre = null, colPuesto = null, colArea = null, encabezadoListo = false;
  const filas = [], estados = {};
  const valor = (attrs, cuerpo) => {
    if (!cuerpo) return null;
    if (/t="inlineStr"/.test(attrs)) return dec((/<t\b[^>]*>([\s\S]*?)<\/t>/.exec(cuerpo) || [])[1] || '');
    const v = /<v>([\s\S]*?)<\/v>/.exec(cuerpo); if (!v) return null;
    if (/t="s"/.test(attrs)) return S[+v[1]] ?? null;
    if (/t="str"/.test(attrs)) return dec(v[1]);
    if (/t="e"/.test(attrs)) return null;
    return v[1];
  };
  const procesarFila = xml => {
    const nFila = +(/<row\b[^>]*\br="(\d+)"/.exec(xml) || [])[1];
    const celdas = {};
    for (const c of xml.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) celdas[c[1]] = valor(c[2], c[3]);
    if (!encabezadoListo) {
      const inv = {}; for (const [col, v] of Object.entries(celdas)) { const k = norm(v); if (k && !inv[k]) inv[k] = col; }
      const cId = TITULOS_ID.map(t => inv[t]).find(Boolean), cNom = TITULOS_NOMBRE.map(t => inv[t]).find(Boolean);
      if (cId && cNom) { colEstado = inv.ESTADO || null; colId = cId; colNombre = cNom; colPuesto = inv.PUESTO || inv.POSICION || null; colArea = inv.AREA || null; encabezadoListo = true; }
      return;
    }
    const id = Number(String(celdas[colId] ?? '').trim()), nombre = String(celdas[colNombre] ?? '').replace(/\s+/g, ' ').trim();
    if (!Number.isInteger(id) || id <= 0 || !nombre) return;
    const estado = colEstado ? (norm(celdas[colEstado]) || 'SIN ESTADO') : 'ACTIVO';          // sin columna ESTADO: libro de activos
    estados[estado] = (estados[estado] || 0) + 1;
    filas.push({ id, nombre: nombre.slice(0, 120), estado, puesto: colPuesto ? String(celdas[colPuesto] ?? '').trim().slice(0, 80) : '', area: colArea ? norm(celdas[colArea]).slice(0, 40) : '', fila: nFila });
  };

  let resto = '', bytesHoja = 0, error = null, encontrada = false;
  const dd = new TextDecoder('utf-8');
  const uz = new Unzip(); uz.register(UnzipInflate);
  uz.onfile = f => {
    if (f.name !== ruta) return;
    encontrada = true;
    f.ondata = (err, chunk) => {
      if (err) { error = err; return; }
      bytesHoja += chunk.length; if (bytesHoja > TOPE_HOJA_BYTES) { error = new Error('La hoja de nómina es demasiado grande para leerla aquí.'); f.terminate?.(); return; }
      resto += dd.decode(chunk, { stream: true });
      const re = /<row\b[^>]*?(?:\/>|>[\s\S]*?<\/row>)/g; let m, hasta = 0;
      while ((m = re.exec(resto))) { procesarFila(m[0]); hasta = re.lastIndex; }
      resto = resto.slice(hasta);
    };
    f.start();
  };
  const PASO = 1024 * 1024;
  for (let i = 0; i < bytes.length && !error; i += PASO) {
    uz.push(bytes.subarray(i, Math.min(bytes.length, i + PASO)), i + PASO >= bytes.length);
    alAvanzar?.(Math.min(1, (i + PASO) / bytes.length));
    await pausa();                                   // deja respirar a la pantalla mientras se lee
  }
  if (error) throw error;
  if (!encontrada) throw new Error(`No encontré la hoja «${nombreHoja}» dentro del archivo.`);
  if (!encabezadoListo) throw new Error(`En «${nombreHoja}» no encontré las columnas ID y NOMBRE.`);
  if (!filas.length) throw new Error(`«${nombreHoja}» no trae personas.`);
  return { filas, total: filas.length, estados, hoja: nombreHoja, tipo: colEstado ? 'nomina' : 'lista', conArea: !!colArea };
}

