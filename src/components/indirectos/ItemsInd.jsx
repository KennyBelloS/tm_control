import { useState } from 'react';
import { pct, puntos } from '../../lib/indirectos/analisisInd';
import { nf } from './comunInd';

/** Incumplimientos frecuentes («ayudas frecuentes»): qué ítem baja más la conformidad, a quién y si va mejorando o empeorando. */
export default function ItemsInd({ items, mapa, abrirPersona }) {
  const [abierto, setAbierto] = useState(null);
  const conFalla = items.filter(i => i.noCumple > 0);
  const max = Math.max(1, ...conFalla.map(i => i.noCumple));
  const top80 = conFalla.filter(i => i.acumulado - i.parte < 0.8).length;
  if (!items.length) return <div className="fo-bloque fo-vacio"><i className="fa-solid fa-list-check"></i><h3>Sin auditorías con estos filtros</h3><p>Cambia el período o los filtros.</p></div>;
  return <div className="fo-resumen">
    <section className="fo-bloque">
      <div className="fo-cab"><h3><i className="fa-solid fa-ranking-star"></i> Incumplimientos más frecuentes</h3>
        <p>{conFalla.length ? <>{top80} ítem{top80 === 1 ? '' : 's'} explica{top80 === 1 ? '' : 'n'} el 80 % de los incumplimientos: atacar esos primero da el mayor resultado. Toca un ítem para ver quién lo incumple.</> : 'Ningún ítem incumplido en el período.'}</p></div>
      <ol className="ind-pareto">{conFalla.map((i, n) => <li key={i.item} className={i.acumulado - i.parte < 0.8 ? 'ind-p-clave' : ''}>
        <button type="button" onClick={() => setAbierto(a => (a === i.item ? null : i.item))} aria-expanded={abierto === i.item}>
          <span className="ind-p-nom"><b>{n + 1}. {i.item}</b><small>{i.general ? 'General (todas las labores)' : i.labores.join(', ')} · falla en el {pct(i.tasa)} de las veces que se revisa ({nf(i.noCumple)} de {nf(i.evaluado)})</small></span>
          <span className="ind-p-barra"><i style={{ transform: `scaleX(${i.noCumple / max})` }}></i><b>{nf(i.noCumple)}</b></span>
          <span className="ind-p-acum">{pct(i.parte)}<small>acum. {pct(i.acumulado)}</small></span>
          <span className={`ind-p-tend ${i.cambio == null ? '' : i.cambio > 0.02 ? 'ind-baja' : i.cambio < -0.02 ? 'ind-sube' : ''}`}>{i.cambio == null ? '—' : i.cambio > 0.02 ? <><i className="fa-solid fa-arrow-trend-up"></i> empeora {puntos(i.cambio)}</> : i.cambio < -0.02 ? <><i className="fa-solid fa-arrow-trend-down"></i> mejora {puntos(i.cambio)}</> : 'estable'}</span>
        </button>
        {abierto === i.item && <div className="ind-p-det"><small>Quién lo incumple (veces en el período):</small>
          <div className="ind-p-personas">{i.personas.map(p => <button key={p.nombre} type="button" className="fo-chip-p ind-chip-p" onClick={() => abrirPersona(p.nombre)}>{p.nombre} <b>{p.veces}</b></button>)}</div></div>}
      </li>)}</ol>
      <p className="ind-nota">Tendencia: tasa de falla de las últimas 4 semanas del período frente a las 4 anteriores. Los ítems resaltados son los que suman el 80 % de los incumplimientos.</p>
    </section>

    {mapa.filas.length > 0 && <section className="fo-bloque">
      <div className="fo-cab"><h3><i className="fa-solid fa-table-cells"></i> Ítem por semana</h3><p>% de veces que falló cada ítem en cada semana (más oscuro = falla más). Sirve para ver si una charla o un cambio funcionó.</p></div>
      <div className="fo-mapa-caja"><table className="fo-mapa ind-mapa"><thead><tr><th className="fo-m-nombre">Ítem</th>{mapa.semanas.map(s => <th key={s}>S{Number(s.slice(-2))}</th>)}<th>Total</th></tr></thead>
        <tbody>{mapa.filas.map(f => <tr key={f.item}><th className="fo-m-nombre" title={f.item}>{f.item}</th>
          {f.celdas.map((c, j) => <td key={j} className={c ? '' : 'fo-m-no'} style={c && c.nc ? { background: `rgba(169,29,58,${0.12 + c.tasa * 0.78})`, color: c.tasa > 0.45 ? '#fff' : '#5b1020' } : c ? { background: '#eef5ef' } : undefined} title={c ? `${c.nc} de ${c.ev} (${pct(c.tasa)})` : 'Sin auditorías'}>
            {c ? <><b>{c.nc ? pct(c.tasa) : '0'}</b><small>{c.nc}/{c.ev}</small></> : ''}</td>)}
          <td className="fo-m-dev"><b>{f.total}</b></td></tr>)}</tbody></table></div>
    </section>}
  </div>;
}
