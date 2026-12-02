import { useEffect, useMemo, useState } from 'react';

/**
 * «Pulso del turno»: las horas cargadas del Turno Actual como una pista de columnas en perspectiva. Solo usa los datos que ya calcula el Dashboard
 * (tallos, mesas y rendimiento por hora, y la meta por hora de Configuración). Se explora: al pasar o tocar una hora, el panel de la derecha muestra
 * su detalle y cómo cambió frente a la hora anterior. Regla de color visible: verde = rendimiento ≥ meta/hora; dorado = entre 80 % y 100 %; vino = por debajo del 80 %.
 */
const fmt = n => Number(n || 0).toLocaleString('es-CO');
const signo = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
export default function PulsoTurno({ horas = [], metaHora = 0 }) {
  const lista = useMemo(() => [...horas].filter(h => h.hora && h.hora !== 'Sin hora').sort((a, b) => (a.hora < b.hora ? -1 : 1)), [horas]);
  const [vista, setVista] = useState('tallos');           // tallos | rend
  const [sel, setSel] = useState(null);
  const [listo, setListo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setListo(true), 60); return () => clearTimeout(t); }, []);
  if (lista.length < 2) return null;
  const i = sel == null ? lista.length - 1 : Math.min(sel, lista.length - 1);
  const h = lista[i], ant = i > 0 ? lista[i - 1] : null;
  const val = x => (vista === 'tallos' ? x.tallos : x.rend);
  const max = Math.max(1, ...lista.map(val), vista === 'rend' ? Number(metaHora) || 0 : 0);
  const pct = x => (Number(metaHora) > 0 ? Math.round((x.rend / Number(metaHora)) * 100) : null);
  const tono = x => { const p = pct(x); return p == null ? 'ok' : p >= 100 ? 'ok' : p >= 80 ? 'medio' : 'bajo'; };
  const bajas = lista.filter(x => tono(x) === 'bajo');
  const dif = ant ? val(h) - val(ant) : null;
  return (
    <section className="pulso" aria-label="Pulso del turno por hora">
      <header className="pulso-cab">
        <div><span className="pulso-eye">Pulso del turno</span><h2>Cómo va hora por hora</h2></div>
        <div className="pulso-seg" role="tablist" aria-label="Medida">
          <button type="button" role="tab" aria-selected={vista === 'tallos'} className={vista === 'tallos' ? 'activo' : ''} onClick={() => setVista('tallos')}>Tallos</button>
          <button type="button" role="tab" aria-selected={vista === 'rend'} className={vista === 'rend' ? 'activo' : ''} onClick={() => setVista('rend')}>Rendimiento</button>
        </div>
      </header>
      <div className="pulso-cuerpo">
        <div className="pulso-escena">
          <div className="pulso-plano" style={{ '--n': lista.length }}>
            {vista === 'rend' && Number(metaHora) > 0 && <div className="pulso-meta" style={{ bottom: `${(Number(metaHora) / max) * 100}%` }}><span>meta {metaHora}</span></div>}
            {lista.map((x, k) => (
              <button type="button" key={x.hora} className={`pulso-col ${tono(x)}${k === i ? ' sel' : ''}`} onMouseEnter={() => setSel(k)} onFocus={() => setSel(k)} onClick={() => setSel(k)}
                aria-label={`${x.hora}: ${fmt(x.tallos)} tallos, rendimiento ${x.rend}`} aria-pressed={k === i}>
                <i style={{ height: listo ? `${Math.max(4, (val(x) / max) * 100)}%` : '0%', transitionDelay: `${k * 45}ms` }}></i>
                <b>{x.hora}</b>
              </button>
            ))}
          </div>
        </div>
        <aside className="pulso-panel" aria-live="polite">
          <span className="pulso-hora">{h.hora}</span>
          <strong className="pulso-num">{fmt(vista === 'tallos' ? h.tallos : h.rend)}</strong>
          <span className="pulso-uni">{vista === 'tallos' ? 'tallos en esta hora' : 'tallos/hora promedio'}</span>
          {dif != null && <span className={`pulso-var ${dif >= 0 ? 'sube' : 'baja'}`}>{dif >= 0 ? '▲' : '▼'} {signo(dif)} vs {ant.hora}</span>}
          <dl>
            <div><dt>Mesas</dt><dd>{fmt(h.mesas)}</dd></div>
            <div><dt>Rendimiento</dt><dd>{fmt(h.rend)}{pct(h) != null && <small> · {pct(h)} % de la meta</small>}</dd></div>
          </dl>
          {bajas.length > 0
            ? <p className="pulso-aviso bajo">{bajas.length === 1 ? '1 hora' : `${bajas.length} horas`} por debajo del 80 % de la meta por hora: {bajas.map(b => b.hora).join(', ')}.</p>
            : <p className="pulso-aviso">Ninguna hora está por debajo del 80 % de la meta por hora.</p>}
        </aside>
      </div>
      <footer className="pulso-leyenda"><span><i className="ok"></i>≥ meta</span><span><i className="medio"></i>80–99 %</span><span><i className="bajo"></i>&lt; 80 %</span></footer>
    </section>
  );
}
