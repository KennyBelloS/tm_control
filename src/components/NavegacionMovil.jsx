/* Navegación del celular (< 1024 px): no es el menú del escritorio encogido, es otra forma de moverse.
   · barra inferior pegada al borde (con el área segura del iPhone) con Dashboard, Rendimientos, Reportes, TIC y «Más»;
   · se dibuja directamente en <body> (portal) para que ningún contenedor animado la mueva, y se esconde mientras el teclado está abierto;
   · «Más» abre una hoja desde abajo con todos los módulos de la persona (según su rol), agrupados, en mosaicos grandes;
   · la hoja se cierra tocando fuera, con Escape, al elegir un módulo o ARRASTRÁNDOLA hacia abajo.
   Usa la misma lista de módulos y los mismos permisos que la barra lateral: no cambia rutas ni accesos. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import { puedeVer } from '../lib/roles';
import { useSesion } from '../lib/useSesion';
import { MODULOS_PRINCIPALES, MODULOS_GESTION, MODULOS_TECNICOS } from './Sidebar';
import { useTemporada } from '../lib/temporada';
import { useAtrasCierra } from '../lib/atrasCierra';

const PREFERIDOS = ['dashboard', 'rendimientos', 'reportes', 'colaborador'];                  // lo que pidió la finca: siempre estos cuatro, en este orden
const ETIQUETA = { colaborador: 'TIC' };
const coincide = (m, pathname) => (m.end ? pathname === m.to : pathname === m.to || pathname.startsWith(`${m.to}/`));

export default function NavegacionMovil() {
  const { sesion } = useSesion(), rol = sesion?.rol, { pathname } = useLocation();
  const { temporada } = useTemporada();
  const [hoja, setHoja] = useState(false), [arrastre, setArrastre] = useState(0), [teclado, setTeclado] = useState(false), inicio = useRef(null), panel = useRef(null);
  useAtrasCierra(hoja, () => setHoja(false));   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  // iPhone: con el teclado abierto la barra fija se queda flotando a media pantalla. Se esconde mientras se escribe y, al cerrar el teclado,
  // se fuerza a Safari a recolocar la vista (si no, a veces deja la barra a mitad de pantalla hasta que se toca algo).
  useEffect(() => {
    const vv = window.visualViewport;
    const esCampo = el => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable) && !['checkbox', 'radio', 'button', 'submit', 'file', 'range'].includes(el.type);
    const revisar = () => setTeclado(!!vv && window.innerHeight - vv.height > 140 && esCampo(document.activeElement));   // solo con el teclado de verdad abierto
    const salir = () => setTimeout(() => { revisar(); if (!esCampo(document.activeElement)) window.scrollTo(window.scrollX, window.scrollY); }, 120);
    document.addEventListener('focusin', revisar); document.addEventListener('focusout', salir);
    vv?.addEventListener('resize', revisar);
    return () => { document.removeEventListener('focusin', revisar); document.removeEventListener('focusout', salir); vv?.removeEventListener('resize', revisar); };
  }, []);
  const grupos = useMemo(() => [
    ['Principal', MODULOS_PRINCIPALES.filter(m => puedeVer(rol, m.key))],
    ['Gestión', MODULOS_GESTION.filter(m => puedeVer(rol, m.key) && (!m.temporada || temporada) && (!m.sinTemporada || !temporada))],
    ['Técnico', MODULOS_TECNICOS.filter(m => puedeVer(rol, m.key))]
  ].filter(([, l]) => l.length), [rol, temporada]);
  const todos = grupos.flatMap(([, l]) => l);
  const pestanas = useMemo(() => {
    const elegidas = PREFERIDOS.map(k => todos.find(m => m.key === k)).filter(Boolean);
    for (const m of todos) { if (elegidas.length >= 4) break; if (!elegidas.includes(m)) elegidas.push(m); }      // un rol sin alguno de los cuatro: se completa con sus módulos
    return elegidas.slice(0, 4);
  }, [todos]);
  const activa = pestanas.findIndex(m => coincide(m, pathname));
  const indice = activa >= 0 ? activa : pestanas.length;                          // «Más» queda marcado cuando estás en un módulo que no está en la barra
  const moduloActual = todos.find(m => coincide(m, pathname));
  useEffect(() => { setHoja(false); }, [pathname]);
  useEffect(() => {
    if (!hoja) return undefined;
    const tecla = e => { if (e.key === 'Escape') setHoja(false); };
    document.addEventListener('keydown', tecla); document.documentElement.classList.add('mv-bloquea');
    return () => { document.removeEventListener('keydown', tecla); document.documentElement.classList.remove('mv-bloquea'); };
  }, [hoja]);
  const bajar = e => { inicio.current = e.clientY; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const mover = e => { if (inicio.current == null) return; setArrastre(Math.max(0, e.clientY - inicio.current)); };
  const soltar = () => { if (inicio.current == null) return; inicio.current = null; if (arrastre > 90) setHoja(false); setArrastre(0); };
  if (!pestanas.length || typeof document === 'undefined') return null;
  return createPortal(<>
    <nav className={`mv-barra${teclado ? ' oculta' : ''}`} aria-label="Navegación principal" style={{ '--n': pestanas.length + 1, '--i': indice }}>
      <i className="mv-marca" aria-hidden="true"></i>
      {pestanas.map(m => <NavLink key={m.key} to={m.to} end={m.end} className={({ isActive }) => `mv-tab${isActive ? ' on' : ''}`}>
        <span className="mv-ic"><i className={`fa-solid ${m.icon}`}></i></span><span className="mv-et">{ETIQUETA[m.key] || m.label}</span>
      </NavLink>)}
      <button className={`mv-tab mv-mas${activa < 0 ? ' on' : ''}${hoja ? ' abierta' : ''}`} onClick={() => setHoja(h => !h)} aria-expanded={hoja} aria-haspopup="dialog" aria-label={activa < 0 && moduloActual ? `Más módulos (estás en ${moduloActual.label})` : 'Más módulos'}>
        <span className="mv-ic"><i className="fa-solid fa-table-cells"></i>{activa < 0 && moduloActual && <em className="mv-punto" aria-hidden="true"></em>}</span><span className="mv-et">Más</span>
      </button>
    </nav>
    <div className={`mv-fondo${hoja ? ' visible' : ''}`} onClick={() => setHoja(false)} aria-hidden="true" />
    <section ref={panel} className={`mv-hoja${hoja ? ' abierta' : ''}`} role="dialog" aria-modal="true" aria-label="Todos los módulos" aria-hidden={!hoja}
      style={arrastre ? { transform: `translateY(${arrastre}px)`, transition: 'none' } : undefined}>
      <div className="mv-asa" onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}><i></i></div>
      <div className="mv-hoja-cont">
        {grupos.map(([titulo, lista]) => <div key={titulo} className="mv-grupo">
          <p>{titulo}</p>
          <ul>{lista.map(m => <li key={m.key}>
            <NavLink to={m.to} end={m.end} tabIndex={hoja ? 0 : -1} className={({ isActive }) => `mv-mosaico${isActive ? ' on' : ''}`}>
              <span className="mv-m-ic"><i className={`fa-solid ${m.icon}`}></i></span>
              <b>{m.label}</b>
            </NavLink>
          </li>)}</ul>
        </div>)}
        <p className="mv-pie">{sesion?.nombre ? `Sesión de ${sesion.nombre}` : ''}</p>
      </div>
    </section>
  </>, document.body);
}
