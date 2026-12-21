/** Recetas de ramos · reglas puras (vienen de «ramos-finca»). */
// Reglas puras: cuántas rosas, cuántos verdes y cuántos entre los dos
export const activos = (xs = []) => xs.filter(x => x.activo !== false)
const suma = xs => xs.reduce((a, x) => a + (Number(x.cantidad) || 0), 0)

export function conteo(ramo, modo = 'todo') {
  const rosas = suma(activos(ramo.rosas))
  const vs = activos(ramo.verdes)
  const follaje = suma(vs.filter(v => v.tipo === 'follaje'))
  const relleno = suma(vs.filter(v => v.tipo !== 'follaje'))
  const verdes = modo === 'follaje' ? follaje : follaje + relleno
  return {
    rosas, verdes, follaje, relleno,
    total: rosas + verdes,
    sinRosas: activos(ramo.rosas).length === 0,
    inferidos: vs.some(v => v.inferida),
  }
}

export function normalizar(s = '') {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '')
}
export const familia = codigo => (codigo || '?').charAt(0).toUpperCase()
