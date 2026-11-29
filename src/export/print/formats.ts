/** Форматы экспорта листа. Новый формат = строка здесь + ветка в exportSheet.ts. */
export type SheetFormat = 'png' | 'jpeg' | 'webp' | 'vsdx' | 'svg';

export interface SheetFormatInfo {
  id: SheetFormat;
  label: string;
  ext: string;
  mime: string;
  /** Растровый формат — для него доступны DPI. */
  raster: boolean;
  /** Поддерживает параметр качества (сжатие с потерями). */
  lossy: boolean;
  hint: string;
}

export const SHEET_FORMATS: SheetFormatInfo[] = [
  { id: 'png', label: 'PNG', ext: 'png', mime: 'image/png', raster: true, lossy: false,
    hint: 'Без потерь — лучший вариант для печати и вставки в документы.' },
  { id: 'jpeg', label: 'JPEG', ext: 'jpg', mime: 'image/jpeg', raster: true, lossy: true,
    hint: 'Меньший размер файла, чуть мягче линии.' },
  { id: 'webp', label: 'WebP', ext: 'webp', mime: 'image/webp', raster: true, lossy: true,
    hint: 'Компактный; в Safari может не поддерживаться.' },
  { id: 'vsdx', label: 'Visio (.vsdx)', ext: 'vsdx', mime: 'application/vnd.ms-visio.drawing', raster: false, lossy: false,
    hint: 'Рамка и подписи — редактируемые фигуры Visio, схема — картинка.' },
  { id: 'svg', label: 'SVG', ext: 'svg', mime: 'image/svg+xml', raster: false, lossy: false,
    hint: 'Вектор: не теряет качество при любом масштабе.' },
];

export const DPI_OPTIONS = [100, 150, 200, 300];

export function getFormatInfo(id: SheetFormat): SheetFormatInfo {
  return SHEET_FORMATS.find((f) => f.id === id) ?? SHEET_FORMATS[0];
}
