/* Surcos: hileras de campo en perspectiva con capullos de rosa. Dibujo generativo (misma semilla = mismo dibujo). */
function azar(sem) { let s = sem; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
export default function Surcos({ className = '', semilla = 7, filas = 11, vivo = true }) {
  const r = azar(semilla), VX = 300, VY = 340, W = 600, H = 800;
  const rows = [];
  for (let i = 0; i < filas; i++) {
    const xb = -420 + (i / (filas - 1)) * (W + 840);                   // dónde toca la hilera el borde inferior
    const buds = [];
    for (let k = 1; k <= 9; k++) {
      const t = Math.pow(k / 9, 1.7);
      const x = VX + (xb - VX) * t, y = VY + (H + 20 - VY) * t;
      if (x < -30 || x > W + 30) continue;
      buds.push({ x, y, s: 2 + t * 15, d: r() * 4, t });
    }
    rows.push({ xb, buds });
  }
  return <svg className={`surcos ${vivo ? 'surcos-vivo' : ''} ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    {rows.map((f, i) => <g key={i}>
      <path d={`M${VX} ${VY} L${f.xb} ${H + 20}`} stroke="currentColor" strokeOpacity={.22} strokeWidth="1" fill="none" />
      {f.buds.map((b, j) => <g key={j} className="surco-brote" style={{ animationDelay: `${b.d}s`, transformOrigin: `${b.x}px ${b.y}px` }} opacity={.35 + b.t * .65}>
        <path d={`M${b.x} ${b.y} v${-b.s * 1.1}`} stroke="#7FD39B" strokeOpacity=".7" strokeWidth={Math.max(.8, b.s / 9)} />
        <circle cx={b.x} cy={b.y - b.s * 1.25} r={b.s * .42} fill={(i + j) % 5 === 0 ? '#E8D49A' : '#C9355A'} />
        <circle cx={b.x} cy={b.y - b.s * 1.25} r={b.s * .17} fill="#7A1228" fillOpacity=".7" />
      </g>)}
    </g>)}
  </svg>;
}
