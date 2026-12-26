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

export function solveGkSuperlativesAndGeo(
  text: string,
  clean: string,
  options?: Record<string, string>
): MathResult | "ESCALATE" | null {
  void text;
  // 25. SUPER-REKOR BIOLOGI, HEWAN, DAN ALAM / GEOGRAFI
  // Hewan / Makhluk hidup terbesar (Strict biological domain validation):
  const isAnimalSubject =
    /\b(hewan|binatang|fauna|mamalia|ikan|burung|reptil|kadal|biawak|invertebrata|cumi|gajah(?! mada)|paus|makhluk hidup|satwa)\b/i.test(clean) &&
    !clean.includes("kerajaan") && !clean.includes("gajah mada");

  if (
    clean.includes("makhluk hidup terbesar") ||
    clean.includes("hewan terbesar") ||
    clean.includes("binatang terbesar") ||
    clean.includes("ikan terbesar") ||
    clean.includes("burung terbesar") ||
    clean.includes("reptil terbesar") ||
    clean.includes("kadal terbesar") ||
    clean.includes("invertebrata terbesar") ||
    (isAnimalSubject && clean.includes("terbesar"))
  ) {
    if (clean.includes("darat")) {
      return formatOptionAnswer(
        "Gajah Afrika (Loxodonta africana)",
        "Hewan darat terbesar di dunia saat ini adalah Gajah Afrika (bobot mencapai 6-7 ton).",
        "BIOLOGI",
        options
      );
    }
    if (clean.includes("ikan")) {
      return formatOptionAnswer(
        "Hiu Paus (Rhincodon typus)",
        "Ikan terbesar di dunia adalah Hiu Paus (Rhincodon typus), dengan panjang mencapai 12-18 meter (termasuk kelas ikan Chondrichthyes, bukan mamalia).",
        "BIOLOGI",
        options
      );
    }
    if (clean.includes("invertebrata") || clean.includes("tanpa tulang belakang")) {
      return formatOptionAnswer(
        "Cumi-Cumi Raksasa / Cumi-Cumi Kolosal",
        "Invertebrata terbesar di dunia adalah Cumi-cumi Kolosal / Cumi-cumi Raksasa (Architeuthis / Mesonychoteuthis).",
        "BIOLOGI",
        options
      );
    }
    if (clean.includes("burung")) {
      return formatOptionAnswer(
        "Burung Unta (Struthio camelus)",
        "Burung terbesar di dunia adalah Burung Unta (Struthio camelus), dengan tinggi mencapai 2,7 meter.",
        "BIOLOGI",
        options
      );
    }
    if (clean.includes("reptil") || clean.includes("kadal") || clean.includes("biawak")) {
      if (clean.includes("kadal") || clean.includes("biawak")) {
        return formatOptionAnswer(
          "Komodo (Varanus komodoensis)",
          "Kadal/biawak terbesar di dunia adalah Komodo (Varanus komodoensis), satwa endemik Indonesia.",
          "BIOLOGI",
          options
        );
      }
      return formatOptionAnswer(
        "Buaya Muara (Crocodylus porosus)",
        "Reptil terbesar di dunia saat ini adalah Buaya Muara (Crocodylus porosus).",
        "BIOLOGI",
        options
      );
    }
    // Default: Paus Biru (makhluk hidup/hewan terbesar sepanjang sejarah bumi)
    return formatOptionAnswer(
      "Paus Biru (Balaenoptera musculus)",
      "Paus Biru (Balaenoptera musculus) memegang rekor sebagai makhluk hidup dan hewan terbesar yang pernah ada di planet Bumi sepanjang masa (panjang mencapai ~30 meter dan bobot ~180-200 ton, jauh melebihi dinosaurus sauropoda terbesar sekalipun).",
      "BIOLOGI",
      options
    );
  }

  const hasSuperlativeOrdinal = /\b(?:ke-?[2-9]|kedua|ketiga|keempat|kelima)\b/i.test(clean);

  const resolveDesertSuperlative = (): MathResult | null => {
    if (hasSuperlativeOrdinal) {
      const isSecond = /\b(?:kedua|ke-?2)\b/i.test(clean);
      const hasRegionalScope = /\b(?:asia|afrika|eropa|australia|amerika|indonesia|tiongkok|cina|china|mongolia)\b/i.test(clean);
      if (isSecond && !hasRegionalScope) {
        if (clean.includes("panas") || clean.includes("pasir")) {
          return formatOptionAnswer(
            "Gurun Arab",
            "Gurun panas terbesar kedua di dunia setelah Gurun Sahara adalah Gurun Arab (~2,33 juta km²).",
            "GEOGRAFI",
            options
          );
        }
        if (options && Object.keys(options).length > 0) {
          const hasArktik = Object.values(options).some((v) => /\barktik|arctic/i.test(v));
          if (hasArktik) {
            return formatOptionAnswer(
              "Gurun Arktik",
              "Gurun terbesar kedua di dunia setelah Gurun Antartika adalah Gurun Arktik (~13,9 juta km²).",
              "GEOGRAFI",
              options
            );
          }
          return null;
        }
        return formatOptionAnswer(
          "Gurun Arktik (atau Gurun Arab untuk gurun panas)",
          "Secara keseluruhan gurun terbesar kedua di dunia setelah Antartika adalah Gurun Arktik (~13,9 juta km²); sedangkan di antara gurun panas, yang terbesar kedua setelah Sahara adalah Gurun Arab (~2,33 juta km²).",
          "GEOGRAFI",
          options
        );
      }
      return null;
    }
    if (clean.includes("dingin") || clean.includes("kutub") || clean.includes("antartika") || clean.includes("salju")) {
      return formatOptionAnswer(
        "Gurun Antartika",
        "Gurun terbesar di dunia yang beriklim dingin di kutub selatan adalah Gurun Antartika (~14 juta km²).",
        "GEOGRAFI",
        options
      );
    }
    if (
      clean.includes("tiongkok") ||
      clean.includes("cina") ||
      clean.includes("china") ||
      clean.includes("mongolia") ||
      clean.includes("asia timur") ||
      clean.includes("asia tengah")
    ) {
      return formatOptionAnswer(
        "Gurun Gobi",
        "Gurun pasir terbesar di Asia Timur/Tengah yang membentang di wilayah Tiongkok dan Mongolia adalah Gurun Gobi (~1,3 juta km²).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("arab") || clean.includes("timur tengah") || clean.includes("asia barat") || clean.includes("jazirah arab")) {
      return formatOptionAnswer(
        "Gurun Arab",
        "Gurun terbesar di Asia Barat / Semenanjung Arab adalah Gurun Arab (~2,33 juta km²).",
        "GEOGRAFI",
        options
      );
    }
    if (/\basia\b/i.test(clean) && !/\basia\s+(?:tenggara|selatan)\b/i.test(clean)) {
      if (options && Object.keys(options).length > 0) {
        const hasArab = Object.values(options).some((v) => /\barab/i.test(v));
        const hasGobi = Object.values(options).some((v) => /\bgobi/i.test(v));
        if (hasArab) {
          return formatOptionAnswer(
            "Gurun Arab",
            "Gurun terluas di Benua Asia adalah Gurun Arab di Asia Barat (~2,33 juta km²), sedangkan Gurun Gobi (~1,3 juta km²) berada di Asia Timur/Tengah.",
            "GEOGRAFI",
            options
          );
        }
        if (hasGobi) {
          return formatOptionAnswer(
            "Gurun Gobi",
            "Di antara pilihan tersebut, gurun terbesar di Benua Asia adalah Gurun Gobi di wilayah Tiongkok dan Mongolia (~1,3 juta km²).",
            "GEOGRAFI",
            options
          );
        }
        return null;
      }
      return formatOptionAnswer(
        "Gurun Arab",
        "Gurun terbesar di Benua Asia adalah Gurun Arab di Asia Barat (~2,33 juta km²), disusul oleh Gurun Gobi di Asia Timur/Tengah (~1,3 juta km²).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("afrika")) {
      return formatOptionAnswer(
        "Gurun Sahara",
        "Gurun terbesar di Benua Afrika (sekaligus gurun panas terluas di dunia) adalah Gurun Sahara (~9,2 juta km²).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("australia")) {
      return formatOptionAnswer(
        "Gurun Victoria Besar (Great Victoria Desert)",
        "Gurun terbesar di Benua Australia adalah Gurun Victoria Besar (Great Victoria Desert).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("amerika utara") || clean.includes("amerika serikat")) {
      return formatOptionAnswer(
        "Gurun Great Basin",
        "Gurun terbesar di Amerika Utara adalah Gurun Great Basin.",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("amerika selatan")) {
      return formatOptionAnswer(
        "Gurun Patagonia",
        "Gurun terbesar di Amerika Selatan adalah Gurun Patagonia (sedangkan gurun terkeringnya adalah Gurun Atacama).",
        "GEOGRAFI",
        options
      );
    }
    if (/\b(?:amerika|eropa|india|iran|namibia|chile|peru|indonesia|asia\s+tenggara|asia\s+selatan|kalimantan|jawa)\b/i.test(clean)) {
      return null;
    }
    if (clean.includes("panas") || clean.includes("pasir")) {
      return formatOptionAnswer(
        "Gurun Sahara",
        "Gurun panas terbesar di dunia adalah Gurun Sahara di Afrika Utara (~9,2 juta km²).",
        "GEOGRAFI",
        options
      );
    }
    return formatOptionAnswer(
      "Gurun Antartika",
      "Gurun terbesar di dunia secara keseluruhan adalah Gurun Kutub Antartika (~14 juta km²), sedangkan gurun panas terbesar adalah Gurun Sahara (~9,2 juta km²).",
      "GEOGRAFI",
      options
    );
  };

  // DOMAIN-AWARE GEOGRAPHIC & ARCHITECTURAL SUPERLATIVES ("TERBESAR DI DUNIA")
  if (clean.includes("terbesar") && !hasSuperlativeOrdinal) {
    // Kerajaan maritim Hindu-Buddha
    if (clean.includes("kerajaan") && (clean.includes("hindu") || clean.includes("buddha") || clean.includes("maritim"))) {
      if (
        clean.includes("abad ke-7") ||
        clean.includes("abad 7") ||
        clean.includes("sumatera") ||
        clean.includes("sumatra") ||
        clean.includes("palembang") ||
        (clean.includes("buddha") && !clean.includes("hindu") && !clean.includes("jawa timur") && !clean.includes("majapahit"))
      ) {
        return formatOptionAnswer(
          "Kerajaan Sriwijaya",
          "Kerajaan maritim Buddha terbesar di Nusantara pada abad ke-7 hingga ke-11 yang berpusat di Sumatra adalah Kerajaan Sriwijaya.",
          "SEJARAH",
          options
        );
      }
      if (clean.includes("jawa timur") || clean.includes("hayam wuruk") || clean.includes("gajah mada") || clean.includes("nusantara")) {
        return formatOptionAnswer(
          "Kerajaan Majapahit",
          "Kerajaan maritim Hindu-Buddha terbesar di Nusantara yang berpusat di Jawa Timur adalah Kerajaan Majapahit (mencapai puncak kejayaan pada masa Hayam Wuruk dan Mahapatih Gajah Mada).",
          "SEJARAH",
          options
        );
      }
    }

    // Candi / Stupa / Buddha
    if ((clean.includes("candi") || clean.includes("stupa") || (clean.includes("buddha") && !clean.includes("patung"))) && !clean.includes("kerajaan")) {
      if (clean.includes("hindu")) {
        if (clean.includes("dunia") && !clean.includes("indonesia")) {
          return formatOptionAnswer(
            "Angkor Wat (Kamboja)",
            "Kompleks candi keagamaan (Hindu/Buddha) terbesar di dunia adalah Angkor Wat di Kamboja, sedangkan candi Hindu terbesar di Indonesia adalah Candi Prambanan.",
            "SEJARAH & BUDAYA",
            options
          );
        }
        return formatOptionAnswer(
          "Prambanan",
          "Candi Hindu terbesar di Indonesia adalah Candi Prambanan (atau Angkor Wat di Kamboja untuk candi keagamaan terbesar di dunia).",
          "SEJARAH & BUDAYA",
          options
        );
      }
      return formatOptionAnswer(
        "Borobudur",
        "Candi Buddha terbesar di dunia adalah Candi Borobudur yang terletak di Magelang, Jawa Tengah, Indonesia.",
        "SEJARAH & BUDAYA",
        options
      );
    }

    // Pulau terbesar
    const hasIslandExclusion = /\b(ke-?[2-9]|kedua|ketiga|berpenduduk|terpadat|jepang|laut\s+tengah|eropa|afrika|asia|amerika|selain|negara\s+pulau)\b/i.test(clean);
    if (clean.includes("pulau") && !hasIslandExclusion) {
      if (clean.includes("indonesia")) {
        return formatOptionAnswer(
          "Papua",
          "Pulau terbesar di wilayah Indonesia adalah Pulau Papua.",
          "GEOGRAFI",
          options
        );
      }
      if (clean.includes("dunia") && !clean.includes("negara")) {
        return formatOptionAnswer(
          "Greenland",
          "Pulau terbesar di dunia adalah Greenland (wilayah otonom Kerajaan Denmark).",
          "GEOGRAFI",
          options
        );
      }
    }

    // Samudra / Lautan terbesar — world scope only. A regional scope
    // ("laut terluas di Indonesia/Asia/...") must not be answered with the
    // world ocean; escalate when the bank has no regional answer.
    const seaRegionalScope = /\bdi\s+(?:indonesia|asia|eropa|afrika|amerika|australia|oseania|jawa|sumatera|sumatra|kalimantan|sulawesi|papua|bali)\b/.test(clean);
    if ((clean.includes("samudra") || clean.includes("lautan") || (clean.includes("laut") && clean.includes("dunia"))) && !seaRegionalScope) {
      return formatOptionAnswer(
        "Samudra Pasifik",
        "Samudra terbesar dan terdalam di dunia adalah Samudra Pasifik.",
        "GEOGRAFI",
        options
      );
    }

    // Danau terbesar
    const hasLakeRegionalScope = /\b(?:afrika|amerika|eropa|australia|asia(?!\s+tenggara)|rusia|kanada|jawa|kalimantan|sulawesi|papua)\b/i.test(clean);
    if (clean.includes("danau")) {
      if (clean.includes("indonesia") || clean.includes("sumatera") || clean.includes("sumatra") || clean.includes("asia tenggara") || clean.includes("vulkanik")) {
        return formatOptionAnswer(
          "Danau Toba",
          "Danau terbesar di Indonesia dan danau vulkanik terbesar di dunia adalah Danau Toba di Sumatera Utara.",
          "GEOGRAFI",
          options
        );
      }
      if (!hasLakeRegionalScope) {
        return formatOptionAnswer(
          "Laut Kaspia",
          "Danau atau perairan daratan terbesar di dunia adalah Laut Kaspia (Caspian Sea).",
          "GEOGRAFI",
          options
        );
      }
    }

    // Gurun Atacama (gurun terkering / tertua / Chile)
    if (
      clean.includes("gurun") &&
      (clean.includes("terkering") || clean.includes("paling kering") || clean.includes("non-kutub tertua") || clean.includes("atacama"))
    ) {
      if (clean.includes("negara") || clean.includes("terletak di mana") || clean.includes("di mana")) {
        return formatOptionAnswer("Chile", "Gurun Atacama terletak di pesisir barat Amerika Selatan, tepatnya di negara Chile.", "GEOGRAFI", options);
      }
      return formatOptionAnswer("Atacama", "Gurun non-kutub tertua dan terkering di dunia yang membentang di pesisir barat Amerika Selatan (Chile) adalah Gurun Atacama.", "GEOGRAFI", options);
    }

    // Gurun terbesar (domain- & continent-aware)
    if (clean.includes("gurun") || clean.includes("padang pasir")) {
      const desertHit = resolveDesertSuperlative();
      if (desertHit) return desertHit;
    }
  }

  // Hewan tertinggi di dunia (postur / tinggi badan):
  if (
    !hasSuperlativeOrdinal &&
    (clean.includes("hewan") || clean.includes("binatang")) &&
    (clean.includes("tertinggi") || clean.includes("paling tinggi")) &&
    !clean.includes("kecepatan") &&
    !clean.includes("lari") &&
    !clean.includes("berlari") &&
    !/\b(?:indonesia|asia|eropa|amerika|australia|kalimantan|jawa|sumatera|papua)\b/i.test(clean)
  ) {
    return formatOptionAnswer(
      "Jerapah (Giraffa camelopardalis)",
      "Hewan darat tertinggi di dunia adalah Jerapah (tinggi mencapai 5 hingga 6 meter).",
      "BIOLOGI",
      options
    );
  }

  // Hewan tercepat di dunia:
  const isFastestAnimalQuery =
    ((clean.includes("tercepat") || clean.includes("paling cepat")) ||
     (clean.includes("kecepatan") && (clean.includes("tertinggi") || clean.includes("paling tinggi")))) &&
    (clean.includes("hewan") ||
     clean.includes("binatang") ||
     clean.includes("fauna") ||
     clean.includes("mamalia") ||
     clean.includes("makhluk") ||
     clean.includes("darat") ||
     clean.includes("spesies"));

  if (isFastestAnimalQuery) {
    if (clean.includes("darat") || clean.includes("lari") || clean.includes("berlari")) {
      return formatOptionAnswer(
        "Cheetah (Acinonyx jubatus)",
        "Hewan darat tercepat di dunia adalah Cheetah (mampu berlari hingga kecepatan 100-120 km/jam).",
        "BIOLOGI",
        options
      );
    }
    if (clean.includes("udara") || clean.includes("burung") || clean.includes("menukik") || clean.includes("terbang")) {
      return formatOptionAnswer(
        "Burung Elang Peregrine Falcon (Alap-alap Kawah)",
        "Hewan dan burung tercepat di dunia saat menukik adalah Elang Peregrine Falcon (kecepatan menukik melebihi 320 km/jam).",
        "BIOLOGI",
        options
      );
    }
    if (clean.includes("laut") || clean.includes("air") || clean.includes("ikan") || clean.includes("renang") || clean.includes("berenang")) {
      return formatOptionAnswer(
        "Ikan Layaran (Sailfish)",
        "Ikan tercepat di lautan adalah Ikan Layaran (Sailfish) dengan kecepatan renang mencapai ~110 km/jam.",
        "BIOLOGI",
        options
      );
    }
  }

  // Burung terkecil di dunia:
  if (!hasSuperlativeOrdinal && clean.includes("burung") && (clean.includes("terkecil") || clean.includes("paling kecil")) && !/\b(?:indonesia|asia|eropa|amerika|afrika|australia)\b/i.test(clean)) {
    return formatOptionAnswer(
      "Burung Kolibri Lebah (Bee Hummingbird)",
      "Burung terkecil di dunia adalah Burung Kolibri Lebah (Bee Hummingbird) dengan panjang tubuh hanya ~5-6 cm dan berat ~2 gram.",
      "BIOLOGI",
      options
    );
  }

  // Mamalia bertelur (Monotremata): saring kandidat menurut ciri pembeda
  // di soal. Ciri spesifik (paruh bebek vs duri landak) -> entitas tunggal;
  // tanpa ciri pembeda -> daftar kelompok. Ciri bertentangan -> eskalasi.
  if ((clean.includes("mamalia") || clean.includes("hewan") || clean.includes("monotremata")) &&
      (clean.includes("bertelur") || clean.includes("monotremata"))) {
    const beakCue = /\b(?:paruh|bebek|berang-berang|kaki\s+berselaput|ekor\s+(?:lebar|pipih))\b/.test(clean);
    const spineCue = /\b(?:duri|berduri|landak|moncong\s+panjang|lidah\s+panjang|semut|rayap)\b/.test(clean);
    if (beakCue && spineCue) return "ESCALATE";
    if (beakCue) {
      return formatOptionAnswer(
        "Platipus",
        "Mamalia bertelur yang berparuh seperti bebek adalah Platipus.",
        "BIOLOGI",
        options
      );
    }
    if (spineCue) {
      return formatOptionAnswer(
        "Echidna",
        "Mamalia bertelur yang berduri seperti landak (landak semut) adalah Echidna.",
        "BIOLOGI",
        options
      );
    }
    return formatOptionAnswer(
      "Platipus dan Echidna",
      "Kelompok mamalia bertelur (Monotremata) yang masih hidup saat ini adalah Platipus dan Echidna (landak semut).",
      "BIOLOGI",
      options
    );
  }

  // Bunga terbesar di dunia (Rafflesia arnoldii):
  if (!hasSuperlativeOrdinal && clean.includes("bunga") && (clean.includes("terbesar") || clean.includes("padma raksasa"))) {
    return formatOptionAnswer(
      "Rafflesia arnoldii (Padma Raksasa)",
      "Bunga tunggal terbesar di dunia adalah Rafflesia arnoldii (Padma Raksasa), tumbuhan parasit obligat tanpa daun sejati yang endemik di Sumatera, Indonesia.",
      "BIOLOGI",
      options
    );
  }

  // Bunga perbungaan tertinggi di dunia (Amorphophallus titanum / Bunga Bangkai):
  if (!hasSuperlativeOrdinal && clean.includes("bunga") && (clean.includes("tertinggi") || clean.includes("bangkai raksasa") || clean.includes("titan arum"))) {
    return formatOptionAnswer(
      "Amorphophallus titanum (Bunga Bangkai / Titan Arum)",
      "Bunga dengan struktur perbungaan tak bercabang tertinggi di dunia adalah Amorphophallus titanum (Bunga Bangkai / Titan Arum), endemik Sumatera.",
      "BIOLOGI",
      options
    );
  }

  // Pohon tertinggi di dunia:
  if (!hasSuperlativeOrdinal && clean.includes("pohon") && (clean.includes("tertinggi") || clean.includes("paling tinggi")) && !/\b(?:indonesia|asia|eropa|afrika|australia|kalimantan|jawa|sumatera|papua)\b/i.test(clean)) {
    return formatOptionAnswer(
      "Pohon Redwood Pesisir (Hyperion)",
      "Pohon hidup tertinggi di dunia saat ini adalah pohon Redwood pesisir bernama Hyperion di California (tinggi ~115,8 meter).",
      "BIOLOGI",
      options
    );
  }

  // Gunung tertinggi di dunia dan Indonesia:
  if (clean.includes("gunung") && (clean.includes("tertinggi") || clean.includes("paling tinggi")) && !hasSuperlativeOrdinal) {
    if (/\b(?:indonesia|papua)\b/i.test(clean) && !/\b(?:jawa|sumatera|sumatra|sulawesi|kalimantan|bali|lombok|ntb|ntt|nusa\s+tenggara|maluku|papua\s+(?:barat|tengah|pegunungan|selatan))\b/i.test(clean)) {
      if (clean.includes("berapi") || clean.includes("api") || clean.includes("aktif")) {
        return formatOptionAnswer(
          "Gunung Kerinci (3.805 mdpl)",
          "Gunung berapi tertinggi di Indonesia adalah Gunung Kerinci di Jambi/Sumatera Barat dengan ketinggian 3.805 mdpl.",
          "GEOGRAFI",
          options
        );
      }
      return formatOptionAnswer(
        "Puncak Jaya / Carstensz Pyramid (4.884 mdpl)",
        "Gunung tertinggi di Indonesia adalah Puncak Jaya (Carstensz Pyramid) di Papua dengan ketinggian 4.884 mdpl.",
        "GEOGRAFI",
        options
      );
    }
    if (/\b(?:pulau\s+)?jawa\b(?!\s+(?:tengah|barat|timur))/i.test(clean)) {
      return formatOptionAnswer(
        "Gunung Semeru (3.676 mdpl)",
        "Gunung tertinggi di Pulau Jawa adalah Gunung Semeru (Puncak Mahameru) di Jawa Timur (3.676 mdpl).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("afrika")) {
      return formatOptionAnswer(
        "Gunung Kilimanjaro",
        "Puncak tertinggi di Benua Afrika adalah Gunung Kilimanjaro di Tanzania dengan ketinggian 5.895 mdpl.",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("eropa")) {
      return formatOptionAnswer(
        "Gunung Elbrus",
        "Puncak tertinggi di Benua Eropa adalah Gunung Elbrus di Pegunungan Kaukasus, Rusia (5.642 mdpl).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("amerika selatan")) {
      return formatOptionAnswer(
        "Gunung Aconcagua",
        "Puncak tertinggi di Benua Amerika Selatan adalah Gunung Aconcagua di Argentina (6.961 mdpl).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("amerika utara")) {
      return formatOptionAnswer(
        "Gunung Denali (Mount McKinley)",
        "Puncak tertinggi di Benua Amerika Utara adalah Gunung Denali / Mount McKinley di Alaska (6.190 mdpl).",
        "GEOGRAFI",
        options
      );
    }
    if (/\b(?:berapi)\b/i.test(clean) && (clean.includes("dunia") || !clean.includes("indonesia"))) {
      return formatOptionAnswer(
        "Ojos del Salado (6.893 mdpl)",
        "Gunung berapi aktif tertinggi di dunia adalah Ojos del Salado di perbatasan Chile dan Argentina (6.893 mdpl).",
        "GEOGRAFI",
        options
      );
    }
    if (/\bsulawesi\b(?!\s+(?:utara|selatan|tengah|tenggara|barat))/.test(clean)) {
      return formatOptionAnswer(
        "Gunung Latimojong / Rantemario (3.478 mdpl)",
        "Gunung tertinggi di Pulau Sulawesi adalah Gunung Latimojong (Puncak Rantemario) di Sulawesi Selatan (3.478 mdpl).",
        "GEOGRAFI",
        options
      );
    }
    if (/\b(?:sumatera|sumatra)\b(?!\s+(?:utara|barat|selatan))/.test(clean)) {
      return formatOptionAnswer(
        "Gunung Kerinci (3.805 mdpl)",
        "Gunung tertinggi di Pulau Sumatera adalah Gunung Kerinci (3.805 mdpl).",
        "GEOGRAFI",
        options
      );
    }
    // Any named scope narrower than the world (province, island, country,
    // continent) must not fall through to the world peak: the validator
    // then rejects Everest and the province bank below never runs
    // (live: "Sebutkan gunung tertinggi di Nusa Tenggara Timur!" -> null,
    // because "nusa tenggara timur" was missing from this list while the
    // abbreviation "ntt" was present).
    const otherMountainScope =
      /\b(?:aceh|sumatera|sumatra|riau|jambi|bengkulu|lampung|banten|jakarta|jawa\s+(?:tengah|barat|timur)|yogyakarta|kalimantan|sulawesi|gorontalo|bali|lombok|nusa\s+tenggara|ntb|ntt|maluku|papua|flores|timor|seram|halmahera|bangka|belitung|kepulauan|provinsi|kabupaten|pulau|australia|oseania|antartika|afrika|eropa|amerika|asia\s+tenggara|jepang|cina|tiongkok|india|pakistan|nepal|inggris|britania|prancis|spanyol|jerman|italia|swiss|austria|rusia|korea|turki|iran|filipina|malaysia|vietnam|thailand|myanmar|bolivia|peru|ekuador|argentina|chile|chili|brasil|meksiko|kanada|amerika\s+serikat|selandia\s+baru|kenya|tanzania|etiopia|mesir|maroko|berapi|mars|tata\s+surya|planet|bulan|bawah\s+laut|ke-?[2-9]|kedua|ketiga|selain)\b/i.test(
        clean
      );
    if (!otherMountainScope) {
      return formatOptionAnswer(
        "Gunung Everest (8.848 mdpl)",
        "Gunung tertinggi di dunia adalah Gunung Everest (Sagarmatha/Chomolungma) di Pegunungan Himalaya dengan ketinggian 8.848 mdpl.",
        "GEOGRAFI",
        options
      );
    }
  }


  // Gunung tertinggi per provinsi/kepulauan Indonesia (bank umum):
  if ((clean.includes("gunung") || clean.includes("puncak")) && !hasSuperlativeOrdinal &&
      (clean.includes("tertinggi") || clean.includes("paling tinggi")) &&
      !/\b(?:kedua|ketiga|berapi|aktif|selain|setelah)\b/i.test(clean)) {
    const provincePeaks: Array<[RegExp, string, string]> = [
      [/\bmaluku utara\b/i, "Gunung Gamkonora", "Gunung tertinggi di Maluku Utara adalah Gunung Gamkonora di Pulau Halmahera (1.635 mdpl)."],
      [/\bmaluku\b/i, "Gunung Binaiya", "Gunung tertinggi di Maluku adalah Gunung Binaiya di Pulau Seram (3.027 mdpl)."],
      [/\baceh\b/i, "Gunung Leuser", "Gunung tertinggi di Aceh adalah Gunung Leuser (3.445 mdpl)."],
      [/\bsumatera utara\b|\bsumatra utara\b/i, "Gunung Sinabung", "Gunung tertinggi di Sumatera Utara adalah Gunung Sinabung (2.460 mdpl)."],
      [/\bsumatera barat\b|\bsumatra barat\b|\bjambi\b/i, "Gunung Kerinci", "Gunung tertinggi di Sumatera Barat/Jambi adalah Gunung Kerinci (3.805 mdpl)."],
      [/\bbengkulu\b/i, "Gunung Patah", "Gunung tertinggi di Bengkulu adalah Gunung Patah (2.852 mdpl)."],
      [/\bsumatera selatan\b|\bsumatra selatan\b/i, "Gunung Dempo", "Gunung tertinggi di Sumatera Selatan adalah Gunung Dempo (3.159 mdpl)."],
      [/\blampung\b/i, "Gunung Pesagi", "Gunung tertinggi di Lampung adalah Gunung Pesagi (2.262 mdpl)."],
      [/\bbanten\b/i, "Gunung Karang", "Gunung tertinggi di Banten adalah Gunung Karang (1.778 mdpl)."],
      [/\bjawa barat\b/i, "Gunung Ciremai", "Gunung tertinggi di Jawa Barat adalah Gunung Ciremai (3.078 mdpl)."],
      [/\bjawa tengah\b/i, "Gunung Slamet", "Gunung tertinggi di Jawa Tengah adalah Gunung Slamet (3.428 mdpl)."],
      [/\byogyakarta\b|\bdiy\b/i, "Gunung Merapi", "Gunung tertinggi di Daerah Istimewa Yogyakarta adalah Gunung Merapi (2.930 mdpl)."],
      [/\bjawa timur\b/i, "Gunung Semeru", "Gunung tertinggi di Jawa Timur adalah Gunung Semeru (3.676 mdpl)."],
      [/\bbali\b/i, "Gunung Agung", "Gunung tertinggi di Bali adalah Gunung Agung (3.031 mdpl)."],
      [/\bnusa tenggara barat\b|\bntb\b|\blombok\b/i, "Gunung Rinjani", "Gunung tertinggi di Nusa Tenggara Barat adalah Gunung Rinjani di Lombok (3.726 mdpl)."],
      [/\bnusa tenggara timur\b|\bntt\b/i, "Gunung Mutis", "Gunung tertinggi di Nusa Tenggara Timur adalah Gunung Mutis di Timor (2.427 mdpl)."],
      [/\bkalimantan barat\b/i, "Gunung Niut", "Gunung tertinggi di Kalimantan Barat adalah Gunung Niut (1.701 mdpl)."],
      [/\bkalimantan tengah\b/i, "Bukit Raya", "Puncak tertinggi di Kalimantan Tengah adalah Bukit Raya (2.278 mdpl)."],
      [/\bkalimantan selatan\b/i, "Gunung Halau-halau", "Gunung tertinggi di Kalimantan Selatan adalah Gunung Halau-halau (1.901 mdpl)."],
      [/\bsulawesi utara\b/i, "Gunung Klabat", "Gunung tertinggi di Sulawesi Utara adalah Gunung Klabat (1.995 mdpl)."],
      [/\bsulawesi barat\b/i, "Gunung Gandang Dewata", "Gunung tertinggi di Sulawesi Barat adalah Gunung Gandang Dewata (3.037 mdpl)."],
      [/\bsulawesi selatan\b/i, "Gunung Latimojong", "Gunung tertinggi di Sulawesi Selatan adalah Gunung Latimojong (3.478 mdpl)."],
      [/\bpapua barat\b/i, "Gunung Arfak", "Gunung tertinggi di Papua Barat adalah Gunung Arfak (2.955 mdpl)."],
      [/\bsulawesi tengah\b/i, "Gunung Sojol", "Gunung tertinggi di Sulawesi Tengah adalah Gunung Sojol (3.030 mdpl)."],
      [/\bsulawesi tenggara\b/i, "Gunung Mekongga", "Gunung tertinggi di Sulawesi Tenggara adalah Gunung Mekongga (2.620 mdpl)."],
      [/\bgorontalo\b/i, "Gunung Tilongkabila", "Gunung tertinggi di Gorontalo adalah Gunung Tilongkabila (2.200 mdpl)."],
      [/\bpapua\b/i, "Puncak Jaya", "Gunung tertinggi di Papua adalah Puncak Jaya (4.884 mdpl)."],
    ];
    for (const [re, answer, explanation] of provincePeaks) {
      if (re.test(clean)) return formatOptionAnswer(answer, explanation, "GEOGRAFI", options);
    }
  }

  // Danau -> provinsi (bank umum):
  if (clean.includes("danau") && /\bprovinsi\b/i.test(clean) &&
      !/\b(?:terbesar|terluas|terdalam|paling)\b/i.test(clean)) {
    const lakeProvince: Array<[RegExp, string]> = [
      [/\bdanau toba\b/i, "Sumatera Utara"], [/\bdanau singkarak\b/i, "Sumatera Barat"],
      [/\bdanau maninjau\b/i, "Sumatera Barat"], [/\bdanau kerinci\b/i, "Jambi"],
      [/\bdanau ranau\b/i, "Sumatera Selatan dan Lampung"], [/\bdanau laut tawar\b/i, "Aceh"],
      [/\bdanau di(?:atas|bawah)\b/i, "Sumatera Barat"], [/\bdanau towuti\b/i, "Sulawesi Selatan"],
      [/\bdanau tempe\b/i, "Sulawesi Selatan"], [/\bdanau matano\b/i, "Sulawesi Selatan"],
      [/\bdanau poso\b/i, "Sulawesi Tengah"], [/\bdanau limboto\b/i, "Gorontalo"],
      [/\bdanau sentani\b/i, "Papua"], [/\bdanau batur\b/i, "Bali"],
      [/\bdanau segara anak\b/i, "Nusa Tenggara Barat"], [/\bdanau kelimutu\b/i, "Nusa Tenggara Timur"],
      [/\brawa pening\b/i, "Jawa Tengah"], [/\bdanau jatiluhur\b/i, "Jawa Barat"],
      [/\bdanau cirata\b/i, "Jawa Barat"], [/\bdanau saguling\b/i, "Jawa Barat"],
      [/\bdanau sarangan\b/i, "Jawa Timur"],
    ];
    for (const [re, province] of lakeProvince) {
      if (re.test(clean)) {
        return formatOptionAnswer(province, `Danau tersebut terletak di Provinsi ${province}.`, "GEOGRAFI", options);
      }
    }
  }

  // Danau terbesar / terdalam:
  const hasOtherLakeRegion = /\b(?:afrika|amerika|eropa|australia|asia(?!\s+tenggara)|rusia|kanada|jawa|kalimantan|sulawesi|papua)\b/i.test(clean);
  if (clean.includes("danau") && !hasSuperlativeOrdinal) {
    if (clean.includes("terdalam") || clean.includes("paling dalam")) {
      if (clean.includes("indonesia")) {
        return formatOptionAnswer(
          "Danau Matano (590 m)",
          "Danau terdalam di Indonesia (dan Asia Tenggara) adalah Danau Matano di Sulawesi Selatan dengan kedalaman ~590 meter.",
          "GEOGRAFI",
          options
        );
      }
      if (!hasOtherLakeRegion || clean.includes("rusia") || clean.includes("asia") || clean.includes("dunia")) {
        if (!/\b(?:afrika|amerika|eropa|australia|jawa|kalimantan|sulawesi|papua|asia\s+tenggara)\b/i.test(clean)) {
          return formatOptionAnswer(
            "Danau Baikal (1.642 m)",
            "Danau terdalam di dunia adalah Danau Baikal di Rusia dengan kedalaman mencapai ~1.642 meter.",
            "GEOGRAFI",
            options
          );
        }
      }
    }
    if (clean.includes("terbesar") || clean.includes("terluas") || clean.includes("paling besar")) {
      if (clean.includes("indonesia") || clean.includes("sumatera") || clean.includes("sumatra") || clean.includes("asia tenggara") || clean.includes("vulkanik")) {
        return formatOptionAnswer(
          "Danau Toba (Sumatera Utara)",
          "Danau terbesar di Indonesia (dan danau vulkanik terbesar di dunia) adalah Danau Toba di Sumatera Utara.",
          "GEOGRAFI",
          options
        );
      }
      if (clean.includes("air tawar") && !/\b(?:afrika|eropa|australia|asia|indonesia)\b/i.test(clean)) {
        return formatOptionAnswer(
          "Danau Superior",
          "Danau air tawar terluas di dunia berdasarkan luas permukaan adalah Danau Superior di Amerika Utara.",
          "GEOGRAFI",
          options
        );
      }
      const continentLakes: Array<[RegExp, string, string]> = [
        [/\bafrika\b/i, "Danau Victoria", "Danau terbesar di Benua Afrika adalah Danau Victoria."],
        [/\bamerika utara\b/i, "Danau Superior", "Danau terbesar di Amerika Utara adalah Danau Superior."],
        [/\bamerika selatan\b/i, "Danau Titicaca", "Danau terbesar di Amerika Selatan adalah Danau Titicaca (danau air tawar tertinggi yang dapat dilayari)."],
        [/\beropa\b/i, "Danau Ladoga", "Danau terbesar yang sepenuhnya berada di Benua Eropa adalah Danau Ladoga di Rusia."],
        [/\baustralia\b|\boseania\b/i, "Danau Eyre", "Danau terbesar di Australia adalah Danau Eyre (Kati Thanda)."],
        [/\bantartika\b/i, "Danau Vostok", "Danau terbesar di Antartika adalah Danau Vostok, danau subglasial di bawah lapisan es."],
        [/\basia\b(?!\s+tenggara)/i, "Laut Kaspia", "Danau terbesar di kawasan Asia adalah Laut Kaspia, danau tertutup terluas di dunia."],
      ];
      for (const [re, answer, explanation] of continentLakes) {
        if (re.test(clean)) return formatOptionAnswer(answer, explanation, "GEOGRAFI", options);
      }
      if (!hasOtherLakeRegion) {
        return formatOptionAnswer(
          "Laut Kaspia (Caspian Sea)",
          "Danau terluas di dunia secara keseluruhan adalah Laut Kaspia (danau air asin tertutup dengan luas ~371.000 km²).",
          "GEOGRAFI",
          options
        );
      }
    }
  }

  // Benua terbesar & terkecil:
  const isNonContinentSuperlativeSubject =
    /\b(?:negara|provinsi|kota|kabupaten|pulau|kepulauan|gurun|padang\s+pasir|hutan|danau|sungai|laut|selat|teluk|gunung|pegunungan|lembah|air\s+terjun|hewan|binatang|suku)\b/i.test(clean);
  if (
    clean.includes("benua") &&
    !isNonContinentSuperlativeSubject &&
    !hasSuperlativeOrdinal &&
    !/\b(?:berpenduduk|terpadat|setelah|selain)\b/i.test(clean) &&
    (clean.includes("terbesar") || clean.includes("terluas") || clean.includes("paling luas") || clean.includes("paling besar"))
  ) {
    return formatOptionAnswer(
      "Asia",
      "Benua terbesar dan terpadat di dunia adalah Benua Asia (luas sekitar ~44,58 juta km²).",
      "GEOGRAFI",
      options
    );
  }
  if (
    clean.includes("benua") &&
    !isNonContinentSuperlativeSubject &&
    !hasSuperlativeOrdinal &&
    (clean.includes("terkecil") || clean.includes("paling kecil"))
  ) {
    return formatOptionAnswer(
      "Australia",
      "Benua terkecil di dunia adalah Benua Australia (luas sekitar ~7,69 juta km²).",
      "GEOGRAFI",
      options
    );
  }

  // Sungai terpanjang:
  if (clean.includes("sungai") && !hasSuperlativeOrdinal && (clean.includes("terpanjang") || clean.includes("paling panjang"))) {
    const riverScopes: Array<[RegExp, string, string]> = [
      [/\b(?:pulau\s+)?(?:sumatera|sumatra)\b(?!\s+(?:utara|selatan|barat))/i, "Sungai Musi", "Sungai terpanjang di Pulau Sumatra adalah Sungai Musi (~750 km) di Sumatera Selatan."],
      [/\b(?:pulau\s+)?sulawesi\b(?!\s+(?:utara|selatan|tengah|barat|tenggara))/i, "Sungai Saddang", "Sungai terpanjang di Pulau Sulawesi adalah Sungai Saddang (~150 km)."],
      [/\b(?:pulau\s+)?papua\b/i, "Sungai Mamberamo", "Sungai terpanjang di Pulau Papua adalah Sungai Mamberamo (~670 km)."],
      [/\b(?:pulau\s+)?bali\b/i, "Sungai Ayung", "Sungai terpanjang di Pulau Bali adalah Sungai Ayung (~62 km)."],
      [/\bmalaysia\b/i, "Sungai Rajang", "Sungai terpanjang di Malaysia adalah Sungai Rajang di Sarawak (~563 km)."],
      [/\bfilipina\b/i, "Sungai Cagayan", "Sungai terpanjang di Filipina adalah Sungai Cagayan (~505 km)."],
      [/\bmyanmar\b/i, "Sungai Irrawaddy", "Sungai terpanjang di Myanmar adalah Sungai Irrawaddy (~2.170 km)."],
      [/\bvietnam\b|\bkamboja\b/i, "Sungai Mekong", "Sungai terpanjang yang mengalir di Vietnam/Kamboja adalah Sungai Mekong."],
      [/\bjepang\b/i, "Sungai Shinano", "Sungai terpanjang di Jepang adalah Sungai Shinano (~367 km)."],
      [/\bkorea selatan\b/i, "Sungai Nakdong", "Sungai terpanjang di Korea Selatan adalah Sungai Nakdong (~510 km)."],
      [/\bindia\b/i, "Sungai Gangga", "Sungai terpanjang di India adalah Sungai Gangga (~2.525 km)."],
      [/\btiongkok\b|\bcina\b/i, "Sungai Yangtze", "Sungai terpanjang di Tiongkok adalah Sungai Yangtze (~6.300 km)."],
      [/\bkanada\b/i, "Sungai Mackenzie", "Sungai terpanjang di Kanada adalah Sungai Mackenzie (~4.241 km termasuk anak sungainya)."],
      [/\bbrasil\b|\bbrazil\b/i, "Sungai Amazon", "Sungai terpanjang di Brasil adalah Sungai Amazon."],
      [/\bmesir\b/i, "Sungai Nil", "Sungai terpanjang di Mesir adalah Sungai Nil."],
      [/\bprancis\b|\bperancis\b/i, "Sungai Loire", "Sungai terpanjang di Prancis adalah Sungai Loire (~1.006 km)."],
      [/\bspanyol\b/i, "Sungai Tajo", "Sungai terpanjang di Spanyol adalah Sungai Tajo (~1.007 km)."],
      [/\bitalia\b/i, "Sungai Po", "Sungai terpanjang di Italia adalah Sungai Po (~652 km)."],
      [/\binggris\b/i, "Sungai Severn", "Sungai terpanjang di Inggris adalah Sungai Severn (~354 km)."],
      [/\bturki\b/i, "Sungai Kizilirmak", "Sungai terpanjang di Turki adalah Sungai Kizilirmak (~1.355 km)."],
      [/\biran\b/i, "Sungai Karun", "Sungai terpanjang di Iran adalah Sungai Karun (~950 km)."],
    ];
    for (const [re, answer, explanation] of riverScopes) {
      if (re.test(clean)) return formatOptionAnswer(answer, explanation, "GEOGRAFI", options);
    }
    if (/\b(?:pulau\s+)?jawa\b(?!\s+(?:tengah|barat|timur))/i.test(clean)) {
      return formatOptionAnswer(
        "Bengawan Solo (~548 km)",
        "Sungai terpanjang di Pulau Jawa adalah Bengawan Solo dengan panjang ~548 km.",
        "GEOGRAFI",
        options
      );
    }
    if (
      (clean.includes("indonesia") && !/\b(?:jawa|sumatera|sumatra|sulawesi|papua)\b/i.test(clean)) ||
      /\bkalimantan\b(?!\s+(?:timur|selatan|tengah|utara))/i.test(clean)
    ) {
      return formatOptionAnswer(
        "Sungai Kapuas (~1.143 km)",
        "Sungai terpanjang di Indonesia adalah Sungai Kapuas di Kalimantan Barat dengan panjang mencapai ~1.143 km.",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("amerika serikat") || clean.includes("amerika utara") || /\bas\b/i.test(clean) || clean.includes("teluk meksiko")) {
      return formatOptionAnswer(
        "Sungai Missouri / Mississippi",
        "Sungai terpanjang di Amerika Serikat adalah Sungai Missouri (~3.767 km), bagian dari sistem sungai Mississippi-Missouri yang bermuara di Teluk Meksiko.",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("australia")) {
      return formatOptionAnswer(
        "Sungai Murray",
        "Sungai terpanjang di Benua Australia adalah Sungai Murray (sekitar 2.508 km, bagian dari sistem Murray-Darling).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("asia tenggara")) {
      return formatOptionAnswer(
        "Sungai Mekong",
        "Sungai terpanjang di Asia Tenggara adalah Sungai Mekong (panjang sekitar 4.350 km, mengalir melewati Tiongkok, Myanmar, Laos, Thailand, Kamboja, dan Vietnam).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("asia") && !clean.includes("asia tenggara")) {
      return formatOptionAnswer(
        "Sungai Yangtze",
        "Sungai terpanjang di Benua Asia adalah Sungai Yangtze (Chang Jiang) di Tiongkok (~6.300 km).",
        "GEOGRAFI",
        options
      );
    }
    if (clean.includes("amerika selatan")) {
      return formatOptionAnswer(
        "Sungai Amazon",
        "Sungai terpanjang di Benua Amerika Selatan adalah Sungai Amazon (~6.400 km).",
        "GEOGRAFI",
        options
      );
    }
    const otherRiverScope =
      /\b(?:eropa|jawa\s+(?:tengah|barat|timur)|kalimantan\s+(?:timur|selatan|tengah|utara)|sumatera|sumatra|sulawesi|papua|cina|tiongkok|india|inggris|prancis|perancis|jerman|jepang|rusia|asia\s+tenggara|amerika|ke-?[2-9]|kedua|ketiga|debit|volume|selain)\b/i.test(
        clean
      );
    if (!otherRiverScope && (clean.includes("dunia") || !/\b(?:di\s+[a-z]+)\b/i.test(clean))) {
      return formatOptionAnswer(
        "Sungai Nil (~6.650 km)",
        "Sungai terpanjang di dunia adalah Sungai Nil di benua Afrika dengan panjang sekitar ~6.650 km.",
        "GEOGRAFI",
        options
      );
    }
  }

  // Samudra terluas / terdalam & Palung:
  if (clean.includes("samudra") && !hasSuperlativeOrdinal && (clean.includes("terluas") || clean.includes("terbesar") || clean.includes("paling luas")) && !/\bdi\s+(?:indonesia|asia|eropa|afrika|amerika|australia|oseania)\b/.test(clean)) {
    return formatOptionAnswer(
      "Samudra Pasifik",
      "Samudra terluas dan terdalam di bumi adalah Samudra Pasifik (mencakup lebih dari sepertiga luas permukaan bumi).",
      "GEOGRAFI",
      options
    );
  }
  if (clean.includes("palung") && (clean.includes("terdalam") || clean.includes("paling dalam"))) {
    return formatOptionAnswer(
      "Palung Mariana (Challenger Deep, ~11.000 m)",
      "Titik terdalam di lautan bumi adalah Palung Mariana (Challenger Deep) di Samudra Pasifik barat dengan kedalaman hampir 11.000 meter.",
      "GEOGRAFI",
      options
    );
  }

  // Pusat pemerintahan Belanda / Mahkamah Internasional (Den Haag)
  if (
    (clean.includes("belanda") || clean.includes("netherlands")) &&
    (clean.includes("pusat pemerintahan") || clean.includes("mahkamah internasional") || clean.includes("the hague"))
  ) {
    return formatOptionAnswer("Den Haag", "Pusat pemerintahan administratif dan Mahkamah Internasional di Kerajaan Belanda berkedudukan di kota Den Haag (The Hague), meskipun ibu kota resminya adalah Amsterdam.", "GEOGRAFI", options);
  }

  // Gurun Atacama (Gurun non-kutub tertua / terkering di dunia)
  if (
    clean.includes("gurun") &&
    (clean.includes("terkering") || clean.includes("paling kering") || clean.includes("non-kutub tertua") || clean.includes("atacama"))
  ) {
    if (clean.includes("negara") || clean.includes("terletak di mana") || clean.includes("di mana")) {
      return formatOptionAnswer("Chile", "Gurun Atacama terletak di pesisir barat Amerika Selatan, tepatnya di negara Chile.", "GEOGRAFI", options);
    }
    return formatOptionAnswer("Atacama", "Gurun non-kutub tertua dan terkering di dunia yang membentang di pesisir barat Amerika Selatan (Chile) adalah Gurun Atacama.", "GEOGRAFI", options);
  }

  // Machine Learning / AI Alignment (RLHF)
  if (
    (clean.includes("pembelajaran mesin") || clean.includes("machine learning")) &&
    (clean.includes("umpan balik manusia") || clean.includes("human feedback") || clean.includes("rlhf"))
  ) {
    return formatOptionAnswer(
      "RLHF",
      "Metode pembelajaran mesin di mana model dilatih melalui umpan balik manusia disebut RLHF (Reinforcement Learning from Human Feedback).",
      "SAINS_DAN_TEKNOLOGI",
      options
    );
  }

  // Gurun terluas (domain- & continent-aware):
  if ((clean.includes("gurun") || clean.includes("padang pasir")) && (clean.includes("terluas") || clean.includes("terbesar") || clean.includes("paling luas") || clean.includes("paling besar"))) {
    const desertHit = resolveDesertSuperlative();
    if (desertHit) return desertHit;
  }

  // Negara terluas dan terkecil (only true land-area / sovereign-size queries):
  const isNonCountrySuperlative =
    /\b(?:negara\s+bagian|negara\s+serikat|provinsi|kota|kabupaten|pulau|benua|asean|asia\s+tenggara|asia|eropa|afrika|amerika|australia|kepulauan|penduduk|populasi|muslim|islam|umat|demokrasi|ekonomi|pdb|gdp|penghasil|produsen|eksportir|konsumen|militer|terpadat|ke-?[2-9]|kedua|ketiga|selain)\b/i.test(
      clean
    );
  if (clean.includes("negara") && !isNonCountrySuperlative) {
    if ((clean.includes("terluas") || clean.includes("terbesar") || clean.includes("paling luas")) && !binaryGateRejects(clean, "Rusia")) {
      return formatOptionAnswer(
        "Rusia (~17,1 juta km²)",
        "Negara dengan wilayah terluas di dunia adalah Federasi Rusia (~17,1 juta km²).",
        "GEOGRAFI",
        options
      );
    }
    if ((clean.includes("terkecil") || clean.includes("paling kecil")) && !binaryGateRejects(clean, "Vatikan")) {
      return formatOptionAnswer(
        "Vatikan (~0,44 km²)",
        "Negara berdaulat terkecil di dunia adalah Vatikan (luas hanya ~0,44 km²).",
        "GEOGRAFI",
        options
      );
    }
  }

  // Kota Khatulistiwa:
  if ((clean.includes("khatulistiwa") || clean.includes("ekuator")) && (clean.includes("kota") || clean.includes("tugu"))) {
    return formatOptionAnswer(
      "Kota Pontianak (Kalimantan Barat)",
      "Kota di Indonesia yang tepat dilalui garis khatulistiwa (ekuator) dan memiliki Tugu Khatulistiwa adalah Kota Pontianak, Kalimantan Barat.",
      "GEOGRAFI",
      options
    );
  }

  // 25B. LANDMARK & TEMPAT BERSEJARAH DUNIA & INDONESIA
  // Guard: If question asks for chemical elements, religion, chronological comparison, rivers, or bordering countries,
  // do NOT intercept with landmark city location! Let specialized leaf reasoning handle the exact requested target.
  const isTargetAttributeQuery =
    clean.includes("unsur") ||
    clean.includes("kimia") ||
    clean.includes("logam") ||
    clean.includes("tabel periodik") ||
    clean.includes("agama") ||
    clean.includes("trimurti") ||
    clean.includes("pemujaan") ||
    clean.includes("dibangun lebih awal") ||
    clean.includes("lebih awal") ||
    clean.includes("lebih dulu") ||
    clean.includes("sungai") ||
    clean.includes("dialiri") ||
    clean.includes("berbatasan") ||
    clean.includes("negara tetangga") ||
    clean.includes("negara terkecil") ||
    clean.includes("ibu kota") ||
    clean.includes("ibukota") ||
    clean.includes("kaisar") ||
    clean.includes("presiden") ||
    clean.includes("mata uang") ||
    clean.includes("benua") ||
    clean.includes("bahasa") ||
    clean.includes("satelit") ||
    clean.includes("organisasi") ||
    clean.includes("pendiri") ||
    clean.includes("penerus") ||
    clean.includes("antibiotik") ||
    clean.includes("obat") ||
    /\b(?:hadiah|dihadiahkan|menghadiahkan|pemberi|pemberian|memberikan|diberikan|berasal\s+dari|penerima|menerima|sumbangan|disumbangkan|menyumbangkan|hibah|dihibahkan|donatur|arsitek|perancang|dirancang|bahan|terbuat|makna|simbol)\b/i.test(clean) ||
    /\b(?:kapan|tahun\s+berapa|siapa|ditemukan|dibangun|diresmikan|tinggi(?:nya)?|ketinggian|luas(?:nya)?|panjang(?:nya)?|berat(?:nya)?|usia|umur|sejarah|mengapa|kenapa|fungsi|jumlah|berapa)\b/i.test(clean);

  if (
    !isTargetAttributeQuery &&
    (clean.includes("piramida") ||
    clean.includes("pyramid") ||
    clean.includes("giza") ||
    clean.includes("sphinx") ||
    clean.includes("taj mahal") ||
    clean.includes("eiffel") ||
    clean.includes("colosseum") ||
    clean.includes("patung liberty") ||
    clean.includes("tembok besar") ||
    clean.includes("borobudur") ||
    clean.includes("prambanan") ||
    clean.includes("monas") ||
    clean.includes("masjidil haram") ||
    clean.includes("ka'bah") ||
    clean.includes("kabah") ||
    clean.includes("masjid nabawi") ||
    clean.includes("al-aqsa"))
  ) {
    if (clean.includes("piramida") || clean.includes("giza") || clean.includes("sphinx")) {
      return formatOptionAnswer(
        "Giza, Mesir",
        "Piramida Agung Giza dan Patung Sphinx terletak di dataran tinggi Giza, Mesir.",
        "GEOGRAFI & SEJARAH",
        options
      );
    }
    if (clean.includes("taj mahal")) {
      return formatOptionAnswer(
        "Agra, India",
        "Taj Mahal adalah mausoleum marmer putih yang terletak di tepi Sungai Yamuna di Agra, India.",
        "GEOGRAFI & SEJARAH",
        options
      );
    }
    if (clean.includes("eiffel")) {
      return formatOptionAnswer(
        "Paris, Prancis",
        "Menara Eiffel adalah landmark ikonik dunia yang terletak di tepi Sungai Seine di Paris, Prancis.",
        "GEOGRAFI & SEJARAH",
        options
      );
    }
    if (clean.includes("colosseum")) {
      return formatOptionAnswer(
        "Roma, Italia",
        "Colosseum (amfiteater Flavia) terletak di pusat kota Roma, Italia.",
        "GEOGRAFI & SEJARAH",
        options
      );
    }
    if (clean.includes("patung liberty")) {
      return formatOptionAnswer(
        "New York, Amerika Serikat",
        "Patung Liberty terletak di Pulau Liberty, Pelabuhan New York, Amerika Serikat.",
        "GEOGRAFI & SEJARAH",
        options
      );
    }
    if (clean.includes("tembok besar")) {
      return formatOptionAnswer(
        "Tiongkok (China)",
        "Tembok Besar (Great Wall) membentang melintasi perbatasan utara Tiongkok (China).",
        "GEOGRAFI & SEJARAH",
        options
      );
    }
    if (clean.includes("borobudur")) {
      if (clean.includes("corak") || clean.includes("agama") || clean.includes("buddha") || clean.includes("budha") || clean.includes("hindu")) {
        return formatOptionAnswer(
          "Buddha (Mahayana)",
          "Candi Borobudur adalah candi atau kuil peninggalan agama Buddha (Mahayana) terbesar di dunia.",
          "BUDAYA & SEJARAH",
          options
        );
      }
      if (clean.includes("wangsa") || clean.includes("dinasti")) {
        return formatOptionAnswer(
          "Wangsa Syailendra",
          "Candi Borobudur dibangun pada masa kejayaan Dinasti / Wangsa Syailendra (sekitar abad ke-8 hingga ke-9 Masehi).",
          "BUDAYA & SEJARAH",
          options
        );
      }
      return formatOptionAnswer(
        "Magelang, Jawa Tengah",
        "Candi Borobudur (candi Buddha terbesar di dunia) terletak di Kabupaten Magelang, Jawa Tengah.",
        "BUDAYA & SEJARAH",
        options
      );
    }
    if (clean.includes("prambanan")) {
      if (clean.includes("corak") || clean.includes("agama") || clean.includes("hindu") || clean.includes("buddha") || clean.includes("budha")) {
        return formatOptionAnswer(
          "Hindu (Siwa)",
          "Candi Prambanan (Candi Roro Jonggrang) adalah kompleks candi peninggalan agama Hindu terbesar di Indonesia yang dipersembahkan untuk Trimurti.",
          "BUDAYA & SEJARAH",
          options
        );
      }
      if (clean.includes("wangsa") || clean.includes("dinasti")) {
        return formatOptionAnswer(
          "Wangsa Sanjaya (Rakai Pikatan)",
          "Candi Prambanan dibangun pada masa Dinasti / Wangsa Sanjaya di bawah kepemimpinan Rakai Pikatan.",
          "BUDAYA & SEJARAH",
          options
        );
      }
      return formatOptionAnswer(
        "Klaten, Jawa Tengah / Sleman, D.I. Yogyakarta",
        "Candi Prambanan (kompleks candi Hindu terbesar di Indonesia) berada di perbatasan Klaten (Jateng) dan Sleman (DIY).",
        "BUDAYA & SEJARAH",
        options
      );
    }
    if (clean.includes("monas")) {
      if (clean.includes("mata uang")) {
        return formatOptionAnswer(
          "Rupiah (IDR)",
          "Monumen Nasional (Monas) terletak di Indonesia, dan mata uang resmi Indonesia adalah Rupiah (IDR).",
          "PENGETAHUAN UMUM",
          options
        );
      }
      if (/\b(?:arsitek|perancang|merancang|mendesain|desain)\b/i.test(clean)) {
        return formatOptionAnswer(
          "Frederich Silaban",
          "Arsitek perancang utama Monumen Nasional (Monas) di Jakarta adalah Frederich Silaban, disempurnakan oleh R.M. Soedarsono.",
          "SEJARAH INDONESIA",
          options
        );
      }
      return formatOptionAnswer(
        "Jakarta Pusat, DKI Jakarta",
        "Monumen Nasional (Monas) terletak tepat di pusat Lapangan Medan Merdeka, Jakarta Pusat.",
        "PENGETAHUAN UMUM",
        options
      );
    }
  }

  return null;
}
