import { recargarLimpio } from '../lib/actualizacionApp';
import { NavLink, useLocation } from 'react-router-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { alternarMenu } from '../lib/ajustesUI';
import logo from '../assets/logo-tm.svg';
import { puedeVer } from '../lib/roles';
import { useSesion } from '../lib/useSesion';
import { novedadActual } from '../lib/novedades';
import { useTemporada } from '../lib/temporada';
const versionActual = () => novedadActual()?.version || '';
// Insignia "Nuevo": se muestra hasta que la persona entra una vez al módulo (se recuerda en el navegador).
const CLAVE_VISTOS = 'tm_modulos_vistos';
const yaVisto = k => { try { return (JSON.parse(localStorage.getItem(CLAVE_VISTOS)) || []).includes(k); } catch { return false; } };
const marcarVisto = k => { try { const v = new Set(JSON.parse(localStorage.getItem(CLAVE_VISTOS)) || []); v.add(k); localStorage.setItem(CLAVE_VISTOS, JSON.stringify([...v])); } catch { /* sin almacenamiento */ } };

export const MODULOS_PRINCIPALES = [{
  to: '/',
  icon: 'fa-house',
  label: 'Dashboard',
  end: true,
  key: 'dashboard'
}, {
  to: '/personas',
  icon: 'fa-users',
  label: 'Personas',
  key: 'personas'
}, {
  to: '/rendimientos',
  icon: 'fa-leaf',
  label: 'Rendimientos',
  key: 'rendimientos'
}, {
  to: '/reportes',
  icon: 'fa-chart-column',
  label: 'Reportes',
  key: 'reportes'
}, {
  to: '/ranking',
  icon: 'fa-ranking-star',
  label: 'Ranking',
  key: 'ranking'
}, {
  to: '/lineas',
  icon: 'fa-warehouse',
  label: 'Líneas',
  key: 'lineas'
}, {
  to: '/clasificacion',
  icon: 'fa-boxes-stacked',
  label: 'Clasificación',
  key: 'clasificacion'
}, {
  to: '/devoluciones',
  icon: 'fa-rotate-left',
  label: 'Devoluciones',
  key: 'devoluciones'
}, {
  to: '/colaborador',
  icon: 'fa-id-card-clip',
  label: 'TIC',
  sub: 'Tablero integrado',
  titulo: 'Tablero Integrado del Colaborador',
  key: 'colaborador',
  nuevo: true
}, {
  to: '/empaque',
  icon: 'fa-box-open',
  label: 'Empaque',
  sub: 'Rendimiento y calidad',
  key: 'empaque',
  nuevo: true
}, {
  to: '/tableros',
  icon: 'fa-table-columns',
  label: 'Tableros',
  key: 'tableros'
}, {
  to: '/ayuda',
  icon: 'fa-circle-question',
  label: 'Cómo se usa',
  key: 'ayuda',
  nuevo: true
}];
export const MODULOS_GESTION = [{
  to: '/bonificaciones',
  icon: 'fa-gift',
  label: 'Bonificaciones',
  sub: 'Temporada',
  key: 'bonificaciones',
  temporada: true
}, {
  to: '/formacion',
  icon: 'fa-graduation-cap',
  label: 'Formación',
  sub: 'Temporada',
  key: 'formacion',
  temporada: true,
  nuevo: true
}, {
  to: '/aprendizaje',
  icon: 'fa-graduation-cap',
  label: 'Formación',
  sub: 'Aprendizaje',
  key: 'aprendizaje',
  sinTemporada: true,                   // la Formación de todo el año: se apaga al activar la temporada y vuelve al cerrarla
  nuevo: true
}, {
  to: '/indirectos',
  icon: 'fa-user-gear',
  label: 'Indirectos',
  key: 'indirectos'
}, {
  to: '/gerencia',
  icon: 'fa-briefcase',
  label: 'Gerencia',
  key: 'gerencia'
}, {
  to: '/configuracion',
  icon: 'fa-gear',
  label: 'Configuración',
  key: 'configuracion'
}];
export const MODULOS_TECNICOS = [{
  to: '/usuarios',
  icon: 'fa-user-shield',
  label: 'Usuarios',
  key: 'usuarios'
}, {
  to: '/auditoria',
  icon: 'fa-clipboard-list',
  label: 'Auditoría',
  key: 'auditoria'
}, {
  to: '/seguridad',
  icon: 'fa-lock',
  label: 'Seguridad',
  key: 'seguridad'
}];
export default function Sidebar({
  open,
  onNavigate,
  onClose
}) {
  const {
    sesion
  } = useSesion();
  const rol = sesion?.rol;
  const principales = MODULOS_PRINCIPALES.filter(m => puedeVer(rol, m.key));
  const { temporada } = useTemporada();
  const gestion = MODULOS_GESTION.filter(m => puedeVer(rol, m.key) && (!m.temporada || temporada) && (!m.sinTemporada || !temporada));      // Bonificaciones solo existe con una temporada activa
  const tecnicos = MODULOS_TECNICOS.filter(m => puedeVer(rol, m.key));
  const navRef = useRef(null);
  const { pathname } = useLocation();
  const [, refrescar] = useState(0);
  const [tip, setTip] = useState(null);                // etiqueta flotante del menú contraído (se dibuja FUERA del menú para que el desplazamiento no la corte)
  useEffect(() => { if (pathname.startsWith('/colaborador') && !yaVisto('colaborador')) { marcarVisto('colaborador'); refrescar(n => n + 1); } }, [pathname]);
  // Indicador que SE DESLIZA hasta la pantalla activa (se mide el enlace activo y se dejan las medidas como variables CSS)
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const hayMas = () => {                                // sombras que avisan que hay más módulos arriba o abajo
      nav.classList.toggle('hay-mas-arriba', nav.scrollTop > 4);
      nav.classList.toggle('hay-mas-abajo', nav.scrollTop + nav.clientHeight < nav.scrollHeight - 4);
    };
    const verActiva = () => {                             // si el menú se desplaza, la pantalla activa siempre queda a la vista
      const a = nav.querySelector('a.nav-active');
      if (!a) return;
      const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
      if (r.top < n.top) nav.scrollTop -= (n.top - r.top) + 10;
      else if (r.bottom > n.bottom) nav.scrollTop += (r.bottom - n.bottom) + 10;
    };
    const medir = () => {
      verActiva(); hayMas();
      const a = nav.querySelector('a.nav-active');
      if (!a) { nav.style.setProperty('--ind-op', '0'); return; }
      const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
      nav.style.setProperty('--ind-y', `${r.top - n.top + nav.scrollTop}px`);
      nav.style.setProperty('--ind-x', `${r.left - n.left}px`);
      nav.style.setProperty('--ind-w', `${r.width}px`);
      nav.style.setProperty('--ind-h', `${r.height}px`);
      nav.style.setProperty('--ind-op', '1');
    };
    medir();
    const tras = () => setTimeout(medir, 360);            // al contraer/expandir el menú se espera a que termine la animación
    window.addEventListener('tm-ajustes', tras);
    window.addEventListener('resize', medir);
    const ro = new ResizeObserver(medir);
    ro.observe(nav);
    nav.addEventListener('scroll', hayMas, { passive: true });
    return () => { window.removeEventListener('tm-ajustes', tras); window.removeEventListener('resize', medir); nav.removeEventListener('scroll', hayMas); ro.disconnect(); };
  }, [pathname, principales.length, gestion.length, tecnicos.length]);
  const mostrarTip = e => {
    if (document.documentElement.dataset.menu !== 'mini' || matchMedia("(max-width:1023px) and (pointer:coarse), (max-width:640px)").matches) { if (tip) setTip(null); return; }
    const a = e.target.closest?.('a[data-tip]');
    if (!a) return;
    const r = a.getBoundingClientRect();
    setTip({ texto: a.dataset.tip, y: r.top + r.height / 2 });
  };
  const enlace = m => <li key={m.to} className="rail-item">
      <NavLink to={m.to} end={m.end} data-tip={m.titulo || m.label} onClick={onNavigate} className={({ isActive }) => `rail-link${isActive ? ' nav-active' : ''}`}>
        <span className="rail-ico"><i className={`fa-solid ${m.icon}`}></i></span>
        <span className="rail-etq">{m.label}{m.sub && <small className="rail-sub">{m.sub}</small>}</span>
      </NavLink>
    </li>;
  const grupo = (titulo, lista) => lista.length > 0 && <section className="rail-grupo" aria-label={titulo}>
      <p className="rail-titulo"><span>{titulo}</span></p>
      <ul>{lista.map(enlace)}</ul>
    </section>;
  return <aside className={`rail ${open ? 'open' : ''}`}>
      <div className="rail-cab">
        <img className="rail-logo" data-logo-destino src={logo} alt="Falcon Farms · Torremolinos" />
        <div className="rail-marca">
          <h2>TORREMOLINOS</h2>
          <span>TMCONTROL</span>
        </div>
        <button className="rail-colapsar" onClick={alternarMenu} aria-label="Contraer o expandir el menú" title="Contraer o expandir el menú  ( [ )">
          <i className="fa-solid fa-angles-left"></i>
        </button>
        <button className="rail-cerrar" onClick={onClose} aria-label="Cerrar menú">
          <i className="fa-solid fa-xmark"></i>
        </button>
      </div>
      <nav className="rail-nav" ref={navRef} aria-label="Módulos" onMouseOver={mostrarTip} onFocus={mostrarTip} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} onScroll={() => setTip(null)}>
        <section className="rail-grupo rail-grupo-main">
          <ul>{principales.map(enlace)}</ul>
        </section>
        {grupo('Gestión', gestion)}
        {grupo('Técnico', tecnicos)}
      </nav>
      <button type="button" className="rail-version" title="Versión que se está ejecutando. Tócala para bajar la última versión (como Ctrl + Shift + R, sin cerrar la sesión)" onClick={() => { if (window.confirm(`Estás en la versión ${versionActual()}.\n\n¿Bajar la última versión publicada y recargar? No se cierra la sesión ni se pierde nada.`)) recargarLimpio(); }}>v{versionActual()} <i className="fa-solid fa-rotate"></i></button>
    {tip && <div className="rail-tip" style={{ top: tip.y }} role="tooltip">{tip.texto}</div>}
    </aside>;
}
