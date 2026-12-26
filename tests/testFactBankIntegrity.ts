import assert from "node:assert/strict";
import test from "node:test";
import {
  FACT_BANK_FACTS,
  lookupFactBank,
  validateFactRecords,
  type FactRecord,
} from "../shared/factBank/factBank";
import { parseQuestionTarget } from "../shared/questionTargetParser";

test("FACT_BANK_FACTS passes strict integrity checks (no alias conflicts, valid sources, non-stale expiresAt)", () => {
  assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  assert.ok(FACT_BANK_FACTS.length >= 1400);
  const nowMs = Date.now();
  for (const fact of FACT_BANK_FACTS) {
    assert.ok(fact.source.startsWith("https://"), `${fact.entityId}: source must use https://`);
    if (fact.expiresAt) {
      assert.ok(
        Date.parse(`${fact.expiresAt}T23:59:59Z`) >= nowMs,
        `${fact.entityId}: expiresAt ${fact.expiresAt} is stale`,
      );
    }
  }
});

test("validateFactRecords rejects alias conflicts, empty/placeholder sources, blank aliases, and stale expiresAt", () => {
  const base: FactRecord = {
    entityId: "contoh-a",
    entityName: "Entitas Contoh",
    entityType: "PROVINCE",
    relation: "CAPITAL",
    answer: "Kota A",
    answerType: "CITY",
    aliases: ["Contoh"],
    source: "https://example.org/source-a",
    verifiedAt: "2026-12-24",
    expiresAt: "2027-12-24",
    confidence: 0.95,
    temporalScope: "current",
  };

  const aliasConflictErrors = validateFactRecords(
    [
      base,
      {
        ...base,
        entityId: "contoh-b",
        entityName: "Entitas Lain",
        answer: "Kota B",
        aliases: ["Contoh"],
      },
    ],
    { now: new Date("2026-12-26T00:00:00Z") },
  );
  assert.ok(
    aliasConflictErrors.some((e) => e.includes("alias conflict on CAPITAL::contoh")),
    `expected alias conflict error, got: ${aliasConflictErrors.join("; ")}`,
  );

  const sourceAndAliasErrors = validateFactRecords(
    [
      { ...base, entityId: "src-empty", source: "" },
      { ...base, entityId: "src-todo", source: "todo", aliases: ["Alias B", "  "] },
    ],
    { now: new Date("2026-12-26T00:00:00Z") },
  );
  assert.ok(sourceAndAliasErrors.some((e) => e.includes("src-empty: source required")));
  assert.ok(sourceAndAliasErrors.some((e) => e.includes("src-todo: source required")));
  assert.ok(sourceAndAliasErrors.some((e) => e.includes("src-todo: aliases must not contain empty strings")));

  const staleErrors = validateFactRecords(
    [{ ...base, entityId: "stale-fact", expiresAt: "2025-01-01" }],
    { now: new Date("2026-12-26T00:00:00Z") },
  );
  assert.ok(
    staleErrors.some((e) => e.includes("stale-fact: expiresAt 2025-01-01 is stale/expired")),
    `expected stale expiresAt error, got: ${staleErrors.join("; ")}`,
  );
});

test("Banten province vs Kesultanan Banten alias disambiguation stays exact", () => {
  assert.equal(lookupFactBank(parseQuestionTarget("Ibu kota Banten adalah?"))?.answer, "Serang");
  assert.equal(lookupFactBank(parseQuestionTarget("Kesultanan Banten beribu kota di mana?"))?.answer, "Surasowan");
});
