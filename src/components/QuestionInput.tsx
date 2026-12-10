import React, { useRef, useEffect, useState } from 'react';
import {
  Send,
  X,
  Loader2,
  Image as ImageIcon,
  ClipboardPaste,
  MessageSquare,
  Lightbulb,
  ChevronDown,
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
  Music,
  Award,
  Sparkles,
  Scale,
} from 'lucide-react';
import { QuizMode } from '../types';
import { AI_SPECIALIZED_PRESETS, getSpecializedPreset } from '../constants/modePresets';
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

const MODES: { id: QuizMode; label: string; shortLabel: string }[] = [
  { id: 'AUTO', label: 'AUTO (Otomatis)', shortLabel: 'AUTO' },
  { id: 'NORMAL', label: 'Umum / Fakta', shortLabel: 'UMUM' },
  { id: 'PILIHAN GANDA', label: 'Pilihan Ganda (A-E)', shortLabel: 'PILGAN' },
  { id: 'MATEMATIKA', label: 'Matematika Cepat', shortLabel: 'MTK' },
  { id: 'TEBAK-TEBAKAN', label: 'Tebak-Tebakan', shortLabel: 'TEBAKAN' },
  { id: 'SOAL GAMBAR', label: 'Soal Gambar (AI Vision)', shortLabel: 'GAMBAR' },
  { id: 'TEBAK LIRIK', label: 'Tebak Lirik Lagu', shortLabel: 'LIRIK' },
  { id: 'TEBAK LOGO', label: 'Tebak Logo / Brand', shortLabel: 'LOGO' },
];

const SAMPLE_QUESTIONS: Record<QuizMode, string[]> = {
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
  ],
  'TEBAK-TEBAKAN': [
    'Berapa banyak hewan yang dibawa Musa ke dalam bahtera?',
    'Ada berapa bulan dalam setahun yang memiliki 28 hari?',
    'Jika Anda menyalip pelari posisi kedua, Anda di posisi ke berapa?',
  ],
  'SOAL GAMBAR': [
    'Upload / Ctrl+V screenshot soal, hewan, karakter, atau bendera untuk dijawab otomatis',
    'Hewan apa yang menjadi ikon pada lambang negara Indonesia?',
  ],
  'TEBAK LIRIK': [
    'Hati-hati di jalan, melaju di jalan yang tak berujung...',
    'Ku menangis membayangkan betapa kejamnya dirimu atas diriku...',
    'Is this the real life, is this just fantasy, caught in a landslide...',
  ],
  'TEBAK LOGO': [
    'Upload / Ctrl+V gambar logo untuk mengenali nama resmi brand, aplikasi, atau klub',
    'Logo burung biru atau tanda centang hijau bulat dengan tiga garis suara hitam',
  ],
};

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
  const dropdownRef = useRef<HTMLDivElement>(null);
  const voiceSessionRef = useRef<VoiceSessionController | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false);
  const [previewCopied, setPreviewCopied] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const voiceSupported = isVoiceInputSupported();
  const screenCaptureSupported = isScreenCaptureSupported();

  useEffect(() => {
    textareaRef.current?.focus();
    return () => {
      voiceSessionRef.current?.abort();
      voiceSessionRef.current = null;
    };
  }, []);

  const handleToggleVoice = () => {
    if (isLoading) return;
    if (isListening) {
      voiceSessionRef.current?.stop();
      return;
    }

    setVoiceError(null);
    setIsListening(true);
    const session = startIndonesianVoiceRecognition({
      onInterim: (transcript) => {
        setQuestion(transcript);
      },
      onFinal: (transcript) => {
        setQuestion(transcript);
        onSubmit(transcript);
      },
      onError: (msg) => {
        setVoiceError(msg);
      },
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

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setModeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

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

  const handleDragLeave = () => {
    setIsDragging(false);
  };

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

  const handleQuickPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        const { cleaned } = cleanDiscordPaste(text);
        setQuestion(cleaned || text);
        textareaRef.current?.focus();
      }
    } catch {
      textareaRef.current?.focus();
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

  const samples = SAMPLE_QUESTIONS[mode] || SAMPLE_QUESTIONS.AUTO;
  const activeModeMeta = MODES.find((m) => m.id === mode) || MODES[0];
  const activePreset = getSpecializedPreset(mode);
  const canSubmit = !isLoading && (question.trim().length > 0 || selectedImage !== null);

  const handleSelectSpecializedPreset = (presetId: QuizMode) => {
    if (isLoading || !onSelectMode) return;
    onSelectMode(presetId);
    textareaRef.current?.focus();
  };

  return (
    <div
      id="question-input-card"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-[20px] p-5 sm:p-6 flex flex-col justify-between h-full transition-colors duration-150 shadow-[0_12px_32px_rgba(0,0,0,0.45)] border ${
        isDragging
          ? 'bg-[#131E29] border-[#00D5F2]/60'
          : 'bg-[#111720] border-white/[0.08]'
      }`}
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

      <div className="space-y-4">
        {/* Panel Title + Mode Selector */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#00D5F2]/12 border border-[#00D5F2]/25 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4 text-[#00D5F2]" />
            </span>
            <h2 className="text-base sm:text-lg font-semibold text-[#F5F7FA] tracking-tight">
              Pertanyaan
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {(question.trim() || selectedImage) && (
              <button
                id="clear-question-btn"
                type="button"
                onClick={() => {
                  setQuestion('');
                  if (selectedImage) onRemoveImage();
                }}
                disabled={isLoading}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#161D27] hover:bg-[#1D2633] border border-white/[0.08] text-xs text-[#929CAA] hover:text-[#F5F7FA] transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Bersihkan</span>
              </button>
            )}

            {onSelectMode && (
              <div ref={dropdownRef} className="relative">
                <button
                  id="btn-mode-selector"
                  type="button"
                  disabled={isLoading}
                  onClick={() => setModeDropdownOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#161D27] hover:bg-[#1D2633] border border-white/[0.08] text-xs font-medium text-[#929CAA] hover:text-[#F5F7FA] transition-colors cursor-pointer whitespace-nowrap"
                  title="Pilih mode pertanyaan"
                >
                  <span className="text-[#00D5F2] font-mono text-[11px] font-semibold">
                    {activeModeMeta.shortLabel}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {modeDropdownOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-48 py-1.5 bg-[#111720] border border-white/[0.12] rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.65)] z-40">
                    {MODES.map((m) => (
                      <button
                        key={m.id}
                        id={`mode-button-${m.id.toLowerCase().replace(/\s+/g, '-')}`}
                        type="button"
                        onClick={() => {
                          onSelectMode(m.id);
                          setModeDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs transition-colors cursor-pointer flex items-center justify-between ${
                          mode === m.id
                            ? 'bg-[#00D5F2]/12 text-[#00D5F2] font-semibold'
                            : 'text-[#F5F7FA] hover:bg-[#161D27]'
                        }`}
                      >
                        <span>{m.label}</span>
                        {mode === m.id && <span className="w-1.5 h-1.5 rounded-full bg-[#00D5F2]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Separated 1-Click Specialized AI Mode + Prompt Presets */}
        {onSelectMode && (
          <div id="ai-preset-buttons-strip" className="space-y-2">
            <div className="grid grid-cols-3 gap-2">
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
                    disabled={isLoading}
                    onClick={() => handleSelectSpecializedPreset(preset.id)}
                    title={preset.description}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-all duration-150 cursor-pointer select-none ${
                      isActive
                        ? 'bg-[#00D5F2]/16 border-[#00D5F2] text-[#00D5F2] shadow-[0_4px_14px_rgba(0,213,242,0.16)]'
                        : 'bg-[#161D27] hover:bg-[#1C2430] border-white/[0.08] hover:border-[#00D5F2]/35 text-[#F5F7FA]'
                    } disabled:opacity-60 disabled:cursor-not-allowed`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[#00D5F2]' : 'text-[#929CAA]'
                      }`}
                    />
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {activePreset && (
              <div
                id="active-mode-prompt-banner"
                className="rounded-xl bg-[#0B1722] border border-[#00D5F2]/35 px-3 py-2.5 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-[#00D5F2] shrink-0 mt-0.5" />
                    <p className="text-[11px] text-[#CBD5E1] leading-snug">
                      <span className="font-semibold text-[#00D5F2]">{activePreset.label}</span>
                      {' · '}
                      {activePreset.activePromptText}
                    </p>
                  </div>
                  <button
                    id="btn-reset-mode-auto"
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSelectMode('AUTO')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#161D27] hover:bg-[#1D2633] border border-white/[0.08] text-[10px] font-medium text-[#929CAA] hover:text-[#F5F7FA] shrink-0 cursor-pointer"
                    title="Kembalikan ke mode AUTO"
                  >
                    <X className="w-3 h-3" />
                    <span>AUTO</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {activePreset.requiresVisualHint ? (
                    <>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#00D5F2] hover:bg-[#22E0FB] text-[#080B10] text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        <ImageIcon className="w-3 h-3" />
                        <span>Pilih Gambar</span>
                      </button>
                      {onScreenCapture && screenCaptureSupported && !deepSeekOnlyMode && (
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={onScreenCapture}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#161D27] hover:bg-[#1D2633] border border-white/[0.1] text-[#F5F7FA] text-[11px] font-medium transition-colors cursor-pointer"
                        >
                          <Monitor className="w-3 h-3 text-[#00D5F2]" />
                          <span>Tangkap Layar</span>
                        </button>
                      )}
                      <span className="text-[10px] text-[#929CAA] ml-1">
                        atau tekan <strong className="text-[#F5F7FA]">Ctrl+V</strong> screenshot
                      </span>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={handlePasteAndBlitz}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#00D5F2] hover:bg-[#22E0FB] text-[#080B10] text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <ClipboardPaste className="w-3 h-3" />
                      <span>Tempel Lirik &amp; Jawab</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Spacious Question Textarea */}
        <div className="rounded-2xl bg-[#0B0F16] border border-white/[0.07] focus-within:border-[#00D5F2]/60 transition-colors p-4">
          <textarea
            id="question-input-field"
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
                : 'Ketik soal cerdas cermat di sini...'
            }
            rows={selectedImage ? 3 : 5}
            disabled={isLoading}
            className="w-full bg-transparent border-none text-base sm:text-lg font-normal focus:ring-0 focus:outline-none placeholder:text-[#636E7E] text-[#F5F7FA] resize-none leading-relaxed selection:bg-[#00D5F2] selection:text-[#080B10]"
          />
        </div>

        {/* Google-Instant Live Answer Preview (0 ms while typing, before pressing Enter) */}
        {instantPreview && !isLoading && (
          <div
            id="live-instant-preview"
            className="px-3.5 py-2.5 rounded-xl bg-[#0B1722] border border-[#00D5F2]/35 flex items-center justify-between gap-3"
          >
            <div className="min-w-0 flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#00D5F2]/15 text-[#00D5F2] text-[10px] font-mono font-semibold shrink-0">
                <Zap className="w-3 h-3 fill-[#00D5F2]" />
                {instantPreview.cached ? 'CACHE 0ms' : 'INSTAN 0ms'}
              </span>
              <span className="text-sm sm:text-base font-bold text-[#F5F7FA] truncate" title={instantPreview.answer}>
                {instantPreview.answer}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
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
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#161D27] hover:bg-[#1D2633] border border-white/[0.10] text-xs font-medium text-[#F5F7FA] transition-colors cursor-pointer"
                title="Salin jawaban instan tanpa menunggu"
              >
                {previewCopied ? (
                  <>
                    <Check className="w-3 h-3 text-[#16D99A]" />
                    <span className="text-[#16D99A]">Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#00D5F2]" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Image Preview if attached */}
        {selectedImage && (
          <div
            id="image-preview-card"
            className="p-3 rounded-xl bg-[#161D27] border border-white/[0.08] flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#080B10] border border-white/[0.08] shrink-0">
                <img
                  id="preview-image"
                  src={selectedImage}
                  alt="Preview soal gambar"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-[#F5F7FA] font-medium truncate">
                  <ImageIcon className="w-3.5 h-3.5 text-[#00D5F2] shrink-0" />
                  <span className="truncate">{selectedImageFile?.name || 'Gambar terunggah'}</span>
                </div>
                <span className="text-[11px] text-[#929CAA] block mt-0.5">
                  Siap dianalisis dengan Vision AI
                </span>
              </div>
            </div>

            <button
              id="btn-remove-image"
              type="button"
              disabled={isLoading}
              onClick={onRemoveImage}
              title="Hapus gambar"
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#111720] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-400/40 text-[#929CAA] hover:text-rose-300 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Error notice */}
        {(error || voiceError) && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {voiceError || error}
          </div>
        )}

        {/* Character Count + Primary CTA Row */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="text-xs sm:text-sm text-[#929CAA] tabular-nums flex items-center gap-2 flex-wrap">
            <span>{question.length} karakter</span>
            {selectedImage && <span className="text-[#16D99A]">· Gambar siap</span>}
            {duelMode && !deepSeekOnlyMode && !selectedImage && (
              <span className="text-[#00D5F2] font-medium">· Adu 2 AI Paralel</span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isLoading && onCancel && (
              <button
                id="btn-cancel-input"
                type="button"
                onClick={onCancel}
                className="px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                <span>Batalkan</span>
              </button>
            )}

            <button
              id="btn-jawab-sekarang"
              type="button"
              onClick={() => onSubmit()}
              disabled={!canSubmit}
              className={`px-5 sm:px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 select-none inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                !canSubmit
                  ? 'bg-[#161D27] text-[#636E7E] border border-white/[0.06] cursor-not-allowed'
                  : 'bg-[#00D5F2] hover:bg-[#22E0FB] active:scale-[0.98] text-[#080B10] shadow-[0_6px_20px_rgba(0,213,242,0.22)]'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{duelMode && !deepSeekOnlyMode && !selectedImage ? 'Mengadu 2 AI...' : 'Memproses...'}</span>
                </>
              ) : duelMode && !deepSeekOnlyMode && !selectedImage ? (
                <>
                  <Scale className="w-4 h-4" />
                  <span>Adu 2 AI</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Jawab Kilat</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Secondary Actions Row */}
        <div id="image-upload-trigger" className="flex flex-wrap items-center gap-2.5">
          <button
            id="btn-quick-paste"
            type="button"
            disabled={isLoading}
            onClick={handleQuickPaste}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#161D27] hover:bg-[#1C2430] border border-white/[0.08] hover:border-white/[0.16] text-xs sm:text-sm font-medium text-[#F5F7FA] transition-colors cursor-pointer"
          >
            <ClipboardPaste className="w-4 h-4 text-[#00D5F2]" />
            <span>Tempel Teks</span>
          </button>

          <button
            id="btn-upload-image"
            type="button"
            disabled={isLoading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#161D27] hover:bg-[#1C2430] border border-white/[0.08] hover:border-white/[0.16] text-xs sm:text-sm font-medium text-[#F5F7FA] transition-colors cursor-pointer"
          >
            <ImageIcon className="w-4 h-4 text-[#00D5F2]" />
            <span>Upload Gambar</span>
          </button>

          {onScreenCapture && screenCaptureSupported && !deepSeekOnlyMode && (
            <button
              id="btn-screen-capture"
              type="button"
              disabled={isLoading}
              onClick={onScreenCapture}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#161D27] hover:bg-[#1C2430] border border-white/[0.08] hover:border-[#00D5F2]/35 text-xs sm:text-sm font-medium text-[#F5F7FA] transition-colors cursor-pointer"
              title="Tangkap layar soal 1-klik lalu langsung jawab dengan Vision"
            >
              <Monitor className="w-4 h-4 text-[#00D5F2]" />
              <span>Tangkap Layar</span>
            </button>
          )}

          <button
            id="btn-voice-input"
            type="button"
            disabled={isLoading || !voiceSupported}
            onClick={handleToggleVoice}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              isListening
                ? 'bg-rose-500/15 border-rose-400/50 text-rose-300 animate-pulse'
                : !voiceSupported
                ? 'bg-[#161D27] border-white/[0.06] text-[#636E7E] cursor-not-allowed'
                : 'bg-[#161D27] hover:bg-[#1C2430] border-white/[0.08] hover:border-[#00D5F2]/35 text-[#F5F7FA]'
            }`}
            title={
              !voiceSupported
                ? 'Browser tidak mendukung Web Speech API (gunakan Chrome/Edge)'
                : isListening
                ? 'Klik untuk berhenti dan langsung kirim suara'
                : 'Input suara Bahasa Indonesia — bicara lalu langsung terjawab'
            }
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4 text-rose-400" />
                <span>Mendengarkan...</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-[#00D5F2]" />
                <span>Suara</span>
              </>
            )}
          </button>

          <button
            id="btn-paste-and-blitz"
            type="button"
            disabled={isLoading}
            onClick={handlePasteAndBlitz}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#161D27] hover:bg-[#1C2430] border border-[#00D5F2]/25 hover:border-[#00D5F2]/45 text-xs sm:text-sm font-medium text-[#00D5F2] transition-colors cursor-pointer"
            title="Tempel teks dari clipboard dan langsung jawab kilat"
          >
            <Zap className="w-3.5 h-3.5 text-[#00D5F2]" />
            <span>Paste &amp; Jawab</span>
          </button>
        </div>

        {/* Clean Automation, Discord Copy Format & Sound Test Strip */}
        <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {onToggleAutoSubmitOnPaste && (
              <button
                id="btn-auto-paste-toggle"
                type="button"
                onClick={onToggleAutoSubmitOnPaste}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                  autoSubmitOnPaste
                    ? 'bg-[#00D5F2]/12 border-[#00D5F2]/35 text-[#00D5F2]'
                    : 'bg-transparent border-white/[0.06] text-[#929CAA] hover:text-[#F5F7FA] hover:bg-[#161D27]'
                }`}
                title="Aktifkan agar Ctrl+V langsung menjawab otomatis tanpa menekan Enter"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    autoSubmitOnPaste ? 'bg-[#00D5F2]' : 'bg-[#636E7E]'
                  }`}
                />
                <span>Auto-Paste</span>
              </button>
            )}

            {onToggleAutoFocusClipboard && (
              <button
                id="btn-auto-focus-clipboard-toggle"
                type="button"
                onClick={onToggleAutoFocusClipboard}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                  autoFocusClipboard
                    ? 'bg-[#00D5F2]/15 border-[#00D5F2]/45 text-[#00D5F2]'
                    : 'bg-transparent border-white/[0.06] text-[#929CAA] hover:text-[#F5F7FA] hover:bg-[#161D27]'
                }`}
                title="Ctrl+C di Discord lalu pindah fokus ke aplikasi ini: otomatis baca clipboard, langsung jawab, & auto-copy"
              >
                <ScanSearch className="w-3 h-3" />
                <span>Auto-Baca</span>
              </button>
            )}

            {onToggleDuelMode && !deepSeekOnlyMode && (
              <button
                id="btn-duel-mode-toggle"
                type="button"
                disabled={isLoading}
                onClick={onToggleDuelMode}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  duelMode
                    ? 'bg-[#00D5F2]/16 border-[#00D5F2]/50 text-[#00D5F2] font-semibold'
                    : 'bg-transparent border-white/[0.06] text-[#929CAA] hover:text-[#F5F7FA] hover:bg-[#161D27]'
                }`}
                title={
                  duelMode
                    ? 'Mode Adu 2 AI Paralel aktif: Groq & DeepSeek langsung dijalankan bersamaan lalu dibandingkan'
                    : 'Aktifkan Adu 2 AI Paralel (Groq vs DeepSeek) untuk soal rawan salah/jebakan'
                }
              >
                <Scale className="w-3 h-3" />
                <span>Adu 2 AI</span>
              </button>
            )}

            {onToggleAutoVerifyDeepSeek && !deepSeekOnlyMode && !duelMode && (
              <button
                id="btn-auto-verify-toggle"
                type="button"
                onClick={onToggleAutoVerifyDeepSeek}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  autoVerifyDeepSeek
                    ? 'bg-[#16D99A]/12 border-[#16D99A]/35 text-[#16D99A]'
                    : 'bg-transparent border-white/[0.06] text-[#929CAA] hover:text-[#F5F7FA] hover:bg-[#161D27]'
                }`}
                title={
                  autoVerifyDeepSeek
                    ? 'Verifikasi latar DeepSeek aktif (akurasi maksimal, ~1.400 token/soal Groq)'
                    : 'Mode hemat token: jawaban kilat Groq tidak diverifikasi ulang oleh DeepSeek'
                }
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Verify</span>
              </button>
            )}

            {onToggleAutoSpeak && (
              <button
                id="btn-auto-speak-toggle"
                type="button"
                onClick={onToggleAutoSpeak}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                  autoSpeak
                    ? 'bg-amber-400/12 border-amber-400/35 text-amber-300'
                    : 'bg-transparent border-white/[0.06] text-[#929CAA] hover:text-[#F5F7FA] hover:bg-[#161D27]'
                }`}
                title="Mode Lomba Beregu: otomatis membacakan jawaban dengan suara cepat begitu hasil keluar"
              >
                <Volume2 className="w-3 h-3" />
                <span>Suara</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {onSelectDiscordCopyFormat && (
              <div
                className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0B0F16] border border-white/[0.07]"
                title="Format teks saat Auto-Copy / Salin ke Discord"
              >
                {(
                  [
                    { id: 'NORMAL', label: 'Normal' },
                    { id: 'UPPERCASE', label: 'KAPITAL' },
                    { id: 'LETTER_ONLY', label: 'A-E' },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    id={`btn-copy-format-${fmt.id.toLowerCase()}`}
                    type="button"
                    onClick={() => onSelectDiscordCopyFormat(fmt.id)}
                    className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                      discordCopyFormat === fmt.id
                        ? 'bg-[#00D5F2] text-[#080B10]'
                        : 'text-[#929CAA] hover:text-[#F5F7FA]'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            )}

            <button
              id="btn-test-sound-input"
              type="button"
              onClick={() => soundEffects.playSuccessDing()}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#161D27] hover:bg-[#1D2633] border border-white/[0.07] text-[11px] font-medium text-[#929CAA] hover:text-[#F5F7FA] transition-colors cursor-pointer"
              title="Uji bunyi notifikasi jawaban"
            >
              <Bell className="w-3 h-3 text-[#00D5F2]" />
              <span>Tes</span>
            </button>
          </div>
        </div>

        {focusClipboardError && (
          <div
            id="focus-clipboard-error-banner"
            className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3.5 py-2 text-xs text-rose-200 flex items-center justify-between gap-2"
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
      </div>

      {/* Bottom Sample Questions Strip */}
      <div className="mt-5 rounded-[14px] bg-[#161D27] border border-white/[0.06] px-4 py-3">
        <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#00D5F2] shrink-0 sm:pt-0.5">
            <Lightbulb className="w-4 h-4 text-[#00D5F2]" />
            <span>Contoh pertanyaan:</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {samples.slice(0, 2).map((sample, idx) => (
              <button
                key={idx}
                id={`sample-question-${idx}`}
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setQuestion(sample);
                  textareaRef.current?.focus();
                }}
                className="text-left text-xs text-[#929CAA] hover:text-[#F5F7FA] transition-colors cursor-pointer"
                title={sample}
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
