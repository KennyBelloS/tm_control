/**
 * Parámetros de la CURVA DE APRENDIZAJE por proceso (Boncheo = bonchador, Clasificación = clasificador).
 * Cada tabla: meta de tallos por hora del proceso y, por día de experiencia, el % mínimo de calidad y el rendimiento mínimo esperado EN TALLOS (fijo, el de la tabla).
 * v1.58.0: por defecto la tabla la genera la curva progresiva (9 días → 80 % de la meta); si alguien la ajusta a mano queda «auto: false».
 * Se guarda en configuracion.curva_aprendizaje (JSON). Si la columna aún no existe, queda en este navegador y se avisa.
 */
import { supabase } from './supabaseClient';

export const PROCESOS_CURVA = [['boncheo', 'Boncheo', 'bonchador'], ['clasificacion', 'Clasificación', 'clasificador']];

/**
 * v1.58.0 · CURVA PROGRESIVA (orden del usuario): en los días de formación (9 por defecto) el ÚLTIMO día llega al % final (80 %) de la meta.
 * Reparto estadístico con una curva S de aprendizaje (logística): arranca lento (días de adaptación, flor nacional, sin código),
 * sube rápido a mitad de la formación y se asienta al final. Fórmula, con d = día y N = días:
 *   s(x) = 1 / (1 + e^(−k·(x − m)))  con  m = 4·N/9  y  k = 0,7·9/N
 *   % del día d = %final · (s(d) − s(0)) / (s(N) − s(0))
 * Con 9 días y 80 %: 5 · 12 · 24 · 39 · 54 · 65 · 73 · 78 · 80 %.
 */
export function pctProgresivos(dias = 9, pctFinal = 80) {
  const N = Math.max(2, Math.min(60, Math.round(Number(dias) || 9))), F = Math.max(1, Math.min(150, Number(pctFinal) || 80));
  const m = 4 * N / 9, k = 0.7 * 9 / N, s = x => 1 / (1 + Math.exp(-k * (x - m)));
  return Array.from({ length: N }, (_, i) => Math.round(F * (s(i + 1) - s(0)) / (s(N) - s(0))));
}
export function filasProgresivas(metaHora, dias = 9, pctFinal = 80, calidad = 90) {
  return pctProgresivos(dias, pctFinal).map((pct, i) => ({ dia: i + 1, calidad, pct, tallos: Math.round((Number(metaHora) || 0) * pct / 100) }));
}
export const DIAS_FORMACION = 9, PCT_FINAL = 80;
const auto = metaHora => ({ metaHora, dias: DIAS_FORMACION, pctFinal: PCT_FINAL, auto: true, filas: filasProgresivas(metaHora, DIAS_FORMACION, PCT_FINAL) });
export const CURVA_POR_DEFECTO = { boncheo: auto(450), clasificacion: auto(550) };
const LOCAL = 'tm_curva_parametros';
const num = (v, min, max) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };

export function normalizarCurva(v) {
  const out = {};
  for (const [k] of PROCESOS_CURVA) {
    const p = v?.[k], base = CURVA_POR_DEFECTO[k];
    const metaHora = p?.metaHora == null || p.metaHora === '' ? base.metaHora : num(p.metaHora, 1, 100000) ?? base.metaHora;
    const dias = num(p?.dias, 2, 60) ?? DIAS_FORMACION, pctFinal = num(p?.pctFinal, 1, 150) ?? PCT_FINAL;
    // Las tablas guardadas antes de la v1.58 (días 3 a 10, sin «auto») pasan a la curva progresiva con su misma meta.
    const manual = p && p.auto === false && Array.isArray(p.filas) && p.filas.length && p.filas.every(f => f && f.tallos != null);
    if (!manual) { out[k] = { metaHora, dias, pctFinal, auto: true, filas: filasProgresivas(metaHora, dias, pctFinal) }; continue; }
    out[k] = {
      metaHora, dias, pctFinal, auto: false,
      filas: p.filas.map(f => {
        const dia = num(f.dia, 1, 365) ?? 1, tallos = num(f.tallos, 0, 100000) ?? 0;
        const pct = f.pct != null && f.pct !== '' ? num(f.pct, 0, 1000) : Math.round(tallos / metaHora * 100);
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
