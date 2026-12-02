/* Instantánea del TIC para la credencial QR. Se arma con el MISMO tablero que ya está en pantalla (o que se calcula una sola vez), así no se repite
   ningún proceso: lo que se ve en el TIC es lo que se guarda y lo que se muestra al escanear. Es compacta (< 30 KB) y solo trae lo necesario. */
import { nivelIndice } from './colaboradorCalculos';

const r1 = n => (n == null || Number.isNaN(n) ? null : Math.round(n * 10) / 10);
const r2 = n => (n == null || Number.isNaN(n) ? null : Math.round(n * 100) / 100);
const dia = d => (d ? { fecha: d.fecha, rend: Math.round(d.rend) } : null);

export function instantaneaTIC(t) {
  if (!t) return null;
  const r = t.resumen, nivel = nivelIndice(t.indice?.score);
  const razones = Object.entries(r.razones || {}).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => [t.devolucion?.razonesNombre?.[k] || k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()), n]);
  return {
    v: 1,
    periodo: { tipo: t.periodo.tipo, desde: t.periodo.desde, hasta: t.periodo.hasta },
    meta_hora: t.metaHora,
    indice: t.indice?.score == null ? null : { score: t.indice.score, nivel: nivel.etiqueta, tono: nivel.tono, partes: (t.indice.partes || []).map(p => ({ k: p.k, v: Math.round(p.v), peso: p.peso })) },
    rendimiento: {
      dias: r.diasTrabajados, tallos: r.tallos, horas: r.horas, promedio: r.promedioRend, pct: r1(r.pct), ponderado: r.ponderado,
      cumplieron: r.cumplieron, dias_meta_pct: r.diasMetaPct, mejor: dia(r.mejor), peor: dia(r.peor), racha: r.rachaCumple,
      previo: t.resumenPrevio?.diasTrabajados ? t.resumenPrevio.promedioRend : null
    },
    calidad: t.devolucion?.enModulo ? { devol: r.devol, por_dia: r2(r.devolPorDia), ref_general: r2(t.comparativa?.devolPorDia?.general), ref_equipo: r2(t.comparativa?.devolPorDia?.equipo), razones } : null,
    presentismo: r.presentismo == null ? null : { laborados: r.diasLaborados, asistidos: r.diasAsistidos, pct: r.presentismo, especiales: r.diasEspeciales },
    equipo: { formadora: t.asignacion?.formadora || null, linea: t.asignacion?.linea || null, companeros: t.asignacion?.equipo ?? null, puesto: t.ranking?.puesto ?? null, total: t.ranking?.total ?? null,
              rend_persona: t.comparativa?.rendimiento?.persona ?? null, rend_equipo: t.comparativa?.rendimiento?.equipo ?? null, rend_general: t.comparativa?.rendimiento?.general ?? null },
    lecturas: (t.lecturas || []).slice(0, 8).map(l => ({ tono: l.tono, texto: l.texto })),
    dias: (t.dias || []).map(d => [d.fecha.slice(5), d.rend == null ? null : Math.round(d.rend)])
  };
}
