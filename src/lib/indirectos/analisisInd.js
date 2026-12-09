/**
 * Análisis PURO de las auditorías de aseguramiento de Indirectos (sin base de datos), pensado para decidir:
 * qué pasa (conformidad), cómo cambió (contra el período anterior y por semana), dónde está el problema (ítems, operarios,
 * supervisoras) y qué hacer (reentrenar, auditar a quien falta, calibrar criterio). Cada regla está escrita aquí y se muestra en pantalla.
 */

/** Ítems que se evalúan en TODAS las labores (seguridad y puesto). El resto es propio de cada labor. */
export const ITEMS_GENERALES = ['Normas de Seguridad', 'Posturas', 'Uso De Distractores', 'Uso EPP', 'Orden y aseo en el puesto de trabajo'];
const GENERALES = new Set(ITEMS_GENERALES.map(x => x.toLowerCase()));
export const esGeneral = item => GENERALES.has(String(item).toLowerCase());

/** Clasificación por % de conformidad promedio (la misma escala para operarios, labores y supervisoras). */
export const ESCALA = [
  { id: 'excelente', min: 0.95, nombre: 'Excelente', icono: 'fa-star' },
  { id: 'bueno', min: 0.85, nombre: 'Bueno', icono: 'fa-circle-check' },
  { id: 'regular', min: 0.75, nombre: 'Regular', icono: 'fa-circle-exclamation' },
  { id: 'critico', min: 0, nombre: 'Crítico', icono: 'fa-triangle-exclamation' }
];
export const clasificar = c => (c === null || c === undefined || Number.isNaN(c) ? { id: 'sin', nombre: 'Sin datos', icono: 'fa-minus' } : ESCALA.find(e => c >= e.min));
/** Con menos de 3 auditorías la calificación de una persona es orientativa. */
export const MIN_AUDITORIAS = 3;
/** Reincidencia: el mismo ítem incumplido 2 o más veces por la misma persona en los últimos 30 días del período. */
export const REINCIDENCIA = { veces: 2, dias: 30 };
/** Cobertura: una persona auditada antes que lleva más de 14 días sin auditoría. */
export const DIAS_SIN_AUDITAR = 14;
/** Calibración: una supervisora cuyo promedio se aleja 8 puntos o más del de las demás (mismas labores). */
export const PUNTOS_CALIBRAR = 0.08;

const DIA = 86400000;
const aFecha = iso => new Date(`${iso}T12:00:00`);
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const sumarDias = (f, n) => { const d = aFecha(f); d.setDate(d.getDate() + n); return iso(d); };
export const diasEntre = (a, b) => Math.round((aFecha(b) - aFecha(a)) / DIA);
const prom = l => (l.length ? l.reduce((s, x) => s + x, 0) / l.length : null);
const conf = a => (a.conf_proceso !== null && a.conf_proceso !== undefined ? Number(a.conf_proceso) : a.evaluados ? 1 - a.incumplimientos / a.evaluados : null);

/** Semana ISO (lunes a domingo) → { clave: '2026-S48', lunes } */
export function semanaDe(f) {
  const d = aFecha(f); const dia = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dia);
  const lunes = iso(d);
  const t = new Date(d); t.setDate(t.getDate() + 3); const ene4 = new Date(t.getFullYear(), 0, 4);
  const n = 1 + Math.round(((t - ene4) / DIA - 3 + ((ene4.getDay() + 6) % 7)) / 7);
  return { clave: `${t.getFullYear()}-S${String(n).padStart(2, '0')}`, num: n, lunes };
}
const minSin = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function filtrar(auds, { desde, hasta, labor, supervisor, persona } = {}) {
  const q = minSin(persona).trim(), palabras = q.split(/\s+/).filter(Boolean);
  return auds.filter(a => (!desde || a.fecha >= desde) && (!hasta || a.fecha <= hasta) && (!labor || a.labor === labor) && (!supervisor || a.supervisor === supervisor)
    && (!palabras.length || palabras.every(w => minSin(a.operario).includes(w) || String(a.colaborador_id || '').includes(w))));
}

/** Indicadores del período. */
export function indicadores(auds) {
  const c = auds.map(conf).filter(x => x !== null);
  return {
    n: auds.length, conformidad: prom(c), perfectas: auds.filter(a => a.evaluados && !a.incumplimientos).length,
    incumplimientos: auds.reduce((s, a) => s + a.incumplimientos, 0), operarios: new Set(auds.map(a => a.operario)).size,
    supervisores: new Set(auds.map(a => a.supervisor).filter(Boolean)).size
  };
}

/** Por semana: auditorías, conformidad promedio e incumplimientos. */
export function porSemana(auds) {
  const m = new Map();
  for (const a of auds) { const s = semanaDe(a.fecha); const x = m.get(s.clave) || { ...s, auds: [] }; x.auds.push(a); m.set(s.clave, x); }
  return [...m.values()].sort((a, b) => a.lunes.localeCompare(b.lunes)).map(s => ({ clave: s.clave, num: s.num, lunes: s.lunes, ...indicadores(s.auds) }));
}

/** Ítems: cuántas veces se evaluó, cuántas no se cumplió, tasa y tendencia (últimas 4 semanas del período contra las 4 anteriores). */
export function porItem(auds, hasta) {
  const fin = hasta || auds.reduce((m, a) => (a.fecha > m ? a.fecha : m), '');
  const corte = fin ? sumarDias(fin, -28) : null, corte2 = fin ? sumarDias(fin, -56) : null;
  const m = new Map();
  for (const a of auds) for (const [item, v] of Object.entries(a.items || {})) {
    const x = m.get(item) || { item, general: esGeneral(item), evaluado: 0, noCumple: 0, labores: new Set(), rec: [0, 0], ant: [0, 0], personas: new Map() };
    x.evaluado++; x.labores.add(a.labor);
    const nc = v === 'No Cumple'; if (nc) { x.noCumple++; x.personas.set(a.operario, (x.personas.get(a.operario) || 0) + 1); }
    if (corte && a.fecha > corte) { x.rec[0]++; if (nc) x.rec[1]++; } else if (corte2 && a.fecha > corte2) { x.ant[0]++; if (nc) x.ant[1]++; }
    m.set(item, x);
  }
  const total = [...m.values()].reduce((s, x) => s + x.noCumple, 0);
  let acum = 0;
  return [...m.values()].sort((a, b) => b.noCumple - a.noCumple || a.item.localeCompare(b.item)).map(x => {
    acum += x.noCumple;
    const tasaRec = x.rec[0] ? x.rec[1] / x.rec[0] : null, tasaAnt = x.ant[0] ? x.ant[1] / x.ant[0] : null;
    return { item: x.item, general: x.general, labores: [...x.labores], evaluado: x.evaluado, noCumple: x.noCumple, tasa: x.evaluado ? x.noCumple / x.evaluado : 0,
      parte: total ? x.noCumple / total : 0, acumulado: total ? acum / total : 0, tasaRec, tasaAnt, cambio: tasaRec !== null && tasaAnt !== null ? tasaRec - tasaAnt : null,
      personas: [...x.personas.entries()].sort((a, b) => b[1] - a[1]).map(([nombre, veces]) => ({ nombre, veces })) };
  });
}

/** Mapa ítem × semana: tasa de incumplimiento (solo ítems con al menos 1 incumplimiento). */
export function mapaItemSemana(auds, maxSemanas = 12) {
  const semanas = porSemana(auds).slice(-maxSemanas).map(s => s.clave);
  const dentro = new Set(semanas);
  const m = new Map();
  for (const a of auds) {
    const s = semanaDe(a.fecha).clave; if (!dentro.has(s)) continue;
    for (const [item, v] of Object.entries(a.items || {})) {
      const x = m.get(item) || { item, celdas: new Map(), total: 0 };
      const c = x.celdas.get(s) || { ev: 0, nc: 0 }; c.ev++; if (v === 'No Cumple') { c.nc++; x.total++; } x.celdas.set(s, c); m.set(item, x);
    }
  }
  const filas = [...m.values()].filter(x => x.total > 0).sort((a, b) => b.total - a.total)
    .map(x => ({ item: x.item, total: x.total, celdas: semanas.map(s => { const c = x.celdas.get(s); return c ? { ev: c.ev, nc: c.nc, tasa: c.nc / c.ev } : null; }) }));
  return { semanas, filas };
}

/** Por operario: auditorías, conformidad, tendencia, ítem que más falla, última auditoría, reincidencias. */
export function porOperario(auds, hasta) {
  const fin = hasta || auds.reduce((m, a) => (a.fecha > m ? a.fecha : m), '');
  const m = new Map();
  for (const a of [...auds].sort((x, y) => x.fecha.localeCompare(y.fecha))) { const x = m.get(a.operario) || []; x.push(a); m.set(a.operario, x); }
  return [...m.entries()].map(([nombre, l]) => {
    const c = l.map(conf).filter(x => x !== null);
    const items = new Map(), recientes = new Map();
    for (const a of l) for (const [it, v] of Object.entries(a.items || {})) if (v === 'No Cumple') {
      items.set(it, (items.get(it) || 0) + 1);
      if (fin && diasEntre(a.fecha, fin) <= REINCIDENCIA.dias) recientes.set(it, (recientes.get(it) || 0) + 1);
    }
    const top = [...items.entries()].sort((a, b) => b[1] - a[1]);
    const ult3 = prom(l.slice(-3).map(conf).filter(x => x !== null)), prev = prom(l.slice(-6, -3).map(conf).filter(x => x !== null));
    const conformidad = prom(c);
    const ultima = l.at(-1);
    return {
      nombre, codigo: l.find(a => a.colaborador_id)?.colaborador_id || null, labores: [...new Set(l.map(a => a.labor))], n: l.length, conformidad, clase: clasificar(conformidad),
      pocos: l.length < MIN_AUDITORIAS, perfectas: l.filter(a => a.evaluados && !a.incumplimientos).length, incumplimientos: l.reduce((s, a) => s + a.incumplimientos, 0),
      top: top.slice(0, 3).map(([item, veces]) => ({ item, veces })), reincide: [...recientes.entries()].filter(([, v]) => v >= REINCIDENCIA.veces).map(([item, veces]) => ({ item, veces })),
      ultima: ultima.fecha, ultimaConf: conf(ultima), diasSin: fin ? diasEntre(ultima.fecha, fin) : null, tendencia: ult3 !== null && prev !== null ? ult3 - prev : null,
      supervisores: [...new Set(l.map(a => a.supervisor).filter(Boolean))], auditorias: l
    };
  }).sort((a, b) => (a.conformidad ?? 2) - (b.conformidad ?? 2) || b.n - a.n);
}

/** Por supervisora: cuántas auditorías hace, a cuántas personas, con qué criterio (su promedio frente al de las demás en las mismas labores). */
export function porSupervisor(auds, hasta) {
  const fin = hasta || auds.reduce((m, a) => (a.fecha > m ? a.fecha : m), '');
  const m = new Map();
  for (const a of auds) { const k = a.supervisor || 'Sin supervisora'; const x = m.get(k) || []; x.push(a); m.set(k, x); }
  const semanas = porSemana(auds).slice(-6).map(s => s.clave);
  return [...m.entries()].map(([nombre, l]) => {
    const labores = new Set(l.map(a => a.labor));
    const otras = auds.filter(a => (a.supervisor || 'Sin supervisora') !== nombre && labores.has(a.labor));
    const mio = prom(l.map(conf).filter(x => x !== null)), demas = prom(otras.map(conf).filter(x => x !== null));
    const porSem = semanas.map(s => l.filter(a => semanaDe(a.fecha).clave === s).length);
    const ultima = l.reduce((x, a) => (a.fecha > x ? a.fecha : x), '');
    return { nombre, n: l.length, operarios: new Set(l.map(a => a.operario)).size, labores: [...labores], conformidad: mio, demas, diferencia: mio !== null && demas !== null && otras.length >= 10 ? mio - demas : null,
      incumplimientos: l.reduce((s, a) => s + a.incumplimientos, 0), hallazgo: l.length ? l.filter(a => a.incumplimientos > 0).length / l.length : 0, porSem, semanas, ultima, diasSin: fin && ultima ? diasEntre(ultima, fin) : null };
  }).sort((a, b) => b.n - a.n);
}

/** Por labor. */
export function porLabor(auds) {
  const m = new Map();
  for (const a of auds) { const x = m.get(a.labor) || []; x.push(a); m.set(a.labor, x); }
  return [...m.entries()].map(([labor, l]) => ({ labor, ...indicadores(l), clase: clasificar(prom(l.map(conf).filter(x => x !== null))) })).sort((a, b) => b.n - a.n);
}

/** Lista de acciones, de la más urgente a la menos, cada una con su porqué en números. */
export function decisiones({ operarios, items, supervisores, lista = [], hasta }) {
  const out = [];
  for (const o of operarios.filter(o => o.reincide.length)) {
    const r = [...o.reincide].sort((a, b) => b.veces - a.veces);
    out.push({ tipo: 'reentrenar', peso: 100 + r[0].veces * 5 + r.length, quien: o.nombre, sub: o.labores.join(', '), item: r[0].item,
      que: `Reentrenar en ${r.slice(0, 3).map(x => `«${x.item}» (${x.veces} veces)`).join(', ')}${r.length > 3 ? ` y ${r.length - 3} ítem${r.length - 3 === 1 ? '' : 's'} más` : ''}: lo repitió en los últimos ${REINCIDENCIA.dias} días.` });
  }
  for (const o of operarios.filter(o => o.clase.id === 'critico' && !o.pocos)) out.push({ tipo: 'critico', peso: 90, quien: o.nombre, sub: `${o.n} auditorías · ${o.labores.join(', ')}`,
    que: `Conformidad ${pct(o.conformidad)} (Crítico, menos de 75 %). Acompañamiento en el puesto y nueva auditoría esta semana.` });
  const peor = items.filter(i => i.noCumple > 0)[0];
  if (peor) out.push({ tipo: 'item', peso: 80, quien: peor.item, sub: peor.general ? 'Ítem general (todas las labores)' : `Ítem de ${peor.labores.join(', ')}`,
    que: `Es el que más baja la conformidad: ${peor.noCumple} incumplimientos (${pct(peor.parte)} del total). Charla corta al equipo y reforzar el estándar.`, item: peor.item });
  for (const i of items.filter(i => i.cambio !== null && i.cambio >= 0.1 && i.noCumple >= 3).slice(0, 3)) out.push({ tipo: 'empeora', peso: 70, quien: i.item, sub: 'Va empeorando',
    que: `En las últimas 4 semanas falla el ${pct(i.tasaRec)} de las veces; en las 4 anteriores, el ${pct(i.tasaAnt)}.`, item: i.item });
  for (const s of supervisores.filter(s => s.n >= 10 && s.diferencia !== null && Math.abs(s.diferencia) >= PUNTOS_CALIBRAR)) out.push({ tipo: 'calibrar', peso: 60, quien: s.nombre, sub: `${s.n} auditorías`,
    que: `Califica ${s.diferencia > 0 ? 'más alto' : 'más bajo'} que las demás en las mismas labores (${pct(s.conformidad)} frente a ${pct(s.demas)}). Auditar juntas una vez para unificar criterio.` });
  const sinAud = operarios.filter(o => o.diasSin !== null && o.diasSin > DIAS_SIN_AUDITAR && o.diasSin <= 90).sort((a, b) => b.diasSin - a.diasSin);
  if (sinAud.length) out.push({ tipo: 'cobertura', peso: 50, quien: `${sinAud.length} persona${sinAud.length === 1 ? '' : 's'} sin auditoría reciente`, sub: `Entre ${DIAS_SIN_AUDITAR} y 90 días`,
    que: 'Programar su auditoría: ' + sinAud.slice(0, 5).map(o => `${o.nombre.split(' ').slice(0, 2).join(' ')} (${o.diasSin} d)`).join(', ') + (sinAud.length > 5 ? '…' : '') });
  const viejas = operarios.filter(o => o.diasSin !== null && o.diasSin > 90);
  if (viejas.length) out.push({ tipo: 'antiguas', peso: 45, quien: `${viejas.length} persona${viejas.length === 1 ? '' : 's'} sin auditoría hace más de 90 días`, sub: 'Puede que ya no estén en indirectos',
    que: viejas.slice(0, 5).map(o => o.nombre.split(' ').slice(0, 2).join(' ')).join(', ') + (viejas.length > 5 ? '…' : '.') + ' Confirma si siguen; si siguen, audítalas.' });
  const auditados = new Set(operarios.map(o => o.nombre));
  const nunca = lista.filter(p => !auditados.has(p.nombre));
  if (lista.length && nunca.length) out.push({ tipo: 'nunca', peso: 40, quien: `${nunca.length} de ${lista.length} de la lista OPERARIOS`, sub: 'Sin ninguna auditoría en el período',
    que: 'Revisa si siguen en indirectos y prográmales su primera auditoría.' });
  return out.sort((a, b) => b.peso - a.peso);
}

export const pct = (x, d = 0) => (x === null || x === undefined || Number.isNaN(x) ? '—' : `${(x * 100).toFixed(d).replace('.', ',')} %`);
export const puntos = x => (x === null || x === undefined ? '—' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(Math.round(x * 100))} pts`);
