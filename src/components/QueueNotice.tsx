import React from 'react';
import type { QueuedQuestion } from '../utils/questionQueue';

interface QueueNoticeProps {
  queue: readonly QueuedQuestion[];
  onClear: () => void;
}

export const QueueNotice: React.FC<QueueNoticeProps> = ({ queue, onClear }) => {
  if (queue.length === 0) return null;
  const next = queue[0];
  return (
    <div
      id="question-queue-notice"
      role="status"
      className="px-3.5 py-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between gap-3 text-xs"
    >
      <span className="min-w-0 truncate text-[var(--muted-2)]">
        <strong className="text-[var(--text-strong)]">{queue.length} soal antre</strong>
        {' · berikutnya: '}
        {next.question || 'soal gambar'}
      </span>
      <button
        id="btn-clear-question-queue"
        type="button"
        onClick={onClear}
        className="min-h-[44px] px-2.5 rounded-lg font-semibold text-[var(--muted-2)] hover:text-[var(--danger)] cursor-pointer shrink-0"
      >
        Kosongkan
      </button>
    </div>
  );
};
