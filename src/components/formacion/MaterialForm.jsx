import { useEffect, useMemo, useRef, useState } from 'react';
import { MATERIAL, METODO, LISTAS, GRUPOS_LISTA, AF_EJEMPLO, AF_KIT, DIAS_PLAN, ETAPA } from '../../lib/formacionContenido';
import { SietePasos, AyudaFrecuente, Desglose } from './PlanForm';

/**
 * v1.70.0 · MATERIAL DE FORMACIÓN: la caja de herramientas del formador.
 *  · Las 4 fichas de la Ruta de formación (Instrucción de trabajo, 7 pasos, ayuda frecuente, hoja de desglose) para consultar en el puesto.
 *  · Calculadora de ayuda frecuente: conformidad de la muestra y rendimiento parcial (como en el video).
 *  · Los 2 videos con lo que dicen, línea por línea (tocar una línea lleva el video a ese momento).
 *  · Las listas de verificación (SST, proceso y producto) de cada labor y el plan de 9 días de un vistazo.
 * v1.60: sin las fotos de las fichas; v1.65: sin los audios (su contenido está en la presentación «Los 10 dojos»).
 */
const FICHAS = [
  { k: 'metodo', t: 'Instrucción de trabajo', d: 'Cómo enseñar una labor en 4 pasos', icono: 'fa-chalkboard-user' },
  { k: 'siete', t: 'Conversación de 7 pasos', d: 'Cómo dar retroalimentación sin regañar', icono: 'fa-people-group' },
  { k: 'af', t: 'Ayuda frecuente', d: 'Acompañar en el puesto en 4 pasos', icono: 'fa-people-arrows' },
  { k: 'desglose', t: 'Hoja de desglose', d: 'Pasos, puntos clave y razones de la labor', icono: 'fa-list-ol' },
];
const aMin = h => { const [a, b] = String(h || '').split(':').map(Number); return Number.isFinite(a) && Number.isFinite(b) ? a * 60 + b : null; };
const num = v => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function Metodo() {
  return <ol className="mt-metodo">{METODO.map((m, i) => <li key={m.k} style={{ '--c': ETAPA[m.k].c }}>
    <header><span>{i + 1}</span><b>{m.t}</b></header>
    <ul>{m.b.map(x => <li key={x}>{x}</li>)}</ul>
  </li>)}</ol>;
}

function Calculadora() {
  const [m, setM] = useState({ muestra: String(AF_EJEMPLO.muestra), defectos: String(AF_EJEMPLO.defectos), minimo: String(AF_EJEMPLO.minimo), tallos: String(AF_EJEMPLO.tallos), desde: AF_EJEMPLO.desde, hasta: AF_EJEMPLO.hasta, meta: '' });
  const set = k => e => setM(x => ({ ...x, [k]: e.target.value }));
  const mu = num(m.muestra), de = num(m.defectos), mi = num(m.minimo);
  const conf = mu > 0 && de != null && de >= 0 && de <= mu ? Math.round((mu - de) / mu * 1000) / 10 : null;
  const min = aMin(m.hasta) != null && aMin(m.desde) != null ? aMin(m.hasta) - aMin(m.desde) : null;
  const ta = num(m.tallos), me = num(m.meta);
  const rend = ta > 0 && min > 0 ? Math.round(ta / (min / 60)) : null;
  return <div className="mt-calc">
    <section>
      <h4><i className="fa-solid fa-clipboard-check"></i> Conformidad de la muestra</h4>
      <div className="mt-campos">
        <label><span>Tallos revisados</span><input inputMode="numeric" value={m.muestra} onChange={set('muestra')} /></label>
        <label><span>No conformes</span><input inputMode="numeric" value={m.defectos} onChange={set('defectos')} /></label>
        <label><span>Mínimo (%)</span><input inputMode="numeric" value={m.minimo} onChange={set('minimo')} /></label>
      </div>
      <div className={`mt-res ${conf == null ? '' : conf >= mi ? 'ok' : 'bajo'}`} aria-live="polite">
        {conf == null ? <span>Escriba cuántos tallos revisó y cuántos no cumplen.</span> : <>
          <b>{conf.toLocaleString('es-CO')} %</b><span>{conf >= mi ? `Cumple el mínimo de ${mi} %` : `Por debajo del mínimo de ${mi} %: gestione las desviaciones (paso 3 de la ayuda frecuente)`}</span>
          <i className="mt-barra"><i style={{ transform: `scaleX(${Math.min(1, conf / 100)})` }} /><em style={{ left: `${Math.min(100, mi || 0)}%` }} /></i></>}
      </div>
      <small>(muestra − no conformes) ÷ muestra</small>
    </section>
    <section>
      <h4><i className="fa-solid fa-stopwatch"></i> Rendimiento parcial</h4>
      <div className="mt-campos">
        <label><span>Tallos hechos</span><input inputMode="numeric" value={m.tallos} onChange={set('tallos')} /></label>
        <label><span>Desde</span><input type="time" value={m.desde} onChange={set('desde')} /></label>
        <label><span>Hasta</span><input type="time" value={m.hasta} onChange={set('hasta')} /></label>
        <label><span>Meta (t/h, opcional)</span><input inputMode="numeric" value={m.meta} onChange={set('meta')} placeholder="ej. 300" /></label>
      </div>
      <div className={`mt-res ${rend == null || !me ? '' : rend >= me ? 'ok' : 'bajo'}`} aria-live="polite">
        {rend == null ? <span>Escriba los tallos y las horas (la hora final después de la inicial).</span> : <>
          <b>{rend.toLocaleString('es-CO')} t/h</b><span>{Math.floor(min / 60)} h {min % 60 ? `${min % 60} min` : ''} trabajados{me ? (rend >= me ? ` · cumple la meta de ${me}` : ` · le faltan ${(me - rend).toLocaleString('es-CO')} t/h para la meta de ${me}`) : ''}</span></>}
      </div>
      <small>Si cuenta cajas: cajas × tallos por caja (en el video, 30 cajas de 40 = 1.200 tallos).</small>
    </section>
    <p className="mt-kit"><b>Kit de la ayuda frecuente:</b> {AF_KIT.map(k => <span key={k}>{k}</span>)}</p>
  </div>;
}

function Video({ v }) {
  const ref = useRef(null);
  const [texto, setTexto] = useState(null);       // null = no se ha pedido; [] = cargando/sin texto
  const [ver, setVer] = useState(false);
  const [t, setT] = useState(0);
  const pedido = useRef(false);
  useEffect(() => {
    if (!ver || pedido.current) return;
    pedido.current = true; setTexto('cargando');
    fetch(`/formacion/material/textos/video_${v.id === 'af' ? 'ayuda_frecuente' : v.id}.json`).then(r => (r.ok ? r.json() : null))
      .then(j => setTexto(j?.segs?.length ? j.segs : 'nada')).catch(() => { pedido.current = false; setTexto('nada'); });
  }, [ver, v.id]);
  const ir = s => { const el = ref.current; if (!el) return; el.currentTime = s; el.play?.().catch(() => {}); };
  const actual = useMemo(() => (Array.isArray(texto) ? texto.findIndex(([a, b]) => t >= a && t < b) : -1), [texto, t]);
  return <article className="fo-mat-card mt-video">
    <video ref={ref} controls preload="none" poster={v.poster} playsInline onTimeUpdate={e => ver && setT(e.currentTarget.currentTime)}><source src={v.src} type="video/mp4" />{v.subtitulos && <track kind="subtitles" src={v.subtitulos} srcLang="es" label="Español" default />}</video>
    <h4>{v.t} <small>{v.dur}</small></h4><p>{v.d}</p>
    <details className="mt-trans" onToggle={e => setVer(e.currentTarget.open)}><summary><i className="fa-solid fa-file-lines"></i> Leer lo que dice el video</summary>
      {!Array.isArray(texto) ? <p className="mt-cargando">{texto === 'cargando' ? 'Cargando el texto…' : texto === 'nada' ? 'No se pudo leer el texto del video (revise el internet y vuelva a abrir).' : ''}</p>
        : <ol>{texto.map(([a, , x], i) => <li key={i} className={i === actual ? 'on' : ''}><button type="button" onClick={() => ir(a)}><small>{mmss(a)}</small> {x}</button></li>)}</ol>}
    </details>
  </article>;
}

export default function MaterialForm({ irA }) {
  const [ficha, setFicha] = useState('metodo');
  const [labor, setLabor] = useState('clasificacion');
  const [marcas, setMarcas] = useState(() => new Set());
  const marcar = k => setMarcas(s => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const lista = LISTAS[labor];
  const total = GRUPOS_LISTA.reduce((a, [g]) => a + lista[g].length, 0);
  const hechas = [...marcas].filter(k => k.startsWith(`${labor}|`)).length;
  return (
    <section className="fo-material mt">
      <header className="mt-hero">
        <div><span className="mt-kicker">Material de formación</span><h2>La caja de herramientas del formador</h2>
          <p>Las fichas de la Ruta de formación para consultar en el puesto, una calculadora para la ayuda frecuente, los videos con lo que dicen y las listas de verificación de cada labor.</p></div>
        <ul className="mt-hero-cifras"><li><b>4</b><span>fichas</span></li><li><b>2</b><span>videos</span></li><li><b>9</b><span>días de plan</span></li><li><b>{LISTAS.clasificacion.sst.length + LISTAS.clasificacion.pro.length + LISTAS.clasificacion.prod.length + LISTAS.boncheo.pro.length + LISTAS.boncheo.prod.length + LISTAS.boncheo.sst.length}</b><span>puntos de verificación</span></li></ul>
      </header>

      <h3><i className="fa-solid fa-layer-group"></i> Las 4 fichas del formador</h3>
      <div className="mt-fichas" role="tablist" aria-label="Fichas">{FICHAS.map(f => <button key={f.k} type="button" role="tab" aria-selected={ficha === f.k} className={ficha === f.k ? 'on' : ''} onClick={() => setFicha(f.k)}>
        <i className={`fa-solid ${f.icono}`}></i><b>{f.t}</b><small>{f.d}</small></button>)}</div>
      <div className="mt-ficha" role="tabpanel">
        {ficha === 'metodo' && <><p className="pl-que"><b>¿Qué es?</b> El método para enseñar cualquier labor: primero se prepara a la persona, luego el formador presenta el trabajo, después la persona lo hace y lo explica, y al final se le hace seguimiento hasta que trabaja sola.</p><Metodo /></>}
        {ficha === 'siete' && <><p className="pl-que"><b>¿Qué es?</b> La forma de hablar con la persona cuando se le da retroalimentación (por ejemplo en la ayuda frecuente): 7 pasos, desde tener claro el objetivo hasta que ella repita lo acordado. Así se corrige sin regañar y la persona se compromete a mejorar.</p><SietePasos /></>}
        {ficha === 'af' && <><p className="pl-que"><b>¿Qué es?</b> El acompañamiento en el puesto para que la persona logre altos resultados. Se hace con la intención clara, usando la conversación de 7 pasos y el kit de herramientas.</p><AyudaFrecuente /></>}
        {ficha === 'desglose' && <><p className="pl-que"><b>¿Qué es?</b> La labor partida en pasos importantes (qué), puntos clave (cómo hacerlo bien) y razones (por qué). Con ella se enseña y se corrige.</p><Desglose proceso="clasificacion" /></>}
      </div>

      <h3><i className="fa-solid fa-calculator"></i> Calculadora de la ayuda frecuente</h3>
      <Calculadora />

      <h3><i className="fa-solid fa-play"></i> Videos</h3>
      <div className="fo-mat-videos">{MATERIAL.videos.map(v => <Video key={v.id} v={v} />)}</div>

      <h3><i className="fa-solid fa-square-check"></i> Lista de verificación <small>{hechas} de {total} revisados</small></h3>
      <div className="mt-lista">
        <div className="pl-des-tabs" role="tablist">{[['clasificacion', 'Clasificación'], ['boncheo', 'Boncheo']].map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={labor === k} className={labor === k ? 'on' : ''} onClick={() => setLabor(k)}>{t}</button>)}
          {hechas > 0 && <button type="button" onClick={() => setMarcas(s => new Set([...s].filter(k => !k.startsWith(`${labor}|`))))}><i className="fa-solid fa-rotate-left"></i> Empezar de nuevo</button>}</div>
        <div className="mt-lista-grid">{GRUPOS_LISTA.map(([g, nombre]) => <section key={g}><h4>{nombre} <small>{lista[g].length}</small></h4>
          <ul>{lista[g].map(x => { const k = `${labor}|${g}|${x}`; return <li key={x}><label className={marcas.has(k) ? 'on' : ''}><input type="checkbox" checked={marcas.has(k)} onChange={() => marcar(k)} /> {x}</label></li>; })}</ul></section>)}</div>
        <p className="pl-pie"><i className="fa-solid fa-circle-info"></i> Son los ítems de la lista de verificación de la Ruta de formación. Lo que marque aquí es una ayuda en pantalla: no se guarda. La ayuda frecuente de cada persona se anota en su bitácora.</p>
      </div>

      <details className="mt-plan"><summary><i className="fa-solid fa-route"></i> El plan de 9 días de un vistazo</summary>
        <ol>{DIAS_PLAN.map((d, i) => <li key={d.t} style={{ '--c': ETAPA[d.etapa].c }}><span>{i + 1}</span><div><b>{d.t}</b><small>{ETAPA[d.etapa].t} · {d.nivel}</small><p>{d.meta}</p><em>«{d.pregunta}»</em></div></li>)}</ol>
      </details>

      {irA && <><h3><i className="fa-solid fa-book-open"></i> Más para aprender</h3>
        <div className="mt-mas">
          <button type="button" onClick={() => irA('aprende')}><i className="fa-solid fa-graduation-cap"></i><b>Dojos</b><small>Lecciones, presentación y certificado</small></button>
          <button type="button" onClick={() => irA('guia')}><i className="fa-solid fa-book-open"></i><b>Guía de lectura</b><small>El manual completo para leer</small></button>
          <button type="button" onClick={() => irA('ruta')}><i className="fa-solid fa-route"></i><b>Ruta de formación</b><small>Las 17 fichas originales</small></button>
          <a href="/formacion/dojos_presentacion.pdf" download="Los 10 dojos de poscosecha.pdf"><i className="fa-solid fa-file-pdf"></i><b>PDF de los 10 dojos</b><small>Para imprimir o compartir</small></a>
        </div></>}
    </section>
  );
}
