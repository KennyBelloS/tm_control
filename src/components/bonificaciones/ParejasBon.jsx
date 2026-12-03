import { useMemo, useState } from 'react';
import TiraDias from './TiraDias';
import { fmt$, fmtN, fFecha, lineaTxt, guardarCambioDia, nombreTipo } from './util';
import { ROLES_PAREJA } from '../../lib/bonificaciones/calculo';
import { normalizarRol } from '../../lib/bonificaciones/parametros';

/**
 * PAREJAS bonchador–clasificador (hoja «PAREJAS DIA» del Excel).
 * La pareja de cada día la trae Líneas (Asignar clasificador a un bonchador); aquí se ve, se resume y se puede cambiar SOLO para Bonificaciones.
 * La pareja gana lo mismo por rendimiento: el clasificador cobra el rendimiento de su bonchador de ese día.
 */
export default function ParejasBon(ctx) {
  const { D, L, soloLectura, fechaDia, setFechaDia, irA } = ctx;
  const [fecha, setFecha] = useState(fechaDia && L.fechas.includes(fechaDia) ? fechaDia : L.fechas.at(-1) ?? null);
  const [q, setQ] = useState(''), [linea, setLinea] = useState(''), [nueva, setNueva] = useState({ c: '', b: '' });
  const elegir = f => { setFecha(f); if (f) setFechaDia(f); };
  const puedeEditar = !soloLectura && !D.sinColumnaPareja;

  const dia = useMemo(() => {
    if (!fecha) return null;
    const fs = L.filas.filter(x => x.fecha === fecha), porId = new Map(fs.map(x => [x.id, x]));
    const pares = fs.filter(x => x.rol === 'CLASIFICADOR' && x.pareja).map(c => {
      const b = porId.get(c.pareja) || null;
      return { c, b, bId: c.pareja, bNombre: b?.nombre || c.parejaNombre, linea: b?.linea ?? c.linea, rend: b?.rendValor ?? c.rendValor, origen: c.parejaOrigen };
    }).sort((x, y) => (x.linea ?? 99) - (y.linea ?? 99) || String(x.bNombre).localeCompare(String(y.bNombre)));
    const conClasif = new Set(pares.map(p => p.bId));
    const bonchSolos = fs.filter(x => x.rol === 'BONCHADOR' && !conClasif.has(x.id));
    const clasifSolos = fs.filter(x => x.rol === 'CLASIFICADOR' && !x.pareja);
    const bonchadores = fs.filter(x => x.rol === 'BONCHADOR').sort((a, b) => a.nombre.localeCompare(b.nombre));
    const candidatosC = fs.filter(x => (ROLES_PAREJA.has(normalizarRol(D.personas.find(p => Number(p.colaborador_id) === x.id)?.rol)) || x.rol === 'CLASIFICADOR') && !(x.rol === 'CLASIFICADOR' && x.pareja) && !conClasif.has(x.id)).sort((a, b) => a.nombre.localeCompare(b.nombre));
    const rends = bonchadores.filter(x => x.rendValor != null).map(x => x.rendValor);
    return { fs, pares, bonchSolos, clasifSolos, bonchadores, candidatosC, prom: rends.length ? rends.reduce((a, b) => a + b, 0) / rends.length : null, cambios: pares.filter(p => p.origen === 'mano').length };
  }, [fecha, L.filas, D.personas]);

  const lineas = useMemo(() => [...new Set((dia?.pares || []).map(p => p.linea).filter(n => n != null))].sort((a, b) => a - b), [dia]);
  const visibles = (dia?.pares || []).filter(p => (!linea || String(p.linea) === linea) && (!q.trim() || `${p.bNombre} ${p.c.nombre} ${p.bId} ${p.c.id}`.toUpperCase().includes(q.trim().toUpperCase())));

  const cambiar = (idC, valor) => guardarCambioDia(ctx, fecha, idC, { pareja: valor }, ['pareja']);
  async function exportar() {
    const { exportarTabla } = await import('../../lib/bonificaciones/archivos');
    const filas = [];
    for (const f of L.fechas) for (const c of L.filas.filter(x => x.fecha === f && x.rol === 'CLASIFICADOR' && x.pareja)) {
      const b = L.filas.find(x => x.fecha === f && x.id === c.pareja);
      filas.push({ Fecha: f, 'Línea': b?.linea ?? c.linea ?? '', 'Código bonchador': c.pareja, Bonchador: b?.nombre || c.parejaNombre, 'Asistencia bonchador': b ? nombreTipo(b.cobra ? 'A1' : b.asistencia) : 'No está en la base',
        'Código clasificador': c.id, Clasificador: c.nombre, 'Asistencia clasificador': nombreTipo(c.cobra ? 'A1' : c.asistencia), 'Rendimiento (tallos/h)': b?.rendValor ?? c.rendValor ?? '',
        'Calidad bonchador %': b?.calidadPct != null ? Math.round(b.calidadPct * 100) : '', 'Calidad clasificador %': c.calidadPct != null ? Math.round(c.calidadPct * 100) : '',
        '$ bonchador día': Math.round(b?.total || 0), '$ clasificador día': Math.round(c.total), Origen: c.parejaOrigen === 'mano' ? 'Cambiada en Bonificaciones' : 'Líneas' });
    }
    exportarTabla(filas, 'Parejas', `Parejas ${ctx.t.nombre}`);
  }

  return (
    <div className="bon-dia">
      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-people-arrows"></i> Parejas bonchador – clasificador</h2>
          <p>La pareja de cada día la trae <b>Líneas → Asignar un clasificador a un bonchador</b>. Aquí se ve con su rendimiento, línea, asistencia y calidad, y se puede <b>cambiar solo para Bonificaciones</b> (no cambia Líneas). La pareja gana lo mismo por rendimiento: el clasificador cobra el de su bonchador.</p></div>
          <button className="btn btn-secondary btn-sm" onClick={exportar}><i className="fa-solid fa-file-excel"></i> Descargar todas</button></div>
        {D.sinColumnaPareja && <p className="bon-nota aviso"><i className="fa-solid fa-database"></i> Para poder cambiar parejas aquí falta correr el SQL nuevo en la base de Bonificaciones (columna <code>pareja</code>). Mientras tanto se ven y se pagan las parejas de Líneas.</p>}
        <TiraDias L={L} fecha={fecha} setFecha={elegir} todos marca={f => (L.porDia.find(d => d.fecha === f)?.parejas || 0) > 0 ? true : undefined} />
      </section>

      {fecha == null ? (
        <section className="panel">
          <div className="panel-header"><div><h2>Resumen por día</h2><p>Toca un día para ver sus parejas.</p></div></div>
          <div className="table-wrapper"><table className="bon-tabla">
            <thead><tr><th>Día</th><th className="num">Parejas</th><th className="num">Promedio bonchadores (t/h)</th><th className="num">Cambiadas aquí</th><th className="num">Clasificadores sin pareja</th></tr></thead>
            <tbody>{L.porDia.map(d => { const fs = L.filas.filter(x => x.fecha === d.fecha); return (
              <tr key={d.fecha} className="bon-fila-clic" onClick={() => elegir(d.fecha)}><td>{fFecha(d.fecha, true)}</td><td className="num">{fmtN(d.parejas)}</td><td className="num">{fmtN(d.promBonchadores)}</td>
                <td className="num">{fmtN(fs.filter(x => x.parejaOrigen === 'mano').length)}</td><td className="num">{fmtN(fs.filter(x => x.rol === 'CLASIFICADOR' && !x.pareja).length)}</td></tr>); })}</tbody>
          </table></div>
        </section>
      ) : dia && (
        <>
          <section className="bon-kpis">
            <div className="bon-kpi"><span>Parejas el {fFecha(fecha, true)}</span><b>{fmtN(dia.pares.length)}</b><small>{dia.cambios ? `${dia.cambios} cambiada(s) aquí` : 'todas de Líneas'}</small></div>
            <div className="bon-kpi"><span>Promedio bonchadores</span><b>{fmtN(dia.prom)}</b><small>tallos por hora</small></div>
            <div className="bon-kpi"><span>Bonchadores sin clasificador</span><b>{fmtN(dia.bonchSolos.length)}</b><small>cobran su propio rendimiento</small></div>
            <div className={`bon-kpi ${dia.clasifSolos.length ? 'mal' : ''}`}><span>Clasificadores sin pareja</span><b>{fmtN(dia.clasifSolos.length)}</b><small>{dia.clasifSolos.length ? 'no cobran rendimiento: asígnales pareja' : 'ninguno'}</small></div>
          </section>

          <section className="panel">
            <div className="bon-filtros">
              <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar bonchador o clasificador…" value={q} onChange={e => setQ(e.target.value)} /></label>
              <select value={linea} onChange={e => setLinea(e.target.value)} aria-label="Línea"><option value="">Todas las líneas</option>{lineas.map(n => <option key={n} value={n}>{lineaTxt(n)}</option>)}</select>
            </div>
            <div className="table-wrapper">
              <table className="bon-tabla bon-parejas bon-movil" data-sin-tarjetas>
                <thead><tr><th>Línea</th><th>Bonchador</th><th>Clasificador</th><th className="num">Rendimiento</th><th className="num">Calidad B / C</th><th className="num">Gana hoy B</th><th className="num">Gana hoy C</th><th>Pareja</th></tr></thead>
                <tbody>{visibles.map(p => (
                  <tr key={p.c.id} className={p.origen === 'mano' ? 'bon-cambiada' : ''}>
                    <td>{lineaTxt(p.linea)}</td>
                    <td className="bon-nombre"><b>{p.bNombre}</b><small className="bon-origen">{p.bId} · {p.b ? nombreTipo(p.b.cobra ? 'A1' : p.b.asistencia) : 'no está en la base'}</small></td>
                    <td className="bon-nombre"><b>{p.c.nombre}</b><small className="bon-origen">{p.c.id} · {nombreTipo(p.c.cobra ? 'A1' : p.c.asistencia)}</small></td>
                    <td className="num"><b>{fmtN(p.rend)}</b><small className="bon-origen">t/h · escalón {fmt$(p.c.rendPago)} c/u</small></td>
                    <td className="num">{p.b?.calidadPct != null ? `${Math.round(p.b.calidadPct * 100)} %` : '—'} / {p.c.calidadPct != null ? `${Math.round(p.c.calidadPct * 100)} %` : '—'}</td>
                    <td className="num">{p.b ? fmt$(p.b.total) : '—'}</td>
                    <td className="num">{fmt$(p.c.total)}</td>
                    <td>{puedeEditar ? (
                      <select value={p.origen === 'mano' ? String(p.bId) : ''} onChange={e => cambiar(p.c.id, e.target.value === '' ? null : Number(e.target.value))} aria-label={`Pareja de ${p.c.nombre}`}>
                        <option value="">{p.origen === 'mano' ? 'Volver a la de Líneas' : `De Líneas: ${p.bNombre}`}</option>
                        <option value="0">Sin pareja este día</option>
                        {dia.bonchadores.filter(b => b.id !== p.c.id).map(b => <option key={b.id} value={b.id}>{b.nombre} ({b.id})</option>)}
                      </select>) : <small className="bon-origen">{p.origen === 'mano' ? 'Cambiada en Bonificaciones' : 'De Líneas'}</small>}</td>
                  </tr>))}</tbody>
              </table>
            </div>
            {!visibles.length && <p className="bon-vacio">{dia.pares.length ? 'Nadie coincide con el filtro.' : 'Este día no hay parejas: asígnalas en Líneas o aquí abajo.'}</p>}
          </section>

          <section className="panel">
            <div className="panel-header"><div><h2>Sin pareja este día</h2><p>Un clasificador sin pareja no cobra rendimiento (sí presentismo, calidad y meta global). Un bonchador sin clasificador cobra su propio rendimiento.</p></div></div>
            {puedeEditar && (
              <div className="bon-form-persona bon-nueva-pareja">
                <label>Clasificador<select value={nueva.c} onChange={e => setNueva({ ...nueva, c: e.target.value })}><option value="">Elige…</option>{dia.candidatosC.map(x => <option key={x.id} value={x.id}>{x.nombre} ({x.id}) · {x.rol || 'sin rol'}</option>)}</select></label>
                <label>Bonchador<select value={nueva.b} onChange={e => setNueva({ ...nueva, b: e.target.value })}><option value="">Elige…</option>{dia.bonchadores.filter(b => String(b.id) !== nueva.c).map(b => <option key={b.id} value={b.id}>{b.nombre} ({b.id})</option>)}</select></label>
                <button className="btn btn-primary" disabled={!nueva.c || !nueva.b} onClick={async () => { if (await cambiar(Number(nueva.c), Number(nueva.b))) setNueva({ c: '', b: '' }); }}><i className="fa-solid fa-link"></i> Formar pareja este día</button>
              </div>
            )}
            <div className="bon-dos-listas">
              <div><h3>Clasificadores sin pareja ({dia.clasifSolos.length})</h3>{dia.clasifSolos.length ? <ul className="bon-lista">{dia.clasifSolos.map(x => <li key={x.id}><b>{x.nombre}</b> <small>{x.id} · {lineaTxt(x.linea)} · {nombreTipo(x.cobra ? 'A1' : x.asistencia)}</small></li>)}</ul> : <p className="bon-vacio">Ninguno.</p>}</div>
              <div><h3>Bonchadores sin clasificador ({dia.bonchSolos.length})</h3>{dia.bonchSolos.length ? <ul className="bon-lista">{dia.bonchSolos.map(x => <li key={x.id}><b>{x.nombre}</b> <small>{x.id} · {lineaTxt(x.linea)} · {fmtN(x.rendValor)} t/h</small></li>)}</ul> : <p className="bon-vacio">Ninguno.</p>}</div>
            </div>
            <div className="bon-acciones"><button className="btn btn-secondary btn-sm" onClick={() => irA('dia', fecha)}><i className="fa-solid fa-calendar-day"></i> Ver todo el día en «Día a día»</button></div>
          </section>
        </>
      )}
    </div>
  );
}
