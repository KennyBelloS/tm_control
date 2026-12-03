# Identidad visual · «Libro de producción de la finca» (v1.47.3)

Cambio **solo visual**: no se tocó lógica, consultas, autenticación, permisos, roles, Supabase, variables de entorno ni notificaciones. Los colores de marca (verde `--primary`, dorado `--gold`, vino `--accent`) siguen siendo los mismos.

## Idea
La app se lee como el cuaderno de campo de la finca: papel cálido con grano, filete vino al margen, doble filete bajo el encabezado, números en tipografía de libro, etiquetas en monoespaciada y los **surcos** (hileras de rosas en perspectiva) como motivo propio.

## Dónde vive (todo en `src/identidad/`, se importa al final de `main.jsx`)
| Archivo | Qué hace |
|---|---|
| `iconos.css` | ~200 íconos propios (trazo fino + acento dorado) con los **mismos nombres `fa-*`**: ningún JSX tuvo que cambiar. Reemplaza Font Awesome (dependencia eliminada). |
| `base.css` | Tokens (`--f-display` Newsreader, `--f-ui` Instrument Sans, `--f-mono` DM Mono, `--papel`, `--regla`), papel, menú lateral numerado, encabezado, tira de cifras, paneles, tablas, formularios, saludo y resumen en vivo. Respeta el tema oscuro y **protege la Presentación** (`.presentacion-overlay` conserva su tipografía). |
| `login.css` + `pages/Login.jsx` | Login a dos páginas (surcos + formulario). Mismo `iniciarSesion(usuario, contraseña)`. |
| `Marcas.jsx` | Medallas 1-2-3, corona, trofeo, brote (ánimo de la meta), franja del día y sello festivo: sustituyen a los emojis. |
| `Surcos.jsx` | Dibujo generativo de los surcos. |
| `Mascota.jsx` + `mascotas.css` | Mariposa y araña (SVG propio + animación CSS). |

## Mascotas
Reglas en **un solo archivo**: `src/lib/mascotas.js` (por nombre de pila/usuario o por rol).
- **Luisa** → mariposa rosa vino · **Alejandro** → mariposa verde · **rol Formador** → mariposa dorada · **Kenny** → araña.
- Salen en el saludo del Dashboard y cruzan cualquier pantalla de vez en cuando (la mariposa vuela; la araña baja de un hilo y sube).
- Solo `transform`/`opacity`, `pointer-events:none`, `aria-hidden`. Con «reducir movimiento» del sistema quedan **quietas** (comprobado: 0 animaciones activas).
- Para dar o quitar una mascota: editar `NOMBRES` / `ROLES` en `mascotas.js`. No cambia permisos ni datos.

## Correo «Restablecer contraseña»
Archivo: `supabase/email-templates/restablecer-contrasena.html` (HTML con tablas y estilos en línea, sin imágenes remotas salvo el logo `public/logo-correo.png`, que se sirve desde `{{ .SiteURL }}`).
1. Supabase → **Authentication → Email Templates → Reset Password**.
2. Pega el contenido del archivo en *Message body* y, en *Subject*, por ejemplo: `Elige tu nueva contraseña · TMControl`.
3. Verifica que **Site URL** (Authentication → URL Configuration) sea la dirección real de la app, para que el logo cargue.
4. Conserva las variables `{{ .ConfirmationURL }}` (enlace real con el token), `{{ .Email }}` y `{{ .SiteURL }}`: no las cambies.
Probado renderizado en escritorio y en 380 px.

## Cómo se probó
- `npm run build` (Vite) sin errores · `verificar-manual` y `verificar-arranque` en verde.
- 20 pantallas recorridas con roles administrador, ingeniero y formador (backend simulado): sin errores de consola.
- Capturas antes/después en escritorio y celular; correo renderizado en dos anchos; modo «reducir movimiento» comprobado.

## Para quien continúe
- Un color nuevo = un token en `:root` de `base.css`; no se escriben colores sueltos.
- Ícono nuevo = una entrada en el generador de `iconos.css` (mismo nombre `fa-*`).
- Antes de tocar `base.css`, abrir una pantalla en tema claro, oscuro y celular.


## Segunda iteración (v1.13.0)
- **Criaturas** (`src/identidad/criaturas/`): motor de canvas con resortes, vuelo en curva de Bézier y patas con IK; la araña cuelga de un hilo tenso (péndulo). Un «director» (reposo → ir → toma → lleva → suelta → vuelve) lleva una cifra del `ResumenVivo` al escenario. Se pausa fuera de pantalla o en pestaña oculta y respeta `prefers-reduced-motion`. Solo para quienes define `lib/mascotas.js`.
- **Centro de incidentes**: `lib/incidentes.js` (puro) agrupa en la capa visual los registros de `seguridad_actividad.recientes`; no toca el registro, consultas ni tablas. Limitación: el detalle cubre los 25 registros más recientes que devuelve la RPC; para más historia haría falta ampliar el límite en el backend (requiere autorización).
- **Mesa 0**: `lib/mesa.js` (`mesaVisible`, `mesaTexto`) la oculta solo al mostrar; no filtra filas ni cambia totales.
- **Imágenes**: la app no usa fotografías; todo es dibujo propio (íconos, marcas, surcos, criaturas).


## Tercera iteración (v1.14.0)
- **Inicio de sesión**: `pages/Login.jsx` vuelve al original (solo se añadió `<FondoAgua />` y `data-agua` en el botón). `identidad/login-original.css` neutraliza lo global de la nueva identidad dentro de `.login-pantalla`. El fondo (`identidad/agua/FondoAgua.jsx`) lee `--primary-dark/--primary-light` para usar los mismos verdes.
- **Efecto de agua** (`identidad/agua/agua.js`): referencia = panel que ondula al pasar el cursor por un botón. Marca un botón con `data-agua="<selector del contenedor>"` (y `data-agua-fuerza`) y el contenedor entero ondula con un filtro SVG (turbulencia + desplazamiento) que solo existe mientras dura. Hoy: Entrar, Presentar, Subir Reporte Boncheo, Revisar de nuevo. Táctil: se dispara al tocar y se calma solo. Con «reducir movimiento» no hace nada.
- **Recarga**: `index.html` pinta el verde desde el primer instante; `SplashScreen.jsx` muestra el logo ya decodificado (sin texto alternativo), anillos de agua y un mensaje que refleja el estado real.
- **Cara del turno** (`identidad/CaraTurno.jsx`): mismos umbrales que el emoji original (≥100, ≥60, ≥30, resto). No hay estados «cansada» ni «sorprendida» propios porque la app no los calcula: la sorpresa es solo la transición cuando el estado mejora.
- **Criaturas**: `mantis.js` nueva (Alejandro); `arana.js` con dibujo nuevo y `susto()`; `CriaturaBorde` usa todo el lienzo. Prioridad de personaje: nombre > rol (`lib/mascotas.js`); roles con mariposa: formador e ingeniero.


## Cuarta iteración (v1.15.0)
- **Agua v2** (`identidad/agua/agua.js`): `data-agua-fuerza` es un multiplicador (1 = 120 px de desplazamiento pico; se usa 0,25–0,3). Cadena de filtros SVG con luz puntual animada.
- **Araña** (`criaturas/arana.js`, `AranaEscena.jsx`): lienzo fijo; cinemática inversa de dos segmentos por pata, marcha de tetrápodos alternos; coreografía `pedirTrae`. Con `prefers-reduced-motion` se cambia el contenido directamente.
- **Producción en vivo** (`identidad/produccion/TurnoVivo.jsx`, `turnovivo.css`): `Dashboard.jsx` agrupa por `hora_fin`; móvil ≤720 px con rejilla y carrusel propio.
- **Credencial QR**: `lib/credencialQr.js`, `components/colaborador/CredencialQR.jsx`, `pages/Credencial.jsx` (ruta pública `/credencial#token`), SQL con RLS y RPC `credencial_publica` / `revocar_credencial`.
- **Notificaciones**: `lib/useNotificaciones.js` (`leerTodas`, `eliminarTodas`), `NotificationBell.jsx`, evento `devoluciones` en `eventosApp.js`, aviso desde `CargaDevoluciones.jsx` con antirrepetición.


## v1.35 · Calendario y transiciones 3D
- `src/lib/calendarioDom.js` + `src/components/CalendarioGlobal.jsx` + `identidad/calendario.css`: todo `input[type=date]` se oculta (sigue guardando el valor AAAA-MM-DD) y su botón abre el calendario único.
- `identidad/transiciones3d.css`: `html[data-dir=sig|ant]` (lo pone Layout según el orden del menú) anima `.page`; ventanas con `t3-modal`; perspectiva siempre dentro de `transform`. Inclinación de tarjetas ≤1.2° y solo con puntero fino. Neumorfismo solo en controles.


## v1.36 · Invernadero de cristal
`identidad/rediseno.css` (materiales, luz, composición del Dashboard) y `lib/inclinacion.js` (≤5°, solo puntero fino).


## v1.37 · Pulso del turno
`components/dashboard/PulsoTurno.jsx` + `identidad/pulso.css`. Indicador protagonista: regla `.page > .cards > .card:first-child` en `rediseno.css`.


## v1.38 · Marco y hoja
`identidad/marco.css`: cascarón (marco + hoja `.main` con `overflow:clip`), pestaña del módulo activo con esquinas invertidas, tablas de papel, botones píldora, planos inclinados (solo puntero fino). Solo ≥ 1024 px para el marco.
