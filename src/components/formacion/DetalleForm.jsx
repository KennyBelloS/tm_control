import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ESTADOS, PROCESOS, fCorta, fLarga, pctTono, actualizarFormacion, cerrarFormacion, reabrirFormacion, borrarFormacion, datosIngreso, diasHabiles, resumenCalidad, pctCal, CALIDAD_MINIMA, hoyISO, fDesv } from '../../lib/formacion';
import { avisar } from '../../lib/avisos';
import { ChipSemaforo } from './ResumenForm';
import { useAncho } from './CohorteForm';
import { mesaVisible } from '../../lib/mesa';
import BitacoraForm from './BitacoraForm';
import { PlanPersona } from './PlanForm';
import { useAtrasCierra } from '../../lib/atrasCierra';

const H = 210, M = { t: 18, r: 10, b: 28, l: 40 };

/** Panel de una persona: su día a día, por qué tiene ese color, la proyección y los botones para decidir. */
export default function DetalleForm({ a, ctx, onCerrar }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const { f, persona } = a;
  const [ed, setEd] = useState({ formadora_id: f.formadora_id ?? '', linea_id: f.linea_id ?? '', dias: f.dias, nota: f.nota || '', fecha_inicio: String(f.fecha_inicio).slice(0, 10), fecha_ingreso: f.fecha_ingreso ? String(f.fecha_ingreso).slice(0, 10) : '', proceso: f.proceso });
  const [guardando, setGuardando] = useState(false);
  const [caja, W] = useAncho(640);
  useEffect(() => { const k = e => e.key === 'Escape' && onCerrar(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onCerrar]);

  const hacer = async (fn, msg) => { setGuardando(true); try { await fn(); avisar(msg); await ctx.recargar(); } catch (e) { avisar(e.message, 'error'); } finally { setGuardando(false); } };
  const guardar = () => hacer(() => actualizarFormacion(f.id, { formadora_id: ed.formadora_id ? Number(ed.formadora_id) : null, linea_id: ed.linea_id ? Number(ed.linea_id) : null, dias: Math.max(1, Math.min(60, Number(ed.dias) || 9)), nota: ed.nota || null, fecha_inicio: ed.fecha_inicio, fecha_ingreso: ed.fecha_ingreso || null, proceso: ed.proceso }), `${persona.nombre}: cambios guardados.`);
  const cerrar = estado => window.confirm(`¿${ESTADOS[estado]}: ${persona.nombre}?`) && hacer(() => cerrarFormacion(f.id, estado), `${persona.nombre}: ${ESTADOS[estado].toLowerCase()}.`);

  // v1.66.0 · seguimiento desde el ingreso y calidad (la de Bonificaciones)
  const ing = datosIngreso(f), hoy = hoyISO();
  const cal = resumenCalidad(ctx.calidad?.porPersona.get(Number(persona.id)), a.fechas.filter(x => x <= a.periodo.hasta && x <= hoy));
  const calNac = ing.ingreso ? resumenCalidad(ctx.calidad?.porPersona.get(Number(persona.id)), [...(ctx.calidad?.porPersona.get(Number(persona.id))?.keys() || [])].filter(x => x >= ing.ingreso && x < a.fechas[0]).sort()) : null;
  const fin = f.estado === 'formacion' ? { cls: 'vacio', t: 'Resultado', b: `termina el ${fLarga(a.periodo.hasta)}`, e: a.accion ? a.accion.t : 'en curso' } : { cls: 'fin', t: ESTADOS[f.estado], b: f.fecha_cierre ? fLarga(f.fecha_cierre) : '—', e: `${a.trabajados} días trabajados` };
  const yMax = Math.max(100, ...a.dias.map(d => Math.max(d.rend || 0, d.esperado || 0)), a.proy || 0) * 1.1;
  const bw = (W - M.l - M.r) / a.n;
  const x = n => M.l + (n - 0.5) * bw, y = v => H - M.b - v / yMax * (H - M.t - M.b);
  const esp = a.dias.filter(d => d.esperado != null);

  return (
    <div className="fo-panel-fondo" onClick={onCerrar}>
      <aside className="fo-panel" role="dialog" aria-modal="true" aria-label={`Formación de ${persona.nombre}`} onClick={e => e.stopPropagation()}>
        <header className="fo-panel-cab">
          <div><small>{PROCESOS[f.proceso]} · {a.formadora} · {a.linea}</small><h2>{persona.nombre}</h2>
            <p>Código {persona.codigo_empleado || persona.id}{mesaVisible(persona.mesa) != null ? ` · Mesa ${mesaVisible(persona.mesa)}` : ''} · {f.fecha_ingreso ? `ingresó el ${fLarga(f.fecha_ingreso)} · ` : ''}formación desde el {fLarga(f.fecha_inicio)} · {f.estado === 'formacion' ? `día ${a.diaActual} de ${a.n} (termina el ${fLarga(a.periodo.hasta)})` : `${ESTADOS[f.estado]}${f.fecha_cierre ? ` el ${fLarga(f.fecha_cierre)}` : ''}`}</p></div>
          <button className="fo-x" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button>
        </header>

        <section className="fo-seguimiento" aria-label="Seguimiento desde el ingreso">
          <h3><i className="fa-solid fa-timeline"></i> Desde que ingresó a la poscosecha</h3>
          <ol className="fo-tl">
            <li className={ing.ingreso ? 'ingreso' : 'ingreso vacio'}><small>Ingreso</small><b>{ing.ingreso ? fLarga(ing.ingreso) : 'Sin fecha'}</b><em>{ing.ingreso ? `${ing.diasDesdeIngreso} días hábiles hasta hoy` : ctx.editar ? 'Ponla abajo en «Decidir y ajustar»' : 'no se registró'}</em></li>
            <li className={ing.ingreso ? 'nacional' : 'nacional vacio'}><small>Flor nacional (no cuenta)</small><b>{ing.ingreso ? `${ing.ingreso < a.fechas[0] ? diasHabiles(ing.ingreso, a.fechas[0]) - 1 : 0} días hábiles` : '—'}</b><em>{ing.ingreso ? `del ${fLarga(ing.ingreso)} al día antes de la formación` : 'sin fecha de ingreso'}</em></li>
            <li className="formacion"><small>Formación (exportación)</small><b>{fLarga(f.fecha_inicio)}</b><em>{f.estado === 'formacion' ? `día ${a.diaActual} de ${a.n}` : `${a.n} días previstos`}</em></li>
            <li className={fin.cls}><small>{fin.t}</small><b>{fin.b}</b><em>{fin.e}</em></li>
          </ol>
        </section>

        <div className={`fo-diag fo-s-${a.semaforo}`}><ChipSemaforo s={a.semaforo} /><ul>{a.razones.map(r => <li key={r}>{r}</li>)}</ul>{a.accion && <p><i className="fa-solid fa-lightbulb"></i> <b>Sugerencia:</b> {a.accion.t}.</p>}</div>

        <div className="fo-mini-kpis">
          <div><small>Último día</small><b>{a.ultimo ? `${a.ultimo.rend} t/h` : '—'}</b><em>{a.ultimoMeta ? `${a.ultimoMeta.pct} % de lo esperado (${fDesv(a.ultimoMeta.desv)} t/h)` : 'sin mínimo aún'}</em></div>
          <div><small>Tendencia</small><b>{a.pendiente == null ? '—' : `${a.pendiente > 0 ? '+' : ''}${a.pendiente}`}</b><em>t/h por día</em></div>
          <div><small>Proyección día {a.n}</small><b>{a.proy ?? '—'}</b><em>estándar {a.estandar ?? '—'} t/h</em></div>
          <div><small>Días trabajados</small><b>{a.trabajados} / {a.diaActual}</b><em>{a.ausencias ? `${a.ausencias} sin registro` : 'sin faltas'}</em></div>
          {ctx.hayDevoluciones && <div><small>Devoluciones</small><b>{a.devTotal ?? '—'}</b><em>en la formación</em></div>}
          <div><small>Ayuda frecuente</small><b>{a.afProm != null ? `${a.afProm} %` : '—'}</b><em>conformidad promedio</em></div>
          <div><small>Calidad</small><b>{cal.prom == null ? '—' : pctCal(cal.prom)}</b><em>{cal.dias ? `${cal.dias} días con dato${cal.bajos ? ` · ${cal.bajos} bajo ${Math.round(CALIDAD_MINIMA * 100)} %` : ''}` : ctx.calidad ? 'sin dato aún' : 'leyendo…'}</em></div>
          <div><small>Nacional dentro de la formación</small><b>{a.diasNacional}</b><em>{a.diasPrestado ? `días · ${a.diasPrestado} con código temporal` : 'días de la bitácora con flor nacional'}</em></div>
        </div>

        <div ref={caja}><svg className="fo-mini-graf" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Rendimiento de cada día contra lo esperado">
          {[0, 0.5, 1].map(t => <g key={t}><line x1={M.l} x2={W - M.r} y1={y(yMax / 1.1 * t)} y2={y(yMax / 1.1 * t)} className="fo-g-grid" /><text x={M.l - 6} y={y(yMax / 1.1 * t) + 4} className="fo-g-eje" textAnchor="end">{Math.round(yMax / 1.1 * t)}</text></g>)}
          {a.dias.map(d => <g key={d.n}>
            {d.rend != null && <rect x={x(d.n) - bw * 0.32} width={bw * 0.64} y={y(d.rend)} height={H - M.b - y(d.rend)} rx="4" className={`fo-g-barra fo-c-${d.pct != null ? pctTono(d.pct) : 'adapt'}`}><title>{`Día ${d.n}: ${d.rend} t/h${d.pct != null ? ` (${d.pct} %)` : ''}`}</title></rect>}
            {d.rend != null && <text x={x(d.n)} y={y(d.rend) - 5} textAnchor="middle" className="fo-g-val">{d.rend}</text>}
            <text x={x(d.n)} y={H - M.b + 17} textAnchor="middle" className="fo-g-eje">D{d.n}</text>
          </g>)}
          {esp.length > 1 && <path className="fo-g-esp" d={esp.map((d, i) => `${i ? 'L' : 'M'}${x(d.n)},${y(d.esperado)}`).join('')} />}
        </svg></div>
        <p className="fo-nota-graf"><i className="fo-l-esp"></i> Lo esperado cada día (Configuración → Curva de aprendizaje: el último día llega al 80 % de la meta). Las barras con código temporal salen del código con que trabajó.</p>

        {(cal.dias > 0 || calNac?.dias > 0) && <div className="fo-cal-det"><h4><i className="fa-solid fa-clipboard-check"></i> Calidad de cada día <small>(de Bonificaciones → Calidad)</small></h4>
          <div className="fo-cal-tira">{cal.porDia.map((d, i) => <span key={d.fecha} title={`Día ${i + 1} · ${fCorta(d.fecha)}: ${d.v == null ? 'sin dato' : pctCal(d.v)}${ctx.calidad?.dePareja?.get(Number(persona.id))?.has(d.fecha) ? ' · calidad de la pareja (el bonchador de ese día)' : ''}`} className={`fo-cal-dia ${d.v == null ? 'vacio' : d.v < CALIDAD_MINIMA ? 'bajo' : ''} ${ctx.calidad?.dePareja?.get(Number(persona.id))?.has(d.fecha) ? 'par' : ''}`}>D{i + 1} {d.v == null ? '·' : `${Math.round(d.v * 100)}%`}</span>)}</div>
          {calNac?.dias > 0 && <p className="fo-nota-graf"><span>En flor nacional: {calNac.dias} {calNac.dias === 1 ? "día" : "días"} con dato, promedio {pctCal(calNac.prom)}.</span></p>}</div>}
        <BitacoraForm a={a} ctx={ctx} />
        <PlanPersona a={a} irA={v => { onCerrar(); ctx.irA(v); }} />

        <div className="fo-panel-links">
          <Link className="btn-secondary" to={`/colaborador?id=${persona.id}`}><i className="fa-solid fa-id-card-clip"></i> Su TIC completo</Link>
          <button className="btn-secondary" onClick={() => { onCerrar(); ctx.irA('curva', { id: String(persona.id) }); }}><i className="fa-solid fa-chart-line"></i> Su curva de aprendizaje</button>
        </div>

        {ctx.editar && <div className="fo-panel-ed">
          <h3>Decidir y ajustar</h3>
          {f.estado === 'formacion'
            ? <div className="fo-acciones"><button className="btn-primary" disabled={guardando} onClick={() => cerrar('aprobada')}><i className="fa-solid fa-user-check"></i> Aprobar</button>
              <button className="btn-secondary" disabled={guardando} onClick={() => hacer(() => actualizarFormacion(f.id, { dias: a.n + 3 }), `Extendida a ${a.n + 3} días.`)}><i className="fa-solid fa-forward"></i> Extender 3 días</button>
              <button className="btn-secondary" disabled={guardando} onClick={() => cerrar('no_continua')}><i className="fa-solid fa-user-slash"></i> No continúa</button>
              <button className="btn-secondary" disabled={guardando} onClick={() => cerrar('cancelada')}>Cancelar (asignada por error)</button></div>
            : <div className="fo-acciones"><button className="btn-secondary" disabled={guardando} onClick={() => hacer(() => reabrirFormacion(f.id, f), 'Formación reabierta.')}><i className="fa-solid fa-rotate-left"></i> Reabrir</button></div>}
          <div className="fo-ed-grid">
            <label><span>Formador</span><select value={ed.formadora_id} onChange={e => setEd(s => ({ ...s, formadora_id: e.target.value }))}><option value="">Sin formador</option>{ctx.formadoras.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
            <label><span>Línea</span><select value={ed.linea_id} onChange={e => setEd(s => ({ ...s, linea_id: e.target.value }))}><option value="">Sin línea</option>{ctx.lineas.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
            <label><span>Proceso</span><select value={ed.proceso} onChange={e => setEd(s => ({ ...s, proceso: e.target.value }))}><option value="boncheo">Boncheo</option><option value="clasificacion">Clasificación</option></select></label>
            <label><span>Fecha de ingreso</span><input type="date" value={ed.fecha_ingreso} max={ed.fecha_inicio || undefined} onChange={e => setEd(s => ({ ...s, fecha_ingreso: e.target.value }))} /></label>
            <label><span>Fecha de formación</span><input type="date" value={ed.fecha_inicio} min={ed.fecha_ingreso || undefined} onChange={e => setEd(s => ({ ...s, fecha_inicio: e.target.value }))} /></label>
            <label><span>Días de formación</span><input type="number" min="1" max="60" value={ed.dias} onChange={e => setEd(s => ({ ...s, dias: e.target.value }))} /></label>
            <label className="fo-ed-nota"><span>Nota</span><input value={ed.nota} maxLength={300} placeholder="Observaciones del formador" onChange={e => setEd(s => ({ ...s, nota: e.target.value }))} /></label>
          </div>
          <div className="fo-acciones"><button className="btn-primary" disabled={guardando} onClick={guardar}>Guardar cambios</button>
            <button className="btn-secondary fo-borrar" disabled={guardando} onClick={() => window.confirm(`¿Borrar esta formación de ${persona.nombre}? No se borra su producción.`) && hacer(async () => { await borrarFormacion(f.id); onCerrar(); }, 'Formación borrada.')}><i className="fa-solid fa-trash-can"></i> Borrar</button></div>
        </div>}
      </aside>
    </div>
  );
}
