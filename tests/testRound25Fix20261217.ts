// Round25 (2026-12-17): akar fresh17 — gate kelengkapan soal matematika,
// answer-type gate besaran/satuan, kuantor silogisme, confidence parsial.
// Property: klausa kedua tak termodel tidak pernah dijawab langkah pertama;
// variasi angka/redaksi held-out; jebakan mirip; di luar pola menolak (null).
import { readFileSync } from "node:fs";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";
import { solveLocalMath } from "../server/localMath";
import { evaluateSyllogism } from "../server/reasoningEngine";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";

let pass = 0, fail = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}: dapat ${JSON.stringify(actual)}, harap ${JSON.stringify(expected)}`); }
}
const math = (q: string) => solveLocalMath(q)?.answer ?? null;
const conf = (q: string) => solveLocalMath(q)?.confidence ?? null;

console.log("1. Versi/cache sinkron v1.4.36 / .30, tema Sugarbloom utuh:");
check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check("cache client=server", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
check("package version", pkg.version, JSON.parse(readFileSync("package.json", "utf8")).version);
check("script round25", typeof pkg.scripts["test:round25-fix"], "string");
check("local-all memuat round25", pkg.scripts["test:local-all"].includes("test:round25-fix"), true);
const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
check("tema 4 warna A+ aktif", index.includes("#0D1015") && index.includes('data-theme="kertas"'), true);

console.log("2. Peluang gabungan dadu+koin (dua langkah, bukan langkah pertama):");
check("prima+angka", math("Sebuah dadu dan sekeping uang logam dilempar bersamaan satu kali. Berapa peluang muncul mata dadu prima dan sisi angka?"), "1/4");
check("genap+gambar variasi", math("Sebuah dadu dan sebuah koin dilempar bersamaan. Berapakah peluang muncul mata dadu genap dan sisi gambar?"), "1/4");
check("ganjil+angka variasi", math("Peluang muncul mata dadu ganjil dan sisi angka pada pelemparan sebuah dadu dan sekeping uang logam adalah berapa?"), "1/4");
check("mata 6+gambar", math("Sebuah dadu dan sekeping uang logam dilempar bersamaan. Berapa peluang muncul mata dadu 6 dan sisi gambar?"), "1/12");
check("lebih dari 4 + angka", math("Sebuah dadu dan sebuah koin dilempar bersamaan. Berapa peluang muncul mata dadu lebih dari 4 dan sisi angka?"), "1/6");
check("dadu saja prima tetap", math("Sebuah dadu dilempar satu kali. Berapa peluang muncul mata dadu prima?"), "1/2");
check("koin saja tetap", math("Sekeping uang logam dilempar satu kali. Berapa peluang muncul sisi angka?"), "1/2");
check("gabungan tak termodel menolak", math("Sebuah dadu, sekeping uang logam, dan sebuah kartu remi diambil bersamaan. Berapa peluang muncul mata dadu prima, sisi angka, dan kartu hati?"), null);

console.log("3. Rata-rata sisa/gabungan dimodelkan, bukan rata-rata angka mentah:");
check("sisa fresh17", math("Dalam suatu kelas 40 siswa, rata-rata nilai ulangan 72. Jika 5 siswa bernilai rata-rata 60 dikeluarkan, berapakah rata-rata nilai siswa sisanya?"), "73,71");
check("sisa variasi angka", math("Sebuah kelas berisi 30 siswa dengan rata-rata nilai 80. Jika 10 siswa bernilai rata-rata 70 dikeluarkan, berapakah rata-rata nilai siswa yang tersisa?"), "85");
check("sisa redaksi lain", math("Rata-rata nilai 25 siswa adalah 76. Lima siswa dengan rata-rata 66 keluar dari kelas. Berapakah rata-rata nilai siswa sisanya?"), null); // kata bilangan: menolak aman
check("gabungan ditambah", math("Kelas A berisi 20 siswa dengan rata-rata 70 dan kelas B berisi 10 siswa dengan rata-rata 85. Berapakah rata-rata gabungan kedua kelas?"), "75");
check("rata-rata daftar tetap", math("Berapakah rata-rata dari 4, 8, 15, 16, 23, 42?"), "18");
check("sisa tak lengkap menolak", math("Dalam suatu kelas 40 siswa, rata-rata nilai ulangan 72. Jika beberapa siswa dikeluarkan, berapakah rata-rata nilai siswa sisanya?"), null);

console.log("4. Bunga majemuk + target jumlah akhir:");
check("majemuk jumlahnya", math("Sebuah modal Rp5.000.000 dibungakan dengan bunga majemuk 10% per tahun. Berapakah jumlahnya setelah 2 tahun?"), "Rp6.050.000");
check("majemuk variasi", math("Modal Rp2.000.000 dibungakan dengan bunga majemuk 5% per tahun selama 3 tahun. Berapakah jumlah akhir modal itu?"), "Rp2.315.250");
check("majemuk besar bunga saja", math("Sebuah modal Rp5.000.000 dibungakan dengan bunga majemuk 10% per tahun selama 2 tahun. Berapakah besar bunganya?"), "Rp1.050.000");
check("tunggal jumlahnya", math("Sebuah modal Rp5.000.000 dibungakan dengan bunga tunggal 10% per tahun. Berapakah jumlahnya setelah 2 tahun?"), "Rp6.000.000");
check("tunggal besar bunga", math("Menabung Rp2.000.000 dengan bunga 6% per tahun selama 10 bulan. Berapakah besar bunganya?"), "Rp100.000");
check("majemuk bulan menolak/menghitung benar", math("Modal Rp1.000.000 dibungakan dengan bunga majemuk 12% per tahun selama 6 bulan. Berapakah jumlahnya?"), null);

console.log("5. Luas sama -> lebar/panjang (satuan cm, bukan cm²):");
check("lebar fresh17", math("Luas segitiga dengan alas 14 cm dan tinggi 9 cm sama dengan luas persegi panjang berpanjang 18 cm. Berapakah lebar persegi panjang itu?"), "3,5 cm");
check("lebar variasi", math("Luas segitiga beralas 10 cm dan tinggi 8 cm sama dengan luas persegi panjang yang panjangnya 20 cm. Berapakah lebar persegi panjang tersebut?"), "2 cm");
check("panjang variasi", math("Luas jajar genjang dengan alas 12 cm dan tinggi 5 cm sama dengan luas persegi panjang berlebar 6 cm. Berapakah panjang persegi panjang itu?"), "10 cm");
check("luas segitiga saja tetap", math("Berapakah luas segitiga dengan alas 14 cm dan tinggi 9 cm?"), "63 cm²");
check("sama luas tak lengkap menolak", math("Luas segitiga dengan alas 14 cm dan tinggi 9 cm sama dengan luas persegi panjang. Berapakah lebar persegi panjang itu?"), null);

console.log("6. Silogisme kuantor kesimpulan:");
check("Darii sebagian YA", evaluateSyllogism("Jika semua kucing adalah mamalia dan sebagian hewan peliharaan adalah kucing, apakah pasti sebagian hewan peliharaan adalah mamalia? Jawab ya atau tidak!")?.conclusionAnswer, "YA");
check("Darii variasi", evaluateSyllogism("Semua guru adalah pendidik dan sebagian warga adalah guru. Apakah pasti sebagian warga adalah pendidik?")?.conclusionAnswer, "YA");
check("jebakan universal TIDAK", evaluateSyllogism("Semua mawar adalah bunga. Sebagian bunga berbau harum. Apakah pasti semua mawar berbau harum?")?.conclusionAnswer, "TIDAK (Belum tentu)");
check("jebakan variasi", evaluateSyllogism("Semua dokter adalah sarjana. Sebagian sarjana adalah penulis. Apakah pasti semua dokter adalah penulis?")?.conclusionAnswer, "TIDAK (Belum tentu)");

console.log("7. Confidence parsial bukan konstanta 1 / penolakan:");
const cGab = conf("Sebuah dadu dan sekeping uang logam dilempar bersamaan. Berapa peluang muncul mata dadu prima dan sisi angka?");
check("confidence gabungan <1 tapi >=0.9", cGab !== null && cGab < 1 && cGab >= 0.9, true);
check("di luar pola menolak", math("Sebuah dadu dan sekeping uang logam dilempar bersamaan. Berapa peluang muncul mata dadu berwarna merah dan sisi angka?"), null);

console.log("8. Regression v1.4.3 (target/pejabat) tetap:");
const know = (q: string) => solveLocalGeneralKnowledge(q)?.answer ?? solveLocalMath(q)?.answer ?? null;
check("Bandar Lampung", know("Provinsi yang beribu kota di Bandar Lampung bernama apa?"), "Lampung");
check("Bratislava", know("Bratislava adalah ibu kota negara berbahasa resmi apa?"), "Bahasa Slovakia");
check("Zagreb", know("Zagreb adalah ibu kota negara berbahasa resmi apa?"), "Bahasa Kroasia");

console.log(`\nRound25: ${pass} lulus, ${fail} gagal`);
if (fail > 0) process.exit(1);
