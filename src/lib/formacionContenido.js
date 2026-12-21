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

/** Temas del plan de trabajo. `dia` = el día de formación en que se sugiere verlo (desde/hasta). */
export const TEMAS = [
  { k: 'induccion', t: 'Preparar al colaborador', d: 'Que se sienta cómodo, nombre del trabajo, qué sabe, ubicarlo en su puesto.', desde: 1, hasta: 1, icono: 'fa-user-check' },
  { k: 'sst', t: 'Seguridad, posturas y EPP', d: 'Normas de seguridad, columna recta frente al plano de trabajo, guantes y dotación.', desde: 1, hasta: 1, icono: 'fa-shield-halved' },
  { k: 'desglose', t: 'Hoja de desglose', d: 'Pasos importantes, puntos clave y razones del trabajo (Ruta de formación).', desde: 1, hasta: 2, icono: 'fa-list-ol' },
  { k: 'presentar', t: 'Presentar el trabajo', d: 'Describir, mostrar e ilustrar paso a paso: pasos → puntos clave → razones.', desde: 1, hasta: 2, icono: 'fa-chalkboard-user' },
  { k: 'nacional', t: 'Práctica con flor nacional', d: 'Primeros días sin código: practica con flor que no se exporta.', desde: 1, hasta: 2, icono: 'fa-seedling' },
  { k: 'codigo', t: 'Asignar código', d: 'Darle su código de boncheo (mesa) o anotar con qué código trabaja mientras tanto.', desde: 2, hasta: 3, icono: 'fa-id-badge' },
  { k: 'exportacion', t: 'Flor de exportación', d: 'Empieza con flor de exportación: ya se mide su rendimiento.', desde: 3, hasta: 3, icono: 'fa-boxes-stacked' },
  { k: 'comprobar', t: 'Comprobar el desempeño', d: 'Que haga el trabajo y explique cada paso, punto clave y razón; corregir errores.', desde: 3, hasta: 6, icono: 'fa-clipboard-check' },
  { k: 'af', t: 'Ayuda frecuente', d: 'Observar · empoderar · gestionar desviaciones · programar el seguimiento (calidad con la lista).', desde: 3, hasta: 9, icono: 'fa-people-arrows' },
  { k: 'comunicacion', t: 'Conversación de 7 pasos', d: 'Retroalimentación: intención, conexión, hecho, preguntas poderosas, acuerdos y validarlos.', desde: 4, hasta: 7, icono: 'fa-people-group' },
  { k: 'seguimiento', t: 'Hacer seguimiento', d: 'Dejarlo solo con un mínimo esperado, quién lo ayuda, revisar seguido e ir quitando ayuda.', desde: 6, hasta: 9, icono: 'fa-route' },
  { k: 'evaluacion', t: 'Evaluación final', d: 'Rendimiento contra la curva (80 % de la meta), calidad y decisión: aprobar, extender o no continúa.', desde: 9, hasta: 9, icono: 'fa-flag-checkered' },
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
