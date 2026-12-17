/**
 * GENERALIZED ENTITY RESOLUTION LAYER
 * Maps cross-lingual synonyms, exonyms, abbreviations, and context to canonical entities.
 */

import { ResolvedEntity } from "./types/universalQuestionIR";

export interface CanonicalEntityDefinition {
  canonicalId: string;
  name: string;
  type: string;
  aliases: string[];
}

export const CANONICAL_ENTITIES: Record<string, CanonicalEntityDefinition> = {
  // --- COUNTRIES & EXONYMS ---
  indonesia: {
    canonicalId: "indonesia",
    name: "Indonesia",
    type: "COUNTRY",
    aliases: ["indonesia", "republik indonesia", "ri", "nkri"],
  },
  inggris: {
    canonicalId: "inggris",
    name: "Inggris",
    type: "COUNTRY",
    aliases: [
      "inggris",
      "united kingdom",
      "uk",
      "britania raya",
      "great britain",
      "britain",
      "england",
    ],
  },
  amerika_serikat: {
    canonicalId: "amerika_serikat",
    name: "Amerika Serikat",
    type: "COUNTRY",
    aliases: [
      "amerika serikat",
      "as",
      "usa",
      "united states",
      "united states of america",
      "us",
      "amerika",
    ],
  },
  jerman: {
    canonicalId: "jerman",
    name: "Jerman",
    type: "COUNTRY",
    aliases: ["jerman", "germany", "deutschland"],
  },
  belanda: {
    canonicalId: "belanda",
    name: "Belanda",
    type: "COUNTRY",
    aliases: ["belanda", "netherlands", "holland", "the netherlands"],
  },
  mesir: {
    canonicalId: "mesir",
    name: "Mesir",
    type: "COUNTRY",
    aliases: ["mesir", "egypt"],
  },
  jepang: {
    canonicalId: "jepang",
    name: "Jepang",
    type: "COUNTRY",
    aliases: ["jepang", "japan", "nippon", "nihon"],
  },
  prancis: {
    canonicalId: "prancis",
    name: "Prancis",
    type: "COUNTRY",
    aliases: ["prancis", "france", "perancis"],
  },
  italia: {
    canonicalId: "italia",
    name: "Italia",
    type: "COUNTRY",
    aliases: ["italia", "italy"],
  },
  rusia: {
    canonicalId: "rusia",
    name: "Rusia",
    type: "COUNTRY",
    aliases: ["rusia", "russia", "uni soviet", "soviet union", "ussr"],
  },
  china: {
    canonicalId: "china",
    name: "Tiongkok",
    type: "COUNTRY",
    aliases: ["tiongkok", "china", "cina", "peoples republic of china", "prc"],
  },
  brazil: {
    canonicalId: "brazil",
    name: "Brasil",
    type: "COUNTRY",
    aliases: ["brasil", "brazil"],
  },
  india: {
    canonicalId: "india",
    name: "India",
    type: "COUNTRY",
    aliases: ["india", "bharat"],
  },
  kanada: {
    canonicalId: "kanada",
    name: "Kanada",
    type: "COUNTRY",
    aliases: ["kanada", "canada"],
  },
  australia: {
    canonicalId: "australia",
    name: "Australia",
    type: "COUNTRY",
    aliases: ["australia"],
  },
  turki: {
    canonicalId: "turki",
    name: "Turki",
    type: "COUNTRY",
    aliases: ["turki", "turkiye", "turkey"],
  },
  swiss: {
    canonicalId: "swiss",
    name: "Swiss",
    type: "COUNTRY",
    aliases: ["swiss", "switzerland", "konfederasi swiss"],
  },
  arab_saudi: {
    canonicalId: "arab_saudi",
    name: "Arab Saudi",
    type: "COUNTRY",
    aliases: ["arab saudi", "saudi arabia", "saudi"],
  },
  korea_selatan: {
    canonicalId: "korea_selatan",
    name: "Korea Selatan",
    type: "COUNTRY",
    aliases: ["korea selatan", "south korea", "republic of korea", "korsel"],
  },
  malaysia: {
    canonicalId: "malaysia",
    name: "Malaysia",
    type: "COUNTRY",
    aliases: ["malaysia"],
  },
  singapura: {
    canonicalId: "singapura",
    name: "Singapura",
    type: "COUNTRY",
    aliases: ["singapura", "singapore"],
  },
  thailand: {
    canonicalId: "thailand",
    name: "Thailand",
    type: "COUNTRY",
    aliases: ["thailand", "siam"],
  },
  filipina: {
    canonicalId: "filipina",
    name: "Filipina",
    type: "COUNTRY",
    aliases: ["filipina", "philippines"],
  },
  vietnam: {
    canonicalId: "vietnam",
    name: "Vietnam",
    type: "COUNTRY",
    aliases: ["vietnam"],
  },
  tanzania: {
    canonicalId: "tanzania",
    name: "Tanzania",
    type: "COUNTRY",
    aliases: ["tanzania"],
  },
  peru: {
    canonicalId: "peru",
    name: "Peru",
    type: "COUNTRY",
    aliases: ["peru"],
  },
  argentina: {
    canonicalId: "argentina",
    name: "Argentina",
    type: "COUNTRY",
    aliases: ["argentina"],
  },
  mexico: {
    canonicalId: "mexico",
    name: "Meksiko",
    type: "COUNTRY",
    aliases: ["meksiko", "mexico"],
  },
  yunani: {
    canonicalId: "yunani",
    name: "Yunani",
    type: "COUNTRY",
    aliases: ["yunani", "greece"],
  },
  spanyol: {
    canonicalId: "spanyol",
    name: "Spanyol",
    type: "COUNTRY",
    aliases: ["spanyol", "spain", "espana"],
  },
  portugal: {
    canonicalId: "portugal",
    name: "Portugal",
    type: "COUNTRY",
    aliases: ["portugal"],
  },
  selandia_baru: {
    canonicalId: "selandia_baru",
    name: "Selandia Baru",
    type: "COUNTRY",
    aliases: ["selandia baru", "new zealand"],
  },
  afrika_selatan: {
    canonicalId: "afrika_selatan",
    name: "Afrika Selatan",
    type: "COUNTRY",
    aliases: ["afrika selatan", "south africa"],
  },
  myanmar: {
    canonicalId: "myanmar",
    name: "Myanmar",
    type: "COUNTRY",
    aliases: ["myanmar", "burma", "birma"],
  },
  iran: {
    canonicalId: "iran",
    name: "Iran",
    type: "COUNTRY",
    aliases: ["iran", "persia"],
  },

  // --- HISTORICAL FIGURES & TRANSLITERATIONS ---
  genghis_khan: {
    canonicalId: "genghis_khan",
    name: "Genghis Khan",
    type: "PERSON",
    aliases: ["genghis khan", "chinggis khan", "jenghis khan", "jengis khan", "chenggis khan", "chingis khan", "temujin"],
  },
  confucius: {
    canonicalId: "confucius",
    name: "Konfusius",
    type: "PERSON",
    aliases: ["konfusius", "confucius", "kong zi", "kongzi"],
  },
  ibnu_sina: {
    canonicalId: "ibnu_sina",
    name: "Ibnu Sina",
    type: "PERSON",
    aliases: ["ibnu sina", "ibn sina", "avicenna"],
  },
  al_khwarizmi: {
    canonicalId: "al_khwarizmi",
    name: "Al-Khawarizmi",
    type: "PERSON",
    aliases: ["al khawarizmi", "al khwarizmi", "al-khawarizmi", "al-khwarizmi"],
  },
  peradaban_inca: {
    canonicalId: "peradaban_inca",
    name: "Inca",
    type: "CIVILIZATION",
    aliases: ["peradaban inca", "peradaban inka", "suku inca", "suku inka", "kekaisaran inca", "kekaisaran inka", "inca", "inka"],
  },
  konstantinopel: {
    canonicalId: "konstantinopel",
    name: "Konstantinopel",
    type: "CITY",
    aliases: ["konstantinopel", "constantinople"],
  },
  tungsten: {
    canonicalId: "tungsten",
    name: "Tungsten",
    type: "ELEMENT",
    aliases: ["tungsten", "wolfram"],
  },
  nacl: {
    canonicalId: "nacl",
    name: "NaCl",
    type: "COMPOUND",
    aliases: ["nacl", "natrium klorida", "sodium chloride", "garam dapur"],
  },
  ptialin: {
    canonicalId: "ptialin",
    name: "Ptialin",
    type: "ENZYME",
    aliases: ["ptialin", "amilase", "amilase saliva"],
  },

  // --- CONTINENTS ---
  asia: {
    canonicalId: "asia",
    name: "Asia",
    type: "CONTINENT",
    aliases: ["benua asia", "asia"],
  },
  eropa: {
    canonicalId: "eropa",
    name: "Eropa",
    type: "CONTINENT",
    aliases: ["benua eropa", "eropa", "europe"],
  },
  afrika: {
    canonicalId: "afrika",
    name: "Afrika",
    type: "CONTINENT",
    aliases: ["benua afrika", "afrika", "africa"],
  },
  amerika_utara: {
    canonicalId: "amerika_utara",
    name: "Amerika Utara",
    type: "CONTINENT",
    aliases: ["benua amerika utara", "amerika utara", "north america"],
  },
  amerika_selatan: {
    canonicalId: "amerika_selatan",
    name: "Amerika Selatan",
    type: "CONTINENT",
    aliases: ["benua amerika selatan", "amerika selatan", "south america"],
  },
  australia_oceania: {
    canonicalId: "australia_oceania",
    name: "Australia & Oseania",
    type: "CONTINENT",
    aliases: ["benua australia", "oseania", "oceania"],
  },
  antarktika: {
    canonicalId: "antarktika",
    name: "Antarktika",
    type: "CONTINENT",
    aliases: ["antarktika", "antarctica"],
  },

  // --- ASTRONOMICAL BODIES ---
  matahari: {
    canonicalId: "matahari",
    name: "Matahari",
    type: "STAR",
    aliases: ["matahari", "the sun", "sun", "surya"],
  },
  merkurius: {
    canonicalId: "merkurius",
    name: "Merkurius",
    type: "PLANET",
    aliases: ["merkurius", "mercury"],
  },
  venus: {
    canonicalId: "venus",
    name: "Venus",
    type: "PLANET",
    aliases: ["venus", "bintang kejora", "bintang fajar"],
  },
  bumi: {
    canonicalId: "bumi",
    name: "Bumi",
    type: "PLANET",
    aliases: ["bumi", "earth", "planet bumi"],
  },
  mars: {
    canonicalId: "mars",
    name: "Mars",
    type: "PLANET",
    aliases: ["mars", "planet merah", "red planet"],
  },
  yupiter: {
    canonicalId: "yupiter",
    name: "Yupiter",
    type: "PLANET",
    aliases: ["yupiter", "jupiter"],
  },
  saturnus: {
    canonicalId: "saturnus",
    name: "Saturnus",
    type: "PLANET",
    aliases: ["saturnus", "saturn"],
  },
  uranus: {
    canonicalId: "uranus",
    name: "Uranus",
    type: "PLANET",
    aliases: ["uranus"],
  },
  neptunus: {
    canonicalId: "neptunus",
    name: "Neptunus",
    type: "PLANET",
    aliases: ["neptunus", "neptune"],
  },
  pluto: {
    canonicalId: "pluto",
    name: "Pluto",
    type: "DWARF_PLANET",
    aliases: ["pluto"],
  },
  bulan: {
    canonicalId: "bulan",
    name: "Bulan",
    type: "SATELLITE",
    aliases: ["bulan", "moon", "luna", "the moon"],
  },
  titan: {
    canonicalId: "titan",
    name: "Titan",
    type: "SATELLITE",
    aliases: ["titan"],
  },
  ganymede: {
    canonicalId: "ganymede",
    name: "Ganymede",
    type: "SATELLITE",
    aliases: ["ganymede", "ganimeda"],
  },
  triton: {
    canonicalId: "triton",
    name: "Triton",
    type: "SATELLITE",
    aliases: ["triton"],
  },
  io: {
    canonicalId: "io",
    name: "Io",
    type: "SATELLITE",
    aliases: ["satelit io", "io"],
  },
  europa: {
    canonicalId: "europa",
    name: "Europa",
    type: "SATELLITE",
    aliases: ["satelit europa", "europa"],
  },
  callisto: {
    canonicalId: "callisto",
    name: "Callisto",
    type: "SATELLITE",
    aliases: ["callisto", "kalisto"],
  },
  phobos: {
    canonicalId: "phobos",
    name: "Phobos",
    type: "SATELLITE",
    aliases: ["phobos"],
  },
  deimos: {
    canonicalId: "deimos",
    name: "Deimos",
    type: "SATELLITE",
    aliases: ["deimos"],
  },

  // --- NATURAL FEATURES (LAKES, MOUNTAINS, RIVERS) ---
  danau_baikal: {
    canonicalId: "danau_baikal",
    name: "Danau Baikal",
    type: "LAKE",
    aliases: ["danau baikal", "lake baikal", "baikal"],
  },
  danau_toba: {
    canonicalId: "danau_toba",
    name: "Danau Toba",
    type: "LAKE",
    aliases: ["danau toba", "lake toba", "toba"],
  },
  danau_titicaca: {
    canonicalId: "danau_titicaca",
    name: "Danau Titicaca",
    type: "LAKE",
    aliases: ["danau titicaca", "lake titicaca", "titicaca"],
  },
  sungai_amazon: {
    canonicalId: "sungai_amazon",
    name: "Sungai Amazon",
    type: "RIVER",
    aliases: ["sungai amazon", "amazon river", "amazon"],
  },
  sungai_nil: {
    canonicalId: "sungai_nil",
    name: "Sungai Nil",
    type: "RIVER",
    aliases: ["sungai nil", "nile river", "nile", "nil"],
  },
  gunung_everest: {
    canonicalId: "gunung_everest",
    name: "Gunung Everest",
    type: "MOUNTAIN",
    aliases: ["gunung everest", "mount everest", "everest", "sagarmatha"],
  },
  gunung_kilimanjaro: {
    canonicalId: "gunung_kilimanjaro",
    name: "Gunung Kilimanjaro",
    type: "MOUNTAIN",
    aliases: ["gunung kilimanjaro", "mount kilimanjaro", "kilimanjaro"],
  },
  gunung_fuji: {
    canonicalId: "gunung_fuji",
    name: "Gunung Fuji",
    type: "MOUNTAIN",
    aliases: ["gunung fuji", "mount fuji", "fuji", "fujisan"],
  },
  gunung_olympus_mons: {
    canonicalId: "gunung_olympus_mons",
    name: "Olympus Mons",
    type: "MOUNTAIN",
    aliases: ["olympus mons", "gunung olympus mons", "mount olympus mons"],
  },
  himalaya: {
    canonicalId: "himalaya",
    name: "Pegunungan Himalaya",
    type: "MOUNTAIN_RANGE",
    aliases: ["pegunungan himalaya", "himalaya", "himalayas"],
  },

  // --- LANDMARKS ---
  menara_eiffel: {
    canonicalId: "menara_eiffel",
    name: "Menara Eiffel",
    type: "LANDMARK",
    aliases: ["menara eiffel", "eiffel tower", "eiffel"],
  },
  colosseum: {
    canonicalId: "colosseum",
    name: "Colosseum",
    type: "LANDMARK",
    aliases: ["colosseum", "koloseum", "amfiteater flavia"],
  },
  taj_mahal: {
    canonicalId: "taj_mahal",
    name: "Taj Mahal",
    type: "LANDMARK",
    aliases: ["taj mahal"],
  },
  piramida_giza: {
    canonicalId: "piramida_giza",
    name: "Piramida Giza",
    type: "LANDMARK",
    aliases: ["piramida giza", "great pyramid of giza", "piramida mesir", "giza"],
  },
  patung_liberty: {
    canonicalId: "patung_liberty",
    name: "Patung Liberty",
    type: "LANDMARK",
    aliases: ["patung liberty", "statue of liberty", "liberty"],
  },
  candi_borobudur: {
    canonicalId: "candi_borobudur",
    name: "Candi Borobudur",
    type: "LANDMARK",
    aliases: ["candi borobudur", "borobudur"],
  },
  big_ben: {
    canonicalId: "big_ben",
    name: "Big Ben",
    type: "LANDMARK",
    aliases: ["big ben", "menara big ben", "elizabeth tower"],
  },
  sydney_opera_house: {
    canonicalId: "sydney_opera_house",
    name: "Sydney Opera House",
    type: "LANDMARK",
    aliases: ["sydney opera house", "gedung opera sydney"],
  },
  menara_pisa: {
    canonicalId: "menara_pisa",
    name: "Menara Pisa",
    type: "LANDMARK",
    aliases: ["menara pisa", "leaning tower of pisa", "pisa"],
  },
  cristo_redentor: {
    canonicalId: "cristo_redentor",
    name: "Patung Cristo Redentor",
    type: "LANDMARK",
    aliases: ["patung cristo redentor", "cristo redentor", "christ the redeemer"],
  },
  parthenon: {
    canonicalId: "parthenon",
    name: "Parthenon",
    type: "LANDMARK",
    aliases: ["parthenon", "kuil parthenon"],
  },
  hagia_sophia: {
    canonicalId: "hagia_sophia",
    name: "Hagia Sophia",
    type: "LANDMARK",
    aliases: ["hagia sophia", "ayasofya"],
  },
  tembok_besar_tiongkok: {
    canonicalId: "tembok_besar_tiongkok",
    name: "Tembok Besar Tiongkok",
    type: "LANDMARK",
    aliases: ["tembok besar tiongkok", "tembok raksasa china", "great wall of china"],
  },
  tembok_berlin: {
    canonicalId: "tembok_berlin",
    name: "Tembok Berlin",
    type: "LANDMARK",
    aliases: ["tembok berlin", "berlin wall"],
  },

  // --- CITIES / CAPITALS ---
  jakarta: {
    canonicalId: "jakarta",
    name: "Jakarta",
    type: "CITY",
    aliases: ["jakarta", "dki jakarta"],
  },
  kuala_lumpur: {
    canonicalId: "kuala_lumpur",
    name: "Kuala Lumpur",
    type: "CITY",
    aliases: ["kuala lumpur"],
  },
  tokyo: {
    canonicalId: "tokyo",
    name: "Tokyo",
    type: "CITY",
    aliases: ["tokyo", "tokio"],
  },
  paris: {
    canonicalId: "paris",
    name: "Paris",
    type: "CITY",
    aliases: ["paris"],
  },
  london: {
    canonicalId: "london",
    name: "London",
    type: "CITY",
    aliases: ["london"],
  },
  berlin: {
    canonicalId: "berlin",
    name: "Berlin",
    type: "CITY",
    aliases: ["berlin"],
  },
  roma: {
    canonicalId: "roma",
    name: "Roma",
    type: "CITY",
    aliases: ["roma", "rome"],
  },
  moskwa: {
    canonicalId: "moskwa",
    name: "Moskwa",
    type: "CITY",
    aliases: ["moskow", "moskwa", "moscow"],
  },
  washington_dc: {
    canonicalId: "washington_dc",
    name: "Washington, D.C.",
    type: "CITY",
    aliases: ["washington dc", "washington d.c.", "washington"],
  },
  canberra: {
    canonicalId: "canberra",
    name: "Canberra",
    type: "CITY",
    aliases: ["canberra"],
  },
  ottawa: {
    canonicalId: "ottawa",
    name: "Ottawa",
    type: "CITY",
    aliases: ["ottawa"],
  },
  brasilia: {
    canonicalId: "brasilia",
    name: "Brasilia",
    type: "CITY",
    aliases: ["brasilia"],
  },
  kairo: {
    canonicalId: "kairo",
    name: "Kairo",
    type: "CITY",
    aliases: ["kairo", "cairo"],
  },
  ankara: {
    canonicalId: "ankara",
    name: "Ankara",
    type: "CITY",
    aliases: ["ankara"],
  },
  new_delhi: {
    canonicalId: "new_delhi",
    name: "New Delhi",
    type: "CITY",
    aliases: ["new delhi", "delhi"],
  },
  athena: {
    canonicalId: "athena",
    name: "Athena",
    type: "CITY",
    aliases: ["athena", "athens"],
  },
  madrid: {
    canonicalId: "madrid",
    name: "Madrid",
    type: "CITY",
    aliases: ["madrid"],
  },
  wellington: {
    canonicalId: "wellington",
    name: "Wellington",
    type: "CITY",
    aliases: ["wellington"],
  },

  // --- HISTORICAL FIGURES & LEADERS ---
  soekarno: {
    canonicalId: "soekarno",
    name: "Ir. Soekarno",
    type: "PERSON",
    aliases: [
      "ir. soekarno",
      "soekarno",
      "sukarno",
      "bung karno",
      "presiden pertama ri",
      "presiden ri pertama",
      "presiden pertama indonesia",
      "presiden indonesia pertama",
      "proklamator ri",
    ],
  },
  prabowo: {
    canonicalId: "prabowo",
    name: "Prabowo Subianto",
    type: "PERSON",
    aliases: [
      "prabowo subianto",
      "prabowo",
      "presiden indonesia",
      "presiden ri",
      "ri 1",
      "kepala negara indonesia",
      "presiden ri ke-8",
      "presiden ke-8 ri",
    ],
  },
  mohammad_hatta: {
    canonicalId: "mohammad_hatta",
    name: "Mohammad Hatta",
    type: "PERSON",
    aliases: ["mohammad hatta", "moh hatta", "drs mohammad hatta", "bung hatta", "hatta"],
  },
  soeharto: {
    canonicalId: "soeharto",
    name: "Soeharto",
    type: "PERSON",
    aliases: ["soeharto", "suharto", "presiden soeharto", "presiden ke-2 ri"],
  },
  george_washington: {
    canonicalId: "george_washington",
    name: "George Washington",
    type: "PERSON",
    aliases: ["george washington"],
  },
  abraham_lincoln: {
    canonicalId: "abraham_lincoln",
    name: "Abraham Lincoln",
    type: "PERSON",
    aliases: ["abraham lincoln"],
  },
  napoleon_bonaparte: {
    canonicalId: "napoleon_bonaparte",
    name: "Napoleon Bonaparte",
    type: "PERSON",
    aliases: ["napoleon bonaparte", "napoleon"],
  },
  albert_einstein: {
    canonicalId: "albert_einstein",
    name: "Albert Einstein",
    type: "PERSON",
    aliases: ["albert einstein", "einstein"],
  },
  isaac_newton: {
    canonicalId: "isaac_newton",
    name: "Isaac Newton",
    type: "PERSON",
    aliases: ["isaac newton", "newton"],
  },
  alexander_fleming: {
    canonicalId: "alexander_fleming",
    name: "Alexander Fleming",
    type: "PERSON",
    aliases: ["alexander fleming", "sir alexander fleming", "fleming"],
  },
  alexander_graham_bell: {
    canonicalId: "alexander_graham_bell",
    name: "Alexander Graham Bell",
    type: "PERSON",
    aliases: ["alexander graham bell", "graham bell"],
  },
  ken_arok: {
    canonicalId: "ken_arok",
    name: "Ken Arok",
    type: "PERSON",
    aliases: ["ken arok", "sri ranggah rajasa"],
  },
  ken_dedes: {
    canonicalId: "ken_dedes",
    name: "Ken Dedes",
    type: "PERSON",
    aliases: ["ken dedes"],
  },
  tunggul_ametung: {
    canonicalId: "tunggul_ametung",
    name: "Tunggul Ametung",
    type: "PERSON",
    aliases: ["tunggul ametung"],
  },
  nelson_mandela: {
    canonicalId: "nelson_mandela",
    name: "Nelson Mandela",
    type: "PERSON",
    aliases: ["nelson mandela", "mandela"],
  },
  hayam_wuruk: {
    canonicalId: "hayam_wuruk",
    name: "Hayam Wuruk",
    type: "PERSON",
    aliases: ["hayam wuruk", "rajasawardhana"],
  },
  gajah_mada: {
    canonicalId: "gajah_mada",
    name: "Gajah Mada",
    type: "PERSON",
    aliases: ["gajah mada", "mahapatih gajah mada"],
  },

  // --- ORGANIZATIONS & KINGDOMS ---
  pbb: {
    canonicalId: "pbb",
    name: "PBB",
    type: "ORGANIZATION",
    aliases: ["pbb", "perserikatan bangsa-bangsa", "united nations", "un"],
  },
  imf: {
    canonicalId: "imf",
    name: "IMF",
    type: "ORGANIZATION",
    aliases: ["imf", "international monetary fund", "dana moneter internasional"],
  },
  singasari: {
    canonicalId: "singasari",
    name: "Singasari",
    type: "ORGANIZATION",
    aliases: ["singasari", "singhasari", "kerajaan singasari"],
  },
  majapahit: {
    canonicalId: "majapahit",
    name: "Majapahit",
    type: "ORGANIZATION",
    aliases: ["majapahit", "kerajaan majapahit"],
  },

  // --- RIVERS & NATURAL FEATURES ---
  sungai_volga: {
    canonicalId: "sungai_volga",
    name: "Sungai Volga",
    type: "RIVER",
    aliases: ["sungai volga", "volga"],
  },

  // --- CITIES & REGIONS ---
  moskow: {
    canonicalId: "moskow",
    name: "Moskow",
    type: "CITY",
    aliases: ["moskow", "moskwa", "moscow"],
  },
  mexico_city: {
    canonicalId: "mexico_city",
    name: "Mexico City",
    type: "CITY",
    aliases: ["mexico city", "ciudad de mexico", "kota meksiko"],
  },
  vatikan: {
    canonicalId: "vatikan",
    name: "Vatikan",
    type: "COUNTRY",
    aliases: ["vatikan", "vatican", "vatican city", "kota vatikan"],
  },
  palangka_raya: {
    canonicalId: "palangka_raya",
    name: "Palangka Raya",
    type: "CITY",
    aliases: ["palangka raya", "palangkaraya"],
  },
  kalimantan_tengah: {
    canonicalId: "kalimantan_tengah",
    name: "Kalimantan Tengah",
    type: "PLACE",
    aliases: ["kalimantan tengah", "kalteng"],
  },
  perang_diponegoro: {
    canonicalId: "perang_diponegoro",
    name: "Perang Diponegoro",
    type: "EVENT",
    aliases: ["perang diponegoro", "perang jawa", "diponegoro"],
  },
  // --- CANALS, STRAITS, SEAS, OCEANS & TRENCHES (MULTILINGUAL GEOGRAPHIC FEATURES) ---
  terusan_suez: {
    canonicalId: "terusan_suez",
    name: "Terusan Suez",
    type: "GEO_FEATURE",
    aliases: ["terusan suez", "suez canal", "kanal suez"],
  },
  terusan_panama: {
    canonicalId: "terusan_panama",
    name: "Terusan Panama",
    type: "GEO_FEATURE",
    aliases: ["terusan panama", "panama canal", "kanal panama"],
  },
  selat_inggris: {
    canonicalId: "selat_inggris",
    name: "Selat Inggris",
    type: "GEO_FEATURE",
    aliases: ["selat inggris", "english channel"],
  },
  palung_mariana: {
    canonicalId: "palung_mariana",
    name: "Palung Mariana",
    type: "GEO_FEATURE",
    aliases: ["palung mariana", "mariana trench"],
  },
  samudra_arktik: {
    canonicalId: "samudra_arktik",
    name: "Samudra Arktik",
    type: "GEO_FEATURE",
    aliases: ["samudra arktik", "arctic ocean", "lautan arktik"],
  },
  laut_mediterania: {
    canonicalId: "laut_mediterania",
    name: "Laut Mediterania",
    type: "GEO_FEATURE",
    aliases: ["laut mediterania", "laut tengah", "mediterranean sea"],
  },
  laut_merah: {
    canonicalId: "laut_merah",
    name: "Laut Merah",
    type: "GEO_FEATURE",
    aliases: ["laut merah", "red sea"],
  },
  indonesia_raya: {
    canonicalId: "indonesia_raya",
    name: "Indonesia Raya",
    type: "CREATION",
    aliases: ["indonesia raya", "lagu indonesia raya"],
  },
};

// Canonical Alias Mappings
export const CANONICAL_ALIAS_MAP: Record<string, string> = {
  "moskwa": "Moskow",
  "moscow": "Moskow",
  "egypt": "Mesir",
  "germany": "Jerman",
  "netherlands": "Belanda",
  "holland": "Belanda",
  "united states": "Amerika Serikat",
  "usa": "Amerika Serikat",
  "us": "Amerika Serikat",
  "united kingdom": "Inggris",
  "uk": "Inggris",
  "britain": "Inggris",
  "great britain": "Inggris",
  "skotlandia": "Skotlandia (Britania Raya)",
  "vatican": "Vatikan",
  "vatican city": "Vatikan",
  "africa": "Afrika",
  "europe": "Eropa",
  "asia": "Asia",
  "japan": "Jepang",
  "france": "Prancis",
  "spain": "Spanyol",
  "italy": "Italia",
  "greece": "Yunani",
  "china": "Tiongkok",
  "south korea": "Korea Selatan",
  "citah": "Cheetah",
  "blue whale": "Paus Biru (Blue Whale)",
  "paus biru": "Paus Biru",
  "chinggis khan": "Genghis Khan",
  "jenghis khan": "Genghis Khan",
  "jengis khan": "Genghis Khan",
  "inka": "Inca",
  "constantinople": "Konstantinopel",
  "avicenna": "Ibnu Sina",
  "al-khwarizmi": "Al-Khawarizmi",
  "suez canal": "Terusan Suez",
  "kanal suez": "Terusan Suez",
  "panama canal": "Terusan Panama",
  "kanal panama": "Terusan Panama",
  "english channel": "Selat Inggris",
  "mariana trench": "Palung Mariana",
  "lake baikal": "Danau Baikal",
  "arctic ocean": "Samudra Arktik",
  "pacific ocean": "Samudra Pasifik",
  "atlantic ocean": "Samudra Atlantik",
  "indian ocean": "Samudra Hindia",
  "mediterranean sea": "Laut Mediterania",
  "red sea": "Laut Merah",
  "dead sea": "Laut Mati",
  "black sea": "Laut Hitam",
  "caspian sea": "Laut Kaspia",
  "nile river": "Sungai Nil",
  "river nile": "Sungai Nil",
  "amazon river": "Sungai Amazon",
  "mount everest": "Gunung Everest",
  "gobi desert": "Gurun Gobi",
  "sahara desert": "Gurun Sahara",
  "arabian desert": "Gurun Arab",
};

/**
 * Normalizes an answer string against canonical aliases (e.g. Moskwa -> Moskow).
 */
export function canonicalizeLexicalAnswer(answer: string): string {
  if (!answer) return answer;
  const clean = answer.trim().toLowerCase();
  if (CANONICAL_ALIAS_MAP[clean]) {
    return CANONICAL_ALIAS_MAP[clean];
  }
  return answer;
}

function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshteinDistance(s1: string, s2: string): number {
  // Two-row DP: identical result, far less allocation than a full matrix.
  const m = s1.length;
  const n = s2.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let curr = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      curr[j] =
        s1[i - 1] === s2[j - 1]
          ? prev[j - 1]
          : 1 + Math.min(prev[j], curr[j - 1], prev[j - 1]);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

// Precomputed once at module load: rebuilding + normalizing + sorting the
// candidate list and compiling a RegExp per alias on every call was the
// hottest local path in CPU profiles (resolveAllEntities runs many times
// per question across pipeline layers).
const ENTITY_CANDIDATES: Array<{
  alias: string;
  aliasClean: string;
  entity: CanonicalEntityDefinition;
  regex: RegExp;
}> = (() => {
  const list: Array<{
    alias: string;
    aliasClean: string;
    entity: CanonicalEntityDefinition;
    regex: RegExp;
  }> = [];
  for (const ent of Object.values(CANONICAL_ENTITIES)) {
    for (const al of ent.aliases) {
      const aliasClean = normalizeText(al);
      list.push({
        alias: al,
        aliasClean,
        entity: ent,
        regex: new RegExp(`\\b${aliasClean}\\b`, "i"),
      });
    }
  }
  list.sort((a, b) => b.aliasClean.length - a.aliasClean.length);
  return list;
})();

/**
 * Resolves all entities present in the question text.
 * Sorts matches by alias length descending so longer/more specific entities match first.
 * Supports light typo tolerance (Levenshtein distance <= 1 for tokens of length >= 6).
 */
export function resolveAllEntities(text: string): ResolvedEntity[] {
  const norm = normalizeText(text);
  const tokens = norm.split(/\s+/).filter(Boolean);
  const found: ResolvedEntity[] = [];
  const matchedCanonicalIds = new Set<string>();

  for (const cand of ENTITY_CANDIDATES) {
    if (cand.aliasClean.length < 2) continue;

    // Context contradiction guard: do not match general Indonesian president alias if question explicitly specifies another country
    if (
      (cand.entity.canonicalId === "prabowo" || cand.entity.canonicalId === "soekarno") &&
      (cand.aliasClean === "presiden" || cand.aliasClean === "kepala negara")
    ) {
      if (/\b(?:amerika|as|rusia|prancis|korsel|korea|cina|tiongkok)\b/i.test(norm)) {
        continue;
      }
    }

    // 1. Exact word boundary regex (precompiled)
    if (cand.regex.test(norm)) {
      if (!matchedCanonicalIds.has(cand.entity.canonicalId)) {
        matchedCanonicalIds.add(cand.entity.canonicalId);
        found.push({
          canonicalId: cand.entity.canonicalId,
          name: cand.entity.name,
          type: cand.entity.type,
          matchedAlias: cand.alias,
          confidence: 0.95,
        });
      }
      continue;
    }

    // 2. Light typo tolerance (single-token alias with length >= 6)
    if (!cand.aliasClean.includes(" ") && cand.aliasClean.length >= 6) {
      for (const tok of tokens) {
        if (tok.length >= 6 && Math.abs(tok.length - cand.aliasClean.length) <= 1) {
          if (levenshteinDistance(tok, cand.aliasClean) <= 1) {
            if (!matchedCanonicalIds.has(cand.entity.canonicalId)) {
              matchedCanonicalIds.add(cand.entity.canonicalId);
              found.push({
                canonicalId: cand.entity.canonicalId,
                name: cand.entity.name,
                type: cand.entity.type,
                matchedAlias: cand.alias,
                confidence: 0.88,
              });
              break;
            }
          }
        }
      }
    }
  }

  return found;
}

/**
 * Resolves the primary entity in text
 */
export function resolveEntity(text: string, _context?: string): ResolvedEntity | null {
  const all = resolveAllEntities(text);
  return all.length > 0 ? all[0] : null;
}
