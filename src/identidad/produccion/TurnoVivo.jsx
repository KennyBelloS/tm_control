/* Producción en vivo — el TURNO ACTUAL como protagonista (reconstrucción, sin resúmenes ni tarjetas sueltas).
   Arriba: la cifra del turno y, debajo, UNA barra de avance con la cara del turno montada sobre su punta (la cara sube con el avance y cambia de
   humor con los mismos umbrales de siempre). Justo debajo, lo importante a la vista: cuánto falta, mesas, rendimiento y meta/hora.
   Abajo: «Por hora» — una lista de las cargas del turno (miniaturas) y el panel de foco que muestra lo elegido; si a la persona le toca la araña
   (Kenny), ella sube la miniatura elegida por un hilo hasta el panel. El cambio de foco es siempre inmediato para quien no tiene animación.
   Solo presenta datos que ya calcula el Dashboard: no consulta nada ni cambia permisos. */
import { useMemo, useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import CaraTurno from '../CaraTurno';
import NumeroAnimado from '../../components/NumeroAnimado';
import { pedirTrae } from '../criaturas/AranaEscena';

const color = p => (p >= 100 ? '#3DCB6C' : p >= 60 ? '#A7D63B' : p >= 30 ? '#F2B233' : '#F0605D');
const texto = p => (p >= 100 ? '¡Meta alcanzada!' : p >= 60 ? 'Vamos bien, sigue así' : p >= 30 ? 'A mitad de camino' : 'Falta bastante para la meta');
const nf = n => Math.round(Number(n) || 0).toLocaleString('es-CO');

export default function TurnoVivo({ actual, metaHoy, metaHora, horas, hoy, soloHoras = false }) {
  const pct = Number(actual.cumplimiento) || 0, p = Math.min(100, Math.max(0, pct)), faltan = metaHoy - actual.totalTallos;
  const [sel, setSel] = useState('todo'), [vista, setVista] = useState('todo'), foco = useRef(null), tick = useRef(0), [key, setKey] = useState(0);
  const maxH = useMemo(() => Math.max(1, ...horas.map(h => h.tallos)), [horas]);
  useEffect(() => { if (sel !== 'todo' && !horas.some(h => h.hora === sel)) { setSel('todo'); setVista('todo'); } }, [horas, sel]);
  const elegir = (id, ev) => {
    if (id === sel || tick.current) return;
    const aplicar = () => { setSel(id); setVista(id); setKey(k => k + 1); };
    const chip = ev.currentTarget;
    tick.current = 1; setTimeout(() => { tick.current = 0; }, 400);
    if (id !== 'todo' && pedirTrae(chip, foco.current, aplicar)) { tick.current = 1; setTimeout(() => { tick.current = 0; }, 4200); setSel(id); return; }   // la araña lo trae; el contenido cambia a mitad de camino
    aplicar();
  };
  const hSel = vista === 'todo' ? null : horas.find(h => h.hora === vista);
  const dato = hSel ? { titulo: `Carga de las ${hSel.hora}`, tallos: hSel.tallos, mesas: hSel.mesas, rend: hSel.rend, parte: actual.totalTallos ? Math.round(hSel.tallos / actual.totalTallos * 100) : 0 }
    : { titulo: 'Todo el turno', tallos: actual.totalTallos, mesas: actual.personas, rend: actual.rendimientoPromedio, parte: 100 };
  const dRend = metaHora ? Math.round((dato.rend - metaHora) / metaHora * 100) : 0;
  if (soloHoras && horas.length === 0) return null;
  return (
    <section className={`tv ${soloHoras ? 'tv-solo-horas' : ''}`} aria-labelledby="tv-t">
      {soloHoras ? <header className="tv-cab"><h2 id="tv-t">Cargas del turno por hora</h2><span className="tv-meta-cab">Toca una hora para verla en el panel</span></header> : <>
      <header className="tv-cab">
        <span className="tv-vivo"><i></i> En vivo</span>
        <h2 id="tv-t">Turno actual</h2>
        <span className="tv-meta-cab">{hoy.split('-').reverse().join('/')}{actual.horaTurno ? ` · última carga ${actual.horaTurno}` : ''} · {actual.bloques} {actual.bloques === 1 ? 'bloque' : 'bloques'}</span>
      </header>

      <div className="tv-cifra">
        <div className="tv-tallos"><b><NumeroAnimado valor={actual.totalTallos} /></b><span>tallos</span></div>
        <div className="tv-de"><small>de la meta del día</small><strong>{nf(metaHoy)}</strong></div>
        <div className="tv-pct" style={{ color: color(pct) }} aria-label={`Cumplimiento ${pct} por ciento`}><NumeroAnimado valor={pct} formato={n => `${n}`} /><i>%</i></div>
      </div>

      <div className="tv-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(pct, 100)} aria-label="Avance hacia la meta del día" style={{ '--p': p, '--c': color(pct) }}>
        <div className="tv-pista"><div className="tv-llena"></div>{[25, 50, 75].map(g => <i key={g} className="tv-hito" style={{ left: `${g}%` }}><em>{g}</em></i>)}<i className="tv-hito tv-fin"><em>meta</em></i></div>
        <div className="tv-cara" aria-hidden="true"><CaraTurno pct={pct} size={64} /></div>
      </div>
      <p className="tv-frase"><b style={{ color: color(pct) }}>{texto(pct)}</b> · {pct >= 100 ? `superada por ${nf(-faltan)} tallos` : `faltan ${nf(faltan)} tallos`}</p>

      <dl className="tv-datos">
        <div className="tv-d tv-d-clave"><dt>{pct >= 100 ? 'Superado por' : 'Faltan'}</dt><dd><NumeroAnimado valor={Math.abs(faltan)} /></dd><small>tallos</small></div>
        <div className="tv-d"><dt>Mesas activas</dt><dd><NumeroAnimado valor={actual.personas} /></dd><small>con carga hoy</small></div>
        <div className="tv-d"><dt>Rendimiento</dt><dd><NumeroAnimado valor={actual.rendimientoPromedio} /></dd><small>tallos/h · meta {metaHora}</small></div>
        <div className="tv-d"><dt>Por persona</dt><dd><NumeroAnimado valor={actual.promedioPersona} /></dd><small>promedio del turno</small></div>
      </dl>

      </>}
      {horas.length > 0 && <div className="tv-horas">
        <div className="tv-lista" role="listbox" aria-label="Cargas del turno por hora">
          <button type="button" role="option" aria-selected={sel === 'todo'} className={`tv-ficha ${sel === 'todo' ? 'on' : ''}`} onClick={e => elegir('todo', e)}>
            <span className="tv-h">Todo el turno</span><span className="tv-t">{nf(actual.totalTallos)}</span><span className="tv-bar"><i style={{ width: '100%' }}></i></span>
          </button>
          {horas.map(h => <button key={h.hora} type="button" role="option" aria-selected={sel === h.hora} className={`tv-ficha ${sel === h.hora ? 'on' : ''}`} onClick={e => elegir(h.hora, e)}>
            <span className="tv-h">{h.hora}</span><span className="tv-t">{nf(h.tallos)}</span><span className="tv-bar"><i style={{ width: `${Math.max(6, h.tallos / maxH * 100)}%` }}></i></span>
          </button>)}
        </div>
        <div className="tv-foco" ref={foco} data-escenario aria-live="polite">
          <div className="tv-foco-in" key={key}>
            <span className="tv-foco-et">{dato.titulo}</span>
            <b className="tv-foco-n">{nf(dato.tallos)}<small> tallos</small></b>
            <div className="tv-foco-fila">
              <span><em>Mesas</em><strong>{nf(dato.mesas)}</strong></span>
              <span><em>Rendimiento</em><strong>{nf(dato.rend)}<small>/h</small></strong></span>
              <span className={dRend >= 0 ? 'up' : 'down'}><em>Frente a la meta/h</em><strong>{dRend >= 0 ? '+' : ''}{dRend}%</strong></span>
              {hSel && <span><em>Del turno</em><strong>{dato.parte}%</strong></span>}
            </div>
          </div>
        </div>
      </div>}
      {!soloHoras && <p className="tv-nota"><i className="fa-solid fa-circle-info"></i> La meta de hoy se define en <Link to="/configuracion">Configuración</Link>.</p>}
    </section>
  );
}
