/**
 * Apakah kalimat ini memang meminta angkanya dihitung?
 *
 * Mesin hitung lokal mengambil potongan "2/3", "1:10.000", atau "2-1" dari
 * kalimat mana pun. Untuk "Siapa tokoh yang mengusulkan 2/3 anggota MPR harus
 * hadir?" potongan itu cuma keterangan, bukan yang ditanyakan. Hitungan dianggap
 * diminta hanya bila kalimat yang memuatnya tidak berisi apa pun selain hitungan
 * itu dan kata-kata pengantar hitungan ("berapa hasil dari", "sederhanakan").
 * Kata lain atau angka lain yang tersisa berarti potongan itu baru sebagian soal.
 */

/** Kata yang menyuruh menghitung. */
const ASK_WORDS = new Set(
  (
    "berapa berapakah brp brapa brpa hitung hitunglah hitungkan hitungan hasil hasilnya hsil hsl nilai nilainya " +
    "tentukan tentukanlah cari carilah selesaikan selesaikanlah sederhanakan sederhanakanlah disederhanakan " +
    "ubah ubahlah diubah jumlah jumlahnya what calculate compute evaluate simplify solve value result"
  ).split(" ")
);

/** Kata pengantar yang tidak menambah isi soal. */
const FRAME_WORDS = new Set(
  (
    "dari dr angka adalah adl ialah yaitu merupakan itu ini tersebut berikut di bawah atas pada bentuk paling sederhana " +
    "desimal pecahan biasa campuran persen menjadi jadi jadikan dijadikan ke dalam jika bila kalau maka diketahui " +
    "operasi perhitungan penghitungan aritmatika aritmetika matematika matematis soal soalnya pertanyaan pertanyaannya " +
    "ekspresi bilangan permutasi kombinasi faktorial logaritma akar penjumlahan pengurangan perkalian pembagian " +
    "derajat rp rupiah sama dengan ada akan yang dan dia ia jawab jawablah jawaban jawabannya tanya tolong coba mohon " +
    "silakan silahkan ayo yuk dong sih nih ya yah deh lah kah kan min gan kak bang bro guys gaes cepat segera benar " +
    "tepat is are of the how much many equal equals to in as fraction decimal simplest form please and expression"
  ).split(" ")
);

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Pola hitungan yang tidak peduli spasi. */
function expressionPattern(expr: string): RegExp | null {
  let core = expr.replace(/\s+/g, "");
  while (core.startsWith("(") && core.endsWith(")")) {
    let depth = 0;
    const wrapsAll = [...core].every((c, i) => {
      if (c === "(") depth++;
      else if (c === ")") depth--;
      return depth > 0 || i === core.length - 1;
    });
    if (!wrapsAll) break;
    core = core.slice(1, -1);
  }
  if (!core) return null;
  const body = [...core].map(escapeRegExp).join("\\s*");
  return new RegExp(`(?<![\\d.])${body}(?![\\d]|\\.\\d)`, "g");
}

/** Pisahkan kalimat; titik desimal dan tanda faktorial bukan akhir kalimat. */
function splitClauses(text: string): string[] {
  return text.split(/[\n;?:]+|\.(?!\d)|(?<![\d)\s])!+/).filter((c) => c.trim().length > 0);
}

function onlyFrame(clause: string): { pure: boolean; asks: boolean } {
  const rest = clause
    .toLowerCase()
    .replace(/\b(?:no|nomor|nomer|soal|ronde|babak)\.?\s*(?:no|nomor|nomer)?\.?\s*\d+\b/g, " ");
  if (/\d/.test(rest)) return { pure: false, asks: false };
  const words = rest.match(/\p{L}+/gu) || [];
  return {
    pure: words.every((w) => ASK_WORDS.has(w) || FRAME_WORDS.has(w)),
    asks: rest.includes("=") || words.some((w) => ASK_WORDS.has(w)),
  };
}

/**
 * @param normalizedText teks soal tanpa pilihan jawaban, dinormalkan dengan cara
 *   yang sama seperti saat hitungannya diambil
 * @param expr hitungan yang diambil dari teks itu
 */
export function isCalculationRequested(normalizedText: string, expr: string): boolean {
  const pattern = expressionPattern(expr);
  if (!normalizedText || !pattern) return false;

  const MARK = "\u0001";
  const text = normalizedText.replace(/^\s*(?:no\.?\s*)?\d{1,3}\s*[.)]\s+(?=\D)/i, "").replace(pattern, MARK);
  const clauses = splitClauses(text);
  return clauses.some((clause, i) => {
    if (!clause.includes(MARK)) return false;
    const own = onlyFrame(clause.split(MARK).join(" "));
    if (!own.pure) return false;
    return own.asks || clauses.every((other, j) => j === i || onlyFrame(other.split(MARK).join(" ")).pure);
  });
}
