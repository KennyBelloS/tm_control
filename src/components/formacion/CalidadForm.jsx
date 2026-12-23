import { useState } from 'react';
import { resumenCalidad, pctCal, fCorta, CALIDAD_MINIMA, personasTemporada } from '../../lib/formacion';
import CargaArchivoBon from '../bonificaciones/CargaArchivoBon';
import '../../styles/cargaBon.css';

const SUBEN = ['administrador', 'ingeniero'];          // los mismos que suben la calidad en Bonificaciones (el servidor lo vuelve a revisar)

/**
 * v1.66.0 · CALIDAD EN FORMACIÓN. Es la MISMA calidad de Bonificaciones → Calidad (bon_dia_persona.calidad, base de Bonificaciones):
 *  · si ya se subió allá, aquí solo se lee (no se copia nada);
 *  · si no, el Administrador o el Ingeniero la pueden subir desde aquí con el mismo Excel, y queda guardada en el mismo sitio (Bonificaciones la ve igual).
 * Plegada hasta que la persona la abre.
 */
export default function CalidadForm({ lista, ctx }) {
  const [abierta, setAbierta] = useState(false);
  const [base, setBase] = useState(null);              // personas de la temporada (para emparejar el Excel), solo quien sube
  const [errorBase, setErrorBase] = useState('');
  const cal = ctx.calidad;
  const sube = SUBEN.includes(ctx.sesion?.rol) && ctx.sesion?.edicion !== 'ver';
  const filas = lista.map(a => ({ a, r: resumenCalidad(cal?.porPersona.get(Number(a.persona.id)), a.fechas.filter(f => f <= a.periodo.hasta)) }));
  const conDato = filas.filter(x => x.r.dias > 0);

  const abrirCarga = async () => {
    if (base || !ctx.temporada) return;
    try {
      setBase(await personasTemporada(ctx.temporada));
    } catch (e) { setErrorBase(e.message || 'No se pudo leer la lista de personas de la temporada.'); }
  };

  return (
    <details className="fo-bloque fo-cal-panel" open={abierta} onToggle={e => { setAbierta(e.currentTarget.open); if (e.currentTarget.open && sube) abrirCarga(); }}>
      <summary className="fo-cab"><h3><i className="fa-solid fa-clipboard-check"></i> Calidad en la formación {cal ? <small>· {conDato.length} de {lista.length} con dato</small> : <small>· leyendo…</small>}</h3>
        <p>La misma calidad de Bonificaciones (el % de cada día). En clasificación, el día que trabaja en pareja cuenta la calidad del bonchador (raya azul debajo). Si ya se subió allá, aquí solo se lee; si no, {sube ? 'puedes subir el Excel aquí y queda en el mismo sitio' : 'la sube el Administrador o el Ingeniero'}. En rojo: por debajo de {Math.round(CALIDAD_MINIMA * 100)} %.</p></summary>

      {cal?.sinBase && <p className="fo-nada"><i className="fa-solid fa-circle-info"></i> No se pudo leer la calidad de la temporada (sin conexión con la base de Bonificaciones). Lo demás de Formación sigue igual.</p>}
      {cal?.sinPermiso && <p className="fo-nada"><i className="fa-solid fa-lock"></i> Tu usuario no puede leer la calidad (falta actualizar el servidor con la versión 1.66.0).</p>}

      {cal && !cal.sinBase && !cal.sinPermiso && (!lista.length ? <p className="fo-nada">Nadie con estos filtros.</p> :
        <div className="fo-comp-caja"><table className="fo-comp fo-lista">
          <thead><tr><th>Persona</th><th>Días con dato</th><th>Promedio</th><th>Bajo {Math.round(CALIDAD_MINIMA * 100)} %</th><th>Cada día de formación</th></tr></thead>
          <tbody>{filas.map(({ a, r }) => <tr key={a.f.id} className="fo-click" onClick={() => ctx.abrir(a.f.id)}>
            <th scope="row"><b>{a.persona.nombre}</b><small> {a.persona.codigo_empleado || a.persona.id}</small></th>
            <td className="fo-num">{r.dias}</td>
            <td className="fo-num">{r.prom == null ? <small className="fo-tenue">sin dato</small> : <span className={`fo-cal-dia ${r.prom < CALIDAD_MINIMA ? 'bajo' : ''}`}>{pctCal(r.prom)}</span>}</td>
            <td className="fo-num">{r.dias ? r.bajos : '—'}</td>
            <td><div className="fo-cal-tira">{r.porDia.map(d => <span key={d.fecha} title={`${fCorta(d.fecha)}: ${d.v == null ? 'sin dato' : pctCal(d.v)}${ctx.calidad?.dePareja?.get(Number(a.persona.id))?.has(d.fecha) ? ' · calidad de la pareja (el bonchador de ese día)' : ''}`} className={`fo-cal-dia ${d.v == null ? 'vacio' : d.v < CALIDAD_MINIMA ? 'bajo' : ''} ${ctx.calidad?.dePareja?.get(Number(a.persona.id))?.has(d.fecha) ? 'par' : ''}`}>{d.v == null ? '·' : Math.round(d.v * 100)}</span>)}</div></td>
          </tr>)}</tbody>
        </table></div>)}
      {cal && !cal.sinBase && !cal.sinPermiso && lista.length > 0 && !conDato.length && <p className="fo-nada"><i className="fa-solid fa-circle-info"></i> Todavía no hay calidad subida para estas personas en esta temporada. Solo cuenta quien está en la lista de personas de Bonificaciones.</p>}

      {sube && ctx.temporada && <div className="fo-cal-subir">
        <h4><i className="fa-solid fa-file-import"></i> Subir el Excel de calidad (uno o varios días)</h4>
        {errorBase ? <p className="bon-error"><i className="fa-solid fa-circle-exclamation"></i> {errorBase}</p>
          : !base ? <p className="fo-nada"><i className="fa-solid fa-spinner fa-spin"></i> Preparando…</p>
          : <CargaArchivoBon tipo="calidad" D={{ personas: base }} t={ctx.temporada} actualizar={() => ctx.recargarCalidad()} fechaPlantilla="" />}
        <p className="fo-nota-graf"><span>Se guarda en Bonificaciones → Calidad (el mismo dato que se paga). Para esos días se reemplaza la calidad que ya estuviera.</span></p>
      </div>}
    </details>
  );
}
