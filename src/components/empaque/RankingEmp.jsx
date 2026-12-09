import { useEffect, useState } from 'react';
import { useAncho } from '../formacion/CohorteForm';
import { TIPOS, META_DE, fmt } from '../../lib/empaque/datos';

const ICONO = { empaque: 'fa-box', encapuche: 'fa-boxes-stacked', upc: 'fa-barcode' };

/** Ranking del día por tipo: barras de rendimiento por hora de cada persona con la línea de la meta. En el celular se puede acercar con dos dedos. */
export default function RankingEmp({ filas, metas }) {
  const tipos = TIPOS.filter(([t]) => filas.some(f => f.cant[t] > 0));
  const [tipo, setTipo] = useState(tipos[0]?.[0] || 'empaque');
  const [ref, W] = useAncho(720);
  useEffect(() => { if (tipos.length && !tipos.some(t => t[0] === tipo)) setTipo(tipos[0][0]); }, [tipos.map(t => t[0]).join()]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!tipos.length) return null;
  const [, nombre, unidad] = TIPOS.find(t => t[0] === tipo);
  const meta = Number(metas[META_DE[tipo]]) || 0;
  const lista = filas.filter(f => f.cant[tipo] > 0 && f.rend[tipo] > 0).sort((a, b) => b.rend[tipo] - a.rend[tipo]);
  const fila = 34, M = { l: Math.max(140, Math.min(170, W * 0.4)), r: 78, t: 22, b: 8 };
  const H = M.t + M.b + lista.length * fila;
  const max = Math.max(meta * 1.3, ...lista.map(f => f.rend[tipo])) || 1;
  const X = v => M.l + v / max * (W - M.l - M.r);
  const dec = tipo === 'empaque' ? 1 : 0;
  const prom = lista.length ? lista.reduce((a, f) => a + f.cant[tipo], 0) / lista.reduce((a, f) => a + (f.horasTipo?.[tipo] ?? f.horas), 0) : 0;
  return (
    <div className="card emp-ranking">
      <div className="emp-rk-cab"><h3><i className="fa-solid fa-ranking-star"></i> Ranking del día · {nombre}</h3>
        {tipos.length > 1 && <div className="emp-filtro emp-filtro-mini">{tipos.map(([k, n]) => <button key={k} className={tipo === k ? 'on' : ''} onClick={() => setTipo(k)}><i className={`fa-solid ${ICONO[k]}`}></i> {n}</button>)}</div>}</div>
      <p className="emp-sub">{unidad} por hora de cada persona. La línea dorada es la meta ({fmt(meta, 0)}/h); la punteada, el promedio del equipo ({fmt(prom, dec)}/h).</p>
      <div className="emp-rk-graf" ref={ref}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Ranking de ${nombre}`}>
          {lista.map((f, i) => { const y = M.t + i * fila, p = f.pct[tipo], cls = p == null ? '' : p >= 1 ? 'ok' : p >= 0.8 ? 'medio' : 'bajo'; return <g key={f.id}>
            <text x={M.l - 8} y={y + fila / 2 + 4} textAnchor="end" className="emp-rk-nom">{i + 1}. {(() => { const n = f.nombre.split(/\s+/).slice(0, 2).join(' '); return n.length > 17 ? `${n.slice(0, 16)}…` : n; })()}</text>
            <rect x={M.l} y={y + 6} width={Math.max(2, X(f.rend[tipo]) - M.l)} height={fila - 12} rx="5" className={`emp-rk-barra ${cls}`}><title>{`${f.nombre}: ${fmt(f.rend[tipo], dec)}/h · ${fmt(f.cant[tipo], dec)} ${unidad}${p != null ? ` · ${fmt(p * 100, 0)} % de la meta` : ''}`}</title></rect>
            <text x={X(f.rend[tipo]) + 6} y={y + fila / 2 + 4} className="emp-rk-val">{fmt(f.rend[tipo], dec)}{p != null ? ` · ${fmt(p * 100, 0)}%` : ''}</text>
          </g>; })}
          {meta > 0 && <><line x1={X(meta)} x2={X(meta)} y1={M.t - 6} y2={H - M.b} className="emp-rk-meta" /><text x={X(meta)} y={M.t - 9} textAnchor="middle" className="emp-rk-mt">meta {fmt(meta, 0)}</text></>}
          {prom > 0 && <line x1={X(prom)} x2={X(prom)} y1={M.t} y2={H - M.b} className="emp-rk-prom" />}
        </svg>
      </div>
    </div>
  );
}
