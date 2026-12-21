import { useMemo, useState } from 'react';
import { DibujoRosa, DibujoTallo } from './Ilustraciones';
export { DibujoRosa, DibujoTallo };
import {
  JUEGOS, GRADOS, COLOR_GRADO, clasificar, rosaAlAzar, TORCEDURAS, GRUPOS_COLOR, RAMOS, FLOR_RAMO, armarCodigo, codigoAlAzar, leerCodigo,
  PLAGAS, ENFERMEDADES, DECISIONES, CASOS_SANIDAD, ETIQUETA_BONCHEO, ETIQUETA_CONTROL, USO_SERIAL, LETRA_GRADO, ESTACIONES, GLOSARIO, marcar,
} from '../../../lib/academia';

/** v1.59.0 · Juegos de práctica de la Academia. Cada juego llama onFin(pct) al terminar; el % se guarda como progreso de este dispositivo. */
const mezclar = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const NOMBRE_PARAM = { cabeza: 'el tamaño de cabeza', longitud: 'la longitud', calibre: 'el calibre' };
const txtGrado = g => (g ? `grado ${g}` : 'flor nacional');

function Marcador({ ronda, total, aciertos, racha }) {
  return <div className="ac-marcador">
    <span>Ronda <b>{Math.min(ronda + 1, total)}</b> / {total}</span>
    <div className="ac-barra" aria-hidden="true"><i style={{ transform: `scaleX(${ronda / total})` }} /></div>
    <span><i className="fa-solid fa-check"></i> {aciertos}</span>
    {racha >= 2 && <span className="ac-racha"><i className="fa-solid fa-fire"></i> {racha} seguidas</span>}
  </div>;
}
function Final({ pct, onOtra, onSalir, texto }) {
  const bien = pct >= 80;
  return <div className={`ac-final ${bien ? 'bien' : ''}`}>
    {bien && <Confeti />}
    <div className="ac-final-num">{pct}<small>%</small></div>
    <h4>{bien ? '¡Muy bien!' : pct >= 60 ? 'Vas por buen camino' : 'Vale la pena repasar'}</h4>
    {texto && <p>{texto}</p>}
    <div className="ac-final-acc"><button className="btn-primary" onClick={onOtra}><i className="fa-solid fa-rotate-right"></i> Jugar otra vez</button>
      {onSalir && <button className="btn-secondary" onClick={onSalir}>Volver</button>}</div>
  </div>;
}
export function Confeti() {
  const piezas = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ i, x: Math.random() * 100, d: Math.random() * 0.6, r: Math.random() * 360, c: ['#2F9E4F', '#C9932B', '#22883F', '#E3C42B', '#166534'][i % 5] })), []);
  return <div className="ac-confeti" aria-hidden="true">{piezas.map(p => <i key={p.i} style={{ left: `${p.x}%`, animationDelay: `${p.d}s`, background: p.c, '--r': `${p.r}deg` }} />)}</div>;
}

/** Ronda genérica: preguntas con opciones, feedback inmediato y explicación. */
function useRondas(armar, total) {
  const [semilla, setSemilla] = useState(0);
  const rondas = useMemo(() => armar(), [semilla]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0), [ok, setOk] = useState(0), [racha, setRacha] = useState(0), [resp, setResp] = useState(null);
  const responder = (valor, correcta) => { if (resp) return; const bien = valor === correcta; setResp({ valor, bien }); setOk(x => x + (bien ? 1 : 0)); setRacha(x => (bien ? x + 1 : 0)); };
  const siguiente = () => { setResp(null); setI(x => x + 1); };
  const reiniciar = () => { setSemilla(x => x + 1); setI(0); setOk(0); setRacha(0); setResp(null); };
  return { rondas, i, ok, racha, resp, responder, siguiente, reiniciar, fin: i >= total, pct: Math.round(ok / total * 100) };
}

/* ============ 1 · Clasifica la rosa ============ */
function JuegoGrado({ onFin, onSalir }) {
  const TOTAL = 8; const [medidas, setMedidas] = useState(true);
  const j = useRondas(() => Array.from({ length: TOTAL }, () => rosaAlAzar()), TOTAL);
  if (j.fin) return <Final pct={j.pct} onOtra={() => { onFin(j.pct); j.reiniciar(); }} onSalir={onSalir ? () => { onFin(j.pct); onSalir(); } : null} texto="Recuerda: se miden los tres parámetros y el más bajo dice el grado." />;
  const r = j.rondas[j.i], c = clasificar(r);
  return <div className="ac-juego">
    <Marcador ronda={j.i} total={TOTAL} aciertos={j.ok} racha={j.racha} />
    <p className="ac-consigna">¿En qué grado se clasifica esta rosa? <label className="ac-check"><input type="checkbox" checked={medidas} onChange={e => setMedidas(e.target.checked)} /> mostrar medidas</label></p>
    <DibujoRosa r={r} />
    {(medidas || j.resp) && <div className="ac-medidas"><span>Cabeza <b>{r.cabeza.toFixed(1)} cm</b></span><span>Longitud <b>{r.longitud} cm</b></span><span>Calibre <b>{r.calibre}</b></span></div>}
    <div className="ac-opciones ac-op-grados">{[0, ...GRADOS].map(g => <button key={g} style={g ? { '--g': COLOR_GRADO[g] } : undefined}
      className={`ac-op ${j.resp ? (g === c.final ? 'correcta' : g === j.resp.valor ? 'mal' : 'apagada') : ''}`} onClick={() => j.responder(g, c.final)}>{g ? g : 'Nacional'}</button>)}</div>
    {j.resp && <div className={`ac-explica ${j.resp.bien ? 'bien' : 'mal'}`}>
      <b>{j.resp.bien ? '¡Correcto!' : `Es ${txtGrado(c.final)}.`}</b>
      <ul className="ac-param">{['cabeza', 'longitud', 'calibre'].map(k => <li key={k} className={c.manda.includes(k) ? 'manda' : ''}><span>{k === 'cabeza' ? `Cabeza ${r.cabeza.toFixed(1)} cm` : k === 'longitud' ? `Longitud ${r.longitud} cm` : `Calibre ${r.calibre}`}</span><b>{c[k] || 'Nal.'}</b></li>)}</ul>
      <p>El parámetro menor manda: {c.manda.map(k => NOMBRE_PARAM[k]).join(' y ')} → <b>{txtGrado(c.final)}</b>.</p>
      <button className="btn-primary" onClick={j.siguiente}>Siguiente <i className="fa-solid fa-arrow-right"></i></button></div>}
  </div>;
}

/* ============ 2 · ¿Pasa o no pasa? ============ */
function JuegoTorcedura({ onFin, onSalir }) {
  const TOTAL = 8;
  const j = useRondas(() => mezclar([...TORCEDURAS, ...mezclar(TORCEDURAS).slice(0, TOTAL - TORCEDURAS.length)]).map(t => ({ ...t, espejo: Math.random() < 0.5 })), TOTAL);
  if (j.fin) return <Final pct={j.pct} onOtra={() => { onFin(j.pct); j.reiniciar(); }} onSalir={onSalir ? () => { onFin(j.pct); onSalir(); } : null} texto="«Si se sale, no pasa». Tercio superior y doble torcedura nunca pasan." />;
  const t = j.rondas[j.i];
  return <div className="ac-juego">
    <Marcador ronda={j.i} total={TOTAL} aciertos={j.ok} racha={j.racha} />
    <p className="ac-consigna">¿Este tallo pasa o no pasa?</p>
    <div className="ac-tallo-caja"><DibujoTallo k={t.k} espejo={t.espejo} />
      <div className="ac-opciones ac-op-col">{[[true, 'Pasa', 'fa-circle-check'], [false, 'No pasa', 'fa-ban']].map(([v, l, ic]) => <button key={l}
        className={`ac-op ${j.resp ? (v === t.pasa ? 'correcta' : v === j.resp.valor ? 'mal' : 'apagada') : ''}`} onClick={() => j.responder(v, t.pasa)}><i className={`fa-solid ${ic}`}></i> {l}</button>)}
        {j.resp && <div className={`ac-explica ${j.resp.bien ? 'bien' : 'mal'}`}><b>{t.t}</b><p>{t.por}</p><button className="btn-primary" onClick={j.siguiente}>Siguiente <i className="fa-solid fa-arrow-right"></i></button></div>}
      </div></div>
  </div>;
}

/* ============ 3 · Grupo color ============ */
function JuegoColor({ onFin, onSalir }) {
  const TOTAL = 8;
  const j = useRondas(() => mezclar(GRUPOS_COLOR).map(g => ({ g, op: mezclar([g, ...mezclar(GRUPOS_COLOR.filter(x => x.k !== g.k)).slice(0, 3)]) })), TOTAL);
  if (j.fin) return <Final pct={j.pct} onOtra={() => { onFin(j.pct); j.reiniciar(); }} onSalir={onSalir ? () => { onFin(j.pct); onSalir(); } : null} texto="Las siglas vienen del inglés porque el mercado es norteamericano." />;
  const { g, op } = j.rondas[j.i];
  return <div className="ac-juego">
    <Marcador ronda={j.i} total={TOTAL} aciertos={j.ok} racha={j.racha} />
    <p className="ac-consigna">¿Qué sigla tiene este grupo color?</p>
    <div className="ac-color-caja"><span className="ac-color-bola" style={{ '--c': g.c }}><i className="fa-solid fa-seedling"></i></span>
      <div className="ac-opciones">{op.map(o => <button key={o.k} className={`ac-op ac-op-sigla ${j.resp ? (o.k === g.k ? 'correcta' : o.k === j.resp.valor ? 'mal' : 'apagada') : ''}`} onClick={() => j.responder(o.k, g.k)}>{o.k}</button>)}</div></div>
    {j.resp && <div className={`ac-explica ${j.resp.bien ? 'bien' : 'mal'}`}><b>{g.k} = {g.t}</b><p>En inglés «{g.en}»: de ahí la sigla.</p><button className="btn-primary" onClick={j.siguiente}>Siguiente <i className="fa-solid fa-arrow-right"></i></button></div>}
  </div>;
}

/* ============ 4 · Código flor-color ============ */
function ArmaCodigo() {
  const [x, setX] = useState({ tipo: 'consumer', grado: 50, tallos: 'D', flor: 'A', surtido: 'OR' });
  const r = RAMOS[x.tipo];
  const set = (k, v) => setX(o => { const n = { ...o, [k]: v }; if (k === 'tipo') { const R = RAMOS[v]; n.grado = R.grados.includes(o.grado) ? o.grado : R.grados[0]; n.tallos = R.tallos[0]?.[0] || ''; n.flor = v === 'bulk' ? 'A' : o.flor === 'A' || FLOR_RAMO.some(f => f[0] === o.flor) ? o.flor : 'A'; } return n; });
  const cod = armarCodigo(x);
  const piezas = x.tipo === 'bulk' ? [[cod[0], `Bulk grado ${x.grado}`], [x.flor, r.flores.find(f => f[0] === x.flor)?.[1]], [x.surtido, r.surtido.find(s => s[0] === x.surtido)?.[1]]]
    : [[r.letra, r.t], [String(x.grado)[0], `grado ${x.grado}`], [x.tallos, r.tallos.find(t => t[0] === x.tallos)?.[1]], [x.flor, FLOR_RAMO.find(f => f[0] === x.flor)?.[1]]];
  const Chips = ({ k, ops }) => <div className="ac-chips">{ops.map(([v, l]) => <button key={v} className={String(x[k]) === String(v) ? 'on' : ''} onClick={() => set(k, v)}>{l}</button>)}</div>;
  return <div className="ac-arma">
    <div className="ac-codigo" aria-live="polite">{piezas.map(([p, l], i) => <span key={i} style={{ animationDelay: `${i * 60}ms` }}><b>{p}</b><small>{l}</small></span>)}</div>
    <p className="ac-nota">{r.desc}</p>
    <label>Tipo de ramo</label><Chips k="tipo" ops={Object.entries(RAMOS).map(([k, v]) => [k, v.t])} />
    <label>Grado</label><Chips k="grado" ops={r.grados.map(g => [g, String(g)])} />
    {x.tipo === 'bulk' ? <><label>Tipo de flor</label><Chips k="flor" ops={r.flores.map(([v, l]) => [v, `${v} · ${l}`])} /><label>Surtido o variedad</label><Chips k="surtido" ops={r.surtido.map(([v, l]) => [v, `${v} · ${l}`])} /></>
      : <><label>Tallos</label><Chips k="tallos" ops={r.tallos.map(([v, l]) => [v, `${v} · ${l}`])} /><label>Tipo de flor</label><Chips k="flor" ops={FLOR_RAMO.map(([v, l]) => [v, `${v} · ${l}`])} /></>}
  </div>;
}
function JuegoCodigo({ onFin, onSalir }) {
  const [modo, setModo] = useState('arma'); const TOTAL = 8;
  const j = useRondas(() => Array.from({ length: TOTAL }, () => { const c = codigoAlAzar(); const otros = new Set([leerCodigo(c)]); let n = 0; while (otros.size < 4 && n++ < 40) otros.add(leerCodigo(codigoAlAzar())); return { c, op: mezclar([...otros]) }; }), TOTAL);
  return <div className="ac-juego">
    <div className="ac-modos"><button className={modo === 'arma' ? 'on' : ''} onClick={() => setModo('arma')}><i className="fa-solid fa-layer-group"></i> Arma el código</button>
      <button className={modo === 'descifra' ? 'on' : ''} onClick={() => setModo('descifra')}><i className="fa-solid fa-magnifying-glass"></i> Descifra el código</button></div>
    {modo === 'arma' ? <ArmaCodigo /> : j.fin ? <Final pct={j.pct} onOtra={() => { onFin(j.pct); j.reiniciar(); }} onSalir={onSalir ? () => { onFin(j.pct); onSalir(); } : null} texto="Consumer = R, Bouquet = B, Arreglo = A; luego grado, tallos y flor." />
      : (() => { const { c, op } = j.rondas[j.i]; const bien = leerCodigo(c); return <>
        <Marcador ronda={j.i} total={TOTAL} aciertos={j.ok} racha={j.racha} />
        <p className="ac-consigna">¿Qué ramo es <span className="ac-codigo-mini">{c.codigo}</span>?</p>
        <div className="ac-opciones ac-op-col">{op.map(o => <button key={o} className={`ac-op ${j.resp ? (o === bien ? 'correcta' : o === j.resp.valor ? 'mal' : 'apagada') : ''}`} onClick={() => j.responder(o, bien)}>{o}</button>)}</div>
        {j.resp && <div className={`ac-explica ${j.resp.bien ? 'bien' : 'mal'}`}><b>{c.codigo} = {bien}</b><button className="btn-primary" onClick={j.siguiente}>Siguiente <i className="fa-solid fa-arrow-right"></i></button></div>}
      </>; })()}
  </div>;
}

/* ============ 5 · Plaga o enfermedad / qué hago ============ */
function JuegoPlagas({ onFin, onSalir }) {
  const TOTAL = 12;
  const j = useRondas(() => [...mezclar([...PLAGAS.map(t => ({ t, r: 'plaga' })), ...ENFERMEDADES.map(t => ({ t, r: 'enf' }))]).slice(0, 6).map(x => ({ ...x, tipo: 'cual' })),
    ...mezclar(CASOS_SANIDAD).slice(0, 6).map(x => ({ ...x, tipo: 'caso' }))], TOTAL);
  if (j.fin) return <Final pct={j.pct} onOtra={() => { onFin(j.pct); j.reiniciar(); }} onSalir={onSalir ? () => { onFin(j.pct); onSalir(); } : null} texto="Los doctores están en el campo: en la posco decidimos qué se exporta y qué no." />;
  const x = j.rondas[j.i];
  const ops = x.tipo === 'cual' ? [['plaga', 'Plaga', 'fa-bug'], ['enf', 'Enfermedad', 'fa-flask']] : DECISIONES.map(([k, l]) => [k, l, k === 'exportar' ? 'fa-wand-magic-sparkles' : k === 'avisar' ? 'fa-bell' : 'fa-house']);
  return <div className="ac-juego">
    <Marcador ronda={j.i} total={TOTAL} aciertos={j.ok} racha={j.racha} />
    <p className="ac-consigna">{x.tipo === 'cual' ? '¿Es una plaga o una enfermedad?' : '¿Qué hago con esta flor?'}</p>
    <div className={`ac-tarjeta-caso ${x.tipo}`}>{x.tipo === 'cual' ? <b>{x.t}</b> : <span>{x.t}</span>}</div>
    <div className={`ac-opciones ${x.tipo === 'caso' ? 'ac-op-col' : ''}`}>{ops.map(([k, l, ic]) => <button key={k} className={`ac-op ${j.resp ? (k === x.r ? 'correcta' : k === j.resp.valor ? 'mal' : 'apagada') : ''}`} onClick={() => j.responder(k, x.r)}><i className={`fa-solid ${ic}`}></i> {l}</button>)}</div>
    {j.resp && <div className={`ac-explica ${j.resp.bien ? 'bien' : 'mal'}`}>
      <p>{x.tipo === 'cual' ? (x.r === 'plaga' ? `${x.t} es una plaga: un organismo que ataca la planta.` : `${x.t} es una enfermedad: la causa un hongo, una bacteria o un virus.`) : x.por}</p>
      <button className="btn-primary" onClick={j.siguiente}>Siguiente <i className="fa-solid fa-arrow-right"></i></button></div>}
  </div>;
}

/* ============ 6 · Lee la etiqueta ============ */
export function Etiqueta({ campos, tipo, marcado, onToca, estado }) {
  return <div className={`ac-etiqueta ${tipo}`} role="group" aria-label={tipo === 'boncheo' ? 'Etiqueta de boncheo' : 'Etiqueta de control de la ejecución'}>
    <div className="ac-et-barras" aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ width: (i * 7) % 3 + 1 }} />)}</div>
    {campos.map(c => <button key={c.k} className={`ac-et-campo ac-et-${c.k} ${marcado === c.k ? 'on' : ''} ${estado?.[c.k] || ''}`} onClick={() => onToca(c)}>{c.v}</button>)}
  </div>;
}
function JuegoEtiqueta({ onFin, onSalir }) {
  const [modo, setModo] = useState('mira'); const [visto, setVisto] = useState(null); const TOTAL = 9;
  const todos = [...ETIQUETA_BONCHEO.map(c => ({ ...c, et: 'boncheo' })), ...ETIQUETA_CONTROL.map(c => ({ ...c, et: 'control' }))];
  const j = useRondas(() => {
    const toca = mezclar(todos).slice(0, 6).map(c => ({ tipo: 'toca', c }));
    const extra = Array.from({ length: 3 }, (_, n) => {
      if (n % 2) { const l = mezclar(Object.keys(LETRA_GRADO))[0]; return { tipo: 'letra', q: `En la etiqueta de boncheo la letra de grado es «${l}». ¿Qué grado es?`, op: [40, 50, 60, 70].map(String), r: String(LETRA_GRADO[l]) }; }
      const u = mezclar(Object.keys(USO_SERIAL))[0]; return { tipo: 'serial', q: `El serial es ${u}${Math.floor(100000 + Math.random() * 899999)}. ¿Para qué es ese ramo?`, op: Object.values(USO_SERIAL), r: USO_SERIAL[u] };
    });
    return mezclar([...toca, ...extra]);
  }, TOTAL);
  const cab = <div className="ac-modos"><button className={modo === 'mira' ? 'on' : ''} onClick={() => setModo('mira')}><i className="fa-solid fa-eye"></i> Explora</button>
    <button className={modo === 'reto' ? 'on' : ''} onClick={() => setModo('reto')}><i className="fa-solid fa-bullseye"></i> Reto</button></div>;
  if (modo === 'mira') return <div className="ac-juego">{cab}<p className="ac-consigna">Toca cualquier parte de las etiquetas para saber qué es.</p>
    <div className="ac-etiquetas"><div><h5>Etiqueta de boncheo</h5><Etiqueta campos={ETIQUETA_BONCHEO} tipo="boncheo" marcado={visto?.et === 'boncheo' ? visto.k : null} onToca={c => setVisto({ ...c, et: 'boncheo' })} /></div>
      <div><h5>Etiqueta de control de la ejecución</h5><Etiqueta campos={ETIQUETA_CONTROL} tipo="control" marcado={visto?.et === 'control' ? visto.k : null} onToca={c => setVisto({ ...c, et: 'control' })} /></div></div>
    <div className="ac-explica bien" aria-live="polite">{visto ? <><b>{visto.v}</b><p>{visto.t}</p></> : <p>La etiqueta cuenta la historia del ramo: sede, grado, mesa, serial, receta y orden.</p>}</div></div>;
  if (j.fin) return <div className="ac-juego">{cab}<Final pct={j.pct} onOtra={() => { onFin(j.pct); j.reiniciar(); }} onSalir={onSalir ? () => { onFin(j.pct); onSalir(); } : null} texto="Serial, grado, mesa de boncheo y receta deben coincidir con el ramo." /></div>;
  const x = j.rondas[j.i];
  return <div className="ac-juego">{cab}
    <Marcador ronda={j.i} total={TOTAL} aciertos={j.ok} racha={j.racha} />
    {x.tipo === 'toca' ? <>
      <p className="ac-consigna">Toca: <b>{x.c.t.split(':')[0].split('(')[0].trim()}</b></p>
      <div className="ac-etiquetas">{[['boncheo', ETIQUETA_BONCHEO, 'Etiqueta de boncheo'], ['control', ETIQUETA_CONTROL, 'Etiqueta de control de la ejecución']].map(([et, cs, h]) => <div key={et}><h5>{h}</h5>
        <Etiqueta campos={cs} tipo={et} onToca={c => j.responder(`${et}:${c.k}`, `${x.c.et}:${x.c.k}`)}
          estado={j.resp ? { [x.c.et === et ? x.c.k : '_']: 'correcta', [j.resp.valor.startsWith(et) ? j.resp.valor.split(':')[1] : '_x']: j.resp.bien ? 'correcta' : 'mal' } : null} /></div>)}</div>
      {j.resp && <div className={`ac-explica ${j.resp.bien ? 'bien' : 'mal'}`}><b>{x.c.v}</b><p>{x.c.t}</p><button className="btn-primary" onClick={j.siguiente}>Siguiente <i className="fa-solid fa-arrow-right"></i></button></div>}
    </> : <>
      <p className="ac-consigna">{x.q}</p>
      <div className="ac-opciones">{x.op.map(o => <button key={o} className={`ac-op ${j.resp ? (o === x.r ? 'correcta' : o === j.resp.valor ? 'mal' : 'apagada') : ''}`} onClick={() => j.responder(o, x.r)}>{o}</button>)}</div>
      {j.resp && <div className={`ac-explica ${j.resp.bien ? 'bien' : 'mal'}`}><p>{x.tipo === 'serial' ? 'La letra inicial del serial: P producción, R reproceso, D dump, C compra.' : 'A = 40, B = 50, C = 60, D = 70.'}</p><button className="btn-primary" onClick={j.siguiente}>Siguiente <i className="fa-solid fa-arrow-right"></i></button></div>}
    </>}
  </div>;
}

/* ============ 7 · Ayuda frecuente: conformidad y rendimiento ============ */
function JuegoAF({ onFin, onSalir }) {
  const TOTAL = 6; const [val, setVal] = useState('');
  const j = useRondas(() => Array.from({ length: TOTAL }, (_, n) => {
    if (n % 2 === 0) { const m = [10, 10, 20, 20, 15][Math.floor(Math.random() * 5)], d = Math.floor(Math.random() * 4); const c = Math.round((m - d) / m * 100); return { tipo: 'conf', m, d, r: c, q: `Revisaste ${m} tallos de la espina y ${d} no son conformes. ¿Cuál es la conformidad (%)?`, por: `(${m} − ${d}) ÷ ${m} × 100 = ${c} %. ${c >= 90 ? 'Cumple el mínimo esperado (90 %).' : 'Está por debajo del mínimo esperado (90 %): hay que acordar qué mejorar.'}` }; }
    const cajas = 20 + Math.floor(Math.random() * 20), por = 40, h = [1, 1.5, 2, 2.5][Math.floor(Math.random() * 4)]; const t = cajas * por, rr = Math.round(t / h);
    return { tipo: 'rend', r: rr, q: `Lleva ${cajas} cajas de ${por} tallos clasificadas en ${h.toString().replace('.', ',')} horas. ¿Cuál es su rendimiento parcial (tallos/hora)?`, por: `${cajas} × ${por} = ${t} tallos ÷ ${h.toString().replace('.', ',')} h = ${rr} tallos/hora.` };
  }), TOTAL);
  if (j.fin) return <Final pct={j.pct} onOtra={() => { onFin(j.pct); j.reiniciar(); }} onSalir={onSalir ? () => { onFin(j.pct); onSalir(); } : null} texto="En el video de AF: 10 tallos, 2 no conformes = 80 %, por debajo del 90 % esperado." />;
  const x = j.rondas[j.i];
  const enviar = e => { e.preventDefault(); const n = Number(String(val).replace(',', '.')); j.responder(Math.abs(n - x.r) <= (x.tipo === 'conf' ? 1 : 2) ? x.r : n, x.r); };
  return <div className="ac-juego">
    <Marcador ronda={j.i} total={TOTAL} aciertos={j.ok} racha={j.racha} />
    <p className="ac-consigna">{x.q}</p>
    <form className="ac-af" onSubmit={enviar}><input inputMode="decimal" value={val} onChange={e => setVal(e.target.value)} disabled={!!j.resp} aria-label="Tu respuesta" placeholder={x.tipo === 'conf' ? '%' : 'tallos/hora'} />
      <button className="btn-primary" disabled={!!j.resp || val === ''}>Revisar</button></form>
    {j.resp && <div className={`ac-explica ${j.resp.bien ? 'bien' : 'mal'}`}><b>{j.resp.bien ? '¡Correcto!' : `La respuesta es ${x.r}${x.tipo === 'conf' ? ' %' : ' tallos/hora'}`}</b><p>{x.por}</p>
      <button className="btn-primary" onClick={() => { setVal(''); j.siguiente(); }}>Siguiente <i className="fa-solid fa-arrow-right"></i></button></div>}
  </div>;
}

/* ============ 8 · El viaje de una rosa ============ */
function JuegoViaje({ onFin, onSalir }) {
  const [sem, setSem] = useState(0);
  const fichas = useMemo(() => mezclar(ESTACIONES.map((e, i) => ({ i, t: e[0], d: e[1] }))), [sem]); // eslint-disable-line react-hooks/exhaustive-deps
  const [puestas, setPuestas] = useState([]), [errores, setErrores] = useState(0), [mal, setMal] = useState(null);
  const toca = f => { if (f.i === puestas.length) { setPuestas(p => [...p, f]); setMal(null); } else { setErrores(e => e + 1); setMal(f.i); } };
  const fin = puestas.length === ESTACIONES.length, pct = Math.max(0, 100 - errores * 10);
  if (fin) return <Final pct={pct} onOtra={() => { onFin(pct); setSem(s => s + 1); setPuestas([]); setErrores(0); }} onSalir={onSalir ? () => { onFin(pct); onSalir(); } : null} texto="Cada paso agrega valor… o lo pierde." />;
  return <div className="ac-juego">
    <p className="ac-consigna">Toca las estaciones en orden, desde el cultivo hasta el cliente. <span className="ac-nota">Errores: {errores}</span></p>
    <ol className="ac-viaje">{ESTACIONES.map((e, i) => <li key={i} className={i < puestas.length ? 'hecho' : i === puestas.length ? 'siguiente' : ''}><span>{i + 1}</span>{i < puestas.length ? <><b>{e[0]}</b><small>{e[1]}</small></> : <b>?</b>}</li>)}</ol>
    <div className="ac-opciones">{fichas.filter(f => !puestas.includes(f)).map(f => <button key={f.i} className={`ac-op ${mal === f.i ? 'mal' : ''}`} onClick={() => toca(f)}>{f.t}</button>)}</div>
  </div>;
}

/* ============ 9 · Glosario ============ */
export function Glosario({ onFin }) {
  const [q, setQ] = useState(''), [vueltas, setVueltas] = useState(() => new Set());
  const n = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const lista = GLOSARIO.filter(([t, d]) => !q || n(t + ' ' + d).includes(n(q)));
  const voltear = t => setVueltas(v => { const x = new Set(v); x.has(t) ? x.delete(t) : x.add(t); if (x.size >= 12) onFin?.(100); return x; });
  return <div className="ac-glosario">
    <input className="ac-buscar" placeholder="Buscar una palabra…" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar en el glosario" />
    <p className="ac-nota">Toca una tarjeta para voltearla. Volteadas: {vueltas.size} / {GLOSARIO.length}</p>
    <div className="ac-tarjetas">{lista.map(([t, d]) => <button key={t} className={`ac-flip ${vueltas.has(t) ? 'vuelta' : ''}`} onClick={() => voltear(t)} aria-pressed={vueltas.has(t)}>
      <span className="ac-flip-in"><span className="ac-cara"><b>{t}</b><small>¿Qué significa?</small></span><span className="ac-cara atras"><b>{t}</b><span>{d}</span></span></span></button>)}</div>
  </div>;
}

export const COMP = { grado: JuegoGrado, torcedura: JuegoTorcedura, color: JuegoColor, codigo: JuegoCodigo, plagas: JuegoPlagas, etiqueta: JuegoEtiqueta, af: JuegoAF, viaje: JuegoViaje };
/** Práctica dentro de una página del cuaderno (sin botón «Volver»). */
export function PracticaEnLinea({ id }) {
  const J = COMP[id]; const fin = pct => marcar('juegos', id, pct);
  return id === 'glosario' ? <Glosario onFin={fin} /> : <J onFin={fin} onSalir={null} />;
}
export default function Juego({ id, onSalir }) {
  const J = COMP[id]; const info = JUEGOS[id];
  const fin = pct => marcar('juegos', id, pct);
  return <section className="ac-juego-marco">
    <header><button className="btn-secondary" onClick={onSalir}><i className="fa-solid fa-chevron-left"></i> Volver</button><h3><i className={`fa-solid ${info.icono}`}></i> {info.t}</h3></header>
    <p className="ac-nota">{info.d}</p>
    {id === 'glosario' ? <Glosario onFin={fin} /> : <J onFin={fin} onSalir={onSalir} />}
  </section>;
}
