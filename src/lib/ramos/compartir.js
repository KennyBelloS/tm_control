import { activos, conteo } from './conteo.js'
import { colorRosa } from './colores.js'

export function textoReceta(r) {
  const c = conteo(r)
  const rosas = activos(r.rosas).map(x => `${x.cantidad} ${colorRosa(x.color).nombre.toLowerCase()}`).join(' + ')
  const l = [`*${r.codigo}* · ${r.variante ? `Receta ${r.variante}` : 'Receta única'}${r.cliente ? ` · ${r.cliente}` : ''}${r.grado ? ` · grado ${r.grado}` : ''}`,
    `${c.rosas} rosas${rosas ? ` (${rosas})` : ''} + ${c.verdes} verdes = *${c.total}*`, '']
  for (const v of activos(r.verdes)) l.push(`• ${v.cantidad} ${v.nombre}${v.color ? ` ${v.color}` : ''}${v.distancia ? ` — distancia ${v.distancia}` : ''}${v.posicion ? ` — ${v.posicion}` : ''}`)
  if (r.nota) l.push('', `Nota: ${r.nota}`)
  return l.join('\n')
}
export async function compartir(r) {
  const text = textoReceta(r)
  try { if (navigator.share) { await navigator.share({ title: `${r.codigo}`, text }); return 'compartido' } } catch (e) { if (e?.name === 'AbortError') return 'cancelado' }
  try { await navigator.clipboard.writeText(text); return 'copiado' } catch { return 'error' }
}
