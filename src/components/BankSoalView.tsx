import React, { useState, useMemo } from 'react';
import { QuizResult } from '../types';
import {
  Bookmark,
  Star,
  CheckCircle2,
  AlertTriangle,
  Download,
  Trash2,
  Search,
  ArrowRight,
  FileText,
  Check,
  BookOpen,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { validateFinalOutput, safeCopyToClipboard } from '../utils/clipboardOutput';
import {
  CustomQAEntry,
  getCustomKisiKisi,
  getLearnedCorrections,
  parseBulkKisiKisiText,
  addCustomKisiKisiItems,
  deleteCustomKisiKisiItem,
  clearCustomKisiKisi,
  deleteLearnedCorrection,
  clearLearnedCorrections,
  saveLearnedCorrection,
} from '../utils/customKnowledgeStore';

interface BankSoalViewProps {
  history: QuizResult[];
  onSelectQuestion: (question: string, mode?: any) => void;
  onToggleTag: (id: string, tag: 'favorite' | 'passed' | 'review') => void;
  onClearHistory: () => void;
  onDeleteHistoryItem: (id: string) => void;
}

export const BankSoalView: React.FC<BankSoalViewProps> = ({
  history,
  onSelectQuestion,
  onToggleTag,
  onClearHistory,
  onDeleteHistoryItem,
}) => {
  const [subTab, setSubTab] = useState<'riwayat' | 'kisikisi'>('riwayat');
  const [filterTag, setFilterTag] = useState<'all' | 'favorite' | 'passed' | 'review'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [kisiList, setKisiList] = useState<CustomQAEntry[]>(() => getCustomKisiKisi());
  const [correctionList, setCorrectionList] = useState<CustomQAEntry[]>(() => getLearnedCorrections());
  const [bulkInput, setBulkInput] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [quickCorrQ, setQuickCorrQ] = useState('');
  const [quickCorrA, setQuickCorrA] = useState('');

  const refreshCustomStores = () => {
    setKisiList(getCustomKisiKisi());
    setCorrectionList(getLearnedCorrections());
  };

  const handleBulkImportKisi = () => {
    const parsed = parseBulkKisiKisiText(bulkInput);
    if (parsed.length === 0) {
      setImportNotice('Format tidak terbaca. Gunakan format "Pertanyaan | Jawaban" (1 baris per soal).');
      return;
    }
    const { added, total } = addCustomKisiKisiItems(parsed);
    refreshCustomStores();
    setBulkInput('');
    setImportNotice(`Berhasil mengimpor ${added} kisi-kisi (total ${total} entri siap jawab 0 ms).`);
  };

  const handleAddQuickCorrection = () => {
    if (!quickCorrQ.trim() || !quickCorrA.trim()) return;
    saveLearnedCorrection(quickCorrQ.trim(), quickCorrA.trim());
    setQuickCorrQ('');
    setQuickCorrA('');
    refreshCustomStores();
  };

  const filteredList = useMemo(() => {
    return history.filter((item) => {
      const matchTag =
        filterTag === 'all'
          ? true
          : filterTag === 'favorite'
          ? item.tag === 'favorite'
          : filterTag === 'passed'
          ? item.tag === 'passed'
          : item.tag === 'review';

      const matchSearch =
        !searchQuery.trim() ||
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());

      return matchTag && matchSearch;
    });
  }, [history, filterTag, searchQuery]);

  const counts = useMemo(() => {
    return {
      all: history.length,
      favorite: history.filter((h) => h.tag === 'favorite').length,
      passed: history.filter((h) => h.tag === 'passed').length,
      review: history.filter((h) => h.tag === 'review').length,
    };
  }, [history]);

  const handleExportText = () => {
    if (history.length === 0) return;

    let textContent = `====================================================\n`;
    textContent += `CATATAN UJI & BANK SOAL - CERDAS CERMAT AI\n`;
    textContent += `Tanggal Ekspor: ${new Date().toLocaleString('id-ID')}\n`;
    textContent += `Total Soal: ${history.length}\n`;
    textContent += `====================================================\n\n`;

    history.forEach((item, idx) => {
      const tagLabel =
        item.tag === 'favorite'
          ? '[FAVORIT]'
          : item.tag === 'passed'
          ? '[LOLOS / AKURAT]'
          : item.tag === 'review'
          ? '[PERLU REVIEW]'
          : '[BELUM DITANDAI]';

      textContent += `No. ${idx + 1} ${tagLabel}\n`;
      textContent += `Kategori : ${item.category} | Mode: ${item.mode} | Engine: ${item.engine || 'AI'} (${item.latencyMs}ms)\n`;
      textContent += `SOAL     : ${item.question}\n`;
      textContent += `JAWABAN  : ${item.answer}\n`;
      if (item.explanation) {
        textContent += `PENJELASAN: ${item.explanation}\n`;
      }
      textContent += `----------------------------------------------------\n\n`;
    });

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bank_soal_cerdas_cermat_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    if (history.length === 0) return;
    const jsonStr = JSON.stringify(history, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bank_soal_cerdas_cermat_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyAnswer = async (id: string, text: string) => {
    const validated = validateFinalOutput(text);
    if (!validated.isValid) return;
    const success = await safeCopyToClipboard(validated.sanitizedAnswer);
    if (success) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  return (
    <div className="rounded-2xl bg-[var(--surface-2)] border border-white/[0.08] p-5 sm:p-7 space-y-6">
      {/* Header & Export Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[var(--surface)] border border-white/[0.08] flex items-center justify-center shrink-0">
              <Bookmark className="w-4 h-4 text-[var(--text)]" />
            </span>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text)]">
              Bank Soal &amp; Catatan Uji
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
            Kelola riwayat pertanyaan produksi, tandai akurasi, dan ekspor catatan lengkap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-export-txt"
            type="button"
            onClick={handleExportText}
            disabled={history.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-white/[0.08] hover:border-white/[0.2] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FileText className="w-4 h-4 text-[var(--muted-2)]" />
            <span>Ekspor .TXT</span>
          </button>

          <button
            id="btn-export-json"
            type="button"
            onClick={handleExportJSON}
            disabled={history.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-white/[0.08] hover:border-white/[0.2] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4 text-[var(--muted-2)]" />
            <span>Ekspor JSON</span>
          </button>

          {history.length > 0 && (
            <button
              id="btn-clear-bank"
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium text-rose-300 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Semua</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-Tab Switcher: Riwayat vs Kisi-Kisi & Koreksi 0ms */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-4">
        <button
          id="subtab-riwayat"
          type="button"
          onClick={() => setSubTab('riwayat')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            subTab === 'riwayat'
              ? 'bg-[var(--text-strong)] text-[var(--bg)] border-[var(--text-strong)]'
              : 'bg-[var(--surface)] text-[var(--muted-2)] border-white/[0.08] hover:text-[var(--text)]'
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>Riwayat Soal ({history.length})</span>
        </button>

        <button
          id="subtab-kisikisi"
          type="button"
          onClick={() => {
            refreshCustomStores();
            setSubTab('kisikisi');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            subTab === 'kisikisi'
              ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
              : 'bg-[var(--surface)] text-[var(--muted-2)] border-white/[0.08] hover:text-[var(--text)]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Kisi-Kisi &amp; Koreksi 0ms ({kisiList.length + correctionList.length})</span>
        </button>
      </div>

      {subTab === 'kisikisi' ? (
        <div className="space-y-6">
          {/* #19 Import Kisi-Kisi Pribadi */}
          <div className="rounded-2xl bg-[var(--surface)] border border-white/[0.08] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-[var(--text)] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[var(--text)]" />
                  Import Kisi-Kisi Pribadi (Cocok Otomatis 0 ms)
                </h3>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Tempel daftar kisi-kisi lomba (1 baris per soal) memakai pemisah <code className="text-[var(--accent)]">|</code>, <code className="text-[var(--accent)]">=</code>, atau Tab. Dicocokkan instan (termasuk kalimat mirip) sebelum memanggil AI.
                </p>
              </div>
              {kisiList.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearCustomKisiKisi();
                    refreshCustomStores();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium text-rose-300 cursor-pointer shrink-0"
                >
                  Hapus Kisi-Kisi
                </button>
              )}
            </div>

            <textarea
              id="input-bulk-kisikisi"
              value={bulkInput}
              onChange={(e) => {
                setBulkInput(e.target.value);
                if (importNotice) setImportNotice(null);
              }}
              rows={4}
              placeholder={'Contoh:\nSiapa ketua panitia sembilan? | Ir. Soekarno\nIbu kota Kalimantan Utara | Tanjung Selor\nRumus asam sulfat = H2SO4'}
              className="w-full rounded-xl bg-[var(--surface)] border border-white/[0.08] focus:border-white/30 px-3.5 py-2.5 text-xs sm:text-sm text-[var(--text)] placeholder-[var(--muted)] focus:outline-none font-mono"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                id="btn-import-kisikisi"
                type="button"
                onClick={handleBulkImportKisi}
                disabled={!bulkInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-[var(--text-strong)] text-[var(--surface)] text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                <span>Simpan Kisi-Kisi (0 ms)</span>
              </button>
              {importNotice && (
                <span className="text-xs text-[var(--accent)] font-medium">{importNotice}</span>
              )}
            </div>

            {kisiList.length > 0 && (
              <div className="pt-2 space-y-2 max-h-60 overflow-y-auto">
                {kisiList.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface)] border border-white/[0.06] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[var(--muted-2)] truncate">{entry.question}</div>
                      <div className="text-[var(--accent)] font-semibold mt-0.5">{entry.answer}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        deleteCustomKisiKisiItem(entry.id);
                        refreshCustomStores();
                      }}
                      className="p-1.5 rounded-lg text-[var(--muted)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* #18 Koreksi Prioritas (Belajar dari Koreksi) */}
          <div className="rounded-2xl bg-[var(--surface)] border border-white/[0.08] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-[var(--text)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                  Memori Koreksi Prioritas (Anti Salah 2 Kali)
                </h3>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Otomatis terisi saat Anda mengoreksi jawaban di panel &quot;Salah?&quot;, atau tambah manual di bawah ini. Selalu diprioritaskan pertama dalam 0 ms.
                </p>
              </div>
              {correctionList.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearLearnedCorrections();
                    refreshCustomStores();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium text-rose-300 cursor-pointer shrink-0"
                >
                  Hapus Koreksi
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={quickCorrQ}
                onChange={(e) => setQuickCorrQ(e.target.value)}
                placeholder="Pertanyaan..."
                className="sm:col-span-6 rounded-xl bg-[var(--surface)] border border-white/[0.08] px-3 py-2 text-xs sm:text-sm text-[var(--text)] placeholder-[var(--muted)] focus:outline-none focus:border-[var(--accent)]/60"
              />
              <input
                type="text"
                value={quickCorrA}
                onChange={(e) => setQuickCorrA(e.target.value)}
                placeholder="Jawaban benar..."
                className="sm:col-span-4 rounded-xl bg-[var(--surface)] border border-white/[0.08] px-3 py-2 text-xs sm:text-sm text-[var(--text)] placeholder-[var(--muted)] focus:outline-none focus:border-[var(--accent)]/60"
              />
              <button
                type="button"
                onClick={handleAddQuickCorrection}
                disabled={!quickCorrQ.trim() || !quickCorrA.trim()}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Kunci</span>
              </button>
            </div>

            {correctionList.length === 0 ? (
              <p className="text-xs text-[var(--muted)] py-2">
                Belum ada koreksi tersimpan. Koreksi dari jawaban di thread otomatis muncul di sini.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {correctionList.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface)] border border-[var(--accent)]/25 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[var(--muted-2)] truncate">{entry.question}</div>
                      <div className="text-[var(--accent)] font-semibold mt-0.5">{entry.answer}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        deleteLearnedCorrection(entry.id);
                        refreshCustomStores();
                      }}
                      className="p-1.5 rounded-lg text-[var(--muted)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
      <>
      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterTag('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer border tabular-nums ${
              filterTag === 'all'
                ? 'bg-[var(--text-strong)] text-[var(--bg)] border-[var(--text-strong)] font-semibold'
                : 'bg-[var(--surface)] border-white/[0.08] text-[var(--muted-2)] hover:text-[var(--text)]'
            }`}
          >
            Semua ({counts.all})
          </button>

          <button
            type="button"
            onClick={() => setFilterTag('favorite')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer border tabular-nums ${
              filterTag === 'favorite'
                ? 'bg-amber-400 text-[var(--surface)] border-amber-400 font-semibold'
                : 'bg-[var(--surface)] border-white/[0.08] text-amber-300 hover:border-amber-400/40'
            }`}
          >
            <Star className="w-3.5 h-3.5 fill-current" />
            <span>Favorit ({counts.favorite})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterTag('passed')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer border tabular-nums ${
              filterTag === 'passed'
                ? 'bg-[var(--accent)] text-white border-[var(--accent)] font-semibold'
                : 'bg-[var(--surface)] border-white/[0.08] text-[var(--accent)] hover:border-[var(--accent)]/40'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Lolos ({counts.passed})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterTag('review')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer border tabular-nums ${
              filterTag === 'review'
                ? 'bg-rose-500 text-white border-rose-500 font-semibold'
                : 'bg-[var(--surface)] border-white/[0.08] text-rose-300 hover:border-rose-400/40'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Review ({counts.review})</span>
          </button>
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari soal / jawaban..."
            className="w-full bg-[var(--surface)] border border-white/[0.08] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-white/30"
          />
        </div>
      </div>

      {/* Question List */}
      {filteredList.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[var(--surface)] border border-white/[0.06] flex flex-col items-center justify-center min-h-[240px]">
          <FileText className="w-8 h-8 text-[var(--muted)]/50 mb-3" />
          <p className="text-[var(--text)] text-sm font-medium">
            {searchQuery
              ? 'Tidak ada soal yang cocok dengan pencarian.'
              : 'Belum ada soal tersimpan di kategori ini.'}
          </p>
          <span className="text-xs text-[var(--muted)] mt-1">
            Ajukan soal melalui Konsol Chat untuk menyimpannya secara otomatis di Bank Soal.
          </span>
        </div>
      ) : (
        <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
          {filteredList.map((item, idx) => {
            const isFav = item.tag === 'favorite';
            const isPass = item.tag === 'passed';
            const isRev = item.tag === 'review';

            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.07] hover:border-white/[0.14] transition-colors flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono tabular-nums text-[var(--muted)]">
                    <span className="text-[var(--text)] font-semibold">#{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--muted-2)]">{item.mode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--muted-2)]">{item.category}</span>
                    {item.engine && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--accent)]">
                          {item.engine} ({((item.totalLatencyMs ?? item.latencyMs) / 1000).toFixed(2)}s)
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleTag(item.id, 'favorite')}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isFav
                          ? 'bg-amber-400/20 text-amber-300 border-amber-400/50'
                          : 'bg-[var(--surface-2)] text-[var(--muted)] border-white/[0.08] hover:text-amber-300'
                      }`}
                      title="Tandai Favorit"
                    >
                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleTag(item.id, 'passed')}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isPass
                          ? 'bg-[var(--accent)]/20 text-[var(--accent)] border-[var(--accent)]/50'
                          : 'bg-[var(--surface-2)] text-[var(--muted)] border-white/[0.08] hover:text-[var(--accent)]'
                      }`}
                      title="Tandai Lolos"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleTag(item.id, 'review')}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isRev
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                          : 'bg-[var(--surface-2)] text-[var(--muted)] border-white/[0.08] hover:text-rose-300'
                      }`}
                      title="Tandai Perlu Review"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteHistoryItem(item.id)}
                      className="p-1.5 rounded-lg bg-[var(--surface-2)] text-[var(--muted)] border border-white/[0.08] hover:text-rose-300 hover:border-rose-500/40 transition-colors cursor-pointer ml-1"
                      title="Hapus soal ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-sm sm:text-base font-medium text-[var(--text)] leading-snug">
                  {item.question}
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-[var(--muted)] block">Jawaban:</span>
                    <span className="text-base sm:text-lg font-bold text-[var(--accent)]">
                      {item.answer}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyAnswer(item.id, item.answer)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface-2)] border border-white/[0.08] text-xs text-[var(--text)] hover:border-white/[0.2] transition-colors cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span className="text-[var(--accent)]">Disalin</span>
                        </>
                      ) : (
                        <span>Salin</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectQuestion(item.question, item.mode)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-[var(--text-strong)] text-xs font-semibold text-[var(--surface)] transition-colors cursor-pointer"
                    >
                      <span>Uji Ulang</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {item.explanation && (
                  <p className="text-xs text-[var(--muted-2)] leading-relaxed">
                    {item.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
      </>
      )}
    </div>
  );
};
