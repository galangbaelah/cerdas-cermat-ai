/**
 * CLIPBOARD OUTPUT LAYER & FINAL OUTPUT VALIDATOR
 * Location: src/utils/clipboardOutput.ts
 * 
 * Implements:
 * 1. Final Output Validator (verifies answer validity, fail-safe phrases, format preservation)
 * 2. Fail-Safe Output (rejects uncertainty phrases, never pollutes clipboard with blanks or placeholders)
 * 3. Anti-Stale Guard (monotonic requestId verification before clipboard write or UI commit)
 * 4. Safe Clipboard Writer (auto-copy on/off with fallback and non-destructive clipboard safety)
 */

import { parseNumericAnswerWithUnit } from '../../shared/math/targetUnits';

export const BANNED_FAIL_SAFE_PHRASES: string[] = [
  "tidak dapat ditentukan",
  "tidak diketahui",
  "tidak ada jawaban pasti",
  "tidak bisa dipastikan",
  "tidak cukup informasi",
  "tidak ada jawaban valid",
  "ai tidak memberikan jawaban",
  "pg fail",
  "fail",
  "unknown",
  "unsure",
  "cannot determine",
  "i don't know",
  "tidak pasti",
  "belum dapat dipastikan",
  "tidak dapat dipastikan",
  "jawaban tidak ditemukan",
  "image tidak jelas",
  "empty",
  "event belum berlangsung",
  "belum berlangsung",
  "event belum selesai",
  "belum selesai",
  "belum ada pemenang",
  "event belum terjadi",
  "belum terjadi",
  "belum dapat diketahui",
  "belum diketahui",
  "hasil belum ada",
  "belum ada hasil",
];

export interface ValidationResult {
  isValid: boolean;
  sanitizedAnswer: string;
  reason?: string;
}

/**
 * Validates whether an answer string is a genuine, valid answer or a fail-safe / placeholder.
 * Protects legitimate answers (e.g. math fractions "5/8", alternatives "A/B", exact challenges "halo", etc.)
 */
export function validateFinalOutput(
  rawAnswer: string | null | undefined,
  category?: string
): ValidationResult {
  if (!rawAnswer || typeof rawAnswer !== 'string') {
    return { isValid: false, sanitizedAnswer: "", reason: "Empty answer" };
  }

  // If this is a CHAT CHALLENGE or REVERSE TEXT, preserve exact target characters
  const isChallenge =
    category === 'CHALLENGE KETIK CEPAT' ||
    category === 'TEBAK KATA TERBALIK' ||
    category === 'ANAGRAM KUIS';

  const trimmed = rawAnswer.trim();
  if (trimmed.length === 0) {
    return { isValid: false, sanitizedAnswer: "", reason: "Zero length answer" };
  }

  const lower = trimmed.toLowerCase();

  // Check against banned fail-safe phrases
  for (const phrase of BANNED_FAIL_SAFE_PHRASES) {
    if (lower === phrase) {
      return { isValid: false, sanitizedAnswer: "", reason: `Matched fail-safe phrase: "${phrase}"` };
    }
  }

  // Check if answer consists entirely of uncertainty statements
  if (
    lower.startsWith("tidak dapat") ||
    lower.startsWith("tidak bisa dipastikan") ||
    lower.startsWith("ai tidak memberikan")
  ) {
    return { isValid: false, sanitizedAnswer: "", reason: "Uncertainty prefix detected" };
  }

  // For challenges: NEVER alter case, symbols, emojis, or spaces
  if (isChallenge) {
    return { isValid: true, sanitizedAnswer: rawAnswer };
  }

  return { isValid: true, sanitizedAnswer: trimmed };
}

export type DiscordCopyFormat = 'NORMAL' | 'UPPERCASE' | 'LETTER_ONLY' | 'CLEAN_NUMBER';

/**
 * Formats a validated answer for Discord chat rules while protecting case-sensitive typing challenges.
 */
export function formatAnswerForDiscord(
  rawAnswer: string,
  format: DiscordCopyFormat,
  category?: string
): string {
  const text = (rawAnswer || '').trim();
  if (!text) return '';

  const isChallenge =
    category === 'CHALLENGE KETIK CEPAT' ||
    category === 'TEBAK KATA TERBALIK' ||
    category === 'ANAGRAM KUIS';

  if (isChallenge || format === 'NORMAL') {
    return isChallenge ? rawAnswer : text;
  }

  if (format === 'LETTER_ONLY') {
    const exactLetter = text.match(/^(?:opsi\s+|pilihan\s+|jawaban\s*:?\s*)?([A-Ea-e])(?:[\.\)\:\-\s]|$)/);
    if (exactLetter && exactLetter[1]) {
      return exactLetter[1].toUpperCase();
    }
    return text;
  }

  if (format === 'CLEAN_NUMBER') {
    // Hanya "angka + satuan yang dikenal"; tanggal, rasio, dan nama tetap utuh.
    const withoutLetter = text.replace(/^[A-E][.):]\s+/i, '');
    return parseNumericAnswerWithUnit(withoutLetter)?.rawNumStr ?? text;
  }

  if (format === 'UPPERCASE') {
    return text.toUpperCase();
  }

  return text;
}

/**
 * Copies text to clipboard safely in browser environments.
 * Uses navigator.clipboard.writeText with document.execCommand fallback.
 * Returns true if successful, false otherwise.
 */
const APP_COPIED_SESSION_KEY = 'cerdas_cermat_recent_app_copies_v1';
const MAX_TRACKED_APP_COPIES = 30;

let lastCopiedByAppText = '';
let lastAppCopyTimestamp = 0;
let isAppCopyingNow = false;
const appCopiedNormalizedHistory: string[] = (() => {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(APP_COPIED_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === 'string' && x.length > 0).slice(-MAX_TRACKED_APP_COPIES);
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
})();

function normalizeClipCompare(text: string): string {
  return (text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function recordAppCopiedText(text: string): void {
  if (typeof text !== 'string') return;
  const trimmed = text.trim();
  if (!trimmed) return;

  lastCopiedByAppText = trimmed;
  lastAppCopyTimestamp = Date.now();

  const norm = normalizeClipCompare(trimmed);
  if (!norm) return;
  const existingIdx = appCopiedNormalizedHistory.indexOf(norm);
  if (existingIdx !== -1) {
    appCopiedNormalizedHistory.splice(existingIdx, 1);
  }
  appCopiedNormalizedHistory.push(norm);
  while (appCopiedNormalizedHistory.length > MAX_TRACKED_APP_COPIES) {
    appCopiedNormalizedHistory.shift();
  }
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(APP_COPIED_SESSION_KEY, JSON.stringify(appCopiedNormalizedHistory));
    }
  } catch {
    // Ignore storage write errors
  }
}

export function getLastCopiedByApp(): string {
  return lastCopiedByAppText;
}

export function isAppCopiedText(text: string): boolean {
  const norm = normalizeClipCompare(text);
  if (!norm) return false;
  if (lastCopiedByAppText && normalizeClipCompare(lastCopiedByAppText) === norm) {
    return true;
  }
  return appCopiedNormalizedHistory.includes(norm);
}

export function isAppClipboardWriteInFlight(): boolean {
  return isAppCopyingNow;
}

/**
 * True bila clipboard masih berisi soal yang baru saja dijawab (salinan jawaban gagal atau
 * terlambat). Teks lain selalu soal baru, walau aplikasi baru saja menyalin jawaban.
 */
export function isJustAnsweredQuestion(clipText: string, lastQuestion: string | undefined, withinMs = 2000): boolean {
  if (!lastQuestion || Date.now() - lastAppCopyTimestamp >= withinMs) return false;
  return normalizeClipCompare(clipText) === normalizeClipCompare(lastQuestion);
}

export async function safeCopyToClipboard(text: string, targetDoc?: Document): Promise<boolean> {
  if (!text || typeof text !== 'string') return false;

  // Register immediately BEFORE async write/execCommand so focus bounces or timeouts never re-paste our own output
  recordAppCopiedText(text);
  isAppCopyingNow = true;

  const doc = targetDoc || (typeof document !== 'undefined' ? document : undefined);
  const win = doc?.defaultView || (typeof window !== 'undefined' ? window : undefined);
  const clip = win?.navigator?.clipboard || (typeof navigator !== 'undefined' ? navigator.clipboard : undefined);

  try {
    // Modern navigator.clipboard API (with fast timeout guard so restricted iframes never hang)
    if (clip && typeof clip.writeText === 'function') {
      try {
        let timerId: ReturnType<typeof setTimeout> | undefined;
        await Promise.race([
          clip.writeText(text),
          new Promise<never>((_, reject) => {
            timerId = setTimeout(() => reject(new Error('Clipboard write timeout')), 450);
          }),
        ]).finally(() => {
          if (timerId !== undefined) clearTimeout(timerId);
        });
        lastAppCopyTimestamp = Date.now();
        return true;
      } catch (err) {
        console.warn('[CLIPBOARD LAYER] navigator.clipboard.writeText failed, attempting fallback...', err);
      }
    }

    // Fallback for older browsers or restricted iframe focus
    if (doc && doc.body) {
      const prevActive = doc.activeElement as HTMLElement | null;
      try {
        const textArea = doc.createElement('textarea');
        textArea.value = text;
        textArea.setAttribute('readonly', 'true');
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        doc.body.appendChild(textArea);
        textArea.focus({ preventScroll: true });
        textArea.select();
        const successful = doc.execCommand('copy');
        doc.body.removeChild(textArea);
        if (prevActive && typeof prevActive.focus === 'function' && prevActive !== doc.body) {
          try {
            prevActive.focus({ preventScroll: true });
          } catch {
            // Ignore restore focus errors
          }
        }
        if (successful) {
          lastAppCopyTimestamp = Date.now();
        }
        return Boolean(successful);
      } catch (err) {
        console.error('[CLIPBOARD LAYER] execCommand fallback failed:', err);
        return false;
      }
    }

    return false;
  } finally {
    isAppCopyingNow = false;
  }
}
