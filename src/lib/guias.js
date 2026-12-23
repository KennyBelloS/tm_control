/**
 * GUÍAS EN VIDEO — videos reales de la app (grabados sobre la copia de prueba, con leyendas en español) que viven en public/guias/.
 * Se abren SOLAS la primera vez que alguien entra a Bonificaciones / Formación en cada temporada (y al activar una temporada en Configuración);
 * después siempre están en el botón «Video guía» de cada módulo. Lo visto se recuerda en este navegador (localStorage).
 * Los capítulos (segundo de inicio) permiten saltar directo a cada parte.
 */
export const GUIAS = {
  bonificaciones: {
    titulo: 'Cómo se usa Bonificaciones',
    src: '/guias/bonificaciones.mp4',
    poster: '/guias/bonificaciones.jpg',
    capitulos: [
      { t: 6.0, titulo: "Cómo funciona", parte: true },
      { t: 23.9, titulo: "De dónde sale cada dato" },
      { t: 39.8, titulo: "Qué Excel se sube y sus columnas" },
      { t: 55.7, titulo: "Rol → paquete → escalón" },
      { t: 72.8, titulo: "Parte 1 · Preparar la temporada (una vez)", parte: true },
      { t: 115.2, titulo: "Paso 2: Inicio → «¿Qué falta?»" },
      { t: 122.7, titulo: "Paso 3: Pestaña Personas" },
      { t: 172.9, titulo: "Paso 4: Parámetros → «Valores generales»" },
      { t: 255.2, titulo: "Parte 2 · Cada día (se revisa el día anterior)", parte: true },
      { t: 270.9, titulo: "Paso 1: Asistencia" },
      { t: 356.2, titulo: "Paso 2: Horas extras" },
      { t: 407.2, titulo: "Paso 3: Calidad" },
      { t: 428.7, titulo: "Paso 4: Día a día" },
      { t: 512.4, titulo: "Paso 5: Parejas" },
      { t: 526.8, titulo: "Paso 6: Resumen → «Por revisar»" },
      { t: 539.0, titulo: "Paso 7: Diario" },
      { t: 575.7, titulo: "Parte 2 · Ficha del día: cuánto gana y por qué", parte: true },
      { t: 633.0, titulo: "Ficha: clasificador (pareja)" },
      { t: 662.4, titulo: "Ficha: patinador (% de línea)" },
      { t: 681.2, titulo: "Ficha: empaque" },
      { t: 699.4, titulo: "Ficha: quien no vino" },
      { t: 725.8, titulo: "Parte 3 · Cierre del período de pago", parte: true },
      { t: 740.5, titulo: "Liquidación" },
      { t: 776.4, titulo: "Corte de pago y Excel" }
    ]
  },
  formacion: {
    titulo: 'Cómo se usa Formación',
    rev: 9,   // v1.70.0: Parte 8 · Lo nuevo (ingreso y flor nacional, control por formador y parejas, plan de trabajo, Material, tablero de formadores) → se abre una vez más
    src: '/guias/formacion.mp4',
    poster: '/guias/formacion.jpg',
    capitulos: [
      { t: 6.0, titulo: "Cómo funciona Formación", parte: true },
      { t: 23.1, titulo: "De dónde salen los datos" },
      { t: 37.1, titulo: "El semáforo" },
      { t: 50.0, titulo: "La rutina" },
      { t: 64.1, titulo: "Parte 1 · Lo esperado: la curva (una vez)", parte: true },
      { t: 76.9, titulo: "Meta, días y % final" },
      { t: 98.3, titulo: "Ajustar a mano" },
      { t: 119.2, titulo: "Parte 2 · Cuando llega una persona nueva", parte: true },
      { t: 130.5, titulo: "Poner en formación" },
      { t: 202.6, titulo: "Parte 3 · Cada día: la bitácora", parte: true },
      { t: 243.5, titulo: "Código temporal" },
      { t: 254.9, titulo: "Editar un día" },
      { t: 281.8, titulo: "Ayuda frecuente" },
      { t: 304.4, titulo: "Plan de hoy" },
      { t: 322.1, titulo: "Parte 4 · Cada mañana: seguimiento", parte: true },
      { t: 333.8, titulo: "Qué hacer hoy" },
      { t: 341.8, titulo: "Mapa de días" },
      { t: 354.4, titulo: "Curva del grupo" },
      { t: 362.9, titulo: "Matriz de decisión" },
      { t: 377.4, titulo: "Parte 5 · Decidir", parte: true },
      { t: 389.1, titulo: "Decidir" },
      { t: 410.2, titulo: "Parte 6 · Enseñar: Dojos, Ruta y Material", parte: true },
      { t: 446.5, titulo: "Una lección" },
      { t: 455.7, titulo: "Retos" },
      { t: 478.4, titulo: "Formador y cartilla" },
      { t: 504.5, titulo: "Reglas de oro y evaluación" },
      { t: 515.4, titulo: "Ruta de formación" },
      { t: 529.1, titulo: "Presentar los 10 dojos" },
      { t: 610.6, titulo: "La cartilla" },
      { t: 645.9, titulo: "Material" },
      { t: 665.0, titulo: "Parte 7 · Recetas de ramos y Aprendizaje", parte: true },
      { t: 671.7, titulo: "Formación · Aprendizaje" },
      { t: 689.9, titulo: "Buscar una receta" },
      { t: 723.0, titulo: "La receta" },
      { t: 744.9, titulo: "Regla de armado" },
      { t: 759.1, titulo: "Armar ahora" },
      { t: 778.8, titulo: "Corregir, fotos e historial" },
      { t: 819.4, titulo: "En temporada: Recetas dentro de Formación" },
      { t: 837.1, titulo: "Parte 8 · Lo nuevo de Formación", parte: true },
      { t: 841.6, titulo: "Ingreso y flor nacional" },
      { t: 866.2, titulo: "Control por formador y parejas" },
      { t: 908.9, titulo: "Plan de trabajo" },
      { t: 949.8, titulo: "Plan de hoy" },
      { t: 959.7, titulo: "Material: la caja de herramientas" },
      { t: 997.5, titulo: "Tablero de formadores" },
      { t: 1034.9, titulo: "Resumen" },
    ]
  }
};

const llave = (modulo, temporadaId) => `tm_guia_${modulo}${GUIAS[modulo]?.rev ? `_r${GUIAS[modulo].rev}` : ''}_${temporadaId ?? 'sin'}`;
export function guiaVista(modulo, temporadaId) { try { return localStorage.getItem(llave(modulo, temporadaId)) === '1'; } catch { return true; } }
export function marcarGuiaVista(modulo, temporadaId) { try { localStorage.setItem(llave(modulo, temporadaId), '1'); } catch { /* sin almacenamiento: no pasa nada */ } }

/** Pide abrir una guía desde cualquier parte (Configuración la usa al activar la temporada). */
export function abrirGuia(modulo, temporadaId = null) { window.dispatchEvent(new CustomEvent('tm-guia', { detail: { modulo, temporadaId } })); }
