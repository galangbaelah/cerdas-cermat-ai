import type { MathResult } from "../localMath";
import { resolveTemporalFact, getReferenceDate } from "../temporalEngine";
import { solveRelationalTarget } from "../relationalTargetClassifier";
import { COUNTRY_OFFICIAL_LANGUAGE, detectRequestedEntityType } from "../entityValidator";
import { asksForDynasty, asksForOrganelle, detectOptionStructure, isWhApakahQuery, binaryGateRejects } from "../quizUtils";
import * as T from "./gkTables";
import * as H from "./gkCityAndHelpers";
import {
  PROVINSI_IBUKOTA,
  NEGARA_INFO,
  LAGU_NASIONAL,
  RUMUS_KIMIA,
  LAMBANG_UNSUR,
  SIMBOL_KE_UNSUR,
  PERIBAHASA_DICT,
  LAMBANG_SILA,
  HARI_BESAR_NASIONAL,
  RUMAH_ADAT,
  SENJATA_TRADISIONAL,
  TARIAN_TRADISIONAL,
  ATMOSFER_BUMI,
  GAMELAN_INSTRUMENTS,
  solveGamelanInstrumentByTraits,
  KATA_BAKU_EBI,
  BESARAN_POKOK_SI,
  PENEMU_DUNIA,
  MATA_UANG_DUNIA,
  SINONIM_ANTONIM_TPA,
  formatOptionAnswer,
} from "./gkTables";
import {
  CITY_REGION_BANK,
  solveCityRegion,
  CAPITAL_ALIASES,
  solveCapitalMultiHop,
  solveAnimalSuperlative,
  solveContinentPeak,
  SI_DERIVED_UNITS,
  solveSiUnit,
  solveAnatomyAndDiet,
  NOVEL_AUTHORS,
  KINGDOM_RULERS,
  solveLiteratureAndKingdom,
  HISTORICAL_TIMELINE,
  solveHistoricalTimeline,
  US_PRESIDENTS_DATED,
  REGIONAL_PHRASES,
  solveRelationTargetFacts,
  extractSukuFromDaerah,
} from "./gkCityAndHelpers";

// Silence unused import diagnostics on shared domain header
void T; void H; void resolveTemporalFact; void getReferenceDate; void solveRelationalTarget;
void COUNTRY_OFFICIAL_LANGUAGE; void detectRequestedEntityType;
void asksForDynasty; void asksForOrganelle; void detectOptionStructure; void isWhApakahQuery; void binaryGateRejects;
void PROVINSI_IBUKOTA; void NEGARA_INFO; void LAGU_NASIONAL; void RUMUS_KIMIA; void LAMBANG_UNSUR;
void SIMBOL_KE_UNSUR; void PERIBAHASA_DICT; void LAMBANG_SILA; void HARI_BESAR_NASIONAL; void RUMAH_ADAT;
void SENJATA_TRADISIONAL; void TARIAN_TRADISIONAL; void ATMOSFER_BUMI; void GAMELAN_INSTRUMENTS;
void solveGamelanInstrumentByTraits; void KATA_BAKU_EBI; void BESARAN_POKOK_SI; void PENEMU_DUNIA;
void MATA_UANG_DUNIA; void SINONIM_ANTONIM_TPA; void formatOptionAnswer;
void CITY_REGION_BANK; void solveCityRegion; void CAPITAL_ALIASES; void solveCapitalMultiHop;
void solveAnimalSuperlative; void solveContinentPeak; void SI_DERIVED_UNITS; void solveSiUnit;
void solveAnatomyAndDiet; void NOVEL_AUTHORS; void KINGDOM_RULERS; void solveLiteratureAndKingdom;
void HISTORICAL_TIMELINE; void solveHistoricalTimeline; void US_PRESIDENTS_DATED; void REGIONAL_PHRASES;
void solveRelationTargetFacts; void extractSukuFromDaerah;

export function solveGkWorldCivicsEvents(
  text: string,
  clean: string,
  options?: Record<string, string>
): MathResult | "ESCALATE" | null {
  void text;
  const organelleTarget = asksForOrganelle(clean);
  // 26. PENEMU TERKENAL DUNIA (INVENTORS)
  if (
    clean.includes("penemu") ||
    clean.includes("siapakah yang menemukan") ||
    clean.includes("siapa yang menemukan") ||
    clean.includes("ditemukan oleh") ||
    clean.includes("diciptakan oleh") ||
    clean.includes("pencipta")
  ) {
    if (/\b(?:golongan\s+obat|kategori\s+obat|jenis\s+obat)\b/i.test(clean)) {
      if (clean.includes("penisilin")) {
        return formatOptionAnswer(
          "Antibiotik",
          "Penisilin adalah kelompok obat antibiotik yang digunakan untuk mengatasi infeksi bakteri.",
          "SAINS & KESEHATAN",
          options
        );
      }
    }

    for (const [key, item] of Object.entries(PENEMU_DUNIA)) {
      if (key === "lampu" && clean.includes("lalu lintas")) continue;
      if (/\b(?:berasal\s+dari|asal\s+negara|negara\s+mana|kebangsaan|kewarganegaraan|kapan\s+lahir|kapan\s+wafat|kapan\s+meninggal)\b/i.test(clean)) {
        continue;
      }
      const keyRe = new RegExp(`(?:^|[^a-z0-9])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i");
      if (keyRe.test(clean)) {
        // v1.4.41: kunci generik tidak menangkap entitas berkualifikasi
        // baru ("vaksin COVID-19" bukan Jenner, "lampu LED" bukan Edison).
        // Kata isi tepat sesudah kunci yang bukan kualifikasi sah kunci
        // itu berarti target lain; abstain/eskalasi.
        const afterKey = clean.slice(clean.toLowerCase().indexOf(key) + key.length);
        const nextWord = afterKey.match(/^\s+([a-z0-9][a-z0-9-]*)/i)?.[1]?.toLowerCase();
        const allowedQualifier: Record<string, string[]> = {
          lampu: ["pijar", "listrik"],
          pesawat: ["terbang", "bermotor"],
          vaksin: ["cacar"],
          mobil: ["bensin", "bertenaga"],
          antibiotik: ["penisilin"],
          gravitasi: ["universal"],
        };
        const stopwords = new Set([
          "adalah", "ialah", "itu", "ini", "pertama", "yang", "di", "pada",
          "tahun", "bernama", "tersebut", "dan", "atau", "oleh", "dari",
        ]);
        if (
          nextWord &&
          !stopwords.has(nextWord) &&
          !(allowedQualifier[key] || []).includes(nextWord)
        ) {
          continue;
        }
        const asksForYear = /\b(?:pada\s+tahun\s+berapa|tahun\s+berapa|kapan)\b/i.test(clean);
        if (asksForYear) {
          // Verify no conflicting inventor/person name is embedded in the year question
          const conflictingInventorNames = Object.values(PENEMU_DUNIA)
            .map((p) => p.penemu.toLowerCase())
            .filter((name) => name !== item.penemu.toLowerCase());
          const mentionsConflictingInventor = conflictingInventorNames.some((other) => {
            const tokens = other.split(/[\s(),&/]+/).filter((t) => t.length >= 5);
            return tokens.some((tok) => new RegExp(`\\b${tok}\\b`, "i").test(clean));
          });
          if (mentionsConflictingInventor) {
            continue;
          }
          const yearMatch = item.info.match(/\b(1\d{3}|20\d{2})\b/);
          if (yearMatch) {
            return formatOptionAnswer(
              yearMatch[1],
              `${item.info}`,
              "SEJARAH & SAINS",
              options
            );
          }
          continue;
        }
        const asksForPerson = /^(?:siapakah|siapa)\b/i.test(clean) || /\b(?:siapakah|siapa)\s+(?:penemu|pencipta)\b/i.test(clean);
        const asksForInvention =
          !asksForPerson &&
          (/\b(?:bernama\s+apa|apa\s+namanya|apa\s+yang\s+ditemukan|menemukan\s+apa|nama\s+antibiotik)\b/i.test(clean) ||
            (!clean.includes("siapa") && clean.includes(item.penemu.toLowerCase())));
        if (!asksForInvention && clean.includes(item.penemu.toLowerCase())) {
          continue;
        }
        const ans = asksForInvention
          ? (item.penemuan === "Antibiotik Penisilin" ? "Penisilin" : item.penemuan)
          : item.penemu;
        return formatOptionAnswer(
          ans,
          `${item.info}`,
          "SEJARAH & SAINS",
          options
        );
      }
    }
  }

  // 26b. GENERAL FACTUAL DISPATCHER & KNOWLEDGE RESOLVER
  if (clean.includes("engelbart") || (clean.includes("penunjuk") && clean.includes("komputer"))) {
    return formatOptionAnswer(
      "Mouse (Tetikus)",
      "Perangkat penunjuk (pointing device) komputer yang pertama kali ditemukan oleh Douglas Engelbart pada tahun 1964 adalah Mouse (Tetikus).",
      "TEKNOLOGI & KOMPUTER",
      options
    );
  }

  if (clean.includes("port serial universal") || (clean.includes("serial universal") && clean.includes("port"))) {
    return formatOptionAnswer(
      "USB (Universal Serial Bus)",
      "Port serial universal yang umum digunakan untuk menghubungkan perangkat periferal seperti mouse dan keyboard adalah USB (Universal Serial Bus).",
      "TEKNOLOGI & KOMPUTER",
      options
    );
  }

  if (clean.includes("pembelahan sel")) {
    const hasBothAlternatives = clean.includes("mitosis") && clean.includes("meiosis");
    if (
      clean.includes("empat sel anak") ||
      clean.includes("separuh") ||
      clean.includes("reduksi") ||
      (clean.includes("meiosis") && !hasBothAlternatives && !clean.includes("dua sel anak") && !clean.includes("identik"))
    ) {
      return formatOptionAnswer(
        "Meiosis",
        "Pembelahan sel yang menghasilkan empat sel anak dengan separuh jumlah kromosom sel induk (haploid) disebut Meiosis (pembelahan reduksi).",
        "BIOLOGI",
        options
      );
    }
    if (
      clean.includes("dua sel anak") ||
      clean.includes("identik") ||
      (clean.includes("mitosis") && !hasBothAlternatives && !clean.includes("empat sel anak") && !clean.includes("separuh"))
    ) {
      return formatOptionAnswer(
        "Mitosis",
        "Pembelahan sel yang menghasilkan dua sel anak identik dengan jumlah kromosom sama seperti sel induk (diploid) disebut Mitosis.",
        "BIOLOGI",
        options
      );
    }
  }

  if (clean.includes("pembelokan") && clean.includes("cahaya") && clean.includes("medium")) {
    return formatOptionAnswer(
      "Pembiasan Cahaya (Refraksi)",
      "Peristiwa pembelokan arah rambat cahaya ketika melewati dua medium yang berbeda kerapatan optiknya disebut Pembiasan Cahaya (Refraksi).",
      "FISIKA",
      options
    );
  }

  if (!organelleTarget && /\b(?:gula darah|insulin|pankreas)\b/.test(clean) && /\b(?:kelenjar|organ|hormon)\b/.test(clean)) {
    if (/\b(?:hormon(?:\s+apa|\s+yang)|memproduksi\s+hormon)\b/i.test(clean) && !/\b(?:kelenjar|organ)\s+apa\b/i.test(clean)) {
      return formatOptionAnswer(
        "Insulin",
        "Hormon yang diproduksi oleh kelenjar pankreas (sel beta pulau Langerhans) untuk mengatur dan menurunkan kadar gula darah adalah Insulin.",
        "BIOLOGI & KEDOKTERAN",
        options
      );
    }
    if (/\b(?:kelenjar|organ)\b/.test(clean)) {
      return formatOptionAnswer(
        "Pankreas",
        "Kelenjar endokrin yang mengatur kadar gula darah dengan memproduksi hormon insulin (dan glukagon) dari pulau-pulau Langerhans adalah Pankreas.",
        "BIOLOGI & KEDOKTERAN",
        options
      );
    }
  }

  if (clean.includes("air terjun tertinggi") || (clean.includes("air terjun") && clean.includes("venezuela"))) {
    // If specifically asking for the country (negara), return Venezuela
    if (/\b(?:negara|di\s+negara\s+mana|terletak\s+di\s+negara|berada\s+di\s+negara)\b/i.test(clean)) {
      return formatOptionAnswer(
        "Venezuela",
        "Air terjun tertinggi di dunia tanpa putus (Air Terjun Angel / Salto Ángel) terletak di negara Venezuela, Amerika Selatan.",
        "GEOGRAFI",
        options
      );
    }
    // If asking for the continent (benua)
    if (/\b(?:benua|di\s+benua\s+apa)\b/i.test(clean)) {
      return formatOptionAnswer(
        "Amerika Selatan",
        "Air terjun tertinggi di dunia (Air Terjun Angel) terletak di benua Amerika Selatan.",
        "GEOGRAFI",
        options
      );
    }
    return formatOptionAnswer(
      "Air Terjun Angel (Salto Angel)",
      "Air terjun tertinggi di dunia tanpa putus adalah Air Terjun Angel (Salto Ángel) di Venezuela dengan ketinggian 979 meter.",
      "GEOGRAFI",
      options
    );
  }

  if (clean.includes("sunda besar") && (clean.includes("bukan") || clean.includes("kecuali") || clean.includes("tidak termasuk"))) {
    return formatOptionAnswer(
      "Bali",
      "Kepulauan Sunda Besar terdiri dari 4 pulau utama: Sumatra, Jawa, Kalimantan, dan Sulawesi. Bali merupakan bagian dari Kepulauan Sunda Kecil (Nusa Tenggara).",
      "GEOGRAFI",
      options
    );
  }

  if (clean.includes("sunda kecil") && (clean.includes("bukan") || clean.includes("kecuali") || clean.includes("tidak termasuk"))) {
    return formatOptionAnswer(
      "Jawa / Sumatra / Kalimantan / Sulawesi",
      "Kepulauan Sunda Kecil (Nusa Tenggara) mencakup Bali, Lombok, Sumbawa, Flores, Sumba, dan Timor. Sedangkan Jawa, Sumatra, Kalimantan, dan Sulawesi adalah Sunda Besar.",
      "GEOGRAFI",
      options
    );
  }

  if ((clean.includes("alotrop") || clean.includes("kekerasan tertinggi")) && clean.includes("karbon")) {
    return formatOptionAnswer(
      "Intan (Berlian / Diamond)",
      "Alotrop karbon yang memiliki struktur kisi kristal tetrahedral dengan kekerasan tertinggi skala Mohs 10 adalah Intan (Diamond/Berlian).",
      "KIMIA",
      options
    );
  }

  if ((clean.includes("ryzen") || clean.includes("radeon")) && clean.includes("perusahaan")) {
    return formatOptionAnswer(
      "AMD (Advanced Micro Devices)",
      "Perusahaan produsen mikroprosesor seri Ryzen dan kartu grafis Radeon adalah AMD (Advanced Micro Devices).",
      "TEKNOLOGI",
      options
    );
  }

  if (clean.includes("bahasa markup") && clean.includes("halaman web")) {
    return formatOptionAnswer(
      "HTML (HyperText Markup Language)",
      "Bahasa markup standar untuk membuat dan menyusun struktur halaman web adalah HTML, singkatan dari HyperText Markup Language.",
      "PEMROGRAMAN",
      options
    );
  }

  if (clean.includes("proklamasi") && (clean.includes("diketik") || clean.includes("pengetik"))) {
    return formatOptionAnswer(
      "Sayuti Melik",
      "Naskah proklamasi kemerdekaan Republik Indonesia diketik oleh Mohamad Ibnu Sayuti (Sayuti Melik) dengan perubahan beberapa kata.",
      "SEJARAH",
      options
    );
  }

  if (clean.includes("teuku umar") && (clean.includes("istri") || clean.includes("pahlawan") || clean.includes("wanita") || clean.includes("gerilya"))) {
    return formatOptionAnswer(
      "Cut Nyak Dhien",
      "Pahlawan wanita dari Aceh yang melanjutkan perjuangan gerilya melawan Belanda setelah gugurnya suaminya Teuku Umar adalah Cut Nyak Dhien.",
      "SEJARAH",
      options
    );
  }

  if (clean.includes("rengasdengklok") && (clean.includes("tanggal") || clean.includes("kapan") || clean.includes("bulan"))) {
    return formatOptionAnswer(
      "16 Agustus 1945",
      "Peristiwa Rengasdengklok terjadi pada tanggal 16 Agustus 1945 dini hari saat para pemuda membawa Soekarno dan Hatta ke Rengasdengklok.",
      "SEJARAH",
      options
    );
  }

  if (clean.includes("bom atom") && (clean.includes("6 agustus") || clean.includes("pertama") || clean.includes("jepang"))) {
    return formatOptionAnswer(
      "Hiroshima",
      "Kota di Jepang yang pertama kali dijatuhi bom atom oleh Amerika Serikat pada 6 Agustus 1945 adalah Hiroshima (kemudian Nagasaki pada 9 Agustus 1945).",
      "SEJARAH",
      options
    );
  }

  if (clean.includes("ozon") && (clean.includes("rumus") || clean.includes("kimia"))) {
    return formatOptionAnswer(
      "O3",
      "Rumus kimia gas ozon adalah O3 (trioksigen), molekul anorganik yang tersusun atas tiga atom oksigen.",
      "KIMIA",
      options
    );
  }

  if (clean.includes("linus torvalds") || (clean.includes("open source") && clean.includes("kernel"))) {
    return formatOptionAnswer(
      "Linux",
      "Sistem operasi open source berbasis Unix yang kernelnya diciptakan oleh Linus Torvalds pada tahun 1991 adalah Linux.",
      "TEKNOLOGI",
      options
    );
  }

  if (clean.includes("pancasila") && (clean.includes("sila ketiga") || clean.includes("sila ke-3") || clean.includes("sila ke 3"))) {
    return formatOptionAnswer(
      "Persatuan Indonesia",
      "Bunyi sila ketiga dari Pancasila adalah 'Persatuan Indonesia' dengan lambang pohon beringin.",
      "PPKN / TWK",
      options
    );
  }

  if ((clean.includes("hak") || clean.includes("istimewa")) && clean.includes("presiden") && (clean.includes("grasi") || clean.includes("pengampunan"))) {
    return formatOptionAnswer(
      "Grasi (Amnesti, Abolisi, Rehabilitasi)",
      "Hak istimewa presiden dalam bidang yudisial/hukum antara lain Grasi (pengampunan hukuman pidana), Amnesti, Abolisi, dan Rehabilitasi.",
      "HUKUM",
      options
    );
  }

  if (clean.includes("alat musik") && clean.includes("bambu") && (clean.includes("digoyangkan") || clean.includes("jawa barat"))) {
    return formatOptionAnswer(
      "Angklung",
      "Alat musik tradisional dari Jawa Barat yang terbuat dari bambu dan dimainkan dengan cara digoyangkan adalah Angklung.",
      "BUDAYA",
      options
    );
  }

  // Trait-based Gamelan instrument disambiguator (shape + playing method + material/resonator).
  // Refuses ensemble queries, negations, origin-region queries, and tied/ambiguous clues
  // so uncertain questions escalate to DeepSeek rather than confusing sibling instruments.
  if (
    /\bgamelan\b/i.test(clean) &&
    !/\b(?:bukan|kecuali|selain|ansambel|sekumpulan|seperangkat|asal(?:nya)?|daerah|provinsi|unesco|tahun)\b/i.test(clean) &&
    !/\b(?:bonang\s*,\s*saron|saron\s*,\s*bonang|bonang.*gong.*saron|saron.*bonang.*gong)\b/i.test(clean)
  ) {
    const gamelanHit = solveGamelanInstrumentByTraits(clean, options);
    if (gamelanHit) return gamelanHit;
  }

  if (clean.includes("sql") && (clean.includes("mengambil data") || clean.includes("perintah"))) {
    return formatOptionAnswer(
      "SELECT",
      "Perintah SQL standar yang digunakan untuk mengambil (query) data dari tabel basis data adalah SELECT.",
      "PEMROGRAMAN",
      options
    );
  }

  if ((clean.includes("program") || clean.includes("perangkat lunak")) && clean.includes("menggandakan diri") && clean.includes("merusak")) {
    return formatOptionAnswer(
      "Virus (Malware / Worm)",
      "Program komputer berbahaya yang dapat menggandakan dirinya sendiri dan merusak sistem adalah Virus Komputer (atau Worm/Malware).",
      "KOMPUTER",
      options
    );
  }

  if ((clean.includes("toraja") || clean.includes("sulawesi selatan")) && clean.includes("rumah adat")) {
    return formatOptionAnswer(
      "Tongkonan",
      "Rumah adat suku Toraja di Sulawesi Selatan yang atapnya melengkung menyerupai perahu disebut Rumah Tongkonan.",
      "BUDAYA",
      options
    );
  }

  if (clean.includes("asas") && clean.includes("tidak bersalah") && clean.includes("hukum")) {
    return formatOptionAnswer(
      "Praduga Tak Bersalah (Presumption of Innocence)",
      "Asas hukum pidana yang menyatakan seseorang dianggap tidak bersalah hingga ada putusan hakim berkekuatan hukum tetap adalah Praduga Tak Bersalah (Presumption of Innocence).",
      "HUKUM",
      options
    );
  }

  if (clean.includes("ki hadjar dewantara") && (clean.includes("semboyan") || clean.includes("teladan"))) {
    return formatOptionAnswer(
      "Ing Ngarso Sung Tulodo (Ing Ngarsa Sung Tulada)",
      "Semboyan pendidikan dari Ki Hadjar Dewantara yang berarti 'di depan memberi teladan' adalah 'Ing Ngarso Sung Tulodo'.",
      "PENDIDIKAN",
      options
    );
  }

  if (clean.includes("sekolah") && clean.includes("diserap") && clean.includes("bahasa")) {
    return formatOptionAnswer(
      "Portugis (escola)",
      "Kata 'sekolah' dalam bahasa Indonesia diserap dari bahasa Portugis yaitu 'escola'.",
      "BAHASA",
      options
    );
  }

  if (clean.includes("gratis") && clean.includes("diserap") && clean.includes("bahasa")) {
    return formatOptionAnswer(
      "Belanda (gratis)",
      "Kata 'gratis' dalam bahasa Indonesia diserap dari bahasa Belanda 'gratis' (berakar dari bahasa Latin gratis).",
      "BAHASA",
      options
    );
  }

  if (clean.includes("efisien") && (clean.includes("sinonim") || clean.includes("persamaan kata"))) {
    return formatOptionAnswer(
      "Hemat / Tepat Guna",
      "Sinonim dari kata 'efisien' adalah berdaya guna, tepat guna, atau hemat waktu/biaya.",
      "BAHASA",
      options
    );
  }

  if (clean.includes("subjeknya dikenai") && clean.includes("kalimat")) {
    return formatOptionAnswer(
      "Kalimat Pasif",
      "Kalimat yang subjeknya dikenai pekerjaan atau perbuatan (predikat berimbuhan di- atau ter-) disebut kalimat pasif.",
      "BAHASA",
      options
    );
  }

  if (clean.includes("nullum delictum") || (clean.includes("asas legalitas") && clean.includes("dipopulerkan"))) {
    return formatOptionAnswer(
      "Anselm von Feuerbach",
      "Adagium asas legalitas pidana 'Nullum delictum nulla poena sine praevia lege' dirumuskan dan dipopulerkan oleh Paul Johann Anselm von Feuerbach.",
      "HUKUM",
      options
    );
  }

  if ((clean.includes("gelar") || clean.includes("akademik")) && clean.includes("sains") && (clean.includes("sarjana") || clean.includes("luar negeri"))) {
    return formatOptionAnswer(
      "B.Sc (Bachelor of Science)",
      "Gelar akademik tingkat sarjana (undergraduate) dalam bidang sains di luar negeri disingkat sebagai B.Sc (Bachelor of Science).",
      "PENDIDIKAN",
      options
    );
  }

  if (clean.includes("universitas tertua") || (clean.includes("fez") && clean.includes("maroko") && clean.includes("universitas"))) {
    return formatOptionAnswer(
      "Universitas Al-Qarawiyyin (Al Quaraouiyine)",
      "Universitas tertua di dunia yang masih beroperasi menurut Guinness World Records adalah Universitas Al-Qarawiyyin di Fez, Maroko (didirikan tahun 859 M).",
      "PENDIDIKAN",
      options
    );
  }

  if ((clean.includes("o rei") || (clean.includes("3 piala dunia") && clean.includes("brasil"))) && clean.includes("pemain")) {
    return formatOptionAnswer(
      "Pele (Pelé)",
      "Legenda sepak bola Brasil yang dijuluki 'O Rei' (Sang Raja) dan memenangkan 3 trofi Piala Dunia (1958, 1962, 1970) adalah Pelé.",
      "OLAHRAGA",
      options
    );
  }

  if (clean.includes("batik") && clean.includes("unesco") && (clean.includes("oktober") || clean.includes("tanggal"))) {
    return formatOptionAnswer(
      "2 Oktober (Hari Batik Nasional)",
      "Batik diakui oleh UNESCO sebagai Warisan Kemanusiaan untuk Budaya Lisan dan Nonbendawi pada 2 Oktober 2009, yang kini diperingati sebagai Hari Batik Nasional.",
      "BUDAYA",
      options
    );
  }

  if (clean.includes("dilan") && (clean.includes("film") || clean.includes("diperankan") || clean.includes("aktor"))) {
    return formatOptionAnswer(
      "Iqbaal Ramadhan",
      "Tokoh Dilan dalam film 'Dilan 1990' dan sekuelnya diperankan oleh aktor Iqbaal Ramadhan.",
      "FILM",
      options
    );
  }

  if (clean.includes("festival film") && (clean.includes("tertua") || clean.includes("italia"))) {
    return formatOptionAnswer(
      "Venesia (Venice Film Festival)",
      "Festival film internasional tertua di dunia adalah Venice Film Festival yang diselenggarakan di kota Venesia (Venice), Italia sejak tahun 1932.",
      "FILM",
      options
    );
  }

  if (clean.includes("bukan") && clean.includes("pernapasan") && clean.includes("lambung")) {
    return formatOptionAnswer(
      "Lambung",
      "Lambung adalah organ sistem pencernaan, bukan organ sistem pernapasan (paru-paru dan trakea).",
      "BIOLOGI",
      options
    );
  }

  // 27. HARI BESAR NASIONAL & TOKOH SEJARAH (must actually ask for date/commemoration, not content/person/location)
  const asksHolidayDate =
    clean.includes("hari besar") ||
    clean.includes("diperingati setiap") ||
    clean.includes("diperingati pada") ||
    clean.includes("diperingati tanggal") ||
    clean.includes("kapan diperingati") ||
    clean.includes("tanggal berapakah") ||
    clean.includes("tanggal berapa") ||
    clean.includes("kapan");
  const isNonDateHolidayQuestion =
    /\b(?:apa\s+isi|isi\s+dari|bunyi|butir|tokoh|pencetus|siapa|di\s+mana|gedung|kota|komandan|latar\s+belakang|tujuan|makna)\b/i.test(clean);

  if (asksHolidayDate && !isNonDateHolidayQuestion) {
    for (const [key, item] of Object.entries(HARI_BESAR_NASIONAL)) {
      const isGeneric = ["kemerdekaan", "guru", "tni", "bhayangkara", "ibu"].includes(key);
      const isMatch = isGeneric
        ? clean.includes(`hari ${key}`) || clean.includes(`hut ${key}`)
        : clean.includes(key);
      if (isMatch) {
        const isAnnualCommemoration = /\b(?:setiap\s+tanggal|setiap\s+tahun|diperingati|memperingati)\b/i.test(clean);
        const resolvedDate =
          key === "sumpah pemuda" && !isAnnualCommemoration ? "28 Oktober 1928" : `${item.tanggal} (${item.nama})`;
        return formatOptionAnswer(
          resolvedDate,
          `${item.nama} diperingati setiap tanggal ${item.tanggal}. ${item.latarBelakang}`,
          "SEJARAH & TWK",
          options
        );
      }
    }
  }

  // 28. MATA UANG DUNIA
  if (
    clean.includes("mata uang") ||
    clean.includes("alat tukar") ||
    clean.includes("satuan mata uang")
  ) {
    for (const [key, item] of Object.entries(MATA_UANG_DUNIA)) {
      const keyRe = new RegExp(`(?:^|[^a-z0-9])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i");
      if (keyRe.test(clean)) {
        return formatOptionAnswer(
          `${item.mataUang} (${item.kode})`,
          `Mata uang resmi dari negara ${item.negara} adalah ${item.mataUang} (${item.kode}).`,
          "PENGETAHUAN UMUM",
          options
        );
      }
    }
  }

  // 29. SINONIM & ANTONIM KLASIK TPA
  const isSinonim =
    clean.includes("sinonim") ||
    clean.includes("persamaan kata") ||
    clean.includes("padanan kata") ||
    clean.includes("bermakna sama") ||
    clean.includes("arti dari kata") ||
    clean.includes("arti kata") ||
    clean.includes("arti leksikal") ||
    clean.includes("makna leksikal") ||
    clean.includes("makna kata") ||
    clean.includes("makna dari kata") ||
    clean.includes("artinya");
  const isAntonim =
    clean.includes("antonim") ||
    clean.includes("lawan kata") ||
    clean.includes("kebalikan dari") ||
    clean.includes("berlawanan");

  if (isSinonim || isAntonim) {
    for (const [key, item] of Object.entries(SINONIM_ANTONIM_TPA)) {
      // Check if the query asks about this specific word
      const wordRegex = new RegExp(`\\b${key}\\b`, "i");
      if (wordRegex.test(clean)) {
        if (isAntonim) {
          return formatOptionAnswer(
            item.antonim,
            `Antonim (lawan kata) dari '${item.kata}' adalah ${item.antonim}. ${item.definisi}`,
            "BAHASA INDONESIA / TPA",
            options
          );
        }
        if (isSinonim) {
          return formatOptionAnswer(
            item.sinonim,
            `Sinonim (persamaan kata) dari '${item.kata}' adalah ${item.sinonim}. ${item.definisi}`,
            "BAHASA INDONESIA / TPA",
            options
          );
        }
      }
    }
  }

  // 30. TRIAS POLITIKA & LEMBAGA NEGARA REPUBLIK INDONESIA
  if (
    clean.includes("trias politika") ||
    clean.includes("lembaga eksekutif") ||
    clean.includes("lembaga legislatif") ||
    clean.includes("lembaga yudikatif") ||
    clean.includes("pembuat undang-undang") ||
    clean.includes("memeriksa keuangan negara") ||
    clean.includes("menguji undang-undang") ||
    clean.includes("hak presiden")
  ) {
    const asksTriasAuthor = /\b(?:siapa|tokoh|pencetus|dicetuskan|dikemukakan|ahli|filsuf|buku|montesquieu|locke)\b/i.test(clean);
    if (
      clean.includes("trias politika") &&
      !asksTriasAuthor &&
      clean.includes("eksekutif") &&
      clean.includes("yudikatif") &&
      !clean.includes("legislatif")
    ) {
      return formatOptionAnswer(
        "Legislatif",
        "Trias Politika membagi kekuasaan negara menjadi tiga cabang yaitu Eksekutif, Legislatif, dan Yudikatif.",
        "PPKN / TWK",
        options
      );
    }
    if (clean.includes("eksekutif") && !clean.includes("trias politika")) {
      return formatOptionAnswer(
        "Presiden dan Wakil Presiden",
        "Lembaga eksekutif di Indonesia bertugas menjalankan undang-undang dan roda pemerintahan, dipimpin oleh Presiden dan Wakil Presiden dibantu para menteri.",
        "PPKN / TWK",
        options
      );
    }
    if ((clean.includes("legislatif") || clean.includes("pembuat undang-undang")) && !clean.includes("trias politika")) {
      return formatOptionAnswer(
        "DPR, DPD, dan MPR",
        "Lembaga legislatif di Indonesia memiliki wewenang membuat undang-undang dan pengawasan, terdiri atas DPR (Dewan Perwakilan Rakyat), DPD (Dewan Perwakilan Daerah), dan MPR.",
        "PPKN / TWK",
        options
      );
    }
    if ((clean.includes("yudikatif") || clean.includes("peradilan")) && !clean.includes("trias politika")) {
      return formatOptionAnswer(
        "Mahkamah Agung (MA), Mahkamah Konstitusi (MK), dan Komisi Yudisial (KY)",
        "Kekuasaan yudikatif (kehakiman) dipegang oleh Mahkamah Agung (MA) dan badan peradilan di bawahnya, serta Mahkamah Konstitusi (MK), dengan pengawasan etika hakim oleh Komisi Yudisial (KY).",
        "PPKN / TWK",
        options
      );
    }
    if (clean.includes("keuangan negara") || clean.includes("eksaminatif") || clean.includes("audit")) {
      return formatOptionAnswer(
        "Badan Pemeriksa Keuangan (BPK)",
        "Lembaga eksaminatif/auditatif yang bertugas memeriksa pengelolaan dan tanggung jawab tentang keuangan negara adalah BPK (Badan Pemeriksa Keuangan).",
        "PPKN / TWK",
        options
      );
    }
    if (clean.includes("menguji undang-undang") || clean.includes("judicial review")) {
      return formatOptionAnswer(
        "Mahkamah Konstitusi (MK)",
        "Wewenang menguji undang-undang terhadap Undang-Undang Dasar 1945 (Judicial Review) berada pada Mahkamah Konstitusi (MK).",
        "PPKN / TWK",
        options
      );
    }
  }

  // 31. PASAL UUD 1945, MARKAS DUNIA & PERJANJIAN SEJARAH
  // 31A. Pasal-Pasal UUD 1945 (only match when asking WHICH pasal number, never when asking isi/bunyi or when pasal number is already in question)
  const asksForArticleNumber =
    (clean.includes("uud 1945") || clean.includes("uud") || clean.includes("pasal") || clean.includes("konstitusi")) &&
    !/\b(?:apa\s+isi|isi\s+(?:dari\s+)?pasal|bunyi|makna)\b/i.test(clean) &&
    !/\bpasal\s+\d+/i.test(clean);
  if (asksForArticleNumber) {
    if (clean.includes("berserikat") || clean.includes("berkumpul") || clean.includes("mengeluarkan pikiran") || clean.includes("pendapat")) {
      return formatOptionAnswer(
        "Pasal 28",
        "Pasal 28 (dan Pasal 28E ayat 3) UUD 1945 secara khusus menjamin kemerdekaan berserikat, berkumpul, dan mengeluarkan pikiran baik lisan maupun tulisan.",
        "PPKN / TWK",
        options
      );
    }
    if (clean.includes("agama") || clean.includes("beribadat") || clean.includes("kepercayaan")) {
      return formatOptionAnswer(
        "Pasal 29",
        "Pasal 29 UUD 1945 menjamin kemerdekaan tiap-tiap penduduk untuk memeluk agamanya masing-masing dan untuk beribadat menurut agamanya dan kepercayaannya itu.",
        "PPKN / TWK",
        options
      );
    }
    if (clean.includes("pendidikan") || clean.includes("sekolah") || clean.includes("mengajar")) {
      return formatOptionAnswer(
        "Pasal 31",
        "Pasal 31 UUD 1945 menyatakan bahwa setiap warga negara berhak mendapat pendidikan dan pemerintah wajib membiayai pendidikan dasar.",
        "PPKN / TWK",
        options
      );
    }
    if (clean.includes("perekonomian") || clean.includes("kekeluargaan") || clean.includes("bumi, air") || clean.includes("bumi air") || clean.includes("cabang produksi")) {
      return formatOptionAnswer(
        "Pasal 33",
        "Pasal 33 UUD 1945 mengatur sistem perekonomian nasional yang disusun atas asas kekeluargaan serta penguasaan bumi, air, dan kekayaan alam oleh negara.",
        "PPKN / TWK",
        options
      );
    }
    if (clean.includes("fakir miskin") || clean.includes("anak terlantar") || clean.includes("anak yang terlantar")) {
      return formatOptionAnswer(
        "Pasal 34",
        "Pasal 34 ayat (1) UUD 1945 menyatakan bahwa fakir miskin dan anak-anak yang terlantar dipelihara oleh negara.",
        "PPKN / TWK",
        options
      );
    }
    if (clean.includes("bela negara") || clean.includes("pertahanan") || clean.includes("keamanan negara")) {
      return formatOptionAnswer(
        "Pasal 30",
        "Pasal 30 ayat (1) UUD 1945 mengatur hak dan kewajiban setiap warga negara untuk ikut serta dalam usaha pertahanan dan keamanan negara (Sishankamrata).",
        "PPKN / TWK",
        options
      );
    }
    if (clean.includes("pekerjaan") && (clean.includes("layak") || clean.includes("penghidupan"))) {
      return formatOptionAnswer(
        "Pasal 27 Ayat 2",
        "Pasal 27 ayat (2) UUD 1945 menyatakan bahwa tiap-tiap warga negara berhak atas pekerjaan dan penghidupan yang layak bagi kemanusiaan.",
        "PPKN / TWK",
        options
      );
    }
  }

  // 31B. Markas Besar Organisasi Internasional (skip if user specifically asks for country vs city)
  if (
    (clean.includes("markas") || clean.includes("kantor pusat") ||
     clean.includes("headquarter") || clean.includes("berada di kota") ||
     clean.includes("di kota manakah") || clean.includes("di kota mana")) &&
    !/\b(?:di\s+negara|negara\s+mana|negara\s+manakah|negara\s+apa)\b/i.test(clean) &&
    !/^\s*negara\b/i.test(clean)
  ) {
    if (clean.includes("pbb") || clean.includes("perserikatan bangsa-bangsa") || clean.includes("united nations")) {
      return formatOptionAnswer(
        "New York",
        "Markas besar Perserikatan Bangsa-Bangsa (PBB / UN) terletak di New York City, Amerika Serikat.",
        "PENGETAHUAN UMUM",
        options
      );
    }
    if (clean.includes("unesco")) {
      return formatOptionAnswer(
        "Paris",
        "Markas besar UNESCO (organisasi pendidikan, keilmuan, dan kebudayaan PBB) terletak di Paris, Prancis.",
        "PENGETAHUAN UMUM",
        options
      );
    }
    if (clean.includes("who") || clean.includes("kesehatan dunia")) {
      return formatOptionAnswer(
        "Jenewa",
        "Markas besar Organisasi Kesehatan Dunia (WHO) terletak di Jenewa, Swiss.",
        "PENGETAHUAN UMUM",
        options
      );
    }
    if (clean.includes("asean")) {
      return formatOptionAnswer(
        "Jakarta",
        "Sekretariat Jenderal / Markas Besar ASEAN terletak di Jakarta, Indonesia.",
        "PENGETAHUAN UMUM",
        options
      );
    }
    if (clean.includes("wto") || clean.includes("perdagangan dunia")) {
      return formatOptionAnswer(
        "Jenewa",
        "Markas besar Organisasi Perdagangan Dunia (WTO) terletak di Jenewa, Swiss.",
        "PENGETAHUAN UMUM",
        options
      );
    }
    if (clean.includes("fao") || clean.includes("pangan dan pertanian")) {
      return formatOptionAnswer(
        "Roma",
        "Markas besar Organisasi Pangan dan Pertanian (FAO) terletak di Roma, Italia.",
        "PENGETAHUAN UMUM",
        options
      );
    }
    if (clean.includes("mahkamah internasional") || clean.includes("icj")) {
      return formatOptionAnswer(
        "Den Haag",
        "Mahkamah Internasional (International Court of Justice / ICJ) bermarkas di Den Haag (The Hague), Belanda.",
        "PENGETAHUAN UMUM",
        options
      );
    }
  }

  if ((clean.includes("perang dunia i") || clean.includes("perang dunia 1") || clean.includes("1919")) && clean.includes("perjanjian")) {
    return formatOptionAnswer(
      "Perjanjian Versailles",
      "Perjanjian damai yang secara resmi mengakhiri Perang Dunia I antara Sekutu dan Jerman adalah Perjanjian Versailles (ditandatangani tahun 1919).",
      "SEJARAH DUNIA",
      options
    );
  }

  // 31C. Perjanjian Diplomasi Sejarah RI (only match specific asked dimension: territory/delegation/city)
  if (
    (clean.includes("linggajati") || clean.includes("linggarjati")) &&
    (clean.includes("wilayah") || clean.includes("de facto") || clean.includes("diakui")) &&
    !/\b(?:kapan|tanggal|delegasi|siapa|tempat|di\s+mana)\b/i.test(clean)
  ) {
    return formatOptionAnswer(
      "Jawa, Madura, dan Sumatera",
      "Perjanjian Linggajati (1946-1947) menghasilkan pengakuan de facto wilayah Republik Indonesia oleh Belanda yang meliputi Jawa, Madura, dan Sumatera.",
      "SEJARAH INDONESIA",
      options
    );
  }
  if (
    clean.includes("renville") &&
    (clean.includes("delegasi") || clean.includes("pemimpin") || clean.includes("wakil indonesia") || clean.includes("diketuai")) &&
    !/\b(?:kapan|tanggal|isi|hasil|kapal|di\s+mana)\b/i.test(clean)
  ) {
    return formatOptionAnswer(
      "Amir Sjarifuddin",
      "Perjanjian Renville (1948) ditandatangani di atas kapal perang AS USS Renville, dipimpin oleh delegasi RI Amir Sjarifuddin.",
      "SEJARAH INDONESIA",
      options
    );
  }
  if (
    (clean.includes("konferensi meja bundar") || clean.includes("kmb")) &&
    (clean.includes("kota") || clean.includes("di mana") || clean.includes("tempat") || clean.includes("diselenggarakan")) &&
    !/\b(?:kapan|tanggal|delegasi|siapa|isi|hasil|dampak)\b/i.test(clean)
  ) {
    return formatOptionAnswer(
      "Den Haag",
      "Konferensi Meja Bundar (KMB) diselenggarakan di Den Haag, Belanda pada tahun 1949, menghasilkan pengakuan kedaulatan Indonesia oleh Belanda.",
      "SEJARAH INDONESIA",
      options
    );
  }

  // 31D. Proklamasi Kemerdekaan RI (Penandatangan & Tokoh)
  if (
    clean.includes("proklamasi") &&
    (clean.includes("menandatangani") || clean.includes("penandatangan") || clean.includes("tanda tangan"))
  ) {
    if (clean.includes("tidak") || clean.includes("bukan")) {
      return formatOptionAnswer(
        "Sukarni (atau Sayuti Melik)",
        "Naskah Proklamasi Kemerdekaan Indonesia hanya ditandatangani oleh Ir. Soekarno dan Drs. Mohammad Hatta atas nama bangsa Indonesia (atas usulan Sukarni). Tokoh lain seperti Sukarni, Sayuti Melik, dan Ahmad Soebardjo hadir namun tidak ikut menandatanganinya.",
        "SEJARAH INDONESIA",
        options
      );
    } else {
      return formatOptionAnswer(
        "Ir. Soekarno dan Drs. Mohammad Hatta",
        "Naskah Proklamasi Kemerdekaan RI ditandatangani oleh Ir. Soekarno dan Drs. Mohammad Hatta atas nama bangsa Indonesia.",
        "SEJARAH INDONESIA",
        options
      );
    }
  }

  // ============================================================================
  // 27. MAJOR WORLD EVENTS, TOURNAMENTS & FRESHNESS FACTS
  // ============================================================================
  // Piala Dunia 2026 Host / Location
  if (
    (clean.includes("piala dunia 2026") || clean.includes("world cup 2026")) &&
    (/\b(di mana|di kota mana|kota mana|tuan rumah|lokasi|tempat|diselenggarakan|diadakan|negara mana|host|venue)\b/i.test(clean) ||
     clean === "di mana piala dunia 2026 diselenggarakan" ||
     clean === "tuan rumah piala dunia 2026") &&
    !clean.includes("juara") && !clean.includes("pemenang")
  ) {
    return formatOptionAnswer(
      "Amerika Serikat, Kanada, dan Meksiko",
      "Piala Dunia FIFA 2026 diselenggarakan bersama oleh tiga negara: Amerika Serikat, Kanada, dan Meksiko.",
      "OLAHRAGA & EVENT DUNIA",
      options
    );
  }

  // Piala Dunia 2026 Schedule / Start Date
  if (
    (clean.includes("piala dunia 2026") || clean.includes("world cup 2026")) &&
    /\b(kapan|tanggal berapa|jadwal|dimulai|dibuka)\b/i.test(clean) &&
    !clean.includes("juara") && !clean.includes("pemenang")
  ) {
    return formatOptionAnswer(
      "11 Juni 2026",
      "Piala Dunia FIFA 2026 dijadwalkan dibuka dan dimulai pada tanggal 11 Juni 2026 di Stadion Azteca, Meksiko.",
      "OLAHRAGA & EVENT DUNIA",
      options
    );
  }

  // Dynamic Temporal Event Factual Resolution (Authoritative runtime date rolling)
  const temporalFact = resolveTemporalFact(clean, getReferenceDate(), options);
  if (temporalFact) {
    return formatOptionAnswer(
      temporalFact.answer,
      temporalFact.explanation,
      temporalFact.category,
      options
    );
  }

  // Lembaga Pemilu Indonesia: DKPP vs Bawaslu vs KPU (target tegas agar tidak tertukar)
  const pemiluStem = clean.split(/(?:\r?\n|\s+)[a-e][.)]\s+/i)[0].trim();
  if (
    /\b(pemilu|pemilihan\s+umum)\b/i.test(pemiluStem) &&
    !/\b(bukan|kecuali|tidak\s+termasuk|selain|bukanlah|ketua|kapan|tahun\s+berapa|tanggal\s+berapa|alamat|gedung|kantor|pasal|undang-?undang|kepanjangan|singkatan|jumlah\s+anggota|sengketa\s+hasil|perselisihan\s+hasil)\b/i.test(pemiluStem) &&
    !/\b(amerika|as|usa|inggris|jepang|malaysia|singapura|prancis|jerman|korea|australia|india)\b/i.test(pemiluStem)
  ) {
    if (
      /\b(?:lembaga|badan|dewan|siapa)\b/i.test(pemiluStem) &&
      /\b(?:kode\s+etik|pelanggaran\s+kode\s+etik|kehormatan\s+penyelenggara)\b/i.test(pemiluStem) &&
      !/\bdkpp\b/i.test(pemiluStem)
    ) {
      return formatOptionAnswer(
        "Dewan Kehormatan Penyelenggara Pemilu (DKPP)",
        "DKPP adalah lembaga yang bertugas menangani pelanggaran kode etik penyelenggara pemilu di Indonesia.",
        "PPKN & TWK",
        options
      );
    }
    if (
      /\b(?:(?:lembaga|badan|instansi)(?:\s+negara)?\s+(?:(?:yang\s+)?(?:bertugas|berwenang|berfungsi)\s+mengawasi|pengawas)\s+(?:penyelenggaraan\s+)?(?:pemilu|pemilihan\s+umum)|pengawas\s+(?:penyelenggaraan\s+)?(?:pemilu|pemilihan\s+umum))\b/i.test(pemiluStem) &&
      !/\bbawaslu\b/i.test(pemiluStem)
    ) {
      return formatOptionAnswer(
        "Badan Pengawas Pemilihan Umum (Bawaslu)",
        "Bawaslu adalah lembaga pengawas penyelenggaraan pemilihan umum di Indonesia (berbeda dengan KPU sebagai penyelenggara dan DKPP sebagai penegak kode etik).",
        "PPKN & TWK",
        options
      );
    }
    if (
      /\b(?:(?:lembaga|badan|komisi|instansi)(?:\s+negara)?\s+(?:(?:yang\s+)?(?:bertugas|berwenang|berfungsi)\s+menyelenggarakan|penyelenggara)\s+(?:pemilu|pemilihan\s+umum))\b/i.test(pemiluStem) &&
      !/\b(?:pengawas|mengawasi|kode\s+etik|kehormatan|kpu)\b/i.test(pemiluStem)
    ) {
      return formatOptionAnswer(
        "Komisi Pemilihan Umum (KPU)",
        "KPU adalah lembaga penyelenggara pemilihan umum di Indonesia yang bersifat nasional, tetap, dan mandiri.",
        "PPKN & TWK",
        options
      );
    }
  }

  // Paus Leo XIV (Konklaf 2025, Paus ke-267) — dijaga ketat agar tidak bentrok dengan hewan paus
  if (
    /\b(paus|konklaf)\b/i.test(pemiluStem) &&
    !/\b(bukan|kecuali|tidak\s+termasuk|selain|bukanlah|sebelum|sebelumnya|mantan|ikan|hewan|binatang|mamalia|satwa|biru|orca|sperma|bungkuk|beluga|narwhal|laut|samudra|sirip|paru|bernapas|ekolokasi|plankton|krill|spesies|cetacea|terbesar|terberat)\b/i.test(pemiluStem)
  ) {
    if (/\bpaus\s+leo\s+(?:xiv|14|ke-?14)\b/i.test(pemiluStem) && /\b(?:nama\s+lahir|nama\s+asli|nama\s+kecil|nama\s+lengkap\s+asli)\b/i.test(pemiluStem)) {
      return formatOptionAnswer(
        "Robert Francis Prevost",
        "Paus Leo XIV lahir dengan nama Robert Francis Prevost dan terpilih sebagai Paus ke-267 pada 8 Mei 2025.",
        "SEJARAH & TOKOH DUNIA",
        options
      );
    }
    if (
      !/\b(kapan|tanggal\s+berapa|tahun\s+berapa|di\s+mana|dimana|asal\s+negara|negara\s+asal|kewarganegaraan|umur|usia|lahir|nama\s+lahir|nama\s+asli)\b/i.test(pemiluStem) &&
      (/\b(?:paus\s+(?:yang\s+)?terpilih\s+(?:(?:pada\s+)?(?:tahun\s+|mei\s+)?)?2025|konklaf\s+(?:vatikan\s+)?2025|paus\s+ke-?267|paus\s+(?:baru\s+)?pengganti\s+paus\s+fransiskus|pengganti\s+paus\s+fransiskus)\b/i.test(pemiluStem))
    ) {
      return formatOptionAnswer(
        "Paus Leo XIV",
        "Paus Leo XIV (Robert Francis Prevost) terpilih pada 8 Mei 2025 dalam konklaf Vatikan sebagai Paus ke-267 menggantikan Paus Fransiskus.",
        "SEJARAH & TOKOH DUNIA",
        options
      );
    }
  }

  // Juara Piala Dunia 2022
  if (
    /\b(piala dunia 2022|world cup 2022)\b/i.test(clean) && /\b(juara|pemenang|champion)\b/i.test(clean)
  ) {
    return formatOptionAnswer(
      "Argentina",
      "Juara Piala Dunia FIFA 2022 di Qatar adalah tim nasional Argentina setelah mengalahkan Prancis di babak final.",
      "OLAHRAGA & SEJARAH",
      options
    );
  }

  // Tuan Rumah Piala Dunia 2030
  if (
    (clean.includes("piala dunia 2030") || clean.includes("world cup 2030")) &&
    /\b(tuan rumah|di mana|diselenggarakan|diadakan|negara mana|host)\b/i.test(clean)
  ) {
    return formatOptionAnswer(
      "Spanyol, Portugal, dan Maroko",
      "Piala Dunia FIFA 2030 akan diselenggarakan utama di Spanyol, Portugal, dan Maroko (dengan 3 laga pembuka di Uruguay, Argentina, dan Paraguay).",
      "OLAHRAGA & EVENT DUNIA",
      options
    );
  }

  // Olimpiade 2028 Host / Location
  if (
    (clean.includes("olimpiade 2028") || clean.includes("olympic 2028")) &&
    (/\b(di mana|di kota mana|kota mana|tuan rumah|lokasi|tempat|diselenggarakan|diadakan|venue|host)\b/i.test(clean) ||
     clean === "di mana olimpiade 2028 diadakan" ||
     clean === "tuan rumah olimpiade 2028") &&
    !clean.includes("juara") && !clean.includes("pemenang")
  ) {
    return formatOptionAnswer(
      "Los Angeles, Amerika Serikat",
      "Olimpiade Musim Panas 2028 (Games of the XXXIV Olympiad) dijadwalkan diselenggarakan di Los Angeles, California, Amerika Serikat.",
      "OLAHRAGA & EVENT DUNIA",
      options
    );
  }

  // Olimpiade 2028 Schedule
  if (
    (clean.includes("olimpiade 2028") || clean.includes("olympic 2028")) &&
    /\b(kapan|jadwal|tanggal berapa|dijadwalkan|dimulai)\b/i.test(clean) &&
    !clean.includes("juara") && !clean.includes("pemenang")
  ) {
    return formatOptionAnswer(
      "14 - 30 Juli 2028",
      "Olimpiade Los Angeles 2028 dijadwalkan berlangsung pada tanggal 14 hingga 30 Juli 2028.",
      "OLAHRAGA & EVENT DUNIA",
      options
    );
  }

  // Frekuensi Turnamen Olahraga Dunia
  if (
    (clean.includes("piala dunia") || clean.includes("world cup") || clean.includes("olimpiade") || clean.includes("olympic")) &&
    (/\b(berapa\s+tahun|tiap\s+berapa|setiap\s+berapa|frekuensi|siklus|interval)\b/i.test(clean) ||
     clean.includes("berapa tahun sekali"))
  ) {
    return formatOptionAnswer(
      "4 tahun sekali",
      "Turnamen utama dunia seperti Piala Dunia FIFA dan Olimpiade diselenggarakan secara berkala setiap 4 tahun sekali.",
      "OLAHRAGA",
      options
    );
  }

  // Jumlah Pemain Olahraga
  if (
    (/\b(jumlah|berapa)\s+(?:banyak\s+)?pemain\b/i.test(clean) || clean.includes("berapa pemain") || clean.includes("jumlah pemain")) &&
    (clean.includes("lapangan") || clean.includes("satu tim") || clean.includes("tim") || clean.includes("pertandingan"))
  ) {
    if (clean.includes("sepak bola") || clean.includes("sepakbola") || clean.includes("football") || clean.includes("soccer")) {
      return formatOptionAnswer(
        "11 pemain",
        "Jumlah pemain dalam satu tim sepak bola di atas lapangan adalah 11 orang (termasuk 1 orang penjaga gawang).",
        "OLAHRAGA",
        options
      );
    }
    if (clean.includes("basket") || clean.includes("basketball")) {
      return formatOptionAnswer(
        "5 pemain",
        "Jumlah pemain dalam satu tim bola basket di atas lapangan pertandingan adalah 5 orang.",
        "OLAHRAGA",
        options
      );
    }
    if (clean.includes("voli") || clean.includes("volleyball")) {
      return formatOptionAnswer(
        "6 pemain",
        "Jumlah pemain dalam satu tim bola voli di dalam lapangan pertandingan adalah 6 orang.",
        "OLAHRAGA",
        options
      );
    }
  }

  // Stale-prone temporal queries ("terbaru", "saat ini", "sekarang"): do NOT serve hardcoded 2024 answers!
  // Only answer if explicit year 2024 is requested; otherwise yield to temporalEngine / DeepSeek / Web Search.
  if (/\bjuara nba\s+2024\b/i.test(clean)) {
    return formatOptionAnswer(
      "Boston Celtics",
      "Juara NBA musim 2024 adalah Boston Celtics setelah mengalahkan Dallas Mavericks di Final NBA 2024.",
      "OLAHRAGA",
      options
    );
  }

  if (
    (clean.includes("ballon d'or") || clean.includes("ballon dor") || clean.includes("ballondor")) &&
    clean.includes("2024")
  ) {
    return formatOptionAnswer(
      "Rodri",
      "Pemenang penghargaan Ballon d'Or 2024 adalah Rodrigo Hernández Cascante (Rodri) dari Spanyol dan Manchester City.",
      "OLAHRAGA",
      options
    );
  }

  // Perang Dunia II Berakhir
  if (/\bperang dunia (?:ii|2)\s+berakhir\b/i.test(clean) || /\bkapan perang dunia (?:ii|2) berakhir\b/i.test(clean)) {
    return formatOptionAnswer(
      "2 September 1945",
      "Perang Dunia II secara resmi berakhir pada tanggal 2 September 1945 setelah upacara penandatanganan kapitulasi tanpa syarat oleh Kekaisaran Jepang di atas kapal perang USS Missouri.",
      "SEJARAH DUNIA",
      options
    );
  }

  // Pemilu Presiden 2024
  if (/\b(?:pemenang|juara)\s+(?:pemilu|pilpres)\s+(?:presiden\s+)?(?:indonesia\s+)?2024\b/i.test(clean)) {
    return formatOptionAnswer(
      "Prabowo Subianto",
      "Pemenang Pemilihan Umum Presiden Indonesia 2024 adalah pasangan Prabowo Subianto dan Gibran Rakabuming Raka.",
      "POLITIK & PEMILU",
      options
    );
  }

  return null;
}
