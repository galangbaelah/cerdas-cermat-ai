/**
 * Structured fact bank (architecture stage 2 pilot).
 *
 * Pilot category: historical Indonesian polities, CAPITAL relation only.
 * A fact may answer locally only when the stage-1 target parser is confident,
 * the relation owner is the entity itself, the entity alias matches exactly,
 * and the record is sourced, verified, and not expired. Everything else
 * abstains so the legacy local bank / external routing decides.
 */

import type { QuestionTarget } from "../shared/questionTargetParser";

export interface FactRecord {
  entityId: string;
  entityName: string;
  entityType: string;
  relation: string;
  answer: string;
  answerType: string;
  aliases: string[];
  source: string;
  verifiedAt: string;
  expiresAt?: string;
  confidence: number;
  temporalScope?: string;
  notes?: string;
}

const VERIFIED_AT = "2026-12-24";

export const HISTORICAL_POLITY_FACTS: FactRecord[] = [
  {
    entityId: "majapahit",
    entityName: "Kerajaan Majapahit",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Trowulan",
    answerType: "CITY",
    aliases: ["Majapahit", "Kemaharajaan Majapahit"],
    source: "https://ejournal.brin.go.id/berkalaarkeologi/article/download/5281/3884",
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "historical",
    notes: "Berkala Arkeologi/BRIN: situs Trowulan diyakini bekas ibu kota Majapahit.",
  },
  {
    entityId: "sriwijaya",
    entityName: "Kerajaan Sriwijaya",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Palembang",
    answerType: "CITY",
    aliases: ["Sriwijaya", "Srivijaya", "Sri Vijaya"],
    source: "https://mendel-qa.dev-ext.britannica.com/print/article/439352",
    verifiedAt: VERIFIED_AT,
    confidence: 0.95,
    temporalScope: "historical",
    notes: "Encyclopaedia Britannica (Palembang): capital of Srivijaya 7th to late 12th century; dated/live wording abstains.",
  },
  {
    entityId: "kadiri",
    entityName: "Kerajaan Kadiri",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Daha",
    answerType: "CITY",
    aliases: ["Kadiri", "Kediri", "Kerajaan Kediri", "Panjalu", "Kerajaan Panjalu"],
    source: "https://en.wikipedia.org/wiki/Kediri_(historical_kingdom)",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Capital Dahanapura/Daha, near modern Kediri.",
  },
  {
    entityId: "sunda-pajajaran",
    entityName: "Kerajaan Sunda",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Pakuan Pajajaran",
    answerType: "CITY",
    aliases: ["Sunda", "Pajajaran", "Kerajaan Pajajaran", "Sunda Pajajaran"],
    source: "https://repositori.kemendikdasmen.go.id/27405/2/Monografi%20Daerah%20Jawa%20Barat.pdf",
    verifiedAt: VERIFIED_AT,
    confidence: 0.95,
    temporalScope: "historical",
    notes: "Monografi Daerah Jawa Barat (Kemendikdasmen repositori): pusat Pakuan Pajajaran di daerah Bogor.",
  },
  {
    entityId: "banten-sultanate",
    entityName: "Kesultanan Banten",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Surasowan",
    answerType: "CITY",
    aliases: ["Banten", "Kerajaan Banten"],
    source: "https://repositori.kemendikdasmen.go.id/3951/1/archeological%20remains%20of%20banten%20lama.pdf",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Archaeological remains of Banten Lama: Surasowan made capital of Banten.",
  },
];

export function validateFactRecords(records: FactRecord[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const [index, fact] of records.entries()) {
    const label = fact.entityId || `record-${index}`;
    if (!fact.entityId?.trim()) errors.push(`${label}: entityId required`);
    if (!fact.entityName?.trim()) errors.push(`${label}: entityName required`);
    if (!fact.entityType?.trim()) errors.push(`${label}: entityType required`);
    if (!fact.relation?.trim()) errors.push(`${label}: relation required`);
    if (!fact.answer?.trim()) errors.push(`${label}: answer required`);
    if (!fact.answerType?.trim()) errors.push(`${label}: answerType required`);
    if (!fact.source?.trim()) errors.push(`${label}: source required`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fact.verifiedAt || "")) {
      errors.push(`${label}: verifiedAt must be YYYY-MM-DD`);
    }
    if (fact.expiresAt && !/^\d{4}-\d{2}-\d{2}$/.test(fact.expiresAt)) {
      errors.push(`${label}: expiresAt must be YYYY-MM-DD`);
    }
    if (
      fact.temporalScope &&
      ["current", "live", "dated"].includes(fact.temporalScope) &&
      !fact.expiresAt
    ) {
      errors.push(`${label}: temporal fact requires expiresAt`);
    }
    if (!(fact.confidence >= 0 && fact.confidence <= 1)) {
      errors.push(`${label}: confidence must be within 0..1`);
    }
    const key = `${fact.entityId}::${fact.relation}`;
    if (seen.has(key)) errors.push(`${label}: duplicate entityId+relation ${key}`);
    seen.add(key);
  }
  return errors;
}

function normalizeEntity(text: string | undefined): string {
  return (text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(?:kerajaan|kesultanan|kemaharajaan)\s+/, "");
}

export interface FactBankLookupOptions {
  records?: FactRecord[];
  now?: Date;
}

export function lookupFactBank(
  target: QuestionTarget,
  options: FactBankLookupOptions = {},
): FactRecord | null {
  if (!target.relation || target.relationOwner !== "entity") return null;
  if (target.negated || target.ambiguities.length > 0) return null;
  if (target.confidence < 0.9) return null;
  // Dated/live wording can make a historical capital wrong for that time.
  if (target.temporal?.freshness === "dated" || target.temporal?.freshness === "live") {
    return null;
  }

  const entityKey = normalizeEntity(target.entityText);
  if (!entityKey) return null;

  const records = options.records ?? HISTORICAL_POLITY_FACTS;
  const now = options.now ?? new Date();
  const matches = records.filter((fact) => {
    if (fact.relation !== target.relation) return false;
    if (target.answerType && fact.answerType !== target.answerType) return false;
    if (fact.confidence < 0.9) return false;
    if (!fact.source || !fact.verifiedAt) return false;
    if (fact.expiresAt && now.getTime() > new Date(`${fact.expiresAt}T23:59:59Z`).getTime()) {
      return false;
    }
    const names = [fact.entityName, ...fact.aliases].map(normalizeEntity);
    return names.includes(entityKey);
  });

  if (matches.length !== 1) return null;
  const fact = matches[0];

  if (target.choices?.length) {
    const answerKey = normalizeEntity(fact.answer);
    const choiceKeys = target.choices.map(normalizeEntity);
    if (!choiceKeys.includes(answerKey)) return null;
  }
  return fact;
}
