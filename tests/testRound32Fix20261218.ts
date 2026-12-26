import { readFileSync } from "fs";
import { applyGroundedGuards, isDynamicPriceQuery } from "../server/groundedAnswer";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { isFreshnessQuery } from "../server/tavilySearch";

let passed = 0, failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${JSON.stringify(actual)}${ok ? "" : ` != ${JSON.stringify(expected)}`}`);
  ok ? passed++ : failed++;
}
const R = (title: string, url: string, content: string) => ({ title, url, content });

// Patch 1: dua sumber sepakat -> promosi, bukan TIDAK PASTI (variasi nama/ajang)
check("nobel variasi promosi", applyGroundedGuards(
  "Siapa pemenang Nobel Fisika tahun 2026?", "Tidak Dapat Dipastikan", [
    R("Budi Santoso wins Nobel Physics 2026", "https://a.example/1", "Budi Santoso won the Nobel Prize in Physics 2026."),
    R("Nobel Fisika 2026 diraih Budi Santoso", "https://b.example/2", "Pemenang Nobel Fisika 2026 adalah Budi Santoso."),
  ]).answer, "Budi Santoso");
// satu sumber otoritatif cukup
check("sumber resmi promosi", applyGroundedGuards(
  "Siapa penerima Nobel Kimia tahun 2026?", "TIDAK PASTI", [
    R("The Nobel Prize in Chemistry 2026", "https://www.nobelprize.org/prizes/chemistry/2026", "Sari Wulandari received the Nobel Prize in Chemistry 2026."),
  ]).answer, "Sari Wulandari");
// nominasi saja -> abstain
check("nominasi abstain", applyGroundedGuards(
  "Siapa pemenang Nobel Sastra tahun 2027?", "Tidak Dapat Dipastikan", [
    R("Nominasi Nobel Sastra 2027", "https://a.example/1", "Daftar nominasi Nobel Sastra 2027, kandidat favorit adalah Xyz Abc."),
    R("Prediksi Nobel Literature 2027", "https://b.example/2", "Prediksi pemenang Nobel Literature 2027: Xyz Abc diprediksi menang."),
  ]).decision, "UNCHANGED");
// tahun beda -> tidak promosi
check("tahun beda abstain", applyGroundedGuards(
  "Siapa pemenang Nobel Sastra tahun 2026?", "Tidak Dapat Dipastikan", [
    R("Lama Penulis wins Nobel Literature 2024", "https://a.example/1", "Lama Penulis won Nobel Literature 2024."),
    R("Lama Penulis Nobel Sastra 2024", "https://b.example/2", "Pemenang Nobel Sastra 2024 Lama Penulis."),
  ]).decision, "UNCHANGED");
// kategori mirip: bukti perdamaian tidak menjawab sastra
check("kategori mirip abstain", applyGroundedGuards(
  "Siapa pemenang Nobel Sastra tahun 2026?", "Tidak Dapat Dipastikan", [
    R("Tokoh Damai wins Nobel Peace 2026", "https://a.example/1", "Tokoh Damai won the Nobel Peace Prize 2026."),
    R("Tokoh Damai Nobel Perdamaian 2026", "https://b.example/2", "Pemenang Nobel Perdamaian 2026 Tokoh Damai."),
  ]).decision, "UNCHANGED");
// dua kandidat sama kuat -> abstain
check("rival sama kuat abstain", applyGroundedGuards(
  "Siapa pemenang Nobel Ekonomi tahun 2026?", "Tidak Dapat Dipastikan", [
    R("Alpha Satu wins Nobel Economics 2026", "https://a.example/1", "Alpha Satu won Nobel Economics 2026."),
    R("Beta Dua wins Nobel Economics 2026", "https://b.example/2", "Beta Dua won Nobel Economics 2026."),
  ]).decision, "UNCHANGED");

// Patch 2: angka karangan diganti referensi berlabel
const priceRefs = [
  R("Harga emas spot", "https://spot.example", "Harga emas 24K per gram Rp2.195.308 hari ini."),
  R("Harga Antam 17 Desember 2026", "https://logammulia.com", "Emas Antam 1 gram Rp2.458.000 per 17 Desember 2026."),
];
const fixed = applyGroundedGuards("Berapa harga emas per gram di Indonesia hari ini?", "Rp2.645.000", priceRefs);
check("harga karangan ditolak", fixed.decision, "PRICE_FROM_REFERENCE");
check("harga dari Antam berlabel", fixed.answer.includes("Antam") && fixed.answer.includes("2.458.000"), true);
// angka konsisten dipertahankan
check("harga konsisten ok", applyGroundedGuards(
  "Berapa harga emas per gram hari ini?", "Rp2.458.000", priceRefs).decision, "PRICE_OK");
// tanpa referensi -> abstain, bukan karangan
check("tanpa referensi abstain", applyGroundedGuards(
  "Berapa harga emas per gram hari ini?", "Rp9.999.999", []).answer, "Tidak Dapat Dipastikan");
// historis bukan dinamis
check("harga historis bukan dinamis", isDynamicPriceQuery("Berapa harga emas pada tahun 2010?"), false);
check("freshness harga emas", isFreshnessQuery("Berapa harga emas per gram hari ini?"), true);
// soal statis tidak disentuh
check("soal statis utuh", applyGroundedGuards("Berapa 15% dari 240?", "36", []).answer, "36");

// versi/cache
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("cache client=server", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
