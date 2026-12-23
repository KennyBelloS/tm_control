import { useMemo, useState } from 'react';
import { fCorta, fDesv, pctTono, guardarDia, borrarDia } from '../../lib/formacion';
import { LABORES, FLORES, LISTAS, GRUPOS_LISTA, TEMA, temasDelDia } from '../../lib/formacionContenido';
import { mesaVisible } from '../../lib/mesa';
import { contienePalabras } from '../../lib/personasUtil';
import { avisar } from '../../lib/avisos';
import { asignarClasificador, listarParesDia, quitarPar } from '../../lib/clasificadores';
import { useAtrasCierra } from '../../lib/atrasCierra';

const ROLES_BITACORA = ['administrador', 'ingeniero', 'digitador', 'supervisor', 'formador'];
/** Quién llena la bitácora: lo mismo que el servidor (api/bonificaciones.js → BITACORA_EDITAN). */
export function puedeBitacora(s) {
  if (!s) return false;
  if (s.rol === 'administrador' || s.edicion === 'editar') return true;
  return s.edicion !== 'ver' && ROLES_BITACORA.includes(s.rol);
}

/**
 * v1.58.0 · BITÁCORA DÍA A DÍA de una persona en formación: desde el día que llegó, qué hizo (bonchó / clasificó / inducción / dojo),
 * con qué flor (nacional o exportación), con qué CÓDIGO trabajó (el suyo o uno temporal), su rendimiento y devoluciones, la ayuda frecuente y notas.
 */
export default function BitacoraForm({ a, ctx }) {
  const [editando, setEditando] = useState(null);       // fecha del día que se edita
  const puede = puedeBitacora(ctx.sesion);
  const dia = editando ? a.dias.find(d => d.fecha === editando) : null;
  return (
    <section className="fo-bit">
      <h3><i className="fa-solid fa-book-open"></i> Bitácora día a día</h3>
      {ctx.sinBitacora && <p className="alert warning" style={{ fontSize: 13 }}><i className="fa-solid fa-triangle-exclamation"></i> Para llenar la bitácora falta correr <b>supabase/formacion_bitacora_bonificaciones.sql</b> en la base de <b>BONIFICACIONES</b>.</p>}
      <div className="fo-comp-caja"><table className="fo-comp fo-dias fo-bit-tabla">
        <thead><tr><th>Día</th><th>Fecha</th><th>Hizo</th><th>Flor</th><th>Código</th><th>t/h</th><th>Esperado</th><th title="Rendimiento menos lo esperado (t/h)">Desv.</th><th>%</th>{ctx.hayDevoluciones && <th>Devol.</th>}<th>AF</th><th>Nota</th>{puede && <th></th>}</tr></thead>
        <tbody>{a.dias.map(d => {
          const b = d.bitacora;
          return <tr key={d.n} className={d.futuro || d.cerrado ? 'fo-futuro' : ''}>
            <th scope="row">D{d.n}</th><td>{fCorta(d.fecha)}</td>
            <td>{d.falta ? <span className="fo-chip fo-chip-mal">Faltó</span> : b ? (LABORES[b.labor || a.f.proceso] || '—') : d.rend != null ? LABORES[a.f.proceso] : d.sinRegistro ? <span className="fo-chip fo-chip-mal">Sin registro</span> : ''}</td>
            <td>{d.flor ? <span className={`fo-chip fo-chip-${d.flor}`}>{d.flor === 'nacional' ? 'Nacional' : 'Exportación'}</span> : ''}{d.flor && !b?.flor && <small className="fo-auto" title="Deducida: con rendimiento = exportación; asistió sin rendimiento = nacional"> auto</small>}</td>
            <td>{d.pareja ? <span className="fo-prestado fo-pareja" title={`En pareja con ${d.pareja.nombre}: el rendimiento y las devoluciones de este día son los del bonchador`}><i className="fa-solid fa-people-arrows"></i> pareja<small> {d.pareja.nombre}</small>{d.rend == null && !d.futuro ? <small> · sin dato del bonchador</small> : null}</span>
              : d.prestado ? <span className="fo-prestado" title={`El rendimiento de este día sale del código ${d.prestado.codigo || d.prestado.id} (${d.prestado.nombre})`}><i className="fa-solid fa-arrows-left-right"></i> {d.prestado.codigo || d.prestado.id}<small> {d.prestado.nombre}</small></span>
              : d.codigoSinDatos ? <span className="fo-prestado fo-prestado-sin" title="Ese código no tiene rendimiento cargado ese día"><i className="fa-solid fa-arrows-left-right"></i> {d.codigoSinDatos.codigo || d.codigoSinDatos.id}<small> sin datos ese día</small></span>
              : d.rend != null ? <small>propio</small> : b && b.asistio !== false && !b.codigo_temporal ? <small>sin código</small> : ''}</td>
            <td className="fo-num"><b>{d.rend ?? ''}</b>{d.manual && <small> manual</small>}</td>
            <td className="fo-num">{d.esperado ?? '—'}</td>
            <td className={`fo-num fo-desv ${d.desv == null ? '' : d.desv >= 0 ? 'mas' : 'menos'}`}>{fDesv(d.desv)}</td>
            <td className={`fo-num fo-t-${d.pct != null ? pctTono(d.pct) : 'sin'}`}>{d.pct != null ? `${d.pct} %` : '—'}</td>
            {ctx.hayDevoluciones && <td className="fo-num">{d.rend != null || d.prestado ? (d.dev ?? '—') : '—'}</td>}
            <td className="fo-num">{d.af != null ? <span className={`fo-t-${d.af >= 90 ? 'en_camino' : d.af >= 80 ? 'atencion' : 'riesgo'}`}>{d.af} %</span> : '—'}</td>
            <td className="fo-bit-nota">{b?.nota || ''}{Array.isArray(b?.temas) && b.temas.length > 0 && <small className="fo-bit-temas">{b.temas.map(k => TEMA[k]?.t || k).join(' · ')}</small>}</td>
            {puede && <td>{!d.futuro && !d.cerrado && <button className="btn-secondary fo-bit-btn" onClick={() => setEditando(d.fecha)} aria-label={`Anotar el día ${d.n}`}><i className={`fa-solid ${b ? 'fa-pen' : 'fa-plus'}`}></i></button>}</td>}
          </tr>;
        })}</tbody>
      </table></div>
      <p className="fo-nota-graf"><span><b>Pareja</b> (clasificación): el día que trabaja con un bonchador, cuenta el rendimiento y las devoluciones de ese bonchador; la pareja se guarda en la misma tabla de Líneas (no se pierde). Con <b>código temporal</b>, el rendimiento y las devoluciones de ese código en ese día se le cuentan a esta persona (solo en Formación). Flor <b>auto</b>: con rendimiento = exportación; asistió sin rendimiento = nacional. AF = conformidad de la ayuda frecuente = (muestra − defectos) ÷ muestra.</span></p>
      {dia && <EditorDia a={a} d={dia} ctx={ctx} onCerrar={() => setEditando(null)} />}
    </section>
  );
}

function EditorDia({ a, d, ctx, onCerrar }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const b = d.bitacora || {};
  const [r, setR] = useState({
    asistio: b.asistio !== false, labor: b.labor || a.f.proceso, flor: b.flor || '', codigo_temporal: b.codigo_temporal || '', codigo_persona_id: b.codigo_persona_id || null,
    temas: Array.isArray(b.temas) ? b.temas : [], af_muestra: b.af_muestra ?? '', af_defectos: b.af_defectos ?? '', af_items: Array.isArray(b.af_items) ? b.af_items : [], nota: b.nota || '',
  });
  const [guardando, setGuardando] = useState(false);
  // v1.67.0 · PAREJA del día (clasificador → bonchador): se guarda en asignaciones_clasificador, la misma tabla de Líneas y del TIC
  const [pareja, setPareja] = useState({ q: '', id: d.pareja?.id ?? null });
  const set = (k, v) => setR(x => ({ ...x, [k]: v }));
  const lista = LISTAS[r.labor === 'clasificacion' ? 'clasificacion' : 'boncheo'];
  const sugeridos = temasDelDia(d.n, a.n);
  const persona = a.persona;

  // código temporal: por mesa (código), Emp.Cod / ID o nombre; nunca la misma persona en formación
  const candidatos = useMemo(() => {
    const q = String(r.codigo_temporal || '').trim(); if (!q) return [];
    const otros = ctx.personas.filter(p => Number(p.id) !== Number(persona.id));
    if (/^\d+$/.test(q)) {
      const porMesa = otros.filter(p => mesaVisible(p.mesa) === Number(q)), porId = otros.filter(p => String(p.id) === q || String(p.codigo_empleado ?? '') === q);
      return [...porMesa.sort((x, y) => (y.activo !== false) - (x.activo !== false)), ...porId.filter(p => !porMesa.includes(p))].slice(0, 6);
    }
    return otros.filter(p => contienePalabras(p.nombre, q)).slice(0, 6);
  }, [r.codigo_temporal, ctx.personas, persona.id]);
  const candPareja = useMemo(() => {
    const q = pareja.q.trim(); if (!q) return [];
    const otros = ctx.personas.filter(p => Number(p.id) !== Number(persona.id) && p.activo !== false);
    if (/^\d+$/.test(q)) return otros.filter(p => mesaVisible(p.mesa) === Number(q) || String(p.id) === q || String(p.codigo_empleado ?? '') === q).slice(0, 6);
    return otros.filter(p => contienePalabras(p.nombre, q)).slice(0, 6);
  }, [pareja.q, ctx.personas, persona.id]);
  const parejaElegida = pareja.id != null ? (ctx.personas.find(p => Number(p.id) === Number(pareja.id)) || { id: pareja.id, nombre: d.pareja?.nombre || `ID ${pareja.id}` }) : null;
  const guardarPareja = async () => {
    const antes = d.pareja?.id ?? null, ahora = pareja.id ?? null;
    if (antes === ahora || (r.labor !== 'clasificacion' && ahora == null && antes == null)) return null;
    if (ahora != null) { await asignarClasificador({ fecha: d.fecha, clasificadorId: Number(persona.id), bonchadorId: Number(ahora) }); return `pareja con ${parejaElegida?.nombre}`; }
    const { pares } = await listarParesDia(d.fecha); const fila = pares.find(x => Number(x.clasificador_id) === Number(persona.id));
    if (fila) await quitarPar(fila.id);
    return 'sin pareja';
  };
  const elegido = r.codigo_persona_id ? ctx.personas.find(p => Number(p.id) === Number(r.codigo_persona_id)) : null;
  const conf = Number(r.af_muestra) > 0 && r.af_defectos !== '' ? Math.round((Number(r.af_muestra) - Number(r.af_defectos)) / Number(r.af_muestra) * 100) : null;

  const guardar = async () => {
    if (r.codigo_temporal && !r.codigo_persona_id) { avisar('Elige de la lista de quién es el código temporal (o bórralo).', 'error'); return; }
    setGuardando(true);
    try {
      await guardarDia({ ...r, formacion_id: a.f.id, fecha: d.fecha });
      let extra = '';
      try { const t = await guardarPareja(); if (t) extra = ` y ${t}`; }
      catch (e) { avisar(`El día quedó anotado, pero la pareja no se pudo guardar: ${/permission|policy|42501|row-level/i.test(e?.message || '') ? 'tu usuario no puede cambiar parejas (se asignan en Líneas)' : e.message}.`, 'error'); }
      avisar(`${persona.nombre}: día ${d.n} anotado${extra}.`); onCerrar(); await ctx.recargar();
    }
    catch (e) { avisar(e.message, 'error'); } finally { setGuardando(false); }
  };
  const quitar = async () => {
    if (!window.confirm(`¿Quitar lo anotado el día ${d.n}? (queda en la papelera)`)) return;
    setGuardando(true);
    try { await borrarDia(a.f.id, d.fecha); avisar('Día quitado.'); onCerrar(); await ctx.recargar(); } catch (e) { avisar(e.message, 'error'); } finally { setGuardando(false); }
  };

  return (
    <div className="fo-ed-dia" role="dialog" aria-label={`Día ${d.n} de ${persona.nombre}`}>
      <header><h4>Día {d.n} · {fCorta(d.fecha)}</h4><button className="fo-x" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button></header>
      <div className="fo-ed-grid">
        <label><span>¿Vino?</span><select value={r.asistio ? 'si' : 'no'} onChange={e => set('asistio', e.target.value === 'si')}><option value="si">Sí, asistió</option><option value="no">No vino (falta)</option></select></label>
        {r.asistio && <label><span>¿Qué hizo?</span><select value={r.labor} onChange={e => set('labor', e.target.value)}>{Object.entries(LABORES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>}
        {r.asistio && ['boncheo', 'clasificacion'].includes(r.labor) && <label><span>Flor</span><select value={r.flor} onChange={e => set('flor', e.target.value)}><option value="">Automática (con rendimiento = exportación)</option>{Object.entries(FLORES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>}
      </div>
      {r.asistio && ['boncheo', 'clasificacion'].includes(r.labor) && <div className="fo-ed-codigo">
        <label><span>Código temporal (si trabajó con el código de otra persona)</span>
          <input value={r.codigo_temporal} inputMode="numeric" placeholder="Código (mesa), Emp.Cod o nombre — vacío = su propio código o sin código" onChange={e => setR(x => ({ ...x, codigo_temporal: e.target.value, codigo_persona_id: null }))} /></label>
        {elegido ? <p className="fo-ed-cod-ok"><i className="fa-solid fa-circle-check"></i> Código de <b>{elegido.nombre}</b> (Emp.Cod {elegido.id}{mesaVisible(elegido.mesa) != null ? ` · mesa ${mesaVisible(elegido.mesa)}` : ''}). Su rendimiento y devoluciones de este día pasan a {persona.nombre} solo en Formación. <button type="button" className="fo-link" onClick={() => setR(x => ({ ...x, codigo_persona_id: null }))}>cambiar</button></p>
          : r.codigo_temporal ? (candidatos.length ? <ul className="fo-ed-cod-lista">{candidatos.map(p => <li key={p.id}><button type="button" onClick={() => setR(x => ({ ...x, codigo_persona_id: p.id }))}><b>{p.nombre}</b> <small>Emp.Cod {p.id}{mesaVisible(p.mesa) != null ? ` · mesa ${mesaVisible(p.mesa)}` : ''}{p.activo === false ? ' · inactiva' : ''}</small></button></li>)}</ul>
            : <p className="fo-ed-cod-no"><i className="fa-solid fa-circle-info"></i> Nadie en Personas tiene ese código o nombre.</p>) : null}
      </div>}
      {r.asistio && r.labor === 'clasificacion' && <div className="fo-ed-codigo fo-ed-pareja">
        <label><span><i className="fa-solid fa-people-arrows"></i> Pareja de este día (bonchador con el que clasificó)</span>
          <input value={pareja.q} placeholder={parejaElegida ? 'Escribe para cambiar la pareja' : 'Código (mesa), Emp.Cod o nombre del bonchador'} onChange={e => setPareja(x => ({ ...x, q: e.target.value }))} /></label>
        {pareja.q ? (candPareja.length ? <ul className="fo-ed-cod-lista">{candPareja.map(p => <li key={p.id}><button type="button" onClick={() => setPareja({ q: '', id: p.id })}><b>{p.nombre}</b> <small>Emp.Cod {p.id}{mesaVisible(p.mesa) != null ? ` · mesa ${mesaVisible(p.mesa)}` : ''}</small></button></li>)}</ul>
            : <p className="fo-ed-cod-no"><i className="fa-solid fa-circle-info"></i> Nadie activo en Personas tiene ese código o nombre.</p>)
          : parejaElegida ? <p className="fo-ed-cod-ok"><i className="fa-solid fa-circle-check"></i> En pareja con <b>{parejaElegida.nombre}</b>: el rendimiento y las devoluciones de {parejaElegida.nombre.split(' ')[0]} este día cuentan para {persona.nombre.split(' ')[0]}. Se guarda en Líneas. <button type="button" className="fo-link" onClick={() => setPareja({ q: '', id: null })}>quitar pareja</button></p>
          : <p className="fo-ed-cod-no"><i className="fa-solid fa-circle-info"></i> Sin pareja este día{d.rend == null ? ': sin rendimiento propio, este día queda «sin dato»' : ''}.</p>}
      </div>}
      {r.asistio && <fieldset className="fo-ed-temas"><legend>Plan de trabajo visto este día <small>(sugeridos para el día {d.n} en verde)</small></legend>
        {Object.values(TEMA).map(t => <label key={t.k} className={sugeridos.includes(t) ? 'fo-sug' : ''} title={t.que || t.d}><input type="checkbox" checked={r.temas.includes(t.k)} onChange={e => set('temas', e.target.checked ? [...r.temas, t.k] : r.temas.filter(k => k !== t.k))} /> <span>{t.t}{t.sub && <small className="fo-tema-sub">{t.sub}</small>}</span></label>)}
      </fieldset>}
      {r.asistio && ['boncheo', 'clasificacion'].includes(r.labor) && <fieldset className="fo-ed-af"><legend>Ayuda frecuente (calidad)</legend>
        <div className="fo-ed-grid">
          <label><span>Muestra revisada ({r.labor === 'clasificacion' ? 'tallos' : 'ramos'})</span><input type="number" min="0" max="1000" value={r.af_muestra} onChange={e => set('af_muestra', e.target.value)} /></label>
          <label><span>Con defecto</span><input type="number" min="0" max="1000" value={r.af_defectos} onChange={e => set('af_defectos', e.target.value)} /></label>
          <div className="fo-ed-conf"><span>Conformidad</span><b>{conf != null ? `${conf} %` : '—'}</b></div>
        </div>
        <details><summary>Ítems no conformes de la lista de verificación ({r.af_items.length})</summary>
          {GRUPOS_LISTA.map(([g, t]) => <div key={g} className="fo-ed-items"><small>{t}</small>{lista[g].map(it => <label key={it}><input type="checkbox" checked={r.af_items.includes(it)} onChange={e => set('af_items', e.target.checked ? [...r.af_items, it] : r.af_items.filter(x => x !== it))} /> {it}</label>)}</div>)}
        </details>
      </fieldset>}
      <label className="fo-ed-nota"><span>Nota del día</span><input value={r.nota} maxLength={500} placeholder="Cómo le fue, comportamiento, acuerdos…" onChange={e => set('nota', e.target.value)} /></label>
      <div className="fo-acciones"><button className="btn-primary" disabled={guardando} onClick={guardar}><i className="fa-solid fa-floppy-disk"></i> Guardar día</button>
        {d.bitacora && <button className="btn-secondary" disabled={guardando} onClick={quitar}>Quitar lo anotado</button>}</div>
    </div>
  );
}
