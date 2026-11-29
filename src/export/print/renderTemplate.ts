/*
 * ============================================================================
 *  РЕНДЕР ШАБЛОНА В SVG (renderTemplate.ts)
 * ============================================================================
 *  Чистые функции «элемент -> строка SVG». Единицы — миллиметры:
 *  viewBox листа равен его размеру в мм, поэтому 1 единица = 1 мм.
 *  Используется и редактором (поля показываются как {{токены}}),
 *  и экспортом (токены заменяются значениями).
 * ============================================================================
 */
import { ExportFields, PrintTemplate, TemplateElement, TextElement } from './types';

export const SHEET_FONT = "Times New Roman, serif";

/** Экранирование для XML/SVG: метки и поля пользователя не ломают файл. */
export function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Числа в SVG — без хвостов вида 0.30000000000000004. */
export function num(v: number): string {
  return String(Math.round(v * 1000) / 1000);
}

/** Подстановка {{ключ}}. fields = null — оставить токены как есть. */
export function substituteFields(textValue: string, fields: ExportFields | null): string {
  if (!fields) return textValue;
  return textValue.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_m, key: string) => fields[key] ?? '');
}

/** Строки текста с уже подставленными полями. */
export function textLines(el: TextElement, fields: ExportFields | null): string[] {
  return substituteFields(el.text, fields).split('\n');
}

/** Позиции текстового блока: якорь по горизонтали и baseline каждой строки. */
export function textLayout(el: TextElement, lineCount: number): {
  anchorX: number;
  anchor: 'start' | 'middle' | 'end';
  baselines: number[];
} {
  const lineH = el.fontMm * 1.2;
  const blockH = lineCount * lineH;
  const top = el.y + (el.h - blockH) / 2;
  const baselines = Array.from({ length: lineCount }, (_, i) => top + i * lineH + el.fontMm * 0.9);
  if (el.align === 'left') return { anchorX: el.x + 0.8, anchor: 'start', baselines };
  if (el.align === 'right') return { anchorX: el.x + el.w - 0.8, anchor: 'end', baselines };
  return { anchorX: el.x + el.w / 2, anchor: 'middle', baselines };
}

/** Один элемент шаблона -> SVG-фрагмент. */
export function elementToSvg(
  el: TemplateElement,
  fields: ExportFields | null,
  opts: { showSchemeArea?: boolean } = {}
): string {
  switch (el.kind) {
    case 'rect':
      return (
        `<rect x="${num(el.x)}" y="${num(el.y)}" width="${num(el.w)}" height="${num(el.h)}" ` +
        `fill="${esc(el.fill)}" stroke="#111111" stroke-width="${num(el.strokeMm)}"/>`
      );
    case 'line':
      return (
        `<line x1="${num(el.x)}" y1="${num(el.y)}" x2="${num(el.x2)}" y2="${num(el.y2)}" ` +
        `stroke="#111111" stroke-width="${num(el.strokeMm)}" stroke-linecap="square"/>`
      );
    case 'text': {
      const lines = textLines(el, fields);
      const { anchorX, anchor, baselines } = textLayout(el, lines.length);
      const tspans = lines
        .map((ln, i) => `<tspan x="${num(anchorX)}" y="${num(baselines[i])}">${esc(ln)}</tspan>`)
        .join('');
      return (
        `<text text-anchor="${anchor}" font-family="${SHEET_FONT}" font-size="${num(el.fontMm)}" ` +
        `font-weight="${el.bold ? 'bold' : 'normal'}" font-style="${el.italic ? 'italic' : 'normal'}" ` +
        `fill="#111111">${tspans}</text>`
      );
    }
    case 'scheme':
      if (!opts.showSchemeArea) return '';
      return (
        `<rect x="${num(el.x)}" y="${num(el.y)}" width="${num(el.w)}" height="${num(el.h)}" ` +
        `fill="rgba(56,189,248,0.10)" stroke="#0284c7" stroke-width="0.4" stroke-dasharray="3 2"/>` +
        `<text x="${num(el.x + el.w / 2)}" y="${num(el.y + el.h / 2)}" text-anchor="middle" ` +
        `font-family="${SHEET_FONT}" font-size="6" fill="#0284c7">Область схемы</text>`
      );
  }
}

/** Все элементы шаблона (без обёртки <svg>). */
export function templateToSvgFragment(
  template: PrintTemplate,
  fields: ExportFields | null,
  opts: { showSchemeArea?: boolean } = {}
): string {
  return template.elements.map((el) => elementToSvg(el, fields, opts)).join('\n');
}
