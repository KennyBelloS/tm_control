import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GUIAS, guiaVista, marcarGuiaVista } from '../lib/guias';
import { useAtrasCierra } from '../lib/atrasCierra';

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Reproductor de una guía en video con capítulos. */
export function ReproductorGuia({ modulo, onClose }) {
  useAtrasCierra(true, onClose);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const g = GUIAS[modulo];
  const ref = useRef(null);
  const [t, setT] = useState(0), [falla, setFalla] = useState(false);
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); document.documentElement.dataset.guiaAbierta = '';
    return () => { window.removeEventListener('keydown', k); delete document.documentElement.dataset.guiaAbierta; };
  }, [onClose]);
  const caps = g?.capitulos || [];
  const actual = caps.reduce((a, c, i) => (t >= c.t ? i : a), 0);
  const lista = useRef(null);
  useEffect(() => { lista.current?.querySelector('li.on')?.scrollIntoView?.({ block: 'nearest' }); }, [actual]);
  if (!g) return null;
  const saltar = s => { const v = ref.current; if (!v) return; v.currentTime = s; v.play?.().catch(() => {}); };

  return createPortal(
    <div className="gv-fondo" role="dialog" aria-modal="true" aria-label={g.titulo} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="gv">
        <header>
          <div><small><i className="fa-solid fa-play"></i> Guía en video</small><h3>{g.titulo}</h3>
            <p>Así se usa normalmente, paso a paso, con leyendas. Puedes saltar a cada parte en la lista.</p></div>
          <button className="cph-x" autoFocus onClick={onClose} aria-label="Cerrar la guía"><i className="fa-solid fa-xmark"></i></button>
        </header>
        <div className="gv-cuerpo">
          <div className="gv-video">
            {falla
              ? <div className="gv-falla"><i className="fa-solid fa-circle-info"></i><p>No se pudo abrir el video en este momento (revisa la conexión). Puedes cerrarlo y verlo después con el botón <b>Video guía</b>.</p></div>
              : <video ref={ref} src={g.src} poster={g.poster} controls autoPlay playsInline preload="metadata" onTimeUpdate={e => setT(e.currentTarget.currentTime)} onError={() => setFalla(true)} />}
          </div>
          {caps.length > 0 && <ol className="gv-caps" ref={lista}>{caps.map((c, i) => (
            <li key={i} className={`${c.parte ? 'parte' : ''} ${i === actual ? 'on' : ''}`}>
              <button type="button" onClick={() => saltar(c.t)}><span>{mmss(c.t)}</span><b>{c.titulo}</b></button>
            </li>))}</ol>}
        </div>
        <footer><span>Se abre sola la primera vez de cada temporada. Para verla otra vez: botón <b>Video guía</b> arriba del módulo.</span>
          <button className="btn btn-primary btn-sm" onClick={onClose}>Entendido</button></footer>
      </div>
    </div>, document.body
  );
}

/**
 * Botón «Video guía» + apertura automática la primera vez en la temporada.
 * auto=true: se abre sola si en este navegador aún no se vio la guía de esta temporada.
 */
export default function GuiaVideo({ modulo, temporadaId, auto = true, compacto = false }) {
  const [abierta, setAbierta] = useState(false);
  useEffect(() => {
    if (!auto || temporadaId == null || guiaVista(modulo, temporadaId)) return undefined;
    const id = setTimeout(() => setAbierta(true), 900);           // deja que la pantalla termine de cargar
    return () => clearTimeout(id);
  }, [auto, modulo, temporadaId]);
  useEffect(() => {
    const f = e => { if (e.detail?.modulo === modulo) setAbierta(true); };
    window.addEventListener('tm-guia', f); return () => window.removeEventListener('tm-guia', f);
  }, [modulo]);
  const cerrar = () => { setAbierta(false); marcarGuiaVista(modulo, temporadaId); };
  return (
    <>
      <button type="button" className={`btn btn-secondary btn-sm gv-boton ${compacto ? 'compacto' : ''}`} onClick={() => setAbierta(true)} title="Ver la guía en video de este módulo">
        <i className="fa-solid fa-play"></i> <span>Video guía</span>
      </button>
      {abierta && <ReproductorGuia modulo={modulo} onClose={cerrar} />}
    </>
  );
}
