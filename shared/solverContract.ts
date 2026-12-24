/**
 * Fondasi v1.4.36 — kontrak solver + registry engine.
 *
 * Akar kesalahan serupa (bedah sistemik 2026-12-25): engine substring
 * menjawab confidence 100 tanpa membuktikan target/predikat/polaritas/
 * kuantor terbaca, guard per insiden dilewati engine lain, dan test
 * fungsi terisolasi hijau padahal jalur penuh salah.
 *
 * Kontrak: jawaban lokal hanya sah bila solver menyatakan target yang
 * dilayani, polaritas dan kuantor soal terbaca, dan evidence frasa yang
 * cocok. Confidence 100 hanya bila target terbaca persis; selain itu
 * maks 90 dan wajib eskalasi/verifikasi (gerbang menolaknya sebagai
 * jawaban lokal final untuk kelas berisiko).
 */

export type SolverRiskClass = "deterministic" | "fact_bank" | "guard" | "substring_bank" | "graph" | "temporal" | "cache" | "user_owned";

export interface SolverContract {
  /** Relasi/target yang dilayani solver, mis. CAPITAL, PH, BOOLEAN. */
  target: string;
  answerType?: string;
  /** Polaritas predikat soal sudah dibaca (tidak/bukan pada predikat). */
  polarityRead: boolean;
  /** Kuantor soal sudah dibaca (semua/tidak semua/sebagian/tepat N). */
  quantifierRead: boolean;
  /** Target terbaca persis dari soal, bukan tebakan substring. */
  targetExact: boolean;
  /** Frasa soal yang menjadi bukti kecocokan. */
  evidence: string;
  abstainReason?: string;
}

export interface EngineRegistryEntry {
  /** Pola modelUsed yang cocok dengan entri ini. */
  pattern: RegExp;
  id: string;
  risk: SolverRiskClass;
  /** Urutan prioritas semantik eksplisit (kecil = dinilai lebih dulu). */
  order: number;
  /** Pemilik test jalur penuh untuk engine ini. */
  testOwner: string;
}

/**
 * Registry engine: satu daftar urutan + kelas risiko + pemilik test,
 * menggantikan kepercayaan berdasarkan nama model di gerbang.
 * Engine baru tanpa entri registry tidak boleh return lokal untuk
 * kelas berisiko (gerbang fail-closed).
 */
export const ENGINE_REGISTRY: EngineRegistryEntry[] = [
  { pattern: /learned-correction|personal-kisikisi|user-correction/, id: "user-owned", risk: "user_owned", order: 0, testOwner: "testAutoFullPathV1437" },
  { pattern: /fact-bank/, id: "local-fact-bank-engine", risk: "fact_bank", order: 10, testOwner: "testAutoFullPathV1437" },
  { pattern: /deterministic|advanced-math|word-math|browser-local|smart-solver|derivative|turunan|timezone|calendar|roman|cipher|anagram|english|fast-typing|gibberish|math/, id: "deterministic-solvers", risk: "deterministic", order: 20, testOwner: "testAutoFullPathV1437" },
  { pattern: /reasoning/, id: "local-reasoning-engine", risk: "substring_bank", order: 30, testOwner: "testAutoFullPathV1437" },
  { pattern: /trap/, id: "local-trap-engine", risk: "substring_bank", order: 40, testOwner: "testAutoFullPathV1437" },
  { pattern: /temporal/, id: "local-temporal-engine", risk: "temporal", order: 50, testOwner: "testAutoFullPathV1437" },
  { pattern: /ambiguity|answerability|context|negation|membership|guard|uncertainty|follow-?up/, id: "guard-engines", risk: "guard", order: 60, testOwner: "testAutoFullPathV1437" },
  { pattern: /deep-reasoning|knowledge-graph|graph/, id: "local-deep-reasoning-engine", risk: "graph", order: 70, testOwner: "testAutoFullPathV1437" },
  { pattern: /general-knowledge|unified-knowledge|knowledge/, id: "local-general-knowledge", risk: "substring_bank", order: 80, testOwner: "testAutoFullPathV1437" },
  { pattern: /instant-knowledge-bank|instant-riddle-bank|riddle/, id: "instant-banks", risk: "substring_bank", order: 90, testOwner: "testAutoFullPathV1437" },
  { pattern: /boolean-literal/, id: "local-boolean-literal-engine", risk: "guard", order: 65, testOwner: "testAutoFullPathV1437" },
  { pattern: /option/, id: "local-option-engine", risk: "deterministic", order: 25, testOwner: "testAutoFullPathV1437" },
  { pattern: /relational/, id: "local-relational-engine", risk: "graph", order: 75, testOwner: "testAutoFullPathV1437" },
  { pattern: /semantic-translation|translation/, id: "local-semantic-translation", risk: "substring_bank", order: 85, testOwner: "testAutoFullPathV1437" },
  { pattern: /only-gate|strict-gate/, id: "escalation-gates", risk: "guard", order: 110, testOwner: "testAutoFullPathV1437" },
  { pattern: /cache|learned|instant-cache/, id: "cache", risk: "cache", order: 100, testOwner: "testAutoFullPathV1437" },
];

export function lookupEngine(modelUsed: string | undefined): EngineRegistryEntry | undefined {
  const model = (modelUsed || "").toLowerCase();
  if (!model) return undefined;
  return ENGINE_REGISTRY.find((entry) => entry.pattern.test(model));
}

export function isRegisteredEngine(modelUsed: string | undefined): boolean {
  return lookupEngine(modelUsed) !== undefined;
}

/** Confidence sah menurut kontrak: 100 hanya bila target terbaca persis. */
export function contractConfidence(contract: SolverContract | undefined, claimed: number): number {
  if (!contract) return Math.min(claimed, 90);
  if (!contract.targetExact || !contract.polarityRead || !contract.quantifierRead) {
    return Math.min(claimed, 90);
  }
  return claimed;
}
