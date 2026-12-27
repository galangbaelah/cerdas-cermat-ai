/**
 * Lazy Loader for Large Client Offline Banks (`riddleAndTrickBank.ts` & `instantKnowledgeBank.ts`)
 * Splits ~3,300 lines of static trivia/riddle tables out of the initial browser JS bundle
 * while warming them asynchronously on idle (or on-demand before submit).
 */
import { recordHandledCatch } from '../../shared/catchTelemetry';
import type { solveInstantKnowledgeBank } from './instantKnowledgeBank';
import type { solveLetteredCategoryNegation } from '../../shared/knowledge/categoryMembership';
import type { solveInstantRiddleBank } from './knowledge/riddleAndTrickBank';

type RiddleSolverFn = typeof solveInstantRiddleBank;
type KnowledgeSolverFn = typeof solveInstantKnowledgeBank;
type NegationSolverFn = typeof solveLetteredCategoryNegation;

export interface RetryableLoader<T> {
  /** Modul yang sudah siap, atau null bila belum/gagal dimuat. */
  current: () => T | null;
  load: () => Promise<T>;
}

/**
 * Memuat sekali dan berbagi Promise yang sedang berjalan. Promise gagal tidak
 * disimpan, jadi pemanggilan berikutnya mencoba lagi tanpa reload halaman.
 */
export function createRetryableLoader<T>(importer: () => Promise<T>): RetryableLoader<T> {
  let loaded: T | null = null;
  let pending: Promise<T> | null = null;
  return {
    current: () => loaded,
    load: () => {
      if (loaded !== null) return Promise.resolve(loaded);
      pending ??= importer()
        .then((value) => (loaded = value))
        .catch((err: unknown) => {
          pending = null;
          throw err;
        });
      return pending;
    },
  };
}

const riddleBank = createRetryableLoader<RiddleSolverFn>(() =>
  import('./knowledge/riddleAndTrickBank').then((mod) => mod.solveInstantRiddleBank),
);
const knowledgeBank = createRetryableLoader<KnowledgeSolverFn>(() =>
  import('./instantKnowledgeBank').then((mod) => mod.solveInstantKnowledgeBank),
);
const negationBank = createRetryableLoader<NegationSolverFn>(() =>
  import('../../shared/knowledge/categoryMembership').then((mod) => mod.solveLetteredCategoryNegation),
);
let idleWarmupScheduled = false;

export function areLazyClientBanksLoaded(): boolean {
  return riddleBank.current() !== null && knowledgeBank.current() !== null && negationBank.current() !== null;
}

export function tryLoadedRiddleBank(question: string): ReturnType<RiddleSolverFn> {
  return riddleBank.current()?.(question) ?? null;
}

export function tryLoadedKnowledgeBank(question: string): ReturnType<KnowledgeSolverFn> {
  return knowledgeBank.current()?.(question) ?? null;
}

export function tryLoadedNegationBank(...args: Parameters<NegationSolverFn>): ReturnType<NegationSolverFn> {
  return negationBank.current()?.(...args) ?? null;
}

export function ensureRiddleBankLoaded(): Promise<RiddleSolverFn> {
  return riddleBank.load();
}

export function ensureKnowledgeBankLoaded(): Promise<KnowledgeSolverFn> {
  return knowledgeBank.load();
}

export async function ensureLazyClientBanksLoaded(): Promise<void> {
  await Promise.all([ensureRiddleBankLoaded(), ensureKnowledgeBankLoaded(), negationBank.load()]);
}

/** Pemanasan best-effort: kegagalan dicatat, lalu dicoba lagi saat submit. */
function warmUpInBackground(): void {
  ensureLazyClientBanksLoaded().catch((err: unknown) => recordHandledCatch('client.lazyBanks.warmup', err));
}

export function scheduleIdleClientBanksWarmup(): void {
  if (idleWarmupScheduled || areLazyClientBanksLoaded()) return;
  idleWarmupScheduled = true;

  if (typeof window === 'undefined') {
    warmUpInBackground();
    return;
  }

  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
  };
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(() => {
      warmUpInBackground();
    }, { timeout: 1500 });
  } else {
    window.setTimeout(() => {
      warmUpInBackground();
    }, 900);
  }
}

// In Node test runners (no browser window), start loading immediately so subsequent tests hit local banks.
if (typeof window === 'undefined') {
  warmUpInBackground();
}
