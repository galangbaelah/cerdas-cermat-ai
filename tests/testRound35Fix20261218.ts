// Round35: akar fresh26 — target akar kuadrat, permutasi jabatan, Kapolri temporal.
import { readFileSync } from "fs";
import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import { resolveDatedOfficialFact } from "../server/temporalEngine";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";

let pass = 0, fail = 0;
const check = (n: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? "PASS" : "FAIL"} ${n}: ${JSON.stringify(got)}${ok ? "" : ` != ${JSON.stringify(want)}`}`);
  ok ? pass++ : fail++;
};
const wm = (q: string) => solveBrowserWordMath(q)?.answer ?? null;

check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);

// Kuadrat target akar: positif/negatif/terbesar/terkecil, variasi angka+redaksi
check("akar positif", wm("Akar positif dari persamaan x² − 5x − 14 = 0 adalah berapa?"), "7");
check("akar negatif", wm("Akar negatif dari persamaan x² - 3x - 10 = 0 adalah berapa?"), "-2");
check("akar positif koefisien", wm("Berapakah akar positif persamaan 2x² - 10x + 12 = 0?"), "2 dan 3");
check("akar negatif dua-duanya", wm("Akar negatif dari x² + 7x + 12 = 0 adalah berapa?"), "-4 dan -3");
check("akar positif tidak ada ditolak", wm("Akar positif dari x² + 7x + 12 = 0 adalah berapa?"), null);
check("akar terbesar tetap", wm("Akar terbesar dari x² - 7x + 12 = 0 adalah berapa?"), "4");
check("akar terkecil tetap", wm("Akar terkecil dari x² - 7x + 12 = 0 adalah berapa?"), "3");
check("akar-akar tetap", wm("Berapakah akar-akar persamaan x² - 9 = 0?"), "-3 dan 3");

// Permutasi jabatan berurutan: P(n,k), variasi n/k/jabatan/redaksi
check("ketua wakil 8", wm("Dari 8 siswa akan dipilih seorang ketua dan seorang wakil ketua yang berbeda. Ada berapa susunan yang mungkin?"), "56 susunan");
check("ketua wakil sekretaris 10", wm("Dari 10 orang dipilih ketua, wakil ketua, dan sekretaris yang berbeda. Berapa banyak susunan yang mungkin?"), "720 susunan");
check("juara 1 2 dari 6", wm("Dari 6 peserta dipilih juara 1 dan juara 2 yang berbeda. Ada berapa susunan?"), "30 susunan");
check("permutasi eksplisit", wm("Berapa nilai permutasi 7P3?"), "210");
check("kombinasi bukan permutasi jabatan", wm("Dari 8 siswa dipilih 2 siswa sebagai delegasi tanpa jabatan. Ada berapa susunan yang mungkin?"), null);
check("jabatan melebihi orang ditolak", wm("Dari 2 siswa dipilih ketua, wakil ketua, dan sekretaris yang berbeda. Ada berapa susunan?"), null);

// Kapolri temporal: sesudah 1 Okt 2026 Suyudi, sebelumnya Listyo, wakapolri bukan kapolri
const kapolri = (q: string, d: string) => resolveDatedOfficialFact(q, new Date(`${d}T00:00:00Z`))?.answer ?? null;
check("kapolri des 2026", kapolri("Siapa Kapolri saat ini?", "2026-12-18"), "Jenderal Polisi Suyudi Ario Seto");
check("kapolri sep 2026", kapolri("Siapa Kapolri saat ini?", "2026-09-15"), "Jenderal Polisi Listyo Sigit Prabowo");
check("kapolri desember 2026 eksplisit", kapolri("Siapa Kapolri pada Desember 2026?", "2026-12-18"), "Jenderal Polisi Suyudi Ario Seto");
check("wakapolri ditolak", kapolri("Siapa Wakapolri saat ini?", "2026-12-18"), null);

console.log(`\nRound35: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
