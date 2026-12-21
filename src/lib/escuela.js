/**
 * v1.62.1 · DOJOS (Formación → «Dojos»; antes «Escuela de poscosecha», v1.61). Sello por dojo completado (color del capítulo),
 * banco de errores, meta diaria, audio original de cada dojo, tablero del formador y certificado con código único.
 * v1.61.0 · (base) ESCUELA DE POSCOSECHA. Camino de lecciones cortas (estilo Duolingo: una sola ruta, repasos
 * intercalados, cofre por unidad) con aprender haciendo (estilo Brilliant: retos que responden y dejan volver a intentar).
 * Identidad visual = la del Manual de Poscosecha: Anton + Poppins, franja de rosas teñida por capítulo, mascota, madera blanca,
 * fotos reales del manual (public/formacion/escuela/fotos/pXX_NNNN.webp = página XX del manual).
 * Contenido: manual + dojos en audio + datos investigados (lib/cuaderno.js → FUENTES). Si audio y manual no coinciden, manda el manual.
 *
 * Tarjetas (tipo):
 *  idea {k, t, txt, foto?, fotos?, ilus?}      · dato {n, t, fuente}           · comparar {t, a:[foto,txt], b:[foto,txt], txt?}
 *  opcion {q, o:[txt|{foto,txt}], r, por, foto?} · vf {q, r:bool, por, foto?}  · ordenar {q, items:[...] (en orden)}
 *  regleta {}  · grado {rondas}  · torcedura {rondas}  · etiqueta {campo}  · ilus {id, t, txt}  · lista {t, items:[[t,d]]}
 *  checklist {t, items}  · flip {items:[[t,d]]}
 */
export const E = '/formacion/escuela/';
export const foto = f => `${E}fotos/${f}.webp`;

export const UNIDADES = [
  { id: 'intro', n: 0, t: 'Bienvenida', sub: 'El viaje de una rosa', c: '#E8553A', tema: 'induccion', mantra: 'Siempre debemos cumplir la promesa al cliente' },
  { id: 'u1', n: 1, t: 'Del cultivo al cliente', sub: 'La posco y su idioma', c: '#E0368F', tema: 'induccion', mantra: 'Hablar el mismo idioma evita errores' },
  { id: 'u2', n: 2, t: 'Conocer la flor', sub: 'Cabeza, punto, tallo y grados', c: '#3FA535', tema: 'nacional', mantra: 'El parámetro menor manda' },
  { id: 'u3', n: 3, t: 'Armar el ramo', sub: 'Ramos, limpieza y láminas', c: '#2F6DB5', tema: 'presentar', mantra: 'Una lámina para cada cliente' },
  { id: 'u4', n: 4, t: 'Sanidad y frío', sub: 'Plagas, enfermedades y cuidado', c: '#7B4FA3', tema: 'comprobar', mantra: 'Las flores también se enferman' },
  { id: 'u5', n: 5, t: 'Calidad y trazabilidad', sub: 'Prevenir y leer la etiqueta', c: '#1FB5B5', tema: 'comprobar', mantra: '¡Mejor prevenir que lamentar!' },
  { id: 'repaso', n: 6, t: 'Repaso final', sub: 'Reglas de oro y evaluación', c: '#EE8A1D', tema: 'evaluacion', mantra: 'Cumplimos la promesa al cliente' },
];
export const UNIDAD = Object.fromEntries(UNIDADES.map(u => [u.id, u]));
export const META_DIA = 30; // puntos por día
export const franja = id => `${E}rosas_${id}.webp`;

/* ============================== LECCIONES ============================== */
export const LECCIONES = [
  /* ---------- Bienvenida ---------- */
  { id: 'l01', u: 'intro', t: 'El viaje de una rosa', icono: 'fa-route', min: 3, tarjetas: [
    { tipo: 'idea', k: 'Bienvenida', t: 'Cada rosa que pasa por tus manos viaja miles de kilómetros.', txt: 'Lo que haces en tu mesa decide si llega como una promesa cumplida… o como un reclamo.', foto: 'p06_0123' },
    { tipo: 'ilus', id: 'viaje', t: 'Del cultivo al cliente', txt: 'Toca cada estación del viaje.' },
    { tipo: 'dato', n: '≈ 60 %', t: 'de las flores que se venden en Estados Unidos salen de Colombia.', fuente: 'f1' },
    { tipo: 'vf', q: 'La flor viaja en barco hasta Estados Unidos.', r: false, por: 'Viaja en caja, por avión, hasta Miami. El 92 % de las flores colombianas viaja en avión.', foto: 'p05_0093' },
    { tipo: 'idea', k: 'Lo esencial', t: 'En el supermercado, la primera impresión es la que vende.', txt: 'Las flores se exhiben junto a los productos frescos, ordenadas por color y tamaño: ahí se nota la calidad.', foto: 'p01_0005' },
    { tipo: 'ordenar', q: 'Ordena el camino de la flor:', items: ['Cultivo', 'Clasificación', 'Boncheo', 'Empaque', 'Avión a Miami'] },
  ] },
  /* ---------- Unidad 1 ---------- */
  { id: 'l02', u: 'u1', t: '¿Qué hacemos en la posco?', icono: 'fa-warehouse', min: 3, tarjetas: [
    { tipo: 'idea', k: 'Siete estaciones', t: 'Recepción, clasificación, boncheo, encapuche, hidratación y surtido, empaque y despacho.', fotos: ['p06_0147', 'p06_0149', 'p06_0151', 'p06_0153'] },
    { tipo: 'opcion', q: '¿En qué estación se arma el ramo según la receta y la lámina?', o: ['Recepción', 'Boncheo', 'Despacho', 'Hidratación'], r: 1, por: 'Boncheo viene de «bunch»: armar el ramo.' },
    { tipo: 'opcion', q: '¿Cuál foto muestra la clasificación?', o: [{ foto: 'p06_0147', txt: 'A' }, { foto: 'p06_0153', txt: 'B' }, { foto: 'p06_0151', txt: 'C' }], r: 0, por: 'En clasificación se mide tallo a tallo: cabeza, longitud, calibre, punto de corte y torceduras.' },
    { tipo: 'vf', q: 'Nuestros clientes son mayoristas, supermercados y tiendas por internet.', r: true, por: 'Desde Miami la flor llega a mayoristas, supermercados y e-commerce.', foto: 'p04_0034' },
  ] },
  { id: 'l03', u: 'u1', t: 'Hablamos el mismo idioma', icono: 'fa-book-open', min: 3, tarjetas: [
    { tipo: 'idea', k: 'Lo esencial', t: 'Hablar el mismo idioma evita errores.', txt: 'Voltea las tarjetas: son las palabras que vas a escuchar desde el primer día.' },
    { tipo: 'flip', items: [['Grado', '40, 50, 60 o 70: según tamaño de cabeza, calibre y longitud.'], ['Calibre', 'Grosor del tallo: 2 para 40 y 50; 3 para 60 y 70.'], ['Punto de corte', 'Qué tan abierta está la flor: 1, 2 o 3.'], ['Receta', 'Lo que lleva el ramo: flor, color y tallos.'], ['Lámina', 'La funda que viste el ramo.'], ['Flor nacional', 'La que no se exporta.']] },
    { tipo: 'opcion', q: '¿Qué es la «receta» de un ramo?', o: ['El precio del ramo', 'Lo que lleva el ramo: flor, color y tallos', 'La lista de clientes'], r: 1, por: 'La receta aparece en la etiqueta y dice exactamente qué lleva el ramo.' },
    { tipo: 'opcion', q: '¿Qué cliente pide la lámina a 4 cm de la cabeza?', o: ['Todos', '1-800', 'Ninguno'], r: 1, por: '1-800 tiene excepciones: lámina a 4 cm, con cinta y el código del bonchador abajo.' },
  ] },
  /* ---------- Unidad 2 ---------- */
  { id: 'l04', u: 'u2', t: 'La cabeza', icono: 'fa-seedling', min: 4, tarjetas: [
    { tipo: 'idea', k: 'Esto de ser flor es así', t: 'La cabeza tiene pétalos, sépalos y cáliz.', txt: 'Los pétalos dan el color; los sépalos son hojitas verdes que protegen los pétalos; el cáliz es la base de la flor.', foto: 'p10_0253' },
    { tipo: 'ilus', id: 'anatomia', t: 'Las partes de la rosa', txt: 'Toca los números.' },
    { tipo: 'idea', k: 'Piensa en esto', t: 'Nadie paga un televisor de 70 pulgadas para recibir uno de 40.', txt: 'El cliente paga por el tamaño de cabeza que pidió.', foto: 'p10_0281' },
    { tipo: 'opcion', q: 'Con la regleta de cabeza, ¿qué se mide?', o: ['El ancho de la cabeza', 'La altura, desde la base hasta la punta de los pétalos', 'El número de pétalos'], r: 1, por: 'La base de la flor va en el borde de la regleta y se mide la altura, no el ancho.' },
    { tipo: 'regleta' },
  ] },
  { id: 'l05', u: 'u2', t: 'El punto es la clave', icono: 'fa-eye', min: 4, tarjetas: [
    { tipo: 'idea', k: '¿Qué regalamos?', t: 'Cuando regalamos flores, entregamos sentimientos.', txt: 'Por eso deben llegar frescas, de color vivo y hermosas: el punto de corte hace que la flor le dure al cliente.', foto: 'p06_0163' },
    { tipo: 'comparar', t: 'Punto 1 y punto 3', a: ['p11_0343', 'Punto 1: más cerrado y más oscuro'], b: ['p11_0349', 'Punto 3: más abierto y caracol amplio'] },
    { tipo: 'ilus', id: 'apertura', t: 'Abre la rosa', txt: 'Mira cómo cambian el color, el tamaño y el caracol.' },
    { tipo: 'opcion', q: 'Una variedad que abre muy rápido se corta en…', o: ['Punto 1', 'Punto 2', 'Punto 3'], r: 0, por: 'En punto 1 empieza a abrir cuando llega al cliente y le dura más en el florero.' },
    { tipo: 'vf', q: 'Una flor cortada muy cerrada puede quedar «dormida» y no abrir.', r: true, por: 'Y una cortada muy abierta llega sin color y dura poco.' },
  ] },
  { id: 'l06', u: 'u2', t: 'El tallo', icono: 'fa-up-down', min: 4, tarjetas: [
    { tipo: 'idea', k: 'Cinco puntos clave', t: 'Longitud, calibre, consistencia, deshoje y desespine, y torceduras.', foto: 'p12_0445' },
    { tipo: 'ilus', id: 'tallo', t: 'Los tercios del tallo', txt: 'Toca cada tercio.' },
    { tipo: 'idea', k: 'Consistencia', t: 'Toma el tallo del extremo y ponlo horizontal.', txt: 'Si sigue recto es consistente; si se dobla, no.', foto: 'p12_0425' },
    { tipo: 'opcion', q: 'En la regleta, ¿qué color es el grado 60?', o: ['Verde', 'Rojo', 'Azul', 'Amarillo'], r: 2, por: 'Verde 40, rojo 50, azul 60 y amarillo 70.', foto: 'p12_0421' },
    { tipo: 'opcion', q: 'Un tallo de calibre 1…', o: ['Es grado 40', 'No se exporta: es flor nacional', 'Se clasifica por la cabeza'], r: 1, por: 'Calibre 2 para 40 y 50, calibre 3 para 60 y 70. El 1 no se exporta.' },
  ] },
  { id: 'l07', u: 'u2', t: 'Nuestra promesa: los grados', icono: 'fa-ranking-star', min: 5, tarjetas: [
    { tipo: 'idea', k: 'Lo esencial', t: 'El parámetro menor manda.', txt: 'Se miden cabeza, longitud y calibre, y el más bajo dice el grado.', fotos: ['p13_0453', 'p13_0467', 'p13_0477'] },
    { tipo: 'lista', t: 'Los cuatro grados', items: [['40', 'Cabeza 4.5 cm · calibre 2 · 40 cm · verde'], ['50', 'Cabeza 4.7 cm · calibre 2 · 50 cm · rojo'], ['60', 'Cabeza 5.0 cm · calibre 3 · 60 cm · azul'], ['70', 'Cabeza 5.2 cm · calibre 3 · 70 cm · amarillo']] },
    { tipo: 'opcion', q: 'Cabeza de 5.2 cm, pero tallo de 50 cm. ¿Qué grado es?', o: ['40', '50', '60', '70'], r: 1, por: 'Manda la longitud: grado 50.' },
    { tipo: 'grado', rondas: 3 },
  ] },
  { id: 'l08', u: 'u2', t: 'Árbol que nace torcido', icono: 'fa-arrows-left-right', min: 4, tarjetas: [
    { tipo: 'idea', k: 'La ley de la carretera', t: '«Si se sale, no pasa».', txt: 'En el tercio superior una torcedura no pasa. En el medio y el inferior, la guillotina la endereza. La doble torcedura nunca pasa.', fotos: ['p15_0624', 'p15_0668', 'p15_0774'] },
    { tipo: 'torcedura', rondas: 4 },
  ] },
  { id: 'l09', u: 'u2', t: 'Un color para cada flor', icono: 'fa-palette', min: 3, tarjetas: [
    { tipo: 'idea', k: 'Ocasiones', t: 'Rojo para San Valentín, rosados para el Día de la Madre, naranjas para Halloween.', txt: 'Las variedades se agrupan en grupos color con siglas en inglés, porque el mercado es norteamericano.', fotos: ['p10_0291', 'p11_0359', 'p11_0370'] },
    { tipo: 'ilus', id: 'colores', t: 'Los grupos color', txt: '' },
    { tipo: 'opcion', q: '¿Qué significa «PK»?', o: ['Durazno', 'Rosado (pink)', 'Púrpura'], r: 1, por: 'Pink = rosado. DP = dark pink, rosado oscuro.' },
    { tipo: 'opcion', q: 'Para Halloween se piden sobre todo rosas…', foto: 'p11_0370', o: ['Blancas', 'Naranjas', 'Lavanda'], r: 1, por: 'Naranjas para Halloween; verdes, blancas y rojas para Navidad.' },
  ] },
  { id: 'r02', u: 'u2', t: 'Repaso de la unidad', icono: 'fa-rotate', min: 3, repaso: ['l04', 'l05', 'l06', 'l07', 'l08', 'l09'] },
  /* ---------- Unidad 3 ---------- */
  { id: 'l10', u: 'u3', t: 'Tipos de ramos', icono: 'fa-layer-group', min: 4, tarjetas: [
    { tipo: 'idea', k: 'Lo esencial', t: 'El grado clasificado se mantiene al armar el ramo.', txt: 'Si piden un ramo 60, se usa flor clasificada como 60.', fotos: ['p18_1018', 'p19_1048', 'p19_1044'] },
    { tipo: 'lista', t: 'Cuatro tipos', items: [['Bulk', '25 tallos en dos pisos, lámina con logo. Deshoje en el tercio inferior. Código: dígito 1–4.'], ['Consumer (CB)', 'Solo rosas. Sin espinas, deshoje 50 %. Código: R.'], ['Bouquet (BQ)', 'Rosas con otras flores. Sin espinas, deshoje 50 %. Código: B.'], ['Arreglo', 'Directo a florero, poco follaje. Código: A.']] },
    { tipo: 'opcion', q: '¿Cuál es un Bouquet?', o: [{ foto: 'p18_1018', txt: 'A' }, { foto: 'p19_1044', txt: 'B' }, { foto: 'p19_1048', txt: 'C' }], r: 1, por: 'El Bouquet combina la rosa con otras flores.' },
    { tipo: 'opcion', q: '¿Qué ramo es «R5DA»?', o: ['Bouquet grado 50, 12 tallos, rosa roja', 'Consumer grado 50, 12 tallos, rosa roja', 'Bulk grado 50'], r: 1, por: 'R = Consumer · 5 = grado 50 · D = 12 tallos · A = rosa roja.' },
  ] },
  { id: 'l11', u: 'u3', t: 'No solo somos rosas', icono: 'fa-leaf', min: 3, tarjetas: [
    { tipo: 'idea', k: 'El bouquet', t: 'Otras flores llenan espacios, dan color y le dan forma al ramo.', txt: 'Como cuando escogemos aretes o zapatos para vernos mejor.', foto: 'p19_1044' },
    { tipo: 'lista', t: 'Las familias del bouquet', items: [['Flor principal', 'La rosa; también hortensias, lirios y stock.'], ['Complementarias', 'Astromelias, claveles, pompones, mini clavel.'], ['Fillers', 'Florecitas que dan volumen: aster, gypsophila, solidago, statice.'], ['Verdes', 'Cortos (cocculus, viburnum) y largos (eucalipto, ruscus, liriope).']] },
    { tipo: 'vf', q: 'Todas las flores del bouquet van a la misma altura que la rosa.', r: false, por: 'Unas van más arriba o más abajo: la receta y tu líder dicen la altura de cada una.' },
  ] },
  { id: 'l12', u: 'u3', t: '¡No se pinche el dedo!', icono: 'fa-scissors', min: 4, tarjetas: [
    { tipo: 'idea', k: 'Desespine', t: 'Un solo tallo a la vez en la desespinadora.', txt: 'Con más se maltratan y quedan espinas y hojas. Gíralo al sacarlo; si la espina se despuntó, está bien.', foto: 'p21_1194' },
    { tipo: 'opcion', q: 'Si al limpiarlo el tallo queda sin hojas…', o: ['Se exporta igual', 'Pasa a flor nacional', 'Se manda en Bulk'], r: 1, por: 'Los tallos «peladitos» pasan a nacional. En bouquet, deja al menos tres hojas verdaderas.' },
    { tipo: 'vf', q: 'Si la desespinadora falla, la arreglo yo mismo.', r: false, por: 'Avisa a tu jefe inmediato: hay personas capacitadas para revisarla.' },
    { tipo: 'idea', k: 'Despetale', t: 'Máximo 3 pétalos.', txt: 'Los externos se llaman pétalos de guarda. Más de tres es sobre-despetalado y la flor pierde su punto de corte.', foto: 'p10_0287' },
    { tipo: 'opcion', q: '¿Cuántos pétalos como máximo se retiran?', o: ['1', '3', '5'], r: 1, por: 'Máximo 3 pétalos.' },
  ] },
  { id: 'l13', u: 'u3', t: 'Vestimos ramos a la medida', icono: 'fa-gift', min: 4, tarjetas: [
    { tipo: 'comparar', t: 'Como nuestra ropa', a: ['p23_1271', 'Muy apretada: maltrata las cabezas'], b: ['p23_1289', 'De su talla: firme, sin apretar'], txt: 'La lámina debe ser de la talla del ramo. Mira qué lámina usar antes de empezar.' },
    { tipo: 'ilus', id: 'distancia', t: '6 cm de la cabeza', txt: 'Cambia de cliente.' },
    { tipo: 'opcion', q: 'Usas flor grado 60 para un ramo de grado 50. ¿Qué letra lleva tu etiqueta?', o: ['A', 'B', 'C', 'D'], r: 2, por: 'La letra es la del grado de la flor: C = 60.' },
    { tipo: 'vf', q: 'La lámina con logo es para los ramos Bulk.', r: true, por: 'Consumer y la mayoría de bouquets usan lámina transparente.' },
  ] },
  { id: 'r03', u: 'u3', t: 'Repaso de la unidad', icono: 'fa-rotate', min: 3, repaso: ['l10', 'l11', 'l12', 'l13'] },
  /* ---------- Unidad 4 ---------- */
  { id: 'l14', u: 'u4', t: 'Plagas', icono: 'fa-bug', min: 4, tarjetas: [
    { tipo: 'idea', k: '¿Las flores se enferman?', t: 'Sí: como un niño con piojos o alguien con gripa.', txt: 'Los controles se hacen en el cultivo; en la posco decidimos qué se exporta y qué no.', foto: 'p25_1330' },
    { tipo: 'comparar', t: 'Ácaros', a: ['p25_1338', 'Arañas diminutas rojas'], b: ['p25_1340', 'Hojas amarillas por encima'], txt: 'Viven en el envés de las hojas. La flor pasa a nacional.' },
    { tipo: 'comparar', t: 'Trips', a: ['p25_1344', 'Casi invisibles, marrón o negro'], b: ['p25_1346', 'Pétalos arrugados y comidos'], txt: 'La flor pasa a nacional de inmediato y hay que avisar al jefe.' },
    { tipo: 'opcion', q: '¿Cuál es un trips?', o: [{ foto: 'p25_1338', txt: 'A' }, { foto: 'p25_1344', txt: 'B' }, { foto: 'p29_1458', txt: 'C' }], r: 1, por: 'A es un ácaro y C son áfidos.' },
    { tipo: 'opcion', q: 'Encuentras daño de trips. ¿Qué haces?', o: ['Despetalo y exporto', 'Flor nacional y aviso al jefe', 'La mando en bouquet'], r: 1, por: 'Flor nacional de inmediato y aviso al jefe inmediato.' },
  ] },
  { id: 'l15', u: 'u4', t: 'Enfermedades', icono: 'fa-flask', min: 4, tarjetas: [
    { tipo: 'idea', k: 'Botrytis', t: 'El hongo más común y grave.', txt: 'Empieza como un círculo rojo con centro blanco; luego el pétalo se pone café y blando. Como el moho del pan: aunque quites lo que se ve, ya está adentro.', foto: 'p25_1350' },
    { tipo: 'vf', q: 'Una flor con botrytis se puede maquillar quitando el pétalo dañado.', r: false, por: 'Por ningún motivo: el hongo sigue avanzando. Pasa a nacional.' },
    { tipo: 'idea', k: 'Mildeos', t: 'Velloso: manchas morado-marrón. Polvoso: polvo blanco.', txt: 'Si se quita con el corte o retirando máximo 2 foliolos, se maquilla. Si está en el pedúnculo o en todas las hojas: nacional.', foto: 'p31_1519' },
    { tipo: 'opcion', q: 'Mildeo velloso en el pedúnculo…', o: ['Se maquilla', 'Pasa a flor nacional', 'No importa'], r: 1, por: 'En el pedúnculo, la flor pasa a nacional.' },
  ] },
  { id: 'l16', u: 'u4', t: 'La flor sigue viva', icono: 'fa-cloud', min: 4, tarjetas: [
    { tipo: 'idea', k: 'Ciencia de la posco', t: 'Una flor cortada sigue respirando y gastando sus reservas.', txt: 'Todo lo que hacemos busca que le dure lo más posible al cliente.', foto: 'p06_0151' },
    { tipo: 'ilus', id: 'termometro', t: 'El termómetro de la flor', txt: 'Sube la temperatura.' },
    { tipo: 'dato', n: '0–1 °C', t: 'es la temperatura recomendada para guardar rosas en frío.', fuente: 'f4' },
    { tipo: 'vf', q: 'Las gotas de agua sobre los pétalos ayudan a que la botrytis no aparezca.', r: false, por: 'Al revés: la botrytis necesita agua libre para infectar. Hay que evitar la condensación.' },
    { tipo: 'opcion', q: '¿Por qué se dobla el «cuello» de la rosa (bent neck)?', o: ['Por exceso de frío', 'Porque el agua no alcanza a subir hasta la cabeza', 'Por la lámina'], r: 1, por: 'Aire o bacterias tapan los conductos del tallo y el pedúnculo, la parte más débil, se dobla.' },
  ] },
  { id: 'r04', u: 'u4', t: 'Repaso de la unidad', icono: 'fa-rotate', min: 3, repaso: ['l14', 'l15', 'l16'] },
  /* ---------- Unidad 5 ---------- */
  { id: 'l17', u: 'u5', t: '¡Primero la calidad!', icono: 'fa-star', min: 4, tarjetas: [
    { tipo: 'idea', k: 'No hay nada peor', t: 'Un cliente enojado.', txt: 'Los ramos más bonitos de la góndola se venden primero: punto de corte adecuado, flores alineadas y presentación impecable.', foto: 'p26_1388' },
    { tipo: 'comparar', t: 'Flores gemelas', a: ['p10_0289', 'Iguales, como gemelos'], b: ['p33_1569', 'Aperturas distintas'], txt: 'El espejo de la mesa ayuda a ver si una flor se parece a la otra. El bonchador es el último filtro.' },
    { tipo: 'opcion', q: 'Un «ramo cojo» es un problema de…', foto: 'p33_1587', o: ['Tallos cortos', 'Color', 'Etiqueta'], r: 0, por: 'Revisa las medidas en la regleta de boncheo mientras armas.' },
    { tipo: 'checklist', t: 'Antes de enviar el ramo', items: ['Cantidad de tallos según la receta', 'Cabezas alineadas por la base', 'Lámina a 6 cm, ni apretada ni suelta', 'Lo reviso en el espejo', 'Etiqueta correcta'] },
  ] },
  { id: 'l18', u: 'u5', t: 'La etiqueta cuenta la historia', icono: 'fa-qrcode', min: 4, tarjetas: [
    { tipo: 'idea', k: 'Trazabilidad', t: 'La etiqueta del bonchador es tu cédula en la posco.', txt: 'Sede, grado, mesa de boncheo y serial: con ella se sabe quién armó cada ramo.', foto: 'p35_1724' },
    { tipo: 'etiqueta', campo: 'mesa' },
    { tipo: 'etiqueta', campo: 'serial' },
    { tipo: 'opcion', q: 'El serial empieza con «R». ¿Para qué es ese ramo?', o: ['Producción', 'Reproceso', 'Compra'], r: 1, por: 'P producción, R reproceso, D dump, C compra.' },
    { tipo: 'opcion', q: '¿Qué significa «RxE: 1» en la etiqueta de control?', foto: 'p36_1764', o: ['Ramos por etiqueta', 'Receta por entrega', 'Rosas por empaque'], r: 0, por: 'RxE = ramos por etiqueta.' },
  ] },
  { id: 'r05', u: 'u5', t: 'Repaso de la unidad', icono: 'fa-rotate', min: 3, repaso: ['l17', 'l18'] },
  /* ---------- Repaso final ---------- */
  { id: 'l19', u: 'repaso', t: 'Las 10 reglas de oro', icono: 'fa-medal', min: 3, tarjetas: [
    { tipo: 'oro' },
    { tipo: 'vf', q: 'Torcedura en el tercio medio: no pasa.', r: false, por: 'En el tercio medio la guillotina la endereza: pasa. En el superior, no.' },
    { tipo: 'vf', q: 'Despetale: máximo 3 pétalos.', r: true, por: 'Más es sobre-despetalado.' },
  ] },
  { id: 'eval', u: 'repaso', t: 'Evaluación final', icono: 'fa-graduation-cap', min: 8, evaluacion: true },
];
export const LECCION = Object.fromEntries(LECCIONES.map(l => [l.id, l]));

/** Repaso: mezcla las preguntas (opción y verdadero/falso) de las lecciones indicadas. */
export function tarjetasDeRepaso(l, n = 6) {
  const todas = l.repaso.flatMap(id => (LECCION[id].tarjetas || []).map((t, i) => ({ ...t, _src: { l: id, i } })).filter(t => ['opcion', 'vf'].includes(t.tipo)));
  return todas.map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
}
/** Tarjetas del banco de errores (preguntas falladas antes, de cualquier lección). */
export function tarjetasDeErrores(errores = []) {
  return errores.map(src => { const t = LECCION[src.l]?.tarjetas?.[src.i]; return t && ['opcion', 'vf', 'ordenar', 'etiqueta'].includes(t.tipo) ? { ...t, _src: src } : null; }).filter(Boolean).slice(0, 10);
}
export const LECCION_ERRORES = { id: 'errores', u: 'repaso', t: 'Mis errores', icono: 'fa-rotate', min: 3 };
/** Dojos (unidades) con todas sus lecciones hechas. */
export function dojosCompletos(hechas = {}) { return UNIDADES.filter(u => LECCIONES.filter(l => l.u === u.id).every(l => hechas[l.id])).map(u => u.id); }
export const esReto = t => ['opcion', 'vf', 'ordenar', 'regleta', 'grado', 'torcedura', 'etiqueta'].includes(t.tipo);

/* ============================== AVANCE ============================== */
const LLAVE = 'tm_escuela_v1';
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function leerEscuela() { try { return JSON.parse(localStorage.getItem(LLAVE) || '{}') || {}; } catch { return {}; } }
function escribir(e) { try { localStorage.setItem(LLAVE, JSON.stringify(e)); } catch { /* sin almacenamiento */ } window.dispatchEvent(new Event('tm-escuela')); return e; }
export function elegirAprendiz(key, nombre) { const e = leerEscuela(); e.actual = key; e.aprendices = { ...(e.aprendices || {}), [key]: { nombre, xp: 0, hechas: {}, dias: [], ...(e.aprendices?.[key] || {}), ...(nombre ? { nombre } : {}) } }; return escribir(e); }
export function aprendiz(e = leerEscuela()) { const k = e.actual || 'libre'; return { key: k, ...(e.aprendices?.[k] || { nombre: 'Práctica libre', xp: 0, hechas: {}, dias: [] }) }; }
export function terminarLeccion(id, { xp, pct, falladas = [], acertadas = [] }) {
  const e = leerEscuela(); const k = e.actual || 'libre';
  const a = { nombre: 'Práctica libre', xp: 0, hechas: {}, dias: [], errores: [], xpDia: {}, ...(e.aprendices?.[k] || {}) };
  const antes = a.hechas[id];
  if (id !== 'errores') a.hechas = { ...a.hechas, [id]: { pct: Math.max(pct, antes?.pct || 0), veces: (antes?.veces || 0) + 1, fecha: hoy() } };
  const clave = s2 => `${s2.l}:${s2.i}`; const fuera = new Set(acertadas.map(clave));
  const err = [...(a.errores || []).filter(x => !fuera.has(clave(x))), ...falladas];
  a.errores = [...new Map(err.map(x => [clave(x), x])).values()].slice(-40);
  a.xpDia = { ...(a.xpDia || {}), [hoy()]: ((a.xpDia || {})[hoy()] || 0) + xp };
  a.xp = (a.xp || 0) + xp; a.dias = [...new Set([...(a.dias || []), hoy()])].slice(-60);
  e.aprendices = { ...(e.aprendices || {}), [k]: a }; escribir(e); return a;
}
/** Días seguidos (hasta hoy o ayer). */
export function racha(dias = []) {
  const s = new Set(dias); let n = 0; const d = new Date();
  if (!s.has(hoy())) d.setDate(d.getDate() - 1);
  for (;;) { const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (!s.has(k)) break; n += 1; d.setDate(d.getDate() - 1); }
  return n;
}
export const xpHoy = a => (a?.xpDia || {})[hoy()] || 0;
export const estrellas = pct => (pct >= 95 ? 3 : pct >= 75 ? 2 : pct > 0 ? 1 : 0);

/* ============================== CERTIFICADO ============================== */
const ALFA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // sin 0/O ni 1/I para que no se confundan al dictarlo
function hash32(txt) { let h = 2166136261; for (const ch of txt) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
/** Código del certificado: TM-DOJ-AAMM-XXXXX-V (año-mes en que terminó, 5 letras únicas y 1 de control). */
export function codigoCertificado(key, nombre, fecha) {
  const [a, m] = String(fecha || '').split('-');
  let h = hash32(`${key}|${nombre}|${fecha}|${Math.random()}`), cuerpo = '';
  for (let k = 0; k < 5; k += 1) { cuerpo += ALFA[h % 32]; h = Math.floor(h / 32); }
  const base = `${(a || '').slice(2)}${m || ''}${cuerpo}`;
  const control = ALFA[[...base].reduce((s2, ch, k) => s2 + ALFA.indexOf(ch) * (k + 1) + ch.charCodeAt(0), 0) % 32];
  return `TM-DOJ-${(a || '').slice(2)}${m || ''}-${cuerpo}-${control}`;
}
/** ¿El código está bien escrito? (revisa la letra de control). */
export function codigoValido(codigo) {
  const m = /^TM-DOJ-(\d{4})-([2-9A-HJ-NP-Z]{5})-([2-9A-HJ-NP-Z])$/.exec(String(codigo || '').toUpperCase().trim());
  if (!m) return false; const base = m[1] + m[2];
  return ALFA[[...base].reduce((s2, ch, k) => s2 + ALFA.indexOf(ch) * (k + 1) + ch.charCodeAt(0), 0) % 32] === m[3];
}
/** Devuelve el certificado del aprendiz actual; lo crea (con su código) la primera vez y luego siempre es el mismo. */
export function certificadoDe(key) {
  const e = leerEscuela(); const a = e.aprendices?.[key]; if (!a) return null;
  if (!a.certificado) {
    const fechas = Object.values(a.hechas || {}).map(h => h.fecha).filter(Boolean).sort();
    const fecha = fechas[fechas.length - 1] || new Date().toISOString().slice(0, 10);
    a.certificado = { codigo: codigoCertificado(key, a.nombre, fecha), fecha, emitido: new Date().toISOString() };
    escribir(e);
  }
  return a.certificado;
}
