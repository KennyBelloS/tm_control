import { TIPOS, META_DE, ROL_PERSONA_LABEL, fmt } from '../../lib/empaque/datos';

const iniciales = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
/** Presentación: rendimiento de empaque de hoy. Tres columnas (empaque, encapuche, UPC): quién lidera, con barras contra la meta por hora. */
export default function SlideEmpaque({ datos }) {
  const { filas, metas, fecha } = datos;
  return (
    <div className="pres-slide-lista pres-emp">
      <h2 className="slide-titulo"><i className="fa-solid fa-box-open"></i> Empaque</h2>
      <p className="pres-slide-sub">Hoy · {fecha.split('-').reverse().join('/')} · rendimiento por hora contra la meta</p>
      <div className="pres-emp-cols">
        {TIPOS.map(([t, n, u, ico]) => {
          const meta = metas[META_DE[t]], lista = filas.filter(f => f.cant[t] > 0).sort((a, b) => b.rend[t] - a.rend[t]).slice(0, 7);
          const total = filas.reduce((a, f) => a + f.cant[t], 0), escala = Math.max(meta * 1.3, ...lista.map(f => f.rend[t]), 1);
          return (
            <section key={t} className="pres-emp-col">
              <header><i className={`fa-solid ${ico}`}></i><div><strong>{n}</strong><small>meta {fmt(meta, 0)}/h · {fmt(total, 0)} {u} hoy</small></div></header>
              {!lista.length ? <p className="pres-emp-vacio">Sin registros todavía</p> : <ol>
                {lista.map((f, i) => {
                  const cumple = f.rend[t] >= meta;
                  return (
                    <li key={f.id}>
                      <span className="pres-emp-pos">{i + 1}</span><span className="pres-emp-av">{iniciales(f.nombre)}</span>
                      <div className="pres-emp-dato"><b>{f.nombre}</b><small>{ROL_PERSONA_LABEL[f.rol] || ''}</small>
                        <div className="pres-emp-barra"><i className={cumple ? 'ok' : ''} style={{ width: `${Math.min(100, f.rend[t] / escala * 100)}%` }} /><em style={{ left: `${meta / escala * 100}%` }} /></div></div>
                      <div className="pres-emp-num"><b>{fmt(f.rend[t], t === 'empaque' ? 1 : 0)}</b><small>/h · {fmt(f.pct[t] * 100, 0)} %</small></div>
                    </li>
                  );
                })}
              </ol>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
