import React, { useState, useEffect, useRef } from 'react';
import { Lock, ShieldCheck, Eye, EyeOff, Loader2, KeyRound } from 'lucide-react';
import { APP_VERSION } from '../constants/appVersion';

interface PinLockScreenProps {
  onUnlocked: (token: string) => void;
}

interface AuthStatusResponse {
  configured: boolean;
  source: 'env' | 'claimed' | 'unconfigured';
  lockedOutMs?: number;
  setupAllowed?: boolean;
  minPinLength?: number;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({ onUnlocked }) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState(true);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [setupAllowed, setSetupAllowed] = useState(true);
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);

  const loadAuthStatus = async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const res = await fetch('/api/auth/status', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.data) {
        setStatusError('Server autentikasi sedang bersiap. Klik Coba Lagi sebentar lagi.');
        return;
      }
      const data = json.data as AuthStatusResponse;
      setIsConfigured(Boolean(data.configured));
      setSetupAllowed(data.setupAllowed !== false);
      if (typeof data.lockedOutMs === 'number' && data.lockedOutMs > 0) {
        setCooldownSec(Math.ceil(data.lockedOutMs / 1000));
      }
    } catch {
      setStatusError('Gagal terhubung ke server autentikasi. Pastikan server sudah aktif.');
    } finally {
      setStatusLoading(false);
      setTimeout(() => pinInputRef.current?.focus(), 60);
    }
  };

  useEffect(() => {
    void loadAuthStatus();
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setTimeout(() => {
      setCooldownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSec]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cooldownSec > 0) return;

    const trimmedPin = pin.trim();
    if (!isConfigured && (trimmedPin.length < 6 || trimmedPin.length > 24)) {
      setError('PIN baru harus terdiri dari 6 hingga 24 karakter.');
      return;
    }
    if (isConfigured && trimmedPin.length === 0) {
      setError('Masukkan PIN Anda.');
      return;
    }

    if (!isConfigured) {
      if (trimmedPin !== confirmPin.trim()) {
        setError('Konfirmasi PIN tidak cocok. Pastikan kedua PIN sama.');
        return;
      }
    }

    setSubmitting(true);
    setError(null);

    try {
      const endpoint = isConfigured ? '/api/auth/verify-pin' : '/api/auth/setup-pin';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: trimmedPin }),
      });

      const json = await res.json().catch(() => null);

      if (res.status === 400 && json?.errorType === 'PIN_NOT_CONFIGURED') {
        setIsConfigured(false);
        setConfirmPin('');
        setError(null);
        setNotice('PIN belum terdaftar di server ini (atau baru reset saat server restart). Silakan buat dan konfirmasi PIN Anda.');
        return;
      }

      if (res.status === 403 && json?.errorType === 'PIN_SETUP_DISABLED') {
        setSetupAllowed(false);
        setError(json?.error || 'Pembuatan PIN lewat aplikasi dimatikan di production.');
        return;
      }

      if (res.status === 409 && !isConfigured) {
        setIsConfigured(true);
        setPin('');
        setConfirmPin('');
        setNotice(null);
        setError(json?.error || 'PIN sudah dibuat sebelumnya. Silakan masukkan PIN Anda.');
        return;
      }

      if (res.status === 429 && typeof json?.retryAfterSec === 'number') {
        setCooldownSec(json.retryAfterSec);
        setError(json?.error || `Terlalu banyak percobaan salah. Tunggu ${json.retryAfterSec} detik.`);
        setPin('');
        return;
      }

      if (!res.ok || !json?.success || !json?.data?.token) {
        setError(json?.error || 'PIN tidak valid. Silakan coba lagi.');
        if (isConfigured) {
          setPin('');
        }
        return;
      }

      setPin('');
      setConfirmPin('');
      if (json.data.pinUpgradeRecommended) {
        // Legacy short PIN still works, but warn before entering the app.
        setPendingToken(json.data.token);
        setNotice(
          'PIN Anda masih kurang dari 6 karakter sehingga lebih mudah ditebak. PIN lama tetap bisa dipakai, tetapi sangat disarankan menggantinya: atur APP_ACCESS_PIN baru (minimal 6 karakter) di secret hosting.'
        );
        return;
      }
      onUnlocked(json.data.token);
    } catch {
      setError('Terjadi gangguan koneksi saat memverifikasi PIN.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-strong)] flex flex-col items-center justify-center px-4 py-8 font-sans antialiased selection:bg-[var(--accent)] selection:text-white">
      <div className="w-full max-w-[420px] rounded-3xl bg-[var(--surface)] border border-white/[0.07] p-6 sm:p-8 space-y-6">
        {/* App Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center p-2">
            <img
              src="/images/my-sugarbloom.png"
              alt="My Sugarbloom"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)]">
              {isConfigured ? (
                <Lock className="w-3.5 h-3.5" />
              ) : (
                <KeyRound className="w-3.5 h-3.5" />
              )}
              <span>Cerdas Cermat AI</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-strong)]">
              {statusLoading
                ? 'Memeriksa Keamanan...'
                : isConfigured
                ? 'Akses Pribadi Terkunci'
                : 'Buat PIN Pribadi Anda'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              {statusLoading
                ? 'Menghubungkan ke server autentikasi...'
                : pendingToken
                ? 'Login berhasil. Ada satu peringatan keamanan sebelum masuk.'
                : isConfigured
                ? 'Masukkan PIN pribadi Anda untuk membuka konsol AI dan menjawab soal.'
                : setupAllowed
                ? 'Atur PIN rahasia pertama kali agar hanya Anda yang dapat menggunakan aplikasi ini setelah dipublish.'
                : 'PIN belum terdaftar dan pembuatan PIN lewat aplikasi dimatikan di production.'}
            </p>
          </div>
        </div>

        {statusLoading ? (
          <div className="py-6 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-[var(--accent)] animate-spin" />
          </div>
        ) : statusError ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-amber-500/12 border border-amber-500/35 px-3.5 py-3 text-xs text-amber-200 leading-relaxed text-center">
              {statusError}
            </div>
            <button
              type="button"
              onClick={() => void loadAuthStatus()}
              className="w-full h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : pendingToken ? (
          <div className="space-y-4">
            {notice && (
              <div className="rounded-xl bg-amber-500/12 border border-amber-500/35 px-3.5 py-3 text-xs text-amber-200 leading-relaxed">
                {notice}
              </div>
            )}
            <button
              type="button"
              onClick={() => onUnlocked(pendingToken)}
              className="w-full h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Mengerti, Lanjut Masuk</span>
            </button>
          </div>
        ) : !isConfigured && !setupAllowed ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-amber-500/12 border border-amber-500/35 px-3.5 py-3 text-xs text-amber-200 leading-relaxed">
              {error ||
                'Demi keamanan, PIN pertama tidak bisa dibuat dari halaman ini saat aplikasi sudah dipublish. Pemilik aplikasi: atur APP_ACCESS_PIN (minimal 6 karakter) di secret hosting, atau aktifkan ALLOW_PIN_SETUP=true sementara, buat PIN, lalu matikan lagi.'}
            </div>
            <button
              type="button"
              onClick={() => void loadAuthStatus()}
              className="w-full h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {notice && (
              <div className="rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/35 px-3.5 py-2.5 text-xs text-[var(--text-2)] leading-snug">
                {notice}
              </div>
            )}
            <div className="space-y-1.5">
              <label
                htmlFor="pin-access-input"
                className="block text-xs font-medium text-[var(--muted)]"
              >
                {isConfigured ? 'PIN Akses' : 'Buat PIN Baru (minimal 6 karakter)'}
              </label>
              <div className="relative">
                <input
                  id="pin-access-input"
                  ref={pinInputRef}
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete={isConfigured ? 'current-password' : 'new-password'}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    if (error) setError(null);
                  }}
                  disabled={submitting || cooldownSec > 0}
                  placeholder="Masukkan PIN..."
                  maxLength={64}
                  className="w-full min-h-[48px] rounded-xl bg-[var(--bg)] border border-[var(--border)] focus:border-[var(--accent)] px-4 py-3 pr-12 text-base tracking-widest text-[var(--text-strong)] placeholder:text-[var(--muted)] placeholder:tracking-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--text-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer transition-colors"
                  title={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!isConfigured && (
              <div className="space-y-1.5">
                <label
                  htmlFor="pin-confirm-input"
                  className="block text-xs font-medium text-[var(--muted)]"
                >
                  Konfirmasi PIN Baru
                </label>
                <input
                  id="pin-confirm-input"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="new-password"
                  value={confirmPin}
                  onChange={(e) => {
                    setConfirmPin(e.target.value);
                    if (error) setError(null);
                  }}
                  disabled={submitting}
                  placeholder="Ulangi PIN yang sama..."
                  maxLength={64}
                  className="w-full min-h-[48px] rounded-xl bg-[var(--bg)] border border-[var(--border)] focus:border-[var(--accent)] px-4 py-3 text-base tracking-widest text-[var(--text-strong)] placeholder:text-[var(--muted)] placeholder:tracking-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
                />
              </div>
            )}

            {error && (
              <div
                id="pin-auth-error"
                className="rounded-xl bg-rose-500/12 border border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-200 leading-snug"
              >
                {error}
                {cooldownSec > 0 && (
                  <span className="block mt-1 font-mono text-xs text-rose-300">
                    Coba lagi dalam {cooldownSec} detik
                  </span>
                )}
              </div>
            )}

            <button
              id="btn-unlock-pin"
              type="submit"
              disabled={submitting || cooldownSec > 0 || pin.trim().length < (isConfigured ? 1 : 6)}
              className="w-full h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isConfigured ? 'Buka Kunci' : 'Simpan PIN & Masuk'}</span>
                </>
              )}
            </button>

            <div className="pt-3 border-t border-[var(--border)] text-xs text-[var(--muted)] text-center leading-relaxed space-y-1">
              <p>Diverifikasi di server.</p>
              <p className="font-mono text-xs text-[var(--muted)]/80">
                Cerdas Cermat AI · {APP_VERSION}
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
