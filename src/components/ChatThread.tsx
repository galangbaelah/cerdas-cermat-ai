import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import {
  QuizMode,
  QuizResult,
  QuotaErrorState,
  ClipboardOutputStatus,
  RequestTimingState,
  DuelCandidate,
} from '../types';
import {
  Check,
  Copy,
  Zap,
  AlertTriangle,
  Star,
  CheckCircle2,
  Volume2,
  VolumeX,
  ShieldAlert,
  Clock,
  XCircle,
  Loader2,
  ExternalLink,
  Scale,
  MessageSquareWarning,
  Image as ImageIcon,
  Music,
  Award,
  History,
  Cpu,
  ArrowRight,
  CornerDownRight,
  ShieldCheck,
} from 'lucide-react';
import { speakText, stopSpeaking } from '../utils/audioAlerts';
import { detectTrapQuestion } from '../utils/trapDetector';
import { isTrapWarningRelevant } from '../utils/trapWarningGuard';
import {
  validateFinalOutput,
  safeCopyToClipboard,
  DiscordCopyFormat,
  formatAnswerForDiscord,
} from '../utils/clipboardOutput';
import { getExecutionSourceLabel, getProviderDisplayName } from '../utils/responseTimer';
import { authFetch } from '../utils/authSession';
import { buildWrongAnswerChatReport, buildErrorChatReport } from '../utils/chatDiagnosticReport';
import { saveLearnedCorrection } from '../utils/customKnowledgeStore';
import { forgetInstantAnswer } from '../utils/instantClientSolver';
import { markRaceLogWrong } from '../utils/raceLog';
import { AI_SPECIALIZED_PRESETS } from '../constants/modePresets';
import { BrandLockup } from './BrandMark';

interface ChatThreadProps {
  messages: QuizResult[];
  activeResult?: QuizResult | null;
  recentHistory?: QuizResult[];
  mode: QuizMode;
  onSelectMode: (mode: QuizMode) => void;
  onUseSampleQuestion: (sample: string) => void;
  onSubmitFollowUp?: (followUpPrompt: string) => void;
  onSelectResult?: (item: QuizResult) => void;
  onOpenHistoryDrawer?: () => void;
  onEnableVerify?: () => void;
  isLoading: boolean;
  liveElapsedMs: number;
  streamingPreview: {
    answer: string;
    engine?: string;
    providerDisplay?: string;
    complete?: boolean;
  } | null;
  requestTiming: RequestTimingState | null;
  onCancelRequest: () => void;
  deepSeekOnlyMode: boolean;
  quotaError: QuotaErrorState | null;
  clipboardStatus: ClipboardOutputStatus;
  discordCopyFormat: DiscordCopyFormat;
  onToggleTag: (id: string, tag: 'favorite' | 'passed' | 'review') => void;
  onSelectDuelCandidate: (resultId: string, candidate: DuelCandidate) => void;
  onErrorReported: () => void;
}

const WELCOME_SAMPLES: Record<QuizMode, string[]> = {
  AUTO: [
    'Apakah ibu kota negara Indonesia?',
    'Berapa hasil dari 17 x 8?',
    'Berapa jumlah provinsi di Indonesia saat ini?',
    'Manakah kata baku yang benar: Apotek atau Apotik?',
  ],
  NORMAL: [
    'Apakah ibu kota negara Indonesia?',
    'Siapakah presiden pertama Republik Indonesia?',
    'Gas apa yang paling banyak terkandung di atmosfer bumi?',
    'Ibu kota negara Australia adalah apa?',
  ],
  'PILIHAN GANDA': [
    'Manakah planet terdekat dari Matahari? A. Venus B. Merkurius C. Mars D. Jupiter',
    'Organ tubuh manusia yang memompa darah adalah: A. Hati B. Ginjal C. Jantung D. Paru-paru',
  ],
  MATEMATIKA: [
    'Berapa hasil dari 17 x 8?',
    'Akar kuadrat dari 1024 dibagi 4',
    'Jika 3x + 12 = 33, berapakah nilai x?',
    'Sebuah angka dibagi 2 lalu ditambah 10 menjadi 25. Berapa angka tersebut?',
  ],
  'TEBAK-TEBAKAN': [
    'Berapa banyak hewan yang dibawa Musa ke dalam bahtera?',
    'Ada berapa bulan dalam setahun yang memiliki 28 hari?',
    'Jika Anda menyalip pelari posisi kedua, Anda di posisi ke berapa?',
  ],
  'SOAL GAMBAR': [
    'Hewan apa yang menjadi ikon pada lambang negara Indonesia?',
    'Bendera negara mana yang berwarna merah putih dengan bulan sabit & bintang?',
  ],
  'TEBAK LIRIK': [
    'Hati-hati di jalan, melaju di jalan yang tak berujung...',
    'Is this the real life, is this just fantasy, caught in a landslide...',
  ],
  'TEBAK LOGO': [
    'Logo burung biru atau tanda centang hijau bulat dengan tiga garis suara hitam',
    'Logo huruf G berwarna merah, kuning, hijau, biru',
  ],
  'LOKAL KETAT': [
    'Apakah ibu kota negara Indonesia?',
    'Berapa hasil dari 17 x 8?',
    'Siapakah presiden pertama Republik Indonesia?',
    'Manakah kata baku yang benar: Apotek atau Apotik?',
  ],
};

function formatPerformanceSeconds(ms: number): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, Math.round(ms)) : 0;
  return `${(safeMs / 1000).toFixed(2)}s`;
}

function formatTokenUsage(result: {
  promptTokens?: number;
  completionTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  billedTokens?: number;
  tokenBreakdown?: {
    calls: number;
    models: string[];
    bangunWebTokens?: number;
    groqTokens?: number;
  };
}): { label: string; title?: string } | null {
  const hasIO =
    typeof result.promptTokens === 'number' && typeof result.completionTokens === 'number';
  const calls = result.tokenBreakdown?.calls ?? 1;
  const reasoning = typeof result.reasoningTokens === 'number' ? result.reasoningTokens : 0;
  const total =
    typeof result.totalTokens === 'number'
      ? result.totalTokens
      : hasIO
      ? result.promptTokens! + result.completionTokens! + reasoning
      : undefined;
  const billed =
    typeof result.billedTokens === 'number' && result.billedTokens > 0
      ? result.billedTokens
      : undefined;

  if (!hasIO && total === undefined) return null;

  const isMultiOrComplex =
    calls > 1 ||
    reasoning > 0 ||
    (billed !== undefined && total !== undefined && billed !== total);

  const parts: string[] = [];
  if (hasIO) {
    parts.push(`${result.promptTokens}/${result.completionTokens} tok`);
  }
  if (total !== undefined && (!hasIO || isMultiOrComplex)) {
    const shownTotal = billed !== undefined && billed > total ? billed : total;
    parts.push(
      hasIO
        ? `tot ${shownTotal} tok${calls > 1 ? ` (${calls} call)` : ''}`
        : `${shownTotal} tok${calls > 1 ? ` (${calls} call)` : ''}`
    );
  }

  const titleParts: string[] = [];
  if (hasIO) {
    titleParts.push(`Prompt: ${result.promptTokens}, Completion: ${result.completionTokens}`);
  }
  if (reasoning > 0) titleParts.push(`Reasoning: ${reasoning}`);
  if (total !== undefined) titleParts.push(`Total: ${total}`);
  if (billed !== undefined && billed !== total) titleParts.push(`Billed: ${billed}`);
  if (calls > 1) titleParts.push(`Total panggilan: ${calls}`);
  if (result.tokenBreakdown?.models?.length) {
    titleParts.push(`Model: ${result.tokenBreakdown.models.join(', ')}`);
  }

  return {
    label: parts.join(' · '),
    title: titleParts.length > 0 ? titleParts.join(' | ') : undefined,
  };
}

interface ParsedMcq {
  stem: string;
  options: Array<{ letter: string; text: string }>;
}

/**
 * Pure presentation helper: extracts vertical A-E options from a multiple-choice question
 * without modifying any engine logic. Returns null if fewer than 2 sequential options exist.
 */
function parseMcqQuestion(raw: string): ParsedMcq | null {
  if (!raw || raw.length < 12) return null;
  const regex = /(?:^|\s)([A-E])[.)]\s+/g;
  const matches: Array<{ letter: string; index: number; contentStart: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(raw)) !== null) {
    matches.push({
      letter: m[1],
      index: m.index,
      contentStart: m.index + m[0].length,
    });
  }
  if (matches.length < 2) return null;
  if (matches[0].letter !== 'A' || matches[1].letter !== 'B') return null;

  const stem = raw.slice(0, matches[0].index).trim();
  const options = matches.map((entry, idx) => {
    const end = idx + 1 < matches.length ? matches[idx + 1].index : raw.length;
    return {
      letter: entry.letter,
      text: raw.slice(entry.contentStart, end).trim(),
    };
  });

  if (options.some((o) => !o.text)) return null;
  return { stem: stem || raw, options };
}

function isOptionMatchedByAnswer(option: { letter: string; text: string }, answer: string): boolean {
  const cleanAns = answer.trim();
  if (!cleanAns) return false;
  const letterPrefix = cleanAns.match(/^([A-E])(?:\b|[.)\s:-])/i);
  if (letterPrefix && letterPrefix[1].toUpperCase() === option.letter) return true;
  if (cleanAns.toLowerCase() === option.text.toLowerCase()) return true;
  if (
    option.text.length >= 3 &&
    cleanAns.toLowerCase().includes(option.text.toLowerCase())
  ) {
    return true;
  }
  return false;
}

function buildFollowUpSuggestions(result: QuizResult): Array<{ label: string; prompt: string }> {
  const ans = (result.answer || '').trim();
  const isUncertain =
    !ans ||
    /^tidak\s+(pasti|dapat\s+dipastikan)/i.test(ans);

  if (isUncertain) {
    return [
      { label: 'Cari lebih detail', prompt: `Jelaskan kemungkinan jawaban untuk: ${result.question}` },
      { label: 'Berikan konteks singkat', prompt: `Apa konteks utama dari soal ini: ${result.question}` },
    ];
  }

  const shortAns = ans.length > 24 ? `${ans.slice(0, 24)}…` : ans;
  return [
    { label: `Kenapa ${shortAns}?`, prompt: `Kenapa jawabannya ${ans}? Jelaskan singkat 1 kalimat.` },
    { label: `Fakta tentang ${shortAns}`, prompt: `Sebutkan 1 fakta singkat terkait ${ans}.` },
    { label: 'Soal lanjutan', prompt: `Buat 1 soal lanjutan singkat terkait ${ans}, lalu jawab.` },
  ];
}

export const ChatThread: React.FC<ChatThreadProps> = ({
  messages,
  activeResult,
  recentHistory,
  mode,
  onSelectMode,
  onUseSampleQuestion,
  onSubmitFollowUp,
  onSelectResult,
  onOpenHistoryDrawer,
  onEnableVerify,
  isLoading,
  liveElapsedMs,
  streamingPreview,
  requestTiming,
  onCancelRequest,
  deepSeekOnlyMode,
  quotaError,
  clipboardStatus,
  discordCopyFormat,
  onToggleTag,
  onSelectDuelCandidate,
  onErrorReported,
}) => {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [reportingError, setReportingError] = useState(false);
  const [errorReported, setErrorReported] = useState(false);
  const [chatReportCopied, setChatReportCopied] = useState(false);
  const [showCorrectionBox, setShowCorrectionBox] = useState(false);
  const [expectedAnswerInput, setExpectedAnswerInput] = useState('');
  const [savingCorrection, setSavingCorrection] = useState(false);
  const [correctionSaved, setCorrectionSaved] = useState(false);
  const [errorCopied, setErrorCopied] = useState(false);

  const hasErrorState = Boolean(
    quotaError ||
      (requestTiming &&
        (requestTiming.status === 'ERROR' ||
          requestTiming.status === 'TIMEOUT' ||
          requestTiming.status === 'CANCELLED'))
  );

  // Determine the displayed center-stage result
  const displayedResult: QuizResult | null = useMemo(() => {
    if (isLoading || hasErrorState) return null;
    if (activeResult) return activeResult;
    if (messages.length > 0) return messages[messages.length - 1];
    return null;
  }, [isLoading, hasErrorState, activeResult, messages]);

  // Previous 1-line context strip item
  const previousResult: QuizResult | null = useMemo(() => {
    if (messages.length === 0) return null;
    if (isLoading || hasErrorState) {
      return messages[messages.length - 1] ?? null;
    }
    if (!displayedResult) return null;
    const idx = messages.findIndex((m) => m.id === displayedResult.id);
    if (idx > 0) return messages[idx - 1];
    if (idx === -1 && messages.length > 0) return messages[messages.length - 1];
    return null;
  }, [messages, isLoading, hasErrorState, displayedResult]);

  // 5 recent items for the bottom dots indicator
  const recentFive: QuizResult[] = useMemo(() => {
    const source =
      messages.length > 0
        ? (messages || []).slice(-5)
        : (Array.isArray(recentHistory) ? recentHistory : []).slice(0, 5).reverse();
    return source;
  }, [messages, recentHistory]);

  // Reset per-result UI states when active result changes
  useEffect(() => {
    setErrorReported(false);
    setShowCorrectionBox(false);
    setExpectedAnswerInput('');
    setCorrectionSaved(false);
    setChatReportCopied(false);
    setIsSpeaking(false);
    stopSpeaking();
  }, [displayedResult?.id]);

  useEffect(() => {
    if (displayedResult && clipboardStatus === 'COPIED') {
      setCopied(true);
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [clipboardStatus, displayedResult?.id]);

  const handleCopy = async () => {
    if (!displayedResult?.answer) return;
    const validated = validateFinalOutput(displayedResult.answer, displayedResult.category);
    if (!validated.isValid) return;

    const formatted = formatAnswerForDiscord(
      validated.sanitizedAnswer,
      discordCopyFormat,
      displayedResult.category
    );
    const success = await safeCopyToClipboard(formatted);
    if (success) {
      setCopied(true);
      toast.success('Jawaban disalin');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSpeak = () => {
    if (!displayedResult?.answer) return;
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakText(displayedResult.answer, () => setIsSpeaking(false));
  };

  const handleReportWrong = async () => {
    if (!displayedResult || reportingError) return;
    setShowCorrectionBox(true);
    if (errorReported) return;
    markRaceLogWrong(displayedResult.id);
    forgetInstantAnswer(displayedResult.question);
    setReportingError(true);
    try {
      await authFetch('/api/cerdas-cermat/errors/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: displayedResult.question,
          aiAnswer: displayedResult.answer,
          engine: displayedResult.engine,
          model: displayedResult.modelUsed,
          category: displayedResult.category,
          parsedQuestion: displayedResult.parsedQuestion,
          latencyMs: displayedResult.latencyMs,
          metadata: {
            mode: displayedResult.mode,
            detectedType: displayedResult.detectedType,
          },
        }),
      });
      setErrorReported(true);
      onErrorReported();
    } catch (err) {
      console.error('Failed to report wrong answer:', err);
    } finally {
      setReportingError(false);
    }
  };

  const handleCopyChatReport = async (overrideExpected?: string) => {
    if (!displayedResult) return;
    const report = buildWrongAnswerChatReport({
      result: displayedResult,
      expectedAnswer: overrideExpected ?? expectedAnswerInput,
    });
    const ok = await safeCopyToClipboard(report);
    if (ok) {
      setChatReportCopied(true);
      window.setTimeout(() => setChatReportCopied(false), 2500);
    }
  };

  const handleSaveCorrectionAndCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayedResult || savingCorrection) return;
    const cleanExpected = expectedAnswerInput.trim();
    if (!cleanExpected) {
      await handleCopyChatReport('');
      return;
    }

    setSavingCorrection(true);
    try {
      saveLearnedCorrection(displayedResult.question, cleanExpected);
      await authFetch('/api/cerdas-cermat/errors/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: displayedResult.question,
          aiAnswer: displayedResult.answer,
          expectedAnswer: cleanExpected,
          engine: displayedResult.engine,
          model: displayedResult.modelUsed,
          category: displayedResult.category,
          parsedQuestion: displayedResult.parsedQuestion,
          latencyMs: displayedResult.latencyMs,
          metadata: {
            mode: displayedResult.mode,
            detectedType: displayedResult.detectedType,
          },
        }),
      }).catch(() => {});
      setErrorReported(true);
      setCorrectionSaved(true);
      onErrorReported();
      await handleCopyChatReport(cleanExpected);
    } finally {
      setSavingCorrection(false);
    }
  };

  const handleCopyErrorReport = async (kind: 'QUOTA' | 'API_ERROR' | 'TIMEOUT') => {
    const report = buildErrorChatReport({
      kind,
      question: requestTiming?.question,
      errorMessage: quotaError?.message || requestTiming?.errorMessage,
      detail: quotaError?.detail,
      engine: requestTiming?.engine,
      modelUsed: requestTiming?.modelUsed,
      httpStatus: kind === 'QUOTA' ? 429 : requestTiming?.httpStatus,
      latencyMs: requestTiming?.totalLatencyMs ?? liveElapsedMs,
    });
    const ok = await safeCopyToClipboard(report);
    if (ok) {
      setErrorCopied(true);
      window.setTimeout(() => setErrorCopied(false), 2500);
    }
  };

  // =========================================================================
  // 1. EMPTY HOME STATE (A+ Panggung Tengah Plus + BrandLockup Opsi 03)
  // =========================================================================
  if (!displayedResult && !isLoading && !hasErrorState) {
    const samples = WELCOME_SAMPLES[mode] || WELCOME_SAMPLES.AUTO;
    return (
      <div
        id="answer-result-empty"
        className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 flex flex-col items-center justify-center gap-6"
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <BrandLockup markSize={56} />
          <p className="text-xs sm:text-sm text-[var(--muted-2)] max-w-md leading-relaxed">
            {deepSeekOnlyMode
              ? 'Mode pengujian langsung DeepSeek V4 Flash aktif tanpa cache.'
              : 'Tempel soal dengan Ctrl+V, ketik di bawah, atau pilih contoh cepat.'}
          </p>
        </div>

        {/* 3 Specialized Preset Chips */}
        <div
          id="ai-preset-buttons-strip"
          className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2"
        >
          {AI_SPECIALIZED_PRESETS.map((preset) => {
            const isActive = mode === preset.id;
            const Icon =
              preset.id === 'SOAL GAMBAR'
                ? ImageIcon
                : preset.id === 'TEBAK LIRIK'
                ? Music
                : Award;
            return (
              <button
                key={preset.id}
                id={`btn-preset-${preset.id.toLowerCase().replace(/\s+/g, '-')}`}
                type="button"
                onClick={() => onSelectMode(isActive ? 'AUTO' : preset.id)}
                aria-pressed={isActive}
                title={preset.description}
                className={`flex items-center gap-2.5 min-h-[48px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer min-w-0 ${
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[var(--text-strong)] border-[var(--accent)]'
                    : 'bg-[var(--surface)] hover:bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text-strong)]'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                      : 'bg-[var(--surface-2)] text-[var(--accent-text)] border-[var(--border)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[var(--text-strong)] truncate">
                    {preset.label}
                  </div>
                  <div className="text-xs text-[var(--muted-2)] leading-snug">
                    {preset.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* 4 Sample Questions */}
        <div className="w-full space-y-2">
          <div className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--muted-2)] text-center sm:text-left">
            Contoh Soal · {mode}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {samples.slice(0, 4).map((sample, idx) => (
              <button
                key={idx}
                id={`sample-question-${idx}`}
                type="button"
                onClick={() => onUseSampleQuestion(sample)}
                className="flex items-start gap-2.5 min-h-[48px] p-3 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)]/60 text-xs sm:text-[13px] text-[var(--text)] hover:text-[var(--text-strong)] transition-colors cursor-pointer leading-snug text-left min-w-0"
              >
                <span className="font-mono text-xs font-bold text-[var(--accent-text)] tabular-nums shrink-0 mt-0.5">
                  0{idx + 1}
                </span>
                <span className="line-clamp-2 min-w-0">{sample}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recent 5 Dots + Riwayat if history already exists */}
        {recentFive.length > 0 && (
          <div className="pt-2 flex items-center justify-center gap-2">
            <div className="flex items-center" role="navigation" aria-label="5 soal terakhir">
              {recentFive.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectResult?.(item)}
                  className="min-h-[44px] min-w-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-full cursor-pointer group"
                  title={`${item.question} → ${item.answer}`}
                  aria-label={`Buka soal: ${(item?.question || '').slice(0, 40)}`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)] group-hover:bg-[var(--accent)] transition-colors" />
                </button>
              ))}
            </div>
            {onOpenHistoryDrawer && (
              <button
                type="button"
                onClick={onOpenHistoryDrawer}
                className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl text-xs font-semibold text-[var(--muted-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>Riwayat</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // Shared Derived Values for Active Result
  // =========================================================================
  const totalMs = displayedResult ? displayedResult.totalLatencyMs ?? displayedResult.latencyMs : 0;
  const isDeepSeek = displayedResult?.engine === 'DEEPSEEK';
  const engineLabel = displayedResult
    ? isDeepSeek
      ? displayedResult.providerDisplay || 'DEEPSEEK V4 FLASH'
      : getProviderDisplayName(displayedResult.engine)
    : '';
  const sourceLabel = displayedResult
    ? getExecutionSourceLabel(displayedResult.engine, displayedResult.cached, displayedResult.liveApi)
    : '';
  const isLocalSource = Boolean(
    displayedResult && (displayedResult.cached || displayedResult.engine === 'LOCAL')
  );
  const tokenSummary = displayedResult ? formatTokenUsage(displayedResult) : null;
  const hasDistinctExplanation = Boolean(
    displayedResult?.explanation &&
      displayedResult.explanation.trim().length > 0 &&
      displayedResult.explanation.trim().toLowerCase() !==
        (displayedResult.answer || '').trim().toLowerCase()
  );

  const isUncertainAnswer = Boolean(
    displayedResult &&
      (!displayedResult.answer ||
        displayedResult.answer.trim().length === 0 ||
        /^tidak\s+(pasti|dapat\s+dipastikan)/i.test(displayedResult.answer.trim()))
  );

  const parsedMcq = displayedResult ? parseMcqQuestion(displayedResult.question) : null;
  const followUpSuggestions = displayedResult ? buildFollowUpSuggestions(displayedResult) : [];

  const clientTrap = displayedResult ? detectTrapQuestion(displayedResult.question) : null;
  const serverWarning =
    displayedResult && isTrapWarningRelevant(displayedResult.question, displayedResult.trapWarning)
      ? displayedResult.trapWarning
      : undefined;
  const clientWarning =
    displayedResult &&
    clientTrap?.isTrap &&
    isTrapWarningRelevant(
      displayedResult.question,
      `${clientTrap.warningTitle || ''}: ${clientTrap.warningDetail || ''}`
    )
      ? clientTrap
      : null;
  const isTrap = Boolean(serverWarning) || Boolean(clientWarning);
  const isFastTypingChallenge = Boolean(
    displayedResult &&
      (displayedResult.category === 'CHALLENGE KETIK CEPAT' ||
        displayedResult.category === 'TEBAK KATA TERBALIK')
  );

  const consensusNote = displayedResult
    ? displayedResult.verificationStatus === 'VERIFYING'
      ? 'Mengecek konsensus…'
      : displayedResult.consensusStatus === 'AGREED' ||
        (displayedResult.verificationStatus === 'VERIFIED' && !displayedResult.consensusStatus)
      ? 'Konsensus 2 AI'
      : displayedResult.consensusStatus === 'TIE_BROKEN'
      ? `Juri 2-vs-1 (${displayedResult.judgeProvider || 'Ke-3'})`
      : displayedResult.consensusStatus === 'SPLIT'
      ? '2 AI berbeda'
      : displayedResult.verificationStatus === 'CORRECTED'
      ? 'Dikoreksi DeepSeek'
      : null
    : null;

  return (
    <div className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-3 flex flex-col justify-between gap-4 min-h-full">
      {/* TOP: 1-Line Dimmed Previous Context Strip (never clips previous answer) */}
      <div className="shrink-0 min-h-[28px]">
        {previousResult && (
          <button
            id="previous-context-strip"
            type="button"
            onClick={() => onSelectResult?.(previousResult)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface)]/70 hover:bg-[var(--surface)] border border-[var(--border)] flex items-center gap-2 text-xs text-[var(--muted-2)] hover:text-[var(--text)] transition-colors cursor-pointer text-left"
            title={`Kembali ke soal sebelumnya: ${previousResult.question} → ${previousResult.answer}`}
          >
            <span className="font-mono text-xs uppercase tracking-wider text-[var(--muted)] shrink-0">
              Sebelumnya
            </span>
            <span className="truncate min-w-0 flex-1">{previousResult.question}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" aria-hidden="true" />
            <span className="font-semibold text-[var(--text-strong)] shrink-0 max-w-[42%] truncate">
              {previousResult.answer || 'TIDAK PASTI'}
            </span>
          </button>
        )}
      </div>

      {/* CENTER STAGE: Giant Answer Always Centered */}
      <div className="flex-1 flex flex-col items-center justify-center text-center py-1 space-y-4">
        {/* A. STREAMING / LOADING STAGE */}
        {isLoading && (
          <section
            id="answer-result-loading"
            aria-live="polite"
            className="w-full flex flex-col items-center space-y-5"
          >
            {requestTiming?.question && (
              <p className="text-sm sm:text-base font-medium text-[var(--muted-2)] max-w-2xl whitespace-pre-wrap break-words leading-relaxed">
                {requestTiming.question}
              </p>
            )}

            <div className="w-full py-2">
              {streamingPreview?.answer ? (
                <div
                  id="streaming-live-answer"
                  className={`${
                    streamingPreview.answer.length > 42
                      ? 'answer-hero-text-long'
                      : 'answer-hero-text'
                  } text-[var(--text-strong)] break-words`}
                >
                  {streamingPreview.answer}
                  {!streamingPreview.complete && (
                    <span className="streaming-caret" aria-hidden="true" />
                  )}
                </div>
              ) : (
                <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2.5 px-2 text-base sm:text-xl font-bold text-[var(--text-strong)] text-center">
                  <Loader2 className="w-5 h-5 text-[var(--accent-text)] animate-spin shrink-0" />
                  <span>
                    {deepSeekOnlyMode
                      ? 'Menunggu DeepSeek V4 Flash…'
                      : requestTiming?.duelMode
                      ? 'Mengadu Groq vs DeepSeek…'
                      : 'Mencari jawaban tercepat…'}
                  </span>
                </div>
              )}
            </div>

            <div
              id="answer-response-timer"
              className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono tabular-nums text-[var(--muted-2)]"
            >
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <Cpu className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                <span>
                  {streamingPreview?.providerDisplay ||
                    streamingPreview?.engine ||
                    (deepSeekOnlyMode
                      ? 'DEEPSEEK V4 FLASH'
                      : requestTiming?.duelMode
                      ? 'GROQ vs DEEPSEEK'
                      : 'MULTI-ENGINE')}
                </span>
              </span>

              <span
                id="live-timer-counter"
                className="inline-flex items-center gap-1 text-[var(--accent-text)] font-bold"
              >
                <Clock className="w-3.5 h-3.5" />
                {formatPerformanceSeconds(liveElapsedMs)}
              </span>

              <button
                id="btn-cancel-request"
                type="button"
                onClick={onCancelRequest}
                className="min-h-[44px] px-3.5 rounded-xl bg-[var(--danger-bg)] hover:opacity-90 border border-[var(--danger-border)] font-sans text-xs font-semibold text-[var(--danger)] transition-colors cursor-pointer"
              >
                Batalkan
              </button>
            </div>
          </section>
        )}

        {/* B. QUOTA ERROR STAGE */}
        {!isLoading && quotaError && (
          <section
            id="answer-result-quota-error"
            className="w-full max-w-xl rounded-2xl bg-[var(--surface)] border border-[var(--warn-border)] p-5 sm:p-6 space-y-4 text-center"
          >
            {requestTiming?.question && (
              <p className="text-xs sm:text-sm text-[var(--muted-2)] break-words">
                {requestTiming.question}
              </p>
            )}
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--warn-bg)] border border-[var(--warn-border)] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-[var(--warn)]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold text-[var(--text-strong)]">
                {quotaError.message}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--muted-2)] leading-relaxed">
                {quotaError.detail}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <span className="text-xs font-mono tabular-nums text-[var(--muted-2)]">
                HTTP 429 · {formatPerformanceSeconds(requestTiming?.totalLatencyMs ?? liveElapsedMs)}
              </span>
              <button
                id="btn-copy-error-to-chat"
                type="button"
                onClick={() => void handleCopyErrorReport('QUOTA')}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-strong)] cursor-pointer"
              >
                {errorCopied ? <Check className="w-4 h-4 text-[var(--local)]" /> : <Copy className="w-4 h-4" />}
                <span>{errorCopied ? 'Tersalin ke Chat' : 'Salin Error ke Chat'}</span>
              </button>
            </div>
          </section>
        )}

        {/* C. ERROR / TIMEOUT / CANCELLED STAGE */}
        {!isLoading &&
          !quotaError &&
          requestTiming &&
          (requestTiming.status === 'ERROR' ||
            requestTiming.status === 'TIMEOUT' ||
            requestTiming.status === 'CANCELLED') && (
            <section
              id="answer-result-request-status"
              className={`w-full max-w-xl rounded-2xl bg-[var(--surface)] border p-5 sm:p-6 space-y-4 text-center ${
                requestTiming.status === 'CANCELLED'
                  ? 'border-[var(--border-strong)]'
                  : 'border-[var(--danger-border)]'
              }`}
            >
              {requestTiming.question && (
                <p className="text-xs sm:text-sm text-[var(--muted-2)] break-words">
                  {requestTiming.question}
                </p>
              )}
              <div
                className={`w-12 h-12 mx-auto rounded-2xl border flex items-center justify-center ${
                  requestTiming.status === 'CANCELLED'
                    ? 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted-2)]'
                    : 'bg-[var(--danger-bg)] border-[var(--danger-border)] text-[var(--danger)]'
                }`}
              >
                {requestTiming.status === 'CANCELLED' ? (
                  <XCircle className="w-6 h-6" />
                ) : (
                  <AlertTriangle className="w-6 h-6" />
                )}
              </div>

              <div className="space-y-1.5">
                <h2 className="text-xl font-extrabold text-[var(--text-strong)]">
                  {requestTiming.status === 'CANCELLED'
                    ? 'Permintaan Dibatalkan'
                    : requestTiming.status === 'TIMEOUT'
                    ? 'Waktu Respons Habis'
                    : 'Permintaan Gagal Diproses'}
                </h2>
                {requestTiming.errorMessage && (
                  <p className="text-xs sm:text-sm text-[var(--muted-2)] leading-relaxed">
                    {requestTiming.errorMessage}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <span className="text-xs font-mono tabular-nums text-[var(--muted-2)]">
                  {requestTiming.httpStatus ? `HTTP ${requestTiming.httpStatus}` : requestTiming.status} ·{' '}
                  {formatPerformanceSeconds(requestTiming.totalLatencyMs)}
                </span>
                {requestTiming.status !== 'CANCELLED' && (
                  <button
                    id="btn-copy-error-to-chat"
                    type="button"
                    onClick={() =>
                      void handleCopyErrorReport(
                        requestTiming.status === 'TIMEOUT' ? 'TIMEOUT' : 'API_ERROR'
                      )
                    }
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-strong)] cursor-pointer"
                  >
                    {errorCopied ? <Check className="w-4 h-4 text-[var(--local)]" /> : <Copy className="w-4 h-4" />}
                    <span>{errorCopied ? 'Tersalin ke Chat' : 'Salin Error ke Chat'}</span>
                  </button>
                )}
              </div>
            </section>
          )}

        {/* D. ACTIVE ANSWER STAGE */}
        {displayedResult && (
          <article
            id="answer-result-card"
            className="w-full flex flex-col items-center space-y-5"
          >
            {/* Active Question at top of center stage */}
            <div className="w-full max-w-2xl space-y-2.5">
              <p className="text-sm sm:text-base font-medium text-[var(--muted-2)] whitespace-pre-wrap break-words leading-relaxed">
                {parsedMcq ? parsedMcq.stem : displayedResult.question}
              </p>
              {displayedResult.imagePreview && (
                <div className="flex justify-center">
                  <img
                    src={displayedResult.imagePreview}
                    alt="Gambar soal"
                    className="max-h-40 rounded-xl object-contain border border-[var(--border)] bg-[var(--surface)]"
                  />
                </div>
              )}
            </div>

            {/* Contextual Alerts (Fast Typing / Trap Warning) */}
            {isFastTypingChallenge && (
              <div
                id="chat-challenge-alert"
                className="px-3.5 py-2 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/40 inline-flex items-center gap-2 text-xs font-medium text-[var(--text-strong)]"
              >
                <Zap className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                <span>Tantangan ketik cepat terdeteksi — siap disalin.</span>
              </div>
            )}

            {isTrap && (
              <div
                id="trap-question-alert"
                className="w-full max-w-xl px-4 py-2.5 rounded-xl bg-[var(--warn-bg)] border border-[var(--warn-border)] flex items-start gap-2.5 text-left text-xs text-[var(--text-strong)]"
              >
                <ShieldAlert className="w-4 h-4 text-[var(--warn)] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[var(--warn)]">
                    {serverWarning?.split(':')[0] || clientWarning?.warningTitle || 'Soal Jebakan'}:
                  </span>{' '}
                  <span className="text-[var(--text)]">
                    {serverWarning?.split(':').slice(1).join(':').trim() ||
                      clientWarning?.warningDetail ||
                      'Premis pertanyaan diperiksa untuk menghindari jebakan.'}
                  </span>
                </div>
              </div>
            )}

            {/* GIANT CENTERED ANSWER HERO */}
            <div className="w-full px-1">
              <div
                id="main-answer-text"
                aria-live="polite"
                aria-atomic={true}
                className={`${
                  isUncertainAnswer
                    ? 'text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--warn)]'
                    : (displayedResult.answer || '').length > 42
                    ? 'answer-hero-text-long text-[var(--text-strong)]'
                    : 'answer-hero-text text-[var(--text-strong)]'
                } break-words`}
              >
                {!isUncertainAnswer ? (
                  displayedResult.answer
                ) : (
                  <span className="inline-flex items-center justify-center gap-2.5">
                    <AlertTriangle className="w-7 h-7 sm:w-9 sm:h-9 shrink-0" />
                    <span>TIDAK PASTI</span>
                  </span>
                )}
              </div>
            </div>

            {/* Vertical Multiple-Choice Options (when question has A-E options) */}
            {parsedMcq && (
              <div
                id="mcq-options-list"
                className="w-full max-w-xl space-y-1.5 text-left"
                role="list"
                aria-label="Opsi pilihan ganda"
              >
                {parsedMcq.options.map((opt) => {
                  const matched = !isUncertainAnswer && isOptionMatchedByAnswer(opt, displayedResult.answer);
                  return (
                    <div
                      key={opt.letter}
                      role="listitem"
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-sm transition-colors ${
                        matched
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text-strong)] font-semibold'
                          : 'bg-[var(--surface)]/70 border-[var(--border)] text-[var(--text-2)]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md shrink-0 ${
                            matched
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-[var(--surface-2)] text-[var(--muted-2)]'
                          }`}
                        >
                          {opt.letter}
                        </span>
                        <span className="break-words">{opt.text}</span>
                      </div>
                      {matched && (
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[var(--accent-text)] shrink-0">
                          <Check className="w-4 h-4" />
                          <span>DIPILIH</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Optional Concise Explanation */}
            {hasDistinctExplanation && (
              <p className="text-xs sm:text-sm text-[var(--muted-2)] leading-relaxed max-w-xl">
                {displayedResult.explanation}
              </p>
            )}

            {/* Source Badge + Latency + Primary Copy CTA */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {/* Source Badge with distinct icon + tabular latency */}
              <div
                id="answer-response-timer"
                className={`inline-flex items-center gap-2 px-3 min-h-[44px] rounded-xl border text-xs font-mono tabular-nums ${
                  isUncertainAnswer
                    ? 'bg-[var(--warn-bg)] border-[var(--warn-border)] text-[var(--warn)]'
                    : isLocalSource
                    ? 'bg-[var(--local-bg)] border-[var(--local-border)] text-[var(--local)]'
                    : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)]'
                }`}
              >
                {isUncertainAnswer ? (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                ) : isLocalSource ? (
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Cpu className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                )}
                <span id="engine-badge" className="font-bold" title={displayedResult.modelUsed || engineLabel}>
                  {displayedResult.cached ? 'CACHE' : isLocalSource ? 'LOKAL' : engineLabel}
                </span>
                <span aria-hidden="true" className="opacity-40">·</span>
                <span id="answer-response-seconds" title={`Total ${Math.round(totalMs)} ms`}>
                  {formatPerformanceSeconds(totalMs)}
                </span>
                {consensusNote && (
                  <>
                    <span aria-hidden="true" className="opacity-40">·</span>
                    <span className="font-sans font-semibold text-[var(--accent-text)]">
                      {consensusNote}
                    </span>
                  </>
                )}
              </div>

              {/* Primary Copy CTA or Verify CTA if uncertain */}
              {!isUncertainAnswer ? (
                <button
                  id="btn-copy-answer"
                  type="button"
                  onClick={handleCopy}
                  className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap ${
                    copied
                      ? 'bg-[var(--local-bg)] text-[var(--local)] border border-[var(--local-border)]'
                      : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)]'
                  }`}
                  title="Salin jawaban"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>Salin Jawaban</span>
                    </>
                  )}
                </button>
              ) : (
                onEnableVerify &&
                !deepSeekOnlyMode && (
                  <button
                    type="button"
                    onClick={onEnableVerify}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Aktifkan Verify DeepSeek</span>
                  </button>
                )
              )}
            </div>

            {/* Quiet Metadata Details (Category + Tokens + Fallback) */}
            <div className="text-xs font-mono tabular-nums text-[var(--muted-2)] flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <span>{displayedResult.category}</span>
              <span aria-hidden="true">·</span>
              <span>{sourceLabel === 'API' ? 'LIVE API' : sourceLabel}</span>
              {tokenSummary && (
                <>
                  <span aria-hidden="true">·</span>
                  <span id="answer-token-usage" title={tokenSummary.title}>
                    {tokenSummary.label}
                  </span>
                </>
              )}
              {displayedResult.fallbackUsed && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--warn)] font-semibold">FALLBACK</span>
                </>
              )}
            </div>

            {/* Duel 2 AI Comparison Cards */}
            {displayedResult.duelCandidates && displayedResult.duelCandidates.length >= 2 ? (
              <div id="duel-comparison-panel" className="w-full max-w-2xl pt-1 space-y-2.5 text-left">
                <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[var(--text)]">
                  <Scale className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                  <span>
                    {displayedResult.consensusStatus === 'AGREED'
                      ? '2 AI Sepakat · Jawaban disalin otomatis'
                      : displayedResult.consensusStatus === 'TIE_BROKEN'
                      ? `Beda Pendapat · Juri ${displayedResult.judgeProvider || 'Ke-3'} memilih opsi`
                      : '2 AI Beda Pendapat — Pilih 1 kandidat untuk disalin'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {displayedResult.duelCandidates.map((cand) => {
                    const isSelected = displayedResult.selectedDuelCandidateId === cand.id;
                    const candLatencySec = (Math.max(0, cand.latencyMs) / 1000).toFixed(2);
                    return (
                      <button
                        key={cand.id}
                        id={`duel-candidate-${cand.id}`}
                        type="button"
                        onClick={() => onSelectDuelCandidate(displayedResult.id, cand)}
                        className={`text-left rounded-xl p-3.5 min-h-[88px] border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                            : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-[var(--muted-2)]">
                          <span className="font-semibold text-[var(--text-strong)] truncate">
                            {cand.providerDisplay}
                            {cand.isJudgeWinner && (
                              <span className="text-[var(--accent-text)] font-sans font-semibold"> · Juri</span>
                            )}
                          </span>
                          <span className="shrink-0">{candLatencySec}s</span>
                        </div>

                        <div className="text-base font-bold text-[var(--text-strong)] break-words leading-snug">
                          {cand.answer}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)] text-xs">
                          <span className="text-[var(--muted-2)] truncate">
                            {cand.agreed ? 'Kompak sama' : `Kandidat ${cand.id}`}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-text)] whitespace-nowrap">
                            {isSelected && clipboardStatus === 'COPIED' ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Dipilih</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Pilih &amp; Salin</span>
                              </>
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                {displayedResult.alternativeAnswer && (
                  <div
                    id="consensus-comparison-strip"
                    className="w-full max-w-xl px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-2)]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-left">
                      <Scale className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Alternatif ({displayedResult.alternativeProvider || 'AI'}):{' '}
                        <strong className="text-[var(--text-strong)]">
                          {displayedResult.alternativeAnswer}
                        </strong>
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const formatted = formatAnswerForDiscord(
                          displayedResult.alternativeAnswer!,
                          discordCopyFormat,
                          displayedResult.category
                        );
                        void safeCopyToClipboard(formatted);
                        toast.success('Alternatif disalin');
                      }}
                      className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-semibold text-[var(--text-strong)] cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Alternatif</span>
                    </button>
                  </div>
                )}

                {displayedResult.verificationStatus === 'CORRECTED' &&
                  displayedResult.previousFastAnswer &&
                  !displayedResult.alternativeAnswer && (
                    <p className="text-xs font-medium text-[var(--local)]">
                      Dikoreksi DeepSeek V4 Flash (sebelumnya: &ldquo;{displayedResult.previousFastAnswer}&rdquo;)
                    </p>
                  )}
              </>
            )}

            {/* Grounding Sources */}
            {displayedResult.webSearchResults && displayedResult.webSearchResults.length > 0 && (
              <div
                id="answer-grounding-sources"
                className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[var(--muted-2)]"
              >
                <span className="font-semibold">
                  {displayedResult.searchEngineUsed === 'WIKIPEDIA'
                    ? 'Wikipedia:'
                    : displayedResult.searchEngineUsed === 'GOOGLE_SEARCH'
                    ? 'Google Search:'
                    : 'Referensi:'}
                </span>
                {displayedResult.webSearchResults.slice(0, 2).map((src, idx) => (
                  <a
                    key={`${src.url}-${idx}`}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline truncate max-w-[240px]"
                    title={src.content}
                  >
                    <span className="truncate">{src.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            )}

            {/* Contextual Follow-Up Chips (A+ Feature) */}
            {onSubmitFollowUp && (
              <div
                id="followup-chips-row"
                className="flex flex-wrap items-center justify-center gap-2 pt-1"
              >
                {followUpSuggestions.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => onSubmitFollowUp(chip.prompt)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)]/60 text-xs font-medium text-[var(--text)] hover:text-[var(--text-strong)] transition-colors cursor-pointer"
                  >
                    <CornerDownRight className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Secondary Action Row — All >= 44px */}
            <div className="answer-action-row flex flex-wrap items-center justify-center gap-1 pt-1 text-xs text-[var(--muted-2)]">
              <button
                id="btn-speak-answer"
                type="button"
                onClick={handleSpeak}
                className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
                  isSpeaking
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                    : 'hover:bg-[var(--surface-2)] hover:text-[var(--text-strong)]'
                }`}
                title={isSpeaking ? 'Hentikan suara' : 'Bacakan jawaban'}
                aria-label={isSpeaking ? 'Hentikan suara' : 'Bacakan jawaban'}
              >
                {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{isSpeaking ? 'Stop' : 'Suara'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleTag(displayedResult.id, 'favorite')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
                  displayedResult.tag === 'favorite'
                    ? 'bg-[var(--warn-bg)] text-[var(--warn)] font-semibold'
                    : 'hover:bg-[var(--surface-2)] hover:text-[var(--text-strong)]'
                }`}
                title="Tandai Favorit"
                aria-label="Tandai Favorit"
              >
                <Star className={`w-4 h-4 ${displayedResult.tag === 'favorite' ? 'fill-current' : ''}`} />
                <span className="hidden sm:inline">Favorit</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleTag(displayedResult.id, 'passed')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
                  displayedResult.tag === 'passed'
                    ? 'bg-[var(--local-bg)] text-[var(--local)] font-semibold'
                    : 'hover:bg-[var(--surface-2)] hover:text-[var(--text-strong)]'
                }`}
                title="Tandai Lolos"
                aria-label="Tandai Lolos"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span className="hidden sm:inline">Lolos</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleTag(displayedResult.id, 'review')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
                  displayedResult.tag === 'review'
                    ? 'bg-[var(--danger-bg)] text-[var(--danger)] font-semibold'
                    : 'hover:bg-[var(--surface-2)] hover:text-[var(--text-strong)]'
                }`}
                title="Tandai Review"
                aria-label="Tandai Review"
              >
                <AlertTriangle className="w-4 h-4" />
                <span className="hidden sm:inline">Review</span>
              </button>

              <button
                id="btn-report-wrong-answer"
                type="button"
                onClick={handleReportWrong}
                disabled={reportingError}
                className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
                  errorReported
                    ? 'bg-[var(--danger-bg)] text-[var(--danger)] font-semibold'
                    : 'hover:bg-[var(--surface-2)] hover:text-[var(--danger)]'
                }`}
                title="Laporkan jawaban salah & isi koreksi"
              >
                <span>{errorReported ? 'Tercatat' : reportingError ? 'Mencatat…' : 'Salah?'}</span>
              </button>

              <button
                id="btn-copy-chat-report"
                type="button"
                onClick={() => void handleCopyChatReport()}
                className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
                  chatReportCopied
                    ? 'text-[var(--local)] font-semibold'
                    : 'hover:bg-[var(--surface-2)] hover:text-[var(--text-strong)]'
                }`}
                title="Salin laporan soal & jawaban"
                aria-label="Salin laporan"
              >
                {chatReportCopied ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <MessageSquareWarning className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">{chatReportCopied ? 'Tersalin' : 'Laporan'}</span>
              </button>
            </div>

            {/* Optional Quick Correction Form */}
            {showCorrectionBox && (
              <form
                id="wrong-answer-correction-box"
                onSubmit={handleSaveCorrectionAndCopy}
                className="w-full max-w-xl rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs"
              >
                <input
                  id="input-expected-answer"
                  type="text"
                  value={expectedAnswerInput}
                  onChange={(e) => {
                    setExpectedAnswerInput(e.target.value);
                    if (correctionSaved) setCorrectionSaved(false);
                  }}
                  placeholder="Jawaban yang seharusnya (opsional)…"
                  className="flex-1 min-h-[44px] rounded-xl bg-[var(--surface-2)] border border-[var(--border)] focus:border-[var(--accent)] px-3 text-xs text-[var(--text-strong)] placeholder:text-[var(--muted-2)]"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    id="btn-save-correction-copy"
                    type="submit"
                    disabled={savingCorrection}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {savingCorrection
                      ? 'Menyimpan…'
                      : correctionSaved
                      ? 'Tersimpan'
                      : expectedAnswerInput.trim()
                      ? 'Simpan Koreksi'
                      : 'Salin ke Chat'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCorrectionBox(false)}
                    className="min-h-[44px] px-3 rounded-xl hover:bg-[var(--surface-2)] text-xs font-medium text-[var(--muted-2)] hover:text-[var(--text-strong)] cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </form>
            )}
          </article>
        )}
      </div>

      {/* BOTTOM OF STAGE: 5-Recent-Questions Interactive Dots + Riwayat Button */}
      <div className="shrink-0 flex items-center justify-center gap-2 pt-1">
        {recentFive.length > 0 && (
          <div className="flex items-center" role="navigation" aria-label="5 soal terakhir">
            {recentFive.map((item) => {
              const isCurrent = displayedResult?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectResult?.(item)}
                  aria-current={isCurrent ? 'true' : undefined}
                  className="min-h-[44px] min-w-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-full cursor-pointer group"
                  title={`${item.question} → ${item.answer}`}
                  aria-label={`Lihat soal: ${(item?.question || '').slice(0, 40)}`}
                >
                  <span className={`rounded-full transition-all ${isCurrent ? 'w-7 h-3 bg-[var(--accent)]' : 'w-3 h-3 bg-[var(--border-strong)] group-hover:bg-[var(--text-2)]'}`} />
                  <span className="text-xs font-mono text-[var(--muted-2)]">{recentFive.indexOf(item) + 1}</span>
                </button>
              );
            })}
          </div>
        )}

        {onOpenHistoryDrawer && (
          <button
            type="button"
            onClick={onOpenHistoryDrawer}
            className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl text-xs font-semibold text-[var(--muted-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat</span>
          </button>
        )}
      </div>
    </div>
  );
};
