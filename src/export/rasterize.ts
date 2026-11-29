/*
 * ============================================================================
 *  PNG ИЗ SVG БЕЗ ВНЕШНИХ ЗАВИСИМОСТЕЙ (rasterize.ts)
 * ============================================================================
 *  Word лучше всего понимает PNG-картинки. Чтобы не тянуть тяжёлые
 *  библиотеки типа cairosvg, используем встроенный в браузер механизм:
 *  SVG -> <img> -> <canvas> -> canvas.toBlob('image/png').
 *  Работает только в браузере (в тестах вызывать не нужно — тесты
 *  проверяют SVG-строку, а PNG получается из неё детерминированно).
 *
 *  Удобство для отчёта: масштаб 2x — картинка остаётся резкой
 *  при вставке в Word и печати.
 * ============================================================================
 */

/** Растеризация SVG-строки в PNG-файл (разрешение 2x). */
export async function svgToPngBlob(svgText: string, scale = 2): Promise<Blob> {
  // Ширина/высота нужны, чтобы задать размер canvas
  const widthMatch = svgText.match(/width="(\d+)"/);
  const heightMatch = svgText.match(/height="(\d+)"/);
  const width = widthMatch ? Number(widthMatch[1]) : 800;
  const height = heightMatch ? Number(heightMatch[1]) : 600;

  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
  const img = new Image();
  img.decoding = 'sync';

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Не удалось загрузить SVG для растеризации'));
    img.src = url;
  });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D недоступен');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('toBlob вернул null'))),
      'image/png'
    );
  });
}
