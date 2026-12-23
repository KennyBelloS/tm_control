import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { fmt$, fmtN, fmtPct, fFecha, lineaTxt, nombreTipo } from './util';
import { FUENTES, esPorcentaje } from '../../lib/bonificaciones/parametros';
import { clave } from '../../lib/bonificaciones/calculo';
import { useAtrasCierra } from '../../lib/atrasCierra';

/**
 * FICHA DEL DÍA — «¿Cuánto ganó esta persona este día y por qué?». Explica, paso a paso, cada concepto:
 * de dónde sale el dato, la regla que se aplica, cuánto paga y dónde se configura (con botón para ir allá).
 * Se abre desde Diario y desde el detalle de Liquidación. ◀ ▶ cambia de día sin cerrar.
 */
const ORIGEN_ROL = { base: 'el rol que tiene en la base (pestaña Personas)', pareja: 'su pareja de ese día (Líneas / pestaña Parejas)', mano: 'cambiado a mano para ese día (pestaña Asistencia o Día a día)' };
const ORIGEN_LINEA = { mano: 'escrita a mano para ese día (Día a día)', 'líneas': 'la asignación del módulo Líneas de ese día', base: 'la línea que tiene en la base (Personas)' };

function Paso({ n, icono, titulo, valor, estado, children, ir }) {
  return (
    <section className={`rd-paso ${estado || ''}`} style={{ '--i': n }}>
      <div className="rd-num">{n}</div>
      <div className="rd-cuerpo">
        <header><h4><i className={`fa-solid ${icono}`}></i> {titulo}</h4><b className="rd-valor">{valor}</b></header>
        {children}
        {ir?.length > 0 && <div className="rd-ir">{ir.map(([txt, fn, ico]) => <button key={txt} type="button" className="bon-link" onClick={fn}><i className={`fa-solid ${ico || 'fa-arrow-right'}`}></i> {txt}</button>)}</div>}
      </div>
    </section>
  );
}
const Fila = ({ k, v, nota }) => <div className="rd-fila"><span>{k}</span><b>{v}</b>{nota && <small>{nota}</small>}</div>;

export default function ReciboDia({ D, L, fecha, id, setFecha, onClose, irA }) {
  useAtrasCierra(true, onClose);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const P = D.params;
  const f = useMemo(() => L.filas.find(x => x.fecha === fecha && x.id === id), [L.filas, fecha, id]);
  const diasPersona = useMemo(() => L.filas.filter(x => x.id === id).map(x => x.fecha), [L.filas, id]);
  const dia = useMemo(() => L.porDia.find(x => x.fecha === fecha), [L.porDia, fecha]);
  const s = useMemo(() => L.resumen.find(x => x.id === id), [L.resumen, id]);
  const i = diasPersona.indexOf(fecha);
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowLeft' && i > 0) setFecha(diasPersona[i - 1]); if (e.key === 'ArrowRight' && i < diasPersona.length - 1) setFecha(diasPersona[i + 1]); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [i, diasPersona, setFecha, onClose]);
  if (!f) return null;

  const dp = D.diaPersona.get(clave(fecha, id)) || {};
  const paq = f.paquete ? P.paquetes?.[f.paquete] : null;
  const pct = esPorcentaje(f.fuente);
  const valPres = P.presentismo_total / P.dias, valCal = P.calidad_total / P.dias;
  const L_ = f.linea != null ? dia?.lineas?.[f.linea] : null;
  const ir = (tab) => () => { onClose(); irA(tab, fecha); };
  const partes = [['Presentismo', f.presentismo, 'p'], ['Calidad', f.calidad, 'c'], ['Rendimiento', f.rend, 'r'], ['Meta global', f.metaGlobal, 'm']];
  const suma = partes.reduce((a, x) => a + x[1], 0) || 1;

  // 1) Asistencia
  let asisFuente;
  if (dp.asistencia && dp.asistencia !== 'PRESENTE') asisFuente = `Tiene la novedad «${nombreTipo(dp.asistencia)}» registrada en Asistencia (a mano o desde el Excel de ausencias).`;
  else if (dp.asistencia === 'PRESENTE') asisFuente = 'Se marcó «Sí vino» a mano en Asistencia.';
  else if (dp.marcacion) asisFuente = 'Aparece en la marcación de horas (Excel de horas extras / marcación).';
  else if (P.exigir_marcacion && P.evidencia_rendimiento && f.rendValor != null && f.fuente === 'individual') asisFuente = 'Tiene rendimiento de boncheo ese día: eso prueba que vino.';
  else if (!P.exigir_marcacion) asisFuente = 'No hay ninguna novedad ese día, y la regla es «Asumir que vino».';
  else asisFuente = 'No aparece en la marcación y la regla es «Exigir marcación».';

  // 3) Rendimiento: de dónde sale el número
  let rendFuente = null;
  if (!paq) rendFuente = 'Su rol no tiene paquete asignado: no se puede pagar rendimiento.';
  else if (f.fuente === 'individual') rendFuente = f.rendOrigen === 'mano' ? 'Escrito a mano para ese día (Día a día).'
    : f.rendOrigen?.startsWith('pareja ') && !f.rendOrigen.includes('sin') ? `Es clasificador: toma los tallos/hora de su pareja bonchador ${f.parejaNombre ? `(${f.parejaNombre}, código ${f.pareja})` : f.pareja} — módulo Rendimientos de boncheo.`
    : f.rendOrigen === 'boncheo' ? 'Sus propios tallos/hora del módulo Rendimientos (boncheo) de ese día.'
    : f.rendOrigen === 'propio' ? 'Sus propios tallos/hora (su pareja no tenía dato).' : `No hay dato (${f.rendOrigen}).`;
  else if (f.fuente === 'linea' || f.fuente === 'formadores') rendFuente = f.linea == null ? 'No tiene línea ese día, así que no hay % de línea.'
    : `% de cumplimiento de la ${lineaTxt(f.linea)}: tallos ejecutados ÷ meta de la línea${f.fuente === 'formadores' && L_?.metaF != null ? ' (con la meta propia de formadores)' : ''}.`;
  else if (f.fuente === 'empaque') rendFuente = 'Cajas empacadas ÷ meta de cajas del día (pestaña Día a día).';
  else if (f.fuente === 'general') rendFuente = 'El rendimiento general que se escribe cada día en Día a día.';

  const escalones = paq?.escalones || [];

  return createPortal(
    <div className="bon-modal-fondo" role="dialog" aria-modal="true" aria-label={`Ficha del día de ${f.nombre}`} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bon-modal bon-modal-ancho rd">
        <header className="rd-cab">
          <div>
            <small className="rd-eyebrow"><i className="fa-solid fa-list-check"></i> Ficha del día · ¿cuánto ganó y por qué?</small>
            <h3>{f.nombre}</h3>
            <p>Código {f.id}{s?.documento ? ` · doc. ${s.documento}` : ''} · {s?.area || 'sin área'} · {f.estado === 'NUEVO' ? 'Nuevo' : 'Antiguo'}</p>
          </div>
          <div className="rd-nav">
            <button className="btn btn-secondary btn-sm" disabled={i <= 0} onClick={() => setFecha(diasPersona[i - 1])} aria-label="Día anterior"><i className="fa-solid fa-chevron-left"></i></button>
            <b>{fFecha(fecha, true)}</b>
            <button className="btn btn-secondary btn-sm" disabled={i >= diasPersona.length - 1} onClick={() => setFecha(diasPersona[i + 1])} aria-label="Día siguiente"><i className="fa-solid fa-chevron-right"></i></button>
            <button className="cph-x" onClick={onClose} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button>
          </div>
        </header>

        <div className="rd-scroll">
          <div className={`rd-total ${f.cobra ? '' : 'no'}`}>
            <div><span>Ganó este día</span><b>{fmt$(f.total)}</b><small>{f.cobra ? `Presentismo + Calidad + Rendimiento + Meta global${f.descuento ? ' − Descuento' : ''}` : `No cobra: ${f.motivo}`}</small></div>
            <div className="rd-barra" aria-hidden="true">{partes.map(([n, v, c]) => v > 0 && <i key={n} className={`rd-${c}`} style={{ flexGrow: v / suma }} title={`${n}: ${fmt$(v)}`}></i>)}</div>
            <ul className="rd-leyenda">{partes.map(([n, v, c]) => <li key={n}><i className={`rd-${c}`}></i>{n} <b>{fmt$(v)}</b></li>)}{f.descuento > 0 && <li><i className="rd-d"></i>Descuento <b>− {fmt$(f.descuento)}</b></li>}</ul>
          </div>

          {f.revisar.length > 0 && <p className="bon-nota aviso"><i className="fa-solid fa-triangle-exclamation"></i> Por revisar: {f.revisar.join(' · ')}. <button className="bon-link" onClick={ir('dia')}>Corregir en Día a día</button></p>}

          <div className="rd-pasos">
            <Paso n={1} icono="fa-user-check" titulo="¿Vino? → Presentismo" valor={fmt$(f.presentismo)} estado={f.cobra ? 'bien' : 'mal'}
              ir={[['Ver o cambiar en Asistencia', ir('asistencia'), 'fa-user-check'], ['Valor del presentismo en Parámetros', ir('parametros'), 'fa-sliders']]}>
              <Fila k="Asistencia" v={f.cobra ? 'A1 · vino' : nombreTipo(f.asistencia)} />
              <p className="rd-de"><b>De dónde sale:</b> {asisFuente}</p>
              <Fila k="Regla" v={`${fmt$(P.presentismo_total)} ÷ ${P.dias} días`} nota={`= ${fmt$(valPres)} por cada día que viene`} />
            </Paso>

            <Paso n={2} icono="fa-medal" titulo="Calidad" valor={fmt$(f.calidad)} estado={!f.cobra ? 'mal' : f.calidad > 0 ? 'bien' : 'mal'}
              ir={[['Subir o ver la calidad', ir('calidad'), 'fa-file-arrow-up'], ['Mínimo y valor en Parámetros', ir('parametros'), 'fa-sliders']]}>
              <Fila k="Su calidad" v={fmtPct(f.calidadPct)} nota={dp.calidad != null ? 'del Excel de calidad de ese día' : `no hay dato ese día: cuenta como ${fmtPct(P.calidad_sin_dato)}`} />
              <Fila k="Mínimo para ganar" v={fmtPct(P.calidad_minima)} nota={f.calidadPct >= P.calidad_minima - 1e-9 ? '✓ lo alcanzó' : '✗ no lo alcanzó: $0 de calidad'} />
              <Fila k="Regla" v={`${fmt$(P.calidad_total)} ÷ ${P.dias} días`} nota={`= ${fmt$(valCal)} si llega al mínimo`} />
            </Paso>

            <Paso n={3} icono="fa-id-badge" titulo="Rol → paquete (cómo se le paga el rendimiento)" valor={f.paquete ? `Paquete ${f.paquete}` : 'Sin paquete'} estado={paq ? '' : 'mal'}
              ir={[['Rol base en Personas', ir('personas'), 'fa-users'], ['Rol de ese día en Asistencia', ir('asistencia'), 'fa-user-check'], ['Qué paquete tiene cada rol (Parámetros)', ir('parametros'), 'fa-sliders']]}>
              <Fila k="Rol ese día" v={f.rol || 'Sin rol'} nota={`viene de ${ORIGEN_ROL[f.rolOrigen] || f.rolOrigen}`} />
              <Fila k="Nuevo o antiguo" v={f.estado === 'NUEVO' ? 'Nuevo' : 'Antiguo'} nota="los nuevos bonchadores y clasificadores tienen otro paquete" />
              {paq && <Fila k="Paquete" v={`${f.paquete} · ${paq.nombre}`} nota={`se mide con: ${FUENTES[paq.fuente]}`} />}
              {f.rol === 'CLASIFICADOR' && <Fila k="Pareja" v={f.parejaNombre ? `${f.parejaNombre} (${f.pareja})` : 'Sin pareja'} nota={f.parejaOrigen === 'mano' ? 'cambiada a mano' : 'la de Líneas'} />}
              {f.rol === 'BONCHADOR' && f.clasificadores?.length > 0 && <Fila k="Sus clasificadores" v={f.clasificadores.map(c => L.nombreDe?.get(c) || c).join(', ')} nota="ganan lo mismo que él por rendimiento" />}
            </Paso>

            <Paso n={4} icono="fa-chart-line" titulo="Rendimiento" valor={fmt$(f.rend)} estado={!f.cobra ? 'mal' : f.rend > 0 ? 'bien' : 'aviso'}
              ir={[['Metas y ejecutado del día (Día a día)', ir('dia'), 'fa-calendar-day'], ['Escalones del paquete (Parámetros)', ir('parametros'), 'fa-sliders']]}>
              <Fila k="Línea ese día" v={lineaTxt(f.linea)} nota={f.lineaOrigen ? `viene de ${ORIGEN_LINEA[f.lineaOrigen] || f.lineaOrigen}` : 'sin línea'} />
              {L_ && (f.fuente === 'linea' || f.fuente === 'formadores') && <Fila k={`${lineaTxt(f.linea)}`} v={`${fmtN(f.fuente === 'formadores' && L_.datoF != null ? L_.datoF : L_.dato)} ÷ ${fmtN(f.fuente === 'formadores' && L_.metaF != null ? L_.metaF : L_.meta)} tallos`} nota={`ejecutado ÷ meta · el ejecutado viene de ${L_.datoOrigen === 'mano' ? 'lo escrito en Día a día' : L_.datoOrigen === 'clasificacion' ? 'Clasificación (suma de la línea)' : '—'}`} />}
              {f.fuente === 'empaque' && dia && <Fila k="Empaque" v={`${fmtN(dia.empCajas)} ÷ ${fmtN(dia.empMeta)} cajas`} nota={dia.empMetaOrigen === 'calculada' ? `meta = meta global ÷ ${P.empaque_divisor}` : 'meta escrita a mano'} />}
              <p className="rd-de"><b>De dónde sale:</b> {rendFuente}</p>
              <Fila k="Su resultado" v={f.rendValor == null ? 'sin dato' : pct ? fmtPct(f.rendValor) : `${fmtN(f.rendValor)}${f.fuente === 'individual' ? ' tallos/h' : ''}`} />
              {escalones.length > 0 && <div className="rd-escalones" role="table" aria-label="Escalones del paquete">
                {escalones.map(([desde, monto], k) => <div key={k} role="row" className={k === f.nivel ? 'on' : k < f.nivel ? 'pasado' : ''}><span>desde {pct ? fmtPct(desde) : fmtN(desde)}</span><b>{fmt$(monto)}</b></div>)}
                {paq?.tope != null && <div className="tope"><span>tope {pct ? fmtPct(paq.tope) : fmtN(paq.tope)}</span><small>más que esto = dato errado</small></div>}
              </div>}
              <p className="rd-de">{f.nivel >= 0 ? <>Llegó al escalón <b>«desde {pct ? fmtPct(escalones[f.nivel][0]) : fmtN(escalones[f.nivel][0])}»</b>: paga {fmt$(f.rendPago)}{f.cobra ? '' : ', pero ese día no cobra'}.</> : f.rendValor != null ? 'No alcanzó el primer escalón: $0 de rendimiento.' : 'Sin dato no hay pago de rendimiento.'}</p>
            </Paso>

            <Paso n={5} icono="fa-bullseye" titulo="Meta global (igual para todos los que vinieron)" valor={fmt$(f.metaGlobal)} estado={f.metaGlobal > 0 ? 'bien' : ''}
              ir={[['Meta y ejecutado global (Día a día)', ir('dia'), 'fa-calendar-day'], ['Valor por tallos (Parámetros)', ir('parametros'), 'fa-sliders']]}>
              <Fila k="Meta global del día" v={dia?.metaG != null ? `${fmtN(dia.metaG)} tallos` : 'sin confirmar'} nota={dia?.metaSug != null ? `sugerida: ${fmtN(dia.metaSug)}` : ''} />
              <Fila k="Ejecutado global" v={dia?.datoG != null ? `${fmtN(dia.datoG)} tallos` : 'sin confirmar'} nota={dia?.datoSug != null ? `sugerido por Clasificación: ${fmtN(dia.datoSug)}` : ''} />
              <Fila k="Regla" v={`${fmt$(P.meta_global_valor)} por cada ${fmtN(P.meta_global_cada)} tallos sobre la meta`} nota={dia?.metaG != null && dia?.datoG != null ? `(${fmtN(dia.datoG)} − ${fmtN(dia.metaG)}) × ${fmt$(P.meta_global_valor)} ÷ ${fmtN(P.meta_global_cada)} = ${fmt$(dia.metaGlobal)}` : ''} />
            </Paso>

            {(s?.restriccion || f.horas > 0) && <Paso n={6} icono="fa-circle-info" titulo="Otros datos del día" valor={f.descuento ? `− ${fmt$(f.descuento)}` : ''}
              ir={[['Horas extras', ir('extras'), 'fa-clock']]}>
              {s?.restriccion && <Fila k="Restricción" v={`descuento ${fmtPct(P.restriccion_descuento)}`} nota={`sobre presentismo + calidad + rendimiento = − ${fmt$(f.descuento)}`} />}
              {f.horas > 0 && <Fila k="Horas extras" v={`${fmtN(f.horas, 1)} h`} nota="informativo: viene del Excel de incidencias (códigos 030 y 032); no cambia la bonificación" />}
            </Paso>}
          </div>
          {f.nota && <p className="bon-nota"><i className="fa-solid fa-circle-info"></i> Nota del día: {f.nota}</p>}
        </div>
        <footer><span>Usa ◀ ▶ (o las flechas del teclado) para ver otro día de {f.nombre.split(' ')[0]}.</span><span>Temporada: {fmt$(s?.total)} en {s?.diasCobra} día(s)</span></footer>
      </div>
    </div>, document.body
  );
}
