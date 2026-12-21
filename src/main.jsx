import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { iniciarActualizacionAutomatica } from './lib/actualizacionApp';
import { iniciarGama } from './lib/gama';
iniciarGama();
try { navigator.storage?.persist?.(); } catch { /* el navegador no lo permite */ }     // pide que el celular NO borre la sesión guardada cuando le falta espacio o memoria                                            // antes de pintar nada: decide si el equipo corre en modo ligero
import '@fontsource-variable/inter';                      // tipografía propia (se sirve desde la app)
import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/instrument-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import './index.css';
import './styles/sistema-diseno.css';          // tokens y componentes refinados
import './styles/navegacion-y-uso.css';
import './styles/devoluciones.css';          // módulo de devoluciones
import './styles/colaborador.css';           // tablero integrado del colaborador
import './styles/flor-meta.css';             // la flor de la meta
import './styles/presentacion-festiva.css';  // Presentar festivo, hitos
import './styles/presentacion-devoluciones.css';   // devoluciones en Presentar
import './styles/interactividad.css';        // avisos, tooltips de gráficos, filas marcables
import './styles/menu-adaptable.css';          // menú lateral: todos los módulos a la vista con cualquier zoom
import './styles/encabezado.css';            // encabezado en una fila + índice lateral        // navegación, tablas, atajos, indicador en vivo (usa los mismos colores)
import './styles/tema-oscuro.generated.css';   // equivalentes oscuros de los colores fijos (generado)
import './styles/tema-oscuro.css';             // tokens y ajustes del tema oscuro
import './styles/fiestas.generated.css';     // paletas de las festividades (generado)
import './styles/efectos.css';               // capa ambiental, 3D, saludo, panel y adornos festivos
import './styles/auditoria-respaldo.css';    // respaldo global y vaciado de la base de datos
import './styles/clasificadores.css';        // asigna un clasificador a un bonchador
import './styles/notificaciones.css';        // campana de notificaciones
import './components/presentacion/eventos-presentacion.css';   // cartel de eventos y hora de la clasificación en la presentación
import './styles/simulacro.css';             // simulacro de situaciones (Configuración, solo Administrador)
import './styles/avisos.css';                // avisos fuera de la app (Usuarios y Mi perfil)
import './styles/perfil.css';               // avatares de flores, Mi perfil y festejo
import './styles/credencial.css';           // TIC: credencial QR y credencial pública
import './styles/seguridad.css';             // tablero de seguridad
import './styles/horaphora.css';             // TIC: Hoy, hora a hora
import './styles/ejecutivo.css';            // resumen ejecutivo tipo correo
import './styles/novedades.css';            // novedades: versión destacada y línea de tiempo
import './styles/conexion.css';             // aviso de conexión
import './styles/bienvenida.css';           // pantalla de bienvenida al iniciar sesión
import './styles/movil-barra.css';          // barra superior compacta del celular
import './styles/aprende.css';              // manual interactivo (lecciones y simuladores)
import './styles/recorrido.css';            // recorrido animado de Cómo se usa
import './styles/ayuda.css';                 // pantalla Cómo se usa (el manual)
import './styles/vistaprevia.css';           // vista previa de las imágenes (igual a la foto descargada)
import './styles/resumenes.css';             // resúmenes
import './styles/movil-app.css';             // áreas seguras del iPhone, app instalada, notificaciones y login en celular
import './identidad/iconos.css';
import './identidad/iconos-empaque.css';           // íconos propios (mismos nombres fa-*)
import './identidad/base.css';
import './identidad/calendario.css';
import './identidad/login-original.css';
import './identidad/splash.css';
import './identidad/criaturas/resumenvivo.css';
import './identidad/produccion/turnovivo.css';
import './identidad/produccion/historico.css';
import './identidad/produccion.css';
import './identidad/paginas.css';
import './identidad/seguridad.css';             // identidad visual: libro de producción
import './identidad/riel.css';              // navegación lateral reconstruida (fase 1)
import './identidad/tablero.css';           // composición del Dashboard (fase 2)
import './identidad/movil.css';             // navegación del celular (fase 2)
import './identidad/luminoso.css';         // capa visual luminosa (v1.20), siempre al final
import './identidad/modulos.css';          // identidad por módulo (v1.21), siempre al final
import './identidad/experiencia.css';             // v1.26: entradas, revelado al desplazar, celular compacto
import './identidad/profundidad.css';             // v1.27: profundidad, controles táctiles, pétalos, lectura de gráficos
import './identidad/curva.css';                   // v1.31: TIC → Curva de aprendizaje
import { activarProfundidad } from './lib/profundidad';
import { instalarAgua } from './identidad/agua/agua';
import './styles/cambiar-persona.css';          // v1.43.4: cambiar la persona de un registro del Histórico
import './styles/movil-compacto.css';          // v1.45: celular compacto (barra inferior, tablas en rejilla, áreas seguras del iPhone)
import './styles/movil-ordenado.css';          // v1.50: celular con el menú al lado izquierdo (como antes) y pantallas ordenadas
import './styles/guia-video.css';
import './styles/clave.css';                     // v1.56.3: clave para eliminar + registro de eliminaciones               // v1.56.0: guías en video de Bonificaciones y Formación
import './styles/fluidez.css';                  // v1.43.4: fluidez (animaciones solo con opacidad/transform), SIEMPRE al final
import ErrorBoundary from './components/ErrorBoundary';
import { aplicarAjustesIniciales } from './lib/ajustesUI';
import { aplicarAjustesEfectos } from './lib/efectos';
import { aplicarModoRendimiento } from './lib/temporada';
import './styles/bonificaciones-modo.css';     // v1.44: modo rendimiento en temporada (va después de fluidez.css)
import './styles/legibilidad.css';           // letras pequeñas más grandes y claras
import './styles/gama-baja.css';               // v1.48: modo ligero para televisores y equipos de pocos recursos (SIEMPRE el último)
import { iniciarSinColorMix } from './lib/sinColorMix';
iniciarSinColorMix();                                              // televisores con navegador viejo: resuelve color-mix() para que no salga todo en blanco
aplicarAjustesIniciales();   // menú y densidad recordados, antes de dibujar (evita el parpadeo)
aplicarAjustesEfectos();     // efectos y festividad recordados (también antes de dibujar)
aplicarModoRendimiento();    // temporada de bonificaciones activa → modo rendimiento desde el primer cuadro
instalarAgua();              // efecto de agua en los botones marcados con data-agua
ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>);

iniciarActualizacionAutomatica();                 // la app instalada se actualiza sola cuando hay una versión nueva
activarProfundidad();                             // inclinación suave de tarjetas y tablas-tarjeta en el celular
