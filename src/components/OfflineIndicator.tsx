import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      id="offline-indicator"
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-[var(--surface-2)] border border-[var(--gold)]/45 px-3.5 py-2 text-xs font-medium text-[var(--gold)] shadow-lg shadow-black/40"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Mode Offline — riwayat &amp; solver lokal tetap aktif.</span>
    </div>
  );
};
