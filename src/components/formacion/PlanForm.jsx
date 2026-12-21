import { TEMAS, temasDelDia } from '../../lib/formacionContenido';
import { hoyISO, fCorta, SEMAFORO } from '../../lib/formacion';
import { ChipSemaforo } from './ResumenForm';

/** v1.58.0 · Plan de trabajo de UNA persona: lo que toca cada día (instrucción de trabajo + ayuda frecuente) y lo ya visto según la bitácora. */
export function PlanPersona({ a }) {
  const vistos = a.temasVistos || new Set();
  const visto = k => a.dias.find(d => Array.isArray(d.bitacora?.temas) && d.bitacora.temas.includes(k));
  const pendientesAtrasados = TEMAS.filter(t => !vistos.has(t.k) && Math.min(a.n, t.hasta >= 9 ? a.n : t.hasta) < a.diaActual);
  return (
    <section className="fo-plan">
      <h3><i className="fa-solid fa-list-check"></i> Plan de trabajo <small>{vistos.size} de {TEMAS.length} temas vistos</small></h3>
      {pendientesAtrasados.length > 0 && a.f.estado === 'formacion' && <p className="alert warning" style={{ fontSize: 13 }}><i className="fa-solid fa-clock"></i> Ya debían haberse visto: {pendientesAtrasados.map(t => t.t).join(', ')}.</p>}
      <ol className="fo-plan-dias">
        {a.dias.map(d => {
          const ts = temasDelDia(d.n, a.n);
          return <li key={d.n} className={d.n === a.diaActual && a.f.estado === 'formacion' ? 'fo-plan-hoy' : d.n < a.diaActual ? 'fo-plan-pasado' : ''}>
            <b>Día {d.n}</b><small>{fCorta(d.fecha)}{d.n === a.diaActual && a.f.estado === 'formacion' ? ' · hoy' : ''}</small>
            <ul>{ts.map(t => { const v = visto(t.k); return <li key={t.k} className={v ? 'fo-plan-ok' : ''} title={t.d}><i className={`fa-solid ${v ? 'fa-circle-check' : t.icono}`}></i> {t.t}{v && v.n !== d.n ? <small> (día {v.n})</small> : null}</li>; })}</ul>
          </li>;
        })}
      </ol>
    </section>
  );
}

/** Plan de HOY para todos los que están en formación: qué toca, qué falta anotar y quién necesita atención. */
export default function PlanHoy({ lista, ctx }) {
  const hoy = hoyISO();
  const enCurso = lista.filter(a => a.f.estado === 'formacion');
  if (!enCurso.length) return <p className="fo-vacio">Nadie en formación con estos filtros.</p>;
  return (
    <div className="fo-planhoy">
      <p className="fo-nota-graf">Para cada persona en formación: el día en que va, lo que toca hoy según el plan (instrucción de trabajo y ayuda frecuente) y si ya se anotó su día en la bitácora.</p>
      <div className="fo-planhoy-grid">
        {enCurso.map(a => {
          const d = a.dias.find(x => x.fecha === hoy) || a.dias[a.diaActual - 1];
          const ts = temasDelDia(a.diaActual || 1, a.n).filter(t => !(a.temasVistos || new Set()).has(t.k) || t.k === 'af');
          const anotado = d?.bitacora;
          return <button key={a.f.id} className={`fo-planhoy-card fo-s-${a.semaforo}`} onClick={() => ctx.abrir(a.f.id)}>
            <header><b>{a.persona.nombre}</b><ChipSemaforo s={a.semaforo} /></header>
            <small>{a.formadora} · {a.linea} · día {a.diaActual} de {a.n}</small>
            <ul>{ts.map(t => <li key={t.k}><i className={`fa-solid ${t.icono}`}></i> {t.t}</li>)}</ul>
            <em className={anotado ? 'fo-ok' : 'fo-falta'}>{anotado ? <><i className="fa-solid fa-circle-check"></i> Día anotado en la bitácora</> : <><i className="fa-solid fa-pen-to-square"></i> Falta anotar el día de hoy</>}</em>
            {a.accion && <em className="fo-sug-acc"><i className="fa-solid fa-lightbulb"></i> {a.accion.t}</em>}
          </button>;
        })}
      </div>
      <p className="fo-pie">Orden: primero quien va en riesgo ({SEMAFORO.riesgo.t}).</p>
    </div>
  );
}
