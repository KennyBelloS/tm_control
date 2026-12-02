/**
 * Lee el libro de NÓMINA «ACTIVOS TM» (.xlsm, ~17 MB) sin cargarlo entero en memoria: abre el zip, busca la hoja «BASE NOMINA» y la recorre
 * por pedazos quedándose SOLO con tres datos por persona: ID, NOMBRE y ESTADO (más el puesto). No se lee ni se guarda nada más
 * (salarios, documentos, direcciones, cuentas…): esas columnas se descartan al leer. Las macros nunca se ejecutan.
 * Se lee el XML de la hoja tal cual: las FILAS y COLUMNAS OCULTAS (o escondidas por un filtro) se leen igual, y las columnas se buscan por
 * su título (ID, NOMBRE, ESTADO, AREA), no por su posición, así que ocultar o mover columnas no cambia el resultado.
 */
import { unzipSync, Unzip, UnzipInflate } from 'fflate';

const HOJA = 'BASE NOMINA';
const TOPE_HOJA_BYTES = 400 * 1024 * 1024;           // protección: una hoja que descomprima a más de esto se rechaza
const dec = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const aTexto = u8 => new TextDecoder('utf-8').decode(u8);
const pausa = () => new Promise(r => setTimeout(r, 0));

/** ¿Es el libro de nómina? (tiene la hoja BASE NOMINA). Un .xls antiguo o cualquier otro Excel devuelve false. */
export function esLibroNomina(bytes) {
  try { const w = unzipSync(bytes, { filter: f => f.name === 'xl/workbook.xml' })['xl/workbook.xml']; return !!w && new RegExp(`<sheet\\b[^>]*name="${HOJA}"`, 'i').test(aTexto(w)); } catch { return false; }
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
  const ruta = rutaDeHoja(aTexto(chicos['xl/workbook.xml']), aTexto(chicos['xl/_rels/workbook.xml.rels'] || new Uint8Array()));
  if (!ruta) throw new Error(`No encontré la hoja «${HOJA}» en el archivo.`);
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
      const inv = {}; for (const [col, v] of Object.entries(celdas)) inv[norm(v)] = col;
      if (inv.ESTADO && inv.NOMBRE && inv.ID) { colEstado = inv.ESTADO; colId = inv.ID; colNombre = inv.NOMBRE; colPuesto = inv.PUESTO || inv.POSICION || null; colArea = inv.AREA || null; encabezadoListo = true; }
      return;
    }
    const id = Number(String(celdas[colId] ?? '').trim()), nombre = String(celdas[colNombre] ?? '').replace(/\s+/g, ' ').trim();
    if (!Number.isInteger(id) || id <= 0 || !nombre) return;
    const estado = norm(celdas[colEstado]) || 'SIN ESTADO';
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
  if (!encontrada) throw new Error(`No encontré la hoja «${HOJA}» dentro del archivo.`);
  if (!encabezadoListo) throw new Error('En «BASE NOMINA» no encontré las columnas ESTADO, ID y NOMBRE.');
  if (!filas.length) throw new Error('«BASE NOMINA» no trae personas.');
  return { filas, total: filas.length, estados };
}

