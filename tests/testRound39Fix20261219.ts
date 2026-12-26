// Round39: akar fresh30 + regression r36 — matcher status IKN kata kerja
// berfungsi/ditempati, DYNASTY komposit menghormati kualifikasi era,
// Hukum Newton dari deskripsi, pemimpin Serangan Umum vs Panglima Besar.
// Pola umum, bukan hafalan soal benchmark.
import { readFileSync } from "fs";
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import { resolveDatedOfficialStatusMilestone } from "../server/temporalEngine";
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
const ans = (q: string) => processDeepReasoningGraph(q, parseUniversalQuestionIR(q))?.answer ?? null;
const local = (q: string) => solveLocalGeneralKnowledge(q)?.answer ?? null;
const ikn = (q: string) => resolveDatedOfficialStatusMilestone(q)?.answer ?? null;

check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);

// IKN: variasi kata kerja status -> Belum ada
check("ikn berfungsi", ikn("Apakah Ibu Kota Nusantara sudah berfungsi sebagai ibu kota negara Indonesia?"), "Belum ada");
check("ikn ditempati", ikn("Apakah IKN sudah ditempati sebagai ibu kota negara?"), "Belum ada");
check("ikn beroperasi", ikn("Sudahkah Ibu Kota Nusantara beroperasi sebagai ibu kota Indonesia?"), "Belum ada");
check("ikn menjadi tetap", ikn("Apakah IKN sudah resmi menjadi ibu kota negara Indonesia?"), "Belum ada");
// Jebakan: atribut lain IKN tidak boleh Belum ada
check("ikn provinsi bukan belum", ikn("Ibu Kota Nusantara terletak di provinsi apa?"), null);
check("ikn kapan bukan belum", ikn("Kapan Ibu Kota Nusantara mulai berfungsi sebagai ibu kota negara?"), null);

// DYNASTY komposit + kualifikasi era
check("tembok abad 15 ming", ans("Dinasti yang membangun Tembok Besar Tiongkok secara besar-besaran pada abad ke-15 adalah Dinasti apa?"), "Dinasti Ming");
check("tembok abad 16 ming", ans("Pada abad ke-16, pembangunan Tembok Besar Tiongkok dilanjutkan oleh dinasti apa?"), "Dinasti Ming");
check("tembok pertama qin", ans("Dinasti yang pertama kali menghubungkan Tembok Besar Tiongkok di bawah Qin Shi Huang adalah dinasti apa?"), "Dinasti Qin");
check("tembok tanpa era komposit", ans("Tembok Besar Tiongkok dibangun oleh dinasti apa?"), "Dinasti Qin (dilanjutkan Dinasti Ming)");

// Hukum Newton dari deskripsi
check("newton aksi reaksi", local("Hukum Newton yang menyatakan aksi menimbulkan reaksi sama besar berlawanan arah adalah hukum ke berapa?"), "Hukum Newton III");
check("newton kelembaman", local("Hukum Newton tentang kelembaman benda adalah hukum ke berapa?"), "Hukum Newton I");
check("newton percepatan", local("Hukum Newton yang menghubungkan percepatan dengan gaya dan massa adalah hukum ke berapa?"), "Hukum Newton II");
check("newton bunyi iii", local("Apa bunyi hukum Newton tentang aksi dan reaksi?"), "Setiap aksi menimbulkan reaksi yang sama besar dan berlawanan arah");

// Serangan Umum: pemimpin serangan vs Panglima Besar
check("serangan umum pemimpin", local("Siapa yang memimpin Serangan Umum 1 Maret 1949 di Yogyakarta?"), "Letnan Kolonel Soeharto");
check("serangan umum komandan variasi", local("Komandan pasukan Indonesia dalam Serangan Umum Yogyakarta tahun 1949 adalah siapa?"), "Letnan Kolonel Soeharto");
check("panglima besar jebakan", local("Siapa Panglima Besar TNI pada masa Serangan Umum 1 Maret 1949?"), "Jenderal Soedirman");
check("serangan umum tanggal bukan orang", local("Serangan Umum di Yogyakarta terjadi pada tanggal berapa?") === "Letnan Kolonel Soeharto", false);

console.log(`\nRound39: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
