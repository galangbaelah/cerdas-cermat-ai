import React, { useState, useRef, useEffect } from 'react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import {
  SquarePen,
  PanelLeftClose,
  MessageSquare,
  Calculator,
  Landmark,
  AlertTriangle,
  Trash2,
  Lock,
  History,
  X,
  Zap,
} from 'lucide-react';
import { QuizResult } from '../types';
import { TokenBalanceMonitor } from './TokenBalanceMonitor';
import { PWAInstallButton } from './PWAInstallButton';
import { APP_VERSION, APP_CHANGELOG } from '../constants/appVersion';

interface ChatSidebarProps {
  isOpen: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onCollapseDesktop: () => void;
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
  disabled?: boolean;
  onLockApp: () => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  isOpen,
  isMobileOpen,
  onCloseMobile,
  onCollapseDesktop,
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
  disabled = false,
  onLockApp,
}) => {
  const [versionOpen, setVersionOpen] = useState(false);
  const [historyListRef] = useAutoAnimate<HTMLDivElement>();
  const versionContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!versionOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (versionContainerRef.current && !versionContainerRef.current.contains(e.target as Node)) {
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

  const sidebarBody = (
    <div className="flex flex-col h-full w-[260px] bg-[var(--surface)] text-[var(--text)] select-none">
      {/* Top Row: Arena Brand + Collapse + New Round */}
      <div className="h-14 px-3 flex items-center justify-between gap-2 shrink-0 border-b border-[var(--border)]">
        <button
          type="button"
          onClick={() => {
            onCollapseDesktop();
            onCloseMobile();
          }}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer shrink-0"
          title="Tutup panel navigasi"
          aria-label="Tutup panel navigasi"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>

        <button
          id="btn-new-chat-sidebar"
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex-1 min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--accent)]/15 hover:bg-[var(--accent)]/25 border border-[var(--accent)]/35 text-xs font-semibold text-[var(--text-strong)] transition-colors cursor-pointer whitespace-nowrap"
          title="Mulai sesi pertanyaan baru"
        >
          <SquarePen className="w-3.5 h-3.5 text-[var(--accent-text)]" />
          <span>Sesi Baru</span>
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav className="px-2.5 py-3 space-y-1 shrink-0 border-b border-[var(--border)]">
        <button
          id="btn-nav-console"
          type="button"
          onClick={() => {
            onSelectTab('console');
            onCloseMobile();
          }}
          className={`w-full flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap border ${
            activeTab === 'console'
              ? 'bg-[var(--surface-2)] border-[var(--accent)]/40 text-[var(--text-strong)]'
              : 'border-transparent text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]/60'
          }`}
        >
          <MessageSquare className={`w-4 h-4 shrink-0 ${activeTab === 'console' ? 'text-[var(--accent)]' : ''}`} />
          <span>Arena Soal</span>
        </button>

        <button
          id="btn-nav-rumus"
          type="button"
          onClick={() => {
            onSelectTab('rumus');
            onCloseMobile();
          }}
          className={`w-full flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap border ${
            activeTab === 'rumus'
              ? 'bg-[var(--surface-2)] border-[var(--accent)]/40 text-[var(--text-strong)]'
              : 'border-transparent text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]/60'
          }`}
        >
          <Calculator className={`w-4 h-4 shrink-0 ${activeTab === 'rumus' ? 'text-[var(--accent)]' : ''}`} />
          <span>Kalkulator Rumus</span>
        </button>

        <button
          id="btn-nav-bank"
          type="button"
          onClick={() => {
            onSelectTab('bank');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 min-h-[44px] px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap border ${
            activeTab === 'bank'
              ? 'bg-[var(--surface-2)] border-[var(--accent)]/40 text-[var(--text-strong)]'
              : 'border-transparent text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]/60'
          }`}
        >
          <span className="inline-flex items-center gap-2.5">
            <Landmark className={`w-4 h-4 shrink-0 ${activeTab === 'bank' ? 'text-[var(--accent)]' : ''}`} />
            <span>Bank Soal</span>
          </span>
          <span className="text-xs font-mono tabular-nums text-[var(--muted-2)]">{bankCount}</span>
        </button>

        <button
          id="btn-open-error-queue"
          type="button"
          onClick={() => {
            onOpenErrorPanel();
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 min-h-[44px] px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap border border-transparent ${
            errorCount > 0
              ? 'text-rose-300 hover:bg-rose-500/10'
              : 'text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]/60'
          }`}
          title="Buka Antrean Evaluasi Kesalahan AI"
        >
          <span className="inline-flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Antrean Error</span>
          </span>
          <span
            className={`text-xs font-mono tabular-nums ${
              errorCount > 0 ? 'text-rose-300 font-semibold' : 'text-[var(--muted-2)]'
            }`}
          >
            {errorCount}
          </span>
        </button>
      </nav>

      {/* Scrollable Recent Round Log */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1 min-h-0">
        <div className="px-2 pb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--muted-2)]">
            {deepSeekOnlyMode ? 'Log DeepSeek' : 'Log Babak Terakhir'}
          </span>
          {history.length > 0 && !deepSeekOnlyMode && (
            <button
              id="btn-clear-history"
              type="button"
              onClick={onClearHistory}
              className="text-xs text-[var(--muted)] hover:text-rose-300 transition-colors cursor-pointer"
              title="Hapus seluruh riwayat soal"
            >
              Bersihkan
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="px-2 py-4 text-xs text-[var(--muted)] leading-relaxed">
            Belum ada soal dijawab. Tempel atau ketik soal di panel atas untuk memulai.
          </div>
        ) : (
          <div ref={historyListRef} className="space-y-1">
            {history.slice(0, 40).map((item, idx) => {
              const isActive = activeTab === 'console' && activeResultId === item.id;
              return (
                <div
                  key={item.id}
                  className={`group flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors cursor-pointer border ${
                    isActive
                      ? 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-strong)]'
                      : 'border-transparent text-[var(--muted-2)] hover:bg-[var(--surface-2)]/60 hover:text-[var(--text)]'
                  }`}
                  onClick={() => {
                    onSelectHistoryItem(item);
                    onCloseMobile();
                  }}
                  title={`${item.question}\nJawaban: ${item.answer}`}
                >
                  <span className="text-xs font-mono tabular-nums text-[var(--muted)] shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium leading-snug">{item.question}</div>
                    {item.answer && (
                      <div
                        className={`truncate text-xs mt-0.5 font-medium ${
                          item.tag === 'favorite'
                            ? 'text-[var(--gold)]'
                            : item.tag === 'review'
                            ? 'text-rose-300'
                            : isActive
                            ? 'text-[var(--accent-text)]'
                            : 'text-[var(--accent-text)]/80'
                        }`}
                      >
                        {item.answer}
                      </div>
                    )}
                  </div>
                  {!deepSeekOnlyMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteHistoryItem(item.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-[var(--muted)] hover:text-rose-300 transition-opacity cursor-pointer shrink-0"
                      title="Hapus riwayat ini"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Sidebar Footer */}
      <div className="p-2.5 border-t border-[var(--border)] space-y-2 shrink-0 bg-[var(--surface)]">
        <TokenBalanceMonitor variant="sidebar" />
        <PWAInstallButton />

        <button
          id="btn-toggle-deepseek-only"
          type="button"
          disabled={disabled}
          onClick={onToggleDeepSeekOnly}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
            deepSeekOnlyMode
              ? 'bg-[var(--accent)]/15 border-[var(--accent)]/40 text-[var(--text)]'
              : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted-2)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
          }`}
          title="Mode pengujian terisolasi menggunakan DeepSeek V4.1 Flash saja"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Zap className={`w-3.5 h-3.5 shrink-0 ${deepSeekOnlyMode ? 'text-[var(--accent)]' : 'text-[var(--muted)]'}`} />
            <span className="truncate">DeepSeek Only</span>
          </span>
          <span className={`text-xs font-mono font-semibold ${deepSeekOnlyMode ? 'text-[var(--accent-text)]' : 'text-[var(--muted)]'}`}>
            {deepSeekOnlyMode ? 'ON' : 'OFF'}
          </span>
        </button>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div ref={versionContainerRef} className="relative">
            <button
              id="btn-app-version"
              type="button"
              onClick={() => setVersionOpen((prev) => !prev)}
              className="px-2 py-1 rounded-lg text-xs font-mono text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
              title="Lihat riwayat versi aplikasi"
            >
              {APP_VERSION}
            </button>

            {versionOpen && (
              <div
                id="app-version-popover"
                className="absolute left-0 bottom-full mb-2 w-[290px] sm:w-[340px] rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] shadow-lg shadow-black/30 p-4 z-50 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
                  <div className="flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    <span className="text-xs font-bold text-[var(--text)]">Riwayat Versi Aplikasi</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVersionOpen(false)}
                    className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                    aria-label="Tutup daftar versi"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                  {APP_CHANGELOG.map((entry, idx) => (
                    <div key={entry.version} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-[var(--text)]">
                          {entry.version}
                          {idx === 0 && <span className="ml-1.5 text-xs font-sans text-[var(--accent-text)]">· Aktif</span>}
                        </span>
                        <span className="text-xs text-[var(--muted)]">{entry.date}</span>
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            title="Kunci aplikasi dengan PIN"
          >
            <Lock className="w-3 h-3" />
            <span>Kunci PIN</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent collapsible sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 overflow-hidden border-r border-[var(--border)] bg-[var(--surface)] ${
          isOpen ? 'w-[260px]' : 'w-0 border-r-0'
        }`}
      >
        {isOpen && sidebarBody}
      </aside>

      {/* Mobile slide-over sidebar drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-lg shadow-black/35 border-r border-[var(--border)]">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
};
