/**
 * Identitas soal: satu kunci untuk soal yang sama walaupun kalimatnya berbeda.
 *
 * Aturan utamanya tidak ada kata yang hilang diam-diam. Hanya pola kalimat yang dikenal utuh
 * yang disamakan ("Siapa penemu X?" dan "X ditemukan oleh siapa?"); selebihnya semua kata dan
 * urutannya ikut masuk kunci. Ragu berarti kuncinya berbeda, bukan disamakan.
 *
 * Masih mode bayangan (v1.4.60): belum dipakai cache, koreksi, maupun jawaban.
 */
import { normalizeQuestionText } from "./questionText";

export interface QuestionIdentity {
  /** Yang ditanyakan: siapa, apa, berapa, kapan, di mana, dan seterusnya. */
  asked: string;
  /** Hubungan yang dikenali, mis. "ibu kota"; kosong bila memakai kata apa adanya. */
  relation: string;
  /** Sisa soal setelah kata tanya dan hubungannya diambil. */
  subject: string;
  key: string;
}

const WH = "siapa|apakah|apa|mana|berapa|kapan|mengapa|bagaimana";
const WH_RE = new RegExp(`\\b(?:${WH})\\b`, "g");

/** Kata benda pelaku, kerja aktif, dan kerja pasif untuk hubungan "siapa yang me-X". */
const AGENT_RELATIONS: [noun: string, active: string, passive: string][] = [
  ["penemu", "menemukan", "ditemukan"],
  ["pencipta", "menciptakan", "diciptakan"],
  ["penulis", "menulis", "ditulis"],
  ["pengarang", "mengarang", "dikarang"],
  ["pendiri", "mendirikan", "didirikan"],
  ["pelukis", "melukis", "dilukis"],
  ["penjahit", "menjahit", "dijahit"],
  ["perancang", "merancang", "dirancang"],
];
const ATTRIBUTE = "ibu kota|mata uang|bahasa resmi|simbol kimia|rumus kimia";
const OFFICE = "wakil presiden|presiden|perdana menteri|raja|sultan|gubernur|menteri|ketua";
const PERSON_NOUN = new RegExp(`^(?:${OFFICE}|${AGENT_RELATIONS.map(([noun]) => noun).join("|")})\\b`);

const ORDINALS = ["pertama", "kedua", "ketiga", "keempat", "kelima", "keenam", "ketujuh", "kedelapan", "kesembilan", "kesepuluh"];

/** Penulisan lain untuk hal yang persis sama. Jangan masukkan kata yang hanya mirip artinya. */
const SAME_SPELLING: [RegExp, string][] = [
  [/\byg\b/g, "yang"],
  [/\bdimana/g, "di mana"],
  [/\bkenapa/g, "mengapa"],
  [/\b(siapa|mana|berapa|kapan|mengapa|bagaimana)kah\b/g, "$1"],
  [/\bibukota/g, "ibu kota"],
  [/\bwapres\b/g, "wakil presiden"],
  [/\b(?:republik indonesia|nkri|ri)\b(?! serikat)/g, "indonesia"],
  [/\b(?:lambang kimia|lambang unsur|simbol unsur)\b/g, "simbol kimia"],
  [/\bke (\d+)\b/g, "ke$1"],
  [/\bkesatu\b/g, "ke1"],
];

/** Kata ganti yang merujuk ke soal sebelumnya. */
const POINTS_BACK = /\b(?:dia|ia|beliau|mereka|itu|ini|tersebut|tadi)\b|^(?:lalu|kalau|kalo|terus|trus|kemudian|dan|nah|berikutnya|selanjutnya)\b/;
const NOT_POINTING = /\b(?:saat|hari|minggu|bulan|tahun|masa|abad|berikut|di bawah) ini\b/g;
const PLAIN_NYA = /\b(?:biasanya|sebenarnya|misalnya|banyaknya|namanya|artinya|lamanya|seharusnya|umumnya)\b/g;

/**
 * Tandai pembeda yang akan hilang saat teks dikecilkan dan tanda bacanya dibuang:
 * koma desimal, elipsis di tengah (2, 4, ..., 100), singkatan dua huruf (CO/Co, AS/as), dan satuan kapital (5 M/5 m).
 */
function protectDetails(raw: string): string {
  let text = raw
    .replace(/(?:\.{2,}|…)(?=[^\p{L}\p{N}]*[\p{L}\p{N}])/gu, " elipsis ")
    .replace(/(\d)\.(?=\d{3}(?!\d))/g, "$1")
    .replace(/(\d)[.,](?=\d)/g, "$1koma");
  if (text !== text.toUpperCase()) {
    text = text
      .replace(/(\d\s*)(?!RI)([A-Z][A-Za-z]?)(?![\p{L}\d])/gu, "$1$2kapital")
      .replace(/(?<![\p{L}\d])(?!RI|[IVX]{2})([A-Z]{2})(?![\p{L}\d])/gu, "$1kapital");
  }
  return text;
}

/** Simbol yang tidak dikenal normalisasi (5$ dan 5€) tetap ikut membedakan soal. */
const unknownSymbols = (raw: string): string => (raw.match(/[^\p{L}\p{M}\p{N}\s\p{P}+×÷^√%=<>≤≥−*]/gu) || []).join("");

const hasOptions = (raw: string): boolean =>
  new Set([...raw.matchAll(/(?:^|\s)\(?([A-H])[.):]\s*\S/gi)].map((m) => m[1].toLowerCase())).size >= 2;

export function buildQuestionIdentity(question: string): QuestionIdentity | null {
  const raw = (question || "").normalize("NFC").trim();
  let text = normalizeQuestionText(protectDetails(raw));
  if (!text) return null;

  const symbols = unknownSymbols(raw);
  const done = (asked: string, relation: string, subject: string): QuestionIdentity => ({
    asked,
    relation,
    subject,
    key: [asked, relation, subject, symbols].join("|"),
  });
  // Huruf opsi menentukan jawaban, jadi soal pilihan ganda harus sama persis.
  if (hasOptions(raw)) return done("opsi", "", text);

  for (const [pattern, replacement] of SAME_SPELLING) text = text.replace(pattern, replacement);
  ORDINALS.forEach((word, i) => { text = text.replace(new RegExp(`\\b${word}\\b`, "g"), `ke${i + 1}`); });
  text = text
    .replace(/^(?:(?:tolong|coba|jawab|jawablah)\s+)+/, "")
    .replace(/^apa(?:kah)? (?:itu|yang dimaksud(?: dengan)?) /, "apa ");

  const ownerFirst = text.match(new RegExp(`^(?:negara )?(.+) (${ATTRIBUTE})nya(?: (?:apa|adalah))?$`));
  if (ownerFirst && isPlainSubject(ownerFirst[1])) return done("apa", ownerFirst[2], ownerFirst[1]);

  if (POINTS_BACK.test(text.replace(NOT_POINTING, ""))) return null;
  const selfContained = /\d/.test(text) || /[.!?]\s+\S/.test(raw);
  if (!selfContained && /\p{L}{3,}nya\b/u.test(text.replace(PLAIN_NYA, ""))) return null;

  // "Planet apa yang terbesar" menanyakan hal yang sama dengan "Apa planet terbesar".
  text = text.replace(/^(\p{L}+) (?:apa|mana) yang /u, "apa $1 ").replace(/\byang /g, "");

  let implied = false;
  text = text.replace(/ (?:adalah|ialah|merupakan|yaitu|disebut|dinamakan)$/, () => { implied = true; return ""; });
  text = text.replace(/^(?:sebutkan|sebutkanlah) /, () => { implied = true; return ""; });
  text = text.replace(/^(?:hitung|hitunglah) /, "berapa ");
  text = text.replace(/ (?:adalah|ialah|merupakan) (siapa|apa)$/, " $1");

  return done(...(matchKnownForm(text) ?? readAsWritten(text, implied)));
}

type Parts = [asked: string, relation: string, subject: string];

const isPlainSubject = (subject: string): boolean =>
  !new RegExp(`\\b(?:${WH}|adalah|oleh)\\b`).test(subject);

/** Pola kalimat yang artinya pasti sama. Harus cocok dari awal sampai akhir soal. */
function matchKnownForm(text: string): Parts | null {
  for (const [noun, active, passive] of AGENT_RELATIONS) {
    const subject =
      text.match(new RegExp(`^siapa (?:nama |orang )?(?:${noun}|${active}) (.+)$`))?.[1] ??
      text.match(new RegExp(`^${noun} (.+?)(?: siapa)?$`))?.[1] ??
      text.match(new RegExp(`^(.+) ${passive} (?:oleh(?: siapa)?|siapa)$`))?.[1];
    if (subject && isPlainSubject(subject)) {
      return ["siapa", noun, noun === "pelukis" ? subject.replace(/^lukisan /, "") : subject];
    }
  }

  const attribute = text.match(
    new RegExp(`^(?:(?:apa|apakah) )?(?:nama )?(${ATTRIBUTE}) (?:(?:digunakan|dipakai|berlaku) )?(?:(?:dari|di) )?(?:negara )?(.+?)(?: apa)?$`)
  );
  if (attribute && isPlainSubject(attribute[2])) return ["apa", attribute[1], attribute[2]];

  const continent =
    text.match(/^(?:di )?benua (?:apa|mana) (?:letak )?(.+?)(?: (?:berada|terletak))?$/) ??
    text.match(/^(.+) (?:berada|terletak) di benua(?: apa| mana)?$/);
  if (continent && isPlainSubject(continent[1])) return ["apa", "benua", continent[1].replace(/^negara /, "")];

  const place =
    text.match(/^di mana (?:letak )(.+)$/) ??
    text.match(/^di mana (.+) (?:berada|terletak)$/) ??
    text.match(/^(.+) (?:berada|terletak|ada) di mana$/);
  if (place && isPlainSubject(place[1])) return ["di mana", "letak", place[1]];

  const office =
    text.match(new RegExp(`^(?:siapa )?(?:nama )?(${OFFICE}) (ke\\d+) (\\S+(?: \\S+)?)$`)) ??
    text.match(new RegExp(`^(?:siapa )?(?:nama )?(${OFFICE}) (\\S+(?: \\S+)?) (ke\\d+)$`));
  if (office) {
    const [rank, country] = /^ke\d+$/.test(office[2]) ? [office[2], office[3]] : [office[3], office[2]];
    if (isPlainSubject(country) && !/\bke\d+\b/.test(country)) return ["siapa", `${office[1]} ${rank}`, country];
  }
  return null;
}

/** Semua kata dipertahankan sesuai urutan; hanya letak kata tanya yang disamakan. */
function readAsWritten(text: string, implied: boolean): Parts {
  const questions = text.match(WH_RE) || [];
  if (questions.length > 1) return ["", "", text];

  const when = /^(?:pada )?(tahun berapa|tanggal berapa|kapan|mengapa|bagaimana|di mana) (.+)$/.exec(text);
  if (when) return [when[1], "", when[2]];
  const whenLast = /^(.+?)(?: pada)? (tahun berapa|tanggal berapa|kapan|mengapa|bagaimana|di mana)$/.exec(text);
  if (whenLast) return [whenLast[2], "", whenLast[1]];

  const count = text.match(/^(?:ada berapa|berapa)(?: (?:jumlah|banyak|banyaknya))? (.+)$/);
  if (count) {
    const counted = /^(?:ada berapa|berapa (?:jumlah|banyak))/.test(text) ? `jumlah ${count[1]}` : count[1];
    return ["berapa", "", dropResultWord(counted)];
  }
  const lead = text.match(/^(siapa|apa)(?: nama)? (.+)$/);
  if (lead) return [lead[1], "", lead[2]];

  if (questions.length === 0) {
    const math = /^(?:hasil )?(?:dari )?[\d(√−]/.test(text);
    if (math || /^jumlah /.test(text)) return ["berapa", "", dropResultWord(text)];
    if (implied) return [PERSON_NOUN.test(text) ? "siapa" : "apa", "", text.replace(/^nama /, "")];
  }
  return ["", "", text];
}

/** "Berapa hasil 12 × 4" dan "berapa 12 × 4" sama; "hasil" di soal lain tetap bermakna. */
const dropResultWord = (text: string): string => text.replace(/^hasil (?:dari )?(?=[\d(√−])/, "");
