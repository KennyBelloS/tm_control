import { useMemo } from 'react';
import { SEMAFORO } from '../../lib/formacion';

const ORDEN = ['destacado', 'en_camino', 'atencion', 'riesgo', 'sin_datos'];
const nombreCorto = n => String(n || '').split(/\s+/).slice(0, 2).join(' ');
const lista = xs => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);

/**
 * Panorama: en una mirada, cómo va el grupo en formación y qué decisión pide hoy.
 * El anillo es el % del grupo que va en camino o mejor; la frase y los hallazgos salen solos de los datos (con los filtros aplicados).
 */
export default function PanoramaForm({ lista: todas }) {
  const enCurso = todas.filter(a => a.f.estado === 'formacion');
  const d = useMemo(() => {
    const cuenta = Object.fromEntries(ORDEN.map(k => [k, enCurso.filter(a => a.semaforo === k).length]));
    const n = enCurso.length, bien = cuenta.destacado + cuenta.en_camino;
    const conMeta = enCurso.filter(a => a.ultimoMeta).map(a => a.ultimoMeta.pct).sort((x, y) => x - y);
    const med = conMeta.length ? conMeta[conMeta.length >> 1] : null;
    const riesgo = enCurso.filter(a => a.semaforo === 'riesgo').map(a => nombreCorto(a.persona.nombre));
    const listas = enCurso.filter(a => a.accion?.tipo === 'aprobar').map(a => nombreCorto(a.persona.nombre));
    const decidir = enCurso.filter(a => a.accion?.tipo === 'decidir').map(a => nombreCorto(a.persona.nombre));
    const faltas = enCurso.filter(a => a.ausencias >= 2).map(a => nombreCorto(a.persona.nombre));
    // formadora que mejor y peor acompaña (con 2 o más formadoras con datos)
    const porF = new Map();
    for (const a of enCurso) if (a.ultimoMeta) { const g = porF.get(a.formadora) || []; g.push(a.ultimoMeta.pct); porF.set(a.formadora, g); }
    const fs = [...porF.entries()].map(([f, v]) => ({ f, p: Math.round(v.reduce((s, x) => s + x, 0) / v.length), n: v.length })).sort((x, y) => y.p - x.p);
    return { cuenta, n, bien, pctBien: n ? Math.round(bien / n * 100) : 0, med, riesgo, listas, decidir, faltas, fs };
  }, [enCurso]);

  if (!d.n) return null;
  const titular = d.riesgo.length
    ? `${d.bien} de ${d.n} van en camino; ${d.riesgo.length === 1 ? `${d.riesgo[0]} necesita` : `${d.riesgo.length} personas necesitan`} atención hoy.`
    : d.pctBien === 100 ? `Las ${d.n} personas van en camino o mejor.` : `${d.bien} de ${d.n} van en camino; nadie está en riesgo.`;
  const hallazgos = [];
  if (d.med != null) hallazgos.push({ i: d.med >= 100 ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down', t: <>El grupo produce el <b>{d.med} %</b> de lo esperado (mediana del último día){d.med >= 100 ? ', por encima de la curva.' : ', por debajo de la curva.'}</> });
  if (d.listas.length) hallazgos.push({ i: 'fa-user-check', t: <><b>{lista(d.listas)}</b> {d.listas.length === 1 ? 'ya está lista' : 'ya están listas'} para aprobar.</> });
  if (d.decidir.length) hallazgos.push({ i: 'fa-flag-checkered', t: <><b>{lista(d.decidir)}</b> {d.decidir.length === 1 ? 'terminó' : 'terminaron'} sin llegar al estándar: hay que decidir.</> });
  if (d.riesgo.length) hallazgos.push({ i: 'fa-circle-exclamation', t: <>En riesgo: <b>{lista(d.riesgo)}</b>.</> });
  if (d.faltas.length) hallazgos.push({ i: 'fa-calendar-xmark', t: <>Con días sin registro: <b>{lista(d.faltas)}</b>. Verificar asistencia.</> });
  if (d.fs.length >= 2 && d.fs[0].p - d.fs.at(-1).p >= 15) hallazgos.push({ i: 'fa-people-group', t: <>Entre formadores hay <b>{d.fs[0].p - d.fs.at(-1).p} puntos</b> de diferencia: {d.fs[0].f} ({d.fs[0].p} %) frente a {d.fs.at(-1).f} ({d.fs.at(-1).p} %).</> });

  const R = 54, C = 2 * Math.PI * R;
  return (
    <section className="fo-panorama" aria-label="Panorama del grupo">
      <div className="fo-anillo" role="img" aria-label={`${d.pctBien} % del grupo va en camino o mejor`}>
        <svg viewBox="0 0 140 140"><circle cx="70" cy="70" r={R} className="fo-anillo-fondo" /><circle cx="70" cy="70" r={R} className="fo-anillo-valor" style={{ strokeDasharray: `${C * d.pctBien / 100} ${C}` }} /></svg>
        <div><b>{d.pctBien}<small>%</small></b><span>en camino</span></div>
      </div>
      <div className="fo-pan-texto">
        <small>Panorama de hoy · {d.n} {d.n === 1 ? 'persona' : 'personas'} en formación</small>
        <h2>{titular}</h2>
        <ul>{hallazgos.slice(0, 4).map((h, i) => <li key={i}><i className={`fa-solid ${h.i}`}></i><span>{h.t}</span></li>)}</ul>
      </div>
      <div className="fo-reparto" aria-label="Reparto por estado">
        <div className="fo-reparto-barra">{ORDEN.filter(k => d.cuenta[k]).map(k => <i key={k} className={`fo-r-${k}`} style={{ flexGrow: d.cuenta[k] }} title={`${SEMAFORO[k].t}: ${d.cuenta[k]}`} />)}</div>
        <ul>{ORDEN.map(k => <li key={k} className={d.cuenta[k] ? '' : 'fo-cero'}><i className={`fo-r-${k}`}></i><span>{SEMAFORO[k].t}</span><b>{d.cuenta[k]}</b></li>)}</ul>
      </div>
    </section>
  );
}
