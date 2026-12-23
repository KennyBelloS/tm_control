import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GUIA_CAPS, GUIA_PAGINAS, guiaImg } from '../../../lib/guiaLectura';
import { GLOSARIO } from '../../../lib/academia';
import '@fontsource/anton/latin-400.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-600.css';
import '../../../styles/guiaLectura.css';
import { useAtrasCierra } from '../../../lib/atrasCierra';

/**
 * v1.66.0 · GUÍA DE LECTURA — el Manual de Poscosecha v2.3 completo, página por página, con lo que explicaba cada dojo en audio
 * (y los dos videos) escrito al lado. Solo para leer: sin preguntas ni evaluaciones.
 * Interactivo: índice con avance, buscar, palabras del glosario que se tocan, zoom de cada página, tamaño de letra y «seguir donde iba».
 * Avance por dispositivo: localStorage tm_guia_lectura_v1.
 */
const CLAVE = 'tm_guia_lectura_v1';
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const capDe = id => GUIA_CAPS.find(c => c.id === id) || GUIA_CAPS[0];

// palabras del glosario que se pueden tocar dentro del texto de los dojos
const TERMINOS = GLOSARIO.flatMap(([t, d]) => t.replace(/\(.*?\)/g, ' / ').split('/').map(x => x.trim()).filter(x => x.length > 3).map(x => [x, t, d]));
const RX_TERM = new RegExp(`\\b(${TERMINOS.map(([x]) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')})\\b`, 'gi');
const definicion = palabra => TERMINOS.find(([x]) => norm(x) === norm(palabra));
// qué palabras del glosario se marcan en cada párrafo (solo la primera vez en cada página). Se calcula una vez: el render queda puro.
const MARCAS = new Map(GUIA_PAGINAS.filter(p => p.dojo).map(p => {
  const vistos = new Set();
  return [p.n, p.dojo.parrafos.map(t => { const aqui = new Set(); for (const m of t.matchAll(RX_TERM)) { const d = definicion(m[0]); if (d && !vistos.has(d[1])) { vistos.add(d[1]); aqui.add(m.index); } } return aqui; })];
}));

function Texto({ txt, q, onTermino, marcas }) {
  // marca lo buscado y vuelve botones las palabras del glosario (cada palabra, solo la primera vez en la página)
  const partes = []; let i = 0;
  const rq = q.length >= 2 ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi') : null;
  const empujar = (s, k) => {
    if (!rq) { partes.push(<Fragment key={k}>{s}</Fragment>); return; }
    // buscar sin tildes: se compara sobre el texto normalizado (misma longitud letra a letra)
    const ns = norm(s), nq = norm(q); let j = 0, n = 0;
    for (let p = ns.indexOf(nq); p >= 0; p = ns.indexOf(nq, p + nq.length)) { partes.push(<Fragment key={`${k}-${n++}`}>{s.slice(j, p)}</Fragment>); partes.push(<mark key={`${k}-m${n++}`}>{s.slice(p, p + nq.length)}</mark>); j = p + nq.length; }
    partes.push(<Fragment key={`${k}-f`}>{s.slice(j)}</Fragment>);
  };
  for (const m of txt.matchAll(RX_TERM)) {
    const d = definicion(m[0]); if (!d || !marcas?.has(m.index)) continue;
    empujar(txt.slice(i, m.index), `t${i}`);
    partes.push(<button key={`g${m.index}`} type="button" className="gl-term" onClick={() => onTermino(d)} title={`Qué es «${d[1]}»`}>{m[0]}</button>);
    i = m.index + m[0].length;
  }
  empujar(txt.slice(i), `t${i}`);
  return partes;
}

function Visor({ n, onCerrar, onIr }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const [zoom, setZoom] = useState(false);
  const p = GUIA_PAGINAS.find(x => x.n === n);
  const idx = GUIA_PAGINAS.findIndex(x => x.n === n);
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onCerrar(); else if (e.key === 'ArrowRight' && GUIA_PAGINAS[idx + 1]) onIr(GUIA_PAGINAS[idx + 1].n); else if (e.key === 'ArrowLeft' && idx > 0) onIr(GUIA_PAGINAS[idx - 1].n); };
    window.addEventListener('keydown', k); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [idx, onCerrar, onIr]);
  useEffect(() => setZoom(false), [n]);
  return createPortal(
    <div className="gl-visor" role="dialog" aria-modal="true" aria-label={`Página ${n}: ${p?.t}`} onClick={onCerrar}>
      <div className="gl-visor-barra" onClick={e => e.stopPropagation()}>
        <span><b>Pág. {n}</b> {p?.t}</span>
        <button type="button" onClick={() => setZoom(z => !z)} aria-pressed={zoom}><i className={`fa-solid ${zoom ? 'fa-compress' : 'fa-magnifying-glass-plus'}`}></i> <span className="gl-zoom-txt">{zoom ? 'Ajustar' : 'Ampliar'}</span></button>
        <button type="button" disabled={idx <= 0} onClick={() => onIr(GUIA_PAGINAS[idx - 1].n)} aria-label="Página anterior"><i className="fa-solid fa-chevron-left"></i></button>
        <button type="button" disabled={!GUIA_PAGINAS[idx + 1]} onClick={() => onIr(GUIA_PAGINAS[idx + 1].n)} aria-label="Página siguiente"><i className="fa-solid fa-chevron-right"></i></button>
        <button type="button" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button>
      </div>
      <div className={`gl-visor-caja ${zoom ? 'zoom' : ''}`} onClick={e => e.stopPropagation()}>
        <img src={guiaImg(n)} alt={`Página ${n} del Manual de Poscosecha: ${p?.t}. ${p?.texto || ''}`} width="1000" height="1999" onClick={() => setZoom(z => !z)} />
      </div>
    </div>, document.body);
}

export default function GuiaLectura() {
  const guardado = useMemo(leer, []);
  const [leidas, setLeidas] = useState(() => new Set(guardado.leidas || []));
  const [actual, setActual] = useState(guardado.ultima || null);
  const [q, setQ] = useState('');
  const [tam, setTam] = useState(guardado.tam || 1);
  const [visor, setVisor] = useState(null);
  const [def, setDef] = useState(null);                 // { n, d: [palabra, término, definición] }
  const [empezo, setEmpezo] = useState(false);
  const raiz = useRef(null);

  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify({ leidas: [...leidas], ultima: actual, tam })); } catch { /* sin almacenamiento */ } }, [leidas, actual, tam]);

  const nq = norm(q.trim());
  const visibles = useMemo(() => (nq.length < 2 ? GUIA_PAGINAS : GUIA_PAGINAS.filter(p => norm(`${p.t} ${p.texto} ${p.dojo ? `${p.dojo.titulo} ${p.dojo.parrafos.join(' ')}` : ''}`).includes(nq))), [nq]);

  // avance: una página cuenta como leída cuando se ve casi entera (o su texto) en pantalla
  useEffect(() => {
    const caja = raiz.current; if (!caja || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(ents => {
      for (const e of ents) if (e.isIntersecting) {
        const n = Number(e.target.dataset.n);
        setActual(n);
        setLeidas(s => (s.has(n) ? s : new Set(s).add(n)));
      }
    }, { rootMargin: '-35% 0px -45% 0px' });
    caja.querySelectorAll('.gl-pag').forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [visibles]);

  const ir = n => { setEmpezo(true); requestAnimationFrame(() => document.getElementById(`gl-p${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };
  const total = GUIA_PAGINAS.length, pct = Math.round(leidas.size / total * 100);
  const capActual = capDe(GUIA_PAGINAS.find(p => p.n === actual)?.cap);
  let capAnterior = null;

  return (
    <div className="gl" ref={raiz} style={{ '--gl-tam': tam }}>
      <header className="gl-hero">
        <div className="gl-hero-txt">
          <span className="gl-kicker">Guía de lectura · Manual de Poscosecha</span>
          <h2>Todo el manual,<br /><em>para leer a tu ritmo</em></h2>
          <p>Cada página del manual con lo que explica su dojo, escrito al lado. Sin preguntas ni evaluaciones: solo leer. Toca una página para verla grande y una <span className="gl-term demo">palabra subrayada</span> para ver qué significa.</p>
          <div className="gl-hero-acc">
            {actual && leidas.size > 0 && leidas.size < total
              ? <button type="button" className="btn-primary" onClick={() => ir(actual)}><i className="fa-solid fa-play"></i> Seguir donde iba (pág. {actual})</button>
              : <button type="button" className="btn-primary" onClick={() => ir(GUIA_PAGINAS[0].n)}><i className="fa-solid fa-book-open"></i> Empezar a leer</button>}
            <span className="gl-avance"><span className="gl-barra"><i style={{ transform: `scaleX(${pct / 100})` }} /></span><b>{leidas.size}</b> de {total} páginas leídas</span>
          </div>
        </div>
        <ul className="gl-cifras" aria-label="Lo que trae la guía">
          <li><b>{total}</b><span>páginas del manual</span></li>
          <li><b>{GUIA_PAGINAS.filter(p => p.dojo?.tipo === 'audio').length}</b><span>dojos explicados</span></li>
          <li><b>{GUIA_PAGINAS.filter(p => p.dojo?.tipo === 'video').length}</b><span>videos en texto</span></li>
          <li><b>{GUIA_CAPS.length}</b><span>partes</span></li>
        </ul>
      </header>

      <div className="gl-barra-herr" role="toolbar" aria-label="Herramientas de lectura">
        <label className="gl-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" value={q} placeholder="Buscar en la guía (ej. botrytis, calibre, lámina)" onChange={e => { setQ(e.target.value); setEmpezo(true); }} aria-label="Buscar en la guía" /></label>
        {nq.length >= 2 && <span className="gl-res">{visibles.length} {visibles.length === 1 ? 'página' : 'páginas'}</span>}
        <div className="gl-tam" role="group" aria-label="Tamaño de la letra">
          <button type="button" onClick={() => setTam(t => Math.max(0.9, Math.round((t - 0.1) * 10) / 10))} aria-label="Letra más pequeña" disabled={tam <= 0.9}>A−</button>
          <button type="button" onClick={() => setTam(t => Math.min(1.5, Math.round((t + 0.1) * 10) / 10))} aria-label="Letra más grande" disabled={tam >= 1.5}>A+</button>
        </div>
        <span className="gl-donde" style={{ '--c': capActual.color }}>{capActual.t}{actual ? ` · pág. ${actual}` : ''}</span>
      </div>

      <div className="gl-cuerpo">
        <nav className="gl-indice" aria-label="Índice de la guía">
          {GUIA_CAPS.map(c => {
            const ps = visibles.filter(p => p.cap === c.id); if (!ps.length) return null;
            return <div key={c.id} className="gl-ind-cap" style={{ '--c': c.color }}>
              <button type="button" className="gl-ind-capbtn" onClick={() => ir(ps[0].n)}>{c.t}</button>
              <ol>{ps.map(p => <li key={p.n}><button type="button" className={`${actual === p.n ? 'on' : ''} ${leidas.has(p.n) ? 'leida' : ''}`} onClick={() => ir(p.n)}>
                <span className="gl-ind-n">{p.n}</span><span>{p.t}</span>{p.dojo && <i className={`fa-solid ${p.dojo.tipo === 'video' ? 'fa-tv' : 'fa-graduation-cap'}`} title={p.dojo.tipo === 'video' ? 'Con el video en texto' : 'Con la explicación del dojo'}></i>}</button></li>)}</ol>
            </div>;
          })}
        </nav>

        <div className="gl-contenido">
          {!visibles.length && <p className="gl-nada"><i className="fa-solid fa-magnifying-glass"></i> Nada con «{q}». Prueba con otra palabra.</p>}
          {visibles.map((p, k) => {
            const c = capDe(p.cap), nuevoCap = c.id !== capAnterior; capAnterior = c.id;
            return <Fragment key={p.n}>
              {nuevoCap && <div className="gl-cap" style={{ '--c': c.color }}><span>{String(GUIA_CAPS.indexOf(c)).padStart(2, '0')}</span><h3>{c.t}</h3></div>}
              <article id={`gl-p${p.n}`} data-n={p.n} className={`gl-pag ${p.dojo ? 'con-dojo' : 'sola'}`} style={{ '--c': c.color }}>
                <header className="gl-pag-cab"><span className="gl-pag-n">Pág. {p.n}</span><h4>{p.t}</h4>{leidas.has(p.n) && <span className="gl-leida"><i className="fa-solid fa-check"></i> leída</span>}</header>
                <figure className="gl-fig">
                  <button type="button" className="gl-fig-btn" onClick={() => setVisor(p.n)} aria-label={`Ver grande la página ${p.n}`}>
                    <img src={guiaImg(p.n)} alt={`Página ${p.n} del Manual de Poscosecha: ${p.t}. ${p.texto}`} width="1000" height="1999" loading={k < 2 && empezo ? 'eager' : 'lazy'} decoding="async" />
                    <span className="gl-fig-zoom"><i className="fa-solid fa-expand"></i> Ver grande</span>
                  </button>
                </figure>
                {p.dojo && <section className="gl-dojo" aria-label={p.dojo.tipo === 'video' ? 'Lo que explica el video' : 'Lo que explica el dojo'}>
                  <span className="gl-dojo-tag"><i className={`fa-solid ${p.dojo.tipo === 'video' ? 'fa-tv' : 'fa-graduation-cap'}`}></i> {p.dojo.tipo === 'video' ? 'Lo que explica el video' : 'Lo que explica el dojo'} · {p.dojo.min.toLocaleString('es-CO')} min</span>
                  <h5>{p.dojo.titulo}</h5>
                  {p.dojo.nota && <p className="gl-nota"><i className="fa-solid fa-circle-info"></i> {p.dojo.nota}</p>}
                  {p.dojo.parrafos.map((t, i) => <Fragment key={i}>
                    <p className={i === 0 ? 'gl-primero' : ''}><Texto txt={t} q={nq.length >= 2 ? q.trim() : ''} marcas={MARCAS.get(p.n)?.[i]} onTermino={d => setDef(x => (x && x.n === p.n && x.i === i && x.d[1] === d[1] ? null : { n: p.n, i, d }))} /></p>
                    {def && def.n === p.n && def.i === i && <aside className="gl-def" role="note"><b>{def.d[1]}</b><span>{def.d[2]}</span><button type="button" onClick={() => setDef(null)} aria-label="Cerrar la definición"><i className="fa-solid fa-xmark"></i></button></aside>}
                  </Fragment>)}
                </section>}
              </article>
            </Fragment>;
          })}
          {visibles.length > 0 && nq.length < 2 && <p className="gl-fin"><i className="fa-solid fa-seedling"></i> Fin de la guía. {leidas.size >= total ? '¡Leíste todo el manual!' : `Llevas ${leidas.size} de ${total} páginas.`}</p>}
        </div>
      </div>
      {visor && <Visor n={visor} onCerrar={() => setVisor(null)} onIr={setVisor} />}
    </div>
  );
}
