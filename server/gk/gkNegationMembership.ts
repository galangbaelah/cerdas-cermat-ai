import type { MathResult } from "../localMath";
import { CATEGORY_BANKS, ITEM_CATEGORIES } from "../../shared/knowledge/categoryMembership";
import { PROVINSI_IBUKOTA, NEGARA_INFO } from "./gkTables";
void PROVINSI_IBUKOTA; void NEGARA_INFO;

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

