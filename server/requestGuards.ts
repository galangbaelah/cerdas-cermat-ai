/**
 * Request guards for expensive AI endpoints: input validation, simulation-flag
 * gating, and a small in-memory rate limiter. Kept dependency-free and pure
 * enough to unit-test without booting Express.
 */

export const MAX_QUESTION_CHARS = 4000;
export const MAX_IMAGE_BASE64_CHARS = 12 * 1024 * 1024; // ~9 MB decoded

export const ALLOWED_MODES = new Set([
  "AUTO",
  "NORMAL",
  "PILIHAN GANDA",
  "MATEMATIKA",
  "TEBAK-TEBAKAN",
  "SOAL GAMBAR",
  "TEBAK LIRIK",
  "TEBAK LOGO",
  "LOKAL KETAT",
]);

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/** Simulation flags are a dev/test affordance; never honor them in production. */
export function simulationFlagsAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV !== "production";
}

export interface ValidatedQueryInput {
  mode: string;
  simulateGroqError: boolean;
  simulateApiFailure: boolean;
  simulatedDate?: string;
  sessionId: string;
  /** Last client-side turns (incl. instant browser answers) for context sync. */
  clientTurns: Array<{ question: string; answer: string }>;
  /** Pillar 3: Answer-Only First ultra-short token budget for minimum LLM latency. */
  fastAnswerOnly: boolean;
}

export type QueryInputValidation =
  | { ok: true; value: ValidatedQueryInput }
  | { ok: false; error: string };

const BASE64_RE = /^[A-Za-z0-9+/=_-]+$/;

export function validateQueryInput(
  rawBody: unknown,
  image: { mimeType: string; data: string } | null,
  env: NodeJS.ProcessEnv = process.env
): QueryInputValidation {
  const body = (rawBody && typeof rawBody === "object" ? rawBody : {}) as Record<string, unknown>;
  const question = typeof body.question === "string" ? body.question : "";
  if (question.length > MAX_QUESTION_CHARS) {
    return { ok: false, error: `Pertanyaan terlalu panjang (maks ${MAX_QUESTION_CHARS} karakter).` };
  }

  const rawMode = typeof body.mode === "string" && body.mode.trim() ? body.mode.trim().toUpperCase() : "AUTO";
  if (!ALLOWED_MODES.has(rawMode)) {
    return { ok: false, error: "Mode tidak dikenal." };
  }

  if (image) {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(image.mimeType.toLowerCase())) {
      return { ok: false, error: "Format gambar tidak didukung (JPEG, PNG, WebP, atau GIF)." };
    }
    if (!image.data || image.data.length > MAX_IMAGE_BASE64_CHARS) {
      return { ok: false, error: "Gambar terlalu besar." };
    }
    if (!BASE64_RE.test(image.data.replace(/\s/g, ""))) {
      return { ok: false, error: "Data gambar tidak valid." };
    }
  }

  const simAllowed = simulationFlagsAllowed(env);
  const rawSession = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  // Bound session ids so clients cannot grow server-side session maps with
  // arbitrary huge keys; fall back to the shared default when absent/invalid.
  const sessionId = /^[A-Za-z0-9_-]{8,128}$/.test(rawSession) ? rawSession : "default";

  // Bounded client turn sync: at most 4 recent Q/A pairs, each truncated.
  // Anything malformed is dropped, never an error — context sync is a
  // best-effort hint, not part of the question contract.
  const clientTurns: Array<{ question: string; answer: string }> = Array.isArray(body.clientTurns)
    ? body.clientTurns
        .filter((t: unknown): t is { question: string; answer: string } => {
          const turn = t as { question?: unknown; answer?: unknown } | null | undefined;
          return typeof turn?.question === "string" && typeof turn.answer === "string";
        })
        .map((t) => ({
          question: t.question.trim().slice(0, 500),
          answer: t.answer.trim().slice(0, 300),
        }))
        .filter((t) => t.question.length > 0 && t.answer.length > 0)
        .slice(-4)
    : [];

  return {
    ok: true,
    value: {
      mode: rawMode,
      simulateGroqError: simAllowed && Boolean(body.simulateGroqError),
      simulateApiFailure: simAllowed && Boolean(body.simulateApiFailure),
      simulatedDate: simAllowed && body.simulatedDate ? String(body.simulatedDate) : undefined,
      sessionId,
      clientTurns,
      fastAnswerOnly: Boolean(body.fastAnswerOnly),
    },
  };
}

/** Per-route budgets: generous for live quiz use, bounded against abuse/loops. */
export function expensiveRouteBudget(path: string): number | null {
  if (path.endsWith("/errors/analyze") || path.endsWith("/errors/diagnose")) return 10;
  if (path.endsWith("/duel") || path.endsWith("/deepseek-only") || path.includes("/benchmark/")) return 30;
  if (path.endsWith("/answer") || path.endsWith("/stream") || path.endsWith("/verify")) return 120;
  return null;
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterMs: number;
}

export class FixedWindowRateLimiter {
  private buckets = new Map<string, { windowStart: number; count: number }>();

  constructor(
    private windowMs = 60_000,
    private maxKeys = 5000
  ) {}

  check(key: string, limit: number, now = Date.now()): RateLimitDecision {
    const bucket = this.buckets.get(key);
    if (!bucket || now - bucket.windowStart >= this.windowMs) {
      if (this.buckets.size >= this.maxKeys) this.prune(now);
      this.buckets.set(key, { windowStart: now, count: 1 });
      return { allowed: true, retryAfterMs: 0 };
    }
    if (bucket.count >= limit) {
      return { allowed: false, retryAfterMs: this.windowMs - (now - bucket.windowStart) };
    }
    bucket.count += 1;
    return { allowed: true, retryAfterMs: 0 };
  }

  private prune(now: number): void {
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.windowStart >= this.windowMs) this.buckets.delete(key);
    }
    // Still full of live keys: drop oldest-inserted to stay bounded.
    while (this.buckets.size >= this.maxKeys) {
      const first = this.buckets.keys().next().value;
      if (first === undefined) break;
      this.buckets.delete(first);
    }
  }
}

const sharedLimiter = new FixedWindowRateLimiter();

/** Express middleware: rate-limit expensive AI routes per client IP + route. */
export function expensiveRateLimit(req: any, res: any, next: any): void {
  const path = String(req.path || req.url || "");
  const budget = expensiveRouteBudget(path);
  if (budget === null || req.method !== "POST") {
    next();
    return;
  }
  const ip = String(req.ip || req.socket?.remoteAddress || "unknown");
  const decision = sharedLimiter.check(`${ip}:${path}`, budget);
  if (!decision.allowed) {
    res.setHeader("Retry-After", String(Math.ceil(decision.retryAfterMs / 1000)));
    res.status(429).json({
      success: false,
      errorType: "RATE_LIMITED",
      error: "Terlalu banyak permintaan. Coba lagi sebentar lagi.",
    });
    return;
  }
  next();
}
