/**
 * "NUEVO" — parte PURA: qué funciones llevan la insignia «Nuevo» y hasta cuándo. Cada función nueva se anota aquí con la versión en que llegó;
 * la insignia se muestra desde la fecha de esa versión (la del Historial de cambios) y se quita sola a los DIAS_NUEVO días.
 */
export const DIAS_NUEVO = 2;
/** id → versión en que llegó. Las claves de módulos del menú (ayuda, resumenes…) son las mismas del Sidebar. */
export const FUNCIONES_NUEVAS = {
  'hora-datos': '1.70.4',               // Dashboard: la tarjeta Total Tallos dice la hora de los datos (ej. 11:00 a. m.)
  'tabla-estandar': '1.70.3',           // Configuración: «Descargar esta tabla» debajo de cada tabla (lo que está en pantalla)
  'ficha-curva': '1.70.2',              // Ficha «Rendimientos esperados · curva de aprendizaje» (clasificación y boncheo): imagen, PDF, Word y Excel
  'matriz-descarga': '1.70.1',          // Control por formador: curva grande debajo de la matriz y descarga en imagen/PDF
  'tablero-formadores': '1.70.0',       // Tableros → «Formadores»: cómo le va a cada formador con su gente (Excel, imagen, PDF)
  'plan-trabajo': '1.70.0',             // Plan de trabajo de 9 días con etapas, fichas (qué es cada tema, 7 pasos, ayuda frecuente, desglose)
  'material-caja': '1.70.0',            // Material: caja de herramientas del formador, calculadora de ayuda frecuente, texto de los videos
  'telefono-ventanas': '1.69.1',        // teléfono: «atrás» cierra la ventana abierta, barras bajo la hora del iPhone, zoom real en la Guía, Dojos acostado
  'parejas-dia': '1.69.0',              // Control por formador → «Parejas por día»: qué parejas hubo cada día y su rendimiento y devoluciones
  'calidad-pareja': '1.68.1',           // en Formación la calidad del clasificador en pareja es la del bonchador de ese día
  'formacion-desviacion': '1.68.0',     // desviación +/- frente a lo esperado, grupos por día de ingreso, persona nueva desde Formación
  'control-formador': '1.67.0',         // matriz por formador y grupo con día de curva y la curva al lado
  'formacion-parejas': '1.67.0',        // clasificador en pareja toma rendimiento y devoluciones del bonchador en Formación
  'recargar-limpio': '1.66.2',          // tocar la versión del menú = Ctrl + Shift + R en el teléfono (sin cerrar sesión)
  'ruta-telefono': '1.66.1',            // arreglo: la Ruta de formación ya no queda en blanco en los teléfonos
  'formacion-ingreso': '1.66.0',        // dos fechas (ingreso y formación), etapa de flor nacional, seguimiento desde el ingreso
  'formacion-calidad': '1.66.0',        // calidad de Bonificaciones dentro de Formación (leer o subir el Excel)
  'guia-lectura': '1.66.0',             // Guía de lectura: manual v2.3 + lo que explica cada dojo, sin preguntas
  'formacion-ruta': '1.65.1',           // arreglo: la Ruta de formación vuelve a verse en la app publicada
  'dojos-presentacion': '1.65.0',       // presentación y PDF de los 10 dojos, cartilla renovada, sin audios
  'guia-formacion-ramos': '1.64.1',      // video guía de Formación: Parte 7 (Recetas de ramos y Aprendizaje)
  'formacion-aprendizaje': '1.64.0',     // Formación · Aprendizaje (fuera de temporada) con Recetas de ramos dentro
  'recetas-ramos': '1.63.0',             // Recetas de ramos: la libreta de armado (base de Bonificaciones)
  ayuda: '1.6.0',                      // Cómo se usa: lecciones que avanzan solas, paso a paso, íconos
  resumenes: '1.6.0',                  // Resumen por finca, proceso o persona
  'resumen-alcance': '1.6.0',          // el selector «Por proceso / Por persona»
  'top5-imagen': '1.6.0',              // Top 5: más con código, menos con nombre
  'lecciones-auto': '1.6.0',           // la pestaña Manual: pasa sola a la siguiente lección
  'horario-duracion': '1.6.0',         // el horario con su duración (y miércoles/sábado de 6 a 12)
  perfil: '1.7.0',                     // Mi perfil con avatar de flores
  seguridad: '1.8.0',                  // el tablero de seguridad (con uso de la app, errores y permisos)
  'uso-app': '1.8.0',                  // quién usa la app (ranking) y el comportamiento por persona
  'permiso-persona': '1.8.0',          // Usuarios: solo ver / puede editar por persona
  'hora-a-hora-persona': '1.11.0',       // TIC: la evolución del rendimiento de una persona, hora por hora, de hoy
  simulacro: '1.10.0',                 // Configuración: simulacro de situaciones (solo Administrador)
  precarga: '1.10.0',                  // sin internet: lo que usas queda listo apenas entras
  'avisos-fuera': '1.9.0',             // avisos importantes fuera de la app, a quien el Administrador active
  'eventos-presentacion': '1.9.0',     // la presentación muestra cuándo una línea supera a otra o el rendimiento cambia de golpe
  identidad: '1.12.0',                 // nueva identidad visual (libro de producción), login y correo de recuperación
  mascotas: '1.12.0',                  // mariposa y araña decorativas para personas definidas
  agua: '1.14.0',                      // botones con efecto de agua, fondo del inicio de sesión y recarga
  'cara-turno': '1.14.0',              // la cara que cambia de humor en Producción en vivo
  'plano-mesas': '1.23.0',
  'tablas-tarjetas-movil': '1.27.0',
  'hoja-filtros-movil': '1.28.0',
  'dock-todos-modulos': '1.29.0',
  'firma-visual-modulos': '1.30.0',
  'curva-aprendizaje': '1.31.0',
  'personas-inactivas': '1.32.0',
  'dock-lateral-nomina': '1.33.0',
  'curva-esperado': '1.34.0',
  'calendario-3d': '1.35.0',
  'invernadero-cristal': '1.36.0',
  'pulso-turno': '1.37.0',
  'marco-hoja': '1.38.0',
  'menus-encima': '1.38.1',
  'vuelta-translucido': '1.38.2',
  'escena-siempre-todo': '1.38.3',
  'dock-escondido': '1.38.4',
  'dashboard-todo-visible': '1.38.5',
  'nomina-bien-leida': '1.39.0',
  'curva-parametros': '1.40.0',
  'curva-automatica': '1.41.0',
  'curva-tallos-fijos': '1.41.1',
  'accesos-respaldos': '1.42.0',
  'carga-logo-armado': '1.42.1',
  'entrada-3d': '1.43.1',
  'logo-insignia-verde': '1.43.2',
  'carga-fluida': '1.43.3',
  'cambiar-persona-historico': '1.43.4',
  'festividades-con-color': '1.43.5',
  'carga-festiva': '1.43.6',
  'cambiar-persona-en-edicion': '1.43.7',
  'modulos-sin-trabas': '1.43.8',
  'arranque-festivo': '1.43.9',
  'aviso-actualizacion': '1.43.10',
  'bonificaciones': '1.44.0',
  'bonificaciones-conexion': '1.44.1',
  'bonificaciones-eliminar': '1.44.2',
  'celular-compacto': '1.45.0',
  'bonificaciones-parejas': '1.46.0',
  'personas-nomina-agrega': '1.47.0',
  'clasificador-por-codigo': '1.47.1',
  'parejas-por-linea': '1.47.2',
  'pantalla-carga-login': '1.47.3',
  'bon-error-claro': '1.47.4',
  'almacenamiento-bonificaciones': '1.47.5',
  'barra-movil-flotante': '1.47.6',
  'modo-ligero': '1.48.0',
  'confirmaciones-rosa': '1.48.0',
  empaque: '1.49.0',
  'letras-legibles': '1.49.1',
  'empaque-hora-completa': '1.49.2',
  'layout-pc': '1.49.3',
  'aviso-rosa': '1.49.4',
  'rosa-pc': '1.49.5',
  'rosa-siempre': '1.49.6',
  'rosa-pc-siempre': '1.49.7',
  'letra-legible': '1.49.8',
  'empaque-excel': '1.50.0',
  'tablas-como-pc': '1.50.1',
  'formacion': '1.51.0',
  'formacion-base-bon': '1.51.1',
  'formacion-visual': '1.52.0',
  'empaque-registrar': '1.53.0',
  'empaque-aviso': '1.53.1',
  'buscar-nombre': '1.53.2',
  'nomina-nadie-perdido': '1.53.3',
  'nomina-cuadre': '1.53.4',
  'menos-repetido': '1.53.5',
  'indirectos-aseguramiento': '1.54.0',
  'espacio-bonificaciones': '1.54.1',
  'manual-por-rol': '1.54.2',
  'curva-tal-cual': '1.54.3',
  'bon-diario': '1.55.0',
  'tv-y-curva': '1.55.1',
  'extras-por-id': '1.55.2',
  'escuela-poscosecha': '1.61.0',     // Escuela de poscosecha: camino de lecciones con la identidad del manual
  'dojos': '1.62.0',
  'dojos-certificado': '1.62.1',      // Dojos sin cinturones: sello por dojo y certificado con código                  // Dojos: sellos por dojo, mis errores, meta del día, tablero del formador y certificado
  'cuaderno-aprendizaje': '1.60.0',   // Cuaderno de aprendizaje de poscosecha (reemplaza Aprende)
  'desglose-clasificacion': '1.59.1', // desglose de clasificación: Medir es el paso 2, Observar y despetalar el 3
  'academia-poscosecha': '1.59.0',  // Aprende: manual de poscosecha, dojos con texto, prácticas y evaluación
  'formacion-bitacora': '1.58.0',    // bitácora diaria, código temporal, curva 9 días al 80 %, ruta y material
  'personas-codigos': '1.57.4',      // códigos repetidos + buscar por nombre, código o ID
  'pareja-cualquiera': '1.57.3',     // bonchador y clasificador: cualquier persona de la base
  'formadores-bonchador': '1.57.2',  // «formadores» + cualquier persona como bonchador
  'clave-todo-borrado': '1.57.0',    // eliminar varias cosas a la vez pide la clave + personas solo manufactura/empaque + Devoluciones en el celular
  'historico-completo': '1.56.5',    // el Histórico se lee completo (antes se cortaba en 1.000 registros)
  'copia-con-registro': '1.56.4',    // la copia también guarda el registro de eliminaciones
  'eliminar-con-clave': '1.56.3',    // eliminar pide la clave, queda quién lo hizo y se puede recuperar
  'nada-se-borra': '1.56.2',         // copia completa cada 5 días (las dos bases) + clasificación sin borrados
  'historico-protegido': '1.56.1',   // el histórico ya no se puede borrar + papelera + copia diaria
  'guias-video': '1.56.0',          // Ficha del día (cuánto gana y por qué) + guías en video de Bonificaciones y Formación
  'cargas-anchas': '1.55.3',
  'curva-clara': '1.41.2',
  'logo-y-carga': '1.41.3',
  'movimiento-movil': '1.26.0',
  'hora-a-hora-10am': '1.25.0',
  'eliminar-persona': '1.24.0',  // Personas: botón Eliminar (solo sin historial); cara en barra; presentación sin riel             // Personas: plano de mesas; Rendimientos: colaboradores del turno; Reportes: índice; Dashboard: producción acumulada
  'mapa-rendimiento': '1.22.0',        // Rendimientos: mapa t/h por línea y bloque
  'identidad-modulos': '1.21.0',       // Cada módulo con su color, su banda con colinas y su numeral
  'tema-luminoso': '1.20.0',           // Capa visual luminosa y recuperación de lo original (cara en el anillo, criatura en el resumen, hora de Clasificación)
  'tablero-nuevo': '1.19.0',           // Fase 2 del rediseño: Dashboard con jerarquía y navegación propia del celular
  'riel-nuevo': '1.18.2',              // Fase 1 del rediseño: barra lateral nueva y logo que viaja desde la carga
  'qr-general': '1.17.0',             // TIC: QR general por nombre y QR de persona al instante
  'boton-ultimo-dia': '1.16.1',        // «Ver el último día cargado» se ve completo
  'credencial-tic': '1.16.0',        // credencial QR con todo el TIC
  'escena-colina': '1.15.7',           // inicio de sesión: colina con ramo de rosas, persona con cámara y logo al hacer clic
  'fondo-visible': '1.15.2',           // fondo del inicio de sesión y agua de botones más visibles; criaturas discretas
  'dia-anterior': '1.15.1',            // selector grande «Turno actual / Día anterior» y presentación de carga renovada
  'credencial-qr': '1.15.0',           // TIC: credencial digital con QR, vencimiento real y revocación
  'avisos-masivos': '1.15.0',          // Notificaciones: marcar todas como leídas, eliminar todas y aviso al cargar devoluciones
  incidentes: '1.13.0',                // Seguridad: centro de incidentes agrupados y nuevo estado de protección
  rosas: '1.8.0'                       // Mi perfil con avatares de rosas y el festejo con la acción
};
const ms = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
/** ¿La insignia sigue vigente? Desde el día de la versión hasta antes de cumplirse `dias` días (nunca antes de la fecha). */
export function vigente(fechaISO, hoyISO, dias = DIAS_NUEVO) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fechaISO || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(hoyISO || ''))) return false;
  const d = (ms(hoyISO) - ms(fechaISO)) / 864e5;
  return d >= 0 && d < dias;
}
/** "dd/mm/aaaa" → "aaaa-mm-dd" (null si no es una fecha). */
export const isoDeFecha = f => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(f || '')); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
/** ¿Esta función es nueva hoy? entradas: lo que devuelve novedades(md). */
export function esNueva(id, entradas, hoyISO, registro = FUNCIONES_NUEVAS) {
  const v = registro[id]; if (!v) return false;
  const e = entradas.find(x => x.version === v);
  return !!e && vigente(isoDeFecha(e.fecha), hoyISO);
}
