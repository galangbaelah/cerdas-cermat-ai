// Round27 (2026-12-17): akar fresh19 — tahun bubar organisasi kolonial
// tidak ada di bank lokal, lolos ke AI eksternal yang menukar digit.
// Perbaikan umum: bank timeline sejarah (kolonial/negara/organisasi/
// kerajaan/peristiwa) + solver tahun berdiri/bubar, durasi, abad.
// Property: entitas held-out, jebakan mirip beda jawaban, ambigu/negasi/
// di luar bank menolak (eskalasi), bukan hafalan satu soal.
import { readFileSync } from "node:fs";
import { ENGINE_CACHE_VERSION } from "./learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";
import { solveLocalGeneralKnowledge } from "./localGeneralKnowledge";

let pass = 0, fail = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}: dapat ${JSON.stringify(actual)}, harap ${JSON.stringify(expected)}`); }
}
const gk = (q: string) => solveLocalGeneralKnowledge(q)?.answer ?? null;

console.log("1. Versi/cache sinkron v1.4.19 / .30, tema Sugarbloom utuh:");
check("APP_VERSION_NUMBER", APP_VERSION_NUMBER, "1.4.19");
check("cache client=server", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("cache .30", ENGINE_CACHE_VERSION, "20261215.43");
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
check("package version", pkg.version, "1.4.19");
check("script round27", typeof pkg.scripts["test:round27-fix"], "string");
check("local-all memuat round27", pkg.scripts["test:local-all"].includes("test:round27-fix"), true);
const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
check("tema Sugarbloom tetap", index.includes("#110B14") || index.toLowerCase().includes("sugarbloom"), true);

console.log("2. Organisasi kolonial (target bubar vs berdiri):");
check("VOC bubar", gk("VOC dibubarkan pada tahun berapa?"), "1799");
check("VOC berdiri jebakan", gk("VOC didirikan pada tahun berapa?"), "1602");
check("nama panjang VOC", gk("Perusahaan Hindia Timur Belanda dibubarkan tahun berapa?"), "1799");
check("EIC held-out bubar", gk("East India Company Inggris dibubarkan pada tahun berapa?"), "1874");
check("EIC held-out berdiri", gk("Perusahaan Hindia Timur Inggris didirikan tahun berapa?"), "1600");
check("WIC held-out berdiri", gk("WIC didirikan pada tahun berapa?"), "1621");
check("WIC held-out bubar", gk("Perusahaan Hindia Barat Belanda dibubarkan tahun berapa?"), "1792");
check("durasi VOC", gk("Berapa tahun VOC berdiri?"), "197 tahun");
check("abad bubar VOC", gk("VOC dibubarkan pada abad berapa?"), "Abad ke-18");

console.log("3. Negara/organisasi/kerajaan held-out:");
check("Liga Bangsa-Bangsa bubar", gk("Liga Bangsa-Bangsa dibubarkan pada tahun berapa?"), "1946");
check("Uni Soviet runtuh", gk("Uni Soviet runtuh pada tahun berapa?"), "1991");
check("Ottoman berakhir", gk("Kekaisaran Ottoman berakhir pada tahun berapa?"), "1922");
check("Majapahit runtuh", gk("Kerajaan Majapahit runtuh pada tahun berapa?"), "1527");
check("ASEAN berdiri", gk("ASEAN didirikan pada tahun berapa?"), "1967");
check("ASEAN belum bubar jebakan", gk("ASEAN dibubarkan pada tahun berapa?"), "Belum dibubarkan (masih aktif)");
check("PBB berdiri", gk("PBB didirikan pada tahun berapa?"), "1945");
check("Orde Baru berakhir", gk("Orde Baru berakhir pada tahun berapa?"), "1998");
check("RIS bubar", gk("Republik Indonesia Serikat dibubarkan pada tahun berapa?"), "1950");
check("Tembok Berlin runtuh", gk("Tembok Berlin runtuh pada tahun berapa?"), "1989");
check("Budi Utomo berdiri", gk("Budi Utomo didirikan pada tahun berapa?"), "1908");

console.log("4. Peristiwa mulai vs berakhir (jebakan tahun sama):");
check("Diponegoro mulai", gk("Perang Diponegoro dimulai pada tahun berapa?"), "1825");
check("Diponegoro berakhir", gk("Perang Diponegoro berakhir pada tahun berapa?"), "1830");
check("Tanam Paksa mulai tahun sama", gk("Tanam Paksa dimulai pada tahun berapa?"), "1830");
check("PD II berakhir", gk("Perang Dunia II berakhir pada tahun berapa?"), "1945");
check("PD I mulai", gk("Perang Dunia I dimulai pada tahun berapa?"), "1914");
check("Revolusi Prancis berakhir", gk("Revolusi Prancis berakhir pada tahun berapa?"), "1799");
check("Sumpah Pemuda terjadi", gk("Sumpah Pemuda terjadi pada tahun berapa?"), "1928");

console.log("5. Penolakan: ambigu, negasi, di luar bank, bukan target tahun:");
check("Hindia Timur ambigu menolak", gk("Perusahaan Hindia Timur dibubarkan pada tahun berapa?"), null);
check("kongsi ambigu menolak", gk("Kongsi dagang dibubarkan pada tahun berapa?"), null);
check("negasi menolak", gk("Organisasi apa yang bukan dibubarkan pada tahun 1799?"), null);
check("di luar bank menolak", gk("Kerajaan Atlantis dibubarkan pada tahun berapa?"), null);
check("pendiri bukan tahun menolak", gk("Siapa pendiri VOC?"), null);
check("dua target menolak", gk("VOC didirikan dan dibubarkan pada tahun berapa?"), null);

console.log(`\nRound27: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
