/*
 * ============================================================================
 *  ХРАНЕНИЕ ШАБЛОНОВ (templateStore.ts)
 * ============================================================================
 *  Пользовательские шаблоны лежат в localStorage (как проекты и IC).
 *  Плюс импорт/экспорт в файл .logictemplate.json — чтобы перенести шаблон
 *  на другой компьютер или отдать одногруппнику.
 *  Все функции принимают Storage параметром (по умолчанию localStorage) —
 *  так их можно тестировать без браузера.
 * ============================================================================
 */
import { BUILTIN_TEMPLATES } from './builtinTemplates';
import { SheetFormat } from './formats';
import { ExportFields, PrintTemplate } from './types';
import { sanitizeTemplate } from './templateModel';
import { downloadBlob, safeName } from '../download';

const TEMPLATES_KEY = 'logicflow_print_templates_v1';
const PREFS_KEY = 'logicflow_export_prefs_v1';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Пользовательские шаблоны (без встроенных). Битые записи отбрасываются. */
export function loadCustomTemplates(storage: StorageLike | null = defaultStorage()): PrintTemplate[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(TEMPLATES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: PrintTemplate[] = [];
    for (const item of parsed) {
      try {
        out.push(sanitizeTemplate(item));
      } catch {
        /* пропускаем повреждённый шаблон */
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function saveCustomTemplates(
  list: PrintTemplate[],
  storage: StorageLike | null = defaultStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(TEMPLATES_KEY, JSON.stringify(list.filter((t) => !t.builtIn)));
    return true;
  } catch {
    return false; // переполнение квоты
  }
}

/** Добавить или заменить (по id) и сохранить. Возвращает новый список. */
export function upsertTemplate(
  list: PrintTemplate[],
  tpl: PrintTemplate,
  storage?: StorageLike | null
): PrintTemplate[] {
  const saved: PrintTemplate = { ...tpl, builtIn: false, updatedAt: new Date().toISOString() };
  const idx = list.findIndex((t) => t.id === saved.id);
  const next = idx >= 0 ? list.map((t, i) => (i === idx ? saved : t)) : [...list, saved];
  saveCustomTemplates(next, storage);
  return next;
}

export function deleteTemplate(
  list: PrintTemplate[],
  id: string,
  storage?: StorageLike | null
): PrintTemplate[] {
  const next = list.filter((t) => t.id !== id);
  saveCustomTemplates(next, storage);
  return next;
}

/** Все шаблоны для выбора: встроенные + пользовательские. */
export function allTemplates(custom: PrintTemplate[]): PrintTemplate[] {
  return [...BUILTIN_TEMPLATES, ...custom];
}

/* ------------------------- файл шаблона (JSON) ------------------------- */

export function exportTemplateFile(tpl: PrintTemplate): void {
  const bundle = { format: 'logicflow-print-template-v1', template: tpl };
  downloadBlob(
    new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }),
    `${safeName(tpl.name)}.logictemplate.json`
  );
}

export function parseTemplateFile(rawText: string): PrintTemplate {
  const parsed: unknown = JSON.parse(rawText);
  const obj = parsed as { format?: string; template?: unknown } | null;
  const candidate = obj && obj.format === 'logicflow-print-template-v1' ? obj.template : parsed;
  return sanitizeTemplate(candidate);
}

/* ------------------------ последние настройки экспорта ------------------------ */

export interface ExportPrefs {
  templateId: string;
  format: SheetFormat;
  dpi: number;
  quality: number;
  autoLayout: boolean;
  /** Запоминаем только «постоянные» поля — не название схемы и не дату. */
  fields: Partial<ExportFields>;
}

export const DEFAULT_PREFS: ExportPrefs = {
  templateId: BUILTIN_TEMPLATES[0].id,
  format: 'png',
  dpi: 150,
  quality: 0.92,
  autoLayout: false,
  fields: {},
};

export function loadExportPrefs(storage: StorageLike | null = defaultStorage()): ExportPrefs {
  if (!storage) return DEFAULT_PREFS;
  try {
    const raw = storage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const p = JSON.parse(raw) as Partial<ExportPrefs>;
    return {
      templateId: typeof p.templateId === 'string' ? p.templateId : DEFAULT_PREFS.templateId,
      format: (['png', 'jpeg', 'webp', 'vsdx', 'svg'] as const).includes(p.format as SheetFormat)
        ? (p.format as SheetFormat) : DEFAULT_PREFS.format,
      dpi: typeof p.dpi === 'number' ? p.dpi : DEFAULT_PREFS.dpi,
      quality: typeof p.quality === 'number' ? Math.min(1, Math.max(0.3, p.quality)) : DEFAULT_PREFS.quality,
      autoLayout: p.autoLayout === true,
      fields: p.fields && typeof p.fields === 'object' ? p.fields : {},
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveExportPrefs(p: ExportPrefs, storage: StorageLike | null = defaultStorage()): void {
  try {
    storage?.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* квота — не критично */
  }
}
