import { useEffect, useState } from 'react';
import { leerActualizacion, horaCorta, diaDe, fechaCorta, hace, minutosAHora } from '../lib/actualizacionDatos';
import { textoHora } from '../lib/horario';
import '../styles/actualizacionDatos.css';

/**
 * v1.70.4 · Franja «Datos actualizados» del Dashboard: a qué hora se subió cada dato (turno de boncheo, clasificación, histórico),
 * hasta qué hora llega, hace cuánto, y a qué hora se refrescó esta pantalla. Se vuelve a leer con cada cambio en tiempo real
 * (`tick`) y cada 2 minutos; el «hace …» se actualiza cada 30 s (setInterval, sin animación).
 */
export default function ActualizacionDatos({ tick = 0, hoy, horaTurno, fechaHistorico, compacto = false }) {
  const [d, setD] = useState(null);
  const [refrescado, setRefrescado] = useState(null);
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    let vivo = true;
    const leer = () => leerActualizacion().then(r => { if (vivo) { setD(r); setRefrescado(new Date().toISOString()); } }).catch(() => {});
    leer();
    const t = setInterval(leer, 120000);
    return () => { vivo = false; clearInterval(t); };
  }, [tick]);
  useEffect(() => { const t = setInterval(() => setAhora(Date.now()), 30000); return () => clearInterval(t); }, []);

  const dia = iso => { const f = diaDe(iso); return !f ? '' : f === hoy ? 'hoy' : `el ${fechaCorta(f)}`; };
  const items = [
    { k: 'turno', ic: 'fa-bolt', t: 'Turno actual (boncheo)', x: d?.turno,
      sub: horaTurno ? `datos hasta las ${textoHora(horaTurno)}` : d?.turno?.fecha && d.turno.fecha !== hoy ? `es del ${fechaCorta(d.turno.fecha)}` : null },
    { k: 'clasificacion', ic: 'fa-boxes-stacked', t: 'Clasificación', x: d?.clasificacion,
      sub: d?.clasificacion ? `${d.clasificacion.fecha && d.clasificacion.fecha !== hoy ? `del ${fechaCorta(d.clasificacion.fecha)} · ` : ''}${d.clasificacion.corteMin != null ? `hasta las ${minutosAHora(d.clasificacion.corteMin)}` : ''}` : null },
    { k: 'historico', ic: 'fa-calendar-days', t: 'Histórico', x: d?.historico,
      sub: fechaHistorico ? `último día: ${fechaCorta(fechaHistorico)}` : null },
  ];
  const viejo = it => it.x?.en && (Date.now() - new Date(it.x.en).getTime()) > (it.k === 'historico' ? 36 : 2) * 3600e3;
  return (
    <div role="region" className={`dact${compacto ? ' compacto' : ''}`} aria-label="Hora de actualización de los datos">
      <header className="dact-cab"><i className="fa-solid fa-clock-rotate-left"></i> <b>Datos actualizados</b>
        <span className="dact-vivo" title="La pantalla se refresca sola cuando llegan datos nuevos"><i className="dact-punto" /> {refrescado ? `pantalla al día a las ${horaCorta(refrescado)}` : 'leyendo…'}</span></header>
      <ul>{items.map(it => <li key={it.k} className={`dact-it ${!it.x ? 'sin' : viejo(it) ? 'viejo' : 'ok'}`}>
        <span className="dact-ic"><i className={`fa-solid ${it.ic}`}></i></span>
        <span className="dact-txt"><small>{it.t}</small>
          {it.x?.en ? <><b>{horaCorta(it.x.en)} <em>{dia(it.x.en)}</em></b><span>{hace(it.x.en, ahora)}{it.sub ? ` · ${it.sub}` : ''}</span></>
            : <><b className="dact-nada">Sin dato</b><span>{d ? (it.sub || 'todavía no hay cargas registradas') : 'leyendo…'}</span></>}
        </span></li>)}</ul>
      {d?.turno && !d.turno.exacto && <p className="dact-nota">La hora del turno sale del aviso de carga: si se vuelve a subir la misma hora, queda la primera. Con el SQL de esta versión (base PRINCIPAL) se ve la hora exacta de cada carga.</p>}
    </div>
  );
}
