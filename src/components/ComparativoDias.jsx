/* Hoy frente a los días anteriores (misma fuente que «Tendencia de tallos»: Histórico). Solo lectura, sin datos inventados.
   Reglas visibles: «atípico» = día que se aleja más de 30 % del promedio de los días mostrados. «Hoy» está en curso: puede subir. */
import { useMemo, useState } from 'react';

export default function ComparativoDias({ categorias = [], valores = [], hoy = 0 }) {
  const [sel, setSel] = useState(null);
  const dias = useMemo(() => categorias.map((c, i) => ({ etiqueta: c, v: Number(valores[i]) || 0 })).filter(d => d.v > 0).slice(-7), [categorias, valores]);
  if (dias.length < 2) return null;
  const nf = n => Math.round(n).toLocaleString('es-CO');
  const prom = dias.reduce((s, d) => s + d.v, 0) / dias.length;
  const todos = [...dias.map(d => ({ ...d, atipico: Math.abs(d.v / prom - 1) > 0.3 })), { etiqueta: 'Hoy', v: Number(hoy) || 0, hoy: true }];
  const max = Math.max(...todos.map(d => d.v)) * 1.1 || 1;
  const ult = dias[dias.length - 1];
  const dAyer = ult.v ? Math.round(((Number(hoy) || 0) / ult.v - 1) * 100) : 0, dProm = prom ? Math.round(((Number(hoy) || 0) / prom - 1) * 100) : 0;
  const signo = n => (n > 0 ? '+' : '') + n + ' %';
  const malos = todos.filter(d => d.atipico);
  const act = sel === null ? todos.length - 1 : sel, d = todos[act];
  return <section className="cd" aria-label="Hoy frente a los días anteriores">
    <header><h2><i className="fa-solid fa-scale-balanced"></i> Hoy frente a los días anteriores</h2><small>Últimos {dias.length} días con histórico · promedio {nf(prom)} tallos</small></header>
    <div className="cd-barras" role="group" aria-label="Tallos por día">
      <div className="cd-prom" style={{ bottom: `${(prom / max) * 100}%` }}><span>Promedio</span></div>
      {todos.map((x, i) => <button type="button" key={x.etiqueta + i} className={`cd-b${x.hoy ? ' hoy' : ''}${x.atipico ? ' atip' : ''}${i === act ? ' sel' : ''}`} data-v={nf(x.v)} style={{ '--h-pos': `${Math.max(3, (x.v / max) * 100)}%` }} onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} aria-label={`${x.etiqueta}: ${nf(x.v)} tallos${x.atipico ? ', atípico' : ''}`}>
        <i style={{ height: `${Math.max(3, (x.v / max) * 100)}%`, animationDelay: `${i * 70}ms` }}></i><em>{x.hoy ? 'Hoy' : (String(x.etiqueta).match(/^\d{1,2}/) || [x.etiqueta])[0]}</em>
      </button>)}
    </div>
    <p className="cd-det" role="status"><b>{d.etiqueta}</b> {nf(d.v)} tallos{!d.hoy && prom ? ` · ${signo(Math.round((d.v / prom - 1) * 100))} frente al promedio` : ''}{d.atipico ? ' · atípico' : ''}{d.hoy ? ' · en curso' : ''}</p>
    <ul className="pa-lectura" aria-label="Lectura del comparativo">
      <li><b>Qué pasa</b> Hoy van {nf(hoy)} tallos ({signo(dProm)} frente al promedio, {signo(dAyer)} frente a {ult.etiqueta}).</li>
      <li><b>Cómo cambió</b> El turno de hoy sigue en curso, así que la cifra puede subir; los demás días están completos.</li>
      <li className={malos.length ? 'aten' : ''}><b>Qué requiere atención</b> {malos.length ? `${malos.map(m => m.etiqueta).join(', ')} se aleja más de 30 % del promedio.` : 'Ningún día se aleja más de 30 % del promedio.'} <small>Regla: atípico = más de 30 % por encima o por debajo del promedio de los días mostrados.</small></li>
    </ul></section>;
}
