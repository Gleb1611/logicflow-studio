import { ExportFields, Orientation, PaperFormat } from './types';

/** Размеры листов в портретной ориентации, мм (ISO 216). */
const PAPER_PORTRAIT_MM: Record<PaperFormat, { w: number; h: number }> = {
  A4: { w: 210, h: 297 },
  A3: { w: 297, h: 420 },
};

export const PAPER_FORMATS: PaperFormat[] = ['A3', 'A4'];

export function paperSizeMm(
  format: PaperFormat,
  orientation: Orientation
): { w: number; h: number } {
  const p = PAPER_PORTRAIT_MM[format];
  return orientation === 'landscape' ? { w: p.h, h: p.w } : { w: p.w, h: p.h };
}

/** Описание поля, которое можно вставить в текст шаблона. */
export interface FieldDef {
  key: string;
  label: string;
  /** Значение по умолчанию (для формы экспорта). */
  defaultValue: string;
}

/** Реестр полей: добавить новое поле = добавить строку сюда. */
export const FIELD_DEFS: FieldDef[] = [
  { key: 'title', label: 'Название схемы', defaultValue: '' },
  { key: 'doc_code', label: 'Обозначение документа', defaultValue: '' },
  { key: 'org', label: 'Организация / вуз', defaultValue: '' },
  { key: 'author', label: 'Разработал (ФИО)', defaultValue: '' },
  { key: 'reviewer', label: 'Проверил (ФИО)', defaultValue: '' },
  { key: 'group', label: 'Группа', defaultValue: '' },
  { key: 'date', label: 'Дата', defaultValue: '' },
  { key: 'sheet', label: 'Лист', defaultValue: '1' },
  { key: 'sheets', label: 'Листов', defaultValue: '1' },
  { key: 'scale', label: 'Масштаб', defaultValue: '—' },
];

export function todayRu(d = new Date()): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()}`;
}

/** Начальные значения полей. title берётся из названия проекта. */
export function defaultFields(projectName: string): ExportFields {
  const out: ExportFields = {};
  for (const f of FIELD_DEFS) out[f.key] = f.defaultValue;
  out.title = projectName;
  out.date = todayRu();
  return out;
}
