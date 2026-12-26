import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { Toaster } from 'sonner';
import { QuizMode, QuizResult, QuizStats, QuotaErrorState, ClipboardOutputStatus, RequestTimingState, DuelCandidate } from './types';
import { DashboardHeader } from './components/DashboardHeader';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatThread } from './components/ChatThread';
import { QuestionInput } from './components/QuestionInput';
import { CommandPalette } from './components/CommandPalette';
import { OfflineIndicator } from './components/OfflineIndicator';
import type { MiniModeVariant, PipNoticeInfo } from './components/MiniSplitMode';

const BankSoalView = lazy(() =>
  import('./components/BankSoalView').then((m) => ({ default: m.BankSoalView }))
);
const ErrorReviewPanel = lazy(() =>
  import('./components/ErrorReviewPanel').then((m) => ({ default: m.ErrorReviewPanel }))
);
const FormulaCalculatorView = lazy(() =>
  import('./components/FormulaCalculatorView').then((m) => ({ default: m.FormulaCalculatorView }))
);
const MiniSplitMode = lazy(() =>
  import('./components/MiniSplitMode').then((m) => ({ default: m.MiniSplitMode }))
);
import { optimizeImageForQuiz } from './utils/imageOptimizer';
import { soundEffects, speakText, stopSpeaking } from './utils/audioAlerts';
import {
  validateFinalOutput,
  safeCopyToClipboard,
  getLastCopiedByApp,
  isAppCopiedText,
  isRecentAppClipboardActivity,
  DiscordCopyFormat,
  formatAnswerForDiscord,
} from './utils/clipboardOutput';
import { tryInstantClientSolve, saveToInstantCache } from './utils/instantClientSolver';
import { stripIrrelevantTrapWarning, stripIrrelevantMisconception } from './utils/trapWarningGuard';
import { captureSingleScreenFrame } from './utils/screenCapture';
import { cleanDiscordPaste } from './utils/discordCleaner';
import { openDocumentPipWindow } from './utils/pipHelper';
import { PinLockScreen } from './components/PinLockScreen';
import { AppThemeId, getSavedTheme, applyThemeToDocument } from './components/BrandMark';
import { authFetch, setAuthToken, clearAuthToken, onAuthUnauthorized } from './utils/authSession';

const STORAGE_KEY = 'cerdas_cermat_ai_history_v1';
const AUTO_COPY_STORAGE_KEY = 'cerdas_cermat_auto_copy_v1';
const AUTO_PASTE_STORAGE_KEY = 'cerdas_cermat_auto_paste_v1';
const AUTO_VERIFY_STORAGE_KEY = 'cerdas_cermat_auto_verify_v2';
const AUTO_SPEAK_STORAGE_KEY = 'cerdas_cermat_auto_speak_v1';
const AUTO_FOCUS_CLIPBOARD_STORAGE_KEY = 'cerdas_cermat_auto_focus_clipboard_v1';
const DISCORD_COPY_FORMAT_STORAGE_KEY = 'cerdas_cermat_copy_format_v1';
const MINI_MODE_STORAGE_KEY = 'cerdas_cermat_mini_mode_v1';
const MINI_VARIANT_STORAGE_KEY = 'cerdas_cermat_mini_variant_v1';
const DUEL_MODE_STORAGE_KEY = 'cerdas_cermat_duel_mode_v2';
const FAST_ANSWER_ONLY_STORAGE_KEY = 'cerdas_cermat_fast_answer_only_v1';
const CLIENT_REQUEST_TIMEOUT_MS = 15000;

// One conversation session per browser tab, so follow-up context never mixes
// across tabs/users on the server's shared "default" session.
const TAB_SESSION_STORAGE_KEY = 'cerdas_cermat_tab_session_id';
function getTabSessionId(): string {
  try {
    let id = sessionStorage.getItem(TAB_SESSION_STORAGE_KEY);
    if (!id) {
      id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      sessionStorage.setItem(TAB_SESSION_STORAGE_KEY, id);
    }
    return id;
  } catch {
    return 'default';
  }
}

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<QuizMode>('AUTO');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [currentResult, setCurrentResult] = useState<QuizResult | null>(null);
  const [threadMessages, setThreadMessages] = useState<QuizResult[]>([]);
  // Mirror of threadMessages for request payloads: the server needs the last
  // few turns (including instant browser answers it never saw) to resolve
  // follow-ups against the most recent turn instead of stale entities.
  const threadMessagesRef = useRef<QuizResult[]>([]);
  useEffect(() => {
    threadMessagesRef.current = threadMessages;
  }, [threadMessages]);
  const recentClientTurns = () =>
    threadMessagesRef.current
      .slice(-4)
      .filter((m) => m.question && m.answer)
      .map((m) => ({ question: m.question.slice(0, 500), answer: m.answer.slice(0, 300) }));
  const [history, setHistory] = useState<QuizResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState<QuotaErrorState | null>(null);
  const [activeTab, setActiveTab] = useState<'console' | 'rumus' | 'bank'>('console');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<AppThemeId>(() => getSavedTheme());
  const handleSelectTheme = (nextTheme: AppThemeId) => {
    setTheme(nextTheme);
    applyThemeToDocument(nextTheme);
  };
  const [isErrorPanelOpen, setIsErrorPanelOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [errorCount, setErrorCount] = useState(0);

  // Auto-Copy & Clipboard Output State
  const [autoCopy, setAutoCopy] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTO_COPY_STORAGE_KEY);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const [clipboardStatus, setClipboardStatus] = useState<ClipboardOutputStatus>('IDLE');
  const [autoSubmitOnPaste, setAutoSubmitOnPaste] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTO_PASTE_STORAGE_KEY);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const [autoVerifyDeepSeek, setAutoVerifyDeepSeek] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTO_VERIFY_STORAGE_KEY);
      return saved === 'true';
    } catch {
      return false;
    }
  });
  const [duelMode, setDuelMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(DUEL_MODE_STORAGE_KEY);
      return saved === 'true';
    } catch {
      return false;
    }
  });
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTO_SPEAK_STORAGE_KEY);
      return saved === 'true';
    } catch {
      return false;
    }
  });
  const [autoFocusClipboard, setAutoFocusClipboard] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTO_FOCUS_CLIPBOARD_STORAGE_KEY);
      return saved === 'true';
    } catch {
      return false;
    }
  });
  const [fastAnswerOnly, setFastAnswerOnly] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(FAST_ANSWER_ONLY_STORAGE_KEY);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const handleToggleFastAnswerOnly = () => {
    setFastAnswerOnly((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FAST_ANSWER_ONLY_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };
  const [focusClipboardError, setFocusClipboardError] = useState<string | null>(null);
  const [discordCopyFormat, setDiscordCopyFormat] = useState<DiscordCopyFormat>(() => {
    try {
      const saved = localStorage.getItem(DISCORD_COPY_FORMAT_STORAGE_KEY);
      if (saved === 'UPPERCASE' || saved === 'LETTER_ONLY' || saved === 'NORMAL') {
        return saved;
      }
      return 'NORMAL';
    } catch {
      return 'NORMAL';
    }
  });
  const discordCopyFormatRef = useRef<DiscordCopyFormat>(discordCopyFormat);
  discordCopyFormatRef.current = discordCopyFormat;

  const handleSelectDiscordCopyFormat = (nextFormat: DiscordCopyFormat) => {
    setDiscordCopyFormat(nextFormat);
    try {
      localStorage.setItem(DISCORD_COPY_FORMAT_STORAGE_KEY, nextFormat);
    } catch {
      // Ignore storage errors
    }
  };

  const handleCycleDiscordCopyFormat = () => {
    const order: DiscordCopyFormat[] = ['NORMAL', 'UPPERCASE', 'LETTER_ONLY'];
    const idx = order.indexOf(discordCopyFormatRef.current);
    handleSelectDiscordCopyFormat(order[(idx + 1) % order.length]);
  };
  const [miniMode, setMiniMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(MINI_MODE_STORAGE_KEY);
      return saved === 'true';
    } catch {
      return false;
    }
  });
  const [miniVariant, setMiniVariant] = useState<'floating' | 'split'>(() => {
    try {
      const saved = localStorage.getItem(MINI_VARIANT_STORAGE_KEY);
      return saved === 'split' ? 'split' : 'floating';
    } catch {
      return 'floating';
    }
  });
  const [pipState, setPipState] = useState<{ win: Window; container: HTMLElement } | null>(null);
  const [pipNotice, setPipNotice] = useState<PipNoticeInfo | null>(null);
  const pipStateRef = useRef<{ win: Window; container: HTMLElement } | null>(null);
  pipStateRef.current = pipState;
  const lastProcessedClipboardRef = useRef<string>('');
  const lastFocusCheckAtRef = useRef<number>(0);

  const getPreferredClipboardDoc = (): Document => {
    const pipWin = pipStateRef.current?.win;
    if (pipWin && !pipWin.closed && pipWin.document?.hasFocus()) {
      return pipWin.document;
    }
    return document;
  };

  // Isolated DeepSeek Only Live Test Mode (default OFF; never alters production LOCAL -> GROQ -> GEMINI)
  const [deepSeekOnlyMode, setDeepSeekOnlyMode] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('mode') === 'deepseek-only' || params.get('deepseekOnly') === '1';
    } catch {
      return false;
    }
  });
  const [deepSeekHistory, setDeepSeekHistory] = useState<QuizResult[]>([]);

  // Real-time response timer state (client performance.now() end-to-end)
  const [liveElapsedMs, setLiveElapsedMs] = useState<number>(0);
  const [requestTiming, setRequestTiming] = useState<RequestTimingState | null>(null);
  const [streamingPreview, setStreamingPreview] = useState<{
    answer: string;
    engine?: string;
    providerDisplay?: string;
    complete?: boolean;
  } | null>(null);

  // Anti-Stale Request tracking & AbortController
  const activeRequestIdRef = useRef<number>(0);
  const requestStartPerfRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const verifyAbortControllerRef = useRef<AbortController | null>(null);
  const abortReasonRef = useRef<'user' | 'timeout' | 'superseded' | 'locked' | null>(null);
  // Speculative prefetch cache (streams over SSE so Enter mid-flight keeps partial previews)
  const prefetchRef = useRef<{
    key: string;
    controller: AbortController;
    promise: Promise<{ ok: boolean; status: number; json: any } | null>;
    latestPartial: { answer: string; engine?: string; providerDisplay?: string; complete?: boolean } | null;
    onPartial: ((p: { answer: string; engine?: string; providerDisplay?: string; complete?: boolean }) => void) | null;
  } | null>(null);
  // Ref for scroll-to-result on mobile
  const resultRef = useRef<HTMLDivElement>(null);
  // Duplicate request protection guard
  const isSubmittingRef = useRef(false);

  // Google-Instant 0ms Live Preview while typing (strictly production mode, text-only)
  const instantPreview = useMemo(() => {
    if (deepSeekOnlyMode || selectedImage || isLoading || mode === 'LOKAL KETAT') return null;
    const trimmed = question.trim();
    if (trimmed.length < 3) return null;
    const hit = tryInstantClientSolve(trimmed, mode);
    if (!hit || !hit.answer) return null;
    const validated = validateFinalOutput(hit.answer, hit.category);
    if (!validated.isValid || !validated.sanitizedAnswer) return null;
    return {
      answer: validated.sanitizedAnswer,
      category: hit.category,
      cached: hit.cached,
    };
  }, [question, mode, deepSeekOnlyMode, selectedImage, isLoading]);

  // Speculative Prefetch: warm the backend silently as soon as the user finishes a question, MCQ,
  // or pauses briefly after pasting multi-word Discord chat text so pressing Enter returns near-instantly.
  useEffect(() => {
    const prefetchDisabledByQuery =
      typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('noprefetch') === '1';
    if (!isUnlocked || prefetchDisabledByQuery || deepSeekOnlyMode || duelMode || selectedImage || isLoading || instantPreview || mode === 'LOKAL KETAT') {
      if (prefetchRef.current) {
        prefetchRef.current.controller.abort();
        prefetchRef.current = null;
      }
      return;
    }

    const trimmed = question.trim();
    const isCompleteQuestion = trimmed.length >= 10 && trimmed.endsWith('?');
    const isCompleteMcq =
      trimmed.length >= 24 &&
      /(?:^|\n|\s)a[\.\:\)]\s+\S+/i.test(trimmed) &&
      /(?:^|\n|\s)[cd][\.\:\)]\s+\S+/i.test(trimmed);
    // Only prefetch questions that look complete. Speculating on partial
    // multi-word drafts fires paid backend calls for text the user may
    // still edit or abandon.
    if (!isCompleteQuestion && !isCompleteMcq) {
      if (prefetchRef.current) {
        prefetchRef.current.controller.abort();
        prefetchRef.current = null;
      }
      return;
    }

    const prefetchKey = `${mode}::${trimmed}`;
    if (prefetchRef.current?.key === prefetchKey) {
      return;
    }

    const debounceMs = 450;

    const timer = window.setTimeout(() => {
      if (isSubmittingRef.current) return;
      if (prefetchRef.current) {
        prefetchRef.current.controller.abort();
      }
      const controller = new AbortController();
      const entry: {
        key: string;
        controller: AbortController;
        promise: Promise<{ ok: boolean; status: number; json: any } | null>;
        latestPartial: { answer: string; engine?: string; providerDisplay?: string; complete?: boolean } | null;
        onPartial: ((p: { answer: string; engine?: string; providerDisplay?: string; complete?: boolean }) => void) | null;
      } = {
        key: prefetchKey,
        controller,
        promise: Promise.resolve(null),
        latestPartial: null,
        onPartial: null,
      };
      entry.promise = authFetch('/api/cerdas-cermat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        signal: controller.signal,
        body: JSON.stringify({ question: trimmed, mode, autoVerify: autoVerifyDeepSeek, fastAnswerOnly, sessionId: getTabSessionId(), clientTurns: recentClientTurns() }),
      })
        .then(async (res) => {
          if (res.status === 401) return { ok: false, status: 401, json: null };
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('text/event-stream') || !res.body) {
            const json = await res.json();
            return { ok: res.ok, status: res.status, json };
          }
          const reader = res.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let sseBuffer = '';
          let ok = false;
          let status = 500;
          let finalJson: any = null;
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            sseBuffer += decoder.decode(value, { stream: true });
            const blocks = sseBuffer.split('\n\n');
            sseBuffer = blocks.pop() ?? '';
            for (const block of blocks) {
              let ev = 'message';
              let dataLine = '';
              for (const line of block.split('\n')) {
                if (line.startsWith('event:')) ev = line.slice(6).trim();
                else if (line.startsWith('data:')) dataLine += line.slice(5).trim();
              }
              if (!dataLine) continue;
              try {
                const parsed = JSON.parse(dataLine);
                if (ev === 'partial' && parsed?.answer) {
                  const partialObj = {
                    answer: String(parsed.answer),
                    engine: parsed.engine,
                    providerDisplay: parsed.providerDisplay,
                    complete: Boolean(parsed.complete),
                  };
                  entry.latestPartial = partialObj;
                  entry.onPartial?.(partialObj);
                } else if (ev === 'final') {
                  ok = true;
                  status = 200;
                  finalJson = parsed;
                } else if (ev === 'error') {
                  ok = false;
                  status = typeof parsed?.status === 'number' ? parsed.status : 500;
                  finalJson = parsed;
                }
              } catch {
                // Ignore malformed SSE chunk
              }
            }
          }
          return finalJson ? { ok, status, json: finalJson } : null;
        })
        .catch(() => null);

      prefetchRef.current = entry;
    }, debounceMs);

    return () => window.clearTimeout(timer);
  }, [isUnlocked, question, mode, deepSeekOnlyMode, duelMode, selectedImage, isLoading, instantPreview, autoVerifyDeepSeek, fastAnswerOnly]);

  // Live visual elapsed ticker while a request is active (final timing always uses performance.now() delta directly)
  useEffect(() => {
    if (!isLoading || requestStartPerfRef.current === null) {
      return;
    }

    let rafId = 0;
    const tick = () => {
      if (requestStartPerfRef.current !== null) {
        setLiveElapsedMs(Math.max(0, performance.now() - requestStartPerfRef.current));
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isLoading]);

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setHistory(parsed.map((r: any) => (r && r.question ? stripIrrelevantTrapWarning(r.question, r) : r)));
        }
      }
    } catch {
      // Ignore parsing errors
    }
  }, []);

  const fetchErrorCount = async () => {
    if (!isUnlocked) return;
    try {
      const res = await authFetch('/api/cerdas-cermat/errors');
      const data = await res.json();
      if (data.success && typeof data.count === 'number') {
        setErrorCount(data.count);
      }
    } catch {
      // Ignore network errors
    }
  };

  useEffect(() => {
    if (isUnlocked) {
      void fetchErrorCount();
    }
  }, [isUnlocked]);

  const handleLockApp = () => {
    clearAuthToken();
    activeRequestIdRef.current += 1;
    abortReasonRef.current = 'locked';
    requestStartPerfRef.current = null;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    verifyAbortControllerRef.current?.abort();
    verifyAbortControllerRef.current = null;
    prefetchRef.current?.controller.abort();
    prefetchRef.current = null;
    isSubmittingRef.current = false;
    setIsLoading(false);
    setStreamingPreview(null);
    stopSpeaking();
    if (pipStateRef.current && !pipStateRef.current.win.closed) {
      try {
        pipStateRef.current.win.close();
      } catch {
        // Ignore close errors
      }
    }
    setPipState(null);
    setIsUnlocked(false);
  };

  useEffect(() => {
    return onAuthUnauthorized(() => {
      handleLockApp();
    });
  }, []);

  // Save history to localStorage
  const saveHistory = (newHistory: QuizResult[]) => {
    setHistory(newHistory);
    try {
      const compactHistory = newHistory.slice(0, 100).map((h) => ({
        ...h,
        imagePreview: h.imagePreview && h.imagePreview.length < 50000 ? h.imagePreview : undefined,
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compactHistory));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectImage = async (file: File, options?: { autoSubmit?: boolean }) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setError('Format file harus berupa JPG, JPEG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 20MB.');
      return;
    }

    setError(null);
    setQuotaError(null);
    setSelectedImageFile(file);

    try {
      const optimized = await optimizeImageForQuiz(file);
      setSelectedImage(optimized.dataUrl);
      if (options?.autoSubmit && !deepSeekOnlyMode && !isSubmittingRef.current) {
        handleSubmitRef.current(question, optimized.dataUrl);
      }
    } catch (err: any) {
      console.warn('Image optimization fallback:', err);
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setSelectedImage(dataUrl);
        if (options?.autoSubmit && dataUrl && !deepSeekOnlyMode && !isSubmittingRef.current) {
          handleSubmitRef.current(question, dataUrl);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setSelectedImageFile(null);
  };

  // Compute stats using true client total latency when available
  const getResultTotalMs = (item: QuizResult) => item.totalLatencyMs ?? item.latencyMs;
  const stats: QuizStats = {
    totalAnswered: history.length,
    averageLatencyMs:
      history.length > 0
        ? Math.round(history.reduce((acc, curr) => acc + getResultTotalMs(curr), 0) / history.length)
        : 0,
    fastestLatencyMs:
      history.length > 0
        ? Math.min(...history.map((h) => getResultTotalMs(h)))
        : null,
  };

  const handleToggleAutoCopy = () => {
    setAutoCopy((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AUTO_COPY_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleToggleAutoSubmitOnPaste = () => {
    setAutoSubmitOnPaste((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AUTO_PASTE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleToggleAutoVerifyDeepSeek = () => {
    setAutoVerifyDeepSeek((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AUTO_VERIFY_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleToggleDuelMode = () => {
    if (isLoading) return;
    setDuelMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(DUEL_MODE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleToggleAutoSpeak = () => {
    setAutoSpeak((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeaking();
      }
      try {
        localStorage.setItem(AUTO_SPEAK_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleScreenCapture = async () => {
    if (isLoading || deepSeekOnlyMode) return;
    try {
      const file = await captureSingleScreenFrame();
      if (file) {
        await handleSelectImage(file, { autoSubmit: true });
      }
    } catch (err: any) {
      setError(err?.message || 'Gagal menangkap layar.');
    }
  };

  const handleToggleDeepSeekOnly = () => {
    if (isLoading) return;
    setDeepSeekOnlyMode((prev) => {
      const next = !prev;
      setError(null);
      setQuotaError(null);
      setRequestTiming(null);
      setLiveElapsedMs(0);
      setClipboardStatus('IDLE');
      setThreadMessages([]);
      setCurrentResult(next ? deepSeekHistory[0] || null : history[0] || null);
      return next;
    });
  };

  const handleNewChat = () => {
    setActiveTab('console');
    setThreadMessages([]);
    setCurrentResult(null);
    setError(null);
    setQuotaError(null);
    setRequestTiming(null);
    setLiveElapsedMs(0);
    setClipboardStatus('IDLE');
    window.setTimeout(() => {
      (document.getElementById('question-textarea') as HTMLTextAreaElement | null)?.focus();
    }, 30);
  };

  const handleSelectHistoryItem = (item: QuizResult) => {
    setActiveTab('console');
    setError(null);
    setQuotaError(null);
    setRequestTiming(null);
    setCurrentResult(item);
    setThreadMessages([item]);
  };

  const handleCancelRequest = () => {
    if (!isLoading) return;
    const stopPerf = performance.now();
    const cancelledElapsedMs =
      requestStartPerfRef.current !== null
        ? Math.max(0, Math.round(stopPerf - requestStartPerfRef.current))
        : 0;

    // Invalidate current request ID immediately so late responses cannot overwrite state
    activeRequestIdRef.current += 1;
    abortReasonRef.current = 'user';
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    verifyAbortControllerRef.current?.abort();
    verifyAbortControllerRef.current = null;
    requestStartPerfRef.current = null;

    isSubmittingRef.current = false;
    setIsLoading(false);
    setStreamingPreview(null);
    setLiveElapsedMs(cancelledElapsedMs);
    setClipboardStatus('NO ANSWER');
    setRequestTiming((prev) => ({
      status: 'CANCELLED',
      totalLatencyMs: cancelledElapsedMs,
      engine: prev?.engine,
      providerDisplay: prev?.providerDisplay,
      liveApi: prev?.liveApi,
      question: prev?.question,
      errorMessage: 'Permintaan dibatalkan sebelum jawaban diterima.',
    }));
  };

  const handleSubmit = async (overrideQuestion?: string, overrideImage?: string) => {
    const queryToSubmit = (typeof overrideQuestion === 'string' ? overrideQuestion : question).trim();
    const activeImage = typeof overrideImage === 'string' ? overrideImage : selectedImage;
    if (!queryToSubmit && !activeImage) return;

    if (deepSeekOnlyMode && activeImage) {
      setError('DeepSeek Only Live Test Mode hanya mendukung input teks langsung (tanpa fallback ke Gemini Vision).');
      return;
    }

    // If a request is already inflight and caller forces a new query, supersede cleanly so timers never mix
    if (isSubmittingRef.current || isLoading) {
      if (typeof overrideQuestion !== 'string' && typeof overrideImage !== 'string') {
        return;
      }
      abortReasonRef.current = 'superseded';
      abortControllerRef.current?.abort();
    }

    // Increment request ID monotonically to defeat race conditions & cancel any prior background verification
    const thisRequestId = ++activeRequestIdRef.current;
    verifyAbortControllerRef.current?.abort();
    verifyAbortControllerRef.current = null;

    // Record submitted query so Focus Auto-Solve won't re-trigger on the same clipboard text
    if (queryToSubmit) {
      lastProcessedClipboardRef.current = queryToSubmit;
    }

    // Reset & start high-precision client timer right at submission
    const requestStartPerf = performance.now();
    requestStartPerfRef.current = requestStartPerf;
    abortReasonRef.current = null;

    // INSTANT 0-2ms BROWSER FAST PATH (active in AUTO & Duel Mode; skipped in isolated DeepSeek Only or image queries)
    if (!deepSeekOnlyMode && !activeImage && queryToSubmit && mode !== 'LOKAL KETAT') {
      const instantHit = tryInstantClientSolve(queryToSubmit, mode);
      if (instantHit) {
        const instantMs = Math.max(1, Math.round(performance.now() - requestStartPerf));
        const validation = validateFinalOutput(instantHit.answer, instantHit.category);
        if (validation.isValid && validation.sanitizedAnswer.length > 0) {
          requestStartPerfRef.current = null;
          setLiveElapsedMs(instantMs);
          setError(null);
          setQuotaError(null);

          const instantResult: QuizResult = {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            question: queryToSubmit,
            answer: validation.sanitizedAnswer,
            explanation: stripIrrelevantMisconception(queryToSubmit, instantHit.explanation),
            category: instantHit.category,
            mode,
            detectedType: instantHit.detectedType,
            confidence: instantHit.confidence,
            engine: instantHit.engine,
            latencyMs: instantMs,
            totalLatencyMs: instantMs,
            timestamp: new Date().toISOString(),
            modelUsed: instantHit.modelUsed,
            fallbackUsed: false,
            cached: instantHit.cached,
            tag: null,
          };

          setRequestTiming({
            status: 'SUCCESS',
            totalLatencyMs: instantMs,
            engine: instantHit.engine,
            modelUsed: instantHit.modelUsed,
            fallbackUsed: false,
            cached: instantHit.cached,
            question: queryToSubmit,
          });
          setCurrentResult(instantResult);
          setThreadMessages((prev) => [...prev, instantResult].slice(-50));
          saveHistory([instantResult, ...history]);
          setQuestion('');
          soundEffects.playSuccessDing();
          if (autoSpeak) {
            speakText(validation.sanitizedAnswer);
          }

          if (autoCopy) {
            const formatted = formatAnswerForDiscord(
              validation.sanitizedAnswer,
              discordCopyFormatRef.current,
              instantHit.category
            );
            lastProcessedClipboardRef.current = formatted;
            const copySuccess = await safeCopyToClipboard(formatted, getPreferredClipboardDoc());
            if (thisRequestId === activeRequestIdRef.current) {
              setClipboardStatus(copySuccess ? 'COPIED' : 'ANSWER READY');
            }
          } else {
            setClipboardStatus('ANSWER READY');
          }
          return;
        }
      }
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = window.setTimeout(() => {
      if (thisRequestId === activeRequestIdRef.current) {
        abortReasonRef.current = 'timeout';
        controller.abort();
      }
    }, CLIENT_REQUEST_TIMEOUT_MS);

    const useDuelEndpoint = duelMode && !deepSeekOnlyMode && !activeImage && Boolean(queryToSubmit);

    isSubmittingRef.current = true;
    setIsLoading(true);
    setStreamingPreview(null);
    setLiveElapsedMs(0);
    setRequestTiming({
      status: 'RUNNING',
      totalLatencyMs: 0,
      ...(deepSeekOnlyMode
        ? {
            engine: 'DEEPSEEK',
            providerDisplay: 'DEEPSEEK V4 FLASH',
            liveApi: true,
            deepSeekStatus: 'MENUNGGU DEEPSEEK',
          }
        : useDuelEndpoint
        ? {
            duelMode: true,
            providerDisplay: 'GROQ vs DEEPSEEK PARALEL',
            liveApi: true,
          }
        : {}),
      question:
        queryToSubmit ||
        (mode === 'TEBAK LOGO'
          ? 'Tebak Logo (Gambar)'
          : mode === 'TEBAK LIRIK'
          ? 'Tebak Lirik (Gambar)'
          : mode === 'SOAL GAMBAR'
          ? 'Soal Gambar'
          : 'Analisis Gambar'),
    });
    setClipboardStatus('PROCESSING');
    setError(null);
    setQuotaError(null);

    // On mobile, prepare scroll
    if (window.innerWidth < 1024) {
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }

    try {
      let responseOk = false;
      let responseStatus = 200;
      let json: any = null;

      // Consume speculative prefetch if it matches the exact submitted production text query
      const prefetchKey = `${mode}::${queryToSubmit}`;
      const activePrefetch = !deepSeekOnlyMode && !useDuelEndpoint && !activeImage ? prefetchRef.current : null;
      if (activePrefetch && activePrefetch.key === prefetchKey) {
        prefetchRef.current = null;
        const onAbortPrefetch = () => activePrefetch.controller.abort();
        controller.signal.addEventListener('abort', onAbortPrefetch, { once: true });
        if (activePrefetch.latestPartial && thisRequestId === activeRequestIdRef.current) {
          setStreamingPreview(activePrefetch.latestPartial);
        }
        activePrefetch.onPartial = (partialObj) => {
          if (thisRequestId === activeRequestIdRef.current) {
            setStreamingPreview(partialObj);
          }
        };
        try {
          const prefetched = await activePrefetch.promise;
          if (thisRequestId !== activeRequestIdRef.current) {
            return;
          }
          if (controller.signal.aborted) {
            throw new DOMException('Permintaan dibatalkan.', 'AbortError');
          }
          if (prefetched?.status === 401) {
            return;
          }
          if (prefetched && prefetched.json) {
            responseOk = prefetched.ok;
            responseStatus = prefetched.status;
            json = prefetched.json;
          }
        } finally {
          activePrefetch.onPartial = null;
          controller.signal.removeEventListener('abort', onAbortPrefetch);
        }
      } else if (prefetchRef.current) {
        prefetchRef.current.controller.abort();
        prefetchRef.current = null;
      }

      if (!json) {
        if (deepSeekOnlyMode) {
          const response = await authFetch('/api/cerdas-cermat/deepseek-only', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            cache: 'no-store',
            signal: controller.signal,
            body: JSON.stringify({ question: queryToSubmit, mode, sessionId: getTabSessionId() }),
          });
          if (response.status === 401) return;
          responseOk = response.ok;
          responseStatus = response.status;
          json = await response.json();
        } else if (useDuelEndpoint) {
          const response = await authFetch('/api/cerdas-cermat/duel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            cache: 'no-store',
            signal: controller.signal,
            body: JSON.stringify({ question: queryToSubmit, mode, sessionId: getTabSessionId() }),
          });
          if (response.status === 401) return;
          responseOk = response.ok;
          responseStatus = response.status;
          json = await response.json();
        } else {
          // Real-Time SSE Streaming Endpoint (streams early `"answer"` tokens from Groq / DeepSeek)
          const response = await authFetch('/api/cerdas-cermat/stream', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'text/event-stream',
            },
            signal: controller.signal,
            body: JSON.stringify({
              question: queryToSubmit,
              mode,
              image: activeImage || undefined,
              autoVerify: autoVerifyDeepSeek,
              fastAnswerOnly,
              sessionId: getTabSessionId(),
              clientTurns: recentClientTurns(),
            }),
          });
          if (response.status === 401) return;

          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('text/event-stream') && response.body) {
            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let sseBuffer = '';
            let currentEvent = 'message';

            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              sseBuffer += decoder.decode(value, { stream: true });

              const blocks = sseBuffer.split('\n\n');
              sseBuffer = blocks.pop() ?? '';

              for (const block of blocks) {
                const lines = block.split('\n');
                currentEvent = 'message';
                let dataLine = '';
                for (const line of lines) {
                  if (line.startsWith('event:')) {
                    currentEvent = line.slice(6).trim();
                  } else if (line.startsWith('data:')) {
                    dataLine += line.slice(5).trim();
                  }
                }
                if (!dataLine) continue;
                try {
                  const parsed = JSON.parse(dataLine);
                  if (currentEvent === 'partial') {
                    if (thisRequestId === activeRequestIdRef.current && parsed?.answer) {
                      setStreamingPreview({
                        answer: String(parsed.answer),
                        engine: parsed.engine,
                        providerDisplay: parsed.providerDisplay,
                        complete: Boolean(parsed.complete),
                      });
                    }
                  } else if (currentEvent === 'final') {
                    responseOk = true;
                    responseStatus = 200;
                    json = parsed;
                  } else if (currentEvent === 'error') {
                    responseOk = false;
                    responseStatus = typeof parsed?.status === 'number' ? parsed.status : 500;
                    json = parsed;
                  }
                } catch {
                  // Ignore malformed SSE chunk
                }
              }
            }
            if (!json) {
              responseOk = false;
              responseStatus = 500;
              json = { success: false, error: 'Stream ditutup sebelum jawaban final diterima.' };
            }
          } else {
            responseOk = response.ok;
            responseStatus = response.status;
            json = await response.json();
          }
        }
      }

      // Stop precision timer immediately when final response payload arrives (before clipboard/scroll/animations)
      const measuredTotalMs = Math.max(0, Math.round(performance.now() - requestStartPerf));

      // Anti-Stale Guard: if a newer request or cancellation happened while inflight, discard!
      if (thisRequestId !== activeRequestIdRef.current) {
        console.warn(`[ANTI-STALE] Discarding stale response #${thisRequestId} (Current active is #${activeRequestIdRef.current})`);
        return;
      }

      requestStartPerfRef.current = null;
      setLiveElapsedMs(measuredTotalMs);

      const notifyLedgerUpdated = () => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cerdas-cermat:ledger-updated'));
        }
      };

      if (deepSeekOnlyMode) {
        notifyLedgerUpdated();
        if (!responseOk || !json.success) {
          const isTimeout =
            responseStatus === 504 || Boolean(json.isTimeout) || json.errorType === 'TIMEOUT';
          const dsErrMsg = json.error || 'DeepSeek V4 Flash gagal merespons.';
          setError(dsErrMsg);
          setRequestTiming({
            status: isTimeout ? 'TIMEOUT' : 'ERROR',
            totalLatencyMs: measuredTotalMs,
            providerLatencyMs: json?.data?.providerLatencyMs,
            promptTokens: typeof json?.data?.promptTokens === 'number' ? json.data.promptTokens : undefined,
            completionTokens: typeof json?.data?.completionTokens === 'number' ? json.data.completionTokens : undefined,
            reasoningTokens: typeof json?.data?.reasoningTokens === 'number' ? json.data.reasoningTokens : undefined,
            totalTokens: typeof json?.data?.totalTokens === 'number' ? json.data.totalTokens : undefined,
            billedTokens: typeof json?.data?.billedTokens === 'number' ? json.data.billedTokens : undefined,
            requestId: typeof json?.data?.requestId === 'string' ? json.data.requestId : undefined,
            engine: 'DEEPSEEK',
            modelUsed: json?.data?.modelUsed || 'deepseek-v4-flash',
            providerDisplay: 'DEEPSEEK V4 FLASH',
            fallbackUsed: false,
            cached: false,
            liveApi: true,
            deepSeekStatus: isTimeout ? 'TIMEOUT' : 'GAGAL',
            httpStatus: responseStatus,
            question: queryToSubmit,
            errorMessage: dsErrMsg,
          });
          setClipboardStatus('NO ANSWER');
          return;
        }

        const validation = validateFinalOutput(json.data.answer, json.data.category);
        const dsResult: QuizResult = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          question: json.data.question || queryToSubmit,
          answer: validation.isValid ? validation.sanitizedAnswer : json.data.answer,
          explanation: stripIrrelevantMisconception(queryToSubmit, json.data.explanation || ''),
          category: json.data.category || 'FAKTUAL',
          mode: json.data.mode || mode,
          detectedType: json.data.detectedType || 'FAKTUAL',
          confidence: typeof json.data.confidence === 'number' ? json.data.confidence : 95,
          engine: 'DEEPSEEK',
          latencyMs: json.data.latencyMs,
          totalLatencyMs: measuredTotalMs,
          providerLatencyMs: json.data.providerLatencyMs,
          promptTokens: typeof json.data.promptTokens === 'number' ? json.data.promptTokens : undefined,
          completionTokens: typeof json.data.completionTokens === 'number' ? json.data.completionTokens : undefined,
          reasoningTokens: typeof json.data.reasoningTokens === 'number' ? json.data.reasoningTokens : undefined,
          totalTokens: typeof json.data.totalTokens === 'number' ? json.data.totalTokens : undefined,
          billedTokens: typeof json.data.billedTokens === 'number' ? json.data.billedTokens : undefined,
          requestId: typeof json.data.requestId === 'string' ? json.data.requestId : undefined,
          tokenBreakdown: json.data.tokenBreakdown && typeof json.data.tokenBreakdown === 'object' ? json.data.tokenBreakdown : undefined,
          timestamp: json.data.timestamp || new Date().toISOString(),
          modelUsed: json.data.modelUsed || 'deepseek-v4-flash',
          providerDisplay: 'DEEPSEEK V4 FLASH',
          fallbackUsed: false,
          cached: false,
          liveApi: true,
          deepSeekStatus: 'BERHASIL',
          searchEngineUsed: json.data.searchEngineUsed,
          webSearchResults: Array.isArray(json.data.webSearchResults) ? json.data.webSearchResults : undefined,
          tag: null,
        };

        setRequestTiming({
          status: 'SUCCESS',
          totalLatencyMs: measuredTotalMs,
          providerLatencyMs: json.data.providerLatencyMs,
          promptTokens: dsResult.promptTokens,
          completionTokens: dsResult.completionTokens,
          reasoningTokens: dsResult.reasoningTokens,
          totalTokens: dsResult.totalTokens,
          billedTokens: dsResult.billedTokens,
          requestId: dsResult.requestId,
          engine: 'DEEPSEEK',
          modelUsed: dsResult.modelUsed,
          providerDisplay: 'DEEPSEEK V4 FLASH',
          fallbackUsed: false,
          cached: false,
          liveApi: true,
          deepSeekStatus: 'BERHASIL',
          question: dsResult.question,
        });

        setCurrentResult(dsResult);
        setThreadMessages((prev) => [...prev, dsResult].slice(-50));
        setDeepSeekHistory((prev) => [dsResult, ...prev].slice(0, 50));
        setQuestion('');
        soundEffects.playSuccessDing();

        if (dsResult.answer && dsResult.answer.trim().length > 0) {
          if (autoCopy) {
            const formatted = formatAnswerForDiscord(
              dsResult.answer,
              discordCopyFormatRef.current,
              dsResult.category
            );
            lastProcessedClipboardRef.current = formatted;
            const copySuccess = await safeCopyToClipboard(formatted, getPreferredClipboardDoc());
            if (thisRequestId === activeRequestIdRef.current) {
              setClipboardStatus(copySuccess ? 'COPIED' : 'ANSWER READY');
            }
          } else {
            setClipboardStatus('ANSWER READY');
          }
        } else {
          setClipboardStatus('NO ANSWER');
        }

        if (window.innerWidth < 1024) {
          setTimeout(() => {
            resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 150);
        }
        return;
      }

      if (responseStatus === 429 || json.errorType === 'QUOTA_EXCEEDED' || json.errorType === 'RATE_LIMIT') {
        notifyLedgerUpdated();
        const quotaMsg = json.error || 'Quota AI sedang habis. Coba lagi nanti.';
        setQuotaError({
          message: quotaMsg,
          detail: json.detail || 'Semua model AI saat ini mencapai batas penggunaan.',
        });
        setRequestTiming({
          status: 'QUOTA_EXCEEDED',
          totalLatencyMs: measuredTotalMs,
          question: queryToSubmit,
          errorMessage: quotaMsg,
        });
        setClipboardStatus('NO ANSWER');
        return;
      }

      if (!responseOk || !json.success) {
        setClipboardStatus('NO ANSWER');
        const err = new Error(json.error || 'Terjadi kesalahan saat memproses jawaban.') as Error & {
          measuredTotalMs?: number;
        };
        err.measuredTotalMs = measuredTotalMs;
        throw err;
      }

      const rawAnswer = json.data.answer;
      const category = json.data.category;
      const isExternalFailure = json.data.knowledgeGapStatus === 'EXTERNAL_FAILURE' || json.data.detectedType === 'EXTERNAL_FAILURE';

      if (isExternalFailure) {
        notifyLedgerUpdated();
        setRequestTiming({
          status: 'ERROR',
          totalLatencyMs: measuredTotalMs,
          providerLatencyMs: json.data.providerLatencyMs,
          searchLatencyMs: json.data.searchLatencyMs,
          engine: json.data.engine,
          modelUsed: json.data.modelUsed,
          fallbackUsed: Boolean(json.data.fallbackUsed),
          fallbackFrom: json.data.fallbackFrom,
          question: json.data.question || queryToSubmit,
          errorMessage: json.data.answer || 'Layanan AI gagal merespons.',
        });
        setError(json.data.answer || 'Semua model AI gagal merespons.');
        setClipboardStatus('NO ANSWER');
        return;
      }

      // Validate output through fail-safe and normalization pipeline
      const validation = validateFinalOutput(rawAnswer, category);

      const isDuelPayload = Boolean(json.data.duelMode && Array.isArray(json.data.duelCandidates));
      const duelCandidates: DuelCandidate[] | undefined = isDuelPayload ? json.data.duelCandidates : undefined;
      const duelAgreed = isDuelPayload ? Boolean(json.data.agreed) : false;
      const shouldAutoVerify =
        autoVerifyDeepSeek &&
        !isDuelPayload &&
        !deepSeekOnlyMode &&
        !activeImage &&
        (json.data.engine === 'GROQ' || json.data.engine === 'DEEPSEEK') &&
        mode !== 'LOKAL KETAT' &&
        Boolean(json.data.verifyEligible) &&
        !json.data.cached &&
        validation.isValid &&
        validation.sanitizedAnswer.length > 0;

      const selectedJudgeCand =
        isDuelPayload && !duelAgreed && duelCandidates
          ? duelCandidates.find((c) => c.isJudgeWinner) || null
          : null;

      if (!json.data.cached && json.data.engine !== 'LOCAL') {
        notifyLedgerUpdated();
      }

      const result: QuizResult = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        question: json.data.question,
        imagePreview: activeImage || undefined,
        answer: validation.isValid ? validation.sanitizedAnswer : '',
        explanation: stripIrrelevantMisconception(queryToSubmit, json.data.explanation),
        category: json.data.category,
        mode: json.data.mode,
        detectedType: json.data.detectedType,
        confidence: json.data.confidence,
        engine: json.data.engine,
        latencyMs: json.data.latencyMs,
        totalLatencyMs: measuredTotalMs,
        providerLatencyMs: json.data.providerLatencyMs,
        searchLatencyMs: json.data.searchLatencyMs,
        promptTokens: typeof json.data.promptTokens === 'number' ? json.data.promptTokens : undefined,
        completionTokens: typeof json.data.completionTokens === 'number' ? json.data.completionTokens : undefined,
        reasoningTokens: typeof json.data.reasoningTokens === 'number' ? json.data.reasoningTokens : undefined,
        totalTokens: typeof json.data.totalTokens === 'number' ? json.data.totalTokens : undefined,
        billedTokens: typeof json.data.billedTokens === 'number' ? json.data.billedTokens : undefined,
        requestId: typeof json.data.requestId === 'string' ? json.data.requestId : undefined,
        tokenBreakdown: json.data.tokenBreakdown && typeof json.data.tokenBreakdown === 'object' ? json.data.tokenBreakdown : undefined,
        timestamp: json.data.timestamp,
        modelUsed: json.data.modelUsed,
        providerDisplay: json.data.providerDisplay,
        fallbackUsed: json.data.fallbackUsed,
        fallbackFrom: json.data.fallbackFrom,
        cached: json.data.cached,
        duelMode: isDuelPayload,
        duelCandidates,
        selectedDuelCandidateId: isDuelPayload && duelAgreed ? duelCandidates?.[0]?.id : selectedJudgeCand?.id,
        consensusStatus: json.data.consensusStatus ?? null,
        consensusProviders: Array.isArray(json.data.consensusProviders) ? json.data.consensusProviders : undefined,
        alternativeAnswer: json.data.alternativeAnswer,
        alternativeProvider: json.data.alternativeProvider,
        judgeProvider: json.data.judgeProvider,
        knowledgeGapStatus: json.data.knowledgeGapStatus,
        isTrapQuestion: json.data.isTrapQuestion,
        trapWarning: stripIrrelevantTrapWarning(queryToSubmit, { trapWarning: json.data.trapWarning }).trapWarning,
        parsedQuestion: json.data.parsedQuestion,
        verifyEligible: shouldAutoVerify,
        verificationStatus: shouldAutoVerify
          ? 'VERIFYING'
          : isDuelPayload && (duelAgreed || json.data.consensusStatus === 'TIE_BROKEN')
          ? 'VERIFIED'
          : null,
        searchEngineUsed: json.data.searchEngineUsed,
        webSearchResults: Array.isArray(json.data.webSearchResults) ? json.data.webSearchResults : undefined,
        tag: null,
      };

      setRequestTiming({
        status: 'SUCCESS',
        totalLatencyMs: measuredTotalMs,
        providerLatencyMs: json.data.providerLatencyMs,
        searchLatencyMs: json.data.searchLatencyMs,
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        reasoningTokens: result.reasoningTokens,
        totalTokens: result.totalTokens,
        billedTokens: result.billedTokens,
        requestId: result.requestId,
        engine: json.data.engine,
        modelUsed: json.data.modelUsed,
        providerDisplay: json.data.providerDisplay,
        fallbackUsed: json.data.fallbackUsed,
        fallbackFrom: json.data.fallbackFrom,
        cached: json.data.cached,
        duelMode: isDuelPayload,
        question: json.data.question,
      });

      setCurrentResult(result);
      setThreadMessages((prev) => [...prev, result].slice(-50));
      saveHistory([result, ...history]);
      if (
        !activeImage &&
        queryToSubmit &&
        validation.isValid &&
        validation.sanitizedAnswer.length > 0 &&
        (!isDuelPayload || duelAgreed || json.data.consensusStatus === 'TIE_BROKEN') &&
        // Fondasi v1.4.36: cache browser sesudah verify selesai, bukan sebelum.
        !shouldAutoVerify
      ) {
        saveToInstantCache(queryToSubmit, mode, result);
      }
      setQuestion('');
      setSelectedImage(null);
      setSelectedImageFile(null);

      // Silent Dual-Stage Background Auto-Verification:
      // Fast Groq answer is already on screen (~0.25s); DeepSeek (pre-fired in parallel on server!) verifies & auto-corrects if needed.
      if (shouldAutoVerify) {
        const verifyController = new AbortController();
        verifyAbortControllerRef.current = verifyController;
        const fastAnswerSnapshot = result.answer;
        const resultIdSnapshot = result.id;

        authFetch('/api/cerdas-cermat/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: verifyController.signal,
          body: JSON.stringify({
            question: queryToSubmit,
            mode,
            fastAnswer: fastAnswerSnapshot,
            primaryEngine: json.data.engine,
            verifyJobId: json.data.verifyJobId,
            sessionId: getTabSessionId(),
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then(async (verifyJson) => {
            notifyLedgerUpdated();
            if (thisRequestId !== activeRequestIdRef.current) return;
            if (!verifyJson?.success || !verifyJson?.data?.verifiedAnswer) {
              setCurrentResult((prev) =>
                prev && prev.id === resultIdSnapshot ? { ...prev, verificationStatus: null } : prev
              );
              setThreadMessages((prev) =>
                prev.map((m) => (m.id === resultIdSnapshot ? { ...m, verificationStatus: null } : m))
              );
              return;
            }

            const vData = verifyJson.data;
            const mergeVerifyTokens = (base: QuizResult) => {
              const vPrompt = typeof vData.promptTokens === 'number' ? vData.promptTokens : 0;
              const vComp = typeof vData.completionTokens === 'number' ? vData.completionTokens : 0;
              const vReas = typeof vData.reasoningTokens === 'number' ? vData.reasoningTokens : 0;
              const vTot = typeof vData.totalTokens === 'number' ? vData.totalTokens : (vPrompt + vComp + vReas);
              const vBilled = typeof vData.billedTokens === 'number' ? vData.billedTokens : vTot;
              if (vTot <= 0 && vBilled <= 0) return {};
              const nextModels = Array.from(new Set([...(base.tokenBreakdown?.models || []), vData.modelUsed || 'deepseek-v4-flash']));
              return {
                promptTokens: (base.promptTokens || 0) + vPrompt,
                completionTokens: (base.completionTokens || 0) + vComp,
                reasoningTokens: (base.reasoningTokens || 0) + vReas,
                totalTokens: (base.totalTokens || 0) + vTot,
                billedTokens: (base.billedTokens || base.totalTokens || 0) + vBilled,
                tokenBreakdown: {
                  calls: (base.tokenBreakdown?.calls || 1) + 1,
                  models: nextModels,
                  bangunWebTokens: (base.tokenBreakdown?.bangunWebTokens || 0) + (vData.engine === 'DEEPSEEK' ? vBilled : 0),
                  groqTokens: (base.tokenBreakdown?.groqTokens || 0) + (vData.engine === 'GROQ' ? vTot : 0),
                },
              };
            };

            if (vData.agreed) {
              const patchAgreed = (m: QuizResult): QuizResult => ({
                ...m,
                ...mergeVerifyTokens(m),
                verificationStatus: 'VERIFIED',
                consensusStatus: vData.consensusStatus || 'AGREED',
                consensusProviders: Array.isArray(vData.consensusProviders)
                  ? vData.consensusProviders
                  : ['GROQ', 'DEEPSEEK V4 FLASH'],
              });
              setCurrentResult((prev) =>
                prev && prev.id === resultIdSnapshot ? patchAgreed(prev) : prev
              );
              setThreadMessages((prev) =>
                prev.map((m) => (m.id === resultIdSnapshot ? patchAgreed(m) : m))
              );
              return;
            }

            // Case 2: 3rd Judge sided with Groq (2-vs-1 tie-breaker kept fast answer!)
            if (vData.winnerEngine === result.engine && vData.consensusStatus === 'TIE_BROKEN') {
              const keptResult: QuizResult = {
                ...result,
                ...mergeVerifyTokens(result),
                verificationStatus: 'VERIFIED',
                consensusStatus: 'TIE_BROKEN',
                consensusProviders: Array.isArray(vData.consensusProviders)
                  ? vData.consensusProviders
                  : ['GROQ', 'GEMINI FLASH'],
                alternativeAnswer: vData.alternativeAnswer,
                alternativeProvider: vData.alternativeProvider || 'DEEPSEEK V4 FLASH',
                judgeProvider: vData.judgeProvider || 'GEMINI FLASH',
                explanation: vData.explanation || result.explanation,
                ...(vData.searchEngineUsed ? { searchEngineUsed: vData.searchEngineUsed } : {}),
                ...(Array.isArray(vData.webSearchResults) ? { webSearchResults: vData.webSearchResults } : {}),
              };
              setCurrentResult((prev) => (prev && prev.id === resultIdSnapshot ? keptResult : prev));
              setThreadMessages((prev) =>
                prev.map((m) => (m.id === resultIdSnapshot ? keptResult : m))
              );
              setHistory((prevHist) => {
                const updated = prevHist.map((item) => (item.id === resultIdSnapshot ? keptResult : item));
                try {
                  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.slice(0, 100)));
                } catch {
                  // Ignore storage errors
                }
                return updated;
              });
              return;
            }

            const verifiedValidation = validateFinalOutput(vData.verifiedAnswer, vData.category || result.category);
            if (!verifiedValidation.isValid || !verifiedValidation.sanitizedAnswer) {
              setCurrentResult((prev) =>
                prev && prev.id === resultIdSnapshot ? { ...prev, ...mergeVerifyTokens(prev), verificationStatus: 'VERIFIED' } : prev
              );
              setThreadMessages((prev) =>
                prev.map((m) => (m.id === resultIdSnapshot ? { ...m, ...mergeVerifyTokens(m), verificationStatus: 'VERIFIED' } : m))
              );
              return;
            }

            const correctedAnswer = verifiedValidation.sanitizedAnswer;
            const upgradedResult: QuizResult = {
              ...result,
              ...mergeVerifyTokens(result),
              answer: correctedAnswer,
              explanation: vData.explanation || result.explanation,
              engine: (vData.engine === 'GROQ' || vData.engine === 'DEEPSEEK' ? vData.engine : 'DEEPSEEK') as QuizResult['engine'],
              modelUsed: vData.modelUsed || 'deepseek-v4-flash',
              providerDisplay: vData.providerDisplay || 'DEEPSEEK V4 FLASH',
              providerLatencyMs: vData.providerLatencyMs ?? result.providerLatencyMs,
              verificationStatus: 'CORRECTED',
              previousFastAnswer: fastAnswerSnapshot,
              consensusStatus: vData.consensusStatus || 'SPLIT',
              consensusProviders: Array.isArray(vData.consensusProviders) ? vData.consensusProviders : undefined,
              alternativeAnswer: vData.alternativeAnswer || fastAnswerSnapshot,
              alternativeProvider: vData.alternativeProvider || 'GROQ',
              judgeProvider: vData.judgeProvider,
              ...(vData.searchEngineUsed ? { searchEngineUsed: vData.searchEngineUsed } : {}),
              ...(Array.isArray(vData.webSearchResults) ? { webSearchResults: vData.webSearchResults } : {}),
            };

            setCurrentResult((prev) => (prev && prev.id === resultIdSnapshot ? upgradedResult : prev));
            setThreadMessages((prev) =>
              prev.map((m) => (m.id === resultIdSnapshot ? upgradedResult : m))
            );
            setHistory((prevHist) => {
              const updated = prevHist.map((item) => (item.id === resultIdSnapshot ? upgradedResult : item));
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.slice(0, 100)));
              } catch {
                // Ignore storage errors
              }
              return updated;
            });
            saveToInstantCache(queryToSubmit, mode, upgradedResult);

            if (autoCopy) {
              const formatted = formatAnswerForDiscord(
                correctedAnswer,
                discordCopyFormatRef.current,
                upgradedResult.category
              );
              lastProcessedClipboardRef.current = formatted;
              const copiedOk = await safeCopyToClipboard(formatted, getPreferredClipboardDoc());
              if (thisRequestId === activeRequestIdRef.current) {
                setClipboardStatus(copiedOk ? 'COPIED' : 'ANSWER READY');
              }
            }
            if (autoSpeak) {
              speakText(correctedAnswer);
            }
          })
          .catch(() => {
            notifyLedgerUpdated();
            if (thisRequestId === activeRequestIdRef.current) {
              setCurrentResult((prev) =>
                prev && prev.id === resultIdSnapshot ? { ...prev, verificationStatus: null } : prev
              );
              setThreadMessages((prev) =>
                prev.map((m) => (m.id === resultIdSnapshot ? { ...m, verificationStatus: null } : m))
              );
            }
          });
      }

      const isDuelSplitChoice =
        isDuelPayload &&
        !duelAgreed &&
        json.data.consensusStatus !== 'TIE_BROKEN' &&
        Array.isArray(duelCandidates) &&
        duelCandidates.length >= 2;

      if (result.isTrapQuestion || isDuelSplitChoice) {
        soundEffects.playTrapAlert();
      } else {
        soundEffects.playSuccessDing();
      }

      // Auto-Copy & Auto-Speak Execution — happens AFTER timer stopped & result displayed
      // When Duel Mode detects disagreement between 2 AIs, wait for user click on Candidate A or B before copying
      if (validation.isValid && validation.sanitizedAnswer.length > 0) {
        if (autoSpeak && !isDuelSplitChoice) {
          speakText(validation.sanitizedAnswer);
        }
        if (autoCopy && !isDuelSplitChoice) {
          const formatted = formatAnswerForDiscord(
            validation.sanitizedAnswer,
            discordCopyFormatRef.current,
            result.category
          );
          lastProcessedClipboardRef.current = formatted;
          const copySuccess = await safeCopyToClipboard(formatted, getPreferredClipboardDoc());
          if (thisRequestId === activeRequestIdRef.current) {
            setClipboardStatus(copySuccess ? 'COPIED' : 'ANSWER READY');
          }
        } else {
          setClipboardStatus('ANSWER READY');
        }
      } else {
        // Fail-safe triggered: NEVER copy placeholder or clear clipboard
        setClipboardStatus('NO ANSWER');
      }

      // Smooth scroll to answer on mobile
      if (window.innerWidth < 1024) {
        setTimeout(() => {
          resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
      }
    } catch (err: any) {
      const measuredAtFailureMs =
        typeof err?.measuredTotalMs === 'number'
          ? err.measuredTotalMs
          : Math.max(0, Math.round(performance.now() - requestStartPerf));

      // Double check anti-stale before mutating error
      if (thisRequestId !== activeRequestIdRef.current) {
        return;
      }

      requestStartPerfRef.current = null;
      setLiveElapsedMs(measuredAtFailureMs);

      const isAbort = err?.name === 'AbortError';
      if (isAbort && (abortReasonRef.current === 'locked' || abortReasonRef.current === 'superseded')) {
        return;
      }
      if (isAbort && abortReasonRef.current === 'user') {
        setRequestTiming({
          status: 'CANCELLED',
          totalLatencyMs: measuredAtFailureMs,
          ...(deepSeekOnlyMode
            ? {
                engine: 'DEEPSEEK',
                providerDisplay: 'DEEPSEEK V4 FLASH',
                liveApi: true,
                deepSeekStatus: 'GAGAL',
              }
            : {}),
          question: queryToSubmit,
          errorMessage: 'Permintaan dibatalkan oleh pengguna.',
        });
        setClipboardStatus('NO ANSWER');
      } else if ((isAbort && abortReasonRef.current === 'timeout') || /timeout/i.test(String(err?.message || ''))) {
        const timeoutMsg = deepSeekOnlyMode
          ? 'Request ke DeepSeek V4 Flash melebihi batas waktu (timeout).'
          : 'Permintaan melebihi batas waktu (timeout).';
        setError(timeoutMsg);
        setRequestTiming({
          status: 'TIMEOUT',
          totalLatencyMs: measuredAtFailureMs,
          ...(deepSeekOnlyMode
            ? {
                engine: 'DEEPSEEK',
                providerDisplay: 'DEEPSEEK V4 FLASH',
                liveApi: true,
                deepSeekStatus: 'TIMEOUT',
                fallbackUsed: false,
                cached: false,
              }
            : {}),
          question: queryToSubmit,
          errorMessage: timeoutMsg,
        });
        setClipboardStatus('NO ANSWER');
      } else {
        console.error('Quiz submit error:', err);
        const failMsg = err?.message || 'Gagal menghubungi server Cerdas Cermat AI.';
        setError(failMsg);
        setRequestTiming({
          status: 'ERROR',
          totalLatencyMs: measuredAtFailureMs,
          ...(deepSeekOnlyMode
            ? {
                engine: 'DEEPSEEK',
                providerDisplay: 'DEEPSEEK V4 FLASH',
                liveApi: true,
                deepSeekStatus: 'GAGAL',
                fallbackUsed: false,
                cached: false,
              }
            : {}),
          question: queryToSubmit,
          errorMessage: failMsg,
        });
        setClipboardStatus('NO ANSWER');
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (thisRequestId === activeRequestIdRef.current) {
        abortControllerRef.current = null;
        setIsLoading(false);
        setStreamingPreview(null);
        isSubmittingRef.current = false;
      }
    }
  };

  const handleToggleTag = (id: string, tag: 'favorite' | 'passed' | 'review') => {
    const updated = history.map((item) => {
      if (item.id === id) {
        const nextTag = item.tag === tag ? null : tag;
        return { ...item, tag: nextTag };
      }
      return item;
    });
    saveHistory(updated);
    setThreadMessages((prev) =>
      prev.map((item) => (item.id === id ? { ...item, tag: item.tag === tag ? null : tag } : item))
    );
    if (currentResult && currentResult.id === id) {
      setCurrentResult({
        ...currentResult,
        tag: currentResult.tag === tag ? null : tag,
      });
    }
  };

  const handleSelectDuelCandidate = async (resultId: string, candidate: DuelCandidate) => {
    const cleanCandidateAnswer = candidate.answer.trim();
    if (!cleanCandidateAnswer) return;

    const targetRes =
      threadMessages.find((m) => m.id === resultId) ||
      (currentResult?.id === resultId ? currentResult : null);
    const category = targetRes?.category || 'FAKTUAL';
    const validated = validateFinalOutput(cleanCandidateAnswer, category);
    const chosenAnswer = validated.isValid && validated.sanitizedAnswer
      ? validated.sanitizedAnswer
      : cleanCandidateAnswer;

    const patchItem = (item: QuizResult): QuizResult =>
      item.id === resultId
        ? {
            ...item,
            answer: chosenAnswer,
            selectedDuelCandidateId: candidate.id,
            providerDisplay: candidate.providerDisplay,
            modelUsed: candidate.modelUsed || item.modelUsed,
          }
        : item;

    if (currentResult && currentResult.id === resultId) {
      setCurrentResult(patchItem(currentResult));
    }
    setThreadMessages((prev) => prev.map(patchItem));
    saveHistory(history.map(patchItem));

    const formatted = formatAnswerForDiscord(chosenAnswer, discordCopyFormatRef.current, category);
    lastProcessedClipboardRef.current = formatted;
    const copied = await safeCopyToClipboard(formatted, getPreferredClipboardDoc());
    if (copied) {
      setClipboardStatus('COPIED');
      soundEffects.playSuccessDing();
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    const updated = history.filter((item) => item.id !== id);
    saveHistory(updated);
    setThreadMessages((prev) => prev.filter((item) => item.id !== id));
    if (currentResult && currentResult.id === id) {
      setCurrentResult(updated[0] || null);
    }
  };

  const handleClearHistory = () => {
    saveHistory([]);
    setThreadMessages([]);
    setCurrentResult(null);
  };

  // Global Ctrl+V Paste Listener on Console tab so users can paste anywhere without clicking the textarea first
  const handleSubmitRef = useRef(handleSubmit);
  handleSubmitRef.current = handleSubmit;

  useEffect(() => {
    const onGlobalPaste = (e: ClipboardEvent) => {
      if (activeTab !== 'console' || isErrorPanelOpen || commandPaletteOpen || isLoading) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.isContentEditable)
      ) {
        return; // Let native textarea handlePaste handle it cleanly
      }

      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            const file = items[i].getAsFile();
            if (file) {
              e.preventDefault();
              handleSelectImage(file, { autoSubmit: autoSubmitOnPaste && !deepSeekOnlyMode });
              return;
            }
          }
        }
      }

      const pastedText = (e.clipboardData?.getData('text/plain') || '').trim();
      if (pastedText.length >= 2) {
        e.preventDefault();
        const { cleaned } = cleanDiscordPaste(pastedText);
        const finalText = cleaned || pastedText;
        setQuestion(finalText);
        if (autoSubmitOnPaste) {
          handleSubmitRef.current(finalText);
        }
      }
    };

    window.addEventListener('paste', onGlobalPaste);
    const pipWin = pipState?.win && !pipState.win.closed ? pipState.win : null;
    pipWin?.addEventListener('paste', onGlobalPaste);
    return () => {
      window.removeEventListener('paste', onGlobalPaste);
      pipWin?.removeEventListener('paste', onGlobalPaste);
    };
  }, [activeTab, isErrorPanelOpen, commandPaletteOpen, isLoading, autoSubmitOnPaste, deepSeekOnlyMode, pipState]);

  const handleToggleAutoFocusClipboard = async () => {
    if (autoFocusClipboard) {
      setAutoFocusClipboard(false);
      setFocusClipboardError(null);
      try {
        localStorage.setItem(AUTO_FOCUS_CLIPBOARD_STORAGE_KEY, 'false');
      } catch {
        // Ignore storage errors
      }
      return;
    }

    const doc = getPreferredClipboardDoc();
    const win = doc.defaultView || window;
    const clip = win.navigator?.clipboard || navigator.clipboard;
    if (!clip || typeof clip.readText !== 'function') {
      setFocusClipboardError('Browser ini belum mendukung baca clipboard otomatis. Gunakan Chrome/Edge desktop.');
      return;
    }

    try {
      // Prime permission inside user click gesture & snapshot current clipboard so stale text isn't auto-sent
      const currentText = (await clip.readText()).trim();
      if (currentText) {
        lastProcessedClipboardRef.current = currentText;
      }
      setFocusClipboardError(null);
      setAutoFocusClipboard(true);
      try {
        localStorage.setItem(AUTO_FOCUS_CLIPBOARD_STORAGE_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
    } catch {
      setAutoFocusClipboard(false);
      setFocusClipboardError(
        'Izin baca clipboard ditolak browser. Klik ikon gembok/izin di address bar -> izinkan Clipboard lalu aktifkan lagi.'
      );
      try {
        localStorage.setItem(AUTO_FOCUS_CLIPBOARD_STORAGE_KEY, 'false');
      } catch {
        // Ignore storage errors
      }
    }
  };

  // Focus-Triggered Auto-Solve: when returning from Discord (Alt+Tab or clicking Pop-out),
  // read new clipboard text automatically, clean Discord noise, solve, and Auto-Copy answer back!
  useEffect(() => {
    if (!autoFocusClipboard) return;

    const isKnownGeneratedAnswer = (rawClip: string, finalText: string): boolean => {
      const normRaw = rawClip.trim().toLowerCase().replace(/\s+/g, ' ');
      const normFinal = finalText.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!normRaw && !normFinal) return false;

      if (isAppCopiedText(rawClip) || isAppCopiedText(finalText)) {
        return true;
      }

      const matchesCandidateText = (ans?: string, category?: string): boolean => {
        const cleanAns = (ans || '').trim();
        if (!cleanAns) return false;
        const variants = [
          cleanAns,
          formatAnswerForDiscord(cleanAns, 'NORMAL', category),
          formatAnswerForDiscord(cleanAns, 'UPPERCASE', category),
          formatAnswerForDiscord(cleanAns, 'LETTER_ONLY', category),
        ];
        return variants.some((v) => {
          const nv = v.trim().toLowerCase().replace(/\s+/g, ' ');
          return nv.length > 0 && (nv === normRaw || nv === normFinal);
        });
      };

      const checkResult = (res?: QuizResult | null): boolean => {
        if (!res) return false;
        if (matchesCandidateText(res.answer, res.category)) return true;
        if (matchesCandidateText(res.previousFastAnswer, res.category)) return true;
        if (matchesCandidateText(res.alternativeAnswer, res.category)) return true;
        if (Array.isArray(res.duelCandidates)) {
          for (const cand of res.duelCandidates) {
            if (matchesCandidateText(cand.answer, res.category)) return true;
          }
        }
        return false;
      };

      if (checkResult(currentResult)) return true;
      for (const item of history.slice(0, 20)) {
        if (checkResult(item)) return true;
      }
      for (const item of deepSeekHistory.slice(0, 15)) {
        if (checkResult(item)) return true;
      }
      return false;
    };

    let retryTimer: number | null = null;
    const tryAutoReadOnFocus = async (sourceDoc?: Document, allowRetry = false) => {
      if (isErrorPanelOpen || isLoading || isSubmittingRef.current) return;
      if (activeTab !== 'console' && !miniMode) return;
      if (isRecentAppClipboardActivity(2000)) return;

      const targetDoc = sourceDoc || getPreferredClipboardDoc();
      if (!targetDoc.hasFocus()) {
        if (allowRetry && retryTimer === null) {
          retryTimer = window.setTimeout(() => {
            retryTimer = null;
            void tryAutoReadOnFocus(targetDoc, false);
          }, 120);
        }
        return;
      }

      const now = Date.now();
      if (now - lastFocusCheckAtRef.current < 400) return;
      lastFocusCheckAtRef.current = now;

      const win = targetDoc.defaultView || window;
      const clip = win.navigator?.clipboard || navigator.clipboard;
      if (!clip || typeof clip.readText !== 'function') return;

      try {
        const rawClip = (await clip.readText()).trim();
        setFocusClipboardError((prev) => (prev ? null : prev));
        if (!rawClip || rawClip.length < 3 || rawClip.length > 4000) return;
        if (/^https?:\/\/\S+$/i.test(rawClip)) return; // Skip bare copied URLs

        const { cleaned } = cleanDiscordPaste(rawClip);
        const finalText = (cleaned || rawClip).trim();
        if (finalText.length < 3) return;

        // Anti-loop guards: never re-solve our own Auto-Copy output, recent answers, or an already-processed question
        const lastByApp = getLastCopiedByApp();
        if (lastByApp && (rawClip === lastByApp || finalText === lastByApp)) {
          lastProcessedClipboardRef.current = rawClip;
          return;
        }
        if (isKnownGeneratedAnswer(rawClip, finalText)) {
          lastProcessedClipboardRef.current = rawClip;
          return;
        }
        if (
          lastProcessedClipboardRef.current &&
          (rawClip === lastProcessedClipboardRef.current || finalText === lastProcessedClipboardRef.current)
        ) {
          return;
        }

        lastProcessedClipboardRef.current = rawClip;
        setQuestion(finalText);
        handleSubmitRef.current(finalText);
      } catch (err: any) {
        if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') {
          setFocusClipboardError(
            'Izin baca clipboard otomatis diblokir browser. Izinkan Clipboard di ikon gembok address bar lalu aktifkan ulang Auto-Baca.'
          );
        }
      }
    };

    const onMainFocus = () => {
      void tryAutoReadOnFocus(document, true);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void tryAutoReadOnFocus(document, true);
      }
    };

    const pipWin = pipState?.win && !pipState.win.closed ? pipState.win : null;
    const onPipFocus = () => {
      if (pipWin) {
        void tryAutoReadOnFocus(pipWin.document, true);
      }
    };

    window.addEventListener('focus', onMainFocus);
    document.addEventListener('visibilitychange', onVisibility);
    pipWin?.addEventListener('focus', onPipFocus);

    return () => {
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      window.removeEventListener('focus', onMainFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      pipWin?.removeEventListener('focus', onPipFocus);
    };
  }, [autoFocusClipboard, activeTab, miniMode, isErrorPanelOpen, isLoading, currentResult, history, deepSeekHistory, pipState]);

  const closePipWindow = () => {
    const currentPip = pipStateRef.current;
    if (currentPip && !currentPip.win.closed) {
      try {
        currentPip.win.close();
      } catch {
        // Ignore close errors
      }
    }
    setPipState(null);
  };

  useEffect(() => {
    return () => {
      const currentPip = pipStateRef.current;
      if (currentPip && !currentPip.win.closed) {
        try {
          currentPip.win.close();
        } catch {
          // Ignore close errors
        }
      }
    };
  }, []);

  const persistMiniMode = (active: boolean) => {
    setMiniMode(active);
    try {
      localStorage.setItem(MINI_MODE_STORAGE_KEY, String(active));
    } catch {
      // Ignore storage errors
    }
  };

  const handleRequestPip = async () => {
    const res = await openDocumentPipWindow({ width: 420, height: 620 });
    if (res.ok && 'window' in res) {
      setPipNotice(null);
      setPipState({ win: res.window, container: res.container });
      persistMiniMode(true);
      const onPageHide = () => {
        setPipState(null);
      };
      res.window.addEventListener('pagehide', onPageHide, { once: true });
      return;
    }

    if ('reason' in res) {
      setPipState(null);
      setMiniVariant('floating');
      try {
        localStorage.setItem(MINI_VARIANT_STORAGE_KEY, 'floating');
      } catch {
        // Ignore storage errors
      }
      persistMiniMode(true);
      setPipNotice({ reason: res.reason, message: res.message });
    }
  };

  const handleSwitchMiniVariant = (nextVariant: 'floating' | 'split') => {
    if (pipStateRef.current) {
      closePipWindow();
    }
    setPipNotice(null);
    setMiniVariant(nextVariant);
    persistMiniMode(true);
    try {
      localStorage.setItem(MINI_VARIANT_STORAGE_KEY, nextVariant);
    } catch {
      // Ignore storage errors
    }
  };

  const handleToggleMiniMode = () => {
    if (miniMode) {
      closePipWindow();
      setPipNotice(null);
      persistMiniMode(false);
      return;
    }
    void handleRequestPip();
  };

  // #20 Global Competition Keyboard Shortcuts:
  // '/' focuses question input, 'Escape' cancels inflight request, 'Alt+C' copies latest answer, 'Alt+M' toggles Mode Mini
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (isErrorPanelOpen || commandPaletteOpen) return;

      if (e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMiniMode();
        return;
      }

      if (e.key === 'Escape' && isLoading) {
        e.preventDefault();
        handleCancelRequest();
        return;
      }

      if (e.altKey && e.key.toLowerCase() === 'c' && currentResult?.answer) {
        e.preventDefault();
        const validated = validateFinalOutput(currentResult.answer, currentResult.category);
        if (validated.isValid && validated.sanitizedAnswer) {
          const formatted = formatAnswerForDiscord(
            validated.sanitizedAnswer,
            discordCopyFormatRef.current,
            currentResult.category
          );
          lastProcessedClipboardRef.current = formatted;
          safeCopyToClipboard(formatted, getPreferredClipboardDoc()).then((ok) => {
            if (ok) setClipboardStatus('COPIED');
          });
        }
        return;
      }

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && (activeTab === 'console' || miniMode)) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'TEXTAREA' ||
            target.tagName === 'INPUT' ||
            target.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        const pipTextarea = pipStateRef.current?.win && !pipStateRef.current.win.closed
          ? (pipStateRef.current.win.document.getElementById('question-textarea') as HTMLTextAreaElement | null)
          : null;
        const textarea = pipTextarea || (document.getElementById('question-textarea') as HTMLTextAreaElement | null);
        textarea?.focus();
      }
    };

    window.addEventListener('keydown', onGlobalKeyDown);
    const pipWin = pipState?.win && !pipState.win.closed ? pipState.win : null;
    pipWin?.addEventListener('keydown', onGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', onGlobalKeyDown);
      pipWin?.removeEventListener('keydown', onGlobalKeyDown);
    };
  }, [activeTab, isErrorPanelOpen, commandPaletteOpen, isLoading, currentResult, miniMode, pipState]);

  const activeMiniVariant: MiniModeVariant =
    miniMode && pipState && !pipState.win.closed ? 'pip' : miniVariant;

  const renderMiniComponent = (variantToRender: MiniModeVariant) => (
    <Suspense fallback={null}>
      <MiniSplitMode
        variant={variantToRender}
        onSwitchVariant={handleSwitchMiniVariant}
        onRequestPip={() => void handleRequestPip()}
        pipNotice={pipNotice}
        onDismissPipNotice={() => setPipNotice(null)}
        question={question}
        setQuestion={(val) => {
          setQuestion(val);
          if (quotaError) setQuotaError(null);
        }}
        mode={mode}
        onSelectMode={(newMode) => {
          setMode(newMode);
          if (quotaError) setQuotaError(null);
        }}
        onSubmit={handleSubmit}
        onCancel={handleCancelRequest}
        isLoading={isLoading}
        liveElapsedMs={liveElapsedMs}
        streamingPreview={streamingPreview}
        instantPreview={instantPreview}
        result={currentResult}
        history={history}
        requestTiming={requestTiming}
        quotaError={quotaError}
        error={error}
        clipboardStatus={clipboardStatus}
        autoCopy={autoCopy}
        onToggleAutoCopy={() => {
          setAutoCopy((prev) => {
            const next = !prev;
            try {
              localStorage.setItem(AUTO_COPY_STORAGE_KEY, String(next));
            } catch {
              // Ignore storage error
            }
            return next;
          });
        }}
        autoSubmitOnPaste={autoSubmitOnPaste}
        onToggleAutoSubmitOnPaste={() => {
          setAutoSubmitOnPaste((prev) => {
            const next = !prev;
            try {
              localStorage.setItem(AUTO_PASTE_STORAGE_KEY, String(next));
            } catch {
              // Ignore storage error
            }
            return next;
          });
        }}
        autoFocusClipboard={autoFocusClipboard}
        onToggleAutoFocusClipboard={() => void handleToggleAutoFocusClipboard()}
        focusClipboardError={focusClipboardError}
        onDismissFocusClipboardError={() => setFocusClipboardError(null)}
        discordCopyFormat={discordCopyFormat}
        onCycleDiscordCopyFormat={handleCycleDiscordCopyFormat}
        duelMode={duelMode}
        onToggleDuelMode={handleToggleDuelMode}
        onSelectDuelCandidate={handleSelectDuelCandidate}
        deepSeekOnlyMode={deepSeekOnlyMode}
        onExitMiniMode={handleToggleMiniMode}
        onLockApp={handleLockApp}
      />
    </Suspense>
  );

  if (!isUnlocked) {
    return (
      <PinLockScreen
        onUnlocked={(token) => {
          setAuthToken(token);
          setIsUnlocked(true);
        }}
      />
    );
  }

  if (miniMode && activeMiniVariant === 'split') {
    return renderMiniComponent('split');
  }

  return (
    <div className="h-[100dvh] bg-[var(--bg)] text-[var(--text)] flex flex-col font-sans antialiased selection:bg-[var(--accent)]/30 selection:text-[var(--text-strong)] overflow-hidden">
      {/* Overlay History & Navigation Drawer (never shifts centered stage) */}
      <ChatSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewChat={handleNewChat}
        history={deepSeekOnlyMode ? deepSeekHistory : history}
        activeResultId={currentResult?.id ?? null}
        onSelectHistoryItem={handleSelectHistoryItem}
        onDeleteHistoryItem={handleDeleteHistoryItem}
        onClearHistory={handleClearHistory}
        bankCount={history.length}
        errorCount={errorCount}
        onOpenErrorPanel={() => setIsErrorPanelOpen(true)}
        deepSeekOnlyMode={deepSeekOnlyMode}
        onToggleDeepSeekOnly={handleToggleDeepSeekOnly}
        miniMode={miniMode}
        onToggleMiniMode={handleToggleMiniMode}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        theme={theme}
        onSelectTheme={handleSelectTheme}
        disabled={isLoading}
        onLockApp={handleLockApp}
      />

      {/* Main A+ Panggung Tengah Plus Workspace */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <DashboardHeader
          stats={stats}
          currentMode={mode}
          onSelectMode={(newMode) => {
            setMode(newMode);
            if (quotaError) setQuotaError(null);
          }}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          disabled={isLoading}
          deepSeekOnlyMode={deepSeekOnlyMode}
          duelMode={duelMode}
          onToggleDuelMode={handleToggleDuelMode}
          autoVerifyDeepSeek={autoVerifyDeepSeek}
          onToggleAutoVerifyDeepSeek={handleToggleAutoVerifyDeepSeek}
          historyCount={(deepSeekOnlyMode ? deepSeekHistory : history).length}
          theme={theme}
          onSelectTheme={handleSelectTheme}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          onNewChat={handleNewChat}
        />

        {/* Isolated DeepSeek Only Banner */}
        {deepSeekOnlyMode && (
          <div
            id="deepseek-only-mode-banner"
            className="bg-[var(--surface)] border-b border-[var(--border)] px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
          >
            <div className="flex flex-wrap items-center gap-2 text-[var(--text)]">
              <span className="font-bold text-[var(--accent-text)]">DeepSeek Only Live Test Mode</span>
              <span aria-hidden="true" className="text-[var(--border-strong)]">·</span>
              <span className="text-[var(--muted-2)]">
                Provider: <strong className="text-[var(--text-strong)]">DEEPSEEK V4 FLASH</strong> (tanpa LOCAL, GROQ, GEMINI, atau cache)
              </span>
            </div>
            <button
              type="button"
              disabled={isLoading}
              onClick={handleToggleDeepSeekOnly}
              className="inline-flex items-center min-h-[44px] px-3 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text-strong)] border border-[var(--border)] font-semibold text-xs transition-colors cursor-pointer shrink-0"
            >
              Nonaktifkan
            </button>
          </div>
        )}

        {activeTab === 'console' ? (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Center Stage: Giant Answer Always Centered */}
            <main
              ref={resultRef}
              id="section-answer-result"
              aria-label="Panggung Jawaban Cerdas Cermat AI"
              className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col"
            >
              <ChatThread
                messages={threadMessages}
                activeResult={currentResult}
                recentHistory={deepSeekOnlyMode ? deepSeekHistory : history}
                mode={mode}
                onSelectMode={(newMode) => {
                  setMode(newMode);
                  if (quotaError) setQuotaError(null);
                }}
                onUseSampleQuestion={(sample) => {
                  setQuestion(sample);
                  window.setTimeout(() => {
                    (document.getElementById('question-textarea') as HTMLTextAreaElement | null)?.focus();
                  }, 20);
                }}
                onSubmitFollowUp={(followUpPrompt) => {
                  setQuestion(followUpPrompt);
                  void handleSubmit(followUpPrompt);
                }}
                onSelectResult={handleSelectHistoryItem}
                onOpenHistoryDrawer={() => setIsSidebarOpen(true)}
                onEnableVerify={() => {
                  if (!autoVerifyDeepSeek) handleToggleAutoVerifyDeepSeek();
                }}
                isLoading={isLoading}
                liveElapsedMs={liveElapsedMs}
                streamingPreview={streamingPreview}
                requestTiming={requestTiming}
                onCancelRequest={handleCancelRequest}
                deepSeekOnlyMode={deepSeekOnlyMode}
                quotaError={quotaError}
                clipboardStatus={clipboardStatus}
                discordCopyFormat={discordCopyFormat}
                onToggleTag={handleToggleTag}
                onSelectDuelCandidate={handleSelectDuelCandidate}
                onErrorReported={fetchErrorCount}
              />
            </main>

            {/* Bottom-Docked Quiz Input Bar */}
            <section
              id="section-question-input"
              aria-label="Input Pertanyaan"
              className="shrink-0 bg-[var(--bg)] border-t border-[var(--border)]"
            >
              <QuestionInput
                question={question}
                setQuestion={(val) => {
                  setQuestion(val);
                  if (quotaError) setQuotaError(null);
                }}
                mode={mode}
                onSelectMode={(newMode) => {
                  setMode(newMode);
                  if (quotaError) setQuotaError(null);
                }}
                selectedImage={selectedImage}
                selectedImageFile={selectedImageFile}
                onSelectImage={handleSelectImage}
                onRemoveImage={handleRemoveImage}
                onSubmit={handleSubmit}
                onCancel={handleCancelRequest}
                isLoading={isLoading}
                error={error}
                autoCopy={autoCopy}
                onToggleAutoCopy={handleToggleAutoCopy}
                autoSubmitOnPaste={autoSubmitOnPaste}
                onToggleAutoSubmitOnPaste={handleToggleAutoSubmitOnPaste}
                autoVerifyDeepSeek={autoVerifyDeepSeek}
                onToggleAutoVerifyDeepSeek={handleToggleAutoVerifyDeepSeek}
                duelMode={duelMode}
                onToggleDuelMode={handleToggleDuelMode}
                autoSpeak={autoSpeak}
                onToggleAutoSpeak={handleToggleAutoSpeak}
                autoFocusClipboard={autoFocusClipboard}
                onToggleAutoFocusClipboard={() => void handleToggleAutoFocusClipboard()}
                fastAnswerOnly={fastAnswerOnly}
                onToggleFastAnswerOnly={handleToggleFastAnswerOnly}
                focusClipboardError={focusClipboardError}
                onDismissFocusClipboardError={() => setFocusClipboardError(null)}
                discordCopyFormat={discordCopyFormat}
                onSelectDiscordCopyFormat={handleSelectDiscordCopyFormat}
                onScreenCapture={handleScreenCapture}
                deepSeekOnlyMode={deepSeekOnlyMode}
                instantPreview={instantPreview}
              />
            </section>
          </div>
        ) : (
          <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="max-w-5xl mx-auto">
              <Suspense fallback={null}>
                {activeTab === 'rumus' ? (
                  <FormulaCalculatorView
                    discordCopyFormat={discordCopyFormat}
                    onSendToConsole={(sampleQ) => {
                      setQuestion(sampleQ);
                      setMode('MATEMATIKA');
                      setActiveTab('console');
                    }}
                  />
                ) : (
                  <BankSoalView
                    history={history}
                    onSelectQuestion={(q, m) => {
                      setQuestion(q);
                      if (m) setMode(m);
                      setActiveTab('console');
                    }}
                    onToggleTag={handleToggleTag}
                    onClearHistory={handleClearHistory}
                    onDeleteHistoryItem={handleDeleteHistoryItem}
                  />
                )}
              </Suspense>
            </div>
          </main>
        )}
      </div>

      {/* Error Review & Diagnostic Modal */}
      {isErrorPanelOpen && (
        <Suspense fallback={null}>
          <ErrorReviewPanel
            isOpen={isErrorPanelOpen}
            onClose={() => setIsErrorPanelOpen(false)}
            errorCount={errorCount}
            onQueueUpdated={fetchErrorCount}
          />
        </Suspense>
      )}

      {/* Quick Command Palette (Ctrl+K / Cmd+K) */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        currentMode={mode}
        onSelectMode={(newMode) => {
          setMode(newMode);
          if (quotaError) setQuotaError(null);
        }}
        onSelectTab={setActiveTab}
        onNewChat={handleNewChat}
        onToggleMiniMode={handleToggleMiniMode}
        onOpenErrorPanel={() => setIsErrorPanelOpen(true)}
        onLockApp={handleLockApp}
        history={deepSeekOnlyMode ? deepSeekHistory : history}
        onSelectHistoryItem={handleSelectHistoryItem}
      />

      {/* Mode Mini Pop-Up: Either Always-on-Top Document PiP Portal or In-Page Draggable Floating Pop-Up */}
      {miniMode && activeMiniVariant === 'pip' && pipState && !pipState.win.closed
        ? createPortal(renderMiniComponent('pip'), pipState.container)
        : null}
      {miniMode && activeMiniVariant === 'floating' ? renderMiniComponent('floating') : null}
      <OfflineIndicator />
      <Toaster
        position="bottom-right"
        theme={theme === 'kertas' ? 'light' : 'dark'}
        toastOptions={{
          style: {
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            color: 'var(--text-strong)',
          },
        }}
      />
    </div>
  );
}
