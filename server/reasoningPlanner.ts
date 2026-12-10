/**
 * REASONING PLANNER & KNOWLEDGE STRATEGY ENGINE (PATCH #25)
 * Location: server/reasoningPlanner.ts
 *
 * Implements:
 * 1. Structured internal reasoning plan generation (SINGLE_HOP, MULTI_HOP, COMPARISON, FILTER,
 *    AGGREGATION, CAUSAL, TEMPORAL, CALCULATION, DEFINITION, TRANSLATION, VERIFICATION, NEGATION, MIXED)
 * 2. Knowledge Resolution Strategy decision layer (LOCAL_DETERMINISTIC, LOCAL_GRAPH, LOCAL_MATH,
 *    LOCAL_TEMPORAL, LOCAL_TRANSLATION, LLM_FALLBACK, UNKNOWN)
 * 3. Structured LLM Fallback context synthesis (QUESTION, IR, ENTITIES, RELATIONS, ANSWER TYPE,
 *    CONSTRAINTS, REASONING PLAN, KNOWN VERIFIED FACTS, KNOWN UNKNOWN FACTS, REQUIRED OUTPUT)
 */

import {
  UniversalQuestionIR,
  ReasoningPlan,
  ReasoningOperationType,
  ReasoningPlanStep,
  KnowledgeResolutionStrategy,
  KnowledgeGapStatus,
  KnowledgeGapClassification,
  AdaptiveStrategy,
  ExplanationDepth,
  AdaptiveStrategySelection,
  ConversationTurnContext,
} from "./types/universalQuestionIR";

/**
 * CHECKPOINT #31: Knowledge Gap Detection
 * Classifies the epistemic knowledge state for the inquiry:
 * - SOLVED_LOCALLY: Deterministic fast path produced a verified answer.
 * - SOLVABLE_BY_REASONING: Solvable via multi-hop, graph relations, or comparative deduction.
 * - NEEDS_AI_FALLBACK: Open-domain knowledge gap requiring external LLM reasoning.
 * - AMBIGUOUS: Underspecified terms, polysemy, or lack of critical contextual reference.
 * - INSUFFICIENT_EVIDENCE: Category mistake, contradictory premise, or unknowable trivia.
 * - EXTERNAL_FAILURE: API rate limit (429), 503, timeout, or network disconnect.
 */
export function classifyKnowledgeGap(params: {
  question: string;
  ir?: UniversalQuestionIR | null;
  deterministicAnswer?: string | null;
  isDeterministicVerified?: boolean;
  isReasoningSolvable?: boolean;
  isAmbiguous?: boolean;
  ambiguityReason?: string;
  isInsufficientEvidence?: boolean;
  insufficientReason?: string;
  externalError?: any;
}): KnowledgeGapClassification {
  const {
    question,
    ir,
    deterministicAnswer,
    isDeterministicVerified,
    isReasoningSolvable,
    isAmbiguous,
    ambiguityReason,
    isInsufficientEvidence,
    insufficientReason,
    externalError,
  } = params;

  // 1. External failure (API timeout, 429, 503, invalid response)
  if (externalError) {
    return {
      status: "EXTERNAL_FAILURE",
      reason: typeof externalError === "string" ? externalError : externalError?.message || "Kegagalan komunikasi API eksternal.",
      reasoningEligible: false,
      fallbackEligible: true,
    };
  }

  // 2. Ambiguity check
  if (isAmbiguous || ir?.ambiguity?.isAmbiguous || ir?.answerability === "AMBIGUOUS") {
    return {
      status: "AMBIGUOUS",
      reason: ambiguityReason || ir?.ambiguity?.reason || "Pertanyaan memiliki entitas ambigu atau kurang spesifik.",
      reasoningEligible: false,
      fallbackEligible: false,
    };
  }

  // 3. Insufficient evidence / impossible premise check
  if (
    isInsufficientEvidence ||
    ir?.answerability === "UNKNOWN" ||
    ir?.answerability === "UNRESOLVED" ||
    ir?.temporalContext?.isFutureUnresolved
  ) {
    return {
      status: "INSUFFICIENT_EVIDENCE",
      reason: insufficientReason || "Informasi tidak cukup, premis mustahil, atau peristiwa masa depan belum ditentukan.",
      reasoningEligible: false,
      fallbackEligible: false,
    };
  }

  // 4. Solved locally (deterministic fast-paths with verified confidence)
  if (deterministicAnswer && isDeterministicVerified) {
    return {
      status: "SOLVED_LOCALLY",
      reason: "Jawaban berhasil dipastikan secara deterministik pada basis pengetahuan lokal.",
      deterministicCandidate: deterministicAnswer,
      reasoningEligible: false,
      fallbackEligible: false,
    };
  }

  // 5. Solvable by reasoning graph (multi-hop, comparison, deductive evaluation)
  const isReasoningCandidate =
    isReasoningSolvable ||
    ir?.intent === "COMPARISON" ||
    ir?.intent === "FACTUAL_MULTI_HOP" ||
    ir?.intent === "LOGICAL" ||
    Boolean(ir?.relations && ir.relations.length > 1) ||
    Boolean(ir?.constraints?.comparative) ||
    Boolean(ir?.constraints?.superlative);

  if (isReasoningCandidate) {
    return {
      status: "SOLVABLE_BY_REASONING",
      reason: "Pertanyaan melibatkan penelusuran relasi multi-hop atau penalaran komparasi pada graph.",
      reasoningEligible: true,
      fallbackEligible: true,
    };
  }

  // 6. Needs AI Fallback (Open-domain inquiry beyond local graph)
  return {
    status: "NEEDS_AI_FALLBACK",
    reason: "Pertanyaan open-domain yang valid memerlukan AI fallback (Groq/Gemini).",
    reasoningEligible: false,
    fallbackEligible: true,
  };
}

/**
 * Determines explanation depth based on user inquiry intent and ExpectedAnswerType
 * according to Patch #30 Requirement 4:
 * - FACT: direct concise fact
 * - DEFINITION: concise concept definition
 * - WHY: main reason and relevant mechanism
 * - HOW: process or steps
 * - COMPARISON: comparison outcome and comparative attribute
 * - MULTI_STEP: multi-step relational connection
 * - QUIZ: multiple choice format
 * - EXACT_CHALLENGE: preserve exact target string
 */
export function determineExplanationDepth(
  ir: UniversalQuestionIR,
  isChallenge: boolean = false
): ExplanationDepth {
  if (isChallenge) return "EXACT_CHALLENGE";
  if (ir.expectedAnswerType === "MULTIPLE_CHOICE") return "QUIZ";
  if (ir.expectedAnswerType === "WHY" || ir.expectedAnswerType === "CAUSE" || ir.intent === "CAUSAL") return "WHY";
  if (ir.expectedAnswerType === "HOW" || ir.expectedAnswerType === "PROCESS") return "HOW";
  if (ir.expectedAnswerType === "DEFINITION" || ir.intent === "DEFINITION") return "DEFINITION";
  if (ir.expectedAnswerType === "COMPARISON" || ir.intent === "COMPARISON" || ir.constraints.comparative || ir.constraints.superlative) {
    return "COMPARISON";
  }
  if (ir.intent === "FACTUAL_MULTI_HOP" || (ir.relations && ir.relations.length > 1) || ir.intent === "MIXED_REASONING") {
    return "MULTI_STEP";
  }
  return "FACT";
}

/**
 * Patch #30 Lightweight Adaptive Strategy Selector
 * Evaluates UniversalQuestionIR signals to select the optimal answering strategy:
 * A. FAST_DETERMINISTIC
 * B. STRUCTURED_REASONING
 * C. EXPLANATORY_REASONING
 * D. CONTEXTUAL_REASONING
 * E. FRESHNESS_AWARE
 * F. CLARIFICATION_OR_UNCERTAINTY
 */
export function selectAdaptiveStrategy(
  ir: UniversalQuestionIR,
  context?: ConversationTurnContext | null,
  isChallenge: boolean = false
): AdaptiveStrategySelection {
  const depth = determineExplanationDepth(ir, isChallenge);
  const qLower = (ir.rawQuestion || "").toLowerCase();

  // 1. CLARIFICATION_OR_UNCERTAINTY (Ambiguous entities, conflicting premises, or insufficient knowledge)
  if (
    ir.ambiguity?.isAmbiguous ||
    ir.answerability === "AMBIGUOUS" ||
    ir.answerability === "UNRESOLVED"
  ) {
    return {
      strategy: "CLARIFICATION_OR_UNCERTAINTY",
      reason: ir.ambiguity?.reason || "Pertanyaan memiliki entitas ambigu atau informasi tidak cukup.",
      verificationNeeded: false,
      explanationDepth: depth,
      secondaryStrategies: [],
    };
  }

  // 2. CONTEXTUAL_REASONING (Pronouns, ellipsis, ordinal/ranking continuation, or previous list reference)
  const isContextual =
    ir.intent === "FOLLOW_UP" ||
    Boolean(ir.constraints.isFollowUp) ||
    /\b(?:dia|ia|beliau|tokoh\s+tersebut|negara\s+tersebut|kota\s+tersebut|planet\s+tersebut|tempat\s+itu|hal\s+tersebut)\b/i.test(qLower) ||
    /\b(?:yang\s+kedua|yang\s+ketiga|urutan\s+kedua|setelah\s+itu|berikutnya|dan\s+kapan|lalu\s+siapa|dan\s+di\s+mana)\b/i.test(qLower) ||
    Boolean(context && (context.activeEntity || context.activeList) && !ir.entities.some(e => e.confidence > 0.8 && e.type === "PERSON") && /\b(?:lahir|wafat|meninggal|kapan|di\s+mana)\b/i.test(qLower));

  if (isContextual) {
    return {
      strategy: "CONTEXTUAL_REASONING",
      reason: "Pertanyaan merujuk ke entitas, kata ganti, elipsis, atau daftar percakapan sebelumnya.",
      verificationNeeded: true,
      explanationDepth: depth,
      secondaryStrategies: ["STRUCTURED_REASONING"],
    };
  }

  // 3. FRESHNESS_AWARE (Live/changing information, unresolved future events, recent sports/ranks/news)
  const isFreshness =
    Boolean(ir.temporalContext?.isFreshnessSensitive) ||
    Boolean(ir.temporalContext?.isFutureUnresolved) ||
    /\b(?:berita\s+terbaru|hari\s+ini|terkini|skor|harga\s+emas|kurs|jabatan\s+saat\s+ini|presiden\s+saat\s+ini)\b/i.test(qLower);

  if (isFreshness) {
    return {
      strategy: "FRESHNESS_AWARE",
      reason: "Pertanyaan memerlukan informasi terbaru atau penjagaan kepastian temporal.",
      verificationNeeded: true,
      explanationDepth: depth,
      secondaryStrategies: ["STRUCTURED_REASONING"],
    };
  }

  // 4. EXPLANATORY_REASONING (Why questions, how things work, conceptual definitions, causal processes)
  const isExplanatory =
    depth === "WHY" ||
    depth === "HOW" ||
    depth === "DEFINITION" ||
    ir.intent === "CAUSAL" ||
    ir.intent === "EXPLANATION" ||
    ir.answerType === "EXPLANATION" ||
    /\b(?:kenapa|mengapa|bagaimana|jelaskan|apa\s+fungsi|cara\s+kerja|apa\s+penyebab)\b/i.test(qLower);

  if (isExplanatory) {
    return {
      strategy: "EXPLANATORY_REASONING",
      reason: "Pertanyaan memerlukan penjelasan mendalam mengenai sebab-akibat, mekanisme, atau definisi konsep.",
      verificationNeeded: true,
      explanationDepth: depth,
      secondaryStrategies: ["STRUCTURED_REASONING"],
    };
  }

  // 5. STRUCTURED_REASONING (Multi-hop, multi-entity comparison, complex constraints, negation, exact cardinality)
  const isStructured =
    depth === "COMPARISON" ||
    depth === "MULTI_STEP" ||
    ir.intent === "COMPARISON" ||
    ir.intent === "FACTUAL_MULTI_HOP" ||
    Boolean(ir.relations && ir.relations.length > 1) ||
    ir.constraints.negated ||
    (Boolean(ir.constraints.cardinality) && (ir.constraints.cardinality as number) > 1);

  if (isStructured) {
    return {
      strategy: "STRUCTURED_REASONING",
      reason: "Pertanyaan melibatkan hubungan multi-hop, perbandingan beberapa entitas, negasi, atau batasan kardinalitas.",
      verificationNeeded: true,
      explanationDepth: depth,
      secondaryStrategies: ["FAST_DETERMINISTIC"],
    };
  }

  // 6. FAST_DETERMINISTIC (Simple arithmetic, known local facts, challenge exact targets, verified options)
  return {
    strategy: "FAST_DETERMINISTIC",
    reason: "Pertanyaan deterministik sederhana yang dapat dijawab ringkas dan instan.",
    verificationNeeded: false,
    explanationDepth: depth,
    secondaryStrategies: [],
  };
}

/**
 * Builds a structured, reproducible reasoning plan from UniversalQuestionIR
 */
export function generateReasoningPlan(ir: UniversalQuestionIR): ReasoningPlan {
  const steps: ReasoningPlanStep[] = [];
  const requiredKnowledge: string[] = [];
  let planType: ReasoningOperationType = "SINGLE_HOP";

  // 1. Follow-up / Coreference
  if (ir.constraints.isFollowUp && ir.constraints.referentEntity) {
    planType = "FOLLOW_UP";
    steps.push({
      step: 1,
      operation: "COREFERENCE_RESOLUTION",
      description: `Menghubungkan kata ganti/rujukan ke entitas aktif: "${ir.constraints.referentEntity}"`,
      input: ir.constraints.referentEntity,
      expectedOutput: "RESOLVED_ENTITY",
    });
    requiredKnowledge.push(`Entity context: ${ir.constraints.referentEntity}`);
  }

  // 2. Causal / Explanatory questions ("Mengapa", "Kenapa", "Jelaskan proses", "Bagaimana")
  if (ir.intent === "CAUSAL" || ir.intent === "EXPLANATION") {
    planType = "CAUSAL";
    steps.push({
      step: steps.length + 1,
      operation: "IDENTIFY_CAUSE_AND_EFFECT",
      description: `Menganalisis hubungan sebab-akibat untuk topik: ${ir.entities.map((e) => e.name).join(", ") || ir.rawQuestion}`,
      input: ir.rawQuestion,
      expectedOutput: "CAUSAL_EXPLANATION",
    });
    steps.push({
      step: steps.length + 1,
      operation: "SYNTHESIZE_CONCISE_REASON",
      description: "Menyusun penjelasan kausal ringkas dan padat tanpa pengulangan kata.",
      expectedOutput: "TEXT",
    });
    requiredKnowledge.push(`Causal factors of ${ir.entities.map((e) => e.name).join(", ")}`);
    return {
      type: planType,
      steps,
      requiredKnowledge,
      targetOutput: ir.answerType === "UNKNOWN" ? "EXPLANATION" : ir.answerType,
    };
  }

  // 3. Calculation / Math
  if (ir.intent === "CALCULATION") {
    planType = "CALCULATION";
    steps.push({
      step: steps.length + 1,
      operation: "EXTRACT_NUMERICAL_TOKENS",
      description: "Mengekstrak besaran angka, operator aritmetika, pecahan, persentase, atau rumus.",
      input: ir.rawQuestion,
      expectedOutput: "EXPRESSION",
    });
    steps.push({
      step: steps.length + 1,
      operation: "EVALUATE_MATHEMATICALLY",
      description: "Menghitung secara deterministik dengan ketelitian eksak.",
      expectedOutput: "NUMBER",
    });
    requiredKnowledge.push("Arithmetic / algebra rules");
    return {
      type: planType,
      steps,
      requiredKnowledge,
      targetOutput: ir.answerType === "UNKNOWN" ? "NUMBER" : ir.answerType,
    };
  }

  // 4. Comparison
  if (ir.intent === "COMPARISON" || ir.constraints.comparative || ir.constraints.superlative) {
    planType = "COMPARISON";
    steps.push({
      step: steps.length + 1,
      operation: "IDENTIFY_COMPARISON_CANDIDATES",
      description: `Mengidentifikasi kandidat yang dibandingkan: ${ir.entities.map((e) => e.name).join(", ") || "opsi pertanyaan"}`,
      expectedOutput: "CANDIDATE_LIST",
    });
    steps.push({
      step: steps.length + 1,
      operation: "EVALUATE_METRIC",
      description: `Mengevaluasi metrik dimensi: ${ir.constraints.superlative || ir.constraints.comparative || "perbandingan"}`,
      expectedOutput: ir.answerType,
    });
    requiredKnowledge.push(`Comparative attributes of ${ir.entities.map((e) => e.name).join(", ")}`);
    return {
      type: planType,
      steps,
      requiredKnowledge,
      targetOutput: ir.answerType,
    };
  }

  // 5. Multi-Hop Relational
  if (ir.intent === "FACTUAL_MULTI_HOP" || ir.relations.length > 1 || (ir.entities.length > 0 && ir.decompositionSteps && ir.decompositionSteps.length > 1)) {
    planType = "MULTI_HOP";
    const startEntity = ir.entities[0]?.name || "Unknown Entity";
    steps.push({
      step: steps.length + 1,
      operation: "ANCHOR_START_ENTITY",
      description: `Menetapkan entitas awal: ${startEntity}`,
      input: startEntity,
      expectedOutput: "BASE_ENTITY",
    });

    if (ir.decompositionSteps && ir.decompositionSteps.length > 0) {
      for (const d of ir.decompositionSteps) {
        steps.push({
          step: steps.length + 1,
          operation: "GRAPH_HOP",
          description: d.description,
          expectedOutput: d.expectedTargetType || ir.answerType,
        });
        requiredKnowledge.push(d.description);
      }
    } else {
      steps.push({
        step: steps.length + 1,
        operation: "GRAPH_HOP",
        description: `Melakukan transit relasi dari ${startEntity} ke ${ir.answerType}`,
        expectedOutput: ir.answerType,
      });
      requiredKnowledge.push(`Relations of ${startEntity}`);
    }

    steps.push({
      step: steps.length + 1,
      operation: "CONTRACT_VALIDATION",
      description: `Memvalidasi bahwa jawaban akhir sesuai dengan tipe: ${ir.answerType}`,
      expectedOutput: ir.answerType,
    });

    return {
      type: planType,
      steps,
      requiredKnowledge,
      targetOutput: ir.answerType,
    };
  }

  // 6. Negation / Filtering
  if (ir.constraints.negated) {
    planType = "NEGATION";
    steps.push({
      step: steps.length + 1,
      operation: "IDENTIFY_POSITIVE_SET",
      description: "Menghimpun semua kandidat yang memenuhi kondisi positif.",
      expectedOutput: "SET",
    });
    steps.push({
      step: steps.length + 1,
      operation: "FILTER_OUT_EXCEPTIONS",
      description: "Mengecualikan/memilih elemen yang TIDAK memenuhi kondisi (BUKAN/KECUALI).",
      expectedOutput: ir.answerType,
    });
    requiredKnowledge.push(`Negation scope for ${ir.rawQuestion}`);
    return {
      type: planType,
      steps,
      requiredKnowledge,
      targetOutput: ir.answerType,
    };
  }

  // 7. Single Hop / Direct Factual
  steps.push({
    step: steps.length + 1,
    operation: "LOOKUP_PROPERTY",
    description: `Mencari relasi/properti ${ir.targetProperty || "jawaban"} untuk ${ir.entities[0]?.name || "pertanyaan"}`,
    expectedOutput: ir.answerType,
  });
  requiredKnowledge.push(`Direct fact for ${ir.rawQuestion}`);

  return {
    type: "SINGLE_HOP",
    steps,
    requiredKnowledge,
    targetOutput: ir.answerType,
  };
}

/**
 * Determines the optimal KnowledgeResolutionStrategy for the query based on IR
 */
export function determineKnowledgeStrategy(ir: UniversalQuestionIR): KnowledgeResolutionStrategy {
  // 1. Math
  if (ir.intent === "CALCULATION" || ir.domain === "MATHEMATICS") {
    return "LOCAL_MATH";
  }

  // 2. Timezone / Static Temporal
  if (ir.domain === "LOGIC" && ir.intent === "TEMPORAL") {
    return "LOCAL_TEMPORAL";
  }

  // 3. Translation
  if (ir.intent === "TRANSLATION") {
    return "LOCAL_TRANSLATION";
  }

  // 4. Complex causal / explanation -> needs LLM
  if (ir.intent === "CAUSAL" || ir.intent === "EXPLANATION" || ir.answerType === "EXPLANATION") {
    return "LLM_FALLBACK";
  }

  // 5. Multi-hop or comparison
  if (ir.intent === "FACTUAL_MULTI_HOP" || ir.intent === "COMPARISON") {
    return "LOCAL_GRAPH";
  }

  // 6. Direct factual
  if (ir.intent === "FACTUAL" || ir.intent === "RELATIONAL") {
    return "LOCAL_DETERMINISTIC";
  }

  return "LLM_FALLBACK";
}

/**
 * Synthesizes a structured fallback context string for Groq and Gemini
 * adhering to Patch #25 Step 5 specifications.
 */
export function buildStructuredFallbackContext(
  question: string,
  ir: UniversalQuestionIR,
  retrievedContext?: string | null
): string {
  const plan = ir.reasoningPlan || generateReasoningPlan(ir);
  const entitiesStr = ir.entities.map((e) => `${e.name} (${e.type})`).join(", ") || "None explicitly recognized";
  const relationsStr = ir.relations.length > 0 ? ir.relations.join(" -> ") : "None specified";
  const constraintsList: string[] = [];

  if (ir.constraints.negated) constraintsList.push("NEGATION_ACTIVE: Target is BUKAN/KECUALI/TIDAK.");
  if (ir.constraints.superlative) constraintsList.push(`SUPERLATIVE: ${ir.constraints.superlative}`);
  if (ir.constraints.comparative) constraintsList.push(`COMPARATIVE: ${ir.constraints.comparative}`);
  if (ir.constraints.cardinality) constraintsList.push(`CARDINALITY: Exactly ${ir.constraints.cardinality} items requested.`);
  if (ir.constraints.isFollowUp && ir.constraints.referentEntity) {
    constraintsList.push(`COREFERENCE: Pronoun refers to "${ir.constraints.referentEntity}".`);
  }

  const constraintsStr = constraintsList.length > 0 ? constraintsList.join(" | ") : "Standard positive inquiry";

  const planStepsStr = plan.steps.map((s) => `${s.step}. ${s.operation}: ${s.description}`).join("\n");

  let out = `==================================================
STRUCTURED REASONING CONTEXT
==================================================
QUESTION:
${question}

UNIVERSAL QUESTION IR:
- Intent: ${ir.intent}
- Domain: ${ir.domain}
- Target Answer Type Contract: ${ir.answerType} (Expected: ${ir.expectedAnswerType || "N/A"})
- Target Property: ${ir.targetProperty || "N/A"}
- Adaptive Strategy: ${ir.adaptiveStrategy || "AUTO"}
- Explanation Depth: ${ir.explanationDepth || "FACT"}

ENTITIES:
${entitiesStr}

RELATIONS:
${relationsStr}

CONSTRAINTS:
${constraintsStr}

REASONING PLAN:
${planStepsStr}

REQUIRED OUTPUT:
1. Provide the definitive, most accurate, concise answer satisfying the '${ir.answerType}' / '${ir.expectedAnswerType || ir.answerType}' contract. Menghormati format ringkas cerdas cermat tanpa basa-basi pembuka.
2. Adapt explanation depth to '${ir.explanationDepth || "FACT"}':
   - FACT: direct, concise answer without conversational filler.
   - DEFINITION: concise concept definition explaining what it is.
   - WHY: primary cause and mechanism.
   - HOW: primary process or steps.
   - COMPARISON: clear comparative outcome and attributes.
   - QUIZ: strictly preserve requested option format.
   - EXACT_CHALLENGE: preserve exact requested target string.
3. If the premise is impossible, fictional, unrecorded in history, or asks for a non-existent institution (e.g. President of a monarchy), state "TIDAK PASTI" or the factual impossibility explicitly.`;

  if (retrievedContext && retrievedContext.trim().length > 0) {
    out += `\n\nKNOWN VERIFIED FACTS (From Local Knowledge Base):\n${retrievedContext.trim()}`;
  }

  return out;
}
