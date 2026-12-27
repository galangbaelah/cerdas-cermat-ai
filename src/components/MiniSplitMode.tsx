import React, { useState, useRef, useEffect } from 'react';
import {
  Zap,
  Maximize2,
  Minimize2,
  ClipboardPaste,
  Send,
  Copy,
  Check,
  X,
  Loader2,
  ClipboardCheck,
  ExternalLink,
  AlertTriangle,
  Volume2,
  VolumeX,
  PictureInPicture2,
  Columns2,
  GripHorizontal,
  ScanSearch,
  Lock,
  MessageSquareWarning,
  Scale,
} from 'lucide-react';
import { QuizMode, QuizResult, ClipboardOutputStatus, RequestTimingState, QuotaErrorState, DuelCandidate } from '../types';
import { getSpecializedPreset } from '../constants/modePresets';
import { APP_VERSION } from '../constants/appVersion';
import { buildWrongAnswerChatReport, buildErrorChatReport } from '../utils/chatDiagnosticReport';
import { cleanDiscordPaste } from '../utils/discordCleaner';
import {
  safeCopyToClipboard,
  validateFinalOutput,
  DiscordCopyFormat,
  formatAnswerForDiscord,
} from '../utils/clipboardOutput';
import { speakText, stopSpeaking, soundEffects } from '../utils/audioAlerts';
import { getProviderDisplayName } from '../utils/responseTimer';

export type MiniModeVariant = 'floating' | 'pip' | 'split';

export interface PipNoticeInfo {
  reason: 'unsupported' | 'iframe_blocked' | 'denied';
  message: string;
}

interface MiniSplitModeProps {
  variant: MiniModeVariant;
  onSwitchVariant: (variant: 'floating' | 'split') => void;
  onRequestPip: () => void;
  pipNotice: PipNoticeInfo | null;
  onDismissPipNotice: () => void;
  question: string;
  setQuestion: (val: string) => void;
  mode: QuizMode;
  onSelectMode: (mode: QuizMode) => void;
  onSubmit: (overrideQuestion?: string, options?: { draft?: boolean }) => void;
  queueNotice?: React.ReactNode;
  onCancel: () => void;
  isLoading: boolean;
  liveElapsedMs: number;
  streamingPreview: {
    answer: string;
    engine?: string;
    providerDisplay?: string;
    complete?: boolean;
  } | null;
  instantPreview: {
    answer: string;
    category: string;
    cached: boolean;
  } | null;
  result: QuizResult | null;
  history: QuizResult[];
  requestTiming: RequestTimingState | null;
  quotaError: QuotaErrorState | null;
  error: string | null;
  clipboardStatus: ClipboardOutputStatus;
  autoCopy: boolean;
  onToggleAutoCopy: () => void;
  autoSubmitOnPaste: boolean;
  onToggleAutoSubmitOnPaste: () => void;
  autoFocusClipboard: boolean;
  onToggleAutoFocusClipboard: () => void;
  focusClipboardError?: string | null;
  onDismissFocusClipboardError?: () => void;
  discordCopyFormat: DiscordCopyFormat;
  onCycleDiscordCopyFormat: () => void;
  duelMode?: boolean;
  onToggleDuelMode?: () => void;
  onSelectDuelCandidate?: (resultId: string, candidate: DuelCandidate) => void;
  deepSeekOnlyMode: boolean;
  onExitMiniMode: () => void;
  onLockApp?: () => void;
}

const COMPACT_MODES: Array<{ id: QuizMode; label: string }> = [
  { id: 'AUTO', label: 'AUTO' },
  { id: 'PILIHAN GANDA', label: 'PG' },
  { id: 'MATEMATIKA', label: 'MTK' },
  { id: 'TEBAK-TEBAKAN', label: 'TEBAK' },
  { id: 'SOAL GAMBAR', label: 'GAMBAR' },
  { id: 'TEBAK LIRIK', label: 'LIRIK' },
  { id: 'TEBAK LOGO', label: 'LOGO' },
];

export const MiniSplitMode: React.FC<MiniSplitModeProps> = ({
  variant,
  onSwitchVariant,
  onRequestPip,
  pipNotice,
  onDismissPipNotice,
  question,
  setQuestion,
  mode,
  onSelectMode,
  onSubmit,
  queueNotice,
  onCancel,
  isLoading,
  liveElapsedMs,
  streamingPreview,
  instantPreview,
  result,
  history,
  requestTiming,
  quotaError,
  error,
  clipboardStatus,
  autoCopy,
  onToggleAutoCopy,
  autoSubmitOnPaste,
  onToggleAutoSubmitOnPaste,
  autoFocusClipboard,
  onToggleAutoFocusClipboard,
  focusClipboardError = null,
  onDismissFocusClipboardError,
  discordCopyFormat,
  onCycleDiscordCopyFormat,
  duelMode = false,
  onToggleDuelMode,
  onSelectDuelCandidate,
  deepSeekOnlyMode,
  onExitMiniMode,
  onLockApp,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const floatingPanelRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartRef = useRef<{ pointerX: number; pointerY: number; baseX: number; baseY: number } | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    textareaRef.current?.focus();
    return () => stopSpeaking();
  }, [variant]);

  // Reset drag offset whenever switching back to floating
  useEffect(() => {
    if (variant !== 'floating') {
      dragOffsetRef.current = { x: 0, y: 0 };
      if (floatingPanelRef.current) {
        floatingPanelRef.current.style.transform = '';
      }
    }
  }, [variant]);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (variant !== 'floating') return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button, a, input, textarea')) return;

    e.preventDefault();
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      baseX: dragOffsetRef.current.x,
      baseY: dragOffsetRef.current.y,
    };

    const onPointerMove = (moveEvt: PointerEvent) => {
      if (!dragStartRef.current || !floatingPanelRef.current) return;
      const dx = moveEvt.clientX - dragStartRef.current.pointerX;
      const dy = moveEvt.clientY - dragStartRef.current.pointerY;

      const rect = floatingPanelRef.current.getBoundingClientRect();
      const maxLeftShift = -(window.innerWidth - rect.width - 24);
      const maxTopShift = -(window.innerHeight - rect.height - 24);

      const nextX = Math.max(Math.min(0, maxLeftShift), Math.min(8, dragStartRef.current.baseX + dx));
      const nextY = Math.max(Math.min(0, maxTopShift), Math.min(8, dragStartRef.current.baseY + dy));

      dragOffsetRef.current = { x: nextX, y: nextY };
      floatingPanelRef.current.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
    };

    const onPointerUp = () => {
      dragStartRef.current = null;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const getActiveClipboard = () => {
    const doc = textareaRef.current?.ownerDocument || document;
    const win = doc.defaultView || window;
    return { doc, clip: win.navigator?.clipboard || navigator.clipboard };
  };

  const handleCopyText = async (text: string, category?: string, key = 'hero') => {
    const validated = validateFinalOutput(text, category || 'FAKTUAL');
    const baseText = validated.isValid && validated.sanitizedAnswer ? validated.sanitizedAnswer : text.trim();
    const finalText = formatAnswerForDiscord(baseText, discordCopyFormat, category);
    if (!finalText) return;
    const { doc } = getActiveClipboard();
    const ok = await safeCopyToClipboard(finalText, doc);
    if (ok) {
      setCopiedId(key);
      setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1800);
    }
  };

  const handleCopyDiagnosticToChat = async (kind: 'RESULT' | 'ERROR') => {
    const report =
      kind === 'RESULT' && result
        ? buildWrongAnswerChatReport({ result, currentMode: mode })
        : buildErrorChatReport({
            kind: quotaError
              ? 'QUOTA'
              : requestTiming?.status === 'TIMEOUT'
              ? 'TIMEOUT'
              : 'API_ERROR',
            question: requestTiming?.question || question,
            mode,
            errorMessage: quotaError?.message || error || requestTiming?.errorMessage,
            detail: quotaError?.detail,
            engine: requestTiming?.engine,
            modelUsed: requestTiming?.modelUsed,
            httpStatus: quotaError ? 429 : requestTiming?.httpStatus,
            latencyMs: requestTiming?.totalLatencyMs ?? liveElapsedMs,
          });
    const { doc } = getActiveClipboard();
    const ok = await safeCopyToClipboard(report, doc);
    if (ok) {
      setCopiedId('chat-report');
      setTimeout(() => setCopiedId((prev) => (prev === 'chat-report' ? null : prev)), 2200);
    }
  };

  const handlePasteAndSolve = async () => {
    try {
      const { clip } = getActiveClipboard();
      const clipText = await clip.readText();
      if (!clipText || !clipText.trim()) {
        textareaRef.current?.focus();
        return;
      }
      const { cleaned } = cleanDiscordPaste(clipText);
      const target = cleaned || clipText.trim();
      onSubmit(target);
    } catch {
      textareaRef.current?.focus();
    }
  };

  const handleTextareaPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const raw = e.clipboardData?.getData('text/plain') || '';
    if (!raw || raw.trim().length < 2) return;
    const { cleaned, hadDiscordNoise } = cleanDiscordPaste(raw);
    const finalText = cleaned || raw.trim();

    if (autoSubmitOnPaste) {
      e.preventDefault();
      onSubmit(finalText);
    } else if (hadDiscordNoise || isLoading) {
      e.preventDefault();
      onSubmit(finalText, { draft: true });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && question.trim()) {
        onSubmit();
      }
    } else if (e.key === 'Escape' && !isLoading && question.trim()) {
      e.preventDefault();
      setQuestion('');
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
    speakText(result.answer, () => setIsSpeaking(false));
  };

  const recentItems = history.slice(0, 4);
  const totalSec = result ? ((result.totalLatencyMs ?? result.latencyMs) / 1000).toFixed(2) : '0.00';
  const liveSec = (Math.max(0, liveElapsedMs) / 1000).toFixed(2);
  const engineName = result
    ? result.engine === 'DEEPSEEK'
      ? result.providerDisplay || 'DEEPSEEK'
      : getProviderDisplayName(result.engine)
    : '';

  const consensusLabel =
    result?.consensusStatus === 'AGREED'
      ? 'KONSENSUS 2 AI'
      : result?.consensusStatus === 'TIE_BROKEN'
      ? 'JURI 2-vs-1'
      : result?.consensusStatus === 'SPLIT'
      ? 'BEDA PENDAPAT'
      : result?.verificationStatus === 'VERIFYING'
      ? 'CEK DEEPSEEK...'
      : result?.verificationStatus === 'CORRECTED'
      ? 'DIKOREKSI'
      : null;

  const firstWikiSource =
    result?.webSearchResults && result.webSearchResults.length > 0 ? result.webSearchResults[0] : null;
  const activePreset = getSpecializedPreset(mode);

  const standaloneUrl = typeof window !== 'undefined' ? window.location.href : '#';

  const outerWrapperClass =
    variant === 'floating'
      ? 'fixed bottom-4 right-4 z-50 w-[min(410px,calc(100vw-24px))] max-h-[86vh] rounded-2xl bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg shadow-black/40 flex flex-col overflow-hidden'
      : 'min-h-screen bg-[var(--surface)] text-[var(--text)] flex flex-col';

  const contentBodyClass =
    variant === 'floating'
      ? 'flex-1 overflow-y-auto px-3 py-3 space-y-2.5'
      : variant === 'pip'
      ? 'flex-1 w-full px-3 py-3 space-y-2.5'
      : 'flex-1 w-full max-w-[640px] mx-auto px-3.5 py-3.5 flex flex-col gap-3';

  return (
    <div id="mini-split-mode" ref={floatingPanelRef} className={outerWrapperClass}>
      {/* Compact Sticky / Draggable Header Bar */}
      <header
        onPointerDown={handleHeaderPointerDown}
        className={`sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 flex items-center justify-between gap-2 select-none ${
          variant === 'floating' ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {variant === 'floating' && (
            <GripHorizontal className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
          )}
          <span className="w-6 h-6 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0">
            <Zap className="w-3 h-3 text-[var(--accent)] fill-[var(--accent)]" />
          </span>
          <span className="text-xs font-bold tracking-tight text-[var(--text)] truncate">
            {variant === 'pip' ? 'Pop-out Discord' : 'Mini Pop-up'}
          </span>
          {variant === 'pip' && (
            <span className="text-xs font-mono font-semibold text-[var(--accent)] shrink-0">
              · On top
            </span>
          )}
          {deepSeekOnlyMode && (
            <span className="text-xs font-mono font-semibold text-[var(--accent)] shrink-0">
              · DS
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Pop-out Always-on-Top PiP Button (shown in floating & split) */}
          {variant !== 'pip' && (
            <button
              id="btn-mini-popout-pip"
              type="button"
              onClick={onRequestPip}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] transition-colors cursor-pointer"
              title="Pop-out sebagai jendela Always-on-Top di atas Discord (Chrome/Edge)"
            >
              <PictureInPicture2 className="w-3.5 h-3.5 text-[var(--muted-2)]" />
              <span className="hidden sm:inline">Pop-out</span>
            </button>
          )}

          {/* Switch between Floating Pop-Up & Split-Screen */}
          {variant !== 'pip' && (
            <button
              id="btn-mini-switch-layout"
              type="button"
              onClick={() => onSwitchVariant(variant === 'floating' ? 'split' : 'floating')}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
              title={
                variant === 'floating'
                  ? 'Perluas ke Mode Belah Layar penuh'
                  : 'Ubah ke Pop-up Mengambang'
              }
            >
              <Columns2 className="w-3.5 h-3.5 text-[var(--muted-2)]" />
              <span className="hidden sm:inline">
                {variant === 'floating' ? 'Belah' : 'Mengambang'}
              </span>
            </button>
          )}

          {/* Return from PiP to Tab */}
          {variant === 'pip' && (
            <button
              id="btn-mini-return-tab"
              type="button"
              onClick={() => onSwitchVariant('floating')}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
              title="Kembalikan ke tab browser"
            >
              <Minimize2 className="w-3.5 h-3.5 text-[var(--muted-2)]" />
              <span>Ke Tab</span>
            </button>
          )}

          {/* AutoCopy Quick Toggle */}
          <button
            id="btn-mini-toggle-autocopy"
            type="button"
            onClick={onToggleAutoCopy}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              autoCopy
                ? 'bg-[var(--accent)]/15 border-[var(--accent)]/45 text-[var(--accent)]'
                : 'bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border-[var(--border)] text-[var(--muted)]'
            }`}
            title="Auto-Copy jawaban ke clipboard setelah selesai"
          >
            <span className="inline-flex items-center gap-1">
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AutoCopy</span>
            </span>
          </button>

          {/* Collapse / Expand in Floating Mode */}
          {variant === 'floating' && (
            <button
              id="btn-mini-collapse"
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              title={isCollapsed ? 'Buka isi Pop-up' : 'Perkecil Pop-up'}
            >
              {isCollapsed ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>
          )}

          {onLockApp && (
            <button
              id="btn-mini-lock-app"
              type="button"
              onClick={onLockApp}
              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              title="Kunci aplikasi dengan PIN"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Close Mini Mode */}
          <button
            id="btn-exit-mini-mode"
            type="button"
            onClick={onExitMiniMode}
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg bg-[var(--surface-2)] hover:bg-rose-500/20 border border-[var(--border)] text-[var(--muted)] hover:text-[var(--danger)] transition-colors cursor-pointer"
            title="Tutup Mode Mini (Alt+M)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Collapsed Floating Summary Strip */}
      {variant === 'floating' && isCollapsed ? (
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[var(--surface)]">
          <div className="min-w-0 flex-1">
            <div className="text-xs text-[var(--muted)] truncate">
              {isLoading ? 'Memproses...' : result?.question || 'Mode Mini siap'}
            </div>
            <div className="text-sm font-extrabold text-[var(--text)] truncate">
              {isLoading
                ? streamingPreview?.answer || '...'
                : result?.answer || 'Klik buka atau Ctrl+V'}
            </div>
          </div>
          <button
            type="button"
            onClick={handlePasteAndSolve}
            className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Tempel</span>
          </button>
        </div>
      ) : (
        <main className={contentBodyClass}>
          {/* Focus Clipboard Permission Error Notice */}
          {focusClipboardError && (
            <div
              id="mini-focus-clipboard-error"
              className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3 py-2 text-xs text-[var(--danger)] flex items-start justify-between gap-2"
            >
              <p className="leading-snug">{focusClipboardError}</p>
              {onDismissFocusClipboardError && (
                <button
                  type="button"
                  onClick={onDismissFocusClipboardError}
                  className="min-w-[36px] min-h-[36px] -my-1.5 -mr-2 inline-flex items-center justify-center rounded-lg text-[var(--danger)] hover:text-[var(--text-strong)] cursor-pointer shrink-0"
                  title="Tutup"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Helpful inline tip if browser/preview frame blocked OS-level Picture-in-Picture */}
          {pipNotice && variant !== 'pip' && (
            <div
              id="mini-pip-notice"
              className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 py-2 text-xs text-[var(--text)] flex items-start justify-between gap-2"
            >
              <div className="space-y-1">
                <p className="leading-snug">{pipNotice.message}</p>
                {pipNotice.reason === 'iframe_blocked' && (
                  <a
                    href={standaloneUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                  >
                    <span>Buka Tab Baru untuk Pop-out di atas Discord</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={onDismissPipNotice}
                className="min-w-[36px] min-h-[36px] -my-1.5 -mr-2 inline-flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--text)] cursor-pointer shrink-0"
                title="Tutup info"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 1. DOMINANT HERO ANSWER ZONE */}
          <section
            id="mini-hero-answer"
            className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] p-3.5 flex flex-col justify-between gap-2.5"
          >
            {isLoading ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[var(--text)] font-semibold">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                    <span>
                      {streamingPreview?.providerDisplay ||
                        streamingPreview?.engine ||
                        (requestTiming?.duelMode ? 'Adu 2 AI Paralel...' : 'Memproses...')}
                    </span>
                  </span>
                  <div className="flex items-center gap-2 font-mono tabular-nums text-[var(--muted-2)]">
                    <span>{liveSec}s</span>
                    <button
                      type="button"
                      onClick={onCancel}
                      className="min-h-[44px] px-3 rounded-lg bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[var(--status-danger-fg)] text-xs font-sans cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </div>
                <div className="text-2xl font-extrabold tracking-tight text-[var(--text)] break-words min-h-[36px]">
                  {streamingPreview?.answer ||
                    (requestTiming?.duelMode
                      ? 'Mengadu Groq vs DeepSeek...'
                      : 'Mencari jawaban tercepat...')}
                </div>
              </div>
            ) : instantPreview && question.trim().length >= 3 ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--accent)]">
                  <span className="font-semibold">
                    Pratinjau 0ms · {instantPreview.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(instantPreview.answer, instantPreview.category, 'instant')}
                    className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--text)] cursor-pointer transition-colors"
                  >
                    {copiedId === 'instant' ? <Check className="w-3 h-3 text-[var(--accent)]" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'instant' ? 'Disalin' : 'Salin'}</span>
                  </button>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)] break-words">
                  {instantPreview.answer}
                </div>
              </div>
            ) : quotaError || error || (requestTiming && (requestTiming.status === 'ERROR' || requestTiming.status === 'TIMEOUT')) ? (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--danger)]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{quotaError?.message || error || requestTiming?.errorMessage || 'Permintaan gagal'}</span>
                  </div>
                  <button
                    id="btn-mini-copy-error-chat"
                    type="button"
                    onClick={() => void handleCopyDiagnosticToChat('ERROR')}
                    className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] cursor-pointer shrink-0 transition-colors"
                    title="Salin detail error lalu Paste (Ctrl+V) ke chat"
                  >
                    {copiedId === 'chat-report' ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--accent)]" />
                        <span className="text-[var(--accent)]">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin ke Chat</span>
                      </>
                    )}
                  </button>
                </div>
                {quotaError?.detail && <p className="text-xs text-[var(--muted)]">{quotaError.detail}</p>}
              </div>
            ) : result ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                  <div className="flex items-center gap-1.5 flex-wrap font-mono tabular-nums">
                    <span className="text-[var(--text)] font-semibold">{engineName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--muted-2)]">{totalSec}s</span>
                    {consensusLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            result.consensusStatus === 'AGREED'
                              ? 'text-[var(--accent)] font-semibold'
                              : result.consensusStatus === 'SPLIT'
                              ? 'text-[var(--status-warn-fg)] font-semibold'
                              : 'text-[var(--text)] font-semibold'
                          }
                        >
                          {consensusLabel}
                        </span>
                      </>
                    )}
                    {result.searchEngineUsed === 'WIKIPEDIA' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--accent)]">WIKI</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      id="btn-mini-copy-chat-report"
                      type="button"
                      onClick={() => void handleCopyDiagnosticToChat('RESULT')}
                      className={`inline-flex items-center justify-center gap-1 min-w-[44px] min-h-[44px] px-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        copiedId === 'chat-report'
                          ? 'bg-[var(--accent)]/15 border-[var(--accent)]/40 text-[var(--accent)]'
                          : 'bg-[var(--surface)] hover:bg-[var(--surface-3)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                      title="Salin masalah jawaban ini ke Chat"
                    >
                      {copiedId === 'chat-report' ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <MessageSquareWarning className="w-3 h-3" />
                      )}
                      <span className="hidden sm:inline">
                        {copiedId === 'chat-report' ? 'Tersalin' : 'Lapor'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSpeak}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer transition-colors"
                      title={isSpeaking ? 'Stop suara' : 'Bacakan'}
                    >
                      {isSpeaking ? <VolumeX className="w-3.5 h-3.5 text-[var(--accent)]" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      id="btn-mini-copy-hero"
                      type="button"
                      onClick={() => handleCopyText(result.answer, result.category, 'hero')}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer transition-colors"
                    >
                      {copiedId === 'hero' || clipboardStatus === 'COPIED' ? (
                        <>
                          <Check className="w-3 h-3 text-[var(--accent)]" />
                          <span className="text-[var(--accent)]">Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-[var(--muted)]" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div
                  id="mini-main-answer"
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-[1.12] text-[var(--text)] break-words selection:bg-[var(--accent)] selection:text-[var(--accent-fg)]"
                >
                  {result.answer || 'Tidak Dapat Dipastikan'}
                </div>

                {result.explanation &&
                  result.explanation.trim().toLowerCase() !== result.answer.trim().toLowerCase() && (
                    <p className="text-xs text-[var(--muted-2)] leading-relaxed line-clamp-2">{result.explanation}</p>
                  )}

                {result.duelCandidates && result.duelCandidates.length >= 2 ? (
                  <div
                    id="mini-duel-candidates"
                    className="pt-2 border-t border-[var(--border)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          result.consensusStatus === 'AGREED'
                            ? 'text-[var(--accent)]'
                            : result.consensusStatus === 'TIE_BROKEN'
                            ? 'text-[var(--text)]'
                            : 'text-[var(--status-warn-fg)]'
                        }`}
                      >
                        <Scale className="w-3 h-3" />
                        {result.consensusStatus === 'AGREED'
                          ? '2 AI Sepakat (Sudah Disalin)'
                          : 'Beda Pendapat · Klik Pilih & Salin'}
                      </span>
                      {result.judgeProvider && (
                        <span className="text-[var(--muted-2)]">Juri: {result.judgeProvider}</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {result.duelCandidates.map((cand) => {
                        const isSelected = result.selectedDuelCandidateId === cand.id;
                        return (
                          <button
                            key={cand.id}
                            id={`mini-duel-candidate-${cand.id}`}
                            type="button"
                            onClick={() => onSelectDuelCandidate?.(result.id, cand)}
                            className={`text-left rounded-lg p-2 border transition-colors cursor-pointer space-y-1 ${
                              isSelected
                                ? 'bg-[var(--accent)]/12 border-[var(--accent)]/50'
                                : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[var(--muted)]">
                              <span className="font-semibold text-[var(--text)] truncate">
                                {cand.providerDisplay}
                              </span>
                              <span className="shrink-0">{(cand.latencyMs / 1000).toFixed(2)}s</span>
                            </div>
                            <div className="text-xs font-bold text-[var(--text)] truncate">
                              {cand.answer}
                            </div>
                            <div className="text-xs font-semibold text-[var(--accent)]">
                              {isSelected && clipboardStatus === 'COPIED' ? 'Dipilih · Tersalin' : 'Pilih & Salin'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  result.alternativeAnswer && (
                    <div className="pt-1.5 border-t border-[var(--border)] text-xs text-[var(--muted)] flex items-center justify-between gap-2">
                      <span className="truncate">
                        Kandidat lain ({result.alternativeProvider || 'AI'}):{' '}
                        <strong className="text-[var(--text)]">{result.alternativeAnswer}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(result.alternativeAnswer!, result.category, 'alt')
                        }
                        className="shrink-0 inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs text-[var(--text)] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        {copiedId === 'alt' ? 'Disalin' : 'Salin'}
                      </button>
                    </div>
                  )
                )}

                {firstWikiSource && (
                  <div className="pt-1.5 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                    <a
                      href={firstWikiSource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--muted-2)] hover:text-[var(--text)] hover:underline truncate"
                    >
                      <span>Sumber: {firstWikiSource.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-1.5 space-y-1">
                <p className="text-base font-bold text-[var(--text)]/70 tracking-tight">Siap untuk soal Discord</p>
                <p className="text-xs text-[var(--muted)]">
                  {autoFocusClipboard ? (
                    <>
                      <strong className="text-[var(--text)]">Auto-Baca Fokus ON:</strong> tekan <strong className="text-[var(--text)]">Ctrl+C</strong> di Discord lalu
                      klik jendela ini / <strong className="text-[var(--text)]">Alt+Tab</strong>, langsung terjawab &amp; tersalin otomatis.
                    </>
                  ) : (
                    <>
                      Salin pesan dari Discord lalu tekan <strong className="text-[var(--text)]">Ctrl+V</strong> atau klik{' '}
                      <strong className="text-[var(--text)]">Tempel &amp; Jawab</strong>.
                    </>
                  )}
                </p>
              </div>
            )}
          </section>

          {/* 2. COMPACT QUESTION INPUT & 1-CLICK PASTE-SUBMIT */}
          <section className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <div className="flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                {COMPACT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMode(m.id)}
                    className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      mode === m.id
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                <button
                  id="btn-mini-copy-format"
                  type="button"
                  onClick={onCycleDiscordCopyFormat}
                  className="min-h-[36px] px-2 rounded-lg text-xs font-medium border bg-[var(--surface)] hover:bg-[var(--surface-3)] border-[var(--border)] text-[var(--text)] transition-colors cursor-pointer"
                  title="Ubah format teks saat disalin ke Discord (Normal / KAPITAL / A-E / Angka)"
                >
                  Salin:{' '}
                  <span className="text-[var(--accent)] font-semibold">
                    {discordCopyFormat === 'UPPERCASE'
                      ? 'KAPITAL'
                      : discordCopyFormat === 'LETTER_ONLY'
                      ? 'A-E'
                      : discordCopyFormat === 'CLEAN_NUMBER'
                      ? 'Angka'
                      : 'Normal'}
                  </span>
                </button>

                <button
                  id="btn-mini-toggle-autofocus"
                  type="button"
                  onClick={onToggleAutoFocusClipboard}
                  className={`inline-flex items-center gap-1 min-h-[36px] px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    autoFocusClipboard
                      ? 'bg-[var(--accent)]/15 border-[var(--accent)]/45 text-[var(--accent)]'
                      : 'bg-[var(--surface)] hover:bg-[var(--surface-3)] border-[var(--border)] text-[var(--muted)]'
                  }`}
                  title="Ctrl+C di Discord -> Alt+Tab/klik ke sini -> langsung baca clipboard, jawab & auto-copy"
                >
                  <ScanSearch className="w-3 h-3" />
                  <span>Auto-Baca: {autoFocusClipboard ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  id="btn-mini-toggle-autopaste"
                  type="button"
                  onClick={onToggleAutoSubmitOnPaste}
                  className={`min-h-[36px] px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    autoSubmitOnPaste
                      ? 'bg-[var(--accent)]/15 border-[var(--accent)]/45 text-[var(--accent)]'
                      : 'bg-[var(--surface)] hover:bg-[var(--surface-3)] border-[var(--border)] text-[var(--muted)]'
                  }`}
                  title="Kirim otomatis tepat saat teks soal ditempel (Ctrl+V)"
                >
                  Tempel=Kirim: {autoSubmitOnPaste ? 'ON' : 'OFF'}
                </button>

                {onToggleDuelMode && !deepSeekOnlyMode && (
                  <button
                    id="btn-mini-toggle-duel"
                    type="button"
                    disabled={isLoading}
                    onClick={onToggleDuelMode}
                    className={`inline-flex items-center gap-1 min-h-[36px] px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      duelMode
                        ? 'bg-[var(--accent)]/15 border-[var(--accent)]/45 text-[var(--accent)] font-semibold'
                        : 'bg-[var(--surface)] hover:bg-[var(--surface-3)] border-[var(--border)] text-[var(--muted)]'
                    }`}
                    title="Adu 2 AI Paralel (Groq vs DeepSeek) sebelum jawaban disalin"
                  >
                    <Scale className="w-3 h-3" />
                    <span>Adu 2 AI: {duelMode ? 'ON' : 'OFF'}</span>
                  </button>
                )}

                <button
                  id="btn-mini-test-sound"
                  type="button"
                  onClick={() => soundEffects.playSuccessDing()}
                  className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                  title="Uji bunyi notifikasi jawaban"
                >
                  <Volume2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {activePreset && (
              <div className="px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--muted-2)]">
                <span className="truncate block">{activePreset.activePromptText}</span>
              </div>
            )}

            {queueNotice}

            <div className="relative">
              <textarea
                id="question-textarea"
                ref={textareaRef}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onPaste={handleTextareaPaste}
                onKeyDown={handleKeyDown}
                rows={2}
                placeholder={
                  activePreset
                    ? activePreset.placeholder
                    : 'Tempel soal dari Discord di sini (Ctrl+V)...'
                }
                className="w-full rounded-xl bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] px-3 py-2 pr-10 text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--muted)] outline-none focus:outline-none focus-visible:outline-none resize-none"
              />
              {question.trim() && (
                <button
                  type="button"
                  onClick={() => setQuestion('')}
                  className="absolute top-1 right-1 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-3)] cursor-pointer transition-colors"
                  title="Bersihkan teks (Esc)"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-mini-paste-blitz"
                type="button"
                onClick={handlePasteAndSolve}
                className="h-11 px-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-[var(--accent-fg)] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Tempel &amp; Jawab</span>
              </button>

              <button
                id="btn-mini-submit"
                type="button"
                disabled={isLoading || !question.trim()}
                onClick={() => onSubmit()}
                className="h-11 px-3 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-3)] disabled:opacity-50 border border-[var(--border)] text-[var(--text)] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[var(--text)]" />
                <span>Jawab</span>
              </button>
            </div>
          </section>

          {/* 3. COMPACT RECENT 4-ITEM RE-COPY STRIP */}
          {recentItems.length > 0 && (
            <section className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 py-2.5">
              <div className="flex items-center justify-between text-xs text-[var(--muted)] pb-1.5 border-b border-[var(--border)]">
                <span className="font-medium">Riwayat Kilat (klik salin)</span>
                <span className="font-mono">{recentItems.length} terbaru</span>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {recentItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleCopyText(item.answer, item.category, item.id)}
                    className="w-full min-h-[44px] py-1.5 flex items-center justify-between gap-2.5 text-left hover:bg-[var(--surface-3)]/50 rounded-lg px-1.5 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-[var(--muted)] truncate">{item.question}</div>
                      <div className="text-xs font-bold text-[var(--text)] truncate">{item.answer}</div>
                    </div>
                    <span className="shrink-0 text-[var(--muted)]">
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
          <div className="pt-1 text-center text-xs font-mono text-[var(--muted)]">
            Cerdas Cermat AI · {APP_VERSION}
          </div>
        </main>
      )}
    </div>
  );
};
