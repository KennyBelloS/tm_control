/* Tablero integrado del colaborador (TIC) en versión pública y compacta: lo comparten la credencial personal y el puesto de consulta por nombre. */
const nf = n => Math.round(Number(n) || 0).toLocaleString('es-CO');
const fd = f => String(f || '').split('-').reverse().join('/');
const NOM_PERIODO = { semana: 'Semana', mes: 'Mes', '30': 'Últimos 30 días', '90': 'Últimos 90 días' };
const NOM_PARTE = { productividad: 'Productividad', calidad: 'Calidad', presentismo: 'Presentismo' };
function Chispas({ dias, meta }) {
  const v = (dias || []).filter(x => x[1] != null); if (v.length < 2) return null;
  const max = Math.max(meta || 0, ...v.map(x => x[1])) * 1.08 || 1, W = 300, H = 56, paso = W / Math.max(1, dias.length - 1);
  const pts = dias.map((x, i) => (x[1] == null ? null : [i * paso, H - x[1] / max * H]));
  let ruta = '', previo = false; pts.forEach(p => { if (!p) { previo = false; return; } ruta += `${previo ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; previo = true; });
  return <svg className="cr-chispas" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Rendimiento día por día"><line x1="0" x2={W} y1={H - (meta || 0) / max * H} y2={H - (meta || 0) / max * H} className="meta" /><path d={ruta} />{pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="2.2" />)}</svg>;
}
const ROL_EMP = { bonchador: 'Bonchador', clasificador: 'Clasificador', lider: 'Líder', patinador: 'Patinador', patinador_vof: 'Patinador VoF', nacional: 'Nacional', lider_empaque: 'Líder empaque', lider_encapuche: 'Líder encapuche', torre_control: 'Torre de control', lider_verdes: 'Líder de verdes', formador_empaque: 'Formador empaque', formador_normal: 'Formador normal', empacador: 'Empacador', encapuchador: 'Encapuchador' };
const nd = n => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 1 });
/** Empaque: rendimiento por hora contra la meta y calidad por labor (solo si la persona tiene datos de empaque en el período). */
function BloqueEmpaque({ e }) {
  return (
    <div className="cr-bloque"><h3>Empaque{e.rol ? ` · ${ROL_EMP[e.rol] || e.rol}` : ''}</h3>
      {e.tipos?.length > 0 && <>{e.tipos.map(x => <div key={x.t} className="cr-rend-n"><b>{nd(x.rend)}/h</b><span>{x.n}: {nf(x.cant)} {x.u} en {nd(x.horas)} h · meta {nd(x.meta)}/h{x.pct == null ? '' : ` · ${nd(x.pct)} %`}</span></div>)}
        <small className="cr-vacio">{e.dias} {e.dias === 1 ? 'día' : 'días'} con registro{e.muertos ? ` · ${e.muertos} min de tiempos muertos` : ''}</small></>}
      {e.calidad?.length > 0 && <dl className="cr-mini">{e.calidad.map(([l, v, n]) => <div key={l}><dt>Calidad · {l}</dt><dd>{nd(v)} %<small> ({n})</small></dd></div>)}</dl>}
    </div>
  );
}
export default function TicPublico({ d }) {
  const r = d.rendimiento || {}, q = d.calidad, p = d.presentismo, e = d.equipo || {};
  return (
    <section className="cr-tic" aria-label="Tablero integrado del colaborador">
      <h2>TIC · {NOM_PERIODO[d.periodo?.tipo] || 'Período'} <small>{fd(d.periodo?.desde)} – {fd(d.periodo?.hasta)}</small></h2>
      {d.indice && <div className={`cr-indice ${d.indice.tono}`}><b>{d.indice.score}</b><span><strong>{d.indice.nivel}</strong>Índice integral (0–100)</span>
        <ul>{(d.indice.partes || []).map(x => <li key={x.k}><i style={{ width: `${x.v}%` }} /><em>{NOM_PARTE[x.k] || x.k} · {x.v}</em></li>)}</ul></div>}
      <div className="cr-bloque"><h3>Rendimiento</h3>
        {r.dias > 0 ? <><dl className="cr-mini"><div><dt>Promedio</dt><dd>{nf(r.promedio)} t/h</dd></div><div><dt>% de la meta</dt><dd>{r.pct == null ? '—' : `${r.pct}%`}</dd></div><div><dt>Meta</dt><dd>{nf(d.meta_hora)}</dd></div>
          <div><dt>Días</dt><dd>{r.dias}</dd></div><div><dt>Tallos</dt><dd>{nf(r.tallos)}</dd></div><div><dt>Horas</dt><dd>{nf(r.horas)}</dd></div>
          <div><dt>Cumplió meta</dt><dd>{r.cumplieron}/{r.dias}</dd></div><div><dt>Mejor día</dt><dd>{r.mejor ? `${nf(r.mejor.rend)} · ${fd(r.mejor.fecha).slice(0, 5)}` : '—'}</dd></div><div><dt>Racha</dt><dd>{r.racha} d</dd></div></dl>
          <Chispas dias={d.dias} meta={d.meta_hora} /></> : <p className="cr-vacio">Sin días trabajados en este período.</p>}
      </div>
      <div className="cr-bloque"><h3>Devoluciones</h3>
        {q ? <><dl className="cr-mini"><div><dt>Total</dt><dd>{nf(q.devol)}</dd></div><div><dt>Por día</dt><dd>{q.por_dia ?? '—'}</dd></div><div><dt>Prom. general</dt><dd>{q.ref_general ?? '—'}</dd></div></dl>
          {q.razones?.length > 0 ? <ul className="cr-causas">{q.razones.map(([n, v]) => <li key={n}><span>{n}</span><b>{v}</b></li>)}</ul> : <p className="cr-vacio">Sin devoluciones en el período.</p>}</> : <p className="cr-vacio">Sin datos de devoluciones.</p>}
      </div>
      {p && <div className="cr-bloque"><h3>Presentismo</h3><div className="cr-rend-n"><b>{p.pct}%</b><span>vino {p.asistidos} de {p.laborados} días laborados</span></div><div className="cr-barra"><i style={{ width: `${Math.min(100, p.pct)}%` }} /></div></div>}
      {d.empaque && <BloqueEmpaque e={d.empaque} />}
      <div className="cr-bloque"><h3>Equipo</h3><dl className="cr-mini">{e.formadora && <div><dt>Formadora</dt><dd>{e.formadora}</dd></div>}{e.linea && <div><dt>Línea</dt><dd>{e.linea}</dd></div>}{e.puesto && <div><dt>Puesto</dt><dd>{e.puesto} de {e.total}</dd></div>}
        {e.rend_equipo != null && <div><dt>Prom. equipo</dt><dd>{nf(e.rend_equipo)}</dd></div>}{e.rend_general != null && <div><dt>Prom. finca</dt><dd>{nf(e.rend_general)}</dd></div>}</dl></div>
      {d.lecturas?.length > 0 && <div className="cr-bloque"><h3>Lectura automática</h3><ul className="cr-lect">{d.lecturas.map((l, i) => <li key={i} className={l.tono}>{l.texto}</li>)}</ul></div>}
    </section>
  );
}

