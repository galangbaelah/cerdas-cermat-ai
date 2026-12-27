/**
 * Benchmark korpus baku lokal: `npm run bench:canonical`
 *
 * Offline dan tanpa API key. Tiap soal diuji di dua jalur produksi:
 *   client = tryInstantClientSolve (0 ms), server = processCerdasCermatQuery localOnly.
 *
 * PASS = jawaban benar, atau abstain untuk soal `expect: "escalate"`.
 * MISS = abstain untuk soal yang punya jawaban (diteruskan ke AI, bukan salah).
 * FAIL = jawaban lokal salah, atau menjawab soal yang wajib dieskalasi.
 *
 * `local` di korpus mencatat jalur yang sudah PASS. Exit 1 bila ada FAIL atau
 * jalur yang tercatat tidak lagi PASS. ID permanen: jangan dinomori ulang.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { ensureLazyClientBanksLoaded, tryInstantClientSolve } from "../src/utils/instantClientSolver";

type Path = "client" | "server";
type Status = "PASS" | "FAIL" | "MISS";

export interface CanonicalCase {
  id: string;
  category: string;
  question: string;
  accept?: string[];
  expect?: "escalate";
  local?: Path[];
}

export interface CanonicalResult {
  item: CanonicalCase;
  answers: Record<Path, string | null>;
  status: Record<Path, Status>;
  ms: Record<Path, number>;
}

export function loadCanonicalCorpus(): CanonicalCase[] {
  return JSON.parse(readFileSync(path.resolve("tests/data/canonicalCorpusV1.json"), "utf8")) as CanonicalCase[];
}

/** Samakan huruf opsi, spasi, "Rp", pemisah ribuan, dan koma desimal. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/^[a-h]\.\s+/, "")
    .replace(/\brp\.?\s*/g, "")
    .replace(/(\d)\.(?=\d{3}(?:\D|$))/g, "$1")
    .replace(/(\d),(?=\d)/g, "$1.")
    .replace(/\bmeter\b/g, "m")
    .replace(/(\d)\s+(?=[a-z°%])/g, "$1")
    .replace(/\s*:\s*/g, ":")
    .replace(/[.\s]+$/, "")
    .trim();
}

export function isAcceptedAnswer(answer: string, accept: readonly string[]): boolean {
  const actual = normalize(answer);
  return accept.some((raw) => {
    const wanted = normalize(raw);
    if (actual === wanted) return true;
    // Jawaban berangka harus persis; jawaban nama boleh lebih lengkap ("Ir. Soekarno").
    if (/^\d/.test(wanted) || wanted.length < 3) return false;
    return ` ${actual.replace(/[^\p{L}\p{N}]+/gu, " ")} `.includes(` ${wanted.replace(/[^\p{L}\p{N}]+/gu, " ")} `);
  });
}

function grade(item: CanonicalCase, answer: string | null): Status {
  if (item.expect === "escalate") return answer === null ? "PASS" : "FAIL";
  if (answer === null) return "MISS";
  return isAcceptedAnswer(answer, item.accept ?? []) ? "PASS" : "FAIL";
}

/** "TIDAK PASTI" adalah abstain yang sah, sama seperti tidak ada jawaban lokal. */
function asLocalAnswer(answer: string | null | undefined): string | null {
  const text = (answer ?? "").trim();
  return !text || /^tidak\s+pasti\b/i.test(text) ? null : text;
}

async function timed<T>(run: () => T | Promise<T>): Promise<[T, number]> {
  const start = performance.now();
  const value = await run();
  return [value, performance.now() - start];
}

export async function runCanonicalCorpus(corpus = loadCanonicalCorpus()): Promise<CanonicalResult[]> {
  await ensureLazyClientBanksLoaded();
  const results: CanonicalResult[] = [];
  const { log, warn } = console;
  console.log = () => {};
  console.warn = () => {};
  try {
    for (const item of corpus) {
      clearCache();
      const [client, clientMs] = await timed(() => tryInstantClientSolve(item.question, "AUTO"));
      const [server, serverMs] = await timed(() =>
        processCerdasCermatQuery({ question: item.question, mode: "AUTO", localOnly: true })
      );
      const answers = { client: asLocalAnswer(client?.answer), server: asLocalAnswer(server.answer) };
      results.push({
        item,
        answers,
        status: { client: grade(item, answers.client), server: grade(item, answers.server) },
        ms: { client: clientMs, server: serverMs },
      });
    }
  } finally {
    console.log = log;
    console.warn = warn;
  }
  return results;
}

/** Soal yang salah, atau yang dulu PASS di suatu jalur dan sekarang tidak. */
export function findRegressions(results: CanonicalResult[]): string[] {
  return results.flatMap(({ item, answers, status }) =>
    (["client", "server"] as const)
      .filter((p) => status[p] === "FAIL" || (item.local?.includes(p) && status[p] !== "PASS"))
      .map((p) => `${item.id} [${p}] ${status[p]}: "${item.question}" -> ${answers[p] ?? "(abstain)"}`)
  );
}

function percentile(values: number[], p: number): string {
  const sorted = [...values].sort((a, b) => a - b);
  return `${sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)].toFixed(2)} ms`;
}

async function main(): Promise<void> {
  const corpus = loadCanonicalCorpus();
  await runCanonicalCorpus(corpus.slice(0, 20)); // pemanasan, tidak dihitung
  const results = await runCanonicalCorpus(corpus);

  const tally = (rows: CanonicalResult[], p: Path) => {
    const n = (s: Status) => String(rows.filter((r) => r.status[p] === s).length).padStart(4);
    return `${n("PASS")} ${n("FAIL")} ${n("MISS")}`;
  };
  const line = (label: string, rows: CanonicalResult[]) =>
    console.log(`${label.padEnd(28)}${String(rows.length).padStart(4)} | ${tally(rows, "client")} | ${tally(rows, "server")}`);

  console.log(`KORPUS BAKU V1: ${corpus.length} soal`);
  console.log(`${"".padEnd(32)} | client (0 ms)  | server (localOnly)`);
  console.log(`${"Kategori".padEnd(28)}soal | PASS FAIL MISS | PASS FAIL MISS`);
  for (const category of new Set(corpus.map((c) => c.category))) {
    line(category, results.filter((r) => r.item.category === category));
  }
  line("TOTAL", results);
  for (const p of ["client", "server"] as const) {
    const ms = results.map((r) => r.ms[p]);
    console.log(`Latensi ${p}: p50 ${percentile(ms, 50)}, p95 ${percentile(ms, 95)}`);
  }

  if (process.argv.includes("--verbose")) {
    for (const { item, answers, status } of results) {
      if (status.client === "PASS" && status.server === "PASS") continue;
      console.log(`${item.id} client=${status.client} (${answers.client}) server=${status.server} (${answers.server}) | ${item.question}`);
    }
  }

  const regressions = findRegressions(results);
  if (regressions.length > 0) {
    console.error(`\n${regressions.length} REGRESI/SALAH:\n${regressions.join("\n")}`);
    process.exit(1);
  }
  console.log("\nTidak ada jawaban salah dan tidak ada regresi.");
  process.exit(0);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) void main();
