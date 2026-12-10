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
      <div className="min-h-screen bg-[#080B10] text-[#F5F7FA] flex items-center justify-center p-4 font-sans antialiased">
        <div className="w-full max-w-[520px] rounded-[24px] bg-[#111720] border border-rose-500/35 shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-[#00D5F2] uppercase">
              <Zap className="w-4 h-4 fill-[#00D5F2]" />
              <span>CERDAS CERMAT AI · {APP_VERSION}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/35 text-[11px] font-semibold text-rose-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>CRASH UI</span>
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#F5F7FA] tracking-tight">
              Terjadi Gangguan Tampilan
            </h1>
            <p className="text-xs sm:text-sm text-[#929CAA] leading-relaxed">
              Klik tombol di bawah untuk menyalin detail error otomatis lalu tempel (Ctrl+V) ke
              chat agar langsung bisa diperbaiki.
            </p>
          </div>

          <div className="rounded-xl bg-[#0B0F16] border border-white/[0.08] p-3.5 text-xs font-mono text-rose-200 break-words max-h-36 overflow-y-auto">
            {this.state.errorMessage || 'Unknown rendering error'}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              id="btn-crash-copy-report"
              type="button"
              onClick={this.handleCopyErrorToChat}
              className="flex-1 h-11 px-4 rounded-xl bg-[#00D5F2] hover:bg-[#22E0FB] text-[#080B10] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
              className="h-11 px-4 rounded-xl bg-[#161D27] hover:bg-[#1D2633] border border-white/[0.1] text-[#F5F7FA] font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#929CAA]" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
