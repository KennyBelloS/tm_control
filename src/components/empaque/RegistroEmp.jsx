import { useMemo, useState } from 'react';
import SelectorPersona from './SelectorPersona';
import HoraCompletaEmp from './HoraCompletaEmp';
import { TIPOS, ROL_PERSONA_LABEL, agregarRegistroHora, cambiarRegistroHora, borrarRegistroHora, guardarDiaPersona, fmt, textoError } from '../../lib/empaque/datos';
import { avisar } from '../../lib/avisos';

const horaActual = () => Math.min(23, Math.max(0, new Date().getHours()));
export default function RegistroEmp({ ctx }) {
  const { personas, D, fecha, recargar, puedeEscribir } = ctx;
  const [modo, setModo] = useState('hora');                  // 'hora' = todo el equipo de una vez · 'uno' = una persona
  const [persona, setPersona] = useState(null);
  const [hora, setHora] = useState(horaActual());
  const [tipo, setTipo] = useState('empaque');
  const [orden, setOrden] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [edita, setEdita] = useState(null);       // { id, cantidad, orden }
  const regs = useMemo(() => D.horas.filter(r => !persona || Number(r.persona_id) === Number(persona.id)), [D, persona]);
  const unidad = TIPOS.find(t => t[0] === tipo)?.[2];

  const guardar = async e => {
    e.preventDefault();
    if (!persona) { avisar('Primero elige la persona.', 'error'); return; }
    setGuardando(true);
    try {
      await agregarRegistroHora({ fecha, persona, hora, tipo, orden, cantidad });
      avisar(`Guardado: ${fmt(Number(cantidad), 0)} ${unidad} de ${persona.nombre} a las ${hora}:00`);
      setCantidad(''); setOrden(''); await recargar(true);
    } catch (er) { avisar(textoError(er), 'error'); } finally { setGuardando(false); }
  };
  const guardarEdicion = async () => {
    try { await cambiarRegistroHora(edita.id, { cantidad: edita.cantidad, orden: edita.orden }); avisar('Registro corregido'); setEdita(null); await recargar(true); }
    catch (er) { avisar(textoError(er), 'error'); }
  };
  const borrar = async r => {
    if (!window.confirm(`¿Borrar el registro de ${r.nombre} de las ${r.hora}:00?`)) return;
    try { await borrarRegistroHora(r.id); avisar('Registro borrado'); await recargar(true); } catch (er) { avisar(textoError(er), 'error'); }
  };
  const horario = async (campo, v) => {
    if (!persona) return;
    try { await guardarDiaPersona(fecha, persona.id, persona.nombre, { [campo]: v || null }); avisar('Horario guardado'); await recargar(true); } catch (er) { avisar(textoError(er), 'error'); }
  };
  const dp = persona ? D.diaPersona.find(r => Number(r.persona_id) === Number(persona.id)) : null;

  if (modo === 'hora' && puedeEscribir) return (
    <div className="emp-bloque">
      <div className="emp-filtro"><button className="on">Toda la hora</button><button onClick={() => setModo('uno')}>Una persona</button></div>
      <div className="emp-dos"><HoraCompletaEmp ctx={ctx} />{regsPanel()}</div>
    </div>);
  function regsPanel() {
    return (<div className="card emp-tabla-caja"><h3><i className="fa-solid fa-list"></i> Registros del día</h3>{tablaRegs(false)}</div>);
  }
  function tablaRegs(conPersona) {
    return !regs.length ? <p className="emp-vacio">No hay registros.</p> : <table className="emp-tabla">
          <thead><tr><th>Hora</th>{conPersona && <th>Persona</th>}<th>Qué</th><th>Orden</th><th>Cantidad</th>{puedeEscribir && <th></th>}</tr></thead>
          <tbody>{regs.map(r => (
            <tr key={r.id}>
              <td>{String(r.hora).padStart(2, '0')}:00</td>
              {conPersona && <td>{r.nombre}</td>}
              <td>{TIPOS.find(t => t[0] === r.tipo)?.[1]}</td>
              {edita?.id === r.id
                ? <><td><input value={edita.orden} onChange={e => setEdita({ ...edita, orden: e.target.value })} maxLength={40} /></td><td><input value={edita.cantidad} inputMode="decimal" onChange={e => setEdita({ ...edita, cantidad: e.target.value.replace(',', '.') })} /></td>
                  <td className="emp-acc"><button className="btn-primary" onClick={guardarEdicion}>Guardar</button><button className="btn-secondary" onClick={() => setEdita(null)}>Cancelar</button></td></>
                : <><td>{r.orden || '—'}</td><td className="emp-num"><b>{fmt(Number(r.cantidad), 0)}</b></td>
                  {puedeEscribir && <td className="emp-acc"><button className="btn-secondary" aria-label="Corregir" onClick={() => setEdita({ id: r.id, cantidad: String(r.cantidad), orden: r.orden || '' })}><i className="fa-solid fa-pen"></i></button><button className="btn-secondary" aria-label="Borrar" onClick={() => borrar(r)}><i className="fa-solid fa-trash"></i></button></td>}</>}
            </tr>))}</tbody>
        </table>;
  }
  return (
    <div className="emp-bloque">
      {puedeEscribir && <div className="emp-filtro"><button onClick={() => setModo('hora')}>Toda la hora</button><button className="on">Una persona</button></div>}
      <div className="emp-dos">
      {puedeEscribir && <form className="card emp-form" onSubmit={guardar}>
        <h3><i className="fa-solid fa-pen-to-square"></i> Registrar una hora</h3>
        <SelectorPersona personas={personas} roles={D.roles} valor={persona} onElegir={setPersona} />
        <div className="emp-fila">
          <label>Hora<select value={hora} onChange={e => setHora(Number(e.target.value))}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}</select></label>
          <label>Qué se hizo<select value={tipo} onChange={e => setTipo(e.target.value)}>{TIPOS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        </div>
        <div className="emp-fila">
          <label>Orden<input value={orden} onChange={e => setOrden(e.target.value)} placeholder="Número de orden" maxLength={40} inputMode="text" /></label>
          <label>Cantidad ({unidad})<input value={cantidad} onChange={e => setCantidad(e.target.value.replace(',', '.'))} inputMode="decimal" placeholder="0" /></label>
        </div>
        <button className="btn-primary" disabled={guardando || !persona || !(Number(cantidad) > 0)}>{guardando ? 'Guardando…' : 'Guardar hora'}</button>
        {persona && <details className="emp-horario"><summary>Entrada y salida de {persona.nombre.split(' ')[0]} hoy</summary>
          <div className="emp-fila">
            <label>Entra<input type="time" defaultValue={dp?.hora_inicio || ''} key={`i${persona.id}${dp?.hora_inicio}`} onBlur={e => e.target.value !== (dp?.hora_inicio || '') && horario('hora_inicio', e.target.value)} /></label>
            <label>Sale<input type="time" defaultValue={dp?.hora_fin || ''} key={`f${persona.id}${dp?.hora_fin}`} onBlur={e => e.target.value !== (dp?.hora_fin || '') && horario('hora_fin', e.target.value)} /></label>
          </div>
          <small className="emp-sub">Si se deja vacío se usa el horario general de Configuración (y la hora actual si es hoy).</small></details>}
      </form>}
      <div className="card emp-tabla-caja">
        <h3><i className="fa-solid fa-list"></i> {persona ? `Registros de ${persona.nombre}` : 'Todos los registros del día'}</h3>
        {tablaRegs(!persona)}
      </div>
      </div>
    </div>
  );
}
