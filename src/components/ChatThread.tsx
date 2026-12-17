import React, { useState, useEffect, useRef } from 'react';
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
  Trophy,
  History,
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
import { AI_SPECIALIZED_PRESETS } from '../constants/modePresets';

interface ChatThreadProps {
  messages: QuizResult[];
  mode: QuizMode;
  onSelectMode: (mode: QuizMode) => void;
  onUseSampleQuestion: (sample: string) => void;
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
  if (
    typeof result.tokenBreakdown?.bangunWebTokens === 'number' &&
    result.tokenBreakdown.bangunWebTokens > 0
  ) {
    titleParts.push(`BangunWeb: ${result.tokenBreakdown.bangunWebTokens} tok`);
  }
  if (
    typeof result.tokenBreakdown?.groqTokens === 'number' &&
    result.tokenBreakdown.groqTokens > 0
  ) {
    titleParts.push(`Groq: ${result.tokenBreakdown.groqTokens} tok`);
  }

  return {
    label: parts.join(' · '),
    title: titleParts.length > 0 ? titleParts.join(' | ') : undefined,
  };
}

interface RoundCardProps {
  result: QuizResult;
  roundNumber: number;
  isLatest: boolean;
  clipboardStatus: ClipboardOutputStatus;
  discordCopyFormat: DiscordCopyFormat;
  onToggleTag: (id: string, tag: 'favorite' | 'passed' | 'review') => void;
  onSelectDuelCandidate: (resultId: string, candidate: DuelCandidate) => void;
  onErrorReported: () => void;
}

const RoundCard: React.FC<RoundCardProps> = ({
  result,
  roundNumber,
  isLatest,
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

  useEffect(() => {
    if (isLatest && clipboardStatus === 'COPIED') {
      setCopied(true);
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [isLatest, clipboardStatus, result.id]);

  const handleCopy = async () => {
    if (!result.answer) return;
    const validated = validateFinalOutput(result.answer, result.category);
    if (!validated.isValid) return;

    const formatted = formatAnswerForDiscord(validated.sanitizedAnswer, discordCopyFormat, result.category);
    const success = await safeCopyToClipboard(formatted);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSpeak = () => {
    if (!result.answer) return;
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakText(result.answer, () => setIsSpeaking(false));
  };

  const handleReportWrong = async () => {
    if (reportingError) return;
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
      onErrorReported();
    } catch (err) {
      console.error('Failed to report wrong answer:', err);
    } finally {
      setReportingError(false);
    }
  };

  const handleCopyChatReport = async (overrideExpected?: string) => {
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
    if (savingCorrection) return;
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
      onErrorReported();
      await handleCopyChatReport(cleanExpected);
    } finally {
      setSavingCorrection(false);
    }
  };

  const totalMs = result.totalLatencyMs ?? result.latencyMs;
  const isDeepSeek = result.engine === 'DEEPSEEK';
  const engineLabel = isDeepSeek
    ? result.providerDisplay || 'DEEPSEEK V4 FLASH'
    : getProviderDisplayName(result.engine);
  const sourceLabel = getExecutionSourceLabel(result.engine, result.cached, result.liveApi);
  const tokenSummary = formatTokenUsage(result);
  const hasDistinctExplanation =
    Boolean(result.explanation && result.explanation.trim().length > 0) &&
    result.explanation!.trim().toLowerCase() !== (result.answer || '').trim().toLowerCase();

  const clientTrap = detectTrapQuestion(result.question);
  const serverWarning = isTrapWarningRelevant(result.question, result.trapWarning)
    ? result.trapWarning
    : undefined;
  const clientWarning =
    clientTrap.isTrap &&
    isTrapWarningRelevant(
      result.question,
      `${clientTrap.warningTitle || ''}: ${clientTrap.warningDetail || ''}`
    )
      ? clientTrap
      : null;
  const isTrap = Boolean(serverWarning) || Boolean(clientWarning);
  const isFastTypingChallenge =
    result.category === 'CHALLENGE KETIK CEPAT' || result.category === 'TEBAK KATA TERBALIK';

  const consensusNote =
    result.verificationStatus === 'VERIFYING'
      ? 'Mengecek konsensus...'
      : result.consensusStatus === 'AGREED' ||
        (result.verificationStatus === 'VERIFIED' && !result.consensusStatus)
      ? 'Konsensus 2 AI'
      : result.consensusStatus === 'TIE_BROKEN'
      ? `Juri 2-vs-1 (${result.judgeProvider || 'Ke-3'})`
      : result.consensusStatus === 'SPLIT'
      ? '2 AI berbeda'
      : result.verificationStatus === 'CORRECTED'
      ? 'Dikoreksi DeepSeek'
      : null;

  const formattedRound = String(roundNumber).padStart(2, '0');

  return (
    <article
      id={isLatest ? 'answer-result-card' : undefined}
      className={
        isLatest
          ? 'rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-xl shadow-black/25 overflow-hidden'
          : 'rounded-xl bg-[var(--surface)]/75 hover:bg-[var(--surface)] border border-[var(--border)]/80 transition-colors overflow-hidden'
      }
    >
      {/* Question Header Strip (Full-width Arena Round Header) */}
      <div
        className={
          isLatest
            ? 'px-4 sm:px-5 py-3 bg-[var(--surface-2)]/70 border-b border-[var(--border)] flex flex-col gap-2'
            : 'px-4 py-2.5 bg-[var(--surface-2)]/40 border-b border-[var(--border)]/70 flex flex-col gap-2'
        }
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <span
              className={`font-mono text-xs font-bold tabular-nums px-2 py-0.5 rounded-lg shrink-0 mt-0.5 ${
                isLatest
                  ? 'bg-[var(--gold)]/15 text-[var(--gold)] border border-[var(--gold)]/30'
                  : 'bg-[var(--surface-3)] text-[var(--muted-2)] border border-[var(--border)]'
              }`}
            >
              #{formattedRound}
            </span>
            <p
              className={`whitespace-pre-wrap break-words min-w-0 leading-relaxed ${
                isLatest ? 'text-sm text-[var(--text)] font-medium' : 'text-xs sm:text-[13px] text-[var(--text-2)]'
              }`}
            >
              {result.question}
            </p>
          </div>

          <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--muted)] pt-0.5">
            {formatPerformanceSeconds(totalMs)}
          </span>
        </div>

        {result.imagePreview && (
          <div className="pl-9">
            <img
              src={result.imagePreview}
              alt="Gambar soal"
              className="max-h-44 rounded-xl object-contain border border-[var(--border)] bg-[var(--bg)]"
            />
          </div>
        )}
      </div>

      {/* Main Answer Stage */}
      <div className={isLatest ? 'p-4 sm:p-6 space-y-4' : 'p-4 space-y-3'}>
        {/* Contextual Alerts */}
        {isFastTypingChallenge && (
          <div
            id={isLatest ? 'chat-challenge-alert' : undefined}
            className="px-3.5 py-2 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/25 flex items-center gap-2 text-xs text-[var(--text)]"
          >
            <Zap className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            <span>Tantangan ketik cepat terdeteksi — siap disalin.</span>
          </div>
        )}

        {isTrap && (
          <div
            id={isLatest ? 'trap-question-alert' : undefined}
            className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200"
          >
            <ShieldAlert className="w-4 h-4 text-[var(--gold)] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-amber-300">
                {serverWarning?.split(':')[0] || clientWarning?.warningTitle || 'Soal Jebakan Terdeteksi'}:
              </span>{' '}
              <span>
                {serverWarning?.split(':').slice(1).join(':').trim() ||
                  clientWarning?.warningDetail ||
                  'Premis pertanyaan diperiksa untuk menghindari jebakan.'}
              </span>
            </div>
          </div>
        )}

        {/* Spotlight Answer Box + Primary Copy CTA */}
        <div
          className={
            isLatest
              ? 'rounded-xl bg-[var(--surface-2)]/80 border border-[var(--accent)]/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4'
              : 'flex flex-col sm:flex-row sm:items-center justify-between gap-3'
          }
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            {isLatest && (
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                <Trophy className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" />
                <span>Jawaban Spotlight</span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">·</span>
                <span className="text-[var(--muted-2)] font-mono">{result.category}</span>
              </div>
            )}

            <div
              id={isLatest ? 'main-answer-text' : undefined}
              aria-live={isLatest ? 'polite' : undefined}
              aria-atomic={isLatest ? true : undefined}
              className={
                isLatest
                  ? 'text-[32px] sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-[var(--text-strong)] break-words'
                  : 'text-xl sm:text-2xl font-bold tracking-tight leading-[1.2] text-[var(--text)] break-words'
              }
            >
              {result.answer && result.answer.trim().length > 0 ? (
                result.answer
              ) : (
                <span className="inline-flex items-center gap-2 text-amber-300 text-xl sm:text-2xl font-bold">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  Tidak Dapat Dipastikan
                </span>
              )}
            </div>
          </div>

          {isLatest && result.answer && result.answer.trim().length > 0 && (
            <button
              id="btn-copy-answer"
              type="button"
              onClick={handleCopy}
              className={`shrink-0 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap ${
                copied
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-sm shadow-black/30'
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
          )}
        </div>

        {/* Optional Concise Explanation */}
        {hasDistinctExplanation && (
          <p className="text-[13px] text-[var(--muted-2)] leading-relaxed max-w-2xl">
            {result.explanation}
          </p>
        )}

        {/* Duel 2 AI Comparison Cards */}
        {result.duelCandidates && result.duelCandidates.length >= 2 ? (
          <div
            id={isLatest ? 'duel-comparison-panel' : undefined}
            className="pt-1 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  result.consensusStatus === 'AGREED'
                    ? 'text-[var(--accent-text)]'
                    : result.consensusStatus === 'TIE_BROKEN'
                    ? 'text-[var(--text)]'
                    : 'text-amber-300'
                }`}
              >
                <Scale className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {result.consensusStatus === 'AGREED'
                    ? '2 AI Sepakat · Jawaban sudah disalin otomatis'
                    : result.consensusStatus === 'TIE_BROKEN'
                    ? `Beda Pendapat · Juri ${result.judgeProvider || 'Ke-3'} memilih opsi di bawah`
                    : '2 AI Beda Pendapat — Pilih 1 kandidat untuk langsung disalin'}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {result.duelCandidates.map((cand) => {
                const isSelected = result.selectedDuelCandidateId === cand.id;
                const candLatencySec = (Math.max(0, cand.latencyMs) / 1000).toFixed(2);
                return (
                  <button
                    key={cand.id}
                    id={isLatest ? `duel-candidate-${cand.id}` : undefined}
                    type="button"
                    onClick={() => onSelectDuelCandidate(result.id, cand)}
                    className={`text-left rounded-xl p-3 border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-[var(--surface-2)] border-[var(--accent)]'
                        : 'bg-[var(--surface-2)]/70 border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-[var(--muted)]">
                      <span className="font-semibold text-[var(--text)] truncate">
                        {cand.providerDisplay}
                        {cand.isJudgeWinner && (
                          <span className="text-[var(--gold)] font-sans font-semibold"> · Pilihan Juri</span>
                        )}
                      </span>
                      <span className="shrink-0">{candLatencySec}s</span>
                    </div>

                    <div className="text-base font-bold text-[var(--text-strong)] break-words leading-snug">
                      {cand.answer}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)] text-xs">
                      <span className="text-[var(--muted)] truncate">
                        {cand.agreed ? 'Kompak sama' : `Kandidat ${cand.id}`}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium whitespace-nowrap ${
                          isSelected && isLatest && clipboardStatus === 'COPIED'
                            ? 'text-[var(--accent-text)]'
                            : 'text-[var(--text)]'
                        }`}
                      >
                        {isSelected && isLatest && clipboardStatus === 'COPIED' ? (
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
                id={isLatest ? 'consensus-comparison-strip' : undefined}
                className="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                  <span>
                    Kandidat lain ({result.alternativeProvider || 'AI'}):{' '}
                    <strong className="text-[var(--text)]">{result.alternativeAnswer}</strong>
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  {result.judgeProvider && (
                    <span className="text-[var(--gold)] font-medium">Juri: {result.judgeProvider}</span>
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
                    className="inline-flex items-center gap-1 min-h-[44px] px-3 py-2 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Salin Alternatif</span>
                  </button>
                </div>
              </div>
            )}

            {result.verificationStatus === 'CORRECTED' &&
              result.previousFastAnswer &&
              !result.alternativeAnswer && (
                <p className="text-xs text-[var(--accent-text)]">
                  Dikoreksi otomatis oleh DeepSeek V4 Flash (jawaban awal: &ldquo;{result.previousFastAnswer}&rdquo;)
                </p>
              )}
          </>
        )}

        {/* Grounding Sources */}
        {result.webSearchResults && result.webSearchResults.length > 0 && (
          <div
            id={isLatest ? 'answer-grounding-sources' : undefined}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]"
          >
            <span className="font-medium text-[var(--muted-2)]">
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
                className="inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline truncate max-w-[260px]"
                title={src.content}
              >
                <span className="truncate">{src.title}</span>
                <ExternalLink className="w-3 h-3 shrink-0 text-[var(--muted)]" />
              </a>
            ))}
          </div>
        )}

        {/* Action Bar */}
        <div className="answer-action-row pt-1 border-t border-[var(--border)]/70 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
          <div className="flex flex-wrap items-center gap-1">
            {(!isLatest || !result.answer || result.answer.trim().length === 0) && (
              <button
                id={isLatest ? 'btn-copy-answer' : undefined}
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 min-h-[44px] min-w-[44px] justify-center rounded-lg hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)] transition-colors cursor-pointer"
                title="Salin jawaban"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    <span className="text-[var(--accent-text)]">Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            )}

            <button
              id={isLatest ? 'btn-speak-answer' : undefined}
              type="button"
              onClick={handleSpeak}
              className={`inline-flex items-center gap-1.5 px-2.5 min-h-[44px] min-w-[44px] justify-center rounded-lg transition-colors cursor-pointer ${
                isSpeaking
                  ? 'bg-[var(--accent)] text-white font-medium'
                  : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)]'
              }`}
              title={isSpeaking ? 'Hentikan suara' : 'Bacakan jawaban'}
            >
              {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{isSpeaking ? 'Stop' : 'Suara'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleTag(result.id, 'favorite')}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[44px] min-w-[44px] justify-center rounded-lg transition-colors cursor-pointer ${
                result.tag === 'favorite'
                  ? 'bg-[var(--gold)]/15 text-[var(--gold)]'
                  : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)]'
              }`}
              title="Tandai Favorit"
            >
              <Star className={`w-3.5 h-3.5 ${result.tag === 'favorite' ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">Favorit</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleTag(result.id, 'passed')}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[44px] min-w-[44px] justify-center rounded-lg transition-colors cursor-pointer ${
                result.tag === 'passed'
                  ? 'bg-[var(--accent)]/15 text-[var(--accent-text)]'
                  : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)]'
              }`}
              title="Tandai Lolos"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lolos</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleTag(result.id, 'review')}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[44px] min-w-[44px] justify-center rounded-lg transition-colors cursor-pointer ${
                result.tag === 'review'
                  ? 'bg-rose-500/15 text-rose-300'
                  : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)]'
              }`}
              title="Tandai Review"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Review</span>
            </button>

            <button
              id={isLatest ? 'btn-report-wrong-answer' : undefined}
              type="button"
              onClick={handleReportWrong}
              disabled={reportingError}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[44px] min-w-[44px] justify-center rounded-lg transition-colors cursor-pointer ${
                errorReported
                  ? 'bg-rose-500/15 text-rose-300'
                  : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-rose-300'
              }`}
              title="Laporkan jawaban salah & isi jawaban benar"
            >
              <span>{errorReported ? 'Tercatat Salah' : reportingError ? 'Mencatat...' : 'Salah?'}</span>
            </button>

            <button
              id={isLatest ? 'btn-copy-chat-report' : undefined}
              type="button"
              onClick={() => void handleCopyChatReport()}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[44px] min-w-[44px] justify-center rounded-lg transition-colors cursor-pointer ${
                chatReportCopied
                  ? 'text-[var(--accent-text)]'
                  : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)]'
              }`}
              title="Salin detail soal & jawaban ini ke clipboard"
            >
              {chatReportCopied ? <Check className="w-3.5 h-3.5" /> : <MessageSquareWarning className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{chatReportCopied ? 'Tersalin' : 'Salin Laporan'}</span>
            </button>
          </div>
        </div>

        {/* Optional Quick Correction Form */}
        {showCorrectionBox && (
          <form
            id={isLatest ? 'wrong-answer-correction-box' : undefined}
            onSubmit={handleSaveCorrectionAndCopy}
            className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs"
          >
            <input
              id={isLatest ? 'input-expected-answer' : undefined}
              type="text"
              value={expectedAnswerInput}
              onChange={(e) => {
                setExpectedAnswerInput(e.target.value);
                if (correctionSaved) setCorrectionSaved(false);
              }}
              placeholder="Jawaban yang seharusnya (opsional)..."
              className="flex-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] px-2.5 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                id={isLatest ? 'btn-save-correction-copy' : undefined}
                type="submit"
                disabled={savingCorrection}
                className="min-h-[44px] px-3 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingCorrection
                  ? 'Menyimpan...'
                  : correctionSaved
                  ? 'Tersimpan'
                  : expectedAnswerInput.trim()
                  ? 'Simpan Koreksi (0ms)'
                  : 'Salin ke Chat'}
              </button>
              <button
                type="button"
                onClick={() => setShowCorrectionBox(false)}
                className="min-h-[44px] px-3 py-2 rounded-lg hover:bg-[var(--surface-3)] text-xs text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </form>
        )}

        {/* Quiet Zero-Pill Inline Metadata Line */}
        <div
          id={isLatest ? 'answer-response-timer' : undefined}
          className="text-[12px] font-mono tabular-nums text-[var(--muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5"
        >
          <span id={isLatest ? 'engine-badge' : undefined} title={result.modelUsed || engineLabel}>
            {engineLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span
            id={isLatest ? 'answer-response-seconds' : undefined}
            title={`Total ${Math.round(totalMs)} ms`}
          >
            {formatPerformanceSeconds(totalMs)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{result.category}</span>
          {tokenSummary && (
            <>
              <span aria-hidden="true">·</span>
              <span
                id={isLatest ? 'answer-token-usage' : undefined}
                title={tokenSummary.title}
              >
                {tokenSummary.label}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className={result.cached ? 'text-[var(--gold)]' : 'text-[var(--text-2)]'}>
            {result.cached ? 'CACHE' : sourceLabel === 'API' ? 'LIVE API' : sourceLabel}
          </span>
          {result.fallbackUsed && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300">FALLBACK</span>
            </>
          )}
          {consensusNote && (
            <>
              <span aria-hidden="true">·</span>
              <span className={result.verificationStatus === 'VERIFYING' ? 'text-[var(--text)]' : 'text-[var(--accent-text)]'}>
                {consensusNote}
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
};

export const ChatThread: React.FC<ChatThreadProps> = ({
  messages,
  mode,
  onSelectMode,
  onUseSampleQuestion,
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
  const topAnchorRef = useRef<HTMLDivElement>(null);
  const [errorCopied, setErrorCopied] = useState(false);

  const hasErrorState = Boolean(
    quotaError ||
      (requestTiming &&
        (requestTiming.status === 'ERROR' ||
          requestTiming.status === 'TIMEOUT' ||
          requestTiming.status === 'CANCELLED'))
  );

  useEffect(() => {
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [messages.length, isLoading, quotaError?.message, requestTiming?.status]);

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

  // EMPTY / ARENA START DECK STATE
  if (messages.length === 0 && !isLoading && !hasErrorState) {
    const samples = WELCOME_SAMPLES[mode] || WELCOME_SAMPLES.AUTO;
    return (
      <div
        id="answer-result-empty"
        className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-3 pb-6"
      >
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col items-center text-center border-b border-[var(--border)] pb-3.5">
            <div className="flex justify-center mb-2">
              <img
                id="brand-logo-mysugarbloom"
                src="/images/my-sugarbloom.png"
                alt="My Sugarbloom"
                width={200}
                height={133}
                loading="eager"
                decoding="async"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fallbackApplied !== '1') {
                    img.dataset.fallbackApplied = '1';
                    img.src = '/assets/aistudio/image_8c1a78d7.png';
                  }
                }}
                className="w-[155px] sm:w-[180px] md:w-[200px] max-w-[220px] h-auto object-contain select-none"
              />
            </div>

            <div className="space-y-1 max-w-lg mx-auto">
              <div className="inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>{deepSeekOnlyMode ? 'Mode Pengujian Langsung' : 'Meja Arena Cerdas Cermat'}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-strong)]">
                {deepSeekOnlyMode ? 'DeepSeek V4 Flash Siap' : 'Mau jawab soal apa hari ini?'}
              </h1>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                {deepSeekOnlyMode
                  ? 'Semua soal dikirim langsung ke API DeepSeek tanpa cache.'
                  : 'Tempel soal Discord dengan Ctrl+V, tekan / untuk ketik, atau Alt+M untuk Mode Mini.'}
              </p>
            </div>
          </div>

          {/* 3 Specialized Preset Cards */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Preset Kategori Khusus
            </div>
            <div id="ai-preset-buttons-strip" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
                    className={`flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer min-w-0 ${
                      isActive
                        ? 'bg-[var(--accent)]/15 text-[var(--text-strong)] border-[var(--accent)]'
                        : 'bg-[var(--surface-2)]/70 hover:bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text)]'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                        isActive
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : 'bg-[var(--surface)] text-[var(--gold)] border-[var(--border)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{preset.label}</div>
                      <div className="text-xs text-[var(--muted)] truncate">{preset.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clickable Sample Questions (Numbered Grid) */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Uji Cepat Contoh Soal ({mode})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
              {samples.slice(0, 4).map((sample, idx) => (
                <button
                  key={idx}
                  id={`sample-question-${idx}`}
                  type="button"
                  onClick={() => onUseSampleQuestion(sample)}
                  className="flex items-start gap-2.5 min-h-[44px] p-2.5 sm:p-3 rounded-xl bg-[var(--surface-2)]/60 hover:bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)]/50 text-xs sm:text-[13px] text-[var(--text-2)] hover:text-[var(--text-strong)] transition-colors cursor-pointer leading-snug text-left min-w-0"
                >
                  <span className="font-mono text-xs font-bold text-[var(--gold)] tabular-nums shrink-0 mt-0.5">
                    0{idx + 1}
                  </span>
                  <span className="line-clamp-2 min-w-0">{sample}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const latestResult =
    !isLoading && !hasErrorState && messages.length > 0 ? messages[messages.length - 1] : null;
  const previousResults = (
    isLoading || hasErrorState ? [...messages] : messages.slice(0, -1)
  )
    .map((item, idx) => ({ item, roundNumber: idx + 1 }))
    .reverse();

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-6">
      <div ref={topAnchorRef} />

      {/* 1. PENDING / STREAMING SPOTLIGHT CARD */}
      {isLoading && (
        <section
          id="answer-result-loading"
          className="rounded-2xl bg-[var(--surface)] border border-[var(--accent)]/40 shadow-xl shadow-black/25 overflow-hidden"
        >
          {requestTiming?.question && (
            <div className="px-4 sm:px-5 py-3 bg-[var(--surface-2)]/70 border-b border-[var(--border)] flex items-start gap-2.5">
              <span className="font-mono text-xs font-bold tabular-nums px-2 py-0.5 rounded-lg bg-[var(--accent)]/15 text-[var(--accent-text)] border border-[var(--accent)]/30 shrink-0 mt-0.5">
                LIVE
              </span>
              <p className="text-sm text-[var(--text)] font-medium whitespace-pre-wrap break-words leading-relaxed min-w-0">
                {requestTiming.question}
              </p>
            </div>
          )}

          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center shrink-0 mt-0.5">
                <Loader2 className="w-4 h-4 text-[var(--accent-text)] animate-spin" />
              </div>

              <div className="flex-1 min-w-0 space-y-3">
                {streamingPreview?.answer ? (
                  <div
                    id="streaming-live-answer"
                    className="text-[32px] sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-[var(--text-strong)] break-words"
                  >
                    {streamingPreview.answer}
                    {!streamingPreview.complete && (
                      <span className="inline-block w-1.5 h-7 ml-1.5 align-middle bg-[var(--accent)] rounded-full" />
                    )}
                  </div>
                ) : (
                  <div className="text-base sm:text-lg font-semibold text-[var(--text)]">
                    {deepSeekOnlyMode
                      ? 'Menunggu DeepSeek V4 Flash...'
                      : requestTiming?.duelMode
                      ? 'Mengadu Groq vs DeepSeek...'
                      : 'Mencari jawaban tercepat...'}
                  </div>
                )}

                <div
                  id="answer-response-timer"
                  className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-[var(--muted)]"
                >
                  <span>
                    {streamingPreview?.providerDisplay ||
                      streamingPreview?.engine ||
                      (deepSeekOnlyMode
                        ? 'DEEPSEEK V4 FLASH'
                        : requestTiming?.duelMode
                        ? 'GROQ vs DEEPSEEK'
                        : 'MULTI-ENGINE')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span id="live-timer-counter" className="inline-flex items-center gap-1 text-[var(--gold)] font-semibold">
                    <Clock className="w-3 h-3" />
                    {formatPerformanceSeconds(liveElapsedMs)}
                  </span>
                  <button
                    id="btn-cancel-request"
                    type="button"
                    onClick={onCancelRequest}
                    className="ml-1 inline-flex items-center min-h-[44px] px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 font-sans text-xs font-medium text-rose-300 transition-colors cursor-pointer"
                  >
                    Batalkan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. QUOTA EXHAUSTED SPOTLIGHT */}
      {!isLoading && quotaError && (
        <section
          id="answer-result-quota-error"
          className="rounded-2xl bg-[var(--surface)] border border-amber-500/35 overflow-hidden"
        >
          {requestTiming?.question && (
            <div className="px-4 sm:px-5 py-3 bg-[var(--surface-2)]/70 border-b border-[var(--border)] text-sm text-[var(--text)]">
              {requestTiming.question}
            </div>
          )}

          <div className="p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>

            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="text-base font-bold text-[var(--text-strong)]">{quotaError.message}</div>
              <p className="text-xs text-[var(--muted-2)] leading-relaxed">{quotaError.detail}</p>
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-[var(--muted)]">
                <span>
                  HTTP 429 · {formatPerformanceSeconds(requestTiming?.totalLatencyMs ?? liveElapsedMs)}
                </span>
                <button
                  id="btn-copy-error-to-chat"
                  type="button"
                  onClick={() => void handleCopyErrorReport('QUOTA')}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] font-sans text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  {errorCopied ? <Check className="w-3 h-3 text-[var(--accent)]" /> : <Copy className="w-3 h-3" />}
                  <span>{errorCopied ? 'Tersalin ke Chat' : 'Salin Error ke Chat'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. ERROR / TIMEOUT / CANCELLED SPOTLIGHT */}
      {!isLoading &&
        !quotaError &&
        requestTiming &&
        (requestTiming.status === 'ERROR' ||
          requestTiming.status === 'TIMEOUT' ||
          requestTiming.status === 'CANCELLED') && (
          <section
            id="answer-result-request-status"
            className={`rounded-2xl bg-[var(--surface)] border overflow-hidden ${
              requestTiming.status === 'CANCELLED' ? 'border-[var(--border)]' : 'border-rose-500/35'
            }`}
          >
            {requestTiming.question && (
              <div className="px-4 sm:px-5 py-3 bg-[var(--surface-2)]/70 border-b border-[var(--border)] text-sm text-[var(--text)]">
                {requestTiming.question}
              </div>
            )}

            <div className="p-4 sm:p-5 flex items-start gap-3.5">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  requestTiming.status === 'CANCELLED'
                    ? 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted)]'
                    : 'bg-rose-500/15 border-rose-500/35 text-rose-400'
                }`}
              >
                {requestTiming.status === 'CANCELLED' ? (
                  <XCircle className="w-4 h-4" />
                ) : (
                  <AlertTriangle className="w-4 h-4" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="text-base font-bold text-[var(--text-strong)]">
                  {requestTiming.status === 'CANCELLED'
                    ? 'Permintaan Dibatalkan'
                    : requestTiming.status === 'TIMEOUT'
                    ? 'Waktu Respons Habis'
                    : 'Permintaan Gagal Diproses'}
                </div>
                {requestTiming.errorMessage && (
                  <p className="text-xs text-[var(--muted-2)] leading-relaxed">{requestTiming.errorMessage}</p>
                )}
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-[var(--muted)]">
                  <span>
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
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] font-sans text-xs font-medium text-[var(--text)] cursor-pointer"
                    >
                      {errorCopied ? <Check className="w-3 h-3 text-[var(--accent)]" /> : <Copy className="w-3 h-3" />}
                      <span>{errorCopied ? 'Tersalin ke Chat' : 'Salin Error ke Chat'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

      {/* 4. LATEST SPOTLIGHT ANSWER CARD */}
      {latestResult && (
        <RoundCard
          key={latestResult.id}
          result={latestResult}
          roundNumber={messages.length}
          isLatest={true}
          clipboardStatus={clipboardStatus}
          discordCopyFormat={discordCopyFormat}
          onToggleTag={onToggleTag}
          onSelectDuelCandidate={onSelectDuelCandidate}
          onErrorReported={onErrorReported}
        />
      )}

      {/* 5. COMPACT PREVIOUS ROUND LOG */}
      {previousResults.length > 0 && (
        <section className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              <History className="w-3.5 h-3.5 text-[var(--muted-2)]" />
              <span>Riwayat Babak Sebelumnya</span>
            </div>
            <span className="text-xs font-mono tabular-nums text-[var(--muted)]">
              {previousResults.length} babak
            </span>
          </div>

          <div className="space-y-3">
            {previousResults.map(({ item, roundNumber }) => (
              <RoundCard
                key={item.id}
                result={item}
                roundNumber={roundNumber}
                isLatest={false}
                clipboardStatus={clipboardStatus}
                discordCopyFormat={discordCopyFormat}
                onToggleTag={onToggleTag}
                onSelectDuelCandidate={onSelectDuelCandidate}
                onErrorReported={onErrorReported}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
