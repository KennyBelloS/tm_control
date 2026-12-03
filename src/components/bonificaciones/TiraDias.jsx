import { fFecha } from './util';

/** Tira de días de la temporada para filtrar una pestaña. Con «todos» aparece además el botón «Toda la temporada» (valor null). */
export default function TiraDias({ L, fecha, setFecha, todos = false, marca }) {
  const i = fecha ? L.fechas.indexOf(fecha) : -1;
  return (
    <div className="bon-dias" role="tablist" aria-label="Días de la temporada">
      {todos && <button role="tab" aria-selected={fecha == null} className={`btn btn-sm ${fecha == null ? 'btn-primary' : 'btn-secondary'} bon-todos`} onClick={() => setFecha(null)}>Toda la temporada</button>}
      <button className="btn btn-secondary btn-sm" disabled={i <= 0} onClick={() => setFecha(L.fechas[i - 1])} aria-label="Día anterior"><i className="fa-solid fa-chevron-left"></i></button>
      <div className="bon-dias-lista">
        {L.fechas.map(f => { const m = marca?.(f); return (
          <button key={f} role="tab" aria-selected={f === fecha} className={`bon-chip-dia ${f === fecha ? 'activo' : ''} ${m === false ? 'falta' : m === true ? 'ok' : ''}`} onClick={() => setFecha(f)} title={fFecha(f, true)}>
            <small>{fFecha(f, true).split(' ')[0]}</small><b>{Number(f.slice(8))}</b></button>); })}
      </div>
      <button className="btn btn-secondary btn-sm" disabled={i < 0 || i >= L.fechas.length - 1} onClick={() => setFecha(L.fechas[i + 1])} aria-label="Día siguiente"><i className="fa-solid fa-chevron-right"></i></button>
    </div>
  );
}
