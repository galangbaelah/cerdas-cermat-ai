import React, { useState, useEffect } from 'react';
import { ErrorRecord, ErrorReportAnalysis } from '../types';
import { AlertOctagon, Brain, Copy, Trash2, X, Check, RefreshCw, Cpu, Zap, Sparkles } from 'lucide-react';
import { saveLearnedCorrection } from '../utils/customKnowledgeStore';
import { authFetch } from '../utils/authSession';
import { safeCopyToClipboard } from '../utils/clipboardOutput';

interface ErrorReviewPanelProps {
  isOpen: boolean;
  onClose: () => void;
  errorCount: number;
  onQueueUpdated: () => void;
}

export const ErrorReviewPanel: React.FC<ErrorReviewPanelProps> = ({
  isOpen,
  onClose,
  onQueueUpdated,
}) => {
  const [errors, setErrors] = useState<ErrorRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<ErrorReportAnalysis | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);
  const [editingExpected, setEditingExpected] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const fetchErrors = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cerdas-cermat/errors');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setErrors(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch errors:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setConfirmClearAll(false);
      fetchErrors();
    }
  }, [isOpen]);

  const handleCopyReport = async () => {
    try {
      const res = await authFetch('/api/cerdas-cermat/errors/export');
      const text = await res.text();
      const copied = await safeCopyToClipboard(text);
      if (copied) {
        setCopiedReport(true);
        setTimeout(() => setCopiedReport(false), 2500);
      }
    } catch (err) {
      console.error('Failed to export error report:', err);
    }
  };

  const handleAnalyzeErrors = async () => {
    setAnalyzing(true);
    try {
      const res = await authFetch('/api/cerdas-cermat/errors/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAnalysis(data.data);
      }
    } catch (err) {
      console.error('Failed to analyze errors:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDeleteError = async (id: string) => {
    try {
      await authFetch(`/api/cerdas-cermat/errors/${id}`, { method: 'DELETE' });
      setErrors((prev) => prev.filter((e) => e.id !== id));
      onQueueUpdated();
    } catch (err) {
      console.error('Failed to delete error:', err);
    }
  };

  const handleClearAll = async () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    try {
      await authFetch('/api/cerdas-cermat/errors', { method: 'DELETE' });
      setErrors([]);
      setAnalysis(null);
      setConfirmClearAll(false);
      onQueueUpdated();
    } catch (err) {
      console.error('Failed to clear error queue:', err);
    }
  };

  const handleSaveExpected = async (id: string) => {
    const val = editingExpected[id];
    if (val === undefined || !val.trim()) return;
    setSavingKey(id);
    try {
      const trimmedExpected = val.trim();
      await authFetch(`/api/cerdas-cermat/errors/${id}/expected`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedAnswer: trimmedExpected }),
      });
      const targetRecord = errors.find((e) => e.id === id);
      if (targetRecord?.question) {
        // #18 Self-Learning Cache: lock corrected answer as Priority #0 (0 ms) so it never fails twice
        saveLearnedCorrection(targetRecord.question, trimmedExpected);
      }
      setErrors((prev) =>
        prev.map((e) => (e.id === id ? { ...e, expectedAnswer: trimmedExpected } : e))
      );
      setEditingExpected((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } catch (err) {
      console.error('Failed to save expected answer:', err);
    } finally {
      setSavingKey(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-[#171717] border border-white/[0.1] rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden text-[#ECECEC]">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#171717]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#ECECEC]">
                  Diagnostik &amp; Evaluasi Kesalahan
                </h2>
                <span className="text-rose-300 text-xs font-mono font-semibold tabular-nums">
                  ({errors.length})
                </span>
              </div>
              <p className="text-xs text-[#8E8E8E]">
                Antrean laporan jawaban keliru untuk evaluasi akurasi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyReport}
              disabled={errors.length === 0}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer disabled:opacity-40 ${
                copiedReport
                  ? 'bg-[#10A37F] text-white border-[#10A37F]'
                  : 'bg-[#2A2A2A] hover:bg-[#343434] border-white/[0.08] text-[#ECECEC]'
              }`}
            >
              {copiedReport ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5 text-[#B4B4B4]" />}
              <span>{copiedReport ? 'Disalin' : 'Salin Laporan'}</span>
            </button>

            <button
              type="button"
              onClick={handleAnalyzeErrors}
              disabled={analyzing || errors.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white hover:bg-neutral-200 text-[#171717] transition-colors cursor-pointer disabled:opacity-40"
            >
              {analyzing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Brain className="w-3.5 h-3.5" />}
              <span>{analyzing ? 'Menganalisis...' : 'Analisis AI'}</span>
            </button>

            {errors.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  confirmClearAll
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'bg-[#2A2A2A] hover:bg-rose-500/15 text-[#B4B4B4] hover:text-rose-300 border-white/[0.08]'
                }`}
                title="Kosongkan Antrean"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{confirmClearAll ? 'Konfirmasi Hapus' : 'Hapus'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[#8E8E8E] hover:text-[#ECECEC] bg-[#2A2A2A] hover:bg-[#343434] border border-white/[0.08] transition-colors cursor-pointer"
              aria-label="Tutup panel error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#212121]">
          {analysis && (
            <div className="p-4 rounded-2xl bg-[#2A2A2A] border border-white/[0.1] space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
                <div className="flex items-center gap-2 text-[#10A37F] text-xs font-semibold uppercase tracking-wider">
                  <Sparkles className="w-4 h-4" />
                  <span>Hasil Analisis Akar Masalah</span>
                </div>
                <span className="text-[11px] font-mono text-[#B4B4B4]">
                  Patch #{analysis.nextPatch.suggestedNumber}
                </span>
              </div>

              <p className="text-sm text-[#ECECEC] leading-relaxed">{analysis.summary}</p>

              <div className="p-3 rounded-xl bg-[#212121] border border-white/[0.06] text-xs space-y-1">
                <div className="text-[#ECECEC] font-semibold">
                  Saran Perbaikan: {analysis.nextPatch.title}
                </div>
                <div className="text-[#8E8E8E]">Scope: {analysis.nextPatch.scope}</div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12 text-[#8E8E8E] text-xs">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#ECECEC]" />
              Memuat antrean evaluasi...
            </div>
          ) : errors.length === 0 ? (
            <div className="text-center py-16 text-[#8E8E8E]">
              <AlertOctagon className="w-10 h-10 mx-auto mb-3 text-[#8E8E8E]/40" />
              <p className="text-sm font-semibold text-[#ECECEC]">Antrean Evaluasi Kosong</p>
              <p className="text-xs text-[#8E8E8E] mt-1 max-w-md mx-auto">
                Klik tombol Salah pada jawaban untuk mencatat jawaban keliru ke daftar evaluasi ini.
              </p>
            </div>
          ) : (
            errors.map((err, idx) => {
              const isEditing = editingExpected[err.id] !== undefined;
              return (
                <div
                  key={err.id}
                  className="p-4 rounded-2xl bg-[#2A2A2A] border border-white/[0.08] space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono text-[#8E8E8E]">
                      <span className="font-semibold text-rose-400">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      {err.category && <span>· {err.category}</span>}
                      {err.engine && (
                        <span className="inline-flex items-center gap-1 text-[#ECECEC]">
                          · <Cpu className="w-3 h-3" /> {err.engine}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      {err.latencyMs !== undefined && (
                        <span className="text-[#8E8E8E] inline-flex items-center gap-1 tabular-nums">
                          <Zap className="w-3 h-3 text-[#10A37F]" />
                          {err.latencyMs}ms
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteError(err.id)}
                        className="text-[#8E8E8E] hover:text-rose-400 p-1 rounded transition-colors cursor-pointer"
                        title="Hapus"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-[#8E8E8E] block mb-0.5">Pertanyaan:</span>
                    <p className="text-[#ECECEC] font-medium text-sm">{err.question}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.06]">
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                      <span className="text-rose-300 font-semibold block mb-0.5">Jawaban AI:</span>
                      <p className="text-[#ECECEC] font-mono">{err.aiAnswer || '(Kosong)'}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-[#10A37F]/10 border border-[#10A37F]/25">
                      <span className="text-[#10A37F] font-semibold block mb-0.5">
                        Jawaban yang Diharapkan:
                      </span>
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 mt-1">
                          <input
                            type="text"
                            value={editingExpected[err.id]}
                            onChange={(e) =>
                              setEditingExpected((prev) => ({ ...prev, [err.id]: e.target.value }))
                            }
                            placeholder="Ketik kunci jawaban..."
                            className="flex-1 bg-[#212121] border border-[#10A37F]/40 rounded-lg px-2 py-1 text-xs text-[#ECECEC] font-mono outline-none"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveExpected(err.id)}
                            disabled={savingKey === err.id}
                            className="px-2.5 py-1 rounded-lg bg-[#10A37F] text-white font-semibold text-xs cursor-pointer"
                          >
                            Simpan
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[#ECECEC] font-mono">
                            {err.expectedAnswer || '(Belum ditentukan)'}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingExpected((prev) => ({
                                ...prev,
                                [err.id]: err.expectedAnswer || '',
                              }))
                            }
                            className="text-[#10A37F] hover:underline text-xs cursor-pointer shrink-0"
                          >
                            {err.expectedAnswer ? 'Ubah' : '+ Tentukan'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-white/[0.08] bg-[#171717] flex items-center justify-between text-xs text-[#8E8E8E]">
          <span>{errors.length} catatan tersimpan</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-[#2A2A2A] hover:bg-[#343434] border border-white/[0.08] text-[#ECECEC] font-medium cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
