/**
 * Round18 (2026-12-15): /api/health version fields, production cache
 * headers, general country-area bank + binary area solver.
 * Pure-local, no paid calls.
 */
import { readFileSync } from "fs";
import { solveBinaryCountryAreaComparison, COUNTRY_AREA_KM2 } from "../server/countryAreaBank";
import { solveComparisonQuery } from "../server/deepReasoningGraph";
import { binaryGateRejects } from "../server/quizUtils";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";

let pass = 0, fail = 0;
function check(name: string, got: unknown, want: unknown) {
  if (got === want) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
}
const area = (q: string) => solveBinaryCountryAreaComparison(q)?.answer ?? null;
const serverTs = readFileSync("server.ts", "utf8");

// 1) Health version fields + no-store, no sensitive details
check("health version field", serverTs.includes("version: APP_VERSION_NUMBER"), true);
check("health cacheVersion field", serverTs.includes("cacheVersion: ENGINE_CACHE_VERSION"), true);
check("health no-store", /\/api\/health[\s\S]{0,300}no-cache, no-store, must-revalidate/.test(serverTs), true);
check("health no model/secret leak", /\/api\/health[\s\S]{0,300}(apiKey|MODEL|secret)/i.test(serverTs), false);

// 2) Production cache headers
check("assets immutable 1y", serverTs.includes('Cache-Control", "public, max-age=31536000, immutable"'), true);
check("assets route scoped", serverTs.includes('app.use("/assets", express.static'), true);
check("index.html no-store static", serverTs.includes('filePath.endsWith("index.html")'), true);
check("fallback no-store", /app\.get\("\*"[\s\S]{0,200}no-cache, no-store, must-revalidate/.test(serverTs), true);

// 3) Country-area bank: regression + varied pairs (held-out style)
check("regression Argentina>Kazakhstan", area("Antara Argentina dan Kazakhstan, negara mana yang wilayahnya lebih luas?"), "Argentina");
check("dibalik Kazakhstan vs Argentina", area("Antara Kazakhstan dan Argentina, mana yang lebih luas wilayahnya?"), "Argentina");
check("lebih kecil Argentina/Kazakhstan", area("Antara Argentina dan Kazakhstan, negara mana yang wilayahnya lebih kecil?"), "Kazakhstan");
check("Brasil>Peru", area("Antara Brasil dan Peru, negara mana yang wilayahnya lebih luas?"), "Brasil");
check("Kanada>Amerika Serikat", area("Antara Kanada dan Amerika Serikat, mana yang lebih luas?"), "Kanada");
check("Tiongkok vs India", area("Antara Tiongkok dan India, negara mana yang lebih besar wilayahnya?"), "Tiongkok");
check("Indonesia vs Meksiko lebih kecil", area("Antara Indonesia dan Meksiko, mana yang wilayahnya lebih kecil?"), "Indonesia");
check("Jepang vs Jerman", area("Antara Jepang dan Jerman, negara mana yang lebih luas?"), "Jepang");
check("Mesir vs Turki", area("Antara Mesir dan Turki, mana yang lebih luas wilayahnya?"), "Mesir");
check("alias China vs India", area("Antara China dan India, mana yang lebih luas?"), "Tiongkok");
check("bank besar >100 negara", Object.keys(COUNTRY_AREA_KM2).length > 100, true);
check("solver graph Argentina", solveComparisonQuery("Antara Argentina dan Kazakhstan, negara mana yang wilayahnya lebih luas?")?.answer ?? null, "Argentina");

// 4) Traps / out-of-pattern must reject (escalate, never guess)
check("populasi bukan luas menolak", area("Antara Argentina dan Kazakhstan, negara mana yang penduduknya lebih banyak?"), null);
check("negara tak dikenal menolak", area("Antara Argentina dan Narnia, negara mana yang wilayahnya lebih luas?"), null);
check("tanpa kandidat biner menolak", area("Negara mana yang wilayahnya paling luas di dunia?"), null);
check("tinggi gunung menolak", area("Antara Argentina dan Kazakhstan, mana yang gunungnya lebih tinggi?"), null);
check("gate round17 tetap menolak Rusia", binaryGateRejects("Antara Argentina dan Kazakhstan, negara mana yang wilayahnya lebih luas?", "Rusia"), true);

// 5) Version/cache sync
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);
check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);

console.log(`round18: ${pass} PASS, ${fail} FAIL`);
if (fail) process.exit(1);
