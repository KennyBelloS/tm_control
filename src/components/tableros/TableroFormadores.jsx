import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTemporada } from '../../lib/temporada';
import { cargarTableroFormadores, resumenFormadores, totalesTablero, DIAS_VENTANA } from '../../lib/tableroFormadores';
import { SEMAFORO, PROCESOS, fLarga, fDesv, pctCal } from '../../lib/formacion';
import { exportarElemento } from '../../lib/exportarElemento';
import { avisar } from '../../lib/avisos';
import '../../styles/tableroFormadores.css';

/**
 * v1.70.0 · TABLERO DE FORMADORES (Tableros → «Formadores»): cómo le va a cada formador con sus personas.
 * Datos reales de Formación (mismas reglas). Descarga: Excel (4 hojas), imagen PNG y PDF. Solo transform/opacity en animaciones.
 */
const SEM_ORDEN = ['destacado', 'en_camino', 'atencion', 'riesgo', 'sin_datos'];
const pc = v => (v == null ? '—' : `${Math.round(v * 100)} %`);
const iniciales = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();

/** Número que cuenta hasta su valor (≤30 cuadros/s; se detiene solo). */
function Cuenta({ v, sufijo = '' }) {
  const [x, setX] = useState(0);
  useEffect(() => {
    if (v == null) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setX(v); return undefined; }
    let raf, ult = 0; const t0 = performance.now();
    const paso = t => { if (t - ult >= 33) { ult = t; const k = Math.min(1, (t - t0) / 800); setX(Math.round(v * (1 - (1 - k) ** 3))); if (k >= 1) return; } raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso); return () => cancelAnimationFrame(raf);
  }, [v]);
  return <>{v == null ? '—' : `${x.toLocaleString('es-CO')}${sufijo}`}</>;
}

function Anillo({ v, tam = 76, grosor = 8, etiqueta }) {
  const r = (tam - grosor) / 2, c = 2 * Math.PI * r, p = v == null ? 0 : Math.max(0, Math.min(1, v));
  return <svg className="tf-anillo" width={tam} height={tam} viewBox={`0 0 ${tam} ${tam}`} role="img" aria-label={`${etiqueta}: ${pc(v)}`}>
    <circle cx={tam / 2} cy={tam / 2} r={r} className="tf-anillo-fondo" strokeWidth={grosor} />
    <circle cx={tam / 2} cy={tam / 2} r={r} className="tf-anillo-valor" strokeWidth={grosor} strokeDasharray={`${c * p} ${c}`} transform={`rotate(-90 ${tam / 2} ${tam / 2})`} />
    <text x="50%" y="50%" dy=".35em" textAnchor="middle" className="tf-anillo-txt">{v == null ? '—' : `${Math.round(p * 100)}%`}</text>
  </svg>;
}

function BarraSemaforo({ sem, total }) {
  if (!total) return <div className="tf-sembar vacia"><span>Sin personas en formación</span></div>;
  return <div className="tf-sembar" role="img" aria-label={SEM_ORDEN.map(k => `${SEMAFORO[k].t}: ${sem[k] || 0}`).join(', ')}>
    {SEM_ORDEN.filter(k => sem[k]).map((k, i) => <i key={k} className={`tf-s-${k}`} style={{ flexGrow: sem[k], '--i': i }} title={`${SEMAFORO[k].t}: ${sem[k]}`}><b>{sem[k]}</b></i>)}
  </div>;
}

/** Curva del grupo: % de lo esperado promedio en cada día de curva (100 % = lo esperado). */
function CurvaGrupo({ curva }) {
  const pts = curva.filter(d => d.pct != null);
  if (pts.length < 2) return <div className="tf-curva vacia"><span>La curva aparece con 2 días con datos</span></div>;
  const W = 260, H = 92, M = { l: 26, r: 8, t: 8, b: 16 };
  const N = curva.length, yMax = Math.max(130, ...pts.map(d => d.pct)) + 5, yMin = Math.min(40, ...pts.map(d => d.pct)) - 5;
  const x = n => M.l + ((n - 1) / Math.max(1, N - 1)) * (W - M.l - M.r), y = v => M.t + (1 - (v - yMin) / (yMax - yMin)) * (H - M.t - M.b);
  const linea = pts.map((d, i) => `${i ? 'L' : 'M'}${x(d.n).toFixed(1)},${y(d.pct).toFixed(1)}`).join('');
  const area = `${linea}L${x(pts.at(-1).n).toFixed(1)},${y(yMin).toFixed(1)}L${x(pts[0].n).toFixed(1)},${y(yMin).toFixed(1)}Z`;
  return <svg className="tf-curva" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Curva del grupo: ${pts.map(d => `día ${d.n} ${d.pct} %`).join(', ')}`}>
    <rect x={M.l} width={W - M.l - M.r} y={y(110)} height={y(90) - y(110)} className="tf-curva-banda" />
    <line x1={M.l} x2={W - M.r} y1={y(100)} y2={y(100)} className="tf-curva-meta" />
    <text x={M.l - 4} y={y(100) + 3} textAnchor="end" className="tf-curva-eje">100%</text>
    <path d={area} className="tf-curva-area" /><path d={linea} className="tf-curva-linea" pathLength="1" />
    {pts.map(d => <circle key={d.n} cx={x(d.n)} cy={y(d.pct)} r="2.8" className={`tf-curva-pt ${d.pct >= 100 ? 'ok' : d.pct >= 90 ? 'ojo' : 'bajo'}`}><title>{`Día ${d.n}: ${d.pct} % de lo esperado (${d.cuantos} ${d.cuantos === 1 ? 'persona' : 'personas'})`}</title></circle>)}
    {[1, N].map(n => <text key={n} x={x(n)} y={H - 3} textAnchor="middle" className="tf-curva-eje">D{n}</text>)}
  </svg>;
}

function Metrica({ t, v, sub, tono }) {
  return <div className={`tf-met ${tono || ''}`}><small>{t}</small><b>{v}</b>{sub && <em>{sub}</em>}</div>;
}

function TarjetaFormador({ f, i, total }) {
  const [verTodas, setVerTodas] = useState(false);
  const personas = [...f.personas].sort((a, b) => SEMAFORO[a.semaforo].orden - SEMAFORO[b.semaforo].orden || a.nombre.localeCompare(b.nombre));
  const lista = verTodas ? personas : personas.slice(0, 6);
  return <article className="tf-card" style={{ '--i': i }}>
    <header className="tf-card-cab">
      <span className="tf-avatar">{iniciales(f.formadora)}{i < 3 && total > 1 && f.enMeta != null && <em className={`tf-puesto p${i + 1}`}>{i + 1}</em>}</span>
      <div><h3>{f.formadora}</h3><p>{f.activos} en formación{f.nacional ? ` · ${f.nacional} en flor nacional` : ''}{f.cerradas ? ` · ${f.cerradas} cerradas` : ''}</p></div>
      <Anillo v={f.enMeta} etiqueta="En meta" /><span className="tf-anillo-et">en meta</span>
    </header>
    <BarraSemaforo sem={f.sem} total={f.activos} />
    <div className="tf-mets">
      <Metrica t="% de lo esperado" v={f.promPct == null ? '—' : `${f.promPct} %`} tono={f.promPct == null ? '' : f.promPct >= 100 ? 'ok' : f.promPct >= 90 ? 'ojo' : 'bajo'} sub={f.promDesv != null ? `${fDesv(f.promDesv)} t/h` : null} />
      <Metrica t="Llegan al estándar" v={f.diasEstandar == null ? '—' : `día ${f.diasEstandar.toFixed(1).replace('.', ',').replace(',0', '')}`} sub={f.alcanzaron ? `${f.alcanzaron} ${f.alcanzaron === 1 ? 'persona' : 'personas'}` : 'nadie todavía'} />
      <Metrica t="Calidad" v={f.calidad == null ? '—' : pctCal(f.calidad)} sub={f.afProm != null ? `AF ${f.afProm} %` : null} />
      <Metrica t="Bitácora al día" v={pc(f.bitacora)} tono={f.bitacora == null ? '' : f.bitacora >= 0.9 ? 'ok' : f.bitacora >= 0.6 ? 'ojo' : 'bajo'} sub={f.temas != null ? `temas ${pc(f.temas)}` : null} />
      <Metrica t="Aprobación" v={pc(f.aprobacion)} sub={f.aprobadas + f.noContinua ? `${f.aprobadas} de ${f.aprobadas + f.noContinua}` : 'sin cerradas'} />
      {f.devTotal != null && <Metrica t="Devoluciones" v={f.devTotal.toLocaleString('es-CO')} sub="en sus formaciones" />}
    </div>
    <div className="tf-card-curva"><h4>Curva del grupo <small>% de lo esperado por día</small></h4><CurvaGrupo curva={f.curva} /></div>
    {personas.length > 0 && <ul className="tf-personas">{lista.map(p => <li key={p.id} className={`tf-p tf-p-${p.semaforo}`}>
      <Link to={`/formacion?abrir=${p.id}`} title={`${p.nombre} · ${SEMAFORO[p.semaforo].t}${p.accion ? ` · ${p.accion}` : ''}`}>
        <i className="tf-p-punto" /><span className="tf-p-nom">{p.nombre}<small>{PROCESOS[p.proceso] || p.proceso} · {p.estado === 'formacion' ? `día ${p.dia} de ${p.n}` : 'cerrada'}{p.diasPareja ? ` · ${p.diasPareja} en pareja` : ''}</small></span>
        <span className="tf-p-barra" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1.3, (p.ultimoPct ?? p.promPct ?? 0) / 100) / 1.3})` }} /><em /></span>
        <b className="tf-p-pct">{p.ultimoPct != null ? `${p.ultimoPct} %` : p.ultimo != null ? `${p.ultimo} t/h` : '—'}</b>
      </Link></li>)}
      {personas.length > 6 && <li><button type="button" className="tf-mas" onClick={() => setVerTodas(v => !v)}>{verTodas ? 'Ver menos' : `Ver las ${personas.length}`}</button></li>}
    </ul>}
    {f.riesgo.length > 0 && <p className="tf-alerta"><i className="fa-solid fa-triangle-exclamation"></i> Necesitan apoyo: {f.riesgo.map(p => p.nombre.split(' ').slice(0, 2).join(' ')).join(', ')}</p>}
  </article>;
}

/** Comparación: % de lo esperado de cada formador (barra) con la línea del 100 % y su % en meta. */
function Comparacion({ filas }) {
  const con = filas.filter(f => f.promPct != null);
  if (con.length < 2) return null;
  const max = Math.max(120, ...con.map(f => f.promPct));
  return <section className="tf-comp">
    <h3>Comparación entre formadores <small>% de lo esperado (promedio de sus personas) · la raya dorada es el 100 %</small></h3>
    <ol>{con.map((f, i) => <li key={f.formadora} style={{ '--i': i }}>
      <span className="tf-comp-nom">{f.formadora}</span>
      <span className="tf-comp-barra"><i className={f.promPct >= 100 ? 'ok' : f.promPct >= 90 ? 'ojo' : 'bajo'} style={{ transform: `scaleX(${f.promPct / max})` }} /><em style={{ left: `${100 / max * 100}%` }} /></span>
      <b>{f.promPct} %</b><small>{pc(f.enMeta)} en meta</small>
    </li>)}</ol>
  </section>;
}

export default function TableroFormadores() {
  const { temporada } = useTemporada();
  const [datos, setDatos] = useState(null);
  const [avance, setAvance] = useState('');
  const [error, setError] = useState('');
  const [ver, setVer] = useState('curso');
  const [proceso, setProceso] = useState('');
  const [bajando, setBajando] = useState('');
  const raiz = useRef(null);

  const cargar = useCallback(async () => {
    if (!temporada) return;
    setError(''); setDatos(null);
    try { setDatos(await cargarTableroFormadores(temporada, setAvance)); } catch (e) { setError(e.message || 'No se pudo leer la formación.'); } finally { setAvance(''); }
  }, [temporada]);
  useEffect(() => { cargar(); }, [cargar]);

  const filas = useMemo(() => (datos ? resumenFormadores(datos.todos, datos.nacional, datos.calidad, { ver, proceso }) : []), [datos, ver, proceso]);
  const tot = useMemo(() => totalesTablero(filas), [filas]);

  const bajar = async formato => {
    setBajando(formato);
    try {
      if (formato === 'excel') { const { descargarExcelFormadores } = await import('../../lib/tableroFormadoresExcel'); await descargarExcelFormadores({ filas, totales: tot, ver, proceso, temporada, hoy: datos.hoy }); }
      else { const nodo = raiz.current; nodo.dataset.quieto = '1'; try { await exportarElemento(nodo, `Tablero de formadores ${datos.hoy}`, formato, '#F5F4EF', { anchoMinimo: 1200 }); } finally { delete nodo.dataset.quieto; } }
      avisar('Descarga lista.', 'ok');
    } catch (e) { avisar(e.message || 'No se pudo descargar.', 'error'); } finally { setBajando(''); }
  };

  if (!temporada) return <div className="tf-vacio"><i className="fa-solid fa-calendar-xmark"></i><h3>No hay una temporada activa</h3><p>La formación con rendimiento y curva vive dentro de la temporada (se activa en Configuración). Cuando haya una temporada activa, aquí sale cómo le va a cada formador con sus personas.</p></div>;
  if (error) return <div className="tf-vacio"><i className="fa-solid fa-circle-exclamation"></i><h3>No se pudo leer la formación</h3><p>{error}</p><button className="btn-secondary" onClick={cargar}><i className="fa-solid fa-rotate-right"></i> Reintentar</button></div>;
  if (!datos) return <div className="tf-cargando" aria-live="polite"><span className="tf-cargando-ic"><i className="fa-solid fa-chalkboard-user"></i></span><p>{avance || 'Leyendo la formación…'}</p><i className="tf-cargando-barra"><i /></i></div>;
  if (datos.sinTabla) return <div className="tf-vacio"><i className="fa-solid fa-database"></i><h3>Falta la tabla de Formación</h3><p>La base de Bonificaciones todavía no tiene la tabla de formación. Cuando se corra su SQL, aquí aparecen los formadores.</p></div>;

  return (
    <div className="tf" ref={raiz}>
      <header className="tf-hero">
        <div className="tf-hero-txt">
          <span className="tf-kicker"><i className="fa-solid fa-chalkboard-user"></i> Tablero de formadores · {temporada.nombre}</span>
          <h2>¿Cómo le va a cada formador con su gente?</h2>
          <p>Rendimiento contra la curva, semáforo, calidad, bitácora y resultados de cada formador, con sus personas. Corte del {fLarga(datos.hoy)}.</p>
        </div>
        <div className="tf-acciones" data-html2canvas-ignore="true">
          <div className="tf-seg" role="tablist" aria-label="Qué formaciones">
            <button role="tab" aria-selected={ver === 'curso'} className={ver === 'curso' ? 'on' : ''} onClick={() => setVer('curso')}>En formación ahora</button>
            <button role="tab" aria-selected={ver === 'todas'} className={ver === 'todas' ? 'on' : ''} onClick={() => setVer('todas')}>Con cerradas ({DIAS_VENTANA} días)</button>
          </div>
          <label className="tf-sel"><span>Labor</span><select value={proceso} onChange={e => setProceso(e.target.value)}><option value="">Las dos</option>{Object.entries(PROCESOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <div className="tf-bajar">
            <button className="btn-primary" disabled={!!bajando || !filas.length} onClick={() => bajar('excel')}><i className={`fa-solid ${bajando === 'excel' ? 'fa-spinner fa-spin' : 'fa-file-excel'}`}></i> Excel</button>
            <button className="btn-secondary" disabled={!!bajando || !filas.length} onClick={() => bajar('png')}><i className={`fa-solid ${bajando === 'png' ? 'fa-spinner fa-spin' : 'fa-image'}`}></i> Imagen</button>
            <button className="btn-secondary" disabled={!!bajando || !filas.length} onClick={() => bajar('pdf')}><i className={`fa-solid ${bajando === 'pdf' ? 'fa-spinner fa-spin' : 'fa-file-pdf'}`}></i> PDF</button>
            <button className="btn-secondary tf-recargar" onClick={cargar} title="Volver a leer" aria-label="Volver a leer"><i className="fa-solid fa-rotate-right"></i></button>
          </div>
        </div>
      </header>

      {!filas.length ? <div className="tf-vacio"><i className="fa-solid fa-users"></i><h3>Nadie en formación con este filtro</h3><p>Cuando se ponga a alguien en formación (Formación → Personas en formación) con su formador, aparece aquí.</p></div> : <>
        <section className="tf-kpis">
          <div className="tf-kpi grande"><Anillo v={tot.enMeta} tam={104} grosor={11} etiqueta="Personas en meta" /><div><small>Personas en meta</small><b><Cuenta v={(tot.sem.destacado || 0) + (tot.sem.en_camino || 0)} /> <span>de {tot.activos - (tot.sem.sin_datos || 0)}</span></b><em>Destacado o en camino</em></div></div>
          <div className="tf-kpi"><small>En formación</small><b><Cuenta v={tot.activos} /></b><em>{tot.nacional ? `+ ${tot.nacional} en flor nacional` : 'personas'}</em></div>
          <div className="tf-kpi"><small>Formadores</small><b><Cuenta v={tot.formadores} /></b><em>con personas</em></div>
          <div className="tf-kpi"><small>% de lo esperado</small><b>{tot.promPct == null ? '—' : <Cuenta v={tot.promPct} sufijo=" %" />}</b><em>promedio de todos</em></div>
          <div className="tf-kpi"><small>Aprobación</small><b>{tot.aprobacion == null ? '—' : <Cuenta v={Math.round(tot.aprobacion * 100)} sufijo=" %" />}</b><em>{tot.aprobadas + tot.noContinua ? `${tot.aprobadas} aprobadas de ${tot.aprobadas + tot.noContinua}` : 'sin cerradas todavía'}</em></div>
          <div className="tf-kpi semaforo"><small>Semáforo de todos</small><BarraSemaforo sem={tot.sem} total={tot.activos} />
            <ul>{SEM_ORDEN.map(k => <li key={k}><i className={`tf-s-${k}`} />{SEMAFORO[k].t} <b>{tot.sem[k] || 0}</b></li>)}</ul></div>
        </section>
        <Comparacion filas={filas} />
        <section className="tf-grid">{filas.map((f, i) => <TarjetaFormador key={f.formadora} f={f} i={i} total={filas.length} />)}</section>
        <details className="tf-reglas"><summary><i className="fa-solid fa-circle-info"></i> Cómo se calcula cada número</summary>
          <ul>
            <li><b>En meta:</b> personas en formación con semáforo «Destacado» o «En camino», de las que ya tienen datos. El orden de los formadores sale de aquí (y luego del % de lo esperado).</li>
            <li><b>% de lo esperado:</b> rendimiento del día ÷ lo esperado ese día según la Curva de aprendizaje; se promedia por persona y luego por formador. La desviación es la diferencia en t/h.</li>
            <li><b>Semáforo:</b> las mismas reglas de Formación (último día con mínimo, dos días seguidos bajo 90 %, días sin registro, proyección y ayuda frecuente).</li>
            <li><b>Clasificación en pareja:</b> el día con bonchador cuenta el rendimiento, las devoluciones y la calidad del bonchador.</li>
            <li><b>Llegan al estándar:</b> día de curva promedio en que alcanzaron el estándar de salida.</li>
            <li><b>Bitácora al día:</b> días pasados con bitácora anotada ÷ días pasados. <b>Temas:</b> temas del plan de trabajo marcados como vistos.</li>
            <li><b>Aprobación:</b> aprobadas ÷ (aprobadas + no continúa) de las cerradas en los últimos {DIAS_VENTANA} días. Las canceladas no cuentan. La flor nacional no entra en los promedios.</li>
            <li>Toque una persona para abrir su seguimiento en Formación.</li>
          </ul></details>
      </>}
    </div>
  );
}
