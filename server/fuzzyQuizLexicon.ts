/**
 * FUZZY QUIZ LEXICON & SEMANTIC-SAFE TYPO NORMALIZER
 * Location: server/fuzzyQuizLexicon.ts
 *
 * Provides ultra-fast (<0.2ms), semantic-preserving typo & code-switching
 * normalization for messy Discord quiz queries:
 * - O(1) bypass for clean standard Indonesian/English words & known entities
 * - Damerau-Levenshtein (handles swaps/transpositions, drops, extra chars)
 * - Vowel-drop consonant skeleton matching (e.g. jepng -> Jepang, sgtg -> segitiga)
 * - Stretched-letter deduplication fallback (e.g. pnemuu -> penemu, lmpuu -> lampu)
 * - Safe joined-word splitting (e.g. ibukotajepang -> ibu kota jepang)
 * - Strict anti-conflation & intent-preservation guards (never swaps siapa<->apa,
 *   kapan<->kenapa, jumlah<->penjumlahan, nitrit<->nitrat, mitosis<->meiosis, etc.)
 */

export interface LexiconEntry {
  canonical: string;
  skeleton: string;
  collapsed: string;
  intentGroup?: "WHO" | "WHAT" | "WHEN" | "WHERE" | "WHY" | "HOW_MANY" | "HOW" | "OP_ADD" | "NEGATION";
  preserveCase?: string; // e.g. "Indonesia", "Jepang"
}

export function consonantSkeleton(word: string): string {
  const lower = word.toLowerCase();
  if (!lower) return "";
  // Keep initial vowel if word starts with one (helps distinguish ap vs p, ibukota vs bkt), strip inner vowels, collapse double consonants
  const chars = lower.split("");
  let out = chars[0];
  for (let i = 1; i < chars.length; i++) {
    const ch = chars[i];
    if ("aeiou".includes(ch)) continue;
    if (ch !== out[out.length - 1]) {
      out += ch;
    }
  }
  return out;
}

export function collapseRepeatedLetters(word: string): string {
  return word.toLowerCase().replace(/([a-z])\1+/g, "$1");
}

/**
 * Optimal string alignment / Damerau-Levenshtein distance with early cutoff.
 */
// Reusable flat row buffers for words up to 63 chars (avoids per-call 2D array allocations)
const DL_BUF_SIZE = 64;
const dlRow0 = new Int32Array(DL_BUF_SIZE);
const dlRow1 = new Int32Array(DL_BUF_SIZE);
const dlRow2 = new Int32Array(DL_BUF_SIZE);

export function damerauLevenshtein(a: string, b: string, maxDist = 3): number {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev2 = lenB < DL_BUF_SIZE ? dlRow0 : new Int32Array(lenB + 1);
  let prev1 = lenB < DL_BUF_SIZE ? dlRow1 : new Int32Array(lenB + 1);
  let curr = lenB < DL_BUF_SIZE ? dlRow2 : new Int32Array(lenB + 1);

  for (let j = 0; j <= lenB; j++) prev1[j] = j;

  for (let i = 1; i <= lenA; i++) {
    curr[0] = i;
    let rowMin = maxDist + 1;
    const ai = a.charCodeAt(i - 1);
    const aiPrev = i > 1 ? a.charCodeAt(i - 2) : -1;
    for (let j = 1; j <= lenB; j++) {
      const bj = b.charCodeAt(j - 1);
      const cost = ai === bj ? 0 : 1;
      const del = prev1[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev1[j - 1] + cost;
      let val = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub);
      if (i > 1 && j > 1 && ai === b.charCodeAt(j - 2) && aiPrev === bj) {
        const trans = prev2[j - 2] + 1;
        if (trans < val) val = trans;
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist + 1 && i < lenA - 1) {
      return maxDist + 1;
    }
    const tmp = prev2;
    prev2 = prev1;
    prev1 = curr;
    curr = tmp;
  }
  return prev1[lenB];
}

function bigramDice(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const mapA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    mapA.set(bg, (mapA.get(bg) || 0) + 1);
  }
  let overlap = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const cnt = mapA.get(bg) || 0;
    if (cnt > 0) {
      overlap++;
      mapA.set(bg, cnt - 1);
    }
  }
  return (2 * overlap) / (a.length - 1 + (b.length - 1));
}

// Words that are already valid and MUST NEVER be altered by fuzzy matching
export const CLEAN_PASS_THROUGH_SET = new Set<string>([
  // Kata baku yang mirip kata kuis lain ("pasir"/"Paris", "korban"/"karbon", "tangga"/"tanggal")
  "tangga", "fisik", "korban", "pasir", "tunggal", "kasar", "geografis", "terjatuh", "lampau", "taat", "tersebar", "tindak",
  "sapaan", "sarang", "penciptaan", "kebanggaan", "biologis", "atrium", "searah", "menggabungkan", "bilang", "helm", "untukku", "passing",
  "bahas", "hewani", "tanggul", "basil", "bahasan", "grasi", "tuhan", "ambang", "dikenali", "kapang", "lamban", "enggan",
  "ditekan", "permata", "penggarap", "menggapai", "setrika", "fisikal", "angkara", "unggah", "unggak", "tanggap", "tanggung", "lamang",
  "komuter", "menapa", "pasar", "paras", "karbon", "pesisir", "perkara", "parah", "darah", "sejajar", "terbawa", "terjauh",
  "kaisar", "kisar", "kiasan", "pencipta", "tanggalan", "tenggat", "genggam", "rangka", "angka", "sangkar", "bangkai", "lampu",
  "lampung", "tanda", "tandan", "kandungan", "sapi", "kapas", "karat", "kerat", "serikat", "sekarat", "garis", "gerakan",
  "gurih", "gurun", "guru", "jarak", "jarang", "jerami", "jeruk", "benda", "bendera", "bandara", "beruang", "peluang",
  "petang", "petani", "pertanda", "pertiwi", "peranan", "perantara", "penduduk", "pendidik", "pemilik", "pemuda", "pemudi", "penambang",
  "penumpang", "tambang", "timbang", "tumbang",
  // Question & function words
  "apa", "apakah", "apaan", "siapa", "siapakah", "kapan", "kapankah", "dimana", "di", "mana", "manakah",
  "kemana", "darimana", "kenapa", "mengapa", "bagaimana", "bagaimanakah", "berapa", "berapakah",
  "yang", "dari", "dalam", "pada", "untuk", "dengan", "kepada", "oleh", "tentang", "sebagai", "antara",
  "adalah", "merupakan", "ialah", "yaitu", "yakni", "jadi", "menjadi", "disebut", "dikenal", "artinya", "arti", "makna",
  "bukan", "bukanlah", "tidak", "tak", "kecuali", "selain", "tanpa", "jangan", "belum", "sudah", "akan", "sedang",
  "dan", "atau", "serta", "tetapi", "tapi", "karena", "sebab", "jika", "bila", "apabila", "kalau", "saat", "ketika",
  "itu", "ini", "tersebut", "nya", "kita", "kami", "saya", "aku", "kamu", "anda", "mereka", "dia", "ia", "beliau",
  "sebutan", "julukan", "panggilan", "pengertian", "definisi", "kepanjangan", "singkatan", "akronim",
  "kegunaan", "satuan", "besaran", "rumusan", "pilihan", "jawaban", "urutan", "susunan", "peranan",
  "batasan", "aturan", "perhitungan", "ketinggian", "kedalaman", "ketebalan", "kepadatan",
  "sebutkan", "jelaskan", "hitung", "hitunglah", "tentukan", "carilah", "pilih", "pilihlah", "berikan", "tuliskan",
  "paling", "sangat", "lebih", "kurang", "sama", "hanya", "tepat", "benar", "betul", "salah", "ya", "pasti",
  "siap", "kota", "desa", "daerah", "wilayah", "tempat", "lokasi", "letak", "letakkan", "posisi", "asal", "berasal",
  "nama", "namanya", "istilah", "kata", "kalimat", "huruf", "angka", "nomor", "nilai", "hasil", "hasilnya",
  "beda", "bedanya", "perbedaan", "persamaan", "secara", "singkat", "jelas", "lengkap", "murni", "alami", "buatan",
  "utama", "penting", "dasar", "pokok", "bagian", "fungsi", "manfaat", "akibat", "penyebab", "proses", "tahap",
  "jenis", "macam", "contoh", "ciri", "sifat", "struktur", "lapisan", "cabang", "konsep", "prinsip", "cara", "bahan", "benda", "zat",
  "bentuk", "ukuran", "warna", "suara", "bunyi", "gerak", "jarak", "waktu", "keadaan", "kondisi", "hubungan", "pengaruh", "peran", "tujuan",
  "berfungsi", "mengandung", "terdiri", "terjadi", "terbentuk", "dibentuk", "mengalami", "melakukan", "mengubah", "berubah", "bergerak",
  "hidup", "tumbuh", "berkembang", "bernapas", "berwarna", "tinggal", "mati", "panas", "dingin", "tinggi", "rendah", "panjang", "pendek",
  "luas", "sempit", "cepat", "lambat", "dekat", "jauh", "kuat", "lemah", "keras", "lunak", "cair", "padat", "besar", "kecil", "baru", "lama",
  "darat", "buah", "semua", "berikut", "pembelahan", "identik", "menemukan", "menciptakan", "mematenkan", "merumuskan", "menulis", "mengarang", "mendirikan", "membangun", "menghasilkan", "memiliki", "menyebabkan", "memompa", "mengikat", "membutuhkan", "memerlukan", "membagi",

  // Intent-sensitive & math tokens (strictly protected from conflation)
  "jumlah", "penjumlahan", "pengurangan", "perkalian", "pembagian", "total", "selisih", "sisa", "rata",
  "tambah", "ditambah", "kurang", "dikurangi", "kali", "dikali", "bagi", "dibagi", "pangkat", "akar", "kuadrat", "kubik",
  "faktorial", "logaritma", "persen", "persentase", "diskon", "untung", "rugi", "bunga", "perbandingan", "rasio",
  "pecahan", "desimal", "bilangan", "prima", "genap", "ganjil", "bulat", "asli", "cacah", "positif", "negatif",
  "segitiga", "persegi", "lingkaran", "balok", "kubus", "tabung", "kerucut", "bola", "prisma", "limas", "trapesium",
  "sudut", "sisi", "panjang", "lebar", "tinggi", "luas", "keliling", "volume", "diameter", "jari", "peluang", "kombinasi", "permutasi",
  "deret", "barisan", "suku", "poligon", "dodekagon", "oktagon", "heksagon", "pentagon", "trigonometri",

  // Anti-conflation protected science/geography/history pairs
  "nitrit", "nitrat", "mitosis", "meiosis", "arteri", "vena", "anoda", "katoda", "eksoterm", "endoterm",
  "klorofil", "kloroplas", "xantofil", "karotenoid", "ptialin", "amilase", "pepsin", "tripsin", "lipase", "renin",
  "eritrosit", "leukosit", "trombosit", "simbiosis", "sinonim", "antonim", "homonim", "polisemi",
  "otot", "otak", "atom", "ion", "isotop", "isobar", "isoton", "proton", "neutron", "elektron",
  "kation", "anion", "skorbut", "rakitis", "pelagra", "beriberi", "osteoporosis",
  "iran", "irak", "mali", "bali", "austria", "australia", "slovakia", "slovenia", "rusia", "prusia",

  // Core curriculum nouns & adjectives
  "ibu", "ibukota", "negara", "provinsi", "benua", "pulau", "samudra", "samudera", "laut", "selat", "teluk",
  "gunung", "pegunungan", "sungai", "danau", "gurun", "palung", "terusan", "lembah", "dataran", "khatulistiwa", "ekuator",
  "planet", "bintang", "matahari", "tata", "surya", "satelit", "asteroid", "komet", "galaksi", "rotasi", "revolusi", "gerhana",
  "hewan", "binatang", "fauna", "tumbuhan", "tanaman", "flora", "mamalia", "reptil", "amfibi", "unggas", "burung", "ikan", "serangga",
  "organ", "organel", "jaringan", "sistem", "pernapasan", "pencernaan", "peredaran", "ekskresi", "saraf", "rangka",
  "jantung", "paru", "lambung", "usus", "ginjal", "hati", "pankreas", "kulit", "mata", "telinga", "hidung", "mulut", "lidah",
  "tulang", "femur", "humerus", "kalsium", "vitamin", "protein", "karbohidrat", "lemak", "glukosa", "enzim", "hormon", "insulin",
  "fotosintesis", "respirasi", "transpirasi", "metamorfosis", "evolusi", "ekosistem", "rantai", "makanan", "jaring",
  "cahaya", "air", "udara", "api", "tanah", "batu", "besi", "emas", "perak", "tembaga", "raksa", "merkuri", "timah", "aluminium",
  "oksigen", "hidrogen", "nitrogen", "karbon", "dioksida", "helium", "neon", "argon", "natrium", "kalium", "magnesium", "fosfor", "belerang", "sulfur", "litium", "silikon", "klorin", "platina", "titanium", "uranium", "yodium", "iodium", "nikel", "kobalt", "mangan", "seng", "garam", "asam", "basa", "netral",
  "terkenal", "populer", "cincin", "mencolok", "sekitar", "selama", "berdasarkan", "sebagian", "seluruh", "setiap", "beberapa", "sering", "selalu", "biasanya", "umumnya", "terlihat", "berasal", "wajib", "harus", "boleh", "dapat", "mampu", "perlu", "telah", "masih",
  "gravitasi", "gaya", "energi", "daya", "usaha", "momentum", "impuls", "kecepatan", "percepatan", "massa", "berat", "suhu", "kalor",
  "listrik", "magnet", "elektromagnetik", "gelombang", "frekuensi", "tekanan", "arus", "tegangan", "hambatan", "hukum", "teori", "relativitas",
  "tokoh", "penemu", "pencipta", "penulis", "pengarang", "pelukis", "ilmuwan", "pahlawan", "nasional", "proklamator",
  "presiden", "wakil", "raja", "ratu", "kaisar", "sultan", "perdana", "menteri", "gubernur", "walikota",
  "perang", "dunia", "kemerdekaan", "proklamasi", "revolusi", "reformasi", "konferensi", "perjanjian", "kerajaan", "kesultanan",
  "sejarah", "geografi", "biologi", "fisika", "kimia", "matematika", "astronomi", "ekonomi", "sosiologi", "teknologi", "kebudayaan",
  "lagu", "kebangsaan", "wajib", "alat", "musik", "tradisional", "tarian", "tari", "senjata", "rumah", "adat", "pakaian", "candi",
  "mata", "uang", "valuta", "bahasa", "resmi", "bendera", "lambang", "simbol", "unsur", "rumus", "senyawa", "campuran",
  "telepon", "lampu", "pijar", "pesawat", "terbang", "radio", "televisi", "komputer", "internet", "mesin", "uap", "cetak",
  "dinamit", "penisilin", "antibiotik", "vaksin", "baterai", "mikroskop", "teleskop", "termometer", "barometer", "kompas",
  "pertama", "kedua", "ketiga", "keempat", "kelima", "terakhir", "terbesar", "terkecil", "terluas", "tertinggi", "terpanjang",
  "terpendek", "tercepat", "terlambat", "terdekat", "terjauh", "terpanas", "terdingin", "terdalam", "terpadat", "terbanyak",
  "ditemukan", "diciptakan", "dipatenkan", "dirumuskan", "ditulis", "dikarang", "didirikan", "dibangun", "dimakamkan", "berada", "terletak",
  "menghubungkan", "memisahkan", "mengelilingi", "beribu", "beribukota", "bermata", "tahun", "tanggal", "bulan", "hari", "abad", "era",

  // Countries, continents, oceans, cities & figures
  "indonesia", "malaysia", "singapura", "thailand", "filipina", "brunei", "vietnam", "laos", "kamboja", "myanmar", "timor", "leste",
  "jepang", "korea", "selatan", "utara", "china", "tiongkok", "india", "pakistan", "arab", "saudi", "turki", "mesir", "maroko",
  "amerika", "serikat", "inggris", "britania", "raya", "prancis", "perancis", "jerman", "italia", "spanyol", "portugal", "belanda",
  "belgia", "swiss", "swedia", "norwegia", "finlandia", "denmark", "polandia", "yunani", "rusia", "ukraina", "kanada", "brasil", "brazil",
  "argentina", "chili", "peru", "kolombia", "meksiko", "australia", "selandia", "baru", "afrika", "asia", "eropa", "antartika",
  "pasifik", "atlantik", "hindia", "arktik", "mediterania", "merah", "hitam", "jawa", "sumatra", "sumatera", "kalimantan", "sulawesi", "papua", "bali",
  "jakarta", "bandung", "surabaya", "semarang", "yogyakarta", "medan", "palembang", "makassar", "denpasar", "blitar", "magelang",
  "tokyo", "seoul", "beijing", "bangkok", "hanoi", "manila", "kuala", "lumpur", "riyadh", "ankara", "kairo", "paris", "london",
  "berlin", "roma", "madrid", "lisbon", "amsterdam", "athena", "moskow", "ottawa", "canberra", "brasilia", "washington", "sydney", "istanbul",
  "soekarno", "sukarno", "hatta", "mohammad", "soeharto", "habibie", "gusdur", "megawati", "jokowi", "prabowo", "kartini", "pattimura", "diponegoro",
  "einstein", "albert", "newton", "isaac", "edison", "thomas", "alva", "bell", "alexander", "graham", "tesla", "nikola",
  "marconi", "guglielmo", "wright", "fleming", "darwin", "charles", "galileo", "galilei", "curie", "marie", "mendeleev",
  "aristoteles", "plato", "socrates", "napoleon", "bonaparte", "columbus", "mandela", "nelson", "gandhi", "shakespeare",
  "borobudur", "prambanan", "monas", "eiffel", "piramida", "everest", "kilimanjaro", "nil", "amazon", "kapuas", "suez", "panama", "sahara", "gobi",

  // Common English words (so mixed ID-EN or pure EN queries pass cleanly)
  "what", "whats", "who", "whom", "whose", "where", "when", "why", "which", "how", "many", "much",
  "is", "are", "was", "were", "the", "a", "an", "of", "in", "on", "at", "to", "for", "from", "by", "with", "into",
  "and", "or", "not", "except", "without", "capital", "city", "country", "continent", "ocean", "sea", "river", "mountain",
  "planet", "sun", "moon", "earth", "mars", "jupiter", "saturn", "venus", "mercury", "uranus", "neptune", "solar", "system",
  "largest", "biggest", "longest", "highest", "fastest", "smallest", "closest", "deepest", "first", "second", "third",
  "invented", "discovered", "created", "wrote", "author", "inventor", "founder", "president", "king", "emperor",
  "currency", "language", "official", "national", "symbol", "element", "chemical", "formula", "atomic", "number",
  "prime", "even", "odd", "sum", "total", "difference", "product", "quotient", "percent", "percentage", "square", "root",
  "cube", "factorial", "times", "plus", "minus", "divided", "area", "perimeter", "volume", "angle", "triangle", "circle",
  "water", "oxygen", "hydrogen", "nitrogen", "carbon", "gold", "silver", "iron", "copper", "mercury", "acid", "salt",
  "light", "bulb", "telephone", "phone", "airplane", "electricity", "gravity", "relativity", "evolution", "penicillin",
  "photosynthesis", "chlorophyll", "chloroplast", "mitochondria", "cell", "blood", "heart", "brain", "lung", "lungs", "kidney", "liver", "stomach", "bone",
  "animal", "animals", "plant", "plants", "mammal", "mammals", "reptile", "bird", "fish", "insect", "human",
  "japan", "france", "germany", "italy", "spain", "england", "united", "states", "china", "russia", "egypt", "brazil", "india", "turkey", "canada",
  "mean", "meaning", "translate", "translation", "english", "indonesian", "true", "false",

  // Valid KBBI vocabulary protected from false fuzzy corrections (Priority 1 + common quiz words)
  "kapal", "ketua", "pelangi", "lirik", "berupa", "tangan",
  "lampau", "jamak", "tunggal", "kerja", "benda", "sifat", "dasar", "perbandingan",
  "layar", "badan", "pengawas", "obat", "gedung", "opera", "atap", "atapnya", "berbentuk",
  "kadal", "raksasa", "purba", "daun", "lontar", "tepung", "sagu", "nangka", "muda", "santan",
  "raket", "kok", "pewayangan", "satuan", "kromosom", "resipien", "benang", "putik",
  "telegraf", "nirkabel", "patih", "konstantinopel", "utsmaniyah", "menguap", "mengembun",
  "menyerap", "bermuatan", "membentuk", "memainkan", "pihak", "bapak", "bulu", "sayap",
  "pantai", "makam", "marmer", "putih", "kuning", "hijau", "biru", "hitam", "coklat",
  "jingga", "ungu", "ujian", "siswa", "buku", "harga", "diskon", "jam", "menit", "detik",
  "rusuk", "miring", "atmosfer", "radiasi", "sinar", "berbahaya", "pembakaran", "jenazah",
  "umat", "novel", "tiup", "bambu", "beregu", "putra", "putri", "kejuaraan", "bulutangkis",
  "sila", "dasawarsa", "lembaga", "kemanusiaan", "kekurangan", "gangguan", "penglihatan",
  "pembekuan", "terluka", "perubahan", "wujud", "besaran", "potensial", "inti", "subatomik",
  "netral", "penghasil", "serbuk", "sari", "betina", "kelamin", "tiga", "dua", "empat", "lima",
  "enam", "tujuh", "delapan", "sembilan", "sepuluh", "seratus", "seribu", "mineral", "logam",
  "hemoglobin", "permukaan", "efek", "kaca", "ekstrem", "vulkanik", "puncak", "kapitan",
  "wanita", "gigih", "melawan", "koperasi", "pendidikan", "organisasi", "pergerakan",
  "konferensi", "maritim", "nusantara", "berpusat", "mengucapkan", "penjelajah", "pelayarannya",
  "membuka", "kontak", "insinyur", "menyempurnakan", "penggerak", "industri", "jatuh",
  "pidato", "membangkitkan", "semangat", "magma", "lava", "mendingin", "membeku", "batuan",
  "beku", "sedimen", "metamorf", "kapur", "berkembang", "biak", "melahirkan", "vivipar",
  "ovipar", "ovovivipar", "bercorak", "islam", "hindu", "buddha", "taman", "dijuluki",
  "julukan", "dibacakan", "diperingati", "digunakan", "disajikan", "terbuat", "diselenggarakan",
  "diucapkan", "dimainkan", "melakukan", "membantu", "mengukur", "menyimpan", "mengendalikan",
  "menerima", "pari", "utara", "barat", "timur", "malam", "siang", "pagi", "sore",
  "anak", "orang", "guru", "murid", "meja", "kursi", "pintu", "dinding", "jalan", "mobil", "kereta",
]);

// Curated fuzzy correction targets with semantic intent isolation
const RAW_LEXICON_SPECS: Array<{ w: string; intent?: LexiconEntry["intentGroup"]; preserveCase?: string }> = [
  // Question Words (Strict intent-locked)
  { w: "siapa", intent: "WHO" },
  { w: "siapakah", intent: "WHO" },
  { w: "apa", intent: "WHAT" },
  { w: "apakah", intent: "WHAT" },
  { w: "kapan", intent: "WHEN" },
  { w: "kapankah", intent: "WHEN" },
  { w: "dimana", intent: "WHERE" },
  { w: "manakah", intent: "WHERE" },
  { w: "kenapa", intent: "WHY" },
  { w: "mengapa", intent: "WHY" },
  { w: "berapa", intent: "HOW_MANY" },
  { w: "berapakah", intent: "HOW_MANY" },
  { w: "bagaimana", intent: "HOW" },
  { w: "jumlah", intent: "HOW_MANY" },
  { w: "penjumlahan", intent: "OP_ADD" },
  { w: "bukan", intent: "NEGATION" },
  { w: "kecuali", intent: "NEGATION" },
  { w: "tidak", intent: "NEGATION" },

  // High-frequency connectors & quiz actions
  { w: "yang" }, { w: "adalah" }, { w: "merupakan" }, { w: "dengan" }, { w: "untuk" }, { w: "karena" },
  { w: "tersebut" }, { w: "sebutkan" }, { w: "jelaskan" }, { w: "hitunglah" }, { w: "tentukan" },
  { w: "termasuk" }, { w: "berikut" }, { w: "disebut" }, { w: "dikenal" }, { w: "artinya" }, { w: "maksud" },
  { w: "ditemukan" }, { w: "diciptakan" }, { w: "dipatenkan" }, { w: "dirumuskan" }, { w: "dimakamkan" },
  { w: "menghubungkan" }, { w: "memisahkan" }, { w: "menghasilkan" }, { w: "menggunakan" }, { w: "memompa" },
  { w: "berfungsi" }, { w: "proses" }, { w: "membagi" }, { w: "menjadi" }, { w: "belahan" },

  // Roles / entities
  { w: "tokoh" }, { w: "penemu" }, { w: "pencipta" }, { w: "penulis" }, { w: "pengarang" }, { w: "pendiri" },
  { w: "ilmuwan" }, { w: "pahlawan" }, { w: "presiden" }, { w: "proklamator" }, { w: "kaisar" }, { w: "sultan" },
  { w: "ibukota" }, { w: "negara" }, { w: "provinsi" }, { w: "benua" }, { w: "samudra" }, { w: "pulau" },
  { w: "gunung" }, { w: "pegunungan" }, { w: "sungai" }, { w: "danau" }, { w: "gurun" }, { w: "terusan" },
  { w: "garis" }, { w: "bumi" }, { w: "utara" }, { w: "selatan" }, { w: "khatulistiwa" }, { w: "ekuator" },

  // Superlatives & ordinals
  { w: "paling" }, { w: "pertama" }, { w: "kedua" }, { w: "ketiga" },
  { w: "terbesar" }, { w: "terluas" }, { w: "tertinggi" }, { w: "terpanjang" }, { w: "tercepat" },
  { w: "terkecil" }, { w: "terdekat" }, { w: "terjauh" }, { w: "terpanas" }, { w: "terdalam" }, { w: "terbanyak" },

  // Math & Geometry
  { w: "hasil" }, { w: "matematika" }, { w: "segitiga" }, { w: "persegi" }, { w: "lingkaran" }, { w: "trapesium" },
  { w: "keliling" }, { w: "volume" }, { w: "diameter" }, { w: "sudut" }, { w: "bilangan" }, { w: "pecahan" },
  { w: "persentase" }, { w: "faktorial" }, { w: "logaritma" }, { w: "kuadrat" }, { w: "dikurangi" }, { w: "ditambah" },
  { w: "dikali" }, { w: "dibagi" }, { w: "perkalian" }, { w: "pembagian" }, { w: "pengurangan" }, { w: "peluang" },

  // Science, Biology, Physics, Chemistry, Astronomy
  { w: "gravitasi" }, { w: "relativitas" }, { w: "fotosintesis" }, { w: "respirasi" }, { w: "metamorfosis" },
  { w: "klorofil" }, { w: "kloroplas" }, { w: "mitokondria" }, { w: "pankreas" }, { w: "lambung" },
  { w: "jantung" }, { w: "ginjal" }, { w: "mamalia" }, { w: "reptil" }, { w: "amfibi" }, { w: "unggas" },
  { w: "hewan" }, { w: "tumbuhan" }, { w: "manusia" }, { w: "tubuh" }, { w: "darah" }, { w: "organ" }, { w: "organel" },
  { w: "oksigen" }, { w: "hidrogen" }, { w: "nitrogen" }, { w: "karbon" }, { w: "natrium" }, { w: "helium" },
  { w: "lambang" }, { w: "unsur" }, { w: "kimia" }, { w: "fisika" }, { w: "biologi" }, { w: "senyawa" },
  { w: "planet" }, { w: "matahari" }, { w: "satelit" }, { w: "tata" }, { w: "surya" }, { w: "rotasi" }, { w: "revolusi" },
  { w: "listrik" }, { w: "magnet" }, { w: "cahaya" }, { w: "kecepatan" }, { w: "temperatur" },

  // History, Culture, Technology
  { w: "sejarah" }, { w: "geografi" }, { w: "proklamasi" }, { w: "kemerdekaan" }, { w: "kerajaan" }, { w: "kesultanan" },
  { w: "telepon" }, { w: "lampu" }, { w: "pijar" }, { w: "pesawat" }, { w: "komputer" }, { w: "penisilin" },
  { w: "dinamit" }, { w: "baterai" }, { w: "vaksin" }, { w: "kebangsaan" }, { w: "tradisional" }, { w: "bahasa" },
  { w: "tahun" }, { w: "tanggal" }, { w: "sekarang" }, { w: "kebudayaan" },

  // Major Countries / Capitals / Figures
  { w: "indonesia", preserveCase: "Indonesia" },
  { w: "jepang", preserveCase: "Jepang" },
  { w: "prancis", preserveCase: "Prancis" },
  { w: "inggris", preserveCase: "Inggris" },
  { w: "jerman", preserveCase: "Jerman" },
  { w: "belanda", preserveCase: "Belanda" },
  { w: "amerika", preserveCase: "Amerika" },
  { w: "serikat", preserveCase: "Serikat" },
  { w: "tiongkok", preserveCase: "Tiongkok" },
  { w: "australia", preserveCase: "Australia" },
  { w: "brasil", preserveCase: "Brasil" },
  { w: "kanada", preserveCase: "Kanada" },
  { w: "italia", preserveCase: "Italia" },
  { w: "spanyol", preserveCase: "Spanyol" },
  { w: "thailand", preserveCase: "Thailand" },
  { w: "malaysia", preserveCase: "Malaysia" },
  { w: "singapura", preserveCase: "Singapura" },
  { w: "filipina", preserveCase: "Filipina" },
  { w: "vietnam", preserveCase: "Vietnam" },
  { w: "jakarta", preserveCase: "Jakarta" },
  { w: "tokyo", preserveCase: "Tokyo" },
  { w: "london", preserveCase: "London" },
  { w: "paris", preserveCase: "Paris" },
  { w: "berlin", preserveCase: "Berlin" },
  { w: "canberra", preserveCase: "Canberra" },
  { w: "brasilia", preserveCase: "Brasilia" },
  { w: "ankara", preserveCase: "Ankara" },
  { w: "moskow", preserveCase: "Moskow" },
  { w: "soekarno", preserveCase: "Soekarno" },
  { w: "pattimura", preserveCase: "Pattimura" },
  { w: "einstein", preserveCase: "Einstein" },
  { w: "edison", preserveCase: "Edison" },
  { w: "newton", preserveCase: "Newton" },
  { w: "fleming", preserveCase: "Fleming" },
  { w: "galileo", preserveCase: "Galileo" },
  { w: "borobudur", preserveCase: "Borobudur" },
  { w: "jupiter", preserveCase: "Jupiter" },
  { w: "saturnus", preserveCase: "Saturnus" },
  { w: "merkurius", preserveCase: "Merkurius" },
  { w: "neptunus", preserveCase: "Neptunus" },
  { w: "everest", preserveCase: "Everest" },
];

export const FUZZY_LEXICON: LexiconEntry[] = RAW_LEXICON_SPECS.map((item) => ({
  canonical: item.w,
  skeleton: consonantSkeleton(item.w),
  collapsed: collapseRepeatedLetters(item.w),
  intentGroup: item.intent,
  preserveCase: item.preserveCase,
}));

// Fast index by consonant skeleton for O(1) lookup on vowel-dropped abbreviations
const SKELETON_INDEX = new Map<string, LexiconEntry[]>();
const COLLAPSED_INDEX = new Map<string, LexiconEntry[]>();
for (const entry of FUZZY_LEXICON) {
  const skList = SKELETON_INDEX.get(entry.skeleton) || [];
  skList.push(entry);
  SKELETON_INDEX.set(entry.skeleton, skList);

  const clList = COLLAPSED_INDEX.get(entry.collapsed) || [];
  clList.push(entry);
  COLLAPSED_INDEX.set(entry.collapsed, clList);
}

// Strict anti-conflation sets: if a typo token is within dist <= 2 of >=2 distinct members of any group, refuse fuzzy rewrite
const CONFUSABLE_GROUPS: string[][] = [
  ["nitrit", "nitrat"],
  ["mitosis", "meiosis"],
  ["arteri", "vena"],
  ["anoda", "katoda"],
  ["eksoterm", "endoterm"],
  ["klorofil", "kloroplas"],
  ["otot", "otak"],
  ["atom", "ion"],
  ["proton", "neutron", "elektron"],
  ["kation", "anion"],
  ["iran", "irak"],
  ["mali", "bali"],
  ["rusia", "prusia"],
  ["jumlah", "penjumlahan"],
  ["kapan", "kenapa"],
  ["siapa", "apa"],
  ["dimana", "berapa"],
  ["proklamasi", "reformasi"],
];

function isAmbiguousConfusable(token: string, matchedCanonical: string, matchedDist = 1): boolean {
  const lower = token.toLowerCase();
  const threshold = Math.min(2, Math.max(1, matchedDist));
  for (const group of CONFUSABLE_GROUPS) {
    if (!group.includes(matchedCanonical)) continue;
    let closeCount = 0;
    for (const member of group) {
      const d = damerauLevenshtein(lower, member, 2);
      if (d <= threshold) closeCount++;
    }
    if (closeCount >= 2) return true;
  }
  return false;
}

// Allowed compound splits for concatenated quiz tokens (missing spaces)
const JOINABLE_LEFT_PARTS = new Set([
  "ibu", "siapa", "apa", "berapa", "dimana", "kapan", "penemu", "pencipta", "penulis",
  "planet", "negara", "gunung", "sungai", "hewan", "mata", "tata", "luas", "keliling",
  "suhu", "unsur", "lambang", "bahasa", "selat", "candi", "bendera", "lagu", "hukum",
]);
const JOINABLE_RIGHT_PARTS = new Set([
  "kota", "penemu", "pencipta", "penulis", "presiden", "hasil", "jumlah", "akar",
  "jepang", "indonesia", "prancis", "inggris", "amerika", "jerman", "belanda", "china", "tiongkok", "rusia",
  "telepon", "lampu", "listrik", "gravitasi", "terbesar", "terluas", "tertinggi", "terpanjang", "tercepat",
  "uang", "surya", "segitiga", "persegi", "lingkaran", "kamar", "kimia", "inggrisnya", "indonesianya", "newton", "borobudur",
]);

const MAX_LEXICON_MEMO = 1024;
const splitTokenMemo = new Map<string, string | null>();
const fuzzyTokenMemo = new Map<string, FuzzyMatchResult | null>();

function setBoundedMemo<K, V>(map: Map<K, V>, key: K, value: V): V {
  if (map.size >= MAX_LEXICON_MEMO) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
  return value;
}

export function trySplitJoinedQuizToken(token: string): string | null {
  const lower = token.toLowerCase();
  if (lower.length < 7 || lower.length > 28) return null;
  if (CLEAN_PASS_THROUGH_SET.has(lower)) return null;

  // Special common multi-word compounds
  if (lower === "ibukota" || lower === "ibukta") return "ibu kota";
  if (lower === "tatasurya") return "tata surya";
  if (lower === "matauang") return "mata uang";

  if (splitTokenMemo.has(lower)) {
    return splitTokenMemo.get(lower) ?? null;
  }

  for (let splitAt = 3; splitAt <= lower.length - 3; splitAt++) {
    const leftRaw = lower.slice(0, splitAt);
    const isIbuKotaPrefix = leftRaw === "ibukota" || leftRaw === "ibukta";
    const leftMatch = JOINABLE_LEFT_PARTS.has(leftRaw)
      ? leftRaw
      : fuzzyMatchSingleToken(leftRaw, { allowShortSkeleton: true })?.canonical;
    const hasValidLeft = Boolean(leftMatch && JOINABLE_LEFT_PARTS.has(leftMatch));
    // Short-circuit: skip scanning right half when left half cannot form any valid compound
    if (!hasValidLeft && !isIbuKotaPrefix) continue;

    const rightRaw = lower.slice(splitAt);
    const rightMatch = JOINABLE_RIGHT_PARTS.has(rightRaw)
      ? rightRaw
      : fuzzyMatchSingleToken(rightRaw, { allowShortSkeleton: true })?.canonical;

    if (hasValidLeft && leftMatch && rightMatch && JOINABLE_RIGHT_PARTS.has(rightMatch)) {
      const joined = leftMatch === "ibu" && rightMatch === "kota" ? "ibu kota" : `${leftMatch} ${rightMatch}`;
      return setBoundedMemo(splitTokenMemo, lower, joined);
    }
    // Also support 3-part "ibukota<country>" -> "ibu kota <country>"
    if (isIbuKotaPrefix && rightMatch && JOINABLE_RIGHT_PARTS.has(rightMatch)) {
      return setBoundedMemo(splitTokenMemo, lower, `ibu kota ${rightMatch}`);
    }
  }
  return setBoundedMemo(splitTokenMemo, lower, null);
}

export interface FuzzyMatchResult {
  canonical: string;
  outputText: string;
  method: "COLLAPSED" | "SKELETON" | "DAMERAU";
  distance: number;
}

function isSubsequence(sub: string, full: string): boolean {
  if (sub.length > full.length) return false;
  let si = 0;
  for (let fi = 0; fi < full.length && si < sub.length; fi++) {
    if (sub[si] === full[fi]) si++;
  }
  return si === sub.length;
}

function hasHeavyConsonantCluster(word: string): boolean {
  // Ignore common valid Indonesian/loan clusters (ng, ny, sy, kh, str, skr) when checking for abnormal vowel-drop
  const stripped = word.replace(/ng|ny|sy|kh|str|skr/g, "X");
  return /[bcdfghjklmnpqrstvwxyzX]{3,}/i.test(stripped);
}

/**
 * Resolves a single unknown lowercase/mixed token using conservative fuzzy matching.
 * Returns null if token is already clean, likely an unseen proper name, or ambiguous.
 */
export function fuzzyMatchSingleToken(
  rawToken: string,
  opts: { isSentenceStart?: boolean; allowShortSkeleton?: boolean } = {}
): FuzzyMatchResult | null {
  if (!rawToken || !/^[a-zA-Z]+$/.test(rawToken)) return null;

  const lower = rawToken.toLowerCase();
  const isTitleCaseMidKey =
    !opts.isSentenceStart &&
    rawToken.length >= 2 &&
    rawToken[0] >= "A" &&
    rawToken[0] <= "Z" &&
    rawToken.slice(1) === rawToken.slice(1).toLowerCase()
      ? "1"
      : "0";
  const memoKey = `${lower}|${rawToken === lower ? "l" : "m"}|${isTitleCaseMidKey}|${opts.allowShortSkeleton ? "1" : "0"}`;
  if (fuzzyTokenMemo.has(memoKey)) {
    return fuzzyTokenMemo.get(memoKey) ?? null;
  }

  const computed = fuzzyMatchSingleTokenUncached(rawToken, lower, opts);
  return setBoundedMemo(fuzzyTokenMemo, memoKey, computed);
}

function fuzzyMatchSingleTokenUncached(
  rawToken: string,
  lower: string,
  opts: { isSentenceStart?: boolean; allowShortSkeleton?: boolean }
): FuzzyMatchResult | null {
  if (lower.length <= 2) return null;
  if (CLEAN_PASS_THROUGH_SET.has(lower)) return null;
  // Never mutate short ALL-CAPS acronyms/tags (e.g. APP, BOT, PBB, ASEAN) or chemical symbols
  if (/^[A-Z]{2,5}$/.test(rawToken)) return null;

  // Indonesian inflectional suffix guard (-nya, -kah, -lah, -pun):
  // If root exists in CLEAN_PASS_THROUGH_SET (e.g. "bedanya" -> "beda", "atapnya" -> "atap"), NEVER mutate!
  for (const sfx of ["nya", "kah", "lah", "pun"]) {
    if (lower.length > sfx.length + 2 && lower.endsWith(sfx)) {
      const root = lower.slice(0, -sfx.length);
      if (CLEAN_PASS_THROUGH_SET.has(root)) return null;
    }
  }

  // Guard capitalized mid-sentence proper nouns (e.g. unseen person name "Raka", "Wijaya", "Kurniawan")
  const isTitleCaseMid =
    !opts.isSentenceStart &&
    rawToken.length >= 2 &&
    rawToken[0] >= "A" &&
    rawToken[0] <= "Z" &&
    rawToken.slice(1) === rawToken.slice(1).toLowerCase();

  // 1. Stretched/repeated letter deduplication exact match (e.g. "lmpuu" -> "lmpu", "pnemuu" -> "pnemu", "bummii" -> "bumi")
  const collapsed = collapseRepeatedLetters(lower);
  const collapsedHits = COLLAPSED_INDEX.get(collapsed);
  if (collapsedHits && collapsedHits.length === 1 && !isAmbiguousConfusable(lower, collapsedHits[0].canonical)) {
    const hit = collapsedHits[0];
    return {
      canonical: hit.canonical,
      outputText: hit.preserveCase || hit.canonical,
      method: "COLLAPSED",
      distance: 1,
    };
  }

  // 2. Vowel-drop Consonant Skeleton match (e.g. "jepng" -> "Jepang", "sgtg" -> "segitiga", "presdn" -> "presiden")
  // STRICT: Only accept SKELETON when input is a strictly shorter ordered subsequence of target (genuine vowel drop),
  // preventing vowel-changed valid words like "pelangi" -> "peluang" or "berupa" -> "berapa".
  const skel = consonantSkeleton(lower);
  const minSkelLen = opts.allowShortSkeleton ? 3 : 3;
  if (skel.length >= minSkelLen) {
    const skHits = SKELETON_INDEX.get(skel);
    if (skHits) {
      const filteredHits = skHits.filter(
        (hit) => !(rawToken === lower && lower.length <= 4 && hit.preserveCase)
      );
      if (filteredHits.length === 1) {
        const hit = filteredHits[0];
        const lenDelta = Math.abs(hit.canonical.length - collapsed.length);
        const validLength3 = skel.length >= 4 || (collapsed[0] === hit.canonical[0] && lenDelta <= 3);
        const strictVowelDropEvidence =
          collapsed.length < hit.canonical.length &&
          isSubsequence(collapsed, hit.canonical);
        if (
          validLength3 &&
          strictVowelDropEvidence &&
          !isAmbiguousConfusable(lower, hit.canonical) &&
          (!isTitleCaseMid || hit.preserveCase !== undefined)
        ) {
          return {
            canonical: hit.canonical,
            outputText: hit.preserveCase || hit.canonical,
            method: "SKELETON",
            distance: Math.abs(hit.canonical.length - lower.length),
          };
        }
      }
    }

    // Fallback: kh -> k phonetic normalization for longer science/bio terms (e.g. "khlrfil" -> "klorofil")
    const khNorm = lower.replace(/kh/g, "k");
    if (khNorm !== lower && lower.length >= 6) {
      const khSkel = consonantSkeleton(khNorm);
      const khHits = SKELETON_INDEX.get(khSkel);
      if (khHits && khHits.length === 1) {
        const hit = khHits[0];
        if (
          hit.canonical.length >= 6 &&
          khNorm.length < hit.canonical.length &&
          isSubsequence(khNorm, hit.canonical) &&
          Math.abs(hit.canonical.length - khNorm.length) <= 3 &&
          !isAmbiguousConfusable(khNorm, hit.canonical) &&
          (!isTitleCaseMid || hit.preserveCase !== undefined)
        ) {
          return {
            canonical: hit.canonical,
            outputText: hit.preserveCase || hit.canonical,
            method: "SKELETON",
            distance: Math.abs(hit.canonical.length - khNorm.length),
          };
        }
      }
    }
  }

  // Never fuzzy-rewrite unknown capitalized proper nouns mid-sentence unless skeleton matched a known country/entity above
  if (isTitleCaseMid) return null;

  // 3. Conservative Damerau-Levenshtein edit distance search
  const maxAllowed = lower.length <= 4 ? 1 : lower.length <= 8 ? 2 : 3;
  const isInputActiveMe = /^me(?:m|n|ng|ny)?[a-z]{3,}$/.test(lower);
  const isInputPassiveDi = /^di[a-z]{3,}$/.test(lower);
  const isInitialClusterMissingPrefix = /^[bcdfghjklmnpqrstvwxyz]{2}[aeiou]/i.test(collapsed);
  const inputHasCluster = hasHeavyConsonantCluster(collapsed);

  let best: LexiconEntry | null = null;
  let bestDist = maxAllowed + 1;
  let runnerUpDist = maxAllowed + 1;

  for (const entry of FUZZY_LEXICON) {
    const lenDiff = Math.abs(entry.canonical.length - lower.length);
    if (lenDiff > maxAllowed) continue;

    // Protect short lowercase words from morphing into capitalized proper names (unless explicit abbreviation handled upstream)
    if (rawToken === lower && lower.length <= 4 && entry.preserveCase) continue;

    // Prevent active me- verbs from silently flipping into passive di- verbs (or vice versa)
    const isEntryPassiveDi = /^di[a-z]{3,}$/.test(entry.canonical);
    const isEntryActiveMe = /^me(?:m|n|ng|ny)?[a-z]{3,}$/.test(entry.canonical);
    if ((isInputActiveMe && isEntryPassiveDi) || (isInputPassiveDi && isEntryActiveMe)) continue;

    // Require matching initial character for shorter words (<= 5 chars) to prevent wild intent flips
    if (lower.length <= 5 && lower[0] !== entry.canonical[0]) continue;

    // Evaluate against both lower and collapsed (handles extra letter typos like "lmpuu" / "gravvitasi")
    let d = damerauLevenshtein(lower, entry.canonical, maxAllowed);
    if (collapsed !== lower) {
      const dCol = damerauLevenshtein(collapsed, entry.canonical, maxAllowed);
      if (dCol < d) d = dCol;
    }
    if (d > maxAllowed) continue;

    // Never turn an Indonesian "-nya" suffixed noun/adj (e.g. "bedanya") into an unrelated base word ("belanda")
    if (lower.endsWith("nya") && !entry.canonical.endsWith("nya") && d >= 2) continue;

    const isExactAnagram =
      collapsed.length === entry.canonical.length &&
      collapsed.split("").sort().join("") === entry.canonical.split("").sort().join("");

    // Guard short (<= 4 char) pronounceable unstretched tokens without consonant clusters (e.g. "toko"->"tokoh", "buka"->"bukan")
    if (lower.length <= 4 && collapsed === lower && !inputHasCluster && !isExactAnagram) {
      continue;
    }

    // Guard against same-length 1-character substitution on normal unstretched words
    // (prevents "kapal"->"kapan", "ketua"->"kedua", "berupa"->"berapa", etc.),
    // while preserving adjacent transpositions like "teleopn"->"telepon" and "oksiegn"->"oksigen"
    if (d === 1 && collapsed === lower && lower.length === entry.canonical.length && !isExactAnagram) {
      continue;
    }

    // For edit distance >= 2, require strong typo evidence (never rewrite clean words via weak similarity):
    // (a) exact transposition/anagram ("saipa", "perisden", "seigtiga", "fotosintessi"),
    // (b) same consonant skeleton + dropped subsequence,
    // (c) dropped-letter subsequence with length >= 6 or obvious consonant cluster ("matari", "mbagi", "khtulistiwa"),
    // (d) stretched-letter typo with high bigram overlap.
    if (d >= 2) {
      if (lower[0] !== entry.canonical[0]) continue;
      const sameSkeleton = consonantSkeleton(lower) === entry.skeleton;
      const isDroppedSubseq =
        collapsed.length < entry.canonical.length &&
        entry.canonical.length - collapsed.length <= 2 &&
        isSubsequence(collapsed, entry.canonical);

      const strongEvidence =
        isExactAnagram ||
        (sameSkeleton && isDroppedSubseq) ||
        (isDroppedSubseq && (collapsed.length >= 6 || inputHasCluster || isInitialClusterMissingPrefix)) ||
        (collapsed !== lower && bigramDice(collapsed, entry.canonical) >= 0.78);

      if (!strongEvidence) {
        continue;
      }
    }

    // Intent preservation check: shorter interrogative typos must share skeleton or edit distance <= 1 with same first char
    if (entry.intentGroup && lower[0] !== entry.canonical[0] && d >= 2) continue;

    if (d < bestDist) {
      runnerUpDist = bestDist;
      best = entry;
      bestDist = d;
    } else if (d === bestDist && best && best.canonical !== entry.canonical) {
      runnerUpDist = d;
    } else if (d < runnerUpDist) {
      runnerUpDist = d;
    }
  }

  // Require unique winner (reject ties) and check anti-conflation pairs
  if (best && bestDist <= maxAllowed && bestDist < runnerUpDist) {
    if (isAmbiguousConfusable(lower, best.canonical, bestDist)) return null;
    const outputText = best.canonical === "ibukota" ? "ibu kota" : (best.preserveCase || best.canonical);
    return {
      canonical: best.canonical,
      outputText,
      method: "DAMERAU",
      distance: bestDist,
    };
  }

  return null;
}
