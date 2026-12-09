/**
 * Lee el libro «Aseguramiento_Indirectos_TM» (.xlsx): la hoja BD (una fila por auditoría) y las listas OPERARIOS y SUPERVISORES.
 * Cada ítem del checklist viene en dos columnas: «Ítem» (Cumple / No Cumple / vacío) y «Incumplimiento…» (0/1). Solo se guardan los
 * ítems que se evaluaron en esa auditoría (los demás son de otras labores). El % de conformidad se toma TAL CUAL lo trae el Excel.
 * Puro (sin base de datos): devuelve lo leído y los avisos para revisar antes de guardar.
 */
import * as XLSX from 'xlsx';
import { OPCIONES_LECTURA_EXCEL, limpiarTexto } from '../seguridad.js';

const norm = t => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const texto = (v, max = 120) => limpiarTexto(String(v ?? '').replace(/\s+/g, ' ').trim(), max);
const esIncumpl = h => /^incumpli/.test(norm(h));
const numero = v => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);

/** Fecha de Excel (número de serie o texto dd/mm/aaaa o aaaa-mm-dd) → 'aaaa-mm-dd'. */
export function fechaExcel(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const d = new Date(Math.round((v - 25569) * 86400000));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }
  if (v instanceof Date && !Number.isNaN(v.getTime())) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

function hojaPorNombre(wb, ...nombres) {
  const n = nombres.map(norm);
  const k = wb.SheetNames.find(s => n.includes(norm(s)));
  return k ? wb.Sheets[k] : null;
}
function lista(ws, colNombre) {
  if (!ws) return [];
  const m = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
  const h = (m[0] || []).map(norm);
  const iId = h.indexOf('id'), iN = h.indexOf(norm(colNombre));
  if (iN < 0) return [];
  const out = new Map();
  for (const f of m.slice(1)) {
    const nombre = texto(f[iN]); if (!nombre || nombre.length < 4) continue;
    const id = numero(f[iId]);
    out.set(norm(nombre), { nombre: nombre.toUpperCase(), codigo: Number.isInteger(id) && id > 10 ? id : null });
  }
  return [...out.values()];
}

/** → { auditorias, operarios, supervisores, labores, desde, hasta, avisos, columnasItem } */
export function leerAseguramiento(bytes, archivo = '') {
  const wb = XLSX.read(bytes, { ...OPCIONES_LECTURA_EXCEL });
  const ws = hojaPorNombre(wb, 'BD') || wb.Sheets[wb.SheetNames.find(s => {
    const h = (XLSX.utils.sheet_to_json(wb.Sheets[s], { header: 1, raw: true, sheetRows: 1 })[0] || []).map(norm);
    return h.includes('operario') && h.includes('labor');
  })];
  if (!ws) throw new Error('No se encontró la hoja «BD» (con las columnas Operario y Labor). ¿Es el libro de Aseguramiento de Indirectos?');
  const m = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
  const h = (m[0] || []).map(x => (x === null ? '' : String(x)));
  const hn = h.map(norm);
  const col = n => hn.indexOf(norm(n));
  const iOp = col('operario'), iLab = col('labor'), iSup = col('supervisor'), iSem = col('semana');
  if (iOp < 0 || iLab < 0) throw new Error('La hoja BD no tiene las columnas «Operario» y «Labor».');
  // ID de la auditoría: la primera columna «ID»; la fecha: la columna (de las primeras) que trae fechas.
  const idsCol = hn.map((x, i) => (x === 'id' || x === 'fecha' ? i : -1)).filter(i => i >= 0);
  const datos = m.slice(1).filter(f => f && f[iOp] && f[iLab]);
  const iFecha = idsCol.find(i => datos.slice(0, 20).some(f => fechaExcel(f[i]) && typeof f[i] !== 'string')) ?? col('fecha');
  const iId = idsCol.find(i => i !== iFecha) ?? 0;
  const iConfP = col('% conformidad proceso'), iConfPr = col('% conformidad producto');
  // Ítems del checklist: columna seguida de su «Incumplimiento…»
  const items = [];
  for (let i = 0; i < h.length - 1; i++) if (h[i] && !esIncumpl(h[i]) && esIncumpl(h[i + 1])) items.push(i);
  const setItems = new Set(items);
  const primerPct = hn.findIndex(x => x.startsWith('% conformidad'));
  const fin = primerPct > 0 ? primerPct : h.length;
  const base = new Set([iId, iFecha, iOp, iLab, iSup, iSem]);
  const avisos = [];
  const auditorias = [];
  const vistos = new Set();
  let sinFecha = 0, repetidas = 0;
  for (const f of datos) {
    const id = texto(f[iId], 40);
    const fecha = fechaExcel(f[iFecha]);
    if (!id) continue;
    if (!fecha) { sinFecha++; continue; }
    if (vistos.has(id)) { repetidas++; continue; }
    vistos.add(id);
    const it = {};
    for (const i of items) { const v = norm(f[i]); if (v === 'cumple') it[texto(h[i], 80)] = 'Cumple'; else if (v === 'no cumple') it[texto(h[i], 80)] = 'No Cumple'; }
    const muestra = {};
    for (let i = 0; i < fin; i++) {
      if (base.has(i) || setItems.has(i) || esIncumpl(h[i]) || !h[i]) continue;
      const v = numero(f[i]); if (v) muestra[texto(h[i], 80)] = v;
    }
    const evaluados = Object.keys(it).length;
    const incumplimientos = Object.values(it).filter(v => v === 'No Cumple').length;
    const cp = numero(f[iConfP]), cpr = numero(f[iConfPr]);
    auditorias.push({
      id, fecha, semana: Number.isInteger(numero(f[iSem])) ? numero(f[iSem]) : null,
      supervisor: texto(f[iSup]).toUpperCase() || null, operario: texto(f[iOp]).toUpperCase(), labor: texto(f[iLab], 60),
      items: it, muestra, evaluados, incumplimientos,
      conf_proceso: cp !== null && cp >= 0 && cp <= 1 ? Math.round(cp * 10000) / 10000 : (evaluados ? Math.round((1 - incumplimientos / evaluados) * 10000) / 10000 : null),
      conf_producto: cpr !== null && cpr > 0 && cpr <= 1 ? Math.round(cpr * 10000) / 10000 : null,
      archivo: texto(archivo, 120) || null
    });
  }
  if (sinFecha) avisos.push(`${sinFecha} fila${sinFecha === 1 ? '' : 's'} sin fecha válida no se ${sinFecha === 1 ? 'tomó' : 'tomaron'}.`);
  if (repetidas) avisos.push(`${repetidas} fila${repetidas === 1 ? '' : 's'} con un ID repetido se ${repetidas === 1 ? 'tomó' : 'tomaron'} una sola vez.`);
  const sinItems = auditorias.filter(a => !a.evaluados).length;
  if (sinItems) avisos.push(`${sinItems} auditoría${sinItems === 1 ? '' : 's'} no trae${sinItems === 1 ? '' : 'n'} ningún ítem marcado (Cumple / No Cumple).`);
  if (!auditorias.length) throw new Error('La hoja BD no trae auditorías con ID, fecha, operario y labor.');
  const fechas = auditorias.map(a => a.fecha).sort();
  return {
    auditorias, operarios: lista(hojaPorNombre(wb, 'OPERARIOS'), 'operario'), supervisores: lista(hojaPorNombre(wb, 'SUPERVISORES'), 'supervisor'),
    labores: [...new Set(auditorias.map(a => a.labor))].sort(), desde: fechas[0], hasta: fechas.at(-1), avisos, columnasItem: items.length
  };
}
