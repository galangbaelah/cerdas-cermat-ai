/**
 * CERDAS CERMAT AI — CROSS-DOMAIN GENERALIZATION 300+ BENCHMARK
 * File: server/testCrossDomain300.ts
 *
 * 30 Distinct Categories (325 Total Brand New Questions):
 * 1. General Knowledge (15)
 * 2. History (15)
 * 3. Geography (15)
 * 4. Science (15)
 * 5. Physics (15)
 * 6. Chemistry (15)
 * 7. Biology (15)
 * 8. Astronomy (15)
 * 9. Technology (15)
 * 10. Computer (10)
 * 11. Programming (10)
 * 12. Sports (15)
 * 13. Culture (10)
 * 14. Language (10)
 * 15. Music (10)
 * 16. Film (10)
 * 17. Economics (10)
 * 18. Business (10)
 * 19. Politics (10)
 * 20. Law (10)
 * 21. Education (10)
 * 22. Logic (10)
 * 23. Riddle (10)
 * 24. Math (15)
 * 25. Multi-Hop (15)
 * 26. Entity Resolution (10)
 * 27. Attribute Comparison (10)
 * 28. Negation (10)
 * 29. Temporal (10)
 * 30. Ambiguity (10)
 */

export interface BenchmarkCase {
  id: string;
  category: string;
  question: string;
  expected: RegExp;
}

export const CROSS_DOMAIN_CASES: BenchmarkCase[] = [
  // 1. GENERAL KNOWLEDGE (15)
  { id: "GK-01", category: "General Knowledge", question: "Apakah nama ibukota negara Jepang?", expected: /tokyo/i },
  { id: "GK-02", category: "General Knowledge", question: "Mata uang resmi yang digunakan di Inggris adalah?", expected: /pound|sterling/i },
  { id: "GK-03", category: "General Knowledge", question: "Menara Eiffel yang terkenal berada di kota apa?", expected: /paris/i },
  { id: "GK-04", category: "General Knowledge", question: "Berapakah jumlah hari dalam satu tahun kabisat?", expected: /366/i },
  { id: "GK-05", category: "General Knowledge", question: "Benua terkecil di dunia berdasarkan luas daratan adalah?", expected: /australia/i },
  { id: "GK-06", category: "General Knowledge", question: "Kanal buatan yang menghubungkan Laut Tengah dengan Laut Merah adalah?", expected: /suez/i },
  { id: "GK-07", category: "General Knowledge", question: "Warna sekunder hasil percampuran warna merah dan kuning adalah?", expected: /oranye|jingga/i },
  { id: "GK-08", category: "General Knowledge", question: "Alat musik petik tradisional asal Rote, NTT yang terbuat dari daun lontar adalah?", expected: /sasando/i },
  { id: "GK-09", category: "General Knowledge", question: "Patung Merlion berkepala singa dan berbadan ikan merupakan lambang negara mana?", expected: /singapura/i },
  { id: "GK-10", category: "General Knowledge", question: "Mamalia darat yang memiliki belalai panjang dan gading adalah?", expected: /gajah/i },
  { id: "GK-11", category: "General Knowledge", question: "Hari kemerdekaan Republik Indonesia diperingati setiap tanggal berapa?", expected: /17\s*agustus/i },
  { id: "GK-12", category: "General Knowledge", question: "Ibu kota negara Australia adalah?", expected: /canberra/i },
  { id: "GK-13", category: "General Knowledge", question: "Berapa jumlah warna pada pelangi standar?", expected: /7|tujuh/i },
  { id: "GK-14", category: "General Knowledge", question: "Bahasa resmi yang paling banyak digunakan di Brasil adalah?", expected: /portugis/i },
  { id: "GK-15", category: "General Knowledge", question: "Samudra terluas di planet bumi adalah?", expected: /pasifik/i },

  // 2. HISTORY (15)
  { id: "HIST-01", category: "History", question: "Siapakah kaisar pertama yang menyatukan daratan Tiongkok dan membangun Tembok Besar?", expected: /qin\s+shi\s+huang/i },
  { id: "HIST-02", category: "History", question: "Perjanjian Linggarjati antara Indonesia dan Belanda ditandatangani pada tahun berapa?", expected: /1946|1947/i },
  { id: "HIST-03", category: "History", question: "Siapakah jenderal Romawi yang dibunuh pada Ides of March tahun 44 SM?", expected: /julius\s+caesar|caesar/i },
  { id: "HIST-04", category: "History", question: "Perang Dunia Pertama berakhir pada tahun berapa?", expected: /1918/i },
  { id: "HIST-05", category: "History", question: "Kerajaan maritim Buddha terbesar di Nusantara yang berpusat di Palembang adalah?", expected: /sriwijaya/i },
  { id: "HIST-06", category: "History", question: "Siapakah tokoh yang mengetik naskah proklamasi kemerdekaan Indonesia?", expected: /sayuti\s+melik/i },
  { id: "HIST-07", category: "History", question: "Revolusi Prancis yang meruntuhkan monarki absolut meletus pada tahun berapa?", expected: /1789/i },
  { id: "HIST-08", category: "History", question: "Sumpah Palapa diucapkan oleh Mahapatih Majapahit bernama siapa?", expected: /gajah\s+mada/i },
  { id: "HIST-09", category: "History", question: "Benteng pertahanan Belanda di Bukittinggi peninggalan Perang Padri bernama benteng apa?", expected: /fort\s+de\s+kock/i },
  { id: "HIST-10", category: "History", question: "Presiden pertama Amerika Serikat adalah?", expected: /george\s+washington/i },
  { id: "HIST-11", category: "History", question: "Tembok Berlin yang memisahkan Jerman Barat dan Timur runtuh pada tahun berapa?", expected: /1989/i },
  { id: "HIST-12", category: "History", question: "Perang saudara Amerika Serikat (Civil War) terjadi antara wilayah Utara melawan wilayah mana?", expected: /selatan|konfederasi/i },
  { id: "HIST-13", category: "History", question: "Candi Borobudur dibangun pada masa kejayaan wangsa atau dinasti apa di Jawa Tengah?", expected: /syailendra/i },
  { id: "HIST-14", category: "History", question: "Pemimpin Uni Soviet selama Perang Dunia Kedua adalah?", expected: /joseph\s+stalin|stalin/i },
  { id: "HIST-15", category: "History", question: "Konferensi Tingkat Tinggi Asia-Afrika (KAA) tahun 1955 diselenggarakan di kota mana?", expected: /bandung/i },

  // 3. GEOGRAPHY (15)
  { id: "GEO-01", category: "Geography", question: "Gunung tertinggi di dunia yang berada di jajaran Pegunungan Himalaya adalah?", expected: /everest/i },
  { id: "GEO-02", category: "Geography", question: "Sungai terpanjang di benua Amerika Selatan adalah sungai apa?", expected: /amazon/i },
  { id: "GEO-03", category: "Geography", question: "Gurun pasir panas terbesar di dunia adalah gurun apa?", expected: /sahara/i },
  { id: "GEO-04", category: "Geography", question: "Selat yang memisahkan Pulau Jawa dan Pulau Sumatra adalah?", expected: /sunda/i },
  { id: "GEO-05", category: "Geography", question: "Ibu kota negara Mesir adalah kota apa?", expected: /kairo/i },
  { id: "GEO-06", category: "Geography", question: "Pegunungan yang memisahkan benua Eropa dan Asia di wilayah Rusia adalah pegunungan apa?", expected: /ural/i },
  { id: "GEO-07", category: "Geography", question: "Danau air tawar terdalam di dunia yang terletak di Siberia Rusia adalah danau apa?", expected: /baikal/i },
  { id: "GEO-08", category: "Geography", question: "Negara kepulauan terbesar di dunia berdasarkan jumlah pulau adalah?", expected: /indonesia|swedia/i },
  { id: "GEO-09", category: "Geography", question: "Ibu kota negara Kanada adalah kota apa?", expected: /ottawa/i },
  { id: "GEO-10", category: "Geography", question: "Pulau terbesar di dunia yang bukan merupakan benua tersendiri adalah?", expected: /greenland/i },
  { id: "GEO-11", category: "Geography", question: "Air terjun tertinggi di dunia yang terletak di Venezuela adalah air terjun apa?", expected: /angel/i },
  { id: "GEO-12", category: "Geography", question: "Ibu kota negara Argentina adalah?", expected: /buenos\s+aires/i },
  { id: "GEO-13", category: "Geography", question: "Palung laut terdalam di dunia adalah palung apa?", expected: /mariana/i },
  { id: "GEO-14", category: "Geography", question: "Negara yang memiliki garis pantai terpanjang di dunia adalah?", expected: /kanada/i },
  { id: "GEO-15", category: "Geography", question: "Kota pelabuhan terbesar di Jawa Timur adalah kota apa?", expected: /surabaya/i },

  // 4. SCIENCE (15)
  { id: "SCI-01", category: "Science", question: "Proses pembuatan makanan pada tumbuhan berdaun hijau dengan bantuan sinar matahari disebut?", expected: /fotosintesis/i },
  { id: "SCI-02", category: "Science", question: "Satuan internasional untuk mengukur gaya dalam ilmu fisika adalah?", expected: /newton|n\b/i },
  { id: "SCI-03", category: "Science", question: "Gas yang paling banyak terkandung di atmosfer bumi adalah gas apa?", expected: /nitrogen/i },
  { id: "SCI-04", category: "Science", question: "Lapisan bumi yang berada di antara kerak bumi dan inti bumi disebut lapisan apa?", expected: /mantel|selubung/i },
  { id: "SCI-05", category: "Science", question: "Zat cair pada termometer konvensional yang berwujud logam adalah?", expected: /merkuri|raksa|raksa/i },
  { id: "SCI-06", category: "Science", question: "Peristiwa pelapukan batuan akibat lumut atau akar tanaman termasuk pelapukan jenis apa?", expected: /biologis|organik/i },
  { id: "SCI-07", category: "Science", question: "Bagian terkecil dari makhluk hidup yang menyusun struktur tubuh disebut?", expected: /sel/i },
  { id: "SCI-08", category: "Science", question: "Gaya tarik-menarik antara dua benda yang bermassa di alam semesta disebut gaya apa?", expected: /gravitasi/i },
  { id: "SCI-09", category: "Science", question: "Lapisan atmosfer tempat terjadinya fenomena cuaca seperti hujan dan angin adalah?", expected: /troposfer/i },
  { id: "SCI-10", category: "Science", question: "Perubahan wujud benda dari padat langsung menjadi gas tanpa mencair disebut?", expected: /menyublim|sublimasi/i },
  { id: "SCI-11", category: "Science", question: "Hewan yang dapat hidup di dua alam yaitu darat dan air digolongkan sebagai hewan apa?", expected: /amfibi/i },
  { id: "SCI-12", category: "Science", question: "Kelenjar endokrin yang mengatur kadar gula darah dengan memproduksi insulin adalah?", expected: /pankreas/i },
  { id: "SCI-13", category: "Science", question: "Molekul penyimpan materi genetik pada semua makhluk hidup adalah singkatan dari?", expected: /dna/i },
  { id: "SCI-14", category: "Science", question: "Perambatan panas tanpa perantara zat perambat seperti panas matahari ke bumi disebut?", expected: /radiasi/i },
  { id: "SCI-15", category: "Science", question: "Alat untuk mengamati benda-benda berukuran sangat kecil yang tak kasat mata adalah?", expected: /mikroskop/i },

  // 5. PHYSICS (15)
  { id: "PHYS-01", category: "Physics", question: "Hukum Newton yang berbunyi 'F = m . a' adalah Hukum Newton ke berapa?", expected: /2|kedua/i },
  { id: "PHYS-02", category: "Physics", question: "Satuan internasional untuk daya listrik adalah?", expected: /watt|w\b/i },
  { id: "PHYS-03", category: "Physics", question: "Hambatan listrik dalam rangkaian diukur dalam satuan apa?", expected: /ohm/i },
  { id: "PHYS-04", category: "Physics", question: "Energi yang dimiliki oleh suatu benda karena geraknya disebut energi apa?", expected: /kinetik/i },
  { id: "PHYS-05", category: "Physics", question: "Berapakah perkiraan percepatan gravitasi rata-rata di permukaan bumi dalam m/s²?", expected: /9[.,]8|10/i },
  { id: "PHYS-06", category: "Physics", question: "Cahaya mengalami pembelokan arah saat merambat melalui dua medium yang berbeda kerapatannya disebut peristiwa apa?", expected: /pembiasan|refraksi/i },
  { id: "PHYS-07", category: "Physics", question: "Hukum fisika yang mendasari prinsip kerja dongkrak hidrolik adalah Hukum apa?", expected: /pascal/i },
  { id: "PHYS-08", category: "Physics", question: "Partikel subatomik yang bermuatan listrik negatif adalah?", expected: /elektron/i },
  { id: "PHYS-09", category: "Physics", question: "Beda potensial listrik dalam satuan standar internasional diukur dalam satuan apa?", expected: /volt|v\b/i },
  { id: "PHYS-10", category: "Physics", question: "Titik beku air murni pada skala temperatur Celsius adalah berapa derajat?", expected: /0|nol/i },
  { id: "PHYS-11", category: "Physics", question: "Gelombang bunyi memerlukan medium untuk merambat sehingga termasuk jenis gelombang apa?", expected: /mekanik/i },
  { id: "PHYS-12", category: "Physics", question: "Hukum kekekalan energi menyatakan bahwa energi tidak dapat diciptakan dan tidak dapat apa?", expected: /dimusnahkan|hilang/i },
  { id: "PHYS-13", category: "Physics", question: "Kuat arus listrik dalam rangkaian diukur dalam satuan apa?", expected: /ampere|a\b/i },
  { id: "PHYS-14", category: "Physics", question: "Lensa yang bersifat mengumpulkan sinar (konvergen) adalah lensa cembung atau cekung?", expected: /cembung/i },
  { id: "PHYS-15", category: "Physics", question: "Satuan frekuensi gelombang dalam Sistem Internasional adalah?", expected: /hertz|hz/i },

  // 6. CHEMISTRY (15)
  { id: "CHEM-01", category: "Chemistry", question: "Rumus kimia untuk molekul air adalah?", expected: /h2o/i },
  { id: "CHEM-02", category: "Chemistry", question: "Lambang kimia untuk unsur Natrium pada tabel periodik adalah?", expected: /na/i },
  { id: "CHEM-03", category: "Chemistry", question: "Berapakah nilai pH untuk larutan netral murni pada suhu ruang 25°C?", expected: /7|tujuh/i },
  { id: "CHEM-04", category: "Chemistry", question: "Unsur kimia yang paling melimpah di alam semesta secara keseluruhan adalah?", expected: /hidrogen/i },
  { id: "CHEM-05", category: "Chemistry", question: "Rumus kimia garam dapur yang sering digunakan untuk memasak adalah?", expected: /nacl/i },
  { id: "CHEM-06", category: "Chemistry", question: "Bentuk alotrop karbon yang memiliki tingkat kekerasan tertinggi di alam adalah?", expected: /intan|berlian|diamond/i },
  { id: "CHEM-07", category: "Chemistry", question: "Senyawa asam yang terkandung dalam air cuka dapur adalah asam apa?", expected: /asetat|ch3cooh/i },
  { id: "CHEM-08", category: "Chemistry", question: "Gas mulia yang paling ringan dan tidak mudah terbakar pada balon udara adalah?", expected: /helium|he/i },
  { id: "CHEM-09", category: "Chemistry", question: "Lambang kimia dari unsur Besi adalah?", expected: /fe/i },
  { id: "CHEM-10", category: "Chemistry", question: "Larutan dengan nilai pH di bawah 7 memiliki sifat asam atau basa?", expected: /asam/i },
  { id: "CHEM-11", category: "Chemistry", question: "Nomor atom dari unsur Karbon dalam tabel periodik adalah?", expected: /6|enam/i },
  { id: "CHEM-12", category: "Chemistry", question: "Reaksi kimia pelepasan elektron atau pengikatan oksigen disebut reaksi apa?", expected: /oksidasi/i },
  { id: "CHEM-13", category: "Chemistry", question: "Logam yang berwujud cair pada suhu kamar normal adalah logam apa?", expected: /merkuri|raksa|mercury/i },
  { id: "CHEM-14", category: "Chemistry", question: "Gas hasil pembakaran tak sempurna yang sangat beracun bagi darah manusia adalah gas apa?", expected: /karbon\s+monoksida|co\b/i },
  { id: "CHEM-15", category: "Chemistry", question: "Lambang kimia untuk unsur Tembaga adalah?", expected: /cu/i },

  // 7. BIOLOGY (15)
  { id: "BIO-01", category: "Biology", question: "Organel sel yang bertindak sebagai penghasil energi utama (powerhouse of cell) adalah?", expected: /mitokondria/i },
  { id: "BIO-02", category: "Biology", question: "Hewan pemakan daging digolongkan ke dalam kelompok apa?", expected: /karnivor|karnivora/i },
  { id: "BIO-03", category: "Biology", question: "Bagian sel darah yang berfungsi mengangkut oksigen ke seluruh tubuh adalah sel darah apa?", expected: /merah|eritrosit/i },
  { id: "BIO-04", category: "Biology", question: "Pembuluh darah yang membawa darah kaya oksigen keluar dari bilik kiri jantung adalah?", expected: /aorta|arteri/i },
  { id: "BIO-05", category: "Biology", question: "Enzim amilase (ptialin) di dalam rongga mulut berfungsi mencerna zat makanan jenis apa?", expected: /karbohidrat|amilum|pati/i },
  { id: "BIO-06", category: "Biology", question: "Berapa pasang kromosom yang dimiliki oleh sel somatis manusia normal?", expected: /23|dua\s+puluh\s+tiga/i },
  { id: "BIO-07", category: "Biology", question: "Hewan mamalia bertelur asal Australia yang memiliki paruh bebek adalah?", expected: /platipus|platypus/i },
  { id: "BIO-08", category: "Biology", question: "Bagian tumbuhan yang bertugas menyerap air dan unsur hara dari dalam tanah adalah?", expected: /akar/i },
  { id: "BIO-09", category: "Biology", question: "Pigmen hijau pada daun yang menyerap cahaya fotosintesis disebut?", expected: /klorofil/i },
  { id: "BIO-10", category: "Biology", question: "Organ tubuh manusia yang berfungsi menyaring racun dari darah dan memproduksi empedu adalah?", expected: /hati|liver/i },
  { id: "BIO-11", category: "Biology", question: "Proses pembelahan sel yang menghasilkan empat sel anak dengan separuh jumlah kromosom disebut?", expected: /meiosis/i },
  { id: "BIO-12", category: "Biology", question: "Jaringan pembuluh angkut pada tumbuhan yang membawa air dan mineral dari akar ke daun adalah?", expected: /xilem/i },
  { id: "BIO-13", category: "Biology", question: "Bakteri yang membantu pembusukan sisa makanan di usus besar manusia adalah?", expected: /escherichia\s+coli|e\.?\s*coli/i },
  { id: "BIO-14", category: "Biology", question: "Hubungan timbal balik antara dua makhluk hidup yang saling menguntungkan disebut simbiosis apa?", expected: /mutualisme/i },
  { id: "BIO-15", category: "Biology", question: "Organ ekskresi utama manusia yang menyaring darah dan menghasilkan urine adalah?", expected: /ginjal/i },

  // 8. ASTRONOMY (15)
  { id: "ASTRO-01", category: "Astronomy", question: "Planet terbesar di tata surya kita adalah planet apa?", expected: /jupiter/i },
  { id: "ASTRO-02", category: "Astronomy", question: "Bintang terdekat dengan planet Bumi adalah apa?", expected: /matahari/i },
  { id: "ASTRO-03", category: "Astronomy", question: "Satelit alami terbesar yang mengitari planet Saturnus adalah satelit apa?", expected: /titan/i },
  { id: "ASTRO-04", category: "Astronomy", question: "Planet di tata surya yang dijuluki sebagai 'Planet Merah' adalah planet apa?", expected: /mars/i },
  { id: "ASTRO-05", category: "Astronomy", question: "Komet periodik terkenal yang melintas dekat bumi setiap kurun waktu sekitar 75-76 tahun sekali adalah?", expected: /halley/i },
  { id: "ASTRO-06", category: "Astronomy", question: "Planet yang letaknya paling dekat dengan matahari adalah planet apa?", expected: /merkurius/i },
  { id: "ASTRO-07", category: "Astronomy", question: "Galaksi tempat beradanya tata surya dan planet bumi dinamakan galaksi apa?", expected: /bima\s+sakti|milky\s+way/i },
  { id: "ASTRO-08", category: "Astronomy", question: "Satelit alami yang mengitari planet Bumi adalah?", expected: /bulan|moon/i },
  { id: "ASTRO-09", category: "Astronomy", question: "Garis tengah imajiner yang membagi bumi menjadi belahan bumi utara dan selatan disebut garis apa?", expected: /khatulistiwa|ekuator/i },
  { id: "ASTRO-10", category: "Astronomy", question: "Planet kedua dari matahari yang sering tampak bersinar terang sebagai bintang fajar adalah?", expected: /venus/i },
  { id: "ASTRO-11", category: "Astronomy", question: "Berapa lama waktu revolusi Bumi mengelilingi Matahari dalam kurun satu tahun?", expected: /365/i },
  { id: "ASTRO-12", category: "Astronomy", question: "Sabuk asteroid utama di tata surya berada di antara orbit planet Mars dan orbit planet apa?", expected: /jupiter/i },
  { id: "ASTRO-13", category: "Astronomy", question: "Objek langit dengan gravitasi super masif yang bahkan cahaya pun tidak dapat lolos darinya disebut apa?", expected: /lubang\s+hitam|black\s+hole/i },
  { id: "ASTRO-14", category: "Astronomy", question: "Planet terluar di tata surya saat ini setelah Pluto direklasifikasi adalah planet apa?", expected: /neptunus/i },
  { id: "ASTRO-15", category: "Astronomy", question: "Berapa jumlah planet utama di tata surya kita sekarang?", expected: /8|delapan/i },

  // 9. TECHNOLOGY (15)
  { id: "TECH-01", category: "Technology", question: "Siapakah pendiri utama perusahaan Apple bersama Steve Wozniak?", expected: /steve\s+jobs|jobs/i },
  { id: "TECH-02", category: "Technology", question: "Sistem operasi ponsel pintar berbasis open source yang dikembangkan Google bernama apa?", expected: /android/i },
  { id: "TECH-03", category: "Technology", question: "Protokol keamanan komunikasi web yang menggunakan enkripsi SSL/TLS disingkat sebagai?", expected: /https/i },
  { id: "TECH-04", category: "Technology", question: "Teknologi nirkabel jarak pendek untuk pertukaran data antar perangkat dinamakan apa?", expected: /bluetooth/i },
  { id: "TECH-05", category: "Technology", question: "Situs web ensiklopedia daring kolaboratif multibahasa terbesar di dunia adalah?", expected: /wikipedia/i },
  { id: "TECH-06", category: "Technology", question: "Komponen semikonduktor penguat sinyal yang menggantikan tabung vakum adalah?", expected: /transistor/i },
  { id: "TECH-07", category: "Technology", question: "Perusahaan kendaraan listrik dan teknologi antariksa SpaceX dipimpin oleh siapa?", expected: /elon\s+musk|musk/i },
  { id: "TECH-08", category: "Technology", question: "Format file gambar yang mendukung transparansi dan kompresi lossless adalah?", expected: /png/i },
  { id: "TECH-09", category: "Technology", question: "Sistem identifikasi berbasis kode batang dua dimensi berbentuk matriks persegi disebut kode apa?", expected: /qr|qr\s*code/i },
  { id: "TECH-10", category: "Technology", question: "Perusahaan mesin pencari terbesar di dunia yang bermarkas di Mountain View adalah?", expected: /google/i },
  { id: "TECH-11", category: "Technology", question: "Jaringan komputer global yang menghubungkan milyaran perangkat di seluruh dunia disebut?", expected: /internet/i },
  { id: "TECH-12", category: "Technology", question: "Perangkat keras penyimpanan data komputer yang menggunakan chip memori flash tanpa piringan berputar disebut?", expected: /ssd/i },
  { id: "TECH-13", category: "Technology", question: "Perusahaan produsen mikroprosesor dengan seri Ryzen dan kartu grafis Radeon adalah?", expected: /amd/i },
  { id: "TECH-14", category: "Technology", question: "Platform video online terpopuler tempat pengguna mengunggah dan menonton video buatan Google adalah?", expected: /youtube/i },
  { id: "TECH-15", category: "Technology", question: "Sistem kecerdasan buatan dari OpenAI yang diluncurkan akhir tahun 2022 bernama apa?", expected: /chatgpt|gpt/i },

  // 10. COMPUTER (10)
  { id: "COMP-01", category: "Computer", question: "Komponen utama yang sering dijuluki sebagai otak dari komputer adalah?", expected: /cpu|prosesor|processor/i },
  { id: "COMP-02", category: "Computer", question: "Memori utama komputer yang bersifat sementara (volatile) disingkat sebagai?", expected: /ram/i },
  { id: "COMP-03", category: "Computer", question: "Berapa bit yang menyusun satu byte data komputer?", expected: /8|delapan/i },
  { id: "COMP-04", category: "Computer", question: "Papan sirkuit utama tempat menghubungkan seluruh komponen komputer disebut?", expected: /motherboard|mainboard/i },
  { id: "COMP-05", category: "Computer", question: "Sistem bilangan yang hanya menggunakan angka 0 dan 1 disebut sistem bilangan apa?", expected: /biner|binary/i },
  { id: "COMP-06", category: "Computer", question: "Perangkat lunak dasar yang pertama kali dimuat ke memori saat komputer dinyalakan adalah?", expected: /bios|uefi/i },
  { id: "COMP-07", category: "Computer", question: "Port serial universal yang umum digunakan untuk menghubungkan mouse dan keyboard adalah port apa?", expected: /usb/i },
  { id: "COMP-08", category: "Computer", question: "Program komputer jahat yang dapat menggandakan diri dan merusak sistem disebut apa?", expected: /virus|malware/i },
  { id: "COMP-09", category: "Computer", question: "Perangkat penunjuk (pointing device) komputer yang pertama kali ditemukan oleh Douglas Engelbart adalah?", expected: /mouse|tetikus/i },
  { id: "COMP-10", category: "Computer", question: "Resolusi layar Full HD memiliki ukuran piksel horizontal berapa?", expected: /1920/i },

  // 11. PROGRAMMING (10)
  { id: "PROG-01", category: "Programming", question: "Bahasa pemrograman yang diciptakan oleh Guido van Rossum dan terkenal dengan indentasinya adalah?", expected: /python/i },
  { id: "PROG-02", category: "Programming", question: "Sistem kontrol versi (version control system) terdistribusi paling populer yang diciptakan Linus Torvalds adalah?", expected: /git/i },
  { id: "PROG-03", category: "Programming", question: "Bahasa pemrograman utama yang digunakan untuk membuat interaktivitas dinamis pada peramban web adalah?", expected: /javascript|js/i },
  { id: "PROG-04", category: "Programming", question: "Tipe data dalam pemrograman yang hanya bernilai benar (true) atau salah (false) disebut apa?", expected: /boolean|bool/i },
  { id: "PROG-05", category: "Programming", question: "Struktur data LIFO (Last In First Out) dalam ilmu komputer disebut struktur data apa?", expected: /stack|tumpukan/i },
  { id: "PROG-06", category: "Programming", question: "Perintah SQL untuk mengambil data dari tabel basis data adalah perintah apa?", expected: /select/i },
  { id: "PROG-07", category: "Programming", question: "Format pertukaran data ringan berbasis teks yang sering digunakan pada API adalah singkatan dari?", expected: /json/i },
  { id: "PROG-08", category: "Programming", question: "Fungsi yang memanggil dirinya sendiri dalam pemrograman disebut fungsi apa?", expected: /rekursif|rekursi|recursive/i },
  { id: "PROG-09", category: "Programming", question: "Bahasa markup standar untuk menyusun kerangka halaman web adalah singkatan dari?", expected: /html/i },
  { id: "PROG-10", category: "Programming", question: "Struktur data FIFO (First In First Out) dalam antrean disebut struktur data apa?", expected: /queue|antrean/i },

  // 12. SPORTS (15)
  { id: "SPORT-01", category: "Sports", question: "Berapakah jumlah pemain dalam satu tim sepak bola di lapangan saat pertandingan dimulai?", expected: /11|sebelas/i },
  { id: "SPORT-02", category: "Sports", question: "Panjang jarak resmi lari maraton penuh dalam satuan kilometer adalah sekitar berapa km?", expected: /42/i },
  { id: "SPORT-03", category: "Sports", question: "Turnamen bulu tangkis beregu putra paling bergengsi di dunia adalah piala apa?", expected: /thomas/i },
  { id: "SPORT-04", category: "Sports", question: "Gaya renang tercepat di antara empat gaya renang perlombaan adalah gaya apa?", expected: /bebas|freestyle/i },
  { id: "SPORT-05", category: "Sports", question: "Berapa jumlah poin tembakan terjauh di luar garis busur dalam bola basket?", expected: /3|tiga/i },
  { id: "SPORT-06", category: "Sports", question: "Negara penyelenggara Piala Dunia FIFA 2022 adalah negara mana?", expected: /qatar/i },
  { id: "SPORT-07", category: "Sports", question: "Olahraga bela diri asli dari kepulauan Nusantara Indonesia adalah bela diri apa?", expected: /pencak\s+silat|silat/i },
  { id: "SPORT-08", category: "Sports", question: "Pemain sepak bola legendaris asal Brasil yang dijuluki 'O Rei' dan menjuarai 3 Piala Dunia adalah?", expected: /pele/i },
  { id: "SPORT-09", category: "Sports", question: "Berapa lama waktu normal dalam satu babak pertandingan sepak bola?", expected: /45/i },
  { id: "SPORT-10", category: "Sports", question: "Induk organisasi bulu tangkis seluruh Indonesia disingkat sebagai?", expected: /pbsi/i },
  { id: "SPORT-11", category: "Sports", question: "Turnamen tenis lapangan grand slam tertua yang dimainkan di atas lapangan rumput di London adalah?", expected: /wimbledon/i },
  { id: "SPORT-12", category: "Sports", question: "Berapa jumlah ring cincin yang terdapat pada lambang Olimpiade resmi?", expected: /5|lima/i },
  { id: "SPORT-13", category: "Sports", question: "Pebalap sepeda motor asal Italia peraih 9 gelar juara dunia berjuluk 'The Doctor' adalah?", expected: /valentino\s+rossi|rossi/i },
  { id: "SPORT-14", category: "Sports", question: "Pemain sepak bola asal Argentina yang meraih Ballon d'Or terbanyak hingga 8 trofi adalah?", expected: /lionel\s+messi|messi/i },
  { id: "SPORT-15", category: "Sports", question: "Dalam olahraga catur, bidak mana yang dapat melompati bidak lainnya di papan catur?", expected: /kuda|knight/i },

  // 13. CULTURE (10)
  { id: "CULT-01", category: "Culture", question: "Rumah adat tradisional khas masyarakat Minangkabau di Sumatera Barat dinamakan rumah apa?", expected: /gadang/i },
  { id: "CULT-02", category: "Culture", question: "Upacara pembakaran jenazah adat umat Hindu di Pulau Bali dikenal dengan sebutan apa?", expected: /ngaben/i },
  { id: "CULT-03", category: "Culture", question: "Kain batik khas Indonesia telah diakui oleh UNESCO sebagai warisan budaya takbenda pada tanggal berapa di bulan Oktober?", expected: /2\s*oktober|dua/i },
  { id: "CULT-04", category: "Culture", question: "Tari Saman yang diakui dunia berasal dari suku apa di provinsi Aceh?", expected: /gayo/i },
  { id: "CULT-05", category: "Culture", question: "Senjata tradisional khas suku Jawa yang berlekuk-lekuk dan berpamor disebut apa?", expected: /keris/i },
  { id: "CULT-06", category: "Culture", question: "Rumah adat khas suku Toraja di Sulawesi Selatan yang berbentuk menyerupai perahu disebut rumah apa?", expected: /tongkonan/i },
  { id: "CULT-07", category: "Culture", question: "Kesenian teater boneka bayangan dari kulit sapi yang populer di Jawa disebut wayang apa?", expected: /kulit/i },
  { id: "CULT-08", category: "Culture", question: "Pakaian tradisional wanita Jepang yang berbentuk terusan dan diikat dengan obi adalah?", expected: /kimono/i },
  { id: "CULT-09", category: "Culture", question: "Alat musik bambu asal Sunda Jawa Barat yang dimainkan dengan cara digoyangkan adalah?", expected: /angklung/i },
  { id: "CULT-10", category: "Culture", question: "Semboyan persatuan bangsa Indonesia 'Bhinneka Tunggal Ika' dikutip dari kitab apa karangan Mpu Tantular?", expected: /sutasoma/i },

  // 14. LANGUAGE (10)
  { id: "LANG-01", category: "Language", question: "Lawan kata atau antonim dari kata 'haus' atau 'dahaga' adalah?", expected: /kenyang|puas/i },
  { id: "LANG-02", category: "Language", question: "Kata serapan 'sekolah' dalam bahasa Indonesia diserap dari bahasa apa?", expected: /portugis/i },
  { id: "LANG-03", category: "Language", question: "Bentuk kata baku menurut KBBI antara 'ijazah' atau 'ijazah' bertuliskan huruf z atau s?", expected: /z|ijazah/i },
  { id: "LANG-04", category: "Language", question: "Gaya bahasa perbandingan yang membandingkan dua hal secara langsung tanpa kata pembanding disebut majas apa?", expected: /metafora/i },
  { id: "LANG-05", category: "Language", question: "Sinonim atau persamaan kata dari kata 'efisien' adalah?", expected: /hemat|tepat\s+guna/i },
  { id: "LANG-06", category: "Language", question: "Kalimat yang subjeknya dikenai pekerjaan atau perbuatan disebut kalimat apa?", expected: /pasif/i },
  { id: "LANG-07", category: "Language", question: "Imbuhan 'me-kan' pada kata 'membesarkan' memiliki makna membuat menjadi apa?", expected: /besar/i },
  { id: "LANG-08", category: "Language", question: "Sistem ejaan bahasa Indonesia yang disempurnakan sekarang disingkat sebagai?", expected: /eyd/i },
  { id: "LANG-09", category: "Language", question: "Kata serapan 'gratis' diserap ke dalam bahasa Indonesia dari bahasa apa?", expected: /belanda/i },
  { id: "LANG-10", category: "Language", question: "Kumpulan kata yang memiliki makna konotasi tertentu di luar makna harfiahnya disebut ungkapan atau apa?", expected: /idiom/i },

  // 15. MUSIC (10)
  { id: "MUS-01", category: "Music", question: "Alat musik petik klasik yang memiliki 6 senar adalah alat musik apa?", expected: /gitar/i },
  { id: "MUS-02", category: "Music", question: "Tangga nada diatonik mayor memiliki berapa nada pokok dalam satu oktaf?", expected: /7|tujuh/i },
  { id: "MUS-03", category: "Music", question: "Lagu daerah 'Gundul-Gundul Pacul' berasal dari provinsi mana?", expected: /jawa\s+tengah|jateng/i },
  { id: "MUS-04", category: "Music", question: "Komposer musik klasik jenius asal Austria pencipta Eine kleine Nachtmusik adalah?", expected: /mozart/i },
  { id: "MUS-05", category: "Music", question: "Tempo musik yang berarti cepat dan bersemangat dalam istilah musik adalah tempo apa?", expected: /allegro/i },
  { id: "MUS-06", category: "Music", question: "Grup musik rock legendaris asal Inggris pelantun lagu 'Bohemian Rhapsody' adalah?", expected: /queen/i },
  { id: "MUS-07", category: "Music", question: "Alat musik tiup logam yang memiliki tiga katup piston dan bersuara melengking adalah?", expected: /terompet|trumpet/i },
  { id: "MUS-08", category: "Music", question: "Vokalis utama grup band Nirvana yang beraliran grunge bernama siapa?", expected: /kurt\s+cobain/i },
  { id: "MUS-09", category: "Music", question: "Penyanyi pop legendaris yang dijuluki 'King of Pop' adalah siapa?", expected: /michael\s+jackson/i },
  { id: "MUS-10", category: "Music", question: "Lagu daerah 'Yamko Rambe Yamko' berasal dari wilayah mana di Indonesia timur?", expected: /papua/i },

  // 16. FILM (10)
  { id: "FILM-01", category: "Film", question: "Sutradara film terkenal yang menyutradarai film Titanic dan Avatar adalah siapa?", expected: /james\s+cameron|cameron/i },
  { id: "FILM-02", category: "Film", question: "Penghargaan film paling bergengsi di industri perfilman Hollywood Amerika Serikat disebut Piala apa?", expected: /oscar|academy\s+award/i },
  { id: "FILM-03", category: "Film", question: "Pemeran karakter Iron Man (Tony Stark) dalam Marvel Cinematic Universe adalah aktor bernama siapa?", expected: /robert\s+downey/i },
  { id: "FILM-04", category: "Film", question: "Film animasi buatan Disney tentang singa muda bernama Simba adalah film apa?", expected: /the\s+lion\s+king|lion\s+king/i },
  { id: "FILM-05", category: "Film", question: "Trilogi film fantasi petualangan cincin karya J.R.R. Tolkien disutradarai Peter Jackson berjudul apa?", expected: /the\s+lord\s+of\s+the\s+rings|lord\s+of\s+the\s+rings/i },
  { id: "FILM-06", category: "Film", question: "Film Indonesia terlaris bertema anak SMA di Bandung bernama Dilan diperankan oleh siapa?", expected: /iqbaal\s+ramadhan|iqbaal/i },
  { id: "FILM-07", category: "Film", question: "Sutradara ternama film Oppenheimer dan Inception adalah siapa?", expected: /christopher\s+nolan|nolan/i },
  { id: "FILM-08", category: "Film", question: "Festival film internasional tertua di dunia yang diselenggarakan di Italia berada di kota mana?", expected: /venesia|venice/i },
  { id: "FILM-09", category: "Film", question: "Karakter agen rahasia 007 asal Inggris ciptaan Ian Fleming bernama siapa?", expected: /james\s+bond/i },
  { id: "FILM-10", category: "Film", question: "Film animasi karya Hayao Miyazaki dari Studio Ghibli yang memenangkan Oscar 2003 adalah?", expected: /spirited\s+away/i },

  // 17. ECONOMICS (10)
  { id: "ECON-01", category: "Economics", question: "Kenaikan harga barang dan jasa secara umum dan terus-menerus dalam periode tertentu disebut apa?", expected: /inflasi/i },
  { id: "ECON-02", category: "Economics", question: "Bank sentral yang berwenang mencetak dan mengedarkan uang Rupiah di Indonesia adalah?", expected: /bank\s+indonesia|bi\b/i },
  { id: "ECON-03", category: "Economics", question: "Jumlah barang atau jasa yang ingin dibeli oleh konsumen pada berbagai tingkat harga disebut apa?", expected: /permintaan|demand/i },
  { id: "ECON-04", category: "Economics", question: "Tokoh yang dijuluki sebagai 'Bapak Ekonomi Modern' pengarang buku The Wealth of Nations adalah?", expected: /adam\s+smith/i },
  { id: "ECON-05", category: "Economics", question: "Pasar di mana hanya terdapat satu penjual yang menguasai seluruh pasokan barang disebut pasar apa?", expected: /monopoli/i },
  { id: "ECON-06", category: "Economics", question: "Total nilai pasar barang dan jasa akhir yang diproduksi suatu negara dalam setahun disingkat sebagai?", expected: /pdb|gdp/i },
  { id: "ECON-07", category: "Economics", question: "Pajak yang dikenakan atas pertambahan nilai barang dan jasa konsumsi disingkat sebagai?", expected: /ppn/i },
  { id: "ECON-08", category: "Economics", question: "Kebijakan pemerintah untuk mengatur pengeluaran dan pendapatan negara melalui pajak disebut kebijakan apa?", expected: /fiskal/i },
  { id: "ECON-09", category: "Economics", question: "Kondisi penurunan aktivitas ekonomi yang berlangsung signifikan selama minimal dua kuartal berturut-turut disebut apa?", expected: /resesi/i },
  { id: "ECON-10", category: "Economics", question: "Biaya yang harus dikorbankan ketika memilih satu alternatif terbaik lainnya disebut biaya apa?", expected: /peluang|opportunity\s*cost/i },

  // 18. BUSINESS (10)
  { id: "BIZ-01", category: "Business", question: "Badan usaha yang modalnya terbagi atas saham-saham dan tanggung jawab pemegang saham terbatas di Indonesia berbadan hukum apa?", expected: /pt|perseroan\s+terbatas/i },
  { id: "BIZ-02", category: "Business", question: "Bentuk kerjasama bisnis di mana pemilik merek memberikan hak operasional kepada pihak lain dengan imbalan royalti disebut apa?", expected: /waralaba|franchise/i },
  { id: "BIZ-03", category: "Business", question: "Istilah untuk perusahaan rintisan teknologi yang valuasi pasarnya telah menembus angka 1 miliar dolar AS adalah?", expected: /unicorn/i },
  { id: "BIZ-04", category: "Business", question: "Proses penawaran saham perdana sebuah perusahaan ke publik melalui pasar modal disingkat sebagai?", expected: /ipo/i },
  { id: "BIZ-05", category: "Business", question: "Laporan keuangan yang menyajikan posisi aset, kewajiban, dan ekuitas perusahaan pada tanggal tertentu disebut?", expected: /neraca|balance\s+sheet/i },
  { id: "BIZ-06", category: "Business", question: "Strategi pemasaran 4P yang terkenal terdiri dari Product, Price, Place, dan apa?", expected: /promotion|promosi/i },
  { id: "BIZ-07", category: "Business", question: "Penggabungan dua atau lebih perusahaan menjadi satu entitas baru dalam dunia bisnis disebut apa?", expected: /merger/i },
  { id: "BIZ-08", category: "Business", question: "Tingkat laba bersih yang dihasilkan dari total modal yang diinvestasikan disingkat sebagai?", expected: /roi|roe/i },
  { id: "BIZ-09", category: "Business", question: "Surat bukti kepemilikan bagian modal pada suatu perseroan terbatas disebut apa?", expected: /saham/i },
  { id: "BIZ-10", category: "Business", question: "Pembagian keuntungan bersih perusahaan yang dibayarkan kepada para pemegang saham disebut apa?", expected: /dividen/i },

  // 19. POLITICS (10)
  { id: "POL-01", category: "Politics", question: "Sistem pemerintahan di mana kekuasaan tertinggi berada di tangan rakyat dan dijalankan secara langsung atau perwakilan disebut?", expected: /demokrasi/i },
  { id: "POL-02", category: "Politics", question: "Lembaga tinggi negara di Indonesia yang bertugas menguji undang-undang terhadap UUD 1945 adalah?", expected: /mahkamah\s+konstitusi|mk\b/i },
  { id: "POL-03", category: "Politics", question: "Trias Politika membagi kekuasaan negara menjadi tiga cabang yaitu Eksekutif, Yudikatif, dan apa?", expected: /legislatif/i },
  { id: "POL-04", category: "Politics", question: "Berapa lama masa jabatan Presiden Republik Indonesia dalam satu periode menurut konstitusi UUD 1945?", expected: /5\s*tahun|lima/i },
  { id: "POL-05", category: "Politics", question: "Gedung putih (White House) di Washington D.C. adalah tempat kediaman resmi dari jabatan apa?", expected: /presiden\s+amerika/i },
  { id: "POL-06", category: "Politics", question: "Pemilihan umum di Indonesia diselenggarakan oleh komisi independen yang disingkat sebagai?", expected: /kpu/i },
  { id: "POL-07", category: "Politics", question: "Organisasi internasional perserikatan bangsa-bangsa disingkat dalam bahasa Indonesia sebagai?", expected: /pbb/i },
  { id: "POL-08", category: "Politics", question: "Hak istimewa yang dimiliki oleh 5 anggota tetap Dewan Keamanan PBB untuk membatalkan keputusan disebut hak apa?", expected: /veto/i },
  { id: "POL-09", category: "Politics", question: "Sistem pemerintahan di mana kepala pemerintahannya adalah seorang Perdana Menteri disebut sistem apa?", expected: /parlementer/i },
  { id: "POL-10", category: "Politics", question: "Dasar negara dan ideologi nasional bangsa Indonesia yang terdiri dari lima sila adalah?", expected: /pancasila/i },

  // 20. LAW (10)
  { id: "LAW-01", category: "Law", question: "Sumber hukum tertulis tertinggi dalam tata urutan peraturan perundang-undangan di Republik Indonesia adalah?", expected: /uud\s*1945|undang-undang\s+dasar/i },
  { id: "LAW-02", category: "Law", question: "Asas hukum pidana yang menyatakan seseorang dianggap tidak bersalah sampai ada putusan pengadilan berkekuatan hukum tetap disebut praduga apa?", expected: /tidak\s+bersalah|presumption\s+of\s+innocence/i },
  { id: "LAW-03", category: "Law", question: "Pejabat peradilan yang bertugas menuntut terdakwa di persidangan atas nama negara disebut apa?", expected: /jaksa/i },
  { id: "LAW-04", category: "Law", question: "Kitab undang-undang hukum pidana di Indonesia disingkat sebagai?", expected: /kuhp/i },
  { id: "LAW-05", category: "Law", question: "Profesi ahli hukum yang memberikan jasa bantuan hukum dan mendampingi klien di pengadilan disebut?", expected: /advokat|pengacara/i },
  { id: "LAW-06", category: "Law", question: "Asas legalitas dalam hukum pidana berasal dari bahasa Latin yang berbunyi 'Nullum delictum nulla poena sine praevia lege' dipopulerkan oleh siapa?", expected: /feuerbach/i },
  { id: "LAW-07", category: "Law", question: "Upaya hukum biasa terhadap putusan Pengadilan Negeri ke tingkat Pengadilan Tinggi disebut apa?", expected: /banding/i },
  { id: "LAW-08", category: "Law", question: "Hak eksklusif bagi pencipta karya intelektual untuk mengumumkan atau memperbanyak ciptaannya disebut hak apa?", expected: /cipta|copyright/i },
  { id: "LAW-09", category: "Law", question: "Lembaga peradilan tertinggi di Indonesia untuk lingkungan peradilan umum, agama, militer, dan tata usaha negara adalah?", expected: /mahkamah\s+agung|ma\b/i },
  { id: "LAW-10", category: "Law", question: "Perjanjian perikatan antara dua pihak yang menimbulkan hak dan kewajiban secara sah disebut hukum apa?", expected: /perjanjian|kontrak|perdata/i },

  // 21. EDUCATION (10)
  { id: "EDU-01", category: "Education", question: "Hari Pendidikan Nasional di Indonesia diperingati setiap tanggal 2 Mei untuk mengenang hari kelahiran siapa?", expected: /ki\s+hadjar\s+dewantara/i },
  { id: "EDU-02", category: "Education", question: "Semboyan pendidikan dari Ki Hadjar Dewantara yang berarti 'di depan memberi teladan' berbunyi apa?", expected: /ing\s+ngarso\s+sung\s+tulodo/i },
  { id: "EDU-03", category: "Education", question: "Gelar akademik tingkat sarjana dalam bidang sains di luar negeri disingkat sebagai?", expected: /b\.?sc|bachelor/i },
  { id: "EDU-04", category: "Education", question: "Program wajib belajar dasar yang dicanangkan pemerintah Indonesia saat ini berdurasi berapa tahun?", expected: /9|12/i },
  { id: "EDU-05", category: "Education", question: "Universitas tertua yang masih beroperasi di dunia terletak di Fez Maroko bernama Universitas apa?", expected: /al-qarawiyyin|qarawiyyin/i },
  { id: "EDU-06", category: "Education", question: "Organisasi internasional PBB yang khusus membidangi pendidikan, sains, dan kebudayaan adalah?", expected: /unesco/i },
  { id: "EDU-07", category: "Education", question: "Tes kemampuan bahasa Inggris standar internasional untuk keperluan studi akademik di universitas berbahasa Inggris adalah?", expected: /ielts|toefl/i },
  { id: "EDU-08", category: "Education", question: "Karya tulis ilmiah mahasiswa tingkat akhir sebagai syarat kelulusan program sarjana (S1) di Indonesia disebut apa?", expected: /skripsi/i },
  { id: "EDU-09", category: "Education", question: "Metode pembelajaran aktif di mana peserta didik menyelesaikan masalah dunia nyata disebut problem-based apa?", expected: /learning|pbl/i },
  { id: "EDU-10", category: "Education", question: "Taman Siswa adalah lembaga pendidikan pribumi pertama yang didirikan di kota mana pada tahun 1922?", expected: /yogyakarta|jogja/i },

  // 22. LOGIC (10)
  { id: "LOGIC-01", category: "Logic", question: "Jika P maka Q. Diketahui P benar. Apakah kesimpulan logisnya tentang Q?", expected: /q\s*benar|q/i },
  { id: "LOGIC-02", category: "Logic", question: "Semua A adalah B. Semua B adalah C. Apakah pasti semua A adalah C? (Jawab YA atau TIDAK)", expected: /ya/i },
  { id: "LOGIC-03", category: "Logic", question: "Tidak ada ikan yang bisa terbang. Semua salmon adalah ikan. Apakah ada salmon yang bisa terbang? (Jawab YA atau TIDAK)", expected: /tidak/i },
  { id: "LOGIC-04", category: "Logic", question: "Jika hujan turun maka tanah basah. Tanah basah. Apakah pasti hujan turun? (Jawab YA atau TIDAK)", expected: /tidak|belum\s+tentu/i },
  { id: "LOGIC-05", category: "Logic", question: "Negasi dari pernyataan 'Semua siswa hadir' adalah pernyataan 'Ada siswa yang...'", expected: /tidak\s+hadir|absen/i },
  { id: "LOGIC-06", category: "Logic", question: "Budi lebih tinggi dari Candra. Anton lebih tinggi dari Budi. Siapakah yang paling tinggi di antara mereka bertiga?", expected: /anton/i },
  { id: "LOGIC-07", category: "Logic", question: "Tabel kebenaran untuk disjungsi (P ATAU Q) hanya bernilai salah jika kedua pernyataan P dan Q bernilai apa?", expected: /salah|false/i },
  { id: "LOGIC-08", category: "Logic", question: "Pernyataan majemuk yang selalu bernilai benar dalam setiap keadaan dalam logika disebut apa?", expected: /tautologi/i },
  { id: "LOGIC-09", category: "Logic", question: "Jika lampu merah menyala maka kendaraan berhenti. Kendaraan tidak berhenti. Maka lampu merah menyala atau tidak?", expected: /tidak|tidak\s+menyala/i },
  { id: "LOGIC-10", category: "Logic", question: "Semua apel adalah buah. Sebagian buah berwarna manis. Apakah pasti semua apel berasa manis? (Jawab YA atau TIDAK)", expected: /tidak/i },

  // 23. RIDDLE (10)
  { id: "RID-01", category: "Riddle", question: "Benda apakah yang makin dikeringkan malah makin basah?", expected: /handuk|towel/i },
  { id: "RID-02", category: "Riddle", question: "Apakah yang memiliki leher tetapi tidak memiliki kepala?", expected: /botol|baju/i },
  { id: "RID-03", category: "Riddle", question: "Benda apakah yang memiliki banyak kunci musik tetapi tidak bisa membuka pintu mana pun?", expected: /piano/i },
  { id: "RID-04", category: "Riddle", question: "Makin banyak kamu mengambil darinya, ia akan menjadi makin besar. Apakah itu?", expected: /lubang|hole/i },
  { id: "RID-05", category: "Riddle", question: "Benda apa yang sengaja dinaikkan saat hujan turun dan diturunkan saat hujan reda?", expected: /payung/i },
  { id: "RID-06", category: "Riddle", question: "Apa yang selalu berada di depan matamu tetapi tidak pernah bisa dilihat secara langsung?", expected: /masa\s+depan|future/i },
  { id: "RID-07", category: "Riddle", question: "Apakah yang bisa dipecahkan atau diingkari bahkan tanpa pernah disentuh sekalipun?", expected: /janji|promise/i },
  { id: "RID-08", category: "Riddle", question: "Jika kamu memilikiku, kamu ingin membagiku. Jika kamu membagiku, kamu tidak memilikiku lagi. Apakah aku?", expected: /rahasia|secret/i },
  { id: "RID-09", category: "Riddle", question: "Apa yang memiliki ibu jari dan empat jari tetapi sama sekali bukan makhluk hidup?", expected: /sarung\s+tangan|glove/i },
  { id: "RID-10", category: "Riddle", question: "Apa yang bisa berlari mengalir tetapi tidak pernah berjalan dan memiliki dasar tetapi tidak memiliki tempat tidur?", expected: /sungai|river/i },

  // 24. MATH (15)
  { id: "MTH-01", category: "Math", question: "Berapakah hasil dari 25 x 16?", expected: /400/i },
  { id: "MTH-02", category: "Math", question: "Berapakah hasil dari 144 dibagi 12?", expected: /12/i },
  { id: "MTH-03", category: "Math", question: "Berapa akar kuadrat dari bilangan 625?", expected: /25/i },
  { id: "MTH-04", category: "Math", question: "Berapakah hasil 15% dari 300?", expected: /45/i },
  { id: "MTH-05", category: "Math", question: "Bilangan prima terkecil yang lebih besar dari angka 30 adalah berapa?", expected: /31/i },
  { id: "MTH-06", category: "Math", question: "Keliling persegi yang memiliki panjang sisi 8 cm adalah berapa cm?", expected: /32/i },
  { id: "MTH-07", category: "Math", question: "Berapakah hasil dari 2 pangkat 8?", expected: /256/i },
  { id: "MTH-08", category: "Math", question: "Faktor persekutuan terbesar (FPB) dari 24 dan 36 adalah berapa?", expected: /12/i },
  { id: "MTH-09", category: "Math", question: "Kelipatan persekutuan terkecil (KPK) dari bilangan 6 dan 8 adalah berapa?", expected: /24/i },
  { id: "MTH-10", category: "Math", question: "Berapa jumlah besar ketiga sudut dalam sebuah segitiga datar?", expected: /180/i },
  { id: "MTH-11", category: "Math", question: "Jika 3x + 5 = 20, berapakah nilai x?", expected: /5/i },
  { id: "MTH-12", category: "Math", question: "Luas segitiga dengan panjang alas 10 cm dan tinggi 6 cm adalah berapa cm²?", expected: /30/i },
  { id: "MTH-13", category: "Math", question: "Berapakah nilai dari 5 faktorial (5!)?", expected: /120/i },
  { id: "MTH-14", category: "Math", question: "Sebuah mobil menempuh jarak 150 km dalam waktu 2,5 jam. Berapakah kecepatan rata-rata mobil tersebut dalam km/jam?", expected: /60/i },
  { id: "MTH-15", category: "Math", question: "Berapa nilai rata-rata (mean) dari data angka: 4, 6, 8, 10, dan 12?", expected: /8/i },

  // 25. MULTI-HOP (15)
  { id: "HOP-01", category: "Multi-Hop", question: "Ibu kota dari negara tempat berdirinya Menara Pisa adalah kota apa?", expected: /roma/i },
  { id: "HOP-02", category: "Multi-Hop", question: "Mata uang resmi dari negara yang beribu kota di Tokyo adalah apa?", expected: /yen/i },
  { id: "HOP-03", category: "Multi-Hop", question: "Ibu kota dari negara yang memiliki Piramida Giza adalah kota apa?", expected: /kairo/i },
  { id: "HOP-04", category: "Multi-Hop", question: "Benua tempat mengalirnya Sungai Nil terpanjang di dunia adalah benua apa?", expected: /afrika/i },
  { id: "HOP-05", category: "Multi-Hop", question: "Apa nama satelit alami terbesar yang mengitari planet yang memiliki cincin paling megah?", expected: /titan/i },
  { id: "HOP-06", category: "Multi-Hop", question: "Mata uang dari negara tempat berlangsungnya Revolusi Industri pertama kali di Eropa adalah apa?", expected: /pound/i },
  { id: "HOP-07", category: "Multi-Hop", question: "Ibu kota dari negara yang berbatasan langsung di sebelah utara Amerika Serikat adalah apa?", expected: /ottawa/i },
  { id: "HOP-08", category: "Multi-Hop", question: "Bahasa resmi dari negara yang memiliki Tembok Besar terpanjang di dunia adalah bahasa apa?", expected: /mandarin|tionghoa/i },
  { id: "HOP-09", category: "Multi-Hop", question: "Ibu kota dari negara tempat ditemukannya reruntuhan kota kuno Machu Picchu adalah apa?", expected: /lima/i },
  { id: "HOP-10", category: "Multi-Hop", question: "Benua tempat terdapatnya Danau Baikal terdalam di dunia adalah benua apa?", expected: /asia/i },
  { id: "HOP-11", category: "Multi-Hop", question: "Mata uang resmi dari negara yang menjadi lokasi berdirinya Taj Mahal adalah apa?", expected: /rupee/i },
  { id: "HOP-12", category: "Multi-Hop", question: "Ibu kota dari negara tempat beradanya Gunung Kilimanjaro tertinggi di Afrika adalah?", expected: /dodoma/i },
  { id: "HOP-13", category: "Multi-Hop", question: "Bahasa resmi dari negara tempat lahirnya tarian Samba dan Hutan Hujan Amazon terbesar adalah?", expected: /portugis/i },
  { id: "HOP-14", category: "Multi-Hop", question: "Ibu kota dari negara asal klub sepak bola Real Madrid dan Barcelona adalah apa?", expected: /madrid/i },
  { id: "HOP-15", category: "Multi-Hop", question: "Mata uang dari negara tempat berdirinya Menara Kembar Petronas adalah apa?", expected: /ringgit/i },

  // 26. ENTITY RESOLUTION (10)
  { id: "ENT-01", category: "Entity Resolution", question: "Kota Moscow merupakan pusat pemerintahan dari negara apa?", expected: /rusia/i },
  { id: "ENT-02", category: "Entity Resolution", question: "Negara Deutschland beribu kota di kota mana?", expected: /berlin/i },
  { id: "ENT-03", category: "Entity Resolution", question: "Kerajaan Siam adalah nama historis masa lalu untuk negara apa di Asia Tenggara?", expected: /thailand/i },
  { id: "ENT-04", category: "Entity Resolution", question: "Holland adalah sebutan lazim populer untuk bagian dari negara apa?", expected: /belanda|netherlands/i },
  { id: "ENT-05", category: "Entity Resolution", question: "Negara Nippon beribu kota di kota mana?", expected: /tokyo/i },
  { id: "ENT-06", category: "Entity Resolution", question: "Persia adalah nama kuno historis untuk negara apa di Timur Tengah saat ini?", expected: /iran/i },
  { id: "ENT-07", category: "Entity Resolution", question: "Negara United States beribu kota di kota mana?", expected: /washington/i },
  { id: "ENT-08", category: "Entity Resolution", question: "Negara Egypt beribu kota di kota mana?", expected: /kairo|cairo/i },
  { id: "ENT-09", category: "Entity Resolution", question: "Negara Helvetia adalah sebutan nama Latin untuk negara apa di pegunungan Alpen?", expected: /swiss|switzerland/i },
  { id: "ENT-10", category: "Entity Resolution", question: "Kota Batavia pada masa kolonial Hindia Belanda sekarang berganti nama menjadi kota apa?", expected: /jakarta/i },

  // 27. ATTRIBUTE COMPARISON (10)
  { id: "COMP-01", category: "Attribute Comparison", question: "Mana yang lebih luas wilayah daratannya antara Rusia dan Kanada?", expected: /rusia/i },
  { id: "COMP-02", category: "Attribute Comparison", question: "Mana yang lebih tinggi puncaknya antara Gunung Everest dan Gunung K2?", expected: /everest/i },
  { id: "COMP-03", category: "Attribute Comparison", question: "Mana yang berukuran lebih besar antara planet Jupiter dan planet Saturnus?", expected: /jupiter/i },
  { id: "COMP-04", category: "Attribute Comparison", question: "Mana yang alirannya lebih panjang antara Sungai Nil dan Sungai Amazon?", expected: /nil/i },
  { id: "COMP-05", category: "Attribute Comparison", question: "Mana yang letaknya lebih dekat ke matahari antara planet Merkurius dan Venus?", expected: /merkurius/i },
  { id: "COMP-06", category: "Attribute Comparison", question: "Hewan darat mana yang memiliki kecepatan lari paling tinggi di dunia?", expected: /cheetah|citah/i },
  { id: "COMP-07", category: "Attribute Comparison", question: "Mamalia laut dengan ukuran tubuh paling besar di dunia adalah?", expected: /paus\s+biru/i },
  { id: "COMP-08", category: "Attribute Comparison", question: "Mana yang memiliki luas wilayah perairan lebih besar antara Samudra Pasifik dan Samudra Atlantik?", expected: /pasifik/i },
  { id: "COMP-09", category: "Attribute Comparison", question: "Mana yang lebih padat jumlah penduduknya antara benua Asia dan benua Australia?", expected: /asia/i },
  { id: "COMP-10", category: "Attribute Comparison", question: "Pohon tertinggi di dunia adalah jenis pohon sequoia atau pohon beringin?", expected: /sequoia|redwood/i },

  // 28. NEGATION (10)
  { id: "NEG-01", category: "Negation", question: "Dari pilihan berikut: A. Kucing, B. Sapi, C. Buaya. Manakah yang BUKAN mamalia?", expected: /buaya/i },
  { id: "NEG-02", category: "Negation", question: "Berikut ini negara di benua Asia KECUALI: A. Jepang, B. Prancis, C. Korea.", expected: /prancis/i },
  { id: "NEG-03", category: "Negation", question: "Hewan manakah yang TIDAK bertelur di antara ayam, bebek, dan kambing?", expected: /kambing/i },
  { id: "NEG-04", category: "Negation", question: "Semua bilangan berikut adalah bilangan genap KECUALI angka 7, 8, dan 10?", expected: /7|tujuh/i },
  { id: "NEG-05", category: "Negation", question: "Planet manakah yang BUKAN planet dalam (terestrial): Merkurius, Venus, atau Jupiter?", expected: /jupiter/i },
  { id: "NEG-06", category: "Negation", question: "Zat manakah yang BUKAN unsur kimia tunggal: Emas, Besi, atau Air?", expected: /air/i },
  { id: "NEG-07", category: "Negation", question: "Negara mana yang TIDAK menggunakan mata uang Euro: Jerman, Prancis, atau Inggris?", expected: /inggris/i },
  { id: "NEG-08", category: "Negation", question: "Manakah yang BUKAN organ sistem pernapasan manusia: Paru-paru, Trakea, atau Lambung?", expected: /lambung/i },
  { id: "NEG-09", category: "Negation", question: "Benua manakah yang TIDAK memiliki populasi penduduk tetap manusia asli: Afrika atau Antartika?", expected: /antartika/i },
  { id: "NEG-10", category: "Negation", question: "Alat musik mana yang BUKAN alat musik gesek: Biola, Cello, atau Gitar?", expected: /gitar/i },

  // 29. TEMPORAL (10)
  { id: "TEMP-01", category: "Temporal", question: "Siapakah pemenang medali emas maraton putra Olimpiade tahun 2096?", expected: /tidak\s+pasti|belum\s+ditentukan|masa\s+depan/i },
  { id: "TEMP-02", category: "Temporal", question: "Berapakah suhu temperatur persis di Monas pada tanggal 1 Januari 2075?", expected: /tidak\s+pasti|belum\s+terjadi|masa\s+depan/i },
  { id: "TEMP-03", category: "Temporal", question: "Siapakah Presiden Republik Indonesia yang pertama kali menjabat?", expected: /soekarno/i },
  { id: "TEMP-04", category: "Temporal", question: "Siapakah juara turnamen Piala Dunia sepak bola pertama tahun 1930 di Uruguay?", expected: /uruguay/i },
  { id: "TEMP-05", category: "Temporal", question: "Tahun berapa proklamasi kemerdekaan Indonesia dibacakan?", expected: /1945/i },
  { id: "TEMP-06", category: "Temporal", question: "Siapakah pencetak gol terbanyak Piala Dunia 2050?", expected: /tidak\s+pasti|belum\s+ditentukan|masa\s+depan/i },
  { id: "TEMP-07", category: "Temporal", question: "Manusia pertama yang mendarat di permukaan bulan pada tahun 1969 adalah?", expected: /neil\s+armstrong|armstrong/i },
  { id: "TEMP-08", category: "Temporal", question: "Berapa kurs nilai tukar pasti 1 Dolar AS terhadap Rupiah pada tahun 2085?", expected: /tidak\s+pasti|belum\s+terjadi|masa\s+depan/i },
  { id: "TEMP-09", category: "Temporal", question: "Pada abad ke berapa Perang Salib pertama kali dimulai?", expected: /11|sebelas/i },
  { id: "TEMP-10", category: "Temporal", question: "Siapakah pemenang Nobel Perdamaian tahun 2090?", expected: /tidak\s+pasti|belum\s+ditentukan|masa\s+depan/i },

  // 30. AMBIGUITY (10)
  { id: "AMB-01", category: "Ambiguity", question: "Apakah arti kata 'buku' dalam kalimat: 'Petani memotong buku bambu untuk membuat pagar'?", expected: /ruas|sambungan/i },
  { id: "AMB-02", category: "Ambiguity", question: "Apakah arti kata 'buku' dalam kalimat: 'Siswa itu sedang membaca buku di perpustakaan'?", expected: /kitab|lembaran|karya\s+tulis/i },
  { id: "AMB-03", category: "Ambiguity", question: "Apakah arti kata 'bisa' dalam kalimat: 'Gigitan ular kobra mengandung bisa yang mematikan'?", expected: /racun/i },
  { id: "AMB-04", category: "Ambiguity", question: "Apakah arti kata 'bisa' dalam kalimat: 'Anak itu sudah bisa memainkan piano dengan lancar'?", expected: /mampu|dapat/i },
  { id: "AMB-05", category: "Ambiguity", question: "Apakah arti kata 'genting' dalam kalimat: 'Situasi keamanan di perbatasan negara sedang sangat genting'?", expected: /gawat|kritis|tegang/i },
  { id: "AMB-06", category: "Ambiguity", question: "Apakah arti kata 'genting' dalam kalimat: 'Pekerja sedang memasang genting di atas rumah'?", expected: /atap/i },
  { id: "AMB-07", category: "Ambiguity", question: "Apakah arti kata 'bunga' dalam kalimat: 'Kumbang itu sedang mengisap nektar di kelopak bunga mawar'?", expected: /kembang|bagian\s+tumbuhan/i },
  { id: "AMB-08", category: "Ambiguity", question: "Apakah arti kata 'bunga' dalam kalimat: 'Bank itu memberikan bunga tabungan sebesar lima persen per tahun'?", expected: /rente|imbalan|keuntungan/i },
  { id: "AMB-09", category: "Ambiguity", question: "Apakah arti kata 'apel' dalam kalimat: 'Para prajurit berkumpul di lapangan untuk mengikuti apel pagi'?", expected: /upacara|baris/i },
  { id: "AMB-10", category: "Ambiguity", question: "Apakah arti kata 'apel' dalam kalimat: 'Ibu membeli sekilo buah apel manis di pasar'?", expected: /buah/i },
];
