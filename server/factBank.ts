/**
 * Structured fact bank (architecture stage 2, expanded before stage 3).
 *
 * Categories: historical Indonesian polities (CAPITAL) and famous landmarks
 * (GIFTED_BY / GIFT_RECIPIENT / LOCATED_IN / DYNASTY) — the classes proven to
 * swap relation owner in false-positive benchmarks. A fact may answer locally
 * only when the stage-1 target parser is confident, the relation owner matches
 * the relation, the entity alias matches exactly, and the record is sourced,
 * verified, and not expired. Everything else abstains so the legacy local
 * bank / external routing decides. This is not the stage-3 mandatory gate:
 * legacy local answers outside the fact bank are untouched.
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
  {
    entityId: "demak",
    entityName: "Kesultanan Demak",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Bintoro",
    answerType: "CITY",
    aliases: ["Demak", "Kerajaan Demak"],
    source: "https://en.wikipedia.org/wiki/Demak_Sultanate",
    verifiedAt: VERIFIED_AT,
    confidence: 0.93,
    temporalScope: "historical",
    notes: "Wikipedia fallback (no better open source found): capital Bintara/Bintoro, Demak; later moved to Prawata/Pajang, dated wording abstains.",
  },
  {
    entityId: "aceh-darussalam",
    entityName: "Kesultanan Aceh Darussalam",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Banda Aceh",
    answerType: "CITY",
    aliases: ["Aceh Darussalam", "Kesultanan Aceh"],
    source: "https://kesbangpol.bandaacehkota.go.id/2022/04/22/sejarah-kota-banda-aceh/",
    verifiedAt: VERIFIED_AT,
    confidence: 0.95,
    temporalScope: "historical",
    notes: "Pemerintah Kota Banda Aceh: Banda Aceh was capital of Kesultanan Aceh Darussalam (Kutaraja).",
  },
  {
    entityId: "gowa",
    entityName: "Kerajaan Gowa",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Somba Opu",
    answerType: "CITY",
    aliases: ["Gowa", "Kesultanan Gowa", "Gowa-Tallo"],
    source: "https://ejournal.brin.go.id/berkalaarkeologi/article/download/5184/3809",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Berkala Arkeologi/BRIN: capital moved to Somba Opu for strategic reasons; earlier Tamalate, dated wording abstains.",
  },
  {
    entityId: "tarumanagara",
    entityName: "Kerajaan Tarumanagara",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Sundapura",
    answerType: "CITY",
    aliases: ["Tarumanagara", "Tarumanegara", "Kerajaan Tarumanegara", "Taruma"],
    source: "https://en.wikipedia.org/wiki/Tarumanagara",
    verifiedAt: VERIFIED_AT,
    confidence: 0.92,
    temporalScope: "historical",
    notes: "Wikipedia fallback: capital Sundapura between modern North Jakarta and Bekasi.",
  },
  {
    entityId: "siak-sri-indrapura",
    entityName: "Kesultanan Siak Sri Indrapura",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Siak Sri Indrapura",
    answerType: "CITY",
    aliases: ["Siak Sri Indrapura", "Siak Sri Inderapura", "Kesultanan Siak"],
    source: "https://dipersip.riau.go.id/post/istana-siak",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Dinas Perpustakaan dan Kearsipan Riau: centre moved several times and finally settled at Siak Sri Indrapura; dated wording abstains.",
  },
  {
    entityId: "palembang-darussalam",
    entityName: "Kesultanan Palembang Darussalam",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Palembang",
    answerType: "CITY",
    aliases: ["Palembang Darussalam", "Kesultanan Palembang"],
    source: "https://repositori.kemendikdasmen.go.id/26725/1/FRAGMEN%20PERADABAN%20PALEMBANG%20TEMPO%20DOELOE.pdf",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Balai Arkeologi Palembang booklet (Kemendikdasmen repositori): capital of Kesultanan Palembang Darussalam on the Musi.",
  },
  {
    entityId: "singasari",
    entityName: "Kerajaan Singasari",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Kutaraja",
    answerType: "CITY",
    aliases: ["Singasari", "Singhasari", "Singosari", "Tumapel", "Kerajaan Tumapel"],
    source: "https://id.wikipedia.org/wiki/Singhasari",
    verifiedAt: VERIFIED_AT,
    confidence: 0.92,
    temporalScope: "historical",
    notes: "Wikipedia fallback: Tumapel capital first named Kutaraja, renamed Singhasari in 1254; dated wording abstains.",
  },
];

export const LANDMARK_FACTS: FactRecord[] = [
  {
    entityId: "statue-of-liberty",
    entityName: "Patung Liberty",
    entityType: "LANDMARK",
    relation: "GIFTED_BY",
    answer: "Prancis",
    answerType: "COUNTRY",
    aliases: ["Statue of Liberty"],
    source: "https://www.nps.gov/npnh/learn/news/fact-sheet-stli.htm",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "historical",
    notes: "U.S. National Park Service: gift of friendship from the people of France to the people of the United States.",
  },
  {
    entityId: "statue-of-liberty",
    entityName: "Patung Liberty",
    entityType: "LANDMARK",
    relation: "GIFT_RECIPIENT",
    answer: "Amerika Serikat",
    answerType: "COUNTRY",
    aliases: ["Statue of Liberty"],
    source: "https://www.nps.gov/npnh/learn/news/fact-sheet-stli.htm",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "historical",
    notes: "U.S. National Park Service: gift from the people of France to the people of the United States.",
  },
  {
    entityId: "statue-of-liberty",
    entityName: "Patung Liberty",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Amerika Serikat",
    answerType: "COUNTRY",
    aliases: ["Statue of Liberty"],
    source: "https://www.nps.gov/articles/000/statue-of-liberty-tour.htm",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "U.S. National Park Service: located in New York Harbor.",
  },
  {
    entityId: "eiffel-tower",
    entityName: "Menara Eiffel",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Prancis",
    answerType: "COUNTRY",
    aliases: ["Eiffel Tower"],
    source: "https://www.britannica.com/topic/Eiffel-Tower-Paris-France",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "Encyclopaedia Britannica: wrought-iron structure in Paris, France.",
  },
  {
    entityId: "taj-mahal",
    entityName: "Taj Mahal",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "India",
    answerType: "COUNTRY",
    aliases: ["Taj Mahal"],
    source: "https://whc.unesco.org/document/216413",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Taj Mahal in Agra District, Uttar Pradesh, India.",
  },
  {
    entityId: "taj-mahal",
    entityName: "Taj Mahal",
    entityType: "LANDMARK",
    relation: "DYNASTY",
    answer: "Mughal",
    answerType: "DYNASTY",
    aliases: ["Taj Mahal"],
    source: "https://whc.unesco.org/document/216413",
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "historical",
    notes: "UNESCO: built by Mughal Emperor Shah Jahan.",
  },
  {
    entityId: "borobudur",
    entityName: "Candi Borobudur",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Indonesia",
    answerType: "COUNTRY",
    aliases: ["Borobudur"],
    source: "https://whc.unesco.org/document/217008",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Borobudur Temple Compounds in Central Java, Indonesia.",
  },
  {
    entityId: "angkor-wat",
    entityName: "Angkor Wat",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Kamboja",
    answerType: "COUNTRY",
    aliases: ["Angkor"],
    source: "https://whc.unesco.org/document/217095",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Angkor in Cambodia's northern province of Siem Reap, including Angkor Wat.",
  },
  {
    entityId: "colosseum",
    entityName: "Colosseum",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Italia",
    answerType: "COUNTRY",
    aliases: ["Koloseum", "Colosseo"],
    source: "https://whc.unesco.org/en/documents/184164/",
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "static",
    notes: "UNESCO: Colosseum, Historic Centre of Rome (Italy).",
  },
  {
    entityId: "great-wall",
    entityName: "Tembok Besar",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Tiongkok",
    answerType: "COUNTRY",
    aliases: ["Tembok Besar Tiongkok", "Tembok Raksasa", "Great Wall"],
    source: "https://whc.unesco.org/en/list/438",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Great Wall on the northern border of China.",
  },
  {
    entityId: "pyramids-of-giza",
    entityName: "Piramida Giza",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Mesir",
    answerType: "COUNTRY",
    aliases: ["Piramida Agung Giza", "Pyramids of Giza"],
    source: "https://whc.unesco.org/en/list/86",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Pyramid Fields from Giza to Dahshur, Egypt.",
  },
];

export const FACT_BANK_FACTS: FactRecord[] = [
  ...HISTORICAL_POLITY_FACTS,
  ...LANDMARK_FACTS,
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
  if (!target.relation) return null;
  // Donor/recipient relations are owned by the donor/recipient side of the
  // gift, while the stored entity is the landmark itself. Every other
  // relation must be owned by the entity; container-country capitals and
  // donor attributes never resolve through the fact bank.
  const ownerMatches =
    target.relationOwner === "entity" ||
    (target.relation === "GIFTED_BY" && target.relationOwner === "donor") ||
    (target.relation === "GIFT_RECIPIENT" && target.relationOwner === "recipient");
  if (!ownerMatches) return null;
  if (target.negated || target.ambiguities.length > 0) return null;
  if (target.confidence < 0.9) return null;
  // Dated/live wording can make a historical capital wrong for that time.
  if (target.temporal?.freshness === "dated" || target.temporal?.freshness === "live") {
    return null;
  }

  const entityKey = normalizeEntity(target.entityText);
  if (!entityKey) return null;

  const records = options.records ?? FACT_BANK_FACTS;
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
