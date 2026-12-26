// Round31: akar kegagalan uji live P0 v1.4.8 (asset index-CbtJYIpf.js).
// Tangki kosong ditolak gate kompleks, kalor bentuk delta ditolak, status IKN
// tertukar ibu kota provinsi, target bunga tertukar total tabungan.
import { readFileSync } from "node:fs";
import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";
import { solveDeterministicMath } from "../server/localMath";
import { resolveDatedOfficialStatusMilestone } from "../server/temporalEngine";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";

let pass = 0, fail = 0;
function check(name: string, got: unknown, want: unknown) {
  if (got === want) { pass++; console.log(`  PASS ${name}`); }
  else { fail++; console.error(`  FAIL ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
}
const bw = (q: string) => solveBrowserWordMath(q)?.answer ?? null;

console.log("Round31 v1.4.36 / cache .33");
// Net-rate: kata kosong = keadaan awal deterministik
check("tangki kosong bocor=isi", bw("Tangki 500 liter diisi 8 liter per menit dan bocor 8 liter per menit. Berapa lama tangki kosong menjadi penuh?"), "Tidak pernah penuh");
check("held-out bak kosong bocor>isi", bw("Bak 320 liter diisi 5 liter per menit, bocor 9 liter per menit. Berapa menit bak kosong penuh?"), "Tidak pernah penuh");
check("held-out tangki kosong net positif", bw("Tangki kosong 240 liter diisi 14 liter per menit dan bocor 6 liter per menit. Berapa menit sampai penuh?"), "30 menit");
check("jebakan bertahap tetap tolak", bw("Tangki 240 liter diisi 15 liter per menit, bocor 3 liter per menit. Setelah 5 menit keran ditutup. Berapa menit penuh?"), null);
check("jebakan awalnya berisi tetap tolak", bw("Tangki 240 liter awalnya berisi 60 liter, diisi 15 liter per menit, bocor 3 liter per menit. Berapa menit penuh?"), null);
// Kalor delta
check("kalor naik delta", bw("Air bermassa 2 kg dengan kalor jenis 4.200 J/kg°C dipanaskan hingga suhunya naik 15°C. Berapa kalor yang diperlukan?"), "126.000 J");
check("held-out kalor turun delta gram", bw("Logam 500 g kalor jenis 0,2 kal/g°C didinginkan hingga suhunya turun 40°C. Berapa kalor yang dilepas?"), "4.000 kalori");
check("held-out kalor perubahan suhu", bw("Air 1 kg kalor jenis 4.200 J/kg°C mengalami perubahan suhu sebesar 10°C. Berapa kalor yang diserap?"), "42.000 J");
check("konversi suhu murni tetap", bw("Suhu 50°C sama dengan berapa derajat Fahrenheit?"), "122°F");
check("jebakan kalor target massa tolak", bw("Air kalor jenis 4.200 J/kg°C suhunya naik 15°C menyerap kalor 126.000 J. Berapa massa air?"), null);
// Status IKN
check("status IKN belum ada", resolveDatedOfficialStatusMilestone("Sudah adakah ibu kota baru Indonesia yang resmi menggantikan Jakarta di Kalimantan Timur?")?.answer, "Belum ada");
check("held-out status IKN resmi negara", resolveDatedOfficialStatusMilestone("Apakah IKN sudah resmi menjadi ibu kota negara Indonesia?")?.answer, "Belum ada");
check("general jawab Belum ada untuk status", solveLocalGeneralKnowledge("Sudah adakah ibu kota baru Indonesia yang resmi menggantikan Jakarta di Kalimantan Timur?")?.answer, "Belum ada");
check("ibu kota provinsi Kaltim tetap", solveLocalGeneralKnowledge("Apa ibu kota provinsi Kalimantan Timur?")?.answer, "Samarinda");
// Bunga target
check("berapa bunga", solveDeterministicMath("Tabungan Rp2.000.000 berbunga tunggal 6% per tahun. Berapa bunga setelah 2 tahun?")?.answer, "Rp240.000");
check("held-out bunga diperoleh", solveDeterministicMath("Modal Rp5.000.000 bunga tunggal 10% per tahun selama 3 tahun. Berapa bunga yang diperoleh?")?.answer, "Rp1.500.000");
check("total tabungan tetap total", solveDeterministicMath("Tabungan Rp2.000.000 berbunga tunggal 6% per tahun. Berapa total tabungan setelah 2 tahun?")?.answer, "Rp2.240.000");
// Invarian
check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);

console.log(`Round31: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
