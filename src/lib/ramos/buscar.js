import { normalizar, familia, activos } from './conteo.js'
import { colorRosa } from './colores.js'

const cache = new WeakMap()
function pajar(r) {
  if (cache.has(r)) return cache.get(r)
  const vs = activos(r.verdes)
  const h = {
    codigo: normalizar(r.codigo), compuesto: normalizar(r.codigo + (r.variante || '')),
    texto: normalizar([r.cliente, r.grado, r.nota, ...vs.flatMap(v => [v.nombre, v.original, v.color, v.posicion]), ...activos(r.rosas).map(x => colorRosa(x.color).nombre)].filter(Boolean).join(' ')),
  }
  cache.set(r, h); return h
}

export function buscar(ramos, q, filtros) {
  const toks = String(q || '').trim().split(/\s+/).map(normalizar).filter(Boolean)
  const out = []
  for (const r of ramos) {
    if (r.archivado) continue
    if (filtros.familia && familia(r.codigo) !== filtros.familia) continue
    if (filtros.revisar && r.confianza === 'alta') continue
    if (filtros.verde && !activos(r.verdes).some(v => v.nombre === filtros.verde)) continue
    const h = pajar(r)
    let punt = 0, ok = true
    for (const t of toks) {
      if (h.codigo === t) punt += 100
      else if (h.compuesto === t) punt += 100
      else if (h.codigo.startsWith(t)) punt += 60
      else if (h.compuesto.includes(t)) punt += 40
      else if (h.codigo.includes(t)) punt += 30
      else if (h.texto.includes(t)) punt += 10
      else { ok = false; break }
    }
    if (ok) out.push({ r, punt })
  }
  return out
}

export function agrupar(res) {
  const m = new Map()
  for (const { r, punt } of res) { const g = m.get(r.codigo) || { codigo: r.codigo, items: [], punt: 0 }; g.items.push(r); g.punt = Math.max(g.punt, punt); m.set(r.codigo, g) }
  const num = v => (v ? parseInt(v, 10) || 0 : 0)
  for (const g of m.values()) g.items.sort((a, b) => num(a.variante) - num(b.variante) || (a.pagina || 0) - (b.pagina || 0))
  return [...m.values()].sort((a, b) => b.punt - a.punt || a.codigo.localeCompare(b.codigo, 'es', { numeric: true }))
}

export function topVerdes(ramos, n = 12) {
  const c = {}
  for (const r of ramos) if (!r.archivado) for (const nom of new Set(activos(r.verdes).map(v => v.nombre))) c[nom] = (c[nom] || 0) + 1
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n)
}
