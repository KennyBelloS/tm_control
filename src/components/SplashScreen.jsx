import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import logo from '../assets/logo-tm.svg';
import { fiestaVigente } from '../lib/efectos';
/* Pantalla de presentación: solo el logo sobre el verde de la app. La insignia redonda de la marca se arma sola (disco, aro que gira, árbol que brota,
   lóbulos y flor roja) usando únicamente transform y opacity. La imagen real (.sp-logo, la que vuela a la barra) entra por encima al terminar. */
const V = '5 5 800 800';
const P1 = 'M356 330 V520 C356 552 345 567 322 567 H166 A11 11 0 0 0 166 589 H322 C372 589 391 570 391 540 V300 C391 270 372 250 340 250 C300 250 282 275 282 305 C282 330 296 346 316 352 C330 356 345 350 356 330 Z';
const P2 = 'M283 240 C228 232 186 262 186 300 C186 338 220 358 258 350 C268 348 275 344 280 338 C262 330 255 316 258 298 C262 276 274 258 296 246 Z';
const ESPEJO = 'translate(810 0) scale(-1 1)';
const ORBITA = Array.from({ length: 8 }, (_, i) => i * 45);
export default function SplashScreen({ saliendo = false, mensaje = '' }) {
  const [listo, setListo] = useState(false), img = useRef(null);
  const emojis = useRef((() => { try { return fiestaVigente()?.particulas?.slice(0, 5) || null; } catch { return null; } })()).current;   // en una festividad, orbitan sus emojis
  useLayoutEffect(() => {   // mientras la presentación está al frente, lo de atrás no se pinta ni anima (ver splash.css)
    const h = document.documentElement;
    if (saliendo) delete h.dataset.splash; else h.dataset.splash = '1';
    return () => { delete h.dataset.splash; };
  }, [saliendo]);
  useEffect(() => {
    const i = img.current; if (!i) return undefined; let vivo = true;
    const ok = () => vivo && setListo(true);
    if (i.complete && i.naturalWidth) ok(); else if (i.decode) i.decode().then(ok, ok);
    return () => { vivo = false; };
  }, []);
  return <div className={`splash ${saliendo ? 'sale' : ''}`} role="status" aria-live="polite" aria-busy={!saliendo}>
      <span className="sp-oculto">{mensaje || 'Abriendo TMControl…'}</span>
      <div className={`sp-centro ${listo ? 'listo' : ''}`}>
        <span className="sp-halo" aria-hidden="true"></span>
        <span className="sp-onda" aria-hidden="true"></span><span className="sp-onda sp-onda-2" aria-hidden="true"></span><span className="sp-onda sp-onda-3" aria-hidden="true"></span>
        <div className="sp-orbita" aria-hidden="true">{ORBITA.map((a, i) => <b key={i} style={{ '--a': `${a}deg` }}><i className={emojis ? 'emoji-real' : ''}>{emojis ? emojis[i % emojis.length] : ''}</i></b>)}</div>
        <div className="sp-logo-wrap">
          <div className="a-disco" aria-hidden="true"></div>
          <svg className="a-capa a-aro" viewBox={V} aria-hidden="true"><circle cx="405" cy="405" r="332" fill="none" stroke="#3FAC49" strokeWidth="19" /></svg>
          <svg className="a-capa a-arbol" viewBox={V} aria-hidden="true"><g fill="#3FAC49"><path d={P1} /><path d={P1} transform={ESPEJO} /></g></svg>
          <svg className="a-capa a-lobulos" viewBox={V} aria-hidden="true"><g fill="#3FAC49"><path d={P2} /><path d={P2} transform={ESPEJO} /></g></svg>
          <svg className="a-capa a-flor" viewBox={V} aria-hidden="true"><path fill="#D71920" d="M236 222 C250 195 270 176 300 174 C325 172 340 186 346 200 C362 186 380 172 405 172 C430 172 448 186 464 200 C470 186 485 172 510 174 C540 176 560 195 574 222 C535 222 500 232 405 250 C310 232 275 222 236 222 Z" /></svg>
          <img ref={img} src={logo} alt="" decoding="sync" className="sp-logo" onLoad={() => setListo(true)} />
          <span className="sp-brillo" aria-hidden="true"><i></i></span>
        </div>
      </div>
    </div>;
}
