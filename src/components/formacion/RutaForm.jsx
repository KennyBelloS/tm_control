/**
 * v1.58.0 · RUTA DE FORMACIÓN: las fichas plastificadas de la «Ruta de aprendizaje · Postcosecha» (Falcon Farms) en versión digital:
 * fundamentos de la instrucción, comunicación efectiva, ayuda frecuente, hojas de desglose y listas de verificación de cada proceso.
 * La página vive en public/formacion/ruta.html (adaptada a los colores de la marca) y se abre aquí dentro.
 */
import { recargarLimpio } from '../../lib/actualizacionApp';

export default function RutaForm() {
  return (
    <section className="fo-ruta">
      <p className="fo-nota-graf"><i className="fa-solid fa-hand-pointer"></i> <span>Pasa las fichas con las flechas, deslizando o con el teclado (← →). Toca un paso de una hoja de desglose para resaltarlo y marca los ítems de una lista de verificación para practicar. <a href="/formacion/ruta.html" target="_blank" rel="noopener">Abrir en pantalla completa</a></span></p>
      <p className="fo-nota-graf fo-ruta-ayuda"><i className="fa-solid fa-rotate"></i> <span>¿Se ve en blanco en el teléfono? <button type="button" className="fo-link" onClick={recargarLimpio}>Bajar la última versión y recargar</button> (como Ctrl + Shift + R; no se cierra la sesión).</span></p>
      <iframe className="fo-ruta-marco" src="/formacion/ruta.html" title="Ruta de formación · fichas de postcosecha" />
    </section>
  );
}
