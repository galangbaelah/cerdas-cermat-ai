export interface AppChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const APP_VERSION_NUMBER = '1.4.64';
export const APP_VERSION = `v${APP_VERSION_NUMBER}`;
export const APP_RELEASE_DATE = '1 Januari 2027';

export const APP_CHANGELOG: AppChangelogEntry[] = [
  {
    version: 'v1.4.64',
    date: '1 Januari 2027',
    title: 'Pilihan Ganda Lebih Akurat dan Konsisten',
    highlights: [
      'Pencocokan jawaban membedakan tanda minus, persen, pecahan, dan pangkat. Jika beberapa pilihan sama-sama cocok, mesin lokal menahan jawaban.',
      'Huruf pada nama seperti Vitamin B. tidak lagi memotong isi pilihan.',
      'Browser dan server memakai aturan yang sama untuk mencocokkan hasil hitungan dengan pilihan, termasuk konversi satuan.',
      'Mesin penalaran memakai ulang indeks nama dan alias untuk mempercepat pencarian.',
    ],
  },
  {
    version: 'v1.4.63',
    date: '1 Januari 2027',
    title: 'Jawaban Benar Tidak Dirusak Lagi',
    highlights: [
      'Pilihan ganda yang memuat kata seperti "ia" atau "tersebut" tidak lagi ditolak dengan "konteks belum cukup"; soalnya diteruskan ke AI.',
      'Jawaban AI yang memang salah satu pilihan tidak lagi dibuang atau diganti oleh aturan untuk soal isian.',
      'Kata yang sudah benar, seperti "rumah tangga", "korban", dan "pasir", tidak lagi diubah menjadi kata lain.',
      'Aturan fakta terbaru kini mengenali tahun 2027 ke atas.',
    ],
  },
  {
    version: 'v1.4.62',
    date: '29 Desember 2026',
    title: 'Angka di Soal Tidak Selalu Hitungan',
    highlights: [
      'Soal yang hanya menyebut pecahan, skala, atau skor, seperti "Siapa yang mengusulkan 2/3 anggota MPR harus hadir?", tidak lagi dijawab dengan angkanya.',
      'Pada pilihan ganda, hasil hitungan yang tidak ada di pilihannya tidak lagi dipakai sebagai jawaban.',
      'Jawaban pilihan ganda yang benar tidak lagi ditolak hanya karena tidak memuat angka.',
    ],
  },
  {
    version: 'v1.4.61',
    date: '29 Desember 2026',
    title: 'Fakta Terbaru Selalu Dicari Dulu',
    highlights: [
      'Soal yang jawabannya bisa berganti, seperti "Siapa CEO Apple?" atau "Siapa pelatih timnas Indonesia?", kini dicari di web walaupun soalnya tidak menyebut "saat ini".',
      '"Siapa Paus saat ini?" kembali terjawab. Sebelumnya jawaban benar dibuang karena dikira ikan paus.',
      'Perdana Menteri Inggris dan Ketua Komisi Yudisial diperbarui.',
    ],
  },
  {
    version: 'v1.4.60',
    date: '29 Desember 2026',
    title: 'Uji Coba Pengenal Soal Sama',
    highlights: [
      'Server mulai belajar mengenali soal yang sama walaupun kalimatnya berbeda. Masih uji coba di latar belakang, jawaban belum berubah.',
    ],
  },
  {
    version: 'v1.4.59',
    date: '28 Desember 2026',
    title: 'Gerbang Dua-Slot & Urutan Mandiri',
    highlights: [
      'Soal dua pertanyaan sekaligus (termasuk huruf kecil) tidak lagi dijawab setengah oleh jalur lokal di server maupun browser.',
      'Pertanyaan mandiri ber-urutan seperti "Bilangan prima ke-25 apa?" tidak lagi diubah menjadi riwayat presiden, dan angka urutan seperti ke-25 tidak lagi salah cocok ke ke-2.',
    ],
  },
  {
    version: 'v1.4.58',
    date: '27 Desember 2026',
    title: 'Koreksi Soal Hitungan Tidak Tertukar',
    highlights: [
      'Koreksi untuk "12 + 4" tidak lagi muncul di "12 - 4", dan menyimpan yang satu tidak menghapus yang lain.',
      'Koreksi untuk soal "siapa" tidak lagi muncul di soal "berapa".',
    ],
  },
  {
    version: 'v1.4.57',
    date: '27 Desember 2026',
    title: 'Jawaban Salah Tidak Diingat Lagi',
    highlights: [
      'Soal yang ditandai "Salah?" langsung dihapus dari ingatan server dan browser, tanpa mengganggu soal lain.',
      'Soal dengan subjek dan objek terbalik tidak lagi memakai jawaban yang sama.',
      'Jawaban AI yang tidak tertulis di sumber web hanya diingat 30 menit, bukan 14 hari.',
    ],
  },
  {
    version: 'v1.4.56',
    date: '27 Desember 2026',
    title: 'Tombol & Teks Lebih Mudah Dibaca',
    highlights: [
      'Teks tombol kuning kini gelap sehingga terbaca jelas. Pesan error di tema terang juga lebih tegas.',
      'Warna latar pesan error, titik status, dan mode aktif yang selama ini tidak muncul kini tampil.',
      'Label "BENAR" pada pilihan ganda diganti "DIPILIH", karena itu pilihan AI dan belum tentu benar.',
      'Jawaban panjang mengecil di layar laptop pendek agar tombol Salin tetap terlihat.',
      'Tombol Mode Mini dan menu samping lebih besar. Judul di ponsel tidak lagi menabrak tombol mode.',
    ],
  },
  {
    version: 'v1.4.55',
    date: '27 Desember 2026',
    title: 'Tampilan Lebih Ringkas',
    highlights: [
      'Verify DeepSeek dan DeepSeek Only disembunyikan karena hanya alat uji. Verify yang pernah dinyalakan otomatis mati.',
      'Untuk pengujian, buka aplikasi dengan ?verify=1 atau ?deepseekOnly=1 di alamatnya.',
      'Latihan Bel yang tidak pernah tampil dihapus dari kode.',
    ],
  },
  {
    version: 'v1.4.54',
    date: '27 Desember 2026',
    title: 'Auto-Baca Tidak Melewatkan Soal',
    highlights: [
      'Soal yang disalin tepat setelah jawaban keluar kini tetap terbaca. Sebelumnya diabaikan selama 2 detik.',
      'Auto-Baca tidak lagi mengirim soal saat aplikasi masih terkunci PIN.',
    ],
  },
  {
    version: 'v1.4.53',
    date: '27 Desember 2026',
    title: 'Antrean Soal & Log Lomba',
    highlights: [
      'Soal atau gambar yang ditempel saat soal lain masih diproses kini masuk antrean dan dijawab berurutan, tidak lagi hilang.',
      'Teks yang diketik saat menunggu jawaban tidak lagi terhapus.',
      'Tab Log Lomba di panel Diagnostik mencatat hasil, mesin, dan waktu tiap soal di browser ini saja; bisa diunduh atau dihapus.',
    ],
  },
  {
    version: 'v1.4.52',
    date: '27 Desember 2026',
    title: 'Groq Dulu & Kuota Lebih Hemat',
    highlights: [
      'Soal umum yang lolos dari solver lokal kini dijawab Groq dulu; DeepSeek menjadi cadangan otomatis bila Groq gagal atau kena limit.',
      'Pencarian web hanya dipakai untuk fakta terbaru dan nama yang tidak dikenal, sehingga soal umum lebih cepat.',
      'Konteks pencarian dikirim sekali saja dan dipilih kalimat paling relevan, jadi kuota token per soal lebih hemat.',
    ],
  },
  {
    version: 'v1.4.51',
    date: '27 Desember 2026',
    title: 'Harga Hari Ini Lebih Segar & DeepSeek Lebih Tahan Kosong',
    highlights: [
      'Harga emas, kurs, dan cuaca hari ini kini dicari dari sumber terbaru, dan kurs yang dikutip persis dari sumber tidak lagi ditolak.',
      'Bila DeepSeek membalas kosong dan Groq tidak siap, soal dicoba ulang sekali dalam batas waktu yang sama.',
      'Soal kereta melintasi jembatan atau terowongan kini memakai panjang kereta ditambah panjang jembatan.',
    ],
  },
  {
    version: 'v1.4.50',
    date: '27 Desember 2026',
    title: 'Bahasa Inggris Seragam, Opsi Meta & Tab Latensi',
    highlights: [
      'Soal negasi yang memuat opsi seperti "Semua benar" atau "A dan B" tidak lagi dijawab dengan opsi itu; soal diteruskan ke AI.',
      'Kata kerja V1-V3, bentuk jamak, perbandingan, antonim, sinonim, dan Simple Present kini dijawab lokal oleh solver yang sama di browser dan server.',
      'Panel Diagnostik punya tab Latensi (p50/p95 per jalur), dan format salin baru "Angka" menyalin 80 dari "80 km" atau "Rp 80".',
    ],
  },
  {
    version: 'v1.4.49',
    date: '27 Desember 2026',
    title: 'Satu Inti Matematika & Korpus Uji Baku',
    highlights: [
      'Untung/rugi, bunga, perbandingan, skala, kecepatan, deret, dan geometri dasar kini dihitung oleh satu inti yang sama di browser dan server.',
      'Memperbaiki harga beli dari harga jual, hasil bunga majemuk "menjadi berapa", waktu tempuh jam + menit, dan perbandingan yang sebelumnya terbaca sebagai pembagian.',
      'Soal negasi kategori seperti "Manakah yang bukan planet?" kini bisa dijawab offline di browser bila tepat satu opsi terbukti di luar kategori.',
    ],
  },
  {
    version: 'v1.4.48',
    date: '27 Desember 2026',
    title: 'Pilihan Ganda Varian Nama, Pelukis & Gas Atmosfer',
    highlights: [
      'Soal pilihan ganda kini mengenali varian nama sah (Thomas Edison = Thomas Alva Edison) dan tetap abstain bila lebih dari satu opsi cocok.',
      'Menambah fakta bersumber resmi: pelukis karya terkenal (laman museum) dan gas utama atmosfer Bumi, Mars, dan Venus (NASA).',
      'Bank soal lokal yang gagal dimuat dicoba lagi otomatis, dan soal tetap diteruskan ke server tanpa perlu memuat ulang halaman.',
    ],
  },
  {
    version: 'v1.4.47',
    date: '27 Desember 2026',
    title: 'Keamanan Berkas PIN, Naik-lalu-Diskon & Pecahan Berantai',
    highlights: [
      'Berkas privat server (.data, .env, .git, server/data) tidak lagi bisa diunduh lewat URL, dan npm start otomatis berjalan dalam mode produksi.',
      'Soal harga naik lalu diskon (atau sebaliknya) mengikuti arah tiap persen; sebelumnya semua persen dihitung sebagai diskon.',
      'Pecahan berantai seperti 2/3 dari 3/4 dari 80 dihitung penuh, bukan mengembalikan pecahan pertama.',
    ],
  },
  {
    version: 'v1.4.46',
    date: '26 Desember 2026',
    title: 'Akurasi FactBank: FIRST_OFFICE_HOLDER, Eliminasi Negasi MCQ & Verifikator Benar/Salah',
    highlights: [
      'Menambahkan fakta statis bersumber FIRST_OFFICE_HOLDER (Presiden Republik Indonesia = Soekarno, Presiden Amerika Serikat = George Washington) dengan ekstraksi peran+negara yang membedakan Presiden dari Wakil Presiden serta tetap menjaga Target Gate dan milestone IKN.',
      'Menambahkan eliminasi negasi MCQ umum berbasis FactBank (INVENTOR_FACTS dll.) dengan pencocokan nama tokoh aman dan abstain otomatis bila opsi ambigu atau tanpa opsi.',
      'Menambahkan verifikator pernyataan Benar/Salah umum berbasis FactBank/KnowledgeGraph di browser dan server (cocok -> Benar, bertentangan -> Salah, entitas luar FactBank tetap eskalasi) serta mencegah semanticVerifier menimpa jawaban boolean/multi-slot AI.',
    ],
  },
  {
    version: 'v1.4.45',
    date: '26 Desember 2026',
    title: 'Perbaikan Audit & Tes 50 Soal: B/S, English Quick, Diskon, KG Override & Grounding',
    highlights: [
      'Menyelesaikan bug soal Benar/Salah yang sebelumnya mengembalikan nama entitas dari FactBank, false-positive Target Gate pada soal diskon matematika, serta pola "(V2)/(V3)" dan MCQ Simple Present di English Quick Solver.',
      'Memperbaiki prioritas Knowledge Graph (approved > built-in > pack), memperketat heuristik multi-entitas pada kalimat "antara X dan Y", menyisihkan reserve budget Groq, mengaktifkan early-return Serper AnswerBox, serta membuka fallback darurat Gemini saat provider sebelumnya gagal/timeout.',
      'Menambah cakupan lokal FPB+KPK gabungan, soal cerita umur rasio, sinonim/antonim KBBI ("akurat", "ekspor"/"impor"), serta merapikan prompt, .env.example, label changelog, dan tipe tema.',
    ],
  },
  {
    version: 'v1.4.44',
    date: '26 Desember 2026',
    title: 'Arsitektur 5 Pilar Google-Speed & FactBank 0 ms Browser',
    highlights: [
      '1.498+ FactBank bersumber kini berjalan 0 ms langsung di browser & offline PWA dengan indeks O(1), ditambah Knowledge Graph Store server yang mendukung pack Wikidata Indonesia dan kurasi 1-klik.',
      'Search-First Grounding paralel (Serper/Tavily + Wikipedia ID/EN), Mode Kilat (Jawaban Inti Dulu), 4-Pipe Zero-Steal Router, privasi log 100% bebas soal/jawaban, serta pemangkasan precache PWA -76%.',
    ],
  },
  {
    version: 'v1.4.43',
    date: '25 Desember 2026',
    title: 'Hedging dimatikan, deadline eksternal 6 detik',
    highlights: [
      'Hedging Groq paralel dimatikan secara default sesudah benchmark v1.4.42 runtuh (36/70, ERROR 31); urutan kembali DeepSeek dulu lalu Groq fallback berurutan, prioritas DeepSeek AUTO tidak berubah.',
      'Deadline panggilan eksternal utama dilonggarkan ke 6 detik agar ekor jawaban benar tidak terpotong. Validator jawaban eksternal dan gerbang tetap aktif.',
    ],
  },
  {
    version: 'v1.4.42',
    date: '25 Desember 2026',
    title: 'Hedged fallback Groq + validator jawaban eksternal',
    highlights: [
      'Groq mulai paralel sesudah 2.400ms bila DeepSeek belum menjawab; jawaban pertama yang lolos validator menang dan yang kalah dibatalkan, memotong klaster fallback 5,2 detik tanpa mengubah prioritas DeepSeek AUTO. Rollback CERDAS_HEDGE_MS=0.',
      'Jawaban DeepSeek/Groq divalidasi deterministik: soal dua slot tidak boleh dijawab satu slot, jawaban temporal basi yang bertentangan dengan fact bank ditolak/eskalasi. Circuit breaker provider tetap aktif.',
    ],
  },
  {
    version: 'v1.4.41',
    date: '25 Desember 2026',
    title: 'Provenance bank legacy + trap/riddle satu sumber',
    highlights: [
      'Bank legacy tanpa provenance per fakta kini terdaftar jujur (sumber tidak dikarang, confidence dibatasi 90) dan klaim temporal saat ini/terbaru dari bank itu abstain/eskalasi sampai dimigrasi ke fact bank bersumber.',
      'Trap detector client/server disatukan ke shared (banner jumlah gross/kodi kini benar di kedua sisi) dan KNOWN_RIDDLES jadi satu sumber bersama. Routing DeepSeek V4 Flash AUTO, tampilan, dan PIN tidak diubah.',
    ],
  },
  {
    version: 'v1.4.38',
    date: '25 Desember 2026',
    title: 'Migrasi legacy berisiko: fallback tanpa expiry dihapus',
    highlights: [
      'Fallback legacy presiden/wakil presiden/PM Inggris dan versi terbaru Windows tanpa tanggal kedaluwarsa dihapus; pejabat sekarang hanya dari bank bertanggal bersumber, soal terbaru tanpa record bertanggal dieskalasi.',
      'Juara terbaru kini punya batas sah per seri: registry basi (mis. Liga Champions 2023/24) abstain, sedangkan juara bertahun eksplisit tetap dijawab historis. Setiap event wajib sumber.',
      'Substring presiden/wapres saat ini di bank umum dihapus, parser membaca siapakah/wapres/kini/juara terbaru sebagai target temporal berisiko. Routing DeepSeek V4 Flash AUTO, tampilan, dan PIN tidak diubah.',
    ],
  },
  {
    version: 'v1.4.37',
    date: '25 Desember 2026',
    title: 'Fondasi kontrak solver dan gerbang fail-closed',
    highlights: [
      'Kontrak solver wajib target/polaritas/kuantor/abstain/evidence dan registry engine eksplisit; gerbang client+server fail-closed tanpa bypass nama model, parser membaca kuantor dan polaritas predikat.',
      'Fact bank bersumber dinilai sebelum cache server, hit cache parafrase dinilai dari pertanyaan sekarang, dan cache browser hanya disimpan sesudah verify atau melewati ambang confidence.',
      'Routing DeepSeek V4 Flash AUTO, isi fact bank, tampilan, dan PIN tidak diubah. Coverage lokal bisa turun sementara karena soal longgar dieskalasi.',
    ],
  },
  {
    version: 'v1.4.35',
    date: '25 Desember 2026',
    title: 'Pagar boolean faktual konteks premis dan koreksi tahun Perang Padri',
    highlights: [
      'Boolean faktual lokal (taksonomi paus/hiu/kelelawar/penguin/laba-laba dan ibu kota) abstain pada konteks premis, kuantor partikular ("tidak semua", "sebagian"), dan pertanyaan ternegasi; taksonomi hanya dijawab bila target kelasnya eksplisit. Konteks premis dinilai sebelum boolean faktual.',
      'Perang Padri berakhir dibetulkan 1837 menjadi 1838; tahun Tuanku Imam Bonjol ditangkap/Benteng Bonjol jatuh 1837 dibedakan sebagai target tersendiri.',
      'Routing DeepSeek V4 Flash AUTO, fact bank, tampilan, dan PIN tidak diubah.',
    ],
  },
  {
    version: 'v1.4.34',
    date: '25 Desember 2026',
    title: 'Guard bentuk jawaban boolean silogisme premis',
    highlights: [
      'Soal premis target predikat ("bisa apa", "kesimpulan apa"), kuantor partikular ("tidak semua", "sebagian"), dan pertanyaan ternegasi tidak lagi dijawab YA polos oleh solver lokal; bentuk boolean eksplisit ("apakah...?") tetap dijawab menurut premis.',
      'Gerbang wajib jawaban lokal client+server menolak jawaban YA/TIDAK/BENAR/SALAH untuk pertanyaan non-boolean dan mengeskalasikannya; cache jawaban salah bentuk dibersihkan.',
      'Routing DeepSeek V4 Flash AUTO, fact bank, tampilan, dan PIN tidak diubah.',
    ],
  },
  {
    version: 'v1.4.33',
    date: '25 Desember 2026',
    title: 'Rombak tampilan Panggung Tengah Plus',
    highlights: [
      'Identitas My Sugarbloom diganti: bentuk Panggung Tengah Plus dengan soal di atas, strip konteks sebelumnya, jawaban raksasa selalu di tengah, chip follow-up kontekstual, titik soal terakhir, drawer riwayat overlay, popover mode, dan input di bawah; anatomi mobile dan desktop sama.',
      'Tema utama Obsidian dengan Kertas sebagai alternatif; jawaban pendek mobile diperbesar, drawer dan popover tidak lagi kepotong atau menutup jawaban, teks streaming dibungkus di tengah.',
      'Mesin jawaban, routing DeepSeek V4 Flash AUTO, fact bank, parser target, gerbang wajib, dan PIN tidak diubah.',
    ],
  },
  {
    version: 'v1.4.32',
    date: '24 Desember 2026',
    title: 'Perluasan fact bank semua kategori layak, batch 5',
    highlights: [
      'Fact bank naik dari 1151 menjadi 1498 fakta bersumber: kata baku dan sinonim/antonim tambahan, negara tersisa dan benuanya, kelas hewan, tahun peristiwa dunia, dan penemu tambahan.',
      'Routing DeepSeek V4 Flash AUTO dan tampilan tidak diubah.',
    ],
  },
  {
    version: 'v1.4.30',
    date: '24 Desember 2026',
    title: 'Perluasan fact bank semua kategori layak, batch 4',
    highlights: [
      'Fact bank naik dari 911 menjadi 1151 fakta bersumber: tabel periodik lengkap 118 unsur dua arah, urutan planet, geografi dunia, jumlah pemain dan induk organisasi olahraga, gamelan, frasa daerah, dan landmark tambahan.',
      'Routing DeepSeek V4 Flash AUTO dan tampilan tidak diubah.',
    ],
  },
  {
    version: 'v1.4.29',
    date: '24 Desember 2026',
    title: 'Perluasan fact bank semua kategori layak, batch 3',
    highlights: [
      'Fact bank naik dari 525 menjadi 911 fakta bersumber: kota/kabupaten Indonesia ke provinsi, negara tambahan dan benua, unsur kimia tambahan, golongan hewan berdasarkan makanan, dan fungsi bagian tumbuhan.',
      'Negara transkontinental dan ibu kota yang dipersengketakan abstain ke jalur lama.',
      'Routing DeepSeek V4 Flash AUTO dan tampilan tidak diubah.',
    ],
  },
  {
    version: 'v1.4.28',
    date: '24 Desember 2026',
    title: 'Perluasan fact bank semua kategori layak, batch 2',
    highlights: [
      'Fact bank naik dari 317 menjadi 525 fakta bersumber: lagu wajib dan penciptanya, penulis novel, sila Pancasila, hari besar nasional, pendiri kerajaan, tahun peristiwa, rumus kimia, lapisan atmosfer, planet dan satelit, kata baku, sinonim/antonim, peribahasa, dan makanan khas daerah.',
      'Relasi parser baru menjaga arah pertanyaan; pendiri yang dipersengketakan dan satelit planet tanpa satelit alami abstain ke jalur lama.',
      'Routing DeepSeek V4 Flash AUTO dan tampilan tidak diubah.',
    ],
  },
  {
    version: 'v1.4.27',
    date: '24 Desember 2026',
    title: 'Perluasan fact bank semua kategori layak, batch 1',
    highlights: [
      'Fact bank naik dari 67 menjadi 317 fakta bersumber: 38 provinsi Indonesia, 27 negara tambahan, penemu, alat musik dan budaya daerah, unsur kimia dua arah, satuan SI, dan geografi sungai/gunung/danau berprovinsi tunggal.',
      'Relasi baru parser target: penemu, asal alat musik, rumah adat/tarian/senjata daerah, simbol unsur dua arah, satuan SI, dan lokasi provinsi; arah relasi yang tertukar abstain ke jalur lama.',
      'Fakta lintas provinsi/negara dan bahasa resmi de facto sengaja tidak dimasukkan agar tidak menjadi kepastian palsu. Routing DeepSeek V4 Flash AUTO dan tampilan tidak diubah.',
    ],
  },
  {
    version: 'v1.4.26',
    date: '24 Desember 2026',
    title: 'Perluasan fact bank: organel/organ dan negara',
    highlights: [
      'Kategori organel/organ baru: 20 fakta fungsi dua arah yang dipisah relasinya (clue fungsi menuju organel/organ, dan organel/organ menuju fungsinya) dari NCBI Bookshelf, NHLBI, dan NIDDK, agar organel dan organ tidak tertukar.',
      'Kategori negara baru: 24 fakta ibu kota, mata uang, dan bahasa resmi 8 negara dari Britannica, berstatus current dengan tanggal kedaluwarsa verifikasi ulang.',
      'Fact bank total 67 fakta dan tetap hanya menjawab bila parser target yakin, relasi/pemilik cocok persis, tidak negasi, belum kedaluwarsa, dan pilihan memuat jawaban; selain itu abstain ke jalur lama. Routing DeepSeek V4 Flash AUTO dan tampilan tidak diubah.',
    ],
  },
  {
    version: 'v1.4.25',
    date: '24 Desember 2026',
    title: 'Perluasan fact bank: kerajaan historis dan landmark donor/lokasi',
    highlights: [
      'Fact bank kerajaan/polity historis Indonesia diperluas dari 5 menjadi 12 fakta ibu kota bersumber (BRIN, Kemdikbud, pemerintah daerah, dan Wikipedia yang ditandai bila belum ada sumber lebih baik).',
      'Kategori landmark baru: 11 fakta pemberi/penerima hadiah, negara lokasi, dan dinasti landmark terkenal dari NPS, UNESCO, dan Britannica, agar relasi donor, penerima, dan lokasi tidak tertukar.',
      'Fact bank tetap hanya menjawab bila parser target yakin dan relasi/pemiliknya cocok persis; negasi, temporal, pilihan tanpa jawaban, dan entitas tak dikenal abstain ke jalur lama. Routing DeepSeek V4 Flash AUTO dan tampilan tidak diubah.',
    ],
  },
  {
    version: 'v1.4.24',
    date: '24 Desember 2026',
    title: 'Arsitektur tahap 2: fact bank terstruktur pilot kerajaan historis',
    highlights: [
      'Fact bank pilot satu kategori: ibu kota kerajaan/polity historis Indonesia sebagai data entitas+relasi dengan sumber, tanggal verifikasi, dan confidence.',
      'Fact bank hanya menjawab bila parser target yakin, entitas cocok persis, relasi pemiliknya entitas itu sendiri, dan fakta belum kedaluwarsa; selain itu abstain ke jalur lama.',
      'Parser target kini mengenali bentuk beribu kota/bermata uang/berbahasa resmi dan follow-up kerajaan itu; routing DeepSeek V4 Flash AUTO dan tampilan tidak diubah.',
    ],
  },
  {
    version: 'v1.4.23',
    date: '24 Desember 2026',
    title: 'Arsitektur tahap 1: parser target tunggal shadow mode',
    highlights: [
      'Parser target bersama mengenali entitas, relasi, tipe jawaban, negasi, temporal, pilihan, dan ambiguitas untuk kelas donor/penerima, possessive, pH/pOH, turunan, organel/organ, dan dinasti.',
      'Parser berjalan shadow di server: hanya metadata agregat relasi/engine/confidence/latensi yang dicatat, tanpa isi soal atau jawaban, dan jawaban jalur lama tidak diubah.',
      'Versi aplikasi dan cache mesin client/server dinaikkan sinkron; routing DeepSeek V4 Flash AUTO dan tampilan tidak diubah.',
    ],
  },
  {
    version: 'v1.4.22',
    date: '24 Desember 2026',
    title: 'Pencegahan false-positive lokal: pH, pemberi hadiah, atribut possessive',
    highlights: [
      'Soal pH/pOH konsentrasi tidak lagi dijawab pecahan pangkat oleh solver browser; spesies H+/OH- telanjang dihitung solver kimia server, sedangkan koefisien, penyangga, suhu selain 25°C, dan target konsentrasi tetap dieskalasi.',
      'Pertanyaan pemberi hadiah mengenali target donor meski frasa penerima memisahkan kata hadiah dan dari; donor tak dikenal abstain, bukan menjawab lokasi landmark.',
      'Atribut possessive ibu kota/mata uang/bahasa resmi entitas bukan negara tidak lagi meminjam atribut negara modern tempatnya berada tanpa bingkai negara yang eksplisit.',
    ],
  },
  {
    version: 'v1.4.21',
    date: '24 Desember 2026',
    title: 'Solver lokal turunan, pH/pOH, dan organel ATP',
    highlights: [
      'Turunan polinomial kini dihitung deterministik lokal dan dievaluasi pada titik yang ditanya; bentuk di luar polinomial tetap dieskalasi.',
      'Konversi pH/pOH mengenali nilai yang diketahui dan target yang ditanya tanpa bergantung posisi kata berapa, dan abstain pada suhu selain 25°C.',
      'Organel pembentukan ATP dikenali sebagai Mitokondria, sedangkan konteks fotosintesis tetap Kloroplas.',
    ],
  },
  {
    version: 'v1.4.20',
    date: '24 Desember 2026',
    title: 'Data cache runtime keluar dari repo dan contoh model diperbarui',
    highlights: [
      'Cache jawaban hasil belajar kini murni data runtime lokal dan tidak lagi ikut ter-commit ke repo.',
      'Contoh konfigurasi BangunWeb diselaraskan ke deepseek-v4-flash, model cepat yang memang menjadi prioritas mode AUTO.',
      'Versi aplikasi dan cache mesin client/server dinaikkan sinkron agar jawaban cache lama tidak disajikan lagi.',
    ],
  },
  {
    version: 'v1.4.19',
    date: '21 Desember 2026',
    title: 'Ketepatan target pH, gamelan, pemberi hadiah, dan gas ozon',
    highlights: [
      'Soal pH/pOH kini dihitung eksak dari pangkat 10 atau pH+pOH=14 dan menolak pecahan konsentrasi mentah seperti 1/10000.',
      'Instrumen gamelan dibedakan berdasarkan ciri bentuk, bahan, resonator, dan cara main; soal ambigu dieskalasi ke DeepSeek.',
      'Pertanyaan pemberi hadiah memprioritaskan relasi pemberi (mis. Patung Liberty dari Prancis) dan tidak jatuh ke lokasi/penerima; pertanyaan gas dibedakan dari lapisan atmosfer.',
    ],
  },
  {
    version: 'v1.4.18',
    date: '21 Desember 2026',
    title: 'Ketepatan jawaban lokal untuk dinasti dan organel',
    highlights: [
      'Pertanyaan tentang dinasti atau wangsa mengutamakan penguasa yang diminta meski soal menyebut lokasi.',
      'Jawaban lokal membedakan organel dari organ, termasuk pada soal pilihan ganda.',
      'Aplikasi dan server mengabaikan jawaban yang tersimpan pada versi mesin sebelumnya.',
    ],
  },
  {
    version: 'v1.4.17',
    date: '18 Desember 2026',
    title: 'Perbaikan Akar Fresh26: Target Akar Kuadrat, Permutasi Jabatan & Kapolri Temporal',
    highlights: [
      'Soal akar positif/negatif persamaan kuadrat kini menyaring akar sesuai target (tidak lagi headline dua akar); akar terbesar/terkecil tetap.',
      'Susunan ketua-wakil dan jabatan berurutan lain dihitung lokal sebagai permutasi P(n,k); pemilihan tanpa jabatan tidak ditebak sebagai permutasi.',
      'Fakta Kapolri bertanggal terkunci tes: Suyudi Ario Seto sejak 1 Oktober 2026, sebelumnya Listyo Sigit Prabowo; tema My Sugarbloom pengguna tidak diubah.',
    ],
  },
  {
    version: 'v1.4.12',
    date: '18 Desember 2026',
    title: 'Perbaikan Akar Uji Live P0: Tangki Kosong, Kalor Delta, Status IKN & Target Bunga',
    highlights: [
      'Soal tangki kosong dengan debit bocor kini dijawab lokal deterministik termasuk bocor sama/lebih besar dari isi (tidak pernah penuh); kalor bentuk perubahan suhu (naik/turun sekian derajat) dihitung Q=m·c·ΔT lokal.',
      'Pertanyaan status ibu kota baru yang resmi menggantikan Jakarta dijawab Belum ada dari milestone bertanggal, tidak lagi tertukar ibu kota provinsi Kalimantan Timur.',
      'Target bunga dibedakan dari total tabungan: berapa bunga dijawab besar bunganya, berapa total tetap jumlah akhir; tema My Sugarbloom pengguna tidak diubah.',
    ],
  },
  {
    version: 'v1.4.8',
    date: '17 Desember 2026',
    title: 'Perbaikan Akar Fresh21: Kuadrat, Energi, Vitamin & Headline Tahun',
    highlights: [
      'Persamaan kuadrat diselesaikan deterministik (akar terbesar/terkecil, jumlah dan hasil kali akar); solver linear tidak lagi membaca ekor kuadrat atau parameter g = 10 sebagai persamaan.',
      'Energi potensial dan kinetik dihitung lokal dari massa, ketinggian, dan kecepatan; soal kekurangan vitamin menjawab target yang ditanyakan (nama vitamin vs penyakit).',
      'Headline tidak pasti yang penjelasannya menyebut satu tahun konkret untuk soal tahun berapa kini mempromosikan tahun itu; tema My Sugarbloom pengguna tidak diubah.',
    ],
  },
  {
    version: 'v1.4.7',
    date: '17 Desember 2026',
    title: 'Optimasi Kecepatan Pipeline Lokal',
    highlights: [
      'Kandidat entitas dihitung sekali saat server menyala (bukan dibangun ulang tiap soal), Levenshtein dua baris, dan warm-up solver lokal saat boot agar soal pertama tidak membayar biaya cold start.',
      'Debounce prefetch dipangkas 950ms menjadi 300ms agar jawaban spekulatif siap lebih cepat saat pengguna berhenti mengetik.',
      'Perilaku dan akurasi jawaban tidak berubah; tema My Sugarbloom pengguna tidak diubah.',
    ],
  },
  {
    version: 'v1.4.6',
    date: '17 Desember 2026',
    title: 'Bank Timeline Sejarah: Tahun Berdiri/Bubar Organisasi & Peristiwa',
    highlights: [
      'Tahun berdiri/bubar organisasi kolonial, negara, organisasi internasional, kerajaan Nusantara, dan peristiwa besar dijawab lokal deterministik, tidak lagi lolos ke AI eksternal yang bisa menukar digit tahun.',
      'Solver timeline juga menjawab durasi dan abad, membedakan target berdiri vs bubar dan mulai vs berakhir; entitas ambigu, negasi, dan di luar bank dieskalasi, bukan ditebak.',
      'Tema My Sugarbloom pengguna tidak diubah.',
    ],
  },
  {
    version: 'v1.4.5',
    date: '17 Desember 2026',
    title: 'Target Entitas Anatomi, Tetangga per Pulau & Rata-rata Tambah Data',
    highlights: [
      'Pembuluh darah dibedakan dari ruang jantung: arteri/vena/kapiler mengikuti arah aliran yang ditanyakan, bilik kiri hanya untuk soal ruang/pompa jantung.',
      'Negara berbatasan darat Indonesia mengikuti kualifikasi pulau (Kalimantan, Timor, Papua), tidak jatuh ke tetangga generik.',
      'Rata-rata tambah satu data dihitung lokal tertimbang eksak desimal, bukan pembulatan kasar eksternal.',
      'Tema My Sugarbloom pengguna tidak diubah.',
    ],
  },
  {
    version: 'v1.4.4',
    date: '17 Desember 2026',
    title: 'Gate Kelengkapan Soal Matematika, Satuan Target & Kuantor Silogisme',
    highlights: [
      'Solver lokal tidak lagi menjawab langkah pertama pada soal dua langkah: peluang gabungan dadu+koin, rata-rata sisa/gabungan, dan luas sama menuju lebar/panjang dihitung penuh atau ditolak untuk eskalasi.',
      'Bunga majemuk dihitung majemuk dan target jumlah akhir dibedakan dari besar bunga; satuan jawaban mengikuti besaran yang ditanyakan (cm, bukan cm²).',
      'Silogisme membedakan kuantor kesimpulan: pasti sebagian (Darii) valid YA, pasti semua dari premis sebagian tetap jebakan TIDAK.',
      'Tema My Sugarbloom pengguna tidak diubah.',
    ],
  },
  {
    version: 'v1.4.3',
    date: '15 Desember 2026',
    title: 'Akurasi Target Multi-Hop, Pejabat Bertanggal, Ledger Token & Poles Tema My Sugarbloom',
    highlights: [
      'Gerbang tipe jawaban (answer-type gate) diperketat di jalur lokal maupun AI eksternal agar entitas perantara tidak tertukar target (mis. Bandar Lampung -> Lampung, Bratislava -> Bahasa Slovakia, Zagreb -> Bahasa Kroasia).',
      'Bank pejabat negara bertanggal dan pencarian web langsung wajib sebelum mengembalikan TIDAK PASTI pada soal "sedang menjabat", serta pembaruan bank pendiri kerajaan Nusantara.',
      'Audit dan rekonsiliasi token BangunWeb mencatat seluruh panggilan (termasuk retry, abort, streaming, dan gpt-6-luna-search) di bawah requestId yang sama, tersedia lewat endpoint /api/bangunweb/ledger (tanpa menyimpan teks soal/jawaban) dan tampil di panel Saldo Token serta kartu jawaban.',
      'Tema kustom My Sugarbloom dipertahankan; glow radial di belakang logo dibersihkan, lantai tipografi 12px ditegakkan, kontras teks pink/muted dinaikkan (>=4,5:1), target sentuh utama >=44px, dan tata letak mobile 390px dirapikan tanpa overflow horizontal.',
    ],
  },
  {
    version: 'v1.4.2',
    date: '15 Desember 2026',
    title: 'UI Refit Menyeluruh: Elegan Zinc-950',
    highlights: [
      'Seluruh area (PIN, header, sidebar, layar kosong, kartu jawaban, composer, chip, dropdown, status, riwayat, panel saldo, Mode Mini, Bank Soal, Kalkulator, panel error) disatukan ke token warna zinc-950/amber/emerald; hex lama di komponen repo dibersihkan.',
      'Whitespace lebih lega, hierarki tipografi lebih halus, border zinc tipis konsisten, bayangan dilembutkan dan glow emerald layar PIN dibuang; lantai teks 12px di semua area.',
      'Layout, identitas, komponen, perilaku input/sidebar/mode, dan logika mesin tidak berubah (UI Refit, bukan redesign).',
    ],
  },
  {
    version: 'v1.4.1',
    date: '15 Desember 2026',
    title: 'UI Refit: Tema Zinc-950, Aksen Amber/Emerald',
    highlights: [
      'Tema disamakan ke dark zinc-950 dengan permukaan zinc selaras; emerald tetap aksen jawaban/aksi utama, amber untuk peringatan/highlight sekunder yang sudah ada.',
      'Teks kecil 10-11px yang dibaca pengguna dinaikkan ke 12px dan tombol sekunder diperbesar target sentuhnya minimal 44px.',
      'Layout, identitas, komponen, dan logika mesin tidak berubah (UI Refit, bukan redesign).',
    ],
  },
  {
    version: 'v1.4.0',
    date: '15 Desember 2026',
    title: 'UI Tahap B (P1): Token Warna, Reduced Motion, Streaming Stabil',
    highlights: [
      'Warna UI kini token semantik CSS variables (--bg, --surface, --text, --muted, --accent, --warn, --danger) dengan nilai identik; abu yang drift disatukan dan sisa bayangan cyan layar PIN dibuang.',
      'Hormati prefers-reduced-motion, ukuran jawaban streaming disamakan dengan final agar tidak melompat, dan composer menghormati safe-area ponsel ber-notch.',
      'Dropdown mode dan chip preset kini punya aria-expanded/aria-pressed; bobot font mono yang tak dipakai dipangkas. Logika mesin tidak berubah.',
    ],
  },
  {
    version: 'v1.3.9',
    date: '15 Desember 2026',
    title: 'Aksesibilitas P0: Metadata Terbaca, Fokus Terlihat, Target Sentuh',
    highlights: [
      'Metadata engine/token diperbesar dan diterangkan (kontras di atas 4,5:1) agar terbaca sekilas saat lomba.',
      'Jawaban terbaru diumumkan screen reader (aria-live) dan fokus keyboard kini terlihat ring emerald di semua tombol/input.',
      'Tombol aksi jawaban dan ikon header diperbesar target sentuhnya (minimal 44px) dan tidak lagi redup permanen di layar sentuh. Logika mesin tidak berubah.',
    ],
  },
  {
    version: 'v1.3.8',
    date: '15 Desember 2026',
    title: 'Rombak UI Minimalis Fokus Jawaban',
    highlights: [
      'Jawaban terbaru tampil sebagai kartu besar kontras tinggi (teks jauh lebih besar, aksen emerald) agar terbaca sekilas saat lomba; jawaban lama lebih kecil dan tenang.',
      'Metadata engine/token dan tombol aksi sekunder diperkecil serta ditenangkan; gelembung soal lebih ringkas; header lebih ramping dengan pemilih mode berbentuk pill.',
      'Layar PIN disatukan aksennya ke emerald aplikasi; latar lebih gelap, layout memakai 100dvh dan aman di mobile. Semua fungsi, mode, dan toggle tetap sama; logika mesin tidak berubah.',
    ],
  },
  {
    version: 'v1.3.7',
    date: '15 Desember 2026',
    title: 'Health Versi, Cache Header, Bank Luas Negara',
    highlights: [
      '/api/health kini memuat version + cacheVersion non-sensitif dengan Cache-Control no-store, jadi pipeline bisa memverifikasi build live tanpa menebak dari bundle.',
      'Header cache production: aset ber-hash immutable satu tahun, index.html no-store agar publish baru langsung terbaca.',
      'Bank luas negara umum + solver perbandingan luas biner lokal (Argentina vs Kazakhstan kini dijawab lokal dengan benar, gate kandidat tetap berlaku).',
    ],
  },
  {
    version: 'v1.3.6',
    date: '15 Desember 2026',
    title: 'DeepSeek V4 Flash Jadi Prioritas di Atas Groq',
    highlights: [
      'Model DeepSeek diganti dari deepseek-v4.1-flash ke deepseek-v4-flash berdasarkan tes 50 soal acak: 50/50 benar, rata-rata 1,91 detik/soal, 940 token (v4.1: 49/50, 2,47 detik, 3.019 token).',
      'Routing AUTO kini DeepSeek dulu untuk soal eksternal (faktual, pilihan ganda, tebak-tebakan); Groq menjadi fallback bila DeepSeek gagal/timeout, Gemini tetap terakhir. Timeout DeepSeek soal sederhana dibatasi 3,5 detik agar fallback cepat.',
      'Label engine menampilkan DEEPSEEK V4 FLASH secara jujur di semua jalur termasuk duel dan verify.',
    ],
  },
  {
    version: 'v1.3.4',
    date: '15 Desember 2026',
    title: 'Target Soal, Jabatan & Rantai Negara yang Sama',
    highlights: [
      'Hewan berkantung terbesar yang masih hidup kini dijawab lokal Kanguru Merah untuk variasi kualifier temporal (masih/hingga kini); lingkup pernah hidup/punah dieskalasi agar tidak menjawab juara yang masih hidup untuk rekor sepanjang masa.',
      'Pola ibu kota negara bermata uang/berbahasa resmi apa dijawab mata uang/bahasanya (Oslo -> Krone Norwegia, Budapest -> Bahasa Hungaria); validator menolak nama negara telanjang untuk target mata uang dan mengubahnya untuk target bahasa.',
      'Wakil presiden tidak lagi tertukar presiden: target wakil/wapres dijawab wakilnya, target presiden tetap presidennya.',
      'Soal tahun manusia pertama menginjak planet/bulan lain (Europa, Titan, Mars) dijawab TIDAK PASTI lokal; fakta satelit terbesar dan pendaratan Bulan Bumi tetap dijawab normal.',
      'Follow-up negara yang sama terikat negara terakhir yang dibahas (rantai kota -> wilayah/county -> puncak -> ketinggian utuh lokal), dan jangkar berpindah benar saat negara berganti.',
      'Mamalia bertelur disaring ciri pembedanya: berparuh bebek -> Platipus, berduri landak -> Echidna, tanpa ciri -> daftar kelompok monotremata.',
      'Mode baru LOKAL KETAT: hanya solver deterministik dan bank fakta terkurasi berkeyakinan penuh yang menjawab; bila ragu tampil TIDAK PASTI tanpa eskalasi ke Groq/DeepSeek. Mode AUTO tetap seperti sebelumnya.',
      'Verify selektif: bila setting Verify menyala, jawaban eskalasi Groq/DeepSeek diverifikasi satu kali oleh AI lain plus validator kelas target; soal lokal tidak memicu verify, dan perbedaan yang tak terputuskan menjadi TIDAK PASTI.',
    ],
  },
  {
    version: 'v1.3.3',
    date: '15 Desember 2026',
    title: 'Kelas Target Hewan, Puncak per Benua, Bahasa & Wilayah',
    highlights: [
      'Superlatif hewan kini menyaring kelas targetnya: hewan berkantung terbesar dijawab Kanguru Merah (bukan Paus Biru), primata/karnivora/herbivora/amfibi dijawab kelasnya, dan kelas tak dikenal diteruskan ke AI.',
      'Puncak tertinggi semua benua dijawab lokal (Amerika Utara Denali, Asia Everest, Oseania Puncak Jaya, Antarktika Vinson) untuk redaksi gunung maupun puncak; validator tidak lagi mengira lingkup benua/provinsi sebagai negara.',
      'Bahasa resmi negara beribu kota X dijawab bahasanya (Warsawa -> Bahasa Polandia) lewat rantai ibu kota -> negara -> bahasa; jawaban nama negara untuk target bahasa/wilayah/mata uang ditolak validator.',
      'Solver kota -> wilayah diperluas ke region Afrika dan ibu kota lain (Dodoma -> Wilayah Dodoma); rantai follow-up Tanzania utuh lokal sampai tinggi Kilimanjaro.',
    ],
  },
  {
    version: 'v1.3.2',
    date: '15 Desember 2026',
    title: 'Rantai Follow-up Utuh, Puncak Provinsi & Target Danau',
    highlights: [
      'Rantai follow-up tidak lagi putus di ibu kota yang belum ada di bank: tipe jawaban disimpulkan dari kata tanya soal sebelumnya, jadi "kota tersebut" merujuk ibu kota terakhir dan "negara tersebut" negara yang sedang dibahas, bukan sebutan negara lama.',
      'Solver wilayah kini mengenal target departemen (kota -> departemen/provinsi/wilayah) dengan bank ibu kota dunia yang lebih umum; kota tak dikenal tetap diteruskan ke AI.',
      'Gunung tertinggi per provinsi dijawab lokal sesuai lingkupnya (mis. Nusa Tenggara Timur, Kalimantan Barat, Sulawesi Utara) tanpa dibajak puncak dunia/pulau; lingkup pulau tetap dijawab puncak pulaunya.',
      'Danau terbesar per benua dijawab nama danaunya: kandidat perbandingan disaring menurut kelas target dan validator menolak jawaban berupa benua/lingkup soal.',
    ],
  },
  {
    version: 'v1.3.1',
    date: '14 Desember 2026',
    title: 'Jangkar Rantai Ibu Kota, Cache Sadar Konteks & Bank Geografi',
    highlights: [
      'Jangkar "negara itu" mengikuti rantai ibu kota secara mutlak; sebutan negara di soal perbandingan tidak lagi mencemari follow-up, dan giliran klien yang masih baru tidak tertinggal di posisi lama.',
      'Cache browser tidak lagi menyajikan jawaban follow-up "puncak itu" lintas konteks; pertanyaan bergantung konteks selalu diselesaikan ulang.',
      'Bank lokal ditambah sungai terpanjang per pulau/negara, danau terbesar per benua, gunung tertinggi per provinsi/kepulauan Indonesia, dan danau ke provinsi; lingkup tak dikenal tetap eskalasi.',
    ],
  },
  {
    version: 'v1.2.8',
    date: '14 Desember 2026',
    title: 'Cakupan Lokal: Pola Tahan Variasi Redaksi & Negasi Keanggotaan',
    highlights: [
      'Solver lokal tidak lagi lolos ke AI hanya karena redaksi: sufiks -nya (jaraknya), angka kata (satu kuintal, dua lusin), dan sinonim verba (membawa/mengangkut oksigen) kini dikenali dengan pola struktural yang sama.',
      'Barisan pola kali-tambah (x2+1, x3+1, dst) dan redaksi dilanjutkan/diteruskan dijawab lokal hanya bila seluruh suku cocok persis; pola rusak tetap diteruskan ke AI.',
      'Soal negasi keanggotaan (yang bukan buah/negara Asia/logam: ...) dijawab lokal hanya bila tepat satu opsi di luar kategori dan semua opsi dikenal; opsi ambigu atau tak dikenal tetap eskalasi.',
      'Pendaratan manusia di planet selain Bumi (bukan hanya Mars) dijawab TIDAK PASTI secara lokal; wahana tanpa awak dan Bulan tidak ikut terpengaruh.',
    ],
  },
  {
    version: 'v1.2.6',
    date: '14 Desember 2026',
    title: 'Validator Puncak per Pulau, Jangkar Negara & Tinggi Puncak',
    highlights: [
      'Validator puncak kini menghormati lingkup pulau: gunung tertinggi Pulau Kalimantan (Kinabalu, di sisi Malaysia) tidak lagi ditolak sebagai salah negara.',
      'Jangkar follow-up "negara itu" mengikuti rantai ibu kota yang sedang dibahas dan tidak lagi dicuri sebutan negara di soal perbandingan sebelumnya; ejaan Chili/Chile sama-sama dikenali.',
      'Tinggi puncak terkenal dijawab bank lokal, tidak lagi dikarang AI.',
    ],
  },
  {
    version: 'v1.2.5',
    date: '14 Desember 2026',
    title: 'Solver Lingkaran, Pilihan Ganda Numerik & Konteks Sinonim',
    highlights: [
      'Keliling/luas lingkaran dan pilihan ganda numerik (kelipatan/prima/genap/ganjil) dijawab solver lokal sesuai target; parser ekspresi tidak lagi menjawab pecahan mentah dari soal.',
      'Bank gunung tertinggi per pulau Indonesia dan kerajaan Islam per wilayah menghormati kualifier daerahnya.',
      'Follow-up sinonim ("puncak itu", "sungai itu", "danau itu") merujuk entitas terakhir sejenis, dan target negara dari kota bernama mirip (Kuwait City) dijawab negaranya.',
    ],
  },
  {
    version: 'v1.2.4',
    date: '14 Desember 2026',
    title: 'Sinkronisasi Konteks Client & Target Multi-Hop',
    highlights: [
      'Jawaban instan browser kini menyinkronkan konteks ke server, jadi follow-up ("kota itu", "negara tersebut", "gunung itu") merujuk giliran terakhir, bukan entitas lama.',
      'Bank budaya browser sadar target suku (tari/rumah adat ditanya suku dijawab sukunya), dan soal perbandingan transitif (A lebih tinggi dari B, B lebih tinggi dari C) dijawab solver lokal.',
      'Soal multi-hop menghormati targetnya: presiden negara beribu kota monarki dijawab tidak ada, bahasa resmi negara beribu kota X dijawab bahasanya; banner miskonsepsi hanya muncul bila soal memang jebakan itu.',
    ],
  },
  {
    version: 'v1.2.1',
    date: '14 Desember 2026',
    title: 'Perbaikan Konteks Follow-Up & Matematika Kata Lokal',
    highlights: [
      'Rantai follow-up kini sadar tipe anchor: "kota itu" merujuk kota terakhir (Tokyo), "negara tersebut" negara yang dibahas (Jepang), "gunung itu" gunung terakhir (Fuji); soal mandiri seperti mata uang negara Taj Mahal tidak lagi ditolak context guard.',
      'Solver lokal baru: diskon persen harga, jarak = kecepatan x waktu, keliling/luas persegi panjang, pekerja berbanding terbalik (termasuk angka kata), dan bilangan berurutan; parsing daftar bilangan ", dan" tidak lagi menghilangkan angka terakhir.',
      'Soal budaya yang menanyakan suku kini dijawab sukunya (Tari Saman -> Suku Gayo), dan banner miskonsepsi hanya muncul bila topiknya benar-benar terkait soal.',
    ],
  },
  {
    version: 'v1.2.0',
    date: '14 Desember 2026',
    title: 'Mesin Penjawab Lebih Cepat & Pintar (Solver Lokal Baru)',
    highlights: [
      'Solver deterministik baru 0 ms: konversi satuan lengkap (panjang/massa/volume/luas/waktu/suhu/lusin-windu-abad), debit-volume, waktu tempuh, harga awal persen terbalik, perbandingan jumlah/selisih, skala peta segala arah, harga satuan, faktor bilangan, hari/tanggal, dan pola bilangan.',
      'Bank pengetahuan lokal diperluas: ibu kota & mata uang 60+ negara tambahan, fungsi organ tubuh, dan superlatif berperingkat (tertinggi kedua, terluas kedua, dsb). Perbaikan nama mirip: ibu kota Papua Nugini kini Port Moresby, bukan Jayapura.',
      'Validator target jawaban menolak jawaban lokal yang tipenya tidak menjawab kata tanya (mis. rasio untuk jarak peta) agar naik ke AI; soal superlatif berperingkat dan multi-hop benua diarahkan ke DeepSeek bila tidak terjawab lokal.',
    ],
  },
  {
    version: 'v1.1.0',
    date: '14 Desember 2026',
    title: 'Audit Keamanan, Hemat Token & Keandalan',
    highlights: [
      'Secret hanya dibaca dari environment proses sendiri; prefetch saat mengetik kini hanya untuk soal lengkap agar tidak boros token.',
      'Rate limit endpoint AI, batas ukuran body/gambar, validasi mode dan panjang pertanyaan, serta flag simulasi dimatikan di production.',
      'Timeout Gemini kini benar-benar membatalkan panggilan, sesi per tab agar konteks tidak tercampur, dan kunci cache gambar meng-hash gambar penuh.',
    ],
  },
  {
    version: 'v1.0.9',
    date: '6 Desember 2026',
    title: 'Percepatan 0 ms Soal Matematika & Pilihan Ganda',
    highlights: [
      'Menambahkan solver instan 0 ms di browser untuk bangun datar (persegi, persegi panjang, segitiga, jajar genjang, belah ketupat, layang-layang, trapesium), teorema Pythagoras, statistika dasar (rata-rata, median, modus, jangkauan), serta kalimat akar/pangkat berbahasa Indonesia.',
      'Mengaktifkan pencocokan otomatis 0 ms untuk soal matematika pilihan ganda (A/B/C/D) yang tunggal dan bebas jebakan/negasi dengan validasi satuan yang ketat.',
      'Mempercepat jalur lokal matematika server agar langsung mengeksekusi perhitungan deterministik tanpa menunggu penelusuran graf pengetahuan, serta mengoptimalkan routing soal hitung singkat ke jalur kilat.',
    ],
  },
  {
    version: 'v1.0.8',
    date: '4 Desember 2026',
    title: 'Percepatan Mesin Jawab, Cache Persisten & Ekstraksi Web Kilat',
    highlights: [
      'Menambahkan cache belajar persisten di server (tahan restart) serta memperbesar memori cache browser hingga 600 entri / 7 hari agar soal berulang terjawab dalam ~0-1 ms.',
      'Memperluas speculative prefetch saat mengetik atau menempel soal dari Discord (termasuk tanpa tanda tanya) sehingga jawaban sering sudah siap sebelum Enter ditekan.',
      'Merutekan soal faktual langsung ke Groq (~0,3 detik) dan mempercepat tebak-tebakan hasil pencarian web memakai ringkasan Tavily + ekstraksi kilat serta pemangkasan batas token.',
    ],
  },
  {
    version: 'v1.0.7',
    date: '4 Desember 2026',
    title: 'Pencarian Web Live untuk Tebak-Tebakan di Luar Bank Lokal',
    highlights: [
      'Soal tebak-tebakan/plesetan yang belum ada di Bank Lokal (226+ entri) kini otomatis dicarikan di internet/web secara real-time sebelum dijawab oleh DeepSeek V4 Flash.',
      'Berjalan di Mode Auto, Mode DeepSeek Only, maupun Mode Adu 2 AI, lengkap dengan tautan "Referensi Web" dan cache otomatis 24 jam (0 ms bila soal berulang).',
      'Penyetelan khusus prompt Tebak-Tebakan pada DeepSeek V4 Flash agar memprioritaskan punchline plesetan dibanding jawaban kaku/buku teks.',
    ],
  },
  {
    version: 'v1.0.6',
    date: '4 Desember 2026',
    title: 'Bank Lokal 226+ Tebak-Tebakan, Plesetan & Jebakan Logika 0 ms',
    highlights: [
      'Menambahkan 226 entri bank lokal permanen (plus 4 solver dinamis) untuk teka-teki klasik, jebakan logika, plesetan hewan/makanan/kota, dan soal receh Discord agar terjawab instan 0 ms.',
      'Terintegrasi otomatis pada solver browser 0 ms maupun mesin teka-teki server lengkap dengan pengaman soal fakta literal & pencocokan opsi pilihan ganda (A/B/C/D).',
      'Teruji langsung terhadap DeepSeek V4 Flash pada seluruh 226 soal bank lokal untuk menjaga keakuratan jawaban.',
    ],
  },
  {
    version: 'v1.0.5',
    date: '3 Desember 2026',
    title: 'Mode Adu 2 AI Paralel (Groq vs DeepSeek Anti-Salah)',
    highlights: [
      'Tombol baru "Adu 2 AI" di Konsol Utama dan Mode Mini / Pop-out Discord.',
      'Menjalankan Groq dan DeepSeek V4 Flash secara bersamaan dalam 1 kali kirim: jika keduanya kompak, jawaban otomatis disalin dengan status 2 AI Sepakat.',
      'Jika berbeda pendapat, juri ke-3 mengecek dan aplikasi menampilkan 2 kartu kandidat berdampingan dengan tombol 1-klik "Pilih & Salin" sebelum kamu mengirim ke chat Discord.',
    ],
  },
  {
    version: 'v1.0.4',
    date: '3 Desember 2026',
    title: 'Kalkulator Rumus Lomba 0 ms Tanpa Ketik Kalimat',
    highlights: [
      'Tab baru "Rumus" di menu atas: cukup masukkan angka langsung tanpa perlu mengetik kalimat soal.',
      'Mencakup 8 kategori langganan lomba: Pekerja & Waktu (termasuk Pekerja Tambahan & Ternak), Kecepatan/Jarak/Berpapasan/Menyusul, Diskon/Untung-Rugi/Bunga/Bruto-Netto-Tara, FPB & KPK, Suhu & Satuan (termasuk Lusin/Kodi/Gross/Rim & Windu/Abad), Skala & Rasio, Bangun Datar/Ruang/Pythagoras, serta Barisan & Deret.',
      'Tombol 1-klik "Salin Hasil" mengikuti format pilihanmu dan "Uji di Konsol" untuk langsung menguji variasi kalimatnya.',
    ],
  },
  {
    version: 'v1.0.3',
    date: '3 Desember 2026',
    title: 'Ketepatan Baca Soal, Target Pertanyaan & Satuan Jawaban',
    highlights: [
      'Perbaikan soal perbandingan berbalik nilai & senilai (pekerja/hari, ternak/persediaan, harga satuan) agar langsung terjawab 0ms tepat sesuai pertanyaan (mis. ditanya "berapa hari" dijawab "6 hari", bukan "144 jam").',
      'Pengaman satuan & fokus pertanyaan otomatis (Target-Question & Requested-Unit Guard) di solver lokal maupun semua mesin AI (Groq, DeepSeek, Gemini) untuk mengonversi otomatis jika satuan jawaban tidak sesuai dengan yang ditanyakan.',
      'Peningkatan akurasi aljabar linear sederhana serta kalkulator skala/kecepatan/bangun ruang agar hanya memakai satuan yang diminta pada klausa pertanyaan.',
    ],
  },
  {
    version: 'v1.0.2',
    date: '3 Desember 2026',
    title: 'Percepatan 0ms Soal Persentase, Anti-Hang Clipboard & Vision',
    highlights: [
      'Jawaban instan 0ms untuk semua variasi kalimat soal persentase dan pecahan (termasuk kalimat tanya "itu berapa?", "adalah?", maupun sisipan kutipan seperti "dia jawab 25% dari 800 adalah?").',
      'Jalur matematika lokal tetap aktif 0ms meskipun sedang memilih mode Soal Gambar (tanpa lampiran gambar) atau Tebak-tebakan.',
      'Pembaruan model Gemini Vision & fallback ke gemini-flash-lite-latest dan gemini-3.5-flash-lite agar jauh lebih cepat dan tidak timeout.',
      'Perlindungan anti-hang pada penyalinan clipboard otomatis di dalam iframe terbatas.',
    ],
  },
  {
    version: 'v1.0.1',
    date: '3 Desember 2026',
    title: 'Perbaikan Akurasi Sosiologi & Sinkronisasi PIN',
    highlights: [
      'Perbaikan jawaban soal Sosiologi tingkatan daya ikat norma sosial (Adat istiadat / Custom sebagai norma berdaya ikat paling kuat, serta Usage sebagai yang paling lemah).',
      'Sinkronisasi otomatis layar kunci PIN jika server baru menyala ulang atau PIN belum terdaftar.',
    ],
  },
  {
    version: 'v1.0.0',
    date: '2 Desember 2026',
    title: 'Rilis Perdana Publikasi & Diagnostik Cepat',
    highlights: [
      'Tombol 1-klik "Salin Error / Masalah ke Chat" pada hasil jawaban, kartu error API, Mode Mini, dan pengaman crash otomatis.',
      'Kunci PIN pribadi pemilik untuk keamanan akses setelah dipublikasikan.',
      'Mode AI terpisah khusus Soal Gambar, Tebak Lirik Lagu, dan Tebak Logo.',
      'Mesin jawab kilat multi-AI dengan Mode Mini mengambang & Always-on-Top Discord.',
    ],
  },
];
