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

export function solveGkScienceAndCulture(
  text: string,
  clean: string,
  options?: Record<string, string>
): MathResult | "ESCALATE" | null {
  void text;
  // 6a. SUBSTANCE IDENTIFICATION FROM CHEMICAL FORMULA (Intent Mapping)
  // Queries like: "Rumus H2O", "Zat dengan rumus H2O", "Senyawa H2O", "Nama zat H2O" -> Expected: "Air"
  // While queries like "Rumus air?" -> Expected: "H2O"
  if (
    /^(?:rumus|zat\s+(?:dengan\s+)?rumus|senyawa(?:\s+dengan\s+rumus)?|nama\s+(?:zat|senyawa)(?:\s+dengan\s+rumus)?)\s+h2o\??$/i.test(clean) ||
    /^h2o\s+(?:adalah|merupakan)\s+(?:rumus\s+)?(?:kimia\s+)?(?:dari|senyawa)\b/i.test(clean) ||
    clean === "rumus h2o" ||
    clean === "zat dengan rumus h2o" ||
    clean === "senyawa h2o" ||
    clean === "nama zat h2o"
  ) {
    return formatOptionAnswer(
      "Air",
      "H2O adalah rumus kimia untuk air (dihidrogen monoksida).",
      "KIMIA",
      options
    );
  }

  // Common Salt (NaCl) identification intent
  if (
    /^(?:rumus|zat\s+(?:dengan\s+)?rumus|senyawa(?:\s+dengan\s+rumus)?|nama\s+(?:zat|senyawa)(?:\s+dengan\s+rumus)?)\s+nacl\??$/i.test(clean) ||
    clean === "rumus nacl"
  ) {
    return formatOptionAnswer(
      "Garam dapur",
      "NaCl adalah rumus kimia untuk garam dapur (natrium klorida).",
      "KIMIA",
      options
    );
  }

  // 6b. RUMUS KIMIA POPULER (Substance -> Formula)
  // Contoh: "Rumus kimia dari garam dapur adalah...", "Rumus kimia air", "Rumus air?"
  const kimiaMatch = clean.match(/(?:rumus\s+kimia|rumus)\s+(?:dari\s+)?([a-z\s]+?)(?:\s+adalah|\s+yaitu|\?|$)/i);
  if (kimiaMatch) {
    const zat = kimiaMatch[1].trim();
    if (RUMUS_KIMIA[zat]) {
      const item = RUMUS_KIMIA[zat];
      return formatOptionAnswer(
        item.rumus,
        `Rumus kimia dari ${zat} (${item.namaKimia}) adalah ${item.rumus}.`,
        "KIMIA",
        options
      );
    }
  }

  // 7. LAMBANG UNSUR KIMIA (2 arah: nama -> simbol & simbol -> nama)
  const isChemPropertyQuery =
    /\b(?:nomor\s+atom|nomor\s+massa|massa\s+atom|massa\s+jenis|berat\s+atom|golongan|periode|wujud|bentuk|fase|titik\s+(?:leleh|lebur|didih|beku)|sifat|kegunaan|manfaat|fungsi|penemu|ditemukan|elektron|proton|neutron|isotop|konfigurasi|bilangan\s+oksidasi|biloks|valensi|jumlah\s+(?:proton|neutron|elektron|kulit)|elektronegativitas|energi\s+ionisasi|jari-jari\s+atom|berwujud|berwarna|reaktif)\b/i.test(
      clean
    );
  const isChemBoolCheck =
    /\b(?:benarkah|betulkah|ya\s+atau\s+tidak|benar\s+atau\s+salah|betul\s+atau\s+salah)\b/i.test(clean) ||
    (/\bapakah\b/i.test(clean) && !isWhApakahQuery(text));

  if (!isChemPropertyQuery && !isChemBoolCheck) {
    const unsurMatch = clean.match(
      /(?:lambang|simbol)\s+(?:kimia\s+(?:unsur\s+)?|unsur(?:\s+kimia)?\s+)?(?:dari\s+|untuk\s+)?([a-z\s]+?)(?:\s+(?:pada\s+tabel\s+periodik|dalam\s+tabel\s+periodik|di\s+tabel\s+periodik|adalah|yaitu|itu|apakah|apa(?:\s+ya)?|ya)|\?|$)/i
    );
    if (unsurMatch) {
      const unsur = unsurMatch[1].replace(/^(?:unsur(?:\s+kimia)?|logam)\s+/i, "").trim();
      if (LAMBANG_UNSUR[unsur]) {
        const item = LAMBANG_UNSUR[unsur];
        return formatOptionAnswer(
          item.simbol,
          `Lambang kimia untuk ${unsur} adalah ${item.simbol} (berasal dari nama Latin "${item.namaLatin}").`,
          "KIMIA",
          options
        );
      }
    }

    const reverseSymbolMatch =
      clean.match(
        /(?:unsur(?:\s+kimia)?|nama\s+unsur(?:\s+kimia)?|logam(?:\s+cair|\s+berat|\s+mulia|\s+alkali)?|non[-\s]?logam|gas(?:\s+mulia)?|elemen(?:\s+kimia)?)\s+(?:(?:apakah|apa|manakah|mana)\s+)?(?:yang\s+)?(?:dengan|berlambang|bersimbol|memiliki|punya|mempunyai|dilambangkan(?:\s+(?:dengan|oleh))?|disimbolkan(?:\s+(?:dengan|oleh))?)\s+(?:simbol|lambang)?(?:\s*(?:kimia|unsur(?:\s+kimia)?))?\s*([a-z]{1,2})(?=\s*(?:[?!.,)]|\s+(?:pada|dalam|di|adalah|yaitu|merupakan|itu|disebut|dinamakan|bernama|apa|apakah|ya)\b|$))/i
      ) ||
      clean.match(
        /(?:simbol|lambang)(?:\s+(?:kimia|unsur(?:\s+kimia)?))?\s+([a-z]{1,2})(?:\s+(?:pada|dalam|di)\s+tabel\s+periodik)?\s+(?:adalah|merupakan|yaitu|itu|menunjukkan|mewakili)\s+(?:simbol\s+|lambang\s+)?(?:untuk\s+|dari\s+)?(?:unsur|elemen|logam|gas|zat)/i
      ) ||
      clean.match(
        /^([a-z]{1,2})\s+(?:adalah|merupakan|itu)\s+(?:simbol|lambang)(?:\s+(?:kimia|unsur(?:\s+kimia)?))?/i
      ) ||
      clean.match(
        /^(?:apa(?:kah)?\s+)?(?:arti\s+|nama\s+)?(?:dari\s+)?(?:simbol|lambang)\s+(?:kimia\s+unsur\s+|unsur(?:\s+kimia)?\s+|kimia\s+)([a-z]{1,2})(?:\s+(?:pada|dalam|di)\s+tabel\s+periodik)?(?:\s+(?:adalah|yaitu|itu|apakah|apa))?\s*\??$/i
      );

    if (reverseSymbolMatch) {
      const sym = reverseSymbolMatch[1].toLowerCase().trim();
      if (SIMBOL_KE_UNSUR[sym]) {
        const info = SIMBOL_KE_UNSUR[sym];
        return formatOptionAnswer(
          info.nama,
          `Simbol kimia ${sym.toUpperCase()} adalah ${info.nama} (berasal dari nama Latin "${info.namaLatin}").`,
          "KIMIA",
          options
        );
      }
    }
  }

  // Logam Tanah Jarang / Rare Earth Element (Nd = Neodimium)
  if (
    (clean.includes("tanah jarang") || clean.includes("rare earth") || clean.includes("magnet permanen")) &&
    (clean.includes("nd") || clean.includes("lambang nd") || clean.includes("simbol nd") || clean.includes("neodimium") || clean.includes("neodymium"))
  ) {
    return formatOptionAnswer(
      "Neodimium",
      "Logam tanah jarang (rare earth element) dengan lambang Nd yang esensial untuk pembuatan magnet permanen kuat pada motor kendaraan listrik adalah Neodimium (Nd).",
      "KIMIA",
      options
    );
  }

  // 8. ASTRONOMI & TATA SURYA
  const isEarthOrLivingEntity =
    clean.includes("hewan") ||
    clean.includes("binatang") ||
    clean.includes("makhluk hidup") ||
    clean.includes("organisme") ||
    clean.includes("tumbuhan") ||
    clean.includes("tanaman") ||
    clean.includes("pohon") ||
    clean.includes("bunga") ||
    clean.includes("dinosaurus") ||
    clean.includes("manusia") ||
    clean.includes("gunung") ||
    clean.includes("danau") ||
    clean.includes("sungai") ||
    clean.includes("samudra") ||
    clean.includes("gurun") ||
    clean.includes("negara") ||
    clean.includes("pulau") ||
    clean.includes("di planet bumi") ||
    clean.includes("pada planet bumi") ||
    clean.includes("di bumi") ||
    clean.includes("pada bumi");

  if (!isEarthOrLivingEntity) {
    // Jumlah planet di tata surya
    if (
      (/\b(?:berapa|jumlah)\s+(?:ada\s+)?planet\b/i.test(clean) || /\bada\s+berapa\s+planet\b/i.test(clean)) &&
      (clean.includes("tata surya") || clean.includes("solar system") || clean.includes("matahari"))
    ) {
      return {
        answer: "8 planet",
        category: "ASTRONOMI",
        confidence: 1,
        explanation: "Tata surya kita memiliki 8 planet utama yang diakui IAU: Merkurius, Venus, Bumi, Mars, Jupiter, Saturnus, Uranus, dan Neptunus (Pluto diklasifikasikan sebagai planet kerdil sejak 2006).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    // Perbandingan planet (Jupiter vs Bumi)
    if (
      /\bmana\s+(?:yang\s+)?lebih\s+(?:besar|kecil)\b/i.test(clean) &&
      clean.includes("jupiter") && clean.includes("bumi")
    ) {
      const isBesar = clean.includes("besar");
      return {
        answer: isBesar ? "Jupiter" : "Bumi",
        category: "ASTRONOMI",
        confidence: 1,
        explanation: isBesar
          ? "Jupiter adalah planet terbesar di Tata Surya kita (volume sekitar 1.300 kali Bumi), jauh lebih besar daripada Bumi."
          : "Bumi jauh lebih kecil jika dibandingkan dengan Jupiter.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    // Planetary Satellite Knowledge Graph (strict natural satellite intent; skip artificial sats & lunar mechanics)
    const isArtificialSatQuery =
      /\b(buatan|komunikasi|cuaca|palapa|sputnik|gps|navigasi|iss|stasiun|pertama|diluncurkan|fungsi|kegunaan|orbiter)\b/i.test(clean);
    const isLunarMechanicsQuery =
      /\b(gerhana|fase|purnama|rotasi|revolusi|pasang\s+surut|jarak|gravitasi|kala|hari)\b/i.test(clean) &&
      !/\bsatelit\b/i.test(clean);
    const isSatelliteQuery = /\b(satelit|bulan\s+alami|satelit\s+alami)\b/i.test(clean) && !isArtificialSatQuery && !isLunarMechanicsQuery;
    if (isSatelliteQuery) {
      const PLANETARY_SATELLITE_GRAPH: Record<string, { largest: string; count: number; name: string; explanation: string }> = {
        saturnus: {
          largest: "Titan",
          count: 146,
          name: "Saturnus",
          explanation: "Satelit alami terbesar milik planet Saturnus adalah Titan (satelit terbesar kedua di tata surya).",
        },
        jupiter: {
          largest: "Ganymede",
          count: 95,
          name: "Jupiter",
          explanation: "Satelit alami terbesar planet Jupiter (dan tata surya kita) adalah Ganymede.",
        },
        neptunus: {
          largest: "Triton",
          count: 16,
          name: "Neptunus",
          explanation: "Satelit alami terbesar planet Neptunus adalah Triton.",
        },
        uranus: {
          largest: "Titania",
          count: 28,
          name: "Uranus",
          explanation: "Satelit alami terbesar planet Uranus adalah Titania.",
        },
        mars: {
          largest: "Phobos",
          count: 2,
          name: "Mars",
          explanation: "Planet Mars memiliki 2 satelit alami (Phobos dan Deimos), dengan Phobos sebagai yang terbesar.",
        },
        bumi: {
          largest: "Bulan (Moon)",
          count: 1,
          name: "Bumi",
          explanation: "Satelit alami Bumi adalah Bulan (Moon).",
        },
        merkurius: {
          largest: "Tidak ada",
          count: 0,
          name: "Merkurius",
          explanation: "Planet Merkurius tidak memiliki satelit alami (0 satelit).",
        },
        venus: {
          largest: "Tidak ada",
          count: 0,
          name: "Venus",
          explanation: "Planet Venus tidak memiliki satelit alami (0 satelit).",
        },
      };

      if (clean.includes("cincin")) {
        const pData = PLANETARY_SATELLITE_GRAPH["saturnus"];
        return formatOptionAnswer(
          pData.largest,
          `Planet dengan cincin paling megah adalah Saturnus, dan satelit alami terbesarnya adalah Titan. ${pData.explanation}`,
          "ASTRONOMI",
          options
        );
      }

      for (const [planetKey, pData] of Object.entries(PLANETARY_SATELLITE_GRAPH)) {
        if (clean.includes(planetKey)) {
          if (clean.includes("berapa") || clean.includes("jumlah") || clean.includes("banyak")) {
            const countAns = pData.count === 0 ? "0 / Tidak ada" : `${pData.count}`;
            return formatOptionAnswer(
              countAns,
              `Planet ${pData.name} memiliki ${countAns} satelit alami. ${pData.explanation}`,
              "ASTRONOMI",
              options
            );
          }
          if (clean.includes("terbesar") || clean.includes("paling besar") || clean.includes("utama") || clean.includes("nama satelit") || clean.includes("satelit")) {
            return formatOptionAnswer(
              pData.largest,
              pData.explanation,
              "ASTRONOMI",
              options
            );
          }
        }
      }
    }

    const hasPlanetOrdinalOrExclusion = /\b(ke-?2|kedua|ke-?[3-9]|ketiga|bercincin|cincin|eksoplanet|luar\s+tata\s+surya|setelah|selain)\b/i.test(clean);
    if (!hasPlanetOrdinalOrExclusion && !clean.includes("satelit") && !clean.includes("bulan") && clean.includes("planet") && (clean.includes("terbesar") || clean.includes("paling besar") || clean.includes("paling gede") || clean.includes("tergede"))) {
      return {
        answer: "Jupiter",
        category: "ASTRONOMI",
        confidence: 1,
        explanation: "Planet terbesar di tata surya kita adalah Jupiter.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (!hasPlanetOrdinalOrExclusion && clean.includes("planet") && (clean.includes("terkecil") || clean.includes("paling kecil"))) {
      return {
        answer: "Merkurius",
        category: "ASTRONOMI",
        confidence: 1,
        explanation: "Planet terkecil di tata surya kita adalah Merkurius.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (!hasPlanetOrdinalOrExclusion && clean.includes("planet") && (clean.includes("terdekat") || clean.includes("paling dekat")) && clean.includes("matahari") && !clean.includes("bumi")) {
      return {
        answer: "Merkurius",
        category: "ASTRONOMI",
        confidence: 1,
        explanation: "Planet yang letaknya paling dekat dengan Matahari adalah Merkurius.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (!hasPlanetOrdinalOrExclusion && clean.includes("planet") && (clean.includes("terjauh") || clean.includes("paling jauh")) && clean.includes("matahari")) {
      return {
        answer: "Neptunus",
        category: "ASTRONOMI",
        confidence: 1,
        explanation: "Planet yang letaknya paling jauh dari Matahari adalah Neptunus.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (!hasPlanetOrdinalOrExclusion && clean.includes("planet") && (clean.includes("terpanas") || clean.includes("paling panas"))) {
      return {
        answer: "Venus",
        category: "ASTRONOMI",
        confidence: 1,
        explanation: "Planet terpanas di tata surya adalah Venus (suhu ~465°C), akibat efek rumah kaca ekstrem dari atmosfer karbon dioksida tebal.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Mengapa langit biru (Hamburan Rayleigh)
  if ((clean.includes("langit") && clean.includes("biru")) && (clean.includes("mengapa") || clean.includes("kenapa") || clean.includes("alasan") || clean.includes("sebab") || clean.includes("terlihat"))) {
    return {
      answer: "Hamburan Rayleigh",
      category: "FISIKA & SAINS",
      confidence: 1,
      explanation: "Langit tampak biru karena fenomena Hamburan Rayleigh (Rayleigh Scattering), di mana partikel gas di atmosfer menghamburkan gelombang cahaya pendek (warna biru) ke segala arah jauh lebih kuat daripada warna merah.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Verifikasi Matahari terbit dari timur
  if (clean.includes("matahari") && (clean.includes("terbit dari timur") || clean.includes("terbit di timur"))) {
    return {
      answer: "Benar",
      category: "ASTRONOMI",
      confidence: 1,
      explanation: "Benar, matahari tampak terbit dari timur dan terbenam di barat karena bumi berotasi dari barat ke timur.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (clean.includes("bintang fajar") || clean.includes("bintang kejora") || clean.includes("bintang senja")) {
    return {
      answer: "Venus",
      category: "ASTRONOMI",
      confidence: 1,
      explanation: "Planet Venus dijuluki sebagai Bintang Fajar atau Bintang Kejora karena tampak sangat terang di waktu fajar/senja.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (clean.includes("planet merah")) {
    return {
      answer: "Mars",
      category: "ASTRONOMI",
      confidence: 1,
      explanation: "Planet Mars dijuluki Planet Merah karena permukaannya kaya akan besi oksida (karat) yang berwarna kemerahan.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (clean.includes("planet") && clean.includes("cincin") && (clean.includes("indah") || clean.includes("terkenal"))) {
    return {
      answer: "Saturnus",
      category: "ASTRONOMI",
      confidence: 1,
      explanation: "Planet Saturnus terkenal memiliki sistem cincin es dan batu yang paling megah dan indah.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (
    clean.includes("satelit") &&
    clean.includes("bumi") &&
    !/\b(buatan|komunikasi|cuaca|palapa|sputnik|gps|navigasi|iss|stasiun|pertama|diluncurkan|fungsi|kegunaan|orbiter|berapa|jarak|kala|revolusi|rotasi)\b/i.test(clean) &&
    (/\b(alami|satu-satunya|nama\s+satelit)\b/i.test(clean) || /^(?:apakah|apa)\s+satelit\s+(?:planet\s+)?bumi/i.test(clean))
  ) {
    return {
      answer: "Bulan",
      category: "ASTRONOMI",
      confidence: 1,
      explanation: "Satelit alami bagi planet Bumi adalah Bulan.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 9. PERIBAHASA & UNGKAPAN BAHASA INDONESIA
  if (clean.includes("kambing hitam")) {
    return {
      answer: "Orang yang dipersalahkan atas suatu masalah meskipun bukan dia pelakunya",
      category: "BAHASA INDONESIA",
      confidence: 1,
      explanation: "Kambing hitam bermakna orang yang dipersalahkan atau dijadikan tumpuan kesalahan atas suatu perkara padahal bukan dia pelakunya.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  // Contoh: "Arti peribahasa 'tong kosong nyaring bunyinya' adalah...", "Makna peribahasa air beriak tanda tak dalam"
  for (const [peribahasa, arti] of Object.entries(PERIBAHASA_DICT)) {
    if (clean.includes(peribahasa)) {
      return {
        answer: arti,
        category: "BAHASA INDONESIA",
        confidence: 1,
        explanation: `Peribahasa "${peribahasa}" bermakna: ${arti}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 10. MAJAS BAHASA INDONESIA
  if (clean.includes("majas")) {
    if (clean.includes("benda mati") && (clean.includes("seolah-olah hidup") || clean.includes("seperti manusia"))) {
      return {
        answer: "Majas Personifikasi",
        category: "BAHASA INDONESIA",
        confidence: 1,
        explanation: "Majas Personifikasi melekatkan sifat-sifat insani (manusia) pada benda mati atau gagasan abstrak.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("melebih-lebihkan") || clean.includes("berlebihan")) {
      return {
        answer: "Majas Hiperbola",
        category: "BAHASA INDONESIA",
        confidence: 1,
        explanation: "Majas Hiperbola menyatakan sesuatu secara berlebihan melebihi kenyataan yang sebenarnya.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("merendahkan diri") || clean.includes("berlawanan dengan kenyataan yang sebenarnya untuk merendah")) {
      return {
        answer: "Majas Litotes",
        category: "BAHASA INDONESIA",
        confidence: 1,
        explanation: "Majas Litotes mengungkapkan sesuatu dengan merendahkan diri yang berlawanan dengan fakta sesungguhnya.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 11. PANCASILA & BUTIR PENGAMALAN
  // Contoh: "Lambang sila ke-4 adalah...", "Simbol sila ke 2 Pancasila", "Menghargai hasil karya orang lain merupakan pengamalan sila ke..."
  const lambangMatch = clean.match(/(?:lambang|simbol)\s+(?:dari\s+)?sila\s+(?:ke[- ]?)?([0-9a-z]+)/i) ||
                       clean.match(/sila\s+(?:ke[- ]?)?([0-9a-z]+).*?(?:lambang|simbol)/i);
  if (lambangMatch) {
    const key = lambangMatch[1].toLowerCase();
    if (LAMBANG_SILA[key]) {
      const item = LAMBANG_SILA[key];
      return {
        answer: item.simbol,
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: `Lambang Sila ${key.toUpperCase()} Pancasila ("${item.namaSila}") adalah ${item.simbol}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Pengamalan Sila
  if (clean.includes("pengamalan sila") || clean.includes("butir pancasila") || clean.includes("sesuai dengan sila") || clean.includes("cerminan sila")) {
    if (clean.includes("hasil karya") || clean.includes("hemat") || clean.includes("adil terhadap sesama") || clean.includes("kesejahteraan")) {
      return {
        answer: "Sila ke-5 (Keadilan Sosial bagi Seluruh Rakyat Indonesia)",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Menghargai hasil karya orang lain dan bersikap hemat/adil merupakan butir pengamalan Sila ke-5 Pancasila.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("musyawarah") || clean.includes("mufakat") || clean.includes("memaksakan kehendak") || clean.includes("pemilu")) {
      return {
        answer: "Sila ke-4 (Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan)",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Musyawarah mufakat dan tidak memaksakan kehendak kepada orang lain merupakan pengamalan Sila ke-4 Pancasila.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("cinta tanah air") || clean.includes("persatuan") || clean.includes("produk dalam negeri") || clean.includes("rela berkorban")) {
      return {
        answer: "Sila ke-3 (Persatuan Indonesia)",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Cinta tanah air, bangga produk Indonesia, dan menjaga persatuan bangsa merupakan pengamalan Sila ke-3 Pancasila.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("kemanusiaan") || clean.includes("tenggang rasa") || clean.includes("donor darah") || clean.includes("menjunjung tinggi hak asasi") || clean.includes("gemar melakukan kegiatan kemanusiaan")) {
      return {
        answer: "Sila ke-2 (Kemanusiaan yang Adil dan Beradab)",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Tenggang rasa dan kegiatan kemanusiaan merupakan pengamalan Sila ke-2 Pancasila.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("agama") || clean.includes("ibadah") || clean.includes("toleransi antarumat beragama") || clean.includes("tuhan")) {
      return {
        answer: "Sila ke-1 (Ketuhanan Yang Maha Esa)",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Toleransi beragama dan menjalankan ibadah sesuai kepercayaan merupakan pengamalan Sila ke-1 Pancasila.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Dedicated Cross-Domain Factual Direct Resolvers
  if (clean.includes("bapak pendidikan") || (clean.includes("hardiknas") && (clean.includes("siapa") || clean.includes("tokoh") || clean.includes("adalah")))) {
    return formatOptionAnswer(
      "Ki Hadjar Dewantara",
      "Bapak Pendidikan Nasional Indonesia yang hari lahirnya diperingati sebagai Hardiknas (2 Mei) adalah Ki Hadjar Dewantara.",
      "SEJARAH & TWK",
      options
    );
  }
  if (clean.includes("diponegoro") && (clean.includes("perang") || clean.includes("berlangsung") || clean.includes("kurun") || clean.includes("tahun"))) {
    return formatOptionAnswer(
      "1825–1830",
      "Perang Diponegoro (Perang Jawa) berlangsung antara kurun tahun 1825 hingga 1830.",
      "SEJARAH & TWK",
      options
    );
  }
  if (/\b(?:berapa\s+jumlah|jumlah)\b/i.test(clean) && /\b(?:bilik|ventrikel)\b/i.test(clean) && /\bjantung\b/i.test(clean)) {
    return formatOptionAnswer(
      "2 (Dua)",
      "Jantung manusia normal memiliki 2 bilik (ventrikel), yaitu ventrikel kanan dan kiri.",
      "BIOLOGI",
      options
    );
  }
  if (/\bpembuluh\s+darah\b/i.test(clean) && (/\bbilik\s+kiri\b/i.test(clean) || /\bkeluar\s+dari\s+(?:bilik\s+kiri|jantung)\b/i.test(clean) || /\bkaya\s+oksigen\b/i.test(clean))) {
    return formatOptionAnswer(
      "Aorta (Arteri Besar)",
      "Pembuluh darah utama yang membawa darah kaya oksigen keluar dari bilik kiri jantung menuju ke seluruh tubuh adalah Aorta.",
      "BIOLOGI",
      options
    );
  }
  if (
    clean.includes("indonesia raya") &&
    (clean.includes("pencipta") || clean.includes("diciptakan") || clean.includes("siapa")) &&
    !/\b(?:kapan|tanggal|tahun\s+berapa|di\s+mana|dimana|kota|pertama\s+kali|diperdengarkan|kongres)\b/i.test(clean)
  ) {
    return formatOptionAnswer(
      "Wage Rudolf Soepratman (W. R. Soepratman)",
      "Lagu kebangsaan Indonesia Raya diciptakan oleh Wage Rudolf Soepratman (W. R. Soepratman).",
      "SEJARAH & TWK",
      options
    );
  }
  if (
    clean.includes("asal nama benua amerika") ||
    (clean.includes("benua amerika") && (clean.includes("navigator") || clean.includes("diabadikan") || clean.includes("dijadikan asal nama") || clean.includes("vespucci")))
  ) {
    return formatOptionAnswer(
      "Amerigo Vespucci",
      "Nama benua Amerika diambil dan diabadikan dari nama navigator dan kartografer Italia, Amerigo Vespucci.",
      "SEJARAH DUNIA",
      options
    );
  }
  if (
    clean.includes("1492") &&
    (clean.includes("benua amerika") || clean.includes("penjelajah yang mendarat") || clean.includes("menemukan benua"))
  ) {
    return formatOptionAnswer(
      "Christopher Columbus",
      "Penjelajah yang mendarat di benua Amerika pada ekspedisi tahun 1492 di bawah bendera Spanyol adalah Christopher Columbus.",
      "SEJARAH DUNIA",
      options
    );
  }
  if (clean.includes("kabinet") && (clean.includes("prabowo") || clean.includes("gibran") || clean.includes("merah putih"))) {
    return formatOptionAnswer(
      "Kabinet Merah Putih",
      "Nama kabinet pemerintahan Presiden Prabowo Subianto dan Wakil Presiden Gibran Rakabuming Raka (2024-2029) adalah Kabinet Merah Putih.",
      "TATA NEGARA RI",
      options
    );
  }
  const asksNobelWinner =
    !/\b(?:penemuan\s+apa|penelitian\s+apa|alasan|mengapa|kenapa|kapan|di\s+mana|berkat\s+apa|topik|bidang\s+apa)\b/i.test(clean) &&
    /\b(?:siapa(?:kah)?|peraih|penerima|pemenang|dimenangkan|diraih|diberikan\s+kepada|tokoh|organisasi)\b/i.test(clean);
  if (
    asksNobelWinner &&
    (clean.includes("nobel kimia 2024") ||
      (clean.includes("nobel kimia") && clean.includes("2024")) ||
      (clean.includes("deepmind") && (clean.includes("alphafold") || clean.includes("protein")) && clean.includes("nobel")))
  ) {
    return formatOptionAnswer(
      "Demis Hassabis dan John Jumper",
      "Demis Hassabis dan John Jumper dari Google DeepMind memenangkan Hadiah Nobel Kimia 2024 atas penemuan prediksi struktur protein AlphaFold.",
      "SAINS & PENGHARGAAN",
      options
    );
  }
  if (
    asksNobelWinner &&
    (clean.includes("nihon hidankyo") ||
      (clean.includes("nobel perdamaian") && clean.includes("2024")) ||
      (clean.includes("penyintas bom atom") && (clean.includes("nobel") || clean.includes("organisasi"))))
  ) {
    return formatOptionAnswer(
      "Nihon Hidankyo",
      "Organisasi penyintas bom atom Jepang yang memenangkan Hadiah Nobel Perdamaian 2024 adalah Nihon Hidankyo.",
      "PENGHARGAAN DUNIA",
      options
    );
  }
  if (
    asksNobelWinner &&
    (clean.includes("nobel fisika 2024") ||
      (clean.includes("nobel fisika") && clean.includes("2024")) ||
      (clean.includes("nobel") && clean.includes("jaringan saraf") && clean.includes("machine learning")))
  ) {
    return formatOptionAnswer(
      "John Hopfield dan Geoffrey Hinton",
      "Hadiah Nobel Fisika 2024 dianugerahkan kepada John J. Hopfield dan Geoffrey E. Hinton atas penemuan dasar machine learning dengan jaringan saraf tiruan.",
      "SAINS & PENGHARGAAN",
      options
    );
  }
  if (
    clean.includes("okonjo-iweala") ||
    clean.includes("okonjo iweala") ||
    (clean.includes("wto") && (clean.includes("direktur jenderal") || clean.includes("dirjen") || clean.includes("nigeria")))
  ) {
    return formatOptionAnswer(
      "Ngozi Okonjo-Iweala",
      "Direktur Jenderal Organisasi Perdagangan Dunia (WTO) perempuan pertama dan tokoh Afrika pertama yang memimpin WTO adalah Dr. Ngozi Okonjo-Iweala.",
      "TOKOH DUNIA",
      options
    );
  }
  if (
    clean.includes("nauru") &&
    (clean.includes("ibu kota") || clean.includes("ibukota") || clean.includes("pusat pemerintahan") || clean.includes("de facto"))
  ) {
    return formatOptionAnswer(
      "Yaren",
      "Pusat pemerintahan dan ibu kota de facto dari negara Republik Nauru adalah distrik Yaren.",
      "GEOGRAFI",
      options
    );
  }
  if (
    (clean.includes("nahdlatul ulama") || /\bnu\b/i.test(clean)) &&
    (clean.includes("pendiri") || clean.includes("didirikan") || clean.includes("tokoh utama"))
  ) {
    return formatOptionAnswer(
      "K.H. Hasyim Asy'ari",
      "Tokoh ulama besar pendiri organisasi Islam Nahdlatul Ulama (NU) pada tahun 1926 adalah K.H. Hasyim Asy'ari.",
      "TOKOH & AGAMA",
      options
    );
  }
  if (
    (clean.includes("amerika serikat") || clean.includes("as") || clean.includes("presiden")) &&
    (clean.includes("dimakzulkan") || clean.includes("impeach") || clean.includes("pemakzulan")) &&
    clean.includes("pertama")
  ) {
    return formatOptionAnswer(
      "Andrew Johnson",
      "Presiden AS pertama yang dimakzulkan (impeached) oleh DPR AS adalah Andrew Johnson pada tahun 1868 (Richard Nixon mengundurkan diri sebelum pemakzulan penuh).",
      "SEJARAH DUNIA",
      options
    );
  }
  if (clean.includes("masa jabatan") && clean.includes("presiden") && (clean.includes("indonesia") || clean.includes("periode"))) {
    return formatOptionAnswer(
      "5 tahun",
      "Berdasarkan UUD 1945 Pasal 7, masa jabatan Presiden dan Wakil Presiden Republik Indonesia dalam satu periode adalah 5 tahun.",
      "HUKUM & TATA NEGARA",
      options
    );
  }
  if (clean.includes("pasar") && (clean.includes("penawaran dan permintaan") || (clean.includes("penawaran") && clean.includes("permintaan")))) {
    return formatOptionAnswer(
      "Pasar Bebas (Kapitalis)",
      "Sistem perekonomian di mana harga dan produksi diatur oleh kekuatan penawaran dan permintaan disebut sistem pasar bebas.",
      "EKONOMI",
      options
    );
  }
  if (clean.includes("sumba") && (clean.includes("kain") || clean.includes("tenun"))) {
    return formatOptionAnswer(
      "Kain Tenun Ikat (Hinggi)",
      "Kain tenun khas dari Pulau Sumba dan Nusa Tenggara Timur dikenal dengan sebutan kain Tenun Ikat Sumba.",
      "BUDAYA",
      options
    );
  }
  if (clean.includes("kamera") && clean.includes("diserap")) {
    return formatOptionAnswer(
      "Bahasa Belanda (camera obscura / Latin)",
      "Kata 'kamera' diserap ke dalam bahasa Indonesia melalui bahasa Belanda (camera), yang berakar dari bahasa Latin camera obscura.",
      "BAHASA INDONESIA",
      options
    );
  }
  if (
    clean.includes("olimpiade") &&
    clean.includes("2024") &&
    /\b(?:tuan\s+rumah|di\s+kota|kota\s+mana|kota\s+apa|negara\s+mana|negara\s+apa|diselenggarakan|berlangsung|diadakan|lokasi|tempat)\b/i.test(clean) &&
    !/\b(?:medali|peraih|juara|pemenang|emas|perak|perunggu|cabang|atlet|bulu\s+tangkis|panjat\s+tebing|angkat\s+besi|sepak\s+bola)\b/i.test(clean)
  ) {
    return formatOptionAnswer(
      "Prancis (Paris)",
      "Tuan rumah Olimpiade Musim Panas tahun 2024 adalah Paris, Prancis.",
      "OLAHRAGA",
      options
    );
  }
  if ((clean.includes("100 tahun") || clean.includes("satu abad")) && clean.includes("kemerdekaan") && clean.includes("indonesia")) {
    return formatOptionAnswer(
      "2045",
      "Indonesia merayakan 100 tahun (Satu Abad) kemerdekaannya pada tahun 2045.",
      "SEJARAH & TWK",
      options
    );
  }
  if (clean.includes("einstein") && (clean.includes("lahir") || clean.includes("kelahiran"))) {
    if (/\b(?:kapan|tahun\s+berapa|tanggal\s+berapa|hari\s+apa|bulan\s+apa)\b/i.test(clean) && !/\b(?:di\s+mana|kota\s+mana|tempat)\b/i.test(clean)) {
      const isYearOnly = /\btahun\s+berapa\b/i.test(clean);
      return formatOptionAnswer(
        isYearOnly ? "1879" : "14 Maret 1879",
        "Albert Einstein lahir pada 14 Maret 1879 di kota Ulm, Kerajaan Württemberg, Kekaisaran Jerman.",
        "SAINS & TOKOH",
        options
      );
    }
    return formatOptionAnswer(
      "Ulm",
      "Albert Einstein lahir di kota Ulm, Kerajaan Württemberg, Kekaisaran Jerman pada 14 Maret 1879.",
      "SAINS & TOKOH",
      options
    );
  }
  if (clean.includes("siapa albert einstein") || clean.includes("siapakah albert einstein")) {
    return formatOptionAnswer(
      "Fisikawan teoretis",
      "Albert Einstein adalah fisikawan teoretis terkemuka penemu teori relativitas dan peraih Nobel Fisika.",
      "SAINS & TOKOH",
      options
    );
  }
  if (clean.includes("einstein") && (clean.includes("wafat") || clean.includes("meninggal") || clean.includes("tahun berapa"))) {
    return formatOptionAnswer(
      "1955",
      "Albert Einstein wafat pada tahun 1955 di Princeton, New Jersey, Amerika Serikat.",
      "SAINS & TOKOH",
      options
    );
  }
  if ((clean.includes("soekarno") || clean.includes("sukarno")) && (clean.includes("makam") || clean.includes("dimakamkan") || clean.includes("kubur"))) {
    return formatOptionAnswer(
      "Kota Blitar, Jawa Timur",
      "Presiden pertama RI Ir. Soekarno dimakamkan di Kota Blitar, Jawa Timur.",
      "SEJARAH & TWK",
      options
    );
  }
  if (clean.includes("pearl harbor") && (clean.includes("letak") || clean.includes("lokasi") || clean.includes("di mana") || clean.includes("pangkalan"))) {
    return formatOptionAnswer(
      "Hawaii (Amerika Serikat)",
      "Pangkalan militer Pearl Harbor terletak di Oahu, Hawaii, Amerika Serikat.",
      "SEJARAH DUNIA",
      options
    );
  }
  if (
    (clean.includes("soekarno") || clean.includes("presiden pertama") || clean.includes("proklamasi")) &&
    clean.includes("wakil") &&
    /\b(?:siapa|siapakah|nama|didampingi)\b/i.test(clean) &&
    !/\b(?:lahir|di\s+mana|kota|kapan|wafat|meninggal|julukan|berapa|ke-[2-9]|kedua|gibran|hatta)\b/i.test(clean)
  ) {
    return formatOptionAnswer(
      "Drs. Mohammad Hatta (Bung Hatta)",
      "Wakil Presiden yang mendampingi Presiden Soekarno saat kemerdekaan Indonesia adalah Drs. Mohammad Hatta.",
      "SEJARAH INDONESIA",
      options
    );
  }
  if (clean.includes("hatta") && clean.includes("menjabat sebagai apa")) {
    return formatOptionAnswer(
      "Wakil Presiden Republik Indonesia",
      "Bung Hatta menjabat sebagai Wakil Presiden pertama Republik Indonesia saat kemerdekaan Indonesia.",
      "SEJARAH INDONESIA",
      options
    );
  }
  if (clean.includes("arti kata 'genting'") || clean.includes("arti kata \"genting\"")) {
    if (clean.includes("atap") || clean.includes("rumah")) {
      return formatOptionAnswer(
        "Atap rumah (penutup atap)",
        "Genting dalam kalimat tersebut bermakna penutup atap rumah.",
        "BAHASA INDONESIA",
        options
      );
    }
    return formatOptionAnswer(
      "Gawat / darurat / berbahaya",
      "Genting dalam kalimat tersebut bermakna keadaan gawat atau genting.",
      "BAHASA INDONESIA",
      options
    );
  }
  if (clean.includes("arti kata 'buku'") || clean.includes("arti kata \"buku\"")) {
    if (clean.includes("tulis") || clean.includes("baca") || clean.includes("kitab") || clean.includes("toko")) {
      return formatOptionAnswer(
        "Kitab / lembaran kertas yang dijilid untuk menulis",
        "Buku dalam kalimat tersebut bermakna lembaran kertas yang dijilid untuk menulis atau dibaca.",
        "BAHASA INDONESIA",
        options
      );
    }
    if (clean.includes("bambu") || clean.includes("tebu") || clean.includes("jari")) {
      return formatOptionAnswer(
        "Ruas / sambungan batang bambu",
        "Buku dalam kalimat tersebut bermakna ruas atau tempat tumbuh tunas pada bambu.",
        "BAHASA INDONESIA",
        options
      );
    }
  }

  // 12. HARI BESAR NASIONAL
  // Contoh: "Kapan hari lahir pancasila diperingati?", "Hari pahlawan diperingati setiap tanggal..."
  const isDateOrHolidayInquiry =
    clean.includes("tanggal") ||
    clean.includes("kapan") ||
    clean.includes("diperingati") ||
    clean.includes("peringatan") ||
    clean.includes("dirayakan") ||
    clean.includes("hari apa") ||
    clean.includes("jatuh pada") ||
    clean.includes("hari besar") ||
    clean.includes("hari nasional");

  if (isDateOrHolidayInquiry) {
    for (const [namaHari, info] of Object.entries(HARI_BESAR_NASIONAL)) {
      const isGeneric = ["kemerdekaan", "guru", "tni", "bhayangkara", "ibu"].includes(namaHari);
      const isMatch = isGeneric
        ? clean.includes(`hari ${namaHari}`) || clean.includes(`hut ${namaHari}`) || clean.includes(`hari kemerdekaan`)
        : clean.includes(namaHari);

      if (isMatch) {
        const isAnnualCommemoration = /\b(?:setiap\s+tanggal|setiap\s+tahun|diperingati|memperingati)\b/i.test(clean);
        const resolvedDate =
          namaHari === "sumpah pemuda" && !isAnnualCommemoration ? "28 Oktober 1928" : info.tanggal;
        return formatOptionAnswer(
          resolvedDate,
          `${info.nama} diperingati setiap tanggal ${info.tanggal} (berakar dari peristiwa ${namaHari === "sumpah pemuda" ? "28 Oktober 1928" : info.tanggal}). ${info.latarBelakang}`,
          "SEJARAH & TWK",
          options
        );
      }
    }
  }

  // 13. SEJARAH PERJANJIAN KEMERDEKAAN RI (Never echo treaty name when it is already the named subject of a different question)
  if (
    !clean.includes("linggajati") &&
    !clean.includes("linggarjati") &&
    (clean.includes("de facto") && (clean.includes("madura") || clean.includes("sumatra") || clean.includes("sumatera") || clean.includes("jawa")))
  ) {
    return {
      answer: "Perjanjian Linggajati (1946-1947)",
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: "Perjanjian Linggajati ditandatangani tahun 1947 di Kuningan, Jabar. Delegasi RI dipimpin Sutan Sjahrir. Hasilnya Belanda mengakui kedaulatan RI secara de facto atas Jawa, Madura, dan Sumatera.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (clean.includes("renville")) {
    if (clean.includes("milik negara") || clean.includes("negara mana") || clean.includes("kapal perang milik")) {
      return formatOptionAnswer("Amerika Serikat", "Perjanjian Renville berlangsung di atas kapal perang milik Amerika Serikat (USS Renville) pada 1948.", "SEJARAH", options);
    }
  } else if (clean.includes("garis van mook") || clean.includes("garis demarkasi van mook") || (clean.includes("uss renville") && !clean.includes("negara"))) {
    return {
      answer: "Perjanjian Renville (1948)",
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: "Perjanjian Renville berlangsung di atas kapal perang AS USS Renville pada 1948. Delegasi RI dipimpin Amir Sjarifuddin, menghasilkan garis batas demarkasi Van Mook.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (clean.includes("kmb") || clean.includes("konferensi meja bundar") || clean.includes("perjanjian meja bundar")) {
    if (
      (clean.includes("kota") || clean.includes("di mana") || clean.includes("tempat") || clean.includes("diselenggarakan")) &&
      !/\b(?:kapan|tanggal|delegasi|siapa|hasil|isi|dampak)\b/i.test(clean)
    ) {
      return {
        answer: "Den Haag (The Hague), Belanda",
        category: "SEJARAH",
        confidence: 1,
        explanation: "Konferensi Meja Bundar (KMB) 1949 diselenggarakan di kota Den Haag (The Hague), Belanda.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }
  if (clean.includes("bpupki")) {
    if (/\bwakil\s+ketua\b/i.test(clean)) {
      return {
        answer: "Ichibangase Yosio dan R.P. Soeroso",
        category: "SEJARAH INDONESIA",
        confidence: 1,
        explanation: "Wakil Ketua BPUPKI terdiri dari satu wakil dari Jepang (Ichibangase Yosio) dan satu wakil dari Indonesia (R.P. Soeroso).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/\bketua\b/i.test(clean) && !/\bwakil\b/i.test(clean)) {
      return {
        answer: "Dr. K.R.T. Radjiman Wedyodiningrat",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Ketua BPUPKI (Dokuritsu Junbi Cosakai) adalah Dr. K.R.T. Radjiman Wedyodiningrat.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }
  if (clean.includes("ppki")) {
    if (/\bwakil\s+ketua\b/i.test(clean)) {
      return {
        answer: "Drs. Mohammad Hatta",
        category: "SEJARAH INDONESIA",
        confidence: 1,
        explanation: "Wakil Ketua PPKI (Dokuritsu Junbi Inkai) adalah Drs. Mohammad Hatta, mendampingi Ketua Ir. Soekarno.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/\bketua\b/i.test(clean) && !/\bwakil\b/i.test(clean)) {
      return {
        answer: "Ir. Soekarno",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Ketua PPKI (Dokuritsu Junbi Inkai) adalah Ir. Soekarno, dengan wakil Drs. Mohammad Hatta.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 14. BIOLOGI & SAINS HAYATI
  // Definisi Fotosintesis
  if (
    /\b(?:apa\s+itu|pengertian|definisi|yang\s+dimaksud(?:\s+dengan)?)\s+fotosintesis\b/i.test(clean) ||
    clean === "fotosintesis" ||
    clean === "apa itu fotosintesis?" ||
    clean === "apa yang dimaksud fotosintesis" ||
    clean === "apa yang dimaksud fotosintesis?"
  ) {
    return {
      answer: "Proses pembuatan makanan pada tumbuhan menggunakan energi cahaya matahari.",
      category: "BIOLOGI",
      confidence: 1,
      explanation: "Fotosintesis adalah proses pembentukan zat makanan (glukosa) dari CO2 dan air menggunakan klorofil dan energi cahaya matahari.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const organelleTarget = asksForOrganelle(clean);
  if (
    organelleTarget ||
    clean.includes("mitokondria") ||
    clean.includes("kloroplas") ||
    clean.includes("ribosom") ||
    clean.includes("lisosom") ||
    clean.includes("respirasi sel") ||
    clean.includes("atp") ||
    clean.includes("sintesis protein") ||
    clean.includes("tempat fotosintesis") ||
    clean.includes("klorofil")
  ) {
    // Pertanyaan langsung tentang fungsi organel
    if (clean.includes("fungsi") && clean.includes("mitokondria")) {
      return {
        answer: "Tempat respirasi seluler dan penghasil energi (ATP)",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Fungsi utama mitokondria adalah sebagai tempat respirasi seluler untuk menghasilkan energi (ATP) bagi aktivitas sel (sering dijuluki 'powerhouse of cell').",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("fungsi") && clean.includes("kloroplas")) {
      return {
        answer: "Tempat berlangsungnya fotosintesis pada tumbuhan",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Fungsi kloroplas adalah menyerap energi cahaya matahari menggunakan pigmen klorofil untuk melangsungkan fotosintesis menghasilkan glukosa.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("fungsi") && clean.includes("ribosom")) {
      return {
        answer: "Tempat sintesis protein",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Fungsi utama ribosom adalah menerjemahkan kode genetik mRNA menjadi rangkaian asam amino (sintesis protein).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("fungsi") && clean.includes("lisosom")) {
      return {
        answer: "Pencernaan intraseluler dan autofagi",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Fungsi lisosom adalah mencerna molekul makanan, menghancurkan benda asing, dan mendaur ulang organel rusak (autofagi) melalui enzim hidrolitik.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const atpProduction = /\b(?:pembentukan|penghasil|menghasilkan|produksi|sintesis)\s+(?:sebagian\s+besar\s+)?atp\b/.test(clean)
      || /\batp\b[^?]*\brespirasi\s+seluler\b/.test(clean);
    if (!clean.includes("fotosintesis") && !clean.includes("kloroplas")
      && (clean.includes("respirasi sel") || clean.includes("penghasil energi") || clean.includes("powerhouse") || atpProduction)) {
      return {
        answer: "Mitokondria",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Mitokondria adalah organel sel yang berfungsi sebagai tempat respirasi seluler untuk menghasilkan energi (ATP).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("proses pembuatan makanan") || (clean.includes("pembuatan makanan") && clean.includes("klorofil"))) {
      return {
        answer: "Fotosintesis",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Fotosintesis adalah proses pembentukan glukosa/makanan pada tumbuhan berklorofil menggunakan energi cahaya matahari.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if ((organelleTarget || clean.includes("tempat")) && (clean.includes("fotosintesis") || clean.includes("klorofil") || clean.includes("kloroplas"))) {
      return {
        answer: "Kloroplas",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Kloroplas adalah organel sel tumbuhan yang mengandung klorofil dan berfungsi sebagai tempat fotosintesis.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("sintesis protein") || (organelleTarget && /\b(?:translasi|menerjemahkan)\s+mrna\b/.test(clean))) {
      return {
        answer: "Ribosom",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Ribosom adalah organel sel yang berfungsi sebagai tempat sintesis protein.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("pencernaan intraseluler") || clean.includes("autofagi")) {
      return {
        answer: "Lisosom",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Lisosom mengandung enzim hidrolitik yang berfungsi untuk pencernaan intraseluler dan autofagi.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Simbiosis
  if (clean.includes("simbiosis")) {
    if (clean.includes("lebah") && clean.includes("bunga") || clean.includes("saling menguntungkan")) {
      return {
        answer: "Simbiosis Mutualisme",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Simbiosis mutualisme adalah hubungan antar dua makhluk hidup yang saling menguntungkan (contoh: lebah dan bunga).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("remora") && clean.includes("hiu") || clean.includes("anggrek") && clean.includes("pohon") || clean.includes("satu untung") && clean.includes("tidak rugi")) {
      return {
        answer: "Simbiosis Komensalisme",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Simbiosis komensalisme menguntungkan satu pihak tanpa merugikan pihak lain (contoh: ikan remora dan hiu).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("benalu") || clean.includes("cacing pita") || clean.includes("kutu") || clean.includes("satu untung") && clean.includes("dirugikan")) {
      return {
        answer: "Simbiosis Parasitisme",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Simbiosis parasitisme menguntungkan satu pihak dan merugikan pihak inang (contoh: benalu pada pohon inang).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Defisiensi Vitamin — target-aware. Root bug: "vitamin apa" contains the
  // substring "vitamin a", so a question asking WHICH vitamin causes scurvy
  // matched the vitamin-A branch and answered the disease "Rabun Senja".
  // Match the vitamin letter as a whole word and answer the asked target:
  // vitamin name when the question asks "vitamin apa", disease otherwise.
  if (clean.includes("kekurangan vitamin") || clean.includes("defisiensi vitamin") || /\bvitamin\s+(?:apa|manakah)\b/.test(clean)) {
    const rows: Array<{ letter: string; disease: string; keys: RegExp; expl: string }> = [
      { letter: "Vitamin A", disease: "Rabun Senja (Hemeralopi)", keys: /\bvitamin\s*a\b|rabun senja|xeroftalmia/, expl: "Kekurangan vitamin A menyebabkan gangguan penglihatan seperti rabun senja dan xerophthalmia." },
      { letter: "Vitamin C", disease: "Skorbut (Scurvy)", keys: /\bvitamin\s*c\b|skorbut|sariawan/, expl: "Kekurangan vitamin C menyebabkan skorbut (gusi berdarah, sariawan, dan luka lambat sembuh)." },
      { letter: "Vitamin D", disease: "Rakhitis", keys: /\bvitamin\s*d\b|rakhitis|rakitis|tulang rapuh/, expl: "Kekurangan vitamin D dan kalsium menyebabkan pelunakan tulang atau rakhitis pada anak-anak." },
      { letter: "Vitamin B1", disease: "Beri-beri", keys: /\bvitamin\s*b1\b|beri-beri|beriberi/, expl: "Kekurangan vitamin B1 (tiamin) menyebabkan penyakit beri-beri." },
      { letter: "Vitamin K", disease: "Darah sukar membeku", keys: /\bvitamin\s*k\b|darah sukar membeku/, expl: "Vitamin K berperan penting dalam pembekuan darah (koagulasi). Kekurangan vitamin K membuat darah sukar membeku." },
    ];
    const asksVitamin = /\bvitamin\s+(?:apa|manakah|yang\s+menyebabkan)\b/.test(clean) || /\bvitamin\s+apa\b/.test(clean);
    for (const row of rows) {
      if (row.keys.test(clean)) {
        return {
          answer: asksVitamin ? row.letter : row.disease,
          category: "BIOLOGI",
          confidence: 1,
          explanation: row.expl,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Enzim Pencernaan
  if (clean.includes("enzim")) {
    if (clean.includes("ptialin") || clean.includes("amilase")) {
      if (/(?:enzim\s+(?:yang|apa|manakah)|nama\s+enzim)/i.test(clean)) {
        return formatOptionAnswer(
          "Ptialin (Amilase)",
          "Enzim yang berfungsi mencerna amilum (pati) menjadi maltosa di rongga mulut adalah ptialin (amilase).",
          "BIOLOGI",
          options
        );
      }
      if (clean.includes("zat makanan") || clean.includes("zat apa") || clean.includes("jenis apa") || clean.includes("mencerna apa")) {
        return formatOptionAnswer(
          "Karbohidrat (Amilum / Pati)",
          "Enzim amilase (ptialin) di dalam rongga mulut berfungsi mencerna zat karbohidrat (amilum/pati) menjadi maltosa.",
          "BIOLOGI",
          options
        );
      }
      return formatOptionAnswer(
        "Ptialin (Amilase)",
        "Enzim ptialin (amilase air liur) di rongga mulut mengubah amilum (karbohidrat) menjadi maltosa.",
        "BIOLOGI",
        options
      );
    }
    if (clean.includes("pepsin") || (clean.includes("lambung") && clean.includes("protein") && clean.includes("pepton"))) {
      return {
        answer: "Enzim Pepsin",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Enzim pepsin di lambung mengubah protein menjadi pepton.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("renin") || (clean.includes("lambung") && clean.includes("susu") && clean.includes("kasein"))) {
      return {
        answer: "Enzim Renin",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Enzim renin di lambung berfungsi mengendapkan protein kasein dari susu.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 15. RUMAH ADAT NUSANTARA
  // Contoh: "Rumah adat Tongkonan berasal dari...", "Apa rumah adat dari Sumatera Barat?"
  for (const [key, val] of Object.entries(RUMAH_ADAT)) {
    const keyRe = key === "panjang"
      ? /\brumah\s+(?:adat\s+)?panjang\b/i
      : new RegExp(`(?:^|[^a-z0-9])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i");
    if (keyRe.test(clean) && (clean.includes("rumah") || clean.includes("adat") || clean.includes("berasal") || clean.includes("daerah") || /\bsuku\b/.test(clean))) {
      if (/\bsuku\b/.test(clean)) {
        const suku = extractSukuFromDaerah(val.daerah);
        if (!suku) continue;
        return {
          answer: suku,
          category: "PENGETAHUAN UMUM",
          confidence: 1,
          explanation: `${val.rumah} adalah rumah adat khas ${suku} dari daerah ${val.daerah}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return {
        answer: val.daerah,
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: `${val.rumah} adalah rumah adat khas daerah ${val.daerah}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 16. SENJATA TRADISIONAL
  // Reverse lookup: "Senjata tradisional khas Jawa Barat...", "Senjata khas Aceh..."
  if ((clean.includes("senjata tradisional") || clean.includes("senjata khas") || (/\bsenjata\b/i.test(clean) && !clean.includes("bersenjata"))) && !/\b(?:siapa|pahlawan|tokoh|presiden|raja|pemimpin)\b/i.test(clean)) {
    if (clean.includes("jawa barat") || clean.includes("sunda")) {
      return {
        answer: "Kujang",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Kujang adalah senjata tradisional khas Jawa Barat (Sunda).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("aceh")) {
      return {
        answer: "Rencong",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Rencong adalah senjata tradisional khas Aceh.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("kalimantan") || clean.includes("dayak")) {
      return {
        answer: "Mandau",
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: "Mandau adalah senjata tradisional khas Kalimantan (Dayak).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Forward lookup: "Senjata tradisional Rencong berasal dari..."
  for (const [key, val] of Object.entries(SENJATA_TRADISIONAL)) {
    if (clean.includes("mirip " + key) || clean.includes("seperti " + key)) continue;
    const keyRe = new RegExp(`(?:^|[^a-z0-9])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i");
    if (keyRe.test(clean) && (clean.includes("berasal") || clean.includes("daerah") || clean.includes("provinsi") || clean.includes("dari mana") || /\bsuku\b/.test(clean))) {
      if (/\bsuku\b/.test(clean)) {
        const suku = extractSukuFromDaerah(val.daerah);
        if (!suku) continue;
        return {
          answer: suku,
          category: "PENGETAHUAN UMUM",
          confidence: 1,
          explanation: `${val.senjata} adalah senjata tradisional khas ${suku} dari ${val.daerah}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return {
        answer: val.daerah,
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: `${val.senjata} adalah senjata tradisional khas dari ${val.daerah}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 17. TARIAN TRADISIONAL
  // Contoh: "Tari Saman berasal dari mana?", "Tarian adat Piring berasal dari..."
  for (const [key, val] of Object.entries(TARIAN_TRADISIONAL)) {
    const keyRe = new RegExp(`(?:^|[^a-z0-9])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i");
    if (keyRe.test(clean) && (clean.includes("tari") || clean.includes("tarian") || clean.includes("berasal"))) {
      if (/\bsuku\b/.test(clean)) {
        const suku = extractSukuFromDaerah(val.daerah);
        if (!suku) continue;
        return {
          answer: suku,
          category: "PENGETAHUAN UMUM",
          confidence: 1,
          explanation: `${val.tarian} adalah tarian tradisional khas ${suku} dari ${val.daerah}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return {
        answer: val.daerah,
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: `${val.tarian} adalah tarian tradisional khas dari ${val.daerah}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 18. LAPISAN ATMOSFER BUMI
  // Contoh: "Lapisan atmosfer tempat terjadinya gejala cuaca seperti hujan dan angin adalah...", "Lapisan ozon terdapat pada lapisan...", "Tempat meteor habis terbakar..."
  // Target guard: distinguish the ATMOSPHERIC LAYER from a GAS/SUBSTANCE/ELEMENT/FORMULA/EFFECT inside that layer.
  const asksLayerExplicitly =
    /\b(?:lapisan\s+(?:atmosfer\s+)?(?:apa|apakah|mana|manakah|tempat|berikut)|(?:pada|di)\s+lapisan\s+(?:apa|apakah|mana|manakah)|lapisan\s+(?:ke-?\d|pertama|kedua|ketiga|keempat|kelima|terbawah|terluar|paling\s+bawah|paling\s+luar))\b/.test(clean) ||
    /\b(?:berada|terdapat|terletak)\s+(?:pada|di)\s+lapisan\s+(?:apa|apakah|mana|manakah)\b/.test(clean) ||
    /\blapisan\s+atmosfer\b/.test(clean);
  const asksGasOrSubstance =
    /\b(?:gas|molekul|senyawa|zat|unsur|atom|rumus|kimia)\s+(?:apa|apakah|mana|manakah|yang|di\s+(?:lapisan\s+)?(?:stratosfer|atmosfer)|pembentuk|penyerap)\b/.test(clean) ||
    /\b(?:tersusun|terdiri)\s+(?:dari|atas)\s+(?:gas|molekul|senyawa|zat|unsur|atom)\b/.test(clean) ||
    /\b(?:tersusun|terdiri)\s+(?:dari|atas)\s+apa\b/.test(clean) ||
    /\bgas\s+(?:ozon|utama|rumah\s+kaca)\b/.test(clean) ||
    /\b(?:apa\s+nama\s+gas|nama\s+gas)\b/.test(clean);
  const asksNonLayerAttr =
    /\b(?:fungsi|manfaat|peran|dampak|akibat|penyebab|penipisan|lubang|kerusakan|cfc|klorofluorokarbon|suhu|ketinggian|tebal|berapa\s+km|apa\s+itu|pengertian|definisi)\b/.test(clean);

  // Target is specifically the UV-absorbing gas in the stratosphere (not the layer name, and not element/formula/CFC)
  if (
    asksGasOrSubstance &&
    !asksLayerExplicitly &&
    !asksNonLayerAttr &&
    !/\b(?:unsur|atom|rumus|kimia|cfc|klorofluorokarbon|terbanyak|paling\s+banyak|persentase|persen|rumah\s+kaca)\b/.test(clean) &&
    (clean.includes("ozon") || clean.includes("ultraviolet") || /\buv\b/.test(clean)) &&
    (clean.includes("stratosfer") || clean.includes("atmosfer") || clean.includes("lapisan ozon")) &&
    !/\b(?:bukan|kecuali|selain)\b/.test(clean)
  ) {
    return formatOptionAnswer(
      "Ozon",
      "Gas di lapisan stratosfer yang berperan menyerap sebagian besar radiasi sinar ultraviolet (UV) dari Matahari adalah ozon (O₃).",
      "KIMIA / SAINS",
      options
    );
  }

  if (
    !(asksGasOrSubstance && !asksLayerExplicitly) &&
    !(asksNonLayerAttr && !/\blapisan\s+(?:atmosfer\s+)?(?:apa|apakah|mana|manakah|tempat)\b/.test(clean)) &&
    !/\b(?:rumus|kimia|unsur|atom|cfc|klorofluorokarbon|lubang\s+ozon|penipisan\s+ozon|kerusakan\s+ozon)\b/.test(clean) &&
    (clean.includes("atmosfer") || clean.includes("lapisan bumi") || clean.includes("ozon") || clean.includes("meteor") || clean.includes("aurora") || (clean.includes("lapisan") && clean.includes("satelit") && !clean.includes("negara") && !clean.includes("sputnik"))) &&
    !clean.includes("negara") && !clean.includes("sputnik") && !clean.includes("satelit alami") && !clean.includes("planet")
  ) {
    if (clean.includes("cuaca") || clean.includes("hujan") || clean.includes("awan") || clean.includes("angin") || clean.includes("petir") || clean.includes("pertama") || clean.includes("terbawah") || clean.includes("paling bawah")) {
      const item = ATMOSFER_BUMI["troposfer"];
      return {
        answer: item.nama,
        category: "GEOGRAFI / SAINS",
        confidence: 1,
        explanation: `${item.nama} (${item.urutan}, ${item.ketinggian}): ${item.fungsi}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("ozon") || clean.includes("ultraviolet") || clean.includes("uv") || clean.includes("pesawat jet") || clean.includes("kedua")) {
      const item = ATMOSFER_BUMI["stratosfer"];
      return {
        answer: item.nama,
        category: "GEOGRAFI / SAINS",
        confidence: 1,
        explanation: `${item.nama} (${item.urutan}, ${item.ketinggian}): ${item.fungsi}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("meteor") || clean.includes("terbakar") || clean.includes("suhu terdingin") || clean.includes("ketiga")) {
      const item = ATMOSFER_BUMI["mesosfer"];
      return {
        answer: item.nama,
        category: "GEOGRAFI / SAINS",
        confidence: 1,
        explanation: `${item.nama} (${item.urutan}, ${item.ketinggian}): ${item.fungsi}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("gelombang radio") || clean.includes("ionisasi") || clean.includes("aurora") || clean.includes("keempat")) {
      const item = ATMOSFER_BUMI["termosfer"];
      return {
        answer: "Termosfer (Ionosfer)",
        category: "GEOGRAFI / SAINS",
        confidence: 1,
        explanation: `${item.nama} (${item.urutan}, ${item.ketinggian}): ${item.fungsi}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("satelit buatan") || clean.includes("orbit satelit") || clean.includes("terluar") || clean.includes("kelima") || clean.includes("paling luar") || clean.includes("ruang angkasa")) {
      const item = ATMOSFER_BUMI["eksosfer"];
      return {
        answer: item.nama,
        category: "GEOGRAFI / SAINS",
        confidence: 1,
        explanation: `${item.nama} (${item.urutan}, ${item.ketinggian}): ${item.fungsi}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 19. KATA BAKU EBI (KBBI)
  // Contoh: "Bentuk baku dari apotik adalah...", "Penulisan kata yang baku antara praktik atau praktek adalah...", "Manakah kata baku berikut..."
  if (clean.includes("baku") || clean.includes("ejaan yang benar") || clean.includes("penulisan yang benar") || clean.includes("sesuai kbbi")) {
    if (options && Object.keys(options).length > 0) {
      for (const [optKey, optVal] of Object.entries(options)) {
        const cleanOpt = optVal.trim().toLowerCase();
        // Check if this option matches any standard word (baku)
        const matchData = Object.values(KATA_BAKU_EBI).find((d) => d.baku.toLowerCase() === cleanOpt);
        if (matchData) {
          return {
            answer: `${optKey}. ${matchData.baku}`,
            category: "BAHASA INDONESIA",
            confidence: 1,
            explanation: `Pilihan ${optKey} (${matchData.baku}) adalah kata baku menurut KBBI (bentuk tidak baku: ${matchData.tidakBaku}).`,
            engine: "LOCAL",
            latencyMs: 0,
            selectedOption: optKey,
          };
        }
      }
    }

    for (const [word, data] of Object.entries(KATA_BAKU_EBI)) {
      // Check if question mentions this word
      const regex = new RegExp(`\\b${word}\\b`, "i");
      if (regex.test(clean)) {
        return {
          answer: data.baku,
          category: "BAHASA INDONESIA",
          confidence: 1,
          explanation: `Bentuk baku menurut KBBI adalah "${data.baku}" (bukan "${data.tidakBaku}").`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // 20. SISTEM PEREDARAN DARAH & GOLONGAN DARAH
  if (clean.includes("golongan darah") || clean.includes("donor universal") || clean.includes("resipien universal")) {
    if (clean.includes("donor universal") || clean.includes("dapat mendonorkan ke semua") || clean.includes("bisa diberikan ke semua")) {
      return {
        answer: "Golongan Darah O",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Golongan darah O disebut Donor Universal karena tidak memiliki antigen A maupun B pada sel darah merahnya.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("resipien universal") || clean.includes("menerima dari semua") || clean.includes("bisa menerima darah dari semua")) {
      return {
        answer: "Golongan Darah AB",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Golongan darah AB disebut Resipien Universal karena tidak memiliki antibodi anti-A maupun anti-B dalam plasmanya.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  if (clean.includes("pembuluh darah") || clean.includes("pembuluh nadi") || clean.includes("pembuluh balik") || clean.includes("arteri") || clean.includes("vena")) {
    if ((clean.includes("keluar dari jantung") || clean.includes("meninggalkan jantung") || clean.includes("denyut terasa") || clean.includes("tebal")) && !clean.includes("vena")) {
      return {
        answer: "Pembuluh Arteri (Nadi)",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Pembuluh arteri (nadi) membawa darah kaya oksigen keluar dari jantung ke seluruh tubuh (kecuali arteri pulmonalis).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("menuju jantung") || clean.includes("kembali ke jantung") || clean.includes("banyak katup") || clean.includes("karbondioksida")) {
      return {
        answer: "Pembuluh Vena (Balik)",
        category: "BIOLOGI",
        confidence: 1,
        explanation: "Pembuluh vena (balik) membawa darah kaya karbon dioksida kembali menuju jantung (kecuali vena pulmonalis).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 21. SASTRA INDONESIA & KARYA KLASIK
  if (clean.includes("pramoedya") || clean.includes("tetralogi buru") || clean.includes("bumi manusia") || clean.includes("buya hamka") || clean.includes("van der wijck")) {
    const isNegation = /\b(?:bukan|kecuali|tidak|selain)\b/i.test(clean);
    if (clean.includes("pramoedya") && isNegation) {
      if (options && Object.keys(options).length > 0) {
        for (const [key, val] of Object.entries(options)) {
          const lVal = val.toLowerCase();
          if (lVal.includes("van der wijck") || lVal.includes("tenggelamnya") || lVal.includes("sitti nurbaya") || lVal.includes("laskar pelangi") || lVal.includes("lindungan ka'bah") || lVal.includes("lindungan kabah")) {
            return {
              answer: `${key}. ${val}`,
              category: "SASTRA INDONESIA",
              confidence: 1,
              explanation: `${val} adalah karya Buya Hamka / sastrawan lain, sedangkan Tetralogi Buru (Bumi Manusia, Anak Semua Bangsa, Jejak Langkah, Rumah Kaca) ditulis oleh Pramoedya Ananta Toer.`,
              engine: "LOCAL",
              latencyMs: 0,
              selectedOption: key,
            };
          }
        }
      }
      return {
        answer: "Tenggelamnya Kapal Van der Wijck",
        category: "SASTRA INDONESIA",
        confidence: 1,
        explanation: "Tenggelamnya Kapal Van der Wijck adalah karya Buya Hamka, bukan Pramoedya Ananta Toer.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if ((clean.includes("penulis") || clean.includes("pengarang") || clean.includes("siapa")) && (clean.includes("bumi manusia") || clean.includes("tetralogi buru"))) {
      return {
        answer: "Pramoedya Ananta Toer",
        category: "SASTRA INDONESIA",
        confidence: 1,
        explanation: "Pramoedya Ananta Toer adalah sastrawan Indonesia pencipta Tetralogi Buru (Bumi Manusia, Anak Semua Bangsa, Jejak Langkah, Rumah Kaca).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Round26: target entitas anatomi — pembuluh darah != ruang jantung.
  // "pembuluh ... dari jantung ke seluruh tubuh" = arteri, bukan bilik kiri;
  // pemicu lama jantung+seluruh tubuh mengabaikan kata target "pembuluh".
  if (clean.includes("pembuluh")) {
    if (/(?:dari|meninggalkan|keluar dari)\s+jantung|ke seluruh tubuh|membawa darah bersih|kaya oksigen/.test(clean) && !/kembali ke jantung|menuju jantung|darah kotor|kaya karbon/.test(clean)) {
      return { answer: "Arteri", category: "BIOLOGI", confidence: 0.98, explanation: "Pembuluh yang membawa darah keluar dari jantung ke seluruh tubuh adalah arteri.", engine: "LOCAL", latencyMs: 0 };
    }
    if (/kembali ke jantung|menuju jantung|ke jantung|darah kotor|kaya karbon/.test(clean)) {
      return { answer: "Vena", category: "BIOLOGI", confidence: 0.98, explanation: "Pembuluh yang membawa darah kembali menuju jantung adalah vena.", engine: "LOCAL", latencyMs: 0 };
    }
    if (/terkecil|halus|pertukaran (?:gas|zat)|antara arteri dan vena/.test(clean)) {
      return { answer: "Kapiler", category: "BIOLOGI", confidence: 0.98, explanation: "Pembuluh darah terkecil tempat pertukaran gas dan zat adalah kapiler.", engine: "LOCAL", latencyMs: 0 };
    }
  }
  // Ruang Jantung yang memompa darah ke seluruh tubuh (bukan pembuluh)
  if (!clean.includes("pembuluh") && clean.includes("jantung") && (clean.includes("memompa") || clean.includes("seluruh tubuh") || clean.includes("paling tebal"))) {
    return {
      answer: "Bilik Kiri (Ventrikel Kiri)",
      category: "BIOLOGI",
      confidence: 1,
      explanation: "Bilik kiri (ventrikel kiri) memiliki dinding otot paling tebal karena bertugas memompa darah bersih beroksigen ke seluruh tubuh.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 21. KLASIFIKASI BATUAN BUMI (Gunakan stem pertanyaan tanpa teks opsi MCQ agar opsi tidak membocorkan kata kunci)
  const rockOptStruct = detectOptionStructure(text);
  let rockStemRaw = text;
  if (rockOptStruct.hasOptions) {
    const firstOptIdx = text.search(/(?:^|\n|\s)(?:\(?[Aa]\)?[\.\):]?\s+\S)/);
    if (firstOptIdx > 0) {
      rockStemRaw = text.slice(0, firstOptIdx);
    }
  }
  const rockStemClean = rockStemRaw.toLowerCase().trim();
  if (
    (rockStemClean.includes("batuan") || rockStemClean.includes("batu marmer") || rockStemClean.includes("batu granit") || rockStemClean.includes("batu gamping") || rockStemClean.includes("batu apung")) &&
    !/\b(?:perbedaan|beda|bandingkan|perbandingan|jenis-jenis|sebutkan\s+jenis|manakah|antara)\b/i.test(rockStemClean)
  ) {
    const isIgneous =
      rockStemClean.includes("granit") ||
      rockStemClean.includes("andesit") ||
      rockStemClean.includes("basalt") ||
      rockStemClean.includes("obsidian") ||
      rockStemClean.includes("apung") ||
      rockStemClean.includes("magma membeku") ||
      ((rockStemClean.includes("magma") || rockStemClean.includes("lava")) &&
        (rockStemClean.includes("membeku") || rockStemClean.includes("mendingin") || rockStemClean.includes("pembekuan")));
    const isMetamorphic =
      rockStemClean.includes("marmer") ||
      rockStemClean.includes("pualam") ||
      rockStemClean.includes("sabak") ||
      rockStemClean.includes("kuarsit") ||
      rockStemClean.includes("malihan") ||
      rockStemClean.includes("tekanan dan suhu") ||
      (rockStemClean.includes("suhu") && rockStemClean.includes("tekanan"));
    const isSedimentary =
      rockStemClean.includes("pasir") ||
      rockStemClean.includes("gamping") ||
      rockStemClean.includes("kapur") ||
      rockStemClean.includes("konglomerat") ||
      rockStemClean.includes("breksi") ||
      rockStemClean.includes("endapan") ||
      rockStemClean.includes("pengendapan");
    const rockTypeHits = [isIgneous, isMetamorphic, isSedimentary].filter(Boolean).length;
    if (rockTypeHits === 1) {
      if (isIgneous) {
        return formatOptionAnswer(
          "Batuan Beku (Igneous Rock)",
          "Batuan beku terbentuk dari pembekuan magma atau lava (contoh: granit, andesit, basalt, obsidian, batu apung).",
          "GEOGRAFI / GEOLOGI",
          options
        );
      }
      if (isMetamorphic) {
        return formatOptionAnswer(
          "Batuan Metamorf (Malihan)",
          "Batuan metamorf (malihan) mengalami perubahan akibat pengaruh suhu dan tekanan tinggi dalam jangka waktu lama (contoh: marmer, sabak, kuarsit).",
          "GEOGRAFI / GEOLOGI",
          options
        );
      }
      if (isSedimentary) {
        return formatOptionAnswer(
          "Batuan Sedimen (Endapan)",
          "Batuan sedimen terbentuk dari proses pengendapan material hasil pelapukan atau sisa organisme (contoh: batu pasir, batu gamping/kapur, konglomerat).",
          "GEOGRAFI / GEOLOGI",
          options
        );
      }
    }
  }

  // 22. PEMBAGIAN ZONA WAKTU INDONESIA (WIB, WITA, WIT)
  if (clean.includes("zona waktu") || clean.includes("wib") || clean.includes("wita") || clean.includes("wit") || clean.includes("selisih waktu")) {
    if (clean.includes("selisih") && ((clean.includes("wib") && clean.includes("wit")) || (clean.includes("jakarta") && clean.includes("jayapura")))) {
      return {
        answer: "2 Jam",
        category: "GEOGRAFI",
        confidence: 1,
        explanation: "Selisih waktu antara WIB (GMT+7) dan WIT (GMT+9) adalah 2 jam (WIB lebih lambat 2 jam dari WIT).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("selisih") && ((clean.includes("wib") && clean.includes("wita")) || (clean.includes("wita") && clean.includes("wit")) || (clean.includes("jakarta") && clean.includes("bali")))) {
      return {
        answer: "1 Jam",
        category: "GEOGRAFI",
        confidence: 1,
        explanation: "Selisih waktu antara WIB (GMT+7) dan WITA (GMT+8), atau antara WITA dan WIT (GMT+9), adalah 1 jam.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("wib") && (clean.includes("gmt") || clean.includes("utc") || clean.includes("bujur"))) {
      return {
        answer: "GMT +7 (105° BT)",
        category: "GEOGRAFI",
        confidence: 1,
        explanation: "WIB (Waktu Indonesia Barat) berpatokan pada garis bujur 105° BT dengan acuan GMT+7, meliputi Jawa, Sumatera, Kalbar, dan Kalteng.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("wita") && (clean.includes("gmt") || clean.includes("utc") || clean.includes("bujur"))) {
      return {
        answer: "GMT +8 (120° BT)",
        category: "GEOGRAFI",
        confidence: 1,
        explanation: "WITA (Waktu Indonesia Tengah) berpatokan pada garis bujur 120° BT dengan acuan GMT+8, meliputi Sulawesi, Bali, NTB, NTT, Kalsel, Kaltim, dan Kaltara.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("wit") && (clean.includes("gmt") || clean.includes("utc") || clean.includes("bujur"))) {
      return {
        answer: "GMT +9 (135° BT)",
        category: "GEOGRAFI",
        confidence: 1,
        explanation: "WIT (Waktu Indonesia Timur) berpatokan pada garis bujur 135° BT dengan acuan GMT+9, meliputi Maluku, Maluku Utara, dan seluruh wilayah Papua.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 23. FAUNA INDONESIA & GARIS WALLACE / WEBER
  // Garis pemisah fauna
  if (clean.includes("garis") && (clean.includes("memisahkan") || clean.includes("pemisah")) && (clean.includes("fauna") || clean.includes("asiatis") || clean.includes("australis") || clean.includes("peralihan"))) {
    if (clean.includes("asiatis") && (clean.includes("peralihan") || clean.includes("tengah") || clean.includes("barat"))) {
      return {
        answer: "Garis Wallace",
        category: "GEOGRAFI / BIOLOGI",
        confidence: 1,
        explanation: "Garis Wallace adalah garis khayal yang memisahkan wilayah fauna tipe Asiatis (Barat) dengan tipe Peralihan/Wallacea (Tengah).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("australis") || (clean.includes("peralihan") && (clean.includes("timur") || clean.includes("papua")))) {
      return {
        answer: "Garis Weber (atau Garis Lydekker)",
        category: "GEOGRAFI / BIOLOGI",
        confidence: 1,
        explanation: "Garis Weber memisahkan fauna tipe Peralihan (Tengah) dengan tipe Australis (Timur/Papua).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  if (clean.includes("garis wallace")) {
    return {
      answer: "Memisahkan fauna Asiatis (Barat) dengan fauna Peralihan (Tengah)",
      category: "GEOGRAFI / BIOLOGI",
      confidence: 1,
      explanation: "Garis Wallace adalah garis khayal yang memisahkan wilayah fauna tipe Asiatis (Sumatera, Jawa, Kalimantan) dengan tipe Peralihan/Wallacea (Sulawesi, Nusa Tenggara).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (clean.includes("garis weber") || clean.includes("lydekker")) {
    return {
      answer: "Memisahkan fauna Peralihan (Tengah) dengan fauna Australis (Timur)",
      category: "GEOGRAFI / BIOLOGI",
      confidence: 1,
      explanation: "Garis Weber memisahkan wilayah fauna tipe Peralihan (Sulawesi, Nusa Tenggara) dengan tipe Australis (Maluku dan Papua).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Tipe fauna pertanyaan:
  if (clean.includes("komodo") || clean.includes("anoa") || clean.includes("babirusa") || clean.includes("maleo")) {
    if (clean.includes("fauna") || clean.includes("tipe") || clean.includes("endemik") || clean.includes("asal") || clean.includes("berasal")) {
      return {
        answer: "Fauna Tipe Peralihan (Wallacea)",
        category: "GEOGRAFI / BIOLOGI",
        confidence: 1,
        explanation: "Komodo, Anoa, Babirusa, dan Burung Maleo adalah fauna endemik tipe Peralihan (Kepulauan Wallacea, Indonesia Bagian Tengah).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  if (clean.includes("cendrawasih") || clean.includes("cenderawasih") || clean.includes("kasuari") || clean.includes("kanguru pohon")) {
    if (clean.includes("fauna") || clean.includes("tipe") || clean.includes("contoh") || clean.includes("berasal")) {
      return {
        answer: "Fauna Tipe Australis (Indonesia Bagian Timur)",
        category: "GEOGRAFI / BIOLOGI",
        confidence: 1,
        explanation: "Burung Cendrawasih, Kasuari, dan Kanguru Pohon adalah contoh fauna tipe Australis (Indonesia Bagian Timur: Papua & Maluku).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  if (clean.includes("gajah sumatera") || clean.includes("harimau sumatera") || clean.includes("badak bercula satu") || clean.includes("orangutan") || clean.includes("bekantan")) {
    if (clean.includes("fauna") || clean.includes("tipe") || clean.includes("contoh") || clean.includes("berasal")) {
      return {
        answer: "Fauna Tipe Asiatis (Oriental / Indonesia Bagian Barat)",
        category: "GEOGRAFI / BIOLOGI",
        confidence: 1,
        explanation: "Gajah, Harimau, Badak bercula satu, dan Orangutan merupakan fauna tipe Asiatis (Oriental, Indonesia Bagian Barat).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 24. 7 BESARAN POKOK FISIKA (SATUAN SI)
  if ((clean.includes("besaran pokok") || clean.includes("satuan internasional") || clean.includes("satuan si")) && !/\b(alat\s+ukur|alat\s+untuk\s+mengukur|dimensi)\b/i.test(clean)) {
    for (const [key, data] of Object.entries(BESARAN_POKOK_SI)) {
      if (clean.includes(key)) {
        return {
          answer: `${data.satuanSI} (${data.lambang})`,
          category: "FISIKA",
          confidence: 1,
          explanation: `Satuan Internasional (SI) untuk besaran pokok ${data.besaran} adalah ${data.satuanSI} (simbol: ${data.lambang}). Jembatan keledai: JIWA SMP.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
    if ((clean.includes("berapa") || clean.includes("ada berapa")) && !clean.includes("satuan internasional")) {
      return {
        answer: "7 Besaran Pokok",
        category: "FISIKA",
        confidence: 1,
        explanation: "Terdapat 7 besaran pokok dalam SI: Panjang (m), Massa (kg), Waktu (s), Suhu (K), Kuat Arus (A), Intensitas Cahaya (cd), dan Jumlah Zat (mol). Jembatan keledai: JIWA SMP.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  return null;
}
