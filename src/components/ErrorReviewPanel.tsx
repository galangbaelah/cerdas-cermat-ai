import React, { useState, useEffect } from 'react';
import { ErrorRecord, ErrorReportAnalysis } from '../types';
import { AlertOctagon, Brain, Copy, Trash2, X, Check, RefreshCw, Cpu, Zap } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/65">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-lg shadow-black/40 flex flex-col overflow-hidden text-[var(--text)]">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3 bg-[var(--surface)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text)]">
                  Diagnostik &amp; Evaluasi Kesalahan
                </h2>
                <span className="text-rose-300 text-xs font-mono font-semibold tabular-nums">
                  ({errors.length})
                </span>
              </div>
              <p className="text-xs text-[var(--muted)]">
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
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border-[var(--border)] text-[var(--text)]'
              }`}
            >
              {copiedReport ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5 text-[var(--muted-2)]" />}
              <span>{copiedReport ? 'Disalin' : 'Salin Laporan'}</span>
            </button>

            <button
              type="button"
              onClick={handleAnalyzeErrors}
              disabled={analyzing || errors.length === 0}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer disabled:opacity-40"
            >
              {analyzing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Brain className="w-3.5 h-3.5" />}
              <span>{analyzing ? 'Menganalisis...' : 'Analisis AI'}</span>
            </button>

            {errors.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  confirmClearAll
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'bg-[var(--surface-2)] hover:bg-rose-500/15 text-[var(--muted-2)] hover:text-rose-300 border-[var(--border)]'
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
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[var(--muted)] hover:text-[var(--text)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] transition-colors cursor-pointer"
              aria-label="Tutup panel error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[var(--surface)]">
          {analysis && (
            <div className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
                <div className="flex items-center gap-2 text-[var(--accent-text)] text-xs font-semibold">
                  <Brain className="w-4 h-4" />
                  <span>Hasil Analisis Akar Masalah</span>
                </div>
                <span className="text-xs font-mono text-[var(--muted-2)]">
                  Patch #{analysis.nextPatch.suggestedNumber}
                </span>
              </div>

              <p className="text-sm text-[var(--text)] leading-relaxed">{analysis.summary}</p>

              <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs space-y-1">
                <div className="text-[var(--text)] font-semibold">
                  Saran Perbaikan: {analysis.nextPatch.title}
                </div>
                <div className="text-[var(--muted)]">Scope: {analysis.nextPatch.scope}</div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12 text-[var(--muted)] text-xs">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[var(--text)]" />
              Memuat antrean evaluasi...
            </div>
          ) : errors.length === 0 ? (
            <div className="text-center py-16 text-[var(--muted)]">
              <AlertOctagon className="w-10 h-10 mx-auto mb-3 text-[var(--muted)]/40" />
              <p className="text-sm font-semibold text-[var(--text)]">Antrean Evaluasi Kosong</p>
              <p className="text-xs text-[var(--muted)] mt-1 max-w-md mx-auto">
                Klik tombol Salah pada jawaban untuk mencatat jawaban keliru ke daftar evaluasi ini.
              </p>
            </div>
          ) : (
            errors.map((err, idx) => {
              const isEditing = editingExpected[err.id] !== undefined;
              return (
                <div
                  key={err.id}
                  className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono text-[var(--muted)]">
                      <span className="font-semibold text-rose-400">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      {err.category && <span>· {err.category}</span>}
                      {err.engine && (
                        <span className="inline-flex items-center gap-1 text-[var(--text)]">
                          · <Cpu className="w-3 h-3" /> {err.engine}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      {err.latencyMs !== undefined && (
                        <span className="text-[var(--muted)] inline-flex items-center gap-1 tabular-nums">
                          <Zap className="w-3 h-3 text-[var(--accent)]" />
                          {err.latencyMs}ms
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteError(err.id)}
                        className="text-[var(--muted)] hover:text-rose-400 p-1 rounded transition-colors cursor-pointer"
                        title="Hapus"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-[var(--muted)] block mb-0.5">Pertanyaan:</span>
                    <p className="text-[var(--text)] font-medium text-sm">{err.question}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                      <span className="text-rose-300 font-semibold block mb-0.5">Jawaban AI:</span>
                      <p className="text-[var(--text)] font-mono">{err.aiAnswer || '(Kosong)'}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/25">
                      <span className="text-[var(--accent)] font-semibold block mb-0.5">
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
                            className="flex-1 bg-[var(--surface)] border border-[var(--accent)]/40 focus:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 rounded-lg px-2 py-1 text-xs text-[var(--text)] font-mono"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveExpected(err.id)}
                            disabled={savingKey === err.id}
                            className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-white font-semibold text-xs cursor-pointer"
                          >
                            Simpan
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[var(--text)] font-mono">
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
                            className="text-[var(--accent)] hover:underline text-xs cursor-pointer shrink-0"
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
        <div className="p-3 sm:p-4 border-t border-[var(--border)] bg-[var(--surface)] flex items-center justify-between text-xs text-[var(--muted)]">
          <span>{errors.length} catatan tersimpan</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--text)] font-medium cursor-pointer transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
