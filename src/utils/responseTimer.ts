import { EngineType } from '../types';

/**
 * Format duration in milliseconds into Indonesian seconds format with 2 decimal places.
 * Uses consistent integer millisecond rounding before division so display never drifts.
 * Examples:
 * - 483 ms -> "0,48 detik"
 * - 2001 ms -> "2,00 detik"
 * - 120 ms -> "0,12 detik"
 * - 1350 ms -> "1,35 detik"
 */
export function formatDurationSeconds(ms: number): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, Math.round(ms)) : 0;
  const seconds = (safeMs / 1000).toFixed(2).replace('.', ',');
  return `${seconds} detik`;
}

export function formatDurationValue(ms: number): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, Math.round(ms)) : 0;
  return (safeMs / 1000).toFixed(2).replace('.', ',');
}

export function getExecutionSourceLabel(
  engine?: EngineType | string,
  cached?: boolean,
  liveApi?: boolean
): string {
  if (engine === 'DEEPSEEK' || liveApi) {
    return 'LIVE API';
  }
  if (engine === 'LOCAL') {
    return cached ? 'LOCAL (CACHE)' : 'LOCAL';
  }
  return cached ? 'API (CACHE)' : 'API';
}

export function getProviderDisplayName(engine?: EngineType | string): string {
  if (!engine) return 'AI';
  return String(engine).toUpperCase();
}
