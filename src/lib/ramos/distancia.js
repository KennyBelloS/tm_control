// La libreta anota la "distancia" de cada verde: 2-1-1-1 (rosas entre cada uno) o 1y2 (entre qué rosas va).
// Aquí se separa en piezas para mostrarla y para ordenar el armado paso a paso.
export function trozos(texto) {
  if (!texto) return []
  return String(texto).split('·').map(s => s.trim()).filter(Boolean)
}
export function analizar(texto) {
  const t = trozos(texto)
  if (t.length === 1 && /^\d+(-\d+)+$/.test(t[0])) return { tipo: 'saltos', nums: t[0].split('-').map(Number) }
  if (t.length && t.every(x => /^\d+(y\d+)*$/.test(x))) return { tipo: 'posiciones', nums: t.flatMap(x => x.split('y').map(Number)) }
  return { tipo: 'texto', nums: [] }
}

// Ordena el armado: cada paso es una rosa o un verde. Solo coloca con número lo que la libreta da con números.
export function pasosArmado(ramo) {
  const rosas = []
  ;(ramo.rosas || []).filter(r => r.activo !== false).forEach(r => { for (let i = 0; i < (r.cantidad || 0); i++) rosas.push(r.color || null) })
  const N = rosas.length
  const colocados = Array.from({ length: N + 1 }, () => []) // índice = después de qué rosa (1..N)
  const alFinal = []
  ;(ramo.verdes || []).filter(v => v.activo !== false).forEach((v, vi) => {
    const a = analizar(v.distancia)
    const cant = v.cantidad || 0
    let anclas = []
    if (N > 0 && a.tipo === 'saltos') {
      let acum = 0
      anclas = a.nums.slice(0, cant).map(n => (acum += n))
    } else if (N > 0 && a.tipo === 'posiciones') {
      anclas = (a.nums.length % 2 === 0 ? a.nums.filter((_, i) => i % 2 === 0) : a.nums).slice(0, cant)
    }
    anclas = anclas.map(x => Math.min(Math.max(x, 1), N))
    for (let k = 0; k < cant; k++) {
      const paso = { tipo: 'verde', renglon: vi, v, k, ancla: anclas[k] ?? null }
      if (paso.ancla) colocados[paso.ancla].push(paso); else alFinal.push(paso)
    }
  })
  const pasos = []
  for (let i = 1; i <= N; i++) {
    pasos.push({ tipo: 'rosa', n: i, de: N, color: rosas[i - 1] })
    colocados[i].forEach(p => pasos.push(p))
  }
  alFinal.forEach(p => pasos.push(p))
  return pasos
}

// Agrupa los pasos para el modo Armar: "toma 2 rosas" · "agrega 1 clavel" …
export function fasesDe(pasos) {
  const fases = []
  let acum = null
  pasos.forEach((p, i) => {
    if (p.tipo === 'rosa') {
      if (!acum) { acum = { tipo: 'rosas', cant: 0, colores: new Map(), primera: p.n }; fases.push(acum) }
      acum.cant++; acum.ultima = p.n; acum.hasta = i + 1
      const k = p.color || '—'; acum.colores.set(k, (acum.colores.get(k) || 0) + 1)
    } else { acum = null; fases.push({ tipo: 'verde', p, hasta: i + 1 }) }
  })
  return fases
}
