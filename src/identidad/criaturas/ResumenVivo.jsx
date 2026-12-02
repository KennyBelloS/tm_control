/* Resumen vivo: lista de cifras del turno + un escenario que muestra la elegida. Si la persona tiene mascota, la criatura va por cada cifra,
   la levanta y la lleva al escenario (la cifra cambia cuando llega). Para el resto, el escenario avanza solo con un cruce suave.
   Solo presentación: usa las mismas cifras que ya tiene el Dashboard. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMascota } from '../Mascota';
import { menosMovimiento } from '../../lib/mascotas';
import { crear } from './crear';
import { clamp } from './motor';

function chip(ctx, x, y, texto, giro) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#FBF8EF'; ctx.beginPath(); ctx.roundRect(-34, -13, 68, 26, 4); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#C9932B'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#0F3D22'; ctx.font = '600 13px "Newsreader Variable", Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, 0, 1); ctx.restore();
}

export default function ResumenVivo({ items }) {
  const m = useMascota(), reducir = menosMovimiento();
  const [activo, setActivo] = useState(0), [llevando, setLlevando] = useState(-1), [cede, setCede] = useState(false);
  const raiz = useRef(null), lienzo = useRef(null), filas = useRef([]), escena = useRef(null), est = useRef({ activo: 0, pausa: 0, cola: null });
  est.current.activo = activo;
  const itemsRef = useRef(items); itemsRef.current = items;
  const pedir = i => { est.current.cola = i; };

  // Sin criatura (o con "reducir movimiento"): el escenario avanza solo
  useEffect(() => {
    if (m && !reducir) return undefined;
    const id = setInterval(() => { if (!est.current.pausa) setActivo(a => (a + 1) % items.length); }, 5200);
    return () => clearInterval(id);
  }, [m?.mascota, m?.variante, reducir, items.length]);

  // Criatura: director del recorrido
  useEffect(() => {
    if (!m || reducir) return undefined;
    const cv = lienzo.current, rz = raiz.current; if (!cv || !rz) return undefined;
    const ctx = cv.getContext('2d'); let W = 0, H = 0, raf = 0, last = performance.now(), vivo = true, visible = true;
    const { crit, tipo } = crear(m), esAr = tipo === 'arana', esMa = tipo === 'mantis';
    const medir = () => { const r = rz.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    medir(); const ro = new ResizeObserver(medir); ro.observe(rz);
    const rel = el => { const a = rz.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height, l: b.left - a.left, t: b.top - a.top }; };
    const posa = () => { const e = escena.current ? rel(escena.current) : { x: W * .7, y: 60, w: 200, h: 120, l: W * .45, t: 20 }; return { x: e.l + e.w - 44, y: e.t + 38 }; };
    const aterriza = () => { const e = escena.current ? rel(escena.current) : { x: W * .7, y: 60 }; return { x: e.x, y: e.t + 54 - (esAr ? -10 : 0) }; };
    const s = { fase: 'inicio', t: 0, idx: -1, chipTxt: '', giro: 0 };
    const iniciar = () => { const p = posa(); if (esAr) { crit.fijar(p.x - 10, -6); crit.teletransportar(p.x - 10, p.y + 8); } else crit.teletransportar(p.x, p.y); s.fase = 'reposo'; s.t = 0; };
    iniciar(); escena.current && null;
    const bucle = now => {
      if (!vivo) return; raf = requestAnimationFrame(bucle); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!visible || document.hidden) return;
      s.t += dt; const E = est.current;
      if (esAr) { const e = escena.current ? rel(escena.current) : null; if (e) crit.fijar(e.l + e.w - 54, -10); }
      // máquina de estados
      if (s.fase === 'reposo' && (s.t > 3.4 || E.cola !== null)) {
        s.idx = E.cola !== null ? E.cola : (E.activo + 1) % itemsRef.current.length; E.cola = null; const f = filas.current[s.idx]; if (f) { const r = rel(f); crit.ir(r.l + 26, r.y); s.fase = 'ir'; s.t = 0; E.pausa = 1; }
      } else if (s.fase === 'ir' && crit.llegada) { s.fase = 'toma'; s.t = 0; crit.agarrar?.(true); setLlevando(s.idx); s.chipTxt = itemsRef.current[s.idx].corto; }
      else if (s.fase === 'toma' && s.t > .32) { const a = aterriza(); crit.ir(a.x, a.y, 1.15); setCede(true); s.fase = 'lleva'; s.t = 0; }
      else if (s.fase === 'lleva' && crit.llegada) { crit.agarrar?.(false); setActivo(s.idx); setCede(false); setLlevando(-1); s.fase = 'suelta'; s.t = 0; }
      else if (s.fase === 'suelta' && s.t > .45) { const p = posa(); crit.ir(esAr ? p.x - 10 : p.x, esAr ? p.y + 8 : p.y); s.fase = 'vuelve'; s.t = 0; }
      else if (s.fase === 'vuelve' && crit.llegada) { s.fase = 'reposo'; s.t = 0; E.pausa = 0; }
      if (esMa && escena.current) { const e = rel(escena.current); crit.mirarA(e.x, e.y); }
      crit.actualizar(dt);
      ctx.clearRect(0, 0, W, H);
            const lleva = s.fase === 'lleva' || s.fase === 'toma';
      if (esAr) crit.dibujar(ctx, 1.05); else if (esMa) crit.dibujar(ctx, .95, 10); else crit.dibujar(ctx, 1.0, 30);
      if (lleva) { const g = Math.sin(crit.p.x * .02) * .05; if (esMa) chip(ctx, crit.p.x + Math.sin(crit.rot.x) * 44, crit.p.y - Math.cos(crit.rot.x) * 44, s.chipTxt, g + Math.sin(crit.rot.x) * .12); else chip(ctx, crit.p.x, crit.p.y + (esAr ? 30 : 34), s.chipTxt, g); }
    };
    raf = requestAnimationFrame(bucle);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 }); io.observe(rz);
    return () => { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [m?.mascota, m?.variante, reducir, items.length]);                              // eslint-disable-line react-hooks/exhaustive-deps

  const it = items[activo];
  return (
    <div className={`rv ${m ? `rv-con-${m.mascota}` : ''}`} ref={raiz}>
      <ul className="rv-lista" aria-label="Cifras del turno">
        {items.map((x, i) => <li key={x.k}>
          <button ref={el => { filas.current[i] = el; }} className={`rv-fila ${i === activo ? 'on' : ''} ${i === llevando ? 'llevado' : ''}`} onClick={() => (m && !reducir ? pedir(i) : setActivo(i))} aria-pressed={i === activo}>
            <span className="rv-ic"><i className={`fa-solid ${x.icono}`}></i></span><span className="rv-et">{x.etiqueta}</span><b>{x.corto}</b>
          </button></li>)}
      </ul>
      <div className="rv-escena" ref={escena} aria-live="polite">
        <div className={`rv-cont ${cede ? 'cede' : ''}`} key={activo}>
          <small>{it.etiqueta}</small>
          <strong>{it.valor}</strong>
          <span>{it.nota}</span>
        </div>
      </div>
      {m && !reducir && <canvas ref={lienzo} className="rv-lienzo" aria-hidden="true" />}
      {m && reducir && <span className={`rv-quieto rv-q-${m.mascota}`} aria-hidden="true" />}
    </div>
  );
}
