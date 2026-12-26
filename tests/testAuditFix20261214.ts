/**
 * Audit-fix regression tests (2026-12-14): request guards, rate limiting,
 * simulation-flag gating, env loader hygiene, full image cache hash.
 * Pure local — no paid API calls.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  validateQueryInput,
  simulationFlagsAllowed,
  expensiveRouteBudget,
  FixedWindowRateLimiter,
  MAX_QUESTION_CHARS,
} from "../server/requestGuards";
import { buildSemanticCacheKey } from "../server/semanticCache";

const here = path.dirname(fileURLToPath(import.meta.url));
let passed = 0;
let failed = 0;
function check(name: string, cond: boolean) {
  if (cond) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}`); }
}

// envLoader must never harvest other processes' environments
const envLoaderSrc = fs.readFileSync(path.resolve("server/envLoader.ts"), "utf8");
check("envLoader tidak membaca /proc", !envLoaderSrc.includes("/proc/") && !envLoaderSrc.includes("readFileSync"));

// simulation flags
check("simulasi dilarang di production", simulationFlagsAllowed({ NODE_ENV: "production" } as any) === false);
check("simulasi boleh di development", simulationFlagsAllowed({ NODE_ENV: "development" } as any) === true);
const prodSim = validateQueryInput(
  { question: "halo?", simulateGroqError: true, simulatedDate: "2030-01-01" },
  null,
  { NODE_ENV: "production" } as any
);
check("flag simulasi diabaikan di production", prodSim.ok && prodSim.value.simulateGroqError === false && prodSim.value.simulatedDate === undefined);

// validation
check("pertanyaan kepanjangan ditolak", !validateQueryInput({ question: "x".repeat(MAX_QUESTION_CHARS + 1) }, null).ok);
check("mode tak dikenal ditolak", !validateQueryInput({ question: "halo?", mode: "HACK" }, null).ok);
check("mode valid diterima + dinormalisasi", (() => { const v = validateQueryInput({ question: "halo?", mode: "matematika" }, null); return v.ok && v.value.mode === "MATEMATIKA"; })());
check("mime gambar tak didukung ditolak", !validateQueryInput({ question: "" }, { mimeType: "application/pdf", data: "AAAA" }).ok);
check("base64 gambar invalid ditolak", !validateQueryInput({ question: "" }, { mimeType: "image/png", data: "!!!bukan-base64!!!" }).ok);
check("gambar valid diterima", validateQueryInput({ question: "" }, { mimeType: "image/png", data: "aGVsbG8=" }).ok);
check("sessionId valid dipertahankan", (() => { const v = validateQueryInput({ question: "halo?", sessionId: "tab-abc_123456" }, null); return v.ok && v.value.sessionId === "tab-abc_123456"; })());
check("sessionId aneh jatuh ke default", (() => { const v = validateQueryInput({ question: "halo?", sessionId: "../../etc" }, null); return v.ok && v.value.sessionId === "default"; })());

// rate limiter
check("budget answer ada", expensiveRouteBudget("/api/cerdas-cermat/answer") === 120);
check("budget duel lebih ketat", (expensiveRouteBudget("/api/cerdas-cermat/duel") ?? 999) < 120);
check("route murah tidak dibatasi", expensiveRouteBudget("/api/cerdas-cermat/errors") === null);
const limiter = new FixedWindowRateLimiter(60_000);
let allowed = 0;
for (let i = 0; i < 5; i++) if (limiter.check("1.2.3.4:/answer", 3, 1000).allowed) allowed++;
check("rate limiter memotong di batas", allowed === 3);
check("jendela baru mengizinkan lagi", limiter.check("1.2.3.4:/answer", 3, 1000 + 60_001).allowed);

// image cache key hashes the FULL image, not just the first 10k chars
const prefix = "A".repeat(10000);
const key1 = buildSemanticCacheKey({ mode: "AUTO", question: "", image: { mimeType: "image/png", data: prefix + "BBBB" } });
const key2 = buildSemanticCacheKey({ mode: "AUTO", question: "", image: { mimeType: "image/png", data: prefix + "CCCC" } });
check("gambar beda ekor -> kunci cache beda", key1 !== key2);
const key3 = buildSemanticCacheKey({ mode: "AUTO", question: "", image: { mimeType: "image/png", data: prefix + "BBBB" } });
check("gambar sama -> kunci cache sama", key1 === key3);

console.log(`\n${passed}/${passed + failed} PASS`);
if (failed > 0) process.exit(1);
