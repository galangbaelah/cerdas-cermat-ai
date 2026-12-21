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
  onSubmit: (overrideQuestion?: string) => void;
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

  // Auto-resize textarea like ChatGPT (up to ~180px max height)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(180, Math.max(44, el.scrollHeight))}px`;
  }, [question]);

  useEffect(() => {
    if (!settingsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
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

    if (!handledImage && !isLoading) {
      const pastedText = e.clipboardData?.getData('text/plain') || '';
      const trimmed = pastedText.trim();
      if (trimmed.length >= 2) {
        const { cleaned, hadDiscordNoise } = cleanDiscordPaste(trimmed);
        const finalText = cleaned || trimmed;
        if (autoSubmitOnPaste) {
          e.preventDefault();
          setQuestion(finalText);
          onSubmit(finalText);
        } else if (hadDiscordNoise) {
          e.preventDefault();
          setQuestion(finalText);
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
        setQuestion(finalText);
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
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 pb-3 pt-1 space-y-2 shrink-0"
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

      {/* Error or Focus Clipboard Notice */}
      {(error || voiceError) && (
        <div className="px-3.5 py-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-200 text-xs">
          {voiceError || error}
        </div>
      )}

      {focusClipboardError && (
        <div
          id="focus-clipboard-error-banner"
          className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2 text-xs text-rose-200 flex items-center justify-between gap-2"
        >
          <span>{focusClipboardError}</span>
          {onDismissFocusClipboardError && (
            <button
              type="button"
              onClick={onDismissFocusClipboardError}
              className="p-0.5 text-rose-300 hover:text-white cursor-pointer shrink-0"
              title="Tutup"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Active Specialized Preset Notice */}
      {activePreset && onSelectMode && (
        <div
          id="active-mode-prompt-banner"
          className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" />
            <span className="font-semibold text-[var(--text-strong)]">{activePreset.label}</span>
            <span className="text-[var(--muted-2)] truncate hidden sm:inline">
              · {activePreset.activePromptText}
            </span>
          </div>
          <button
            id="btn-reset-mode-auto"
            type="button"
            disabled={isLoading}
            onClick={() => onSelectMode('AUTO')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs text-[var(--muted-2)] hover:text-[var(--text)] cursor-pointer shrink-0"
          >
            <X className="w-3 h-3" />
            <span>Kembali ke AUTO</span>
          </button>
        </div>
      )}

      {/* Arena Quiz Command Deck */}
      <div
        className={`rounded-2xl px-4 pt-3 pb-2.5 transition-colors border ${
          isDragging
            ? 'bg-[var(--surface-2)] border-[var(--accent)]'
            : 'bg-[var(--surface)] border-[var(--border)] focus-within:border-[var(--accent)]/80'
        }`}
      >
        {/* Attached Image Preview inside Deck */}
        {selectedImage && (
          <div
            id="image-preview-card"
            className="mb-2.5 p-2 rounded-xl bg-[var(--bg)]/60 border border-[var(--border)] flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-[var(--surface-2)] border border-[var(--border)] shrink-0">
                <img
                  id="preview-image"
                  src={selectedImage}
                  alt="Preview soal gambar"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-[var(--text-strong)] font-medium truncate">
                  {selectedImageFile?.name || 'Gambar terunggah'}
                </div>
                <span className="text-xs text-[var(--muted)] block">Siap dianalisis Vision AI</span>
              </div>
            </div>

            <button
              id="btn-remove-image"
              type="button"
              disabled={isLoading}
              onClick={onRemoveImage}
              title="Hapus gambar"
              className="p-1.5 rounded-lg hover:bg-[var(--surface-3)] text-[var(--muted)] hover:text-rose-300 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Textarea */}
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
                : 'Tempel atau ketik soal cerdas cermat di sini (Enter untuk jawab kilat)...'
            }
            rows={1}
            disabled={isLoading}
            className="w-full bg-transparent border-none text-sm sm:text-[15px] font-normal outline-none focus:ring-0 focus:outline-none focus-visible:outline-none focus-visible:ring-0 placeholder:text-[var(--muted)] text-[var(--text-strong)] resize-none leading-relaxed max-h-[160px] overflow-y-auto py-1"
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
              className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-3)] cursor-pointer shrink-0 mt-0.5 transition-colors"
              title="Bersihkan teks"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Deck Toolbar */}
        <div className="mt-2 pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
          {/* Left Quick Action Tools */}
          <div id="image-upload-trigger" className="flex items-center gap-1 flex-wrap">
            <button
              id="btn-upload-image"
              type="button"
              disabled={isLoading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-2)] text-xs font-medium text-[var(--muted-2)] hover:text-[var(--text)] transition-colors cursor-pointer"
              title="Upload gambar soal"
            >
              <ImageIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Gambar</span>
            </button>

            {onScreenCapture && screenCaptureSupported && !deepSeekOnlyMode && (
              <button
                id="btn-screen-capture"
                type="button"
                disabled={isLoading}
                onClick={onScreenCapture}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-2)] text-xs font-medium text-[var(--muted-2)] hover:text-[var(--text)] transition-colors cursor-pointer"
                title="Tangkap layar soal 1-klik lalu langsung jawab dengan Vision"
              >
                <Monitor className="w-4 h-4" />
                <span className="hidden sm:inline">Layar</span>
              </button>
            )}

            <button
              id="btn-paste-and-blitz"
              type="button"
              disabled={isLoading}
              onClick={handlePasteAndBlitz}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-2)] text-xs font-medium text-[var(--muted-2)] hover:text-[var(--text)] transition-colors cursor-pointer"
              title="Tempel teks dari clipboard dan langsung jawab kilat"
            >
              <ClipboardPaste className="w-4 h-4" />
              <span className="hidden sm:inline">Paste &amp; Jawab</span>
            </button>

            <button
              id="btn-voice-input"
              type="button"
              disabled={isLoading || !voiceSupported}
              onClick={handleToggleVoice}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                isListening
                  ? 'bg-rose-500/20 text-rose-300'
                  : !voiceSupported
                  ? 'text-[var(--muted)] cursor-not-allowed'
                  : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)]'
              }`}
              title={
                !voiceSupported
                  ? 'Browser tidak mendukung Web Speech API (gunakan Chrome/Edge)'
                  : isListening
                  ? 'Klik untuk berhenti dan kirim suara'
                  : 'Input suara Bahasa Indonesia'
              }
            >
              {isListening ? <MicOff className="w-4 h-4 text-rose-400" /> : <Mic className="w-4 h-4" />}
              <span className="hidden md:inline">{isListening ? 'Mendengarkan...' : 'Suara'}</span>
            </button>

            {/* Quick Settings Popover (opens downward below top-docked deck) */}
            <div ref={settingsRef} className="relative">
              <button
                id="btn-composer-settings"
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  settingsOpen
                    ? 'bg-[var(--surface-3)] text-[var(--text-strong)]'
                    : 'hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)]'
                }`}
                title="Pengaturan cepat otomatisasi & format salin Discord"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Opsi</span>
              </button>

              {settingsOpen && (
                <div className="absolute left-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] shadow-lg shadow-black/30 p-3.5 z-50 space-y-3 text-xs">
                  <div className="font-semibold text-[var(--text-strong)] pb-1.5 border-b border-[var(--border)]">
                    Otomatisasi &amp; Format Discord
                  </div>

                  <div className="space-y-1.5">
                    {onToggleAutoCopy && (
                      <button
                        id="btn-toggle-autocopy"
                        type="button"
                        onClick={onToggleAutoCopy}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[var(--surface-3)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <ClipboardCheck className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                          <span>Auto-Copy Jawaban</span>
                        </span>
                        <span className={`font-mono text-xs font-semibold ${autoCopy ? 'text-[var(--accent-text)]' : 'text-[var(--muted)]'}`}>
                          {autoCopy ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoSubmitOnPaste && (
                      <button
                        type="button"
                        onClick={onToggleAutoSubmitOnPaste}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-3)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <Zap className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                          <span>Auto-Paste (Ctrl+V Kirim)</span>
                        </span>
                        <span className={`font-mono text-xs font-semibold ${autoSubmitOnPaste ? 'text-[var(--accent-text)]' : 'text-[var(--muted)]'}`}>
                          {autoSubmitOnPaste ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoFocusClipboard && (
                      <button
                        type="button"
                        onClick={onToggleAutoFocusClipboard}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[var(--surface-3)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <ScanSearch className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                          <span>Auto-Baca Fokus</span>
                        </span>
                        <span className={`font-mono text-xs font-semibold ${autoFocusClipboard ? 'text-[var(--accent-text)]' : 'text-[var(--muted)]'}`}>
                          {autoFocusClipboard ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleDuelMode && !deepSeekOnlyMode && (
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={onToggleDuelMode}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[var(--surface-3)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <Scale className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                          <span>Adu 2 AI Paralel</span>
                        </span>
                        <span className={`font-mono text-xs font-semibold ${duelMode ? 'text-[var(--gold)]' : 'text-[var(--muted)]'}`}>
                          {duelMode ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoVerifyDeepSeek && !deepSeekOnlyMode && !duelMode && (
                      <button
                        type="button"
                        onClick={onToggleAutoVerifyDeepSeek}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[var(--surface-3)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <ShieldCheck className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                          <span>Verify DeepSeek Latar</span>
                        </span>
                        <span className={`font-mono text-xs font-semibold ${autoVerifyDeepSeek ? 'text-[var(--accent-text)]' : 'text-[var(--muted)]'}`}>
                          {autoVerifyDeepSeek ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoSpeak && (
                      <button
                        id="btn-auto-speak-toggle"
                        type="button"
                        onClick={onToggleAutoSpeak}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-3)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--text)]">
                          <Volume2 className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                          <span>Bacakan Otomatis</span>
                        </span>
                        <span className={`font-mono text-xs font-semibold ${autoSpeak ? 'text-[var(--gold)]' : 'text-[var(--muted)]'}`}>
                          {autoSpeak ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}
                  </div>

                  {onSelectDiscordCopyFormat && (
                    <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
                      <div className="text-xs text-[var(--muted-2)]">Format Salin ke Discord</div>
                      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--surface)]">
                        {(
                          [
                            { id: 'NORMAL', label: 'Normal' },
                            { id: 'UPPERCASE', label: 'KAPITAL' },
                            { id: 'LETTER_ONLY', label: 'A-E' },
                          ] as const
                        ).map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() => onSelectDiscordCopyFormat(fmt.id)}
                            className={`py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              discordCopyFormat === fmt.id
                                ? 'bg-[var(--accent)] text-white font-semibold'
                                : 'text-[var(--muted-2)] hover:text-[var(--text)]'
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
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
                    >
                      <Bell className="w-3 h-3" />
                      <span>Tes Bunyi Notifikasi</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Primary Action Button (Quiz Desk CTA) */}
          <div className="flex items-center gap-2 shrink-0">
            {isLoading && onCancel ? (
              <button
                id="btn-cancel-input"
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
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
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors select-none cursor-pointer whitespace-nowrap ${
                  !canSubmit
                    ? 'bg-[var(--surface-3)] text-[var(--muted)] cursor-not-allowed'
                    : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-sm'
                }`}
                title={duelMode && !deepSeekOnlyMode && !selectedImage ? 'Adu 2 AI (Enter)' : 'Jawab Kilat (Enter)'}
                aria-label="Kirim pertanyaan"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>{duelMode && !deepSeekOnlyMode && !selectedImage ? 'Adu 2 AI' : 'Jawab Kilat'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Instant 0ms Preview Strip docked cleanly below input deck */}
      {instantPreview && !isLoading && (
        <div
          id="live-instant-preview"
          className="px-3.5 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--gold)]/40 flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[var(--gold)] shrink-0">
              <Zap className="w-3 h-3 fill-current" />
              {instantPreview.cached ? 'CACHE 0ms' : 'INSTAN 0ms'}
            </span>
            <span className="text-sm font-bold text-[var(--text-strong)] truncate" title={instantPreview.answer}>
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
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer shrink-0"
            title="Salin jawaban instan tanpa menunggu"
          >
            {previewCopied ? (
              <>
                <Check className="w-3 h-3 text-[var(--accent)]" />
                <span className="text-[var(--accent)]">Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Salin</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Ultra-Clean 1-Line Quick Toggle Strip Below Composer */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--muted)]">
        <div className="flex flex-wrap items-center gap-2">
          {onToggleAutoSubmitOnPaste && (
            <button
              id="btn-auto-paste-toggle"
              type="button"
              onClick={onToggleAutoSubmitOnPaste}
              className={`hover:text-[var(--text)] transition-colors cursor-pointer ${
                autoSubmitOnPaste ? 'text-[var(--accent-text)] font-medium' : ''
              }`}
            >
              Auto-Paste: {autoSubmitOnPaste ? 'ON' : 'OFF'}
            </button>
          )}

          {onToggleAutoFocusClipboard && (
            <>
              <span aria-hidden="true">·</span>
              <button
                id="btn-auto-focus-clipboard-toggle"
                type="button"
                onClick={onToggleAutoFocusClipboard}
                className={`hover:text-[var(--text)] transition-colors cursor-pointer ${
                  autoFocusClipboard ? 'text-[var(--accent-text)] font-medium' : ''
                }`}
              >
                Auto-Baca: {autoFocusClipboard ? 'ON' : 'OFF'}
              </button>
            </>
          )}

          {onToggleDuelMode && !deepSeekOnlyMode && (
            <>
              <span aria-hidden="true">·</span>
              <button
                id="btn-duel-mode-toggle"
                type="button"
                disabled={isLoading}
                onClick={onToggleDuelMode}
                className={`hover:text-[var(--text)] transition-colors cursor-pointer ${
                  duelMode ? 'text-[var(--text)] font-semibold' : ''
                }`}
              >
                Adu 2 AI: {duelMode ? 'ON' : 'OFF'}
              </button>
            </>
          )}

          {onToggleAutoVerifyDeepSeek && !deepSeekOnlyMode && !duelMode && (
            <>
              <span aria-hidden="true">·</span>
              <button
                id="btn-auto-verify-toggle"
                type="button"
                onClick={onToggleAutoVerifyDeepSeek}
                className={`hover:text-[var(--text)] transition-colors cursor-pointer ${
                  autoVerifyDeepSeek ? 'text-[var(--accent-text)] font-medium' : ''
                }`}
              >
                Verify: {autoVerifyDeepSeek ? 'ON' : 'OFF'}
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 tabular-nums">
          {onSelectDiscordCopyFormat && (
            <button
              id={`btn-copy-format-${discordCopyFormat.toLowerCase()}`}
              type="button"
              onClick={() => {
                const order: DiscordCopyFormat[] = ['NORMAL', 'UPPERCASE', 'LETTER_ONLY'];
                onSelectDiscordCopyFormat(order[(order.indexOf(discordCopyFormat) + 1) % order.length]);
              }}
              className="hover:text-[var(--text)] transition-colors cursor-pointer"
              title="Klik untuk ganti format Auto-Copy ke Discord"
            >
              Salin:{' '}
              <span className="text-[var(--text)]">
                {discordCopyFormat === 'UPPERCASE'
                  ? 'KAPITAL'
                  : discordCopyFormat === 'LETTER_ONLY'
                  ? 'A-E'
                  : 'Normal'}
              </span>
            </button>
          )}
          <span aria-hidden="true">·</span>
          <span>{question.length} kar</span>
        </div>
      </div>
    </div>
  );
};
