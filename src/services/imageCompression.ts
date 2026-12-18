export interface CompressedPreviewResult {
  previewUrl: string;
  width: number;
  height: number;
  originalSizeKB: number;
  compressedSizeKB: number;
}

/**
 * Menggambar watermark diagonal rapat permanen langsung ke piksel canvas
 * agar tidak bisa dihapus lewat Inspect Element dan menyulitkan AI watermark remover.
 */
function applyPermanentWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  watermarkText = 'ALAKO FOTO'
): void {
  ctx.save();

  // Skala ukuran font proporsional terhadap dimensi gambar
  const fontSize = Math.max(14, Math.round(Math.min(width, height) * 0.045));
  const subFontSize = Math.max(9, Math.round(fontSize * 0.48));
  const diagonal = Math.hypot(width, height);

  // Jarak antar teks dibuat cukup rapat
  const stepX = fontSize * 9;
  const stepY = fontSize * 4.5;

  // Putar canvas dari titik tengah
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-28 * Math.PI) / 180);

  // 1. Garis silang tipis melintang untuk mengganggu rekonstruksi AI inpainting
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = Math.max(1, fontSize * 0.04);
  for (let y = -diagonal; y < diagonal; y += stepY) {
    ctx.beginPath();
    ctx.moveTo(-diagonal, y);
    ctx.lineTo(diagonal, y);
    ctx.stroke();
  }

  // 2. Pola teks watermark berulang dengan kombinasi bayangan gelap & teks terang
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let rowIndex = 0;
  for (let y = -diagonal; y < diagonal; y += stepY) {
    const offsetX = rowIndex % 2 === 0 ? 0 : stepX / 2;
    for (let x = -diagonal; x < diagonal; x += stepX) {
      const posX = x + offsetX;

      // Teks utama (bayangan gelap + isi putih transparan)
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillText(watermarkText, posX + 1.5, y + 1.5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.fillText(watermarkText, posX, y);

      // Sub-teks kecil
      ctx.font = `500 ${subFontSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.fillText('PREVIEW · LOW-RES PROOF', posX + 1, y + fontSize * 0.85 + 1);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
      ctx.fillText('PREVIEW · LOW-RES PROOF', posX, y + fontSize * 0.85);
    }
    rowIndex++;
  }

  ctx.restore();
}

/**
 * Compresses an image file directly in the browser using HTML5 Canvas
 * to a lightweight watermarked JPEG preview (default max width 800px, quality 60%).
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

  // Bakar watermark permanen ke piksel gambar sebelum di-export ke JPEG
  applyPermanentWatermark(ctx, targetWidth, targetHeight, 'ALAKO FOTO');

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
