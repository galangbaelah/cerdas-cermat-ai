/**
 * Regression tests for the context-resolver "-nya" bug found live 2026-12-14.
 *
 * Bug: after answering "Amerika Selatan" (a continent), the next standalone
 * age question "Ibu berusia 40 tahun dan anaknya 10 tahun..." was rewritten
 * to "...anak Amerika Selatan 10 tahun... (Tokoh: Amerika Selatan)" because
 * (1) inferEntityType classified the continent as PERSON and (2) any
 * possessive "-nya" in a complete question was resolved from context.
 *
 * Run: npm run test:context-resolver (pure local, no paid API calls)
 */
import {
  clearSessionContext,
  inferEntityType,
  resolveFollowUpQuery,
  updateSessionContext,
} from "../server/conversationContext";
import { solveAgeProblem } from "../server/localMath";
import { ENGINE_CACHE_KEY_PREFIX, ENGINE_CACHE_VERSION } from "../server/learnedCache";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, detail = "") {
  if (cond) {
    passed++;
    console.log(`PASS ${name}`);
  } else {
    failed++;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

// 1. Entity typing: continents/places are not persons, real persons still are.
check("infer Amerika Selatan bukan PERSON", inferEntityType("Amerika Selatan") !== "PERSON", inferEntityType("Amerika Selatan"));
check("infer Amerika Utara bukan PERSON", inferEntityType("Amerika Utara") !== "PERSON");
check("infer Marie Curie PERSON", inferEntityType("Marie Curie") === "PERSON", inferEntityType("Marie Curie"));

// 2. Exact live reproduction P1 -> P2: standalone question must be untouched.
const sid = "test-context-nya";
clearSessionContext(sid);
updateSessionContext(sid, {
  previousQuestion: "Negara yang ibu kotanya Lima terletak di benua apa?",
  previousAnswer: "Amerika Selatan",
} as any);
const p2 = "Ibu berusia 40 tahun dan anaknya 10 tahun. Berapa tahun lagi usia ibu tepat dua kali usia anaknya?";
const r2 = resolveFollowUpQuery(p2, sid);
check("P2 soal tidak berubah", r2.resolvedQuestion === p2, r2.resolvedQuestion);
check("P2 bukan follow-up", r2.isFollowUp === false);
check("P2 tidak mengandung Amerika Selatan", !/amerika selatan/i.test(r2.resolvedQuestion));

// 3. Age solver explanation is sensible for the same question.
const age = solveAgeProblem(p2);
check("usia jawaban 20 tahun", age?.answer === "20 tahun", age?.answer);
check(
  "usia penjelasan wajar (ibu/anak)",
  !!age && /ibu/i.test(age.explanation) && /anak/i.test(age.explanation) && !/berusia|selatan/i.test(age.explanation),
  age?.explanation
);

// 4. Standalone "-nya" question stays untouched even with a person in context.
clearSessionContext(sid);
updateSessionContext(sid, {
  previousQuestion: "Ilmuwan perempuan yang meraih Nobel Fisika tahun 1903 dan Nobel Kimia tahun 1911 adalah siapa?",
  previousAnswer: "Marie Curie",
} as any);
const standalone = "Seorang ayah berusia 36 tahun dan anaknya 6 tahun. Berapa tahun lagi usia ayah tepat dua kali usia anaknya?";
const rStandalone = resolveFollowUpQuery(standalone, sid);
check("soal usia mandiri tidak berubah", rStandalone.resolvedQuestion === standalone, rStandalone.resolvedQuestion);

// 5. Genuine follow-ups still resolve (benchmark FOL-01..03 behaviour).
const fol2 = resolveFollowUpQuery("Ia lahir di kota apa?", sid);
check("FOL-02 Ia -> Marie Curie", /marie curie/i.test(fol2.resolvedQuestion), fol2.resolvedQuestion);
const fol3 = resolveFollowUpQuery(
  "Unsur radioaktif yang ia temukan bersama suaminya dan dinamai menurut tanah kelahirannya adalah unsur apa?",
  sid
);
check("FOL-03 ia -> Marie Curie", /marie curie/i.test(fol3.resolvedQuestion), fol3.resolvedQuestion);

// 6. Elliptical possessive follow-ups still resolve to the person anchor.
clearSessionContext(sid);
updateSessionContext(sid, {
  previousQuestion: "Siapakah presiden pertama Republik Indonesia?",
  previousAnswer: "Ir. Soekarno",
} as any);
const wakil = resolveFollowUpQuery("Siapakah wakilnya?", sid);
check("wakilnya -> Soekarno", /soekarno/i.test(wakil.resolvedQuestion), wakil.resolvedQuestion);
const istri = resolveFollowUpQuery("Siapa nama istrinya?", sid);
check("istrinya -> Soekarno", /soekarno/i.test(istri.resolvedQuestion), istri.resolvedQuestion);

// 7. Cache versioning: keys carry the engine version, pre-fix keys do not
// match the current prefix and are dropped from the persistent cache on load.
check("ENGINE_CACHE_VERSION terisi", ENGINE_CACHE_VERSION.length > 0, ENGINE_CACHE_VERSION);
check("prefix kunci cache memuat versi", ENGINE_CACHE_KEY_PREFIX === `ENG:${ENGINE_CACHE_VERSION}:`, ENGINE_CACHE_KEY_PREFIX);
check(
  "kunci cache lama (pra-versi) tidak cocok prefix",
  !"AUTO:SEM:UNKNOWN:POS::E[]:T[benua+lima]".startsWith(ENGINE_CACHE_KEY_PREFIX)
);

console.log(`\n${passed}/${passed + failed} PASS`);
if (failed > 0) process.exit(1);
