import { useEffect, useMemo, useState } from 'react';
import { guardarDia, guardarDiaLineas, guardarDiaPersona } from '../../lib/bonificaciones/datos';
import { clave } from '../../lib/bonificaciones/calculo';
import { ASISTENCIAS } from '../../lib/bonificaciones/parametros';
import { avisar } from '../../lib/avisos';
import { iniciarTarea } from '../../lib/actualizacionApp';
import CargaArchivoBon from './CargaArchivoBon';
import { estadoDia } from './ResumenBon';
import { fmt$, fmtN, fmtPct, fFecha, numONull, lineaTxt, valorRend, FUENTE_CORTA } from './util';

const COLS_DP = ['asistencia', 'marcacion', 'horas', 'calidad', 'rol', 'linea', 'rend', 'nota'];
const POR_PAGINA = 60;

export default function DiaBon({ D, L, t, actualizar, soloLectura, fechaDia, setFechaDia }) {
  const fecha = L.fechas.includes(fechaDia) ? fechaDia : L.fechas.at(-1);
  const diaInfo = L.porDia.find(d => d.fecha === fecha);
  const usaLineas = useMemo(() => [...new Set([...L.lineas, ...L.filas.filter(x => x.linea != null).map(x => x.linea)])].sort((a, b) => a - b), [L]);
  const fuentes = useMemo(() => new Set(L.filas.map(x => x.fuente)), [L]);
  const params = { ...D.params, _usaEmpaque: fuentes.has('empaque'), _usaGeneral: fuentes.has('general') };
  const lineasEnJuego = [...new Set(L.filas.filter(x => (x.fuente === 'linea' || x.fuente === 'formadores') && x.linea != null).map(x => x.linea))];

  // ----- Datos generales y líneas (formulario del día) -----
  const [form, setForm] = useState(null), [guardando, setGuardando] = useState(false), [verForm, setVerForm] = useState(false);
  useEffect(() => {
    if (!fecha) return;
    const d = D.dia.get(fecha) || {};
    const lin = {};
    for (const n of usaLineas) { const x = D.diaLinea.get(clave(fecha, n)) || {}; lin[n] = { meta: x.meta ?? '', dato: x.dato ?? '', meta_formadores: x.meta_formadores ?? '', dato_formadores: x.dato_formadores ?? '' }; }
    setForm({ meta_global: d.meta_global ?? '', dato_global: d.dato_global ?? '', empaque_meta: d.empaque_meta ?? '', empaque_cajas: d.empaque_cajas ?? '', rend_general: d.rend_general ?? '', lin });
  }, [fecha, D.dia, D.diaLinea, usaLineas]);
  const sucio = useMemo(() => {
    if (!form || !fecha) return false;
    const d = D.dia.get(fecha) || {};
    for (const k of ['meta_global', 'dato_global', 'empaque_meta', 'empaque_cajas', 'rend_general']) if (numONull(form[k]) !== (d[k] ?? null)) return true;
    for (const n of usaLineas) { const x = D.diaLinea.get(clave(fecha, n)) || {}; for (const k of ['meta', 'dato', 'meta_formadores', 'dato_formadores']) if (numONull(form.lin[n]?.[k]) !== (x[k] ?? null)) return true; }
    return false;
  }, [form, fecha, D.dia, D.diaLinea, usaLineas]);
  async function guardarFormulario() {
    const neg = Object.values(form).some(v => typeof v !== 'object' && numONull(v) != null && numONull(v) < 0) || Object.values(form.lin).some(l => Object.values(l).some(v => numONull(v) != null && numONull(v) < 0));
    if (neg) { avisar('Hay números negativos: revísalos.', 'error'); return; }
    setGuardando(true); const liberar = iniciarTarea();
    try {
      const gen = { meta_global: numONull(form.meta_global), dato_global: numONull(form.dato_global), empaque_meta: numONull(form.empaque_meta), empaque_cajas: numONull(form.empaque_cajas), rend_general: numONull(form.rend_general) };
      for (const k of ['meta_global', 'dato_global']) if (gen[k] != null) gen[k] = Math.round(gen[k]);
      const filas = usaLineas.map(n => ({ fecha, linea: n, meta: numONull(form.lin[n]?.meta), dato: numONull(form.lin[n]?.dato), meta_formadores: numONull(form.lin[n]?.meta_formadores), dato_formadores: numONull(form.lin[n]?.dato_formadores) }))
        .map(f => ({ ...f, meta: f.meta != null ? Math.round(f.meta) : null, dato: f.dato != null ? Math.round(f.dato) : null, meta_formadores: f.meta_formadores != null ? Math.round(f.meta_formadores) : null, dato_formadores: f.dato_formadores != null ? Math.round(f.dato_formadores) : null }));
      await guardarDia(t.id, fecha, gen);
      if (filas.length) await guardarDiaLineas(t.id, filas);
      actualizar(prev => {
        const dia = new Map(prev.dia).set(fecha, { ...(prev.dia.get(fecha) || {}), temporada_id: t.id, fecha, ...gen });
        const dl = new Map(prev.diaLinea); for (const f of filas) dl.set(clave(fecha, f.linea), { temporada_id: t.id, ...f });
        return { ...prev, dia, diaLinea: dl };
      });
      avisar(`Datos del ${fFecha(fecha, true)} guardados.`);
    } catch (e) { avisar(e.message || 'No se pudo guardar.', 'error'); }
    finally { setGuardando(false); liberar(); }
  }

  // ----- Personas del día -----
  const [q, setQ] = useState(''), [filtro, setFiltro] = useState('todos'), [pagina, setPagina] = useState(1);
  useEffect(() => setPagina(1), [q, filtro, fecha]);
  const filasDia = useMemo(() => L.filas.filter(f => f.fecha === fecha), [L, fecha]);
  const visibles = useMemo(() => {
    const t2 = q.trim().toUpperCase();
    return filasDia.filter(f => (!t2 || f.nombre.toUpperCase().includes(t2) || String(f.id).includes(t2) || (f.rol || '').includes(t2))
      && (filtro === 'todos' || (filtro === 'revisar' && f.revisar.length) || (filtro === 'nocobran' && !f.cobra) || (filtro === 'sinmarca' && !f.marcacion) || (filtro === 'sincalidad' && D.diaPersona.get(clave(fecha, f.id))?.calidad == null)));
  }, [filasDia, q, filtro, fecha, D.diaPersona]);
  const roles = useMemo(() => Object.keys(D.params.roles).sort(), [D.params.roles]);

  async function cambiarPersona(id, cambios) {
    const k = clave(fecha, id), previo = D.diaPersona.get(k) || { fecha, colaborador_id: id };
    const fila = { ...previo, ...cambios, fecha, colaborador_id: id };
    actualizar(prev => ({ ...prev, diaPersona: new Map(prev.diaPersona).set(k, fila) }));
    try { await guardarDiaPersona(t.id, [fila], COLS_DP); }
    catch (e) { actualizar(prev => ({ ...prev, diaPersona: new Map(prev.diaPersona).set(k, previo) })); avisar(e.message || 'No se pudo guardar el cambio.', 'error'); }
  }
  async function todosPresentes() {
    const sin = filasDia.filter(f => !f.marcacion && !D.diaPersona.get(clave(fecha, f.id))?.asistencia);
    if (!sin.length) { avisar('Todos los de este día ya tienen marcación o una novedad.'); return; }
    if (!confirm(`¿Marcar como presentes (con marcación) a las ${sin.length} personas de este día que no tienen marcación ni novedad?\n\nÚsalo solo si ese día no hubo archivo de marcación y sabes que todos vinieron; las ausencias se marcan aparte.`)) return;
    const liberar = iniciarTarea();
    try {
      const filas = sin.map(f => ({ ...(D.diaPersona.get(clave(fecha, f.id)) || {}), fecha, colaborador_id: f.id, marcacion: true }));
      await guardarDiaPersona(t.id, filas, COLS_DP);
      actualizar(prev => { const m = new Map(prev.diaPersona); for (const f of filas) m.set(clave(fecha, f.colaborador_id), f); return { ...prev, diaPersona: m }; });
      avisar(`${sin.length} personas marcadas como presentes el ${fFecha(fecha, true)}.`);
    } catch (e) { avisar(e.message || 'No se pudo guardar.', 'error'); } finally { liberar(); }
  }

  if (!fecha) return <div className="panel"><p className="bon-vacio">La temporada empieza el {fFecha(t.inicio)}; todavía no hay días que mostrar.</p></div>;
  const est = estadoDia(diaInfo, params, lineasEnJuego);
  const i = L.fechas.indexOf(fecha);
  const ph = v => (v == null ? '' : String(Math.round(v * 100) / 100));

  return (
    <div className="bon-dia">
      <div className="bon-dias" role="tablist" aria-label="Días de la temporada">
        <button className="btn btn-secondary btn-sm" disabled={i <= 0} onClick={() => setFechaDia(L.fechas[i - 1])} aria-label="Día anterior"><i className="fa-solid fa-chevron-left"></i></button>
        <div className="bon-dias-lista">
          {L.porDia.map(d => { const e = estadoDia(d, params, lineasEnJuego); return (
            <button key={d.fecha} role="tab" aria-selected={d.fecha === fecha} className={`bon-chip-dia ${d.fecha === fecha ? 'activo' : ''} ${e.completo ? 'ok' : 'falta'}`} onClick={() => setFechaDia(d.fecha)} title={e.falta.length ? 'Falta: ' + e.falta.join(', ') : 'Completo'}>
              <small>{fFecha(d.fecha, true).split(' ')[0]}</small><b>{Number(d.fecha.slice(8))}</b></button>); })}
        </div>
        <button className="btn btn-secondary btn-sm" disabled={i >= L.fechas.length - 1} onClick={() => setFechaDia(L.fechas[i + 1])} aria-label="Día siguiente"><i className="fa-solid fa-chevron-right"></i></button>
      </div>

      <section className={`panel bon-estado-dia ${est.completo ? 'ok' : 'falta'}`}>
        <div><h2>{fFecha(fecha, true)} {fecha.slice(0, 4)}</h2>
          <p>{est.completo ? <><i className="fa-solid fa-circle-check"></i> Día completo.</> : <><i className="fa-solid fa-triangle-exclamation"></i> Falta: {est.falta.join(' · ')}.</>}</p></div>
        <div className="bon-estado-cifras"><span><b>{fmt$(diaInfo.total)}</b> del día</span><span><b>{fmtN(diaInfo.cobran)}</b> de {fmtN(diaInfo.personas)} cobran</span><span><b>{fmtN(diaInfo.marcaciones)}</b> con marcación</span><span><b>{fmt$(diaInfo.metaGlobal)}</b> meta global por persona</span></div>
      </section>

      {form && (
        <section className="panel">
          <div className="panel-header"><div><h2><i className="fa-solid fa-bullseye"></i> Metas y ejecutado del día</h2><p>Lo que está en gris ya lo trae la app; escribe encima solo si hay que corregirlo.</p></div></div>
          <div className="bon-form-grid">
            <fieldset><legend>Rendimiento global (toda la poscosecha)</legend>
              <label>Meta de tallos<input type="number" min="0" inputMode="numeric" disabled={soloLectura} value={form.meta_global} placeholder={ph(D.app.metaDia.get(fecha))} onChange={e => setForm({ ...form, meta_global: e.target.value })} /><small>{D.dia.get(fecha)?.meta_global != null ? 'confirmada' : D.app.metaDia.get(fecha) != null ? 'gris = meta del día en Rendimientos (sugerida)' : 'sin dato'}</small></label>
              <label>Tallos ejecutados<input type="number" min="0" inputMode="numeric" disabled={soloLectura} value={form.dato_global} placeholder={ph(D.app.clasifDia.get(fecha))} onChange={e => setForm({ ...form, dato_global: e.target.value })} /><small>{D.dia.get(fecha)?.dato_global != null ? 'confirmado' : D.app.clasifDia.get(fecha) != null ? 'gris = suma de Clasificación (sugerida)' : 'sin dato'}</small></label>
              {!soloLectura && (form.meta_global === '' || form.dato_global === '') && (D.app.metaDia.get(fecha) != null || D.app.clasifDia.get(fecha) != null) && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({ ...form, meta_global: form.meta_global === '' ? (D.app.metaDia.get(fecha) ?? '') : form.meta_global, dato_global: form.dato_global === '' ? (D.app.clasifDia.get(fecha) ?? '') : form.dato_global })}><i className="fa-solid fa-check"></i> Usar lo sugerido (revísalo y guarda)</button>}
              <p className="bon-resultado">{diaInfo.metaG != null && diaInfo.datoG != null ? <>{diaInfo.datoG >= diaInfo.metaG ? `+${fmtN(diaInfo.datoG - diaInfo.metaG)} tallos sobre la meta → ` : `${fmtN(diaInfo.datoG - diaInfo.metaG)} tallos bajo la meta → `}<b>{fmt$(diaInfo.metaGlobal)}</b> a cada persona que vino</> : 'Escribe (o confirma) la meta y el ejecutado global: con ellos se calcula la meta global. Mientras falten, no se paga.'}</p>
            </fieldset>
            <fieldset><legend>Empaque</legend>
              <label>Meta de cajas<input type="number" min="0" step="0.01" disabled={soloLectura} value={form.empaque_meta} placeholder={ph(diaInfo.metaG ? diaInfo.metaG / D.params.empaque_divisor : null)} onChange={e => setForm({ ...form, empaque_meta: e.target.value })} /><small>{D.dia.get(fecha)?.empaque_meta != null ? 'escrita a mano' : `meta global ÷ ${fmtN(D.params.empaque_divisor)}`}</small></label>
              <label>Cajas empacadas<input type="number" min="0" step="0.01" disabled={soloLectura} value={form.empaque_cajas} onChange={e => setForm({ ...form, empaque_cajas: e.target.value })} /></label>
              <p className="bon-resultado">Cumplimiento: <b>{fmtPct(diaInfo.empPct)}</b></p>
            </fieldset>
            <fieldset><legend>Rendimiento general</legend>
              <label>Rendimiento general del día<input type="number" min="0" step="0.01" disabled={soloLectura} value={form.rend_general} onChange={e => setForm({ ...form, rend_general: e.target.value })} /><small>para recepción, verdes, nacional… (paquetes 9 y 10)</small></label>
            </fieldset>
          </div>
          <div className="table-wrapper">
            <table className="bon-tabla bon-lineas">
              <thead><tr><th>Línea</th><th className="num">Meta (tallos)</th><th className="num">Ejecutado</th><th className="num">Cumplimiento</th><th className="num">Personas</th></tr></thead>
              <tbody>{usaLineas.map(n => { const L2 = diaInfo.lineas[n] || {}; const datoApp = D.app.clasif.get(clave(fecha, n)); return (
                <tr key={n}><td>{lineaTxt(n)}</td>
                  <td className="num"><input type="number" min="0" disabled={soloLectura} value={form.lin[n]?.meta ?? ''} onChange={e => setForm({ ...form, lin: { ...form.lin, [n]: { ...form.lin[n], meta: e.target.value } } })} aria-label={`Meta ${lineaTxt(n)}`} /></td>
                  <td className="num"><input type="number" min="0" disabled={soloLectura} value={form.lin[n]?.dato ?? ''} placeholder={datoApp != null ? String(datoApp) : ''} onChange={e => setForm({ ...form, lin: { ...form.lin, [n]: { ...form.lin[n], dato: e.target.value } } })} aria-label={`Ejecutado ${lineaTxt(n)}`} />{form.lin[n]?.dato === '' && datoApp != null && <small className="bon-origen">Clasificación</small>}</td>
                  <td className={`num ${L2.pct == null ? '' : L2.pct >= 1 ? 'bon-bien' : L2.pct < 0.4 ? 'bon-mal' : ''}`}>{fmtPct(L2.pct)}</td>
                  <td className="num">{fmtN(filasDia.filter(f => f.linea === n).length)}</td></tr>); })}
              </tbody>
            </table>
          </div>
          <details className="bon-plegable" open={verForm} onToggle={e => setVerForm(e.currentTarget.open)}>
            <summary>Evaluación de formadores: meta y ejecutado propios (solo si son distintos a los de la línea)</summary>
            <div className="table-wrapper"><table className="bon-tabla bon-lineas"><thead><tr><th>Línea</th><th className="num">Meta formadores</th><th className="num">Ejecutado formadores</th><th className="num">Cumplimiento</th></tr></thead>
              <tbody>{usaLineas.map(n => (
                <tr key={n}><td>{lineaTxt(n)}</td>
                  <td className="num"><input type="number" min="0" disabled={soloLectura} value={form.lin[n]?.meta_formadores ?? ''} placeholder={form.lin[n]?.meta || ''} onChange={e => setForm({ ...form, lin: { ...form.lin, [n]: { ...form.lin[n], meta_formadores: e.target.value } } })} /></td>
                  <td className="num"><input type="number" min="0" disabled={soloLectura} value={form.lin[n]?.dato_formadores ?? ''} placeholder={form.lin[n]?.dato || ''} onChange={e => setForm({ ...form, lin: { ...form.lin, [n]: { ...form.lin[n], dato_formadores: e.target.value } } })} /></td>
                  <td className="num">{fmtPct(diaInfo.lineas[n]?.pctF)}</td></tr>))}</tbody></table></div>
          </details>
          {!soloLectura && <div className="bon-acciones"><button className="btn btn-primary" disabled={!sucio || guardando} onClick={guardarFormulario}>{guardando ? <><i className="fa-solid fa-spinner fa-spin"></i> Guardando…</> : <><i className="fa-solid fa-floppy-disk"></i> Guardar datos del día</>}</button>{sucio && <small className="bon-sucio">Hay cambios sin guardar</small>}</div>}
        </section>
      )}

      {!soloLectura && (
        <section className="panel">
          <div className="panel-header"><div><h2><i className="fa-solid fa-file-import"></i> Archivos del día (o de varios días)</h2><p>Los mismos Excel que ya usan. Si traen varios días, se guardan todos de una vez.</p></div></div>
          <div className="bon-cargas">
            {['marcacion', 'ausencias', 'calidad', 'extras'].map(k => <CargaArchivoBon key={k} tipo={k} D={D} t={t} actualizar={actualizar} fechaPlantilla={fecha} />)}
          </div>
          <div className="bon-acciones"><button className="btn btn-secondary btn-sm" onClick={todosPresentes}><i className="fa-solid fa-user-check"></i> Marcar presentes a quienes no tienen marcación ni novedad</button></div>
        </section>
      )}

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-users"></i> Personas del {fFecha(fecha, true)}</h2><p>Corrige aquí cualquier caso: se guarda solo al cambiarlo.</p></div></div>
        <div className="bon-filtros">
          <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar nombre, código o rol…" value={q} onChange={e => setQ(e.target.value)} /></label>
          <select value={filtro} onChange={e => setFiltro(e.target.value)} aria-label="Filtrar">
            <option value="todos">Todos ({filasDia.length})</option>
            <option value="revisar">Por revisar ({filasDia.filter(f => f.revisar.length).length})</option>
            <option value="nocobran">No cobran ({filasDia.filter(f => !f.cobra).length})</option>
            <option value="sinmarca">Sin marcación ({filasDia.filter(f => !f.marcacion).length})</option>
            <option value="sincalidad">Sin dato de calidad</option>
          </select>
        </div>
        <div className="table-wrapper">
          <table className="bon-tabla bon-personas-dia bon-movil" data-sin-tarjetas>
            <thead><tr><th>Código</th><th>Nombre</th><th className="num">$ del día</th><th>Rol del día</th><th>Línea</th><th>Asistencia</th><th title="Aparece en la marcación de horas">Marca</th><th className="num">Calidad %</th><th className="num">Rend.</th></tr></thead>
            <tbody>
              {visibles.slice(0, pagina * POR_PAGINA).map(f => { const dp = D.diaPersona.get(clave(fecha, f.id)) || {}; return (
                <tr key={f.id} className={f.cobra ? '' : 'bon-no-cobra'}>
                  <td>{f.id}</td>
                  <td className="bon-nombre">{f.nombre}{f.rol === 'CLASIFICADOR' && f.parejaNombre && <small className="bon-origen">pareja: {f.parejaNombre}</small>}{f.rol === 'BONCHADOR' && f.clasificadores.length > 0 && <small className="bon-origen">con clasificador</small>}{f.revisar.length > 0 && <span className="bon-alerta" title={f.revisar.join(' · ')}><i className="fa-solid fa-triangle-exclamation"></i></span>}</td>
                  <td className="num"><b>{fmt$(f.total)}</b>{!f.cobra && <small className="bon-origen">{f.motivo}</small>}</td>
                  <td><select disabled={soloLectura} value={dp.rol || ''} onChange={e => cambiarPersona(f.id, { rol: e.target.value || null })} aria-label="Rol del día"><option value="">{dp.rol ? 'Volver al automático' : `${f.rol || 'Sin rol'} (${f.rolOrigen === 'pareja' ? 'por su pareja' : 'base'})`}</option>{roles.map(r => <option key={r} value={r}>{r}</option>)}</select></td>
                  <td><select disabled={soloLectura} value={dp.linea ?? ''} onChange={e => cambiarPersona(f.id, { linea: e.target.value === '' ? null : Number(e.target.value) })} aria-label="Línea del día"><option value="">{dp.linea != null ? 'Volver a la del día' : lineaTxt(f.linea)}</option>{[...new Set([1, 2, 3, 4, ...usaLineas])].sort((a, b) => a - b).map(n => <option key={n} value={n}>Línea {n}</option>)}</select></td>
                  <td><select disabled={soloLectura} className={dp.asistencia && dp.asistencia !== 'PRESENTE' ? 'bon-sel-mal' : ''} value={dp.asistencia || ''} onChange={e => cambiarPersona(f.id, { asistencia: e.target.value || null })} aria-label="Asistencia"><option value="">Sin novedad</option>{Object.entries(ASISTENCIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                  <td className="centro"><input type="checkbox" disabled={soloLectura} checked={!!dp.marcacion} onChange={e => cambiarPersona(f.id, { marcacion: e.target.checked })} aria-label="Marcación" /></td>
                  <td className="num"><input className="bon-in-corto" type="number" min="0" max="100" step="0.1" disabled={soloLectura} defaultValue={dp.calidad != null ? Math.round(dp.calidad * 1000) / 10 : ''} placeholder={String(Math.round(D.params.calidad_sin_dato * 100))} key={`c${fecha}${f.id}${dp.calidad}`}
                    onBlur={e => { const v = numONull(e.target.value); const n = v == null ? null : Math.min(1, Math.max(0, v / 100)); if (n !== (dp.calidad ?? null)) cambiarPersona(f.id, { calidad: n }); }} aria-label="Calidad %" /></td>
                  <td className="num" title={`${FUENTE_CORTA[f.fuente] || ''} · ${f.rendOrigen}`}>
                    {f.fuente === 'individual'
                      ? <input className="bon-in-corto" type="number" min="0" disabled={soloLectura} defaultValue={dp.rend ?? ''} placeholder={f.rendValor != null && dp.rend == null ? String(f.rendValor) : ''} key={`r${fecha}${f.id}${dp.rend}`}
                          onBlur={e => { const v = numONull(e.target.value); if (v !== (dp.rend ?? null)) cambiarPersona(f.id, { rend: v }); }} aria-label="Rendimiento (corregir)" />
                      : <span>{valorRend(f)}</span>}
                    <small className="bon-origen">{f.rendOrigen}</small></td>
                </tr>); })}
            </tbody>
          </table>
        </div>
        {visibles.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(p => p + 1)}>Mostrar más ({visibles.length - pagina * POR_PAGINA} restantes)</button></div>}
        {!visibles.length && <p className="bon-vacio">{filasDia.length ? 'Nadie coincide con el filtro.' : 'No hay personas en la base de la temporada para este día.'}</p>}
      </section>
    </div>
  );
}
