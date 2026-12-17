/**
 * Validator anagram untuk jawaban eksternal (round34).
 * Akar: solver lokal sudah abstain bila kandidatnya kata asal, soal lolos ke
 * model eksternal, lalu model menjawab kata yang hurufnya tidak sama
 * (mis. anagram "melati" dijawab "timah"). Jawaban anagram hanya sah bila
 * multiset hurufnya persis sama dengan kata asal dan katanya berbeda.
 * Pola generik — tidak ada kata soal uji yang dihafal.
 */

const SOURCE_PATTERNS: RegExp[] = [
  /\banagram\s+(?:dari|untuk|kata)?\s*[:=]?\s*["'“]([A-Za-zÀ-ÿ ]{3,30})["'”]/i,
  /\banagram\s+(?:dari|untuk|kata)?\s*[:=]?\s*["'“”]?([A-Za-zÀ-ÿ]{3,24})["'“”]?/i,
  /\b(?:susun|susunlah|acak|acaklah)\s+(?:kata|huruf)\s*(?:acak\s*)?(?:dari|berikut|ini)?\s*[:=]?\s*["'“”]?([A-Za-zÀ-ÿ](?:[- ]?[A-Za-zÀ-ÿ]){2,23})["'“”]?/i,
  /\b(?:kata|huruf)\s+acak\s*(?:dari|berikut|ini)?\s*[:=]?\s*["'“”]?([A-Za-zÀ-ÿ](?:[- ]?[A-Za-zÀ-ÿ]){2,23})["'“”]?/i,
  /\btebak\s+kata\s+acak\s*[:=]?\s*["'“”]?([A-Za-zÀ-ÿ](?:[- ]?[A-Za-zÀ-ÿ]){2,23})["'“”]?/i,
];

const STOPWORDS = new Set([
  "dari", "kata", "huruf", "acak", "berikut", "adalah", "yang", "berarti",
  "dengan", "untuk", "susun", "anagram", "tebak", "ini", "itu",
]);

function lettersOnly(text: string): string {
  return (text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

function signature(letters: string): string {
  return letters.split("").sort().join("");
}

/** Kata/huruf asal anagram dari soal, atau null bila soal bukan anagram. */
export function extractAnagramSource(question: string): string | null {
  const q = (question || "").trim();
  if (!/\b(?:anagram|kata\s+acak|huruf\s+acak|susun\s+(?:kata|huruf)|tebak\s+kata\s+acak)\b/i.test(q)) {
    return null;
  }
  for (const pattern of SOURCE_PATTERNS) {
    const match = q.match(pattern);
    if (!match) continue;
    const letters = lettersOnly(match[1]);
    if (letters.length >= 3 && !STOPWORDS.has(letters)) return letters;
  }
  return null;
}

export interface AnagramValidation {
  applicable: boolean;
  valid: boolean;
  source: string | null;
  reason?: string;
}

/**
 * Sah bila kandidat jawaban (kata pertama atau frasa utuh) memakai multiset
 * huruf yang persis sama dengan kata asal dan bukan kata asal itu sendiri.
 * Jawaban ragu (TIDAK PASTI dsb.) selalu lolos — abstain bukan pelanggaran.
 */
export function validateAnagramAnswer(question: string, answer: string): AnagramValidation {
  const source = extractAnagramSource(question);
  if (!source) return { applicable: false, valid: true, source: null };

  const ans = (answer || "").trim();
  if (!ans || /^(?:tidak\s+pasti|tidak\s+dapat\s+dipastikan|belum\s+ada|ambigu)/i.test(ans)) {
    return { applicable: true, valid: true, source };
  }

  const cleaned = ans.replace(/^[A-H]\.\s*/i, "").replace(/\([^)]*\)/g, " ").trim();
  const firstToken = cleaned.match(/[A-Za-zÀ-ÿ]+/)?.[0] || "";
  const candidates = [...new Set([lettersOnly(cleaned), lettersOnly(firstToken)])].filter(Boolean);
  const sourceSig = signature(source);

  for (const candidate of candidates) {
    if (candidate !== source && signature(candidate) === sourceSig) {
      return { applicable: true, valid: true, source };
    }
  }
  return {
    applicable: true,
    valid: false,
    source,
    reason: "Jawaban anagram ditolak: hurufnya tidak persis sama dengan kata asal atau mengulang kata asal.",
  };
}
