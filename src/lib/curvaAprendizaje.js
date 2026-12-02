/**
 * CURVA DE APRENDIZAJE — cálculos puros (sin base de datos). Toman el rendimiento de una persona (tallos por hora) en el tiempo y lo
 * resumen en una curva: la serie real, su promedio móvil y una curva de aprendizaje ajustada (ley de potencia: y = a · n^b).
 * Reglas visibles para quien mira (nada se inventa): el ajuste solo se calcula con MIN_PUNTOS_CURVA o más puntos; sin datos suficientes se dice.
 */
export const MIN_PUNTOS_CURVA = 5;
export const NIVELES = { hora: 'Hora a hora', dia: 'Día a día', semana: 'Semana a semana', mes: 'Mes a mes' };

const aISO = d => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
const lunesDe = iso => { const d = new Date(`${iso}T12:00:00Z`); const dow = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - dow); return aISO(d); };
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const etiquetaNivel = (clave, nivel) => {
  if (nivel === 'mes') return `${MESES[+clave.slice(5, 7) - 1]} ${clave.slice(2, 4)}`;
  if (nivel === 'semana') return `${clave.slice(8)}/${clave.slice(5, 7)}`;
  if (nivel === 'hora') return clave;
  return `${clave.slice(8)}/${clave.slice(5, 7)}`;
};

/** Mapa del Histórico (fecha → {tallos, horas, rend}) → puntos por día, de más antiguo a más reciente. */
export function puntosDia(mapa) {
  return [...mapa.entries()].map(([fecha, v]) => ({ clave: fecha, y: Number(v.rend) || 0, tallos: v.tallos || 0, horas: v.horas || 0, manual: false })).filter(p => p.y > 0).sort((a, b) => a.clave.localeCompare(b.clave));
}

/** Une los puntos manuales de un día (sin hora) con los de la base: si ambos existen, manda el de la base y el manual se guarda aparte. */
export const puntosManualDia = filas => filas.filter(f => !f.hora).map(f => ({ clave: String(f.fecha).slice(0, 10), y: Number(f.rend) || 0, tallos: f.tallos ?? 0, horas: f.horas ?? 0, manual: true, id: f.id })).filter(p => p.y > 0);

/** Agrupa puntos por día, semana (lunes) o mes. El rendimiento del grupo es tallos ÷ horas (ponderado); sin horas, el promedio simple. */
export function agrupar(puntos, nivel) {
  if (nivel === 'dia') return [...puntos].sort((a, b) => a.clave.localeCompare(b.clave)).map(p => ({ ...p, etiqueta: etiquetaNivel(p.clave, 'dia') }));
  const g = new Map();
  for (const p of puntos) {
    const k = nivel === 'mes' ? p.clave.slice(0, 7) : lunesDe(p.clave);
    const e = g.get(k) || { tallos: 0, horas: 0, sumY: 0, n: 0, manual: false };
    e.tallos += p.tallos || 0; e.horas += p.horas || 0; e.sumY += p.y; e.n++; e.manual = e.manual || p.manual;
    g.set(k, e);
  }
  return [...g.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, e]) => ({
    clave: nivel === 'mes' ? `${k}-01` : k, y: e.horas > 0 && e.tallos > 0 ? e.tallos / e.horas : e.sumY / e.n, tallos: e.tallos, horas: e.horas, dias: e.n, manual: e.manual, etiqueta: etiquetaNivel(nivel === 'mes' ? `${k}-01` : k, nivel)
  }));
}

/** Promedio móvil de ventana v (hasta v puntos hacia atrás): suaviza el ruido para ver la tendencia. */
export const promedioMovil = (ys, v = 3) => ys.map((_, i) => { const t = ys.slice(Math.max(0, i - v + 1), i + 1); return t.reduce((s, x) => s + x, 0) / t.length; });

/** Ajuste de aprendizaje: log(y) = log(a) + b·log(n), con n = 1, 2, 3… (la jornada, semana o mes de experiencia). null si no hay MIN_PUNTOS_CURVA puntos. */
export function ajusteAprendizaje(ys) {
  const pts = ys.map((y, i) => [i + 1, y]).filter(([, y]) => y > 0);
  if (pts.length < MIN_PUNTOS_CURVA) return null;
  const xs = pts.map(([n]) => Math.log(n)), ls = pts.map(([, y]) => Math.log(y));
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length, my = ls.reduce((s, v) => s + v, 0) / ls.length;
  const sxx = xs.reduce((s, v) => s + (v - mx) ** 2, 0); if (!sxx) return null;
  const b = xs.reduce((s, v, i) => s + (v - mx) * (ls[i] - my), 0) / sxx, la = my - b * mx;
  const ssTot = ls.reduce((s, v) => s + (v - my) ** 2, 0), ssRes = ls.reduce((s, v, i) => s + (v - (la + b * xs[i])) ** 2, 0);
  return { a: Math.exp(la), b, r2: ssTot > 0 ? 1 - ssRes / ssTot : 0, n: pts.length, tasa: 2 ** b };
}
export const valorCurva = (aj, n) => aj.a * n ** aj.b;

/** Jornada (posición n) en la que la curva ajustada llegaría a la meta; null si no sube o ya la superó. */
export function posicionMeta(aj, meta, nActual) {
  if (!aj || !(meta > 0) || aj.b <= 0.005) return null;
  if (valorCurva(aj, nActual) >= meta) return null;
  const n = (meta / aj.a) ** (1 / aj.b);
  return Number.isFinite(n) && n < 5000 ? Math.ceil(n) : null;
}

/** Resumen en palabras claras: primeras vs últimas, mejor punto, cambio. */
export function resumenCurva(pts, meta) {
  if (!pts.length) return null;
  const k = Math.min(5, Math.max(1, Math.floor(pts.length / 2))), prom = a => a.reduce((s, p) => s + p.y, 0) / a.length;
  const primeras = prom(pts.slice(0, k)), recientes = prom(pts.slice(-k));
  const mejor = pts.reduce((m, p) => (p.y > m.y ? p : m), pts[0]);
  const ultimo = pts[pts.length - 1];
  return { n: pts.length, k, primeras, recientes, mejora: primeras > 0 ? (recientes / primeras - 1) * 100 : null, mejor, ultimo, vsMeta: meta > 0 ? (ultimo.y / meta) * 100 : null };
}

/** Los bloques de hoy de una persona → un punto por hora trabajada (tallos por hora real del bloque). */
export function puntosHora(bloques) {
  const aMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; };
  return [...bloques].map(b => { const i = aMin(b.hora_inicio), f = aMin(b.hora_fin); const min = Number(b.tiempo_trabajado_min) || (i !== null && f !== null && f > i ? f - i : 0); const t = Number(b.total_tallos) || 0;
    return { clave: String(b.hora_inicio).slice(0, 5), y: min > 0 ? (t / min) * 60 : Number(b.rend_tallos) || 0, tallos: t, horas: min / 60, manual: false, orden: i ?? 0 }; })
    .filter(p => p.y > 0).sort((a, b) => a.orden - b.orden).map(p => ({ ...p, etiqueta: p.clave }));
}

const DIAS_SEM = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
/**
 * Lo que se puede ver de más en una serie: constancia, rachas sobre la meta, primera vez sobre la meta, fase, horas acumuladas y promedio por día de la semana
 * (este último solo cuando los puntos son días). Todo sale de los puntos; sin puntos suficientes devuelve null en lo que no se puede afirmar.
 */
export function analisisCurva(pts, meta, ajuste, nivel = 'dia') {
  const n = pts.length; if (!n) return null;
  const ys = pts.map(p => p.y), prom = ys.reduce((s, v) => s + v, 0) / n;
  const desv = Math.sqrt(ys.reduce((s, v) => s + (v - prom) ** 2, 0) / n), cv = prom > 0 ? (desv / prom) * 100 : null;
  let racha = 0, mejorRacha = 0, cur = 0;
  ys.forEach(v => { if (meta > 0 && v >= meta) { cur++; mejorRacha = Math.max(mejorRacha, cur); } else cur = 0; });
  for (let i = n - 1; i >= 0 && meta > 0 && ys[i] >= meta; i--) racha++;
  const iPrimera = meta > 0 ? ys.findIndex(v => v >= meta) : -1;
  const sobreMeta = meta > 0 ? (ys.filter(v => v >= meta).length / n) * 100 : null;
  const tallos = pts.reduce((s, p) => s + (p.tallos || 0), 0), horas = pts.reduce((s, p) => s + (p.horas || 0), 0);
  let fase = null;
  if (n >= MIN_PUNTOS_CURVA) {
    if (ajuste && ajuste.r2 >= 0.3 && ajuste.tasa >= 1.03) fase = { clave: 'aprende', texto: 'Aprendiendo', nota: 'su rendimiento sigue subiendo con la experiencia' };
    else if (ajuste && ajuste.r2 >= 0.3 && ajuste.tasa <= 0.97) fase = { clave: 'baja', texto: 'Bajando', nota: 'su rendimiento viene cayendo' };
    else fase = { clave: 'estable', texto: 'Estable', nota: cv !== null && cv > 15 ? 'sin tendencia, pero con mucha variación' : 'sin tendencia clara: ya está en su nivel' };
  }
  let semana = null;
  if (nivel === 'dia') {
    const g = new Map();
    pts.forEach(p => { const d = new Date(`${p.clave}T12:00:00Z`).getUTCDay(); const e = g.get(d) || { t: 0, h: 0, s: 0, c: 0 }; e.t += p.tallos || 0; e.h += p.horas || 0; e.s += p.y; e.c++; g.set(d, e); });
    semana = [1, 2, 3, 4, 5, 6, 0].filter(d => g.has(d)).map(d => { const e = g.get(d); return { dia: DIAS_SEM[d], y: e.h > 0 ? e.t / e.h : e.s / e.c, n: e.c }; });
    if (semana.length < 3) semana = null;
  }
  return { prom, desv, cv, racha, mejorRacha, primera: iPrimera >= 0 ? { i: iPrimera, etiqueta: pts[iPrimera].etiqueta } : null, sobreMeta, tallos, horas, fase, semana };
}

/* ---------- Lo que se ESPERA de una persona (aparte de la meta general) ---------- */
const msDia = 86400000;
export const diffDias = (a, b) => Math.round((new Date(`${String(b).slice(0, 10)}T12:00:00Z`) - new Date(`${String(a).slice(0, 10)}T12:00:00Z`)) / msDia);
export const sumarDias = (iso, n) => { const d = new Date(`${String(iso).slice(0, 10)}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + Math.round(n)); return aISO(d); };
/** Días de calendario que dura un punto de la serie (en «día a día» se mide con las últimas jornadas: hay fines de semana y descansos). */
export function pasoEnDias(pts, nivel) {
  if (nivel === 'semana') return 7; if (nivel === 'mes') return 30.4;
  const t = pts.slice(-20); if (t.length < 3) return 1.4;
  return Math.max(1, diffDias(t[0].clave, t[t.length - 1].clave) / (t.length - 1));
}
/** Recta del plan: desde donde empezó (promedio de sus primeros puntos) hasta lo esperado en la fecha objetivo; pasada la fecha, se queda en lo esperado. */
export function rutaEsperada(pts, esperado, fechaObj) {
  if (!fechaObj || !pts.length || !(esperado > 0)) return null;
  const k = Math.min(3, pts.length), y0 = pts.slice(0, k).reduce((s, p) => s + p.y, 0) / k, d0 = pts[0].clave, total = diffDias(d0, fechaObj);
  const en = fecha => (total <= 0 || diffDias(d0, fecha) >= total) ? esperado : y0 + (esperado - y0) * (diffDias(d0, fecha) / total);
  return { y0, valores: pts.map(p => en(p.clave)), en };
}
/**
 * Compara a la persona con lo que se espera de ella: brecha, estado, cuándo llegaría según su curva, si llega a tiempo y qué ritmo le falta.
 * Sin fecha objetivo se compara con el valor esperado a secas; sin curva ajustada (menos de 5 puntos) no se estima cuándo llega.
 */
export function analisisEsperado({ pts, ajuste, esperado, fechaObj = null, nivel = 'dia', hoy }) {
  if (!pts.length || !(esperado > 0)) return null;
  const n = pts.length, k = Math.min(5, Math.max(1, Math.floor(n / 2))), recientes = pts.slice(-k).reduce((s, p) => s + p.y, 0) / k;
  const ruta = rutaEsperada(pts, esperado, fechaObj);
  const debeHoy = ruta ? ruta.en(hoy) : esperado, brecha = recientes - debeHoy, pct = (recientes / debeHoy) * 100;
  const T = recientes >= esperado ? ['Cumple lo esperado', 'En ruta', 'Cerca', 'Por debajo']
    : ruta ? ['Por delante de la ruta', 'En ruta', 'Un poco atrasada', 'Atrasada'] : ['Cumple lo esperado', 'Casi', 'Cerca', 'Por debajo'];
  const estado = pct >= 100 ? { clave: 'cumple', texto: T[0] } : pct >= 95 ? { clave: 'ruta', texto: T[1] } : pct >= 85 ? { clave: 'cerca', texto: T[2] } : { clave: 'atras', texto: T[3] };
  const paso = pasoEnDias(pts, nivel);
  const yaLlego = pts.findIndex(p => p.y >= esperado);
  let nObj = null, faltan = null, fechaEta = null;
  if (recientes < esperado && ajuste) { nObj = posicionMeta(ajuste, esperado, n); if (nObj) { faltan = nObj - n; fechaEta = sumarDias(pts[n - 1].clave, faltan * paso); } }
  const diasObj = fechaObj ? diffDias(hoy, fechaObj) : null;
  const aTiempo = fechaEta && fechaObj ? diffDias(fechaEta, fechaObj) : null;           // + = llega antes de la fecha; − = llega tarde
  const pasosObj = diasObj != null && diasObj > 0 ? diasObj / paso : null;
  const ritmoNecesario = pasosObj && recientes < esperado ? (esperado - recientes) / pasosObj : null;     // tallos/h que debe ganar por punto
  let ritmoActual = null;
  if (ajuste) ritmoActual = ajuste.a * ajuste.b * n ** (ajuste.b - 1);
  else if (n >= 3) { const t = pts.slice(-Math.min(n, 6)); ritmoActual = (t[t.length - 1].y - t[0].y) / (t.length - 1); }
  return { recientes, esperado, debeHoy, brecha, pct, estado, ruta, yaLlego: yaLlego >= 0 ? pts[yaLlego] : null, nObj, faltan, fechaEta, diasObj, aTiempo, ritmoNecesario, ritmoActual, paso };
}
