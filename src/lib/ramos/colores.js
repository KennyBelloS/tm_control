// Códigos de color de la libreta → nombre y tono para dibujar
const T = (nombre, hex, borde) => ({ nombre, hex, borde: borde || hex })
const MAPA = {
  YW: T('Amarilla', '#F2C230'), WH: T('Blanca', '#F7F4EA', '#CFC8B0'), RD: T('Roja', '#C4122F'), RO: T('Roja', '#C4122F'),
  ROJO: T('Roja', '#C4122F'), ROJA: T('Roja', '#C4122F'), 'N ROJA': T('Roja', '#C4122F'),
  OR: T('Naranja', '#F2762E'), NARANJA: T('Naranja', '#F2762E'), PK: T('Rosada', '#F4A3BF'), DP: T('Rosa fuerte', '#D6336C'),
  FU: T('Fucsia', '#B5176B'), LV: T('Lavanda', '#B79BE3'), RLV: T('Lavanda', '#B79BE3'), 'DP-LV': T('Rosa / lavanda', '#C77DB5'),
  MARILYN: T('Marilyn', '#F3C9C0', '#D9A79D'), 'PC MARILYN': T('Marilyn', '#F3C9C0', '#D9A79D'),
  JACARANDA: T('Jacaranda', '#9B7FCB'), TY: T('Teñido', '#E8B04B'), PU: T('Morado', '#7B3FA0'), BL: T('Azul', '#5B84D6'),
  GR: T('Verde', '#6BB36F'), NB: T('Nube', '#EDE7F3', '#C9BFD6'), NV: T('Novedad', '#E7A8C4'), NP: T('Rosa claro', '#F2C3D3'),
  VS: T('Vistosa', '#E58B6D'), PP: T('Púrpura', '#8B3E8F'), TP: T('Teñido', '#E8B04B'), BW: T('Blanco', '#F7F4EA', '#CFC8B0'), PW: T('Blanco', '#F7F4EA', '#CFC8B0'),
}
export const COLOR_NEUTRO = T('Sin color anotado', '#E3708A', '#B94A66')
export function colorRosa(codigo) {
  if (!codigo) return COLOR_NEUTRO
  const k = String(codigo).trim().toUpperCase()
  return MAPA[k] || MAPA[k.split(/[-/ ]/)[0]] || T(codigo, '#D96A86', '#A94862')
}
export function oscurecer(hex, f = 0.78) {
  const n = parseInt(hex.slice(1), 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * f))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}
export function aclarar(hex, f = 0.35) {
  const n = parseInt(hex.slice(1), 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v + (255 - v) * f))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}
export const COLORES_LISTA = ['YW','WH','RD','OR','PK','DP','FU','LV','Marilyn','Jacaranda']

// Paleta para distinguir cada verde en el dibujo y en la lista (una por renglón)
export const TONOS_VERDE = ['#2F9E4F', '#1F7A4A', '#7DB84A', '#0F5C3A', '#4C9A8B', '#9BB43C', '#3B7D2E', '#58A27A']
export const TONOS_FLOR = ['#F5F0E1', '#F2C230', '#B79BE3', '#F4A3BF', '#E7A8C4', '#5B84D6', '#F2762E', '#C77DB5']

export function esClaro(hex) {
  if (!hex || hex[0] !== '#') return false
  const n = parseInt(hex.slice(1), 16)
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 215
}
