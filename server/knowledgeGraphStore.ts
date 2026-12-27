import { recordHandledCatch } from "../shared/catchTelemetry";
/**
 * Pillar 1 — High-Scale O(1) Indexed Knowledge Graph Store
 * Location: server/knowledgeGraphStore.ts
 *
 * Unifies:
 * 1. Built-in curated `FACT_BANK_FACTS` (1,498+ sourced records)
 * 2. Local Wikidata / JSONL packs (`server/data/knowledge_packs/*.jsonl`, 50,000+ scalable)
 * 3. Owner-approved Auto-Curation facts (`server/data/approved_facts.json`)
 *
 * Uses O(1) hash-bucket indexing (`relation::normalizedEntity` and stripped-polity keys)
 * so looking up 1 fact out of 100,000 records takes < 0.05 ms without native C++ addons.
 */
import fs from "node:fs";
import path from "node:path";
import type { QuestionTarget } from "../shared/questionTargetParser";
import {
  FACT_BANK_FACTS,
  lookupFactBankChainForGate,
  type FactRecord,
} from "../shared/factBank/factBank";
import { expectedAnswerForGate, findFactChoiceIndexes } from "../shared/factBank/factBankReasoning";
import { getPersistentDataDir, resolveSafeDataPath } from "./dataDir";

function getPacksDir(): string {
  return path.join(getPersistentDataDir(), "knowledge_packs");
}

function getApprovedFactsFile(): string {
  return resolveSafeDataPath("approved_facts.json");
}

function assertSafeDataPath(targetPath: string): void {
  const base = getPersistentDataDir();
  const resolved = path.resolve(targetPath);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new Error("Unsafe knowledge store path");
  }
}

export function normalizeKgEntity(text: string | null | undefined): string {
  return (text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function stripPolityPrefix(entityKey: string): string {
  return entityKey.replace(/^(?:kerajaan|kesultanan|kemaharajaan|provinsi|negara|kota|kabupaten)\s+/, "");
}

function isValidFactRecord(raw: unknown): raw is FactRecord {
  if (!raw || typeof raw !== "object") return false;
  const r = raw as Partial<FactRecord>;
  return (
    typeof r.entityId === "string" &&
    r.entityId.trim().length > 0 &&
    typeof r.entityName === "string" &&
    r.entityName.trim().length > 0 &&
    typeof r.relation === "string" &&
    r.relation.trim().length > 0 &&
    typeof r.answer === "string" &&
    r.answer.trim().length > 0 &&
    typeof r.source === "string" &&
    r.source.trim().length > 0 &&
    typeof r.verifiedAt === "string" &&
    r.verifiedAt.trim().length > 0 &&
    typeof r.confidence === "number" &&
    r.confidence >= 0.9
  );
}

class IndexedKnowledgeGraphStore {
  private initialized = false;
  private exactIndex = new Map<string, FactRecord[]>();
  private strippedIndex = new Map<string, FactRecord[]>();
  private recordPriority = new WeakMap<FactRecord, number>();
  private indexedEntityIds = new Set<string>();
  private approvedFacts: FactRecord[] = [];
  private packFactCount = 0;
  private totalIndexedCount = 0;

  private addRecordToIndex(record: FactRecord, priority: number): void {
    this.recordPriority.set(record, priority);
    const names = [record.entityName, ...(Array.isArray(record.aliases) ? record.aliases : [])];
    const seenExact = new Set<string>();
    const seenStripped = new Set<string>();

    for (const name of names) {
      const norm = normalizeKgEntity(name);
      if (!norm) continue;
      const exactKey = `${record.relation}::${norm}`;
      if (!seenExact.has(exactKey)) {
        seenExact.add(exactKey);
        const bucket = this.exactIndex.get(exactKey);
        if (bucket) bucket.push(record);
        else this.exactIndex.set(exactKey, [record]);
      }

      const stripped = stripPolityPrefix(norm);
      if (stripped && stripped !== norm) {
        const strippedKey = `${record.relation}::${stripped}`;
        if (!seenStripped.has(strippedKey)) {
          seenStripped.add(strippedKey);
          const sBucket = this.strippedIndex.get(strippedKey);
          if (sBucket) sBucket.push(record);
          else this.strippedIndex.set(strippedKey, [record]);
        }
      }
    }
    const factIdentity = `${record.relation}::${record.entityId}`;
    if (!this.indexedEntityIds.has(factIdentity)) {
      this.indexedEntityIds.add(factIdentity);
      this.totalIndexedCount += 1;
    }
  }

  private loadDiskPacks(): FactRecord[] {
    const loaded: FactRecord[] = [];
    try {
      const packsDir = getPacksDir();
      assertSafeDataPath(packsDir);
      if (!fs.existsSync(packsDir)) return loaded;
      const files = fs.readdirSync(packsDir).filter((f) => f.endsWith(".jsonl") || f.endsWith(".json")).sort();
      for (const file of files) {
        const fullPath = path.join(packsDir, file);
        assertSafeDataPath(fullPath);
        const raw = fs.readFileSync(fullPath, "utf8");
        if (file.endsWith(".jsonl")) {
          for (const line of raw.split(/\r?\n/)) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
              const parsed = JSON.parse(trimmed);
              if (isValidFactRecord(parsed)) loaded.push(parsed);
            } catch (err) { recordHandledCatch("server.knowledgeGraphStore.1", err); }
          }
        } else {
          try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              for (const item of parsed) {
                if (isValidFactRecord(item)) loaded.push(item);
              }
            }
          } catch (err) { recordHandledCatch("server.knowledgeGraphStore.2", err); }
        }
      }
    } catch (err) { recordHandledCatch("server.knowledgeGraphStore.3", err); }
    return loaded;
  }

  private loadApprovedFacts(): FactRecord[] {
    try {
      const approvedFile = getApprovedFactsFile();
      assertSafeDataPath(approvedFile);
      if (!fs.existsSync(approvedFile)) return [];
      const parsed = JSON.parse(fs.readFileSync(approvedFile, "utf8"));
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidFactRecord);
    } catch {
      return [];
    }
  }

  ensureInitialized(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.exactIndex.clear();
    this.strippedIndex.clear();
    this.indexedEntityIds.clear();
    this.totalIndexedCount = 0;

    // Priority order: owner-approved (3) > built-in FactBank (2) > disk packs (1)
    this.approvedFacts = this.loadApprovedFacts();
    for (const fact of this.approvedFacts) {
      this.addRecordToIndex(fact, 3);
    }

    for (const fact of FACT_BANK_FACTS) {
      this.addRecordToIndex(fact, 2);
    }

    const packs = this.loadDiskPacks();
    this.packFactCount = packs.length;
    for (const fact of packs) {
      this.addRecordToIndex(fact, 1);
    }
  }

  reload(): void {
    this.initialized = false;
    this.ensureInitialized();
  }

  getStats(): {
    builtInCount: number;
    approvedCount: number;
    packCount: number;
    totalFacts: number;
    indexedKeys: number;
  } {
    this.ensureInitialized();
    return {
      builtInCount: FACT_BANK_FACTS.length,
      approvedCount: this.approvedFacts.length,
      packCount: this.packFactCount,
      totalFacts: this.totalIndexedCount,
      indexedKeys: this.exactIndex.size,
    };
  }

  getApprovedFacts(): FactRecord[] {
    this.ensureInitialized();
    return [...this.approvedFacts];
  }

  async appendApprovedFact(record: FactRecord): Promise<FactRecord> {
    this.ensureInitialized();
    if (!isValidFactRecord(record)) {
      throw new Error("Invalid FactRecord for Knowledge Graph");
    }

    // Replace existing approved fact with same entityId + relation if present
    const next = this.approvedFacts.filter(
      (f) => !(f.entityId === record.entityId && f.relation === record.relation)
    );
    next.push(record);
    this.approvedFacts = next;

    const dataDir = getPersistentDataDir();
    const approvedFile = getApprovedFactsFile();
    assertSafeDataPath(approvedFile);
    await fs.promises.mkdir(dataDir, { recursive: true });
    const tmpFile = `${approvedFile}.tmp.${process.pid}.${Date.now()}`;
    assertSafeDataPath(tmpFile);
    await fs.promises.writeFile(tmpFile, JSON.stringify(this.approvedFacts, null, 2), "utf8");
    await fs.promises.rename(tmpFile, approvedFile);

    // Hot-index immediately for 0ms runtime queries
    this.reload();
    return record;
  }

  async importApprovedFacts(
    records: FactRecord[],
    strategy: "merge" | "replace" = "merge",
    now = new Date()
  ): Promise<{ imported: number; skipped: number; total: number }> {
    this.ensureInitialized();
    const valid: FactRecord[] = [];
    let skipped = 0;
    for (const r of records) {
      const notExpired =
        !r.expiresAt || now.getTime() <= Date.parse(`${r.expiresAt}T23:59:59Z`);
      if (isValidFactRecord(r) && notExpired) {
        valid.push(r);
      } else {
        skipped++;
      }
    }

    const baseMap = new Map<string, FactRecord>();
    if (strategy === "merge") {
      for (const existing of this.approvedFacts) {
        baseMap.set(`${existing.entityId}::${existing.relation}`, existing);
      }
    }
    for (const item of valid) {
      baseMap.set(`${item.entityId}::${item.relation}`, item);
    }

    this.approvedFacts = Array.from(baseMap.values());
    const dataDir = getPersistentDataDir();
    const approvedFile = getApprovedFactsFile();
    assertSafeDataPath(approvedFile);
    await fs.promises.mkdir(dataDir, { recursive: true });
    const tmpFile = `${approvedFile}.tmp.${process.pid}.${Date.now()}`;
    assertSafeDataPath(tmpFile);
    await fs.promises.writeFile(tmpFile, JSON.stringify(this.approvedFacts, null, 2), "utf8");
    await fs.promises.rename(tmpFile, approvedFile);
    this.reload();
    return { imported: valid.length, skipped, total: this.approvedFacts.length };
  }

  lookup(target: QuestionTarget, now = new Date()): FactRecord | null {
    this.ensureInitialized();
    if (!target.relation) return null;

    const ownerMatches =
      target.relationOwner === "entity" ||
      (target.relation === "GIFTED_BY" && target.relationOwner === "donor") ||
      (target.relation === "GIFT_RECIPIENT" && target.relationOwner === "recipient");
    if (!ownerMatches) return null;
    if (target.negated || target.ambiguities.length > 0) return null;
    if (target.confidence < 0.9) return null;
    if (target.temporal?.freshness === "dated") return null;

    const entityKey = normalizeKgEntity(target.entityText);
    if (!entityKey) return null;

    const filterEligible = (candidates: FactRecord[] | undefined): FactRecord[] => {
      if (!candidates || candidates.length === 0) return [];
      return candidates.filter((fact) => {
        if (target.answerType && fact.answerType && fact.answerType !== target.answerType) return false;
        if (fact.confidence < 0.9 || !fact.source || !fact.verifiedAt) return false;
        if (target.temporal?.freshness === "live" && fact.temporalScope !== "current") return false;
        if (fact.expiresAt && now.getTime() > new Date(`${fact.expiresAt}T23:59:59Z`).getTime()) {
          return false;
        }
        return true;
      });
    };

    let matches = filterEligible(this.exactIndex.get(`${target.relation}::${entityKey}`));
    if (matches.length === 0) {
      const stripped = stripPolityPrefix(entityKey);
      if (stripped && stripped !== entityKey) {
        matches = filterEligible(this.strippedIndex.get(`${target.relation}::${stripped}`));
      }
    }

    if (matches.length === 0) return null;
    // Let higher-priority layers (approved > built-in > pack) override lower layers
    // instead of turning an owner correction into an ambiguity abstain.
    const maxPriority = Math.max(...matches.map((m) => this.recordPriority.get(m) ?? 0));
    const topMatches = matches.filter((m) => (this.recordPriority.get(m) ?? 0) === maxPriority);
    const distinctAnswers = new Set(topMatches.map((m) => normalizeKgEntity(m.answer)));
    if (distinctAnswers.size !== 1) return null;

    const chosen = topMatches[0];
    if (target.choices?.length && findFactChoiceIndexes(target.choices, chosen).length !== 1) return null;
    return chosen;
  }

  lookupExpectedForGate(question: string, target: QuestionTarget): string | undefined {
    const direct = this.lookup(target);
    if (direct) return expectedAnswerForGate(direct, target.choices);
    return lookupFactBankChainForGate(question, target);
  }
}

export const knowledgeGraphStore = new IndexedKnowledgeGraphStore();
