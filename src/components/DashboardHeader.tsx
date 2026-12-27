import React, { useState, useRef, useEffect } from 'react';
import {
  useFloating,
  autoUpdate,
  offset,
  flip,
  shift,
  FloatingPortal,
} from '@floating-ui/react';
import NumberFlow from '@number-flow/react';
import { QuizStats, QuizMode } from '../types';
import {
  Menu,
  SquarePen,
  ChevronDown,
  Check,
  History,
  Scale,
  ShieldCheck,
  Palette,
} from 'lucide-react';
import { BrandMark, APP_THEMES, AppThemeId } from './BrandMark';

interface DashboardHeaderProps {
  stats: QuizStats;
  currentMode: QuizMode;
  onSelectMode: (mode: QuizMode) => void;
  activeTab: 'console' | 'rumus' | 'bank';
  onSelectTab: (tab: 'console' | 'rumus' | 'bank') => void;
  disabled?: boolean;
  deepSeekOnlyMode?: boolean;
  duelMode?: boolean;
  onToggleDuelMode?: () => void;
  autoVerifyDeepSeek?: boolean;
  onToggleAutoVerifyDeepSeek?: () => void;
  historyCount?: number;
  theme: AppThemeId;
  onSelectTheme: (theme: AppThemeId) => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onNewChat: () => void;
}

const MODE_OPTIONS: Array<{ id: QuizMode; label: string; shortLabel: string; hint: string }> = [
  { id: 'AUTO', label: 'AUTO (Otomatis)', shortLabel: 'AUTO', hint: 'Deteksi jenis soal otomatis' },
  { id: 'NORMAL', label: 'Umum / Fakta', shortLabel: 'Umum', hint: 'Pengetahuan umum kilat' },
  { id: 'PILIHAN GANDA', label: 'Pilihan Ganda (A-E)', shortLabel: 'PG A-E', hint: 'Presisi huruf & opsi jawaban' },
  { id: 'MATEMATIKA', label: 'Matematika Cepat', shortLabel: 'Matematika', hint: 'Hitung deterministik cepat' },
  { id: 'TEBAK-TEBAKAN', label: 'Tebak-Tebakan', shortLabel: 'Tebakan', hint: 'Asah otak & soal jebakan' },
  { id: 'SOAL GAMBAR', label: 'Soal Gambar (Vision)', shortLabel: 'Gambar', hint: 'Analisis screenshot atau foto' },
  { id: 'TEBAK LIRIK', label: 'Tebak Lirik Lagu', shortLabel: 'Lirik', hint: 'Judul lagu, penyanyi & sambung lirik' },
  { id: 'TEBAK LOGO', label: 'Tebak Logo / Brand', shortLabel: 'Logo', hint: 'Identifikasi brand & klub' },
  { id: 'LOKAL KETAT', label: 'Lokal Ketat', shortLabel: 'Lokal', hint: 'Hanya solver lokal & bank terkurasi' },
];

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  stats,
  currentMode,
  onSelectMode,
  activeTab,
  onSelectTab,
  disabled = false,
  deepSeekOnlyMode = false,
  duelMode = false,
  onToggleDuelMode,
  autoVerifyDeepSeek = false,
  onToggleAutoVerifyDeepSeek,
  historyCount = 0,
  theme,
  onSelectTheme,
  isSidebarOpen,
  onToggleSidebar,
  onNewChat,
}) => {
  const [modeOpen, setModeOpen] = useState(false);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const modeRef = useRef<HTMLDivElement>(null);

  const { refs, floatingStyles } = useFloating({
    open: modeOpen,
    onOpenChange: setModeOpen,
    placement: 'bottom-end',
    whileElementsMounted: autoUpdate,
    middleware: [offset(8), flip({ padding: 12 }), shift({ padding: 12 })],
  });

  useEffect(() => {
    if (!modeOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideTrigger = modeRef.current?.contains(target);
      const insideFloating = refs.floating.current?.contains(target);
      if (!insideTrigger && !insideFloating) {
        setModeOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModeOpen(false);
        triggerBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [modeOpen, refs.floating]);

  const activeMeta = MODE_OPTIONS.find((m) => m.id === currentMode) || MODE_OPTIONS[0];
  const avgSecondsNum = stats.averageLatencyMs > 0 ? Number((stats.averageLatencyMs / 1000).toFixed(2)) : 0;

  const modeBadgeLabel =
    activeTab === 'rumus'
      ? 'Rumus'
      : activeTab === 'bank'
      ? 'Bank'
      : deepSeekOnlyMode
      ? 'DeepSeek'
      : duelMode
      ? 'Adu 2 AI'
      : activeMeta.shortLabel;

  return (
    <header className="w-full h-14 border-b border-[var(--border)] bg-[var(--surface)] sticky top-0 z-30 shrink-0">
      <div className="h-full max-w-6xl mx-auto px-2 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
        {/* Left: Drawer Trigger + BrandMark (Opsi 03) + New Session */}
        <div className="flex items-center gap-1 sm:gap-2 min-w-0">
          <button
            id="btn-open-sidebar"
            type="button"
            onClick={onToggleSidebar}
            aria-expanded={isSidebarOpen}
            aria-controls="history-overlay-drawer"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer shrink-0"
            title="Buka menu & riwayat"
            aria-label="Buka menu dan riwayat"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('console')}
            className="min-h-[44px] inline-flex items-center gap-2 px-1.5 rounded-xl hover:bg-[var(--surface-2)]/60 transition-colors cursor-pointer min-w-0"
            title="Kembali ke panggung utama"
          >
            <BrandMark size={26} />
            <span className="font-extrabold text-xs sm:text-sm tracking-[0.02em] sm:tracking-[0.04em] text-[var(--text-strong)] text-left leading-tight min-[360px]:whitespace-nowrap">
              CERDAS CERMAT
            </span>
            <span className="hidden min-[420px]:inline-flex font-mono text-xs font-extrabold tracking-wider px-1.5 py-0.5 rounded bg-[var(--accent)] text-[var(--accent-fg)] shrink-0">
              AI
            </span>
          </button>

          <button
            id="btn-new-chat-header"
            type="button"
            onClick={onNewChat}
            className="hidden sm:inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer shrink-0"
            title="Sesi Baru"
            aria-label="Mulai sesi baru"
          >
            <SquarePen className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Avg Latency (desktop) + Mode Popover + Riwayat Drawer Trigger */}
        <div className="flex items-center gap-1.5 shrink-0">
          {stats.totalAnswered > 0 && (
            <span
              id="header-avg-latency"
              className="hidden md:inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[var(--muted-2)] pr-1.5 whitespace-nowrap shrink-0"
              title={`Rata-rata respons (${stats.totalAnswered} soal)`}
            >
              <span>Avg</span>
              <NumberFlow
                value={avgSecondsNum}
                format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                suffix="s"
              />
            </span>
          )}

          {/* Mode & Theme Popover Trigger */}
          <div ref={modeRef} className="relative">
            <button
              id="btn-mode-selector"
              ref={(node) => {
                triggerBtnRef.current = node;
                refs.setReference(node);
              }}
              type="button"
              disabled={disabled}
              onClick={() => setModeOpen((prev) => !prev)}
              aria-haspopup="dialog"
              aria-expanded={modeOpen}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                modeOpen || duelMode || autoVerifyDeepSeek || deepSeekOnlyMode
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/60 text-[var(--text-strong)]'
                  : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-strong)] hover:border-[var(--border-strong)]'
              }`}
              title="Pilih mode cerdas cermat, Adu 2 AI, Verify, & Tema"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    duelMode || autoVerifyDeepSeek || deepSeekOnlyMode
                      ? 'var(--accent)'
                      : 'var(--local)',
                }}
                aria-hidden="true"
              />
              <span>{modeBadgeLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--muted-2)] shrink-0" />
            </button>

            {modeOpen && (
              <FloatingPortal>
                <div
                  ref={refs.setFloating}
                  style={floatingStyles}
                  role="dialog"
                  aria-label="Pengaturan Mode dan Tema"
                  className="w-[320px] max-w-[calc(100vw-1rem)] max-h-[min(62dvh,560px)] overflow-y-auto py-2 bg-[var(--surface)] border border-[var(--border-strong)] rounded-2xl shadow-2xl shadow-black/40 z-50"
                >
                  {/* Section 1: Duel & Verify */}
                  {!deepSeekOnlyMode && (onToggleDuelMode || onToggleAutoVerifyDeepSeek) && (
                    <div className="px-2 pb-2 mb-1.5 border-b border-[var(--border)] space-y-1">
                      <div className="px-2 py-1 text-xs font-mono font-semibold uppercase tracking-wider text-[var(--muted-2)]">
                        Strategi Mesin
                      </div>
                      {onToggleDuelMode && (
                        <button
                          id="popover-toggle-duel"
                          type="button"
                          onClick={onToggleDuelMode}
                          aria-pressed={duelMode}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 min-h-[44px] rounded-xl text-xs transition-colors cursor-pointer ${
                            duelMode
                              ? 'bg-[var(--accent-soft)] text-[var(--text-strong)] font-semibold'
                              : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <Scale className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                            <span className="truncate">Adu 2 AI Paralel</span>
                          </span>
                          <span
                            className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md ${
                              duelMode
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'bg-[var(--surface-2)] text-[var(--muted-2)]'
                            }`}
                          >
                            {duelMode ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      )}

                      {onToggleAutoVerifyDeepSeek && !duelMode && (
                        <button
                          id="popover-toggle-verify"
                          type="button"
                          onClick={onToggleAutoVerifyDeepSeek}
                          aria-pressed={autoVerifyDeepSeek}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 min-h-[44px] rounded-xl text-xs transition-colors cursor-pointer ${
                            autoVerifyDeepSeek
                              ? 'bg-[var(--local-bg)] text-[var(--text-strong)] font-semibold'
                              : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <ShieldCheck className="w-4 h-4 text-[var(--local)] shrink-0" />
                            <span className="truncate">Verify DeepSeek Latar</span>
                          </span>
                          <span
                            className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md ${
                              autoVerifyDeepSeek
                                ? 'bg-[var(--local)] text-[var(--accent-fg)]'
                                : 'bg-[var(--surface-2)] text-[var(--muted-2)]'
                            }`}
                          >
                            {autoVerifyDeepSeek ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Section 2: 4 Anti-Slop Themes */}
                  <div className="px-2 pb-2 mb-1.5 border-b border-[var(--border)]">
                    <div className="px-2 py-1 flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-[var(--muted-2)]">
                      <Palette className="w-3.5 h-3.5" />
                      <span>Tampilan · Obsidian utama</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 px-1 pt-1">
                      {APP_THEMES.map((t) => {
                        const isActive = theme === t.id;
                        return (
                          <button
                            key={t.id}
                            id={`btn-theme-${t.id}`}
                            type="button"
                            onClick={() => onSelectTheme(t.id)}
                            aria-pressed={isActive}
                            className={`flex items-center gap-2 px-2.5 min-h-[44px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text-strong)]'
                                : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-2)] hover:border-[var(--border-strong)] hover:text-[var(--text-strong)]'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-md border border-black/20 shrink-0 flex items-center justify-center"
                              style={{ backgroundColor: t.swatchBg }}
                              aria-hidden="true"
                            >
                              <span
                                className="w-2 h-2 rounded-xs"
                                style={{ backgroundColor: t.swatchAccent }}
                              />
                            </span>
                            <span className="truncate flex-1 text-left">{t.shortLabel}</span>
                            {isActive && <Check className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 3: 9 Quiz Modes */}
                  <div className="px-2">
                    <div className="px-2 py-1 text-xs font-mono font-semibold uppercase tracking-wider text-[var(--muted-2)]">
                      Mode Soal
                    </div>
                    <div className="space-y-0.5">
                      {MODE_OPTIONS.map((m) => {
                        const isActive = currentMode === m.id;
                        return (
                          <button
                            key={m.id}
                            id={`mode-button-${m.id.toLowerCase().replace(/\s+/g, '-')}`}
                            type="button"
                            onClick={() => {
                              onSelectMode(m.id);
                              onSelectTab('console');
                              setModeOpen(false);
                            }}
                            className={`w-full text-left px-2.5 min-h-[44px] rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                              isActive
                                ? 'bg-[var(--accent-soft)] text-[var(--text-strong)] font-semibold'
                                : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="truncate">{m.label}</div>
                              <div className="text-xs text-[var(--muted-2)] font-normal truncate">
                                {m.hint}
                              </div>
                            </div>
                            {isActive && (
                              <Check className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </FloatingPortal>
            )}
          </div>

          {/* Riwayat Overlay Drawer Trigger */}
          <button
            id="btn-open-history-drawer"
            type="button"
            onClick={onToggleSidebar}
            aria-expanded={isSidebarOpen}
            aria-controls="history-overlay-drawer"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-strong)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Buka drawer riwayat tanpa menggeser jawaban"
          >
            <History className="w-4 h-4 text-[var(--muted-2)] shrink-0" />
            <span className="hidden sm:inline">Riwayat</span>
            <span className="font-mono tabular-nums text-[var(--accent-text)]">
              {historyCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
