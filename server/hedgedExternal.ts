/**
 * v1.4.43 — Hedged fallback + validator jawaban eksternal.
 *
 * Masalah ekor (benchmark v1.4.41): DeepSeek median UI 2.670ms, p90 3.968ms;
 * 5 jawaban fallback Groq berklaster 5.226–5.333ms karena membayar cap
 * timeout DeepSeek (4.200ms) DULU baru Groq (~1.000ms) berurutan.
 * p95 total 5.238ms melewati batas Tahap 4 (5.000ms).
 *
 * Hedging: Groq mulai paralel sesudah ambang 2.400ms dari awal panggilan
 * DeepSeek (di bawah median UI, di atas mayoritas jawaban cepat provider).
 * Jawaban pertama yang LOLOS validator menang; yang kalah dibatalkan via
 * AbortSignal. Prioritas AUTO tidak berubah: DeepSeek tetap utama dan
 * menang bila menjawab sah sebelum hedge selesai. Rollback: CERDAS_HEDGE_MS=0.
 *
 * Token: hedge yang kalah dibatalkan (Groq bukan billed BangunWeb);
 * DeepSeek yang kalah mungkin tetap billed router walau dibatalkan —
 * itu biaya yang sama seperti bila ditunggu sampai selesai, bukan dobel.
 * Risiko ekstra hanya kuota Groq pada ~seperempat soal eksternal lambat.
 *
 * Validator deterministik (skill validasi-jawaban-eksternal-dan-hedging):
 * soal dua slot tidak boleh dijawab satu slot; jawaban temporal volatile
 * harus cocok fact bank bersumber bila fact bank punya jawabannya.
 * Tanpa expected temporal (fact bank abstain) validator tidak mengarang.
 */

export interface ExternalValidation {
  valid: boolean;
  reason?: string;
}

const VOLATILE_TEMPORAL = /\b(saat ini|sekarang|kini|terbaru|terkini|hari ini|tahun ini)\b/i;

/** Jumlah slot jawaban wajib yang terbaca yakin dari pertanyaan (1 atau 2). */
export function requiredAnswerSlots(question: string): number {
  const q = ` ${question.toLowerCase()} `;
  if (/\bdua\s+(hewan|negara|kota|bahasa|benua|contoh|nama|jenis|organ|planet|tokoh|sungai|gunung|pulau|provinsi|mata uang|ibu kota)\b/.test(q)) return 2;
  if (/\bapa saja\b/.test(q)) return 2;
  if (/\bmasing-masing\b/.test(q)) return 2;
  if (/\bsebutkan\s+(?:2|dua)\b/.test(q)) return 2;
  // Soal tunggal yang menyebut dua pihak dengan "antara X dan Y"
  // (mis. "Siapa pemenang final Piala Dunia 2022 antara Argentina dan Prancis?"
  // atau "Kapan perang antara Pangeran Diponegoro dan Belanda dimulai?").
  const isSingularBetweenQuery =
    /\bantara\b[^?]*\bdan\b/.test(q) &&
    !/\b(?:ibu\s*kota|mata\s*uang|bahasa\s+resmi|penemu|pencipta)\b/.test(q);
  if (isSingularBetweenQuery) return 1;
  // Dua entitas proper bergabung "dan": "bahasa resmi Jepang dan Korea Selatan"
  const proper = question.match(/\b[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*/g) || [];
  if (/\bdan\b/i.test(question) && proper.length >= 2) return 2;
  return 1;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

export function validateExternalAnswer(
  question: string,
  answer: string,
  options?: { expectedTemporalAnswer?: string | null }
): ExternalValidation {
  const ans = (answer || "").trim();
  if (!ans) return { valid: false, reason: "empty_answer" };
  if (/^tidak\s+pasti$/i.test(ans)) return { valid: true };

  if (requiredAnswerSlots(question) >= 2) {
    const hasSeparator = /\bdan\b|,|;|&|\+|\//i.test(ans);
    if (!hasSeparator) return { valid: false, reason: "multi_entity_incomplete" };
  }

  const expected = options?.expectedTemporalAnswer?.trim();
  if (expected && VOLATILE_TEMPORAL.test(question)) {
    const a = normalize(ans);
    const e = normalize(expected);
    if (a !== e && !a.includes(e) && !e.includes(a)) {
      return { valid: false, reason: "temporal_stale_vs_fact_bank" };
    }
  }
  return { valid: true };
}

/** Ambang hedge ms; v1.4.43 default MATI (benchmark v1.4.43: hedging
 * memicu ERROR/429 dan menghabiskan slot fallback). Env eksplisit >0
 * menyalakan lagi untuk eksperimen terukur. */
export function hedgeDelayMs(env: Record<string, string | undefined> = process.env): number {
  const raw = env.CERDAS_HEDGE_MS;
  if (raw === undefined) return 0;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(6000, Math.round(n));
}

/** Deadline panggilan eksternal utama v1.4.43: ±6 detik. Ekor jawaban
 * benar v1.4.41 sampai 5.333ms tidak boleh terpotong deadline ±3,5 detik. */
export function externalDeadlineMs(): number { return 6000; }

interface HedgeMetrics {
  races: number;
  hedgesStarted: number;
  hedgeWins: number;
  primaryWinsAfterHedge: number;
  validatorRejects: number;
}
const metrics: HedgeMetrics = { races: 0, hedgesStarted: 0, hedgeWins: 0, primaryWinsAfterHedge: 0, validatorRejects: 0 };
export function getHedgeMetrics(): HedgeMetrics { return { ...metrics }; }
export function resetHedgeMetrics(): void {
  metrics.races = 0; metrics.hedgesStarted = 0; metrics.hedgeWins = 0;
  metrics.primaryWinsAfterHedge = 0; metrics.validatorRejects = 0;
}

export interface HedgeResult<T> {
  winner: "primary" | "hedge";
  value: T;
  hedged: boolean;
}

/**
 * Race primary vs hedge tertunda. Factory menerima AbortSignal untuk
 * membatalkan yang kalah. Resolve yang gagal validator diperlakukan
 * sebagai kegagalan jalur itu; jalur lain masih bisa menang.
 * Primary gagal sebelum hedge mulai -> reject (caller fallback biasa,
 * hedge tidak dipaksa mulai lebih awal dari ambang).
 */
export function raceHedged<T>(options: {
  primary: (signal: AbortSignal) => Promise<T>;
  hedge: (signal: AbortSignal) => Promise<T>;
  hedgeAfterMs: number;
  validate?: (value: T) => ExternalValidation;
}): Promise<HedgeResult<T>> {
  const { primary, hedge, hedgeAfterMs, validate } = options;
  metrics.races++;
  return new Promise<HedgeResult<T>>((resolve, reject) => {
    const primaryCtl = new AbortController();
    const hedgeCtl = new AbortController();
    let settled = false;
    let hedgeStarted = false;
    let primaryFailed: unknown = null;
    let hedgeFailed: unknown = null;

    const finish = (winner: "primary" | "hedge", value: T) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (winner === "hedge") { metrics.hedgeWins++; primaryCtl.abort(); }
      else {
        if (hedgeStarted) { metrics.primaryWinsAfterHedge++; hedgeCtl.abort(); }
      }
      resolve({ winner, value, hedged: hedgeStarted });
    };
    const fail = (which: "primary" | "hedge", err: unknown) => {
      if (settled) return;
      if (which === "primary") primaryFailed = err; else hedgeFailed = err;
      if (!hedgeStarted) {
        // Primary gagal sebelum ambang: jangan tunggu timer.
        settled = true;
        clearTimeout(timer);
        reject(err);
        return;
      }
      if (primaryFailed !== null && hedgeFailed !== null) {
        settled = true;
        reject(primaryFailed);
      }
    };
    const check = (which: "primary" | "hedge") => (value: T) => {
      if (validate) {
        const v = validate(value);
        if (!v.valid) {
          metrics.validatorRejects++;
          fail(which, new Error(`external_validator_reject:${v.reason || "invalid"}`));
          return;
        }
      }
      finish(which, value);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      hedgeStarted = true;
      metrics.hedgesStarted++;
      hedge(hedgeCtl.signal).then(check("hedge"), (e) => fail("hedge", e));
    }, Math.max(0, hedgeAfterMs));
    if (typeof timer.unref === "function") timer.unref();

    primary(primaryCtl.signal).then(check("primary"), (e) => fail("primary", e));
  });
}
