import { useEffect, useMemo, useState } from 'react';
import { guardarParametros } from '../../lib/bonificaciones/datos';
import { FUENTES, esPorcentaje, validarParametros, parametrosPorDefecto, normalizarParametros, normalizarRol } from '../../lib/bonificaciones/parametros';
import { avisar } from '../../lib/avisos';
import { fmt$, numONull } from './util';

const copia = o => JSON.parse(JSON.stringify(o));

export default function ParametrosBon({ D, t, actualizar, soloLectura }) {
  const [p, setP] = useState(() => copia(D.params));
  const [guardando, setGuardando] = useState(false), [factor, setFactor] = useState(''), [nuevoRol, setNuevoRol] = useState('');
  useEffect(() => setP(copia(D.params)), [D.params]);
  const sucio = useMemo(() => JSON.stringify(p) !== JSON.stringify(D.params), [p, D.params]);
  const errores = useMemo(() => validarParametros(normalizarParametros(p)), [p]);
  const set = (k, v) => setP(x => ({ ...x, [k]: v }));
  const setPaq = (id, cambios) => setP(x => ({ ...x, paquetes: { ...x.paquetes, [id]: { ...x.paquetes[id], ...cambios } } }));
  const setEsc = (id, i, j, v) => setP(x => { const esc = x.paquetes[id].escalones.map(e => [...e]); esc[i][j] = v; return { ...x, paquetes: { ...x.paquetes, [id]: { ...x.paquetes[id], escalones: esc } } }; });
  const idsPaq = Object.keys(p.paquetes).sort((a, b) => Number(a) - Number(b));
  const usoPaq = id => Object.values(p.roles).filter(r => r.antiguo === id || r.nuevo === id).length;

  async function guardar() {
    const n = normalizarParametros(p);
    for (const q of Object.values(n.paquetes)) q.escalones = q.escalones.map(([d, v]) => [Number(d), Number(v)]).sort((a, b) => a[0] - b[0]);
    const e = validarParametros(n);
    if (e.length) { avisar(e[0], 'error'); return; }
    if (!confirm('¿Guardar los parámetros? Toda la liquidación de la temporada se recalcula con los valores nuevos (los cortes ya pagados no cambian).')) return;
    setGuardando(true);
    try { await guardarParametros(t.id, n); actualizar(prev => ({ ...prev, params: n, parametrosGuardados: true })); avisar('Parámetros guardados: la liquidación ya usa los valores nuevos.'); }
    catch (er) { avisar(er.message || 'No se pudieron guardar.', 'error'); }
    finally { setGuardando(false); }
  }
  function aplicarFactor() {
    const f = numONull(factor); if (!f || f <= 0) { avisar('Escribe un porcentaje mayor que 0 (por ejemplo 65).', 'error'); return; }
    const k = f / 100, r = v => Math.round(v * k * 100) / 100;
    if (!confirm(`¿Multiplicar TODOS los montos por ${f} %? (presentismo, calidad, meta global y cada escalón). Puedes revisar antes de guardar.`)) return;
    setP(x => ({ ...x, presentismo_total: r(x.presentismo_total), calidad_total: r(x.calidad_total), meta_global_valor: r(x.meta_global_valor),
      paquetes: Object.fromEntries(Object.entries(x.paquetes).map(([id, q]) => [id, { ...q, escalones: q.escalones.map(([d, v]) => [d, r(Number(v))]) }])) }));
    setFactor('');
  }
  const numIn = ({ k, step = 1, min = 0, pct = false, ...rest }) => (
    <input type="number" step={step} min={min} disabled={soloLectura} value={p[k] == null || p[k] === '' ? '' : pct ? Math.round(p[k] * 1000) / 10 : p[k]} onChange={e => { const v = numONull(e.target.value); set(k, v == null ? (k === 'tope_ausencias' ? null : '') : pct ? v / 100 : v); }} {...rest} />
  );

  return (
    <div className="bon-parametros">
      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-sliders"></i> Valores generales</h2><p>Vienen con los valores del Excel de Día de la Madre 2026 (San Valentín × 65 %). Todo es editable.</p></div></div>
        <div className="bon-form-grid">
          <fieldset><legend>Presentismo y calidad</legend>
            <label>Días de la temporada{numIn({ k: 'dias', min: 1 })}<small>sobre ellos se reparten presentismo y calidad</small></label>
            <label>Presentismo total ($){numIn({ k: 'presentismo_total' })}<small>{fmt$(p.presentismo_total / (p.dias || 1))} por día asistido</small></label>
            <label>Calidad total ($){numIn({ k: 'calidad_total' })}<small>{fmt$(p.calidad_total / (p.dias || 1))} por día con buena calidad</small></label>
            <label>Calidad mínima (%){numIn({ k: 'calidad_minima', pct: true, step: 0.1 })}<small>desde este % gana la calidad del día</small></label>
            <label>Calidad si no hay dato (%){numIn({ k: 'calidad_sin_dato', pct: true, step: 0.1 })}<small>el Excel usaba 100 %</small></label>
          </fieldset>
          <fieldset><legend>Meta global y empaque</legend>
            <label>$ por cada bloque de tallos{numIn({ k: 'meta_global_valor' })}</label>
            <label>Tallos por bloque{numIn({ k: 'meta_global_cada', min: 1 })}<small>{fmt$(p.meta_global_valor)} por cada {Number(p.meta_global_cada || 0).toLocaleString('es-CO')} tallos sobre la meta</small></label>
            <label>Divisor de la meta de empaque{numIn({ k: 'empaque_divisor', min: 1, step: 0.1 })}<small>meta de cajas = meta global ÷ este número</small></label>
          </fieldset>
          <fieldset><legend>Asistencia y pago</legend>
            <label className="bon-check"><input type="checkbox" disabled={soloLectura} checked={!!p.exigir_marcacion} onChange={e => set('exigir_marcacion', e.target.checked)} /> Exigir marcación de horas para cobrar el día</label>
            <label className="bon-check"><input type="checkbox" disabled={soloLectura} checked={!!p.evidencia_rendimiento} onChange={e => set('evidencia_rendimiento', e.target.checked)} /> El rendimiento de boncheo también prueba que vino</label>
            <label>Tope de ausencias{numIn({ k: 'tope_ausencias', placeholder: 'sin tope' })}<small>con MÁS ausencias no se le da bonificación (vacío = sin tope)</small></label>
            <label className="bon-check"><input type="checkbox" disabled={soloLectura} checked={!!p.pagar_retirados} onChange={e => set('pagar_retirados', e.target.checked)} /> Pagar también a los retirados</label>
            <label>Descuento por restricción (%){numIn({ k: 'restriccion_descuento', pct: true, step: 1 })}<small>0 % = no se descuenta (como el Excel actual)</small></label>
          </fieldset>
        </div>
        {!soloLectura && <div className="bon-factor"><span>Cambiar todos los montos a la vez:</span><input type="number" min="1" step="1" placeholder="65" value={factor} onChange={e => setFactor(e.target.value)} aria-label="Porcentaje" /><span>%</span><button className="btn btn-secondary btn-sm" onClick={aplicarFactor}>Aplicar</button><small>útil para pasar de San Valentín (100 %) a Día de la Madre (65 %)</small></div>}
      </section>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-layer-group"></i> Paquetes y escalones</h2><p>Se paga el escalón más alto que se alcanza; por debajo del primero, $0. Por encima del tope el dato se toma como error y queda «por revisar».</p></div></div>
        <div className="bon-paquetes">
          {idsPaq.map(id => { const q = p.paquetes[id], porc = esPorcentaje(q.fuente); return (
            <div key={id} className="bon-paquete">
              <header><span className="bon-paq">{id}</span><input disabled={soloLectura} value={q.nombre} maxLength={80} onChange={e => setPaq(id, { nombre: e.target.value })} aria-label="Nombre del paquete" />
                {!soloLectura && !usoPaq(id) && <button className="icon-btn" title="Quitar paquete (ningún rol lo usa)" onClick={() => setP(x => { const n = { ...x.paquetes }; delete n[id]; return { ...x, paquetes: n }; })}><i className="fa-solid fa-trash"></i></button>}</header>
              <div className="bon-paq-fila">
                <label>Se mide por<select disabled={soloLectura} value={q.fuente} onChange={e => setPaq(id, { fuente: e.target.value })}>{Object.entries(FUENTES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label>Tope{porc ? ' (%)' : ''}<input type="number" min="0" disabled={soloLectura} value={q.tope == null ? '' : porc ? Math.round(q.tope * 100) : q.tope} onChange={e => { const v = numONull(e.target.value); setPaq(id, { tope: v == null ? null : porc ? v / 100 : v }); }} /></label>
                <small>{usoPaq(id)} rol{usoPaq(id) === 1 ? '' : 'es'}</small>
              </div>
              <table className="bon-tabla bon-escalones"><thead><tr><th>Desde{porc ? ' (%)' : q.fuente === 'individual' ? ' (tallos/h)' : ''}</th><th className="num">$ por día</th><th></th></tr></thead>
                <tbody>{q.escalones.map(([d, v], i) => (
                  <tr key={i}><td><input type="number" min="0" step={porc ? 1 : 1} disabled={soloLectura} value={porc ? Math.round(d * 1000) / 10 : d} onChange={e => { const n = numONull(e.target.value) ?? 0; setEsc(id, i, 0, porc ? n / 100 : n); }} aria-label="Desde" /></td>
                    <td className="num"><input type="number" min="0" step="0.5" disabled={soloLectura} value={v} onChange={e => setEsc(id, i, 1, numONull(e.target.value) ?? 0)} aria-label="Monto" /></td>
                    <td>{!soloLectura && q.escalones.length > 1 && <button className="icon-btn" aria-label="Quitar escalón" onClick={() => setPaq(id, { escalones: q.escalones.filter((_, j) => j !== i) })}><i className="fa-solid fa-minus"></i></button>}</td></tr>))}</tbody></table>
              {!soloLectura && <button className="btn btn-secondary btn-sm" onClick={() => { const u = q.escalones.at(-1) || [0, 0]; setPaq(id, { escalones: [...q.escalones, [porc ? Math.round((u[0] + 0.1) * 100) / 100 : u[0] + 50, u[1]]] }); }}><i className="fa-solid fa-plus"></i> Escalón</button>}
            </div>); })}
        </div>
        {!soloLectura && <button className="btn btn-secondary" onClick={() => { const id = String(Math.max(0, ...idsPaq.map(Number)) + 1); setPaq(id, { nombre: `Paquete ${id}`, fuente: 'linea', tope: 3, escalones: [[0.4, 0], [1, 0]] }); }}><i className="fa-solid fa-plus"></i> Paquete nuevo</button>}
      </section>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-user-tag"></i> Roles</h2><p>A qué paquete pertenece cada rol, para antiguos y para nuevos.</p></div></div>
        <div className="table-wrapper"><table className="bon-tabla bon-roles"><thead><tr><th>Rol</th><th>Antiguos</th><th>Nuevos</th><th className="num">Personas</th><th></th></tr></thead>
          <tbody>{Object.keys(p.roles).sort().map(r => { const n = D.personas.filter(x => normalizarRol(x.rol) === r).length; return (
            <tr key={r}><td>{r}</td>
              {['antiguo', 'nuevo'].map(k => <td key={k}><select disabled={soloLectura} value={p.roles[r][k]} onChange={e => setP(x => ({ ...x, roles: { ...x.roles, [r]: { ...x.roles[r], [k]: e.target.value } } }))} aria-label={`Paquete ${k} de ${r}`}>{idsPaq.map(id => <option key={id} value={id}>{id} · {p.paquetes[id].nombre}</option>)}</select></td>)}
              <td className="num">{n || ''}</td>
              <td>{!soloLectura && <button className="icon-btn" title={n ? 'Hay personas con este rol' : 'Quitar rol'} disabled={n > 0} onClick={() => setP(x => { const m = { ...x.roles }; delete m[r]; return { ...x, roles: m }; })}><i className="fa-solid fa-trash"></i></button>}</td></tr>); })}</tbody></table></div>
        {!soloLectura && <div className="bon-acciones"><input placeholder="Rol nuevo (ej. AUXILIAR DE CALIDAD)" value={nuevoRol} onChange={e => setNuevoRol(e.target.value)} maxLength={60} aria-label="Rol nuevo" />
          <button className="btn btn-secondary" disabled={!nuevoRol.trim() || p.roles[normalizarRol(nuevoRol)]} onClick={() => { const r = normalizarRol(nuevoRol); setP(x => ({ ...x, roles: { ...x.roles, [r]: { antiguo: idsPaq[0], nuevo: idsPaq[0] } } })); setNuevoRol(''); }}><i className="fa-solid fa-plus"></i> Agregar rol</button></div>}
      </section>

      {!soloLectura && (
        <div className="bon-barra-guardar">
          {errores.length > 0 && <span className="bon-mal"><i className="fa-solid fa-triangle-exclamation"></i> {errores[0]}</span>}
          {!errores.length && sucio && <span>Hay cambios sin guardar.</span>}
          <button className="btn btn-secondary" disabled={!sucio || guardando} onClick={() => setP(copia(D.params))}><i className="fa-solid fa-rotate-left"></i> Descartar</button>
          <button className="btn btn-secondary" disabled={guardando} onClick={() => { if (confirm('¿Volver a los valores de fábrica (Día de la Madre 2026)? Se aplican al guardar.')) setP(parametrosPorDefecto()); }}>Valores de fábrica</button>
          <button className="btn btn-primary" disabled={!sucio || guardando || errores.length > 0} onClick={guardar}>{guardando ? <><i className="fa-solid fa-spinner fa-spin"></i> Guardando…</> : <><i className="fa-solid fa-floppy-disk"></i> Guardar parámetros</>}</button>
        </div>
      )}
    </div>
  );
}
