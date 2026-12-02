/* Mariposa: dibujo en canvas con alas de dos pares (anterior y posterior con cola), venas, borde con motas, polvo dorado y
   un aleteo en perspectiva (las alas se pliegan hacia el cuerpo, con retardo entre pares). Vuela en curvas con resorte. */
import { Resorte, bezier2, dist, suave, clamp } from './motor';
export const PALETAS = {
  luisa: { a: '#F7A1B4', b: '#9B1B38', c: '#5A0D1F', oro: '#F6D88A', mota: '#FFF3DA' },
  alejandro: { a: '#8BE3A8', b: '#0F5A33', c: '#06301B', oro: '#F6D88A', mota: '#EFFFF4' },
  ingeniero: { a: '#C9ECCD', b: '#1F7A44', c: '#0B3A20', oro: '#F6D88A', mota: '#F3FFF5' },
  formador: { a: '#F7DE8A', b: '#B26E10', c: '#5C3506', oro: '#1F7A44', mota: '#FFF8E0' },
};
const ALA_ANT = [[-2, -3], [-18, -36, -46, -30, -48, -10], [-49, 3, -26, 7, -3, 3]];
const ALA_POS = [[-3, 3], [-27, 4, -40, 18, -32, 34], [-27, 47, -10, 36, -3, 12]];
const trazo = (ctx, p) => { ctx.beginPath(); ctx.moveTo(...p[0]); for (let i = 1; i < p.length; i++) ctx.bezierCurveTo(...p[i]); ctx.closePath(); };

export class Mariposa {
  constructor(variante = 'luisa') {
    this.pal = PALETAS[variante] || PALETAS.luisa; this.t = 0; this.fase = Math.random() * 6; this.vuelo = false;
    this.p = { x: 0, y: 0 }; this.xs = new Resorte(0, 70, .55); this.ys = new Resorte(0, 70, .55); this.ini = this.fin = this.ctl = this.p; this.dur = 1; this.u = 1; this.signo = 1; this.rot = new Resorte(0, 60, .5); this.abre = 1; this.levanta = 0;
  }
  teletransportar(x, y) { this.p = { x, y }; this.xs.x = x; this.ys.x = y; this.xs.v = this.ys.v = 0; this.ini = this.fin = this.ctl = { x, y }; this.u = 1; this.vuelo = false; }
  ir(x, y, dur) {
    this.ini = { x: this.xs.x, y: this.ys.x }; this.fin = { x, y }; const d = dist(this.ini, this.fin); this.signo *= -1;
    const mx = (this.ini.x + x) / 2, my = (this.ini.y + y) / 2, nx = -(y - this.ini.y) / (d || 1), ny = (x - this.ini.x) / (d || 1), arco = Math.min(120, d * .28) * this.signo - 14;
    this.ctl = { x: mx + nx * arco, y: my + ny * arco - Math.min(40, d * .12) }; this.dur = dur || clamp(d / 380, .55, 1.5); this.u = 0; this.vuelo = true;
  }
  get llegada() { return !this.vuelo; }
  actualizar(dt) {
    this.t += dt;
    let obj = this.fin;
    if (this.vuelo) { this.u = Math.min(1, this.u + dt / this.dur); obj = bezier2(this.ini, this.ctl, this.fin, suave(this.u)); if (this.u >= 1 && dist(this.p, this.fin) < 3) this.vuelo = false; }
    const bob = this.vuelo ? Math.sin(this.t * 13) * 2.6 * Math.sin(Math.PI * clamp(this.u, 0, 1)) : Math.sin(this.t * 1.6) * 1.1;
    this.p = { x: this.xs.paso(obj.x, dt), y: this.ys.paso(obj.y + bob, dt) };
    const vx = this.xs.v; this.inclina = this.rot.paso(clamp(vx * .0035, -.55, .55), dt);
    const hz = this.vuelo ? 9.2 : (Math.sin(this.t * .55) > .6 ? 3.4 : .25);        // en reposo casi no aletea: abre y cierra de vez en cuando
    this.fase += dt * hz * Math.PI * 2;
    const alto = this.vuelo ? 1 : .35 + .65 * suave(clamp((Math.sin(this.t * .55) - .2) / .8, 0, 1)); this.abre += (alto - this.abre) * clamp(dt * 8, 0, 1);
  }
  dibujar(ctx, escala = 1, sombraY = 0) {
    const { x, y } = this.p, pal = this.pal;
    if (sombraY) { const k = clamp(1 - Math.abs(sombraY) / 140, .25, 1); ctx.save(); ctx.translate(x, y + sombraY); ctx.scale(1, .26); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 30 * escala); g.addColorStop(0, `rgba(10,26,16,${.28 * k})`); g.addColorStop(1, 'rgba(10,26,16,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 30 * escala, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(x, y); ctx.rotate(this.inclina || 0); ctx.scale(escala, escala);
    const flap = Math.cos(this.fase), wAnt = (this.vuelo ? .16 + .84 * Math.abs(flap) : .18 + .82 * this.abre * (.9 + .1 * flap)), wPos = this.vuelo ? .16 + .84 * Math.abs(Math.cos(this.fase - .5)) : wAnt, luz = this.vuelo ? .88 + .12 * Math.abs(flap) : 1;
    for (const lado of [-1, 1]) {
      ctx.save(); ctx.scale(lado, 1);
      this.ala(ctx, ALA_POS, wPos, pal, luz, 1); this.ala(ctx, ALA_ANT, wAnt, pal, luz, 0);
      ctx.restore();
    }
    // cuerpo
    const cu = ctx.createLinearGradient(-3, 0, 3, 0); cu.addColorStop(0, '#1A0F0C'); cu.addColorStop(.5, '#4A3028'); cu.addColorStop(1, '#150B09');
    ctx.fillStyle = cu; ctx.beginPath(); ctx.ellipse(0, 4, 2.6, 15, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -6, 3.6, 5.2, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0, -13, 2.7, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(246,216,138,.35)'; ctx.lineWidth = .7; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-2.2, 1 + i * 3); ctx.lineTo(2.2, 1 + i * 3); ctx.stroke(); }
    ctx.strokeStyle = '#2A1A14'; ctx.lineWidth = 1; ctx.lineCap = 'round';
    for (const l of [-1, 1]) { ctx.beginPath(); ctx.moveTo(l * 1.2, -15); ctx.bezierCurveTo(l * 5, -24, l * 10, -26, l * 13, -23 + Math.sin(this.t * 3 + l) * .8); ctx.stroke(); ctx.fillStyle = pal.oro; ctx.beginPath(); ctx.arc(l * 13, -23 + Math.sin(this.t * 3 + l) * .8, 1.5, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  ala(ctx, forma, w, pal, luz, atras) {
    ctx.save(); ctx.scale(w, 1); ctx.transform(1, 0, atras ? .0 : 0, 1, 0, 0);
    const g = ctx.createRadialGradient(-6, 2, 1, -14, 4, 56); g.addColorStop(0, pal.a); g.addColorStop(.55, pal.b); g.addColorStop(1, pal.c);
    trazo(ctx, forma); ctx.fillStyle = g; ctx.globalAlpha = atras ? .96 : 1; ctx.fill(); ctx.globalAlpha = 1;
    ctx.save(); trazo(ctx, forma); ctx.clip();
    ctx.strokeStyle = 'rgba(20,8,8,.32)'; ctx.lineWidth = .8; const o = atras ? [3, 3] : [-3, -2]; for (let i = 0; i < 6; i++) { const a = (atras ? .15 : -.9) + i * (atras ? .22 : .2); ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.quadraticCurveTo(-18 * Math.cos(a) - 6, -16 * Math.sin(a) * (atras ? -1 : 1) + 3, -58 * Math.cos(a), -48 * Math.sin(a) * (atras ? -1 : 1) + (atras ? 20 : -8)); ctx.stroke(); }
    const brillo = ctx.createLinearGradient(-4, -6, -40, 14); brillo.addColorStop(0, 'rgba(255,255,255,.34)'); brillo.addColorStop(.5, 'rgba(255,255,255,0)'); ctx.fillStyle = brillo; ctx.fillRect(-60, -50, 60, 100);
    ctx.fillStyle = pal.mota; ctx.globalAlpha = .9; const puntos = atras ? [[-27, 30, 2.1], [-20, 36, 1.7], [-12, 38, 1.4]] : [[-44, -16, 2.2], [-40, -25, 1.8], [-33, -31, 1.6], [-45, -6, 1.8], [-42, 2, 1.4]]; for (const [px, py, r] of puntos) { ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = .55; ctx.fillStyle = pal.oro; ctx.beginPath(); ctx.ellipse(atras ? -15 : -26, atras ? 17 : -9, atras ? 4 : 6, atras ? 3 : 4.5, -.4, 0, 7); ctx.fill(); ctx.restore();
    ctx.globalAlpha = 1; trazo(ctx, forma); ctx.strokeStyle = `rgba(28,12,10,${.8 * luz})`; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }
}
