/* La criatura fuera del Dashboard: vive en todo el lienzo de la pantalla (no estorba: no recibe clics), reposa junto al encabezado y
   reacciona a lo que haces, sin tocar ningún dato:
   · al entrar a una sección aparece (la mariposa llega volando, la araña baja por su hilo, la mantis entra caminando) y se va posando;
   · mariposa: se aparta con un revoloteo si el cursor se le acerca, de vez en cuando recorre la pantalla y, si estás quieto, se asoma cerca del cursor;
   · mantis: su cabeza sigue al cursor, patrulla el borde del encabezado y, si te acercas, extiende las patas delanteras;
   · araña: sube de golpe por el hilo si el cursor pasa cerca y vuelve a bajar despacio.
   Se pausa si la pestaña no se ve; con «reducir movimiento» se queda posada y quieta. */
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useMascota } from '../Mascota';
import { menosMovimiento } from '../../lib/mascotas';
import { crear } from './crear';
import AranaEscena from './AranaEscena';

function CriaturaGenerica() {
  const m = useMascota(), { pathname } = useLocation(), cv = useRef(null), reducir = menosMovimiento();
  const oculta = false, entrada = useRef(0);
  useEffect(() => { entrada.current = performance.now(); }, [pathname]);
  useEffect(() => {
    if (!m || oculta || !cv.current) return undefined;
    const c = cv.current, ctx = c.getContext('2d'), { crit, tipo } = crear(m), esAr = tipo === 'arana', esMa = tipo === 'mantis', esMar = tipo === 'mariposa';
    let W = 0, H = 0, raf = 0, last = performance.now(), vivo = true, t = 0, fase = 'entra', ft = 0, prox = 8 + Math.random() * 6, cd = 0, vistoEntrada = entrada.current;
    const ptr = { x: -999, y: -999, t: performance.now(), mov: 0 };
    const medir = () => { const d = Math.min(1.5, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    medir();
    const chico = () => W < 760, escala = () => (chico() ? .62 : esAr ? .85 : esMa ? .72 : .78);
    const casa = () => ({ x: W - (chico() ? 64 : 188), y: esAr ? 78 : esMa ? 86 : 70 });
    const azar = (a, b) => a + Math.random() * (b - a);
    const entrar = () => {
      const h = casa(); fase = 'entra'; ft = 0; crit.alpha = 1;
      if (esAr) { crit.fijar(h.x, -12); crit.teletransportar(h.x, -4); crit.ir(h.x, h.y + 8, 1.7); }
      else if (esMa) { crit.teletransportar(W + 40, h.y + 6); crit.ir(h.x, h.y, 2.2); }
      else { crit.teletransportar(W + 30, h.y - 60); crit.ir(h.x, h.y, 1.7); }
    };
    entrar(); if (reducir) { const h = casa(); if (esAr) { crit.fijar(h.x, -12); crit.teletransportar(h.x, h.y + 8); } else crit.teletransportar(h.x, h.y); }
    const paso = now => {
      if (!vivo) return; raf = requestAnimationFrame(paso); const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return; t += dt; ft += dt; cd -= dt;
      const h = casa(); if (esAr) crit.fijar(h.x, -12);
      if (entrada.current !== vistoEntrada) { vistoEntrada = entrada.current; entrar(); }                    // nueva sección: la criatura aparece de nuevo
      const cerca = Math.hypot(crit.p.x - ptr.x, crit.p.y - ptr.y), quieto = (now - ptr.t) > 5000;
      if (esMa) crit.mirarA(ptr.x > -900 ? ptr.x : null, ptr.y);
      if (fase === 'entra') { if (crit.llegada && ft > .6) { fase = 'reposo'; ft = 0; prox = azar(7, 13); } }
      else if (fase === 'reposo') {
        if (cerca < (esAr ? 80 : esMa ? 120 : 105) && cd <= 0 && ptr.mov > 40) {                          // reacción al cursor
          cd = 2.2;
          if (esAr) crit.susto(); else if (esMa) crit.atacar(); else { const a = Math.atan2(crit.p.y - ptr.y, crit.p.x - ptr.x); crit.ir(clamp(crit.p.x + Math.cos(a) * 190 + azar(-40, 40), 40, W - 40), clamp(crit.p.y + Math.sin(a) * 120 + azar(0, 50), 70, H - 80), azar(.9, 1.3)); fase = 'huye'; ft = 0; }
        } else if (ft > prox) {
          ft = 0;
          if (esAr) { crit.ir(h.x + azar(-26, 26), h.y + azar(40, 150), 2.4); fase = 'baja'; }
          else if (esMa) { crit.ir(clamp(h.x + azar(-300, 80), 120, W - 60), h.y + azar(-6, 10), 2.6); fase = 'patrulla'; }
          else if (quieto && ptr.x > 0 && Math.random() < .5) { crit.ir(clamp(ptr.x + azar(70, 120), 40, W - 40), clamp(ptr.y - azar(50, 90), 70, H - 80), 1.6); fase = 'asoma'; }
          else { crit.ir(azar(W * .25, W * .85), azar(120, H * .6), azar(1.6, 2.4)); fase = 'recorre'; }
        }
      } else if (fase === 'huye') { if (crit.llegada && ft > .8) { fase = 'reposo'; ft = 0; prox = azar(3, 6); } }
      else if (fase === 'asoma') { if (crit.llegada && ft > 2.2) { crit.ir(h.x, h.y, 1.8); fase = 'vuelve'; ft = 0; } }
      else if (fase === 'recorre') { if (crit.llegada && ft > .6) { crit.ir(azar(W * .3, W * .8), azar(110, H * .55), azar(1.4, 2.2)); fase = 'recorre2'; ft = 0; } }
      else if (fase === 'recorre2') { if (crit.llegada && ft > .5) { crit.ir(h.x, h.y, 1.8); fase = 'vuelve'; ft = 0; } }
      else if (fase === 'patrulla') { if (crit.llegada && ft > 1.6) { crit.ir(h.x, h.y, 2.4); fase = 'vuelve'; ft = 0; } }
      else if (fase === 'baja') { if (crit.llegada && ft > 2.6) { crit.ir(h.x, h.y + 8, 2); fase = 'vuelve'; ft = 0; } }
      else if (fase === 'vuelve') { if (crit.llegada) { fase = 'reposo'; ft = 0; prox = azar(11, 20); } }
      ptr.mov *= .92;
      if (!reducir) crit.actualizar(dt); else crit.actualizar(.0001);
      ctx.clearRect(0, 0, W, H);
      if (esAr) crit.dibujar(ctx, escala()); else if (esMa) crit.dibujar(ctx, escala(), 8); else crit.dibujar(ctx, escala(), fase === 'reposo' ? 0 : 26);
    };
    const mover = e => { ptr.mov += Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) * (ptr.x > -900 ? 1 : 0); ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); };
    const fuera = () => { ptr.x = ptr.y = -999; };
    raf = requestAnimationFrame(paso);
    if (!reducir) { window.addEventListener('pointermove', mover, { passive: true }); document.addEventListener('pointerleave', fuera); }
    window.addEventListener('resize', medir);
    return () => { vivo = false; cancelAnimationFrame(raf); window.removeEventListener('pointermove', mover); document.removeEventListener('pointerleave', fuera); window.removeEventListener('resize', medir); };
  }, [m?.mascota, m?.variante, oculta, reducir]);
  if (!m || oculta) return null;
  return <canvas ref={cv} className="criatura-borde" aria-hidden="true" />;
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** La araña tiene su propia escena (coreografía del video); mariposa y mantis usan el motor general. */
export default function CriaturaBorde() {
  const m = useMascota(), { pathname } = useLocation();
  if (!m || pathname === '/') return null;                    // el Dashboard va limpio: sin criaturas (en el resto de secciones sí, discretas)
  return m.mascota === 'arana' ? <AranaEscena /> : <CriaturaGenerica />;
}
