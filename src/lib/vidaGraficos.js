/** Movimiento común de los gráficos ApexCharts: se dibujan poco a poco y los datos cambian con transición (sin tocar los valores). */
const ligero = typeof document !== 'undefined' && document.documentElement.dataset.gama === 'baja' && !document.documentElement.dataset.presentando;       // equipo modesto: los gráficos aparecen de una vez (en Presentar sí se mueven)
export const animacionGrafico = ligero ? { enabled: false, dynamicAnimation: { enabled: false } } : {
  enabled: true, easing: 'easeinout', speed: 1100,
  animateGradually: { enabled: true, delay: 110 },
  dynamicAnimation: { enabled: true, speed: 650 }
};
