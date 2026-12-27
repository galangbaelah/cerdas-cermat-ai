import { recordHandledCatch } from "../../shared/catchTelemetry";
import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { ErrorRecord, ErrorReportAnalysis } from '../types';
import { AlertOctagon, Brain, Copy, Trash2, X, Check, RefreshCw, Cpu, Zap, Landmark, Download, Upload, Gauge, ClipboardList } from 'lucide-react';
import { saveLearnedCorrection } from '../utils/customKnowledgeStore';
import { authFetch } from '../utils/authSession';
import { safeCopyToClipboard } from '../utils/clipboardOutput';
import { PipeMetricsTab } from './PipeMetricsTab';
import { RaceLogTab } from './RaceLogTab';

interface FactCurationCandidateItem {
  id: string;
  entityName: string;
  relation: string;
  answer: string;
  source: string;
  supportingEngine: string;
  confidence: number;
  questionSample: string;
  hitCount: number;
  updatedAt: string;
}

interface KnowledgeGraphStatsSummary {
  builtInCount: number;
  approvedCount: number;
  packCount: number;
  totalFacts: number;
}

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
  const [panelTab, setPanelTab] = useState<'errors' | 'curation' | 'latency' | 'race'>('errors');
  const [candidates, setCandidates] = useState<FactCurationCandidateItem[]>([]);
  const [kgStats, setKgStats] = useState<KnowledgeGraphStatsSummary | null>(null);
  const [curationLoading, setCurationLoading] = useState(false);
  const [processingCandidateId, setProcessingCandidateId] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportBackupSnapshot = async () => {
    setBackupBusy(true);
    try {
      const res = await authFetch('/api/cerdas-cermat/persistence/snapshot', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.data) {
        toast.error(json?.error || 'Gagal membuat backup JSON');
        return;
      }
      const blob = new Blob([JSON.stringify(json.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cerdas-cermat-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Backup JSON berhasil diunduh');
    } catch {
      toast.error('Gagal mengunduh backup JSON');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { data?: Record<string, unknown> };
      const dataPayload = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
      const res = await authFetch('/api/cerdas-cermat/persistence/snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strategy: 'merge', data: dataPayload }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error || 'Gagal memulihkan backup JSON');
        return;
      }
      toast.success(
        `Backup dipulihkan: ${json.data?.approvedFacts?.imported ?? 0} fakta, ${json.data?.errorQueue?.imported ?? 0} error, ${json.data?.learnedCache?.imported ?? 0} cache`
      );
      await fetchCurationCandidates();
      onQueueUpdated();
    } catch {
      toast.error('File backup JSON tidak valid');
    } finally {
      setBackupBusy(false);
    }
  };

  const fetchCurationCandidates = async () => {
    setCurationLoading(true);
    try {
      const res = await authFetch('/api/cerdas-cermat/curation/candidates', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (json?.success && json?.data) {
        setCandidates(Array.isArray(json.data.candidates) ? json.data.candidates : []);
        if (json.data.stats) setKgStats(json.data.stats as KnowledgeGraphStatsSummary);
      }
    } catch (err) { recordHandledCatch("src.components.ErrorReviewPanel.1", err); } finally {
      setCurationLoading(false);
    }
  };

  const handleApproveCandidate = async (cand: FactCurationCandidateItem) => {
    setProcessingCandidateId(cand.id);
    try {
      const res = await authFetch(`/api/cerdas-cermat/curation/candidates/${cand.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setCandidates((prev) => prev.filter((c) => c.id !== cand.id));
        if (json.data?.stats) setKgStats(json.data.stats as KnowledgeGraphStatsSummary);
        saveLearnedCorrection(cand.questionSample, cand.answer);
        toast.success(`Fakta "${cand.entityName} -> ${cand.answer}" aktif di FactBank 0 ms`);
      } else {
        toast.error(json?.error || 'Gagal menyetujui kandidat FactBank');
      }
    } catch {
      toast.error('Gagal menghubungi server kurasi');
    } finally {
      setProcessingCandidateId(null);
    }
  };

  const handleDismissCandidate = async (id: string) => {
    setProcessingCandidateId(id);
    try {
      const res = await authFetch(`/api/cerdas-cermat/curation/candidates/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setCandidates((prev) => prev.filter((c) => c.id !== id));
      }
    } catch (err) { recordHandledCatch("src.components.ErrorReviewPanel.2", err); } finally {
      setProcessingCandidateId(null);
    }
  };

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
      void fetchCurationCandidates();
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
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-[var(--danger)]">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text)]">
                  Diagnostik &amp; Evaluasi Kesalahan
                </h2>
                <span className="text-[var(--danger)] text-xs font-mono font-semibold tabular-nums">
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
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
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
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] transition-colors cursor-pointer disabled:opacity-40"
            >
              {analyzing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Brain className="w-3.5 h-3.5" />}
              <span>{analyzing ? 'Menganalisis...' : 'Analisis AI'}</span>
            </button>

            {errors.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  confirmClearAll
                    ? 'bg-[var(--danger)] text-[var(--bg)] border-[var(--danger)]'
                    : 'bg-[var(--surface-2)] hover:bg-rose-500/15 text-[var(--muted-2)] hover:text-[var(--danger)] border-[var(--border)]'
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
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--muted)] hover:text-[var(--text)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] transition-colors cursor-pointer"
              aria-label="Tutup panel error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Switcher: Evaluasi Salah vs Auto-Curation FactBank */}
        <div className="px-4 sm:px-6 py-2 border-b border-[var(--border)] bg-[var(--surface-2)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              id="btn-tab-error-queue"
              type="button"
              onClick={() => setPanelTab('errors')}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                panelTab === 'errors'
                  ? 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text-strong)]'
                  : 'border-transparent text-[var(--muted-2)] hover:text-[var(--text-strong)]'
              }`}
            >
              Evaluasi Salah ({errors.length})
            </button>
            <button
              id="btn-tab-fact-curation"
              type="button"
              onClick={() => setPanelTab('curation')}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                panelTab === 'curation'
                  ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text-strong)]'
                  : 'border-transparent text-[var(--muted-2)] hover:text-[var(--text-strong)]'
              }`}
            >
              <Landmark className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              <span>Kurasi FactBank ({candidates.length})</span>
            </button>
            <button
              id="btn-tab-pipe-latency"
              type="button"
              onClick={() => setPanelTab('latency')}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                panelTab === 'latency'
                  ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text-strong)]'
                  : 'border-transparent text-[var(--muted-2)] hover:text-[var(--text-strong)]'
              }`}
            >
              <Gauge className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              <span>Latensi</span>
            </button>
            <button
              id="btn-tab-race-log"
              type="button"
              onClick={() => setPanelTab('race')}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                panelTab === 'race'
                  ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text-strong)]'
                  : 'border-transparent text-[var(--muted-2)] hover:text-[var(--text-strong)]'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              <span>Log Lomba</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-backup-persistence-json"
              type="button"
              disabled={backupBusy}
              onClick={() => void handleExportBackupSnapshot()}
              className="min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup JSON</span>
            </button>
            <button
              id="btn-restore-persistence-json"
              type="button"
              disabled={backupBusy}
              onClick={() => restoreInputRef.current?.click()}
              className="min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Pulihkan JSON</span>
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleRestoreBackupFile(e)}
              className="hidden"
              aria-label="Pilih file backup JSON"
            />
            {kgStats && (
              <span className="text-xs font-mono tabular-nums text-[var(--status-local-fg)]">
                Total Knowledge Graph: {kgStats.totalFacts} fakta (Approved: {kgStats.approvedCount} · Pack: {kgStats.packCount})
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[var(--surface)]">
          {panelTab === 'race' ? (
            <RaceLogTab />
          ) : panelTab === 'latency' ? (
            <PipeMetricsTab />
          ) : panelTab === 'curation' ? (
            curationLoading ? (
              <div className="text-center py-12 text-[var(--muted)] text-xs">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[var(--text)]" />
                Memuat antrean kandidat FactBank...
              </div>
            ) : candidates.length === 0 ? (
              <div className="text-center py-16 text-[var(--muted)] space-y-1.5">
                <Landmark className="w-10 h-10 mx-auto mb-2 text-[var(--muted)]/50" />
                <p className="text-sm font-semibold text-[var(--text)]">Belum Ada Kandidat Baru</p>
                <p className="text-xs text-[var(--muted-2)] max-w-md mx-auto">
                  Setiap kali AI + Pencarian Web atau Konsensus 2 AI menemukan fakta statis baru berkeyakinan tinggi, fakta tersebut otomatis muncul di sini untuk disetujui menjadi jawaban 0 ms permanen.
                </p>
              </div>
            ) : (
              candidates.map((cand) => (
                <div
                  key={cand.id}
                  className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono">
                      <span className="px-2 py-0.5 rounded-lg bg-[var(--surface-3)] border border-[var(--border)] text-[var(--accent-text)] font-semibold">
                        {cand.relation}
                      </span>
                      <span className="text-[var(--muted-2)]">
                        {cand.supportingEngine} · {cand.confidence}% · {cand.hitCount}x cocok
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={processingCandidateId === cand.id}
                        onClick={() => void handleApproveCandidate(cand)}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-bold text-xs cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Setujui ke 0 ms</span>
                      </button>
                      <button
                        type="button"
                        disabled={processingCandidateId === cand.id}
                        onClick={() => void handleDismissCandidate(cand.id)}
                        className="min-h-[44px] inline-flex items-center gap-1 px-3 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--muted-2)] hover:text-[var(--text-strong)] font-semibold text-xs cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Abaikan</span>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                      <span className="text-[var(--muted-2)] block mb-0.5">Entitas &amp; Contoh Soal:</span>
                      <p className="font-semibold text-[var(--text-strong)]">{cand.entityName}</p>
                      <p className="text-[var(--muted-2)] mt-0.5 truncate">{cand.questionSample}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--status-local-bg)] border border-[var(--status-local-border)]">
                      <span className="text-[var(--status-local-fg)] font-semibold block mb-0.5">Jawaban Terkurasi:</span>
                      <p className="font-mono font-bold text-sm text-[var(--text-strong)]">{cand.answer}</p>
                      <p className="text-[var(--muted-2)] mt-0.5 truncate">{cand.source}</p>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : (
            <>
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
                      <span className="font-semibold text-[var(--danger)]">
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
                        className="text-[var(--muted)] hover:text-[var(--danger)] p-1 rounded transition-colors cursor-pointer"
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
                      <span className="text-[var(--danger)] font-semibold block mb-0.5">Jawaban AI:</span>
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
                            className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-xs cursor-pointer"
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
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-[var(--border)] bg-[var(--surface)] flex items-center justify-between text-xs text-[var(--muted)]">
          <span>{errors.length} catatan tersimpan</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--text)] font-medium cursor-pointer transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
