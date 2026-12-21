/**
 * v1.65.0 · PRESENTACIÓN «LOS 10 DOJOS DE POSCOSECHA» (Formación → Dojos → Presentación).
 * El contenido de los 10 dojos (de las transcripciones de los antiguos audios) convertido en diapositivas para presentar, leer o descargar en PDF.
 * Cuando el audio y el Manual de Poscosecha no coinciden, manda el manual (despetale: máximo 3 pétalos).
 * Las cifras que el audio no deja claras (longitud total de cada bouquet) no se ponen: las da la orden o el líder.
 *
 * Tipos de diapositiva: portada, indice, cap (apertura del dojo), cita, ideas, ilus (ilustración interactiva), fotos, compara,
 * grados, ejemplos (el chiquito manda), pasos, numeros, pregunta (se revela la respuesta), regla, recuerda, oro, cierre.
 */
import { REGLAS_ORO, GRUPOS_COLOR } from './academia';

export const P = '/formacion/escuela/';
export const fotoP = id => `${P}fotos/${id}.webp`;
const COLORES = ['#E8553A', '#E0368F', '#3FA535', '#2F6DB5', '#7B4FA3', '#1FB5B5', '#EE8A1D', '#E8553A', '#E0368F', '#3FA535'];
const FRANJA = ['u1', 'u1', 'u2', 'u2', 'u3', 'u4', 'u4', 'u4', 'u5', 'repaso'];

const D = [
  { id: 'cabeza', t: 'Esto de ser flor es así: la cabeza', corto: 'La cabeza', foto: 'p10_0253', slides: [
    { tipo: 'cita', txt: 'Nadie quiere pagar por un televisor de 70 pulgadas y recibir uno de 40, ¿verdad?', pie: 'Así mismo, el cliente paga por el tamaño de cabeza que pidió.', foto: 'p10_0281' },
    { tipo: 'ilus', id: 'anatomia', t: 'Tres partes de la cabeza', txt: 'Pétalos: dan el color. Sépalos: hojas verdes que protegen los pétalos desde el botón. Cáliz: la base de la flor.' },
    { tipo: 'ideas', t: 'La cabeza se clasifica por dos claves', items: [
      ['fa-up-down', 'Tamaño', 'Se garantiza con la regleta de tamaño de cabeza: cuatro cuadros de colores, cada uno con su grado.'],
      ['fa-people-arrows', 'Forma', 'Es la apariencia de la flor al abrir sus pétalos: el punto de corte. Separamos formas iguales para que el ramo se vea como gemelos.'],
    ] },
    { tipo: 'ilus', id: 'regleta', t: 'Se mide la altura, no el ancho', txt: 'La base de la flor va en el borde inferior de la regleta y se mide hasta la punta más alta de los pétalos. Si se sale del cuadro, es de la medida siguiente; si queda pequeña, de la anterior.' },
    { tipo: 'recuerda', items: ['Pétalos, sépalos y cáliz.', 'Verde 40 · rojo 50 · azul 60 · amarillo 70.', 'Altura de la cabeza, nunca el ancho.', 'Regleta a la altura de tus ojos.'] },
  ] },
  { id: 'punto', t: 'El punto es la clave: punto de corte', corto: 'Punto de corte', foto: 'p06_0163', slides: [
    { tipo: 'cita', txt: 'Nadie quiere recibir un ramo marchito, una canasta de frutas podridas o unos chocolates viejos.', pie: 'Cuando regalamos flores entregamos sentimientos: deben llegar frescas, de color vivo y hermosas.', foto: 'p06_0163' },
    { tipo: 'numeros', t: 'Tres puntos de apertura', items: [['1', 'El más cerrado'], ['2', 'Caracol con centro definido'], ['3', 'El más abierto']] },
    { tipo: 'ilus', id: 'apertura', t: 'Cómo reconocer cada punto', txt: 'Color: entre más cerrado, más oscuro. Tamaño: cortada en punto 1 queda más pequeña. Caracol: en el 1 solo se ve un circulito; en el 3 el caracol es perfecto y amplio.' },
    { tipo: 'compara', t: 'Punto 1 y punto 3', a: ['p11_0343', 'Punto 1: más cerrado y más oscuro'], b: ['p11_0349', 'Punto 3: más abierto, caracol amplio'] },
    { tipo: 'ideas', t: 'Si se corta en un punto que no es el de la variedad…', items: [
      ['fa-moon', 'Flor dormida', 'Cortada antes de tiempo no madura y no abre bien. Como no se puede poner a correr a un bebé de tres meses.'],
      ['fa-circle-exclamation', 'Cliente decepcionado', 'No le dura en el florero, no ve el verdadero color ni la belleza de la variedad.'],
    ] },
    { tipo: 'pregunta', t: 'Una variedad abre muy rápido. ¿En qué punto se corta?', ops: ['Punto 1', 'Punto 2', 'Punto 3'], r: 0, por: 'En punto 1: así empieza a abrir cuando llega al cliente y le dura más.' },
  ] },
  { id: 'tallo', t: 'Esto de ser flor es así: el tallo', corto: 'El tallo', foto: 'p12_0445', slides: [
    { tipo: 'ilus', id: 'tallo', t: 'Pedúnculo y tres tercios', txt: 'El pedúnculo es el cuello de la flor. El tallo se divide en tres partes imaginarias: tercio superior, medio e inferior.' },
    { tipo: 'grados', t: 'La longitud, en la regleta de clasificación', txt: 'La base de la flor va en el borde superior de la regleta, sobre la carretera punteada.', filas: [['40', '40 a 49 cm'], ['50', '50 a 59 cm'], ['60', '60 a 69 cm'], ['70', '70 cm o más']] },
    { tipo: 'ideas', t: 'Calibre y consistencia', items: [
      ['fa-circle', 'Calibre 1', 'Nacional.'], ['fa-bullseye', 'Calibre 2', 'Para grados 40 y 50.'], ['fa-bullseye', 'Calibre 3', 'Para grados 60 y 70.'],
      ['fa-arrows-left-right', 'Consistencia', 'Toma el tallo del extremo y ponlo horizontal: si sigue recto es consistente; si se dobla, no.'],
    ], foto: 'p12_0425' },
    { tipo: 'fotos', t: '«Si se sale de la carretera, no pasa»', txt: 'Torcedura en el tercio superior o doble torcedura: no pasa. En el medio o el inferior, la guillotina la endereza.', fotos: [['p15_0624', 'Tercio superior'], ['p15_0668', 'Tercio medio'], ['p15_0774', 'Tercio inferior']] },
    { tipo: 'recuerda', items: ['Longitud.', 'Calibre.', 'Consistencia.', 'Torceduras.', 'Deshoje y desespine.'] },
  ] },
  { id: 'grados', t: 'Nuestra promesa: grados de clasificación', corto: 'Grados', foto: 'p13_0453', slides: [
    { tipo: 'cita', txt: 'No solo vendemos flores: entregamos sentimientos.', pie: 'El cliente escoge un grado y espera que le llegue todo lo de ese grado, como quien compra un televisor.', foto: 'p13_0467' },
    { tipo: 'ideas', t: 'Tres parámetros dicen el grado', items: [
      ['fa-up-down', 'Tamaño de cabeza', 'Con la regleta de tamaño de cabeza, a la altura de los ojos.'],
      ['fa-arrows-left-right', 'Longitud del tallo', 'Con la regleta de clasificación: verde 40, rojo 50, azul 60, amarillo 70.'],
      ['fa-bullseye', 'Calibre', 'Mínimo 2 para 40 y 50; mínimo 3 para 60 y 70. Calibre 1 no se exporta.'],
    ] },
    { tipo: 'regla', txt: 'El chiquito manda', sub: 'Se miden los tres y el parámetro menor dice el grado.' },
    { tipo: 'ejemplos', t: 'Tres ejemplos del dojo', items: [
      { cab: 40, lon: 50, cal: 3, g: 40, por: 'cabeza' }, { cab: 60, lon: 60, cal: 2, g: 50, por: 'calibre' }, { cab: 60, lon: 48, cal: 3, g: 40, por: 'longitud' },
    ] },
    { tipo: 'pregunta', t: 'Cabeza 70, longitud 62 y calibre 3. ¿Qué grado es?', ops: ['70', '60', '50'], r: 1, por: 'La longitud (62 cm) es lo menor: grado 60. El chiquito manda.' },
  ] },
  { id: 'color', t: 'Un color para cada flor y las flores del bouquet', corto: 'Color y bouquet', foto: 'p10_0291', slides: [
    { tipo: 'cita', txt: 'En la variedad está el placer.', pie: 'Rojo para San Valentín, rosados para el Día de la Madre, naranjas para Halloween y verdes, blancos y rojos en Navidad.', foto: 'p11_0359' },
    { tipo: 'colores', t: 'Grupo color: siglas en inglés', txt: 'Nuestro mercado es sobre todo norteamericano: por eso RD es red, WH white, YW yellow…' },
    { tipo: 'ideas', t: 'No solo somos rosas: las flores del bouquet', items: [
      ['fa-star', 'Flor principal', 'La rosa; también hortensias, lirios y stock.'],
      ['fa-seedling', 'Complementarias', 'Astromelias, claveles, pompones y mini clavel.'],
      ['fa-sparkles', 'Fillers', 'Dan volumen: aster, gypsophila, solidago y statice.'],
      ['fa-leaf', 'Verdes cortos', 'Hojas grandes que abrazan el ramo por fuera.'],
      ['fa-up-down', 'Verdes largos', 'Dan estructura: eucalipto, ruscus, liriope y pino.'],
    ], foto: 'p19_1044' },
    { tipo: 'ilus', id: 'distancia', t: 'Cada flor a su altura', txt: 'La lámina va a 6 cm de la punta de la rosa. Unas flores van a la altura de la rosa, otras un poco arriba o abajo: la receta y tu líder dicen la altura de cada una.' },
  ] },
  { id: 'ramos', t: 'Tipos de ramos: Bulk, Bouquet y Consumer', corto: 'Tipos de ramos', foto: 'p18_1018', slides: [
    { tipo: 'regla', txt: 'El grado se mantiene', sub: 'Si piden un ramo 60, se usa flor clasificada como 60.' },
    { tipo: 'ideas', t: 'Tres tipos de ramo', items: [
      ['fa-layer-group', 'Bulk', '25 tallos en dos pisos, lámina con logo. Se mide desde la base de la cabeza del piso inferior.'],
      ['fa-gift', 'Bouquet', 'Rosas con otras flores. Longitud total: de punta a punta.'],
      ['fa-seedling', 'Consumer', 'Solo rosas. Longitud total: de punta a punta.'],
    ] },
    { tipo: 'fotos', t: 'Así se ven', txt: 'Usa la regleta de boncheo para verificar las longitudes que pide la orden o tu líder.', fotos: [['p18_1018', 'Bulk'], ['p19_1044', 'Bouquet'], ['p19_1048', 'Consumer']] },
  ] },
  { id: 'limpieza', t: 'Deshoje, desespine y despetale', corto: 'Limpieza', foto: 'p21_1194', slides: [
    { tipo: 'cita', txt: 'A nadie le gusta pincharse: duele, sangra, se puede infectar y da mal genio.', pie: 'Y no hay nada peor que un cliente enojado.', foto: 'p21_1194' },
    { tipo: 'ideas', t: '¿Hasta dónde se limpia?', items: [
      ['fa-layer-group', 'Bulk', 'Lo marcan los triángulos de colores de la regleta de clasificación.'],
      ['fa-gift', 'Bouquet', 'Se limpia el 50 % y quedan al menos tres hojas verdaderas.'],
      ['fa-scissors', 'Ni peladitos ni peludos', 'Un tallo sin hojas pasa a flor nacional.'],
    ] },
    { tipo: 'pasos', t: 'La desespinadora, bien usada', items: ['Un solo tallo a la vez.', 'Hasta la medida del deshoje y gíralo al sacarlo.', 'Si la espina se despuntó, está bien; las que no caen, con el dedo gordo hacia un lado.', 'No lo metas una y otra vez: queda lastimado aunque no se vea.', 'Si la máquina falla, avisa a tu jefe inmediato.'] },
    { tipo: 'regla', txt: 'Despetale: máximo 3 pétalos', sub: 'Solo rosa roja (o de color si tu jefe lo indica). Si con 3 sigue con bordes negros, pasa a nacional. Retira los residuos.', foto: 'p10_0287', nota: 'El manual manda: máximo 3 pétalos.' },
  ] },
  { id: 'lamina', t: 'Una lámina para cada cliente', corto: 'Lámina y etiqueta', foto: 'p23_1289', slides: [
    { tipo: 'compara', t: 'Como nuestra ropa: de la talla del ramo', a: ['p23_1271', 'Muy apretada: maltrata las cabezas'], b: ['p23_1289', 'De su talla: firme, sin apretar'] },
    { tipo: 'ideas', t: 'Dos tipos de lámina', items: [
      ['fa-id-badge', 'Con logo', 'Solo para Bulk. 30 × 90 para grados 60 y 70; 25 × 70 para 40 y 50.'],
      ['fa-square', 'Transparente', 'Bouquet y Consumer. 25 cm de ancho; el largo según los tallos (de 12, de 18 o la pequeña).'],
    ] },
    { tipo: 'ilus', id: 'distancia', t: '6 cm de la flor a la lámina', txt: 'Todos los ramos llevan 6 cm de la punta de la flor al borde de la lámina. Solo 1-800 la pide a 4 cm, con cinta y el código del bonchador abajo.' },
    { tipo: 'pregunta', t: 'La etiqueta del bonchador es tu cédula. Usas flor grado 60 para un ramo 50: ¿qué letra va?', ops: ['B', 'C', 'D'], r: 1, por: 'C: la letra es la del grado de la flor (A 40, B 50, C 60, D 70).', foto: 'p35_1724' },
  ] },
  { id: 'sanidad', t: '¿Las flores se enferman? Plagas y enfermedades', corto: 'Plagas', foto: 'p25_1330', slides: [
    { tipo: 'cita', txt: 'Los doctores están en campo; nosotros las embellecemos y alistamos para su viaje.', pie: 'En la posco decidimos qué sirve para exportar y qué no.', foto: 'p25_1330' },
    { tipo: 'fotos', t: 'Plagas: pasan a nacional', txt: 'Ácaros: arañas diminutas rojas en el envés de las hojas. Trips: casi invisibles, comen los pétalos desde arriba (avisa a tu jefe).', fotos: [['p25_1338', 'Ácaros'], ['p25_1340', 'Hojas amarillas'], ['p25_1344', 'Trips'], ['p25_1346', 'Pétalos comidos']] },
    { tipo: 'ideas', t: 'Enfermedades (hongos)', items: [
      ['fa-circle-exclamation', 'Velloso', 'Manchas morado-marrón. Se maquilla con el corte o retirando máximo 2 folíolos.'],
      ['fa-cloud', 'Polvoso', 'Polvo blanco que arruga y opaca las hojas. Se maquilla igual.'],
      ['fa-triangle-exclamation', 'Botrytis', 'La más grave: nunca se maquilla ni se despetala. Pasa a nacional.'],
    ], foto: 'p25_1350' },
    { tipo: 'pregunta', t: 'Ves una ampolla de botrytis en un pétalo. ¿La despetalas?', ops: ['Sí, y sigue', 'No: pasa a nacional'], r: 1, por: 'Como la gripa con un analgésico: el hongo sigue ahí. La botrytis nunca se maquilla.' },
  ] },
  { id: 'calidad', t: 'Primero la calidad · programa Meteoro', corto: 'Calidad', foto: 'p01_0005', slides: [
    { tipo: 'cita', txt: 'La primera impresión es la que cuenta.', pie: 'En el supermercado, los ramos más hermosos se venden primero.', foto: 'p01_0005' },
    { tipo: 'ideas', t: 'Lo que más se devuelve', items: [
      ['fa-grip-lines', 'Desalineado', 'Alinea por la base de la flor; la lámina firme, sin apretar.'],
      ['fa-up-right-and-down-left-from-center', 'Tamaños variados', 'El cliente paga tamaño de cabeza.'],
      ['fa-up-down', 'Tallos cortos', 'Ojo con los ramos cojos: usa la regleta de boncheo.'],
      ['fa-calculator', 'Cantidad equivocada', 'Como el pan que llega incompleto.'],
      ['fa-people-arrows', 'Aperturas distintas', 'Flores gemelas: usa el espejo de la mesa.'],
      ['fa-fire', 'Pétalos negros', 'Opacan el ramo; los clientes los odian.'],
    ] },
    { tipo: 'compara', t: 'Flores gemelas', a: ['p10_0289', 'Iguales, como gemelos'], b: ['p33_1569', 'Aperturas distintas'] },
    { tipo: 'pasos', t: 'Mírate en el espejo antes de salir', items: ['Clasificando: poca flor en la espina, cabeza sobre cabeza, tallo a tallo.', 'Bonchando: alinea por la base, ajusta bien la lámina y usa el espejo.', 'Al terminar: follaje, espinas, cabezas, apertura… con ojos de fiesta.', 'Meteoro te acompaña: capacitaciones, aseguramientos y grados por nivel.'] },
  ] },
];

export const DOJOS_P = D.map((d, i) => ({ ...d, n: i + 1, c: COLORES[i], franja: `${P}rosas_${FRANJA[i]}.webp` }));
export { REGLAS_ORO, GRUPOS_COLOR };

/** Todas las diapositivas en orden, con su dojo. */
export function diapositivas() {
  const out = [{ tipo: 'portada', key: 'portada' }, { tipo: 'indice', key: 'indice' }];
  for (const d of DOJOS_P) {
    out.push({ tipo: 'cap', key: `${d.id}-0`, d });
    d.slides.forEach((s, i) => out.push({ ...s, key: `${d.id}-${i + 1}`, d }));
  }
  out.push({ tipo: 'oro', key: 'oro' }, { tipo: 'cierre', key: 'cierre' });
  return out;
}
