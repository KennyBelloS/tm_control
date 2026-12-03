import { useMemo, useState } from 'react';
import TiraDias from './TiraDias';
import CargaArchivoBon from './CargaArchivoBon';
import { fmtN, fFecha, lineaTxt, numONull, guardarCambioDia } from './util';

const POR_PAGINA = 80;
const h = v => (v == null ? '—' : `${fmtN(v, 2)} h`);

/**
 * HORAS EXTRAS (hojas EXTRAS y EXTRAS 13-16 del Excel, que estaban ocultas). Cuántas horas extra hace cada persona, por día y en la temporada.
 * Se suben con la marcación (columna «hours») o con el reporte de incidencias de nómina (HORA EXTRA DIURNA/NOCTURNA, Unidades); también se corrigen a mano.
 * No cambian el pago de nadie: solo informan (en el Excel servían para el descuento por restricción, que se maneja en Parámetros).
 */
export default function ExtrasBon(ctx) {
  const { D, L, t, actualizar, soloLectura, fechaDia, setFechaDia } = ctx;
  const [fecha, setFecha] = useState(fechaDia && L.fechas.includes(fechaDia) ? fechaDia : L.fechas.at(-1) ?? null);
  const [q, setQ] = useState(''), [verTodos, setVerTodos] = useState(false), [pagina, setPagina] = useState(1);
  const elegir = f => { setFecha(f); setPagina(1); if (f) setFechaDia(f); };
  const dia = fecha ? L.porDia.find(d => d.fecha === fecha) : null;
  const filasDia = useMemo(() => (fecha ? L.filas.filter(x => x.fecha === fecha) : []), [L.filas, fecha]);
  const visibles = useMemo(() => {
    const t2 = q.trim().toUpperCase();
    return filasDia.filter(f => (verTodos || f.horas > 0) && (!t2 || f.nombre.toUpperCase().includes(t2) || String(f.id).includes(t2) || (f.rol || '').includes(t2)))
      .sort((a, b) => (Number(b.horas) || 0) - (Number(a.horas) || 0) || a.nombre.localeCompare(b.nombre));
  }, [filasDia, q, verTodos]);
  const personas = useMemo(() => {
    const t2 = q.trim().toUpperCase();
    return L.resumen.filter(s => s.horasExtras > 0 && (!t2 || s.nombre.toUpperCase().includes(t2) || String(s.id).includes(t2))).sort((a, b) => b.horasExtras - a.horasExtras);
  }, [L.resumen, q]);
  const totalTemp = L.resumen.reduce((a, s) => a + s.horasExtras, 0), conExtrasTemp = L.resumen.filter(s => s.horasExtras > 0).length;

  async function exportar() {
    const { exportarTabla } = await import('../../lib/bonificaciones/archivos');
    exportarTabla(L.filas.filter(f => f.horas > 0).map(f => ({ Fecha: f.fecha, 'Código': f.id, Nombre: f.nombre, 'Rol del día': f.rol, 'Línea': f.linea ?? '', 'Horas extras': Number(f.horas) })), 'Horas extras', `Horas extras ${t.nombre}`);
  }

  return (
    <div className="bon-dia">
      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-stopwatch"></i> Horas extras</h2>
          <p>Cuántas horas extra hace cada persona, por día y en toda la temporada. Se suben con la <b>marcación</b> (columna «hours») o con el <b>reporte de incidencias</b> de nómina (HORA EXTRA DIURNA / NOCTURNA, Unidades). Solo informan: no cambian el pago.</p></div>
          <button className="btn btn-secondary btn-sm" onClick={exportar}><i className="fa-solid fa-file-excel"></i> Descargar</button></div>
        <TiraDias L={L} fecha={fecha} setFecha={elegir} todos marca={f => ((L.porDia.find(d => d.fecha === f)?.conExtras || 0) > 0 ? true : undefined)} />
      </section>

      {!soloLectura && (
        <section className="panel">
          <div className="panel-header"><div><h2><i className="fa-solid fa-file-import"></i> Subir horas extras (uno o varios días)</h2><p>Si una persona tiene varias filas el mismo día, se suman. Subir horas extras no cambia la asistencia.</p></div></div>
          <div className="bon-cargas"><CargaArchivoBon tipo="extras" D={D} t={t} actualizar={actualizar} fechaPlantilla={fecha || ''} /></div>
        </section>
      )}

      {fecha && dia ? (
        <>
          <section className="bon-kpis">
            <div className="bon-kpi"><span>Horas extras el {fFecha(fecha, true)}</span><b>{h(dia.horasExtras)}</b><small>entre todos</small></div>
            <div className="bon-kpi"><span>Personas con extras</span><b>{fmtN(dia.conExtras)}</b><small>de {fmtN(dia.personas)}</small></div>
            <div className="bon-kpi"><span>Promedio por persona</span><b>{h(dia.conExtras ? dia.horasExtras / dia.conExtras : null)}</b><small>de quienes hicieron extras</small></div>
          </section>
          <section className="panel">
            <div className="bon-filtros">
              <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar nombre, código o rol…" value={q} onChange={e => setQ(e.target.value)} /></label>
              <label className="bon-check"><input type="checkbox" checked={verTodos} onChange={e => setVerTodos(e.target.checked)} /> Ver también a quienes no hicieron extras (para escribirlas a mano)</label>
            </div>
            <div className="table-wrapper"><table className="bon-tabla bon-movil" data-sin-tarjetas>
              <thead><tr><th>Código</th><th>Nombre</th><th>Rol del día</th><th>Línea</th><th className="num">Horas extras</th></tr></thead>
              <tbody>{visibles.slice(0, pagina * POR_PAGINA).map(f => { const dp = D.diaPersona.get(`${fecha}|${f.id}`) || {}; return (
                <tr key={f.id}><td>{f.id}</td><td className="bon-nombre">{f.nombre}</td><td>{f.rol || '—'}</td><td>{lineaTxt(f.linea)}</td>
                  <td className="num"><input className="bon-in-corto" type="number" min="0" max="24" step="0.25" disabled={soloLectura} defaultValue={dp.horas ?? ''} key={`h${fecha}${f.id}${dp.horas}`}
                    onBlur={e => { const v = numONull(e.target.value); const n = v == null ? null : Math.min(24, Math.max(0, v)); if (n !== (dp.horas ?? null)) guardarCambioDia(ctx, fecha, f.id, { horas: n }, ['horas']); }} aria-label="Horas extras" /></td></tr>); })}</tbody>
            </table></div>
            {visibles.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(p => p + 1)}>Mostrar más</button></div>}
            {!visibles.length && <p className="bon-vacio">{verTodos ? 'Nadie coincide con la búsqueda.' : 'Nadie tiene horas extras este día. Súbelas arriba o marca «Ver también…» para escribirlas a mano.'}</p>}
          </section>
        </>
      ) : (
        <>
          <section className="bon-kpis">
            <div className="bon-kpi"><span>Horas extras de la temporada</span><b>{h(totalTemp)}</b><small>{fmtN(conExtrasTemp)} personas</small></div>
            <div className="bon-kpi"><span>Promedio por persona</span><b>{h(conExtrasTemp ? totalTemp / conExtrasTemp : null)}</b><small>de quienes hicieron extras</small></div>
          </section>
          <section className="panel">
            <div className="panel-header"><div><h2>Horas extras por día</h2><p>Toca un día para verlo.</p></div></div>
            <div className="table-wrapper"><table className="bon-tabla">
              <thead><tr><th>Día</th><th className="num">Horas</th><th className="num">Personas</th></tr></thead>
              <tbody>{L.porDia.map(d => <tr key={d.fecha} className="bon-fila-clic" onClick={() => elegir(d.fecha)}><td>{fFecha(d.fecha, true)}</td><td className="num">{h(d.horasExtras)}</td><td className="num">{fmtN(d.conExtras)}</td></tr>)}</tbody>
            </table></div>
          </section>
          <section className="panel">
            <div className="panel-header"><div><h2>Horas extras por persona</h2><p>Como la tabla de la hoja EXTRAS: días con extras y total de horas, primero quienes más hacen.</p></div></div>
            <div className="bon-filtros"><label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar…" value={q} onChange={e => setQ(e.target.value)} /></label></div>
            <div className="table-wrapper"><table className="bon-tabla">
              <thead><tr><th>Nombre</th><th>Rol</th><th className="num">Días con extras</th><th className="num">Horas</th><th className="num">Promedio por día</th></tr></thead>
              <tbody>{personas.slice(0, pagina * POR_PAGINA).map(s => <tr key={s.id}><td className="bon-nombre"><b>{s.nombre}</b><small className="bon-origen">{s.id}</small></td><td>{s.rol || '—'}</td><td className="num">{fmtN(s.diasExtras)}</td><td className="num">{h(s.horasExtras)}</td><td className="num">{h(s.horasExtras / s.diasExtras)}</td></tr>)}</tbody>
            </table></div>
            {!personas.length && <p className="bon-vacio">Todavía no hay horas extras subidas en esta temporada.</p>}
            {personas.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(p => p + 1)}>Mostrar más</button></div>}
          </section>
        </>
      )}
    </div>
  );
}
