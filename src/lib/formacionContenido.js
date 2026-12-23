/**
 * v1.58.0 · CONTENIDO DE FORMACIÓN (sale de la «Ruta de aprendizaje · Postcosecha» de Falcon Farms: fichas, hojas de desglose y listas de verificación).
 *  · LISTAS: ítems de la lista de verificación por proceso (SST, proceso, producto), los mismos de las fichas plastificadas.
 *  · PLAN: el plan de trabajo sugerido día a día para quien entra (según el método «Instrucción de trabajo» y la «Guía de ayuda frecuente»).
 *  · MATERIAL: videos que se ven en la pestaña Material (los audios salieron en v1.65).
 * Nada de esto inventa datos de nadie: es la guía; lo que pasó de verdad se anota en la bitácora diaria.
 */

import { DOJOS } from './academia';
export const LISTAS = {
  clasificacion: {
    sst: ['Normas de seguridad', 'Posturas', 'Uso de distractores', 'Uso de EPP'],
    pro: ['Alineación de flor', 'Clasificación tallo a tallo', 'Orden y aseo en puesto', 'Tabacos con residuos y/o etiquetas', 'Tallo de exportación en nacional', 'Tallos en el piso', 'Uso de herramientas de medición'],
    prod: ['Apertura abierta', 'Apertura cerrada', 'Apertura no conforme para el grupo', 'Calibre del tallo', 'Calidad del deshoje y del desespine', 'Calidad del follaje', 'Daño mecánico', 'Despetale', 'Fitosanidad', 'Flor deforme', 'Longitud del deshoje y del desespine', 'Longitud del tallo', 'Tallo débil', 'Tallo torcido', 'Tamaño de cabeza'],
  },
  boncheo: {
    sst: ['Normas de seguridad', 'Posturas', 'Uso de distractores', 'Uso de EPP'],
    pro: ['Acumulación de ramos', 'Cantidad de flor en la mesa', 'Cantidad de lámina en la mesa', 'Manejo adecuado de VFoF', 'Orden y aseo en puesto', 'Ramos puestos en la banda', 'Tallos en el piso'],
    prod: ['Ajuste de la lámina', 'Alineación entre cabezas', 'Altura de la lámina', 'Apertura abierta', 'Apertura cerrada', 'Apertura variada', 'Calibre no homogéneo', 'Cinta/caucho', 'Daño mecánico', 'Etiquetas', 'Fitosanidad', 'Número de tallos', 'Presentación del ramo', 'Tallos cortos', 'Tamaño de cabezas desuniformes', 'Ubicación y calidad VFoF'],
  },
};
export const GRUPOS_LISTA = [['sst', 'SST'], ['pro', 'Proceso'], ['prod', 'Producto']];

export const LABORES = { boncheo: 'Bonchó', clasificacion: 'Clasificó', induccion: 'Inducción', dojo: 'Dojo (práctica fuera de línea)', otra: 'Otra labor' };
export const FLORES = { nacional: 'Nacional (no se exporta)', exportacion: 'Exportación' };

/** Temas del plan de trabajo. `desde/hasta` = días de formación en que se sugiere verlo. Las claves (k) NO se cambian: la bitácora las guarda.
 *  v1.70.0 · cada tema trae `sub` (qué es, en una línea: se ve siempre junto al nombre), `que` (explicación) y `pasos` (sacados de las fichas
 *  de la Ruta de formación y de los videos de Material). `pasosPor` = pasos distintos por labor. `especial` = se dibuja con su propia ficha. */
export const TEMAS = [
  { k: 'induccion', t: 'Preparar al colaborador', sub: 'Paso 1 de la Instrucción de trabajo', desde: 1, hasta: 1, icono: 'fa-user-check', etapa: 'preparar',
    d: 'Que se sienta cómodo, nombre del trabajo, qué sabe, ubicarlo en su puesto.',
    que: 'Antes de enseñar nada, la persona tiene que llegar tranquila y con ganas de aprender. Es el primer paso de la Instrucción de trabajo.',
    pasos: ['Haga que se sienta cómodo y a gusto.', 'Nombre el trabajo que va a aprender.', 'Averigüe cuánto sabe del trabajo.', 'Haga que se interese por aprenderlo.', 'Póngalo en el lugar y la posición correctos.', 'Entréguele las herramientas y los EPP, y explíquele para qué sirve cada uno.'],
    fuente: 'Ruta de formación · Instrucción de trabajo' },
  { k: 'sst', t: 'Seguridad, posturas y EPP', sub: 'Cuidarse primero: normas, columna y dotación', desde: 1, hasta: 1, icono: 'fa-shield-halved', etapa: 'preparar',
    d: 'Normas de seguridad, columna recta frente al plano de trabajo, guantes y dotación.',
    que: 'Los aspectos de seguridad son siempre puntos clave. Es lo primero que se revisa en la lista de verificación (SST) de cada labor.',
    pasosPor: {
      clasificacion: ['Normas de seguridad del área.', 'Postura: columna recta frente al plano de trabajo.', 'Sin distractores en el puesto.', 'EPP: pelo impermeable, guantes de caucho calibre 35 y dotación.'],
      boncheo: ['Normas de seguridad del área.', 'Postura: columna recta frente al plano de trabajo; al armar, halar hacia uno para cuidar la espalda.', 'Sin distractores en el puesto.', 'EPP: guantes de caucho calibre 25 y dotación.'],
    },
    fuente: 'Ruta de formación · Hojas de desglose y lista de verificación' },
  { k: 'desglose', t: 'Hoja de desglose', sub: 'La labor en pasos, puntos clave y razones', desde: 1, hasta: 2, icono: 'fa-list-ol', etapa: 'preparar', especial: 'desglose',
    d: 'Pasos importantes, puntos clave y razones del trabajo (Ruta de formación).',
    que: 'Es la hoja que parte la labor en PASOS IMPORTANTES (qué se hace), PUNTOS CLAVE (cómo se hace bien) y RAZONES (por qué). Con ella se enseña y se corrige.',
    fuente: 'Ruta de formación · Hoja de desglose / Instrucción del trabajo' },
  { k: 'presentar', t: 'Presentar el trabajo', sub: 'Paso 2: describir, mostrar e ilustrar', desde: 1, hasta: 2, icono: 'fa-chalkboard-user', etapa: 'presentar',
    d: 'Describir, mostrar e ilustrar paso a paso: pasos → puntos clave → razones.',
    que: 'El formador hace la labor delante de la persona, en tres vueltas, cada vez con más detalle. Sin dar más información de la que pueda digerir.',
    pasos: ['1.ª vuelta: describa, muestre e ilustre los pasos importantes, uno por uno.', '2.ª vuelta: los pasos importantes y sus puntos clave.', '3.ª vuelta: pasos, puntos clave y razones.', 'Enseñe claro, completo y con paciencia.'],
    fuente: 'Ruta de formación · Instrucción de trabajo' },
  { k: 'nacional', t: 'Práctica con flor nacional', sub: 'Practicar sin que cuente el rendimiento', desde: 1, hasta: 2, icono: 'fa-seedling', etapa: 'presentar',
    d: 'Primeros días sin código: practica con flor que no se exporta.',
    que: 'Los primeros días la persona practica con flor que no se exporta. Su rendimiento todavía no cuenta en la curva (en la app sale como «Nacional»).',
    pasos: ['Practica la labor completa con flor nacional.', 'El formador corrige en el momento, con los puntos clave del desglose.', 'Se anota en la bitácora que fue flor nacional.'],
    fuente: 'Plan de formación de la app' },
  { k: 'codigo', t: 'Asignar código', sub: 'Para que su producción quede a su nombre', desde: 2, hasta: 3, icono: 'fa-id-badge', etapa: 'presentar',
    d: 'Darle su código de boncheo (mesa) o anotar con qué código trabaja mientras tanto.',
    que: 'Sin código, la producción no queda a nombre de la persona. Si todavía no tiene el suyo, se anota en la bitácora con qué código trabajó ese día (código temporal) y la app se lo cuenta solo en Formación.',
    pasosPor: {
      boncheo: ['Asignarle su código de bonchador (mesa).', 'Mientras tanto: anotar en la bitácora el código temporal de ese día.', 'Al colocar códigos: premarcado sobre el cáliz y código del bonchador a 1 cm debajo del premarcado (control de rendimiento).'],
      clasificacion: ['Asignarle su código.', 'Mientras tanto: anotar en la bitácora el código temporal de ese día.', 'Si trabaja en pareja con un bonchador, asignar la pareja del día (en Líneas o en la bitácora).'],
    },
    fuente: 'Hojas de desglose · Bitácora de la app' },
  { k: 'exportacion', t: 'Flor de exportación', sub: 'Desde hoy su rendimiento cuenta', desde: 3, hasta: 3, icono: 'fa-boxes-stacked', etapa: 'comprobar',
    d: 'Empieza con flor de exportación: ya se mide su rendimiento.',
    que: 'Empieza a trabajar con flor que va para el cliente. Desde este día su rendimiento se compara con lo esperado de la curva de aprendizaje.',
    pasos: ['Recordarle la promesa al cliente: la flor que pasa por sus manos viaja miles de kilómetros.', 'Revisar los primeros tallos o ramos con él antes de dejarlo seguir.', 'Mirar su rendimiento contra lo esperado del día.'],
    fuente: 'Plan de formación · Dojos' },
  { k: 'comprobar', t: 'Comprobar el desempeño', sub: 'Paso 3: que lo haga y lo explique', desde: 3, hasta: 6, icono: 'fa-clipboard-check', etapa: 'comprobar',
    d: 'Que haga el trabajo y explique cada paso, punto clave y razón; corregir errores.',
    que: 'Ahora la persona hace la labor y el formador mira. Se repite hasta que el formador esté seguro de que sabe.',
    pasos: ['Que haga el trabajo en silencio; corrija los errores.', 'Que lo repita explicando cada paso importante.', 'Que lo repita explicando pasos y puntos clave.', 'Que lo repita explicando pasos, puntos clave y razones.', 'Asegúrese de que comprende: continúe hasta estar seguro de que sabe.'],
    fuente: 'Ruta de formación · Instrucción de trabajo' },
  { k: 'af', t: 'Ayuda frecuente', sub: 'Acompañar en el puesto: observar, empoderar, corregir', desde: 3, hasta: 9, icono: 'fa-people-arrows', etapa: 'comprobar', especial: 'af',
    d: 'Observar · empoderar · gestionar desviaciones · programar el seguimiento (calidad con la lista).',
    que: 'Es el acompañamiento del formador o supervisor en el puesto, para que la persona logre altos resultados. Tiene 4 pasos y usa la Conversación de 7 pasos para hablar con ella.',
    fuente: 'Video «Guía de ayuda frecuente» · Ruta de formación', video: 'af' },
  { k: 'comunicacion', t: 'Conversación de 7 pasos', sub: 'Cómo dar retroalimentación (comunicación efectiva)', desde: 4, hasta: 7, icono: 'fa-people-group', etapa: 'comprobar', especial: 'siete',
    d: 'Retroalimentación: intención, conexión, hecho, preguntas poderosas, acuerdos y validarlos.',
    que: 'Es la forma de hablar con la persona cuando se le da retroalimentación, por ejemplo en la ayuda frecuente: 7 pasos que van desde tener claro el objetivo hasta que la persona repita lo acordado. Así se corrige sin regañar y ella misma se compromete a mejorar.',
    fuente: 'Video «7 pasos para una comunicación efectiva» · Ruta de formación', video: 'comunicacion' },
  { k: 'seguimiento', t: 'Hacer seguimiento', sub: 'Paso 4: soltarlo poco a poco', desde: 6, hasta: 9, icono: 'fa-route', etapa: 'seguimiento',
    d: 'Dejarlo solo con un mínimo esperado, quién lo ayuda, revisar seguido e ir quitando ayuda.',
    que: 'La persona ya trabaja sola, pero con red: sabe qué se espera de ella y a quién acudir.',
    pasos: ['Déjelo solo con el trabajo e indíquele un mínimo esperado.', 'Designe a quién le va a prestar ayuda.', 'Anímelo a hacer preguntas.', 'Revise con frecuencia.', 'Disminuya la ayuda y cierre el seguimiento.'],
    fuente: 'Ruta de formación · Instrucción de trabajo' },
  { k: 'evaluacion', t: 'Evaluación final', sub: 'Decidir con datos: aprobar, extender o no continúa', desde: 9, hasta: 9, icono: 'fa-flag-checkered', etapa: 'seguimiento',
    d: 'Rendimiento contra la curva (80 % de la meta), calidad y decisión: aprobar, extender o no continúa.',
    que: 'El último día se mira todo junto y se decide. La app ya trae el rendimiento, la curva, la calidad y las devoluciones de cada día.',
    pasos: ['Rendimiento del último día contra lo esperado (la curva llega al 80 % de la meta).', 'Calidad: conformidad de la ayuda frecuente y calidad de Bonificaciones (mínimo 70 %).', 'Devoluciones de sus días.', 'Evaluación final de los Dojos (pestaña Dojos).', 'Decidir: aprobar, extender o «no continúa», y anotarlo.'],
    fuente: 'Plan de formación de la app' },
];
export const TEMA = Object.fromEntries(TEMAS.map(t => [t.k, t]));
/** Temas sugeridos para el día n de una formación de N días (los de «día 9» se corren al último día si la formación es más corta o larga). */
export function temasDelDia(n, N = 9) {
  const esc = d => (d >= 9 ? N : Math.min(N, d));
  return TEMAS.filter(t => n >= esc(t.desde) && n <= esc(t.hasta));
}

export const MATERIAL = {
  videos: [
    { id: 'comunicacion', t: '7 pasos para una comunicación efectiva', d: 'Cápsula CHT: intención clara, prepararse, conexión, el hecho, preguntas poderosas, acuerdos y validarlos.', src: '/formacion/material/video_comunicacion.mp4', subtitulos: '/formacion/material/video_comunicacion.vtt', poster: '/formacion/material/video_comunicacion.jpg', dur: '2:20' },
    { id: 'af', t: 'Guía de ayuda frecuente (AF)', d: 'Cápsula CHT: observar el proceso, empoderar, gestionar desviaciones (conformidad = (muestra − defectos) ÷ muestra) y programar el seguimiento.', src: '/formacion/material/video_ayuda_frecuente.mp4', subtitulos: '/formacion/material/video_ayuda_frecuente.vtt', poster: '/formacion/material/video_ayuda_frecuente.jpg', dur: '4:52' },
  ],
  // v1.59: los 10 dojos en audio con su tema (transcritos; el texto está en material/textos/<id>.json y se lee en Aprende)
};

/* ============================================================================
   v1.70.0 · MÉTODO Y FICHAS (de la Ruta de formación y los videos de Material). Lo usan el Plan de trabajo y Material.
   ============================================================================ */
export const ETAPAS = [
  { k: 'preparar', t: 'Preparar', d: 'Que llegue cómodo y sepa dónde está', c: '#0F3D22', icono: 'fa-user-check' },
  { k: 'presentar', t: 'Presentar', d: 'El formador muestra la labor', c: '#22883F', icono: 'fa-chalkboard-user' },
  { k: 'comprobar', t: 'Comprobar', d: 'La persona lo hace y lo explica', c: '#C9932B', icono: 'fa-clipboard-check' },
  { k: 'seguimiento', t: 'Seguimiento', d: 'Trabaja sola, con menos ayuda', c: '#2F9E4F', icono: 'fa-route' },
];
export const ETAPA = Object.fromEntries(ETAPAS.map(e => [e.k, e]));

/** Los 7 pasos de la comunicación efectiva (ficha de la Ruta + video). `ej` = cómo suena en la ayuda frecuente (como en el video). */
export const SIETE_PASOS = [
  { t: 'Intención clara', d: '¿Cuál es el objetivo de esta conversación y qué resultado espero?', ej: 'Antes de acercarme: «Quiero que mida cada tallo en la regleta».', icono: 'fa-bullseye' },
  { t: 'Prepárese para conversar', d: 'Atienda sus emociones y pensamientos; obsérvese y céntrese en la persona.', ej: 'Respiro, dejo lo demás y me concentro en ella.', icono: 'fa-sun' },
  { t: 'Genere conexión', d: 'Converse con empatía y asertividad. Empiece por lo positivo.', ej: '«¿Cómo vas? Te felicito: usas bien los guantes y tu puesto está ordenado.»', icono: 'fa-user-group' },
  { t: 'Haga referencia al hecho', d: 'Solo el hecho, con datos concretos, sin juicios ni interpretaciones.', ej: '«De 10 tallos que revisamos, 2 no cumplen: uno por apertura y otro por cabeza.»', icono: 'fa-magnifying-glass' },
  { t: 'Haga preguntas poderosas', d: 'Que la persona se haga cargo y caiga en cuenta ella misma.', ej: '«¿Qué pasaría si ese tallo le llega así al cliente?»', icono: 'fa-circle-question' },
  { t: 'Defina acuerdos', d: 'Acciones específicas, con tiempo y resultado claro. Obtenga la intención de cambio.', ej: '«De aquí a las 10 vas a medir cada tallo y revisar la apertura.»', icono: 'fa-pen-to-square' },
  { t: 'Valide acuerdos', d: 'Que la persona los repita con sus palabras, y felicítela por querer mejorar.', ej: '«Cuéntame qué vas a tener en cuenta.» … «¡Muy bien! Vuelvo más tarde.»', icono: 'fa-circle-check' },
];

/** Los 4 pasos de la ayuda frecuente (ficha «Guía ayuda frecuente» + video). `ce` = pasos de la conversación que se usan. */
export const AF_PASOS = [
  { t: 'Observar el proceso', ce: 'Pasos 1 y 2', icono: 'fa-eye', b: ['Desde una distancia: un aspecto a la vez (seguridad, desglose, calidad, rendimiento).', 'Registre lo que observó.'] },
  { t: 'Empoderar al colaborador', ce: 'Pasos 3, 4 y 5', icono: 'fa-thumbs-up', b: ['Salude con respeto y dígale algo positivo.', 'Calidad: revise la muestra (por ejemplo 10 tallos) con la guía Meteoro y calcule la conformidad.', 'Rendimiento: calcule su rendimiento parcial y cuénteselo.', 'Haga o ajuste el plan del día con él.'] },
  { t: 'Gestionar desviaciones', ce: 'Paso 6', icono: 'fa-sliders', b: ['Corrija con la intención de ayudar; demuestre si hace falta, con los puntos clave del desglose.', 'Refuerce lo que no sabe.', 'Ayúdele hasta que lo haga solo y bien.'] },
  { t: 'Programar el seguimiento', ce: 'Paso 7', icono: 'fa-calendar-check', b: ['Que resuma los acuerdos con sus palabras; anímelo a cumplirlos.', 'Planee reentrenamiento si hace falta y dígale a qué hora vuelve.', 'Registre la ayuda frecuente.'] },
];
export const AF_KIT = ['Flexómetro', 'Calibrador', 'Calculadora', 'Cronómetro', 'Tablero', 'Formato'];
export const AF_EJEMPLO = { muestra: 10, defectos: 2, minimo: 90, tallos: 1200, desde: '06:15', hasta: '08:15' };   // el ejemplo del video («Rosita»)

/** Instrucción de trabajo: los 4 pasos (ficha de la Ruta). */
export const METODO = [
  { k: 'preparar', t: 'Preparar al colaborador', b: TEMAS[0].pasos },
  { k: 'presentar', t: 'Presentar el trabajo', b: TEMAS[3].pasos },
  { k: 'comprobar', t: 'Comprobar el desempeño', b: TEMAS[7].pasos },
  { k: 'seguimiento', t: 'Hacer seguimiento', b: TEMAS[10].pasos },
];

/** Hojas de desglose (Ruta de formación): paso importante · puntos clave · razones. */
const BASICO = { p: 'Punto básico', kc: ['Organizando los elementos según la secuencia y el lado en que se requieran.', 'Manteniendo la columna recta frente al plano de trabajo.'], rz: ['Orden y fácil acceso.', 'Evitar lesiones de espalda.'] };
export const DESGLOSE = {
  clasificacion: { t: 'Clasificación', partes: 'Tabacos con flores', herr: 'Máquina peladora, tabacos, regleta, tina de desechos, espina, Ox-virin, bayetilla.', epp: 'Pelo impermeable, guantes de caucho calibre 35 y dotación.',
    filas: [
      { p: 'Ubicar tabaco', kc: ['Retirando la etiqueta.', 'Organizando la tapa.'], rz: ['Identificación del nacional.', 'Evitar accidentes.'] },
      { p: 'Medir (cabeza y tallo)', kc: ['Ubicando en la carretera de torceduras.', 'Midiendo cabeza y tallo en la regleta.'], rz: ['Identificar torceduras.', 'Cumplir los parámetros de la tarea.'] },
      { p: 'Observar y despetalar', kc: ['Identificando apertura y fitosanidad.', 'Pellizcando de lado, máximo 3 pétalos.'], rz: ['Calidad y uniformidad del ramo.', 'Evitar residuos y sobredespetale.'] },
      { p: 'Deshojar y desespinar', kc: ['Introduciendo un tallo a la vez.', 'Girando el tallo de abajo hacia arriba.'], rz: ['Evitar daño mecánico.', 'Asegurar el área de desespine.'] },
      { p: 'Ubicar en el árbol', kc: ['Por apertura y grado.', 'Alineando cabezas.'], rz: ['Facilitar la labor de boncheo.', 'Evitar daño mecánico.'] },
      { p: 'Entregar tabaco', kc: ['Limpiando residuos.', 'Soltando ganchos.'], rz: ['Aseo.', 'Colocar uno sobre otro.'] },
    ] },
  boncheo: { t: 'Boncheo · docena sólida cuadrada', partes: '12 rosas, lámina, códigos', herr: 'Mesa de boncheo (regleta, espejo), Ox-virin, bayetilla.', epp: 'Guantes de caucho calibre 25 y dotación.',
    filas: [BASICO,
      { p: 'Ubicar lámina', kc: ['Dejando de 4 a 5 dedos de distancia.', 'Sobre la regleta.'], rz: ['Cubrir las 4 primeras rosas.', 'Garantizar la distancia de la lámina.'] },
      { p: 'Alinear flor', kc: ['Mirando tamaño de cabeza, apertura y longitud.', 'Dejando espacio entre la 6.ª-7.ª y la 9.ª-10.ª rosa.'], rz: ['Uniformidad del ramo.', 'Ramo cuadrado.'] },
      { p: 'Armar ramo', kc: ['Envolviendo y ajustando las primeras 3.', 'Sosteniendo las siguientes 3.', 'Lámina con lámina.', 'Halando hacia mí.'], rz: ['Iniciar el ajuste.', 'Formar el cuadrado.', 'Formar el cuadrado.', 'Cuidar la espalda.'] },
      { p: 'Colocar códigos', kc: ['Premarcado sobre el cáliz de la flor.', 'Código del bonchador a 1 cm debajo del premarcado.'], rz: ['Ajustar e identificar el ramo.', 'Control de rendimiento.'] },
    ] },
};

/** v1.70.0 · LOS 9 DÍAS: nombre, etapa, meta, cómo enseñar ese día, el dojo que acompaña y una pregunta poderosa para hacerle.
 *  Las preguntas son ejemplos al estilo de la ayuda frecuente (no son de la ficha): el formador las adapta. */
export const DIAS_PLAN = [
  { t: 'Bienvenida a la posco', etapa: 'preparar', meta: 'Conoce su puesto, sus herramientas, la seguridad y los EPP. Practica con flor nacional.', nivel: 'Enseñe solo los pasos importantes.', dojo: ['l01', 'El viaje de una rosa'], pregunta: '¿Qué sabes ya de este trabajo?' },
  { t: 'Conocer la flor', etapa: 'presentar', meta: 'Reconoce la cabeza, el punto de corte y el tallo. Sigue con flor nacional y recibe su código.', nivel: 'Pasos importantes y puntos clave.', dojo: ['l04', 'La cabeza · El punto es la clave'], pregunta: '¿Cómo sabes que esta flor es del grado que dices?' },
  { t: 'Primer día con exportación', etapa: 'comprobar', meta: 'Trabaja con flor de exportación: su rendimiento empieza a contar contra la curva.', nivel: 'Pasos, puntos clave y razones.', dojo: ['l07', 'Nuestra promesa: los grados'], pregunta: '¿Qué pasaría si este tallo le llega así al cliente?' },
  { t: 'Hazlo tú y explícamelo', etapa: 'comprobar', meta: 'Hace la labor en silencio y luego la explica paso a paso. Primera ayuda frecuente con la conversación de 7 pasos.', nivel: 'Que explique cada paso importante mientras trabaja.', dojo: ['l12', '¡No se pinche el dedo!'], pregunta: '¿Me recuerdas los puntos clave de este paso?' },
  { t: 'Calidad primero', etapa: 'comprobar', meta: 'Revisa su calidad con la muestra (por ejemplo 10 tallos) y calcula su conformidad (el mínimo del video es 90 %).', nivel: 'Que explique pasos y puntos clave.', dojo: ['l17', '¡Primero la calidad!'], pregunta: 'De 10 tallos, ¿cuántos cumplen? ¿Cuánto es tu conformidad?' },
  { t: 'Ritmo y precisión', etapa: 'comprobar', meta: 'Conoce su rendimiento parcial a media mañana y lo compara con lo esperado del día.', nivel: 'Que explique pasos, puntos clave y razones.', dojo: ['l14', 'Plagas · Enfermedades'], pregunta: '¿Cuántos tallos llevas desde que empezaste? ¿Cuánto es por hora?' },
  { t: 'Cada vez más solo', etapa: 'seguimiento', meta: 'Trabaja solo con un mínimo esperado claro y sabe a quién pedir ayuda.', nivel: 'Déjelo solo: revise con frecuencia.', dojo: ['l13', 'Vestimos ramos a la medida'], pregunta: '¿Qué vas a hacer distinto hoy para llegar a tu mínimo?' },
  { t: 'Menos ayuda, más confianza', etapa: 'seguimiento', meta: 'El formador reduce la ayuda; la persona resume sus acuerdos y los cumple.', nivel: 'Disminuya la ayuda.', dojo: ['l19', 'Las 10 reglas de oro'], pregunta: '¿Qué acordamos la última vez y cómo te fue?' },
  { t: 'Día de cierre', etapa: 'seguimiento', meta: 'Se mira todo junto (rendimiento, calidad, devoluciones, Dojos) y se decide.', nivel: 'Cierre el seguimiento.', dojo: ['eval', 'Evaluación final'], pregunta: '¿Qué fue lo que más te costó y cómo lo resolviste?' },
];
/** El día del plan que corresponde al día n de una formación de N días (si no son 9, se reparte en proporción). */
export function diaPlan(n, N = 9) {
  const k = N <= 1 ? 0 : Math.round(((Math.min(n, N) - 1) * (DIAS_PLAN.length - 1)) / (N - 1));
  return DIAS_PLAN[Math.max(0, Math.min(DIAS_PLAN.length - 1, k))];
}
/** Los pasos de un tema para una labor (pasosPor) o los generales. */
export const pasosTema = (t, proceso) => (t.pasosPor ? (t.pasosPor[proceso] || Object.values(t.pasosPor)[0]) : t.pasos) || [];

