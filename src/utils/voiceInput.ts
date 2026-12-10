/**
 * Real-Time Indonesian Voice Input Utility (Web Speech API, id-ID)
 * Location: src/utils/voiceInput.ts
 *
 * Converts spoken quiz questions directly into text with interim streaming
 * and auto-submit on speech completion. Zero external dependencies.
 */

export interface VoiceSessionCallbacks {
  onInterim: (transcript: string) => void;
  onFinal: (transcript: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}

export interface VoiceSessionController {
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => any) | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isVoiceInputSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function startIndonesianVoiceRecognition(
  callbacks: VoiceSessionCallbacks
): VoiceSessionController | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('Browser ini belum mendukung input suara (gunakan Chrome atau Edge).');
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = 'id-ID';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let finalizedText = '';
  let latestTranscript = '';
  let finished = false;
  let manuallyAborted = false;

  const emitFinalOnce = () => {
    if (finished) return;
    finished = true;
    const text = (finalizedText || latestTranscript).trim();
    if (!manuallyAborted && text.length >= 2) {
      callbacks.onFinal(text);
    }
    callbacks.onEnd();
  };

  recognition.onresult = (event: any) => {
    let finalChunk = '';
    let interimChunk = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      const text = res?.[0]?.transcript || '';
      if (res.isFinal) {
        finalChunk += text;
      } else {
        interimChunk += text;
      }
    }

    if (finalChunk) {
      finalizedText = `${finalizedText} ${finalChunk}`.trim();
    }
    const combined = `${finalizedText} ${interimChunk}`.trim();
    latestTranscript = combined;
    if (combined) {
      callbacks.onInterim(combined);
    }
  };

  recognition.onerror = (event: any) => {
    const code = String(event?.error || 'unknown');
    if (manuallyAborted || code === 'aborted') {
      finished = true;
      callbacks.onEnd();
      return;
    }

    let friendly = 'Gagal merekam suara. Coba lagi.';
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      friendly = 'Izin mikrofon ditolak. Aktifkan izin mikrofon di browser untuk menggunakan Input Suara.';
    } else if (code === 'no-speech') {
      friendly = 'Suara tidak terdeteksi. Coba bicara lebih dekat ke mikrofon.';
    } else if (code === 'audio-capture') {
      friendly = 'Mikrofon tidak ditemukan pada perangkat ini.';
    } else if (code === 'network') {
      friendly = 'Koneksi layanan pengenalan suara terganggu.';
    }

    finished = true;
    callbacks.onError(friendly);
    callbacks.onEnd();
  };

  recognition.onend = () => {
    emitFinalOnce();
  };

  try {
    recognition.start();
  } catch {
    callbacks.onError('Gagal memulai mikrofon. Pastikan tidak sedang dipakai tab lain.');
    callbacks.onEnd();
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        emitFinalOnce();
      }
    },
    abort: () => {
      manuallyAborted = true;
      try {
        recognition.abort();
      } catch {
        // ignore
      }
      if (!finished) {
        finished = true;
        callbacks.onEnd();
      }
    },
  };
}
