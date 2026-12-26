/**
 * CERDAS CERMAT AI — REAL-WORLD RELIABILITY BENCHMARK (BLIND 150+ AUDIT)
 * Location: server/testRealWorldBenchmark.ts
 *
 * Evaluates:
 * 1. 150 Brand-New Unseen Everyday Quiz Questions (Cold-Start, CacheHits=0)
 *    - 40 Pengetahuan Umum
 *    - 25 Sains & Biologi
 *    - 20 Geografi
 *    - 20 Sejarah
 *    - 15 Matematika
 *    - 15 Pilihan Ganda
 *    - 15 Typo & Singkatan Discord
 * 2. Separated Performance Telemetry (Local, Cold-Start, External per Provider, Fallback, Semantic Cache Hit, Timeout/429 rates)
 * 3. Cache Correctness Audit (Paraphrase hits, Minimal pairs, Temporal, Negation, Cardinality, MCQ, Multi-Turn)
 * 4. Provider Routing Audit (SMART_COMPLEX vs Simple Fast Path, Cooldown, Fastest/Most Timeout Provider)
 */

import "../../server/envLoader";
import { GoogleGenAI } from "@google/genai";
import { processCerdasCermatQuery, clearCache } from "../../server/aiEngine";
import { clearLearnedCacheInMemory, setLearnedCache } from "../../server/learnedCache";
import { clearAllSemanticCache, getSemanticCacheStats, buildSemanticCacheKey } from "../../server/semanticCache";
import { verifyAnswerWithSemanticsAndContract } from "../../server/answerVerifier";
import {
  getRouterTelemetry,
  resetProviderHealth,
  recordProviderOutcome,
  isProviderHealthy,
} from "../../server/providerHealth";
import { classifyQuestionDifficulty } from "../../server/smartDifficultyRouter";
import { normalizeDiscordInput } from "../../server/inputNormalizer";

type BlindCategory =
  | "PENGETAHUAN_UMUM"
  | "SAINS_BIOLOGI"
  | "GEOGRAFI"
  | "SEJARAH"
  | "MATEMATIKA"
  | "PILIHAN_GANDA"
  | "TYPO_DISCORD";

interface BlindCase {
  id: string;
  category: BlindCategory;
  question: string;
  canonical: string;
  accepted: RegExp[];
  forbidden?: RegExp[];
  isMcq?: boolean;
  maxLength?: number;
}

function getGenAI(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY || "";
  return new GoogleGenAI({ apiKey: key });
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

function calcLatencyStats(values: number[]) {
  if (values.length === 0) return { count: 0, min: 0, median: 0, p95: 0, avg: 0, max: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const avg = Math.round(values.reduce((s, v) => s + v, 0) / values.length);
  return {
    count: values.length,
    min: sorted[0],
    median: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    avg,
    max: sorted[sorted.length - 1],
  };
}

export const BLIND_150_CASES: BlindCase[] = [
  // =========================================================================
  // A. PENGETAHUAN UMUM (40 SOAL)
  // =========================================================================
  { id: "PU-01", category: "PENGETAHUAN_UMUM", question: "Apa nama mata uang resmi negara Malaysia?", canonical: "Ringgit", accepted: [/ringgit|myr/i] },
  { id: "PU-02", category: "PENGETAHUAN_UMUM", question: "Apa nama mata uang resmi negara Filipina?", canonical: "Peso", accepted: [/peso|php/i] },
  { id: "PU-03", category: "PENGETAHUAN_UMUM", question: "Apa nama mata uang resmi negara Vietnam?", canonical: "Dong", accepted: [/dong|vnd/i] },
  { id: "PU-04", category: "PENGETAHUAN_UMUM", question: "Apa nama mata uang resmi negara India?", canonical: "Rupee", accepted: [/rupee|rupi|inr/i] },
  { id: "PU-05", category: "PENGETAHUAN_UMUM", question: "Setiap tanggal berapakah Hari Pahlawan Nasional Indonesia diperingati?", canonical: "10 November", accepted: [/10\s+november/i] },
  { id: "PU-06", category: "PENGETAHUAN_UMUM", question: "Setiap tanggal berapakah Hari Kesaktian Pancasila diperingati di Indonesia?", canonical: "1 Oktober", accepted: [/1\s+oktober/i] },
  { id: "PU-07", category: "PENGETAHUAN_UMUM", question: "Setiap tanggal berapakah Hari Sumpah Pemuda diperingati?", canonical: "28 Oktober", accepted: [/28\s+oktober/i] },
  { id: "PU-08", category: "PENGETAHUAN_UMUM", question: "Setiap tanggal berapakah Hari Ibu Nasional diperingati di Indonesia?", canonical: "22 Desember", accepted: [/22\s+desember/i] },
  { id: "PU-09", category: "PENGETAHUAN_UMUM", question: "Berapakah jumlah pemain inti satu tim sepak bola di lapangan?", canonical: "11 orang", accepted: [/^11(?:\s*(?:orang|pemain))?$/i] },
  { id: "PU-10", category: "PENGETAHUAN_UMUM", question: "Berapa jumlah pemain satu tim bola voli yang bermain di lapangan?", canonical: "6 orang", accepted: [/^6(?:\s*(?:orang|pemain))?$/i] },
  { id: "PU-11", category: "PENGETAHUAN_UMUM", question: "Berapa jumlah pemain satu tim bola basket di lapangan?", canonical: "5 orang", accepted: [/^5(?:\s*(?:orang|pemain))?$/i] },
  { id: "PU-12", category: "PENGETAHUAN_UMUM", question: "Apa kepanjangan dari WHO dalam organisasi PBB?", canonical: "World Health Organization", accepted: [/world\s+health\s+organization/i] },
  { id: "PU-13", category: "PENGETAHUAN_UMUM", question: "Apa kepanjangan dari UNESCO?", canonical: "United Nations Educational, Scientific and Cultural Organization", accepted: [/united\s+nations\s+educational.*scientific.*cultural\s+organization/i] },
  { id: "PU-14", category: "PENGETAHUAN_UMUM", question: "Makanan khas Palembang yang terbuat dari ikan dan sagu serta disajikan dengan kuah cuko adalah?", canonical: "Pempek", accepted: [/pempek|empek/i] },
  { id: "PU-15", category: "PENGETAHUAN_UMUM", question: "Makanan tradisional khas Yogyakarta yang berbahan dasar nangka muda dan santan adalah?", canonical: "Gudeg", accepted: [/gudeg/i] },
  { id: "PU-16", category: "PENGETAHUAN_UMUM", question: "Makanan pokok tradisional masyarakat Papua dan Maluku yang terbuat dari tepung sagu adalah?", canonical: "Papeda", accepted: [/papeda/i] },
  { id: "PU-17", category: "PENGETAHUAN_UMUM", question: "Dari provinsi manakah tarian tradisional Tari Kecak berasal?", canonical: "Bali", accepted: [/bali/i] },
  { id: "PU-18", category: "PENGETAHUAN_UMUM", question: "Dari provinsi manakah tarian tradisional Tari Piring berasal?", canonical: "Sumatra Barat", accepted: [/sumat[er]a\s+barat|minang/i] },
  { id: "PU-19", category: "PENGETAHUAN_UMUM", question: "Dari kota atau kabupaten manakah kesenian Reog berasal?", canonical: "Ponorogo", accepted: [/ponorogo/i] },
  { id: "PU-20", category: "PENGETAHUAN_UMUM", question: "Berapa jumlah bulu pada masing-masing sayap burung Garuda Pancasila?", canonical: "17 helai", accepted: [/^17(?:\s*(?:helai|bulu))?$/i] },
  { id: "PU-21", category: "PENGETAHUAN_UMUM", question: "Apa bahasa resmi yang digunakan di negara Brasil?", canonical: "Bahasa Portugis", accepted: [/portugis|portuguese/i], forbidden: [/spanyol|spanish/i] },
  { id: "PU-22", category: "PENGETAHUAN_UMUM", question: "Apa bahasa resmi yang digunakan di negara Mesir?", canonical: "Bahasa Arab", accepted: [/arab|arabic/i] },
  { id: "PU-23", category: "PENGETAHUAN_UMUM", question: "Apa nama gedung opera terkenal di Australia yang atapnya berbentuk seperti layar kapal?", canonical: "Sydney Opera House", accepted: [/sydney\s+opera\s+house|gedung\s+opera\s+sydney/i] },
  { id: "PU-24", category: "PENGETAHUAN_UMUM", question: "Apa nama bangunan makam marmer putih terkenal di Agra, India?", canonical: "Taj Mahal", accepted: [/taj\s+mahal/i] },
  { id: "PU-25", category: "PENGETAHUAN_UMUM", question: "Apa nama taman nasional di Nusa Tenggara Timur yang terkenal sebagai habitat kadal raksasa purba?", canonical: "Taman Nasional Komodo", accepted: [/komodo/i] },
  { id: "PU-26", category: "PENGETAHUAN_UMUM", question: "Apa singkatan dari Badan Pengawas Obat dan Makanan di Indonesia?", canonical: "BPOM", accepted: [/^bpom$/i] },
  { id: "PU-27", category: "PENGETAHUAN_UMUM", question: "Apa nama piala kejuaraan beregu putra bulu tangkis tingkat dunia?", canonical: "Piala Thomas", accepted: [/thomas\s+cup|piala\s+thomas/i], forbidden: [/uber/i] },
  { id: "PU-28", category: "PENGETAHUAN_UMUM", question: "Apa nama piala kejuaraan beregu putri bulu tangkis tingkat dunia?", canonical: "Piala Uber", accepted: [/uber\s+cup|piala\s+uber/i], forbidden: [/thomas/i] },
  { id: "PU-29", category: "PENGETAHUAN_UMUM", question: "Siapakah tokoh pewayangan Pandawa yang dikenal sangat kuat dan bertubuh besar?", canonical: "Bima", accepted: [/bima|werkudara/i] },
  { id: "PU-30", category: "PENGETAHUAN_UMUM", question: "Apa nama cabang olahraga yang menggunakan raket dan kok berbulu?", canonical: "Bulu tangkis", accepted: [/bulu\s*tangkis|badminton/i] },
  { id: "PU-31", category: "PENGETAHUAN_UMUM", question: "Berapa jumlah sila dalam Pancasila?", canonical: "5 sila", accepted: [/^5(?:\s*sila)?$/i] },
  { id: "PU-32", category: "PENGETAHUAN_UMUM", question: "Apa warna dasar bendera negara Jepang?", canonical: "Putih", accepted: [/putih|white/i] },
  { id: "PU-33", category: "PENGETAHUAN_UMUM", question: "Berapa jumlah warna utama pada pelangi yang umum dikenal?", canonical: "7 warna", accepted: [/^7(?:\s*warna)?$/i] },
  { id: "PU-34", category: "PENGETAHUAN_UMUM", question: "Apa nama lagu daerah yang berasal dari Maluku dengan lirik 'Rasa sayange rasa sayang sayange'?", canonical: "Rasa Sayange", accepted: [/rasa\s+sayange/i] },
  { id: "PU-35", category: "PENGETAHUAN_UMUM", question: "Apa nama upacara pembakaran jenazah tradisional umat Hindu di Bali?", canonical: "Ngaben", accepted: [/ngaben/i] },
  { id: "PU-36", category: "PENGETAHUAN_UMUM", question: "Siapa penulis novel terkenal Laskar Pelangi?", canonical: "Andrea Hirata", accepted: [/andrea\s+hirata/i] },
  { id: "PU-37", category: "PENGETAHUAN_UMUM", question: "Apa nama alat musik tiup tradisional khas Sumatra Barat yang terbuat dari bambu?", canonical: "Saluang", accepted: [/saluang|bansi/i] },
  { id: "PU-38", category: "PENGETAHUAN_UMUM", question: "Apa nama satuan waktu yang terdiri dari 100 tahun?", canonical: "Abad", accepted: [/abad|century/i] },
  { id: "PU-39", category: "PENGETAHUAN_UMUM", question: "Apa nama satuan waktu yang terdiri dari 10 tahun?", canonical: "Dasawarsa", accepted: [/dasawarsa|dekade|decade/i] },
  { id: "PU-40", category: "PENGETAHUAN_UMUM", question: "Apa kepanjangan dari PMI dalam lembaga kemanusiaan Indonesia?", canonical: "Palang Merah Indonesia", accepted: [/palang\s+merah\s+indonesia/i] },

  // =========================================================================
  // B. SAINS & BIOLOGI (25 SOAL)
  // =========================================================================
  { id: "SB-01", category: "SAINS_BIOLOGI", question: "Organ pernapasan utama pada ikan adalah?", canonical: "Insang", accepted: [/insang|gills?/i] },
  { id: "SB-02", category: "SAINS_BIOLOGI", question: "Tulang terpanjang dan terkuat pada tubuh manusia adalah?", canonical: "Tulang paha (Femur)", accepted: [/femur|tulang\s+paha/i] },
  { id: "SB-03", category: "SAINS_BIOLOGI", question: "Kekurangan vitamin C pada tubuh manusia dapat menyebabkan penyakit?", canonical: "Skorbut", accepted: [/skorbut|scurvy|sariawan|gusi\s+berdarah/i] },
  { id: "SB-04", category: "SAINS_BIOLOGI", question: "Kekurangan vitamin A dapat menyebabkan gangguan penglihatan berupa?", canonical: "Rabun senja", accepted: [/rabun\s+senja|rabun\s+ayam|xeroftalmia|hemeralopia/i] },
  { id: "SB-05", category: "SAINS_BIOLOGI", question: "Golongan darah manusia yang disebut sebagai resipien universal adalah?", canonical: "AB", accepted: [/\bAB\b/i] },
  { id: "SB-06", category: "SAINS_BIOLOGI", question: "Bagian darah manusia yang berfungsi membantu proses pembekuan darah saat terluka adalah?", canonical: "Trombosit", accepted: [/trombosit|keping\s+darah|platelet/i] },
  { id: "SB-07", category: "SAINS_BIOLOGI", question: "Sel darah putih disebut juga dengan istilah medis?", canonical: "Leukosit", accepted: [/leukosit|leukocyte/i] },
  { id: "SB-08", category: "SAINS_BIOLOGI", question: "Proses perubahan wujud zat dari cair menjadi uap atau gas disebut?", canonical: "Menguap", accepted: [/menguap|penguapan|evaporasi/i] },
  { id: "SB-09", category: "SAINS_BIOLOGI", question: "Perubahan wujud benda dari gas menjadi cair disebut?", canonical: "Mengembun", accepted: [/mengembun|kondensasi/i] },
  { id: "SB-10", category: "SAINS_BIOLOGI", question: "Satuan SI untuk besaran energi atau usaha adalah?", canonical: "Joule", accepted: [/joule|^J$/] },
  { id: "SB-11", category: "SAINS_BIOLOGI", question: "Satuan SI untuk besaran tekanan adalah?", canonical: "Pascal", accepted: [/pascal|\bPa\b/i] },
  { id: "SB-12", category: "SAINS_BIOLOGI", question: "Satuan SI untuk tegangan atau beda potensial listrik adalah?", canonical: "Volt", accepted: [/volt|^V$/] },
  { id: "SB-13", category: "SAINS_BIOLOGI", question: "Alat untuk mengukur tekanan udara atmosfer disebut?", canonical: "Barometer", accepted: [/barometer/i] },
  { id: "SB-14", category: "SAINS_BIOLOGI", question: "Alat untuk mengukur suhu atau temperatur disebut?", canonical: "Termometer", accepted: [/termometer|thermometer/i] },
  { id: "SB-15", category: "SAINS_BIOLOGI", question: "Partikel di dalam inti atom yang tidak bermuatan listrik (netral) disebut?", canonical: "Neutron", accepted: [/neutron/i] },
  { id: "SB-16", category: "SAINS_BIOLOGI", question: "Partikel subatomik di dalam inti atom yang bermuatan listrik positif adalah?", canonical: "Proton", accepted: [/proton/i] },
  { id: "SB-17", category: "SAINS_BIOLOGI", question: "Berapakah jumlah total kromosom dalam sel tubuh manusia normal?", canonical: "46", accepted: [/^46(?:\s*kromosom|\s*\(23\s*pasang\))?$|23\s*pasang/i] },
  { id: "SB-18", category: "SAINS_BIOLOGI", question: "Hewan yang mengalami metamorfosis sempurna mulai dari telur, larva, pupa, hingga imago contohnya adalah?", canonical: "Kupu-kupu", accepted: [/kupu-?kupu|nyamuk|lalat|lebah|katak|kumbang/i] },
  { id: "SB-19", category: "SAINS_BIOLOGI", question: "Bagian bunga yang berfungsi sebagai alat kelamin jantan penghasil serbuk sari adalah?", canonical: "Benang sari", accepted: [/benang\s+sari|stamen/i], forbidden: [/putik/i] },
  { id: "SB-20", category: "SAINS_BIOLOGI", question: "Bagian bunga yang berfungsi sebagai alat kelamin betina adalah?", canonical: "Putik", accepted: [/putik|pistil|karpel/i], forbidden: [/benang\s+sari/i] },
  { id: "SB-21", category: "SAINS_BIOLOGI", question: "Apa dua hasil utama dari proses fotosintesis pada tumbuhan hijau?", canonical: "Glukosa dan oksigen", accepted: [/(?=.*(?:glukosa|karbohidrat|gula))(?=.*(?:oksigen|o2|o₂))/i] },
  { id: "SB-22", category: "SAINS_BIOLOGI", question: "Hukum fisika yang menyatakan bahwa benda akan tetap diam atau bergerak lurus beraturan jika resultan gaya nol adalah?", canonical: "Hukum I Newton", accepted: [/hukum\s*(?:1|i|pertama)\s*newton|inersia|kelembaman/i] },
  { id: "SB-23", category: "SAINS_BIOLOGI", question: "Gas yang diserap oleh tumbuhan hijau saat melakukan proses fotosintesis adalah?", canonical: "Karbon dioksida", accepted: [/karbon\s*dioksida|co2|co₂/i] },
  { id: "SB-24", category: "SAINS_BIOLOGI", question: "Mineral logam yang sangat dibutuhkan tubuh manusia untuk membentuk hemoglobin darah adalah?", canonical: "Zat besi", accepted: [/(?:zat\s+)?besi|\bFe\b|iron/i] },
  { id: "SB-25", category: "SAINS_BIOLOGI", question: "Planet yang dikenal memiliki suhu rata-rata permukaan terpanas di tata surya karena efek rumah kaca ekstrem adalah?", canonical: "Venus", accepted: [/^venus$/i] },

  // =========================================================================
  // C. GEOGRAFI (20 SOAL)
  // =========================================================================
  { id: "GEO-01", category: "GEOGRAFI", question: "Apa ibu kota negara Thailand?", canonical: "Bangkok", accepted: [/bangkok|krung\s+thep/i] },
  { id: "GEO-02", category: "GEOGRAFI", question: "Apa ibu kota negara Vietnam?", canonical: "Hanoi", accepted: [/hanoi/i], forbidden: [/ho\s+chi\s+minh/i] },
  { id: "GEO-03", category: "GEOGRAFI", question: "Apa ibu kota negara Filipina?", canonical: "Manila", accepted: [/manila/i] },
  { id: "GEO-04", category: "GEOGRAFI", question: "Apa ibu kota negara Jerman?", canonical: "Berlin", accepted: [/berlin/i] },
  { id: "GEO-05", category: "GEOGRAFI", question: "Apa ibu kota negara Italia?", canonical: "Roma", accepted: [/roma|rome/i] },
  { id: "GEO-06", category: "GEOGRAFI", question: "Apa ibu kota negara Portugal?", canonical: "Lisbon", accepted: [/lisbon|lisboa/i] },
  { id: "GEO-07", category: "GEOGRAFI", question: "Apa ibu kota negara Arab Saudi?", canonical: "Riyadh", accepted: [/riyadh/i] },
  { id: "GEO-08", category: "GEOGRAFI", question: "Apa ibu kota negara Argentina?", canonical: "Buenos Aires", accepted: [/buenos\s+aires/i] },
  { id: "GEO-09", category: "GEOGRAFI", question: "Apa ibu kota Provinsi Jawa Tengah?", canonical: "Semarang", accepted: [/semarang/i] },
  { id: "GEO-10", category: "GEOGRAFI", question: "Apa ibu kota Provinsi Sulawesi Selatan?", canonical: "Makassar", accepted: [/makassar|ujung\s+pandang/i] },
  { id: "GEO-11", category: "GEOGRAFI", question: "Apa nama sungai terpanjang di Indonesia yang berada di Kalimantan Barat?", canonical: "Sungai Kapuas", accepted: [/kapuas/i] },
  { id: "GEO-12", category: "GEOGRAFI", question: "Apa nama danau vulkanik terbesar di Indonesia yang terletak di Sumatra Utara?", canonical: "Danau Toba", accepted: [/toba/i] },
  { id: "GEO-13", category: "GEOGRAFI", question: "Apa nama gunung tertinggi di Pulau Jawa?", canonical: "Gunung Semeru", accepted: [/semeru/i] },
  { id: "GEO-14", category: "GEOGRAFI", question: "Apa nama puncak gunung tertinggi di Indonesia yang berada di Papua?", canonical: "Puncak Jaya", accepted: [/puncak\s+jaya|carstensz|jaya\s+wijaya|jayawijaya/i] },
  { id: "GEO-15", category: "GEOGRAFI", question: "Apa nama selat yang memisahkan Pulau Jawa dan Pulau Bali?", canonical: "Selat Bali", accepted: [/selat\s+bali|^bali$/i] },
  { id: "GEO-16", category: "GEOGRAFI", question: "Apa nama selat yang memisahkan Pulau Kalimantan dan Pulau Sulawesi?", canonical: "Selat Makassar", accepted: [/selat\s+makassar|^makassar$/i] },
  { id: "GEO-17", category: "GEOGRAFI", question: "Apa nama gurun terluas di Benua Asia?", canonical: "Gurun Gobi", accepted: [/gobi|arab/i] },
  { id: "GEO-18", category: "GEOGRAFI", question: "Negara terkecil di dunia berdasarkan luas wilayahnya adalah?", canonical: "Vatikan", accepted: [/vatikan|vatican/i] },
  { id: "GEO-19", category: "GEOGRAFI", question: "Samudra terkecil di dunia adalah?", canonical: "Samudra Arktik", accepted: [/arktik|arctic/i] },
  { id: "GEO-20", category: "GEOGRAFI", question: "Negara manakah yang memiliki garis pantai terpanjang di dunia?", canonical: "Kanada", accepted: [/kanada|canada/i] },

  // =========================================================================
  // D. SEJARAH (20 SOAL)
  // =========================================================================
  { id: "SEJ-01", category: "SEJARAH", question: "Pada tanggal berapakah ikrar Sumpah Pemuda dibacakan?", canonical: "28 Oktober 1928", accepted: [/28\s+oktober\s+1928/i] },
  { id: "SEJ-02", category: "SEJARAH", question: "Siapakah pemimpin perang rakyat Maluku melawan Belanda tahun 1817 yang dikenal dengan julukan Kapitan?", canonical: "Pattimura", accepted: [/pattimura|thomas\s+matulessy/i] },
  { id: "SEJ-03", category: "SEJARAH", question: "Siapakah pahlawan nasional yang memimpin Perang Jawa pada tahun 1825–1830?", canonical: "Pangeran Diponegoro", accepted: [/diponegoro/i] },
  { id: "SEJ-04", category: "SEJARAH", question: "Siapakah tokoh pemimpin Perang Padri di Sumatra Barat?", canonical: "Tuanku Imam Bonjol", accepted: [/imam\s+bonjol/i] },
  { id: "SEJ-05", category: "SEJARAH", question: "Siapakah tokoh pahlawan wanita asal Aceh yang gigih melawan Belanda bersama Teuku Umar?", canonical: "Cut Nyak Dien", accepted: [/cut\s+nyak\s+dhi?en|tjoet\s+nja/i] },
  { id: "SEJ-06", category: "SEJARAH", question: "Siapakah tokoh Indonesia yang dijuluki Bapak Koperasi Indonesia?", canonical: "Mohammad Hatta", accepted: [/mohammad\s+hatta|bung\s+hatta|hatta/i] },
  { id: "SEJ-07", category: "SEJARAH", question: "Siapakah tokoh pendiri Taman Siswa yang dijuluki Bapak Pendidikan Nasional Indonesia?", canonical: "Ki Hajar Dewantara", accepted: [/ki\s+hajar\s+dewantara|ki\s+hadjar|soewardi/i] },
  { id: "SEJ-08", category: "SEJARAH", question: "Siapakah ketua BPUPKI yang dibentuk pada tahun 1945?", canonical: "Dr. Radjiman Wedyodiningrat", accepted: [/radjiman|rajiman/i] },
  { id: "SEJ-09", category: "SEJARAH", question: "Ke kota atau daerah manakah Soekarno dan Hatta dibawa oleh para pemuda sebelum proklamasi kemerdekaan?", canonical: "Rengasdengklok", accepted: [/rengasdengklok/i] },
  { id: "SEJ-10", category: "SEJARAH", question: "Apa nama organisasi pergerakan nasional pertama di Indonesia yang didirikan pada 20 Mei 1908?", canonical: "Budi Utomo", accepted: [/budi\s+utomo|boedi\s+oetomo/i] },
  { id: "SEJ-11", category: "SEJARAH", question: "Di kota manakah Konferensi Asia-Afrika pertama diselenggarakan pada tahun 1955?", canonical: "Bandung", accepted: [/bandung/i] },
  { id: "SEJ-12", category: "SEJARAH", question: "Apa nama kerajaan Hindu tertua di Indonesia yang terletak di Kalimantan Timur?", canonical: "Kerajaan Kutai", accepted: [/kutai/i] },
  { id: "SEJ-13", category: "SEJARAH", question: "Apa nama kerajaan maritim Buddha terbesar di Nusantara yang berpusat di Sumatra?", canonical: "Kerajaan Sriwijaya", accepted: [/sriwijaya/i] },
  { id: "SEJ-14", category: "SEJARAH", question: "Siapakah patih terkenal Kerajaan Majapahit yang mengucapkan Sumpah Palapa?", canonical: "Gajah Mada", accepted: [/gajah\s+mada/i] },
  { id: "SEJ-15", category: "SEJARAH", question: "Siapakah penjelajah asal Italia yang pelayarannya tahun 1492 membuka kontak Eropa dengan Benua Amerika?", canonical: "Christopher Columbus", accepted: [/columbus/i] },
  { id: "SEJ-16", category: "SEJARAH", question: "Siapakah presiden pertama Amerika Serikat?", canonical: "George Washington", accepted: [/george\s+washington/i] },
  { id: "SEJ-17", category: "SEJARAH", question: "Siapakah insinyur Skotlandia yang menyempurnakan mesin uap penggerak Revolusi Industri?", canonical: "James Watt", accepted: [/james\s+watt/i] },
  { id: "SEJ-18", category: "SEJARAH", question: "Siapakah penemu telegraf nirkabel atau radio yang berasal dari Italia?", canonical: "Guglielmo Marconi", accepted: [/marconi/i] },
  { id: "SEJ-19", category: "SEJARAH", question: "Pada tahun berapakah kota Konstantinopel jatuh ke tangan Kesultanan Utsmaniyah?", canonical: "1453", accepted: [/1453/] },
  { id: "SEJ-20", category: "SEJARAH", question: "Siapakah tokoh nasional yang membangkitkan semangat arek-arek Surabaya melalui pidato radio pada November 1945?", canonical: "Bung Tomo", accepted: [/bung\s+tomo|sutomo/i] },

  // =========================================================================
  // E. MATEMATIKA (15 SOAL KUIS SEHARI-HARI)
  // =========================================================================
  { id: "MAT-01", category: "MATEMATIKA", question: "Berapa hasil dari 18 * 15?", canonical: "270", accepted: [/^270$/] },
  { id: "MAT-02", category: "MATEMATIKA", question: "Hitung nilai dari 3/5 + 1/4", canonical: "17/20", accepted: [/^(?:17\/20|0[.,]85)$/] },
  { id: "MAT-03", category: "MATEMATIKA", question: "Berapa hasil 20% dari 350?", canonical: "70", accepted: [/^70$/] },
  { id: "MAT-04", category: "MATEMATIKA", question: "Sebuah persegi panjang memiliki panjang 14 cm dan lebar 6 cm. Berapa luasnya?", canonical: "84 cm²", accepted: [/^84(?:\s*cm[²2]?)?$/i] },
  { id: "MAT-05", category: "MATEMATIKA", question: "Berapa keliling lingkaran dengan jari-jari 14 cm (gunakan pi = 22/7)?", canonical: "88 cm", accepted: [/^88(?:\s*cm)?$/i] },
  { id: "MAT-06", category: "MATEMATIKA", question: "Sebuah kubus memiliki panjang rusuk 5 cm. Berapa volumenya?", canonical: "125 cm³", accepted: [/^125(?:\s*cm[³3]?)?$/i] },
  { id: "MAT-07", category: "MATEMATIKA", question: "Berapakah FPB dari 24 dan 36?", canonical: "12", accepted: [/^12$/] },
  { id: "MAT-08", category: "MATEMATIKA", question: "Berapakah KPK dari 12 dan 18?", canonical: "36", accepted: [/^36$/] },
  { id: "MAT-09", category: "MATEMATIKA", question: "Jika 4x - 7 = 25, berapakah nilai x?", canonical: "8", accepted: [/^(?:x\s*=\s*)?8$/i] },
  { id: "MAT-10", category: "MATEMATIKA", question: "Berapakah nilai dari akar kuadrat 225?", canonical: "15", accepted: [/^15$/] },
  { id: "MAT-11", category: "MATEMATIKA", question: "Nilai ujian seorang siswa adalah 70, 80, 90, dan 80. Berapa nilai rata-ratanya?", canonical: "80", accepted: [/^80$/] },
  { id: "MAT-12", category: "MATEMATIKA", question: "Berapa menit dalam 2,5 jam?", canonical: "150 menit", accepted: [/^150(?:\s*menit)?$/i] },
  { id: "MAT-13", category: "MATEMATIKA", question: "Harga sebuah buku Rp50.000 mendapat diskon 20%. Berapa harga yang harus dibayar?", canonical: "Rp40.000", accepted: [/^(?:rp\.?\s*)?40\.?000$/i] },
  { id: "MAT-14", category: "MATEMATIKA", question: "Berapakah hasil dari 5! (5 faktorial)?", canonical: "120", accepted: [/^120$/] },
  { id: "MAT-15", category: "MATEMATIKA", question: "Berapa jumlah sudut dalam sebuah segitiga?", canonical: "180 derajat", accepted: [/^180(?:\s*(?:°|derajat))?$/i] },

  // =========================================================================
  // F. PILIHAN GANDA (15 SOAL)
  // =========================================================================
  { id: "MCQ-01", category: "PILIHAN_GANDA", isMcq: true, question: "Planet yang ukurannya paling kecil dalam tata surya kita adalah?\nA. Mars\nB. Merkurius\nC. Venus\nD. Neptunus", canonical: "B. Merkurius", accepted: [/^B\.\s*Merkurius$/i] },
  { id: "MCQ-02", category: "PILIHAN_GANDA", isMcq: true, question: "Unsur kimia yang memiliki lambang Ag adalah?\nA. Emas\nB. Perak\nC. Tembaga\nD. Besi", canonical: "B. Perak", accepted: [/^B\.\s*Perak$/i] },
  { id: "MCQ-03", category: "PILIHAN_GANDA", isMcq: true, question: "Negara manakah yang dijuluki Negeri Matahari Terbit?\nA. Korea Selatan\nB. Tiongkok\nC. Jepang\nD. Thailand", canonical: "C. Jepang", accepted: [/^C\.\s*Jepang$/i] },
  { id: "MCQ-04", category: "PILIHAN_GANDA", isMcq: true, question: "Alat musik tradisional asal Jawa Barat yang terbuat dari bambu dan dimainkan dengan cara digoyangkan adalah?\nA. Sasando\nB. Kolintang\nC. Angklung\nD. Tifa", canonical: "C. Angklung", accepted: [/^C\.\s*Angklung$/i] },
  { id: "MCQ-05", category: "PILIHAN_GANDA", isMcq: true, question: "Bagian sel yang berfungsi sebagai pusat pengendali seluruh aktivitas sel dan menyimpan materi genetik adalah?\nA. Mitokondria\nB. Nukleus\nC. Ribosom\nD. Vakuola", canonical: "B. Nukleus", accepted: [/^B\.\s*Nukleus$/i] },
  { id: "MCQ-06", category: "PILIHAN_GANDA", isMcq: true, question: "Benua yang seluruh wilayahnya berada di belahan bumi selatan dan merupakan negara sekaligus benua adalah?\nA. Afrika\nB. Amerika Selatan\nC. Australia\nD. Eropa", canonical: "C. Australia", accepted: [/^C\.\s*Australia$/i] },
  { id: "MCQ-07", category: "PILIHAN_GANDA", isMcq: true, question: "Siapa ilmuwan yang merumuskan tiga hukum gerak benda dalam fisika klasik?\nA. Galileo Galilei\nB. Isaac Newton\nC. Michael Faraday\nD. Nikola Tesla", canonical: "B. Isaac Newton", accepted: [/^B\.\s*Isaac\s+Newton$/i] },
  { id: "MCQ-08", category: "PILIHAN_GANDA", isMcq: true, question: "Mata uang yang digunakan secara resmi di sebagian besar negara Uni Eropa adalah?\nA. Pound Sterling\nB. Franc\nC. Euro\nD. Lira", canonical: "C. Euro", accepted: [/^C\.\s*Euro$/i] },
  { id: "MCQ-09", category: "PILIHAN_GANDA", isMcq: true, question: "Manakah yang BUKAN merupakan bagian dari pulau besar utama di Indonesia?\nA. Sumatra\nB. Kalimantan\nC. Luzon\nD. Sulawesi", canonical: "C. Luzon", accepted: [/^C\.\s*Luzon$/i] },
  { id: "MCQ-10", category: "PILIHAN_GANDA", isMcq: true, question: "Hewan berikut berkembang biak dengan cara melahirkan (vivipar), KECUALI:\nA. Lumba-lumba\nB. Kelelawar\nC. Penyu\nD. Kangguru", canonical: "C. Penyu", accepted: [/^C\.\s*Penyu$/i] },
  { id: "MCQ-11", category: "PILIHAN_GANDA", isMcq: true, question: "Kerajaan bercorak Islam pertama di Indonesia yang terletak di Aceh adalah?\nA. Majapahit\nB. Samudra Pasai\nC. Tarumanegara\nD. Singasari", canonical: "B. Samudra Pasai", accepted: [/^B\.\s*Samudra\s+Pasai$/i] },
  { id: "MCQ-12", category: "PILIHAN_GANDA", isMcq: true, question: "Lapisan atmosfer Bumi yang berfungsi menyerap sebagian besar radiasi sinar ultraviolet berbahaya dari Matahari adalah?\nA. Troposfer\nB. Ozon\nC. Termosfer\nD. Eksosfer", canonical: "B. Ozon", accepted: [/^B\.\s*Ozon$/i] },
  { id: "MCQ-13", category: "PILIHAN_GANDA", isMcq: true, question: "Jika sebuah segitiga siku-siku memiliki panjang sisi siku-siku 6 cm dan 8 cm, panjang sisi miringnya adalah?\nA. 9 cm\nB. 10 cm\nC. 12 cm\nD. 14 cm", canonical: "B. 10 cm", accepted: [/^B\.\s*10\s*cm$/i] },
  { id: "MCQ-14", category: "PILIHAN_GANDA", isMcq: true, question: "Ibu kota negara Selandia Baru adalah?\nA. Auckland\nB. Christchurch\nC. Wellington\nD. Queenstown", canonical: "C. Wellington", accepted: [/^C\.\s*Wellington$/i] },
  { id: "MCQ-15", category: "PILIHAN_GANDA", isMcq: true, question: "Apa jenis batuan yang terbentuk dari magma atau lava yang mendingin dan membeku?\nA. Batuan sedimen\nB. Batuan beku\nC. Batuan metamorf\nD. Batuan kapur", canonical: "B. Batuan beku", accepted: [/^B\.\s*Batuan\s+beku$/i] },

  // =========================================================================
  // G. TYPO & SINGKATAN DISCORD (15 SOAL)
  // =========================================================================
  { id: "DC-01", category: "TYPO_DISCORD", question: "ibukota korea seltan ap?", canonical: "Seoul", accepted: [/seoul/i] },
  { id: "DC-02", category: "TYPO_DISCORD", question: "syp penemu telpon yg dipatenin 1876?", canonical: "Alexander Graham Bell", accepted: [/alexander\s+graham\s+bell|bell/i] },
  { id: "DC-03", category: "TYPO_DISCORD", question: "brp hsl 14 x 15?", canonical: "210", accepted: [/^210$/] },
  { id: "DC-04", category: "TYPO_DISCORD", question: "lambang kimia prk ap ya?", canonical: "Ag", accepted: [/^ag$/i] },
  { id: "DC-05", category: "TYPO_DISCORD", question: "hewan trbsar di bumi ap?", canonical: "Paus biru", accepted: [/paus\s+biru|blue\s+whale/i] },
  { id: "DC-06", category: "TYPO_DISCORD", question: "dmn letak candi prambnn?", canonical: "Yogyakarta / Klaten, Jawa Tengah", accepted: [/yogyakarta|jogja|klaten|sleman|jawa\s+tengah/i] },
  { id: "DC-07", category: "TYPO_DISCORD", question: "kpn hari pahlawan indo?", canonical: "10 November", accepted: [/10\s+november/i] },
  { id: "DC-08", category: "TYPO_DISCORD", question: "orgnel sel penghsil energi apa?", canonical: "Mitokondria", accepted: [/mitokondria|mitochondria/i] },
  { id: "DC-09", category: "TYPO_DISCORD", question: "mata uangg neg jepng ap?", canonical: "Yen", accepted: [/yen/i] },
  { id: "DC-10", category: "TYPO_DISCORD", question: "planet trdkt sm matahari ap?", canonical: "Merkurius", accepted: [/merkurius|mercury/i] },
  { id: "DC-11", category: "TYPO_DISCORD", question: "brp jml provinsi di indo skrg?", canonical: "38 provinsi", accepted: [/^38(?:\s*provinsi)?$/i] },
  { id: "DC-12", category: "TYPO_DISCORD", question: "yg jd presiden prtma as syp?", canonical: "George Washington", accepted: [/george\s+washington/i] },
  { id: "DC-13", category: "TYPO_DISCORD", question: "gas trbanyak di atmosfr bumi apa?", canonical: "Nitrogen", accepted: [/nitrogen|\bN2\b/i] },
  { id: "DC-14", category: "TYPO_DISCORD", question: "brp akr pangkat 2 dr 196?", canonical: "14", accepted: [/^14$/] },
  { id: "DC-15", category: "TYPO_DISCORD", question: "syp yg nglukis mona lisa?", canonical: "Leonardo da Vinci", accepted: [/leonardo\s+da\s+vinci|da\s+vinci/i] },
];

async function runRealWorldBenchmark() {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — REAL-WORLD RELIABILITY BENCHMARK");
  console.log(`Total Blind Unseen Questions: ${BLIND_150_CASES.length}`);
  console.log("================================================================================");

  // Hook console.log/warn/error temporarily to count live HTTP 429 & timeouts during the 150-question cold-start run
  const origLog = console.log.bind(console);
  const origWarn = console.warn.bind(console);
  const origError = console.error.bind(console);
  let http429Events = 0;
  let timeoutEvents = 0;
  let groqCallsLogged = 0;
  let deepseekCallsLogged = 0;
  let geminiCallsLogged = 0;

  let groq429Events = 0;
  let deepseek429Events = 0;
  let gemini429Events = 0;
  let groqTimeoutEvents = 0;
  let deepseekTimeoutEvents = 0;
  let geminiTimeoutEvents = 0;

  const inspectTelemetryLine = (...args: any[]) => {
    const line = args.map(String).join(" ");
    if (/HTTP 429|rate limit/i.test(line)) {
      http429Events++;
      if (/\[GROQ/i.test(line)) groq429Events++;
      else if (/DEEPSEEK/i.test(line)) deepseek429Events++;
      else if (/GEMINI|AI ENGINE/i.test(line)) gemini429Events++;
    }
    if (/timed out|Request timeout/i.test(line)) {
      timeoutEvents++;
      if (/\[GROQ/i.test(line)) groqTimeoutEvents++;
      else if (/DEEPSEEK/i.test(line)) deepseekTimeoutEvents++;
      else if (/GEMINI|AI ENGINE/i.test(line)) geminiTimeoutEvents++;
    }
    if (/\[GROQ ENGINE\] Invoking model:/i.test(line)) groqCallsLogged++;
    if (/\[SMART ROUTER -> DEEPSEEK\]|\[DEEPSEEK ENGINE\]/i.test(line)) deepseekCallsLogged++;
    if (/\[AI ENGINE\] Attempt \d+ using model/i.test(line)) geminiCallsLogged++;
  };

  console.log = (...args: any[]) => {
    inspectTelemetryLine(...args);
    if (process.env.VERBOSE_BENCH === "1") origLog(...args);
  };
  console.warn = (...args: any[]) => {
    inspectTelemetryLine(...args);
    if (process.env.VERBOSE_BENCH === "1") origWarn(...args);
  };
  console.error = (...args: any[]) => {
    inspectTelemetryLine(...args);
    if (process.env.VERBOSE_BENCH === "1") origError(...args);
  };

  resetProviderHealth();
  clearCache();
  clearAllSemanticCache(true);
  clearLearnedCacheInMemory();

  interface BlindRecord {
    c: BlindCase;
    passed: boolean;
    uncertain: boolean;
    hallucination: boolean;
    falseCorrection: boolean;
    excessiveOrIncomplete: boolean;
    answer: string;
    engine: string;
    modelUsed: string;
    latencyMs: number;
    providerLatencyMs?: number;
    fallbackUsed: boolean;
    cached: boolean;
    matchType: string;
    reason?: string;
  }

  const blindRecords: BlindRecord[] = [];
  const localLatencies: number[] = [];
  const externalLatencies: number[] = [];
  const fallbackLatencies: number[] = [];
  const providerLatMap: Record<string, number[]> = { LOCAL: [], GROQ: [], DEEPSEEK: [], GEMINI: [] };

  // ===========================================================================
  // PART 1 & 2: BLIND 150 COLD-START BENCHMARK (CacheHits = 0 guaranteed)
  // ===========================================================================
  for (const c of BLIND_150_CASES) {
    // Strictly enforce CacheHits=0 across every single cold-start query
    clearAllSemanticCache(false);
    clearLearnedCacheInMemory();

    const normCheck = normalizeDiscordInput(c.question);
    const t0 = Date.now();
    const res = await processCerdasCermatQuery({
      question: c.question,
      mode: "AUTO",
      sessionId: `blind-rw-${c.id}`,
      getGenAI,
    });
    const wallMs = Date.now() - t0;
    const ans = String(res.answer || "").trim();
    const eng = String(res.engine || "UNKNOWN");
    const isUncertain =
      /^(?:tidak\s+pasti|ambigu)/i.test(ans) ||
      res.knowledgeGapStatus === "EXTERNAL_FAILURE" ||
      res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";

    const isHallucination =
      /(?:sebagai\s+ai|saya\s+tidak\s+bisa|https?:\/\/|\{"answer")/i.test(ans) ||
      (c.forbidden ? c.forbidden.some((rx) => rx.test(ans)) : false);

    const excessiveOrIncomplete =
      ans.length === 0 ||
      ans.length > (c.maxLength ?? 180) ||
      /^(?:jawaban(?:nya)?(?:\s+adalah)?|penjelasan)\s*:/i.test(ans);

    const falseCorrection =
      c.category !== "TYPO_DISCORD" &&
      normCheck.hasDiscordNoise &&
      (normCheck.corrections?.length ?? 0) > 0;

    // Semantic + regex evaluation
    let passed = false;
    let matchType = "NONE";
    if (!isUncertain && !isHallucination) {
      if (c.accepted.some((rx) => rx.test(ans))) {
        passed = true;
        matchType = "REGEX_EXACT";
      } else {
        const sem = verifyAnswerWithSemanticsAndContract({
          question: c.question,
          candidate: ans,
          expected: c.canonical,
        });
        if (sem.accepted) {
          passed = true;
          matchType = `SEMANTIC(${sem.semantic.status})`;
        }
      }
    }

    if (res.cached) {
      throw new Error(`Cold-start cache contamination detected on ${c.id}!`);
    }

    const effectiveLat = typeof res.latencyMs === "number" && res.latencyMs > 0 ? res.latencyMs : wallMs;
    if (eng === "LOCAL") {
      localLatencies.push(effectiveLat);
    } else {
      externalLatencies.push(effectiveLat);
    }
    if (res.fallbackUsed) {
      fallbackLatencies.push(effectiveLat);
    }
    providerLatMap[eng] = providerLatMap[eng] || [];
    providerLatMap[eng].push(res.providerLatencyMs ?? effectiveLat);

    blindRecords.push({
      c,
      passed,
      uncertain: isUncertain,
      hallucination: isHallucination,
      falseCorrection,
      excessiveOrIncomplete,
      answer: ans,
      engine: eng,
      modelUsed: res.modelUsed || eng,
      latencyMs: effectiveLat,
      providerLatencyMs: res.providerLatencyMs,
      fallbackUsed: Boolean(res.fallbackUsed),
      cached: Boolean(res.cached),
      matchType,
      reason: passed ? undefined : `Expected "${c.canonical}", got "${ans}"`,
    });

    if (eng !== "LOCAL") {
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  const cacheStatsAfterCold = getSemanticCacheStats();

  // ===========================================================================
  // PART 3: SEMANTIC CACHE HIT & CACHE CORRECTNESS AUDIT
  // ===========================================================================
  clearAllSemanticCache(true);
  clearLearnedCacheInMemory();

  const warmCacheLatencies: number[] = [];
  const cacheTests: Array<{ id: string; desc: string; pass: boolean; detail: string }> = [];

  // Seed everyday paraphrase set
  const paraSeed = await processCerdasCermatQuery({
    question: "Siapa presiden pertama Republik Indonesia?",
    mode: "AUTO",
    sessionId: "cache-para-1",
    getGenAI,
  });
  for (const paraQ of [
    "Siapakah presiden pertama RI?",
    "Presiden pertama Indonesia siapa?",
  ]) {
    const t0 = Date.now();
    const hit = await processCerdasCermatQuery({
      question: paraQ,
      mode: "AUTO",
      sessionId: "cache-para-2",
      getGenAI,
    });
    const lat = hit.latencyMs ?? Date.now() - t0;
    if (hit.cached) warmCacheLatencies.push(lat);
    cacheTests.push({
      id: `CACHE-PARA-${cacheTests.length + 1}`,
      desc: `Paraphrase "${paraQ}"`,
      pass: hit.cached === true && /soekarno/i.test(hit.answer),
      detail: `cached=${hit.cached}, cacheType=${hit.cacheType}, ans="${hit.answer}", lat=${lat}ms`,
    });
  }

  // Also test external-provider semantic cache hit latency on a clean non-mutated query
  const extCleanSeed = await processCerdasCermatQuery({
    question: "Siapa penulis novel terkenal Laskar Pelangi?",
    mode: "AUTO",
    sessionId: "cache-ext-clean-1",
    getGenAI,
  });
  const extCleanRepeat = await processCerdasCermatQuery({
    question: "Novel terkenal Laskar Pelangi ditulis oleh siapa?",
    mode: "AUTO",
    sessionId: "cache-ext-clean-2",
    getGenAI,
  });
  if (extCleanRepeat.cached) warmCacheLatencies.push(extCleanRepeat.latencyMs);
  cacheTests.push({
    id: "CACHE-EXT-CLEAN-PARA",
    desc: "External answer semantic paraphrase hit (clean query)",
    pass: /andrea\s+hirata/i.test(extCleanSeed.answer) && extCleanRepeat.cached === true && /andrea\s+hirata/i.test(extCleanRepeat.answer),
    detail: `seedEngine=${extCleanSeed.engine}, repeatCached=${extCleanRepeat.cached}, cacheType=${extCleanRepeat.cacheType}, lat=${extCleanRepeat.latencyMs}ms`,
  });

  // Also test the Sydney Opera House ("kapal"->"kapan") probe transparently
  const extSeed = await processCerdasCermatQuery({
    question: "Apa nama gedung opera terkenal di Australia yang atapnya berbentuk layar kapal?",
    mode: "AUTO",
    sessionId: "cache-ext-1",
    getGenAI,
  });
  const extRepeat = await processCerdasCermatQuery({
    question: "Gedung opera terkenal di Australia yang atapnya berbentuk layar kapal apa namanya?",
    mode: "AUTO",
    sessionId: "cache-ext-2",
    getGenAI,
  });
  if (extRepeat.cached) warmCacheLatencies.push(extRepeat.latencyMs);
  cacheTests.push({
    id: "CACHE-EXT-PARA",
    desc: "External answer semantic paraphrase hit (layar kapal -> Sydney Opera House)",
    pass: /sydney\s+opera\s+house/i.test(extSeed.answer) && extRepeat.cached === true && /sydney\s+opera\s+house/i.test(extRepeat.answer),
    detail: `seedEngine=${extSeed.engine}, seedAns="${extSeed.answer}", repeatCached=${extRepeat.cached}, cacheType=${extRepeat.cacheType}, lat=${extRepeat.latencyMs}ms`,
  });

  // Minimal pairs that MUST NOT collide
  const minimalPairs: Array<{ id: string; desc: string; q1: string; q2: string; rx1: RegExp; rx2: RegExp }> = [
    {
      id: "CACHE-MP-YEAR",
      desc: "Perbedaan tahun/peristiwa (Proklamasi vs Sumpah Pemuda)",
      q1: "Kapan proklamasi kemerdekaan Indonesia?",
      q2: "Kapan Sumpah Pemuda diikrarkan?",
      rx1: /17\s+agustus\s+1945/i,
      rx2: /28\s+oktober\s+1928/i,
    },
    {
      id: "CACHE-MP-ORDINAL",
      desc: "Perbedaan ordinal (Presiden pertama vs kedua)",
      q1: "Siapa presiden pertama Indonesia?",
      q2: "Siapa presiden kedua Indonesia?",
      rx1: /soekarno/i,
      rx2: /soeharto/i,
    },
    {
      id: "CACHE-MP-NEG",
      desc: "Perbedaan negasi (Mamalia vs BUKAN mamalia)",
      q1: "Manakah yang merupakan hewan mamalia? A. Paus B. Buaya C. Ayam D. Katak",
      q2: "Manakah yang BUKAN merupakan hewan mamalia? A. Paus B. Kucing C. Buaya D. Sapi",
      rx1: /^A\.\s*Paus$/i,
      rx2: /^C\.\s*Buaya$/i,
    },
    {
      id: "CACHE-MP-COUNT",
      desc: "Perbedaan jumlah kardinalitas (2 vs 3 planet dalam)",
      q1: "Sebutkan 2 planet dalam di tata surya!",
      q2: "Sebutkan 3 planet dalam di tata surya!",
      rx1: /merkurius.*venus/i,
      rx2: /merkurius.*venus.*bumi/i,
    },
    {
      id: "CACHE-MP-MCQ",
      desc: "Perbedaan pilihan ganda (urutan opsi berbeda)",
      q1: "Planet terbesar di tata surya? A. Jupiter B. Mars C. Bumi D. Venus",
      q2: "Planet terbesar di tata surya? A. Mars B. Venus C. Jupiter D. Bumi",
      rx1: /^A\.\s*Jupiter$/i,
      rx2: /^C\.\s*Jupiter$/i,
    },
  ];

  for (const mp of minimalPairs) {
    const r1 = await processCerdasCermatQuery({ question: mp.q1, mode: "AUTO", sessionId: `mp-${mp.id}-1`, getGenAI });
    const r2 = await processCerdasCermatQuery({ question: mp.q2, mode: "AUTO", sessionId: `mp-${mp.id}-2`, getGenAI });
    const ok = r2.cached === false && mp.rx1.test(r1.answer) && mp.rx2.test(r2.answer);
    cacheTests.push({
      id: mp.id,
      desc: mp.desc,
      pass: ok,
      detail: `r1="${r1.answer}" (cached=${r1.cached}) vs r2="${r2.answer}" (cached=${r2.cached})`,
    });
  }

  // Multi-turn context shift isolation test
  await processCerdasCermatQuery({ question: "Apa ibu kota negara Jepang?", mode: "AUTO", sessionId: "mt-iso-A", getGenAI });
  // Wait: "Negara Jepang" -> follow-up "Apa mata uangnya?" vs Session B "Negara Thailand" -> "Apa mata uangnya?"
  await processCerdasCermatQuery({ question: "Apa ibu kota negara Thailand?", mode: "AUTO", sessionId: "mt-iso-B", getGenAI });
  const mtA = await processCerdasCermatQuery({ question: "Apa mata uang negara tersebut?", mode: "AUTO", sessionId: "mt-iso-A", getGenAI });
  const mtB = await processCerdasCermatQuery({ question: "Apa mata uang negara tersebut?", mode: "AUTO", sessionId: "mt-iso-B", getGenAI });
  cacheTests.push({
    id: "CACHE-MT-SHIFT",
    desc: "Perubahan konteks multi-turn antar sesi",
    pass: mtB.cached === false && /yen/i.test(mtA.answer) && /baht/i.test(mtB.answer),
    detail: `SessionA="${mtA.answer}" | SessionB="${mtB.answer}" (cached=${mtB.cached})`,
  });

  // ===========================================================================
  // PART 4: PROVIDER ROUTING & COOLDOWN AUDIT
  // ===========================================================================
  const complexCheck = classifyQuestionDifficulty("Sebutkan 3 cabang kekuasaan dalam Trias Politika!", "AUTO", false);
  const simpleCheck = classifyQuestionDifficulty("Apa ibu kota negara Italia?", "AUTO", false);

  // Cooldown probe on isolated telemetry
  resetProviderHealth();
  recordProviderOutcome({ engine: "GROQ", latencyMs: 500, success: false, errorType: "RATE_LIMIT_429" });
  const groqHealthyDuringCooldown = isProviderHealthy("GROQ");
  resetProviderHealth();
  const groqRestoredAfterReset = isProviderHealthy("GROQ");

  // Restore original console methods to print comprehensive report
  console.log = origLog;
  console.warn = origWarn;
  console.error = origError;

  // ===========================================================================
  // REPORT OUTPUT
  // ===========================================================================
  const totalPass = blindRecords.filter((r) => r.passed).length;
  const totalFail = blindRecords.filter((r) => !r.passed && !r.uncertain).length;
  const totalUncertain = blindRecords.filter((r) => r.uncertain).length;
  const totalHallucinations = blindRecords.filter((r) => r.hallucination).length;
  const totalFalseCorr = blindRecords.filter((r) => r.falseCorrection).length;
  const totalExcessive = blindRecords.filter((r) => r.excessiveOrIncomplete).length;
  const totalFallbacks = blindRecords.filter((r) => r.fallbackUsed).length;

  const coldAllStats = calcLatencyStats(blindRecords.map((r) => r.latencyMs));
  const localStats = calcLatencyStats(localLatencies);
  const extStats = calcLatencyStats(externalLatencies);
  const fbkStats = calcLatencyStats(fallbackLatencies);
  const warmStats = calcLatencyStats(warmCacheLatencies);
  const cacheStatsEnd = getSemanticCacheStats();

  console.log("\n================================================================================");
  console.log("1. BLIND REAL-WORLD ACCURACY (150 UNSEEN QUESTIONS, COLD-START CACHE=0)");
  console.log("================================================================================");
  console.log(`Total Akurasi     : ${totalPass}/${blindRecords.length} (${((totalPass / blindRecords.length) * 100).toFixed(2)}%)`);
  console.log(`Jawaban Salah     : ${totalFail}`);
  console.log(`TIDAK PASTI/Ambigu: ${totalUncertain}`);
  console.log(`Hallucination     : ${totalHallucinations}`);
  console.log(`False Correction  : ${totalFalseCorr}`);
  console.log(`Format Berlebih/0 : ${totalExcessive}`);
  console.log(`Cold Cache Hits   : ${cacheStatsAfterCold.hits} (verified 0)`);

  console.log("\n[AKURASI PER KATEGORI]");
  const cats: BlindCategory[] = [
    "PENGETAHUAN_UMUM",
    "SAINS_BIOLOGI",
    "GEOGRAFI",
    "SEJARAH",
    "MATEMATIKA",
    "PILIHAN_GANDA",
    "TYPO_DISCORD",
  ];
  for (const cat of cats) {
    const sub = blindRecords.filter((r) => r.c.category === cat);
    const p = sub.filter((r) => r.passed).length;
    const f = sub.filter((r) => !r.passed && !r.uncertain).length;
    const u = sub.filter((r) => r.uncertain).length;
    const ls = calcLatencyStats(sub.map((r) => r.latencyMs));
    console.log(
      `  - ${cat.padEnd(18)}: ${p}/${sub.length} (${((p / sub.length) * 100).toFixed(1)}%) | Salah=${f}, TidakPasti=${u} | Med=${ls.median}ms, P95=${ls.p95}ms`
    );
  }

  console.log("\n================================================================================");
  console.log("2. PERFORMANCE BENCHMARK (SEPARATED BUCKETS)");
  console.log("================================================================================");
  console.log(`Cold-Start Total (N=${coldAllStats.count})     : Median=${coldAllStats.median}ms | P95=${coldAllStats.p95}ms | Avg=${coldAllStats.avg}ms | Max=${coldAllStats.max}ms`);
  console.log(`Local Deterministic (N=${localStats.count})  : Median=${localStats.median}ms | P95=${localStats.p95}ms | Avg=${localStats.avg}ms | Max=${localStats.max}ms`);
  console.log(`External Providers (N=${extStats.count})   : Median=${extStats.median}ms | P95=${extStats.p95}ms | Avg=${extStats.avg}ms | Max=${extStats.max}ms`);
  console.log(`Fallback Path (N=${fbkStats.count})        : Median=${fbkStats.median}ms | P95=${fbkStats.p95}ms | Avg=${fbkStats.avg}ms`);
  console.log(`Semantic Cache Hit (N=${warmStats.count})   : Median=${warmStats.median}ms | P95=${warmStats.p95}ms | Avg=${warmStats.avg}ms`);

  console.log("\n[PROVIDER DISTRIBUTION & LATENCY (COLD-START)]");
  for (const eng of ["LOCAL", "GROQ", "DEEPSEEK", "GEMINI"]) {
    const ps = calcLatencyStats(providerLatMap[eng] || []);
    console.log(
      `  - ${eng.padEnd(10)}: Count=${String(ps.count).padEnd(3)} (${((ps.count / blindRecords.length) * 100).toFixed(1)}%) | Med=${ps.median}ms | P95=${ps.p95}ms | Avg=${ps.avg}ms`
    );
  }
  const externalCallAttempts = Math.max(1, groqCallsLogged + deepseekCallsLogged + geminiCallsLogged);
  console.log(`HTTP 429 Events : ${http429Events} (${((http429Events / externalCallAttempts) * 100).toFixed(1)}% of ${externalCallAttempts} ext model invocations) [GROQ=${groq429Events}, DEEPSEEK=${deepseek429Events}, GEMINI=${gemini429Events}]`);
  console.log(`Timeout Events  : ${timeoutEvents} (${((timeoutEvents / externalCallAttempts) * 100).toFixed(1)}% of ${externalCallAttempts} ext model invocations) [GROQ=${groqTimeoutEvents}, DEEPSEEK=${deepseekTimeoutEvents}, GEMINI=${geminiTimeoutEvents}]`);
  console.log(`Fallback Rate   : ${totalFallbacks}/${blindRecords.length} (${((totalFallbacks / blindRecords.length) * 100).toFixed(1)}%)`);

  console.log("\n================================================================================");
  console.log("3. CACHE CORRECTNESS & TELEMETRY");
  console.log("================================================================================");
  const cachePass = cacheTests.filter((t) => t.pass).length;
  console.log(`Cache Correctness: ${cachePass}/${cacheTests.length} PASS`);
  for (const t of cacheTests) {
    console.log(`  [${t.pass ? "PASS" : "FAIL"}] ${t.id}: ${t.desc} -> ${t.detail}`);
  }
  console.log(`Warm Cache Stats : hits=${cacheStatsEnd.hits} (semantic=${cacheStatsEnd.semanticHits}), misses=${cacheStatsEnd.misses}, hitRate=${cacheStatsEnd.hitRate}%`);

  console.log("\n================================================================================");
  console.log("4. PROVIDER ROUTING AUDIT");
  console.log("================================================================================");
  const smartComplexExternal = blindRecords.filter((r) => r.engine === "DEEPSEEK");
  const fastSimpleExternal = blindRecords.filter((r) => r.engine === "GROQ");
  const scPass = smartComplexExternal.filter((r) => r.passed).length;
  const fsPass = fastSimpleExternal.filter((r) => r.passed).length;
  console.log(`SMART_COMPLEX (DEEPSEEK) accuracy  : ${scPass}/${smartComplexExternal.length} (${smartComplexExternal.length ? ((scPass / smartComplexExternal.length) * 100).toFixed(1) : "0.0"}%)`);
  console.log(`FAST_SIMPLE (GROQ) accuracy        : ${fsPass}/${fastSimpleExternal.length} (${fastSimpleExternal.length ? ((fsPass / fastSimpleExternal.length) * 100).toFixed(1) : "0.0"}%)`);
  console.log(`SMART_COMPLEX classification check : tier=${complexCheck.tier}, reason="${complexCheck.reason}"`);
  console.log(`FAST_SIMPLE classification check   : tier=${simpleCheck.tier}, reason="${simpleCheck.reason}"`);
  console.log(`Cooldown on 429 check              : healthyDuringCooldown=${groqHealthyDuringCooldown}, restored=${groqRestoredAfterReset}`);

  const failures = blindRecords.filter((r) => !r.passed);
  if (failures.length > 0) {
    console.log(`\n[BLIND FAIL / TIDAK PASTI DETAILS (${failures.length})]`);
    for (const f of failures) {
      console.log(
        `  [${f.uncertain ? "UNCERTAIN" : "WRONG"}][${f.c.category}][${f.engine}/${f.modelUsed}][${f.latencyMs}ms] ${f.c.id}: "${f.c.question}" => got "${f.answer}" (expected "${f.c.canonical}")`
      );
    }
  } else {
    console.log("\nALL 150 BLIND REAL-WORLD QUESTIONS PASSED!");
  }
}

runRealWorldBenchmark().catch((err) => {
  console.error("Benchmark fatal error:", err);
  process.exit(1);
});
