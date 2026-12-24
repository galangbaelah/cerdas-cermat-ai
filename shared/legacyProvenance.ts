/**
 * v1.4.41 — provenance bank legacy.
 *
 * Akar (bedah sistemik): localGeneralKnowledge/knowledgeGraph/
 * deepReasoningGraph/instant bank menjawab confidence 99-100 tanpa
 * provenance per fakta, termasuk klaim temporal "saat ini" yang
 * berlaku selamanya. Fact bank bersumber (1.498 fakta) sudah punya
 * source/verifiedAt/expiresAt; bank legacy tidak, dan sumbernya
 * TIDAK dikarang di sini.
 *
 * Aturan jujur per kelas bank:
 * - provenance "unverified_legacy": source null, verifiedAt null,
 *   confidence dibatasi maks 90 (tidak pernah 100), dan klaim
 *   temporal volatile wajib abstain/eskalasi di gerbang sampai
 *   faktanya dimigrasi ke fact bank bersumber atau diberi expiry.
 * - provenance "pattern": pola kata/riddle/trap, bukan fakta dunia;
 *   tidak butuh expiry, tetap dibatasi 90 kecuali kontrak solver.
 * - provenance "sourced": hanya fact bank + dated officials +
 *   KNOWN_EVENTS (v1.4.38); confidence 100 sah bila gerbang lolos.
 */

export interface LegacyBankProvenance {
  id: string;
  /** Pola modelUsed engine bank ini. */
  pattern: RegExp;
  files: string[];
  provenance: "unverified_legacy" | "pattern" | "sourced";
  /** Sumber nyata; null bila belum terverifikasi — jangan dikarang. */
  source: string | null;
  verifiedAt: string | null;
  /** volatile = klaim bisa berubah (saat ini/terbaru); wajib expiry. */
  temporal: "static" | "volatile" | "mixed";
  expiresAt: string | null;
  maxConfidence: number;
}

export const LEGACY_BANK_PROVENANCE: LegacyBankProvenance[] = [
  {
    id: "local-general-knowledge",
    pattern: /general-knowledge|unified-knowledge/,
    files: ["server/localGeneralKnowledge.ts", "server/knowledgeEngine.ts"],
    provenance: "unverified_legacy",
    source: null,
    verifiedAt: null,
    temporal: "mixed",
    expiresAt: null,
    maxConfidence: 90,
  },
  {
    id: "knowledge-graph",
    pattern: /knowledge-graph/,
    files: ["server/knowledgeGraph.ts"],
    provenance: "unverified_legacy",
    source: null,
    verifiedAt: null,
    temporal: "mixed",
    expiresAt: null,
    maxConfidence: 90,
  },
  {
    id: "deep-reasoning-graph",
    pattern: /deep-reasoning|local-relational/,
    files: ["server/deepReasoningGraph.ts"],
    provenance: "unverified_legacy",
    source: null,
    verifiedAt: null,
    temporal: "mixed",
    expiresAt: null,
    maxConfidence: 90,
  },
  {
    id: "instant-banks",
    pattern: /instant-knowledge-bank|instant-riddle-bank|client-instant/,
    files: [
      "src/utils/instantKnowledgeBank.ts",
      "src/utils/knowledge/cultureAndCivics.ts",
      "src/utils/knowledge/scienceAndLanguage.ts",
      "src/utils/knowledge/riddleAndTrickBank.ts",
    ],
    provenance: "unverified_legacy",
    source: null,
    verifiedAt: null,
    temporal: "mixed",
    expiresAt: null,
    maxConfidence: 90,
  },
  {
    id: "trap-riddle-patterns",
    pattern: /trap|riddle/,
    files: ["shared/trapDetector.ts", "shared/knownRiddles.ts"],
    provenance: "pattern",
    source: null,
    verifiedAt: null,
    temporal: "static",
    expiresAt: null,
    maxConfidence: 90,
  },
  {
    id: "fact-bank-sourced",
    pattern: /fact-bank/,
    files: ["server/factBank.ts"],
    provenance: "sourced",
    source: "per-fakta di server/factBank*.ts",
    verifiedAt: "per-fakta",
    temporal: "mixed",
    expiresAt: "per-fakta",
    maxConfidence: 100,
  },
];

export function lookupLegacyBank(modelUsed: string | undefined): LegacyBankProvenance | undefined {
  const model = (modelUsed || "").toLowerCase();
  if (!model) return undefined;
  return LEGACY_BANK_PROVENANCE.find((bank) => bank.pattern.test(model));
}

/** Confidence sah: bank tanpa provenance tidak pernah 100. */
export function legacyConfidenceCap(modelUsed: string | undefined, claimed: number): number {
  const bank = lookupLegacyBank(modelUsed);
  if (!bank) return Math.min(claimed, 90);
  return Math.min(claimed, bank.maxConfidence);
}

/** Penanda klaim temporal volatile pada soal. */
export const VOLATILE_TEMPORAL_MARKER =
  /\b(?:saat\s+ini|sekarang|kini|terbaru|terkini|hari\s+ini|tahun\s+ini)\b/i;

/**
 * Klaim temporal dari bank legacy tanpa provenance/expiry tidak sah
 * dijawab lokal. Fact bank bersumber (expectedAnswer) dan kontrak
 * solver target-persis adalah bukti pengganti yang sah.
 */
export function isUnprovenancedTemporalClaim(
  question: string,
  modelUsed: string | undefined,
): boolean {
  if (!VOLATILE_TEMPORAL_MARKER.test(question)) return false;
  const bank = lookupLegacyBank(modelUsed);
  if (!bank) return true;
  if (bank.provenance === "sourced") return false;
  if (bank.provenance === "pattern") return false;
  return !bank.expiresAt;
}
