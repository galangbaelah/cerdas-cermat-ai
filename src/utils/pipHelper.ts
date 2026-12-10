/**
 * Document Picture-in-Picture Helper
 * Opens a real Always-on-Top floating window (Chrome/Edge 116+) that stays visible
 * above Discord Desktop/Web, with full Tailwind stylesheet synchronization.
 */

export type PipOpenResult =
  | {
      ok: true;
      window: Window;
      container: HTMLElement;
    }
  | {
      ok: false;
      reason: 'unsupported' | 'iframe_blocked' | 'denied';
      message: string;
    };

export function isInsideIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function isDocumentPipSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const pip = (window as unknown as { documentPictureInPicture?: { requestWindow?: unknown } })
    .documentPictureInPicture;
  return Boolean(pip && typeof pip.requestWindow === 'function');
}

function syncStylesToPipWindow(pipWin: Window) {
  pipWin.document.title = 'Mode Mini — CERDAS CERMAT AI';
  pipWin.document.documentElement.className = document.documentElement.className || 'dark';
  pipWin.document.body.className = 'bg-[#080B10] text-[#F5F7FA] antialiased m-0 p-0 overflow-x-hidden';

  const baseHref = window.location.href;

  // Clone <link rel="stylesheet"> and <style> elements
  const styleNodes = document.querySelectorAll('link[rel="stylesheet"], style');
  styleNodes.forEach((node) => {
    if (node.tagName === 'LINK') {
      const link = node as HTMLLinkElement;
      const cloned = pipWin.document.createElement('link');
      cloned.rel = 'stylesheet';
      const rawHref = link.getAttribute('href');
      if (rawHref) {
        try {
          cloned.href = new URL(rawHref, baseHref).href;
        } catch {
          cloned.href = link.href;
        }
        pipWin.document.head.appendChild(cloned);
      }
      return;
    }
    pipWin.document.head.appendChild(node.cloneNode(true));
  });

  // Fallback for dynamic/constructed stylesheets
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      if (sheet.href) {
        const exists = Array.from(pipWin.document.querySelectorAll('link[rel="stylesheet"]')).some(
          (el) => (el as HTMLLinkElement).href === sheet.href
        );
        if (!exists) {
          const link = pipWin.document.createElement('link');
          link.rel = 'stylesheet';
          link.href = sheet.href;
          pipWin.document.head.appendChild(link);
        }
      } else if (
        sheet.cssRules &&
        sheet.ownerNode &&
        !(sheet.ownerNode as HTMLElement).textContent?.trim()
      ) {
        const cssText = Array.from(sheet.cssRules)
          .map((r) => r.cssText)
          .join('\n');
        if (cssText) {
          const styleEl = pipWin.document.createElement('style');
          styleEl.textContent = cssText;
          pipWin.document.head.appendChild(styleEl);
        }
      }
    } catch {
      // Ignore cross-origin stylesheet rules (e.g. external fonts)
    }
  }
}

export async function openDocumentPipWindow(options?: {
  width?: number;
  height?: number;
}): Promise<PipOpenResult> {
  if (!isDocumentPipSupported()) {
    return {
      ok: false,
      reason: 'unsupported',
      message:
        'Browser ini belum mendukung Pop-out Always-on-Top (gunakan Chrome/Edge desktop). Dialihkan ke Pop-up Mengambang.',
    };
  }

  const pip = (
    window as unknown as {
      documentPictureInPicture: {
        window?: Window | null;
        requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
      };
    }
  ).documentPictureInPicture;

  try {
    // Reuse existing PiP window if already open
    const existingWin = pip.window;
    if (existingWin && !existingWin.closed) {
      const existingRoot = existingWin.document.getElementById('pip-mini-root');
      if (existingRoot) {
        existingWin.focus();
        return { ok: true, window: existingWin, container: existingRoot };
      }
    }

    const pipWin = await pip.requestWindow({
      width: options?.width ?? 420,
      height: options?.height ?? 620,
    });

    syncStylesToPipWindow(pipWin);

    const container = pipWin.document.createElement('div');
    container.id = 'pip-mini-root';
    container.className = 'min-h-screen bg-[#080B10] text-[#F5F7FA]';
    pipWin.document.body.innerHTML = '';
    pipWin.document.body.appendChild(container);

    return { ok: true, window: pipWin, container };
  } catch (err: any) {
    const inFrame = isInsideIframe();
    const errMsg = String(err?.message || err || '');
    if (inFrame || /nested|frame|top-level|disallowed/i.test(errMsg)) {
      return {
        ok: false,
        reason: 'iframe_blocked',
        message:
          'Pop-out di atas aplikasi lain diblokir karena app sedang dibuka di dalam frame preview. Buka di tab baru Chrome/Edge agar bisa Pop-out di atas Discord.',
      };
    }
    return {
      ok: false,
      reason: 'denied',
      message:
        'Izin jendela Pop-out ditolak atau diblokir browser. Menampilkan Pop-up Mengambang di layar ini.',
    };
  }
}
