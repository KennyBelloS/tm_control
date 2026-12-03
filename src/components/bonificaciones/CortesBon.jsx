import { useMemo, useState } from 'react';
import { liquidar, armarCorte } from '../../lib/bonificaciones/calculo';
import { crearCorte, borrarCorte } from '../../lib/bonificaciones/datos';
import { avisar } from '../../lib/avisos';
import { iniciarTarea } from '../../lib/actualizacionApp';
import { fmt$, fmtN, fFecha } from './util';

/** Cortes de pago: cada corte guarda una FOTO de lo que se pagó a cada persona (no cambia si después se corrige algo). El siguiente corte paga solo la diferencia. */
export default function CortesBon({ D, L, t, hasta, sesion, actualizar, soloLectura }) {
  const [nuevo, setNuevo] = useState(null), [guardando, setGuardando] = useState(false), [abierto, setAbierto] = useState(null);
  const esAdmin = sesion?.rol === 'administrador';
  const vista = useMemo(() => {
    if (!nuevo?.hasta) return null;
    const Lc = liquidar({ params: D.params, temporada: t, hasta: nuevo.hasta, personas: D.personas, diaPersona: D.diaPersona, dia: D.dia, diaLinea: D.diaLinea, app: D.app });
    const c = armarCorte(Lc.resumen, D.cortes);
    const revisar = Lc.filas.filter(f => f.revisar.length).length;
    return { ...c, revisar, dias: Lc.fechas.length };
  }, [nuevo?.hasta, D, t]);
  async function guardar() {
    if (!vista || !nuevo.nombre.trim()) return;
    if (D.cortes.some(c => c.hasta >= nuevo.hasta) && !confirm('Ya hay un corte hasta esa fecha o después. ¿Crear otro de todos modos? (pagará solo diferencias)')) return;
    if (!confirm(`¿Cerrar el corte «${nuevo.nombre}» hasta el ${fFecha(nuevo.hasta)}?\n\n${fmtN(vista.personas)} personas · ${fmt$(vista.total)}${vista.revisar ? `\n\nOjo: hay ${fmtN(vista.revisar)} casos por revisar que hoy se pagan en $0.` : ''}`)) return;
    setGuardando(true); const liberar = iniciarTarea();
    try {
      const c = await crearCorte(t.id, { nombre: nuevo.nombre.trim(), hasta: nuevo.hasta, total: vista.total, personas: vista.personas, detalle: vista.detalle });
      actualizar(prev => ({ ...prev, cortes: [...prev.cortes, c].sort((a, b) => (a.hasta < b.hasta ? -1 : 1)) }));
      avisar(`Corte «${c.nombre}» guardado: ${fmt$(c.total)}.`); setNuevo(null);
    } catch (e) { avisar(e.message || 'No se pudo guardar el corte.', 'error'); }
    finally { setGuardando(false); liberar(); }
  }
  async function quitar(c) {
    if (!confirm(`¿Borrar el corte «${c.nombre}»? Úsalo solo si ese pago NO se hizo: el siguiente corte volverá a incluir esos valores.`)) return;
    try { await borrarCorte(c.id); actualizar(prev => ({ ...prev, cortes: prev.cortes.filter(x => x.id !== c.id) })); avisar('Corte borrado.'); }
    catch (e) { avisar(e.message || 'No se pudo borrar.', 'error'); }
  }
  async function descargar(c) { const { exportarCorte } = await import('../../lib/bonificaciones/archivos'); exportarCorte(c, t); }
  const sugerido = () => { const ay = new Date(Date.parse(hasta + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10); return ay < t.inicio ? t.inicio : ay; };

  return (
    <div className="bon-cortes">
      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-flag-checkered"></i> Cortes de pago</h2><p>Como las hojas «NOMINA» del Excel: cada corte paga lo ganado hasta una fecha, menos lo pagado en cortes anteriores.</p></div>
          {!soloLectura && !nuevo && <button className="btn btn-primary" onClick={() => setNuevo({ nombre: `Corte ${D.cortes.length + 1}`, hasta: sugerido() })}><i className="fa-solid fa-plus"></i> Nuevo corte</button>}</div>
        {nuevo && (
          <div className="bon-vista">
            <div className="bon-form-persona">
              <label>Nombre<input value={nuevo.nombre} maxLength={80} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></label>
              <label>Hasta el día (incluido)<input type="date" min={t.inicio} max={hasta} value={nuevo.hasta} onChange={e => setNuevo({ ...nuevo, hasta: e.target.value })} /></label>
            </div>
            {vista && <>
              <p>Se pagarían <b>{fmt$(vista.total)}</b> a <b>{fmtN(vista.personas)}</b> personas ({vista.dias} días de temporada).</p>
              {vista.revisar > 0 && <p className="bon-nota aviso"><i className="fa-solid fa-triangle-exclamation"></i> Hay {fmtN(vista.revisar)} casos por revisar hasta esa fecha; mientras no se corrijan se pagan en $0 (el siguiente corte los recogerá si se corrigen).</p>}
              {vista.detalle.some(d => d.ajuste < 0) && <p className="bon-nota aviso"><i className="fa-solid fa-circle-info"></i> {vista.detalle.filter(d => d.ajuste < 0).length} persona(s) recibieron de más en cortes anteriores (por correcciones posteriores): quedan anotadas como ajuste.</p>}
            </>}
            <div className="bon-acciones"><button className="btn btn-primary" disabled={guardando || !vista || !nuevo.nombre.trim()} onClick={guardar}>{guardando ? <><i className="fa-solid fa-spinner fa-spin"></i> Guardando…</> : <><i className="fa-solid fa-floppy-disk"></i> Cerrar corte</>}</button><button className="btn btn-secondary" onClick={() => setNuevo(null)}>Cancelar</button></div>
          </div>
        )}
        {!D.cortes.length ? <p className="bon-vacio">Todavía no hay cortes de pago en esta temporada.</p> : (
          <div className="table-wrapper"><table className="bon-tabla">
            <thead><tr><th>Corte</th><th>Hasta</th><th className="num">Personas</th><th className="num">Total</th><th>Creado</th><th></th></tr></thead>
            <tbody>{D.cortes.map(c => (
              <tr key={c.id}><td><button className="bon-link" onClick={() => setAbierto(abierto === c.id ? null : c.id)}>{c.nombre}</button></td><td>{fFecha(c.hasta)}</td><td className="num">{fmtN(c.personas)}</td><td className="num"><b>{fmt$(c.total)}</b></td>
                <td><small>{new Date(c.creado_en).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })}</small></td>
                <td className="bon-acciones-fila"><button className="btn btn-secondary btn-sm" onClick={() => descargar(c)}><i className="fa-solid fa-file-excel"></i> Excel</button>{esAdmin && !soloLectura && <button className="icon-btn" title="Borrar corte" aria-label="Borrar corte" onClick={() => quitar(c)}><i className="fa-solid fa-trash"></i></button>}</td></tr>))}</tbody>
            <tfoot><tr><td colSpan="3"><b>Total pagado</b></td><td className="num"><b>{fmt$(D.cortes.reduce((a, c) => a + Number(c.total), 0))}</b></td><td colSpan="2"></td></tr></tfoot>
          </table></div>
        )}
        {abierto && (() => { const c = D.cortes.find(x => x.id === abierto); return c && (
          <div className="table-wrapper bon-corte-detalle"><table className="bon-tabla"><thead><tr><th>Código</th><th>Nombre</th><th className="num">Ganado</th><th className="num">Pagado antes</th><th className="num">En este corte</th></tr></thead>
            <tbody>{(c.detalle || []).slice(0, 400).map(d => <tr key={d.id}><td>{d.id}</td><td>{d.nombre}</td><td className="num">{fmt$(d.total)}</td><td className="num">{fmt$(d.previo)}</td><td className="num"><b>{fmt$(d.pagado)}</b>{d.ajuste < 0 && <small className="bon-origen bon-mal">ajuste {fmt$(d.ajuste)}</small>}</td></tr>)}</tbody></table></div>); })()}
      </section>
    </div>
  );
}
