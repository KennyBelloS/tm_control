import { useMemo, useState } from 'react';
import { ROL_PERSONA_LABEL } from '../../lib/empaque/datos';
import { mesaVisible } from '../../lib/mesa';
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Buscador de persona: escribe parte del nombre o el código y toca a la persona. */
export default function SelectorPersona({ personas, roles, valor, onElegir, etiqueta = 'Persona' }) {
  const [q, setQ] = useState('');
  const [abierto, setAbierto] = useState(false);
  const lista = useMemo(() => {
    const t = norm(q).split(/\s+/).filter(Boolean);
    const base = personas.filter(p => p.activo !== false);
    return (t.length ? base.filter(p => t.every(x => norm(`${p.nombre} ${p.codigo_empleado || ''} ${p.id} ${mesaVisible(p.mesa) != null ? `m${mesaVisible(p.mesa)} mesa${mesaVisible(p.mesa)}` : ''}`).includes(x.replace(/^mesa$/, '')))) : base).slice(0, 8);
  }, [personas, q]);
  return (
    <div className="emp-sel">
      <label className="emp-lbl">{etiqueta}</label>
      {valor && !abierto
        ? <button type="button" className="emp-elegida" onClick={() => { setAbierto(true); setQ(''); }}><b>{valor.nombre}</b><small>{ROL_PERSONA_LABEL[roles?.get(Number(valor.id))] || 'Sin rol'}</small><i className="fa-solid fa-pen"></i></button>
        : <>
          <input value={q} autoFocus={abierto} onChange={e => setQ(e.target.value)} placeholder="Nombre, código, ID o mesa (m5)…" aria-label={etiqueta} />
          <ul className="emp-sel-lista">
            {lista.map(p => <li key={p.id}><button type="button" onClick={() => { onElegir(p); setAbierto(false); setQ(''); }}><b>{p.nombre}</b><small>{p.codigo_empleado || 'sin código'} · {ROL_PERSONA_LABEL[roles?.get(Number(p.id))] || 'sin rol'}</small></button></li>)}
            {!lista.length && <li className="emp-vacio">Nadie coincide con eso.</li>}
          </ul>
        </>}
    </div>
  );
}
