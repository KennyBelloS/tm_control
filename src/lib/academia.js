/**
 * v1.59.0 · ACADEMIA DE POSCOSECHA (pestaña «Aprende» de Formación).
 * Contenido tomado del «Manual de Poscosecha» (Ruta de aprendizaje, 39 págs.) y de los 10 dojos en audio (transcritos con sus tiempos
 * en public/formacion/material/textos/*.json). Todo es contenido fijo: no lee ni escribe la base, salvo la evaluación cuando se
 * guarda en la bitácora de una persona (lib/formacion.js → guardarDia).
 * Donde el audio y el manual no coinciden, manda el MANUAL (despetale: máximo 3 pétalos; el audio 5 dice 4).
 */

const M = '/formacion/manual/';
const A = '/formacion/material/';

export const DOJOS = {
  audio_03: { t: 'Esto de ser flor es así: la cabeza', d: 'Pétalos, sépalos y cáliz. Cómo se mide el tamaño (altura, no ancho) con la regleta de colores.', dur: '3:04' },
  audio_04: { t: 'El punto es la clave: punto de corte', d: 'Puntos 1, 2 y 3; cómo reconocerlos por color, tamaño y caracol, y qué pasa si se corta mal.', dur: '6:20' },
  audio_02: { t: 'Esto de ser flor es así: el tallo', d: 'Pedúnculo, tercios, longitud, calibre y consistencia.', dur: '3:23' },
  audio_06: { t: 'Nuestra promesa: grados de clasificación', d: 'Cabeza, longitud y calibre. «El chiquito manda», con tres ejemplos.', dur: '5:15' },
  audio_09: { t: 'Un color para cada flor y las flores del bouquet', d: 'Grupos color (RD, WH, YW, PK, DP, LV, OR, PC) y las flores que acompañan a la rosa.', dur: '9:16' },
  audio_01: { t: 'Tipos de ramos: Bulk, Bouquet y Consumer', d: 'Cómo se mide cada ramo y por qué se mantiene el grado clasificado.', dur: '2:39' },
  audio_05: { t: 'Deshoje, desespine y despetale', d: 'La regleta, la desespinadora (un tallo a la vez) y los pétalos de guarda.', dur: '5:28' },
  audio_08: { t: 'Una lámina para cada cliente', d: 'Láminas con logo y transparentes, la etiqueta del bonchador y el cliente 1-800.', dur: '6:43' },
  audio_07: { t: '¿Las flores se enferman? Plagas y enfermedades', d: 'Ácaros, trips, velloso, polvoso y botrytis: qué se maquilla y qué pasa a nacional.', dur: '7:31' },
  audio_10: { t: 'Primero la calidad · programa Meteoro', d: 'Los problemas de calidad más frecuentes y cómo evitarlos al clasificar y al bonchar.', dur: '6:24' },
};
export const dojoSrc = id => `${A}${id}.mp3`;
export const dojoTexto = id => `${A}textos/${id}.json`;

export const CAPITULOS = [
  {
    id: 'c1', n: 1, t: 'Del cultivo al cliente', lema: 'Hablar el mismo idioma evita errores', color: '#2F9E4F', icono: 'fa-route',
    objetivos: ['Explicar qué hacemos en la posco y hasta dónde llegan nuestras flores.', 'Nombrar las etapas del proceso, de la recepción al despacho.', 'Entender el vocabulario básico para comunicarte con tu equipo.'],
    esencial: ['La flor viaja del cultivo a la posco, en caja por avión hasta Miami y de ahí a mayoristas, supermercados y e-commerce.', 'La posco tiene siete estaciones: recepción, clasificación, boncheo, encapuche, hidratación y surtido, empaque y despacho.', 'Hablar el mismo idioma evita errores: aprende el glosario antes de empezar.'],
    laminas: [[3, 'El viaje de una rosa'], [5, '¿Hasta dónde llegamos?'], [6, '¿Qué hacemos en la posco?'], [7, 'Hablamos otro idioma']],
    dojos: [], juegos: ['viaje', 'glosario'],
  },
  {
    id: 'c2', n: 2, t: 'Conocer la flor', lema: 'El parámetro menor manda', color: '#22883F', icono: 'fa-seedling',
    objetivos: ['Identificar las partes de la cabeza y del tallo.', 'Reconocer los puntos de corte 1, 2 y 3.', 'Clasificar una rosa en grado 40, 50, 60 o 70.', 'Decidir cuándo un tallo torcido pasa o no pasa.'],
    esencial: ['La cabeza se evalúa por tamaño y por forma (punto de corte).', 'El tallo se evalúa por longitud, calibre, consistencia, deshoje y desespine, y torceduras.', 'Grados: 40 (4.5 cm), 50 (4.7), 60 (5.0) y 70 (5.2); la longitud coincide con el grado.', 'El parámetro menor manda.', 'Torcedura en el tercio superior: no pasa. La guillotina endereza lo del tercio medio e inferior.'],
    laminas: [[10, 'La cabeza'], [11, 'Punto de corte'], [12, 'El tallo'], [13, 'Grados de clasificación'], [15, 'Tallos torcidos (1/2)'], [16, 'Tallos torcidos (2/2)'], [17, 'Un color para cada flor']],
    dojos: ['audio_03', 'audio_04', 'audio_02', 'audio_06', 'audio_09'], juegos: ['grado', 'torcedura', 'color'],
  },
  {
    id: 'c3', n: 3, t: 'Armar el ramo', lema: 'Una lámina para cada cliente', color: '#C9932B', icono: 'fa-boxes-stacked',
    objetivos: ['Diferenciar Bulk, Consumer, Bouquet y Arreglo.', 'Leer el código flor-color de cada tipo de ramo.', 'Desespinar, deshojar y despetalar sin pincharte.', 'Elegir la lámina correcta para cada cliente.'],
    esencial: ['Cada tipo de ramo tiene su propio deshoje, espinas y código.', 'La lámina va a 6 cm de la cabeza (4 cm en Consumer y Bouquet de 1-800).', 'Valida siempre qué lámina usar antes de empezar a bonchar.', 'Despetale: máximo 3 pétalos.', 'Un tallo a la vez y sin prisa: evita el pinchazo.'],
    laminas: [[19, 'Tipos de ramos'], [21, 'Desespine, deshoje y despetale (1/2)'], [22, 'Desespine, deshoje y despetale (2/2)'], [23, 'Una lámina para cada cliente']],
    dojos: ['audio_01', 'audio_05', 'audio_08'], juegos: ['codigo'],
  },
  {
    id: 'c4', n: 4, t: 'Sanidad vegetal', lema: 'Las flores también se enferman', color: '#6B8E3A', icono: 'fa-shield-halved',
    objetivos: ['Distinguir una plaga de una enfermedad.', 'Reconocer ácaros, trips, botrytis y mildeos en la rosa.', 'Saber qué es una plaga cuarentenaria y por qué importa.'],
    esencial: ['Plagas y enfermedades afectan la belleza y la vida de la flor, y generan reclamos.', 'En rosa, los más frecuentes son ácaros y trips; entre las enfermedades, mildeo velloso, mildeo polvoso y botrytis.', 'Verdes, fillers y otras flores tienen sus propias plagas: consulta las tablas por producto.', 'Las plagas cuarentenarias están marcadas con ícono rojo.'],
    laminas: [[25, 'Plagas'], [26, 'Enfermedades'], [28, 'Fillers'], [29, 'Verdes'], [30, 'Otras flores (1/2)'], [31, 'Otras flores (2/2)']],
    dojos: ['audio_07'], juegos: ['plagas'],
  },
  {
    id: 'c5', n: 5, t: 'Calidad y trazabilidad', lema: '¡Mejor prevenir que lamentar!', color: '#B8925E', icono: 'fa-clipboard-check',
    objetivos: ['Reconocer los problemas de calidad más frecuentes.', 'Aplicar el checklist del puesto antes de enviar el ramo.', 'Leer las etiquetas de boncheo y de control de la ejecución.'],
    esencial: ['Primero la calidad: es mejor prevenir que lamentar.', 'Antes de clasificar o bonchar: concentración, manipulación y uso de las reglas.', 'La etiqueta cuenta la historia del ramo: sede, grado, mesa, serial, receta y orden.', 'Formación, aseguramiento, acompañamiento y reconocimiento sostienen la calidad.'],
    laminas: [[33, 'Problemas de calidad'], [35, 'Etiqueta de boncheo'], [36, 'Etiqueta de control de la ejecución']],
    dojos: ['audio_10'], juegos: ['etiqueta', 'af'],
  },
];
export const laminaSrc = p => `${M}lamina_${String(p).padStart(2, '0')}.jpg`;
export const CAPITULO = Object.fromEntries(CAPITULOS.map(c => [c.id, c]));

export const JUEGOS = {
  viaje: { t: 'El viaje de una rosa', d: 'Ordena las estaciones de la posco, de la recepción al despacho.', icono: 'fa-route', cap: 'c1' },
  glosario: { t: 'Glosario en tarjetas', d: 'Voltea las tarjetas con las palabras de todos los días.', icono: 'fa-book-open', cap: 'c1' },
  grado: { t: 'Clasifica la rosa', d: 'Mira cabeza, longitud y calibre y elige el grado. El parámetro menor manda.', icono: 'fa-ranking-star', cap: 'c2' },
  torcedura: { t: '¿Pasa o no pasa?', d: 'La ley de la carretera: tallos torcidos, desviados y con doble torcedura.', icono: 'fa-scale-balanced', cap: 'c2' },
  color: { t: 'Grupo color', d: 'Reconoce la sigla de cada grupo color (RD, WH, YW…).', icono: 'fa-palette', cap: 'c2' },
  codigo: { t: 'Arma el código flor-color', d: 'Construye y descifra códigos de Bulk, Consumer, Bouquet y Arreglo.', icono: 'fa-layer-group', cap: 'c3' },
  plagas: { t: '¿Plaga o enfermedad? ¿Qué hago?', d: 'Separa plagas de enfermedades y decide qué hacer con la flor.', icono: 'fa-bug', cap: 'c4' },
  etiqueta: { t: 'Lee la etiqueta', d: 'Toca cada campo de la etiqueta de boncheo y de control de la ejecución.', icono: 'fa-qrcode', cap: 'c5' },
  af: { t: 'Calcula como en la ayuda frecuente', d: 'Conformidad de la muestra y rendimiento parcial, como en el video de AF.', icono: 'fa-calculator', cap: 'c5' },
};

/* ---------------- Reglas del juego «Clasifica la rosa» (manual págs. 13-14 y dojo 6) ---------------- */
export const GRADOS = [40, 50, 60, 70];
export const COLOR_GRADO = { 40: '#2F9E4F', 50: '#C0392B', 60: '#2554A8', 70: '#E3C42B' }; // colores de la regleta (verde, rojo, azul, amarillo)
export const gradoCabeza = cm => (cm >= 5.2 ? 70 : cm >= 5.0 ? 60 : cm >= 4.7 ? 50 : cm >= 4.5 ? 40 : 0);
export const gradoLongitud = cm => (cm >= 70 ? 70 : cm >= 60 ? 60 : cm >= 50 ? 50 : cm >= 40 ? 40 : 0);
export const gradoCalibre = c => (c >= 3 ? 70 : c === 2 ? 50 : 0);
/** Grado final: el parámetro menor manda. 0 = no se exporta (flor nacional). */
export function clasificar({ cabeza, longitud, calibre }) {
  const g = { cabeza: gradoCabeza(cabeza), longitud: gradoLongitud(longitud), calibre: gradoCalibre(calibre) };
  const final = Math.min(g.cabeza, g.longitud, g.calibre);
  const manda = Object.entries(g).filter(([, v]) => v === final).map(([k]) => k);
  return { ...g, final, manda };
}
export function rosaAlAzar(rnd = Math.random) {
  const elige = a => a[Math.floor(rnd() * a.length)];
  const cabeza = elige([4.5, 4.6, 4.7, 4.8, 4.9, 5.0, 5.1, 5.2, 5.3]);
  const longitud = elige([42, 45, 48, 50, 53, 57, 60, 62, 66, 69, 70, 73, 76]);
  const calibre = rnd() < 0.12 ? 1 : rnd() < 0.5 ? 2 : 3;
  return { cabeza, longitud, calibre };
}

/* ---------------- «¿Pasa o no pasa?» (manual págs. 15-16) ---------------- */
export const TORCEDURAS = [
  { k: 'recta', t: 'Tallo recto, dentro de la carretera', pasa: true, por: 'No se sale de la carretera punteada: pasa.' },
  { k: 'superior', t: 'Torcedura en el tercio superior', pasa: false, por: 'Torcedura en el tercio superior: no pasa. La guillotina no la puede enderezar.' },
  { k: 'medio', t: 'Torcedura en el tercio medio', pasa: true, por: '«Tallo que nace torcido, la guillotina lo endereza»: en el tercio medio no es razón para desechar la flor.' },
  { k: 'inferior', t: 'Torcedura en el tercio inferior', pasa: true, por: 'En el tercio inferior la guillotina lo endereza: pasa.' },
  { k: 'doble', t: 'Doble torcedura', pasa: false, por: 'La doble torcedura NUNCA pasa.' },
  { k: 'desvio', t: 'Desviación que se sale de la carretera', pasa: false, por: 'La ley de la carretera: «si se sale, no pasa».' },
  { k: 'desvio_ok', t: 'Desviación leve, dentro de la carretera', pasa: true, por: 'Se desvía un poco pero sigue dentro de la carretera punteada: sí pasa.' },
];

/* ---------------- Grupo color (lámina pág. 17 y dojo 9) ---------------- */
export const GRUPOS_COLOR = [
  { k: 'RD', t: 'Rojo', en: 'Red', c: '#B3122E' }, { k: 'WH', t: 'Blanco', en: 'White', c: '#F7F4EA' }, { k: 'YW', t: 'Amarillo', en: 'Yellow', c: '#F2C318' },
  { k: 'PK', t: 'Rosado', en: 'Pink', c: '#F29CB8' }, { k: 'DP', t: 'Rosado oscuro', en: 'Dark pink', c: '#D6336C' }, { k: 'LV', t: 'Lavanda', en: 'Lavender', c: '#A98BC9' },
  { k: 'OR', t: 'Naranja', en: 'Orange', c: '#F07F22' }, { k: 'PC', t: 'Durazno', en: 'Peach', c: '#F6C29A' },
];

/* ---------------- Código flor-color (manual págs. 19-20) ---------------- */
export const RAMOS = {
  bulk: { t: 'Bulk', letra: null, desc: 'Ramo a granel de 25 tallos con lámina con logo. Deshoje y desespine en el tercio inferior. Lámina a 6 cm.', grados: [40, 50, 60, 70], tallos: [], flores: [['R', 'Color'], ['A', 'Rojo']], surtido: [['AT', 'Color / rojo'], ['CO', 'Color surtido'], ['OR', 'Color específico'], ['UE', 'Variedad específica']] },
  consumer: { t: 'Consumer (CB)', letra: 'R', desc: 'Solo rosas. Sin espinas, deshoje 50 % salvo que la orden pida otro. Lámina a 6 cm (4 cm en 1-800).', grados: [40, 50, 60, 70], tallos: [['5', '5 tallos'], ['O', '10 tallos'], ['D', '12 tallos'], ['Z', '24 tallos']] },
  bouquet: { t: 'Bouquet (BQ)', letra: 'B', desc: 'Rosas con otras flores. Sin espinas, deshoje 50 % salvo que la orden pida otro. Lámina a 6 cm (4 cm en 1-800).', grados: [40, 50, 60, 70], tallos: [['O', '10 tallos'], ['D', '12 tallos'], ['16', '16 tallos'], ['E', '18 tallos']] },
  arreglo: { t: 'Arreglo', letra: 'A', desc: 'Va directo a florero, poco follaje y sin espinas. Deshoje según la especificación.', grados: [40, 50, 60], tallos: [['3', '3 tallos'], ['D', '12 tallos'], ['E', '18 tallos']] },
};
export const FLOR_RAMO = [['A', 'Rosa roja'], ['R', 'Rosa color'], ['X', 'Color / rojo'], ['W', 'Rainbow']];
export const DIGITO_BULK = { 40: '1', 50: '2', 60: '3', 70: '4' };
export const DIGITO_GRADO = { 40: '4', 50: '5', 60: '6', 70: '7' };
export function armarCodigo({ tipo, grado, tallos, flor, surtido }) {
  if (tipo === 'bulk') return [DIGITO_BULK[grado], flor, surtido].filter(Boolean).join('');
  return [RAMOS[tipo].letra, DIGITO_GRADO[grado], tallos, flor].filter(Boolean).join('');
}
export function codigoAlAzar(rnd = Math.random) {
  const elige = a => a[Math.floor(rnd() * a.length)];
  const tipo = elige(['consumer', 'bouquet', 'arreglo', 'consumer', 'bouquet']), r = RAMOS[tipo];
  const grado = elige(r.grados), tallos = elige(r.tallos)[0], flor = elige(FLOR_RAMO)[0];
  return { tipo, grado, tallos, flor, codigo: armarCodigo({ tipo, grado, tallos, flor }) };
}
export const leerCodigo = x => `${RAMOS[x.tipo].t} · grado ${x.grado} · ${RAMOS[x.tipo].tallos.find(t => t[0] === x.tallos)?.[1]} · ${FLOR_RAMO.find(f => f[0] === x.flor)?.[1].toLowerCase()}`;

/* ---------------- Sanidad (manual pág. 27 y dojo 7) ---------------- */
export const PLAGAS = ['Ácaros', 'Trips', 'Áfidos', 'Minador', 'Cogollero', 'Babosa', 'Psílidos'];
export const ENFERMEDADES = ['Botrytis', 'Mildeo velloso', 'Mildeo polvoso', 'Roya parda', 'Roya blanca', 'Ascochyta', 'Stemphylium', 'Heterosporium', 'Bacteriosis', 'Virus'];
export const DECISIONES = [['exportar', 'Se maquilla y se exporta'], ['nacional', 'Pasa a flor nacional'], ['avisar', 'Flor nacional y avisar al jefe']];
export const CASOS_SANIDAD = [
  { t: 'Pétalos arrugados y comidos desde arriba; bichos diminutos marrones escondidos entre los pétalos.', r: 'avisar', por: 'Son trips: la flor pasa a nacional de inmediato y hay que avisar al jefe inmediato.' },
  { t: 'Hojas amarillas por encima y un rastro rojo o naranja en el envés.', r: 'nacional', por: 'Son ácaros (arañas diminutas rojas): la flor se envía como nacional.' },
  { t: 'Un círculo rojo con centro blanco en un pétalo.', r: 'nacional', por: 'Es botrytis: por ningún motivo se maquilla ni se despetala; el hongo sigue avanzando aunque se quite el pétalo.' },
  { t: 'Manchas morado-marrón en el tallo, que desaparecen al hacer el corte en la guillotina.', r: 'exportar', por: 'Mildeo velloso en el tallo: si la mancha se elimina con el corte, se puede maquillar.' },
  { t: 'Manchas morado-marrón en el pedúnculo.', r: 'nacional', por: 'Si el mildeo afecta el pedúnculo, la flor pasa a nacional.' },
  { t: 'Polvo blanco en dos foliolos de una hoja; el resto de la flor está sana.', r: 'exportar', por: 'Mildeo polvoso en pocas hojas: se retiran los foliolos afectados (no más de dos).' },
  { t: 'Todas las hojas con polvo blanco, arrugadas y sin brillo.', r: 'nacional', por: 'Si el daño está en todas las hojas, no hay más que hacer: flor nacional.' },
  { t: 'Pétalo podrido, blando y café.', r: 'nacional', por: 'Botrytis avanzada: pudre la flor completa. No se maquilla.' },
];

/* ---------------- Etiquetas (manual págs. 35-36 y dojo 8) ---------------- */
export const ETIQUETA_BONCHEO = [
  { k: 'sede', v: 'M0', t: 'Sede donde se arma el ramo' },
  { k: 'grado', v: 'B', t: 'Grado de clasificación (A = 40, B = 50, C = 60, D = 70)' },
  { k: 'mesa', v: '125', t: 'Mesa de boncheo: identifica a quien armó el ramo' },
  { k: 'serial', v: 'P675170', t: 'Serial: la letra inicial dice el uso (P producción, R reproceso, D dump, C compra)' },
  { k: 'origen', v: 'Product of Colombia', t: 'Texto con el país de origen' },
];
export const ETIQUETA_CONTROL = [
  { k: 'comer', v: 'FX', t: 'Comercializadora' },
  { k: 'orden', v: 'PI8701-001', t: 'Número de orden – ítem' },
  { k: 'num', v: '3 de 10', t: 'Número de etiquetas de la receta' },
  { k: 'caja', v: 'BS16-F001', t: 'Código flor color caja y 4COM' },
  { k: 'tt', v: 'TT: 12', t: 'Tallos de la flor principal por ramo' },
  { k: 'serial', v: 'CEP0831332', t: 'Serial de la etiqueta' },
  { k: 'rxe', v: 'RxE: 1', t: 'Ramos por etiqueta' },
  { k: 'long', v: '45', t: 'Longitud del ramo' },
  { k: 'receta', v: '001-1RRB', t: 'Número de receta y código flor color de la receta' },
];
export const USO_SERIAL = { P: 'Producción', R: 'Reproceso', D: 'Dump', C: 'Compra' };
export const LETRA_GRADO = { A: 40, B: 50, C: 60, D: 70 };

/* ---------------- El viaje (manual pág. 3) ---------------- */
export const ESTACIONES = [
  ['Cultivo', 'Corte de la flor en el campo.'], ['Cuarto de recepción', 'Llega la flor a la posco.'], ['Clasificación', 'Cabeza, calibre, longitud, punto de corte, color y torceduras.'],
  ['Boncheo', 'Se arma el ramo según tipo, receta y lámina.'], ['Encapuche, hidratación y surtido', 'Presentación del ramo y preparación del surtido.'], ['Empaque', 'La caja con etiquetas de control.'],
  ['Cuarto de despacho', 'Salida de las cajas hacia el avión.'], ['Vuelo a Miami y cliente final', 'Mayoristas, supermercados y e-commerce.'],
];

/* ---------------- Glosario (manual pág. 8 + dojos) ---------------- */
export const GLOSARIO = [
  ['Posco (poscosecha)', 'Todo el proceso después del corte: recepción, clasificación, boncheo, encapuche, hidratación, empaque y despacho.'],
  ['Grado', 'Categoría de la rosa (40, 50, 60 o 70) definida por tamaño de cabeza, calibre y longitud del tallo.'],
  ['Calibre', 'Grosor del tallo. Calibre 2 para grados 40 y 50; calibre 3 para 60 y 70. Calibre 1 no se exporta.'],
  ['Punto de corte', 'Apariencia de la flor al abrir sus pétalos. Se reconoce por color, tamaño y caracol (puntos 1, 2 y 3).'],
  ['Cabeza', 'Parte superior de la flor: pétalos, sépalos y cáliz.'],
  ['Pedúnculo', 'Tramo del tallo justo debajo de la cabeza: el «cuello» de la flor.'],
  ['Sépalos', 'Hojas verdes que protegen los pétalos desde los primeros estados.'],
  ['Cáliz', 'La base de la flor.'],
  ['Tercios', 'Superior, medio e inferior: zonas del tallo para ubicar torceduras y para deshojar.'],
  ['Consistencia', 'Que el tallo se sostenga recto al tomarlo del extremo y ponerlo horizontal.'],
  ['Boncheo', 'Armado de los ramos (de «bunch»).'],
  ['Desespine / deshoje', 'Quitar las espinas / las hojas del tallo. Evita el pinchazo y cumple la especificación.'],
  ['Despetale', 'Retirar pétalos externos dañados (pétalos de guarda). Máximo 3 pétalos.'],
  ['Pétalos de guarda', 'Los pétalos externos que protegen la flor de daños.'],
  ['Lámina', 'Funda que viste el ramo: con logo, transparente, con papel o corrugada. Una para cada cliente.'],
  ['Receta', 'Lo que lleva el ramo (flor, color y tallos). Aparece en la etiqueta.'],
  ['Bulk · CB · BQ', 'Bulk: ramo a granel. CB: Consumer Bunch (solo rosas). BQ: Bouquet (con otras flores). El arreglo va directo a florero.'],
  ['1-800', 'Cliente con excepciones propias: lámina a 4 cm, con cinta y código del bonchador abajo.'],
  ['Serial', 'Código único de la etiqueta. Su primera letra dice el uso del ramo: P, R, D o C.'],
  ['Plaga cuarentenaria', 'Plaga regulada por el país de destino; ícono rojo en las láminas. Si se detecta, el envío puede ser rechazado.'],
  ['Flor nacional', 'Flor que no se exporta (por calibre 1, plaga, enfermedad o daño).'],
  ['Dojo', 'Lección corta de entrenamiento sobre un tema (los audios de esta academia).'],
  ['Meteoro', 'Programa de capacitación, aseguramiento, acompañamiento y reconocimiento de la poscosecha.'],
];

export const REGLAS_ORO = [
  ['El parámetro menor manda.', 'Cabeza, calibre y longitud: gana el grado más bajo.'],
  ['Cumplimos la promesa al cliente.', 'Cada ramo sale como lo pidió la orden.'],
  ['Valida la lámina antes de bonchar.', 'Una lámina para cada cliente.'],
  ['Lámina a 6 cm de la cabeza.', '4 cm en Consumer y Bouquet de 1-800.'],
  ['Desespine y deshoje según el tipo.', 'Bulk: tercio inferior. CB y BQ: 50 % menos, salvo que la orden pida otro.'],
  ['Despetale máximo 3 pétalos.', 'Más que eso es sobre-despetalado.'],
  ['«Si se sale, no pasa».', 'Torcedura en el tercio superior y doble torcedura no pasan; en tercio medio o inferior la guillotina puede enderezar.'],
  ['Evita el pinchazo.', 'Un tallo a la vez y la herramienta correcta.'],
  ['Revisa la etiqueta.', 'Serial, grado, mesa de boncheo y receta deben coincidir con el ramo.'],
  ['Prevenir es mejor que lamentar.', 'Alineación, espejo y concentración antes de enviar.'],
];

/* ---------------- Banco de preguntas (r = índice de la correcta) ---------------- */
export const PREGUNTAS = [
  // Capítulo 1
  { cap: 'c1', q: '¿Cuántas estaciones tiene la posco?', o: ['Cinco', 'Siete', 'Nueve', 'Cuatro'], r: 1, por: 'Recepción, clasificación, boncheo, encapuche, hidratación y surtido, empaque y despacho.', pag: 4 },
  { cap: 'c1', q: '¿A qué ciudad viaja primero la flor en avión?', o: ['Bogotá', 'Nueva York', 'Miami', 'Ámsterdam'], r: 2, por: 'Viaja en caja por avión hasta Miami y de ahí a mayoristas, supermercados y e-commerce.', pag: 4 },
  { cap: 'c1', q: '¿Qué es la «receta» de un ramo?', o: ['El precio del ramo', 'Lo que lleva el ramo: flor, color y tallos', 'La lista de clientes', 'El horario de despacho'], r: 1, por: 'La receta es la especificación de lo que lleva el ramo y aparece en la etiqueta.', pag: 8 },
  { cap: 'c1', q: '¿Qué cliente pide la lámina a 4 cm de la cabeza?', o: ['Todos los supermercados', '1-800', 'Los mayoristas', 'Ninguno'], r: 1, por: '1-800 tiene excepciones propias: lámina a 4 cm, con cinta y código del bonchador abajo.', pag: 8 },
  // Capítulo 2
  { cap: 'c2', q: '¿Cuánto mide la cabeza de una rosa grado 60?', o: ['4.5 cm', '4.7 cm', '5.0 cm', '5.2 cm'], r: 2, por: 'Grados: 40 = 4.5, 50 = 4.7, 60 = 5.0, 70 = 5.2 cm.', pag: 13, manual: true },
  { cap: 'c2', q: 'Una rosa tiene cabeza de 5.2 cm pero tallo de 50 cm. ¿Qué grado es?', o: ['Grado 40', 'Grado 50', 'Grado 60', 'Grado 70'], r: 1, por: 'El parámetro menor manda: la longitud define grado 50.', pag: 13, manual: true },
  { cap: 'c2', q: 'Una torcedura en el tercio superior del tallo…', o: ['Pasa siempre', 'Se corrige con guillotina', 'No pasa', 'Depende del grado'], r: 2, por: 'La ley de la carretera: si se sale, no pasa.', pag: 16, manual: true },
  { cap: 'c2', q: 'Tres formas de reconocer el punto de corte son…', o: ['Color, tamaño y caracol', 'Grado, calibre y longitud', 'Pétalos, sépalos y cáliz', 'Lámina, receta y serial'], r: 0, por: 'Color (más cerrado = más oscuro), tamaño y la forma del caracol en el centro.', pag: 11, manual: true },
  { cap: 'c2', q: '¿Cuál es el punto de corte más cerrado?', o: ['Punto 1', 'Punto 2', 'Punto 3', 'Todos son iguales'], r: 0, por: 'El 1 es el más cerrado y el 3 el más abierto.', pag: 11 },
  { cap: 'c2', q: 'Una variedad que abre muy rápido se corta en…', o: ['Punto 3', 'Punto 2', 'Punto 1', 'Cualquier punto'], r: 2, por: 'En punto 1, para que empiece a abrir cuando llegue al cliente y le dure más.', pag: 11 },
  { cap: 'c2', q: 'Con la regleta de cabeza, ¿qué se mide?', o: ['El ancho de la cabeza', 'La altura de la cabeza, desde la base hasta la punta de los pétalos', 'El número de pétalos', 'El color'], r: 1, por: 'Se ubica la base de la flor en el borde de la regleta y se mide la altura, no el ancho.', pag: 10 },
  { cap: 'c2', q: 'En la regleta, ¿qué color corresponde al grado 60?', o: ['Verde', 'Rojo', 'Azul', 'Amarillo'], r: 2, por: 'Verde 40, rojo 50, azul 60 y amarillo 70.', pag: 13 },
  { cap: 'c2', q: 'Un tallo de calibre 1…', o: ['Es grado 40', 'Es grado 70', 'No se exporta: es flor nacional', 'Se clasifica por la cabeza'], r: 2, por: 'Calibre 2 para 40 y 50, calibre 3 para 60 y 70. Calibre 1 no se puede exportar.', pag: 12 },
  { cap: 'c2', q: 'Cabeza para 60, longitud 60 y calibre 2. ¿Qué grado es?', o: ['Grado 40', 'Grado 50', 'Grado 60', 'Grado 70'], r: 1, por: 'Manda el calibre: el calibre 2 solo llega al grado 50.', pag: 14 },
  { cap: 'c2', q: 'Una doble torcedura…', o: ['Pasa si es leve', 'Nunca pasa', 'La endereza la guillotina', 'Pasa en Bulk'], r: 1, por: 'La doble torcedura nunca pasa.', pag: 16 },
  { cap: 'c2', q: '¿Qué significa la sigla «PK» del grupo color?', o: ['Púrpura', 'Durazno', 'Rosado (pink)', 'Paquete'], r: 2, por: 'Las siglas vienen del inglés: pink = rosado. DP = dark pink, rosado oscuro.', pag: 17 },
  // Capítulo 3
  { cap: 'c3', q: '¿A qué distancia va la lámina de la cabeza en un ramo Bulk?', o: ['4 cm', '5 cm', '6 cm', '8 cm'], r: 2, por: '6 cm (4 cm solo en Consumer y Bouquet de 1-800).', pag: 19, manual: true },
  { cap: 'c3', q: '¿Cuántos pétalos como máximo se retiran al despetalar?', o: ['1', '3', '5', 'Todos los dañados'], r: 1, por: 'Máximo 3 pétalos; más es sobre-despetalado y la flor pierde su punto de corte.', pag: 22, manual: true },
  { cap: 'c3', q: 'En el Consumer y el Bouquet, el deshoje se hace…', o: ['Solo en el tercio inferior', 'Igual que en Bulk', 'Al 50 % menos, salvo que la orden pida otro', 'No se deshoja'], r: 2, por: 'Deshoje 50 % a menos que la orden de producción solicite uno diferente.', pag: 19, manual: true },
  { cap: 'c3', q: '¿Cuántos tallos se meten a la vez en la desespinadora?', o: ['Uno', 'Tres', 'Los que quepan', 'Diez'], r: 0, por: 'Solo un tallo: con más se maltratan y quedan espinas y hojas.', pag: 21 },
  { cap: 'c3', q: 'Si al desespinar el tallo queda sin hojas…', o: ['Se exporta igual', 'Pasa a flor nacional', 'Se le pegan hojas', 'Se manda en Bulk'], r: 1, por: 'Un tallo sin hojas pasa como flor nacional: cuidado al decidir hasta dónde limpiar.', pag: 21 },
  { cap: 'c3', q: 'Si la desespinadora no funciona bien…', o: ['La arreglo yo', 'Sigo metiendo el tallo varias veces', 'Llamo a mi jefe inmediato', 'La apago y me voy'], r: 2, por: 'Hay personas capacitadas para revisarla: avisa a tu jefe inmediato.', pag: 21 },
  { cap: 'c3', q: '¿Qué diferencia un Bouquet de un Consumer?', o: ['El Bouquet lleva otras flores además de la rosa', 'El Consumer es más grande', 'No hay diferencia', 'El Bouquet no lleva lámina'], r: 0, por: 'El Bouquet lleva otras flores; el Consumer solo lleva rosas.', pag: 19 },
  { cap: 'c3', q: 'Se usa flor grado 60 para un ramo de grado 50. ¿Qué letra lleva la etiqueta del bonchador?', o: ['A', 'B', 'C', 'D'], r: 2, por: 'La letra dice el grado de la flor que va en el ramo: C = 60.', pag: 35 },
  { cap: 'c3', q: 'En el código flor-color, la letra «R» al inicio indica…', o: ['Bulk', 'Consumer', 'Bouquet', 'Arreglo'], r: 1, por: 'Consumer empieza con R, Bouquet con B y Arreglo con A. Bulk empieza con un dígito (1 a 4).', pag: 20 },
  // Capítulo 4
  { cap: 'c4', q: '¿Qué es una enfermedad de la flor?', o: ['Un bicho que se la come', 'Daño que causa un hongo, una bacteria o un virus', 'Una flor muy abierta', 'Un tallo torcido'], r: 1, por: 'Una plaga es un organismo que ataca la planta; una enfermedad la causa un hongo, bacteria o virus.', pag: 27 },
  { cap: 'c4', q: 'Una flor con daño de trips…', o: ['Se despetala y se exporta', 'Pasa a nacional y se avisa al jefe', 'Se manda en Bouquet', 'Se lava'], r: 1, por: 'Debe pasar como flor nacional de inmediato y hay que avisar al jefe inmediato.', pag: 25 },
  { cap: 'c4', q: '¿Se puede maquillar una flor con botrytis?', o: ['Sí, quitando los pétalos', 'Sí, con guillotina', 'No, por ningún motivo', 'Solo en grado 40'], r: 2, por: 'El hongo ya vive en la flor y sigue avanzando aunque se quiten los pétalos afectados.', pag: 26 },
  { cap: 'c4', q: '¿Qué indica el ícono rojo en las láminas de sanidad?', o: ['Flor roja', 'Plaga cuarentenaria', 'Flor nacional', 'Urgente'], r: 1, por: 'Plaga regulada por el país de destino: si se detecta, el envío puede ser rechazado.', pag: 27 },
  { cap: 'c4', q: '¿Dónde se ubican principalmente los ácaros?', o: ['En los pétalos', 'En el envés de las hojas', 'En la lámina', 'En el cáliz'], r: 1, por: 'Arañas diminutas rojas en el envés: dejan las hojas amarillas por encima.', pag: 25 },
  // Capítulo 5
  { cap: 'c5', q: 'En la etiqueta de boncheo, la letra «B» del grado equivale a:', o: ['Grado 40', 'Grado 50', 'Grado 60', 'Grado 70'], r: 1, por: 'A = 40, B = 50, C = 60, D = 70.', pag: 35, manual: true },
  { cap: 'c5', q: '¿Qué indica una «R» al inicio del serial?', o: ['Producción', 'Reproceso', 'Dump', 'Compra'], r: 1, por: 'P producción, R reproceso, D dump, C compra.', pag: 35, manual: true },
  { cap: 'c5', q: '¿Qué significa «RxE: 1» en la etiqueta de control de la ejecución?', o: ['Receta por entrega', 'Ramos por etiqueta', 'Rosas por empaque', 'Revisión por embarque'], r: 1, por: 'RxE = ramos por etiqueta.', pag: 36, manual: true },
  { cap: 'c5', q: '¿Para qué sirve el espejo de la mesa de boncheo?', o: ['Para peinarse', 'Para ver si las aperturas del ramo están parejas', 'Para medir la lámina', 'Para contar tallos'], r: 1, por: 'Buscamos flores gemelas: el espejo ayuda a ver si una flor se parece a la otra.', pag: 34 },
  { cap: 'c5', q: '¿Cómo debe quedar el ajuste de la lámina?', o: ['Muy apretado', 'Suelto', 'Firme, sin apretar de más', 'Da igual'], r: 2, por: 'Muy apretado espicha y maltrata las cabezas; muy suelto se suelta del ramo.', pag: 33 },
  { cap: 'c5', q: 'Un «ramo cojo» es un problema de…', o: ['Tallos cortos', 'Color', 'Etiqueta', 'Lámina rota'], r: 0, por: 'Tallos cortos: revisa las medidas en la regleta de boncheo mientras armas el ramo.', pag: 33 },
  { cap: 'c5', q: 'Al clasificar, ¿cuántos tallos se toman a la vez?', o: ['Uno, tallo a tallo', 'Los de una mano', 'Cinco', 'Un ramo completo'], r: 0, por: 'Haz la labor tallo a tallo; nunca tomes más de un tallo.', pag: 34 },
];
export const preguntasDe = cap => PREGUNTAS.filter(p => p.cap === cap);

/** Evaluación final: 2 del cap. 1, 4 del 2, 3 del 3, 2 del 4 y 3 del 5 (14), mezcladas. */
export function armarEvaluacion(rnd = Math.random) {
  const cuota = { c1: 2, c2: 4, c3: 3, c4: 2, c5: 3 };
  const mezcla = a => a.map(x => [rnd(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  return mezcla(Object.entries(cuota).flatMap(([c, n]) => mezcla(preguntasDe(c)).slice(0, n))).map(p => barajarOpciones(p, rnd));
}
export function barajarOpciones(p, rnd = Math.random) {
  const idx = p.o.map((_, i) => i).map(i => [rnd(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return { ...p, o: idx.map(i => p.o[i]), r: idx.indexOf(p.r) };
}
export const APRUEBA = 80; // % para aprobar la evaluación

/* ---------------- Progreso en este dispositivo ---------------- */
const LLAVE = 'tm_academia_v1';
export function leerProgreso() { try { return JSON.parse(localStorage.getItem(LLAVE) || '{}') || {}; } catch { return {}; } }
export function marcar(tipo, id, valor = true) {
  const p = leerProgreso(); p[tipo] = { ...(p[tipo] || {}), [id]: typeof valor === 'number' ? Math.max(valor, p[tipo]?.[id] || 0) : valor };
  try { localStorage.setItem(LLAVE, JSON.stringify(p)); } catch { /* sin almacenamiento */ }
  window.dispatchEvent(new Event('tm-academia'));
  return p;
}
export function avanceCapitulo(c, p = leerProgreso()) {
  const items = [...c.dojos.map(d => p.dojos?.[d]), ...c.juegos.map(j => (p.juegos?.[j] || 0) >= 60), (p.quiz?.[c.id] || 0) >= 75];
  return items.length ? Math.round(items.filter(Boolean).length / items.length * 100) : 0;
}
