# Reglas permanentes del proyecto (Torremolinos Control)

## Colores de la empresa — NO se cambian por ningún motivo
Guía de marca (Falcon Farms · Torremolinos):
- Verde dominante `#3FAC49` (Pantone 361) · Negro `#000000` (Pantone Black) · Rojo `#D71920` (Pantone 168).
- Complementarios recomendados (solo fondos, tipografías y detalles): grises, blanco, tono tierra (≈`#D8BC98`), verdes oscuros/oliva y crema.
Paleta de la aplicación (ya definida en `src/identidad/base.css`, no tocar los valores):
- Verde profundo `#0F3D22` · Verde principal `#166534` · Verde brillante `#2F9E4F` · Verde complementario `#22883F` · Dorado `#C9932B` · Vino `#A91D3A` · Fondo papel `#F5F4EF`.
- El verde protagoniza, el dorado es acento y el vino solo señala alertas o estados negativos.
- **Única excepción:** cuando una festividad está activa, la app SÍ se viste de los colores de esa festividad (`src/styles/fiestas.generated.css`, generado desde `src/lib/fiestas.js`). Sin festividad activa, los colores de la empresa no se tocan.

## Fondos
Lo que va «detrás» de los contenidos (páginas, escenarios) es siempre **blanco o color pastel**. Nada de fondos oscuros nuevos.
- **Excepción pedida por el usuario:** la pantalla de carga/presentación (y el arranque previo) lleva el **fondo verde** de siempre (`#1d7a3b → #166534 → #0F3D22`). No se cambia a blanco.

## Logo
El logo es la **insignia redonda**: aro verde `#3FAC49`, árbol verde `#3FAC49` y flor roja `#D71920` sobre disco blanco (`src/assets/logo-tm.svg`). Nunca se usa el emblema sin aro ni se redibuja con otra forma. La pantalla de carga arma esa misma insignia.

## Barra lateral
La barra lateral verde se queda como está (no se rediseña ni se recolorea).

## Histórico protegido (v1.56.1) — REGLA PERMANENTE
- El histórico NUNCA se borra sin la clave: los botones de eliminar piden la clave y queda registro de quién lo hizo; no se borran bloques viejos ni nada automáticamente.
- BASE PRINCIPAL: `supabase/proteccion_historico.sql` → papelera `papelera_historial` (copia de toda fila editada/borrada) + triggers que rechazan borrados masivos y TRUNCATE en las tablas históricas. Cualquier función nueva que borre datos históricos está prohibida.
- v1.56.2 · NADA SE BORRA por ninguna razón (orden del usuario): ni histórico de boncheo ni de clasificación (clasificación = la ÚLTIMA carga del día; lo que no trae queda en 0, nunca se borra), ni bloques, ni eventos, ni copias.
- BASE DE BONIFICACIONES: `supabase/proteccion_bonificaciones.sql` → papelera `papelera_bon` + mismos bloqueos.
- Copia automática COMPLETA cada 5 días (`DIAS_ENTRE_COPIAS = 5`): TODAS las tablas de las dos bases (`TABLAS` en respaldoGlobal.js, las de Bonificaciones con `base: 'bon'`). El servidor guarda la copia en el bucket `respaldos` de las dos bases. `retenerUltimos` devuelve [] (ninguna copia se borra sola).
- v1.56.3 · ELIMINAR CON CLAVE (orden del usuario): los botones grandes de eliminar existen pero piden la clave (`pedirClave` en `components/PedirClave.jsx`); la base la revisa (`clave_borrado` con hash, `tm_clave_valida` con freno de intentos) y hace el borrado en `borrar_con_clave` / `permitir_borrar_copia` / servidor → `tm_borrar_permitido` (Bonificaciones). Toda eliminación queda en `registro_borrados` (quién) y en la papelera; Auditoría → «Registro de eliminaciones» lo muestra y «Recuperar» usa `recuperar_de_papelera`. Nunca poner la clave en el código de la app.
- v1.57.0 · Eliminar VARIAS filas a la vez pide la clave (`lib/claveBorrado.js`); quitar UNA cosa no (orden del usuario: «solo contraseñas en cosas masivas, no en una asignación de parejas»). Base principal → `permisoBorrado()` (RPC `pedir_permiso_borrado`, permiso de 2 min; trigger `tm_exigir_clave` AFTER DELETE con tabla de transición rechaza >1 fila sin permiso en personas, rendimiento_historico, curva_manual, asignaciones_clasificador, formadoras, asignaciones_diarias). Bonificaciones → el servidor cuenta las filas y pide `clave` si son >1 (salvo `BORRADO_INTERNO`). Toda función nueva que borre varias filas debe pedir la clave. SQL `supabase/clave_todo_borrado.sql`.
- v1.57.0 · Personas: solo manufactura, empaque (y formación). La nómina no agrega otras áreas; las de otras áreas ya cargadas se eliminan con `borrar_personas_con_clave` (solo si no tienen registros).

## Funciones y datos
- No eliminar funciones ni ocultar información; no inventar datos. Si algo no tiene datos, mostrar un estado vacío honesto.
- Cambios de base de datos: solo como SQL entregado en el chat; nunca ejecutados por el asistente.
- Reportes y vistas secundarias se muestran plegadas hasta que la persona las abre.

## Pantalla de carga
Solo `transform` y `opacity` en sus animaciones (nada de filtros, blur, sombras o clip-path animados). Colores solo de la paleta: verdes `#22883F/#166534/#0F3D22`, dorado `#C9932B`, insignia `#3FAC49` + `#D71920`. Mientras está al frente, `html[data-splash]` pausa y oculta la app de atrás.

## Fluidez
- Animaciones infinitas: solo `transform` y `opacity`. Nada de animar sombras, filtros, fondos, anchos ni trazos en bucle; nada de `backdrop-filter` en elementos fijos ni `mix-blend-mode` sobre todo el contenido. `src/styles/fluidez.css` va siempre al final.
- Los bucles de JavaScript (requestAnimationFrame) deben detenerse cuando no hay nada que mover y no pasar de ~30 cuadros por segundo.
- La pantalla de carga debe crearse una sola vez (misma posición en el árbol de React en todos los retornos de App).

## Festividades
Traen colores propios (solo mientras están activas), emoji real, partículas y saludo. El adorno del logo es el emoji de la festividad sobre el logo (`.rail-cab::before`).

- Splash: en festividad toma los colores de la fecha (`--sp-a/b/c/oro` desde `--primary*`/`--gold`) y orbitan sus emojis; sin festividad, verde de marca. Solo transform/opacity.

## Bonificaciones (temporada)
- Módulo `/bonificaciones` (Administrador e Ingeniero) visible solo con una temporada activa (`bon_temporadas.activa`, se activa en Configuración). Con temporada activa: `html[data-modo-rendimiento]` (sin aurora ni aura; si hay festividad activa, CapaAmbiente `ligero` con sus partículas; entradas de módulo se conservan).
- Motor puro en `src/lib/bonificaciones/calculo.js`, validado contra el Excel MD 2026 (4.853 filas al centavo). Cambios al cálculo → `npm run probar-bonificaciones`.
- Tablas `bon_*` en una BASE APARTE (segundo proyecto Supabase; SQL `supabase/bonificaciones_base_aparte.sql`, RLS sin políticas). El navegador NUNCA se conecta a ella: todo pasa por `/api/bonificaciones` (Vercel, verifica sesión/rol en la base principal; variables `BON_SUPABASE_URL` y `BON_SUPABASE_SERVICE_ROLE_KEY`). Cliente: `src/lib/bonificaciones/baseBon.js`.
- Meta/ejecutado global se confirman a mano (la app solo sugiere).
- Parejas: `bon_dia_persona.pareja` (fila del clasificador; null = la de Líneas, 0 = sin pareja). Rol del día automático por pareja solo para base BONCHADOR/CLASIFICADOR. Inactivos de `personas` (inactivo_desde) retiran de la temporada. Pruebas: `npm run probar-bonificaciones` (39) + comparación con el Excel (4.853 filas).

## Guías en video y ficha del día (v1.56.0)
- `public/guias/bonificaciones.mp4` y `public/guias/formacion.mp4` (+ .jpg de portada): videos reales grabados sobre la copia de prueba (Playwright + leyendas ASS). Capítulos en `src/lib/guias.js`. v1.64.1: la Parte 7 (Recetas de ramos y Aprendizaje) se grabó aparte y se unió al video anterior (pipeline viejo perdido). v1.65.0: tramo «Material» (8:49–9:09) reemplazado por Presentación · Cartilla · Material (grabar8.py), `rev: 8`. Formación · Aprendizaje tiene el botón (`temporadaId="aprendizaje"`, `auto={false}`). `GuiaVideo.jsx` muestra el botón «Video guía» y se abre sola la primera vez por temporada (`localStorage tm_guia_<modulo>_<temporadaId>`); Configuración la abre al activar una temporada. Los .mp4 NO entran al precache del service worker.
- `components/bonificaciones/ReciboDia.jsx`: ficha del día por persona (Diario y Liquidación), lee las filas de `liquidar()` (no recalcula nada).

## Formación (temporada)
- Módulo `/formacion` visible con temporada activa (Administrador, Ingeniero, Supervisor, Formador — v1.65). Tabla `bon_formacion` en la BASE DE BONIFICACIONES (`supabase/formacion_bonificaciones.sql`), por `/api/bonificaciones` (lectura: todos; escritura: Administrador, Ingeniero, Digitador o edición «editar»).
- Mientras alguien está en formación no cuenta en Ranking ni alertas de bajo rendimiento (`lib/db.js` → `sinFormacion`). La liquidación de Bonificaciones NO cambia (el usuario lo pidió así).
- La Curva de aprendizaje vive en Formación (salió del TIC; `?vista=curva` del TIC redirige).
- v1.58: curva automática (`lib/curvaParametros.js` → `pctProgresivos`, S logística, 9 días al 80 % por defecto; `auto:false` = ajustada a mano). Bitácora diaria `bon_formacion_dia` (BONIFICACIONES, `supabase/formacion_bitacora_bonificaciones.sql`, única por formación+fecha). Escriben `BITACORA_EDITAN` en `api/bonificaciones.js` (admin, ingeniero, digitador, supervisor, formador). El **código temporal** (`codigo_persona_id`) solo cuenta dentro de Formación (`lib/formacion.js` → `analizarFormacion`): ese día la producción y devoluciones del dueño del código pasan a la persona en formación. No tocar Rendimientos/Ranking/Bonificaciones por esto.
- v1.62 · La pestaña `?vista=aprende` se llama **Dojos** (antes «Escuela de poscosecha»; mismo `EscuelaForm.jsx`/`lib/escuela.js`). Sello por dojo completo (`Sello`, clase `es-insignia`, color del capítulo; `dojosCompletos`; sin cinturones, pedido del usuario v1.62.1), banco «Mis errores» (`errores` en `tm_escuela_v1`, `tarjetasDeErrores`), meta del día `META_DIA`/`xpDia`, sonidos `lib/sonidos.js` (`tm_dojos_sonido`), audio original `DOJO_AUDIO`, «Tablero del formador» que lee la nota de la bitácora (`Dojos: …`, y también la vieja `Escuela: …`) y certificado imprimible al terminar las 24 lecciones, con código `TM-DOJ-AAMM-XXXXX-V` (`codigoCertificado`/`codigoValido`/`certificadoDe`, guardado en `tm_escuela_v1`). No usar la clase `.es-sello` (ya existe para otro sello). La nota nueva se escribe como «Dojos: …».
- v1.61 · (antes) La pestaña `?vista=aprende` era la **Escuela de poscosecha** (`components/formacion/academia/EscuelaForm.jsx`, contenido `lib/escuela.js`, estilos `styles/escuela.css`, recursos `public/formacion/escuela/`: fotos del manual `fotos/pXX_NNNN.webp`, `rosas_<unidad>.webp` teñidas, mascota, madera). **Excepción de marca pedida por el usuario, solo para esta pestaña:** usa la identidad del Manual de Poscosecha (Anton/Poppins con `@fontsource`, colores de capítulo #E8553A #E0368F #3FA535 #2F6DB5 #7B4FA3 #1FB5B5 #EE8A1D, mascota). Avance por aprendiz en `localStorage tm_escuela_v1`; al terminar una lección de una persona en formación se anota en su bitácora (`guardarDia`, une tema y «Escuela: …» en la nota). El Cuaderno queda como «Cartilla para imprimir».
- v1.60 · (antes) La pestaña `?vista=aprende` era el **Cuaderno de aprendizaje** (`components/formacion/academia/CuadernoForm.jsx`, contenido en `lib/cuaderno.js`, estilos `styles/cuaderno.css`; notas/sellos/nombre en `localStorage tm_cuaderno_v1`; datos investigados con `FUENTES`). Los juegos (`JuegosAcademia.jsx` → `PracticaEnLinea`) y la evaluación (`AcademiaForm.jsx` → `Evaluacion`) se reutilizan dentro de las páginas. Material ya no tiene las fotos de las fichas (pedido del usuario).
- v1.59 · (antes) Pestaña «Aprende» (`components/formacion/academia/`): contenido en `lib/academia.js` (capítulos del Manual de Poscosecha, banco de preguntas, juegos); láminas en `public/formacion/manual/`, textos de los audios con tiempos en `public/formacion/material/textos/*.json` (Whisper; corregir aquí si una palabra quedó mal), subtítulos `.vtt` de los videos. Si audio y manual no coinciden, manda el manual. La evaluación se guarda en la bitácora con `guardarDia` (une con lo ya anotado). Progreso por dispositivo: `localStorage tm_academia_v1`.
- Pestañas Ruta de formación (`public/formacion/ruta.html` en iframe) y Material (`public/formacion/material/`, ≈33 MB, fuera del precache del service worker: `globIgnores 'formacion/**'`). Contenido del plan y listas en `lib/formacionContenido.js`.

## Formación · Aprendizaje (fuera de temporada) y Recetas de ramos («Mesa de armado»)
- v1.64 (orden del usuario): Recetas de ramos vive DENTRO de Formación, en los dos módulos. `/aprendizaje` (`pages/FormacionBasica.jsx`, key `aprendizaje`; v1.65: Administrador, Ingeniero, Supervisor y Formador) = la Formación de todo el año: pestañas ramos, aprende (Dojos en práctica libre, `lista=[]`, `sinBitacora`), ruta, material. En el menú lleva `sinTemporada: true` (filtro `!m.sinTemporada || !temporada` en Sidebar, NavegacionMovil y PaletaComandos): se apaga con temporada activa y vuelve al cerrarla; la de temporada (`/formacion`) sin temporada redirige aquí. Formación de temporada tiene la pestaña `?vista=ramos`. `RecetasRamos incrustado` (export de `pages/Ramos.jsx`); `/ramos` redirige a `/formacion?vista=ramos` o `/aprendizaje?vista=ramos`.
- Datos de Recetas (v1.65: los mismos 4 roles de Formación; `MODULOS.ramos`). Datos en la BASE DE BONIFICACIONES: `ram_catalogo`, `ram_receta`, `ram_rosa`, `ram_verde`, `ram_foto`, `ram_version` (`supabase/ramos_bonificaciones.sql` + `ramos_bonificaciones_semilla.sql`), por `/api/bonificaciones`. Corrigen: Administrador, Ingeniero, Digitador, Supervisor, Formador, super_empaque, formador_empaque o edición «editar» (`RAM_EDITAN` en la API y en `lib/ramos/datosRamos.js`).
- NADA se borra: triggers `ram_no_borrar` rechazan DELETE/TRUNCATE; la API no deja `delete` en `ram_*`; quitar = `activo:false`, archivar = `archivado:true`; cada guardado inserta la receta completa en `ram_version` (no se modifica).
- Fotos: almacenamiento privado `ramos-fotos` de la base de Bonificaciones; ops `ram_foto_subir` / `ram_foto_urls` (enlaces de 1 h; `img-src` permite `https://*.supabase.co`).
- Reglas puras en `src/lib/ramos/` (conteo, distancia, colores, disposicion, buscar; vienen de «ramos-finca»). Dibujo SVG sin librerías de animación (solo transform/opacity). Sin SQL: muestra `libretaOriginal.json` solo lectura; sin internet: copia `tm_ramos_cache_v1`.

## Indirectos · Aseguramiento
- Módulo `/indirectos`: auditorías Cumple / No Cumple del personal indirecto, desde el Excel «Aseguramiento_Indirectos_TM» (hoja BD + listas OPERARIOS/SUPERVISORES). Tablas `ind_auditoria` e `ind_lista` en la BASE DE BONIFICACIONES (`supabase/indirectos_bonificaciones.sql`), por `/api/bonificaciones` (lectura: roles de Indirectos; escritura: Administrador, Ingeniero, Digitador o edición «editar»).
- La conformidad es el % que trae el Excel (`conf_proceso`, con pesos de la app de auditoría). Análisis puro en `src/lib/indirectos/analisisInd.js` (reglas visibles en pantalla).

## Presentar en televisor
- Mientras Presentar está abierto, `html[data-presentando]`: `gama-baja.css` no aplica (todas sus reglas llevan `:not([data-presentando])`), así el carrusel de personas, las barras y la decoración festiva se mueven en el televisor. La regla global de `prefers-reduced-motion` tampoco aplica mientras se presenta.
- Televisores: `public/tv-inicial.js` (después del meta viewport) marca `html[data-tv]` y fuerza ancho 1280 si el navegador reporta < 1024; las media queries de escritorio incluyen `(min-width:641px) and (pointer:none)`. `src/lib/sinColorMix.js` resuelve `color-mix()` solo en navegadores que no lo soportan (para probarlo en PC: `localStorage.tm_probar_colormix = '1'`).

## Dojos · presentación, PDF y cartilla (v1.65)
- Formación y Formación · Aprendizaje: solo Administrador, Ingeniero, Supervisor y Formador (`lib/roles.js`).
- Los «Dojos en audio» se quitaron (archivos y reproductor). Contenido en `src/lib/presentacion.js` (58 diapositivas) → `PresentacionDojos.jsx` (perezoso; Presentar/Leer/Imprimir) y PDF ya hecho `public/formacion/dojos_presentacion.pdf` (regenerar si cambia el contenido: modo Leer + `page.pdf` 1280×720).
- Ilustraciones en `components/formacion/academia/Ilustraciones.jsx` + `styles/ilustraciones.css` (las usan cartilla, Dojos y presentación). La cartilla (`CuadernoForm`, perezosa) usa Anton/Poppins y los colores de capítulo de los Dojos.
- v1.65.1: `public/formacion/ruta.html` va en un iframe de la misma app: tiene su propia regla en `vercel.json` (`frame-ancestors 'self'`, `X-Frame-Options: SAMEORIGIN`; la regla global la excluye con `/((?!formacion/ruta\.html$).*)`), `frame-src` incluye `'self'` y su JS vive en `ruta.js` (la CSP `script-src 'self'` bloquea scripts en línea). Cualquier HTML nuevo en `public/` que se muestre en la app necesita lo mismo.

## Formación · ingreso, flor nacional, calidad y Guía de lectura (v1.66.0)
- `bon_formacion.fecha_ingreso` y estado `'nacional'` (SQL BONIFICACIONES `supabase/formacion_ingreso_bonificaciones.sql`; `fecha_inicio` = fecha de formación, puede ir vacía en nacional; índice único abierto = formacion|nacional). Nacional NO se analiza (`Formacion.jsx` filtra `f.fecha_inicio`), sale en `ctx.nacional` (`datosIngreso`). Exclusión de Ranking/alertas desde `fecha_ingreso` (`periodosFormacion`). `pasarAFormacion`, `reabrirFormacion(id, f)`.
- Calidad = `bon_dia_persona.calidad` de la temporada (la de Bonificaciones; se lee, no se copia). La API deja a los roles de Formación (admin, ingeniero, supervisor, formador) leer SOLO `select 'fecha,colaborador_id,calidad'` (`SEL_CALIDAD`). Subir desde Formación: `CalidadForm.jsx` reutiliza `CargaArchivoBon` (solo admin/ingeniero; estilos en `styles/cargaBon.css`). Mínimo marcado 70 % (`CALIDAD_MINIMA`).
- Guía de lectura: `components/formacion/academia/GuiaLectura.jsx` + `styles/guiaLectura.css`, datos `src/lib/guiaLectura.js` GENERADO por `rf_tools/generar_guia.py` desde el Manual v2.3 (páginas `public/formacion/guia/pNN.webp`, 36 págs, sin índice ni autoevaluación) y las transcripciones `material/textos/*.json` (despetale corregido a máximo 3). Glosario de `lib/academia.js` (marcas precalculadas: el render debe ser puro, React StrictMode renderiza dos veces). Avance `localStorage tm_guia_lectura_v1`. Pestaña `?vista=guia` en los dos módulos.
