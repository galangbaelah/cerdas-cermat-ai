/**
 * Redeploy-safe JSON Snapshot Export/Import for persistent runtime data:
 * - `approved_facts.json` (Knowledge Graph overrides)
 * - `fact_candidates.json` (Auto-Curation queue)
 * - `error_queue.json` (Error Feedback records)
 * - `learned_answers.json` (Current-version learned semantic cache only)
 */
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";
import type { FactRecord } from "../shared/factBank/factBank";
import { getErrorRecords, importErrorRecords, type ErrorRecord } from "./errorFeedback";
import {
  exportFactCandidates,
  importFactCandidates,
  type FactCurationCandidate,
} from "./factCurationQueue";
import { knowledgeGraphStore } from "./knowledgeGraphStore";
import {
  ENGINE_CACHE_VERSION,
  exportLearnedCacheEntries,
  importLearnedCacheEntries,
  type LearnedCacheRecord,
} from "./learnedCache";

export interface PersistenceSnapshot {
  schemaVersion: 1;
  exportedAt: string;
  appVersion: string;
  engineCacheVersion: string;
  counts: {
    approvedFacts: number;
    candidateFacts: number;
    errorQueue: number;
    learnedCache: number;
  };
  data: {
    approvedFacts: FactRecord[];
    candidateFacts: FactCurationCandidate[];
    errorQueue: ErrorRecord[];
    learnedCache: Record<string, LearnedCacheRecord>;
  };
}

export function exportPersistenceSnapshot(): PersistenceSnapshot {
  const approvedFacts = knowledgeGraphStore.getApprovedFacts();
  const candidateFacts = exportFactCandidates();
  const errorQueue = getErrorRecords();
  const learnedCache = exportLearnedCacheEntries();

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    appVersion: APP_VERSION_NUMBER,
    engineCacheVersion: ENGINE_CACHE_VERSION,
    counts: {
      approvedFacts: approvedFacts.length,
      candidateFacts: candidateFacts.length,
      errorQueue: errorQueue.length,
      learnedCache: Object.keys(learnedCache).length,
    },
    data: {
      approvedFacts,
      candidateFacts,
      errorQueue,
      learnedCache,
    },
  };
}

export async function importPersistenceSnapshot(
  input: {
    data: {
      approvedFacts?: FactRecord[];
      candidateFacts?: FactCurationCandidate[];
      errorQueue?: ErrorRecord[];
      learnedCache?: Record<string, LearnedCacheRecord>;
    };
  },
  strategy: "merge" | "replace" = "merge"
): Promise<{
  strategy: "merge" | "replace";
  approvedFacts: { imported: number; skipped: number; total: number };
  candidateFacts: { imported: number; total: number };
  errorQueue: { imported: number; total: number };
  learnedCache: { imported: number; skipped: number; total: number };
}> {
  const data = input.data || {};
  const approvedFacts = await knowledgeGraphStore.importApprovedFacts(
    Array.isArray(data.approvedFacts) ? data.approvedFacts : [],
    strategy
  );
  const candidateFacts = await importFactCandidates(
    Array.isArray(data.candidateFacts) ? data.candidateFacts : [],
    strategy
  );
  const errorQueue = importErrorRecords(
    Array.isArray(data.errorQueue) ? data.errorQueue : [],
    strategy
  );
  const learnedCache = await importLearnedCacheEntries(
    data.learnedCache && typeof data.learnedCache === "object" ? data.learnedCache : {},
    strategy
  );

  return {
    strategy,
    approvedFacts,
    candidateFacts,
    errorQueue,
    learnedCache,
  };
}
