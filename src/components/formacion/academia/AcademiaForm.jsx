import { useEffect, useMemo, useRef, useState } from 'react';
import {
  laminaSrc, armarEvaluacion, APRUEBA, leerProgreso, marcar,
} from '../../../lib/academia';
import { guardarDia } from '../../../lib/formacion';
import { puedeBitacora } from '../BitacoraForm';
import { Confeti } from './JuegosAcademia';
import '../../../styles/academia.css';
import { useAtrasCierra } from '../../../lib/atrasCierra';


/**
 * v1.60.0 · Piezas compartidas del aprendizaje: reproductor de dojos (Material), visor de láminas, quiz y evaluación final
 * (se usan en el Cuaderno de aprendizaje, CuadernoForm.jsx). Antes (v1.59) aquí vivía la pestaña «Aprende».
 * Recorrido por los 5 capítulos del Manual de Poscosecha: objetivos, lo esencial, dojos en audio con el texto que se resalta
 * mientras suena, láminas para ver en grande, juegos de práctica y un quiz por capítulo. La evaluación final se puede guardar
 * en la bitácora de hoy de una persona en formación (solo quien puede llenar la bitácora). El avance de juegos y quizzes
 * se recuerda en este dispositivo.
 */
function useProgreso() {
  const [p, setP] = useState(leerProgreso);
  useEffect(() => { const f = () => setP(leerProgreso()); window.addEventListener('tm-academia', f); return () => window.removeEventListener('tm-academia', f); }, []);
  return p;
}
function Anillo({ pct, color, tam = 54, children }) {
  const r = tam / 2 - 5, c = 2 * Math.PI * r;
  return <span className="ac-anillo" style={{ width: tam, height: tam }}>
    <svg viewBox={`0 0 ${tam} ${tam}`} aria-hidden="true"><circle cx={tam / 2} cy={tam / 2} r={r} className="ac-anillo-fondo" />
      <circle cx={tam / 2} cy={tam / 2} r={r} stroke={color} strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="ac-anillo-v" /></svg>
    <span>{children ?? `${pct}%`}</span></span>;
}

/* ---------------- Visor de láminas ---------------- */
export function VisorLaminas({ laminas, i, setI }) {
  useAtrasCierra(i != null, () => setI(null));   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const [zoom, setZoom] = useState(false);
  useEffect(() => { const k = e => { if (e.key === 'Escape') setI(null); if (e.key === 'ArrowRight' && i < laminas.length - 1) setI(i + 1); if (e.key === 'ArrowLeft' && i > 0) setI(i - 1); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [i, laminas.length, setI]);
  const [pg, t] = laminas[i];
  return <div className="fo-panel-fondo ac-visor" onClick={() => setI(null)} role="dialog" aria-label={t}>
    <figure onClick={e => e.stopPropagation()}>
      <div className={`ac-visor-img ${zoom ? 'zoom' : ''}`} onClick={() => setZoom(z => !z)}><img src={laminaSrc(pg)} alt={t} /></div>
      <figcaption><button className="btn-secondary" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Anterior"><i className="fa-solid fa-chevron-left"></i></button>
        <span>{t} · pág. {pg} <small>({zoom ? 'toca para alejar' : 'toca la lámina para acercar'})</small></span>
        <button className="btn-secondary" disabled={i === laminas.length - 1} onClick={() => setI(i + 1)} aria-label="Siguiente"><i className="fa-solid fa-chevron-right"></i></button>
        <button className="btn-secondary" onClick={() => setI(null)}>Cerrar</button></figcaption>
    </figure></div>;
}

/* ---------------- Quiz (por capítulo y evaluación final) ---------------- */
function Quiz({ preguntas, laminas = [], onFin, onSalir, aprueba = 75, alTerminar }) {
  const [i, setI] = useState(0), [ok, setOk] = useState(0), [resp, setResp] = useState(null), [respuestas, setRespuestas] = useState([]), [lam, setLam] = useState(null);
  const total = preguntas.length, fin = i >= total, pct = Math.round(ok / total * 100);
  useEffect(() => { if (fin) { onFin?.(pct); alTerminar?.(pct, respuestas); } }, [fin]); // eslint-disable-line react-hooks/exhaustive-deps
  if (fin) return <div className={`ac-final ${pct >= aprueba ? 'bien' : ''}`}>{pct >= aprueba && <Confeti />}
    <div className="ac-final-num">{pct}<small>%</small></div><h4>{ok} de {total} correctas · {pct >= aprueba ? 'Aprobado' : 'Por repasar'}</h4>
    {respuestas.some(r => !r.bien) && <ul className="ac-repaso">{respuestas.filter(r => !r.bien).map((r, k) => <li key={k}><b>{r.q}</b><span>{r.por}</span>{r.pag && <small>Manual, pág. {r.pag}</small>}</li>)}</ul>}
    {onSalir && <div className="ac-final-acc"><button className="btn-secondary" onClick={onSalir}>Cerrar</button></div>}</div>;
  const q = preguntas[i];
  const lamina = laminas.findIndex(l => l[0] === q.pag);
  const responder = k => { if (resp) return; const bien = k === q.r; setResp({ k, bien }); setOk(x => x + (bien ? 1 : 0)); setRespuestas(r => [...r, { q: q.q, bien, por: q.por, pag: q.pag }]); };
  return <div className="ac-quiz">
    <div className="ac-marcador"><span>Pregunta <b>{i + 1}</b> / {total}</span><div className="ac-barra" aria-hidden="true"><i style={{ transform: `scaleX(${i / total})` }} /></div><span><i className="fa-solid fa-check"></i> {ok}</span></div>
    <h4 className="ac-pregunta">{q.q}</h4>
    <div className="ac-opciones ac-op-col">{q.o.map((o, k) => <button key={k} className={`ac-op ${resp ? (k === q.r ? 'correcta' : k === resp.k ? 'mal' : 'apagada') : ''}`} onClick={() => responder(k)}><span className="ac-letra">{'ABCD'[k]}</span>{o}</button>)}</div>
    {resp && <div className={`ac-explica ${resp.bien ? 'bien' : 'mal'}`}><b>{resp.bien ? '¡Correcto!' : `Era: ${q.o[q.r]}`}</b><p>{q.por}</p>
      <div className="ac-final-acc">{lamina >= 0 && <button className="btn-secondary" onClick={() => setLam(lamina)}><i className="fa-solid fa-image"></i> Ver la lámina</button>}
        <button className="btn-primary" onClick={() => { setResp(null); setI(x => x + 1); }}>{i + 1 < total ? 'Siguiente' : 'Ver resultado'} <i className="fa-solid fa-arrow-right"></i></button></div></div>}
    {lam != null && <VisorLaminas laminas={laminas} i={lam} setI={setLam} />}
  </div>;
}

const fechaLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------------- Evaluación final (se puede guardar en la bitácora) ---------------- */
export function Evaluacion({ lista, ctx, ir }) {
  const enCurso = useMemo(() => lista.filter(a => a.f.estado === 'formacion').sort((x, y) => x.persona.nombre.localeCompare(y.persona.nombre)), [lista]);
  const puede = puedeBitacora(ctx?.sesion) && !ctx?.sinBitacora;
  const [persona, setPersona] = useState(''), [preguntas, setPreguntas] = useState(null), [res, setRes] = useState(null), [estado, setEstado] = useState('');
  const a = enCurso.find(x => String(x.f.id) === persona);
  const hoy = a?.dias.find(d => d.fecha === fechaLocal()) || null;
  const empezar = () => { setRes(null); setEstado(''); setPreguntas(armarEvaluacion()); };
  const guardar = async () => {
    if (!a || !hoy || !res) return; setEstado('guardando');
    const b = hoy.bitacora || {};
    const linea = `Evaluación teórica (Academia): ${res.ok}/${res.total} = ${res.pct} %${res.pct >= APRUEBA ? ' · aprobada' : ' · por repasar'}`;
    try {
      await guardarDia({ ...b, formacion_id: a.f.id, fecha: hoy.fecha, asistio: true, labor: b.labor || null, flor: b.flor || null,
        temas: [...new Set([...(Array.isArray(b.temas) ? b.temas : []), 'evaluacion'])], nota: [b.nota, linea].filter(Boolean).join(' · ').slice(0, 500) });
      setEstado('ok'); ctx?.recargar?.();
    } catch (e) { setEstado(e.message || 'No se pudo guardar.'); }
  };
  return <div className="ac-eval">
    {ir && <nav className="ac-migas"><button className="btn-secondary" onClick={() => ir({ tipo: 'inicio' })}><i className="fa-solid fa-chevron-left"></i> Academia</button></nav>}
    <header className="ac-cap-cab" style={{ '--c': '#166534' }}><Anillo pct={leerProgreso().eval?.final || 0} color="#fff" tam={70}><i className="fa-solid fa-graduation-cap"></i></Anillo>
      <div><span className="ac-kicker">Repaso final</span><h2>Evaluación de poscosecha</h2><p>14 preguntas al azar de los 5 capítulos. Aprueba con {APRUEBA} % o más.</p></div></header>
    {!preguntas ? <div className="ac-caja ac-eval-inicio">
      <label htmlFor="ac-eval-p">¿Quién presenta la evaluación?</label>
      <select id="ac-eval-p" value={persona} onChange={e => setPersona(e.target.value)}>
        <option value="">Solo practicar (no se guarda)</option>
        {enCurso.map(x => <option key={x.f.id} value={x.f.id}>{x.persona.nombre} · día {x.diaActual} de {x.n}</option>)}
      </select>
      {persona && !puede && <p className="ac-nota">{ctx?.sinBitacora ? 'Para guardar el resultado falta correr el SQL de la bitácora en la base de BONIFICACIONES.' : 'Tu usuario no puede llenar la bitácora: el resultado no se guardará.'}</p>}
      {persona && puede && !hoy && <p className="ac-nota">Hoy no es un día de su formación: se puede presentar, pero el resultado no se guarda.</p>}
      {persona && puede && hoy && <p className="ac-nota">Al terminar podrás guardar el resultado en su bitácora de hoy (día {hoy.n}), en la nota y con el tema «Evaluación».</p>}
      <button className="btn-primary" onClick={empezar}><i className="fa-solid fa-play"></i> Empezar</button></div>
      : <>
        <Quiz key={preguntas[0].q + preguntas.length} preguntas={preguntas} aprueba={APRUEBA} onFin={pct => marcar('eval', 'final', pct)}
          alTerminar={(pct, r) => setRes({ pct, ok: r.filter(x => x.bien).length, total: r.length })} />
        {res && <div className="ac-eval-pie">
          {a && puede && hoy && estado !== 'ok' && <button className="btn-primary" disabled={estado === 'guardando'} onClick={guardar}><i className="fa-solid fa-floppy-disk"></i> Guardar en la bitácora de {a.persona.nombre.split(' ')[0]} (hoy)</button>}
          {estado === 'ok' && <p className="alert success"><i className="fa-solid fa-circle-check"></i> Guardado en la bitácora de hoy de {a.persona.nombre}.</p>}
          {estado && !['ok', 'guardando'].includes(estado) && <p className="alert warning">{estado}</p>}
          <button className="btn-secondary" onClick={empezar}><i className="fa-solid fa-rotate-right"></i> Otra evaluación</button>
        </div>}
      </>}
  </div>;
}
