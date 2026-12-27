/**
 * Opsi meta menunjuk opsi lain ("Semua benar", "Tidak ada yang tepat", "A dan B"),
 * bukan sebuah entitas. Solver eliminasi tidak boleh menganggapnya sebagai
 * satu-satunya opsi di luar kategori, jadi soal seperti itu harus abstain.
 */
const VERDICT = "(?:yang|jawaban|pilihan|opsi|pernyataan|di\\s*atas|di\\s*antaranya|itu|adalah|satu\\s*pun|benar|salah|betul|tepat|sesuai)";
const LETTER_LIST = "[a-h](?:\\s*,\\s*[a-h])*\\s*,?\\s*(?:dan|atau|serta|&|and|or)\\s*[a-h]";

const META_OPTION_RE = new RegExp(
  "^(?:" +
    [
      `(?:semua|seluruh)(?:nya)?(?:\\s+${VERDICT})*`,
      `(?:tidak|tak)\\s+ada(?:\\s+${VERDICT})*`,
      `(?:bukan\\s+)?(?:keduanya|ketiganya|keempatnya|semuanya)(?:\\s+${VERDICT})*`,
      `(?:hanya\\s+)?(?:jawaban\\s+|pilihan\\s+|opsi\\s+)?${LETTER_LIST}(?:\\s+(?:saja|benar|salah|betul|tepat|are\\s+correct))*`,
      "(?:all|none|both|neither)(?:\\s+of)?(?:\\s+(?:the\\s+above|them|these))?(?:\\s+(?:are|is)\\s+(?:correct|true|wrong|false))?",
      `both\\s+${LETTER_LIST}`,
    ].join("|") +
    ")$"
);

export function isMetaOption(text: string): boolean {
  const normalized = (text || "").toLowerCase().replace(/["'“”().?!]+/g, " ").replace(/\s+/g, " ").trim();
  return META_OPTION_RE.test(normalized);
}
