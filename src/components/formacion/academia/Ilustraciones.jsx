import { useId, useState } from 'react';
import { ESTACIONES, GRUPOS_COLOR, COLOR_GRADO, GRADOS } from '../../../lib/academia';
import '../../../styles/ilustraciones.css';

/**
 * v1.65.0 · ILUSTRACIONES DE FORMACIÓN (Dojos, cartilla y presentación). Antes vivían dentro del cuaderno (CuadernoForm) y eran trazos planos.
 * Kit dibujado: rosa de lado con pétalos en capas y luz, tallo con volumen, hojas con nervios, espinas, lámina translúcida y regletas.
 * Solo SVG (sin imágenes): pesa poco, se ve nítido en cualquier pantalla y al imprimir. Los ids de los degradados son únicos por dibujo (useId).
 */
const mezcla = (hex, con, f) => {
  const a = parseInt(hex.slice(1), 16), b = parseInt(con.slice(1), 16);
  const c = [16, 8, 0].map(s => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f));
  return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
};
const claro = (h, f) => mezcla(h, '#ffffff', f), oscuro = (h, f) => mezcla(h, '#000000', f);
function useIds() { const b = useId().replace(/[^a-zA-Z0-9]/g, ''); return n => `${b}-${n}`; }

/** Degradados compartidos de un dibujo (pétalos de un color, hoja, espina, lámina). */
function Degradados({ id, color = '#C8203F' }) {
  return <defs>
    <radialGradient id={id('pet')} cx="50%" cy="30%" r="75%"><stop offset="0" stopColor={claro(color, 0.28)} /><stop offset=".55" stopColor={color} /><stop offset="1" stopColor={oscuro(color, 0.38)} /></radialGradient>
    <linearGradient id={id('petf')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={claro(color, 0.38)} /><stop offset=".6" stopColor={color} /><stop offset="1" stopColor={oscuro(color, 0.25)} /></linearGradient>
    <linearGradient id={id('pett')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={oscuro(color, 0.15)} /><stop offset="1" stopColor={oscuro(color, 0.5)} /></linearGradient>
    <linearGradient id={id('hoja')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6CBF5A" /><stop offset="1" stopColor="#2C6E2E" /></linearGradient>
    <linearGradient id={id('cal')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6FB35E" /><stop offset="1" stopColor="#2E6B2C" /></linearGradient>
    <linearGradient id={id('esp')} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#B7834A" /><stop offset="1" stopColor="#6B4523" /></linearGradient>
    <linearGradient id={id('lam')} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#DDF0FB" stopOpacity=".75" /><stop offset=".18" stopColor="#FFFFFF" stopOpacity=".35" /><stop offset=".32" stopColor="#C8E4F5" stopOpacity=".5" /><stop offset=".7" stopColor="#E9F5FC" stopOpacity=".28" /><stop offset=".86" stopColor="#FFFFFF" stopOpacity=".55" /><stop offset="1" stopColor="#B9DBF0" stopOpacity=".7" /></linearGradient>
    <filter id={id('sombra')} x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0F3D22" floodOpacity=".18" /></filter>
  </defs>;
}

/**
 * Cabeza de rosa vista de lado. (x, y) = base del cáliz; crece hacia arriba. s = escala (alto ≈ 104·s). abre 0…1 = punto de corte.
 * Capas: pétalos de atrás, copa, botón en caracol, pétalos de guarda al frente, brillo, cáliz y sépalos.
 */
export function RosaCabeza({ id, x = 0, y = 0, s = 1, abre = 0.4, rot = 0, sepalos = true }) {
  const g = 6 + abre * 16, t = abre;
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    {[-1, 1].map(k => <path key={'a' + k} transform={`scale(${k} 1) rotate(${-g * 0.8} 0 -6)`} d="M0 -6 C -40 -8 -60 -58 -40 -94 C -22 -90 -8 -76 2 -62 Z" fill={`url(#${id('pett')})`} />)}
    <path d={`M-35 -14 C -46 -58 ${-30 - t * 6} -98 0 -103 C ${30 + t * 6} -98 46 -58 35 -14 C 22 -3 -22 -3 -35 -14 Z`} fill={`url(#${id('pet')})`} />
    <path d="M-17 -84 C -8 -97 12 -97 17 -84 C 12 -76 -8 -74 -17 -84 Z" fill={oscuro('#C8203F', 0.1)} opacity=".35" />
    <path d={`M-12 -86 C -5 ${-96 + t * 2} 10 -95 13 -86 M-7 -80 C -1 -88 8 -86 7 -79 M-15 -72 C -4 -80 9 -78 17 -71`} fill="none" stroke={oscuro('#C8203F', 0.55)} strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
    {[-1, 1].map(k => <g key={'f' + k} transform={`scale(${k} 1) rotate(${-g} 0 -4)`}>
      <path d="M2 -4 C -30 -1 -46 -36 -40 -74 C -30 -66 -15 -58 -4 -51 C 2 -32 4 -17 2 -4 Z" fill={`url(#${id('petf')})`} />
      <path d="M-40 -74 C -34 -70 -26 -66 -20 -62" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2.2" strokeLinecap="round" />
    </g>)}
    <path d="M-10 -8 C -4 -30 -4 -52 -12 -68" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="5" strokeLinecap="round" />
    <ellipse cx="-16" cy="-62" rx="7" ry="16" transform="rotate(-18 -16 -62)" fill="#fff" opacity=".18" />
    {sepalos && <>
      {[[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([k, b], n) => <path key={n} transform={`scale(${k} 1)`} d={b ? `M-2 -2 C -18 6 -26 18 -34 ${30 + t * 6} C -22 24 -12 14 -1 4 Z` : `M-4 -4 C -22 -2 -40 ${6 + t * 14} -52 ${20 + t * 16} C -36 ${16 + t * 8} -20 8 -2 2 Z`} fill={`url(#${id('cal')})`} stroke="#25592A" strokeWidth=".8" />)}
      <ellipse cx="0" cy="-2" rx="15" ry="9" fill={`url(#${id('cal')})`} />
    </>}
  </g>;
}

/** Tallo con volumen: borde oscuro, cuerpo verde y una línea de luz. */
export function Tallo({ d, g = 7, className }) {
  return <g className={className} strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={d} stroke="#1E4D24" strokeWidth={g + 2.6} />
    <path d={d} stroke="#3E8E3B" strokeWidth={g} />
    <path d={d} stroke="#A6DB98" strokeOpacity=".45" strokeWidth={Math.max(1.2, g * 0.28)} transform={`translate(${-g * 0.22} 0)`} />
  </g>;
}
/** Hoja compuesta (tres folíolos) con nervios. (x, y) = donde nace; ang en grados. */
export function Hoja({ id, x, y, ang = 0, s = 1 }) {
  const fol = (r, l) => <g transform={`rotate(${r})`}><path d={`M0 0 C ${l * 0.25} ${-l * 0.28} ${l * 0.75} ${-l * 0.3} ${l} 0 C ${l * 0.75} ${l * 0.3} ${l * 0.25} ${l * 0.28} 0 0 Z`} fill={`url(#${id('hoja')})`} stroke="#25592A" strokeWidth=".9" />
    <path d={`M2 0 L ${l - 3} 0`} stroke="#1E4D24" strokeOpacity=".55" strokeWidth="1" />
    {[0.3, 0.5, 0.7].map(f => <path key={f} d={`M${l * f} 0 l ${l * 0.1} ${-l * 0.12} M${l * f} 0 l ${l * 0.1} ${l * 0.12}`} stroke="#1E4D24" strokeOpacity=".35" strokeWidth=".8" />)}</g>;
  return <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${s})`}>
    <path d="M0 0 L 30 0" stroke="#2F6B2F" strokeWidth="2.2" />
    <g transform="translate(30 0)">{fol(0, 34)}</g>
    <g transform="translate(16 0)">{fol(-38, 26)}{fol(38, 26)}</g>
  </g>;
}
export function Espina({ id, x, y, lado = 1, s = 1 }) {
  return <path transform={`translate(${x} ${y}) scale(${lado * s} ${s})`} d="M0 -5 L 11 -10 L 0 3 Z" fill={`url(#${id('esp')})`} stroke="#5A3A1C" strokeWidth=".6" />;
}

/* ===================================================================================== */
/* Tallo sobre la regleta de clasificación (reto «¿Este tallo pasa o no pasa?»)            */
/* ===================================================================================== */
const CAMINOS = {
  recta: 'M150 52 L150 330', superior: 'M150 52 Q150 64 184 86 Q150 106 150 130 L150 330', medio: 'M150 52 L150 140 Q186 180 150 220 L150 330',
  inferior: 'M150 52 L150 240 Q186 272 150 300 L150 330', doble: 'M150 52 L150 90 Q186 120 150 150 L150 190 Q112 220 150 250 L150 330',
  desvio: 'M150 52 Q156 120 192 190 Q204 260 200 330', desvio_ok: 'M147 52 Q150 180 158 330',
};
const BANDAS = [['Tercio superior', 20, '#FBE7EA', '#C8203F'], ['Tercio medio', 127, '#F2F6EA', '#7A9A2E'], ['Tercio inferior', 233, '#E7F3EA', '#2F9E4F']];
function Regleta({ id, children, onBanda, banda }) {
  return <g>
    <rect x="52" y="12" width="200" height="336" rx="14" fill="#fff" filter={`url(#${id('sombra')})`} />
    {BANDAS.map(([t, y, f, c], n) => <g key={t} className={onBanda ? `cu-tercio ${banda === n ? 'on' : ''}` : undefined} onClick={onBanda ? () => onBanda(n) : undefined} role={onBanda ? 'button' : undefined}>
      <rect x="60" y={y} width="184" height="107" rx={n === 0 ? 8 : n === 2 ? 8 : 0} fill={f} />
      <rect x="60" y={y} width="5" height="107" fill={c} opacity=".75" />
      <g transform={`translate(262 ${y + 53})`}><rect x="0" y="-13" width="82" height="26" rx="13" fill="#fff" stroke={c} strokeOpacity=".5" /><text x="41" y="4.5" textAnchor="middle" className="il-etq" fill={c}>{t.replace('Tercio ', '')}</text></g>
    </g>)}
    <rect x="128" y="20" width="44" height="320" fill="#0F3D22" opacity=".04" />
    <line x1="128" x2="128" y1="20" y2="340" stroke="#5E6E60" strokeWidth="1.6" strokeDasharray="7 6" />
    <line x1="172" x2="172" y1="20" y2="340" stroke="#5E6E60" strokeWidth="1.6" strokeDasharray="7 6" />
    {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => <line key={k} x1="60" x2={k % 2 ? 66 : 70} y1={20 + k * 40} y2={20 + k * 40} stroke="#9AA79A" strokeWidth="1.2" />)}
    <g transform="translate(150 356)"><rect x="-56" y="-11" width="112" height="22" rx="11" fill="#0F3D22" /><text x="0" y="4" textAnchor="middle" className="il-etq" fill="#fff">la «carretera»</text></g>
    {children}
  </g>;
}
export function DibujoTallo({ k, espejo }) {
  const id = useIds();
  return <svg viewBox="40 0 316 372" className="ac-svg ac-svg-tallo il-svg" role="img" aria-label="Tallo sobre la regleta de clasificación">
    <Degradados id={id} />
    <Regleta id={id}>
      <g transform={espejo ? 'translate(300 0) scale(-1 1)' : undefined} className="ac-tallo">
        <Tallo d={CAMINOS[k]} g={6.5} />
        <RosaCabeza id={id} x={k === 'desvio_ok' ? 147 : 150} y={56} s={0.36} abre={0.35} />
      </g>
    </Regleta>
  </svg>;
}

/* Rosa sobre las regletas (reto de grados): cabeza a escala, tallo con su longitud y calibre. */
export function DibujoRosa({ r }) {
  const id = useIds();
  const X0 = 130, PX = 5.4, Y = 186;
  const largo = r.longitud * PX, grosor = r.calibre === 1 ? 2.6 : r.calibre === 2 ? 4.4 : 6.4;
  return (
    <svg viewBox="0 0 600 262" className="ac-svg il-svg" role="img" aria-label={`Rosa con cabeza de ${r.cabeza} cm, tallo de ${r.longitud} cm y calibre ${r.calibre}`}>
      <Degradados id={id} />
      <g transform="translate(24 24)">
        <text x="0" y="0" className="ac-svg-s">Regleta de tamaño de cabeza (cm)</text>
        {GRADOS.map((g, k) => { const cm = [4.5, 4.7, 5.0, 5.2][k]; return <g key={g} transform={`translate(${k * 44} ${10 + (5.2 - cm) * 14})`}><rect width="38" height={cm * 14} fill={COLOR_GRADO[g]} opacity=".9" rx="4" /><text x="19" y={cm * 7 + 5} textAnchor="middle" className="ac-svg-g">{g}</text></g>; })}
        <g transform={`translate(186 ${10 + (5.2 - r.cabeza) * 14})`}><rect width="34" height={r.cabeza * 14} rx="4" fill="#FCEFF2" stroke="#8E1530" strokeDasharray="3 3" /><text x="17" y={r.cabeza * 14 + 13} textAnchor="middle" className="ac-svg-sel">esta</text></g>
      </g>
      <g transform="translate(330 24)">
        <text x="0" y="0" className="ac-svg-s">Calibre (grosor del tallo)</text>
        {[1, 2, 3].map(c => <g key={c} transform={`translate(${(c - 1) * 56 + 16} 44)`}><circle r={c * 5 + 3} fill={c === r.calibre ? '#3E8E3B' : '#E6EBE3'} stroke="#1E4D24" strokeWidth={c === r.calibre ? 2 : 1} /><text y="40" textAnchor="middle" className={c === r.calibre ? 'ac-svg-sel' : 'ac-svg-s'}>{c}</text></g>)}
      </g>
      <rect x={X0} y={Y + 14} width={80 * PX} height="40" rx="6" fill="#fff" stroke="#CBD5C9" />
      {GRADOS.map(g => <rect key={g} x={X0 + g * PX} y={Y + 14} width={10 * PX} height="40" fill={COLOR_GRADO[g]} opacity=".9" />)}
      {GRADOS.map(g => <text key={'t' + g} x={X0 + (g + 5) * PX} y={Y + 39} textAnchor="middle" className="ac-svg-g">{g}</text>)}
      {[0, 10, 20, 30].map(c => <g key={c}><line x1={X0 + c * PX} x2={X0 + c * PX} y1={Y + 14} y2={Y + 22} stroke="#9AA79A" /><text x={X0 + c * PX + 3} y={Y + 48} className="ac-svg-s">{c}</text></g>)}
      <line x1={X0} x2={X0 + 80 * PX} y1={Y} y2={Y} stroke="#9AA79A" strokeDasharray="5 5" />
      <g className="ac-tallo">
        <Tallo d={`M${X0} ${Y} L ${X0 + largo} ${Y}`} g={grosor} />
        {[0.3, 0.52, 0.76].map((f, k) => <Hoja key={k} id={id} x={X0 + largo * f} y={Y} ang={k % 2 ? 28 : -28} s={0.55} />)}
        {[0.42, 0.64, 0.86].map((f, k) => <Espina key={k} id={id} x={X0 + largo * f} y={Y + (k % 2 ? 2 : -2)} lado={1} s={0.8} />)}
        <RosaCabeza id={id} x={X0 - 2} y={Y} rot={-90} s={r.cabeza * 15 / 104} abre={0.35} />
      </g>
    </svg>);
}

/* ===================================================================================== */
/* Ilustraciones interactivas (cartilla y tarjetas «Explora» de los Dojos)                 */
/* ===================================================================================== */
export function Ilustracion({ id }) {
  const C = { viaje: IlusViaje, anatomia: IlusAnatomia, regleta: IlusRegleta, apertura: IlusApertura, tallo: IlusTallo, colores: IlusColores, distancia: IlusDistancia, termometro: IlusTermometro }[id];
  return C ? <div className="cu-ilus"><C /></div> : null;
}

const PARTES = {
  petalos: ['Pétalos', 'Son los que dan el color: por ellos vemos rosas rojas, blancas o amarillas. Los externos se llaman pétalos de guarda y protegen a los demás.'],
  sepalos: ['Sépalos', 'Hojas verdes que protegen los pétalos desde los primeros estados del botón. Cuando se doblan hacia atrás, la flor está abriendo.'],
  caliz: ['Cáliz', 'La base de la flor. Desde aquí se empieza a medir el tamaño de cabeza en la regleta.'],
  peduncul: ['Pedúnculo', 'El «cuello» de la flor, justo debajo de la cabeza. Es la parte más débil: si el agua no sube, aquí se dobla (cuello doblado).'],
  hojas: ['Hojas', 'Se dejan según el tipo de ramo. En bouquet, deshoje del 50 % y al menos tres hojas verdaderas.'],
  espinas: ['Espinas', 'Se retiran con la desespinadora, un tallo a la vez, para evitar el pinchazo.'],
};
function IlusAnatomia() {
  const id = useIds();
  const [p, setP] = useState('petalos');
  const cl = k => `cu-parte ${p === k ? 'on' : p ? 'off' : ''}`;
  const Punto = ({ k, x, y, n, lx, ly }) => <g className={`cu-hot ${p === k ? 'on' : ''}`} onClick={() => setP(k)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && setP(k)} aria-label={PARTES[k][0]}>
    <line x1={x} y1={y} x2={lx} y2={ly} stroke="#C9932B" strokeWidth="1.4" strokeDasharray="3 3" /><circle cx={lx} cy={ly} r="3" fill="#C9932B" />
    <circle cx={x} cy={y} r="13" /><text x={x} y={y + 4.5} textAnchor="middle">{n}</text></g>;
  return <div className="cu-anat">
    <svg viewBox="0 0 320 430" role="img" aria-label="Partes de la rosa" className="il-svg">
      <Degradados id={id} />
      <ellipse cx="160" cy="418" rx="70" ry="7" fill="#0F3D22" opacity=".08" />
      <g className={cl('peduncul')}><Tallo d="M160 196 L160 238" g={8} /></g>
      <g className={cl('hojas') + ' il-sinfoco'}><Tallo d="M160 236 L160 414" g={8} /></g>
      <g className={cl('hojas')}><Hoja id={id} x={161} y={300} ang={-28} s={1.05} /><Hoja id={id} x={159} y={356} ang={-152} s={1} /></g>
      <g className={cl('espinas')}>{[[268, 1], [326, -1], [386, 1], [400, -1]].map(([y, l]) => <Espina key={y} id={id} x={160 + l * 4} y={y} lado={l} s={1.1} />)}</g>
      <g className={cl('petalos')}><RosaCabeza id={id} x={160} y={196} s={1.34} abre={0.45} sepalos={false} /></g>
      <g className={cl('sepalos')}>{[[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([k, b], n) => <path key={n} transform={`translate(160 196) scale(${k * 1.34} 1.34)`} d={b ? 'M-2 -2 C -18 6 -26 18 -34 33 C -22 24 -12 14 -1 4 Z' : 'M-4 -4 C -22 -2 -40 13 -52 27 C -36 20 -20 8 -2 2 Z'} fill={`url(#${id('cal')})`} stroke="#25592A" strokeWidth=".8" />)}</g>
      <g className={cl('caliz')}><ellipse cx="160" cy="193" rx="20" ry="12" fill={`url(#${id('cal')})`} stroke="#25592A" strokeWidth="1" /></g>
      <Punto k="petalos" x={276} y={64} n="1" lx={206} ly={92} /><Punto k="sepalos" x={274} y={240} n="2" lx={222} ly={224} /><Punto k="caliz" x={58} y={176} n="3" lx={142} ly={192} />
      <Punto k="peduncul" x={66} y={226} n="4" lx={154} ly={222} /><Punto k="hojas" x={286} y={296} n="5" lx={236} ly={270} /><Punto k="espinas" x={234} y={392} n="6" lx={168} ly={386} />
    </svg>
    <div className="cu-anat-info" aria-live="polite">
      <div className="cu-anat-chips">{Object.entries(PARTES).map(([k, [t]], i) => <button key={k} className={p === k ? 'on' : ''} onClick={() => setP(k)}>{i + 1} · {t}</button>)}</div>
      <b>{PARTES[p][0]}</b><p>{PARTES[p][1]}</p><small>Toca los números de la rosa.</small>
    </div>
  </div>;
}

function IlusRegleta() {
  const id = useIds();
  const [cm, setCm] = useState(4.8);
  const grado = cm >= 5.2 ? 70 : cm >= 5.0 ? 60 : cm >= 4.7 ? 50 : cm >= 4.5 ? 40 : 0;
  const caja = [4.5, 4.7, 5.0, 5.2], esc = 40, base = 300, rx = 406;
  return <div className="cu-regleta">
    <svg viewBox="0 0 520 340" role="img" aria-label={`Cabeza de ${cm.toFixed(1)} cm en la regleta`} className="il-svg">
      <Degradados id={id} />
      <rect x="12" y="60" width="276" height="270" rx="12" fill="#fff" filter={`url(#${id('sombra')})`} />
      {GRADOS.map((g, k) => <g key={g} transform={`translate(${28 + k * 64} 0)`}>
        <rect x="0" y={base - caja[k] * esc} width="52" height={caja[k] * esc} rx="6" fill={COLOR_GRADO[g]} opacity={g === grado ? 0.95 : 0.3} style={{ transition: 'opacity .25s' }} />
        <text x="26" y={base - caja[k] * esc + 24} textAnchor="middle" className="cu-svg-g">{g}</text><text x="26" y={base + 18} textAnchor="middle" className="cu-svg-s">{caja[k].toFixed(1)} cm</text></g>)}
      <line x1="16" x2="500" y1={base} y2={base} stroke="#0F3D22" strokeWidth="2.4" />
      <g style={{ transform: `translate(${rx}px, ${base}px) scale(${(cm * esc) / 104})`, transition: 'transform .3s cubic-bezier(.3,1.3,.5,1)' }}>
        <RosaCabeza id={id} s={1} abre={0.3} sepalos={false} />
        <ellipse cx="0" cy="-2" rx="16" ry="8" fill={`url(#${id('cal')})`} />
      </g>
      <line x1="16" x2="510" y1={base - cm * esc} y2={base - cm * esc} stroke="#8E1530" strokeWidth="1.6" strokeDasharray="6 5" style={{ transition: 'all .3s' }} />
      <g style={{ transform: `translateY(${base - cm * esc - 8}px)`, transition: 'transform .3s' }}><rect x="298" y="-22" width="64" height="20" rx="10" fill="#8E1530" /><text x="330" y="-8" textAnchor="middle" className="il-etq" fill="#fff">{cm.toFixed(1)} cm</text></g>
    </svg>
    <div className="cu-regleta-ctrl"><label>Altura de la cabeza: <b>{cm.toFixed(1)} cm</b><input type="range" min="4.3" max="5.5" step="0.1" value={cm} onChange={e => setCm(Number(e.target.value))} /></label>
      <p className={`cu-regleta-res ${grado ? '' : 'nal'}`}>{grado ? <>Llega al cuadro del <b style={{ color: COLOR_GRADO[grado] }}>{grado}</b>{grado < 70 && <> y no alcanza el siguiente</>}: cabeza para grado <b>{grado}</b>.</> : <>No llega ni al cuadro verde (4.5 cm).</>}</p>
      <small>Se mide la ALTURA de la cabeza: desde la base de la flor hasta la punta más alta de los pétalos. No el ancho.</small></div>
  </div>;
}

const TERCIOS = {
  0: ['Tercio superior', 'Una torcedura aquí NO pasa: la guillotina no la puede corregir.'],
  1: ['Tercio medio', 'Una torcedura aquí pasa: «tallo que nace torcido, la guillotina lo endereza».'],
  2: ['Tercio inferior', 'Aquí se hace el deshoje y desespine del Bulk. Una torcedura aquí también la endereza la guillotina.'],
};
function IlusTallo() {
  const id = useIds();
  const [t, setT] = useState(0);
  return <div className="cu-tallo">
    <svg viewBox="40 0 316 372" role="img" aria-label="Tercios del tallo" className="il-svg">
      <Degradados id={id} />
      <Regleta id={id} onBanda={setT} banda={t}>
        <g pointerEvents="none">
          <Tallo d="M150 56 L150 334" g={7} />
          <Hoja id={id} x={151} y={150} ang={-30} s={0.75} /><Hoja id={id} x={149} y={212} ang={-150} s={0.7} />
          {[[262, 1], [292, -1], [318, 1]].map(([y, l]) => <Espina key={y} id={id} x={150 + l * 3} y={y} lado={l} s={0.9} />)}
          <RosaCabeza id={id} x={150} y={58} s={0.38} abre={0.35} />
          <g transform="translate(96 84)"><rect x="-38" y="-10" width="76" height="20" rx="10" fill="#fff" stroke="#C9932B" /><text x="0" y="4" textAnchor="middle" className="il-etq" fill="#8A6416">pedúnculo</text></g>
          <line x1="134" x2="146" y1="84" y2="76" stroke="#C9932B" strokeWidth="1.4" />
        </g>
      </Regleta>
    </svg>
    <div className="cu-tallo-info" aria-live="polite"><b>{TERCIOS[t][0]}</b><p>{TERCIOS[t][1]}</p><small>Toca cada tercio del tallo. Las líneas punteadas son la «carretera»: si el tallo se sale, no pasa.</small></div>
  </div>;
}

function IlusDistancia() {
  const id = useIds();
  const [cli, setCli] = useState('normal');
  const d = cli === 'normal' ? 6 : 4, px = 13, techo = 96;   // techo = punta de las cabezas
  const cabezas = [[-44, 14], [44, 14], [-22, 4], [22, 4], [0, 0]];
  return <div className="cu-distancia">
    <svg viewBox="0 -4 380 354" role="img" aria-label={`Lámina a ${d} cm de la cabeza`} className="il-svg">
      <Degradados id={id} />
      <ellipse cx="160" cy="336" rx="58" ry="6" fill="#0F3D22" opacity=".1" />
      <g>{cabezas.map(([x], k) => <Tallo key={k} d={`M${160 + x} ${techo + 90} Q ${160 + x * 0.6} 250 ${160 + x * 0.2} 330`} g={4.2} />)}</g>
      <Hoja id={id} x={122} y={214} ang={-150} s={0.85} /><Hoja id={id} x={198} y={218} ang={-30} s={0.85} /><Hoja id={id} x={140} y={252} ang={-120} s={0.7} /><Hoja id={id} x={180} y={256} ang={-60} s={0.7} />
      {cabezas.map(([x, dy], k) => <RosaCabeza key={k} id={id} x={160 + x} y={techo + 78 + dy} s={0.75} abre={0.35} />)}
      <g style={{ transform: `translateY(${(6 - d) * px}px)`, transition: 'transform .5s cubic-bezier(.2,.8,.2,1)' }}>
        <path d={`M56 ${techo - 6 * px} L 264 ${techo - 6 * px} L 206 334 L 114 334 Z`} fill={`url(#${id('lam')})`} stroke="#7FB3D4" strokeWidth="1.6" />
        <path d={`M86 ${techo - 6 * px + 6} L 120 334`} stroke="#fff" strokeOpacity=".7" strokeWidth="5" />
        <path d={`M236 ${techo - 6 * px + 6} L 196 334`} stroke="#fff" strokeOpacity=".45" strokeWidth="3" />
        {cli === 'normal' && [0, 1, 2].map(k => <g key={k} transform={`translate(${130 + k * 30} ${techo + 160 + (k % 2) * 22})`} opacity=".35"><circle r="9" fill="none" stroke="#2F9E4F" strokeWidth="1.4" /><text y="3.5" textAnchor="middle" className="il-mini" fill="#2F9E4F">TM</text></g>)}
        <line x1="266" x2="300" y1={techo - 6 * px} y2={techo - 6 * px} stroke="#C9932B" strokeWidth="2" /><text x="300" y={techo - 6 * px - 6} className="cu-svg-s">borde de la lámina</text>
        <line x1="290" x2="290" y1={techo - 6 * px} y2={techo} stroke="#C9932B" strokeWidth="2" />
        {[1, 2, 3, 4, 5].map(c => <line key={c} x1="286" x2="294" y1={techo - c * px} y2={techo - c * px} stroke="#C9932B" strokeWidth="1.2" style={{ opacity: c < 6 ? 1 : 0 }} />)}
        <g transform={`translate(326 ${techo - 3 * px})`}><rect x="-30" y="-16" width="60" height="32" rx="16" fill="#0F3D22" /><text x="0" y="6" textAnchor="middle" className="cu-svg-d" style={{ fill: "#fff" }}>{d} cm</text></g>
      </g>
      <line x1="264" x2="300" y1={techo} y2={techo} stroke="#C9932B" strokeDasharray="4 3" strokeWidth="1.4" />
      <text x="300" y={techo + 18} className="cu-svg-s">punta de la flor</text>
    </svg>
    <div className="cu-distancia-ctrl"><div className="cu-puntos"><button className={cli === 'normal' ? 'on' : ''} onClick={() => setCli('normal')}>Bulk, CB y BQ</button><button className={cli === '1800' ? 'on' : ''} onClick={() => setCli('1800')}>Cliente 1-800</button></div>
      <p>{cli === 'normal' ? 'La lámina va a 6 cm de la punta de las cabezas en Bulk, Consumer y Bouquet (salvo que la orden pida otra cosa). La de logo es solo para Bulk.' : 'Solo 1-800 la pide a 4 cm, cerrada con cinta y con el código del bonchador en la parte de abajo.'}</p></div>
  </div>;
}

function IlusViaje() {
  const [i, setI] = useState(0);
  const iconos = ['fa-seedling', 'fa-inbox', 'fa-ranking-star', 'fa-boxes-stacked', 'fa-gift', 'fa-box-archive', 'fa-warehouse', 'fa-arrow-up-right-from-square'];
  return <div className="cu-viaje">
    <div className="cu-viaje-linea">{ESTACIONES.map(([t], k) => <button key={t} className={k === i ? 'on' : k < i ? 'paso' : ''} onClick={() => setI(k)} style={{ '--k': k }}><span><i className={`fa-solid ${iconos[k]}`}></i></span><b>{t}</b></button>)}</div>
    <div className="cu-viaje-info" aria-live="polite"><span>{i + 1} / {ESTACIONES.length}</span><b>{ESTACIONES[i][0]}</b>{ESTACIONES[i][1]}
      <div><button className="btn-secondary" disabled={!i} onClick={() => setI(i - 1)}><i className="fa-solid fa-chevron-left"></i></button><button className="btn-primary" disabled={i === ESTACIONES.length - 1} onClick={() => setI(i + 1)}>Siguiente <i className="fa-solid fa-chevron-right"></i></button></div></div>
  </div>;
}

function IlusApertura() {
  const id = useIds();
  const [v, setV] = useState(1);
  const t = (v - 1) / 2; // 0 cerrado → 1 abierto
  const textos = { 1: 'Punto 1 · el más cerrado: la rosa se ve más oscura y no se ve caracol, solo un circulito en el centro.', 2: 'Punto 2 · el caracol se ve con un centro definido.', 3: 'Punto 3 · el más abierto: el caracol se ve perfecto y amplio, y la rosa más clara.' };
  const n = Math.round(v);
  const color = mezcla('#6E0A1E', '#D8405D', t);
  const vueltas = 0.6 + t * 2.4;
  const espiral = Array.from({ length: 60 }, (_, k) => { const a = (k / 59) * vueltas * Math.PI * 2, r = 2 + (k / 59) * (8 + t * 30); return `${k ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join(' ');
  return <div className="cu-apertura">
    <svg viewBox="0 0 360 290" role="img" aria-label={`Rosa en punto de corte ${n}`} className="il-svg">
      <Degradados id={id} color={color} />
      <ellipse cx="110" cy="276" rx="44" ry="6" fill="#0F3D22" opacity=".08" />
      <Tallo d="M110 190 L110 276" g={7} />
      <Hoja id={id} x={111} y={238} ang={-30} s={0.7} />
      <g style={{ transform: `translate(110px, 192px) scale(${1.25 + t * 0.35}, ${1.25 + t * 0.12})`, transition: 'transform .45s cubic-bezier(.3,1.2,.5,1)' }}>
        <RosaCabeza id={id} s={1} abre={t} />
      </g>
      <g transform="translate(278 120)">
        <circle r="62" fill={`url(#${id('pet')})`} style={{ transform: `scale(${0.72 + t * 0.28})`, transition: 'transform .45s' }} />
        {Array.from({ length: 7 }, (_, k) => <ellipse key={k} rx={18 + t * 10} ry={34 + t * 12} transform={`rotate(${k * 51}) translate(0 ${-26 - t * 10})`} fill={claro(color, 0.08 + (k % 2) * 0.1)} opacity={0.55} style={{ transition: 'all .45s' }} />)}
        <path d={espiral} fill="none" stroke={oscuro(color, 0.5)} strokeWidth="2.6" strokeLinecap="round" style={{ transition: 'all .45s' }} />
        <circle r={3 + (1 - t) * 3} fill={oscuro(color, 0.55)} />
        <text y="86" textAnchor="middle" className="cu-svg-s">vista desde arriba: el caracol</text>
      </g>
    </svg>
    <div className="cu-apertura-ctrl"><div className="cu-puntos">{[1, 2, 3].map(k => <button key={k} className={n === k ? 'on' : ''} onClick={() => setV(k)}>Punto {k}</button>)}</div>
      <input type="range" min="1" max="3" step="0.05" value={v} onChange={e => setV(Number(e.target.value))} aria-label="Apertura" />
      <p aria-live="polite">{textos[n]}</p></div>
  </div>;
}

function IlusColores() {
  const ocasion = [['San Valentín', 'Rojo', '#B3122E'], ['Día de la Madre', 'Rosados', '#F29CB8'], ['Halloween', 'Naranjas', '#F07F22'], ['Navidad', 'Verde, blanco y rojo', '#2F9E4F']];
  return <div className="cu-colores">
    <div className="cu-colores-grupos">{GRUPOS_COLOR.map((g, i) => <div key={g.k} style={{ '--c': g.c, '--i': i }}><span>{g.k}</span><b>{g.t}</b><small>{g.en}</small></div>)}</div>
    <div className="cu-colores-ocasion">{ocasion.map(([o, c, h]) => <span key={o} style={{ '--c': h }}><b>{o}</b>{c}</span>)}</div>
  </div>;
}

function IlusTermometro() {
  const [T, setT] = useState(10);
  const x = Math.pow(3, T / 10);
  return <div className="cu-termo">
    <div className="cu-termo-tubo" aria-hidden="true"><i style={{ transform: `scaleY(${0.1 + T / 11})` }} /><span /></div>
    <div className="cu-termo-ctrl"><label>Temperatura de la flor: <b>{T} °C</b><input type="range" min="0" max="10" step="1" value={T} onChange={e => setT(Number(e.target.value))} /></label>
      <div className="cu-termo-res"><b>× {x.toFixed(1).replace('.', ',')}</b><span>respira {x < 1.05 ? 'lo mínimo' : `${x.toFixed(1).replace('.', ',')} veces más rápido que a 0 °C`}: gasta sus reservas y su vida en florero más rápido.</span></div>
      <div className="cu-termo-velas" aria-hidden="true">{Array.from({ length: 9 }, (_, k) => <i key={k} className={k < Math.round(x) ? 'on' : ''} />)}</div>
      <small>Entre 0 y 10 °C la respiración de la rosa se triplica por cada 10 °C. Por eso la flor no debe esperar al calor.</small></div>
  </div>;
}
