import { useEffect, useRef, useState } from 'react';
import { CAPS, CAP, PAGINAS, FUENTES, FUENTES_BASE, leerCuaderno, guardarCuaderno } from '../../../lib/cuaderno';
import { REGLAS_ORO, COLOR_GRADO, GRADOS, laminaSrc } from '../../../lib/academia';
import { PracticaEnLinea } from './JuegosAcademia';
import { Ilustracion } from './Ilustraciones';
import { VisorLaminas, Evaluacion } from './AcademiaForm';
import '../../../styles/academia.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-700.css';
import '../../../styles/cuaderno.css';

const E = '/formacion/escuela/';

/**
 * v1.60.0 · CUADERNO DE APRENDIZAJE DE POSCOSECHA (Formación → «Cuaderno»).
 * Una sola pieza continua, como un cuaderno: portada, separadores por capítulo, ilustraciones que se tocan, datos investigados con su
 * fuente, prácticas dentro de la página, listas para chulear, sellos «Lo entendí», notas propias y versión para imprimir.
 * Contenido en lib/cuaderno.js. Notas, sellos y nombre se guardan en este dispositivo (localStorage tm_cuaderno_v1).
 */
export default function CuadernoForm({ lista = [], ctx }) {
  const [cu, setCu] = useState(leerCuaderno);
  const [actual, setActual] = useState('portada');
  const raiz = useRef(null);
  const set = cambio => setCu(guardarCuaderno(cambio));
  const sellos = cu.sellos || {};
  const hechas = PAGINAS.filter(p => sellos[p.id]).length;

  // aparecer al llegar + capítulo actual en el índice
  useEffect(() => {
    const el = raiz.current; if (!el) return undefined;
    const obs = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visto'); if (e.target.dataset.cap) setActual(e.target.dataset.cap); }
    }), { rootMargin: '-30% 0px -55% 0px' });
    el.querySelectorAll('.cu-pag, .cu-portada').forEach(n => obs.observe(n));
    return () => obs.disconnect();
  }, []);
  const ir = id => { const n = raiz.current?.querySelector(`[data-ancla="${id}"]`); n?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  // Imprimir: copia el cuaderno a un marco aparte (con los mismos estilos) y lo imprime a todo el ancho de la hoja.
  const imprimir = () => {
    const fr = document.createElement('iframe');
    fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(fr);
    const d = fr.contentDocument;
    const estilos = [...document.querySelectorAll('style, link[rel="stylesheet"]')].map(n => n.outerHTML).join('');
    const hojas = raiz.current.querySelector('.cu-hojas').cloneNode(true);
    hojas.querySelectorAll('input').forEach(i => { if (i.type === 'text' || !i.type) i.setAttribute('value', i.value); });
    hojas.querySelectorAll('textarea').forEach(t => { t.textContent = t.value; });
    d.open(); d.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Cartilla de aprendizaje de poscosecha${cu.nombre ? ' · ' + cu.nombre : ''}</title>${estilos}</head><body class="cu-print-body"><div class="cu cu-print"></div></body></html>`); d.close();
    d.querySelector('.cu-print').appendChild(d.importNode(hojas, true));
    const listo = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } finally { setTimeout(() => fr.remove(), 1500); } };
    const imgs = [...d.images]; let faltan = imgs.filter(i => !i.complete).length;
    if (!faltan) setTimeout(listo, 300); else imgs.forEach(i => { if (!i.complete) i.onload = i.onerror = () => { faltan -= 1; if (!faltan) setTimeout(listo, 200); }; });
  };
  const pantalla = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else raiz.current?.requestFullscreen?.(); } catch { /* sin pantalla completa */ } };

  let capAnterior = null;
  return <div className="cu" ref={raiz}>
    <nav className="cu-indice" aria-label="Índice de la cartilla">
      <button className={actual === 'portada' ? 'on' : ''} style={{ '--c': '#0F3D22' }} onClick={() => ir('portada')}><i className="fa-solid fa-book-open"></i><span>Portada</span></button>
      {CAPS.map(c => <button key={c.id} className={actual === c.id ? 'on' : ''} style={{ '--c': c.c }} onClick={() => ir(c.id)}><b>{String(c.n).padStart(2, '0')}</b><span>{c.t}</span></button>)}
    </nav>

    <div className="cu-hojas">
      <Portada cu={cu} set={set} hechas={hechas} ir={ir} imprimir={imprimir} pantalla={pantalla} />
      {PAGINAS.map(p => {
        const c = CAP[p.cap]; const nuevoCap = p.cap !== capAnterior; const finCap = PAGINAS[PAGINAS.indexOf(p) + 1]?.cap !== p.cap; capAnterior = p.cap;
        return <div key={p.id}>
          {nuevoCap && <Separador c={c} ancla={c.id} />}
          <article className="cu-pag" data-cap={c.id} style={{ '--c': c.c }} data-ancla={p.id}>
            <header className="cu-pag-cab"><span className="cu-pag-cap"><b>{String(c.n).padStart(2, '0')}</b>{c.t}</span><h2>{p.t}</h2>{p.sub && <p>{p.sub}</p>}</header>
            {p.bloques.map((b, i) => <Bloque key={i} b={b} cu={cu} set={set} lista={lista} ctx={ctx} />)}
            {!['p-eval', 'p-fuentes'].includes(p.id) && <button className={`cu-sello ${sellos[p.id] ? 'puesto' : ''}`} onClick={() => set({ sellos: { ...sellos, [p.id]: !sellos[p.id] } })} aria-pressed={!!sellos[p.id]}>
              <span className="cu-sello-in"><i className="fa-solid fa-check"></i>{sellos[p.id] ? '¡Lo entendí!' : 'Marcar: lo entendí'}</span></button>}
          </article>
          {finCap && c.id !== 'repaso' && <Notas c={c} cu={cu} set={set} />}
        </div>;
      })}
    </div>
  </div>;
}

/* ---------------- portada ---------------- */
function Portada({ cu, set, hechas, ir, imprimir, pantalla }) {
  const total = PAGINAS.length - 2, pct = Math.round(hechas / total * 100);
  return <section className="cu-portada" data-ancla="portada" data-cap="portada">
    <div className="cu-portada-txt">
      <span className="cu-kicker">Cartilla de aprendizaje · Poscosecha</span>
      <h1>De la rosa<br /><em>al ramo perfecto</em></h1>
      <p>Conocer la flor, clasificar, bonchar y cumplir la promesa al cliente. Todo lo del Manual de Poscosecha y de los dojos, en una sola cartilla para leer, tocar, practicar y anotar.</p>
      <label className="cu-nombre"><span>Esta cartilla es de</span><input value={cu.nombre || ''} onChange={e => set({ nombre: e.target.value.slice(0, 60) })} placeholder="Escribe tu nombre" /></label>
      <div className="cu-portada-acc">
        <button className="btn-primary" onClick={() => ir(PAGINAS.find(p => !(cu.sellos || {})[p.id])?.id || 'p-viaje')}><i className="fa-solid fa-play"></i> {hechas ? 'Seguir donde iba' : 'Abrir la cartilla'}</button>
        <button className="btn-secondary" onClick={imprimir}><i className="fa-solid fa-file-pdf"></i> Imprimir / PDF</button>
        <button className="btn-secondary" onClick={pantalla}><i className="fa-solid fa-expand"></i> Pantalla completa</button>
      </div>
      <div className="cu-avance"><div className="cu-avance-barra"><i style={{ transform: `scaleX(${pct / 100})` }} /></div><span><b>{hechas}</b> de {total} páginas entendidas</span></div>
    </div>
    <div className="cu-portada-foto" aria-hidden="true">
      <div className="cu-polaroid"><img src={`${E}rosas_portada.webp`} alt="" decoding="async" /></div>
      <img className="cu-portada-masc" src={`${E}mascota_ramo.webp`} alt="" decoding="async" />
      <span className="cu-portada-sello">{CAPS.length}<small>capítulos</small></span>
    </div>
    <ol className="cu-contenido">{CAPS.map(c => <li key={c.id} style={{ '--c': c.c }}><button onClick={() => ir(c.id)}><b>{String(c.n).padStart(2, '0')}</b><span>{c.t}</span><small>{PAGINAS.filter(p => p.cap === c.id).map(p => p.t).join(' · ')}</small></button></li>)}</ol>
  </section>;
}

function Separador({ c, ancla }) {
  const pags = PAGINAS.filter(p => p.cap === c.id);
  return <section className="cu-separador" data-ancla={ancla} data-cap={c.id} style={{ '--c': c.c }}>
    {c.foto && <img className="cu-sep-foto" src={`${E}${c.foto}.webp`} alt="" aria-hidden="true" loading="lazy" decoding="async" />}
    <span className="cu-sep-n">{String(c.n).padStart(2, '0')}</span>
    <div className="cu-sep-txt"><span className="cu-kicker">Capítulo {c.n} de {CAPS.length}</span><h2>{c.t}</h2>
      <ul>{pags.map(p => <li key={p.id}>{p.t}</li>)}</ul></div>
    <i className={`fa-solid ${c.icono}`}></i>
  </section>;
}

function Notas({ c, cu, set }) {
  const notas = cu.notas || {};
  return <aside className="cu-notas" style={{ '--c': c.c }}>
    <h3><i className="fa-solid fa-pen"></i> Mis notas · {c.t}</h3>
    <textarea rows={4} value={notas[c.id] || ''} onChange={e => set({ notas: { ...notas, [c.id]: e.target.value.slice(0, 2000) } })} placeholder="Escribe aquí lo que aprendiste, tus dudas o un truco que te sirva…" />
    <small>Se guarda solo en este dispositivo.</small>
  </aside>;
}

/* ---------------- bloques ---------------- */
function Bloque({ b, cu, set, lista, ctx }) {
  switch (b.tipo) {
    case 'lead': return <p className="cu-lead">{b.txt}</p>;
    case 'p': return <p className="cu-p">{b.txt}</p>;
    case 'margen': return <aside className="cu-margen"><i className="fa-solid fa-lightbulb"></i>{b.txt}</aside>;
    case 'regla': return <p className="cu-regla"><span>{b.txt}</span></p>;
    case 'sabias': return <aside className="cu-sabias"><b>¿Sabías que…?</b><span>{b.txt}</span>{b.fuente && <Fuente k={b.fuente} />}</aside>;
    case 'datos': return <div className="cu-datos">{b.items.map(([n, t, f]) => <div key={t} className="cu-dato"><b>{n}</b><span>{t}</span>{f && <Fuente k={f} />}</div>)}</div>;
    case 'pasos': return <div className="cu-pasos"><h4>{b.t}</h4><ol>{b.items.map((x, i) => <li key={i}><span>{i + 1}</span>{x}</li>)}</ol></div>;
    case 'asi': return <div className="cu-asi"><div className="si"><h4><i className="fa-solid fa-circle-check"></i> Así sí</h4><ul>{b.si.map(x => <li key={x}>{x}</li>)}</ul></div><div className="no"><h4><i className="fa-solid fa-ban"></i> Así no</h4><ul>{b.no.map(x => <li key={x}>{x}</li>)}</ul></div></div>;
    case 'tabla': return <div className="cu-tabla-caja"><table className="cu-tabla"><thead><tr>{b.cab.map((h, i) => <th key={i} style={GRADOS.includes(Number(h)) ? { '--g': COLOR_GRADO[h] } : undefined} className={GRADOS.includes(Number(h)) ? 'g' : ''}>{h}</th>)}</tr></thead>
      <tbody>{b.filas.map((f, i) => <tr key={i}>{f.map((v, k) => (k ? <td key={k}>{v}</td> : <th key={k} scope="row">{v}</th>))}</tr>)}</tbody></table></div>;
    case 'tarjetas': return <div className={`cu-tarjetas ${b.estilo || ''}`}>{b.items.map(([t, d, ic], i) => <div key={t} className="cu-tarjeta" style={{ '--i': i }}><i className={`fa-solid ${ic}`}></i><b>{t}</b><span>{d}</span></div>)}</div>;
    case 'lamina': return <Lamina pag={b.pag} t={b.t} />;
    case 'ilus': return <Ilustracion id={b.id} />;
    case 'practica': return <section className="cu-practica"><h4><span>Practica</span>{b.t}</h4><PracticaEnLinea id={b.id} /></section>;
    case 'checklist': return <Checklist b={b} cu={cu} set={set} />;
    case 'oro': return <ol className="cu-oro">{REGLAS_ORO.map(([t, d], i) => <li key={i} style={{ '--i': i }}><span>{i + 1}</span><b>{t}</b><small>{d}</small></li>)}</ol>;
    case 'evaluacion': return <Evaluacion lista={lista} ctx={ctx} />;
    case 'fuentes': return <div className="cu-fuentes"><p className="cu-p">Esta cartilla junta el contenido de:</p><ul>{FUENTES_BASE.map(x => <li key={x}>{x}</li>)}</ul>
      <p className="cu-p">Y datos de fuentes públicas (los marcados con un número en la cartilla):</p>
      <ol>{Object.entries(FUENTES).map(([k, [t, u]]) => <li key={k} id={`cu-${k}`}><a href={u} target="_blank" rel="noreferrer">{t}</a></li>)}</ol>
      <p className="cu-nota-chica">Cuando los dojos y el manual no coinciden, manda el manual (por ejemplo, el despetale: máximo 3 pétalos). Las alturas de las flores del bouquet y las medidas de lámina las confirma siempre la receta o tu líder.</p></div>;
    default: return null;
  }
}
function Fuente({ k }) { const n = Object.keys(FUENTES).indexOf(k) + 1; return <a className="cu-fuente" href={FUENTES[k][1]} target="_blank" rel="noreferrer" title={FUENTES[k][0]}>Fuente {n}</a>; }
function Lamina({ pag, t }) {
  const [abierta, setAbierta] = useState(null);
  return <figure className="cu-lamina"><button onClick={() => setAbierta(0)}><img src={laminaSrc(pag)} alt={t} loading="lazy" /><figcaption><i className="fa-solid fa-expand"></i> Lámina del manual · {t} <small>pág. {pag}</small></figcaption></button>
    {abierta != null && <VisorLaminas laminas={[[pag, t]]} i={0} setI={setAbierta} />}</figure>;
}
function Checklist({ b, cu, set }) {
  const marc = cu.checks?.[b.id] || [];
  const toca = i => { const n = marc.includes(i) ? marc.filter(x => x !== i) : [...marc, i]; set({ checks: { ...(cu.checks || {}), [b.id]: n } }); };
  const listo = marc.length === b.items.length;
  return <div className={`cu-check ${listo ? 'listo' : ''}`}><h4>{b.t}</h4>
    <ul>{b.items.map((x, i) => <li key={i}><label><input type="checkbox" checked={marc.includes(i)} onChange={() => toca(i)} /><span>{x}</span></label></li>)}</ul>
    {listo && <span className="cu-check-sello">¡Listo para el puesto!</span>}</div>;
}

/* Las ilustraciones viven en ./Ilustraciones (v1.65). Se re-exportan por compatibilidad. */
export { Ilustracion };
