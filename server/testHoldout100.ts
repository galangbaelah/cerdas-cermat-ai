/**
 * UNSEEN HOLDOUT EVALUATION SET (100 Questions)
 * File: server/testHoldout100.ts
 *
 * 10 Diverse Domains x 10 Questions = 100 Fresh Test Cases
 * Designed to test generalization of the CERDAS CERMAT AI engine
 * without overfitting or hardcoding.
 */

export interface HoldoutTestCase {
  id: string;
  domain: string;
  question: string;
  expected: RegExp;
}

export const HOLDOUT_100_CASES: HoldoutTestCase[] = [
  // --- DOMAIN 1: GEOGRAPHY (10) ---
  { id: "HD-GEO-01", domain: "Geography", question: "Apakah nama ibu kota dari negara Australia?", expected: /canberra/i },
  { id: "HD-GEO-02", domain: "Geography", question: "Gunung tertinggi di pulau Jawa adalah gunung apa?", expected: /semeru/i },
  { id: "HD-GEO-03", domain: "Geography", question: "Samudra terbesar dan terdalam di dunia adalah samudra apa?", expected: /pasifik/i },
  { id: "HD-GEO-04", domain: "Geography", question: "Sungai terpanjang di Indonesia yang berada di Kalimantan Barat adalah sungai apa?", expected: /kapuas/i },
  { id: "HD-GEO-05", domain: "Geography", question: "Ibu kota negara Thailand adalah apa?", expected: /bangkok|krung\s+thep/i },
  { id: "HD-GEO-06", domain: "Geography", question: "Danau vulkanik terbesar di Asia Tenggara yang terletak di Sumatera Utara adalah danau apa?", expected: /toba/i },
  { id: "HD-GEO-07", domain: "Geography", question: "Gurun pasir panas terluas di dunia adalah gurun apa?", expected: /sahara/i },
  { id: "HD-GEO-08", domain: "Geography", question: "Selat yang memisahkan pulau Jawa dan pulau Sumatera adalah selat apa?", expected: /sunda/i },
  { id: "HD-GEO-09", domain: "Geography", question: "Ibu kota dari negara Jerman adalah kota apa?", expected: /berlin/i },
  { id: "HD-GEO-10", domain: "Geography", question: "Benua terkecil di dunia berdasarkan luas daratannya adalah benua apa?", expected: /australia/i },

  // --- DOMAIN 2: HISTORY (10) ---
  { id: "HD-HIS-01", domain: "History", question: "Teks proklamasi kemerdekaan Republik Indonesia diketik oleh siapa?", expected: /sayuti\s+melik/i },
  { id: "HD-HIS-02", domain: "History", question: "Organisasi pergerakan nasional Boedi Oetomo didirikan pada tahun berapa?", expected: /1908/i },
  { id: "HD-HIS-03", domain: "History", question: "Pahlawan nasional yang memimpin perang Maluku melawan Belanda pada tahun 1817 adalah?", expected: /pattimura|thomas\s+matulessy/i },
  { id: "HD-HIS-04", domain: "History", question: "Perjanjian Linggarjati antara Indonesia dan Belanda ditandatangani pada tahun berapa?", expected: /1946|1947/i },
  { id: "HD-HIS-05", domain: "History", question: "Presiden pertama yang menjabat di Amerika Serikat adalah siapa?", expected: /george\s+washington|washington/i },
  { id: "HD-HIS-06", domain: "History", question: "Pahlawan wanita dari Aceh yang memimpin perlawanan gerilya setelah suaminya Teuku Umar gugur adalah?", expected: /cut\s+nyak\s+dhien/i },
  { id: "HD-HIS-07", domain: "History", question: "Peristiwa Rengasdengklok terjadi sebelum proklamasi kemerdekaan pada tanggal dan bulan apa?", expected: /16\s*agustus/i },
  { id: "HD-HIS-08", domain: "History", question: "Pemberontakan G30S di Indonesia terjadi pada tahun berapa?", expected: /1965/i },
  { id: "HD-HIS-09", domain: "History", question: "Tokoh proklamator kemerdekaan Indonesia selain Ir. Soekarno adalah siapa?", expected: /mohammad\s+hatta|bung\s+hatta/i },
  { id: "HD-HIS-10", domain: "History", question: "Kota di Jepang yang pertama kali dijatuhi bom atom pada 6 Agustus 1945 adalah kota apa?", expected: /hiroshima/i },

  // --- DOMAIN 3: BIOLOGY & MEDICINE (10) ---
  { id: "HD-BIO-01", domain: "Biology", question: "Bagian sel yang sering dijuluki sebagai 'the powerhouse of the cell' adalah?", expected: /mitokondria/i },
  { id: "HD-BIO-02", domain: "Biology", question: "Zat hijau daun yang berperan vital dalam fotosintesis tumbuhan adalah apa?", expected: /klorofil/i },
  { id: "HD-BIO-03", domain: "Biology", question: "Sel darah yang berfungsi utama mengangkut oksigen ke seluruh tubuh adalah sel darah apa?", expected: /merah|eritrosit/i },
  { id: "HD-BIO-04", domain: "Biology", question: "Hewan yang dapat hidup di dua alam yaitu darat dan air disebut golongan hewan apa?", expected: /amfibi|amphibia/i },
  { id: "HD-BIO-05", domain: "Biology", question: "Organ ekskresi utama manusia yang berfungsi menyaring darah dan menghasilkan urine adalah?", expected: /ginjal/i },
  { id: "HD-BIO-06", domain: "Biology", question: "Gas yang diserap oleh tumbuhan hijau pada proses fotosintesis adalah gas apa?", expected: /karbon\s+dioksida|co2/i },
  { id: "HD-BIO-07", domain: "Biology", question: "Berapa jumlah ruang pada jantung mamalia dan manusia?", expected: /4|empat/i },
  { id: "HD-BIO-08", domain: "Biology", question: "Pembuluh darah yang membawa darah kaya oksigen keluar dari jantung ke seluruh tubuh disebut?", expected: /arteri|aorta/i },
  { id: "HD-BIO-09", domain: "Biology", question: "Enzim yang terdapat di dalam air liur manusia untuk mencerna karbohidrat/amilum adalah enzim apa?", expected: /ptialin|amilase/i },
  { id: "HD-BIO-10", domain: "Biology", question: "Hewan mamalia terbesar yang hidup di laut adalah hewan apa?", expected: /paus\s+biru|paus/i },

  // --- DOMAIN 4: PHYSICS & ASTRONOMY (10) ---
  { id: "HD-PHY-01", domain: "Physics", question: "Planet terdekat dari Matahari dalam sistem Tata Surya adalah planet apa?", expected: /merkurius/i },
  { id: "HD-PHY-02", domain: "Physics", question: "Satuan internasional (SI) untuk mengukur gaya adalah apa?", expected: /newton/i },
  { id: "HD-PHY-03", domain: "Physics", question: "Peristiwa perpindahan kalor melalui zat perantara tanpa disertai perpindahan partikel zatnya disebut apa?", expected: /konduksi/i },
  { id: "HD-PHY-04", domain: "Physics", question: "Satuan internasional (SI) untuk mengukur daya listrik adalah apa?", expected: /watt/i },
  { id: "HD-PHY-05", domain: "Physics", question: "Planet yang dijuluki sebagai 'Planet Merah' adalah planet apa?", expected: /mars/i },
  { id: "HD-PHY-06", domain: "Physics", question: "Energi yang dimiliki oleh suatu benda karena kedudukan atau ketinggiannya disebut energi apa?", expected: /potensial/i },
  { id: "HD-PHY-07", domain: "Physics", question: "Galaksi tempat beradanya sistem Tata Surya kita dinamakan galaksi apa?", expected: /bima\s+sakti|milky\s+way/i },
  { id: "HD-PHY-08", domain: "Physics", question: "Bunyi yang frekuensinya di atas 20.000 Hz dan tidak terdengar telinga manusia normal disebut bunyi apa?", expected: /ultrasonik/i },
  { id: "HD-PHY-09", domain: "Physics", question: "Satuan standar internasional untuk mengukur hambatan listrik adalah apa?", expected: /ohm/i },
  { id: "HD-PHY-10", domain: "Physics", question: "Satelit alami terbesar dari planet Saturnus adalah satelit apa?", expected: /titan/i },

  // --- DOMAIN 5: CHEMISTRY (10) ---
  { id: "HD-CHM-01", domain: "Chemistry", question: "Lambang unsur kimia untuk emas dalam tabel periodik adalah apa?", expected: /au/i },
  { id: "HD-CHM-02", domain: "Chemistry", question: "Rumus kimia dari garam dapur adalah apa?", expected: /nacl/i },
  { id: "HD-CHM-03", domain: "Chemistry", question: "Zat yang memiliki nilai pH kurang dari 7 memiliki sifat apa?", expected: /asam/i },
  { id: "HD-CHM-04", domain: "Chemistry", question: "Partikel penyusun inti atom yang bermuatan positif adalah?", expected: /proton/i },
  { id: "HD-CHM-05", domain: "Chemistry", question: "Gas yang paling melimpah persentasenya di atmosfer bumi adalah gas apa?", expected: /nitrogen/i },
  { id: "HD-CHM-06", domain: "Chemistry", question: "Lambang kimia untuk unsur perak adalah apa?", expected: /ag/i },
  { id: "HD-CHM-07", domain: "Chemistry", question: "Unsur kimia dengan nomor atom 1 dalam tabel periodik adalah?", expected: /hidrogen/i },
  { id: "HD-CHM-08", domain: "Chemistry", question: "Rumus kimia sederhana dari gas ozon adalah apa?", expected: /o3/i },
  { id: "HD-CHM-09", domain: "Chemistry", question: "Titik didih normal air murni pada tekanan 1 atmosfer adalah berapa derajat Celsius?", expected: /100/i },
  { id: "HD-CHM-10", domain: "Chemistry", question: "Peristiwa perubahan wujud benda padat langsung menjadi gas tanpa mencair terlebih dahulu disebut?", expected: /menyublim|sublimasi/i },

  // --- DOMAIN 6: MATHEMATICS & ARITHMETIC (10) ---
  { id: "HD-MTH-01", domain: "Math", question: "Berapa hasil dari 25 dikalikan 16?", expected: /400/i },
  { id: "HD-MTH-02", domain: "Math", question: "Berapa nilai dari 2 pangkat 8?", expected: /256/i },
  { id: "HD-MTH-03", domain: "Math", question: "Berapa akar kuadrat dari 144?", expected: /12/i },
  { id: "HD-MTH-04", domain: "Math", question: "Jika sebuah segitiga memiliki alas 10 cm dan tinggi 8 cm, berapa luas segitiga tersebut dalam cm persegi?", expected: /40/i },
  { id: "HD-MTH-05", domain: "Math", question: "Berapa keliling lingkaran yang memiliki diameter 14 cm dengan pi = 22/7?", expected: /44/i },
  { id: "HD-MTH-06", domain: "Math", question: "Berapa hasil dari 30% dari 500?", expected: /150/i },
  { id: "HD-MTH-07", domain: "Math", question: "Berapa nilai faktorial dari 5 (5!)?", expected: /120/i },
  { id: "HD-MTH-08", domain: "Math", question: "Kelipatan persekutuan terkecil (KPK) dari 4 dan 6 adalah berapa?", expected: /12/i },
  { id: "HD-MTH-09", domain: "Math", question: "Faktor persekutuan terbesar (FPB) dari 24 dan 36 adalah berapa?", expected: /12/i },
  { id: "HD-MTH-10", domain: "Math", question: "Jumlah besar sudut dalam pada sebuah bidang datar segitiga adalah berapa derajat?", expected: /180/i },

  // --- DOMAIN 7: TECHNOLOGY & COMPUTING (10) ---
  { id: "HD-TEC-01", domain: "Tech", question: "Sistem operasi komputer open source yang kernelnya diciptakan oleh Linus Torvalds adalah?", expected: /linux/i },
  { id: "HD-TEC-02", domain: "Tech", question: "Protokol standar untuk mentransfer halaman web secara aman terenkripsi disingkat sebagai?", expected: /https/i },
  { id: "HD-TEC-03", domain: "Tech", question: "Memori komputer yang bersifat volatile dan kehilangan datanya saat listrik mati adalah?", expected: /ram/i },
  { id: "HD-TEC-04", domain: "Tech", question: "Satu byte dalam komputer setara dengan berapa bit?", expected: /8|delapan/i },
  { id: "HD-TEC-05", domain: "Tech", question: "Perusahaan teknologi raksasa pembuat sistem operasi Windows adalah?", expected: /microsoft/i },
  { id: "HD-TEC-06", domain: "Tech", question: "Bahasa pemrograman yang diciptakan oleh Guido van Rossum dan populer untuk kecerdasan buatan adalah?", expected: /python/i },
  { id: "HD-TEC-07", domain: "Tech", question: "Sistem bilangan yang hanya menggunakan dua digit angka 0 dan 1 disebut sistem bilangan apa?", expected: /biner|binary/i },
  { id: "HD-TEC-08", domain: "Tech", question: "Perangkat keras yang bertindak sebagai otak utama pemrosesan instruksi pada komputer adalah?", expected: /cpu|prosesor|processor/i },
  { id: "HD-TEC-09", domain: "Tech", question: "Format file gambar bergerak singkat yang banyak digunakan di internet berformat apa?", expected: /gif/i },
  { id: "HD-TEC-10", domain: "Tech", question: "Alamat unik berupa kombinasi angka yang mengidentifikasi setiap perangkat pada jaringan internet disingkat sebagai?", expected: /ip\s*(?:address)?/i },

  // --- DOMAIN 8: LANGUAGE & LITERATURE (10) ---
  { id: "HD-LNG-01", domain: "Language", question: "Sinonim atau persamaan kata dari kata 'akurat' adalah?", expected: /tepat|benar|presisi|seksama/i },
  { id: "HD-LNG-02", domain: "Language", question: "Lawan kata atau antonim dari kata 'prolog' adalah?", expected: /epilog/i },
  { id: "HD-LNG-03", domain: "Language", question: "Kamus resmi bahasa Indonesia yang diterbitkan oleh Badan Pengembangan Bahasa disingkat sebagai apa?", expected: /kbbi/i },
  { id: "HD-LNG-04", domain: "Language", question: "Karya puisi lama melayu yang bersajak a-b-a-b dan terdiri atas sampiran serta isi disebut?", expected: /pantun/i },
  { id: "HD-LNG-05", domain: "Language", question: "Penulis novel terkenal Tetralogi Buru yang diawali dengan buku 'Bumi Manusia' adalah?", expected: /pramoedya\s+ananta\s+toer/i },
  { id: "HD-LNG-06", domain: "Language", question: "Gaya bahasa perbandingan yang membandingkan benda mati seolah-olah bernyawa dan berperilaku seperti manusia disebut majas apa?", expected: /personifikasi/i },
  { id: "HD-LNG-07", domain: "Language", question: "Antonim atau lawan kata dari kata 'kolektif' adalah?", expected: /individu|pribadi|individual/i },
  { id: "HD-LNG-08", domain: "Language", question: "Bentuk kata ulang dari kata dasar 'kuda' yang bermakna banyak kuda adalah?", expected: /kuda-kudaan|kuda-kuda/i },
  { id: "HD-LNG-09", domain: "Language", question: "Tanda baca yang digunakan untuk memisahkan bagian kalimat setara dan perincian bertingkat adalah titik apa?", expected: /koma|titik\s+koma/i },
  { id: "HD-LNG-10", domain: "Language", question: "Peribahasa melayu yang berarti seseorang yang tidak tahu membalas budi baik diibaratkan seperti kacang lupa akan apa?", expected: /kulit/i },

  // --- DOMAIN 9: CIVICS & PPKN (10) ---
  { id: "HD-CIV-01", domain: "Civics", question: "Sila ketiga dari Pancasila berbunyi apa?", expected: /persatuan\s+indonesia/i },
  { id: "HD-CIV-02", domain: "Civics", question: "Berapa jumlah butir sila dalam dasar negara Pancasila?", expected: /5|lima/i },
  { id: "HD-CIV-03", domain: "Civics", question: "Burung mitologi yang menjadi lambang negara Republik Indonesia adalah burung apa?", expected: /garuda/i },
  { id: "HD-CIV-04", domain: "Civics", question: "Lagu kebangsaan Republik Indonesia yang diciptakan oleh W.R. Soepratman berjudul apa?", expected: /indonesia\s+raya/i },
  { id: "HD-CIV-05", domain: "Civics", question: "Lembaga negara Indonesia yang berwenang mengubah dan menetapkan Undang-Undang Dasar adalah?", expected: /mpr|majelis\s+permusyawaratan\s+rakyat/i },
  { id: "HD-CIV-06", domain: "Civics", question: "Warna bagian atas dari bendera pusaka sang Merah Putih Indonesia adalah warna apa?", expected: /merah/i },
  { id: "HD-CIV-07", domain: "Civics", question: "Semboyan persatuan bangsa Indonesia 'Bhinneka Tunggal Ika' diambil dari kitab karangan Mpu Tantular bernama kitab apa?", expected: /sutasoma/i },
  { id: "HD-CIV-08", domain: "Civics", question: "Lembaga negara yang bertugas menyelenggarakan Pemilihan Umum di Indonesia disingkat sebagai?", expected: /kpu/i },
  { id: "HD-CIV-09", domain: "Civics", question: "Hak istimewa presiden Indonesia untuk memberikan pengampunan hukuman pidana kepada terpidana disebut grasi atau apa?", expected: /grasi|amnesti|abolisi/i },
  { id: "HD-CIV-10", domain: "Civics", question: "Pasal dalam UUD 1945 yang mengatur bahwa bendera negara Indonesia ialah Sang Merah Putih adalah pasal berapa?", expected: /35|tiga\s+puluh\s+lima/i },

  // --- DOMAIN 10: ARTS, SPORTS & CULTURE (10) ---
  { id: "HD-ART-01", domain: "Culture", question: "Alat musik tradisional dari Jawa Barat yang terbuat dari bambu dan dimainkan dengan cara digoyangkan adalah?", expected: /angklung/i },
  { id: "HD-ART-02", domain: "Culture", question: "Senjata tradisional khas suku Dayak di pulau Kalimantan adalah senjata apa?", expected: /mandau/i },
  { id: "HD-ART-03", domain: "Sports", question: "Berapa jumlah pemain sepak bola dalam satu tim yang berada di lapangan pada saat pertandingan?", expected: /11|sebelas/i },
  { id: "HD-ART-04", domain: "Culture", question: "Tari Kecak yang terkenal dengan paduan suara 'cak-cak-cak' berasal dari provinsi mana?", expected: /bali/i },
  { id: "HD-ART-05", domain: "Sports", question: "Induk organisasi bulu tangkis tingkat dunia disingkat sebagai apa?", expected: /bwf/i },
  { id: "HD-ART-06", domain: "Culture", question: "Candi bercorak Buddha terbesar di dunia yang terletak di Magelang Jawa Tengah adalah candi apa?", expected: /borobudur/i },
  { id: "HD-ART-07", domain: "Sports", question: "Tuan rumah penyelenggara Olimpiade Musim Panas tahun 2024 adalah kota apa di Prancis?", expected: /paris/i },
  { id: "HD-ART-08", domain: "Culture", question: "Gamelan adalah alat musik tradisional ansambel yang berasal dari pulau mana di Indonesia?", expected: /jawa|bali/i },
  { id: "HD-ART-09", domain: "Sports", question: "Berapa lama durasi waktu normal pertandingan sepak bola (tidak termasuk perpanjangan waktu) dalam menit?", expected: /90|sembilan\s+puluh/i },
  { id: "HD-ART-10", domain: "Culture", question: "Rumah adat tradisional khas suku Minangkabau di Sumatera Barat dinamakan rumah apa?", expected: /gadang/i }
];
