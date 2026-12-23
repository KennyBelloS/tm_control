import { contienePalabras, idSinCodigo } from '../../lib/personasUtil';
import { limpiarTexto } from '../../lib/seguridad';
import { agregarPersonaManual } from '../../lib/db';
import { useMemo, useState } from 'react';
import { crearFormacion, borrarFormacion, pasarAFormacion, cerrarFormacion, fechasFormacion, hoyISO, fLarga, fCorta, ESTADOS, PROCESOS } from '../../lib/formacion';
import { avisar } from '../../lib/avisos';
import { mesaVisible } from '../../lib/mesa';
import { ChipSemaforo } from './ResumenForm';

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Poner personas en formación (una o varias a la vez, con su formadora, línea, proceso y fecha de inicio) y la lista de todas. */
export default function AsignarForm({ lista, todos, ctx, sinTabla }) {
  const [busca, setBusca] = useState('');
  const [elegidas, setElegidas] = useState([]);
  const [f, setF] = useState({ etapa: 'formacion', formadora_id: '', linea_id: '', proceso: 'boncheo', fecha_ingreso: '', fecha_inicio: hoyISO(), dias: 9, nota: '' });
  const [pasar, setPasar] = useState({});            // id → fecha de formación elegida para pasar de nacional a formación
  const [guardando, setGuardando] = useState(false);
  const [nueva, setNueva] = useState(null);           // v1.67.1 · persona que todavía no está en la base: { nombre, cod }
  const [marcadas, setMarcadas] = useState(() => new Set());     // formaciones elegidas para quitar varias a la vez
  const abiertas = useMemo(() => new Map([...todos.filter(a => a.f.estado === 'formacion').map(a => [Number(a.f.persona_id), 'ya está en formación']), ...(ctx.nacional || []).map(n => [Number(n.f.persona_id), 'ya está en flor nacional'])]), [todos, ctx.nacional]);
  const resultados = useMemo(() => {
    const q = norm(busca.trim()); if (q.length < 2) return [];
    const qMesa = (q.match(/^(?:m|mesa)\s*(\d+)$/) || [])[1];
    return ctx.personas.filter(p => p.activo !== false && (contienePalabras(p.nombre, q) || String(p.codigo_empleado || '').includes(q) || String(p.id).includes(q) || (qMesa && String(mesaVisible(p.mesa) ?? '') === qMesa))).slice(0, 12);
  }, [busca, ctx.personas]);

  const agregar = p => { if (!elegidas.some(x => x.id === p.id)) { setElegidas(l => [...l, p]); if (elegidas.length === 0 && /clasif/i.test(p.rol || '')) setF(s => ({ ...s, proceso: 'clasificacion' })); } setBusca(''); };
  // v1.67.1 · Si la persona no está en la base, se escribe su nombre y se crea en Personas (con su Emp.Cod si ya lo tiene; si no, sin código,
  // igual que en el módulo Personas: cuando llegue en la nómina se une con «Unir personas»). Así queda guardada desde su primer día.
  const crearNueva = async () => {
    const nombre = limpiarTexto(String(nueva?.nombre || ''), 120).trim().toUpperCase();
    const cod = String(nueva?.cod || '').trim();
    if (nombre.split(/\s+/).length < 2) return avisar('Escribe nombre y apellido.', 'error');
    if (cod && !/^\d+$/.test(cod)) return avisar('El Emp.Cod debe ser un número (o déjalo vacío si todavía no tiene).', 'error');
    const mismo = ctx.personas.find(p => norm(p.nombre) === norm(nombre) || (cod && String(p.id) === cod));
    if (mismo) { agregar(mismo); setNueva(null); return avisar(`${mismo.nombre} ya estaba en la base: quedó elegida.`); }
    const id = cod ? Number(cod) : idSinCodigo(nombre);
    setGuardando(true);
    try {
      await agregarPersonaManual({ id, nombre, rol: f.proceso === 'clasificacion' ? 'CLASIFICADOR' : 'BONCHADOR', sinCodigo: !cod });
      const p = { id, nombre, codigo_empleado: cod || null, activo: true, rol: f.proceso === 'clasificacion' ? 'CLASIFICADOR' : 'BONCHADOR', nueva: true };
      ctx.agregarPersonaLocal?.(p); agregar(p); setNueva(null);
      avisar(`${nombre} quedó guardada en Personas${cod ? ` con el Emp.Cod ${cod}` : ' (sin código todavía)'}.`);
    } catch (e) { avisar(/permission|policy|42501|row-level/i.test(e?.message || '') ? 'Tu usuario no puede agregar personas: pídele al Administrador que la agregue en Personas.' : e.message, 'error'); }
    finally { setGuardando(false); }
  };
  const guardar = async () => {
    if (!elegidas.length) return avisar('Elige al menos una persona.', 'error');
    const nac = f.etapa === 'nacional';
    if (nac && !f.fecha_ingreso) return avisar('Pon la fecha de ingreso a la poscosecha.', 'error');
    if (!nac && !f.fecha_inicio) return avisar('Pon la fecha de formación (día 1).', 'error');
    if (!nac && f.fecha_ingreso && f.fecha_ingreso > f.fecha_inicio) return avisar('La fecha de ingreso no puede ser después de la fecha de formación.', 'error');
    setGuardando(true);
    let ok = 0; const fallos = [];
    for (const p of elegidas) { try { await crearFormacion({ ...f, fecha_inicio: nac ? null : f.fecha_inicio, fecha_ingreso: f.fecha_ingreso || null, persona_id: p.id }); ok++; } catch (e) { fallos.push(`${p.nombre}: ${e.message}`); } }
    setGuardando(false);
    if (ok) avisar(nac ? `${ok} ${ok === 1 ? 'persona quedó' : 'personas quedaron'} en flor nacional desde el ${fLarga(f.fecha_ingreso)} (todavía no cuentan en Formación).` : `${ok} ${ok === 1 ? 'persona quedó' : 'personas quedaron'} en formación desde el ${fLarga(f.fecha_inicio)}.`);
    if (fallos.length) avisar(fallos.join(' · '), 'error');
    setElegidas([]); ctx.recargar();
  };

  const aFormacion = async n => {
    const fecha = pasar[n.f.id] || hoyISO();
    setGuardando(true);
    try { await pasarAFormacion(n.f, fecha); avisar(`${n.persona.nombre} pasó a formación desde el ${fLarga(fecha)}: desde ahí cuentan sus días y su rendimiento.`); ctx.recargar(); }
    catch (e) { avisar(e.message, 'error'); } finally { setGuardando(false); }
  };
  const noContinua = async n => {
    if (!window.confirm(`¿${n.persona.nombre} no continúa?\n\nQueda guardado con su fecha de ingreso (no se borra nada).`)) return;
    setGuardando(true);
    try { await cerrarFormacion(n.f.id, 'no_continua'); avisar(`${n.persona.nombre}: quedó como «no continúa».`); ctx.recargar(); }
    catch (e) { avisar(e.message, 'error'); } finally { setGuardando(false); }
  };
  const alternar = id => setMarcadas(m => { const n = new Set(m); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const todasMarcadas = lista.length > 0 && lista.every(a => marcadas.has(a.f.id));
  // Quitar de formación = borrar ese registro de formación (no se borra la persona ni su producción; vuelve a contar normal en Ranking y alertas).
  const quitar = async filas => {
    if (!filas.length) return;
    const nombres = filas.slice(0, 5).map(a => a.persona.nombre).join(', ') + (filas.length > 5 ? ` y ${filas.length - 5} más` : '');
    if (!window.confirm(`¿Quitar de formación a ${nombres}?\n\nNo se borra la persona ni su producción: solo deja de estar en formación.`)) return;
    setGuardando(true);
    let ok = 0; const fallos = [];
    for (const a of filas) { try { await borrarFormacion(a.f.id); ok++; } catch (e) { fallos.push(`${a.persona.nombre}: ${e.message}`); } }
    setGuardando(false); setMarcadas(new Set());
    if (ok) avisar(`${ok} ${ok === 1 ? 'persona salió' : 'personas salieron'} de formación.`);
    if (fallos.length) avisar(fallos.join(' · '), 'error');
    ctx.recargar();
  };

  return (
    <div className="fo-asignar">
      {ctx.editar && !sinTabla && <section className="fo-bloque fo-form">
        <header className="fo-cab"><h3><i className="fa-solid fa-user-plus"></i> Poner en formación</h3><p>Busca a la persona en la base (nombre, código o mesa) o, si no está, escribe su nombre y agrégala. Pon <b>cuándo ingresó</b> a la poscosecha y <b>cuándo comenzó la formación</b>: desde ese día corren sus días de formación. Desde el ingreso no cuenta en el Ranking ni en las alertas de bajo rendimiento.</p></header>
        <label className="fo-busca"><span>1. Personas</span><input type="search" value={busca} placeholder="Nombre, código, ID o mesa (ej. m5)" onChange={e => setBusca(e.target.value)} /></label>
        {resultados.length > 0 && <ul className="fo-resultados">{resultados.map(p => { const ya = abiertas.get(Number(p.id)); return <li key={p.id}>
          <button disabled={!!ya} onClick={() => agregar(p)}><b>{p.nombre}</b><small>Cód. {p.codigo_empleado || p.id}{mesaVisible(p.mesa) != null ? ` · mesa ${mesaVisible(p.mesa)}` : ''}{p.rol ? ` · ${p.rol}` : ''}{ya ? ` · ${ya}` : ''}</small><i className="fa-solid fa-user-plus"></i></button></li>; })}</ul>}
        {busca.trim().length >= 2 && !nueva && <button type="button" className="fo-nueva-btn" onClick={() => setNueva({ nombre: busca.trim(), cod: '' })}><i className="fa-solid fa-user-plus"></i> {resultados.length ? 'No es ninguna de estas: ' : 'No está en la base: '}agregar «{busca.trim()}» como persona nueva</button>}
        {nueva && <div className="fo-nueva" role="group" aria-label="Persona nueva">
          <p><i className="fa-solid fa-user-plus"></i> <b>Persona nueva</b> (todavía no está en la base): queda guardada en Personas desde hoy.</p>
          <div className="fo-ed-grid">
            <label><span>Nombre y apellido</span><input value={nueva.nombre} maxLength={120} autoFocus onChange={e => setNueva(x => ({ ...x, nombre: e.target.value }))} /></label>
            <label><span>Emp.Cod (si ya lo tiene)</span><input value={nueva.cod} inputMode="numeric" placeholder="Vacío = todavía sin código" onChange={e => setNueva(x => ({ ...x, cod: e.target.value.replace(/\D/g, '') }))} /></label>
          </div>
          <div className="fo-acciones"><button type="button" className="btn-primary" disabled={guardando} onClick={crearNueva}>Guardar y elegir</button><button type="button" className="btn-secondary" onClick={() => setNueva(null)}>Cancelar</button></div>
        </div>}
        {elegidas.length > 0 && <div className="fo-elegidas">{elegidas.map(p => <span key={p.id} className="fo-chip-p">{p.nombre}<button aria-label={`Quitar a ${p.nombre}`} onClick={() => setElegidas(l => l.filter(x => x.id !== p.id))}><i className="fa-solid fa-xmark"></i></button></span>)}</div>}
        {(() => { const nac = f.etapa === 'nacional'; const dias = !nac && f.fecha_inicio ? fechasFormacion(f.fecha_inicio, Number(f.dias) || 9) : [];
          return <div className="fo-fechas">
            <label><span>2. Ingresó a la poscosecha el</span><input type="date" value={f.fecha_ingreso} max={!nac && f.fecha_inicio ? f.fecha_inicio : hoyISO()} onChange={e => setF(s => ({ ...s, fecha_ingreso: e.target.value }))} /><small>{f.fecha_ingreso ? fLarga(f.fecha_ingreso) : nac ? 'Obligatoria en flor nacional' : 'Opcional'}</small></label>
            <label><span>3. Comenzó la formación el (día 1)</span><input type="date" value={nac ? '' : f.fecha_inicio} disabled={nac} min={f.fecha_ingreso || undefined} onChange={e => setF(s => ({ ...s, fecha_inicio: e.target.value }))} />
              <span className="fo-check"><input type="checkbox" checked={nac} onChange={e => setF(s => ({ ...s, etapa: e.target.checked ? 'nacional' : 'formacion', fecha_inicio: e.target.checked ? s.fecha_inicio : (s.fecha_inicio || hoyISO()) }))} /> Todavía está con flor nacional (no empieza aún)</span></label>
            <p className="fo-fechas-res">{nac
              ? <><i className="fa-solid fa-seedling"></i> Queda en <b>flor nacional · aún no cuenta</b>{f.fecha_ingreso ? <> desde el {fLarga(f.fecha_ingreso)}</> : ''}. Cuando empiece, se le pone la fecha y desde ahí corren sus días.</>
              : f.fecha_inicio ? <><i className="fa-solid fa-graduation-cap"></i> Desde el <b>{fLarga(f.fecha_inicio)}</b> corren sus días de formación: <b>Día 1</b> {fCorta(dias[0])}{dias.length > 1 ? <> … <b>Día {dias.length}</b> {fCorta(dias.at(-1))}</> : ''} (sin domingos ni festivos).{f.fecha_ingreso && f.fecha_ingreso < f.fecha_inicio ? <> Antes, del {fCorta(f.fecha_ingreso)}, queda como flor nacional (no cuenta).</> : ''}</> : 'Elige la fecha en que comenzó la formación.'}</p>
          </div>; })()}
        <div className="fo-ed-grid">
          <label><span>4. Formador</span><select value={f.formadora_id} onChange={e => setF(s => ({ ...s, formadora_id: e.target.value }))}><option value="">Elige…</option>{ctx.formadoras.filter(x => x.activa !== false).map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
          <label><span>5. Línea</span><select value={f.linea_id} onChange={e => setF(s => ({ ...s, linea_id: e.target.value }))}><option value="">Elige…</option>{ctx.lineas.filter(x => x.activa !== false).map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
          <label><span>Proceso</span><select value={f.proceso} onChange={e => setF(s => ({ ...s, proceso: e.target.value }))}><option value="boncheo">Boncheo</option><option value="clasificacion">Clasificación</option></select></label>
          <label><span>Días de formación</span><input type="number" min="1" max="60" value={f.dias} onChange={e => setF(s => ({ ...s, dias: e.target.value }))} /></label>
          <label className="fo-ed-nota"><span>Nota (opcional)</span><input value={f.nota} maxLength={300} onChange={e => setF(s => ({ ...s, nota: e.target.value }))} /></label>
        </div>
        <div className="fo-acciones"><button className="btn-primary" disabled={guardando || !elegidas.length} onClick={guardar}>{guardando ? 'Guardando…' : f.etapa === 'nacional' ? (elegidas.length > 1 ? `Poner a ${elegidas.length} personas en flor nacional` : 'Poner en flor nacional') : elegidas.length > 1 ? `Poner a ${elegidas.length} personas en formación` : 'Poner en formación'}</button></div>
      </section>}

      {(ctx.nacional || []).length > 0 && <section className="fo-bloque fo-nacional">
        <header className="fo-cab"><h3><i className="fa-solid fa-seedling"></i> En flor nacional · aún no cuentan ({ctx.nacional.length})</h3><p>Ya ingresaron a la poscosecha y trabajan con flor nacional. Es solo información: no cuentan en el seguimiento, la curva ni el semáforo. {ctx.editar ? 'Cuando pase a exportación, elige su fecha de formación y toca «Pasar a formación».' : ''}</p></header>
        <div className="fo-comp-caja"><table className="fo-comp fo-lista">
          <thead><tr><th>Persona</th><th>Ingresó</th><th>Días hábiles<br />desde el ingreso</th><th>Formador</th><th>Línea</th><th>Proceso</th>{ctx.editar && <th>Pasar a formación</th>}{ctx.editar && <th></th>}</tr></thead>
          <tbody>{ctx.nacional.map(n => <tr key={n.f.id}>
            <th scope="row"><b>{n.persona.nombre}</b><small> {n.persona.codigo_empleado || n.persona.id}</small></th>
            <td>{fLarga(n.ingreso)}</td><td className="fo-num"><b>{n.diasDesdeIngreso}</b><small> ({n.calendario} días de calendario)</small></td><td>{n.formadora}</td><td>{n.linea}</td><td>{PROCESOS[n.f.proceso]}</td>
            {ctx.editar && <td><div className="fo-pasar"><input type="date" aria-label={`Fecha de formación de ${n.persona.nombre}`} min={n.ingreso || undefined} value={pasar[n.f.id] || hoyISO()} onChange={e => setPasar(m => ({ ...m, [n.f.id]: e.target.value }))} /><button className="btn-primary" disabled={guardando} onClick={() => aFormacion(n)}><i className="fa-solid fa-graduation-cap"></i> Pasar a formación</button></div></td>}
            {ctx.editar && <td><button type="button" className="fo-quitar" disabled={guardando} onClick={() => noContinua(n)} title="No continúa (queda guardado)"><i className="fa-solid fa-user-slash"></i> No continúa</button></td>}
          </tr>)}</tbody>
        </table></div>
      </section>}

      <section className="fo-bloque">
        <header className="fo-cab fo-cab-fila"><div><h3><i className="fa-solid fa-users"></i> Personas ({lista.length})</h3><p>Con los filtros de arriba. Toca una fila para ver su detalle, decidir o cambiar formador, línea o días.{ctx.editar ? ' Marca a varias para quitarlas de formación a la vez.' : ''}</p></div>
          {ctx.editar && marcadas.size > 0 && <button className="btn-secondary fo-borrar" disabled={guardando} onClick={() => quitar(lista.filter(a => marcadas.has(a.f.id)))}><i className="fa-solid fa-user-slash"></i> Quitar de formación ({marcadas.size})</button>}</header>
        {!lista.length ? <p className="fo-nada">Nadie con estos filtros.</p> :
          <div className="fo-comp-caja"><table className="fo-comp fo-lista">
            <thead><tr>{ctx.editar && <th className="fo-sel"><input type="checkbox" aria-label="Marcar todas" checked={todasMarcadas} onChange={() => setMarcadas(todasMarcadas ? new Set() : new Set(lista.map(a => a.f.id)))} /></th>}<th>Persona</th><th>Formador</th><th>Línea</th><th>Proceso</th><th>Ingreso</th><th>Formación</th><th>Día</th><th>Estado</th><th>Cómo va</th>{ctx.editar && <th></th>}</tr></thead>
            <tbody>{lista.map(a => <tr key={a.f.id} onClick={() => ctx.abrir(a.f.id)} className={`fo-click ${marcadas.has(a.f.id) ? 'fo-marcada' : ''}`}>
              {ctx.editar && <td className="fo-sel" onClick={e => e.stopPropagation()}><input type="checkbox" aria-label={`Marcar a ${a.persona.nombre}`} checked={marcadas.has(a.f.id)} onChange={() => alternar(a.f.id)} /></td>}
              <th scope="row"><b>{a.persona.nombre}</b><small> {a.persona.codigo_empleado || a.persona.id}</small></th><td>{a.formadora}</td><td>{a.linea}</td><td>{PROCESOS[a.f.proceso]}</td>
              <td>{a.f.fecha_ingreso ? fLarga(a.f.fecha_ingreso) : <small className="fo-tenue">—</small>}</td><td>{fLarga(a.f.fecha_inicio)}</td><td className="fo-num">{a.f.estado === 'formacion' ? `${a.diaActual} de ${a.n}` : `${a.n} días`}</td><td>{ESTADOS[a.f.estado]}</td><td><ChipSemaforo s={a.semaforo} /></td>
              {ctx.editar && <td onClick={e => e.stopPropagation()}><button type="button" className="fo-quitar" disabled={guardando} onClick={() => quitar([a])} title="Quitar de formación" aria-label={`Quitar a ${a.persona.nombre} de formación`}><i className="fa-solid fa-user-slash"></i> Quitar</button></td>}
            </tr>)}</tbody>
          </table></div>}
      </section>
    </div>
  );
}
