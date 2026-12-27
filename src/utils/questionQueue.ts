/** Antrean soal yang ditempel saat soal lain masih diproses. Murni data, tanpa React. */

export interface QueuedQuestion {
  question: string;
  /** Data URL gambar, bila soalnya berupa gambar. */
  image?: string;
  /** False: tampilkan di kolom input dulu, jangan kirim sendiri (tempel otomatis dimatikan). */
  autoSubmit: boolean;
  enqueuedAt: number;
}

export const MAX_QUEUED_QUESTIONS = 20;

type QuestionContent = Pick<QueuedQuestion, 'question' | 'image'>;

const isSameQuestion = (a: QuestionContent, b: QuestionContent): boolean =>
  a.question.trim() === b.question.trim() && (a.image || '') === (b.image || '');

export type EnqueueOutcome = 'ADDED' | 'DUPLICATE' | 'EMPTY' | 'FULL';

/** Soal yang sama dengan yang sedang diproses atau sudah antre diabaikan (Ctrl+V berulang). */
export function enqueueQuestion(
  queue: readonly QueuedQuestion[],
  item: QueuedQuestion,
  active: QuestionContent | null
): { queue: readonly QueuedQuestion[]; outcome: EnqueueOutcome } {
  if (!item.question.trim() && !item.image) return { queue, outcome: 'EMPTY' };
  if ((active && isSameQuestion(active, item)) || queue.some((q) => isSameQuestion(q, item))) {
    return { queue, outcome: 'DUPLICATE' };
  }
  if (queue.length >= MAX_QUEUED_QUESTIONS) return { queue, outcome: 'FULL' };
  return { queue: [...queue, item], outcome: 'ADDED' };
}

/** Berikutnya: soal kirim-otomatis terlama; draf hanya bila kolom input kosong. */
export function takeNextQuestion(
  queue: readonly QueuedQuestion[],
  inputHasDraft: boolean
): { next: QueuedQuestion | null; queue: readonly QueuedQuestion[] } {
  const next = queue.find((q) => q.autoSubmit) ?? (inputHasDraft ? null : queue[0] ?? null);
  return next ? { next, queue: queue.filter((q) => q !== next) } : { next: null, queue };
}
