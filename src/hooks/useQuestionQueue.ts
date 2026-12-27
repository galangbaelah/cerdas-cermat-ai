import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { toast } from 'sonner';
import { recordHandledCatch } from '../../shared/catchTelemetry';
import {
  enqueueQuestion,
  MAX_QUEUED_QUESTIONS,
  takeNextQuestion,
  type QueuedQuestion,
} from '../utils/questionQueue';

interface UseQuestionQueueOptions {
  ready: boolean;
  isLoading: boolean;
  isSubmittingRef: RefObject<boolean>;
  activeQuestionRef: RefObject<{ question: string; image?: string } | null>;
  inputHasDraft: boolean;
  /** Selesai (resolve) ketika jawaban, galat, atau pembatalan sudah ditangani. */
  submit: (item: QueuedQuestion) => Promise<void>;
  showDraft: (item: QueuedQuestion) => void;
}

/** Menjalankan soal antrean satu per satu, sesuai urutan tempel. */
export function useQuestionQueue(options: UseQuestionQueueOptions) {
  const { ready, isLoading, isSubmittingRef, activeQuestionRef, inputHasDraft } = options;
  const [queue, setQueue] = useState<readonly QueuedQuestion[]>([]);
  const [finishedCount, setFinishedCount] = useState(0);
  const queueRef = useRef<readonly QueuedQuestion[]>([]);
  const drainingRef = useRef(false);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const update = useCallback((next: readonly QueuedQuestion[]) => {
    queueRef.current = next;
    setQueue(next);
  }, []);

  const isBusy = useCallback(() => isSubmittingRef.current || drainingRef.current, [isSubmittingRef]);

  const enqueue = useCallback(
    (item: Omit<QueuedQuestion, 'enqueuedAt'>) => {
      const active = isBusy() ? activeQuestionRef.current : null;
      const result = enqueueQuestion(queueRef.current, { ...item, enqueuedAt: Date.now() }, active);
      if (result.outcome === 'ADDED') update(result.queue);
      if (result.outcome === 'FULL') {
        toast.error(`Antrean penuh (${MAX_QUEUED_QUESTIONS} soal). Soal terakhir tidak ditambahkan.`);
      }
    },
    [activeQuestionRef, isBusy, update]
  );

  const clearQueue = useCallback(() => update([]), [update]);

  useEffect(() => {
    if (!ready || isLoading || isBusy()) return;
    const { next, queue: rest } = takeNextQuestion(queueRef.current, inputHasDraft);
    if (!next) return;
    update(rest);
    if (!next.autoSubmit) {
      optionsRef.current.showDraft(next);
      return;
    }
    drainingRef.current = true;
    optionsRef.current
      .submit(next)
      .catch((err) => recordHandledCatch('src.useQuestionQueue.submit', err))
      .finally(() => {
        drainingRef.current = false;
        setFinishedCount((n) => n + 1);
      });
  }, [ready, isLoading, queue, inputHasDraft, finishedCount, isBusy, update]);

  return { queue, enqueue, clearQueue, isBusy };
}
