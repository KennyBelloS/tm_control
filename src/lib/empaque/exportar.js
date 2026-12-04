/** Excel del día de Empaque: una hoja con el resumen por persona y otra con cada registro por hora. */
import * as XLSX from 'xlsx';
import { TIPOS, META_DE, ROL_PERSONA_LABEL } from './datos';

export function exportarDia(fecha, filas, D, metas) {
  if (!filas.length) throw new Error('No hay datos para descargar ese día.');
  const r = n => Math.round(n * 100) / 100;
  const resumen = filas.map(f => ({
    Persona: f.nombre, Código: f.codigo || '', Rol: ROL_PERSONA_LABEL[f.rol] || '', Entrada: f.inicio, Salida: f.fin, 'Horas trabajadas': r(f.horas), 'Min. almuerzo': f.minutosAlmuerzo, 'Min. tiempos muertos': f.minutosMuertos,
    ...Object.fromEntries(TIPOS.flatMap(([t, n, u]) => [[`${n} (${u})`, f.cant[t]], [`${n} por hora`, r(f.rend[t])], [`${n} % de la meta`, f.pct[t] == null ? '' : r(f.pct[t] * 100)]])),
    'Calidad %': f.calidad == null ? '' : r(f.calidad)
  }));
  const detalle = D.horas.map(x => ({ Hora: `${String(x.hora).padStart(2, '0')}:00`, Persona: x.nombre, Qué: TIPOS.find(t => t[0] === x.tipo)?.[1], Orden: x.orden || '', Cantidad: Number(x.cantidad) }));
  const muertos = D.muertos.map(x => ({ Persona: x.nombre, Cuándo: x.hora == null ? 'Fin del día' : `${String(x.hora).padStart(2, '0')}:00`, Minutos: x.minutos }));
  const metasHoja = TIPOS.map(([t, n, u]) => ({ Meta: n, 'Por hora': metas[META_DE[t]], Unidad: u }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(resumen), 'Resumen');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(detalle.length ? detalle : [{ Hora: '' }]), 'Registros por hora');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(muertos.length ? muertos : [{ Persona: '' }]), 'Tiempos muertos');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(metasHoja), 'Metas');
  XLSX.writeFile(wb, `Empaque ${fecha}.xlsx`);
}
