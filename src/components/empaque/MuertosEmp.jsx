import { useMemo, useState } from 'react';
import SelectorPersona from './SelectorPersona';
import { agregarTiempoMuerto, cambiarTiempoMuerto, borrarTiempoMuerto, fmt, textoError } from '../../lib/empaque/datos';
import { avisar } from '../../lib/avisos';

export default function MuertosEmp({ ctx }) {
  const { personas, D, filas, fecha, recargar, puedeEscribir } = ctx;
  const [persona, setPersona] = useState(null);
  const [hora, setHora] = useState('');
  const [minutos, setMinutos] = useState('');
  const [edita, setEdita] = useState(null);
  const horas = useMemo(() => new Map(filas.map(f => [f.id, f])), [filas]);
  const lista = D.muertos.filter(r => !persona || Number(r.persona_id) === Number(persona.id));
  const guardar = async e => {
    e.preventDefault();
    if (!persona) { avisar('Primero elige la persona.', 'error'); return; }
    try { await agregarTiempoMuerto({ fecha, persona, hora, minutos }); avisar(`Tiempo muerto de ${minutos} min guardado para ${persona.nombre}`); setMinutos(''); await recargar(true); }
    catch (er) { avisar(textoError(er), 'error'); }
  };
  const total = lista.reduce((a, r) => a + Number(r.minutos), 0);
  return (
    <div className="emp-bloque emp-dos">
      {puedeEscribir && <form className="card emp-form" onSubmit={guardar}>
        <h3><i className="fa-solid fa-hourglass-half"></i> Anotar tiempo muerto</h3>
        <SelectorPersona personas={personas} roles={D.roles} valor={persona} onElegir={setPersona} />
        <div className="emp-fila">
          <label>Hora (opcional)<select value={hora} onChange={e => setHora(e.target.value)}><option value="">Fin del día</option>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}</select></label>
          <label>Minutos<input value={minutos} onChange={e => setMinutos(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="0" /></label>
        </div>
        <div className="emp-rapidos" aria-label="Minutos frecuentes">{[5, 10, 15, 20, 30, 45, 60].map(m => <button type="button" key={m} className={String(m) === minutos ? 'on' : ''} onClick={() => setMinutos(String(m))}>{m} min</button>)}</div>
        <button className="btn-primary" disabled={!persona || !(Number(minutos) > 0)}>Guardar tiempo muerto</button>
        <small className="emp-sub">Se resta de las horas trabajadas (que ya descuentan el almuerzo) y así el rendimiento por hora sale justo.</small>
      </form>}
      <div className="card emp-tabla-caja">
        <h3><i className="fa-solid fa-list"></i> Tiempos muertos {persona ? `de ${persona.nombre}` : 'del día'} <small className="emp-sub">{fmt(total, 0)} min en total</small></h3>
        {!lista.length ? <p className="emp-vacio">No hay tiempos muertos anotados.</p> : <table className="emp-tabla">
          <thead><tr><th>Persona</th><th>Cuándo</th><th>Minutos</th><th>Horas trabajadas</th>{puedeEscribir && <th></th>}</tr></thead>
          <tbody>{lista.map(r => (
            <tr key={r.id}>
              <td>{r.nombre}</td><td>{r.hora == null ? 'Fin del día' : `${String(r.hora).padStart(2, '0')}:00`}</td>
              {edita?.id === r.id
                ? <><td><input value={edita.minutos} inputMode="numeric" onChange={e => setEdita({ ...edita, minutos: e.target.value.replace(/\D/g, '') })} /></td><td></td>
                  <td className="emp-acc"><button className="btn-primary" onClick={async () => { try { await cambiarTiempoMuerto(r.id, edita.minutos); avisar('Tiempo muerto corregido'); setEdita(null); await recargar(true); } catch (er) { avisar(textoError(er), 'error'); } }}>Guardar</button><button className="btn-secondary" onClick={() => setEdita(null)}>Cancelar</button></td></>
                : <><td className="emp-num"><b>{r.minutos}</b></td><td className="emp-num">{horas.get(Number(r.persona_id)) ? fmt(horas.get(Number(r.persona_id)).horas, 2) : '—'}</td>
                  {puedeEscribir && <td className="emp-acc"><button className="btn-secondary" aria-label="Corregir" onClick={() => setEdita({ id: r.id, minutos: String(r.minutos) })}><i className="fa-solid fa-pen"></i></button><button className="btn-secondary" aria-label="Borrar" onClick={async () => { if (!window.confirm('¿Borrar este tiempo muerto?')) return; try { await borrarTiempoMuerto(r.id); avisar('Tiempo muerto borrado'); await recargar(true); } catch (er) { avisar(textoError(er), 'error'); } }}><i className="fa-solid fa-trash"></i></button></td>}</>}
            </tr>))}</tbody>
        </table>}
      </div>
    </div>
  );
}
