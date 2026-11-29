/*
 * ============================================================================
 *  ОБЩИЕ УТИЛИТЫ СКАЧИВАНИЯ (download.ts)
 * ============================================================================
 *  Раньше downloadBlob/safeName жили приватно в exportReport.ts. Теперь
 *  они нужны и экспорту листов (export/print), поэтому вынесены сюда —
 *  одна реализация на весь экспорт.
 * ============================================================================
 */

/** Скачать blob под именем файла (стандартный приём браузера). */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Безопасное имя файла из названия проекта. */
export function safeName(projectName: string): string {
  const base = projectName.trim() || 'scheme';
  return base.replace(/[^\wа-яА-ЯёЁ\- ]+/g, '_').replace(/\s+/g, '_').slice(0, 60);
}
