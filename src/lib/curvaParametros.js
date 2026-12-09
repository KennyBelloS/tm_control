/**
 * Parámetros de la CURVA DE APRENDIZAJE por proceso (Boncheo = bonchador, Clasificación = clasificador).
 * Cada tabla: meta de tallos por hora del proceso y, por día de experiencia, el % mínimo de calidad y el rendimiento mínimo esperado EN TALLOS (fijo, el de la tabla).
 * v1.54.3: el «% mínimo de rendimiento» se guarda TAL CUAL la tabla oficial (fotos de Boncheo y Clasificación) y se puede editar; ya no se recalcula con la meta.
 * Se guarda en configuracion.curva_aprendizaje (JSON). Si la columna aún no existe, queda en este navegador y se avisa.
 */
import { supabase } from './supabaseClient';

export const PROCESOS_CURVA = [['boncheo', 'Boncheo', 'bonchador'], ['clasificacion', 'Clasificación', 'clasificador']];
const filas = (tallos, pcts) => tallos.map((t, i) => ({ dia: i + 3, calidad: 90, pct: pcts[i], tallos: t }));     // del día 3 al día 10, tal cual la tabla oficial
export const CURVA_POR_DEFECTO = {
  boncheo: { metaHora: 450, filas: filas([44, 87, 131, 175, 218, 262, 306, 350], [10, 19, 29, 39, 49, 58, 68, 78]) },
  clasificacion: { metaHora: 550, filas: filas([56, 112, 169, 225, 281, 337, 393, 450], [10, 20, 31, 41, 51, 61, 72, 82]) },
};
const LOCAL = 'tm_curva_parametros';
const num = (v, min, max) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };

export function normalizarCurva(v) {
  const out = {};
  for (const [k] of PROCESOS_CURVA) {
    const p = v?.[k], base = CURVA_POR_DEFECTO[k];
    // Formato anterior (guardaba % en vez de tallos): se descarta y se usa la tabla original
    const nueva = Array.isArray(p?.filas) && p.filas.length && p.filas.every(f => f && f.tallos != null);
    const fs = nueva ? p.filas : base.filas;
    out[k] = {
      metaHora: !nueva || p?.metaHora == null || p.metaHora === '' ? base.metaHora : num(p.metaHora, 1, 100000),
      filas: fs.map(f => {
        const dia = num(f.dia, 1, 365) ?? 1, tallos = num(f.tallos, 0, 100000) ?? 0;
        const oficial = base.filas.find(x => x.dia === dia && x.tallos === tallos);      // misma fila de la tabla oficial: su % tal cual
        const pct = f.pct != null && f.pct !== '' ? num(f.pct, 0, 1000) : oficial ? oficial.pct : Math.round(tallos / base.metaHora * 100);
        return { dia, calidad: num(f.calidad, 0, 100) ?? 0, pct: pct ?? 0, tallos };
      }).sort((a, b) => a.dia - b.dia),
    };
  }
  return out;
}
/** Meta por hora que usa el proceso: la suya, o la general de la app si no se puso una propia. */
export const metaDeProceso = (curva, proceso, metaGeneral) => curva?.[proceso]?.metaHora || Number(metaGeneral) || 0;
/** % del rendimiento mínimo = tallos esperados de la tabla ÷ meta por hora del proceso. */
export const pctDe = (meta, tallos) => (Number(meta) > 0 ? Math.round((Number(tallos) || 0) / Number(meta) * 100) : 0);

export async function leerCurva() {
  const { data, error } = await supabase.from('configuracion').select('curva_aprendizaje').eq('id', 1).maybeSingle();
  if (error || !data || data.curva_aprendizaje == null) {
    let local = null; try { local = JSON.parse(localStorage.getItem(LOCAL)); } catch { /* nada */ }
    return { curva: normalizarCurva(local), enBase: !error, faltaColumna: !!error };
  }
  return { curva: normalizarCurva(data.curva_aprendizaje), enBase: true, faltaColumna: false };
}
export async function guardarCurva(curva) {
  const limpia = normalizarCurva(curva);
  const { error } = await supabase.from('configuracion').update({ curva_aprendizaje: limpia }).eq('id', 1);
  if (!error) { try { localStorage.removeItem(LOCAL); } catch { /* nada */ } return { enBase: true }; }
  try { localStorage.setItem(LOCAL, JSON.stringify(limpia)); } catch { /* nada */ }
  return { enBase: false, error };
}
