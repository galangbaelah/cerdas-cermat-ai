import React from 'react';

export type AppThemeId = 'obsidian' | 'kertas' | 'arang' | 'grafit';

export interface AppThemeOption {
  id: AppThemeId;
  label: string;
  shortLabel: string;
  swatchBg: string;
  swatchAccent: string;
  isLight: boolean;
}

export const THEME_STORAGE_KEY = 'cerdas_cermat_theme_v1';

export const APP_THEMES: AppThemeOption[] = [
  {
    id: 'obsidian',
    label: 'Obsidian Amber',
    shortLabel: 'Obsidian',
    swatchBg: '#0D1015',
    swatchAccent: '#F0B429',
    isLight: false,
  },
  {
    id: 'kertas',
    label: 'Kertas Kobalt',
    shortLabel: 'Kertas',
    swatchBg: '#F4F6F9',
    swatchAccent: '#1D4ED8',
    isLight: true,
  },
];

export function getSavedTheme(): AppThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'obsidian' || raw === 'kertas') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'obsidian';
}

export function applyThemeToDocument(theme: AppThemeId): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.classList.toggle('dark', theme !== 'kertas');

  const meta = document.querySelector('meta[name="theme-color"]');
  const found = APP_THEMES.find((t) => t.id === theme);
  if (meta && found) {
    meta.setAttribute('content', found.swatchBg);
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Logo Opsi 03 — Panggung Tengah ([ ■ ])
 * Dua kurung bingkai presisi mengunci satu blok jawaban di tengah.
 * Menggunakan token semantik agar otomatis selaras di keempat tema.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 28, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 block ${className}`}
  >
    <path
      d="M22 10H10V54H22"
      stroke="var(--text-strong)"
      strokeWidth="7"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
    <path
      d="M42 10H54V54H42"
      stroke="var(--text-strong)"
      strokeWidth="7"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
    <path d="M36 13 20 36h10l-3 15 17-24H33l3-14Z" fill="var(--accent)" />
  </svg>
);

interface BrandLockupProps {
  markSize?: number;
  compact?: boolean;
}

export const BrandLockup: React.FC<BrandLockupProps> = ({ markSize = 64, compact = false }) => (
  <div className="flex flex-col items-center text-center gap-3 select-none">
    <BrandMark size={markSize} />
    <div className="inline-flex items-center gap-2">
      <span
        className={`${
          compact ? 'text-lg' : 'text-xl sm:text-2xl'
        } font-extrabold tracking-[0.05em] text-[var(--text-strong)]`}
      >
        CERDAS CERMAT
      </span>
      <span className="font-mono text-xs font-extrabold tracking-wider px-2 py-0.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)]">
        AI
      </span>
    </div>
  </div>
);
