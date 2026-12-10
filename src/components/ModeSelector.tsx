import React from 'react';
import { QuizMode } from '../types';
import { Sparkles, BookOpen, ListChecks, Calculator, HelpCircle, Image as ImageIcon, Music, Award } from 'lucide-react';

interface ModeSelectorProps {
  currentMode: QuizMode;
  onSelectMode: (mode: QuizMode) => void;
  disabled?: boolean;
}

interface ModeConfig {
  id: QuizMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hint: string;
}

const MODES: ModeConfig[] = [
  {
    id: 'AUTO',
    label: 'AUTO',
    icon: Sparkles,
    hint: 'Deteksi format pertanyaan otomatis untuk respon kilat terbaik',
  },
  {
    id: 'NORMAL',
    label: 'NORMAL',
    icon: BookOpen,
    hint: 'Cerdas cermat pengetahuan umum kilat (jawaban langsung 1-3 kata)',
  },
  {
    id: 'PILIHAN GANDA',
    label: 'PILIHAN GANDA',
    icon: ListChecks,
    hint: 'Menentukan huruf opsi (A/B/C/D) dan jawaban secara presisi',
  },
  {
    id: 'MATEMATIKA',
    label: 'MATEMATIKA',
    icon: Calculator,
    hint: 'Hitungan cepat matematika, nilai akhir instan & langkah 1 baris',
  },
  {
    id: 'TEBAK-TEBAKAN',
    label: 'TEBAK-TEBAKAN',
    icon: HelpCircle,
    hint: 'Teka-teki asah otak & tebak-tebakan logika to-the-point',
  },
  {
    id: 'SOAL GAMBAR',
    label: 'SOAL GAMBAR',
    icon: ImageIcon,
    hint: 'Analisis screenshot soal, hewan, karakter, bendera, atau objek visual',
  },
  {
    id: 'TEBAK LIRIK',
    label: 'TEBAK LIRIK',
    icon: Music,
    hint: 'Identifikasi Judul Lagu - Penyanyi atau lanjutkan lirik rumpang',
  },
  {
    id: 'TEBAK LOGO',
    label: 'TEBAK LOGO',
    icon: Award,
    hint: 'Kenali nama resmi brand, aplikasi, instansi, atau klub dari logo',
  },
];

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  currentMode,
  onSelectMode,
  disabled = false,
}) => {
  const activeConfig = MODES.find((m) => m.id === currentMode) || MODES[0];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <label className="text-[10px] text-neutral-400 uppercase tracking-widest font-bold">
          Pemilih Mode
        </label>
        <span className="text-[10px] text-neutral-500 font-mono hidden sm:inline">
          {activeConfig.hint}
        </span>
      </div>

      <div
        id="mode-selector-container"
        className="flex flex-wrap gap-1 bg-black p-1.5 rounded-2xl border border-neutral-800"
      >
        {MODES.map((mode) => {
          const Icon = mode.icon;
          const isActive = currentMode === mode.id;
          return (
            <button
              key={mode.id}
              id={`mode-button-${mode.id.toLowerCase().replace(/\s+/g, '-')}`}
              type="button"
              disabled={disabled}
              onClick={() => onSelectMode(mode.id)}
              className={`flex-1 min-w-[100px] flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-[11px] font-bold transition-all duration-150 select-none ${
                isActive
                  ? 'bg-cyan-500 text-black font-black shadow-md shadow-cyan-500/25'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900 bg-transparent'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-black' : 'text-neutral-500'}`} />
              <span className="truncate whitespace-nowrap">{mode.label}</span>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-neutral-500 sm:hidden px-1">
        {activeConfig.hint}
      </p>
    </div>
  );
};
