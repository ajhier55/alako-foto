export interface CompressedPreviewResult {
  previewUrl: string;
  width: number;
  height: number;
  originalSizeKB: number;
  compressedSizeKB: number;
}

/**
 * Compresses an image file directly in the browser using HTML5 Canvas
 * to a lightweight JPEG preview (default max width 800px, quality 60%).
 */
export async function compressImageToPreview(
  file: File,
  maxWidth = 800,
  quality = 0.6
): Promise<CompressedPreviewResult> {
  const originalSizeKB = Math.max(1, Math.round(file.size / 1024));

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Format gambar tidak didukung: ${file.name}`));
    image.src = dataUrl;
  });

  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung HTML5 Canvas 2D.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const previewUrl = canvas.toDataURL('image/jpeg', quality);
  const base64Length = previewUrl.split(',')[1]?.length ?? 0;
  const compressedSizeKB = Math.max(1, Math.round((base64Length * 3) / 4 / 1024));

  return {
    previewUrl,
    width: targetWidth,
    height: targetHeight,
    originalSizeKB,
    compressedSizeKB,
  };
}
