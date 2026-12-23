import { useEffect, useMemo, useState } from 'react';
import { listarPersonasModulo, reasignarHistorico } from '../lib/db';
import { mensajeAmigable } from '../lib/mensajesError';
import { useAtrasCierra } from '../lib/atrasCierra';
/* Cambiar a quién pertenece un registro del Histórico: para cuando una persona cogió otro código en el Excel y apareció como «otra persona».
   Se elige la persona correcta; se mueve solo ese día o todos los registros de la persona que aparece mal. */
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export default function CambiarPersonaHistorico({ registro, onCerrar, onHecho }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const [personas, setPersonas] = useState([]), [q, setQ] = useState(''), [destino, setDestino] = useState(null);
  const [alcance, setAlcance] = useState('dia'), [unir, setUnir] = useState(false), [trabajando, setTrabajando] = useState(false), [error, setError] = useState('');
  useEffect(() => { let vivo = true; listarPersonasModulo().then(l => { if (vivo) setPersonas(l || []); }).catch(() => {}); return () => { vivo = false; }; }, []);
  useEffect(() => { const esc = e => { if (e.key === 'Escape') onCerrar(); }; document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc); }, [onCerrar]);
  const lista = useMemo(() => {
    const t = norm(q).trim();
    return personas.filter(p => p.id !== registro.colaborador_id && (!t || norm(p.nombre).includes(t) || String(p.id).includes(t) || String(p.codigo_empleado || '').includes(t))).slice(0, 40);
  }, [personas, q, registro.colaborador_id]);
  async function aplicar() {
    if (!destino) { setError('Elige la persona a la que pertenece este registro.'); return; }
    setTrabajando(true); setError('');
    try {
      const r = await reasignarHistorico({ origenId: registro.colaborador_id, destinoId: destino.id, fecha: alcance === 'dia' ? registro.fecha : null, unir });
      onHecho?.(r, destino);
    } catch (e) { setError(e?.conflictos ? e.message : mensajeAmigable(e)); setTrabajando(false); }
  }
  return <div className="cph-fondo" role="dialog" aria-modal="true" aria-label="Cambiar persona del registro" onMouseDown={e => { if (e.target === e.currentTarget) onCerrar(); }}>
      <div className="cph-panel">
        <header><div><h3><i className="fa-solid fa-user-pen"></i> Cambiar persona</h3>
          <p>Hoy aparece como <strong>{registro.colaborador}</strong> (código {registro.colaborador_id}). Elige la persona correcta.</p></div>
          <button className="cph-x" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button></header>
        <input className="cph-buscar" autoFocus type="search" placeholder="Buscar por nombre o código…" value={q} onChange={e => setQ(e.target.value)} />
        <ul className="cph-lista" role="listbox" aria-label="Personas">
          {lista.length === 0 && <li className="cph-vacio">Sin coincidencias.</li>}
          {lista.map(p => <li key={p.id}><button type="button" role="option" aria-selected={destino?.id === p.id} className={destino?.id === p.id ? 'sel' : ''} onClick={() => setDestino(p)}>
              <span>{p.nombre}</span><small>código {p.id}{p.activo === false ? ' · inactiva' : ''}</small></button></li>)}
        </ul>
        <fieldset className="cph-opciones">
          <label><input type="radio" name="cph-alc" checked={alcance === 'dia'} onChange={() => setAlcance('dia')} /> Solo el registro del <strong>{registro.fecha}</strong></label>
          <label><input type="radio" name="cph-alc" checked={alcance === 'todo'} onChange={() => setAlcance('todo')} /> <strong>Todos</strong> los registros de {registro.colaborador}</label>
          <label className="cph-unir"><input type="checkbox" checked={unir} onChange={e => setUnir(e.target.checked)} /> Si esa persona ya tiene registro ese día, sumarlos (tallos y tiempos)</label>
        </fieldset>
        {error && <p className="cph-error" role="alert">{error}</p>}
        <footer>
          <button className="btn btn-secondary" onClick={onCerrar} disabled={trabajando}>Cancelar</button>
          <button className="btn btn-primary" onClick={aplicar} disabled={trabajando || !destino}>{trabajando ? 'Moviendo…' : destino ? `Pasar a ${destino.nombre}` : 'Pasar'}</button>
        </footer>
      </div>
    </div>;
}
