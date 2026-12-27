import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { authFetch } from '../utils/authSession';

interface PipeSummary {
  pipe: string;
  count: number;
  p50Ms: number;
  p95Ms: number;
  cacheHits: number;
  fallbacks: number;
}

const PIPE_LABELS: Record<string, string> = {
  PIPE_1_DETERMINISTIC_MATH: '1. Matematika lokal',
  PIPE_2_VERIFIED_KNOWLEDGE_GRAPH: '2. Fakta terverifikasi',
  PIPE_3_SEARCH_FIRST_GROUNDED: '3. Pencarian web',
  PIPE_4_COMPLEX_REASONING: '4. AI & lokal lainnya',
};

const formatMs = (ms: number) =>
  ms >= 1000
    ? `${(ms / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} dtk`
    : `${ms.toLocaleString('id-ID', { maximumFractionDigits: 1 })} ms`;

/** Ringkasan p50/p95 per jalur sejak server terakhir dinyalakan; hanya angka, tanpa isi soal. */
export const PipeMetricsTab: React.FC = () => {
  const [pipes, setPipes] = useState<PipeSummary[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cerdas-cermat/pipe-metrics', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json?.data?.pipes?.pipes) throw new Error('pipe-metrics');
      setPipes(Object.values(json.data.pipes.pipes as Record<string, PipeSummary>));
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="space-y-3" aria-label="Latensi per jalur">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[var(--muted)]">
          Waktu jawab per jalur sejak server terakhir dinyalakan (maksimal 500 sampel terbaru).
        </p>
        <button
          id="btn-refresh-pipe-metrics"
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="min-h-[44px] px-3 shrink-0 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat ulang</span>
        </button>
      </div>

      {failed && (
        <p role="alert" className="text-xs text-[var(--danger)]">
          Metrik latensi gagal dimuat. Coba muat ulang.
        </p>
      )}

      {pipes && (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
          <table className="w-full text-xs tabular-nums">
            <thead className="bg-[var(--surface-2)] text-[var(--muted-2)]">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-semibold">Jalur</th>
                {['Soal', 'p50', 'p95', 'Cache', 'Fallback'].map((label) => (
                  <th key={label} scope="col" className="px-3 py-2 text-right font-semibold">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pipes.map((p) => (
                <tr key={p.pipe} className="border-t border-[var(--border)] text-[var(--text)]">
                  <th scope="row" className="px-3 py-2 text-left font-medium whitespace-nowrap">{PIPE_LABELS[p.pipe] ?? p.pipe}</th>
                  <td className="px-3 py-2 text-right">{p.count}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">{p.count ? formatMs(p.p50Ms) : '–'}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">{p.count ? formatMs(p.p95Ms) : '–'}</td>
                  <td className="px-3 py-2 text-right">{p.cacheHits}</td>
                  <td className="px-3 py-2 text-right">{p.fallbacks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
