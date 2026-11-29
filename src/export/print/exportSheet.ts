/*
 * ============================================================================
 *  ЭКСПОРТ ЛИСТА ПО ШАБЛОНУ — ФАСАД (exportSheet.ts)
 * ============================================================================
 *  Единая точка входа для UI: схема + шаблон + поля + формат -> файл.
 *  Шаги: чертёж (SVG, без собственной рамки) -> лист (шаблон + чертёж)
 *  -> конвертер выбранного формата -> скачивание.
 * ============================================================================
 */
import { CircuitGraph, ICDefinition } from '../../types/circuit';
import { downloadBlob, safeName } from '../download';
import { svgToPngBlob } from '../rasterize';
import { buildSchemeSvg } from '../schemeSvg';
import { buildSheetSvg, SheetBuild } from './composeSheet';
import { getFormatInfo, SheetFormat } from './formats';
import { sheetSvgToBlob } from './rasterSheet';
import { ExportFields, PrintTemplate } from './types';
import { buildVsdx } from './vsdx';

export interface ExportSheetOptions {
  graph: CircuitGraph;
  icMap: Record<string, ICDefinition>;
  projectName: string;
  template: PrintTemplate;
  fields: ExportFields;
  format: SheetFormat;
  dpi: number;
  /** 0..1 для JPEG/WebP. */
  quality: number;
  /** false (по умолчанию в UI) — позиции элементов как на холсте;
   *  true — автокомпоновка «входы | элементы | индикаторы». */
  autoLayout: boolean;
  wireValues?: Record<string, boolean>;
}

/** Собрать лист (SVG) — нужен и предпросмотру, и экспорту. */
export function composeSheet(
  o: Pick<ExportSheetOptions, 'graph' | 'icMap' | 'template' | 'fields' | 'wireValues' | 'autoLayout'>
): SheetBuild & { schemeSvg: string } {
  const schemeSvg = buildSchemeSvg(o.graph, o.icMap, {
    wireValues: o.wireValues,
    bare: true,
    autoLayout: o.autoLayout,
  });
  const sheet = buildSheetSvg({ template: o.template, schemeSvg, fields: o.fields });
  return { ...sheet, schemeSvg };
}

/** Создать файл нужного формата, не скачивая (удобно для тестов). */
export async function renderSheetFile(o: ExportSheetOptions): Promise<Blob> {
  const info = getFormatInfo(o.format);
  const sheet = composeSheet(o);

  if (o.format === 'svg') {
    return new Blob([sheet.svg], { type: info.mime + ';charset=utf-8' });
  }
  if (info.raster) {
    return sheetSvgToBlob({
      svg: sheet.svg,
      widthMm: sheet.widthMm,
      heightMm: sheet.heightMm,
      dpi: o.dpi,
      mime: info.mime,
      quality: o.quality,
    });
  }
  // vsdx: чертёж идёт картинкой, всё остальное — нативные фигуры
  const png = await svgToPngBlob(sheet.schemeSvg, 3);
  const bytes = buildVsdx({
    template: o.template,
    fields: o.fields,
    widthMm: sheet.widthMm,
    heightMm: sheet.heightMm,
    schemePng: new Uint8Array(await png.arrayBuffer()),
    schemeRect: sheet.schemeRect,
  });
  return new Blob([bytes as unknown as BlobPart], { type: info.mime });
}

/** Собрать и скачать. Возвращает имя файла. */
export async function exportSheet(o: ExportSheetOptions): Promise<string> {
  const info = getFormatInfo(o.format);
  const blob = await renderSheetFile(o);
  const name = `${safeName(o.projectName)}_${o.template.format}.${info.ext}`;
  downloadBlob(blob, name);
  return name;
}
