/* Mapa de rendimiento: t/h por línea y bloque horario del Turno Actual. Solo lee lo que ya está cargado (no escribe nada). */
import { useEffect, useMemo, useState } from 'react';
import { getAsignacionesDia } from '../lib/lineas';

const aMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; };
const etq = t => String(t || '').slice(0, 5);

export default function MapaRendimiento({ filas, metaHora = 470, fecha }) {
  const [lineaDe, setLineaDe] = useState(new Map());
  const dia = fecha || filas[0]?.fecha;
  useEffect(() => {
    let vivo = true;
    if (!dia) return undefined;
    getAsignacionesDia(dia).then(a => { if (vivo) setLineaDe(new Map(a.map(x => [x.colaborador_id, x.linea]))); }).catch(() => {});
    return () => { vivo = false; };
  }, [dia]);
  const mapa = useMemo(() => {
    const bloques = new Map(), lineas = new Set(), celdas = new Map();
    for (const r of filas) {
      const ini = etq(r.hora_inicio), fin = etq(r.hora_fin), ia = aMin(r.hora_inicio), fa = aMin(r.hora_fin);
      if (ia == null || fa == null || fa <= ia) continue;
      const clave = `${ini}|${fin}`, linea = (lineaDe.get(r.colaborador_id) && lineaDe.get(r.colaborador_id) !== '—') ? lineaDe.get(r.colaborador_id) : 'Sin línea';
      bloques.set(clave, { ini, fin, orden: ia }); lineas.add(linea);
      const k = `${linea}|${clave}`, c = celdas.get(k) || { t: 0, h: 0, n: 0 };
      c.t += r.total_tallos || 0; c.h += (fa - ia) / 60; c.n += 1; celdas.set(k, c);
    }
    const cols = [...bloques.entries()].sort((a, b) => a[1].orden - b[1].orden);
    const filasL = [...lineas].sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true }));
    let mejor = null;
    const val = (l, c) => { const x = celdas.get(`${l}|${c}`); return x && x.h ? Math.round(x.t / x.h) : null; };
    for (const l of filasL) for (const [c, b] of cols) { const v = val(l, c); if (v != null && (!mejor || v > mejor.v)) mejor = { v, l, b }; }
    return { cols, filasL, val, mejor };
  }, [filas, lineaDe]);
  if (!mapa.cols.length) return null;
  const nivel = v => v == null ? 'na' : v >= metaHora * 1.2 ? 'top' : v >= metaHora ? 'ok' : v >= metaHora * 0.9 ? 'cerca' : 'bajo';
  return <section className="mr" aria-label="Mapa de rendimiento por línea y bloque horario">
    <div className="mr-cab"><h2><i className="fa-solid fa-table-cells"></i> Mapa de rendimiento <small>t/h por línea y bloque</small></h2>
      <ul className="mr-leyenda"><li className="top">{Math.round(metaHora * 1.2)}+</li><li className="ok">{metaHora}–{Math.round(metaHora * 1.2) - 1}</li><li className="cerca">{Math.round(metaHora * .9)}–{metaHora - 1}</li><li className="bajo">&lt; {Math.round(metaHora * .9)}</li></ul></div>
    <div className="mr-cuerpo">
      <div className="mr-rejilla" style={{ gridTemplateColumns: `minmax(90px,auto) repeat(${mapa.cols.length}, minmax(64px,1fr))` }}>
        <span></span>{mapa.cols.map(([c, b]) => <b key={c} className="mr-h">{b.ini}–{b.fin}</b>)}
        {mapa.filasL.map(l => [<b key={l} className="mr-l">{l}</b>, ...mapa.cols.map(([c]) => { const v = mapa.val(l, c); return <span key={l + c} className={`mr-c ${nivel(v)} ${mapa.mejor && mapa.mejor.l === l && mapa.mejor.b === mapa.cols.find(x => x[0] === c)[1] ? 'mejor' : ''}`} title={v == null ? 'Sin datos' : `${l} · ${v} t/h`}>{v == null ? '—' : v}</span>; })])}
      </div>
      {mapa.mejor && <aside className="mr-mejor"><small>Mejor celda del turno</small><strong>{mapa.mejor.v}</strong><span>t/h · {mapa.mejor.l} · {mapa.mejor.b.ini}–{mapa.mejor.b.fin}</span></aside>}
    </div>
  </section>;
}
