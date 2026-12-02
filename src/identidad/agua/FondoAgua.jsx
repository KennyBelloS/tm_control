/* Fondo del inicio de sesión: ondas lentas y partículas de luz con LOS MISMOS verdes del degradado original (no añade otros colores).
   Las bandas se dibujan con transparencia sobre el fondo, el cursor deja una ondulación suave y las partículas se apartan de él.
   Ligero (un canvas, 30 fps), se pausa si la pestaña no se ve y, con «reducir movimiento», queda como un solo fotograma. */
import { useEffect, useRef } from 'react';

const leer = (n, por) => { try { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || por; } catch { return por; } };
const rgb = h => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(h); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [22, 101, 52]; };

export default function FondoAgua() {
  const cv = useRef(null);
  useEffect(() => {
    const c = cv.current; if (!c) return undefined;
    const ctx = c.getContext('2d'), claro = rgb(leer('--primary-light', '#2A8F4E')), oscuro = rgb(leer('--primary-dark', '#115A2B'));
    const reducir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, d = 1, raf = 0, last = 0, t = 0, vivo = true; const cur = { x: -999, y: -999, vx: 0, vy: 0, px: -999, py: -999 };
    const rip = [], gota = (x, y, r, dur) => { if (rip.length < 14) rip.push({ x, y, r, dur, t0: t }); };
    const parts = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6, v: .006 + Math.random() * .016, f: Math.random() * 6, a: .3 + Math.random() * .4 }));
    const ond = [
      { y: .30, a: 26, l: 560, v: .20, c: claro, al: .26 }, { y: .46, a: 38, l: 760, v: -.14, c: oscuro, al: .34 },
      { y: .62, a: 30, l: 640, v: .17, c: claro, al: .28 }, { y: .78, a: 44, l: 900, v: -.10, c: oscuro, al: .42 }, { y: .92, a: 26, l: 520, v: .24, c: claro, al: .26 },
    ];
    const medir = () => { d = Math.min(2, window.devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    const alt = (o, x) => o.y * H + Math.sin(x / o.l * Math.PI * 2 + t * o.v * 2) * o.a + Math.sin(x / (o.l * .43) * Math.PI * 2 - t * o.v * 3.1) * o.a * .35
      + (cur.x > -900 ? Math.exp(-Math.pow((x - cur.x) / 130, 2)) * Math.exp(-Math.abs(o.y * H - cur.y) / 150) * Math.sin(t * 3 - x / 30) * 11 : 0);
    const dibujar = () => {
      ctx.clearRect(0, 0, W, H);
      for (const o of ond) {
        ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, alt(o, x)); ctx.lineTo(W, H); ctx.closePath();
        const g = ctx.createLinearGradient(0, o.y * H - o.a, 0, o.y * H + 220); g.addColorStop(0, `rgba(${o.c[0]},${o.c[1]},${o.c[2]},${o.al})`); g.addColorStop(1, `rgba(${o.c[0]},${o.c[1]},${o.c[2]},0)`); ctx.fillStyle = g; ctx.fill();
        ctx.beginPath(); for (let x = 0; x <= W + 12; x += 12) { const y = alt(o, x); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = `rgba(255,255,255,${Math.min(.55, o.al * 1.1)})`; ctx.lineWidth = 1.6; ctx.stroke();      // cresta de luz
      }
      for (let i = 0; i < 3; i++) {                                                  // luz que se mueve bajo el agua
        const cx = W * (.2 + .3 * i + .12 * Math.sin(t * .23 + i * 2)), cy = H * (.3 + .2 * Math.cos(t * .19 + i)), r = Math.max(W, H) * (.28 + .05 * i);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      for (let i = rip.length - 1; i >= 0; i--) {                                    // anillos de agua donde pasa o toca el cursor
        const o = rip[i], k = (t - o.t0) / o.dur; if (k >= 1) { rip.splice(i, 1); continue; }
        const r = o.r * (1 - Math.pow(1 - k, 2.2)); ctx.lineWidth = 2 * (1 - k) + .6; ctx.strokeStyle = `rgba(255,255,255,${.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, 7); ctx.stroke();
        ctx.lineWidth = 1; ctx.strokeStyle = `rgba(255,255,255,${.22 * (1 - k)})`; ctx.beginPath(); ctx.arc(o.x, o.y, r * .72, 0, 7); ctx.stroke();
      }
      for (const p of parts) { const px = p.x * W, py = p.y * H, flick = .55 + .45 * Math.sin(t * 1.3 + p.f); ctx.fillStyle = `rgba(255,255,255,${p.a * flick})`; ctx.beginPath(); ctx.arc(px, py, p.r, 0, 7); ctx.fill(); }
    };
    const paso = now => {
      if (!vivo) return; raf = requestAnimationFrame(paso); if (document.hidden || now - last < 16) return; const dt = Math.min(.08, (now - last) / 1000); last = now; t += dt;
      for (const p of parts) {
        p.y -= p.v * dt; p.x += Math.sin(t * .4 + p.f) * .004 * dt * 10; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
        const dx = p.x * W - cur.x, dy = p.y * H - cur.y, r2 = dx * dx + dy * dy; if (r2 < 9000) { const k = (1 - r2 / 9000) * dt * .55; p.x += dx / W * k * 3; p.y += dy / H * k * 3; }
      }
      cur.vx *= .9; cur.vy *= .9; dibujar();
    };
    let ultGota = 0;
    const mover = ev => { const r = c.getBoundingClientRect(); cur.x = ev.clientX - r.left; cur.y = ev.clientY - r.top; if (t - ultGota > .28) { ultGota = t; gota(cur.x, cur.y, 130, 1.5); } };
    const toque = ev => { const r = c.getBoundingClientRect(); gota(ev.clientX - r.left, ev.clientY - r.top, 260, 2.2); };
    const fuera = () => { cur.x = cur.y = -999; };
    medir(); dibujar();
    if (!reducir) { raf = requestAnimationFrame(paso); window.addEventListener('pointermove', mover, { passive: true }); window.addEventListener('pointerdown', toque, { passive: true }); window.addEventListener('pointerleave', fuera); }
    window.addEventListener('resize', medir);
    return () => { vivo = false; cancelAnimationFrame(raf); window.removeEventListener('pointermove', mover); window.removeEventListener('pointerdown', toque); window.removeEventListener('pointerleave', fuera); window.removeEventListener('resize', medir); };
  }, []);
  return <canvas ref={cv} className="login-fondo" aria-hidden="true" />;
}
