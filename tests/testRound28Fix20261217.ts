// Round28: optimasi kecepatan pipeline lokal (precompute kandidat entitas,
// Levenshtein dua baris, debounce prefetch, warm-up boot). Perilaku jawaban
// harus identik; yang berubah hanya latensi.
import { resolveAllEntities, levenshteinDistance } from "../server/entityResolver";
import { tryLocalCerdasCermatFast } from "../server/aiEngine";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
let pass = 0, fail = 0;
const check = (n: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.log("FAIL", n, "got", got, "want", want); }
};
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
// Levenshtein dua baris = hasil klasik
check("lev sama", levenshteinDistance("jepang", "jepang"), 0);
check("lev typo1", levenshteinDistance("jepng", "jepang"), 1);
check("lev kitten", levenshteinDistance("kitten", "sitting"), 3);
check("lev kosong", levenshteinDistance("", "abc"), 3);
// Resolusi entitas identik: exact, alias, typo, guard presiden negara lain
const ids = (q: string) => resolveAllEntities(q).map((e) => e.canonicalId);
check("entitas jepang", ids("Ibu kota Jepang apa?").includes("jepang"), true);
check("entitas alias egypt", ids("Ibu kota Egypt apa?").includes("mesir"), true);
check("entitas typo", ids("Ibu kota Jepangg apa?").includes("jepang"), true);
check("entitas multi", ids("Negara berbatasan Malaysia dan Indonesia?").includes("malaysia") || ids("Negara berbatasan Malaysia dan Indonesia?").includes("indonesia"), true);
// Jawaban lokal tidak berubah
const fast = async (q: string) => (await tryLocalCerdasCermatFast(q))?.answer ?? null;
check("voc tetap", await fast("VOC dibubarkan pada tahun berapa?"), "1799");
check("wellington tetap", await fast("Ibu kota Selandia Baru adalah kota apa?"), "Wellington");
check("persen tetap", await fast("Berapakah 15% dari 2400?"), "360");
// Anggaran latensi pipeline lokal hangat: rata-rata 10 soal x5 < 50ms
const qs = ["VOC dibubarkan pada tahun berapa?","Ibu kota Selandia Baru adalah kota apa?","Mata uang negara Swiss adalah apa?","Planet terdekat dari Matahari adalah planet apa?","Berapakah 15% dari 2400?"];
for (const q of qs) await fast(q);
const t = performance.now(); let n = 0;
for (let k = 0; k < 5; k++) for (const q of qs) { await fast(q); n++; }
const avg = (performance.now() - t) / n;
console.log(`latensi lokal hangat avg ${avg.toFixed(2)}ms n=${n}`);
check("latensi <50ms", avg < 50, true);
console.log(`round28: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
