// Round37: akar fresh28 — gate target/peristiwa bertanggal. Pola umum, bukan hafalan soal.
import { readFileSync } from "fs";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";

let pass = 0, fail = 0;
const check = (n: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? "PASS" : "FAIL"} ${n}: ${JSON.stringify(got)}${ok ? "" : ` != ${JSON.stringify(want)}`}`);
  ok ? pass++ : fail++;
};
const ans = (q: string) => solveLocalGeneralKnowledge(q)?.answer ?? null;

check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);

// Peristiwa bertanggal: tahun mulai konflik, bukan tahun campur tangan asing
check("padri mulai", ans("Perang Padri di Sumatra Barat dimulai pada tahun berapa?"), "1803");
check("padri berakhir", ans("Perang Padri berakhir pada tahun berapa?"), "1838");
check("diponegoro tetap", ans("Perang Diponegoro dimulai pada tahun berapa?"), "1825");

// Presiden saat peristiwa bernama di tahun batas pergantian: peristiwa menentukan
check("nixon pendaratan bulan", ans("Siapa Presiden Amerika Serikat saat manusia pertama mendarat di Bulan pada tahun 1969?"), "Richard Nixon");
check("nixon apollo 11", ans("Siapa Presiden Amerika Serikat ketika Apollo 11 mendarat di Bulan?"), "Richard Nixon");
check("johnson tahun 1968", ans("Siapa Presiden Amerika Serikat pada tahun 1968?"), "Lyndon B. Johnson");
check("tahun batas tanpa peristiwa ambigu", ans("Siapa Presiden Amerika Serikat pada tahun 1969?"), null);

// Target organ tumbuhan vs organel sel
check("organ fotosintesis daun", ans("Organ utama tumbuhan tempat fotosintesis berlangsung adalah apa?"), "Daun");
check("bagian tumbuhan fotosintesis", ans("Bagian tumbuhan yang menjadi tempat utama fotosintesis adalah apa?"), "Daun");
check("organel fotosintesis kloroplas", ans("Organel sel tempat fotosintesis berlangsung adalah apa?"), "Kloroplas");

// Target lembaga legislatif spesifik vs generik
check("legislatif bersama presiden dpr", ans("Lembaga legislatif Indonesia yang anggotanya dipilih melalui pemilu dan bertugas membuat undang-undang bersama Presiden adalah apa?"), "Dewan Perwakilan Rakyat (DPR)");
check("legislatif daerah provinsi", ans("Lembaga legislatif tingkat provinsi di Indonesia adalah apa?"), "Dewan Perwakilan Rakyat Daerah (DPRD)");
check("perwakilan daerah dpd", ans("Lembaga perwakilan daerah dalam sistem ketatanegaraan Indonesia adalah apa?"), "Dewan Perwakilan Daerah (DPD)");

// Hari raya dari petunjuk peringatan, bukan tebakan agama saja
check("waisak", ans("Hari raya umat Buddha untuk memperingati kelahiran, pencerahan, dan wafat Buddha Gautama adalah hari apa?"), "Waisak");
check("nyepi", ans("Hari raya umat Hindu untuk memperingati Tahun Baru Saka dengan menyepi adalah hari apa?"), "Nyepi");
check("natal", ans("Hari raya umat Kristen untuk memperingati kelahiran Yesus Kristus adalah hari apa?"), "Natal");
check("hari raya tak jelas dieskalasi", ans("Hari raya umat Buddha adalah hari apa?"), null);

console.log(`\nRound37: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
