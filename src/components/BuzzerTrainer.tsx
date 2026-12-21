import React, { useState, useEffect, useRef } from 'react';
import { Timer, Bell, Play, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { soundEffects } from '../utils/audioAlerts';

interface BuzzerTrainerProps {
  onBuzzerTrigger?: () => void;
  compact?: boolean;
}

export const BuzzerTrainer: React.FC<BuzzerTrainerProps> = ({ onBuzzerTrigger, compact = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState<number>(5);
  const [timeLeft, setTimeLeft] = useState<number>(5);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  useEffect(() => {
    soundEffects.enabled = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            setIsRunning(false);
            soundEffects.playBuzzer();
            if (onBuzzerTrigger) onBuzzerTrigger();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, onBuzzerTrigger]);

  const startTimer = (seconds: number) => {
    setSelectedDuration(seconds);
    setTimeLeft(seconds);
    setIsRunning(true);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(selectedDuration);
  };

  const triggerInstantBuzzer = () => {
    soundEffects.playBuzzer();
    if (onBuzzerTrigger) onBuzzerTrigger();
  };

  return (
    <div ref={containerRef} className="relative flex items-center gap-0.5 sm:gap-1 shrink-0">
      {/* Timer Modal Trigger */}
      <button
        id="btn-header-timer"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[40px] sm:min-w-[44px] px-2 sm:px-2.5 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 border ${
          isRunning
            ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
            : isOpen
            ? 'bg-[var(--surface-2)] text-[var(--text-strong)] border-[var(--border-strong)]'
            : 'bg-transparent hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)] border-transparent'
        }`}
        title="Timer Rebutan Cerdas Cermat"
        aria-label="Timer Rebutan Cerdas Cermat"
      >
        <Timer className={`w-3.5 h-3.5 ${isRunning ? 'text-rose-400' : 'text-[var(--muted-2)]'}`} />
        <span className="hidden sm:inline">Timer</span>
        {isRunning && (
          <span className="ml-0.5 px-1.5 py-0.5 rounded-lg bg-rose-500 text-white text-xs font-mono font-bold tabular-nums leading-none">
            {timeLeft}s
          </span>
        )}
      </button>

      {/* Instant Buzzer Trigger */}
      <button
        id="btn-header-buzzer"
        type="button"
        onClick={triggerInstantBuzzer}
        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[40px] sm:min-w-[44px] px-2 sm:px-2.5 rounded-xl text-xs font-medium bg-transparent hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--gold)] border border-transparent transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
        title="Bunyikan Buzzer Rebutan Langsung"
        aria-label="Bunyikan Buzzer Rebutan Langsung"
      >
        <Bell className="w-3.5 h-3.5" />
        {!compact && <span>Buzzer</span>}
      </button>

      {/* Timer Rebutan Popover */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] p-4 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl shadow-lg shadow-black/30 z-50">
          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[var(--border)]">
            <span className="text-xs font-semibold tracking-wide text-[var(--text-strong)] flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5 text-[var(--gold)]" />
              Timer Rebutan
            </span>
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs text-[var(--muted-2)] hover:text-[var(--text)] px-2 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] transition-colors cursor-pointer"
              title={soundEnabled ? 'Matikan suara buzzer' : 'Aktifkan suara buzzer'}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-3 h-3 text-[var(--accent-text)]" />
                  <span>Suara ON</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3 h-3 text-[var(--muted)]" />
                  <span>Mute</span>
                </>
              )}
            </button>
          </div>

          <div className="text-center py-3 mb-3 bg-[var(--surface)] rounded-xl border border-[var(--border)]">
            <div
              className={`text-4xl font-bold font-mono tabular-nums tracking-tight ${
                timeLeft === 0
                  ? 'text-rose-400'
                  : timeLeft <= 2
                  ? 'text-amber-400'
                  : 'text-[var(--text-strong)]'
              }`}
            >
              {timeLeft} <span className="text-sm font-sans font-medium text-[var(--muted)]">detik</span>
            </div>
            <div className="text-xs text-[var(--muted)] mt-1">
              {isRunning ? 'Waktu menjawab berjalan' : timeLeft === 0 ? 'Waktu habis' : 'Siap dimulai'}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 mb-3">
            {[3, 5, 10].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => startTimer(sec)}
                className={`py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer border tabular-nums ${
                  selectedDuration === sec && isRunning
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--border-strong)]'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (isRunning ? setIsRunning(false) : startTimer(selectedDuration))}
              className={`flex-1 min-h-[44px] py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isRunning
                  ? 'bg-amber-400 hover:bg-amber-300 text-[var(--bg)]'
                  : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white'
              }`}
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isRunning ? 'Jeda' : 'Mulai'}</span>
            </button>
            <button
              type="button"
              onClick={resetTimer}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--muted-2)] hover:text-[var(--text)] transition-colors cursor-pointer"
              title="Reset Timer"
              aria-label="Reset Timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
