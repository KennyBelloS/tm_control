import { useMemo } from 'react';
import { fmt$, fmtN, fFecha } from './util';
import { pagadoPorPersona } from '../../lib/bonificaciones/calculo';

/** Estado de un día: qué ya está y qué falta para que la bonificación sea confiable. */
export function estadoDia(d, params, lineasUsadas) {
  const falta = [];
  if (d.metaG == null || d.datoG == null) falta.push('meta o ejecutado global');
  if (lineasUsadas.some(n => d.lineas[n]?.pct == null)) falta.push('meta o ejecutado de alguna línea');
  if (d.empPct == null && params._usaEmpaque) falta.push('cajas de empaque');
  if (d.rendGeneral == null && params._usaGeneral) falta.push('rendimiento general');
  if (params.exigir_marcacion && d.marcaciones === 0) falta.push('marcación de horas');
  return { falta, completo: falta.length === 0 };
}

export default function ResumenBon({ D, L, t, hasta, irA }) {
  const pagado = useMemo(() => pagadoPorPersona(D.cortes), [D.cortes]);
  const totalPagado = [...pagado.values()].reduce((a, b) => a + b, 0);
  const usa = useMemo(() => {
    const f = new Set(L.filas.map(x => x.fuente));
    const lineas = [...new Set(L.filas.filter(x => (x.fuente === 'linea' || x.fuente === 'formadores') && x.linea != null).map(x => x.linea))].sort((a, b) => a - b);
    return { params: { ...D.params, _usaEmpaque: f.has('empaque'), _usaGeneral: f.has('general') }, lineas };
  }, [L, D.params]);
  const dias = L.porDia.map(d => ({ ...d, estado: estadoDia(d, usa.params, usa.lineas) }));
  const maxDia = Math.max(1, ...dias.map(d => d.total));
  const revisar = useMemo(() => {
    const m = new Map();
    for (const f of L.filas) for (const r of f.revisar) { const k = r.replace(/\d+(\.\d+)?/g, '#'); const x = m.get(k) || { texto: r, veces: 0, dias: new Set() }; x.veces++; x.dias.add(f.fecha); m.set(k, x); }
    return [...m.values()].sort((a, b) => b.veces - a.veces);
  }, [L]);
  const grupos = useMemo(() => {
    const m = new Map();
    for (const s of L.resumen) {
      const f = L.filas.find(x => x.id === s.id);
      const k = f?.paquete ? `${f.paquete}` : '—';
      const g = m.get(k) || { paquete: k, nombre: D.params.paquetes[k]?.nombre || 'Sin paquete', personas: 0, total: 0 };
      g.personas++; g.total += s.pagable; m.set(k, g);
    }
    return [...m.values()].sort((a, b) => b.total - a.total);
  }, [L, D.params]);
  const diasCompletos = dias.filter(d => d.estado.completo).length;

  if (!D.personas.length) return (
    <div className="panel bon-empezar">
      <h2><i className="fa-solid fa-flag-checkered"></i> Para empezar</h2>
      <ol>
        <li><b>Personas:</b> sube la base de la temporada (como la hoja BASE INICIAL) o súmalas desde el catálogo de Personas.</li>
        <li><b>Parámetros:</b> revisa los montos y escalones. Vienen con los valores de Día de la Madre 2026; cámbialos si esta temporada paga distinto.</li>
        <li><b>Día a día:</b> cada día escribe la meta de cada línea, las cajas de empaque y el rendimiento general, y sube la marcación, las ausencias y la calidad.</li>
        <li><b>Liquidación y Cortes:</b> mira cuánto gana cada persona y cierra los cortes de pago.</li>
      </ol>
      <button className="btn btn-primary" onClick={() => irA('personas')}><i className="fa-solid fa-users"></i> Ir a Personas</button>
    </div>
  );

  return (
    <div className="bon-resumen">
      <section className="cards bon-kpis">
        <div className="card"><div className="icon"><i className="fa-solid fa-gift"></i></div><div><span>A pagar hasta {fFecha(hasta)}</span><h2>{fmt$(L.totales.pagable)}</h2><small>{fmtN(L.resumen.length)} personas · {fmtN(L.fechas.length)} de {fmtN(D.params.dias)} días</small></div></div>
        <div className="card acento-oro"><div className="icon"><i className="fa-solid fa-flag-checkered"></i></div><div><span>Pagado en cortes</span><h2>{fmt$(totalPagado)}</h2><small>{D.cortes.length} corte{D.cortes.length === 1 ? '' : 's'}</small></div></div>
        <div className="card"><div className="icon"><i className="fa-solid fa-hourglass-half"></i></div><div><span>Pendiente por pagar</span><h2>{fmt$(Math.max(0, L.totales.pagable - totalPagado))}</h2><small>lo ganado menos lo ya pagado</small></div></div>
        <div className={`card ${diasCompletos < dias.length ? 'acento-vino' : ''}`}><div className="icon"><i className="fa-solid fa-clipboard-check"></i></div><div><span>Días con datos completos</span><h2>{diasCompletos} / {dias.length}</h2><small>{revisar.length ? `${fmtN(revisar.reduce((a, r) => a + r.veces, 0))} casos por revisar` : 'sin casos por revisar'}</small></div></div>
      </section>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-chart-column"></i> Bonificación de cada día</h2><p>Toca un día para completar o corregir sus datos.</p></div></div>
        <div className="bon-barras" role="list">
          {dias.map(d => (
            <button key={d.fecha} role="listitem" className={`bon-barra ${d.estado.completo ? 'ok' : 'falta'}`} onClick={() => irA('dia', d.fecha)} title={`${fFecha(d.fecha, true)}: ${fmt$(d.total)} · ${d.cobran} de ${d.personas} cobran${d.estado.falta.length ? ' · Falta: ' + d.estado.falta.join(', ') : ''}`}>
              <span className="bon-barra-valor">{d.total >= 1e6 ? (d.total / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' M' : Math.round(d.total / 1000) + ' k'}</span>
              <span className="bon-barra-col"><i style={{ transform: `scaleY(${d.total / maxDia})` }}></i></span>
              <span className="bon-barra-dia">{fFecha(d.fecha, true).replace(/ \w+$/, '')}</span>
              <span className={`bon-barra-estado ${d.estado.completo ? 'ok' : 'falta'}`}>{d.estado.completo ? <i className="fa-solid fa-check"></i> : <i className="fa-solid fa-triangle-exclamation"></i>}</span>
            </button>
          ))}
        </div>
        <p className="bon-nota"><i className="fa-solid fa-circle-info"></i> Verde: el día tiene todo. Amarillo: le falta algún dato (pasa el cursor o tócalo para ver qué).</p>
      </section>

      <div className="bon-dos">
        <section className="panel">
          <div className="panel-header"><div><h2><i className="fa-solid fa-chart-pie"></i> En qué se va la plata</h2></div></div>
          {[['Rendimiento', L.totales.rend], ['Presentismo', L.totales.presentismo], ['Calidad', L.totales.calidad], ['Meta global', L.totales.metaGlobal], ['Descuento por restricción', -L.totales.descuento]].filter(([, v]) => v).map(([n, v]) => (
            <div key={n} className="bon-concepto"><span>{n}</span><span className="bon-concepto-barra"><i style={{ transform: `scaleX(${Math.abs(v) / Math.max(1, L.totales.total)})` }}></i></span><b>{fmt$(v)}</b></div>
          ))}
          {L.totales.total !== L.totales.pagable && <p className="bon-nota"><i className="fa-solid fa-circle-info"></i> Ganado {fmt$(L.totales.total)}; a pagar {fmt$(L.totales.pagable)}: la diferencia es de retirados o de quien pasó el tope de ausencias.</p>}
        </section>
        <section className="panel">
          <div className="panel-header"><div><h2><i className="fa-solid fa-layer-group"></i> Por paquete</h2></div></div>
          <div className="table-wrapper"><table className="bon-tabla"><thead><tr><th>Paquete</th><th className="num">Personas</th><th className="num">A pagar</th></tr></thead>
            <tbody>{grupos.map(g => <tr key={g.paquete}><td><span className="bon-paq">{g.paquete}</span> {g.nombre}</td><td className="num">{fmtN(g.personas)}</td><td className="num">{fmt$(g.total)}</td></tr>)}</tbody></table></div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-triangle-exclamation"></i> Por revisar</h2><p>Casos en que falta un dato o el dato parece errado. Mientras no se corrijan, esa parte se paga en $0.</p></div></div>
        {!revisar.length ? <p className="bon-vacio"><i className="fa-solid fa-circle-check"></i> Nada por revisar.</p> : (
          <ul className="bon-revisar">{revisar.slice(0, 12).map(r => (
            <li key={r.texto}><b>{fmtN(r.veces)}</b> <span>{r.texto}</span> <small>en {r.dias.size} día{r.dias.size === 1 ? '' : 's'}</small>
              <button className="btn btn-secondary btn-sm" onClick={() => irA('dia', [...r.dias].sort().at(-1))}>Ver el último día</button></li>
          ))}</ul>
        )}
      </section>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-ranking-star"></i> Quiénes más ganan</h2><p>Las 15 personas con más bonificación ganada hasta hoy (como la tabla de la hoja «Hoja6» del Excel). Toda la lista está en Liquidación.</p></div>
          <button className="btn btn-secondary btn-sm" onClick={() => irA('liquidacion')}>Ver la liquidación</button></div>
        <div className="table-wrapper"><table className="bon-tabla">
          <thead><tr><th>#</th><th>Nombre</th><th>Rol</th><th className="num">Días que cobra</th><th className="num">Ganado</th></tr></thead>
          <tbody>{[...L.resumen].sort((a, b) => b.total - a.total).slice(0, 15).map((s, i) => <tr key={s.id}><td>{i + 1}</td><td className="bon-nombre"><b>{s.nombre}</b><small className="bon-origen">{s.id}</small></td><td>{s.rol || '—'}</td><td className="num">{fmtN(s.diasCobra)}</td><td className="num"><b>{fmt$(s.total)}</b></td></tr>)}</tbody>
        </table></div>
      </section>
    </div>
  );
}
