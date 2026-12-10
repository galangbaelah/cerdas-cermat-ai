/**
 * UNIVERSAL QUESTION INTERMEDIATE REPRESENTATION (UniversalQuestionIR)
 * Standardized semantic abstraction for Cerdas Cermat AI.
 */

export type UniversalIntent =
  | "FACTUAL"
  | "FACTUAL_MULTI_HOP"
  | "CAUSAL"
  | "EXPLANATION"
  | "DEFINITION"
  | "TRANSLATION"
  | "COMPARISON"
  | "CALCULATION"
  | "LOGICAL"
  | "TEMPORAL"
  | "RELATIONAL"
  | "RIDDLE"
  | "VERIFICATION"
  | "MULTI_SELECT"
  | "FILTER"
  | "AGGREGATION"
  | "FOLLOW_UP"
  | "MIXED_REASONING"
  | "UNKNOWN";

export type UniversalDomain =
  | "GEOGRAPHY"
  | "ASTRONOMY"
  | "HISTORY"
  | "SCIENCE"
  | "PHYSICS"
  | "CHEMISTRY"
  | "BIOLOGY"
  | "MATHEMATICS"
  | "TECHNOLOGY"
  | "COMPUTER"
  | "PROGRAMMING"
  | "SPORTS"
  | "CULTURE"
  | "LANGUAGE"
  | "MUSIC"
  | "FILM"
  | "ECONOMICS"
  | "BUSINESS"
  | "POLITICS"
  | "LAW"
  | "EDUCATION"
  | "HEALTH"
  | "LOGIC"
  | "RIDDLE"
  | "EVERYDAY"
  | "GENERAL";

export type UniversalAnswerType =
  | "PERSON"
  | "COUNTRY"
  | "CITY"
  | "PLACE"
  | "OBJECT"
  | "ANIMAL"
  | "PLANET"
  | "SATELLITE"
  | "STAR"
  | "NUMBER"
  | "UNIT"
  | "DATE"
  | "YEAR"
  | "BOOLEAN"
  | "LIST"
  | "TEXT"
  | "EXPLANATION"
  | "TRANSLATION"
  | "CALCULATION"
  | "MIXED"
  | "ORGANIZATION"
  | "EVENT"
  | "CURRENCY"
  | "LANGUAGE"
  | "ELEMENT"
  | "RIVER"
  | "PROVINCE"
  | "CONTINENT"
  | "UNKNOWN";

export type ExpectedAnswerType =
  | "WHO"
  | "WHAT"
  | "WHEN"
  | "WHERE"
  | "WHY"
  | "HOW"
  | "HOW_MANY"
  | "YES_NO"
  | "COMPARISON"
  | "LIST"
  | "DEFINITION"
  | "CAUSE"
  | "EFFECT"
  | "PROCESS"
  | "EXAMPLE"
  | "MATH"
  | "MULTIPLE_CHOICE";

export type SemanticProperty =
  | "HEIGHT"
  | "SPEED"
  | "ELEVATION"
  | "LENGTH"
  | "AREA"
  | "DIAMETER"
  | "MASS"
  | "DISTANCE"
  | "AGE"
  | "POPULATION"
  | "VOLUME";

export interface SemanticAttributeResolution {
  property: SemanticProperty;
  operator: "MAX" | "MIN" | "GT" | "LT" | "EQ";
  rawTerm?: string;
}

export interface HopMetadata {
  entityId: string;
  entityName: string;
  relation: string;
  hopDepth: number;
  targetType: string;
  confidence: number;
  evidence: string;
}

export interface ResolvedEntity {
  canonicalId: string;
  name: string;
  type: string;
  matchedAlias: string;
  confidence: number;
}

export interface QuestionConstraints {
  negated: boolean;
  cardinality?: number;
  comparative?: "MORE_THAN" | "LESS_THAN" | "MAX" | "MIN" | "SAME";
  superlative?: "LARGEST" | "SMALLEST" | "HIGHEST" | "LOWEST" | "FIRST" | "LAST" | "NEAREST" | "FARTHEST";
  semanticAttribute?: SemanticAttributeResolution;
  temporal?: string;
  geographic?: string;
  numeric?: {
    min?: number;
    max?: number;
    op?: string;
    target?: number;
  };
  propertyConstraints?: Record<string, string | number | boolean>;
  requestedExplanationLevel?: "CONCISE" | "DETAILED";
  isFollowUp?: boolean;
  referentEntity?: string;
}

export interface DecompositionStep {
  step: number;
  description: string;
  sourceEntityId?: string;
  relation?: string;
  expectedTargetType?: UniversalAnswerType;
}

export type ReasoningOperationType =
  | "SINGLE_HOP"
  | "MULTI_HOP"
  | "COMPARISON"
  | "FILTER"
  | "AGGREGATION"
  | "CAUSAL"
  | "TEMPORAL"
  | "CALCULATION"
  | "DEFINITION"
  | "TRANSLATION"
  | "VERIFICATION"
  | "NEGATION"
  | "MIXED_REASONING"
  | "FOLLOW_UP";

export interface ReasoningPlanStep {
  step: number;
  operation: string;
  description: string;
  input?: string;
  expectedOutput?: string;
}

export interface ReasoningPlan {
  type: ReasoningOperationType;
  steps: ReasoningPlanStep[];
  requiredKnowledge: string[];
  targetOutput: UniversalAnswerType;
}

export type KnowledgeResolutionStrategy =
  | "LOCAL_DETERMINISTIC"
  | "LOCAL_GRAPH"
  | "LOCAL_MATH"
  | "LOCAL_TEMPORAL"
  | "LOCAL_TRANSLATION"
  | "LLM_FALLBACK"
  | "UNKNOWN";

export type KnowledgeGapStatus =
  | "SOLVED_LOCALLY"
  | "SOLVABLE_BY_REASONING"
  | "NEEDS_AI_FALLBACK"
  | "AMBIGUOUS"
  | "INSUFFICIENT_EVIDENCE"
  | "EXTERNAL_FAILURE";

export interface KnowledgeGapClassification {
  status: KnowledgeGapStatus;
  reason: string;
  deterministicCandidate?: string;
  reasoningEligible: boolean;
  fallbackEligible: boolean;
}

export type AdaptiveStrategy =
  | "FAST_DETERMINISTIC"
  | "STRUCTURED_REASONING"
  | "EXPLANATORY_REASONING"
  | "CONTEXTUAL_REASONING"
  | "FRESHNESS_AWARE"
  | "CLARIFICATION_OR_UNCERTAINTY";

export type ExplanationDepth =
  | "FACT"
  | "DEFINITION"
  | "WHY"
  | "HOW"
  | "COMPARISON"
  | "MULTI_STEP"
  | "QUIZ"
  | "EXACT_CHALLENGE";

export interface AdaptiveStrategySelection {
  strategy: AdaptiveStrategy;
  reason: string;
  verificationNeeded: boolean;
  explanationDepth: ExplanationDepth;
  secondaryStrategies?: AdaptiveStrategy[];
}

export type AnswerabilityStatus =
  | "ANSWERABLE"
  | "PARTIALLY_ANSWERABLE"
  | "AMBIGUOUS"
  | "UNKNOWN"
  | "UNRESOLVED";

export type UniversalPolarity = "POSITIVE" | "NEGATIVE";

export interface UniversalTemporalContext {
  type: "PAST" | "PRESENT" | "FUTURE" | "STATIC";
  temporalRef?: string;
  isFreshnessSensitive?: boolean;
  isFutureUnresolved?: boolean;
}

export interface UniversalAmbiguityInfo {
  isAmbiguous: boolean;
  reason?: string;
  senses?: string[];
}

export interface UniversalQuestionIR {
  rawQuestion: string;
  normalizedQuestion: string;
  intent: UniversalIntent;
  domain: UniversalDomain;
  answerType: UniversalAnswerType;
  expectedAnswerType?: ExpectedAnswerType;
  entities: ResolvedEntity[];
  attributes?: string[];
  relations: string[];
  targetProperty?: string;
  constraints: QuestionConstraints;
  temporalContext?: UniversalTemporalContext;
  polarity?: UniversalPolarity;
  cardinality?: number | "SINGLE" | "MULTIPLE";
  comparisonTarget?: string;
  requiredEvidence?: string[];
  ambiguity?: UniversalAmbiguityInfo;
  answerability?: AnswerabilityStatus;
  decompositionSteps?: DecompositionStep[];
  reasoningPlan?: ReasoningPlan;
  strategy?: KnowledgeResolutionStrategy;
  adaptiveStrategy?: AdaptiveStrategy;
  explanationDepth?: ExplanationDepth;
  strategySelection?: AdaptiveStrategySelection;
  knowledgeGap?: KnowledgeGapClassification;
  confidence: number;
}

export interface ConversationTurnContext {
  activeEntity?: ResolvedEntity;
  activeLocation?: ResolvedEntity;
  activeOrganization?: ResolvedEntity;
  activeCreation?: ResolvedEntity;
  activeInvention?: ResolvedEntity;
  activeTopic?: string;
  activeList?: string[];
  previousAnswer?: string;
  previousAnswerType?: UniversalAnswerType;
  previousQuestion?: string;
  previousIR?: UniversalQuestionIR;
  recentConstraints?: QuestionConstraints;
  recentChain?: string[];
  subgraph?: Record<string, string>;
  history?: Array<{ question: string; answer: string; entity?: ResolvedEntity; answerType?: UniversalAnswerType }>;
  timestamp: number;
}

export interface CandidateEvidence {
  answer: string;
  canonicalId?: string;
  source: string;
  confidence: number;
  evidence?: string;
  inferredType?: UniversalAnswerType;
  targetTypeMatch?: boolean;
  relationValidity?: boolean;
  constraintValidity?: boolean;
  polarityValidity?: boolean;
  hopDepth?: number;
  isConsistentWithContract?: boolean;
}

export interface ReasoningTrace {
  answer: string;
  confidence: number;
  reasoningChain: string[];
  evidenceNodes: string[];
  unresolvedNodes: string[];
  status:
    | "KNOWN"
    | "INFERABLE"
    | "AMBIGUOUS"
    | "UNKNOWN"
    | "FUTURE_CONTINGENT"
    | "INVALID_PREMISE";
}
