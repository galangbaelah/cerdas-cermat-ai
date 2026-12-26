import type { MathResult } from "../localMath";
import { PROVINSI_IBUKOTA, NEGARA_INFO } from "./gkTables";
void PROVINSI_IBUKOTA; void NEGARA_INFO;


const CATEGORY_BANKS: Record<string, string[]> = {
  buah: ["mangga", "pisang", "apel", "jeruk", "semangka", "melon", "anggur", "nanas", "pepaya", "durian", "rambutan", "manggis", "salak", "alpukat", "pir", "stroberi", "leci", "kelengkeng", "jambu", "belimbing", "sawo", "duku", "sirsak", "markisa", "kiwi", "persik", "plum", "ceri", "kelapa", "lemon", "delima"],
  sayuran: ["wortel", "bayam", "kangkung", "brokoli", "kembang kol", "kubis", "sawi", "selada", "kentang", "ubi", "singkong", "labu", "terong", "buncis", "kacang panjang", "seledri", "daun bawang", "lobak", "bit", "asparagus", "pare", "oyong", "gambas"],
  mamalia: ["sapi", "kambing", "domba", "kuda", "kerbau", "kucing", "anjing", "kelinci", "tikus", "gajah", "singa", "harimau", "beruang", "rusa", "kijang", "monyet", "gorila", "orangutan", "paus", "lumba-lumba", "kelelawar", "kanguru", "koala", "panda", "zebra", "jerapah", "badak", "kuda nil", "unta", "serigala", "rubah", "landak", "babi", "musang", "tupai"],
  burung: ["ayam", "bebek", "angsa", "merpati", "elang", "gagak", "burung hantu", "penguin", "burung unta", "kasuari", "merak", "kakaktua", "kenari", "pipit", "walet", "bangau", "flamingo", "kiwi", "cendrawasih", "jalak", "kutilang", "perkutut"],
  ikan: ["lele", "nila", "mas", "gurame", "bandeng", "tuna", "salmon", "sarden", "makarel", "tongkol", "kakap", "kerapu", "hiu", "pari", "belut", "patin", "mujair", "teri", "kembung", "cakalang", "baronang", "bawel", "bawal"],
  logam: ["besi", "tembaga", "aluminium", "emas", "perak", "timah", "seng", "nikel", "baja", "kuningan", "perunggu", "platina", "titanium", "kromium", "mangan", "kobalt", "tungsten", "merkuri", "raksa", "litium", "natrium", "kalium", "kalsium", "magnesium"],
  warna: ["merah", "biru", "kuning", "hijau", "ungu", "jingga", "oranye", "cokelat", "hitam", "putih", "abu-abu", "merah muda", "pink", "toska", "krem", "emas", "perak", "nila", "violet", "magenta", "sian"],
  planet: ["merkurius", "venus", "bumi", "mars", "jupiter", "saturnus", "uranus", "neptunus"],
  reptil: ["ular", "buaya", "kadal", "komodo", "tokek", "cicak", "kura-kura", "penyu", "biawak", "bunglon", "iguana"],
  amfibi: ["katak", "kodok", "salamander"],
  "alat musik tiup": ["seruling", "suling", "trompet", "terompet", "klarinet", "saksofon", "harmonika", "recorder", "tuba", "trombon", "oboe", "fagot"],
  "alat musik petik": ["gitar", "kecapi", "harpa", "ukulele", "banjo", "mandolin", "sasando"],
  "alat musik gesek": ["biola", "viola", "cello", "kontrabas", "rebab"],
  "alat musik pukul": ["drum", "gendang", "kendang", "kolintang", "gong", "tamborin"],
  serangga: ["kupu-kupu", "lebah", "semut", "belalang", "nyamuk", "lalat", "kumbang", "capung", "jangkrik", "rayap", "kecoa", "ulat", "ngengat", "tawon", "kutu"],
};
// Non-category known items: classified so they can be the single outlier,
// without belonging to any asked category above.
const KNOWN_OTHER_ITEMS: Record<string, string> = {
  plastik: "bahan sintetis", kaca: "bahan", kayu: "bahan", kertas: "bahan",
  kain: "bahan", karet: "bahan", batu: "bahan", tanah: "bahan",
  bulan: "satelit alami", matahari: "bintang", bintang: "benda langit",
  komet: "benda langit", asteroid: "benda langit", meteor: "benda langit",
  meja: "perabot", kursi: "perabot", lemari: "perabot", pintu: "bangunan",
  mobil: "kendaraan", motor: "kendaraan", sepeda: "kendaraan", pesawat: "kendaraan",
  kapal: "kendaraan", kereta: "kendaraan", bus: "kendaraan", truk: "kendaraan",
  nasi: "makanan pokok", roti: "makanan", mie: "makanan", susu: "minuman",
  kopi: "minuman", teh: "minuman", gula: "bahan makanan", garam: "bahan makanan",
  mawar: "bunga", melati: "bunga", anggrek: "bunga", tulip: "bunga",
  senin: "hari", selasa: "hari", rabu: "hari", kamis: "hari", jumat: "hari",
  sabtu: "hari", minggu: "hari",
  januari: "bulan kalender", februari: "bulan kalender", maret: "bulan kalender",
  april: "bulan kalender", mei: "bulan kalender", juni: "bulan kalender",
  juli: "bulan kalender", agustus: "bulan kalender", september: "bulan kalender",
  oktober: "bulan kalender", november: "bulan kalender", desember: "bulan kalender",
};
// "hewan" is the union of the animal sub-banks.
CATEGORY_BANKS.hewan = [
  ...CATEGORY_BANKS.mamalia, ...CATEGORY_BANKS.burung, ...CATEGORY_BANKS.ikan,
  ...CATEGORY_BANKS.reptil, ...CATEGORY_BANKS.amfibi, ...CATEGORY_BANKS.serangga,
];
CATEGORY_BANKS["alat musik"] = [
  ...CATEGORY_BANKS["alat musik tiup"], ...CATEGORY_BANKS["alat musik petik"],
  ...CATEGORY_BANKS["alat musik gesek"], ...CATEGORY_BANKS["alat musik pukul"],
];

const ITEM_CATEGORIES = new Map<string, Set<string>>();
for (const [cat, items] of Object.entries(CATEGORY_BANKS)) {
  for (const item of items) {
    if (!ITEM_CATEGORIES.has(item)) ITEM_CATEGORIES.set(item, new Set());
    ITEM_CATEGORIES.get(item)!.add(cat);
  }
}
for (const item of Object.keys(KNOWN_OTHER_ITEMS)) {
  if (!ITEM_CATEGORIES.has(item)) ITEM_CATEGORIES.set(item, new Set());
}

// Indonesian/English country-name aliases -> NEGARA_INFO key. Options are
// classified by their canonical country; the displayed answer keeps the
// option's own spelling. Unknown names still escalate.
const COUNTRY_ALIASES: Record<string, string> = {
  ethiopia: "etiopia", chile: "chili", brazil: "brasil", egypt: "mesir",
  france: "prancis", perancis: "prancis", germany: "jerman", italy: "italia",
  spain: "spanyol", greece: "yunani", netherlands: "belanda", holland: "belanda",
  turkey: "turki", russia: "rusia", japan: "jepang", "south korea": "korea selatan",
  "north korea": "korea utara", philippines: "filipina", singapore: "singapura",
  "new zealand": "selandia baru", canada: "kanada", mexico: "meksiko",
  colombia: "kolombia", morocco: "maroko", algeria: "aljazair",
  madagascar: "madagaskar", "south africa": "afrika selatan",
  "saudi arabia": "arab saudi", iraq: "irak", jordan: "yordania",
  syria: "suriah", yemen: "yaman", "united arab emirates": "uni emirat arab",
  uae: "uni emirat arab", maldives: "maladewa", afghanistan: "afganistan",
  switzerland: "swiss", sweden: "swedia", norway: "norwegia",
  finland: "finlandia", poland: "polandia", belgium: "belgia",
  ireland: "irlandia", iceland: "islandia", hungary: "hongaria",
  czechia: "ceko", "czech republic": "ceko", ukraine: "ukraina",
  "papua new guinea": "papua nugini", "united kingdom": "britania raya",
  uk: "britania raya", england: "inggris", usa: "amerika serikat",
  "united states": "amerika serikat", amerika: "amerika serikat",
  cina: "tiongkok", kamboja: "kamboja",
};

const CONTINENT_ALIASES: Record<string, string> = {
  asia: "asia", eropa: "eropa", afrika: "afrika", australia: "australia",
  oseania: "oseania", "amerika utara": "amerika utara",
  "amerika selatan": "amerika selatan", amerika: "amerika",
};

function parseInlineOptions(rawList: string): string[] | null {
  const cleaned = rawList.replace(/\?\s*$/, "").trim();
  if (!cleaned) return null;
  const parts = cleaned
    .split(/\s*,\s*|\s+(?:atau|dan)\s+/i)
    .map((p) => p.trim().replace(/^(?:atau|dan)\s+/i, "").replace(/[?.!]+$/, "").trim())
    .filter((p) => p.length > 0);
  if (parts.length < 3 || parts.length > 6) return null;
  // Numeric options belong to the numeric MCQ solvers, not this one.
  if (parts.some((p) => /\d/.test(p))) return null;
  if (parts.some((p) => p.split(/\s+/).length > 4)) return null;
  return parts;
}

export function solveNegationMembership(text: string): MathResult | null {
  if (!text || typeof text !== "string") return null;
  const clean = text.toLowerCase().trim();

  // Structural shape: a membership question word + negation/affirmation +
  // category, with an inline option list (after ":" or in a "di antara"
  // clause). Anything looser escalates.
  const negated = /\b(?:bukan|tidak\s+termasuk|kecuali|selain)\b/.test(clean);
  const affirmed = /\b(?:merupakan|termasuk|adalah)\b/.test(clean);
  if (!negated && !affirmed) return null;
  if (!/\b(?:manakah|mana|yang|berikut|di\s+antara|dari)\b/.test(clean)) return null;

  // Option list: after the last colon, or "di antara A, B, C, dan D,".
  let options: string[] | null = null;
  const colonIdx = clean.lastIndexOf(":");
  if (colonIdx >= 0) options = parseInlineOptions(clean.slice(colonIdx + 1));
  if (!options) {
    const antara = clean.match(/\bdi\s+antara\s+(.+?)(?:,?\s*(?:manakah|mana|yang)\b|\?)/);
    if (antara) options = parseInlineOptions(antara[1]);
  }
  if (!options) return null;

  const head = colonIdx >= 0 ? clean.slice(0, colonIdx) : clean;

  // --- Country-by-continent membership ---
  // "negara di Afrika", "negara benua Afrika", and the adjectival form
  // "negara Afrika" (no preposition) are the same membership question.
  const continentMatch = head.match(
    /\bnegara(?:-negara)?\s+(?:(?:di|benua|dari)\s+)?(amerika\s+utara|amerika\s+selatan|asia|eropa|afrika|australia|oseania|amerika)\b/
  );
  if (continentMatch) {
    const target = CONTINENT_ALIASES[continentMatch[1]];
    const classified = options.map((opt) => {
      const info = NEGARA_INFO[COUNTRY_ALIASES[opt] || opt];
      if (!info) return null;
      const member = target === "amerika"
        ? info.benua.some((b) => b.startsWith("amerika"))
        : info.benua.includes(target);
      return { opt, member };
    });
    if (classified.some((c) => c === null)) return null; // unknown country -> escalate
    const wanted = classified.filter((c) => (negated ? !c!.member : c!.member));
    const others = classified.filter((c) => (negated ? c!.member : !c!.member));
    if (wanted.length !== 1 || others.length !== options.length - 1) return null;
    const answer = wanted[0]!.opt;
    const display = answer.replace(/\b\w/g, (ch) => ch.toUpperCase());
    return {
      answer: display,
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: negated
        ? `${display} bukan negara di ${target === "amerika" ? "Benua Amerika" : `Benua ${target.replace(/\b\w/g, (ch) => ch.toUpperCase())}`}; pilihan lainnya berada di benua tersebut.`
        : `${display} adalah negara di Benua ${target.replace(/\b\w/g, (ch) => ch.toUpperCase())}; pilihan lainnya tidak.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // --- General category membership ---
  const categoryNames = Object.keys(CATEGORY_BANKS).sort((a, b) => b.length - a.length);
  const catMatch = head.match(
    new RegExp(`\\b(?:bukan|tidak\\s+termasuk|kecuali|selain|merupakan|termasuk|adalah|kelompok|jenis|golongan)\\s+(?:merupakan\\s+|termasuk\\s+)?(?:kelompok\\s+|jenis\\s+|golongan\\s+)?(${categoryNames.join("|")})\\b`)
  );
  if (!catMatch) return null;
  const category = catMatch[1];

  const classified = options.map((opt) => {
    const cats = ITEM_CATEGORIES.get(opt);
    if (!cats) return null; // unknown item -> cannot certify -> escalate
    return { opt, member: cats.has(category) };
  });
  if (classified.some((c) => c === null)) return null;
  const wanted = classified.filter((c) => (negated ? !c!.member : c!.member));
  const others = classified.filter((c) => (negated ? c!.member : !c!.member));
  if (wanted.length !== 1 || others.length !== options.length - 1) return null;

  const answer = wanted[0]!.opt;
  const display = answer.charAt(0).toUpperCase() + answer.slice(1);
  return {
    answer: display,
    category: "PENGETAHUAN UMUM",
    confidence: 1,
    explanation: negated
      ? `${display} bukan ${category}; pilihan lainnya adalah ${category}.`
      : `${display} adalah ${category}; pilihan lainnya bukan ${category}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

