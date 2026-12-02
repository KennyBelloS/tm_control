/* Escena del inicio de sesión (v2): una colina con viento, un ramo de rosas elaboradas (cada rosa se pinta por capas de pétalos), pasto en tres capas que se aparta del cursor, flores, semillas
   que flotan, hojas que caen, pájaros que cruzan y una persona con cámara. Reconstruye el COMPORTAMIENTO del video de referencia (Godly ·
   portafolio con colina): la persona espera con la cámara, la sube al ojo, dispara (destello que ilumina la colina), la baja, la deja colgar de la
   correa y la vuelve a tomar. Al hacer clic aparece el logo de la empresa: la persona camina hasta él, se voltea, le toma la foto (sale una
   instantánea) y el logo brilla; luego vuelve a su sitio. Todo el arte es propio (vectorial, en canvas), sobre el verde de la app.
   Con «reducir movimiento» se dibuja un solo cuadro. */
import { useEffect, useRef } from 'react';
import logoUrl from '../../assets/logo-icon.png';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, suave = k => k * k * (3 - 2 * k);
const sem = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const POSES = { espera: { a1: .38, bend: 1.5, cuelga: 0, cab: 0 }, ojo: { a1: 1.12, bend: 1.98, cuelga: 0, cab: .16 }, cuelga: { a1: .1, bend: .12, cuelga: 1, cab: .03 } };
const mezcla = (p, q, k) => ({ a1: lerp(p.a1, q.a1, k), bend: lerp(p.bend, q.bend, k), cuelga: lerp(p.cuelga, q.cuelga, k), cab: lerp(p.cab, q.cab, k) });

export default function EscenaColina() {
  const cv = useRef(null);
  useEffect(() => {
    const c = cv.current; if (!c) return undefined;
    const ctx = c.getContext('2d'), reducir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, raf = 0, last = 0, t = 0, vivo = true, S = 1, basC = .8, chico = false;
    let capas = [], flores = [], rosas = [], destellos = [], corazones = [], semillas = [], caidas = [], pajaros = [], caras = [], fotos = [];
    let flash = 0, fase = 'espera', ft = 0, dur = 5, mira = 0, objetivo = null, espera = 0, sxv = 1, dir = 1, andar = 0, tPaj = 20;
    const P = { x: 0, home: 0 }, arb = { x: 0, base: 0, alto: 0 }, ptr = { x: -999, y: -999 };
    const crest = u => basC - .26 * Math.pow(clamp(Math.abs(u - .42) / .58, 0, 1), 1.5), crestB = u => crest(u) - .11 + .025 * Math.sin(u * 7 + 1);
    const alto = x => H * crest(x / W);
    const viento = (x, tt) => Math.sin(tt * 1.5 + x * .021) * .55 + Math.max(0, Math.sin(tt * .45 - x * .0032)) ** 3 * 1.1;

    const medir = () => {
      const d = Math.min(1.5, window.devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      S = clamp(H / 400, .72, 1.25); chico = W < 720; basC = chico ? .93 : .8;
      P.home = chico ? W * .13 : W * .27; if (fase === 'espera' || !P.x) P.x = P.home; arb.x = chico ? W * .72 : W * .84; arb.base = H * crest(arb.x / W) + 6; arb.alto = H * (chico ? .56 : .72);
      const r = sem(7); capas = [[], [], []]; flores = [];
      [[4.2, 6, 14, 0], [2.7, 9, 22, 1], [3.3, 14, 34, 2]].forEach(([gap, h0, h1, L]) => {
        for (let x = -6; x < W + 6; x += gap) {
          const xx = x + r() * gap, tono = r(), y = H * (L === 0 ? crestB(xx / W) : crest(xx / W)) + (L === 0 ? 0 : r() * 5), hh = (h0 + r() * (h1 - h0)) * S, dorado = L === 2 && r() < .05;
          capas[L].push({ x: xx, y, h: hh, f: r() * 6, col: dorado ? '#E2BE5C' : `hsl(${94 + tono * 36}, ${40 + tono * 24}%, ${L === 0 ? 20 + tono * 9 : L === 1 ? 27 + tono * 16 : 38 + tono * 26}%)`, w: L === 2 ? 1.4 : L === 1 ? 1.6 : 1.9 });
        }
      });
      for (let i = 0; i < (chico ? 14 : 34); i++) { const x = r() * W; flores.push({ x, y: alto(x) + 3 + r() * 6, h: (16 + r() * 18) * S, f: r() * 6, col: r() < .5 ? '#F6E7A8' : r() < .5 ? '#FFFFFF' : '#E8B54A' }); }
    };

    /* ——— rosas: cada una se pinta una vez por capas de pétalos (sprite) y luego se mece ——— */
    const PAL = [['#FFD2DF', '#F7879F'.replace('9F','B0'), '#E04C7C', '#8E1F48'], ['#FFC8D8', '#F37AA2', '#D93D6D', '#82183F'], ['#FFDDE6', '#F9A0BC', '#E8588A', '#9B2A55'], ['#FFC2D3', '#F2709A', '#D23868', '#7A1539']];
    const sprites = [];
    const petalo = (g, ang, dist, w, h, col, abre) => {                                                          // un pétalo: base oscura, cuerpo rosa, labio claro; proyecta sombra sobre el anterior
      g.save(); g.rotate(ang); g.translate(0, -dist);
      g.shadowColor = col[3] + 'DD'; g.shadowBlur = h * .35; g.shadowOffsetY = h * .12;
      const gr = g.createLinearGradient(0, h * .55, 0, -h * 1.0); gr.addColorStop(0, col[3]); gr.addColorStop(.28, col[2]); gr.addColorStop(.7, col[1]); gr.addColorStop(1, abre ? col[0] : col[1]);
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, h * .55); g.bezierCurveTo(-w * .95, h * .4, -w * 1.15, -h * .5, -w * .4, -h * .88); g.quadraticCurveTo(0, -h * 1.05, w * .4, -h * .88); g.bezierCurveTo(w * 1.15, -h * .5, w * .95, h * .4, 0, h * .55); g.closePath(); g.fill();
      g.shadowColor = 'transparent'; g.strokeStyle = col[3] + '88'; g.lineWidth = Math.max(1, h * .025); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = h * .07; g.lineCap = 'round'; g.beginPath(); g.moveTo(-w * .5, -h * .82); g.quadraticCurveTo(0, -h * 1.0, w * .5, -h * .82); g.stroke();     // labio con luz
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = h * .05; g.beginPath(); g.moveTo(-w * .7, -h * .3); g.quadraticCurveTo(-w * .75, -h * .6, -w * .45, -h * .78); g.stroke();
      g.strokeStyle = col[3] + '44'; g.lineWidth = h * .03; for (const f of [-.35, 0, .35]) { g.beginPath(); g.moveTo(w * f * .5, h * .3); g.quadraticCurveTo(w * f * .9, -h * .3, w * f * .8, -h * .7); g.stroke(); }     // nervaduras
      g.restore();
    };
    const hacerRosa = k => {
      const N = 320, cv2 = document.createElement('canvas'); cv2.width = cv2.height = N; const g = cv2.getContext('2d'), col = PAL[k % PAL.length], R = N * .46, rr = sem(41 + k * 11);
      g.translate(N / 2, N / 2);
      const sh = g.createRadialGradient(0, 0, R * .3, 0, 0, R * 1.0); sh.addColorStop(0, col[3]); sh.addColorStop(1, col[3] + 'AA'); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, R * .98, 0, 7); g.fill();
      const rings = [[.56, .5, .56, 6, true], [.43, .42, .47, 6, true], [.31, .34, .38, 5, false], [.2, .26, .3, 4, false], [.1, .19, .22, 3, false]];
      rings.forEach(([d, w, h, n, ab], j) => { const off = rr() * 6.28; for (let i = 0; i < n; i++) petalo(g, off + i / n * 6.283 + (rr() - .5) * .25, R * d, R * w * (.95 + rr() * .1), R * h, col, ab); });
      g.fillStyle = col[3]; g.beginPath(); g.arc(0, 0, R * .05, 0, 7); g.fill();
      const br = g.createRadialGradient(-R * .35, -R * .4, 0, -R * .35, -R * .4, R * .8); br.addColorStop(0, 'rgba(255,255,255,.35)'); br.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = br; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
      return cv2;
    };
    const hoja = (x, y, L, ang, col) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); const g = ctx.createLinearGradient(0, 0, L, 0); g.addColorStop(0, '#1E5A33'); g.addColorStop(1, col); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(L * .3, -L * .3, L * .75, -L * .26, L, 0); ctx.bezierCurveTo(L * .75, L * .26, L * .3, L * .3, 0, 0); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L * .05, 0); ctx.lineTo(L * .9, 0); ctx.stroke(); ctx.restore(); };
    const lazo = (x, y, sz, ang) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      const col = ctx.createLinearGradient(0, -sz, 0, sz); col.addColorStop(0, '#FFE9F0'); col.addColorStop(.5, '#FBB6CB'); col.addColorStop(1, '#EE7FA3');
      ctx.fillStyle = col; ctx.strokeStyle = 'rgba(170,60,100,.5)'; ctx.lineWidth = 1.2;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(s * sz * .55, -sz * 1.25, s * sz * 1.9, -sz * 1.1, s * sz * 1.75, .1 * sz); ctx.bezierCurveTo(s * sz * 1.9, sz * 1.0, s * sz * .6, sz * 1.1, 0, 0); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(s * sz * .5, -sz * .55); ctx.quadraticCurveTo(s * sz * 1.2, -sz * .8, s * sz * 1.5, -sz * .35); ctx.stroke(); ctx.strokeStyle = 'rgba(170,60,100,.5)'; ctx.lineWidth = 1.2; }
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, sz * .1); ctx.quadraticCurveTo(s * sz * .6, sz * 1.2 + Math.sin(t * 2 + s) * 2, s * sz * 1.2, sz * 2.4); ctx.lineTo(s * sz * .75, sz * 2.25); ctx.lineTo(s * sz * .5, sz * 2.55); ctx.quadraticCurveTo(s * sz * .15, sz * 1.2, 0, sz * .3); ctx.fill(); ctx.stroke(); }
      const k = ctx.createRadialGradient(-sz * .1, -sz * .1, 0, 0, 0, sz * .5); k.addColorStop(0, '#FFD3E0'); k.addColorStop(1, '#E56B93'); ctx.fillStyle = k; ctx.beginPath(); ctx.ellipse(0, 0, sz * .42, sz * .5, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); };
    const estrella = (x, y, r, a) => { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a; ctx.fillStyle = '#FFF3C4'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * .12, -r * .12, r, 0); ctx.quadraticCurveTo(r * .12, r * .12, 0, r); ctx.quadraticCurveTo(-r * .12, r * .12, -r, 0); ctx.quadraticCurveTo(-r * .12, -r * .12, 0, -r); ctx.fill(); ctx.restore(); };
    const corazon = (x, y, r, col, a) => { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + r * .9); ctx.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .7, y - r * 1.3, x, y - r * .5); ctx.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r * .9); ctx.fill(); ctx.restore(); };
    // disposición del ramo en cúpula (unidades de R): dx, dy, tamaño, paleta
    const RAMO = [[-1.0, -3.35, .85, 1], [1.0, -3.35, .85, 2], [0, -3.0, 1.0, 0], [-1.9, -2.5, 1.0, 1], [1.9, -2.5, 1.0, 2], [0, -1.55, 1.1, 3], [-3.45, -1.4, .95, 2], [3.45, -1.4, .95, 0], [-1.8, -.65, 1.05, 0], [1.8, -.65, 1.05, 1], [-3.1, .05, .8, 3], [3.1, .05, .8, 1]];
    function ramo() {
      if (!sprites.length) for (let k = 0; k < 4; k++) sprites.push(hacerRosa(k));
      const { x, base, alto: A } = arb, v = viento(x, t), R = A * .09, giro = v * .008, cx = x + Math.sin(giro) * A * .4, topY = base - A * .34;
      const pos = RAMO.map(([dx, dy, tam, col], i) => { const bob = Math.sin(t * 1.1 + i) * 1.4 * S, ex = Math.sin(giro) * (A * .25 - dy * R) + Math.sin(t * .9 + i * 1.7) * 1.2 * S; return { x: cx + dx * R * 1.02 + ex, y: topY + dy * R + bob, r: R * tam, col, ang: Math.sin(t * .7 + i) * .05 + dx * .04, i }; });
      ctx.save(); ctx.lineCap = 'round';
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + 8 * S, base + 4, A * .22, 6 * S, 0, 0, 7); ctx.fill();
      const atar = [cx, topY + 1.55 * R];
      for (let i = 0; i < 6; i++) { ctx.strokeStyle = '#2C7443'; ctx.lineWidth = 3.4 * S; ctx.beginPath(); ctx.moveTo(x + (i - 2.5) * 3 * S, base + 2); ctx.quadraticCurveTo(x + (i - 2.5) * 2 * S, base - A * .2, atar[0] + (i - 2.5) * 3 * S, atar[1]); ctx.stroke(); }
      // hojas grandes y brillantes que sobresalen bajo las rosas, como en un ramo de florería
      for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, a = s > 0 ? -.35 - k * .28 : Math.PI + .35 + k * .28, L = R * (3.3 - k * .3); hoja(cx + s * R * (1.0 + k * .45), topY + (1.5 - k * .15) * R, L, (s > 0 ? .25 : Math.PI - .25) - s * k * .22 + Math.sin(t * 1.2 + i) * .04, i % 3 ? '#58A85F' : '#3F9553'); }
      for (let i = 0; i < 4; i++) { const a = -2.4 + i * .5; hoja(cx + Math.cos(a) * R * 3.2, topY - R * .6 + Math.sin(a) * R * 2.6, R * 2, a + Math.PI * .5 * 0, '#4E9B57'); }
      pos.sort((a, b) => a.y - b.y);
      for (const p of pos) { const d = p.r * 2.4; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.shadowColor = 'rgba(70,0,30,.4)'; ctx.shadowBlur = 8 * S; ctx.shadowOffsetY = 3 * S; ctx.drawImage(sprites[p.col], -d / 2, -d / 2, d, d); ctx.restore(); }
      lazo(atar[0], atar[1], R * 1.15, giro * 2);
      ctx.restore();
      if (!destellos.length) for (let i = 0; i < 18; i++) destellos.push({ a: Math.random() * 6.28, d: 1.3 + Math.random() * 3.4, f: Math.random() * 6, r: .5 + Math.random() * 1, y: Math.random(), oro: i % 3 === 0 });
      for (const d of destellos) { const tw = .5 + .5 * Math.sin(t * 2.4 + d.f), px = cx + Math.cos(d.a) * d.d * R * 1.3, py = topY - R * 1.2 + Math.sin(d.a) * d.d * R * .9 - d.y * R;
        if (d.oro) { ctx.save(); ctx.translate(px, py); ctx.rotate(t + d.f); ctx.fillStyle = '#F5C548'; ctx.globalAlpha = .55 + .4 * tw; ctx.fillRect(-1.5 * S, -3 * S, 3 * S, 6 * S); ctx.restore(); } else estrella(px, py, (4 + 7 * d.r) * S * tw, tw * .95); }
    }

    const colinas = () => {                                                                                  // colina del fondo (profundidad) y suelo
      ctx.fillStyle = 'rgba(24,92,52,.75)'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, H * crestB(x / W)); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    };
    const suelo = () => {
      const g = ctx.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, '#1F7040'); g.addColorStop(.55, '#124A27'); g.addColorStop(1, '#082614');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, alto(x) + 6); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    };
    const empuje = (x, y) => { const dx = x - ptr.x, dy = y - ptr.y; return Math.exp(-(dx * dx) / 3600 - (dy * dy) / 9000) * Math.sign(dx || 1) * 16 * S; };
    const hierba = L => {
      for (const b of capas[L]) {
        const s = (viento(b.x, t) * .22 + Math.sin(t * 2.2 + b.f) * .06) * b.h + (ptr.x > -900 ? empuje(b.x, b.y - b.h * .5) * (b.h / (24 * S)) : 0) + (fase === 'camina' || fase === 'regresa' ? Math.exp(-Math.pow((b.x - P.x) / 30, 2)) * dir * 4 * S * (L + 1) / 3 : 0);
        ctx.strokeStyle = b.col; ctx.lineWidth = b.w; ctx.beginPath(); ctx.moveTo(b.x, b.y + 4); ctx.quadraticCurveTo(b.x + s * .3, b.y - b.h * .55, b.x + s, b.y - b.h); ctx.stroke();
      }
    };
    const floresDib = () => {
      for (const f of flores) { const s = viento(f.x, t) * .22 * f.h + Math.sin(t * 2 + f.f) * 1.2 + (ptr.x > -900 ? empuje(f.x, f.y - f.h * .5) * .6 : 0); ctx.strokeStyle = '#3F8B50'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(f.x, f.y + 3); ctx.quadraticCurveTo(f.x + s * .3, f.y - f.h * .55, f.x + s, f.y - f.h); ctx.stroke();
        ctx.fillStyle = f.col; ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + t * .1; ctx.moveTo(f.x + s + Math.cos(a) * 3 * S + 1.6 * S, f.y - f.h + Math.sin(a) * 3 * S); ctx.arc(f.x + s + Math.cos(a) * 3 * S, f.y - f.h + Math.sin(a) * 3 * S, 1.6 * S, 0, 7); } ctx.fill(); ctx.fillStyle = '#C98A2A'; ctx.beginPath(); ctx.arc(f.x + s, f.y - f.h, 1.5 * S, 0, 7); ctx.fill(); }
    };

    /* ——— persona ——— */
    function persona(p, caminando) {
      const h = 92 * S, x = P.x, y = alto(x) + 3, U = v => v * h, resp = Math.sin(t * 1.7) * .006, bob = caminando ? Math.abs(Math.sin(andar)) * U(.012) : 0;
      const hombro = [x + (caminando ? U(.012) : 0), y - U(.80 + resp) - bob], cab = [x + p.cab * U(.5) + U(.012), y - U(.915 + resp) - bob], R = U(.062);
      const seg = (ax, ay, ang, l) => [ax + Math.sin(ang) * l, ay + Math.cos(ang) * l];
      ctx.save(); ctx.translate(x, 0); ctx.scale(sxv, 1); ctx.translate(-x, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.fillStyle = 'rgba(0,0,0,.26)'; ctx.beginPath(); ctx.ellipse(x + U(.03), y + 2, U(.2), U(.024), 0, 0, 7); ctx.fill();
      const pierna = (ph, col, col2) => {
        const th = caminando ? .44 * Math.sin(andar + ph) : (ph ? .03 : -.03), sh = caminando ? th - .55 * Math.max(0, Math.sin(andar + ph - .9)) : th, cad = [x, y - U(.47) - bob], rod = seg(cad[0], cad[1], th, U(.235)), tob = seg(rod[0], rod[1], sh, U(.235));
        ctx.strokeStyle = col; ctx.lineWidth = U(.088); ctx.beginPath(); ctx.moveTo(cad[0], cad[1]); ctx.lineTo(rod[0], rod[1]); ctx.stroke(); ctx.lineWidth = U(.072); ctx.beginPath(); ctx.moveTo(rod[0], rod[1]); ctx.lineTo(tob[0], tob[1]); ctx.stroke();
        ctx.strokeStyle = col2; ctx.lineWidth = U(.05); ctx.beginPath(); ctx.moveTo(tob[0] - U(.012), tob[1] - U(.005)); ctx.lineTo(tob[0] + U(.07), tob[1]); ctx.stroke();
      };
      pierna(Math.PI, '#4C7098', '#D8D6CE'); pierna(0, '#6C93B8', '#F2EFE6');
      const gj = ctx.createLinearGradient(x - U(.09), 0, x + U(.09), 0); gj.addColorStop(0, '#E4DCC8'); gj.addColorStop(1, '#BFB59E');
      ctx.fillStyle = gj; ctx.beginPath(); ctx.moveTo(x - U(.078), y - U(.45) - bob); ctx.quadraticCurveTo(x - U(.095), y - U(.65 + resp) - bob, x - U(.066), hombro[1]); ctx.lineTo(x + U(.07), hombro[1]); ctx.quadraticCurveTo(x + U(.09), y - U(.63) - bob, x + U(.074), y - U(.45) - bob); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(80,70,50,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - U(.02), hombro[1] + U(.02)); ctx.lineTo(x - U(.012), y - U(.46)); ctx.stroke();       // cierre de la chaqueta
      ctx.fillStyle = '#EFE9D8'; ctx.beginPath(); ctx.moveTo(x - U(.025), hombro[1]); ctx.lineTo(x + U(.0), hombro[1] + U(.04)); ctx.lineTo(x + U(.03), hombro[1]); ctx.closePath(); ctx.fill();  // cuello de la camisa
      ctx.fillStyle = '#B97B52'; ctx.fillRect(cab[0] - U(.016), y - U(.865 + resp) - bob, U(.032), U(.055));
      // brazos y cámara
      const a1 = p.a1, f = a1 + p.bend, codo = seg(hombro[0], hombro[1], a1, U(.17)), mano = seg(codo[0], codo[1], f, U(.155));
      const cuelga = [hombro[0] + U(.05) + Math.sin(t * 2.2) * U(.012), hombro[1] + U(.2) + Math.cos(t * 2.2) * U(.006)], cam = [lerp(mano[0] + U(.012), cuelga[0], p.cuelga), lerp(mano[1] - U(.004), cuelga[1], p.cuelga)];
      ctx.strokeStyle = '#2B2B2B'; ctx.lineWidth = Math.max(1, U(.012)); ctx.beginPath(); ctx.moveTo(hombro[0] - U(.012), hombro[1] - U(.035)); ctx.quadraticCurveTo(hombro[0] + U(.05), hombro[1] + U(.02), cam[0], cam[1] - U(.012)); ctx.stroke();
      const brazo = (col, o) => { ctx.strokeStyle = col; ctx.lineWidth = U(.056); ctx.beginPath(); ctx.moveTo(hombro[0] + o, hombro[1]); ctx.lineTo(codo[0] + o, codo[1]); ctx.stroke(); ctx.lineWidth = U(.048); ctx.beginPath(); ctx.moveTo(codo[0] + o, codo[1]); ctx.lineTo(mano[0] + o, mano[1]); ctx.stroke(); ctx.fillStyle = '#B97B52'; ctx.beginPath(); ctx.arc(mano[0] + o, mano[1], U(.025), 0, 7); ctx.fill(); };
      brazo('#A89E88', -U(.014)); brazo('#D2C9B2', U(.008));
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.roundRect(cam[0] - U(.036), cam[1] - U(.024), U(.074), U(.048), U(.009)); ctx.fill(); ctx.fillStyle = '#8A949C'; ctx.beginPath(); ctx.roundRect(cam[0] - U(.03), cam[1] - U(.032), U(.02), U(.012), 2); ctx.fill();
      ctx.fillStyle = '#515C66'; ctx.beginPath(); ctx.arc(cam[0] + U(.04), cam[1], U(.016), 0, 7); ctx.fill(); ctx.fillStyle = '#9FB4C4'; ctx.beginPath(); ctx.arc(cam[0] + U(.043), cam[1] - U(.004), U(.006), 0, 7); ctx.fill();
      // cabeza
      ctx.fillStyle = '#B97B52'; ctx.beginPath(); ctx.arc(cab[0], cab[1], R, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(cab[0] + R * .75, cab[1] - R * .1); ctx.lineTo(cab[0] + R * 1.12, cab[1] + R * .22); ctx.lineTo(cab[0] + R * .72, cab[1] + R * .32); ctx.fill();
      ctx.fillStyle = '#1B1717'; ctx.beginPath(); ctx.arc(cab[0] - R * .1, cab[1] - R * .1, R * 1.06, Math.PI * .93, Math.PI * 2.05); ctx.lineTo(cab[0] + R * .5, cab[1] - R * .2); ctx.quadraticCurveTo(cab[0] - R * .2, cab[1] - R * .1, cab[0] - R * .75, cab[1] + R * .35); ctx.closePath(); ctx.fill();
      const parp = p.cab > .1 && fase === 'apunta' ? 0 : (Math.sin(t * .9) > .985 ? 0 : 1); ctx.fillStyle = '#1B1717'; ctx.beginPath(); ctx.ellipse(cab[0] + R * .5, cab[1] - R * .02, R * .1, R * .1 * (parp ? 1 : .15) + .3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#9A6240'; ctx.beginPath(); ctx.arc(cab[0] - R * .12, cab[1] + R * .08, R * .17, 0, 7); ctx.fill();
      if (flash > 0) { const g = ctx.createRadialGradient(cam[0] + U(.045), cam[1], 0, cam[0] + U(.045), cam[1], U(.8)); g.addColorStop(0, `rgba(255,246,206,${.95 * flash})`); g.addColorStop(.25, `rgba(255,224,146,${.5 * flash})`); g.addColorStop(1, 'rgba(255,224,146,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cam[0] + U(.045), cam[1], U(.8), 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      ctx.restore();
      return [x + sxv * (cam[0] - x), cam[1]];
    }
    const pose = () => {
      const k = suave(clamp(ft / (fase === 'sube' ? .6 : fase === 'baja' ? .55 : fase === 'toma' ? .7 : 1), 0, 1));
      if (fase === 'sube') return mezcla(POSES.espera, POSES.ojo, k); if (fase === 'apunta') return POSES.ojo; if (fase === 'baja') return mezcla(POSES.ojo, POSES.espera, k);
      if (fase === 'suelta') return mezcla(POSES.espera, POSES.cuelga, k); if (fase === 'cuelga') return POSES.cuelga; if (fase === 'toma') return mezcla(POSES.cuelga, POSES.espera, k);
      return { ...POSES.espera, a1: POSES.espera.a1 + Math.sin(t * 1.1) * .02 };
    };
    const ir = (f, d) => { fase = f; ft = 0; dur = d; };
    const girar = d => { dir = d; };
    function maquina(dt) {
      ft += dt; flash = Math.max(0, flash - dt * 2); sxv += (dir - sxv) * Math.min(1, dt * 7); const girando = Math.abs(sxv - dir) > .08;
      const cara = caras.length ? caras[caras.length - 1] : null;
      if (fase === 'camina' || fase === 'regresa') {
        const meta = fase === 'camina' ? objetivo : P.home, d = meta - P.x; girar(d >= 0 ? 1 : -1);
        if (!girando) { const v = 95 * S * dt * clamp(Math.abs(d) / 40, .35, 1); P.x += Math.sign(d) * Math.min(Math.abs(d), v); andar += dt * 9; }
        if (Math.abs(d) < 2) { if (fase === 'camina') { if (cara) girar(cara.x >= P.x ? 1 : -1); ir('sube', .6); } else { girar(1); ir('espera', 4 + Math.random() * 4); } }
        return;
      }
      if (fase === 'espera') { if (objetivo != null && ft > .3) { const lejos = Math.abs(objetivo - P.x) > 130 * S; if (lejos) { objetivo = objetivo - Math.sign(objetivo - P.x) * 95 * S; objetivo = clamp(objetivo, W * .05, W * .7); ir('camina', 0); } else { girar(cara && cara.x < P.x ? -1 : 1); ir('sube', .6); } objetivo = lejos ? objetivo : null; }
        else if (ft > dur) { espera = 0; if (Math.abs(P.x - P.home) > 3) ir('regresa', 0); else ir(Math.random() < .55 ? 'sube' : 'suelta', .6); } }
      else if (fase === 'sube') { if (ft > .6 && !girando) ir('apunta', .95); }
      else if (fase === 'apunta') { if (ft > .55 && !mira) { flash = 1; mira = 1; fotos.push({ t0: t, x: P.x, y: alto(P.x) - 60 * S, d: sxv }); const f = caras[caras.length - 1]; if (f && !f.sonrie) f.sonrie = t; } if (ft > dur) { mira = 0; ir('baja', .55); } }
      else if (fase === 'baja') { if (ft > .55) { if (Math.abs(P.x - P.home) > 3) { ir('espera', 5); } else ir(Math.random() < .5 ? 'suelta' : 'espera', Math.random() < .5 ? .8 : 4 + Math.random() * 4); } }
      else if (fase === 'suelta') { if (ft > .8) ir('cuelga', 3 + Math.random() * 3); }
      else if (fase === 'cuelga') { if ((objetivo != null && ft > .6) || ft > dur) ir('toma', .7); }
      else if (fase === 'toma') { if (ft > .7) ir('espera', objetivo != null ? .3 : 4 + Math.random() * 4); }
    }

    /* ——— detalles vivos ——— */
    const img = new Image(); let logoListo = false; img.onload = () => { logoListo = true; }; img.src = logoUrl;
    const marca = (cx, cy, r, a, brillo) => {                                                                // el logo de la empresa (sin caja): aparece con rebote, flota y brilla cuando le toman la foto
      ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy);
      const g = ctx.createRadialGradient(0, 0, r * .6, 0, 0, r * (1.9 + brillo * .8)); g.addColorStop(0, `rgba(255,236,170,${.28 + .5 * brillo})`); g.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * (1.9 + brillo * .8), 0, 7); ctx.fill();
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 10 * S; ctx.shadowOffsetY = 3 * S; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent';
      if (logoListo) { ctx.beginPath(); ctx.arc(0, 0, r * .96, 0, 7); ctx.clip(); ctx.drawImage(img, -r, -r, r * 2, r * 2); }
      ctx.restore();
    };
    const extras = dt => {
      for (const s of semillas) { s.x += (14 + viento(s.x, t) * 22) * dt * S; s.y += Math.sin(t * .8 + s.f) * 5 * dt - 2 * dt; if (s.x > W + 10 || s.y < H * .1) { s.x = -10; s.y = H * (.45 + Math.random() * .4); } }
      for (const l of caidas) { l.t += dt; l.x += (10 + viento(l.x, t) * 22) * dt * S; l.y += 20 * S * dt; l.a += dt * 1.8; }
      caidas = caidas.filter(l => l.y < alto(l.x) + 4); if (!reducir && Math.random() < dt * .5 && caidas.length < 9) caidas.push({ x: arb.x + (Math.random() - .5) * arb.alto * .5, y: arb.base - arb.alto * (.45 + Math.random() * .22), a: Math.random() * 6, t: 0, c: Math.random() < .6 ? '#F48AA8' : '#FFD3DF' });
      for (const h of corazones) { h.t += dt; h.y -= 22 * S * dt; h.x += Math.sin(h.t * 2 + h.f) * 8 * dt; } corazones = corazones.filter(h => h.t < 4.5); if (!reducir && Math.random() < dt * .35 && corazones.length < 6) corazones.push({ x: arb.x + (Math.random() - .5) * arb.alto * .4, y: arb.base - arb.alto * .62, t: 0, f: Math.random() * 6, c: Math.random() < .5 ? '#F27CA0' : '#C2456B' });
      tPaj -= dt; if (tPaj < 0) { tPaj = 28 + Math.random() * 18; const y0 = H * (.1 + Math.random() * .18), n = 3 + Math.floor(Math.random() * 2); pajaros = Array.from({ length: n }, (_, i) => ({ x: -30 - i * 34 * S, y: y0 + i * 9 * S + Math.random() * 10, f: i * .7, v: 70 * S })); }
      for (const b of pajaros) { b.x += b.v * dt; b.y += Math.sin(t * 1.4 + b.f) * 6 * dt; } pajaros = pajaros.filter(b => b.x < W + 40);
    };
    const dibExtras = () => {
      ctx.globalCompositeOperation = 'lighter'; for (const s of semillas) { const a = .5 + .5 * Math.sin(t * 2 + s.f); ctx.fillStyle = `rgba(255,240,190,${.25 + .35 * a})`; ctx.beginPath(); ctx.arc(s.x, s.y, 1.5 * S, 0, 7); ctx.fill(); } ctx.globalCompositeOperation = 'source-over';
      for (const l of caidas) { ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.a); ctx.scale(1, Math.abs(Math.cos(l.a * 1.3)) * .8 + .2); ctx.fillStyle = l.c; ctx.beginPath(); ctx.moveTo(0, -3 * S); ctx.bezierCurveTo(4 * S, -3 * S, 4 * S, 3 * S, 0, 3.5 * S); ctx.bezierCurveTo(-4 * S, 3 * S, -4 * S, -3 * S, 0, -3 * S); ctx.fill(); ctx.restore(); }
      for (const h of corazones) corazon(h.x, h.y, 4.5 * S, h.c, Math.min(1, h.t * 2) * clamp((4.5 - h.t) / 1.2, 0, 1));
      ctx.strokeStyle = 'rgba(244,239,224,.85)'; ctx.lineWidth = 1.3 * S; ctx.lineCap = 'round';
      for (const b of pajaros) { const w = Math.sin(t * 9 + b.f) * 5 * S, sz = 8 * S; ctx.beginPath(); ctx.moveTo(b.x - sz, b.y - w * .6); ctx.quadraticCurveTo(b.x - sz * .4, b.y - w - 3 * S, b.x, b.y); ctx.quadraticCurveTo(b.x + sz * .4, b.y - w - 3 * S, b.x + sz, b.y - w * .6); ctx.stroke(); }
      for (const f of caras) { const k = clamp((t - f.t0) / .4, 0, 1), esc = k < 1 ? (k < .6 ? k / .6 * 1.2 : 1.2 - (k - .6) / .4 * .2) : 1, a = clamp((f.t0 + 40 - t) / 3, 0, 1); marca(f.x, f.y - Math.sin(Math.min(1, (t - f.t0) / .4) * Math.PI) * 10 + Math.sin(t * 1.6 + f.pr) * 2, 24 * S * esc, a, f.sonrie ? Math.max(0, Math.sin(clamp((t - f.sonrie) / 1.1, 0, 1) * Math.PI)) : 0); }
      caras = caras.filter(f => t - f.t0 < 40);
      for (const p of fotos) { const k = (t - p.t0) / 2.2; if (k > 1) continue; const e = suave(clamp(k * 2, 0, 1)), px = p.x + p.d * (30 + 40 * e) * S, py = p.y - 40 * e * S - k * 20 * S; ctx.save(); ctx.translate(px, py); ctx.rotate(p.d * (.25 - e * .2)); ctx.globalAlpha = 1 - clamp((k - .7) / .3, 0, 1); ctx.fillStyle = '#F6F2E6'; ctx.fillRect(-9 * S, -11 * S, 18 * S, 22 * S); ctx.fillStyle = '#2E6B42'; ctx.fillRect(-7.2 * S, -9 * S, 14.4 * S, 14.4 * S); if (k > .3 && logoListo) { ctx.beginPath(); ctx.arc(0, -1.8 * S, 5.4 * S, 0, 7); ctx.clip(); ctx.drawImage(img, -5.4 * S, -7.2 * S, 10.8 * S, 10.8 * S); } ctx.restore(); }
      fotos = fotos.filter(p => t - p.t0 < 2.2);
    };
    const dibujar = () => {
      ctx.clearRect(0, 0, W, H); colinas(); hierba(0); ramo(); suelo(); hierba(1);
      const camina = fase === 'camina' || fase === 'regresa'; persona(pose(), camina); hierba(2); floresDib(); dibExtras();
      if (flash > 0) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(P.x, alto(P.x) - 60 * S, 10, P.x, alto(P.x) - 60 * S, H * .9); g.addColorStop(0, `rgba(255,238,170,${.22 * flash})`); g.addColorStop(1, 'rgba(255,238,170,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
    };
    const paso = now => {
      if (!vivo) return; raf = requestAnimationFrame(paso); if (document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t += dt; maquina(dt); extras(dt); dibujar();
    };
    const clic = e => {
      if (e.target.closest?.('form, a, button, input, label, .splash')) return; const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (y < H * .38 || y > H + 20) return;
      const xx = clamp(x, 24, W - 24); caras.push({ x: xx, y: alto(xx) - 44 * S, t0: t, pr: Math.random() * 6, sonrie: 0 }); if (caras.length > 4) caras.shift(); objetivo = xx;
    };
    const mover = e => { const r = c.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; }, fuera = () => { ptr.x = ptr.y = -999; };
    medir(); for (let i = 0; i < (chico ? 14 : 30); i++) semillas.push({ x: Math.random() * W, y: H * (.45 + Math.random() * .4), f: Math.random() * 6 }); dibujar();
    if (!reducir) { raf = requestAnimationFrame(paso); window.addEventListener('pointerdown', clic, { passive: true }); window.addEventListener('pointermove', mover, { passive: true }); document.addEventListener('pointerleave', fuera); }
    window.addEventListener('resize', medir);
    return () => { vivo = false; cancelAnimationFrame(raf); window.removeEventListener('pointerdown', clic); window.removeEventListener('pointermove', mover); document.removeEventListener('pointerleave', fuera); window.removeEventListener('resize', medir); };
  }, []);
  return <canvas ref={cv} className="login-colina" aria-hidden="true" />;
}
