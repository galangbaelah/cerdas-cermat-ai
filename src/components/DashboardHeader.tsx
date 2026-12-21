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
  PanelLeft,
  SquarePen,
  ChevronDown,
  Columns2,
  Lock,
  Check,
  Trophy,
  Search,
} from 'lucide-react';
import { BuzzerTrainer } from './BuzzerTrainer';
import { cn } from '../utils/cn';
import { buttonVariants } from './ui/buttonVariants';

interface DashboardHeaderProps {
  stats: QuizStats;
  currentMode: QuizMode;
  onSelectMode: (mode: QuizMode) => void;
  activeTab: 'console' | 'rumus' | 'bank';
  onSelectTab: (tab: 'console' | 'rumus' | 'bank') => void;
  disabled?: boolean;
  deepSeekOnlyMode?: boolean;
  miniMode?: boolean;
  onToggleMiniMode?: () => void;
  onLockApp?: () => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onOpenCommandPalette?: () => void;
}

const MODE_OPTIONS: Array<{ id: QuizMode; label: string; shortLabel: string; hint: string }> = [
  { id: 'AUTO', label: 'AUTO (Otomatis)', shortLabel: 'AUTO', hint: 'Deteksi jenis soal otomatis' },
  { id: 'NORMAL', label: 'Umum / Fakta', shortLabel: 'Umum', hint: 'Pengetahuan umum kilat' },
  { id: 'PILIHAN GANDA', label: 'Pilihan Ganda (A-E)', shortLabel: 'Pilihan Ganda', hint: 'Presisi huruf & opsi jawaban' },
  { id: 'MATEMATIKA', label: 'Matematika Cepat', shortLabel: 'Matematika', hint: 'Hitung deterministik cepat' },
  { id: 'TEBAK-TEBAKAN', label: 'Tebak-Tebakan', shortLabel: 'Tebak-Tebakan', hint: 'Asah otak & soal jebakan' },
  { id: 'SOAL GAMBAR', label: 'Soal Gambar (Vision)', shortLabel: 'Soal Gambar', hint: 'Analisis screenshot atau foto' },
  { id: 'TEBAK LIRIK', label: 'Tebak Lirik Lagu', shortLabel: 'Tebak Lirik', hint: 'Judul lagu, penyanyi & sambung lirik' },
  { id: 'TEBAK LOGO', label: 'Tebak Logo / Brand', shortLabel: 'Tebak Logo', hint: 'Identifikasi brand & klub' },
  { id: 'LOKAL KETAT', label: 'Lokal Ketat (tanpa AI eksternal)', shortLabel: 'Lokal Ketat', hint: 'Hanya solver deterministik & bank terkurasi; ragu = TIDAK PASTI' },
];

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  stats,
  currentMode,
  onSelectMode,
  activeTab,
  onSelectTab,
  disabled = false,
  deepSeekOnlyMode = false,
  miniMode = false,
  onToggleMiniMode,
  onLockApp,
  isSidebarOpen,
  onToggleSidebar,
  onNewChat,
  onOpenCommandPalette,
}) => {
  const [modeOpen, setModeOpen] = useState(false);
  const modeRef = useRef<HTMLDivElement>(null);
  const { refs, floatingStyles } = useFloating({
    open: modeOpen,
    onOpenChange: setModeOpen,
    placement: 'bottom-start',
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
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
      if (e.key === 'Escape') setModeOpen(false);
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

  return (
    <header className="w-full h-14 border-b border-[var(--border)] bg-[var(--surface)] sticky top-0 z-30 shrink-0">
      <div className="h-full px-2 sm:px-5 flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
        {/* Left: Navigation Rail Toggle + New Session + Quiz Mode Selector */}
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 flex-1">
          {!isSidebarOpen && (
            <button
              id="btn-open-sidebar"
              type="button"
              onClick={onToggleSidebar}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer shrink-0"
              title="Buka panel navigasi"
              aria-label="Buka panel navigasi"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          {/* Mobile sidebar trigger when desktop sidebar is technically open in state */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer shrink-0 lg:hidden ${
              !isSidebarOpen ? 'hidden' : ''
            }`}
            title="Buka menu & riwayat"
            aria-label="Buka menu"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          {!isSidebarOpen && (
            <button
              id="btn-new-chat-header"
              type="button"
              onClick={onNewChat}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer shrink-0"
              title="Sesi Baru"
              aria-label="Sesi Baru"
            >
              <SquarePen className="w-4 h-4" />
            </button>
          )}

          {/* Arena Mode Selector */}
          <div ref={modeRef} className="relative min-w-0 max-w-full">
            <button
              id="btn-mode-selector"
              ref={refs.setReference}
              type="button"
              disabled={disabled}
              onClick={() => setModeOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={modeOpen}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 min-h-[44px] max-w-full rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 hover:bg-[var(--surface-2)] text-xs sm:text-sm font-semibold text-[var(--text-strong)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              title="Pilih mode cerdas cermat"
            >
              <Trophy className="w-4 h-4 text-[var(--gold)] shrink-0 hidden sm:block" />
              <span className="truncate min-w-0">Cerdas Cermat AI</span>
              <span className="text-xs font-medium text-[var(--accent-text)] shrink-0">
                · {activeTab === 'rumus' ? 'Rumus' : activeTab === 'bank' ? 'Bank Soal' : activeMeta.shortLabel}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
            </button>

            {modeOpen && (
              <FloatingPortal>
                <div
                  ref={refs.setFloating}
                  style={floatingStyles}
                  className="w-72 max-w-[calc(100vw-1rem)] py-1.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl shadow-lg shadow-black/30 z-50"
                >
                  <div className="px-3.5 py-1.5 text-xs font-semibold text-[var(--muted-2)] border-b border-[var(--border)] mb-1">
                    Mode Kompetisi Soal
                  </div>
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
                        className={`w-full text-left px-3.5 min-h-[44px] text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isActive
                            ? 'bg-[var(--accent)]/15 text-[var(--text-strong)] font-semibold'
                            : 'text-[var(--text-2)] hover:bg-[var(--surface-3)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{m.label}</div>
                          <div className="text-xs text-[var(--muted)] font-normal truncate">{m.hint}</div>
                        </div>
                        {isActive && <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </FloatingPortal>
            )}
          </div>

          {deepSeekOnlyMode && (
            <span className="hidden md:inline-block text-xs font-mono text-[var(--gold)] whitespace-nowrap shrink-0 pl-1">
              · DeepSeek Only
            </span>
          )}
        </div>

        {/* Right: Single-Line Quick Arena Utilities */}
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          <span
            id="header-avg-latency"
            className="hidden md:inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[var(--muted-2)] pr-2 whitespace-nowrap shrink-0"
            title={`Rata-rata respons produksi (${stats.totalAnswered} soal)`}
          >
            <span>Avg</span>
            <NumberFlow
              value={avgSecondsNum}
              format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
              suffix="s"
            />
          </span>

          {onOpenCommandPalette && (
            <button
              id="btn-command-palette"
              type="button"
              onClick={onOpenCommandPalette}
              className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'px-2')}
              title="Perintah cepat (Ctrl+K)"
              aria-label="Buka perintah cepat"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline font-mono text-xs text-[var(--muted)]">Ctrl+K</span>
            </button>
          )}

          <BuzzerTrainer compact />

          {onToggleMiniMode && (
            <button
              id="btn-toggle-mini-mode"
              type="button"
              onClick={onToggleMiniMode}
              aria-pressed={!!miniMode}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[44px] min-w-[40px] sm:min-w-[44px] rounded-xl border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                miniMode
                  ? 'bg-[var(--accent)]/15 border-[var(--accent)]/45 text-[var(--accent-text)]'
                  : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-3)]'
              }`}
              title="Buka Pop-up Mode Mini / Always-on-Top Discord (Alt+M)"
              aria-label="Mode Mini"
            >
              <Columns2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Mode Mini</span>
            </button>
          )}

          {onLockApp && (
            <button
              type="button"
              onClick={onLockApp}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer shrink-0 lg:hidden"
              title="Kunci aplikasi dengan PIN"
              aria-label="Kunci aplikasi"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
