import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  UNIDADES, UNIDAD, LECCIONES, LECCION, E, foto, franja, tarjetasDeRepaso, tarjetasDeErrores, LECCION_ERRORES, esReto,
  leerEscuela, elegirAprendiz, aprendiz, terminarLeccion, racha, estrellas, dojosCompletos, certificadoDe, META_DIA, xpHoy,
} from '../../../lib/escuela';
import { FUENTES } from '../../../lib/cuaderno';
import { REGLAS_ORO, COLOR_GRADO, GRADOS, clasificar, rosaAlAzar, TORCEDURAS, ETIQUETA_BONCHEO, leerProgreso } from '../../../lib/academia';
import { sonar, sonidoActivo, cambiarSonido } from '../../../lib/sonidos';
import { Etiqueta, Confeti } from './JuegosAcademia';
const CuadernoForm = lazy(() => import('./CuadernoForm'));   // la cartilla se descarga solo cuando se abre
const PresentacionDojos = lazy(() => import('./PresentacionDojos'));   // la presentación, igual
const PDF_DOJOS = '/formacion/dojos_presentacion.pdf';
import { DibujoRosa, DibujoTallo, Ilustracion } from './Ilustraciones';
import { Evaluacion } from './AcademiaForm';
import { guardarDia } from '../../../lib/formacion';
import { puedeBitacora } from '../BitacoraForm';
import logo from '../../../assets/logo-tm.svg';
import '@fontsource/anton/latin-400.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/poppins/latin-700-italic.css';
import '../../../styles/academia.css';
import '../../../styles/escuela.css';
import { useAtrasCierra } from '../../../lib/atrasCierra';

/**
 * v1.62.0 · DOJOS — pestaña de Formación (?vista=aprende). Antes «Escuela de poscosecha» (v1.61).
 * Camino de lecciones con la identidad del Manual de Poscosecha: cada dojo (unidad) terminado deja su sello con el color del capítulo.
 * Al terminar todo, certificado con código único (TM-DOJ-AAMM-XXXXX-V). Cada lección es una serie de tarjetas (una idea por pantalla)
 * con retos que responden al instante; lo que se falla vuelve a salir al final y queda en «Mis errores» para repasarlo otro día.
 * Al terminar una lección de una persona en formación se anota en su bitácora de hoy (tema de la unidad + «Dojos: …» en la nota);
 * el «Tablero del formador» lee esas notas para mostrar el avance de todo el grupo. Avance por aprendiz en este dispositivo.
 */
const fechaLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ETIQ_NOTA = /(?:Escuela|Dojos): ([^·]*)/;
function useEscuela() {
  const [e, setE] = useState(leerEscuela);
  useEffect(() => { const f = () => setE(leerEscuela()); window.addEventListener('tm-escuela', f); return () => window.removeEventListener('tm-escuela', f); }, []);
  return e;
}

/** Sello de dojo completo: insignia redonda con el color del capítulo del manual y su número. */
export function Sello({ u, tam = 64, ganado = true }) {
  const c = ganado ? u.c : '#C9CDD3', n = u.id === 'repaso' ? '★' : u.id === 'intro' ? '0' : String(u.n);
  const dientes = Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2, r = k % 2 ? 44 : 48; return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`; }).join(' ');
  return <svg viewBox="0 0 100 100" width={tam} height={tam} aria-hidden="true" className={`es-insignia ${ganado ? 'ganado' : ''}`}>
    <polygon points={dientes} fill={ganado ? c : '#fff'} stroke={c} strokeWidth={ganado ? 0 : 2.5} strokeDasharray={ganado ? undefined : '4 4'} />
    <circle cx="50" cy="50" r="35" fill={ganado ? '#fff' : '#F6F7F9'} />
    <circle cx="50" cy="50" r="30" fill="none" stroke={c} strokeWidth="2" />
    <text x="50" y={ganado ? 58 : 62} textAnchor="middle" fontFamily="Anton, sans-serif" fontSize={ganado ? 30 : 34} fill={c}>{n}</text>
    {ganado && <text x="50" y="74" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="700" fontSize="8" letterSpacing="1.5" fill={c}>DOJO</text>}
  </svg>;
}
function MetaDia({ xp }) {
  const p = Math.min(1, xp / META_DIA), r = 20, c = 2 * Math.PI * r;
  return <span className="es-meta" title={`Meta del día: ${META_DIA} puntos`}>
    <svg viewBox="0 0 48 48" width="48" height="48"><circle cx="24" cy="24" r={r} fill="none" stroke="#E9EBEE" strokeWidth="6" />
      <circle cx="24" cy="24" r={r} fill="none" stroke={p >= 1 ? '#3FA535' : '#F2B705'} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 24 24)" /></svg>
    <span><b>{Math.min(xp, 999)}</b>/{META_DIA}<small>meta de hoy</small></span>
  </span>;
}

export default function EscuelaForm({ lista = [], ctx }) {
  const e = useEscuela();
  const ap = aprendiz(e);
  const [abierta, setAbierta] = useState(null);
  const [todas, setTodas] = useState(false);
  const [cartilla, setCartilla] = useState(false);
  useAtrasCierra(cartilla, () => setCartilla(false));   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const [certif, setCertif] = useState(false);
  const [presenta, setPresenta] = useState(null);   // 'presentar' | 'leer'
  const [sonido, setSonido] = useState(sonidoActivo);
  const enCurso = useMemo(() => lista.filter(a => a.f.estado === 'formacion').sort((x, y) => x.persona.nombre.localeCompare(y.persona.nombre)), [lista]);
  const hechas = ap.hechas || {};
  const orden = LECCIONES.map(l => l.id);
  const siguiente = orden.find(id => !hechas[id]);
  const abiertaPara = id => todas || hechas[id] || id === siguiente;
  const total = LECCIONES.length, nHechas = orden.filter(id => hechas[id]).length;
  const ganados = dojosCompletos(hechas);
  const ultimo = [...UNIDADES].reverse().find(u => ganados.includes(u.id));
  const nErr = tarjetasDeErrores(ap.errores).length;
  const completo = nHechas === total;

  if (cartilla) return <div className="es-cartilla"><button className="btn-secondary" onClick={() => setCartilla(false)}><i className="fa-solid fa-chevron-left"></i> Volver a los Dojos</button><Suspense fallback={<p className="es-cargando">Abriendo la cartilla…</p>}><CuadernoForm lista={lista} ctx={ctx} /></Suspense></div>;

  return <section className="es">
    <header className="es-hero" style={{ '--franja': `url(${franja('portada')})` }}>
      <div className="es-hero-txt">
        <span className="es-barra" /><span className="es-kicker">Ruta de aprendizaje · Poscosecha</span>
        <h2 className="es-anton">Dojos</h2>
        <p>Lecciones cortas con las fotos del manual y retos que responden al instante. De la rosa al ramo perfecto.</p>
        <div className="es-sellos" aria-label={`Dojos completos: ${ganados.length} de ${UNIDADES.length}`}>{UNIDADES.map(u => <span key={u.id} title={`${u.id === 'repaso' ? 'Repaso final' : u.t}${ganados.includes(u.id) ? ' · completo' : ''}`}><Sello u={u} tam={44} ganado={ganados.includes(u.id)} /></span>)}</div>
      </div>
      <img className="es-hero-masc" src={`${E}mascota_ramo.webp`} alt="" aria-hidden="true" />
    </header>

    <div className="es-panel">
      <label className="es-aprendiz"><span>¿Quién entrena?</span>
        <select value={ap.key} onChange={ev => { const a = enCurso.find(x => `f${x.f.id}` === ev.target.value); elegirAprendiz(ev.target.value, a ? a.persona.nombre : 'Práctica libre'); }}>
          <option value="libre">Práctica libre</option>
          {enCurso.map(a => <option key={a.f.id} value={`f${a.f.id}`}>{a.persona.nombre} · día {a.diaActual} de {a.n}</option>)}
        </select>
        <small><b>{ganados.length}</b> de {UNIDADES.length} dojos completos</small></label>
      <MetaDia xp={xpHoy(ap)} />
      <div className="es-stats">
        <span title="Días seguidos"><i className="fa-solid fa-fire"></i><b>{racha(ap.dias)}</b> días</span>
        <span title="Puntos"><i className="fa-solid fa-star"></i><b>{ap.xp || 0}</b> puntos</span>
        <span title="Lecciones"><i className="fa-solid fa-check"></i><b>{nHechas}</b>/{total}</span>
      </div>
      <div className="es-panel-acc">
        {nErr > 0 && <button className="es-chip es-chip-err" onClick={() => setAbierta('errores')}><i className="fa-solid fa-rotate"></i> Repasar mis errores ({nErr})</button>}
        {completo && <button className="es-chip es-chip-oro" onClick={() => setCertif(true)}><i className="fa-solid fa-medal"></i> Mi certificado</button>}
        <button className={`es-chip ${todas ? 'on' : ''}`} onClick={() => setTodas(x => !x)} aria-pressed={todas}><i className="fa-solid fa-lock-open"></i> Abrir todas (formador)</button>
        <button className="es-chip" onClick={() => setCartilla(true)}><i className="fa-solid fa-file-pdf"></i> Cartilla para imprimir</button>
        <button className={`es-chip ${sonido ? '' : 'off'}`} onClick={() => { cambiarSonido(!sonido); setSonido(!sonido); }} aria-pressed={sonido}><i className={`fa-solid ${sonido ? 'fa-bell' : 'fa-bell-slash'}`}></i> Sonido</button>
      </div>
    </div>

    <section className="es-pres" aria-label="Presentación de los 10 dojos">
      <img src={`${E}rosas_portada.webp`} alt="" aria-hidden="true" className="es-pres-fondo" loading="lazy" />
      <div className="es-pres-txt"><span className="es-kicker">Nuevo · para presentar y leer</span><h3 className="es-anton">Los 10 dojos de poscosecha</h3>
        <p>Todo lo que explicaban los dojos en audio, en una presentación animada e interactiva: la cabeza, el punto de corte, el tallo, los grados, el color, los ramos, la limpieza, la lámina, las plagas y la calidad.</p></div>
      <div className="es-pres-acc">
        <button className="es-boton" onClick={() => setPresenta('presentar')}><i className="fa-solid fa-tv"></i> Presentar</button>
        <button className="es-boton es-boton-claro" onClick={() => setPresenta('leer')}><i className="fa-solid fa-book-open"></i> Leer</button>
        <a className="es-boton es-boton-claro" href={PDF_DOJOS} download="Los 10 dojos de poscosecha.pdf"><i className="fa-solid fa-file-pdf"></i> PDF</a>
      </div>
    </section>

    <TableroFormador enCurso={enCurso} />

    {UNIDADES.map(u => {
      const ls = LECCIONES.filter(l => l.u === u.id); const hu = ls.filter(l => hechas[l.id]).length; const gano = ganados.includes(u.id);
      return <section key={u.id} className="es-unidad" style={{ '--c': u.c, '--franja': `url(${franja(u.id)})` }}>
        <header className="es-u-cab">
          <div><span className="es-barra" /><span className="es-kicker">{u.n ? `Dojo ${u.n}` : 'Dojo de bienvenida'}{u.id === 'repaso' ? ' · Final' : ''}</span>
            <h3 className="es-anton">{u.id === 'repaso' ? 'Repaso final' : u.t}</h3><p>{u.sub}</p></div>
          <span className="es-u-av"><b>{hu}</b>/{ls.length}</span>
          <img src={`${E}mascota_senala.webp`} alt="" aria-hidden="true" />
        </header>
        <ol className="es-camino">{ls.map((l, i) => {
          const h = hechas[l.id]; const ab = abiertaPara(l.id); const actual = l.id === siguiente;
          const x = Math.round(Math.sin(i * 1.15) * 34);
          return <li key={l.id} style={{ '--x': `${x}%` }}>
            <button className={`es-nodo ${h ? 'hecho' : ab ? 'abierto' : 'cerrado'} ${actual ? 'actual' : ''} ${l.repaso ? 'repaso' : ''} ${l.evaluacion ? 'eval' : ''}`}
              onClick={() => ab && setAbierta(l.id)} aria-label={`${l.t}${h ? ' (hecha)' : ab ? '' : ' (bloqueada)'}`}>
              {actual && <span className="es-empezar es-anton">{h ? 'Repetir' : 'Empezar'}</span>}
              <span className="es-nodo-in"><i className={`fa-solid ${ab || h ? l.icono : 'fa-lock'}`}></i></span>
              {h && <span className="es-estrellas">{[1, 2, 3].map(k => <i key={k} className={`fa-solid fa-star ${k <= estrellas(h.pct) ? 'on' : ''}`}></i>)}</span>}
            </button>
            <span className="es-nodo-txt"><b>{l.t}</b><small>{l.repaso ? 'Repaso' : l.evaluacion ? 'Evaluación' : 'Lección'} · {l.min} min{h ? ` · ${h.pct} %` : ''}</small></span>
          </li>;
        })}
          <li className="es-sello-nodo" style={{ '--x': '0%' }}><Sello u={u} tam={96} ganado={gano} />
            <span className="es-nodo-txt"><b>{gano ? 'Dojo completo' : 'Sello del dojo'}</b><small>{gano ? '¡Muy bien!' : 'Termina las lecciones de este dojo'}</small></span></li>
        </ol>
        <p className="es-cinta"><span>{u.mantra}</span></p>
      </section>;
    })}

    {abierta && <Jugador l={abierta === 'errores' ? LECCION_ERRORES : LECCION[abierta]} ap={ap} lista={lista} ctx={ctx} onCerrar={() => setAbierta(null)} />}
    {certif && <Certificado ap={ap} onCerrar={() => setCertif(false)} />}
    {presenta && <Suspense fallback={null}><PresentacionDojos modo={presenta} onCerrar={() => setPresenta(null)} /></Suspense>}
  </section>;
}

/* ============================== TABLERO DEL FORMADOR ============================== */
function TableroFormador({ enCurso }) {
  const filas = useMemo(() => enCurso.map(a => {
    const vistas = new Set(); let ultima = null;
    (a.dias || []).forEach(d => { const m = (d.bitacora?.nota || '').match(ETIQ_NOTA); if (m) { m[1].split(',').map(x => x.trim()).filter(Boolean).forEach(t => vistas.add(t)); ultima = d.fecha; } });
    const hechas = Object.fromEntries(LECCIONES.filter(l => vistas.has(l.t)).map(l => [l.id, true]));
    return { a, hechas, n: Object.keys(hechas).length, ultima, completos: dojosCompletos(hechas) };
  }), [enCurso]);
  if (!enCurso.length) return null;
  return <details className="es-tablero">
    <summary><i className="fa-solid fa-users"></i> Tablero del formador <small>· avance del grupo según la bitácora</small></summary>
    <div className="es-tab-caja"><table className="es-tab">
      <thead><tr><th>Persona</th><th>Día</th><th>Dojos</th><th>Lecciones</th>{UNIDADES.map(u => <th key={u.id} style={{ color: u.c }} title={u.t}>{u.n || 'B'}</th>)}<th>Última</th></tr></thead>
      <tbody>{filas.map(({ a, hechas, n, ultima, completos }) => <tr key={a.f.id}>
        <th scope="row">{a.persona.nombre}</th><td>{a.diaActual}/{a.n}</td>
        <td><b>{completos.length}</b>/{UNIDADES.length}</td>
        <td><b>{n}</b>/{LECCIONES.length}</td>
        {UNIDADES.map(u => { const ls = LECCIONES.filter(l => l.u === u.id); return <td key={u.id}><span className="es-tab-puntos">{ls.map(l => <i key={l.id} title={l.t} style={hechas[l.id] ? { background: u.c } : undefined} />)}</span></td>; })}
        <td>{ultima ? ultima.slice(5).split('-').reverse().join('/') : '—'}</td></tr>)}</tbody></table></div>
    <p className="es-tab-nota">Sale de lo anotado en la bitácora («Dojos: …» en la nota de cada día) cuando la persona termina una lección con su nombre elegido en «¿Quién entrena?».</p>
  </details>;
}

/* ============================== CERTIFICADO ============================== */
function Certificado({ ap, onCerrar }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const ref = useRef(null);
  const [guardado, setGuardado] = useState(null);
  useEffect(() => { setGuardado(certificadoDe(ap.key)); }, [ap.key]);   // se crea una sola vez y queda guardado
  const cert = guardado || { codigo: '…', fecha: new Date().toISOString().slice(0, 10) };
  const [y, m, d] = cert.fecha.split('-').map(Number);
  const hoy = new Date(y, m - 1, d).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  const imprimir = () => {
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;'; document.body.appendChild(fr);
    const estilos = [...document.querySelectorAll('style, link[rel="stylesheet"]')].map(n => n.outerHTML).join('');
    const d = fr.contentDocument; d.open(); d.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Certificado Dojos · ${ap.nombre} · ${cert.codigo}</title>${estilos}<style>@page{size:A4 landscape;margin:10mm}body{margin:0;background:#fff}</style></head><body></body></html>`); d.close();
    d.body.appendChild(d.importNode(ref.current, true));
    const imgs = [...d.images]; let faltan = imgs.filter(i => !i.complete).length;
    const listo = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } finally { setTimeout(() => fr.remove(), 1500); } };
    if (!faltan) setTimeout(listo, 300); else imgs.forEach(i => { i.onload = i.onerror = () => { faltan -= 1; if (!faltan) setTimeout(listo, 200); }; });
  };
  return <div className="es-jugador es-cert-fondo" role="dialog" aria-label="Certificado">
    <div className="es-j-top"><button className="es-x" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button><span className="es-anton">Certificado</span>
      <button className="es-boton es-boton-chico" onClick={imprimir}><i className="fa-solid fa-file-pdf"></i> Imprimir</button></div>
    <div className="es-j-cuerpo">
      <div className="es-cert" ref={ref} style={{ '--franja': `url(${franja('portada')})` }}>
        <div className="es-cert-franja" />
        <img className="es-cert-logo" src={logo} alt="Torremolinos" />
        <span className="es-cert-k">Ruta de aprendizaje · Poscosecha</span>
        <h2 className="es-anton">Certificado de Dojos</h2>
        <p>Se certifica que</p>
        <b className="es-cert-nombre">{ap.nombre}</b>
        <p>completó los 7 dojos de poscosecha —de la bienvenida al repaso final—, las 24 lecciones y la evaluación final.</p>
        <div className="es-cert-sellos">{UNIDADES.map(u => <Sello key={u.id} u={u} tam={58} />)}</div>
        <div className="es-cert-pie"><span>{hoy}</span><span>{ap.xp || 0} puntos</span><span>«Cumplimos la promesa al cliente»</span></div>
        <div className="es-cert-cod"><span>Código del certificado</span><b>{cert.codigo}</b></div>
        <img className="es-cert-masc" src={`${E}mascota_ramo.webp`} alt="" aria-hidden="true" />
      </div>
    </div>
  </div>;
}

/* ============================== REPRODUCTOR DE LECCIÓN ============================== */
function expandir(l, ap) {
  const base = l.id === 'errores' ? tarjetasDeErrores(ap.errores) : l.repaso ? tarjetasDeRepaso(l) : (l.tarjetas || []).map((t, i) => ({ ...t, _src: { l: l.id, i } }));
  return base.flatMap(t => (t.tipo === 'grado' ? Array.from({ length: t.rondas || 1 }, () => ({ tipo: 'grado1', r: rosaAlAzar() }))
    : t.tipo === 'torcedura' ? [...TORCEDURAS].sort(() => Math.random() - 0.5).slice(0, t.rondas || 1).map(x => ({ tipo: 'torc1', x, espejo: Math.random() < 0.5 }))
      : [t])).map((t, i) => ({ ...t, _k: i }));
}

function Jugador({ l, ap, lista, ctx, onCerrar }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const u = UNIDAD[l.u];
  const [cola, setCola] = useState(() => expandir(l, ap));
  const [i, setI] = useState(0);
  const [eleccion, setEleccion] = useState(null);
  const [fb, setFb] = useState(null);           // {bien, txt}
  const [stats, setStats] = useState({ retos: 0, bien: 0, xp: 0, falladas: new Set(), srcMal: [], srcBien: [] });
  const [fin, setFin] = useState(null);
  const inicio = useRef(Date.now());
  const tarjeta = cola[i];
  useEffect(() => { const k = ev => { if (ev.key === 'Escape') onCerrar(); }; window.addEventListener('keydown', k); document.documentElement.classList.add('es-jugando'); return () => { window.removeEventListener('keydown', k); document.documentElement.classList.remove('es-jugando'); }; }, [onCerrar]);

  const responder = (bien, txt) => {
    const primera = !stats.falladas.has(tarjeta._k);
    sonar(bien ? 'bien' : 'mal');
    setFb({ bien, txt });
    setStats(s => ({ retos: s.retos + (primera ? 1 : 0), bien: s.bien + (bien && primera ? 1 : 0), xp: s.xp + (bien ? (primera ? 10 : 5) : 0),
      falladas: bien ? s.falladas : new Set([...s.falladas, tarjeta._k]),
      srcMal: !bien && primera && tarjeta._src ? [...s.srcMal, tarjeta._src] : s.srcMal,
      srcBien: bien && primera && tarjeta._src ? [...s.srcBien, tarjeta._src] : s.srcBien }));
    if (!bien && !tarjeta._otra) setCola(c => [...c, { ...tarjeta, _otra: true }]);   // lo fallado vuelve a salir una vez al final
  };
  const avanzar = () => {
    setFb(null); setEleccion(null);
    if (i + 1 < cola.length) { setI(i + 1); return; }
    const pct = stats.retos ? Math.round(stats.bien / stats.retos * 100) : 100;
    const xp = stats.xp + 10;
    const antes = dojosCompletos(aprendiz().hechas);
    const a2 = terminarLeccion(l.id, { xp, pct, falladas: stats.srcMal, acertadas: stats.srcBien });
    const nuevo = dojosCompletos(a2.hechas).find(x => !antes.includes(x)) || null;
    sonar(nuevo ? 'sello' : 'fin');
    setFin({ pct, xp, seg: Math.round((Date.now() - inicio.current) / 1000), dojo: nuevo });
  };

  if (l.evaluacion) return <div className="es-jugador" style={{ '--c': u.c }} role="dialog" aria-label="Evaluación final">
    <div className="es-j-top"><button className="es-x" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button><span className="es-anton">Evaluación final</span></div>
    <div className="es-j-cuerpo es-j-eval"><Evaluacion lista={lista} ctx={ctx} />
      <button className="es-boton" onClick={() => { const pct = leerProgreso().eval?.final || 0; terminarLeccion('eval', { xp: Math.round(pct / 2), pct }); onCerrar(); }}>Terminar</button></div>
  </div>;
  if (!cola.length) return <div className="es-jugador" style={{ '--c': u.c }} role="dialog"><div className="es-j-top"><button className="es-x" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button></div>
    <div className="es-j-cuerpo"><div className="es-tarjeta"><h3 className="es-t">No tienes errores para repasar.</h3><p className="es-p">¡Muy bien! Sigue con la próxima lección.</p></div></div>
    <div className="es-pie"><button className="es-boton" onClick={onCerrar}>Volver</button></div></div>;

  return <div className="es-jugador" style={{ '--c': u.c }} role="dialog" aria-label={l.t}>
    <div className="es-j-top">
      <button className="es-x" onClick={onCerrar} aria-label="Cerrar la lección"><i className="fa-solid fa-xmark"></i></button>
      <div className="es-j-barra" aria-hidden="true"><i style={{ transform: `scaleX(${fin ? 1 : i / cola.length})` }} /></div>
      <span className="es-j-xp"><i className="fa-solid fa-star"></i> {stats.xp}</span>
    </div>
    <div className="es-j-cuerpo">
      {fin ? <Final l={l} u={u} fin={fin} ap={ap} lista={lista} ctx={ctx} onCerrar={onCerrar} />
        : <div className="es-tarjeta" key={tarjeta._k + (tarjeta._otra ? 'b' : '')}>
          {tarjeta._otra && <span className="es-otra"><i className="fa-solid fa-rotate"></i> Repasemos esta</span>}
          {l.id === 'errores' && !tarjeta._otra && <span className="es-otra"><i className="fa-solid fa-rotate"></i> De «Mis errores»</span>}
          <Tarjeta t={tarjeta} eleccion={eleccion} setEleccion={setEleccion} fb={fb} responder={responder} />
        </div>}
    </div>
    {!fin && <Pie t={tarjeta} eleccion={eleccion} fb={fb} responder={responder} avanzar={avanzar} />}
  </div>;
}

/** Barra inferior: «Comprobar» / «Continuar» y la hoja de respuesta (verde o naranja). */
function Pie({ t, eleccion, fb, responder, avanzar }) {
  const reto = esReto(t) || t.tipo === 'grado1' || t.tipo === 'torc1';
  const autoComprobado = ['ordenar', 'regleta', 'etiqueta', 'grado1', 'torc1'].includes(t.tipo);
  const comprobar = () => {
    if (t.tipo === 'opcion') responder(eleccion === t.r, t.por);
    if (t.tipo === 'vf') responder(eleccion === t.r, t.por);
  };
  if (fb) return <div className={`es-pie es-fb ${fb.bien ? 'bien' : 'mal'}`} role="status">
    <div className="es-fb-txt"><b>{fb.bien ? ['¡Muy bien!', '¡Exacto!', '¡Así es!'][Math.floor(Math.random() * 3)] : 'Casi…'}</b>{fb.txt && <span>{fb.txt}</span>}</div>
    {fb.bien && <img src={`${E}mascota_ramo.webp`} alt="" aria-hidden="true" />}
    <button className="es-boton" onClick={avanzar} autoFocus>{fb.bien ? 'Continuar' : 'Entendido'}</button>
  </div>;
  if (reto && !autoComprobado) return <div className="es-pie"><button className="es-boton" disabled={eleccion == null} onClick={comprobar}>Comprobar</button></div>;
  if (reto) return <div className="es-pie es-pie-vacio" />;
  return <div className="es-pie"><button className="es-boton" onClick={avanzar} autoFocus>Continuar</button></div>;
}

function Foto({ f, alt = '' }) { return <img className="es-foto" src={foto(f)} alt={alt} loading="lazy" />; }

function Tarjeta({ t, eleccion, setEleccion, fb, responder }) {
  switch (t.tipo) {
    case 'idea': return <>
      {t.k && <span className="es-k">{t.k}</span>}
      <h3 className="es-t">{t.t}</h3>
      {t.txt && <p className="es-p">{t.txt}</p>}
      {t.foto && <Foto f={t.foto} />}
      {t.fotos && <div className={`es-fotos n${t.fotos.length}`}>{t.fotos.map(f => <Foto key={f} f={f} />)}</div>}
    </>;
    case 'dato': return <div className="es-dato"><span className="es-k">¿Sabías que…?</span><b className="es-anton">{t.n}</b><p className="es-p">{t.t}</p>
      {t.fuente && <a href={FUENTES[t.fuente][1]} target="_blank" rel="noreferrer" className="es-fuente">Fuente: {FUENTES[t.fuente][0]}</a>}</div>;
    case 'comparar': return <><span className="es-k">Compara</span><h3 className="es-t">{t.t}</h3>
      <div className="es-comparar">{[t.a, t.b].map(([f, txt], k) => <figure key={f}><Foto f={f} alt={txt} /><figcaption className={k ? 'b' : 'a'}>{txt}</figcaption></figure>)}</div>
      {t.txt && <p className="es-p">{t.txt}</p>}</>;
    case 'ilus': return <><span className="es-k">Explora</span><h3 className="es-t">{t.t}</h3>{t.txt && <p className="es-p">{t.txt}</p>}<div className="es-ilus"><Ilustracion id={t.id} /></div></>;
    case 'lista': return <><span className="es-k">Lo esencial</span><h3 className="es-t">{t.t}</h3>
      <ol className="es-lista">{t.items.map(([a, b], k) => <li key={a} style={{ '--i': k }}><span className="es-anton" style={GRADOS.includes(Number(a)) ? { background: COLOR_GRADO[a] } : undefined}>{GRADOS.includes(Number(a)) ? a : k + 1}</span><div><b>{GRADOS.includes(Number(a)) ? `Grado ${a}` : a}</b><small>{b}</small></div></li>)}</ol></>;
    case 'flip': return <FlipTarjetas items={t.items} />;
    case 'checklist': return <ChecklistTarjeta t={t} />;
    case 'oro': return <><span className="es-k">Si recuerdas solo diez cosas</span><h3 className="es-t">Las 10 reglas de oro</h3>
      <ol className="es-oro">{REGLAS_ORO.map(([a, b], k) => <li key={a} style={{ '--i': k }}><span className="es-anton">{k + 1}</span><div><b>{a}</b><small>{b}</small></div></li>)}</ol></>;
    case 'opcion': return <><span className="es-k es-k-reto">Tu turno</span><h3 className="es-t">{t.q}</h3>{t.foto && <Foto f={t.foto} />}
      <div className={`es-ops ${typeof t.o[0] === 'object' ? 'fotos' : ''}`}>{t.o.map((o, k) => <button key={k} disabled={!!fb}
        className={`es-op ${eleccion === k ? 'sel' : ''} ${fb ? (k === t.r ? 'correcta' : eleccion === k ? 'mal' : 'apagada') : ''}`} onClick={() => setEleccion(k)}>
        {typeof o === 'object' ? <><Foto f={o.foto} /><span>{o.txt}</span></> : <><span className="es-letra">{'ABCD'[k]}</span>{o}</>}</button>)}</div></>;
    case 'vf': return <><span className="es-k es-k-reto">¿Verdadero o falso?</span><h3 className="es-t">{t.q}</h3>{t.foto && <Foto f={t.foto} />}
      <div className="es-ops vf">{[[true, 'Verdadero', 'fa-check'], [false, 'Falso', 'fa-xmark']].map(([v, txt, ic]) => <button key={txt} disabled={!!fb}
        className={`es-op ${eleccion === v ? 'sel' : ''} ${fb ? (v === t.r ? 'correcta' : eleccion === v ? 'mal' : 'apagada') : ''}`} onClick={() => setEleccion(v)}><i className={`fa-solid ${ic}`}></i> {txt}</button>)}</div></>;
    case 'ordenar': return <Ordenar t={t} fb={fb} responder={responder} />;
    case 'regleta': return <RetoRegleta fb={fb} responder={responder} />;
    case 'grado1': return <RetoGrado r={t.r} fb={fb} responder={responder} />;
    case 'torc1': return <><span className="es-k es-k-reto">¿Pasa o no pasa?</span><h3 className="es-t">Mira el tallo sobre la carretera.</h3>
      <div className="es-torc"><DibujoTallo k={t.x.k} espejo={t.espejo} />
        <div className="es-ops vf col">{[[true, 'Pasa', 'fa-circle-check'], [false, 'No pasa', 'fa-ban']].map(([v, txt, ic]) => <button key={txt} disabled={!!fb}
          className={`es-op ${fb ? (v === t.x.pasa ? 'correcta' : 'apagada') : ''}`} onClick={() => responder(v === t.x.pasa, `${t.x.t}. ${t.x.por}`)}><i className={`fa-solid ${ic}`}></i> {txt}</button>)}</div></div></>;
    case 'etiqueta': { const c = ETIQUETA_BONCHEO.find(x => x.k === t.campo);
      return <><span className="es-k es-k-reto">Toca en la etiqueta</span><h3 className="es-t">¿Dónde está {t.campo === 'mesa' ? 'la mesa de boncheo' : t.campo === 'serial' ? 'el serial' : c.t.toLowerCase()}?</h3>
        <div className="es-etq"><Etiqueta campos={ETIQUETA_BONCHEO} tipo="boncheo" onToca={x => !fb && responder(x.k === t.campo, `${c.v}: ${c.t}.`)} estado={fb ? { [t.campo]: 'correcta' } : null} /></div></>; }
    default: return null;
  }
}

function FlipTarjetas({ items }) {
  const [v, setV] = useState(() => new Set());
  return <><span className="es-k">Voltea las tarjetas</span><h3 className="es-t">Palabras de todos los días</h3>
    <div className="es-flip">{items.map(([a, b]) => <button key={a} className={v.has(a) ? 'vuelta' : ''} onClick={() => setV(s => { const n = new Set(s); n.has(a) ? n.delete(a) : n.add(a); return n; })} aria-pressed={v.has(a)}>
      <span className="es-flip-in"><span className="es-cara"><b>{a}</b><small>¿Qué es?</small></span><span className="es-cara atras"><b>{a}</b>{b}</span></span></button>)}</div></>;
}
function ChecklistTarjeta({ t }) {
  const [m, setM] = useState(() => new Set());
  return <><span className="es-k">Tu checklist</span><h3 className="es-t">{t.t}</h3>
    <ul className="es-check">{t.items.map((x, k) => <li key={x}><label><input type="checkbox" checked={m.has(k)} onChange={() => setM(s => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; })} /><span>{x}</span></label></li>)}</ul>
    {m.size === t.items.length && <span className="es-sello es-anton">¡Listo para enviar!</span>}</>;
}
function Ordenar({ t, fb, responder }) {
  const fichas = useMemo(() => t.items.map((x, k) => ({ x, k })).sort(() => Math.random() - 0.5), [t]);
  const [puestas, setPuestas] = useState([]); const [err, setErr] = useState(0); const [mal, setMal] = useState(null);
  const toca = f => {
    if (fb) return;
    if (f.k === puestas.length) { const n = [...puestas, f]; setPuestas(n); setMal(null); if (n.length === t.items.length) responder(err === 0, err ? `Tuviste ${err} error${err > 1 ? 'es' : ''}. El orden: ${t.items.join(' → ')}.` : t.items.join(' → ')); }
    else { setErr(e => e + 1); setMal(f.k); }
  };
  return <><span className="es-k es-k-reto">Tu turno</span><h3 className="es-t">{t.q}</h3>
    <ol className="es-orden">{t.items.map((x, k) => <li key={x} className={k < puestas.length ? 'ok' : ''}><span className="es-anton">{k + 1}</span>{k < puestas.length ? x : ''}</li>)}</ol>
    <div className="es-ops">{fichas.filter(f => !puestas.includes(f)).map(f => <button key={f.x} className={`es-op ${mal === f.k ? 'mal' : ''}`} onClick={() => toca(f)}>{f.x}</button>)}</div></>;
}
function RetoRegleta({ fb, responder }) {
  const [cm, setCm] = useState(4.6);
  const g = cm >= 5.2 ? 70 : cm >= 5.0 ? 60 : cm >= 4.7 ? 50 : 40;
  const caja = [4.5, 4.7, 5.0, 5.2], esc = 44, base = 260;
  return <><span className="es-k es-k-reto">Tu turno</span><h3 className="es-t">Mueve la altura de la cabeza y di en qué cuadro queda.</h3>
    <div className="es-regleta"><svg viewBox="0 0 380 290" role="img" aria-label={`Cabeza de ${cm.toFixed(1)} cm`}>
      {GRADOS.map((x, k) => <g key={x}><rect x={20 + k * 66} y={base - caja[k] * esc} width="54" height={caja[k] * esc} rx="5" fill={COLOR_GRADO[x]} /><text x={47 + k * 66} y={base + 20} textAnchor="middle" className="es-svg-t">{x}</text></g>)}
      <path d={`M300 ${base} C 286 ${base - cm * esc * 0.4} 292 ${base - cm * esc} 322 ${base - cm * esc} C 352 ${base - cm * esc} 358 ${base - cm * esc * 0.4} 344 ${base} Z`} fill="#C8203F" stroke="#7A0F25" />
      <line x1="10" x2="370" y1={base - cm * esc} y2={base - cm * esc} stroke="#7A0F25" strokeDasharray="6 5" /><line x1="10" x2="370" y1={base} y2={base} stroke="#333" strokeWidth="2" />
    </svg>
      <label className="es-slider">Altura: <b>{cm.toFixed(1)} cm</b><input type="range" min="4.5" max="5.4" step="0.1" value={cm} disabled={!!fb} onChange={ev => setCm(Number(ev.target.value))} /></label></div>
    <div className="es-ops grados">{GRADOS.map(x => <button key={x} disabled={!!fb} style={{ '--g': COLOR_GRADO[x] }} className={`es-op ${fb ? (x === g ? 'correcta' : 'apagada') : ''}`}
      onClick={() => responder(x === g, `${cm.toFixed(1)} cm llega al cuadro del ${g}${g < 70 ? ' y no alcanza el siguiente' : ''}.`)}>{x}</button>)}</div></>;
}
function RetoGrado({ r, fb, responder }) {
  const c = clasificar(r);
  const N = { cabeza: 'la cabeza', longitud: 'la longitud', calibre: 'el calibre' };
  return <><span className="es-k es-k-reto">Clasifica la rosa</span><h3 className="es-t">¿Qué grado es? El parámetro menor manda.</h3>
    <DibujoRosa r={r} />
    <div className="ac-medidas"><span>Cabeza <b>{r.cabeza.toFixed(1)} cm</b></span><span>Longitud <b>{r.longitud} cm</b></span><span>Calibre <b>{r.calibre}</b></span></div>
    <div className="es-ops grados">{[0, ...GRADOS].map(x => <button key={x} disabled={!!fb} style={x ? { '--g': COLOR_GRADO[x] } : undefined} className={`es-op ${fb ? (x === c.final ? 'correcta' : 'apagada') : ''}`}
      onClick={() => responder(x === c.final, `Cabeza ${c.cabeza || 'Nal.'} · longitud ${c.longitud || 'Nal.'} · calibre ${c.calibre || 'Nal.'}. Manda ${c.manda.map(k => N[k]).join(' y ')}: ${c.final ? `grado ${c.final}` : 'flor nacional'}.`)}>{x || 'Nacional'}</button>)}</div></>;
}

/* ---------------- fin de lección: puntos, estrellas, sello del dojo y bitácora ---------------- */
function Final({ l, u, fin, ap, lista, ctx, onCerrar }) {
  const [bit, setBit] = useState('');
  const est = estrellas(fin.pct);
  useEffect(() => {
    if (!ap.key.startsWith('f') || l.id === 'errores') return;
    const a = lista.find(x => `f${x.f.id}` === ap.key);
    if (!a || !puedeBitacora(ctx?.sesion) || ctx?.sinBitacora) { setBit(a ? 'no-puede' : ''); return; }
    const dia = a.dias.find(d => d.fecha === fechaLocal());
    if (!dia) { setBit('sin-dia'); return; }
    const b = dia.bitacora || {};
    const previa = (b.nota || '').match(ETIQ_NOTA)?.[1]?.split(',').map(x => x.trim()).filter(Boolean) || [];
    const lista2 = [...new Set([...previa, l.t])];
    const resto = (b.nota || '').replace(/\s*·?\s*(?:Escuela|Dojos): [^·]*/, '').trim();
    const nota = [resto, `Dojos: ${lista2.join(', ')}`].filter(Boolean).join(' · ').slice(0, 500);
    setBit('guardando');
    guardarDia({ ...b, formacion_id: a.f.id, fecha: dia.fecha, asistio: true, labor: b.labor || null, flor: b.flor || null,
      temas: [...new Set([...(Array.isArray(b.temas) ? b.temas : []), u.tema])], nota })
      .then(() => { setBit('ok'); ctx?.recargar?.(); }).catch(err => setBit(err.message || 'error'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const dj = fin.dojo && UNIDAD[fin.dojo];
  return <div className="es-final">
    {(fin.pct >= 75 || dj) && <Confeti />}
    {dj ? <div className="es-final-sello"><span className="es-k">¡Dojo completo!</span><Sello u={dj} tam={190} /><h3 className="es-anton">{dj.id === 'repaso' ? 'Repaso final' : dj.t}</h3>
      <p className="es-p">Terminaste todas las lecciones de este dojo.</p></div>
      : <><img src={`${E}mascota_ramo.webp`} alt="" aria-hidden="true" className="es-final-masc" /><h3 className="es-anton">¡Lección completa!</h3></>}
    <p className="es-p">{l.t}</p>
    {l.id !== 'errores' && <div className="es-final-est">{[1, 2, 3].map(k => <i key={k} className={`fa-solid fa-star ${k <= est ? 'on' : ''}`} style={{ animationDelay: `${k * 0.18}s` }}></i>)}</div>}
    <div className="es-final-tiles">
      <div><span>Puntos</span><b>+{fin.xp}</b></div><div><span>Aciertos</span><b>{fin.pct} %</b></div><div><span>Tiempo</span><b>{Math.floor(fin.seg / 60)}:{String(fin.seg % 60).padStart(2, '0')}</b></div>
    </div>
    {bit === 'ok' && <p className="es-bit ok"><i className="fa-solid fa-circle-check"></i> Anotado en la bitácora de hoy de {ap.nombre}.</p>}
    {bit === 'guardando' && <p className="es-bit">Anotando en la bitácora…</p>}
    {bit === 'sin-dia' && <p className="es-bit">Hoy no es un día de su formación: el avance queda solo en este equipo.</p>}
    {bit === 'no-puede' && <p className="es-bit">El avance queda en este equipo (tu usuario no puede anotar la bitácora{ctx?.sinBitacora ? ', o falta el SQL de la bitácora' : ''}).</p>}
    {bit && !['ok', 'guardando', 'sin-dia', 'no-puede'].includes(bit) && <p className="es-bit">{bit}</p>}
    <button className="es-boton" onClick={onCerrar} autoFocus>Continuar</button>
  </div>;
}
