/**
 * Empaque por rango de fechas: se usa para el QR/TIC (foto por persona) y para el modo presentación.
 * Reutiliza resumenDia día por día, así las horas (almuerzo y tiempos muertos) y las metas se calculan igual que en la pantalla de Empaque.
 */
import { bon } from '../bonificaciones/baseBon';
import { resumenDia, leerRolesPersonas, leerMetas, TIPOS, META_DE, hoyISO } from './datos';

async function todo(tabla, desde, hasta, orden = 'fecha', opcional = false) {
  const out = [];
  for (let a = 0; a < 20000; a += 1000) {
    const r = await bon.from(tabla).select('*').gte('fecha', desde).lte('fecha', hasta).order(orden).range(a, a + 999);
    if (r.error) { if (opcional) return out; throw new Error(r.error.message); }
    out.push(...(r.data || []));
    if ((r.data || []).length < 1000) break;
  }
  return out;
}
export async function cargarRango(desde, hasta) {
  const [horas, muertos, diaPersona, calidad, roles, metas, reporte, registros] = await Promise.all([todo('emp_hora', desde, hasta), todo('emp_tiempo_muerto', desde, hasta), todo('emp_dia_persona', desde, hasta), todo('emp_calidad', desde, hasta), leerRolesPersonas(), leerMetas(), todo('emp_reporte', desde, hasta, 'fecha', true), todo('emp_registro', desde, hasta, 'fecha', true)]);
  return { desde, hasta, horas, muertos, diaPersona, calidad, roles, metas, reporte, registros };
}
/** Cuenta por persona en todo el rango: { id → { rol, dias, tipos:{t:{cant,horas,rend,pct}}, calidad:{labor:{pct,n}}, muertos } }. */
export function resumenRango(R, personas, cfg) {
  const fechas = [...new Set([...R.horas, ...R.muertos, ...R.diaPersona, ...(R.reporte || []), ...(R.registros || [])].map(r => String(r.fecha).slice(0, 10)))].sort();
  const acc = new Map();
  for (const f of fechas) {
    const D = { fecha: f, roles: R.roles, diaPersona: R.diaPersona.filter(r => String(r.fecha).slice(0, 10) === f), horas: R.horas.filter(r => String(r.fecha).slice(0, 10) === f), muertos: R.muertos.filter(r => String(r.fecha).slice(0, 10) === f), reporte: (R.reporte || []).filter(r => String(r.fecha).slice(0, 10) === f), registros: (R.registros || []).filter(r => String(r.fecha).slice(0, 10) === f), calidad: [] };
    for (const x of resumenDia(D, personas, R.metas, cfg, hoyISO())) {
      const a = acc.get(x.id) || { id: x.id, nombre: x.nombre, roles: {}, dias: 0, muertos: 0, tipos: Object.fromEntries(TIPOS.map(([t]) => [t, { cant: 0, horas: 0, dias: 0 }])), porDia: [] };
      if (x.rol) a.roles[x.rol] = (a.roles[x.rol] || 0) + 1;
      const trabajo = TIPOS.some(([t]) => x.cant[t] > 0);
      if (trabajo) a.dias++;
      a.muertos += x.minutosMuertos;
      for (const [t] of TIPOS) if (x.cant[t] > 0) { a.tipos[t].cant += x.cant[t]; a.tipos[t].horas += (x.horasTipo?.[t] ?? x.horas); a.tipos[t].dias++; }
      a.porDia.push({ fecha: f, cant: x.cant, horas: x.horas });
      acc.set(x.id, a);
    }
  }
  const cal = new Map();
  for (const c of R.calidad) { const k = Number(c.persona_id); const m = cal.get(k) || {}; const l = m[c.labor] || { s: 0, n: 0 }; l.s += Number(c.puntaje); l.n++; m[c.labor] = l; cal.set(k, m); }
  const ids = new Set([...acc.keys(), ...cal.keys()]);
  const out = new Map();
  for (const id of ids) {
    const a = acc.get(id) || { id, nombre: R.calidad.find(c => Number(c.persona_id) === id)?.nombre, roles: {}, dias: 0, muertos: 0, tipos: Object.fromEntries(TIPOS.map(([t]) => [t, { cant: 0, horas: 0, dias: 0 }])), porDia: [] };
    const tipos = {};
    for (const [t] of TIPOS) { const x = a.tipos[t]; const rend = x.horas > 0 ? x.cant / x.horas : 0; tipos[t] = { cant: x.cant, horas: Math.round(x.horas * 100) / 100, dias: x.dias, rend, pct: x.cant > 0 ? rend / R.metas[META_DE[t]] : null }; }
    const calidad = Object.fromEntries(Object.entries(cal.get(id) || {}).map(([l, v]) => [l, { pct: v.s / v.n, n: v.n }]));
    const rol = R.roles.get(id) || Object.entries(a.roles).sort((x, y) => y[1] - x[1])[0]?.[0] || null;
    out.set(id, { id, nombre: a.nombre, rol, dias: a.dias, muertos: a.muertos, tipos, calidad, porDia: a.porDia });
  }
  return out;
}
/** Lo que se guarda en la foto del QR de cada persona (compacto). null si no tiene nada de empaque en el período. */
export function fotoEmpaque(r, desde, hasta, metas) {
  if (!r || (!r.dias && !Object.keys(r.calidad).length)) return null;
  return {
    v: 1, desde, hasta, rol: r.rol, dias: r.dias, muertos: r.muertos,
    tipos: TIPOS.filter(([t]) => r.tipos[t].cant > 0).map(([t, n, u]) => ({ t, n, u, cant: Math.round(r.tipos[t].cant), horas: r.tipos[t].horas, rend: Math.round(r.tipos[t].rend * 10) / 10, meta: metas[META_DE[t]], pct: r.tipos[t].pct == null ? null : Math.round(r.tipos[t].pct * 1000) / 10 })),
    calidad: Object.entries(r.calidad).map(([l, v]) => [l, Math.round(v.pct * 10) / 10, v.n])
  };
}

/** Empaque de hoy para el modo presentación: { fecha, metas, filas } (filas = resumenDia, solo quien tiene algo registrado). */
export async function cargarEmpaqueHoy() {
  const { cargarDia } = await import('./datos'), { getConfig } = await import('../db');
  const [D, metas, cfg] = await Promise.all([cargarDia(hoyISO()), leerMetas(), getConfig().catch(() => null)]);
  const filas = resumenDia(D, [], metas, cfg).filter(f => TIPOS.some(([t]) => f.cant[t] > 0));
  return { fecha: D.fecha, metas, filas };
}
