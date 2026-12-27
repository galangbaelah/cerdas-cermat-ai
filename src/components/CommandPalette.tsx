import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import {
  Search,
  SquarePen,
  Columns2,
  Bookmark,
  Calculator,
  AlertTriangle,
  Lock,
  MessageSquare,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import { QuizMode, QuizResult } from '../types';
import { cn } from '../utils/cn';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentMode: QuizMode;
  onSelectMode: (mode: QuizMode) => void;
  onSelectTab: (tab: 'console' | 'rumus' | 'bank') => void;
  onNewChat: () => void;
  onToggleMiniMode?: () => void;
  onOpenErrorPanel: () => void;
  onLockApp?: () => void;
  history: QuizResult[];
  onSelectHistoryItem: (item: QuizResult) => void;
}

const PALETTE_MODES: Array<{ id: QuizMode; label: string; hint: string }> = [
  { id: 'AUTO', label: 'AUTO (Otomatis)', hint: 'Deteksi jenis soal otomatis' },
  { id: 'NORMAL', label: 'Umum / Fakta', hint: 'Pengetahuan umum kilat' },
  { id: 'PILIHAN GANDA', label: 'Pilihan Ganda (A-E)', hint: 'Presisi huruf & opsi' },
  { id: 'MATEMATIKA', label: 'Matematika Cepat', hint: 'Hitung deterministik cepat' },
  { id: 'TEBAK-TEBAKAN', label: 'Tebak-Tebakan', hint: 'Asah otak & jebakan' },
  { id: 'SOAL GAMBAR', label: 'Soal Gambar (Vision)', hint: 'Analisis screenshot atau foto' },
  { id: 'TEBAK LIRIK', label: 'Tebak Lirik Lagu', hint: 'Judul lagu & sambung lirik' },
  { id: 'TEBAK LOGO', label: 'Tebak Logo / Brand', hint: 'Identifikasi brand & klub' },
  { id: 'LOKAL KETAT', label: 'Lokal Ketat', hint: 'Tanpa AI eksternal' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onOpenChange,
  currentMode,
  onSelectMode,
  onSelectTab,
  onNewChat,
  onToggleMiniMode,
  onOpenErrorPanel,
  onLockApp,
  history,
  onSelectHistoryItem,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const runAndClose = (fn: () => void) => {
    fn();
    onOpenChange(false);
  };

  const itemClass = cn(
    'flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] cursor-pointer transition-colors',
    'text-[var(--text-2)] data-[selected=true]:bg-[var(--surface-3)] data-[selected=true]:text-[var(--text-strong)]'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-3 bg-black/65"
      onClick={() => onOpenChange(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Perintah cepat"
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-lg shadow-black/40 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Perintah cepat Cerdas Cermat AI" loop>
          <div className="flex items-center gap-2.5 px-4 border-b border-[var(--border)] focus-within:border-[var(--accent)] transition-colors">
            <Search className="w-4 h-4 text-[var(--muted)] shrink-0" />
            <Command.Input
              autoFocus
              placeholder="Cari mode, navigasi, atau riwayat soal..."
              className="w-full h-12 bg-transparent text-sm text-[var(--text-strong)] placeholder:text-[var(--muted)] focus-visible:outline-none"
            />
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-xs font-mono text-[var(--muted-2)]">
              Esc
            </kbd>
          </div>

          <Command.List className="max-h-[58vh] overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs text-[var(--muted)]">
              Tidak ada perintah atau riwayat yang cocok.
            </Command.Empty>

            <Command.Group
              heading="Aksi Cepat"
              className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-[var(--muted-2)]"
            >
              <Command.Item
                value="sesi baru new chat"
                onSelect={() => runAndClose(onNewChat)}
                className={itemClass}
              >
                <span className="inline-flex items-center gap-2.5">
                  <SquarePen className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                  <span>Sesi Baru</span>
                </span>
              </Command.Item>
              <Command.Item
                value="konsol arena jawaban"
                onSelect={() => runAndClose(() => onSelectTab('console'))}
                className={itemClass}
              >
                <span className="inline-flex items-center gap-2.5">
                  <MessageSquare className="w-4 h-4 text-[var(--muted-2)] shrink-0" />
                  <span>Buka Konsol Arena</span>
                </span>
              </Command.Item>
              <Command.Item
                value="bank soal riwayat kisi-kisi"
                onSelect={() => runAndClose(() => onSelectTab('bank'))}
                className={itemClass}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Bookmark className="w-4 h-4 text-[var(--muted-2)] shrink-0" />
                  <span>Buka Bank Soal</span>
                </span>
              </Command.Item>
              <Command.Item
                value="kalkulator rumus matematika"
                onSelect={() => runAndClose(() => onSelectTab('rumus'))}
                className={itemClass}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Calculator className="w-4 h-4 text-[var(--muted-2)] shrink-0" />
                  <span>Buka Rumus &amp; Kalkulator</span>
                </span>
              </Command.Item>
              <Command.Item
                value="antrean error diagnostik evaluasi"
                onSelect={() => runAndClose(onOpenErrorPanel)}
                className={itemClass}
              >
                <span className="inline-flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[var(--danger)] shrink-0" />
                  <span>Buka Antrean Error</span>
                </span>
              </Command.Item>
              {onToggleMiniMode && (
                <Command.Item
                  value="mode mini pop up floating discord"
                  onSelect={() => runAndClose(onToggleMiniMode)}
                  className={itemClass}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Columns2 className="w-4 h-4 text-[var(--gold)] shrink-0" />
                    <span>Toggle Mode Mini</span>
                  </span>
                  <span className="text-xs font-mono text-[var(--muted)]">Alt+M</span>
                </Command.Item>
              )}
              {onLockApp && (
                <Command.Item
                  value="kunci pin lock aplikasi"
                  onSelect={() => runAndClose(onLockApp)}
                  className={itemClass}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-[var(--muted-2)] shrink-0" />
                    <span>Kunci Aplikasi (PIN)</span>
                  </span>
                </Command.Item>
              )}
            </Command.Group>

            <Command.Group
              heading="Ganti Mode Kompetisi"
              className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-[var(--muted-2)]"
            >
              {PALETTE_MODES.map((m) => (
                <Command.Item
                  key={m.id}
                  value={`mode ${m.id} ${m.label} ${m.hint}`}
                  onSelect={() =>
                    runAndClose(() => {
                      onSelectMode(m.id);
                      onSelectTab('console');
                    })
                  }
                  className={itemClass}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--muted-2)] shrink-0" />
                    <span className="truncate">
                      <span className="font-medium">{m.label}</span>
                      <span className="text-xs text-[var(--muted)] ml-2 hidden sm:inline">
                        {m.hint}
                      </span>
                    </span>
                  </span>
                  {currentMode === m.id && (
                    <Check className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                  )}
                </Command.Item>
              ))}
            </Command.Group>

            {history.length > 0 && (
              <Command.Group
                heading="Riwayat Terakhir"
                className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-[var(--muted-2)]"
              >
                {history.slice(0, 12).map((item) => (
                  <Command.Item
                    key={item.id}
                    value={`riwayat ${item.question} ${item.answer} ${item.category}`}
                    onSelect={() => runAndClose(() => onSelectHistoryItem(item))}
                    className={itemClass}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{item.question}</div>
                      {item.answer && (
                        <div className="truncate text-xs text-[var(--accent-text)]">
                          {item.answer}
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-mono text-[var(--muted)] shrink-0">
                      {item.category}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
};
