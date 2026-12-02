import { useMemo, useState } from 'react';
import { agruparIncidentes, resumenIncidentes, SEVERIDAD } from '../../lib/incidentes';

const FILTROS = [['todos', 'Todos'], ['incidencia', 'Incidencias'], ['critico', 'Crítico'], ['alto', 'Alto'], ['medio', 'Medio'], ['rendimiento', 'Rendimiento'], ['info', 'Informativo']];
const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const fechaLarga = iso => new Date(iso).toLocaleString('es-CO', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', second: '2-digit' });
function hace(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  if (s < 90) return 'hace un momento'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400); return `hace ${d} ${d === 1 ? 'día' : 'días'}`;
}
/** Una línea de tiempo mínima: dónde cayó cada ocurrencia entre la primera y la última. */
function Huellas({ g }) {
  const a = +new Date(g.primera), b = +new Date(g.ultima), span = Math.max(1, b - a);
  return <span className="ci-huellas" aria-hidden="true">{g.registros.map((r, i) => <i key={i} style={{ left: `${g.ocurrencias === 1 ? 50 : ((+new Date(r.fecha) - a) / span) * 100}%` }} />)}</span>;
}
function Fila({ g, abierto, alternar }) {
  const sev = SEVERIDAD[g.sev];
  return (
    <li className={`ci-grupo ci-${g.sev} ${abierto ? 'abierto' : ''}`}>
      <button className="ci-fila" onClick={alternar} aria-expanded={abierto}>
        <span className="ci-riel" aria-hidden="true" />
        <span className="ci-titulo"><b>{g.titulo}</b><small><em className="ci-mod">{g.modulo}</em>{g.amigable}</small></span>
        <span className="ci-veces" title={`${g.ocurrencias} ${g.ocurrencias === 1 ? 'registro' : 'registros equivalentes'}`}><b>×{g.ocurrencias}</b><small>{sev.texto}</small></span>
        <span className="ci-quien" title={g.usuarios.map(u => `${u.nombre} (${u.veces})`).join(', ')}>
          <span className="ci-av">{g.usuarios.slice(0, 3).map(u => <i key={u.id}>{iniciales(u.nombre)}</i>)}</span>
          <small>{g.usuarios.length} {g.usuarios.length === 1 ? 'persona' : 'personas'}</small>
        </span>
        <span className="ci-cuando"><Huellas g={g} /><small>{hace(g.ultima)}</small></span>
        <i className="fa-solid fa-chevron-down ci-flecha" aria-hidden="true" />
      </button>
      {abierto && <div className="ci-detalle">
        <div className="ci-tec">
          <h4>Mensaje técnico completo</h4>
          <pre>{g.mensaje || '—'}</pre>
          <dl>
            <div><dt>Módulo</dt><dd>{g.modulo}</dd></div>
            <div><dt>Referencias</dt><dd>{g.refs.map(r => <code key={r}>{r}</code>)}</dd></div>
            <div><dt>Dispositivos</dt><dd>{g.dispositivos.join(', ') || '—'}</dd></div>
            <div><dt>Primera vez</dt><dd>{fechaLarga(g.primera)}</dd></div>
            <div><dt>Última vez</dt><dd>{fechaLarga(g.ultima)}</dd></div>
          </dl>
        </div>
        <div className="ci-hist">
          <h4>Historial de ocurrencias <small>({g.registros.length}, registros originales)</small></h4>
          <table><thead><tr><th>Cuándo</th><th>Persona</th><th>Dispositivo</th><th>Ref.</th><th>Ruta</th></tr></thead>
            <tbody>{g.registros.map((r, i) => <tr key={i}><td>{fechaLarga(r.fecha)}</td><td>{g.usuarios.find(u => u.id === (r.usuario_id || '—'))?.nombre || '—'}</td><td>{r.dispositivo || '—'}</td><td><code>{r.ref || '—'}</code></td><td><code>{r.ruta || '—'}</code></td></tr>)}</tbody></table>
        </div>
      </div>}
    </li>
  );
}
/** Centro de incidentes: agrupa lo equivalente, ordena por gravedad y muestra quién lo vio. Solo presentación de lo que la app ya registra. */
export default function CentroIncidentes({ recientes, nombres, totalPeriodo, personasPeriodo, dias }) {
  const grupos = useMemo(() => agruparIncidentes(recientes, nombres), [recientes, nombres]);
  const r = useMemo(() => resumenIncidentes(grupos), [grupos]);
  const [filtro, setFiltro] = useState('todos'), [abierto, setAbierto] = useState(null);
  const cuenta = k => (k === 'todos' ? grupos.length : k === 'incidencia' ? r.activos : r.por[k].grupos);
  const vista = grupos.filter(g => filtro === 'todos' || (filtro === 'incidencia' ? SEVERIDAD[g.sev].grupo === 'incidencia' : g.sev === filtro));
  const inc = vista.filter(g => SEVERIDAD[g.sev].grupo === 'incidencia'), adv = vista.filter(g => SEVERIDAD[g.sev].grupo === 'advertencia');
  const tono = r.por.critico.grupos ? 'critico' : r.por.alto.grupos ? 'alto' : r.activos ? 'medio' : 'ok';
  const lista = (titulo, nota, arr) => arr.length > 0 && <div className="ci-bloque"><h3>{titulo}<small>{nota}</small></h3><ul>{arr.map(g => <Fila key={g.id} g={g} abierto={abierto === g.id} alternar={() => setAbierto(abierto === g.id ? null : g.id)} />)}</ul></div>;
  return (
    <section className={`sg-bloque ci ci-tono-${tono}`} aria-labelledby="ci-t">
      <header className="sg-cab"><h2 id="ci-t">Centro de incidentes</h2><p>Los registros equivalentes se agrupan: un mismo fallo cuenta una vez, con cuántas veces ocurrió y a quién le pasó.</p></header>
      <div className="ci-mando">
        <div className="ci-cifra"><b>{r.activos}</b><span>{r.activos === 1 ? 'incidencia activa' : 'incidencias activas'}</span><small>{r.advertencias} {r.advertencias === 1 ? 'advertencia' : 'advertencias'} aparte</small></div>
        <div className="ci-barra" role="img" aria-label="Distribución por gravedad">
          {['critico', 'alto', 'medio', 'rendimiento', 'info'].map(k => r.por[k].ocurrencias > 0 && <i key={k} className={`ci-${k}`} style={{ flexGrow: r.por[k].ocurrencias }} title={`${SEVERIDAD[k].texto}: ${r.por[k].ocurrencias}`} />)}
          {r.total === 0 && <i className="ci-vacia" style={{ flexGrow: 1 }} />}
          <ul className="ci-leyenda">{['critico', 'alto', 'medio', 'rendimiento', 'info'].map(k => <li key={k} className={`ci-${k}`}><i /> {SEVERIDAD[k].texto} <b>{r.por[k].ocurrencias}</b></li>)}</ul>
        </div>
        <div className="ci-alcance"><b>{r.afectados}</b><span>{r.afectados === 1 ? 'persona afectada' : 'personas afectadas'}</span>
          {totalPeriodo != null && <small>{totalPeriodo} {totalPeriodo === 1 ? 'registro' : 'registros'} en {dias} días{personasPeriodo ? ` · ${personasPeriodo} personas` : ''}. Aquí se detallan los {r.registros} más recientes.</small>}</div>
      </div>
      <div className="ci-filtros" role="tablist" aria-label="Filtrar incidentes">{FILTROS.map(([k, t]) => <button key={k} role="tab" aria-selected={filtro === k} className={filtro === k ? 'on' : ''} onClick={() => setFiltro(k)}>{t}<b>{cuenta(k)}</b></button>)}</div>
      {grupos.length === 0 ? <p className="ci-calma"><i className="fa-solid fa-circle-check" /> Ninguna persona ha visto errores. Todo en calma.</p>
        : vista.length === 0 ? <p className="ci-calma">No hay incidentes con ese filtro.</p>
        : <>{lista('Incidencias', 'Fallos que afectan el trabajo, de mayor a menor gravedad', inc)}{lista('Advertencias', 'Lentitud y avisos que no son un fallo funcional', adv)}</>}
    </section>
  );
}
