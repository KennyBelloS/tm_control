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
