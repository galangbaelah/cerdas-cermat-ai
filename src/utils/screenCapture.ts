/**
 * 1-Click Screen Capture Utility (#20)
 * Location: src/utils/screenCapture.ts
 *
 * Captures a single crisp screenshot frame via browser Screen Capture API,
 * immediately releases the media stream (no lingering share bar), and returns
 * a compact JPEG File ready for instant Gemini Vision OCR solving.
 */

export function isScreenCaptureSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
}

export async function captureSingleScreenFrame(): Promise<File | null> {
  if (!isScreenCaptureSupported()) {
    throw new Error('Browser tidak mendukung tangkap layar otomatis. Gunakan Ctrl+V screenshot.');
  }

  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: 'never' } as MediaTrackConstraints,
      audio: false,
    });

    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => {
        video.play().then(() => resolve()).catch(reject);
      };
      video.onerror = () => reject(new Error('Gagal memuat frame layar.'));
    });

    // Give browser 1 frame to paint before drawing
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));

    const maxDim = 1280;
    let width = video.videoWidth || 1280;
    let height = video.videoHeight || 720;
    if (width > maxDim || height > maxDim) {
      if (width > height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas tidak tersedia.');
    }
    ctx.drawImage(video, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82)
    );
    if (!blob) {
      throw new Error('Gagal mengonversi tangkapan layar ke gambar.');
    }

    return new File([blob], `screen_quiz_${Date.now()}.jpg`, { type: 'image/jpeg' });
  } catch (err: any) {
    if (err?.name === 'AbortError' || err?.name === 'NotAllowedError') {
      return null; // User cancelled screen picker cleanly
    }
    throw err;
  } finally {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
  }
}
