import { recordHandledCatch } from "../../shared/catchTelemetry";
import { useRef, useState } from 'react';
import { AppThemeId, applyThemeToDocument, getSavedTheme } from '../components/BrandMark';
import { stopSpeaking } from '../utils/audioAlerts';
import type { DiscordCopyFormat } from '../utils/clipboardOutput';

export const AUTO_COPY_STORAGE_KEY = 'cerdas_cermat_auto_copy_v1';
export const AUTO_PASTE_STORAGE_KEY = 'cerdas_cermat_auto_paste_v1';
export const AUTO_VERIFY_STORAGE_KEY = 'cerdas_cermat_auto_verify_v2';
export const AUTO_SPEAK_STORAGE_KEY = 'cerdas_cermat_auto_speak_v1';
export const AUTO_FOCUS_CLIPBOARD_STORAGE_KEY = 'cerdas_cermat_auto_focus_clipboard_v1';
export const DISCORD_COPY_FORMAT_STORAGE_KEY = 'cerdas_cermat_copy_format_v1';
export const DUEL_MODE_STORAGE_KEY = 'cerdas_cermat_duel_mode_v2';
export const FAST_ANSWER_ONLY_STORAGE_KEY = 'cerdas_cermat_fast_answer_only_v1';

function readBoolPref(key: string, defaultValue: boolean): boolean {
  try {
    const saved = localStorage.getItem(key);
    return saved !== null ? saved === 'true' : defaultValue;
  } catch {
    return defaultValue;
  }
}

function writeBoolPref(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch (err) { recordHandledCatch("src.hooks.useQuizPreferences.1", err); }
}

/**
 * Verify DeepSeek adalah alat uji: hanya aktif lewat ?verify=1. Tanpa itu pilihan lama yang
 * tersimpan diabaikan, supaya tidak terus menyala tanpa tombol untuk mematikannya.
 */
export function isVerifyToolEnabled(search: string): boolean {
  return new URLSearchParams(search).get('verify') === '1';
}

export function useQuizPreferences(isLoading: boolean) {
  const [theme, setTheme] = useState<AppThemeId>(() => getSavedTheme());
  const handleSelectTheme = (nextTheme: AppThemeId) => {
    setTheme(nextTheme);
    applyThemeToDocument(nextTheme);
  };

  const [autoCopy, setAutoCopy] = useState<boolean>(() => readBoolPref(AUTO_COPY_STORAGE_KEY, true));
  const [autoSubmitOnPaste, setAutoSubmitOnPaste] = useState<boolean>(() => readBoolPref(AUTO_PASTE_STORAGE_KEY, true));
  const [verifyToolEnabled] = useState(() => isVerifyToolEnabled(window.location.search));
  const [autoVerifyDeepSeek, setAutoVerifyDeepSeek] = useState<boolean>(
    () => verifyToolEnabled && readBoolPref(AUTO_VERIFY_STORAGE_KEY, false)
  );
  const [duelMode, setDuelMode] = useState<boolean>(() => readBoolPref(DUEL_MODE_STORAGE_KEY, false));
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => readBoolPref(AUTO_SPEAK_STORAGE_KEY, false));
  const [autoFocusClipboard, setAutoFocusClipboard] = useState<boolean>(() => readBoolPref(AUTO_FOCUS_CLIPBOARD_STORAGE_KEY, false));
  const [fastAnswerOnly, setFastAnswerOnly] = useState<boolean>(() => readBoolPref(FAST_ANSWER_ONLY_STORAGE_KEY, true));

  const [discordCopyFormat, setDiscordCopyFormat] = useState<DiscordCopyFormat>(() => {
    try {
      const saved = localStorage.getItem(DISCORD_COPY_FORMAT_STORAGE_KEY);
      if (saved === 'UPPERCASE' || saved === 'LETTER_ONLY' || saved === 'CLEAN_NUMBER' || saved === 'NORMAL') {
        return saved;
      }
      return 'NORMAL';
    } catch {
      return 'NORMAL';
    }
  });
  const discordCopyFormatRef = useRef<DiscordCopyFormat>(discordCopyFormat);
  discordCopyFormatRef.current = discordCopyFormat;

  const [deepSeekOnlyMode, setDeepSeekOnlyMode] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('mode') === 'deepseek-only' || params.get('deepseekOnly') === '1';
    } catch {
      return false;
    }
  });

  const handleToggleAutoCopy = () => {
    setAutoCopy((prev) => {
      const next = !prev;
      writeBoolPref(AUTO_COPY_STORAGE_KEY, next);
      return next;
    });
  };

  const handleToggleAutoSubmitOnPaste = () => {
    setAutoSubmitOnPaste((prev) => {
      const next = !prev;
      writeBoolPref(AUTO_PASTE_STORAGE_KEY, next);
      return next;
    });
  };

  const handleToggleAutoVerifyDeepSeek = () => {
    setAutoVerifyDeepSeek((prev) => {
      const next = !prev;
      writeBoolPref(AUTO_VERIFY_STORAGE_KEY, next);
      return next;
    });
  };

  const handleToggleDuelMode = () => {
    if (isLoading) return;
    setDuelMode((prev) => {
      const next = !prev;
      writeBoolPref(DUEL_MODE_STORAGE_KEY, next);
      return next;
    });
  };

  const handleToggleAutoSpeak = () => {
    setAutoSpeak((prev) => {
      const next = !prev;
      if (!next) stopSpeaking();
      writeBoolPref(AUTO_SPEAK_STORAGE_KEY, next);
      return next;
    });
  };

  const handleToggleFastAnswerOnly = () => {
    setFastAnswerOnly((prev) => {
      const next = !prev;
      writeBoolPref(FAST_ANSWER_ONLY_STORAGE_KEY, next);
      return next;
    });
  };

  const handleSelectDiscordCopyFormat = (nextFormat: DiscordCopyFormat) => {
    setDiscordCopyFormat(nextFormat);
    try {
      localStorage.setItem(DISCORD_COPY_FORMAT_STORAGE_KEY, nextFormat);
    } catch (err) { recordHandledCatch("src.hooks.useQuizPreferences.2", err); }
  };

  const handleCycleDiscordCopyFormat = () => {
    const order: DiscordCopyFormat[] = ['NORMAL', 'UPPERCASE', 'LETTER_ONLY', 'CLEAN_NUMBER'];
    const idx = order.indexOf(discordCopyFormatRef.current);
    handleSelectDiscordCopyFormat(order[(idx + 1) % order.length]);
  };

  return {
    theme,
    handleSelectTheme,
    autoCopy,
    setAutoCopy,
    handleToggleAutoCopy,
    autoSubmitOnPaste,
    setAutoSubmitOnPaste,
    handleToggleAutoSubmitOnPaste,
    autoVerifyDeepSeek,
    handleToggleAutoVerifyDeepSeek: verifyToolEnabled ? handleToggleAutoVerifyDeepSeek : undefined,
    duelMode,
    handleToggleDuelMode,
    autoSpeak,
    handleToggleAutoSpeak,
    autoFocusClipboard,
    setAutoFocusClipboard,
    fastAnswerOnly,
    handleToggleFastAnswerOnly,
    discordCopyFormat,
    discordCopyFormatRef,
    handleSelectDiscordCopyFormat,
    handleCycleDiscordCopyFormat,
    deepSeekOnlyMode,
    setDeepSeekOnlyMode,
  };
}
