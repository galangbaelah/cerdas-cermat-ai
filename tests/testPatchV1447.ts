import assert from "node:assert/strict";
import { isPrivateRequestPath, defaultBundledServerToProduction } from "../server/privatePathGuard";
import { clearCache, tryLocalCerdasCermatFast } from "../server/aiEngine";
import { solveLocalMath } from "../server/localMath";
import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import { solveAdvancedLocalMath } from "../src/utils/advancedLocalMath";

let passed = 0;
function ok(name: string, run: () => void): void {
  run();
  passed++;
  console.log(`[PASS] ${name}`);
}
const digits = (s?: string) => (s ?? "").replace(/^Rp\s?/, "");

for (const p of [
  "/.data/pin-auth.json", "/.data/pin-auth.json?raw", "/.data/pin-auth.json?import", "/.DATA/pin-auth.json",
  "/%2edata/pin-auth.json", "/%252edata/pin-auth.json", "/x/../.data/pin-auth.json", "/.data./pin-auth.json",
  "/.data%5cpin-auth.json", "/@fs/C:/app/.data/pin-auth.json", "/DATA~1/pin-auth.json", "/.env", "/.env.local",
  "/.env::$DATA", "/.git/config", "/server/data/error_queue.json", "/%E0%A4%A",
]) ok(`ditolak: ${p}`, () => assert.equal(isPrivateRequestPath(p), true));

for (const p of [
  "/", "/api/health", "/api/cerdas-cermat/answer", "/assets/index-D-uQoA8p.js", "/src/main.tsx", "/@vite/client",
  "/node_modules/.vite/deps/react.js?v=1", "/@fs/C:/Users/a/.gemini/app/src/main.tsx", "/shared/factBank/factBank.ts",
  "/src/data/x.ts", "/manifest.webmanifest",
]) ok(`diizinkan: ${p}`, () => assert.equal(isPrivateRequestPath(p), false));

ok("bundel produksi tanpa NODE_ENV tidak jatuh ke mode dev", () => {
  const bundled = {} as NodeJS.ProcessEnv;
  defaultBundledServerToProduction("C:\\app\\dist\\server.cjs", bundled);
  assert.equal(bundled.NODE_ENV, "production");
  const explicit = { NODE_ENV: "development" } as NodeJS.ProcessEnv;
  defaultBundledServerToProduction("/app/dist/server.cjs", explicit);
  assert.equal(explicit.NODE_ENV, "development");
  const dev = {} as NodeJS.ProcessEnv;
  defaultBundledServerToProduction("/app/server.ts", dev);
  assert.equal(dev.NODE_ENV, undefined);
});

const priceCases: Array<[string, string]> = [
  ["Sebuah toko menaikkan harga 20% lalu memberi diskon 20%. Harga awal Rp100.000, berapa harga akhirnya?", "96.000"],
  ["Harga awal Rp100.000 naik 20% lalu diskon 20%. Berapa harga akhirnya?", "96.000"],
  ["Harga Rp200.000 didiskon 10% lalu dinaikkan 10%. Berapa harga akhirnya?", "198.000"],
  ["Harga sepatu Rp200.000 diskon 20% lalu kena PPN 10%. Berapa harga akhirnya?", "176.000"],
  ["Harga Rp100.000 didiskon 20% lalu diskon lagi 10%. Berapa harga akhirnya?", "72.000"],
  ["Harga Rp200.000 diskon 50% ditambah 20%. Berapa harga akhirnya?", "80.000"],
  ["Tas seharga Rp 200.000 diskon 50% + 20%. Berapa harga akhirnya?", "80.000"],
];
for (const [q, expected] of priceCases) {
  ok(`harga: ${q}`, () => {
    assert.equal(digits(solveBrowserWordMath(q)?.answer), expected, "browser");
    assert.equal(digits(solveLocalMath(q)?.answer), expected, "server");
  });
}

const fractionCases: Array<[string, string]> = [
  ["Berapa 2/3 dari 3/4 dari 80?", "40"],
  ["Berapa 1/2 dari 1/4 dari 200?", "25"],
  ["Berapa 1/2 dari 3/4?", "3/8"],
  ["Hasil dari 1/2 dari 1/3 dari Rp600.000 adalah", "Rp 100.000"],
  ["Berapa 2/3 dari 3/4 dari 80 kg?", "40 kg"],
  ["Berapa 1/2 dari 1/3 dari 100?", "50/3"],
];
for (const [q, expected] of fractionCases) {
  ok(`pecahan: ${q}`, () => {
    assert.equal(solveAdvancedLocalMath(q)?.answer, expected, "browser");
    assert.equal(solveLocalMath(q)?.answer, expected, "server");
  });
}

async function main(): Promise<void> {
  for (const [q, expected] of [...priceCases, ...fractionCases, ["Berapa 3/4 dari 80?", "60"], ["Sederhanakan 12/18", "2/3"]]) {
    clearCache();
    assert.equal(digits((await tryLocalCerdasCermatFast(q))?.answer), digits(expected), `pipeline: ${q}`);
    passed++;
  }
  for (const q of [
    "Berapa 2/3 dari 90 kelereng milik Budi yang hilang?",
    "Setelah naik 20% lalu diskon 20% harganya Rp96.000. Berapa harga awalnya?",
  ]) {
    clearCache();
    const answer = (await tryLocalCerdasCermatFast(q))?.answer;
    assert.ok(!["2/3", "Rp 92.160", "Rp 61.440", "Rp92.160", "Rp61.440"].includes(answer ?? ""), `${q} -> ${answer}`);
    passed++;
  }
  console.log(`\nALL ${passed} v1.4.47 REGRESSION TESTS PASSED`);
}

// Ditunggu agar runner cepat tidak keluar sebelum suite selesai.
await main();
