// Round34: jawaban anagram eksternal wajib multiset huruf persis kata asal
// dan beda kata. Akar live v1.4.36: anagram "melati" lolos ke DeepSeek lalu
// dijawab "timah" (huruf tidak sama). Validator menolak -> abstain.
import { readFileSync } from "fs";
import { extractAnagramSource, validateAnagramAnswer } from "../server/anagramValidator";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";

let passed = 0, failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${JSON.stringify(actual)}${ok ? "" : ` != ${JSON.stringify(expected)}`}`);
  ok ? passed++ : failed++;
}
const valid = (q: string, a: string) => validateAnagramAnswer(q, a).valid;
const applicable = (q: string, a: string) => validateAnagramAnswer(q, a).applicable;

// Versi/cache sinkron v1.4.36 / .36
check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);

// Ekstraksi kata asal (variasi redaksi)
check("sumber melati", extractAnagramSource("Kata apa anagram dari melati yang berarti logam?"), "melati");
check("sumber berkutip", extractAnagramSource("Anagram dari 'dapur' adalah kata apa?"), "dapur");
check("sumber huruf acak strip", extractAnagramSource("Huruf acak: I-T-A-L-E-M"), "italem");
check("sumber susun kata", extractAnagramSource("Susun kata acak: A-K-J-A-R-T-A"), "akjarta");
check("bukan anagram null", extractAnagramSource("Ibu kota provinsi Kalimantan Utara apa?"), null);

// Jawaban huruf meleset ditolak (kasus live + variasi)
check("timah untuk melati ditolak", valid("Kata apa anagram dari melati yang berarti logam?", "timah"), false);
check("kata asal diulang ditolak", valid("Anagram dari melati adalah kata apa?", "MELATI"), false);
check("huruf kurang ditolak", valid("Anagram dari dapur adalah kata apa?", "dapu"), false);
check("huruf lebih ditolak", valid("Anagram dari dapur adalah kata apa?", "padura"), false);
check("huruf tertukar satu ditolak", valid("Anagram dari sekolah adalah kata apa?", "sekolahx"), false);

// Anagram sah diterima
check("metal sah untuk melati? huruf beda", valid("Kata apa anagram dari melati yang berarti logam?", "metal"), false);
check("padur sah untuk dapur", valid("Anagram dari dapur adalah kata apa?", "padur"), true);
check("jakarta sah huruf acak", valid("Susun kata acak: A-K-J-A-R-T-A", "JAKARTA"), true);
check("melati sah dari huruf acak", valid("Huruf acak: I-T-A-L-E-M", "MELATI"), true);
check("frasa dua kata sah", valid("Anagram dari 'taman sari' adalah apa?", "sari taman"), true);
check("jawaban berlabel opsi sah", valid("Anagram dari dapur adalah kata apa?", "B. padur"), true);

// Abstain selalu lolos; soal non-anagram tidak disentuh
check("abstain lolos", valid("Anagram dari melati adalah kata apa?", "TIDAK PASTI"), true);
check("non-anagram tidak applicable", applicable("Siapa presiden pertama Indonesia?", "Soekarno"), false);
check("non-anagram tetap valid", valid("Siapa presiden pertama Indonesia?", "Soekarno"), true);

console.log(`\nRound34: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
