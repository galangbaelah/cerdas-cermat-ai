// Round36: akar fresh27 — gate relasi target (peristiwa vs org, presiden bertanggal,
// ujung rute lawan, frasa bahasa daerah). Pola umum, bukan hafalan soal.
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

// Peristiwa bernama vs tahun berdiri organisasi: jangan tertukar
check("perang bubat", ans("Perang Bubat antara Majapahit dan Sunda terjadi pada tahun berapa?"), "1357");
check("majapahit berdiri tetap", ans("Kerajaan Majapahit berdiri pada tahun berapa?"), "1293");
check("perang tak dikenal dieskalasi", ans("Perang Zebra antara Majapahit dan Sunda terjadi pada tahun berapa?"), null);

// Presiden AS bertanggal/peristiwa, bukan presiden pertama
check("truman akhir pd2", ans("Siapa Presiden Amerika Serikat ketika Perang Dunia II berakhir pada tahun 1945?"), "Harry S. Truman");
check("fdr awal pd2", ans("Siapa Presiden Amerika Serikat ketika Perang Dunia II dimulai?"), "Franklin D. Roosevelt");
check("wilson akhir pd1", ans("Siapa Presiden Amerika Serikat ketika Perang Dunia I berakhir?"), "Woodrow Wilson");
check("lincoln tahun 1863", ans("Siapa Presiden Amerika Serikat pada tahun 1863?"), "Abraham Lincoln");
check("tahun batas ambigu dieskalasi", ans("Siapa Presiden Amerika Serikat pada tahun 1945?"), null);
check("presiden pertama tetap", ans("Siapa presiden pertama Amerika Serikat?"), "George Washington");

// Ujung rute lawan: jawaban bukan ujung yang disebut soal
check("whoosh jakarta ke", ans("Kereta cepat Whoosh menghubungkan Jakarta dengan kota apa?"), "Bandung");
check("whoosh bandung ke", ans("Kereta cepat Whoosh menghubungkan Bandung dengan kota apa?"), "Jakarta");
check("jalur sutra tiongkok benua", ans("Jalur Sutra kuno terutama menghubungkan Tiongkok dengan benua apa?"), "Eropa");
check("jalur sutra eropa benua", ans("Jalur Sutra kuno terutama menghubungkan Eropa dengan benua apa?"), "Asia");

// Frasa bahasa daerah
check("madura terima kasih", ans("Dalam bahasa Madura, ungkapan 'mator sakalangkong' berarti apa?"), "Terima kasih");
check("jawa terima kasih", ans("Ungkapan 'matur nuwun' dalam bahasa Jawa berarti apa?"), "Terima kasih");
check("sunda terima kasih", ans("Dalam bahasa Sunda, 'hatur nuhun' artinya apa?"), "Terima kasih");
check("frasa tak dikenal dieskalasi", ans("Dalam bahasa Madura, ungkapan 'zebra belang' berarti apa?"), null);

console.log(`\nRound36: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
