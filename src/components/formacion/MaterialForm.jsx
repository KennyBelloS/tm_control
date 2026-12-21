import { MATERIAL } from '../../lib/formacionContenido';

/** MATERIAL DE FORMACIÓN: cápsulas en video (con subtítulos). Se cargan solo cuando se abren. v1.60: sin las fotos de las fichas; v1.65: sin los audios (pedido del usuario: su contenido quedó en la presentación «Los 10 dojos» de la pestaña Dojos). */
export default function MaterialForm() {
  return (
    <section className="fo-material">
      <h3><i className="fa-solid fa-play"></i> Videos</h3>
      <div className="fo-mat-videos">{MATERIAL.videos.map(v => <article key={v.id} className="fo-mat-card">
        <video controls preload="none" poster={v.poster} playsInline><source src={v.src} type="video/mp4" />{v.subtitulos && <track kind="subtitles" src={v.subtitulos} srcLang="es" label="Español" default />}</video>
        <h4>{v.t} <small>{v.dur}</small></h4><p>{v.d}</p>
      </article>)}</div>

      <p className="fo-nota-graf"><span>Lo que explicaban los 10 dojos en audio ahora está en la pestaña <b>Dojos</b> → «Presentación de los 10 dojos» (para presentar, leer o descargar en PDF).</span></p>
    </section>
  );
}
