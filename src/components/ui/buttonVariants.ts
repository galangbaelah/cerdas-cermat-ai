import { cva, type VariantProps } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]',
  {
    variants: {
      variant: {
        primary: 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)]',
        secondary:
          'bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text-strong)] border border-[var(--border)]',
        ghost:
          'bg-transparent hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text-strong)] border border-transparent',
        danger:
          'bg-rose-500/15 hover:bg-rose-500/25 text-[var(--danger)] border border-rose-500/35',
      },
      size: {
        sm: 'px-2.5 text-xs',
        md: 'px-3.5 text-xs sm:text-sm',
        icon: 'min-w-[44px] px-0',
      },
    },
    defaultVariants: {
      variant: 'secondary',
      size: 'sm',
    },
  }
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;
