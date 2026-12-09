import { useEffect, useMemo, useRef, useState } from 'react';
import SelectorPersona from './SelectorPersona';
import { leerExcelEmpaque, prepararReporte, guardarReporte, leerPendientesReporte, asignarPendienteReporte, descartarPendienteReporte, borrarReporteDia } from '../../lib/empaque/reporte';
import { fmt, textoError } from '../../lib/empaque/datos';
import { avisar } from '../../lib/avisos';

const fFecha = iso => { const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
const hm = min => { const m = Math.round(Number(min) || 0); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`; };
const nivel = p => (p == null ? '' : p >= 1 ? 'ok' : p >= 0.8 ? 'medio' : 'bajo');

/**
 * Subir el Excel de empaque (PackingReport): fules (FEB), minutos trabajados y rendimiento de cada persona por día.
 * Antes de guardar se ve todo: a quién se reconoció, a quién no (se puede elegir a mano ahí mismo) y cómo queda contra la meta.
 */
export default function SubirExcelEmp({ ctx }) {
  const { personas, D, metas, fecha, puedeEscribir } = ctx;
  const ref = useRef(null);
  const [plan, setPlan] = useState(null);           // { filas, fechas, descartadas, archivo }
  const [leyendo, setLeyendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [eligiendo, setEligiendo] = useState(null);  // índice de la fila a la que se le elige persona
  const [pend, setPend] = useState([]);
  const [asignando, setAsignando] = useState(null);
  const meta = Number(metas?.meta_empaque) || 0;

  const refrescarPend = async () => { try { setPend(await leerPendientesReporte()); } catch { setPend([]); } };
  useEffect(() => { refrescarPend(); }, [fecha]);

  const leer = async f => {
    if (!f) return;
    setLeyendo(true); setPlan(null); setEligiendo(null);
    try {
      const r = await leerExcelEmpaque(f);
      setPlan({ ...r, filas: prepararReporte(r.filas, personas), archivo: f.name });
    } catch (er) { avisar(er.message || 'No se pudo leer el archivo.', 'error'); } finally { setLeyendo(false); }
  };
  const elegir = e => { const f = e.target.files?.[0]; e.target.value = ''; leer(f); };
  const soltar = e => { e.preventDefault(); setArrastrando(false); leer(e.dataTransfer?.files?.[0]); };

  const tot = useMemo(() => {
    if (!plan) return null;
    const fules = plan.filas.reduce((a, f) => a + f.fules, 0), min = plan.filas.reduce((a, f) => a + f.minutos, 0);
    return { fules, min, rend: min > 0 ? fules * 60 / min : 0, ok: plan.filas.filter(f => f.persona).length, sin: plan.filas.filter(f => !f.persona).length, parecidas: plan.filas.filter(f => f.via === 'parecido').length };
  }, [plan]);

  const ponerPersona = (i, p) => setPlan(pl => ({ ...pl, filas: pl.filas.map((f, j) => (j === i ? { ...f, persona: p, via: 'mano' } : f)) }));
  const guardar = async () => {
    setGuardando(true);
    try {
      const r = await guardarReporte(plan.filas, plan.archivo);
      const dias = plan.fechas.length === 1 ? `del ${fFecha(plan.fechas[0])}` : `de ${plan.fechas.length} días`;
      avisar(`Empaque ${dias} guardado: ${r.guardadas} ${r.guardadas === 1 ? 'persona' : 'personas'}, ${fmt(tot.fules, 1)} fules${r.pendientes ? `. ${r.pendientes} sin reconocer quedaron para asignar` : ''}.`);
      const destino = plan.fechas[plan.fechas.length - 1];
      setPlan(null); await refrescarPend();
      if (destino && destino !== fecha) ctx.irAFecha(destino); else ctx.recargar(true);
      ctx.irA('hoy');
    } catch (er) { avisar(textoError(er), 'error'); } finally { setGuardando(false); }
  };
  const borrarDia = async () => {
    if (!window.confirm(`¿Borrar lo cargado del Excel para el ${fFecha(fecha)}? Lo escrito a mano no se toca.`)) return;
    try { await borrarReporteDia(fecha); avisar('Se borró lo cargado del Excel para ese día.'); ctx.recargar(true); } catch (er) { avisar(textoError(er), 'error'); }
  };

  const nombresPend = useMemo(() => [...new Set(pend.map(p => p.nombre))], [pend]);
  const cargadoHoy = (D?.reporte || []).slice().sort((a, b) => Number(b.fules) - Number(a.fules));

  return (
    <div className="emp-bloque">
      {D?.problemaReporte && <p className="bon-error" role="alert">{D.problemaReporte.tipo === 'sin-tabla' ? <>Para guardar el Excel de empaque falta crear su tabla: corre <b>supabase/empaque_reporte_excel_bonificaciones.sql</b> en la base de <b>BONIFICACIONES</b> (la que tiene las tablas bon_ y emp_). Si ya lo corriste, espera un minuto y recarga.</> : D.problemaReporte.tipo === 'servidor' ? <>El servidor (Vercel) todavía tiene la versión anterior y no conoce esta tabla: sube esta versión (git push) y espera a que Vercel termine de publicar.</> : <>No se pudo leer el Excel de empaque: {D.problemaReporte.mensaje}</>}</p>}

      {puedeEscribir && <div className={`card emp-form emp-subir${arrastrando ? ' emp-arrastre' : ''}`}
        onDragOver={e => { e.preventDefault(); setArrastrando(true); }} onDragLeave={() => setArrastrando(false)} onDrop={soltar}>
        <div className="emp-subir-cab">
          <span className="emp-subir-ico"><i className="fa-solid fa-file-arrow-up"></i></span>
          <div><h3>Subir el Excel de empaque</h3>
            <p className="emp-sub">El reporte «PackingReport» del sistema: trae los <b>fules (FEB)</b>, los <b>minutos trabajados</b> y el <b>rendimiento</b> de cada persona. Cada nombre se busca en Personas. Subir otra vez el mismo día reemplaza lo de ese día.</p></div>
        </div>
        <input ref={ref} type="file" accept=".xls,.xlsx,.xlsm,.ods,.csv,.htm,.html" hidden onChange={elegir} />
        <button className="btn-primary emp-subir-btn" disabled={leyendo || guardando} onClick={() => ref.current?.click()}>
          <i className="fa-solid fa-cloud-arrow-up"></i> {leyendo ? 'Leyendo el archivo…' : plan ? 'Elegir otro archivo' : 'Elegir el Excel'}</button>
        <small className="emp-sub emp-solo-pc">También puedes arrastrar el archivo hasta aquí.</small>

        {plan && <div className="emp-previa">
          <p className="emp-previa-t"><i className="fa-solid fa-circle-check"></i> <b>{plan.archivo}</b> · {plan.fechas.length === 1 ? fFecha(plan.fechas[0]) : `${plan.fechas.length} días (${fFecha(plan.fechas[0])} a ${fFecha(plan.fechas[plan.fechas.length - 1])})`}</p>
          <div className="emp-rk-fila">
            <div className="emp-rk"><small>Fules (FEB)</small><b>{fmt(tot.fules, 1)}</b><em>{plan.filas.length} {plan.filas.length === 1 ? 'persona' : 'personas'}</em></div>
            <div className="emp-rk"><small>Tiempo trabajado</small><b>{hm(tot.min)}</b><em>sumando a todos</em></div>
            <div className={`emp-rk ${nivel(meta ? tot.rend / meta : null)}`}><small>Rendimiento general</small><b>{fmt(tot.rend, 1)} <i>/h</i></b><em>{meta ? `meta ${fmt(meta, 1)} /h · ${fmt(tot.rend / meta * 100, 0)} %` : 'fules por hora'}</em></div>
            <div className={`emp-rk ${tot.sin ? 'bajo' : 'ok'}`}><small>Reconocidas</small><b>{tot.ok} de {plan.filas.length}</b><em>{tot.sin ? `${tot.sin} sin reconocer: elígelas abajo` : 'todas tienen persona'}</em></div>
          </div>
          {plan.descartadas > 0 && <p className="emp-sub">{plan.descartadas} filas no tenían fules o fecha y no se toman.</p>}

          <ul className="emp-rep-lista">{plan.filas.map((f, i) => {
            const pct = meta && f.minutos > 0 ? f.rendimiento / meta : null;
            return <li key={`${f.fecha}|${f.nombreArchivo}`} className={`${nivel(pct)}${!f.persona ? ' emp-rep-sin' : ''}`}>
              <div className="emp-rep-quien">
                <small>{plan.fechas.length > 1 ? `${fFecha(f.fecha)} · ` : ''}En el archivo: {f.nombreArchivo}</small>
                {eligiendo === i
                  ? <SelectorPersona personas={personas} roles={D?.roles} valor={null} etiqueta="¿Quién es?" onElegir={p => { ponerPersona(i, p); setEligiendo(null); }} />
                  : f.persona
                    ? <p><b>{f.persona.nombre}</b> <span className="emp-chip">{f.persona.codigo_empleado || 'sin código'}</span>{f.via === 'parecido' && <span className="emp-chip emp-chip-aviso">nombre parecido, revisa</span>}{f.via === 'mano' && <span className="emp-chip">elegida a mano</span>}
                      <button className="emp-link" onClick={() => setEligiendo(i)}>cambiar</button></p>
                    : <p className="emp-mal"><i className="fa-solid fa-triangle-exclamation"></i> No está en Personas con ese nombre <button className="btn-secondary" onClick={() => setEligiendo(i)}>Elegir persona</button></p>}
              </div>
              <div className="emp-rep-datos">
                <span><small>Fules</small><b>{fmt(f.fules, 1)}</b></span>
                <span><small>Trabajó</small><b>{hm(f.minutos)}</b></span>
                <span className="emp-rep-rend"><small>Rendimiento</small><b>{fmt(f.rendimiento, 1)} /h</b>{pct != null && <em>{fmt(pct * 100, 0)} % de la meta</em>}</span>
              </div>
              {pct != null && <div className="emp-barra" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, pct / 1.4)})` }} /><u style={{ left: `${100 / 1.4}%` }} /></div>}
            </li>;
          })}</ul>
          <div className="emp-acciones">
            <button className="btn-primary" disabled={guardando || !!D?.problemaReporte} onClick={guardar}>{guardando ? 'Guardando…' : tot.sin ? `Guardar (${tot.sin} quedan para asignar después)` : 'Guardar empaque'}</button>
            <button className="btn-secondary" disabled={guardando} onClick={() => setPlan(null)}>Descartar</button>
          </div>
        </div>}
      </div>}

      {nombresPend.length > 0 && <div className="card emp-tabla-caja">
        <h3><i className="fa-solid fa-user-magnifying-glass"></i> Nombres del Excel sin reconocer ({nombresPend.length})</h3>
        <p className="emp-sub">Elige a quién corresponde cada nombre y se le pasan todos sus días.</p>
        <ul className="emp-pend">{nombresPend.slice(0, 40).map(n => { const suyos = pend.filter(p => p.nombre === n); return <li key={n}>
          <span><b>{n}</b><small className="emp-sub">{suyos.length === 1 ? fFecha(suyos[0].fecha) : `${suyos.length} días`} · {fmt(suyos.reduce((a, p) => a + Number(p.fules || 0), 0), 1)} fules</small></span>
          {puedeEscribir && (asignando === n
            ? <SelectorPersona personas={personas} roles={D?.roles} valor={null} etiqueta="Buscar a quién corresponde" onElegir={async p => { try { await asignarPendienteReporte(n, p); avisar(`${n} quedó como ${p.nombre}.`); setAsignando(null); await refrescarPend(); ctx.recargar(true); } catch (er) { avisar(textoError(er), 'error'); } }} />
            : <span className="emp-pend-acc"><button className="btn-secondary" onClick={() => setAsignando(n)}>Asignar</button>
              <button className="btn-secondary" title="No es de empaque: quitarlo de la lista" onClick={async () => { try { for (const s of suyos) await descartarPendienteReporte(s.fecha, s.nombre); await refrescarPend(); } catch (er) { avisar(textoError(er), 'error'); } }}>Quitar</button></span>)}
        </li>; })}</ul>
      </div>}

      <div className="card emp-tabla-caja">
        <h3><i className="fa-solid fa-file-excel"></i> Cargado del Excel · {fFecha(fecha)}</h3>
        {!cargadoHoy.length ? <p className="emp-vacio">Este día todavía no tiene Excel de empaque.</p> : <>
          <table className="emp-tabla">
            <thead><tr><th>Persona</th><th>Fules</th><th>Trabajó</th><th>Rendimiento</th></tr></thead>
            <tbody>{cargadoHoy.map(r => { const rend = Number(r.minutos) > 0 ? Number(r.fules) * 60 / Number(r.minutos) : null; const pct = meta && rend != null ? rend / meta : null; return <tr key={r.persona_id}>
              <td><b>{r.nombre}</b></td><td className="emp-num">{fmt(Number(r.fules), 1)}</td><td className="emp-num">{hm(r.minutos)}</td>
              <td className={`emp-num ${nivel(pct)}`}><b>{fmt(rend, 1)} /h</b>{pct != null && <small className="emp-sub"> {fmt(pct * 100, 0)} %</small>}</td></tr>; })}</tbody>
          </table>
          {puedeEscribir && <button className="btn-secondary emp-borrar" onClick={borrarDia}><i className="fa-solid fa-trash-can"></i> Borrar lo cargado de este día</button>}
        </>}
      </div>
    </div>
  );
}
