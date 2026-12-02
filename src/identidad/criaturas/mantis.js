/* Mantis religiosa vista desde arriba (el personaje de Alejandro). Cuerpo largo con el protórax estirado, cabeza triangular con ojos
   compuestos que MIRAN hacia el cursor, dos antenas articuladas que se mecen con la inercia, patas delanteras raptoras (plegadas como
   «rezando», con espinas) que se extienden para agarrar, y cuatro patas de caminar con cinemática inversa en marcha alterna.
   Camina con velocidad suavizada y giros con resorte; se asienta sin deslizar. Misma interfaz que Mariposa y Arana. */
import { Resorte, rodilla, dist, clamp } from './motor';
const VERDE = { luz: '#B7E27A', medio: '#5FA83E', oscuro: '#25562A', negro: '#102414', oro: '#E8D49A', ojo: '#F0C25A', pupila: '#1B1307' };

export class Mantis {
  constructor() {
    this.t = 0; this.p = { x: 0, y: 0 }; this.v = { x: 0, y: 0 }; this.meta = null; this.rot = new Resorte(0, 30, .75); this.rotObj = 0; this.fase = 0; this.mov = 0;
    this.agarra = new Resorte(0, 70, .55); this.agarraObj = 0; this.golpe = 0; this.mira = new Resorte(0, 55, .6); this.mirando = null; this.vuelo = false; this.vmax = 150; this.espera = 0;
    this.ant = [0, 1].map(() => [0, 1, 2, 3].map(() => ({ a: 0, v: 0 }))); this.giroV = 0; this.pies = null; this.alpha = 1;
  }
  teletransportar(x, y) { this.p = { x, y }; this.v = { x: 0, y: 0 }; this.meta = null; this.vuelo = false; this.pies = null; }
  ir(x, y, dur) { this.meta = { x, y }; this.vuelo = true; this.vmax = dur ? clamp(dist(this.p, { x, y }) / dur * 1.15, 70, 260) : 150; }
  get llegada() { return !this.vuelo; }
  agarrar(si) { this.agarraObj = si ? 1 : 0; }
  atacar() { this.golpe = 1; }
  mirarA(x, y) { this.mirando = x == null ? null : { x, y }; }
  actualizar(dt) {
    this.t += dt; let vel = 0;
    if (this.meta) {
      const dx = this.meta.x - this.p.x, dy = this.meta.y - this.p.y, d = Math.hypot(dx, dy);
      if (d < 2.5 && Math.hypot(this.v.x, this.v.y) < 12) { this.meta = null; this.vuelo = false; this.v = { x: 0, y: 0 }; }
      else {
        const quiero = Math.min(this.vmax, d * 3.2), ux = dx / (d || 1), uy = dy / (d || 1), gx = ux * quiero, gy = uy * quiero, k = 1 - Math.exp(-dt * 5);
        this.v.x += (gx - this.v.x) * k; this.v.y += (gy - this.v.y) * k;
        if (d > 14) this.rotObj = Math.atan2(ux, -uy);                                   // la cabeza apunta hacia donde camina
      }
    }
    this.p.x += this.v.x * dt; this.p.y += this.v.y * dt; vel = Math.hypot(this.v.x, this.v.y);
    let dr = this.rotObj - this.rot.x; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); const antes = this.rot.x; this.rot.paso(this.rot.x + dr, dt); this.giroV = (this.rot.x - antes) / Math.max(dt, 1e-3);
    this.mov += (clamp(vel / 120, 0, 1) - this.mov) * clamp(dt * 8, 0, 1); this.fase += dt * (1.2 + this.mov * 9.5) * (vel > 4 ? 1 : .3);
    this.agarra.paso(this.agarraObj, dt); this.golpe = Math.max(0, this.golpe - dt * 2.6);
    // mirada: hacia el punto indicado (en el mundo) respecto del cuerpo; si no hay, recorre el entorno despacio
    let objMira = Math.sin(this.t * .5) * .22 + Math.sin(this.t * 1.3) * .06;
    if (this.mirando) { let a = Math.atan2(this.mirando.x - this.p.x, -(this.mirando.y - this.p.y)) - this.rot.x; a = Math.atan2(Math.sin(a), Math.cos(a)); objMira = clamp(a, -.75, .75); }
    this.mira.paso(objMira, dt);
    // antenas: cada segmento sigue al anterior con retardo e inercia (giro del cuerpo y paso)
    for (let l = 0; l < 2; l++) { let prev = this.mira.x * .4; for (let i = 0; i < 4; i++) { const s = this.ant[l][i], objA = prev * .55 + (l ? 1 : -1) * (.5 - i * .1) + Math.sin(this.t * 1.7 + l * 2 + i * .8) * .09 * (i + 1) - this.giroV * .03 * (i + 1) * 0.5; s.v += (60 * (objA - s.a) - 7 * s.v) * dt; s.a += s.v * dt; prev = s.a; } }
  }
  dibujar(ctx, escala = 1, sombraY = 0) {
    const { x, y } = this.p, C = VERDE, t = this.t, mov = this.mov, ag = this.agarra.x, sw = Math.sin(this.fase);
    if (sombraY) { ctx.save(); ctx.translate(x, y + sombraY); ctx.scale(1, .3); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 34 * escala); g.addColorStop(0, 'rgba(8,24,14,.3)'); g.addColorStop(1, 'rgba(8,24,14,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 34 * escala, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.globalAlpha *= this.alpha; ctx.translate(x, y); ctx.rotate(this.rot.x); ctx.scale(escala, escala); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // sombra suave sobre la superficie
    ctx.save(); ctx.translate(3, 4); ctx.fillStyle = 'rgba(6,20,10,.22)'; ctx.beginPath(); ctx.ellipse(0, 12, 8, 32, 0, 0, 7); ctx.fill(); ctx.restore();
    // patas de caminar (medias y traseras): dos huesos, marcha alterna
    const patas = [[2.8, 4, 1, 18, 3], [2.6, 11, 0, 15.5, 19]];
    for (let lado = -1; lado <= 1; lado += 2) patas.forEach(([cx, cy, par, rx, ry], j) => {
      const ciclo = this.fase + (par + (lado > 0 ? 1 : 0)) * Math.PI, pas = mov, cad = { x: lado * cx, y: cy };
      const pie = { x: lado * (rx + Math.sin(ciclo) * 1.4 * pas), y: ry + Math.cos(ciclo) * 6 * pas - (Math.sin(ciclo) > 0 ? 2.6 * pas : 0) + Math.sin(t * 1.3 + j + lado) * .35 * (1 - pas) };
      const k = rodilla(cad, pie, 12.5, 14, -lado);
      ctx.strokeStyle = C.negro; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cad.x, cad.y); ctx.lineTo(k.x, k.y); ctx.lineTo(k.pie.x, k.pie.y); ctx.stroke();
      ctx.strokeStyle = C.medio; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cad.x, cad.y); ctx.lineTo(k.x, k.y); ctx.lineTo(k.pie.x, k.pie.y); ctx.stroke();
      ctx.fillStyle = C.oro; ctx.beginPath(); ctx.arc(k.x, k.y, 1.1, 0, 7); ctx.fill();
    });
    // abdomen + alas plegadas (hoja con venas)
    const ab = ctx.createLinearGradient(-8, 0, 8, 0); ab.addColorStop(0, C.oscuro); ab.addColorStop(.45, C.luz); ab.addColorStop(.6, C.medio); ab.addColorStop(1, C.oscuro);
    ctx.fillStyle = ab; ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(10, 12, 10.5, 30, 2.4, 47); ctx.lineTo(0, 49.5); ctx.lineTo(-2.4, 47); ctx.bezierCurveTo(-10.5, 30, -10, 12, 0, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(16,36,20,.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(10, 12, 10.5, 30, 2.4, 47); ctx.lineTo(-2.4, 47); ctx.bezierCurveTo(-10.5, 30, -10, 12, 0, 6); ctx.clip();
    ctx.strokeStyle = 'rgba(16,36,20,.35)'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, 48); ctx.stroke();
    for (let i = 0; i < 9; i++) { const yy = 11 + i * 4.4; ctx.beginPath(); ctx.moveTo(0, yy); ctx.quadraticCurveTo(5, yy + 2.2, 9.6, yy + 7.5); ctx.moveTo(0, yy); ctx.quadraticCurveTo(-5, yy + 2.2, -9.6, yy + 7.5); ctx.stroke(); }
    const br = ctx.createLinearGradient(-8, 8, 4, 30); br.addColorStop(0, 'rgba(255,255,255,.32)'); br.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = br; ctx.fillRect(-12, 6, 24, 44); ctx.restore();
    ctx.strokeStyle = 'rgba(232,212,154,.8)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-6.7, 18); ctx.bezierCurveTo(-8.4, 28, -6, 40, -2.4, 47); ctx.stroke();
    ctx.strokeStyle = C.negro; ctx.lineWidth = 1.2; for (const l of [-1, 1]) { ctx.beginPath(); ctx.moveTo(l * 1.3, 48); ctx.lineTo(l * 2.4, 54 + Math.sin(t * 2 + l) * .5); ctx.stroke(); }    // cercos
    // meso y metatórax
    const mt = ctx.createLinearGradient(-4, 0, 4, 0); mt.addColorStop(0, C.oscuro); mt.addColorStop(.5, C.luz); mt.addColorStop(1, C.oscuro); ctx.fillStyle = mt; ctx.beginPath(); ctx.ellipse(0, 4, 3.9, 6.3, 0, 0, 7); ctx.fill();
    // protórax largo (el cuello de la mantis) con collar dorado
    const pr = ctx.createLinearGradient(-2.4, 0, 2.4, 0); pr.addColorStop(0, C.oscuro); pr.addColorStop(.5, C.luz); pr.addColorStop(1, C.oscuro); ctx.fillStyle = pr; ctx.beginPath(); ctx.moveTo(-3.3, -4); ctx.lineTo(-2.1, -22.5); ctx.lineTo(2.1, -22.5); ctx.lineTo(3.3, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.oro; ctx.beginPath(); ctx.ellipse(0, -7.2, 4.3, 1.3, 0, 0, 7); ctx.fill();
    // patas delanteras raptoras: plegadas («rezando») ↔ extendidas para agarrar; pequeño golpe al atacar
    const ext = clamp(ag + this.golpe * .9, 0, 1.15);
    for (let lado = -1; lado <= 1; lado += 2) {
      const cad = { x: lado * 2.8, y: -9 }, mano = { x: lado * (3.2 + ext * 2.2 + Math.sin(t * 1.1 + lado) * .4 * (1 - ext)), y: -17 - ext * 19 + Math.sin(t * 1.6 + lado) * .5 * (1 - ext) };
      const k = rodilla(cad, mano, 15.5, 13.5, lado);
      ctx.strokeStyle = C.negro; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cad.x, cad.y); ctx.lineTo(k.x, k.y); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.pie.x, k.pie.y); ctx.stroke();
      ctx.strokeStyle = C.medio; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cad.x, cad.y); ctx.lineTo(k.x, k.y); ctx.stroke(); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.pie.x, k.pie.y); ctx.stroke();
      ctx.fillStyle = C.negro; for (let i = 1; i <= 4; i++) { const u = i / 5, sx = k.x + (k.pie.x - k.x) * u, sy = k.y + (k.pie.y - k.y) * u, nx = -lado; ctx.beginPath(); ctx.moveTo(sx, sy - 1); ctx.lineTo(sx + nx * 2.4, sy + 1.4); ctx.lineTo(sx, sy + 1.6); ctx.fill(); }   // espinas de la tibia
      ctx.fillStyle = C.oro; ctx.beginPath(); ctx.arc(k.x, k.y, 1.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(k.pie.x, k.pie.y, 1.1, 0, 7); ctx.fill();
    }
    // cabeza: gira sobre el cuello hacia donde mira
    ctx.save(); ctx.translate(0, -23.5); ctx.rotate(this.mira.x * .85); ctx.scale(.88, .88);
    const cb = ctx.createLinearGradient(-6, 0, 6, 0); cb.addColorStop(0, C.oscuro); cb.addColorStop(.5, C.luz); cb.addColorStop(1, C.oscuro);
    ctx.fillStyle = cb; ctx.beginPath(); ctx.moveTo(-3.4, 1); ctx.lineTo(-6.6, -4.6); ctx.quadraticCurveTo(-5.2, -9, 0, -11.4); ctx.quadraticCurveTo(5.2, -9, 6.6, -4.6); ctx.lineTo(3.4, 1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(16,36,20,.6)'; ctx.lineWidth = .8; ctx.stroke();
    // ojos compuestos (se desplazan con la mirada)
    for (const l of [-1, 1]) {
      const ex = l * 5.2, ey = -5.2, eg = ctx.createRadialGradient(ex - l * .8, ey - 1.6, .5, ex, ey, 4.6); eg.addColorStop(0, '#FFF0B8'); eg.addColorStop(.4, C.ojo); eg.addColorStop(1, '#5A3A0C');
      ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(ex, ey, 2.4, 4.3, l * -.28, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(16,36,20,.7)'; ctx.lineWidth = .7; ctx.stroke();
      const px = ex + clamp(this.mira.x * 3, -1.2, 1.2) * .4, parp = Math.sin(t * .9) > .985 ? .25 : 1; ctx.fillStyle = C.pupila; ctx.beginPath(); ctx.ellipse(px, ey - .2, 1.15, 1.8 * parp, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(px - .5, ey - 1.1, .5, 0, 7); ctx.fill();
    }
    ctx.fillStyle = C.negro; ctx.beginPath(); ctx.ellipse(0, -10, 1.4, .9, 0, 0, 7); ctx.fill(); for (const l of [-1, 1]) { ctx.strokeStyle = C.negro; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(l * .8, -10.4); ctx.lineTo(l * 1.5, -12.6); ctx.stroke(); }
    // antenas articuladas (cuatro segmentos con inercia)
    for (let l = 0; l < 2; l++) { const side = l ? 1 : -1; let ax = side * 1.6, ay = -10.6, ang = 0; ctx.strokeStyle = C.negro; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(ax, ay);
      for (let i = 0; i < 4; i++) { ang = this.ant[l][i].a; const len = 7.2 - i * .7; ax += Math.sin(ang) * len; ay -= Math.cos(ang) * len * 1; ctx.lineTo(ax, ay); } ctx.stroke(); ctx.fillStyle = C.oro; ctx.beginPath(); ctx.arc(ax, ay, .9, 0, 7); ctx.fill(); }
    ctx.restore(); ctx.restore();
  }
}
