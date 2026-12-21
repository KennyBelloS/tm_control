import { useMemo, useState } from 'react';
import TiraDias from './TiraDias';
import CargaArchivoBon from './CargaArchivoBon';
import { ASISTENCIAS } from '../../lib/bonificaciones/parametros';
import { guardarDiaPersona, guardarParametros } from '../../lib/bonificaciones/datos';
import { avisar } from '../../lib/avisos';
import { iniciarTarea } from '../../lib/actualizacionApp';
import { fmtN, fFecha, lineaTxt, guardarCambioDia, nombreTipo } from './util';

const COLS = ['asistencia', 'marcacion'];
const COLS_ROL = ['rol'];
const POR_PAGINA = 80;
const NOVEDADES = ['AUS', 'INC', 'LIC', 'PERMISO', 'NO'];

/**
 * ASISTENCIA Y PERSONAL (hojas AUSENCIAS, EXTRAS/marcación, DIAS TRABAJADOS, Hoja3/Hoja4 y ACTIVO4 del Excel).
 * En temporada el personal rota todos los días: aquí se ve quién vino, quién faltó (con su ROL de ese día), quién llegó y quién se fue,
 * y se sube o corrige el presentismo. Una persona cobra el día si no tiene novedad y aparece en la marcación (o se marca presente a mano).
 */
export default function AsistenciaBon(ctx) {
  const { D, L, t, actualizar, soloLectura, fechaDia, setFechaDia } = ctx;
  const [fecha, setFecha] = useState(fechaDia && L.fechas.includes(fechaDia) ? fechaDia : L.fechas.at(-1) ?? null);
  const [q, setQ] = useState(''), [filtro, setFiltro] = useState('todos'), [pagina, setPagina] = useState(1), [orden, setOrden] = useState('ausencias');
  const elegir = f => { setFecha(f); setPagina(1); if (f) setFechaDia(f); };
  const porId = useMemo(() => new Map(L.resumen.map(s => [s.id, s])), [L.resumen]);
  const dia = fecha ? L.porDia.find(d => d.fecha === fecha) : null;
  const filasDia = useMemo(() => (fecha ? L.filas.filter(x => x.fecha === fecha) : []), [L.filas, fecha]);

  const visibles = useMemo(() => {
    const t2 = q.trim().toUpperCase();
    return filasDia.filter(f => (!t2 || f.nombre.toUpperCase().includes(t2) || String(f.id).includes(t2) || (f.rol || '').includes(t2))
      && (filtro === 'todos' || (filtro === 'faltaron' && !f.cobra && f.asistencia !== 'SIN MARCACIÓN') || (filtro === 'sinmarca' && f.asistencia === 'SIN MARCACIÓN') || (filtro === 'vinieron' && f.cobra)))
      .sort((a, b) => Number(a.cobra) - Number(b.cobra) || a.nombre.localeCompare(b.nombre));
  }, [filasDia, q, filtro]);

  const [cambiandoRegla, setCambiandoRegla] = useState(false);
  async function cambiarRegla(exigir) {
    if (!!D.params.exigir_marcacion === exigir) return;
    setCambiandoRegla(true);
    try { const n = { ...D.params, exigir_marcacion: exigir }; await guardarParametros(t.id, n); actualizar(prev => ({ ...prev, params: n })); avisar(exigir ? 'Ahora para cobrar hay que aparecer en la marcación (o marcarse presente a mano).' : 'Listo: si de una persona no aparece nada, se asume que vino y cobra el presentismo.'); }
    catch (e) { avisar(e.message || 'No se pudo cambiar.', 'error'); }
    finally { setCambiandoRegla(false); }
  }
  const roles = useMemo(() => Object.keys(D.params.roles || {}).sort(), [D.params.roles]);
  const noVinieron = useMemo(() => filasDia.filter(f => !f.cobra).sort((a, b) => (a.rol || '').localeCompare(b.rol || '') || a.nombre.localeCompare(b.nombre)), [filasDia]);
  const cambiar = (id, cambios) => guardarCambioDia(ctx, fecha, id, cambios, COLS.concat(Object.keys(cambios).filter(k => !COLS.includes(k))));
  async function todosPresentes() {
    const sin = filasDia.filter(f => !f.marcacion && !D.diaPersona.get(`${fecha}|${f.id}`)?.asistencia);
    if (!sin.length) { avisar('Todos los de este día ya tienen marcación o una novedad.'); return; }
    if (!confirm(`¿Marcar como presentes a las ${sin.length} personas del ${fFecha(fecha, true)} que no tienen marcación ni novedad?\n\nÚsalo solo si ese día no hubo archivo de marcación y sabes que todos vinieron; las ausencias se marcan aparte.`)) return;
    const liberar = iniciarTarea();
    try {
      const filas = sin.map(f => ({ ...(D.diaPersona.get(`${fecha}|${f.id}`) || {}), fecha, colaborador_id: f.id, marcacion: true }));
      await guardarDiaPersona(t.id, filas, COLS);
      actualizar(prev => { const m = new Map(prev.diaPersona); for (const f of filas) m.set(`${fecha}|${f.colaborador_id}`, f); return { ...prev, diaPersona: m }; });
      avisar(`${sin.length} personas marcadas como presentes el ${fFecha(fecha, true)}.`);
    } catch (e) { avisar(e.message || 'No se pudo guardar.', 'error'); } finally { liberar(); }
  }

  // ---- Temporada: resumen por persona (hoja DIAS TRABAJADOS) ----
  const personas = useMemo(() => {
    const t2 = q.trim().toUpperCase();
    const lista = L.resumen.filter(s => !t2 || s.nombre.toUpperCase().includes(t2) || String(s.id).includes(t2) || (s.rol || '').includes(t2)).map(s => ({
      ...s, a1: s.porTipo.A1 || 0, aus: (s.porTipo.AUS || 0) + (s.porTipo.NO || 0), otras: (s.porTipo.INC || 0) + (s.porTipo.LIC || 0) + (s.porTipo.PERMISO || 0), sinMarca: s.porTipo['SIN MARCACIÓN'] || 0 }));
    const cmp = { ausencias: (a, b) => b.aus - a.aus || b.sinMarca - a.sinMarca, nombre: (a, b) => a.nombre.localeCompare(b.nombre), vinieron: (a, b) => b.a1 - a.a1 }[orden];
    return lista.sort(cmp);
  }, [L.resumen, q, orden]);
  const totAus = L.resumen.reduce((a, s) => a + (s.porTipo.AUS || 0) + (s.porTipo.NO || 0), 0);
  const conAus = L.resumen.filter(s => (s.porTipo.AUS || 0) + (s.porTipo.NO || 0) > 0).length;
  const movimientos = L.porDia.filter(d => d.llegan.length || d.seVan.length);

  async function exportar() {
    const { exportarTabla } = await import('../../lib/bonificaciones/archivos');
    exportarTabla(L.resumen.map(s => ({ 'Código': s.id, Nombre: s.nombre, Rol: s.rol, Estado: s.estado, 'Días en temporada': s.dias, 'Vino (A1)': s.porTipo.A1 || 0, Ausencias: s.porTipo.AUS || 0, 'No vino': s.porTipo.NO || 0,
      Incapacidad: s.porTipo.INC || 0, Licencia: s.porTipo.LIC || 0, Permiso: s.porTipo.PERMISO || 0, 'Sin marcación (A0)': s.porTipo['SIN MARCACIÓN'] || 0, 'Ingresó': s.desde, 'Retiro': s.retiro || '',
      'Origen del retiro': s.retiroOrigen === 'personas' ? 'Inactiva en Personas' : s.retiroOrigen === 'novedad' ? 'Novedad RETIRO' : s.retiroOrigen === 'base' ? 'Base de la temporada' : '', Activo: s.activo ? 'ACTIVO' : 'RETIRO' })), 'Asistencia', `Asistencia ${t.nombre}`);
  }

  return (
    <div className="bon-dia">
      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-user-check"></i> Asistencia y personal</h2>
          <p>Se muestran <b>todas las personas</b> de la temporada. {D.params.exigir_marcacion ? <>Cobra el día quien <b>no tiene novedad</b> y <b>aparece en la marcación</b> (o se marca presente a mano).</> : <>Si una persona <b>no tiene ninguna novedad</b> ese día, <b>se asume que vino</b> y cobra el presentismo; solo deja de cobrar si se le anota una novedad (ausencia, incapacidad, licencia, permiso, no vino).</>}</p></div>
          <button className="btn btn-secondary btn-sm" onClick={exportar}><i className="fa-solid fa-file-excel"></i> Descargar resumen</button></div>
        <div className="bon-regla-asis" role="group" aria-label="Si no hay datos de una persona">
          <span><i className="fa-solid fa-circle-question"></i> Si de una persona <b>no aparece nada</b> ese día:</span>
          <span className="bon-vino">
            <button type="button" className={`si ${!D.params.exigir_marcacion ? 'on' : ''}`} disabled={soloLectura || cambiandoRegla} onClick={() => cambiarRegla(false)}>Asumir que vino</button>
            <button type="button" className={`no ${D.params.exigir_marcacion ? 'on' : ''}`} disabled={soloLectura || cambiandoRegla} onClick={() => cambiarRegla(true)}>Exigir marcación</button>
          </span>
        </div>
        <TiraDias L={L} fecha={fecha} setFecha={elegir} todos marca={f => { const d = L.porDia.find(x => x.fecha === f); return d && d.personas ? d.marcaciones > 0 || d.ausencias > 0 : undefined; }} />
      </section>

      {fecha && dia ? (
        <>
          <section className="bon-kpis">
            <div className="bon-kpi"><span>Activos el {fFecha(fecha, true)}</span><b>{fmtN(dia.personas)}</b><small>en la base ese día</small></div>
            <div className="bon-kpi bien"><span>Vinieron y cobran</span><b>{fmtN(dia.cobran)}</b><small>sin novedad y con marcación</small></div>
            <div className={`bon-kpi ${dia.ausencias ? 'mal' : ''}`}><span>Faltaron</span><b>{fmtN(dia.ausencias)}</b><small>{NOVEDADES.filter(k => dia.porTipo[k]).map(k => `${nombreTipo(k)} ${dia.porTipo[k]}`).join(' · ') || 'nadie'}</small></div>
            <div className={`bon-kpi ${dia.sinMarcacion ? 'aviso' : ''}`}><span>Sin marcación</span><b>{fmtN(dia.sinMarcacion)}</b><small>sin novedad pero no marcaron</small></div>
            <div className="bon-kpi"><span>Llegaron · se fueron</span><b>{fmtN(dia.llegan.length)} · {fmtN(dia.seVan.length)}</b><small>ingresos y retiros ese día</small></div>
          </section>

          {(dia.llegan.length > 0 || dia.seVan.length > 0) && (
            <section className="panel bon-dos-listas">
              <div><h3><i className="fa-solid fa-user-plus"></i> Llegaron ({dia.llegan.length})</h3><ul className="bon-lista">{dia.llegan.map(id => { const s = porId.get(id); return <li key={id}><b>{s?.nombre}</b> <small>{id} · {s?.rol || 'sin rol'} · {s?.estado}</small></li>; })}</ul></div>
              <div><h3><i className="fa-solid fa-user-slash"></i> Se fueron ({dia.seVan.length})</h3><ul className="bon-lista">{dia.seVan.map(id => { const s = porId.get(id); return <li key={id}><b>{s?.nombre}</b> <small>{id} · {s?.rol || 'sin rol'} · {s?.retiroOrigen === 'personas' ? 'inactiva en Personas' : s?.retiroOrigen === 'novedad' ? 'novedad RETIRO' : 'fecha de retiro de la base'}</small></li>; })}</ul></div>
            </section>
          )}

          {!soloLectura && (
            <section className="panel">
              <div className="panel-header"><div><h2><i className="fa-solid fa-file-import"></i> Subir asistencia y horas extras (uno o varios días)</h2><p>La <b>marcación</b> dice quién vino; las <b>ausencias</b>, quién faltó y por qué; las <b>horas extras</b>, cuántas hizo cada persona. Descarga la plantilla si no tienes el formato.</p></div></div>
              <div className="bon-cargas">{['marcacion', 'ausencias', 'extras'].map(k => <CargaArchivoBon key={k} tipo={k} D={D} t={t} actualizar={actualizar} fechaPlantilla={fecha} />)}</div>
              <div className="bon-acciones"><button className="btn btn-secondary btn-sm" onClick={todosPresentes}><i className="fa-solid fa-user-check"></i> Marcar presentes a quienes no tienen marcación ni novedad</button></div>
            </section>
          )}

          <section className="panel">
            <details className="bon-plegable" open={noVinieron.length > 0 && noVinieron.length <= 40}>
              <summary><i className="fa-solid fa-user-slash"></i> No vinieron o no cobran el {fFecha(fecha, true)} ({noVinieron.length})</summary>
              {noVinieron.length ? <div className="table-wrapper"><table className="bon-tabla" data-sin-tarjetas>
                <thead><tr><th>Código</th><th>Nombre</th><th>Rol del día</th><th>Línea</th><th>Por qué</th></tr></thead>
                <tbody>{noVinieron.map(f => <tr key={f.id}><td>{f.id}</td><td className="bon-nombre">{f.nombre}</td><td>{f.rol || 'Sin rol'}</td><td>{lineaTxt(f.linea)}</td><td><span className="bon-chip mal">{f.motivo || nombreTipo(f.asistencia)}</span></td></tr>)}</tbody>
              </table></div> : <p className="bon-vacio">Todos los de la base vinieron y cobran este día.</p>}
            </details>
          </section>

          <section className="panel">
            <div className="panel-header"><div><h2><i className="fa-solid fa-list-check"></i> Presentismo del {fFecha(fecha, true)}</h2><p>Corrige a mano: elige la novedad o marca la casilla de marcación. Se guarda al cambiarlo. El <b>rol</b> es el de ese día (en temporada cambia mucho).</p></div></div>
            <div className="bon-filtros">
              <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar nombre, código o rol…" value={q} onChange={e => { setQ(e.target.value); setPagina(1); }} /></label>
              <select value={filtro} onChange={e => { setFiltro(e.target.value); setPagina(1); }} aria-label="Filtrar">
                <option value="todos">Todos ({filasDia.length})</option>
                <option value="faltaron">Faltaron ({dia.ausencias})</option>
                <option value="sinmarca">Sin marcación ({dia.sinMarcacion})</option>
                <option value="vinieron">Vinieron ({dia.cobran})</option>
              </select>
            </div>
            <div className="table-wrapper">
              <table className="bon-tabla" data-sin-tarjetas>
                <thead><tr><th>Código</th><th>Nombre</th><th>Rol del día</th><th>Línea</th><th>¿Vino?</th><th>Novedad</th><th title="Aparece en la marcación de horas">Marcó</th><th>Estado</th></tr></thead>
                <tbody>{visibles.slice(0, pagina * POR_PAGINA).map(f => { const dp = D.diaPersona.get(`${fecha}|${f.id}`) || {}; return (
                  <tr key={f.id} className={f.cobra ? '' : 'bon-no-cobra'}>
                    <td>{f.id}</td><td className="bon-nombre">{f.nombre}</td>
                    <td><select disabled={soloLectura} value={dp.rol || ''} onChange={e => guardarCambioDia(ctx, fecha, f.id, { rol: e.target.value || null }, COLS_ROL)} aria-label="Rol del día"><option value="">{dp.rol ? 'Volver al automático' : `${f.rol || 'Sin rol'}${f.rolOrigen === 'pareja' ? ' (por su pareja)' : ''}`}</option>{roles.map(r => <option key={r} value={r}>{r}</option>)}</select></td>
                    <td>{lineaTxt(f.linea)}</td>
                    <td><span className="bon-vino" role="group" aria-label={`¿Vino ${f.nombre}?`}>
                      <button type="button" className={`si ${f.cobra ? 'on' : ''}`} disabled={soloLectura} onClick={() => cambiar(f.id, { asistencia: 'PRESENTE' })}>Sí</button>
                      <button type="button" className={`no ${!f.cobra && f.asistencia !== 'SIN MARCACIÓN' ? 'on' : ''}`} disabled={soloLectura} onClick={() => cambiar(f.id, { asistencia: dp.asistencia && dp.asistencia !== 'PRESENTE' ? dp.asistencia : 'NO' })}>No</button>
                    </span></td>
                    <td><select disabled={soloLectura} className={dp.asistencia && dp.asistencia !== 'PRESENTE' ? 'bon-sel-mal' : ''} value={dp.asistencia || ''} onChange={e => cambiar(f.id, { asistencia: e.target.value || null })} aria-label="Novedad"><option value="">Sin novedad</option>{Object.entries(ASISTENCIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                    <td className="centro"><input type="checkbox" disabled={soloLectura} checked={!!dp.marcacion} onChange={e => cambiar(f.id, { marcacion: e.target.checked })} aria-label="Marcó" /></td>
                    <td>{f.cobra ? <span className="bon-chip bien">Cobra</span> : <span className="bon-chip mal">{f.motivo || nombreTipo(f.asistencia)}</span>}</td>
                  </tr>); })}</tbody>
              </table>
            </div>
            {visibles.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(p => p + 1)}>Mostrar más ({visibles.length - pagina * POR_PAGINA})</button></div>}
            {!visibles.length && <p className="bon-vacio">{filasDia.length ? 'Nadie coincide con el filtro.' : 'No hay personas en la base para este día.'}</p>}
          </section>
        </>
      ) : (
        <>
          <section className="bon-kpis">
            <div className="bon-kpi"><span>Personas en la temporada</span><b>{fmtN(L.resumen.length)}</b><small>{fmtN(L.resumen.filter(s => s.activo).length)} activas · {fmtN(L.resumen.filter(s => !s.activo).length)} retiradas</small></div>
            <div className={`bon-kpi ${conAus ? 'mal' : ''}`}><span>Personas con ausencias</span><b>{fmtN(conAus)}</b><small>{fmtN(totAus)} ausencias en total</small></div>
            <div className="bon-kpi"><span>Inactivas en Personas</span><b>{fmtN(L.resumen.filter(s => s.inactivoApp).length)}</b><small>salen solas desde su fecha</small></div>
            <div className="bon-kpi"><span>Días con ingresos o retiros</span><b>{fmtN(movimientos.length)}</b><small>ver abajo quién y cuándo</small></div>
          </section>

          <section className="panel">
            <div className="panel-header"><div><h2>Día a día: activos, asistencia y movimientos</h2><p>La trazabilidad de quién está, quién vino, quién faltó, quién llegó y quién se fue cada día. Toca un día para verlo.</p></div></div>
            <div className="table-wrapper"><table className="bon-tabla">
              <thead><tr><th>Día</th><th className="num">Activos</th><th className="num">Vinieron</th><th className="num">Faltaron</th><th className="num">Sin marcación</th><th className="num">Llegaron</th><th className="num">Se fueron</th></tr></thead>
              <tbody>{L.porDia.map(d => (
                <tr key={d.fecha} className="bon-fila-clic" onClick={() => elegir(d.fecha)}><td>{fFecha(d.fecha, true)}</td><td className="num">{fmtN(d.personas)}</td><td className="num">{fmtN(d.cobran)}</td>
                  <td className={`num ${d.ausencias ? 'bon-mal' : ''}`}>{fmtN(d.ausencias)}</td><td className="num">{fmtN(d.sinMarcacion)}</td><td className="num">{d.llegan.length ? `+${d.llegan.length}` : '—'}</td><td className="num">{d.seVan.length ? `−${d.seVan.length}` : '—'}</td></tr>))}</tbody>
            </table></div>
          </section>

          {movimientos.length > 0 && (
            <section className="panel">
              <details className="bon-plegable"><summary><i className="fa-solid fa-arrows-rotate"></i> Quién llegó y quién se fue, por fecha ({movimientos.length} días)</summary>
                {movimientos.map(d => (
                  <div key={d.fecha} className="bon-mov"><b>{fFecha(d.fecha, true)}</b>
                    {d.llegan.length > 0 && <p><span className="bon-chip bien">Llegaron</span> {d.llegan.map(id => `${porId.get(id)?.nombre} (${porId.get(id)?.rol || 'sin rol'})`).join(' · ')}</p>}
                    {d.seVan.length > 0 && <p><span className="bon-chip mal">Se fueron</span> {d.seVan.map(id => `${porId.get(id)?.nombre} (${porId.get(id)?.rol || 'sin rol'})`).join(' · ')}</p>}
                  </div>))}
              </details>
            </section>
          )}

          <section className="panel">
            <div className="panel-header"><div><h2>Días trabajados y ausencias por persona</h2><p>Como la hoja «DIAS TRABAJADOS»: A1 = vino y cobra; A0 = vino sin marcación. Ordena por ausencias para ver quiénes más fallan.</p></div></div>
            <div className="bon-filtros">
              <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar nombre, código o rol…" value={q} onChange={e => setQ(e.target.value)} /></label>
              <select value={orden} onChange={e => setOrden(e.target.value)} aria-label="Ordenar"><option value="ausencias">Más ausencias primero</option><option value="vinieron">Más días trabajados</option><option value="nombre">Por nombre</option></select>
            </div>
            <div className="table-wrapper"><table className="bon-tabla">
              <thead><tr><th>Nombre</th><th>Rol</th><th className="num">Días</th><th className="num">Vino (A1)</th><th className="num">Ausencias</th><th className="num">Inc./Lic./Permiso</th><th className="num">Sin marcación (A0)</th><th>Estado</th></tr></thead>
              <tbody>{personas.slice(0, pagina * POR_PAGINA).map(s => (
                <tr key={s.id}><td className="bon-nombre"><b>{s.nombre}</b><small className="bon-origen">{s.id}</small></td><td>{s.rol || '—'}</td><td className="num">{fmtN(s.dias)}</td><td className="num">{fmtN(s.a1)}</td>
                  <td className={`num ${s.aus ? 'bon-mal' : ''}`}>{fmtN(s.aus)}</td><td className="num">{fmtN(s.otras)}</td><td className="num">{fmtN(s.sinMarca)}</td>
                  <td>{s.activo ? <span className="bon-chip bien">Activo</span> : <span className="bon-chip mal">{s.retiro ? `Retiro ${fFecha(s.retiro, true)}` : 'Inactivo'}{s.retiroOrigen === 'personas' ? ' · Personas' : ''}</span>}</td></tr>))}</tbody>
            </table></div>
            {personas.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(p => p + 1)}>Mostrar más ({personas.length - pagina * POR_PAGINA})</button></div>}
          </section>
        </>
      )}
    </div>
  );
}
