import React, { useState, useRef, useEffect } from 'react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import {
  SquarePen,
  MessageSquare,
  Calculator,
  Landmark,
  AlertTriangle,
  Trash2,
  Lock,
  History,
  X,
  Zap,
  Columns2,
  Search,
  Palette,
} from 'lucide-react';
import { QuizResult } from '../types';
import { TokenBalanceMonitor } from './TokenBalanceMonitor';
import { PWAInstallButton } from './PWAInstallButton';
import { APP_VERSION, APP_CHANGELOG } from '../constants/appVersion';
import { BrandMark, APP_THEMES, AppThemeId } from './BrandMark';
import { authFetch } from '../utils/authSession';

interface ProviderReadinessSummary {
  local: { configured: boolean; healthy: boolean; factCount?: number; approvedCount?: number; packCount?: number };
  deepseek: { configured: boolean; healthy: boolean };
  groq: { configured: boolean; healthy: boolean };
  gemini: { configured: boolean; healthy: boolean };
  search: { configured: boolean; serperConfigured?: boolean; tavilyConfigured: boolean; wikiEnabled: boolean };
}

interface ChatSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'console' | 'rumus' | 'bank';
  onSelectTab: (tab: 'console' | 'rumus' | 'bank') => void;
  onNewChat: () => void;
  history: QuizResult[];
  activeResultId?: string | null;
  onSelectHistoryItem: (item: QuizResult) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
  bankCount: number;
  errorCount: number;
  onOpenErrorPanel: () => void;
  deepSeekOnlyMode: boolean;
  onToggleDeepSeekOnly: () => void;
  miniMode?: boolean;
  onToggleMiniMode?: () => void;
  onOpenCommandPalette?: () => void;
  theme: AppThemeId;
  onSelectTheme: (theme: AppThemeId) => void;
  disabled?: boolean;
  onLockApp: () => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  onNewChat,
  history,
  activeResultId,
  onSelectHistoryItem,
  onDeleteHistoryItem,
  onClearHistory,
  bankCount,
  errorCount,
  onOpenErrorPanel,
  deepSeekOnlyMode,
  onToggleDeepSeekOnly,
  miniMode = false,
  onToggleMiniMode,
  onOpenCommandPalette,
  theme,
  onSelectTheme,
  disabled = false,
  onLockApp,
}) => {
  const [versionOpen, setVersionOpen] = useState(false);
  const [providerStatus, setProviderStatus] = useState<ProviderReadinessSummary | null>(null);
  const [historyListRef] = useAutoAnimate<HTMLDivElement>();
  const versionContainerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const res = await authFetch('/api/cerdas-cermat/providers', {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = await res.json().catch(() => null);
        if (json?.success && json?.data) {
          setProviderStatus(json.data as ProviderReadinessSummary);
        }
      } catch {
        // Non-blocking readiness check
      }
    })();
    return () => controller.abort();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (versionOpen) {
          setVersionOpen(false);
        } else {
          onClose();
        }
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, versionOpen, onClose]);

  useEffect(() => {
    if (!versionOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (versionContainerRef.current && !versionContainerRef.current.contains(e.target as Node)) {
        setVersionOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [versionOpen]);

  if (!isOpen) return null;

  return (
    <div
      id="history-overlay-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Riwayat dan Navigasi Cerdas Cermat AI"
      className="fixed inset-0 z-50 flex"
    >
      {/* Backdrop — overlays without shifting centered stage */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex flex-col h-full w-[312px] max-w-[88vw] bg-[var(--surface)] text-[var(--text)] border-r border-[var(--border-strong)] shadow-2xl shadow-black/50 select-none">
        {/* Top Row: Brand + Close */}
        <div className="h-14 px-3 flex items-center justify-between gap-2 shrink-0 border-b border-[var(--border)]">
          <div className="flex items-center gap-2 min-w-0">
            <BrandMark size={24} />
            <span className="font-extrabold text-xs tracking-[0.04em] text-[var(--text-strong)] truncate">
              CERDAS CERMAT AI
            </span>
          </div>

          <button
            ref={closeBtnRef}
            id="btn-close-sidebar"
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer shrink-0"
            title="Tutup drawer (Esc)"
            aria-label="Tutup drawer riwayat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* New Session + Quick Tools */}
        <div className="px-3 pt-3 pb-2 space-y-2 shrink-0 border-b border-[var(--border)]">
          <button
            id="btn-new-chat-sidebar"
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-xs font-bold text-[var(--accent-fg)] transition-colors cursor-pointer whitespace-nowrap"
            title="Mulai sesi pertanyaan baru"
          >
            <SquarePen className="w-4 h-4" />
            <span>Sesi Baru</span>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            {onToggleMiniMode && (
              <button
                id="btn-toggle-mini-mode"
                type="button"
                onClick={() => {
                  onToggleMiniMode();
                  onClose();
                }}
                aria-pressed={!!miniMode}
                className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  miniMode
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text-strong)]'
                    : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)]'
                }`}
                title="Mode Mini Always-on-Top (Alt+M)"
              >
                <Columns2 className="w-3.5 h-3.5 shrink-0" />
                <span>Mode Mini</span>
              </button>
            )}

            {onOpenCommandPalette && (
              <button
                id="btn-command-palette"
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCommandPalette();
                }}
                className="min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text)] transition-colors cursor-pointer"
                title="Perintah cepat (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono">Ctrl+K</span>
              </button>
            )}
          </div>
        </div>

        {/* Primary Workspace Navigation */}
        <nav className="px-2.5 py-2 grid grid-cols-2 gap-1 shrink-0 border-b border-[var(--border)]" aria-label="Navigasi utama">
          <button
            id="btn-nav-console"
            type="button"
            onClick={() => {
              onSelectTab('console');
              onClose();
            }}
            className={`w-full flex items-center gap-2.5 min-h-[44px] px-3 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap border ${
              activeTab === 'console'
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 text-[var(--text-strong)] font-semibold'
                : 'border-transparent text-[var(--text-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)]'
            }`}
          >
            <MessageSquare className={`w-4 h-4 shrink-0 ${activeTab === 'console' ? 'text-[var(--accent-text)]' : ''}`} />
            <span>Panggung Soal</span>
          </button>

          <button
            id="btn-nav-rumus"
            type="button"
            onClick={() => {
              onSelectTab('rumus');
              onClose();
            }}
            className={`w-full flex items-center gap-2.5 min-h-[44px] px-3 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap border ${
              activeTab === 'rumus'
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 text-[var(--text-strong)] font-semibold'
                : 'border-transparent text-[var(--text-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)]'
            }`}
          >
            <Calculator className={`w-4 h-4 shrink-0 ${activeTab === 'rumus' ? 'text-[var(--accent-text)]' : ''}`} />
            <span>Kalkulator Rumus</span>
          </button>

          <button
            id="btn-nav-bank"
            type="button"
            onClick={() => {
              onSelectTab('bank');
              onClose();
            }}
            className={`w-full flex items-center justify-between gap-2 min-h-[44px] px-3 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap border ${
              activeTab === 'bank'
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 text-[var(--text-strong)] font-semibold'
                : 'border-transparent text-[var(--text-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)]'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Landmark className={`w-4 h-4 shrink-0 ${activeTab === 'bank' ? 'text-[var(--accent-text)]' : ''}`} />
              <span>Bank Soal</span>
            </span>
            <span className="text-xs font-mono tabular-nums text-[var(--muted-2)]">{bankCount}</span>
          </button>

          <button
            id="btn-open-error-queue"
            type="button"
            onClick={() => {
              onOpenErrorPanel();
              onClose();
            }}
            className={`w-full flex items-center justify-between gap-2 min-h-[44px] px-3 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap border border-transparent ${
              errorCount > 0
                ? 'text-[var(--danger)] hover:bg-[var(--danger-bg)]'
                : 'text-[var(--text-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)]'
            }`}
            title="Buka Antrean Evaluasi Kesalahan AI"
          >
            <span className="inline-flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Antrean Error</span>
            </span>
            <span
              className={`text-xs font-mono tabular-nums ${
                errorCount > 0 ? 'text-[var(--danger)] font-bold' : 'text-[var(--muted-2)]'
              }`}
            >
              {errorCount}
            </span>
          </button>
        </nav>

        {/* Scrollable History Log */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-2.5 pb-4 space-y-1 min-h-0">
          <div className="px-2 pb-1 flex items-center justify-between gap-2">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--muted-2)]">
              {deepSeekOnlyMode ? 'Log DeepSeek' : `Riwayat (${history.length})`}
            </span>
            {history.length > 0 && !deepSeekOnlyMode && (
              <button
                id="btn-clear-history"
                type="button"
                onClick={onClearHistory}
                className="min-h-[36px] px-2 rounded-lg text-xs font-medium text-[var(--muted-2)] hover:text-[var(--danger)] hover:bg-[var(--danger-bg)] transition-colors cursor-pointer"
                title="Hapus seluruh riwayat soal"
              >
                Bersihkan
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="px-2 py-4 text-xs text-[var(--muted-2)] leading-relaxed">
              Belum ada soal dijawab. Ketik atau tempel soal di kolom bawah untuk memulai.
            </div>
          ) : (
            <div ref={historyListRef} className="space-y-1">
              {(Array.isArray(history) ? history : []).slice(0, 40).map((item, idx) => {
                const isActive = activeTab === 'console' && activeResultId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-1 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-[var(--surface-2)] border-[var(--accent)]/60 text-[var(--text-strong)]'
                        : 'border-transparent text-[var(--text-2)] hover:bg-[var(--surface-2)]/70 hover:text-[var(--text-strong)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectHistoryItem(item);
                        onClose();
                      }}
                      className="flex-1 min-w-0 min-h-[44px] flex items-center gap-2.5 px-2.5 py-2 text-left cursor-pointer"
                      title={`${item.question}\nJawaban: ${item.answer}`}
                    >
                      <span className="text-xs font-mono tabular-nums text-[var(--muted-2)] shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium leading-snug">{item.question}</div>
                        {item.answer && (
                          <div
                            className={`truncate text-xs mt-0.5 font-semibold ${
                              item.tag === 'favorite'
                                ? 'text-[var(--warn)]'
                                : item.tag === 'review'
                                ? 'text-[var(--danger)]'
                                : 'text-[var(--accent-text)]'
                            }`}
                          >
                            {item.answer}
                          </div>
                        )}
                      </div>
                    </button>

                    {!deepSeekOnlyMode && (
                      <button
                        type="button"
                        onClick={() => onDeleteHistoryItem(item.id)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted-2)] hover:text-[var(--danger)] hover:bg-[var(--danger-bg)] transition-colors cursor-pointer shrink-0"
                        title="Hapus riwayat ini"
                        aria-label={`Hapus riwayat: ${(item?.question || '').slice(0, 30)}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Drawer Footer: Provider Status + Token + PWA + DeepSeek Only + Version + Lock */}
        <div className="p-2.5 border-t border-[var(--border)] space-y-2 shrink-0 bg-[var(--surface)]">
          {providerStatus && (
            <div
              id="provider-readiness-card"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-strong)]">Kesiapan Mesin</span>
                <span className="text-xs font-mono tabular-nums text-[var(--status-local-fg)]">
                  Lokal · {providerStatus.local.factCount ?? 1498} fakta
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  { key: 'deepseek', label: 'DeepSeek', state: providerStatus.deepseek },
                  { key: 'groq', label: 'Groq', state: providerStatus.groq },
                  { key: 'gemini', label: 'Gemini', state: providerStatus.gemini },
                ] as const).map(({ key, label, state }) => {
                  const statusText = !state.configured ? 'Off' : state.healthy ? 'Siap' : 'Cooldown';
                  const pillTone = !state.configured
                    ? 'bg-[var(--surface-3)] border-[var(--border)] text-[var(--muted-2)]'
                    : state.healthy
                    ? 'bg-[var(--status-local-bg)] border-[var(--status-local-border)] text-[var(--status-local-fg)]'
                    : 'bg-[var(--status-warn-bg)] border-[var(--status-warn-border)] text-[var(--status-warn-fg)]';
                  return (
                    <span
                      key={key}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-xs font-mono ${pillTone}`}
                      title={`${label}: ${!state.configured ? 'API key belum diisi di .env' : state.healthy ? 'Aktif dan siap' : 'Sedang cooldown sementara'}`}
                    >
                      <span>{label}</span>
                      <span>·</span>
                      <span>{statusText}</span>
                    </span>
                  );
                })}
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface-3)] text-[var(--text-2)] text-xs font-mono"
                  title={
                    providerStatus.search.serperConfigured
                      ? 'Indeks Google Search (Serper) dan Wikipedia aktif'
                      : providerStatus.search.tavilyConfigured
                      ? 'Pencarian web Tavily dan Wikipedia aktif'
                      : 'Wikipedia aktif (isi SERPER_API_KEY atau TAVILY_API_KEY untuk live web search)'
                  }
                >
                  <span>
                    {providerStatus.search.serperConfigured
                      ? 'Google+Wiki'
                      : providerStatus.search.tavilyConfigured
                      ? 'Tavily+Wiki'
                      : 'Wiki'}
                  </span>
                </span>
              </div>
              {!providerStatus.deepseek.configured &&
                !providerStatus.groq.configured &&
                !providerStatus.gemini.configured && (
                  <p className="text-xs text-[var(--muted-2)] leading-snug">
                    Mode lokal 0 ms aktif. Isi API key di .env untuk menyalakan AI eksternal.
                  </p>
                )}
            </div>
          )}
          <TokenBalanceMonitor variant="sidebar" />
          <PWAInstallButton />

          <button
            id="btn-toggle-deepseek-only"
            type="button"
            disabled={disabled}
            onClick={onToggleDeepSeekOnly}
            aria-pressed={deepSeekOnlyMode}
            className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
              deepSeekOnlyMode
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/60 text-[var(--text-strong)]'
                : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text-strong)] hover:border-[var(--border-strong)]'
            }`}
            title="Mode pengujian terisolasi menggunakan DeepSeek V4 Flash saja"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Zap className={`w-3.5 h-3.5 shrink-0 ${deepSeekOnlyMode ? 'text-[var(--accent-text)]' : 'text-[var(--muted-2)]'}`} />
              <span className="truncate">DeepSeek Only</span>
            </span>
            <span className={`text-xs font-mono font-bold ${deepSeekOnlyMode ? 'text-[var(--accent-text)]' : 'text-[var(--muted-2)]'}`}>
              {deepSeekOnlyMode ? 'ON' : 'OFF'}
            </span>
          </button>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div ref={versionContainerRef} className="relative">
              <button
                id="btn-app-version"
                type="button"
                onClick={() => setVersionOpen((prev) => !prev)}
                className="min-h-[44px] px-2.5 rounded-xl text-xs font-mono text-[var(--muted-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                title="Lihat riwayat versi aplikasi"
              >
                {APP_VERSION}
              </button>

              {versionOpen && (
                <div
                  id="app-version-popover"
                  className="absolute left-0 bottom-full mb-2 w-[280px] sm:w-[320px] rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] shadow-2xl shadow-black/40 p-4 z-50 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
                    <div className="flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      <span className="text-xs font-bold text-[var(--text-strong)]">Riwayat Versi</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVersionOpen(false)}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[var(--muted-2)] hover:text-[var(--text-strong)] cursor-pointer"
                      aria-label="Tutup daftar versi"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
                    {APP_CHANGELOG.map((entry, idx) => (
                      <div key={entry.version} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-bold text-[var(--text-strong)]">
                            {entry.version}
                            {idx === 0 && (
                              <span className="ml-1.5 text-xs font-sans text-[var(--accent-text)]">· Aktif</span>
                            )}
                          </span>
                          <span className="text-xs text-[var(--muted-2)]">{entry.date}</span>
                        </div>
                        <p className="text-xs font-semibold text-[var(--text)]">{entry.title}</p>
                        <ul className="space-y-1 text-xs text-[var(--muted-2)] leading-relaxed list-disc pl-4">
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

            <button
              id="btn-lock-app"
              type="button"
              onClick={onLockApp}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold text-[var(--muted-2)] hover:text-[var(--text-strong)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
              title="Kunci aplikasi dengan PIN"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Kunci PIN</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
