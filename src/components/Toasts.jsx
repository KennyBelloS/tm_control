import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ICONO = { ok: 'fa-circle-check', error: 'fa-triangle-exclamation', info: 'fa-circle-info' };
/** Ícono de los errores «con tema»: la flor del logo con la corona inclinada y apagada (no floreció). */
const FlorTriste = () => (
  <svg viewBox="0 0 44 44" aria-hidden="true">
    <path d="M22 40V22M22 40c0-6-7-7-12-7M22 40c0-6 7-7 12-7" fill="none" stroke="#3B7424" strokeWidth="3.2" strokeLinecap="round" />
    <g className="petalo"><path d="M9 20c2-6 7-10 13-10s11 4 13 10c-5 1-9 3-13 5-4-2-8-4-13-5Z" fill="#B01234" opacity=".9" /></g>
  </svg>
);

/** Avisos flotantes abajo a la izquierda: tarjeta clara con ícono, texto, botón opcional y barra que muestra cuánto queda. */
export default function Toasts() {
  const [lista, setLista] = useState([]);
  const n = useRef(0);
  const ir = useNavigate();
  const cerrar = useCallback(id => setLista(l => l.filter(x => x.id !== id)), []);
  useEffect(() => {
    const alAvisar = e => {
      const id = ++n.current, d = e.detail, ms = d.tipo === 'error' ? (d.ruta ? 9000 : 6500) : 3200;
      setLista(l => [...l.slice(-3), { id, ms, ...d }]);
      setTimeout(() => cerrar(id), ms);
    };
    window.addEventListener('tm-aviso', alAvisar);
    return () => window.removeEventListener('tm-aviso', alAvisar);
  }, [cerrar]);
  if (!lista.length) return null;
  return (
    <div className="toasts" role="status" aria-live="polite">
      {lista.map(t => (
        <div key={t.id} className={`toast toast-${t.tipo || 'ok'}${t.tematico ? ' toast-tema' : ''}`} style={{ '--dur': `${t.ms}ms` }}>
          <span className="ti-icono">{t.tematico ? <FlorTriste /> : <i className={`fa-solid ${ICONO[t.tipo] || ICONO.ok}`}></i>}</span>
          <div className="ti-texto">{t.titulo && <strong>{t.titulo}</strong>}<span>{t.texto}</span></div>
          {t.ruta && <button className="ti-accion" onClick={() => { cerrar(t.id); ir(t.ruta); }}>{t.etiqueta || 'Ver'}</button>}
          <button className="ti-cerrar" aria-label="Cerrar aviso" onClick={() => cerrar(t.id)}><i className="fa-solid fa-xmark"></i></button>
        </div>
      ))}
    </div>
  );
}
