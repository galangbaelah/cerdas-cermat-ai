/**
 * Tests for the v1.2.0 engine-boost solvers (general quiz patterns).
 * Pure local unit tests: no paid AI API calls.
 * Run: npm run test:engine-boost
 */
import { solveLocalMath, solveDeterministicMath } from "../server/localMath";
import {
  solveUnitConversion,
  solveRatioSumDifference,
  solveEngineBoostKnowledge,
  validateAnswerTarget,
} from "../server/engineBoostSolvers";
import { classifyQuestionDifficulty } from "../server/smartDifficultyRouter";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const ans = (q: string) => solveLocalMath(q)?.answer ?? null;

// --- 1. Konversi satuan ---
check("km->meter", ans("2,5 km sama dengan berapa meter?"), "2.500 meter");
check("gram->kg", ans("750 gram sama dengan berapa kilogram?"), "0,75 kg");
check("jam+menit->menit", ans("3 jam 20 menit sama dengan berapa menit?"), "200 menit");
check("celcius->fahrenheit", ans("Suhu 40 derajat Celcius sama dengan berapa derajat Fahrenheit?"), "104°F");
check("fahrenheit->celcius", ans("104 derajat Fahrenheit sama dengan berapa derajat Celcius?"), "40°C");
check("liter->mililiter", ans("2 liter sama dengan berapa mililiter?"), "2.000 mililiter");
check("hektar->m2", ans("5 hektar sama dengan berapa meter persegi?"), "50.000 meter persegi");
check("lusin->buah", ans("3 lusin sama dengan berapa buah?"), "36 buah");
check("windu->tahun", ans("2 windu sama dengan berapa tahun?"), "16 tahun");
check("abad->tahun", ans("1 abad berapa tahun?"), "100 tahun");
check("ton->kg", ans("1,5 ton sama dengan berapa kg?"), "1.500 kg");
check("berapa cm dalam 3 meter", ans("Berapa cm dalam 3 meter?"), "300 cm");
check("konversikan kg ke gram", ans("Konversikan 2 kg ke gram!"), "2.000 gram");
check("tahun->hari", ans("2 tahun sama dengan berapa hari?"), "730 hari");
check("kg+gram->gram", ans("2 kg 500 gram sama dengan berapa gram?"), "2.500 gram");
// Negatif: bukan konversi murni -> solver boost tidak boleh mengambil alih
check("negatif: operasi tambah bukan konversi", solveUnitConversion("2 km ditambah 500 meter sama dengan berapa meter?"), null);
check("negatif: beda dimensi", solveUnitConversion("5 kg sama dengan berapa meter?"), null);
check("negatif: kecepatan bukan konversi", solveUnitConversion("Mobil melaju 60 km/jam selama 2 jam, berapa km jaraknya?"), null);

// --- 2. Debit & volume ---
check("debit->volume", ans("Debit air 5 liter per detik. Berapa liter air mengalir dalam 2 menit?"), "600 liter");
check("debit->waktu isi bak", ans("Bak berisi 600 liter diisi dengan debit 10 liter per menit. Berapa menit sampai penuh?"), "60 menit");
check("volume+waktu->debit", ans("Air sebanyak 600 liter mengalir dalam 10 menit. Berapa debitnya dalam liter per menit?"), "60 liter per menit");

// --- 3. Waktu tempuh ---
check("waktu tempuh jam", ans("Berapa waktu yang dibutuhkan untuk menempuh 150 km dengan kecepatan 50 km/jam?"), "3 jam");
check("waktu tempuh menit", ans("Jarak 90 km ditempuh dengan kecepatan 60 km/jam. Berapa menit waktu yang dibutuhkan?"), "90 menit");

// --- 4. Persen terbalik (harga awal) ---
check("harga awal setelah naik", ans("Sebuah barang naik harga 20% menjadi Rp360.000. Berapa harga awalnya?"), "Rp300.000");
check("harga semula setelah diskon", ans("Setelah didiskon 25% harga sebuah tas menjadi Rp150.000. Berapa harga semula?"), "Rp200.000");
check("harga beli dari untung", ans("Sebuah barang dijual dengan keuntungan 20% seharga Rp240.000. Berapa harga belinya?"), "Rp200.000");

// --- 5. Perbandingan jumlah/selisih ---
check("perbandingan jumlah tanya Budi", ans("Perbandingan uang Ani dan Budi 3:5. Jumlah uang mereka Rp80.000. Berapa uang Budi?"), "Rp50.000");
check("perbandingan jumlah tanya Ani", ans("Perbandingan uang Ani dan Budi 3:5. Jumlah uang mereka Rp80.000. Berapa uang Ani?"), "Rp30.000");
check("perbandingan selisih", ans("Perbandingan kelereng Dodi dan Eko 7:4. Selisih kelereng mereka 15. Berapa kelereng Dodi?"), "35");
check("perbandingan masing-masing", ans("Perbandingan uang Ani dan Budi 3:5. Jumlah uang mereka Rp80.000. Berapa uang masing-masing?"), "Ani Rp30.000, Budi Rp50.000");
check("negatif: pihak ditanya tidak jelas", solveRatioSumDifference("Perbandingan uang Ani dan Budi 3:5. Jumlah uang mereka Rp80.000. Berapa uangnya?"), null);

// --- 6. Skala peta segala arah ---
check("skala: jarak peta dari sebenarnya", ans("Jarak sebenarnya 30 km, skala 1:500.000. Berapa jarak pada peta dalam cm?"), "6 cm");
check("skala: jarak sebenarnya km", ans("Skala peta 1:250.000. Jarak pada peta 4 cm. Berapa jarak sebenarnya dalam km?"), "10 km");
check("skala: cari skala", ans("Jarak sebenarnya 20 km dan jarak pada peta 5 cm. Berapa skala peta tersebut?"), "1 : 400.000");

// --- 7. Harga satuan senilai ---
check("harga satuan naik", ans("3 kg beras harganya Rp45.000. Berapa harga 7 kg beras?"), "Rp105.000");
check("harga satuan terbalik", ans("Harga 1 kg beras Rp15.000. Dengan uang Rp60.000 dapat berapa kg beras?"), "4 kg");

// --- 8. Faktor ---
check("faktor dari 36", ans("Faktor dari 36 adalah apa saja?"), "1, 2, 3, 4, 6, 9, 12, 18, 36");
check("faktorisasi prima 60", ans("Faktorisasi prima dari 60 adalah berapa?"), "2^2 x 3 x 5");
check("kelipatan terbatas", ans("Kelipatan 6 yang kurang dari 40 adalah apa saja?"), "6, 12, 18, 24, 30, 36");

// --- 9. Hari/tanggal ---
check("10 hari lagi dari Rabu", ans("Jika hari ini hari Rabu, 10 hari lagi hari apa?"), "Sabtu");
check("100 hari setelah Senin", ans("100 hari setelah hari Senin adalah hari apa?"), "Rabu");
check("5 hari sebelum Jumat", ans("5 hari sebelum hari Jumat adalah hari apa?"), "Minggu");
check("besok dari Senin", ans("Jika hari ini hari Senin, besok hari apa?"), "Selasa");

// --- 10. Pola bilangan suku berikutnya ---
check("pola kuadratik varian redaksi", ans("Pola bilangan 2, 6, 12, 20, 30 suku berikutnya adalah berapa?"), "42");
check("pola aritmetika", ans("Suku berikutnya dari barisan 5, 9, 13, 17 adalah berapa?"), "21");
check("pola geometri", ans("Suku berikutnya dari pola 3, 6, 12, 24 adalah berapa?"), "48");

// --- 11. Pengetahuan umum stabil ---
check("organ pompa darah", ans("Organ tubuh yang memompa darah adalah apa?"), "Jantung");
check("organ saring darah", ans("Organ tubuh yang menyaring darah adalah apa?"), "Ginjal");
check("organ terbesar", ans("Organ tubuh terbesar manusia adalah apa?"), "Kulit");
check("otak keseimbangan", ans("Bagian otak yang mengatur keseimbangan adalah apa?"), "Otak kecil (serebelum)");
check("vitamin sinar matahari", ans("Vitamin yang dihasilkan kulit dari sinar matahari adalah apa?"), "Vitamin D");
check("gunung tertinggi kedua", ans("Gunung tertinggi kedua di dunia adalah apa?"), "Gunung K2");
check("negara terluas kedua", ans("Negara terluas kedua di dunia adalah negara apa?"), "Kanada");
check("samudra terkecil", ans("Samudra terkecil di dunia adalah apa?"), "Samudra Arktik");
check("penduduk terbanyak", ans("Negara dengan penduduk terbanyak di dunia adalah negara apa?"), "India");
check("penemu teleskop", ans("Siapa penemu teleskop?"), "Hans Lippershey");
check("negatif: negasi tidak dijawab pola positif", solveEngineBoostKnowledge("Organ yang bukan memompa darah adalah apa?"), null);

// --- 12. Bank negara tambahan + nama mirip ---
check("ibu kota Selandia Baru", ans("Ibu kota Selandia Baru adalah kota apa?"), "Wellington");
check("ibu kota Swiss", ans("Ibu kota Swiss adalah kota apa?"), "Bern");
check("mata uang Swiss", ans("Apa mata uang resmi Swiss?"), "Franc Swiss (CHF)");
check("ibu kota Spanyol", ans("Ibu kota Spanyol adalah kota apa?"), "Madrid");
check("ibu kota Pakistan", ans("Ibu kota Pakistan adalah kota apa?"), "Islamabad");
check("ibu kota Iran", ans("Ibu kota Iran adalah kota apa?"), "Teheran");
check("nama mirip: Papua Nugini bukan Jayapura", ans("Ibu kota Papua Nugini adalah kota apa?"), "Port Moresby");
check("regresi: provinsi Papua tetap Jayapura", ans("Apa ibu kota provinsi Papua?"), "Jayapura");
check("regresi: provinsi Kalimantan Timur", ans("Apa ibu kota provinsi Kalimantan Timur?"), "Samarinda");

// --- 13. Validator target jawaban ---
check("validator: rasio untuk jarak peta ditolak", validateAnswerTarget("Berapa jarak pada peta dalam cm?", "1/500000"), false);
check("validator: pecahan untuk uang ditolak", validateAnswerTarget("Berapa uang Budi?", "3/5"), false);
check("validator: tanpa tahun untuk tahun berapa ditolak", validateAnswerTarget("Proklamasi terjadi pada tahun berapa?", "Agustus"), false);
check("validator: jawaban wajar lolos", validateAnswerTarget("Berapa jarak pada peta dalam cm?", "6 cm"), true);
check("validator: TIDAK PASTI lolos", validateAnswerTarget("Juara tahun berapa?", "Tidak Dapat Dipastikan"), true);

// --- 14. Routing ---
check("routing: superlatif berperingkat ke DeepSeek", classifyQuestionDifficulty("Sungai terpanjang ketiga di dunia adalah apa?", "AUTO", false).tier, "SMART_COMPLEX");
check("routing: benua multi-hop ke DeepSeek", classifyQuestionDifficulty("Di benua apa negara Mesir berada?", "AUTO", false).tier, "SMART_COMPLEX");
check("routing: negasi bukanlah ke DeepSeek", classifyQuestionDifficulty("Berikut ini yang bukanlah planet dalam adalah apa?", "AUTO", false).tier, "SMART_COMPLEX");
check("routing regresi: faktual ringkas tetap Groq", classifyQuestionDifficulty("Ibu kota negara Mongolia adalah kota apa?", "AUTO", false).tier, "FAST_SIMPLE");

// --- 15. Regresi solver lama ---
check("regresi: diskon bertingkat", ans("Harga Rp200.000 didiskon 25% lalu didiskon lagi 10%. Berapa harga akhirnya?"), "Rp135.000");
check("regresi: FPB", ans("FPB dari 36 dan 48 adalah berapa?"), "12");
check("regresi: pekerja berbalik nilai", ans("6 pekerja menyelesaikan pekerjaan dalam 10 hari. Berapa hari jika dikerjakan 15 pekerja?"), "4 hari");
check("regresi: jarak dari kecepatan", ans("Mobil melaju 60 km/jam selama 2,5 jam. Berapa jarak yang ditempuh?"), "150 km");
check("regresi: pilihan ganda konversi", solveDeterministicMath("2 km sama dengan berapa meter? A. 200 meter B. 2.000 meter C. 20.000 meter D. 20 meter")?.answer, "B. 2.000 meter");

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
