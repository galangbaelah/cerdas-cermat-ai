import { recordHandledCatch } from "../../shared/catchTelemetry";
/**
 * Instant Client-Side Solver & Normalized Smart Cache (0-2 ms)
 * Location: src/utils/instantClientSolver.ts
 *
 * Strictly used in standard production mode (NEVER in DeepSeek Only live test mode
 * and NEVER for image queries). Delivers sub-5ms answers directly in the browser for:
 * 1. Normalized repeat/rephrased queries from browser cache
 * 2. Deterministic math, physics, unit conversions, logic, and official acronyms via mathSolver.ts
 */

import { QuizMode, QuizResult } from '../types';
import { solveMath, extractMultipleChoice } from './mathSolver';
import {
  tryLoadedKnowledgeBank,
  tryLoadedNegationBank,
  tryLoadedRiddleBank,
  ensureLazyClientBanksLoaded,
  areLazyClientBanksLoaded,
  scheduleIdleClientBanksWarmup,
} from './lazyClientBanks';
export { ensureLazyClientBanksLoaded, areLazyClientBanksLoaded, scheduleIdleClientBanksWarmup };
import { solveBrowserWordMath } from './browserWordMath';
import { solveAdvancedLocalMath } from './advancedLocalMath';
import { solveSmartLocalSolvers } from './smartLocalSolvers';
import { solveEnglishQuiz } from './englishQuickSolver';
import { lookupCustomKnowledge } from './customKnowledgeStore';
import { enforceRequestedTargetUnit, convertUnitValue } from './questionTargetGuard';
import { stripIrrelevantMisconception } from './trapWarningGuard';
import { parseQuestionTarget } from '../../shared/questionTargetParser';
import { evaluateLocalAnswerGate } from '../../shared/questionTargetGate';
import type { SolverContract } from '../../shared/solverContract';
import { isAnswerBackedBySource, UNSOURCED_ANSWER_TTL_MS } from '../../shared/answerEvidence';
import { asksChangingFact } from '../../shared/changingFact';
import {
  lookupFactBank,
  lookupFactBankChainForGate,
  type FactRecord,
} from '../../shared/factBank/factBank';
import {
  inferFactBankCategory,
  findFactChoiceIndexes,
  solveFactBankNegatedMcq,
  verifyFactBankBooleanStatement,
} from '../../shared/factBank/factBankReasoning';

import {
  CLIENT_ENGINE_CACHE_VERSION,
  INSTANT_CACHE_STORAGE_KEY,
  LEGACY_INSTANT_CACHE_STORAGE_KEYS,
  isCurrentInstantCacheEntry,
} from './instantCacheVersion';

const INSTANT_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_INSTANT_CACHE_ENTRIES = 600;

interface CachedEntry {
  answer: string;
  explanation: string;
  category: string;
  detectedType: string;
  confidence: number;
  engine: QuizResult['engine'];
  modelUsed: string;
  timestamp: number;
  engineCacheVersion: string;
  /** Soal seperti yang tampil di layar; bisa berbeda dari teks yang diketik. */
  question: string;
  ttlMs: number;
}

const memoryCache = new Map<string, CachedEntry>();
let cacheHydrated = false;

const TEMPORAL_SENSITIVE_REGEX =
  /\b(sekarang|saat\s+ini|hari\s+ini|terbaru|terkini|tahun\s+ini|kemarin|besok|bulan\s+ini|minggu\s+ini|2025|2026|2027|2028|sedang\s+menjabat|menjabat\s+(?:pada|di|saat)|dilantik|ikn|ibu\s+kota\s+nusantara|ibukota\s+nusantara|live|klasemen|skor|kurs|harga\s+emas|cuaca)\b/i;

// Context-dependent (elliptical follow-up) questions must never be served
// from or written to the question-only instant cache: the same surface text
// ("Berapa ketinggian gunung itu?") refers to a different entity each
// conversation, so a cached answer is another entity's answer (live
// 2026-12-14: Fuji 3776 m served for Kosciuszko follow-up).
const CONTEXT_DEPENDENT_REGEX =
  /\b(?:gunung|puncak|kota|negara|sungai|danau|pulau|planet|bangunan|gedung|jembatan|istana|kerajaan|film|buku|lagu|tempat|wilayah|provinsi|tokoh|presiden|raja|kaisar|benua|samudra|laut|lembah|gurun|hutan|hewan|orang|anak|ayah|ibu|suami|istri|pelatih|kapten)\s+(?:itu|tersebut|tadi)\b|\b(?:dia|ia|beliau|di\s+sana|di\s+situ)\b|\b(?:ketinggiannya|tingginya|panjangnya|luasnya|penduduknya|ibukotanya|ibu\s*kotanya|presidennya|mata\s*uangnya|bahasanya|namanya|letaknya|asalnya)\b|\bketinggian\s+(?:gunung|puncak)\s+(?:itu|tersebut)\b/i;

export function isContextDependentQuestion(question: string): boolean {
  return CONTEXT_DEPENDENT_REGEX.test(question || '');
}

const RIDDLE_OR_TRAP_REGEX =
  /\b(musa|bahtera|menyalip|posisi\s+kedua|28\s+hari|presiden\s+kerajaan|tebak|jebakan|ketik\s+ulang|salin\s+kalimat)\b/i;

export function normalizeInstantCacheKey(question: string, mode: QuizMode): string {
  const normMode = (mode || 'AUTO').toUpperCase().trim();
  const base = (question || '')
    .trim()
    .replace(/\b([a-zA-Z]+)\b/g, (token) => {
      if (/^[IVXLCDM]+$/.test(token)) return token;
      return token.replace(/([a-zA-Z])\1{2,}/g, '$1');
    })
    .toLowerCase()
    .replace(/\s+/g, ' ');

  // Every key carries the engine version so entries written by a previous
  // deployment can never match (see instantCacheVersion.ts).
  const versionPrefix = `ENG:${CLIENT_ENGINE_CACHE_VERSION}:`;

  // Preserve exact key for quoted challenges or multiple-choice option sets
  if (base.includes('"') || base.includes("'") || /(?:^|\s)[a-e][\.\:\)]\s+/i.test(base)) {
    return `${versionPrefix}${normMode}:${base}`;
  }

  const stripped = base
    .replace(
      /^(?:apakah|apa|siapakah|siapa|berapakah|berapa|dimanakah|di\s+manakah|di\s+mana|manakah|tolong\s+jawab|sebutkan)\s+/i,
      ''
    )
    .replace(/\s*(?:adalah|merupakan|itu|ya|dong)\s*\?*$/i, '')
    .replace(/[?!.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return `${versionPrefix}${normMode}:${stripped.length >= 4 ? stripped : base}`;
}

/** Tanpa umur tercatat, anggap jawabannya tidak bersumber. */
function entryTtlMs(entry: unknown): number {
  const ttlMs = (entry as CachedEntry | null)?.ttlMs;
  return typeof ttlMs === 'number' ? Math.min(ttlMs, INSTANT_CACHE_TTL_MS) : UNSOURCED_ANSWER_TTL_MS;
}

function hydrateCacheOnce() {
  if (cacheHydrated) return;
  cacheHydrated = true;
  try {
    // Drop caches written by deployments without engine versioning; they
    // may hold answers the current code would no longer produce.
    for (const legacyKey of LEGACY_INSTANT_CACHE_STORAGE_KEYS) {
      localStorage.removeItem(legacyKey);
    }
    const raw = localStorage.getItem(INSTANT_CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const now = Date.now();
      for (const [k, v] of Object.entries(parsed)) {
        if (isCurrentInstantCacheEntry(v, now, entryTtlMs(v))) {
          memoryCache.set(k, v as CachedEntry);
        }
      }
    }
  } catch (err) { recordHandledCatch("src.utils.instantClientSolver.1", err); }
}

function persistCache() {
  try {
    // Enforce LRU size bound
    while (memoryCache.size > MAX_INSTANT_CACHE_ENTRIES) {
      const oldestKey = memoryCache.keys().next().value;
      if (!oldestKey) break;
      memoryCache.delete(oldestKey);
    }
    const obj: Record<string, CachedEntry> = {};
    for (const [k, v] of memoryCache.entries()) {
      obj[k] = v;
    }
    localStorage.setItem(INSTANT_CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch (err) { recordHandledCatch("src.utils.instantClientSolver.2", err); }
}

export function saveToInstantCache(question: string, mode: QuizMode, result: QuizResult): void {
  if (!question || !result?.answer) return;
  // Fondasi v1.4.36: jangan simpan jawaban belum terverifikasi. Jawaban
  // eksternal wajib confidence >= 90; jawaban lokal wajib lolos gerbang
  // target yang sama dengan jalur tampil.
  const confidence = typeof result.confidence === 'number' ? result.confidence : 0;
  if (result.engine !== 'LOCAL' && confidence < 90) return;
  if ((result as any).verificationStatus === 'VERIFYING') return;
  try {
    const decision = evaluateLocalAnswerGate({
      question,
      target: parseQuestionTarget(question),
      answer: result.answer,
      modelUsed: result.modelUsed,
      cached: result.cached,
    });
    if (!decision.allowed && result.engine === 'LOCAL') return;
  } catch (err) {
    recordHandledCatch("src.utils.instantClientSolver.cacheGate", err);
    return;
  }
  const trimmedAns = result.answer.trim();
  if (!trimmedAns || /^tidak\s+pasti$/i.test(trimmedAns)) return;
  if (TEMPORAL_SENSITIVE_REGEX.test(question) || asksChangingFact(question)) return;
  if (isContextDependentQuestion(question)) return;

  hydrateCacheOnce();
  const key = normalizeInstantCacheKey(question, mode);
  memoryCache.delete(key);
  memoryCache.set(key, {
    answer: trimmedAns,
    explanation: stripIrrelevantMisconception(question, result.explanation || ''),
    category: result.category || 'FAKTUAL',
    detectedType: result.detectedType || result.category || 'FAKTUAL',
    confidence: typeof result.confidence === 'number' ? result.confidence : 95,
    engine: result.engine || 'LOCAL',
    modelUsed: result.modelUsed || 'instant-cache',
    timestamp: Date.now(),
    engineCacheVersion: CLIENT_ENGINE_CACHE_VERSION,
    question: result.question || question,
    ttlMs: isAnswerBackedBySource(result) ? INSTANT_CACHE_TTL_MS : UNSOURCED_ANSWER_TTL_MS,
  });
  persistCache();
}

/** Lupakan satu soal yang ditandai salah, di semua mode; soal lain tidak tersentuh. */
export function forgetInstantAnswer(question: string): number {
  if (!question?.trim()) return 0;
  hydrateCacheOnce();
  const bareKey = (key: string) => key.replace(/^ENG:[^:]*:[^:]*:/, '');
  const reported = bareKey(normalizeInstantCacheKey(question, 'AUTO'));
  let removed = 0;
  for (const [key, entry] of [...memoryCache]) {
    if (bareKey(key) === reported || bareKey(normalizeInstantCacheKey(entry.question, 'AUTO')) === reported) {
      memoryCache.delete(key);
      removed++;
    }
  }
  if (removed > 0) persistCache();
  return removed;
}

export interface InstantSolveHit {
  answer: string;
  explanation: string;
  category: string;
  detectedType: string;
  confidence: number;
  engine: QuizResult['engine'];
  modelUsed: string;
  cached: boolean;
  contract?: SolverContract;
}

/**
 * Attempts to solve a text question instantaneously (0-2 ms) directly in the browser.
 * Returns null if the question should go to the backend cascade (LOCAL -> DEEPSEEK/GROQ/GEMINI).
 */
function tryInstantClientSolveUngated(question: string, mode: QuizMode): InstantSolveHit | null {
  const rawTrimmed = (question || '').trim();
  if (!rawTrimmed) return null;

  const clean = rawTrimmed
    .replace(/^(?:#\s*)?(?:no\.?\s*)?\d{1,3}\s*[\.\)]\s+(?=[a-zA-Z√∛\\(])/i, '')
    .trim();
  if (!clean) return null;

  hydrateCacheOnce();

  // 0. Priority #0: Self-Learning User Corrections (#18) & Personal Kisi-Kisi Bank (#19)
  // Always wins over old cached answers so corrected questions never fail twice!
  const customHit = lookupCustomKnowledge(rawTrimmed) || lookupCustomKnowledge(clean);
  if (customHit && customHit.answer) {
    return {
      answer: customHit.answer,
      explanation: customHit.explanation,
      category: customHit.source === 'correction' ? 'KOREKSI' : 'KISI-KISI',
      detectedType: customHit.source === 'correction' ? 'USER_CORRECTION' : 'PERSONAL_BANK',
      confidence: 100,
      engine: 'LOCAL',
      modelUsed: customHit.source === 'correction' ? 'learned-correction' : 'personal-kisikisi',
      cached: true,
    };
  }

  const isSpecializedAiMode =
    mode === 'TEBAK LIRIK' || mode === 'TEBAK LOGO';

  // Helper to ensure every local answer respects explicitly asked target units (e.g. "berapa hari")
  const finalizeLocalHit = (hit: InstantSolveHit): InstantSolveHit => {
    const guarded = enforceRequestedTargetUnit(hit.answer, clean);
    const explanation = stripIrrelevantMisconception(clean, hit.explanation);
    return {
      ...hit,
      answer: guarded.adjusted ? guarded.answer : hit.answer,
      explanation,
    };
  };

  const isExplicitBooleanQuestion =
    /\b(?:benar|betul)\s+atau\s+salah\b|\bya\s+atau\s+tidak\b|\btrue\s*(?:or|\/)\s*false\b|\b(?:benarkah|betulkah)\b|\bapakah\s+benar\b/i.test(clean);

  // 0a. Structured Sourced FactBank (1,498+ verified facts, 0 ms browser & offline PWA)
  if (!isSpecializedAiMode && !isContextDependentQuestion(clean)) {
    if (isExplicitBooleanQuestion) {
      try {
        const boolHit = verifyFactBankBooleanStatement(clean, (t) => lookupFactBank(t));
        if (boolHit) {
          return {
            answer: boolHit.answer,
            explanation: boolHit.explanation,
            category: boolHit.category,
            detectedType: boolHit.detectedType,
            confidence: 100,
            engine: 'LOCAL',
            modelUsed: 'local-fact-bank-engine',
            cached: false,
            contract: boolHit.contract,
          };
        }
      } catch (err) { recordHandledCatch("src.utils.instantClientSolver.bool", err); }
    } else {
      try {
        const target = parseQuestionTarget(clean);
        const fact: FactRecord | null = lookupFactBank(target);
        if (fact) {
          const factCategory = inferFactBankCategory(fact);
          const factExplanation = `Fakta terstruktur ${fact.entityName} (${fact.relation}), terverifikasi ${fact.verifiedAt}.`;
          const { options } = extractMultipleChoice(clean);
          const optionEntries = Object.entries(options);
          if (optionEntries.length >= 2) {
            const exactIndexes = findFactChoiceIndexes(optionEntries.map(([, val]) => val), fact);
            if (exactIndexes.length > 1) return null;
            const candidates = fact.answer
              .toLowerCase()
              .split(/\s*\/\s*|\s+atau\s+/i)
              .map((part) => part.replace(/\([^)]*\)/g, '').trim())
              .filter(Boolean);
            const matchedOption = exactIndexes.length === 1
              ? optionEntries[exactIndexes[0]]
              : optionEntries.find(([, val]) => {
                  const vLower = val.toLowerCase().trim();
                  return candidates.some(
                    (cand) => vLower === cand || vLower.includes(cand) || cand.includes(vLower)
                  );
                });
            if (matchedOption) {
              return {
                answer: `${matchedOption[0]}. ${matchedOption[1]}`,
                explanation: factExplanation,
                category: factCategory,
                detectedType: 'PILIHAN GANDA',
                confidence: 100,
                engine: 'LOCAL',
                modelUsed: 'local-fact-bank-engine',
                cached: false,
              };
            }
            // When MCQ options exist and none match the verified fact, abstain to backend
            return null;
          }
          return finalizeLocalHit({
            answer: fact.answer,
            explanation: factExplanation,
            category: factCategory,
            detectedType: 'FACT_BANK',
            confidence: 100,
            engine: 'LOCAL',
            modelUsed: 'local-fact-bank-engine',
            cached: false,
          });
        }

        // General negated MCQ elimination against sourced FactBank (#39)
        const { options } = extractMultipleChoice(clean);
        if (target.negated && Object.keys(options).length >= 2) {
          const negHit = solveFactBankNegatedMcq(clean, (t) => lookupFactBank(t), options);
          if (negHit) {
            return {
              answer: negHit.answer,
              explanation: negHit.explanation,
              category: negHit.category,
              detectedType: negHit.detectedType,
              confidence: 100,
              engine: 'LOCAL',
              modelUsed: 'local-fact-bank-engine',
              cached: false,
              contract: negHit.contract,
            };
          }
        }
      } catch (err) { recordHandledCatch("src.utils.instantClientSolver.3", err); }
    }
  }

  // 0b. Large Local Indonesian Riddle, Plesetan & Logic-Trick Bank (0 ms)
  if (
    !isSpecializedAiMode &&
    !/\b(kecuali|tidak\s+termasuk|pilih\s+tepat|sebutkan\s+semua)\b/i.test(clean)
  ) {
    const riddleHit = tryLoadedRiddleBank(clean);
    if (riddleHit && riddleHit.answer) {
      const { options } = extractMultipleChoice(clean);
      const optionEntries = Object.entries(options);
      if (optionEntries.length >= 2) {
        const candidates = riddleHit.answer
          .toLowerCase()
          .split(/\s*\/\s*|\s+atau\s+/i)
          .flatMap((part) => {
            const cleaned = part.replace(/\([^)]*\)/g, '').trim();
            const parenMatch = part.match(/\(([^)]+)\)/);
            return [part.trim(), cleaned, parenMatch ? parenMatch[1].trim() : ''];
          })
          .filter((c) => c.length >= 2);

        for (const [k, v] of optionEntries) {
          const vLower = v.toLowerCase().trim();
          const matched = candidates.some(
            (cand) => vLower === cand || vLower.includes(cand) || cand.includes(vLower)
          );
          if (matched) {
            return {
              answer: `${k}. ${v}`,
              explanation: riddleHit.explanation,
              category: 'TEBAK-TEBAKAN',
              detectedType: 'PILIHAN GANDA',
              confidence: 99,
              engine: 'LOCAL',
              modelUsed: 'instant-riddle-bank',
              cached: false,
            };
          }
        }
      } else {
        return finalizeLocalHit({
          answer: riddleHit.answer,
          explanation: riddleHit.explanation,
          category: 'TEBAK-TEBAKAN',
          detectedType: 'TEBAK-TEBAKAN',
          confidence: 99,
          engine: 'LOCAL',
          modelUsed: 'instant-riddle-bank',
          cached: false,
        });
      }
    }
  }

  // 0c. Eliminasi negasi kategori pada pilihan ganda berhuruf ("Manakah yang bukan planet? A. ...")
  if (!isSpecializedAiMode && mode !== 'TEBAK-TEBAKAN') {
    const { cleanQuestion: stem, options } = extractMultipleChoice(clean);
    const negationHit = tryLoadedNegationBank(stem, options);
    if (negationHit) {
      return {
        answer: negationHit.answer,
        explanation: negationHit.explanation,
        category: negationHit.category,
        detectedType: 'PILIHAN GANDA',
        confidence: 100,
        engine: 'LOCAL',
        modelUsed: 'local-option-engine',
        cached: false,
      };
    }
  }

  // 1. Curated Offline Indonesian Cerdas Cermat Knowledge Bank (0-1 ms)
  if (
    !isSpecializedAiMode &&
    mode !== 'TEBAK-TEBAKAN' &&
    !RIDDLE_OR_TRAP_REGEX.test(clean) &&
    !/\b(bukan|kecuali|tidak\s+termasuk|pilih\s+tepat|sebutkan\s+semua)\b/i.test(clean)
  ) {
    const bankHit = tryLoadedKnowledgeBank(clean);
    if (bankHit && bankHit.answer) {
      return {
        answer: bankHit.answer,
        explanation: bankHit.explanation,
        category: bankHit.category,
        detectedType: bankHit.category,
        confidence: 99,
        engine: 'LOCAL',
        modelUsed: 'instant-knowledge-bank',
        cached: false,
      };
    }
  }

const MULTI_OR_NEGATION_MCQ_RE =
  /\b(bukan|kecuali|selain|tidak\s+termasuk|tidak\s+benar|yang\s+salah|pilih\s+semua|semua\s+yang\s+(?:benar|tepat)|lebih\s+dari\s+satu|pilih\s+(?:tepat\s+)?(?:2|dua|3|tiga|4|empat)|tepat\s+(?:2|dua|3|tiga|4|empat)|sebutkan\s+semua)\b/i;

function normalizeMatchUnit(u: string): string {
  const s = (u || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!s) return '';
  if (s === 'cm2' || s === 'cm persegi' || s === 'sentimeter persegi') return 'cm²';
  if (s === 'm2' || s === 'm persegi' || s === 'meter persegi') return 'm²';
  if (s === 'dm2' || s === 'dm persegi') return 'dm²';
  if (s === 'mm2' || s === 'mm persegi') return 'mm²';
  if (s === 'km2' || s === 'km persegi') return 'km²';
  if (s === 'cm3' || s === 'cm kubik' || s === 'cc') return 'cm³';
  if (s === 'dm3' || s === 'dm kubik' || s === 'l' || s === 'liter') return 'liter';
  if (s === 'm3' || s === 'm kubik' || s === 'meter kubik') return 'm³';
  if (s === 'meter') return 'm';
  if (s === 'kilometer') return 'km';
  if (s === 'sentimeter' || s === 'centimeter') return 'cm';
  if (s === 'kilogram') return 'kg';
  if (s === 'gr' || s === 'g') return 'gram';
  if (s === 'persen') return '%';
  if (s === 'rp' || s === 'rupiah') return 'rp';
  if (s === 'celcius' || s === 'celsius' || s === 'derajat celcius' || s === 'derajat celsius') return '°c';
  if (s === 'fahrenheit' || s === 'derajat fahrenheit') return '°f';
  if (s === 'reamur' || s === 'derajat reamur') return '°r';
  if (s === 'kelvin') return 'k';
  if (s === 'derajat' || s === '°') return '°';
  return s;
}

function parseScalarWithUnit(raw: string): {
  value: number;
  unit: string;
  isPercent: boolean;
  isCurrency: boolean;
} | null {
  const clean = (raw || '').trim().replace(/[.;,\s]+$/g, '');
  if (!clean || clean.length > 48) return null;

  // Currency: "Rp 80.000", "Rp80000"
  const rpMatch = clean.match(/^rp\.?\s*(-?\d{1,3}(?:\.\d{3})+|-?\d+(?:[.,]\d+)?)$/i);
  if (rpMatch) {
    const rawNum = rpMatch[1];
    const num = /^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(rawNum)
      ? parseFloat(rawNum.replace(/\./g, '').replace(',', '.'))
      : parseFloat(rawNum.replace(',', '.'));
    if (!Number.isFinite(num)) return null;
    return { value: num, unit: 'rp', isPercent: false, isCurrency: true };
  }

  // Pure fraction: "3/4"
  const fracMatch = clean.match(/^(-?\d+)\s*\/\s*(\d+)(?:\s*([a-zA-Z°%²³]+))?$/);
  if (fracMatch) {
    const num = parseInt(fracMatch[1], 10);
    const den = parseInt(fracMatch[2], 10);
    if (den === 0) return null;
    const unit = normalizeMatchUnit(fracMatch[3] || '');
    return { value: num / den, unit, isPercent: unit === '%', isCurrency: false };
  }

  // Number + optional unit: "40 cm", "2,5 m²", "25%", "36 km/jam", "100.000"
  const m = clean.match(
    /^(-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:[.,]\d+)?)\s*([a-zA-Z°%²³][a-zA-Z0-9°/%²³\s]{0,18})?$/
  );
  if (!m) return null;
  const rawNum = m[1];
  const val = /^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(rawNum)
    ? parseFloat(rawNum.replace(/\./g, '').replace(',', '.'))
    : parseFloat(rawNum.replace(',', '.'));
  if (!Number.isFinite(val)) return null;

  const unit = normalizeMatchUnit(m[2] || '');
  return {
    value: val,
    unit,
    isPercent: unit === '%',
    isCurrency: unit === 'rp',
  };
}

function matchMathAnswerToOptions(
  rawAnswer: string,
  options: Record<string, string>,
  questionWithoutOptions: string
): { optionKey: string; optionVal: string; answer: string } | null {
  const entries = Object.entries(options);
  if (entries.length < 2) return null;

  const targetAnswer = enforceRequestedTargetUnit(rawAnswer, questionWithoutOptions).answer;
  const ansNormStr = targetAnswer.trim().toLowerCase().replace(/\s+/g, ' ');
  const ansParsed = parseScalarWithUnit(targetAnswer);

  const matches: Array<[string, string]> = [];
  for (const [k, v] of entries) {
    const optClean = v.trim();
    const optNormStr = optClean.toLowerCase().replace(/\s+/g, ' ');
    if (optNormStr === ansNormStr) {
      matches.push([k, optClean]);
      continue;
    }

    if (!ansParsed) continue;
    const optParsed = parseScalarWithUnit(optClean);
    if (!optParsed) continue;

    if (ansParsed.isPercent !== optParsed.isPercent) continue;

    if (ansParsed.unit && optParsed.unit) {
      if (ansParsed.unit === optParsed.unit) {
        if (Math.abs(ansParsed.value - optParsed.value) <= 1e-6) {
          matches.push([k, optClean]);
        }
      } else {
        const conv = convertUnitValue(ansParsed.value, ansParsed.unit, optParsed.unit);
        if (conv && Math.abs(conv.value - optParsed.value) <= 1e-4) {
          matches.push([k, optClean]);
        }
      }
    } else if (ansParsed.isCurrency && !optParsed.unit) {
      if (Math.abs(ansParsed.value - optParsed.value) <= 1e-6) {
        matches.push([k, optClean]);
      }
    } else if (ansParsed.unit && !optParsed.unit && !ansParsed.isPercent) {
      if (Math.abs(ansParsed.value - optParsed.value) <= 1e-6) {
        matches.push([k, optClean]);
      }
    } else if (!ansParsed.unit && !optParsed.unit) {
      if (Math.abs(ansParsed.value - optParsed.value) <= 1e-6) {
        matches.push([k, optClean]);
      }
    }
  }

  // Strict unambiguous gate: only accept if EXACTLY ONE option matches
  if (matches.length !== 1) return null;
  const [matchedKey, matchedVal] = matches[0];
  return {
    optionKey: matchedKey,
    optionVal: matchedVal,
    answer: `${matchedKey}. ${matchedVal}`,
  };
}

  const hasDisqualifyingKeyword =
    RIDDLE_OR_TRAP_REGEX.test(clean) ||
    MULTI_OR_NEGATION_MCQ_RE.test(clean);

  const { cleanQuestion: mcStrippedQuestion, options: mcOptions } = extractMultipleChoice(clean);
  const hasMcOptions = Object.keys(mcOptions).length >= 2;
  const mathTarget = hasMcOptions ? mcStrippedQuestion || clean : clean;

  const resolveHitWithOptionalMcq = (
    rawHit: { answer: string; explanation: string; category?: string },
    modelUsed: string
  ): InstantSolveHit | null => {
    if (!rawHit?.answer) return null;
    if (hasMcOptions) {
      const matched = matchMathAnswerToOptions(rawHit.answer, mcOptions, mathTarget);
      if (!matched) return null;
      return {
        answer: matched.answer,
        explanation: `${rawHit.explanation} (Opsi ${matched.optionKey})`,
        category: rawHit.category || 'MATEMATIKA',
        detectedType: 'PILIHAN GANDA',
        confidence: 100,
        engine: 'LOCAL',
        modelUsed,
        cached: false,
      };
    }
    return finalizeLocalHit({
      answer: rawHit.answer,
      explanation: rawHit.explanation,
      category: rawHit.category || 'MATEMATIKA',
      detectedType: rawHit.category || 'MATEMATIKA',
      confidence: 100,
      engine: 'LOCAL',
      modelUsed,
      cached: false,
    });
  };

  // Even in TEBAK-TEBAKAN, solve pure deterministic math formulas (e.g. "25% dari 800 adalah?") in 0ms
  if (!isSpecializedAiMode && !hasDisqualifyingKeyword) {
    const advMathHit = solveAdvancedLocalMath(mathTarget);
    if (advMathHit && advMathHit.answer) {
      const resolved = resolveHitWithOptionalMcq(advMathHit, 'instant-advanced-math');
      if (resolved) return resolved;
    }
  }

  const skipDeterministicMath =
    isSpecializedAiMode ||
    mode === 'TEBAK-TEBAKAN' ||
    hasDisqualifyingKeyword;

  if (!skipDeterministicMath) {
    // 1b. Instant Browser English Quiz Solver (V1/V2/V3, plurals, comparatives/superlatives, core antonyms/synonyms)
    const englishHit = solveEnglishQuiz(mathTarget, mcOptions);
    if (englishHit) {
      return finalizeLocalHit({
        ...englishHit,
        engine: 'LOCAL',
        modelUsed: 'instant-english-solver',
        cached: false,
      });
    }

    // 2. Deterministic Anti-Fail Solvers (#13-#17: Units/Roman, Calendar, Number Sequences, Ciphers/Radix, Anagrams)
    const smartHit = solveSmartLocalSolvers(mathTarget);
    if (smartHit && smartHit.answer) {
      const resolved = resolveHitWithOptionalMcq(smartHit, 'instant-smart-solver');
      if (resolved) return resolved;
    }

    // 3. Zero-roundtrip Browser Word-Problem Math Solver
    const wordMathHit = solveBrowserWordMath(mathTarget);
    if (wordMathHit && wordMathHit.answer) {
      const resolved = resolveHitWithOptionalMcq(wordMathHit, 'instant-browser-word-math');
      if (resolved) return resolved;
    }

    // 4. Deterministic Browser Math / Physics / Logic / Acronym Solver
    const mathHit = solveMath(clean);
    if (mathHit && mathHit.answer) {
      if (hasMcOptions) {
        if (mathHit.selectedOption) {
          return {
            answer: mathHit.answer,
            explanation: mathHit.explanation,
            category: mathHit.category || 'MATEMATIKA',
            detectedType: 'PILIHAN GANDA',
            confidence: 100,
            engine: 'LOCAL',
            modelUsed: 'instant-browser-local',
            cached: false,
          };
        }
        const matched = matchMathAnswerToOptions(mathHit.answer, mcOptions, mathTarget);
        if (matched) {
          return {
            answer: matched.answer,
            explanation: `${mathHit.explanation} (Opsi ${matched.optionKey})`,
            category: mathHit.category || 'MATEMATIKA',
            detectedType: 'PILIHAN GANDA',
            confidence: 100,
            engine: 'LOCAL',
            modelUsed: 'instant-browser-local',
            cached: false,
          };
        }
      } else {
        return finalizeLocalHit({
          answer: mathHit.answer,
          explanation: mathHit.explanation,
          category: mathHit.category || 'MATEMATIKA',
          detectedType: mathHit.category || 'MATEMATIKA',
          confidence: 100,
          engine: 'LOCAL',
          modelUsed: 'instant-browser-local',
          cached: false,
        });
      }
    }
  }

  // 5. Normalized Browser Cache (after deterministic solvers so updates override stale AI answers)
  if (!TEMPORAL_SENSITIVE_REGEX.test(clean) && !asksChangingFact(clean)) {
    const key = normalizeInstantCacheKey(clean, mode);
    const cached = isContextDependentQuestion(clean) ? undefined : memoryCache.get(key);
    if (cached) {
      if (isCurrentInstantCacheEntry(cached, Date.now(), entryTtlMs(cached))) {
        return finalizeLocalHit({
          answer: cached.answer,
          explanation: cached.explanation,
          category: cached.category,
          detectedType: cached.detectedType,
          confidence: cached.confidence,
          engine: cached.engine,
          modelUsed: cached.modelUsed,
          cached: true,
        });
      }
      memoryCache.delete(key);
    }
  }

  return null;
}

/**
 * Tahap 3: semua hit instant client wajib lolos gerbang parser target bersama.
 * Kelas berisiko yang tidak bisa diverifikasi di client (tanpa fact bank)
 * diabstain ke server, bukan dijawab dari bank/cache client.
 */
export function tryInstantClientSolve(question: string, mode: QuizMode): InstantSolveHit | null {
  const hit = tryInstantClientSolveUngated(question, mode);
  if (!hit) return null;
  try {
    const target = parseQuestionTarget(question);
    const expectedAnswer = lookupFactBankChainForGate(question, target);
    const decision = evaluateLocalAnswerGate({
      question,
      target,
      answer: hit.answer,
      modelUsed: hit.modelUsed,
      cached: hit.cached,
      expectedAnswer,
      contract: hit.contract,
    });
    if (!decision.allowed) return null;
    const riskyRelation = target.relation !== null && [
      'CAPITAL', 'CURRENCY', 'OFFICIAL_LANGUAGE', 'GIFTED_BY', 'GIFT_RECIPIENT',
      'DYNASTY', 'PERFORMED_BY_ORGANELLE', 'PERFORMED_BY_ORGAN',
      'CURRENT_OFFICE_HOLDER', 'PRICE', 'LATEST_WINNER',
    ].includes(target.relation);
    const unverifiedModel = /instant-knowledge-bank|instant-riddle-bank/.test(hit.modelUsed) || hit.cached;
    const userOwned = /learned-correction|personal-kisikisi/.test(hit.modelUsed);
    if (riskyRelation && unverifiedModel && !userOwned && !expectedAnswer) return null;
  } catch (err) {
    recordHandledCatch("src.utils.instantClientSolver.gate", err);
    return null;
  }
  return hit;
}
