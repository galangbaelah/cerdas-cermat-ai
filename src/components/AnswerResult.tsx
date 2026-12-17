import React, { useState, useEffect } from 'react';
import { QuizResult, QuotaErrorState, ClipboardOutputStatus, RequestTimingState, DuelCandidate } from '../types';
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
  ClipboardCheck,
  Clock,
  XCircle,
  Loader2,
  Layers,
  ExternalLink,
  Scale,
  Bell,
  MessageSquareWarning,
} from 'lucide-react';
import { speakText, stopSpeaking, soundEffects } from '../utils/audioAlerts';
import { detectTrapQuestion } from '../utils/trapDetector';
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

interface AnswerResultProps {
  result: QuizResult | null;
  isLoading: boolean;
  liveElapsedMs?: number;
  streamingPreview?: {
    answer: string;
    engine?: string;
    providerDisplay?: string;
    complete?: boolean;
  } | null;
  requestTiming?: RequestTimingState | null;
  onCancelRequest?: () => void;
  deepSeekOnlyMode?: boolean;
  quotaError?: QuotaErrorState | null;
  onToggleTag?: (id: string, tag: 'favorite' | 'passed' | 'review') => void;
  clipboardStatus?: ClipboardOutputStatus;
  autoCopy?: boolean;
  onToggleAutoCopy?: () => void;
  discordCopyFormat?: DiscordCopyFormat;
  onSelectDuelCandidate?: (resultId: string, candidate: DuelCandidate) => void;
  onErrorReported?: () => void;
}

function formatPerformanceSeconds(ms: number): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, Math.round(ms)) : 0;
  return `${(safeMs / 1000).toFixed(2)}s`;
}

function formatTokenUsage(result: {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}): string {
  if (typeof result.promptTokens === 'number' && typeof result.completionTokens === 'number') {
    return `${result.promptTokens} / ${result.completionTokens} tokens`;
  }
  if (typeof result.totalTokens === 'number') {
    return `${result.totalTokens} tokens`;
  }
  return 'Token tidak tersedia';
}

export const AnswerResult: React.FC<AnswerResultProps> = ({
  result,
  isLoading,
  liveElapsedMs = 0,
  streamingPreview = null,
  requestTiming = null,
  onCancelRequest,
  deepSeekOnlyMode = false,
  quotaError,
  onToggleTag,
  clipboardStatus = 'IDLE',
  autoCopy = true,
  onToggleAutoCopy,
  discordCopyFormat = 'NORMAL' as DiscordCopyFormat,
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

  useEffect(() => {
    setErrorReported(false);
    setChatReportCopied(false);
    setShowCorrectionBox(false);
    setExpectedAnswerInput('');
    setCorrectionSaved(false);
    return () => {
      stopSpeaking();
    };
  }, [result?.id, quotaError?.message, requestTiming?.status]);

  useEffect(() => {
    if (clipboardStatus === 'COPIED') {
      setCopied(true);
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [clipboardStatus, result?.id]);

  const handleReportWrong = async () => {
    if (!result || reportingError) return;
    setShowCorrectionBox(true);
    if (errorReported) return;
    setReportingError(true);
    try {
      await authFetch('/api/cerdas-cermat/errors/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: result.question,
          aiAnswer: result.answer,
          engine: result.engine,
          model: result.modelUsed,
          category: result.category,
          parsedQuestion: result.parsedQuestion,
          latencyMs: result.latencyMs,
          metadata: {
            mode: result.mode,
            detectedType: result.detectedType,
          },
        }),
      });
      setErrorReported(true);
      if (onErrorReported) onErrorReported();
    } catch (err) {
      console.error('Failed to report wrong answer:', err);
    } finally {
      setReportingError(false);
    }
  };

  const handleCopyChatReport = async (overrideExpected?: string) => {
    if (!result) return;
    const report = buildWrongAnswerChatReport({
      result,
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
    if (!result || savingCorrection) return;
    const cleanExpected = expectedAnswerInput.trim();
    if (!cleanExpected) {
      await handleCopyChatReport('');
      return;
    }

    setSavingCorrection(true);
    try {
      saveLearnedCorrection(result.question, cleanExpected);
      await authFetch('/api/cerdas-cermat/errors/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: result.question,
          aiAnswer: result.answer,
          expectedAnswer: cleanExpected,
          engine: result.engine,
          model: result.modelUsed,
          category: result.category,
          parsedQuestion: result.parsedQuestion,
          latencyMs: result.latencyMs,
          metadata: {
            mode: result.mode,
            detectedType: result.detectedType,
          },
        }),
      }).catch(() => {});
      setErrorReported(true);
      setCorrectionSaved(true);
      if (onErrorReported) onErrorReported();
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
      setChatReportCopied(true);
      window.setTimeout(() => setChatReportCopied(false), 2500);
    }
  };

  const handleSpeak = () => {
    if (!result?.answer) return;
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakText(result.answer, () => {
      setIsSpeaking(false);
    });
  };

  const handleCopy = async () => {
    if (!result?.answer) return;
    const validated = validateFinalOutput(result.answer, result.category);
    if (!validated.isValid) return;

    const formatted = formatAnswerForDiscord(validated.sanitizedAnswer, discordCopyFormat, result.category);
    const success = await safeCopyToClipboard(formatted);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // 1. PROCESSING / LOADING STATE
  if (isLoading) {
    return (
      <div
        id="answer-result-loading"
        className="rounded-[20px] bg-[#111720] border border-[#00D5F2]/30 p-5 sm:p-7 min-h-[340px] h-full flex flex-col justify-between shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#00D5F2]/12 border border-[#00D5F2]/30 flex items-center justify-center shrink-0">
              <Loader2 className="w-4 h-4 text-[#00D5F2] animate-spin" />
            </span>
            <h2 className="text-base sm:text-lg font-semibold text-[#F5F7FA] tracking-tight">
              Jawaban
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#00D5F2] uppercase">
              <span className="w-2 h-2 rounded-full bg-[#00D5F2] animate-pulse" />
              PROCESSING
            </span>
            {onCancelRequest && (
              <button
                id="btn-cancel-request"
                type="button"
                onClick={onCancelRequest}
                className="px-2.5 py-1 rounded-lg bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium text-rose-300 transition-colors cursor-pointer"
              >
                Batalkan
              </button>
            )}
          </div>
        </div>

        <div className="my-8 space-y-3">
          {streamingPreview?.answer ? (
            <>
              <div
                id="streaming-live-answer"
                className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#F5F7FA] tracking-tight break-words"
              >
                {streamingPreview.answer}
                {!streamingPreview.complete && (
                  <span className="inline-block w-1.5 h-8 sm:h-10 ml-1.5 align-middle bg-[#00D5F2] animate-pulse rounded-sm" />
                )}
              </div>
              <p className="text-sm text-[#00D5F2]/90">
                {streamingPreview.complete
                  ? 'Jawaban diterima — menyempurnakan format & auto-copy...'
                  : 'Menampilkan jawaban secara real-time saat token keluar...'}
              </p>
            </>
          ) : (
            <>
              <div className="text-3xl sm:text-4xl font-bold text-[#F5F7FA] tracking-tight">
                {deepSeekOnlyMode
                  ? 'Menunggu DeepSeek V4.1 Flash...'
                  : requestTiming?.duelMode
                  ? 'Mengadu Groq vs DeepSeek...'
                  : 'Mencari jawaban tercepat...'}
              </div>
              <p className="text-sm text-[#929CAA]">
                {deepSeekOnlyMode
                  ? 'Mengirim permintaan langsung ke API DeepSeek tanpa cache atau fallback.'
                  : requestTiming?.duelMode
                  ? 'Menjalankan dua mesin AI secara paralel dan membandingkan akurasinya sebelum disalin.'
                  : 'Memilih jalur tercepat & terpintar antara Bank Lokal, Groq, dan DeepSeek.'}
              </p>
            </>
          )}
        </div>

        <div
          id="answer-response-timer"
          className="rounded-[14px] bg-[#161D27] border border-white/[0.07] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm font-mono tabular-nums"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#929CAA]">
            <span className="inline-flex items-center gap-1.5 text-[#F5F7FA] font-medium">
              <Zap className="w-3.5 h-3.5 text-[#00D5F2]" />
              {streamingPreview?.providerDisplay ||
                streamingPreview?.engine ||
                (deepSeekOnlyMode
                  ? 'DEEPSEEK V4.1 FLASH'
                  : requestTiming?.duelMode
                  ? 'GROQ vs DEEPSEEK'
                  : 'MULTI-ENGINE')}
            </span>
            <span className="h-3.5 w-px bg-white/[0.1]" aria-hidden="true" />
            <span id="live-timer-counter" className="inline-flex items-center gap-1.5 text-[#00D5F2] font-semibold">
              <Clock className="w-3.5 h-3.5" />
              {formatPerformanceSeconds(liveElapsedMs)}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B1722] border border-[#00D5F2]/30 text-[11px] font-semibold text-[#00D5F2]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00D5F2] animate-pulse" />
            {streamingPreview?.answer
              ? 'STREAMING'
              : deepSeekOnlyMode
              ? 'LIVE API'
              : requestTiming?.duelMode
              ? 'ADU 2 AI'
              : 'PROCESSING'}
          </span>
        </div>
      </div>
    );
  }

  // 2. QUOTA EXHAUSTED STATE
  if (quotaError) {
    const quotaElapsedMs = requestTiming?.totalLatencyMs ?? liveElapsedMs;
    return (
      <div
        id="answer-result-quota-error"
        className="rounded-[20px] bg-[#111720] border border-amber-500/35 p-5 sm:p-7 min-h-[340px] h-full flex flex-col justify-between shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </span>
            <h2 className="text-base sm:text-lg font-semibold text-[#F5F7FA] tracking-tight">
              Jawaban
            </h2>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-amber-400 uppercase">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            ERROR
          </span>
        </div>

        <div className="my-8 space-y-2">
          <h3 className="text-2xl sm:text-3xl font-bold text-[#F5F7FA] tracking-tight">
            {quotaError.message}
          </h3>
          <p className="text-sm text-[#929CAA] leading-relaxed">{quotaError.detail}</p>
        </div>

        <div
          id="answer-response-timer"
          className="rounded-[14px] bg-[#161D27] border border-white/[0.07] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm font-mono tabular-nums"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#929CAA]">
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              QUOTA HABIS
            </span>
            <span className="h-3.5 w-px bg-white/[0.1]" aria-hidden="true" />
            <span id="answer-response-seconds" className="inline-flex items-center gap-1.5 text-[#F5F7FA]">
              <Clock className="w-3.5 h-3.5 text-[#929CAA]" />
              {formatPerformanceSeconds(quotaElapsedMs)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-copy-error-to-chat"
              type="button"
              onClick={() => void handleCopyErrorReport('QUOTA')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#00D5F2]/12 hover:bg-[#00D5F2]/20 border border-[#00D5F2]/40 text-[11px] font-sans font-semibold text-[#00D5F2] transition-colors cursor-pointer"
              title="Salin detail error ke clipboard lalu Paste (Ctrl+V) ke chat"
            >
              {chatReportCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#16D99A]" />
                  <span className="text-[#16D99A]">Tersalin ke Chat</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Error ke Chat</span>
                </>
              )}
            </button>
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] font-semibold text-amber-300">
              HTTP 429
            </span>
          </div>
        </div>
      </div>
    );
  }

  // 3. ERROR / TIMEOUT / CANCELLED STATE
  if (
    requestTiming &&
    (requestTiming.status === 'ERROR' ||
      requestTiming.status === 'TIMEOUT' ||
      requestTiming.status === 'CANCELLED')
  ) {
    const isDeepSeekFailure = requestTiming.engine === 'DEEPSEEK' || deepSeekOnlyMode;
    const isCancelled = requestTiming.status === 'CANCELLED';
    const isTimeout = requestTiming.status === 'TIMEOUT';
    const statusLabel = isCancelled ? 'CANCELLED' : isTimeout ? 'TIMEOUT' : 'ERROR';
    const headingText = isCancelled
      ? 'Permintaan Dibatalkan'
      : isTimeout
      ? isDeepSeekFailure
        ? 'DeepSeek V4.1 Flash Timeout'
        : 'Waktu Respons Habis'
      : isDeepSeekFailure
      ? 'DeepSeek V4.1 Flash Gagal'
      : 'Permintaan Gagal Diproses';

    return (
      <div
        id="answer-result-request-status"
        className={`rounded-[20px] bg-[#111720] border p-5 sm:p-7 min-h-[340px] h-full flex flex-col justify-between shadow-[0_12px_32px_rgba(0,0,0,0.45)] ${
          isCancelled ? 'border-white/[0.12]' : 'border-rose-500/35'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                isCancelled
                  ? 'bg-[#161D27] border-white/[0.10] text-[#929CAA]'
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
              }`}
            >
              {isCancelled ? <XCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            </span>
            <h2 className="text-base sm:text-lg font-semibold text-[#F5F7FA] tracking-tight">
              Jawaban
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase ${
              isCancelled ? 'text-[#929CAA]' : 'text-rose-400'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isCancelled ? 'bg-[#929CAA]' : 'bg-rose-400'}`} />
            {statusLabel}
          </span>
        </div>

        <div className="my-8 space-y-2">
          <h3 className="text-2xl sm:text-3xl font-bold text-[#F5F7FA] tracking-tight">
            {headingText}
          </h3>
          {requestTiming.errorMessage && (
            <p className="text-sm text-[#929CAA] leading-relaxed">{requestTiming.errorMessage}</p>
          )}
        </div>

        <div
          id="answer-response-timer"
          className="rounded-[14px] bg-[#161D27] border border-white/[0.07] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm font-mono tabular-nums"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#929CAA]">
            <span className="inline-flex items-center gap-1.5 text-[#F5F7FA] font-medium">
              <Zap className={`w-3.5 h-3.5 ${isCancelled ? 'text-[#929CAA]' : 'text-rose-400'}`} />
              {isDeepSeekFailure ? 'DEEPSEEK V4.1 FLASH' : statusLabel}
            </span>
            <span className="h-3.5 w-px bg-white/[0.1]" aria-hidden="true" />
            <span id="answer-response-seconds" className="inline-flex items-center gap-1.5 text-[#F5F7FA]">
              <Clock className="w-3.5 h-3.5 text-[#929CAA]" />
              {formatPerformanceSeconds(requestTiming.totalLatencyMs)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isCancelled && (
              <button
                id="btn-copy-error-to-chat"
                type="button"
                onClick={() => void handleCopyErrorReport(isTimeout ? 'TIMEOUT' : 'API_ERROR')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#00D5F2]/12 hover:bg-[#00D5F2]/20 border border-[#00D5F2]/40 text-[11px] font-sans font-semibold text-[#00D5F2] transition-colors cursor-pointer"
                title="Salin detail error ke clipboard lalu Paste (Ctrl+V) ke chat"
              >
                {chatReportCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16D99A]" />
                    <span className="text-[#16D99A]">Tersalin ke Chat</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Error ke Chat</span>
                  </>
                )}
              </button>
            )}
            <span
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                isCancelled
                  ? 'bg-[#111720] border-white/[0.10] text-[#929CAA]'
                  : 'bg-rose-500/12 border-rose-500/30 text-rose-300'
              }`}
            >
              {requestTiming.httpStatus ? `HTTP ${requestTiming.httpStatus}` : statusLabel}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // 4. IDLE / READY STATE
  if (!result) {
    return (
      <div
        id="answer-result-empty"
        className="rounded-[20px] bg-[#111720] border border-white/[0.08] p-5 sm:p-7 min-h-[340px] h-full flex flex-col justify-between shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#16D99A]/12 border border-[#16D99A]/30 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-[#16D99A]" />
            </span>
            <h2 className="text-base sm:text-lg font-semibold text-[#F5F7FA] tracking-tight">
              Jawaban
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              id="btn-test-sound-idle"
              type="button"
              onClick={() => soundEffects.playSuccessDing()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#161D27] hover:bg-[#1D2633] border border-white/[0.08] text-xs font-medium text-[#929CAA] hover:text-[#F5F7FA] transition-colors cursor-pointer"
              title="Uji volume bunyi ding jawaban"
            >
              <Bell className="w-3.5 h-3.5 text-[#00D5F2]" />
              <span>Tes Bunyi</span>
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#16D99A] uppercase">
              <span className="w-2 h-2 rounded-full bg-[#16D99A]" />
              SIAP
            </span>
          </div>
        </div>

        <div className="my-6 space-y-5">
          <div className="space-y-2">
            <p className="text-3xl sm:text-4xl font-bold text-[#F5F7FA]/40 tracking-tight select-none">
              {deepSeekOnlyMode ? 'DeepSeek V4.1 Flash Siap' : 'Menunggu Pertanyaan'}
            </p>
            <p className="text-sm text-[#929CAA] max-w-md leading-relaxed">
              {deepSeekOnlyMode
                ? 'Mode DeepSeek Only aktif. Semua pertanyaan dikirim langsung ke API DeepSeek tanpa cache.'
                : 'Tempel soal Discord di panel kiri atau aktifkan Pop-out Mode Mini agar jawaban langsung disalin otomatis.'}
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="space-y-1">
              <span className="inline-block font-mono text-[11px] font-semibold text-[#00D5F2]">Ctrl + V</span>
              <p className="text-[#929CAA] leading-snug">Tempel &amp; bersihkan format Discord otomatis</p>
            </div>
            <div className="space-y-1">
              <span className="inline-block font-mono text-[11px] font-semibold text-[#00D5F2]">Alt + M</span>
              <p className="text-[#929CAA] leading-snug">Buka Pop-out Mode Mini di atas Discord</p>
            </div>
            <div className="space-y-1">
              <span className="inline-block font-mono text-[11px] font-semibold text-[#00D5F2]">Alt + C</span>
              <p className="text-[#929CAA] leading-snug">Salin ulang jawaban terakhir seketika</p>
            </div>
          </div>
        </div>

        <div className="rounded-[14px] bg-[#161D27] border border-white/[0.07] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums text-[#929CAA]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[#F5F7FA]">
              <Zap className="w-3.5 h-3.5 text-[#00D5F2]" />
              {deepSeekOnlyMode ? 'DEEPSEEK V4.1 FLASH' : 'LOCAL → GROQ / DEEPSEEK'}
            </span>
            <span className="h-3.5 w-px bg-white/[0.1]" aria-hidden="true" />
            <span>0.00s</span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0E2424] border border-[#16D99A]/30 text-[11px] font-semibold text-[#16D99A]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16D99A]" />
            {deepSeekOnlyMode ? 'LIVE API' : 'SIAP'}
          </span>
        </div>
      </div>
    );
  }

  // 5. ACTIVE SUCCESS RESULT STATE (ANSWER FIRST HERO)
  const totalMs = result.totalLatencyMs ?? result.latencyMs;
  const isDeepSeek = result.engine === 'DEEPSEEK';
  const engineLabel = isDeepSeek
    ? result.providerDisplay || 'DEEPSEEK V4.1 FLASH'
    : getProviderDisplayName(result.engine);
  const sourceLabel = getExecutionSourceLabel(result.engine, result.cached, result.liveApi);
  const isCachedSource = Boolean(result.cached);
  const tokenSummary = formatTokenUsage(result);
  const hasDistinctExplanation =
    Boolean(result.explanation && result.explanation.trim().length > 0) &&
    result.explanation!.trim().toLowerCase() !== (result.answer || '').trim().toLowerCase();

  const clientTrap = detectTrapQuestion(result.question);
  const isTrap = result.isTrapQuestion || Boolean(result.trapWarning) || clientTrap.isTrap;
  const isFastTypingChallenge =
    result.category === 'CHALLENGE KETIK CEPAT' || result.category === 'TEBAK KATA TERBALIK';

  const consensusBorderClass =
    result.consensusStatus === 'AGREED'
      ? 'border-[#16D99A]/35'
      : result.consensusStatus === 'TIE_BROKEN'
      ? 'border-[#00D5F2]/35'
      : result.consensusStatus === 'SPLIT'
      ? 'border-amber-400/35'
      : 'border-white/[0.09]';

  return (
    <div
      id="answer-result-card"
      className={`relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#111720] via-[#111720] to-[#0B1824] border ${consensusBorderClass} p-5 sm:p-7 min-h-[340px] h-full flex flex-col justify-between shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-colors duration-200`}
    >
      {/* Top Header: Title + Status + Subtle Utility Controls */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#16D99A]/12 border border-[#16D99A]/30 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-[#16D99A]" />
            </span>
            <h2 className="text-base sm:text-lg font-semibold text-[#F5F7FA] tracking-tight">
              Jawaban
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Quick Audio Speak */}
            <button
              id="btn-speak-answer"
              type="button"
              onClick={handleSpeak}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer ${
                isSpeaking
                  ? 'bg-[#00D5F2] text-[#080B10] border-[#00D5F2] font-semibold'
                  : 'bg-[#161D27] hover:bg-[#1D2633] text-[#929CAA] hover:text-[#F5F7FA] border-white/[0.08]'
              }`}
              title={isSpeaking ? 'Hentikan suara' : 'Bacakan jawaban'}
            >
              {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isSpeaking ? 'Stop' : 'Suara'}</span>
            </button>

            {/* Auto-Copy Toggle */}
            {onToggleAutoCopy && (
              <button
                id="btn-toggle-autocopy"
                type="button"
                onClick={onToggleAutoCopy}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer ${
                  autoCopy
                    ? 'bg-[#00D5F2]/10 text-[#00D5F2] border-[#00D5F2]/30'
                    : 'bg-[#161D27] text-[#929CAA] border-white/[0.08] hover:text-[#F5F7FA]'
                }`}
                title={autoCopy ? 'Auto-Copy aktif' : 'Auto-Copy nonaktif'}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Auto: {autoCopy ? 'ON' : 'OFF'}</span>
              </button>
            )}

            {/* Manual Copy */}
            <button
              id="btn-copy-answer"
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-[#161D27] hover:bg-[#1D2633] text-[#F5F7FA] border border-white/[0.08] transition-colors cursor-pointer"
              title="Salin jawaban"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#16D99A]" />
                  <span className="text-[#16D99A] font-medium">Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#929CAA]" />
                  <span>Salin</span>
                </>
              )}
            </button>

            {/* Semantic Status Indicator */}
            <span className="inline-flex items-center gap-1.5 pl-2 text-xs font-semibold tracking-wider text-[#16D99A] uppercase">
              <span className="w-2 h-2 rounded-full bg-[#16D99A]" />
              SUCCESS
            </span>
          </div>
        </div>

        {/* Contextual Alerts (only shown when actually triggered) */}
        {isFastTypingChallenge && (
          <div
            id="chat-challenge-alert"
            className="mt-4 px-3.5 py-2.5 rounded-xl bg-[#00D5F2]/10 border border-[#00D5F2]/30 flex items-center gap-2.5 text-xs text-[#F5F7FA]"
          >
            <Zap className="w-4 h-4 text-[#00D5F2] shrink-0" />
            <span>Tantangan ketik cepat terdeteksi — jawaban siap langsung disalin.</span>
          </div>
        )}

        {isTrap && (
          <div
            id="trap-question-alert"
            className="mt-4 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200"
          >
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-amber-300">
                {result.trapWarning?.split(':')[0] || clientTrap.warningTitle || 'Soal Jebakan Terdeteksi'}:
              </span>{' '}
              <span>
                {result.trapWarning?.split(':')[1]?.trim() ||
                  clientTrap.warningDetail ||
                  'Premis pertanyaan diperiksa untuk menghindari jebakan.'}
              </span>
            </div>
          </div>
        )}

        {/* HERO PRIMARY ANSWER */}
        <div className="my-6 sm:my-7">
          <div
            id="main-answer-text"
            className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-[#F5F7FA] break-words selection:bg-[#00D5F2] selection:text-[#080B10]"
          >
            {result.answer && result.answer.trim().length > 0 ? (
              result.answer
            ) : (
              <span className="inline-flex items-center gap-2.5 text-amber-300 text-2xl sm:text-3xl font-bold">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                Tidak Dapat Dipastikan
              </span>
            )}
          </div>

          {hasDistinctExplanation && (
            <p className="mt-3 text-sm sm:text-base text-[#929CAA] leading-relaxed max-w-2xl">
              {result.explanation}
            </p>
          )}

          {result.duelCandidates && result.duelCandidates.length >= 2 ? (
            <div
              id="duel-comparison-panel"
              className="mt-4 pt-3.5 border-t border-white/[0.08] space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    result.consensusStatus === 'AGREED'
                      ? 'text-[#16D99A]'
                      : result.consensusStatus === 'TIE_BROKEN'
                      ? 'text-[#00D5F2]'
                      : 'text-amber-300'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {result.consensusStatus === 'AGREED'
                      ? '2 AI Sepakat · Jawaban sudah disalin otomatis'
                      : result.consensusStatus === 'TIE_BROKEN'
                      ? `Beda Pendapat · Juri ${result.judgeProvider || 'Ke-3'} condong ke pilihan di bawah`
                      : '2 AI Beda Pendapat — Pilih 1 kandidat untuk langsung disalin'}
                  </span>
                </span>
                {result.consensusStatus !== 'AGREED' && clipboardStatus !== 'COPIED' && (
                  <span className="text-[11px] text-amber-200/90 font-medium">
                    Belum disalin otomatis
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {result.duelCandidates.map((cand) => {
                  const isSelected = result.selectedDuelCandidateId === cand.id;
                  const candLatencySec = (Math.max(0, cand.latencyMs) / 1000).toFixed(2);
                  return (
                    <button
                      key={cand.id}
                      id={`duel-candidate-${cand.id}`}
                      type="button"
                      onClick={() => onSelectDuelCandidate?.(result.id, cand)}
                      className={`text-left rounded-xl p-3 border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#0B1B26] border-[#00D5F2]/60'
                          : result.consensusStatus === 'AGREED'
                          ? 'bg-[#0B0F16] border-[#16D99A]/25 hover:border-[#16D99A]/50'
                          : 'bg-[#0B0F16] border-white/[0.09] hover:border-[#00D5F2]/45 hover:bg-[#101824]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#929CAA]">
                        <span className="font-semibold text-[#F5F7FA] truncate">
                          {cand.providerDisplay}
                          {cand.isJudgeWinner && (
                            <span className="text-[#00D5F2] font-sans font-semibold"> · Pilihan Juri</span>
                          )}
                        </span>
                        <span className="shrink-0">{candLatencySec}s</span>
                      </div>

                      <div className="text-base sm:text-lg font-bold text-[#F5F7FA] break-words leading-snug">
                        {cand.answer}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/[0.06] text-[11px]">
                        <span className="text-[#929CAA] truncate">
                          {cand.agreed ? 'Kompak sama' : `Kandidat ${cand.id}`}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                            isSelected && clipboardStatus === 'COPIED'
                              ? 'text-[#16D99A]'
                              : 'text-[#00D5F2]'
                          }`}
                        >
                          {isSelected && clipboardStatus === 'COPIED' ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Dipilih &amp; Disalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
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
              {result.alternativeAnswer && (
                <div
                  id="consensus-comparison-strip"
                  className="mt-3 pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-[#929CAA]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-[#00D5F2]" />
                    <span>
                      Kandidat lain ({result.alternativeProvider || 'AI'}):{' '}
                      <strong className="text-[#F5F7FA]">{result.alternativeAnswer}</strong>
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    {result.judgeProvider && (
                      <span className="text-[#00D5F2] font-medium">
                        Juri ke-3: {result.judgeProvider}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const formatted = formatAnswerForDiscord(
                          result.alternativeAnswer!,
                          discordCopyFormat,
                          result.category
                        );
                        void safeCopyToClipboard(formatted);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#161D27] hover:bg-[#1D2633] border border-white/[0.08] text-[11px] font-medium text-[#F5F7FA] cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="w-3 h-3 text-[#00D5F2]" />
                      <span>Salin Alternatif</span>
                    </button>
                  </div>
                </div>
              )}

              {result.verificationStatus === 'CORRECTED' &&
                result.previousFastAnswer &&
                !result.alternativeAnswer && (
                  <p className="mt-2.5 text-xs text-[#00D5F2]/90">
                    Dikoreksi otomatis oleh DeepSeek V4.1 Flash (jawaban kilat awal: &ldquo;{result.previousFastAnswer}&rdquo;)
                  </p>
                )}
            </>
          )}

          {result.webSearchResults && result.webSearchResults.length > 0 && (
            <div
              id="answer-grounding-sources"
              className="mt-3 pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#929CAA]"
            >
              <span className="font-semibold text-[#16D99A]">
                {result.searchEngineUsed === 'WIKIPEDIA'
                  ? 'Referensi Wikipedia:'
                  : result.searchEngineUsed === 'GOOGLE_SEARCH'
                  ? 'Referensi Google Search:'
                  : 'Referensi Web:'}
              </span>
              {result.webSearchResults.slice(0, 2).map((src, idx) => (
                <a
                  key={`${src.url}-${idx}`}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#00D5F2] hover:underline truncate max-w-[260px]"
                  title={src.content}
                >
                  <span className="truncate">{src.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Section: Subtle Tag/Report Controls + Answer Performance Bar */}
      <div className="space-y-3">
        {/* Hairline divider + subtle question context & feedback controls */}
        <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#929CAA] truncate max-w-[320px] sm:max-w-[380px]" title={result.question}>
            {result.question}
          </span>

          <div className="flex items-center gap-1.5 flex-wrap">
            {onToggleTag && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleTag(result.id, 'favorite')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                    result.tag === 'favorite'
                      ? 'bg-amber-400/20 text-amber-300 border-amber-400/50 font-medium'
                      : 'bg-transparent text-[#929CAA] hover:text-[#F5F7FA] border-white/[0.08]'
                  }`}
                >
                  <Star className={`w-3 h-3 ${result.tag === 'favorite' ? 'fill-current' : ''}`} />
                  <span>Favorit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTag(result.id, 'passed')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                    result.tag === 'passed'
                      ? 'bg-[#16D99A]/15 text-[#16D99A] border-[#16D99A]/40 font-medium'
                      : 'bg-transparent text-[#929CAA] hover:text-[#F5F7FA] border-white/[0.08]'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Lolos</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTag(result.id, 'review')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                    result.tag === 'review'
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/40 font-medium'
                      : 'bg-transparent text-[#929CAA] hover:text-[#F5F7FA] border-white/[0.08]'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" />
                  <span>Review</span>
                </button>
              </>
            )}

            <button
              id="btn-report-wrong-answer"
              type="button"
              onClick={handleReportWrong}
              disabled={reportingError}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                errorReported
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 font-medium'
                  : 'bg-transparent hover:bg-rose-500/10 text-[#929CAA] hover:text-rose-300 border-white/[0.08] hover:border-rose-500/30'
              }`}
              title="Laporkan jawaban salah & isi jawaban benar (opsional)"
            >
              <span>{errorReported ? 'Tercatat Salah' : reportingError ? 'Mencatat...' : 'Jawaban Salah'}</span>
            </button>

            <button
              id="btn-copy-chat-report"
              type="button"
              onClick={() => void handleCopyChatReport()}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                chatReportCopied
                  ? 'bg-[#16D99A]/15 text-[#16D99A] border-[#16D99A]/40'
                  : 'bg-[#0B1722] hover:bg-[#00D5F2]/15 text-[#00D5F2] border-[#00D5F2]/35'
              }`}
              title="Salin detail soal & jawaban AI ini lalu Paste (Ctrl+V) ke chat untuk diperbaiki"
            >
              {chatReportCopied ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Tersalin! Paste ke Chat</span>
                </>
              ) : (
                <>
                  <MessageSquareWarning className="w-3 h-3" />
                  <span>Salin Masalah ke Chat</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Optional quick correction input when marked wrong */}
        {showCorrectionBox && (
          <form
            id="wrong-answer-correction-box"
            onSubmit={handleSaveCorrectionAndCopy}
            className="rounded-xl bg-[#0B0F16] border border-rose-500/25 p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs"
          >
            <input
              id="input-expected-answer"
              type="text"
              value={expectedAnswerInput}
              onChange={(e) => {
                setExpectedAnswerInput(e.target.value);
                if (correctionSaved) setCorrectionSaved(false);
              }}
              placeholder="Jawaban yang seharusnya (opsional)..."
              className="flex-1 rounded-lg bg-[#111720] border border-white/[0.08] focus:border-[#00D5F2] px-2.5 py-1.5 text-xs text-[#F5F7FA] placeholder:text-[#929CAA]/60 focus:outline-none"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                id="btn-save-correction-copy"
                type="submit"
                disabled={savingCorrection}
                className="px-2.5 py-1.5 rounded-lg bg-[#00D5F2] hover:bg-[#22E0FB] text-[#080B10] font-semibold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingCorrection
                  ? 'Menyimpan...'
                  : correctionSaved
                  ? 'Tersimpan & Tersalin'
                  : expectedAnswerInput.trim()
                  ? 'Simpan & Salin ke Chat'
                  : 'Salin ke Chat'}
              </button>
              <button
                type="button"
                onClick={() => setShowCorrectionBox(false)}
                className="px-2 py-1.5 rounded-lg bg-[#161D27] border border-white/[0.08] text-[11px] text-[#929CAA] hover:text-[#F5F7FA] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </form>
        )}

        {/* Single Compact Answer Performance Bar */}
        <div
          id="answer-response-timer"
          className="rounded-[14px] bg-[#161D27] border border-white/[0.07] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm font-mono tabular-nums"
        >
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[#F5F7FA]">
            <span
              id="engine-badge"
              className="inline-flex items-center gap-1.5 font-semibold tracking-tight"
              title={result.modelUsed || engineLabel}
            >
              <Zap className="w-3.5 h-3.5 text-[#00D5F2] fill-[#00D5F2]" />
              <span>{engineLabel}</span>
            </span>

            <span className="h-3.5 w-px bg-white/[0.1]" aria-hidden="true" />

            <span
              id="answer-response-seconds"
              className="inline-flex items-center gap-1.5 text-[#F5F7FA]"
              title={`Total: ${Math.round(totalMs)} ms${
                typeof result.providerLatencyMs === 'number'
                  ? ` · Provider: ${Math.round(result.providerLatencyMs)} ms`
                  : ''
              }${
                typeof result.searchLatencyMs === 'number' && result.searchLatencyMs > 0
                  ? ` · Search: ${Math.round(result.searchLatencyMs)} ms`
                  : ''
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[#929CAA]" />
              <span>{formatPerformanceSeconds(totalMs)}</span>
            </span>

            <span className="h-3.5 w-px bg-white/[0.1]" aria-hidden="true" />

            <span
              id="answer-token-usage"
              className={`inline-flex items-center gap-1.5 ${
                tokenSummary === 'Token tidak tersedia' ? 'text-[#929CAA]' : 'text-[#F5F7FA]'
              }`}
              title={
                typeof result.totalTokens === 'number'
                  ? `Total tokens: ${result.totalTokens}`
                  : 'Penggunaan token untuk request ini'
              }
            >
              <Layers className="w-3.5 h-3.5 text-[#00D5F2]" />
              <span>{tokenSummary}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {result.verificationStatus === 'VERIFYING' && (
              <span
                id="answer-verify-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#00D5F2]/10 border border-[#00D5F2]/30 text-[10px] font-semibold text-[#00D5F2]"
                title="Sedang memverifikasi konsensus Groq vs DeepSeek V4.1 Flash di latar belakang"
              >
                <Loader2 className="w-3 h-3 animate-spin" />
                CEK KONSENSUS
              </span>
            )}
            {(result.consensusStatus === 'AGREED' ||
              (result.verificationStatus === 'VERIFIED' && !result.consensusStatus)) && (
              <span
                id="answer-verify-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#16D99A]/10 border border-[#16D99A]/30 text-[10px] font-semibold text-[#16D99A]"
                title="Groq dan DeepSeek V4.1 Flash sepakat dengan jawaban yang sama"
              >
                <Check className="w-3 h-3" />
                KONSENSUS 2 AI
              </span>
            )}
            {result.consensusStatus === 'TIE_BROKEN' && (
              <span
                id="answer-verify-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#00D5F2]/15 border border-[#00D5F2]/40 text-[10px] font-semibold text-[#00D5F2]"
                title="Perbedaan 2 AI diputuskan oleh Juri ke-3 (Gemini Flash) dengan skor 2-vs-1"
              >
                <Scale className="w-3 h-3" />
                JURI 2-vs-1
              </span>
            )}
            {result.consensusStatus === 'SPLIT' && (
              <span
                id="answer-verify-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-[10px] font-semibold text-amber-300"
                title="Kedua AI memiliki jawaban berbeda; lihat kandidat alternatif di atas"
              >
                <AlertTriangle className="w-3 h-3" />
                BEDA PENDAPAT
              </span>
            )}
            {result.verificationStatus === 'CORRECTED' && !result.consensusStatus && (
              <span
                id="answer-verify-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#00D5F2]/15 border border-[#00D5F2]/40 text-[10px] font-semibold text-[#00D5F2]"
                title="Jawaban otomatis diperbaiki oleh DeepSeek V4.1 Flash"
              >
                <Zap className="w-3 h-3" />
                DIKOREKSI
              </span>
            )}
            {result.searchEngineUsed === 'WIKIPEDIA' && (
              <span className="px-2 py-0.5 rounded-md bg-[#16D99A]/10 border border-[#16D99A]/30 text-[10px] font-semibold text-[#16D99A]">
                WIKIPEDIA
              </span>
            )}
            {result.fallbackUsed && (
              <span className="px-2 py-0.5 rounded-md bg-amber-500/12 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                FALLBACK
              </span>
            )}
            <span
              id="answer-connection-pill"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                isCachedSource
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-[#0E2424] border-[#16D99A]/30 text-[#16D99A]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isCachedSource ? 'bg-amber-400' : 'bg-[#16D99A]'
                }`}
              />
              <span>{isCachedSource ? 'CACHE' : sourceLabel === 'API' ? 'LIVE API' : sourceLabel}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
