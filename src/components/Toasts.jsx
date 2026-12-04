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

/** Ícono de las confirmaciones: una rosa que florece (tallo, hojas y pétalos que se abren) en los colores de la marca. */
const RosaFlorece = () => (
  <svg viewBox="0 0 44 44" aria-hidden="true" className="rosa-ok">
    <path d="M22 41V24" stroke="#3B7424" strokeWidth="3" strokeLinecap="round" fill="none" className="r-tallo" />
    <path d="M22 35c-1-5-6-6-10-5 1 5 6 6 10 5Z" fill="#3FAC49" className="r-hoja r-h1" /><path d="M22 32c1-5 6-6 10-5-1 5-6 6-10 5Z" fill="#3FAC49" className="r-hoja r-h2" />
    <g className="r-flor"><circle cx="22" cy="17" r="9.5" fill="#D71920" /><path d="M14 16c3-5 13-5 16 0-3 3-13 3-16 0Z" fill="#E8434A" /><path d="M17.5 18c1.5-3.5 7.5-3.5 9 0-1.5 2-7.5 2-9 0Z" fill="#B01234" /><circle cx="22" cy="17" r="2" fill="#C9932B" /></g>
  </svg>
);
/** Texto largo → título corto (primera frase) + detalle; así el aviso nunca se corta ni se hace enorme. */
function partir(t) {
  const texto = String(t || '').trim();
  if (texto.length <= 90) return { titulo: '', cuerpo: texto };
  const i = texto.search(/[.:;]\s/);
  if (i > 12 && i < 120) return { titulo: texto.slice(0, i + 1).replace(/[:;]$/, '.'), cuerpo: texto.slice(i + 2).trim() };
  return { titulo: '', cuerpo: texto };
}

/** Avisos flotantes abajo a la izquierda: tarjeta clara con ícono, texto, botón opcional y barra que muestra cuánto queda. */
export default function Toasts() {
  const [lista, setLista] = useState([]);
  const n = useRef(0);
  const ir = useNavigate();
  const cerrar = useCallback(id => setLista(l => l.filter(x => x.id !== id)), []);
  useEffect(() => {
    const alAvisar = e => {
      // Si la rosa del festejo ya está diciendo la confirmación, no se repite en un aviso pequeño (el festejo se dispara en este mismo instante).
      const llegada = performance.now();
      const mostrar = () => {
        if ((e.detail.tipo || 'ok') === 'ok' && !e.detail.ruta && window.__festejoT && window.__festejoT >= llegada - 80) return;
        poner(e);
      };
      setTimeout(mostrar, 40);
    };
    const poner = e => {
      const id = ++n.current, d = e.detail, largo = String(d.texto || '').length, ms = d.tipo === 'error' ? (d.ruta ? 9000 : 6500) : Math.min(9000, 3200 + largo * 28);
      setLista(l => [...l.slice(-3), { id, ms, ...d }]);
      setTimeout(() => cerrar(id), ms);
    };
    window.addEventListener('tm-aviso', alAvisar);
    return () => window.removeEventListener('tm-aviso', alAvisar);
  }, [cerrar]);
  if (!lista.length) return null;
  return (
    <div className="toasts" role="status" aria-live="polite">
      {lista.map(t => { const p = t.titulo ? { titulo: t.titulo, cuerpo: t.texto } : partir(t.texto); return (
        <div key={t.id} className={`toast toast-${t.tipo || 'ok'}${t.tematico ? ' toast-tema' : ''}${(t.tipo || 'ok') === 'ok' && !t.tematico ? ' toast-rosa' : ''}`} style={{ '--dur': `${t.ms}ms` }}>
          <span className="ti-icono">{t.tematico ? <FlorTriste /> : (t.tipo || 'ok') === 'ok' ? <RosaFlorece /> : <i className={`fa-solid ${ICONO[t.tipo] || ICONO.ok}`}></i>}</span>
          <div className="ti-texto">{p.titulo && <strong>{p.titulo}</strong>}<span className={p.titulo ? 'ti-detalle' : ''}>{p.cuerpo}</span></div>
          {t.ruta && <button className="ti-accion" onClick={() => { cerrar(t.id); ir(t.ruta); }}>{t.etiqueta || 'Ver'}</button>}
          <button className="ti-cerrar" aria-label="Cerrar aviso" onClick={() => cerrar(t.id)}><i className="fa-solid fa-xmark"></i></button>
        </div>
      ); })}
    </div>
  );
}
