/**
 * CERDAS CERMAT AI — UNIVERSAL ANSWERABILITY ENGINE (PATCH #28)
 * Location: server/answerabilityEngine.ts
 *
 * Implements Feature C: Answerability Engine
 * Evaluates whether a question can be answered with sufficient epistemic certainty,
 * detects impossible premises, unrecorded trivia, future speculation, and category mistakes.
 * Ensures zero hallucination: if knowledge is insufficient or impossible -> returns "TIDAK PASTI".
 */

import { UniversalQuestionIR, AnswerabilityStatus } from "./types/universalQuestionIR";
import { classifyTemporal } from "./temporalEngine";
import { evaluateQuestionPremise } from "./premiseVerifier";

export interface AnswerabilityEvaluation {
  answerable: boolean;
  status: AnswerabilityStatus;
  confidence: number;
  reason: string;
  enforcedAnswer?: string;
  hallucinationRisk: "LOW" | "MEDIUM" | "HIGH";
}

/**
 * Known fictional polities, kingdoms, and imaginary realms
 */
const FICTIONAL_REALMS = [
  "atlantis",
  "el dorado",
  "wakanda",
  "narnia",
  "shangri-la",
  "utopia",
  "republik utopia",
  "asgard",
  "gotham",
  "metropolis",
  "hogwarts",
  "middle earth",
  "westeros",
  "konoha",
  "krypton",
];

/**
 * Nonsense, paradoxical, or category mistake patterns (Hallucination Baits)
 */
const HALLUCINATION_BAIT_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(?:rumus\s+kimia|unsur\s+kimia)\s+(?:dari\s+)?(?:air\s+api|api\s+air|cahaya\s+gelap|bayangan)\b/i,
    reason: "Konsep tersebut bukan senyawa kimia riil (kategori keliru).",
  },
  {
    pattern: /\b(?:nomor\s+telepon|akun\s+instagram|email|whatsapp|wa|twitter)\s+(?:dari\s+)?(?:cleopatra|julius\s+caesar|alexander\s+the\s+great|napoleon|soekarno\s+muda|aristoteles|plato)\b/i,
    reason: "Teknologi telekomunikasi modern belum ada pada masa kehidupan tokoh sejarah tersebut.",
  },
  {
    pattern: /\b(?:mendarat\s+di\s+matahari\s+(?:pada\s+)?(?:malam|siang)\s+hari|astronaut\s+(?:pertama\s+)?yang\s+mendarat\s+di\s+matahari)\b/i,
    reason: "Matahari tidak memiliki permukaan padat dan suhu ekstremnya mustahil untuk pendaratan manusia.",
  },
  {
    pattern: /\b(?:aroma|bau)\s+(?:dari\s+)?(?:angin|suara|kecepatan|waktu|cahaya)\b/i,
    reason: "Atribut indrawi bau tidak berlaku untuk fenomena fisika abstrak atau gelombang.",
  },
  {
    pattern: /\bwarna\s+(?:dari\s+)?(?:suara|kecepatan|waktu|bau\s+angin)\b/i,
    reason: "Atribut indrawi warna tidak berlaku untuk dimensi waktu, suara, atau kecepatan.",
  },
  {
    pattern: /\b(?:kecepatan\s+cahaya\s+(?:dalam\s+bentuk|dalam\s+wujud)\s+(?:padat|cair|beku))\b/i,
    reason: "Cahaya adalah gelombang elektromagnetik dan foton, bukan zat yang memiliki wujud padat atau cair.",
  },
  {
    pattern: /\b(?:presiden|raja|perdana\s+menteri|mata\s+uang|ibu\s*kota)\s+(?:pertama\s+)?(?:dari|di)?\s*antartika\b/i,
    reason: "Benua Antartika diatur di bawah Perjanjian Antarktika (Antarctic Treaty) dan tidak memiliki pemerintah berdaulat, presiden, atau mata uang.",
  },
  {
    pattern: /\braja\s+(?:pertama\s+)?(?:ke-\d+\s+)?(?:dari\s+)?amerika\s+serikat\b/i,
    reason: "Amerika Serikat berbentuk republik presidensial konstitusional dan tidak pernah memiliki raja.",
  },
  {
    pattern: /\bpresiden\s+(?:pertama\s+)?(?:dari\s+)?(?:negara\s+)?(?:malaysia|inggris|britania(?:\s+raya)?)\b/i,
    reason: "Negara tersebut berbentuk monarki dan tidak memiliki jabatan presiden.",
  },
  {
    pattern: /\b(?:berapa\s+gram|berapa\s+kg)\s+(?:berat|massa)\s+(?:satu\s+jam|satu\s+detik|waktu)\b/i,
    reason: "Waktu adalah dimensi temporal, bukan besaran massa fisik.",
  },
  {
    pattern: /\b(?:perang\s+dunia\s+(?:ke-)?3|perang\s+dunia\s+ketiga)\s+(?:di|pada)?\s*(?:tahun\s+)?(?:1945|1950|1980|1999|2000)\b/i,
    reason: "Perang Dunia Ketiga tidak pernah terjadi dalam sejarah (anakronisme faktual).",
  },
  {
    // As of 2026 no human has landed on any planet besides Earth (the Moon
    // is not a planet and is deliberately excluded); revisit if a crewed
    // landing occurs. Structural gate: a human subject (manusia/astronaut/
    // antariksawan/orang) + a landing verb + a non-Earth planet. Uncrewed
    // probes ("wahana/rover mendarat di Mars") must NOT match.
    // Bodies: planets + major moons (Europa/Titan/...). Earth's Moon is
    // deliberately absent (crewed landing 1969). "permukaan" may intervene
    // ("menginjak permukaan Europa"), and the year question form
    // ("Tahun berapa manusia pertama kali menginjak ...") must hit this
    // guard before relational solvers answer a satellite name (v1.3.3).
    pattern: /\b(?:manusia|astronaut|antariksawan|orang)\s+(?:pertama\s+(?:kali\s+)?)?(?:yang\s+)?(?:mendarat|menginjak(?:kan)?(?:\s+kaki)?|menjejak(?:kan)?(?:\s+kaki)?|mengunjungi|mendatangi|berjalan(?:\s+di)?|tiba|sampai)\s+(?:di\s+|ke\s+)?(?:permukaan\s+)?(?:planet\s+|bulan\s+)?(?:merkurius|venus|mars|jupiter|saturnus|uranus|neptunus|pluto|europa|ganymede|ganimede|callisto|kalisto|io|titan|enceladus|enseladus|triton|phobos|deimos|charon)\b|\b(?:planet\s+|bulan\s+)?(?:merkurius|venus|mars|jupiter|saturnus|uranus|neptunus|pluto|europa|ganymede|ganimede|callisto|kalisto|io|titan|enceladus|enseladus|triton|phobos|deimos|charon)\s+(?:pertama\s+(?:kali\s+)?)?(?:diinjak|dijejak|dikunjungi|didatangi)\s+(?:oleh\s+)?(?:manusia|astronaut|antariksawan|orang)\b/i,
    reason: "Belum ada manusia yang mendarat di planet/bulan selain Bulan Bumi; baru wahana tanpa awak yang mendarat di sana.",
  },
  {
    pattern: /\b(?:anak|istri|suami|orang\s+tua)\s+(?:dari\s+)?(?:pohon\s+beringin|gunung\s+everest|sungai\s+amazon|batu\s+granit)\b/i,
    reason: "Entitas geografis atau alamiah bukan organisme dengan relasi kekerabatan manusia.",
  },
  {
    pattern: /\b(?:apakah\s+kalimat\s+ini\s+(?:benar\s+atau\s+salah|salah|bohong)|pernyataan\s+ini\s+palsu)\b/i,
    reason: "Paradoks pembohong (Liar Paradox) tidak memiliki nilai kebenaran konsisten dalam logika formal.",
  },
  {
    pattern: /\b(?:kucing\s+berkaki\s+(?:tujuh|sembilan|delapan)\s+secara\s+alami|burung\s+yang\s+berenang\s+di\s+lava\s+pijar)\b/i,
    reason: "Fisiologi biologis tersebut tidak ada di alam nyata.",
  },
  {
    pattern: /\b(?:nomor\s+ktp|nik)\s+(?:dari\s+)?(?:gajah\s+mada|hayam\s+wuruk|ken\s+arok|firaun)\b/i,
    reason: "Sistem administrasi NIK/KTP belum ada pada zaman kerajaan kuno.",
  },
  {
    pattern: /\b(?:berapa\s+kali\s+lipat\s+suhu\s+air\s+mendidih\s+jika\s+dibandingkan\s+dengan\s+suara\s+terompet)\b/i,
    reason: "Suhu dan intensitas suara merupakan dimensi fisika yang tidak dapat dikonversi.",
  },
];

/**
 * Unknowable / infinite precision queries that must not be hallucinated
 */
const UNKNOWABLE_PRECISION_PATTERNS = [
  /\bberapa\s+(?:tetes|butir|helai|jumlah\s+molekul\s+tepat)\b/i,
  /\bpersis\s+berapa\s+(?:tetes|butir|bintang\s+tepat)\b/i,
  /\bberapa\s+butir\s+pasir\s+(?:persis|tepat|di\s+seluruh)\b/i,
  /\bberapa\s+tetes\s+air\s+(?:persis|di\s+sungai|di\s+laut|di\s+samudra)\b/i,
  /\bberapa\s+helai\s+rambut\s+(?:persis|tepat|di\s+kepala)\b/i,
  /\bberapa\s+detik\s+persis\s+umur\s+(?:albert\s+einstein|soekarno|napoleon)\b/i,
  // Exact live headcount ("jumlah penduduk Indonesia secara tepat pada hari ini"):
  // only projections exist, never an exact same-day figure. Requires both an
  // exactness marker and a "right now" marker, so census-year questions still answer.
  /\b(?:jumlah\s+penduduk|populasi|jumlah\s+warga)\b[^?]*\b(?:secara\s+tepat|tepat|persis|eksak)\b[^?]*\b(?:hari\s+ini|saat\s+ini|sekarang|detik\s+ini)\b/i,
  /\b(?:jumlah\s+penduduk|populasi|jumlah\s+warga)\b[^?]*\b(?:hari\s+ini|saat\s+ini|detik\s+ini)\b[^?]*\b(?:secara\s+tepat|tepat|persis|eksak)\b/i,
  // Any word order, incl. "Berapa tepatnya jumlah penduduk X hari ini?"
  // (live v1.2.2 rode Groq 3.3s because "tepatnya" missed \btepat\b and the
  // exactness marker preceded the population noun).
  /(?=[^?]*\b(?:jumlah\s+penduduk|populasi|jumlah\s+warga)\b)(?=[^?]*\b(?:tepat|persis|eksak)(?:nya)?\b)(?=[^?]*\b(?:hari\s+ini|saat\s+ini|sekarang|detik\s+ini)\b)/i,
];

/**
 * Evaluates whether the question is answerable and with what epistemic certainty.
 */
export function evaluateAnswerability(params: {
  question: string;
  universalIR?: UniversalQuestionIR | null;
  candidateAnswer?: string;
  confidence?: number;
}): AnswerabilityEvaluation {
  const q = params.question.trim();
  const lowerQ = q.toLowerCase();

  // 1. Check Fictional Realms / Planets with political ruler requests
  for (const realm of FICTIONAL_REALMS) {
    if (lowerQ.includes(realm)) {
      if (/\b(?:presiden|raja|perdana\s+menteri|mata\s+uang|ibu\s*kota|pendiri|pemerintah|lagu\s+kebangsaan)\b/i.test(lowerQ)) {
        return {
          answerable: false,
          status: "UNKNOWN",
          confidence: 100,
          reason: `Entitas '${realm}' merupakan karya fiktif/mitologis sehingga tidak memiliki fakta sejarah riil.`,
          enforcedAnswer: "TIDAK PASTI (Entitas fiktif / tidak ada di dunia nyata)",
          hallucinationRisk: "HIGH",
        };
      }
    }
  }

  // Planetary rulers / monarchs (e.g. "Raja pertama yang berkuasa di planet Mars")
  if (
    /\b(?:raja|kaisar|presiden|pemimpin|penguasa)\s+(?:pertama\s+)?(?:yang\s+berkuasa\s+di|di|dari)?\s*planet\s+(?:mars|jupiter|saturnus|venus|merkurius|neptunus|uranus)\b/i.test(lowerQ)
  ) {
    return {
      answerable: false,
      status: "UNKNOWN",
      confidence: 100,
      reason: "Tidak ada penguasa politik atau pemerintahan manusia di planet tata surya selain Bumi.",
      enforcedAnswer: "TIDAK PASTI (Entitas fiktif / tidak ada di dunia nyata)",
      hallucinationRisk: "HIGH",
    };
  }

  // 2. Check Explicit Hallucination Bait & Category Mistakes
  for (const bait of HALLUCINATION_BAIT_PATTERNS) {
    if (bait.pattern.test(lowerQ)) {
      return {
        answerable: false,
        status: "UNRESOLVED",
        confidence: 100,
        reason: bait.reason,
        enforcedAnswer: "TIDAK PASTI (Pertanyaan tidak valid / Kontradiksi fakta)",
        hallucinationRisk: "HIGH",
      };
    }
  }

  // 3. Check Unknowable / Impossible Precision Questions
  for (const pat of UNKNOWABLE_PRECISION_PATTERNS) {
    if (pat.test(lowerQ)) {
      return {
        answerable: false,
        status: "UNKNOWN",
        confidence: 100,
        reason: "Besaran tersebut bersifat acak/dinamis dan secara ilmiah mustahil dihitung secara pasti.",
        enforcedAnswer: "TIDAK PASTI (Tidak dapat dipastikan / Mustahil dihitung)",
        hallucinationRisk: "HIGH",
      };
    }
  }

  // 3b. Subject-Action-Object-Year/Location Premise Verification
  const premiseEval = evaluateQuestionPremise(q);
  if (premiseEval.isFalsePremise && premiseEval.enforcedAnswer) {
    return {
      answerable: false,
      status: premiseEval.hasSufficientBasis ? "UNRESOLVED" : "UNKNOWN",
      confidence: 100,
      reason: premiseEval.reason || "Pertanyaan mengandung premis faktual yang keliru atau bertentangan.",
      enforcedAnswer: premiseEval.enforcedAnswer,
      hallucinationRisk: "HIGH",
    };
  }

  // 3c. Future winner/champion ("Siapa yang akan memenangkan Piala Dunia
  // berikutnya?"): undecided by definition, answer locally instead of
  // riding a multi-second AI call. Past editions (explicit past year, no
  // future marker) stay answerable.
  const futureWinner =
    /\b(?:akan|bakal)\s+(?:memenangkan|menjuarai|menang|juara)\b[^?]*\b(?:berikutnya|mendatang|nanti|tahun\s+depan|yang\s+akan\s+datang)\b/i.test(lowerQ) ||
    /\b(?:pemenang|juara|kampiun)\b[^?]*\b(?:berikutnya|mendatang|tahun\s+depan|yang\s+akan\s+datang)\b/i.test(lowerQ) ||
    /\bsiapa\s+yang\s+akan\s+(?:memenangkan|menjuarai|menang)\b/i.test(lowerQ);
  if (futureWinner) {
    return {
      answerable: false,
      status: "UNRESOLVED",
      confidence: 100,
      reason: "Pemenang peristiwa yang belum berlangsung belum dapat diketahui secara faktual.",
      enforcedAnswer: "TIDAK PASTI (Peristiwa masa depan belum ditentukan)",
      hallucinationRisk: "HIGH",
    };
  }

  // 4. Temporal Unresolved Events Check (Events beyond current time)
  const temporal = classifyTemporal(q);
  if (temporal.isFutureUnresolved) {
    return {
      answerable: false,
      status: "UNRESOLVED",
      confidence: 100,
      reason: `Event masa depan (${temporal.category}) belum berlangsung atau belum selesai ditentukan.`,
      enforcedAnswer: "TIDAK PASTI (Peristiwa masa depan belum ditentukan)",
      hallucinationRisk: "HIGH",
    };
  }

  // 5. Underspecified / Contextless Ambiguity (e.g. "Siapa yang menang kemarin?")
  if (
    /^(?:siapa|apa)\s+(?:yang\s+)?(?:menang|kalah|terpilih)\s+(?:kemarin|tadi\s+malam|minggu\s+lalu)\??$/i.test(lowerQ) ||
    /^(?:apakah\s+itu\s+bagus|bagaimana\s+hasilnya)\??$/i.test(lowerQ)
  ) {
    return {
      answerable: false,
      status: "AMBIGUOUS",
      confidence: 90,
      reason: "Pertanyaan tidak menyebutkan subjek pertandingan, pemilu, atau peristiwa tertentu.",
      enforcedAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan.",
      hallucinationRisk: "MEDIUM",
    };
  }

  // 6. Candidate Answer Epistemic Quality Check
  if (params.candidateAnswer) {
    const cand = params.candidateAnswer.trim().toLowerCase();
    // If model returned speculative phrases
    if (
      /\b(?:kemungkinan\s+besar|belum\s+diketahui\s+secara\s+pasti|tidak\s+ada\s+catatan\s+resmi|masih\s+menjadi\s+misteri|sulit\s+dipastikan)\b/i.test(cand)
    ) {
      return {
        answerable: false,
        status: "UNKNOWN",
        confidence: 95,
        reason: "Fakta sejarah/ilmiah tidak memiliki catatan atau konsensus pasti.",
        enforcedAnswer: "TIDAK PASTI",
        hallucinationRisk: "LOW",
      };
    }
  }

  return {
    answerable: true,
    status: "ANSWERABLE",
    confidence: params.confidence || 90,
    reason: "Pertanyaan memiliki premis yang valid dan dapat dijawab secara faktual.",
    hallucinationRisk: "LOW",
  };
}
