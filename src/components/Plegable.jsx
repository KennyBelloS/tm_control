/* Bloque que se muestra cerrado hasta que la persona lo abre (así Reportes no enseña de más). Solo presentación. */
export default function Plegable({ icono, titulo, nota, children }) {
  return <details className="plegable"><summary><i className={`fa-solid ${icono}`}></i> {titulo} {nota && <small>{nota}</small>}<i className="fa-solid fa-chevron-down pl-flecha"></i></summary><div className="plegable-cuerpo">{children}</div></details>;
}
