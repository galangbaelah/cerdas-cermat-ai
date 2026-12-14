import React, { useState, useRef, useEffect } from 'react';
import {
  SquarePen,
  PanelLeftClose,
  MessageSquare,
  Calculator,
  Landmark,
  AlertTriangle,
  Trash2,
  Lock,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { QuizResult } from '../types';
import { TokenBalanceMonitor } from './TokenBalanceMonitor';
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
    <div className="flex flex-col h-full w-[260px] bg-[#171717] text-[#ECECEC] select-none">
      {/* Top Row: Collapse + New Chat */}
      <div className="h-14 px-3 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onCollapseDesktop();
            onCloseMobile();
          }}
          className="p-2 rounded-lg text-[#B4B4B4] hover:text-[#ECECEC] hover:bg-white/[0.06] transition-colors cursor-pointer"
          title="Tutup bilah samping"
          aria-label="Tutup bilah samping"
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
          className="flex-1 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-transparent hover:bg-white/[0.06] text-xs font-medium text-[#ECECEC] transition-colors cursor-pointer whitespace-nowrap"
          title="Mulai sesi pertanyaan baru"
        >
          <span className="inline-flex items-center gap-2">
            <SquarePen className="w-4 h-4 text-[#ECECEC]" />
            <span>Obrolan Baru</span>
          </span>
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav className="px-2.5 pb-3 space-y-0.5 shrink-0 border-b border-white/[0.07]">
        <button
          id="btn-nav-console"
          type="button"
          onClick={() => {
            onSelectTab('console');
            onCloseMobile();
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'console'
              ? 'bg-[#212121] text-[#ECECEC]'
              : 'text-[#B4B4B4] hover:text-[#ECECEC] hover:bg-white/[0.04]'
          }`}
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span>Konsol Chat</span>
        </button>

        <button
          id="btn-nav-rumus"
          type="button"
          onClick={() => {
            onSelectTab('rumus');
            onCloseMobile();
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'rumus'
              ? 'bg-[#212121] text-[#ECECEC]'
              : 'text-[#B4B4B4] hover:text-[#ECECEC] hover:bg-white/[0.04]'
          }`}
        >
          <Calculator className="w-4 h-4 shrink-0" />
          <span>Kalkulator Rumus</span>
        </button>

        <button
          id="btn-nav-bank"
          type="button"
          onClick={() => {
            onSelectTab('bank');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'bank'
              ? 'bg-[#212121] text-[#ECECEC]'
              : 'text-[#B4B4B4] hover:text-[#ECECEC] hover:bg-white/[0.04]'
          }`}
        >
          <span className="inline-flex items-center gap-2.5">
            <Landmark className="w-4 h-4 shrink-0" />
            <span>Bank Soal</span>
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[#8E8E8E]">{bankCount}</span>
        </button>

        <button
          id="btn-open-error-queue"
          type="button"
          onClick={() => {
            onOpenErrorPanel();
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            errorCount > 0
              ? 'text-rose-300 hover:bg-rose-500/10'
              : 'text-[#B4B4B4] hover:text-[#ECECEC] hover:bg-white/[0.04]'
          }`}
          title="Buka Antrean Evaluasi Kesalahan AI"
        >
          <span className="inline-flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Antrean Error</span>
          </span>
          <span
            className={`text-[11px] font-mono tabular-nums ${
              errorCount > 0 ? 'text-rose-300 font-semibold' : 'text-[#8E8E8E]'
            }`}
          >
            {errorCount}
          </span>
        </button>
      </nav>

      {/* Scrollable Recent Chat History */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1 min-h-0">
        <div className="px-2 pb-1.5 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#8E8E8E]">
            {deepSeekOnlyMode ? 'Riwayat DeepSeek' : 'Riwayat Soal'}
          </span>
          {history.length > 0 && !deepSeekOnlyMode && (
            <button
              id="btn-clear-history"
              type="button"
              onClick={onClearHistory}
              className="text-[10px] text-[#8E8E8E] hover:text-rose-300 transition-colors cursor-pointer"
              title="Hapus seluruh riwayat soal"
            >
              Bersihkan
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="px-2 py-4 text-[11px] text-[#737373] leading-relaxed">
            Belum ada riwayat pertanyaan. Ketik atau tempel soal untuk memulai.
          </div>
        ) : (
          history.slice(0, 40).map((item) => {
            const isActive = activeTab === 'console' && activeResultId === item.id;
            return (
              <div
                key={item.id}
                className={`group flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#2A2A2A] text-[#ECECEC]'
                    : 'text-[#B4B4B4] hover:bg-[#212121] hover:text-[#ECECEC]'
                }`}
                onClick={() => {
                  onSelectHistoryItem(item);
                  onCloseMobile();
                }}
                title={`${item.question}\nJawaban: ${item.answer}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-normal leading-snug">{item.question}</div>
                  {item.answer && (
                    <div className="truncate text-[10px] text-[#8E8E8E] mt-0.5">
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
                    className="opacity-0 group-hover:opacity-100 p-1 rounded text-[#8E8E8E] hover:text-rose-300 transition-opacity cursor-pointer shrink-0"
                    title="Hapus riwayat ini"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Sidebar Footer */}
      <div className="p-2.5 border-t border-white/[0.07] space-y-2 shrink-0 bg-[#171717]">
        <TokenBalanceMonitor variant="sidebar" />

        <button
          id="btn-toggle-deepseek-only"
          type="button"
          disabled={disabled}
          onClick={onToggleDeepSeekOnly}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
            deepSeekOnlyMode
              ? 'bg-[#10A37F]/15 border-[#10A37F]/40 text-[#ECECEC]'
              : 'bg-[#212121] border-white/[0.08] text-[#B4B4B4] hover:text-[#ECECEC]'
          }`}
          title="Mode pengujian terisolasi menggunakan DeepSeek V4.1 Flash saja"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Zap className={`w-3.5 h-3.5 shrink-0 ${deepSeekOnlyMode ? 'text-[#10A37F]' : 'text-[#8E8E8E]'}`} />
            <span className="truncate">DeepSeek Only</span>
          </span>
          <span className={`text-[10px] font-mono font-semibold ${deepSeekOnlyMode ? 'text-[#10A37F]' : 'text-[#8E8E8E]'}`}>
            {deepSeekOnlyMode ? 'ON' : 'OFF'}
          </span>
        </button>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div ref={versionContainerRef} className="relative">
            <button
              id="btn-app-version"
              type="button"
              onClick={() => setVersionOpen((prev) => !prev)}
              className="px-2 py-1 rounded-md text-[11px] font-mono text-[#8E8E8E] hover:text-[#ECECEC] hover:bg-white/[0.06] transition-colors cursor-pointer"
              title="Lihat riwayat versi aplikasi"
            >
              {APP_VERSION}
            </button>

            {versionOpen && (
              <div
                id="app-version-popover"
                className="absolute left-0 bottom-full mb-2 w-[290px] sm:w-[340px] rounded-2xl bg-[#2A2A2A] border border-white/[0.12] shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-4 z-50 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#10A37F]" />
                    <span className="text-xs font-bold text-[#ECECEC]">Riwayat Versi Aplikasi</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVersionOpen(false)}
                    className="p-1 rounded-md text-[#8E8E8E] hover:text-[#ECECEC] cursor-pointer"
                    aria-label="Tutup daftar versi"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                  {APP_CHANGELOG.map((entry, idx) => (
                    <div key={entry.version} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-[#ECECEC]">
                          {entry.version}
                          {idx === 0 && <span className="ml-1.5 text-[10px] font-sans text-[#10A37F]">· Aktif</span>}
                        </span>
                        <span className="text-[10px] text-[#8E8E8E]">{entry.date}</span>
                      </div>
                      <p className="text-xs font-semibold text-[#ECECEC]">{entry.title}</p>
                      <ul className="space-y-1 text-[11px] text-[#B4B4B4] leading-relaxed list-disc pl-4">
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] text-[#B4B4B4] hover:text-[#ECECEC] hover:bg-white/[0.06] transition-colors cursor-pointer"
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
        className={`hidden lg:block shrink-0 transition-[width] duration-200 overflow-hidden border-r border-white/[0.08] bg-[#171717] ${
          isOpen ? 'w-[260px]' : 'w-0 border-r-0'
        }`}
      >
        {isOpen && sidebarBody}
      </aside>

      {/* Mobile slide-over sidebar drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl border-r border-white/[0.1]">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
};
