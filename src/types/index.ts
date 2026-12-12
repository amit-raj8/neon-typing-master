export type ThemeId =
  | 'cyberpunk'
  | 'galaxy'
  | 'matrix'
  | 'inferno'
  | 'frozen'
  | 'sakura';

export type BackgroundScene = 'kashi' | 'cyber';

export type ParticleStyle =
  | 'pixel'
  | 'neon'
  | 'fire'
  | 'electric'
  | 'glass'
  | 'stardust'
  | 'sakura'
  | 'glitch'
  | 'blackhole';

export type SoundPack =
  | 'mechanical'
  | 'typewriter'
  | 'soft'
  | 'bubble'
  | 'laser'
  | 'electric'
  | 'digital';

export type CaretStyle = 'line' | 'block' | 'underline' | 'glow';

export type FontFamilyOption =
  | 'jetbrains'
  | 'fira'
  | 'source'
  | 'mono';

export type GameMode =
  | 'classic'
  | 'zen'
  | 'asteroid'
  | 'survival'
  | 'boss'
  | 'developer'
  | 'smart';

export type ClassicSubMode = 'time' | 'words' | 'quotes' | 'custom';
export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';
export type KeyboardLayoutId = 'qwerty' | 'dvorak' | 'colemak';

export type DevLanguage =
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'java'
  | 'c'
  | 'cpp'
  | 'sql'
  | 'html'
  | 'css';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  description: string;
  bg: string;
  surface: string;
  surfaceHover: string;
  border: string;
  borderStrong: string;
  primary: string;
  secondary: string;
  success: string;
  error: string;
  warning: string;
  text: string;
  textDim: string;
  textMuted: string;
  defaultParticleStyle: ParticleStyle;
  ambientType: 'grid' | 'stars' | 'rain' | 'embers' | 'frost' | 'petals';
  particleColors: string[];
  gradientPreview: [string, string, string];
}

export interface UserSettings {
  theme: ThemeId;
  backgroundScene: BackgroundScene;
  fontFamily: FontFamilyOption;
  fontSize: number; // px, 18..40
  caretStyle: CaretStyle;
  particleStyle: ParticleStyle;
  particleIntensity: number; // 0..100 (0 = disabled)
  animationIntensity: number; // 0..100
  backgroundAnimation: boolean;
  soundEnabled: boolean;
  soundPack: SoundPack;
  masterVolume: number; // 0..100
  errorSoundEnabled: boolean;
  ambientSoundEnabled: boolean;
  showLiveWpm: boolean;
  showLiveAccuracy: boolean;
  comboNotifications: boolean;
  keyboardLayout: KeyboardLayoutId;
  reducedMotion: boolean;
  performanceMode: boolean;
  allowBackspaceAcrossWords: boolean;
  showRestartShortcut: boolean;
}

export interface BestWpmRecord {
  version: number;
  wpm: number;
  accuracy: number;
  mode: string;
  achievedAt: number;
}

export interface KeyStats {
  attempts: number;
  errors: number;
  totalTimeMs: number;
  timedAttempts: number;
}

export interface TimelineSample {
  second: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  errors: number;
}

export interface TestResult {
  id: string;
  mode: GameMode;
  subModeLabel: string;
  isStandardEligible: boolean;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  correctChars: number;
  incorrectChars: number;
  totalKeystrokes: number;
  backspaces: number;
  wordsCompleted: number;
  wordsDestroyed: number;
  incorrectWords: number;
  durationSec: number;
  highestCombo: number;
  timeline: TimelineSample[];
  keyStats: Record<string, KeyStats>;
  mistypedChars: Array<{ char: string; errors: number; attempts: number; accuracy: number }>;
  isNewPersonalBest: boolean;
  previousBestWpm: number;
  timestamp: number;
}

export type VelocityTier = {
  id: 'calm' | 'energized' | 'high' | 'hyperdrive' | 'overdrive';
  label: string;
  minWpm: number;
  intensity: number;
  color: string;
};

export interface SmartPracticeProfile {
  keyStats: Record<string, KeyStats>;
  bigrams: Record<string, { attempts: number; errors: number }>;
  correctedWords: Record<string, number>;
  sessionsCompleted: number;
}

export interface ClassicConfig {
  subMode: ClassicSubMode;
  timeSec: 15 | 30 | 60 | 120;
  wordCount: 10 | 25 | 50 | 100 | 200;
  difficulty: DifficultyLevel;
  includeNumbers: boolean;
  includePunctuation: boolean;
  includeCapitalization: boolean;
  customText: string;
}
