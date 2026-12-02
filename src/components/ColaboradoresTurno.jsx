/* Colaboradores del turno: tabla con progreso segmentado y estado en píldora. Solo lee lo ya calculado (no escribe nada). */
import { useMemo, useState } from 'react';

const estado = pct => pct >= 100 ? ['ok', 'En meta'] : pct >= 90 ? ['cerca', 'Cerca de meta'] : ['bajo', 'Bajo meta'];
const fmt = n => Number(n || 0).toLocaleString('es-CO');

export default function ColaboradoresTurno({ personas = [], metaHora = 470 }) {
  const [filtro, setFiltro] = useState('todos');
  const [todos, setTodos] = useState(false);
  const filas = useMemo(() => personas.map((p, i) => {
    const pct = metaHora ? Math.round((Number(p.rendimiento) || 0) / metaHora * 100) : 0;
    return { ...p, pct, est: estado(pct), pos: i + 1 };
  }), [personas, metaHora]);
  if (!filas.length) return null;
  const cuenta = k => k === 'todos' ? filas.length : filas.filter(f => f.est[0] === k).length;
  const vista = filas.filter(f => filtro === 'todos' || f.est[0] === filtro);
  const mostrar = todos ? vista : vista.slice(0, 10);
  return <section className="ct" aria-label="Colaboradores del turno">
    <div className="ct-cab"><h2><i className="fa-solid fa-ranking-star"></i> Colaboradores del turno</h2>
      <div className="ct-filtros" role="group" aria-label="Filtrar por estado">
        {[['todos', 'Todos'], ['ok', 'En meta'], ['cerca', 'Cerca'], ['bajo', 'Bajo meta']].map(([k, t]) =>
          <button key={k} type="button" className={`ct-f ${k} ${filtro === k ? 'on' : ''}`} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{t} · {cuenta(k)}</button>)}
      </div></div>
    <div className="ct-tabla" role="table">
      <div className="ct-fila ct-th" role="row"><span>#</span><span>Código</span><span>Colaborador</span><span className="d">Total tallos</span><span className="d">Rendimiento</span><span>Progreso</span><span className="d">% meta</span><span>Estado</span></div>
      {mostrar.map(f => <div key={f.colaborador_id} className={`ct-fila ${f.pos === 1 ? 'lider' : ''}`} role="row">
        <span className="ct-pos" data-l="#">{f.pos}</span>
        <span className="ct-cod" data-l="Código">{f.codigos?.[0] ?? '—'}</span>
        <b className="ct-nom">{f.colaborador}</b>
        <span className="d" data-l="Total tallos">{fmt(f.total_tallos)}</span>
        <span className="d ct-rend" data-l="Rendimiento"><b>{fmt(Math.round(f.rendimiento))}</b> t/h</span>
        <span className={`ct-barra ${f.est[0]}`} style={{ '--p': Math.min(f.pct, 150) }} aria-hidden="true"><i></i><u></u></span>
        <span className="d ct-pct" data-l="% meta"><b>{f.pct}</b>%</span>
        <span className={`ct-pill ${f.est[0]}`}>{f.est[1]}</span>
      </div>)}
    </div>
    {vista.length > 10 && <button type="button" className="ct-mas" onClick={() => setTodos(t => !t)}>{todos ? 'Ver menos' : `Ver los ${vista.length} colaboradores`}</button>}
  </section>;
}
