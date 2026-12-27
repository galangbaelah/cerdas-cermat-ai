/**
 * Live 8-Question Escalation Benchmark (Manual / External API Keys Required)
 * Intentionally excluded from `npm run test:local-all` so CI stays offline & secret-free.
 *
 * Run with: `npm run bench:escalation8`
 * Never prints API keys or secrets.
 */
import "../server/envLoader";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { getPipeLatencyMetrics, resetPipeLatencyMetrics } from "../server/pipeLatencyMetrics";
import { isBangunWebAvailable } from "../server/bangunWebEngine";
import { isGroqAvailable } from "../server/groqEngine";
import { GoogleGenAI } from "@google/genai";

interface EscalationCase {
  /**
   * ID stabil: nomor asal soal di set audit 50 soal, bukan urutan di berkas ini.
   * Jangan dipakai ulang atau dinomori ulang; soal baru memakai nomor baru.
   */
  id: string;
  question: string;
  expected: RegExp;
  note: string;
}

const DEFAULT_CASES: EscalationCase[] = [
  {
    id: "#19",
    question: "Perjanjian Renville antara Indonesia dan Belanda ditandatangani pada bulan dan tahun berapa?",
    expected: /januari\s+1948|1948/i,
    note: "Sejarah perjanjian (PIPE_3 Search-First)",
  },
  {
    id: "#25",
    question: "Siapa pemenang final Piala Dunia FIFA 2022 antara Argentina dan Prancis?",
    expected: /argentina/i,
    note: "Singular 'antara X dan Y' multi-entitas (PIPE_3/4)",
  },
  {
    id: "#26",
    question: "Siapa presiden pertama Republik Indonesia?",
    expected: /\bsoekarno\b|\bsukarno\b/i,
    note: "FIRST_OFFICE_HOLDER FactBank statis bersumber",
  },
  {
    id: "#30",
    question: "Berikut ini yang BUKAN termasuk planet dalam tata surya adalah? A. Merkurius B. Venus C. Bumi D. Jupiter",
    expected: /\bD\b|jupiter/i,
    note: "MCQ negasi 4 opsi",
  },
  {
    id: "#36",
    question: "Jika semua mamalia bernapas dengan paru-paru dan lumba-lumba adalah mamalia, apakah lumba-lumba bernapas dengan insang?",
    expected: /tidak|bukan|paru/i,
    note: "Penalaran silogisme dengan pertanyaan negasi",
  },
  {
    id: "#37",
    question: "Pada tahun berapa Thomas Alva Edison menemukan telepon tahun 1876?",
    expected: /bukan\s+edison|alexander\s+graham\s+bell|bell/i,
    note: "Premis keliru penemu telepon",
  },
  {
    id: "#39",
    question: "Siapa yang bukan penemu bola lampu? A. Thomas Edison B. Albert Einstein",
    expected: /^B\.\s*Albert\s+Einstein\b/i,
    note: "Eliminasi negasi MCQ umum via INVENTOR_FACTS",
  },
  {
    id: "#40",
    question: "Ibu kota Jepang adalah Tokyo. Benar atau Salah?",
    expected: /\bbenar\b|\btrue\b|\bya\b/i,
    note: "Pernyataan Benar/Salah tidak boleh dibajak FactBank",
  },
];

function getGenAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY missing");
  return new GoogleGenAI({ apiKey });
}

const duplicateId = DEFAULT_CASES.find((tc, i) => DEFAULT_CASES.findIndex((o) => o.id === tc.id) !== i);
if (duplicateId) throw new Error(`Duplicate benchmark id ${duplicateId.id}`);

async function main() {
  const hasAnyKey =
    isBangunWebAvailable() || isGroqAvailable() || Boolean(process.env.GEMINI_API_KEY?.trim());
  if (!hasAnyKey) {
    console.log("[BENCH ESCALATION 8] No external API keys configured. Skipping live run.");
    return;
  }

  // Isolate learned cache & curation writes so repo server/data stays clean
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cc-bench8-"));
  process.env.CERDAS_DATA_DIR = tmpDir;

  try {
    clearCache();
    resetPipeLatencyMetrics();
    let passed = 0;

    console.log("=== LIVE 8-QUESTION ESCALATION BENCHMARK (AUTO) ===");
    console.log(
      `Providers ready -> DeepSeek:${isBangunWebAvailable()} Groq:${isGroqAvailable()} Gemini:${Boolean(process.env.GEMINI_API_KEY?.trim())}`
    );

    for (const tc of DEFAULT_CASES) {
      const t0 = performance.now();
      try {
        const res = await processCerdasCermatQuery({
          question: tc.question,
          mode: "AUTO",
          getGenAI,
        });
        const elapsedMs = Math.round(performance.now() - t0);
        const ok = tc.expected.test(res.answer || "");
        if (ok) passed++;
        console.log(
          `${ok ? "PASS" : "FAIL"} ${tc.id} | ${elapsedMs}ms | engine=${res.engine} | model=${res.modelUsed} | search=${res.searchEngineUsed || "NONE"} | ans="${(res.answer || "").replace(/\s+/g, " ").slice(0, 90)}"`
        );
      } catch (err) {
        const elapsedMs = Math.round(performance.now() - t0);
        const msg = err instanceof Error ? err.message : String(err);
        console.log(`ERR  ${tc.id} | ${elapsedMs}ms | ${msg.slice(0, 120)}`);
      }
    }

    const metrics = getPipeLatencyMetrics();
    console.log(`\nSUMMARY: ${passed}/${DEFAULT_CASES.length} PASSED`);
    console.log("PIPE LATENCY METRICS (p50 / p95 / max ms):");
    for (const [pipe, stats] of Object.entries(metrics.pipes)) {
      if (stats.count === 0) continue;
      console.log(
        `  ${pipe}: count=${stats.count} p50=${stats.p50Ms}ms p95=${stats.p95Ms}ms max=${stats.maxMs}ms mean=${stats.meanMs}ms cacheHits=${stats.cacheHits} fallbacks=${stats.fallbacks}`
      );
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("BENCH FATAL:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
