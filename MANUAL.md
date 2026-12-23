# Torremolinos Control (TMControl) — Manual de uso y de instalación

Aplicación web de **producción floral** de Falcon Farms / Finca Torremolinos: sube el reporte de boncheo, calcula el rendimiento de cada persona, sigue la clasificación hora a hora, la calidad (devoluciones) y el presentismo, y deja todo listo para revisar, mostrar y descargar. Funciona en computador y en celular, con login real (Supabase) y se publica gratis en Vercel.

Este manual tiene tres partes: **cómo se usa** (lo que ves dentro de la app, en la pantalla *Cómo se usa*), **instalación y mantenimiento** (para quien administra) y **novedades** (qué cambió en cada versión). **Se actualiza con cada función nueva** — ver la última sección técnica.

<!-- USO:INICIO -->

## Qué es y para quién

TMControl junta en un solo lugar lo que antes estaba repartido en Excel y papel:

- **Producción:** cuántos tallos hace cada persona por hora real, contra la meta.
- **Clasificación:** tallos movidos hora a hora por línea, comparados con el día anterior.
- **Calidad:** devoluciones por persona, causa, día, semana y mes.
- **Personas:** el Tablero Integrado del Colaborador (TIC) junta productividad, calidad y presentismo de cada uno.
- **Para mostrar y compartir:** modo *Presentar* para pantallas grandes, fotos listas (PNG/JPG), PDF, Excel y resúmenes.

Cada persona entra con su cuenta y ve solo lo que su **rol** permite (más abajo).

## Módulos incluidos

| Módulo | Qué hace | Quién lo ve |
|---|---|---|
| **Dashboard** | Resumen del Turno Actual en vivo, avance contra la meta, último Histórico, clasificación y formadoras, tendencia. Botón *Presentar* | Todos |
| **Personas** | Catálogo de colaboradores: Emp.Cod, mesa (código) y nombre. Carga desde el libro de nómina, el Excel o el PDF de Activos, con cuadre automático | Todos ven · editan solo Administrador, Ingeniero y Digitador |
| **Rendimientos** | Sube el *Reporte Consolidado Boncheo* y consulta el Turno Actual (hora a hora) y el Histórico | Todos ven · suben los que editan |
| **Empaque** | Rendimiento de empaque (Excel PackingReport o por hora), encapuche y UPC, tiempos muertos, calidad (Excel) y metas | Administrador, Ingeniero, Supervisora de empaque y Formador de empaque |
| **Reportes** | Filtra, mira la vista previa de la foto y descarga en PNG, JPG, PDF o Excel | Todos |
| **Ranking** | Quién rinde más, por persona y por formadora, con la distribución por estado | Todos |
| **Líneas** | Líneas de producción, formadoras, asignación diaria de personal, tablero de formadoras y clasificador↔bonchador | Todos ven · editan los que editan |
| **Clasificación** | Tallos por hora y por línea contra el día anterior | Todos |
| **Devoluciones** | Calidad: resumen, Top 5, causas, tendencia, por colaborador y por formadora | Todos |
| **TIC** | Tablero Integrado del Colaborador: productividad, calidad y presentismo de una persona | Todos |
| **Tableros** | Tableros externos integrados dentro de la app (con nota de la clave) | Todos |
| **Formación · Aprendizaje** | La Formación de todo el año (fuera de temporada): **Recetas de ramos** (la libreta de armado), Dojos, Ruta de formación y Material. Se apaga sola al activar la temporada y vuelve al cerrarla | Administrador, Ingeniero, Supervisor y Formador (corrigen recetas: Administrador, Ingeniero, Digitador, Supervisor, Formador y empaque) |
| **Indirectos** | Aseguramiento del personal indirecto: auditorías Cumple / No Cumple, conformidad, incumplimientos frecuentes y qué hacer | Administrador, Ingeniero, Profesional, Digitador (suben el Excel: Administrador, Ingeniero y Digitador) |
| **Gerencia** | Vista ejecutiva con herramientas conectadas (ej. Costo por Tallo), protegida con clave | Administrador, Ingeniero, Profesional, Digitador |
| **Bonificaciones** | Bonificación de temporada (San Valentín, Día de la Madre…): datos del día, liquidación por persona, parámetros y cortes de pago. Solo existe con una temporada activa | Administrador e Ingeniero |
| **Formación** | Personas en sus días de formación (10 por defecto) por formadora, línea y persona: día a día contra lo esperado, quién va en riesgo, quién ya llegó al estándar y qué decidir; incluye la Curva de aprendizaje. Solo existe con una temporada activa | Administrador, Ingeniero, Supervisor y Formador (asignar y cerrar: quien puede editar) |
| **Configuración** | Metas, jornada, fin de semana del Ranking, descuentos de tiempo y la **temporada de bonificaciones** | Administrador y Digitador |
| **Usuarios** | Crea cuentas y asigna roles | Administrador y Digitador |
| **Auditoría** | Espacio de las dos bases (principal y Bonificaciones) y cuándo se llenarían, copias de seguridad, vaciar y depuración semestral | Solo Administrador |
| **Seguridad** | Índice de seguridad, cuentas con su último acceso, mapa de permisos y actividad reciente | Solo Administrador |
| **Cómo se usa** | Recorrido animado, manual interactivo con lecciones y simuladores, y las novedades de cada versión | Todos |

## Primeros pasos

0. **Cada vez que inicias sesión** aparece una pantalla de bienvenida que te lleva primero al recorrido. **Si es tu primera vez**, abre **Cómo se usa**: el *Recorrido* te enseña la app con dibujos que se mueven y el *Manual* te deja practicar cada módulo con simuladores.
1. **Entra** con tu cuenta. El Administrador entra con correo; el resto con *usuario* y contraseña (los crea el Administrador en *Usuarios*).
2. **El menú** de la izquierda lleva a cada módulo. En el celular el mismo menú sale desde la izquierda con el botón **☰** de la barra de arriba (se cierra con la ✕, tocando afuera o al elegir un módulo). Solo aparecen los que tu rol puede ver.
3. **Buscador rápido:** pulsa `Ctrl + K` (o `⌘ + K` en Mac) y escribe el nombre de un módulo o una acción para saltar a ella.
4. **Atajos de teclado:** pulsa `?` para ver la lista. Por ejemplo, `g` y luego una letra te lleva a una pantalla.
5. **Tema oscuro, densidad y ambiente festivo:** en el menú de tu avatar (arriba a la derecha). La densidad *compacta* muestra más información en menos espacio; el ambiente festivo se puede apagar cuando quieras.
6. **Instalar como app:** en Chrome o Edge, con el ícono de instalar de la barra de direcciones; en iPhone, Compartir → *Añadir a pantalla de inicio*. Una vez instalada, se actualiza sola cuando hay una versión nueva.

## Cómo se usa cada módulo

### Dashboard

Es la pantalla de inicio: el saludo del día y, debajo, **Turno Actual (en vivo)** con las mesas activas, el total de tallos y el avance contra la meta del día. Más abajo están el **Último Histórico registrado**, la **Clasificación y formadoras**, las visualizaciones y la **Tendencia de Producción**.

1. Quienes pueden cargar datos ven **Subir Reporte Boncheo** arriba a la derecha: lleva a *Rendimientos*.
2. Pulsa **Presentar** para mostrar la producción en una pantalla grande (ver *Modo Presentar*).
3. Si el último Histórico está desactualizado, la campana te lo avisa (ver *Notificaciones*).
4. Arriba, la tarjeta **Novedades** muestra lo nuevo de la versión: siempre está a la vista (se puede plegar a una barra, pero no desaparece) y lleva a *Cómo se usa → Novedades*.

### Modo Presentar

Pensado para mostrar en una pantalla o televisor (en el televisor todo se mueve aunque el equipo esté en modo ligero: la lista de personas, las barras y la decoración festiva): diapositivas a pantalla completa con el **Top 3 de hoy**, el **Rendimiento hora a hora de todo el equipo**, la **Clasificación por línea** y el **Resumen por formadora**; las devoluciones aparecen cuando ya están cargadas para ese día. En temporada, trae decoración festiva. Controles: `←` y `→` cambian de diapositiva, la **barra espaciadora** pausa o reanuda, `+` y `-` cambian el tamaño, `F` apaga o enciende la decoración festiva y el botón **Salir** (arriba a la derecha) cierra la presentación.

### Personas

El catálogo que une todo: el **Emp.Cod** (el ID de nómina) une a la persona con el boncheo y la **mesa** es su código corto.

1. **Buscar:** escribe el nombre en cualquier orden y sin tildes («lorena bustos»), la mesa, el Emp.Cod o el ID. **Al buscar se busca en todas** (activas e inactivas), aunque esté elegido «Activas»; la columna Estado dice cuál es. Si lo que buscas coincide con una **ficha antigua oculta** (guardada con la mesa como id), sale un recuadro con el botón **Recuperar**.
2. **Cargar Activos (Excel o PDF):** puedes elegir a la vez el libro de nómina «ACTIVOS TM» (.xlsm) y el listado de Boncheo.
   - **Libro de nómina:** se lee toda la hoja BASE NOMINA, también las filas ocultas por el filtro del Excel. Quien figura **ACTIVO** y no está, **se agrega**; quien está inactivo en la app y el libro dice ACTIVO **se activa** (casilla marcada por defecto); quien tiene su ID con **otro nombre** recibe el de la nómina; el **histórico** (RETIRADO/TRASLADO) entra como **inactivo** y marcado para no borrarse; quien figura RETIRADO en manufactura, empaque o formación pasa a inactivo. Cada lista se puede desmarcar en la revisión antes de aplicar.
   - **Listado de Boncheo u otro Excel:** de quien ya existe **solo toma el código de boncheo (la mesa)**: no cambia nombre, rol ni estado; si la fila no trae código, no se toca nada. Quien no existe se crea. Nunca inactiva a nadie por no aparecer.
   - **PDF:** solo guarda la mesa de quien ya existe y crea a quien falta.
3. **Cuadre del libro con la app:** después de subir el libro, la app compara persona por persona y muestra cuántas ACTIVAS del libro se ven activas en la app, cuáles faltan, cuáles están inactivas y cuáles siguen activas aunque el libro diga RETIRADO. Toca un nombre para buscarlo. No hacen falta consultas a la base de datos.
4. **Agregar una persona a mano:** Emp.Cod, mesa y nombre, y **Guardar**. Para cambiar su mesa, rol o rol de empaque, o activarla/desactivarla, usa los botones de su fila.
5. **Inactivas:** se guardan **7 meses** (la columna Estado dice cuánto falta). La app no borra sola: avisa y pide confirmar; con el escudo de la fila se conservan para siempre. Las que tienen registros en el Histórico no se eliminan.
6. **En formación:** con la temporada activa, quien está en formación sale con la etiqueta **En formación · día X/10** y hay un filtro para verlas.

La tabla muestra 300 filas y un botón **Mostrar más**. Solo Administrador, Ingeniero y Digitador cargan y editan; los demás roles solo buscan y ven.

### Rendimientos

Aquí se sube el reporte y se consulta lo cargado.

1. Elige el **Reporte Consolidado Boncheo** (`.xls`, `.xlsx` o `.xlsb`). El archivo **nunca se guarda**: solo sus datos.
2. En **Guardar en** elige *Turno Actual* (el día en curso, hora a hora) o *Histórico* (días ya cerrados).
3. Indica la **Fecha operación**. Las horas de inicio y fin son opcionales y, si las llenas, **sobrescriben** lo que dice el Excel.
4. Para consultar, usa las tablas **Turno Actual (hora a hora)** e **Histórico**, con sus fechas y **Aplicar consulta**.
5. **Eliminar toda la tabla** borra lo cargado en esa tabla: úsalo solo si de verdad hay que empezar de cero.

### Reportes

1. En **¿Qué quieres descargar?** elige la fuente: *Turno Actual* o *Histórico* (con sus fechas).
2. Mira la **vista previa**: es la foto tal cual se descargará, con su encabezado, el rendimiento promedio, el total de tallos, los **cuatro estados** con su conteo y la tabla de personas.
3. Descarga en **PNG**, **JPG**, **PDF** o **Excel**. Con **Pantalla completa** ves la foto grande.
4. Abajo hay el resumen por línea, por formadora y la **Clasificación hora a hora** (con su propia vista previa).

Los cuatro estados se calculan contra la meta por hora:

| Estado | Regla |
|---|---|
| **Excelente** | 130 % o más de la meta |
| **Cumple** | 100 % a 129 % |
| **A punto de cumplir** | 90 % a 99 % |
| **Por mejorar** | menos de 90 % |

El Administrador ve además una tabla de **Tiempo Productivo** para detectar a quien trabajó muy poco tiempo; esa tabla **nunca** sale en los archivos que se descargan.

### Ranking

Ordena a las personas por rendimiento y muestra la **Distribución por Estado** (los cuatro estados de arriba). También hay un ranking por formadora. La semana del ranking termina el día que fijes en *Configuración*.

### Líneas

Tiene tres usos:

1. **Líneas y formadoras:** qué formadora tiene cada línea.
2. **Asignación diaria de personal:** quién trabajó con qué formadora y en qué línea ese día. De aquí salen el tablero de formadoras y los resúmenes por equipo.
3. **Tablero de formadoras:** pulsa **Vista previa** para ver la imagen, y luego **Imagen** o **PDF** para descargarla.

**Asignar un clasificador a un bonchador (por día):** busca por nombre al bonchador (entre los asignados ese día) y al clasificador (entre las personas del catálogo). Ese día el clasificador toma, en el TIC, la **asistencia, el rendimiento y las devoluciones** de su bonchador. Un clasificador tiene un solo bonchador por día; si lo cambias el mismo día, se reemplaza.

### Clasificación

Muestra los tallos movidos **hora a hora por línea**, comparados con el día anterior (o con otro día guardado que elijas).

1. Alterna entre **Por hora** y **Acumulado**.
2. Descarga en **Imagen** o **PDF**, o mira antes la **Vista previa**.
3. El detalle por hora se conserva **4 días**; después queda el total diario en el histórico.

### Devoluciones

La calidad de lo que se devuelve. Se alimenta con el Excel de devoluciones; al cargarlo, solo se escribe lo **nuevo o lo que cambió**. Tiene pestañas:

- **Resumen:** totales por período y el **Top 3 de personas por causa**.
- **Top 5:** quién tiene más y quién tiene menos devoluciones (la imagen lleva dos gráficos: devoluciones por día o mes y causas que más pesan).
- **Causas**, **Tendencia**, **Colaborador** (el seguimiento de una persona) y **Formadoras**.

Las imágenes se pueden ver antes con **Vista previa** y bajar con **Descargar imagen**. La foto del *Top 5* trae el gráfico de barras y la tabla, como en la app. En el *Top 5* y en el *Top 3 por causa* eliges **Imagen con**: solo código (para mostrar en grupo), solo nombre (para verificar) o código y nombre. Los *mínimos de días trabajados* del Top 5 los fija el Administrador.

### Curva de aprendizaje (pestaña de Formación)

Dentro de **Formación** (antes estaba en el TIC), la pestaña **Curva de aprendizaje** muestra cómo evoluciona el rendimiento de una persona. Elige **Con código** (toma sus datos de Personas y su rendimiento del Histórico) o **Manual** (tú escribes los puntos: fecha, tallos y horas, o directamente tallos por hora; la hora es opcional). Cambia la escala entre **hora a hora, día a día, semana a semana y mes a mes**. La curva dorada es el ajuste de aprendizaje (necesita al menos 5 puntos) y se proyecta hasta la meta.
Arriba de la curva puedes fijar **lo esperado** de esa persona (tallos por hora y, opcional, una fecha): es distinto de la meta general, y la lectura te dice si va en ruta y cuándo llegaría. Debajo de la curva aparece **Más sobre esta curva**: fase (aprendiendo, estable o bajando), constancia, rachas sobre la meta, primera vez que llegó a la meta, horas acumuladas y el rendimiento por día de la semana. Arriba puedes **comparar con el promedio del equipo** o con **otra persona**, y bajar los puntos en **CSV**.

### TIC — Tablero Integrado del Colaborador

La ficha completa de una persona: **productividad, calidad y presentismo** juntas.

1. Busca por **código corto** o por **nombre**.
2. Verás sus indicadores, el calendario del mes y el detalle de cada día.
3. En el **presentismo**, los domingos y los **festivos de Colombia** solo cuentan si la persona fue citada ese día; un día sin ningún registro en la finca no se considera trabajado.
4. Si fue clasificador, el día muestra "Como clasificador de…" y toma los datos de su bonchador.

### Empaque

Rendimiento, calidad y visualización del empaque: **Empaque**, **Encapuche** y **UPC**. Lo ven **Administrador, Ingeniero, Supervisora de empaque y Formador de empaque**. El rol de empaque de cada persona se elige en **Personas**.

1. **Hoy:** cifras por tipo (lo del Excel más lo registrado a mano), **Para decidir hoy**, el **ranking del día** por tipo con la meta y el promedio, hora a hora y cada persona. Las gráficas se acercan con dos dedos en el celular (doble toque para volver).
2. **Registrar rendimiento** (3 pasos): qué hizo (Empaque, Encapuche o UPC), quién, y cuánto en cuánto tiempo (minutos, o de una hora a otra descontando el almuerzo). El rendimiento sale al instante contra la meta.
3. **Subir Excel:** el reporte «PackingReport» del sistema de empaque (fules, minutos trabajados y rendimiento de cada persona). Cada nombre se busca en Personas y lo que no se reconoce se asigna a mano.
4. **Por hora**, **Tiempos muertos** (se restan de las horas trabajadas, junto con el almuerzo), **Calidad** (se sube el Excel; si una persona tiene dos evaluaciones el mismo día y labor, se promedian) y **Metas** (empaque 12, encapuche 140 y UPC 1.000 por hora, editables).

El **Formador de empaque** registra lo del día (horas, tiempos muertos, rendimientos y el Excel PackingReport); metas y calidad las manejan Administrador, Ingeniero y Supervisora de empaque. Los datos se guardan en la base de **Bonificaciones**. También aparece en la presentación y en el QR general.

### Formación (temporada)

**Aparece junto con Bonificaciones cuando se activa la temporada.** Sirve para decidir, día a día, cómo van las personas nuevas en su formación.

**Video guía:** la primera vez de cada temporada se abre sola una guía en video (paso a paso, con leyendas); después está en el botón **«Video guía»** arriba del módulo, con la lista de partes para saltar directo.

1. **Poner en formación** (pestaña *Personas en formación*): busca una o varias personas y elige la **etapa**: **En formación (exportación)** o **Flor nacional · aún no cuenta**. Hay **dos fechas**: la **fecha de ingreso** (cuando entró a la poscosecha) y la **fecha de formación** (día 1, cuando pasa a flor de exportación; desde ahí cuentan sus días y su rendimiento). Con solo la fecha de ingreso, la persona queda en **flor nacional**: se ve en la lista «En flor nacional · aún no cuentan» con los días hábiles desde que ingresó, su formador y su línea, pero **no cuenta** en el seguimiento, la curva ni el semáforo. Cuando pase a exportación, elige su fecha de formación y toca **Pasar a formación** (o **No continúa**, que la deja guardada). Elige también **formadora**, **línea**, **proceso** (Boncheo o Clasificación) y los **días de formación**. En *Personas* sale como **Flor nacional · desde dd/mm** o **En formación · día X/10**. Desde el ingreso, la persona no cuenta en el Ranking ni en las alertas de bajo rendimiento.
2. **Mientras está en formación no cuenta en el Ranking ni en las alertas de bajo rendimiento** (para no bajar ni mezclar los promedios del resto). Su producción sí queda en el Histórico y en sus totales.
3. **Seguimiento** (filtros: formadora, línea, persona —por **nombre, código, ID o mesa**, ej. «m5» o «mesa 5»—, proceso y estado):
   - **Panorama de hoy:** el anillo con el % del grupo que va en camino, una frase que resume el día y los hallazgos (quién está lista para aprobar, quién terminó sin llegar, quién está en riesgo, quién tiene días sin registro y la diferencia entre formadoras), con el reparto por estado.
   - **Matriz de decisión:** cada persona es un punto. Hacia la derecha produce más de lo esperado para su día; hacia arriba sube más rápido de lo que pide la curva. Cuatro cuadrantes: *Adelantadas* (aprobar antes), *Van bien pero se frenan* (vigilar), *Atrasadas pero aprenden rápido* (darles tiempo) y *Ni llegan ni suben* (reforzar o decidir).
   - **Tarjetas por persona:** día en que va (anillo), su curva contra lo esperado, último día, proyección al final con barra contra el estándar, código, mesa, formadora y qué hacer. También está la vista **Mapa de días**.
   - **Cifras para decidir:** cuántas están en formación, cuántas van en camino, en atención o en riesgo, el % de lo esperado, cuántas ya llegaron al estándar de salida (y en qué día, en promedio) y cuántas terminan hoy o mañana.
   - **Qué hacer hoy:** lista automática: *aprobar* (ya produce al estándar o terminó bien), *decidir* (terminó sin llegar: extender o no continúa), *verificar asistencia*, *reforzar con la formadora*, *revisar calidad*. Con botones para aprobar, extender 3 días o marcar que no continúa.
   - **Día a día de cada persona:** una fila por persona y una columna por día (D1…D10) con los tallos por hora; el color dice cuánto de lo esperado hizo ese día. Incluye la **proyección** al último día y las **devoluciones**.
   - **Curva del grupo:** todas las personas alineadas desde su día 1, la mediana del grupo y lo esperado.
   - **¿Cómo va cada formadora / línea?:** % de lo esperado, cuántas van en camino, en riesgo, cuántas llegan al estándar y en qué día, y % de aprobación.
4. Toca a una persona para ver su **detalle**: por qué tiene ese color, tendencia, proyección, su tabla día a día y los botones para **aprobar, extender, no continúa, cancelar**, cambiar formadora, línea, inicio o días.

**Reglas:** los días de formación son **días hábiles** desde el inicio (el domingo no cuenta). Lo esperado de cada día sale de *Configuración → Curva de aprendizaje* (días 3 a 10); los días 1 y 2 son de adaptación, sin mínimo. Colores: **≥110 %** destacado, **90–110 %** en camino, **75–90 %** atención, **<75 %** en riesgo. También queda **en riesgo** con 2 días seguidos bajo el 90 %, con 2 o más días sin registro, o si la proyección al último día no llega al 75 % del estándar. El día de hoy aparece cuando se carga al Histórico.

**Base de datos:** tabla `bon_formacion` en la base de **BONIFICACIONES** (`supabase/formacion_bonificaciones.sql`), como el resto de la temporada; la app la lee y escribe por el servidor `/api/bonificaciones`. No afecta la liquidación de Bonificaciones: quien está en formación cobra normal.

**Seguimiento desde el ingreso (v1.66.0).** Al tocar a una persona, arriba se ve su línea de tiempo: **ingreso** (fecha y días hábiles hasta hoy) → **flor nacional** (días hábiles antes de la formación, no cuentan) → **formación** (día X de N) → **resultado**. La fecha de ingreso se puede poner o corregir en «Decidir y ajustar».

**Calidad en Formación (v1.66.0).** Es la **misma calidad de Bonificaciones → Calidad** (el % de cada día). Si ya se subió allá, Formación solo la lee: en *Seguimiento* → «Calidad en la formación» (plegada) se ve por persona los días con dato, el promedio, los días bajo 70 % y el % de cada día de formación; en el detalle de cada persona, la tarjeta **Calidad** y el % de cada día. Si no se ha subido, el **Administrador** o el **Ingeniero** pueden subir el Excel de calidad desde ahí mismo (FECHA, CODIGO o NOMBRE y %): queda guardado en Bonificaciones (el mismo dato que se paga) y reemplaza la calidad de esos días. Supervisor y Formador solo ven el % (no ven dinero ni horas). Solo hay calidad de quien está en la lista de personas de Bonificaciones de la temporada.

**Control por formador (v1.67.0).** Pestaña *Control por formador*: la matriz del cuaderno del formador. Una tabla por **formador** y por **grupo** (las personas que se pusieron en formación el mismo día): filas = personas, columnas = fechas, y **arriba de cada fecha el día de curva** (Día 1, Día 2…). La fila «Esperado (curva)» trae lo que se espera cada día. Cada celda es el rendimiento de ese día (t/h) con su % de lo esperado (verde ≥ 100 %, dorado 90–99 %, rojo vino < 90 %), las devoluciones («dev») y con quién trabajó si cambió de pareja. Lo que no tiene dato lo dice: **Sin dato**, **No vino**, **Festivo**, **Nacional**. Al lado va la **curva de aprendizaje del grupo** (la punteada es lo esperado; pasa el dedo o el mouse por un nombre para resaltarlo). Toca una celda o un nombre para abrir el detalle. Filtros: **Formador** y **Grupo (día que entró)**, que muestra los grupos de ese formador.

**Parejas en formación (v1.67.0).** Una persona de **clasificación** que trabaja en pareja toma, ese día, el **rendimiento y las devoluciones del bonchador** con el que clasificó (la misma regla del TIC). La pareja es la de *Líneas* (la tabla de asignaciones bonchador–clasificador, que queda guardada y entra en las copias). También se puede poner o cambiar desde la bitácora del día: «Pareja de este día (bonchador con el que clasificó)». Si ese día no tiene pareja ni producción propia, sale **Sin dato**; si el bonchador no tiene producción ese día, también lo dice.

**Festivos (v1.67.0).** Un festivo **no es día de curva** salvo que la persona lo haya trabajado (producción, pareja, código temporal o bitácora que diga que vino). Así un festivo sin trabajo ya no cuenta como falta ni corre el «Día N».

### Dojos: presentación, PDF y cartilla (Formación y Formación · Aprendizaje)

**Quién lo ve:** Administrador, Ingeniero, Supervisor y Formador (los dos módulos de Formación).

- **Presentación de los 10 dojos** (pestaña *Dojos*, recuadro de arriba): el contenido de los 10 dojos en 58 diapositivas con la identidad del Manual de Poscosecha.
  - **Presentar:** una diapositiva a la vez, a pantalla completa, con entrada animada. Se pasa con las flechas, la barra espaciadora, Re Pág / Av Pág o deslizando el dedo; *Inicio* y *Fin* van a la primera y la última; **F** pone pantalla completa y **Esc** cierra. La barra de abajo muestra en qué dojo vas; «Índice» salta a cualquier dojo. Las ilustraciones se tocan, las cifras cuentan solas, los ejemplos revelan el grado con «¿Grado?» y las preguntas se responden en grupo.
  - **Leer:** todas las diapositivas seguidas, con las respuestas a la vista, y **Imprimir**.
  - **PDF:** descarga el archivo listo (58 hojas 16:9, unos 13 MB) con el índice que se toca para saltar a cada dojo y «Índice» en cada hoja para volver. El PDF no se anima: las animaciones viven en «Presentar».
- **Cartilla de aprendizaje** (botón «Cartilla para imprimir»): seis capítulos con los colores de los dojos, foto y temas en cada separador, ilustraciones que se tocan (la rosa, el tallo sobre la regleta, la apertura, los 6 cm de la lámina), prácticas, listas para chulear, sello «Lo entendí» y notas propias (en este dispositivo). «Imprimir / PDF» saca la cartilla completa en papel.
- **Material:** los videos con subtítulos. Los dojos en audio se quitaron; su contenido está en la presentación y en la cartilla.
- Cuando el contenido de los dojos y el Manual de Poscosecha no coinciden, manda el manual (despetale: máximo 3 pétalos).

### Bonificaciones (temporada)

Reemplaza el Excel de bonificaciones de poscosecha. **Solo aparece cuando el Administrador activa una temporada** en *Configuración → Temporada de bonificaciones*, y solo lo ven **Administrador e Ingeniero**. Mientras la temporada está activa, la app entra en **modo rendimiento** (se apagan la aurora, las partículas y el aura del cursor; las entradas de cada módulo se conservan). Al cerrarla todo vuelve a la normalidad y los datos quedan guardados.

**Cómo se calcula (igual que el Excel):** cada día que la persona asiste (sin ausencia y con marcación de horas, o con rendimiento de boncheo) gana:
- **Presentismo:** presentismo total ÷ días de la temporada (19.500 ÷ 21 = $928,57).
- **Calidad:** lo mismo, si su calidad del día es de 70 % o más (sin dato cuenta como 100 %).
- **Rendimiento:** según el **paquete** de su rol: bonchador y clasificador por tallos/hora (el clasificador toma el de su pareja bonchador ese día), roles de línea por el % de cumplimiento de su línea, empaque por cajas contra la meta, recepción/verdes por el rendimiento general del día.
- **Meta global:** $2.600 por cada 25.000 tallos por encima de la meta global del día, para todos los que asistieron.

**Dónde se guarda:** en una **base de datos aparte** (un segundo proyecto de Supabase, solo para Bonificaciones), para no llenar la base principal en temporada. El navegador nunca se conecta a ella: la app le pide los datos a la función del servidor `/api/bonificaciones`, que revisa tu sesión y tu rol en la base principal y recién ahí lee o escribe. Rendimientos, parejas, líneas y clasificación se siguen leyendo de la base principal.

**Video guía:** la primera vez de cada temporada (y al activarla en Configuración) se abre sola una guía en video de todo el módulo: cómo se calcula, de dónde sale cada dato, qué Excel se sube, dónde se configura y la rutina diaria. Después está en el botón **«Video guía»** arriba a la derecha.

**Ficha del día:** en **Diario** o en el detalle de **Liquidación**, toca a una persona (o un día) y verás cuánto ganó ese día y por qué: presentismo, calidad, rol → paquete, rendimiento con sus escalones, meta global, restricción y horas extras, cada uno con de dónde sale el dato y un botón para ir a donde se cambia. ◀ ▶ pasa a otro día.

**Pestañas:**
0b. **Diario (todo):** el resumen de absolutamente todo, como la hoja DIARIO del Excel: por persona y día su código, nombre, **área**, **rol**, descripción y número de **paquete**, si es **nueva o antigua**, **línea** (o *Sin línea*), **asistencia** (A1 = vino, o la novedad), presentismo, **calidad**, **rendimiento**, $ calidad, $ bonificación de rendimiento, $ meta global, **$ bonificación** total y horas extras. Un día o *Toda la temporada*, con filtros (rol, línea, nuevo/antiguo, área, asistencia, por revisar), totales, resumen **por rol** y descarga en Excel.
0. **Inicio:** por qué está activo el módulo, cómo se gana (valores de la temporada y tabla de paquetes), **¿Qué falta?** con botón Ir, la rutina diaria y de dónde sale cada dato.
1. **Resumen:** total a pagar, pagado en cortes, pendiente, días completos, la bonificación de cada día (verde = completo, amarillo = falta algo) y lo que está **por revisar**.
2. **Día a día:** confirma la meta y el ejecutado global (la app los sugiere), escribe la meta de cada línea (el ejecutado lo trae Clasificación), las cajas de empaque y el rendimiento general. Sube los Excel de **marcación**, **ausencias** y **calidad** (pueden traer varios días). Abajo corriges cada persona: rol o línea de ese día, asistencia, marcación, calidad y rendimiento.
2b. **Parejas:** bonchador–clasificador de cada día (vienen de Líneas): línea, rendimiento, asistencia, calidad y cuánto gana cada uno; se cambian en la columna Pareja (otro bonchador, sin pareja o volver a la de Líneas) solo para Bonificaciones. La pareja gana lo mismo por rendimiento. Resumen por día y descarga en Excel.
2c. **Asistencia (cada día):** muestra **todas las personas** de la temporada. Arriba eliges qué pasa si de una persona **no aparece nada** ese día: **Asumir que vino** (cobra el presentismo; es lo que viene por defecto) o **Exigir marcación**. activos, vinieron, faltaron (por tipo y con el rol del día), sin marcación, llegaron y se fueron. Se **sube en Excel** (marcación, ausencias y **horas extras**, con plantilla, uno o varios días) o se **corrige a mano**: en cada persona eliges su **rol del día** y si **vino (Sí / No)** o su novedad. La lista **«No vinieron o no cobran»** dice quiénes faltaron, con su rol, línea y por qué. Toda la temporada: día por día, movimientos y días trabajados/ausencias por persona.
2d. **Calidad:** subir el Excel o escribir el %; quiénes quedan bajo el mínimo por día; promedio por persona.
2e. **Horas extras:** subir la marcación (hours) o el **reporte de incidencias de nómina** (ght_cargue_incidencias: ID_HR, ID_INCIDENCIA, FECHA_INICIO, UNIDADES…). Cada fila se une con la persona por su **ID** (ID_HR = Emp.Cod), así sale su nombre aunque el archivo no lo traiga. La app muestra los **códigos de incidencia** del archivo con sus filas, horas y horario más común, y tú marcas cuáles son horas extra (por defecto **030** y **032**; los demás, como permisos o incapacidades, no se suman); la elección se recuerda. Antes de guardar puedes **ver a quién se le carga**, y los ID que no están en la temporada salen con su nombre de Personas. Las horas no cambian el pago.
3. **Personas:** la base de la temporada (como la hoja BASE INICIAL): antiguo/nuevo, rol, línea, restricción y retiro. Se sube en Excel o se suma desde Personas.
4. **Liquidación:** cuánto gana cada persona por concepto; toca una fila para ver su detalle día por día, y un día para abrir su **ficha del día**. Se descarga en Excel (liquidación + detalle diario).
5. **Parámetros:** todos los montos, escalones, paquetes y roles son editables; también el % de calidad, la meta global, el divisor de empaque, el tope de ausencias y si se paga a retirados. Hay un botón para multiplicar todos los montos por un % (de San Valentín a Día de la Madre = 65 %).
6. **Cortes de pago:** cada corte paga lo ganado hasta una fecha menos lo ya pagado, y guarda una foto que no cambia. Se descarga en Excel.

### Tableros

Tableros conectados de toda la operación dentro de la app. Quienes tienen la **nota de la clave** la ven enmascarada (`••••`) y pueden mostrarla u ocultarla. Si una herramienta no abre, usa **Reintentar**.

### Guía de lectura (Formación y Formación · Aprendizaje)

Pestaña **Guía de lectura**: el **Manual de Poscosecha v2.3** completo, página por página, y al lado **lo que explica cada dojo** (los 10 que antes eran audios) y los dos videos (comunicación y ayuda frecuente), escrito. Es **solo para leer**: no tiene preguntas ni evaluación (por eso no trae la autoevaluación ni sus respuestas).
- **Índice** a la izquierda (en el celular, las partes arriba), con ✓ en las páginas ya leídas y **Seguir donde iba**.
- **Buscar** cualquier palabra (con o sin tilde): quedan solo las páginas que la tienen, y se resalta en el texto.
- Las **palabras subrayadas** son del glosario: al tocarlas se ve qué significan.
- **Ver grande** abre la página con zoom; se pasa con las flechas y se cierra con Esc.
- **A− / A+** cambia el tamaño de la letra. El avance se guarda en ese dispositivo.
- Donde el audio no coincidía con el manual se corrigió al manual y se avisa (despetale: **máximo 3 pétalos**).

### Formación · Aprendizaje y Recetas de ramos (Mesa de armado)

**Dónde está:** fuera de temporada, en el módulo **Formación · Aprendizaje** (menú Gestión), pestaña **Recetas de ramos**, junto a **Dojos**, **Ruta de formación** y **Material**. Cuando el Administrador activa la temporada, ese módulo se apaga y todo pasa a la **Formación de temporada**, que también tiene la pestaña **Recetas de ramos**; al cerrar la temporada vuelve solo. El enlace viejo `/ramos` lleva al lugar correcto.

La Mesa de armado la ven todos. Es la libreta de recetas de la finca (89 recetas transcritas de sus 34 páginas): busca un código (B513, A40X…), un verde, un color o un cliente.

1. **Portada:** el buscador grande, cuántas recetas, códigos y verdes hay, cuántas faltan por verificar y el ramo más completo de la libreta armándose solo. Filtros por **serie** (A, B), **Por verificar** y **Lleva** (el verde). Debajo, las **vistas hace poco** y las recetas agrupadas por código, cada una con su dibujo visto desde arriba y la cuenta **rosas + verdes = total**.
2. **La receta:** la cuenta grande (rosas + verdes = total de tallos) con la mezcla de colores de las rosas; el **dibujo** que se arma paso a paso (Reproducir, la barra o las flechas); las **rosas** con su color; los **verdes** con su cantidad, tipo (follaje o flor de relleno), sigla de la libreta, **distancia** y dónde van.
3. **Regla de armado:** las rosas en fila (1, 2, 3…) y, entre ellas, cada verde donde lo pone la distancia. «2-1-1-1» cuenta cuántas rosas van entre verde y verde; «1y2» dice entre qué rosas va. Lo que dice «encima» o «esparcido» va al final. Tocar una pieza lleva el dibujo a ese paso.
4. **Armar ahora:** pantalla completa con una instrucción grande por vez («Toma 4 rosas», «Agrega Eucalipto después de la rosa 8»), lo que llevas contado y la pantalla sin apagarse. Se avanza con el botón, las flechas o deslizando.
5. **Fotos y libreta:** las fotos del ramo terminado (las suben quienes pueden corregir; se achican en el equipo antes de subir) y la **página original** de la libreta para comparar la letra.
6. **Corregir y Nueva receta** (Administrador, Ingeniero, Digitador, Supervisor, Formador, Supervisora y Formador de empaque, o quien tenga edición propia «editar»): código, receta nº, cliente, grado, nota, rosas y verdes, y «Ya la revisé contra la libreta» para quitar «por verificar».
7. **Resumen de la libreta** (plegado): los verdes que más se usan, el tamaño de los ramos, la leyenda de siglas y la lista de lo que falta verificar.

**Nada se borra:** «Quitar» desactiva una línea o una foto, «Archivar» saca la receta de la lista y cada guardado deja una copia completa en el **Historial de cambios** (tabla `ram_version`). La base además rechaza cualquier borrado. Los datos viven en la base de **BONIFICACIONES** (tablas `ram_*`); sin internet se ve la última copia del equipo; si aún no se corrió el SQL, se ve la libreta original solo para leer.

### Indirectos · Aseguramiento

Lo ven Administrador, Ingeniero, Profesional y Digitador. Son las auditorías (checklist Cumple / No Cumple) que hacen las supervisoras al personal indirecto: patinador de flor, nacional, recepción, guillotina, hidratación, despacho…

1. **Subir Excel** (Administrador, Ingeniero y Digitador): el libro «Aseguramiento_Indirectos_TM». Se lee la hoja **BD** y las listas **OPERARIOS** y **SUPERVISORES**, se muestra qué trae y al confirmar se guarda en la base de **Bonificaciones**. Subirlo otra vez actualiza las auditorías con el mismo ID: no duplica ni borra nada.
2. **Panorama:** conformidad del período con su cambio frente al período anterior, auditorías, % al 100 %, incumplimientos, **Qué hacer ahora** (reentrenar a quien reincide, acompañar a quien está en Crítico, el ítem que más baja, los que empeoran, supervisoras con criterio distinto y a quién auditar), la conformidad semana a semana y por labor.
3. **Incumplimientos:** los ítems de mayor a menor, cuáles suman el 80 %, si mejoran o empeoran y quién los incumple (tócalo), más el mapa ítem por semana.
4. **Personas:** la calificación de cada persona (Excelente 95 % o más, Bueno 85 %, Regular 75 %, Crítico menos de 75 %), su tendencia, lo que más incumple y hace cuánto no se audita. Tocar a una persona abre todas sus auditorías y qué hacer con ella.
5. **Supervisoras:** cuánto audita cada una, a cuántas personas, en qué % encuentra fallas y si califica más alto o más bajo que las demás en las mismas labores; y sus auditorías por semana.
6. **Auditorías:** una por una, con el motivo de la baja.

**Filtros:** período (4 u 8 semanas, 3 meses, todo o fechas), labor, supervisora y persona (nombre en cualquier orden o código). La conformidad es el % que trae el Excel en cada auditoría.

### Gerencia

Vista ejecutiva con herramientas conectadas, como **Costo por Tallo**. Está protegida con una clave; si la herramienta no abre, usa **Reintentar**.

### Configuración

Solo Administrador y Digitador. Aquí están:

- **Meta de tallos de HOY** y la **meta por hora / persona**.
- **Jornada** (hora de inicio y fin por defecto) y el día en que **termina la semana del Ranking**.
- **Curva de aprendizaje — rendimiento mínimo por día:** dos tablas, **bonchador** (Boncheo) y **clasificador** (Clasificación). Para cada día de experiencia (del 3 al 10) se fijan el **% mínimo de calidad**, el **% mínimo de rendimiento** y el **rendimiento mínimo esperado** en tallos por hora, que vienen de las tablas oficiales (Boncheo con meta 450: 10 % a 78 % y 44 a 350 tallos; Clasificación con meta 550: 10 % a 82 % y 56 a 450 tallos). El % y los tallos van **amarrados a la meta** del proceso: si cambias los tallos se recalcula el %, si cambias el % se recalculan los tallos y si cambias la meta se recalcula el % de cada día. **Volver a la tabla original** deja otra vez las tablas oficiales. Es lo que usa **Formación** para decir si cada persona va en camino o en riesgo (los días 1 y 2 son de adaptación, sin mínimo).
- **Descuentos de tiempo** (Histórico y Turno Actual): por hora de corte y minutos a descontar, o para corregir una fecha.
- **Temporada de bonificaciones:** activarla hace aparecer Bonificaciones y Formación (solo el Administrador la activa o la cierra).
- **Límite de almacenamiento:** el de tu plan de Supabase; lo usan las estimaciones de espacio de Auditoría.

### Usuarios

Solo Administrador y Digitador. En **Crear nueva cuenta** pones nombre completo, usuario (o correo para el Administrador), contraseña y **rol**. En **Cuentas existentes** cambias el rol, activas o desactivas la cuenta, o la eliminas.

**Permiso por persona:** en la columna **Permiso** el Administrador decide, cuenta por cuenta, si la persona **solo ve**, **puede editar** o vale **según su rol**. El Administrador siempre edita. Cada cambio avisa qué quedó («Ana ahora solo puede VER»). Nadie puede cambiarse el permiso a sí mismo.

**Equipos de cada cuenta:** desde qué equipos entra cada persona (tipo, navegador, IP, cuántas veces y cuándo), con **Denegar entrada** para un equipo. Del lugar solo se muestra el **país**: la ciudad que da internet suele ser la de la empresa de internet, no la del equipo.

### Auditoría (solo Administrador)

El cuidado de las dos bases de datos:

1. **Almacenamiento:** cuánto espacio usa la base principal.
2. **Almacenamiento de Bonificaciones:** el espacio de la otra base (temporadas, formación, empaque e indirectos) y cuánto ocupa cada tabla.
3. **¿Cuándo se llena la base de Bonificaciones?** y **¿Cuándo se llena la base de datos?** (la principal): una estimación con el ritmo real de datos nuevos de los últimos 60 días, MB usados, libres y que entran cada mes, qué tablas la llenan y consejos.
4. **Copia de seguridad (`.tmbackup`):** **exporta** una copia de toda la información o **importa** una (combinando con lo actual, o reemplazando). Cada copia lleva una huella por tabla: si alguien la altera, se rechaza.
5. **Copias automáticas:** una vez al mes se guarda sola una copia con el nombre *Backup TMControl* y las fechas del primer y último registro (ej. `Backup TMControl 12-10-26_6-2-27`). Se conservan las últimas 12.
6. **Depuración semestral:** cuando hay datos de más de 6 meses, descarga **dos respaldos** (Excel y `.tmbackup`) y, escribiendo una frase de seguridad, elimina lo anterior al corte.
7. **Vaciar datos operativos:** borra lo que se acumula día a día (conserva usuarios, personas, líneas y configuración). Exige una frase y haber descargado antes el respaldo.

### Seguridad (solo Administrador)

El tablero de seguridad dice **qué tan protegido está el sistema**, con cosas concretas para hacer:

1. **El escudo:** un índice de 0 a 100 y su nivel (*Muy sólida*, *Sólida*, *Mejorable* o *En riesgo*). Sale de doce revisiones: seguridad por filas en la base, administradores, quién puede editar, permisos especiales, cuentas sin usar, editores sin entrar, cuentas que nunca entraron, copia de seguridad, espacio, errores que ven las personas, protección de la conexión y servicio de cuentas. Si un dato no se pudo leer, la revisión dice **«sin datos»** (cuenta la mitad): nunca se inventa.
2. **Qué conviene hacer:** los pendientes, del más urgente al menos, cada uno con su explicación y, cuando hay que configurar algo, **los pasos**.
3. **Quién usa la app:** quién **más** y quién **menos** entra (7, 30 o 90 días). Una «entrada» es abrir la app (una cada 20 minutos por persona); el conteo empieza desde que se activó el registro.
4. **Cuentas y comportamiento:** cada cuenta con su rol, si edita o solo ve, y cuándo entró por última vez (verde reciente, ámbar hace tiempo, rojo sin usar, morado nunca, gris «sin datos»). Toca una cuenta para ver cuántas veces entra, en cuántos días, desde qué aparato y qué errores ha visto.
5. **Errores recientes:** los errores que han visto las personas, con su referencia («ref.»), pantalla, aparato y quién. Sirve para ayudar a esa persona o para ver si algo falla en general.
6. **Mapa de permisos**, **actividad reciente** (copias, importaciones y borrados) y **Este equipo**: conexión cifrada, vencimiento de tu sesión y los datos guardados para ver sin internet, que puedes borrar.

Si el servicio de cuentas no está configurado, Seguridad te lo dice y te da los pasos (están también en «Instalación y mantenimiento»). Las revisiones de último acceso, errores y entradas se activan al completar la configuración de la base de datos.

### Cómo se usa (este manual)

Para todos los roles. Tiene tres pestañas:

1. **Recorrido** (la primera): un paso por pantalla, con dibujos animados de las pantallas reales y cuatro puntos que explican lo importante. Avanza solo; puedes **Pausar**, ir atrás o adelante con los botones, con `←` `→` (la barra espaciadora pausa), tocando un tramo de la barra de arriba o deslizando en el celular. Cada paso trae **Ir a…** (te lleva a esa pantalla) y **Practícalo** (abre su lección).
2. **Manual**: un centro de práctica. Cada módulo es una **lección** con tres etapas: **Mira** (el dibujo y los puntos), **Pruébalo** (un simulador que usa las mismas reglas de la app: mueves el deslizador y ves el estado, marcas días del calendario y ves el presentismo, cambias la base de datos y ves cuándo se llena, simulas la campana…) y **Demuéstralo** (un reto de una pregunta). Al acertar, la lección queda **dominada**, sube tu nivel (de Principiante a Experto TMControl) y se guarda en tu equipo. Dentro de cada lección puedes abrir *Leer la guía completa de este módulo*, y arriba, *Ver todo el texto (referencia)* con buscador.
3. **Novedades**: qué cambió en cada versión. Cuando sale una versión nueva, la campana te avisa **una sola vez**.

### Mi perfil: tu nombre y tu rosa

Toca tu avatar (arriba a la derecha) y elige **Mi perfil**:

1. **Tu nombre:** escríbelo como quieras que te vean los demás (de 2 a 60 letras). Lo puede cambiar cada quien, nadie más; tu rol no cambia.
2. **Tu rosa:** elige entre 12 rosas de distintos tipos (roja, blanca, rosada, amarilla, coral, lavanda, burdeos, durazno, fucsia, bicolor, silvestre y capullo). Aparece en la barra, en tu menú y en los avisos. Con **Usar mis iniciales** vuelves a tus iniciales.
3. Pulsa **Guardar mi perfil**. Para cambiar el nombre hay que haber completado la configuración de la base de datos; la rosa no lo necesita.

### El festejo

Cuando guardas, subes o editas algo florece una **rosa**, caen pétalos y debajo **dice qué pasó** («Reporte subido: 120 registros»). Si algo falla, la rosa se marchita y **dice el error** en palabras claras. No sale con avisos de «copiado», ni dos veces seguidas. Si no te gusta, apágalo en *Efectos y festividades* (tu menú): con **Apagado** no florece nada (queda solo el aviso normal) y con **Suave** salen menos pétalos. Si tu aparato pide «reducir movimiento», tampoco sale.

### Hoy, hora a hora (en el TIC)

En **Tablero Integrado del Colaborador (TIC)**, al abrir a una persona, debajo de sus indicadores aparece **«Hoy, hora a hora»**: cómo ha ido su rendimiento durante el turno de hoy.

- **La gráfica:** un punto por cada hora, con su rendimiento (tallos por hora), y la línea de puntos de la **meta**. Cada tramo va en **verde** (mejoró frente a la hora anterior), **azul** (igual) o **rojo** (empeoró); mejora o empeora si cambia **5 % o más**. Los puntos tienen el color del estado de esa hora (Excelente, Cumple, A punto de cumplir, Por mejorar).
- **Tocar una hora** (por ejemplo, 6 a 7 de la mañana) muestra su detalle: rendimiento, % de la meta, estado, qué pasó frente a la hora anterior, y los tallos y minutos trabajados.
- **Lo que dice en palabras:** el promedio del día, su mejor y su peor hora, cuántas veces mejoró y empeoró, la **tendencia** del día (necesita 3 horas o más) y, si hace falta, un **consejo**: por ejemplo, «lleva 2 horas bajando: conviene acercarse y ver qué cambió».
- **Qué se guarda:** solo el día de hoy. Cada hora queda guardada aunque un reporte nuevo reemplace al anterior (SQL de la sección 34) y **a las 6:00 a. m. se borra todo lo del día anterior**, pero nada del Histórico.
- **Quién va bajando hoy:** en la pantalla de inicio del TIC, antes de elegir a nadie, salen las personas que hoy van bajando hora tras hora; un toque abre su tablero.
- Se actualiza sola cuando se sube un reporte nuevo.

### Simulacro de situaciones (solo Administrador)

En **Configuración**, el Administrador tiene un panel para **ver cómo se ve cada situación especial sin tocar ningún dato**. Cada tarjeta tiene un botón **Ver**:

- **Meta del día:** 25, 50, 75 y 100 % (la flor se abre y se felicita al equipo; al 100 % hay confeti).
- **Líneas y rendimiento:** una línea toma el liderazgo, una línea supera a otra, el rendimiento sube o baja de golpe, la meta del día avanza rápido.
- **Al guardar o subir algo:** el festejo con su aviso, y cómo se ve un error.
- **Avisos:** un aviso de muestra en la pantalla de este aparato (pide permiso de notificaciones; no se envía a nadie).

La simulación se abre a pantalla completa con la barra **«SIMULACRO · no cambia ningún dato»**; con **Ver otra vez** la repites y con **Cerrar** (o la tecla Esc) vuelves. Los carteles se generan con la **misma lógica real** de la presentación, alimentada con datos de muestra: lo que ves es lo que verá el público. Si tienes los efectos apagados no florece la rosa del festejo (se enciende en tu menú → Efectos).

### Avisos importantes: la campana y los avisos fuera de la app

Cuando alguien **sube** información importante, la app lo avisa. Son cinco avisos:

| Aviso | Cuándo sale |
|---|---|
| **Turno hora a hora cargado** | Cuando se sube el rendimiento del Turno Actual (dice hasta qué hora llega) |
| **Clasificación cargada** | Cuando se guarda la clasificación del día |
| **Histórico cargado** | Cuando se carga el histórico de un día |
| **Resumen semanal listo** | Cuando se carga el **último día laboral de la semana** (el sábado, o el viernes si el sábado es festivo) |
| **Resumen mensual listo** | Cuando se carga el **último día laboral del mes** (el último que no sea domingo ni festivo) |

- **En la campana los ven todos**, durante 3 días, con un botón **Ver** que lleva a la pantalla.
- **Fuera de la app** (en la pantalla del celular, **aunque la app esté cerrada**) solo le llegan a quien **el Administrador active**: en *Usuarios*, columna **Avisos fuera de la app**, se marca para cada persona cuáles avisos recibe. Cada persona, además, debe **aceptarlos en su propio aparato**: *Mi perfil → Avisos fuera de la app → Activar en este aparato*.
- **iPhone:** solo funcionan con la app **instalada** (Compartir → *Añadir a pantalla de inicio*, iOS 16.4 o superior) y abierta desde ahí. **Android:** desde Chrome.
- Un mismo aviso no se repite (por ejemplo, el mismo turno a la misma hora), y **quien cargó no recibe su propio aviso**.
- Si algo del envío falla, la carga **nunca se estorba**: el aviso es «lo mejor posible».
- Requiere el SQL de la **sección 38** y las llaves `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` en Vercel (ver *Instalación y mantenimiento*).

### Presentar: no se cierra sola

La presentación está pensada para los televisores y **no se cierra por ninguna razón propia de la app**:
- **Un corte de internet no la saca.** Cuando el internet se va y vuelve (el Wi-Fi de un televisor suele hacerlo), la presentación sigue donde estaba.
- **Si la página se recarga** (por ejemplo, porque la app se actualizó sola con una versión nueva), **se abre sola otra vez**, en la misma pestaña y hasta 12 horas después. Pasadas las 12 horas ya no se retoma, para no imponerle una presentación a quien abre la app otro día.
- **Si algo falla al dibujarla,** se recupera sola en pocos segundos (y queda anotado en Seguridad → Errores recientes), en vez de cerrarse.
- **Solo se cierra con el botón «Salir»** (Esc solo sale de la pantalla completa del navegador).
- Las diapositivas del **Turno Actual** (Podio y Hora a hora) dicen hasta qué hora llegan los datos: «Turno Actual · datos hasta las 10:00 a. m.».

### Presentar: carteles de eventos

Mientras la presentación está en pantalla, si pasa algo especial aparece un **cartel grande que se sobrepone** (sin salirte de la presentación) durante 7 segundos:

- **Cambio de líder / adelantamiento:** una línea supera a otra o toma el primer puesto (solo con producción real: el líder debe tener al menos 300 tallos).
- **El rendimiento sube o baja de golpe:** cambia 5 % o más (y 20 tallos por hora o más) entre una actualización y la siguiente. A primera hora (menos del 10 % de la meta) no se anuncia.
- **La meta del día avanza rápido:** sube 8 puntos o más de golpe.
- Los carteles no se pisan: si hay varios, salen uno tras otro; y no tapan la celebración de los hitos del 25, 50, 75 y 100 %.
- En la diapositiva de **Clasificación por línea** una etiqueta dice **qué hora se está viendo** («Clasificación de la hora … · en curso / hora completa»).

## Notificaciones (la campana)

Arriba a la derecha. **Solo lo crítico interrumpe** (un aviso flotante, una vez al día); lo demás espera en la campana, **ordenado por importancia**: *Requieren atención*, *Importantes* e *Informativas*. Cada aviso trae un botón para ir a resolverlo.

- **Tocar un aviso** lo abre completo, con el detalle de qué pasó y qué hacer, y lo deja **leído**: no vuelve a aparecer mientras la situación siga igual (si empeora, sí). La pestaña **Leídas** los guarda para consultarlos.
- **Mañana:** te lo recuerda al día siguiente. **✕:** lo descarta.
- **No molestar** (la lunita): silencia los avisos flotantes durante 1 hora o hasta mañana.
- Cada rol ve solo lo suyo. Ejemplos: rendimiento bajo sostenido (3 o más días seguidos bajo el 90 % de la meta), devoluciones o Histórico sin cargar (sin contar domingos ni festivos), clasificadores sin asignar, base de datos casi llena, copia mensual pendiente, depuración semestral, el festivo del día y las **novedades de cada versión**.

## Fotos: vista previa, pantalla completa y descarga

Todo lo que se puede descargar como imagen se puede **ver antes**, igual a como saldrá: ranking de Reportes, Top 5 y Top 3 por causa, Clasificación, tablero de formadoras. Pulsa **Pantalla completa** para verla más grande y `Esc` para cerrar. Lo que ves y lo que se descarga salen del mismo dibujo, así que no pueden diferir. La vista previa se ajusta al ancho de tu pantalla (se ve entera, sin mover nada) y se **agranda o achica** con los botones **− / Ajustada / +**, pellizcando con dos dedos o con `Ctrl` + rueda. Las fotos de rendimientos dicen arriba el **horario** que cubren (ej. *6:00 a. m. – 11:00 p. m.*).

## Roles y permisos

| Rol | Qué puede hacer |
|---|---|
| **Administrador** | Todo, incluida Auditoría, Seguridad, Configuración y Usuarios |
| **Ingeniero** | Ver todo y cargar/editar datos; ve Gerencia con su clave |
| **Profesional** | Solo visualización: ve todo, no edita nada |
| **Digitador** | Cargar/editar datos; además Configuración y Usuarios |
| **Supervisor** | Solo **ver** (sin botones de subir, editar ni borrar) |
| **Formador** | Solo **ver**, igual que el Supervisor |
| **Supervisora de empaque** | Ve la operación y **Empaque** completo (incluidas metas y calidad) |
| **Formador de empaque** | Solo **Empaque**: registra lo del día (horas, tiempos muertos, rendimientos y el Excel PackingReport) |

**Cómo se usa muestra solo lo que tu rol puede usar:** el recorrido, las lecciones y el manual en texto se arman con los módulos de tu rol (con el botón **Ver el manual completo** puedes leer también lo de los demás).

## Flujo recomendado del día

1. Al empezar el turno, sube el **Reporte Consolidado Boncheo** a *Turno Actual* (*Rendimientos*).
2. Revisa el **Dashboard** durante el día; usa **Presentar** en la pantalla del equipo.
3. Carga la **clasificación** y la **asignación diaria** (y los clasificadores, si hay).
4. Al cerrar el día, guarda lo del día en **Histórico** y carga las **Devoluciones**.
5. Cada semana, mira el **Ranking** y el **TIC** de quien necesites.
6. Cada mes, el Administrador confirma que se hizo la **copia automática** (*Auditoría*).

## Sin conexión a internet

La app sigue abriendo sin internet y te muestra **lo último que viste**; para guardar cambios necesita conexión.

- Abajo aparece un aviso **«Sin conexión»**. Solo sale cuando de verdad no hay internet (se confirma dos veces); un servidor lento o con un error **no** cuenta como "sin conexión".
- Sin internet **ver** funciona (con los datos guardados) y **guardar** te avisa con claridad en lugar de quedarse colgado.
- Al volver el internet el aviso cambia a **«Conexión restablecida»** y la pantalla vuelve a pedir los datos sola.
- Por seguridad, esos datos guardados se borran al iniciar o cerrar sesión.

**En el celular:** como a veces hay señal pero no hay datos, ninguna consulta espera más de 10 segundos; pasado ese tiempo se muestra lo último guardado y aparece «Sin conexión». Tu sesión **no se cierra** por una señal mala: solo se cierra si tú sales o si el Administrador desactiva tu cuenta.


**Lo que usas queda listo apenas entras (precarga):** la app aprende qué consulta cada pantalla que abres con internet y, unos segundos después de entrar y solo en un momento libre, vuelve a pedir esas consultas **con las fechas de hoy** y las guarda. Así, si luego se va el internet, la pantalla de hoy abre al instante con sus datos. Reglas:
- Solo precarga lo que **tú ya usas** (lo aprende la primera vez que abres cada pantalla con internet).
- No lo hace si la conexión es muy lenta o el celular tiene activado el ahorro de datos, y no más de una vez cada 20 minutos.
- Se borra al cerrar sesión, como el resto de lo guardado en el aparato.
- Una pantalla que **nunca** has abierto con internet no tendrá datos guardados: el aviso lo dice con claridad y se arregla sola la próxima vez que entres con internet.

## Celulares (iPhone y Android)

- **Menú:** el botón ☰ abre la barra lateral verde desde la izquierda (ya no hay barra flotante abajo).
- Las explicaciones largas se ven en 3 líneas con **Leer más**; las tablas se ven igual que en el computador (mismas columnas, orden y colores) y se deslizan de lado con el dedo; las pestañas de cada módulo van en una fila que se desliza de lado.
- La barra de arriba es de **una sola fila** y queda fija: el menú de **tres líneas** (☰) siempre está a la mano, junto al **logo de la app**, el título, la campana y tu avatar. Los botones de cada pantalla van debajo, sin tapar nada.
- Los menús respetan la muesca y la barra del iPhone, y las vistas previas ocupan la pantalla completa con zoom.

## Preguntas frecuentes

**¿Por qué el presentismo de alguien es bajo?** Revisa si es clasificador: solo cuentan los días con asignación. Y recuerda que domingos y festivos no cuentan si no fue citado.

**¿Por qué un día no aparece en Devoluciones?** Todavía no se ha cargado; la campana avisa cuando faltan 2 o más días de trabajo.

**¿Puedo recuperar datos borrados?** Sí, si hay una copia: *Auditoría → Copia de seguridad → Importar*.

**¿Se manda algo por WhatsApp?** No. Los resúmenes y las imágenes se ven, se descargan o se copian desde la app.

**¿La app funciona sin internet?** Sí, para **ver** lo último guardado (mira *Sin conexión a internet*); para subir reportes o guardar cambios necesita conexión.

## Limitaciones honestas

- La **copia mensual automática** depende de que la tarea programada de Vercel esté configurada; si no, la campana avisa desde el día 3 que falta.
- El **PDF** y el **Excel** de Reportes no tienen vista previa propia (las imágenes sí).
- Lo que **no** está probado en dispositivos reales (iPhone/Android) ni en una base de Supabase con Storage real se indica en las notas de cada versión.

<!-- USO:FIN -->

<!-- TECNICO:INICIO -->

## Instalación y mantenimiento

Lo que sigue es para quien administra la aplicación (no aparece en la pantalla *Cómo se usa*).

### Parte 1 — Base de datos en Supabase (una sola vez)

1. Entra a **supabase.com**, crea un proyecto y espera a que termine de aprovisionarse.
2. Abre el **SQL Editor** y pega **todo** el contenido de `supabase/migracion_autenticacion.sql`. Se puede volver a ejecutar para actualizar una base existente; la sección 32 ya no se usa y se puede omitir.
3. En **Authentication → Providers → Email**, desactiva **Confirm email**.
4. En **Authentication → Users** crea el primer administrador y, en la tabla `perfiles`, ponle `rol = 'administrador'` y `es_super_admin = true`.
5. En **Project Settings → API** copia la **Project URL**, la **anon public key** y la **service_role key** (esta última solo para Vercel, nunca en el código).

### Parte 2 — Probarlo en tu computador

Requisitos: **Node.js 18 o superior**.

1. Descomprime el proyecto y abre una terminal dentro de la carpeta.
2. Crea un archivo `.env` con:
   ```
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-anon-real
   ```
3. Instala y ejecuta:
   ```
   npm install
   npm run dev
   ```
4. Abre **http://localhost:5173**.

### Parte 3 — Publicarlo gratis en Vercel

1. Sube la carpeta a un repositorio de GitHub y créalo en **vercel.com** (*Add New → Project*).
2. Antes de *Deploy*, agrega en **Environment Variables**:
   - `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (como en `.env`).
   - `SUPABASE_SERVICE_ROLE_KEY` (solo en Vercel): la usan crear/gestionar usuarios y la copia automática.
   - `CRON_SECRET` (una clave larga inventada por ti): protege la tarea programada.
   - `BON_SUPABASE_URL` y `BON_SUPABASE_SERVICE_ROLE_KEY` (secretas): la **base de datos aparte de Bonificaciones** (ver «Base de datos de Bonificaciones»).
   - `VITE_URL_PUBLICA` (opcional, pública): la dirección de la app en Vercel (`https://…`). Solo se usa al generar un QR del TIC desde tu computador, para que el QR abra en el celular.
   - `VAPID_PRIVATE_KEY` (secreta) y `VAPID_SUBJECT` (`mailto:tucorreo@ejemplo.com`), más `VITE_VAPID_PUBLIC_KEY` (pública, se incrusta al compilar): son las llaves de los **avisos fuera de la app**. Se generan con `npx web-push generate-vapid-keys`.
3. Pulsa **Deploy**. Cada `git push` republica sola.

### Copia mensual automática (tarea programada)

`vercel.json` programa una llamada diaria a `/api/cron-diario` (9:00 a. m. de Colombia). Si todavía no hay copia del mes, el servidor la genera y la guarda en el almacenamiento privado `respaldos` (se crea con la sección 30 del SQL). No depende de que alguien abra la app. Si no tienes `CRON_SECRET` y `SUPABASE_SERVICE_ROLE_KEY`, no se ejecuta.

### Actualizar después de hacer cambios

1. Sustituye los archivos del proyecto y ejecuta `npm install` si cambió `package.json`.
2. Si hay secciones nuevas en el SQL, ejecútalas en Supabase.
3. `git push`. La app instalada se actualiza sola.

### Base de datos de Bonificaciones (proyecto aparte)

1. En **supabase.com** → *New project* (por ejemplo «tmcontrol-bonificaciones»). El plan gratis da 500 MB solo para esto.
2. En ese proyecto: *SQL Editor → New query* → pega `supabase/bonificaciones_base_aparte.sql` → *Run*. Crea las tablas `bon_*` cerradas al público (solo entra el servidor).
3. En ese proyecto: *Project Settings → API* → copia la **Project URL** y la llave **service_role**.
4. En **Vercel → Settings → Environment Variables** agrega `BON_SUPABASE_URL` (la URL) y `BON_SUPABASE_SERVICE_ROLE_KEY` (la service_role) → *Redeploy*. En tu computador pon las mismas dos en `.env`.
5. Si falta algo, Configuración y el módulo lo dicen con un mensaje claro («Falta conectar la base de datos de Bonificaciones…»). El resto de la app sigue igual.

### Comandos útiles

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor local |
| `npm run build` | Compilación de producción (con service worker) |
| `npm run build:sin-pwa` | Compilar sin el service worker (diagnóstico) |
| `npm run verificar-arquitectura` | Comprueba las reglas de dependencia y que no queden marcas de conflicto de Git |
| `npm run verificar-secretos` | Revisa que no haya llaves ni contraseñas escritas en el proyecto y que `.gitignore` proteja los `.env` |
| `npm run verificar-arranque` | Comprueba que el arranque de la app no cargue librerías pesadas (Excel, PDF, gráficos) |
| `npm run verificar-manual` | Comprueba que cada módulo y la versión actual estén en este manual |
| `npm run probar-bonificaciones` | Prueba el cálculo de Bonificaciones con casos reales del Excel (escalones, asistencia, calidad, meta global, cortes) |
| `npm run revisar-instalacion` | Busca archivos `package.json` dañados en `node_modules` |
| `npm run diagnosticar-build` | Señala qué archivo falló si la compilación se detiene |

### Si la app no carga o la compilación falla

1. Debe existir `.env` (o las variables en Vercel). Tras agregarlas en Vercel, haz **Redeploy**.
2. Si en Windows la compilación se detiene al generar el service worker, el proyecto ya usa una carpeta temporal propia; ejecuta `npm run revisar-instalacion`.
3. Si Git dejó marcas `<<<<<<<` en algún archivo, `npm run verificar-arquitectura` las encuentra.
4. En la app, usa la consola del navegador (`F12`) para ver el error.

### Estructura del proyecto

```
torremolinos-control/
├── MANUAL.md                ← este manual (lo lee también la pantalla "Cómo se usa")
├── supabase/migracion_autenticacion.sql   ← todo el esquema y las funciones
├── api/                     ← funciones del servidor (usuarios y copia mensual)
├── scripts/                 ← verificadores (arquitectura, manual, instalación)
└── src/
    ├── lib/                 ← lógica: módulos PUROS (cálculos) y de infraestructura (base de datos)
    ├── components/          ← piezas de pantalla
    ├── pages/               ← una página por módulo
    └── styles/              ← estilos
```

La regla de dependencias (la lógica pura no toca la base de datos ni la pantalla) está en `ARQUITECTURA.md` y la vigila `npm run verificar-arquitectura`.

### Cómo se mantiene este manual

**Cada vez que se actualiza la app o se agrega una función, este manual se actualiza en el mismo cambio:**

1. Si hay un **módulo nuevo**, agrégalo a la tabla *Módulos incluidos*, escribe su sección en *Cómo se usa cada módulo* y crea su paso en el recorrido (`src/lib/recorrido.js`, con su dibujo en `src/components/recorrido/Visuales.jsx`) y su lección interactiva (`src/lib/aprende.js`: un simulador o cuatro cartas para descubrir, y un reto de tres opciones). Los textos son cortos: título, una frase y hasta 4 puntos.
2. Si cambia o se agrega una función de uno existente, ajusta su sección.
3. Sube la `version` de `package.json` y agrega arriba, en *Historial de cambios*, una entrada `### Versión X.Y.Z — dd/mm/aaaa · título`.
4. Ejecuta `npm run verificar-manual`: falla si falta un módulo del menú (en la tabla, en su sección, en el recorrido o en las lecciones), si un texto del recorrido o de un reto es demasiado largo o la versión actual no está en el historial.

La campana avisa a cada persona, una sola vez por versión, que hay novedades.

<!-- TECNICO:FIN -->

<!-- NOVEDADES:INICIO -->

### Llaves y variables (importante: nunca se suben a GitHub)

- **Públicas** (van dentro de la app): `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- **Secretas** (solo en el servidor): `SUPABASE_SERVICE_ROLE_KEY` (crear y administrar usuarios) y `CRON_SECRET` (copia mensual y reinicio de las 6 a. m.). **Nunca** llevan `VITE_` delante.
- En tu computador van en el archivo **`.env`** (copia `.env.example`). Ese archivo está en `.gitignore`: no se sube. En internet van en **Vercel → Settings → Environment Variables** (marca Production y Preview) y luego **Redeploy**.
- **Si sale «este servicio todavía no está configurado»:** Supabase → Project Settings → API → copia la llave `service_role` → pégala en Vercel como `SUPABASE_SERVICE_ROLE_KEY` → crea `CRON_SECRET` con un texto largo al azar → Redeploy. En tu computador pon las mismas dos en `.env` y reinicia `npm run dev`.
- `npm run verificar-secretos` revisa que no haya llaves escritas en el proyecto y que `.gitignore` proteja los `.env`.

## Historial de cambios

### Versión 1.70.4 — 23/12/2026 · Hora de los datos en el Dashboard (≈ 1 día)
- **Dashboard → tarjeta «Total Tallos» del Turno Actual:** donde decía «Última carga por hora» ahora sale **la hora de los datos** (por ejemplo «🕒 11:00 a. m.»): hasta dónde llega la última carga del turno. Si hoy no hay cargas, dice «Sin cargas hoy». Igual en la vista de presentación del Dashboard.
- Sin SQL nuevo (la hora ya venía en los datos del turno).

### Versión 1.70.3 — 23/12/2026 · Tabla estándar descargable y arreglo de «unsupported color function» (≈ 1 día)
- **Configuración → Curva de aprendizaje:** debajo de la tabla de **Boncheo** y de la de **Clasificación** está la fila **«Descargar esta tabla»** (Imagen, PDF, Word y Excel). Descarga **lo que está en pantalla**, aunque todavía no se haya guardado.
- **La tabla estándar, muy visual:** el sello **«Estándar»**, una franja con las cifras clave (meta del bonchador o clasificador, días de formación, el último día con sus tallos por hora y su % de la meta, y la calidad mínima), y la tabla con las mismas columnas de Configuración: Día · % mín. calidad (en píldora) · % mín. rendimiento (con su barra) · Rendimiento mín. esperado (con su barra y el número grande). El último día va resaltado.
- **Arreglado: «Attempting to parse an unsupported color function "color"»** al descargar en imagen o PDF (salía sobre todo en Firefox). Ahora también se convierten los colores de los adornos de la pantalla (::before/::after) y los de texto; y si aun así la descarga encuentra un color que no entiende, se reintenta sola revisando todos los estilos. Sirve para TODAS las descargas de imagen y PDF de la app.
- Sin SQL nuevo.

### Versión 1.70.2 — 23/12/2026 · Ficha «Rendimientos esperados» descargable (≈ 1 día)
- **Nueva ficha «Rendimientos esperados · Curva de aprendizaje de N días»** (los días salen de la curva guardada; con 10 días dice «de 10 días»), con el logo y la fecha.
- **Filtros:** **Ver: Tabla / Curva / Las dos** (empieza en Tabla) y **Labor: Las dos / Clasificación / Boncheo**. El subtítulo dice qué labor es.
- **La tabla** tiene las mismas columnas de Configuración: Día · % mín. calidad · % mín. rendimiento · Rendimiento mín. esperado (tallos/h, con su barra). El último día va resaltado. **La curva** muestra los tallos por hora esperados día a día con la meta de cada labor.
- **Se descarga en Imagen, PDF, Word y Excel**, con lo que esté elegido en los filtros (solo la tabla, solo la curva o las dos; una labor o las dos). El Excel trae las tablas lado a lado con barras de color (y la curva como imagen si se eligió) y una hoja «Datos» en filas.
- **Dónde está:** en **Configuración → Curva de aprendizaje**, debajo de las tablas, y en **Formación → Curva de aprendizaje**, arriba. Va plegada hasta que se abre. Muestra lo guardado: si se cambian las tablas, hay que guardarlas y volver a abrir la ficha.
- Sin SQL nuevo. Se agregó la librería `docx` (solo se descarga al pedir el Word).

### Versión 1.70.1 — 23/12/2026 · Matriz de curva de aprendizaje: curva grande y descarga (≈ 1 día)
- **Formación → Control por formador:** arriba hay un selector **«Curva: Al lado / Grande, debajo de la matriz»**. Con «Grande», la curva de aprendizaje de cada grupo (y la de «Todas juntas») va a todo lo ancho, debajo de su matriz. La app recuerda la elección en ese dispositivo.
- **Descargar en imagen o PDF:** cada grupo tiene sus botones **Imagen** y **PDF**, y arriba están los de **todos los grupos** (o de «Todas juntas»). El archivo trae la matriz completa (todas las columnas, aunque en pantalla haya que mover hacia los lados), la curva grande debajo, el nombre del formador, la fecha de corte y qué significa cada color. Los archivos salen con el nombre del formador y del grupo.
- En la curva, las personas ya no usan el dorado, que es el color de la línea de «Esperado».
- **Arreglado en todas las descargas de imagen o PDF de la app:** algunos colores modernos de la pantalla hacían que la descarga se cancelara sin avisar; ahora se convierten antes de tomar la foto. Los dibujos (curvas y gráficos) ya no salen recortados.
- Sin SQL nuevo.

### Versión 1.70.0 — 22/12/2026 · Plan de trabajo, Material y tablero de formadores (≈ 1 día)
- **Plan de trabajo (en el seguimiento de cada persona):** ahora son 9 días con nombre («Bienvenida a la posco», «Conocer la flor», «Primer día con exportación», «Hazlo tú y explícamelo», «Calidad primero», «Ritmo y precisión», «Cada vez más solo», «Menos ayuda, más confianza», «Día de cierre»). Cada día trae su etapa de la Instrucción de trabajo (Preparar · Presentar · Comprobar · Seguimiento), la meta del día (con lo esperado y lo que hizo), cómo enseñar ese día, el dojo que lo acompaña y una pregunta para hacerle a la persona. Arriba, una franja muestra en qué etapa va.
- **Cada tema dice qué es:** al lado del nombre va una línea que lo explica y, al tocarlo, se abre su ficha con sus pasos. La **Conversación de 7 pasos** es la forma de dar retroalimentación sin regañar (intención clara, prepararse, conexión, el hecho, preguntas poderosas, acuerdos y validarlos), con un ejemplo en cada paso. También tienen su ficha la **Ayuda frecuente** (4 pasos, conformidad y rendimiento parcial) y la **Hoja de desglose** de clasificación y de boncheo (pasos, puntos clave y razones). Todo sale de las fichas de la Ruta de formación y de los dos videos de Material. En la bitácora, cada tema también dice qué es.
- **Plan de hoy:** cada persona muestra el nombre de su día, la etapa, la meta de hoy, los temas (que se tocan para ver qué son) y la pregunta del día.
- **Material, renovado:** «La caja de herramientas del formador»: las 4 fichas (Instrucción de trabajo, 7 pasos, ayuda frecuente y hoja de desglose), una **calculadora de la ayuda frecuente** (conformidad de la muestra y rendimiento parcial, con el mínimo), los dos videos con **lo que dicen, línea por línea** (al tocar una línea el video va a ese momento), la **lista de verificación** de cada labor para marcar en pantalla, el plan de 9 días de un vistazo y accesos a Dojos, Guía de lectura, Ruta y el PDF de los dojos.
- **Tableros → «Formadores» (nuevo):** cómo le va a cada formador con su gente. Arriba: personas en meta, en formación, % de lo esperado, aprobación y el semáforo de todos. Luego la comparación entre formadores y una tarjeta por formador con su semáforo, % de lo esperado y desviación, día promedio en que llegan al estándar, calidad, bitácora al día, aprobación, devoluciones, la curva del grupo y sus personas (al tocar una se abre su seguimiento en Formación). Se puede ver solo lo de ahora o también las cerradas de los últimos 120 días, y filtrar por labor. **Se descarga** en Excel (formadores, personas, día a día y cómo se calcula), en imagen o en PDF. Lo ven Administrador, Ingeniero, Supervisor y Formador; necesita temporada activa. Las reglas de cada número están en pantalla.
- **Video guía de Formación:** nueva **Parte 8 · Lo nuevo de Formación** (ingreso y flor nacional, control por formador y parejas, plan de trabajo, plan de hoy, Material y el tablero de formadores) y resumen nuevo. Se abre una vez más para que lo vean.
- **Arreglado:** en Curva de aprendizaje la palabra «Mostrar» quedaba tapada.
- Sin SQL nuevo.

### Versión 1.69.1 — 22/12/2026 · Dojos, Guía de lectura y ventanas en el teléfono (Android y iPhone) (≈ 1 día)
- **Botón «atrás» del teléfono:** ahora cierra la ventana que esté abierta (la presentación de los Dojos, una lección, el certificado, la cartilla, el visor de la Guía de lectura, el detalle de una persona, el editor del día, el menú, los visores de fotos y recetas, las fichas de Bonificaciones, etc.) en vez de sacarlo del módulo. Si hay una ventana encima de otra, se cierran de a una.
- **iPhone con la app instalada:** las barras de arriba (con la ✕ para salir) quedaban debajo de la hora y la batería, donde el iPhone no deja tocar. Ahora empiezan por debajo.
- **Guía de lectura:** «Ampliar» agranda de verdad la página del manual (casi 3 veces en el teléfono) y se mueve con el dedo hacia los lados y hacia abajo; «Ajustar» la vuelve a su tamaño.
- **Dojos · Presentar con el teléfono acostado:** la diapositiva sale completa, con su diseño de pantalla ancha y del tamaño de la pantalla (antes se cortaba). En el iPhone no sale el botón de pantalla completa, porque el iPhone no lo permite para páginas.
- **Dojos · Leer y Guía de lectura en el teléfono:** se dibujan completas desde el principio (antes, para ir rápido, se dibujaban por partes y en algunos teléfonos quedaban partes en blanco). El índice ahora cae en el capítulo exacto.
- Revisadas en un teléfono de 360 px las pestañas de Formación y los módulos principales: nada se sale de la pantalla. Sin SQL nuevo.

### Versión 1.69.0 — 22/12/2026 · Parejas por día en Formación (≈ 1 día)
- En **Formación → Control por formador** hay una tercera vista, **«Parejas por día»**: cada fila es una pareja bonchador + clasificador asignada ese día (en Líneas o en la bitácora) donde al menos uno de los dos está en formación.
- Muestra la fecha, el bonchador, el clasificador (marca quién está «en formación»), el **rendimiento de la pareja** y sus **devoluciones** (son los del bonchador ese día, la misma regla del TIC), y para la persona en formación su día de curva, la desviación (+/−) y el %.
- Arriba se elige **un día exacto** (o todos); con un día elegido sale el total del día (rendimiento promedio y devoluciones). Abajo, plegado, el **Resumen por pareja**: días juntos, desde–hasta, rendimiento promedio y devoluciones totales.
- Ahora también se ven las parejas cuando la persona en formación es el **bonchador** (con qué clasificador trabajó). Su rendimiento sigue siendo el suyo.
- Si no hay dato se dice «Sin dato»; si no hubo parejas, un aviso honesto. No necesita SQL nuevo: lee la tabla de parejas que ya existe (`asignaciones_clasificador`, base principal).
- **SQL:** se quitaron los archivos «TODO_BASE…». Ahora se entrega solo lo que cambia: `supabase/MODIFICACIONES_BASE_BONIFICACIONES.sql` (fecha de ingreso y flor nacional de la v1.66). En la base principal no hay nada que correr.

### Versión 1.68.1 — 22/12/2026 · En Formación todo depende de la pareja (también la calidad) y SQL en un solo archivo por base (≈ 1 día)

- **Calidad con pareja:** en Formación, el día que un clasificador trabaja con un bonchador toma también la **calidad** del bonchador (como el rendimiento y las devoluciones). Si el bonchador no tiene calidad ese día, queda la suya. Se marca con una raya azul y lo dice al pasar el dedo. La liquidación de Bonificaciones no cambia.
- **Todo el SQL en dos archivos**, uno por base, que se pueden correr completos las veces que sea (no borran ni duplican nada):
  - Base de **BONIFICACIONES:** `supabase/TODO_BASE_BONIFICACIONES.sql`.
  - Base **PRINCIPAL:** `supabase/TODO_BASE_PRINCIPAL.sql`.

### Versión 1.68.0 — 22/12/2026 · Ingreso y comienzo de formación, persona nueva, desviación y grupos por día de ingreso (≈ 1 día)

- **Dos fechas arriba al poner en formación:** «Ingresó el» y «Comenzó formación el»; desde el comienzo corren los días de formación. Si todavía está con flor nacional, se marca la casilla y queda solo la fecha de ingreso.
- **Persona nueva:** se busca en la base de datos por nombre, código o Emp.Cod; si no está, «Agregar … como persona nueva» la crea en Personas (con su Emp.Cod si ya lo tiene, o sin código para unirla después con «Unir personas»).
- **Desviación:** cada día muestra cuánto hizo de más o de menos frente a lo esperado (**+5** / **−5** t/h), en el Control por formador, la bitácora y el detalle, con su promedio.
- **Filtros:** «Bonchadores / clasificadores» (los dos, solo bonchadores o solo clasificadores) y **Grupo = el día que ingresó** (todas las fechas o una).
- **Control por formador:** los días entre el ingreso y el comienzo salen como **Nacional · sin formación**; las personas que siguen en flor nacional también aparecen; «**No registrado**» (sin producción ni bitácora) se distingue de «Sin dato»; nueva vista **Todas juntas** (todas alineadas por día de curva).
- Sin SQL nuevo.

### Versión 1.67.0 — 22/12/2026 · Control por formador (matriz + curva), parejas en formación y festivos (≈ 1 día)

- **Control por formador:** matriz por formador y grupo (día que entraron) con «Día N de curva» arriba de cada fecha, el esperado, el rendimiento y % de cada día, devoluciones y pareja, y la curva de aprendizaje del grupo al lado. Nuevo filtro **Grupo (día que entró)**.
- **Parejas:** en formación, el clasificador en pareja toma ese día el rendimiento y las devoluciones del bonchador (como en el TIC). La pareja es la de Líneas (queda guardada) y se puede poner desde la bitácora del día. Sin dato, lo dice.
- **Festivos:** no son día de curva salvo que se trabajen (ya no cuentan como falta).
- Las pestañas de Formación quedan en una sola fila que se desliza.
- Sin SQL nuevo.

### Versión 1.66.2 — 21/12/2026 · «Ctrl + Shift + R» en el teléfono (≈ 1 día)

- **Bajar la última versión desde el teléfono:** al final del menú, toca el número de la versión (por ejemplo «v1.66.2»). La app borra su copia guardada y baja la última versión publicada, como Ctrl + Shift + R en el computador. **No cierra la sesión ni borra datos.** En la pestaña *Ruta de formación* está el mismo botón: «¿Se ve en blanco en el teléfono? Bajar la última versión y recargar».
- Para saber si un teléfono ya tiene la versión nueva, mira el número al final del menú.
- La Ruta de formación se carga apenas se abre la pestaña (antes esperaba a verse en pantalla).

### Versión 1.66.1 — 21/12/2026 · Arreglo: la «Ruta de formación» en blanco en los teléfonos (≈ 1 día)

- En los teléfonos (y en cualquier equipo con la app instalada) la **Ruta de formación** quedaba en blanco: la parte de la app que trabaja sin internet respondía la página de las fichas con la pantalla principal de la app, que no se deja mostrar dentro de otra. Ahora esa parte deja pasar sin cambio las páginas de Formación, los videos guía y cualquier archivo. La app se actualiza sola al abrirla; no hay que reinstalar ni borrar nada.

### Versión 1.66.0 — 21/12/2026 · Flor nacional y fecha de ingreso, seguimiento desde el ingreso, calidad en Formación y Guía de lectura (≈ 1 día)

- **Dos fechas al poner en formación:** fecha de **ingreso** a la poscosecha y fecha de **formación** (cuando pasa a exportación). Con solo la de ingreso, la persona queda en **flor nacional · aún no cuenta**: se ve con sus datos pero no cuenta en el seguimiento, la curva ni el semáforo. Botón **Pasar a formación** y **No continúa** (queda guardado).
- **Seguimiento desde el ingreso:** línea de tiempo en el detalle de cada persona (ingreso → flor nacional → formación → resultado).
- **Calidad en Formación:** la misma de Bonificaciones; si ya está, solo se lee; si no, el Administrador o el Ingeniero suben el Excel desde Formación y queda en el mismo sitio.
- **Guía de lectura:** el Manual de Poscosecha v2.3 página por página con lo que explica cada dojo, escrito; índice, buscar, glosario al tocar, zoom y tamaño de letra. Sin preguntas.
- **SQL nuevo** en la base de **BONIFICACIONES:** `supabase/formacion_ingreso_bonificaciones.sql` (solo agrega; no borra nada).

### Versión 1.65.1 — 21/12/2026 · Arreglo: la «Ruta de formación» vuelve a verse en la app publicada (≈ 1 día)

- En Vercel la pestaña **Ruta de formación** quedaba en blanco: las reglas de seguridad de la app no dejaban mostrar la página de las fichas dentro de la app ni ejecutar su código. Ahora esa página tiene su propia regla (solo se puede mostrar dentro de la misma app, nunca en otro sitio) y su código salió a un archivo aparte. «Abrir en pantalla completa» también funciona.
- El resto de la app conserva exactamente la misma protección.

### Versión 1.65.0 — 20/12/2026 · Presentación y PDF de los 10 dojos, cartilla renovada y Formación solo para quien enseña (≈ 1 día)

- **Presentación de los 10 dojos** (Dojos → recuadro de arriba): 58 diapositivas con fotos del manual, la mascota y entradas animadas para el televisor; modo **Leer** con todo seguido e **Imprimir**; botón **PDF** con el archivo listo (58 hojas, índice que se toca).
- **Se quitaron los «Dojos en audio»** de Material y de los Dojos (y sus archivos, 17 MB menos). Su contenido quedó en la presentación y en la cartilla.
- **Cartilla renovada** con la identidad de los Dojos: tipografía del manual, colores por capítulo, portada con foto y mascota, separadores con foto, tarjetas del glosario más claras.
- **Ilustraciones nuevas** en la cartilla y en los retos: la rosa con sus partes, el tallo sobre la regleta («¿Este tallo pasa o no pasa?»), la apertura en 3 puntos y los 6 cm de la flor a la lámina.
- **Formación y Formación · Aprendizaje solo para Administrador, Ingeniero, Supervisor y Formador.**
- **Más liviano:** la cartilla y la presentación se cargan solo al abrirlas; las ilustraciones salieron a un archivo aparte para que los Dojos no carguen la cartilla entera.
- **Video guía de Formación actualizado:** la Parte 6 muestra la presentación, la cartilla nueva y Material sin audios (se vuelve a abrir una sola vez).

### Versión 1.64.1 — 20/12/2026 · Video guía de Formación con lo nuevo (≈ 0,5 días)

- **Video guía de Formación actualizado:** nueva **Parte 7 · Recetas de ramos y Aprendizaje** (12 min en total), grabada en la app con las recetas reales de la libreta: el módulo Formación · Aprendizaje, buscar y filtrar recetas, la receta con su cuenta y su dibujo, la regla de armado, «Armar ahora», corregir, fotos, historial, el resumen de la libreta y cómo en temporada Recetas queda dentro de la Formación de temporada. Portada y resumen al día.
- El botón **Video guía** también está en Formación · Aprendizaje. El video se vuelve a abrir una sola vez para quien ya había visto el anterior.

### Versión 1.64.0 — 20/12/2026 · Formación · Aprendizaje: la Formación de todo el año, con Recetas de ramos (≈ 0,5 días)

- **Módulo nuevo «Formación · Aprendizaje»** (menú Gestión), para todos: temas sencillos de formación cuando no hay temporada. Trae **Recetas de ramos**, **Dojos**, **Ruta de formación** y **Material**.
- **Se turna con la Formación de temporada:** al activar la temporada se apaga y aparece la de temporada; al cerrarla vuelve. Nunca salen las dos a la vez (menú, celular y búsqueda de comandos).
- **Recetas de ramos queda en los dos módulos:** pestaña propia en la Formación de temporada y en Formación · Aprendizaje. Ya no sale como módulo suelto en el menú; el enlace `/ramos` lleva a donde toca.
- En Formación · Aprendizaje los Dojos son práctica libre (no hay personas en formación ni bitácora fuera de temporada).

### Versión 1.63.0 — 20/12/2026 · Recetas de ramos: la libreta de armado dentro de la app (≈ 2 días)

- **Módulo nuevo «Recetas de ramos» (Mesa de armado)** en el menú de Operación, para todos: la libreta de recetas de la finca con sus 89 recetas.
- **Base de BONIFICACIONES:** tablas nuevas `ram_catalogo`, `ram_receta`, `ram_rosa`, `ram_verde`, `ram_foto` y `ram_version`, más el almacenamiento privado `ramos-fotos` (SQL `ramos_bonificaciones.sql` y las recetas en `ramos_bonificaciones_semilla.sql`). Todo pasa por `/api/bonificaciones`.
- **Nada se borra:** la base rechaza cualquier borrado en estas tablas; quitar desactiva, archivar oculta y cada guardado deja su respaldo completo en el historial.
- **Visual nuevo:** portada con el ramo más completo armándose solo, tarjetas con el dibujo de cada ramo, la cuenta grande rosas + verdes = total, la **regla de armado** (dónde va cada verde según la distancia), «Armar ahora» a pantalla completa y el resumen de la libreta.
- Fotos del ramo (se achican antes de subir) y la página original de la libreta para comparar.
- Sin internet se ve la última copia del equipo; sin el SQL, la libreta original solo para leer.

### Versión 1.62.1 — 19/12/2026 · Dojos sin cinturones y certificado con código (≈ 1 día)

- **Se quitaron los cinturones.** En su lugar, cada dojo completo deja un sello con el color de su capítulo y su número.
- **Código único en el certificado** con la forma `TM-DOJ-AAMM-XXXXX-V`: año y mes en que terminó, cinco letras propias y una letra de control que avisa si el código se copió mal. Se crea una sola vez por persona y siempre sale el mismo.
- Video guía de Formación actualizado.

### Versión 1.62.0 — 19/12/2026 · Formación: Dojos (≈ 4 días)

- **La «Escuela de poscosecha» ahora se llama «Dojos».** Misma identidad del Manual (Anton, Poppins, franjas de rosas, mascota y madera blanca).
- **Sello por dojo:** cada dojo terminado deja su sello con el color de su capítulo del manual.
- **«Mis errores»:** lo que se falla en las lecciones se guarda; el botón «Repasar mis errores» arma una lección corta solo con eso. Lo que se acierta después sale de la lista.
- **Meta del día** (anillo de 30 puntos) y **sonidos** al acertar, fallar y terminar, que se pueden apagar.
- **Audio original del dojo:** las lecciones que coinciden con uno de los 10 dojos grabados traen el botón «Escuchar el dojo original».
- **Tablero del formador:** se abre en la misma pestaña y muestra a todas las personas en formación con sus lecciones, sus dojos completos y el último día, leído de la bitácora («Dojos: …» en la nota; también entiende las notas viejas «Escuela: …»).
- **Certificado:** quien termina las 24 lecciones recibe un certificado con su nombre para imprimir.
- Video guía de Formación actualizado.

### Versión 1.61.0 — 19/12/2026 · Formación: Escuela de poscosecha (≈ 5 días)

- **Pestaña «Escuela de poscosecha»** (reemplaza al Cuaderno como pantalla principal de aprendizaje): un camino de lecciones cortas, como en las apps de idiomas, con la identidad visual del *Manual de Poscosecha*: títulos en Anton, textos en Poppins, la franja de rosas teñida con el color de cada capítulo (rojo, magenta, verde, azul, morado, turquesa y naranja), la mascota, la madera blanca y la cinta con la frase de cada capítulo.
- **6 unidades y 24 pasos:** bienvenida, del cultivo al cliente, conocer la flor, armar el ramo, sanidad y frío, calidad y trazabilidad, más repasos por unidad, las 10 reglas de oro y la evaluación final. Cada lección dura de 3 a 5 minutos.
- **Una idea por pantalla** con las fotos reales del manual (84 fotos: punto de corte, tallos torcidos, ácaros y trips, etiquetas, la posco…), comparaciones lado a lado, datos con su fuente e ilustraciones que se tocan.
- **Retos que responden al instante:** opciones con foto, verdadero o falso, ordenar el viaje, medir la cabeza en la regleta, clasificar la rosa, ¿pasa o no pasa?, tocar la etiqueta y checklist. Lo que se falla vuelve a salir una vez al final. Puntos, estrellas y días seguidos.
- **¿Quién aprende?:** se elige a la persona en formación; al terminar cada lección queda anotada en su bitácora de hoy (tema de la unidad y «Escuela: …» en la nota). «Abrir todas» deja al formador ir a cualquier lección. «Cartilla para imprimir» abre el cuaderno completo en PDF.
- Video guía de Formación actualizado.

### Versión 1.60.0 — 18/12/2026 · Formación: Cuaderno de aprendizaje de poscosecha (≈ 4 días)

- **La pestaña «Aprende» ahora es el «Cuaderno de aprendizaje»:** una sola pieza continua, como un cuaderno, donde se ve todo. Portada con el nombre de la persona, índice por capítulos a un lado (como separadores) y 18 páginas con todo el Manual de Poscosecha y lo que explican los dojos, ya escrito (no hace falta escuchar los audios).
- **Ilustraciones que se tocan:** el viaje de una rosa, las partes de la rosa, la regleta de cabeza (se mueve la altura y dice el grado), el punto de corte (la rosa se abre del 1 al 3), los tercios del tallo, los grupos color, la distancia de la lámina (6 cm y 4 cm en 1-800) y el termómetro de la flor.
- **Datos investigados con su fuente:** cuánto pesa Colombia en las flores de Estados Unidos, la temperatura recomendada (0–1 °C), cómo se triplica la respiración con el calor, por qué se dobla el cuello de la rosa y cómo se previene la botrytis. Página nueva «La flor sigue viva» y página de fuentes.
- **Prácticas dentro de la página** (clasifica la rosa, ¿pasa o no pasa?, grupo color, código flor-color, plagas, etiquetas, glosario, el viaje), listas para chulear por puesto, sello «Lo entendí» por página, notas por capítulo, las 10 reglas de oro y la evaluación final (se guarda en la bitácora de la persona).
- **Imprimir / PDF:** saca la cartilla completa en papel. «Pantalla completa» para la sala de formación.
- **Material:** se quitaron las fotos de las fichas impresas. Quedan los videos (con subtítulos) y los dojos en audio con su texto.
- El video guía de Formación muestra el Cuaderno.

### Versión 1.59.1 — 18/12/2026 · Desglose de clasificación: pasos 2 y 3 (≈ 1 día)

- En la Ruta de formación, hoja de desglose de **Clasificación**: el paso 2 ahora es «Medir (cabeza y tallo)» y el paso 3 «Observar y despetalar», cada uno con sus puntos clave y razones.

### Versión 1.59.0 — 18/12/2026 · Formación: Academia de poscosecha (Aprende) (≈ 4 días)

- **Pestaña «Aprende» en Formación:** la Academia de poscosecha, hecha con el *Manual de Poscosecha* y los 10 dojos en audio. Cinco capítulos (Del cultivo al cliente, Conocer la flor, Armar el ramo, Sanidad vegetal, Calidad y trazabilidad) con lo que se aprende, lo esencial, las láminas del manual para ver en grande y un quiz por capítulo.
- **Dojos en audio con su texto:** los 10 audios se escucharon y se pasaron a texto con sus tiempos. Mientras suena, la frase se resalta; tocando una frase se salta ahí; velocidad 0,85× a 1,5×. Cada audio tiene ahora su nombre (la cabeza, punto de corte, el tallo, grados, color, tipos de ramos, deshoje y despetale, láminas, plagas y enfermedades, calidad).
- **9 prácticas:** el viaje de una rosa, glosario en tarjetas, «Clasifica la rosa» (cabeza, longitud y calibre: el parámetro menor manda), «¿Pasa o no pasa?» (tallos torcidos), grupo color, arma y descifra el código flor-color, plaga o enfermedad y qué hacer, lee la etiqueta, y la cuenta de la ayuda frecuente (conformidad y rendimiento parcial, como en el video).
- **Evaluación final:** 14 preguntas al azar de los 5 capítulos (aprueba con 80 %). Si se elige a una persona en formación, el resultado se guarda en su bitácora de hoy (nota y tema «Evaluación»); el avance de juegos y quizzes se recuerda en el dispositivo. Botón «Pantalla completa» para proyectar en la sala de formación.
- **Material:** los videos traen subtítulos en español y los audios su texto.
- **Video guía de Formación** rehecho con lo de ahora: curva de 9 días al 80 %, bitácora, código temporal, Plan de hoy y Aprende.
- Donde el audio y el manual no coinciden manda el manual: despetale **máximo 3 pétalos** (el audio de despetale dice 4).

### Versión 1.58.0 — 18/12/2026 · Formación: bitácora diaria, código temporal, ruta y material (≈ 3 días)

- **Curva de aprendizaje automática:** en Configuración → Curva, se pone la meta (t/h), los días de formación (9) y el % del último día (80 %). La app reparte el avance en una curva S (arranca lento, sube a mitad y se asienta): 5 · 12 · 24 · 39 · 54 · 65 · 73 · 78 · 80 %. Con meta 450 en boncheo: 23 · 54 · 108 · 176 · 243 · 293 · 329 · 351 · 360 t/h. Si cambias una celda queda «Ajustada a mano»; «Volver a la curva automática» la recalcula.
- **Bitácora de cada persona (Formación → ficha):** un registro por día desde que llega: si vino, qué hizo (bonchó, clasificó, inducción, dojo), con qué flor (nacional o exportación), con qué código, temas del plan vistos, ayuda frecuente (muestra y defectos → % de conformidad) y nota. Si ese día hay rendimiento se asume flor de exportación.
- **Código temporal:** si la persona bonchó con el código de otra, se anota ese código en esos días y el rendimiento y las devoluciones de ese código esos días se le cuentan a ella. Es la única excepción a «un código por persona» y solo vale dentro de Formación; Rendimientos, Ranking y Bonificaciones no cambian.
- **Plan de hoy:** una tarjeta por persona en formación con lo que toca hoy (instrucción de trabajo, ayuda frecuente, seguimiento), si ya se anotó el día y la acción sugerida.
- **Ruta de formación:** la ruta de aprendizaje postcosecha (fichas de fundamentos, clasificación, boncheo, encapuche y empaque) dentro de la app, con los colores de la marca.
- **Material:** los 2 videos (comunicación en 7 pasos y ayuda frecuente), 10 audios y 17 fichas para ver en grande.
- Pueden anotar la bitácora: Administrador, Ingeniero, Digitador, Supervisor y Formador. Necesita el SQL `BASE_BONIFICACIONES_formacion_bitacora.sql` en la BASE DE BONIFICACIONES; sin él, la ficha avisa y lo demás sigue igual.

### Versión 1.57.4 — 18/12/2026 · Personas: códigos repetidos y buscar por nombre, código o ID (≈ 1 día)

- **Alerta de códigos repetidos:** si dos o más personas ACTIVAS tienen el mismo código (mesa), Personas lo muestra arriba de la tabla en rojo, con quiénes son («Código 45 → ANA … (Emp.Cod …) · LUIS … (Emp.Cod …)»), y la campana avisa a quien puede editar. Tocar una fila filtra la tabla a esas personas para corregir la mesa. Aparte, en amarillo y solo informativo, los códigos de una activa que también tiene alguien inactivo (normal cuando la mesa se reasignó). El Emp.Cod/ID no se puede repetir: la base no lo permite.
- **Buscar por:** Todo · Nombre · Código (mesa) · Emp.Cod / ID. Por nombre, las palabras en cualquier orden. Por código o por ID la búsqueda es EXACTA y dice quién es: «Código 45 → NOMBRE (Emp.Cod …, activa, rol)», «Nadie tiene el código 45» o «El código 45 está REPETIDO: …».

### Versión 1.57.3 — 18/12/2026 · Bonchador y clasificador: cualquier persona de la base (≈ 1 día)

- En Líneas → «Asigna un clasificador a un bonchador», el bonchador y el clasificador pueden ser **cualquier persona de la base**, activa o inactiva, con o sin formador ese día. Debajo del nombre se avisa si está inactiva o si ya clasifica a otro bonchador (al elegirla se cambia). Lo único que no se puede es poner a la misma persona en los dos pasos.

### Versión 1.57.2 — 16/12/2026 · «Formadores», cualquier persona como bonchador (≈ 1 día)

- **Formadores:** en toda la app se dice «formador / formadores» en vez de «formadora / formadoras» (títulos, tablas, presentación, ayudas). Los nombres internos de la base no cambian.
- **Clasificador ↔ bonchador (Líneas):** el bonchador puede ser **cualquier persona** del módulo Personas (antes tenía que estar asignada a un formador ese día); primero salen las asignadas. El clasificador también puede ser cualquiera. Si alguien no se puede elegir, al buscarlo sale en gris con el **porqué** (está inactiva, ya es clasificador ese día, o ya la elegiste en el otro paso); si no está en Personas, lo dice.
- **Presentar:** la vista de Líneas quedó como estaba (se deshizo el cambio de la 1.57.1). Se mantiene solo que las tarjetas de formador no se corten en el televisor.

### Versión 1.57.0 — 16/12/2026 · Clave para eliminar varias cosas a la vez, Personas solo de manufactura y empaque, Devoluciones en el celular (≈ 1 día)

- **Eliminar VARIAS cosas a la vez pide la clave** (orden del usuario: solo lo masivo): eliminar todas las inactivas vencidas, las personas de otras áreas, todo lo cargado de un día en Empaque, una temporada, las tablas completas, vaciar o depurar. Quitar UNA cosa (una pareja, una asignación de línea, un registro, una formadora, un corte) **no** pide clave; igual queda en la papelera y se puede recuperar. La base principal da permiso por 2 minutos tras una clave correcta y **rechaza cualquier borrado de varias filas sin ese permiso**, aunque alguien se salte la pantalla; en Bonificaciones el servidor cuenta las filas y pide la clave si son más de una. Todo queda en Auditoría → «Registro de eliminaciones» con el nombre de quien lo hizo.
- **Personas, solo manufactura y empaque:** al subir la nómina ya no se agregan personas de otras áreas (cultivo, administración…), ni activas, ni retiradas, ni inactivas. Formación se sigue aceptando porque son las nuevas de manufactura. El cuadre muestra las de otras áreas que ya están en la app con el botón **«Eliminar de la base»** (Administrador + clave): se eliminan las que no tienen ningún registro; las que tienen historial se dejan inactivas para no perder históricos.
- **Devoluciones en Android:** el Top 3 por causa ya no se sale de la pantalla (los nombres completos se ven en dos líneas), los mínimos bajan de línea y la tabla del Resumen muestra sus 4 columnas (Día, Semana, Mes, Histórico) sin deslizar.
- **Requiere** correr en la base **PRINCIPAL** `supabase/clave_todo_borrado.sql`. Mientras no se corra, los botones de eliminar no eliminan nada (avisan que falta el SQL).

### Versión 1.56.5 — 14/12/2026 · El Histórico se lee completo (≈ 0,3 días)

- **Arreglado:** Supabase entrega como máximo 1.000 filas por consulta y la app leía el Histórico de una sola vez. Con más de 1.000 registros (hoy 1.699), reportes, ranking, TIC, curva, formación y bonificaciones se quedaban solo con los 1.000 más recientes y Configuración mostraba «1.000 registros». Ahora el Histórico, sus bloques de hora, las asignaciones del ranking de formadoras y la clasificación por hora se leen por páginas, completos.
- Configuración cuenta los registros directamente en la base.
- No requiere cambios en ninguna base de datos.

### Versión 1.56.4 — 14/12/2026 · La copia también guarda el registro de eliminaciones (≈ 0,1 días)

- La copia de seguridad completa (cada 5 días y «Generar copia ahora») ahora también lleva el **Registro de eliminaciones** (quién eliminó qué y cuándo). Con eso la copia tiene 63 tablas: 43 de la base principal y 20 de la base de Bonificaciones.
- No requiere cambios en ninguna base de datos.

### Versión 1.56.3 — 14/12/2026 · Eliminar con clave y registro de quién lo hizo (≈ 1 día)

- **Los botones de eliminar vuelven, con clave:** «Eliminar tabla Histórico» y «Eliminar tabla Snapshot Actual» (Configuración), «Vaciar la base de datos», «Depuración semestral», «Reemplazar» al importar una copia y eliminar una copia guardada (Auditoría), y eliminar una temporada (Bonificaciones). Todos piden la **clave para eliminar**, que revisa la base de datos (la app no la conoce). Solo el Administrador. 5 intentos equivocados seguidos bloquean al usuario 15 minutos.
- **Registro de quién lo hizo:** Auditoría → «Registro de eliminaciones» muestra quién eliminó qué, cuándo y cuántas filas, en las dos bases (también las claves equivocadas). Lo que se borra fila por fila también aparece, con el nombre de quien lo borró.
- **Todo se puede recuperar:** lo eliminado queda en la papelera; en el registro, el botón **«Recuperar»** lo devuelve (sin pisar nada).
- Sin la clave, la base sigue rechazando borrados grandes y vaciar tablas.
- Para cambiar la clave: en el editor SQL de la base PRINCIPAL, `update clave_borrado set hash = extensions.crypt('NUEVA', extensions.gen_salt('bf')) where id = 1;`
- **Copias recuperadas:** las 3 copias (23/10, 01/11 y 01/12) unidas en un solo SQL: Histórico del 12/09 al 30/10 y del 19/11 al 28/11 (1.655 registros) y todo lo demás que traen.

### Versión 1.56.2 — 14/12/2026 · Nada se borra y copia completa cada 5 días (≈ 1 día)

- **Revisión en vivo (14/12/2026):** el Histórico de rendimiento tenía solo 44 registros (12/12). Los bloques de hora del mismo Histórico estaban completos desde septiembre, y en la versión publicada (1.55.1) lo único que vacía todo el Histórico es el botón «Eliminar tabla Histórico» de Configuración (junto a «Eliminar tabla Snapshot Actual»). Pasó dos veces: entre el 31/10 y el 19/11, y entre el 01/12 y el 12/12. No quedó registro de quién lo usó (ese botón no lo anotaba).
- **Copias:** se pueden recuperar del 12/09 al 30/10 (copia del 01/11) y del 19/11 al 28/11 (copia del 01/12). Del 31/10 al 18/11 y del 29/11 al 11/12 no hay copia: hay que volver a subir los Excel de Histórico de esos días.
- **Copia COMPLETA cada 5 días:** toda la información de la app — todas las tablas de la base principal y TODA la base de Bonificaciones (bonificaciones, empaque, formación, indirectos). El servidor la guarda en las dos bases (si una se pierde, la copia sigue en la otra). **Ninguna copia se borra**: se quitó el botón de eliminar copias y la base ya no lo permite.
- **Clasificación:** el histórico de cada día queda igual a la **última carga** de ese día. Ya no se borra nada: lo que la última carga no trae queda en cero (y lo anterior queda en la papelera). El detalle hora a hora tampoco se borra.
- **Nada se borra:** la base principal y la de Bonificaciones rechazan borrados masivos y vaciar tablas (histórico de boncheo y de clasificación: no se puede borrar ni una fila de la clasificación). Toda fila editada o borrada queda en la papelera. Ya no se borran bloques viejos, registros de eventos ni copias. Importar una copia también devuelve lo de Bonificaciones y nunca pisa nada.
- SQL: `supabase/proteccion_historico.sql` (BASE PRINCIPAL) y `supabase/proteccion_bonificaciones.sql` (BASE DE BONIFICACIONES).

### Versión 1.56.1 — 14/12/2026 · El histórico ya no se puede borrar (≈ 1 día)

- **Qué pasó:** la copia automática del 01/12/2026 muestra que el Histórico de rendimiento solo tenía del 19 al 28 de noviembre, mientras que los bloques de hora del mismo Histórico iban del 10 de septiembre al 28 de noviembre. Eso es exactamente lo que hacía el botón **«Eliminar tabla Histórico»** de Configuración (vaciaba los totales diarios, no los bloques). Además la app borraba sola los bloques de más de 90 días.
- **Ya no existe ninguna forma de borrar el histórico desde la app:** se quitó el botón «Eliminar tabla Histórico»; importar una copia **siempre combina** (solo agrega lo que falta, «Reemplazar» quedó desactivado); «Vaciar la base de datos» y la «Depuración semestral» quedaron desactivadas; ya no se borran bloques antiguos.
- **La base de datos también lo impide** (SQL `supabase/proteccion_historico.sql`, BASE PRINCIPAL): rechaza borrar muchas filas de una vez y rechaza vaciar las tablas históricas (histórico, bloques, clasificación, devoluciones, metas, asignaciones, tablero, formadora-línea, descansos). Cada fila que se edita o se borra una por una queda copiada en la **papelera** (`papelera_historial`) con quién y cuándo.
- **Copias automáticas todos los días** (antes cada 15): se guardan las últimas 60 y la primera de cada mes para siempre. El aviso de «copia pendiente» salta si pasan 3 días sin copia.
- Para recuperar: Auditoría → Copia de seguridad → Importar copia (siempre combina, no borra nada), o los SQL `RESTAURAR_*.sql` generados desde la copia.

### Versión 1.56.0 — 12/12/2026 · Ficha del día y guías en video (≈ 2 días)

- **Bonificaciones → Ficha del día:** en **Diario** (y en el detalle de **Liquidación**) se toca a una persona y se abre su ficha de ese día: cuánto ganó y, paso a paso, de dónde sale cada valor — ¿vino? y presentismo, calidad contra el mínimo, rol → paquete (y de dónde viene el rol: base, pareja o cambiado ese día), rendimiento con sus escalones (el alcanzado resaltado) y la línea o pareja que lo explica, meta global con la cuenta exacta, restricción y horas extras. Cada parte tiene botones para ir a donde se cambia ese dato. Con ◀ ▶ (o las flechas del teclado) se ven los demás días de la misma persona.
- **Guías en video dentro de la app:** Bonificaciones y Formación tienen un video real, paso a paso y con leyendas, que **se abre solo** la primera vez de cada temporada (y al activar una temporada en Configuración). Después queda el botón **«Video guía»** arriba del módulo, con la lista de partes para saltar directo.
- No requiere cambios en ninguna base de datos.

### Versión 1.55.3 — 12/12/2026 · Tarjetas de carga legibles (≈ 0,5 días)

- **Bonificaciones → Asistencia:** las tres tarjetas para subir Excel (marcación, ausencias y horas extras) quedaban tan angostas que el texto salía letra por letra. Ahora el título y la ayuda van arriba y los botones debajo; y al revisar un archivo, su tarjeta usa todo el ancho para ver bien los códigos y a quién se le carga.
- No requiere cambios en la base de datos.

### Versión 1.55.2 — 12/12/2026 · Horas extras por ID y «si no aparece nada, vino» (≈ 1 día)

- **Horas extras con el reporte de incidencias de nómina** (ght_cargue_incidencias): cada fila se une con la persona por su **ID_HR** (antes no se reconocía esa columna y salían sin nombre), y las fechas con «AM/PM» se leen bien (12/11/2026 = 11 de diciembre). Se eligen los **códigos que son horas extra** (por defecto 030 y 032) viendo filas, horas y horario de cada código. Antes de guardar se ve a quién se le carga; los ID que no están en la temporada salen con su nombre de Personas.
- **Asistencia:** se ven todas las personas y, si de una persona **no aparece nada** ese día, **se asume que vino** y cobra el presentismo (se puede cambiar a «Exigir marcación» con un botón arriba). Solo deja de cobrar quien tiene una novedad anotada.
- No requiere cambios en la base de datos.

### Versión 1.55.1 — 09/12/2026 · Televisor, curva amarrada a la meta y quitar de formación (≈ 1 día)

- **Curva de aprendizaje (Configuración):** el % y los tallos van **amarrados a la meta** de cada proceso. Si cambias los tallos, el % se recalcula; si cambias el %, los tallos; si cambias la meta, se recalcula el % de todos los días. *Volver a la tabla original* deja las tablas oficiales (Boncheo con meta 450, Clasificación con 550).
- **Formación → Personas en formación:** cada fila tiene **Quitar** y se pueden **marcar varias** para quitarlas de formación a la vez (no se borra la persona ni su producción).
- **Televisor:**
  - El navegador del televisor no entiende una función de colores que usa la app (`color-mix`); con la festividad activa casi todo quedaba **en blanco**. Ahora, solo en esos navegadores, la app calcula esos colores y los aplica.
  - Si el televisor pide «moverse menos» (opción de accesibilidad que traen algunos), Presentar igual se anima: la lista de personas sube, las luces brillan y los adornos caen.
  - El televisor siempre muestra la versión de **computador** (menú a la izquierda), nunca la de celular, aunque su navegador diga que la pantalla es angosta o que no tiene mouse.
- No requiere cambios en la base de datos.

### Versión 1.55.0 — 07/12/2026 · Bonificaciones: Diario de todo, asistencia por día y festividades que se mueven (≈ 2 días)

- **Bonificaciones → Diario (todo):** una pestaña nueva con el resumen de todo, como la hoja DIARIO del Excel: código, nombre, área, rol, descripción y paquete, nuevo o antiguo, línea (o *Sin línea*), asistencia, presentismo, calidad, rendimiento, lo que gana por cada concepto, la bonificación total y las horas extras. Un día o toda la temporada, con filtros, totales, resumen por rol y descarga en Excel.
- **Asistencia, cada día:** en cada persona se elige su **rol del día** y si **vino (Sí / No)**; la lista **«No vinieron o no cobran»** dice quiénes faltaron, con su rol y por qué; y en el mismo lugar se suben los Excel de **marcación, ausencias y horas extras**.
- **Presentar en el televisor:** los televisores entraban en *modo ligero* y eso frenaba todo: la lista de personas ya no subía y las luces y adornos de Navidad no se movían ni brillaban. Mientras se presenta, el modo ligero ya no se aplica.
- **Festividades en temporada:** con una temporada de bonificaciones activa la app quitaba también las partículas de la festividad. Ahora siguen cayendo (menos cantidad, sin la aurora ni el brillo del cursor, para que siga rápida).
- No requiere cambios en la base de datos.

### Versión 1.54.3 — 05/12/2026 · Curva de aprendizaje tal cual las tablas oficiales (≈ 0,5 días)

- **Configuración → Curva de aprendizaje:** las dos tablas quedan **tal cual las tablas oficiales** de Boncheo y Clasificación, con las columnas en el mismo orden (Día, % mín. calidad, % mín. rendimiento, Rendimiento mín. esperado). El **% mínimo de rendimiento** ya no se calcula con la meta (por eso Boncheo salía 8 %, 16 %…): se guarda como está en la tabla (Boncheo 10 %, 19 %, 29 %, 39 %, 49 %, 58 %, 68 %, 78 %; Clasificación 10 %, 20 %, 31 %, 41 %, 51 %, 61 %, 72 %, 82 %) y se puede editar.
- Lo que ya estaba guardado toma esos % solo (no hay que volver a escribir nada).
- No requiere cambios en la base de datos.

### Versión 1.54.2 — 05/12/2026 · Cómo se usa al día y según tu rol (≈ 1 día)

- **Cómo se usa** quedó al día con todo lo nuevo: **Personas** (libro de nómina, cuadre automático, búsqueda en activas e inactivas, otro Excel solo toma el código de boncheo, Recuperar fichas ocultas), **Empaque** (registrar en 3 pasos, Subir Excel PackingReport, ranking y gráficas que se acercan), **Indirectos · Aseguramiento** (paso del recorrido, lección con reto y guía propios), **Configuración** (Curva de aprendizaje por día para bonchador y clasificador, temporada y límite de espacio), **Usuarios** (equipos de cada cuenta, solo el país) y **Auditoría** (espacio y «¿Cuándo se llena?» de las dos bases).
- **Cada rol ve solo lo suyo:** el recorrido, las lecciones y ahora también el **manual en texto** muestran solo los módulos que tu rol puede usar (por ejemplo, el Formador de empaque ve Empaque y lo general). Con **Ver el manual completo** se lee todo.
- Roles y permisos ahora incluye a la **Supervisora de empaque** y al **Formador de empaque**.
- No requiere cambios en la base de datos.

### Versión 1.54.1 — 05/12/2026 · ¿Cuándo se llena la base de Bonificaciones? (≈ 0,5 días)

- **Auditoría** ahora trae, debajo de *Almacenamiento de Bonificaciones*, la misma tarjeta **«¿Cuándo se llena?»** de la base principal, pero para la base de **Bonificaciones**: cuándo se llenaría al ritmo real de datos nuevos de los últimos 60 días, MB usados y libres, MB que entran cada mes, qué tablas la llenan (con cuánto crece cada una) y consejos.
- *Almacenamiento de Bonificaciones* ahora muestra **todas** las tablas de esa base (temporadas, formación, empaque e indirectos), con su nombre en español.
- **Requiere volver a correr `supabase/bonificaciones_almacenamiento.sql` en la base de BONIFICACIONES** (la versión nueva mide las filas nuevas de cada tabla). Mientras no se corra, la tarjeta lo avisa.

### Versión 1.54.0 — 05/12/2026 · Indirectos: aseguramiento con el Excel y para decidir (≈ 3 días)

- **Indirectos ya funciona:** se sube el Excel «Aseguramiento_Indirectos_TM» y las auditorías se guardan en la base de **Bonificaciones** (tablas nuevas `ind_auditoria` e `ind_lista`).
- Pestañas **Panorama** (con *Qué hacer ahora*), **Incumplimientos** (los que suman el 80 % y el mapa ítem por semana), **Personas** (calificación, tendencia y detalle de cada una), **Supervisoras** (cuánto auditan y con qué criterio), **Auditorías** (motivo de cada baja) y **Subir Excel**.
- Cada regla (reincidencia, Crítico, empeora, calibrar, días sin auditar) está escrita en la pantalla.
- **Requiere un SQL en la base de BONIFICACIONES:** `supabase/indirectos_bonificaciones.sql`.

### Versión 1.53.5 — 05/12/2026 · Menos información repetida y lugares de acceso honestos (≈ 1 día)

- **Se quitó el módulo Resúmenes** (menú, pantalla, lección y avisos de «Resumen semanal/mensual listo»). Quien entre a la dirección vieja llega al Inicio.
- **Reportes:** se quitó el índice de arriba (Resumen del turno, Ranking, Boncheo por línea…), que repetía lo que ya está en la misma página.
- **Inicio:** se quitó el recuadro «Hoy frente a los días anteriores», que repetía lo que ya muestra la gráfica de tendencia de tallos.
- **Usuarios y Seguridad · equipos:** salían ciudades que no tenían nada que ver (Barranquilla, Suesca…), porque la ubicación que da internet es la de la empresa de internet y no la del equipo. Ahora solo se muestra el **país**, y la ciudad ya no se guarda. Para reconocer un equipo se usan el tipo de equipo, el navegador y la IP.
- No requiere cambios en la base de datos.

### Versión 1.53.4 — 05/12/2026 · La app cuadra el libro de nómina con Personas, sola (≈ 1 día)

- **Cuadre automático al subir el libro «ACTIVOS TM»:** después de aplicar, la app compara persona por persona el libro con lo que hay en Personas y muestra el recuadro *Cuadre del libro con la app*: cuántas ACTIVAS del libro se ven activas, cuántas faltan, cuáles están inactivas en la app y cuáles siguen activas en la app aunque el libro diga RETIRADO. Tocar un nombre lo busca en la tabla. Ya no hace falta ninguna consulta a la base.
- **Todo lo del libro se ve:** se lee la hoja BASE NOMINA completa, incluidas las filas ocultas por el filtro del Excel. Por defecto se agregan las ACTIVAS de todas las áreas (no solo manufactura, empaque y formación) y el **histórico** (RETIRADO/TRASLADO) entra como **inactivo**, marcado para no borrarse. Cada casilla se puede desmarcar en la revisión.
- **Quien está ACTIVO en el libro y estaba inactivo en la app se activa** (casilla «Activarlas», marcada por defecto). El libro de nómina manda.
- **Otro Excel (Activos Boncheo u otro listado) solo toma el código de boncheo (la mesa)** de quien ya existe: no le cambia nombre, rol ni estado, y si la fila no trae código no se toca nada. Quien no existe se crea.
- **Corregido:** al unir una ficha «sin código» con la que tiene su Emp.Cod, si la ficha sin código estaba inactiva, la persona quedaba inactiva. Ya no: conserva el estado que tenía.
- En Personas la tabla muestra 300 filas y un botón «Mostrar más» (con el histórico pueden ser miles).
- No requiere cambios en la base de datos.

### Versión 1.53.3 — 05/12/2026 · Nadie ACTIVO en nómina se queda sin aparecer (≈ 1 día)

- **Al buscar se busca en todas las personas (activas e inactivas)**, aunque esté elegido «Activas». Antes, si la persona estaba inactiva en la app (por ejemplo Lorena Bustos), con el filtro en «Activas» no salía nunca. La columna Estado dice si está activa o inactiva.
- **Fichas antiguas ocultas:** si lo que buscas coincide con una ficha vieja que no se mostraba (guardada con la mesa como id), aparece un recuadro con su nombre y un botón **Recuperar** que la deja visible con su Emp.Cod.
- **Al subir el libro de Activos, la revisión ahora muestra dos listas nuevas:** quienes están ACTIVO en nómina pero **inactivas en la app** (casilla «Activarlas ahora»: solo se activan si la marcas) y quienes tienen **su ID en la app con otro nombre** (casilla «Ponerles el nombre de la nómina»), que era la razón por la que no salían al buscar su nombre.
- **Antes se saltaba sin avisar** a quien ya tenía una fila con su ID (aunque estuviera oculta). Ahora esa ficha se repara y se ve, y si algo no se pudo guardar se dice quién y por qué.
- **Comprobación al terminar:** después de aplicar, la app revisa que cada persona ACTIVA de la nómina (manufactura, empaque y formación) esté en Personas, y si falta alguna dice su nombre e ID.
- No requiere cambios en la base de datos.

### Versión 1.53.2 — 05/12/2026 · Buscar personas con el nombre en cualquier orden (≈ 1 día)

- **El buscador encuentra el nombre en cualquier orden y sin tildes:** «lorena bustos» o «lorena bus» encuentra a «BUSTOS SALINAS LORENA ROCIO». Antes había que escribirlo en el mismo orden del catálogo (apellidos primero). Vale en Personas, Rendimientos, Formación, Empaque, Devoluciones y Evolución del turno. En Personas también busca por ID.
- **La carga de Activos agrega también a quien está ACTIVO en el área FORMACIÓN** de la nómina (además de manufactura y empaque), para poder ponerlas en el módulo Formación.
- No requiere cambios en la base de datos.

### Versión 1.53.1 — 04/12/2026 · Aviso claro cuando falta la tabla o falta publicar en Vercel (≈ 1 día)

- En *Registrar rendimiento* y *Subir Excel*, el aviso rojo ahora dice la causa real: **falta correr el SQL** en la base de Bonificaciones, o **Vercel todavía tiene la versión anterior** (hay que subir esta versión y esperar a que publique), o el error exacto si es otra cosa. Antes cualquier error decía que faltaba el SQL.
- Los SQL de Empaque ahora terminan con `NOTIFY pgrst, 'reload schema';` para que la tabla nueva se vea al instante.

### Versión 1.53.0 — 04/12/2026 · Empaque: registrar rendimiento en 3 pasos, para decidir y gráficas que se acercan (≈ 3 días)

- **Registrar rendimiento (nueva pestaña):** 1) qué hizo: **Empaque** (fules), **Encapuche** o **UPC**; 2) quién (búsqueda por nombre, código, ID o mesa, o toque rápido al equipo); 3) cuánto y en cuánto tiempo: **minutos** (con atajos 30 min a 8 h) o **de una hora a otra** (descuenta el almuerzo). El rendimiento por hora y el % de la meta salen al instante antes de guardar. Se pueden anotar varios en el día; se suman.
- **Empaque por Excel o a mano:** el Excel PackingReport sigue igual; también se pueden escribir los fules a mano con su tiempo. Si hay las dos cosas el mismo día, se suman.
- **Hoy, para decidir:** bloque *Para decidir hoy* (quién va bajo el 80 % de la meta en cada tipo, quién la cumple, tiempos muertos altos, calidad baja y quién del equipo no tiene registro) y **ranking del día** por tipo con la línea de la meta y el promedio del equipo.
- **Gráficas en el celular:** con dos dedos se acercan (hasta 4 veces), con un dedo se mueven ya acercadas y con doble toque vuelven. Sirve en todas las gráficas de la app.
- El registro por hora sigue en la pestaña *Por hora*.
- **SQL:** `supabase/empaque_registro_bonificaciones.sql` en la base de **BONIFICACIONES**.

### Versión 1.52.0 — 04/12/2026 · Formación más visual y pensada para decidir (≈ 3 días)

- **Filtro de persona por nombre, código, ID o mesa** («m5», «mesa 5»), en el seguimiento y al poner en formación.
- **Panorama de hoy:** anillo con el % del grupo en camino, frase del día, hallazgos automáticos y reparto por estado.
- **Matriz de decisión:** cada persona ubicada por cuánto produce frente a lo esperado y qué tan rápido sube; cuatro cuadrantes con qué hacer y los nombres de cada uno.
- **Tarjetas por persona:** día en que va, su curva contra lo esperado, último día, proyección contra el estándar, código y mesa. El mapa de días sigue como segunda vista.
- El % de lo esperado de las cifras es la mediana del último día (igual que en el panorama). No requiere SQL nuevo.

### Versión 1.51.1 — 04/12/2026 · Formación se guarda en la base de Bonificaciones (≈ 1 día)

- **Formación se guarda en la base de BONIFICACIONES** (tabla `bon_formacion`), igual que el resto de la temporada, y pasa por el servidor `/api/bonificaciones`. La base principal no se toca.
- Todos pueden leerla (así el Ranking y las alertas saben a quién no contar); asignar, cambiar o cerrar formaciones: Administrador, Ingeniero, Digitador o quien tenga permiso de edición propio.
- **La liquidación de Bonificaciones no cambia:** quien está en formación cobra normal.
- **SQL:** `supabase/formacion_bonificaciones.sql` en la base de **BONIFICACIONES**. El SQL de la 1.51.0 para la base principal ya no hace falta.

### Versión 1.51.0 — 04/12/2026 · Nuevo módulo Formación (con la temporada) y la Curva de aprendizaje pasa ahí (≈ 5 días)

- **Formación:** aparece con la temporada junto a Bonificaciones. Se pone a personas específicas en formación (formadora, línea, proceso, inicio y días; 10 por defecto) y desde ese día se ve cómo les va **cada día** contra lo esperado de la Curva de aprendizaje.
- **Para decidir:** cifras del grupo, lista *Qué hacer hoy* (aprobar, extender, no continúa, reforzar, asistencia, calidad), mapa día a día con colores, proyección al último día, curva del grupo alineada por día de formación y comparación por formadora y por línea. Filtros por formadora, línea, persona, proceso y estado.
- **Estado en Personas:** Activa, Inactiva o **En formación · día X/10**, con su filtro.
- **Mientras alguien está en formación no cuenta en el Ranking ni en las alertas de bajo rendimiento.**
- **La Curva de aprendizaje sale del TIC y pasa a Formación** (los enlaces viejos llevan allá).
- **SQL:** correr `supabase/formacion_bonificaciones.sql` en la base de **BONIFICACIONES** (no en la principal). La liquidación de Bonificaciones no cambia.

### Versión 1.50.1 — 04/12/2026 · En el celular, la información igual que en el computador (≈ 1 día)

- **Tablas como en el computador:** en el celular ya no se convierten en tarjetas. El Tablero integrado de formadoras, Personas, Usuarios, Empaque, Bonificaciones y las demás tablas se ven con las mismas columnas, el mismo orden y los mismos colores que en el computador; si no caben en la pantalla, se deslizan de lado con el dedo.
- Celdas un poco más compactas en el celular para que quepan más columnas a la vista.
- El menú a la izquierda y lo demás de la versión 1.50.0 se mantiene. No requiere cambios en la base de datos.

### Versión 1.50.0 — 04/12/2026 · Empaque con Excel y celular ordenado, con el menú a la izquierda (≈ 3 días)

- **Empaque → Subir Excel:** sube el reporte «PackingReport» del sistema de empaque (el .xls tal como sale, o .xlsx). Trae por persona los **fules (FEB)**, los **minutos trabajados** y el **rendimiento** (fules por hora). Antes de guardar ves todo: a quién se reconoció en Personas (sin importar el orden del nombre), a quién no (lo eliges ahí mismo o queda en «sin reconocer» para asignarlo después) y cómo va cada uno contra la meta. Subir otra vez el mismo día reemplaza lo de ese día; se puede borrar lo cargado de un día. Lo del Excel aparece en *Hoy*, en el Excel del día, en la presentación y en el QR. A quien no tenía rol de empaque se le pone «Empacador».
- **SQL:** correr `supabase/empaque_reporte_excel_bonificaciones.sql` en la base de **BONIFICACIONES** (no en la principal).
- **Celular: menú a la izquierda, como antes.** Se quitó la barra flotante de abajo (en algunos celulares se trababa). El botón ☰ abre la barra lateral verde; se cierra con la ✕, tocando afuera o al elegir un módulo.
- **Celular más ordenado:** cifras de arriba en letra legible (2 por fila), pestañas en una fila deslizable, explicaciones largas recogidas con «Leer más» y sin la pestaña flotante del lado derecho que tapaba el contenido. El computador no cambia.

### Versión 1.49.8 — 04/12/2026 · Las letras tipo máquina de escribir, legibles (≈ 1 día)

- **Etiquetas legibles:** los encabezados de las tablas (Semana, Fecha, Formadora, Meta…), «Desde/Hasta», «trabaja este día», «Formadora», «Línea» y «Semana/Mes» pasan a la letra normal de la app, más grande y gruesa, en lugar de la letra tipo máquina de escribir.
- **El Tablero integrado y las demás pantallas se ven como antes**; solo cambian esas letras.
- **El mensaje de confirmación vuelve a su tamaño normal**, con la rosa como antes.
- No requiere cambios en la base de datos.

### Versión 1.49.7 — 04/12/2026 · En computador la rosa sale siempre y el mensaje se lee mejor (≈ 1 día)

- **La rosa sale siempre en computador**, aunque Windows tenga desactivadas las animaciones, el navegador tenga guardado el modo ligero o los efectos apagados: antes cualquiera de esas cosas la escondía sin aviso.
- **Mensaje más grande y legible:** letra de 18 px y tarjeta más ancha.
- En celulares de pocos recursos sigue saliendo solo el mensaje, para que no se trabe.
- No requiere cambios en la base de datos.

### Versión 1.49.6 — 04/12/2026 · La rosa al guardar, tal cual como antes (≈ 1 día)

- **La rosa ya no se borra.** Al guardar llegan dos avisos casi juntos (el aviso y el mensaje verde de la pantalla); el segundo ya no quita la rosa: solo deja su texto en la que está floreciendo.
- **Mensaje como antes:** una sola tarjeta verde con el texto completo, sin partirlo ni repetirlo.
- **En computador la rosa sale siempre**, también si Windows tiene «reducir animaciones». Solo no sale si tú apagas los efectos en tu perfil.
- No requiere cambios en la base de datos.

### Versión 1.49.5 — 03/12/2026 · La rosa vuelve en PC y aparece el rol Formador de empaque (≈ 1 día)

- **Rosa en computador.** Un PC ya no pasa a modo ligero por tener pocos núcleos ni por la medición de fluidez; la rosa y los pétalos florecen como antes. El modo ligero sigue para celulares de pocos recursos y televisores.
- **Rol «Formador de empaque»** disponible al crear cuentas y al cambiar el rol en Usuarios.
- No requiere cambios en la base de datos (el SQL de roles de empaque ya se corrió en la base PRINCIPAL).

### Versión 1.49.4 — 03/12/2026 · El aviso verde con la rosa sale siempre (≈ 1 día)

- **Mismo aviso en todas partes.** Al guardar o subir algo siempre aparece la tarjeta verde (o roja si falla) que dice qué pasó, en cualquier pantalla y tamaño.
- La rosa y los pétalos florecen cuando los efectos están encendidos y el equipo los aguanta; si no, sale solo la tarjeta.
- No requiere cambios en la base de datos.

### Versión 1.49.3 — 03/12/2026 · En computador nunca sale el diseño de celular (≈ 1 día)

- **Computador siempre como computador.** Aunque la ventana esté angosta o con zoom, en PC se mantiene el menú lateral y la barra superior de escritorio.
- **Celular como celular.** La barra inferior flotante solo aparece en pantallas táctiles o ventanas muy angostas (hasta 640 px).
- No requiere cambios en la base de datos.

### Versión 1.49.2 — 03/12/2026 · Empaque más práctico para el día a día (≈ 1 día)

- **Registro por hora → «Toda la hora»:** una sola pantalla con todo el equipo (las personas con rol de empaque); se escribe la cantidad de cada quien y se guarda de una vez. «Una persona» sigue disponible.
- **Hoy:** quién lidera cada medida, producción hora por hora, y la lista de quienes del equipo todavía no tienen registro.
- **Días:** botones para ir al día anterior o siguiente, y **descargar el día en Excel** (resumen, registros por hora, tiempos muertos y metas). Hoy se actualiza solo cada minuto.
- **Tiempos muertos:** botones de minutos frecuentes (5, 10, 15, 20, 30, 45, 60).

### Versión 1.49.1 — 03/12/2026 · Letras más legibles, más ligera en celulares, Empaque más visual (≈ 1 día)

- **Letras:** las etiquetas pequeñas (mayúsculas con mucho espacio, 11 px) pasan a 13 px o más, con menos espacio entre letras, más peso y gris más oscuro. En celular, un poco más grande todavía. No cambia ningún color de marca.
- **Modo ligero más fuerte** (celulares de pocos recursos, televisores): sin transiciones, sin criatura animada, gráficos que aparecen de una vez, texturas de fondo fuera y pantalla que solo pinta lo visible. Se detecta solo: más celulares Android pasan a modo ligero, y también un celular que no llega a ~38 cuadros por segundo.
- **Sesión:** la app nunca cierra la sesión por sí sola; solo sale quien pulsa «Cerrar sesión», o si el Administrador desactiva o elimina el usuario o bloquea el equipo. Se pide al celular que no borre la sesión guardada.
- **Empaque:** tarjetas grandes por persona con barra contra la meta (verde: llegó; dorado: 80 %–100 %; vino: menos de 80 %), cifras grandes del equipo y mejor en celular. Íconos de Empaque corregidos.

### Versión 1.49.0 — 03/12/2026 · Módulo Empaque (≈ 3 días)

- **Empaque** (menú, junto a TIC): Hoy, Registro por hora, Tiempos muertos, Calidad y Metas. Lo ven Administrador, Ingeniero, Supervisora de empaque y Formador de empaque. Todo se guarda en la base de Bonificaciones (tablas `emp_*`).
- **Dos usuarios nuevos** (Usuarios): *Formador de empaque* (al entrar va directo a Empaque) y *Supervisora de empaque* (ve todo como un supervisor y además Empaque).
- **Rol de cada persona** (uno solo): se elige en **Personas** (columna «Rol de empaque») y se puede cambiar cada día en la pestaña Hoy.
- **Registro por hora**: persona, hora, qué se hizo (empaque, encapuche o UPC/LBON), orden y cantidad. Se acumula en el día y cada registro se corrige o se borra.
- **Tiempos muertos**: minutos, a cualquier hora o al final del día. Las horas trabajadas descuentan el almuerzo de Configuración (igual que boncheo) y los tiempos muertos.
- **Metas por hora** editables: empaque 12 fules, encapuche 140, UPC 1.000.
- **Calidad**: se sube el Excel «BD_APP» (hoja BD). Como no trae código, cada nombre se busca en Personas (sin importar el orden de apellidos y nombres) y se le asigna su código; las evaluaciones repetidas del mismo día y labor se promedian; los nombres sin reconocer se asignan a mano.
- **Presentación**: nueva vista «Empaque» con el rendimiento de hoy. **QR general**: al generarlo, cada persona ve también su empaque y su calidad.
- Requiere correr 2 SQL (uno en cada base): `empaque_roles_base_principal.sql` y `empaque_base_bonificaciones.sql`.

### Versión 1.48.0 — 03/12/2026 · Modo ligero, confirmaciones con la rosa, Personas sin inactivar (≈ 2 días)

- **Modo ligero automático.** La app detecta televisores, celulares con poca memoria o procesador, ahorro de datos, conexión lenta y equipos que se traban (mide los cuadros por segundo). En esos equipos la pantalla de carga es sencilla (fondo verde y logo, sin capas ni sombras grandes: era lo que dejaba un cuadro negro en algunos televisores), se apagan los desenfoques, pétalos, auroras, animaciones continuas y la entrada en 3D. Los datos, colores y funciones son los mismos. Se recuerda en cada equipo; con `?gama=baja`, `?gama=alta` o `?gama=auto` al final de la dirección se fuerza o se reinicia.
- **Confirmaciones animadas con la rosa.** Cada confirmación (subir boncheo, guardar, asignar, etc.) sale como aviso flotante compacto con una rosa que florece. El texto largo se parte en título y detalle y nunca se corta; en el celular ocupa el ancho de la pantalla.
- **Se quitó «Cargas del turno por hora»** del Dashboard. La tarjeta «Tallos totales vs. meta» ya no parte la cifra.
- **Letras pequeñas más grandes:** ningún texto queda por debajo de 11 px.
- **Personas, subir listado de Boncheo:** quien no aparece en el listado ya NO se inactiva, y nadie se reactiva solo: una persona inactiva solo se activa a mano. Si alguien estaba «sin código» y el listado la trae con su Emp.Cod, se le asocia el código y queda una sola ficha (requiere el SQL «Unir personas», `migracion_unir_personas.sql`, en la base principal).

### Versión 1.47.6 — 02/12/2026 · Celular: barra de navegación flotante (≈ 1 día)

La barra de abajo del celular deja de ser una franja oscura pegada al borde y pasa a ser una píldora flotante de vidrio verde, separada de los lados y apoyada justo encima de la barra de inicio del iPhone. Dashboard, Rendimientos, Reportes, TIC y «Más» se leen completos, la pestaña activa lleva un marcador dorado y el contenido ya no queda tapado. No necesita SQL.

### Versión 1.47.5 — 02/12/2026 · Auditoría: almacenamiento de la base de Bonificaciones (≈ 1 día)

En Auditoría, debajo del almacenamiento de la base principal, aparece **Almacenamiento de Bonificaciones**: cuánto espacio usa la otra base (barra y porcentaje contra el límite) y cuánto ocupa cada tabla (temporadas, parámetros, personas, día por persona, día por línea, día y cortes). Solo lo ven el Administrador y el Ingeniero. Necesita correr una vez el SQL «bonificaciones_almacenamiento.sql» en la base de **Bonificaciones**; mientras no se corra, el panel lo avisa.

### Versión 1.47.4 — 02/12/2026 · Bonificaciones: el error de sesión dice la causa real (≈ 1 día)

Cuando Configuración → Bonificaciones → «Revisar conexión» (o cualquier pantalla de Bonificaciones) fallaba con «Sesión inválida o usuario inactivo», no se sabía por qué. Ahora el servidor dice la causa: faltan variables de la base principal en Vercel, no pudo validar la sesión, no pudo leer el perfil o el usuario está inactivo. No necesita SQL.

### Versión 1.47.3 — 02/12/2026 · Pantalla de carga al iniciar sesión (≈ 1 día)

Al iniciar sesión vuelve a salir la pantalla de carga (el logo que se arma) durante unos segundos y luego el logo vuela a la barra lateral, igual que cuando se abre la app. Con «reducir movimiento» activado dura medio segundo. No necesita SQL.

### Versión 1.47.2 — 02/12/2026 · Parejas clasificador–bonchador como tabla por línea (≈ 1 día)

En Líneas, las parejas del día se ven ahora como la tabla de bonchadores: **Clasificador, Bonchador, Formadora, Línea, Rendimiento y Devoluciones**, ordenadas por línea. El rendimiento (tallos/h del día) y las devoluciones (con el período que elijas en «Devoluciones») son los del bonchador, los mismos que toma su clasificador en el Tablero Integrado. Verde si cumple la meta por hora, rojo si no. No hace falta correr SQL.

### Versión 1.47.1 — 02/12/2026 · Asignar clasificador: buscar por código (≈ 1 día)

En Líneas → «Asigna un clasificador a un bonchador», los buscadores de **bonchador** y de **clasificador** encuentran por **nombre**, por **código** (el corto, la mesa) o por **Emp.Cod**. Cada resultado muestra su código y su Emp.Cod para no confundir a dos personas con el mismo nombre.

### Versión 1.47.0 — 02/12/2026 · Personas: catálogo completo y nómina que agrega personas (≈ 1 día)

**Arreglo importante:** el catálogo de Personas se pedía de una sola vez y la base entrega como máximo 1.000 filas; con más personas (contando inactivas), las últimas por orden alfabético no llegaban: no se encontraban al **asignar clasificador** en Líneas, ni en el TIC, ni en «Cambiar persona», y al subir archivos la app creía que «no estaban». Ahora se leen todas, de a 1.000. **Nómina «ACTIVOS TM»:** las personas **ACTIVAS** (manufactura y empaque) que no están en el catálogo **se agregan** al aplicar (antes solo se avisaba), con su ID de nómina como Emp.Cod; las de otras áreas, si se marca la casilla. Quien figura ACTIVO en nómina ya no pasa a inactivo solo por no venir en el listado de Boncheo (clasificadoras, indirectas). También se acepta el **«ACTIVOS TM» corto**, el que solo trae una hoja con ID y NOMBRE (p. ej. «Hoja4»): solo agrega personas, no retira a nadie. Las personas sin Emp.Cod del listado de Boncheo se siguen guardando.

### Versión 1.46.0 — 02/12/2026 · Bonificaciones: Inicio, Parejas, Asistencia, Calidad y Horas extras (≈ 3 días)

Bonificaciones trae ahora todo lo de las 32 hojas del Excel (también las ocultas). **Inicio**: por qué está activo el módulo, cómo se gana la bonificación con los valores de la temporada, qué falta, la rutina diaria y de dónde sale cada dato. **Parejas** (hoja PAREJAS DIA): las parejas bonchador–clasificador de cada día vienen solas de Líneas, con línea, rendimiento, asistencia, calidad y lo que gana cada uno; se cambian solo para Bonificaciones, con resumen por día y descarga en Excel. A quien es bonchador o clasificador, el **rol del día** lo da su pareja. **Asistencia** (AUSENCIAS, EXTRAS, DIAS TRABAJADOS, ACTIVO4): activos, quién vino, quién faltó por tipo y con su rol del día, quién llegó y quién se fue cada día, presentismo a mano y en Excel, y días trabajados y ausencias por persona; quien queda **inactivo en Personas** sale solo de la temporada desde su fecha. **Calidad** (CALIDAD): por día y por persona, quiénes quedan bajo el mínimo. **Horas extras** (EXTRAS y EXTRAS 13-16): por persona y en total, desde la marcación o el reporte de incidencias. Cada carga trae su **Plantilla**. En Resumen, **Quiénes más ganan**. Requiere un SQL corto en la base de Bonificaciones (columna `pareja`).

### Versión 1.45.1 — 02/12/2026 · Vistas previas como la foto (≈ 1 día)

En el celular, las vistas previas de las imágenes (Ranking del turno, reportes…) vuelven a mostrarse como la tabla original, igual a la foto que se descarga: ya no se convierten en tarjetas.

### Versión 1.45.0 — 02/12/2026 · Celular compacto e iPhone, y QR del TIC más seguros de usar (≈ 2 días)

**Celular:** la barra de abajo queda pegada al borde (respeta la barra de inicio del iPhone) con **Dashboard, Rendimientos, Reportes y TIC**, más **Más** para el resto de módulos (un punto dorado indica que estás en uno de ellos). Se esconde mientras el teclado está abierto, para que no quede flotando a media pantalla. La barra de arriba es opaca (ya no se ve el contenido por detrás) y no se repite el título gigante del módulo. Indicadores más pequeños, dos por fila. Las tablas se ven como **tarjetas compactas**: el nombre arriba y los datos en una rejilla de tres, con su etiqueta encima (una fila ocupa unas tres líneas en vez de ocho); también la fila de totales de Devoluciones. Las ventanas a pantalla completa (credencial QR, vistas previas) dejan la **X** fuera de la zona de la hora.

**QR del TIC:** la credencial abre aunque se recargue la página; nuevo botón **Probar** para abrirla desde el mismo equipo; si el QR se genera desde el computador (`localhost`) la app avisa que en un celular no abre, y con la variable `VITE_URL_PUBLICA` el QR apunta a la app publicada.

### Versión 1.44.2 — 02/12/2026 · Eliminar temporadas de bonificaciones (≈ 1 día)

En *Configuración → Temporada de bonificaciones* aparece la lista **Temporadas guardadas** con el botón **Eliminar** (solo Administrador). Borra la temporada y todo lo suyo (personas, días, parámetros y cortes de pago) y pide escribir el nombre exacto para confirmar; no se puede deshacer. Para terminar una temporada conservando el historial sigue estando **Cerrar temporada**. Se agrega la guía visual en PDF «Cómo usar Bonificaciones».

### Versión 1.44.1 — 02/12/2026 · Revisar la conexión de Bonificaciones (≈ 1 día)

Si la base aparte de Bonificaciones no responde, Configuración dice exactamente qué falta (variable vacía, URL mal pegada, llave publishable en vez de la secreta, la misma URL de la base principal, proyecto sin las tablas…) con el botón «Revisar la conexión». El servidor ahora limpia solo los espacios o saltos de línea que quedan al pegar las variables en Vercel.

### Versión 1.44.0 — 01/12/2026 · Bonificaciones de temporada dentro de la app (≈ 3 días)

Nuevo módulo **Bonificaciones** que reemplaza el Excel de bonificaciones de poscosecha. Sus datos se guardan en una **base de datos aparte** (segundo proyecto de Supabase), a la que solo entra el servidor. Se activa en Configuración con una temporada (nombre y fechas); mientras está activa aparece en el menú (solo Administrador e Ingeniero) y la app entra en modo rendimiento. Usa lo que la app ya tiene (rendimientos de boncheo, parejas clasificador-bonchador, línea de cada persona, tallos por línea de Clasificación, meta del día) y pide solo lo que falta: meta por línea, cajas de empaque, rendimiento general y los Excel de marcación, ausencias y calidad. Liquidación por persona, detalle diario, cortes de pago y todos los montos editables. El cálculo se comparó contra las 4.853 filas del Excel de Día de la Madre 2026 y coincide al centavo.

### Versión 1.43.10 — 01/12/2026 · Aviso de que la app se actualiza sola (≈ 1 día)

En «Cómo se usa → Novedades» hay un aviso fijo: cada vez que se sube una nueva versión a GitHub, la app la detecta, muestra «Actualizando…» y se recarga sola. El aviso que aparece al actualizar ahora dice que se subió una versión nueva a GitHub.

### Versión 1.43.9 — 01/12/2026 · Al recargar ya sale del color de la festividad y vuelven las entradas originales (≈ 1 día)

Al recargar durante una festividad, la pantalla de arranque sale desde el primer instante con los colores de esa fecha (antes pasaba unos segundos en verde). Las animaciones de entrada de cada módulo y de las tarjetas en 3D vuelven a ser las de siempre; para que sigan fluidas, mientras entra la pantalla se pausa el movimiento de fondo y no se animan más de 14 elementos a la vez. Se quitó la línea clara que se veía en el borde durante la carga.

### Versión 1.43.8 — 01/12/2026 · Cambiar de módulo sin trabas (≈ 1 día)

Cada módulo conserva su forma propia de entrar, pero ahora es más corta y ligera: sin desenfoque, sin recortes ni giros pesados sobre pantallas enteras, y solo las primeras tarjetas hacen el gesto 3D. Los esqueletos de carga ya no laten todos a la vez. Se nota más al pasar de un módulo a otro.

### Versión 1.43.7 — 01/12/2026 · Cambiar la persona desde la edición de la fila (≈ 1 día)

Al pulsar el lápiz de una fila del Histórico, el nombre pasa a ser un botón «Cambiar persona» que sigue mostrando el nombre completo. Lo eliges de la lista, decides si mueves solo ese día o todos sus registros, y listo. El icono de persona de la fila sigue funcionando igual.

### Versión 1.43.6 — 01/12/2026 · La carga late con más vida y se viste de la celebración (≈ 1 día)

La pantalla de carga conserva solo el logo, pero ahora late fuerte, lanza ondas, tiene un halo que respira, destellos que giran y un brillo que lo recorre. Durante una festividad toma los colores de esa fecha y, en lugar de destellos, orbitan sus emojis. Sin festividad sigue verde. Con «reducir movimiento» queda quieta.

### Versión 1.43.5 — 01/12/2026 · Festividades vuelven a pintar la app y la carga recupera el latido (≈ 1 día)

- **Festividades con color:** cuando una festividad está activa, la app vuelve a vestirse de sus colores (Navidad en rojo y verde, Halloween en naranja…), como antes. **Solo en ese caso** cambian los colores; sin festividad, la app lleva los colores de la empresa. Se conservan los emojis reales y el adorno sobre el logo.
- **Carga con latido:** después de armarse, el logo late (dos pulsos) y sale una onda suave, parecido a la versión anterior, durante unos 3 s. Sigue siendo solo el logo y solo usa opacidad y transformaciones, así que no se traba.
- Sin cambios en la base de datos.

### Versión 1.43.4 — 01/12/2026 · Carga solo con el logo, app más fluida y cambio de persona en el Histórico (≈ 1 día)

- **Carga:** ahora solo se ve el logo armándose sobre el verde (sin título, barra, agua, rayos ni chispas). Se corrigió que se veía **dos veces** al recargar: la pantalla se volvía a crear a mitad de camino. Dura menos (≈ 2,3 s).
- **App más fluida:** se detuvieron ciclos que corrían sin parar (la cara del turno repintaba en cada cuadro aunque estuviera quieta, el brillo del cursor y un observador que obligaba a medir la página con cada cambio) y se cambiaron unas 25 animaciones infinitas que repintaban sombras, filtros y fondos por versiones que solo usan opacidad. La barra superior ya no desenfoca el fondo al desplazar y la entrada 3D ya no usa desenfoque. En la prueba, el desplazamiento quedó a unos 60 cuadros por segundo y la pantalla quieta pasó de ≈ 38 a ≈ 56.
- **Rendimientos → Histórico → botón «Cambiar persona»:** para cuando alguien cogió otro código en el Excel y apareció como otra persona. Eliges la persona correcta y pasas solo ese día o **todos** sus registros (los bloques de hora van con ellos). Si la persona correcta ya tiene registro ese día, puedes sumarlos. No necesita SQL nuevo.
- **Festividades:** el logo vuelve a llevar el adorno de la festividad (🎄 en Navidad, 🎃 en Halloween…) sin cambiar ningún color de la empresa.
- **Seguridad → Accesos:** cuando la conexión es del mismo equipo (`::1`, `127.0.0.1`, red local) ahora dice «Este equipo (conexión local)» en vez de «Lugar no disponible»; en producción sí se ubica por internet.
- Sin cambios en la base de datos.

### Versión 1.43.3 — 01/12/2026 · Carga más fluida y logo armado con colores de la marca (≈ 1 día)

- **Más fluida:** la pantalla de carga ahora anima solo con transformaciones y opacidad (sin filtros, desenfoques ni sombras animadas) y la salida es un desvanecimiento suave en lugar de un recorte circular. Mientras está al frente, la app que ya cargó detrás no se pinta ni anima; al salir la carga, todo se reanuda. En la prueba, la carga pasó de unos 13 a unos 40 cuadros por segundo en un equipo sin tarjeta gráfica.
- **Logo armado:** se combinó la animación de la 1.43.1 con la insignia redonda: aparece el disco, el aro gira y se asienta, el árbol brota del suelo, los lóbulos se abren, la flor roja florece y suelta pétalos. Al final entra la imagen real, que es la que vuela a la barra.
- **Colores:** el fondo usa solo verdes de la paleta de la app (`#22883F → #166534 → #0F3D22`), el dorado de la paleta (`#C9932B`) y la insignia lleva verde `#3FAC49` y rojo `#D71920` de la guía de marca sobre disco blanco. Se quitaron los tonos que no eran de la paleta (`#1d7a3b`, `#E8C36A`, `#F3D58A`).
- Sin cambios en la base de datos.

### Versión 1.43.2 — 01/12/2026 · Vuelve el logo redondo y la carga con fondo verde (≈ 1 día)

- **Logo:** se recuperó la insignia redonda real (aro, árbol y flor roja sobre disco blanco), ahora con los colores exactos de la marca (verde `#3FAC49`, rojo `#D71920`). Se ve igual en la pantalla de carga, la barra lateral, los encabezados y el inicio de sesión.
- **Pantalla de carga:** vuelve el **fondo verde** de antes, con el aro dorado que se dibuja, las ondas y el nombre letra por letra. El resto de la 1.43.1 (animación 3D, reportes plegados, botón Horizontal, emojis de festividades) sigue igual.
- Sin cambios en la base de datos.

### Versión 1.43.1 — 01/12/2026 · Logo y carga con la marca, festividades sin cambiar colores, animación 3D en toda la app (≈ 1 día)

- **Logo y pantalla de carga:** el emblema (árbol y flor) ya no va dentro de un círculo: se dibuja con los colores de la guía de marca (verde `#3FAC49`, rojo `#D71920`, negro) sobre fondo blanco/pastel. Al cargar, el suelo se traza, el árbol brota, los lóbulos se abren y la flor florece con una chispa de pétalos; luego aparece «TORREMOLINOS», «flower growers and distributors» y una línea verde que avanza con la espera.
- **Dashboard como antes** (se quitó la cubierta oscura de la 1.43.0) y la **animación 3D se aplicó a muchas cosas**: tarjetas, paneles, tablas, avisos y títulos de todas las pantallas entran girados y a distinta profundidad, se acomodan y quedan planos; cada elemento se anima una sola vez. Con «reducir movimiento» no hay animación.
- **Festividades:** ya no cambian ningún color de la empresa (la barra lateral sigue verde). Los emojis son los reales (🎄, 💐…) en la etiqueta de la barra superior, el saludo y la invitación.
- **Rendimientos:** se quitó la tabla «Colaboradores del turno», que repetía información.
- **Reportes:** «Resumen por línea y formadora», «Vista previa de Tiempo Productivo» y «Clasificación hora a hora» aparecen cerrados hasta que los abras. En la vista previa hay un botón **Horizontal** siempre visible que abre la imagen en pantalla completa y la gira sola (bloqueo de orientación; en iPhone, que no deja bloquearla, se gira la ventana).
- Se guardó `CLAUDE.md` con los colores de la empresa y las reglas (fondos blancos/pastel, barra intacta).

### Versión 1.43.0 — 01/12/2026 · Dashboard en cubierta de mando con paneles 3D (≈ 1 día)

- **Nueva composición del Turno actual:** en lugar de la fila de tarjetas y el bloque de avance, ahora hay una «cubierta de mando» sobre un escenario verde con paneles de cristal de distintos tamaños: aro grande de cumplimiento, tallos de hoy contra la meta con hitos 25/50/75, mesas activas, total de tallos, rendimiento promedio, tallos por persona, tallos por hora del turno y el resumen vivo con su criatura. Son los mismos datos de siempre; no se calculó ni se inventó nada nuevo. Si no hay horas cargadas, el panel lo dice.
- **Animación 3D de los paneles:** al abrir el Dashboard los paneles reales aparecen separados en el espacio, girados y a distintas profundidades, y se reorganizan hasta quedar planos y legibles. El botón **«Recomponer»** repite la animación cuando se quiera; con el mouse los paneles se inclinan un poco. En celular el efecto es más corto y sin cristal borroso para no cargar el teléfono. Con «reducir movimiento» no hay animación.
- En celular la cubierta se apila: aro, tallos, cuatro indicadores en cuadrícula, horas y resumen vivo.

### Versión 1.42.1 — 01/12/2026 · El logo se arma solo en la pantalla de carga (≈ 1 día)

- **Pantalla de carga distinta:** el logo ya no aparece de golpe. El círculo brota, el aro verde se dibuja, el árbol crece desde el suelo y la flor florece con una explosión de pétalos rojos y dorados; después entra el nombre. La presentación dura ahora unos 3 segundos como mínimo para que se vea completa. Con «reducir movimiento» el logo aparece ya armado.

### Versión 1.42.0 — 01/12/2026 · Quién entra y desde dónde, copias automáticas en silencio y pantalla de carga espectacular (≈ 1 día)

- **Seguridad → «Quién entra, desde dónde y con qué»:** lista de dispositivos que se conectan (persona, equipo y navegador, ciudad aproximada, última vez). Desde ahí un administrador puede **denegar** un dispositivo o **cerrar la cuenta** de una persona. Un dispositivo denegado no ve ni el inicio de sesión: solo una pantalla de error con la temática de la app (referencia TM-403). Se detecta en unos 90 segundos; si no se puede comprobar, la app no se bloquea.
- **Copias de seguridad:** en Auditoría → Copia de seguridad aparecen todas las copias guardadas, marcadas como manual o automática. «Generar copia ahora» también la guarda ahí. Cada 15 días se crea sola una copia, en silencio y sin avisar a nadie; se conservan las últimas 12 automáticas. Si algo falla, los administradores ven un error con la temática de la app («La copia automática no floreció») con un botón para ir a Auditoría.
- **Pantalla de carga espectacular:** rayos de luz que giran, chispas doradas que suben, órbita dorada, onda de impacto cuando el logo se completa, además de lo anterior. Con «reducir movimiento» queda estática.
- **Para activarlo:** ejecutar `supabase/migracion_accesos.sql` en Supabase y tener `SUPABASE_SERVICE_ROLE_KEY` en Vercel.

### Versión 1.41.3 — 01/12/2026 · Personas sin código en la curva, logo vectorial y pantalla de carga renovada (≈ 1 día)
- **Curva de aprendizaje, días trabajados:** el «día de experiencia» cuenta solo los días con tiempo trabajado y rendimiento; los días sin registro (domingos, festivos, ausencias) no cuentan ni ocupan lugar en la gráfica. La nota bajo la tabla lo dice.
- **Persona sin código:** el primer día se registra solo con el **nombre** (pestaña Manual). Cuando ya tenga código, se elige su nombre en el catálogo y aparece el botón **«Asociar al código de …»**: todos sus puntos (y lo «esperado» si lo tenía) pasan a su código y la curva sigue completa. Si el nombre ya coincide con el del catálogo (sin importar tildes, mayúsculas o espacios), sus puntos también se juntan solos en la vista «Con código».
- **Logo vectorial:** el logo se redibujó en vectorial (misma forma y colores), se ve nítido en cualquier tamaño en la pantalla de carga, la barra lateral, el encabezado del celular, el inicio de sesión, la bienvenida y el modo presentación. Los PDF y las credenciales conservan el logo anterior.
- **Pantalla de carga nueva:** fondo con profundidad, logo grande que «crece» dentro de su círculo con un brillo, halo dorado, anillo de avance real, nombre letra por letra, regla dorada que se llena durante la carga y el mismo cierre en iris con vuelo del logo a la barra. Con «reducir movimiento» queda estática.

### Versión 1.41.2 — 01/12/2026 · Curva de aprendizaje más clara para seguir a las personas nuevas (≈ 1 día)
- **La línea oscura ahora es el rendimiento real de cada día** unido punto a punto (antes era un promedio móvil que no coincidía con los puntos y confundía). Cada punto muestra su número y es verde si cumple el mínimo de su día o vino si queda por debajo.
- **El mínimo de la tabla** se ve como escalones con el valor de cada día escrito encima; el eje muestra primero «Día N» y debajo la fecha.
- Se quitó el relleno y el promedio móvil de esa vista; la curva de aprendizaje queda como «Tendencia» discreta y la **Meta** es la de Configuración («Meta de tallos por hora / persona»), con su valor en la leyenda.
- Nueva frase de lectura arriba de la gráfica: cuántos días con tabla lleva, cuántos cumplió, y cuánto hizo frente a lo pedido el último día.
- Leyenda en lenguaje simple. En el celular se oculta el rótulo de la meta sobre la gráfica para que no tape los números.

### Versión 1.41.1 — 30/11/2026 · Curva de aprendizaje: tallos fijos de la tabla y % calculado contra la meta (≈ 1 día)
- **Las tablas de Configuración ahora guardan los tallos mínimos esperados** (fijos, tal como están en las tablas originales) y el **% mínimo de rendimiento se calcula solo**: tallos esperados ÷ meta por hora del proceso. Si cambia la meta, cambia el %, no los tallos.
- Días **3 al 10** (antes 2 al 9). Clasificación: 56-112-169-225-281-337-393-450 tallos (meta 550). Boncheo: 44-87-131-175-218-262-306-350 tallos (meta 450). Calidad mínima 90 %. Cada tabla tiene su propia meta, que se puede cambiar.
- La gráfica y la tabla «Sus primeros días frente a la tabla» usan esos tallos como mínimo de cada día. Si ya habías guardado tablas con el formato anterior (en %), se reemplazan por las originales.

### Versión 1.41.0 — 28/11/2026 · Filtro de inactivas y curva de aprendizaje automática con la tabla de Configuración (≈ 1 día)
- **Personas:** el filtro ahora es **Activas / Inactivas / Todas** (con cuántas hay de cada una). Antes solo se podía ver «solo activas» o todas.
- **TIC → Curva de aprendizaje (vista Día a día):** la gráfica usa sola la tabla de Configuración. Cada punto sabe en qué **día de experiencia** va la persona (cuenta los días trabajados desde su primer registro) y se dibuja el **mínimo de la tabla** en escalones dorados. Los puntos quedan **verdes si cumplen** el mínimo de su día y **vino si están por debajo**; debajo del eje se ve «Día 2… Día 9». La curva ajustada pasa a verde claro para no confundirse con el mínimo.
- Se elige la tabla del **bonchador** o del **clasificador** (por defecto según el rol de la persona). Nuevo cuadro «Días de la tabla: X de Y cumplidos» y la tabla «Sus primeros días frente a la tabla» con fecha, mínimo, real, barra de avance y estado.
- Las festividades y sus emojis se conservan tal cual.

### Versión 1.40.0 — 28/11/2026 · Configuración: tablas de curva de aprendizaje del bonchador y del clasificador (≈ 1 día)
- **Nuevo en Configuración → «Curva de aprendizaje — rendimiento mínimo por día»:** dos tablas editables, **Boncheo (bonchador)** y **Clasificación (clasificador)**. Cada fila es un día de experiencia con su **% mínimo de calidad** y **% mínimo de rendimiento**; el **rendimiento mínimo esperado** se calcula solo: meta de tallos por hora × % mínimo de rendimiento.
- Arrancan del **día 2 al día 9** con los porcentajes de las tablas originales (Boncheo 10-19-29-39-49-58-68-78 %; Clasificación 10-20-31-41-51-61-72-82 %; calidad 90 %). Los tallos ya no salen de 450: salen de la meta por hora configurada.
- Cada tabla puede tener su propia meta por hora (bonchador y clasificador); si se deja vacía usa la «Meta de tallos por hora / persona» general. Se pueden cambiar días y porcentajes, agregar o quitar días y volver a la tabla original.
- **Base de datos:** se guardan en `configuracion.curva_aprendizaje`. Si la columna no existe, correr una vez `supabase/migracion_curva_parametros.sql` en el SQL Editor; mientras tanto se guardan solo en ese navegador y la pantalla lo avisa.

### Versión 1.39.0 — 28/11/2026 · Nómina: activas e inactivas bien leídas, solo Manufactura y Empaque, y opción de dejar activa (≈ 1 día)
- **Arreglo importante:** en la nómina «ACTIVOS TM» una misma persona puede tener varias filas con el mismo ID (un contrato anterior RETIRADO y el actual ACTIVO). La app se quedaba con la última fila y por eso marcaba como RETIRADA a gente activa (por ejemplo Adriana Puerto Pinilla). Ahora, **si cualquier fila de esa persona dice ACTIVO, cuenta como activa**. Con el archivo del 18 de noviembre: antes salían 42 personas retiradas por error; ahora solo las que de verdad figuran retiradas.
- **Solo Manufactura y Empaque:** de la nómina solo se tienen en cuenta las personas de la columna AREA = MANUFACTURA o EMPAQUE. A nadie de otra área lo inactiva ni lo reactiva la nómina.
- **Filas y columnas ocultas:** se leen igual (también las que esconde el filtro de Excel) y las columnas se buscan por su título, no por su posición.
- **Dejar activa:** en la revisión, cada persona que pasaría a inactiva tiene una casilla «Dejar activa». Si tiene registros en las **últimas 3 semanas** (Histórico o Turno Actual), la app lo avisa con la fecha del último registro y la deja marcada para seguir activa; desmárcala si de verdad se fue.
- Quien figura ACTIVO en nómina (manufactura/empaque) y estaba inactiva en el catálogo vuelve a activa. Se avisa quién está activo en nómina y falta en el catálogo (la nómina no crea personas).

### Versión 1.38.5 — 28/11/2026 · El Dashboard vuelve a mostrar todo y los gráficos no se salen de sus tarjetas (≈ 1 día)
- **Arreglo:** el Dashboard abría mostrando solo la primera escena del dock (Turno Actual) y escondía Último Histórico, Clasificación y formadoras y Visualizaciones. Ahora siempre se abre con **todo visible**, igual que las demás pantallas.
- **Arreglo:** si cambia el ancho del área de contenido (dock, menú plegado, barra de desplazamiento) los gráficos se vuelven a medir; ya no se salen por el borde de su tarjeta. Los textos largos parten línea dentro de la tarjeta.
- Se quitó la segunda barra de iconos que aparecía encima del contenido del Dashboard (repetía los mismos iconos del dock).

### Versión 1.38.4 — 28/11/2026 · El dock de escenas se esconde y ya no tapa el contenido (≈ 1 día)
- **Solo apariencia:** los iconos de la derecha (escenas de cada pantalla) ahora quedan pegados al borde, casi transparentes y con una franja visible. Al acercar el puntero (o tocarlos en el celular) se despliegan y se ven completos. La pantalla usa todo el ancho: ya no se reserva espacio ni se superponen sobre tarjetas o gráficos. No cambia ningún dato ni función.

### Versión 1.38.3 — 28/11/2026 · Personas: ya no se esconden las tarjetas ni el plano de mesas (≈ 1 día)
- **Arreglo:** en Personas (y en las demás pantallas con iconos de escenas a la derecha) la app recordaba la última escena elegida. Si tocabas «Listado de personas» y volvías después, las tarjetas y el plano de mesas quedaban ocultos y solo se veían al recargar la página. Ahora cada pantalla **siempre se abre mostrando todo** («Ver todo»); las escenas siguen funcionando mientras estás en la pantalla.

### Versión 1.38.2 — 28/11/2026 · Se vuelve al aspecto translúcido anterior (≈ 1 día)
- **Se retiró el rediseño visual de las versiones 1.36 a 1.38** (marco verde con hoja crema, pestaña del menú, losas, tablas de papel, botones píldora, Pulso del turno y transiciones 3D). La app vuelve al aspecto translúcido de la versión 1.34.
- Se conserva el **calendario propio** de la 1.35 y el cambio de los colores a los hexadecimales corporativos exactos.

### Versión 1.38.1 — 28/11/2026 · Corrección: menús y notificaciones tapados (≈ 1 día)
- **Arreglado**: el panel de notificaciones y el menú del perfil quedaban por debajo de las tarjetas del contenido. Ahora siempre se ven encima. También se quitó la cuadrícula decorativa que se veía a través del menú.

### Versión 1.38.0 — 28/11/2026 · Nueva apariencia «Marco y hoja» (≈ 1 día)
- **Otro cascarón para toda la app**: un marco verde profundo con luz de atardecer y la aplicación como una **hoja de papel crema** encajada con esquinas amplias. El menú vive sobre el marco y el módulo activo es una **pestaña que se funde con la hoja** (mismos módulos, mismo orden, mismas rutas).
- **Estilo editorial**: etiqueta de módulo en píldora, títulos finos, secciones con regla punteada, tablas de papel con encabezado en monoespaciada, paneles planos con borde fino y botones en forma de píldora.
- **Planos flotantes inclinados** para el indicador protagonista (solo con ratón; en táctil quedan planos).
- En tema oscuro la hoja se vuelve verde casi negro; los títulos grandes ahora se leen bien.
- En celular se conserva la navegación inferior de siempre; el cascarón con marco es solo de escritorio (≥ 1024 px).

### Versión 1.37.0 — 28/11/2026 · Pulso del turno y indicador protagonista en cada módulo (≈ 1 día)
- **Pulso del turno (Dashboard)**: las horas del Turno Actual como columnas en perspectiva. Al pasar o tocar una hora, el panel muestra sus tallos, mesas, rendimiento, el cambio con signo frente a la hora anterior y qué horas quedaron por debajo del 80 % de la meta por hora (regla visible). Se puede alternar entre tallos y rendimiento. Usa solo los datos que ya calcula el Dashboard.
- **Indicador protagonista** en Personas, Rendimientos, Líneas y los demás módulos con resumen: el primer dato pasa a una losa verde grande con luz; los demás se acomodan al lado (en celular, el protagonista ocupa todo el ancho).
- **Dock lateral** recogido en celular para no tapar contenido.

### Versión 1.36.0 — 28/11/2026 · Rediseño «Invernadero de cristal» (≈ 1 día)
- **Nueva dirección visual en toda la app**: luz ambiental de los colores de marca, suelo en perspectiva bajo el encabezado, títulos con volumen, losas extruidas para los datos, paneles de cristal, cabeceras de tablas en verde profundo y botón principal con relieve que se hunde al pulsar.
- **Dashboard recompuesto** (mismos cuatro datos del Turno Actual): el total de tallos pasa a ser la pieza protagonista, grande y con luz, y los demás datos se acomodan a su lado. En celular se apilan en dos columnas.
- **Inclinación 3D suave** (máximo 5°) en las tarjetas destacadas, solo con ratón y sin «reducir movimiento».
- Los colores quedan fijados a los hexadecimales corporativos (#0F3D22, #166534, #2F9E4F, #22883F, #C9932B, #A91D3A, #F5F4EF); se sustituyeron los pocos tonos parecidos que había.

### Versión 1.35.0 — 28/11/2026 · Calendario propio y transiciones 3D entre módulos (≈ 1 día)
- **Calendario propio en todas las fechas**: ya no sale el selector del navegador. Cada campo de fecha muestra la fecha escrita («27 nov 2026») y abre un calendario con semana desde el lunes, meses y años, **Hoy**, **Borrar**, fechas fuera de rango deshabilitadas, teclado completo y la opción de escribir dd/mm/aaaa. En el celular se abre centrado y con botones grandes. El formato guardado y las reglas de cada pantalla no cambian.
- **Transiciones 3D con sentido**: al cambiar de módulo, el contenido entra con profundidad desde la derecha si el módulo está más abajo en el menú y desde la izquierda si está más arriba; las ventanas se abren con giro suave. El menú lateral conserva su estructura (solo mejora el paso del puntero y el módulo activo). Con «reducir movimiento» todo se muestra sin animación.
- **Dashboard solo con cambio visual**: mismos datos, orden y funciones; tarjetas con más profundidad, pistas de progreso hundidas y entrada escalonada en 3D.
- Los controles tipo segmentado o pestañas tienen un acabado hundido/elevado; las tablas y tarjetas de datos no cambian.

### Versión 1.34.0 — 28/11/2026 · La curva de aprendizaje con «lo esperado» por persona (≈ 1 día)
- **Lo esperado, aparte de la meta general**: en la Curva de aprendizaje se puede poner, por persona, cuántos tallos por hora se esperan y, si se quiere, para qué fecha. Hay sugerencias con un clic (la meta general, el promedio del equipo de los últimos 30 días y su mejor día +5 %).
- **Más inteligente**: la gráfica dibuja la línea de lo esperado y, con fecha, la **ruta esperada**; la lectura dice si va por delante, en ruta o atrasada, cuándo llegaría según su curva, si llega antes o después de la fecha, y qué ritmo le falta frente al que lleva. Requiere el SQL `supabase/migracion_curva_esperado.sql`; sin él se guarda solo en ese navegador.

### Versión 1.33.0 — 27/11/2026 · Dock al costado con giros en 3D y carga de dos archivos con la nómina (≈ 1 día)
- **El dock de escenas ahora está en el costado derecho** (vertical, ya no tapa el contenido de abajo). Al cambiar de escena, la pantalla actual gira hacia atrás y la nueva entra girando en 3D; con «reducir movimiento» se cambia sin giro.
- **Se pueden subir dos archivos a la vez** en Personas: el reporte de Activos Boncheo (Excel o PDF) y el libro de nómina «ACTIVOS TM» (.xlsm). De la nómina solo se leen **ID, nombre y estado**: quien figura **RETIRADO** pasa a inactivo (si aparece en el listado de Boncheo pero está retirado en nómina, manda la nómina). Antes de aplicar se verifica que los códigos de la nómina coincidan con los del catálogo; si no coinciden, no se usa.

### Versión 1.32.0 — 27/11/2026 · Inactivas desde el listado, plazo de 7 meses y más análisis en la curva (≈ 1 día)
- **El listado de activas define quién está inactivo**: al subir el Excel o el PDF, quien no aparece pasa a inactiva y quien reaparece se reactiva, con una pantalla de revisión antes de aplicar.
- **Inactivas se guardan 7 meses**; después la app pide confirmar antes de eliminar y se puede cancelar (conservar). Requiere el SQL `supabase/migracion_personas_inactivas.sql`.
- **Curva de aprendizaje**: comparación con el promedio del equipo y con otra persona, constancia, rachas, fase, día de la semana y descarga en CSV.

### Versión 1.31.0 — 27/11/2026 · Personas sin código, curva de aprendizaje y versión sin novedades (≈ 1 día)
- **Personas sin código o con «Mesa»**: al subir el reporte ya se toman también las personas indirectas y clasificadoras (sin Emp.Cod). Quedan en Personas con la etiqueta «Sin código» y aparecen para asignar bonchadores. También se pueden agregar a mano dejando el código vacío.
- **TIC → Curva de aprendizaje**: nuevo submódulo con dos fuentes, *Con código* (rendimiento del Histórico, día a día) y *Manual* (puntos escritos a mano). Se ve hora a hora (turno de hoy o puntos manuales con hora), día a día, semana a semana y mes a mes, con curva de aprendizaje, proyección a la meta y lectura en palabras. Los puntos manuales necesitan correr el SQL `supabase/migracion_curva_aprendizaje.sql`; mientras no se corra, quedan solo en ese navegador.
- **Versión sin novedades**: se quitaron de la app los avisos y pantallas de novedades; solo se muestra el número de versión.

### Versión 1.30.0 — 25/11/2026 · Firma visual por módulo y docks en Clasificación y Usuarios (≈ 1 día)
- **Cada módulo tiene su motivo propio en la cabecera** (podio en Ranking, carriles en Líneas, cajas en Clasificación, franjas en Devoluciones, malla en TIC, marco en Tableros, brotes en Rendimientos, ondas en Personas), solo con los colores corporativos y con movimiento suave.
- **Dock de escenas también en Clasificación** (subir reporte / hora a hora) **y Usuarios** (crear cuenta / cuentas existentes). Ranking, Devoluciones y Tableros tienen una sola pieza de contenido y no llevan dock.
- Las animaciones de entrada ya no generan barra horizontal en tablet ni celular.

### Versión 1.29.0 — 25/11/2026 · Festividades de vuelta, dock en cada módulo y gráficos con vida (≈ 1 día)
- **Festividades:** cuando hay una activa (por ejemplo Navidad) vuelven a teñir la barra lateral, los títulos, botones y tarjetas con su paleta. El resto del año se ven los verdes corporativos de siempre.
- **Dock de escenas en cada módulo:** Personas, Rendimientos, Reportes, Líneas, Configuración y Auditoría tienen la barra flotante de iconos del Dashboard. «Ver todo» es la pantalla de siempre y es donde se empieza; cada icono lleva a una sección con una transición suave. La barra principal sigue en su lugar.
- **Cada módulo entra distinto:** Personas desliza en perspectiva, Rendimientos abre como cortina, Reportes gira, Ranking cae, Líneas barre, Clasificación hace zoom, etc.
- **Gráficos con vida:** la línea de producción se dibuja, la meta «camina», el último dato late, las barras del comparativo reaccionan al tocar y muestran su valor, y los gráficos de ApexCharts se dibujan poco a poco. Respetan «reducir movimiento».
- **Reportes · vista previa en pantalla completa:** botón «Horizontal» en el celular (gira la imagen automáticamente; donde el navegador no deja bloquear la orientación, gira la ventana).

### Versión 1.28.0 — 25/11/2026 · Filtros en hoja inferior, comparativo y pulido móvil (≈ 1 día)
- En el celular, los filtros de cada pantalla se abren desde un botón «Filtros» en una hoja inferior (arrastrar hacia abajo, tocar fuera o «Listo» la cierra). En escritorio no cambia nada y ningún filtro se quitó.
- Nuevo gráfico «Hoy frente a los días anteriores» en el Dashboard: barras por día, promedio y marca de días atípicos (más de 30 % del promedio, regla visible).
- Se retiraron los pétalos por hora del Dashboard.
- Ajustes en celular y modo oscuro: tarjetas de Reportes, selector de archivo en Clasificación, tarjeta de Indirectos, primera columna fija en tablas de horas.

### Versión 1.27.0 — 25/11/2026 · Tablas en tarjetas en el celular y controles con relieve (≈ 1 día)
- **Celular:** las tablas de pocas columnas (Personas, Líneas, etc.) se muestran como tarjetas «etiqueta · valor»; no se pierde ninguna columna. Las tablas de horas y las de exportación no cambian.
- **Controles con relieve táctil:** botones secundarios elevados que se hunden al presionar, campos de búsqueda y filtros hundidos, interruptores y pistas de progreso en relieve. El texto y las tablas no llevan relieve.
- **Profundidad:** las tarjetas de indicadores y los paneles flotan en capas con sombras suaves.

### Versión 1.26.0 — 25/11/2026 · Movimiento entre módulos y celular más compacto (≈ 1 día)
- **Movimiento:** cada módulo entra en cascada, las tarjetas de indicadores llegan una tras otra, los paneles aparecen al desplazar (donde el navegador lo permite) y los botones responden al toque. Todo se apaga con «reducir movimiento».
- **Celular:** los indicadores van en 2 columnas, el título del módulo es más compacto, los campos son cómodos al dedo, el buscador de Personas ocupa todo el ancho y el gráfico de producción acumulada se lee bien.

### Versión 1.25.0 — 25/11/2026 · «Hoy, hora a hora»: se guarda el día y se reinicia a las 10:00 a. m. (≈ 1 día)
- **Tablero del colaborador:** el gráfico «Hoy, hora a hora» ya no se corta ni se agranda de más, y avisa si las horas del día no se están guardando.
- **Reinicio a las 10:00 a. m.:** las horas de hoy quedan guardadas y se borran solas a las 10:00 a. m. del día siguiente (antes 6:00 a. m.). Requiere correr `supabase/migracion_turno_10am.sql`.
- **Rendimientos:** al subir el Turno Actual, el mensaje dice si las horas quedaron guardadas.

### Versión 1.24.0 — 25/11/2026 · Cara en la barra, Modo Presentación limpio y eliminar personas (≈ 1 día)
- **Dashboard:** la cara del turno vuelve a ir en la punta de la barra de progreso.
- **Modo Presentación:** ya no aparece la barra de navegación sobre la presentación.
- **Personas:** además de Desactivar (conserva el historial y el código), ahora hay botón Eliminar; solo funciona si la persona nunca tuvo registros, si no, indica usar Desactivar.

### Versión 1.23.0 — 25/11/2026 · Las pantallas de la propuesta, dentro de la app (≈ 1 día)

- **Rendimientos:** nueva tabla «Colaboradores del turno» (posición, código, tallos, rendimiento, progreso segmentado con marca de meta, % meta y estado en píldora), con filtros En meta / Cerca / Bajo meta. En el celular cada colaborador es una tarjeta.
- **Personas:** nuevo «Plano de mesas»: cada persona activa como ficha de color con su % del último Turno Actual; al tocarla se ve quién es y cómo rindió.
- **Reportes:** índice numerado de reportes (lleva a Ranking, Líneas, Rendimientos o a la sección de Clasificación hora a hora) y hoja «Resumen del turno» con producción, rendimiento, frente a la meta y ranking.
- **Dashboard:** gráfico «Producción acumulada» del turno por hora, con la meta del día como referencia.
- **Efectos y festividades:** panel con esquinas más amplias y fichas de festividad más claras.
- Todo lo nuevo es de solo lectura (usa datos ya cargados). No se quitó ni se cambió ninguna tabla, columna, indicador ni animación existente.

### Versión 1.22.0 — 25/11/2026 · Cabeceras grandes y mapa de rendimiento; arreglo de la barra lateral (≈ 1 día)

- **Arreglo:** en la versión 1.21.0 la barra lateral dejó de quedarse fija y se cortaba al bajar por la página. Vuelve a acompañar el desplazamiento.
- **Cabecera grande de cada módulo** (por ejemplo «Reportes.» o «Rendimientos.») con su etiqueta de grupo y número. Es decoración: el título real sigue en la barra superior.
- **Rendimientos: mapa de rendimiento** por línea y bloque horario del Turno Actual, con la mejor celda destacada. Solo lee lo ya cargado; no cambia ninguna tabla ni cálculo existente.

### Versión 1.21.0 — 25/11/2026 · Identidad visual por módulo (≈ 1 día)

- **Cada módulo tiene su propio color pastel**, su banda superior con colinas y su numeral grande y fino (01 Dashboard, 02 Personas, 03 Rendimientos…), que acompañan al título sin tapar nada.
- **Saludo del día, novedades, tarjetas de indicadores, paneles, tablas, botones y ranking** reciben un tratamiento claro: superficies blancas, pasteles neutros, cifras grandes y finas, barras segmentadas y filas con cebra suave. La barra lateral gana profundidad y colinas al pie.
- Solo apariencia: no se quitó ni se movió ningún elemento, y el tema oscuro queda como estaba.

### Versión 1.20.0 — 25/11/2026 · Recuperación de lo original y capa visual luminosa (≈ 1 día)

- **Se recuperó lo que el rediseño había quitado o alterado:** la cara del turno vuelve dentro del anillo de porcentaje (con el % grande a su lado); la criatura (araña, mariposa o mantis) vuelve a ir por las cifras del resumen y a llevarlas al escenario; vuelven las cuatro tarjetas del Turno Actual (incluida «Total Tallos · Última carga por hora») y las del último histórico; el selector del carrusel recupera sus nombres y su botón de rotación; las criaturas de las demás secciones recuperan su ritmo y su forma de asomarse junto al cursor.
- **Hora a hora de Clasificación:** los encabezados de hora (5 a 6 AM, 6 a 7 AM…), «Línea», «Fecha» y «Acum. día» se habían vuelto invisibles (texto blanco sobre fondo transparente). Vuelven a verse, también en la imagen y el PDF.
- **Capa visual luminosa (solo apariencia):** paneles blancos con colinas y cifras grandes y finas, barras segmentadas con marca de meta, tarjetas con pastilla pastel, encabezados de tabla en verde pastel, y títulos de sección con icono. No se quitó ni se movió ningún elemento; el tema oscuro queda como estaba.

### Versión 1.19.0 — 24/11/2026 · Rediseño, fase 2: Dashboard con jerarquía y celular propio (≈ 2 días)

- **Dashboard sin las cuatro tarjetas iguales:** el protagonista es el panel «Producción del Turno Actual» (anillo, total de tallos y avance). A su lado, el **pulso del turno** muestra tres datos de distinto peso: rendimiento promedio (con medidor frente a la meta por hora), mesas activas y cumplimiento. El último histórico pasó a una sola franja discreta de tres cifras.
- **Araña, mariposa y mantis se mueven solas:** viven dentro del panel de producción y se pasean sin necesidad de acercar el puntero (la mariposa vuela y se posa; la araña y la mantis caminan por el contorno). Son pequeñas, no reciben clics y se detienen si el panel no se ve. Con «reducir movimiento» quedan posadas.
- **Celular con navegación propia:** en pantallas pequeñas ya no hay menú lateral; hay una **barra inferior** (Dashboard, Personas, Rendimientos, TIC y «Más») y la hoja «Más» con todos los módulos agrupados, que se cierra tocando fuera, con Escape o arrastrándola hacia abajo. El logo de la carga vuela hasta la cabecera.
- **Festividades sin mezclar colores:** una festividad ahora solo añade adornos (cinta, insignia, partículas); ya no reemplaza el verde, el dorado ni el vino de la marca.
- No hay cambios en la base de datos.

### Versión 1.18.2 — 23/11/2026 · Limpieza de copias viejas en desarrollo (≈ 1 día)

- **Más seguro para desarrollo:** al abrir la app con `npm run dev`, si el navegador conserva un service worker o un caché de una versión anterior en el mismo puerto, se eliminan automáticamente y la página se recarga una vez. Así los cambios de pantalla (como la barra lateral nueva) no quedan ocultos por una copia vieja.
- Sin cambios en la base de datos.

### Versión 1.18.1 — 23/11/2026 · Barra lateral: ajuste de proporciones y número de versión visible (≈ 1 día)

- **Barra sin desplazamiento:** los 18 módulos caben completos sin barra de scroll en pantallas desde ~850 px de alto (la altura de cada módulo se adapta a la pantalla); si la pantalla es más baja, el menú se desplaza con una barra discreta.
- **Botón de contraer integrado al encabezado:** a la derecha del nombre; al contraer queda justo debajo del logo.
- **Número de versión al pie de la barra** (por ejemplo «v1.18.1»): permite comprobar a simple vista qué versión se está ejecutando.
- Sin cambios en la base de datos.

### Versión 1.18.0 — 23/11/2026 · Rediseño, fase 1: barra lateral nueva y logo que viaja (≈ 1 día)

- **Barra lateral reconstruida desde cero:** los 18 módulos se ven completos tanto expandida como contraída (iconos del mismo tamaño, bien separados, módulo activo marcado con el indicador dorado que se desliza). Contraída muestra solo iconos y, al pasar el puntero, una etiqueta con el nombre. El botón de contraer ahora está abajo, dentro de la barra.
- **El logo viaja:** al terminar la pantalla de carga, el mismo logo vuela hasta su lugar arriba en la barra y los módulos entran uno tras otro. Con «reducir movimiento» activado no hay vuelo.
- **Colores corporativos intactos:** verde institucional, dorado y vino como siempre; solo cambian jerarquía y transparencias.
- **Celular:** el menú sigue siendo el cajón lateral (se rediseña en la fase 2); ahora cubre también la barra superior.
- No hay cambios en la base de datos.

### Versión 1.17.0 — 21/11/2026 · QR de consulta por nombre y QR de persona al instante (≈ 2 días)

- **QR de una persona, de una:** si buscas a alguien en el TIC (por ejemplo el código 23) y pulsas «Credencial QR», el QR de esa persona se genera solo, con todo su TIC. No hay que volver a buscarla; si reabres el panel en la misma pestaña, ves el mismo QR y no se crea otro.
- **QR general (por nombre):** un solo QR para pegar en la finca. Quien lo escanea escribe su nombre y apellido y ve su propio TIC completo: índice, rendimiento, devoluciones, presentismo, equipo y lectura. Opción de pedir también el código. Vence, se puede retirar, limita intentos y la pantalla se borra sola a los 2 minutos.
- **Base de datos:** ejecutar una vez `supabase/migracion_consulta_tic.sql` (después de `migracion_credenciales_qr.sql`).

### Versión 1.16.1 — 21/11/2026 · Botón «Ver el último día cargado» definitivo (≈ 1 día)

- **Causa raíz corregida:** las reglas generales de los botones dentro de tablas (30×30 px, pensadas para iconos, y su color al pasar el mouse) ya no se aplican a los botones de acción con texto. Se ve completo, con letra blanca, en reposo, al pasar el mouse y al enfocar.

### Versión 1.16.0 — 21/11/2026 · Credencial QR con todo el TIC (≈ 1 día)

- **Todo lo del TIC al escanear:** la credencial muestra el índice integral, rendimiento y meta, devoluciones y causas, presentismo, equipo y puesto, y la lectura automática. Es una foto del momento de emitirla.
- **Sin reprocesos:** si ya buscaste a la persona en el TIC, el generador la toma sola y reutiliza el tablero que ya está cargado. Avisa si esa persona ya tiene una credencial vigente.
- **Botón legible:** «Generar credencial» ya no se ve lavado cuando falta elegir; y «Ver el último día cargado» deja de encogerse dentro de la tabla.
- **Base de datos:** hay que ejecutar una vez el SQL de `supabase/migracion_credenciales_qr.sql`; mientras no esté, el generador lo dice claramente.

### Versión 1.15.7 — 21/11/2026 · Ramo de rosas mucho más elaborado (≈ 1 día)

- **Rosas con volumen:** cada pétalo tiene base oscura, cuerpo rosado, labio iluminado, nervaduras y sombra sobre el pétalo de atrás; cinco anillos de pétalos cierran hacia el capullo central.
- **Ramo más lleno:** doce rosas en cúpula, hojas grandes y lazo; ajustado para no cortarse en escritorio ni móvil.

### Versión 1.15.6 — 21/11/2026 · Rosas más parecidas a la referencia (≈ 1 día)

- **Rosas rediseñadas:** pétalos envolventes en media luna con luz en el borde, pliegues oscuros y centro de capullo; ramo en cúpula de diez rosas rosadas con hojas grandes, lazo rosa grande, destellos y escamas doradas. Sin caja ni regalo.
- En móvil el ramo se acomodó para que no se corte.

### Versión 1.15.5 — 21/11/2026 · Ramo de rosas y logo al tocar (≈ 1 día)

- **Ramo de rosas elaborado:** en lugar del árbol, un ramo de rosas rosadas, vino, rubor y doradas; cada rosa se dibuja por capas de pétalos con espiral central y brillo, con hojas, lazo, destellos que titilan, corazones que suben y pétalos que caen. Se mece con el viento.
- **Al tocar la pantalla:** aparece el logo de la empresa (sin caja de regalo); la persona camina hasta él, le toma la foto con destello y el logo brilla; la instantánea muestra el logo.

### Versión 1.15.4 — 21/11/2026 · Escena del inicio de sesión mucho más viva (≈ 1 día)

- **Colina más rica:** colina de fondo para dar profundidad, ciprés con cientos de hojas que ondulan con el viento, pasto en tres capas que se aparta del cursor, flores, semillas luminosas que flotan, hojas que caen y pájaros que cruzan de vez en cuando.
- **Persona más detallada:** cara, cabello, chaqueta, correa de la cámara, parpadeo y respiración; camina de verdad.
- **Al hacer clic en el pasto:** aparece una carita; la persona camina hasta ella, se voltea, sube la cámara, dispara con un destello que ilumina la colina, sale una foto instantánea, la carita sonríe y la persona vuelve a su lugar.

### Versión 1.15.3 — 21/11/2026 · Escena de la colina en el inicio de sesión (≈ 1 día)

- **Inicio de sesión con la escena del video de referencia, sobre el verde de la app:** una colina de pasto con un árbol; el viento mece el pasto y el árbol. Una persona espera con la cámara en la mano, la sube al ojo, dispara (destello cálido), la baja, la deja colgar de la correa y la vuelve a tomar. Al hacer clic en el pasto aparece una carita dibujada a mano y la persona se voltea a tomarle una foto.
- Los dibujos son propios (vectoriales, en canvas); no se usan las imágenes de la referencia. Con «reducir movimiento» queda como un solo cuadro. En el celular la colina baja para no tapar el texto.

### Versión 1.15.2 — 21/11/2026 · Agua y fondo del inicio de sesión bien visibles, criaturas discretas y sin Dashboard (≈ 2 días)

- **Fondo del inicio de sesión:** ondas con crestas de luz mucho más visibles, luz que se mueve bajo el agua, partículas más marcadas y anillos de agua que salen donde pasa o toca el cursor.
- **Efecto de agua de los botones:** además de la deformación del panel, ahora sale un anillo de luz desde el botón que cruza el panel, de modo que el efecto se ve aunque el navegador (p. ej. Firefox) pinte distinto el filtro. El filtro se reconstruyó con dos copias que se alternan para que Firefox lo repinte en cada cuadro.
- **Araña, mariposa y mantis:** ya no aparecen en el Dashboard. En el resto de secciones son discretas: más pequeñas, se mueven mucho menos seguido y solo por la franja superior. En el Dashboard, elegir una hora del turno cambia el panel directamente.

### Versión 1.15.1 — 21/11/2026 · Presentación de carga más larga y cuidada, selector de día anterior y Turno Actual como antes (≈ 2 días)

- **Presentación de carga (también al recargar):** dura unos 2,3 s para apreciarla. Un anillo dorado se dibuja alrededor del logo, salen ondas de agua, el nombre aparece letra por letra y sube el agua desde abajo; al final se cierra como un iris. La app se prepara por debajo, así que no se siente lenta. Con «reducir movimiento» solo dura medio segundo.
- **Ver el día anterior o la última carga:** el selector del carrusel ahora es un control grande con «Turno actual · En vivo hoy» y «Día anterior · ayer · vie 20 nov» (o «última carga» si no fue ayer), más un botón «Automático / Reanudar» para fijar el día.
- **Botón «Ver el último día cargado»** (Rendimientos → Histórico, cuando hoy no hay datos): ya no se recorta; tiene ancho propio, ícono y tamaño táctil, y en el celular el aviso se queda a la vista.
- **Turno Actual vuelve a su diseño anterior** (tarjetas, anillo con el porcentaje y cifra con barra e hitos), y **la cara del turno va sobre la punta de la barra de progreso**: sube con el avance y cambia de humor. Se conserva debajo «Cargas del turno por hora», donde la araña sube la miniatura elegida.

### Versión 1.15.0 — 21/11/2026 · Credencial QR, Producción en vivo rehecha, araña con hilo y notificaciones renovadas (≈ 2 días)

- **TIC · Credencial QR** (solo quien puede editar): elige hasta 12 personas, la duración (1 h, 8 h, 24 h, 7 d o 30 d) y qué se muestra (rendimiento y/o equipo). Cada credencial tiene su código QR, cuenta regresiva, copiar enlace, descargar imagen y **revocar**. Al escanearla desde otro dispositivo se abre sin iniciar sesión; al vencer o revocarse muestra «Vencida / No válida». El código secreto viaja en el enlace tras `#` y en la base solo se guarda su huella (SHA-256).
- **Producción en vivo rehecha:** sin tarjetas de resumen; el turno actual es el protagonista (cifra enorme, meta y %), la cara del turno va sobre la barra de avance, indicadores clave grandes y la lista «Por hora» con miniaturas. En el celular tiene su propia composición.
- **Araña:** ocho patas articuladas con marcha alterna, hilo desde el abdomen, camina por el borde del panel, lanza el hilo a la miniatura elegida, la sube envuelta en tela y cambia el contenido.
- **Agua:** el efecto ahora es una ola de luz y refracción que parte del botón y cruza el panel (1,5 s), también al tocar en el celular.
- **Notificaciones rediseñadas:** botones **Marcar todas como leídas** y **Eliminar todas** (con confirmación), y aviso automático «Devoluciones cargadas» tras subir devoluciones (sin repetirse el mismo día). Requiere ejecutar `supabase/migracion_notificaciones_devoluciones.sql`.
- **Migraciones nuevas:** `supabase/migracion_credenciales_qr.sql` y `supabase/migracion_notificaciones_devoluciones.sql` (ejecutar en el SQL Editor de Supabase antes de publicar).

### Versión 1.14.0 — 21/11/2026 · Inicio de sesión original con fondo de agua, botones que ondulan, cara del turno y mantis (≈ 2 días)

- **Inicio de sesión: vuelve su diseño original** (composición, colores y tipografía de antes). Solo se le añadió un fondo animado con los mismos verdes (ondas lentas y partículas de luz que se apartan del cursor), entrada escalonada del formulario y un brillo en el botón mientras entra.
- **Botones con efecto de agua:** al pasar el cursor (o tocar, en el celular) por **Entrar**, **Presentar**, **Subir Reporte Boncheo** y **Revisar de nuevo**, el panel completo ondula como bajo el agua y se calma al salir. No cambia colores, textos ni el área de toque.
- **Recarga más cuidada:** el fondo verde aparece desde el primer instante (sin pantalla blanca), el logo entra cuando ya está listo, anillos de agua respiran detrás y el mensaje dice lo que de verdad pasa («Verificando tu sesión…»). Al terminar, la app entra con un fundido corto.
- **La cara del Turno Actual vuelve:** ahora es una cara dibujada que cambia de humor con los mismos umbrales de siempre (100 %, 60 %, 30 %): alegre, contenta, concentrada y preocupada. Parpadea, mira hacia el cursor y se sorprende un instante cuando el estado mejora. Va dentro de un anillo que marca el avance.
- **Producción en vivo recompuesta:** señal «En vivo», medallón con la cara, cifra grande, carril con hitos de 25/50/75 % y el resumen vivo a la derecha. Mismos datos y cálculos.
- **Mantis para Alejandro** (ya no mariposa): cabeza que sigue al cursor, antenas articuladas, patas delanteras que agarran la cifra y la llevan al escenario.
- **Araña de Kenny rediseñada:** patas articuladas con anillos dorados y vellos, abdomen con dibujo, ocho ojos, quelíceros y palpos; sube de golpe por su hilo si el cursor pasa cerca.
- **Mariposa en más pantallas:** para Luisa, formadores e ingenieros. Aparece al entrar a cada sección, se aparta si el cursor se le acerca, de vez en cuando recorre la pantalla y se asoma cerca del cursor si estás quieto. Si alguien cumple varias condiciones, manda su nombre y después su rol (nunca dos personajes).
- **Pantallas sin datos** con viñeta propia (surcos y brote) y botones de «Elegir archivo» con la identidad de la app.
- **La Presentación se queda como estaba.**

### Versión 1.13.0 — 21/11/2026 · Segunda mirada al diseño: Seguridad nueva, centro de incidentes y mariposas con vida (≈ 2 días)

- **Seguridad rediseñada como centro de control:** arriba el estado de la protección (puntaje, estado y cifras), y debajo prioridades y revisiones. Usa solo los datos que la app ya tenía.
- **Centro de incidentes (antes «Errores recientes»):** los registros equivalentes se agrupan en una sola incidencia con cuántas veces ocurrió, a quién afectó, el módulo y la fecha legible. Se clasifican en Crítico, Alto, Medio, Rendimiento e Informativo (repetirse no lo vuelve crítico). Al abrir una incidencia se ve el mensaje técnico completo y los registros originales. Filtros por gravedad; las advertencias van aparte. Muestra los 25 registros más recientes que entrega el sistema.
- **Mariposa y araña con movimiento propio:** en el Dashboard la mariposa (Luisa, Alejandro y Formador) o la araña (Kenny, colgada de un hilo tenso) toma una cifra del resumen y la lleva al escenario; en las demás pantallas rondan por el borde. Respetan «reducir movimiento».
- **Mesa 0 ya no se muestra** en históricos, listas, tableros ni exportaciones (solo se oculta al mostrar; los datos y totales no cambian).
- **Inicio más compacto:** saludo y novedades más bajos, y el resumen vivo ya no repite las cifras de arriba.
- **La Presentación se queda como estaba.**

### Versión 1.12.0 — 21/11/2026 · Nueva identidad visual, login y correo de recuperación rediseñados (≈ 2 días)

- **Una cara nueva, solo visual:** la app pasa a ser un «libro de producción de la finca»: tipografía de libro para títulos y cifras, papel cálido, menú lateral con índice numerado, cifras del día en una sola tira y paneles abiertos. **Los colores de marca (verde, dorado y vino) no cambian** y no se tocó ninguna función, dato, permiso ni cálculo.
- **Íconos y marcas propias:** salieron los emojis y los íconos genéricos; los íconos ahora se dibujan con la app (ya no depende de Font Awesome). El podio usa medallas, el líder una corona y el avance de la meta un brote que crece.
- **Inicio de sesión nuevo:** a un lado los surcos de la finca, al otro el formulario; con botón para ver la contraseña y el mismo acceso de siempre (usuario o correo).
- **Correo de «restablecer contraseña» rediseñado:** plantilla lista en `supabase/email-templates/restablecer-contrasena.html` (ver `docs/DISENO.md` para pegarla en Supabase → Authentication → Email Templates → Reset Password).
- **Mascotas (solo decoración):** mariposa para Luisa, Alejandro y el rol Formador; araña para Kenny. Aparecen en el saludo del Dashboard y cruzan la pantalla de vez en cuando; si el dispositivo pide «reducir movimiento», se quedan quietas. Las reglas están en `src/lib/mascotas.js`.
- **La Presentación se queda como estaba.**

### Versión 1.11.0 — 30/10/2026 · La presentación no se cierra sola y «Hoy, hora a hora» en el TIC (≈ 2 días)

- **La presentación (televisores) ya no se cierra sola:** antes, cada vez que el internet se cortaba y volvía, la pantalla se reiniciaba y sacaba la presentación. Ahora, mientras se presenta, **nada la reinicia**; si la página se recarga por una actualización de la app, **se abre sola otra vez** (en la misma pestaña, hasta 12 horas); y si algo falla al dibujarla, **se recupera sola** en vez de cerrarse. Solo se cierra con el botón **Salir**.
- **Hoy, hora a hora, en el TIC:** al abrir a una persona se ve una gráfica con su rendimiento de cada hora de hoy contra la meta, con los tramos en verde (mejoró), azul (igual) o rojo (empeoró). Tocas una hora y ves su detalle; abajo, una explicación en palabras y un consejo («lleva 2 horas bajando: conviene acercarse»).
- **Hora del Turno Actual en la presentación:** las diapositivas del Turno Actual (Podio y Hora a hora) dicen «Turno Actual · datos hasta las 10:00 a. m.».
- **Mejora: quién va bajando hoy, a un toque:** en la pantalla de inicio del TIC, antes de elegir a alguien, salen los que hoy van bajando hora tras hora; un toque abre su tablero.
- **Mejora: Rendimientos quedó más limpio:** la «Evolución por hora» salió de ahí (estorbaba la carga de archivos y el listado) y se movió al TIC, donde se mira a una persona a la vez.

### Versión 1.10.0 — 29/10/2026 · Simulacro para el Administrador y sin internet más listo (≈ 1,5 días)

- **Simulacro de situaciones (solo Administrador, en Configuración):** una galería para ver cómo se ve cada situación especial **sin tocar ningún dato**: llegar al 25, 50, 75 y 100 % de la meta, una línea que toma el liderazgo o supera a otra, el rendimiento que sube o baja de golpe, la meta que avanza rápido, el festejo al guardar, un error y un aviso en la pantalla del celular. Usa la misma lógica de la presentación, con datos de muestra.
- **Sin internet, lo que usas ya está guardado:** la app aprende qué consulta cada pantalla y, unos segundos después de entrar (con internet y en un momento libre), vuelve a pedirlas con las fechas de hoy para dejarlas guardadas. Así, sin internet, la pantalla de hoy abre al instante con sus datos y ya no sale «todavía no se guardó».
- **Mejora: mensaje sin internet más claro:** si aun así una pantalla nunca se ha abierto con internet, dice «esta pantalla aún no tiene datos guardados; quedan listos solos la próxima vez que entres con internet».
- **Mejora: la precarga cuida tu conexión y tu celular:** no corre con conexión lenta ni con el ahorro de datos activado, pide de a dos consultas con pausas (nunca todas de golpe), no más de una vez cada 20 minutos, y se borra al cerrar sesión.

### Versión 1.9.0 — 29/10/2026 · Avisos fuera de la app, carteles en la presentación y Resúmenes para más roles (≈ 3 días)

- **Avisos importantes fuera de la app:** cuando se sube el turno hora a hora, la clasificación o un histórico, y cuando ya está el último día laboral de la semana o del mes (resumen semanal y mensual listos), llega un aviso al celular **aunque la app esté cerrada**. El Administrador decide, **persona por persona y aviso por aviso**, a quién le llega (Usuarios → «Avisos fuera de la app»); cada persona lo acepta en su aparato desde Mi perfil.
- **La campana muestra los mismos avisos a todos,** con botón «Ver».
- **Presentación más visual:** un cartel grande se sobrepone cuando una línea supera a otra o toma el liderazgo, cuando el rendimiento sube o baja de golpe o cuando la meta avanza rápido. La clasificación dice qué hora se está viendo.
- **Mejora: Resúmenes también para Ingenieros y Supervisores** (el Supervisor los ve y descarga, no edita).
- **Mejora: sin conexión en el celular:** ya no se muestra el texto técnico del navegador (`FetchEvent… no-response… supabase.co`) ni «Error conectando con Supabase»; sale un mensaje claro.
- **Si activar los avisos falla, dice por qué:** la persona ve una frase clara (permiso del aparato, servicio sin respuesta, app preparándose…) con un código, y el Administrador ve la **causa exacta** en Seguridad → Errores recientes (por ejemplo, «la llave pública de los avisos no es válida»).
- **Arreglo:** en Usuarios, el permiso de cada persona («Solo ver / Puede editar») ahora se lee de la base y se ve como está guardado.
- **SQL nuevo:** sección 38 (avisos). Llaves nuevas en Vercel: `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.

### Versión 1.8.0 — 28/10/2026 · Funciona mejor sin internet, seguridad más completa y rosas (≈ 2,5 días)

- **Mejora: sin internet en el celular:** ninguna consulta se queda colgada (esperan 10 segundos como máximo), sin internet se muestra al instante lo último guardado —sin mezclar «una fila» con «una lista», que era lo que daba datos equivocados— y, si la señal falla, **no se cierra tu sesión sola**.
- **Mejora: el Dashboard se arma por partes y el carrusel por ventanas:** primero la primera pantalla y, en ratos libres y uno tras otro, el carrusel, la clasificación, las formadoras y las gráficas. El carrusel sigue recorriendo a **todas** las personas, pero dibuja 40 por vuelta («41–80 de 190 personas»).
- **Nuevo en Seguridad: avisos de lentitud reales.** Si en un celular un toque tarda más de 1,5 segundos en mostrar su respuesta, queda en **Errores recientes** como «Lento: un toque tardó N s…», con el aparato y la pantalla. Así sabes cómo va en los celulares de verdad.
- **Mejora: celulares más ligeros:** en celulares y equipos modestos la app ya **no precarga pantallas en segundo plano** (competía con tu toque en los primeros segundos), y en el computador solo lo hace cuando está libre y se detiene mientras usas la app. Si hay «señal» pero los datos no llegan, a los ~8 segundos deja de esperar y muestra lo último guardado; ya detectado, cambiar de pantalla es instantáneo.
- **Arreglo: sin internet, al guardar ya no sale un código interno** (`tm_sin_red`), sino «No hay conexión con el servidor. Revisa tu internet…».
- **Mejora: el resumen muestra de dónde sale el porcentaje:** el cumplimiento sale de los **tallos reales entre las horas realmente trabajadas** frente a la meta por hora, y el documento lo dice («478.536 tallos en 982 horas reales ÷ meta 470 t/h»).
- **Mejora: los errores ya no salen con tecnicismos:** cada error se explica en palabras claras, con una referencia corta («ref. A3F9») para que el Administrador lo encuentre en Seguridad.
- **Nuevo: Seguridad con mucho más:** quién más y quién menos entra a la app, cómo usa la app cada persona, los errores que ven por persona, si el servicio de cuentas está bien configurado (con los pasos para arreglarlo), la protección de la conexión y los permisos especiales. El radar ya no dice «nunca entró» cuando no se sabe.
- **Nuevo: permiso por persona:** en Usuarios el Administrador decide si cada persona solo ve, puede editar o vale el de su rol.
- **Nuevo: avatares de rosas:** 12 rosas de distintos tipos; el festejo ahora es de rosas, **dice la acción que se hizo** y, si algo falla, **muestra el error** con la rosa marchita.
- **Mejora: Novedades se puede quitar:** con la ✕ de la tarjeta del inicio; se vuelve a mostrar desde Cómo se usa → Novedades.
- **Mejora: Evolución por hora al final:** separada del resto, se puede plegar toda la sección y desplegar o plegar todas las personas con un botón, arriba y abajo.
- **Mejora: llaves seguras:** `.gitignore` protege todos los archivos `.env`, hay un `.env.example` solo con marcadores y `npm run verificar-secretos` revisa que no haya llaves escritas en el proyecto.

### Versión 1.7.0 — 26/10/2026 · Tablero de seguridad, evolución por hora y perfil con flores (≈ 2,5 días)

- **Tablero de seguridad (solo Administrador):** un índice de 0 a 100 con lo que protege el sistema —cuentas, accesos, protecciones de la base, copias y espacio—, el mapa de permisos por rol, las cuentas con su último acceso y la actividad reciente.
- **Evolución por hora del Turno Actual:** cada hora queda guardada y a cada persona se le evalúa cómo mejoró o empeoró hora por hora, con su mejor y su peor hora y la tendencia del día.
- **El Turno Actual se reinicia solo a las 6 a. m.:** lo del día anterior se borra automáticamente; solo el Turno Actual, nada del Histórico.
- **Perfil con avatar de flores:** cada quien puede cambiar su nombre y elegir entre 12 flores ilustradas; aparecen en el menú, la barra y los avisos.
- **Festejo visual:** al guardar, subir o editar algo, florece una flor con pétalos que se esparcen.
- **Historial desde septiembre:** el proyecto empezó el 3 de septiembre de 2026; ahora se ven todas las versiones desde la 0.1.0.
- **Corregido:** el texto del carrusel de novedades salía oscuro y en mayúsculas; y en el celular solo queda el logo de la barra, junto al ☰.

### Versión 1.6.0 — 22/10/2026 · Resumen por proceso y persona, solo lectura y bienvenida nueva (≈ 2 días)

- **Resumen ejecutivo de lo que quieras:** de toda la finca, de **un proceso** (boncheo, clasificación o calidad) o de **una persona**, con la firma «Equipo Torremolinos» por defecto y «TMControl» en el encabezado.
- **Cifras más reales:** el cumplimiento es el *general* (rendimiento ÷ meta por hora, no tallos totales), la calidad es el % de tallos sin devolución sobre lo clasificado, y los destacados solo cuentan cifras confiables (3+ días, 12+ horas y sin valores atípicos). El resumen avisa qué datos faltan.
- **Solo editan Administrador, Ingeniero y Digitador:** Profesional, Supervisor y Formador solo visualizan, también en la base de datos (SQL sección 33).
- **Bienvenida renovada:** una tarjeta integrada con la app, que dice qué puede hacer tu rol y te lleva al recorrido.
- **«Nuevo» en cada función nueva:** aparece donde está la novedad y se quita solo a los 2 días; las novedades del inicio son una tarjeta animada que también se retira sola.
- **Cómo se usa más claro:** al terminar una lección pasa sola a la siguiente, cada una explica paso a paso cómo usarla y cómo leerla, y las tarjetas tienen íconos propios.
- **Fotos:** en el Top 5 los que más devuelven salen con código y los que menos con nombre; el horario dice cuánto dura y el histórico de miércoles y sábado va de 6 a 12; la vista previa ya no deja huecos ni tapa filas.
- **Colaborador en vez de operario** en todas las pantallas, y crear usuarios funciona también en tu computador (`npm run dev`).

### Versión 1.5.0 — 20/10/2026 · Resumen ejecutivo tipo correo y logo en el celular (≈ 1,5 días)

- **Resumen ejecutivo tipo correo:** Resúmenes genera solo un documento ejecutivo con titular, indicadores con tendencia, panorama redactado, gráficos animados, equipos, conclusiones, pendientes del sistema y firma. Se descarga en imagen o PDF.
- **Logo en la barra del celular:** el logo de la app aparece junto al menú de tres líneas, en iPhone y en Android.
- **Novedades siempre a la vista:** una tarjeta en el inicio con las novedades de la versión.
- **Descargas grandes arregladas:** las imágenes largas ya no fallan en silencio y el PDF pesa unas 30 veces menos.
- **Avisos:** con exactamente tres personas con rendimiento bajo ya no dice «y 0 más».

### Versión 1.4.0 — 17/10/2026 · Bienvenida, sin internet, celulares y más rápida (≈ 2 días)

- **Bienvenida al iniciar sesión:** una pantalla con tu saludo, tu rol y lo que trae tu recorrido, que te lleva primero a *Cómo se usa*.
- **Funciona sin internet:** muestra lo último guardado, avisa «Sin conexión» solo cuando de verdad no hay internet y se actualiza sola al volver.
- **Celulares:** barra superior de una fila con el menú de tres líneas siempre visible, menús dentro de la pantalla y vistas previas enteras con zoom (botones y pellizco).
- **Más rápida:** cada módulo se descarga solo cuando se necesita (el arranque pasó de 1,4 MB a 0,6 MB) y se evita repetir consultas iguales.
- **Personas por PDF:** se puede cargar el PDF de Activos; en quien ya existe solo se guarda la mesa.
- **Avisos:** tocar uno lo abre completo y lo deja leído (no vuelve a aparecer).
- **Fotos:** el Top 5 de devoluciones usa el gráfico de barras de la app, con selector «Imagen con»; las de rendimientos dicen el horario.
- **Resúmenes con otra cara:** la imagen trae un titular con color según cómo fue el período, un anillo de cumplimiento, el podio de destacados y la barra de turnos que cumplieron la meta.
- **Novedades en línea de tiempo:** la versión más reciente destacada y las anteriores plegables, cada novedad con su ícono y etiqueta.

### Versión 1.3.0 — 15/10/2026 · Manual interactivo con simuladores (≈ 1,5 días)

- **El manual ya no es solo texto:** cada módulo es una lección con tres etapas, *Mira*, *Pruébalo* y *Demuéstralo*, con progreso, niveles (de Principiante a Experto TMControl) y confeti al dominarla.
- **Simuladores con las reglas reales de la app:** estados de rendimiento, subir un reporte, presentismo con domingos y festivos de Colombia, la imagen real del Top 3 por causa, cuándo se llena la base de datos y la campana de notificaciones.
- **Recorrido más descriptivo:** cuatro puntos por paso y cada dibujo dentro de una ventana de la app; cada paso tiene el botón *Practícalo*.
- El texto completo sigue disponible como *referencia*, con buscador.
- Cada módulo nuevo debe traer su lección: `npm run verificar-manual` lo exige.

### Versión 1.2.0 — 13/10/2026 · Recorrido animado para aprender la app (≈ 1 días)

- **Cómo se usa ahora es un recorrido animado:** un paso por pantalla, con pocas palabras y un dibujo que se mueve para cada módulo. Avanza solo, se puede pausar, ir atrás o adelante, saltar a un paso y, en cada uno, ir directo a la pantalla.
- Cada rol ve solo los pasos de lo que puede usar.
- El manual completo y las novedades siguen en las pestañas *Manual* y *Novedades*.
- Cada módulo nuevo debe traer su paso: `npm run verificar-manual` lo exige.

### Versión 1.1.0 — 10/10/2026 · Manual dentro de la app (≈ 0,5 días)

- **Cómo se usa:** el manual ahora está dentro de la app, con buscador y novedades; la campana avisa de cada versión nueva.
- **Base de datos:** nuevas secciones 28 a 31 del SQL (vaciar, clasificadores, copias y depuración, espacio).

### Versión 1.0.9 — 09/10/2026 · Vista previa de todas las fotos (≈ 1 días)

- **Vista previa de las fotos:** ranking de Reportes, Top 5, Top 3 por causa, Clasificación, tablero de formadoras y Resúmenes se ven antes de descargar, iguales a la foto, y con **Pantalla completa**.
- Los cuatro estados (Excelente, Cumple, A punto de cumplir, Por mejorar) se ven con su conteo y su regla.

### Versión 1.0.8 — 08/10/2026 · Resúmenes (≈ 1 días)

- **Resúmenes:** resumen de la finca o de cada equipo, con imagen (con el **logo real**) y texto para copiar.
- Se quitaron los envíos por WhatsApp.

### Versión 1.0.7 — 07/10/2026 · Notificaciones rediseñadas (≈ 1 días)

- **Campana agrupada por importancia,** con botón de acción, *Mañana* y *No molestar*; el aviso flotante solo interrumpe lo crítico.
- El aviso de Histórico desactualizado pasó a la campana.

### Versión 1.0.6 — 06/10/2026 · Depuración semestral y espacio de la base (≈ 1 días)

- **Depuración semestral** con doble respaldo (Excel y copia completa).
- **Auditoría:** estimación de cuándo se llena la base de datos, con consejos.

### Versión 1.0.5 — 05/10/2026 · Copias de seguridad (≈ 2 días)

- Copia `.tmbackup` (exportar e importar) y **copia mensual automática** desde el servidor, con el nombre *Backup TMControl* y las fechas.

### Versión 1.0.4 — 02/10/2026 · Top 3 por causa en imagen (≈ 0,5 días)

- **Top 3 por causa:** la imagen se puede hacer por código, por nombre o por ambos.

### Versión 1.0.3 — 01/10/2026 · Clasificadores asignados a bonchadores (≈ 1 días)

- **Clasificadores:** asignar un clasificador a un bonchador por día; en el TIC toma su asistencia, rendimiento y devoluciones.

### Versión 1.0.2 — 30/09/2026 · Formador solo lectura (≈ 0,5 días)

- **Roles:** el Formador tiene los mismos permisos de solo lectura que el Supervisor.

### Versión 1.0.1 — 29/09/2026 · Festivos de Colombia en el presentismo (≈ 1 días)

- **Festivos de Colombia:** domingos y festivos entran al presentismo solo para quien fue citado; el calendario del mes los marca.

### Versión 1.0.0 — 28/09/2026 · Lanzamiento (≈ 1 días)

- Pulido final de todos los módulos y primeras pruebas con el equipo de la finca.

### Versión 0.9.0 — 26/09/2026 · App instalable, tema oscuro y modo Presentar (≈ 1,5 días)

- App instalable (PWA) con actualización automática.
- Tema claro y oscuro, atajos de teclado y modo **Presentar** para pantallas grandes.

### Versión 0.6.0 — 24/09/2026 · Cuentas, roles y auditoría (≈ 2 días)

- Usuarios con roles (Administrador, Ingeniero, Profesional, Digitador, Supervisor y Formador) y acceso por rol.
- Configuración (metas y jornada) y Auditoría.

### Versión 0.5.0 — 22/09/2026 · Personas, Indirectos, Gerencia y Tableros (≈ 1,5 días)

- Catálogo de **Personas** (Emp.Cod, mesa y nombre), **Indirectos**, **Gerencia** protegida con clave y **Tableros**.

### Versión 0.4.0 — 19/09/2026 · Devoluciones y TIC (≈ 2 días)

- **Devoluciones:** resumen, causas, tendencia, Top 5, por colaborador y por formadora.
- **TIC:** el Tablero Integrado del Colaborador con productividad, calidad y presentismo.

### Versión 0.3.0 — 17/09/2026 · Líneas y Clasificación (≈ 2,5 días)

- **Líneas:** formadoras, asignación diaria de personal y tablero de formadoras.
- **Clasificación:** tallos por hora y por línea contra el día anterior.

### Versión 0.2.0 — 14/09/2026 · Dashboard, Reportes y Ranking (≈ 3 días)

- **Dashboard** con el avance del turno contra la meta.
- **Reportes** (PNG, JPG, PDF y Excel) y **Ranking** por persona y por formadora.

### Versión 0.1.0 — 10/09/2026 · Primeros rendimientos (≈ 5,5 días)

- **Rendimientos:** carga del Reporte Consolidado Boncheo (Excel), Turno Actual hora a hora e Histórico.
- Proyecto iniciado el **3 de septiembre de 2026**.

<!-- NOVEDADES:FIN -->
