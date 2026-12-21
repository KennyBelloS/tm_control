import { useMemo, useState } from 'react';
import { SEMAFORO, PROCESOS, fCorta, pctTono, cerrarFormacion, actualizarFormacion } from '../../lib/formacion';
import { avisar } from '../../lib/avisos';
import CohorteForm from './CohorteForm';
import { mesaVisible } from '../../lib/mesa';
import PanoramaForm from './PanoramaForm';
import MatrizForm from './MatrizForm';
import TarjetasForm from './TarjetasForm';

const nf = n => (n == null ? '—' : Math.round(n).toLocaleString('es-CO'));
const PRIORIDAD = { decidir: 0, aprobar: 1, asistencia: 2, reforzar: 3, calidad: 4, seguir: 5 };
const ICONO_ACCION = { decidir: 'fa-flag-checkered', aprobar: 'fa-user-check', asistencia: 'fa-calendar-xmark', reforzar: 'fa-bolt', calidad: 'fa-rotate-left', seguir: 'fa-magnifying-glass' };

export function ChipSemaforo({ s, corto = false }) {
  const m = SEMAFORO[s] || SEMAFORO.sin_datos;
  return <span className={`fo-chip fo-s-${s}`}><i className={`fa-solid ${m.icono}`}></i>{!corto && ` ${m.t}`}</span>;
}

/** Seguimiento: qué decidir hoy, el mapa día a día, la curva del grupo y la comparación por formadora o línea. */
export default function ResumenForm({ lista, todos, filtro, ctx }) {
  const [grupo, setGrupo] = useState('formadora');
  const [vistaP, setVistaP] = useState('tarjetas');
  const enCurso = lista.filter(a => a.f.estado === 'formacion');
  const k = useMemo(() => {
    const c = s => enCurso.filter(a => a.semaforo === s).length;
    const llegaron = lista.filter(a => a.alcanzo);
    const cerradas = lista.filter(a => a.f.estado === 'aprobada' || a.f.estado === 'no_continua');
    const conDatos = enCurso.filter(a => a.ultimoMeta);
    return {
      curso: enCurso.length, bien: c('destacado') + c('en_camino'), atencion: c('atencion'), riesgo: c('riesgo'), sinDatos: c('sin_datos'),
      llegaron: llegaron.length, diaProm: llegaron.length ? llegaron.reduce((s, a) => s + a.alcanzo.n, 0) / llegaron.length : null,
      terminan: enCurso.filter(a => a.termina || a.n - a.diaActual <= 1).length,
      aprob: cerradas.length ? Math.round(cerradas.filter(a => a.f.estado === 'aprobada').length / cerradas.length * 100) : null, cerradas: cerradas.length,
      pctProm: conDatos.length ? (() => { const v = conDatos.map(a => a.ultimoMeta.pct).sort((x, y) => x - y); return v[v.length >> 1]; })() : null,
    };
  }, [lista, enCurso]);
  const decisiones = useMemo(() => enCurso.filter(a => a.accion).sort((x, y) => PRIORIDAD[x.accion.tipo] - PRIORIDAD[y.accion.tipo] || SEMAFORO[x.semaforo].orden - SEMAFORO[y.semaforo].orden), [enCurso]);
  const maxDias = Math.max(10, ...lista.map(a => a.n));

  const decidir = async (a, estado) => {
    const txt = estado === 'aprobada' ? 'aprobar la formación de' : 'marcar que no continúa';
    if (!window.confirm(`¿Seguro quieres ${txt} ${a.persona.nombre}?`)) return;
    try { await cerrarFormacion(a.f.id, estado); avisar(estado === 'aprobada' ? `${a.persona.nombre}: formación aprobada.` : `${a.persona.nombre}: no continúa.`); ctx.recargar(); } catch (e) { avisar(e.message, 'error'); }
  };
  const extender = async a => {
    try { await actualizarFormacion(a.f.id, { dias: a.n + 3 }); avisar(`${a.persona.nombre}: formación extendida a ${a.n + 3} días.`); ctx.recargar(); } catch (e) { avisar(e.message, 'error'); }
  };

  const avisoNac = (ctx.nacional || []).length > 0 && <p className="fo-nota-graf fo-aviso-nac"><i className="fa-solid fa-seedling"></i> <span><b>{ctx.nacional.length} {ctx.nacional.length === 1 ? 'persona' : 'personas'} en flor nacional</b> (ya ingresaron, todavía no cuentan aquí). <button type="button" className="fo-link" onClick={() => ctx.irA('asignar')}>Ver quiénes</button></span></p>;
  if (!todos.length) return <>{avisoNac}<div className="fo-bloque fo-vacio"><i className="fa-solid fa-graduation-cap"></i><h3>Todavía no hay nadie en formación</h3><p>Pon a una persona en formación (con su formador, línea y fecha de inicio) y desde ese día verás cómo le va cada día contra lo esperado.</p>{ctx.editar && <button className="btn-primary" onClick={() => ctx.irA('asignar')}><i className="fa-solid fa-user-plus"></i> Poner en formación</button>}</div></>;
  if (!lista.length) return <div className="fo-bloque fo-vacio"><i className="fa-solid fa-filter"></i><h3>Nadie con esos filtros</h3><p>Cambia o quita los filtros para ver a las personas en formación.</p></div>;

  return (
    <div className="fo-resumen">
      {avisoNac}
      <PanoramaForm lista={lista} />
      {/* 1. Cifras para decidir */}
      <section className="fo-kpis" aria-label="Resumen">
        <div className="fo-kpi"><small>En formación</small><b>{k.curso}</b><em>{k.sinDatos ? `${k.sinDatos} sin datos todavía` : filtro.formadora || filtro.linea ? 'con estos filtros' : 'ahora mismo'}</em></div>
        <div className="fo-kpi fo-t-bien"><small>En camino o mejor</small><b>{k.bien}</b><em>{k.curso ? `${Math.round(k.bien / k.curso * 100)} % del grupo` : '—'}</em><div className="fo-kpi-barra"><i style={{ transform: `scaleX(${k.curso ? k.bien / k.curso : 0})` }} /></div></div>
        <div className="fo-kpi fo-t-riesgo"><small>Atención · En riesgo</small><b>{k.atencion} · {k.riesgo}</b><em>{k.riesgo ? 'revisar hoy' : 'nadie en riesgo'}</em></div>
        <div className="fo-kpi"><small>% de lo esperado</small><b>{k.pctProm == null ? '—' : `${k.pctProm} %`}</b><em>mediana del último día</em></div>
        <div className="fo-kpi fo-t-bien"><small>Llegaron al estándar</small><b>{k.llegaron}</b><em>{k.diaProm ? `en el día ${k.diaProm.toFixed(1).replace('.', ',')} en promedio` : 'aún nadie'}</em></div>
        <div className="fo-kpi"><small>Terminan hoy o mañana</small><b>{k.terminan}</b><em>{k.aprob != null ? `aprobación: ${k.aprob} % de ${k.cerradas}` : 'decidir al terminar'}</em></div>
      </section>

      <div className="fo-par">
      <MatrizForm lista={lista} curva={ctx.curva} abrir={ctx.abrir} />
      {/* 2. Qué hacer hoy */}
      <section className="fo-bloque fo-que-hacer" aria-label="Decisiones para hoy">
        <header className="fo-cab"><h3><i className="fa-solid fa-list-check"></i> Qué hacer hoy</h3><p>Sale solo de los datos de cada persona. Primero lo que hay que decidir.</p></header>
        {!decisiones.length ? <p className="fo-nada"><i className="fa-solid fa-circle-check"></i> Nada pendiente: todos van según lo esperado.</p> :
          <ul className="fo-decisiones">{decisiones.slice(0, 12).map(a => <li key={a.f.id} className={`fo-d-${a.accion.tipo}`}>
            <span className="fo-d-ico"><i className={`fa-solid ${ICONO_ACCION[a.accion.tipo]}`}></i></span>
            <button className="fo-d-quien" onClick={() => ctx.abrir(a.f.id)}><b>{a.persona.nombre}</b><small>{a.formadora} · {a.linea} · día {a.diaActual} de {a.n}</small></button>
            <span className="fo-d-que">{a.accion.t}</span>
            <ChipSemaforo s={a.semaforo} />
            {ctx.editar && (a.accion.tipo === 'aprobar' || a.accion.tipo === 'decidir') && <span className="fo-d-acc">
              <button className="btn-primary" onClick={() => decidir(a, 'aprobada')}>Aprobar</button>
              {a.accion.tipo === 'decidir' && <><button className="btn-secondary" onClick={() => extender(a)}>+3 días</button><button className="btn-secondary" onClick={() => decidir(a, 'no_continua')}>No continúa</button></>}
            </span>}
          </li>)}</ul>}
      </section>
      </div>

      {/* 3. Personas: tarjetas o mapa día a día */}
      <section className="fo-bloque" aria-label="Día a día">
        <header className="fo-cab fo-cab-fila"><div><h3><i className="fa-solid fa-table-cells"></i> Cada persona, día a día</h3>
          <p>{vistaP === 'tarjetas' ? 'Su curva (verde) contra lo esperado (dorado), el último día, la proyección al final y qué hacer. Toca una tarjeta para el detalle.' : 'Tallos por hora de cada día de formación; el color es cuánto de lo esperado ese día. Toca un nombre para ver el detalle.'}</p></div>
          <div className="fuente-toggle" role="tablist"><button className={vistaP === 'tarjetas' ? 'activo' : ''} onClick={() => setVistaP('tarjetas')}><i className="fa-solid fa-id-card-clip"></i> Tarjetas</button><button className={vistaP === 'mapa' ? 'activo' : ''} onClick={() => setVistaP('mapa')}><i className="fa-solid fa-table-cells"></i> Mapa de días</button></div></header>
        {vistaP === 'tarjetas' && <TarjetasForm lista={lista} abrir={ctx.abrir} />}
        {vistaP === 'mapa' && <>
        <div className="fo-leyenda" aria-label="Colores">
          <span><i className="fo-c-destacado"></i>≥110 %</span><span><i className="fo-c-en_camino"></i>90–110 %</span><span><i className="fo-c-atencion"></i>75–90 %</span><span><i className="fo-c-riesgo"></i>&lt;75 %</span><span><i className="fo-c-adapt"></i>flor nacional / sin medir</span><span><i className="fo-c-falta"></i>sin registro</span>
        </div>
        <div className="fo-mapa-caja">
          <table className="fo-mapa">
            <thead><tr><th className="fo-m-nombre">Persona</th>{Array.from({ length: maxDias }, (_, i) => <th key={i}>D{i + 1}</th>)}<th>Proyección</th>{ctx.hayDevoluciones && <th>Devol.</th>}</tr></thead>
            <tbody>{lista.map(a => <tr key={a.f.id}>
              <th className="fo-m-nombre" scope="row"><button onClick={() => ctx.abrir(a.f.id)}><ChipSemaforo s={a.semaforo} corto /><span><b>{a.persona.nombre}</b><small>{mesaVisible(a.persona.mesa) != null ? `Mesa ${mesaVisible(a.persona.mesa)} · ` : ''}{a.formadora} · día {a.diaActual}/{a.n}</small></span></button></th>
              {Array.from({ length: maxDias }, (_, i) => {
                const d = a.dias[i];
                if (!d) return <td key={i} className="fo-m-no"></td>;
                const cls = d.rend != null ? (d.pct != null ? `fo-c-${pctTono(d.pct)}` : 'fo-c-adapt') : d.futuro || d.cerrado ? 'fo-c-futuro' : d.flor === 'nacional' && !d.falta ? 'fo-c-adapt' : 'fo-c-falta';
                const tip = `Día ${d.n} · ${fCorta(d.fecha)}${d.rend != null ? ` · ${d.rend} t/h` : d.futuro ? ' · todavía no' : ' · sin registro'}${d.esperado ? ` · esperado ${d.esperado}` : ' · adaptación'}${d.pct != null ? ` · ${d.pct} %` : ''}${d.dev ? ` · ${d.dev} devoluciones` : ''}${d.manual ? ' · punto manual' : ''}`;
                return <td key={i} className={cls} title={tip}>{d.rend != null ? <><b>{d.rend}</b>{d.pct != null && <small>{d.pct}%</small>}{d.prestado && <small title={`Con el código ${d.prestado.codigo || d.prestado.id}`}>⇄</small>}</> : d.futuro || d.cerrado ? '' : d.flor === 'nacional' && !d.falta ? <small>Nac.</small> : '—'}{d.dev ? <u title={`${d.dev} devoluciones`}>{d.dev}</u> : null}</td>;
              })}
              <td className="fo-m-proy">{a.proy != null && a.estandar ? <span className={a.proy >= a.estandar ? 'ok' : a.proy >= a.estandar * 0.9 ? 'medio' : 'bajo'}>{nf(a.proy)}<small> / {nf(a.estandar)}</small></span> : a.alcanzo ? <span className="ok">Logrado</span> : '—'}</td>
              {ctx.hayDevoluciones && <td className="fo-m-dev">{a.devTotal == null ? '—' : a.devTotal}</td>}
            </tr>)}</tbody>
          </table>
        </div>
        </>}
      </section>

      {/* 4. Curva del grupo */}
      <CohorteForm lista={lista} maxDias={maxDias} curva={ctx.curva} abrir={ctx.abrir} />

      {/* 5. Por formadora / línea */}
      <section className="fo-bloque" aria-label="Comparación">
        <header className="fo-cab fo-cab-fila"><div><h3><i className="fa-solid fa-people-group"></i> ¿Cómo va cada {grupo === 'formadora' ? 'formadora' : 'línea'}?</h3><p>Personas en formación y terminadas (últimos 120 días) con los filtros de arriba.</p></div>
          <div className="fuente-toggle" role="tablist"><button className={grupo === 'formadora' ? 'activo' : ''} onClick={() => setGrupo('formadora')}>Formador</button><button className={grupo === 'linea' ? 'activo' : ''} onClick={() => setGrupo('linea')}>Línea</button></div></header>
        <Comparacion lista={lista} clave={grupo} hayDev={ctx.hayDevoluciones} />
      </section>
    </div>
  );
}

function Comparacion({ lista, clave, hayDev }) {
  const filas = useMemo(() => {
    const m = new Map();
    for (const a of lista) { const k = a[clave]; const g = m.get(k) || []; g.push(a); m.set(k, g); }
    return [...m.entries()].map(([nombre, g]) => {
      const curso = g.filter(a => a.f.estado === 'formacion'), conMeta = g.filter(a => a.promPct != null);
      const bien = curso.filter(a => a.semaforo === 'destacado' || a.semaforo === 'en_camino').length;
      const llegaron = g.filter(a => a.alcanzo), cerr = g.filter(a => a.f.estado === 'aprobada' || a.f.estado === 'no_continua');
      const trab = g.reduce((s, a) => s + a.trabajados, 0), dev = g.reduce((s, a) => s + (a.devTotal || 0), 0);
      return { nombre, total: g.length, curso: curso.length, bien, pctBien: curso.length ? bien / curso.length : null, riesgo: curso.filter(a => a.semaforo === 'riesgo').length,
        pct: conMeta.length ? Math.round(conMeta.reduce((s, a) => s + a.promPct, 0) / conMeta.length) : null,
        dia: llegaron.length ? llegaron.reduce((s, a) => s + a.alcanzo.n, 0) / llegaron.length : null, llegaron: llegaron.length,
        aprob: cerr.length ? Math.round(cerr.filter(a => a.f.estado === 'aprobada').length / cerr.length * 100) : null, devDia: hayDev && trab ? dev / trab : null };
    }).sort((x, y) => (y.pct ?? -1) - (x.pct ?? -1));
  }, [lista, clave, hayDev]);
  const maxPct = Math.max(130, ...filas.map(f => f.pct || 0));
  return (
    <div className="fo-comp-caja"><table className="fo-comp">
      <thead><tr><th>{clave === 'formadora' ? 'Formador' : 'Línea'}</th><th>Personas</th><th>% de lo esperado (promedio)</th><th>En camino</th><th>En riesgo</th><th>Llegan al estándar</th><th>Aprobadas</th>{hayDev && <th>Devol./día</th>}</tr></thead>
      <tbody>{filas.map(f => <tr key={f.nombre}>
        <th scope="row">{f.nombre}</th>
        <td className="fo-num">{f.curso}<small> en curso · {f.total} total</small></td>
        <td><div className="fo-barra-pct" title={f.pct == null ? 'Sin días con mínimo todavía' : `${f.pct} % de lo esperado`}><i className={`fo-c-${pctTono(f.pct)}`} style={{ transform: `scaleX(${(f.pct || 0) / maxPct})` }} /><u style={{ left: `${100 / maxPct * 100}%` }} /><b>{f.pct == null ? '—' : `${f.pct} %`}</b></div></td>
        <td className="fo-num">{f.pctBien == null ? '—' : `${Math.round(f.pctBien * 100)} %`}<small> {f.bien} de {f.curso}</small></td>
        <td className={`fo-num${f.riesgo ? ' fo-rojo' : ''}`}>{f.riesgo}</td>
        <td className="fo-num">{f.llegaron}{f.dia != null && <small> · día {f.dia.toFixed(1).replace('.', ',')}</small>}</td>
        <td className="fo-num">{f.aprob == null ? '—' : `${f.aprob} %`}</td>
        {hayDev && <td className="fo-num">{f.devDia == null ? '—' : f.devDia.toFixed(1).replace('.', ',')}</td>}
      </tr>)}</tbody>
    </table></div>
  );
}
