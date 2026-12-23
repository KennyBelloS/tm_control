/**
 * v1.70.2 · Word y Excel de la ficha «Rendimientos esperados · Curva de aprendizaje».
 * Word (librería docx, perezosa): título, subtítulo, la gráfica (imagen) y una tabla por labor con barras de color.
 * Excel (ExcelJS, perezoso): las dos tablas lado a lado con barras de datos y colores de la marca.
 */
import { descargarBlob } from './descargas';

const VERDE = '166534', VERDE_OSC = '0F3D22', DORADO = 'C9932B', CREMA = 'FBF4E4', GRIS = 'F6F8F4';
const hex = c => String(c || '').replace('#', '').toUpperCase();

export async function descargarWordCurva(d, lienzo, nombre, ver = 'tabla') {
  const D = await import('docx');
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ShadingType, ImageRun, BorderStyle, HeadingLevel, PageOrientation } = D;
  const conCurva = ver !== 'tabla' && lienzo, conTabla = ver !== 'curva';
  const datos = conCurva ? new Uint8Array(await (await new Promise(ok => lienzo.toBlob(ok, 'image/png'))).arrayBuffer()) : null;
  const anchoImg = 640, altoImg = conCurva ? Math.round(anchoImg * lienzo.height / lienzo.width) : 0;
  const sinBorde = { top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E3E7E1' }, left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' } };
  const celda = (texto, { negrita = false, color = '16201A', fondo = null, alinear = AlignmentType.CENTER, tam = 21, ancho } = {}) => new TableCell({
    width: ancho ? { size: ancho, type: WidthType.PERCENTAGE } : undefined, borders: sinBorde,
    shading: fondo ? { type: ShadingType.CLEAR, color: 'auto', fill: fondo } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ alignment: alinear, children: [new TextRun({ text: String(texto), bold: negrita, color, size: tam, font: 'Calibri' })] })],
  });
  const barra = (v, max, color) => { const n = Math.max(1, Math.round(v / max * 20)); return new TableCell({ borders: sinBorde, margins: { top: 60, bottom: 60, left: 100, right: 60 },
    children: [new Paragraph({ children: [new TextRun({ text: '█'.repeat(n), color, size: 18, font: 'Calibri' }), new TextRun({ text: '░'.repeat(20 - n), color: 'E3E7E1', size: 18, font: 'Calibri' })] })] }); };
  const bloques = [];
  for (const p of d.procesos) {
    const c = hex(p.color), max = Math.max(p.meta || 0, ...p.filas.map(f => f.tallos)) || 1;
    bloques.push(new Paragraph({ spacing: { before: 280, after: 80 }, children: [
      new TextRun({ text: `${p.titulo}  `, bold: true, size: 32, color: c, font: 'Calibri' }),
      new TextRun({ text: `${p.quien} · meta ${p.meta || '—'} t/h · ${p.dias} días`, size: 22, color: '5D6B61', font: 'Calibri' })] }));
    bloques.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [
      new TableRow({ tableHeader: true, children: [celda('Día', { negrita: true, color: 'FFFFFF', fondo: c, ancho: 10 }), celda('% mín. calidad', { negrita: true, color: 'FFFFFF', fondo: c, ancho: 16 }), celda('% mín. rendimiento', { negrita: true, color: 'FFFFFF', fondo: c, ancho: 18 }), celda('Rendimiento mín. esperado (tallos/h)', { negrita: true, color: 'FFFFFF', fondo: c, ancho: 22 }), celda('', { fondo: c, ancho: 34 })] }),
      ...p.filas.map((f, i) => { const fin = i === p.filas.length - 1, fondo = fin ? CREMA : i % 2 ? GRIS : null; return new TableRow({ children: [
        celda(`Día ${f.dia}`, { negrita: true, color: VERDE, fondo }), celda(f.calidad != null ? `${f.calidad} %` : '—', { fondo }), celda(f.pct != null ? `${f.pct} %` : '—', { fondo }),
        celda(f.tallos, { negrita: true, tam: 26, fondo }), barra(f.tallos, max, c)] }); }),
    ] }));
    bloques.push(new Paragraph({ spacing: { before: 60 }, children: [new TextRun({ text: p.auto ? `Curva automática: el día ${p.dias} llega al ${p.pctFinal} % de la meta.` : 'Tabla ajustada a mano en Configuración.', italics: true, size: 18, color: '6B776E', font: 'Calibri' })] }));
  }
  if (!conTabla) bloques.length = 0;
  const doc = new Document({
    creator: 'Torremolinos Control', title: `${d.titulo} · ${d.subtitulo}`,
    sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 900, right: 900 } } }, children: [
      new Paragraph({ children: [new TextRun({ text: 'TORREMOLINOS · FORMACIÓN', bold: true, size: 18, color: DORADO, font: 'Calibri', characterSpacing: 40 })] }),
      new Paragraph({ heading: HeadingLevel.TITLE, spacing: { after: 40 }, children: [new TextRun({ text: d.titulo, bold: true, size: 60, color: VERDE_OSC, font: 'Calibri' })] }),
      new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: d.subtitulo, size: 28, color: '22883F', font: 'Calibri' })] }),
      new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: VERDE, space: 4 } }, spacing: { after: 200 }, children: [new TextRun({ text: `Vigente al ${d.fecha}`, size: 18, color: '6B776E', font: 'Calibri' })] }),
      ...(conCurva ? [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 160, after: 120 }, children: [new ImageRun({ type: 'png', data: datos, transformation: { width: anchoImg, height: altoImg } })] })] : []),
      ...bloques,
      new Paragraph({ spacing: { before: 240 }, children: [new TextRun({ text: 'Cada día, la persona en formación debe llegar al menos a esos tallos por hora. Fuente: Configuración → Curva de aprendizaje.', size: 18, color: '6B776E', font: 'Calibri' })] }),
    ] }],
  });
  const blob = await Packer.toBlob(doc);
  descargarBlob(blob, `${nombre}.docx`);
  void PageOrientation;
}

export async function descargarExcelCurva(d, nombre, ver = 'tabla', lienzo = null) {
  const { default: ExcelJS } = await import('exceljs/dist/exceljs.min.js');
  const wb = new ExcelJS.Workbook(); wb.creator = 'Torremolinos Control';
  const ws = wb.addWorksheet('Rendimientos esperados', { views: [{ showGridLines: false }], pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1 } });
  const ancho = [8, 11, 13, 15, 20, 3, 8, 11, 13, 15, 20];
  ancho.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.mergeCells('A1:K1'); ws.mergeCells('A2:K2'); ws.mergeCells('A3:K3');
  Object.assign(ws.getCell('A1'), { value: 'TORREMOLINOS · FORMACIÓN' }); ws.getCell('A1').font = { bold: true, size: 10, color: { argb: 'FF' + DORADO } };
  ws.getCell('A2').value = d.titulo; ws.getCell('A2').font = { bold: true, size: 24, color: { argb: 'FF' + VERDE_OSC } }; ws.getRow(2).height = 34;
  ws.getCell('A3').value = `${d.subtitulo} · vigente al ${d.fecha}`; ws.getCell('A3').font = { size: 12, color: { argb: 'FF22883F' } };
  ws.getRow(3).border = {}; for (let c = 1; c <= 11; c++) ws.getCell(3, c).border = { bottom: { style: 'medium', color: { argb: 'FF' + VERDE } } };
  if (ver !== 'curva') d.procesos.forEach((p, k) => {
    const c0 = k === 0 ? 1 : 7, c = 'FF' + hex(p.color), f0 = 5;
    ws.mergeCells(f0, c0, f0, c0 + 4);
    const t = ws.getCell(f0, c0); t.value = `${p.titulo} · ${p.quien}`; t.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c } }; t.alignment = { vertical: 'middle', indent: 1 };
    ws.getRow(f0).height = 26;
    ws.mergeCells(f0 + 1, c0, f0 + 1, c0 + 4);
    const s = ws.getCell(f0 + 1, c0); s.value = `Meta ${p.meta || '—'} t/h · ${p.dias} días · ${p.auto ? `curva automática (día ${p.dias} = ${p.pctFinal} % de la meta)` : 'ajustada a mano'}`; s.font = { size: 10, italic: true, color: { argb: 'FF5D6B61' } };
    ['Día', '% mín. calidad', '% mín. rendimiento', 'Rendimiento mín. esperado', ''].forEach((h, i) => { const x = ws.getCell(f0 + 2, c0 + i); x.value = h; x.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + VERDE_OSC } }; x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });
    ws.getRow(f0 + 2).height = 28;
    p.filas.forEach((f, i) => {
      const r = f0 + 3 + i, fin = i === p.filas.length - 1;
      const vals = [`Día ${f.dia}`, f.calidad != null ? f.calidad / 100 : null, f.pct != null ? f.pct / 100 : null, f.tallos, f.tallos];
      vals.forEach((v, j) => { const x = ws.getCell(r, c0 + j); x.value = v ?? '—'; x.alignment = { horizontal: 'center', vertical: 'middle' };
        x.font = { bold: j === 0 || j === 3, size: j === 3 ? 13 : 11, color: { argb: j === 0 ? 'FF' + VERDE : 'FF16201A' } };
        if ((j === 1 || j === 2) && v != null) x.numFmt = '0%';
        if (j === 4) x.font = { size: 1, color: { argb: 'FFFFFFFF' } };   // la barra va sola, sin número
        x.border = { bottom: { style: 'thin', color: { argb: 'FFE3E7E1' } } };
        if (fin) x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + CREMA } }; });
      ws.getRow(r).height = 22;
    });
    const col = ws.getColumn(c0 + 4).letter, r1 = f0 + 3, r2 = f0 + 2 + p.filas.length;
    ws.addConditionalFormatting({ ref: `${col}${r1}:${col}${r2}`, rules: [{ type: 'dataBar', priority: 1, cfvo: [{ type: 'num', value: 0 }, { type: 'num', value: p.meta || Math.max(...p.filas.map(f => f.tallos)) }], color: { argb: c }, gradient: false, showValue: false }] });
  });
  const conTabla = ver !== 'curva';
  let ultima = conTabla ? 8 + Math.max(...d.procesos.map(p => p.filas.length)) + 1 : 5;
  if (ver !== 'tabla' && lienzo) {          // la curva como imagen dentro de la hoja
    const png = lienzo.toDataURL('image/png'), anchoPx = 900, altoPx = Math.round(anchoPx * lienzo.height / lienzo.width);
    const img = wb.addImage({ base64: png, extension: 'png' });
    ws.addImage(img, { tl: { col: 0, row: ultima - 1 }, ext: { width: anchoPx, height: altoPx } });
    ultima += Math.ceil(altoPx / 20) + 1;
  }
  ws.mergeCells(ultima, 1, ultima + 1, 11);
  const nota = ws.getCell(ultima, 1); nota.value = 'Cada día, la persona en formación debe llegar al menos a esos tallos por hora. Fuente: Configuración → Curva de aprendizaje.';
  nota.font = { size: 10, italic: true, color: { argb: 'FF6B776E' } }; nota.alignment = { wrapText: true, vertical: 'top' };
  // hoja 2: los datos en filas (para filtrar o graficar)
  const w2 = wb.addWorksheet('Datos');
  w2.columns = [{ header: 'Labor', key: 'l', width: 16 }, { header: 'Día', key: 'd', width: 8 }, { header: '% mín. calidad', key: 'c', width: 16 }, { header: '% mín. rendimiento', key: 'p', width: 18 }, { header: 'Rendimiento mín. esperado (tallos/h)', key: 't', width: 30 }, { header: 'Meta tallos/h', key: 'm', width: 14 }];
  w2.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; w2.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + VERDE } };
  d.procesos.forEach(p => p.filas.forEach(f => w2.addRow({ l: p.titulo, d: f.dia, t: f.tallos, p: f.pct != null ? f.pct / 100 : null, c: f.calidad != null ? f.calidad / 100 : null, m: p.meta })));
  w2.getColumn('p').numFmt = '0%'; w2.getColumn('c').numFmt = '0%';
  const buf = await wb.xlsx.writeBuffer();
  descargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${nombre}.xlsx`);
}
