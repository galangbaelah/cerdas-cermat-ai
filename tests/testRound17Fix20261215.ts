/**
 * Round17 (2026-12-15): π parser, binary-candidate gate, fraction comparison,
 * AbortSignal forwarding, BangunWeb token ledger. Pure-local, no paid calls
 * (fetchImpl mocks only).
 */
import { readFileSync } from "fs";
import { solveSmartLocalSolvers, parseExplicitPi, solveFractionComparison } from "../src/utils/smartLocalSolvers";
import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import { extractBinaryComparisonCandidates, binaryGateRejects } from "../server/quizUtils";
import { solveComparisonQuery } from "../server/deepReasoningGraph";
import { queryBangunWebDeepSeek, getBangunWebTokenLedger, clearBangunWebTokenLedger } from "../server/bangunWebEngine";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";

let pass = 0, fail = 0;
function check(name: string, got: unknown, want: unknown) {
  if (got === want) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
}
const smart = (q: string) => solveSmartLocalSolvers(q)?.answer ?? null;

// 1) π explicit in varied phrasings (regression + held-out variations)
check("pi sama dengan 22/7 r7", smart("Lingkaran berjari-jari 7 cm memiliki luas berapa? Gunakan pi sama dengan 22/7."), "154 cm²");
check("π=22/7 r14", smart("Luas lingkaran berjari-jari 14 cm dengan π=22/7 adalah berapa?"), "616 cm²");
check("gunakan π 22/7 keliling d21", smart("Keliling lingkaran berdiameter 21 cm, gunakan π 22/7, berapa?"), "66 cm");
check("pi adalah 3,14 r10", smart("Luas lingkaran berjari-jari 10 cm jika pi adalah 3,14 berapa?"), "314 cm²");
check("π ≈ 3,1416 parse", parseExplicitPi("π ≈ 3,1416"), 3.1416);
check("tanpa pi eksplisit r7 tetap 154", smart("Luas lingkaran berjari-jari 7 cm berapa?"), "154 cm²");
check("pi eksplisit tak terparse menolak", parseExplicitPi("gunakan pi dari 355/113 ya"), "unparsed");
check("browser pi sama dengan", solveBrowserWordMath("Lingkaran berjari-jari 7 cm luasnya berapa? pi sama dengan 22/7")?.answer ?? null, "154 cm²");

// 2) Binary candidate gate
check("kandidat Argentina/Kazakhstan", JSON.stringify(extractBinaryComparisonCandidates("Antara Argentina dan Kazakhstan, negara mana yang wilayahnya lebih luas?")), JSON.stringify(["Argentina", "Kazakhstan"]));
check("gate menolak Rusia", binaryGateRejects("Antara Argentina dan Kazakhstan, negara mana yang wilayahnya lebih luas?", "Rusia (~17,1 juta km²)"), true);
check("gate menerima Argentina", binaryGateRejects("Antara Argentina dan Kazakhstan, negara mana yang wilayahnya lebih luas?", "Argentina"), false);
check("gate variasi nama", binaryGateRejects("Antara Brasil dan Peru, mana yang lebih luas?", "Rusia"), true);
check("bukan biner -> tidak menolak", binaryGateRejects("Negara apa yang terluas di dunia?", "Rusia"), false);
check("comparison Argentina/Kazakhstan kini lokal Argentina (round18 bank luas)", solveComparisonQuery("Antara Argentina dan Kazakhstan, negara mana yang wilayahnya lebih luas?")?.answer ?? null, "Argentina");
check("superlatif umum tetap Rusia", solveComparisonQuery("Negara apa yang wilayahnya terluas di dunia?")?.answer ?? null, "Rusia (~17,1 juta km²)");

// 3) Fraction comparison cross-multiply + traps
check("7/8 vs 8/9 lebih besar", smart("Antara 7/8 dan 8/9, mana yang nilainya lebih besar?"), "8/9");
check("7/8 vs 8/9 lebih kecil", smart("Antara 7/8 dan 8/9, mana yang nilainya lebih kecil?"), "7/8");
check("variasi 5/6 vs 7/9", smart("Mana yang lebih besar, 5/6 atau 7/9?"), "5/6");
check("variasi terbalik 7/9 vs 5/6", smart("Mana yang lebih besar, 7/9 atau 5/6?"), "5/6");
check("sama besar 2/4 vs 3/6", smart("Antara 2/4 dan 3/6 mana yang lebih besar?"), "Sama besar");
check("tanpa kata perbandingan menolak", solveFractionComparison("Hitung 7/8 + 8/9", "hitung 7/8 + 8/9"), null);
check("geometri pi bukan operand", solveFractionComparison("Luas lingkaran pi 22/7 r 7", "luas lingkaran pi 22/7 r 7"), null);

// 4+5) AbortSignal + token ledger via mock fetch
async function main() {
  clearBangunWebTokenLedger();
  let fetchCalls = 0;
  const mockFetch = async () => {
    fetchCalls++;
    return new Response(JSON.stringify({
      model: "deepseek-v4-flash",
      choices: [{ message: { content: JSON.stringify({ answer: "Canberra", category: "FAKTUAL", confidence: 99, explanation: "" }) } }],
      usage: { prompt_tokens: 800, completion_tokens: 20, total_tokens: 820 },
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const ok = await queryBangunWebDeepSeek({ question: "Ibu kota Australia?", fetchImpl: mockFetch as any, overrideApiKey: "test", requestId: "req-test-1" });
  check("mock DS sukses", ok.success, true);
  const ledger1 = getBangunWebTokenLedger();
  check("ledger 1 entri", ledger1.length, 1);
  check("ledger token total", ledger1[0]?.totalTokens, 820);
  check("ledger requestId", ledger1[0]?.requestId, "req-test-1");
  check("ledger tanpa isi soal", JSON.stringify(ledger1).includes("Australia"), false);

  const ac = new AbortController(); ac.abort();
  const aborted = await queryBangunWebDeepSeek({ question: "Ibu kota Australia?", fetchImpl: mockFetch as any, overrideApiKey: "test", signal: ac.signal, requestId: "req-test-2" });
  check("abort sebelum fetch gagal", aborted.success, false);
  check("abort tidak memanggil fetch", fetchCalls, 1);
  check("ledger mencatat abort", getBangunWebTokenLedger()[1]?.aborted, true);

  // Groq signal plumbing is source-verified (SDK call needs a real key).
  const groqSrc = readFileSync("server/groqEngine.ts", "utf8");
  check("groq signal diteruskan >=4", (groqSrc.match(/signal,/g) || []).length >= 4, true);
  const aiSrc = readFileSync("server/aiEngine.ts", "utf8");
  check("aiEngine meneruskan signal", (aiSrc.match(/signal,/g) || []).length >= 4, true);

  // Version + cache sync
  check("cache client=server", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
  check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
  check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);
  check("appVersion 1.4.2", readFileSync("src/constants/appVersion.ts", "utf8").includes(`APP_VERSION_NUMBER = '${JSON.parse(readFileSync("package.json", "utf8")).version}'`), true);

  console.log(`round17: ${pass} PASS, ${fail} FAIL`);
  if (fail) process.exit(1);
}
await main();
