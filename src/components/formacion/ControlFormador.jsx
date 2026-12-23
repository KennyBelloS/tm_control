import { useMemo, useRef, useState } from 'react';
import { exportarElemento } from '../../lib/exportarElemento';
import { avisar } from '../../lib/avisos';
import { fCorta, fLarga, fDesv, grupoDe, hoyISO, PROCESOS, ESTADOS, SEMAFORO } from '../../lib/formacion';
import { nombreFestivo } from '../../lib/festivosColombia';

/**
 * v1.67.0 · CONTROL POR FORMADOR — la matriz del cuaderno del formador, por grupo (las personas que entraron el mismo día):
 * filas = personas, columnas = fechas, arriba de cada fecha «Día N de curva», y al lado la curva de aprendizaje del grupo.
 * Cada celda = rendimiento de ese día (t/h). Si es clasificador con pareja, es el del bonchador de ese día (y sus devoluciones).
 * Lo que no tiene dato lo dice: «No registrado», «Sin dato», «No vino», «Festivo», «Nacional».
 * v1.68.0 · El GRUPO es el día que INGRESÓ (grupoDe). Los días entre el ingreso y el comienzo de la formación salen como «Nacional» (no cuentan),
 * y las personas que todavía están en flor nacional también aparecen. Vista «Todas juntas»: todas las personas alineadas por día de curva.
 */
const COLORES = ['#166534', '#2F6DB5', '#E0368F', '#7B4FA3', '#1FB5B5', '#EE8A1D', '#E8553A', '#5d6b61'];   // v1.70.1 · sin dorado: el dorado es la línea de «Esperado»
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const diaSem = iso => DIAS[new Date(`${iso}T12:00:00Z`).getUTCDay()];
const tono = pct => (pct == null ? '' : pct >= 100 ? 'ok' : pct >= 90 ? 'ojo' : 'bajo');
const masComun = arr => { const m = new Map(); for (const x of arr) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0]?.[0]; };

function Celda({ a, fecha, onAbrir }) {
  const d = a.dias.find(x => x.fecha === fecha);
  const ini = a.f.fecha_inicio ? String(a.f.fecha_inicio).slice(0, 10) : null, ing = a.f.fecha_ingreso ? String(a.f.fecha_ingreso).slice(0, 10) : null;
  if (!d && ing && fecha >= ing && (!ini || fecha < ini)) {               // ya ingresó pero todavía no empieza la formación: flor nacional (no cuenta)
    const fest = nombreFestivo(fecha);
    if (fecha > hoyISO()) return <td className="mz-c futuro"><span className="mz-etq">·</span></td>;
    const t = `${fLarga(fecha)}: ${fest ? `festivo (${fest})` : 'ya había ingresado, todavía sin formación: flor nacional (no cuenta)'}`;
    return <td className={`mz-c ${fest ? 'fuera' : 'nacional antes'}`} title={t}><button type="button" onClick={() => onAbrir(a)} aria-label={t}><span className="mz-etq">{fest ? 'Festivo' : 'Nacional'}</span>{!fest && <em>sin formación</em>}</button></td>;
  }
  if (!d) {
    const fest = nombreFestivo(fecha);
    return <td className="mz-c fuera" title={fest ? `Festivo: ${fest}` : 'No es día de su formación'}>{fest ? <span className="mz-etq">Festivo</span> : ''}</td>;
  }
  const parejaHabitual = a.parejaHabitual;
  const pie = [d.dev > 0 ? `dev ${d.dev}` : null, d.pareja && d.pareja.id !== parejaHabitual ? `con ${d.pareja.nombre.split(' ').slice(0, 2).join(' ')}` : null, d.prestado ? `cód. ${d.prestado.codigo || d.prestado.id}` : null].filter(Boolean);
  let cont, cls = 'mz-c', titulo = `Día ${d.n} · ${fLarga(fecha)}`;
  if (d.rend != null) {
    cls += ` ${tono(d.pct)}`;
    cont = <><b>{d.rend.toLocaleString('es-CO')}</b>{d.desv != null && <span className={`mz-desv ${d.desv >= 0 ? 'mas' : 'menos'}`}>{fDesv(d.desv)}</span>}{d.pct != null && <small>{d.pct} %</small>}</>;
    titulo += `: ${d.rend} t/h${d.esperado ? ` · esperado ${d.esperado} · desviación ${fDesv(d.desv)} (${d.pct} %)` : ''}${d.dev != null ? ` · ${d.dev} devoluciones` : ''}${d.pareja ? ` · en pareja con ${d.pareja.nombre}` : ''}${d.prestado ? ` · con el código ${d.prestado.codigo || d.prestado.id} (${d.prestado.nombre})` : ''}${d.manual ? ' · punto manual' : ''}`;
  } else if (d.futuro || d.cerrado) { cls += ' futuro'; cont = <span className="mz-etq">{d.cerrado && !d.futuro ? '—' : '·'}</span>; titulo += d.cerrado && !d.futuro ? ': ya había cerrado' : ': todavía no llega'; }
  else if (d.falta) { cls += ' falta'; cont = <span className="mz-etq">No vino</span>; titulo += ': no vino (bitácora)'; }
  else if (d.festivo && !d.bitacora) { cls += ' fuera'; cont = <span className="mz-etq">Festivo</span>; titulo += `: festivo (${d.festivo})`; }
  else if (d.flor === 'nacional') { cls += ' nacional'; cont = <span className="mz-etq">Nacional</span>; titulo += ': trabajó con flor nacional (no cuenta en la curva)'; }
  else if (d.codigoSinDatos) { cls += ' sin'; cont = <span className="mz-etq">Sin dato</span>; titulo += `: el código ${d.codigoSinDatos.codigo || d.codigoSinDatos.id} no tiene producción ese día`; }
  else if (d.pareja) { cls += ' sin'; cont = <span className="mz-etq">Sin dato</span>; titulo += `: en pareja con ${d.pareja.nombre}, pero el bonchador no tiene producción ese día`; }
  else if (d.sinRegistro) { cls += ' sin noreg'; cont = <span className="mz-etq">No registrado</span>; titulo += a.f.proceso === 'clasificacion' ? ': no registrado (sin producción, sin pareja y sin bitácora ese día)' : ': no registrado (sin producción ni bitácora ese día)'; }
  else { cls += ' sin'; cont = <span className="mz-etq">Sin dato</span>; titulo += a.f.proceso === 'clasificacion' ? ': vino, pero sin producción ni pareja asignada ese día' : ': vino, pero sin producción registrada'; }
  return <td className={cls} title={titulo}><button type="button" onClick={() => onAbrir(a)} aria-label={titulo}>{cont}{pie.length > 0 && <em>{pie.join(' · ')}</em>}</button></td>;
}

/** v1.70.1 · la curva puede ir al lado (340 px) o GRANDE debajo de la matriz, a todo lo ancho (y así sale en la imagen/PDF). */
function Curva({ grupo, columnasN, grande = false }) {
  const W = grande ? 960 : 340, H = grande ? 330 : 240, m = grande ? { l: 46, r: 18, t: 16, b: 34 } : { l: 40, r: 12, t: 14, b: 30 };
  const N = Math.max(columnasN, 2);
  const esp = grupo.esperado;                                            // [{ n, v }]
  const series = grupo.conCurva.map((a, i) => ({ a, color: i < COLORES.length ? COLORES[i] : '#9aa59c', pts: a.dias.filter(d => d.rend != null).map(d => ({ n: d.n, v: d.rend, pct: d.pct, fecha: d.fecha })) }));
  const maxV = Math.max(50, ...esp.map(e => e.v || 0), ...series.flatMap(s => s.pts.map(p => p.v))) * 1.1;
  const x = n => m.l + (n - 1) / (N - 1) * (W - m.l - m.r), y = v => H - m.b - v / maxV * (H - m.t - m.b);
  const paso = maxV > 600 ? 200 : maxV > 300 ? 100 : 50;
  const marcas = []; for (let v = 0; v <= maxV; v += paso) marcas.push(v);
  const linea = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.n).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const [foco, setFoco] = useState(null);
  return (
    <figure className={`mz-curva${grande ? ' grande' : ''}`} aria-label={grupo.inicio ? `Curva de aprendizaje del grupo del ${fLarga(grupo.inicio)}` : "Curva de aprendizaje de todas"}>
      <figcaption><b>Curva de aprendizaje</b><span>t/h por día de curva · la línea punteada es lo esperado</span></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img">
        {marcas.map(v => <g key={v}><line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} className="mz-rej" /><text x={m.l - 6} y={y(v) + 4} className="mz-eje" textAnchor="end">{v}</text></g>)}
        {Array.from({ length: N }, (_, i) => i + 1).map(n => <text key={n} x={x(n)} y={H - m.b + 16} className="mz-eje" textAnchor="middle">{n}</text>)}
        <text x={W - m.r} y={H - 2} className="mz-eje" textAnchor="end">día de curva</text>
        {esp.filter(e => e.v).length > 1 && <path d={linea(esp.filter(e => e.v).map(e => ({ n: e.n, v: e.v })))} className="mz-esperado" />}
        {series.map(s => s.pts.length > 0 && <g key={s.a.f.id} className={foco && foco !== s.a.f.id ? 'mz-atenua' : ''}>
          {s.pts.length > 1 && <path d={linea(s.pts)} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />}
          {s.pts.map(p => <circle key={p.n} cx={x(p.n)} cy={y(p.v)} r="4.2" fill={s.color} stroke="#fff" strokeWidth="2"><title>{`${s.a.persona.nombre} · día ${p.n} (${fCorta(p.fecha)}): ${p.v} t/h${p.pct != null ? ` = ${p.pct} % de lo esperado` : ''}`}</title></circle>)}
        </g>)}
      </svg>
      <ul className="mz-leyenda">
        <li className="esp"><i /> Esperado</li>
        {series.map(s => <li key={s.a.f.id} onMouseEnter={() => setFoco(s.a.f.id)} onMouseLeave={() => setFoco(null)}><i style={{ background: s.color }} /> {s.a.persona.nombre.split(' ').slice(0, 2).join(' ')}{!s.pts.length && <small> (sin datos)</small>}</li>)}
      </ul>
    </figure>
  );
}

/** Todas las personas en una tabla, alineadas por día de curva (Día 1 de cada una). */
function Juntas({ lista, nacional, abrir, grande }) {
  const N = Math.max(0, ...lista.map(a => a.n));
  const filas = [...lista].sort((p, q) => String(p.f.fecha_inicio).localeCompare(String(q.f.fecha_inicio)) || p.persona.nombre.localeCompare(q.persona.nombre));
  const parejaH = a => masComun(a.dias.filter(d => d.pareja).map(d => d.pareja.id));
  const grupo = { inicio: '', conCurva: filas, esperado: Array.from({ length: N }, (_, i) => ({ n: i + 1, v: filas[0]?.dias.find(d => d.n === i + 1)?.esperado ?? null })) };
  if (!filas.length) return <p className="fo-nada">Nadie en formación con estos filtros{nacional.length ? ` (${nacional.length} en flor nacional, que todavía no tienen días de curva)` : ''}.</p>;
  return <article className="mz-grupo">
    <header className="mz-cab"><h4>Todas juntas · {filas.length} {filas.length === 1 ? 'persona' : 'personas'}</h4><span>alineadas por día de curva{nacional.length ? ` · ${nacional.length} en flor nacional no salen aquí (todavía no tienen Día 1)` : ''}</span></header>
    <div className={`mz-cuerpo${grande ? ' grande' : ''}`}>
      <div className="mz-caja"><table className="mz-tabla">
        <thead><tr><th className="mz-pers">Persona · grupo</th>{Array.from({ length: N }, (_, i) => <th key={i} className="mz-dia">Día {i + 1}</th>)}<th className="mz-prom">Promedio</th></tr></thead>
        <tbody>
          <tr className="mz-esp"><th scope="row">Esperado (curva)</th>{grupo.esperado.map(e => <td key={e.n}>{e.v ?? 'adapt.'}</td>)}<td /></tr>
          {filas.map(a0 => { const a = { ...a0, parejaHabitual: parejaH(a0) }; const prom = a.trabajados ? Math.round(a.dias.filter(d => d.rend != null).reduce((s, d) => s + d.rend, 0) / a.trabajados) : null;
            return <tr key={a.f.id}>
              <th scope="row" className="mz-pers"><button type="button" onClick={() => abrir(a)}><b>{a.persona.nombre}</b><small>{PROCESOS[a.f.proceso]} · {a.formadora}</small><small>grupo {fCorta(grupoDe(a.f))}{a.f.fecha_ingreso ? ` · formación ${fCorta(String(a.f.fecha_inicio).slice(0, 10))}` : ''}</small></button></th>
              {Array.from({ length: N }, (_, i) => { const d = a.dias[i]; return d ? <Celda key={i} a={a} fecha={d.fecha} onAbrir={abrir} /> : <td key={i} className="mz-c fuera" />; })}
              <td className={`mz-prom ${tono(a.promPct)}`}>{prom == null ? <span className="mz-etq">Sin datos</span> : <><b>{prom}</b>{a.promDesv != null && <span className={`mz-desv ${a.promDesv >= 0 ? 'mas' : 'menos'}`}>{fDesv(a.promDesv)}</span>}<small>{a.promPct != null ? `${a.promPct} %` : ''}</small></>}</td>
            </tr>; })}
        </tbody>
      </table></div>
      <Curva grupo={grupo} columnasN={N} grande={grande} />
    </div>
  </article>;
}

/** v1.69.0 · PAREJAS POR DÍA: qué parejas (bonchador + clasificador) se asignaron cada día en Líneas y qué rendimiento y devoluciones
 *  tuvieron juntas. El rendimiento y las devoluciones de la pareja son los del bonchador ese día (la misma regla del TIC y de Formación). */
function ParejasDia({ lista, abrir }) {
  const filas = useMemo(() => {
    const m = new Map();
    for (const a of lista) for (const d of a.dias) {
      const b = d.pareja ? d.pareja : d.parejaClasificador ? { id: a.persona.id, nombre: a.persona.nombre } : null;
      const c = d.pareja ? { id: a.persona.id, nombre: a.persona.nombre } : d.parejaClasificador;
      if (!b || !c) continue;
      const k = `${d.fecha}|${b.id}|${c.id}`;
      const r = m.get(k) || { k, fecha: d.fecha, b, c, rend: null, dev: null, enFormacion: [] };
      if (d.rend != null) r.rend = d.rend;
      if (d.dev != null) r.dev = d.dev;
      r.enFormacion.push({ a, d, rol: d.pareja ? 'clasificador' : 'bonchador' });
      m.set(k, r);
    }
    return [...m.values()].sort((x, y) => y.fecha.localeCompare(x.fecha) || x.b.nombre.localeCompare(y.b.nombre));
  }, [lista]);
  const dias = useMemo(() => [...new Set(filas.map(r => r.fecha))], [filas]);
  const [dia, setDia] = useState('');
  const ver = dia ? filas.filter(r => r.fecha === dia) : filas;
  const porPareja = useMemo(() => {
    const m = new Map();
    for (const r of filas) {
      const k = `${r.b.id}|${r.c.id}`;
      const p = m.get(k) || { k, b: r.b, c: r.c, dias: 0, conRend: 0, sumaRend: 0, dev: 0, conDev: 0, desde: r.fecha, hasta: r.fecha, enFormacion: new Set() };
      p.dias++; if (r.rend != null) { p.conRend++; p.sumaRend += r.rend; } if (r.dev != null) { p.dev += r.dev; p.conDev++; }
      if (r.fecha < p.desde) p.desde = r.fecha; if (r.fecha > p.hasta) p.hasta = r.fecha;
      r.enFormacion.forEach(x => p.enFormacion.add(x.a.persona.nombre)); m.set(k, p);
    }
    return [...m.values()].sort((x, y) => y.dias - x.dias || x.b.nombre.localeCompare(y.b.nombre));
  }, [filas]);
  if (!filas.length) return <p className="fo-nada"><i className="fa-solid fa-people-arrows"></i> Ninguna de estas personas tiene parejas asignadas en Líneas en sus días de formación. Las parejas se asignan en <b>Líneas</b> o en la bitácora del día («Pareja de este día»).</p>;
  const corto = n => n.split(' ').slice(0, 2).join(' ');
  return <article className="mz-grupo mz-parejas">
    <header className="mz-cab"><h4>Parejas por día</h4><span>{filas.length} {filas.length === 1 ? 'día-pareja' : 'días-pareja'} · {porPareja.length} {porPareja.length === 1 ? 'pareja distinta' : 'parejas distintas'}</span>
      <label className="mz-dia-sel"><span>Día</span><select value={dia} onChange={e => setDia(e.target.value)}><option value="">Todos los días ({dias.length})</option>{dias.map(f => <option key={f} value={f}>{`${diaSem(f)} ${fLarga(f)} · ${filas.filter(r => r.fecha === f).length} ${filas.filter(r => r.fecha === f).length === 1 ? 'pareja' : 'parejas'}`}</option>)}</select></label>
    </header>
    <div className="mz-caja"><table className="mz-tabla mz-tpar">
      <thead><tr><th>Fecha</th><th>Bonchador</th><th>Clasificador</th><th>Rendimiento de la pareja</th><th>Devoluciones</th><th>En formación (día de curva, desviación)</th></tr></thead>
      <tbody>{ver.map(r => <tr key={r.k}>
        <td className="mz-fecha"><span>{diaSem(r.fecha)}</span> {fCorta(r.fecha)}</td>
        <td className="mz-tpar-p">{corto(r.b.nombre)}{r.enFormacion.some(x => x.rol === 'bonchador') && <small className="mz-enf">en formación</small>}</td>
        <td className="mz-tpar-p">{corto(r.c.nombre)}{r.enFormacion.some(x => x.rol === 'clasificador') && <small className="mz-enf">en formación</small>}</td>
        <td className="mz-num">{r.rend != null ? <><b>{r.rend.toLocaleString('es-CO')}</b> <small>t/h</small></> : <span className="mz-etq sin-d" title="El bonchador no tiene producción registrada ese día">Sin dato</span>}</td>
        <td className="mz-num">{r.dev != null ? <b className={r.dev > 0 ? 'mz-dev-si' : ''}>{r.dev}</b> : <span className="mz-etq sin-d" title="No hay devoluciones cargadas para comparar">Sin dato</span>}</td>
        <td><div className="mz-enf-lista">{r.enFormacion.map(({ a, d }) => <button key={a.f.id} type="button" onClick={() => abrir(a)} className={`mz-enf-chip ${tono(d.pct)}`} title={`${a.persona.nombre}: día ${d.n} de curva${d.esperado ? `, esperado ${d.esperado} t/h` : ''}`}>{corto(a.persona.nombre)} · Día {d.n}{d.desv != null && <b className={`mz-desv ${d.desv >= 0 ? 'mas' : 'menos'}`}>{fDesv(d.desv)}</b>}{d.pct != null && <small> {d.pct} %</small>}</button>)}</div></td>
      </tr>)}</tbody>
      {dia && <tfoot><tr><th colSpan={3}>Total del {fCorta(dia)}</th><td className="mz-num">{ver.filter(r => r.rend != null).length ? <b>{Math.round(ver.filter(r => r.rend != null).reduce((s0, r) => s0 + r.rend, 0) / ver.filter(r => r.rend != null).length)} <small>t/h prom.</small></b> : '—'}</td><td className="mz-num">{ver.some(r => r.dev != null) ? <b>{ver.reduce((s0, r) => s0 + (r.dev || 0), 0)}</b> : '—'}</td><td /></tr></tfoot>}
    </table></div>
    <details className="mz-par-res"><summary><i className="fa-solid fa-people-arrows"></i> Resumen por pareja ({porPareja.length})</summary>
      <div className="mz-caja"><table className="mz-tabla mz-tpar">
        <thead><tr><th>Bonchador</th><th>Clasificador</th><th>Días juntos</th><th>Desde – hasta</th><th>Rendimiento promedio</th><th>Devoluciones (total)</th></tr></thead>
        <tbody>{porPareja.map(p => <tr key={p.k}><td className="mz-tpar-p">{corto(p.b.nombre)}</td><td className="mz-tpar-p">{corto(p.c.nombre)}</td><td className="mz-num"><b>{p.dias}</b></td><td>{fCorta(p.desde)}{p.hasta !== p.desde ? ` – ${fCorta(p.hasta)}` : ''}</td>
          <td className="mz-num">{p.conRend ? <><b>{Math.round(p.sumaRend / p.conRend)}</b> <small>t/h{p.conRend < p.dias ? ` (${p.conRend} de ${p.dias} días con dato)` : ''}</small></> : <span className="mz-etq sin-d">Sin dato</span>}</td>
          <td className="mz-num">{p.conDev ? <b className={p.dev > 0 ? 'mz-dev-si' : ''}>{p.dev}</b> : <span className="mz-etq sin-d">Sin dato</span>}</td></tr>)}</tbody>
      </table></div>
    </details>
  </article>;
}

/** v1.70.1 · DESCARGAR EN IMAGEN O PDF un grupo (o toda la vista): la matriz completa (sin cortar columnas) con su curva grande debajo.
 *  Mientras se toma la foto, `exportando` pone la curva grande y `data-exportando` quita botones e íconos (html2canvas no dibuja los de máscara). */
const limpio = t => String(t).replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim();
async function tomarFoto(nodo, nombre, formato, setExportando) {
  setExportando(true);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60))));
  nodo.dataset.exportando = '1';
  try { await exportarElemento(nodo, limpio(nombre), formato, '#ffffff', { anchoMinimo: 1100 }); avisar(formato === 'pdf' ? 'PDF descargado.' : 'Imagen descargada.', 'ok'); }
  catch (e) { avisar(e.message || 'No se pudo descargar.', 'error'); }
  finally { delete nodo.dataset.exportando; setExportando(false); }
}
function Descargar({ nodo, nombre, setExportando, texto }) {
  const [bajando, setBajando] = useState('');
  const bajar = async f => { if (!nodo.current) return; setBajando(f); try { await tomarFoto(nodo.current, nombre, f, setExportando); } finally { setBajando(''); } };
  return <span className="mz-bajar" data-html2canvas-ignore="true">
    {texto && <small>{texto}</small>}
    <button type="button" className="btn-secondary" disabled={!!bajando} onClick={() => bajar('png')} title="Descargar la matriz con su curva como imagen"><i className={`fa-solid ${bajando === 'png' ? 'fa-spinner fa-spin' : 'fa-image'}`}></i> Imagen</button>
    <button type="button" className="btn-secondary" disabled={!!bajando} onClick={() => bajar('pdf')} title="Descargar la matriz con su curva en PDF"><i className={`fa-solid ${bajando === 'pdf' ? 'fa-spinner fa-spin' : 'fa-file-pdf'}`}></i> PDF</button>
  </span>;
}
const CURVA_KEY = 'tm_mz_curva';
const curvaGuardada = () => { try { return localStorage.getItem(CURVA_KEY) === 'debajo' ? 'debajo' : 'lado'; } catch { return 'lado'; } };

/** La tabla de un grupo (personas × fechas). */
function MatrizGrupo({ g, abrir }) {
  return <div className="mz-caja"><table className="mz-tabla">
    <thead>
      <tr><th rowSpan={2} className="mz-pers">Persona</th>{g.columnas.map(f => <th key={f} className={g.diaDe.has(f) ? 'mz-dia' : nombreFestivo(f) ? 'mz-dia fest' : f > (g.fechas.at(-1) || '') && g.fechas.length ? 'mz-dia desp' : 'mz-dia nac'}>{g.diaDe.has(f) ? `Día ${g.diaDe.get(f)}` : nombreFestivo(f) ? 'Festivo' : f > (g.fechas.at(-1) || '') && g.fechas.length ? 'Después' : 'Nacional'}</th>)}<th rowSpan={2} className="mz-prom">Promedio</th></tr>
      <tr>{g.columnas.map(f => <th key={f} className="mz-fecha"><span>{diaSem(f)}</span> {fCorta(f)}</th>)}</tr>
    </thead>
    <tbody>
      <tr className="mz-esp"><th scope="row">Esperado (curva{g.mixto ? ` de ${PROCESOS[g.procEsperado].toLowerCase()}` : ""})</th>{g.columnas.map(f => { const n = g.diaDe.get(f); const v = n ? g.esperado[n - 1]?.v : null; return <td key={f}>{v ?? (n ? 'adapt.' : '')}</td>; })}<td /></tr>
      {g.filas.map(a => { const prom = a.trabajados ? Math.round(a.dias.filter(d => d.rend != null).reduce((s, d) => s + d.rend, 0) / a.trabajados) : null;
        return <tr key={a.f.id}>
          <th scope="row" className={`mz-pers ${a.etapaNacional ? 'nac' : ''}`}><button type="button" onClick={() => abrir(a)}><b>{a.persona.nombre}</b><small>{a.persona.codigo_empleado || a.persona.id} · {PROCESOS[a.f.proceso]}{a.etapaNacional ? ' · flor nacional, aún no cuenta' : a.f.estado !== 'formacion' ? ` · ${ESTADOS[a.f.estado]}` : ''}</small>{a.f.fecha_ingreso && <small>ingresó {fCorta(String(a.f.fecha_ingreso).slice(0, 10))}{a.f.fecha_inicio ? ` · formación desde ${fCorta(String(a.f.fecha_inicio).slice(0, 10))}` : ''}</small>}{a.parejaNombre && <small className="mz-par"><i className="fa-solid fa-people-arrows"></i> con {a.parejaNombre}</small>}</button></th>
          {g.columnas.map(f => <Celda key={f} a={a} fecha={f} onAbrir={abrir} />)}
          <td className={`mz-prom ${tono(a.promPct)}`}>{a.etapaNacional ? <span className="mz-etq">Nacional · {a.diasDesdeIngreso} días</span> : prom == null ? <span className="mz-etq">Sin datos</span> : <><b>{prom}</b>{a.promDesv != null && <span className={`mz-desv ${a.promDesv >= 0 ? 'mas' : 'menos'}`} title="Desviación promedio frente a lo esperado (t/h)">{fDesv(a.promDesv)}</span>}<small>{a.promPct != null ? `${a.promPct} %` : ''}{a.devTotal ? ` · dev ${a.devTotal}` : ''}</small></>}</td>
        </tr>; })}
    </tbody>
  </table></div>;
}

/** Un grupo (matriz + curva) con su propia descarga. */
function Grupo({ g, abrir, curva, exportarTodo, hoy }) {
  const ref = useRef(null);
  const [exp, setExp] = useState(false);
  const grande = curva === 'debajo' || exp || exportarTodo;
  return <article ref={ref} className="mz-grupo">
    <p className="mz-exp-cab">Control por formador · <b>{g.formadora}</b> · corte del {fLarga(hoy)}</p>
    <header className="mz-cab">
      <h4>Grupo del {fLarga(g.inicio)}</h4>
      <span>{g.filas.length} {g.filas.length === 1 ? 'persona' : 'personas'}{g.filas.some(a => a.etapaNacional) ? ` (${g.filas.filter(a => a.etapaNacional).length} en flor nacional)` : ''} · {g.procesos}{g.N ? ` · ${g.N} días de curva` : ''}</span>{g.recortada && <span>(se ven los últimos 60 días hábiles)</span>}
      <span className="mz-sem">{Object.entries(SEMAFORO).map(([k, s]) => { const n = g.filas.filter(a => a.semaforo === k).length; return n ? <b key={k} className={`fo-s-${k}`} title={s.t}>{n} {s.t.toLowerCase()}</b> : null; })}</span>
      <Descargar nodo={ref} nombre={`Curva de aprendizaje ${g.formadora} grupo ${String(g.inicio).split('-').reverse().join('-')}`} setExportando={setExp} />
    </header>
    <div className={`mz-cuerpo${grande ? ' grande' : ''}`}>
      <MatrizGrupo g={g} abrir={abrir} />
      {g.conCurva.length > 0 ? <Curva grupo={g} columnasN={g.N} grande={grande} /> : <p className="mz-sincurva"><i className="fa-solid fa-seedling"></i> Todavía nadie de este grupo empezó la formación: la curva aparece desde el Día 1.</p>}
    </div>
    {g.sinDatos.length > 0 && <p className="mz-aviso"><i className="fa-solid fa-circle-exclamation"></i> Sin ningún dato de rendimiento: {g.sinDatos.map(a => a.persona.nombre).join(', ')}. Revisa que tenga producción con su código, una pareja asignada en Líneas (clasificación) o un código temporal en la bitácora.</p>}
    <p className="mz-exp-ley">≥ 100 % verde · 90–99 % dorado · menos de 90 % de lo esperado vino · «No registrado / Sin dato / Nacional / No vino / Festivo» dicen por qué no hay número. La línea punteada de la curva es lo esperado.</p>
  </article>;
}

export default function ControlFormador({ lista, nacional = [], ctx }) {
  const [vista, setVista] = useState('grupos');                           // 'grupos' (por fecha) | 'juntas' (todas alineadas por día de curva)
  const [curva, setCurvaE] = useState(curvaGuardada);                    // v1.70.1 · 'lado' | 'debajo' (grande)
  const setCurva = v => { setCurvaE(v); try { localStorage.setItem(CURVA_KEY, v); } catch { /* sin almacenamiento */ } };
  const [expTodo, setExpTodo] = useState(false);
  const todoRef = useRef(null);
  const hoy = hoyISO();
  const grupos = useMemo(() => {
    const m = new Map();
    // las que todavía están en flor nacional entran como filas «Nacional» desde su ingreso
    const filasNac = nacional.map(x => ({ f: x.f, persona: x.persona, formadora: x.formadora, linea: x.linea, dias: [], n: 0, trabajados: 0, etapaNacional: true, diasDesdeIngreso: x.diasDesdeIngreso }));
    for (const a0 of [...lista, ...filasNac]) {
      const inicio = grupoDe(a0.f);
      const k = `${a0.formadora}|${inicio}`;
      const parejaHabitual = masComun(a0.dias.filter(d => d.pareja).map(d => d.pareja.id));
      const a = { ...a0, parejaHabitual, parejaNombre: parejaHabitual != null ? a0.dias.find(d => d.pareja?.id === parejaHabitual).pareja.nombre : null };
      const g = m.get(k) || { k, formadora: a0.formadora, inicio, filas: [] };
      g.filas.push(a); m.set(k, g);
    }
    for (const g of m.values()) {
      g.filas.sort((p, q) => (p.etapaNacional - q.etapaNacional) || p.persona.nombre.localeCompare(q.persona.nombre));
      const conCurva = g.filas.filter(a => !a.etapaNacional);
      g.fechas = [...new Set(conCurva.flatMap(a => a.dias.map(d => d.fecha)))].sort();
      // «Día N» de cada fecha: el de la mayoría del grupo
      g.diaDe = new Map(g.fechas.map(f => [f, masComun(conCurva.map(a => a.dias.find(d => d.fecha === f)?.n).filter(Boolean))]));
      // columnas: desde el primer ingreso hasta el último día de formación (o hoy, si hay gente en flor nacional); lunes a sábado
      const desde = [g.inicio, ...g.fechas].sort()[0];
      const hasta = [g.fechas.at(-1) || g.inicio, ...(g.filas.some(a => a.etapaNacional) ? [hoy] : [])].sort().at(-1);
      const todas = [];
      for (const d = new Date(`${desde}T00:00:00Z`), z = new Date(`${hasta}T00:00:00Z`); d <= z; d.setUTCDate(d.getUTCDate() + 1)) {
        const iso = d.toISOString().slice(0, 10);
        if (d.getUTCDay() !== 0 && (g.diaDe.has(iso) || nombreFestivo(iso) || iso < (g.fechas[0] || '9999') || iso > (g.fechas.at(-1) || ''))) todas.push(iso);
      }
      g.columnas = todas.length > 60 ? todas.slice(-60) : todas;           // como mucho 60 días hábiles (los más recientes)
      g.recortada = todas.length > 60;
      const proc = masComun(g.filas.map(a => a.f.proceso)); g.procEsperado = proc; g.mixto = new Set(g.filas.map(a => a.f.proceso)).size > 1;
      const N = Math.max(0, ...conCurva.map(a => a.n));
      g.esperado = Array.from({ length: N }, (_, i) => ({ n: i + 1, v: conCurva.find(a => a.f.proceso === proc)?.dias.find(d => d.n === i + 1)?.esperado ?? conCurva[0]?.dias.find(d => d.n === i + 1)?.esperado ?? null }));
      g.procesos = [...new Set(g.filas.map(a => PROCESOS[a.f.proceso]))].join(' y ');
      g.sinDatos = conCurva.filter(a => !a.trabajados && a.dias.some(d => !d.futuro));
      g.N = N; g.conCurva = conCurva;
    }
    return [...m.values()].sort((p, q) => p.formadora.localeCompare(q.formadora) || q.inicio.localeCompare(p.inicio));
  }, [lista, nacional, hoy]);
  const abrir = a => (a.etapaNacional ? ctx.irA('asignar') : ctx.abrir(a.f.id));

  if (!lista.length && !nacional.length) return <div className="fo-bloque fo-vacio"><i className="fa-solid fa-table"></i><p>Nadie con estos filtros. Prueba con otro formador, otro grupo o «Estado: Todas».</p></div>;
  const porFormador = [...new Set(grupos.map(g => g.formadora))];

  return (
    <div className="mz">
      <div className="mz-barra">
        <div className="fuente-toggle mz-vista" role="tablist" aria-label="Cómo ver">
          <button role="tab" aria-selected={vista === 'grupos'} className={vista === 'grupos' ? 'activo' : ''} onClick={() => setVista('grupos')}><i className="fa-solid fa-table"></i> Por grupo (fechas)</button>
          <button role="tab" aria-selected={vista === 'juntas'} className={vista === 'juntas' ? 'activo' : ''} onClick={() => setVista('juntas')}><i className="fa-solid fa-chart-line"></i> Todas juntas (por día de curva)</button>
          <button role="tab" aria-selected={vista === 'parejas'} className={vista === 'parejas' ? 'activo' : ''} onClick={() => setVista('parejas')}><i className="fa-solid fa-people-arrows"></i> Parejas por día</button>
        </div>
        {vista !== 'parejas' && <div className="mz-herr">
          <div className="fuente-toggle mz-curva-sel" role="group" aria-label="Dónde va la curva">
            <span>Curva:</span>
            <button type="button" aria-pressed={curva === 'lado'} className={curva === 'lado' ? 'activo' : ''} onClick={() => setCurva('lado')}><i className="fa-solid fa-table-columns"></i> Al lado</button>
            <button type="button" aria-pressed={curva === 'debajo'} className={curva === 'debajo' ? 'activo' : ''} onClick={() => setCurva('debajo')}><i className="fa-solid fa-chart-line"></i> Grande, debajo de la matriz</button>
          </div>
          <Descargar nodo={todoRef} nombre={`Control por formador ${vista === 'juntas' ? 'todas juntas' : 'todos los grupos'} ${hoy}`} setExportando={setExpTodo} texto={vista === 'juntas' ? 'Descargar esta vista:' : 'Descargar todos los grupos:'} />
        </div>}
        <p className="fo-nota-graf"><i className="fa-solid fa-circle-info"></i> <span>{vista === 'parejas' ? <>Cada fila es una <b>pareja asignada ese día</b> (en Líneas o en la bitácora) donde al menos uno está en formación. El rendimiento y las devoluciones de la pareja son los <b>del bonchador ese día</b>; al clasificador en formación se le cuentan igual. Elige un día para verlo exacto.</> : vista === 'grupos' ? <>Una matriz por <b>formador</b> y <b>grupo</b> (las personas que <b>ingresaron el mismo día</b>; para ver un solo grupo usa el filtro «Grupo»). Arriba de cada fecha va el <b>día de curva</b>; los días entre el ingreso y el comienzo de la formación salen como <b>Nacional</b> (no cuentan).</> : <>Todas las personas de los filtros en una sola tabla, <b>alineadas por día de curva</b> (Día 1 de cada una, aunque hayan empezado en fechas distintas). Sirve para comparar grupos.</>} Cada celda: rendimiento (t/h), <b>desviación</b> frente a lo esperado (<b className="mz-desv-i mas">+5</b> por encima, <b className="mz-desv-i menos">−5</b> por debajo) y %. <b>Clasificación en pareja:</b> cuenta lo del bonchador de ese día. Toca una celda para ver el detalle.</span></p>
      </div>
      <div ref={todoRef} className="mz-todo">
      {vista !== 'parejas' && <p className="mz-exp-cab">Control por formador · curva de aprendizaje · corte del {fLarga(hoy)}</p>}
      {vista === 'juntas' && <Juntas lista={lista} nacional={nacional} abrir={abrir} grande={curva === 'debajo' || expTodo} />}
      {vista === 'parejas' && <ParejasDia lista={lista} abrir={abrir} />}
      {vista === 'grupos' && porFormador.map(nom => <section key={nom} className="mz-formador">
        <h3><i className="fa-solid fa-chalkboard-user"></i> {nom} <small>· {grupos.filter(g => g.formadora === nom).reduce((s, g) => s + g.filas.length, 0)} personas en {grupos.filter(g => g.formadora === nom).length} {grupos.filter(g => g.formadora === nom).length === 1 ? 'grupo' : 'grupos'}</small></h3>
        {grupos.filter(g => g.formadora === nom).map(g => <Grupo key={g.k} g={g} abrir={abrir} curva={curva} exportarTodo={expTodo} hoy={hoy} />)}
      </section>)}
      {vista !== 'parejas' && <p className="mz-exp-ley">≥ 100 % verde · 90–99 % dorado · menos de 90 % de lo esperado vino · «No registrado / Sin dato / Nacional / No vino / Festivo» dicen por qué no hay número. La línea punteada de la curva es lo esperado.</p>}
      </div>
      <p className="mz-ley"><span className="ok">≥ 100 %</span><span className="ojo">90–99 %</span><span className="bajo">&lt; 90 % de lo esperado</span><span className="sin">No registrado / sin dato</span><span className="nac">Nacional (sin formación)</span><span className="falta">No vino</span><span className="fuera">Festivo / fuera de su formación</span></p>
    </div>
  );
}
