/**
 * Log lomba otomatis. Tersimpan di localStorage browser ini saja, tidak dikirim ke
 * mana pun, dan bisa diunduh atau dihapus dari panel Diagnostik.
 */
import { recordHandledCatch } from '../../shared/catchTelemetry';
import type { QuizResult, RequestTimingState } from '../types';

const RACE_LOG_KEY = 'cerdas_cermat_race_log_v1';
export const MAX_RACE_LOG_ENTRIES = 500;

export type RaceOutcome = 'ANSWERED' | 'ABSTAIN' | 'FAILED' | 'CANCELLED';

export interface RaceLogEntry {
  /** Sama dengan QuizResult.id bila ada jawaban, supaya laporan salah bisa ditautkan. */
  id: string;
  at: string;
  question: string;
  answer: string;
  outcome: RaceOutcome;
  /** Status asli permintaan, mis. TIMEOUT atau QUOTA_EXCEEDED. */
  status: string;
  mode: string;
  hasImage: boolean;
  engine?: string;
  model?: string;
  totalMs: number;
  /** Lama menunggu di antrean sebelum diproses. */
  queueMs: number;
  providerMs?: number;
  searchMs?: number;
  search?: string;
  cached: boolean;
  fallbackFrom?: string;
  tokens?: number;
  markedWrong?: boolean;
}

export interface RaceSubmission {
  question: string;
  image?: string;
  mode: string;
  queueMs: number;
}

/** Null selama permintaan masih berjalan. */
export function buildRaceLogEntry(
  timing: RequestTimingState,
  submission: RaceSubmission,
  result: QuizResult | null,
  now = new Date()
): RaceLogEntry | null {
  if (timing.status === 'RUNNING' || timing.status === 'IDLE') return null;
  const answered = timing.status === 'SUCCESS' ? result : null;
  const answer = answered?.answer.trim() ?? '';
  const outcome: RaceOutcome =
    timing.status === 'CANCELLED'
      ? 'CANCELLED'
      : timing.status !== 'SUCCESS'
      ? 'FAILED'
      : !answer || /^(?:tidak\s+pasti|image\s+tidak\s+jelas)/i.test(answer)
      ? 'ABSTAIN'
      : 'ANSWERED';
  return {
    id: answered?.id ?? `log-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    at: now.toISOString(),
    question: submission.question,
    answer,
    outcome,
    status: timing.status,
    mode: submission.mode,
    hasImage: Boolean(submission.image),
    engine: timing.engine,
    model: timing.modelUsed,
    totalMs: Math.round(timing.totalLatencyMs),
    queueMs: Math.round(submission.queueMs),
    providerMs: timing.providerLatencyMs,
    searchMs: timing.searchLatencyMs,
    search: answered?.searchEngineUsed,
    cached: Boolean(timing.cached),
    fallbackFrom: timing.fallbackFrom,
    tokens: timing.totalTokens,
  };
}

export function readRaceLog(): RaceLogEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RACE_LOG_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    recordHandledCatch('src.raceLog.read', err);
    return [];
  }
}

function writeRaceLog(entries: RaceLogEntry[]): void {
  try {
    localStorage.setItem(RACE_LOG_KEY, JSON.stringify(entries.slice(-MAX_RACE_LOG_ENTRIES)));
  } catch (err) {
    recordHandledCatch('src.raceLog.write', err);
  }
}

export function appendRaceLog(entry: RaceLogEntry): void {
  writeRaceLog([...readRaceLog(), entry]);
}

export function markRaceLogWrong(resultId: string): void {
  writeRaceLog(readRaceLog().map((e) => (e.id === resultId ? { ...e, markedWrong: true } : e)));
}

export function clearRaceLog(): void {
  try {
    localStorage.removeItem(RACE_LOG_KEY);
  } catch (err) {
    recordHandledCatch('src.raceLog.clear', err);
  }
}

export interface RaceSummary {
  total: number;
  answered: number;
  abstain: number;
  failed: number;
  cancelled: number;
  markedWrong: number;
  /** Diteruskan ke AI: bukan jawaban lokal dan bukan cache. */
  escalated: number;
  images: number;
  fallbacks: number;
  p50Ms: number;
  p95Ms: number;
}

export function summarizeRaceLog(entries: readonly RaceLogEntry[]): RaceSummary {
  const count = (test: (e: RaceLogEntry) => boolean) => entries.filter(test).length;
  const times = entries
    .filter((e) => e.outcome === 'ANSWERED' || e.outcome === 'ABSTAIN')
    .map((e) => e.totalMs)
    .sort((a, b) => a - b);
  const percentile = (p: number) => times[Math.max(0, Math.ceil(p * times.length) - 1)] ?? 0;
  return {
    total: entries.length,
    answered: count((e) => e.outcome === 'ANSWERED'),
    abstain: count((e) => e.outcome === 'ABSTAIN'),
    failed: count((e) => e.outcome === 'FAILED'),
    cancelled: count((e) => e.outcome === 'CANCELLED'),
    markedWrong: count((e) => Boolean(e.markedWrong)),
    escalated: count((e) => e.engine !== 'LOCAL' && !e.cached && e.outcome !== 'CANCELLED'),
    images: count((e) => e.hasImage),
    fallbacks: count((e) => Boolean(e.fallbackFrom)),
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
  };
}
