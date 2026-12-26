import { recordHandledCatch } from "../../shared/catchTelemetry";
import { useEffect, useRef, useState } from 'react';
import type { MiniModeVariant, PipNoticeInfo } from '../components/MiniSplitMode';
import { openDocumentPipWindow } from '../utils/pipHelper';

const MINI_MODE_STORAGE_KEY = 'cerdas_cermat_mini_mode_v1';
const MINI_VARIANT_STORAGE_KEY = 'cerdas_cermat_mini_variant_v1';

export function useMiniPipMode() {
  const [miniMode, setMiniMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MINI_MODE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [miniVariant, setMiniVariant] = useState<'floating' | 'split'>(() => {
    try {
      return localStorage.getItem(MINI_VARIANT_STORAGE_KEY) === 'split' ? 'split' : 'floating';
    } catch {
      return 'floating';
    }
  });
  const [pipState, setPipState] = useState<{ win: Window; container: HTMLElement } | null>(null);
  const [pipNotice, setPipNotice] = useState<PipNoticeInfo | null>(null);
  const pipStateRef = useRef<{ win: Window; container: HTMLElement } | null>(null);
  pipStateRef.current = pipState;

  const getPreferredClipboardDoc = (): Document => {
    const pipWin = pipStateRef.current?.win;
    if (pipWin && !pipWin.closed && pipWin.document?.hasFocus()) {
      return pipWin.document;
    }
    return document;
  };

  const closePipWindow = () => {
    const currentPip = pipStateRef.current;
    if (currentPip && !currentPip.win.closed) {
      try {
        currentPip.win.close();
      } catch (err) { recordHandledCatch("src.hooks.useMiniPipMode.1", err); }
    }
    setPipState(null);
  };

  useEffect(() => {
    return () => {
      const currentPip = pipStateRef.current;
      if (currentPip && !currentPip.win.closed) {
        try {
          currentPip.win.close();
        } catch (err) { recordHandledCatch("src.hooks.useMiniPipMode.2", err); }
      }
    };
  }, []);

  const persistMiniMode = (active: boolean) => {
    setMiniMode(active);
    try {
      localStorage.setItem(MINI_MODE_STORAGE_KEY, String(active));
    } catch (err) { recordHandledCatch("src.hooks.useMiniPipMode.3", err); }
  };

  const handleRequestPip = async () => {
    const res = await openDocumentPipWindow({ width: 420, height: 620 });
    if (res.ok && 'window' in res) {
      setPipNotice(null);
      setPipState({ win: res.window, container: res.container });
      persistMiniMode(true);
      res.window.addEventListener('pagehide', () => setPipState(null), { once: true });
      return;
    }

    if ('reason' in res) {
      setPipState(null);
      setMiniVariant('floating');
      try {
        localStorage.setItem(MINI_VARIANT_STORAGE_KEY, 'floating');
      } catch (err) { recordHandledCatch("src.hooks.useMiniPipMode.4", err); }
      persistMiniMode(true);
      setPipNotice({ reason: res.reason, message: res.message });
    }
  };

  const handleSwitchMiniVariant = (nextVariant: 'floating' | 'split') => {
    if (pipStateRef.current) {
      closePipWindow();
    }
    setPipNotice(null);
    setMiniVariant(nextVariant);
    persistMiniMode(true);
    try {
      localStorage.setItem(MINI_VARIANT_STORAGE_KEY, nextVariant);
    } catch (err) { recordHandledCatch("src.hooks.useMiniPipMode.5", err); }
  };

  const handleToggleMiniMode = () => {
    if (miniMode) {
      closePipWindow();
      setPipNotice(null);
      persistMiniMode(false);
      return;
    }
    void handleRequestPip();
  };

  const activeMiniVariant: MiniModeVariant =
    miniMode && pipState && !pipState.win.closed ? 'pip' : miniVariant;

  return {
    miniMode,
    miniVariant,
    activeMiniVariant,
    pipState,
    setPipState,
    pipStateRef,
    pipNotice,
    setPipNotice,
    getPreferredClipboardDoc,
    closePipWindow,
    handleRequestPip,
    handleSwitchMiniVariant,
    handleToggleMiniMode,
  };
}
