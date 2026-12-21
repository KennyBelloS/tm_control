import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

/**
 * v1.56.3 · CLAVE PARA ELIMINAR. pedirClave({ titulo, detalle }) abre una ventana que pide la clave y devuelve lo escrito
 * (o null si se cancela). La clave NO se revisa aquí: la revisa la base de datos, que es la única que la conoce.
 * Toda eliminación con clave queda en Auditoría → «Registro de eliminaciones» con el nombre de quien la hizo.
 */
function Ventana({ titulo, detalle, alTerminar }) {
  const [clave, setClave] = useState('');
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); const k = e => { if (e.key === 'Escape') alTerminar(null); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [alTerminar]);
  return (
    <div className="pc-fondo" role="dialog" aria-modal="true" aria-label={titulo} onMouseDown={e => { if (e.target === e.currentTarget) alTerminar(null); }}>
      <form className="pc" onSubmit={e => { e.preventDefault(); if (clave) alTerminar(clave); }}>
        <div className="pc-icono"><i className="fa-solid fa-lock"></i></div>
        <h3>{titulo}</h3>
        {detalle && <p>{detalle}</p>}
        <label>Clave para eliminar
          <input ref={ref} type="password" inputMode="numeric" autoComplete="off" value={clave} onChange={e => setClave(e.target.value)} />
        </label>
        <p className="pc-nota"><i className="fa-solid fa-circle-info"></i> Quedará registrado con tu nombre. Lo que se elimina queda en la papelera y se puede recuperar desde Auditoría.</p>
        <div className="pc-botones">
          <button type="button" className="btn btn-secondary" onClick={() => alTerminar(null)}>Cancelar</button>
          <button type="submit" className="btn btn-danger" disabled={!clave}><i className="fa-solid fa-trash"></i> Eliminar</button>
        </div>
      </form>
    </div>
  );
}

export function pedirClave({ titulo = 'Eliminar', detalle = '' } = {}) {
  return new Promise(resolver => {
    const nodo = document.createElement('div'); document.body.appendChild(nodo);
    const raiz = createRoot(nodo);
    const alTerminar = v => { raiz.unmount(); nodo.remove(); resolver(v); };
    raiz.render(<Ventana titulo={titulo} detalle={detalle} alTerminar={alTerminar} />);
  });
}
