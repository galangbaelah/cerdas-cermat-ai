import { QuizMode } from '../types';

export interface AiModePresetConfig {
  id: Extract<QuizMode, 'SOAL GAMBAR' | 'TEBAK LIRIK' | 'TEBAK LOGO'>;
  label: string;
  shortLabel: string;
  description: string;
  activePromptText: string;
  placeholder: string;
  requiresVisualHint: boolean;
}

export const AI_SPECIALIZED_PRESETS: AiModePresetConfig[] = [
  {
    id: 'SOAL GAMBAR',
    label: 'Soal Gambar',
    shortLabel: 'GAMBAR',
    description: 'Analisis soal screenshot, hewan, tokoh, bendera, atau hitungan pada gambar.',
    activePromptText:
      'Prompt AI aktif: Baca seluruh objek, teks, dan opsi di gambar soal ini, lalu berikan jawaban singkat yang paling tepat.',
    placeholder:
      'Tempel screenshot soal (Ctrl+V), upload gambar, atau tulis pertanyaan tambahan (opsional)...',
    requiresVisualHint: true,
  },
  {
    id: 'TEBAK LIRIK',
    label: 'Tebak Lirik',
    shortLabel: 'LIRIK',
    description: 'Tebak judul & penyanyi lagu dari potongan lirik atau teruskan lirik rumpang.',
    activePromptText:
      'Prompt AI aktif: Identifikasi Judul Lagu - Penyanyi dari potongan lirik (atau lanjutkan lirik yang rumpang secara tepat).',
    placeholder:
      'Tempel potongan lirik lagu atau screenshot lirik dari Discord di sini (Ctrl+V)...',
    requiresVisualHint: false,
  },
  {
    id: 'TEBAK LOGO',
    label: 'Tebak Logo',
    shortLabel: 'LOGO',
    description: 'Kenali logo brand, aplikasi, produk, game, organisasi, atau klub olahraga.',
    activePromptText:
      'Prompt AI aktif: Identifikasi logo/ikon pada gambar dan sebutkan HANYA nama resmi brand, aplikasi, atau klubnya.',
    placeholder:
      'Tempel screenshot logo (Ctrl+V), upload gambar logo, atau tulis ciri-ciri logo (opsional)...',
    requiresVisualHint: true,
  },
];

export function getSpecializedPreset(mode: QuizMode): AiModePresetConfig | null {
  return AI_SPECIALIZED_PRESETS.find((p) => p.id === mode) || null;
}
