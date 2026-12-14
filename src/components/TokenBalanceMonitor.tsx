import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw, Layers, Calendar, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { BangunWebAccountBalance } from '../types';
import { authFetch } from '../utils/authSession';

const BALANCE_COLLAPSED_STORAGE_KEY = 'cerdas_cermat_balance_collapsed_v1';

interface TokenBalanceMonitorProps {
  variant?: 'default' | 'sidebar';
}

function formatTokenNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

function formatLastUpdated(isoString?: string): string {
  if (!isoString) return 'Belum diperbarui';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Belum diperbarui';
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const TokenBalanceMonitor: React.FC<TokenBalanceMonitorProps> = ({ variant = 'default' }) => {
  const [balance, setBalance] = useState<BangunWebAccountBalance | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(BALANCE_COLLAPSED_STORAGE_KEY);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const activeFetchIdRef = useRef<number>(0);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(BALANCE_COLLAPSED_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const fetchBalance = useCallback(async () => {
    const fetchId = ++activeFetchIdRef.current;
    setIsRefreshing(true);
    setClientError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);

    try {
      const response = await authFetch('/api/bangunweb/balance', {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });

      const json = await response.json().catch(() => null);
      if (fetchId !== activeFetchIdRef.current) return;

      if (json?.data) {
        setBalance(json.data as BangunWebAccountBalance);
        if (!json.success || !json.data.available) {
          setClientError(json.error || json.data.error || 'Informasi saldo tidak tersedia melalui API.');
        }
      } else {
        setBalance({
          success: false,
          available: false,
          provider: 'BangunWeb Router',
          endpoint: '/v1/account',
          connectionStatus: response.status === 504 ? 'TIMEOUT' : 'UNAVAILABLE',
          statusLabel: response.status === 504 ? 'Timeout' : 'Tidak tersedia melalui API',
          tokensRemaining: null,
          keyLimit: null,
          keyTokensUsed: null,
          last7DaysRequests: null,
          last7DaysBilledTokens: null,
          unit: 'token',
          fetchedAt: new Date().toISOString(),
          latencyMs: 0,
          httpStatus: response.status,
          error: json?.error || 'Tidak tersedia melalui API',
        });
        setClientError(json?.error || 'Tidak tersedia melalui API');
      }
    } catch (err: any) {
      if (fetchId !== activeFetchIdRef.current) return;
      const isAbort = err?.name === 'AbortError';
      const fallbackMsg = isAbort
        ? 'Request cek saldo timeout sebelum selesai.'
        : 'Gagal menghubungi endpoint saldo backend.';
      setBalance({
        success: false,
        available: false,
        provider: 'BangunWeb Router',
        endpoint: '/v1/account',
        connectionStatus: isAbort ? 'TIMEOUT' : 'PROVIDER_ERROR',
        statusLabel: isAbort ? 'Timeout' : 'Gagal Terhubung',
        tokensRemaining: null,
        keyLimit: null,
        keyTokensUsed: null,
        last7DaysRequests: null,
        last7DaysBilledTokens: null,
        unit: 'token',
        fetchedAt: new Date().toISOString(),
        latencyMs: 0,
        isTimeout: isAbort,
        error: fallbackMsg,
      });
      setClientError(fallbackMsg);
    } finally {
      window.clearTimeout(timeoutId);
      if (fetchId === activeFetchIdRef.current) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  const isConnected = Boolean(balance?.available && balance?.connectionStatus === 'CONNECTED');
  const isAuthOrForbidden =
    balance?.connectionStatus === 'AUTH_ERROR' || balance?.connectionStatus === 'FORBIDDEN';
  const isWarning =
    balance?.connectionStatus === 'RATE_LIMIT' || balance?.connectionStatus === 'TIMEOUT';

  const statusDotColor = isConnected
    ? 'bg-[#10A37F]'
    : isWarning
    ? 'bg-amber-400'
    : isAuthOrForbidden
    ? 'bg-rose-400'
    : 'bg-[#8E8E8E]';

  const statusLabelColor = isConnected
    ? 'text-[#10A37F]'
    : isWarning
    ? 'text-amber-300'
    : isAuthOrForbidden
    ? 'text-rose-300'
    : 'text-[#8E8E8E]';

  const hasRemaining = Boolean(balance?.available && balance.tokensRemaining !== null);
  const remainingValue = hasRemaining ? formatTokenNumber(balance!.tokensRemaining!) : null;
  const usedValue =
    balance?.available && balance.keyTokensUsed !== null
      ? formatTokenNumber(balance.keyTokensUsed)
      : null;
  const limitValue =
    balance?.available && balance.keyLimit !== null
      ? formatTokenNumber(balance.keyLimit)
      : null;

  if (variant === 'sidebar') {
    return (
      <section
        id="token-balance-monitor"
        aria-label="Token Balance Monitor Akun BangunWeb Router"
        className="rounded-xl bg-[#212121] border border-white/[0.08] px-3 py-2.5 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 text-[11px]">
            <Layers className="w-3.5 h-3.5 text-[#B4B4B4] shrink-0" />
            <span className="font-medium text-[#ECECEC] truncate">Saldo Token</span>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDotColor}`} />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              id="btn-refresh-balance"
              type="button"
              disabled={isRefreshing}
              onClick={fetchBalance}
              className="p-1 rounded-md text-[#8E8E8E] hover:text-[#ECECEC] hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
              title="Perbarui saldo token"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              id="btn-toggle-balance-details"
              type="button"
              onClick={toggleCollapsed}
              className="p-1 rounded-md text-[#8E8E8E] hover:text-[#ECECEC] hover:bg-white/[0.06] transition-colors cursor-pointer"
              title={isCollapsed ? 'Lihat detail token' : 'Ringkas'}
            >
              {isCollapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            </button>
          </div>
        </div>

        <div className="flex items-baseline justify-between gap-2 text-xs">
          {hasRemaining ? (
            <span id="balance-tokens-remaining" className="font-mono font-semibold text-[#ECECEC] tabular-nums truncate">
              {remainingValue} <span className="text-[11px] font-sans font-normal text-[#8E8E8E]">tersisa</span>
            </span>
          ) : (
            <span id="balance-tokens-remaining" className="text-[11px] text-[#8E8E8E] truncate">
              {isRefreshing && !balance ? 'Memeriksa...' : 'Tidak tersedia'}
            </span>
          )}
          <span id="balance-connection-status" className={`text-[10px] font-medium shrink-0 ${statusLabelColor}`}>
            {isRefreshing && !balance ? '...' : balance?.statusLabel || 'Offline'}
          </span>
        </div>

        {!isCollapsed && (
          <div className="pt-2 border-t border-white/[0.07] space-y-1 text-[11px] text-[#8E8E8E] tabular-nums">
            <div id="balance-tokens-used" className="flex items-center justify-between gap-2">
              <span>Terpakai</span>
              <span className="text-[#ECECEC] font-mono">{usedValue ?? '—'}</span>
            </div>
            <div id="balance-initial-credit" className="flex items-center justify-between gap-2">
              <span>7 hari</span>
              <span className="text-[#ECECEC] font-mono">
                {limitValue !== null
                  ? limitValue
                  : balance?.available && balance.last7DaysBilledTokens !== null
                  ? formatTokenNumber(balance.last7DaysBilledTokens)
                  : '—'}
              </span>
            </div>
            <div id="balance-last-updated" className="flex items-center justify-between gap-2">
              <span>Update</span>
              <span className="text-[#B4B4B4] truncate">{formatLastUpdated(balance?.fetchedAt)}</span>
            </div>
            {clientError && (
              <div id="balance-error-notice" className="pt-1 text-[10px] text-rose-300 leading-snug">
                {clientError}
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      id="token-balance-monitor"
      aria-label="Token Balance Monitor Akun BangunWeb Router"
      className="rounded-2xl bg-[#2A2A2A] border border-white/[0.08] px-5 sm:px-6 py-3.5 space-y-3"
    >
      {isCollapsed ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs min-w-0">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#ECECEC]">
              <Layers className="w-3.5 h-3.5 text-[#B4B4B4] shrink-0" />
              <span>Token Balance</span>
            </span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span id="balance-connection-status" className={`inline-flex items-center gap-1.5 font-medium ${statusLabelColor}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusDotColor}`} />
              <span>{isRefreshing && !balance ? 'Memeriksa...' : balance?.statusLabel || 'Belum diperiksa'}</span>
            </span>
            {hasRemaining && (
              <>
                <span aria-hidden="true" className="text-white/20">·</span>
                <span id="balance-tokens-remaining" className="font-mono font-bold text-[#ECECEC] tabular-nums">
                  {remainingValue} tersisa
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              id="btn-refresh-balance"
              type="button"
              disabled={isRefreshing}
              onClick={fetchBalance}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#212121] hover:bg-[#343434] border border-white/[0.08] text-xs font-medium text-[#ECECEC] transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              id="btn-toggle-balance-details"
              type="button"
              onClick={toggleCollapsed}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-transparent hover:bg-[#343434] border border-white/[0.08] text-xs font-medium text-[#B4B4B4] hover:text-[#ECECEC] transition-colors cursor-pointer"
            >
              <span>Detail</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6 py-1">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Layers className="w-4 h-4 text-[#B4B4B4] shrink-0" />
                <h2 className="text-sm font-semibold text-[#ECECEC]">Token Balance</h2>
                <span
                  id="balance-connection-status"
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusLabelColor}`}
                >
                  <span className={`w-2 h-2 rounded-full ${statusDotColor}`} />
                  <span>
                    {isRefreshing && !balance
                      ? 'Memeriksa...'
                      : balance?.statusLabel || 'Belum diperiksa'}
                  </span>
                </span>
              </div>

              <div className="flex items-baseline gap-2 flex-wrap">
                {isRefreshing && !balance ? (
                  <div className="h-8 w-36 rounded-lg bg-[#343434] animate-pulse" />
                ) : hasRemaining ? (
                  <>
                    <span
                      id="balance-tokens-remaining"
                      className="text-2xl sm:text-3xl font-bold text-[#ECECEC] tabular-nums tracking-tight"
                    >
                      {remainingValue}
                    </span>
                    <span className="text-sm text-[#8E8E8E]">token tersisa</span>
                  </>
                ) : (
                  <span
                    id="balance-tokens-remaining"
                    className="text-base sm:text-lg font-semibold text-[#8E8E8E]"
                  >
                    Tidak tersedia melalui API
                  </span>
                )}
              </div>
            </div>

            <div className="lg:border-l lg:border-white/[0.08] lg:pl-6 space-y-1 text-sm tabular-nums">
              <div id="balance-tokens-used" className="text-[#ECECEC] font-semibold">
                {usedValue !== null ? (
                  <>
                    {usedValue} <span className="font-normal text-[#8E8E8E]">terpakai</span>
                  </>
                ) : (
                  <span className="font-normal text-[#8E8E8E]">Penggunaan tidak tersedia</span>
                )}
              </div>
              <div id="balance-initial-credit" className="text-xs text-[#8E8E8E]">
                {limitValue !== null
                  ? `dari total ${limitValue} token`
                  : balance?.available &&
                    balance.last7DaysBilledTokens !== null &&
                    balance.last7DaysRequests !== null
                  ? `7 hari terakhir: ${formatTokenNumber(balance.last7DaysBilledTokens)} token (${formatTokenNumber(
                      balance.last7DaysRequests
                    )} req)`
                  : 'Total kredit tidak tersedia melalui API'}
              </div>
            </div>

            <div className="lg:border-l lg:border-white/[0.08] lg:pl-6 flex items-start gap-2.5 text-xs">
              <Calendar className="w-4 h-4 text-[#B4B4B4] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="text-[#8E8E8E]">Terakhir diperbarui:</div>
                <div id="balance-last-updated" className="text-sm font-medium text-[#ECECEC] tabular-nums">
                  {formatLastUpdated(balance?.fetchedAt)}
                </div>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              <button
                id="btn-refresh-balance"
                type="button"
                disabled={isRefreshing}
                onClick={fetchBalance}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#212121] hover:bg-[#343434] border border-white/[0.10] text-xs sm:text-sm font-medium text-[#ECECEC] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 text-[#ECECEC] ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Memuat...' : 'Refresh'}</span>
              </button>
              <button
                id="btn-toggle-balance-details"
                type="button"
                onClick={toggleCollapsed}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-transparent hover:bg-[#343434] border border-white/[0.08] text-xs font-medium text-[#B4B4B4] hover:text-[#ECECEC] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Ringkas</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {clientError && (
            <div
              id="balance-error-notice"
              className="px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 flex items-center gap-2"
            >
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>{clientError}</span>
            </div>
          )}
        </>
      )}
    </section>
  );
};
