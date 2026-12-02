/* Plano de mesas: cada persona activa como una ficha con su mesa y su % de la meta (del último Turno Actual cargado). Solo lectura. */
import { useEffect, useMemo, useState } from 'react';
import { getActual, getConfig } from '../lib/db';
import { agregarTurnoActualPorPersona } from '../lib/calculos';
import { mesaTexto } from '../lib/mesa';

const nivel = p => p == null ? 'na' : p >= 110 ? 'a' : p >= 100 ? 'b' : p >= 90 ? 'c' : 'd';
const fmt = n => Number(n || 0).toLocaleString('es-CO');

export default function PlanoMesas({ personas = [] }) {
  const [datos, setDatos] = useState({ mapa: new Map(), meta: 470, fecha: null });
  const [sel, setSel] = useState(null);
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const [filas, cfg] = await Promise.all([getActual(), getConfig()]);
        const fecha = filas.reduce((m, r) => (r.fecha > m ? r.fecha : m), '');
        const agr = agregarTurnoActualPorPersona(filas.filter(r => r.fecha === fecha));
        if (vivo) setDatos({ mapa: new Map(agr.map(a => [a.colaborador_id, a])), meta: Number(cfg?.metaHora) || 470, fecha: fecha || null });
      } catch { /* sin datos: el plano muestra solo las mesas */ }
    })();
    return () => { vivo = false; };
  }, []);
  const fichas = useMemo(() => personas.map(p => {
    const a = datos.mapa.get(p.id), pct = a ? Math.round((Number(a.rendimiento) || 0) / datos.meta * 100) : null;
    return { p, a, pct, mesa: mesaTexto(p.mesa) };
  }).sort((x, y) => String(x.mesa).localeCompare(String(y.mesa), 'es', { numeric: true })), [personas, datos]);
  if (!personas.length) return null;
  const actual = fichas.find(f => f.p.id === sel) || null;
  return <section className="pm" aria-label="Plano de mesas">
    <header className="pm-cab"><div><small>Plantilla {datos.fecha ? `· último turno ${datos.fecha}` : ''}</small><b className="pm-n">{personas.length}<span>personas activas</span></b></div>
      <ul className="pm-ley"><li className="a">110+</li><li className="b">100–109</li><li className="c">90–99</li><li className="d">&lt; 90</li></ul></header>
    <div className="pm-cuerpo">
      <div className="pm-rejilla">{fichas.map(f => <button key={f.p.id} type="button" className={`pm-f ${nivel(f.pct)} ${sel === f.p.id ? 'on' : ''}`} onClick={() => setSel(f.p.id === sel ? null : f.p.id)} title={f.p.nombre} aria-pressed={sel === f.p.id}>
        <small>Mesa {f.mesa}</small><b>{f.pct == null ? '—' : <>{f.pct}<i>%</i></>}</b></button>)}</div>
      <aside className="pm-det">{actual ? <>
        <small>Mesa {actual.mesa} · seleccionada</small>
        <div className="pm-quien"><span>{String(actual.p.nombre || '?').split(' ').slice(0, 2).map(s => s[0]).join('')}</span><div><b>{actual.p.nombre}</b><em>{actual.p.rol || 'Sin rol'}</em></div></div>
        {actual.a ? <><strong className="pm-pct">{actual.pct}<i>%</i></strong><p>{fmt(Math.round(actual.a.rendimiento))} t/h · meta {datos.meta} t/h</p>
          <dl><div><dt>Total tallos</dt><dd>{fmt(actual.a.total_tallos)}</dd></div><div><dt>Tiempo trabajado</dt><dd>{(actual.a.tiempo_real_horas ?? 0).toFixed ? Number(actual.a.tiempo_real_horas || 0).toFixed(1) : '—'} h</dd></div></dl></>
          : <p className="pm-vacio">Sin datos en el último Turno Actual cargado.</p>}
      </> : <p className="pm-vacio">Toca una mesa para ver a la persona y su rendimiento del último turno.</p>}</aside>
    </div></section>;
}
