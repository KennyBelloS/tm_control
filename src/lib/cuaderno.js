/**
 * v1.60.0 · CUADERNO DE APRENDIZAJE DE POSCOSECHA (Formación → «Cuaderno»).
 * Contenido: Manual de Poscosecha (Ruta de aprendizaje) + lo que explican los 10 dojos en audio (pasado a texto y redactado)
 * + datos investigados de fuentes públicas (al final, en FUENTES). Donde el audio y el manual no coinciden, manda el manual.
 * Cada página es una lista de bloques que CuadernoForm.jsx sabe dibujar:
 *   p (párrafo) · lead · datos (cifras grandes) · sabias (nota adhesiva con fuente) · lamina (figura del manual) · ilus (ilustración interactiva)
 *   pasos · asi (así sí / así no) · tabla · tarjetas · practica (juego en línea) · checklist · regla · margen (nota al margen)
 */

export const CAPS = [
  { id: 'viaje', n: 1, t: 'Del cultivo al cliente', c: '#E8553A', icono: 'fa-route', foto: 'rosas_u1' },
  { id: 'flor', n: 2, t: 'Conocer la flor', c: '#E0368F', icono: 'fa-seedling', foto: 'rosas_u2' },
  { id: 'ramo', n: 3, t: 'Armar el ramo', c: '#3FA535', icono: 'fa-boxes-stacked', foto: 'rosas_u3' },
  { id: 'sanidad', n: 4, t: 'Sanidad y frío', c: '#2F6DB5', icono: 'fa-shield-halved', foto: 'rosas_u4' },
  { id: 'calidad', n: 5, t: 'Calidad y trazabilidad', c: '#7B4FA3', icono: 'fa-clipboard-check', foto: 'rosas_u5' },
  { id: 'repaso', n: 6, t: 'Repaso final', c: '#1FB5B5', icono: 'fa-graduation-cap', foto: 'rosas_repaso' },
];
export const CAP = Object.fromEntries(CAPS.map(c => [c.id, c]));

export const PAGINAS = [
  /* ===================== 1 · DEL CULTIVO AL CLIENTE ===================== */
  { id: 'p-viaje', cap: 'viaje', t: 'El viaje de una rosa', sub: 'De la finca a la mesa del cliente', bloques: [
    { tipo: 'lead', txt: 'Cada rosa que pasa por tus manos viaja miles de kilómetros. Lo que haces en tu mesa decide si llega como una promesa cumplida… o como un reclamo.' },
    { tipo: 'ilus', id: 'viaje' },
    { tipo: 'datos', items: [
      ['≈ 60 %', 'de las flores que se venden en Estados Unidos salen de Colombia', 'f1'],
      ['≈ 80 %', 'de lo que exporta Colombia va para Estados Unidos', 'f2'],
      ['92 %', 'de las flores colombianas viaja en avión', 'f2'],
      ['2.º', 'exportador de flores del mundo, después de Países Bajos', 'f3'],
    ] },
    { tipo: 'p', txt: 'La flor se corta en el cultivo, llega al cuarto de recepción de la posco, se clasifica, se boncha, se encapucha, se hidrata, se empaca y sale del cuarto de despacho en caja, por avión, hasta Miami. Desde allí llega a mayoristas, supermercados y tiendas por internet (e-commerce).' },
    { tipo: 'regla', txt: 'Cada paso agrega valor… o lo pierde.' },
    { tipo: 'practica', id: 'viaje', t: 'Ordena el viaje' },
  ] },
  { id: 'p-posco', cap: 'viaje', t: '¿Qué hacemos en la posco?', sub: 'Siete estaciones, un solo objetivo', bloques: [
    { tipo: 'tarjetas', estilo: 'estaciones', items: [
      ['Recepción', 'Llega la flor del cultivo.', 'fa-inbox'], ['Clasificación', 'Se mide cabeza, longitud y calibre; se revisa punto de corte, color y torceduras.', 'fa-ranking-star'],
      ['Boncheo', 'Se arma el ramo según el tipo, la receta y la lámina.', 'fa-boxes-stacked'], ['Encapuche', 'Se viste el ramo con su capuchón.', 'fa-gift'],
      ['Hidratación y surtido', 'La flor toma agua y se prepara el surtido.', 'fa-cloud'], ['Empaque', 'Se arma la caja con sus etiquetas de control.', 'fa-box-archive'],
      ['Despacho', 'Las cajas salen hacia el avión.', 'fa-arrow-right-long'],
    ] },
    { tipo: 'p', txt: 'Nuestros clientes son mayoristas, supermercados y tiendas por internet. En el supermercado las flores se exhiben junto a los productos frescos, ordenadas por color y tamaño: ahí se nota la calidad, porque la primera impresión es la que vende.' },
    { tipo: 'lamina', pag: 6, t: '¿Qué hacemos en la posco?' },
  ] },
  { id: 'p-idioma', cap: 'viaje', t: 'Hablamos el mismo idioma', sub: 'Las palabras de todos los días', bloques: [
    { tipo: 'lead', txt: 'Hablar el mismo idioma evita errores. Voltea las tarjetas: son las palabras que vas a escuchar desde el primer día.' },
    { tipo: 'practica', id: 'glosario', t: 'Glosario en tarjetas' },
  ] },

  /* ===================== 2 · CONOCER LA FLOR ===================== */
  { id: 'p-cabeza', cap: 'flor', t: 'Esto de ser flor es así: la cabeza', sub: 'Tamaño y forma', bloques: [
    { tipo: 'lead', txt: 'Una vez cortada en el campo, la flor se clasifica en la posco según características de calidad. Empecemos por arriba: la cabeza.' },
    { tipo: 'ilus', id: 'anatomia' },
    { tipo: 'p', txt: 'La cabeza tiene tres partes: los pétalos (lo que da el color), los sépalos (hojas verdes que protegen los pétalos desde que la flor es un botón) y el cáliz, que también llamamos la base de la flor.' },
    { tipo: 'margen', txt: 'Así como nadie quiere pagar un televisor de 70 pulgadas y recibir uno de 40, el cliente paga por el tamaño de cabeza que pidió.' },
    { tipo: 'pasos', t: 'Cómo se mide el tamaño de cabeza', items: [
      'Ubica la base de la flor en el borde de la regleta de cabeza, que debe estar a la altura de tus ojos.',
      'Mide hasta la punta más alta de los pétalos: se mide la ALTURA, no el ancho.',
      'Si se sale del cuadro, la cabeza es del siguiente tamaño; si le queda pequeño, es del cuadro anterior.',
    ] },
    { tipo: 'ilus', id: 'regleta' },
    { tipo: 'p', txt: 'La otra característica de la cabeza es la forma: el punto de corte. En la posco separamos las flores en grupos tan iguales como lo permita la flor, para que todas las del ramo se vean como gemelas.' },
    { tipo: 'lamina', pag: 10, t: 'La cabeza' },
  ] },
  { id: 'p-punto', cap: 'flor', t: 'El punto es la clave', sub: 'Punto de corte 1, 2 y 3', bloques: [
    { tipo: 'lead', txt: '¿Qué queremos decir cuando regalamos flores? Amor, alegría, agradecimiento. Por eso deben llegar frescas, de color vivo y hermosas. El punto de corte hace que la flor muestre su máxima belleza… y que le dure al cliente.' },
    { tipo: 'ilus', id: 'apertura' },
    { tipo: 'p', txt: 'El punto de corte es la apariencia que muestra la flor al abrir sus pétalos. En la empresa hay tres puntos: el 1 es el más cerrado y el 3 el más abierto. Una variedad que abre muy rápido se corta en punto 1, para que empiece a abrir cuando llegue al cliente y le dure más en el florero.' },
    { tipo: 'tarjetas', estilo: 'tres', items: [
      ['Color', 'Entre más cerrado el punto de corte, más oscura se ve la rosa.', 'fa-palette'],
      ['Tamaño', 'Como un bebé que crece en el vientre de su mamá: la flor cortada en punto 1 es más pequeña que en punto 3.', 'fa-up-right-and-down-left-from-center'],
      ['Caracol', 'Punto 1: no se ve caracol, solo un circulito en el centro. Punto 2: caracol con centro definido. Punto 3: caracol perfecto y amplio.', 'fa-arrows-rotate'],
    ] },
    { tipo: 'asi', si: ['La flor abre en casa del cliente y le dura en el florero.', 'Se ve el color verdadero de la variedad.'], no: ['Cortada muy cerrada: «flor dormida», no logra abrir.', 'Cortada muy abierta: llega abierta, sin color y dura poco.'] },
    { tipo: 'sabias', txt: 'Las rosas cortadas antes de que los sépalos se doblen hacia atrás pueden no abrir o ser más propensas al «cuello doblado» (bent neck).', fuente: 'f4' },
    { tipo: 'lamina', pag: 11, t: 'Punto de corte' },
  ] },
  { id: 'p-tallo', cap: 'flor', t: 'Esto de ser flor es así: el tallo', sub: 'Cinco puntos clave', bloques: [
    { tipo: 'ilus', id: 'tallo' },
    { tipo: 'p', txt: 'El tallo tiene el pedúnculo (el cuello de la flor), hojas y espinas. Lo dividimos en tres partes imaginarias: tercio superior, tercio medio y tercio inferior. Esas palabras las vas a escuchar todo el tiempo.' },
    { tipo: 'tarjetas', estilo: 'cinco', items: [
      ['1 · Longitud', 'Con la regleta de clasificación: la base de la flor en el borde de la regleta, sobre la carretera punteada. 40–49 cm cae en verde (40); 50–59 en rojo (50); 60–69 en azul (60); 70 o más en amarillo (70).', 'fa-up-down'],
      ['2 · Calibre', 'El grosor del tallo. Calibre 2 para grados 40 y 50; calibre 3 para 60 y 70. Calibre 1 no se exporta. No hay herramienta: se aprende con la experiencia.', 'fa-circle'],
      ['3 · Consistencia', 'Toma el tallo del extremo y ponlo horizontal: si sigue recto es consistente; si se dobla, no.', 'fa-scale-balanced'],
      ['4 · Deshoje y desespine', 'Los triángulos de colores de la regleta marcan hasta dónde queda limpio el tallo, según el grado.', 'fa-scissors'],
      ['5 · Torceduras', 'Se revisan sobre la carretera punteada de la regleta.', 'fa-arrows-left-right'],
    ] },
    { tipo: 'lamina', pag: 12, t: 'El tallo' },
  ] },
  { id: 'p-grados', cap: 'flor', t: 'Nuestra promesa: los grados', sub: 'El chiquito manda', bloques: [
    { tipo: 'lead', txt: 'No solo vendemos flores: entregamos sentimientos. El grado es la promesa que le hicimos al cliente cuando le vendimos la flor.' },
    { tipo: 'tabla', cab: ['', '40', '50', '60', '70'], filas: [
      ['Tamaño de cabeza', '4.5 cm', '4.7 cm', '5.0 cm', '5.2 cm'], ['Calibre', 'Calibre 2', 'Calibre 2', 'Calibre 3', 'Calibre 3'], ['Longitud', '40 cm', '50 cm', '60 cm', '70 cm'],
      ['Color en la regleta', 'Verde', 'Rojo', 'Azul', 'Amarillo'], ['Dígito Bulk', '1', '2', '3', '4'], ['Dígito CB / BQ / Arreglo', '4', '5', '6', '7'], ['Letra en la etiqueta', 'A', 'B', 'C', 'D'],
    ] },
    { tipo: 'regla', txt: 'El parámetro menor manda: se miden cabeza, longitud y calibre, y el más bajo dice el grado.' },
    { tipo: 'tarjetas', estilo: 'ejemplos', items: [
      ['Cabeza de 40 · longitud 50 · calibre 3', 'Manda la cabeza → grado 40.', 'fa-ranking-star'],
      ['Cabeza de 60 · longitud 60 · calibre 2', 'Manda el calibre → grado 50.', 'fa-ranking-star'],
      ['Cabeza de 60 · longitud 48 · calibre 3', 'Manda la longitud → grado 40.', 'fa-ranking-star'],
    ] },
    { tipo: 'practica', id: 'grado', t: 'Clasifica la rosa' },
  ] },
  { id: 'p-torcidos', cap: 'flor', t: 'Árbol que nace torcido…', sub: 'La ley de la carretera', bloques: [
    { tipo: 'regla', txt: '«Si se sale, no pasa».' },
    { tipo: 'asi', si: ['Tallo recto o con una desviación leve dentro de la carretera punteada.', 'Torcedura en el tercio medio o inferior: «tallo que nace torcido, la guillotina lo endereza».'], no: ['Torcedura en el tercio superior.', 'Doble torcedura: nunca pasa.', 'Desviación que se sale de la carretera.'] },
    { tipo: 'practica', id: 'torcedura', t: '¿Pasa o no pasa?' },
    { tipo: 'lamina', pag: 16, t: 'Tallos torcidos' },
  ] },
  { id: 'p-color', cap: 'flor', t: 'Un color para cada flor', sub: 'Grupos color', bloques: [
    { tipo: 'p', txt: 'Hay flores para cada ocasión: la rosa roja para San Valentín, los rosados para el Día de la Madre, los naranjas para Halloween, y verdes, blancos y rojos para Navidad. Para ofrecer mejor esa gama, las variedades se agrupan en grupos color. Como el mercado es norteamericano, las siglas vienen del inglés.' },
    { tipo: 'ilus', id: 'colores' },
    { tipo: 'practica', id: 'color', t: 'Reconoce el grupo color' },
    { tipo: 'lamina', pag: 17, t: 'Un color para cada flor' },
  ] },

  /* ===================== 3 · ARMAR EL RAMO ===================== */
  { id: 'p-ramos', cap: 'ramo', t: 'Tipos de ramos', sub: 'Bulk, Consumer, Bouquet y Arreglo', bloques: [
    { tipo: 'lead', txt: 'El grado que se clasificó se mantiene al armar el ramo: si piden un ramo 60, se usa flor clasificada como 60.' },
    { tipo: 'tarjetas', estilo: 'ramos', items: [
      ['Bulk', 'Ramo de 25 tallos en dos pisos, con lámina con logo. Deshoje y desespine en el tercio inferior. Lámina a 6 cm. Código: dígito 1–4.', 'fa-layer-group'],
      ['Consumer (CB)', 'Solo rosas. Sin espinas; deshoje 50 % salvo que la orden pida otro. Lámina a 6 cm (4 cm en 1-800). Código: R.', 'fa-seedling'],
      ['Bouquet (BQ)', 'Rosas con otras flores. Sin espinas; deshoje 50 % salvo que la orden pida otro. Lámina a 6 cm (4 cm en 1-800). Código: B.', 'fa-gift'],
      ['Arreglo', 'Va directo a florero, poco follaje y sin espinas. Deshoje según la especificación. Código: A.', 'fa-star'],
    ] },
    { tipo: 'margen', txt: 'Usa la regleta de boncheo para verificar las longitudes del ramo, o las que te pida tu líder.' },
    { tipo: 'practica', id: 'codigo', t: 'Arma y descifra el código flor-color' },
    { tipo: 'lamina', pag: 19, t: 'Tipos de ramos' },
  ] },
  { id: 'p-bouquet', cap: 'ramo', t: 'No solo somos rosas', sub: 'Las flores que acompañan el bouquet', bloques: [
    { tipo: 'p', txt: 'Un bouquet combina la rosa con otras flores que llenan espacios, dan color y le dan forma al ramo, como cuando escogemos aretes o zapatos para vernos mejor.' },
    { tipo: 'tarjetas', estilo: 'cinco', items: [
      ['Flor principal', 'La rosa; también hortensias, lirios y stock.', 'fa-star'],
      ['Complementarias', 'Acompañan a la principal: astromelias, claveles, pompones y mini clavel.', 'fa-seedling'],
      ['Fillers', 'Dan volumen con florecitas: aster, gypsophila, solidago y statice.', 'fa-sparkles'],
      ['Verdes cortos', 'Hojas grandes que abrazan el ramo por fuera: cocculus, viburnum, palma robelina.', 'fa-leaf'],
      ['Verdes largos', 'Follaje que da estructura: eucalipto, ruscus, liriope y pino.', 'fa-up-down'],
    ] },
    { tipo: 'margen', txt: 'No todas las flores van a la misma altura: unas van más arriba o más abajo de la rosa. La receta y tu líder dicen la altura de cada una.' },
  ] },
  { id: 'p-limpieza', cap: 'ramo', t: '¡No se pinche el dedo!', sub: 'Desespine, deshoje y despetale', bloques: [
    { tipo: 'lead', txt: 'El desespine y el deshoje son por la presentación del ramo y por la salud de todos: a nadie le gusta pincharse, y no hay nada peor que un cliente enojado.' },
    { tipo: 'pasos', t: 'La desespinadora, bien usada', items: [
      'Mira en la regleta desde dónde se limpia el tallo según el grado y el tipo de ramo.',
      'Mete UN SOLO tallo a la vez: con más se maltratan y quedan espinas y hojas.',
      'Introdúcelo hasta la medida del deshoje y gíralo al sacarlo, para que caigan hojas y espinas.',
      'Si la espina no cae pero se despuntó, está bien: lo que evitamos es el pinchazo. Las que no salen se quitan con el dedo gordo, empujándolas de lado.',
      'No metas el tallo una y otra vez: queda lastimado aunque no se vea enseguida. Si la máquina falla, avisa a tu jefe inmediato.',
    ] },
    { tipo: 'asi', si: ['Tallo limpio a la medida que pide el cliente.', 'En bouquet, deshoje del 50 % y al menos tres hojas verdaderas.'], no: ['Tallos «peladitos» (sin hojas): pasan a flor nacional.', 'Tallos «peludos» con hojas y espinas de más.'] },
    { tipo: 'p', txt: 'El despetale se hace a la rosa roja y, en rosas de color, solo cuando tu jefe lo indique. Los pétalos externos se llaman pétalos de guarda y protegen la flor. La rosa roja suele tener bordes negros o cobrizos («pétalos quemados») que el cliente puede confundir con un hongo.' },
    { tipo: 'regla', txt: 'Despetale: máximo 3 pétalos. Más es sobre-despetalado y la flor pierde su punto de corte. Retira con cuidado los pedacitos que queden pegados.' },
    { tipo: 'lamina', pag: 22, t: 'Desespine, deshoje y despetale' },
  ] },
  { id: 'p-lamina', cap: 'ramo', t: 'Vestimos ramos a la medida', sub: 'Una lámina para cada cliente', bloques: [
    { tipo: 'lead', txt: 'Como nuestra ropa, la lámina debe ser de la talla del ramo. Siempre mira qué lámina vas a usar antes de empezar a bonchar.' },
    { tipo: 'ilus', id: 'distancia' },
    { tipo: 'tabla', cab: ['Lámina', 'Para qué', 'Medidas'], filas: [
      ['Con logo', 'Solo ramos Bulk (25 tallos)', '25 × 70 / 25 × 80 para grados 40–50 · 30 × 90 para 60–70'],
      ['Transparente', 'Consumer (CB) y la mayoría de bouquets', '25 cm de ancho; varía el largo según los tallos'],
      ['Con papel', 'Clientes que la piden', 'Según la orden'],
      ['Corrugada', 'Ramo cuadrado y con tarjeta', 'Según la orden'],
    ] },
    { tipo: 'tarjetas', estilo: 'tres', items: [
      ['Etiqueta del bonchador', 'Es tu cédula en la posco: identifica cada ramo con su código de barras. La letra dice el grado de la flor (A 40, B 50, C 60, D 70).', 'fa-id-badge'],
      ['Ojo con la letra', 'Si usas flor grado 60 para un ramo de grado 50, la etiqueta lleva C: la letra es la del grado de la flor.', 'fa-triangle-exclamation'],
      ['Cliente 1-800', 'Lámina sujeta con cinta, código del bonchador abajo y lámina a 4 cm de la flor (todos los demás van a 6 cm).', 'fa-star'],
    ] },
    { tipo: 'lamina', pag: 23, t: 'Una lámina para cada cliente' },
  ] },

  /* ===================== 4 · SANIDAD Y FRÍO ===================== */
  { id: 'p-plagas', cap: 'sanidad', t: '¿Las flores se enferman?', sub: 'Plagas y enfermedades', bloques: [
    { tipo: 'lead', txt: 'Así como un perro tiene pulgas o un niño piojos, las flores tienen sus bichos. Los controles se hacen en el cultivo: en la posco decidimos qué se exporta y qué no. Los doctores están en el campo; nosotros embellecemos y alistamos la flor para su viaje.' },
    { tipo: 'tarjetas', estilo: 'dos', items: [
      ['Plaga', 'Un organismo que ataca la planta y se alimenta de ella: ácaros, trips, áfidos, minador, cogollero, babosa, psílidos.', 'fa-bug'],
      ['Enfermedad', 'La causa un hongo, una bacteria o un virus: botrytis, mildeo velloso, mildeo polvoso, royas y otras.', 'fa-flask'],
    ] },
    { tipo: 'tabla', cab: ['Qué ves', 'Qué es', 'Qué hago'], filas: [
      ['Hojas amarillas por encima, rastro rojo o naranja en el envés', 'Ácaros (arañas diminutas rojas)', 'Flor nacional'],
      ['Pétalos arrugados y comidos desde arriba', 'Trips (casi invisibles, marrón o negro)', 'Flor nacional de inmediato y avisar al jefe'],
      ['Manchas morado-marrón en tallo u hojas', 'Mildeo velloso', 'Si se quita con el corte o retirando máximo 2 foliolos, se maquilla; en el pedúnculo: nacional'],
      ['Polvo blanco que arruga y opaca las hojas', 'Mildeo polvoso', 'Igual que el velloso'],
      ['Círculo rojo con centro blanco, o ampolla en el pétalo; luego pétalo café y blando', 'Botrytis (el hongo más común y grave)', 'Nunca se maquilla ni se despetala: flor nacional'],
    ] },
    { tipo: 'margen', txt: 'La botrytis es como la gripa con un analgésico: aunque quites el pétalo que se ve mal, el hongo ya vive en la flor y sigue avanzando.' },
    { tipo: 'regla', txt: 'Plaga cuarentenaria (ícono rojo en las láminas): si se detecta, el envío puede ser rechazado. Ante la duda, avisa a tu supervisor.' },
    { tipo: 'practica', id: 'plagas', t: '¿Plaga o enfermedad? ¿Qué hago?' },
    { tipo: 'lamina', pag: 25, t: 'Plagas' }, { tipo: 'lamina', pag: 26, t: 'Enfermedades' },
  ] },
  { id: 'p-frio', cap: 'sanidad', t: 'La flor sigue viva', sub: 'Frío, agua y cuidado: lo que dice la ciencia', bloques: [
    { tipo: 'lead', txt: 'Una flor cortada sigue respirando y gastando sus reservas. Todo lo que hacemos en la posco busca una cosa: que le dure lo más posible al cliente.' },
    { tipo: 'ilus', id: 'termometro' },
    { tipo: 'datos', items: [
      ['0–1 °C', 'temperatura recomendada para guardar rosas en frío', 'f4'],
      ['× 3', 'se multiplica la respiración de la rosa por cada 10 °C que sube la temperatura', 'f5'],
      ['hasta 50 %', 'menos vida en florero si se hidrata con solución reutilizada y sucia', 'f6'],
    ] },
    { tipo: 'sabias', txt: 'El «cuello doblado» (bent neck) pasa cuando el agua no alcanza a subir hasta la cabeza: aire o bacterias tapan los conductos del tallo y el pedúnculo, que es la parte más débil, se dobla.', fuente: 'f7' },
    { tipo: 'sabias', txt: 'La botrytis necesita agua libre sobre los pétalos para infectar. Evitar que se forme condensación (gotitas) al enfriar las flores ayuda a prevenirla.', fuente: 'f4' },
    { tipo: 'asi', si: ['Flor al frío rápido y con temperatura estable.', 'Solución de hidratación limpia.', 'Manipular con cuidado: cada golpe se nota después.'], no: ['Flor esperando al calor en la mesa.', 'Reutilizar agua sucia.', 'Pétalos mojados que entran a la caja.'] },
  ] },

  /* ===================== 5 · CALIDAD Y TRAZABILIDAD ===================== */
  { id: 'p-calidad', cap: 'calidad', t: '¡Primero la calidad!', sub: 'Mejor prevenir que lamentar', bloques: [
    { tipo: 'lead', txt: 'Los ramos más bonitos de la góndola son los que tienen el punto de corte adecuado, las flores alineadas, el follaje vivo y una presentación impecable: esos son los que se venden primero.' },
    { tipo: 'tarjetas', estilo: 'problemas', items: [
      ['Ramo desalineado', 'Alinea las cabezas por la base; la que no corresponda sale del ramo. Lámina firme, sin apretar de más.', 'fa-bars'],
      ['Tamaños de cabeza variados', 'El cliente paga por tamaño de cabeza: tamaños distintos le hacen perder la confianza.', 'fa-up-right-and-down-left-from-center'],
      ['Tallos cortos', '¡Ojo con los ramos cojos! Revisa las medidas en la regleta de boncheo mientras armas.', 'fa-up-down'],
      ['Cantidad equivocada', 'Nadie quiere pagar por algo incompleto: concentración al contar.', 'fa-calculator'],
      ['Aperturas distintas', 'Flores gemelas: el espejo de la mesa ayuda a verlo. El bonchador es el último filtro.', 'fa-eye'],
      ['Pétalos negros', 'Opacan el ramo y el cliente los odia, como un pan quemado.', 'fa-fire'],
      ['Presentación del ramo', 'Míralo «con ojos de fiesta» de arriba abajo: follaje, espinas, cabezas y apertura.', 'fa-star'],
    ] },
    { tipo: 'checklist', id: 'clasificar', t: 'Si vas a clasificar', items: ['Cantidad de tallos correcta', 'Flor bien acomodada en la espina, cabeza sobre cabeza', 'Reviso tallo a tallo: grado, punto de corte y torceduras', 'Uso las reglas de tamaño de cabeza y longitud', 'Concentración: sin distracciones', 'Manipulo la flor con cuidado (no acumulo demasiada)'] },
    { tipo: 'checklist', id: 'bonchar', t: 'Si vas a bonchar', items: ['Valido qué lámina usar antes de empezar', 'Cantidad de tallos según la receta', 'Cabezas alineadas por la base', 'Lámina a 6 cm (4 cm en 1-800), ni muy apretada ni suelta', 'Reviso el ramo en el espejo', 'Desespine y deshoje según el tipo de ramo', 'Etiqueta correcta: serial, grado y mesa'] },
    { tipo: 'tarjetas', estilo: 'cuatro', items: [
      ['Formación', 'Sé cómo se hace.', 'fa-graduation-cap'], ['Aseguramiento', 'Reviso mi propio trabajo.', 'fa-clipboard-check'],
      ['Acompañamiento', 'Pido ayuda cuando dudo.', 'fa-people-arrows'], ['Reconocimiento', 'Celebro el trabajo bien hecho.', 'fa-medal'],
    ] },
    { tipo: 'margen', txt: 'Programa Meteoro: capacitaciones, aseguramientos y acompañamientos para que cada ramo sea de los más hermosos de la exhibición. Los aseguradores Meteoro te ayudan a salir de dudas.' },
  ] },
  { id: 'p-etiquetas', cap: 'calidad', t: 'La etiqueta cuenta la historia', sub: 'Trazabilidad', bloques: [
    { tipo: 'p', txt: 'La etiqueta de boncheo dice dónde se armó el ramo (sede), su grado (letra), la mesa de boncheo y el serial. La primera letra del serial dice para qué es el ramo: P producción, R reproceso, D dump, C compra. La etiqueta de control de la ejecución lleva la orden, la receta, los tallos por ramo, los ramos por etiqueta (RxE) y la longitud.' },
    { tipo: 'practica', id: 'etiqueta', t: 'Lee la etiqueta' },
    { tipo: 'lamina', pag: 35, t: 'Etiqueta de boncheo' }, { tipo: 'lamina', pag: 36, t: 'Etiqueta de control de la ejecución' },
  ] },

  /* ===================== 6 · REPASO ===================== */
  { id: 'p-oro', cap: 'repaso', t: 'Las 10 reglas de oro', sub: 'Si recuerdas solo diez cosas, que sean estas', bloques: [{ tipo: 'oro' }] },
  { id: 'p-eval', cap: 'repaso', t: 'Pon a prueba lo aprendido', sub: 'Evaluación final', bloques: [{ tipo: 'evaluacion' }] },
  { id: 'p-fuentes', cap: 'repaso', t: 'De dónde sale esta cartilla', sub: 'Fuentes', bloques: [{ tipo: 'fuentes' }] },
];

export const FUENTES = {
  f1: ['Colombia Cut Flower Industry Report (USDA FAS, vía APEDA, 2026)', 'https://agriexchange.apeda.gov.in/MarketReport/06083050820263259461138.pdf'],
  f2: ['Flowers of Colombia · Floral Daily', 'https://www.floraldaily.com/article/9810424/colombian-flowers-will-be-there-to-celebrate-valentine-s-day-despite-the-current-challenges'],
  f3: ['La Nación (EFE), feb. 2025', 'https://www.lanacion.com.py/mundo/2025/02/12/colombia-exporta-900-millones-de-flores-por-san-valentin/'],
  f4: ['UC Davis Postharvest Center · Rose', 'https://postharvest.ucdavis.edu/node/9386'],
  f5: ['ISHS · Sustainable postharvest temperature and disease management of roses', 'https://ishs.org/ishs-article/1461_18/'],
  f6: ['University of Florida · Rose care and handling', 'https://hortscans.ces.ncsu.edu/uploads/b/e/best_pra_51cb203616825.pdf'],
  f7: ['Lear et al. 2022 · Frontiers in Plant Science (Peduncle necking in Rosa hybrida)', 'https://www.frontiersin.org/articles/10.3389/fpls.2022.874590/full'],
};
export const FUENTES_BASE = ['Manual de Poscosecha · Ruta de aprendizaje (Falcon Farms), 39 páginas', 'Los 10 dojos en audio de la Ruta de aprendizaje (pasados a texto)'];

/* ---------------- notas, sellos y avance del cuaderno (en este dispositivo) ---------------- */
const LLAVE = 'tm_cuaderno_v1';
export function leerCuaderno() { try { return JSON.parse(localStorage.getItem(LLAVE) || '{}') || {}; } catch { return {}; } }
export function guardarCuaderno(cambio) {
  const c = { ...leerCuaderno(), ...cambio };
  try { localStorage.setItem(LLAVE, JSON.stringify(c)); } catch { /* sin almacenamiento */ }
  return c;
}
