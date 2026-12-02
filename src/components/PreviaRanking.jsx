import { useEffect, useState } from 'react';
import VistaPreviaImagen, { ModalVistaImagen } from './VistaPreviaImagen';
import { htmlRankingParaImagen } from '../lib/imagenRankingDatos';
import { rangoHoras } from '../lib/horario';
import Nuevo from './Nuevo';

/** La foto del ranking tal cual se descarga (PNG/JPG), dentro de la app y grande: mismo encabezado, tarjetas, estados y tabla. */
export default function PreviaRanking({ tipo, filas, cfg, fecha, fechaISO = null, titulo }) {
  const horas = rangoHoras(filas, cfg || {}, { fecha: fechaISO, historico: tipo === 'historico' });
  const [html, setHtml] = useState(null), [ampliada, setAmpliada] = useState(false), [horiz, setHoriz] = useState(false);
  // La foto se dibuja en un momento libre, DESPUÉS de mostrar la pantalla (así entrar a Reportes no se traba).
  useEffect(() => {
    let vivo = true, id;
    const libre = typeof requestIdleCallback === 'function' ? f => requestIdleCallback(f, { timeout: 700 }) : f => setTimeout(f, 60);
    htmlRankingParaImagen({ tipo, filas, cfg, fecha, fechaISO }).then(h => { if (vivo) id = libre(() => { if (vivo) setHtml(h); }); });
    return () => { vivo = false; if (id && typeof cancelIdleCallback === 'function') cancelIdleCallback(id); };
  }, [tipo, filas, cfg, fecha, fechaISO]);
  return (
    <div className="vp-seccion">
      <div className="vp-seccion-cab">
        <div>
          <h2 style={{ marginBottom: 4 }}><i className="fa-solid fa-image" style={{ color: 'var(--primary)', marginRight: 8 }}></i>{titulo}</h2>
          <div className="horario-chip" title={horas.origen === 'datos' ? 'Desde la primera hora hasta la última que traen los datos' : horas.origen === 'media-jornada' ? 'Miércoles y sábado son media jornada: de 6 a 12, salvo que los datos digan otra cosa' : 'La jornada configurada'}><i className="fa-regular fa-clock"></i> Horario: <strong>{horas.texto}</strong><Nuevo id="horario-duracion" /></div>
          <p className="vp-nota"><i className="fa-solid fa-circle-info"></i> Así se verá la imagen que descargues (PNG o JPG). Cada estado se ve igual aquí y en la foto.</p>
        </div>
        <div className="vp-botones-previa">
          <button className="btn-secondary" onClick={() => { setHoriz(true); setAmpliada(true); }} disabled={!html} title="Abre la imagen y la pone en horizontal automáticamente"><i className="fa-solid fa-rotate"></i> Horizontal</button>
          <button className="btn-secondary" onClick={() => { setHoriz(false); setAmpliada(true); }} disabled={!html}><i className="fa-solid fa-expand"></i> Pantalla completa</button>
        </div>
      </div>
      {html ? <VistaPreviaImagen html={html} etiqueta={titulo} escalaMax={1.6} /> : <p style={{ color: 'var(--gray)' }}><i className="fa-solid fa-spinner fa-spin"></i> Armando la vista previa…</p>}
      {ampliada && <ModalVistaImagen titulo={titulo} html={html} inicialCompleta inicialHorizontal={horiz} onCerrar={() => setAmpliada(false)} />}
    </div>
  );
}
