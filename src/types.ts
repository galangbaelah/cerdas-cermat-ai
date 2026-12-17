export type QuizMode =
  | 'AUTO'
  | 'NORMAL'
  | 'PILIHAN GANDA'
  | 'MATEMATIKA'
  | 'TEBAK-TEBAKAN'
  | 'SOAL GAMBAR'
  | 'TEBAK LIRIK'
  | 'TEBAK LOGO'
  | 'LOKAL KETAT';

export type EngineType = 'LOCAL' | 'GROQ' | 'GEMINI' | 'DEEPSEEK';

export type RequestOutcomeStatus =
  | 'IDLE'
  | 'RUNNING'
  | 'SUCCESS'
  | 'ERROR'
  | 'TIMEOUT'
  | 'CANCELLED'
  | 'QUOTA_EXCEEDED';

export type DeepSeekLifecycleStatus =
  | 'MENUNGGU DEEPSEEK'
  | 'DEEPSEEK MENJAWAB'
  | 'BERHASIL'
  | 'GAGAL'
  | 'TIMEOUT';

export interface DuelCandidate {
  id: 'A' | 'B';
  engine: EngineType | string;
  providerDisplay: string;
  modelUsed?: string;
  answer: string;
  explanation?: string;
  latencyMs: number;
  confidence?: number;
  agreed?: boolean;
  isJudgeWinner?: boolean;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface RequestTimingState {
  status: RequestOutcomeStatus;
  totalLatencyMs: number;
  providerLatencyMs?: number;
  searchLatencyMs?: number;
  engine?: EngineType | string;
  modelUsed?: string;
  providerDisplay?: string;
  fallbackUsed?: boolean;
  fallbackFrom?: EngineType | string;
  cached?: boolean;
  liveApi?: boolean;
  deepSeekStatus?: DeepSeekLifecycleStatus;
  duelMode?: boolean;
  httpStatus?: number;
  promptTokens?: number;
  completionTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  billedTokens?: number;
  requestId?: string;
  question?: string;
  errorMessage?: string;
}

export interface QuizResult {
  id: string;
  question: string;
  imagePreview?: string;
  answer: string;
  explanation?: string;
  category: string;
  mode: QuizMode;
  detectedType?: string;
  confidence?: number;
  engine?: EngineType;
  latencyMs: number;
  /** True client-side end-to-end duration measured via performance.now() */
  totalLatencyMs?: number;
  /** Execution duration measured specifically on the winning provider call */
  providerLatencyMs?: number;
  /** External web search duration (Tavily) if invoked */
  searchLatencyMs?: number;
  /** Token usage reported by provider when available */
  promptTokens?: number;
  completionTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  billedTokens?: number;
  requestId?: string;
  tokenBreakdown?: {
    calls: number;
    models: string[];
    bangunWebTokens?: number;
    groqTokens?: number;
  };
  timestamp: string;
  modelUsed?: string;
  providerDisplay?: string;
  fallbackUsed?: boolean;
  fallbackFrom?: EngineType;
  cached?: boolean;
  liveApi?: boolean;
  deepSeekStatus?: DeepSeekLifecycleStatus;
  duelMode?: boolean;
  duelCandidates?: DuelCandidate[];
  selectedDuelCandidateId?: 'A' | 'B';
  knowledgeGapStatus?: string;
  tag?: 'favorite' | 'passed' | 'review' | null;
  notes?: string;
  isTrapQuestion?: boolean;
  trapWarning?: string;
  parsedQuestion?: any;
  verifyEligible?: boolean;
  verificationStatus?: 'VERIFYING' | 'VERIFIED' | 'CORRECTED' | null;
  previousFastAnswer?: string;
  consensusStatus?: 'AGREED' | 'TIE_BROKEN' | 'SPLIT' | null;
  consensusProviders?: string[];
  alternativeAnswer?: string;
  alternativeProvider?: string;
  judgeProvider?: string;
  searchEngineUsed?: 'TAVILY' | 'WIKIPEDIA' | 'WEB_SEARCH' | 'GOOGLE_SEARCH' | 'NONE';
  webSearchResults?: Array<{
    title: string;
    url: string;
    content: string;
    score?: number;
  }>;
}

export interface ErrorRecord {
  id: string;
  timestamp: string;
  question: string;
  aiAnswer: string;
  expectedAnswer?: string;
  engine?: string;
  model?: string;
  category?: string;
  parsedQuestion?: any;
  latencyMs?: number;
  userMarkedWrong: boolean;
  metadata?: {
    options?: unknown[];
    mode?: string;
    route?: string;
  };
}

export interface ErrorReportAnalysis {
  summary: string;
  errors: Array<{
    id: string;
    classification: string;
    actualWrong: boolean;
    rootCause: string;
    recommendedFix: string;
    affectedArea: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
    needsPatch: boolean;
  }>;
  clusters: Array<{
    name: string;
    count: number;
    rootCause: string;
    recommendedPatch: string;
  }>;
  nextPatch: {
    suggestedNumber: number;
    title: string;
    scope: string;
    files: string[];
    tests: string[];
  };
}

export interface QuotaErrorState {
  message: string;
  detail: string;
}

export interface QuizStats {
  totalAnswered: number;
  averageLatencyMs: number;
  fastestLatencyMs: number | null;
}

export type ClipboardOutputStatus =
  | 'IDLE'
  | 'PROCESSING'
  | 'ANSWER READY'
  | 'COPIED'
  | 'NO ANSWER'
  | 'STALE RESULT DISCARDED';

export type AccountConnectionStatus =
  | 'CONNECTED'
  | 'UNAVAILABLE'
  | 'AUTH_ERROR'
  | 'FORBIDDEN'
  | 'RATE_LIMIT'
  | 'TIMEOUT'
  | 'PROVIDER_ERROR'
  | 'NOT_CONFIGURED';

export interface BangunWebAccountBalance {
  success: boolean;
  available: boolean;
  provider: string;
  endpoint: string;
  connectionStatus: AccountConnectionStatus;
  statusLabel: string;
  tokensRemaining: number | null;
  keyLimit: number | null;
  keyTokensUsed: number | null;
  last7DaysRequests: number | null;
  last7DaysBilledTokens: number | null;
  unit: 'token';
  fetchedAt: string;
  latencyMs: number;
  httpStatus?: number;
  isTimeout?: boolean;
  error?: string;
}

export interface BangunWebTokenLedgerModelSummary {
  calls: number;
  successCalls: number;
  failedCalls: number;
  abortedCalls: number;
  promptTokens: number;
  completionTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  billedTokens: number;
}

export interface BangunWebTokenLedgerEntry {
  requestId: string;
  model: string;
  attempt: number;
  success: boolean;
  promptTokens?: number;
  completionTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  billedTokens?: number;
  latencyMs: number;
  httpStatus?: number;
  aborted?: boolean;
  caller?: string;
  errorCode?: string;
  at: string;
}

export interface BangunWebTokenLedgerSummary {
  totalEntries: number;
  totalRequests: number;
  successCount: number;
  failureCount: number;
  abortedCount: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalReasoningTokens: number;
  totalTokens: number;
  totalBilledTokens: number;
  byModel: Record<string, BangunWebTokenLedgerModelSummary>;
  recentEntries: BangunWebTokenLedgerEntry[];
}
