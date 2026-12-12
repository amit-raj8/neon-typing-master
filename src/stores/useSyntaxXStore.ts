import { create } from 'zustand';
import { soundEngine } from '../audio-engine/SoundEngine';
import { applyThemeToDocument, THEMES } from '../themes';
import type {
  BestWpmRecord,
  ClassicConfig,
  DevLanguage,
  DifficultyLevel,
  GameMode,
  KeyStats,
  SmartPracticeProfile,
  TestResult,
  ThemeId,
  UserSettings,
} from '../types';
import {
  clearBestWpm,
  DEFAULT_SETTINGS,
  loadBestWpm,
  loadSettings,
  saveBestWpm,
  saveSettings,
} from '../utilities/storage';

interface SyntaxXState {
  settings: UserSettings;
  bestWpm: BestWpmRecord | null;
  activeMode: GameMode;
  classicConfig: ClassicConfig;
  devLanguage: DevLanguage;
  devDifficulty: DifficultyLevel;
  lastResult: TestResult | null;
  isSettingsOpen: boolean;
  isShortcutsOpen: boolean;
  isThemeMenuOpen: boolean;
  isModeMenuOpen: boolean;
  liveWpm: number;
  liveAccuracy: number;
  liveCombo: number;
  isFlowState: boolean;
  smartProfile: SmartPracticeProfile;

  // Actions
  init: () => void;
  updateSettings: (partial: Partial<UserSettings>) => void;
  setTheme: (theme: ThemeId) => void;
  resetSettings: () => void;
  toggleSound: () => void;
  setActiveMode: (mode: GameMode) => void;
  updateClassicConfig: (partial: Partial<ClassicConfig>) => void;
  setDevLanguage: (lang: DevLanguage) => void;
  setDevDifficulty: (diff: DifficultyLevel) => void;
  setLastResult: (result: TestResult | null) => void;
  tryUpdatePersonalBest: (wpm: number, accuracy: number, modeLabel: string) => boolean;
  resetPersonalBest: () => void;
  setSettingsOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setThemeMenuOpen: (open: boolean) => void;
  setModeMenuOpen: (open: boolean) => void;
  setLiveTelemetry: (wpm: number, accuracy: number, combo: number, isFlowState: boolean) => void;
  recordSmartStats: (
    keyStats: Record<string, KeyStats>,
    bigrams?: Record<string, { attempts: number; errors: number }>,
    correctedWords?: Record<string, number>
  ) => void;
}

const initialSettings = loadSettings();
const initialBest = loadBestWpm();

export const useSyntaxXStore = create<SyntaxXState>((set, get) => ({
  settings: initialSettings,
  bestWpm: initialBest,
  activeMode: 'classic',
  classicConfig: {
    subMode: 'time',
    timeSec: 30,
    wordCount: 25,
    difficulty: 'medium',
    includeNumbers: false,
    includePunctuation: false,
    includeCapitalization: false,
    customText: 'SyntaxX lets you type, destroy, and repeat with real particle physics at blinding speed.',
  },
  devLanguage: 'typescript',
  devDifficulty: 'medium',
  lastResult: null,
  isSettingsOpen: false,
  isShortcutsOpen: false,
  isThemeMenuOpen: false,
  isModeMenuOpen: false,
  liveWpm: 0,
  liveAccuracy: 100,
  liveCombo: 0,
  isFlowState: false,
  smartProfile: {
    keyStats: {},
    bigrams: {},
    correctedWords: {},
    sessionsCompleted: 0,
  },

  init: () => {
    const { settings } = get();
    applyThemeToDocument(settings.theme);
    soundEngine.configure({
      enabled: settings.soundEnabled,
      errorEnabled: settings.errorSoundEnabled,
      volume: settings.masterVolume,
      pack: settings.soundPack,
    });
  },

  updateSettings: (partial) => {
    const next: UserSettings = { ...get().settings, ...partial };
    saveSettings(next);
    if (partial.theme) {
      applyThemeToDocument(partial.theme);
    }
    soundEngine.configure({
      enabled: next.soundEnabled,
      errorEnabled: next.errorSoundEnabled,
      volume: next.masterVolume,
      pack: next.soundPack,
    });
    set({ settings: next });
  },

  setTheme: (theme) => {
    const palette = THEMES[theme];
    const next: UserSettings = {
      ...get().settings,
      theme,
      particleStyle: palette.defaultParticleStyle,
    };
    saveSettings(next);
    applyThemeToDocument(theme);
    set({ settings: next, isThemeMenuOpen: false });
  },

  resetSettings: () => {
    const next = { ...DEFAULT_SETTINGS };
    saveSettings(next);
    applyThemeToDocument(next.theme);
    soundEngine.configure({
      enabled: next.soundEnabled,
      errorEnabled: next.errorSoundEnabled,
      volume: next.masterVolume,
      pack: next.soundPack,
    });
    set({ settings: next });
  },

  toggleSound: () => {
    const current = get().settings.soundEnabled;
    get().updateSettings({ soundEnabled: !current });
  },

  setActiveMode: (mode) => {
    set({ activeMode: mode, lastResult: null, isModeMenuOpen: false, liveWpm: 0, liveAccuracy: 100, liveCombo: 0, isFlowState: false });
  },

  updateClassicConfig: (partial) => {
    set({ classicConfig: { ...get().classicConfig, ...partial }, lastResult: null });
  },

  setDevLanguage: (devLanguage) => set({ devLanguage, lastResult: null }),
  setDevDifficulty: (devDifficulty) => set({ devDifficulty, lastResult: null }),
  setLastResult: (lastResult) => set({ lastResult }),

  tryUpdatePersonalBest: (wpm, accuracy, modeLabel) => {
    if (!Number.isFinite(wpm) || wpm <= 0) return false;
    const current = get().bestWpm;
    if (!current || wpm > current.wpm) {
      const record: BestWpmRecord = {
        version: 1,
        wpm: Math.round(wpm * 10) / 10,
        accuracy: Math.round(accuracy * 10) / 10,
        mode: modeLabel,
        achievedAt: Date.now(),
      };
      saveBestWpm(record);
      set({ bestWpm: record });
      return true;
    }
    return false;
  },

  resetPersonalBest: () => {
    clearBestWpm();
    set({ bestWpm: null });
  },

  setSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen, isShortcutsOpen: false }),
  setShortcutsOpen: (isShortcutsOpen) => set({ isShortcutsOpen, isSettingsOpen: false }),
  setThemeMenuOpen: (isThemeMenuOpen) => set({ isThemeMenuOpen, isModeMenuOpen: false }),
  setModeMenuOpen: (isModeMenuOpen) => set({ isModeMenuOpen, isThemeMenuOpen: false }),

  setLiveTelemetry: (liveWpm, liveAccuracy, liveCombo, isFlowState) => {
    set({ liveWpm, liveAccuracy, liveCombo, isFlowState });
  },

  recordSmartStats: (incomingKeys, incomingBigrams, incomingWords) => {
    const prev = get().smartProfile;
    const keyStats = { ...prev.keyStats };
    for (const [k, v] of Object.entries(incomingKeys)) {
      const cur = keyStats[k] ?? { attempts: 0, errors: 0, totalTimeMs: 0, timedAttempts: 0 };
      keyStats[k] = {
        attempts: cur.attempts + v.attempts,
        errors: cur.errors + v.errors,
        totalTimeMs: cur.totalTimeMs + v.totalTimeMs,
        timedAttempts: cur.timedAttempts + v.timedAttempts,
      };
    }
    const bigrams = { ...prev.bigrams };
    if (incomingBigrams) {
      for (const [b, v] of Object.entries(incomingBigrams)) {
        const cur = bigrams[b] ?? { attempts: 0, errors: 0 };
        bigrams[b] = { attempts: cur.attempts + v.attempts, errors: cur.errors + v.errors };
      }
    }
    const correctedWords = { ...prev.correctedWords };
    if (incomingWords) {
      for (const [w, count] of Object.entries(incomingWords)) {
        correctedWords[w] = (correctedWords[w] ?? 0) + count;
      }
    }
    set({
      smartProfile: {
        keyStats,
        bigrams,
        correctedWords,
        sessionsCompleted: prev.sessionsCompleted + 1,
      },
    });
  },
}));
