/**
 * Large Shared Local Indonesian Riddle, Plesetan & Logic-Trick Bank (0 ms)
 * Location: src/utils/knowledge/riddleAndTrickBank.ts
 *
 * Pure TypeScript deterministic bank shared by:
 * - Browser 0 ms instant solver (`src/utils/instantClientSolver.ts`)
 * - Server deterministic riddle engine (`server/riddleEngine.ts`)
 *
 * Strictly protected against false positives on literal factual questions,
 * negations, and unrelated multi-sentence prompts.
 */

export type SharedRiddleClassification = 'RIDDLE' | 'WORDPLAY' | 'TRICK_QUESTION';

export interface RiddleBankEntry {
  id: string;
  categoryGroup:
    | 'KLASIK_PARADOKS'
    | 'JEBAKAN_LOGIKA'
    | 'BENDA_ALAM_TUBUH'
    | 'HEWAN_PLESETAN'
    | 'MAKANAN_BUAH_PLESETAN'
    | 'KATA_HURUF_KREATIF';
  classification: SharedRiddleClassification;
  sampleQuestion: string;
  patterns: RegExp[];
  answer: string;
  explanation: string;
}

export interface SharedRiddleHit {
  id: string;
  answer: string;
  explanation: string;
  category: 'TEBAK-TEBAKAN';
  classification: SharedRiddleClassification;
  categoryGroup: RiddleBankEntry['categoryGroup'];
}

const LITERAL_EXCLUSIONS: RegExp[] = [
  /(?:apa|apakah|sebutkan)?\s*ibu\s*kota\b/i,
  /(?:siapa|apakah)?\s*penemu\b/i,
  /(?:siapa|apakah)?\s*presiden\b/i,
  /(?:siapa|apakah)?\s*pencipta\b/i,
  /(?:siapa|apakah)?\s*pahlawan\b/i,
  /(?:berapa|apakah)?\s*hasil\b/i,
  /(?:apa|apakah)?\s*rumus\b/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*candi\s+buddha\b/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*gunung\s+tertinggi\b/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*planet\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*hewan\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*samudra\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*benua\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*sungai\s+ter/i,
  /^apakah\s+[\w\s]+terjadi\s+pada\b/i,
  /^what\s+is\s+the\s+capital\b/i,
  /^who\s+invented\b/i,
  /^who\s+is\s+the\s+president\b/i,
  /^who\s+won\b/i,
];

/**
 * Strips leading chat labels, trailing multiple-choice option blocks, and expands
 * common Discord Indonesian chat slang so regex matching stays compact and resilient.
 */
export function normalizeRiddleText(raw: string): string {
  let s = String(raw || '').trim();
  // Strip optional quiz tags like "[Tebak-tebakan]", "Soal:", "Tebak-tebakan:"
  s = s
    .replace(/^(?:\[(?:tebak-?tebakan|teka-?teki|quiz|soal)\]\s*)+/i, '')
    .replace(/^(?:tebak-?tebakan|teka-?teki|pertanyaan|soal)\s*[:\-]\s*/i, '')
    .trim();

  // Strip MCQ options block at end so riddle stems inside A/B/C/D still match cleanly
  s = s.replace(/\s+(?:A|a)[\.\)\:]\s+[\s\S]*$/, '').trim();

  // Normalize slang & shorthand while keeping words bounded
  return s
    .toLowerCase()
    .replace(/[’'`]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\byg\b/g, 'yang')
    .replace(/\btp\b/g, 'tapi')
    .replace(/\b(?:gk|gak|ga|nggak|ngga|kagak|tdk)\b/g, 'tidak')
    .replace(/\b(?:apaan)\b/g, 'apa')
    .replace(/\b(?:brp)\b/g, 'berapa')
    .replace(/\b(?:knp|knapa)\b/g, 'kenapa')
    .replace(/\b(?:gmn|gimana)\b/g, 'bagaimana')
    .replace(/\b(?:klo|kl|klu|kalo)\b/g, 'kalau')
    .replace(/\b(?:slalu|sll)\b/g, 'selalu')
    .replace(/\b(?:krn|karna)\b/g, 'karena')
    .replace(/\b(?:dgn)\b/g, 'dengan')
    .replace(/\b(?:utk)\b/g, 'untuk')
    .replace(/\b(?:bs|bsa)\b/g, 'bisa')
    .replace(/\b(?:dr|dri)\b/g, 'dari')
    .replace(/\b(?:dlm)\b/g, 'dalam')
    .replace(/\b(?:bbrp)\b/g, 'beberapa')
    .replace(/\b(?:org|orng)\b/g, 'orang')
    .replace(/\b(?:keliatan|kliatan)\b/g, 'kelihatan')
    .replace(/\b(?:nyalip)\b/g, 'menyalip')
    .replace(/\b(?:megang)\b/g, 'memegang')
    .replace(/\b(?:gigit)\b/g, 'menggigit')
    .replace(/\s+/g, ' ')
    .trim();
}

export const RIDDLE_AND_TRICK_BANK: RiddleBankEntry[] = [
  // ============================================================================
  // 1. KLASIK_PARADOKS (Teka-Teki Klasik & Logika Paradoks)
  // ============================================================================
  {
    id: 'k_sisir',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang punya banyak gigi tapi tidak bisa menggigit?',
    patterns: [
      /(?:apa\s+yang|benda\s+apa\s+yang|aku)?\s*(?:punya|memiliki)\s+(?:banyak\s+)?gigi\s+(?:tapi|tetapi|namun)\s+(?:tidak|tak)\s+bisa\s+(?:menggigit|mengunyah)/i,
      /what\s+has\s+(?:many\s+)?teeth\s+but\s+(?:cannot|can't)\s+bite/i,
    ],
    answer: 'Sisir (Comb)',
    explanation: 'Sisir memiliki gerigi (teeth) untuk merapikan rambut tetapi tidak bisa menggigit.',
  },
  {
    id: 'k_piano',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang punya banyak kunci tapi tidak bisa membuka pintu?',
    patterns: [
      /what\s+has\s+keys\s+(?:but|and)\s+(?:no\s+locks?|cannot\s+open\s+doors?)/i,
      /(?:punya|memiliki)\s+(?:banyak\s+)?kunci.*(?:tidak|tanpa).*(?:bisa\s+(?:mem)?buka|(?:mem)?buka\s+(?:satu\s+)?pintu|gembok)/i,
    ],
    answer: 'Piano',
    explanation: 'Piano memiliki tuts (keys) musik tetapi tidak memiliki gembok atau lubang kunci untuk membuka pintu.',
  },
  {
    id: 'k_lubang',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang semakin banyak kamu ambil darinya, malah menjadi semakin besar?',
    patterns: [
      /(?:semakin|makin)\s+(?:banyak\s+)?(?:kamu\s+)?(?:ambil|mengambil|diambil).*(?:semakin|makin|lebih)\s+besar/i,
      /the\s+more\s+you\s+take[,\s]+the\s+(?:larger|bigger)\s+it\s+becomes/i,
    ],
    answer: 'Lubang (Hole)',
    explanation: 'Semakin banyak tanah atau materi diambil dari lubang, ukuran lubang tersebut akan semakin besar.',
  },
  {
    id: 'k_potong_panjang',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang semakin dipotong semakin panjang?',
    patterns: [
      /(?:apa\s+yang\s+|benda\s+apa\s+yang\s+)?(?:semakin|makin|jika|kalau)\s+dipotong[,\s]+(?:malah\s+|justru\s+|makin\s+|bertambah\s+)?(?:semakin\s+|bertambah\s+)?panjang/i,
      /the\s+more\s+you\s+cut\s+it[,\s]+the\s+longer\s+it\s+gets/i,
    ],
    answer: 'Parit / Selokan / Jalan / Garis',
    explanation:
      'Parit, selokan, atau jalan justru bertambah panjang setiap kali digali/dipotong lebih jauh.',
  },
  {
    id: 'k_jam',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang punya wajah dan dua tangan tetapi tidak punya lengan?',
    patterns: [
      /what\s+has\s+a\s+face\s+and\s+two\s+hands\s+(?:but|and)\s+no\s+arms/i,
      /punya\s+wajah\s+dan\s+dua\s+tangan\s+(?:tetapi|tapi)\s+(?:tidak|tanpa)\s+punya\s+lengan/i,
      /(?:(?:apa\s+)?yang|benda\s+apa\s+yang)?\s*(?:punya\s+)?tangan\s+(?:tetapi|tapi)\s+(?:tidak)\s+bisa\s+(?:memegang)/i,
      /what\s+has\s+hands\s+but\s+(?:cannot|can't)\s+hold/i,
      /(?:terus\s+)?berjalan\s+siang\s+dan\s+malam\s+(?:tetapi|tapi)\s+tidak\s+pernah\s+meninggalkan\s+tempatnya/i,
      /(?:tidak|tak)\s+punya\s+kaki\s+(?:tapi|tetapi)\s+terus\s+berjalan/i,
    ],
    answer: 'Jam (Clock)',
    explanation: 'Jarum jam terus bergerak siang dan malam tanpa pernah berpindah tempat.',
  },
  {
    id: 'k_umur',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang selalu naik tapi tidak pernah turun?',
    patterns: [
      /(?:apa\s+yang|sesuatu\s+yang)\s+selalu\s+naik\s+(?:tetapi|tapi)\s+(?:tidak|tak)\s+(?:pernah\s+)?turun/i,
      /what\s+(?:goes\s+up|always\s+increases|always\s+rises)\s+(?:but|and)\s+(?:never\s+comes\s+down|never\s+goes\s+down)/i,
    ],
    answer: 'Umur (Usia)',
    explanation: 'Umur atau usia seseorang akan selalu bertambah (naik) dan tidak pernah berkurang (turun).',
  },
  {
    id: 'k_handuk',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang semakin dikeringkan justru semakin basah?',
    patterns: [
      /what\s+gets\s+wetter\s+as\s+it\s+dries/i,
      /(?:menjadi\s+)?(?:makin|semakin)\s+basah\s+(?:saat|ketika)\s+(?:ia\s+)?(?:sedang\s+)?(?:mengeringkan|dikeringkan)/i,
      /(?:apa\s+yang|benda\s+apa\s+yang)?\s*(?:makin|semakin)\s+(?:dikeringkan|mengeringkan)[,\s]+(?:malah\s+|justru\s+)?(?:makin\s+|semakin\s+)?basah/i,
    ],
    answer: 'Handuk (Towel)',
    explanation: 'Handuk (towel) menjadi semakin basah ketika digunakan untuk mengeringkan badan.',
  },
  {
    id: 'k_perangko',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang bisa keliling dunia sambil tetap berada di pojok?',
    patterns: [
      /what\s+can\s+travel\s+(?:around\s+)?the\s+world\s+(?:while\s+staying|staying)\s+in\s+a\s+corner/i,
      /(?:apa\s+yang|benda\s+apa\s+yang)?\s*(?:bisa\s+)?keliling\s+dunia\s+(?:sambil|tetapi|tapi)\s+(?:tetap\s+)?(?:berada\s+|diam\s+)?di\s+(?:satu\s+)?(?:pojok|sudut)/i,
    ],
    answer: 'Perangko / Prangko (Stamp)',
    explanation: 'Perangko ditempel di pojok amplop surat, namun surat tersebut bisa berkeliling ke seluruh dunia.',
  },
  {
    id: 'k_botol_leher',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku punya leher tapi tidak punya kepala. Apakah aku?',
    patterns: [
      /what\s+has\s+a\s+neck\s+but\s+no\s+head/i,
      /(?:punya|memiliki)\s+leher\s+(?:tetapi|tapi)\s+(?:tidak|tanpa)\s+(?:punya|memiliki)\s+kepala/i,
    ],
    answer: 'Botol (atau Baju)',
    explanation: 'Botol atau baju memiliki leher (neck/kerah) tetapi tidak memiliki kepala.',
  },
  {
    id: 'k_jarum_mata',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang punya satu mata tetapi tidak bisa melihat?',
    patterns: [
      /what\s+has\s+an\s+eye\s+but\s+cannot\s+see/i,
      /(?:punya|memiliki)\s+(?:satu\s+)?mata\s+(?:tetapi|tapi)\s+(?:sama\s+sekali\s+)?(?:tidak)\s+bisa\s+melihat/i,
    ],
    answer: 'Jarum (Needle)',
    explanation: 'Jarum memiliki lubang benang yang disebut mata jarum (eye), namun tidak dapat melihat.',
  },
  {
    id: 'k_janji',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang bisa dipecahkan atau diingkari tanpa pernah disentuh?',
    patterns: [
      /(?:bisa\s+dipecahkan\s+atau\s+diingkari|bisa\s+diingkari\s+atau\s+dipecahkan).*(?:tanpa|disentuh)/i,
      /what\s+can\s+be\s+broken.*(?:never\s+held|without\s+(?:ever\s+)?being\s+touched)/i,
    ],
    answer: 'Janji (Promise)',
    explanation: 'Janji dapat diingkari atau dirusak (broken promise) tanpa pernah disentuh secara fisik.',
  },
  {
    id: 'k_payung',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang dinaikkan ketika hujan turun?',
    patterns: [
      /(?:dinaikkan|dibuka|naik)\s+(?:saat|ketika)\s+hujan\s+turun/i,
      /what\s+goes\s+up\s+when\s+rain\s+comes\s+down/i,
      /(?:kalau|jika)\s+ditutup\s+jadi\s+tongkat[,\s]+(?:kalau|jika)\s+dibuka\s+jadi\s+(?:tenda|rumah|atap)/i,
    ],
    answer: 'Payung (Umbrella)',
    explanation: 'Payung dibuka dan dinaikkan saat hujan turun untuk melindungi diri dari air hujan.',
  },
  {
    id: 'k_sphinx_manusia',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Makhluk apa yang berkaki empat saat pagi, dua saat siang, dan tiga saat malam?',
    patterns: [
      /berkaki\s+empat\s+(?:saat|di|pada)\s+pagi.*(?:berkaki\s+)?dua\s+(?:saat|di|pada)\s+siang.*(?:berkaki\s+)?tiga\s+(?:saat|di|pada)\s+malam/i,
      /riddle\s+of\s+the\s+sphinx/i,
    ],
    answer: 'Manusia (Human)',
    explanation: 'Manusia merangkak dengan 4 kaki saat bayi (pagi), berjalan 2 kaki saat dewasa (siang), dan memakai tongkat menjadi 3 kaki saat tua (malam).',
  },
  {
    id: 'k_bulu_mata',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang selalu ada di depan mata tapi tidak bisa kelihatan?',
    patterns: [
      /(?:(?:benda\s+)?apa\s+yang\s+|yang\s+)?(?:selalu\s+|senantiasa\s+|ada\s+)?di\s+depan\s+mata\s+(?:tapi|tetapi)\s+(?:tidak)\s+(?:bisa\s+|dapat\s+)?(?:kelihatan|terlihat|dilihat)/i,
    ],
    answer: 'Bulu mata',
    explanation: 'Bulu mata berada tepat di depan mata namun tidak terlihat secara langsung oleh mata itu sendiri.',
  },
  {
    id: 'k_masa_depan',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang selalu berada di depan matamu tetapi tidak pernah bisa dilihat secara langsung?',
    patterns: [
      /selalu\s+berada\s+di\s+depan\s+mata.*tidak\s+pernah\s+bisa\s+dilihat\s+secara\s+langsung/i,
      /di\s+depan\s+matamu\s+(?:tetapi|tapi)\s+tidak\s+pernah\s+bisa\s+dilihat/i,
      /what\s+is\s+always\s+in\s+front\s+of\s+you\s+but\s+can['’]?t\s+be\s+seen/i,
    ],
    answer: 'Masa depan (The future) / Hidung / Bulu mata',
    explanation: 'Masa depan selalu berada di hadapan kita tetapi belum bisa dilihat secara langsung.',
  },
  {
    id: 'k_balon_gas',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang makin diisi makin ringan?',
    patterns: [/(?:makin|semakin)\s+diisi\s+(?:makin|semakin|malah)\s+ringan/i],
    answer: 'Balon gas / Balon udara',
    explanation: 'Balon gas (helium) atau balon udara panas akan semakin ringan dan terangkat ke atas ketika diisi.',
  },
  {
    id: 'k_dicabut_panjang',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang makin dicabut makin panjang?',
    patterns: [/(?:(?:benda\s+)?apa\s+yang\s+)?(?:makin|semakin)\s+dicabut\s+(?:makin|semakin|malah)\s+panjang/i],
    answer: 'Celana / Kaos kaki / Tali / Benang',
    explanation: 'Benang rajutan pada celana atau kaos kaki jika dicabut terus akan terurai makin panjang.',
  },
  {
    id: 'k_daun_buku',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang punya daun tapi tidak punya batang dan akar?',
    patterns: [
      /(?:benda\s+apa\s+yang|apa\s+yang)\s+punya\s+daun\s+(?:tapi|tetapi)\s+(?:tidak|tanpa|bukan)\s+punya\s+(?:batang|akar)/i,
    ],
    answer: 'Buku',
    explanation: 'Buku (atau pintu/jendela) memiliki daun (lembaran/daun pintu) tanpa batang atau akar.',
  },
  {
    id: 'k_rahasia',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Jika kamu memilikiku, kamu ingin membagiku; jika kamu membagiku, kamu tidak memilikiku lagi. Apakah aku?',
    patterns: [
      /jika\s+kamu\s+memilikiku.*ingin\s+membagiku.*tidak\s+memilikiku\s+lagi/i,
      /if\s+you\s+have\s+me.*want\s+to\s+share\s+me/i,
      /(?:kalau|jika)\s+dibagi(?:kan)?\s+(?:malah|justru)\s+hilang/i,
    ],
    answer: 'Rahasia (Secret)',
    explanation: 'Jika rahasia dibagikan ke orang lain, maka hal itu tidak lagi menjadi rahasia pribadi.',
  },
  {
    id: 'k_sarung_tangan',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang memiliki ibu jari dan empat jari tetapi bukan makhluk hidup?',
    patterns: [
      /memiliki\s+ibu\s+jari\s+dan\s+empat\s+jari.*bukan\s+makhluk\s+hidup/i,
      /what\s+has\s+a\s+thumb\s+and\s+four\s+fingers.*not\s+(?:alive|a\s+living\s+being)/i,
    ],
    answer: 'Sarung tangan (Glove)',
    explanation: 'Sarung tangan berbentuk empat jari dan satu ibu jari, namun terbuat dari kain/karet dan bukan makhluk hidup.',
  },
  {
    id: 'k_peta',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku punya banyak kota tapi tanpa rumah, punya gunung tanpa pohon, dan punya laut tanpa ikan. Apakah aku?',
    patterns: [
      /(?:punya|memiliki)\s+(?:banyak\s+)?kota\s+(?:tapi|tetapi)\s+(?:tidak\s+ada|tanpa)\s+rumah.*(?:gunung|hutan).*(?:air|laut).*(?:ikan)/i,
      /cities[,\s]+but\s+no\s+houses.*mountains.*water.*no\s+fish/i,
    ],
    answer: 'Peta (Map)',
    explanation: 'Peta menampilkan kota, gunung, dan perairan secara simbolis tanpa ada rumah, pohon, atau ikan sungguhan.',
  },
  {
    id: 'k_gema',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku berbicara tanpa mulut dan mendengar tanpa telinga. Aku tidak punya tubuh, tapi hidup bersama angin. Apakah aku?',
    patterns: [
      /(?:berbicara|bicara)\s+tanpa\s+mulut.*(?:mendengar|dengar)\s+tanpa\s+telinga/i,
      /speaks\s+without\s+a\s+mouth\s+and\s+hears\s+without\s+ears/i,
    ],
    answer: 'Gema / Gaung (Echo)',
    explanation: 'Gema memantulkan suara di udara tanpa memiliki mulut, telinga, ataupun tubuh.',
  },
  {
    id: 'k_lilin',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Saat muda aku tinggi, saat tua aku pendek. Apakah aku?',
    patterns: [
      /(?:saat|ketika|waktu)\s+muda\s+(?:aku\s+)?tinggi.*(?:saat|ketika|waktu)\s+tua\s+(?:aku\s+)?pendek/i,
      /(?:tall|tinggi)\s+when\s+(?:i\s+am\s+)?young.*(?:short|pendek)\s+when\s+(?:i\s+am\s+)?old/i,
    ],
    answer: 'Lilin (Candle)',
    explanation: 'Lilin berukuran tinggi saat baru dinyalakan (muda) dan meleleh menjadi pendek saat habis terbakar (tua).',
  },
  {
    id: 'k_bayangan',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang selalu mengikutimu saat terang tetapi menghilang saat gelap gulita?',
    patterns: [
      /selalu\s+mengikuti(?:mu)?\s+(?:saat|ketika)\s+(?:terang|siang).*(?:hilang|menghilang)\s+(?:saat|ketika)\s+gelap/i,
      /(?:ikut|mengikuti)\s+ke\s*mana\s*pun.*hilang\s+(?:saat|di)\s+gelap/i,
      /benda\s+apa\s+yang\s+tidak\s+bisa\s+dipegang\s+tapi\s+selalu\s+mengikuti/i,
    ],
    answer: 'Bayangan (Shadow)',
    explanation: 'Bayangan muncul saat ada cahaya mengikuti objek dan menghilang ketika keadaan gelap.',
  },
  {
    id: 'k_keheningan',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang sangat rapuh hingga hanya dengan menyebut namanya saja ia langsung pecah?',
    patterns: [
      /(?:sangat\s+rapuh|rapuh).*(?:menyebut|mengucapkan)\s+namanya.*(?:pecah|rusak|hilang)/i,
      /so\s+fragile\s+that\s+saying\s+its\s+name\s+breaks\s+it/i,
    ],
    answer: 'Keheningan (Kesunyian / Silence)',
    explanation: 'Keheningan langsung pecah seketika begitu ada suara atau seseorang mengucapkan kata tersebut.',
  },
  {
    id: 'k_nama',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang menjadi milikmu sendiri tetapi lebih sering digunakan oleh orang lain daripada dirimu sendiri?',
    patterns: [
      /milik(?:mu)?\s+(?:sendiri\s+)?(?:tapi|tetapi)\s+lebih\s+sering\s+(?:dipakai|digunakan)\s+(?:oleh\s+)?orang\s+lain/i,
      /belongs\s+to\s+you.*used\s+more\s+by\s+others/i,
    ],
    answer: 'Nama',
    explanation: 'Nama adalah milik kita pribadi, namun orang lain jauh lebih sering menyebut dan memakainya saat memanggil kita.',
  },
  {
    id: 'k_tangga',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang selalu naik dan turun tetapi tidak pernah bergerak?',
    patterns: [
      /(?:selalu\s+)?naik\s+dan\s+turun\s+(?:tapi|tetapi)\s+tidak\s+(?:pernah\s+)?bergerak/i,
      /goes\s+up\s+and\s+down\s+without\s+moving/i,
    ],
    answer: 'Tangga (Stairs)',
    explanation: 'Tangga mengarah naik dan turun di dalam bangunan namun posisinya diam tidak bergerak.',
  },
  {
    id: 'k_spons',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang penuh dengan lubang tetapi tetap bisa menampung air?',
    patterns: [
      /penuh\s+(?:dengan\s+)?lubang\s+(?:tapi|tetapi)\s+(?:masih|tetap)\s+bisa\s+(?:menahan|menampung)\s+air/i,
      /full\s+of\s+holes\s+but\s+still\s+holds\s+water/i,
    ],
    answer: 'Spons (Sponge)',
    explanation: 'Spons memiliki banyak pori/lubang namun mampu menyerap dan menahan air di dalamnya.',
  },
  {
    id: 'k_besok',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang selalu datang tetapi tidak pernah benar-benar tiba?',
    patterns: [
      /selalu\s+datang\s+(?:tapi|tetapi)\s+tidak\s+pernah\s+(?:benar-benar\s+)?(?:tiba|sampai)/i,
      /always\s+coming\s+but\s+never\s+arrives/i,
    ],
    answer: 'Besok (Hari esok)',
    explanation: 'Hari esok (besok) selalu dinantikan kedatangannya, tetapi begitu tiba ia langsung menjadi hari ini.',
  },
  {
    id: 'k_koin',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku punya kepala dan ekor tetapi tidak punya tubuh. Apakah aku?',
    patterns: [
      /(?:punya|memiliki)\s+kepala\s+dan\s+ekor\s+(?:tapi|tetapi)\s+tidak\s+(?:punya|memiliki)\s+(?:tubuh|badan)/i,
      /has\s+a\s+head\s+and\s+a\s+tail\s+but\s+no\s+body/i,
    ],
    answer: 'Koin (Uang logam)',
    explanation: 'Koin memiliki sisi kepala (head) dan sisi ekor (tail), tetapi tidak mempunyai badan.',
  },
  {
    id: 'k_kompas',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang selalu menunjuk ke utara ke mana pun kamu memutarnya?',
    patterns: [
      /(?:jarum|benda\s+apa\s+yang)?\s*selalu\s+menunjuk\s+(?:ke\s+)?(?:arah\s+)?utara/i,
    ],
    answer: 'Kompas',
    explanation: 'Jarum magnet pada kompas selalu menunjuk arah utara magnet bumi.',
  },
  {
    id: 'k_jangkar',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Ketika kamu membutuhkanku kamu membuangku ke laut, ketika selesai menggunakanku kamu menarikku kembali. Apakah aku?',
    patterns: [
      /membutuhkanku.*(?:buang|lempar).*(?:selesai|tidak\s+membutuhkanku).*(?:menarik|tarik)/i,
      /throw\s+away\s+when\s+you\s+need.*take\s+back\s+when\s+done/i,
    ],
    answer: 'Jangkar (Anchor)',
    explanation: 'Jangkar kapal dijatuhkan ke laut saat kapal perlu berhenti dan ditarik kembali saat kapal berlayar.',
  },
  {
    id: 'k_batubara',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku hitam saat dibeli, merah saat dipakai, dan abu-abu saat dibuang. Apakah aku?',
    patterns: [
      /hitam\s+(?:saat|ketika)\s+dibeli.*merah\s+(?:saat|ketika)\s+(?:dipakai|digunakan).*abu-?abu/i,
      /black\s+when\s+(?:you\s+)?buy.*red\s+when.*use.*gray\s+when.*throw/i,
    ],
    answer: 'Arang / Batu bara (Charcoal)',
    explanation: 'Arang berwarna hitam saat dibeli, menyala merah membara saat dibakar, lalu menjadi abu kelabu.',
  },
  {
    id: 'k_kartu_remi',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku memiliki 13 hati tetapi tidak memiliki organ tubuh lain. Apakah aku?',
    patterns: [
      /(?:13|tiga\s+belas)\s+hati\s+(?:tapi|tetapi)\s+tidak\s+(?:punya|memiliki)\s+organ/i,
      /13\s+hearts.*no\s+other\s+organs/i,
    ],
    answer: 'Kartu remi (Deck of cards)',
    explanation: 'Satu set kartu remi memiliki 13 kartu lambang hati (As hingga King hati) tanpa organ tubuh lain.',
  },
  {
    id: 'k_telur_pecah',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang harus dipecahkan terlebih dahulu sebelum bisa digunakan?',
    patterns: [
      /(?:harus|baru\s+bisa)\s+dipecahkan\s+(?:terlebih\s+dahulu\s+|dulu\s+)?sebelum\s+(?:bisa\s+)?(?:digunakan|dipakai|dimasak)/i,
      /has\s+to\s+be\s+broken\s+before\s+you\s+can\s+use\s+it/i,
    ],
    answer: 'Telur (Egg)',
    explanation: 'Telur harus dipecahkan cangkangnya terlebih dahulu sebelum dapat dimasak atau digunakan.',
  },
  {
    id: 'k_papan_tulis',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku berwarna hitam saat bersih dan putih saat kotor. Apakah aku?',
    patterns: [
      /hitam\s+(?:saat|ketika)\s+bersih\s+dan\s+putih\s+(?:saat|ketika)\s+kotor/i,
      /black\s+when\s+clean\s+and\s+white\s+when\s+dirty/i,
    ],
    answer: 'Papan tulis kapur (Blackboard)',
    explanation: 'Papan tulis kapur berwarna hitam ketika bersih, dan tampak putih ketika penuh tulisan kapur.',
  },
  {
    id: 'k_cermin',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang bisa meniru setiap gerakanmu tanpa bersuara, jika kamu tersenyum ia tersenyum?',
    patterns: [
      /(?:kalau|jika)\s+(?:kamu\s+)?tersenyum\s+(?:ia|dia)\s+(?:juga\s+)?tersenyum/i,
      /(?:benda\s+apa\s+yang\s+)?selalu\s+meniru\s+gerakan/i,
    ],
    answer: 'Cermin (Kaca)',
    explanation: 'Cermin memantulkan bayangan dan meniru setiap ekspresi atau gerakan orang di depannya.',
  },
  {
    id: 'k_kulkas',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku bukan makhluk hidup tapi selalu menggigil dingin di dalam dan membuat makanan awet. Apakah aku?',
    patterns: [
      /(?:membuat\s+makanan\s+awet|menyimpan\s+makanan).*dingin/i,
      /bukan\s+makhluk\s+hidup.*menggigil\s+dingin.*membuat\s+makanan\s+awet/i,
    ],
    answer: 'Kulkas (Lemari es)',
    explanation: 'Kulkas menjaga suhu tetap dingin untuk mengawetkan makanan dan minuman.',
  },
  {
    id: 'k_kalender',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang memiliki banyak tanggal tetapi tidak bisa dimakan seperti buah kurma?',
    patterns: [
      /(?:banyak\s+tanggal|memiliki\s+12\s+bulan).*tidak\s+bisa\s+dimakan/i,
      /benda\s+apa\s+yang\s+selalu\s+ganti\s+baju\s+setiap\s+tahun/i,
    ],
    answer: 'Kalender',
    explanation: 'Kalender berisi daftar tanggal dan 12 bulan dalam setahun.',
  },
  {
    id: 'k_flu',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang bisa kamu tangkap tetapi tidak bisa kamu lempar?',
    patterns: [
      /bisa\s+(?:kamu\s+)?tangkap\s+(?:tapi|tetapi)\s+tidak\s+bisa\s+(?:kamu\s+)?lempar/i,
      /what\s+can\s+you\s+catch\s+but\s+(?:cannot|not)\s+throw/i,
    ],
    answer: 'Pilek / Flu (atau Masuk angin)',
    explanation: 'Dalam ungkapan umum, orang bisa tertular/tertangkap flu (catch a cold), tetapi tidak bisa melemparnya.',
  },
  {
    id: 'k_kaca_rumah',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Rumah biru terbuat dari batu biru, rumah merah dari batu merah, kalau rumah kaca terbuat dari apa?',
    patterns: [
      /rumah\s+biru.*batu\s+biru.*rumah\s+kaca\s+terbuat\s+dari\s+apa/i,
      /blue\s+house.*red\s+house.*greenhouse\s+made\s+of/i,
    ],
    answer: 'Kaca',
    explanation: 'Rumah kaca (greenhouse) dibuat dari bahan kaca agar cahaya matahari masuk.',
  },

  // ============================================================================
  // 2. JEBAKAN_LOGIKA (Jebakan Logika, Angka & Cerita Cerdas Cermat)
  // ============================================================================
  {
    id: 'j_28_hari',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Ada berapa bulan dalam setahun yang memiliki 28 hari?',
    patterns: [
      /berapa\s+bulan.*(?:punya|memiliki|ada)\s+28\s+hari/i,
      /how\s+many\s+months\s+have\s+28\s+days/i,
    ],
    answer: 'Semua bulan (12 bulan)',
    explanation: 'Semua 12 bulan dalam kalender Masehi memiliki setidaknya 28 hari, bukan hanya Februari.',
  },
  {
    id: 'j_menyalip_2',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Kamu ikut lomba lari dan menyalip orang di posisi kedua. Sekarang kamu di posisi ke berapa?',
    patterns: [
      /menyalip\s+(?:orang|pelari|pembalap)?\s*(?:di\s+)?(?:posisi\s+(?:ke-?2|kedua)|juara\s+(?:2|dua)|urutan\s+(?:ke-?2|kedua))/i,
      /overtake\s+(?:the\s+)?(?:person\s+in\s+)?second\s+place/i,
    ],
    answer: 'Posisi kedua (ke-2)',
    explanation: 'Saat menyalip orang yang berada di posisi kedua, kamu mengambil alih posisi kedua tersebut.',
  },
  {
    id: 'j_menyalip_terakhir',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Dalam lomba lari, jika kamu menyalip orang yang berada di posisi terakhir, sekarang kamu di posisi ke berapa?',
    patterns: [
      /menyalip\s+(?:orang|pelari|pembalap)?.*posisi\s+(?:terakhir|paling\s+belakang)/i,
      /overtake\s+the\s+last\s+person/i,
    ],
    answer: 'Tidak mungkin (Mustahil menyalip posisi terakhir)',
    explanation: 'Tidak ada pelari di belakang posisi terakhir, sehingga kamu tidak mungkin bisa menyalip orang di posisi terakhir.',
  },
  {
    id: 'j_ayah_mary',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Ayah Mary memiliki lima anak: Nana, Nene, Nini, Nono. Siapakah nama anak kelima?',
    patterns: [
      /(?:ayah|ibu)\s+mary.*(?:nana|lima\s+anak|empat\s+anak).*kelima/i,
      /mary['’]?s\s+father\s+has\s+five\s+daughters/i,
    ],
    answer: 'Mary',
    explanation: 'Nama anak kelima sudah disebutkan di awal soal: Mary.',
  },
  {
    id: 'j_3_pil',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Dokter memberimu 3 pil dan menyuruhmu meminumnya setiap 30 menit sekali. Berapa lama seluruh pil itu habis?',
    patterns: [
      /(?:dokter|tabib).*(?:3|tiga)\s+pil.*(?:30|tiga\s+puluh)\s+menit/i,
      /(?:3|tiga)\s+pil.*(?:diminum|meminumnya).*(?:30\s+menit|setengah\s+jam)/i,
      /a\s+doctor\s+gives\s+you\s+3\s+pills/i,
    ],
    answer: '60 menit (1 jam)',
    explanation: 'Pil ke-1 diminum di menit 0, pil ke-2 di menit 30, dan pil ke-3 di menit 60. Total waktunya 60 menit (1 jam).',
  },
  {
    id: 'j_musa_bahtera',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Berapa pasang hewan yang dibawa Nabi Musa ke dalam bahteranya sebelum banjir besar?',
    patterns: [
      /(?:nabi\s+)?musa.*(?:bahtera|kapal)/i,
      /hewan.*musa.*(?:bahtera|kapal)/i,
      /how\s+many\s+animals\s+did\s+moses\s+take\s+on\s+the\s+ark/i,
    ],
    answer: '0 / Tidak ada (Yang membawa bahtera adalah Nabi Nuh)',
    explanation: 'Yang membuat bahtera dan membawa pasangan hewan adalah Nabi Nuh AS, bukan Nabi Musa.',
  },
  {
    id: 'j_pesawat_perbatasan',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Sebuah pesawat jatuh tepat di perbatasan Indonesia dan Malaysia. Di negara mana korban selamat dimakamkan?',
    patterns: [
      /pesawat.*(?:jatuh|kecelakaan).*perbatasan.*(?:korban\s+selamat|selamat).*(?:makam|kubur|dikuburkan|dimakamkan)/i,
      /plane\s+crashes\s+on\s+the\s+border.*bury\s+the\s+survivors/i,
    ],
    answer: 'Tidak dimakamkan (karena korban selamat masih hidup)',
    explanation: 'Korban yang selamat masih hidup sehingga tidak dikuburkan atau dimakamkan.',
  },
  {
    id: 'j_kubur_orang_hidup',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Bolehkah orang yang masih hidup dimakamkan di negeri ini?',
    patterns: [
      /(?:masih\s+hidup|orang\s+hidup).*(?:dimakamkan|dikubur|dikuburkan)/i,
    ],
    answer: 'Tidak boleh / Tidak (karena masih hidup)',
    explanation: 'Orang yang masih hidup tidak boleh dikuburkan atau dimakamkan.',
  },
  {
    id: 'j_1kg_kapas_besi',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Mana yang lebih berat: 1 kg kapas atau 1 kg besi?',
    patterns: [
      /mana\s+(?:yang\s+)?lebih\s+berat.*1\s*kg\s+kapas.*1\s*kg\s+besi/i,
      /mana\s+(?:yang\s+)?lebih\s+berat.*1\s*kg\s+besi.*1\s*kg\s+kapas/i,
      /which\s+is\s+heavier.*pound\s+of\s+feathers.*pound\s+of\s+(?:bricks|lead|iron)/i,
    ],
    answer: 'Sama berat (sama-sama 1 kg)',
    explanation: 'Massa keduanya sama persis yaitu 1 kilogram.',
  },
  {
    id: 'j_batu_laut_merah',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Jika kamu melempar batu putih ke Laut Merah, akan menjadi apa batu tersebut?',
    patterns: [
      /(?:lempar|melempar|melemparkan)\s+batu.*(?:laut\s+merah|laut\s+hitam|laut\s+kuning|laut\s+putih)/i,
      /throw\s+a\s+white\s+stone\s+into\s+the\s+red\s+sea/i,
    ],
    answer: 'Basah (dan tenggelam)',
    explanation: 'Batu yang dilempar ke laut hanya menjadi basah dan tenggelam, bukan berubah warna.',
  },
  {
    id: 'j_ulang_tahun',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Berapa banyak hari ulang tahun yang dimiliki rata-rata seseorang sepanjang hidupnya?',
    patterns: [
      /berapa\s+(?:banyak\s+)?hari\s+ulang\s+tahun\s+(?:yang\s+)?dimiliki/i,
      /how\s+many\s+birthdays\s+does\s+(?:the\s+average|a)\s+(?:man|person)\s+have/i,
    ],
    answer: '1 (Hanya satu hari ulang tahun seumur hidup)',
    explanation: 'Seseorang hanya lahir satu kali sehingga hanya memiliki 1 hari kelahiran; tahun berikutnya adalah perayaannya.',
  },
  {
    id: 'j_korek_api_duluan',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Kamu masuk ke ruangan gelap membawa satu korek api. Di dalam ada lilin, lampu minyak, dan kompor kayu. Mana yang kamu nyalakan terlebih dahulu?',
    patterns: [
      /(?:membawa|punya)\s+(?:satu\s+)?(?:batang\s+)?korek\s+api.*(?:lilin|lampu\s+minyak).*(?:mana\s+yang|apa\s+yang).*(?:dinyalakan|nyalakan)\s+(?:pertama|duluan|terlebih\s+dahulu)/i,
      /enter\s+a\s+dark\s+room\s+with\s+(?:only\s+)?one\s+match.*light\s+first/i,
    ],
    answer: 'Korek api',
    explanation: 'Kamu harus menyalakan batang korek api terlebih dahulu sebelum bisa menyalakan benda lainnya.',
  },
  {
    id: 'j_kereta_listrik_asap',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Sebuah kereta api listrik melaju ke utara dan angin bertiup ke timur. Ke arah mana asap kereta api itu berembus?',
    patterns: [
      /kereta\s+(?:api\s+)?listrik.*ke\s+arah\s+mana\s+asap/i,
      /electric\s+train.*which\s+way\s+does\s+the\s+smoke\s+blow/i,
    ],
    answer: 'Tidak ada asap (kereta listrik tidak mengeluarkan asap)',
    explanation: 'Kereta api listrik digerakkan oleh tenaga listrik, bukan batu bara, sehingga tidak menghasilkan asap.',
  },

  {
    id: 'j_10_ikan_tenggelam',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Di dalam akuarium ada 10 ekor ikan. 3 ekor tenggelam. Berapa sisa ikan yang ada di akuarium?',
    patterns: [
      /(?:10|sepuluh)\s+(?:ekor\s+)?ikan.*3\s+(?:ekor\s+)?tenggelam/i,
    ],
    answer: '10 ekor (ikan tidak bisa tenggelam dan tetap di akuarium)',
    explanation: 'Ikan bernapas di dalam air dan tidak bisa tenggelam, jadi jumlahnya tetap 10 ekor di dalam akuarium.',
  },
  {
    id: 'j_lilin_10_mati_3',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Ada 10 lilin menyala. 3 lilin tertiup angin dan padam. Setelah beberapa jam semua habis terbakar, berapa lilin yang tersisa?',
    patterns: [
      /10\s+lilin\s+(?:menyala|hidup).*3\s+(?:lilin\s+)?(?:tertiup|padam|mati).*(?:habis\s+terbakar|tersisa)/i,
    ],
    answer: '3 lilin (yang padam)',
    explanation: '7 lilin yang tetap menyala akan meleleh habis terbakar, sehingga hanya 3 lilin yang padam yang tersisa.',
  },
  {
    id: 'j_dokter_ibu',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Seorang ayah dan anaknya kecelakaan. Ayahnya meninggal, anaknya dibawa ke ruang operasi. Dokter bedah berkata: "Saya tidak bisa mengoperasinya, dia anak saya!" Siapakah dokter tersebut?',
    patterns: [
      /ayah\s+dan\s+anak(?:nya)?\s+(?:mengalami\s+)?kecelakaan.*dokter.*dia\s+anak\s+saya/i,
      /father\s+and\s+son\s+(?:are\s+in\s+a\s+)?car\s+accident.*surgeon\s+says/i,
    ],
    answer: 'Ibunya',
    explanation: 'Dokter bedah tersebut adalah ibu kandung dari anak laki-laki itu.',
  },
  {
    id: 'j_ayam_jantan_telur',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Seekor ayam jantan bertengger tepat di puncak atap miring. Ke arah mana telurnya akan menggelinding?',
    patterns: [
      /ayam\s+jantan.*(?:atap|genteng).*(?:telur|bertelur)|ayam\s+jantan\s+(?:bertelur|menelurkan)/i,
      /rooster\s+(?:sitting\s+on\s+)?(?:a\s+)?roof.*lay\s+an\s+egg/i,
    ],
    answer: 'Tidak bertelur (ayam jantan tidak bisa bertelur)',
    explanation: 'Ayam jantan tidak bertelur; hanya ayam betina yang bertelur.',
  },
  {
    id: 'j_apel_diambil_3',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Ada 5 buah apel di meja, lalu kamu mengambil 3 buah apel. Sekarang berapa buah apel yang kamu punya?',
    patterns: [
      /ada\s+5\s+(?:buah\s+)?apel.*kamu\s+(?:ambil|mengambil)\s+3.*berapa\s+(?:buah\s+)?apel\s+yang\s+kamu\s+punya/i,
    ],
    answer: '3 apel',
    explanation: 'Apel yang kamu ambil berjumlah 3 buah, jadi apel yang berada di tanganmu adalah 3 buah.',
  },
  {
    id: 'j_lubang_tanah',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Berapa banyak tanah yang ada di dalam sebuah lubang berukuran 2 meter x 2 meter x 2 meter?',
    patterns: [
      /berapa\s+(?:banyak\s+)?tanah\s+(?:yang\s+ada\s+)?di\s+dalam\s+(?:sebuah\s+)?lubang/i,
      /how\s+much\s+dirt\s+is\s+in\s+a\s+hole/i,
    ],
    answer: 'Tidak ada (0, karena lubang itu kosong)',
    explanation: 'Lubang adalah ruang kosong tanpa tanah di dalamnya.',
  },
  {
    id: 'j_februari_tidur',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Pada bulan apa dalam setahun orang-orang tidur paling sedikit?',
    patterns: [
      /bulan\s+apa.*orang(?:-orang)?\s+(?:paling\s+sedikit\s+tidur|tidur\s+paling\s+sedikit)/i,
      /which\s+month\s+do\s+people\s+sleep\s+the\s+least/i,
    ],
    answer: 'Februari',
    explanation: 'Bulan Februari hanya memiliki 28 atau 29 hari, paling sedikit dibanding bulan lainnya.',
  },
  {
    id: 'j_bangun_tidur_mata',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Jika kamu tidur jam 8 malam dan menyetel alarm jam weker ke angka 9, berapa jam kamu tidur?',
    patterns: [
      /tidur\s+(?:jam|pukul)\s+8\s+malam.*alarm.*(?:jam|pukul|angka)\s+9/i,
    ],
    answer: '1 jam (alarm weker analog tidak membedakan pagi dan malam)',
    explanation: 'Jam weker jarum tidak membedakan AM dan PM, jadi dari pukul 8 ke pukul 9 hanya berjarak 1 jam.',
  },
  {
    id: 'j_kandang_domba',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Seorang peternak memiliki 17 ekor domba. Semua mati kecuali 9 ekor. Berapa ekor domba yang masih hidup?',
    patterns: [
      /17\s+(?:ekor\s+)?domba.*semua\s+(?:mati|kabur)\s+kecuali\s+9/i,
      /17\s+sheep.*all\s+but\s+9\s+die/i,
    ],
    answer: '9 ekor',
    explanation: '"Semua mati kecuali 9" berarti 9 ekor tersebut adalah domba yang masih hidup.',
  },
  {
    id: 'j_penjahit_10m_kain',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Seorang penjahit memiliki kain sepanjang 10 meter dan memotongnya 2 meter setiap hari. Pada hari ke berapa ia melakukan potongan terakhir?',
    patterns: [
      /(?:10|sepuluh)\s+meter.*(?:memotong|potong)\w*\s+2\s+meter\s+(?:setiap|tiap)\s+hari/i,
    ],
    answer: 'Hari ke-4',
    explanation: 'Hari 1 tersisa 8m, hari 2 tersisa 6m, hari 3 tersisa 4m, dan hari 4 dipotong sekali menghasilkan dua potongan terakhir masing-masing 2m.',
  },
  {
    id: 'j_kakak_usia_kalilipat',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Ketika umurku 6 tahun, umur adikku setengah dari umurku. Sekarang umurku 70 tahun, berapa umur adikku?',
    patterns: [
      /umurku\s+6\s+tahun.*adik(?:ku)?\s+setengah.*sekarang\s+umurku\s+70\s+tahun/i,
      /when\s+i\s+was\s+6.*sister\s+was\s+half.*now\s+i['’]?m\s+70/i,
    ],
    answer: '67 tahun',
    explanation: 'Selisih usia adalah 3 tahun (6 - 3 = 3), sehingga saat berumur 70 tahun, adik berumur 70 - 3 = 67 tahun.',
  },
  {
    id: 'j_menembak_membangun',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Jika 8 orang membangun tembok dalam 10 jam, berapa lama waktu yang dibutuhkan 4 orang untuk membangun tembok yang sama jika temboknya sudah selesai dibangun?',
    patterns: [
      /membangun\s+tembok.*(?:temboknya\s+sudah\s+(?:selesai\s+)?dibangun|sudah\s+jadi)/i,
    ],
    answer: '0 jam (tidak perlu dibangun lagi karena temboknya sudah jadi)',
    explanation: 'Tembok yang sudah selesai dibangun tidak perlu dibangun ulang lagi.',
  },
  {
    id: 'j_matahari_terbenam_utara',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Berapa jumlah hewan berkaki empat dalam kalimat "Kucing, Ayam, Sapi, Kambing, dan Bebek"?',
    patterns: [
      /berapa\s+jumlah\s+hewan\s+berkaki\s+empat.*kucing.*ayam.*sapi.*kambing/i,
    ],
    answer: '3 ekor (Kucing, Sapi, Kambing)',
    explanation: 'Kucing, Sapi, dan Kambing berkaki 4, sedangkan Ayam dan Bebek berkaki 2.',
  },
  {
    id: 'j_hari_ini_selasa_kamar',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Jika kemarin adalah besok, maka hari ini adalah hari Minggu. Pernyataan itu berlaku jika hari ini sebenarnya hari apa?',
    patterns: [
      /jika\s+kemarin\s+(?:adalah\s+)?besok.*hari\s+ini\s+(?:adalah\s+)?(?:hari\s+)?minggu/i,
    ],
    answer: 'Selasa (atau Jumat tergantung arah rujukan)',
    explanation: 'Teka-teki logika pergeseran dua hari: jika besok yang dimaksud adalah Jumat maka hari ini Selasa, atau jika kemarin yang dimaksud Senin maka hari ini Jumat.',
  },
  {
    id: 'j_bola_dan_pemukul',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Harga sebuah pemukul dan bola totalnya Rp110.000. Pemukulnya lebih mahal Rp100.000 daripada bolanya. Berapa harga bolanya?',
    patterns: [
      /pemukul\s+dan\s+bola.*110\.?000.*lebih\s+mahal.*100\.?000/i,
      /bat\s+and\s+a\s+ball\s+cost\s+\$?1\.10/i,
    ],
    answer: 'Rp5.000',
    explanation: 'Jika bola = Rp5.000, maka pemukul = Rp105.000 (selisih Rp100.000) dan totalnya Rp110.000.',
  },
  {
    id: 'j_kolam_teratai',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Bunga teratai di kolam menggandakan luasnya setiap hari. Jika hari ke-48 kolam penuh teratai, pada hari ke berapa kolam tertutup setengahnya?',
    patterns: [
      /teratai.*menggandakan.*(?:hari\s+ke-?48|48\s+hari).*setengah/i,
    ],
    answer: 'Hari ke-47',
    explanation: 'Karena luasnya berlipat dua setiap hari, sehari sebelum penuh di hari ke-48 (yaitu hari ke-47) kolam tepat tertutup setengah.',
  },
  {
    id: 'j_kapal_tangga',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Sebuah tangga kapal berjarak 30 cm tiap anak tangga. Saat air laut naik 60 cm, berapa anak tangga yang terendam air?',
    patterns: [
      /tangga\s+kapal.*air\s+(?:laut\s+)?naik.*anak\s+tangga\s+yang\s+(?:terendam|tenggelam)/i,
    ],
    answer: 'Tetap sama (kapal ikut mengapung naik bersama air laut)',
    explanation: 'Kapal mengapung di atas permukaan air, sehingga saat air laut naik, kapal beserta tangganya ikut naik.',
  },

  // ============================================================================
  // 3. BENDA_ALAM_TUBUH (Teka-Teki Benda, Bagian Tubuh & Alam)
  // ============================================================================
  {
    id: 'b_meja_kursi',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang punya kaki tapi tidak bisa berjalan?',
    patterns: [
      /(?:benda\s+apa\s+yang|apa\s+yang)\s+(?:punya|memiliki)\s+(?:empat\s+)?kaki\s+(?:tapi|tetapi)\s+tidak\s+bisa\s+berjalan/i,
    ],
    answer: 'Meja / Kursi',
    explanation: 'Meja dan kursi memiliki kaki penopang, namun berupa benda mati sehingga tidak dapat berjalan.',
  },
  {
    id: 'b_mulut_sungai',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang punya mulut tapi tidak bisa berbicara?',
    patterns: [
      /(?:apa\s+yang|benda\s+apa\s+yang)\s+(?:punya|memiliki)\s+mulut\s+(?:tapi|tetapi)\s+tidak\s+bisa\s+(?:berbicara|bicara|ngomong)/i,
    ],
    answer: 'Sungai / Gua / Botol',
    explanation: 'Sungai (muara/mulut sungai), gua, dan botol memiliki bagian yang disebut mulut tanpa bisa berbicara.',
  },
  {
    id: 'b_kancing',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Masuk miring, keluar miring, apakah itu?',
    patterns: [/masuk\s+miring[,\s]+keluar\s+miring/i],
    answer: 'Kancing baju',
    explanation: 'Kancing baju dimasukkan dan dikeluarkan secara miring melewati lubang kancingnya.',
  },
  {
    id: 'b_gunting',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang baru bekerja kalau kedua matanya dicolok jari?',
    patterns: [
      /(?:kalau|jika)\s+(?:kedua\s+)?matanya\s+dicolok.*(?:baru\s+)?(?:bekerja|bergerak|motong|memotong|menganga)/i,
      /baru\s+bekerja\s+(?:kalau|jika)\s+(?:kedua\s+)?matanya\s+dicolok/i,
      /benda\s+apa\s+yang\s+dicolok\s+matanya/i,
    ],
    answer: 'Gunting',
    explanation: 'Gunting bekerja dengan memasukkan jari ke dalam dua lubang pegangannya.',
  },
  {
    id: 'b_pintu_tarik',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Pintu apa yang didorong 10 orang pun tidak akan bisa terbuka?',
    patterns: [
      /pintu\s+apa\s+yang\s+(?:meski\s+|kalau\s+|walau\s+)?didorong\s+(?:10\s+orang|sepuluh\s+orang|sekuat\s+tenaga)?.*tidak\s+(?:akan\s+)?(?:bisa\s+)?(?:terbuka|kebuka|buka)/i,
    ],
    answer: 'Pintu bertuliskan TARIK (atau GESER)',
    explanation: 'Pintu yang bertuliskan "TARIK" harus ditarik untuk membukanya, bukan didorong.',
  },
  {
    id: 'b_kunci_gitar',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kunci apa yang tidak bisa membuka pintu?',
    patterns: [
      /kunci\s+apa\s+yang\s+tidak\s+(?:bisa|dapat)\s+(?:mem)?buka\s+pintu/i,
    ],
    answer: 'Kunci gitar / Kunci jawaban / Kunci inggris',
    explanation: 'Kunci gitar, kunci jawaban, dan kunci inggris menggunakan kata kunci namun bukan untuk membuka pintu.',
  },
  {
    id: 'b_bola_mata',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Bola apa yang tidak bisa ditendang?',
    patterns: [/bola\s+apa\s+yang\s+tidak\s+(?:bisa|boleh)\s+ditendang/i],
    answer: 'Bola mata / Bola lampu / Bola dunia',
    explanation: 'Bola mata (atau bola lampu/bola dunia) tidak untuk ditendang.',
  },
  {
    id: 'b_sandal_terasi',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sandal apa yang rasanya paling enak?',
    patterns: [
      /sandal\s+apa\s+yang\s+(?:rasanya\s+)?(?:paling\s+)?enak/i,
    ],
    answer: 'Sandal terasi (plesetan sambal terasi)',
    explanation: 'Plesetan dari sambal terasi menjadi sandal terasi.',
  },
  {
    id: 'b_lemari_saku',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Lemari apa yang bisa masuk ke dalam saku celana?',
    patterns: [/lemari\s+apa\s+yang\s+(?:bisa\s+)?masuk\s+(?:ke\s+dalam\s+|ke\s+)?(?:saku|kantong)/i],
    answer: 'Lemaribuan (Lima ribuan)',
    explanation: 'Plesetan "lemaribuan" (uang lima ribuan) yang bisa dimasukkan ke saku.',
  },
  {
    id: 'b_bedug_dipukul',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang tidak bersalah tapi selalu dipukul terus-menerus?',
    patterns: [
      /benda\s+apa\s+yang\s+(?:tidak\s+(?:pernah\s+)?(?:bersalah|salah)|punya\s+salah\s+apa).*dipukul/i,
    ],
    answer: 'Bedug / Gendang / Drum / Paku',
    explanation: 'Bedug, gendang, drum, atau paku dipukul sebagai fungsi pemakaiannya meski tidak bersalah.',
  },
  {
    id: 'b_uang_dilempar',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Uang seratus ribuan kalau dilempar ke keramaian jadi apa?',
    patterns: [
      /uang\s+(?:100\s*ribu|seratus\s+ribu|100\.?000)(?:an)?\s+(?:kalau|jika)\s+dilempar.*jadi\s+apa/i,
    ],
    answer: 'Jadi rebutan',
    explanation: 'Jika uang Rp100.000 dilempar di keramaian, orang-orang langsung berebut mengambilnya.',
  },
  {
    id: 'b_bintang',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang hanya terlihat di malam hari tapi menghilang saat siang hari?',
    patterns: [
      /(?:bisa\s+dilihat|terlihat|muncul)\s+(?:di|pada|saat)\s+malam\s+hari\s+(?:tapi|tetapi)\s+(?:tidak|hilang|menghilang)\s+(?:di|saat|pada)\s+siang\s+hari/i,
    ],
    answer: 'Bintang',
    explanation: 'Bintang terlihat bersinar pada malam hari dan tertutup terangnya cahaya matahari pada siang hari.',
  },
  {
    id: 'b_air_terjun',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang jatuh terus-menerus dari ketinggian tapi tidak pernah merasa sakit?',
    patterns: [
      /jatuh\s+(?:dari\s+atas|terus[-\s]menerus|terus).*tidak\s+pernah\s+(?:merasa\s+)?(?:sakit|terluka)/i,
    ],
    answer: 'Air terjun / Hujan',
    explanation: 'Air terjun dan air hujan jatuh terus dari tempat tinggi tanpa merasakan sakit.',
  },
  {
    id: 'b_korek_kepala',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Benda apa yang punya kepala tapi tidak punya otak atau leher?',
    patterns: [
      /punya\s+kepala\s+(?:tapi|tetapi)\s+tidak\s+punya\s+(?:otak|mata|leher)/i,
    ],
    answer: 'Korek api / Paku / Jarum pentul',
    explanation: 'Korek api kayu, paku, dan jarum pentul memiliki kepala namun bukan kepala makhluk hidup.',
  },
  {
    id: 'b_ban_tidak_kempes',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Ban apa yang tidak pernah bisa bocor atau kempes?',
    patterns: [/ban\s+apa\s+yang\s+tidak\s+(?:pernah\s+)?(?:bisa\s+)?(?:bocor|kempes|gembos)/i],
    answer: 'Bantal / Bantuan / Bandung / Bandeng',
    explanation: 'Kata berawalan "ban" seperti bantal, bantuan, atau Bandung bukan ban kendaraan sehingga tidak bisa kempes.',
  },
  {
    id: 'b_air_laut_asin',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa air laut rasanya asin?',
    patterns: [/kenapa\s+air\s+laut\s+(?:rasanya\s+)?asin/i],
    answer: 'Karena ikannya keringatan',
    explanation: 'Tebak-tebakan klasik receh: air laut asin karena ikannya berkeringat.',
  },
  {
    id: 'b_matahari_tenggelam',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa matahari selalu tenggelam di sore hari?',
    patterns: [/kenapa\s+matahari\s+(?:selalu\s+)?tenggelam/i],
    answer: 'Karena tidak bisa berenang',
    explanation: 'Plesetan receh: matahari tenggelam karena tidak bisa berenang.',
  },
  {
    id: 'b_pohon_kelapa_tebang',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa pohon kelapa di depan rumah harus ditebang?',
    patterns: [/kenapa\s+pohon\s+kelapa.*harus\s+ditebang/i],
    answer: 'Karena kalau dicabut berat',
    explanation: 'Tebak-tebakan klasik: pohon kelapa terlalu berat untuk dicabut, makanya ditebang.',
  },
  {
    id: 'b_sepeda_jatuh',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa sepeda tidak bisa berdiri sendiri?',
    patterns: [
      /kenapa\s+sepeda\s+tidak\s+bisa\s+berdiri\s+sendiri/i,
      /why\s+can['’]?t\s+a\s+bicycle\s+stand\s+on\s+its\s+own/i,
    ],
    answer: 'Karena two-tired (rodanya cuma dua / kecapekan)',
    explanation: 'Permainan kata bahasa Inggris "two-tired" (beroda dua / terlalu lelah).',
  },
  {
    id: 'b_kursi_dpr',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kursi apa yang membuat orang bisa lupa ingatan?',
    patterns: [/kursi\s+apa\s+yang\s+(?:bisa\s+|bikin\s+|membuat\s+).*lupa\s+ingatan/i],
    answer: 'Kursi DPR / Kursi jabatan (atau kursi goyang)',
    explanation: 'Satire/tebak-tebakan populer Indonesia mengenai kursi kekuasaan yang sering membuat lupa janji.',
  },
  {
    id: 'b_daun_telinga',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Daun apa yang tidak pernah gugur dan tidak tumbuh di pohon?',
    patterns: [
      /daun\s+apa\s+yang\s+(?:tidak\s+(?:pernah\s+)?(?:gugur|jatuh|layu)|tidak\s+tumbuh\s+di\s+pohon)/i,
    ],
    answer: 'Daun telinga / Daun pintu',
    explanation: 'Daun telinga dan daun pintu memakai istilah daun tetapi bukan bagian dari tumbuhan.',
  },
  {
    id: 'b_bel_pintu',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Bentuknya bulat kecil hitam, kalau dipencet keluar orangnya. Apakah itu?',
    patterns: [
      /bulat\s+kecil.*(?:kalau|jika)\s+dipencet\s+keluar\s+orang(?:nya)?/i,
      /dipencet\s+keluar\s+orang(?:nya)?/i,
    ],
    answer: 'Bel pintu / Bel rumah',
    explanation: 'Saat tombol bel rumah yang bulat kecil ditekan, penghuni rumah akan keluar membukakan pintu.',
  },
  {
    id: 'b_tukang_becak',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Ketika sedang naik mobil tidak terlihat, tapi saat naik kendaraan ini penumpangnya di depan dan pengemudinya di belakang. Apakah itu?',
    patterns: [
      /penumpang(?:nya)?\s+di\s+depan.*(?:sopir|pengemudi)(?:nya)?\s+di\s+belakang/i,
    ],
    answer: 'Becak',
    explanation: 'Pada becak kayuh tradisional, penumpang duduk di bak depan sementara pengayuhnya berada di belakang.',
  },

  // ============================================================================
  // 4. HEWAN_PLESETAN (Tebak-Tebakan Hewan & Plesetan Populer Discord)
  // ============================================================================
  {
    id: 'h_katak_beradik',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Hewan apa yang bersaudara?',
    patterns: [
      /hewan\s+apa\s+yang\s+bersaudara/i,
      /hewan\s+(?:yang\s+)?punya\s+saudara/i,
      /binatang\s+apa\s+yang\s+bersaudara/i,
    ],
    answer: 'Katak beradik',
    explanation: 'Plesetan dari "kakak beradik" menjadi "katak beradik".',
  },
  {
    id: 'h_lelelawar',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Lele apa yang bisa terbang?',
    patterns: [/lele\s+apa\s+yang\s+(?:bisa\s+)?terbang/i],
    answer: 'Lelelawar (Kelelawar)',
    explanation: 'Plesetan nama ikan lele dan kelelawar menjadi "Lelelawar".',
  },
  {
    id: 'h_lelepon_umum',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Lele apa yang biasa ada di pinggir jalan?',
    patterns: [/lele\s+apa\s+yang\s+(?:sering\s+|biasa\s+)?(?:ada\s+)?di\s+pinggir\s+jalan/i],
    answer: 'Lelepon umum (Telepon umum)',
    explanation: 'Plesetan dari "telepon umum" menjadi "lelepon umum".',
  },
  {
    id: 'h_semute',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Hewan apa yang paling hening dan tidak bersuara?',
    patterns: [
      /(?:hewan|binatang)\s+apa\s+yang\s+(?:paling\s+)?(?:hening|diam|sunyi|tidak\s+bersuara)/i,
    ],
    answer: 'Semute (Semut)',
    explanation: 'Plesetan dari kata Inggris "mute" (hening/bisu) pada kata "Semut" -> "Semute".',
  },
  {
    id: 'h_sapiderman',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sapi apa yang bisa nempel di tembok?',
    patterns: [/sapi\s+apa\s+yang\s+(?:bisa\s+)?(?:me)?nempel\s+di\s+(?:tembok|dinding)/i],
    answer: 'Sapiderman (Spider-Man)',
    explanation: 'Plesetan dari Spider-Man menjadi "Sapiderman".',
  },
  {
    id: 'h_sapidol',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sapi apa yang bisa dipakai untuk menulis di papan tulis?',
    patterns: [/sapi\s+apa\s+yang\s+(?:bisa\s+)?(?:dipakai\s+|buat\s+)?(?:untuk\s+)?(?:me)?nulis/i],
    answer: 'Sapidol (Spidol)',
    explanation: 'Plesetan dari "spidol" menjadi "sapidol".',
  },
  {
    id: 'h_ikan_paus',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Ikan apa yang suka berhenti?',
    patterns: [/ikan\s+apa\s+yang\s+(?:suka\s+|bisa\s+)?berhenti/i],
    answer: 'Ikan paus (Pause)',
    explanation: 'Plesetan dari kata bahasa Inggris "pause" (berhenti sebentar) dan ikan paus.',
  },
  {
    id: 'h_ikan_teri_mata',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Ikan apa yang matanya sangat banyak?',
    patterns: [/ikan\s+apa\s+yang\s+matanya\s+(?:paling\s+|sangat\s+)?banyak/i],
    answer: 'Ikan teri sekilo',
    explanation: 'Dalam satu kilo ikan teri terdapat ratusan ekor ikan yang semuanya bermata dua.',
  },
  {
    id: 'h_bebek_stang',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Bebek apa yang jalannya selalu belok ke kiri terus?',
    patterns: [/bebek\s+apa\s+yang\s+jalannya\s+(?:selalu\s+)?(?:belok|muter)\s+(?:ke\s+)?kiri/i],
    answer: 'Bebek dikunci stang (Motor bebek)',
    explanation: 'Motor bebek yang dikunci setangnya selalu mengarah ke kiri.',
  },
  {
    id: 'h_bebek_goreng_b',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa bebek goreng rasanya enak?',
    patterns: [/kenapa\s+bebek\s+goreng\s+(?:rasanya\s+)?enak/i],
    answer: 'Karena ada huruf B-nya (kalau tidak ada jadi eek goreng)',
    explanation: 'Plesetan kata "bebek" yang bila huruf B-nya dihilangkan berubah menjadi "eek".',
  },
  {
    id: 'h_kudaki',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kuda apa yang paling bikin capek?',
    patterns: [/kuda\s+apa\s+yang\s+(?:paling\s+)?(?:bikin\s+|membuat\s+)?(?:capek|lelah)/i],
    answer: 'Kudaki gunung sambil jongkok',
    explanation: 'Plesetan "kuda" menjadi "ku daki" gunung sambil jongkok.',
  },
  {
    id: 'h_gajah_terbang',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kalau ada gajah terbang kelihatan apanya?',
    patterns: [/(?:kalau\s+ada\s+|jika\s+)?gajah\s+terbang\s+(?:kelihatan|terlihat)\s+apanya/i],
    answer: 'Kelihatan bohongnya',
    explanation: 'Gajah tidak bisa terbang, sehingga pernyataan gajah terbang pasti bohong.',
  },
  {
    id: 'h_gajah_pesek',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Gajah apa yang belalainya pendek?',
    patterns: [/gajah\s+apa\s+yang\s+belalainya\s+pendek/i],
    answer: 'Gajah pesek',
    explanation: 'Tebak-tebakan klasik receh: gajah berbelalai pendek disebut gajah pesek.',
  },
  {
    id: 'h_gajah_kulkas',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'RIDDLE',
    sampleQuestion: 'Bagaimana cara memasukkan gajah ke dalam kulkas dalam 3 langkah?',
    patterns: [/(?:bagaimana\s+)?cara\s+memasukkan\s+gajah\s+ke\s+(?:dalam\s+)?kulkas/i],
    answer: 'Buka kulkas, masukkan gajah, tutup kulkas',
    explanation: 'Teka-teki logika tiga langkah sederhana: buka pintu, masukkan gajah, tutup pintu.',
  },
  {
    id: 'h_jerapah_kulkas',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'RIDDLE',
    sampleQuestion: 'Bagaimana cara memasukkan jerapah ke dalam kulkas dalam 4 langkah?',
    patterns: [/(?:bagaimana\s+)?cara\s+memasukkan\s+jerapah\s+ke\s+(?:dalam\s+)?kulkas/i],
    answer: 'Buka kulkas, keluarkan gajah, masukkan jerapah, tutup kulkas',
    explanation: 'Harus mengeluarkan gajah terlebih dahulu sebelum memasukkan jerapah ke dalam kulkas.',
  },
  {
    id: 'h_ayam_merem',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa ayam kalau berkokok matanya selalu merem?',
    patterns: [/kenapa\s+ayam\s+(?:kalau|saat|ketika)\s+berkokok\s+matanya\s+(?:selalu\s+)?(?:merem|terpejam|tertutup)/i],
    answer: 'Karena sudah hafal liriknya',
    explanation: 'Tebak-tebakan receh: ayam menutup mata saat berkokok karena sudah hafal liriknya.',
  },
  {
    id: 'h_udang_2_huruf',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Hewan apa yang namanya terdiri dari 2 huruf?',
    patterns: [/(?:hewan|binatang)\s+apa\s+yang\s+(?:namanya\s+)?(?:cuma\s+|hanya\s+|terdiri\s+dari\s+)?(?:2|dua)\s+huruf/i],
    answer: 'Udang (U dan G)',
    explanation: 'Plesetan ejaan: "U-da-n-g" dibaca huruf U dan G saja.',
  },
  {
    id: 'h_ikan_1_huruf',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Hewan apa yang namanya cuma 1 huruf?',
    patterns: [/(?:hewan|binatang)\s+apa\s+yang\s+(?:namanya\s+)?(?:cuma\s+|hanya\s+)?(?:1|satu)\s+huruf/i],
    answer: 'Ikan (I-kan)',
    explanation: 'Plesetan pelafalan huruf "I-kan".',
  },
  {
    id: 'h_beruang_kaya',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Hewan apa yang paling kaya raya?',
    patterns: [/(?:hewan|binatang)\s+apa\s+yang\s+(?:paling\s+)?kaya/i],
    answer: 'Beruang (Ber-uang)',
    explanation: 'Plesetan kata "beruang" yang terdengar seperti "ber-uang" (memiliki banyak uang).',
  },
  {
    id: 'h_belalang_sembah',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Hewan apa yang paling taat berdoa atau religius?',
    patterns: [/(?:hewan|binatang)\s+apa\s+yang\s+(?:paling\s+)?(?:religius|rajin\s+berdoa|taat\s+(?:berdoa|ibadah))/i],
    answer: 'Belalang sembah',
    explanation: 'Belalang sembah (praying mantis) tampak seolah sedang menengadahkan tangan berdoa.',
  },
  {
    id: 'h_kaki_seribu_belok',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Kaki seribu kalau belok ke kiri kakinya tinggal berapa?',
    patterns: [/kaki\s+seribu\s+(?:kalau|jika)\s+belok/i],
    answer: 'Tetap 1000 (seribu)',
    explanation: 'Kaki seribu yang berbelok ke kiri tidak kehilangan kakinya, sehingga tetap berjumlah 1000.',
  },
  {
    id: 'h_cicak_napas',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Cicak apa yang paling berbahaya dan bisa mematikan?',
    patterns: [/cicak\s+apa\s+yang\s+(?:paling\s+)?(?:berbahaya|mematikan|bikin\s+mati)/i],
    answer: 'Cicak napas (Sesak napas)',
    explanation: 'Plesetan dari "sesak napas" menjadi "cicak napas".',
  },
  {
    id: 'h_kebogor',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kebo apa yang paling bikin capek?',
    patterns: [/kebo\s+apa\s+yang\s+(?:paling\s+)?(?:bikin|membuat)\s+(?:capek|lelah)/i],
    answer: 'Kebogor jalan kaki',
    explanation: 'Plesetan "kebo" menjadi "ke Bogor" dengan berjalan kaki.',
  },
  {
    id: 'h_monyet_angkot',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Monyet apa yang suka berdiri di pinggir jalan?',
    patterns: [/monyet\s+apa\s+yang\s+(?:suka\s+)?(?:ada\s+|berdiri\s+)?di\s+pinggir\s+jalan/i],
    answer: 'Monyetop angkot (Menyetop angkot)',
    explanation: 'Plesetan "menyetop angkot" menjadi "monyetop angkot".',
  },
  {
    id: 'h_kutukan',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kutu apa yang paling menakutkan?',
    patterns: [/kutu\s+apa\s+yang\s+(?:paling\s+)?(?:menakutkan|mengerikan|ditakuti)/i],
    answer: 'Kutukan',
    explanation: 'Plesetan kata berawalan "kutu" menjadi "kutukan".',
  },
  {
    id: 'h_gajahat',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Gajah apa yang paling baik hati?',
    patterns: [/gajah\s+apa\s+yang\s+(?:paling\s+)?baik\s+hati/i],
    answer: 'Gajahat (Gak jahat)',
    explanation: 'Plesetan dari "gak jahat" (tidak jahat) menjadi "gajahat".',
  },
  {
    id: 'h_ayam_semesta',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Ayam apa yang ukurannya paling besar di dunia?',
    patterns: [/ayam\s+apa\s+yang\s+(?:ukurannya\s+)?paling\s+besar/i],
    answer: 'Ayam semesta (Alam semesta)',
    explanation: 'Plesetan dari "alam semesta" menjadi "ayam semesta".',
  },
  {
    id: 'h_kopiting',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kopi apa yang bisa mencapit atau menggigit?',
    patterns: [/kopi\s+apa\s+yang\s+(?:bisa\s+)?(?:menggigit|mencapit|nyapit)/i],
    answer: 'Kopiting (Kepiting)',
    explanation: 'Plesetan dari hewan laut "kepiting" menjadi "kopiting".',
  },
  {
    id: 'h_semut_kesemutan',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Apa bedanya manusia dengan semut?',
    patterns: [/apa\s+bedanya\s+(?:manusia|orang)\s+(?:dengan|dan|sama)\s+semut/i],
    answer: 'Manusia bisa kesemutan, semut tidak bisa keorangan',
    explanation: 'Permainan kata "kesemutan" yang hanya dialami manusia.',
  },
  {
    id: 'h_kera_mik',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kera apa yang selalu diinjak-injak orang di dalam rumah?',
    patterns: [/kera\s+apa\s+yang\s+(?:selalu\s+|sering\s+)?diinjak/i],
    answer: 'Keramik',
    explanation: 'Plesetan kata berawalan "kera" menjadi "keramik" lantai.',
  },
  {
    id: 'h_nyamuk_bensin',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa nyamuk kalau terbang bunyinya ngiiing?',
    patterns: [/kenapa\s+nyamuk\s+(?:kalau\s+terbang\s+)?bunyinya\s+ngi+ng/i],
    answer: 'Karena minumnya darah (kalau minum bensin bunyinya brummm)',
    explanation: 'Tebak-tebakan klasik receh tentang suara nyamuk.',
  },
  {
    id: 'h_babi_bintang_iklan',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kambing apa yang paling hitam dan tidak terlihat di malam hari?',
    patterns: [/kambing\s+apa\s+yang\s+(?:paling\s+)?hitam/i],
    answer: 'Kambing hitam',
    explanation: 'Ungkapan idiomatik "kambing hitam" (orang yang dipersalahkan).',
  },
  {
    id: 'h_tikus_kantor',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Tikus apa yang paling ditakuti negara karena merugikan uang rakyat?',
    patterns: [/tikus\s+apa\s+yang\s+.*(?:suka\s+makan\s+uang|korupsi|berdasi|merugikan\s+uang\s+rakyat)/i],
    answer: 'Tikus berdasi (Koruptor)',
    explanation: 'Istilah kiasan populer untuk pelaku korupsi.',
  },

  // ============================================================================
  // 5. MAKANAN_BUAH_PLESETAN (Buah, Sayur, Makanan & Minuman)
  // ============================================================================
  {
    id: 'm_kembang_cool',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sayur apa yang paling dingin dan keren?',
    patterns: [/sayur\s+apa\s+yang\s+(?:paling\s+)?(?:dingin|keren)/i],
    answer: 'Kembang kol (Kembang cool)',
    explanation: 'Plesetan bunyi "kol" dengan kata bahasa Inggris "cool".',
  },
  {
    id: 'm_wortel_wartel',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sayur apa yang bisa dipakai buat menelepon?',
    patterns: [/sayur\s+apa\s+yang\s+(?:bisa\s+)?(?:dipakai\s+)?(?:buat\s+|untuk\s+)?(?:me)?nel(?:e)?pon/i],
    answer: 'Wortel (Wartel)',
    explanation: 'Plesetan dari warung telekomunikasi ("wartel") menjadi "wortel".',
  },
  {
    id: 'm_kolplay',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sayur apa yang jago nyanyi dan punya band terkenal?',
    patterns: [/sayur\s+apa\s+yang\s+(?:bisa|jago|pintar|suka)\s+(?:ber)?nyanyi/i],
    answer: 'Kolplay (Coldplay)',
    explanation: 'Plesetan nama band dunia Coldplay dengan sayuran kol menjadi "Kolplay".',
  },
  {
    id: 'm_sambal_ban',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sambal apa yang adanya di pinggir jalan?',
    patterns: [/sambal\s+apa\s+yang\s+(?:ada(?:nya)?\s+)?di\s+pinggir\s+jalan/i],
    answer: 'Sambal ban (Tambal ban)',
    explanation: 'Plesetan dari kios "tambal ban" menjadi "sambal ban".',
  },
  {
    id: 'm_nasi_hat',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Nasi apa yang tidak pernah bisa basi walaupun disimpan bertahun-tahun?',
    patterns: [/nasi\s+apa\s+yang\s+tidak\s+(?:pernah\s+)?(?:bisa\s+)?basi/i],
    answer: 'Nasihat',
    explanation: 'Nasihat bukan makanan sehingga tidak pernah basi.',
  },
  {
    id: 'm_tempe_leng',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Tempe apa yang paling menyakitkan jika terkena pipi?',
    patterns: [/tempe\s+apa\s+yang\s+(?:paling\s+)?(?:menyakitkan|sakit)/i],
    answer: 'Tempeleng',
    explanation: 'Plesetan kata berawalan "tempe" menjadi "tempeleng" (tamparan).',
  },
  {
    id: 'm_srikaya',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Buah apa yang paling kaya?',
    patterns: [/buah\s+apa\s+yang\s+(?:paling\s+)?kaya/i],
    answer: 'Srikaya',
    explanation: 'Buah srikaya mengandung kata "kaya".',
  },
  {
    id: 'm_buaya_berbahaya',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Buah apa yang paling berbahaya dan punya gigi tajam?',
    patterns: [/buah\s+apa\s+yang\s+(?:paling\s+)?(?:berbahaya|galak|punya\s+gigi)/i],
    answer: 'Buahaya (Buaya)',
    explanation: 'Plesetan kata "buaya" menjadi "buah-aya".',
  },
  {
    id: 'm_jamur_jambu',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Jam apa yang bisa dimakan dan tidak menunjukkan waktu?',
    patterns: [/jam\s+apa\s+yang\s+(?:bisa|enak)\s+dimakan/i],
    answer: 'Jambu / Jamur',
    explanation: 'Jambu dan jamur diawali kata "jam" namun merupakan buah dan bahan makanan.',
  },
  {
    id: 'm_pisang_panas',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Pisang apa yang paling panas?',
    patterns: [/pisang\s+apa\s+yang\s+(?:paling\s+)?panas/i],
    answer: 'Pisang goreng baru diangkat dari penggorengan',
    explanation: 'Tebak-tebakan klasik receh: pisang goreng yang baru matang.',
  },
  {
    id: 'm_buah_tangan',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Buah apa yang bukan berasal dari pohon melainkan dibawa sepulang bepergian?',
    patterns: [/buah\s+apa\s+yang\s+.*dibawa\s+(?:saat|waktu|sepulang)\s+(?:bepergian|liburan|pulang)/i],
    answer: 'Buah tangan (Oleh-oleh)',
    explanation: 'Buah tangan adalah ungkapan bahasa Indonesia yang berarti oleh-oleh.',
  },
  {
    id: 'm_eskripsi',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Es apa yang paling ditakuti oleh mahasiswa tingkat akhir?',
    patterns: [/\bes\s+apa\s+yang\s+(?:paling\s+)?ditakuti\s+(?:oleh\s+)?mahasiswa/i],
    answer: 'Eskripsi (Skripsi)',
    explanation: 'Plesetan "skripsi" menjadi "es-kripsi".',
  },
  {
    id: 'm_es_teler',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Es apa yang tidak pernah kuat berdiri karena pusing?',
    patterns: [/\bes\s+apa\s+yang\s+.*(?:pusing|pingsan|mabuk)/i],
    answer: 'Es teler',
    explanation: 'Minuman es teler menggunakan kata "teler" (pusing/hilang kesadaran).',
  },
  {
    id: 'm_telur_asin',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Telur apa yang paling ditakuti dan punya tato?',
    patterns: [/telur\s+apa\s+yang\s+(?:paling\s+)?(?:sangar|ditakuti|bertato|punya\s+tato)/i],
    answer: 'Telur asin (ada cap/tato-nya)',
    explanation: 'Telur asin kerap memiliki cap stempel warna biru di cangkangnya.',
  },
  {
    id: 'm_tahu_diri',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Tahu apa yang paling besar di seluruh dunia?',
    patterns: [/tahu\s+apa\s+yang\s+(?:paling\s+)?besar/i],
    answer: 'Tahu isi semesta / Tahu bulat',
    explanation: 'Tahu isi semesta (plesetan tahu isi) atau tahu bulat yang digoreng dadakan.',
  },

  // ============================================================================
  // 6. KATA_HURUF_KREATIF (Huruf, Kata, Ortografi, Kota & Plesetan Bahasa)
  // ============================================================================
  {
    id: 'h_kota_sendiri',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kota apa yang selalu merasa kesepian karena sendirian?',
    patterns: [/kota\s+apa\s+yang\s+(?:selalu\s+)?(?:merasa\s+)?(?:sendirian|kesepian|jomblo)/i],
    answer: 'Solo',
    explanation: 'Kota Solo (Surakarta) namanya sama dengan kata "solo" yang berarti sendirian.',
  },
  {
    id: 'h_kota_bapak',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kota apa yang penduduknya banyak bapak-bapak?',
    patterns: [/kota\s+apa\s+yang\s+(?:penduduknya\s+|isinya\s+)?(?:banyak|penuh)\s+bapak-bapak/i],
    answer: 'Purwodaddy (Purwodadi)',
    explanation: 'Plesetan akhiran nama kota Purwodadi dengan kata "daddy" (ayah/bapak).',
  },
  {
    id: 'h_negara_banjir',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Negara apa yang namanya kedengaran selalu kebanjiran?',
    patterns: [/^(?!.*\b(?:sering|dilanda|terparah|terdampak|bencana|korban|akibat|iklim|dataran\s+rendah)\b).*negara\s+apa\s+yang\s+.*(?:kebanjiran|banjir)/i],
    answer: 'Bahrain (Bah + rain)',
    explanation: 'Plesetan kata "bah" (banjir) dan "rain" (hujan) pada nama negara Bahrain.',
  },
  {
    id: 'h_negara_bersih',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Negara apa yang paling siap menyambut tamu?',
    patterns: [/negara\s+apa\s+yang\s+(?:paling\s+)?siap\s+(?:atau\s+sedia|menyambut)/i],
    answer: 'Swedia (Sedia)',
    explanation: 'Plesetan bunyi nama negara Swedia dengan kata "sedia".',
  },
  {
    id: 'h_huruf_dingin',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Huruf apa yang selalu kedinginan?',
    patterns: [/huruf\s+apa\s+yang\s+(?:paling\s+|selalu\s+)?(?:dingin|kedinginan)/i],
    answer: 'Huruf B (karena berada di tengah AC: A-B-C)',
    explanation: 'Dalam urutan alfabet, huruf B terletak di antara huruf A dan C (AC = pendingin ruangan).',
  },
  {
    id: 'h_huruf_jauh',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Huruf apa yang paling jauh?',
    patterns: [/huruf\s+apa\s+yang\s+paling\s+jauh/i],
    answer: 'Huruf U (Ujung)',
    explanation: 'Tebak-tebakan klasik huruf alfabet: huruf U (ujung).',
  },
  {
    id: 'h_bulan_langit',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Bulan apa yang tidak pernah tertulis di dalam kalender?',
    patterns: [/bulan\s+apa\s+yang\s+tidak\s+(?:pernah\s+)?(?:ada|tertulis)\s+di\s+(?:dalam\s+)?kalender/i],
    answer: 'Bulan purnama / Bulan sabit',
    explanation: 'Bulan purnama dan bulan sabit adalah fase benda langit, bukan nama bulan kalender.',
  },
  {
    id: 'h_tanggal_gigi',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Tanggal apa yang tidak pernah tercantum di kalender?',
    patterns: [/tanggal\s+apa\s+yang\s+tidak\s+(?:pernah\s+)?(?:ada|tercantum)\s+di\s+(?:dalam\s+)?kalender/i],
    answer: 'Tanggal gigi (Gigi tanggal)',
    explanation: 'Kata "tanggal" berarti lepas/copot pada gigi yang tanggal, bukan penanggalan kalender.',
  },
  {
    id: 'h_bedanya_sarung_kotak',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Apa bedanya sarung dan kotak?',
    patterns: [/apa\s+bedanya\s+sarung\s+(?:sama|dan|dengan)\s+kotak/i],
    answer: 'Sarung bisa bermotif kotak-kotak, kotak tidak bisa bermotif sarung-sarung',
    explanation: 'Tebak-tebakan klasik perbedaan motif kain sarung kotak-kotak.',
  },
  {
    id: 'h_surat_tilang',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Surat apa yang paling malas dibaca oleh pengendara motor?',
    patterns: [/surat\s+apa\s+yang\s+(?:paling\s+)?(?:malas|tidak\s+enak|ditakuti)\s+(?:dibaca|diterima)\s+(?:pengendara)?/i],
    answer: 'Surat tilang',
    explanation: 'Pengendara kendaraan bermotor selalu menghindari surat tilang.',
  },
  {
    id: 'h_bola_emon',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Bola apa yang mirip kucing berwarna biru?',
    patterns: [/bola\s+apa\s+yang\s+mirip\s+kucing/i],
    answer: 'Bolaemon (Doraemon)',
    explanation: 'Plesetan nama tokoh kartun kucing robot Doraemon menjadi Bolaemon.',
  },
  {
    id: 'h_bola_dunia',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'RIDDLE',
    sampleQuestion: 'Bola apa yang paling besar yang bisa dipegang di atas meja?',
    patterns: [/bola\s+apa\s+yang\s+paling\s+besar.*(?:meja|peta|dunia)/i],
    answer: 'Bola dunia (Globe)',
    explanation: 'Globe disebut bola dunia dan menggambarkan seluruh planet Bumi dalam ukuran miniatur.',
  },
  {
    id: 'h_rumah_siput',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'RIDDLE',
    sampleQuestion: 'Rumah apa yang selalu ikut berjalan ke mana pun pemiliknya pergi?',
    patterns: [/rumah\s+apa\s+yang\s+(?:selalu\s+)?(?:ikut\s+)?(?:bisa\s+)?(?:ber)?jalan/i],
    answer: 'Rumah siput / Keong (Cangkang)',
    explanation: 'Siput dan keong membawa cangkang rumahnya kemanapun mereka bergerak.',
  },
  {
    id: 'h_awal_malam',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Aku muncul sekali dalam semenit, dua kali dalam momen, tapi tidak pernah muncul dalam seribu tahun. Apakah aku?',
    patterns: [
      /sekali\s+dalam\s+semenit.*dua\s+kali\s+dalam\s+momen.*seribu\s+tahun/i,
      /once\s+in\s+a\s+minute.*twice\s+in\s+a\s+moment.*never\s+in\s+a\s+thousand\s+years/i,
    ],
    answer: "Huruf 'M'",
    explanation: 'Secara ejaan huruf, kata "seMenit" mengandung 1 huruf M, "MoMen" mengandung 2 huruf M, dan "seribu tahun" tidak mengandung huruf M.',
  },
  {
    id: 'h_kota_tanpa_penduduk',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kota apa yang tidak punya penduduk tapi selalu ada di dalam peta?',
    patterns: [
      /kota\s+apa\s+yang\s+tidak\s+punya\s+(?:penduduk|orang|penghuni)/i,
    ],
    answer: 'Kota di atas peta',
    explanation: 'Nama kota pada peta hanyalah tulisan simbol tanpa penduduk sungguhan di atas kertas.',
  },
  {
    id: 'h_salah_eja_selalu',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Kata apa di kamus yang selalu ditulis atau dieja "SALAH"?',
    patterns: [
      /kata\s+apa\s+(?:di\s+kamus\s+)?yang\s+selalu\s+(?:ditulis|dieja).*(?:salah|"salah")/i,
      /which\s+word\s+in\s+the\s+dictionary\s+is\s+spelled\s+incorrectly/i,
    ],
    answer: 'Kata "SALAH"',
    explanation: 'Kata yang memang berbunyi "salah" selalu dieja S-A-L-A-H.',
  },
  {
    id: 'h_orang_gila_sandal',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa baju warna merah kalau terkena air tetap menjadi basah?',
    patterns: [/kenapa\s+baju.*kena\s+air.*jadi\s+basah/i],
    answer: 'Karena sifat air memang membasahi benda',
    explanation: 'Secara harfiah dan tebak-tebakan sederhana, benda kain yang terkena air pasti basah.',
  },

  // ============================================================================
  // 7. EKSPANSI LANJUTAN: KLASIK, JEBAKAN & PLESETAN DISCORD POPULER
  // ============================================================================
  {
    id: 'e_awan',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku bisa terbang tanpa sayap dan menangis tanpa mata. Ke mana pun aku pergi kegelapan mengikutiku. Apakah aku?',
    patterns: [
      /terbang\s+tanpa\s+sayap.*menangis\s+tanpa\s+mata/i,
      /fly\s+without\s+wings.*cry\s+without\s+eyes/i,
    ],
    answer: 'Awan (Cloud)',
    explanation: 'Awan melayang di langit tanpa sayap, menurunkan hujan (menangis) tanpa mata, dan menaungi bumi dengan bayangannya.',
  },
  {
    id: 'e_api',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Beri aku makan maka aku akan hidup, tapi beri aku minum air maka aku akan mati. Apakah aku?',
    patterns: [
      /beri\s+aku\s+makan.*aku\s+(?:akan\s+)?hidup.*beri\s+aku\s+minum.*aku\s+(?:akan\s+)?mati/i,
      /feed\s+me\s+and\s+i\s+live.*give\s+me\s+a\s+drink\s+and\s+i\s+die/i,
    ],
    answer: 'Api (Fire)',
    explanation: 'Api membesar saat diberi bahan bakar, namun padam (mati) ketika disiram air.',
  },
  {
    id: 'e_kegelapan',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Semakin banyak ia ada di ruangan, semakin sedikit yang bisa kamu lihat. Apakah itu?',
    patterns: [
      /(?:semakin|makin)\s+banyak\s+(?:ia|dia|itu)?\s*(?:ada)?.*(?:semakin|makin)\s+sedikit\s+(?:yang\s+)?bisa\s+(?:kamu\s+)?lihat/i,
      /the\s+more\s+of\s+this\s+there\s+is[,\s]+the\s+less\s+you\s+see/i,
    ],
    answer: 'Kegelapan (Darkness)',
    explanation: 'Semakin pekat dan banyak kegelapan di suatu tempat, semakin sedikit benda yang dapat terlihat.',
  },
  {
    id: 'e_napas',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku lebih ringan dari bulu, tetapi bahkan orang terkuat di dunia tidak bisa menahanku lebih dari beberapa menit. Apakah aku?',
    patterns: [
      /(?:lebih\s+)?ringan\s+dari\s+(?:sehelai\s+)?bulu.*tidak\s+bisa\s+menahan(?:ku)?\s+(?:lebih\s+dari|selama)/i,
      /lighter\s+than\s+a\s+feather.*strongest\s+(?:person|man).*can['’]?t\s+hold/i,
    ],
    answer: 'Napas (Breath)',
    explanation: 'Napas sangat ringan seperti udara, namun tidak ada manusia yang sanggup menahan napas terlalu lama.',
  },
  {
    id: 'e_sungai_ranjang',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Aku punya ranjang tapi tidak pernah tidur, punya mulut tapi tidak pernah makan. Apakah aku?',
    patterns: [
      /punya\s+(?:ranjang|tempat\s+tidur)\s+(?:tapi|tetapi)\s+tidak\s+(?:pernah\s+)?tidur.*mulut.*tidak\s+(?:pernah\s+)?makan/i,
      /has\s+a\s+bed\s+but\s+never\s+sleeps.*mouth\s+but\s+never\s+eats/i,
    ],
    answer: 'Sungai (River)',
    explanation: 'Sungai memiliki dasar sungai (riverbed) dan muara/mulut sungai (river mouth) tanpa pernah tidur atau makan.',
  },
  {
    id: 'e_jalan_raya',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang melewati banyak kota dan bukit tetapi tidak pernah bergerak dari tempatnya?',
    patterns: [
      /melewati\s+(?:banyak\s+)?kota\s+dan\s+bukit\s+(?:tapi|tetapi)\s+tidak\s+(?:pernah\s+)?bergerak/i,
      /goes\s+through\s+cities\s+and\s+fields[,\s]+but\s+never\s+moves/i,
    ],
    answer: 'Jalan raya (Road)',
    explanation: 'Jalan membentang melewati berbagai kota dan perbukitan secara diam tanpa berpindah.',
  },
  {
    id: 'e_pagar',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang mengelilingi seluruh halaman rumah tanpa pernah bergerak sama sekali?',
    patterns: [
      /(?:mengelilingi|melingkari)\s+(?:seluruh\s+)?(?:halaman|kebun|pekarangan).*(?:tidak|tanpa)\s+(?:pernah\s+)?bergerak/i,
      /runs\s+all\s+around\s+a\s+backyard[,\s]+yet\s+never\s+moves/i,
    ],
    answer: 'Pagar (Fence)',
    explanation: 'Pagar mengelilingi pekarangan atau halaman secara diam tanpa bergerak.',
  },
  {
    id: 'e_cahaya',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang dapat mengisi seluruh ruangan tanpa memakan ruang atau tempat sedikit pun?',
    patterns: [
      /mengisi\s+(?:seluruh\s+)?ruangan\s+tanpa\s+memakan\s+(?:tempat|ruang)/i,
      /fills\s+a\s+room\s+but\s+takes\s+up\s+no\s+space/i,
    ],
    answer: 'Cahaya (Light)',
    explanation: 'Cahaya menerangi dan memenuhi isi ruangan tanpa memiliki volume atau memakan tempat fisik.',
  },
  {
    id: 'e_bank_cabang',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang punya banyak cabang tetapi tidak punya batang, daun, maupun buah?',
    patterns: [
      /(?:punya|memiliki)\s+banyak\s+cabang\s+(?:tapi|tetapi)\s+tidak\s+(?:punya|memiliki)\s+(?:batang|daun|akar|buah)/i,
      /has\s+many\s+branches\s+but\s+no\s+(?:fruit|trunk|leaves)/i,
    ],
    answer: 'Bank',
    explanation: 'Bank memiliki kantor cabang di mana-mana meskipun bukan pohon.',
  },
  {
    id: 'e_jam_mati',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Jam apa yang menunjukkan waktu yang tepat tepat dua kali dalam sehari?',
    patterns: [
      /jam\s+(?:apa|mana)\s+yang\s+menunjukkan\s+waktu\s+(?:yang\s+)?tepat.*dua\s+kali\s+(?:sehari|dalam\s+sehari)/i,
      /broken\s+clock.*right\s+twice\s+a\s+day/i,
    ],
    answer: 'Jam mati (Jam rusak)',
    explanation: 'Jam analog yang jarumnya berhenti akan tepat menunjuk angka yang benar dua kali dalam 24 jam.',
  },
  {
    id: 'e_bel_telepon',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang tidak pernah bertanya tetapi selalu dijawab?',
    patterns: [
      /tidak\s+pernah\s+bertanya\s+(?:tapi|tetapi)\s+(?:selalu|sering)\s+dijawab/i,
      /never\s+asks\s+a\s+question\s+but\s+(?:is\s+)?often\s+answered/i,
    ],
    answer: 'Bel pintu / Telepon',
    explanation: 'Saat bel pintu atau telepon berdering, orang langsung menjawab/membukanya meski tidak ada pertanyaan kata-kata.',
  },
  {
    id: 'e_siku_tangan',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Apa yang bisa kamu pegang dengan tangan kananmu, tetapi tidak pernah bisa kamu pegang dengan tangan kirimu?',
    patterns: [
      /(?:pegang|memegang).*tangan\s+kanan.*tidak\s+(?:pernah\s+)?bisa.*tangan\s+kiri/i,
      /hold\s+in\s+your\s+right\s+hand.*never\s+in\s+your\s+left/i,
    ],
    answer: 'Siku kiri (Tangan kiri sendiri)',
    explanation: 'Tangan kanan dapat memegang tangan/siku kiri, sedangkan tangan kiri tidak bisa memegang siku atau dirinya sendiri.',
  },
  {
    id: 'e_jagung',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang kamu buang bagian luarnya lalu masak bagian dalamnya, kemudian kamu makan bagian luarnya dan membuang bagian dalamnya?',
    patterns: [
      /buang\s+(?:bagian\s+)?luarnya.*masak\s+(?:bagian\s+)?dalamnya.*makan\s+(?:bagian\s+)?luarnya.*buang\s+(?:bagian\s+)?dalamnya/i,
      /throw\s+away\s+the\s+outside.*cook\s+the\s+inside.*eat\s+the\s+outside.*throw\s+away\s+the\s+inside/i,
    ],
    answer: 'Jagung (Corn on the cob)',
    explanation: 'Kulit jagung dibuang, tongkol jagung dimasak, biji luarnya dimakan, lalu bonggol dalamnya dibuang.',
  },
  {
    id: 'e_kuda_sepatu',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Hewan apa yang selalu tidur dengan sepatunya tetap terpasang?',
    patterns: [
      /(?:apa\s+yang|hewan\s+apa\s+yang)\s+selalu\s+tidur\s+dengan\s+sepatu/i,
      /sleeps\s+with\s+its\s+shoes\s+on/i,
    ],
    answer: 'Kuda (Tapal kuda)',
    explanation: 'Kuda memakai tapal besi (sepatu kuda) yang terpaku di kukunya bahkan saat tidur.',
  },
  {
    id: 'e_queue',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kata bahasa Inggris apa yang tetap dibaca persis sama meskipun empat huruf terakhirnya dihapus?',
    patterns: [
      /kata\s+(?:bahasa\s+inggris\s+)?apa.*tetap\s+(?:dibaca|diucapkan).*sama.*(?:4|empat)\s+huruf\s+terakhir(?:nya)?\s+dihapus/i,
      /word.*pronounced\s+the\s+same.*last\s+four\s+letters/i,
    ],
    answer: 'Queue',
    explanation: 'Kata "Queue" tetap berbunyi seperti huruf "Q" meski empat huruf terakhirnya ("ueue") dihapus.',
  },
  {
    id: 'e_ilmu_dibagi',
    categoryGroup: 'KLASIK_PARADOKS',
    classification: 'RIDDLE',
    sampleQuestion: 'Apa yang semakin sering kamu bagikan kepada orang lain justru tidak pernah berkurang bahkan bertambah?',
    patterns: [
      /(?:semakin|makin)\s+(?:sering\s+|banyak\s+)?(?:kamu\s+)?bagi(?:kan)?.*(?:tidak\s+(?:pernah\s+)?berkurang|malah\s+bertambah|semakin\s+banyak)/i,
    ],
    answer: 'Ilmu pengetahuan / Kebaikan / Kebahagiaan',
    explanation: 'Membagikan ilmu pengetahuan atau kebahagiaan tidak mengurangi apa yang kita miliki, justru memperluas manfaatnya.',
  },
  {
    id: 'e_botak_hujan',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Seorang pria berjalan di tengah hujan deras tanpa payung dan tanpa topi, tetapi tidak sehelai pun rambutnya yang basah. Mengapa?',
    patterns: [
      /berjalan\s+di\s+(?:tengah\s+)?hujan.*tanpa\s+payung.*tidak\s+(?:ada\s+|sehelai\s+pun\s+)?rambut(?:nya)?\s+(?:yang\s+)?basah/i,
      /orang\s+apa\s+yang\s+berenang\s+tapi\s+rambutnya\s+tidak\s+basah/i,
    ],
    answer: 'Karena dia botak',
    explanation: 'Pria tersebut berkepala botak (tidak memiliki rambut) sehingga tidak ada rambut yang basah.',
  },
  {
    id: 'e_everest_sebelum',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Sebelum Gunung Everest ditemukan oleh manusia, gunung apakah yang menjadi gunung tertinggi di dunia?',
    patterns: [
      /sebelum\s+(?:gunung\s+)?everest\s+ditemukan.*gunung\s+(?:apa|mana)\w*\s+(?:yang\s+)?(?:menjadi\s+)?(?:gunung\s+)?tertinggi/i,
      /before\s+mount\s+everest\s+was\s+discovered.*tallest\s+mountain/i,
    ],
    answer: 'Tetap Gunung Everest',
    explanation: 'Gunung Everest sudah menjadi gunung tertinggi di Bumi jauh sebelum ditemukan atau dinamai oleh manusia.',
  },
  {
    id: 'e_polisi_jalan_kaki',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Seorang polisi melihat pengemudi truk berjalan melawan arah di jalan satu arah, namun polisi itu tidak menilangnya. Mengapa?',
    patterns: [
      /pengemudi\s+truk.*melawan\s+arah.*satu\s+arah.*polisi.*tidak\s+menilang/i,
      /truck\s+driver\s+going\s+down\s+a\s+one-way\s+street\s+the\s+wrong\s+way.*didn['’]?t\s+stop/i,
    ],
    answer: 'Karena ia sedang berjalan kaki (tidak mengendarai truk)',
    explanation: 'Pengemudi truk itu sedang berjalan kaki di trotoar, bukan mengendarai truknya.',
  },
  {
    id: 'e_payung_tidak_hujan',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Tiga orang berteduh di bawah satu payung kecil, tetapi tidak satu pun dari mereka yang kebasahan. Bagaimana bisa?',
    patterns: [
      /(?:tiga|3|enam|6)\s+orang.*(?:di\s+bawah\s+)?satu\s+payung\s+kecil.*tidak\s+(?:ada\s+yang\s+|satu\s+pun\s+)?(?:dari\s+mereka\s+)?(?:yang\s+)?(?:basah|kebasahan)/i,
      /under\s+one\s+small\s+umbrella.*none\s+of\s+them\s+got\s+wet/i,
    ],
    answer: 'Karena saat itu tidak sedang hujan',
    explanation: 'Mereka tidak kebasahan karena cuaca sedang cerah atau tidak turun hujan.',
  },
  {
    id: 'e_mobil_hitam_siang',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Seorang pria berpakaian serba hitam berjalan di jalan beraspal hitam. Lampu jalan mati semua. Sebuah mobil hitam dengan lampu mati mengerem sebelum menabraknya. Mengapa pengemudi bisa melihatnya?',
    patterns: [
      /berpakaian\s+serba\s+hitam.*mobil\s+hitam.*lampu\s+(?:jalan\s+)?mati.*(?:bisa\s+melihatnya|tidak\s+menabrak)/i,
      /dressed\s+all\s+in\s+black.*black\s+car.*headlights\s+off.*how\s+did\s+the\s+driver\s+see/i,
    ],
    answer: 'Karena saat itu siang hari',
    explanation: 'Semua lampu mati tidak menghalangi pandangan karena kejadian berlangsung di siang hari yang terang matahari.',
  },
  {
    id: 'e_kakek_ayah_anak_ikan',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Dua orang ayah dan dua orang anak pergi memancing. Masing-masing menangkap satu ikan, tetapi total ikannya hanya tiga ekor. Mengapa bisa begitu?',
    patterns: [
      /dua\s+(?:orang\s+)?ayah\s+dan\s+dua\s+(?:orang\s+)?anak.*(?:memancing|menangkap).*(?:(?:tiga|3)\s+(?:ekor\s+)?ikan|ikannya.*(?:tiga|3)\s+ekor)/i,
      /two\s+fathers\s+and\s+two\s+sons\s+went\s+fishing.*three\s+fish/i,
    ],
    answer: 'Karena mereka hanya 3 orang: kakek, ayah, dan anak',
    explanation: 'Kakek adalah ayah dari si ayah, dan si ayah adalah anak dari kakek sekaligus ayah dari si cucu—total hanya 3 orang.',
  },
  {
    id: 'e_pohon_kelapa_pisang',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Seekor monyet, tupai, dan burung berlomba memanjat pohon kelapa. Siapa yang paling cepat mendapatkan buah pisang?',
    patterns: [
      /(?:lomba|berlomba)\s+(?:memanjat\s+)?pohon\s+kelapa.*(?:dapat|mendapatkan|mengambil|memetik)\s+(?:buah\s+)?pisang/i,
    ],
    answer: 'Tidak ada (pohon kelapa tidak berbuah pisang)',
    explanation: 'Pohon kelapa hanya menghasilkan buah kelapa, tidak berbuah pisang.',
  },
  {
    id: 'e_singa_3_tahun',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Ada tiga pintu jebakan: pintu pertama berisi kobaran api, pintu kedua berisi pembunuh bersenjata, dan pintu ketiga berisi singa yang tidak makan selama tiga tahun. Pintu mana yang paling aman?',
    patterns: [
      /singa\s+yang\s+(?:tidak|belum)\s+makan\s+(?:selama\s+)?(?:3|tiga)\s+tahun.*pintu\s+mana\s+yang\s+(?:paling\s+)?aman/i,
      /lions?\s+that\s+haven['’]?t\s+eaten\s+in\s+(?:three|3)\s+years/i,
    ],
    answer: 'Pintu berisi singa (karena singa tersebut sudah mati kelaparan)',
    explanation: 'Singa yang tidak makan selama 3 tahun dipastikan sudah mati sehingga ruangan tersebut aman.',
  },
  {
    id: 'e_30_hari_bulan',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Ada berapa bulan dalam satu tahun yang memiliki 30 hari?',
    patterns: [
      /berapa\s+bulan\s+(?:dalam\s+(?:satu\s+|1\s+)?tahun\s+)?yang\s+(?:punya|memiliki|ada)\s+30\s+hari/i,
      /how\s+many\s+months\s+have\s+30\s+days/i,
    ],
    answer: '11 bulan (semua bulan kecuali Februari)',
    explanation: 'Sebelas bulan dalam kalender Masehi (selain Februari) memiliki sedikitnya 30 hari.',
  },
  {
    id: 'e_5_mesin_5_menit',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Jika 5 mesin membutuhkan 5 menit untuk membuat 5 barang, berapa menit yang dibutuhkan 100 mesin untuk membuat 100 barang?',
    patterns: [
      /5\s+mesin.*5\s+menit.*5\s+(?:barang|benda|produk|widget).*100\s+mesin.*100/i,
      /5\s+mesin.*5\s+(?:barang|benda|produk|widget).*5\s+menit.*100\s+mesin.*100/i,
      /5\s+menit.*5\s+mesin.*5\s+(?:barang|benda|produk|widget).*100\s+mesin.*100/i,
      /5\s+machines\s+take\s+5\s+minutes\s+to\s+make\s+5\s+widgets/i,
    ],
    answer: '5 menit',
    explanation: 'Setiap 1 mesin membuat 1 barang dalam 5 menit, sehingga 100 mesin bekerja bersamaan juga selesai dalam 5 menit.',
  },
  {
    id: 'e_3_bebek_baris',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Ada satu bebek di depan dua bebek, satu bebek di belakang dua bebek, dan satu bebek di tengah. Berapa jumlah bebek paling sedikit?',
    patterns: [
      /(?:1|satu)\s+bebek\s+di\s+depan\s+(?:2|dua)\s+bebek.*(?:1|satu)\s+bebek\s+di\s+belakang\s+(?:2|dua)\s+bebek/i,
      /two\s+ducks\s+in\s+front\s+of\s+a\s+duck.*two\s+ducks\s+behind\s+a\s+duck/i,
    ],
    answer: '3 ekor bebek',
    explanation: 'Tiga ekor bebek berbaris memanjang memenuhi semua kondisi tersebut.',
  },
  {
    id: 'e_siput_10m',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Seekor siput memanjat sumur sedalam 10 meter. Siang hari naik 3 meter dan malam hari merosot turun 2 meter. Pada hari ke berapa siput sampai di atas sumur?',
    patterns: [
      /siput.*sumur.*10\s*meter.*naik\s+3\s*meter.*(?:turun|merosot)\s+2\s*meter/i,
    ],
    answer: 'Hari ke-8',
    explanation: 'Selama 7 hari bersih naik 7 meter; pada siang hari ke-8 siput naik 3 meter langsung mencapai 10 meter dan keluar.',
  },
  {
    id: 'e_pola_1_5',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Jika 1 = 5, 2 = 25, 3 = 325, 4 = 4325, maka 5 sama dengan berapa?',
    patterns: [
      /jika\s+1\s*=\s*5[,\s]+2\s*=\s*25[,\s]+3\s*=\s*325[,\s]+4\s*=\s*4325/i,
      /if\s+1\s*=\s*5[,\s]+2\s*=\s*25[,\s]+3\s*=\s*325/i,
    ],
    answer: '1',
    explanation: 'Berdasarkan pernyataan pertama "1 = 5", maka secara simetris 5 = 1.',
  },
  {
    id: 'e_angka_6_dibalik',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Angka berapa yang nilainya otomatis bertambah setengahnya jika dibalik posisinya?',
    patterns: [
      /angka\s+(?:berapa|apa)\s+yang\s+(?:nilainya\s+)?(?:otomatis\s+)?(?:bertambah|lebih\s+besar).*(?:jika|kalau)\s+dibalik/i,
    ],
    answer: 'Angka 6 (dibalik menjadi 9)',
    explanation: 'Angka 6 bila diputar terbalik menjadi angka 9 (bertambah 3, yakni setengah dari 6).',
  },
  {
    id: 'e_tangan_apel_jeruk',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Jika kamu memiliki 3 apel dan 4 jeruk di tangan kanan serta 4 apel dan 3 jeruk di tangan kiri, apa yang kamu miliki?',
    patterns: [
      /3\s+apel\s+dan\s+4\s+jeruk.*4\s+apel\s+dan\s+3\s+jeruk.*apa\s+yang\s+kamu\s+(?:miliki|punya)/i,
      /3\s+apples\s+and\s+4\s+oranges\s+in\s+one\s+hand.*4\s+apples\s+and\s+3\s+oranges/i,
    ],
    answer: 'Tangan yang sangat besar',
    explanation: 'Memegang 7 buah ukuran besar sekaligus di masing-masing telapak tangan menandakan tanganmu sangat besar.',
  },
  {
    id: 'e_lempar_bola_kembali',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Bagaimana cara melempar bola tenis sekuat tenaga agar bola itu berhenti lalu kembali ke tanganmu tanpa memantul ke benda apa pun?',
    patterns: [
      /melempar\s+bola.*kembali\s+(?:ke\s+tangan|kepadamu)\w*\s+tanpa\s+(?:memantul|menyentuh)/i,
      /throw\s+a\s+ball.*come\s+back\s+to\s+you\s+without\s+(?:bouncing|hitting)/i,
    ],
    answer: 'Lemparkan lurus ke atas',
    explanation: 'Bola yang dilempar vertikal ke atas akan melambat hingga berhenti sejenak di titik tertinggi lalu jatuh kembali oleh gravitasi.',
  },
  {
    id: 'e_sopir_bus_kamu',
    categoryGroup: 'JEBAKAN_LOGIKA',
    classification: 'TRICK_QUESTION',
    sampleQuestion: 'Bayangkan kamu adalah sopir bus yang membawa 10 penumpang. Di halte pertama turun 3 dan naik 5 orang. Siapa nama sopir bus tersebut?',
    patterns: [
      /(?:bayangkan|misalkan)\s+kamu\s+(?:adalah\s+)?sopir\s+bus.*siapa\s+nama\s+sopir/i,
      /you\s+are\s+driving\s+a\s+bus.*what\s+is\s+the\s+bus\s+driver['’]?s\s+name/i,
    ],
    answer: 'Nama kamu sendiri (karena kamu sopirnya)',
    explanation: 'Di awal soal disebutkan "kamu adalah sopir bus", sehingga nama sopirnya adalah namamu sendiri.',
  },
  {
    id: 'e_truk_sampah',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Apa yang memiliki empat roda dan banyak lalat?',
    patterns: [
      /(?:punya|memiliki)\s+(?:empat|4)\s+roda\s+dan\s+(?:banyak\s+)?lalat/i,
      /has\s+four\s+wheels\s+and\s+flies/i,
    ],
    answer: 'Truk sampah (Garbage truck)',
    explanation: 'Truk sampah beroda empat dan kerap dikerumuni lalat (plesetan "flies" = terbang/lalat).',
  },
  {
    id: 'e_lampu_tetangga',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Lampu apa yang kalau dipecahkan langsung keluar orangnya?',
    patterns: [/lampu\s+apa\s+yang\s+(?:kalau|jika)\s+dipecahkan.*keluar\s+orang(?:nya)?/i],
    answer: 'Lampu rumah tetangga',
    explanation: 'Jika kamu memecahkan lampu teras tetangga, pemilik rumah langsung keluar menemuimu.',
  },
  {
    id: 'e_gendang_telinga',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Gendang apa yang tidak pernah boleh dipukul?',
    patterns: [/gendang\s+apa\s+yang\s+tidak\s+(?:pernah\s+)?(?:bisa|boleh)\s+dipukul/i],
    answer: 'Gendang telinga',
    explanation: 'Gendang telinga adalah selaput pendengaran di dalam telinga.',
  },
  {
    id: 'e_matahari_diskon',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Apa bedanya Matahari dengan Bulan?',
    patterns: [/apa\s+bedanya\s+matahari\s+(?:sama|dan|dengan)\s+bulan/i],
    answer: 'Matahari ada diskonnya, Bulan tidak',
    explanation: 'Tebak-tebakan populer Indonesia yang memelesetkan Matahari Department Store yang sering memberi diskon.',
  },
  {
    id: 'e_keyboard_enter',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa di keyboard komputer ada tombol bertuliskan ENTER?',
    patterns: [/kenapa\s+(?:di\s+)?keyboard.*(?:ada\s+)?(?:tulisan|tombol)\s*(?:bertuliskan\s+)?enter/i],
    answer: 'Karena kalau tulisannya ENTAR nanti programnya tidak jalan-jalan',
    explanation: 'Plesetan kata bahasa Inggris "Enter" dengan bahasa santai Indonesia "Entar" (nanti).',
  },
  {
    id: 'e_superman_jubah',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa Superman memakai kain jubahnya di bagian belakang punggung?',
    patterns: [/kenapa\s+superman\s+(?:pakai|memakai)\s+(?:jubah|kain).*(?:belakang|punggung)/i],
    answer: 'Karena kalau dipakai di depan dikira mau potong rambut',
    explanation: 'Tebak-tebakan klasik receh mengenai kain penutup dada saat cukur rambut.',
  },
  {
    id: 'e_tukang_sumur',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Tukang apa yang kalau dipanggil selalu menengok ke atas?',
    patterns: [/tukang\s+apa\s+yang\s+(?:kalau|jika)\s+dipanggil\s+(?:selalu\s+)?(?:menengok|nengok|lihat)\s+(?:ke\s+)?atas/i],
    answer: 'Tukang gali sumur',
    explanation: 'Tukang gali sumur bekerja di dalam galian bawah tanah sehingga harus mendongak ke atas saat dipanggil.',
  },
  {
    id: 'e_sabun_colek',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sabun apa yang paling genit?',
    patterns: [/sabun\s+apa\s+yang\s+(?:paling\s+)?genit/i],
    answer: 'Sabun colek',
    explanation: 'Plesetan kata "colek" pada produk sabun colek.',
  },
  {
    id: 'e_bisul',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Bis apa yang paling menyakitkan?',
    patterns: [/\bbis\s+apa\s+yang\s+(?:paling\s+)?(?:menyakitkan|bikin\s+sakit|sakit)/i],
    answer: 'Bisul',
    explanation: 'Plesetan awalan "bis" menjadi penyakit kulit bisul.',
  },
  {
    id: 'e_biskuit',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Bis apa yang bisa dimakan dan rasanya manis?',
    patterns: [/\bbis\s+apa\s+yang\s+(?:bisa|enak)\s+dimakan/i],
    answer: 'Biskuit',
    explanation: 'Plesetan awalan "bis" menjadi makanan ringan biskuit.',
  },
  {
    id: 'e_mandi_bola',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Mandi apa yang tidak membuat badan basah sama sekali?',
    patterns: [/mandi\s+apa\s+yang\s+tidak\s+(?:bikin\s+|membuat\s+)?(?:badan\s+)?basah/i],
    answer: 'Mandi bola / Mandi cahaya / Mandi keringat',
    explanation: 'Mandi bola, mandi cahaya, atau mandi keringat tidak menggunakan air sehingga tidak membasahi tubuh dengan air mandi.',
  },
  {
    id: 'e_tarik_tambang',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Lomba apa yang pemenangnya justru berjalan mundur ke belakang?',
    patterns: [/(?:lomba|olahraga)\s+apa\s+yang\s+(?:pemenangnya\s+|pesertanya\s+)?(?:justru\s+)?(?:ber)?jalan\s+mundur/i],
    answer: 'Lomba tarik tambang',
    explanation: 'Pada lomba tarik tambang, tim penarik bergerak mundur menarik tali ke arah wilayahnya untuk menang.',
  },
  {
    id: 'e_sepatula',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sepatu apa yang bukan dipakai di kaki tapi dipakai untuk memasak di dapur?',
    patterns: [/sepatu\s+apa\s+yang\s+.*(?:dipakai\s+|digunakan\s+)?(?:untuk\s+|buat\s+)?(?:me)?masak/i],
    answer: 'Sepatula (Spatula)',
    explanation: 'Plesetan alat masak spatula menjadi "sepatula".',
  },
  {
    id: 'e_satelit',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Sate apa yang melayang di luar angkasa?',
    patterns: [/sate\s+apa\s+yang\s+(?:ada\s+di\s+|melayang\s+di\s+)?(?:luar\s+)?angkasa/i],
    answer: 'Satelit',
    explanation: 'Plesetan kata berawalan "sate" menjadi "satelit".',
  },
  {
    id: 'e_kaki_lima',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kaki apa yang paling ramai didatangi orang untuk membeli makanan di pinggir jalan?',
    patterns: [/kaki\s+apa\s+yang\s+(?:paling\s+)?ramai\s+(?:didatangi|dikunjungi)/i],
    answer: 'Pedagang kaki lima',
    explanation: 'Istilah pedagang kaki lima menggunakan kata kaki namun merujuk pada gerobak atau lapak jualan.',
  },
  {
    id: 'e_ikan_goreng',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Ikan apa yang tidak bisa berenang di dalam air?',
    patterns: [/ikan\s+apa\s+yang\s+tidak\s+bisa\s+berenang/i],
    answer: 'Ikan goreng / Ikan bakar / Ikan asin',
    explanation: 'Ikan yang sudah diolah menjadi masakan (ikan goreng, bakar, atau asin) tidak bisa berenang lagi.',
  },
  {
    id: 'e_zebra_cross',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Zebra apa yang tidak pernah lari di padang rumput dan sering dilindas kendaraan?',
    patterns: [/zebra\s+apa\s+yang\s+.*(?:dilindas|diinjak|ada\s+di\s+jalan)/i],
    answer: 'Zebra cross',
    explanation: 'Zebra cross adalah garis penyeberangan pejalan kaki di jalan raya.',
  },
  {
    id: 'e_ular_tangga',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Ular apa yang tidak berbisa dan hanya ada di atas papan permainan?',
    patterns: [/ular\s+apa\s+yang\s+(?:tidak\s+berbisa|ada\s+di\s+papan)/i],
    answer: 'Ular tangga',
    explanation: 'Ular tangga adalah permainan papan tradisional, bukan ular sungguhan.',
  },
  {
    id: 'e_kuda_catur',
    categoryGroup: 'HEWAN_PLESETAN',
    classification: 'RIDDLE',
    sampleQuestion: 'Kuda apa yang jalannya hanya bisa membentuk huruf L?',
    patterns: [/kuda\s+apa\s+yang\s+(?:jalannya|langkahnya|melangkah).*(?:membentuk\s+)?huruf\s+L/i],
    answer: 'Kuda catur (Knight)',
    explanation: 'Bidak kuda dalam permainan catur melangkah membentuk pola huruf L.',
  },
  {
    id: 'e_kata_dan_langit_bumi',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Apa yang berada tepat di antara langit dan bumi?',
    patterns: [/apa\s+yang\s+(?:ada|berada)\s+(?:tepat\s+)?di\s+antara\s+langit\s+dan\s+bumi/i],
    answer: 'Kata "dan"',
    explanation: 'Secara harfiah pada susunan kalimat "langit dan bumi", kata yang berada di antaranya adalah "dan".',
  },
  {
    id: 'e_huruf_u_kucing_burung',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Apa yang ada di dalam kata kucing dan burung, tetapi tidak ada di dalam kata anjing?',
    patterns: [
      /ada\s+di\s+(?:dalam\s+)?(?:kata\s+)?kucing\s+dan\s+burung.*tidak\s+ada\s+di\s+(?:dalam\s+)?(?:kata\s+)?anjing/i,
    ],
    answer: "Huruf 'U'",
    explanation: 'Secara ortografis, kata "kUcing" dan "bUrUng" mengandung huruf U sedangkan "anjing" tidak.',
  },
  {
    id: 'e_kata_pendek',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kata bahasa Indonesia apa yang justru berarti lebih pendek setelah ditambah dua huruf di belakangnya?',
    patterns: [
      /kata\s+(?:bahasa\s+indonesia\s+)?apa\s+yang\s+(?:justru\s+)?(?:menjadi\s+|berarti\s+)?lebih\s+pendek\s+(?:jika|kalau|setelah)\s+ditambah/i,
      /what\s+word\s+becomes\s+shorter\s+when\s+you\s+add\s+two\s+letters/i,
    ],
    answer: 'Kata "Pendek" (atau "Short" -> "Shorter")',
    explanation: 'Kata "Pendek" jika ditambah "-an" menjadi "Pendekan", dan dalam bahasa Inggris "Short" menjadi "Shorter".',
  },
  {
    id: 'e_bunga_bank',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Bunga apa yang tidak pernah layu dan tidak perlu disiram air?',
    patterns: [/bunga\s+apa\s+yang\s+tidak\s+(?:pernah\s+)?(?:layu|disiram)/i],
    answer: 'Bunga bank / Bunga tidur / Bunga plastik',
    explanation: 'Istilah bunga bank atau bunga tidur (mimpi) bukan bunga tanaman sehingga tidak bisa layu.',
  },
  {
    id: 'e_bintang_laut_film',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Bintang apa yang tidak bersinar di langit malam?',
    patterns: [/bintang\s+apa\s+yang\s+tidak\s+(?:ada\s+di\s+langit|bersinar\s+di\s+langit)/i],
    answer: 'Bintang laut / Bintang film / Bintang tamu',
    explanation: 'Bintang laut, bintang film, dan bintang tamu menggunakan kata bintang namun tidak berada di luar angkasa.',
  },
  {
    id: 'e_pulau_tidore',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Pulau apa di Indonesia yang namanya paling terkesan santai dan mengantuk?',
    patterns: [/pulau\s+apa\s+(?:di\s+indonesia\s+)?yang\s+.*(?:santai|ngantuk|mengantuk)/i],
    answer: 'Pulau Tidore (Tidur)',
    explanation: 'Plesetan nama Pulau Tidore dengan kata "tidur".',
  },
  {
    id: 'e_burung_terbang_selatan',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa kawanan burung terbang ke selatan setiap kali musim dingin tiba?',
    patterns: [/kenapa\s+(?:kawanan\s+)?burung\s+terbang\s+ke\s+selatan\s+.*musim\s+dingin/i],
    answer: 'Karena kalau berjalan kaki terlalu jauh',
    explanation: 'Tebak-tebakan klasik receh tentang mengapa burung bermigrasi dengan cara terbang.',
  },
  {
    id: 'e_6_takut_7',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa angka 6 sangat takut kepada angka 7?',
    patterns: [
      /(?:kenapa|mengapa)\s+(?:angka\s+)?6\s+(?:sangat\s+)?takut\s+(?:sama|kepada|pada)\s+(?:angka\s+)?7/i,
      /why\s+was\s+6\s+afraid\s+of\s+7/i,
    ],
    answer: 'Karena 7 8 9 (Seven ate nine / Tujuh memakan sembilan)',
    explanation: 'Permainan kata pelafalan Inggris "seven eight nine" yang berbunyi seperti "seven ate nine".',
  },
  {
    id: 'e_buku_matematika_sedih',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kenapa buku matematika selalu terlihat sedih?',
    patterns: [
      /(?:kenapa|mengapa)\s+buku\s+matematika\s+(?:selalu\s+)?(?:terlihat\s+)?sedih/i,
      /why\s+was\s+the\s+math\s+book\s+sad/i,
    ],
    answer: 'Karena punya terlalu banyak masalah (problems)',
    explanation: 'Permainan kata antara "soal latihan" (math problems) dan "masalah hidup" (problems).',
  },
  {
    id: 'e_kue_kuota',
    categoryGroup: 'MAKANAN_BUAH_PLESETAN',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kue apa yang tidak bisa dimakan tapi selalu dicari pengguna ponsel?',
    patterns: [/kue\s+apa\s+yang\s+tidak\s+bisa\s+dimakan.*(?:hp|ponsel|internet|dicari)/i],
    answer: 'Kuota internet (Kueta)',
    explanation: 'Plesetan kata berbunyi mirip "kue" yaitu "kuota" data internet.',
  },
  {
    id: 'e_buah_hati',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Buah apa yang tidak tumbuh di pohon dan tidak dijual di toko buah melainkan berarti anak kesayangan?',
    patterns: [/buah\s+apa\s+yang\s+.*berarti\s+anak\s+(?:kesayangan|kandung)/i],
    answer: 'Buah hati',
    explanation: 'Buah hati merupakan ungkapan bahasa Indonesia yang bermakna anak yang disayangi.',
  },
  {
    id: 'e_rambut_uban',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'WORDPLAY',
    sampleQuestion: 'Rambut putih disebut uban, rambut merah disebut pirang, lalu kalau rambut hijau disebut apa?',
    patterns: [/rambut\s+putih.*uban.*rambut\s+hijau\s+disebut\s+apa/i],
    answer: 'Rambutan yang belum matang',
    explanation: 'Tebak-tebakan klasik receh: buah rambutan yang masih muda berwarna hijau.',
  },
  {
    id: 'e_pohon_pisang_jantung',
    categoryGroup: 'BENDA_ALAM_TUBUH',
    classification: 'RIDDLE',
    sampleQuestion: 'Tumbuhan apa yang punya jantung tapi tidak bisa memompa darah atau berdetak?',
    patterns: [/(?:tumbuhan|pohon)\s+apa\s+yang\s+(?:punya|memiliki)\s+jantung/i],
    answer: 'Pohon pisang (Jantung pisang)',
    explanation: 'Bunga pada pohon pisang disebut jantung pisang.',
  },
  {
    id: 'e_kotak_penalti',
    categoryGroup: 'KATA_HURUF_KREATIF',
    classification: 'WORDPLAY',
    sampleQuestion: 'Kotak apa yang sangat luas di lapangan tapi tidak bisa dipakai untuk menyimpan barang?',
    patterns: [
      /kotak\s+apa\s+yang\s+.*(?:tidak\s+bisa\s+(?:diisi|dipakai\s+untuk\s+menyimpan|menyimpan)|ada\s+di\s+lapangan)/i,
    ],
    answer: 'Kotak penalti (di lapangan sepak bola)',
    explanation: 'Kotak penalti adalah area garis di lapangan sepak bola, bukan kotak wadah barang.',
  },
];

/**
 * Dynamic orthographic & classic puzzle helpers handled cleanly without static bloat.
 */
function solveDynamicOrthographicRiddle(cleanRaw: string): SharedRiddleHit | null {
  // 1. "Ada N buah X, kamu ambil M buah X -> berapa yang kamu punya?"
  const takeFruitMatch = cleanRaw.match(
    /(?:ada|terdapat)\s+(\d+)\s+(?:buah|butir|biji)?\s*([a-zA-Z]+).*(?:kamu|anda)\s+(?:ambil|mengambil)\s+(\d+)\s*(?:buah|butir|biji)?/i
  );
  if (takeFruitMatch) {
    const taken = takeFruitMatch[3];
    const item = takeFruitMatch[2].toLowerCase();
    return {
      id: 'dyn_taken_items',
      answer: `${taken} ${item}`,
      explanation: `Yang kamu miliki saat ini adalah ${taken} ${item} yang baru saja kamu ambil.`,
      category: 'TEBAK-TEBAKAN',
      classification: 'TRICK_QUESTION',
      categoryGroup: 'JEBAKAN_LOGIKA',
    };
  }

  // 2. Generalized Mary's father trap: "Ayah/Ibu <Name> punya 4 anak: ..., ..., ..., siapa anak keempatnya?"
  const parentKidsMatch = cleanRaw.match(
    /(?:ayah|ibu)\s+([A-Z][a-zA-Z]+)\s+(?:memiliki|punya)\s+(?:empat|lima|tiga|4|5|3)\s+anak\s*:\s*([^.?]+)\.\s*(?:siapa(?:kah)?)\s+(?:nama\s+)?anak\s+(?:ketiga|keempat|kelima|terakhir)/i
  );
  if (parentKidsMatch) {
    const childName = parentKidsMatch[1].trim();
    return {
      id: 'dyn_parent_named_child',
      answer: childName,
      explanation: `Nama anak tersebut sudah disebutkan di awal pertanyaan pada frasa "Ayah/Ibu ${childName}".`,
      category: 'TEBAK-TEBAKAN',
      classification: 'TRICK_QUESTION',
      categoryGroup: 'JEBAKAN_LOGIKA',
    };
  }

  // 3. Generalized mass equality trap: "Mana yang lebih berat: X kg A atau X kg B?"
  const equalMassMatch = cleanRaw.match(
    /mana\s+(?:yang\s+)?lebih\s+berat\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(kg|gram|g|ton|kuintal|ons|pon|pound)\s+([a-zA-Z\s]+?)\s+(?:atau|dengan|vs)\s+(\d+(?:[.,]\d+)?)\s*(kg|gram|g|ton|kuintal|ons|pon|pound)\s+([a-zA-Z\s]+)/i
  );
  if (
    equalMassMatch &&
    equalMassMatch[1].replace(',', '.') === equalMassMatch[4].replace(',', '.') &&
    equalMassMatch[2].toLowerCase() === equalMassMatch[5].toLowerCase()
  ) {
    return {
      id: 'dyn_equal_mass',
      answer: `Sama berat (sama-sama ${equalMassMatch[1]} ${equalMassMatch[2]})`,
      explanation: `Keduanya memiliki massa yang persis sama yaitu ${equalMassMatch[1]} ${equalMassMatch[2]}.`,
      category: 'TEBAK-TEBAKAN',
      classification: 'TRICK_QUESTION',
      categoryGroup: 'JEBAKAN_LOGIKA',
    };
  }

  // 4. "Huruf apa yang ada di tengah-tengah air?" -> Huruf 'i'
  const midLetterMatch = cleanRaw.match(
    /huruf\s+(?:apa\s+)?(?:yang\s+)?(?:ada\s+)?di\s+tengah(?:-tengah)?\s+(?:kata\s+)?([a-zA-Z]+)/i
  );
  if (midLetterMatch) {
    const word = midLetterMatch[1].trim();
    if (word.length > 0 && !/^(?:kalimat|paragraf|halaman|baris|bait|soal|cerita)$/i.test(word)) {
      const midIdx = Math.floor(word.length / 2);
      const midChar = word[midIdx];
      return {
        id: 'dyn_mid_letter',
        answer: `Huruf '${midChar}'`,
        explanation: `Secara ortografis (ejaan kata), huruf di tengah-tengah kata "${word}" adalah huruf '${midChar}'.`,
        category: 'TEBAK-TEBAKAN',
        classification: 'WORDPLAY',
        categoryGroup: 'KATA_HURUF_KREATIF',
      };
    }
  }

  // 5. Dynamic boiling-eggs parallel time trap: "Jika butuh X menit untuk merebus 1 butir telur..."
  const boilEggMatch = cleanRaw.match(
    /(?:butuh|perlu|membutuhkan|memerlukan)\s+(\d+(?:[.,]\d+)?)\s*(menit|detik|jam)\s+(?:untuk\s+)?merebus\s+(?:1|satu|sebutir)\s+(?:butir\s+)?telur.*merebus\s+\d+\s+(?:butir\s+)?telur\s+(?:secara\s+)?(?:bersamaan|sekaligus|bersama)/i
  );
  if (boilEggMatch) {
    const timeVal = boilEggMatch[1];
    const unit = boilEggMatch[2].toLowerCase();
    return {
      id: 'j_rebus_telur',
      answer: `${timeVal} ${unit}`,
      explanation: `Semua telur direbus secara bersamaan di dalam satu panci sehingga waktunya tetap ${timeVal} ${unit}.`,
      category: 'TEBAK-TEBAKAN',
      classification: 'TRICK_QUESTION',
      categoryGroup: 'JEBAKAN_LOGIKA',
    };
  }

  return null;
}

/**
 * Resolves a question deterministically (0 ms) against the shared large riddle,
 * plesetan, and logic-trick bank. Returns null for literal factual questions or unknowns.
 */
export function solveInstantRiddleBank(question: string): SharedRiddleHit | null {
  if (!question || typeof question !== 'string') return null;
  const rawTrimmed = question.trim();
  if (!rawTrimmed) return null;

  for (const excl of LITERAL_EXCLUSIONS) {
    if (excl.test(rawTrimmed)) {
      return null;
    }
  }

  const normalized = normalizeRiddleText(rawTrimmed);

  for (const entry of RIDDLE_AND_TRICK_BANK) {
    for (const pat of entry.patterns) {
      if (pat.test(rawTrimmed) || pat.test(normalized)) {
        return {
          id: entry.id,
          answer: entry.answer,
          explanation: entry.explanation,
          category: 'TEBAK-TEBAKAN',
          classification: entry.classification,
          categoryGroup: entry.categoryGroup,
        };
      }
    }
  }

  return solveDynamicOrthographicRiddle(rawTrimmed);
}
