/*
 * ============================================================================
 *  ВСТРОЕННЫЕ ШАБЛОНЫ ЛИСТА (builtinTemplates.ts)
 * ============================================================================
 *  Три готовых шаблона А3 (альбомная ориентация). Они только для чтения:
 *  чтобы изменить, пользователь нажимает «Копировать» — получается
 *  собственный шаблон, который уже можно править и сохранять.
 *
 *  ВАЖНО: «основная надпись» ниже — упрощённая, сделана «по мотивам»
 *  ГОСТ 2.104-2006 и не претендует на точное соответствие стандарту.
 * ============================================================================
 */
import { PrintTemplate, TemplateElement } from './types';

const T0 = '2026-01-01T00:00:00.000Z';

let seq = 0;
const id = (p: string) => `${p}_${++seq}`;

const rect = (
  x: number, y: number, w: number, h: number, strokeMm = 0.35, fill = 'none'
): TemplateElement => ({ id: id('r'), kind: 'rect', x, y, w, h, strokeMm, fill });

const line = (
  x: number, y: number, x2: number, y2: number, strokeMm = 0.35
): TemplateElement => ({ id: id('l'), kind: 'line', x, y, x2, y2, strokeMm });

const text = (
  x: number, y: number, w: number, h: number, t: string,
  o: { fontMm?: number; bold?: boolean; italic?: boolean; align?: 'left' | 'center' | 'right' } = {}
): TemplateElement => ({
  id: id('t'), kind: 'text', x, y, w, h, text: t,
  fontMm: o.fontMm ?? 3.2, bold: o.bold ?? false, italic: o.italic ?? false,
  align: o.align ?? 'center',
});

const schemeArea = (x: number, y: number, w: number, h: number): TemplateElement => ({
  id: id('s'), kind: 'scheme', x, y, w, h,
});

/** Основная надпись 185×55 мм, левый верхний угол в (x0, y0). */
function titleBlock(x0: number, y0: number): TemplateElement[] {
  const els: TemplateElement[] = [];
  const X = (v: number) => x0 + v;
  const Y = (v: number) => y0 + v;

  els.push(rect(X(0), Y(0), 185, 55, 0.7));

  // --- левая таблица подписей: 4 колонки (роль | ФИО | подпись | дата) ---
  [17, 38, 52].forEach((cx) => els.push(line(X(cx), Y(0), X(cx), Y(30))));
  els.push(line(X(65), Y(0), X(65), Y(55), 0.7));
  for (let r = 5; r <= 30; r += 5) els.push(line(X(0), Y(r), X(65), Y(r)));
  els.push(line(X(0), Y(30), X(65), Y(30), 0.7));

  const heads = ['Роль', 'ФИО', 'Подп.', 'Дата'];
  const cols = [0, 17, 38, 52];
  const widths = [17, 21, 14, 13];
  heads.forEach((h, i) =>
    els.push(text(X(cols[i]), Y(0), widths[i], 5, h, { fontMm: 2.6, italic: true }))
  );
  els.push(text(X(0), Y(5), 17, 5, 'Разраб.', { fontMm: 2.6, align: 'left' }));
  els.push(text(X(17), Y(5), 21, 5, '{{author}}', { fontMm: 2.8, align: 'left' }));
  els.push(text(X(52), Y(5), 13, 5, '{{date}}', { fontMm: 2.6 }));
  els.push(text(X(0), Y(10), 17, 5, 'Пров.', { fontMm: 2.6, align: 'left' }));
  els.push(text(X(17), Y(10), 21, 5, '{{reviewer}}', { fontMm: 2.8, align: 'left' }));
  els.push(text(X(0), Y(15), 17, 5, 'Т. контр.', { fontMm: 2.6, align: 'left' }));
  els.push(text(X(0), Y(20), 17, 5, 'Н. контр.', { fontMm: 2.6, align: 'left' }));
  els.push(text(X(0), Y(25), 17, 5, 'Утв.', { fontMm: 2.6, align: 'left' }));
  els.push(text(X(0), Y(30), 65, 25, 'Группа {{group}}', { fontMm: 3.6, bold: true }));

  // --- правая часть ---
  els.push(line(X(65), Y(15), X(185), Y(15), 0.7));
  els.push(text(X(65), Y(0), 120, 15, '{{doc_code}}', { fontMm: 5, bold: true }));
  els.push(line(X(125), Y(15), X(125), Y(55), 0.7));
  els.push(text(X(65), Y(15), 60, 40, '{{title}}', { fontMm: 5, bold: true }));

  // Лит. / Лист / Листов
  els.push(line(X(125), Y(20), X(185), Y(20)));
  els.push(line(X(125), Y(30), X(185), Y(30), 0.7));
  [145, 165].forEach((cx) => els.push(line(X(cx), Y(15), X(cx), Y(30))));
  els.push(text(X(125), Y(15), 20, 5, 'Лит.', { fontMm: 2.6, italic: true }));
  els.push(text(X(145), Y(15), 20, 5, 'Лист', { fontMm: 2.6, italic: true }));
  els.push(text(X(165), Y(15), 20, 5, 'Листов', { fontMm: 2.6, italic: true }));
  els.push(text(X(145), Y(20), 20, 10, '{{sheet}}', { fontMm: 3.6 }));
  els.push(text(X(165), Y(20), 20, 10, '{{sheets}}', { fontMm: 3.6 }));

  // Масштаб и организация
  els.push(line(X(125), Y(40), X(185), Y(40)));
  els.push(text(X(125), Y(30), 60, 10, 'Масштаб: {{scale}}', { fontMm: 3.2 }));
  els.push(text(X(125), Y(40), 60, 15, '{{org}}', { fontMm: 4, bold: true }));
  return els;
}

const GOST_A3: PrintTemplate = {
  id: 'builtin-gost-a3',
  name: 'А3 · рамка и основная надпись',
  description:
    'Рамка с полем для подшивки слева (20 мм) и упрощённая основная надпись 185×55 мм (по мотивам ГОСТ 2.104).',
  builtIn: true,
  format: 'A3',
  orientation: 'landscape',
  updatedAt: T0,
  elements: [
    rect(20, 5, 395, 287, 0.8),
    ...titleBlock(230, 237),
    schemeArea(25, 10, 385, 222),
  ],
};

const SIMPLE_A3: PrintTemplate = {
  id: 'builtin-simple-a3',
  name: 'А3 · простая рамка с подписью',
  description: 'Тонкая рамка по периметру и нижняя полоса: название, автор, группа, дата.',
  builtIn: true,
  format: 'A3',
  orientation: 'landscape',
  updatedAt: T0,
  elements: [
    rect(10, 10, 400, 277, 0.6),
    line(10, 272, 410, 272, 0.4),
    text(14, 272, 250, 15, '{{title}}', { fontMm: 5.5, bold: true, align: 'left' }),
    text(264, 272, 144, 7.5, '{{org}}', { fontMm: 3.2, align: 'right' }),
    text(264, 279.5, 144, 7.5, '{{author}} · гр. {{group}} · {{date}}', {
      fontMm: 3.2, align: 'right',
    }),
    schemeArea(15, 15, 390, 252),
  ],
};

const BLANK_A3: PrintTemplate = {
  id: 'builtin-blank-a3',
  name: 'А3 · чистый лист',
  description: 'Без рамки и подписей — схема по центру листа с полями 10 мм.',
  builtIn: true,
  format: 'A3',
  orientation: 'landscape',
  updatedAt: T0,
  elements: [schemeArea(10, 10, 400, 277)],
};

export const BUILTIN_TEMPLATES: PrintTemplate[] = [GOST_A3, SIMPLE_A3, BLANK_A3];
