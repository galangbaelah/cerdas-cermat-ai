import React, { useState, useRef, useEffect } from 'react';
import { QuizStats, QuizMode } from '../types';
import { Zap, Landmark, AlertTriangle, TrendingUp, Terminal, Menu, X, Columns2, Lock, Sparkles, Calculator } from 'lucide-react';
import { BuzzerTrainer } from './BuzzerTrainer';
import { APP_VERSION, APP_CHANGELOG } from '../constants/appVersion';

interface DashboardHeaderProps {
  stats: QuizStats;
  currentMode: QuizMode;
  onSelectMode: (mode: QuizMode) => void;
  activeTab: 'console' | 'rumus' | 'bank';
  onSelectTab: (tab: 'console' | 'rumus' | 'bank') => void;
  bankCount: number;
  disabled?: boolean;
  errorCount?: number;
  onOpenErrorPanel?: () => void;
  deepSeekOnlyMode?: boolean;
  onToggleDeepSeekOnly?: () => void;
  miniMode?: boolean;
  onToggleMiniMode?: () => void;
  onLockApp?: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  stats,
  activeTab,
  onSelectTab,
  bankCount,
  disabled = false,
  errorCount = 0,
  onOpenErrorPanel,
  deepSeekOnlyMode = false,
  onToggleDeepSeekOnly,
  miniMode = false,
  onToggleMiniMode,
  onLockApp,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const versionContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!versionOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        versionContainerRef.current &&
        !versionContainerRef.current.contains(e.target as Node)
      ) {
        setVersionOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVersionOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [versionOpen]);

  // Average latency strictly reflects production history (never mixed with DeepSeek Only)
  const avgSeconds =
    stats.averageLatencyMs > 0 ? (stats.averageLatencyMs / 1000).toFixed(2) : '0.00';

  return (
    <header className="w-full border-b border-white/[0.08] bg-[#080B10]/95 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
        {/* Left: Brand Logo + Ultra Fast Status */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('console')}
            className="flex items-center gap-2 text-left cursor-pointer group shrink-0"
          >
            <span className="w-7 h-7 rounded-lg bg-[#00D5F2]/10 border border-[#00D5F2]/25 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-[#00D5F2] fill-[#00D5F2]" />
            </span>
            <span className="text-[13px] sm:text-base font-extrabold tracking-tight text-[#F5F7FA] whitespace-nowrap">
              CERDAS CERMAT <span className="text-[#00D5F2]">AI</span>
            </span>
          </button>

          <div ref={versionContainerRef} className="relative flex items-center gap-2 shrink-0">
            <button
              id="btn-app-version"
              type="button"
              onClick={() => setVersionOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                versionOpen
                  ? 'bg-[#00D5F2]/15 border-[#00D5F2]/60 text-[#00D5F2]'
                  : 'bg-[#111720] border-white/[0.1] text-[#929CAA] hover:text-[#F5F7FA] hover:border-white/[0.2]'
              }`}
              title={`Versi aplikasi ${APP_VERSION} — klik untuk lihat catatan pembaruan`}
            >
              <span>{APP_VERSION}</span>
            </button>

            {versionOpen && (
              <div
                id="app-version-popover"
                className="absolute left-0 top-full mt-2 w-[310px] sm:w-[360px] rounded-2xl bg-[#111720] border border-white/[0.12] shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-4 z-50 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#00D5F2]" />
                    <span className="text-xs font-bold text-[#F5F7FA]">
                      Riwayat Versi Aplikasi
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVersionOpen(false)}
                    className="p-1 rounded-md text-[#929CAA] hover:text-[#F5F7FA] cursor-pointer"
                    aria-label="Tutup daftar versi"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                  {APP_CHANGELOG.map((entry, idx) => (
                    <div key={entry.version} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#00D5F2]">
                          <span>{entry.version}</span>
                          {idx === 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#16D99A]/15 text-[#16D99A] font-sans text-[9px] font-bold uppercase">
                              Aktif
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-[#929CAA]">{entry.date}</span>
                      </div>
                      <p className="text-xs font-semibold text-[#F5F7FA]">{entry.title}</p>
                      <ul className="space-y-1 text-[11px] text-[#929CAA] leading-relaxed list-disc pl-4">
                        {entry.highlights.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#16D99A]/10 border border-[#16D99A]/25 text-[10px] font-semibold tracking-wider text-[#16D99A] uppercase whitespace-nowrap shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16D99A]" />
            ULTRA FAST
          </span>
        </div>

        {/* Right Desktop Controls */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <div className="h-5 w-px bg-white/[0.08] mr-1" aria-hidden="true" />

          {/* DeepSeek Only Toggle */}
          {onToggleDeepSeekOnly && (
            <button
              id="btn-toggle-deepseek-only"
              type="button"
              disabled={disabled}
              onClick={onToggleDeepSeekOnly}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 disabled:cursor-not-allowed ${
                deepSeekOnlyMode
                  ? 'bg-[#00D5F2]/12 border-[#00D5F2]/60 text-[#00D5F2]'
                  : 'bg-[#111720] border-white/[0.08] text-[#F5F7FA] hover:border-white/[0.16]'
              }`}
              title="Mode pengujian terisolasi menggunakan DeepSeek V4.1 Flash saja (tanpa LOCAL/GROQ/GEMINI/cache)"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  deepSeekOnlyMode ? 'bg-[#00D5F2]' : 'bg-[#929CAA]/60'
                }`}
              />
              <span>DeepSeek Only</span>
              <span
                className={`text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded ${
                  deepSeekOnlyMode
                    ? 'bg-[#00D5F2]/20 text-[#00D5F2]'
                    : 'bg-[#161D27] text-[#929CAA]'
                }`}
              >
                {deepSeekOnlyMode ? 'ON' : 'OFF'}
              </span>
            </button>
          )}

          {/* Mode Mini Pop-Up & Belah Layar Discord Toggle */}
          {onToggleMiniMode && (
            <button
              id="btn-toggle-mini-mode"
              type="button"
              onClick={onToggleMiniMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                miniMode
                  ? 'bg-[#00D5F2]/12 border-[#00D5F2]/60 text-[#00D5F2]'
                  : 'bg-[#111720] border-white/[0.08] text-[#F5F7FA] hover:border-white/[0.16]'
              }`}
              title="Buka Pop-up Mode Mini / Always-on-Top Discord (Alt+M)"
            >
              <Columns2 className="w-3.5 h-3.5 text-[#00D5F2]" />
              <span>Mode Mini</span>
            </button>
          )}

          {/* Timer & Buzzer */}
          <BuzzerTrainer />

          {/* Konsol Tab */}
          <button
            id="btn-nav-console"
            type="button"
            onClick={() => onSelectTab('console')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'console'
                ? 'bg-[#00D5F2]/10 border-[#00D5F2] text-[#F5F7FA]'
                : 'bg-transparent border-transparent text-[#929CAA] hover:text-[#F5F7FA] hover:bg-[#111720]'
            }`}
          >
            <Terminal className={`w-3.5 h-3.5 ${activeTab === 'console' ? 'text-[#00D5F2]' : 'text-[#929CAA]'}`} />
            <span>Konsol</span>
          </button>

          {/* Rumus Tab */}
          <button
            id="btn-nav-rumus"
            type="button"
            onClick={() => onSelectTab('rumus')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'rumus'
                ? 'bg-[#00D5F2]/10 border-[#00D5F2] text-[#F5F7FA]'
                : 'bg-transparent border-transparent text-[#929CAA] hover:text-[#F5F7FA] hover:bg-[#111720]'
            }`}
          >
            <Calculator className={`w-3.5 h-3.5 ${activeTab === 'rumus' ? 'text-[#00D5F2]' : 'text-[#929CAA]'}`} />
            <span>Rumus</span>
          </button>

          {/* Bank Soal Tab */}
          <button
            id="btn-nav-bank"
            type="button"
            onClick={() => onSelectTab('bank')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'bank'
                ? 'bg-[#00D5F2]/10 border-[#00D5F2] text-[#F5F7FA]'
                : 'bg-transparent border-transparent text-[#929CAA] hover:text-[#F5F7FA] hover:bg-[#111720]'
            }`}
          >
            <Landmark className={`w-3.5 h-3.5 ${activeTab === 'bank' ? 'text-[#00D5F2]' : 'text-[#929CAA]'}`} />
            <span>Bank</span>
            <span className="px-1.5 py-0.5 rounded-md bg-[#161D27] border border-white/[0.08] text-[10px] font-mono tabular-nums text-[#F5F7FA] leading-none">
              {bankCount}
            </span>
          </button>

          {/* Error Queue Button */}
          {onOpenErrorPanel && (
            <button
              id="btn-open-error-queue"
              type="button"
              onClick={onOpenErrorPanel}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                errorCount > 0
                  ? 'bg-rose-500/12 border-rose-500/40 text-rose-300 hover:bg-rose-500/20'
                  : 'bg-transparent border-transparent text-[#929CAA] hover:text-[#F5F7FA] hover:bg-[#111720]'
              }`}
              title="Buka Antrean Evaluasi Kesalahan AI"
            >
              <AlertTriangle className={`w-3.5 h-3.5 ${errorCount > 0 ? 'text-rose-400' : 'text-[#929CAA]'}`} />
              <span>Error</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums leading-none border ${
                  errorCount > 0
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                    : 'bg-[#161D27] border-white/[0.08] text-[#F5F7FA]'
                }`}
              >
                {errorCount}
              </span>
            </button>
          )}

          {/* Production Average Latency Chip */}
          <div
            id="header-avg-latency"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111720] border border-white/[0.08] text-xs font-mono tabular-nums text-[#00D5F2] whitespace-nowrap shrink-0"
            title={`Rata-rata respons produksi (${stats.totalAnswered} soal)`}
          >
            <TrendingUp className="w-3.5 h-3.5 text-[#00D5F2]" />
            <span>Avg {avgSeconds}s</span>
          </div>

          {onLockApp && (
            <button
              id="btn-lock-app"
              type="button"
              onClick={onLockApp}
              className="p-2 rounded-xl bg-[#111720] hover:bg-[#161D27] border border-white/[0.08] hover:border-[#00D5F2]/40 text-[#929CAA] hover:text-[#00D5F2] transition-colors cursor-pointer shrink-0"
              title="Kunci aplikasi dengan PIN"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Tablet & Mobile Quick Controls (< lg) */}
        <div className="flex lg:hidden items-center gap-1.5 shrink-0">
          {onToggleMiniMode && (
            <button
              id="btn-toggle-mini-mode-mobile"
              type="button"
              onClick={onToggleMiniMode}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                miniMode
                  ? 'bg-[#00D5F2]/15 border-[#00D5F2]/60 text-[#00D5F2]'
                  : 'bg-[#111720] border-white/[0.1] text-[#F5F7FA]'
              }`}
              title="Buka Pop-up Mode Mini / Always-on-Top Discord (Alt+M)"
            >
              <Columns2 className="w-3.5 h-3.5 text-[#00D5F2]" />
              <span>Mini</span>
            </button>
          )}

          {onToggleDeepSeekOnly && (
            <button
              id="btn-toggle-deepseek-only-mobile"
              type="button"
              disabled={disabled}
              onClick={onToggleDeepSeekOnly}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                deepSeekOnlyMode
                  ? 'bg-[#00D5F2]/15 border-[#00D5F2]/60 text-[#00D5F2]'
                  : 'bg-[#111720] border-white/[0.08] text-[#929CAA]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${deepSeekOnlyMode ? 'bg-[#00D5F2]' : 'bg-[#929CAA]/60'}`} />
              <span>DS: {deepSeekOnlyMode ? 'ON' : 'OFF'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="p-2 rounded-xl bg-[#111720] border border-white/[0.08] text-[#F5F7FA] hover:border-white/[0.16] transition-colors cursor-pointer"
            aria-label="Buka menu navigasi"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Compact Responsive Menu Drawer (< lg) */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/[0.08] bg-[#0B0F16] px-4 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSelectTab('console');
                setMobileMenuOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                activeTab === 'console'
                  ? 'bg-[#00D5F2]/10 border-[#00D5F2] text-[#F5F7FA]'
                  : 'bg-[#111720] border-white/[0.08] text-[#929CAA]'
              }`}
            >
              <Terminal className="w-3.5 h-3.5 text-[#00D5F2]" />
              <span>Konsol</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectTab('rumus');
                setMobileMenuOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                activeTab === 'rumus'
                  ? 'bg-[#00D5F2]/10 border-[#00D5F2] text-[#F5F7FA]'
                  : 'bg-[#111720] border-white/[0.08] text-[#929CAA]'
              }`}
            >
              <Calculator className="w-3.5 h-3.5 text-[#00D5F2]" />
              <span>Rumus</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectTab('bank');
                setMobileMenuOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                activeTab === 'bank'
                  ? 'bg-[#00D5F2]/10 border-[#00D5F2] text-[#F5F7FA]'
                  : 'bg-[#111720] border-white/[0.08] text-[#929CAA]'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Bank ({bankCount})</span>
            </button>

            {onOpenErrorPanel && (
              <button
                type="button"
                onClick={() => {
                  onOpenErrorPanel();
                  setMobileMenuOpen(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                  errorCount > 0
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    : 'bg-[#111720] border-white/[0.08] text-[#929CAA]'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Error ({errorCount})</span>
              </button>
            )}

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111720] border border-white/[0.08] text-xs font-mono tabular-nums text-[#00D5F2]">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Avg {avgSeconds}s</span>
            </div>
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#929CAA]">Alat Rebutan:</span>
              <BuzzerTrainer />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-[#929CAA] px-2 py-1 rounded-lg bg-[#111720] border border-white/[0.08]">
                {APP_VERSION}
              </span>
              {onLockApp && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLockApp();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#111720] border border-white/[0.08] text-xs text-[#929CAA] hover:text-[#00D5F2] cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Kunci</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
