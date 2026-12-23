import ReciboDia from './ReciboDia';
import { useEffect, useMemo, useState } from 'react';
import { pagadoPorPersona } from '../../lib/bonificaciones/calculo';
import { fmt$, fmtN, fmtPct, fFecha, lineaTxt, valorRend } from './util';
import { useAtrasCierra } from '../../lib/atrasCierra';

const POR_PAGINA = 100;
const COLS = [['nombre', 'Nombre'], ['rol', 'Rol'], ['diasCobra', 'Días'], ['ausencias', 'Aus.'], ['presentismo', 'Presentismo'], ['calidad', 'Calidad'], ['rend', 'Rendimiento'], ['metaGlobal', 'Meta global'], ['pagable', 'A pagar'], ['pendiente', 'Pendiente']];

export default function LiquidacionBon({ D, L, t, hasta, irA }) {
  const pagado = useMemo(() => pagadoPorPersona(D.cortes), [D.cortes]);
  const [q, setQ] = useState(''), [rol, setRol] = useState(''), [filtro, setFiltro] = useState('todos'), [orden, setOrden] = useState(['pagable', -1]), [pagina, setPagina] = useState(1), [detalle, setDetalle] = useState(null), [ficha, setFicha] = useState(null);
  useAtrasCierra(detalle != null, () => setDetalle(null));   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  useEffect(() => setPagina(1), [q, rol, filtro, orden]);
  const roles = useMemo(() => [...new Set(L.resumen.map(s => s.rol).filter(Boolean))].sort(), [L]);
  const filas = useMemo(() => {
    const s = q.trim().toUpperCase();
    const out = L.resumen.map(x => ({ ...x, pagado: pagado.get(x.id) || 0, pendiente: x.pagable - (pagado.get(x.id) || 0) }))
      .filter(x => (!s || x.nombre.toUpperCase().includes(s) || String(x.id).includes(s) || String(x.documento).includes(s)) && (!rol || x.rol === rol)
        && (filtro === 'todos' || (filtro === 'revisar' && x.revisar) || (filtro === 'cero' && x.pagable <= 0) || (filtro === 'nopago' && x.motivoNoPago) || (filtro === 'pendiente' && x.pendiente > 0.5)));
    const [k, dir] = orden;
    return out.sort((a, b) => (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) : (a[k] || 0) - (b[k] || 0)) * dir);
  }, [L, pagado, q, rol, filtro, orden]);
  const suma = filas.reduce((a, x) => ({ presentismo: a.presentismo + x.presentismo, calidad: a.calidad + x.calidad, rend: a.rend + x.rend, metaGlobal: a.metaGlobal + x.metaGlobal, pagable: a.pagable + x.pagable, pendiente: a.pendiente + Math.max(0, x.pendiente) }), { presentismo: 0, calidad: 0, rend: 0, metaGlobal: 0, pagable: 0, pendiente: 0 });
  async function exportar() {
    const { exportarLiquidacion } = await import('../../lib/bonificaciones/archivos');
    exportarLiquidacion({ temporada: t, resumen: L.resumen, filas: L.filas, pagado, nombreArchivo: `Bonificaciones ${t.nombre} hasta ${hasta}.xlsx` });
  }
  const ordenar = k => setOrden(([k0, d]) => [k, k0 === k ? -d : (k === 'nombre' || k === 'rol' ? 1 : -1)]);
  const det = detalle ? L.resumen.find(s => s.id === detalle) : null;
  const detFilas = detalle ? L.filas.filter(f => f.id === detalle) : [];

  return (
    <div className="bon-liquidacion">
      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-calculator"></i> Liquidación hasta el {fFecha(hasta)}</h2><p>Cuánto gana cada persona, por concepto. Toca una fila para ver su detalle día por día.</p></div>
          <button className="btn btn-primary" onClick={exportar}><i className="fa-solid fa-file-excel"></i> Descargar Excel</button></div>
        <div className="bon-filtros">
          <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar nombre, código o documento…" value={q} onChange={e => setQ(e.target.value)} /></label>
          <select value={rol} onChange={e => setRol(e.target.value)} aria-label="Rol"><option value="">Todos los roles</option>{roles.map(r => <option key={r}>{r}</option>)}</select>
          <select value={filtro} onChange={e => setFiltro(e.target.value)} aria-label="Filtrar"><option value="todos">Todas</option><option value="pendiente">Con saldo pendiente</option><option value="revisar">Con días por revisar</option><option value="cero">En $0</option><option value="nopago">No se les paga (retiro / tope)</option></select>
        </div>
        <div className="table-wrapper">
          <table className="bon-tabla bon-liq" data-sin-tarjetas>
            <thead><tr><th>Código</th>{COLS.map(([k, n]) => <th key={k} className={k === 'nombre' || k === 'rol' ? '' : 'num'}><button className="bon-orden" onClick={() => ordenar(k)}>{n}{orden[0] === k && <i className={`fa-solid ${orden[1] > 0 ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>}</button></th>)}</tr></thead>
            <tbody>{filas.slice(0, pagina * POR_PAGINA).map(x => (
              <tr key={x.id} className={`bon-clic ${x.pagable <= 0 ? 'bon-no-cobra' : ''}`} onClick={() => setDetalle(x.id)} tabIndex={0} onKeyDown={e => e.key === 'Enter' && setDetalle(x.id)}>
                <td>{x.id}</td><td className="bon-nombre">{x.nombre}{x.revisar > 0 && <span className="bon-alerta" title={`${x.revisar} día(s) por revisar`}><i className="fa-solid fa-triangle-exclamation"></i></span>}{x.restriccion && <span className="bon-tag">restricción</span>}</td>
                <td><small>{x.rol || '—'}</small><small className="bon-origen">{x.estado === 'NUEVO' ? 'nuevo' : 'antiguo'}</small></td>
                <td className="num">{x.diasCobra}<small className="bon-origen">de {x.dias}</small></td><td className="num">{x.ausencias || ''}</td>
                <td className="num">{fmt$(x.presentismo)}</td><td className="num">{fmt$(x.calidad)}</td><td className="num">{fmt$(x.rend)}</td><td className="num">{fmt$(x.metaGlobal)}</td>
                <td className="num"><b>{fmt$(x.pagable)}</b>{x.motivoNoPago && <small className="bon-origen bon-mal">{x.motivoNoPago}</small>}</td>
                <td className="num">{fmt$(Math.max(0, x.pendiente))}</td>
              </tr>))}</tbody>
            <tfoot><tr><td></td><td colSpan="3"><b>{fmtN(filas.length)} personas</b></td><td></td><td className="num">{fmt$(suma.presentismo)}</td><td className="num">{fmt$(suma.calidad)}</td><td className="num">{fmt$(suma.rend)}</td><td className="num">{fmt$(suma.metaGlobal)}</td><td className="num"><b>{fmt$(suma.pagable)}</b></td><td className="num">{fmt$(suma.pendiente)}</td></tr></tfoot>
          </table>
        </div>
        {filas.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(p => p + 1)}>Mostrar más ({filas.length - pagina * POR_PAGINA} restantes)</button></div>}
        {!filas.length && <p className="bon-vacio">Nadie coincide con el filtro.</p>}
      </section>

      {det && (
        <div className="bon-modal-fondo" role="dialog" aria-modal="true" aria-label={`Detalle de ${det.nombre}`} onMouseDown={e => { if (e.target === e.currentTarget) setDetalle(null); }} onKeyDown={e => e.key === 'Escape' && setDetalle(null)}>
          <div className="bon-modal bon-modal-ancho">
            <header><div><h3>{det.nombre}</h3><p>Código {det.id}{det.documento ? ` · doc. ${det.documento}` : ''} · {det.rol || 'sin rol'} · {det.estado === 'NUEVO' ? 'nuevo' : 'antiguo'} · {lineaTxt(det.linea)}</p></div><button className="cph-x" autoFocus onClick={() => setDetalle(null)} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button></header>
            <div className="bon-det-cifras"><span>Días que cobra <b>{det.diasCobra} de {det.dias}</b></span><span>Ganado <b>{fmt$(det.total)}</b></span><span>A pagar <b>{fmt$(det.pagable)}</b></span><span>Pagado en cortes <b>{fmt$(pagado.get(det.id) || 0)}</b></span></div>
            {det.motivoNoPago && <p className="bon-nota aviso"><i className="fa-solid fa-triangle-exclamation"></i> No se le paga: {det.motivoNoPago}.</p>}
            <div className="table-wrapper">
              <table className="bon-tabla" data-sin-tarjetas>
                <thead><tr><th>Día</th><th>Asistencia</th><th>Rol · línea</th><th className="num">Calidad</th><th className="num">Rend.</th><th className="num">Presentismo</th><th className="num">$ Calidad</th><th className="num">$ Rend.</th><th className="num">Meta global</th><th className="num">Total</th><th></th></tr></thead>
                <tbody>{detFilas.map(f => (
                  <tr key={f.fecha} className={`bon-clic ${f.cobra ? '' : 'bon-no-cobra'}`} onClick={() => setFicha(f.fecha)} title="Ver la ficha del día">
                    <td>{fFecha(f.fecha, true)}</td><td>{f.cobra ? 'Asistió' : f.motivo}</td><td><small>{f.rol} · {lineaTxt(f.linea)}</small></td>
                    <td className="num">{fmtPct(f.calidadPct)}</td><td className="num" title={f.rendOrigen}>{valorRend(f)}<small className="bon-origen">{f.rendOrigen}</small></td>
                    <td className="num">{fmt$(f.presentismo)}</td><td className="num">{fmt$(f.calidad)}</td><td className="num">{fmt$(f.rend)}</td><td className="num">{fmt$(f.metaGlobal)}</td><td className="num"><b>{fmt$(f.total)}</b></td>
                    <td>{f.revisar.length > 0 && <button className="btn btn-secondary btn-sm" title={f.revisar.join(' · ')} onClick={e => { e.stopPropagation(); setDetalle(null); irA('dia', f.fecha); }}><i className="fa-solid fa-triangle-exclamation"></i> Corregir</button>}</td>
                  </tr>))}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {det && ficha && <ReciboDia D={D} L={L} fecha={ficha} id={det.id} setFecha={setFicha} onClose={() => setFicha(null)} irA={(k, fe) => { setDetalle(null); irA(k, fe); }} />}
    </div>
  );
}
