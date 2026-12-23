import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DOJOS_P, REGLAS_ORO, GRUPOS_COLOR, P, fotoP, diapositivas } from '../../../lib/presentacion';
import { COLOR_GRADO } from '../../../lib/academia';
import { Ilustracion } from './Ilustraciones';
import logo from '../../../assets/logo-tm.svg';
import '@fontsource/anton/latin-400.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-700.css';
import '../../../styles/presentacion.css';
import { useAtrasCierra } from '../../../lib/atrasCierra';

/**
 * v1.65.0 · PRESENTACIÓN «LOS 10 DOJOS DE POSCOSECHA».
 * modo 'presentar': pantalla completa, una diapositiva a la vez con entrada animada (solo transform/opacity), flechas, teclado
 *   (← → espacio Inicio Fin, F pantalla completa, Esc salir) y deslizar. Solo se dibuja la diapositiva actual (rápido en cualquier equipo).
 * modo 'leer': todas una debajo de otra (content-visibility para que no pese), con índice que salta y «Imprimir / PDF».
 * El PDF ya listo está en /formacion/dojos_presentacion.pdf (mismas diapositivas, índice con enlaces).
 */
export const PDF_DOJOS = '/formacion/dojos_presentacion.pdf';
const total = () => diapositivas().length;
// v1.69.1 · el iPhone no tiene pantalla completa para páginas: ahí no se muestra el botón (antes se tocaba y no pasaba nada)
const PUEDE_COMPLETA = typeof document !== 'undefined' && !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);

function Cuenta({ a, activa }) {
  const [v, setV] = useState(activa ? 0 : a);
  useEffect(() => {
    if (!activa) { setV(a); return undefined; }
    let raf, ult = 0; const t0 = performance.now();
    const paso = t => { if (t - ult >= 33) { ult = t; const k = Math.min(1, (t - t0) / 700); setV(Math.round(a * (1 - Math.pow(1 - k, 3)))); if (k >= 1) return; } raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso); return () => cancelAnimationFrame(raf);
  }, [a, activa]);
  return <>{v}</>;
}

/* ---------------- una diapositiva ---------------- */
export function Diapositiva({ s, n, de, activa = true, irA, quieto }) {
  const d = s.d, c = d?.c || '#0F3D22';
  const pie = <footer className="pr-pie"><img src={logo} alt="" /><span>Los 10 dojos de poscosecha{d ? ` · Dojo ${d.n} · ${d.corto}` : ''}</span>
    <a className="pr-a-indice" href="#pr-indice" onClick={irA ? e => { e.preventDefault(); irA('indice'); } : undefined}>Índice</a><b>{n}/{de}</b></footer>;
  const A = ({ i = 0, cls = '', children, as: T = 'div', ...r }) => <T className={`pr-a ${cls}`} style={{ '--d': i }} {...r}>{children}</T>;
  const cuerpo = (() => {
    switch (s.tipo) {
      case 'portada': return <div className="pr-portada">
        <div className="pr-portada-fondo" style={{ backgroundImage: `url(${P}rosas_portada.webp)` }} />
        <A i={0} cls="pr-kicker">Ruta de aprendizaje · Poscosecha</A>
        <A i={1} as="h1" cls="pr-anton">Los 10 dojos<br />de poscosecha</A>
        <A i={2} as="p" cls="pr-lead">De la rosa al ramo perfecto: las 10 lecciones de poscosecha para presentar, leer y repasar.</A>
        <A i={3} cls="pr-portada-chips">{DOJOS_P.map(x => <span key={x.id} style={{ '--c': x.c }}>{x.n}</span>)}</A>
        <img className="pr-masc pr-a" style={{ '--d': 4 }} src={`${P}mascota_ramo.webp`} alt="" />
      </div>;
      case 'indice': return <div className="pr-indice" id="pr-indice-in">
        <A i={0} as="h2" cls="pr-anton pr-tit">Índice</A>
        <div className="pr-indice-grid">{DOJOS_P.map((x, k) => <a key={x.id} href={`#pr-${x.id}`} className="pr-a pr-indice-item" style={{ '--d': k * 0.5 + 1, '--c': x.c }} onClick={irA ? e => { e.preventDefault(); irA(x.id); } : undefined}>
          <b className="pr-anton">{String(x.n).padStart(2, '0')}</b><span>{x.t}</span></a>)}</div>
      </div>;
      case 'cap': return <div className="pr-cap" style={{ '--c': c }}>
        <div className="pr-cap-franja" style={{ backgroundImage: `url(${d.franja})` }} />
        <div className="pr-cap-txt"><A i={0} cls="pr-kicker claro">Dojo {d.n} de 10</A><A i={1} as="h2" cls="pr-anton">{d.t}</A>
          <A i={2} cls="pr-cap-lista">{d.slides.filter(x => x.t).slice(0, 4).map(x => <span key={x.t}>{x.t}</span>)}</A></div>
        <A i={1} cls="pr-cap-num pr-anton">{String(d.n).padStart(2, '0')}</A>
        <div className="pr-cap-foto pr-a" style={{ '--d': 2 }}><img className="pr-kb" src={fotoP(d.foto)} alt="" loading="lazy" decoding="async" /></div>
      </div>;
      case 'cita': return <div className="pr-cita" style={{ '--c': c }}>
        <div className="pr-cita-foto pr-a" style={{ '--d': 0 }}><img className="pr-kb" src={fotoP(s.foto)} alt="" loading="lazy" decoding="async" /></div>
        <div className="pr-cita-txt"><A i={1} cls="pr-comilla pr-anton">“</A><A i={2} as="blockquote">{s.txt}</A><A i={3} as="p" cls="pr-lead">{s.pie}</A></div>
        <img className="pr-masc chica pr-a" style={{ '--d': 4 }} src={`${P}mascota_senala.webp`} alt="" />
      </div>;
      case 'ideas': return <div className={`pr-ideas ${s.foto ? 'con-foto' : ''}`} style={{ '--c': c }}>
        <A i={0} as="h2" cls="pr-anton pr-tit">{s.t}</A>
        <div className="pr-ideas-cuerpo">
          <div className={`pr-tarjetas n${s.items.length}`}>{s.items.map(([ic, t, x], k) => <div key={t} className="pr-a pr-tarjeta" style={{ '--d': k + 1 }}><i className={`fa-solid ${ic}`}></i><b>{t}</b><span>{x}</span></div>)}</div>
          {s.foto && <div className="pr-foto-lado pr-a" style={{ '--d': 2 }}><img className="pr-kb" src={fotoP(s.foto)} alt="" loading="lazy" decoding="async" /></div>}
        </div>
      </div>;
      case 'ilus': return <div className="pr-ilus" style={{ '--c': c }}>
        <div className="pr-ilus-txt"><A i={0} as="h2" cls="pr-anton pr-tit">{s.t}</A><A i={1} as="p" cls="pr-lead">{s.txt}</A><A i={2} cls="pr-toca"><i className="fa-solid fa-hand-pointer"></i> Es interactiva: tócala.</A></div>
        <div className="pr-ilus-caja pr-a" style={{ '--d': 1 }}><Ilustracion id={s.id} /></div>
      </div>;
      case 'compara': return <div className="pr-compara" style={{ '--c': c }}>
        <A i={0} as="h2" cls="pr-anton pr-tit">{s.t}</A>
        <div className="pr-compara-par">{[s.a, s.b].map(([f, t], k) => <figure key={f} className={`pr-a ${k ? 'b' : 'a'}`} style={{ '--d': k + 1 }}><div><img className="pr-kb" src={fotoP(f)} alt={t} loading="lazy" decoding="async" /></div><figcaption><i className={`fa-solid ${k ? 'fa-circle-check' : 'fa-ban'}`}></i>{t}</figcaption></figure>)}</div>
      </div>;
      case 'fotos': return <div className="pr-fotos" style={{ '--c': c }}>
        <A i={0} as="h2" cls="pr-anton pr-tit">{s.t}</A><A i={1} as="p" cls="pr-lead">{s.txt}</A>
        <div className={`pr-fotos-grid n${s.fotos.length}`}>{s.fotos.map(([f, t], k) => <figure key={f} className="pr-a" style={{ '--d': k + 2 }}><div><img className="pr-kb" src={fotoP(f)} alt={t} loading="lazy" decoding="async" /></div><figcaption>{t}</figcaption></figure>)}</div>
      </div>;
      case 'grados': return <div className="pr-grados" style={{ '--c': c }}>
        <A i={0} as="h2" cls="pr-anton pr-tit">{s.t}</A><A i={1} as="p" cls="pr-lead">{s.txt}</A>
        <div className="pr-grados-barras">{s.filas.map(([g, x], k) => <div key={g} className="pr-a" style={{ '--d': k + 2, '--g': COLOR_GRADO[g], '--h': `${50 + k * 14}%` }}><span className="pr-barra-g" /><b className="pr-anton">{g}</b><small>{x}</small></div>)}</div>
      </div>;
      case 'numeros': return <div className="pr-numeros" style={{ '--c': c }}>
        <A i={0} as="h2" cls="pr-anton pr-tit">{s.t}</A>
        <div className="pr-numeros-fila">{s.items.map(([v, t], k) => <div key={v} className="pr-a" style={{ '--d': k + 1 }}><b className="pr-anton"><Cuenta a={Number(v)} activa={activa && !quieto} /></b><span>{t}</span></div>)}</div>
      </div>;
      case 'regla': return <div className="pr-regla" style={{ '--c': c }}>
        {s.foto && <div className="pr-regla-foto pr-a" style={{ '--d': 0 }}><img className="pr-kb" src={fotoP(s.foto)} alt="" loading="lazy" decoding="async" /></div>}
        <div><A i={1} cls="pr-kicker">Regla de oro</A><A i={2} as="h2" cls="pr-anton pr-regla-t">{s.txt}</A><A i={3} as="p" cls="pr-lead">{s.sub}</A>{s.nota && <A i={4} as="p" cls="pr-nota">{s.nota}</A>}</div>
        {!s.foto && <img className="pr-masc pr-a" style={{ '--d': 4 }} src={`${P}mascota_senala.webp`} alt="" />}
      </div>;
      case 'ejemplos': return <Ejemplos s={s} c={c} quieto={quieto} />;
      case 'pasos': return <div className="pr-pasos" style={{ '--c': c }}>
        <A i={0} as="h2" cls="pr-anton pr-tit">{s.t}</A>
        <ol>{s.items.map((x, k) => <li key={k} className="pr-a" style={{ '--d': k + 1 }}><span className="pr-anton">{k + 1}</span>{x}</li>)}</ol>
      </div>;
      case 'pregunta': return <Pregunta s={s} c={c} quieto={quieto} />;
      case 'colores': return <div className="pr-colores" style={{ '--c': c }}>
        <A i={0} as="h2" cls="pr-anton pr-tit">{s.t}</A><A i={1} as="p" cls="pr-lead">{s.txt}</A>
        <div className="pr-colores-grid">{GRUPOS_COLOR.map((g, k) => <div key={g.k} className="pr-a" style={{ '--d': k * 0.5 + 2, '--g': g.c }}><span className="pr-anton">{g.k}</span><b>{g.t}</b><small>{g.en}</small></div>)}</div>
      </div>;
      case 'recuerda': return <div className="pr-recuerda" style={{ '--c': c }}>
        <img className="pr-masc pr-a" style={{ '--d': 0 }} src={`${P}mascota_senala.webp`} alt="" />
        <div><A i={0} cls="pr-kicker">Recuerda</A><ul>{s.items.map((x, k) => <li key={k} className="pr-a" style={{ '--d': k + 1 }}><i className="fa-solid fa-check"></i>{x}</li>)}</ul></div>
      </div>;
      case 'oro': return <div className="pr-oro">
        <A i={0} as="h2" cls="pr-anton pr-tit">Las 10 reglas de oro</A>
        <ol>{REGLAS_ORO.map(([t, x], k) => <li key={k} className="pr-a" style={{ '--d': k * 0.5 + 1 }}><span className="pr-anton">{k + 1}</span><b>{t}</b><small>{x}</small></li>)}</ol>
      </div>;
      case 'cierre': return <div className="pr-portada pr-cierre">
        <div className="pr-portada-fondo" style={{ backgroundImage: `url(${P}rosas_repaso.webp)` }} />
        <A i={0} cls="pr-kicker">Gracias</A><A i={1} as="h1" cls="pr-anton">Cumplimos la promesa<br />al cliente</A>
        <A i={2} as="p" cls="pr-lead">Para practicar: la pestaña Dojos tiene lecciones cortas con retos, el certificado y la cartilla para imprimir.</A>
        <img className="pr-masc pr-a" style={{ '--d': 3 }} src={`${P}mascota_ramo.webp`} alt="" />
      </div>;
      default: return null;
    }
  })();
  return <section className={`pr-slide pr-${s.tipo}-s`} id={s.tipo === 'cap' ? `pr-${d.id}` : s.tipo === 'indice' ? 'pr-indice' : undefined} style={{ '--c': c }} aria-roledescription="diapositiva" aria-label={`${n} de ${de}`}>
    <div className="pr-lienzo">{s.tipo !== 'portada' && s.tipo !== 'cap' && s.tipo !== 'cierre' && <i className="pr-tira" />}{cuerpo}</div>
    {s.tipo !== 'portada' && pie}
  </section>;
}

function Ejemplos({ s, c, quieto }) {
  const [ver, setVer] = useState(quieto ? s.items.length : 0);
  const nombre = { cabeza: 'Cabeza', longitud: 'Longitud', calibre: 'Calibre' };
  const gCal = cal => (cal >= 3 ? 70 : cal === 2 ? 50 : 0);
  const gLon = l => (l >= 70 ? 70 : l >= 60 ? 60 : l >= 50 ? 50 : l >= 40 ? 40 : 0);
  return <div className="pr-ejemplos" style={{ '--c': c }}>
    <h2 className="pr-anton pr-tit pr-a" style={{ '--d': 0 }}>{s.t}</h2>
    <div className="pr-ej-lista">{s.items.map((e, k) => { const vals = [['cabeza', `${e.cab}`, e.cab], ['longitud', `${e.lon} cm`, gLon(e.lon)], ['calibre', `${e.cal}`, gCal(e.cal)]]; const abierto = k < ver;
      return <div key={k} className={`pr-ej pr-a ${abierto ? 'abierto' : ''}`} style={{ '--d': k + 1 }}>
        <span className="pr-ej-n pr-anton">{k + 1}</span>
        {vals.map(([p, txt, g]) => <span key={p} className={`pr-ej-par ${abierto && p === e.por ? 'manda' : ''}`} style={{ '--g': COLOR_GRADO[g] || '#9AA79A' }}><small>{nombre[p]}</small><b>{txt}</b></span>)}
        <span className="pr-ej-igual">=</span>
        {abierto ? <span className="pr-ej-g pr-anton" style={{ '--g': COLOR_GRADO[e.g] }}>{e.g}</span> : <button type="button" className="pr-ej-ver" onClick={() => setVer(k + 1)}>¿Grado?</button>}
      </div>; })}</div>
    <p className="pr-lead pr-a" style={{ '--d': 4 }}>Manda el parámetro más bajo: se marca en dorado.</p>
  </div>;
}
function Pregunta({ s, c, quieto }) {
  const [r, setR] = useState(null);
  const ver = quieto || r != null;
  return <div className={`pr-pregunta ${s.foto ? 'con-foto' : ''}`} style={{ '--c': c }}>
    <div>
      <span className="pr-kicker pr-a" style={{ '--d': 0 }}>Pregunta</span>
      <h2 className="pr-anton pr-tit pr-a" style={{ '--d': 1 }}>{s.t}</h2>
      <div className="pr-ops">{s.ops.map((o, k) => <button key={o} type="button" className={`pr-a pr-op ${ver ? (k === s.r ? 'bien' : k === r ? 'mal' : 'apagada') : ''}`} style={{ '--d': k + 2 }} onClick={() => setR(k)} disabled={ver && !quieto}>{o}</button>)}</div>
      {ver && <p className="pr-por"><i className={`fa-solid ${quieto || r === s.r ? 'fa-circle-check' : 'fa-circle-info'}`}></i> {s.por}</p>}
    </div>
    {s.foto && <div className="pr-foto-lado pr-a" style={{ '--d': 2 }}><img className="pr-kb" src={fotoP(s.foto)} alt="" loading="lazy" decoding="async" /></div>}
  </div>;
}

/* ---------------- el visor ---------------- */
export default function PresentacionDojos({ modo: modoIni = 'presentar', onCerrar }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const lista = useMemo(diapositivas, []);
  const [modo, setModo] = useState(modoIni);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const raiz = useRef(null), toque = useRef(null);
  const ir = useCallback(n => setI(x => { const y = Math.max(0, Math.min(lista.length - 1, n)); setDir(y >= x ? 1 : -1); return y; }), [lista.length]);
  const irA = useCallback(clave => {
    const k = clave === 'indice' ? 1 : lista.findIndex(s => s.tipo === 'cap' && s.d.id === clave);
    if (modo === 'presentar') ir(k);
    else {   // v1.69.1 · se vuelve a acomodar cuando las fotos ya cargaron (antes el índice podía caer en otra diapositiva)
      const el = () => raiz.current?.querySelector(clave === 'indice' ? '#pr-indice' : `#pr-${clave}`);
      el()?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => el()?.scrollIntoView({ behavior: 'auto', block: 'start' }), 700);
      setTimeout(() => el()?.scrollIntoView({ behavior: 'auto', block: 'start' }), 1600);
    }
  }, [lista, modo, ir]);
  useEffect(() => {
    const k = e => {
      if (e.key === 'Escape') { if (document.fullscreenElement) document.exitFullscreen?.(); else onCerrar(); return; }
      if (modo !== 'presentar') return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); ir(i + 1); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); ir(i - 1); }
      else if (e.key === 'Home') ir(0); else if (e.key === 'End') ir(lista.length - 1);
      else if (e.key.toLowerCase() === 'f') pantalla();
    };
    window.addEventListener('keydown', k); document.documentElement.classList.add('pr-abierta');
    return () => { window.removeEventListener('keydown', k); document.documentElement.classList.remove('pr-abierta'); };
  }, [modo, i, ir, lista.length, onCerrar]); // eslint-disable-line react-hooks/exhaustive-deps
  // precarga de las fotos de la siguiente diapositiva (así no hay saltos al avanzar)
  useEffect(() => {
    if (modo !== 'presentar') return;
    const s = lista[i + 1]; const f = s?.foto || s?.d?.foto; if (f) { const im = new Image(); im.decoding = 'async'; im.src = fotoP(f); }
  }, [i, modo, lista]);
  const pantalla = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else raiz.current?.requestFullscreen?.(); } catch { /* sin pantalla completa */ } };
  const imprimir = () => {
    const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(fr);
    const estilos = [...document.querySelectorAll('style, link[rel="stylesheet"]')].map(n => n.outerHTML).join('');
    const hojas = raiz.current.querySelector('.pr-leer').cloneNode(true);
    const d = fr.contentDocument; d.open(); d.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Los 10 dojos de poscosecha</title>${estilos}</head><body class="pr-print-body"></body></html>`); d.close();
    d.body.appendChild(d.importNode(hojas, true));
    d.querySelectorAll('img[loading]').forEach(im => im.removeAttribute('loading'));
    const listo = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } finally { setTimeout(() => fr.remove(), 2000); } };
    const imgs = [...d.images]; let faltan = imgs.filter(im => !im.complete).length;
    if (!faltan) setTimeout(listo, 400); else imgs.forEach(im => { if (!im.complete) im.onload = im.onerror = () => { faltan -= 1; if (!faltan) setTimeout(listo, 300); }; });
  };
  // v1.69.1 · teléfono acostado: la diapositiva con su diseño ancho (960×540), achicada para que quepa entera
  const [escala, setEscala] = useState(null);
  useEffect(() => {
    if (modo !== 'presentar') { setEscala(null); return undefined; }
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
    const medir = () => {
      const esc = raiz.current?.querySelector('.pr-escenario');
      if (!mq.matches || !esc) { setEscala(null); return; }
      const r = esc.getBoundingClientRect();
      setEscala(Math.max(0.2, Math.min((r.width - 8) / 960, (r.height - 8) / 540)));
    };
    medir(); const t = setTimeout(medir, 350);
    window.addEventListener('resize', medir); window.addEventListener('orientationchange', medir);
    return () => { clearTimeout(t); window.removeEventListener('resize', medir); window.removeEventListener('orientationchange', medir); };
  }, [modo]);
  const s = lista[i];
  const caps = DOJOS_P.map(d => ({ d, k: lista.findIndex(x => x.tipo === 'cap' && x.d.id === d.id) }));

  return createPortal(<div className={`pr ${modo === 'leer' ? 'pr-modo-leer' : 'pr-modo-presentar'}${escala ? ' pr-escalada' : ''}`} ref={raiz} role="dialog" aria-modal="true" aria-label="Presentación: Los 10 dojos de poscosecha">
    <header className="pr-barra">
      <button type="button" className="pr-btn" onClick={onCerrar} aria-label="Cerrar la presentación"><i className="fa-solid fa-xmark"></i></button>
      <b className="pr-barra-t">Los 10 dojos de poscosecha</b>
      <div className="pr-modos" role="tablist">
        <button type="button" role="tab" aria-selected={modo === 'presentar'} className={modo === 'presentar' ? 'on' : ''} onClick={() => setModo('presentar')}><i className="fa-solid fa-tv"></i> Presentar</button>
        <button type="button" role="tab" aria-selected={modo === 'leer'} className={modo === 'leer' ? 'on' : ''} onClick={() => setModo('leer')}><i className="fa-solid fa-book-open"></i> Leer</button>
      </div>
      <a className="pr-btn texto" href={PDF_DOJOS} download="Los 10 dojos de poscosecha.pdf"><i className="fa-solid fa-file-pdf"></i> <span>PDF</span></a>
      {modo === 'leer' ? <button type="button" className="pr-btn texto" onClick={imprimir}><i className="fa-solid fa-download"></i> <span>Imprimir</span></button>
        : PUEDE_COMPLETA && <button type="button" className="pr-btn" onClick={pantalla} aria-label="Pantalla completa"><i className="fa-solid fa-expand"></i></button>}
    </header>

    {modo === 'presentar' ? <>
      <div className="pr-escenario" onTouchStart={e => { toque.current = e.touches[0].clientX; }}
        onTouchEnd={e => { if (toque.current == null) return; const dx = e.changedTouches[0].clientX - toque.current; toque.current = null; if (dx < -60) ir(i + 1); else if (dx > 60) ir(i - 1); }}>
        <div key={s.key} className="pr-marco" style={escala ? { '--dir': dir, width: 960 * escala, height: 540 * escala } : { '--dir': dir }}>{escala
          ? <div className="pr-escala" style={{ transform: `scale(${escala})` }}><Diapositiva s={s} n={i + 1} de={lista.length} irA={irA} /></div>
          : <Diapositiva s={s} n={i + 1} de={lista.length} irA={irA} />}</div>
      </div>
      <footer className="pr-control">
        <button type="button" className="pr-btn" onClick={() => ir(i - 1)} disabled={i === 0} aria-label="Anterior"><i className="fa-solid fa-chevron-left"></i></button>
        <div className="pr-progreso" aria-hidden="true">{caps.map(({ d, k }, n) => { const fin = caps[n + 1]?.k ?? lista.length - 2; const lleno = i >= fin ? 1 : i < k ? 0 : (i - k + 1) / (fin - k);
          return <button type="button" key={d.id} title={d.t} style={{ '--c': d.c }} onClick={() => ir(k)}><i style={{ transform: `scaleX(${lleno})` }} /></button>; })}</div>
        <span className="pr-n">{i + 1} / {lista.length}</span>
        <button type="button" className="pr-btn sig" onClick={() => ir(i + 1)} disabled={i === lista.length - 1} aria-label="Siguiente"><i className="fa-solid fa-chevron-right"></i></button>
      </footer>
    </> : <div className="pr-leer">{lista.map((x, k) => <Diapositiva key={x.key} s={x} n={k + 1} de={lista.length} irA={irA} quieto />)}</div>}
  </div>, document.body);
}
export { total };
