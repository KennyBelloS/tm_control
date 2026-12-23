import { useEffect, useMemo, useRef, useState } from 'react';
import { leerCurva, normalizarCurva, metaDeProceso, PROCESOS_CURVA } from '../lib/curvaParametros';
import { getConfig } from '../lib/db';
import { exportarElemento, capturarElemento } from '../lib/exportarElemento';
import { avisar } from '../lib/avisos';
import logo from '../assets/logo-tm.svg';
import '../styles/fichaCurva.css';

/**
 * v1.70.2 · FICHA «RENDIMIENTOS ESPERADOS · CURVA DE APRENDIZAJE DE N DÍAS» (clasificación y boncheo), para imprimir o compartir.
 * Lee la curva GUARDADA (Configuración → Curva de aprendizaje). Se descarga en imagen, PDF, Word y Excel.
 * Va en Configuración (debajo de las tablas) y en Formación → Curva de aprendizaje.
 */
const COLOR = { clasificacion: '#166534', boncheo: '#C9932B' };
const ORDEN = ['clasificacion', 'boncheo'];
const fHoy = () => new Date().toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' });

export function datosFicha(curva, metaGeneral, labor = 'ambas') {
  const procesos = ORDEN.filter(k => labor === 'ambas' || k === labor).map(k => {
    const [, titulo, quien] = PROCESOS_CURVA.find(p => p[0] === k);
    const p = curva[k], meta = metaDeProceso(curva, k, metaGeneral);
    const filas = (p.filas || []).filter(f => f.tallos !== '' && f.tallos != null).map(f => ({ dia: Number(f.dia), tallos: Number(f.tallos) || 0, pct: f.pct ?? (meta ? Math.round(Number(f.tallos) / meta * 100) : null), calidad: f.calidad === '' ? null : f.calidad }));
    return { k, titulo, quien, meta, filas, dias: filas.length ? Math.max(...filas.map(f => f.dia)) : Number(p.dias) || 9, pctFinal: Number(p.pctFinal) || 80, auto: !!p.auto, color: COLOR[k] };
  });
  const dias = [...new Set(procesos.map(p => p.dias))].sort((a, b) => a - b);
  return { procesos, dias, titulo: 'Rendimientos esperados', subtitulo: `Curva de aprendizaje de ${dias.join(' y ')} días · ${procesos.map(p => p.titulo).join(' y ')}`, fecha: fHoy() };
}

function Grafica({ d }) {
  const W = 1000, H = 320, m = { l: 52, r: 96, t: 22, b: 40 };
  const N = Math.max(2, ...d.procesos.map(p => p.dias));
  const maxV = Math.max(100, ...d.procesos.map(p => p.meta || 0), ...d.procesos.flatMap(p => p.filas.map(f => f.tallos))) * 1.08;
  const x = n => m.l + ((n - 1) / (N - 1)) * (W - m.l - m.r), y = v => H - m.b - (v / maxV) * (H - m.t - m.b);
  const paso = maxV > 800 ? 200 : maxV > 400 ? 100 : 50;
  const marcas = []; for (let v = 0; v <= maxV; v += paso) marcas.push(v);
  return <svg className="fc-graf" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Tallos por hora esperados por día: ${d.procesos.map(p => `${p.titulo} ${p.filas.map(f => `día ${f.dia} ${f.tallos}`).join(', ')}`).join('; ')}`}>
    {marcas.map(v => <g key={v}><line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} className="fc-rej" /><text x={m.l - 8} y={y(v) + 4} textAnchor="end" className="fc-eje">{v}</text></g>)}
    {Array.from({ length: N }, (_, i) => i + 1).map(n => <text key={n} x={x(n)} y={H - m.b + 20} textAnchor="middle" className="fc-eje">Día {n}</text>)}
    <text x={m.l - 8} y={m.t - 4} textAnchor="end" className="fc-eje fc-eje-t">t/h</text>
    {d.procesos.map(p => p.meta ? <g key={`m${p.k}`}><line x1={m.l} x2={W - m.r} y1={y(p.meta)} y2={y(p.meta)} stroke={p.color} strokeWidth="1.4" strokeDasharray="6 5" opacity=".7" />
      <text x={W - m.r + 8} y={y(p.meta) + 4} className="fc-meta" fill={p.color}>Meta {p.meta}</text></g> : null)}
    {d.procesos.map(p => {
      const pts = p.filas.map(f => [x(f.dia), y(f.tallos)]);
      if (!pts.length) return null;
      const linea = pts.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)},${b.toFixed(1)}`).join('');
      const area = `${linea}L${pts.at(-1)[0].toFixed(1)},${y(0).toFixed(1)}L${pts[0][0].toFixed(1)},${y(0).toFixed(1)}Z`;
            return <g key={p.k}>
        <path d={area} fill={p.color} fillOpacity={p.k === 'clasificacion' ? 0.06 : 0.09} />
        <path d={linea} fill="none" stroke={p.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {p.filas.map(f => <g key={f.dia}><circle cx={x(f.dia)} cy={y(f.tallos)} r="5" fill="#fff" stroke={p.color} strokeWidth="2.5" />
          {p.k === 'clasificacion' || y(f.tallos) + 22 < H - m.b - 6
            ? <text x={x(f.dia)} y={p.k === 'clasificacion' ? y(f.tallos) - 12 : y(f.tallos) + 22} textAnchor="middle" className="fc-val" fill={p.color}>{f.tallos}</text>
            : <text x={x(f.dia) + 10} y={y(f.tallos) + 16} textAnchor="start" className="fc-val" fill={p.color}>{f.tallos}</text>}</g>)}
      </g>;
    })}
  </svg>;
}

function Tarjeta({ p }) {
  const max = Math.max(p.meta || 0, ...p.filas.map(f => f.tallos)) || 1;
  return <section className="fc-proc" style={{ '--c': p.color }}>
    <header><span className="fc-proc-ic">{p.k === 'clasificacion' ? 'C' : 'B'}</span>
      <div><h3>{p.titulo}</h3><p>{p.quien[0].toUpperCase() + p.quien.slice(1)} · meta <b>{p.meta || '—'} tallos/h</b> · {p.dias} días · {p.auto ? `el día ${p.dias} llega al ${p.pctFinal} % de la meta` : 'ajustada a mano'}</p></div></header>
    <table className="fc-tabla">
      <thead><tr><th>Día</th><th>% mín.<br />calidad</th><th>% mín.<br />rendimiento</th><th className="fc-izq">Rendimiento mín. esperado</th></tr></thead>
      <tbody>{p.filas.map((f, i) => <tr key={f.dia} className={i === p.filas.length - 1 ? 'fin' : ''}>
        <td><span className="fc-dia">{f.dia}</span></td>
        <td>{f.calidad != null ? <span className="fc-cal">{f.calidad} %</span> : '—'}</td>
        <td className="fc-pctc">{f.pct != null ? <span className="fc-celda centro"><span className="fc-mini"><i style={{ width: `${Math.min(100, Math.max(2, f.pct))}%` }} /></span><b>{f.pct} %</b></span> : '—'}</td>
        <td className="fc-izq"><span className="fc-celda"><span className="fc-barra"><i style={{ width: `${Math.max(2, f.tallos / max * 100)}%` }} /></span><b>{f.tallos}</b><small>tallos/h</small></span></td>
      </tr>)}</tbody>
    </table>
  </section>;
}

/** v1.70.3 · franja de cifras clave del estándar (una sola labor). */
function Claves({ p }) {
  const u = p.filas.at(-1), cal = [...new Set(p.filas.map(f => f.calidad).filter(v => v != null))];
  const it = [['Meta del ' + p.quien, `${p.meta || '—'}`, 'tallos por hora'], ['Días de formación', `${p.dias}`, p.auto ? 'curva automática' : 'ajustada a mano'],
    [`Día ${u?.dia ?? p.dias}: salida`, `${u?.tallos ?? '—'}`, `tallos/h = ${u?.pct ?? p.pctFinal} % de la meta`], ['Calidad mínima', cal.length === 1 ? `${cal[0]} %` : cal.length ? `${Math.min(...cal)}–${Math.max(...cal)} %` : '—', 'todos los días']];
  return <div className="fc-claves" style={{ '--c': p.color }}>{it.map(([t, v, s2], i) => <div key={t} className={i === 2 ? 'fuerte' : ''}><small>{t}</small><b>{v}</b><em>{s2}</em></div>)}</div>;
}

/** La ficha (lo que sale en la imagen y el PDF). */
function Ficha({ d, ver }) {
  const tabla = ver !== 'curva', curva = ver !== 'tabla';
  return <article className="fc-ficha">
    <header className="fc-cab">
      <img src={logo} alt="" className="fc-logo" />
      <div><span className="fc-kicker">Torremolinos · Formación</span><h2>{d.titulo} <span className="fc-sello">Estándar</span></h2><p>{d.subtitulo}</p></div>
      <div className="fc-fecha"><small>Vigente al</small><b>{d.fecha}</b></div>
    </header>
    {curva && <figure className="fc-fig"><figcaption><b>Tallos por hora esperados, día a día</b><span>La raya punteada es la meta de cada labor</span>
      <span className="fc-ley">{d.procesos.map(p => <i key={p.k} style={{ '--c': p.color }}>{p.titulo}</i>)}</span></figcaption><Grafica d={d} /></figure>}
    {tabla && d.procesos.length === 1 && <Claves p={d.procesos[0]} />}
    {tabla && <div className={`fc-procs${d.procesos.length === 1 ? ' uno' : ''}`}>{d.procesos.map(p => <Tarjeta key={p.k} p={p} />)}</div>}
    <footer className="fc-pie">Cada día, la persona en formación debe llegar al menos a esos tallos por hora. Fuente: Configuración → Curva de aprendizaje.</footer>
  </article>;
}

/** v1.70.3 · props: `curvaActual` = la curva que está en pantalla (Configuración, aunque no se haya guardado);
 *  `laborFija` + `soloBotones` = la fila «Descargar esta tabla» debajo de cada tabla de Configuración (la ficha se arma fuera de la vista). */
export default function FichaCurvaEsperada({ metaGeneral = null, curvaActual = null, laborFija = null, soloBotones = false }) {
  const [curvaLeida, setCurva] = useState(null);
  const curva = curvaActual ? normalizarCurva(curvaActual) : curvaLeida;
  const [meta, setMeta] = useState(metaGeneral);
  const [bajando, setBajando] = useState('');
  const [ver, setVer] = useState('tabla');            // 'tabla' | 'curva' | 'ambas'
  const [laborSel, setLabor] = useState('ambas');     // 'ambas' | 'clasificacion' | 'boncheo'
  const labor = laborFija || laborSel;
  const ref = useRef(null);
  useEffect(() => {
    let vivo = true;
    if (!curvaActual) leerCurva().then(r => vivo && setCurva(r.curva)).catch(() => vivo && setCurva(normalizarCurva(null)));
    if (metaGeneral == null) getConfig().then(c => vivo && setMeta(c.metaHora)).catch(() => {});
    return () => { vivo = false; };
  }, [metaGeneral, curvaActual]);
  const d = useMemo(() => (curva ? datosFicha(curva, meta, labor) : null), [curva, meta, labor]);
  if (!d) return <p className="fc-cargando">Leyendo la curva…</p>;
  const nombre = `Rendimientos esperados - curva de aprendizaje ${d.dias.join(' y ')} dias - ${labor === 'ambas' ? 'clasificacion y boncheo' : labor}${ver === 'tabla' ? '' : ver === 'curva' ? ' - curva' : ' - tabla y curva'}`;
  const bajar = async f => {
    setBajando(f);
    try {
      if (f === 'png' || f === 'pdf') await exportarElemento(ref.current, nombre, f, '#ffffff', { anchoMinimo: 1100 });
      else {
        const { descargarWordCurva, descargarExcelCurva } = await import('../lib/fichaCurvaArchivos');
        const fig = ref.current.querySelector('.fc-fig');
        const lienzo = fig ? await capturarElemento(fig, '#ffffff', { anchoMinimo: 900, relleno: 8 }) : null;
        if (f === 'word') await descargarWordCurva(d, lienzo, nombre, ver); else await descargarExcelCurva(d, nombre, ver, lienzo);
      }
      avisar('Descarga lista.', 'ok');
    } catch (e) { avisar(e.message || 'No se pudo descargar.', 'error'); } finally { setBajando(''); }
  };
  const B = ({ f, ic, t }) => <button type="button" className={f === 'png' ? 'btn-primary' : 'btn-secondary'} disabled={!!bajando} onClick={() => bajar(f)}><i className={`fa-solid ${bajando === f ? 'fa-spinner fa-spin' : ic}`}></i> {t}</button>;
  if (soloBotones) return <div className="fc-fila" data-html2canvas-ignore="true">
    <span><i className="fa-solid fa-download"></i> Descargar esta tabla:</span><B f="png" ic="fa-image" t="Imagen" /><B f="pdf" ic="fa-file-pdf" t="PDF" /><B f="word" ic="fa-file-lines" t="Word" /><B f="excel" ic="fa-file-excel" t="Excel" />
    <div className="fc-fuera" aria-hidden="true"><div ref={ref} className="fc-captura"><Ficha d={d} ver="tabla" /></div></div>
  </div>;
  return <div className="fc">
    <div className="fc-filtros">
      <div className="fuente-toggle" role="group" aria-label="Qué ver"><span>Ver:</span>{[['tabla', 'Tabla', 'fa-table'], ['curva', 'Curva', 'fa-chart-line'], ['ambas', 'Las dos', 'fa-layer-group']].map(([k, t, ic]) => <button key={k} type="button" aria-pressed={ver === k} className={ver === k ? 'activo' : ''} onClick={() => setVer(k)}><i className={`fa-solid ${ic}`}></i> {t}</button>)}</div>
      <div className="fuente-toggle" role="group" aria-label="Labor"><span>Labor:</span>{[['ambas', 'Las dos'], ['clasificacion', 'Clasificación'], ['boncheo', 'Boncheo']].map(([k, t]) => <button key={k} type="button" aria-pressed={labor === k} className={labor === k ? 'activo' : ''} onClick={() => setLabor(k)}>{t}</button>)}</div>
    </div>
    <div className="fc-bajar"><span>Descargar lo que se ve:</span><B f="png" ic="fa-image" t="Imagen" /><B f="pdf" ic="fa-file-pdf" t="PDF" /><B f="word" ic="fa-file-lines" t="Word" /><B f="excel" ic="fa-file-excel" t="Excel" /></div>
    <div className="fc-marco"><div ref={ref} className="fc-captura"><Ficha d={d} ver={ver} /></div></div>
    <p className="fc-ayuda">La ficha muestra lo guardado. Si cambia las tablas de Configuración, guárdelas y vuelva a abrir la ficha.</p>
  </div>;
}
