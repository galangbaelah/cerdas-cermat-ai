import React, { useState, useRef, useEffect } from 'react';
import { QuizStats, QuizMode } from '../types';
import {
  PanelLeft,
  SquarePen,
  ChevronDown,
  Columns2,
  Lock,
  Check,
  Zap,
} from 'lucide-react';
import { BuzzerTrainer } from './BuzzerTrainer';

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
}) => {
  const [modeOpen, setModeOpen] = useState(false);
  const modeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!modeOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (modeRef.current && !modeRef.current.contains(e.target as Node)) {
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
  }, [modeOpen]);

  const activeMeta = MODE_OPTIONS.find((m) => m.id === currentMode) || MODE_OPTIONS[0];
  const avgSeconds = stats.averageLatencyMs > 0 ? (stats.averageLatencyMs / 1000).toFixed(2) : '0.00';

  return (
    <header className="w-full h-12 border-b border-white/[0.05] bg-[var(--bg)]/90 backdrop-blur-md sticky top-0 z-30 shrink-0">
      <div className="h-full px-3 sm:px-5 flex items-center justify-between gap-2">
        {/* Left: Sidebar Toggle + New Chat + ChatGPT-style Mode/Model Dropdown */}
        <div className="flex items-center gap-1.5 min-w-0">
          {!isSidebarOpen && (
            <button
              id="btn-open-sidebar"
              type="button"
              onClick={onToggleSidebar}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
              title="Buka bilah samping"
              aria-label="Buka bilah samping"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          {/* Mobile sidebar trigger when desktop sidebar is technically open in state */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0 lg:hidden ${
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
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
              title="Obrolan Baru"
              aria-label="Obrolan Baru"
            >
              <SquarePen className="w-4 h-4" />
            </button>
          )}

          {/* ChatGPT-style Model & Mode Selector */}
          <div ref={modeRef} className="relative min-w-0">
            <button
              id="btn-mode-selector"
              type="button"
              disabled={disabled}
              onClick={() => setModeOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={modeOpen}
              className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-full border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-sm font-semibold text-[var(--text)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              title="Pilih mode cerdas cermat"
            >
              <Zap className="w-4 h-4 text-[var(--accent)] shrink-0 hidden sm:block" />
              <span className="truncate">Cerdas Cermat AI</span>
              <span className="text-xs font-normal text-[var(--muted)]">
                · {activeTab === 'rumus' ? 'Rumus' : activeTab === 'bank' ? 'Bank Soal' : activeMeta.shortLabel}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
            </button>

            {modeOpen && (
              <div className="absolute left-0 top-full mt-1.5 w-64 py-1.5 bg-[var(--surface-2)] border border-white/[0.1] rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.45)] z-50">
                <div className="px-3 py-1.5 text-xs font-medium text-[var(--muted)]">
                  Mode Penjawab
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
                      className={`w-full text-left px-3 min-h-[44px] text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isActive
                          ? 'bg-white/[0.08] text-[var(--text)] font-semibold'
                          : 'text-[var(--text-2)] hover:bg-white/[0.05]'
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
            )}
          </div>

          {deepSeekOnlyMode && (
            <span className="hidden md:inline-block text-xs font-mono text-[var(--accent)] whitespace-nowrap shrink-0 pl-1">
              · DeepSeek Only
            </span>
          )}
        </div>

        {/* Right: Clean Single-Line Quick Utilities */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            id="header-avg-latency"
            className="hidden md:inline-block text-xs font-mono tabular-nums text-[var(--muted)] pr-2 whitespace-nowrap shrink-0"
            title={`Rata-rata respons produksi (${stats.totalAnswered} soal)`}
          >
            Avg {avgSeconds}s
          </span>

          <BuzzerTrainer compact />

          {onToggleMiniMode && (
            <button
              id="btn-toggle-mini-mode"
              type="button"
              onClick={onToggleMiniMode}
              aria-pressed={!!miniMode}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                miniMode
                  ? 'bg-[var(--accent)]/15 border-[var(--accent)]/45 text-[var(--accent)]'
                  : 'bg-[var(--surface-2)] border-white/[0.08] text-[var(--text)] hover:bg-[var(--border)]'
              }`}
              title="Buka Pop-up Mode Mini / Always-on-Top Discord (Alt+M)"
            >
              <Columns2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Mode Mini</span>
            </button>
          )}

          {onLockApp && (
            <button
              type="button"
              onClick={onLockApp}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0 lg:hidden"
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
