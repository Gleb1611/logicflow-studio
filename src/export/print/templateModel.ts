/*
 * ============================================================================
 *  МОДЕЛЬ ШАБЛОНА: СОЗДАНИЕ, ПРАВКА, ПРОВЕРКА (templateModel.ts)
 * ============================================================================
 *  Чистые функции без React и без браузера — их использует редактор
 *  и их же проверяют тесты. Здесь же «санитайзер» импорта: файл шаблона
 *  от пользователя может быть чем угодно, поэтому каждое поле проверяется.
 * ============================================================================
 */
import { paperSizeMm } from './paper';
import {
  ElementKind, Orientation, PaperFormat, PrintTemplate, TemplateElement,
} from './types';

let counter = 0;
export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
}

export const MIN_SIZE_MM = 1;

/** Привязка к шагу сетки (0 — без привязки). */
export function snap(v: number, step: number): number {
  return step > 0 ? Math.round(v / step) * step : v;
}

/** Новый пустой шаблон. */
export function createBlankTemplate(
  name = 'Мой шаблон',
  format: PaperFormat = 'A3',
  orientation: Orientation = 'landscape'
): PrintTemplate {
  const { w, h } = paperSizeMm(format, orientation);
  return {
    id: newId('tpl'),
    name,
    builtIn: false,
    format,
    orientation,
    updatedAt: new Date().toISOString(),
    elements: [
      { id: newId('s'), kind: 'scheme', x: 10, y: 10, w: w - 20, h: h - 20 },
    ],
  };
}

/** Копия шаблона (для «Копировать» встроенного и «Сохранить как»). */
export function cloneTemplate(src: PrintTemplate, name?: string): PrintTemplate {
  return {
    ...src,
    id: newId('tpl'),
    name: name ?? `${src.name} (копия)`,
    builtIn: false,
    updatedAt: new Date().toISOString(),
    elements: src.elements.map((e) => ({ ...e, id: newId(e.kind[0]) })),
  };
}

/** Элемент по умолчанию при создании инструментом. */
export function createElement(kind: ElementKind, x: number, y: number): TemplateElement {
  switch (kind) {
    case 'rect':
      return { id: newId('r'), kind, x, y, w: MIN_SIZE_MM, h: MIN_SIZE_MM, strokeMm: 0.35, fill: 'none' };
    case 'line':
      return { id: newId('l'), kind, x, y, x2: x, y2: y, strokeMm: 0.35 };
    case 'text':
      return {
        id: newId('t'), kind, x, y, w: 40, h: 8, text: 'Текст',
        fontMm: 3.5, bold: false, italic: false, align: 'center',
      };
    case 'scheme':
      return { id: newId('s'), kind, x, y, w: MIN_SIZE_MM, h: MIN_SIZE_MM };
  }
}

/** Добавить элемент. Область схемы — только одна: новая заменяет старую. */
export function addElement(
  elements: TemplateElement[],
  el: TemplateElement
): TemplateElement[] {
  const base = el.kind === 'scheme' ? elements.filter((e) => e.kind !== 'scheme') : elements;
  return [...base, el];
}

export function updateElement(
  elements: TemplateElement[],
  id: string,
  patch: Partial<TemplateElement>
): TemplateElement[] {
  return elements.map((e) => (e.id === id ? ({ ...e, ...patch } as TemplateElement) : e));
}

export function removeElement(elements: TemplateElement[], id: string): TemplateElement[] {
  return elements.filter((e) => e.id !== id);
}

/** Сдвиг элемента на (dx, dy) мм. */
export function moveElement(el: TemplateElement, dx: number, dy: number): TemplateElement {
  if (el.kind === 'line') {
    return { ...el, x: el.x + dx, y: el.y + dy, x2: el.x2 + dx, y2: el.y2 + dy };
  }
  return { ...el, x: el.x + dx, y: el.y + dy };
}

/** Габариты элемента (для рамки выделения). */
export function elementBounds(el: TemplateElement): { x: number; y: number; w: number; h: number } {
  if (el.kind === 'line') {
    return {
      x: Math.min(el.x, el.x2), y: Math.min(el.y, el.y2),
      w: Math.abs(el.x2 - el.x), h: Math.abs(el.y2 - el.y),
    };
  }
  return { x: el.x, y: el.y, w: el.w, h: el.h };
}

/** Изменение размера за правый нижний угол (не меньше MIN_SIZE_MM). */
export function resizeToPoint(el: TemplateElement, px: number, py: number): TemplateElement {
  if (el.kind === 'line') return el;
  return {
    ...el,
    w: Math.max(MIN_SIZE_MM, px - el.x),
    h: Math.max(MIN_SIZE_MM, py - el.y),
  };
}

/** Перенос конца линии (end = 1 — начало, 2 — конец). */
export function moveLineEnd(
  el: TemplateElement, end: 1 | 2, px: number, py: number
): TemplateElement {
  if (el.kind !== 'line') return el;
  return end === 1 ? { ...el, x: px, y: py } : { ...el, x2: px, y2: py };
}

/** Дубликат со сдвигом (область схемы не дублируем — она одна). */
export function duplicateElement(el: TemplateElement): TemplateElement | null {
  if (el.kind === 'scheme') return null;
  return { ...moveElement(el, 5, 5), id: newId(el.kind[0]) };
}

/* ------------------------------ Проверка ------------------------------ */

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const str = (v: unknown, fallback: string, max = 500) =>
  typeof v === 'string' ? v.slice(0, max) : fallback;

function sanitizeElement(raw: unknown, limit: number): TemplateElement | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const x = isNum(r.x) ? clamp(r.x, -limit, limit) : 0;
  const y = isNum(r.y) ? clamp(r.y, -limit, limit) : 0;
  const id = str(r.id, '', 80) || newId('e');
  const size = (v: unknown, d: number) => (isNum(v) ? clamp(v, MIN_SIZE_MM, limit) : d);
  const stroke = (v: unknown) => (isNum(v) ? clamp(v, 0.05, 3) : 0.35);

  switch (r.kind) {
    case 'rect':
      return {
        id, kind: 'rect', x, y, w: size(r.w, 10), h: size(r.h, 10),
        strokeMm: stroke(r.strokeMm),
        // заливка — только безопасный цвет, иначе «нет»
        fill: typeof r.fill === 'string' && /^(none|#[0-9a-fA-F]{3,8})$/.test(r.fill) ? r.fill : 'none',
      };
    case 'line':
      return {
        id, kind: 'line', x, y,
        x2: isNum(r.x2) ? clamp(r.x2, -limit, limit) : x,
        y2: isNum(r.y2) ? clamp(r.y2, -limit, limit) : y,
        strokeMm: stroke(r.strokeMm),
      };
    case 'text':
      return {
        id, kind: 'text', x, y, w: size(r.w, 40), h: size(r.h, 8),
        text: str(r.text, ''),
        fontMm: isNum(r.fontMm) ? clamp(r.fontMm, 1, 40) : 3.5,
        bold: r.bold === true, italic: r.italic === true,
        align: r.align === 'left' || r.align === 'right' ? r.align : 'center',
        ...(r.rotate === 180 ? { rotate: 180 as const } : {}),
      };
    case 'scheme':
      return { id, kind: 'scheme', x, y, w: size(r.w, 100), h: size(r.h, 100) };
    default:
      return null;
  }
}

/**
 * Привести произвольный JSON к корректному шаблону или бросить ошибку.
 * Импортированный шаблон всегда становится пользовательским (builtIn=false).
 */
export function sanitizeTemplate(raw: unknown): PrintTemplate {
  if (!raw || typeof raw !== 'object') throw new Error('Файл не похож на шаблон');
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.elements)) throw new Error('В файле нет списка элементов шаблона');

  const format: PaperFormat = r.format === 'A4' ? 'A4' : 'A3';
  const orientation: Orientation = r.orientation === 'portrait' ? 'portrait' : 'landscape';
  const { w, h } = paperSizeMm(format, orientation);
  const limit = Math.max(w, h) * 2;

  let elements = (r.elements as unknown[])
    .slice(0, 2000)
    .map((e) => sanitizeElement(e, limit))
    .filter((e): e is TemplateElement => e !== null);

  // область схемы — не больше одной
  const firstScheme = elements.find((e) => e.kind === 'scheme');
  elements = elements.filter((e) => e.kind !== 'scheme' || e === firstScheme);

  return {
    id: str(r.id, '', 80) || newId('tpl'),
    name: str(r.name, 'Импортированный шаблон', 80).trim() || 'Импортированный шаблон',
    description: typeof r.description === 'string' ? r.description.slice(0, 300) : undefined,
    builtIn: false,
    format,
    orientation,
    elements,
    updatedAt: new Date().toISOString(),
  };
}

/* ------------------------------ Прочее ------------------------------ */

/** Порядок слоёв: 'front' — поверх всех, 'back' — под всеми. */
export function reorderElement(
  elements: TemplateElement[],
  id: string,
  where: 'front' | 'back'
): TemplateElement[] {
  const el = elements.find((e) => e.id === id);
  if (!el) return elements;
  const rest = elements.filter((e) => e.id !== id);
  return where === 'front' ? [...rest, el] : [el, ...rest];
}

/** Какие поля {{ключ}} реально использует шаблон — только их просим заполнить. */
export function usedFieldKeys(template: PrintTemplate): string[] {
  const keys = new Set<string>();
  for (const el of template.elements) {
    if (el.kind !== 'text') continue;
    for (const m of el.text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)) keys.add(m[1]);
  }
  return Array.from(keys);
}
