import { mesaVisible } from '../../lib/mesa';
import { PROCESOS, pctTono } from '../../lib/formacion';
import { ChipSemaforo } from './ResumenForm';

const W = 300, H = 76;

/** Una tarjeta por persona: en qué día va, su curva contra lo esperado, el último día, la proyección y qué hacer. */
export default function TarjetasForm({ lista, abrir }) {
  return (
    <div className="fo-tarjetas">{lista.map(a => {
      const pts = a.dias.filter(d => d.rend != null), esp = a.dias.filter(d => d.esperado != null);
      const yMax = Math.max(60, ...a.dias.map(d => Math.max(d.rend || 0, d.esperado || 0)), a.estandar || 0) * 1.12;
      const x = n => 6 + (n - 1) / Math.max(1, a.n - 1) * (W - 12), y = v => H - 6 - v / yMax * (H - 12);
      const R = 19, C = 2 * Math.PI * R, avance = a.f.estado === 'formacion' ? Math.min(1, a.diaActual / a.n) : 1;
      const mesa = mesaVisible(a.persona.mesa);
      const proyPct = a.proy != null && a.estandar ? Math.min(130, Math.round(a.proy / a.estandar * 100)) : null;
      return (
        <button key={a.f.id} className={`fo-tarjeta fo-tj-${a.semaforo}`} onClick={() => abrir(a.f.id)}>
          <div className="fo-tj-cab">
            <div className="fo-tj-dia" aria-label={`Día ${a.diaActual} de ${a.n}`}><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r={R} className="fo-anillo-fondo" /><circle cx="24" cy="24" r={R} className="fo-anillo-valor" style={{ strokeDasharray: `${C * avance} ${C}` }} /></svg><b>{a.f.estado === 'formacion' ? a.diaActual : '✓'}</b><small>/{a.n}</small></div>
            <div className="fo-tj-quien"><b>{a.persona.nombre}</b><small>Cód. {a.persona.codigo_empleado || a.persona.id}{mesa != null ? ` · Mesa ${mesa}` : ''}</small><small>{a.formadora} · {a.linea} · {PROCESOS[a.f.proceso]}</small></div>
          </div>
          <svg className="fo-tj-spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            {esp.length > 1 && <path d={esp.map((d, i) => `${i ? 'L' : 'M'}${x(d.n)},${y(d.esperado)}`).join('')} className="fo-g-esp" />}
            {pts.length > 1 && <path d={pts.map((d, i) => `${i ? 'L' : 'M'}${x(d.n)},${y(d.rend)}`).join('')} className="fo-tj-linea" />}
            {pts.map(d => <circle key={d.n} cx={x(d.n)} cy={y(d.rend)} r="3.4" className={`fo-tj-p fo-c-${d.pct != null ? pctTono(d.pct) : 'adapt'}`} />)}
          </svg>
          <div className="fo-tj-datos">
            <span><small>Último día</small><b>{a.ultimo ? a.ultimo.rend : '—'}<i> t/h</i></b><em className={`fo-t-${a.ultimoMeta ? pctTono(a.ultimoMeta.pct) : 'sin'}`}>{a.ultimoMeta ? `${a.ultimoMeta.pct} % esperado` : 'adaptación'}</em></span>
            <span><small>Proyección D{a.n}</small><b>{a.proy ?? '—'}<i> t/h</i></b><em>estándar {a.estandar ?? '—'}</em></span>
          </div>
          {proyPct != null && <div className="fo-tj-meta" title={`Proyección: ${proyPct} % del estándar de salida`}><i className={`fo-c-${proyPct >= 100 ? 'en_camino' : proyPct >= 90 ? 'atencion' : 'riesgo'}`} style={{ transform: `scaleX(${proyPct / 130})` }} /><u style={{ left: `${100 / 1.3}%` }} /></div>}
          <div className="fo-tj-pie"><ChipSemaforo s={a.semaforo} />{a.accion && <span>{a.accion.t}</span>}</div>
        </button>
      );
    })}</div>
  );
}
