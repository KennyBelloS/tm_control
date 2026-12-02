/* Utilidades de movimiento: curvas, easing y un resorte amortiguado (acelera, sobrepasa un poco y se asienta). */
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const suave = t => t * t * t * (t * (t * 6 - 15) + 10);                 // smootherstep: arranque y frenado sin tirones
export const entraSale = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const bezier2 = (a, c, b, t) => ({ x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Resorte 1D: v' = k(objetivo - x) - c·v. zeta<1 → leve rebote. */
export class Resorte {
  constructor(x = 0, k = 90, zeta = .62) { this.x = x; this.v = 0; this.k = k; this.c = 2 * zeta * Math.sqrt(k); }
  paso(objetivo, dt) { const n = Math.ceil(dt / .008); const h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.k * (objetivo - this.x) - this.c * this.v) * h; this.x += this.v * h; } return this.x; }
}
/** Cinemática inversa de dos huesos (patas): da la rodilla para llegar de la cadera al pie. */
export function rodilla(h, f, l1, l2, lado = 1) {
  let dx = f.x - h.x, dy = f.y - h.y, d = Math.hypot(dx, dy); const dm = Math.min(d, l1 + l2 - .001); if (d < 1e-3) d = 1e-3;
  const a = (l1 * l1 - l2 * l2 + dm * dm) / (2 * dm), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / d, uy = dy / d;
  return { x: h.x + ux * a - uy * hh * lado, y: h.y + uy * a + ux * hh * lado, pie: { x: h.x + ux * dm, y: h.y + uy * dm } };
}
