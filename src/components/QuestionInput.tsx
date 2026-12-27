import React, { useRef, useEffect, useState } from 'react';
import {
  X,
  Image as ImageIcon,
  ClipboardPaste,
  Zap,
  Copy,
  Check,
  Mic,
  MicOff,
  ShieldCheck,
  Monitor,
  Volume2,
  ScanSearch,
  Bell,
  Scale,
  SlidersHorizontal,
  ClipboardCheck,
  Square,
} from 'lucide-react';
import { QuizMode } from '../types';
import { getSpecializedPreset } from '../constants/modePresets';
import {
  safeCopyToClipboard,
  DiscordCopyFormat,
  formatAnswerForDiscord,
} from '../utils/clipboardOutput';
import { soundEffects } from '../utils/audioAlerts';
import {
  isVoiceInputSupported,
  startIndonesianVoiceRecognition,
  VoiceSessionController,
} from '../utils/voiceInput';
import { isScreenCaptureSupported } from '../utils/screenCapture';
import { cleanDiscordPaste } from '../utils/discordCleaner';

interface QuestionInputProps {
  question: string;
  setQuestion: (val: string) => void;
  mode: QuizMode;
  onSelectMode?: (mode: QuizMode) => void;
  selectedImage: string | null;
  selectedImageFile: File | null;
  onSelectImage: (file: File, options?: { autoSubmit?: boolean }) => void;
  onRemoveImage: () => void;
  /** `draft`: tampilkan di kolom input, atau antrekan bila sedang sibuk, tanpa mengirim. */
  onSubmit: (overrideQuestion?: string, options?: { draft?: boolean }) => void;
  queueNotice?: React.ReactNode;
  onCancel?: () => void;
  isLoading: boolean;
  error?: string | null;
  autoCopy?: boolean;
  onToggleAutoCopy?: () => void;
  autoSubmitOnPaste?: boolean;
  onToggleAutoSubmitOnPaste?: () => void;
  autoVerifyDeepSeek?: boolean;
  onToggleAutoVerifyDeepSeek?: () => void;
  duelMode?: boolean;
  onToggleDuelMode?: () => void;
  autoSpeak?: boolean;
  onToggleAutoSpeak?: () => void;
  autoFocusClipboard?: boolean;
  onToggleAutoFocusClipboard?: () => void;
  fastAnswerOnly?: boolean;
  onToggleFastAnswerOnly?: () => void;
  focusClipboardError?: string | null;
  onDismissFocusClipboardError?: () => void;
  discordCopyFormat?: DiscordCopyFormat;
  onSelectDiscordCopyFormat?: (format: DiscordCopyFormat) => void;
  onScreenCapture?: () => void;
  deepSeekOnlyMode?: boolean;
  instantPreview?: {
    answer: string;
    category: string;
    cached: boolean;
  } | null;
}

export const QuestionInput: React.FC<QuestionInputProps> = ({
  question,
  setQuestion,
  mode,
  onSelectMode,
  selectedImage,
  selectedImageFile,
  onSelectImage,
  onRemoveImage,
  onSubmit,
  queueNotice,
  onCancel,
  isLoading,
  error,
  autoCopy = true,
  onToggleAutoCopy,
  autoSubmitOnPaste = false,
  onToggleAutoSubmitOnPaste,
  autoVerifyDeepSeek = false,
  onToggleAutoVerifyDeepSeek,
  duelMode = false,
  onToggleDuelMode,
  autoSpeak = false,
  onToggleAutoSpeak,
  autoFocusClipboard = false,
  onToggleAutoFocusClipboard,
  fastAnswerOnly = true,
  onToggleFastAnswerOnly,
  focusClipboardError = null,
  onDismissFocusClipboardError,
  discordCopyFormat = 'NORMAL' as DiscordCopyFormat,
  onSelectDiscordCopyFormat,
  onScreenCapture,
  deepSeekOnlyMode = false,
  instantPreview = null,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const settingsBtnRef = useRef<HTMLButtonElement>(null);
  const voiceSessionRef = useRef<VoiceSessionController | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [previewCopied, setPreviewCopied] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const voiceSupported = isVoiceInputSupported();
  const screenCaptureSupported = isScreenCaptureSupported();
  const activePreset = getSpecializedPreset(mode);
  const canSubmit = !isLoading && (question.trim().length > 0 || selectedImage !== null);

  useEffect(() => {
    textareaRef.current?.focus();
    return () => {
      voiceSessionRef.current?.abort();
      voiceSessionRef.current = null;
    };
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(160, Math.max(44, el.scrollHeight))}px`;
  }, [question]);

  useEffect(() => {
    if (!settingsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        settingsBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [settingsOpen]);

  const handleToggleVoice = () => {
    if (isLoading) return;
    if (isListening) {
      voiceSessionRef.current?.stop();
      return;
    }

    setVoiceError(null);
    setIsListening(true);
    const session = startIndonesianVoiceRecognition({
      onInterim: (transcript) => setQuestion(transcript),
      onFinal: (transcript) => {
        setQuestion(transcript);
        onSubmit(transcript);
      },
      onError: (msg) => setVoiceError(msg),
      onEnd: () => {
        setIsListening(false);
        voiceSessionRef.current = null;
      },
    });

    if (session) {
      voiceSessionRef.current = session;
    } else {
      setIsListening(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.key === 'Enter' && !e.shiftKey) || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      if (!isLoading && (question.trim() || selectedImage)) {
        onSubmit();
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectImage(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(file.name))) {
      onSelectImage(file);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    let handledImage = false;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            onSelectImage(file, { autoSubmit: autoSubmitOnPaste && !deepSeekOnlyMode });
            handledImage = true;
            break;
          }
        }
      }
    }

    if (!handledImage) {
      const pastedText = e.clipboardData?.getData('text/plain') || '';
      const trimmed = pastedText.trim();
      if (trimmed.length >= 2) {
        const { cleaned, hadDiscordNoise } = cleanDiscordPaste(trimmed);
        const finalText = cleaned || trimmed;
        if (autoSubmitOnPaste) {
          e.preventDefault();
          onSubmit(finalText);
        } else if (hadDiscordNoise || isLoading) {
          e.preventDefault();
          onSubmit(finalText, { draft: true });
        }
      }
    }
  };

  const handlePasteAndBlitz = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim().length > 0) {
        const { cleaned } = cleanDiscordPaste(text);
        const finalText = cleaned || text.trim();
        onSubmit(finalText);
      } else {
        textareaRef.current?.focus();
      }
    } catch {
      textareaRef.current?.focus();
    }
  };

  return (
    <div
      id="question-input-card"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="w-full max-w-3xl mx-auto px-3 sm:px-6 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2 shrink-0"
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        id="image-file-input"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/jpg"
        onChange={handleFileChange}
        className="hidden"
      />

      {queueNotice}

      {/* Instant 0ms Preview Strip — sits cleanly ABOVE bottom-docked input */}
      {instantPreview && !isLoading && (
        <div
          id="live-instant-preview"
          className="px-3.5 py-2 rounded-xl bg-[var(--local-bg)] border border-[var(--local-border)] flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[var(--local)] shrink-0">
              <Zap className="w-3.5 h-3.5 fill-current" />
              {instantPreview.cached ? 'CACHE 0ms' : 'INSTAN 0ms'}
            </span>
            <span
              className="text-sm font-bold text-[var(--text-strong)] truncate"
              title={instantPreview.answer}
            >
              {instantPreview.answer}
            </span>
          </div>

          <button
            type="button"
            onClick={async () => {
              const formatted = formatAnswerForDiscord(
                instantPreview.answer,
                discordCopyFormat,
                instantPreview.category
              );
              const ok = await safeCopyToClipboard(formatted);
              if (ok) {
                setPreviewCopied(true);
                setTimeout(() => setPreviewCopied(false), 1500);
              }
            }}
            className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] text-xs font-semibold text-[var(--text-strong)] transition-colors cursor-pointer shrink-0"
            title="Salin jawaban instan tanpa menunggu"
          >
            {previewCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--local)]" />
                <span className="text-[var(--local)]">Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Error or Focus Clipboard Notice */}
      {voiceError && (
        <div className="px-3.5 py-2 rounded-xl bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[var(--danger)] text-xs font-medium">
          {voiceError}
        </div>
      )}

      {focusClipboardError && (
        <div
          id="focus-clipboard-error-banner"
          className="rounded-xl bg-[var(--danger-bg)] border border-[var(--danger-border)] px-3.5 py-1.5 text-xs text-[var(--danger)] flex items-center justify-between gap-2"
        >
          <span>{focusClipboardError}</span>
          {onDismissFocusClipboardError && (
            <button
              type="button"
              onClick={onDismissFocusClipboardError}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--danger)] hover:bg-[var(--surface-2)] cursor-pointer shrink-0"
              title="Tutup"
              aria-label="Tutup pemberitahuan"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Active Specialized Preset Notice */}
      {activePreset && onSelectMode && (
        <div
          id="active-mode-prompt-banner"
          className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 py-1 flex items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
            <span className="font-semibold text-[var(--text-strong)] shrink-0">{activePreset.label}</span>
            <span className="text-[var(--muted-2)] truncate hidden sm:inline">
              · {activePreset.activePromptText}
            </span>
          </div>
          <button
            id="btn-reset-mode-auto"
            type="button"
            disabled={isLoading}
            onClick={() => onSelectMode('AUTO')}
            className="inline-flex items-center gap-1 min-h-[44px] px-2.5 rounded-lg text-xs font-semibold text-[var(--muted-2)] hover:text-[var(--text-strong)] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>AUTO</span>
          </button>
        </div>
      )}

      {/* Bottom-Docked Input Deck */}
      <div
        className={`rounded-2xl px-3 sm:px-4 pt-2.5 pb-2 transition-colors border ${
          isDragging
            ? 'bg-[var(--surface-2)] border-[var(--accent)]'
            : 'bg-[var(--surface)] border-[var(--border-strong)] focus-within:border-[var(--accent)]'
        }`}
      >
        {/* Attached Image Preview inside Deck */}
        {selectedImage && (
          <div
            id="image-preview-card"
            className="mb-2 p-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-[var(--bg)] border border-[var(--border)] shrink-0">
                <img
                  id="preview-image"
                  src={selectedImage}
                  alt="Preview soal gambar"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-[var(--text-strong)] font-semibold truncate">
                  {selectedImageFile?.name || 'Gambar terunggah'}
                </div>
                <span className="text-xs text-[var(--muted-2)] block">Siap dianalisis Vision AI</span>
              </div>
            </div>

            <button
              id="btn-remove-image"
              type="button"
              disabled={isLoading}
              onClick={onRemoveImage}
              title="Hapus gambar"
              aria-label="Hapus gambar"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl hover:bg-[var(--surface-3)] text-[var(--muted-2)] hover:text-[var(--danger)] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Textarea Row */}
        <div className="relative flex items-start gap-2">
          <textarea
            id="question-textarea"
            ref={textareaRef}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={
              activePreset
                ? activePreset.placeholder
                : selectedImage
                ? 'Tulis pertanyaan tentang gambar ini (opsional)...'
                : 'Ketik atau tempel soal di sini…'
            }
            rows={1}
            aria-busy={isLoading}
            className="w-full bg-transparent border-none text-base sm:text-[15px] font-normal outline-none focus:ring-0 focus:outline-none focus-visible:outline-none focus-visible:ring-0 placeholder:text-[var(--muted-2)] text-[var(--text-strong)] resize-none leading-relaxed max-h-[160px] overflow-y-auto py-2"
          />

          {(question.trim() || selectedImage) && !isLoading && (
            <button
              id="clear-question-btn"
              type="button"
              onClick={() => {
                setQuestion('');
                if (selectedImage) onRemoveImage();
                textareaRef.current?.focus();
              }}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)] cursor-pointer shrink-0 transition-colors"
              title="Bersihkan teks"
              aria-label="Bersihkan teks soal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Bottom Deck Toolbar — All targets >= 44px */}
        <div className="mt-1 pt-1.5 border-t border-[var(--border)] flex items-center justify-between gap-1.5">
          {/* Left Action Icons */}
          <div id="image-upload-trigger" className="flex items-center gap-0.5 sm:gap-1">
            <button
              id="btn-upload-image"
              type="button"
              disabled={isLoading}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] min-w-[40px] min-[360px]:min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 rounded-xl hover:bg-[var(--surface-2)] text-xs font-medium text-[var(--muted-2)] hover:text-[var(--text-strong)] transition-colors cursor-pointer"
              title="Upload gambar soal"
              aria-label="Upload gambar soal"
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Gambar</span>
            </button>

            {onScreenCapture && screenCaptureSupported && !deepSeekOnlyMode && (
              <button
                id="btn-screen-capture"
                type="button"
                disabled={isLoading}
                onClick={onScreenCapture}
                className="min-h-[44px] min-w-[40px] min-[360px]:min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 rounded-xl hover:bg-[var(--surface-2)] text-xs font-medium text-[var(--muted-2)] hover:text-[var(--text-strong)] transition-colors cursor-pointer"
                title="Tangkap layar soal 1-klik"
                aria-label="Tangkap layar soal"
              >
                <Monitor className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">Layar</span>
              </button>
            )}

            <button
              id="btn-paste-and-blitz"
              type="button"
              onClick={handlePasteAndBlitz}
              className="min-h-[44px] min-w-[40px] min-[360px]:min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 rounded-xl hover:bg-[var(--surface-2)] text-xs font-medium text-[var(--muted-2)] hover:text-[var(--text-strong)] transition-colors cursor-pointer"
              title="Tempel dari clipboard & langsung jawab"
              aria-label="Tempel dan jawab"
            >
              <ClipboardPaste className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Paste</span>
            </button>

            <button
              id="btn-voice-input"
              type="button"
              disabled={isLoading || !voiceSupported}
              onClick={handleToggleVoice}
              className={`min-h-[44px] min-w-[40px] min-[360px]:min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                isListening
                  ? 'bg-[var(--danger-bg)] text-[var(--danger)]'
                  : !voiceSupported
                  ? 'text-[var(--muted)] cursor-not-allowed'
                  : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text-strong)]'
              }`}
              title={
                !voiceSupported
                  ? 'Browser tidak mendukung Web Speech API'
                  : isListening
                  ? 'Berhenti & kirim suara'
                  : 'Input suara Bahasa Indonesia'
              }
              aria-label={isListening ? 'Hentikan rekaman suara' : 'Input suara'}
            >
              {isListening ? <MicOff className="w-4 h-4 shrink-0" /> : <Mic className="w-4 h-4 shrink-0" />}
              <span className="hidden md:inline">{isListening ? 'Dengar…' : 'Suara'}</span>
            </button>

            {/* Quick Settings Popover — opens UPWARD above bottom-docked input */}
            <div ref={settingsRef} className="relative">
              <button
                ref={settingsBtnRef}
                id="btn-composer-settings"
                type="button"
                aria-haspopup="dialog"
                aria-expanded={settingsOpen}
                onClick={() => setSettingsOpen((prev) => !prev)}
                className={`min-h-[44px] min-w-[40px] min-[360px]:min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  settingsOpen
                    ? 'bg-[var(--surface-3)] text-[var(--text-strong)]'
                    : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text-strong)]'
                }`}
                title="Pengaturan otomatisasi & format salin Discord"
                aria-label="Opsi otomatisasi"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Opsi</span>
              </button>

              {settingsOpen && (
                <div
                  role="dialog"
                  aria-label="Pengaturan Otomatisasi dan Format Discord"
                  className="absolute left-0 bottom-full mb-2 w-[290px] max-w-[calc(100vw-1.5rem)] max-h-[70dvh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] shadow-2xl shadow-black/45 p-3 z-50 space-y-2.5 text-xs"
                >
                  <div className="font-bold text-[var(--text-strong)] pb-2 border-b border-[var(--border)]">
                    Otomatisasi &amp; Format Discord
                  </div>

                  <div className="space-y-1">
                    {onToggleFastAnswerOnly && (
                      <button
                        id="btn-toggle-fast-answer"
                        type="button"
                        onClick={onToggleFastAnswerOnly}
                        className="w-full min-h-[44px] flex items-center justify-between px-2.5 rounded-xl hover:bg-[var(--surface-2)] cursor-pointer"
                        title="Pangkas output token LLM ~50% agar jawaban inti keluar secepat mungkin"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <Zap className="w-4 h-4 text-[var(--accent-text)]" />
                          <span>Mode Kilat (Jawaban Dulu)</span>
                        </span>
                        <span className={`font-mono text-xs font-bold ${fastAnswerOnly ? 'text-[var(--local)]' : 'text-[var(--muted-2)]'}`}>
                          {fastAnswerOnly ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoCopy && (
                      <button
                        id="btn-toggle-autocopy"
                        type="button"
                        onClick={onToggleAutoCopy}
                        className="w-full min-h-[44px] flex items-center justify-between px-2.5 rounded-xl hover:bg-[var(--surface-2)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <ClipboardCheck className="w-4 h-4 text-[var(--muted-2)]" />
                          <span>Auto-Copy Jawaban</span>
                        </span>
                        <span className={`font-mono text-xs font-bold ${autoCopy ? 'text-[var(--local)]' : 'text-[var(--muted-2)]'}`}>
                          {autoCopy ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoSubmitOnPaste && (
                      <button
                        id="btn-auto-paste-toggle"
                        type="button"
                        onClick={onToggleAutoSubmitOnPaste}
                        className="w-full min-h-[44px] flex items-center justify-between px-2.5 rounded-xl hover:bg-[var(--surface-2)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <Zap className="w-4 h-4 text-[var(--muted-2)]" />
                          <span>Auto-Paste (Ctrl+V Kirim)</span>
                        </span>
                        <span className={`font-mono text-xs font-bold ${autoSubmitOnPaste ? 'text-[var(--local)]' : 'text-[var(--muted-2)]'}`}>
                          {autoSubmitOnPaste ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoFocusClipboard && (
                      <button
                        id="btn-auto-focus-clipboard-toggle"
                        type="button"
                        onClick={onToggleAutoFocusClipboard}
                        className="w-full min-h-[44px] flex items-center justify-between px-2.5 rounded-xl hover:bg-[var(--surface-2)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <ScanSearch className="w-4 h-4 text-[var(--muted-2)]" />
                          <span>Auto-Baca Fokus</span>
                        </span>
                        <span className={`font-mono text-xs font-bold ${autoFocusClipboard ? 'text-[var(--local)]' : 'text-[var(--muted-2)]'}`}>
                          {autoFocusClipboard ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleDuelMode && !deepSeekOnlyMode && (
                      <button
                        id="btn-duel-mode-toggle"
                        type="button"
                        disabled={isLoading}
                        onClick={onToggleDuelMode}
                        className="w-full min-h-[44px] flex items-center justify-between px-2.5 rounded-xl hover:bg-[var(--surface-2)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <Scale className="w-4 h-4 text-[var(--muted-2)]" />
                          <span>Adu 2 AI Paralel</span>
                        </span>
                        <span className={`font-mono text-xs font-bold ${duelMode ? 'text-[var(--accent-text)]' : 'text-[var(--muted-2)]'}`}>
                          {duelMode ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoVerifyDeepSeek && !deepSeekOnlyMode && !duelMode && (
                      <button
                        id="btn-auto-verify-toggle"
                        type="button"
                        onClick={onToggleAutoVerifyDeepSeek}
                        className="w-full min-h-[44px] flex items-center justify-between px-2.5 rounded-xl hover:bg-[var(--surface-2)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <ShieldCheck className="w-4 h-4 text-[var(--muted-2)]" />
                          <span>Verify DeepSeek Latar</span>
                        </span>
                        <span className={`font-mono text-xs font-bold ${autoVerifyDeepSeek ? 'text-[var(--local)]' : 'text-[var(--muted-2)]'}`}>
                          {autoVerifyDeepSeek ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoSpeak && (
                      <button
                        id="btn-auto-speak-toggle"
                        type="button"
                        onClick={onToggleAutoSpeak}
                        className="w-full min-h-[44px] flex items-center justify-between px-2.5 rounded-xl hover:bg-[var(--surface-2)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <Volume2 className="w-4 h-4 text-[var(--muted-2)]" />
                          <span>Bacakan Otomatis</span>
                        </span>
                        <span className={`font-mono text-xs font-bold ${autoSpeak ? 'text-[var(--accent-text)]' : 'text-[var(--muted-2)]'}`}>
                          {autoSpeak ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}
                  </div>

                  {onSelectDiscordCopyFormat && (
                    <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
                      <div className="text-xs font-medium text-[var(--muted-2)]">Format Salin Discord</div>
                      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--surface-2)]">
                        {(
                          [
                            { id: 'NORMAL', label: 'Normal' },
                            { id: 'UPPERCASE', label: 'KAPITAL' },
                            { id: 'LETTER_ONLY', label: 'A-E' },
                            { id: 'CLEAN_NUMBER', label: 'Angka' },
                          ] as const
                        ).map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() => onSelectDiscordCopyFormat(fmt.id)}
                            className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              discordCopyFormat === fmt.id
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'text-[var(--muted-2)] hover:text-[var(--text-strong)]'
                            }`}
                          >
                            {fmt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-1 border-t border-[var(--border)]">
                    <button
                      id="btn-test-sound-input"
                      type="button"
                      onClick={() => soundEffects.playSuccessDing()}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-semibold text-[var(--text-strong)] transition-colors cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Tes Bunyi Notifikasi</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {isLoading && onCancel ? (
              <button
                id="btn-cancel-input"
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[var(--danger-bg)] hover:opacity-90 border border-[var(--danger-border)] text-[var(--danger)] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                title="Batalkan permintaan (Esc)"
                aria-label="Batalkan permintaan"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                id="btn-jawab-sekarang"
                type="button"
                onClick={() => onSubmit()}
                disabled={!canSubmit}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 min-[360px]:px-4 sm:px-5 rounded-xl text-xs font-bold transition-colors select-none cursor-pointer whitespace-nowrap ${
                  !canSubmit
                    ? 'bg-[var(--surface-3)] text-[var(--muted-2)] cursor-not-allowed'
                    : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)]'
                }`}
                title={duelMode && !deepSeekOnlyMode && !selectedImage ? 'Adu 2 AI (Enter)' : 'Jawab Kilat (Enter)'}
                aria-label="Kirim pertanyaan"
              >
                <Zap className="hidden min-[360px]:block w-3.5 h-3.5 fill-current" />
                <span>{duelMode && !deepSeekOnlyMode && !selectedImage ? 'Adu 2 AI' : 'Jawab'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
