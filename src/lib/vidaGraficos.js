/** Movimiento común de los gráficos ApexCharts: se dibujan poco a poco y los datos cambian con transición (sin tocar los valores). */
export const animacionGrafico = {
  enabled: true, easing: 'easeinout', speed: 1100,
  animateGradually: { enabled: true, delay: 110 },
  dynamicAnimation: { enabled: true, speed: 650 }
};
