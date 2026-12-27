import React, { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { clearRaceLog, readRaceLog, summarizeRaceLog, type RaceOutcome } from '../utils/raceLog';

const OUTCOME_LABELS: Record<RaceOutcome, string> = {
  ANSWERED: 'Terjawab',
  ABSTAIN: 'Tidak pasti',
  FAILED: 'Gagal',
  CANCELLED: 'Dibatalkan',
};

const formatMs = (ms: number) =>
  ms >= 1000 ? `${(ms / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} dtk` : `${ms} ms`;

const buttonClass =
  'min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors cursor-pointer';

/** Ringkasan pemakaian nyata dari log lokal browser ini. */
export const RaceLogTab: React.FC = () => {
  const [entries, setEntries] = useState(readRaceLog);
  const [todayOnly, setTodayOnly] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);

  const today = new Date().toDateString();
  const shown = todayOnly ? entries.filter((e) => new Date(e.at).toDateString() === today) : entries;
  const s = summarizeRaceLog(shown);
  const share = (n: number) => `${n} (${s.total ? Math.round((n / s.total) * 100) : 0}%)`;
  const stats: [string, string | number][] = [
    ['Soal', s.total],
    ['Diteruskan ke AI', share(s.escalated)],
    ['Tidak pasti', share(s.abstain)],
    ['Gagal', share(s.failed)],
    ['Ditandai salah', share(s.markedWrong)],
    ['Soal gambar', share(s.images)],
    ['Pindah provider', share(s.fallbacks)],
    ['Waktu p50 / p95', `${formatMs(s.p50Ms)} / ${formatMs(s.p95Ms)}`],
  ];

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify({ summary: s, entries: shown }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `log-lomba-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearRaceLog();
    setEntries([]);
    setConfirmClear(false);
  };

  return (
    <section className="space-y-3" aria-label="Log lomba">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--muted)]">
          Dicatat otomatis di browser ini saja, maksimal 500 soal terbaru. Isi soal tidak dikirim ke mana pun.
        </p>
        <div className="flex flex-wrap gap-2">
          <button id="btn-race-log-range" type="button" onClick={() => setTodayOnly((v) => !v)} className={buttonClass}>
            {todayOnly ? 'Hari ini' : 'Semua'}
          </button>
          <button id="btn-race-log-download" type="button" disabled={shown.length === 0} onClick={handleDownload} className={buttonClass}>
            <Download className="w-3.5 h-3.5" />
            <span>Unduh JSON</span>
          </button>
          <button
            id="btn-race-log-clear"
            type="button"
            disabled={entries.length === 0}
            onClick={handleClear}
            onBlur={() => setConfirmClear(false)}
            className={buttonClass}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{confirmClear ? 'Yakin hapus semua?' : 'Hapus'}</span>
          </button>
        </div>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[var(--border)] px-3 py-2">
            <dt className="text-xs text-[var(--muted-2)]">{label}</dt>
            <dd className="text-sm font-semibold tabular-nums text-[var(--text-strong)]">{value}</dd>
          </div>
        ))}
      </dl>

      {shown.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
          <table className="w-full text-xs tabular-nums">
            <thead className="bg-[var(--surface-2)] text-[var(--muted-2)]">
              <tr>
                {['Jam', 'Soal', 'Jawaban', 'Hasil', 'Mesin', 'Waktu'].map((label) => (
                  <th key={label} scope="col" className="px-3 py-2 text-left font-semibold">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.slice(-50).reverse().map((e) => (
                <tr key={e.id} className="border-t border-[var(--border)] text-[var(--text)]">
                  <td className="px-3 py-2 whitespace-nowrap">
                    {new Date(e.at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-3 py-2 max-w-[260px] truncate" title={e.question}>{e.question || 'Soal gambar'}</td>
                  <td className="px-3 py-2 max-w-[160px] truncate" title={e.answer}>{e.answer || '–'}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{e.markedWrong ? 'Ditandai salah' : OUTCOME_LABELS[e.outcome]}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{e.cached ? 'Cache' : e.engine ?? '–'}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{formatMs(e.totalMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
