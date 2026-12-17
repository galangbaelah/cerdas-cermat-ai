import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, Check, Copy, RotateCcw, Zap } from 'lucide-react';
import { APP_VERSION } from '../constants/appVersion';
import { buildErrorChatReport } from '../utils/chatDiagnosticReport';
import { safeCopyToClipboard } from '../utils/clipboardOutput';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  errorStack: string;
  copied: boolean;
}

interface ReactClassBase<P, S> {
  readonly props: Readonly<P>;
  state: S;
  setState(
    partial: Partial<S> | ((prevState: Readonly<S>) => Partial<S> | null) | null
  ): void;
}

const BaseErrorBoundary = Component as unknown as {
  new <P, S>(props: P): ReactClassBase<P, S>;
};

export class AppErrorBoundary extends BaseErrorBoundary<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      errorStack: '',
      copied: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan tak terduga pada antarmuka.',
      errorStack: error?.stack || '',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[AppErrorBoundary]', error, errorInfo);
    const componentStack = errorInfo?.componentStack || '';
    if (componentStack && !this.state.errorStack.includes(componentStack)) {
      this.setState((prev) => ({
        errorStack: [prev.errorStack, componentStack].filter(Boolean).join('\n'),
      }));
    }
  }

  handleCopyErrorToChat = async () => {
    const report = buildErrorChatReport({
      kind: 'UI_CRASH',
      errorMessage: this.state.errorMessage,
      stack: this.state.errorStack,
    });
    const ok = await safeCopyToClipboard(report);
    if (ok) {
      this.setState({ copied: true });
      window.setTimeout(() => {
        this.setState({ copied: false });
      }, 2500);
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4 font-sans antialiased">
        <div className="w-full max-w-[520px] rounded-2xl bg-[var(--surface)] border border-rose-500/35 shadow-[0_20px_48px_rgba(0,0,0,0.45)] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-[var(--accent-text)] uppercase">
              <Zap className="w-4 h-4 fill-current" />
              <span>CERDAS CERMAT AI · {APP_VERSION}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/35 text-xs font-semibold text-rose-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>CRASH UI</span>
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-strong)] tracking-tight">
              Terjadi Gangguan Tampilan
            </h1>
            <p className="text-xs sm:text-sm text-[var(--muted-2)] leading-relaxed">
              Klik tombol di bawah untuk menyalin detail error otomatis lalu tempel (Ctrl+V) ke
              chat agar langsung bisa diperbaiki.
            </p>
          </div>

          <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3.5 text-xs font-mono text-rose-200 break-words max-h-36 overflow-y-auto">
            {this.state.errorMessage || 'Unknown rendering error'}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              id="btn-crash-copy-report"
              type="button"
              onClick={this.handleCopyErrorToChat}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {this.state.copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Tersalin! Paste ke Chat</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Salin Error ke Chat</span>
                </>
              )}
            </button>

            <button
              id="btn-crash-reset"
              type="button"
              onClick={this.handleReload}
              className="min-h-[44px] px-4 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--text)] font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[var(--muted-2)]" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
