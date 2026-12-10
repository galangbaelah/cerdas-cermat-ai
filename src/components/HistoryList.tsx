import React from 'react';
import { QuizResult } from '../types';
import { History, Trash2, ArrowUpRight, Zap } from 'lucide-react';

interface HistoryListProps {
  history: QuizResult[];
  onSelectHistoryItem: (item: QuizResult) => void;
  onClearHistory: () => void;
}

export const HistoryList: React.FC<HistoryListProps> = ({
  history,
  onSelectHistoryItem,
  onClearHistory,
}) => {
  return (
    <div
      id="history-section"
      className="bg-[#0f0f0f] border border-neutral-800 rounded-3xl p-6 flex flex-col shadow-2xl h-full"
    >
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-xs font-black text-white uppercase tracking-[0.2em]">
          Recent Activity
        </h3>
        <span className="text-[10px] bg-black border border-neutral-800 px-2.5 py-1 rounded-lg text-neutral-400 font-mono">
          {history.length} SOAL
        </span>
      </div>

      {history.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-neutral-600 font-mono text-xs rounded-2xl bg-black border border-neutral-900 min-h-[160px]">
          <p>Belum ada riwayat aktivitas.</p>
          <span className="text-[10px] text-neutral-700 mt-1">
            Pertanyaan dan jawaban kilat akan tercatat di sini.
          </span>
        </div>
      ) : (
        <div className="space-y-2.5 overflow-y-auto max-h-[460px] pr-1 flex-1">
          {history.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectHistoryItem(item)}
              className="group p-3.5 rounded-2xl bg-black border border-neutral-900 hover:border-neutral-700 transition-all cursor-pointer"
            >
              <p className="text-xs text-neutral-400 truncate group-hover:text-neutral-200 transition-colors flex items-center gap-1.5">
                {item.imagePreview && (
                  <span className="text-[10px] text-cyan-400 shrink-0 font-mono font-bold bg-cyan-950/40 px-1.5 py-0.5 rounded border border-cyan-900/40">
                    IMG
                  </span>
                )}
                <span className="truncate">{item.question}</span>
              </p>
              <div className="flex justify-between items-center mt-2 pt-1 border-t border-neutral-900/60">
                <span className="text-[11px] font-bold text-white truncate max-w-[60%]">
                  {item.answer}
                </span>
                <div className="flex items-center gap-1.5">
                  {item.engine && (
                    <span
                      className={`text-[8px] font-mono px-1.5 py-0.5 rounded font-bold uppercase ${
                        item.engine === 'LOCAL'
                          ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-800/40'
                          : item.engine === 'GROQ'
                          ? 'text-amber-400 bg-amber-950/40 border border-amber-800/40'
                          : 'text-cyan-400 bg-cyan-950/40 border border-cyan-800/40'
                      }`}
                    >
                      {item.engine}
                    </span>
                  )}
                  <span className="text-[9px] text-neutral-500 font-mono">
                    {item.latencyMs}ms
                  </span>
                  <span className="text-[9px] text-neutral-400 font-bold font-mono tracking-wider">
                    {item.mode}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <button
          id="btn-clear-history"
          type="button"
          onClick={onClearHistory}
          className="w-full mt-4 py-3 border border-dashed border-neutral-800 rounded-xl text-[10px] text-neutral-500 font-bold uppercase tracking-widest hover:text-neutral-300 hover:border-neutral-600 transition-colors cursor-pointer"
        >
          Clear History
        </button>
      )}
    </div>
  );
};
