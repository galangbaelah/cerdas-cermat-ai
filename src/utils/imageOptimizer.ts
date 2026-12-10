/**
 * Image optimization utility for Cerdas Cermat AI Multimodal Engine.
 * Safely compresses large images (> 1600px or > 1MB) to ensure minimal latency,
 * fast upload, and crisp OCR readability without exceeding payload limits.
 */

export interface OptimizedImageResult {
  dataUrl: string;
  mimeType: string;
  originalSize: number;
  optimizedSize: number;
  width: number;
  height: number;
}

const MAX_DIMENSION = 1024; // Crisp OCR readability with ~65% smaller upload & faster Vision latency
const QUALITY = 0.80;

export async function optimizeImageForQuiz(file: File): Promise<OptimizedImageResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error('Gagal membaca file gambar.'));
    };

    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      if (!rawDataUrl) {
        reject(new Error('Data gambar kosong.'));
        return;
      }

      const isAlreadyCompactJpeg =
        (file.type === 'image/jpeg' || file.type === 'image/webp') && file.size < 220 * 1024;
      const isTinyPng = file.type === 'image/png' && file.size < 120 * 1024;

      if (isAlreadyCompactJpeg || isTinyPng) {
        const img = new Image();
        img.onload = () => {
          if (img.naturalWidth <= MAX_DIMENSION && img.naturalHeight <= MAX_DIMENSION) {
            resolve({
              dataUrl: rawDataUrl,
              mimeType: file.type || 'image/jpeg',
              originalSize: file.size,
              optimizedSize: file.size,
              width: img.naturalWidth,
              height: img.naturalHeight,
            });
            return;
          }
          // If dimensions exceed max, compress via canvas below
          processCanvas(img, file.size, resolve, reject);
        };
        img.onerror = () => reject(new Error('Gagal memproses file gambar.'));
        img.src = rawDataUrl;
        return;
      }

      const img = new Image();
      img.onload = () => {
        processCanvas(img, file.size, resolve, reject);
      };
      img.onerror = () => reject(new Error('Gagal mengurai gambar yang diunggah.'));
      img.src = rawDataUrl;
    };

    reader.readAsDataURL(file);
  });
}

function processCanvas(
  img: HTMLImageElement,
  originalSize: number,
  resolve: (res: OptimizedImageResult) => void,
  reject: (err: Error) => void
) {
  try {
    let width = img.naturalWidth;
    let height = img.naturalHeight;

    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      if (width > height) {
        height = Math.round((height * MAX_DIMENSION) / width);
        width = MAX_DIMENSION;
      } else {
        width = Math.round((width * MAX_DIMENSION) / height);
        height = MAX_DIMENSION;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.');
    }

    // High quality bicubic image smoothing for crisp text and equations
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    // Export as JPEG for high OCR contrast and small payload size
    const optimizedDataUrl = canvas.toDataURL('image/jpeg', QUALITY);
    // Approximate size in bytes from base64
    const head = 'data:image/jpeg;base64,';
    const base64Len = optimizedDataUrl.length - head.length;
    const optimizedBytes = Math.round((base64Len * 3) / 4);

    resolve({
      dataUrl: optimizedDataUrl,
      mimeType: 'image/jpeg',
      originalSize,
      optimizedSize: optimizedBytes,
      width,
      height,
    });
  } catch (err: any) {
    reject(new Error(err?.message || 'Gagal mengompres gambar.'));
  }
}
