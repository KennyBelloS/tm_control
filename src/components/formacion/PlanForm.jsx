import { useMemo, useState } from 'react';
import { TEMAS, TEMA, temasDelDia, ETAPAS, ETAPA, SIETE_PASOS, AF_PASOS, AF_KIT, AF_EJEMPLO, DESGLOSE, diaPlan, pasosTema } from '../../lib/formacionContenido';
import { hoyISO, fCorta, SEMAFORO, fDesv, PROCESOS } from '../../lib/formacion';
import { ChipSemaforo } from './ResumenForm';

/**
 * v1.70.0 · PLAN DE TRABAJO de una persona. Cada día tiene nombre, etapa de la Instrucción de trabajo (Preparar · Presentar · Comprobar ·
 * Seguimiento), meta, cómo enseñar ese día, el dojo que lo acompaña y una pregunta poderosa para hacerle. Cada tema se toca y abre su ficha
 * («qué es» y sus pasos, sacados de las fichas de la Ruta de formación y de los videos de Material). Lo visto sale de la bitácora.
 */

/** Ficha de un tema: qué es, sus pasos y, si tiene, la ficha especial (7 pasos, ayuda frecuente o la hoja de desglose de la labor). */
export function FichaTema({ t, proceso, irA, onCerrar }) {
  const pasos = pasosTema(t, proceso);
  return <article className="pl-ficha" style={{ '--c': ETAPA[t.etapa]?.c || '#166534' }} aria-live="polite">
    <header>
      <span className="pl-ficha-ic"><i className={`fa-solid ${t.icono}`}></i></span>
      <div><small>{ETAPA[t.etapa]?.t ? `Etapa · ${ETAPA[t.etapa].t}` : 'Tema del plan'}</small><h4>{t.t}</h4><p className="pl-ficha-sub">{t.sub}</p></div>
      {onCerrar && <button type="button" className="pl-x" onClick={onCerrar} aria-label="Cerrar la ficha"><i className="fa-solid fa-xmark"></i></button>}
    </header>
    <p className="pl-que"><b>¿Qué es?</b> {t.que || t.d}</p>
    {t.especial === 'siete' && <SietePasos />}
    {t.especial === 'af' && <AyudaFrecuente />}
    {t.especial === 'desglose' && <Desglose proceso={proceso} />}
    {!t.especial && pasos.length > 0 && <ol className="pl-pasos">{pasos.map((x, i) => <li key={i}><span>{i + 1}</span>{x}</li>)}</ol>}
    <footer>
      <small><i className="fa-solid fa-book"></i> {t.fuente}</small>
      {t.video && irA && <button type="button" className="pl-link" onClick={() => irA('material')}><i className="fa-solid fa-play"></i> Ver el video en Material</button>}
    </footer>
  </article>;
}

export function SietePasos({ compacto = false }) {
  return <ol className={`pl-siete ${compacto ? 'compacto' : ''}`}>{SIETE_PASOS.map((p, i) => <li key={p.t} style={{ '--i': i }}>
    <span className="pl-siete-n">{i + 1}</span>
    <div><b><i className={`fa-solid ${p.icono}`}></i> {p.t}</b><p>{p.d}</p>{!compacto && <em>{p.ej}</em>}</div>
  </li>)}</ol>;
}

export function AyudaFrecuente() {
  const e = AF_EJEMPLO, conf = Math.round((e.muestra - e.defectos) / e.muestra * 100);
  return <div className="pl-af">
    <ol className="pl-af-pasos">{AF_PASOS.map((p, i) => <li key={p.t}><header><span>{i + 1}</span><b><i className={`fa-solid ${p.icono}`}></i> {p.t}</b><small>Conversación: {p.ce}</small></header>
      <ul>{p.b.map(x => <li key={x}>{x}</li>)}</ul></li>)}</ol>
    <div className="pl-af-datos">
      <p><b>Conformidad</b> = (muestra − defectos) ÷ muestra. Ejemplo del video: de {e.muestra} tallos, {e.defectos} no conformes → <b>{conf} %</b> (el mínimo que se dice en el video es {e.minimo} %).</p>
      <p><b>Rendimiento parcial</b> = tallos ÷ horas. Ejemplo: {e.tallos.toLocaleString('es-CO')} tallos de {e.desde} a {e.hasta} (2 horas) → <b>{(e.tallos / 2).toLocaleString('es-CO')} t/h</b>.</p>
      <p className="pl-kit"><b>Kit de herramientas:</b> {AF_KIT.map(k => <span key={k}>{k}</span>)}</p>
    </div>
  </div>;
}

export function Desglose({ proceso }) {
  const [p, setP] = useState(DESGLOSE[proceso] ? proceso : 'clasificacion');
  const h = DESGLOSE[p];
  return <div className="pl-des">
    <div className="pl-des-tabs" role="tablist">{Object.entries(DESGLOSE).map(([k, x]) => <button key={k} type="button" role="tab" aria-selected={p === k} className={p === k ? 'on' : ''} onClick={() => setP(k)}>{x.t}</button>)}</div>
    <dl className="pl-des-cab"><div><dt>Partes</dt><dd>{h.partes}</dd></div><div><dt>Herramientas</dt><dd>{h.herr}</dd></div><div><dt>EPP</dt><dd>{h.epp}</dd></div></dl>
    <div className="pl-des-tabla" role="table">
      <div className="pl-des-fila cab" role="row"><span role="columnheader">Paso importante</span><span role="columnheader">Punto clave (cómo)</span><span role="columnheader">Razón (por qué)</span></div>
      {h.filas.map((f, i) => <div key={f.p} className="pl-des-fila" role="row">
        <span role="cell"><b>{i + 1}</b> {f.p}</span>
        <span role="cell"><ul>{f.kc.map(x => <li key={x}>{x}</li>)}</ul></span>
        <span role="cell"><ul>{f.rz.map(x => <li key={x}>{x}</li>)}</ul></span>
      </div>)}
    </div>
  </div>;
}

/** La franja de las 4 etapas con la etapa en la que va la persona. */
function Etapas({ actual }) {
  return <ol className="pl-etapas" aria-label="Etapas de la Instrucción de trabajo">{ETAPAS.map((e, i) => {
    const k = ETAPAS.findIndex(x => x.k === actual);
    return <li key={e.k} className={i < k ? 'hecha' : i === k ? 'ahora' : ''} style={{ '--c': e.c }}>
      <span><i className={`fa-solid ${i < k ? 'fa-check' : e.icono}`}></i></span><b>{e.t}</b><small>{e.d}</small></li>;
  })}</ol>;
}

export function PlanPersona({ a, irA }) {
  const [tema, setTema] = useState(null);
  const vistos = a.temasVistos || new Set();
  const visto = k => a.dias.find(d => Array.isArray(d.bitacora?.temas) && d.bitacora.temas.includes(k));
  const enCurso = a.f.estado === 'formacion';
  const pendientesAtrasados = TEMAS.filter(t => !vistos.has(t.k) && Math.min(a.n, t.hasta >= 9 ? a.n : t.hasta) < a.diaActual);
  const hoyPlan = diaPlan(Math.max(1, a.diaActual || 1), a.n);
  const pct = Math.round(vistos.size / TEMAS.length * 100);
  const abrir = k => setTema(x => (x === k ? null : k));
  return (
    <section className="fo-plan pl">
      <header className="pl-cab">
        <div className="pl-anillo" style={{ '--p': pct }} aria-label={`${vistos.size} de ${TEMAS.length} temas vistos`}><b>{vistos.size}</b><small>de {TEMAS.length}</small></div>
        <div><h3><i className="fa-solid fa-list-check"></i> Plan de trabajo</h3>
          <p>{enCurso ? <>Hoy va en el <b>día {a.diaActual}</b>: «{hoyPlan.t}». </> : null}Toca un tema para ver qué es y cómo se hace. Lo visto se marca desde la bitácora del día.</p></div>
      </header>
      <Etapas actual={enCurso ? hoyPlan.etapa : 'seguimiento'} />
      {pendientesAtrasados.length > 0 && enCurso && <p className="pl-atraso"><i className="fa-solid fa-clock"></i><span><b>Ya debían haberse visto:</b> {pendientesAtrasados.map(t => <button key={t.k} type="button" onClick={() => abrir(t.k)}>{t.t}</button>)}<small> Si ya se vieron, márquelos en la bitácora del día.</small></span></p>}
      {tema && <FichaTema t={TEMA[tema]} proceso={a.f.proceso} irA={irA} onCerrar={() => setTema(null)} />}
      <ol className="pl-dias">
        {a.dias.map(d => {
          const ts = temasDelDia(d.n, a.n), dp = diaPlan(d.n, a.n), et = ETAPA[dp.etapa];
          const hoy = d.n === a.diaActual && enCurso, pasado = d.n < a.diaActual;
          return <li key={d.n} className={`pl-dia ${hoy ? 'hoy' : pasado ? 'pasado' : ''}`} style={{ '--c': et.c }}>
            <header><span className="pl-dia-n">{d.n}</span><div><b>{dp.t}</b><small>{fCorta(d.fecha)}{hoy ? ' · hoy' : ''} · {et.t}</small></div></header>
            <p className="pl-meta">{dp.meta}</p>
            <p className="pl-cifras">{d.esperado ? <span title="Lo esperado ese día según la curva de aprendizaje">Meta <b>{d.esperado}</b> t/h</span> : <span>Sin meta (adaptación)</span>}
              {d.rend != null && <span className={d.desv != null ? (d.desv >= 0 ? 'mas' : 'menos') : ''}>Hizo <b>{d.rend}</b>{d.desv != null ? ` (${fDesv(d.desv)})` : ''}</span>}
              {d.rend == null && pasado && <span className="nada">{d.falta ? 'No vino' : d.flor === 'nacional' ? 'Flor nacional' : 'Sin dato'}</span>}</p>
            <ul className="pl-temas">{ts.map(t => { const v = visto(t.k); return <li key={t.k}><button type="button" className={`${v ? 'ok' : ''} ${tema === t.k ? 'abierto' : ''}`} onClick={() => abrir(t.k)} aria-expanded={tema === t.k}>
              <i className={`fa-solid ${v ? 'fa-circle-check' : t.icono}`}></i><span><b>{t.t}</b><small>{t.sub}</small></span>{v && v.n !== d.n ? <em>día {v.n}</em> : null}</button></li>; })}</ul>
            <footer>
              <p className="pl-nivel"><i className="fa-solid fa-chalkboard-user"></i> {dp.nivel}</p>
              <p className="pl-preg"><i className="fa-solid fa-circle-question"></i> «{dp.pregunta}»</p>
              {irA ? <button type="button" className="pl-dojo" onClick={() => irA('aprende')}><i className="fa-solid fa-graduation-cap"></i> Dojo: {dp.dojo[1]}</button>
                : <span className="pl-dojo"><i className="fa-solid fa-graduation-cap"></i> Dojo: {dp.dojo[1]}</span>}
            </footer>
          </li>;
        })}
      </ol>
      <p className="pl-pie"><i className="fa-solid fa-circle-info"></i> Los temas, pasos y fichas salen de la Ruta de formación (Instrucción de trabajo, hojas de desglose, 7 pasos y guía de ayuda frecuente). Las preguntas de cada día son ejemplos al estilo de la ayuda frecuente: adáptelas a la persona.</p>
    </section>
  );
}

/** Plan de HOY para todos los que están en formación: el día que va, su nombre en el plan, lo que toca hoy y la pregunta del día. */
export default function PlanHoy({ lista, ctx }) {
  const hoy = hoyISO();
  const [tema, setTema] = useState(null);
  const enCurso = useMemo(() => lista.filter(a => a.f.estado === 'formacion'), [lista]);
  if (!enCurso.length) return <p className="fo-vacio">Nadie en formación con estos filtros.</p>;
  return (
    <div className="fo-planhoy">
      <p className="fo-nota-graf">Para cada persona en formación: el día en que va, qué toca hoy según el plan (Instrucción de trabajo y ayuda frecuente), la pregunta para hacerle y si ya se anotó su día en la bitácora. Toca un tema para ver qué es.</p>
      {tema && <FichaTema t={TEMA[tema]} proceso={enCurso[0]?.f.proceso} irA={ctx.irA} onCerrar={() => setTema(null)} />}
      <div className="fo-planhoy-grid">
        {enCurso.map(a => {
          const d = a.dias.find(x => x.fecha === hoy) || a.dias[a.diaActual - 1];
          const ts = temasDelDia(a.diaActual || 1, a.n).filter(t => !(a.temasVistos || new Set()).has(t.k) || t.k === 'af');
          const dp = diaPlan(a.diaActual || 1, a.n), et = ETAPA[dp.etapa];
          const anotado = d?.bitacora;
          return <article key={a.f.id} className={`fo-planhoy-card pl-hoy fo-s-${a.semaforo}`} style={{ '--c': et.c }}>
            <header><button type="button" className="pl-hoy-nom" onClick={() => ctx.abrir(a.f.id)}><b>{a.persona.nombre}</b></button><ChipSemaforo s={a.semaforo} /></header>
            <small>{a.formadora} · {PROCESOS[a.f.proceso] || a.f.proceso} · día {a.diaActual} de {a.n}</small>
            <p className="pl-hoy-t"><span>{et.t}</span> {dp.t}</p>
            {d?.esperado ? <small>Meta de hoy: <b>{d.esperado} t/h</b>{d.rend != null ? ` · lleva ${d.rend}` : ''}</small> : null}
            <ul>{ts.map(t => <li key={t.k}><button type="button" onClick={() => setTema(x => (x === t.k ? null : t.k))}><i className={`fa-solid ${t.icono}`}></i> <span><b>{t.t}</b> <small>{t.sub}</small></span></button></li>)}</ul>
            <p className="pl-preg"><i className="fa-solid fa-circle-question"></i> «{dp.pregunta}»</p>
            <em className={anotado ? 'fo-ok' : 'fo-falta'}>{anotado ? <><i className="fa-solid fa-circle-check"></i> Día anotado en la bitácora</> : <><i className="fa-solid fa-pen-to-square"></i> Falta anotar el día de hoy</>}</em>
            {a.accion && <em className="fo-sug-acc"><i className="fa-solid fa-lightbulb"></i> {a.accion.t}</em>}
            <button type="button" className="pl-link" onClick={() => ctx.abrir(a.f.id)}>Abrir su seguimiento <i className="fa-solid fa-arrow-right"></i></button>
          </article>;
        })}
      </div>
      <p className="fo-pie">Orden: primero quien va en riesgo ({SEMAFORO.riesgo.t}).</p>
    </div>
  );
}
