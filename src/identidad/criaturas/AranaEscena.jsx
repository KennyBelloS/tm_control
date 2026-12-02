/* Escena de la araña de Kenny (vive en todo el lienzo, sin recibir clics). Sigue la coreografía del video de referencia:
   · reposa en la esquina superior del «escenario» (el panel del Turno actual) —medio escondida tras el borde, de donde sale al entrar—;
   · de vez en cuando cruza caminando por el borde de arriba hasta la esquina contraria;
   · al ELEGIR una hora del turno (pedirTrae): sube por el borde hasta la esquina más lejana, lanza un hilo recto hasta la miniatura elegida, la IZA por el
     hilo tenso hasta el escenario (la miniatura crece al subir), envuelve el escenario en una red de seda, el contenido cambia con un fundido, la red se
     desvanece y la araña vuelve a caminar hasta la esquina contraria.
   No toca datos: solo anima una copia visual de la miniatura; el cambio real lo ejecuta el callback del componente. Con «reducir movimiento» no se registra
   (el cambio es directo) y la araña queda quieta en su esquina. */
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Arana } from './arana';
import { menosMovimiento } from '../../lib/mascotas';

let manejador = null;
/** Devuelve true si la araña se encarga de llevar `chip` al `escenario` y llamar a `alLlegar` en el momento del cambio. */
export function pedirTrae(chip, escenario, alLlegar) { return manejador ? manejador(chip, escenario, alLlegar) : false; }

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), easeOut = t => 1 - Math.pow(1 - t, 3);

function dibujarRed(ctx, R, prog, alfa) {
  const cx = R.left + R.width / 2, cy = R.top + R.height / 2, rx = R.width / 2 - 4, ry = R.height / 2 - 4, N = 16, anillos = 6;
  ctx.save(); ctx.globalAlpha = alfa; ctx.strokeStyle = 'rgba(238,243,239,.85)'; ctx.lineWidth = 1; ctx.lineCap = 'round';
  const nR = Math.ceil(N * clamp(prog / .5, 0, 1));
  for (let i = 0; i < nR; i++) { const a = i / N * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); ctx.stroke(); }
  const nA = Math.ceil(anillos * clamp((prog - .35) / .65, 0, 1));
  for (let r = 1; r <= nA; r++) { const k = r / anillos; ctx.beginPath(); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, a2 = (i + .5) / N * Math.PI * 2, px = cx + Math.cos(a) * rx * k, py = cy + Math.sin(a) * ry * k; if (i === 0) ctx.moveTo(px, py); else ctx.quadraticCurveTo(cx + Math.cos(a2) * rx * k * .94, cy + Math.sin(a2) * ry * k * .94, px, py); } ctx.stroke(); }
  ctx.restore();
}

export default function AranaEscena() {
  const cv = useRef(null), { pathname } = useLocation(), reducir = menosMovimiento();
  useEffect(() => {
    const c = cv.current; if (!c) return undefined;
    const ctx = c.getContext('2d'), ar = new Arana(); let W = 0, H = 0, raf = 0, last = performance.now(), vivo = true, t = 0, fase = 'entra', ft = 0, prox = 9, lado = 1, trae = null, ptr = { x: -999, y: -999, mov: 0 };
    const medir = () => { const d = Math.min(1.5, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    medir();
    const esc = () => (window.__tmEscenario && window.__tmEscenario.isConnected ? window.__tmEscenario : document.querySelector('[data-escenario]'));
    const escala = () => (W < 760 ? .5 : .66);
    // esquinas del borde superior del escenario (o del borde de la ventana si no hay escenario en pantalla)
    const esquinas = () => {
      const e = esc(), r = e?.getBoundingClientRect();
      if (r && r.bottom > 60 && r.top < H - 40) { const y = clamp(r.top - 2, 8, H - 40); return { izq: { x: clamp(r.left + 6, 6, W - 6), y }, der: { x: clamp(r.right - 6, 6, W - 6), y }, rect: r }; }
      return { izq: { x: 14, y: 76 }, der: { x: W - 14, y: 76 }, rect: null };
    };
    const iniciar = () => { const q = esquinas(), o = lado > 0 ? q.der : q.izq; ar.teletransportar(o.x + 40 * lado, o.y - 46, lado > 0 ? .75 * Math.PI : .25 * Math.PI); ar.ir(o.x, o.y + 2, 1.3); fase = 'entra'; ft = 0; };
    iniciar();
    if (reducir) { const q = esquinas(); ar.teletransportar(q.der.x - 4, q.der.y + 4, .8 * Math.PI); ar.actualizar(.01); }

    const empezarTrae = (chip, escenario, alLlegar) => {
      if (reducir || trae || !chip?.isConnected || !escenario?.isConnected) return false;
      window.__tmEscenario = escenario;
      const rc0 = chip.getBoundingClientRect(), re0 = escenario.getBoundingClientRect();
      if (re0.top < 70 || re0.top > H - 160 || rc0.bottom < 0 || rc0.top > H) scrollTo({ top: Math.max(0, scrollY + re0.top - 100), behavior: 'smooth' });
      const ghost = chip.cloneNode(true); ghost.removeAttribute('id'); ghost.setAttribute('aria-hidden', 'true'); ghost.tabIndex = -1;
      Object.assign(ghost.style, { position: 'fixed', margin: 0, pointerEvents: 'none', zIndex: 36, transformOrigin: '50% 50%', opacity: 0, boxShadow: '0 10px 30px rgba(10,30,20,.28)' });
      document.body.appendChild(ghost);
      trae = { chip, escenario, alLlegar, ghost, paso: 'espera', pt: 0, tip: null, red: 0, redAlfa: 1, avisado: false };
      fase = 'trae'; ft = 0; return true;
    };
    manejador = reducir ? null : empezarTrae;

    const paso = now => {
      if (!vivo) return; raf = requestAnimationFrame(paso); const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return; t += dt; ft += dt;
      { const e = esc(), r = e?.getBoundingClientRect(); ar.oscuro = !!r && ar.p.x > r.left - 4 && ar.p.x < r.right + 4 && ar.p.y > r.top - 40 && ar.p.y < r.bottom; }
      const q = esquinas(), propia = lado > 0 ? q.der : q.izq, otra = lado > 0 ? q.izq : q.der;
      if (fase === 'entra') { if (ar.llegada && ft > .5) { fase = 'reposo'; ft = 0; prox = 24 + Math.random() * 18; } }
      else if (fase === 'reposo') {
        if (!reducir && ft > prox) { ar.ir(otra.x, otra.y + 2, clamp(Math.abs(otra.x - ar.p.x) / 150, 2, 7)); fase = 'cruza'; ft = 0; }
        else if (Math.hypot(ar.p.x - ptr.x, ar.p.y - ptr.y) < 90 && ptr.mov > 60) { ar.ir(otra.x, otra.y + 2, clamp(Math.abs(otra.x - ar.p.x) / 260, 1.2, 4)); fase = 'cruza'; ft = 0; }
        else if (!ar.dest) { ar.teletransportar(ar.p.x + (propia.x - ar.p.x) * .1, ar.p.y + (propia.y + 2 - ar.p.y) * .1); }
      } else if (fase === 'cruza') { if (ar.llegada) { lado = -lado; fase = 'reposo'; ft = 0; prox = 30 + Math.random() * 25; } else if (ft > .2) ar.dest = { x: otra.x, y: otra.y + 2 }; }
      else if (fase === 'trae' && trae) {
        const T = trae, rc = T.chip.getBoundingClientRect(), re = T.escenario.getBoundingClientRect(), cc = { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }, ce = { x: re.left + re.width / 2, y: re.top + re.height / 2 };
        const lejos = (cc.x < ce.x ? { x: re.right - 8, y: re.top - 2 } : { x: re.left + 8, y: re.top - 2 });
        T.pt += dt;
        if (T.paso === 'espera') { if (T.pt > .45) { ar.ir(lejos.x, lejos.y + 2, clamp(Math.hypot(lejos.x - ar.p.x, lejos.y - ar.p.y) / 220, .8, 2.6)); T.paso = 'va'; T.pt = 0; } }
        else if (T.paso === 'va') { if (ar.llegada || T.pt > 3.2) { T.paso = 'lanza'; T.pt = 0; } else if (T.pt > .2) ar.dest = { x: lejos.x, y: lejos.y + 2 }; }
        else if (T.paso === 'lanza') {                                               // el hilo sale recto hacia la miniatura
          const k = easeOut(clamp(T.pt / .38, 0, 1)); ar.ang += (Math.atan2(cc.y - ar.p.y, cc.x - ar.p.x) - ar.ang) * clamp(dt * 10, 0, 1);
          ar.hilo = { x: ar.p.x + (cc.x - ar.p.x) * k, y: ar.p.y + (cc.y - ar.p.y) * k }; if (T.pt > .5) { T.paso = 'iza'; T.pt = 0; }
        } else if (T.paso === 'iza') {                                               // la miniatura sube por el hilo tenso y crece
          const D = 1.15, k = ease(clamp(T.pt / D, 0, 1)), sx = clamp(re.width * .55 / rc.width, 1, 7), s = 1 + (sx - 1) * k * k, gx = cc.x + (ce.x - cc.x) * k, gy = cc.y + (ce.y - cc.y) * k;
          Object.assign(T.ghost.style, { left: rc.left + 'px', top: rc.top + 'px', width: rc.width + 'px', height: rc.height + 'px', opacity: 1, transform: `translate(${gx - cc.x}px, ${gy - cc.y}px) scale(${s})` });
          T.chip.style.opacity = '.35'; ar.hilo = { x: gx, y: gy }; ar.ang += (Math.atan2(gy - ar.p.y, gx - ar.p.x) - ar.ang) * clamp(dt * 8, 0, 1);
          if (T.pt > D) { T.paso = 'red'; T.pt = 0; }
        } else if (T.paso === 'red') {                                               // la red de seda envuelve el contenido viejo; en el cierre, cambio con fundido
          T.red = clamp(T.pt / .7, 0, 1); ar.hilo = { x: ce.x, y: ce.y };
          if (T.pt > .62 && !T.avisado) { T.avisado = true; try { T.alLlegar?.(); } catch { /* el cambio lo hace el componente */ } T.ghost.style.transition = 'opacity .3s'; T.ghost.style.opacity = 0; T.chip.style.opacity = ''; }
          if (T.pt > .9) { T.paso = 'sale'; T.pt = 0; ar.hilo = null; }
        } else if (T.paso === 'sale') {
          T.redAlfa = 1 - clamp(T.pt / .7, 0, 1); if (T.pt > .75) { T.ghost.remove(); const o2 = (lejos.x > ce.x ? { x: re.left + 8, y: re.top - 2 } : { x: re.right - 8, y: re.top - 2 }); lado = o2.x > ce.x ? 1 : -1; ar.ir(o2.x, o2.y + 2, 2.4); fase = 'cruza'; ft = 0; trae = null; }
        }
        if (trae) { ctx.clearRect(0, 0, W, H); if (T.paso === 'red' || T.paso === 'sale') dibujarRed(ctx, re, T.red, T.paso === 'sale' ? T.redAlfa : 1); ar.actualizar(dt); ar.dibujar(ctx, escala()); ptr.mov *= .92; return; }
      }
      ptr.mov *= .92; ar.actualizar(reducir ? .0001 : dt);
      ctx.clearRect(0, 0, W, H); ar.dibujar(ctx, escala());
    };
    const mover = e => { ptr.mov += Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) * (ptr.x > -900 ? 1 : 0); ptr.x = e.clientX; ptr.y = e.clientY; };
    raf = requestAnimationFrame(paso);
    if (!reducir) window.addEventListener('pointermove', mover, { passive: true });
    window.addEventListener('resize', medir);
    return () => { vivo = false; cancelAnimationFrame(raf); manejador = null; if (trae) { trae.ghost.remove(); trae.chip.style.opacity = ''; trae.alLlegar?.(); } window.removeEventListener('pointermove', mover); window.removeEventListener('resize', medir); };
  }, [pathname, reducir]);
  return <canvas ref={cv} className="criatura-borde" aria-hidden="true" />;
}
