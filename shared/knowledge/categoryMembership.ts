/**
 * Keanggotaan kategori (buah, planet, mamalia, ...) dan eliminasi negasi pilihan
 * ganda berhuruf. Server memakai bank ini langsung; browser memuatnya lazy lewat
 * lazyClientBanks.ts agar bundle awal tidak bertambah.
 *
 * Negasi keanggotaan benua ("bukan negara di Afrika") sengaja tetap di server
 * (gkNegationMembership.ts): tabel NEGARA_INFO-nya sekitar 74 KB.
 */

import { isMetaOption } from "../metaOption";

export const CATEGORY_BANKS: Record<string, string[]> = {
  buah: ["mangga", "pisang", "apel", "jeruk", "semangka", "melon", "anggur", "nanas", "pepaya", "durian", "rambutan", "manggis", "salak", "alpukat", "pir", "stroberi", "leci", "kelengkeng", "jambu", "belimbing", "sawo", "duku", "sirsak", "markisa", "kiwi", "persik", "plum", "ceri", "kelapa", "lemon", "delima"],
  sayuran: ["wortel", "bayam", "kangkung", "brokoli", "kembang kol", "kubis", "sawi", "selada", "kentang", "ubi", "singkong", "labu", "terong", "buncis", "kacang panjang", "seledri", "daun bawang", "lobak", "bit", "asparagus", "pare", "oyong", "gambas"],
  mamalia: ["sapi", "kambing", "domba", "kuda", "kerbau", "kucing", "anjing", "kelinci", "tikus", "gajah", "singa", "harimau", "beruang", "rusa", "kijang", "monyet", "gorila", "orangutan", "paus", "lumba-lumba", "kelelawar", "kanguru", "koala", "panda", "zebra", "jerapah", "badak", "kuda nil", "unta", "serigala", "rubah", "landak", "babi", "musang", "tupai"],
  burung: ["ayam", "bebek", "angsa", "merpati", "elang", "gagak", "burung hantu", "penguin", "burung unta", "kasuari", "merak", "kakaktua", "kenari", "pipit", "walet", "bangau", "flamingo", "kiwi", "cendrawasih", "jalak", "kutilang", "perkutut"],
  ikan: ["lele", "nila", "mas", "gurame", "bandeng", "tuna", "salmon", "sarden", "makarel", "tongkol", "kakap", "kerapu", "hiu", "pari", "belut", "patin", "mujair", "teri", "kembung", "cakalang", "baronang", "bawal"],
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
  pluto: "planet katai", komet: "benda langit", asteroid: "benda langit", meteor: "benda langit",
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

export const ITEM_CATEGORIES = new Map<string, Set<string>>();
for (const [cat, items] of Object.entries(CATEGORY_BANKS)) {
  for (const item of items) {
    if (!ITEM_CATEGORIES.has(item)) ITEM_CATEGORIES.set(item, new Set());
    ITEM_CATEGORIES.get(item)!.add(cat);
  }
}
for (const item of Object.keys(KNOWN_OTHER_ITEMS)) {
  if (!ITEM_CATEGORIES.has(item)) ITEM_CATEGORIES.set(item, new Set());
}

/** Himpunan yang anggotanya lengkap: satu opsi di luar daftar pasti bukan anggota. */
const CLOSED_SETS: Record<string, ReadonlySet<string>> = {
  planet: new Set(CATEGORY_BANKS.planet),
  asean: new Set([
    "indonesia", "malaysia", "singapura", "thailand", "filipina", "brunei", "brunei darussalam",
    "vietnam", "laos", "myanmar", "burma", "kamboja", "timor leste", "timor-leste",
  ]),
};

const NEGATION = "(?:bukan|tidak\\s+termasuk|kecuali|selain)";
const CATEGORY_ALTERNATION = Object.keys(CATEGORY_BANKS).sort((a, b) => b.length - a.length).join("|");
const NEGATED_CATEGORY_RE = new RegExp(
  `\\b${NEGATION}\\s+(?:merupakan\\s+|termasuk\\s+)?(?:nama\\s+|kelompok\\s+|jenis\\s+|golongan\\s+|contoh\\s+|anggota\\s+)?` +
    `(?:(${CATEGORY_ALTERNATION})(?:\\s+(?:di|dalam)\\s+tata\\s+surya)?|(?:negara\\s+)?(?:anggota\\s+)?(asean))(?:\\s+(?:adalah|ialah|yaitu))?\\s*[?:.…]*\\s*$`
);

export interface NegatedCategoryHit {
  answer: string;
  explanation: string;
  category: "PENGETAHUAN UMUM";
}

/**
 * "Manakah yang bukan planet? A. Mars B. Bumi C. Pluto D. Venus" -> "C. Pluto".
 * Menjawab hanya bila tepat satu opsi terbukti di luar kategori dan sisanya
 * terbukti anggota; opsi yang tidak dikenal membuat solver abstain.
 */
export function solveLetteredCategoryNegation(
  stem: string,
  options: Readonly<Record<string, string>>
): NegatedCategoryHit | null {
  const entries = Object.entries(options);
  if (entries.length < 3 || entries.some(([, value]) => isMetaOption(value))) return null;
  const lower = (stem || "").toLowerCase().replace(/\s+/g, " ").trim();
  if ((lower.match(new RegExp(`\\b${NEGATION}\\b`, "g")) || []).length !== 1) return null;
  const match = lower.match(NEGATED_CATEGORY_RE);
  if (!match) return null;
  const category = match[1] ?? match[2]!;
  const closed = CLOSED_SETS[category];

  const isMember = (raw: string): boolean | null => {
    const item = raw.toLowerCase().replace(/[.?!\s]+$/, "").trim();
    if (closed) return closed.has(item);
    return ITEM_CATEGORIES.get(item)?.has(category) ?? null;
  };
  const membership = entries.map(([, value]) => isMember(value));
  if (membership.includes(null) || membership.filter((m) => m === false).length !== 1) return null;

  const [letter, value] = entries[membership.indexOf(false)];
  const label = category === "asean" ? "negara anggota ASEAN" : category;
  return {
    answer: `${letter}. ${value.trim()}`,
    explanation: `${value.trim()} bukan ${label}; pilihan lainnya adalah ${label}.`,
    category: "PENGETAHUAN UMUM",
  };
}
