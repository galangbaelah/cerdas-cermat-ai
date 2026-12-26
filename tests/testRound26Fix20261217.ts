// Round26 (2026-12-17): akar fresh18 — target entitas anatomi (pembuluh vs
// ruang jantung), negara berbatasan per pulau, rata-rata tambah data eksak.
// Property: variasi held-out, jebakan mirip beda jawaban, di luar pola menolak.
import { readFileSync } from "node:fs";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";
import { solveLocalMath } from "../server/localMath";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";

let pass = 0, fail = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}: dapat ${JSON.stringify(actual)}, harap ${JSON.stringify(expected)}`); }
}
const gk = (q: string) => solveLocalGeneralKnowledge(q)?.answer ?? null;
const dr = (q: string) => processDeepReasoningGraph(q)?.answer ?? null;
const math = (q: string) => solveLocalMath(q)?.answer ?? null;

console.log("1. Versi/cache sinkron v1.4.36 / .30, tema Sugarbloom utuh:");
check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check("cache client=server", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
check("package version", pkg.version, JSON.parse(readFileSync("package.json", "utf8")).version);
check("script round26", typeof pkg.scripts["test:round26-fix"], "string");
check("local-all memuat round26", pkg.scripts["test:local-all"].includes("test:round26-fix"), true);
const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
check("tema 4 warna A+ aktif", index.includes("#0D1015") && index.includes('data-theme="kertas"'), true);

console.log("2. Pembuluh vs ruang jantung (target entitas):");
check("arteri fresh18", gk("Pembuluh darah yang membawa darah dari jantung ke seluruh tubuh adalah apa?"), "Arteri");
check("vena arah balik", (gk("Pembuluh darah yang membawa darah kembali menuju jantung adalah apa?") || "").includes("Vena"), true);
check("kapiler terkecil", gk("Pembuluh darah terkecil tempat pertukaran gas adalah apa?"), "Kapiler");
check("ruang jantung tetap bilik kiri", gk("Ruang jantung yang memompa darah ke seluruh tubuh adalah apa?"), "Bilik Kiri (Ventrikel Kiri)");
check("dinding paling tebal tetap", gk("Bagian jantung yang dindingnya paling tebal adalah apa?"), "Bilik Kiri (Ventrikel Kiri)");

console.log("3. Negara berbatasan per pulau:");
check("Timor fresh18", dr("Negara yang berbatasan darat dengan Indonesia di Pulau Timor adalah negara apa?"), "Timor Leste");
check("Papua variasi", dr("Negara yang berbatasan darat dengan Indonesia di Pulau Papua adalah negara apa?"), "Papua Nugini");
check("Kalimantan tetap Malaysia", dr("Negara yang berbatasan darat dengan Indonesia di Pulau Kalimantan adalah negara apa?"), "Malaysia");
check("ibu kota Timor", dr("Ibu kota negara yang berbatasan darat dengan Indonesia di Pulau Timor adalah apa?"), "Dili");
check("ibu kota Papua", dr("Ibu kota negara yang berbatasan darat dengan Indonesia di Pulau Papua adalah apa?"), "Port Moresby");
check("Jawa tak ada tetangga darat menolak", dr("Negara yang berbatasan darat dengan Indonesia di Pulau Jawa adalah negara apa?"), null);

console.log("4. Rata-rata tambah data eksak desimal:");
check("fresh18 16,43", math("Rata-rata 6 bilangan adalah 15. Jika satu bilangan 25 ditambahkan, berapakah rata-rata baru?"), "16,43");
check("variasi bulat", math("Rata-rata 4 bilangan adalah 10. Jika satu bilangan 20 ditambahkan, berapakah rata-rata baru?"), "12");
check("variasi desimal", math("Rata-rata 8 nilai adalah 70. Jika satu nilai 88 ditambahkan, berapakah rata-rata baru?"), "72");
check("variasi siswa", math("Rata-rata 9 siswa adalah 80. Jika satu siswa 71 ditambahkan, berapakah rata-rata baru?"), "79,1");
check("tambah tak lengkap menolak", math("Rata-rata 6 bilangan adalah 15. Jika satu bilangan ditambahkan, berapakah rata-rata baru?"), null);
check("rata-rata daftar tetap", math("Berapakah rata-rata dari 4, 8, 15, 16, 23, 42?"), "18");

console.log(`\nRound26: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
