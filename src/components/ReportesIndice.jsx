/* Índice de reportes: acceso numerado a cada reporte + hoja del resumen del turno. No reemplaza nada: lleva a lo que ya existe. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getActual, getConfig } from '../lib/db';
import { agregarTurnoActualPorPersona } from '../lib/calculos';

const irA = texto => () => { const h = [...document.querySelectorAll('h2,h3')].find(e => e.textContent.includes(texto)); h?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
const fmt = n => Number(n || 0).toLocaleString('es-CO');

export default function ReportesIndice() {
  const [d, setD] = useState(null);
  useEffect(() => {
    let vivo = true;
    (async () => { try {
      const [filas, cfg] = await Promise.all([getActual(), getConfig()]);
      const fecha = filas.reduce((m, r) => (r.fecha > m ? r.fecha : m), ''); const agr = agregarTurnoActualPorPersona(filas.filter(r => r.fecha === fecha));
      const meta = Number(cfg?.metaHora) || 470, tallos = agr.reduce((s, a) => s + a.total_tallos, 0), rend = agr.length ? Math.round(agr.reduce((s, a) => s + (a.rendimiento || 0), 0) / agr.length) : 0;
      if (vivo) setD({ fecha, tallos, rend, meta, top: [...agr].sort((a, b) => b.rendimiento - a.rendimiento).slice(0, 4) });
    } catch { /* sin datos */ } })();
    return () => { vivo = false; };
  }, []);
  const items = [
    ['01', 'Resumen del turno', 'Producción, rendimiento y meta en una página', { ir: irA('Resumen por Línea') }],
    ['02', 'Ranking de colaboradores', 'Posiciones del día, semana o mes', { to: '/ranking' }],
    ['03', 'Boncheo por línea', 'Lo que deberían llevar frente a lo que llevan', { to: '/lineas' }],
    ['04', 'Histórico comparado', 'Hoy contra días anteriores', { to: '/rendimientos' }],
    ['05', 'Devoluciones y clasificación', 'Calidad por bloque y por línea', { ir: irA('Clasificación hora a hora') }]
  ];
  return <section className="ri" aria-label="Índice de reportes">
    <ol className="ri-lista">{items.map(([n, t, s, a]) => <li key={n}>{a.to
      ? <Link to={a.to}><em>{n}</em><span><b>{t}</b><small>{s}</small></span><i className="fa-solid fa-arrow-right"></i></Link>
      : <button type="button" onClick={a.ir}><em>{n}</em><span><b>{t}</b><small>{s}</small></span><i className="fa-solid fa-arrow-right"></i></button>}</li>)}</ol>
    {d && <article className="ri-hoja"><header><small>Torremolinos · Reporte</small><span>{d.fecha}<br />Turno actual</span></header><h3>Resumen del turno</h3>
      <div className="ri-kpi"><div><small>Producción</small><b>{fmt(d.tallos)}</b></div><div><small>Rendimiento</small><b>{d.rend}<i> t/h</i></b></div><div><small>Frente a la meta</small><b>{d.meta ? (d.rend >= d.meta ? '+' : '') + Math.round((d.rend / d.meta - 1) * 100) : 0}<i>%</i></b></div></div>
      <small className="ri-sub">Ranking del turno</small>
      <ol className="ri-rank">{d.top.map((p, i) => <li key={p.colaborador_id}><span>{i + 1}</span><b>{p.colaborador}</b><em>{Math.round(p.rendimiento)} t/h</em><u>{Math.round(p.rendimiento / d.meta * 100)}%</u></li>)}</ol></article>}
  </section>;
}
