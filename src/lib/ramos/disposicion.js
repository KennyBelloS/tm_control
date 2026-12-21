// Dónde se dibuja cada rosa y cada verde (sin React, se puede probar aparte)
import { colorRosa, TONOS_VERDE, TONOS_FLOR } from './colores.js'
const ANGULO_ORO = 2.399963

export function tonoVerde(v, indice) {
  if (v.tipo === 'follaje') return TONOS_VERDE[indice % TONOS_VERDE.length]
  if (v.color) return colorRosa(v.color).hex
  return TONOS_FLOR[indice % TONOS_FLOR.length]
}

export function disponer(pasos, renglones) {
  const rosas = pasos.filter(p => p.tipo === 'rosa')
  const N = rosas.length
  const rr = 30
  const pos = rosas.map((_, i) => ({ ang: i * ANGULO_ORO, rad: 33 * Math.sqrt(i) }))
  const rmax = Math.max(0, ...pos.map(p => p.rad)) + rr
  const escala = Math.min(1.45, 118 / Math.max(rmax, 1))
  const anillo = rmax * escala + 8
  const rosasXY = pos.map((p, i) => ({ x: Math.cos(p.ang) * p.rad * escala, y: Math.sin(p.ang) * p.rad * escala, r: rr * escala, ang: p.ang, i }))

  const contador = {}
  let sinAncla = 0
  const piezas = pasos.map((p, idx) => {
    if (p.tipo === 'rosa') return { ...p, idx, ...rosasXY[p.n - 1], color: colorRosa(p.color) }
    const ren = renglones[p.renglon]
    const j = (contador[p.renglon] = (contador[p.renglon] ?? -1) + 1)
    let ang
    if (p.ancla) ang = rosasXY[p.ancla - 1].ang + 0.35 + j * 0.2
    else { ang = (sinAncla++) * 0.9 + 0.4 }
    const sube = (idx % 3) * 9
    const rad = anillo + 16 + sube
    const L = anillo * 0.75 + 8
    return { ...p, idx, ang, x: Math.cos(ang) * rad, y: Math.sin(ang) * rad, tx: -Math.cos(ang) * L, ty: -Math.sin(ang) * L, tono: tonoVerde(ren, p.renglon), tipoV: ren.tipo }
  })
  return { piezas, rosas: rosasXY, N, anillo, extension: anillo + 70 }
}
