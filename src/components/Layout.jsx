import { useRespaldoAutomatico } from '../lib/useRespaldoAutomatico';
import { useAtrasCierra } from '../lib/atrasCierra';
import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { activarMicroInteracciones } from '../lib/microInteracciones';
import { Outlet, useLocation } from 'react-router-dom';
import { iniciarEntrada3D } from '../lib/entrada3d';
import { refrescarTemporada, useTemporada } from '../lib/temporada';
import ErrorBoundary from './ErrorBoundary';
import Sidebar from './Sidebar';
import PieLegal from './PieLegal';
import PaletaComandos from './PaletaComandos';
import BarraRuta from './BarraRuta';
import Toasts from './Toasts';
import VolverArriba from './VolverArriba';
import AtajosTeclado from './AtajosTeclado';
import Bienvenida from './Bienvenida';
import BannerConexion from './BannerConexion';
import PerfilModal from './PerfilModal';
import Festejo from './Festejo';
import { limpiarTurnoActual } from '../lib/db';
import { agendarPrecarga } from '../lib/precargaDatos';
import { presentandoAhora } from '../lib/presentacionEstado';
import { registrarAcceso, instalarRegistro } from '../lib/registroActividad';
import { avisar } from '../lib/avisos';
import { precargar, precargarEnSegundoPlano } from '../lib/paginas';

/** Mientras llega la pantalla (casi siempre ya precargada) se ve un esqueleto: el menú y la barra no se mueven. */
function PantallaCargando() {
  return <div className="page pc" aria-busy="true" aria-label="Cargando"><div className="pc-barra"></div><div className="pc-fila"><i></i><i></i><i></i></div><div className="pc-bloque"></div><div className="pc-bloque pc-corto"></div></div>;
}
import CriaturaBorde from '../identidad/criaturas/CriaturaBorde';
import CapaAmbiente from './efectos/CapaAmbiente';
import { useEfectos } from '../lib/efectos';
import PanelEfectos from './efectos/PanelEfectos';
import DockAuto from './DockAuto';
import { activarInteraccionesVivas } from '../lib/interaccionesVivas';
import { activarTablasMovil } from '../lib/tablasMovil';
import { activarTextosLargos } from '../lib/textosLargos';
import { activarZoomGraficos } from '../lib/zoomGraficos';
import { activarHojaFiltros } from '../lib/hojaFiltros';
import { activarCalendarios } from '../lib/calendarioDom';
import CalendarioGlobal from './CalendarioGlobal';
const MODULOS = { '': ['Operación', '01', 'Dashboard'], personas: ['Operación', '02', 'Personas'], rendimientos: ['Operación', '03', 'Rendimientos'], reportes: ['Análisis', '04', 'Reportes'],
  ranking: ['Operación', '05', 'Ranking'], lineas: ['Operación', '06', 'Líneas'], clasificacion: ['Operación', '07', 'Clasificación'], devoluciones: ['Operación', '08', 'Devoluciones'],
  tic: ['Operación', '09', 'TIC'], tableros: ['Gestión', '10', 'Tableros'], ayuda: ['Gestión', '11', 'Cómo se usa'], ramos: ['Gestión', '18', 'Recetas de ramos'], aprendizaje: ['Gestión', '19', 'Formación'], indirectos: ['Gestión', '12', 'Indirectos'], gerencia: ['Gestión', '13', 'Gerencia'],
  configuracion: ['Sistema', '14', 'Configuración'], usuarios: ['Sistema', '15', 'Usuarios'], auditoria: ['Sistema', '16', 'Auditoría'], seguridad: ['Sistema', '17', 'Seguridad'] };
/** Cabecera grande de cada módulo: solo decoración (aria-hidden); el título real sigue en la barra superior. */
function HeroModulo({ pathname }) {
  const m = MODULOS[pathname.split('/')[1] || ''];
  if (!m) return null;
  return <div className="hero-modulo" aria-hidden="true"><span className="hero-eye">{m[0]} · {m[1]}</span><b className="hero-titulo">{m[2]}<i>.</i></b></div>;
}
const MenuContext = createContext(() => {});
export function useMenuToggle() {
  return useContext(MenuContext);
}
export default function Layout() {
  useEffect(() => {                                                                 // precarga: al acercarse a un enlace y, en ratos libres, las pantallas más usadas
    const cerca = e => { const a = e.target?.closest?.('a[href^="/"]'); if (a) precargar(a.getAttribute('href')); };
    document.addEventListener('pointerover', cerca, { passive: true }); document.addEventListener('touchstart', cerca, { passive: true });
    const parar = precargarEnSegundoPlano();
    return () => { document.removeEventListener('pointerover', cerca); document.removeEventListener('touchstart', cerca); parar(); };
  }, []);
  const [recarga, setRecarga] = useState(0);
  useEffect(() => {                                                              // quién entra y qué errores ven (para el tablero de Seguridad)
    registrarAcceso(); const off = instalarRegistro(); const v = () => { if (document.visibilityState === 'visible') registrarAcceso(); };
    document.addEventListener('visibilitychange', v); return () => { off(); document.removeEventListener('visibilitychange', v); };
  }, []);
  useEffect(() => agendarPrecarga(), []);                                        // sin internet: lo que usas queda listo apenas entras (ver precargaDatos.js)
  useEffect(() => {                                                              // 10:00 a. m.: el Turno Actual del día anterior se borra solo (la base lo hace a hora de Colombia)
    let vivo = true;
    const limpiar = () => limpiarTurnoActual().then(n => { if (vivo && n > 0) { window.dispatchEvent(new Event('tm-conexion-restablecida')); avisar('Se reinició el Turno Actual (10:00 a. m.): se borró lo del día anterior.'); } });
    limpiar(); const t = setInterval(limpiar, 10 * 60 * 1000);
    return () => { vivo = false; clearInterval(t); };
  }, []);                                    // al volver el internet se vuelve a pedir lo que se estaba viendo
  useEffect(() => { const f = () => { if (presentandoAhora()) return; setRecarga(r => r + 1); }; window.addEventListener('tm-conexion-restablecida', f); return () => window.removeEventListener('tm-conexion-restablecida', f); }, []);
  useRespaldoAutomatico();                       // copia mensual automática (solo si quien abre la app es administrador)
  const [open, setOpen] = useState(false);
  useAtrasCierra(open, () => setOpen(false));   // v1.69.1 · en el teléfono, «atrás» cierra el menú en vez de salir del módulo
  useEffect(() => { document.documentElement.classList.toggle('menu-abierto', open); }, [open]);   // con el menú abierto en el celular, la página de atrás no se desplaza
  const { temporada } = useTemporada();
  const { fiesta: fiestaActiva } = useEfectos();
  const hayFiesta = !!fiestaActiva;
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { document.documentElement.dataset.modulo = pathname.split('/')[1] || 'inicio'; }, [pathname]);   // solo para el tratamiento visual de cada módulo
  useLayoutEffect(() => {                                                        // mientras entra la pantalla (≈1 s) se pausa el movimiento de fondo (ver fluidez.css)
    const h = document.documentElement; h.dataset.entrando = '1';
    const t = setTimeout(() => { delete h.dataset.entrando; }, 1100);
    return () => clearTimeout(t);
  }, [pathname]);
  const rutaPrev = useRef(null);
  useLayoutEffect(() => {                                                        // dirección de la transición: según la posición del módulo en el menú
    const orden = [...document.querySelectorAll('.rail-link')].map(a => new URL(a.href).pathname);
    const ant = rutaPrev.current; rutaPrev.current = pathname;
    const i = orden.indexOf(pathname), j = ant == null ? -1 : orden.indexOf(ant);
    const raiz = document.documentElement;
    if (ant == null || ant === pathname || i < 0 || j < 0) { if (ant != null && ant !== pathname) raiz.dataset.dir = 'sig'; else delete raiz.dataset.dir; return; }
    raiz.dataset.dir = i > j ? 'sig' : 'ant';
  }, [pathname]);
  useEffect(() => {                                                              // ¿hay temporada de bonificaciones activa? (menú y modo rendimiento); se vuelve a preguntar al volver a la app
    refrescarTemporada();
    const f = () => { if (document.visibilityState === 'visible') refrescarTemporada(); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  useEffect(() => iniciarEntrada3D(document.querySelector('.main')), []);                 // las tarjetas y paneles entran en 3D (ver lib/entrada3d.js)
  useEffect(() => activarMicroInteracciones(), []);
  useEffect(() => activarInteraccionesVivas(), []);
  useEffect(() => activarTablasMovil(), []);
  useEffect(() => activarTextosLargos(), []);
  useEffect(() => activarZoomGraficos(), []);
  useEffect(() => activarHojaFiltros(), []);
  useEffect(() => activarCalendarios(), []);
  useEffect(() => {                                                              // si cambia el ancho del área de contenido (dock, menú plegado, barra de desplazamiento), los gráficos se vuelven a medir y no se salen de su tarjeta
    const main = document.querySelector('.main'); if (!main || !window.ResizeObserver) return undefined;
    let ancho = main.clientWidth, t = 0;
    const ro = new ResizeObserver(() => { const a = main.clientWidth; if (Math.abs(a - ancho) < 2) return; ancho = a; clearTimeout(t); t = setTimeout(() => window.dispatchEvent(new Event('resize')), 160); });
    ro.observe(main);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, []);
  return <MenuContext.Provider value={() => setOpen(o => !o)}>
      <div className={`overlay ${open ? 'visible' : ''}`} onClick={() => setOpen(false)} />
      {(!temporada || hayFiesta) && document.documentElement.dataset.gama !== 'baja' && <CapaAmbiente ligero={!!temporada} />}{/* en temporada de bonificaciones (modo rendimiento) no se dibuja el ambiente: aurora, partículas ni aura del cursor */}
      <CalendarioGlobal />
      {document.documentElement.dataset.gama !== 'baja' && <CriaturaBorde />}{/* equipo modesto: sin la criatura animada (gasta procesador) */}
      <BarraRuta />
      <div className="barra-estado" aria-hidden="true" />
      <Toasts />
      <VolverArriba />
      <PaletaComandos />
      <AtajosTeclado />
      <Bienvenida />
      <BannerConexion />
      <PerfilModal />
      <Festejo />
      <PanelEfectos />
      <Sidebar open={open} onNavigate={() => setOpen(false)} onClose={() => setOpen(false)} />
      <main className="main">
        <HeroModulo pathname={pathname} />
        <ErrorBoundary claveReinicio={pathname}><Suspense fallback={<PantallaCargando />}><Outlet key={recarga} /></Suspense></ErrorBoundary>
        {pathname.split('/')[1] && pathname.split('/')[1] !== 'inicio' && <DockAuto key={pathname} clave={pathname} />}
        <PieLegal />
      </main>
    </MenuContext.Provider>;
}
