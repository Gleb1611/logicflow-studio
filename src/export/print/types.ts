/*
 * ============================================================================
 *  ТИПЫ ШАБЛОНОВ ПЕЧАТИ (print/types.ts)
 * ============================================================================
 *  Шаблон листа — это просто список примитивов в миллиметрах:
 *  прямоугольники, линии, текст (с полями {{title}}, {{author}}...) и ровно
 *  одна «область схемы», куда при экспорте вписывается чертёж.
 *  Пользователь рисует шаблон в редакторе и сохраняет его как JSON.
 * ============================================================================
 */

export type PaperFormat = 'A3' | 'A4';
export type Orientation = 'landscape' | 'portrait';

interface ElementBase {
  id: string;
  /** Координаты левого верхнего угла (мм от угла листа). */
  x: number;
  y: number;
}

export interface RectElement extends ElementBase {
  kind: 'rect';
  w: number;
  h: number;
  /** Толщина линии, мм. */
  strokeMm: number;
  /** Цвет заливки или 'none'. */
  fill: string;
}

export interface LineElement extends ElementBase {
  kind: 'line';
  /** Конец линии (абсолютные координаты, мм). */
  x2: number;
  y2: number;
  strokeMm: number;
}

export interface TextElement extends ElementBase {
  kind: 'text';
  /** Текст; может содержать поля вида {{author}} и переводы строк. */
  text: string;
  /** Размер шрифта, мм (3.5 мм ≈ 10 пт). */
  fontMm: number;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
  /** Поворот текста вокруг центра рамки: 0 (по умолчанию) или 180°. */
  rotate?: 0 | 180;
  /** Рамка текста: по ней выравниваем и центрируем по вертикали. */
  w: number;
  h: number;
}

export interface SchemeAreaElement extends ElementBase {
  kind: 'scheme';
  w: number;
  h: number;
}

export type TemplateElement =
  | RectElement
  | LineElement
  | TextElement
  | SchemeAreaElement;

export type ElementKind = TemplateElement['kind'];

export interface PrintTemplate {
  id: string;
  name: string;
  description?: string;
  /** true — встроенный шаблон (не редактируется, только клонируется). */
  builtIn: boolean;
  format: PaperFormat;
  orientation: Orientation;
  elements: TemplateElement[];
  updatedAt: string;
}

/** Значения полей для подстановки {{ключ}} в текстовые элементы. */
export type ExportFields = Record<string, string>;
