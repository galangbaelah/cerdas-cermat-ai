/**
 * CERDAS CERMAT AI — TEMPORAL & FRESHNESS ENGINE v2
 * Location: /server/temporalEngine.ts
 *
 * Authoritative runtime date anchor, simulated-date testing mechanism,
 * dynamic event lifecycle rolling (UPCOMING -> ONGOING -> COMPLETED),
 * and zero false certainty temporal classification.
 */

import { parseOptionsFromQuestion } from "./quizUtils";
import { AsyncLocalStorage } from "node:async_hooks";

export type TemporalCategory =
  | "TEMPORAL_STATIC"
  | "TEMPORAL_HISTORICAL"
  | "TEMPORAL_CURRENT"
  | "TEMPORAL_LATEST"
  | "TEMPORAL_FUTURE_ESTABLISHED"
  | "TEMPORAL_FUTURE_UNRESOLVED"
  | "TEMPORAL_UNKNOWN";

export type FreshnessRequirement =
  | "FRESHNESS_REQUIRED"
  | "FRESHNESS_NOT_REQUIRED"
  | "FRESHNESS_AMBIGUOUS";

export interface TemporalScope {
  domain: "SPORTS" | "TECHNOLOGY" | "FINANCE" | "POLITICS" | "AWARDS" | "GENERAL";
  series?: string; // e.g. "fifa-world-cup", "fifa-womens-world-cup", "uefa-champions-league"
  gender?: "men" | "women" | "mixed";
  entity?: string; // e.g. "bitcoin", "windows", "openai", "indonesia_president"
  metric?: "champion" | "host" | "schedule" | "winner" | "version" | "price" | "rank" | "holder";
  targetYear?: number;
  isFuture?: boolean;
}

export interface TemporalAnalysis {
  category: TemporalCategory;
  freshness: FreshnessRequirement;
  isTimeSensitive: boolean;
  isFutureUnresolved: boolean;
  isFutureEstablished: boolean;
  targetYear?: number;
  reason: string;
  scope?: TemporalScope;
}

export type EventState = "UPCOMING" | "ONGOING" | "COMPLETED";

export interface KnownEventRecord {
  id: string;
  name: string;
  series: string; // e.g. "fifa-world-cup", "fifa-womens-world-cup", "uefa-champions-league", "olimpiade", "pemilu-ri"
  gender?: "men" | "women" | "mixed";
  patterns: RegExp[];
  startDate: string; // ISO format e.g. "2026-06-11T00:00:00Z"
  endDate: string;   // ISO format e.g. "2026-07-19T23:59:59Z"
  finalConclusionTime?: string; // Exact final match conclusion time
  host?: string;
  schedule?: string;
  winner?: string;
  winnerAliases?: string[];
  explanationWinner?: string;
  explanationHost?: string;
  explanationSchedule?: string;
  category: string;
  /** Provenance wajib (v1.4.38): event tanpa source tidak boleh dijawab lokal. */
  source: string;
  /**
   * Batas "juara terbaru" sah: sesudah tanggal ini edisi berikutnya sudah
   * selesai/dianggap lewat, registry tidak lagi lengkap -> abstain.
   * Event bertahun eksplisit tetap historis dan tidak kena batas ini.
   */
  latestValidUntil?: string;
}

export interface TemporalFactualResult {
  answer: string;
  explanation: string;
  category: string;
  confidence: number;
}

// ----------------------------------------------------------------------------
// 1. DATE ANCHOR & SIMULATION SUBSYSTEM (ISOLATED RUNTIME CONTEXT)
// ----------------------------------------------------------------------------

export interface TemporalContextOptions {
  runtimeDate?: Date | string;
  simulatedDate?: Date | string | null;
  mode?: "production" | "simulation";
}

export interface TemporalContext {
  effectiveDate: Date;
  isSimulation: boolean;
  runtimeDate: Date;
}

const temporalContextStorage = new AsyncLocalStorage<{
  simulatedDate: Date | null;
  isSimulation: boolean;
}>();

// Legacy fallback state for non-scoped legacy tests (auto-cleared on reset)
let legacySimulatedDate: Date | null = null;

/**
 * Baseline production runtime date.
 * Uses the live server clock by default; override via PRODUCTION_RUNTIME_DATE
 * when deterministic temporal pinning is required (e.g. regression tests).
 */
export function getProductionRuntimeDate(): Date {
  if (process.env.PRODUCTION_RUNTIME_DATE) {
    const parsed = new Date(process.env.PRODUCTION_RUNTIME_DATE);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date();
}

/**
 * Resolves the active temporal context with strict thread-safe isolation.
 * Request-scoped simulation always takes precedence over production date
 * and never pollutes global or subsequent requests.
 */
export function resolveTemporalContext(options?: TemporalContextOptions): TemporalContext {
  const store = temporalContextStorage.getStore();
  const runtimeDate = options?.runtimeDate ? new Date(options.runtimeDate) : getProductionRuntimeDate();

  // 1. Explicit argument in current invocation
  if (options?.simulatedDate) {
    return {
      effectiveDate: new Date(options.simulatedDate),
      isSimulation: true,
      runtimeDate,
    };
  }

  // 2. Request-scoped AsyncLocalStorage context
  if (store?.simulatedDate) {
    return {
      effectiveDate: new Date(store.simulatedDate),
      isSimulation: true,
      runtimeDate,
    };
  }

  // 3. Legacy simulation fallback
  if (legacySimulatedDate) {
    return {
      effectiveDate: new Date(legacySimulatedDate),
      isSimulation: true,
      runtimeDate,
    };
  }

  // 4. Default Production Runtime
  return {
    effectiveDate: runtimeDate,
    isSimulation: false,
    runtimeDate,
  };
}

/**
 * Runs a function or async operation within an isolated simulated date context.
 * After execution, the simulation context disappears automatically.
 */
export function runWithTemporalContext<T>(
  simulatedDate: Date | string | null,
  fn: () => T
): T {
  const dateObj = simulatedDate ? new Date(simulatedDate) : null;
  return temporalContextStorage.run(
    { simulatedDate: dateObj, isSimulation: !!dateObj },
    fn
  );
}

/**
 * Checks if the current context is in simulation mode.
 * Useful for disabling persistent production caching for simulated queries.
 */
export function isSimulationActive(): boolean {
  return resolveTemporalContext().isSimulation;
}

/**
 * Simulates a specific current date for backward-compatibility.
 * Note: Use runWithTemporalContext() for strict request isolation.
 */
export function simulateDate(dateOrString: Date | string | null): void {
  if (!dateOrString) {
    legacySimulatedDate = null;
  } else {
    legacySimulatedDate = new Date(dateOrString);
  }
}

/**
 * Resets any legacy simulated date back to the system's actual production date.
 */
export function resetSimulatedDate(): void {
  legacySimulatedDate = null;
}

/**
 * Authoritative runtime reference date for all temporal computations.
 * If overrideDate is passed, it is used directly.
 */
export function getReferenceDate(overrideDate?: Date | string | null): Date {
  if (overrideDate) {
    return new Date(overrideDate);
  }
  return resolveTemporalContext().effectiveDate;
}

/**
 * Returns the 4-digit year of the current reference date.
 */
export function getCurrentYear(overrideDate?: Date | string | null): number {
  return getReferenceDate(overrideDate).getFullYear();
}

// ----------------------------------------------------------------------------
// 2. KNOWN EVENT REGISTRY (Lifecycles & Factual Data)
// ----------------------------------------------------------------------------

export const KNOWN_EVENTS: KnownEventRecord[] = [
  {
    id: "piala-dunia-2026",
    name: "Piala Dunia FIFA 2026",
    series: "fifa-world-cup",
    gender: "men",
    patterns: [
      /\b(piala dunia|world cup)\s*(?:fifa\s*)?2026\b/i,
      /\b(piala dunia|world cup)\s*(?:fifa\s*)?(?:di\s+)?(amerika serikat|kanada|meksiko|usa|mexico|canada)\b/i,
    ],
    startDate: "2026-06-11T00:00:00Z",
    endDate: "2026-07-19T23:59:59Z",
    finalConclusionTime: "2026-07-19T22:00:00Z",
    host: "Amerika Serikat, Kanada, dan Meksiko",
    schedule: "11 Juni – 19 Juli 2026",
    winner: "Spain",
    winnerAliases: ["Spain", "Spanyol", "Timnas Spanyol"],
    explanationWinner: "Juara Piala Dunia FIFA 2026 adalah Spanyol.",
    explanationHost: "Piala Dunia FIFA 2026 diselenggarakan bersama oleh tiga negara: Amerika Serikat, Kanada, dan Meksiko.",
    explanationSchedule: "Piala Dunia FIFA 2026 dijadwalkan berlangsung dari 11 Juni hingga 19 Juli 2026.",
    category: "OLAHRAGA & EVENT DUNIA",
    source: "Final Piala Dunia FIFA 2026 (19 Juli 2026)",
    latestValidUntil: "2030-07-18",
  },
  {
    id: "piala-dunia-2022",
    name: "Piala Dunia FIFA 2022",
    series: "fifa-world-cup",
    gender: "men",
    patterns: [
      /\b(piala dunia|world cup)\s*(?:fifa\s*)?2022\b/i,
      /\b(piala dunia|world cup)\s*(?:fifa\s*)?(?:di\s+)?qatar\b/i,
    ],
    startDate: "2022-11-20T00:00:00Z",
    endDate: "2022-12-18T23:59:59Z",
    finalConclusionTime: "2022-12-18T20:00:00Z",
    host: "Qatar",
    schedule: "20 November – 18 Desember 2022",
    winner: "Argentina",
    winnerAliases: ["Argentina", "Timnas Argentina"],
    explanationWinner: "Juara Piala Dunia FIFA 2022 di Qatar adalah Argentina setelah mengalahkan Prancis di babak final.",
    explanationHost: "Piala Dunia FIFA 2022 diselenggarakan di Qatar.",
    explanationSchedule: "Piala Dunia FIFA 2022 berlangsung dari 20 November sampai 18 Desember 2022.",
    category: "OLAHRAGA & SEJARAH",
    source: "Final Piala Dunia FIFA 2022 Qatar (18 Desember 2022)",
    latestValidUntil: "2026-07-18",
  },
  {
    id: "piala-dunia-wanita-2023",
    name: "Piala Dunia Wanita FIFA 2023",
    series: "fifa-womens-world-cup",
    gender: "women",
    patterns: [
      /\b(piala dunia wanita|piala dunia perempuan|fifa women'?s world cup|women'?s world cup)\s*(?:fifa\s*)?2023\b/i,
      /\b(piala dunia wanita|piala dunia perempuan|fifa women'?s world cup|women'?s world cup)\b/i,
    ],
    startDate: "2023-07-20T00:00:00Z",
    endDate: "2023-08-20T23:59:59Z",
    finalConclusionTime: "2023-08-20T14:00:00Z",
    host: "Australia dan Selandia Baru",
    schedule: "20 Juli – 20 Agustus 2023",
    winner: "Spanyol",
    winnerAliases: ["Spanyol", "Spain"],
    explanationWinner: "Juara Piala Dunia Wanita FIFA 2023 adalah Spanyol (Spain) setelah mengalahkan Inggris 1-0 di babak final.",
    explanationHost: "Piala Dunia Wanita FIFA 2023 diselenggarakan di Australia dan Selandia Baru.",
    explanationSchedule: "Piala Dunia Wanita FIFA 2023 berlangsung dari 20 Juli sampai 20 Agustus 2023.",
    category: "OLAHRAGA & SEJARAH",
    source: "Final Piala Dunia Wanita FIFA 2023 (20 Agustus 2023)",
    latestValidUntil: "2027-06-30",
  },
  {
    id: "liga-champions-2024",
    name: "Liga Champions UEFA 2023/2024",
    series: "uefa-champions-league",
    gender: "men",
    patterns: [
      /\b(liga champions|champions league|ucl)\s*(?:uefa\s*)?(?:2024|2023[\/-]2024)\b/i,
    ],
    startDate: "2023-09-19T00:00:00Z",
    endDate: "2024-06-01T23:59:59Z",
    finalConclusionTime: "2024-06-01T22:00:00Z",
    host: "London, Inggris (Stadion Wembley)",
    winner: "Real Madrid",
    winnerAliases: ["Real Madrid"],
    explanationWinner: "Juara Liga Champions UEFA edisi 2023/2024 adalah Real Madrid setelah mengalahkan Borussia Dortmund di Stadion Wembley.",
    category: "OLAHRAGA",
    source: "Final Liga Champions UEFA 2023/2024 Wembley (1 Juni 2024)",
    latestValidUntil: "2025-05-30",
  },
  {
    id: "olimpiade-2024",
    name: "Olimpiade Paris 2024",
    series: "olimpiade",
    gender: "mixed",
    patterns: [
      /\b(olimpiade|olympics?)\s*(?:paris\s*)?2024\b/i,
      /\b(olimpiade|olympics?)\s*paris\b/i,
    ],
    startDate: "2024-07-26T00:00:00Z",
    endDate: "2024-08-11T23:59:59Z",
    finalConclusionTime: "2024-08-11T22:00:00Z",
    host: "Paris, Prancis",
    schedule: "26 Juli – 11 Agustus 2024",
    category: "OLAHRAGA & SEJARAH",
    source: "Olimpiade Paris 2024 (26 Juli-11 Agustus 2024)",
  },
  {
    id: "olimpiade-2028",
    name: "Olimpiade Los Angeles 2028",
    series: "olimpiade",
    gender: "mixed",
    patterns: [
      /\b(olimpiade|olympics?)\s*(?:los angeles|la\s*)?2028\b/i,
      /\b(olimpiade|olympics?)\s*los angeles\b/i,
    ],
    startDate: "2028-07-14T00:00:00Z",
    endDate: "2028-07-30T23:59:59Z",
    finalConclusionTime: "2028-07-30T22:00:00Z",
    host: "Los Angeles, Amerika Serikat",
    schedule: "14 – 30 Juli 2028",
    winner: undefined, // Belum selesai / uncompleted!
    explanationHost: "Olimpiade Musim Panas 2028 (Games of the XXXIV Olympiad) dijadwalkan diselenggarakan di Los Angeles, California, Amerika Serikat.",
    explanationSchedule: "Olimpiade Los Angeles 2028 dijadwalkan berlangsung pada tanggal 14 hingga 30 Juli 2028.",
    category: "OLAHRAGA & EVENT DUNIA",
    source: "Penetapan tuan rumah Olimpiade Los Angeles 2028 (IOC)",
  },
  {
    id: "piala-dunia-2030",
    name: "Piala Dunia FIFA 2030",
    series: "fifa-world-cup",
    gender: "men",
    patterns: [
      /\b(piala dunia|world cup)\s*(?:fifa\s*)?2030\b/i,
    ],
    startDate: "2030-06-08T00:00:00Z",
    endDate: "2030-07-21T23:59:59Z",
    host: "Spanyol, Portugal, dan Maroko",
    schedule: "Juni – Juli 2030",
    winner: undefined,
    explanationHost: "Piala Dunia FIFA 2030 akan diselenggarakan utama di Spanyol, Portugal, dan Maroko (dengan 3 laga pembuka di Uruguay, Argentina, dan Paraguay).",
    explanationSchedule: "Piala Dunia FIFA 2030 dijadwalkan berlangsung pada Juni – Juli 2030.",
    category: "OLAHRAGA & EVENT DUNIA",
    source: "Penetapan tuan rumah Piala Dunia FIFA 2030 (FIFA)",
  },
  {
    id: "pemilu-indonesia-2024",
    name: "Pemilu Presiden Indonesia 2024",
    series: "pemilu-ri",
    gender: "mixed",
    patterns: [
      /\b(pemilu|pilpres)\s*(?:indonesia\s*)?2024\b/i,
      /\bpilpres\s*2024\b/i,
    ],
    startDate: "2024-02-14T00:00:00Z",
    endDate: "2024-03-20T23:59:59Z",
    finalConclusionTime: "2024-03-20T16:00:00Z",
    winner: "Prabowo Subianto",
    winnerAliases: ["Prabowo Subianto", "Prabowo-Gibran", "Prabowo Subianto dan Gibran Rakabuming Raka"],
    explanationWinner: "Pemenang Pemilu Presiden Republik Indonesia 2024 adalah Prabowo Subianto.",
    category: "SEJARAH INDONESIA",
    source: "Penetapan hasil Pemilu Presiden RI 2024 (KPU, 20 Maret 2024)",
    latestValidUntil: "2029-02-01",
  },
];

/**
 * Calculates current status and conclusion state of a known event based on reference date.
 */
export function getEventState(
  event: KnownEventRecord,
  refDate: Date = getReferenceDate()
): { state: EventState; isConcluded: boolean } {
  const currentMs = refDate.getTime();
  const startMs = new Date(event.startDate).getTime();
  const conclusionMs = event.finalConclusionTime
    ? new Date(event.finalConclusionTime).getTime()
    : new Date(event.endDate).getTime();

  if (currentMs < startMs) {
    return { state: "UPCOMING", isConcluded: false };
  } else if (currentMs < conclusionMs) {
    return { state: "ONGOING", isConcluded: false };
  } else {
    return { state: "COMPLETED", isConcluded: true };
  }
}

/**
 * Matches question string against known event patterns.
 */
export function findKnownEvent(rawText: string): KnownEventRecord | null {
  if (!rawText) return null;
  // Specific match first: check if Women's World Cup pattern matches before generic World Cup
  const isWomensEvent = /\b(piala dunia wanita|piala dunia perempuan|women'?s world cup)\b/i.test(rawText);
  if (isWomensEvent) {
    const womensEv = KNOWN_EVENTS.find((ev) => ev.id === "piala-dunia-wanita-2023");
    if (womensEv) return womensEv;
  }

  const yearsInText = extractYears(rawText);

  for (const ev of KNOWN_EVENTS) {
    // If the question explicitly mentions a specific year, do not match an event from a different year!
    if (yearsInText.length > 0) {
      const evEndYear = new Date(ev.endDate).getFullYear();
      const evStartYear = new Date(ev.startDate).getFullYear();
      if (!yearsInText.includes(evEndYear) && !yearsInText.includes(evStartYear)) {
        continue;
      }
    }
    for (const pat of ev.patterns) {
      if (pat.test(rawText)) {
        return ev;
      }
    }
  }
  return null;
}

// ----------------------------------------------------------------------------
// 3. QUERY NORMALIZATION & INTENT DETECTION
// ----------------------------------------------------------------------------

function cleanQuery(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .replace(/[?!.,;:"'“”‘’]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractYears(text: string): number[] {
  const matches = text.match(/\b(18\d{2}|19\d{2}|20\d{2})\b/g);
  if (!matches) return [];
  return matches.map((m) => parseInt(m, 10));
}

// ----------------------------------------------------------------------------
// 4. TEMPORAL SCOPE RESOLVER (Section 5)
// ----------------------------------------------------------------------------

export function resolveTemporalScope(rawQuestion: string): TemporalScope {
  const q = cleanQuery(rawQuestion);

  // 1. Gender Scope
  let gender: "men" | "women" | "mixed" = "men";
  if (/\b(wanita|perempuan|putri|women'?s?|female)\b/i.test(q)) {
    gender = "women";
  } else if (/\b(campuran|mixed)\b/i.test(q)) {
    gender = "mixed";
  } else {
    // Default for FIFA World Cup, Champions League, etc. per Section 5
    gender = "men";
  }

  // 2. Metric Scope
  let metric: TemporalScope["metric"] = undefined;
  if (/\b(juara|pemenang|champion|menang|peraih emas)\b/i.test(q)) {
    metric = "champion";
  } else if (/\b(tuan rumah|di mana|lokasi|tempat|venue|host|diselenggarakan)\b/i.test(q)) {
    metric = "host";
  } else if (/\b(kapan|jadwal|tanggal berapa|dimulai|dibuka)\b/i.test(q)) {
    metric = "schedule";
  } else if (/\b(harga|kurs|nilai|berapa rupiah|berapa usd)\b/i.test(q)) {
    metric = "price";
  } else if (/\b(versi|update|rilis)\b/i.test(q)) {
    metric = "version";
  } else if (/\b(ranking|peringkat|nomor 1|no 1|urutan)\b/i.test(q)) {
    metric = "rank";
  } else if (/\b(presiden|menteri|gubernur|ceo|pemimpin|menjabat)\b/i.test(q)) {
    metric = "holder";
  }

  // 3. Domain & Series Scope
  let domain: TemporalScope["domain"] = "GENERAL";
  let series: string | undefined = undefined;
  let entity: string | undefined = undefined;

  if (/\b(piala dunia|world cup)\b/i.test(q)) {
    domain = "SPORTS";
    series = gender === "women" ? "fifa-womens-world-cup" : "fifa-world-cup";
    entity = "fifa_world_cup";
  } else if (/\b(liga champions|champions league|ucl)\b/i.test(q)) {
    domain = "SPORTS";
    series = "uefa-champions-league";
    entity = "champions_league";
  } else if (/\b(olimpiade|olympic)\b/i.test(q)) {
    domain = "SPORTS";
    series = "olimpiade";
    entity = "olympics";
  } else if (/\b(nba|basket)\b/i.test(q)) {
    domain = "SPORTS";
    series = "nba";
    entity = "nba";
  } else if (/\b(ballon d'?or)\b/i.test(q)) {
    domain = "AWARDS";
    series = "ballon-dor";
    entity = "ballon_dor";
  } else if (/\b(pemain nomor 1|ranking|peringkat (?:1|satu)|atp|wta|tenis)\b/i.test(q)) {
    domain = "SPORTS";
    entity = "tennis_rank";
    metric = "rank";
  } else if (/\b(windows)\b/i.test(q)) {
    domain = "TECHNOLOGY";
    entity = "windows";
    metric = "version";
  } else if (/\b(android)\b/i.test(q)) {
    domain = "TECHNOLOGY";
    entity = "android";
    metric = "version";
  } else if (/\b(ios)\b/i.test(q)) {
    domain = "TECHNOLOGY";
    entity = "ios";
    metric = "version";
  } else if (/\b(openai|chatgpt)\b/i.test(q)) {
    domain = "TECHNOLOGY";
    entity = "openai";
  } else if (/\b(bitcoin|btc|crypto|kripto)\b/i.test(q)) {
    domain = "FINANCE";
    entity = "bitcoin";
    metric = "price";
  } else if (/\b(presiden indonesia|presiden ri|wakil presiden indonesia)\b/i.test(q)) {
    domain = "POLITICS";
    entity = "indonesia_president";
    metric = "holder";
  }

  const years = extractYears(rawQuestion);
  const targetYear = years.length > 0 ? years[0] : undefined;

  return {
    domain,
    series,
    gender,
    entity,
    metric,
    targetYear,
  };
}

// ----------------------------------------------------------------------------
// 5. AUTHORITATIVE CLASSIFICATION (7 CATEGORIES + FRESHNESS REQUIREMENT)
// ----------------------------------------------------------------------------

/**
 * Classifies a question into one of the 7 official Temporal categories:
 * STATIC, HISTORICAL, CURRENT, LATEST, FUTURE_ESTABLISHED, FUTURE_UNRESOLVED, UNKNOWN
 * and determines FreshnessRequirement:
 * FRESHNESS_REQUIRED, FRESHNESS_NOT_REQUIRED, FRESHNESS_AMBIGUOUS
 */
export function classifyTemporal(rawQuestion: string, refDate: Date = getReferenceDate()): TemporalAnalysis {
  if (!rawQuestion || typeof rawQuestion !== "string") {
    return {
      category: "TEMPORAL_STATIC",
      freshness: "FRESHNESS_NOT_REQUIRED",
      isTimeSensitive: false,
      isFutureUnresolved: false,
      isFutureEstablished: false,
      reason: "Empty query",
    };
  }

  const q = cleanQuery(rawQuestion);
  const currentYear = refDate.getFullYear();
  const years = extractYears(rawQuestion);
  const targetYear = years.length > 0 ? years[0] : undefined;
  const scope = resolveTemporalScope(rawQuestion);

  // Question Intent Detectors
  const isOutcomeOrWinnerQuery =
    /\b(siapa (?:juara|pemenang|yang menang|peraih emas|yang lolos)|juara (?:ke\s*-\s*1|satu)?|pemenang|hasil pertandingan|skor pertandingan|siapa yang (?:akan )?menang)\b/i.test(q);

  const isLocationOrHostQuery =
    /\b(di mana|di kota mana|kota mana|tuan rumah|lokasi|tempat|diselenggarakan|diadakan|venue|host|negara mana yang (?:menjadi|tuan|menyelenggarakan))\b/i.test(q);

  const isScheduleQuery =
    /\b(kapan\s+.*(?:dimulai|dibuka|diselenggarakan|diadakan|dijadwalkan|perhelatan)|jadwal|tanggal\s+berapa\s+.*(?:dimulai|dibuka|diadakan))\b/i.test(q) ||
    /\b(?:dijadwalkan|waktu\s+pelaksanaan|kapan\s+pelaksanaan)\b/i.test(q);

  const isExplicitUnresolvedPhrase =
    /\b(belum berlangsung|belum terjadi|belum selesai|yang akan berlangsung|yang belum diadakan)\b/i.test(q);

  const isFutureRelativeMarker =
    /\b(tahun depan|musim depan|edisi berikutnya|edisi mendatang|yang akan datang|besok|lusa|upcoming|nanti malam)\b/i.test(q);

  const isExplicitPredictionQuery =
    /\b(diprediksi|prediksi|favorit|unggulan|kandidat terkuat)\b/i.test(q);

  // --------------------------------------------------------------------------
  // PATHWAY A: KNOWN REGISTERED EVENT LIFECYCLE EVALUATION
  // --------------------------------------------------------------------------
  const matchedEvent = findKnownEvent(rawQuestion);
  if (matchedEvent) {
    const { state, isConcluded } = getEventState(matchedEvent, refDate);

    // Intent 1: Asking for Champion / Winner / Outcome
    if (isOutcomeOrWinnerQuery && !isExplicitPredictionQuery) {
      if (isConcluded && matchedEvent.winner) {
        // Event has completed and has a verified winner! It is now a HISTORICAL fact
        return {
          category: "TEMPORAL_HISTORICAL",
          freshness: "FRESHNESS_NOT_REQUIRED",
          isTimeSensitive: false,
          isFutureUnresolved: false,
          isFutureEstablished: false,
          targetYear: new Date(matchedEvent.endDate).getFullYear(),
          reason: `Event ${matchedEvent.name} concluded on ${matchedEvent.endDate}; outcome is historical fact`,
          scope,
        };
      } else {
        // Event is UPCOMING or ONGOING, or has no concluded winner! Final outcome is unresolved
        return {
          category: "TEMPORAL_FUTURE_UNRESOLVED",
          freshness: "FRESHNESS_NOT_REQUIRED",
          isTimeSensitive: true,
          isFutureUnresolved: true,
          isFutureEstablished: false,
          targetYear: new Date(matchedEvent.endDate).getFullYear(),
          reason: `Event ${matchedEvent.name} is ${state}; final winner has not been resolved`,
          scope,
        };
      }
    }

    // Intent 2: Asking for Host / Location / Schedule
    if ((isLocationOrHostQuery || isScheduleQuery) && !isOutcomeOrWinnerQuery) {
      if (state === "UPCOMING") {
        return {
          category: "TEMPORAL_FUTURE_ESTABLISHED",
          freshness: "FRESHNESS_NOT_REQUIRED",
          isTimeSensitive: false,
          isFutureUnresolved: false,
          isFutureEstablished: true,
          targetYear: new Date(matchedEvent.startDate).getFullYear(),
          reason: `Host or official schedule of upcoming ${matchedEvent.name} is an established fact`,
          scope,
        };
      } else if (state === "ONGOING") {
        return {
          category: "TEMPORAL_CURRENT",
          freshness: "FRESHNESS_REQUIRED",
          isTimeSensitive: true,
          isFutureUnresolved: false,
          isFutureEstablished: false,
          targetYear: new Date(matchedEvent.startDate).getFullYear(),
          reason: `Host of currently active event ${matchedEvent.name} is established`,
          scope,
        };
      } else {
        return {
          category: "TEMPORAL_HISTORICAL",
          freshness: "FRESHNESS_NOT_REQUIRED",
          isTimeSensitive: false,
          isFutureUnresolved: false,
          isFutureEstablished: false,
          targetYear: new Date(matchedEvent.startDate).getFullYear(),
          reason: `Host/venue of completed event ${matchedEvent.name} is a historical fact`,
          scope,
        };
      }
    }
  }

  // --------------------------------------------------------------------------
  // PATHWAY B: GENERIC FUTURE ESTABLISHED FACT (Host / Venue / Schedule)
  // --------------------------------------------------------------------------
  const isMajorUpcomingEvent =
    /\b(piala dunia|world cup|olimpiade|olympic|euro|copa|pon|asian games|sea games|pemilu|pilpres)\b/i.test(q);

  const isFutureOrUpcomingMarker =
    (targetYear !== undefined && targetYear > currentYear) ||
    /\b(mendatang|akan datang|berikutnya|edisi berikut|dijadwalkan|yang akan datang)\b/i.test(q);

  if ((isLocationOrHostQuery || isScheduleQuery) && (isMajorUpcomingEvent || isFutureOrUpcomingMarker) && !isOutcomeOrWinnerQuery) {
    return {
      category: "TEMPORAL_FUTURE_ESTABLISHED",
      freshness: "FRESHNESS_NOT_REQUIRED",
      isTimeSensitive: false,
      isFutureUnresolved: false,
      isFutureEstablished: true,
      targetYear,
      reason: "Host, venue, or official schedule of upcoming event is an established fact",
      scope,
    };
  }

  // --------------------------------------------------------------------------
  // PATHWAY C: GENERIC FUTURE UNRESOLVED EVENT (Outcome / Winner / Score)
  // --------------------------------------------------------------------------
  const isThisYearUnresolvedTournament =
    /\btahun ini\b/i.test(q) && /\b(piala dunia|world cup|olimpiade)\b/i.test(q);

  const isFutureTargetYear = targetYear !== undefined && targetYear > currentYear;

  if (
    (isOutcomeOrWinnerQuery || isExplicitUnresolvedPhrase) &&
    (isFutureTargetYear || isFutureRelativeMarker || isExplicitUnresolvedPhrase || isThisYearUnresolvedTournament) &&
    !isExplicitPredictionQuery
  ) {
    return {
      category: "TEMPORAL_FUTURE_UNRESOLVED",
      freshness: "FRESHNESS_NOT_REQUIRED",
      isTimeSensitive: true,
      isFutureUnresolved: true,
      isFutureEstablished: false,
      targetYear,
      reason: "Event has not concluded; winner or outcome cannot be known factually before the event finishes",
      scope,
    };
  }

  // Future year generally (> currentYear) without established fact
  if (targetYear !== undefined && targetYear > currentYear && !isLocationOrHostQuery && !isScheduleQuery) {
    return {
      category: "TEMPORAL_FUTURE_UNRESOLVED",
      freshness: "FRESHNESS_NOT_REQUIRED",
      isTimeSensitive: true,
      isFutureUnresolved: true,
      isFutureEstablished: false,
      targetYear,
      reason: `Future year ${targetYear} exceeds current year ${currentYear}`,
      scope,
    };
  }

  // --------------------------------------------------------------------------
  // PATHWAY D: CURRENT / LIVE FACT (Present state / holders / live prices)
  // --------------------------------------------------------------------------
  const isCurrentLivePhrase =
    /\b(saat ini|sekarang|kini|hari ini|current|currently|today|right now|sedang menjabat|menjabat pada|menjabat saat|harga sekarang|kurs saat ini|nomor 1 dunia saat ini|pemain nomor 1 saat ini)\b/i.test(q);

  const isCurrentOfficeHolderQuery =
    /\b(presiden indonesia (?:saat ini|sekarang|kini)|pemimpin saat ini|gubernur saat ini|juara saat ini|kurs saat ini|harga saat ini|harga sekarang|(?:sedang\s+)?menjabat\s+(?:pada|saat))\b/i.test(q);

  if (isCurrentLivePhrase || isCurrentOfficeHolderQuery) {
    return {
      category: "TEMPORAL_CURRENT",
      freshness: "FRESHNESS_REQUIRED",
      isTimeSensitive: true,
      isFutureUnresolved: false,
      isFutureEstablished: false,
      targetYear: currentYear,
      reason: "Inquires about present state, live conditions, or current office holders",
      scope,
    };
  }

  // --------------------------------------------------------------------------
  // PATHWAY E: LATEST / RECENT FACT (Versi / Edisi / Pemenang Terbaru)
  // --------------------------------------------------------------------------
  const isLatestPhrase =
    /\b(terbaru|terakhir|terkini|latest|most recent|newest|versi terbaru|rilis terbaru|edisi terakhir|juara terbaru)\b/i.test(q);

  if (isLatestPhrase) {
    // Check if ambiguous (e.g. "juara MPL terbaru" without region)
    const isAmbiguousLeague = /\b(mpl|piala presiden|liga|turnamen)\b/i.test(q) && !/\b(indonesia|id|ph|my|dunia|fifa|ucl|champions)\b/i.test(q);

    return {
      category: "TEMPORAL_LATEST",
      freshness: isAmbiguousLeague ? "FRESHNESS_AMBIGUOUS" : "FRESHNESS_REQUIRED",
      isTimeSensitive: true,
      isFutureUnresolved: false,
      isFutureEstablished: false,
      targetYear,
      reason: "Inquires about latest released version or most recent completed edition",
      scope,
    };
  }

  // --------------------------------------------------------------------------
  // PATHWAY F: HISTORICAL FACT (Past completed events / years)
  // --------------------------------------------------------------------------
  const isHistoricalPhrase =
    /\b(pertama|dahulu|tempo dulu|zaman dulu|sebelumnya|perang dunia|kemerdekaan|sejarah|masa lalu|kuno|abad ke|tahun lalu)\b/i.test(q);

  const isPastYear = targetYear !== undefined && targetYear < currentYear;

  if (isHistoricalPhrase || isPastYear) {
    return {
      category: "TEMPORAL_HISTORICAL",
      freshness: "FRESHNESS_NOT_REQUIRED",
      isTimeSensitive: false,
      isFutureUnresolved: false,
      isFutureEstablished: false,
      targetYear,
      reason: "Refers to completed historical events, past years, or foundational milestones",
      scope,
    };
  }

  // --------------------------------------------------------------------------
  // PATHWAY G: STATIC SCIENTIFIC / GEOGRAPHIC / DEFINITIONAL FACT
  // --------------------------------------------------------------------------
  const isStaticQuery =
    /\b(siapa penemu|apa ibu kota|ibukota|apa fungsi|mengapa langit|rumus|berapa jumlah|definisi|pengertian|apa yang dimaksud)\b/i.test(q);

  if (isStaticQuery) {
    return {
      category: "TEMPORAL_STATIC",
      freshness: "FRESHNESS_NOT_REQUIRED",
      isTimeSensitive: false,
      isFutureUnresolved: false,
      isFutureEstablished: false,
      reason: "Invariant scientific, geographical, or definitional fact",
      scope,
    };
  }

  return {
    category: "TEMPORAL_STATIC",
    freshness: "FRESHNESS_NOT_REQUIRED",
    isTimeSensitive: false,
    isFutureUnresolved: false,
    isFutureEstablished: false,
    reason: "Standard factual question with no strong temporal variance",
    scope,
  };
}

// ----------------------------------------------------------------------------
// 6. FACTUAL TEMPORAL RESOLUTION ENGINE
// ----------------------------------------------------------------------------

/**
 * Resolves verified factual information for events whose status is established
 * or completed on the reference date, with full support for multiple choice option matching.
 */
export function resolveTemporalFact(
  rawQuestion: string,
  refDate: Date = getReferenceDate(),
  options?: Record<string, string> | Map<string, string>
): TemporalFactualResult | null {
  if (!rawQuestion || typeof rawQuestion !== "string") return null;

  const q = cleanQuery(rawQuestion);
  const optionsMap = options instanceof Map ? options : (options ? new Map(Object.entries(options)) : parseOptionsFromQuestion(rawQuestion));
  const scope = resolveTemporalScope(rawQuestion);

  const isOutcomeOrWinnerQuery =
    /\b(siapa (?:juara|pemenang|yang menang|peraih emas)|juara (?:ke\s*-\s*1|satu)?|pemenang|champion)\b/i.test(q);

  const isLocationOrHostQuery =
    /\b(di mana|di kota mana|kota mana|tuan rumah|lokasi|tempat|diselenggarakan|diadakan|venue|host|negara mana)\b/i.test(q);

  const isScheduleQuery =
    /\b(kapan|tanggal berapa|jadwal|dimulai|dibuka|waktu)\b/i.test(q);

  const isLatestQuery =
    /\b(terbaru|terakhir|terkini|edisi terakhir)\b/i.test(q);

  // If the query contains negation (BUKAN, KECUALI, TIDAK TERMASUK, SELAIN)
  // or requests multiple choice cardinality selection (PILIH SEMUA, TEPAT DUA with options),
  // do NOT return positive facts from registry as that would contradict negation or bypass Multiple Answer Engine.
  const hasNegation = /\b(bukan|kecuali|tidak termasuk|selain|bukanlah|tidak benar|bukan merupakan)\b/i.test(q);
  const hasMultiSelection = /\b(pilih semua|tepat (?:dua|tiga|satu|2|3|1)|semua yang|manakah saja|berikut ini yang)\b/i.test(q);
  if (hasNegation || (hasMultiSelection && optionsMap.size > 0)) {
    return null;
  }

  // 1. SPECIFIC KNOWN EVENT CHECK
  const matchedEvent = findKnownEvent(rawQuestion);
  if (matchedEvent) {
    const { isConcluded } = getEventState(matchedEvent, refDate);

    // If asking for winner / champion
    if (isOutcomeOrWinnerQuery) {
      // v1.4.38: tanpa tahun eksplisit, winner hanya sah dalam jendela
      // latestValidUntil; sesudah itu abstain (bukan juara edisi lama).
      const explicitYear = extractYears(rawQuestion).length > 0;
      if (
        !explicitYear &&
        matchedEvent.winner &&
        (!matchedEvent.latestValidUntil ||
          refDate.getTime() > new Date(`${matchedEvent.latestValidUntil}T23:59:59Z`).getTime())
      ) {
        return null;
      }
      if (!isConcluded || !matchedEvent.winner) {
        // Event has not concluded yet on refDate!
        return null;
      }

      // Concluded: return verified winner
      const baseAnswer = matchedEvent.winner;
      const aliases = [baseAnswer, ...(matchedEvent.winnerAliases || [])];
      const formattedAnswer = matchOptionIfAvailable(baseAnswer, aliases, optionsMap);

      return {
        answer: formattedAnswer,
        explanation: matchedEvent.explanationWinner || `Juara ${matchedEvent.name} adalah ${baseAnswer}.`,
        category: matchedEvent.category,
        confidence: 1.0,
      };
    }

    // If asking for host / location
    if (isLocationOrHostQuery && matchedEvent.host && !isOutcomeOrWinnerQuery) {
      const formattedAnswer = matchOptionIfAvailable(matchedEvent.host, [matchedEvent.host], optionsMap);
      return {
        answer: formattedAnswer,
        explanation: matchedEvent.explanationHost || `Tuan rumah ${matchedEvent.name} adalah ${matchedEvent.host}.`,
        category: matchedEvent.category,
        confidence: 1.0,
      };
    }

    // If asking for schedule
    if (isScheduleQuery && matchedEvent.schedule && !isOutcomeOrWinnerQuery) {
      const formattedAnswer = matchOptionIfAvailable(matchedEvent.schedule, [matchedEvent.schedule], optionsMap);
      return {
        answer: formattedAnswer,
        explanation: matchedEvent.explanationSchedule || `Jadwal ${matchedEvent.name} adalah ${matchedEvent.schedule}.`,
        category: matchedEvent.category,
        confidence: 1.0,
      };
    }
  }

  // 2. DYNAMIC SERIES "JUARA TERBARU" RESOLUTION WITH SCOPE AWARENESS
  if (isOutcomeOrWinnerQuery && isLatestQuery) {
    let seriesKey = scope.series;
    let targetGender = scope.gender;

    if (!seriesKey) {
      if (/\b(piala dunia|world cup)\b/i.test(q)) {
        seriesKey = targetGender === "women" ? "fifa-womens-world-cup" : "fifa-world-cup";
      } else if (/\b(liga champions|champions league|ucl)\b/i.test(q)) {
        seriesKey = "uefa-champions-league";
      } else if (/\b(olimpiade|olympic)\b/i.test(q)) {
        seriesKey = "olimpiade";
      } else if (/\b(pemilu|pilpres)\b/i.test(q)) {
        seriesKey = "pemilu-ri";
      }
    }

    if (seriesKey) {
      // Find all completed editions of this series on refDate, sorted newest first
      const completedEditions = KNOWN_EVENTS
        .filter((ev) => ev.series === seriesKey && ev.winner)
        .filter((ev) => targetGender ? ev.gender === targetGender : true)
        .filter((ev) => getEventState(ev, refDate).isConcluded)
        .sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime());

      if (completedEditions.length > 0) {
        const latestEvent = completedEditions[0];
        // v1.4.38: registry basi tidak boleh menjawab "terbaru" selamanya.
        if (
          !latestEvent.source ||
          !latestEvent.latestValidUntil ||
          refDate.getTime() > new Date(`${latestEvent.latestValidUntil}T23:59:59Z`).getTime()
        ) {
          return null;
        }
        const baseAnswer = latestEvent.winner!;
        const aliases = [baseAnswer, ...(latestEvent.winnerAliases || [])];
        const formattedAnswer = matchOptionIfAvailable(baseAnswer, aliases, optionsMap);

        return {
          answer: formattedAnswer,
          explanation: `Juara terbaru ${latestEvent.name} (edisi terakhir yang telah selesai pada ${new Date(latestEvent.endDate).toLocaleDateString("id-ID")}) adalah ${baseAnswer}.`,
          category: latestEvent.category,
          confidence: 1.0,
        };
      }
    }
  }

  // 2b. DATED OFFICIAL STATUS MILESTONES (e.g. "Belum ada" when official event/seat has not taken effect yet)
  const milestoneHit = resolveDatedOfficialStatusMilestone(rawQuestion, refDate, optionsMap);
  if (milestoneHit) {
    return milestoneHit;
  }

  // 3. DATED STATE OFFICIALS BANK (Validity-window checked)
  const datedOfficialHit = resolveDatedOfficialFact(rawQuestion, refDate, optionsMap);
  if (datedOfficialHit) {
    return datedOfficialHit;
  }

  // v1.4.38: legacy fallback pejabat/Windows tanpa expiry DIHAPUS.
  // Presiden/Wapres/PM Inggris hanya dari DATED_STATE_OFFICIALS bersumber
  // berjendela di atas; "versi terbaru Windows" tanpa record bertanggal
  // abstain/eskalasi, tidak dijawab confidence 1.0 selamanya.

  // Ballon d'Or (explicit 2024 only; "terbaru"/"terakhir" yields to live search/AI)
  if (/\bballon\s*(?:d\s*['’]?\s*or|dor)\b/i.test(q) && /\b2024\b/i.test(q)) {
    const baseAnswer = "Rodri";
    const aliases = ["Rodri", "Rodrigo Hernández Cascante"];
    const formattedAnswer = matchOptionIfAvailable(baseAnswer, aliases, optionsMap);
    return {
      answer: formattedAnswer,
      explanation: "Pemenang Ballon d'Or 2024 adalah Rodri (Rodrigo Hernández Cascante) dari Spanyol dan Manchester City.",
      category: "OLAHRAGA",
      confidence: 1.0,
    };
  }

  // NBA Champion (explicit 2024 only; "terbaru"/"musim terakhir" yields to live search/AI)
  if (/\bjuara nba\b/i.test(q) && /\b2024\b/i.test(q)) {
    const baseAnswer = "Boston Celtics";
    const aliases = ["Boston Celtics", "Celtics"];
    const formattedAnswer = matchOptionIfAvailable(baseAnswer, aliases, optionsMap);
    return {
      answer: formattedAnswer,
      explanation: "Juara NBA musim 2024 adalah Boston Celtics.",
      category: "OLAHRAGA",
      confidence: 1.0,
    };
  }

  return null;
}

// ============================================================================
// 6b. DATED STATE OFFICIALS BANK (Validity-Range Enforced)
// ============================================================================

export interface DatedOfficeholderRecord {
  id: string;
  officeName: string;
  roleMatchers: RegExp[];
  excludeMatchers?: RegExp[];
  holder: string;
  aliases: string[];
  startedAt: string; // YYYY-MM-DD
  endedAt?: string;  // YYYY-MM-DD
  termEndYear?: number;
  category: string;
  source: string;
}

export const DATED_STATE_OFFICIALS: DatedOfficeholderRecord[] = [
  {
    id: "wapres-ri-2024",
    officeName: "Wakil Presiden Republik Indonesia",
    roleMatchers: [
      /\b(?:wakil\s+presiden|wapres)\s+(?:republik\s+)?(?:indonesia|ri)\b/i,
      /^(?:siapa|siapakah)\s+(?:yang\s+(?:sedang\s+)?menjabat\s+(?:sebagai\s+)?)?(?:wakil\s+presiden|wapres)\b/i,
      // v1.4.38: redaksi "Wapres saat ini siapa?" tetap dalam jendela dated.
      /\b(?:wakil\s+presiden|wapres)\b[^?]*\b(?:saat\s+ini|sekarang|kini)\b/i,
    ],
    excludeMatchers: [/\bpresiden\s+dan\s+wakil\b/i, /\b(?:amerika|as|inggris|prancis|jerman|rusia|tiongkok|china)\b/i],
    holder: "Gibran Rakabuming Raka",
    aliases: ["Gibran Rakabuming Raka", "Gibran"],
    startedAt: "2024-10-20",
    termEndYear: 2029,
    category: "PEMERINTAHAN INDONESIA",
    source: "Pelantikan Presiden & Wakil Presiden RI 2024–2029 (20 Oktober 2024)",
  },
  {
    id: "presiden-ri-2024",
    officeName: "Presiden Republik Indonesia",
    roleMatchers: [
      /\bpresiden\s+(?:republik\s+)?(?:indonesia|ri)\b/i,
      /^(?:siapa|siapakah)\s+(?:yang\s+(?:sedang\s+)?menjabat\s+(?:sebagai\s+)?)?presiden\s+(?:ri|indonesia)\b/i,
    ],
    excludeMatchers: [/\b(?:wakil\s+presiden|wapres|presiden\s+dan\s+wakil|amerika|as|usa|prancis|rusia|korea)\b/i],
    holder: "Prabowo Subianto",
    aliases: ["Prabowo Subianto", "Prabowo"],
    startedAt: "2024-10-20",
    termEndYear: 2029,
    category: "PEMERINTAHAN INDONESIA",
    source: "Pelantikan Presiden & Wakil Presiden RI 2024–2029 (20 Oktober 2024)",
  },
  {
    id: "ketua-ma-2024",
    officeName: "Ketua Mahkamah Agung RI",
    roleMatchers: [
      /\bketua\s+(?:mahkamah\s+agung|ma)(?:\s+ri|\s+republik\s+indonesia|\s+indonesia)?\b/i,
    ],
    holder: "Prof. Dr. Sunarto",
    aliases: ["Prof. Dr. Sunarto", "Sunarto", "Prof. Sunarto", "Dr. Sunarto"],
    startedAt: "2024-10-22",
    termEndYear: 2029,
    category: "PEMERINTAHAN INDONESIA",
    source: "Pengucapan Sumpah Jabatan Ketua Mahkamah Agung RI (22 Oktober 2024)",
  },
  {
    id: "ketua-mk-2023",
    officeName: "Ketua Mahkamah Konstitusi RI",
    roleMatchers: [
      /\bketua\s+(?:mahkamah\s+konstitusi|mk)(?:\s+ri|\s+republik\s+indonesia|\s+indonesia)?\b/i,
    ],
    holder: "Suhartoyo",
    aliases: ["Suhartoyo", "Dr. Suhartoyo"],
    startedAt: "2023-11-13",
    termEndYear: 2028,
    category: "PEMERINTAHAN INDONESIA",
    source: "Pleno Hakim Konstitusi & Pengucapan Sumpah Ketua MK RI (13 November 2023)",
  },
  {
    id: "ketua-mpr-2024",
    officeName: "Ketua MPR RI",
    roleMatchers: [
      /\bketua\s+(?:majelis\s+permusyawaratan\s+rakyat|mpr)(?:\s+ri|\s+republik\s+indonesia|\s+indonesia)?\b/i,
    ],
    holder: "Ahmad Muzani",
    aliases: ["Ahmad Muzani", "H. Ahmad Muzani", "Muzani"],
    startedAt: "2024-10-03",
    termEndYear: 2029,
    category: "PEMERINTAHAN INDONESIA",
    source: "Sidang Paripurna Penetapan Pimpinan MPR RI 2024–2029 (3 Oktober 2024)",
  },
  {
    id: "ketua-dpr-2024",
    officeName: "Ketua DPR RI",
    roleMatchers: [
      /\bketua\s+(?:dewan\s+perwakilan\s+rakyat|dpr)(?:\s+ri|\s+republik\s+indonesia|\s+indonesia)?\b/i,
    ],
    excludeMatchers: [/\bdprd\b/i],
    holder: "Puan Maharani",
    aliases: ["Puan Maharani"],
    startedAt: "2019-10-01",
    termEndYear: 2029,
    category: "PEMERINTAHAN INDONESIA",
    source: "Rapat Paripurna DPR RI Periode 2024–2029 (1 Oktober 2024)",
  },
  {
    id: "ketua-dpd-2024",
    officeName: "Ketua DPD RI",
    roleMatchers: [
      /\bketua\s+(?:dewan\s+perwakilan\s+daerah|dpd)(?:\s+ri|\s+republik\s+indonesia|\s+indonesia)?\b/i,
    ],
    holder: "Sultan Bachtiar Najamudin",
    aliases: ["Sultan Bachtiar Najamudin", "Sultan Najamudin"],
    startedAt: "2024-10-02",
    termEndYear: 2029,
    category: "PEMERINTAHAN INDONESIA",
    source: "Sidang Paripurna Pemilihan Pimpinan DPD RI 2024–2029 (2 Oktober 2024)",
  },
  {
    id: "ketua-bpk-2022",
    officeName: "Ketua BPK RI",
    roleMatchers: [
      /\bketua\s+(?:badan\s+pemeriksa\s+keuangan|bpk)(?:\s+ri|\s+republik\s+indonesia|\s+indonesia)?\b/i,
    ],
    holder: "Isma Yatun",
    aliases: ["Isma Yatun", "Dr. Isma Yatun"],
    startedAt: "2022-04-21",
    termEndYear: 2027,
    category: "PEMERINTAHAN INDONESIA",
    source: "Pemilihan Ketua BPK RI (21 April 2022)",
  },
  {
    id: "ketua-ky-2025",
    officeName: "Ketua Komisi Yudisial RI",
    roleMatchers: [
      /\bketua\s+(?:komisi\s+yudisial|ky)(?:\s+ri|\s+republik\s+indonesia|\s+indonesia)?\b/i,
    ],
    holder: "Abdul Chair Ramadhan",
    aliases: ["Abdul Chair Ramadhan", "Dr. Abdul Chair Ramadhan"],
    startedAt: "2025-12-19",
    termEndYear: 2028,
    category: "PEMERINTAHAN INDONESIA",
    source: "Ketua KY Paruh I 2025–2028; anggota KY 2025–2030 disumpah 19 Desember 2025 (Keppres No. 132/P Tahun 2025)",
  },
  {
    id: "ketua-ky-2023",
    officeName: "Ketua Komisi Yudisial RI",
    roleMatchers: [
      /\bketua\s+(?:komisi\s+yudisial|ky)(?:\s+ri|\s+republik\s+indonesia|\s+indonesia)?\b/i,
    ],
    holder: "Amzulian Rifai",
    aliases: ["Amzulian Rifai", "Prof. Amzulian Rifai"],
    startedAt: "2023-07-03",
    endedAt: "2025-12-18",
    category: "PEMERINTAHAN INDONESIA",
    source: "Pemilihan Pimpinan Komisi Yudisial RI (Juli 2023)",
  },
  {
    id: "pm-uk-2026",
    officeName: "Perdana Menteri Inggris (Britania Raya)",
    roleMatchers: [
      /\b(?:perdana\s+menteri\s+(?:inggris|britania\s+raya)|pm\s+inggris|prime\s+minister\s+uk)\b/i,
    ],
    holder: "Andy Burnham",
    aliases: ["Andy Burnham"],
    startedAt: "2026-07-20",
    termEndYear: 2029,
    category: "TOKOH DUNIA & POLITIK",
    source: "Pelantikan PM Britania Raya menggantikan Keir Starmer (20 Juli 2026)",
  },
  {
    id: "pm-uk-2024",
    officeName: "Perdana Menteri Inggris (Britania Raya)",
    roleMatchers: [
      /\b(?:perdana\s+menteri\s+(?:inggris|britania\s+raya)|pm\s+inggris|prime\s+minister\s+uk)\b/i,
    ],
    holder: "Keir Starmer",
    aliases: ["Keir Starmer", "Sir Keir Starmer"],
    startedAt: "2024-07-05",
    endedAt: "2026-07-19",
    category: "TOKOH DUNIA & POLITIK",
    source: "Pemilihan Umum Britania Raya (5 Juli 2024)",
  },
  {
    id: "menkeu-2026-suahasil",
    officeName: "Menteri Keuangan Republik Indonesia",
    roleMatchers: [
      /\b(?:menteri\s+keuangan|menkeu)(?:\s+(?:republik\s+indonesia|ri|indonesia|kabinet\s+merah\s+putih))?\b/i,
    ],
    excludeMatchers: [
      /\b(?:amerika|as|usa|inggris|britania|jepang|cina|china|tiongkok|jerman|prancis|perancis|korea|india|rusia|australia|malaysia|singapura|thailand|kanada|brasil|italia|spanyol|belanda|filipina|vietnam|arab|turki|wakil\s+menteri|wamenkeu)\b/i,
    ],
    holder: "Prof. Suahasil Nazara, Ph.D.",
    aliases: ["Prof. Suahasil Nazara, Ph.D.", "Suahasil Nazara", "Prof. Suahasil Nazara", "Suahasil"],
    startedAt: "2026-09-14",
    termEndYear: 2029,
    category: "PEMERINTAHAN INDONESIA",
    source: "Pelantikan Menteri Keuangan RI Kabinet Merah Putih (14 September 2026, Keppres No. 97/P Tahun 2026)",
  },
  {
    id: "menkeu-2025-purbaya",
    officeName: "Menteri Keuangan Republik Indonesia",
    roleMatchers: [
      /\b(?:menteri\s+keuangan|menkeu)(?:\s+(?:republik\s+indonesia|ri|indonesia|kabinet\s+merah\s+putih))?\b/i,
    ],
    excludeMatchers: [
      /\b(?:amerika|as|usa|inggris|britania|jepang|cina|china|tiongkok|jerman|prancis|perancis|korea|india|rusia|australia|malaysia|singapura|thailand|kanada|brasil|italia|spanyol|belanda|filipina|vietnam|arab|turki|wakil\s+menteri|wamenkeu)\b/i,
    ],
    holder: "Purbaya Yudhi Sadewa",
    aliases: ["Purbaya Yudhi Sadewa", "Purbaya"],
    startedAt: "2025-09-08",
    endedAt: "2026-09-13",
    category: "PEMERINTAHAN INDONESIA",
    source: "Keppres No. 86P Tahun 2025 tentang Pengangkatan Menteri Keuangan RI (8 September 2025 – 14 September 2026)",
  },
  {
    id: "menkeu-2016-srimulyani",
    officeName: "Menteri Keuangan Republik Indonesia",
    roleMatchers: [
      /\b(?:menteri\s+keuangan|menkeu)(?:\s+(?:republik\s+indonesia|ri|indonesia|kabinet\s+merah\s+putih))?\b/i,
    ],
    excludeMatchers: [
      /\b(?:amerika|as|usa|inggris|britania|jepang|cina|china|tiongkok|jerman|prancis|perancis|korea|india|rusia|australia|malaysia|singapura|thailand|kanada|brasil|italia|spanyol|belanda|filipina|vietnam|arab|turki|wakil\s+menteri|wamenkeu)\b/i,
    ],
    holder: "Sri Mulyani Indrawati",
    aliases: ["Sri Mulyani Indrawati", "Sri Mulyani", "Dr. Sri Mulyani Indrawati"],
    startedAt: "2016-07-27",
    endedAt: "2025-09-07",
    category: "PEMERINTAHAN INDONESIA",
    source: "Pelantikan Menteri Keuangan RI (27 Juli 2016 – 8 September 2025)",
  },
  {
    id: "kapolri-2026-suyudi",
    officeName: "Kepala Kepolisian Negara Republik Indonesia (Kapolri)",
    roleMatchers: [
      /\b(?:kapolri|kepala\s+(?:kepolisian\s+negara\s+republik\s+indonesia|kepolisian\s+ri|polri))(?:\s+(?:ri|indonesia))?\b/i,
    ],
    excludeMatchers: [/\b(?:wakapolri|wakil\s+kapolri|wakil\s+kepala)\b/i],
    holder: "Jenderal Polisi Suyudi Ario Seto",
    aliases: ["Jenderal Polisi Suyudi Ario Seto", "Suyudi Ario Seto", "Jenderal Suyudi Ario Seto"],
    startedAt: "2026-10-01",
    termEndYear: 2029,
    category: "PEMERINTAHAN INDONESIA",
    source: "Pelantikan Kapolri oleh Presiden RI (1 Oktober 2026)",
  },
  {
    id: "kapolri-2021-listyo",
    officeName: "Kepala Kepolisian Negara Republik Indonesia (Kapolri)",
    roleMatchers: [
      /\b(?:kapolri|kepala\s+(?:kepolisian\s+negara\s+republik\s+indonesia|kepolisian\s+ri|polri))(?:\s+(?:ri|indonesia))?\b/i,
    ],
    excludeMatchers: [/\b(?:wakapolri|wakil\s+kapolri|wakil\s+kepala)\b/i],
    holder: "Jenderal Polisi Listyo Sigit Prabowo",
    aliases: ["Jenderal Polisi Listyo Sigit Prabowo", "Listyo Sigit Prabowo", "Listyo Sigit"],
    startedAt: "2021-01-27",
    endedAt: "2026-09-30",
    category: "PEMERINTAHAN INDONESIA",
    source: "Pelantikan Kapolri oleh Presiden RI (27 Januari 2021 – 1 Oktober 2026)",
  },
  {
    id: "paus-2025-leo-xiv",
    officeName: "Paus Gereja Katolik (Sri Paus)",
    roleMatchers: [
      /\bsri\s+paus\b/i,
      /\bpaus\s+(?:gereja\s+katolik|katolik|vatikan|roma|terpilih|yang\s+terpilih|saat\s+ini|sekarang|kini|terbaru|baru|ke-?267|202[5-9]|pengganti)\b/i,
      /\bpemimpin\s+(?:tertinggi\s+)?gereja\s+katolik\b/i,
      /\bkonklaf\s+(?:vatikan\s+)?2025\b/i,
      /^(?:siapa|siapakah)\s+(?:nama\s+)?(?:sri\s+)?paus(?:\s+yang)?\b/i,
    ],
    excludeMatchers: [
      /\b(?:ikan|hewan|binatang|mamalia|satwa|biru|orca|pembunuh|sperma|bungkuk|beluga|narwhal|laut|samudra|sirip|paru|bernapas|ekolokasi|plankton|krill|spesies|migras\w*|cetacea|terbesar|terberat)\b/i,
      /\b(?:sebelum|benediktus|yohanes|pius|gregorius|nama\s+lahir|nama\s+asli|nama\s+kecil|asal\s+negara|negara\s+asal|kewarganegaraan|kapan|tanggal\s+berapa|wafat|meninggal|usia|umur|lahir)\b/i,
      /^(?!.*(?:pengganti|menggantikan|setelah)).*\bfransiskus\b/i,
      /\bke-?(?!267\b)\d+\b/i,
    ],
    holder: "Paus Leo XIV",
    aliases: ["Paus Leo XIV", "Leo XIV", "Pope Leo XIV", "Robert Francis Prevost", "Robert Prevost"],
    startedAt: "2025-05-08",
    termEndYear: 2035,
    category: "SEJARAH & TOKOH DUNIA",
    source: "Konklaf Kepausan Vatikan (8 Mei 2025)",
  },
];

const ID_MONTH_INDEX: Record<string, number> = {
  januari: 0, january: 0, jan: 0,
  februari: 1, february: 1, feb: 1,
  maret: 2, march: 2, mar: 2,
  april: 3, apr: 3,
  mei: 4, may: 4,
  juni: 5, june: 5, jun: 5,
  juli: 6, july: 6, jul: 6,
  agustus: 7, august: 7, agu: 7, agt: 7, aug: 7,
  september: 8, sept: 8, sep: 8,
  oktober: 9, october: 9, okt: 9, oct: 9,
  november: 10, nopember: 10, nov: 10, nop: 10,
  desember: 11, december: 11, des: 11, dec: 11,
};

const ID_MONTH_TOKEN_PATTERN =
  "januari|january|jan|februari|february|feb|maret|march|mar|april|apr|mei|may|juni|june|jun|juli|july|jul|agustus|august|agu|agt|aug|september|sept|sep|oktober|october|okt|oct|november|nopember|nov|nop|desember|december|des|dec";

function parseExplicitTargetDateFromQuery(
  q: string
): { date: Date; year: number; hasExplicitDate: boolean; isYearOnly: boolean } | null {
  const monthYearRx = new RegExp(
    `(?:\\b(\\d{1,2})\\s+)?\\b(${ID_MONTH_TOKEN_PATTERN})\\.?\\s+(19\\d{2}|20\\d{2})\\b`,
    "i"
  );
  const monthYear = q.match(monthYearRx);
  if (monthYear) {
    const rawDay = monthYear[1] ? parseInt(monthYear[1], 10) : 15;
    const day = rawDay >= 1 && rawDay <= 31 ? rawDay : 15;
    const mIdx = ID_MONTH_INDEX[monthYear[2].toLowerCase()];
    const year = parseInt(monthYear[3], 10);
    if (mIdx !== undefined && !isNaN(year)) {
      return { date: new Date(Date.UTC(year, mIdx, day)), year, hasExplicitDate: true, isYearOnly: false };
    }
  }
  const yearOnly = q.match(/\b(19\d{2}|20\d{2})\b/);
  if (yearOnly) {
    const year = parseInt(yearOnly[1], 10);
    // Mid-year anchor when only a calendar year is given
    return { date: new Date(Date.UTC(year, 6, 1)), year, hasExplicitDate: true, isYearOnly: true };
  }
  return null;
}

export interface DatedOfficialStatusMilestone {
  id: string;
  matchers: RegExp[];
  excludeMatchers?: RegExp[];
  answer: string;
  aliases: string[];
  verifiedAsOf: string;
  effectiveUntil: string;
  category: string;
  source: string;
  explanation: string;
}

export const DATED_OFFICIAL_STATUS_MILESTONES: DatedOfficialStatusMilestone[] = [
  {
    id: "ikn-first-resident-president",
    matchers: [
      /\b(?:wakil\s+)?presiden\b[^?]*\b(?:pertama|ke-?1)\b[^?]*\b(?:berkantor|menjabat|tinggal|bekerja|duduk|resmi\s+berkantor|resmi\s+menjabat|memimpin\s+pemerintahan)\s+(?:(?:secara\s+)?(?:resmi|permanen|tetap|penuh)\s+)*(?:di|pada)\s+(?:istana(?:\s+garuda|\s+negara)?\s+)?(?:ikn|ibu\s+kota\s+nusantara|ibukota\s+nusantara|nusantara)\b/i,
      /\b(?:wakil\s+)?presiden\s+(?:ri\s+|republik\s+indonesia\s+|indonesia\s+)?(?:pertama|ke-?1)\s+(?:di|pada)\s+(?:ikn|ibu\s+kota\s+nusantara|ibukota\s+nusantara)\b/i,
      /\b(?:wakil\s+)?presiden\s+(?:pertama|ke-?1)\s+(?:ri\s+|indonesia\s+)?yang\s+(?:resmi\s+)?(?:berkantor|menjabat)\s+(?:(?:secara\s+)?(?:resmi|permanen|tetap|penuh)\s+)*di\s+(?:ikn|ibu\s+kota\s+nusantara|ibukota\s+nusantara|nusantara)\b/i,
    ],
    excludeMatchers: [
      /\b(?:bukan|kecuali|selain|kapan|tahun\s+berapa|nama\s+istana|arsitek|provinsi|kabupaten|luas|kunjung|mengunjungi|berkunjung|meresmikan|upacara|hut\s+ri|17\s+agustus|menggagas|mengusulkan|mencetuskan|merencanakan|menginap|rapat|sidang\s+kabinet|groundbreaking|peletakan\s+batu|membangun|kepala\s+otorita)\b/i,
    ],
    answer: "Belum ada",
    aliases: ["Belum ada", "Tidak ada"],
    verifiedAsOf: "2026-12-18",
    effectiveUntil: "2027-06-30",
    category: "PEMERINTAHAN INDONESIA",
    source: "UU No. 3/2022 jo. UU No. 21/2023 tentang Ibu Kota Negara (Keppres pemindahan ibu kota belum berlaku efektif per 2026-12-18)",
    explanation: "Belum ada presiden atau wakil presiden RI yang secara resmi menjabat/berkantor permanen di Ibu Kota Nusantara (IKN) karena Keppres pemindahan ibu kota belum berlaku efektif per 2026-12-18.",
  },
  {
    id: "ikn-official-capital-status",
    matchers: [
      /\b(?:sudah\s+adakah|apakah\s+sudah\s+ada|apakah)\b[^?]*\bibu\s*kota\s+baru\b[^?]*\b(?:resmi|menggantikan\s+jakarta)\b/i,
      /\bapakah\b[^?]*\b(?:ikn|ibu\s*kota\s+nusantara)\b[^?]*\b(?:sudah\s+)?(?:resmi\s+)?(?:menjadi|berstatus)\s+ibu\s*kota\s+(?:negara|indonesia)\b/i,
      /\b(?:apakah|sudahkah)\b[^?]*\b(?:ikn|ibu\s*kota\s+nusantara)\b[^?]*\b(?:sudah\s+)?(?:resmi\s+)?(?:berfungsi|beroperasi|ditempati|berkedudukan|menjadi|berstatus)\s+sebagai\s+ibu\s*kota\b/i,
      /\b(?:ikn|ibu\s*kota\s+nusantara)\b[^?]*\b(?:sudah\s+)?(?:ditempati|berfungsi|beroperasi)\s+sebagai\s+ibu\s*kota\b/i,
      /\b(?:sudah\s+adakah|apakah\s+sudah\s+ada)\b[^?]*\bibu\s*kota\s+negara\s+baru\b/i,
    ],
    excludeMatchers: [
      /\b(?:provinsi|kabupaten|kapan|tahun\s+berapa|nama\s+istana|arsitek|luas|kepala\s+otorita|meresmikan|upacara|groundbreaking)\b/i,
    ],
    answer: "Belum ada",
    aliases: ["Belum ada", "Tidak ada", "Belum"],
    verifiedAsOf: "2026-12-18",
    effectiveUntil: "2027-06-30",
    category: "PEMERINTAHAN INDONESIA",
    source: "UU No. 3/2022 jo. UU No. 21/2023 tentang Ibu Kota Negara (Keppres pemindahan ibu kota belum berlaku efektif per 2026-12-18)",
    explanation: "Belum ada ibu kota baru yang resmi menggantikan Jakarta karena Keppres pemindahan ibu kota ke Ibu Kota Nusantara (IKN) belum berlaku efektif per 2026-12-18.",
  },
];

export function resolveDatedOfficialStatusMilestone(
  rawQuestion: string,
  refDate: Date = getReferenceDate(),
  options?: Record<string, string> | Map<string, string>
): TemporalFactualResult | null {
  if (!rawQuestion || typeof rawQuestion !== "string") return null;
  const q = cleanQuery(rawQuestion);
  const optionsMap = options instanceof Map ? options : (options ? new Map(Object.entries(options)) : parseOptionsFromQuestion(rawQuestion));

  for (const milestone of DATED_OFFICIAL_STATUS_MILESTONES) {
    if (!milestone.verifiedAsOf || !milestone.source || !milestone.effectiveUntil) continue;
    const expiry = new Date(`${milestone.effectiveUntil}T23:59:59Z`);
    if (Number.isNaN(expiry.getTime()) || refDate > expiry) continue;
    if (milestone.excludeMatchers?.some((rx) => rx.test(q))) continue;
    if (!milestone.matchers.some((rx) => rx.test(q))) continue;

    // If the question asks about a specific future year beyond effectiveUntil, escalate instead of guessing.
    const parsedTarget = parseExplicitTargetDateFromQuery(q);
    if (parsedTarget && parsedTarget.year > expiry.getUTCFullYear()) continue;

    const formattedAnswer = matchOptionIfAvailable(milestone.answer, milestone.aliases, optionsMap);
    return {
      answer: formattedAnswer,
      explanation: `${milestone.explanation} Sumber: ${milestone.source}.`,
      category: milestone.category,
      confidence: 1.0,
    };
  }
  return null;
}

export function resolveDatedOfficialFact(
  rawQuestion: string,
  refDate: Date = getReferenceDate(),
  options?: Record<string, string> | Map<string, string>
): TemporalFactualResult | null {
  if (!rawQuestion || typeof rawQuestion !== "string") return null;
  const q = cleanQuery(rawQuestion);
  const optionsMap = options instanceof Map ? options : (options ? new Map(Object.entries(options)) : parseOptionsFromQuestion(rawQuestion));

  if (
    /\b(pertama|ke-?1|ke-?2|ke-?3|kedua|ketiga|keempat|kelima|terdahulu|mantan|sebelumnya|pernah\s+menjabat|bukan|kecuali|selain|bukanlah)\b/i.test(q)
  ) {
    return null;
  }

  // Never return an officeholder's name when the question asks for a non-person attribute or relative
  if (
    /\b(istri|suami|pasangan|anak|ayah|ibu|orang\s+tua)\b/i.test(q) ||
    (!/\b(siapa|siapakah)\b/i.test(q) &&
      /\b(lahir|kelahiran|di\s+mana|dimana|wafat|meninggal|umur|usia|tugas|wewenang|fungsi|alamat|kantor|gedung|gaji|berapa\s+lama|kapan|tanggal\s+berapa|tahun\s+berapa|partai|almamater|lulusan|pendidikan|asal\s+negara|negara\s+asal|kewarganegaraan|nama\s+lahir|nama\s+asli)\b/i.test(q))
  ) {
    return null;
  }

  const monthYearIntentRx = new RegExp(`\\b(${ID_MONTH_TOKEN_PATTERN})\\.?\\s+202\\d\\b`, "i");
  // Must express incumbent / temporal officeholder intent
  const asksIncumbentOrDated =
    /\b(saat\s+ini|sekarang|kini|hari\s+ini|terbaru|terkini|sedang\s+menjabat|menjabat\s+(?:pada|saat|sebagai)|dijabat|dipegang|periode\s+202\d)\b/i.test(q) ||
    /\b(?:terpilih|dilantik)(?:\s+(?:pada|di))?(?:\s+tahun)?\s+202\d\b/i.test(q) ||
    monthYearIntentRx.test(q) ||
    /^(?:siapa|siapakah)\b/i.test(q);
  if (!asksIncumbentOrDated) return null;

  const parsedTarget = parseExplicitTargetDateFromQuery(q);
  const refYear = refDate.getUTCFullYear();
  if (parsedTarget && parsedTarget.year > refYear) {
    // Future year beyond reference runtime year: never guess future officeholders
    return null;
  }

  let checkDate = parsedTarget ? parsedTarget.date : refDate;
  if (parsedTarget && parsedTarget.isYearOnly) {
    if (parsedTarget.year === refYear) {
      checkDate = refDate;
    } else if (/\b(?:terpilih|dilantik)\b/i.test(q)) {
      const yearEnd = new Date(Date.UTC(parsedTarget.year, 11, 31, 23, 59, 59));
      checkDate = yearEnd.getTime() > refDate.getTime() ? refDate : yearEnd;
    }
  }
  const checkYear = checkDate.getUTCFullYear();

  for (const record of DATED_STATE_OFFICIALS) {
    // Stale or undated/unsourced entries cannot override live search
    if (!record.startedAt || !record.source) continue;
    if (record.excludeMatchers?.some((rx) => rx.test(q))) continue;
    if (!record.roleMatchers.some((rx) => rx.test(q))) continue;

    // For foreign officials (e.g. UK PM), require current/recent temporal anchor
    if (record.id.startsWith("pm-uk-") && !/\b(saat\s+ini|sekarang|kini|terbaru|sedang\s+menjabat|menjabat\s+pada|2024|2025|2026)\b/i.test(q)) {
      continue;
    }

    const startDate = new Date(`${record.startedAt}T00:00:00Z`);
    if (checkDate < startDate) {
      continue;
    }
    if (record.endedAt) {
      const endDate = new Date(`${record.endedAt}T23:59:59Z`);
      if (checkDate > endDate) {
        continue;
      }
    }
    if (record.termEndYear && checkYear > record.termEndYear) {
      continue;
    }

    const formattedAnswer = matchOptionIfAvailable(record.holder, record.aliases, optionsMap);
    const tenureText = record.endedAt
      ? `menjabat ${record.startedAt} s.d. ${record.endedAt}`
      : `menjabat sejak ${record.startedAt}${record.termEndYear ? `, masa jabatan s.d. ${record.termEndYear}` : ""}`;
    return {
      answer: formattedAnswer,
      explanation: `${record.officeName} (${tenureText}) adalah ${record.holder}. Sumber: ${record.source}.`,
      category: record.category,
      confidence: 1.0,
    };
  }

  return null;
}

/**
 * Helper to match an answer against multiple choice options A through E if provided.
 */
function matchOptionIfAvailable(
  baseAnswer: string,
  aliases: string[],
  optionsMap: Map<string, string>
): string {
  if (!optionsMap || optionsMap.size === 0) {
    return baseAnswer;
  }

  const cleanAliases = aliases.map((a) => a.toLowerCase().trim());
  for (const [letter, text] of optionsMap.entries()) {
    const cleanText = text.toLowerCase().trim();
    for (const alias of cleanAliases) {
      if (cleanText === alias || cleanText.includes(alias) || alias.includes(cleanText)) {
        return `${letter}. ${text}`;
      }
    }
  }

  return baseAnswer;
}

// ============================================================================
// RELATIVE DAY OFFSET SOLVER (PATCH #19: MODULO 7 ARITHMETIC)
// ============================================================================

export interface RelativeDayResult {
  isRelativeDay: boolean;
  anchorDay?: string;
  anchorOffset?: number;
  targetOffset?: number;
  answer?: string;
  explanation?: string;
}

/**
 * Deterministic relative weekday solver using modulo 7.
 * Handles cyclical Indonesian relative days:
 * kemarin lusa (-2), kemarin (-1), hari ini (0), besok (+1), lusa (+2), tulat (+3)
 * Example:
 * - "Jika kemarin Rabu, lusa hari apa?" -> "Sabtu"
 * - "Jika hari kemarin adalah hari Rabu, hari apakah lusa?" -> "Sabtu"
 * - "Jika hari ini Senin, besok hari apa?" -> "Selasa"
 * - "3 hari setelah hari Selasa adalah hari apa?" -> "Jumat"
 */
export function solveRelativeDayOffset(question: string): RelativeDayResult | null {
  if (!question || typeof question !== "string") return null;
  const q = question.toLowerCase().trim();

  const DAY_INDEX: Record<string, number> = {
    minggu: 0, ahad: 0, sunday: 0,
    senin: 1, monday: 1,
    selasa: 2, tuesday: 2,
    rabu: 3, wednesday: 3,
    kamis: 4, thursday: 4,
    jumat: 5, "jum'at": 5, friday: 5,
    sabtu: 6, saturday: 6,
  };
  const DAYS_NAME = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  const parseOffset = (word: string): number | null => {
    const w = word.trim().toLowerCase();

    // Compound relative expressions: e.g. "3 hari setelah kemarin", "3 hari setelah lusa", "2 hari sebelum besok"
    const compoundMatch = w.match(
      /(\d+)\s+hari\s+(setelah|sesudah|sebelum|lalu)\s+(kemarin\s+lusa|kemarin\s+dulu|kemarin|hari\s+ini|sekarang|besok\s+lusa|besok|lusa)/i
    );
    if (compoundMatch) {
      const num = parseInt(compoundMatch[1], 10);
      const isPast = compoundMatch[2].includes("sebelum") || compoundMatch[2].includes("lalu");
      const delta = isPast ? -num : num;
      const baseWord = compoundMatch[3];
      let baseOffset = 0;
      if (baseWord.includes("kemarin lusa") || baseWord.includes("kemarin dulu")) baseOffset = -2;
      else if (baseWord.includes("kemarin")) baseOffset = -1;
      else if (baseWord.includes("besok lusa")) baseOffset = 2;
      else if (baseWord.includes("besok")) baseOffset = 1;
      else if (baseWord.includes("lusa")) baseOffset = 2;
      return baseOffset + delta;
    }

    if (w.includes("kemarin lusa") || w.includes("kemarin dulu") || w === "selang 2 hari lalu") return -2;
    if (w.includes("besok lusa") || w === "selang 2 hari ke depan") return 2;
    if (w.includes("kemarin")) return -1;
    if (w.includes("hari ini") || w.includes("saat ini") || w.includes("sekarang")) return 0;
    if (w.includes("lusa")) return 2;
    if (w.includes("tulat")) return 3;
    if (w.includes("tubin")) return 4;
    if (w.includes("besok")) return 1;

    const numAfter = w.match(/(\d+)\s+hari\s+(?:lagi|ke\s+depan|berikutnya|setelahnya|setelah|sesudah)/);
    if (numAfter) return parseInt(numAfter[1], 10);

    const numBefore = w.match(/(\d+)\s+hari\s+(?:lalu|yang\s+lalu|sebelumnya|sebelum)/);
    if (numBefore) return -parseInt(numBefore[1], 10);

    return null;
  };

  const mod7 = (n: number) => ((n % 7) + 7) % 7;

  // Pattern A: "[Jika|Kalau|Misal]? [AnchorWord] [adalah|itu|tuh]? [hari]? [Day], [TargetWord] [hari apa]?"
  const condPattern = /(?:jika|kalau|misal(?:kan)?|seandainya)?\s*(?:hari\s+)?(kemarin\s+lusa|kemarin\s+dulu|kemarin|hari\s+ini|saat\s+ini|sekarang|besok\s+lusa|besok|lusa)\s*(?:adalah|itu|tuh|yakni)?\s*(?:hari\s+)?([a-zA-Z]+)[\s.,;]+(?:maka\s+|hari\s+apakah\s+|hari\s+apa\s+)?(.+?)(?:\s+(?:adalah\s+)?hari\s+apa|\s+adalah|\s+hari\s+apakah)?\??$/i;
  const matchCond = q.match(condPattern);
  if (matchCond) {
    const anchorWord = matchCond[1];
    const dayWord = matchCond[2].toLowerCase();
    const targetWord = matchCond[3];

    if (DAY_INDEX[dayWord] !== undefined) {
      const anchorOffset = parseOffset(anchorWord);
      const targetOffset = parseOffset(targetWord);
      if (anchorOffset !== null && targetOffset !== null) {
        const anchorDayIdx = DAY_INDEX[dayWord];
        // currentDay = anchorDayIdx - anchorOffset
        const currentDayIdx = mod7(anchorDayIdx - anchorOffset);
        // targetDay = currentDayIdx + targetOffset
        const targetDayIdx = mod7(currentDayIdx + targetOffset);
        const ans = DAYS_NAME[targetDayIdx];
        const currentDayName = DAYS_NAME[currentDayIdx];

        return {
          isRelativeDay: true,
          anchorDay: DAYS_NAME[anchorDayIdx],
          anchorOffset,
          targetOffset,
          answer: ans,
          explanation: `Berdasarkan premis '${anchorWord} adalah ${DAYS_NAME[anchorDayIdx]}', maka hari ini adalah ${currentDayName}. Maka ${targetWord} adalah hari ${ans}.`,
        };
      }
    }
  }

  // Pattern B: "N hari setelah/sebelum hari [Day] adalah hari apa?"
  const offsetFromDayMatch = q.match(/(\d+)\s+hari\s+(setelah|sesudah|sebelum|yang\s+lalu)\s+(?:hari\s+)?([a-zA-Z]+)(?:\s+adalah\s+hari\s+apa|\s+hari\s+apa)?\??/i);
  if (offsetFromDayMatch) {
    const num = parseInt(offsetFromDayMatch[1], 10);
    const dir = offsetFromDayMatch[2].toLowerCase();
    const dayWord = offsetFromDayMatch[3].toLowerCase();
    if (DAY_INDEX[dayWord] !== undefined) {
      const isPast = dir.includes("sebelum") || dir.includes("lalu");
      const delta = isPast ? -num : num;
      const targetIdx = mod7(DAY_INDEX[dayWord] + delta);
      const ans = DAYS_NAME[targetIdx];
      return {
        isRelativeDay: true,
        anchorDay: DAYS_NAME[DAY_INDEX[dayWord]],
        answer: ans,
        explanation: `${num} hari ${dir} hari ${DAYS_NAME[DAY_INDEX[dayWord]]} adalah hari ${ans}.`,
      };
    }
  }

  // Pattern C: "Hari apakah N hari setelah/sebelum hari [Day]?"
  const reverseOffsetMatch = q.match(/hari\s+apa(?:kah)?\s+(\d+)\s+hari\s+(setelah|sesudah|sebelum|yang\s+lalu)\s+(?:hari\s+)?([a-zA-Z]+)\??/i);
  if (reverseOffsetMatch) {
    const num = parseInt(reverseOffsetMatch[1], 10);
    const dir = reverseOffsetMatch[2].toLowerCase();
    const dayWord = reverseOffsetMatch[3].toLowerCase();
    if (DAY_INDEX[dayWord] !== undefined) {
      const isPast = dir.includes("sebelum") || dir.includes("lalu");
      const delta = isPast ? -num : num;
      const targetIdx = mod7(DAY_INDEX[dayWord] + delta);
      const ans = DAYS_NAME[targetIdx];
      return {
        isRelativeDay: true,
        anchorDay: DAYS_NAME[DAY_INDEX[dayWord]],
        answer: ans,
        explanation: `${num} hari ${dir} hari ${DAYS_NAME[DAY_INDEX[dayWord]]} adalah hari ${ans}.`,
      };
    }
  }

  return null;
}

export interface IndonesianTimezoneResult {
  answer: string;
  explanation: string;
  sourceZone: "WIB" | "WITA" | "WIT";
  targetZone: "WIB" | "WITA" | "WIT";
  sourceTime: string;
  targetTime: string;
}

/**
 * Deterministic Indonesian Timezone Conversion & Offset Arithmetic (WIB, WITA, WIT)
 * Solves:
 * - "Jika di Bali (WITA) pukul 14.00, pukul berapa di Medan (WIB)?" -> "13.00 WIB"
 * - "Pukul 15.00 WITA sama dengan pukul berapa WIB?" -> "14.00 WIB"
 * - "Selisih waktu antara WIB dan WITA adalah berapa jam?" -> "1 jam"
 */
export function solveIndonesianTimezone(question: string): IndonesianTimezoneResult | null {
  if (!question || typeof question !== "string") return null;
  const q = question.toLowerCase();

  const TIMEZONE_OFFSET: Record<string, number> = {
    wib: 7,
    wita: 8,
    wit: 9,
  };

  const detectZone = (text: string): "WIB" | "WITA" | "WIT" | null => {
    if (/\bwib\b/i.test(text)) return "WIB";
    if (/\bwita\b/i.test(text)) return "WITA";
    if (/\bwit\b/i.test(text)) return "WIT";
    if (/\b(?:bali|denpasar|makassar|manado|banjarmasin|balikpapan|samarinda|palu|kendari|gorontalo|mataram|lombok|kupang|ntb|ntt|sulawesi)\b/i.test(text)) return "WITA";
    if (/\b(?:jayapura|ambon|sorong|merauke|manokwari|ternate|timika|maluku|papua)\b/i.test(text)) return "WIT";
    if (/\b(?:jakarta|medan|bandung|surabaya|semarang|yogyakarta|jogja|padang|palembang|pekanbaru|aceh|lampung|sumatera|jawa|kalbar|kalteng)\b/i.test(text)) return "WIB";
    return null;
  };

  // Check for time difference question: e.g. "selisih waktu antara WIB dan WITA"
  const diffMatch = q.match(/selisih\s+waktu\s+(?:antara\s+)?(wib|wita|wit)\s+(?:dan|dengan)\s+(wib|wita|wit)/i);
  if (diffMatch) {
    const z1 = diffMatch[1].toUpperCase() as "WIB" | "WITA" | "WIT";
    const z2 = diffMatch[2].toUpperCase() as "WIB" | "WITA" | "WIT";
    const diff = Math.abs(TIMEZONE_OFFSET[z1.toLowerCase()] - TIMEZONE_OFFSET[z2.toLowerCase()]);
    return {
      answer: `${diff} jam`,
      explanation: `Selisih waktu antara ${z1} (UTC+${TIMEZONE_OFFSET[z1.toLowerCase()]}) dan ${z2} (UTC+${TIMEZONE_OFFSET[z2.toLowerCase()]}) adalah ${diff} jam.`,
      sourceZone: z1,
      targetZone: z2,
      sourceTime: "",
      targetTime: `${diff} jam`,
    };
  }

  // Guard against elapsed travel/flight/duration arithmetic (e.g. "terbang dari Jakarta pukul 08.00 WIB selama 2 jam, tiba di Bali pukul berapa WITA?")
  if (/\b(?:ditambah|dikurangi|selama|lama\s+perjalanan|lama\s+penerbangan|perjalanan|penerbangan|kereta|pesawat|tiba|sampai|mendarat|berangkat|setelah|lagi|kemudian|lalu)\b/i.test(q)) {
    return null;
  }

  // Time conversion question:
  // e.g. "Jika di Bali (WITA) pukul 14.00, pukul berapa di Medan (WIB)?"
  const timeMatch = q.match(/(?:pukul|jam)\s*(\d{1,2})[.:](\d{2})/i) || q.match(/(\d{1,2})[.:](\d{2})\s*(?:wib|wita|wit)?/i);
  if (!timeMatch) return null;

  const hour = parseInt(timeMatch[1], 10);
  const minute = parseInt(timeMatch[2], 10);
  if (isNaN(hour) || isNaN(minute) || hour < 0 || hour > 24 || minute < 0 || minute >= 60) return null;

  // Split into clauses to identify source and target
  const parts = q.split(/,|maka|pukul berapa|jam berapa/i);
  let srcZone: "WIB" | "WITA" | "WIT" | null = null;
  let tgtZone: "WIB" | "WITA" | "WIT" | null = null;

  if (parts.length >= 2) {
    srcZone = detectZone(parts[0]);
    tgtZone = detectZone(parts.slice(1).join(" "));
  }

  if (!srcZone || !tgtZone || srcZone === tgtZone) {
    const allZones: Array<{ zone: "WIB" | "WITA" | "WIT"; pos: number }> = [];
    for (const z of ["wib", "wita", "wit"] as const) {
      const idx = q.indexOf(z);
      if (idx !== -1) {
        allZones.push({ zone: z.toUpperCase() as "WIB" | "WITA" | "WIT", pos: idx });
      }
    }
    allZones.sort((a, b) => a.pos - b.pos);
    if (allZones.length >= 2 && allZones[0].zone !== allZones[1].zone) {
      srcZone = allZones[0].zone;
      tgtZone = allZones[1].zone;
    }
  }

  if (!srcZone || !tgtZone || srcZone === tgtZone) return null;

  const srcOffset = TIMEZONE_OFFSET[srcZone.toLowerCase()];
  const tgtOffset = TIMEZONE_OFFSET[tgtZone.toLowerCase()];
  const diffHours = tgtOffset - srcOffset;
  const targetHour = (hour + diffHours + 24) % 24;

  const minStr = minute.toString().padStart(2, "0");
  const tgtHourStr = targetHour.toString().padStart(2, "0");
  const answerFormatted = `${tgtHourStr}.${minStr} ${tgtZone}`;

  return {
    answer: answerFormatted,
    explanation: `${srcZone} (UTC+${srcOffset}) ke ${tgtZone} (UTC+${tgtOffset}) memiliki selisih ${diffHours > 0 ? "+" : ""}${diffHours} jam. Pukul ${hour.toString().padStart(2, "0")}.${minStr} ${srcZone} setara dengan pukul ${answerFormatted}.`,
    sourceZone: srcZone,
    targetZone: tgtZone,
    sourceTime: `${hour.toString().padStart(2, "0")}.${minStr}`,
    targetTime: answerFormatted,
  };
}

