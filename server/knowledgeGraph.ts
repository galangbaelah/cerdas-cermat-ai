/**
 * KNOWLEDGE GRAPH DATABASE & REASONING ENGINE 5-STAR
 * High-performance, deterministic, multi-domain knowledge graph for Cerdas Cermat AI.
 */

export type KnowledgeCategory =
  | "KULINER"
  | "MUSIK"
  | "HIBURAN"
  | "BAHASA"
  | "BUDAYA"
  | "SEJARAH"
  | "GEOGRAFI"
  | "SAINS"
  | "OLAHRAGA"
  | "TEKNOLOGI"
  | "TRANSPORTASI"
  | "EKONOMI"
  | "TOKOH"
  | "ORGANISASI"
  | "LOGIKA";

export interface KnowledgeEntity {
  id: string;
  name: string;
  aliases: string[];
  category: KnowledgeCategory;
  country?: string;
  region?: string;
  field?: string;
  attributes: Record<string, any>;
  relations: Array<{ relation: string; targetId?: string; targetName: string }>;
}

export interface KnowledgeQueryResult {
  answer: string;
  category: string;
  confidence: number;
  explanation: string;
  entityId?: string;
  entityName?: string;
  matchedVia?: string;
}

import { classifyTemporal } from "./temporalEngine";

// ============================================================================
// TEMPORAL CHECK (Anti-Stale Fact Guard)
// ============================================================================
export const TEMPORAL_KEYWORDS = [
  "terbaru",
  "sekarang",
  "saat ini",
  "hari ini",
  "tahun ini",
  "terkini",
  "juara terbaru",
  "ranking",
  "peringkat terbaru",
  "skor",
  "harga sekarang",
  "kurs saat ini",
  "jadwal",
  "update",
  "klasemen",
];

export function isTemporalQuestion(question: string): boolean {
  if (!question) return false;
  const temporal = classifyTemporal(question);

  // Future established facts (host, venue, schedule) are safe to resolve locally
  if (temporal.isFutureEstablished) {
    return false;
  }

  // Future unresolved events must not use static data
  if (temporal.isFutureUnresolved) {
    return true;
  }

  // If freshness is required (current volatile facts or dynamic latest editions), bypass static knowledge
  if (temporal.freshness === "FRESHNESS_REQUIRED" || temporal.freshness === "FRESHNESS_AMBIGUOUS") {
    return true;
  }

  // Highly volatile real-time metrics (scores, financial prices, exchange rates, live standings)
  const qLower = question.toLowerCase();
  const isVolatile = /\b(harga\s+sekarang|kurs\s+saat\s+ini|skor\s+pertandingan|ranking|peringkat\s+terbaru|klasemen|update)\b/i.test(qLower);
  if (isVolatile) {
    return true;
  }

  return false;
}

// ============================================================================
// 1. FOOD & CULINARY (Makanan Khas, Asal Daerah/Negara, Bahan Utama, Minuman, dsb.)
// ============================================================================
export interface CulinaryEntity {
  name: string;
  origin: string; // Daerah atau negara
  region?: string; // Provinsi / pulau
  country: string;
  mainIngredients: string[];
  spices?: string[];
  type: "makanan berat" | "makanan pokok" | "lauk" | "minuman" | "kue tradisional" | "jajanan" | "sambal" | "dessert";
  description: string;
  aliases?: string[];
}

export const CULINARY_DB: CulinaryEntity[] = [
  // Sumatera
  {
    name: "Pempek",
    origin: "Palembang",
    region: "Sumatera Selatan",
    country: "Indonesia",
    mainIngredients: ["Ikan tenggiri (atau ikan gabus)", "Tepung sagu (tapioka)", "Cuko (gula merah, asam jawa, cabai, bawang putih)"],
    spices: ["Bawang putih", "Garam", "Asam jawa", "Cabai rawit"],
    type: "lauk",
    description: "Makanan khas Palembang berbahan dasar daging ikan giling dan sagu, disajikan dengan kuah cuko asam pedas manis.",
    aliases: ["empek-empek", "pempek palembang", "mpek mpek"],
  },
  {
    name: "Rendang",
    origin: "Minangkabau (Padang)",
    region: "Sumatera Barat",
    country: "Indonesia",
    mainIngredients: ["Daging sapi", "Santan kelapa", "Kelapa parut sangrai (ambum)"],
    spices: ["Cabai merah", "Bawang merah", "Bawang putih", "Jahe", "Lengkuas", "Kunyit", "Serai", "Daun jeruk", "Daun kunyit"],
    type: "lauk",
    description: "Masakan daging bercita rasa pedas dari Minangkabau dengan aneka rempah dan santan yang dimasak berjam-jam hingga kering pekat.",
    aliases: ["rendang padang", "randang"],
  },
  {
    name: "Bika Ambon",
    origin: "Medan",
    region: "Sumatera Utara",
    country: "Indonesia",
    mainIngredients: ["Tepung tapioka", "Santan", "Gula", "Telur", "Air nira (tuak) / ragi"],
    spices: ["Daun pandan", "Daun jeruk"],
    type: "kue tradisional",
    description: "Kue tradisional khas Medan berserat rongga kenyal dan beraroma harum santan serta daun jeruk (namanya merujuk ke Jl. Ambon di Medan).",
    aliases: ["bika ambon medan"],
  },
  {
    name: "Mie Aceh",
    origin: "Aceh",
    region: "Aceh",
    country: "Indonesia",
    mainIngredients: ["Mie kuning tebal", "Daging sapi / kambing atau kepiting/udang"],
    spices: ["Kari pedas", "Kapulaga", "Jintan", "Bunga lawang", "Cabai merah"],
    type: "makanan berat",
    description: "Kuliner mie pedas khas Aceh berkuah kari kental kaya rempah dengan irisan daging atau hidangan laut.",
    aliases: ["mi aceh"],
  },
  {
    name: "Tekwan",
    origin: "Palembang",
    region: "Sumatera Selatan",
    country: "Indonesia",
    mainIngredients: ["Daging ikan tenggiri", "Sagu", "Kuah kaldu udang", "Bengkuang", "Jamur kuping", "Bunga sedap malam"],
    type: "makanan berat",
    description: "Sup berkuah kaldu udang khas Palembang berisi bulatan ikan sagu kenyal, bengkuang, dan jamur kuping.",
  },
  {
    name: "Sate Padang",
    origin: "Padang",
    region: "Sumatera Barat",
    country: "Indonesia",
    mainIngredients: ["Daging sapi / lidah sapi / jeroan", "Kuah kuning kental berbumbu kari dan tepung beras"],
    type: "lauk",
    description: "Sate khas Minangkabau dengan kuah kental kuning kecokelatan kaya rempah pedas gurih.",
  },

  // Jawa
  {
    name: "Gudeg",
    origin: "Yogyakarta",
    region: "DI Yogyakarta",
    country: "Indonesia",
    mainIngredients: ["Nangka muda (gori)", "Santan", "Gula merah", "Telur bebek", "Ayam kampung", "Krecek"],
    spices: ["Bawang merah", "Bawang putih", "Ketumbar", "Kemiri", "Lengkuas", "Daun salam", "Daun jati (pewarna alami)"],
    type: "lauk",
    description: "Makanan manis gurih khas Yogyakarta dan Surakarta yang dimasak perlahan dari nangka muda dengan santan dan gula jawa.",
    aliases: ["gudeg jogja", "gudeg yogyakarta"],
  },
  {
    name: "Rawon",
    origin: "Jawa Timur (Surabaya/Malang)",
    region: "Jawa Timur",
    country: "Indonesia",
    mainIngredients: ["Daging sapi", "Kluwek (keluak)"],
    spices: ["Kluwek", "Bawang merah", "Bawang putih", "Ketumbar", "Lengkuas", "Serai", "Kunyit", "Cabai"],
    type: "makanan berat",
    description: "Sup daging berkuah hitam pekat khas Jawa Timur yang memperoleh warna dan aroma khas dari buah kluwek.",
    aliases: ["rawon daging", "rawon jawa timur"],
  },
  {
    name: "Lumpia Semarang",
    origin: "Semarang",
    region: "Jawa Tengah",
    country: "Indonesia",
    mainIngredients: ["Rebung muda", "Kulit lumpia", "Daging ayam / udang", "Telur"],
    type: "jajanan",
    description: "Jajanan khas Semarang berupa gulungan kulit tipis berisi rebung muda manis gurih, tersedia goreng maupun basah.",
    aliases: ["lunpia semarang", "lumpia"],
  },
  {
    name: "Karedok",
    origin: "Jawa Barat (Sunda)",
    region: "Jawa Barat",
    country: "Indonesia",
    mainIngredients: ["Sayuran mentah (kacang panjang, kol, toge, terong bulat, mentimun, kemangi)", "Saus kacang bumbu kencur"],
    type: "lauk",
    description: "Salad sayuran mentah khas Sunda (Jawa Barat) yang disiram bumbu saus kacang segar beraroma kencur kuat.",
  },
  {
    name: "Bajigur",
    origin: "Jawa Barat (Sunda)",
    region: "Jawa Barat",
    country: "Indonesia",
    mainIngredients: ["Santan kelapa", "Gula aren", "Kopi bubuk", "Jahe", "Kayu manis"],
    type: "minuman",
    description: "Minuman hangat tradisional khas Sunda terbuat dari santan dan gula aren berpadu jahe serta vanili/kayu manis.",
  },
  {
    name: "Bandrek",
    origin: "Jawa Barat (Sunda)",
    region: "Jawa Barat",
    country: "Indonesia",
    mainIngredients: ["Jahe merah", "Gula merah", "Kayu manis", "Cengkeh", "Serai", "Kelapa muda"],
    type: "minuman",
    description: "Minuman rempah hangat khas masyarakat Sunda Jawa Barat untuk menghangatkan tubuh di dataran tinggi.",
  },
  {
    name: "Wedang Jahe",
    origin: "Jawa Tengah / DI Yogyakarta",
    region: "Jawa Tengah",
    country: "Indonesia",
    mainIngredients: ["Rimpang jahe", "Gula merah / gula batu", "Serai"],
    type: "minuman",
    description: "Minuman seduhan jahe hangat beraroma wangi manis pedas khas masyarakat Jawa.",
  },
  {
    name: "Wedang Ronde",
    origin: "Jawa Tengah / Solo / Salatiga",
    region: "Jawa Tengah",
    country: "Indonesia",
    mainIngredients: ["Bola-bola ketan berisi kacang tanah tumbuk", "Kuah air jahe manis hangat", "Kolang-kaling"],
    type: "minuman",
    description: "Minuman tradisional bola ketan kenyal isi kacang manis yang disajikan dalam kuah jahe panas.",
  },
  {
    name: "Soto Betawi",
    origin: "Jakarta (Betawi)",
    region: "DKI Jakarta",
    country: "Indonesia",
    mainIngredients: ["Daging dan jeroan sapi", "Kuah santan dan susu", "Minyak samin", "Tomat", "Emping"],
    type: "makanan berat",
    description: "Soto khas suku Betawi Jakarta dengan kuah gurih berpadu santan, susu sapi, dan minyak samin.",
  },
  {
    name: "Kerak Telor",
    origin: "Jakarta (Betawi)",
    region: "DKI Jakarta",
    country: "Indonesia",
    mainIngredients: ["Beras ketan putih", "Telur bebek / ayam", "Serundeng kelapa sangrai", "Ebi kering", "Bawang goreng"],
    type: "jajanan",
    description: "Kuliner tradisional Betawi Jakarta yang dimasak di wajan tanpa minyak hingga berkerak gurih.",
  },
  {
    name: "Nasi Ulam",
    origin: "Jakarta (Betawi)",
    region: "DKI Jakarta",
    country: "Indonesia",
    mainIngredients: ["Nasi putih hangat", "Serundeng kelapa sangrai", "Daun kemangi", "Kacang tanah tumbuk", "Bihun goreng", "Kuah semur"],
    spices: ["Bawang merah", "Bawang putih", "Ketumbar", "Lengkuas", "Kemangi"],
    type: "makanan berat",
    description: "Makanan khas tradisional suku Betawi (Jakarta) berupa nasi bertabur serundeng kelapa, daun kemangi segar, kacang tanah tumbuk, dan lauk pelengkap.",
    aliases: ["nasi ulam betawi", "nasi ulam jakarta", "ulam"],
  },
  {
    name: "Nasi Timbel",
    origin: "Jawa Barat (Sunda)",
    region: "Jawa Barat",
    country: "Indonesia",
    mainIngredients: ["Nasi pulen bungkus daun pisang", "Ayam goreng / empal", "Tahu tempe", "Sambal terasi", "Lalapan segar"],
    type: "makanan berat",
    description: "Makanan khas Sunda (Jawa Barat) berupa nasi pulen hangat yang dibungkus daun pisang dan disajikan dengan lauk pauk serta lalapan.",
    aliases: ["timbel", "nasi timbel sunda"],
  },
  {
    name: "Nasi Liwet",
    origin: "Solo (Surakarta)",
    region: "Jawa Tengah",
    country: "Indonesia",
    mainIngredients: ["Nasi gurih masak santan", "Ayam suwir opor", "Sayur labu siam", "Areh santan kental"],
    type: "makanan berat",
    description: "Kuliner nasi gurih khas Solo (Jawa Tengah) yang dimasak dengan santan dan kaldu ayam, disajikan dengan suwiran opor ayam dan sayur labu siam.",
    aliases: ["nasi liwet solo", "nasi liwet jawa tengah"],
  },
  {
    name: "Nasi Jamblang",
    origin: "Cirebon",
    region: "Jawa Barat",
    country: "Indonesia",
    mainIngredients: ["Nasi bungkus daun jati", "Sambal goreng", "Tahu", "Tempe", "Paru goreng"],
    type: "makanan berat",
    description: "Makanan khas Cirebon (Jawa Barat) yang disajikan dengan bungkus daun jati.",
    aliases: ["sega jamblang", "jamblang"],
  },
  {
    name: "Nasi Gandul",
    origin: "Pati",
    region: "Jawa Tengah",
    country: "Indonesia",
    mainIngredients: ["Nasi putih", "Daging sapi / jeroan", "Kuah santan rempah kecokelatan"],
    type: "makanan berat",
    description: "Kuliner khas Pati (Jawa Tengah) berupa nasi berkuah santan gurih manis berempah beralas daun pisang.",
    aliases: ["gandul"],
  },
  {
    name: "Nasi Krawu",
    origin: "Gresik",
    region: "Jawa Timur",
    country: "Indonesia",
    mainIngredients: ["Nasi putih pulen", "Suwiran daging sapi empuk", "Serundeng kelapa tiga warna", "Sambal terasi petis"],
    type: "makanan berat",
    description: "Makanan khas Gresik (Jawa Timur) berupa nasi dengan suwiran daging sapi dan serundeng kelapa khas.",
    aliases: ["krawu"],
  },
  {
    name: "Tahu Sumedang",
    origin: "Sumedang",
    region: "Jawa Barat",
    country: "Indonesia",
    mainIngredients: ["Kedelai"],
    type: "jajanan",
    description: "Tahu goreng berkulit renyah kopong dengan tekstur dalam lembut gurih khas Sumedang, Jawa Barat.",
  },
  {
    name: "Pecel Madiun",
    origin: "Madiun",
    region: "Jawa Timur",
    country: "Indonesia",
    mainIngredients: ["Sayuran rebus", "Bumbu sambal kacang tanah beraroma kencur dan daun jeruk"],
    type: "lauk",
    description: "Sayuran rebus disiram sambal kacang pedas manis wangi kencur khas Madiun Jawa Timur disajikan dengan rempeyek.",
  },

  // Bali & Nusa Tenggara
  {
    name: "Ayam Betutu",
    origin: "Bali",
    region: "Bali",
    country: "Indonesia",
    mainIngredients: ["Ayam utuh (atau bebek)", "Bumbu base genep (lengkuas, kunyit, jahe, kencur, cabai, serai, terasi)"],
    type: "lauk",
    description: "Makanan tradisional Bali berupa ayam atau bebek utuh yang dipanggang atau dikukus perlahan bersama rempah base genep.",
    aliases: ["bebek betutu", "betutu bali"],
  },
  {
    name: "Ayam Taliwang",
    origin: "Lombok",
    region: "Nusa Tenggara Barat",
    country: "Indonesia",
    mainIngredients: ["Ayam kampung muda", "Bumbu pedas cabai, terasi Lombok, tomat, kencur, gula merah"],
    type: "lauk",
    description: "Ayam bakar pedas gurih khas suku Sasak Lombok, Nusa Tenggara Barat disajikan dengan plecing kangkung.",
  },
  {
    name: "Plecing Kangkung",
    origin: "Lombok / Bali",
    region: "Nusa Tenggara Barat",
    country: "Indonesia",
    mainIngredients: ["Kangkung lombok rebus", "Sambal terasi tomat pedas", "Kacang tanah goreng", "Tauge"],
    type: "lauk",
    description: "Sayur kangkung bertekstur renyah khas Lombok disajikan dengan sambal tomat terasi segar dan kacang tanah.",
  },

  // Kalimantan & Sulawesi
  {
    name: "Soto Banjar",
    origin: "Banjarmasin",
    region: "Kalimantan Selatan",
    country: "Indonesia",
    mainIngredients: ["Ayam suwir", "Kuah kaldu bening beraroma kayu manis, cengkeh, dan kapulaga", "Ketupat", "Perkedel kentang"],
    type: "makanan berat",
    description: "Soto khas suku Banjar di Kalimantan Selatan yang kaya rempah harum kayu manis dan disajikan bersama ketupat.",
  },
  {
    name: "Coto Makassar",
    origin: "Makassar",
    region: "Sulawesi Selatan",
    country: "Indonesia",
    mainIngredients: ["Daging dan jeroan sapi", "Air cucian beras", "Kacang tanah sangrai giling"],
    type: "makanan berat",
    description: "Sup daging dan jeroan sapi khas Makassar dengan kuah pekat berpadu kacang tanah halus dan air tajin.",
  },
  {
    name: "Tinutuan (Bubur Manado)",
    origin: "Manado",
    region: "Sulawesi Utara",
    country: "Indonesia",
    mainIngredients: ["Beras", "Labu kuning", "Ubi jalar", "Jagung manis", "Kangkung", "Bayam", "Kemangi"],
    type: "makanan berat",
    description: "Bubur sayuran khas Manado Sulawesi Utara yang terbuat dari campuran labu kuning, jagung, dan aneka sayuran hijau segar.",
    aliases: ["bubur manado"],
  },
  {
    name: "Papeda",
    origin: "Papua & Maluku",
    region: "Papua",
    country: "Indonesia",
    mainIngredients: ["Tepung sagu murni", "Kuah kuning ikan (ikan tongkol/mubara/tuna)"],
    type: "makanan pokok",
    description: "Makanan pokok khas Papua dan Maluku bertekstur kental lengket dari tepung sagu, dimakan bersama ikan kuah kuning.",
  },

  // Makanan Dunia
  {
    name: "Sushi",
    origin: "Jepang",
    country: "Jepang",
    mainIngredients: ["Nasi cuka (shari)", "Ikan mentah (sashimi) / hidangan laut", "Nori (rumput laut)"],
    type: "makanan berat",
    description: "Makanan khas Jepang berupa nasi berbumbu cuka yang dipadukan dengan hidangan laut mentah atau sayuran.",
  },
  {
    name: "Kimchi",
    origin: "Korea Selatan",
    country: "Korea Selatan",
    mainIngredients: ["Sawi putih (baechu)", "Lobak", "Bubuk cabai Korea (gochugaru)", "Bawang putih", "Jahe", "Kecap ikan"],
    type: "lauk",
    description: "Fermentasi sayuran sawi putih dengan bumbu cabai pedas khas tradisi kuliner Korea.",
  },
  {
    name: "Pizza",
    origin: "Napoli (Naples)",
    country: "Italia",
    mainIngredients: ["Adonan terigu", "Saus tomat", "Keju mozzarella", "Daun basil"],
    type: "makanan berat",
    description: "Roti bundar pipih khas Italia yang dipanggang dalam oven dengan topping saus tomat, keju, dan aneka bahan.",
  },
  {
    name: "Tacos",
    origin: "Meksiko",
    country: "Meksiko",
    mainIngredients: ["Tortilla jagung / terigu", "Daging cincang", "Salsa", "Ketumbar", "Jeruk nipis"],
    type: "makanan berat",
    description: "Kuliner tradisional Meksiko berupa lipatan tortilla jagung dengan isian daging bumbu dan salsa segar.",
  },
  {
    name: "Croissant",
    origin: "Prancis (akar dari Austria)",
    country: "Prancis",
    mainIngredients: ["Tepung terigu", "Mentega (butter berlapis / laminasi)", "Ragi", "Susu"],
    type: "kue tradisional",
    description: "Roti pastri berbentuk bulan sabit khas Prancis bertekstur renyah berlapis-lapis dan wangi mentega.",
  },
  {
    name: "Tom Yum",
    origin: "Thailand",
    country: "Thailand",
    mainIngredients: ["Udang (Tom Yum Goong)", "Kaldu", "Serai", "Lengkuas", "Daun jeruk purut", "Jeruk nipis", "Cabai"],
    type: "makanan berat",
    description: "Sup asam pedas segar khas Thailand yang terkenal di seluruh dunia.",
  },
];

// ============================================================================
// 2. MUSIK, LAGU, ALAT MUSIK & BUDAYA
// ============================================================================
export interface MusicEntity {
  name: string;
  creatorOrArtist: string;
  category: "lagu daerah" | "lagu nasional" | "alat musik" | "penyanyi/band";
  originRegion?: string;
  originCountry?: string;
  details: string;
  aliases?: string[];
}

export const MUSIC_DB: MusicEntity[] = [
  // Alat Musik Tradisional
  {
    name: "Angklung",
    creatorOrArtist: "Masyarakat Sunda",
    category: "alat musik",
    originRegion: "Jawa Barat",
    originCountry: "Indonesia",
    details: "Alat musik bambu bernada ganda khas Jawa Barat yang dimainkan dengan cara digoyangkan (UNESCO Masterpiece of Oral and Intangible Heritage).",
    aliases: ["angklung jawa barat", "angklung sunda"],
  },
  {
    name: "Gamelan",
    creatorOrArtist: "Masyarakat Jawa, Sunda, Bali",
    category: "alat musik",
    originRegion: "Jawa Tengah / DI Yogyakarta / Bali / Jawa Barat",
    originCountry: "Indonesia",
    details: "Ansambel musik tradisional Indonesia yang didominasi oleh alat musik perkusi dari logam/perunggu seperti gong, saron, bonang, dan kendang.",
  },
  {
    name: "Sasando",
    creatorOrArtist: "Suku Rote",
    category: "alat musik",
    originRegion: "Nusa Tenggara Timur (NTT)",
    originCountry: "Indonesia",
    details: "Alat musik petik dawai berdinding resonansi daun lontar melengkung dari Pulau Rote, Nusa Tenggara Timur.",
    aliases: ["sasando rote", "sasando ntt"],
  },
  {
    name: "Kolintang",
    creatorOrArtist: "Masyarakat Minahasa",
    category: "alat musik",
    originRegion: "Sulawesi Utara",
    originCountry: "Indonesia",
    details: "Alat musik perkusi bilah kayu lokal khas Minahasa Sulawesi Utara yang dimainkan dengan cara dipukul.",
    aliases: ["kulintang", "kolintang minahasa"],
  },
  {
    name: "Tifa",
    creatorOrArtist: "Masyarakat Papua & Maluku",
    category: "alat musik",
    originRegion: "Papua & Maluku",
    originCountry: "Indonesia",
    details: "Alat musik perkusi gendang tabung kayu berlapis kulit rusa/biawak khas masyarakat Papua dan Maluku.",
    aliases: ["tifa papua", "tifa maluku"],
  },
  {
    name: "Saluang",
    creatorOrArtist: "Masyarakat Minangkabau",
    category: "alat musik",
    originRegion: "Sumatera Barat",
    originCountry: "Indonesia",
    details: "Alat musik tiup tradisional suku Minangkabau yang terbuat dari bambu tipis (talang).",
  },
  {
    name: "Rebab",
    creatorOrArtist: "Masyarakat Timur Tengah & Nusantara",
    category: "alat musik",
    originRegion: "Jawa / Sumatera Barat / Timur Tengah",
    originCountry: "Indonesia",
    details: "Alat musik gesek berdawai dua yang sering mengiringi ansambel gamelan Jawa dan orkes Melayu.",
  },

  // Lagu Daerah
  {
    name: "Manuk Dadali",
    creatorOrArtist: "Sambas Mangundikarta",
    category: "lagu daerah",
    originRegion: "Jawa Barat (Sunda)",
    originCountry: "Indonesia",
    details: "Lagu daerah berbahasa Sunda yang menceritakan kegagahan burung Garuda sebagai lambang kebangsaan.",
  },
  {
    name: "Gundhul-Gundhul Pacul",
    creatorOrArtist: "Sunan Kalijaga / Tradisi Jawa",
    category: "lagu daerah",
    originRegion: "Jawa Tengah",
    originCountry: "Indonesia",
    details: "Lagu dolanan tradisional Jawa Tengah sarat filosofi kepemimpinan amanah dan kerendahan hati.",
  },
  {
    name: "Yamko Rambe Yamko",
    creatorOrArtist: "Tradisi Papua",
    category: "lagu daerah",
    originRegion: "Papua",
    originCountry: "Indonesia",
    details: "Lagu daerah bertempo rancak penuh semangat yang populer berasal dari tanah Papua.",
  },
  {
    name: "Rasa Sayange",
    creatorOrArtist: "Paulus Pea (direkam 1958) / Tradisi Maluku",
    category: "lagu daerah",
    originRegion: "Maluku",
    originCountry: "Indonesia",
    details: "Lagu daerah Maluku berisi pantun riang penuh kasih sayang antarsesama.",
  },
  {
    name: "Ayam Den Lapeh",
    creatorOrArtist: "Abdul Hamid / Nurseha",
    category: "lagu daerah",
    originRegion: "Sumatera Barat (Minang)",
    originCountry: "Indonesia",
    details: "Lagu daerah Minangkabau bertempo ceria dengan kiasan rasa kehilangan sesuatu yang berharga.",
  },
  {
    name: "Ampar-Ampar Pisang",
    creatorOrArtist: "Hamiedan AC",
    category: "lagu daerah",
    originRegion: "Kalimantan Selatan (Banjar)",
    originCountry: "Indonesia",
    details: "Lagu daerah khas suku Banjar Kalimantan Selatan tentang tradisi membuat penganan pisang yang dikeringkan.",
  },
  {
    name: "O Ina Ni Keke",
    creatorOrArtist: "Tradisi Minahasa",
    category: "lagu daerah",
    originRegion: "Sulawesi Utara (Minahasa)",
    originCountry: "Indonesia",
    details: "Lagu daerah asal Minahasa Sulawesi Utara yang mengisahkan percakapan anak dengan ibunya.",
  },
  {
    name: "Bungong Jeumpa",
    creatorOrArtist: "Ibrahim Abduh / Tradisi Aceh",
    category: "lagu daerah",
    originRegion: "Aceh",
    originCountry: "Indonesia",
    details: "Lagu daerah Aceh yang memuji keindahan dan keharuman bunga cempaka putih-kuning.",
  },

  // Lagu Nasional & Penciptanya
  {
    name: "Indonesia Raya",
    creatorOrArtist: "W. R. Supratman",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu kebangsaan resmi Negara Kesatuan Republik Indonesia, pertama kali diperdengarkan pada Kongres Pemuda II 28 Oktober 1928.",
  },
  {
    name: "Hari Merdeka",
    creatorOrArtist: "Husein Mutahar (H. Mutahar)",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu perjuangan nasional memperingati proklamasi kemerdekaan Republik Indonesia 17 Agustus 1945.",
  },
  {
    name: "Bagimu Negeri (Padamu Negeri)",
    creatorOrArtist: "Kusbini",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu nasional khidmat tentang janji, bakti, dan pengorbanan jiwa raga untuk bangsa dan negara Indonesia.",
  },
  {
    name: "Halo-Halo Bandung",
    creatorOrArtist: "Ismail Marzuki",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu mars perjuangan mengenang peristiwa patriotik Bandung Lautan Api pada Maret 1946.",
  },
  {
    name: "Rayuan Pulau Kelapa",
    creatorOrArtist: "Ismail Marzuki",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu nasional puitis karya Ismail Marzuki yang memuji keindahan alam zamrud khatulistiwa Indonesia.",
  },
  {
    name: "Gugur Bunga",
    creatorOrArtist: "Ismail Marzuki",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu ratapan dan penghormatan tulus bagi para pahlawan pejuang kemerdekaan yang telah gugur di medan perang.",
  },
  {
    name: "Garuda Pancasila",
    creatorOrArtist: "Prohar Sudharnoto (Sudharnoto)",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu mars nasional yang mengagungkan lambang negara Garuda Pancasila dan kesetiaan rakyat terhadap dasar negara.",
  },
  {
    name: "Ibu Pertiwi",
    creatorOrArtist: "Kamsidi Samsuddin / Ismail Marzuki",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu nasional bertema kepedulian terhadap tanah air tumpah darah Indonesia.",
  },
  {
    name: "Satu Nusa Satu Bangsa",
    creatorOrArtist: "Liberty Manik (L. Manik)",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu persatuan nasional bertumpu pada ikrar Sumpah Pemuda 1928.",
  },
  {
    name: "Mengheningkan Cipta",
    creatorOrArtist: "Truno Prawit",
    category: "lagu nasional",
    originCountry: "Indonesia",
    details: "Lagu khidmat pengheningan cipta pada upacara bendera untuk mendoakan arwah para pahlawan kemerdekaan.",
  },
];

// ============================================================================
// 3. BUDAYA, TARIAN, RUMAH ADAT, SENJATA TRADISIONAL
// ============================================================================
export interface CultureEntity {
  name: string;
  type: "tarian" | "rumah adat" | "senjata" | "upacara adat" | "batik/motif";
  region: string;
  country: string;
  description: string;
  aliases?: string[];
}

export const CULTURE_DB: CultureEntity[] = [
  // Tarian Tradisional
  {
    name: "Tari Saman",
    type: "tarian",
    region: "Aceh (Suku Gayo)",
    country: "Indonesia",
    description: "Tarian tradisional suku Gayo Aceh berirama cepat dengan tepukan tangan dan gerakan badan sinkron serempak (Warisan Budaya Takbenda UNESCO).",
    aliases: ["saman aceh"],
  },
  {
    name: "Tari Kecak",
    type: "tarian",
    region: "Bali",
    country: "Indonesia",
    description: "Tarian drama musikal khas Bali yang dibawakan puluhan penari pria duduk melingkar dengan paduan suara vokal 'cak-cak-cak'.",
    aliases: ["kecak bali"],
  },
  {
    name: "Tari Pendet",
    type: "tarian",
    region: "Bali",
    country: "Indonesia",
    description: "Tari penyambutan dan pemujaan tradisional Bali yang ditarikan wanita dengan membawa cawan bunga suci.",
  },
  {
    name: "Tari Piring",
    type: "tarian",
    region: "Sumatera Barat (Minangkabau)",
    country: "Indonesia",
    description: "Tarian tradisional Minangkabau yang dimainkan dengan memegang dan mengayunkan piring kaca di telapak tangan tanpa terjatuh.",
  },
  {
    name: "Tari Jaipong",
    type: "tarian",
    region: "Jawa Barat (Sunda)",
    country: "Indonesia",
    description: "Tarian pergaulan khas Sunda Jawa Barat ciptaan Gugum Gumbira yang dinamis dengan ketukan kendang rampak.",
  },
  {
    name: "Tari Tor-Tor",
    type: "tarian",
    region: "Sumatera Utara (Batak)",
    country: "Indonesia",
    description: "Tarian sakral dan seremonial suku Batak Sumatera Utara diiringi musik gondang sabangunan.",
  },
  {
    name: "Tari Reog Ponorogo",
    type: "tarian",
    region: "Jawa Timur (Ponorogo)",
    country: "Indonesia",
    description: "Seni pertunjukan tari tradisional Ponorogo dengan topeng singa barong raksasa berhias bulu merak yang digigit dengan gigi penarinya.",
  },
  {
    name: "Tari Gandrung",
    type: "tarian",
    region: "Jawa Timur (Banyuwangi)",
    country: "Indonesia",
    description: "Tari tradisional suku Osing Banyuwangi Jawa Timur sebagai wujud rasa syukur panen raya.",
  },

  // Rumah Adat
  {
    name: "Rumah Gadang",
    type: "rumah adat",
    region: "Sumatera Barat (Minangkabau)",
    country: "Indonesia",
    description: "Rumah adat suku Minangkabau di Sumatera Barat dengan ciri khas atap melengkung runcing menyerupai tanduk kerbau (gonjong).",
    aliases: ["gadang minang", "rumah bagonjong"],
  },
  {
    name: "Rumah Joglo",
    type: "rumah adat",
    region: "Jawa Tengah / DI Yogyakarta / Jawa Timur",
    country: "Indonesia",
    description: "Rumah adat tradisional masyarakat Jawa dengan ciri atap limasan tinggi ditopang oleh empat tiang utama (soko guru).",
  },
  {
    name: "Rumah Tongkonan",
    type: "rumah adat",
    region: "Sulawesi Selatan (Tana Toraja)",
    country: "Indonesia",
    description: "Rumah adat suku Toraja di Sulawesi Selatan beratap melengkung seperti perahu terbalik dengan hiasan tanduk kerbau di depannya.",
  },
  {
    name: "Rumah Honai",
    type: "rumah adat",
    region: "Papua Pegunungan (Suku Dani)",
    country: "Indonesia",
    description: "Rumah adat bundar berdinding kayu dengan atap jerami/alang-alang mengerucut khas suku Dani di lembah Baliem Papua.",
  },
  {
    name: "Rumah Bolon",
    type: "rumah adat",
    region: "Sumatera Utara (Batak)",
    country: "Indonesia",
    description: "Rumah panggung tradisional suku Batak Sumatera Utara berbentuk persegi panjang tanpa sekat kamar.",
  },
  {
    name: "Rumah Sasak",
    type: "rumah adat",
    region: "Lombok (Nusa Tenggara Barat)",
    country: "Indonesia",
    description: "Rumah adat suku Sasak Lombok dengan lantai berbahan tanah liat campur kotoran kerbau kering dan atap jerami.",
  },

  // Senjata Tradisional
  {
    name: "Keris",
    type: "senjata",
    region: "Jawa / Madura / Bali / Sumatera",
    country: "Indonesia",
    description: "Senjata tikam tradisional bermata bilah berkelok (luk) atau lurus berpamor khas Nusantara, diakui UNESCO sebagai Warisan Kemanusiaan.",
  },
  {
    name: "Rencong",
    type: "senjata",
    region: "Aceh",
    country: "Indonesia",
    description: "Senjata tikam tradisional khas Tanah Rencong Aceh berhulu melengkung menyerupai tulisan kaligrafi huruf 'Ba'.",
  },
  {
    name: "Kujang",
    type: "senjata",
    region: "Jawa Barat (Sunda)",
    country: "Indonesia",
    description: "Senjata dan pusaka tradisional masyarakat Sunda Jawa Barat berkarakter mistis dan simbol kewibawaan.",
  },
  {
    name: "Mandau",
    type: "senjata",
    region: "Kalimantan (Suku Dayak)",
    country: "Indonesia",
    description: "Senjata tajam pusaka suku Dayak di Kalimantan berukir indah dihias taring binatang dan bulu burung enggang.",
  },
  {
    name: "Badik",
    type: "senjata",
    region: "Sulawesi Selatan (Bugis / Makassar)",
    country: "Indonesia",
    description: "Senjata tikam tradisional kebanggaan suku Bugis dan Makassar di Sulawesi Selatan yang melambangkan siri' na pace.",
  },
  {
    name: "Celurit",
    type: "senjata",
    region: "Jawa Timur (Madura)",
    country: "Indonesia",
    description: "Senjata tajam melengkung menyerupai bulan sabit khas masyarakat Madura.",
  },

  // Upacara Adat
  {
    name: "Ngaben",
    type: "upacara adat",
    region: "Bali",
    country: "Indonesia",
    description: "Upacara kremasi / pembakaran jenazah suci menurut ajaran Hindu Dharma di Bali untuk mengembalikan roh ke asal mulanya (Panca Maha Bhuta).",
  },
  {
    name: "Rambu Solo'",
    type: "upacara adat",
    region: "Sulawesi Selatan (Tana Toraja)",
    country: "Indonesia",
    description: "Upacara pemakaman adat suku Toraja Sulawesi Selatan dengan penyembelihan kerbau belang (Tedong Bonga) dan memasukkan peti jenazah ke tebing batu gua.",
  },
  {
    name: "Sekaten",
    type: "upacara adat",
    region: "DI Yogyakarta & Surakarta (Jawa Tengah)",
    country: "Indonesia",
    description: "Perayaan tahunan menyambut hari kelahiran Nabi Muhammad SAW (Maulid Nabi) yang diselenggarakan oleh Keraton Yogyakarta dan Surakarta.",
  },
  {
    name: "Kasada (Yadnya Kasada)",
    type: "upacara adat",
    region: "Jawa Timur (Suku Tengger Gunung Bromo)",
    country: "Indonesia",
    description: "Upacara persembahan sesajen hasil bumi suku Tengger yang dilempar ke kawah Gunung Bromo untuk menghormati Roro Anteng dan Joko Seger.",
  },
];

// ============================================================================
// 4. GEOGRAFI & JULUKAN KOTA / NEGARA (Dua Arah & Landmark)
// ============================================================================
export interface GeographyEntity {
  name: string;
  type: "kota" | "negara" | "sungai" | "gunung" | "danau" | "pulau" | "selat" | "gurun" | "samudra" | "landmark";
  country?: string;
  nicknames?: string[];
  capitalOf?: string;
  capitalCity?: string;
  location?: string;
  notableFact?: string;
}

export const GEOGRAPHY_DB: GeographyEntity[] = [
  // Julukan Kota Indonesia
  {
    name: "Bandung",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Kembang", "Paris van Java"],
    location: "Jawa Barat",
    notableFact: "Ibukota provinsi Jawa Barat dan tuan rumah Konferensi Asia Afrika (KAA) 1955.",
  },
  {
    name: "Surabaya",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Pahlawan"],
    location: "Jawa Timur",
    notableFact: "Ibukota provinsi Jawa Timur, lokasi Pertempuran 10 November 1945.",
  },
  {
    name: "Bogor",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Hujan"],
    location: "Jawa Barat",
    notableFact: "Kota bercurah hujan tinggi dengan Kebun Raya Bogor dan Istana Kepresidenan Bogor.",
  },
  {
    name: "Yogyakarta",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Pelajar", "Kota Gudeg", "Kota Budaya"],
    location: "DI Yogyakarta",
    notableFact: "Pusat kebudayaan Jawa, Kraton Ngayogyakarta Hadiningrat, dan kota pelajar terkemuka.",
  },
  {
    name: "Semarang",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Atlas", "Kota Lumpia"],
    location: "Jawa Tengah",
    notableFact: "Ibukota provinsi Jawa Tengah terkenal dengan Lawang Sewu dan lumpia.",
  },
  {
    name: "Solo (Surakarta)",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Batik", "The Spirit of Java"],
    location: "Jawa Tengah",
    notableFact: "Pusat kebudayaan Jawa dengan Kraton Kasunanan Surakarta dan industri batik.",
  },
  {
    name: "Pekalongan",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Batik Dunia"],
    location: "Jawa Tengah",
    notableFact: "Pusat kerajinan batik pesisir yang diakui UNESCO sebagai Kota Kreatif Dunia.",
  },
  {
    name: "Malang",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Apel", "Kota Bunga"],
    location: "Jawa Timur",
    notableFact: "Kota sejuk penghasil apel manalagi di Jawa Timur.",
  },
  {
    name: "Medan",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Melayu Deli", "Kota Ketua"],
    location: "Sumatera Utara",
    notableFact: "Ibukota provinsi Sumatera Utara dengan Istana Maimun peninggalan Kesultanan Deli.",
  },
  {
    name: "Palembang",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Pempek", "Bumi Sriwijaya"],
    location: "Sumatera Selatan",
    notableFact: "Pusat Kerajaan maritim Sriwijaya dan Jembatan Ampera di Sungai Musi.",
  },
  {
    name: "Padang",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Bengkuang"],
    location: "Sumatera Barat",
    notableFact: "Ibukota Sumatera Barat terkenal dengan kuliner nasi padang dan legenda Malin Kundang.",
  },
  {
    name: "Banjarmasin",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Seribu Sungai"],
    location: "Kalimantan Selatan",
    notableFact: "Ibukota bersejarah Kalimantan Selatan terkenal dengan pasar terapung Muara Kuin dan Lok Baintan.",
  },
  {
    name: "Pontianak",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Khatulistiwa"],
    location: "Kalimantan Barat",
    notableFact: "Dilintasi persis oleh garis khatulistiwa (Lintang 0°) dengan Tugu Khatulistiwa.",
  },
  {
    name: "Makassar",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Daeng", "Ujung Pandang"],
    location: "Sulawesi Selatan",
    notableFact: "Pintu gerbang Indonesia Timur, Pantai Losari dan Benteng Rotterdam.",
  },
  {
    name: "Manado",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Tinutuan"],
    location: "Sulawesi Utara",
    notableFact: "Ibukota Sulawesi Utara gerbang Taman Nasional Bawah Laut Bunaken.",
  },
  {
    name: "Ambon",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Ambon Manise", "City of Music"],
    location: "Maluku",
    notableFact: "Kota musik dunia UNESCO dan ibukota provinsi Maluku.",
  },
  {
    name: "Jayapura",
    type: "kota",
    country: "Indonesia",
    nicknames: ["Kota Port Numbay"],
    location: "Papua",
    notableFact: "Ibukota provinsi Papua di pesisir Teluk Yos Sudarso dekat Danau Sentani.",
  },

  // Julukan Negara Dunia
  {
    name: "Jepang",
    type: "negara",
    nicknames: ["Negeri Matahari Terbit", "Negeri Sakura"],
    capitalCity: "Tokyo",
    notableFact: "Negara kepulauan di Asia Timur.",
  },
  {
    name: "Belanda",
    type: "negara",
    nicknames: ["Negeri Kincir Angin", "Negeri Tulip"],
    capitalCity: "Amsterdam",
    notableFact: "Negara di Eropa Barat terkenal dengan bendungan dan kincir angin.",
  },
  {
    name: "Thailand",
    type: "negara",
    nicknames: ["Negeri Gajah Putih", "Negeri Seribu Pagoda", "Lumbung Padi ASEAN"],
    capitalCity: "Bangkok",
    notableFact: "Satu-satunya negara di Asia Tenggara yang tidak pernah dijajah bangsa Eropa.",
  },
  {
    name: "Filipina",
    type: "negara",
    nicknames: ["Negeri Lumbung Mutiara Laut Timur"],
    capitalCity: "Manila",
    notableFact: "Negara kepulauan di utara Indonesia.",
  },
  {
    name: "Korea Selatan",
    type: "negara",
    nicknames: ["Negeri Ginseng"],
    capitalCity: "Seoul",
    notableFact: "Negara di Asia Timur beribukota di Seoul.",
  },
  {
    name: "Tiongkok (China)",
    type: "negara",
    nicknames: ["Negeri Tirai Bambu"],
    capitalCity: "Beijing",
    notableFact: "Negara berpopulasi raksasa di Asia Timur dengan Tembok Besar.",
  },
  {
    name: "Rusia",
    type: "negara",
    nicknames: ["Negeri Beruang Merah"],
    capitalCity: "Moskow",
    notableFact: "Negara dengan wilayah terluas di dunia membentang di Eropa dan Asia.",
  },
  {
    name: "Italia",
    type: "negara",
    nicknames: ["Negeri Piza", "Negeri Sepatu Bot"],
    capitalCity: "Roma",
    notableFact: "Bentuk geografis semenanjung Italia menyerupai sepatu bot tinggi.",
  },
  {
    name: "Prancis",
    type: "negara",
    nicknames: ["Negeri Mode"],
    capitalCity: "Paris",
    notableFact: "Negara di Eropa Barat dengan Menara Eiffel.",
  },
  {
    name: "Inggris (Britania Raya)",
    type: "negara",
    nicknames: ["The Black Country", "Negeri Ratu Elizabeth", "The Three Lions"],
    capitalCity: "London",
    notableFact: "Negara monarki konstitusional di Eropa Barat.",
  },
  {
    name: "Australia",
    type: "negara",
    nicknames: ["Negeri Kanguru"],
    capitalCity: "Canberra",
    notableFact: "Benua terkecil sekaligus negara benua, ibukotanya adalah Canberra.",
  },
  {
    name: "Selandia Baru (New Zealand)",
    type: "negara",
    nicknames: ["Negeri Kiwi"],
    capitalCity: "Wellington",
    notableFact: "Negara kepulauan di barat daya Samudra Pasifik.",
  },
  {
    name: "Mesir",
    type: "negara",
    nicknames: ["Negeri Piramida", "Hadiah Sungai Nil"],
    capitalCity: "Kairo",
    notableFact: "Negara di Afrika Utara dengan Piramida Giza dan Sungai Nil.",
  },
  {
    name: "Kanada",
    type: "negara",
    nicknames: ["Negeri Pecahan Es", "Negeri Daun Mapel"],
    capitalCity: "Ottawa",
    notableFact: "Negara terluas kedua di dunia di Amerika Utara.",
  },

  // Titik Ekstrem & Kenampakan Alam Dunia & Indonesia
  {
    name: "Sungai Nil",
    type: "sungai",
    location: "Afrika Timur / Mesir / Sudan",
    notableFact: "Sungai terpanjang di dunia (sekitar 6.650 km) yang bermuara di Laut Tengah.",
  },
  {
    name: "Sungai Amazon",
    type: "sungai",
    location: "Amerika Selatan (Brasil, Peru, Kolombia)",
    notableFact: "Sungai dengan debit air dan volume terbesar di dunia serta kawasan hutan hujan terluas.",
  },
  {
    name: "Sungai Kapuas",
    type: "sungai",
    country: "Indonesia",
    location: "Kalimantan Barat",
    notableFact: "Sungai terpanjang di Indonesia dengan panjang sekitar 1.143 km.",
  },
  {
    name: "Gunung Everest (Sagarmatha / Chomolungma)",
    type: "gunung",
    location: "Pegunungan Himalaya (Nepal - Tibet/China)",
    notableFact: "Puncak tertinggi di dunia di atas permukaan laut dengan ketinggian 8.848,86 meter.",
  },
  {
    name: "Puncak Jaya (Carstensz Pyramid)",
    type: "gunung",
    country: "Indonesia",
    location: "Papua Tengah",
    notableFact: "Gunung dan puncak tertinggi di Indonesia dengan ketinggian 4.884 meter dpl, memiliki gletser abadi.",
  },
  {
    name: "Gunung Semeru (Mahameru)",
    type: "gunung",
    country: "Indonesia",
    location: "Jawa Timur",
    notableFact: "Gunung tertinggi di Pulau Jawa dengan ketinggian 3.676 meter dpl.",
  },
  {
    name: "Gunung Kerinci",
    type: "gunung",
    country: "Indonesia",
    location: "Jambi / Sumatera Barat",
    notableFact: "Gunung berapi tertinggi di Indonesia dan puncak tertinggi di Pulau Sumatera (3.805 mdpl).",
  },
  {
    name: "Danau Toba",
    type: "danau",
    country: "Indonesia",
    location: "Sumatera Utara",
    notableFact: "Danau vulkanik kaldera terbesar di dunia dan danau terluas di Indonesia, memiliki Pulau Samosir di tengahnya.",
  },
  {
    name: "Gurun Sahara",
    type: "gurun",
    location: "Afrika Utara",
    notableFact: "Gurun panas terbesar di dunia mencakup luas lebih dari 9 juta km².",
  },
  {
    name: "Palung Mariana",
    type: "samudra",
    location: "Samudra Pasifik Barat",
    notableFact: "Titik terdalam di samudra bumi dengan kedalaman Challenger Deep sekitar 10.994 meter.",
  },
  {
    name: "Samudra Pasifik",
    type: "samudra",
    location: "Antara Asia, Australia, dan Benua Amerika",
    notableFact: "Samudra terluas dan terdalam di permukaan bumi.",
  },
  {
    name: "Selat Malaka",
    type: "selat",
    location: "Antara Semenanjung Malaya dan Pulau Sumatera",
    notableFact: "Jalur pelayaran laut tersibuk dan paling strategis di dunia sejak zaman kuno.",
  },
  {
    name: "Candi Borobudur",
    type: "landmark",
    country: "Indonesia",
    location: "Magelang, Jawa Tengah",
    notableFact: "Candi Buddha terbesar di dunia peninggalan Dinasti Syailendra (abad ke-8) diakui Situs Warisan Dunia UNESCO.",
  },
  {
    name: "Candi Prambanan",
    type: "landmark",
    country: "Indonesia",
    location: "Sleman (DIY) / Klaten (Jateng)",
    notableFact: "Kompleks candi Hindu terbesar di Indonesia yang dipersembahkan untuk Trimurti (Brahma, Siwa, Wisnu).",
  },
];

// ============================================================================
// 5. TEKNOLOGI & INTERNET
// ============================================================================
export interface TechEntity {
  name: string;
  creatorOrFounder: string;
  year?: number;
  category: "internet" | "programming" | "hardware" | "perusahaan" | "tokoh";
  details: string;
  aliases?: string[];
}

export const TECH_DB: TechEntity[] = [
  {
    name: "World Wide Web (WWW)",
    creatorOrFounder: "Tim Berners-Lee",
    year: 1989,
    category: "internet",
    details: "Sistem informasi global berbasis hypertext yang ditemukan oleh ilmuwan komputer asal Inggris, Tim Berners-Lee di CERN pada 1989.",
    aliases: ["www", "world wide web", "web"],
  },
  {
    name: "Linux",
    creatorOrFounder: "Linus Torvalds",
    year: 1991,
    category: "software" as any,
    details: "Sistem operasi open-source berarsitektur kernel Unix yang diciptakan oleh Linus Torvalds pada 1991.",
  },
  {
    name: "Bahasa Pemrograman Python",
    creatorOrFounder: "Guido van Rossum",
    year: 1991,
    category: "programming",
    details: "Bahasa pemrograman populer yang dirancang oleh Guido van Rossum dan dirilis pertama kali tahun 1991.",
    aliases: ["python"],
  },
  {
    name: "Bahasa Pemrograman Java",
    creatorOrFounder: "James Gosling",
    year: 1995,
    category: "programming",
    details: "Bahasa pemrograman berorientasi objek yang dikembangkan oleh James Gosling di Sun Microsystems pada 1995.",
    aliases: ["java"],
  },
  {
    name: "Bahasa Pemrograman C",
    creatorOrFounder: "Dennis Ritchie",
    year: 1972,
    category: "programming",
    details: "Bahasa pemrograman fundamental yang diciptakan oleh Dennis Ritchie di Bell Labs pada 1972.",
    aliases: ["bahasa c", "c language"],
  },
  {
    name: "Bahasa Pemrograman JavaScript",
    creatorOrFounder: "Brendan Eich",
    year: 1995,
    category: "programming",
    details: "Bahasa pemrograman web yang diciptakan oleh Brendan Eich hanya dalam 10 hari di Netscape pada 1995.",
    aliases: ["javascript", "js"],
  },
  {
    name: "Apple Inc.",
    creatorOrFounder: "Steve Jobs, Steve Wozniak, Ronald Wayne",
    year: 1976,
    category: "perusahaan",
    details: "Perusahaan teknologi multinasional pencipta komputer Mac, iPhone, dan iPad yang didirikan pada 1976.",
    aliases: ["apple"],
  },
  {
    name: "Microsoft",
    creatorOrFounder: "Bill Gates dan Paul Allen",
    year: 1975,
    category: "perusahaan",
    details: "Perusahaan perangkat lunak raksasa pencipta sistem operasi Windows dan Microsoft Office yang didirikan pada 1975.",
  },
  {
    name: "Google",
    creatorOrFounder: "Larry Page dan Sergey Brin",
    year: 1998,
    category: "perusahaan",
    details: "Mesin pencari terkemuka di dunia yang didirikan oleh dua mahasiswa doktoral Universitas Stanford pada 1998.",
  },
  {
    name: "Facebook (Meta)",
    creatorOrFounder: "Mark Zuckerberg",
    year: 2004,
    category: "perusahaan",
    details: "Platform media sosial terbesar di dunia yang dirintis oleh Mark Zuckerberg di kampus Universitas Harvard.",
    aliases: ["meta", "facebook"],
  },
  {
    name: "Bapak Komputer",
    creatorOrFounder: "Charles Babbage",
    category: "tokoh",
    details: "Charles Babbage dikenal sebagai Bapak Komputer karena merancang Mesin Diferensial dan Analytical Engine abad ke-19.",
    aliases: ["bapak komputer dunia"],
  },
  {
    name: "Bapak Komputer Modern & AI",
    creatorOrFounder: "Alan Turing",
    category: "tokoh",
    details: "Alan Turing meletakkan dasar konsep komputasi teoretis (Mesin Turing) dan memecahkan kode Enigma PD II.",
    aliases: ["bapak kecerdasan buatan", "alan turing"],
  },
];

// ============================================================================
// 6. CHRONOLOGICAL REASONING (Sejarah Indonesia & Dunia)
// ============================================================================
export interface HistoricalEvent {
  name: string;
  year: number;
  month?: number;
  day?: number;
  formattedDate: string;
  significance: string;
  aliases?: string[];
}

export const TIMELINE_EVENTS: HistoricalEvent[] = [
  {
    name: "Lahirnya Boedi Oetomo (Hari Kebangkitan Nasional)",
    year: 1908,
    month: 5,
    day: 20,
    formattedDate: "20 Mei 1908",
    significance: "Awal pergerakan nasional modern Indonesia dipelopori Dr. Soetomo dan dr. Wahidin Soedirohoesodo.",
    aliases: ["boedi oetomo", "budi utomo", "kebangkitan nasional"],
  },
  {
    name: "Perang Dunia I",
    year: 1914,
    formattedDate: "1914 - 1918",
    significance: "Perang global yang dipicu oleh pembunuhan Putra Mahkota Franz Ferdinand di Sarajevo.",
    aliases: ["pd 1", "pd i", "perang dunia 1", "perang dunia pertama"],
  },
  {
    name: "Kongres Pemuda II (Ikrar Sumpah Pemuda)",
    year: 1928,
    month: 10,
    day: 28,
    formattedDate: "28 Oktober 1928",
    significance: "Ikrar satu nusa, satu bangsa, dan satu bahasa Indonesia di Batavia.",
    aliases: ["sumpah pemuda", "kongres pemuda 2"],
  },
  {
    name: "Perang Dunia II",
    year: 1939,
    formattedDate: "1939 - 1945",
    significance: "Perang dunia antara Blok Sekutu dan Blok Poros (Jerman, Italia, Jepang).",
    aliases: ["pd 2", "pd ii", "perang dunia 2", "perang dunia kedua"],
  },
  {
    name: "Sidang BPUPKI & Lahirnya Pancasila",
    year: 1945,
    month: 6,
    day: 1,
    formattedDate: "1 Juni 1945",
    significance: "Pidato Bung Karno mencetuskan lima dasar negara (Pancasila).",
    aliases: ["sidang bpupki", "hari lahir pancasila", "lahir pancasila"],
  },
  {
    name: "Bom Atom Hiroshima",
    year: 1945,
    month: 8,
    day: 6,
    formattedDate: "6 Agustus 1945",
    significance: "Bom atom uranium Little Boy dijatuhkan Sekutu di Hiroshima Jepang.",
    aliases: ["bom atom hiroshima", "bom hiroshima"],
  },
  {
    name: "Bom Atom Nagasaki",
    year: 1945,
    month: 8,
    day: 9,
    formattedDate: "9 Agustus 1945",
    significance: "Bom atom plutonium Fat Man dijatuhkan Sekutu di Nagasaki Jepang.",
    aliases: ["bom atom nagasaki", "bom nagasaki"],
  },
  {
    name: "Peristiwa Rengasdengklok",
    year: 1945,
    month: 8,
    day: 16,
    formattedDate: "16 Agustus 1945",
    significance: "Penculikan Soekarno-Hatta oleh golongan pemuda (Sukarni, Chaerul Saleh, dll) untuk mendesak proklamasi.",
    aliases: ["rengasdengklok"],
  },
  {
    name: "Proklamasi Kemerdekaan Republik Indonesia",
    year: 1945,
    month: 8,
    day: 17,
    formattedDate: "17 Agustus 1945",
    significance: "Pembacaan teks Proklamasi Kemerdekaan oleh Ir. Soekarno didampingi Mohammad Hatta di Jl. Pegangsaan Timur 56 Jakarta.",
    aliases: ["proklamasi kemerdekaan", "proklamasi ri", "kemerdekaan indonesia", "proklamasi 1945", "proklamasi"],
  },
  {
    name: "Pertempuran Surabaya (Hari Pahlawan)",
    year: 1945,
    month: 11,
    day: 10,
    formattedDate: "10 November 1945",
    significance: "Pertempuran dahsyat arek-arek Suroboyo melawan tentara Inggris AFNEI dipimpin Bung Tomo.",
    aliases: ["pertempuran surabaya", "hari pahlawan"],
  },
  {
    name: "Bandung Lautan Api",
    year: 1946,
    month: 3,
    day: 24,
    formattedDate: "24 Maret 1946",
    significance: "Pembumihangusan kota Bandung selatan oleh pejuang TRI agar tidak dimanfaatkan Sekutu/NICA.",
    aliases: ["bandung lautan api"],
  },
  {
    name: "Perjanjian Linggarjati",
    year: 1946,
    month: 11,
    formattedDate: "November 1946",
    significance: "Perundingan RI-Belanda di Kuningan Jawa Barat.",
    aliases: ["perundingan linggarjati"],
  },
  {
    name: "Perjanjian Renville",
    year: 1948,
    month: 1,
    formattedDate: "17 Januari 1948",
    significance: "Perundingan di atas kapal perang USS Renville antara RI dan Belanda.",
    aliases: ["perjanjian renville"],
  },
  {
    name: "Konferensi Meja Bundar (KMB)",
    year: 1949,
    month: 12,
    day: 27,
    formattedDate: "27 Desember 1949",
    significance: "Belanda secara resmi mengakui kedaulatan Republik Indonesia Serikat (RIS) di Den Haag.",
    aliases: ["kmb", "konferensi meja bundar"],
  },
  {
    name: "Konferensi Asia Afrika (KAA) di Bandung",
    year: 1955,
    month: 4,
    day: 18,
    formattedDate: "18-24 April 1955",
    significance: "Konferensi bangsa-bangsa Asia dan Afrika di Gedung Merdeka Bandung melahirkan Dasasila Bandung dan Gerakan Non-Blok.",
    aliases: ["kaa bandung", "konferensi asia afrika"],
  },
  {
    name: "Dekrit Presiden 5 Juli 1959",
    year: 1959,
    month: 7,
    day: 5,
    formattedDate: "5 Juli 1959",
    significance: "Dekrit Presiden Soekarno membubarkan Konstituante dan kembali ke UUD 1945.",
    aliases: ["dekrit presiden 1959", "dekrit presiden"],
  },
  {
    name: "Peristiwa G30S/PKI",
    year: 1965,
    month: 9,
    day: 30,
    formattedDate: "30 September 1965",
    significance: "Penculikan dan gugurnya 6 jenderal dan 1 perwira TNI AD (Pahlawan Revolusi) di Lubang Buaya.",
    aliases: ["g30s", "g30s pki", "gerakan 30 september"],
  },
  {
    name: "Supersemar (Surat Perintah Sebelas Maret)",
    year: 1966,
    month: 3,
    day: 11,
    formattedDate: "11 Maret 1966",
    significance: "Surat perintah dari Presiden Soekarno kepada Letjen Soeharto penanda awal Orde Baru.",
    aliases: ["supersemar"],
  },
];

// ============================================================================
// 7. KNOWLEDGE GRAPH RESOLVER & MULTI-HOP REASONER
// ============================================================================

/**
 * Normalizes user question text for precise semantic and fuzzy matching.
 */
export function normalizeQuery(raw: string): string {
  if (!raw) return "";
  let text = raw.toLowerCase().trim();
  // Remove punctuation except essential chars
  text = text.replace(/[?.,!":;()\[\]{}'’`]/g, " ");
  // Collapse whitespace
  text = text.replace(/\s+/g, " ").trim();
  return text;
}

/**
 * Checks chronological comparison question: "Mana yang terjadi lebih dahulu: X atau Y?"
 */
export function solveChronologicalComparison(question: string, options: Record<string, string> = {}): KnowledgeQueryResult | null {
  const norm = normalizeQuery(question);
  if (
    !norm.includes("dahulu") &&
    !norm.includes("terlebih dahulu") &&
    !norm.includes("lebih dulu") &&
    !norm.includes("lebih awal") &&
    !norm.includes("terjadi lebih dulu")
  ) {
    return null;
  }

  // Find all events mentioned in the query
  const foundEvents: Array<{ event: HistoricalEvent; index: number }> = [];
  for (const ev of TIMELINE_EVENTS) {
    const keys = [ev.name.toLowerCase(), ...(ev.aliases || []).map((a) => a.toLowerCase())];
    for (const k of keys) {
      const idx = norm.indexOf(k);
      if (idx !== -1) {
        // avoid duplicates
        if (!foundEvents.some((fe) => fe.event.name === ev.name)) {
          foundEvents.push({ event: ev, index: idx });
        }
        break;
      }
    }
  }

  if (foundEvents.length >= 2) {
    // Sort by timeline year, month, and day
    foundEvents.sort((a, b) => {
      if (a.event.year !== b.event.year) return a.event.year - b.event.year;
      if ((a.event.month || 0) !== (b.event.month || 0)) {
        return (a.event.month || 0) - (b.event.month || 0);
      }
      return (a.event.day || 0) - (b.event.day || 0);
    });

    const earlier = foundEvents[0].event;
    const later = foundEvents[1].event;

    let ans = earlier.name;
    // If the question explicitly asked using a short alias (e.g. "Rengasdengklok" instead of "Peristiwa Rengasdengklok")
    if (earlier.aliases && earlier.aliases.length > 0) {
      for (const al of earlier.aliases) {
        if (norm.includes(al.toLowerCase())) {
          ans = al.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
          break;
        }
      }
    }

    // Match with multiple choice options if present
    for (const [optKey, optVal] of Object.entries(options)) {
      const optNorm = normalizeQuery(optVal);
      if (
        optNorm.includes(normalizeQuery(earlier.name)) ||
        earlier.aliases?.some((al) => optNorm.includes(al.toLowerCase()))
      ) {
        ans = `${optKey}. ${optVal}`;
        break;
      }
    }

    return {
      answer: ans,
      category: "SEJARAH",
      confidence: 0.98,
      explanation: `${earlier.name} (${earlier.formattedDate}) terjadi lebih dahulu dibandingkan ${later.name} (${later.formattedDate}).`,
      matchedVia: "chronological_comparator",
    };
  }

  return null;
}

/**
 * Solves Food & Culinary questions (two-way & multi-hop):
 * "Makanan khas Palembang?" -> Pempek
 * "Bahan utama pempek?" -> Ikan tenggiri dan tepung sagu
 * "Makanan dari Minangkabau?" -> Rendang
 * "Minuman khas Jawa Barat?" -> Bajigur / Bandrek
 */
export function solveCulinaryQuery(norm: string, rawQuestion: string, options: Record<string, string> = {}): KnowledgeQueryResult | null {
  // Guard against biology, anatomical, digestive, or medical science questions
  const isBiologyOrAnatomy =
    norm.includes("pencernaan") ||
    norm.includes("organ") ||
    norm.includes("saluran") ||
    norm.includes("enzim") ||
    norm.includes("reabsorpsi") ||
    norm.includes("penyerapan") ||
    norm.includes("feses") ||
    norm.includes("lambung") ||
    norm.includes("usus") ||
    norm.includes("pankreas") ||
    norm.includes("anatomi") ||
    norm.includes("fisiologi") ||
    norm.includes("nutrisi sel");

  if (isBiologyOrAnatomy) return null;

  const isFoodQuestion =
    norm.includes("makanan") ||
    norm.includes("kuliner") ||
    norm.includes("masakan") ||
    norm.includes("minuman") ||
    norm.includes("kue") ||
    norm.includes("jajanan") ||
    norm.includes("bahan utama") ||
    norm.includes("terbuat dari") ||
    norm.includes("bahan dasar") ||
    norm.includes("cuko") ||
    norm.includes("pempek") ||
    norm.includes("rendang") ||
    norm.includes("gudeg") ||
    norm.includes("rawon") ||
    norm.includes("nasi ") ||
    norm.startsWith("nasi") ||
    norm.includes("soto") ||
    norm.includes("sate");

  if (!isFoodQuestion) return null;

  // 1. Query asks about ingredients ("Bahan utama pempek?", "Bahan dasar pempek?", "Pempek terbuat dari apa?")
  for (const item of CULINARY_DB) {
    const names = [item.name.toLowerCase(), ...(item.aliases || []).map((a) => a.toLowerCase())];
    const itemMatched = names.some((nm) => {
      const escaped = nm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, "i").test(norm);
    });
    if (itemMatched) {
      if (
        norm.includes("bahan utama") ||
        norm.includes("bahan dasar") ||
        norm.includes("terbuat dari") ||
        norm.includes("bahan baku") ||
        norm.includes("komposisi")
      ) {
        const primaryIng = item.mainIngredients.slice(0, 2).join(" dan ");
        let ans = primaryIng;
        // Check options
        for (const [optKey, optVal] of Object.entries(options)) {
          const optNorm = normalizeQuery(optVal);
          if (
            optNorm.includes("ikan") ||
            optNorm.includes("sagu") ||
            optNorm.includes("tapioka") ||
            optNorm.includes("daging") ||
            optNorm.includes("nangka")
          ) {
            ans = `${optKey}. ${optVal}`;
            break;
          }
        }
        return {
          answer: ans,
          category: "KULINER",
          confidence: 0.98,
          explanation: `Bahan utama pembuatan ${item.name} khas ${item.origin} adalah ${item.mainIngredients.join(", ")}.`,
          matchedVia: "culinary_ingredient_lookup",
        };
      }

      // Query asks origin of food: "Pempek berasal dari daerah mana?", "Asal daerah rendang?", "Nasi ulam makanan khas dari mana?"
      if (
        norm.includes("berasal dari") ||
        norm.includes("asal daerah") ||
        norm.includes("daerah asal") ||
        norm.includes("dari mana") ||
        norm.includes("provinsi") ||
        norm.includes("khas") ||
        norm.includes("dari daerah")
      ) {
        let ans = item.origin;
        for (const [optKey, optVal] of Object.entries(options)) {
          const optNorm = normalizeQuery(optVal);
          if (optNorm.includes(item.origin.toLowerCase()) || (item.region && optNorm.includes(item.region.toLowerCase()))) {
            ans = `${optKey}. ${optVal}`;
            break;
          }
        }
        return {
          answer: ans,
          category: "KULINER",
          confidence: 0.98,
          explanation: `${item.name} merupakan kuliner khas tradisional dari ${item.origin}, ${item.region || item.country}.`,
          matchedVia: "culinary_origin_lookup",
        };
      }
    }
  }

  // 2. Query asks food by origin: "Makanan khas Palembang?", "Makanan dari Minangkabau?", "Minuman khas Jawa Barat?"
  const isFoodByOriginInquiry =
    norm.includes("khas") ||
    norm.includes("tradisional") ||
    norm.includes("asal daerah") ||
    norm.includes("daerah asal") ||
    norm.includes("oleh-oleh") ||
    norm.includes("kuliner");

  if (!isFoodByOriginInquiry) return null;

  for (const item of CULINARY_DB) {
    const originLower = item.origin.toLowerCase();
    const regionLower = (item.region || "").toLowerCase();

    // Check with word boundary to avoid substring false positives (e.g. "kembali" matching "bali")
    const matchWord = (word: string) => {
      if (!word || word.length < 3) return false;
      const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, "i").test(norm);
    };

    const isMatchOrigin = matchWord(originLower) || (regionLower && matchWord(regionLower));

    if (isMatchOrigin) {
      // Check drink vs food
      if (norm.includes("minuman") && item.type === "minuman") {
        let ans = item.name;
        for (const [optKey, optVal] of Object.entries(options)) {
          if (normalizeQuery(optVal).includes(item.name.toLowerCase())) {
            ans = `${optKey}. ${optVal}`;
            break;
          }
        }
        return {
          answer: ans,
          category: "KULINER",
          confidence: 0.98,
          explanation: `${item.name} adalah minuman tradisional khas ${item.origin} (${item.region}). ${item.description}`,
          matchedVia: "culinary_region_drink_lookup",
        };
      }

      if (!norm.includes("minuman") && item.type !== "minuman") {
        let ans = item.name;
        for (const [optKey, optVal] of Object.entries(options)) {
          if (normalizeQuery(optVal).includes(item.name.toLowerCase())) {
            ans = `${optKey}. ${optVal}`;
            break;
          }
        }
        return {
          answer: ans,
          category: "KULINER",
          confidence: 0.98,
          explanation: `${item.name} adalah makanan khas tradisional dari ${item.origin} (${item.region || item.country}). ${item.description}`,
          matchedVia: "culinary_region_food_lookup",
        };
      }
    }
  }

  return null;
}

/**
 * Solves Music, Instruments & Songs (Multi-hop & Clues):
 * "Alat musik Jawa Barat yang digoyangkan?" -> Angklung
 * "Sasando berasal dari mana?" -> Pulau Rote, Nusa Tenggara Timur (NTT)
 * "Pencipta lagu Indonesia Raya?" -> W.R. Supratman
 */
export function solveMusicQuery(norm: string, rawQuestion: string, options: Record<string, string> = {}): KnowledgeQueryResult | null {
  // 1. Clue: "Alat musik Jawa Barat yang digoyangkan?"
  if (
    (norm.includes("alat musik") || norm.includes("musik")) &&
    (norm.includes("digoyang") || norm.includes("goyang") || norm.includes("bambu")) &&
    (norm.includes("jawa barat") || norm.includes("sunda"))
  ) {
    let ans = "Angklung";
    for (const [optKey, optVal] of Object.entries(options)) {
      if (normalizeQuery(optVal).includes("angklung")) {
        ans = `${optKey}. ${optVal}`;
        break;
      }
    }
    return {
      answer: ans,
      category: "MUSIK",
      confidence: 0.99,
      explanation: "Angklung adalah alat musik tradisional berbahan bambu khas masyarakat Sunda (Jawa Barat) yang dibunyikan dengan cara digoyangkan.",
      matchedVia: "music_clue_angklung",
    };
  }

  // 1b. Clue: "Alat musik petik ... Pulau Rote / Nusa Tenggara Timur / daun lontar" -> Sasando
  if (
    (norm.includes("alat musik") || norm.includes("musik")) &&
    (norm.includes("daun lontar") || norm.includes("rote") || norm.includes("nusa tenggara timur") || norm.includes("ntt")) &&
    (norm.includes("petik") || norm.includes("dawai") || norm.includes("senar") || norm.includes("lontar"))
  ) {
    let ans = "Sasando";
    for (const [optKey, optVal] of Object.entries(options)) {
      if (normalizeQuery(optVal).includes("sasando")) {
        ans = `${optKey}. ${optVal}`;
        break;
      }
    }
    return {
      answer: ans,
      category: "MUSIK",
      confidence: 0.99,
      explanation: "Sasando adalah alat musik petik dawai tradisional asal Pulau Rote, Nusa Tenggara Timur (NTT) yang terbuat dari daun lontar.",
      matchedVia: "music_clue_sasando",
    };
  }

  // 2. Instrument lookups
  for (const item of MUSIC_DB) {
    const itemNames = [item.name.toLowerCase(), ...(item.aliases || []).map((a) => a.toLowerCase())];
    const matchItem = itemNames.some((n) => norm.includes(n));

    if (matchItem) {
      // Asking creator / origin / region of instrument
      if (norm.includes("asal") || norm.includes("dari mana") || norm.includes("provinsi") || norm.includes("daerah")) {
        let ans = item.originRegion || item.originCountry || "Indonesia";
        for (const [optKey, optVal] of Object.entries(options)) {
          if (ans && normalizeQuery(optVal).includes(normalizeQuery(ans))) {
            ans = `${optKey}. ${optVal}`;
            break;
          }
        }
        return {
          answer: ans,
          category: "MUSIK",
          confidence: 0.98,
          explanation: `${item.name} berasal dari ${item.originRegion || item.originCountry}. ${item.details}`,
          matchedVia: "music_origin_lookup",
        };
      }

      // Asking creator / composer
      if (
        norm.includes("pencipta") ||
        norm.includes("diciptakan") ||
        norm.includes("pengarang") ||
        norm.includes("siapa yang menciptakan")
      ) {
        let ans = item.creatorOrArtist;
        for (const [optKey, optVal] of Object.entries(options)) {
          if (normalizeQuery(optVal).includes(normalizeQuery(item.creatorOrArtist.split(" ")[0]))) {
            ans = `${optKey}. ${optVal}`;
            break;
          }
        }
        return {
          answer: ans,
          category: "MUSIK",
          confidence: 0.99,
          explanation: `Lagu / karya '${item.name}' diciptakan oleh ${item.creatorOrArtist}. ${item.details}`,
          matchedVia: "music_creator_lookup",
        };
      }
    }
  }

  // 3. Asking song by title / clue
  if (norm.includes("lagu kebangsaan") || norm.includes("lagu nasional")) {
    if (norm.includes("indonesia raya") && (norm.includes("pencipta") || norm.includes("ciptaan"))) {
      return {
        answer: "W. R. Supratman",
        category: "MUSIK",
        confidence: 1.0,
        explanation: "Lagu kebangsaan Indonesia Raya diciptakan oleh Wage Rudolf Supratman (W. R. Supratman).",
        matchedVia: "music_indonesia_raya",
      };
    }
  }

  return null;
}

/**
 * Solves Culture, Dance, Traditional House, Weapons
 * "Tari Saman berasal dari mana?" -> Aceh
 * "Rumah Gadang adalah rumah adat dari?" -> Sumatera Barat (Minangkabau)
 * "Senjata tradisional Jawa Barat?" -> Kujang
 */
const KNOWN_SUKU = [
  "Gayo", "Minangkabau", "Sunda", "Batak", "Dayak", "Bugis", "Makassar", "Dani",
  "Tengger", "Toraja", "Betawi", "Madura", "Bali", "Jawa", "Aceh", "Melayu",
  "Banjar", "Sasak", "Minahasa", "Gorontalo", "Banten", "Baduy", "Asmat",
  "Dani", "Lani", "Mee", "Amungme", "Korowai", "Dayak", "Iban", "Kenyah",
  "Ngaju", "Maanyan", "Kutai", "Pasir", "Tidung", "Bulungan", "Berau",
];

/** Extract the ethnic group ("Suku Gayo") from a culture region/description. */
export function extractCultureSuku(region: string, description = ""): string | null {
  const paren = region.match(/\(([^)]+)\)/)?.[1]?.trim() || "";
  const parenSuku = paren.match(/^suku\s+(.+)$/i)?.[1]?.trim();
  if (parenSuku) return `Suku ${parenSuku.replace(/\s+gunung\s+.*$/i, "").trim()}`;
  for (const suku of KNOWN_SUKU) {
    const re = new RegExp(`\\b${suku}\\b`, "i");
    if (re.test(paren)) return `Suku ${suku}`;
  }
  const descSuku = description.match(/\bsuku\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/)?.[1]?.trim();
  if (descSuku && KNOWN_SUKU.some((s) => s.toLowerCase() === descSuku.toLowerCase())) {
    return `Suku ${descSuku}`;
  }
  return null;
}

export function solveCultureQuery(norm: string, rawQuestion: string, options: Record<string, string> = {}): KnowledgeQueryResult | null {
  for (const item of CULTURE_DB) {
    const itemNames = [item.name.toLowerCase(), ...(item.aliases || []).map((a) => a.toLowerCase())];
    const matchItem = itemNames.some((n) => norm.includes(n));

    if (matchItem) {
      // Target-aware: "berasal dari suku apa" asks for the ethnic group, not
      // the province/region. Answer the suku when known; otherwise escalate
      // (return null via fallthrough) instead of answering the region.
      if (/\bsuku\b/.test(norm)) {
        const suku = extractCultureSuku(item.region, item.description);
        if (suku) {
          return {
            answer: suku,
            category: "BUDAYA",
            confidence: 0.98,
            explanation: `${item.name} adalah ${item.type} tradisional ${suku} dari ${item.region}. ${item.description}`,
            matchedVia: "culture_item_suku",
          };
        }
        continue;
      }
      if (
        norm.includes("berasal") ||
        norm.includes("asal") ||
        norm.includes("daerah") ||
        norm.includes("provinsi") ||
        norm.includes("dari mana")
      ) {
        let ans = item.region;
        for (const [optKey, optVal] of Object.entries(options)) {
          if (normalizeQuery(optVal).includes(normalizeQuery(item.region.split(" ")[0]))) {
            ans = `${optKey}. ${optVal}`;
            break;
          }
        }
        return {
          answer: ans,
          category: "BUDAYA",
          confidence: 0.98,
          explanation: `${item.name} adalah ${item.type} tradisional khas dari ${item.region}. ${item.description}`,
          matchedVia: "culture_item_origin",
        };
      }
    }
  }

  // Reverse: "Rumah adat Sumatera Barat?" -> Rumah Gadang
  if (norm.includes("rumah adat") || norm.includes("rumah tradisional")) {
    let bestItem: (typeof CULTURE_DB)[number] | null = null;
    let maxMatchLen = 0;

    for (const item of CULTURE_DB) {
      if (item.type === "rumah adat") {
        const regClean = item.region.replace(/\(.*?\)/g, "");
        const parts = [
          ...regClean.split(/[\/,]|\bdan\b/).map((p) => normalizeQuery(p)).filter(Boolean),
          ...((item.region.match(/\((.*?)\)/g) || []).map((p) => normalizeQuery(p.replace(/[()]/g, "")))).filter(Boolean),
        ];
        for (const part of parts) {
          if (part.length >= 3 && norm.includes(part) && part.length > maxMatchLen) {
            maxMatchLen = part.length;
            bestItem = item;
          }
        }
      }
    }

    if (bestItem) {
      let ans = bestItem.name;
      for (const [optKey, optVal] of Object.entries(options)) {
        if (normalizeQuery(optVal).includes(normalizeQuery(bestItem.name))) {
          ans = `${optKey}. ${optVal}`;
          break;
        }
      }
      return {
        answer: ans,
        category: "BUDAYA",
        confidence: 0.98,
        explanation: `Rumah adat tradisional khas daerah ${bestItem.region} adalah ${bestItem.name}. ${bestItem.description}`,
        matchedVia: "culture_reverse_house",
      };
    }
  }

  // Reverse: "Senjata tradisional Jawa Barat?" -> Kujang
  if (norm.includes("senjata tradisional") || norm.includes("senjata khas")) {
    let bestItem: (typeof CULTURE_DB)[number] | null = null;
    let maxMatchLen = 0;

    for (const item of CULTURE_DB) {
      if (item.type === "senjata") {
        const regClean = item.region.replace(/\(.*?\)/g, "");
        const parts = [
          ...regClean.split(/[\/,]|\bdan\b/).map((p) => normalizeQuery(p)).filter(Boolean),
          ...((item.region.match(/\((.*?)\)/g) || []).map((p) => normalizeQuery(p.replace(/[()]/g, "")))).filter(Boolean),
        ];
        for (const part of parts) {
          if (part.length >= 3 && norm.includes(part) && part.length > maxMatchLen) {
            maxMatchLen = part.length;
            bestItem = item;
          }
        }
      }
    }

    if (bestItem) {
      let ans = bestItem.name;
      for (const [optKey, optVal] of Object.entries(options)) {
        if (normalizeQuery(optVal).includes(normalizeQuery(bestItem.name))) {
          ans = `${optKey}. ${optVal}`;
          break;
        }
      }
      return {
        answer: ans,
        category: "BUDAYA",
        confidence: 0.98,
        explanation: `Senjata tradisional khas daerah ${bestItem.region} adalah ${bestItem.name}. ${bestItem.description}`,
        matchedVia: "culture_reverse_weapon",
      };
    }
  }

  return null;
}

/**
 * Solves Geography, City Nicknames, Country Nicknames (Two-way!):
 * "Kota Kembang?" -> Bandung
 * "Bandung?" / "Julukan kota Bandung?" -> Kota Kembang
 * "Negeri Matahari Terbit?" -> Jepang
 * "Mata uang Jepang?" -> Yen
 * "Ibu kota Australia?" -> Canberra
 * "Danau terbesar di Indonesia?" -> Danau Toba
 */
export function solveGeographyQuery(norm: string, rawQuestion: string, options: Record<string, string> = {}): KnowledgeQueryResult | null {
  // 1. Direct Nickname matching: "Kota Kembang?", "Siapa kota kembang?", "Kota apa yang dijuluki kota kembang?"
  const isWhyOrEntityNamedQuery = /\b(?:mengapa|kenapa|alasan|sebab|sejarah|latar\s+belakang|ibu\s*kota|mata\s+uang)\b/i.test(norm);
  if (!isWhyOrEntityNamedQuery) {
    for (const item of GEOGRAPHY_DB) {
      if (item.nicknames) {
        const itemNameNorm = normalizeQuery(item.name);
        if (norm.includes(itemNameNorm)) continue;
        for (const nick of item.nicknames) {
          const nickNorm = normalizeQuery(nick);
          const nickRe = new RegExp(`(?:^|[^a-z0-9])${nickNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i");
          // If question matches the nickname
          if (norm === nickNorm || nickRe.test(norm)) {
            let ans = item.name;
            for (const [optKey, optVal] of Object.entries(options)) {
              if (normalizeQuery(optVal).includes(normalizeQuery(item.name))) {
                ans = `${optKey}. ${optVal}`;
                break;
              }
            }
            return {
              answer: ans,
              category: "GEOGRAFI",
              confidence: 0.99,
              explanation: `'${nick}' adalah julukan populer untuk ${item.type} ${item.name}. ${item.notableFact || ""}`,
              matchedVia: "geography_nickname_to_city",
            };
          }
        }
      }
    }
  }

  // 2. Reverse Nickname matching: "Julukan kota Bandung?", "Bandung dijuluki sebagai kota apa?"
  for (const item of GEOGRAPHY_DB) {
    const itemNameNorm = normalizeQuery(item.name);
    if (norm.includes(itemNameNorm) && (norm.includes("julukan") || norm.includes("dikenal sebagai") || norm.includes("dijuluki"))) {
      if (item.nicknames && item.nicknames.length > 0) {
        const primaryNick = item.nicknames[0];
        let ans = primaryNick;
        for (const [optKey, optVal] of Object.entries(options)) {
          if (normalizeQuery(optVal).includes(normalizeQuery(primaryNick))) {
            ans = `${optKey}. ${optVal}`;
            break;
          }
        }
        return {
          answer: ans,
          category: "GEOGRAFI",
          confidence: 0.98,
          explanation: `${item.name} dijuluki sebagai '${item.nicknames.join(" / ")}'. ${item.notableFact || ""}`,
          matchedVia: "geography_city_to_nickname",
        };
      }
    }
  }

  // 3. Capital Cities: "Ibu kota Australia?", "Ibu kota negara Australia?"
  if (norm.includes("ibu kota") || norm.includes("ibukota")) {
    for (const item of GEOGRAPHY_DB) {
      if (item.type === "negara" && item.capitalCity) {
        if (norm.includes(normalizeQuery(item.name))) {
          let ans = item.capitalCity;
          for (const [optKey, optVal] of Object.entries(options)) {
            if (normalizeQuery(optVal).includes(normalizeQuery(item.capitalCity))) {
              ans = `${optKey}. ${optVal}`;
              break;
            }
          }
          return {
            answer: ans,
            category: "GEOGRAFI",
            confidence: 0.99,
            explanation: `Ibu kota dari negara ${item.name} adalah ${item.capitalCity}.`,
            matchedVia: "geography_capital_lookup",
          };
        }
      }
    }
  }

  // 4. Notable facts: Danau terbesar, Sungai terpanjang, Gunung tertinggi
  const hasOrdinal = /\b(?:ke-?\d+|kedua|ketiga|keempat|kelima)\b/i.test(norm);
  if ((norm.includes("danau terbesar") || norm.includes("danau terluas")) && !hasOrdinal) {
    if (norm.includes("indonesia") || norm.includes("sumatera")) {
      return {
        answer: "Danau Toba",
        category: "GEOGRAFI",
        confidence: 0.99,
        explanation: "Danau vulkanik kaldera terbesar di dunia dan danau terluas di Indonesia adalah Danau Toba di Sumatera Utara.",
        matchedVia: "geography_danau_toba",
      };
    }
  }
  if (norm.includes("sungai terpanjang") && !hasOrdinal) {
    if (norm.includes("dunia")) {
      return {
        answer: "Sungai Nil",
        category: "GEOGRAFI",
        confidence: 0.99,
        explanation: "Sungai terpanjang di dunia adalah Sungai Nil di benua Afrika (sekitar 6.650 km).",
        matchedVia: "geography_sungai_nil",
      };
    }
    if (/\b(?:pulau\s+)?jawa\b(?!\s+(?:tengah|barat|timur))/i.test(norm)) {
      return {
        answer: "Sungai Bengawan Solo",
        category: "GEOGRAFI",
        confidence: 0.99,
        explanation: "Sungai terpanjang di Pulau Jawa adalah Sungai Bengawan Solo.",
        matchedVia: "geography_bengawan_solo",
      };
    }
    if (
      (norm.includes("indonesia") && !/\b(?:jawa|sumatera|sumatra|sulawesi|papua)\b/i.test(norm)) ||
      /\bkalimantan\b(?!\s+(?:timur|selatan|tengah|utara))/i.test(norm)
    ) {
      return {
        answer: "Sungai Kapuas",
        category: "GEOGRAFI",
        confidence: 0.99,
        explanation: "Sungai terpanjang di Indonesia adalah Sungai Kapuas di Kalimantan Barat (sekitar 1.143 km).",
        matchedVia: "geography_sungai_kapuas",
      };
    }
  }
  if (
    (norm.includes("puncak tertinggi") || norm.includes("gunung tertinggi")) &&
    !hasOrdinal &&
    !/\b(?:berapi|api|aktif)\b/i.test(norm)
  ) {
    if (norm.includes("dunia") || norm.includes("bumi")) {
      return {
        answer: "Gunung Everest",
        category: "GEOGRAFI",
        confidence: 0.99,
        explanation: "Gunung dan titik tertinggi di dunia adalah Gunung Everest di Pegunungan Himalaya (8.848,86 meter dpl).",
        matchedVia: "geography_everest",
      };
    }
    if (/\b(?:pulau\s+)?jawa\b(?!\s+(?:tengah|barat|timur))/i.test(norm)) {
      return {
        answer: "Gunung Semeru (Mahameru)",
        category: "GEOGRAFI",
        confidence: 0.99,
        explanation: "Gunung tertinggi di Pulau Jawa adalah Gunung Semeru di Jawa Timur dengan puncak Mahameru (3.676 meter dpl).",
        matchedVia: "geography_semeru",
      };
    }
    if ((norm.includes("indonesia") || norm.includes("papua")) && !/\b(?:jawa|sumatera|sumatra|sulawesi|kalimantan|bali|lombok)\b/i.test(norm)) {
      return {
        answer: "Puncak Jaya (Carstensz Pyramid)",
        category: "GEOGRAFI",
        confidence: 0.99,
        explanation: "Puncak tertinggi di Indonesia adalah Puncak Jaya (Carstensz Pyramid) di Papua (4.884 meter dpl).",
        matchedVia: "geography_puncak_jaya",
      };
    }
  }

  return null;
}

/**
 * Solves Technology & Inventions:
 * "Penemu WWW?", "Siapakah penemu World Wide Web?", "Pencipta Linux?"
 */
export function solveTechnologyQuery(norm: string, rawQuestion: string, options: Record<string, string> = {}): KnowledgeQueryResult | null {
  for (const item of TECH_DB) {
    const names = [item.name.toLowerCase(), ...(item.aliases || []).map((a) => a.toLowerCase())];
    const matchName = names.some((nm) => norm.includes(nm));

    if (matchName) {
      if (
        norm.includes("penemu") ||
        norm.includes("ditemukan") ||
        norm.includes("pencipta") ||
        norm.includes("diciptakan") ||
        norm.includes("pendiri") ||
        norm.includes("siapa yang membuat")
      ) {
        let ans = item.creatorOrFounder;
        // If question specifies a co-founder ("bersama X", "selain X", "dengan X"), exclude that person
        if (norm.includes("bersama ") || norm.includes("selain ") || norm.includes("dampingi ")) {
          const founders = item.creatorOrFounder.split(/,|\bdan\b/).map((s) => s.trim()).filter(Boolean);
          const remaining = founders.filter((f) => {
            const fNorm = normalizeQuery(f);
            const fTokens = fNorm.split(/\s+/).filter((t) => t.length > 2);
            return !fTokens.every((tok) => norm.includes(tok));
          });
          if (remaining.length > 0 && remaining.length < founders.length) {
            ans = remaining.join(" dan ");
          }
        }
        for (const [optKey, optVal] of Object.entries(options)) {
          if (normalizeQuery(optVal).includes(normalizeQuery(ans.split(" ")[0]))) {
            ans = `${optKey}. ${optVal}`;
            break;
          }
        }
        return {
          answer: ans,
          category: "TEKNOLOGI",
          confidence: 0.99,
          explanation: `${item.name} diciptakan / ditemukan oleh ${item.creatorOrFounder}. ${item.details}`,
          matchedVia: "tech_creator_lookup",
        };
      }
    }
  }

  return null;
}

/**
 * Solves Astronomy & Science:
 * "Planet terbesar?", "Planet terkecil?", "Planet terdekat dari matahari?"
 */
export function solveScienceQuery(norm: string, rawQuestion: string, options: Record<string, string> = {}): KnowledgeQueryResult | null {
  const isNonStandardPlanetScope = /\b(?:luar\s+tata\s+surya|eksoplanet|exoplanet|satelit|cincin|ke-?[2-9]|kedua|ketiga|keempat|selain|setelah)\b/i.test(norm);

  // Planet terbesar
  if (
    !isNonStandardPlanetScope &&
    (norm.includes("planet terbesar") ||
      norm.includes("planet paling besar") ||
      norm.includes("ukuran terbesar") ||
      norm.includes("planet berukuran terbesar"))
  ) {
    let ans = "Jupiter";
    for (const [optKey, optVal] of Object.entries(options)) {
      if (normalizeQuery(optVal).includes("jupiter")) {
        ans = `${optKey}. ${optVal}`;
        break;
      }
    }
    return {
      answer: ans,
      category: "SAINS",
      confidence: 1.0,
      explanation: "Planet terbesar dalam tata surya kita adalah Jupiter, sebuah planet raksasa gas dengan massa lebih dari 300 kali massa Bumi.",
      matchedVia: "science_planet_terbesar",
    };
  }

  // Planet terkecil
  if (!isNonStandardPlanetScope && (norm.includes("planet terkecil") || norm.includes("planet paling kecil"))) {
    let ans = "Merkurius";
    for (const [optKey, optVal] of Object.entries(options)) {
      if (normalizeQuery(optVal).includes("merkurius")) {
        ans = `${optKey}. ${optVal}`;
        break;
      }
    }
    return {
      answer: ans,
      category: "SAINS",
      confidence: 1.0,
      explanation: "Planet terkecil sekaligus terdekat dengan Matahari di tata surya adalah Merkurius.",
      matchedVia: "science_planet_terkecil",
    };
  }

  // Planet terdekat
  if (!isNonStandardPlanetScope && (norm.includes("planet terdekat dari matahari") || norm.includes("planet terdekat dengan matahari"))) {
    return {
      answer: "Merkurius",
      category: "SAINS",
      confidence: 1.0,
      explanation: "Planet yang memiliki jarak paling dekat dengan Matahari adalah Merkurius.",
      matchedVia: "science_planet_terdekat",
    };
  }

  // Planet bercincin terbesar
  if (norm.includes("cincin terbesar") || norm.includes("planet bercincin indah")) {
    return {
      answer: "Saturnus",
      category: "SAINS",
      confidence: 1.0,
      explanation: "Saturnus terkenal dengan sistem cincin es dan batu yang paling besar dan megah di tata surya.",
      matchedVia: "science_saturnus",
    };
  }

  return null;
}
