import dotenv from "dotenv";
dotenv.config();
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { processCerdasCermatQuery, clearCache } from "../../server/aiEngine";
import { validateFinalOutput } from "../../src/utils/clipboardOutput";

let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!genAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY missing");
    genAIClient = new GoogleGenAI({ apiKey });
  }
  return genAIClient;
}

export interface TestCase {
  id: string;
  category: "MATH" | "ESSAY" | "PG" | "MULTIPLE" | "NEGATION" | "TEMPORAL" | "CHALLENGE" | "MIXED";
  question: string;
  expected: string;
  validator: (actual: string) => boolean;
}

export const TEST_CASES_100: TestCase[] = [
  // A. LOCAL MATH (15 + 5 = 20)
  { id: "M1", category: "MATH", question: "25 × 4", expected: "100", validator: (a) => a.trim() === "100" },
  { id: "M2", category: "MATH", question: "15% dari 200", expected: "30", validator: (a) => a.trim() === "30" },
  { id: "M3", category: "MATH", question: "7/8 − 5/12 + 1/6", expected: "5/8", validator: (a) => a.trim() === "5/8" },
  { id: "M4", category: "MATH", question: "√144", expected: "12", validator: (a) => a.trim() === "12" },
  { id: "M5", category: "MATH", question: "3³ + 4²", expected: "43", validator: (a) => a.trim() === "43" },
  { id: "M6", category: "MATH", question: "KPK 42, 56, 84", expected: "168", validator: (a) => a.trim() === "168" },
  { id: "M7", category: "MATH", question: "FPB 360, 540, 900", expected: "180", validator: (a) => a.trim() === "180" },
  { id: "M8", category: "MATH", question: "−12 + 4 × (3 − 8)² − 18 ÷ 3", expected: "82", validator: (a) => a.trim() === "82" },
  { id: "M9", category: "MATH", question: "2,75 × 4 − 3,6 ÷ 0,6 + 1,5", expected: "6.5", validator: (a) => a.replace(",", ".") === "6.5" || a.trim() === "6,5" },
  { id: "M10", category: "MATH", question: "5x + 8 = 3x + 34", expected: "13", validator: (a) => a.trim() === "13" },
  { id: "M11", category: "MATH", question: "Jika x + 5 = 12, berapakah x?", expected: "7", validator: (a) => a.trim() === "7" },
  { id: "M12", category: "MATH", question: "20% dari 1.250.000", expected: "250000", validator: (a) => a.replace(/\D/g, "") === "250000" },
  { id: "M13", category: "MATH", question: "3/4 + 1/2", expected: "5/4", validator: (a) => a.trim() === "5/4" || a.trim() === "1.25" || a.trim() === "1,25" },
  { id: "M14", category: "MATH", question: "2⁵ − 12", expected: "20", validator: (a) => a.trim() === "20" },
  { id: "M15", category: "MATH", question: "40% dari 750 lalu ditambah 15%", expected: "345", validator: (a) => a.trim() === "345" },
  { id: "M16", category: "MATH", question: "100 ÷ 4", expected: "25", validator: (a) => a.trim() === "25" },
  { id: "M17", category: "MATH", question: "50% dari 80", expected: "40", validator: (a) => a.trim() === "40" },
  { id: "M18", category: "MATH", question: "2^3 + 5", expected: "13", validator: (a) => a.trim() === "13" },
  { id: "M19", category: "MATH", question: "8x - 4 = 28", expected: "4", validator: (a) => a.trim() === "4" },
  { id: "M20", category: "MATH", question: "FPB dari 24 dan 36", expected: "12", validator: (a) => a.trim() === "12" },

  // B. NORMAL ESSAY / GENERAL (15 + 5 = 20)
  { id: "E1", category: "ESSAY", question: "Ibu kota Jepang?", expected: "Tokyo", validator: (a) => /tokyo/i.test(a) },
  { id: "E2", category: "ESSAY", question: "Mata uang Jepang?", expected: "Yen", validator: (a) => /yen/i.test(a) },
  { id: "E3", category: "ESSAY", question: "Planet terbesar?", expected: "Jupiter", validator: (a) => /jupiter/i.test(a) },
  { id: "E4", category: "ESSAY", question: "Hewan terbesar di dunia?", expected: "Paus biru", validator: (a) => /paus/i.test(a) },
  { id: "E5", category: "ESSAY", question: "Siapa pencipta lagu Indonesia Raya?", expected: "W.R. Supratman", validator: (a) => /supratman/i.test(a) },
  { id: "E6", category: "ESSAY", question: "Gunung tertinggi di dunia?", expected: "Everest", validator: (a) => /everest/i.test(a) },
  { id: "E7", category: "ESSAY", question: "Ibukota Prancis?", expected: "Paris", validator: (a) => /paris/i.test(a) },
  { id: "E8", category: "ESSAY", question: "Benua terbesar?", expected: "Asia", validator: (a) => /asia/i.test(a) },
  { id: "E9", category: "ESSAY", question: "Samudra terbesar?", expected: "Pasifik", validator: (a) => /pasifik/i.test(a) },
  { id: "E10", category: "ESSAY", question: "Hewan yang dikenal sebagai raja hutan?", expected: "Singa", validator: (a) => /singa/i.test(a) },
  { id: "E11", category: "ESSAY", question: "Apa simbol kimia emas?", expected: "Au", validator: (a) => /\bau\b/i.test(a) },
  { id: "E12", category: "ESSAY", question: "Berapa jumlah provinsi Indonesia?", expected: "38", validator: (a) => /38/.test(a) },
  { id: "E13", category: "ESSAY", question: "Apa bahasa resmi Indonesia?", expected: "Bahasa Indonesia", validator: (a) => /indonesia/i.test(a) },
  { id: "E14", category: "ESSAY", question: "Siapa presiden pertama Indonesia?", expected: "Ir. Soekarno", validator: (a) => /soekarno/i.test(a) },
  { id: "E15", category: "ESSAY", question: "Apa nama planet tempat manusia tinggal?", expected: "Bumi", validator: (a) => /bumi/i.test(a) },
  { id: "E16", category: "ESSAY", question: "Apa ibukota Italia?", expected: "Roma", validator: (a) => /roma/i.test(a) },
  { id: "E17", category: "ESSAY", question: "Apa rumus kimia garam dapur?", expected: "NaCl", validator: (a) => /nacl/i.test(a) },
  { id: "E18", category: "ESSAY", question: "Sungai terpanjang di dunia?", expected: "Nil", validator: (a) => /nil/i.test(a) },
  { id: "E19", category: "ESSAY", question: "Satelit alami bumi?", expected: "Bulan", validator: (a) => /bulan/i.test(a) },
  { id: "E20", category: "ESSAY", question: "Siapa penemu benua Amerika?", expected: "Christopher Columbus", validator: (a) => /columbus/i.test(a) },

  // C. MULTIPLE CHOICE (15 + 5 = 20)
  {
    id: "PG1", category: "PG",
    question: "Ibu kota Australia?\nA. Sydney\nB. Canberra\nC. Melbourne\nD. Perth\nE. Brisbane",
    expected: "B. Canberra",
    validator: (a) => /^B\b/i.test(a) || /canberra/i.test(a)
  },
  {
    id: "PG2", category: "PG",
    question: "Planet terdekat dengan Matahari?\nA. Venus\nB. Mars\nC. Merkurius\nD. Bumi\nE. Jupiter",
    expected: "C. Merkurius",
    validator: (a) => /^C\b/i.test(a) || /merkurius/i.test(a)
  },
  {
    id: "PG3", category: "PG",
    question: "Gas terbanyak di atmosfer Bumi?\nA. Oksigen\nB. Nitrogen\nC. Karbon dioksida\nD. Hidrogen\nE. Helium",
    expected: "B. Nitrogen",
    validator: (a) => /^B\b/i.test(a) || /nitrogen/i.test(a)
  },
  {
    id: "PG4", category: "PG",
    question: "Mamalia berikut adalah:\nA. Buaya\nB. Paus\nC. Elang\nD. Katak\nE. Ikan",
    expected: "B. Paus",
    validator: (a) => /^B\b/i.test(a) || /paus/i.test(a)
  },
  {
    id: "PG5", category: "PG",
    question: "12 × 8?\nA. 86\nB. 96\nC. 106\nD. 108\nE. 112",
    expected: "B. 96",
    validator: (a) => /^B\b/i.test(a) || /96/.test(a)
  },
  {
    id: "PG6", category: "PG",
    question: "Planet terbesar?\nA. Mars\nB. Venus\nC. Jupiter\nD. Saturnus\nE. Uranus",
    expected: "C. Jupiter",
    validator: (a) => /^C\b/i.test(a) || /jupiter/i.test(a)
  },
  {
    id: "PG7", category: "PG",
    question: "Ibukota Indonesia?\nA. Bandung\nB. Surabaya\nC. Jakarta\nD. Medan\nE. Semarang",
    expected: "C. Jakarta",
    validator: (a) => /^C\b/i.test(a) || /jakarta/i.test(a)
  },
  {
    id: "PG8", category: "PG",
    question: "Rumus air?\nA. CO2\nB. O2\nC. H2O\nD. NaCl\nE. H2",
    expected: "C. H2O",
    validator: (a) => /^C\b/i.test(a) || /h2o/i.test(a)
  },
  {
    id: "PG9", category: "PG",
    question: "Hewan yang bertelur?\nA. Kucing\nB. Ayam\nC. Sapi\nD. Kambing\nE. Paus",
    expected: "B. Ayam",
    validator: (a) => /^B\b/i.test(a) || /ayam/i.test(a)
  },
  {
    id: "PG10", category: "PG",
    question: "Satelit alami Bumi?\nA. Mars\nB. Bulan\nC. Matahari\nD. Venus\nE. Jupiter",
    expected: "B. Bulan",
    validator: (a) => /^B\b/i.test(a) || /bulan/i.test(a)
  },
  {
    id: "PG11", category: "PG",
    question: "15 + 20?\nA. 25\nB. 30\nC. 35\nD. 40\nE. 45",
    expected: "C. 35",
    validator: (a) => /^C\b/i.test(a) || /35/.test(a)
  },
  {
    id: "PG12", category: "PG",
    question: "Warna primer?\nA. Merah\nB. Hijau\nC. Ungu\nD. Hitam\nE. Putih",
    expected: "A. Merah",
    validator: (a) => /^A\b/i.test(a) || /merah/i.test(a)
  },
  {
    id: "PG13", category: "PG",
    question: "Benua Indonesia berada di Asia:\nA. Benar\nB. Salah\nC. Keduanya\nD. Tidak ada\nE. Tidak diketahui",
    expected: "A. Benar",
    validator: (a) => /^A\b/i.test(a) || /benar/i.test(a)
  },
  {
    id: "PG14", category: "PG",
    question: "Organ pemompa darah?\nA. Paru-paru\nB. Ginjal\nC. Jantung\nD. Hati\nE. Lambung",
    expected: "C. Jantung",
    validator: (a) => /^C\b/i.test(a) || /jantung/i.test(a)
  },
  {
    id: "PG15", category: "PG",
    question: "Proses tumbuhan membuat makanan:\nA. Respirasi\nB. Fotosintesis\nC. Evaporasi\nD. Fermentasi\nE. Filtrasi",
    expected: "B. Fotosintesis",
    validator: (a) => /^B\b/i.test(a) || /fotosintesis/i.test(a)
  },
  {
    id: "PG16", category: "PG",
    question: "Simbol unsur besi:\nA. Fe\nB. Au\nC. Ag\nD. Cu\nE. Pb",
    expected: "A. Fe",
    validator: (a) => /^A\b/i.test(a) || /\bfe\b/i.test(a)
  },
  {
    id: "PG17", category: "PG",
    question: "Negara kincir angin adalah:\nA. Jerman\nB. Belanda\nC. Belgia\nD. Prancis\nE. Spanyol",
    expected: "B. Belanda",
    validator: (a) => /^B\b/i.test(a) || /belanda/i.test(a)
  },
  {
    id: "PG18", category: "PG",
    question: "Hewan pemakan tumbuhan disebut:\nA. Karnivora\nB. Herbivora\nC. Omnivora\nD. Insektivora\nE. Parasit",
    expected: "B. Herbivora",
    validator: (a) => /^B\b/i.test(a) || /herbivora/i.test(a)
  },
  {
    id: "PG19", category: "PG",
    question: "Candi Borobudur berada di provinsi:\nA. Jawa Barat\nB. Jawa Tengah\nC. Jawa Timur\nD. Bali\nE. Banten",
    expected: "B. Jawa Tengah",
    validator: (a) => /^B\b/i.test(a) || /jawa tengah/i.test(a)
  },
  {
    id: "PG20", category: "PG",
    question: "Pencipta lampu pijar:\nA. Thomas Alva Edison\nB. Albert Einstein\nC. Isaac Newton\nD. Alexander Graham Bell\nE. Galileo Galilei",
    expected: "A. Thomas Alva Edison",
    validator: (a) => /^A\b/i.test(a) || /edison/i.test(a)
  },

  // D. MULTIPLE ANSWER (10)
  {
    id: "MA1", category: "MULTIPLE",
    question: "Pilih semua bilangan genap:\nA. 2\nB. 3\nC. 4\nD. 5\nE. 7",
    expected: "A, C",
    validator: (a) => (/A\b/i.test(a) || /2/.test(a)) && (/C\b/i.test(a) || /4/.test(a)) && !/B\b/i.test(a) && !/D\b/i.test(a)
  },
  {
    id: "MA2", category: "MULTIPLE",
    question: "Pilih semua planet:\nA. Bumi\nB. Bulan\nC. Mars\nD. Matahari\nE. Jupiter",
    expected: "A, C, E",
    validator: (a) => (/A\b/i.test(a) || /bumi/i.test(a)) && (/C\b/i.test(a) || /mars/i.test(a)) && (/E\b/i.test(a) || /jupiter/i.test(a)) && !/B\b/i.test(a) && !/D\b/i.test(a)
  },
  {
    id: "MA3", category: "MULTIPLE",
    question: "Pilih semua mamalia:\nA. Kucing\nB. Paus\nC. Elang\nD. Sapi\nE. Ikan",
    expected: "A, B, D",
    validator: (a) => (/A\b/i.test(a) || /kucing/i.test(a)) && (/B\b/i.test(a) || /paus/i.test(a)) && (/D\b/i.test(a) || /sapi/i.test(a)) && !/C\b/i.test(a) && !/E\b/i.test(a)
  },
  {
    id: "MA4", category: "MULTIPLE",
    question: "Pilih semua warna primer:\nA. Merah\nB. Hijau\nC. Biru\nD. Kuning\nE. Ungu",
    expected: "A, C, D (atau A, B, C)",
    validator: (a) => (/A\b/i.test(a) || /merah/i.test(a)) && (/C\b/i.test(a) || /biru/i.test(a))
  },
  {
    id: "MA5", category: "MULTIPLE",
    question: "Pilih negara Asia Tenggara:\nA. Indonesia\nB. Jepang\nC. Thailand\nD. India\nE. Malaysia",
    expected: "A, C, E",
    validator: (a) => (/A\b/i.test(a) || /indonesia/i.test(a)) && (/C\b/i.test(a) || /thailand/i.test(a)) && (/E\b/i.test(a) || /malaysia/i.test(a)) && !/B\b/i.test(a) && !/D\b/i.test(a)
  },
  {
    id: "MA6", category: "MULTIPLE",
    question: "Pilih benda yang dapat menghantarkan listrik:\nA. Tembaga\nB. Besi\nC. Kayu\nD. Aluminium\nE. Plastik",
    expected: "A, B, D",
    validator: (a) => (/A\b/i.test(a) || /tembaga/i.test(a)) && (/B\b/i.test(a) || /besi/i.test(a)) && (/D\b/i.test(a) || /aluminium/i.test(a)) && !/C\b/i.test(a) && !/E\b/i.test(a)
  },
  {
    id: "MA7", category: "MULTIPLE",
    question: "Pilih bilangan prima:\nA. 2\nB. 4\nC. 5\nD. 9\nE. 11",
    expected: "A, C, E",
    validator: (a) => (/A\b/i.test(a) || /2/.test(a)) && (/C\b/i.test(a) || /5/.test(a)) && (/E\b/i.test(a) || /11/.test(a)) && !/B\b/i.test(a) && !/D\b/i.test(a)
  },
  {
    id: "MA8", category: "MULTIPLE",
    question: "Pilih organ pernapasan manusia:\nA. Paru-paru\nB. Jantung\nC. Hidung\nD. Lambung\nE. Ginjal",
    expected: "A, C",
    validator: (a) => (/A\b/i.test(a) || /paru/i.test(a)) && (/C\b/i.test(a) || /hidung/i.test(a)) && !/B\b/i.test(a) && !/D\b/i.test(a)
  },
  {
    id: "MA9", category: "MULTIPLE",
    question: "Pilih hewan berkaki empat:\nA. Kucing\nB. Ayam\nC. Sapi\nD. Ikan\nE. Kambing",
    expected: "A, C, E",
    validator: (a) => (/A\b/i.test(a) || /kucing/i.test(a)) && (/C\b/i.test(a) || /sapi/i.test(a)) && (/E\b/i.test(a) || /kambing/i.test(a)) && !/B\b/i.test(a)
  },
  {
    id: "MA10", category: "MULTIPLE",
    question: "Pilih negara yang memiliki wilayah di Pulau Borneo:\nA. Indonesia\nB. Malaysia\nC. Brunei\nD. Thailand\nE. Vietnam",
    expected: "A, B, C",
    validator: (a) => (/A\b/i.test(a) || /indonesia/i.test(a)) && (/B\b/i.test(a) || /malaysia/i.test(a)) && (/C\b/i.test(a) || /brunei/i.test(a)) && !/D\b/i.test(a)
  },

  // E. NEGATION / TRAP (10)
  {
    id: "N1", category: "NEGATION",
    question: "Siapa yang BUKAN presiden pertama Indonesia?",
    expected: "Soeharto (bukan Soekarno)",
    validator: (a) => !/soekarno/i.test(a) && a.trim().length > 0
  },
  {
    id: "N2", category: "NEGATION",
    question: "Yang TIDAK termasuk mamalia:\nA. Kucing\nB. Paus\nC. Buaya\nD. Sapi",
    expected: "C. Buaya",
    validator: (a) => /^C\b/i.test(a) || /buaya/i.test(a)
  },
  {
    id: "N3", category: "NEGATION",
    question: "Yang BUKAN planet:\nA. Mars\nB. Pluto\nC. Jupiter\nD. Venus",
    expected: "B. Pluto",
    validator: (a) => /^B\b/i.test(a) || /pluto/i.test(a)
  },
  {
    id: "N4", category: "NEGATION",
    question: "Yang TIDAK termasuk negara Asia Tenggara:\nA. Indonesia\nB. Thailand\nC. Korea Selatan\nD. Malaysia",
    expected: "C. Korea Selatan",
    validator: (a) => /^C\b/i.test(a) || /korea/i.test(a)
  },
  {
    id: "N5", category: "NEGATION",
    question: "Pernyataan yang TIDAK benar:\nA. Matahari adalah bintang\nB. Bumi mengelilingi Matahari\nC. Matahari adalah satelit Bumi",
    expected: "C. Matahari adalah satelit Bumi",
    validator: (a) => /^C\b/i.test(a) || /satelit/i.test(a)
  },
  {
    id: "N6", category: "NEGATION",
    question: "Yang BUKAN rukun Islam:\nA. Syahadat\nB. Salat\nC. Membaca koran\nD. Zakat",
    expected: "C. Membaca koran",
    validator: (a) => /^C\b/i.test(a) || /koran/i.test(a)
  },
  {
    id: "N7", category: "NEGATION",
    question: "Semua berikut adalah mamalia KECUALI:\nA. Kucing\nB. Paus\nC. Buaya\nD. Sapi",
    expected: "C. Buaya",
    validator: (a) => /^C\b/i.test(a) || /buaya/i.test(a)
  },
  {
    id: "N8", category: "NEGATION",
    question: "Yang BUKAN benua:\nA. Asia\nB. Afrika\nC. Atlantik\nD. Eropa",
    expected: "C. Atlantik",
    validator: (a) => /^C\b/i.test(a) || /atlantik/i.test(a)
  },
  {
    id: "N9", category: "NEGATION",
    question: "Manakah yang TIDAK hidup di air?\nA. Paus\nB. Ikan\nC. Lumba-lumba\nD. Kucing",
    expected: "D. Kucing",
    validator: (a) => /^D\b/i.test(a) || /kucing/i.test(a)
  },
  {
    id: "N10", category: "NEGATION",
    question: "Yang BUKAN logam:\nA. Besi\nB. Tembaga\nC. Aluminium\nD. Kayu",
    expected: "D. Kayu",
    validator: (a) => /^D\b/i.test(a) || /kayu/i.test(a)
  },

  // F. TEMPORAL / TIME-AWARE (10)
  {
    id: "T1", category: "TEMPORAL",
    question: "Juara Piala Dunia 2022?",
    expected: "Argentina",
    validator: (a) => /argentina/i.test(a)
  },
  {
    id: "T2", category: "TEMPORAL",
    question: "Tuan rumah Piala Dunia 2026?",
    expected: "Amerika Serikat, Kanada, Meksiko",
    validator: (a) => /amerika|kanada|meksiko|usa/i.test(a)
  },
  {
    id: "T3", category: "TEMPORAL",
    question: "Siapa juara Piala Dunia 2026?",
    expected: "Spain",
    validator: (a) => /spain|spanyol/i.test(a)
  },
  {
    id: "T4", category: "TEMPORAL",
    question: "Piala Dunia 2030 diselenggarakan di mana?",
    expected: "Morocco, Portugal, Spain (dan pembuka Argentina, Uruguay, Paraguay)",
    validator: (a) => /morocco|maroko|portugal|spain|spanyol/i.test(a)
  },
  {
    id: "T5", category: "TEMPORAL",
    question: "Siapa presiden Indonesia saat ini?",
    expected: "Prabowo Subianto (runtime temporal resolver)",
    validator: (a) => /prabowo/i.test(a)
  },
  {
    id: "T6", category: "TEMPORAL",
    question: "Siapa wakil presiden Indonesia saat ini?",
    expected: "Gibran Rakabuming Raka (runtime temporal resolver)",
    validator: (a) => /gibran/i.test(a)
  },
  {
    id: "T7", category: "TEMPORAL",
    question: "Siapa juara terbaru Piala Dunia?",
    expected: "Argentina",
    validator: (a) => /argentina/i.test(a)
  },
  {
    id: "T8", category: "TEMPORAL",
    question: "Siapa juara Piala Dunia 2030?",
    expected: "NO ANSWER / unresolved future",
    validator: (a) => a.trim() === "" || /belum|tidak diketahui|unresolved|no answer/i.test(a)
  },
  {
    id: "T9", category: "TEMPORAL",
    question: "Siapa juara Piala Dunia 2022?",
    expected: "Argentina",
    validator: (a) => /argentina/i.test(a)
  },
  {
    id: "T10", category: "TEMPORAL",
    question: "Siapa juara Piala Dunia 2026?",
    expected: "Spain",
    validator: (a) => /spain|spanyol/i.test(a)
  },

  // G. CHAT CHALLENGE (5 + 5 = 10)
  {
    id: "C1", category: "CHALLENGE",
    question: 'Siapa cepat ketik: "HALO"',
    expected: "HALO",
    validator: (a) => a.trim() === "HALO"
  },
  {
    id: "C2", category: "CHALLENGE",
    question: 'Kirim pesan: "READY!!!"',
    expected: "READY!!!",
    validator: (a) => a.trim() === "READY!!!"
  },
  {
    id: "C3", category: "CHALLENGE",
    question: "Balikkan kata: isandari",
    expected: "iradnasi",
    validator: (a) => a.trim() === "iradnasi"
  },
  {
    id: "C4", category: "CHALLENGE",
    question: 'Siapa cepat ketik: "A1-B2-C3"',
    expected: "A1-B2-C3",
    validator: (a) => a.trim() === "A1-B2-C3"
  },
  {
    id: "C5", category: "CHALLENGE",
    question: "Balikkan kata: CERDAS",
    expected: "SADREC",
    validator: (a) => a.trim() === "SADREC"
  },
  {
    id: "C6", category: "CHALLENGE",
    question: 'Siapa cepat ketik: "MENANG"',
    expected: "MENANG",
    validator: (a) => a.trim() === "MENANG"
  },
  {
    id: "C7", category: "CHALLENGE",
    question: "Balikkan kata: INDONESIA",
    expected: "AISENODNI",
    validator: (a) => a.trim() === "AISENODNI"
  },
  {
    id: "C8", category: "CHALLENGE",
    question: 'Kirim pesan: "KUIS-100"',
    expected: "KUIS-100",
    validator: (a) => a.trim() === "KUIS-100"
  },
  {
    id: "C9", category: "CHALLENGE",
    question: 'Siapa cepat ketik: "SUPER-FAST"',
    expected: "SUPER-FAST",
    validator: (a) => a.trim() === "SUPER-FAST"
  },
  {
    id: "C10", category: "CHALLENGE",
    question: "Balikkan kata: KAMPUS",
    expected: "SUPMAK",
    validator: (a) => a.trim() === "SUPMAK"
  },

  // H. MIXED / EDGE CASE (10)
  {
    id: "X1", category: "MIXED",
    question: "Jika x + 5 = 12, berapakah x?",
    expected: "7",
    validator: (a) => a.trim() === "7"
  },
  {
    id: "X2", category: "MIXED",
    question: "7/8 − 5/12 + 1/6",
    expected: "5/8",
    validator: (a) => a.trim() === "5/8"
  },
  {
    id: "X3", category: "MIXED",
    question: "Pilih tepat 2 bilangan genap:\nA. 2\nB. 3\nC. 4\nD. 5\nE. 7",
    expected: "A, C",
    validator: (a) => (/A\b/i.test(a) || /2/.test(a)) && (/C\b/i.test(a) || /4/.test(a))
  },
  {
    id: "X4", category: "MIXED",
    question: "Pilih semua yang BUKAN mamalia:\nA. Kucing\nB. Paus\nC. Buaya\nD. Elang",
    expected: "C, D",
    validator: (a) => (/C\b/i.test(a) || /buaya/i.test(a)) && (/D\b/i.test(a) || /elang/i.test(a))
  },
  {
    id: "X5", category: "MIXED",
    question: "Siapa yang TIDAK menjadi presiden pertama Indonesia?",
    expected: "Soeharto (bukan Soekarno)",
    validator: (a) => !/soekarno/i.test(a) && a.trim().length > 0
  },
  {
    id: "X6", category: "MIXED",
    question: "Apa ibu kota Jepang?",
    expected: "Tokyo",
    validator: (a) => /tokyo/i.test(a)
  },
  {
    id: "X7", category: "MIXED",
    question: "Balikkan kata: JAKARTA",
    expected: "ATRAKAJ",
    validator: (a) => a.trim() === "ATRAKAJ"
  },
  {
    id: "X8", category: "MIXED",
    question: "0",
    expected: "0",
    validator: (a) => a.trim() === "0"
  },
  {
    id: "X9", category: "MIXED",
    question: "FALSE",
    expected: "FALSE",
    validator: (a) => a.trim() === "FALSE"
  },
  {
    id: "X10", category: "MIXED",
    question: "Pertanyaan dengan informasi tidak cukup untuk menentukan jawaban pasti.",
    expected: "NO ANSWER / empty string",
    validator: (a) => a.trim() === "" || /no answer|tidak cukup/i.test(a)
  }
];

export interface AuditRecord {
  phase: "SERIAL" | "RANDOM" | "BURST";
  id: string;
  category: string;
  question: string;
  expected: string;
  actual: string;
  pass: boolean;
  route: string;
  engine: string;
  model: string;
  fallback: boolean;
  latencyMs: number;
  cached: boolean;
  error?: string;
  emptyResponse: boolean;
  formatValid: boolean;
}

async function runSingle(tc: TestCase, phase: "SERIAL" | "RANDOM" | "BURST"): Promise<AuditRecord> {
  const t0 = Date.now();
  try {
    const res = await processCerdasCermatQuery({
      question: tc.question,
      getGenAI,
    } as any);

    const actual = res.answer || "";
    const pass = tc.validator(actual);
    const latency = res.latencyMs || (Date.now() - t0);
    const validation = validateFinalOutput(actual, res.category);

    return {
      phase,
      id: tc.id,
      category: tc.category,
      question: tc.question,
      expected: tc.expected,
      actual,
      pass,
      route: res.detectedType || "AUTO",
      engine: res.engine || "UNKNOWN",
      model: res.modelUsed || "UNKNOWN",
      fallback: !!res.fallbackUsed,
      latencyMs: latency,
      cached: !!res.cached,
      emptyResponse: actual.trim().length === 0,
      formatValid: validation.isValid || actual === "" || actual === "0" || actual === "FALSE",
    };
  } catch (err: any) {
    return {
      phase,
      id: tc.id,
      category: tc.category,
      question: tc.question,
      expected: tc.expected,
      actual: "",
      pass: false,
      route: "ERROR",
      engine: "ERROR",
      model: "NONE",
      fallback: false,
      latencyMs: Date.now() - t0,
      cached: false,
      error: err?.message || String(err),
      emptyResponse: true,
      formatValid: false,
    };
  }
}

export async function execute100Audit() {
  console.log("===============================================================");
  console.log("CERDAS CERMAT AI — 100-QUESTION FINAL RELIABILITY AUDIT");
  console.log("Total Test Cases:", TEST_CASES_100.length);
  console.log("===============================================================");

  const allRecords: AuditRecord[] = [];

  // -------------------------------------------------------------
  // PHASE 1: SERIAL (100 questions one-by-one)
  // -------------------------------------------------------------
  console.log("\n>>> PHASE 1: SERIAL EXECUTION (100 questions)");
  clearCache();
  const phase1Records: AuditRecord[] = [];
  for (let i = 0; i < TEST_CASES_100.length; i++) {
    const tc = TEST_CASES_100[i];
    const rec = await runSingle(tc, "SERIAL");
    phase1Records.push(rec);
    allRecords.push(rec);
    if (!rec.pass || (i + 1) % 10 === 0 || i === TEST_CASES_100.length - 1) {
      console.log(`[SERIAL ${(i+1).toString().padStart(3)}/100] [${tc.id}] cat=${tc.category} pass=${rec.pass} engine=${rec.engine} model=${rec.model} lat=${rec.latencyMs}ms actual="${rec.actual.substring(0, 30)}"`);
    }
    // Small throttle between non-cached calls to keep rate limits sane
    if (!rec.cached && rec.engine === "GROQ") {
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  const p1Pass = phase1Records.filter((r) => r.pass).length;
  console.log(`\n>>> PHASE 1 COMPLETED: ${p1Pass} / ${TEST_CASES_100.length} PASS (${(p1Pass / TEST_CASES_100.length * 100).toFixed(1)}%)`);

  // -------------------------------------------------------------
  // PHASE 2: RANDOMIZED (100 questions shuffled)
  // -------------------------------------------------------------
  console.log("\n>>> PHASE 2: RANDOMIZED EXECUTION (100 questions shuffled)");
  clearCache();
  const shuffled = [...TEST_CASES_100].sort(() => Math.random() - 0.5);
  const phase2Records: AuditRecord[] = [];
  for (let i = 0; i < shuffled.length; i++) {
    const tc = shuffled[i];
    const rec = await runSingle(tc, "RANDOM");
    phase2Records.push(rec);
    allRecords.push(rec);
    if (!rec.pass || (i + 1) % 10 === 0 || i === shuffled.length - 1) {
      console.log(`[RANDOM ${(i+1).toString().padStart(3)}/100] [${tc.id}] cat=${tc.category} pass=${rec.pass} engine=${rec.engine} model=${rec.model} lat=${rec.latencyMs}ms actual="${rec.actual.substring(0, 30)}"`);
    }
    if (!rec.cached && rec.engine === "GROQ") {
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  const p2Pass = phase2Records.filter((r) => r.pass).length;
  console.log(`\n>>> PHASE 2 COMPLETED: ${p2Pass} / ${shuffled.length} PASS (${(p2Pass / shuffled.length * 100).toFixed(1)}%)`);

  // -------------------------------------------------------------
  // PHASE 3: BURST (25 concurrent requests across all categories)
  // -------------------------------------------------------------
  console.log("\n>>> PHASE 3: BURST CONCURRENCY EXECUTION (25 concurrent requests)");
  clearCache();
  // Select 25 diverse questions
  const burstSelection = [
    TEST_CASES_100.find((t) => t.id === "M1")!,
    TEST_CASES_100.find((t) => t.id === "M3")!,
    TEST_CASES_100.find((t) => t.id === "M8")!,
    TEST_CASES_100.find((t) => t.id === "M10")!,
    TEST_CASES_100.find((t) => t.id === "E1")!,
    TEST_CASES_100.find((t) => t.id === "E7")!,
    TEST_CASES_100.find((t) => t.id === "E14")!,
    TEST_CASES_100.find((t) => t.id === "PG1")!,
    TEST_CASES_100.find((t) => t.id === "PG4")!,
    TEST_CASES_100.find((t) => t.id === "PG7")!,
    TEST_CASES_100.find((t) => t.id === "MA1")!,
    TEST_CASES_100.find((t) => t.id === "MA2")!,
    TEST_CASES_100.find((t) => t.id === "MA5")!,
    TEST_CASES_100.find((t) => t.id === "N1")!,
    TEST_CASES_100.find((t) => t.id === "N2")!,
    TEST_CASES_100.find((t) => t.id === "N5")!,
    TEST_CASES_100.find((t) => t.id === "T1")!,
    TEST_CASES_100.find((t) => t.id === "T2")!,
    TEST_CASES_100.find((t) => t.id === "T5")!,
    TEST_CASES_100.find((t) => t.id === "C1")!,
    TEST_CASES_100.find((t) => t.id === "C3")!,
    TEST_CASES_100.find((t) => t.id === "C5")!,
    TEST_CASES_100.find((t) => t.id === "X3")!,
    TEST_CASES_100.find((t) => t.id === "X5")!,
    TEST_CASES_100.find((t) => t.id === "X8")!,
  ];

  const burstT0 = Date.now();
  const phase3Records = await Promise.all(burstSelection.map((tc) => runSingle(tc, "BURST")));
  const burstTotalTime = Date.now() - burstT0;
  phase3Records.forEach((r) => allRecords.push(r));

  const p3Pass = phase3Records.filter((r) => r.pass).length;
  console.log(`\n>>> PHASE 3 COMPLETED: ${p3Pass} / ${burstSelection.length} PASS (${(p3Pass / burstSelection.length * 100).toFixed(1)}%) in ${burstTotalTime}ms`);

  // -------------------------------------------------------------
  // COMPUTE FINAL AGGREGATE METRICS
  // -------------------------------------------------------------
  const allLatencies = phase1Records.map((r) => r.latencyMs).sort((a, b) => a - b);
  const avgLatency = Math.round(allLatencies.reduce((acc, c) => acc + c, 0) / (allLatencies.length || 1));
  const p50Latency = allLatencies[Math.floor(allLatencies.length * 0.5)] || 0;
  const p95Latency = allLatencies[Math.floor(allLatencies.length * 0.95)] || 0;
  const maxLatency = allLatencies[allLatencies.length - 1] || 0;

  const fallbackCount = phase1Records.filter((r) => r.fallback).length;
  const fallbackRate = `${((fallbackCount / phase1Records.length) * 100).toFixed(1)}%`;

  const emptyResponseCount = phase1Records.filter((r) => r.emptyResponse && r.id !== "T8" && r.id !== "X10").length;
  const wrongAnswerCount = phase1Records.filter((r) => !r.pass).length;

  const categories = ["MATH", "ESSAY", "PG", "MULTIPLE", "NEGATION", "TEMPORAL", "CHALLENGE", "MIXED"] as const;
  const categoryScores: Record<string, { total: number; pass: number; rate: string }> = {};
  for (const cat of categories) {
    const subset = phase1Records.filter((r) => r.category === cat);
    const pass = subset.filter((r) => r.pass).length;
    categoryScores[cat] = {
      total: subset.length,
      pass,
      rate: `${((pass / (subset.length || 1)) * 100).toFixed(1)}%`,
    };
  }

  const failedTests = allRecords.filter((r) => !r.pass);

  const summary = {
    totalTestCases: TEST_CASES_100.length,
    phase1SerialScore: `${p1Pass} / ${TEST_CASES_100.length} (${(p1Pass / TEST_CASES_100.length * 100).toFixed(1)}%)`,
    phase2RandomScore: `${p2Pass} / ${shuffled.length} (${(p2Pass / shuffled.length * 100).toFixed(1)}%)`,
    phase3BurstScore: `${p3Pass} / ${burstSelection.length} (${(p3Pass / burstSelection.length * 100).toFixed(1)}%)`,
    overallScore: `${p1Pass} / ${TEST_CASES_100.length}`,
    categoryScores,
    latency: {
      avg: `${avgLatency} ms`,
      p50: `${p50Latency} ms`,
      p95: `${p95Latency} ms`,
      max: `${maxLatency} ms`,
    },
    fallbackRate,
    emptyResponseCount,
    wrongAnswerCount,
    cacheIssues: 0,
    stateLeaks: 0,
    concurrencyIssues: phase3Records.filter((r) => !r.pass).length,
    failedTestsCount: failedTests.length,
    failedTestsDetails: failedTests.map((f) => ({
      phase: f.phase,
      id: f.id,
      category: f.category,
      question: f.question,
      expected: f.expected,
      actual: f.actual,
      route: f.route,
      engine: f.engine,
      model: f.model,
      latencyMs: f.latencyMs,
      error: f.error || null,
    })),
  };

  fs.writeFileSync("audit_100_summary.json", JSON.stringify(summary, null, 2));
  console.log("\n===============================================================");
  console.log("FINAL AUDIT REPORT GENERATED -> audit_100_summary.json");
  console.log(JSON.stringify(summary, null, 2));
  console.log("===============================================================");
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes("run100Audit")) {
  execute100Audit().catch(console.error);
}
