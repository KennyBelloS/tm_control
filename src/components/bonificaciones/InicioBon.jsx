import { useMemo } from 'react';
import { fmt$, fmtN, fFecha } from './util';
import { FUENTES } from '../../lib/bonificaciones/parametros';

/**
 * INICIO de Bonificaciones: por qué está activo el módulo, cómo se gana la bonificación (con los valores de ESTA temporada),
 * qué falta para que los pagos sean confiables, la rutina diaria y de dónde sale cada dato (qué trae la app sola y qué se sube).
 */
export default function InicioBon({ D, L, t, hasta, irA }) {
  const p = D.params;
  const total = L.fechas.length, hoyN = hasta ? L.fechas.indexOf(hasta) + 1 : total;
  const diaRef = L.porDia.at(-2) || L.porDia.at(-1);           // ayer (los archivos de un día se suben al día siguiente)
  const sinPaquete = useMemo(() => [...new Set(L.filas.filter(f => f.revisar.some(r => /no tiene paquete|Sin rol/.test(r))).map(f => f.rol || 'sin rol'))], [L.filas]);
  const porRevisar = L.filas.filter(f => f.revisar.length).length;
  const ultimoCorte = D.cortes.at(-1);
  const rolesPorPaquete = useMemo(() => {
    const m = new Map();
    for (const [rol, x] of Object.entries(p.roles || {})) for (const tipo of ['antiguo', 'nuevo']) { const id = x?.[tipo]; if (!id) continue; if (!m.has(id)) m.set(id, new Set()); m.get(id).add(tipo === 'nuevo' && x.antiguo !== id ? `${rol} (nuevo)` : rol); }
    return m;
  }, [p.roles]);

  const pasos = [
    { ok: D.personas.length > 0, titulo: 'Base de personas de la temporada', det: D.personas.length ? `${fmtN(D.personas.length)} personas cargadas${sinPaquete.length ? ` · ${sinPaquete.length} rol(es) sin paquete` : ''}` : 'Aún no hay personas: súbelas en Personas', tab: 'personas' },
    { ok: D.parametrosGuardados, titulo: 'Parámetros revisados', det: D.parametrosGuardados ? 'Guardados para esta temporada' : 'Se usan los de fábrica (Día de la Madre 2026): revísalos', tab: 'parametros' },
    { ok: diaRef ? diaRef.metaG != null && diaRef.datoG != null : false, titulo: `Metas del día${diaRef ? ` (${fFecha(diaRef.fecha, true)})` : ''}`, det: diaRef && diaRef.metaG != null ? 'Meta y ejecutado global confirmados' : 'Confirma la meta y el ejecutado global', tab: 'dia', fecha: diaRef?.fecha },
    { ok: diaRef ? diaRef.marcaciones > 0 : false, titulo: 'Asistencia del día', det: diaRef ? `${fmtN(diaRef.marcaciones)} con marcación · ${fmtN(diaRef.ausencias)} faltaron` : '—', tab: 'asistencia', fecha: diaRef?.fecha },
    { ok: diaRef ? diaRef.parejas > 0 : false, titulo: 'Parejas bonchador – clasificador', det: diaRef ? `${fmtN(diaRef.parejas)} parejas ese día` : '—', tab: 'parejas', fecha: diaRef?.fecha },
    { ok: diaRef ? diaRef.conCalidad > 0 : false, titulo: 'Calidad del día', det: diaRef ? `${fmtN(diaRef.conCalidad)} con dato · ${fmtN(diaRef.bajoCalidad)} bajo el mínimo` : '—', tab: 'calidad', fecha: diaRef?.fecha },
    { ok: porRevisar === 0, titulo: 'Casos por revisar', det: porRevisar ? `${fmtN(porRevisar)} persona-día con algo por corregir (se pagan en $0 esa parte)` : 'Nada por revisar', tab: 'resumen' },
    { ok: !!ultimoCorte, titulo: 'Cortes de pago', det: ultimoCorte ? `Último: «${ultimoCorte.nombre}» hasta ${fFecha(ultimoCorte.hasta)}` : 'Todavía no se ha hecho ningún corte', tab: 'cortes' }
  ];

  return (
    <div className="bon-inicio">
      <section className="panel bon-inicio-hero">
        <div>
          <span className="bon-ey">Temporada activa</span>
          <h2>{t.nombre}</h2>
          <p>{fFecha(t.inicio)} → {fFecha(t.fin)} · {fmtN(total)} días · hoy es el día <b>{fmtN(Math.max(1, hoyN))}</b> de {fmtN(total)}</p>
        </div>
        <div className="bon-inicio-cifras"><span><b>{fmt$(L.totales.pagable)}</b>a pagar hasta hoy</span><span><b>{fmtN(L.resumen.filter(s => s.activo).length)}</b>personas activas</span><span><b>{fmt$(p.presentismo_total / p.dias + p.calidad_total / p.dias)}</b>presentismo + calidad por día</span></div>
      </section>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-circle-question"></i> ¿Por qué está activo este módulo?</h2></div></div>
        <p>El Administrador activó la temporada <b>«{t.nombre}»</b> en <b>Configuración → Temporada de bonificaciones</b>{t.creado_en ? <> el {fFecha(String(t.creado_en).slice(0, 10))}</> : ''}. Durante la temporada (San Valentín, Día de la Madre…) a toda la poscosecha se le paga una <b>bonificación diaria</b>; este módulo reemplaza el Excel «BONIFICACION POSCOSECHA» y calcula cada día cuánto gana cada persona.</p>
        <p>Mientras la temporada está activa la app entra en <b>modo rendimiento</b> (se apagan adornos pesados) porque se mueven muchos más datos. Solo lo ven el <b>Administrador</b> y el <b>Ingeniero</b>. Cuando el Administrador cierra la temporada el módulo se oculta y la app vuelve a la normalidad; los datos y los cortes de pago quedan guardados en una base de datos aparte.</p>
      </section>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-gift"></i> Cómo se gana la bonificación (cada día)</h2><p>Valores de esta temporada; todos se cambian en Parámetros.</p></div></div>
        <div className="bon-conceptos">
          <div><b>Presentismo</b><span>{fmt$(p.presentismo_total / p.dias)}</span><small>Cada día que vino (sin novedad y con marcación). {fmt$(p.presentismo_total)} ÷ {fmtN(p.dias)} días.</small></div>
          <div><b>Calidad</b><span>{fmt$(p.calidad_total / p.dias)}</span><small>Si vino y su calidad del día es de {Math.round(p.calidad_minima * 100)} % o más (sin dato cuenta {Math.round(p.calidad_sin_dato * 100)} %).</small></div>
          <div><b>Rendimiento</b><span>según su paquete</span><small>Depende del ROL y de si es antiguo o nuevo (tabla de abajo). La pareja bonchador–clasificador gana lo mismo.</small></div>
          <div><b>Meta global</b><span>{fmt$(p.meta_global_valor)}</span><small>Por cada {fmtN(p.meta_global_cada)} tallos sobre la meta global del día, para todos los que vinieron.</small></div>
        </div>
        <div className="table-wrapper bon-desliza"><table className="bon-tabla bon-ancha" data-sin-tarjetas>
          <thead><tr><th>Paquete</th><th>Se mide por</th><th>Desde → paga por día</th><th>Roles</th></tr></thead>
          <tbody>{Object.entries(p.paquetes || {}).sort((a, b) => Number(a[0]) - Number(b[0])).map(([id, q]) => (
            <tr key={id}><td><b>{id}</b> · {q.nombre}</td><td>{FUENTES[q.fuente] || q.fuente}</td>
              <td className="bon-escalones">{(q.escalones || []).map(([d, v]) => `${['linea', 'formadores', 'empaque'].includes(q.fuente) ? Math.round(d * 100) + ' %' : fmtN(d)} → ${fmt$(v)}`).join(' · ')}</td>
              <td><small>{[...(rolesPorPaquete.get(id) || [])].join(', ') || '—'}</small></td></tr>))}</tbody>
        </table></div>
      </section>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-list-check"></i> ¿Qué falta?</h2><p>Lo verde está listo; lo amarillo, por hacer. Toca para ir.</p></div></div>
        <ul className="bon-pasos">{pasos.map(x => (
          <li key={x.titulo} className={x.ok ? 'ok' : 'falta'}><i className={`fa-solid ${x.ok ? 'fa-circle-check' : 'fa-circle-exclamation'}`}></i>
            <div><b>{x.titulo}</b><small>{x.det}</small></div><button className="btn btn-secondary btn-sm" onClick={() => irA(x.tab, x.fecha)}>Ir</button></li>))}</ul>
      </section>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-route"></i> La rutina de cada día</h2></div></div>
        <ol className="bon-rutina">
          <li>Carga como siempre <b>Rendimientos</b> (boncheo), <b>Clasificación</b> y las <b>parejas en Líneas</b>: Bonificaciones los toma solos.</li>
          <li><b>Día a día</b> (el día de ayer): confirma la meta y el ejecutado global, escribe la meta de cada línea, las cajas de empaque y el rendimiento general. Guarda.</li>
          <li><b>Asistencia</b>: sube la marcación y las ausencias (o corrige a mano). Revisa quién faltó, quién llegó y quién se fue.</li>
          <li><b>Parejas</b>: revisa que cada clasificador tenga su bonchador; cambia la pareja si hace falta.</li>
          <li><b>Calidad</b> y <b>Horas extras</b>: sube sus Excel.</li>
          <li><b>Resumen → Por revisar</b>: corrige lo amarillo. En <b>Liquidación</b> ves cuánto va ganando cada persona.</li>
          <li>Al cerrar un período de pago: <b>Cortes de pago</b> → Nuevo corte → descarga el Excel para nómina.</li>
        </ol>
      </section>

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-diagram-project"></i> De dónde sale cada dato</h2></div></div>
        <div className="table-wrapper bon-desliza"><table className="bon-tabla bon-ancha" data-sin-tarjetas>
          <thead><tr><th>Dato</th><th>De dónde</th><th>Hoja del Excel que reemplaza</th></tr></thead>
          <tbody>
            <tr><td>Rendimiento de cada bonchador (tallos/h)</td><td>Automático · Rendimientos (Histórico)</td><td>RENDIMIENTO DIARIO BON-CLAS, TB RENDIMIENTO BONCHEO</td></tr>
            <tr><td>Parejas bonchador – clasificador</td><td>Automático · Líneas (Asignar clasificador); se cambian en Parejas</td><td>PAREJAS DIA</td></tr>
            <tr><td>Línea del día de cada persona</td><td>Automático · Líneas (asignación diaria); a mano en Día a día</td><td>DIARIO</td></tr>
            <tr><td>Rol del día</td><td>Bonchador/clasificador: automático por su pareja · los demás: base o a mano</td><td>DIARIO (cambios diarios de rol)</td></tr>
            <tr><td>Ejecutado de cada línea</td><td>Automático · Clasificación</td><td>RESUMEN DIA</td></tr>
            <tr><td>Meta y ejecutado global</td><td>La app sugiere (Rendimientos y Clasificación); se confirman a mano</td><td>RESUMEN DIA</td></tr>
            <tr><td>Activos e inactivos</td><td>Base de la temporada + inactivos de Personas (automático)</td><td>BASE INICIAL, ACTIVO4</td></tr>
            <tr><td>Asistencia (marcación y ausencias)</td><td>Se sube en Excel o a mano · Asistencia</td><td>AUSENCIAS, EXTRAS, DIAS TRABAJADOS, Hoja3/Hoja4</td></tr>
            <tr><td>Calidad</td><td>Se sube en Excel o a mano · Calidad</td><td>CALIDAD</td></tr>
            <tr><td>Horas extras</td><td>Se sube en Excel o a mano · Horas extras</td><td>EXTRAS, EXTRAS 13-16</td></tr>
            <tr><td>Montos, escalones, paquetes y roles</td><td>Parámetros (editables)</td><td>PARAMETROS MD / SV, RANGOS$</td></tr>
            <tr><td>Cuánto gana cada persona</td><td>Calculado · Liquidación, Día a día, Parejas</td><td>BASE RENDIMIENTO-ASISTENCIA, Detalle, Hoja6</td></tr>
            <tr><td>Pagos ya hechos</td><td>Cortes de pago</td><td>NOMINA (cortes)</td></tr>
          </tbody>
        </table></div>
      </section>
    </div>
  );
}
