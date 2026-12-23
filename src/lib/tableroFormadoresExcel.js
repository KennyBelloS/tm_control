/**
 * v1.70.0 · Excel del tablero de formadores: 4 hojas (Formadores, Personas, Día a día, Cómo se calcula).
 * ExcelJS se descarga solo al pedir el archivo. Colores de la marca.
 */
import { descargarBlob } from './descargas';
import { SEMAFORO, PROCESOS, ESTADOS, fLarga } from './formacion';

const VERDE = 'FF166534', VERDE_OSC = 'FF0F3D22', VERDE_CLARO = 'FFE6F4EA', DORADO = 'FFC9932B', DORADO_CLARO = 'FFFBF4E4', VINO_CLARO = 'FFFBECEF', GRIS = 'FFF4F5F2';
const SEM_COLOR = { destacado: 'FFD8F0DE', en_camino: VERDE_CLARO, atencion: DORADO_CLARO, riesgo: VINO_CLARO, sin_datos: GRIS };
const pct = v => (v == null ? null : Math.round(v * 1000) / 1000);

function hoja(wb, nombre, titulo, sub, columnas, filas, { anchoFijo } = {}) {
  const ws = wb.addWorksheet(nombre, { views: [{ state: 'frozen', ySplit: 4 }] });
  ws.mergeCells(1, 1, 1, columnas.length); ws.mergeCells(2, 1, 2, columnas.length);
  const t = ws.getCell(1, 1); t.value = titulo; t.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE_OSC } }; t.alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(1).height = 28;
  const s = ws.getCell(2, 1); s.value = sub; s.font = { italic: true, size: 10, color: { argb: 'FF4B584F' } }; s.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DORADO_CLARO } }; s.alignment = { wrapText: true, vertical: 'middle', indent: 1 };
  ws.getRow(2).height = 30;
  const cab = ws.getRow(4);
  columnas.forEach((c, i) => {
    const celda = cab.getCell(i + 1); celda.value = c.t;
    celda.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE } };
    celda.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; celda.border = { bottom: { style: 'medium', color: { argb: DORADO } } };
    ws.getColumn(i + 1).width = anchoFijo || c.w || 14;
  });
  cab.height = 34;
  filas.forEach((f, k) => {
    const row = ws.getRow(5 + k);
    columnas.forEach((c, i) => {
      const celda = row.getCell(i + 1); const v = c.v(f); celda.value = v == null ? '—' : v;
      if (c.fmt && v != null) celda.numFmt = c.fmt;
      celda.alignment = { vertical: 'middle', horizontal: i === 0 || c.izq ? 'left' : 'center', wrapText: !!c.envolver };
      celda.border = { bottom: { style: 'thin', color: { argb: 'FFE3E7E1' } } };
      const color = c.color?.(f); if (color) celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
      else if (k % 2) celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFBF8' } };
    });
  });
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: columnas.length } };
  return ws;
}

export async function descargarExcelFormadores({ filas, totales, ver, proceso, temporada, hoy }) {
  const { default: ExcelJS } = await import('exceljs/dist/exceljs.min.js');
  const wb = new ExcelJS.Workbook(); wb.creator = 'Torremolinos Control'; wb.created = new Date();
  const alcance = `${ver === 'todas' ? 'En formación y cerradas de los últimos 120 días' : 'Solo personas en formación ahora'}${proceso ? ` · ${PROCESOS[proceso]}` : ''} · ${temporada?.nombre || ''} · corte ${fLarga(hoy)}`;

  hoja(wb, 'Formadores', 'Tablero de formadores · cómo le va a cada formador con sus personas', alcance, [
    { t: 'Formador', v: f => f.formadora, w: 26 },
    { t: 'En formación', v: f => f.activos, w: 11 },
    { t: 'Flor nacional (aún no cuenta)', v: f => f.nacional, w: 13 },
    { t: 'Destacado', v: f => f.sem.destacado, w: 10, color: () => SEM_COLOR.destacado }, { t: 'En camino', v: f => f.sem.en_camino, w: 10, color: () => SEM_COLOR.en_camino },
    { t: 'Atención', v: f => f.sem.atencion, w: 10, color: () => SEM_COLOR.atencion }, { t: 'En riesgo', v: f => f.sem.riesgo, w: 10, color: () => SEM_COLOR.riesgo }, { t: 'Sin datos aún', v: f => f.sem.sin_datos, w: 10 },
    { t: '% en meta', v: f => pct(f.enMeta), fmt: '0%', w: 10 },
    { t: '% de lo esperado (prom.)', v: f => (f.promPct == null ? null : f.promPct / 100), fmt: '0%', w: 12 },
    { t: 'Desviación prom. (t/h)', v: f => f.promDesv, w: 12 },
    { t: 'Días hasta el estándar (prom.)', v: f => (f.diasEstandar == null ? null : Math.round(f.diasEstandar * 10) / 10), w: 13 },
    { t: 'Calidad prom.', v: f => pct(f.calidad), fmt: '0.0%', w: 10 },
    { t: 'Ayuda frecuente prom.', v: f => (f.afProm == null ? null : f.afProm / 100), fmt: '0%', w: 11 },
    { t: 'Devoluciones', v: f => f.devTotal, w: 11 },
    { t: 'Bitácora al día', v: f => pct(f.bitacora), fmt: '0%', w: 10 },
    { t: 'Temas del plan vistos (prom.)', v: f => pct(f.temas), fmt: '0%', w: 12 },
    { t: 'Aprobadas', v: f => f.aprobadas, w: 10 }, { t: 'No continúa', v: f => f.noContinua, w: 10 },
    { t: 'Aprobación', v: f => pct(f.aprobacion), fmt: '0%', w: 10 },
  ], [...filas, { formadora: 'TOTAL', activos: totales.activos, nacional: totales.nacional, sem: totales.sem, enMeta: totales.enMeta, promPct: totales.promPct, promDesv: null, diasEstandar: null, calidad: null, afProm: null, devTotal: null, bitacora: null, temas: null, aprobadas: totales.aprobadas, noContinua: totales.noContinua, aprobacion: totales.aprobacion }]);

  const personas = filas.flatMap(f => f.personas);
  hoja(wb, 'Personas', 'Cada persona en formación', alcance, [
    { t: 'Persona', v: p => p.nombre, w: 30 }, { t: 'Formador', v: p => p.formadora, w: 22 }, { t: 'Línea', v: p => p.linea, w: 12 },
    { t: 'Labor', v: p => PROCESOS[p.proceso] || p.proceso, w: 13 }, { t: 'Estado', v: p => ESTADOS[p.estado] || p.estado, w: 14 },
    { t: 'Ingresó', v: p => (p.ingreso ? fLarga(p.ingreso) : null), w: 11 }, { t: 'Comenzó formación', v: p => (p.inicio ? fLarga(p.inicio) : null), w: 12 },
    { t: 'Día', v: p => (p.estado === 'formacion' ? `${p.dia} de ${p.n}` : `${p.n} días`), w: 9 },
    { t: 'Semáforo', v: p => SEMAFORO[p.semaforo]?.t, w: 13, color: p => SEM_COLOR[p.semaforo] },
    { t: 'Último rend. (t/h)', v: p => p.ultimo, w: 11 }, { t: '% esperado último día', v: p => (p.ultimoPct == null ? null : p.ultimoPct / 100), fmt: '0%', w: 11 },
    { t: '% esperado prom.', v: p => (p.promPct == null ? null : p.promPct / 100), fmt: '0%', w: 10 }, { t: 'Desviación prom.', v: p => p.promDesv, w: 10 },
    { t: 'Proyección último día', v: p => p.proy, w: 11 }, { t: 'Estándar', v: p => p.estandar, w: 9 }, { t: 'Llegó al estándar el día', v: p => p.alcanzo, w: 11 },
    { t: 'Días trabajados', v: p => p.trabajados, w: 9 }, { t: 'Sin registro / faltas', v: p => p.ausencias, w: 10 }, { t: 'Días en pareja', v: p => p.diasPareja, w: 9 },
    { t: 'Calidad prom.', v: p => pct(p.calidad), fmt: '0.0%', w: 10 }, { t: 'Ayuda frecuente', v: p => (p.afProm == null ? null : p.afProm / 100), fmt: '0%', w: 10 },
    { t: 'Devoluciones', v: p => p.devTotal, w: 10 }, { t: 'Bitácora al día', v: p => pct(p.bitacora), fmt: '0%', w: 10 }, { t: 'Temas vistos', v: p => pct(p.temas), fmt: '0%', w: 9 },
    { t: 'Qué hacer', v: p => p.accion, w: 46, izq: true, envolver: true },
  ], personas);

  const N = Math.max(0, ...personas.map(p => p.n));
  const dias = Array.from({ length: N }, (_, i) => i + 1);
  hoja(wb, 'Día a día', 'Rendimiento de cada día de curva (t/h) · entre paréntesis lo esperado', `${alcance}. En clasificación, el día en pareja cuenta lo del bonchador.`, [
    { t: 'Persona', v: p => p.nombre, w: 30 }, { t: 'Formador', v: p => p.formadora, w: 20 },
    ...dias.map(n => ({ t: `Día ${n}`, w: 13, v: p => { const d = p.a.dias.find(x => x.n === n); if (!d) return null; if (d.rend != null) return `${d.rend}${d.esperado ? ` (${d.esperado})` : ''}${d.pareja ? ' · pareja' : ''}`; return d.futuro ? '' : d.falta ? 'No vino' : d.festivo ? 'Festivo' : d.flor === 'nacional' ? 'Nacional' : d.sinRegistro ? 'No registrado' : 'Sin dato'; },
      color: p => { const d = p.a.dias.find(x => x.n === n); return d?.pct == null ? null : d.pct >= 100 ? SEM_COLOR.destacado : d.pct >= 90 ? SEM_COLOR.atencion : SEM_COLOR.riesgo; } })),
  ], personas);

  const reglas = [
    ['% en meta', 'Personas en formación con semáforo «Destacado» o «En camino» ÷ las que ya tienen datos.'],
    ['% de lo esperado', 'Rendimiento del día ÷ lo esperado ese día según la Curva de aprendizaje (Configuración). Se promedia por persona y luego por formador.'],
    ['Desviación', 'Rendimiento − esperado, en tallos por hora (+5 por encima, −5 por debajo).'],
    ['Semáforo', 'Las mismas reglas de Formación: último día con mínimo, dos días seguidos bajo 90 %, días sin registro, proyección y ayuda frecuente.'],
    ['Pareja (clasificación)', 'El día que un clasificador trabaja con un bonchador toma el rendimiento, las devoluciones y la calidad del bonchador.'],
    ['Días hasta el estándar', 'Día de curva en que la persona alcanzó el estándar de salida (promedio de quienes lo alcanzaron).'],
    ['Bitácora al día', 'Días pasados con la bitácora anotada ÷ días pasados de sus personas.'],
    ['Aprobación', 'Aprobadas ÷ (aprobadas + no continúa), de las formaciones cerradas en los últimos 120 días. Las canceladas no cuentan.'],
    ['Flor nacional', 'Personas que ya ingresaron pero todavía no empiezan la formación: no cuentan en los promedios.'],
  ];
  const ws = wb.addWorksheet('Cómo se calcula'); ws.getColumn(1).width = 26; ws.getColumn(2).width = 110;
  ws.getCell(1, 1).value = 'Cómo se calcula cada número'; ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: VERDE_OSC } };
  reglas.forEach(([a, b], i) => { ws.getCell(3 + i, 1).value = a; ws.getCell(3 + i, 1).font = { bold: true, color: { argb: VERDE } }; ws.getCell(3 + i, 2).value = b; ws.getCell(3 + i, 2).alignment = { wrapText: true }; });

  const buf = await wb.xlsx.writeBuffer();
  descargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Tablero de formadores ${hoy}.xlsx`);
}
