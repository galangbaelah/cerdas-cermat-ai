import { recordHandledCatch } from "../shared/catchTelemetry";
/**
 * Pillar 5 — Auto-Curation FactBank Candidate Queue
 * Location: server/factCurationQueue.ts
 *
 * Automatically captures high-confidence, grounded static entity-relation discoveries
 * (e.g., when DeepSeek/Groq + Wikipedia/Serper/Tavily or Dual-AI consensus agrees on a
 * static factual entity+relation not yet in `knowledgeGraphStore`).
 *
 * Owner can review and promote any candidate in 1 click via UI -> permanently saved to
 * `server/data/approved_facts.json` and hot-indexed in O(1) (`0-1 ms` forever).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import type { FactRecord } from "../shared/factBank/factBank";
import { knowledgeGraphStore, normalizeKgEntity } from "./knowledgeGraphStore";
import { isFreshnessQuery, type TavilySearchResultItem } from "./tavilySearch";
import { getPersistentDataDir, resolveSafeDataPath } from "./dataDir";

const MAX_CANDIDATES = 250;

function getCandidatesFile(): string {
  return resolveSafeDataPath("fact_candidates.json");
}

function assertSafeDataPath(targetPath: string): void {
  const base = getPersistentDataDir();
  const resolved = path.resolve(targetPath);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new Error("Unsafe curation store path");
  }
}

export interface FactCurationCandidate {
  id: string;
  entityId: string;
  entityName: string;
  entityType: string;
  relation: string;
  answer: string;
  answerType: string;
  source: string;
  supportingEngine: string;
  confidence: number;
  questionSample: string;
  hitCount: number;
  createdAt: string;
  updatedAt: string;
}

const VOLATILE_RELATIONS = new Set([
  "CURRENT_OFFICE_HOLDER",
  "OFFICE_HOLDER_AT",
  "PRICE",
  "LATEST_WINNER",
  "PH",
  "POH",
  "CONCENTRATION_H",
  "CONCENTRATION_OH",
  "DERIVATIVE_AT",
  "FUNCTION_VALUE",
  "ARITHMETIC_VALUE",
]);

let loaded = false;
let candidates: FactCurationCandidate[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function ensureLoaded(): void {
  if (loaded) return;
  loaded = true;
  try {
    const file = getCandidatesFile();
    assertSafeDataPath(file);
    if (!fs.existsSync(file)) return;
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    if (Array.isArray(parsed)) {
      candidates = parsed.filter(
        (c) =>
          c &&
          typeof c.id === "string" &&
          typeof c.entityName === "string" &&
          typeof c.relation === "string" &&
          typeof c.answer === "string"
      );
    }
  } catch {
    candidates = [];
  }
}

async function flushCandidatesNow(): Promise<void> {
  const dataDir = getPersistentDataDir();
  const file = getCandidatesFile();
  assertSafeDataPath(file);
  await fs.promises.mkdir(dataDir, { recursive: true });
  const tmp = `${file}.tmp.${process.pid}.${Date.now()}`;
  assertSafeDataPath(tmp);
  await fs.promises.writeFile(tmp, JSON.stringify(candidates, null, 2), "utf8");
  await fs.promises.rename(tmp, file);
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(async () => {
    flushTimer = null;
    try {
      await flushCandidatesNow();
    } catch (err) { recordHandledCatch("server.factCurationQueue.1", err); }
  }, 500);
  if (typeof flushTimer.unref === "function") flushTimer.unref();
}

function inferEntityTypeFromRelation(relation: string): { entityType: string; answerType: string } {
  switch (relation) {
    case "CAPITAL":
      return { entityType: "COUNTRY", answerType: "CITY" };
    case "CURRENCY":
      return { entityType: "COUNTRY", answerType: "CURRENCY" };
    case "OFFICIAL_LANGUAGE":
      return { entityType: "COUNTRY", answerType: "LANGUAGE" };
    case "CONTINENT":
    case "CONTINENT_OF":
      return { entityType: "COUNTRY", answerType: "CONTINENT" };
    case "LOCATED_IN_PROVINCE":
      return { entityType: "CITY", answerType: "PROVINCE" };
    case "INVENTOR":
      return { entityType: "INVENTION", answerType: "PERSON" };
    case "AUTHOR":
      return { entityType: "BOOK", answerType: "PERSON" };
    case "PERFORMED_BY_ORGANELLE":
      return { entityType: "CELL_FUNCTION", answerType: "ORGANELLE" };
    case "PERFORMED_BY_ORGAN":
      return { entityType: "BODY_FUNCTION", answerType: "ORGAN" };
    default:
      return { entityType: "ENTITY", answerType: "TEXT" };
  }
}

export function maybeEnqueueFactCandidate(input: {
  question: string;
  answer: string;
  confidence: number;
  engine: string;
  webSearchResults?: TavilySearchResultItem[];
  consensusAgreed?: boolean;
  isSimulated?: boolean;
}): FactCurationCandidate | null {
  if (input.isSimulated) return null;
  const q = (input.question || "").trim();
  const ans = (input.answer || "").trim();
  if (!q || !ans || ans.length > 120) return null;
  if (/^(?:tidak\s+pasti|belum\s+ada|ambigu|premise\s+mismatch|[a-e][.)]\s+)/i.test(ans)) return null;
  if (/[A-E]\s*[.):]\s+\S/.test(q)) return null; // Skip MCQ questions
  if (input.confidence < 92) return null;
  if (isFreshnessQuery(q)) return null;

  const hasWebSource = Boolean(input.webSearchResults && input.webSearchResults.some((r) => r.url));
  if (!hasWebSource && !input.consensusAgreed) return null;

  const target = parseQuestionTarget(q);
  if (
    !target.relation ||
    !target.entityText ||
    target.negated ||
    target.ambiguities.length > 0 ||
    target.confidence < 0.9 ||
    target.temporal?.freshness === "live" ||
    target.temporal?.freshness === "dated" ||
    VOLATILE_RELATIONS.has(target.relation)
  ) {
    return null;
  }

  // Skip if already present in Knowledge Graph
  if (knowledgeGraphStore.lookup(target)) {
    return null;
  }

  const normEntity = normalizeKgEntity(target.entityText);
  if (!normEntity || normEntity.length < 3) return null;

  ensureLoaded();
  const primaryUrl =
    input.webSearchResults?.find((r) => typeof r.url === "string" && /^https?:\/\//i.test(r.url))?.url ||
    "https://id.wikipedia.org (konsensus 2 AI)";

  const existing = candidates.find(
    (c) => normalizeKgEntity(c.entityName) === normEntity && c.relation === target.relation
  );
  const nowIso = new Date().toISOString();

  if (existing) {
    if (normalizeKgEntity(existing.answer) === normalizeKgEntity(ans)) {
      existing.hitCount += 1;
      existing.updatedAt = nowIso;
      existing.confidence = Math.max(existing.confidence, Math.round(input.confidence));
      scheduleFlush();
      return existing;
    }
    // Conflicting answer observed -> remove candidate rather than promoting ambiguous fact
    candidates = candidates.filter((c) => c.id !== existing.id);
    scheduleFlush();
    return null;
  }

  const { entityType, answerType } = inferEntityTypeFromRelation(target.relation);
  const candidate: FactCurationCandidate = {
    id: `fc_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
    entityId: `curated_${normEntity.replace(/\s+/g, "_").slice(0, 48)}`,
    entityName: target.entityText.trim(),
    entityType,
    relation: target.relation,
    answer: ans,
    answerType: target.answerType || answerType,
    source: primaryUrl,
    supportingEngine: input.consensusAgreed ? `${input.engine}+CONSENSUS` : input.engine,
    confidence: Math.min(100, Math.round(input.confidence)),
    questionSample: q.slice(0, 240),
    hitCount: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  candidates.unshift(candidate);
  if (candidates.length > MAX_CANDIDATES) {
    candidates = candidates.slice(0, MAX_CANDIDATES);
  }
  scheduleFlush();
  return candidate;
}

export function listFactCandidates(): FactCurationCandidate[] {
  ensureLoaded();
  return [...candidates];
}

export function removeFactCandidate(id: string): boolean {
  ensureLoaded();
  const before = candidates.length;
  candidates = candidates.filter((c) => c.id !== id);
  if (candidates.length !== before) {
    scheduleFlush();
    return true;
  }
  return false;
}

export async function approveFactCandidate(
  id: string,
  overrides?: { entityName?: string; relation?: string; answer?: string; source?: string }
): Promise<FactRecord | null> {
  ensureLoaded();
  const found = candidates.find((c) => c.id === id);
  if (!found) return null;

  const entityName = (overrides?.entityName || found.entityName).trim();
  const relation = (overrides?.relation || found.relation).trim().toUpperCase();
  const answer = (overrides?.answer || found.answer).trim();
  const source = (overrides?.source || found.source).trim();
  const normId = normalizeKgEntity(entityName).replace(/\s+/g, "_").slice(0, 48) || found.entityId;

  const record: FactRecord = {
    entityId: `approved_${normId}`,
    entityName,
    entityType: found.entityType,
    relation,
    answer,
    answerType: found.answerType,
    aliases: [],
    source,
    verifiedAt: new Date().toISOString().slice(0, 10),
    confidence: 0.98,
    temporalScope: "historical",
  };

  await knowledgeGraphStore.appendApprovedFact(record);
  removeFactCandidate(id);
  return record;
}

export function reloadFactCandidates(): void {
  loaded = false;
  candidates = [];
  ensureLoaded();
}

export function exportFactCandidates(): FactCurationCandidate[] {
  ensureLoaded();
  return [...candidates];
}

export async function importFactCandidates(
  items: FactCurationCandidate[],
  strategy: "merge" | "replace" = "merge"
): Promise<{ imported: number; total: number }> {
  ensureLoaded();
  const valid = items.filter(
    (c) =>
      c &&
      typeof c.id === "string" &&
      typeof c.entityName === "string" &&
      typeof c.relation === "string" &&
      typeof c.answer === "string"
  );
  const map = new Map<string, FactCurationCandidate>();
  if (strategy === "merge") {
    for (const cur of candidates) map.set(cur.id, cur);
  }
  for (const item of valid) map.set(item.id, item);
  candidates = Array.from(map.values()).slice(0, MAX_CANDIDATES);
  await flushCandidatesNow();
  return { imported: valid.length, total: candidates.length };
}

export function resetFactCurationForTest(): void {
  loaded = false;
  candidates = [];
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
}
