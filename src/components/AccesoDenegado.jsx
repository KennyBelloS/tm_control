import { useEffect } from 'react';
import '../identidad/acceso-denegado.css';

/**
 * Lo único que ve un equipo al que se le negó la entrada: ni el inicio de sesión, ni explicaciones. Solo un error con la temática de la app
 * (la flor del logo con la corona caída y unos pétalos cayendo). No dice por qué ni quién lo decidió.
 */
const PETALOS = [{ x: 26, d: 0, t: 5.2 }, { x: 47, d: 1.6, t: 6.1 }, { x: 68, d: 3.1, t: 5.6 }, { x: 36, d: 4.4, t: 6.6 }, { x: 58, d: 2.4, t: 5.9 }];
export default function AccesoDenegado() {
  useEffect(() => { const t = document.title; document.title = 'Error 403 · TMControl'; return () => { document.title = t; }; }, []);
  return (
    <main className="ad" role="alert" aria-label="Error de acceso">
      <div className="ad-luz" aria-hidden="true"></div>
      {PETALOS.map((p, i) => <i key={i} className="ad-petalo" aria-hidden="true" style={{ left: `${p.x}%`, animationDelay: `${p.d}s`, animationDuration: `${p.t}s` }} />)}
      <svg className="ad-marca" viewBox="5 5 800 800" role="img" aria-label="Torremolinos">
        <circle className="ad-aro" cx="405" cy="405" r="332" fill="none" strokeWidth="19" pathLength="100" />
        <g className="ad-arbol" fill="#2c4a22">
          <path id="ad-mitad" d="M356 330 V520 C356 552 345 567 322 567 H166 A11 11 0 0 0 166 589 H322 C372 589 391 570 391 540 V300 C391 270 372 250 340 250 C300 250 282 275 282 305 C282 330 296 346 316 352 C330 356 345 350 356 330 Z" />
          <path id="ad-lobulo" d="M283 240 C228 232 186 262 186 300 C186 338 220 358 258 350 C268 348 275 344 280 338 C262 330 255 316 258 298 C262 276 274 258 296 246 Z" />
          <g transform="translate(810 0) scale(-1 1)"><use href="#ad-mitad" /><use href="#ad-lobulo" /></g>
        </g>
        <g className="ad-corona"><path fill="#B01234" d="M236 222 C250 195 270 176 300 174 C325 172 340 186 346 200 C362 186 380 172 405 172 C430 172 448 186 464 200 C470 186 485 172 510 174 C540 176 560 195 574 222 C535 222 500 232 405 250 C310 232 275 222 236 222 Z" /></g>
      </svg>
      <p className="ad-codigo">ERROR 403</p>
      <h1 className="ad-titulo">No se pudo abrir TMControl</h1>
      <p className="ad-ref">Referencia TM-403</p>
    </main>
  );
}
