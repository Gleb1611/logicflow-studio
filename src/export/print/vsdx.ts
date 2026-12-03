/*
 * ============================================================================
 *  ЭКСПОРТ В VISIO (.vsdx) (vsdx.ts)
 * ============================================================================
 *  .vsdx — это ZIP с XML (Open Packaging Conventions), как и .docx, поэтому
 *  собираем его тем же мини-архиватором zip.ts, без зависимостей.
 *
 *  ЧТО ВНУТРИ:
 *    — рамка, линии и подписи шаблона — НАТИВНЫЕ фигуры Visio (редактируются);
 *    — чертёж схемы — картинка PNG (фигура типа Foreign).
 *
 *  ПОЧЕМУ НЕ .vsd: старый .vsd — закрытый бинарный формат, записать его
 *  в браузере без проприетарных библиотек нельзя. Visio 2013+ открывает
 *  .vsdx, а из него можно пересохранить в .vsd командой «Сохранить как».
 *
 *  Единицы Visio — дюймы, ось Y направлена ВВЕРХ (у нас — вниз, в мм).
 * ============================================================================
 */
import { buildZip } from '../zip';
import { Rect } from './composeSheet';
import { esc, fitText, num, substituteFields } from './renderTemplate';
import { ExportFields, PrintTemplate, TextElement } from './types';

const MM = 1 / 25.4; // мм -> дюймы
const NS = 'http://schemas.microsoft.com/office/visio/2012/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

const cell = (n: string, v: string | number) => `<Cell N="${n}" V="${typeof v === 'number' ? num(v) : esc(v)}"/>`;

/** Общие ячейки позиции: PinX/PinY — центр фигуры в координатах страницы. */
function frame(x: number, y: number, w: number, h: number, pageH: number): string {
  const wIn = w * MM;
  const hIn = h * MM;
  return (
    cell('PinX', (x + w / 2) * MM) +
    cell('PinY', (pageH - (y + h / 2)) * MM) +
    cell('Width', wIn) + cell('Height', hIn) +
    cell('LocPinX', wIn / 2) + cell('LocPinY', hIn / 2)
  );
}

class ShapeIds {
  private n = 0;
  next(): number { return ++this.n; }
}

function rectShape(
  id: number, x: number, y: number, w: number, h: number,
  strokeMm: number, fill: string, pageH: number
): string {
  const wIn = w * MM;
  const hIn = h * MM;
  const hasFill = fill !== 'none';
  return (
    `<Shape ID="${id}" Type="Shape">${frame(x, y, w, h, pageH)}` +
    cell('LineWeight', strokeMm * MM) +
    cell('FillPattern', hasFill ? 1 : 0) +
    (hasFill ? cell('FillForegnd', fill) : '') +
    `<Section N="Geometry" IX="0">` + cell('NoFill', hasFill ? 0 : 1) +
    `<Row T="MoveTo" IX="1">${cell('X', 0)}${cell('Y', 0)}</Row>` +
    `<Row T="LineTo" IX="2">${cell('X', wIn)}${cell('Y', 0)}</Row>` +
    `<Row T="LineTo" IX="3">${cell('X', wIn)}${cell('Y', hIn)}</Row>` +
    `<Row T="LineTo" IX="4">${cell('X', 0)}${cell('Y', hIn)}</Row>` +
    `<Row T="LineTo" IX="5">${cell('X', 0)}${cell('Y', 0)}</Row>` +
    `</Section></Shape>`
  );
}

function lineShape(
  id: number, x1: number, y1: number, x2: number, y2: number,
  strokeMm: number, pageH: number
): string {
  const left = Math.min(x1, x2);
  const top = Math.min(y1, y2);
  const w = Math.abs(x2 - x1);
  const h = Math.abs(y2 - y1);
  // Локальные координаты: у Visio Y вверх, поэтому «верх» экрана = hIn
  const wIn = w * MM;
  const hIn = h * MM;
  const sx = x1 <= x2 ? 0 : wIn;
  const ex = x1 <= x2 ? wIn : 0;
  const sy = y1 <= y2 ? hIn : 0;
  const ey = y1 <= y2 ? 0 : hIn;
  return (
    `<Shape ID="${id}" Type="Shape">${frame(left, top, w, h, pageH)}` +
    cell('LineWeight', strokeMm * MM) +
    `<Section N="Geometry" IX="0">` + cell('NoFill', 1) +
    `<Row T="MoveTo" IX="1">${cell('X', sx)}${cell('Y', sy)}</Row>` +
    `<Row T="LineTo" IX="2">${cell('X', ex)}${cell('Y', ey)}</Row>` +
    `</Section></Shape>`
  );
}

function textShape(id: number, el: TextElement, fields: ExportFields, pageH: number): string {
  const content = substituteFields(el.text, fields);
  if (content.trim() === '') return '';
  const fontMm = fitText(el, fields).fontMm; // тот же кегль, что на картинке
  const horz = el.align === 'left' ? 0 : el.align === 'right' ? 2 : 1;
  const style = (el.bold ? 1 : 0) | (el.italic ? 2 : 0);
  return (
    `<Shape ID="${id}" Type="Shape">${frame(el.x, el.y, el.w, el.h, pageH)}` +
    cell('LinePattern', 0) + cell('FillPattern', 0) +
    cell('LeftMargin', 0.8 * MM) + cell('RightMargin', 0.8 * MM) +
    cell('TopMargin', 0) + cell('BottomMargin', 0) +
    cell('VerticalAlign', 1) +
    (el.rotate === 180 ? cell('Angle', Math.PI) : '') +
    `<Section N="Character"><Row IX="0">` +
    cell('Font', 'Times New Roman') +
    cell('Size', fontMm * MM) + cell('Style', style) + `</Row></Section>` +
    `<Section N="Paragraph"><Row IX="0">${cell('HorzAlign', horz)}</Row></Section>` +
    `<Text>${esc(content)}</Text></Shape>`
  );
}

function pictureShape(id: number, r: Rect, pageH: number): string {
  return (
    `<Shape ID="${id}" Type="Foreign">${frame(r.x, r.y, r.w, r.h, pageH)}` +
    `<ForeignData ForeignType="Bitmap" CompressionType="PNG"><Rel r:id="rId1"/></ForeignData>` +
    `</Shape>`
  );
}

export interface VsdxParams {
  template: PrintTemplate;
  fields: ExportFields;
  widthMm: number;
  heightMm: number;
  /** PNG чертежа схемы (байты) и его положение на листе. */
  schemePng: Uint8Array;
  schemeRect: Rect;
}

export function buildVsdx(p: VsdxParams): Uint8Array {
  const { template, fields, widthMm, heightMm, schemePng, schemeRect } = p;
  const ids = new ShapeIds();
  const shapes: string[] = [];

  for (const el of template.elements) {
    if (el.kind === 'rect') {
      shapes.push(rectShape(ids.next(), el.x, el.y, el.w, el.h, el.strokeMm, el.fill, heightMm));
    } else if (el.kind === 'line') {
      shapes.push(lineShape(ids.next(), el.x, el.y, el.x2, el.y2, el.strokeMm, heightMm));
    } else if (el.kind === 'text') {
      const s = textShape(ids.next(), el, fields, heightMm);
      if (s) shapes.push(s);
    }
  }
  shapes.push(pictureShape(ids.next(), schemeRect, heightMm));

  const xmlHead = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`;
  const rels = (items: string) =>
    `${xmlHead}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items}</Relationships>`;

  const contentTypes =
    `${xmlHead}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Default Extension="png" ContentType="image/png"/>` +
    `<Override PartName="/visio/document.xml" ContentType="application/vnd.ms-visio.drawing.main+xml"/>` +
    `<Override PartName="/visio/pages/pages.xml" ContentType="application/vnd.ms-visio.pages+xml"/>` +
    `<Override PartName="/visio/pages/page1.xml" ContentType="application/vnd.ms-visio.page+xml"/>` +
    `</Types>`;

  const documentXml =
    `${xmlHead}<VisioDocument xmlns="${NS}" xmlns:r="${NS_R}" xml:space="preserve">` +
    `<DocumentSettings TopPage="0" DefaultTextStyle="0" DefaultLineStyle="0" DefaultFillStyle="0"/>` +
    `<Colors/><FaceNames/>` +
    `<StyleSheets><StyleSheet ID="0" Name="No Style" NameU="No Style">` +
    cell('LineWeight', 0.01) + cell('LineColor', '#000000') + cell('LinePattern', 1) +
    cell('FillForegnd', '#FFFFFF') + cell('FillPattern', 1) +
    `</StyleSheet></StyleSheets></VisioDocument>`;

  const pagesXml =
    `${xmlHead}<Pages xmlns="${NS}" xmlns:r="${NS_R}" xml:space="preserve">` +
    `<Page ID="0" Name="Лист 1" NameU="Лист 1"><PageSheet>` +
    cell('PageWidth', widthMm * MM) + cell('PageHeight', heightMm * MM) +
    cell('PageScale', 1) + cell('DrawingScale', 1) +
    `</PageSheet><Rel r:id="rId1"/></Page></Pages>`;

  const pageXml =
    `${xmlHead}<PageContents xmlns="${NS}" xmlns:r="${NS_R}" xml:space="preserve">` +
    `<Shapes>${shapes.join('')}</Shapes></PageContents>`;

  return buildZip([
    { name: '[Content_Types].xml', content: contentTypes },
    {
      name: '_rels/.rels',
      content: rels(
        `<Relationship Id="rId1" Type="http://schemas.microsoft.com/visio/2010/relationships/document" Target="visio/document.xml"/>`
      ),
    },
    { name: 'visio/document.xml', content: documentXml },
    {
      name: 'visio/_rels/document.xml.rels',
      content: rels(
        `<Relationship Id="rId1" Type="http://schemas.microsoft.com/visio/2010/relationships/pages" Target="pages/pages.xml"/>`
      ),
    },
    { name: 'visio/pages/pages.xml', content: pagesXml },
    {
      name: 'visio/pages/_rels/pages.xml.rels',
      content: rels(
        `<Relationship Id="rId1" Type="http://schemas.microsoft.com/visio/2010/relationships/page" Target="page1.xml"/>`
      ),
    },
    { name: 'visio/pages/page1.xml', content: pageXml },
    {
      name: 'visio/pages/_rels/page1.xml.rels',
      content: rels(
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>`
      ),
    },
    { name: 'visio/media/image1.png', content: schemePng },
  ]);
}
