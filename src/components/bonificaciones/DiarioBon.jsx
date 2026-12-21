import { useMemo, useState } from 'react';
import TiraDias from './TiraDias';
import ReciboDia from './ReciboDia';
import { fmt$, fmtN, fmtPct, fFecha, lineaTxt, valorRend, nombreTipo, FUENTE_CORTA } from './util';

const POR_PAGINA = 100;
const DESCRIPCION = { individual: 'Rendimiento individual', linea: 'Rendimiento equipo (línea)', formadores: 'Evaluación de formadores', empaque: 'Rendimiento equipo empaque', general: 'Rendimiento general' };

/**
 * DIARIO — el resumen de TODO, como la hoja DIARIO del Excel: por persona y día su código, nombre, área, rol, paquete, si es nueva o antigua,
 * línea, asistencia, calidad, rendimiento y lo que gana por cada concepto. Un día o toda la temporada, con filtros, totales y descarga.
 */
export default function DiarioBon(ctx) {
  const { D, L, fechaDia, setFechaDia, irA } = ctx;
  const [fecha, setFecha] = useState(fechaDia && L.fechas.includes(fechaDia) ? fechaDia : L.fechas.at(-1) ?? null);
  const [f, setF] = useState({ q: '', rol: '', linea: '', estado: '', area: '', asis: '' });
  const [pagina, setPagina] = useState(1);
  const [ficha, setFicha] = useState(null);
  const elegir = x => { setFecha(x); setPagina(1); if (x) setFechaDia(x); };
  const porId = useMemo(() => new Map(L.resumen.map(s => [s.id, s])), [L.resumen]);

  const base = useMemo(() => (fecha ? L.filas.filter(x => x.fecha === fecha) : L.filas).map(x => ({ ...x, area: porId.get(x.id)?.area || '' })), [L.filas, fecha, porId]);
  const opciones = useMemo(() => ({
    roles: [...new Set(base.map(x => x.rol).filter(Boolean))].sort(),
    lineas: [...new Set(base.map(x => x.linea))].sort((a, b) => (a ?? 999) - (b ?? 999)),
    areas: [...new Set(base.map(x => x.area).filter(Boolean))].sort()
  }), [base]);
  const visibles = useMemo(() => {
    const q = f.q.trim().toUpperCase();
    return base.filter(x => (!q || x.nombre.toUpperCase().includes(q) || String(x.id).includes(q))
      && (!f.rol || x.rol === f.rol) && (!f.linea || String(x.linea ?? 'sin') === f.linea) && (!f.estado || (x.estado === 'NUEVO' ? 'NUEVO' : 'ANTIGUO') === f.estado)
      && (!f.area || x.area === f.area) && (!f.asis || (f.asis === 'cobra' ? x.cobra : f.asis === 'revisar' ? x.revisar.length > 0 : !x.cobra)))
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre));
  }, [base, f]);
  const tot = useMemo(() => {
    const t = { personas: new Set(), cobran: 0, faltan: 0, presentismo: 0, calidad: 0, rend: 0, metaGlobal: 0, descuento: 0, total: 0, revisar: 0, calSum: 0, calN: 0 };
    for (const x of visibles) {
      t.personas.add(x.id); if (x.cobra) t.cobran++; else t.faltan++;
      t.presentismo += x.presentismo; t.calidad += x.calidad; t.rend += x.rend; t.metaGlobal += x.metaGlobal; t.descuento += x.descuento; t.total += x.total;
      if (x.revisar.length) t.revisar++; if (x.cobra && x.calidadPct != null) { t.calSum += x.calidadPct; t.calN++; }
    }
    return { ...t, personas: t.personas.size, calidadProm: t.calN ? t.calSum / t.calN : null };
  }, [visibles]);
  const porRol = useMemo(() => {
    const m = new Map();
    for (const x of visibles) { const k = x.rol || 'Sin rol'; const r = m.get(k) || { rol: k, n: 0, cobran: 0, total: 0 }; r.n++; if (x.cobra) r.cobran++; r.total += x.total; m.set(k, r); }
    return [...m.values()].sort((a, b) => b.total - a.total);
  }, [visibles]);
  const hayFiltro = Object.values(f).some(Boolean);

  async function exportar() {
    const { exportarTabla } = await import('../../lib/bonificaciones/archivos');
    exportarTabla(visibles.map(x => ({ Fecha: x.fecha, 'Código': x.id, Nombre: x.nombre, 'Área': x.area, Rol: x.rol || '', 'Descripción': DESCRIPCION[x.fuente] || '', Paquete: x.paquete || '', Estado: x.estado === 'NUEVO' ? 'NUEVO' : 'ANTIGUO',
      'Línea': x.linea == null ? 'SIN LÍNEA' : `LINEA ${x.linea}`, Asistencia: x.cobra ? 'A1' : x.asistencia, 'Presentismo': Math.round(x.presentismo), 'Calidad %': x.calidadPct == null ? '' : Math.round(x.calidadPct * 100) / 100,
      Rend: x.rendValor ?? '', 'Origen del rend.': x.rendOrigen, '$ Calidad': Math.round(x.calidad), '$ Bonificación rend.': Math.round(x.rend), '$ Meta global': Math.round(x.metaGlobal), 'Descuento': Math.round(x.descuento), '$ Bonificación': Math.round(x.total),
      'Horas extras': x.horas ?? '', 'Por revisar': x.revisar.join(' · ') })), 'Diario', `Diario ${fecha || 'temporada'}`);
  }

  return (
    <div className="bon-dia">
      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-table-list"></i> Diario: el resumen de todo</h2>
          <p>Como la hoja <b>DIARIO</b> del Excel: cada persona con su área, rol, paquete, si es nueva o antigua, línea, asistencia, calidad, rendimiento y lo que gana por cada concepto. Elige un día o «Toda la temporada». <b>Toca a una persona</b> para ver su ficha del día: cuánto ganó, de dónde sale cada dato y dónde se configura.</p></div>
          <button className="btn btn-secondary btn-sm" onClick={exportar}><i className="fa-solid fa-file-excel"></i> Descargar en Excel</button></div>
        <TiraDias L={L} fecha={fecha} setFecha={elegir} todos />
      </section>

      <section className="bon-kpis">
        <div className="bon-kpi"><span>{fecha ? `Personas el ${fFecha(fecha, true)}` : 'Personas en la temporada'}</span><b>{fmtN(tot.personas)}</b><small>{fecha ? 'en la base ese día' : `${fmtN(visibles.length)} días-persona`}</small></div>
        <div className="bon-kpi bien"><span>Vinieron y cobran</span><b>{fmtN(tot.cobran)}</b><small>{visibles.length ? `${Math.round(tot.cobran / visibles.length * 100)} % de los días-persona` : '—'}</small></div>
        <div className={`bon-kpi ${tot.faltan ? 'mal' : ''}`}><span>No cobran</span><b>{fmtN(tot.faltan)}</b><small>novedad o sin marcación</small></div>
        <div className="bon-kpi"><span>Calidad promedio</span><b>{tot.calidadProm == null ? '—' : fmtPct(tot.calidadProm)}</b><small>de quienes vinieron</small></div>
        <div className="bon-kpi bien"><span>Bonificación</span><b>{fmt$(tot.total)}</b><small>{tot.cobran ? `${fmt$(tot.total / tot.cobran)} por persona que cobra` : '—'}</small></div>
        <div className={`bon-kpi ${tot.revisar ? 'aviso' : ''}`}><span>Por revisar</span><b>{fmtN(tot.revisar)}</b><small>{tot.revisar ? <button className="bon-link" onClick={() => setF(x => ({ ...x, asis: 'revisar' }))}>ver cuáles</button> : 'todo en orden'}</small></div>
      </section>

      {porRol.length > 1 && <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-layer-group"></i> Por rol</h2><p>Cuánta gente hay en cada rol, cuántos cobran y cuánto suma. Toca un rol para filtrar la tabla.</p></div></div>
        <div className="bon-roles">{porRol.map(r => { const max = porRol[0].total || 1; return (
          <button key={r.rol} type="button" className={`bon-rol ${f.rol === r.rol ? 'on' : ''}`} onClick={() => setF(x => ({ ...x, rol: x.rol === r.rol ? '' : r.rol }))}>
            <span><b>{r.rol}</b><small>{fmtN(r.n)} · {fmtN(r.cobran)} cobran</small></span>
            <i style={{ transform: `scaleX(${Math.max(0.02, r.total / max)})` }}></i><em>{fmt$(r.total)}</em>
          </button>); })}</div>
      </section>}

      <section className="panel">
        <div className="bon-filtros">
          <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar nombre o código…" value={f.q} onChange={e => { setF(x => ({ ...x, q: e.target.value })); setPagina(1); }} /></label>
          <select value={f.rol} onChange={e => setF(x => ({ ...x, rol: e.target.value }))} aria-label="Rol"><option value="">Todos los roles</option>{opciones.roles.map(r => <option key={r}>{r}</option>)}</select>
          <select value={f.linea} onChange={e => setF(x => ({ ...x, linea: e.target.value }))} aria-label="Línea"><option value="">Todas las líneas</option>{opciones.lineas.map(l => <option key={l ?? 'sin'} value={String(l ?? 'sin')}>{lineaTxt(l)}</option>)}</select>
          <select value={f.estado} onChange={e => setF(x => ({ ...x, estado: e.target.value }))} aria-label="Nuevo o antiguo"><option value="">Nuevos y antiguos</option><option value="NUEVO">Nuevos</option><option value="ANTIGUO">Antiguos</option></select>
          {opciones.areas.length > 0 && <select value={f.area} onChange={e => setF(x => ({ ...x, area: e.target.value }))} aria-label="Área"><option value="">Todas las áreas</option>{opciones.areas.map(a => <option key={a}>{a}</option>)}</select>}
          <select value={f.asis} onChange={e => setF(x => ({ ...x, asis: e.target.value }))} aria-label="Asistencia"><option value="">Toda la asistencia</option><option value="cobra">Vinieron y cobran</option><option value="no">No cobran</option><option value="revisar">Por revisar</option></select>
          {hayFiltro && <button className="btn btn-secondary btn-sm" onClick={() => setF({ q: '', rol: '', linea: '', estado: '', area: '', asis: '' })}>Quitar filtros</button>}
        </div>
        <div className="table-wrapper">
          <table className="bon-tabla bon-diario" data-sin-tarjetas>
            <thead><tr>{!fecha && <th>Fecha</th>}<th>Código</th><th>Nombre</th><th>Área</th><th>Rol</th><th>Descripción</th><th className="num">Paq.</th><th>Estado</th><th>Línea</th><th>Asistencia</th>
              <th className="num">Presentismo</th><th className="num">Calidad</th><th className="num">Rend.</th><th className="num">$ Calidad</th><th className="num">$ Bonif. rend.</th><th className="num">$ Meta global</th><th className="num">$ Bonificación</th><th className="num">H. extras</th></tr></thead>
            <tbody>{visibles.slice(0, pagina * POR_PAGINA).map(x => (
              <tr key={`${x.fecha}|${x.id}`} className={x.cobra ? '' : 'bon-no-cobra'} onClick={() => setFicha({ fecha: x.fecha, id: x.id })} tabIndex={0} onKeyDown={e => e.key === 'Enter' && setFicha({ fecha: x.fecha, id: x.id })} title="Ver la ficha del día: cuánto ganó y por qué">
                {!fecha && <td className="bon-nowrap">{fFecha(x.fecha, true)}</td>}
                <td>{x.id}</td>
                <td className="bon-nombre">{x.nombre}{x.revisar.length > 0 && <span className="bon-alerta" title={x.revisar.join(' · ')}><i className="fa-solid fa-triangle-exclamation"></i></span>}</td>
                <td>{x.area || '—'}</td>
                <td className="bon-nowrap">{x.rol || 'Sin rol'}{x.rolOrigen === 'pareja' && <small className="bon-origen">por su pareja</small>}{x.rolOrigen === 'mano' && <small className="bon-origen">cambiado ese día</small>}</td>
                <td className="bon-nowrap">{DESCRIPCION[x.fuente] || '—'}</td>
                <td className="num">{x.paquete || '—'}</td>
                <td><span className={`bon-chip ${x.estado === 'NUEVO' ? 'nuevo' : ''}`}>{x.estado === 'NUEVO' ? 'Nuevo' : 'Antiguo'}</span></td>
                <td className="bon-nowrap">{lineaTxt(x.linea)}</td>
                <td>{x.cobra ? <span className="bon-chip bien">A1 · vino</span> : <span className="bon-chip mal">{nombreTipo(x.asistencia)}</span>}</td>
                <td className="num">{fmt$(x.presentismo)}</td>
                <td className={`num ${x.cobra && x.calidad === 0 ? 'bon-mal' : ''}`}>{x.calidadPct == null ? '—' : fmtPct(x.calidadPct)}</td>
                <td className="num" title={x.rendOrigen}>{valorRend(x)}<small className="bon-origen">{FUENTE_CORTA[x.fuente] || ''}</small></td>
                <td className="num">{fmt$(x.calidad)}</td><td className="num">{fmt$(x.rend)}</td><td className="num">{fmt$(x.metaGlobal)}</td>
                <td className="num"><b>{fmt$(x.total)}</b></td>
                <td className="num">{x.horas ? fmtN(x.horas, 1) : '—'}</td>
              </tr>))}</tbody>
            {visibles.length > 0 && <tfoot><tr><td colSpan={fecha ? 10 : 11}><b>Total ({fmtN(visibles.length)} filas)</b></td><td className="num"><b>{fmt$(tot.presentismo)}</b></td><td className="num">{tot.calidadProm == null ? '—' : fmtPct(tot.calidadProm)}</td><td></td>
              <td className="num"><b>{fmt$(tot.calidad)}</b></td><td className="num"><b>{fmt$(tot.rend)}</b></td><td className="num"><b>{fmt$(tot.metaGlobal)}</b></td><td className="num"><b>{fmt$(tot.total)}</b></td><td></td></tr></tfoot>}
          </table>
        </div>
        {visibles.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(p => p + 1)}>Mostrar más ({fmtN(visibles.length - pagina * POR_PAGINA)})</button></div>}
        {!visibles.length && <p className="bon-vacio">{base.length ? 'Nadie coincide con los filtros.' : 'No hay personas en la base para este día. Súbelas en Personas.'}</p>}
        {ficha && <ReciboDia D={D} L={L} fecha={ficha.fecha} id={ficha.id} setFecha={fe => setFicha(x => ({ ...x, fecha: fe }))} onClose={() => setFicha(null)} irA={irA} />}
        <p className="bon-nota">Para corregir la asistencia, el rol o la línea de un día ve a <button className="bon-link" onClick={() => irA('asistencia', fecha)}>Asistencia</button> o a <button className="bon-link" onClick={() => irA('dia', fecha)}>Día a día</button>. El ícono <i className="fa-solid fa-triangle-exclamation"></i> dice qué falta revisar.</p>
      </section>
    </div>
  );
}
