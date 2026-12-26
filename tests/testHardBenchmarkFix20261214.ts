/**
 * Tests for the v1.2.1 hard-benchmark fixes (44/50 -> root causes).
 * Pure local unit tests: no paid AI API calls.
 * Run: npm run test:hard-benchmark-fix
 */
import { solveLocalMath } from "../server/localMath";
import {
  detectUnanchoredAnaphor,
  resolveFollowUpQuery,
  updateSessionContext,
  clearSessionContext,
  inferEntityType,
} from "../server/conversationContext";
import { detectTrapQuestion } from "../server/trapDetector";
import { solveCultureQuery, extractCultureSuku } from "../server/knowledgeGraph";
import { solveBrowserWordMath } from "../src/utils/browserWordMath";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const ans = (q: string) => solveLocalMath(q)?.answer ?? null;

// --- 1. Follow-up context chain Tokyo -> kota itu -> negara tersebut -> gunung itu ---
clearSessionContext("fol-test");
updateSessionContext("fol-test", {
  previousAnswer: "Tokyo",
  previousQuestion: "Apa ibu kota Jepang?",
  activeLocation: { canonicalId: "jepang", name: "Jepang", type: "COUNTRY", matchedAlias: "Jepang", confidence: 1 } as any,
  activeEntity: { canonicalId: "jepang", name: "Jepang", type: "COUNTRY", matchedAlias: "Jepang", confidence: 1 } as any,
});
check("FOL kota itu -> Tokyo", resolveFollowUpQuery("Di pulau apa kota itu berada?", "fol-test").resolvedQuestion, "Di pulau apa Tokyo berada?");
updateSessionContext("fol-test", { previousAnswer: "Pulau Honshu", previousQuestion: "Di pulau apa kota itu berada?" });
check("FOL negara tersebut -> Jepang", resolveFollowUpQuery("Apa nama gunung tertinggi di negara tersebut?", "fol-test").resolvedQuestion, "Apa nama gunung tertinggi di Jepang?");
updateSessionContext("fol-test", { previousAnswer: "Gunung Fuji", previousQuestion: "Apa nama gunung tertinggi di negara tersebut?" });
check("FOL gunung itu -> Gunung Fuji", resolveFollowUpQuery("Kira-kira berapa meter ketinggian gunung itu?", "fol-test").resolvedQuestion, "Kira-kira berapa meter ketinggian Gunung Fuji? (Objek: Gunung Fuji)");
check("infer Puncak Jaya = MOUNTAIN", inferEntityType("Puncak Jaya"), "MOUNTAIN");
clearSessionContext("fol-test");

// --- 2. Context guard false positive ---
check("guard: mata uang Taj Mahal bukan anaphora", detectUnanchoredAnaphor("Apa mata uang negara tempat Taj Mahal berada?"), false);
check("guard: mata uang resmi negara tempat Marrakech bukan anaphora", detectUnanchoredAnaphor("Apa nama mata uang resmi negara tempat kota Marrakech berada?"), false);
check("guard regresi: mata uangnya tetap anaphora", detectUnanchoredAnaphor("Apa mata uangnya?"), true);
check("guard regresi: ibukotanya tetap anaphora", detectUnanchoredAnaphor("Apa ibukotanya?"), true);

// --- 3. Statistics list parsing (", dan" keeps last number) ---
check("browser rata-rata , dan", solveBrowserWordMath("Berapakah rata-rata dari bilangan 8, 12, 16, dan 20?")?.answer, "14");
check("browser median , dan", solveBrowserWordMath("Berapakah median dari data 5, 9, 7, dan 11?")?.answer, "8");
check("server rata-rata , dan", ans("Berapakah rata-rata dari bilangan 8, 12, 16, dan 20?"), "14");

// --- 4. Culture target suku ---
check("Tari Saman suku", ans("Tari Saman berasal dari suku apa di Aceh?"), "Suku Gayo");
check("Tari Piring suku", solveCultureQuery("tari piring berasal dari suku apa", "Tari Piring berasal dari suku apa?")?.answer, "Suku Minangkabau");
check("Tari Saman daerah regresi", solveCultureQuery("tari saman berasal dari mana", "Tari Saman berasal dari mana?")?.answer, "Aceh (Suku Gayo)");
check("extractCultureSuku Gayo", extractCultureSuku("Aceh (Suku Gayo)"), "Suku Gayo");
check("extractCultureSuku tanpa suku", extractCultureSuku("Bali"), null);

// --- 5. Word-problem math local ---
check("diskon persen harga", ans("Sebuah buku seharga Rp180.000 didiskon 25 persen. Berapa rupiah yang harus dibayar?"), "Rp135.000");
check("diskon persen simbol", ans("Harga sebuah tas Rp200.000 didiskon 10%. Berapa yang harus dibayar?"), "Rp180.000");
check("besar diskon", ans("Sebuah baju seharga Rp150.000 didiskon 20 persen. Berapa besar diskonnya?"), "Rp30.000");
check("diskon bertingkat tidak dihijack", ans("Harga Rp200.000 didiskon 25% lalu didiskon lagi 10%. Berapa harga akhirnya?"), "Rp135.000");
check("jarak kecepatan waktu", ans("Sebuah kereta melaju 60 km per jam selama 2,5 jam. Berapa kilometer jarak yang ditempuh?"), "150 km");
check("jarak m/detik", ans("Sebuah mobil bergerak dengan kecepatan 20 m/detik selama 30 detik. Berapa meter jarak yang ditempuh?"), "600 meter");
check("keliling persegi panjang berukuran", ans("Sebuah persegi panjang berukuran 12 cm kali 7 cm. Berapa sentimeter kelilingnya?"), "38 cm");
check("luas persegi panjang berukuran", ans("Sebuah persegi panjang berukuran 12 cm kali 7 cm. Berapa sentimeter persegi luasnya?"), "84 cm persegi");
check("keliling panjang lebar", ans("Persegi panjang dengan panjang 15 cm dan lebar 9 cm. Berapa kelilingnya?"), "48 cm");
check("pekerja angka kata", ans("Tiga pekerja dengan kecepatan sama menyelesaikan sebuah pekerjaan dalam 12 hari. Jika pekerja ditambah menjadi enam orang dengan kecepatan sama, berapa hari pekerjaan itu selesai?"), "6 hari");
check("pekerja angka digit regresi", ans("6 pekerja menyelesaikan pekerjaan dalam 10 hari. Berapa hari jika dikerjakan 15 pekerja?"), "4 hari");
check("bilangan ganjil berurutan terbesar", ans("Jumlah tiga bilangan ganjil berurutan adalah 57. Berapakah bilangan terbesarnya?"), "21");
check("bilangan genap berurutan terkecil", ans("Jumlah empat bilangan genap berurutan adalah 44. Berapakah bilangan terkecilnya?"), "8");
check("bilangan berurutan tengah", ans("Jumlah tiga bilangan berurutan adalah 36. Berapakah bilangan tengahnya?"), "12");

// --- 6. Misconception banner relevance ---
check("banner: konteks AS tidak memicu di soal NTT", detectTrapQuestion("Apa ibu kota Provinsi Nusa Tenggara Timur? (Negara/Tempat: Amerika Serikat)").isTrap, false);
check("banner: soal NTT polos tidak trap", detectTrapQuestion("Apa ibu kota Provinsi Nusa Tenggara Timur?").isTrap, false);
check("banner regresi: ibu kota Australia tetap trap", detectTrapQuestion("Apa ibu kota Australia?").isTrap, true);
check("banner regresi: Musa bahtera tetap trap", detectTrapQuestion("Berapa hewan yang dibawa Nabi Musa ke bahtera?").isTrap, true);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
