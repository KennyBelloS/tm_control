/* La cara del Turno Actual: cambia de humor con el % de cumplimiento, con LOS MISMOS umbrales de siempre
   (≥100 meta alcanzada · ≥60 vamos bien · ≥30 a mitad de camino · menos: falta bastante). Ya no es un emoji: es una cara dibujada con la app,
   cuyos ojos, cejas y boca se transforman con resortes al cambiar de estado. Parpadea, mira hacia el cursor y, si el estado MEJORA, se sorprende un instante.
   No calcula nada: recibe el porcentaje que ya calcula el Dashboard. */
import { useEffect, useRef } from 'react';

export const estadoCara = pct => (pct >= 100 ? 'alegre' : pct >= 60 ? 'contento' : pct >= 30 ? 'neutral' : 'preocupada');
const ORDEN = { preocupada: 0, neutral: 1, contento: 2, alegre: 3 };
//          boca   abre   cejaY  cejaÁng  ojo   arco  rubor  sudor  brillo
const P = {
  alegre:    { boca: 1,    abre: .6,  cy: -2.4, ca: -4, ojo: .95, arco: .6,  rubor: .85, sudor: 0, brillo: 1 },
  contento:  { boca: .62,  abre: 0,   cy: -.4,  ca: -2, ojo: 1,   arco: .12, rubor: .35, sudor: 0, brillo: 0 },
  neutral:   { boca: -.04, abre: 0,   cy: .8,   ca: 9,  ojo: .78, arco: 0,   rubor: 0,   sudor: 0, brillo: 0 },     // concentrada: cejas hacia adentro, mirada fija
  preocupada:{ boca: -.7,  abre: 0,   cy: -1.2, ca: -15, ojo: 1,  arco: 0,   rubor: 0,   sudor: 1, brillo: 0 },
};
const SORPRESA = { boca: 0, abre: 1.1, cy: -4, ca: -2, ojo: 1.2, arco: 0, rubor: .2, sudor: 0, brillo: 0 };
const TEXTO = { alegre: 'contenta: meta alcanzada', contento: 'contenta: vamos bien', neutral: 'concentrada: a mitad de camino', preocupada: 'preocupada: falta bastante para la meta' };

export default function CaraTurno({ pct = 0, size = 38, className = '' }) {
  const estado = estadoCara(Number(pct) || 0), svg = useRef(null), obj = useRef({ ...P[estado] }), cur = useRef({ ...P[estado] }), previo = useRef(estado), sorp = useRef(0), mira = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (previo.current !== estado) { if (ORDEN[estado] > ORDEN[previo.current]) sorp.current = .62; previo.current = estado; }
    obj.current = { ...P[estado] };
  }, [estado]);
  useEffect(() => {
    const s = svg.current; if (!s) return undefined;
    const q = id => s.querySelector(id), ojoI = q('.cr-ojoI'), ojoD = q('.cr-ojoD'), pupI = q('.cr-pupI'), pupD = q('.cr-pupD'), cejaI = q('.cr-cejaI'), cejaD = q('.cr-cejaD'), boca = q('.cr-boca'), dentro = q('.cr-dentro'),
      rubI = q('.cr-rubI'), rubD = q('.cr-rubD'), sudor = q('.cr-sudor'), brillo = q('.cr-brillo'), parpI = q('.cr-parpI'), parpD = q('.cr-parpD');
    const reducir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, sucia = true, parpPrev = 0, ultimoPinte = 0, last = performance.now(), t = 0, sig = 2 + Math.random() * 3, parp = 0, blink = 0, visible = true, vivo = true;
    const pinta = () => {
      const c = cur.current, k = Math.min(1, Math.max(0, c.ojo)), arco = c.arco;
      const ry = Math.max(.6, 3.7 * k * (1 - arco * .55) * (1 - parp)), cyOjo = 20.5 + arco * 1.2;
      for (const [o, p, par, x] of [[ojoI, pupI, parpI, 17], [ojoD, pupD, parpD, 31]]) {
        o.setAttribute('cx', x); o.setAttribute('cy', cyOjo); o.setAttribute('rx', 3.3); o.setAttribute('ry', ry);
        p.setAttribute('cx', x + mira.current.x * 1.5); p.setAttribute('cy', cyOjo + mira.current.y * 1.1); p.setAttribute('r', Math.min(2.2, ry * .72 + .15));
        par.setAttribute('opacity', arco > .05 ? Math.min(1, arco * 1.6) : 0); par.setAttribute('d', `M${x - 3.8} ${cyOjo + 1.2} Q${x} ${cyOjo - 3.4 - arco * 1.2} ${x + 3.8} ${cyOjo + 1.2}`);
      }
      const ci = [[17, -1], [31, 1]];
      cejaI.setAttribute('d', `M${12.8} ${14.6 + c.cy - c.ca * .09} L${21.2} ${14.6 + c.cy + c.ca * .09}`); cejaD.setAttribute('d', `M${26.8} ${14.6 + c.cy + c.ca * .09} L${35.2} ${14.6 + c.cy - c.ca * .09}`);
      void ci;
      const ym = 30.2 - c.abre * .8, curva = c.boca * 5.2, ab = c.abre * 6.2, xI = 16.5 - c.abre * 1.5, xD = 31.5 + c.abre * 1.5;
      if (c.abre > .12) { boca.setAttribute('d', `M${xI} ${ym} Q24 ${ym + curva} ${xD} ${ym} Q24 ${ym + ab + curva * .5} ${xI} ${ym} Z`); boca.setAttribute('fill', '#5B1020'); dentro.setAttribute('opacity', Math.min(1, c.abre)); }
      else { boca.setAttribute('d', `M${xI} ${ym + (c.boca < 0 ? 1 : 0)} Q24 ${ym + curva + (c.boca < 0 ? 1 : 0)} ${xD} ${ym + (c.boca < 0 ? 1 : 0)}`); boca.setAttribute('fill', 'none'); dentro.setAttribute('opacity', 0); }
      rubI.setAttribute('opacity', c.rubor * .6); rubD.setAttribute('opacity', c.rubor * .6); sudor.setAttribute('opacity', c.sudor * (.65 + .35 * Math.sin(t * 2.4)));
      sudor.setAttribute('transform', `translate(0 ${(Math.sin(t * 1.6) + 1) * .9})`); brillo.setAttribute('opacity', c.brillo * (.55 + .45 * Math.sin(t * 5)));
    };
    const paso = now => {
      if (!vivo) return; raf = requestAnimationFrame(paso); const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden || !visible) return; t += dt;
      const o = sorp.current > 0 ? SORPRESA : obj.current; if (sorp.current > 0) sorp.current = Math.max(0, sorp.current - dt);
      const kk = 1 - Math.exp(-dt * (sorp.current > 0 ? 18 : 8)); let mov = 0;
      for (const n of Object.keys(o)) { const d = o[n] - cur.current[n]; cur.current[n] += d * kk; mov += Math.abs(d); }
      sig -= dt; if (sig < 0 && blink <= 0) { blink = .17; sig = 2.4 + Math.random() * 4; }
      if (blink > 0) { blink = Math.max(0, blink - dt); parp = Math.sin(Math.PI * (1 - blink / .17)); } else parp = 0;
      const c = cur.current, parpAntes = parpPrev; parpPrev = parp;
      const mueve = mov > .0008 || blink > 0 || parp !== parpAntes || sucia, vivoAhora = mueve || c.sudor > .02 || c.brillo > .02;
      if (!vivoAhora || now - ultimoPinte < (mueve ? 32 : 80)) return;      // solo el destello de la cara feliz: ~12 cuadros por segundo                    // quieta: no se repinta; en movimiento, ~30 cuadros por segundo
      ultimoPinte = now; sucia = false; pinta();
    };
    const mover = e => { sucia = true; const r = s.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 220); mira.current = { x: dx / d * f, y: dy / d * f }; };
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => { visible = es[0]?.isIntersecting !== false; }) : null; io?.observe(s);
    cur.current = { ...P[previo.current] }; pinta();
    if (!reducir) { raf = requestAnimationFrame(paso); window.addEventListener('pointermove', mover, { passive: true }); }
    return () => { vivo = false; cancelAnimationFrame(raf); window.removeEventListener('pointermove', mover); io?.disconnect(); };
  }, []);
  return <svg ref={svg} className={`cara-turno cara-${estado} ${className}`} width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={`Cara del turno, ${TEXTO[estado]}`} style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id="cr-cara" cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="#FFF1BF" /><stop offset=".55" stopColor="#F4C85A" /><stop offset="1" stopColor="#C9932B" /></radialGradient>
        <clipPath id="cr-disco"><circle cx="24" cy="24" r="21" /></clipPath>
      </defs>
      <circle cx="24" cy="24.8" r="21.5" fill="rgba(0,0,0,.22)" />
      <circle cx="24" cy="24" r="21" fill="url(#cr-cara)" stroke="#0F3D22" strokeWidth="1.6" />
      <path d="M8 16 Q14 6 26 6.4" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.6" strokeLinecap="round" clipPath="url(#cr-disco)" />
      <ellipse className="cr-rubI" cx="11.5" cy="27.5" rx="3.4" ry="2.1" fill="#C0392B" opacity="0" /><ellipse className="cr-rubD" cx="36.5" cy="27.5" rx="3.4" ry="2.1" fill="#C0392B" opacity="0" />
      <ellipse className="cr-ojoI" fill="#fff" stroke="#0F3D22" strokeWidth=".9" /><ellipse className="cr-ojoD" fill="#fff" stroke="#0F3D22" strokeWidth=".9" />
      <circle className="cr-pupI" fill="#0F3D22" /><circle className="cr-pupD" fill="#0F3D22" />
      <path className="cr-parpI" fill="none" stroke="#0F3D22" strokeWidth="1.7" strokeLinecap="round" opacity="0" /><path className="cr-parpD" fill="none" stroke="#0F3D22" strokeWidth="1.7" strokeLinecap="round" opacity="0" />
      <path className="cr-cejaI" fill="none" stroke="#5B3A06" strokeWidth="1.9" strokeLinecap="round" /><path className="cr-cejaD" fill="none" stroke="#5B3A06" strokeWidth="1.9" strokeLinecap="round" />
      <path className="cr-boca" stroke="#5B1020" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" /><ellipse className="cr-dentro" cx="24" cy="33" rx="3.2" ry="1.4" fill="#E0566B" opacity="0" />
      <path className="cr-sudor" d="M39.5 11 q-2.4 3.6 0 5.2 q2.4 -1.6 0 -5.2z" fill="#7CC7F0" stroke="#2C7FB0" strokeWidth=".6" opacity="0" />
      <g className="cr-brillo" opacity="0" fill="#fff"><path d="M42 5 l.9 2.4 2.4 .9 -2.4 .9 -.9 2.4 -.9 -2.4 -2.4 -.9 2.4 -.9z" /><path d="M5.5 33 l.6 1.6 1.6 .6 -1.6 .6 -.6 1.6 -.6 -1.6 -1.6 -.6 1.6 -.6z" /></g>
    </svg>;
}
