import { Link } from 'react-router-dom';

/**
 * Estado VACÍO: cuando no hay nada que mostrar, explica por qué y qué hacer (con un botón si hay una acción clara).
 * accion = { texto, to }  (navega)   ó   { texto, onClick }  (hace algo)
 */
export function EstadoVacio({ icono = 'fa-inbox', titulo = 'Sin datos', texto, accion, compacto = false, children }) {
  const boton = accion && (accion.to
    ? <Link className="btn-primary" to={accion.to}>{accion.texto}</Link>
    : <button className="btn-primary" onClick={accion.onClick}>{accion.texto}</button>);
  return (
    <div className={`estado-vacio ${compacto ? 'estado-vacio-compacto' : ''}`} role="status">
      {compacto
        ? <span className="estado-vacio-icono"><i className={`fa-solid ${icono}`}></i></span>
        : <svg className="estado-vacio-vineta" viewBox="0 0 168 104" aria-hidden="true">
            <circle className="ev-sol" cx="132" cy="24" r="11" />
            {[0, 1, 2, 3, 4].map(i => <path key={i} className="ev-surco" d={`M${-6 + i * 4} ${104 - i * 4} Q${60 + i * 8} ${58 + i * 5} ${176} ${50 + i * 9}`} style={{ animationDelay: `${i * 90}ms` }} />)}
            <g className="ev-brote"><path d="M70 74 C70 62 71 54 72 48" /><path d="M72 56 C64 56 60 50 60 44 C67 44 72 49 72 56Z" /><path d="M72 52 C79 50 84 44 84 38 C77 38 72 44 72 52Z" /></g>
            <g className="ev-sello"><circle cx="42" cy="34" r="14" /><foreignObject x="30" y="22" width="24" height="24"><div className="ev-icono"><i className={`fa-solid ${icono}`}></i></div></foreignObject></g>
          </svg>}
      <div className="estado-vacio-texto">
        <strong>{titulo}</strong>
        {texto && <p>{texto}</p>}
        {children && <div className="estado-vacio-extra">{children}</div>}
        {boton}
      </div>
    </div>
  );
}

/** Estado CARGANDO de una tabla: filas "fantasma" con el mismo número de columnas, en vez de un texto suelto. */
export function FilasEsqueleto({ filas = 5, columnas = 6 }) {
  const anchos = [62, 88, 46, 72, 54, 80, 40, 68];
  return (
    <>
      {Array.from({ length: filas }, (_, f) => (
        <tr key={f} className="fila-esqueleto" aria-hidden="true">
          {Array.from({ length: columnas }, (_, c) => (
            <td key={c}><span className="esqueleto esq-linea" style={{ width: `${anchos[(f * 3 + c) % anchos.length]}%` }}></span></td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Estado CARGANDO de un bloque (gráfica, panel, tarjeta). */
export function BloqueCargando({ alto = 140, etiqueta = 'Cargando…' }) {
  return <div className="esqueleto bloque-cargando" style={{ height: alto }} role="status" aria-label={etiqueta}></div>;
}

/** Esqueleto de una pantalla de tarjetas (Dashboard): mismas proporciones que lo real, para que no "salte" al cargar. */
export function TarjetasEsqueleto({ tarjetas = 4 }) {
  return (
    <div className="tarjetas-esqueleto" role="status" aria-label="Cargando datos">
      <div className="cards">{Array.from({ length: tarjetas }, (_, i) => <div key={i} className="esqueleto card-esqueleto" style={{ animationDelay: `${i * 90}ms` }}></div>)}</div>
      <div className="esqueleto hero-esqueleto"></div>
    </div>
  );
}
