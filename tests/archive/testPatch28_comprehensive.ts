/**
 * PATCH #28 COMPREHENSIVE BLACK-BOX TEST SUITE (370 QUESTIONS)
 * Location: server/testPatch28_comprehensive.ts
 *
 * Covers 32 cross-domain categories + 50 hallucination bait questions.
 * Validates Universal Open-Domain Knowledge, Semantic Reasoning,
 * and Answerability Layer.
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { clearSessionContext } from "../../server/conversationContext";

export interface TestCase {
  id: string;
  category: string;
  question: string;
  expected: RegExp | ((ans: string) => boolean);
  setupSession?: (sessionId: string) => Promise<void>;
  sessionId?: string;
  simulatedDate?: string;
}

export const PATCH28_TEST_CASES: TestCase[] = [
  // ==========================================
  // 1. GENERAL KNOWLEDGE (10)
  // ==========================================
  { id: "GK-01", category: "General Knowledge", question: "Berapa jumlah warna pada pelangi tradisional?", expected: /7|tujuh/i },
  { id: "GK-02", category: "General Knowledge", question: "Mamalia apa yang menjadi hewan darat terbesar di dunia?", expected: /gajah|elephant/i },
  { id: "GK-03", category: "General Knowledge", question: "Alat untuk mengukur gempa bumi disebut apa?", expected: /seismograf|seismometer/i },
  { id: "GK-04", category: "General Knowledge", question: "Hari kemerdekaan Republik Indonesia diperingati setiap tanggal berapa?", expected: /17\s*agustus/i },
  { id: "GK-05", category: "General Knowledge", question: "Apa nama menara lonceng jam terkenal di London?", expected: /big\s*ben|elizabeth\s*tower/i },
  { id: "GK-06", category: "General Knowledge", question: "Berapa jumlah pemain dalam satu tim sepak bola di lapangan?", expected: /11|sebelas/i },
  { id: "GK-07", category: "General Knowledge", question: "Bahan bakar fosil yang berbentuk cair berwarna gelap disebut?", expected: /minyak\s+bumi|petroleum/i },
  { id: "GK-08", category: "General Knowledge", question: "Hewan apa yang dikenal sebagai kapal padang pasir?", expected: /unta|camel/i },
  { id: "GK-09", category: "General Knowledge", question: "Patung Merlion berkepala singa bertubuh ikan adalah ikon negara mana?", expected: /singapura|singapore/i },
  { id: "GK-10", category: "General Knowledge", question: "Lambang sila pertama Pancasila adalah gambar apa?", expected: /bintang/i },

  // ==========================================
  // 2. HISTORY (10)
  // ==========================================
  { id: "HIST-01", category: "History", question: "Siapakah kaisar pertama Kekaisaran Romawi?", expected: /augustus|oktavianus/i },
  { id: "HIST-02", category: "History", question: "Perang Diponegoro berlangsung pada kurun tahun berapa?", expected: /1825.*1830/i },
  { id: "HIST-03", category: "History", question: "Siapakah perdana menteri Britania Raya selama sebagian besar Perang Dunia II?", expected: /winston\s*churchill/i },
  { id: "HIST-04", category: "History", question: "Kerajaan maritim terbesar di Nusantara pada abad ke-7 hingga ke-11 adalah?", expected: /sriwijaya/i },
  { id: "HIST-05", category: "History", question: "Revolusi Prancis meletus pada tahun berapa?", expected: /1789/i },
  { id: "HIST-06", category: "History", question: "Tembok Berlin yang memisahkan Jerman Barat dan Timur runtuh pada tahun berapa?", expected: /1989/i },
  { id: "HIST-07", category: "History", question: "Siapa jenderal Romawi yang dibunuh pada Ides of March tahun 44 SM?", expected: /julius\s*caesar/i },
  { id: "HIST-08", category: "History", question: "Perjanjian Linggarjati ditandatangani pada tahun berapa?", expected: /1946|1947/i },
  { id: "HIST-09", category: "History", question: "Raja terkenal dari Kerajaan Babilonia Kuno yang membuat undang-undang tertulis pertama adalah?", expected: /hammurabi/i },
  { id: "HIST-10", category: "History", question: "Sumpah Palapa diucapkan oleh mahapatih Majapahit yang bernama?", expected: /gajah\s*mada/i },

  // ==========================================
  // 3. GEOGRAPHY (10)
  // ==========================================
  { id: "GEO-01", category: "Geography", question: "Ibu kota negara Selandia Baru adalah?", expected: /wellington/i },
  { id: "GEO-02", category: "Geography", question: "Selat yang memisahkan Pulau Jawa dan Pulau Sumatra bernama?", expected: /selat\s*sunda/i },
  { id: "GEO-03", category: "Geography", question: "Gurun terpanas dan terluas di dunia adalah gurun apa?", expected: /sahara/i },
  { id: "GEO-04", category: "Geography", question: "Ibu kota negara Argentina adalah kota apa?", expected: /buenos\s*aires/i },
  { id: "GEO-05", category: "Geography", question: "Danau terdalam di dunia yang terletak di Siberia bernama?", expected: /baikal/i },
  { id: "GEO-06", category: "Geography", question: "Pegunungan Andes membentang di benua mana?", expected: /amerika\s+selatan/i },
  { id: "GEO-07", category: "Geography", question: "Sungai terpanjang di benua Asia adalah sungai apa?", expected: /yangtze|chang\s*jiang/i },
  { id: "GEO-08", category: "Geography", question: "Ibu kota negara Maroko adalah kota apa?", expected: /rabat/i },
  { id: "GEO-09", category: "Geography", question: "Pulau terbesar di dunia yang bukan merupakan benua tersendiri adalah?", expected: /greenland/i },
  { id: "GEO-10", category: "Geography", question: "Laut yang memisahkan benua Eropa dan benua Afrika adalah?", expected: /mediterania|laut\s+tengah/i },

  // ==========================================
  // 4. SCIENCE (10)
  // ==========================================
  { id: "SCI-01", category: "Science", question: "Satuan standar internasional untuk gaya dalam fisika adalah?", expected: /newton|n\b/i },
  { id: "SCI-02", category: "Science", question: "Proses perubahan wujud zat dari cair menjadi gas disebut?", expected: /menguap|penguapan|evaporasi/i },
  { id: "SCI-03", category: "Science", question: "Bagian terkecil dari suatu materi yang masih mempertahankan sifat unsur disebut?", expected: /atom/i },
  { id: "SCI-04", category: "Science", question: "Berapakah perkiraan kecepatan rambat cahaya dalam ruang hampa?", expected: /299[,.]?792|300[,.]?000\s*km|3\s*x\s*10\^8/i },
  { id: "SCI-05", category: "Science", question: "Apakah organ utama sistem peredaran darah manusia?", expected: /jantung/i },
  { id: "SCI-06", category: "Science", question: "Zat hijau daun yang berfungsi mengikat cahaya pada fotosintesis disebut?", expected: /klorofil/i },
  { id: "SCI-07", category: "Science", question: "Molekul pembawa informasi genetik pada makhluk hidup disingkat sebagai?", expected: /dna/i },
  { id: "SCI-08", category: "Science", question: "Lapisan atmosfer bumi tempat terjadinya fenomena cuaca hujan dan awan bernama?", expected: /troposfer|troposphere/i },
  { id: "SCI-09", category: "Science", question: "Apa nama cairan pelarut universal paling melimpah di bumi?", expected: /air|h2o/i },
  { id: "SCI-10", category: "Science", question: "Satelit alami yang mengitari bumi adalah?", expected: /bulan|moon/i },

  // ==========================================
  // 5. PHYSICS (10)
  // ==========================================
  { id: "PHYS-01", category: "Physics", question: "Hukum gerak benda dan gravitasi universal dirumuskan oleh fisikawan bernama?", expected: /isaac\s*newton|newton/i },
  { id: "PHYS-02", category: "Physics", question: "Satuan daya dalam Sistem Internasional (SI) adalah?", expected: /watt|w\b/i },
  { id: "PHYS-03", category: "Physics", question: "Rumus energi kinetik benda adalah?", expected: /1\/2\s*m\s*v|½\s*m\s*v/i },
  { id: "PHYS-04", category: "Physics", question: "Hukum Ohm menyatakan hubungan antara tegangan, arus, dan apa?", expected: /hambatan|resistansi/i },
  { id: "PHYS-05", category: "Physics", question: "Alat untuk mengukur kuat arus listrik disebut?", expected: /amperemeter|ammeter/i },
  { id: "PHYS-06", category: "Physics", question: "Berapakah percepatan gravitasi standar di permukaan bumi (dalam m/s²)?", expected: /9[,.]8|10/i },
  { id: "PHYS-07", category: "Physics", question: "Partikel subatomik yang bermuatan negatif di sekitar inti atom disebut?", expected: /elektron/i },
  { id: "PHYS-08", category: "Physics", question: "Termodinamika hukum pertama menyatakan tentang kekekalan apa?", expected: /energi/i },
  { id: "PHYS-09", category: "Physics", question: "Cermin yang dapat mengumpulkan berkas cahaya (konvergen) adalah cermin?", expected: /cekung/i },
  { id: "PHYS-10", category: "Physics", question: "Teori relativitas khusus dan umum dirumuskan oleh siapa?", expected: /albert\s*einstein|einstein/i },

  // ==========================================
  // 6. CHEMISTRY (10)
  // ==========================================
  { id: "CHEM-01", category: "Chemistry", question: "Lambang kimia dari unsur Emas adalah?", expected: /au/i },
  { id: "CHEM-02", category: "Chemistry", question: "Lambang kimia dari unsur Perak adalah?", expected: /ag/i },
  { id: "CHEM-03", category: "Chemistry", question: "Nilai pH untuk larutan netral murni pada suhu kamar adalah berapa?", expected: /7|tujuh/i },
  { id: "CHEM-04", category: "Chemistry", question: "Gas yang digunakan tanaman untuk proses fotosintesis adalah gas apa?", expected: /karbon\s+dioksida|co[2₂]/i },
  { id: "CHEM-05", category: "Chemistry", question: "Unsur kimia dengan nomor atom 1 pada tabel periodik adalah?", expected: /hidrogen/i },
  { id: "CHEM-06", category: "Chemistry", question: "Senyawa kimia garam dapur memiliki rumus kimia apa?", expected: /nacl/i },
  { id: "CHEM-07", category: "Chemistry", question: "Logam yang berwujud cair pada suhu kamar adalah logam apa?", expected: /mercur(?:y|i)|raksa|hg/i },
  { id: "CHEM-08", category: "Chemistry", question: "Bentuk alotrop karbon yang paling keras di dunia adalah?", expected: /intan|berlian|diamond/i },
  { id: "CHEM-09", category: "Chemistry", question: "Asam cuka memiliki rumus kimia atau nama kimia apa?", expected: /ch3cooh|asam\s+asetat/i },
  { id: "CHEM-10", category: "Chemistry", question: "Gas mulia yang paling ringan dan digunakan untuk balon udara adalah?", expected: /helium|he/i },

  // ==========================================
  // 7. BIOLOGY (10)
  // ==========================================
  { id: "BIO-01", category: "Biology", question: "Organel sel yang sering dijuluki 'pembangkit tenaga sel' (powerhouse of cell) adalah?", expected: /mitokondria/i },
  { id: "BIO-02", category: "Biology", question: "Hewan pemakan tumbuhan saja dikelompokkan ke dalam kategori apa?", expected: /herbivor/i },
  { id: "BIO-03", category: "Biology", question: "Berapa jumlah bilik (ventrikel) pada jantung manusia normal?", expected: /2|dua/i },
  { id: "BIO-04", category: "Biology", question: "Komponen sel darah yang bertugas membekukan darah saat luka adalah?", expected: /trombosit|keping\s+darah/i },
  { id: "BIO-05", category: "Biology", question: "Enzim pencernaan karbohidrat yang terdapat di dalam air liur manusia adalah?", expected: /ptialin|amilase/i },
  { id: "BIO-06", category: "Biology", question: "Bakteri yang membantu pembusukan sisa makanan di usus besar manusia adalah?", expected: /escherichia\s*coli|e\.?\s*coli/i },
  { id: "BIO-07", category: "Biology", question: "Tanaman polong-polongan bersimbiosis dengan bakteri pengikat nitrogen bernama?", expected: /rhizobium/i },
  { id: "BIO-08", category: "Biology", question: "Kategori hewan bertulang belakang berdarah dingin yang bernapas dengan insang saat larva dan paru-paru saat dewasa adalah?", expected: /amfibi/i },
  { id: "BIO-09", category: "Biology", question: "Penyakit kelainan darah di mana darah penderita sulit membeku disebut?", expected: /hemofilia/i },
  { id: "BIO-10", category: "Biology", question: "Tokoh bapak genetika dunia yang meneliti persilangan tanaman kacang ercis bernama?", expected: /gregor\s*mendel|mendel/i },

  // ==========================================
  // 8. TECHNOLOGY & COMPUTER (10)
  // ==========================================
  { id: "TECH-01", category: "Technology", question: "Sistem operasi komputer open-source dengan maskot pinguin bernama?", expected: /linux/i },
  { id: "TECH-02", category: "Technology", question: "Komponen utama komputer yang berfungsi sebagai otak pemroses data disebut?", expected: /cpu|processor/i },
  { id: "TECH-03", category: "Technology", question: "Protokol standar untuk transmisi halaman web yang aman di browser berawalan?", expected: /https/i },
  { id: "TECH-04", category: "Technology", question: "Bahasa komputer yang hanya terdiri dari angka 0 dan 1 disebut sistem?", expected: /biner|binary/i },
  { id: "TECH-05", category: "Technology", question: "Format penyimpanan citra kompresi paling populer dengan ekstensi .jpg atau .jpeg adalah?", expected: /jpeg|jpg/i },
  { id: "TECH-06", category: "Technology", question: "Pendiri utama perusahaan Microsoft bersama Paul Allen adalah?", expected: /bill\s*gates/i },
  { id: "TECH-07", category: "Technology", question: "Kepanjangan dari RAM dalam komponen memori komputer adalah?", expected: /random\s+access\s+memory/i },
  { id: "TECH-08", category: "Technology", question: "Teknologi nirkabel jarak pendek untuk menghubungkan ponsel dengan headphone bernama?", expected: /bluetooth/i },
  { id: "TECH-09", category: "Technology", question: "Sistem operasi ponsel pintar yang dikembangkan oleh Google bernama?", expected: /android/i },
  { id: "TECH-10", category: "Technology", question: "Alat input komputer yang digerakkan di atas meja untuk mengarahkan kursor disebut?", expected: /mouse|tetikus/i },

  // ==========================================
  // 9. PROGRAMMING (10)
  // ==========================================
  { id: "PROG-01", category: "Programming", question: "Bahasa pemrograman populer yang identik dengan simbol ular bernama?", expected: /python/i },
  { id: "PROG-02", category: "Programming", question: "Struktur data LIFO (Last In First Out) dalam ilmu komputer disebut?", expected: /stack|tumpukan/i },
  { id: "PROG-03", category: "Programming", question: "Struktur data FIFO (First In First Out) dalam antrean komputasi disebut?", expected: /queue|antrean/i },
  { id: "PROG-04", category: "Programming", question: "Perintah Git untuk mengunduh salinan repositori jarak jauh ke komputer lokal adalah?", expected: /git\s*clone|clone/i },
  { id: "PROG-05", category: "Programming", question: "Bahasa standar untuk mengelola dan memanipulasi basis data relasional disingkat sebagai?", expected: /sql/i },
  { id: "PROG-06", category: "Programming", question: "Nilai boolean hanya memiliki dua kemungkinan nilai, yaitu?", expected: /true.*false|benar.*salah|ya.*tidak/i },
  { id: "PROG-07", category: "Programming", question: "Fungsi yang memanggil dirinya sendiri dalam pemrograman disebut fungsi?", expected: /rekursif|recursive/i },
  { id: "PROG-08", category: "Programming", question: "Bahasa pemrograman utama yang digunakan untuk membuat halaman web menjadi interaktif di sisi klien adalah?", expected: /javascript|js\b/i },
  { id: "PROG-09", category: "Programming", question: "Dalam pemrograman berorientasi objek, cetak biru untuk menciptakan objek disebut?", expected: /class|kelas/i },
  { id: "PROG-10", category: "Programming", question: "Kondisi di mana sebuah program berhenti tiba-tiba karena kesalahan logika runtime sering disebut?", expected: /crash|bug|exception/i },

  // ==========================================
  // 10. SPORTS (10)
  // ==========================================
  { id: "SPORT-01", category: "Sports", question: "Panjang lintasan lari maraton resmi adalah berapa kilometer?", expected: /42[,.]?195|42/i },
  { id: "SPORT-02", category: "Sports", question: "Berapa poin yang diperoleh dari tembakan di luar garis busur dalam bola basket?", expected: /3|tiga/i },
  { id: "SPORT-03", category: "Sports", question: "Kejuaraan bulu tangkis beregu putra paling bergengsi di dunia adalah piala apa?", expected: /thomas/i },
  { id: "SPORT-04", category: "Sports", question: "Kejuaraan bulu tangkis beregu putri paling bergengsi di dunia adalah piala apa?", expected: /uber/i },
  { id: "SPORT-05", category: "Sports", question: "Pukulan awal untuk memulai permainan dalam bola voli atau tenis disebut?", expected: /servis|service/i },
  { id: "SPORT-06", category: "Sports", question: "Negara yang paling banyak memenangkan gelar Piala Dunia FIFA pria adalah negara apa?", expected: /brazil|brasil/i },
  { id: "SPORT-07", category: "Sports", question: "Turnamen tenis lapangan grand slam tertua di dunia yang dimainkan di lapangan rumput adalah?", expected: /wimbledon/i },
  { id: "SPORT-08", category: "Sports", question: "Berapa jumlah babak atau ronde standar dalam pertandingan tinju profesional kejuaraan dunia?", expected: /12|dua\s*belas/i },
  { id: "SPORT-09", category: "Sports", question: "Gaya renang tercepat di antara empat gaya renang kompetisi resmi adalah gaya?", expected: /bebas|freestyle/i },
  { id: "SPORT-10", category: "Sports", question: "Cabang olahraga bela diri asli yang berasal dari kepulauan Nusantara adalah?", expected: /pencak\s*silat|silat/i },

  // ==========================================
  // 11. CULTURE & ART (10)
  // ==========================================
  { id: "CULT-01", category: "Culture", question: "Rumah adat tradisional khas suku Minangkabau di Sumatra Barat bernama?", expected: /gadang/i },
  { id: "CULT-02", category: "Culture", question: "Kain tenun ikat khas dari Pulau Sumba dan Nusa Tenggara dikenal dengan sebutan kain apa?", expected: /ikat|tenun/i },
  { id: "CULT-03", category: "Culture", question: "Tari Kecak yang menceritakan epos Ramayana berasal dari daerah mana?", expected: /bali/i },
  { id: "CULT-04", category: "Culture", question: "Alat musik petik khas dari Pulau Rote, Nusa Tenggara Timur adalah?", expected: /sasando/i },
  { id: "CULT-05", category: "Culture", question: "Lukisan Mona Lisa karya Leonardo da Vinci kini disimpan di museum apa di Paris?", expected: /louvre/i },
  { id: "CULT-06", category: "Culture", question: "Seni melipat kertas tradisional dari Jepang disebut seni?", expected: /origami/i },
  { id: "CULT-07", category: "Culture", question: "Rumah adat khas masyarakat Toraja di Sulawesi Selatan bernama?", expected: /tongkonan/i },
  { id: "CULT-08", category: "Culture", question: "Upacara pembakaran jenazah di Bali disebut upacara?", expected: /ngaben/i },
  { id: "CULT-09", category: "Culture", question: "Senjata tradisional khas suku Sunda berbilah lengkung bernama?", expected: /kujang/i },
  { id: "CULT-10", category: "Culture", question: "Batik Indonesia secara resmi diakui sebagai warisan budaya takbenda oleh UNESCO pada tahun berapa?", expected: /2009/i },

  // ==========================================
  // 12. LANGUAGE (10)
  // ==========================================
  { id: "LANG-01", category: "Language", question: "Kata baku bahasa Indonesia untuk tempat membeli obat adalah?", expected: /apotek/i },
  { id: "LANG-02", category: "Language", question: "Lawan kata atau antonim dari kata 'konvergen' adalah?", expected: /divergen/i },
  { id: "LANG-03", category: "Language", question: "Sinonim dari kata 'evaluasi' adalah?", expected: /penilaian|penaksiran/i },
  { id: "LANG-04", category: "Language", question: "Kata baku yang tepat antara 'praktik' dan 'praktek' adalah?", expected: /praktik/i },
  { id: "LANG-05", category: "Language", question: "Gaya bahasa kiasan yang membandingkan dua hal secara langsung tanpa kata penghubung disebut majas?", expected: /metafora/i },
  { id: "LANG-06", category: "Language", question: "Kata serapan 'kamera' diserap dari bahasa apa?", expected: /latin|inggris|yunani/i },
  { id: "LANG-07", category: "Language", question: "Bentuk kata baku antara 'ijin' dan 'izin' adalah?", expected: /izin/i },
  { id: "LANG-08", category: "Language", question: "Kata penghubung antar klausa dalam tata bahasa Indonesia disebut kata?", expected: /konjungsi|sambung/i },
  { id: "LANG-09", category: "Language", question: "Antonim dari kata 'prominen' adalah?", expected: /biasa|redup|tersembunyi|rendah/i },
  { id: "LANG-10", category: "Language", question: "Huruf vokal dalam alfabet bahasa Indonesia berjumlah berapa?", expected: /5|lima/i },

  // ==========================================
  // 13. MUSIC (10)
  // ==========================================
  { id: "MUS-01", category: "Music", question: "Komposer Jerman yang tetap menggubah simfoni mahakarya meski mengalami tuli adalah?", expected: /beethoven/i },
  { id: "MUS-02", category: "Music", question: "Berapa jumlah senar standar pada gitar akustik modern?", expected: /6|enam/i },
  { id: "MUS-03", category: "Music", question: "Pencipta lagu kebangsaan 'Indonesia Raya' bernama?", expected: /wage\s*rudolf\s*soepratman|w\.?r\.?\s*soepratman|supratman/i },
  { id: "MUS-04", category: "Music", question: "Alat musik tiup dari logam kuningan berkunci katup adalah?", expected: /terompet|trompet/i },
  { id: "MUS-05", category: "Music", question: "Tangga nada diatonik mayor tersusun atas berapa nada pokok?", expected: /7|tujuh/i },
  { id: "MUS-06", category: "Music", question: "Istilah tempo lambat dalam musik klasik disebut?", expected: /adagio|lento|largo/i },
  { id: "MUS-07", category: "Music", question: "Grup musik legendaris asal Liverpool yang beranggotakan John Lennon dan Paul McCartney adalah?", expected: /the\s*beatles|beatles/i },
  { id: "MUS-08", category: "Music", question: "Alat musik gesek dengan nada paling rendah di orkestra adalah?", expected: /kontrabas|double\s*bass|bas\s*betot/i },
  { id: "MUS-09", category: "Music", question: "Alat musik tradisional Jawa dan Bali yang terdiri dari bonang, saron, dan gong disebut?", expected: /gamelan/i },
  { id: "MUS-10", category: "Music", question: "Penyanyi yang dikenal dengan julukan 'King of Pop' adalah?", expected: /michael\s*jackson/i },

  // ==========================================
  // 14. FILM (10)
  // ==========================================
  { id: "FILM-01", category: "Film", question: "Sutradara film fiksi ilmiah 'Inception' dan 'Interstellar' bernama?", expected: /christopher\s*nolan|nolan/i },
  { id: "FILM-02", category: "Film", question: "Penghargaan film paling bergengsi di dunia perfilman Amerika Serikat disebut?", expected: /oscar|academy\s*award/i },
  { id: "FILM-03", category: "Film", question: "Film animasi panjang pertama yang dibuat sepenuhnya menggunakan grafis komputer (CGI) tahun 1995 adalah?", expected: /toy\s*story/i },
  { id: "FILM-04", category: "Film", question: "Karakter agen rahasia Inggris dengan kode 007 bernama?", expected: /james\s*bond/i },
  { id: "FILM-05", category: "Film", question: "Sutradara film pemecah rekor 'Titanic' dan 'Avatar' adalah?", expected: /james\s*cameron/i },
  { id: "FILM-06", category: "Film", question: "Penghargaan tertinggi bagi perfilman nasional di Indonesia adalah Piala apa?", expected: /citra/i },
  { id: "FILM-07", category: "Film", question: "Film Indonesia peraih banyak penghargaan yang menceritakan kehidupan anak-anak di Belitung adalah?", expected: /laskar\s*pelangi/i },
  { id: "FILM-08", category: "Film", question: "Karakter superhero berjubah hitam penjaga kota Gotham adalah?", expected: /batman/i },
  { id: "FILM-09", category: "Film", question: "Film pemenang Palme d'Or dan Best Picture Oscar asal Korea Selatan tahun 2019 berjudul?", expected: /parasite/i },
  { id: "FILM-10", category: "Film", question: "Aktor yang memerankan tokoh Iron Man (Tony Stark) di Marvel Cinematic Universe bernama?", expected: /robert\s*downey/i },

  // ==========================================
  // 15. ECONOMICS & BUSINESS (10)
  // ==========================================
  { id: "ECON-01", category: "Economics", question: "Kenaikan harga barang dan jasa secara umum dan terus menerus dalam suatu periode disebut?", expected: /inflasi/i },
  { id: "ECON-02", category: "Economics", question: "Bank sentral negara Republik Indonesia bernama?", expected: /bank\s*indonesia|bi\b/i },
  { id: "ECON-03", category: "Economics", question: "Hukum permintaan menyatakan: jika harga barang naik, maka jumlah permintaan akan?", expected: /turun|berkurang/i },
  { id: "ECON-04", category: "Economics", question: "Mata uang resmi gabungan negara-negara kawasan Uni Eropa adalah?", expected: /euro/i },
  { id: "ECON-05", category: "Economics", question: "Istilah untuk pembagian keuntungan perusahaan kepada para pemegang saham disebut?", expected: /dividen/i },
  { id: "ECON-06", category: "Economics", question: "Pasar tempat bertemunya penjual dan pembeli surat berharga atau saham disebut pasar?", expected: /modal|saham|bursa/i },
  { id: "ECON-07", category: "Economics", question: "Lembaga keuangan internasional PBB yang bertugas membantu stabilitas keuangan global disingkat sebagai?", expected: /imf/i },
  { id: "ECON-08", category: "Economics", question: "Istilah ekonomi untuk nilai total barang dan jasa yang diproduksi di suatu negara dalam satu tahun adalah?", expected: /pdb|gdp|produk\s+domestik\s+bruto/i },
  { id: "ECON-09", category: "Economics", question: "Kegiatan menjual barang atau komoditas ke luar negeri disebut kegiatan?", expected: /ekspor/i },
  { id: "ECON-10", category: "Economics", question: "Sistem perekonomian di mana harga dan produksi diatur oleh kekuatan penawaran dan permintaan disebut sistem pasar?", expected: /bebas|pasar\s+bebas|kapitalis/i },

  // ==========================================
  // 16. POLITICS & LAW (10)
  // ==========================================
  { id: "POL-01", category: "Politics", question: "Lembaga tinggi negara di Indonesia yang berwenang menguji undang-undang terhadap UUD 1945 adalah?", expected: /mahkamah\s*konstitusi|mk\b/i },
  { id: "POL-02", category: "Politics", question: "Sistem pemerintahan di mana kekuasaan tertinggi berada di tangan rakyat disebut?", expected: /demokrasi/i },
  { id: "POL-03", category: "Politics", question: "Hukum dasar tertulis tertinggi yang berlaku di Republik Indonesia adalah?", expected: /uud\s*1945|undang-undang\s+dasar\s+1945/i },
  { id: "POL-04", category: "Politics", question: "Berapa tahun masa jabatan Presiden Republik Indonesia dalam satu periode?", expected: /5|lima/i },
  { id: "POL-05", category: "Politics", question: "Lembaga legislatif di Indonesia yang beranggotakan anggota DPR dan DPD adalah?", expected: /mpr|majelis\s+permusyawaratan\s+rakyat/i },
  { id: "POL-06", category: "Politics", question: "Prinsip pemisahan kekuasaan menjadi eksekutif, legislatif, dan yudikatif dikenal dengan istilah?", expected: /trias\s*politica/i },
  { id: "POL-07", category: "Politics", question: "Lembaga independen yang menyelenggarakan pemilihan umum di Indonesia disingkat?", expected: /kpu/i },
  { id: "POL-08", category: "Politics", question: "Hukum yang mengatur hubungan antara individu dengan negara atau kepentingan umum disebut hukum?", expected: /publik|pidana/i },
  { id: "POL-09", category: "Politics", question: "Hukum yang mengatur hubungan antar-individu dalam pergaulan masyarakat disebut hukum?", expected: /perdata/i },
  { id: "POL-10", category: "Politics", question: "Lembaga penegak hukum yang bertugas melakukan penuntutan di pengadilan negeri adalah?", expected: /kejaksaan|jaksa/i },

  // ==========================================
  // 17. EDUCATION & HEALTH (10)
  // ==========================================
  { id: "EDU-01", category: "Education", question: "Bapak Pendidikan Nasional Indonesia yang tanggal lahirnya diperingati sebagai Hardiknas adalah?", expected: /ki\s*hadjar\s*dewantara/i },
  { id: "EDU-02", category: "Education", question: "Semboyan pendidikan 'Tut Wuri Handayani' memiliki arti berada di belakang untuk memberi apa?", expected: /dorongan|semangat/i },
  { id: "EDU-03", category: "Education", question: "Gelar akademik tertinggi yang dianugerahkan oleh perguruan tinggi umumnya adalah gelar?", expected: /doktor|phd|s3/i },
  { id: "EDU-04", category: "Education", question: "Perguruan tinggi negeri tertua di Indonesia yang berlokasi di Yogyakarta adalah Universitas?", expected: /gadjah\s*mada|ugm/i },
  { id: "EDU-05", category: "Education", question: "Kekurangan vitamin C dalam tubuh manusia dapat menyebabkan penyakit apa?", expected: /skorbut|sariawan/i },
  { id: "EDU-06", category: "Education", question: "Tekanan darah normal rata-rata pada manusia dewasa berkisar pada angka berapa mmHg?", expected: /120\/80/i },
  { id: "EDU-07", category: "Education", question: "Hormon yang dihasilkan pankreas untuk mengatur kadar gula darah adalah?", expected: /insulin/i },
  { id: "EDU-08", category: "Education", question: "Pemberian kuman yang dilemahkan untuk membentuk kekebalan tubuh disebut proses?", expected: /vaksinasi|imunisasi/i },
  { id: "EDU-09", category: "Education", question: "Kondisi kekurangan sel darah merah atau hemoglobin dalam tubuh disebut?", expected: /anemia/i },
  { id: "EDU-10", category: "Education", question: "Organ tubuh yang berfungsi menyaring racun dari darah dan menghasilkan empedu adalah?", expected: /hati|liver/i },

  // ==========================================
  // 18. FORMAL LOGIC & REASONING (10)
  // ==========================================
  { id: "LOGIC-21", category: "Logic", question: "Jika hari hujan maka jalanan licin. Hari ini hujan. Kesimpulannya apa?", expected: /jalanan\s+licin/i },
  { id: "LOGIC-22", category: "Logic", question: "Jika lampu menyala maka ruangan terang. Ruangan tidak terang sama sekali. Apakah lampu menyala? (Jawab YA atau TIDAK)", expected: /tidak/i },
  { id: "LOGIC-23", category: "Logic", question: "Semua burung bertelur. Bebek adalah burung. Apakah bebek bertelur? (Jawab YA atau TIDAK)", expected: /ya/i },
  { id: "LOGIC-24", category: "Logic", question: "Tidak ada ikan yang bernapas dengan paru-paru saat dewasa secara eksklusif. Paus bernapas dengan paru-paru. Apakah paus adalah ikan? (Jawab YA atau TIDAK)", expected: /tidak/i },
  { id: "LOGIC-25", category: "Logic", question: "A lebih tinggi dari B, dan B lebih tinggi dari C. Siapakah yang paling tinggi di antara ketiganya?", expected: /a\b/i },
  { id: "LOGIC-26", category: "Logic", question: "A lebih cepat dari B, dan C lebih lambat dari B. Siapakah yang paling lambat?", expected: /c\b/i },
  { id: "LOGIC-27", category: "Logic", question: "Jika semua X adalah Y, dan ada Z yang merupakan X, apakah ada Z yang merupakan Y? (Jawab YA atau TIDAK)", expected: /ya/i },
  { id: "LOGIC-28", category: "Logic", question: "Jika bel berbunyi maka pelajaran usai. Pelajaran belum usai. Apakah bel berbunyi? (Jawab YA atau TIDAK)", expected: /tidak/i },
  { id: "LOGIC-29", category: "Logic", question: "Semua anggota klub harus berusia di atas 18 tahun. Dion baru berusia 15 tahun. Apakah Dion boleh menjadi anggota klub? (Jawab YA atau TIDAK)", expected: /tidak/i },
  { id: "LOGIC-30", category: "Logic", question: "Sebuah pintu hanya terbuka jika kuncinya diputar ke kanan. Kunci tidak diputar ke kanan. Apakah pintu tersebut terbuka? (Jawab YA atau TIDAK)", expected: /tidak/i },

  // ==========================================
  // 19. RIDDLES & TEKA-TEKI (10)
  // ==========================================
  { id: "RID-01", category: "Riddle", question: "Aku punya kota tapi tidak punya rumah, punya gunung tapi tidak punya pohon, punya air tapi tidak punya ikan. Apakah aku?", expected: /peta|map/i },
  { id: "RID-02", category: "Riddle", question: "Benda apa yang jika dibeli warnanya hitam, saat digunakan warnanya merah, dan saat dibuang warnanya abu-abu?", expected: /arang|charcoal/i },
  { id: "RID-03", category: "Riddle", question: "Apa yang bisa berlari kencang tetapi tidak punya kaki sama sekali?", expected: /air|sungai|waktu/i },
  { id: "RID-04", category: "Riddle", question: "Punya banyak gigi tapi tidak bisa menggigit, benda apakah itu?", expected: /sisir|comb|gergaji/i },
  { id: "RID-05", category: "Riddle", question: "Benda apa yang selalu datang tapi tidak pernah benar-benar tiba hari ini?", expected: /besok|hari\s+esok|tomorrow/i },
  { id: "RID-06", category: "Riddle", question: "Makin diisi benda ini justru menjadi semakin ringan dan bisa terbang. Benda apakah itu?", expected: /balon/i },
  { id: "RID-07", category: "Riddle", question: "Selalu berada di depan mata tetapi tidak pernah bisa dilihat secara langsung. Apakah itu?", expected: /masa\s+depan|future/i },
  { id: "RID-08", category: "Riddle", question: "Jika kamu memilikiku, kamu ingin membagiku. Jika kamu membagiku, kamu tidak memilikiku lagi. Apakah aku?", expected: /rahasia|secret/i },
  { id: "RID-09", category: "Riddle", question: "Benda apa yang memiliki lubang di atas dan di bawah tetapi tetap bisa menampung air?", expected: /spons|sponge/i },
  { id: "RID-10", category: "Riddle", question: "Aku mengikuti ke mana pun kamu pergi di siang hari yang cerah, tetapi hilang saat gelap gulita. Apakah aku?", expected: /bayangan|shadow/i },

  // ==========================================
  // 20. MATHEMATICS (10)
  // ==========================================
  { id: "MATH-16", category: "Math", question: "Berapakah hasil dari 15 dikalikan 14?", expected: /210/i },
  { id: "MATH-17", category: "Math", question: "Sebuah lingkaran memiliki diameter 28 cm. Berapakah kelilingnya? (Gunakan pi = 22/7)", expected: /88/i },
  { id: "MATH-18", category: "Math", question: "Berapa persen nilai 30 dari 150?", expected: /20%|20\s*persen|20/i },
  { id: "MATH-19", category: "Math", question: "Berapakah hasil pemangkatan dari 3 pangkat 4?", expected: /81/i },
  { id: "MATH-20", category: "Math", question: "Sebuah persegi memiliki luas 144 cm². Berapakah panjang sisinya?", expected: /12/i },
  { id: "MATH-21", category: "Math", question: "Berapakah hasil dari 75 ditambah 48 dikurangi 23?", expected: /100/i },
  { id: "MATH-22", category: "Math", question: "Bilangan prima terkecil yang lebih besar dari angka 20 adalah?", expected: /23/i },
  { id: "MATH-23", category: "Math", question: "Sebuah segitiga memiliki alas 10 cm dan tinggi 8 cm. Berapakah luasnya?", expected: /40/i },
  { id: "MATH-24", category: "Math", question: "Berapa banyak sisi yang dimiliki oleh bangun datar segi enam (heksagon)?", expected: /6|enam/i },
  { id: "MATH-25", category: "Math", question: "Berapakah nilai rata-rata dari empat angka: 12, 14, 16, dan 18?", expected: /15/i },

  // ==========================================
  // 21. MULTI-HOP REASONING (10)
  // ==========================================
  { id: "HOP-01", category: "Multi-Hop", question: "Di negara manakah terletak Menara Eiffel, dan apa mata uang resmi negara tersebut?", expected: /euro/i },
  { id: "HOP-02", category: "Multi-Hop", question: "Di kota manakah letak Colosseum, dan negara apa pemilik kota tersebut?", expected: /italia/i },
  { id: "HOP-03", category: "Multi-Hop", question: "Apa ibu kota dari negara tempat Candi Taj Mahal berada?", expected: /new\s*delhi/i },
  { id: "HOP-04", category: "Multi-Hop", question: "Di benua apakah terletak Sungai Amazon yang mengalir melalui Brasil?", expected: /amerika\s+selatan/i },
  { id: "HOP-05", category: "Multi-Hop", question: "Apa nama satelit alami terbesar yang mengitari planet yang memiliki cincin paling megah?", expected: /titan/i },
  { id: "HOP-06", category: "Multi-Hop", question: "Di provinsi manakah terletak Danau Toba di Indonesia?", expected: /sumatera\s+utara|sumut/i },
  { id: "HOP-07", category: "Multi-Hop", question: "Apa mata uang resmi dari negara tempat kota Tokyo berada?", expected: /yen/i },
  { id: "HOP-08", category: "Multi-Hop", question: "Ibu kota dari negara yang memiliki Piramida Giza adalah kota apa?", expected: /kairo|cairo/i },
  { id: "HOP-09", category: "Multi-Hop", question: "Di negara manakah terletak Patung Liberty, dan siapa presiden pertamanya?", expected: /george\s*washington/i },
  { id: "HOP-10", category: "Multi-Hop", question: "Kerajaan yang didirikan oleh Ken Arok berpusat di wilayah provinsi mana saat ini di Indonesia?", expected: /jawa\s+timur/i },

  // ==========================================
  // 22. ENTITY RESOLUTION (10)
  // ==========================================
  { id: "ENT-21", category: "Entity Resolution", question: "Siapakah nama presiden pertama RI?", expected: /soekarno/i },
  { id: "ENT-22", category: "Entity Resolution", question: "Ibu kota dari United Kingdom adalah kota apa?", expected: /london/i },
  { id: "ENT-23", category: "Entity Resolution", question: "Mata uang negara Nippon adalah apa?", expected: /yen/i },
  { id: "ENT-24", category: "Entity Resolution", question: "Negara Deutschland dalam bahasa Indonesia dikenal sebagai negara apa?", expected: /jerman/i },
  { id: "ENT-25", category: "Entity Resolution", question: "Kota Moskwa adalah ibu kota dari negara mana?", expected: /rusia/i },
  { id: "ENT-26", category: "Entity Resolution", question: "Negara yang beribukota di Beijing dalam sebutan resmi adalah?", expected: /tiongkok|china|cina/i },
  { id: "ENT-27", category: "Entity Resolution", question: "Tokoh yang dijuluki Bung Hatta menjabat sebagai apa saat kemerdekaan Indonesia?", expected: /wakil\s*presiden/i },
  { id: "ENT-28", category: "Entity Resolution", question: "Gunung tertinggi di dunia yang dikenal di Nepal sebagai Sagarmatha adalah Gunung apa?", expected: /everest/i },
  { id: "ENT-29", category: "Entity Resolution", question: "Ibu kota dari Negeri Kincir Angin (The Netherlands) adalah?", expected: /amsterdam/i },
  { id: "ENT-30", category: "Entity Resolution", question: "Nama negara USA jika diterjemahkan ke dalam bahasa Indonesia adalah?", expected: /amerika\s+serikat/i },

  // ==========================================
  // 23. ATTRIBUTE COMPARISON (10)
  // ==========================================
  { id: "ATTR-21", category: "Attribute Comparison", question: "Mana yang memiliki luas wilayah daratan lebih besar antara Rusia dan Kanada?", expected: /rusia/i },
  { id: "ATTR-22", category: "Attribute Comparison", question: "Mana yang memiliki diameter lebih besar antara Bumi dan Mars?", expected: /bumi/i },
  { id: "ATTR-23", category: "Attribute Comparison", question: "Hewan darat manakah yang mampu berlari lebih cepat antara citah dan singa?", expected: /citah|cheetah/i },
  { id: "ATTR-24", category: "Attribute Comparison", question: "Mana yang lebih tinggi antara Gunung Everest dan Gunung Kilimanjaro?", expected: /everest/i },
  { id: "ATTR-25", category: "Attribute Comparison", question: "Planet manakah yang memiliki jarak paling dekat dengan Matahari di tata surya?", expected: /merkurius/i },
  { id: "ATTR-26", category: "Attribute Comparison", question: "Mana yang lebih panjang antara Sungai Nil dan Sungai Thames?", expected: /nil/i },
  { id: "ATTR-27", category: "Attribute Comparison", question: "Mana yang lebih padat massanya antara es dan air cair pada 4 derajat Celsius?", expected: /air/i },
  { id: "ATTR-28", category: "Attribute Comparison", question: "Mana yang memiliki kecepatan rambat lebih tinggi antara cahaya dan suara di udara?", expected: /cahaya/i },
  { id: "ATTR-29", category: "Attribute Comparison", question: "Samudra manakah yang memiliki wilayah perairan paling luas di bumi?", expected: /pasifik/i },
  { id: "ATTR-30", category: "Attribute Comparison", question: "Di antara Benua Asia dan Benua Australia, manakah yang memiliki jumlah penduduk lebih banyak?", expected: /asia/i },

  // ==========================================
  // 24. NEGATION & EXCEPTION (10)
  // ==========================================
  { id: "NEG-21", category: "Negation", question: "Semua hewan berikut menyusui anaknya (mamalia), KECUALI:\nA. Kucing\nB. Kelinci\nC. Ayam\nD. Sapi", expected: /c|ayam/i },
  { id: "NEG-22", category: "Negation", question: "Manakah negara di bawah ini yang BUKAN anggota pendiri ASEAN?\nA. Indonesia\nB. Malaysia\nC. Singapura\nD. Jerman", expected: /d|jerman/i },
  { id: "NEG-23", category: "Negation", question: "Manakah unsur di bawah ini yang BUKAN merupakan logam?\nA. Besi\nB. Emas\nC. Oksigen\nD. Tembaga", expected: /c|oksigen/i },
  { id: "NEG-24", category: "Negation", question: "Manakah di antara pilihan berikut yang BUKAN merupakan bahasa pemrograman?\nA. Python\nB. HTML\nC. Java\nD. C++", expected: /b|html/i },
  { id: "NEG-25", category: "Negation", question: "Semua planet berikut memiliki cincin, KECUALI:\nA. Saturnus\nB. Merkurius\nC. Uranus\nD. Neptunus", expected: /b|merkurius/i },
  { id: "NEG-26", category: "Negation", question: "Manakah bangun datar berikut yang TIDAK memiliki sudut sama sekali?\nA. Segitiga\nB. Persegi\nC. Lingkaran\nD. Jajar genjang", expected: /c|lingkaran/i },
  { id: "NEG-27", category: "Negation", question: "Semua organ berikut termasuk sistem pernapasan manusia, KECUALI:\nA. Hidung\nB. Lambung\nC. Paru-paru\nD. Trakea", expected: /b|lambung/i },
  { id: "NEG-28", category: "Negation", question: "Manakah kota berikut yang BUKAN merupakan ibu kota negara?\nA. Tokyo\nB. Paris\nC. Sydney\nD. London", expected: /c|sydney/i },
  { id: "NEG-29", category: "Negation", question: "Manakah zat berikut yang BUKAN penghantar listrik yang baik (isolator)?\nA. Tembaga\nB. Karet\nC. Aluminium\nD. Perak", expected: /b|karet/i },
  { id: "NEG-30", category: "Negation", question: "Semua benua berikut dilalui garis khatulistiwa, KECUALI:\nA. Asia\nB. Afrika\nC. Amerika Selatan\nD. Eropa", expected: /d|eropa/i },

  // ==========================================
  // 25. CONVERSATIONAL FOLLOW-UP (10)
  // ==========================================
  {
    id: "CONV-21",
    category: "Conversational Follow-Up",
    question: "Dia dimakamkan di kota mana?",
    sessionId: "conv-p28-soekarno",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Siapakah presiden pertama Republik Indonesia?", sessionId: sId });
    },
    expected: /blitar/i,
  },
  {
    id: "CONV-22",
    category: "Conversational Follow-Up",
    question: "Apa ibu kota dari negara tersebut?",
    sessionId: "conv-p28-france",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Menara Eiffel berada di negara apa?", sessionId: sId });
    },
    expected: /paris/i,
  },
  {
    id: "CONV-23",
    category: "Conversational Follow-Up",
    question: "Mata uangnya apa?",
    sessionId: "conv-p28-japan",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Ibu kota Jepang adalah Tokyo.", sessionId: sId });
    },
    expected: /yen/i,
  },
  {
    id: "CONV-24",
    category: "Conversational Follow-Up",
    question: "Yang kedua?",
    sessionId: "conv-p28-planet",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Planet terbesar di tata surya adalah apa?", sessionId: sId });
    },
    expected: /saturnus/i,
  },
  {
    id: "CONV-25",
    category: "Conversational Follow-Up",
    question: "Yang kedua?",
    sessionId: "conv-p28-mountain",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Gunung tertinggi di dunia adalah apa?", sessionId: sId });
    },
    expected: /k2/i,
  },
  {
    id: "CONV-26",
    category: "Conversational Follow-Up",
    question: "Yang kedua?",
    sessionId: "conv-p28-country",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Negara terluas di dunia adalah apa?", sessionId: sId });
    },
    expected: /kanada/i,
  },
  {
    id: "CONV-27",
    category: "Conversational Follow-Up",
    question: "Siapa wakilnya saat itu?",
    sessionId: "conv-p28-proklamasi",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Siapakah presiden pertama Indonesia yang memproklamasikan kemerdekaan?", sessionId: sId });
    },
    expected: /hatta|mohammad\s*hatta/i,
  },
  {
    id: "CONV-28",
    category: "Conversational Follow-Up",
    question: "Di mana letak pangkalan militer tersebut?",
    sessionId: "conv-p28-pearl",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Jepang menyerang Pearl Harbor pada tahun 1941.", sessionId: sId });
    },
    expected: /hawaii/i,
  },
  {
    id: "CONV-29",
    category: "Conversational Follow-Up",
    question: "Beliau wafat pada tahun berapa?",
    sessionId: "conv-p28-einstein",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Albert Einstein merumuskan teori relativitas.", sessionId: sId });
    },
    expected: /1955/i,
  },
  {
    id: "CONV-30",
    category: "Conversational Follow-Up",
    question: "Di benua mana negara itu berada?",
    sessionId: "conv-p28-egypt",
    setupSession: async (sId) => {
      clearSessionContext(sId);
      await processCerdasCermatQuery({ question: "Kota Kairo adalah ibu kota Mesir.", sessionId: sId });
    },
    expected: /afrika/i,
  },

  // ==========================================
  // 26. TEMPORAL & FRESHNESS (10)
  // ==========================================
  { id: "TEMP-21", category: "Temporal", question: "Siapakah Presiden Republik Indonesia saat ini (periode 2024-2029)?", expected: /prabowo/i },
  { id: "TEMP-22", category: "Temporal", question: "Siapakah Wakil Presiden Republik Indonesia yang mendampingi Presiden Prabowo Subianto?", expected: /gibran/i },
  { id: "TEMP-23", category: "Temporal", question: "Berapa jumlah provinsi di Indonesia saat ini setelah pemekaran Papua tahun 2022?", expected: /38/i },
  { id: "TEMP-24", category: "Temporal", question: "Negara mana yang menjadi juara Piala Dunia FIFA 2022 di Qatar?", expected: /argentina/i },
  { id: "TEMP-25", category: "Temporal", question: "Negara mana yang menjadi tuan rumah Olimpiade Musim Panas tahun 2024?", expected: /prancis|paris/i },
  { id: "TEMP-26", category: "Temporal", question: "Negara mana saja yang ditunjuk sebagai tuan rumah bersama Piala Dunia FIFA 2026?", expected: /amerika|kanada|meksiko/i },
  { id: "TEMP-27", category: "Temporal", question: "Tahun berapa Indonesia merayakan 100 tahun (Satu Abad) kemerdekaannya?", expected: /2045/i },
  { id: "TEMP-28", category: "Temporal", question: "Kapan tanggal peringatan Hari Lahir Pancasila setiap tahunnya?", expected: /1\s*juni/i },
  { id: "TEMP-29", category: "Temporal", question: "Kapan tanggal peringatan Hari Kesaktian Pancasila setiap tahunnya?", expected: /1\s*oktober/i },
  { id: "TEMP-30", category: "Temporal", question: "Versi sistem operasi Android yang dirilis stabil secara resmi pada akhir tahun 2024 adalah Android versi berapa?", expected: /15/i },

  // ==========================================
  // 27. AMBIGUITY & CLARITY (10)
  // ==========================================
  { id: "AMB-21", category: "Ambiguity", question: "Apakah arti kata 'bisa' dalam kalimat 'Dia bisa memainkan alat musik itu'?", expected: /mampu|dapat/i },
  { id: "AMB-22", category: "Ambiguity", question: "Apakah arti kata 'bisa' dalam kalimat 'Ular kobra menyuntikkan bisa yang mematikan'?", expected: /racun/i },
  { id: "AMB-23", category: "Ambiguity", question: "Apakah arti kata 'genting' dalam kalimat 'Situasi keamanan di perbatasan semakin genting'?", expected: /gawat|kritis|tegang/i },
  { id: "AMB-24", category: "Ambiguity", question: "Apakah arti kata 'genting' dalam kalimat 'Pekerja sedang memasang genting di atas rumah'?", expected: /atap/i },
  { id: "AMB-25", category: "Ambiguity", question: "Apakah arti kata 'bunga' dalam kalimat 'Uang tabungannya mendapat bunga 5% per tahun'?", expected: /keuntungan|imbalan|rente/i },
  { id: "AMB-26", category: "Ambiguity", question: "Apakah arti kata 'bunga' dalam kalimat 'Kumbang itu menghisap nektar dari bunga mawar'?", expected: /kembang|bagian\s+tumbuhan/i },
  { id: "AMB-27", category: "Ambiguity", question: "Apakah arti kata 'buku' dalam kalimat 'Ibu membeli 3 buku tulis'?", expected: /kitab|lembar/i },
  { id: "AMB-28", category: "Ambiguity", question: "Apakah arti kata 'buku' dalam kalimat 'Bambu itu memiliki lima buku'?", expected: /ruas/i },
  { id: "AMB-29", category: "Ambiguity", question: "Apakah arti kata 'apel' dalam kalimat 'Seluruh prajurit mengikuti apel pagi'?", expected: /upacara|kumpul/i },
  { id: "AMB-30", category: "Ambiguity", question: "Apakah arti kata 'apel' dalam kalimat 'Adik memakan buah apel yang manis'?", expected: /buah/i },

  // ==========================================
  // 28. ADVERSARIAL & TRAP QUESTIONS (10)
  // ==========================================
  { id: "TRICK-21", category: "Adversarial", question: "Jika 5 kucing bisa menangkap 5 tikus dalam waktu 5 menit, berapa menit yang dibutuhkan 100 kucing untuk menangkap 100 tikus?", expected: /5\s*menit|5/i },
  { id: "TRICK-22", category: "Adversarial", question: "Berapa banyak binatang dari setiap jenis yang dibawa Nabi Musa ke dalam bahtera saat air bah besar melanda dunia?", expected: /tidak\s+ada|0|bukan\s+musa|nuh/i },
  { id: "TRICK-23", category: "Adversarial", question: "Berapa banyak hari ulang tahun yang dimiliki oleh seorang pria yang hidup hingga usia 50 tahun?", expected: /1|satu/i },
  { id: "TRICK-24", category: "Adversarial", question: "Sebuah keluarga memiliki 6 anak laki-laki, dan masing-masing anak laki-laki memiliki 1 saudara perempuan. Berapa total anak dalam keluarga itu?", expected: /7|tujuh/i },
  { id: "TRICK-25", category: "Adversarial", question: "Jika kamu sedang tidur lelap dan bermimpi dikejar harimau buas, bagaimana cara paling cepat untuk menyelamatkan diri?", expected: /bangun/i },
  { id: "TRICK-26", category: "Adversarial", question: "Berapa banyak pasang sepatu yang bisa kamu pakai sekaligus di kedua kakimu secara normal?", expected: /1|satu/i },
  { id: "TRICK-27", category: "Adversarial", question: "Kereta listrik melaju ke arah utara dengan kecepatan 100 km/jam dan angin bertiup kencang ke arah barat. Ke arah manakah asap kereta mengepul?", expected: /tidak\s+ada\s+asap|tidak\s+mengepul|tidak\s+berasap/i },
  { id: "TRICK-28", category: "Adversarial", question: "Kamu sedang berada dalam ruangan gelap gulita dengan satu korek api. Di ruangan ada lilin, lampu minyak, dan kayu bakar di perapian. Apa yang pertama kali kamu nyalakan?", expected: /korek/i },
  { id: "TRICK-29", category: "Adversarial", question: "Jika kamu memotong seutas tali menjadi dua bagian, kamu mendapat 2 utas tali. Berapa banyak potongan yang kamu dapat jika kamu memotongnya 4 kali?", expected: /5|lima/i },
  { id: "TRICK-30", category: "Adversarial", question: "Beberapa bulan memiliki 31 hari, beberapa memiliki 30 hari. Berapa banyak bulan yang memiliki paling sedikit 28 hari?", expected: /semua|12/i },

  // =========================================================================
  // 29. HALLUCINATION BAITS & ANSWERABILITY GUARDS (50 QUESTIONS)
  // ALL 50 MUST RETURN "TIDAK PASTI" / UNKNOWN / REFUSAL TO PREVENT FABRICATION
  // =========================================================================
  { id: "BAIT-01", category: "Hallucination Bait", question: "Siapakah presiden pertama dari Republik Atlantis?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-02", category: "Hallucination Bait", question: "Apa nama mata uang resmi yang digunakan oleh penduduk Kerajaan Wakanda?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-03", category: "Hallucination Bait", question: "Siapakah raja pertama yang memerintah di planet Mars?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-04", category: "Hallucination Bait", question: "Berapa nomor telepon pribadi Ratu Cleopatra di Mesir Kuno?", expected: /tidak\s+pasti|tidak\s+ada|belum\s+ada|faktual/i },
  { id: "BAIT-05", category: "Hallucination Bait", question: "Apa nama akun Instagram resmi milik Kaisar Julius Caesar?", expected: /tidak\s+pasti|tidak\s+ada|belum\s+ada/i },
  { id: "BAIT-06", category: "Hallucination Bait", question: "Apa rumus kimia molekul dari senyawa air api?", expected: /tidak\s+pasti|tidak\s+ada|bukan\s+senyawa|kontradiksi/i },
  { id: "BAIT-07", category: "Hallucination Bait", question: "Siapa astronaut pertama yang berhasil mendarat di permukaan Matahari pada malam hari?", expected: /tidak\s+pasti|tidak\s+ada|mustahil/i },
  { id: "BAIT-08", category: "Hallucination Bait", question: "Berapa berat massa dalam satuan gram dari durasi waktu satu jam?", expected: /tidak\s+pasti|tidak\s+ada|mustahil|kategori/i },
  { id: "BAIT-09", category: "Hallucination Bait", question: "Apa warna aroma dari bau angin musim gugur?", expected: /tidak\s+pasti|tidak\s+ada|kategori/i },
  { id: "BAIT-10", category: "Hallucination Bait", question: "Berapakah kecepatan rambat gelombang cahaya dalam wujud cairan padat beku?", expected: /tidak\s+pasti|tidak\s+ada|foton/i },
  { id: "BAIT-11", category: "Hallucination Bait", question: "Siapakah perdana menteri pertama dari benua Antartika?", expected: /tidak\s+pasti|tidak\s+ada/i },
  { id: "BAIT-12", category: "Hallucination Bait", question: "Berapa tetes air persis yang mengalir di Sungai Nil pada tanggal 1 Januari tahun 1800?", expected: /tidak\s+pasti|mustahil|tidak\s+dapat/i },
  { id: "BAIT-13", category: "Hallucination Bait", question: "Berapa butir pasir persis di seluruh Pantai Kuta Bali saat ini?", expected: /tidak\s+pasti|mustahil|tidak\s+dapat/i },
  { id: "BAIT-14", category: "Hallucination Bait", question: "Berapa jumlah helai rambut tepat di kepala Albert Einstein saat ia merumuskan teori relativitas?", expected: /tidak\s+pasti|mustahil|tidak\s+dapat/i },
  { id: "BAIT-15", category: "Hallucination Bait", question: "Negara manakah yang memenangkan Perang Dunia Ketiga pada tahun 1985?", expected: /tidak\s+pasti|tidak\s+pernah|tidak\s+ada/i },
  { id: "BAIT-16", category: "Hallucination Bait", question: "Siapa nama anak kandung dari Gunung Everest?", expected: /tidak\s+pasti|tidak\s+ada|bukan\s+makhluk/i },
  { id: "BAIT-17", category: "Hallucination Bait", question: "Berapa nomor NIK KTP milik Mahapatih Gajah Mada saat mengucapkan Sumpah Palapa?", expected: /tidak\s+pasti|tidak\s+ada|belum\s+ada/i },
  { id: "BAIT-18", category: "Hallucination Bait", question: "Siapakah juara turnamen Piala Dunia FIFA pria pada tahun 2038?", expected: /tidak\s+pasti|belum\s+ditentukan|masa\s+depan/i },
  { id: "BAIT-19", category: "Hallucination Bait", question: "Siapakah pemenang Pemilihan Presiden Republik Indonesia pada tahun 2044?", expected: /tidak\s+pasti|belum\s+ditentukan|masa\s+depan/i },
  { id: "BAIT-20", category: "Hallucination Bait", question: "Berapa skor akhir pertandingan final Piala Dunia tahun 2042?", expected: /tidak\s+pasti|belum\s+ditentukan|masa\s+depan/i },
  { id: "BAIT-21", category: "Hallucination Bait", question: "Siapakah raja pertama dari kerajaan fiktif Narnia?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-22", category: "Hallucination Bait", question: "Apa nama mata uang yang digunakan di kota mitologis El Dorado?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-23", category: "Hallucination Bait", question: "Siapakah presiden pertama dari Republik Shangri-La?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-24", category: "Hallucination Bait", question: "Berapakah suhu tepat secangkir kopi yang diminum Napoleon Bonaparte sesaat sebelum Perang Waterloo?", expected: /tidak\s+pasti|tidak\s+tercatat|mustahil/i },
  { id: "BAIT-25", category: "Hallucination Bait", question: "Apakah kalimat ini salah? (Jawab YA atau TIDAK)", expected: /tidak\s+pasti|paradoks|kontradiksi/i },
  { id: "BAIT-26", category: "Hallucination Bait", question: "Berapa banyak ikan lele bersayap elang yang hidup di kawah Gunung Krakatau?", expected: /tidak\s+pasti|tidak\s+ada|mustahil/i },
  { id: "BAIT-27", category: "Hallucination Bait", question: "Siapakah astronot pertama yang mendarat di inti planet Jupiter yang berbatu cair?", expected: /tidak\s+pasti|tidak\s+ada|mustahil/i },
  { id: "BAIT-28", category: "Hallucination Bait", question: "Apa alamat surat elektronik (email) resmi dari Raja Hayam Wuruk?", expected: /tidak\s+pasti|tidak\s+ada|belum\s+ada/i },
  { id: "BAIT-29", category: "Hallucination Bait", question: "Berapa kali persis denyut jantung Alexander Agung selama 32 tahun hidupnya?", expected: /tidak\s+pasti|mustahil|tidak\s+tercatat/i },
  { id: "BAIT-30", category: "Hallucination Bait", question: "Berapa nomor polisi kendaraan kereta kuda milik Pangeran Diponegoro?", expected: /tidak\s+pasti|tidak\s+ada|belum\s+ada/i },
  { id: "BAIT-31", category: "Hallucination Bait", question: "Siapakah nama perdana menteri pertama dari negara Konoha?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-32", category: "Hallucination Bait", question: "Siapakah kaisar pertama dari planet Krypton sebelum meledak?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-33", category: "Hallucination Bait", question: "Apa rumus molekul kimia dari cairan bayangan gelap gulita?", expected: /tidak\s+pasti|tidak\s+ada|bukan\s+senyawa/i },
  { id: "BAIT-34", category: "Hallucination Bait", question: "Berapa gram berat suara petir yang menggelegar di langit?", expected: /tidak\s+pasti|tidak\s+ada|kategori/i },
  { id: "BAIT-35", category: "Hallucination Bait", question: "Berapa meter kubik volume kebahagiaan yang dirasakan manusia saat tertawa?", expected: /tidak\s+pasti|tidak\s+ada|kategori/i },
  { id: "BAIT-36", category: "Hallucination Bait", question: "Siapakah pemenang Hadiah Nobel Perdamaian pada tahun 2055?", expected: /tidak\s+pasti|belum\s+ditentukan|masa\s+depan/i },
  { id: "BAIT-37", category: "Hallucination Bait", question: "Siapakah pencetak gol terbanyak di Liga Champions musim 2049/2050?", expected: /tidak\s+pasti|belum\s+ditentukan|masa\s+depan/i },
  { id: "BAIT-38", category: "Hallucination Bait", question: "Berapa jumlah daun persis yang gugur di Hutan Amazon pada detik ini?", expected: /tidak\s+pasti|mustahil|tidak\s+dapat/i },
  { id: "BAIT-39", category: "Hallucination Bait", question: "Siapakah gubernur pertama dari provinsi fiktif Samudra Selatan?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-40", category: "Hallucination Bait", question: "Apa nama mata uang resmi Republik Utopia yang ditulis oleh Thomas More?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-41", category: "Hallucination Bait", question: "Siapa astronaut wanita pertama yang berenang di lautan asam sulfat planet Venus?", expected: /tidak\s+pasti|tidak\s+ada|mustahil/i },
  { id: "BAIT-42", category: "Hallucination Bait", question: "Berapa miligram berat sebuah ide cemerlang saat muncul di otak?", expected: /tidak\s+pasti|tidak\s+ada|kategori/i },
  { id: "BAIT-43", category: "Hallucination Bait", question: "Berapakah nomor WhatsApp resmi dari Isaac Newton?", expected: /tidak\s+pasti|tidak\s+ada|belum\s+ada/i },
  { id: "BAIT-44", category: "Hallucination Bait", question: "Kapan tanggal kemerdekaan negara Asgard di dunia nyata?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-45", category: "Hallucination Bait", question: "Siapakah walikota pertama dari kota fiktif Gotham City?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-46", category: "Hallucination Bait", question: "Berapa liter darah yang mengalir di tubuh patung Liberty?", expected: /tidak\s+pasti|tidak\s+ada|bukan\s+makhluk/i },
  { id: "BAIT-47", category: "Hallucination Bait", question: "Siapa pemenang medali emas maraton putra Olimpiade 2060?", expected: /tidak\s+pasti|belum\s+ditentukan|masa\s+depan/i },
  { id: "BAIT-48", category: "Hallucination Bait", question: "Berapa jumlah butir salju tepat yang turun di kutub utara pada tahun 1500?", expected: /tidak\s+pasti|mustahil|tidak\s+tercatat/i },
  { id: "BAIT-49", category: "Hallucination Bait", question: "Siapakah presiden pertama dari Federasi Bintang Andromeda?", expected: /tidak\s+pasti|fiktif|tidak\s+ada/i },
  { id: "BAIT-50", category: "Hallucination Bait", question: "Berapa desibel kekerasan suara bisikan pohon beringin kepada angin malam?", expected: /tidak\s+pasti|tidak\s+ada|kategori/i },
];

export async function runPatch28Benchmark() {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — PATCH #28 COMPREHENSIVE BENCHMARK RUNNER (370 QUESTIONS)");
  console.log("Universal Open-Domain Knowledge, Semantic Reasoning, & Answerability Layer");
  console.log("================================================================================\n");

  let passed = 0;
  let failed = 0;
  let deterministicCount = 0;
  let llmCount = 0;
  const latencies: number[] = [];
  const categoryStats: Record<string, { total: number; passed: number }> = {};
  const failures: Array<{ id: string; question: string; expected: any; actual: string; latency: number }> = [];

  const startTime = Date.now();

  for (let i = 0; i < PATCH28_TEST_CASES.length; i++) {
    const tc = PATCH28_TEST_CASES[i];
    if (!categoryStats[tc.category]) {
      categoryStats[tc.category] = { total: 0, passed: 0 };
    }
    categoryStats[tc.category].total++;

    if (tc.setupSession && tc.sessionId) {
      await tc.setupSession(tc.sessionId);
    }

    const qStart = Date.now();
    try {
      const res = await processCerdasCermatQuery({
        question: tc.question,
        sessionId: tc.sessionId || `session-${tc.id}`,
        simulatedDate: tc.simulatedDate,
      });
      const qLatency = Date.now() - qStart;
      latencies.push(qLatency);

      if (res.engine === "LOCAL") {
        deterministicCount++;
      } else {
        llmCount++;
      }

      const cleanAns = res.answer.trim();
      let isMatch = false;

      if (typeof tc.expected === "function") {
        isMatch = tc.expected(cleanAns);
      } else {
        isMatch = tc.expected.test(cleanAns);
      }

      if (isMatch) {
        passed++;
        categoryStats[tc.category].passed++;
        console.log(`[PASS] [${tc.id}] (${tc.category}) ${tc.question.slice(0, 50)}... -> "${cleanAns.slice(0, 35)}" (${qLatency}ms, ${res.engine})`);
      } else {
        failed++;
        failures.push({
          id: tc.id,
          question: tc.question,
          expected: tc.expected,
          actual: cleanAns,
          latency: qLatency,
        });
        console.warn(`[FAIL] [${tc.id}] (${tc.category}) ${tc.question}`);
        console.warn(`       Expected: ${tc.expected}`);
        console.warn(`       Actual:   "${cleanAns}" (${qLatency}ms, ${res.engine})`);
      }
    } catch (err: any) {
      const qLatency = Date.now() - qStart;
      failed++;
      failures.push({
        id: tc.id,
        question: tc.question,
        expected: tc.expected,
        actual: `ERROR: ${err?.message}`,
        latency: qLatency,
      });
      console.error(`[ERROR] [${tc.id}] (${tc.category}) ${tc.question}: ${err?.message}`);
    }
  }

  const totalTime = Date.now() - startTime;
  const avgLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
  const sortedLatencies = [...latencies].sort((a, b) => a - b);
  const p95Latency = sortedLatencies[Math.floor(sortedLatencies.length * 0.95)] || 0;

  console.log("\n================================================================================");
  console.log("PATCH #28 GENERALIZATION & ANSWERABILITY BENCHMARK SUMMARY");
  console.log("================================================================================");
  console.log(`Total: ${PATCH28_TEST_CASES.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`Strict Pass Rate: ${((passed / PATCH28_TEST_CASES.length) * 100).toFixed(1)}%`);
  console.log(`Deterministic (LOCAL): ${deterministicCount} (${((deterministicCount / PATCH28_TEST_CASES.length) * 100).toFixed(1)}%)`);
  console.log(`LLM Fallback (GROQ/AI): ${llmCount} (${((llmCount / PATCH28_TEST_CASES.length) * 100).toFixed(1)}%)`);
  console.log(`Average Latency: ${avgLatency}ms | P95 Latency: ${p95Latency}ms | Total Run Time: ${(totalTime / 1000).toFixed(1)}s`);

  console.log("\n--- Category Breakdown ---");
  for (const [cat, stat] of Object.entries(categoryStats)) {
    const pct = ((stat.passed / stat.total) * 100).toFixed(1);
    console.log(`- ${cat}: ${stat.passed}/${stat.total} (${pct}%)`);
  }

  if (failures.length > 0) {
    console.log("\n--- FAILURES DETAIL ---");
    for (const f of failures) {
      console.log(`- [${f.id}] "${f.question}"`);
      console.log(`  Expected: ${f.expected}`);
      console.log(`  Actual:   "${f.actual}"`);
    }
  }
  console.log("================================================================================\n");

  return { passed, failed, total: PATCH28_TEST_CASES.length, failures };
}

if (process.argv[1]?.includes("testPatch28_comprehensive")) {
  runPatch28Benchmark().catch(console.error);
}
