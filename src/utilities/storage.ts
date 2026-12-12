import type { BestWpmRecord, ThemeId, UserSettings } from '../types';

export const STORAGE_KEYS = {
  BEST_WPM: 'syntaxx_best_wpm',
  SETTINGS: 'syntaxx_settings',
  THEME: 'syntaxx_theme',
  BACKGROUND: 'syntaxx_background',
} as const;

export const STORAGE_VERSION = 2;

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'cyberpunk',
  backgroundScene: 'kashi',
  fontFamily: 'jetbrains',
  fontSize: 38,
  caretStyle: 'line',
  particleStyle: 'neon',
  particleIntensity: 85,
  animationIntensity: 85,
  backgroundAnimation: true,
  soundEnabled: true,
  soundPack: 'mechanical',
  masterVolume: 65,
  errorSoundEnabled: true,
  ambientSoundEnabled: false,
  showLiveWpm: true,
  showLiveAccuracy: true,
  comboNotifications: true,
  keyboardLayout: 'qwerty',
  reducedMotion: false,
  performanceMode: false,
  allowBackspaceAcrossWords: true,
  showRestartShortcut: true,
};

function safeGetStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const testKey = '__syntaxx_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadBestWpm(): BestWpmRecord | null {
  const storage = safeGetStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEYS.BEST_WPM);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.wpm === 'number' &&
      Number.isFinite(parsed.wpm) &&
      parsed.wpm > 0
    ) {
      return {
        version: typeof parsed.version === 'number' ? parsed.version : STORAGE_VERSION,
        wpm: Math.round(parsed.wpm * 10) / 10,
        accuracy:
          typeof parsed.accuracy === 'number' && Number.isFinite(parsed.accuracy)
            ? Math.round(parsed.accuracy * 10) / 10
            : 100,
        mode: typeof parsed.mode === 'string' ? parsed.mode : 'Classic',
        achievedAt: typeof parsed.achievedAt === 'number' ? parsed.achievedAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveBestWpm(record: BestWpmRecord): boolean {
  const storage = safeGetStorage();
  if (!storage) return false;
  try {
    storage.setItem(
      STORAGE_KEYS.BEST_WPM,
      JSON.stringify({ ...record, version: STORAGE_VERSION })
    );
    return true;
  } catch {
    return false;
  }
}

export function clearBestWpm(): boolean {
  const storage = safeGetStorage();
  if (!storage) return false;
  try {
    storage.removeItem(STORAGE_KEYS.BEST_WPM);
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): UserSettings {
  const storage = safeGetStorage();
  if (!storage) return { ...DEFAULT_SETTINGS };
  try {
    const raw = storage.getItem(STORAGE_KEYS.SETTINGS);
    const savedTheme = storage.getItem(STORAGE_KEYS.THEME) as ThemeId | null;
    const savedBg = storage.getItem(STORAGE_KEYS.BACKGROUND);
    const base: UserSettings = { ...DEFAULT_SETTINGS };
    if (savedTheme && ['cyberpunk', 'galaxy', 'matrix', 'inferno', 'frozen', 'sakura'].includes(savedTheme)) {
      base.theme = savedTheme;
    }
    if (savedBg === 'kashi' || savedBg === 'cyber') {
      base.backgroundScene = savedBg;
    }
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      allowBackspaceAcrossWords:
        typeof parsed._version === 'number' && parsed._version >= 2
          ? Boolean(parsed.allowBackspaceAcrossWords)
          : true,
      backgroundScene:
        savedBg === 'kashi' || savedBg === 'cyber'
          ? savedBg
          : parsed.backgroundScene === 'cyber' || parsed.backgroundScene === 'kashi'
            ? parsed.backgroundScene
            : base.backgroundScene,
      fontSize:
        typeof parsed.fontSize === 'number'
          ? Math.min(48, Math.max(24, parsed.fontSize))
          : base.fontSize,
      particleIntensity:
        typeof parsed.particleIntensity === 'number'
          ? Math.min(100, Math.max(0, parsed.particleIntensity))
          : base.particleIntensity,
      animationIntensity:
        typeof parsed.animationIntensity === 'number'
          ? Math.min(100, Math.max(0, parsed.animationIntensity))
          : base.animationIntensity,
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.min(100, Math.max(0, parsed.masterVolume))
          : base.masterVolume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: UserSettings): boolean {
  const storage = safeGetStorage();
  if (!storage) return false;
  try {
    storage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({ ...settings, _version: STORAGE_VERSION })
    );
    storage.setItem(STORAGE_KEYS.THEME, settings.theme);
    storage.setItem(STORAGE_KEYS.BACKGROUND, settings.backgroundScene);
    return true;
  } catch {
    return false;
  }
}
