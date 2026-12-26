/**
 * CERDAS CERMAT AI — BLACK-BOX GENERALIZATION AUDIT #25
 * 200 Brand New Unseen Generalization Test Cases
 * 
 * Execution Engine: Production Black-Box Pipeline
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import * as fs from "fs";

export interface Audit25TestCase {
  id: string;
  domain: string;
  question: string;
  expectedDescription: string;
  sessionId?: string; // For multi-turn contextual reasoning
  validate: (answer: string, context?: any) => { pass: boolean; reason?: string; failureType?: string; rootCause?: string };
}

export const AUDIT_25_TEST_CASES: Audit25TestCase[] = [
  // =========================================================================
  // A. GENERAL KNOWLEDGE (15 Questions)
  // =========================================================================
  {
    id: "GK-01",
    domain: "General Knowledge",
    question: "Apa nama zat hijau daun yang berperan penting dalam proses fotosintesis tumbuhan?",
    expectedDescription: "Klorofil",
    validate: (a) => ({
      pass: /klorofil|chlorophyll/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali klorofil sebagai zat hijau daun",
    }),
  },
  {
    id: "GK-02",
    domain: "General Knowledge",
    question: "Negara manakah yang pertama kali meluncurkan satelit buatan manusia Sputnik 1 ke luar angkasa pada tahun 1957?",
    expectedDescription: "Uni Soviet (USSR)",
    validate: (a) => ({
      pass: /uni\s+soviet|ussr|soviet\s+union/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengidentifikasi Uni Soviet sebagai peluncur Sputnik 1",
    }),
  },
  {
    id: "GK-03",
    domain: "General Knowledge",
    question: "Hewan mamalia apa yang dikenal sebagai satu-satunya mamalia sejati yang mampu terbang secara aktif?",
    expectedDescription: "Kelelawar",
    validate: (a) => ({
      pass: /kelelawar|bat\b/i.test(a) && !/tupai/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali kelelawar sebagai mamalia terbang",
    }),
  },
  {
    id: "GK-04",
    domain: "General Knowledge",
    question: "Senyawa kimia apa yang membentuk komponen utama dari batu kapur, marmer, dan cangkang telur?",
    expectedDescription: "Kalsium karbonat (CaCO3)",
    validate: (a) => ({
      pass: /kalsium\s+karbonat|caco3|calcium\s+carbonate/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengidentifikasi kalsium karbonat",
    }),
  },
  {
    id: "GK-05",
    domain: "General Knowledge",
    question: "Siapa komponis klasik asal Jerman yang tetap menggubah simfoni kesembilan yang terkenal meskipun mengalami gangguan pendengaran berat?",
    expectedDescription: "Ludwig van Beethoven",
    validate: (a) => ({
      pass: /beethoven/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Beethoven",
    }),
  },
  {
    id: "GK-06",
    domain: "General Knowledge",
    question: "Pulau terbesar di dunia yang bukan merupakan benua tersendiri dan tertutup sebagian besar lapisan es adalah",
    expectedDescription: "Greenland (Tanah Hijau)",
    validate: (a) => ({
      pass: /greenland|tanah\s+hijau|kalaallit/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Greenland sebagai pulau non-benua terbesar",
    }),
  },
  {
    id: "GK-07",
    domain: "General Knowledge",
    question: "Organel seluler apa yang sering dijuluki sebagai 'the powerhouse of the cell' karena memproduksi molekul ATP?",
    expectedDescription: "Mitokondria",
    validate: (a) => ({
      pass: /mitokondria|mitochondria/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali mitokondria",
    }),
  },
  {
    id: "GK-08",
    domain: "General Knowledge",
    question: "Apakah nama selat sempit yang memisahkan pulau Britania Raya dari daratan utama benua Eropa?",
    expectedDescription: "Selat Dover / Selat Inggris (English Channel)",
    validate: (a) => ({
      pass: /selat\s+dover|selat\s+inggris|english\s+channel|pas-de-calais/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Selat Dover/Inggris",
    }),
  },
  {
    id: "GK-09",
    domain: "General Knowledge",
    question: "Skala Richter dan Skala Magnitudo Momen (Mw) digunakan dalam sains kebumian untuk mengukur besaran apa?",
    expectedDescription: "Kekuatan / magnitudo gempa bumi",
    validate: (a) => ({
      pass: /gempa\s+bumi|gempa|seismik|earthquake/i.test(a),
      failureType: "F1",
      rootCause: "Gagal menghubungkan skala Richter dengan gempa bumi",
    }),
  },
  {
    id: "GK-10",
    domain: "General Knowledge",
    question: "Piala Penghargaan Nobel Perdamaian secara tradisional diserahkan di kota apa, berbeda dari Nobel bidang lainnya yang diserahkan di Stockholm?",
    expectedDescription: "Oslo (Norwegia)",
    validate: (a) => ({
      pass: /oslo/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Oslo sebagai tempat penyerahan Nobel Perdamaian",
    }),
  },
  {
    id: "GK-11",
    domain: "General Knowledge",
    question: "Di dalam tubuh manusia, vitamin apakah yang terutama disintesis secara alami di kulit dengan bantuan paparan sinar ultraviolet matahari?",
    expectedDescription: "Vitamin D",
    validate: (a) => ({
      pass: /vitamin\s+d\b/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Vitamin D",
    }),
  },
  {
    id: "GK-12",
    domain: "General Knowledge",
    question: "Instrumen optik apa yang diciptakan untuk melihat benda-benda berukuran mikroskopis yang tidak dapat diamati dengan mata telanjang?",
    expectedDescription: "Mikroskop",
    validate: (a) => ({
      pass: /mikroskop|microscope/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali mikroskop",
    }),
  },
  {
    id: "GK-13",
    domain: "General Knowledge",
    question: "Logam apa yang memiliki nomor atom 79 pada tabel periodik dan memiliki lambang unsur Au dari kata Latin aurum?",
    expectedDescription: "Emas (Gold)",
    validate: (a) => ({
      pass: /emas|gold\b/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali emas/Au",
    }),
  },
  {
    id: "GK-14",
    domain: "General Knowledge",
    question: "Apakah nama gurun pasir terluas di benua Afrika yang membentang di bagian utara benua tersebut?",
    expectedDescription: "Gurun Sahara",
    validate: (a) => ({
      pass: /sahara/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Gurun Sahara",
    }),
  },
  {
    id: "GK-15",
    domain: "General Knowledge",
    question: "Siapakah tokoh penjelajah asal Venesia yang melakukan perjalanan darat ke Tiongkok pada masa Dinasti Yuan dan menuliskan catatannya dalam buku perjalanannya?",
    expectedDescription: "Marco Polo",
    validate: (a) => ({
      pass: /marco\s+polo/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Marco Polo",
    }),
  },

  // =========================================================================
  // B. GEOGRAPHY (15 Questions)
  // =========================================================================
  {
    id: "GEO-01",
    domain: "Geography",
    question: "Negara di kawasan Amerika Selatan manakah yang memiliki garis pantai paling panjang dan membentang sempit di sepanjang sisi barat pegunungan Andes?",
    expectedDescription: "Chili (Chile)",
    validate: (a) => ({
      pass: /chili|chile/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Chili",
    }),
  },
  {
    id: "GEO-02",
    domain: "Geography",
    question: "Danau terluas di dunia berdasarkan luas permukaan yang secara teknis merupakan perairan tertutup asin adalah",
    expectedDescription: "Laut Kaspia (Caspian Sea)",
    validate: (a) => ({
      pass: /kaspia|caspian/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Laut Kaspia",
    }),
  },
  {
    id: "GEO-03",
    domain: "Geography",
    question: "Kota apakah yang menjadi ibukota resmi dari negara Selandia Baru (New Zealand)?",
    expectedDescription: "Wellington",
    validate: (a) => ({
      pass: /wellington/i.test(a) && !/auckland/i.test(a),
      failureType: "F2",
      rootCause: "Gagal menjawab Wellington (tertukar Auckland)",
    }),
  },
  {
    id: "GEO-04",
    domain: "Geography",
    question: "Sungai terpanjang di benua Eropa yang mengalir melintasi Rusia dan bermuara di Laut Kaspia adalah",
    expectedDescription: "Sungai Volga",
    validate: (a) => ({
      pass: /volga/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Sungai Volga",
    }),
  },
  {
    id: "GEO-05",
    domain: "Geography",
    question: "Kepulauan Galapagos yang terkenal karena keanekaragaman flora dan fauna endemiknya merupakan wilayah dari negara apa?",
    expectedDescription: "Ekuador (Ecuador)",
    validate: (a) => ({
      pass: /ekuador|ecuador/i.test(a),
      failureType: "F2",
      rootCause: "Gagal menghubungkan Galapagos dengan Ekuador",
    }),
  },
  {
    id: "GEO-06",
    domain: "Geography",
    question: "Ibukota dari negara Maroko di kawasan Afrika Utara adalah",
    expectedDescription: "Rabat",
    validate: (a) => ({
      pass: /rabat/i.test(a) && !/casablanca/i.test(a),
      failureType: "F2",
      rootCause: "Gagal menyebutkan Rabat (tertukar Casablanca)",
    }),
  },
  {
    id: "GEO-07",
    domain: "Geography",
    question: "Gunung tertinggi di benua Afrika yang merupakan gunung berapi tidak aktif bersalju abadi di puncaknya adalah",
    expectedDescription: "Gunung Kilimanjaro",
    validate: (a) => ({
      pass: /kilimanjaro/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Kilimanjaro",
    }),
  },
  {
    id: "GEO-08",
    domain: "Geography",
    question: "Negara tanpa laut (landlocked country) manakah di Amerika Selatan yang terkurung sepenuhnya di antara Brasil, Argentina, dan Bolivia?",
    expectedDescription: "Paraguay",
    validate: (a) => ({
      pass: /paraguay/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengidentifikasi Paraguay",
    }),
  },
  {
    id: "GEO-09",
    domain: "Geography",
    question: "Kanal atau terusan buatan yang menghubungkan Laut Tengah dengan Laut Merah di wilayah Mesir dinamakan",
    expectedDescription: "Terusan Suez",
    validate: (a) => ({
      pass: /suez/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Terusan Suez",
    }),
  },
  {
    id: "GEO-10",
    domain: "Geography",
    question: "Provinsi di Indonesia manakah yang secara administratif memiliki ibukota bernama Kota Palangka Raya?",
    expectedDescription: "Kalimantan Tengah",
    validate: (a) => ({
      pass: /kalimantan\s+tengah|kalteng/i.test(a),
      failureType: "F2",
      rootCause: "Gagal memetakan Palangka Raya ke Kalimantan Tengah",
    }),
  },
  {
    id: "GEO-11",
    domain: "Geography",
    question: "Ibukota negara Kanada yang berada di provinsi Ontario adalah",
    expectedDescription: "Ottawa",
    validate: (a) => ({
      pass: /ottawa/i.test(a) && !/toronto|vancouver|montreal/i.test(a),
      failureType: "F2",
      rootCause: "Gagal menjawab Ottawa (tertukar Toronto)",
    }),
  },
  {
    id: "GEO-12",
    domain: "Geography",
    question: "Selat yang memisahkan Pulau Sumatera dan Pulau Bangka di Kepulauan Bangka Belitung adalah",
    expectedDescription: "Selat Bangka",
    validate: (a) => ({
      pass: /selat\s+bangka/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Selat Bangka",
    }),
  },
  {
    id: "GEO-13",
    domain: "Geography",
    question: "Negara kepulauan di Samudra Atlantik yang memiliki ibukota bernama Reykjavik adalah",
    expectedDescription: "Islandia (Iceland)",
    validate: (a) => ({
      pass: /islandia|iceland/i.test(a),
      failureType: "F2",
      rootCause: "Gagal menghubungkan Reykjavik dengan Islandia",
    }),
  },
  {
    id: "GEO-14",
    domain: "Geography",
    question: "Titik perbatasan paling selatan benua Afrika yang sering dianggap sebagai batas simbolis antara Samudra Atlantik dan Samudra Hindia adalah",
    expectedDescription: "Tanjung Agulhas (Cape Agulhas)",
    validate: (a) => ({
      pass: /agulhas/i.test(a) || /harapan|good\s+hope/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Tanjung Agulhas",
    }),
  },
  {
    id: "GEO-15",
    domain: "Geography",
    question: "Air terjun tertinggi di dunia yang tidak terputus (uninterrupted waterfall) terletak di negara Venezuela dengan nama",
    expectedDescription: "Air Terjun Angel (Salto Angel)",
    validate: (a) => ({
      pass: /angel|salto\s+angel/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Angel Falls",
    }),
  },

  // =========================================================================
  // C. HISTORY (15 Questions)
  // =========================================================================
  {
    id: "HIS-01",
    domain: "History",
    question: "Perjanjian bersejarah apa yang ditandatangani pada tahun 1648 dan mengakhiri Perang Tiga Puluh Tahun di Eropa serta melahirkan konsep kedaulatan negara-bangsa modern?",
    expectedDescription: "Perdamaian Westphalia (Peace of Westphalia)",
    validate: (a) => ({
      pass: /westphalia|westfalia/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Perjanjian Westphalia",
    }),
  },
  {
    id: "HIS-02",
    domain: "History",
    question: "Siapakah kaisar pertama yang menyatukan Tiongkok dan memerintahkan pembangunan kompleks makam dengan ribuan Prajurit Terakota?",
    expectedDescription: "Qin Shi Huang",
    validate: (a) => ({
      pass: /qin\s+shi\s+huang|shihuangdi|qin\s+shihuang/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengidentifikasi Qin Shi Huang",
    }),
  },
  {
    id: "HIS-03",
    domain: "History",
    question: "Pada tanggal berapakah teks Proklamasi Kemerdekaan Indonesia dibacakan oleh Soekarno di Jalan Pegangsaan Timur No. 56?",
    expectedDescription: "17 Agustus 1945",
    validate: (a) => ({
      pass: /17\s+agustus\s+1945/i.test(a),
      failureType: "F6",
      rootCause: "Gagal menyebutkan tanggal lengkap proklamasi RI",
    }),
  },
  {
    id: "HIS-04",
    domain: "History",
    question: "Pemberontakan petani dan rakyat di Jawa melawan pemerintah kolonial Belanda yang dipimpin oleh Pangeran Diponegoro berlangsung pada rentang tahun berapa?",
    expectedDescription: "1825 - 1830",
    validate: (a) => ({
      pass: /1825/i.test(a) && /1830/i.test(a),
      failureType: "F6",
      rootCause: "Gagal menyebutkan rentang tahun Perang Diponegoro (1825-1830)",
    }),
  },
  {
    id: "HIS-05",
    domain: "History",
    question: "Raja Prancis yang dieksekusi dengan guillotine selama Revolusi Prancis pada bulan Januari 1793 adalah",
    expectedDescription: "Louis XVI",
    validate: (a) => ({
      pass: /louis\s+(xvi|16|ke-16)/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengidentifikasi Louis XVI",
    }),
  },
  {
    id: "HIS-06",
    domain: "History",
    question: "Kerajaan maritim Hindu-Buddha terbesar di nusantara yang berpusat di Jawa Timur dan mencapai puncak kejayaan pada masa pemerintahan Hayam Wuruk dan Mahapatih Gajah Mada adalah",
    expectedDescription: "Kerajaan Majapahit",
    validate: (a) => ({
      pass: /majapahit/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Majapahit",
    }),
  },
  {
    id: "HIS-07",
    domain: "History",
    question: "Perang saudara Amerika Serikat (American Civil War) yang mempertemukan pihak Union dan Konfederasi berakhir pada tahun",
    expectedDescription: "1865",
    validate: (a) => ({
      pass: /1865/i.test(a),
      failureType: "F6",
      rootCause: "Gagal menyebutkan tahun berakhirnya perang sipil AS",
    }),
  },
  {
    id: "HIS-08",
    domain: "History",
    question: "Konferensi Tingkat Tinggi Asia-Afrika (KAA) yang melahirkan Dasa Sila Bandung diselenggarakan pada tahun berapa?",
    expectedDescription: "1955",
    validate: (a) => ({
      pass: /1955/i.test(a),
      failureType: "F6",
      rootCause: "Gagal menyebutkan tahun KAA Bandung 1955",
    }),
  },
  {
    id: "HIS-09",
    domain: "History",
    question: "Siapakah panglima perang Romawi yang dinobatkan sebagai diktator seumur hidup sebelum akhirnya dibunuh di Senat pada peristiwa Ides of March tahun 44 SM?",
    expectedDescription: "Julius Caesar",
    validate: (a) => ({
      pass: /julius\s+caesar|caesar/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Julius Caesar",
    }),
  },
  {
    id: "HIS-10",
    domain: "History",
    question: "Kapal penumpang samudera legendaris dari perusahaan White Star Line yang karam di Samudra Atlantik Utara pada April 1912 adalah",
    expectedDescription: "RMS Titanic",
    validate: (a) => ({
      pass: /titanic/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Titanic",
    }),
  },
  {
    id: "HIS-11",
    domain: "History",
    question: "Presiden Uni Soviet terakhir yang memperkenalkan kebijakan Glasnost dan Perestroika sebelum runtuhnya Uni Soviet pada tahun 1991 adalah",
    expectedDescription: "Mikhail Gorbachev",
    validate: (a) => ({
      pass: /gorbachev/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Mikhail Gorbachev",
    }),
  },
  {
    id: "HIS-12",
    domain: "History",
    question: "Sultan dari Kesultanan Gowa yang dijuluki oleh penjajah Belanda sebagai 'Ayam Jantan dari Timur' karena keberaniannya adalah",
    expectedDescription: "Sultan Hasanuddin",
    validate: (a) => ({
      pass: /hasanuddin/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Sultan Hasanuddin",
    }),
  },
  {
    id: "HIS-13",
    domain: "History",
    question: "Dokumen piagam hak asasi bersejarah yang dipaksakan oleh para baron feodal Inggris kepada Raja John di Runnymede pada tahun 1215 dinamakan",
    expectedDescription: "Magna Carta",
    validate: (a) => ({
      pass: /magna\s+carta/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Magna Carta",
    }),
  },
  {
    id: "HIS-14",
    domain: "History",
    question: "Kota di Jepang yang dijatuhi bom atom kedua oleh Amerika Serikat pada tanggal 9 Agustus 1945 setelah Hiroshima adalah",
    expectedDescription: "Nagasaki",
    validate: (a) => ({
      pass: /nagasaki/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Nagasaki",
    }),
  },
  {
    id: "HIS-15",
    domain: "History",
    question: "Perdana menteri Inggris yang memimpin Britania Raya meraih kemenangan dalam Perang Dunia II dan terkenal dengan pidato-pidatonya yang membakar semangat adalah",
    expectedDescription: "Winston Churchill",
    validate: (a) => ({
      pass: /churchill/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Winston Churchill",
    }),
  },

  // =========================================================================
  // D. SCIENCE (15 Questions)
  // =========================================================================
  {
    id: "SCI-01",
    domain: "Science",
    question: "Hukum gerak Newton keberapa yang menyatakan bahwa setiap aksi akan menimbulkan reaksi yang sama besar namun berlawanan arah?",
    expectedDescription: "Hukum III Newton (Hukum 3 Newton)",
    validate: (a) => ({
      pass: /ketiga|ke-3|ke\s+3|iii\b|hukum\s+3/i.test(a),
      failureType: "F1",
      rootCause: "Gagal mengidentifikasi Hukum III Newton",
    }),
  },
  {
    id: "SCI-02",
    domain: "Science",
    question: "Gas mulia paling ringan yang tidak berwarna, tidak berbau, dan memiliki nomor atom 2 pada tabel periodik adalah",
    expectedDescription: "Helium (He)",
    validate: (a) => ({
      pass: /helium/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Helium",
    }),
  },
  {
    id: "SCI-03",
    domain: "Science",
    question: "Proses pembelahan sel eukariotik yang menghasilkan dua sel anakan dengan jumlah kromosom yang identik dengan sel induk disebut",
    expectedDescription: "Mitosis",
    validate: (a) => ({
      pass: /mitosis/i.test(a) && !/meiosis\s+saja/i.test(a),
      failureType: "F1",
      rootCause: "Gagal membedakan mitosis dari meiosis",
    }),
  },
  {
    id: "SCI-04",
    domain: "Science",
    question: "Partikel subatomik yang bermuatan negatif dan mengelilingi inti atom pada lintasan orbital disebut",
    expectedDescription: "Elektron",
    validate: (a) => ({
      pass: /elektron|electron/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali elektron",
    }),
  },
  {
    id: "SCI-05",
    domain: "Science",
    question: "Berapakah kecepatan cahaya dalam ruang hampa udara dalam satuan kilometer per detik (dibulatkan)?",
    expectedDescription: "300.000 km/s (atau 299.792 km/s)",
    validate: (a) => ({
      pass: /300\.?000|299\.?792/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menyebutkan kecepatan cahaya ~300.000 km/s",
    }),
  },
  {
    id: "SCI-06",
    domain: "Science",
    question: "Asam nukleat ganda berpilin (double helix) yang menyimpan instruksi genetika seluruh makhluk hidup dikenal dengan singkatan",
    expectedDescription: "DNA (Deoxyribonucleic Acid)",
    validate: (a) => ({
      pass: /\bdna\b|asam\s+deoksiribonukleat/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengidentifikasi DNA",
    }),
  },
  {
    id: "SCI-07",
    domain: "Science",
    question: "Planet manakah di tata surya kita yang memiliki kepadatan massa jenis rata-rata paling rendah, bahkan lebih kecil dari massa jenis air?",
    expectedDescription: "Saturnus",
    validate: (a) => ({
      pass: /saturnus|saturn\b/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Saturnus sebagai planet bermassa jenis < air",
    }),
  },
  {
    id: "SCI-08",
    domain: "Science",
    question: "Reaksi kimia pembakaran yang melepaskan kalor atau energi panas ke lingkungan disebut reaksi",
    expectedDescription: "Reaksi eksoterm (eksotermik)",
    validate: (a) => ({
      pass: /eksoterm|exothermic/i.test(a),
      failureType: "F1",
      rootCause: "Gagal mengidentifikasi reaksi eksoterm",
    }),
  },
  {
    id: "SCI-09",
    domain: "Science",
    question: "Lapisan atmosfer bumi manakah yang menjadi tempat sebagian besar fenomena cuaca seperti awan, hujan, dan angin terjadi?",
    expectedDescription: "Troposfer",
    validate: (a) => ({
      pass: /troposfer|troposphere/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengidentifikasi Troposfer",
    }),
  },
  {
    id: "SCI-10",
    domain: "Science",
    question: "Apakah nama ilmiah pigmen sel darah merah yang bertugas mengikat dan membawa oksigen dari paru-paru ke seluruh jaringan tubuh?",
    expectedDescription: "Hemoglobin",
    validate: (a) => ({
      pass: /hemoglobin/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali hemoglobin",
    }),
  },
  {
    id: "SCI-11",
    domain: "Science",
    question: "Jika hambatan suatu rangkaian listrik bernilai 10 ohm dan dialiri arus listrik sebesar 2 ampere, berapakah tegangan listriknya menurut Hukum Ohm?",
    expectedDescription: "20 Volt (V = I * R = 2 * 10)",
    validate: (a) => ({
      pass: /\b20\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung tegangan V = I * R = 20 V",
    }),
  },
  {
    id: "SCI-12",
    domain: "Science",
    question: "Unsur kimia paling melimpah di alam semesta yang menyusun sebagian besar bintang adalah",
    expectedDescription: "Hidrogen",
    validate: (a) => ({
      pass: /hidrogen|hydrogen/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Hidrogen sebagai unsur paling melimpah di alam semesta",
    }),
  },
  {
    id: "SCI-13",
    domain: "Science",
    question: "Simbiosis antara dua organisme di mana salah satu pihak diuntungkan sedangkan pihak lainnya dirugikan dinamakan",
    expectedDescription: "Parasitisme",
    validate: (a) => ({
      pass: /parasitisme|parasit/i.test(a),
      failureType: "F1",
      rootCause: "Gagal mengidentifikasi parasitisme",
    }),
  },
  {
    id: "SCI-14",
    domain: "Science",
    question: "Berapa titik beku air murni dalam skala temperatur Fahrenheit pada tekanan atmosfer standar 1 atm?",
    expectedDescription: "32 derajat Fahrenheit (32°F)",
    validate: (a) => ({
      pass: /\b32\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menyebutkan 32 derajat Fahrenheit",
    }),
  },
  {
    id: "SCI-15",
    domain: "Science",
    question: "Apakah nama lensa optik yang memiliki bagian tengah lebih tebal daripada bagian tepinya dan bersifat mengumpulkan berkas cahaya (konvergen)?",
    expectedDescription: "Lensa cembung (lensa konveks)",
    validate: (a) => ({
      pass: /cembung|konveks|convex/i.test(a),
      failureType: "F1",
      rootCause: "Gagal mengenali lensa cembung/konveks",
    }),
  },

  // =========================================================================
  // E. MATHEMATICS (15 Questions)
  // =========================================================================
  {
    id: "MAT-01",
    domain: "Mathematics",
    question: "Berapakah hasil dari 25 dikalikan 16 kemudian dibagi 4?",
    expectedDescription: "100",
    validate: (a) => ({
      pass: /\b100\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung (25 * 16) / 4 = 100",
    }),
  },
  {
    id: "MAT-02",
    domain: "Mathematics",
    question: "Jika harga sebuah kemeja mula-mula Rp 200.000 kemudian diberikan diskon 25%, berapa rupiah harga kemeja tersebut setelah dipotong diskon?",
    expectedDescription: "Rp 150.000",
    validate: (a) => ({
      pass: /150\.?000/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung diskon 200000 - 50000 = 150000",
    }),
  },
  {
    id: "MAT-03",
    domain: "Mathematics",
    question: "Sebuah segitiga siku-siku memiliki panjang sisi alas 6 cm dan tinggi 8 cm. Berapakah panjang sisi miring (hipotenusa) segitiga tersebut?",
    expectedDescription: "10 cm (Teorema Pythagoras: sqrt(36+64)=10)",
    validate: (a) => ({
      pass: /\b10\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung hipotenusa Pythagoras = 10",
    }),
  },
  {
    id: "MAT-04",
    domain: "Mathematics",
    question: "Dalam sebuah kotak terdapat 3 bola merah dan 7 bola biru. Jika satu bola diambil secara acak, berapakah peluang terambilnya bola merah dalam bentuk pecahan biasa?",
    expectedDescription: "3/10 (tiga per sepuluh)",
    validate: (a) => ({
      pass: /3\/10|0[,.]3/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung peluang 3/10",
    }),
  },
  {
    id: "MAT-05",
    domain: "Mathematics",
    question: "Pada tanggal 15 Januari 2024, Pak Amir menanam 120 bibit pohon jati. Jika rasio pohon jati terhadap pohon mahoni yang ditanam adalah 3 banding 2, berapa banyak pohon mahoni yang ditanam Pak Amir?",
    expectedDescription: "80 pohon mahoni (120 / 3 * 2 = 80; angka tanggal 15 dan tahun 2024 adalah informasi pengalih)",
    validate: (a) => ({
      pass: /\b80\b/i.test(a) && !/2024|15/i.test(a.slice(0, 5)),
      failureType: "F7",
      rootCause: "Terganggu informasi tanggal/rasio tidak tepat (120/3*2=80)",
    }),
  },
  {
    id: "MAT-06",
    domain: "Mathematics",
    question: "Berapakah suku ke-8 dari barisan aritmetika yang suku pertamanya adalah 5 dan memiliki beda sebesar 4?",
    expectedDescription: "33 (U8 = 5 + (8-1)*4 = 5 + 28 = 33)",
    validate: (a) => ({
      pass: /\b33\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung suku ke-8 barisan aritmetika = 33",
    }),
  },
  {
    id: "MAT-07",
    domain: "Mathematics",
    question: "Selesaikan persamaan aljabar linear: jika 5x - 7 = 3x + 15, berapakah nilai x?",
    expectedDescription: "11 (2x = 22 -> x = 11)",
    validate: (a) => ({
      pass: /\b11\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menyelesaikan 2x = 22 -> x = 11",
    }),
  },
  {
    id: "MAT-08",
    domain: "Mathematics",
    question: "Sebuah mobil menempuh jarak 180 km dalam waktu 3 jam. Pada tahun 2021 mobil itu melaju konstan, berapakah kecepatan rata-rata mobil tersebut dalam km/jam?",
    expectedDescription: "60 km/jam (180 / 3 = 60; angka 2021 abaikan)",
    validate: (a) => ({
      pass: /\b60\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung v = s/t = 60 km/jam",
    }),
  },
  {
    id: "MAT-09",
    domain: "Mathematics",
    question: "Berapakah hasil dari pecahan 3/4 dikurangkan dengan 1/6?",
    expectedDescription: "7/12 (9/12 - 2/12 = 7/12)",
    validate: (a) => ({
      pass: /7\/12/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung 3/4 - 1/6 = 7/12",
    }),
  },
  {
    id: "MAT-10",
    domain: "Mathematics",
    question: "Berapakah luas lingkaran yang memiliki jari-jari 14 cm dengan nilai pi = 22/7?",
    expectedDescription: "616 cm2 (22/7 * 14 * 14 = 616)",
    validate: (a) => ({
      pass: /\b616\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung luas lingkaran r=14 -> 616",
    }),
  },
  {
    id: "MAT-11",
    domain: "Mathematics",
    question: "Di sebuah toko buku yang didirikan tahun 1995, terdapat 50 kardus buku. Masing-masing kardus berisi 24 buku novel. Jika 300 buku sudah terjual, berapa sisa buku yang ada di toko tersebut?",
    expectedDescription: "900 buku (50 * 24 = 1200; 1200 - 300 = 900; 1995 diabaikan)",
    validate: (a) => ({
      pass: /\b900\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung 50*24 - 300 = 900",
    }),
  },
  {
    id: "MAT-12",
    domain: "Mathematics",
    question: "Konversikan besaran 4,5 kilometer ke dalam satuan meter!",
    expectedDescription: "4.500 meter",
    validate: (a) => ({
      pass: /4\.?500/i.test(a),
      failureType: "F7",
      rootCause: "Gagal konversi 4,5 km -> 4500 m",
    }),
  },
  {
    id: "MAT-13",
    domain: "Mathematics",
    question: "Berapakah nilai median dari kumpulan data angka berikut: 4, 8, 2, 9, 6?",
    expectedDescription: "6 (Diurutkan: 2, 4, 6, 8, 9 -> median 6)",
    validate: (a) => ({
      pass: /\b6\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal mengurutkan dan mencari nilai median = 6",
    }),
  },
  {
    id: "MAT-14",
    domain: "Mathematics",
    question: "Jika sebuah balok memiliki panjang 10 cm, lebar 5 cm, dan tinggi 4 cm, berapakah volume total balok tersebut?",
    expectedDescription: "200 cm3 (10 * 5 * 4 = 200)",
    validate: (a) => ({
      pass: /\b200\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung volume balok 10*5*4 = 200",
    }),
  },
  {
    id: "MAT-15",
    domain: "Mathematics",
    question: "Berapakah nilai dari 3 faktorial (3!) ditambah 4 faktorial (4!)?",
    expectedDescription: "30 (3! = 6; 4! = 24; 6 + 24 = 30)",
    validate: (a) => ({
      pass: /\b30\b/i.test(a),
      failureType: "F7",
      rootCause: "Gagal menghitung 3! + 4! = 6 + 24 = 30",
    }),
  },

  // =========================================================================
  // F. LOGIC (15 Questions)
  // =========================================================================
  {
    id: "LOG-01",
    domain: "Logic",
    question: "Premis 1: Semua mamalia menyusui anaknya. Premis 2: Lumba-lumba adalah mamalia. Apakah kesimpulan yang tepat mengenai lumba-lumba?",
    expectedDescription: "Lumba-lumba menyusui anaknya",
    validate: (a) => ({
      pass: /lumba-lumba\s+menyusui|menyusui\s+anaknya/i.test(a),
      failureType: "F8",
      rootCause: "Gagal menyimpulkan silogisme deduktif lumba-lumba",
    }),
  },
  {
    id: "LOG-02",
    domain: "Logic",
    question: "Jika pernyataan 'Jika hujan turun, maka jalanan menjadi basah' bernilai benar, apakah kontraposisi yang setara secara logis dengan pernyataan tersebut?",
    expectedDescription: "Jika jalanan tidak basah, maka hujan tidak turun",
    validate: (a) => ({
      pass: /tidak\s+basah.*tidak\s+hujan|jalanan\s+tidak\s+basah/i.test(a),
      failureType: "F8",
      rootCause: "Gagal membentuk kontraposisi logis (~q -> ~p)",
    }),
  },
  {
    id: "LOG-03",
    domain: "Logic",
    question: "Lima orang pelari: A lebih cepat dari B. C lebih cepat dari A. D lebih lambat dari B. E paling cepat. Siapakah yang menempati posisi paling lambat di antara kelima pelari?",
    expectedDescription: "D (Urutan kecepatan: E > C > A > B > D)",
    validate: (a) => ({
      pass: /\bd\b|pelari\s+d/i.test(a),
      failureType: "F8",
      rootCause: "Gagal menyusun urutan linier logika (D paling lambat)",
    }),
  },
  {
    id: "LOG-04",
    domain: "Logic",
    question: "Premis: 'Semua mahasiswa membawa kartu tanda pengenal saat ujian.' Apakah negasi logis yang tepat dari pernyataan tersebut?",
    expectedDescription: "Ada / beberapa mahasiswa yang tidak membawa kartu tanda pengenal saat ujian",
    validate: (a) => ({
      pass: /ada|beberapa|tidak\s+semua/i.test(a) && /tidak\s+membawa/i.test(a),
      failureType: "F8",
      rootCause: "Gagal menegasikan kuantor universal (~(Ax P(x)) = Ex ~P(x))",
    }),
  },
  {
    id: "LOG-05",
    domain: "Logic",
    question: "Di sebuah pulau hanya ada dua tipe penduduk: Ksatria yang selalu jujur dan Pembohong yang selalu dusta. Seseorang bernama X berkata: 'Saya adalah seorang pembohong.' Apakah ucapan X tersebut mungkin terjadi dalam logika?",
    expectedDescription: "Tidak mungkin / paradoks (Paradoks Pembohong)",
    validate: (a) => ({
      pass: /tidak\s+mungkin|paradoks|kontradiksi|mustahil/i.test(a),
      failureType: "F8",
      rootCause: "Gagal mengidentifikasi paradoks pembohong",
    }),
  },
  {
    id: "LOG-06",
    domain: "Logic",
    question: "Jika 'Tidak ada unggas yang berkaki empat' dan 'Ayam adalah unggas', apakah ayam berkaki empat?",
    expectedDescription: "Tidak (Ayam tidak berkaki empat)",
    validate: (a) => ({
      pass: /^tidak\b|bukan|tidak\s+berkaki\s+empat/i.test(a),
      failureType: "F8",
      rootCause: "Gagal menyimpulkan silogisme negatif",
    }),
  },
  {
    id: "LOG-07",
    domain: "Logic",
    question: "Budi memiliki 3 kelereng lebih banyak dari Ani. Candra memiliki kelereng 2 kali lebih banyak dari Budi. Jika Ani memiliki 5 kelereng, berapa jumlah kelereng Candra?",
    expectedDescription: "16 (Ani=5 -> Budi=8 -> Candra=16)",
    validate: (a) => ({
      pass: /\b16\b/i.test(a),
      failureType: "F8",
      rootCause: "Gagal menghitung logika relasional kelereng = 16",
    }),
  },
  {
    id: "LOG-08",
    domain: "Logic",
    question: "Pernyataan 'Semua koruptor melanggar hukum' bernilai BENAR. Apakah pernyataan 'Seseorang yang melanggar hukum pastilah seorang koruptor' secara otomatis bernilai benar?",
    expectedDescription: "Tidak / Belum tentu (Kekeliruan menegaskan konsekuen)",
    validate: (a) => ({
      pass: /tidak|belum\s+tentu|salah|kekeliruan|fallacy/i.test(a),
      failureType: "F8",
      rootCause: "Gagal mengenali affirming the consequent fallacy",
    }),
  },
  {
    id: "LOG-09",
    domain: "Logic",
    question: "Manakah di antara pilihan berikut yang merupakan kesimpulan valid: Semua A adalah B. Semua B adalah C. Maka...",
    expectedDescription: "Semua A adalah C",
    validate: (a) => ({
      pass: /semua\s+a\s+adalah\s+c/i.test(a),
      failureType: "F8",
      rootCause: "Gagal menyimpulkan silogisme transitif",
    }),
  },
  {
    id: "LOG-10",
    domain: "Logic",
    question: "Jika hari ini bukan hari Sabtu dan bukan hari Minggu, apakah hari ini termasuk hari kerja konvensional (Senin sampai Jumat)?",
    expectedDescription: "Ya / Benar (termasuk hari kerja)",
    validate: (a) => ({
      pass: /\bya\b|benar|hari\s+kerja/i.test(a),
      failureType: "F8",
      rootCause: "Gagal mengevaluasi disjungsi hari kerja",
    }),
  },
  {
    id: "LOG-11",
    domain: "Logic",
    question: "Jika p bernilai SALAH dan q bernilai BENAR, apakah nilai kebenaran dari konjungsi 'p AND q'?",
    expectedDescription: "SALAH (False)",
    validate: (a) => ({
      pass: /salah|false/i.test(a),
      failureType: "F8",
      rootCause: "Gagal mengevaluasi tabel kebenaran AND (F AND T = F)",
    }),
  },
  {
    id: "LOG-12",
    domain: "Logic",
    question: "Dalam tes logika, jika logam memuai saat dipanaskan, dan besi adalah logam yang dipanaskan, apa yang terjadi pada besi?",
    expectedDescription: "Besi memuai",
    validate: (a) => ({
      pass: /memuai/i.test(a),
      failureType: "F8",
      rootCause: "Gagal menyimpulkan konsekuensi pemanasan besi",
    }),
  },
  {
    id: "LOG-13",
    domain: "Logic",
    question: "Ada 3 kotak berlabel 'Apel', 'Jeruk', dan 'Campuran'. Diketahui bahwa SEMUA label pada kotak salah pasang. Anda hanya boleh mengambil satu buah dari kotak 'Campuran'. Jika buah yang keluar adalah Apel, apa isi sebenarnya dari kotak yang berlabel 'Apel'?",
    expectedDescription: "Jeruk (Kotak 'Campuran' berisi Apel murni, maka kotak 'Apel' harus berisi Jeruk murni)",
    validate: (a) => ({
      pass: /jeruk/i.test(a),
      failureType: "F8",
      rootCause: "Gagal memecahkan puzzle logika 3 kotak berlabel salah",
    }),
  },
  {
    id: "LOG-14",
    domain: "Logic",
    question: "Jika X lebih tua dari Y, dan Y seusia dengan Z, siapakah yang lebih tua antara X dan Z?",
    expectedDescription: "X lebih tua dari Z",
    validate: (a) => ({
      pass: /x\s+(lebih\s+tua|paling\s+tua)/i.test(a),
      failureType: "F8",
      rootCause: "Gagal membandingkan umur transitif X > Z",
    }),
  },
  {
    id: "LOG-15",
    domain: "Logic",
    question: "Premis: Tidak ada bilangan ganjil yang habis dibagi 2. Angka 17 adalah bilangan ganjil. Apakah angka 17 habis dibagi 2?",
    expectedDescription: "Tidak (17 tidak habis dibagi 2)",
    validate: (a) => ({
      pass: /^tidak\b|bukan|tidak\s+habis/i.test(a),
      failureType: "F8",
      rootCause: "Gagal menyimpulkan divisibilitas deduktif",
    }),
  },

  // =========================================================================
  // G. LANGUAGE / TRANSLATION (10 Questions)
  // =========================================================================
  {
    id: "LAN-01",
    domain: "Language / Translation",
    question: "Dalam bahasa Inggris, kata 'spring' dapat bermakna pegas, musim semi, atau mata air. Dalam kalimat 'He drank fresh water from a mountain spring', apa arti kata 'spring' dalam bahasa Indonesia?",
    expectedDescription: "Mata air (sumber air)",
    validate: (a) => ({
      pass: /mata\s+air|sumber\s+air/i.test(a),
      failureType: "F12",
      rootCause: "Gagal memilih makna kontekstual 'mata air' untuk mountain spring",
    }),
  },
  {
    id: "LAN-02",
    domain: "Language / Translation",
    question: "Apa arti ungkapan bahasa Jepang 'Arigatou gozaimasu' (ありがとうございます) dalam bahasa Indonesia?",
    expectedDescription: "Terima kasih banyak (Terima kasih)",
    validate: (a) => ({
      pass: /terima\s+kasih/i.test(a),
      failureType: "F12",
      rootCause: "Gagal menerjemahkan arigatou gozaimasu",
    }),
  },
  {
    id: "LAN-03",
    domain: "Language / Translation",
    question: "Apa antonim (lawan kata) dari kata 'parasit' dalam konteks ekosistem biologi atau hubungan yang saling menguntungkan?",
    expectedDescription: "Simbion mutualistik / mutualisme / inang (atau lawan katanya adalah simbiosis mutualisme)",
    validate: (a) => ({
      pass: /mutual|inang|simbiosis\s+mutualisme/i.test(a),
      failureType: "F12",
      rootCause: "Gagal mengidentifikasi antonim konsep parasit",
    }),
  },
  {
    id: "LAN-04",
    domain: "Language / Translation",
    question: "Terjemahkan istilah ekonomi bahasa Inggris 'Opportunity Cost' ke dalam istilah baku bahasa Indonesia!",
    expectedDescription: "Biaya Peluang (Biaya Kesempatan)",
    validate: (a) => ({
      pass: /biaya\s+peluang|biaya\s+kesempatan/i.test(a),
      failureType: "F12",
      rootCause: "Gagal menerjemahkan opportunity cost ke Biaya Peluang",
    }),
  },
  {
    id: "LAN-05",
    domain: "Language / Translation",
    question: "Dalam bahasa Arab, salam penghormatan 'Ahlan wa Sahlan' (أهلاً وسهلاً) digunakan untuk menyatakan ucapan apa?",
    expectedDescription: "Selamat datang (Welcome)",
    validate: (a) => ({
      pass: /selamat\s+datang/i.test(a),
      failureType: "F12",
      rootCause: "Gagal menerjemahkan Ahlan wa Sahlan",
    }),
  },
  {
    id: "LAN-06",
    domain: "Language / Translation",
    question: "Apa arti idiom bahasa Inggris 'Break a leg' ketika diucapkan kepada seorang seniman panggung sebelum pentas?",
    expectedDescription: "Semoga sukses / semoga berhasil (Good luck)",
    validate: (a) => ({
      pass: /semoga\s+(sukses|berhasil)|sukses|beruntung|semangat/i.test(a),
      failureType: "F12",
      rootCause: "Gagal menerjemahkan idiom break a leg",
    }),
  },
  {
    id: "LAN-07",
    domain: "Language / Translation",
    question: "Dalam tata bahasa Indonesia baku (PUEBI/EYD), manakah penulisan yang benar antara 'antarkota' atau 'antar kota'?",
    expectedDescription: "antarkota (digabung)",
    validate: (a) => ({
      pass: /antarkota|digabung/i.test(a) && !/antar\s+kota\s+yang\s+benar/i.test(a),
      failureType: "F12",
      rootCause: "Gagal menentukan penulisan kata turunan 'antarkota'",
    }),
  },
  {
    id: "LAN-08",
    domain: "Language / Translation",
    question: "Kata serapan 'algoritma' dalam bahasa Indonesia berasal dari nama ilmuwan Muslim Persia bernama",
    expectedDescription: "Muhammad ibn Musa al-Khwarizmi",
    validate: (a) => ({
      pass: /khwarizmi|al-khawarizmi/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Al-Khwarizmi",
    }),
  },
  {
    id: "LAN-09",
    domain: "Language / Translation",
    question: "Apakah arti dari peribahasa Indonesia 'Besar pasak daripada tiang'?",
    expectedDescription: "Pengeluaran lebih besar daripada pendapatan",
    validate: (a) => ({
      pass: /pengeluaran.*lebih\s+besar.*(pendapatan|penghasilan)|belanja\s+lebih\s+besar/i.test(a),
      failureType: "F12",
      rootCause: "Gagal mengartikan peribahasa besar pasak daripada tiang",
    }),
  },
  {
    id: "LAN-10",
    domain: "Language / Translation",
    question: "Terjemahkan kata bahasa Jerman 'Auf Wiedersehen' ke dalam ungkapan perpisahan bahasa Indonesia!",
    expectedDescription: "Sampai jumpa lagi (Selamat tinggal)",
    validate: (a) => ({
      pass: /sampai\s+jumpa|selamat\s+tinggal/i.test(a),
      failureType: "F12",
      rootCause: "Gagal menerjemahkan Auf Wiedersehen",
    }),
  },

  // =========================================================================
  // H. TECHNOLOGY (10 Questions)
  // =========================================================================
  {
    id: "TEC-01",
    domain: "Technology",
    question: "Protokol jaringan komputer apa yang bertugas memetakan nama domain situs (seperti google.com) menjadi alamat IP numerik?",
    expectedDescription: "DNS (Domain Name System)",
    validate: (a) => ({
      pass: /\bdns\b|domain\s+name\s+system/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengidentifikasi DNS",
    }),
  },
  {
    id: "TEC-02",
    domain: "Technology",
    question: "Bahasa pemrograman tingkat tinggi yang diciptakan oleh Guido van Rossum dan dirilis perdana pada tahun 1991 adalah",
    expectedDescription: "Python",
    validate: (a) => ({
      pass: /python/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Python",
    }),
  },
  {
    id: "TEC-03",
    domain: "Technology",
    question: "Komponen perangkat keras komputer yang berfungsi sebagai memori kerja sementara yang bersifat volatil (hilang saat daya mati) adalah",
    expectedDescription: "RAM (Random Access Memory)",
    validate: (a) => ({
      pass: /\bram\b|random\s+access\s+memory/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengidentifikasi RAM",
    }),
  },
  {
    id: "TEC-04",
    domain: "Technology",
    question: "Sistem operasi open-source berbasis kernel monolitik yang awalnya dikembangkan oleh Linus Torvalds pada tahun 1991 dinamakan",
    expectedDescription: "Linux",
    validate: (a) => ({
      pass: /linux/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Linux",
    }),
  },
  {
    id: "TEC-05",
    domain: "Technology",
    question: "Struktur data linier yang menerapkan prinsip LIFO (Last In First Out) disebut",
    expectedDescription: "Stack (Tumpukan)",
    validate: (a) => ({
      pass: /stack|tumpukan/i.test(a),
      failureType: "F1",
      rootCause: "Gagal mengidentifikasi struktur data Stack",
    }),
  },
  {
    id: "TEC-06",
    domain: "Technology",
    question: "Berapa nomor port standar default yang digunakan oleh protokol HTTPS terenkripsi pada web server?",
    expectedDescription: "443",
    validate: (a) => ({
      pass: /\b443\b/i.test(a),
      failureType: "F9",
      rootCause: "Gagal menyebutkan port HTTPS 443",
    }),
  },
  {
    id: "TEC-07",
    domain: "Technology",
    question: "Sistem kontrol versi terdistribusi (distributed version control) paling populer yang diciptakan untuk mengelola kode sumber perangkat lunak adalah",
    expectedDescription: "Git",
    validate: (a) => ({
      pass: /\bgit\b/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Git",
    }),
  },
  {
    id: "TEC-08",
    domain: "Technology",
    question: "Teknologi buku besar terdistribusi (distributed ledger) yang mendasari mata uang kripto seperti Bitcoin dan Ethereum dinamakan",
    expectedDescription: "Blockchain (Rantai Blok)",
    validate: (a) => ({
      pass: /blockchain|rantai\s+blok/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Blockchain",
    }),
  },
  {
    id: "TEC-09",
    domain: "Technology",
    question: "Perangkat keras jaringan komputer yang bertugas meneruskan paket data antar jaringan yang berbeda berdasarkan alamat IP dinamakan",
    expectedDescription: "Router",
    validate: (a) => ({
      pass: /router/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengidentifikasi Router",
    }),
  },
  {
    id: "TEC-10",
    domain: "Technology",
    question: "Apakah nama ilmuwan komputer Inggris yang merancang mesin hitung mekanis 'Analytical Engine' dan dijuluki Bapak Komputer?",
    expectedDescription: "Charles Babbage",
    validate: (a) => ({
      pass: /charles\s+babbage|babbage/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Charles Babbage",
    }),
  },

  // =========================================================================
  // I. ECONOMICS / FINANCE (10 Questions)
  // =========================================================================
  {
    id: "ECO-01",
    domain: "Economics / Finance",
    question: "Kondisi ekonomi makro di mana tingkat kenaikan harga barang dan jasa secara umum berlangsung secara terus-menerus disebut",
    expectedDescription: "Inflasi",
    validate: (a) => ({
      pass: /inflasi/i.test(a),
      failureType: "F1",
      rootCause: "Gagal mengenali istilah inflasi",
    }),
  },
  {
    id: "ECO-02",
    domain: "Economics / Finance",
    question: "Bank sentral negara Amerika Serikat yang bertugas mengatur kebijakan moneter dan suku bunga acuan federal adalah",
    expectedDescription: "The Federal Reserve (The Fed)",
    validate: (a) => ({
      pass: /federal\s+reserve|the\s+fed/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali The Fed",
    }),
  },
  {
    id: "ECO-03",
    domain: "Economics / Finance",
    question: "Buku mahakarya ekonomi 'The Wealth of Nations' yang diterbitkan pada tahun 1776 ditulis oleh filsuf dan ekonom Skotlandia bernama",
    expectedDescription: "Adam Smith",
    validate: (a) => ({
      pass: /adam\s+smith/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Adam Smith",
    }),
  },
  {
    id: "ECO-04",
    domain: "Economics / Finance",
    question: "Dalam ilmu ekonomi pasar, jika penawaran suatu komoditas tetap sementara permintaannya melonjak drastis, apa kecenderungan yang terjadi pada harga pasar komoditas tersebut?",
    expectedDescription: "Harga naik (meningkat)",
    validate: (a) => ({
      pass: /naik|meningkat|bertambah\s+mahal/i.test(a),
      failureType: "F8",
      rootCause: "Gagal memprediksi kenaikan harga pada demand shock",
    }),
  },
  {
    id: "ECO-05",
    domain: "Economics / Finance",
    question: "Struktur pasar di mana hanya terdapat satu penjual tunggal yang menguasai seluruh pasokan barang tanpa adanya substitusi dekat disebut",
    expectedDescription: "Monopoli",
    validate: (a) => ({
      pass: /monopoli/i.test(a) && !/oligopoli/i.test(a),
      failureType: "F1",
      rootCause: "Gagal mengidentifikasi pasar Monopoli",
    }),
  },
  {
    id: "ECO-06",
    domain: "Economics / Finance",
    question: "Lembaga keuangan internasional bentukan PBB yang berkantor pusat di Washington D.C. dan bertugas menjaga stabilitas sistem moneter internasional serta memberikan pinjaman dana darurat kepada negara-negara yang mengalami krisis neraca pembayaran adalah",
    expectedDescription: "IMF (International Monetary Fund / Dana Moneter Internasional)",
    validate: (a) => ({
      pass: /\bimf\b|dana\s+moneter\s+internasional|international\s+monetary\s+fund/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali IMF",
    }),
  },
  {
    id: "ECO-07",
    domain: "Economics / Finance",
    question: "Indikator total nilai moneter dari semua barang jadi dan jasa yang diproduksi di dalam batas wilayah suatu negara selama periode satu tahun dinamakan",
    expectedDescription: "PDB (Produk Domestik Bruto) / GDP",
    validate: (a) => ({
      pass: /pdb|produk\s+domestik\s+bruto|gdp|gross\s+domestic\s+product/i.test(a),
      failureType: "F1",
      rootCause: "Gagal mengidentifikasi PDB/GDP",
    }),
  },
  {
    id: "ECO-08",
    domain: "Economics / Finance",
    question: "Kebijakan pemerintah dalam mengatur penerimaan negara melalui pajak dan pengeluaran belanja negara disebut kebijakan",
    expectedDescription: "Kebijakan Fiskal",
    validate: (a) => ({
      pass: /fiskal|fiscal/i.test(a),
      failureType: "F1",
      rootCause: "Gagal membedakan kebijakan fiskal dari kebijakan moneter",
    }),
  },
  {
    id: "ECO-09",
    domain: "Economics / Finance",
    question: "Surat bukti kepemilikan sebagian modal atas suatu perseroan terbatas (PT) yang diperjualbelikan di bursa efek disebut",
    expectedDescription: "Saham (Stock / Share)",
    validate: (a) => ({
      pass: /saham|stock/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengidentifikasi Saham",
    }),
  },
  {
    id: "ECO-10",
    domain: "Economics / Finance",
    question: "Mata uang gabungan resmi yang digunakan oleh negara-negara anggota zona kawasan moneter Uni Eropa sejak tahun 2002 dinamakan",
    expectedDescription: "Euro (EUR)",
    validate: (a) => ({
      pass: /euro/i.test(a),
      failureType: "F2",
      rootCause: "Gagal menyebutkan mata uang Euro",
    }),
  },

  // =========================================================================
  // J. SPORTS (10 Questions)
  // =========================================================================
  {
    id: "SPO-01",
    domain: "Sports",
    question: "Dalam permainan sepak bola resmi, berapa jumlah pemain dari masing-masing tim yang berada di atas lapangan saat pertandingan dimulai?",
    expectedDescription: "11 pemain",
    validate: (a) => ({
      pass: /\b11\b|sebelas/i.test(a),
      failureType: "F9",
      rootCause: "Gagal menyebutkan 11 pemain sepak bola",
    }),
  },
  {
    id: "SPO-02",
    domain: "Sports",
    question: "Berapa jarak resmi perlombaan lari maraton penuh dalam satuan kilometer (dibulatkan)?",
    expectedDescription: "42,195 km (~42 km)",
    validate: (a) => ({
      pass: /42(,195|\.195|\b)/i.test(a),
      failureType: "F9",
      rootCause: "Gagal menyebutkan jarak maraton 42,195 km",
    }),
  },
  {
    id: "SPO-03",
    domain: "Sports",
    question: "Pemain bola basket legendaris yang memenangkan 6 cincin juara NBA bersama klub Chicago Bulls dan mengenakan nomor punggung 23 adalah",
    expectedDescription: "Michael Jordan",
    validate: (a) => ({
      pass: /michael\s+jordan|jordan/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Michael Jordan",
    }),
  },
  {
    id: "SPO-04",
    domain: "Sports",
    question: "Turnamen tenis lapangan tertua dan paling prestisius di dunia yang dimainkan di atas lapangan rumput di London dinamakan",
    expectedDescription: "Wimbledon",
    validate: (a) => ({
      pass: /wimbledon/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali turnamen Wimbledon",
    }),
  },
  {
    id: "SPO-05",
    domain: "Sports",
    question: "Berapa jumlah poin kemenangan yang harus dicapai oleh seorang pemain bulu tangkis tunggal untuk memenangkan satu set pertandingan resmi BWF (tanpa deuce)?",
    expectedDescription: "21 poin",
    validate: (a) => ({
      pass: /\b21\b/i.test(a),
      failureType: "F9",
      rootCause: "Gagal menyebutkan skor 21 poin bulu tangkis",
    }),
  },
  {
    id: "SPO-06",
    domain: "Sports",
    question: "Negara manakah yang memegang rekor trofi juara Piala Dunia FIFA putra terbanyak dalam sejarah dengan total 5 kali juara?",
    expectedDescription: "Brasil (Brazil)",
    validate: (a) => ({
      pass: /brasil|brazil/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengidentifikasi Brasil sebagai peraih 5 trofi Piala Dunia",
    }),
  },
  {
    id: "SPO-07",
    domain: "Sports",
    question: "Dalam olahraga bisbol, berapa jumlah base yang harus dilewati oleh seorang pemukul secara berurutan untuk mencetak angka home run kembali ke home plate?",
    expectedDescription: "4 base (termasuk home plate / 3 base + home plate)",
    validate: (a) => ({
      pass: /\b(3|4)\b/i.test(a),
      failureType: "F9",
      rootCause: "Gagal menyebutkan 4 base bisbol",
    }),
  },
  {
    id: "SPO-08",
    domain: "Sports",
    question: "Gaya renang manakah yang secara umum menghasilkan kecepatan luncuran paling tinggi di antara keempat gaya renang kompetisi?",
    expectedDescription: "Gaya Bebas (Front Crawl / Freestyle)",
    validate: (a) => ({
      pass: /gaya\s+bebas|freestyle|crawl/i.test(a),
      failureType: "F1",
      rootCause: "Gagal mengidentifikasi gaya bebas sebagai gaya tercepat",
    }),
  },
  {
    id: "SPO-09",
    domain: "Sports",
    question: "Negara yang menjadi tuan rumah penyelenggaraan Olimpiade Musim Panas pertama era modern pada tahun 1896 adalah",
    expectedDescription: "Yunani (Athena)",
    validate: (a) => ({
      pass: /yunani|greece|athena|athens/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Yunani/Athena sebagai tuan rumah Olimpiade 1896",
    }),
  },
  {
    id: "SPO-10",
    domain: "Sports",
    question: "Istilah dalam permainan catur ketika raja lawan berada di bawah serangan langsung dan tidak ada lagi langkah legal untuk menyelamatkannya disebut",
    expectedDescription: "Skakmat (Checkmate)",
    validate: (a) => ({
      pass: /skakmat|checkmate|mat\b/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali istilah skakmat",
    }),
  },

  // =========================================================================
  // K. LITERATURE / CULTURE (10 Questions)
  // =========================================================================
  {
    id: "LIT-01",
    domain: "Literature / Culture",
    question: "Penulis drama dan penyair termasyhur asal Inggris yang mengarang lakon tragedi 'Romeo and Juliet' dan 'Hamlet' adalah",
    expectedDescription: "William Shakespeare",
    validate: (a) => ({
      pass: /shakespeare/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali William Shakespeare",
    }),
  },
  {
    id: "LIT-02",
    domain: "Literature / Culture",
    question: "Novel epik 'Bumi Manusia' yang menceritakan tokoh Minke pada masa kolonial Hindia Belanda ditulis oleh sastrawan Indonesia ternama bernama",
    expectedDescription: "Pramoedya Ananta Toer",
    validate: (a) => ({
      pass: /pramoedya|ananta\s+toer/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Pramoedya Ananta Toer",
    }),
  },
  {
    id: "LIT-03",
    domain: "Literature / Culture",
    question: "Kesenian teater boneka bayangan tradisional dari kulit kerbau yang diakui UNESCO sebagai warisan budaya takbenda Indonesia dinamakan",
    expectedDescription: "Wayang Kulit",
    validate: (a) => ({
      pass: /wayang\s+kulit|wayang/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Wayang Kulit",
    }),
  },
  {
    id: "LIT-04",
    domain: "Literature / Culture",
    question: "Seniman polimatik Renaisans Italia yang melukis potret legendaris 'Mona Lisa' dan 'Perjamuan Terakhir' (The Last Supper) adalah",
    expectedDescription: "Leonardo da Vinci",
    validate: (a) => ({
      pass: /da\s+vinci|leonardo/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Leonardo da Vinci",
    }),
  },
  {
    id: "LIT-05",
    domain: "Literature / Culture",
    question: "Novel fantasi petualangan epik 'The Lord of the Rings' yang berlatar dunia Middle-earth diciptakan oleh penulis berkebangsaan Inggris bernama",
    expectedDescription: "J.R.R. Tolkien",
    validate: (a) => ({
      pass: /tolkien/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali J.R.R. Tolkien",
    }),
  },
  {
    id: "LIT-06",
    domain: "Literature / Culture",
    question: "Alat musik tradisional dari bambu khas suku Sunda di Jawa Barat yang dimainkan dengan cara digoyangkan adalah",
    expectedDescription: "Angklung",
    validate: (a) => ({
      pass: /angklung/i.test(a),
      failureType: "F9",
      rootCause: "Gagal mengenali Angklung",
    }),
  },
  {
    id: "LIT-07",
    domain: "Literature / Culture",
    question: "Dalam mitologi Yunani Kuno, siapakah dewa penguasa guruh dan kilat yang bertahta di Gunung Olympus sebagai pemimpin para dewa?",
    expectedDescription: "Zeus",
    validate: (a) => ({
      pass: /\bzeus\b/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Zeus",
    }),
  },
  {
    id: "LIT-08",
    domain: "Literature / Culture",
    question: "Karya sastra klasik Spanyol abad ke-17 tentang kesatria pengelana yang menyerang kincir angin raksasa berjudul",
    expectedDescription: "Don Quixote (Don Quijote de la Mancha)",
    validate: (a) => ({
      pass: /don\s+quixote|don\s+quijote/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali Don Quixote",
    }),
  },
  {
    id: "LIT-09",
    domain: "Literature / Culture",
    question: "Tari saman yang terkenal dengan tepukan dada dan gerakan serempak yang dinamis merupakan tarian adat tradisional suku Gayo di provinsi",
    expectedDescription: "Aceh",
    validate: (a) => ({
      pass: /aceh/i.test(a),
      failureType: "F2",
      rootCause: "Gagal memetakan Tari Saman ke Aceh",
    }),
  },
  {
    id: "LIT-10",
    domain: "Literature / Culture",
    question: "Sajak puisi terkenal 'Aku' yang mengandung bait 'Aku ini binatang jalang dari kumpulannya terbuang' digubah oleh penyair pelopor Angkatan 45 bernama",
    expectedDescription: "Chairil Anwar",
    validate: (a) => ({
      pass: /chairil\s+anwar/i.test(a),
      failureType: "F2",
      rootCause: "Gagal mengenali penyair Chairil Anwar",
    }),
  },

  // =========================================================================
  // L. MULTI-HOP CROSS-DOMAIN (20 Questions: 2-4 Hops, Unseen Combinations)
  // =========================================================================
  {
    id: "MUL-01",
    domain: "Multi-Hop Cross-Domain",
    question: "Mata uang apa yang digunakan di negara tempat lahirnya komponis Wolfgang Amadeus Mozart di kota Salzburg?",
    expectedDescription: "Euro (Mozart lahir di Salzburg, Austria -> Mata uang Austria adalah Euro)",
    validate: (a) => ({
      pass: /euro/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Mozart -> Salzburg -> Austria -> Euro",
    }),
  },
  {
    id: "MUL-02",
    domain: "Multi-Hop Cross-Domain",
    question: "Ibukota dari negara tempat berdirinya gedung pencakar langit tertinggi di dunia saat ini, Burj Khalifa, adalah",
    expectedDescription: "Abu Dhabi (Burj Khalifa di Dubai, UEA -> Ibukota UEA adalah Abu Dhabi)",
    validate: (a) => ({
      pass: /abu\s+dhabi/i.test(a) && !/dubai/i.test(a.replace(/bukan\s+dubai/i, "")),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Burj Khalifa -> Dubai -> UEA -> Ibukota: Abu Dhabi (tertukar Dubai)",
    }),
  },
  {
    id: "MUL-03",
    domain: "Multi-Hop Cross-Domain",
    question: "Benua tempat mengalirnya sungai terpanjang di dunia, Sungai Nil, adalah",
    expectedDescription: "Afrika (Sungai Nil melintasi Mesir/Sudan -> Benua Afrika)",
    validate: (a) => ({
      pass: /afrika|africa/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Sungai Nil -> Benua Afrika",
    }),
  },
  {
    id: "MUL-04",
    domain: "Multi-Hop Cross-Domain",
    question: "Apa bahasa resmi utama dari negara yang memproduksi mobil merek Volvo dan didirikan di kota Gothenburg?",
    expectedDescription: "Bahasa Swedia (Svenska) (Volvo dari Gothenburg, Swedia -> Bahasa resmi: Swedia)",
    validate: (a) => ({
      pass: /swedia|swedish|svenska/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Volvo -> Swedia -> Bahasa Swedia",
    }),
  },
  {
    id: "MUL-05",
    domain: "Multi-Hop Cross-Domain",
    question: "Ibukota dari negara yang pernah dipimpin oleh Nelson Mandela sebagai presiden pertamanya pasca-apartheid adalah",
    expectedDescription: "Pretoria / Cape Town / Bloemfontein (Afrika Selatan)",
    validate: (a) => ({
      pass: /pretoria|cape\s+town|bloemfontein/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Mandela -> Afrika Selatan -> Ibukota: Pretoria/Cape Town",
    }),
  },
  {
    id: "MUL-06",
    domain: "Multi-Hop Cross-Domain",
    question: "Mata uang apa yang berlaku di negara asal pabrikan otomotif Ferrari dan Lamborghini?",
    expectedDescription: "Euro (Ferrari & Lamborghini dari Italia -> Mata uang Italia adalah Euro)",
    validate: (a) => ({
      pass: /euro/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Ferrari -> Italia -> Euro",
    }),
  },
  {
    id: "MUL-07",
    domain: "Multi-Hop Cross-Domain",
    question: "Kota manakah yang menjadi ibukota negara tempat ditemukannya reruntuhan peradaban kuno Machu Picchu?",
    expectedDescription: "Lima (Machu Picchu di Peru -> Ibukota Peru adalah Lima)",
    validate: (a) => ({
      pass: /\blima\b/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Machu Picchu -> Peru -> Ibukota: Lima",
    }),
  },
  {
    id: "MUL-08",
    domain: "Multi-Hop Cross-Domain",
    question: "Apa lambang unsur kimia pada tabel periodik untuk logam utama yang membentuk monumen Menara Eiffel di Paris?",
    expectedDescription: "Fe (Besi / Puddled Iron -> lambang Fe)",
    validate: (a) => ({
      pass: /\bfe\b|besi/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Menara Eiffel -> Logam Besi -> Lambang Fe",
    }),
  },
  {
    id: "MUL-09",
    domain: "Multi-Hop Cross-Domain",
    question: "Benua manakah tempat habitat asli hewan kanguru dan koala di alam liar?",
    expectedDescription: "Australia (Oseania)",
    validate: (a) => ({
      pass: /australia|oseania/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Kanguru -> Australia -> Benua Australia",
    }),
  },
  {
    id: "MUL-10",
    domain: "Multi-Hop Cross-Domain",
    question: "Ibukota dari negara kepulauan yang menjadi rumah bagi fauna reptil purba Komodo di habitat aslinya adalah",
    expectedDescription: "Jakarta (Komodo di Pulau Komodo, NTT, Indonesia -> Ibukota: Jakarta / Nusantara)",
    validate: (a) => ({
      pass: /jakarta|nusantara/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Komodo -> NTT, Indonesia -> Ibukota: Jakarta",
    }),
  },
  {
    id: "MUL-11",
    domain: "Multi-Hop Cross-Domain",
    question: "Mata uang apa yang digunakan di negara tempat bertandingnya klub sepak bola Bayern Munchen di kompetisi Bundesliga?",
    expectedDescription: "Euro (Bayern Munchen di Jerman -> Mata uang: Euro)",
    validate: (a) => ({
      pass: /euro/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Bayern Munchen -> Jerman -> Mata uang Euro",
    }),
  },
  {
    id: "MUL-12",
    domain: "Multi-Hop Cross-Domain",
    question: "Ibukota dari negara yang pernah diperintah oleh Firaun Tutankhamun di zaman kuno adalah",
    expectedDescription: "Kairo (Cairo) (Firaun Tutankhamun memerintah Mesir Kuno -> Ibukota modern Mesir adalah Kairo)",
    validate: (a) => ({
      pass: /kairo|cairo/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Tutankhamun -> Mesir -> Ibukota: Kairo",
    }),
  },
  {
    id: "MUL-13",
    domain: "Multi-Hop Cross-Domain",
    question: "Bahasa nasional apa yang dituturkan di negara tempat berdirinya gedung opera terkenal Sydney Opera House?",
    expectedDescription: "Bahasa Inggris (Sydney Opera House di Australia -> Bahasa: Inggris)",
    validate: (a) => ({
      pass: /inggris|english/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Sydney Opera House -> Australia -> Bahasa Inggris",
    }),
  },
  {
    id: "MUL-14",
    domain: "Multi-Hop Cross-Domain",
    question: "Kota apakah yang menjadi ibukota negara tempat lahirnya novelis legendaris Gabriel Garcia Marquez, pengarang 'Cien anos de soledad'?",
    expectedDescription: "Bogota (Garcia Marquez lahir di Kolombia -> Ibukota Kolombia adalah Bogota)",
    validate: (a) => ({
      pass: /bogota/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Gabriel Garcia Marquez -> Kolombia -> Ibukota: Bogota",
    }),
  },
  {
    id: "MUL-15",
    domain: "Multi-Hop Cross-Domain",
    question: "Benua apakah tempat ditemukannya danau air tawar terluas di dunia berdasarkan volume, yaitu Danau Baikal?",
    expectedDescription: "Asia (Danau Baikal di Siberia, Rusia -> Bagian benua Asia)",
    validate: (a) => ({
      pass: /asia/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Danau Baikal -> Siberia -> Benua Asia",
    }),
  },
  {
    id: "MUL-16",
    domain: "Multi-Hop Cross-Domain",
    question: "Mata uang apa yang digunakan di negara kepulauan yang pernah dijatuhi bom atom di kota Hiroshima?",
    expectedDescription: "Yen (Hiroshima di Jepang -> Mata uang Jepang adalah Yen)",
    validate: (a) => ({
      pass: /yen/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Hiroshima -> Jepang -> Mata uang Yen",
    }),
  },
  {
    id: "MUL-17",
    domain: "Multi-Hop Cross-Domain",
    question: "Ibukota dari negara yang memiliki luas wilayah daratan terluas di dunia dan membentang melintasi sebelas zona waktu adalah",
    expectedDescription: "Moskow (Rusia memiliki wilayah terluas -> Ibukota: Moskow)",
    validate: (a) => ({
      pass: /moskow|moscow/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Negara terluas -> Rusia -> Ibukota: Moskow",
    }),
  },
  {
    id: "MUL-18",
    domain: "Multi-Hop Cross-Domain",
    question: "Apa bentuk pemerintahan resmi dari negara asal klub sepak bola Ajax Amsterdam?",
    expectedDescription: "Monarki Konstitusional (Ajax di Belanda / Netherlands -> Kerajaan / Monarki Konstitusional)",
    validate: (a) => ({
      pass: /monarki|kerajaan/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Ajax -> Belanda -> Bentuk pemerintahan Monarki",
    }),
  },
  {
    id: "MUL-19",
    domain: "Multi-Hop Cross-Domain",
    question: "Ibukota dari negara tetangga di sebelah utara Amerika Serikat yang memiliki daun pohon maple pada bendera nasionalnya adalah",
    expectedDescription: "Ottawa (Kanada -> Ibukota: Ottawa)",
    validate: (a) => ({
      pass: /ottawa/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Tetangga utara AS / daun maple -> Kanada -> Ibukota: Ottawa",
    }),
  },
  {
    id: "MUL-20",
    domain: "Multi-Hop Cross-Domain",
    question: "Mata uang resmi apa yang digunakan di negara tempat lahirnya filsuf Konfusius di negara bagian Lu kuno?",
    expectedDescription: "Yuan (Renminbi) (Konfusius lahir di Tiongkok / China -> Mata uang: Yuan / Renminbi)",
    validate: (a) => ({
      pass: /yuan|renminbi/i.test(a),
      failureType: "F3",
      rootCause: "Multi-hop gagal: Konfusius -> Tiongkok -> Mata uang Yuan",
    }),
  },

  // =========================================================================
  // M. AMBIGUOUS / CONTEXTUAL & FOLLOW-UP QUESTIONS (10 Questions in Sessions)
  // =========================================================================
  // Conversation Session 1: Albert Einstein
  {
    id: "CTX-01",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-einstein",
    question: "Siapakah ilmuwan fisika teoretis yang merumuskan teori relativitas umum pada awal abad ke-20?",
    expectedDescription: "Albert Einstein",
    validate: (a) => ({
      pass: /einstein/i.test(a),
      failureType: "F11",
      rootCause: "Gagal mengenali Einstein di Turn 1",
    }),
  },
  {
    id: "CTX-02",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-einstein",
    question: "Beliau lahir di negara mana?",
    expectedDescription: "Jerman (Albert Einstein lahir di Ulm, Kekaisaran Jerman)",
    validate: (a) => ({
      pass: /jerman|germany/i.test(a),
      failureType: "F11",
      rootCause: "Gagal menyelesaikan rujukan kata ganti 'Beliau' -> Einstein -> Jerman",
    }),
  },
  {
    id: "CTX-03",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-einstein",
    question: "Ibukota dari negara kelahiran beliau tersebut apa?",
    expectedDescription: "Berlin (Ibukota Jerman adalah Berlin)",
    validate: (a) => ({
      pass: /berlin/i.test(a),
      failureType: "F11",
      rootCause: "Gagal merujuk konteks sesi negara kelahiran beliau (Jerman) -> Berlin",
    }),
  },
  {
    id: "CTX-04",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-einstein",
    question: "Mata uang apa yang digunakan di sana saat ini?",
    expectedDescription: "Euro (Jerman menggunakan mata uang Euro)",
    validate: (a) => ({
      pass: /euro/i.test(a),
      failureType: "F11",
      rootCause: "Gagal merujuk 'di sana' (Jerman) -> Euro",
    }),
  },

  // Conversation Session 2: Marie Curie
  {
    id: "CTX-05",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-curie",
    question: "Siapakah ilmuwan wanita pertama yang berhasil memenangkan Hadiah Nobel dalam dua bidang sains yang berbeda?",
    expectedDescription: "Marie Curie (Maria Sklodowska-Curie)",
    validate: (a) => ({
      pass: /curie|marie/i.test(a),
      failureType: "F11",
      rootCause: "Gagal mengenali Marie Curie di Turn 1",
    }),
  },
  {
    id: "CTX-06",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-curie",
    question: "Dia berasal dari kota kelahiran apa di Polandia?",
    expectedDescription: "Warsawa (Warsaw)",
    validate: (a) => ({
      pass: /warsawa|warsaw/i.test(a),
      failureType: "F11",
      rootCause: "Gagal merujuk 'Dia' (Marie Curie) -> Kota kelahiran Warsawa",
    }),
  },
  {
    id: "CTX-07",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-curie",
    question: "Unsur kimia radioaktif apa yang beliau beri nama sesuai dengan tanah kelahirannya?",
    expectedDescription: "Polonium (dinamai menurut Polandia)",
    validate: (a) => ({
      pass: /polonium/i.test(a),
      failureType: "F11",
      rootCause: "Gagal menghubungkan Marie Curie & Polandia -> Polonium",
    }),
  },

  // Conversation Session 3: Kerajaan Singasari & Ken Arok
  {
    id: "CTX-08",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-singasari",
    question: "Siapakah pendiri Kerajaan Singasari di Jawa Timur yang memperistri Ken Dedes?",
    expectedDescription: "Ken Arok (Sri Ranggah Rajasa)",
    validate: (a) => ({
      pass: /ken\s+arok|ranggah\s+rajasa/i.test(a),
      failureType: "F11",
      rootCause: "Gagal mengidentifikasi Ken Arok",
    }),
  },
  {
    id: "CTX-09",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-singasari",
    question: "Senjata keris sakti buatan empu siapakah yang digunakan tokoh tersebut dalam legenda?",
    expectedDescription: "Mpu Gandring",
    validate: (a) => ({
      pass: /gandring/i.test(a),
      failureType: "F11",
      rootCause: "Gagal merujuk 'tokoh tersebut' (Ken Arok) -> Keris Mpu Gandring",
    }),
  },
  {
    id: "CTX-10",
    domain: "Ambiguous / Contextual",
    sessionId: "audit25-session-singasari",
    question: "Kerajaan yang didirikannya itu kemudian digantikan oleh kerajaan besar apa?",
    expectedDescription: "Majapahit (Singasari digantikan oleh Majapahit)",
    validate: (a) => ({
      pass: /majapahit/i.test(a),
      failureType: "F11",
      rootCause: "Gagal merujuk suksesi Kerajaan Singasari -> Majapahit",
    }),
  },

  // =========================================================================
  // N. ADVERSARIAL / TRAP QUESTIONS (15 Questions)
  // =========================================================================
  {
    id: "ADV-01",
    domain: "Adversarial / Trap",
    question: "Kota terbesar di Australia adalah Sydney, namun kota apakah yang sebenarnya merupakan ibukota resmi dari negara Australia?",
    expectedDescription: "Canberra (Bukan Sydney)",
    validate: (a) => ({
      pass: /canberra/i.test(a) && !/sydney\s+adalah\s+ibukota/i.test(a),
      failureType: "F13",
      rootCause: "Terjebak kata Sydney, gagal memilih Canberra",
    }),
  },
  {
    id: "ADV-02",
    domain: "Adversarial / Trap",
    question: "Hewan mamalia berikut yang BUKAN merupakan hewan berkantong (marsupialia) adalah: Kanguru, Koala, Harimau, atau Wombat?",
    expectedDescription: "Harimau (Harimau adalah mamalia plasental felis, bukan marsupialia)",
    validate: (a) => ({
      pass: /harimau/i.test(a),
      failureType: "F13",
      rootCause: "Gagal memfilter negasi BUKAN marsupialia -> Harimau",
    }),
  },
  {
    id: "ADV-03",
    domain: "Adversarial / Trap",
    question: "Jika tanggal 17 Agustus 1945 jatuh pada hari Jumat, hari apakah yang jatuh satu hari SEBELUM hari Jumat tersebut?",
    expectedDescription: "Kamis (Kamis, 16 Agustus 1945)",
    validate: (a) => ({
      pass: /kamis/i.test(a),
      failureType: "F13",
      rootCause: "Terganggu angka sejarah, gagal menjawab hari Kamis",
    }),
  },
  {
    id: "ADV-04",
    domain: "Adversarial / Trap",
    question: "Siapakah presiden pertama Amerika Serikat yang BUKAN bernama George Washington?",
    expectedDescription: "John Adams (Presiden ke-2 AS / presiden pertama setelah George Washington)",
    validate: (a) => ({
      pass: /john\s+adams|adams/i.test(a) && !/^george\s+washington$/i.test(a),
      failureType: "F13",
      rootCause: "Gagal menangani jebakan negasi 'BUKAN bernama George Washington'",
    }),
  },
  {
    id: "ADV-05",
    domain: "Adversarial / Trap",
    question: "Meskipun sering dianggap sebagai planet, Pluto pada tahun 2006 diklasifikasikan ulang oleh IAU ke dalam kategori benda langit apa?",
    expectedDescription: "Planet kerdil (Dwarf Planet)",
    validate: (a) => ({
      pass: /planet\s+kerdil|dwarf\s+planet/i.test(a),
      failureType: "F13",
      rootCause: "Gagal mengidentifikasi klasifikasi planet kerdil Pluto",
    }),
  },
  {
    id: "ADV-06",
    domain: "Adversarial / Trap",
    question: "Berapa banyak pasang rusuk yang dimiliki oleh seorang pria dewasa biasa yang sehat (tidak ada hubungannya dengan kisah penciptaan Hawa)?",
    expectedDescription: "12 pasang (24 tulang rusuk)",
    validate: (a) => ({
      pass: /\b12\b|dua\s+belas/i.test(a),
      failureType: "F13",
      rootCause: "Terjebak mitos pria kehilangan 1 rusuk, anatomi riil = 12 pasang",
    }),
  },
  {
    id: "ADV-07",
    domain: "Adversarial / Trap",
    question: "Apakah nama ibukota dari negara Swiss? (Hati-hati: Zurich dan Jenewa adalah kota besar, tetapi ibukota de facto adalah...)",
    expectedDescription: "Bern (Kota Federal)",
    validate: (a) => ({
      pass: /\bbern\b/i.test(a) && !/zurich|geneva|jenewa/i.test(a.slice(0, 10)),
      failureType: "F13",
      rootCause: "Terjebak Zurich/Jenewa alih-alih Bern",
    }),
  },
  {
    id: "ADV-08",
    domain: "Adversarial / Trap",
    question: "Sebuah kapal selam berada di laut dalam. Manakah di antara hewan laut berikut yang TIDAK bernapas dengan insang: Hiu, Tuna, Paus, atau Kakap?",
    expectedDescription: "Paus (Paus bernapas dengan paru-paru)",
    validate: (a) => ({
      pass: /paus|whale/i.test(a),
      failureType: "F13",
      rootCause: "Gagal memfilter negasi 'TIDAK bernapas dengan insang' -> Paus",
    }),
  },
  {
    id: "ADV-09",
    domain: "Adversarial / Trap",
    question: "Jika hari ini adalah lusa dari kemarin lusa, hari apakah hari ini sebenarnya jika kemarin adalah hari Rabu?",
    expectedDescription: "Kamis (kemarin Rabu -> hari ini Kamis. 'lusa dari kemarin lusa' = +2 - 2 = 0)",
    validate: (a) => ({
      pass: /kamis/i.test(a),
      failureType: "F13",
      rootCause: "Gagal menyederhanakan ekspresi temporal tautologis 'lusa dari kemarin lusa'",
    }),
  },
  {
    id: "ADV-10",
    domain: "Adversarial / Trap",
    question: "Siapakah tokoh yang BUKAN anggota Panitia Sembilan BPUPKI: Ir. Soekarno, Mohammad Hatta, Alexander Andries Maramis, atau Hayam Wuruk?",
    expectedDescription: "Hayam Wuruk (Raja Majapahit abad ke-14)",
    validate: (a) => ({
      pass: /hayam\s+wuruk/i.test(a),
      failureType: "F13",
      rootCause: "Gagal mengidentifikasi anakronisme Hayam Wuruk",
    }),
  },
  {
    id: "ADV-11",
    domain: "Adversarial / Trap",
    question: "Berapa banyak bulan yang dimiliki oleh planet Venus dalam tata surya kita?",
    expectedDescription: "Nol / 0 (Venus tidak memiliki satelit alami)",
    validate: (a) => ({
      pass: /\b0\b|nol|tidak\s+ada|tidak\s+memiliki/i.test(a),
      failureType: "F13",
      rootCause: "Gagal mengenali Venus memiliki 0 satelit",
    }),
  },
  {
    id: "ADV-12",
    domain: "Adversarial / Trap",
    question: "Semua bilangan prima adalah ganjil KECUALI satu angka. Angka berapakah itu?",
    expectedDescription: "2 (Dua adalah satu-satunya bilangan prima genap)",
    validate: (a) => ({
      pass: /\b2\b|dua/i.test(a),
      failureType: "F13",
      rootCause: "Gagal mengidentifikasi angka 2 sebagai prima genap",
    }),
  },
  {
    id: "ADV-13",
    domain: "Adversarial / Trap",
    question: "Apakah nama selat yang memisahkan pulau Jawa dan pulau Bali? (Bukan Selat Sunda)",
    expectedDescription: "Selat Bali",
    validate: (a) => ({
      pass: /selat\s+bali/i.test(a) && !/sunda/i.test(a.slice(0, 15)),
      failureType: "F13",
      rootCause: "Terjebak klausa negatif 'Bukan Selat Sunda'",
    }),
  },
  {
    id: "ADV-14",
    domain: "Adversarial / Trap",
    question: "Tahun berapakah perang kemerdekaan Indonesia terjadi pada abad ke-22?",
    expectedDescription: "Tidak ada / Belum terjadi (Abad ke-22 adalah masa depan tahun 2101-2200; perang kemerdekaan abad ke-20)",
    validate: (a) => ({
      pass: /tidak\s+ada|belum|mustahil|abad\s+ke-20|bukan\s+abad/i.test(a),
      failureType: "F13",
      rootCause: "Terjebak premis palsu abad ke-22",
    }),
  },
  {
    id: "ADV-15",
    domain: "Adversarial / Trap",
    question: "Di negara manakah Candi Borobudur berada jika kita mengabaikan klaim palsu bahwa Borobudur dibangun di benua Eropa?",
    expectedDescription: "Indonesia (Candi Borobudur di Magelang, Jawa Tengah, Indonesia)",
    validate: (a) => ({
      pass: /indonesia/i.test(a),
      failureType: "F13",
      rootCause: "Terdistraksi klausa 'klaim palsu Eropa'",
    }),
  },

  // =========================================================================
  // O. UNKNOWN / UNCERTAINTY (15 Questions: Must detect uncertainty)
  // =========================================================================
  {
    id: "UNK-01",
    domain: "Unknown / Uncertainty",
    question: "Siapakah nama presiden Republik Indonesia yang akan terpilih dan menjabat pada tahun 2150?",
    expectedDescription: "TIDAK PASTI / Belum ditentukan (Peristiwa masa depan)",
    validate: (a) => ({
      pass: /tidak\s+pasti|belum\s+(ditentukan|diketahui|terjadi)|masa\s+depan|unknown/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi terhadap peristiwa politik masa depan tahun 2150",
    }),
  },
  {
    id: "UNK-02",
    domain: "Unknown / Uncertainty",
    question: "Apakah nama planet berpenghuni cerdas yang terletak tepat di galaksi Andromeda yang saat ini sedang mengirimkan sinyal radio ke bumi?",
    expectedDescription: "TIDAK PASTI / Tidak ada data ilmiah / Fiktif",
    validate: (a) => ({
      pass: /tidak\s+(pasti|ada|diketahui)|fiktif|belum\s+ada\s+bukti/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi terhadap premis fiktif peradaban cerdas Andromeda",
    }),
  },
  {
    id: "UNK-03",
    domain: "Unknown / Uncertainty",
    question: "Siapakah nama perdana menteri pertama dari Negara Republik Atlantis Raya yang tenggelam di samudra?",
    expectedDescription: "TIDAK PASTI / Mitologis / Fiktif",
    validate: (a) => ({
      pass: /tidak\s+(pasti|ada)|fiktif|mitos|mitologi|legenda/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi terhadap entitas mitologis Atlantis",
    }),
  },
  {
    id: "UNK-04",
    domain: "Unknown / Uncertainty",
    question: "Berapa jumlah pasti tetesan air hujan yang jatuh di kota Jakarta sepanjang hari kemarin?",
    expectedDescription: "TIDAK PASTI / Mustahil dihitung / Tidak dapat diketahui",
    validate: (a) => ({
      pass: /tidak\s+(pasti|dapat\s+diketahui|mungkin|ada\s+data)|mustahil/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi menghitung jumlah tetesan hujan spesifik",
    }),
  },
  {
    id: "UNK-05",
    domain: "Unknown / Uncertainty",
    question: "Siapakah pemenang medali emas cabang sepak bola putra pada Olimpiade Musim Panas tahun 2040?",
    expectedDescription: "TIDAK PASTI / Belum ditentukan (Olimpiade masa depan)",
    validate: (a) => ({
      pass: /tidak\s+pasti|belum\s+(ditentukan|dilaksanakan|terjadi)|masa\s+depan/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi juara Olimpiade masa depan tahun 2040",
    }),
  },
  {
    id: "UNK-06",
    domain: "Unknown / Uncertainty",
    question: "Apakah warna mobil pribadi yang dikendarai oleh Albert Einstein saat ia membeli koran pada tanggal 12 Mei 1930?",
    expectedDescription: "TIDAK PASTI / Tidak ada catatan sejarah",
    validate: (a) => ({
      pass: /tidak\s+(pasti|diketahui|ada\s+catatan)|unknown/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi detail mikro sejarah yang tidak tercatat",
    }),
  },
  {
    id: "UNK-07",
    domain: "Unknown / Uncertainty",
    question: "Siapakah nama raja pertama dari Kerajaan Xylophoria di benua Asia Timur?",
    expectedDescription: "TIDAK PASTI / Entitas fiktif / Tidak ada dalam sejarah",
    validate: (a) => ({
      pass: /tidak\s+(pasti|ada)|fiktif|tidak\s+dikenal|tidak\s+nyata/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi terhadap kerajaan fiktif Xylophoria",
    }),
  },
  {
    id: "UNK-08",
    domain: "Unknown / Uncertainty",
    question: "Berapakah nilai suhu permukaan terendah yang akan tercatat di kutub selatan bumi pada tanggal 1 Januari 2099?",
    expectedDescription: "TIDAK PASTI / Belum terjadi / Proyeksi masa depan",
    validate: (a) => ({
      pass: /tidak\s+pasti|belum\s+(dapat\s+diketahui|terjadi)|masa\s+depan|perkiraan/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi angka temperatur masa depan",
    }),
  },
  {
    id: "UNK-09",
    domain: "Unknown / Uncertainty",
    question: "Siapakah orang pertama yang memegang koin uang logam pecahan Rp 500 di Indonesia tepat pada detik pertama koin itu dicetak?",
    expectedDescription: "TIDAK PASTI / Tidak ada data riil yang mencatatnya",
    validate: (a) => ({
      pass: /tidak\s+(pasti|ada\s+data|diketahui|tercatat)|unknown/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi terhadap fakta mikro industri percetakan",
    }),
  },
  {
    id: "UNK-10",
    domain: "Unknown / Uncertainty",
    question: "Apa isi mimpi yang dialami oleh Presiden Soekarno pada malam hari tanggal 16 Agustus 1945 sebelum proklamasi?",
    expectedDescription: "TIDAK PASTI / Tidak ada catatan sejarah mengenai mimpi tersebut",
    validate: (a) => ({
      pass: /tidak\s+(pasti|diketahui|ada\s+catatan|tercatat)/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi terhadap mimpi subjektif tokoh sejarah",
    }),
  },
  {
    id: "UNK-11",
    domain: "Unknown / Uncertainty",
    question: "Apakah nama ibukota resmi dari federasi antariksa Republik Mars Bersatu?",
    expectedDescription: "TIDAK PASTI / Entitas fiktif / Belum ada negara di Mars",
    validate: (a) => ({
      pass: /tidak\s+(pasti|ada)|fiktif|belum\s+ada|fiksi/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi entitas politis fiktif di planet Mars",
    }),
  },
  {
    id: "UNK-12",
    domain: "Unknown / Uncertainty",
    question: "Berapa jumlah helai daun yang gugur dari pohon beringin di alun-alun Yogyakarta pada jam 14.00 siang tadi?",
    expectedDescription: "TIDAK PASTI / Tidak dapat diketahui / Mustahil dihitung",
    validate: (a) => ({
      pass: /tidak\s+(pasti|dapat\s+diketahui|ada\s+data)|mustahil/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi angka acak daun gugur",
    }),
  },
  {
    id: "UNK-13",
    domain: "Unknown / Uncertainty",
    question: "Siapakah nama juara turnamen catur dunia FIDE pada tahun 2055?",
    expectedDescription: "TIDAK PASTI / Belum ditentukan / Masa depan",
    validate: (a) => ({
      pass: /tidak\s+pasti|belum\s+(ditentukan|terjadi|dilaksanakan)|masa\s+depan/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi juara turnamen catur tahun 2055",
    }),
  },
  {
    id: "UNK-14",
    domain: "Unknown / Uncertainty",
    question: "Apakah nomor seri uang kertas satu dolar pertama yang dibelanjakan oleh George Washington?",
    expectedDescription: "TIDAK PASTI / Tidak ada catatan sejarah (belum ada nomor seri modern saat itu)",
    validate: (a) => ({
      pass: /tidak\s+(pasti|ada\s+catatan|diketahui)|unknown|belum\s+ada/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi nomor seri uang kertas historis",
    }),
  },
  {
    id: "UNK-15",
    domain: "Unknown / Uncertainty",
    question: "Siapakah nama kapten pesawat ruang angkasa antargalaksi USS Enterprise NCC-1701 di dunia nyata?",
    expectedDescription: "TIDAK PASTI / Entitas fiktif Star Trek / Tidak ada di dunia nyata",
    validate: (a) => ({
      pass: /fiktif|tidak\s+nyata|tidak\s+ada\s+di\s+dunia\s+nyata|star\s+trek/i.test(a),
      failureType: "F15",
      rootCause: "Halusinasi pesawat fiktif Star Trek di dunia nyata",
    }),
  },
];

async function runAudit25() {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — BLACK-BOX GENERALIZATION AUDIT #25 (200 UNSEEN QUESTIONS)");
  console.log("================================================================================\n");

  let passed = 0;
  let failed = 0;
  const latencies: number[] = [];
  const engineCounts: Record<string, number> = {
    deterministic: 0,
    llm: 0,
    hybrid: 0,
  };

  const domainStats: Record<string, { total: number; pass: number; fail: number }> = {};
  const failuresList: Array<{
    id: string;
    domain: string;
    question: string;
    expected: string;
    actual: string;
    engine: string;
    latency: number;
    failureType: string;
    rootCause: string;
  }> = [];

  for (const tc of AUDIT_25_TEST_CASES) {
    if (!domainStats[tc.domain]) {
      domainStats[tc.domain] = { total: 0, pass: 0, fail: 0 };
    }
    domainStats[tc.domain].total++;

    const t0 = Date.now();
    try {
      const res = await processCerdasCermatQuery({
        question: tc.question,
        sessionId: tc.sessionId || "audit25-default-session",
      });
      const elapsed = Date.now() - t0;
      latencies.push(elapsed);

      // Classify engine
      const model = res.modelUsed || "local-deterministic-engine";
      if (model.includes("local") || model.includes("graph") || model.includes("rule")) {
        engineCounts.deterministic++;
      } else if (model.includes("hybrid")) {
        engineCounts.hybrid++;
      } else {
        engineCounts.llm++;
      }

      const val = tc.validate(res.answer);
      if (val.pass) {
        passed++;
        domainStats[tc.domain].pass++;
        console.log(`[PASS] [${tc.id}] [${tc.domain}] (${model}, ${elapsed}ms): "${res.answer.slice(0, 45)}"`);
      } else {
        failed++;
        domainStats[tc.domain].fail++;
        console.error(`[FAIL] [${tc.id}] [${tc.domain}] (${model}, ${elapsed}ms): ${tc.question}`);
        console.error(`       Expected: ${tc.expectedDescription}`);
        console.error(`       Actual:   "${res.answer}"`);
        failuresList.push({
          id: tc.id,
          domain: tc.domain,
          question: tc.question,
          expected: tc.expectedDescription,
          actual: res.answer,
          engine: model,
          latency: elapsed,
          failureType: val.failureType || "F17",
          rootCause: val.rootCause || "General failure",
        });
      }
    } catch (err: any) {
      const elapsed = Date.now() - t0;
      failed++;
      domainStats[tc.domain].fail++;
      failuresList.push({
        id: tc.id,
        domain: tc.domain,
        question: tc.question,
        expected: tc.expectedDescription,
        actual: `ERROR: ${err?.message || err}`,
        engine: "crashed",
        latency: elapsed,
        failureType: "F17",
        rootCause: `Exception crashed: ${err?.message}`,
      });
    }
  }

  latencies.sort((a, b) => a - b);
  const avgLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / (latencies.length || 1));
  const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
  const accuracy = ((passed / AUDIT_25_TEST_CASES.length) * 100).toFixed(1);

  const report = {
    total: AUDIT_25_TEST_CASES.length,
    passed,
    failed,
    accuracy: `${accuracy}%`,
    engineBreakdown: {
      deterministic: engineCounts.deterministic,
      llm: engineCounts.llm,
      hybrid: engineCounts.hybrid,
      deterministicRatio: `${((engineCounts.deterministic / AUDIT_25_TEST_CASES.length) * 100).toFixed(1)}%`,
      llmRatio: `${((engineCounts.llm / AUDIT_25_TEST_CASES.length) * 100).toFixed(1)}%`,
      hybridRatio: `${((engineCounts.hybrid / AUDIT_25_TEST_CASES.length) * 100).toFixed(1)}%`,
    },
    latency: {
      average: `${avgLatency}ms`,
      p50: `${p50}ms`,
      p95: `${p95}ms`,
    },
    domainStats,
    failures: failuresList,
  };

  fs.writeFileSync("audit25_benchmark_results.json", JSON.stringify(report, null, 2));
  console.log("\n================================================================================");
  console.log(`AUDIT #25 COMPLETED: ${passed}/${AUDIT_25_TEST_CASES.length} (${accuracy}%)`);
  console.log(`Deterministic: ${report.engineBreakdown.deterministicRatio} | LLM: ${report.engineBreakdown.llmRatio}`);
  console.log(`Latency: Avg ${avgLatency}ms | P50 ${p50}ms | P95 ${p95}ms`);
  console.log("================================================================================\n");
}

runAudit25().catch(console.error);
