import { contienePalabras } from '../../lib/personasUtil';
import { useMemo, useState } from 'react';
import { TIPOS, ROL_PERSONA_LABEL, equipoEmpaque, agregarRegistrosHora, fmt, textoError } from '../../lib/empaque/datos';
import { avisar } from '../../lib/avisos';

/** «Toda la hora»: una sola pantalla con todo el equipo; se escribe la cantidad de cada quien y se guarda de una vez. */
export default function HoraCompletaEmp({ ctx }) {
  const { personas, D, fecha, recargar } = ctx;
  const equipo = useMemo(() => equipoEmpaque(personas, D.roles), [personas, D.roles]);
  const [hora, setHora] = useState(Math.min(23, Math.max(0, new Date().getHours())));
  const [tipo, setTipo] = useState('empaque');
  const [orden, setOrden] = useState('');
  const [vals, setVals] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [busca, setBusca] = useState('');
  const unidad = TIPOS.find(t => t[0] === tipo)?.[2];
  const ya = useMemo(() => { const m = new Map(); D.horas.filter(r => Number(r.hora) === Number(hora) && r.tipo === tipo).forEach(r => m.set(Number(r.persona_id), (m.get(Number(r.persona_id)) || 0) + Number(r.cantidad))); return m; }, [D, hora, tipo]);
  const lista = equipo.filter(p => !busca || contienePalabras(p.nombre, busca));
  const n = Object.values(vals).filter(v => Number(v) > 0).length;
  const guardar = async () => {
    setGuardando(true);
    try {
      await agregarRegistrosHora({ fecha, hora, tipo, orden, filas: equipo.map(p => ({ persona: p, cantidad: vals[p.id] })) });
      avisar(`Hora ${String(hora).padStart(2, '0')}:00 guardada: ${n} ${n === 1 ? 'persona' : 'personas'}`); setVals({}); await recargar(true);
    } catch (e) { avisar(textoError(e), 'error'); } finally { setGuardando(false); }
  };
  if (!equipo.length) return <div className="card emp-vacio-grande"><i className="fa-solid fa-users"></i><b>Aún no hay equipo de empaque</b><span>En Personas, columna «Rol de empaque», elige Empacador, Encapuchador, Líder empaque, Líder encapuche o Formador empaque. Esas personas salen aquí.</span></div>;
  return (
    <div className="card emp-form emp-hc">
      <h3><i className="fa-solid fa-list-check"></i> Toda la hora de una vez</h3>
      <div className="emp-fila emp-fila3">
        <label>Hora<select value={hora} onChange={e => setHora(Number(e.target.value))}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}</select></label>
        <label>Qué se hizo<select value={tipo} onChange={e => { setTipo(e.target.value); setVals({}); }}>{TIPOS.map(([k, nn]) => <option key={k} value={k}>{nn}</option>)}</select></label>
        <label>Orden (opcional)<input value={orden} onChange={e => setOrden(e.target.value)} maxLength={40} placeholder="Número de orden" /></label>
      </div>
      <input className="emp-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar en el equipo…" aria-label="Buscar en el equipo" />
      <ul className="emp-hc-lista">
        {lista.map(p => (
          <li key={p.id} className={Number(vals[p.id]) > 0 ? 'lleno' : ''}>
            <span className="emp-av">{p.nombre.split(/\s+/).slice(0, 2).map(x => x[0]).join('')}</span>
            <div><b>{p.nombre}</b><small>{ROL_PERSONA_LABEL[D.roles.get(Number(p.id))]}{ya.get(Number(p.id)) ? ` · ya tiene ${fmt(ya.get(Number(p.id)), 0)} a esta hora` : ''}</small></div>
            <input value={vals[p.id] ?? ''} onChange={e => setVals(v => ({ ...v, [p.id]: e.target.value.replace(',', '.').replace(/[^0-9.]/g, '') }))} inputMode="decimal" placeholder="0" aria-label={`${unidad} de ${p.nombre}`} />
          </li>))}
      </ul>
      <div className="emp-acciones emp-pegado"><button className="btn-primary" disabled={guardando || !n} onClick={guardar}>{guardando ? 'Guardando…' : `Guardar ${n || ''} ${n === 1 ? 'persona' : 'personas'}`}</button>{n > 0 && <button className="btn-secondary" onClick={() => setVals({})}>Limpiar</button>}</div>
    </div>
  );
}
