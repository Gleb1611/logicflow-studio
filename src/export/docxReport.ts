/*
 * ============================================================================
 *  ГЕНЕРАТОР WORD-ОТЧЁТА (.docx) — docxReport.ts
 * ============================================================================
 *  Требование научрука: «экспорт для печати или для отчёта, чтобы лабораторную
 *  сделать полегче». Эта функция собирает ГОТОВЫЙ документ Word из текущей
 *  схемы: титульная шапка, чертёж схемы (вставка EMF-совместимым способом —
 *  через PNG), таблица истинности, формулы (СДНФ/СКНФ/минимизация).
 *  Открываешь файл — переписываешь пару строк под свой вариант — лаба готова.
 *
 *  КАК ЭТО РАБОТАЕТ (легко объяснить на защите):
 *  .docx — это ZIP-архив с XML-файлами по стандарту Office Open XML:
 *    [Content_Types].xml — список типов частей;
 *    _rels/.rels          — связи корня (где главный документ);
 *    word/document.xml    — сам текст документа;
 *    word/media/scheme.png— наш чертёж;
 *    word/_rels/document.xml.rels — связи документа (ссылка на картинку).
 *  Мы собираем эти 5 файлов сами (без библиотек) и упаковываем своим
 *  мини-ZIP (zip.ts). Формат по-настоящему открывается в Word/LibreOffice.
 * ============================================================================
 */
import { CircuitAnalysis } from '../engine/analyzer';
import { buildZip } from './zip';

/** Экранирование текста для XML. */
function x(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Перевод строки в набор w:p (абзац Word). */
function p(text: string, opts: { bold?: boolean; center?: boolean; size?: number } = {}): string {
  const { bold, center, size } = opts;
  const rPr = `<w:rPr>${bold ? '<w:b/>' : ''}${size ? `<w:sz w:val="${size}"/>` : ''}</w:rPr>`;
  const jc = center ? '<w:jc w:val="center"/>' : '';
  return (
    `<w:p><w:pPr>${jc}<w:rPr>${bold ? '<w:b/>' : ''}</w:rPr></w:pPr>` +
    `<w:r>${rPr}<w:t xml:space="preserve">${x(text)}</w:t></w:r></w:p>`
  );
}

/** Пустой абзац-отступ. */
const gap = () => '<w:p/>';

/** Таблица истинности как таблица Word. */
function truthTable(analysis: CircuitAnalysis): string {
  const nIn = analysis.inputs.length;
  const nOut = analysis.outputs.length;
  const head = ['№', ...analysis.inputs.map((i) => i.label),
                ...analysis.outputs.map((o) => o.label)];

  let cells = '';
  for (const h of head) {
    cells += (
      `<w:tc><w:tcPr><w:shd w:val="clear" w:fill="E8EAF6"/></w:tcPr>` +
      `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr>` +
      `<w:t>${x(h)}</w:t></w:r></w:p></w:tc>`
    );
  }
  let table =
    `<w:tbl><w:tblPr><w:tblBorders>` +
    ['top','left','bottom','right','insideH','insideV']
      .map((e) => `<w:${e} w:val="single" w:sz="4" w:color="444444"/>`)
      .join('') +
    `</w:tblBorders></w:tblPr><w:tr>${cells}</w:tr>`;

  for (const row of analysis.rows) {
    const vals = [
      String(row.index),
      ...row.inputs.map((v) => (v ? '1' : '0')),
      ...row.outputs.map((v) => (v ? '1' : '0')),
    ];
    table += '<w:tr>';
    for (const v of vals) {
      table +=
        `<w:tc><w:p><w:pPr><w:jc w:val="center"/></w:pPr>` +
        `<w:r><w:t>${v}</w:t></w:r></w:p></w:tc>`;
    }
    table += '</w:tr>';
  }
  table += '</w:tbl>';
  void nIn; void nOut;
  return table;
}

/** Вставка картинки: relationship id + размеры в EMU.
 *  1 см = 360000 EMU; чертёж растягиваем на 16 см ширины, высота —
 *  по пропорции исходного SVG (чертёж не искажается). */
function image(relId: string, pxW: number, pxH: number): string {
  const widthEmu = 16 * 360000; // 16 см
  const heightEmu = Math.round((pxH / Math.max(pxW, 1)) * widthEmu);
  return (
    `<w:p><w:pPr><w:jc w:val="center"/></w:pPr>` +
    `<w:r><w:drawing>` +
    `<wp:inline distT="0" distB="0" distL="0" distR="0">` +
    `<wp:extent cx="${widthEmu}" cy="${heightEmu}"/>` +
    `<wp:docPr id="1" name="Схема"/>` +
    `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
    `<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:nvPicPr><pic:cNvPr id="1" name="Схема"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${widthEmu}" cy="${heightEmu}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    `</pic:pic></a:graphicData></a:graphic>` +
    `</wp:inline></w:drawing></w:r></w:p>`
  );
}

export interface DocxReportParams {
  projectName: string;
  studentName?: string;
  groupName?: string;
  /** SVG-строка чертежа (из buildSchemeSvg). */
  schemeSvg: string;
  /** Размеры чертежа в пикселях (для пропорций картинки). */
  schemeWidthPx: number;
  schemeHeightPx: number;
  /** PNG-байты чертежа (base64) — вставляются в документ. */
  schemePngBase64: string;
  /** Результат анализа (таблица истинности + формулы). */
  analysis: CircuitAnalysis | null;
  /** Список элементов схемы для перечня. */
  componentList: { type: string; label: string; count: number }[];
}

/** Собрать .docx (Uint8Array) — готовый файл для Word. */
export function buildDocxReport(params: DocxReportParams): Uint8Array {
  const {
    projectName, studentName, groupName,
    schemeSvg, schemeWidthPx, schemeHeightPx,
    schemePngBase64, analysis, componentList,
  } = params;
  void schemeSvg;

  // ---- 1. Текст документа ----
  const doc: string[] = [];
  doc.push(p('ОТЧЁТ', { bold: true, center: true, size: 32 }));
  doc.push(p('по лабораторной работе по дисциплине'));
  doc.push(p('«ЭВМ, периферийные устройства и контроллеры»', { center: true }));
  doc.push(gap());
  doc.push(p(`Тема работы: ${projectName}`, { bold: true }));
  if (studentName) doc.push(p(`Выполнил: студент ${groupName ? `группы ${groupName} ` : ''}${studentName}`));
  doc.push(gap());

  doc.push(p('1 Принципиальная схема', { bold: true }));
  doc.push(p('Схема собрана в веб-сервисе LogicFlow Studio (аналог Logic.ly / NI Multisim). '
    + 'Элементы соединены проводниками; логический уровень подсвечен толщиной линии.', {}));

  // Картинка схемы (relationship rId1 -> media/scheme.png)
  doc.push(image('rId1', schemeWidthPx, schemeHeightPx));
  doc.push(p('Рисунок 1 — Принципиальная схема устройства', { center: true }));
  doc.push(gap());

  doc.push(p('2 Перечень элементов', { bold: true }));
  for (const c of componentList) {
    doc.push(p(`— ${c.type} — ${c.count} шт.`));
  }
  doc.push(gap());

  if (analysis && analysis.canBuildTable) {
    doc.push(p('3 Таблица истинности', { bold: true }));
    doc.push(truthTable(analysis));
    doc.push(gap());

    doc.push(p('4 Аналитические формы выходных функций', { bold: true }));
    for (const f of analysis.formulas) {
      doc.push(p(`Выход ${f.outputLabel}:`, { bold: true }));
      doc.push(p(`СДНФ: ${f.sdnf.eng}`));
      doc.push(p(`СКНФ: ${f.sknf.eng}`));
      doc.push(p(`Минимизированная ДНФ (Квайн — Мак-Класки): ${f.minimizedDnf.eng}`));
      doc.push(gap());
    }
    if (analysis.hasSequentialElements) {
      doc.push(p('Примечание: схема содержит последовательностные элементы; '
        + 'таблица истинности построена для комбинационной части при нулевом '
        + 'начальном состоянии.', {}));
    }
  } else if (analysis) {
    doc.push(p('3 Таблица истинности', { bold: true }));
    doc.push(p(analysis.reason || 'Таблица истинности для этой схемы не может быть построена.'));
  }

  const documentXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ` +
    `xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<w:body>${doc.join('')}` +
    `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>` +
    `<w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701"/></w:sectPr>` +
    `</w:body></w:document>`;

  // ---- 2. Служебные части пакета ----
  const contentTypes =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Default Extension="png" ContentType="image/png"/>` +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `</Types>`;

  const rootRels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rIdDoc" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `</Relationships>`;

  const docRels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/scheme.png"/>` +
    `</Relationships>`;

  return buildZip([
    { name: '[Content_Types].xml', content: contentTypes },
    { name: '_rels/.rels', content: rootRels },
    { name: 'word/document.xml', content: documentXml },
    { name: 'word/_rels/document.xml.rels', content: docRels },
    { name: 'word/media/scheme.png', content: base64ToBytes(schemePngBase64) },
  ]);
}

/** base64 -> байты PNG (для ZIP-части word/media/scheme.png). */
function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
