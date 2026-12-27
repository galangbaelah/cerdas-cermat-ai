/**
 * Grounded-answer guards (round31).
 * Akar dua kegagalan live: bukti pencarian sudah diambil, tetapi jawaban
 * akhir tidak terikat ke bukti itu.
 * 1) Soal pemenang ajang+kategori+tahun dijawab "Tidak Dapat Dipastikan"
 *    padahal snippet menyebut pemenangnya.
 * 2) Soal harga dinamis dijawab angka karangan model di luar rentang
 *    referensi web yang ditampilkan aplikasi sendiri.
 * Semua pola di sini generik — tidak ada nama/harga soal uji yang dihafal.
 */
import type { TavilySearchResultItem } from "./tavilySearch";

export interface GroundedGuardResult {
  answer: string;
  changed: boolean;
  decision: "PROMOTED" | "PRICE_FROM_REFERENCE" | "PRICE_OK" | "ABSTAIN_NO_REFERENCE" | "UNCHANGED";
  supportingSources: number;
  hasRival: boolean;
}

const UNCERTAIN = /^(?:tidak\s+pasti|tidak\s+dapat\s+dipastikan|belum\s+dapat\s+dipastikan)/i;
const NOMINATION = /\b(?:nominasi|nominee|shortlist|kandidat|prediksi|diprediksi|favorit|peluang|berpeluang|calon)\b/i;
const WIN_VERB =
  "(?:wins?|won|winning|winner|pemenang|memenangkan|meraih|menerima|dianugerahi|received|receives|awarded|juara|champion)";

const CATEGORY_ALIASES: Record<string, string[]> = {
  sastra: ["sastra", "literature", "literatur"],
  perdamaian: ["perdamaian", "peace"],
  fisika: ["fisika", "physics"],
  kimia: ["kimia", "chemistry"],
  kedokteran: ["kedokteran", "medicine", "fisiologi", "physiology"],
  ekonomi: ["ekonomi", "economics"],
};

const AUTHORITATIVE_DOMAINS = [
  "nobelprize.org", "oscars.org", "academyawards.org", "fifa.com", "uefa.com",
  "olympics.com", "the-oscars.com", "grammy.com", "pulitzer.org",
];

function domainOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); }
  catch { return ""; }
}

export interface AwardTarget { year: string; categoryTerms: string[]; eventTerms: string[] }

export function detectAwardTarget(question: string): AwardTarget | null {
  const q = (question || "").toLowerCase();
  if (!/\b(?:siapa|pemenang|penerima|peraih|juara|memenangkan|meraih)\b/.test(q)) return null;
  const year = q.match(/\b(20\d{2})\b/)?.[1];
  if (!year) return null;
  const eventTerms: string[] = [];
  if (/\bnobel\b/.test(q)) eventTerms.push("nobel");
  if (/\boscar\b/.test(q)) eventTerms.push("oscar", "academy award");
  if (/\bpiala\s+dunia\b/.test(q)) eventTerms.push("piala dunia", "world cup");
  if (/\bliga\s+champions\b/.test(q)) eventTerms.push("liga champions", "champions league");
  if (/\bgrammy\b/.test(q)) eventTerms.push("grammy");
  if (/\bpulitzer\b/.test(q)) eventTerms.push("pulitzer");
  if (eventTerms.length === 0) return null;
  const categoryTerms: string[] = [];
  for (const [key, aliases] of Object.entries(CATEGORY_ALIASES)) {
    if (aliases.some((a) => new RegExp(`\\b${a}\\b`).test(q))) categoryTerms.push(...aliases, key);
  }
  if (/\bfilm\s+terbaik\b|\bbest\s+picture\b/.test(q)) categoryTerms.push("film terbaik", "best picture");
  return { year, categoryTerms: [...new Set(categoryTerms)], eventTerms };
}

const NAME = "([A-Z][\\p{L}'’.-]+(?:\\s+(?:[A-Z][\\p{L}'’.-]+|de|van|von|al|bin|binti)){0,3})";

function extractNamesFromText(text: string): string[] {
  const names: string[] = [];
  const patterns = [
    new RegExp(`${NAME}\\s+(?:${WIN_VERB})\\b`, "gu"),
    new RegExp(`(?:${WIN_VERB})(?:\\s+oleh|\\s+is|\\s*:)?\\s+${NAME}`, "gu"),
    new RegExp(`(?:dimenangkan|diraih|diterima)\\s+oleh\\s+${NAME}`, "gu"),
    new RegExp(`(?:pemenang|penerima|peraih|juara)[^.!?]{0,60}?\\b(?:adalah|ialah)\\s+${NAME}`, "giu"),
  ];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      const name = m[1].trim().replace(/\s+/g, " ").replace(/[.,;:]+$/, "");
      if (name.length >= 3 && !/\b(?:nobel|oscar|grammy|pulitzer|prize|physics|chemistry|literature|economics|peace|medicine|sastra|fisika|kimia|ekonomi|perdamaian|kedokteran|champions|league|world|cup|piala|dunia|liga)\b/i.test(name)
        && !/^(?:The|This|That|Tahun|Pada|Untuk|Dengan|Dari)$/i.test(name)) names.push(name);
    }
  }
  return names;
}

export function extractGroundedAwardCandidate(
  question: string,
  results: TavilySearchResultItem[] | undefined
): { candidate: string; supportingSources: number; hasRival: boolean } | null {
  const target = detectAwardTarget(question);
  if (!target || !results?.length) return null;
  const support = new Map<string, { domains: Set<string>; authoritative: boolean; display: string }>();

  for (const r of results) {
    const text = `${r.title || ""}. ${r.content || ""}`;
    const lower = text.toLowerCase();
    if (!lower.includes(target.year)) continue;
    if (!target.eventTerms.some((t) => lower.includes(t))) continue;
    if (target.categoryTerms.length && !target.categoryTerms.some((t) => lower.includes(t))) continue;
    if (NOMINATION.test(text) && !new RegExp(`\\b${WIN_VERB}\\b`, "i").test(text)) continue;
    const domain = domainOf(r.url || "");
    for (const name of extractNamesFromText(text)) {
      const key = name.toLowerCase();
      const entry = support.get(key) || { domains: new Set<string>(), authoritative: false, display: name };
      if (domain) entry.domains.add(domain);
      if (AUTHORITATIVE_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`))) entry.authoritative = true;
      support.set(key, entry);
    }
  }

  const ranked = [...support.values()].sort((a, b) => b.domains.size - a.domains.size);
  if (!ranked.length) return null;
  const top = ranked[0];
  const rival = ranked[1];
  const hasRival = Boolean(rival && rival.domains.size >= top.domains.size);
  if (hasRival) return null;
  if (top.domains.size >= 2 || top.authoritative) {
    return { candidate: top.display, supportingSources: top.domains.size, hasRival: false };
  }
  return null;
}

// ---------- Harga / nilai dinamis ----------

export function isDynamicPriceQuery(question: string): boolean {
  const q = (question || "").toLowerCase();
  if (/\b(?:tahun|pada)\s+(?:19|20)\d{2}\b/.test(q) && !/\b(?:hari\s+ini|sekarang|terbaru|terkini)\b/.test(q)) return false;
  return /\b(?:harga|kurs|tarif|indeks|saham|emas|perak|bitcoin|btc|dolar|usd)\b/.test(q) &&
    /\b(?:hari\s+ini|sekarang|terbaru|terkini|saat\s+ini|per\s+gram|per\s+troy|berapa)\b/.test(q);
}

export interface PriceReference { value: number; label: string; priority: number; dateLabel?: string }

const PRICE_RE = /rp\.?\s*([\d]{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?|\d{4,})/gi;

export function extractPriceReferences(
  question: string,
  results: TavilySearchResultItem[] | undefined
): PriceReference[] {
  if (!results?.length) return [];
  const refs: PriceReference[] = [];
  for (const r of results) {
    const text = `${r.title || ""} ${r.content || ""}`;
    const lower = text.toLowerCase();
    const domain = domainOf(r.url || "");
    let label = "referensi web";
    let priority = 3;
    if (/antam|logam\s*mulia/.test(lower) || domain.includes("logammulia")) { label = "Antam"; priority = 1; }
    else if (/pegadaian|galeri\s*24|\bubs\b/.test(lower)) { label = "Pegadaian"; priority = 2; }
    else if (/spot|24\s*k|24\s*karat/.test(lower)) { label = "spot 24K"; priority = 4; }
    const dateLabel = text.match(/\b\d{1,2}\s+(?:Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+20\d{2}\b/i)?.[0];
    for (const m of text.matchAll(PRICE_RE)) {
      const raw = m[1].replace(/\.(?=\d{3}\b)/g, "").replace(",", ".");
      const value = Number(raw);
      if (Number.isFinite(value) && value >= 1000) refs.push({ value, label, priority, dateLabel });
    }
  }
  return refs.sort((a, b) => a.priority - b.priority);
}

function parseAnswerNumber(answer: string): number | null {
  const m = answer.match(/rp\.?\s*([\d]{1,3}(?:[.,]\d{3})+|\d{4,})/i) || answer.match(/\b([\d]{1,3}(?:[.,]\d{3})+)\b/);
  if (!m) return null;
  const value = Number(m[1].replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
  return Number.isFinite(value) ? value : null;
}

/**
 * Situs kurs menulis "18.419,57" atau "18,360.00" tanpa "Rp". Angka seperti itu hanya
 * membenarkan jawaban kurs dolar bila persis sama (bagian bulat) dan sumbernya memuat
 * dolar serta rupiah; tidak pernah dipakai untuk mengganti jawaban.
 */
function isRateQuotedVerbatim(question: string, value: number, results: TavilySearchResultItem[]): boolean {
  if (!/\b(?:kurs|nilai\s+tukar|dolar|dollar|usd)\b/i.test(question) || /\b(?:emas|perak|saham|bitcoin|btc)\b/i.test(question)) return false;
  return results.some((r) => {
    const text = `${r.title || ""} ${r.content || ""}`;
    if (!/\b(?:dolar|dollar|usd)\b/i.test(text) || !/\b(?:rupiah|idr|kurs)\b/i.test(text)) return false;
    return [...text.matchAll(/(?<![\d.,])(\d{1,3}(?:[.,]\d{3})+)(?:[.,]\d{1,2})?(?![\d]|[.,]\d)/g)]
      .some((m) => Number(m[1].replace(/[.,]/g, "")) === Math.floor(value));
  });
}

function formatRupiah(value: number): string {
  return `Rp${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function applyGroundedGuards(
  question: string,
  answer: string,
  results: TavilySearchResultItem[] | undefined
): GroundedGuardResult {
  const unchanged: GroundedGuardResult = {
    answer, changed: false, decision: "UNCHANGED", supportingSources: 0, hasRival: false,
  };

  // Patch 1: promosi kandidat grounded bila model menyerah / berbeda.
  const award = extractGroundedAwardCandidate(question, results);
  if (award && (UNCERTAIN.test(answer.trim()) || !answer.toLowerCase().includes(award.candidate.toLowerCase()))) {
    return {
      answer: award.candidate, changed: true, decision: "PROMOTED",
      supportingSources: award.supportingSources, hasRival: false,
    };
  }

  // Patch 2: gerbang konsistensi angka harga dinamis.
  if (isDynamicPriceQuery(question)) {
    const refs = extractPriceReferences(question, results);
    if (!refs.length) {
      const stated = parseAnswerNumber(answer);
      if (stated !== null && results !== undefined) {
        if (isRateQuotedVerbatim(question, stated, results)) return { ...unchanged, decision: "PRICE_OK", supportingSources: 1 };
        return { answer: "Tidak Dapat Dipastikan", changed: true, decision: "ABSTAIN_NO_REFERENCE", supportingSources: 0, hasRival: false };
      }
      return unchanged;
    }
    const answerValue = parseAnswerNumber(answer);
    const consistent = answerValue !== null &&
      refs.some((r) => Math.abs(answerValue - r.value) / r.value <= 0.01);
    if (consistent) return { ...unchanged, decision: "PRICE_OK", supportingSources: refs.length };
    const chosen = refs[0];
    const unit = /per\s+gram/i.test(question) ? " per gram" : "";
    const date = chosen.dateLabel ? ` (per ${chosen.dateLabel})` : "";
    return {
      answer: `${chosen.label}${unit} ${formatRupiah(chosen.value)}${date}`,
      changed: true, decision: "PRICE_FROM_REFERENCE",
      supportingSources: refs.length, hasRival: false,
    };
  }

  return unchanged;
}
