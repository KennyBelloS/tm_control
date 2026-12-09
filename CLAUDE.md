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

## Formación (temporada)
- Módulo `/formacion` visible con temporada activa (Administrador, Ingeniero, Profesional, Supervisor, Formador). Tabla `bon_formacion` en la BASE DE BONIFICACIONES (`supabase/formacion_bonificaciones.sql`), por `/api/bonificaciones` (lectura: todos; escritura: Administrador, Ingeniero, Digitador o edición «editar»).
- Mientras alguien está en formación no cuenta en Ranking ni alertas de bajo rendimiento (`lib/db.js` → `sinFormacion`). La liquidación de Bonificaciones NO cambia (el usuario lo pidió así).
- La Curva de aprendizaje vive en Formación (salió del TIC; `?vista=curva` del TIC redirige).

## Indirectos · Aseguramiento
- Módulo `/indirectos`: auditorías Cumple / No Cumple del personal indirecto, desde el Excel «Aseguramiento_Indirectos_TM» (hoja BD + listas OPERARIOS/SUPERVISORES). Tablas `ind_auditoria` e `ind_lista` en la BASE DE BONIFICACIONES (`supabase/indirectos_bonificaciones.sql`), por `/api/bonificaciones` (lectura: roles de Indirectos; escritura: Administrador, Ingeniero, Digitador o edición «editar»).
- La conformidad es el % que trae el Excel (`conf_proceso`, con pesos de la app de auditoría). Análisis puro en `src/lib/indirectos/analisisInd.js` (reglas visibles en pantalla).

## Presentar en televisor
- Mientras Presentar está abierto, `html[data-presentando]`: `gama-baja.css` no aplica (todas sus reglas llevan `:not([data-presentando])`), así el carrusel de personas, las barras y la decoración festiva se mueven en el televisor. La regla global de `prefers-reduced-motion` tampoco aplica mientras se presenta.
- Televisores: `public/tv-inicial.js` (después del meta viewport) marca `html[data-tv]` y fuerza ancho 1280 si el navegador reporta < 1024; las media queries de escritorio incluyen `(min-width:641px) and (pointer:none)`. `src/lib/sinColorMix.js` resuelve `color-mix()` solo en navegadores que no lo soportan (para probarlo en PC: `localStorage.tm_probar_colormix = '1'`).
