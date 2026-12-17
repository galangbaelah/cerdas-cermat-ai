/**
 * Local RAG (Retrieval-Augmented Generation) Engine
 * Extracts 100% verified factual data from local Indonesian databases
 * and injects them as authoritative reference context into Groq/Gemini prompts.
 * 
 * Prevents hallucinations on Indonesian history, UUD 1945, world orgs, science, and TPA.
 */

export interface RetrievedFact {
  topic: string;
  facts: string;
}

export function retrieveLocalContext(question: string): string | null {
  if (!question) return null;
  const q = question.toLowerCase();
  const matchedFacts: string[] = [];

  // 1. UUD 1945 & Konstitusi RI
  if (/\b(?:pasal|uud|konstitusi|berserikat)\b/.test(q) || q.includes("undang-undang dasar") || q.includes("hak asasi")) {
    matchedFacts.push(
      "UUD 1945 (PASAL-PASAL PENTING):\n" +
      "- Pasal 1 ayat (1): Negara Indonesia adalah negara kesatuan berbentuk republik. Ayat (2): Kedaulatan di tangan rakyat. Ayat (3): Negara Indonesia adalah negara hukum.\n" +
      "- Pasal 7: Masa jabatan Presiden & Wapres 5 tahun, dapat dipilih kembali hanya untuk 1 kali masa jabatan.\n" +
      "- Pasal 27 ayat (1): Kesamaan kedudukan di dalam hukum dan pemerintahan. Ayat (2): Hak atas pekerjaan dan penghidupan yang layak. Ayat (3): Hak dan kewajiban membela negara.\n" +
      "- Pasal 28: Kemerdekaan berserikat dan berkumpul, mengeluarkan pikiran dengan lisan dan tulisan.\n" +
      "- Pasal 28A-28J: Hak Asasi Manusia (HAM). Khusus Pasal 28E ayat (3): Kebebasan berserikat, berkumpul, dan mengeluarkan pendapat.\n" +
      "- Pasal 29 ayat (2): Negara menjamin kemerdekaan tiap-tiap penduduk untuk memeluk agamanya masing-masing dan beribadat menurut agamanya.\n" +
      "- Pasal 30 ayat (1): Hak dan kewajiban warga negara dalam usaha pertahanan dan keamanan negara (Sishankamrata).\n" +
      "- Pasal 31 ayat (1): Setiap warga negara berhak mendapat pendidikan. Ayat (2): Wajib mengikuti pendidikan dasar dan pemerintah wajib membiayainya. Anggaran pendidikan minimal 20% dari APBN/APBD.\n" +
      "- Pasal 33 ayat (1): Perekonomian disusun atas asas kekeluargaan. Ayat (2): Cabang produksi penting dikuasai negara. Ayat (3): Bumi, air, dan kekayaan alam dikuasai negara untuk kemakmuran rakyat.\n" +
      "- Pasal 34 ayat (1): Fakir miskin dan anak-anak yang terlantar dipelihara oleh negara."
    );
  }

  // 2. Markas Besar Organisasi Internasional & Diplomasi
  if (
    /\b(?:pbb|unesco|wto|fao|asean|imf|opec|icj)\b/.test(q) ||
    (/\bwho\b/.test(q) && /\b(?:markas|kantor|kesehatan|dunia|jenewa|pbb|organisasi|kepanjangan|singkatan)\b/.test(q)) ||
    q.includes("perserikatan bangsa-bangsa") ||
    q.includes("kantor pusat") ||
    q.includes("markas") ||
    q.includes("world bank") ||
    q.includes("den haag")
  ) {
    matchedFacts.push(
      "MARKAS BESAR ORGANISASI INTERNASIONAL:\n" +
      "- PBB (United Nations / UN): New York City, Amerika Serikat.\n" +
      "- UNESCO (Pendidikan & Budaya): Paris, Prancis.\n" +
      "- WHO (Kesehatan Dunia): Jenewa, Swiss.\n" +
      "- WTO (Perdagangan Dunia): Jenewa, Swiss.\n" +
      "- ILO (Ketenagakerjaan): Jenewa, Swiss.\n" +
      "- FAO (Pangan & Pertanian): Roma, Italia.\n" +
      "- UNICEF (Dana Anak-Anak): New York City, Amerika Serikat.\n" +
      "- ASEAN: Jakarta, Indonesia.\n" +
      "- Mahkamah Internasional (ICJ): Den Haag, Belanda.\n" +
      "- IMF & Bank Dunia (World Bank): Washington D.C., Amerika Serikat.\n" +
      "- OPEC (Minyak Bumi): Wina, Austria.\n" +
      "- INTERPOL: Lyon, Prancis."
    );
  }

  // 3. Perjanjian Diplomasi Sejarah Kemerdekaan Indonesia (unified, no duplicate with section 12)
  const matchedDiplomacy =
    q.includes("linggajati") || q.includes("linggarjati") ||
    q.includes("renville") || /\broem\b/.test(q) ||
    /\bkmb\b/.test(q) || q.includes("meja bundar") ||
    q.includes("agresi militer") || q.includes("den haag") ||
    q.includes("kedaulatan ris") ||
    (q.includes("perjanjian") && q.includes("belanda") && /(?:1946|1947|1948|1949)/.test(q));
  if (matchedDiplomacy) {
    matchedFacts.push(
      "PERJANJIAN DIPLOMASI KEMERDEKAAN RI:\n" +
      "- Perjanjian Linggajati (dirundingkan Nov 1946, disahkan 25 Maret 1947): Belanda mengakui de facto RI (Jawa, Madura, Sumatera). Delegasi RI: Sutan Sjahrir, Belanda: Wim Schermerhorn, penengah Inggris: Lord Killearn.\n" +
      "- Perjanjian Renville (17 Jan 1948, USS Renville): Mengakui Garis Van Mook. Delegasi RI: Amir Sjarifuddin, Belanda: R. Abdulkadir Widjojoatmodjo (KTN).\n" +
      "- Perjanjian Roem-Royen (7 Mei 1949, Jakarta): Mohammad Roem & Herman van Roijen; menghentikan perang gerilya dan mengembalikan pemerintahan RI ke Yogyakarta.\n" +
      "- Konferensi Meja Bundar / KMB (23 Agu–2 Nov 1949, Den Haag): Membentuk RIS (Konstitusi RIS, bukan UUDS 1950); penyerahan kedaulatan tanpa syarat, Irian Barat ditunda 1 tahun. Delegasi RI: Mohammad Hatta."
    );
  }

  // 4. Biologi: Sistem Pencernaan & Anatomi Manusia
  if (
    q.includes("pencernaan") || q.includes("penyerapan") ||
    q.includes("usus") || q.includes("lambung") ||
    q.includes("enzim") || q.includes("pankreas") || q.includes("ginjal") ||
    (/\bhati\b/.test(q) && /\b(?:organ|fungsi|ekskresi|empedu|racun|urea|glikogen|bilirubin|liver|hepat|tubuh|kelenjar|menawarkan|detoks)\b/.test(q))
  ) {
    matchedFacts.push(
      "SISTEM PENCERNAAN & EKSKRESI MANUSIA:\n" +
      "- Mulut: Pencernaan mekanik (gigi) & kimiawi enzim ptialin/amilase (mengubah amilum jadi maltosa).\n" +
      "- Lambung: Enzim Pepsin (protein -> pepton), Renin (mengendapkan kasein susu), Asam Klorida/HCl (membunuh kuman & mengaktifkan pepsinogen).\n" +
      "- Usus Halus (Duodenum, Jejunum, Ileum): Tempat pencernaan kimiawi utama dan penyerapan sari-sari makanan (glukosa, asam amino, asam lemak).\n" +
      "- Usus Besar (Kolon): Tempat penyerapan kembali (reabsorpsi) air dan garam mineral dari sisa makanan serta pembentukan feses dengan bantuan bakteri E. coli.\n" +
      "- Ginjal: Filtrasi di Glomerulus (urine primer), Reabsorpsi di Tubulus Kontortus Proksimal (urine sekunder), Augmentasi di Tubulus Kontortus Distal (urine sesungguhnya)."
    );
  }

  // 5. Tokoh & Detil Proklamasi Kemerdekaan & Peristiwa Sekitarnya
  if (
    q.includes("proklamasi") || q.includes("rengasdengklok") ||
    q.includes("sayuti melik") || q.includes("fatmawati") ||
    q.includes("latief hendraningrat") || q.includes("bengawan solo") ||
    q.includes("arek-arek surabaya") || q.includes("bung tomo")
  ) {
    matchedFacts.push(
      "SEJARAH PROKLAMASI 17 AGUSTUS 1945 & PERISTIWA TERKAIT:\n" +
      "- Peristiwa Rengasdengklok (16 Agustus 1945): Sebelum proklamasi kemerdekaan, Ir. Soekarno dan Drs. Mohammad Hatta dibawa/diamankan oleh para pemuda (Sukarni, Wikana, Chaerul Saleh) ke Rengasdengklok (Karawang, Jawa Barat).\n" +
      "- Naskah Proklamasi: Ditulis tangan oleh Ir. Soekarno, dirumuskan bersama Moh. Hatta dan Achmad Soebardjo di rumah Laksamana Maeda.\n" +
      "- Pengetik Naskah: Sayuti Melik (dengan beberapa perubahan kata seperti 'tempoh' jadi 'tempo').\n" +
      "- Penjahit Bendera Pusaka Merah Putih: Ibu Fatmawati.\n" +
      "- Pengibar Bendera Pertama: Latief Hendraningrat dan Suhud Sastro Kusumo.\n" +
      "- Lokasi Pembacaan Teks Proklamasi: Jalan Pegangsaan Timur No. 56, Jakarta (pukul 10.00 WIB).\n" +
      "- Pertempuran Surabaya (10 November 1945): Bung Tomo (Sutomo) membangkitkan semangat arek-arek Surabaya melalui pidato radio."
    );
  }

  // 6. Astronomi & Tata Surya
  if (
    q.includes("planet") || q.includes("tata surya") ||
    q.includes("merkurius") || q.includes("venus") ||
    q.includes("jupiter") || q.includes("saturnus") ||
    q.includes("satelit") || q.includes("revolusi bumi")
  ) {
    matchedFacts.push(
      "ASTRONOMI TATA SURYA:\n" +
      "- Urutan Planet dari Matahari: Merkurius, Venus, Bumi, Mars, Jupiter, Saturnus, Uranus, Neptunus.\n" +
      "- Planet Terbesar: Jupiter. Planet Terkecil: Merkurius.\n" +
      "- Planet Terpanas: Venus (karena efek rumah kaca tebal karbon dioksida).\n" +
      "- Bintang Kejora / Bintang Fajar: Venus.\n" +
      "- Planet Merah: Mars (karena kandungan oksida besi).\n" +
      "- Planet dengan Cincin Paling Indah: Saturnus.\n" +
      "- Satelit Terbesar di Tata Surya: Ganymede (satelit Jupiter)."
    );
  }

  // 7. Bahasa Indonesia / Majas / Peribahasa Populer
  if (
    q.includes("majas") || q.includes("peribahasa") ||
    q.includes("makna dari peribahasa") || q.includes("tong kosong") ||
    q.includes("air tenang") || q.includes("besar pasak")
  ) {
    matchedFacts.push(
      "BAHASA INDONESIA & PERIBAHASA:\n" +
      "- 'Tong kosong nyaring bunyinya': Orang yang banyak bicara/sombong biasanya tidak berilmu.\n" +
      "- 'Air beriak tanda tak dalam': Orang yang banyak membual ilmunya dangkal.\n" +
      "- 'Air tenang menghanyutkan': Orang pendiam tetapi memiliki ilmu/keahlian dalam atau berbahaya.\n" +
      "- 'Besar pasak daripada tiang': Pengeluaran lebih besar daripada pemasukan.\n" +
      "- 'Ada udang di balik batu': Ada maksud tersembunyi.\n" +
      "- Majas Personifikasi: Mengibaratkan benda mati berprilaku seperti manusia (contoh: 'angin berbisik').\n" +
      "- Majas Metafora: Perbandingan langsung tanpa kata pembanding (contoh: 'dia anak emas').\n" +
      "- Majas Hiperbola: Ungkapan melebih-lebihkan secara ekstrem (contoh: 'suaranya membelah angkasa')."
    );
  }

  // 8. Sidang-Sidang PPKI (18, 19, 22 Agustus 1945)
  if (q.includes("ppki") || q.includes("sidang ppki") || q.includes("18 agustus") || q.includes("19 agustus") || q.includes("22 agustus")) {
    matchedFacts.push(
      "HASIL SIDANG PPKI (PANITIA PERSIAPAN KEMERDEKAAN INDONESIA):\n" +
      "1. Sidang I PPKI (18 Agustus 1945):\n" +
      "   - Mengesahkan dan menetapkan Undang-Undang Dasar 1945 (UUD 1945).\n" +
      "   - Memilih dan mengangkat Ir. Soekarno sebagai Presiden dan Drs. Mohammad Hatta sebagai Wakil Presiden RI.\n" +
      "   - Membentuk Komite Nasional Indonesia Pusat (KNIP) untuk membantu tugas Presiden sebelum terbentuknya MPR dan DPR.\n" +
      "2. Sidang II PPKI (19 Agustus 1945):\n" +
      "   - Membagi wilayah Republik Indonesia menjadi 8 Provinsi (Sumatera, Jawa Barat, Jawa Tengah, Jawa Timur, Sunda Kecil, Maluku, Sulawesi, Kalimantan) yang dipimpin oleh Gubernur.\n" +
      "   - Membentuk 12 Departemen (Kementerian) beserta menterinya dan 4 pejabat tinggi negara (Menteri Negara).\n" +
      "3. Sidang III PPKI (22 Agustus 1945):\n" +
      "   - Membentuk Komite Nasional Indonesia (KNI) di seluruh daerah.\n" +
      "   - Membentuk Partai Nasional Indonesia (PNI) sebagai partai tunggal pelopor (kemudian ditangguhkan).\n" +
      "   - Membentuk Badan Keamanan Rakyat (BKR) sebagai badan keamanan sebelum dibentuknya TKR/TNI."
    );
  }

  // 9. Kosakata Leksikal KBBI & Sinonim/Antonim TPA Populer
  if (
    q.includes("kbbi") || q.includes("arti leksikal") || q.includes("makna leksikal") ||
    q.includes("mangkus") || q.includes("sangkil") || q.includes("insinuasi") ||
    q.includes("nadir") || q.includes("zenit") || q.includes("galat") ||
    q.includes("eviksi") || q.includes("anulir") || q.includes("residivis")
  ) {
    matchedFacts.push(
      "ARTI KATA LEKSIKAL KBBI / TPA:\n" +
      "- 'Mangkus': Mujarab, ampuh, efektif, berhasil guna (mendatangkan hasil).\n" +
      "- 'Sangkil': Berdaya guna, tepat guna, efisien (mangkus dan sangkil = efektif dan efisien).\n" +
      "- 'Insinuasi': Sindiran atau tuduhan tersembunyi/tidak langsung.\n" +
      "- 'Nadir': Titik paling rendah, dasar (lawan kata dari Zenit).\n" +
      "- 'Zenit': Titik puncak tertinggi di langit tegak lurus di atas pengamat.\n" +
      "- 'Galat': Kekeliruan, kesalahan, cacat, atau eror (error).\n" +
      "- 'Anulir': Membatalkan atau menganggap tidak sah.\n" +
      "- 'Eviksi': Pengusiran atau perampasan hak milik secara hukum.\n" +
      "- 'Residivis': Orang yang mengulangi perbuatan pidana (penjahat kambuhan)."
    );
  }

  // 10. Kaidah EYD V (Ejaan Bahasa Indonesia): Bentuk Terikat (word-boundary / context gated so Nusantara/sinonim/Antartika/subtropis never match)
  if (
    /\b(?:eyd|ejaan|bentuk\s+terikat|penulisan\s+gabungan\s+kata|serangkai|kata\s+baku|penulisan\s+yang\s+benar)\b/.test(q) ||
    /\b(?:pasca|antar|sub|non|pra|tuna|multi|swa|trans)(?:-|\s+(?:kota|provinsi|negara|daerah|bangsa|panen|sarjana|bab|bagian|bidang|formal|aktif|muslim|pemerintah|pns|sejarah|sekolah|wisma|karya|nasional|media|sembada|migrasi))\b/.test(q)
  ) {
    matchedFacts.push(
      "KAIDAH EYD V (BENTUK TERIKAT DITULIS SERANGKAI):\n" +
      "- Bentuk terikat (seperti: antar-, pasca-, sub-, non-, pra-, tuna-, multi-, swa-, trans-) WAJIB ditulis SERANGKAI (menyatu tanpa spasi) dengan kata dasar yang mengikutinya.\n" +
      "- Contoh Benar: 'antarkota' (bukan 'antar kota'), 'pascapanen' (bukan 'pasca panen'), 'subbab' (bukan 'sub bab'), 'nonformal' (bukan 'non formal'), 'prasejarah' (bukan 'pra sejarah'), 'tunawisma', 'multinasional', 'swasembada'.\n" +
      "- Catatan khusus tanda hubung (-): Hanya digunakan jika diikuti kata yang diawali huruf kapital (misal: 'non-Indonesia', 'anti-PKI')."
    );
  }

  // 11. Perjanjian Sejarah Nusantara & Kolonial VOC
  if (
    q.includes("bongaya") || q.includes("giyanti") ||
    q.includes("salatiga") || q.includes("hasanuddin") ||
    q.includes("mangkubumi") || q.includes("speelman")
  ) {
    matchedFacts.push(
      "PERJANJIAN SEJARAH KERAJAAN NUSANTARA & VOC:\n" +
      "- Perjanjian Bongaya (1667): Antara Sultan Hasanuddin (Kesultanan Gowa-Tallo, Makassar) dengan VOC yang diwakili oleh Laksamana Cornelis Speelman (didukung Aru Palaka dari Bone).\n" +
      "- Perjanjian Giyanti (1755): Membagi Kerajaan Mataram Islam menjadi Kasunanan Surakarta (Pakubuwono III) dan Kasultanan Yogyakarta (Pangeran Mangkubumi / Hamengkubuwono I).\n" +
      "- Perjanjian Salatiga (1757): Membagi wilayah Surakarta untuk Raden Mas Said (Pangeran Sambernyawa) menjadi Kadipaten Mangkunegaran (Mangkunegara I)."
    );
  }

  // 12. Pasal 18 UUD 1945 (diplomasi sudah disatukan di bagian 3 agar tidak duplikat)
  if (q.includes("pasal 18")) {
    matchedFacts.push(
      "PASAL 18 AYAT (1) UUD 1945 (Amandemen Kedua): 'Negara Kesatuan Republik Indonesia dibagi atas daerah-daerah provinsi dan daerah provinsi itu dibagi atas kabupaten dan kota, yang tiap-tiap provinsi, kabupaten, dan kota itu mempunyai pemerintahan daerah, yang diatur dengan undang-undang.'"
    );
  }

  if (matchedFacts.length === 0) {
    return null;
  }

  return matchedFacts.join("\n\n");
}
