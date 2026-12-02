/* Araña de Kenny — dibujada según el video de referencia (vista desde arriba, negra sobre fondo claro):
   · cefalotórax pequeño y redondo, con cerdas en su parte trasera; abdomen oval, grande y brillante, detrás;
   · OCHO patas largas y finísimas, de dos segmentos con la rodilla marcada en ángulo (las delanteras se arquean hacia la cabeza,
     las traseras hacia atrás), que se afinan hacia la punta;
   · sombra suave desplazada, y un hilo de seda gris de 1 px que sale de la parte trasera.
   Camina de verdad: cada pata tiene su pie clavado en el suelo y da pasos alternados (cuatro y cuatro) cuando el cuerpo se aleja;
   el cuerpo gira hacia donde va. Marcos en coordenadas locales: +x = hacia la cabeza.
   Interfaz común de criaturas: teletransportar · ir(x,y,dur) · llegada · actualizar(dt) · dibujar(ctx, escala). */
import { rodilla, clamp } from './motor';

const CADERAS = [[4, 3.2], [1.6, 4.2], [-1, 4.2], [-3.6, 3.4]];                       // [x, |y|] en el cefalotórax
const REPOSO = [[50, 40], [18, 62], [-18, 62], [-52, 44]];                              // dónde apoya cada pie (local), patas largas
const L1 = 30, L2 = 40;
const HILO = '#5b5f5c';

export class Arana {
  constructor() {
    this.t = 0; this.p = { x: 0, y: 0 }; this.ang = 0; this.vel = 0; this.dest = null; this.velObj = 0; this.llega = true; this.giro = 0;
    this.hilo = null;                                                                    // punto del mundo al que está atado el hilo (o null)
    this.patas = null; this.grupo = 0; this.cambio = 0; this.alpha = 1; this.asusto = 0;
  }
  /** Coloca a la araña quieta en (x,y) con rumbo `ang` (rad; 0 = hacia la derecha). */
  teletransportar(x, y, ang) { this.p = { x, y }; if (ang !== undefined) this.ang = ang; this.dest = null; this.vel = 0; this.llega = true; this._plantar(); }
  fijar() { /* compatibilidad: ya no cuelga de un ancla */ }
  /** Camina hasta (x,y) en `dur` s (velocidad constante con arranque y frenada suaves). */
  ir(x, y, dur) { const d = Math.hypot(x - this.p.x, y - this.p.y); this.dest = { x, y }; this.velObj = d / Math.max(.3, dur || d / 160); this.llega = false; }
  get llegada() { return this.llega; }
  susto() { this.asusto = .5; }
  _plantar() {
    const c = Math.cos(this.ang), s = Math.sin(this.ang);
    this.patas = [];
    for (let l = -1; l <= 1; l += 2) for (let j = 0; j < 4; j++) {
      const [rx, ry] = REPOSO[j], lx = rx, ly = ry * l;
      this.patas.push({ l, j, x: this.p.x + lx * c - ly * s, y: this.p.y + lx * s + ly * c, de: null, a: null, u: 1, grupo: (j + (l > 0 ? 1 : 0)) % 2 });
    }
  }
  actualizar(dt) {
    this.t += dt; if (!this.patas) this._plantar();
    // rumbo y avance
    if (this.dest) {
      const dx = this.dest.x - this.p.x, dy = this.dest.y - this.p.y, d = Math.hypot(dx, dy);
      if (d < 1.5) { this.dest = null; this.llega = true; }
      else {
        const quiero = Math.atan2(dy, dx); let da = quiero - this.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
        this.giro += (da * 9 - this.giro) * clamp(dt * 10, 0, 1); this.ang += this.giro * dt * .55;
        const alinea = clamp(1 - Math.abs(da) / 1.6, .12, 1), frena = clamp(d / 40, .18, 1);
        const objetivo = this.velObj * alinea * frena; this.vel += (objetivo - this.vel) * clamp(dt * 6, 0, 1);
        const paso = Math.min(this.vel * dt, d); this.p.x += Math.cos(this.ang) * paso; this.p.y += Math.sin(this.ang) * paso;
      }
    } else this.vel += (0 - this.vel) * clamp(dt * 9, 0, 1);
    if (this.asusto > 0) this.asusto -= dt;
    // pasos: un pie se levanta cuando queda lejos de su sitio ideal; solo cuatro patas (un grupo) a la vez
    const c = Math.cos(this.ang), s = Math.sin(this.ang), mov = clamp(this.vel / 120, 0, 1.6), vx = Math.cos(this.ang) * this.vel, vy = Math.sin(this.ang) * this.vel;
    const dur = clamp(.2 - mov * .06, .1, .22);
    this.cambio += dt; if (this.cambio >= dur * 1.15) { this.cambio = 0; this.grupo = 1 - this.grupo; this.fp = (this.fp || 0) + 1; }
    for (const pt of this.patas) {
      const [rx, ry] = REPOSO[pt.j], lx = rx + (pt.j < 2 ? 5 : -2) * mov, ly = ry * pt.l;
      const idx = this.p.x + lx * c - ly * s + vx * dur * 1.1, idy = this.p.y + lx * s + ly * c + vy * dur * 1.1;
      if (pt.a !== null) {
        pt.u += dt / dur; const k = clamp(pt.u, 0, 1), e = k * k * (3 - 2 * k);
        pt.x = pt.de.x + (pt.a.x - pt.de.x) * e; pt.y = pt.de.y + (pt.a.y - pt.de.y) * e; if (pt.u >= 1) pt.a = null;
      } else if (pt.fp !== this.fp && (pt.grupo === this.grupo)) {
        pt.fp = this.fp; const dd = Math.hypot(idx - pt.x, idy - pt.y);
        if (dd > (mov > .05 ? 8 : 9)) { pt.de = { x: pt.x, y: pt.y }; pt.a = { x: idx, y: idy }; pt.u = 0; }
      }
    }
    // reposo: las patas delanteras tantean
    if (mov < .05) { for (const pt of this.patas) if (pt.j === 0 && pt.a === null && Math.sin(this.t * .9 + pt.l * 2) > .985) { const [rx, ry] = REPOSO[0]; pt.de = { x: pt.x, y: pt.y }; pt.a = { x: this.p.x + (rx + 3) * c - ry * pt.l * s, y: this.p.y + (rx + 3) * s + ry * pt.l * c }; pt.u = 0; } }
  }
  dibujar(ctx, escala = 1) {
    if (!this.patas) return;
    const { x, y } = this.p, c = Math.cos(this.ang), s = Math.sin(this.ang), k = escala;
    const aLocal = (wx, wy) => { const dx = (wx - x) / k, dy = (wy - y) / k; return { x: dx * c + dy * s, y: -dx * s + dy * c }; };
    ctx.save(); ctx.globalAlpha *= this.alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'miter';
    // hilo: recta tensa desde la parte trasera del abdomen
    if (this.hilo) {
      const bx = x - c * 24 * k, by = y - s * 24 * k;
      ctx.strokeStyle = this.oscuro ? '#c9cfcb' : HILO; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(this.hilo.x, this.hilo.y); ctx.stroke();
    }
    if (this.oscuro) { ctx.shadowColor = 'rgba(240,226,170,.8)'; ctx.shadowBlur = 4.5; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; } else { ctx.shadowColor = 'rgba(20,24,22,.32)'; ctx.shadowBlur = 3.5; ctx.shadowOffsetX = 2.2 * k; ctx.shadowOffsetY = 3.4 * k; }
    ctx.translate(x, y); ctx.rotate(this.ang); ctx.scale(k, k);
    // patas
    ctx.strokeStyle = '#0b0c0b';
    for (const pt of this.patas) {
      const h = { x: CADERAS[pt.j][0], y: CADERAS[pt.j][1] * pt.l }, f = aLocal(pt.x, pt.y);
      const A = rodilla(h, f, L1, L2, 1), B = rodilla(h, f, L1, L2, -1), dentroA = A, dentroB = B;
      const ad = pt.j < 2 ? 1 : -1, K = ((dentroA.x - dentroB.x) * ad >= 0) ? dentroA : dentroB;       // delanteras: rodilla hacia la cabeza; traseras: hacia atrás
      const P = K.pie;
      // afinado: cada segmento es un trapecio que se estrecha hacia la punta; el segundo se arquea un poco hacia afuera
      const afina = (A, B, w0, w1, arq) => {
        const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, mx = (A.x + B.x) / 2 + nx * arq * pt.l, my = (A.y + B.y) / 2 + ny * arq * pt.l;
        ctx.beginPath(); ctx.moveTo(A.x + nx * w0 / 2, A.y + ny * w0 / 2); ctx.quadraticCurveTo(mx + nx * (w0 + w1) / 4, my + ny * (w0 + w1) / 4, B.x + nx * w1 / 2, B.y + ny * w1 / 2);
        ctx.lineTo(B.x - nx * w1 / 2, B.y - ny * w1 / 2); ctx.quadraticCurveTo(mx - nx * (w0 + w1) / 4, my - ny * (w0 + w1) / 4, A.x - nx * w0 / 2, A.y - ny * w0 / 2); ctx.closePath(); ctx.fill();
      };
      ctx.fillStyle = '#0b0c0b'; afina(h, K, 2.4, 1.5, 0); afina(K, P, 1.5, .55, -4);
      const dx = P.x - K.x, dy = P.y - K.y, dl = Math.hypot(dx, dy) || 1; afina(P, { x: P.x + dx / dl * 4, y: P.y + dy / dl * 4 }, .55, .25, 0);
    }
    ctx.shadowColor = 'transparent';
    // abdomen: oval brillante, detrás
    const ab = ctx.createRadialGradient(-14, -3.4, .8, -12, 0, 12); ab.addColorStop(0, '#6b6f6c'); ab.addColorStop(.22, '#1e201f'); ab.addColorStop(1, '#050605');
    ctx.fillStyle = ab; ctx.beginPath(); ctx.ellipse(-12, 0, 12, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-14, -3.4, 3.4, 1.9, -.35, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(-10.5, 3.2, 4.4, 1.4, .3, 0, 7); ctx.fill();
    // cefalotórax con cerdas atrás
    ctx.strokeStyle = '#0b0c0b'; ctx.lineWidth = .8;
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * .32, r0 = 3.4, r1 = 7.6 + (i % 2) * 1.6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0 + 1, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1 + 1, Math.sin(a) * r1); ctx.stroke(); }
    const ce = ctx.createRadialGradient(-.8, -1.8, .4, 1, 0, 7); ce.addColorStop(0, '#4a4d4b'); ce.addColorStop(.45, '#151615'); ce.addColorStop(1, '#040504');
    ctx.fillStyle = ce; ctx.beginPath(); ctx.arc(1.5, 0, 6.4, 0, 7); ctx.fill();
    ctx.restore();
  }
}
