/**
 * Memadatkan isi hasil pencarian untuk prompt model: pilih potongan yang paling
 * relevan dengan soal, bukan sekadar N karakter pertama. Hasil mentahnya tidak
 * diubah, jadi pagar `groundedAnswer` tetap memvalidasi terhadap sumber lengkap.
 */
const STOPWORDS = new Set(
  "apa apakah siapa siapakah berapa kapan mana manakah yang dan atau dari dalam pada untuk dengan adalah ini itu saat hari sekarang negara tahun nama terhadap".split(" ")
);
const DATE_RE =
  /\b\d{1,2}[\s/-](?:jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec|\d{1,2})[a-z]*[\s/-]\d{2,4}\b/i;
const NUMERIC_QUESTION_RE = /\b(?:berapa|kapan|harga|kurs|nilai\s+tukar|suhu|cuaca|jumlah|tahun|tanggal)\b/i;
const MIN_SEGMENT_CHARS = 60;

/** Pecah per kalimat/baris; baris pendek digabung agar label dan angkanya tidak terpisah. */
function splitSegments(content: string): string[] {
  const parts = content
    .split(/\n+|(?<=[.!?])\s+(?=[\p{Lu}\d#"“])/u)
    .map((p) => p.replace(/\s+/g, " ").replace(/^#+\s*/, "").trim())
    .filter(Boolean);
  const segments: string[] = [];
  for (const part of parts) {
    const last = segments.length - 1;
    if (last >= 0 && segments[last].length < MIN_SEGMENT_CHARS) segments[last] += ` ${part}`;
    else segments.push(part);
  }
  return segments;
}

function clip(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  // Potong di batas kata supaya angka tidak terbelah menjadi angka lain.
  const cut = text.slice(0, maxChars - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 1)).trimEnd()}…`;
}

export function pickRelevantSnippet(content: string, question: string, maxChars: number): string {
  const flat = (content || "").replace(/\s+/g, " ").trim();
  if (flat.length <= maxChars) return flat;

  const keywords = [...new Set((question.toLowerCase().match(/[\p{L}\d]{3,}/gu) || []).filter((w) => !STOPWORDS.has(w)))];
  const wantsNumber = NUMERIC_QUESTION_RE.test(question);
  const ranked = splitSegments(content)
    .map((text, index) => {
      const lower = text.toLowerCase();
      let score = keywords.filter((k) => lower.includes(k)).length * 2;
      if (wantsNumber && /\d/.test(text)) score += /\d[.,]\d{3}/.test(text) ? 3 : 1;
      if (DATE_RE.test(text)) score += 1;
      if (index === 0) score += 1;
      return { text, index, score };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const chosen = [{ ...ranked[0], text: clip(ranked[0].text, maxChars) }];
  let used = chosen[0].text.length;
  for (const seg of ranked.slice(1)) {
    if (seg.score <= 1 || used + seg.text.length + 1 > maxChars) continue;
    chosen.push(seg);
    used += seg.text.length + 1;
  }
  return chosen.sort((a, b) => a.index - b.index).map((s) => s.text).join(" ");
}

/** Domain saja: cukup untuk menilai sumber, jauh lebih pendek daripada URL penuh. */
export function sourceDomain(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); }
  catch { return ""; }
}
