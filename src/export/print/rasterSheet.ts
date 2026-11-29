/*
 * ============================================================================
 *  РАСТЕРИЗАЦИЯ ЛИСТА: PNG / JPEG / WebP (rasterSheet.ts)
 * ============================================================================
 *  SVG листа -> <img> -> <canvas> -> toBlob(mime). Размер в пикселях
 *  считается из мм и DPI: А3 при 300 DPI = 4961×3508 px.
 *  Работает только в браузере.
 * ============================================================================
 */

/** Предел стороны canvas: больше браузеры часто не умеют. */
const MAX_SIDE_PX = 12000;

export function sheetPixelSize(widthMm: number, heightMm: number, dpi: number): { w: number; h: number } {
  let w = Math.round((widthMm / 25.4) * dpi);
  let h = Math.round((heightMm / 25.4) * dpi);
  const k = Math.min(1, MAX_SIDE_PX / Math.max(w, h));
  w = Math.max(1, Math.round(w * k));
  h = Math.max(1, Math.round(h * k));
  return { w, h };
}

export async function sheetSvgToBlob(params: {
  svg: string;
  widthMm: number;
  heightMm: number;
  dpi: number;
  mime: string;
  /** 0..1, только для JPEG/WebP. */
  quality?: number;
}): Promise<Blob> {
  const { svg, widthMm, heightMm, dpi, mime, quality = 0.92 } = params;
  const { w, h } = sheetPixelSize(widthMm, heightMm, dpi);

  const img = new Image();
  img.decoding = 'sync';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Не удалось загрузить SVG листа для растеризации'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D недоступен');
  ctx.fillStyle = '#ffffff'; // JPEG не поддерживает прозрачность
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, mime, quality)
  );
  if (!blob) throw new Error('Браузер не смог создать изображение (слишком большой размер?)');
  // Браузер без поддержки формата молча отдаёт PNG — сообщаем честно.
  if (blob.type !== mime) {
    throw new Error(`Этот браузер не умеет сохранять ${mime}. Выберите другой формат.`);
  }
  return blob;
}
