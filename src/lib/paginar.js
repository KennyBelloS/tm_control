/**
 * Supabase entrega MÁXIMO 1.000 filas por consulta. Para tablas que crecen (Histórico, bloques, asignaciones,
 * clasificación por hora…) se pide por páginas hasta traer TODO. `construir` debe devolver la consulta ya filtrada
 * y con un orden estable (por ejemplo fecha + id), para que ninguna fila se repita ni se salte entre páginas.
 */
export async function paginar(construir, tam = 1000) {
  const todo = [];
  for (let desde = 0; ; desde += tam) {
    const { data, error } = await construir().range(desde, desde + tam - 1);
    if (error) throw error;
    const lote = data || [];
    todo.push(...lote);
    if (lote.length < tam) break;
  }
  return todo;
}
