import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import SplashScreen from './components/SplashScreen';
import { volarLogo } from './lib/vueloLogo';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import { useSesion } from './lib/useSesion';
import { cargadores } from './lib/paginas';
import AccesoDenegado from './components/AccesoDenegado';
import { consultarAcceso, marcadoNegado } from './lib/dispositivo';
import { supabase } from './lib/supabaseClient';

// Cada pantalla se descarga solo cuando se entra a ella (y se precarga al acercarse al menú); el inicio carga la suya en paralelo con la sesión.
const Dashboard = lazy(cargadores['/']);
const Personas = lazy(cargadores['/personas']);
const Rendimientos = lazy(cargadores['/rendimientos']);
const Reportes = lazy(cargadores['/reportes']);
const Ranking = lazy(cargadores['/ranking']);
const Lineas = lazy(cargadores['/lineas']);
const Configuracion = lazy(cargadores['/configuracion']);
const Indirectos = lazy(cargadores['/indirectos']);
const Ramos = lazy(cargadores['/ramos']);
const FormacionBasica = lazy(cargadores['/aprendizaje']);
const Gerencia = lazy(cargadores['/gerencia']);
const Tableros = lazy(cargadores['/tableros']);
const Clasificacion = lazy(cargadores['/clasificacion']);
const Devoluciones = lazy(cargadores['/devoluciones']);
const TableroColaborador = lazy(cargadores['/colaborador']);
const Usuarios = lazy(cargadores['/usuarios']);
const Auditoria = lazy(cargadores['/auditoria']);
const Seguridad = lazy(cargadores['/seguridad']);
const Ayuda = lazy(cargadores['/ayuda']);
const Bonificaciones = lazy(cargadores['/bonificaciones']);
const Formacion = lazy(cargadores['/formacion']);
const Empaque = lazy(cargadores['/empaque']);
const Credencial = lazy(() => import('./pages/Credencial'));
const Consulta = lazy(() => import('./pages/Consulta'));
if (typeof window !== 'undefined') cargadores['/']();
/* La presentación se ve en cada carga (también al recargar) ~3,3 s para apreciarla; la app se prepara DEBAJO, así que no se siente lenta:
   cuando termina el tiempo, la pantalla se cierra como un iris y la app ya está lista. Con «reducir movimiento» solo dura lo justo. */
const reducirMovimiento = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const ligero = () => document.documentElement.dataset.gama === 'baja';
const TIEMPO_SPLASH = () => (reducirMovimiento() ? 500 : ligero() ? 1100 : 3300), TIEMPO_SALIDA = () => (reducirMovimiento() ? 0 : ligero() ? 300 : 750);
export default function App() {
  const { pathname } = useLocation();
  const [minimo, setMinimo] = useState(false), [fuera, setFuera] = useState(false);
  // Control de accesos: antes de enseñar nada (ni el inicio de sesión) se pregunta si este equipo tiene la entrada denegada. Si no se puede saber, se deja pasar.
  const [acceso, setAcceso] = useState(() => (marcadoNegado() ? 'negado' : 'revisando'));
  const {
    cargando,
    sesion
  } = useSesion();
  useEffect(() => { const t = setTimeout(() => setMinimo(true), TIEMPO_SPLASH()); return () => clearTimeout(t); }, []);
  // Al INICIAR SESIÓN (sin recargar la página) vuelve a salir la pantalla de carga: la misma presentación, un poco más corta, y el logo vuela a la barra.
  const habiaSesion = useRef(null), temporizadorEntrada = useRef(null);
  useEffect(() => {
    if (cargando) return;
    const hay = !!sesion;
    if (habiaSesion.current === false && hay && fuera) {
      setFuera(false); setMinimo(false);
      clearTimeout(temporizadorEntrada.current);
      temporizadorEntrada.current = setTimeout(() => setMinimo(true), reducirMovimiento() ? 500 : ligero() ? 900 : 2600);
    }
    habiaSesion.current = hay;
  }, [sesion, cargando, fuera]);
  useEffect(() => () => clearTimeout(temporizadorEntrada.current), []);
  useEffect(() => {
    let vivo = true;
    const revisar = async () => { const r = await consultarAcceso(); if (!vivo) return; setAcceso(r === true || (r === null && marcadoNegado()) ? 'negado' : 'libre'); };
    revisar();
    const cada = setInterval(() => { if (document.visibilityState === 'visible') revisar(); }, 90_000);
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(); };
    const alNegar = () => setAcceso('negado');
    document.addEventListener('visibilitychange', alVolver); window.addEventListener('tm-acceso-negado', alNegar);
    return () => { vivo = false; clearInterval(cada); document.removeEventListener('visibilitychange', alVolver); window.removeEventListener('tm-acceso-negado', alNegar); };
  }, []);
  useEffect(() => { if (acceso === 'negado') supabase.auth.signOut({ scope: 'local' }).catch(() => {}); }, [acceso]);
  const saliendo = minimo && !cargando && acceso !== 'revisando';
  useEffect(() => { if (!saliendo) return undefined; volarLogo({ duracion: 950 }); const t = setTimeout(() => setFuera(true), TIEMPO_SALIDA()); return () => clearTimeout(t); }, [saliendo]);
  if (pathname === '/consulta') return <Suspense fallback={null}><Consulta /></Suspense>;                 // pública: puesto de consulta por nombre (QR general)
  if (pathname === '/credencial') return <Suspense fallback={null}><Credencial /></Suspense>;           // pública: la abre quien escanea el QR, sin iniciar sesión
  const splash = fuera ? null : <SplashScreen saliendo={saliendo} duracion={TIEMPO_SPLASH()} mensaje={cargando ? 'Verificando tu sesión…' : (sesion ? 'Entrando a TMControl…' : 'Abriendo TMControl…')} />;
  if (acceso === 'negado') return <AccesoDenegado />;                                               // ni el inicio de sesión: solo el error
  if (cargando || acceso === 'revisando') return <>{null}{splash}</>;       // misma posición que abajo: la presentación NO se vuelve a crear (antes se veía dos veces)
  const cuerpo = !sesion ? <Login /> : <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={sesion?.rol === 'formador_empaque' ? <Navigate to="/empaque" replace /> : <Dashboard />} />
        <Route path="/personas" element={<ProtectedRoute modulo="personas"><Personas /></ProtectedRoute>} />
        <Route path="/rendimientos" element={<ProtectedRoute modulo="rendimientos"><Rendimientos /></ProtectedRoute>} />
        <Route path="/reportes" element={<ProtectedRoute modulo="reportes"><Reportes /></ProtectedRoute>} />
        <Route path="/ranking" element={<ProtectedRoute modulo="ranking"><Ranking /></ProtectedRoute>} />
        <Route path="/lineas" element={<ProtectedRoute modulo="lineas"><Lineas /></ProtectedRoute>} />
        <Route path="/indirectos" element={<ProtectedRoute modulo="indirectos"><Indirectos /></ProtectedRoute>} />
        <Route path="/ramos" element={<ProtectedRoute modulo="ramos"><Ramos /></ProtectedRoute>} />
        <Route path="/aprendizaje" element={<ProtectedRoute modulo="aprendizaje"><FormacionBasica /></ProtectedRoute>} />
        <Route path="/gerencia" element={<ProtectedRoute modulo="gerencia"><Gerencia /></ProtectedRoute>} />
        <Route path="/clasificacion" element={<ProtectedRoute modulo="clasificacion"><Clasificacion /></ProtectedRoute>} />
        <Route path="/colaborador" element={<ProtectedRoute modulo="colaborador"><TableroColaborador /></ProtectedRoute>} />
        <Route path="/devoluciones" element={<ProtectedRoute modulo="devoluciones"><Devoluciones /></ProtectedRoute>} />
        <Route path="/tableros" element={<ProtectedRoute modulo="tableros"><Tableros /></ProtectedRoute>} />
        <Route path="/configuracion" element={<ProtectedRoute modulo="configuracion"><Configuracion /></ProtectedRoute>} />
        <Route path="/usuarios" element={<ProtectedRoute modulo="usuarios"><Usuarios /></ProtectedRoute>} />
        <Route path="/auditoria" element={<ProtectedRoute modulo="auditoria"><Auditoria /></ProtectedRoute>} />
        <Route path="/seguridad" element={<ProtectedRoute modulo="seguridad"><Seguridad /></ProtectedRoute>} />
        <Route path="/resumenes" element={<Navigate to="/" replace />} />
        <Route path="/bonificaciones" element={<ProtectedRoute modulo="bonificaciones"><Bonificaciones /></ProtectedRoute>} />
        <Route path="/formacion" element={<ProtectedRoute modulo="formacion"><Formacion /></ProtectedRoute>} />
        <Route path="/empaque" element={<ProtectedRoute modulo="empaque"><Empaque /></ProtectedRoute>} />
        <Route path="/ayuda" element={<ProtectedRoute modulo="ayuda"><Ayuda /></ProtectedRoute>} />
      </Route>
    </Routes>;
  return <>{cuerpo}{splash}</>;
}
