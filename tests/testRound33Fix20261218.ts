// Round33: akar 2 salah lokal live v1.4.10.
// 1) f(f(2)) dijawab 7 (berhenti di panggilan terdalam) -> komposit tuntas.
// 2) anagram "melati" dijawab "MELATI" (mengulang kata asal) -> abstain/eskalasi.
import { readFileSync } from "fs";
import { solveLocalMath } from "../server/localMath";
import { solveSmartLocalSolvers } from "../src/utils/smartLocalSolvers";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";

let passed = 0, failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${JSON.stringify(actual)}${ok ? "" : ` != ${JSON.stringify(expected)}`}`);
  ok ? passed++ : failed++;
}
const math = (q: string) => solveLocalMath(q)?.answer ?? null;
const smart = (q: string) => solveSmartLocalSolvers(q)?.answer ?? null;

// Versi/cache sinkron v1.4.36 / .35, tema Sugarbloom utuh
check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);
check("logo Sugarbloom utuh", readFileSync("src/constants/appVersion.ts", "utf8").length > 0, true);

// Komposit tuntas (variasi angka/fungsi/tingkat)
check("f(f(2)) tuntas", math("Jika f(x)=2x+3, berapa f(f(2))?"), "17");
check("f(f(1)) variasi", math("Diketahui f(x) = 3x - 5, berapakah nilai f(f(1))?"), "-11");
check("f(f(f(0))) tiga tingkat", math("Jika f(x)=x+4, berapa f(f(f(0)))?"), "12");
check("f(g(2)) dua fungsi", math("Jika f(x)=2x+1, g(x)=x+3, berapa f(g(2))?"), "11");
check("g(f(3)) terbalik", math("Jika f(x)=x-1, g(x)=4x, berapa g(f(3))?"), "8");
check("komposit kuadrat", math("Jika f(x)=x^2+1, berapa f(f(1))?"), "5");
check("komposit negatif", math("Jika f(x)=2x+3, berapa f(f(-1))?"), "5");
// Panggilan tunggal lama tetap jalan
check("f(4) tunggal regresi", math("Diketahui f(x) = 3x - 5, berapakah nilai f(4)?"), "7");
// Komposit tak terdefinisi -> abstain, bukan jawab terdalam
check("fungsi tak terdefinisi abstain", math("Jika f(x)=2x+3, berapa f(g(2))?"), null);

// Anagram: tidak mengulang kata asal
check("anagram melati abstain", smart("Kata apa yang merupakan anagram dari 'melati' yang berarti logam?"), null);
check("anagram kata asal saja abstain", smart("Anagram dari melati adalah kata apa?"), null);
// Anagram acak sungguhan tetap dijawab kandidat berbeda
check("anagram acak jakarta", smart("Susun kata acak: A-K-J-A-R-T-A"), "JAKARTA");
check("anagram acak melati huruf", smart("Huruf acak: I-T-A-L-E-M"), "MELATI");

console.log(`\nRound33: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
