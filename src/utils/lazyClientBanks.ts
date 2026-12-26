/**
 * Lazy Loader for Large Client Offline Banks (`riddleAndTrickBank.ts` & `instantKnowledgeBank.ts`)
 * Splits ~3,300 lines of static trivia/riddle tables out of the initial browser JS bundle
 * while warming them asynchronously on idle (or on-demand before submit).
 */
import type { solveInstantKnowledgeBank } from './instantKnowledgeBank';
import type { solveInstantRiddleBank } from './knowledge/riddleAndTrickBank';

type RiddleSolverFn = typeof solveInstantRiddleBank;
type KnowledgeSolverFn = typeof solveInstantKnowledgeBank;

let loadedRiddleSolver: RiddleSolverFn | null = null;
let loadedKnowledgeSolver: KnowledgeSolverFn | null = null;
let riddleLoadPromise: Promise<RiddleSolverFn> | null = null;
let knowledgeLoadPromise: Promise<KnowledgeSolverFn> | null = null;
let idleWarmupScheduled = false;

export function areLazyClientBanksLoaded(): boolean {
  return loadedRiddleSolver !== null && loadedKnowledgeSolver !== null;
}

export function tryLoadedRiddleBank(question: string): ReturnType<RiddleSolverFn> {
  return loadedRiddleSolver ? loadedRiddleSolver(question) : null;
}

export function tryLoadedKnowledgeBank(question: string): ReturnType<KnowledgeSolverFn> {
  return loadedKnowledgeSolver ? loadedKnowledgeSolver(question) : null;
}

export async function ensureRiddleBankLoaded(): Promise<RiddleSolverFn> {
  if (loadedRiddleSolver) return loadedRiddleSolver;
  if (!riddleLoadPromise) {
    riddleLoadPromise = import('./knowledge/riddleAndTrickBank').then((mod) => {
      loadedRiddleSolver = mod.solveInstantRiddleBank;
      return loadedRiddleSolver;
    });
  }
  return await riddleLoadPromise;
}

export async function ensureKnowledgeBankLoaded(): Promise<KnowledgeSolverFn> {
  if (loadedKnowledgeSolver) return loadedKnowledgeSolver;
  if (!knowledgeLoadPromise) {
    knowledgeLoadPromise = import('./instantKnowledgeBank').then((mod) => {
      loadedKnowledgeSolver = mod.solveInstantKnowledgeBank;
      return loadedKnowledgeSolver;
    });
  }
  return await knowledgeLoadPromise;
}

export async function ensureLazyClientBanksLoaded(): Promise<void> {
  await Promise.all([ensureRiddleBankLoaded(), ensureKnowledgeBankLoaded()]);
}

export function scheduleIdleClientBanksWarmup(): void {
  if (idleWarmupScheduled || areLazyClientBanksLoaded()) return;
  idleWarmupScheduled = true;

  if (typeof window === 'undefined') {
    void ensureLazyClientBanksLoaded();
    return;
  }

  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
  };
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(() => {
      void ensureLazyClientBanksLoaded();
    }, { timeout: 1500 });
  } else {
    window.setTimeout(() => {
      void ensureLazyClientBanksLoaded();
    }, 900);
  }
}

// In Node test runners (no browser window), start loading immediately so subsequent tests hit local banks.
if (typeof window === 'undefined') {
  void ensureLazyClientBanksLoaded();
}
