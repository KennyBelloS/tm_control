import { contienePalabras } from '../../lib/personasUtil';
import { useMemo, useState } from 'react';
import { crearFormacion, borrarFormacion, hoyISO, fLarga, ESTADOS, PROCESOS } from '../../lib/formacion';
import { avisar } from '../../lib/avisos';
import { mesaVisible } from '../../lib/mesa';
import { ChipSemaforo } from './ResumenForm';

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Poner personas en formación (una o varias a la vez, con su formadora, línea, proceso y fecha de inicio) y la lista de todas. */
export default function AsignarForm({ lista, todos, ctx, sinTabla }) {
  const [busca, setBusca] = useState('');
  const [elegidas, setElegidas] = useState([]);
  const [f, setF] = useState({ formadora_id: '', linea_id: '', proceso: 'boncheo', fecha_inicio: hoyISO(), dias: 10, nota: '' });
  const [guardando, setGuardando] = useState(false);
  const [marcadas, setMarcadas] = useState(() => new Set());     // formaciones elegidas para quitar varias a la vez
  const abiertas = useMemo(() => new Set(todos.filter(a => a.f.estado === 'formacion').map(a => Number(a.f.persona_id))), [todos]);
  const resultados = useMemo(() => {
    const q = norm(busca.trim()); if (q.length < 2) return [];
    const qMesa = (q.match(/^(?:m|mesa)\s*(\d+)$/) || [])[1];
    return ctx.personas.filter(p => p.activo !== false && (contienePalabras(p.nombre, q) || String(p.codigo_empleado || '').includes(q) || String(p.id).includes(q) || (qMesa && String(mesaVisible(p.mesa) ?? '') === qMesa))).slice(0, 12);
  }, [busca, ctx.personas]);

  const agregar = p => { if (!elegidas.some(x => x.id === p.id)) { setElegidas(l => [...l, p]); if (elegidas.length === 0 && /clasif/i.test(p.rol || '')) setF(s => ({ ...s, proceso: 'clasificacion' })); } setBusca(''); };
  const guardar = async () => {
    if (!elegidas.length) return avisar('Elige al menos una persona.', 'error');
    if (!f.fecha_inicio) return avisar('Pon la fecha de inicio.', 'error');
    setGuardando(true);
    let ok = 0; const fallos = [];
    for (const p of elegidas) { try { await crearFormacion({ ...f, persona_id: p.id }); ok++; } catch (e) { fallos.push(`${p.nombre}: ${e.message}`); } }
    setGuardando(false);
    if (ok) avisar(`${ok} ${ok === 1 ? 'persona quedó' : 'personas quedaron'} en formación desde el ${fLarga(f.fecha_inicio)}.`);
    if (fallos.length) avisar(fallos.join(' · '), 'error');
    setElegidas([]); ctx.recargar();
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
        <header className="fo-cab"><h3><i className="fa-solid fa-user-plus"></i> Poner en formación</h3><p>Desde la fecha de inicio cuentan sus días de formación. Mientras esté en formación no cuenta en el Ranking ni en las alertas de bajo rendimiento.</p></header>
        <label className="fo-busca"><span>1. Personas</span><input type="search" value={busca} placeholder="Nombre, código, ID o mesa (ej. m5)" onChange={e => setBusca(e.target.value)} /></label>
        {resultados.length > 0 && <ul className="fo-resultados">{resultados.map(p => { const ya = abiertas.has(Number(p.id)); return <li key={p.id}>
          <button disabled={ya} onClick={() => agregar(p)}><b>{p.nombre}</b><small>Cód. {p.codigo_empleado || p.id}{mesaVisible(p.mesa) != null ? ` · mesa ${mesaVisible(p.mesa)}` : ''}{p.rol ? ` · ${p.rol}` : ''}{ya ? ' · ya está en formación' : ''}</small><i className="fa-solid fa-user-plus"></i></button></li>; })}</ul>}
        {elegidas.length > 0 && <div className="fo-elegidas">{elegidas.map(p => <span key={p.id} className="fo-chip-p">{p.nombre}<button aria-label={`Quitar a ${p.nombre}`} onClick={() => setElegidas(l => l.filter(x => x.id !== p.id))}><i className="fa-solid fa-xmark"></i></button></span>)}</div>}
        <div className="fo-ed-grid">
          <label><span>2. Formadora</span><select value={f.formadora_id} onChange={e => setF(s => ({ ...s, formadora_id: e.target.value }))}><option value="">Elige…</option>{ctx.formadoras.filter(x => x.activa !== false).map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
          <label><span>3. Línea</span><select value={f.linea_id} onChange={e => setF(s => ({ ...s, linea_id: e.target.value }))}><option value="">Elige…</option>{ctx.lineas.filter(x => x.activa !== false).map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
          <label><span>Proceso</span><select value={f.proceso} onChange={e => setF(s => ({ ...s, proceso: e.target.value }))}><option value="boncheo">Boncheo</option><option value="clasificacion">Clasificación</option></select></label>
          <label><span>4. Inicio (día 1)</span><input type="date" value={f.fecha_inicio} onChange={e => setF(s => ({ ...s, fecha_inicio: e.target.value }))} /></label>
          <label><span>Días de formación</span><input type="number" min="1" max="60" value={f.dias} onChange={e => setF(s => ({ ...s, dias: e.target.value }))} /></label>
          <label className="fo-ed-nota"><span>Nota (opcional)</span><input value={f.nota} maxLength={300} onChange={e => setF(s => ({ ...s, nota: e.target.value }))} /></label>
        </div>
        <div className="fo-acciones"><button className="btn-primary" disabled={guardando || !elegidas.length} onClick={guardar}>{guardando ? 'Guardando…' : elegidas.length > 1 ? `Poner a ${elegidas.length} personas en formación` : 'Poner en formación'}</button></div>
      </section>}

      <section className="fo-bloque">
        <header className="fo-cab fo-cab-fila"><div><h3><i className="fa-solid fa-users"></i> Personas ({lista.length})</h3><p>Con los filtros de arriba. Toca una fila para ver su detalle, decidir o cambiar formadora, línea o días.{ctx.editar ? ' Marca a varias para quitarlas de formación a la vez.' : ''}</p></div>
          {ctx.editar && marcadas.size > 0 && <button className="btn-secondary fo-borrar" disabled={guardando} onClick={() => quitar(lista.filter(a => marcadas.has(a.f.id)))}><i className="fa-solid fa-user-slash"></i> Quitar de formación ({marcadas.size})</button>}</header>
        {!lista.length ? <p className="fo-nada">Nadie con estos filtros.</p> :
          <div className="fo-comp-caja"><table className="fo-comp fo-lista">
            <thead><tr>{ctx.editar && <th className="fo-sel"><input type="checkbox" aria-label="Marcar todas" checked={todasMarcadas} onChange={() => setMarcadas(todasMarcadas ? new Set() : new Set(lista.map(a => a.f.id)))} /></th>}<th>Persona</th><th>Formadora</th><th>Línea</th><th>Proceso</th><th>Inicio</th><th>Día</th><th>Estado</th><th>Cómo va</th>{ctx.editar && <th></th>}</tr></thead>
            <tbody>{lista.map(a => <tr key={a.f.id} onClick={() => ctx.abrir(a.f.id)} className={`fo-click ${marcadas.has(a.f.id) ? 'fo-marcada' : ''}`}>
              {ctx.editar && <td className="fo-sel" onClick={e => e.stopPropagation()}><input type="checkbox" aria-label={`Marcar a ${a.persona.nombre}`} checked={marcadas.has(a.f.id)} onChange={() => alternar(a.f.id)} /></td>}
              <th scope="row"><b>{a.persona.nombre}</b><small> {a.persona.codigo_empleado || a.persona.id}</small></th><td>{a.formadora}</td><td>{a.linea}</td><td>{PROCESOS[a.f.proceso]}</td>
              <td>{fLarga(a.f.fecha_inicio)}</td><td className="fo-num">{a.f.estado === 'formacion' ? `${a.diaActual} de ${a.n}` : `${a.n} días`}</td><td>{ESTADOS[a.f.estado]}</td><td><ChipSemaforo s={a.semaforo} /></td>
              {ctx.editar && <td onClick={e => e.stopPropagation()}><button type="button" className="fo-quitar" disabled={guardando} onClick={() => quitar([a])} title="Quitar de formación" aria-label={`Quitar a ${a.persona.nombre} de formación`}><i className="fa-solid fa-user-slash"></i> Quitar</button></td>}
            </tr>)}</tbody>
          </table></div>}
      </section>
    </div>
  );
}
