import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SKYBO_SETTINGS, SkyboSettings, SpeechSpeed, VoicePreset } from '../types/skybo';

const SETTINGS_STORAGE_KEY = 'skybo_settings_v2';

const VOICE_PITCH: Record<VoicePreset, number> = {
  buttery: 0.96,
  airy: 1.12,
  mellow: 0.88,
  glassy: 1.08,
  rounded: 1.0,
};

const SPEED_RATE: Record<SpeechSpeed, number> = {
  slow: 0.88,
  normal: 1.0,
  fast: 1.18,
};

export function useSkyboSettings() {
  const [settings, setSettings] = useState<SkyboSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<SkyboSettings>;
        const validChatTheme =
          parsed.chatTheme === 'sky-blue' ||
          parsed.chatTheme === 'ocean' ||
          parsed.chatTheme === 'minimal'
            ? parsed.chatTheme
            : DEFAULT_SKYBO_SETTINGS.chatTheme;
        return {
          ...DEFAULT_SKYBO_SETTINGS,
          ...parsed,
          chatTheme: validChatTheme,
        };
      }
    } catch {
      // Ignore invalid settings storage
    }
    return DEFAULT_SKYBO_SETTINGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage error
    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    const applyColorMode = () => {
      const prefersDark =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        settings.colorMode === 'dark' || (settings.colorMode === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyColorMode();

    if (settings.colorMode === 'system' && typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      mql.addEventListener('change', applyColorMode);
      return () => mql.removeEventListener('change', applyColorMode);
    }
    return undefined;
  }, [settings.colorMode]);

  const updateSettings = useCallback((patch: Partial<SkyboSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SKYBO_SETTINGS);
  }, []);

  const triggerHaptic = useCallback(() => {
    if (!settings.hapticFeedback) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(8);
    }
  }, [settings.hapticFeedback]);

  const speakText = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/```[\s\S]*?```/g, 'Code block omitted.').slice(0, 1200);
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = settings.voiceLanguage || 'en-IN';
      utterance.rate = SPEED_RATE[settings.speechSpeed] ?? 1.0;
      utterance.pitch = VOICE_PITCH[settings.voicePreset] ?? 1.0;
      window.speechSynthesis.speak(utterance);
      return true;
    },
    [settings.speechSpeed, settings.voiceLanguage, settings.voicePreset]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  return {
    settings,
    updateSettings,
    resetSettings,
    triggerHaptic,
    speakText,
    stopSpeaking,
  };
}
