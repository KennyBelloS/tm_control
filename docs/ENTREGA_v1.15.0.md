# Entrega v1.15.0 — documentación, pruebas y despliegue

## 1. Cambios
- **Producción en vivo** rehecha (sin resúmenes; turno actual protagonista; cara sobre la barra; indicadores grandes; composición móvil propia).
- **Araña**: 8 patas con cinemática inversa, marcha de tetrápodos alternos, hilo, lanzamiento del hilo a la miniatura, miniatura izada con tela y cambio de contenido.
- **Agua v2**: ola de luz + refracción desde el botón (≈1,5 s), también al tocar. Corregido en esta entrega: `data-agua-fuerza` tenía valores del motor anterior (10–14) que deformaban el panel hasta volverlo ilegible; ahora 0,25–0,3.
- **TIC · Credencial QR**: generador, selección de personas (hasta 12), vencimiento configurable (1 h–30 d), alcance, token de 256 bits en el fragmento `#` (en la base solo SHA-256), revocación, página pública `/credencial` sin sesión con cuenta regresiva y velo «Vencida».
- **Notificaciones**: rediseño, «Marcar todas como leídas», «Eliminar todas» con confirmación, aviso automático «Devoluciones cargadas» tras subir devoluciones (antirrepetición por clave `devoluciones:<fecha>` y 30 s en memoria).
- **Móvil**: sin desbordes horizontales en las 17 pantallas (se corrigieron Personas y Líneas); notificaciones como hoja a ancho completo con botones de 44 px.
- Mesa 0: sigue oculta solo al mostrar (`lib/mesa.js`); no hay usos directos del campo en pantallas.

## 2. Migraciones (ejecutar en Supabase → SQL Editor, en este orden)
1. `supabase/migracion_credenciales_qr.sql`
2. `supabase/migracion_notificaciones_devoluciones.sql`

## 3. Despliegue
1. `npm install` (nueva dependencia `qrcode`).
2. Ejecutar las dos migraciones.
3. `npm run build` con las variables de entorno reales y publicar en Vercel (sin cambios en variables).
4. Prueba de humo: Administrador → TIC → Credencial QR → generar → escanear con otro celular → revocar → reescanear.

## 4. Pruebas realizadas (todas en la app real, con backend simulado `https://mock.local`)
- `verificar-manual`, `verificar-arquitectura`, `verificar-arranque`, `npm run build`: pasan.
- Credencial QR: emisión de 2 credenciales → QR decodificado con OpenCV desde la captura → abierta sin sesión → token retirado de la barra → velo «Vencida» en vivo → revocada → página «No válida».
- Notificaciones (PC y móvil): cancelar conserva 4; marcar todas deja 0 pendientes y sin globo; «Leídas» muestra 4; eliminar todas → «Todo al día»; persiste tras recargar.
- Evento `devoluciones`: `armarAviso` genera título, clave, ruta y fecha correctos.
- SQL en PostgreSQL 16 real (con stubs de autenticación): 12 comprobaciones pasan (`09-prueba-sql-postgres16.txt`).
- Barrido de 17 rutas × móvil/PC: 0 errores de página, 0 desbordes.

## 5. Limitaciones (exactas)
- **No se validó contra el Supabase real**: no hay acceso. Las funciones `puede_editar()`/`es_administrador()` y la autenticación se simularon en PG16; las políticas RLS y los RPC deben probarse una vez en producción (paso 4 del despliegue).
- El flujo «escaneo desde otro dispositivo» se probó decodificando el QR y abriendo el enlace en un contexto sin sesión; no con un teléfono físico.
- El aviso de devoluciones se probó a nivel de función y de interfaz de la campana; el envío push/`eventos_app` real depende de `api/notificar.js` y Supabase y no se pudo ejecutar.
- Probado solo en Chrome; el filtro de agua (feDiffuseLighting/feDisplacementMap) no se probó en Firefox/Safari.
- Skills: se aplicaron sus criterios en código y revisión (contraste, objetivos táctiles ≥44 px, `prefers-reduced-motion`, roles ARIA `dialog`/`alertdialog`, copy en español claro, tokens CSS, composición). Figma, user-research, research-synthesis y deep-research no aplican sin usuarios ni archivos Figma reales: no se simularon.
- Los videos de referencia no se pudieron reproducir cuadro a cuadro más allá de las capturas analizadas; la fidelidad es por comportamiento (anatomía, marcha, hilo, izado), no una copia píxel a píxel.
