import { useMemo, useState } from 'react';
import TiraDias from './TiraDias';
import CargaArchivoBon from './CargaArchivoBon';
import { fmt$, fmtN, fFecha, lineaTxt, numONull, guardarCambioDia } from './util';

const POR_PAGINA = 80;
const pct = v => (v == null ? '—' : `${Math.round(v * 1000) / 10} %`);

/**
 * CALIDAD (hoja CALIDAD del Excel). La calidad también se paga: quien vino y tiene su % del día igual o mayor al mínimo (70 % de fábrica)
 * gana el valor diario de calidad; sin dato cuenta como 100 %. Se sube en Excel (uno o varios días) o se escribe a mano.
 */
export default function CalidadBon(ctx) {
  const { D, L, t, actualizar, soloLectura, fechaDia, setFechaDia } = ctx;
  const min = D.params.calidad_minima, sinDato = D.params.calidad_sin_dato;
  const [fecha, setFecha] = useState(fechaDia && L.fechas.includes(fechaDia) ? fechaDia : L.fechas.at(-1) ?? null);
  const [q, setQ] = useState(''), [filtro, setFiltro] = useState('bajo'), [pagina, setPagina] = useState(1);
  const elegir = f => { setFecha(f); setPagina(1); if (f) setFechaDia(f); };
  const dia = fecha ? L.porDia.find(d => d.fecha === fecha) : null;
  const filasDia = useMemo(() => (fecha ? L.filas.filter(x => x.fecha === fecha) : []), [L.filas, fecha]);
  const conDato = f => D.diaPersona.get(`${f.fecha}|${f.id}`)?.calidad != null;

  const visibles = useMemo(() => {
    const t2 = q.trim().toUpperCase();
    return filasDia.filter(f => (!t2 || f.nombre.toUpperCase().includes(t2) || String(f.id).includes(t2) || (f.rol || '').includes(t2))
      && (filtro === 'todos' || (filtro === 'bajo' && f.calidadPct < min - 1e-9) || (filtro === 'sindato' && !conDato(f)) || (filtro === 'condato' && conDato(f))))
      .sort((a, b) => a.calidadPct - b.calidadPct || a.nombre.localeCompare(b.nombre));
  }, [filasDia, q, filtro, min, D.diaPersona]);
  const datosDia = filasDia.filter(conDato), promDia = datosDia.length ? datosDia.reduce((a, f) => a + f.calidadPct, 0) / datosDia.length : null;

  const personas = useMemo(() => {
    const t2 = q.trim().toUpperCase();
    return L.resumen.filter(s => !t2 || s.nombre.toUpperCase().includes(t2) || String(s.id).includes(t2)).sort((a, b) => b.bajoCalidad - a.bajoCalidad || (a.calidadProm ?? 1) - (b.calidadProm ?? 1));
  }, [L.resumen, q]);

  async function exportar() {
    const { exportarTabla } = await import('../../lib/bonificaciones/archivos');
    exportarTabla(L.filas.filter(f => conDato(f) || f.calidadPct < min - 1e-9).map(f => ({ Fecha: f.fecha, 'Código': f.id, Nombre: f.nombre, 'Rol del día': f.rol, 'Línea': f.linea ?? '', 'Calidad %': Math.round(f.calidadPct * 1000) / 10,
      'Dato': conDato(f) ? 'Subido' : 'Sin dato (cuenta 100 %)', 'Cumple': f.calidadPct >= min - 1e-9 ? 'Sí' : 'No', '$ calidad': Math.round(f.calidad) })), 'Calidad', `Calidad ${t.nombre}`);
  }

  return (
    <div className="bon-dia">
      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-clipboard-check"></i> Calidad</h2>
          <p>La calidad se paga: quien vino y tiene <b>{pct(min)} o más</b> ese día gana {fmt$(D.params.calidad_total / D.params.dias)} por calidad. Sin dato cuenta como {pct(sinDato)} (se cambia en Parámetros).</p></div>
          <button className="btn btn-secondary btn-sm" onClick={exportar}><i className="fa-solid fa-file-excel"></i> Descargar</button></div>
        <TiraDias L={L} fecha={fecha} setFecha={elegir} todos marca={f => ((L.porDia.find(d => d.fecha === f)?.conCalidad || 0) > 0 ? true : undefined)} />
      </section>

      {!soloLectura && (
        <section className="panel">
          <div className="panel-header"><div><h2><i className="fa-solid fa-file-import"></i> Subir calidad (uno o varios días)</h2><p>El Excel de calidad con FECHA, CÓDIGO o NOMBRE y el %. Si no tienes el formato, descarga la plantilla.</p></div></div>
          <div className="bon-cargas"><CargaArchivoBon tipo="calidad" D={D} t={t} actualizar={actualizar} fechaPlantilla={fecha || ''} /></div>
        </section>
      )}

      {fecha && dia ? (
        <>
          <section className="bon-kpis">
            <div className="bon-kpi"><span>Con dato el {fFecha(fecha, true)}</span><b>{fmtN(datosDia.length)}</b><small>de {fmtN(filasDia.length)} personas</small></div>
            <div className="bon-kpi"><span>Promedio del día</span><b>{pct(promDia)}</b><small>de quienes tienen dato</small></div>
            <div className={`bon-kpi ${dia.bajoCalidad ? 'mal' : 'bien'}`}><span>Bajo el mínimo</span><b>{fmtN(dia.bajoCalidad)}</b><small>{dia.bajoCalidad ? 'no ganan calidad ese día' : 'todos cumplen'}</small></div>
          </section>
          <section className="panel">
            <div className="bon-filtros">
              <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar nombre, código o rol…" value={q} onChange={e => setQ(e.target.value)} /></label>
              <select value={filtro} onChange={e => setFiltro(e.target.value)} aria-label="Filtrar">
                <option value="bajo">Bajo el mínimo ({filasDia.filter(f => f.calidadPct < min - 1e-9).length})</option>
                <option value="condato">Con dato ({datosDia.length})</option>
                <option value="sindato">Sin dato ({filasDia.length - datosDia.length})</option>
                <option value="todos">Todos ({filasDia.length})</option>
              </select>
            </div>
            <div className="table-wrapper"><table className="bon-tabla bon-movil" data-sin-tarjetas>
              <thead><tr><th>Código</th><th>Nombre</th><th>Rol del día</th><th>Línea</th><th className="num">Calidad %</th><th>Cumple</th><th className="num">$ calidad</th></tr></thead>
              <tbody>{visibles.slice(0, pagina * POR_PAGINA).map(f => { const dp = D.diaPersona.get(`${fecha}|${f.id}`) || {}; return (
                <tr key={f.id} className={f.calidadPct < min - 1e-9 ? 'bon-no-cobra' : ''}>
                  <td>{f.id}</td><td className="bon-nombre">{f.nombre}</td><td>{f.rol || '—'}</td><td>{lineaTxt(f.linea)}</td>
                  <td className="num"><input className="bon-in-corto" type="number" min="0" max="100" step="0.1" disabled={soloLectura} defaultValue={dp.calidad != null ? Math.round(dp.calidad * 1000) / 10 : ''} placeholder={String(Math.round(sinDato * 100))} key={`q${fecha}${f.id}${dp.calidad}`}
                    onBlur={e => { const v = numONull(e.target.value); const n = v == null ? null : Math.min(1, Math.max(0, v / 100)); if (n !== (dp.calidad ?? null)) guardarCambioDia(ctx, fecha, f.id, { calidad: n }, ['calidad']); }} aria-label="Calidad %" /></td>
                  <td>{f.calidadPct >= min - 1e-9 ? <span className="bon-chip bien">Sí</span> : <span className="bon-chip mal">No</span>}</td>
                  <td className="num">{f.cobra ? fmt$(f.calidad) : <small className="bon-origen">no vino</small>}</td></tr>); })}</tbody>
            </table></div>
            {visibles.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(p => p + 1)}>Mostrar más</button></div>}
            {!visibles.length && <p className="bon-vacio">{filtro === 'bajo' ? 'Nadie quedó bajo el mínimo este día.' : 'Nadie coincide con el filtro.'}</p>}
          </section>
        </>
      ) : (
        <>
          <section className="panel">
            <div className="panel-header"><div><h2>Calidad por día</h2><p>Toca un día para verlo y corregirlo.</p></div></div>
            <div className="table-wrapper"><table className="bon-tabla">
              <thead><tr><th>Día</th><th className="num">Con dato</th><th className="num">Bajo el mínimo</th><th className="num">Promedio</th></tr></thead>
              <tbody>{L.porDia.map(d => { const fs = L.filas.filter(x => x.fecha === d.fecha && conDato(x)); return (
                <tr key={d.fecha} className="bon-fila-clic" onClick={() => elegir(d.fecha)}><td>{fFecha(d.fecha, true)}</td><td className="num">{fmtN(d.conCalidad)}</td><td className={`num ${d.bajoCalidad ? 'bon-mal' : ''}`}>{fmtN(d.bajoCalidad)}</td><td className="num">{pct(fs.length ? fs.reduce((a, x) => a + x.calidadPct, 0) / fs.length : null)}</td></tr>); })}</tbody>
            </table></div>
          </section>
          <section className="panel">
            <div className="panel-header"><div><h2>Calidad por persona</h2><p>Primero quienes más días quedaron bajo el mínimo.</p></div></div>
            <div className="bon-filtros"><label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar…" value={q} onChange={e => setQ(e.target.value)} /></label></div>
            <div className="table-wrapper"><table className="bon-tabla">
              <thead><tr><th>Nombre</th><th>Rol</th><th className="num">Promedio</th><th className="num">Días bajo el mínimo</th><th className="num">$ calidad ganado</th></tr></thead>
              <tbody>{personas.slice(0, pagina * POR_PAGINA).map(s => <tr key={s.id}><td className="bon-nombre"><b>{s.nombre}</b><small className="bon-origen">{s.id}</small></td><td>{s.rol || '—'}</td><td className="num">{pct(s.calidadProm)}</td><td className={`num ${s.bajoCalidad ? 'bon-mal' : ''}`}>{fmtN(s.bajoCalidad)}</td><td className="num">{fmt$(s.calidad)}</td></tr>)}</tbody>
            </table></div>
            {personas.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(p => p + 1)}>Mostrar más</button></div>}
          </section>
        </>
      )}
    </div>
  );
}
