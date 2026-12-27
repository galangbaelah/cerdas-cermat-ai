/**
 * Round16 (2026-12-15), kebijakan diganti v1.4.52: Groq dulu untuk soal umum (benchmark live
 * 28/32 vs DeepSeek 19/32); tebak-tebakan tetap DeepSeek dulu karena tidak ikut diukur.
 * Pure-local: no paid API calls. Routing decisions are injected via
 * deepseekAvailable/groqAvailable flags so no provider is contacted.
 */
import { readFileSync } from "fs";
import { routeQuestion } from "../server/autoRouter";
import { DEFAULT_BANGUNWEB_MODEL } from "../server/bangunWebEngine";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";

let pass = 0, fail = 0;
function check(name: string, got: unknown, want: unknown) {
  if (got === want) { pass++; } else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
}

// Model default
check("model default v4-flash", DEFAULT_BANGUNWEB_MODEL, "deepseek-v4-flash");

// Groq-first routing (AUTO external questions)
const ds = { deepseekAvailable: true, groqAvailable: true, skipLocalChecks: true };
check("faktual -> GROQ", routeQuestion({ question: "Siapa komponis opera Carmen?", ...ds }), "GROQ");
check("faktual variasi -> GROQ", routeQuestion({ question: "Kapan festival film Cannes pertama diadakan?", ...ds }), "GROQ");
check("MCQ -> GROQ", routeQuestion({ question: "Ibu kota negara bagian Queensland adalah? A. Brisbane B. Cairns C. Townsville D. Toowoomba", ...ds }), "GROQ");
check("riddle -> DEEPSEEK", routeQuestion({ question: "Aku punya leher tapi tidak punya kepala, apakah aku?", ...ds }), "DEEPSEEK");

// Fallback: DeepSeek unavailable -> Groq; both unavailable -> Gemini
check("DS mati -> GROQ", routeQuestion({ question: "Siapa komponis opera Carmen?", deepseekAvailable: false, groqAvailable: true, skipLocalChecks: true }), "GROQ");
check("DS+Groq mati -> GEMINI", routeQuestion({ question: "Siapa komponis opera Carmen?", deepseekAvailable: false, groqAvailable: false, skipLocalChecks: true }), "GEMINI");
check("MCQ DS mati -> GROQ", routeQuestion({ question: "Ibu kota negara bagian Queensland adalah? A. Brisbane B. Cairns C. Townsville D. Toowoomba", deepseekAvailable: false, groqAvailable: true, skipLocalChecks: true }), "GROQ");

// Local/image paths unchanged
check("gambar -> GEMINI", routeQuestion({ question: "Ini gambar apa?", image: { mimeType: "image/png", data: "x" }, ...ds }), "GEMINI");
check("boolean literal -> LOCAL", routeQuestion({ question: "TRUE", ...ds }), "LOCAL");

// Honest labels: no stale v4.1 model/label outside historical changelog
for (const f of ["server/aiEngine.ts", "server/bangunWebEngine.ts", "server.ts", "src/App.tsx", "src/components/ChatThread.tsx"]) {
  const src = readFileSync(f, "utf8");
  check(`${f} tanpa model lama`, src.includes("deepseek-v4.1-flash"), false);
  check(`${f} tanpa label lama`, src.includes("DEEPSEEK V4.1 FLASH"), false);
}
check("label baru di aiEngine", readFileSync("server/aiEngine.ts", "utf8").includes("DEEPSEEK V4 FLASH"), true);

// Version + cache sync
check("cache client=server", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);
check("appVersion 1.4.2", readFileSync("src/constants/appVersion.ts", "utf8").includes(`APP_VERSION_NUMBER = '${JSON.parse(readFileSync("package.json", "utf8")).version}'`), true);

console.log(`round16: ${pass} PASS, ${fail} FAIL`);
if (fail) process.exit(1);
