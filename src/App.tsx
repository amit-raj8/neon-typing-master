import { AnimatePresence, motion } from 'framer-motion';
import {
  Brain,
  ChevronDown,
  Code2,
  Feather,
  Flame,
  Gamepad2,
  Maximize2,
  Minimize2,
  Palette,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AmbientBackground } from './components/AmbientBackground';
import { Logo } from './components/Logo';
import { NeonKashiBackground } from './components/NeonKashiBackground';
import { ParticleCanvas } from './components/ParticleCanvas';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsModal } from './components/SettingsModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { TypingArea } from './components/TypingArea';
import { useSyntaxXStore } from './stores/useSyntaxXStore';
import { THEME_LIST } from './themes';
import type { ClassicSubMode, DifficultyLevel, GameMode } from './types';

// Lazy-load secondary & arcade game modes for optimal initial load performance
const AsteroidMode = lazy(() => import('./game-modes/AsteroidMode'));
const SurvivalMode = lazy(() => import('./game-modes/SurvivalMode'));
const BossBattleMode = lazy(() => import('./game-modes/BossBattleMode'));
const DeveloperMode = lazy(() => import('./game-modes/DeveloperMode'));

const MODE_OPTIONS: Array<{
  id: GameMode;
  label: string;
  desc: string;
  icon: typeof Zap;
}> = [
  { id: 'classic', label: 'Classic', desc: 'Timed, words, quotes & custom', icon: Zap },
  { id: 'zen', label: 'Zen', desc: 'No timer, pure distraction-free flow', icon: Feather },
  { id: 'developer', label: 'Developer', desc: 'Real code in 9 languages', icon: Code2 },
  { id: 'smart', label: 'Smart Practice', desc: 'Adaptive drills for weak keys', icon: Brain },
  { id: 'asteroid', label: 'Asteroid', desc: 'Destroy incoming space rocks', icon: Gamepad2 },
  { id: 'survival', label: 'Survival', desc: '3 lives, escalating word rain', icon: Shield },
  { id: 'boss', label: 'Boss Battle', desc: 'Critical strikes vs 4 bosses', icon: Swords },
];

export default function App() {
  const init = useSyntaxXStore((s) => s.init);
  const settings = useSyntaxXStore((s) => s.settings);
  const bestWpm = useSyntaxXStore((s) => s.bestWpm);
  const activeMode = useSyntaxXStore((s) => s.activeMode);
  const classicConfig = useSyntaxXStore((s) => s.classicConfig);
  const lastResult = useSyntaxXStore((s) => s.lastResult);
  const liveWpm = useSyntaxXStore((s) => s.liveWpm);
  const liveAccuracy = useSyntaxXStore((s) => s.liveAccuracy);
  const liveCombo = useSyntaxXStore((s) => s.liveCombo);
  const isModeMenuOpen = useSyntaxXStore((s) => s.isModeMenuOpen);
  const isThemeMenuOpen = useSyntaxXStore((s) => s.isThemeMenuOpen);
  const isSettingsOpen = useSyntaxXStore((s) => s.isSettingsOpen);
  const isShortcutsOpen = useSyntaxXStore((s) => s.isShortcutsOpen);

  const setActiveMode = useSyntaxXStore((s) => s.setActiveMode);
  const updateClassicConfig = useSyntaxXStore((s) => s.updateClassicConfig);
  const setTheme = useSyntaxXStore((s) => s.setTheme);
  const setLastResult = useSyntaxXStore((s) => s.setLastResult);
  const toggleSound = useSyntaxXStore((s) => s.toggleSound);
  const setSettingsOpen = useSyntaxXStore((s) => s.setSettingsOpen);
  const setShortcutsOpen = useSyntaxXStore((s) => s.setShortcutsOpen);
  const setModeMenuOpen = useSyntaxXStore((s) => s.setModeMenuOpen);
  const setThemeMenuOpen = useSyntaxXStore((s) => s.setThemeMenuOpen);

  const [restartSignal, setRestartSignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const tabPressedRef = useRef<number>(0);

  useEffect(() => {
    init();
  }, [init]);

  const handleRestart = useCallback(() => {
    setLastResult(null);
    setRestartSignal((s) => s + 1);
  }, [setLastResult]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        tabPressedRef.current = performance.now();
        return;
      }
      if (e.key === 'Enter' && performance.now() - tabPressedRef.current < 900) {
        e.preventDefault();
        tabPressedRef.current = 0;
        handleRestart();
        return;
      }
      if (e.key === 'Escape') {
        if (isSettingsOpen) setSettingsOpen(false);
        else if (isShortcutsOpen) setShortcutsOpen(false);
        else if (isModeMenuOpen) setModeMenuOpen(false);
        else if (isThemeMenuOpen) setThemeMenuOpen(false);
        else if (customModalOpen) setCustomModalOpen(false);
        else if (lastResult) handleRestart();
        return;
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleSound();
        return;
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setSettingsOpen(!isSettingsOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    customModalOpen,
    handleRestart,
    isModeMenuOpen,
    isSettingsOpen,
    isShortcutsOpen,
    isThemeMenuOpen,
    lastResult,
    setModeMenuOpen,
    setSettingsOpen,
    setShortcutsOpen,
    setThemeMenuOpen,
    toggleSound,
  ]);

  const currentModeObj = MODE_OPTIONS.find((m) => m.id === activeMode) ?? MODE_OPTIONS[0];
  const CurrentModeIcon = currentModeObj.icon;
  const isClassic = activeMode === 'classic';
  const isTypingCore = activeMode === 'classic' || activeMode === 'zen' || activeMode === 'smart';

  return (
    <div
      className={`relative min-h-screen flex flex-col justify-between ${
        settings.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {/* Selected Animated Background Scene + Real Particle Canvas */}
      {settings.backgroundScene === 'kashi' ? (
        <NeonKashiBackground />
      ) : (
        <AmbientBackground />
      )}
      <ParticleCanvas />

      {/* Header */}
      <header className="relative z-30 w-full max-w-[1380px] mx-auto px-4 sm:px-8 pt-5 pb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setActiveMode('classic')}
          className="cursor-pointer text-left"
          aria-label="SyntaxX Home"
        >
          <Logo />
        </button>

        {/* Center/Right Controls — zero login/profile/account buttons */}
        <div className="flex items-center gap-2">
          {/* Mode Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setModeMenuOpen(!isModeMenuOpen)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-panel text-xs sm:text-sm font-medium text-[var(--sx-text)] hover:border-[var(--sx-primary)] transition-colors cursor-pointer"
              aria-expanded={isModeMenuOpen}
            >
              <CurrentModeIcon className="w-4 h-4 text-[var(--sx-primary)]" />
              <span className="hidden sm:inline">{currentModeObj.label}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--sx-text-dim)]" />
            </button>

            <AnimatePresence>
              {isModeMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-64 glass-panel-strong rounded-2xl p-2 shadow-2xl z-40"
                >
                  {MODE_OPTIONS.map((m) => {
                    const Icon = m.icon;
                    const active = activeMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setActiveMode(m.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--sx-primary)]/15 text-[var(--sx-primary)]'
                            : 'hover:bg-[var(--sx-surface-hover)] text-[var(--sx-text)]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">{m.label}</p>
                          <p className="text-[11px] text-[var(--sx-text-dim)] truncate">
                            {m.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Theme Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setThemeMenuOpen(!isThemeMenuOpen)}
              aria-label="Select Theme"
              className="p-2 rounded-xl glass-panel text-[var(--sx-text-dim)] hover:text-[var(--sx-primary)] hover:border-[var(--sx-primary)] transition-colors cursor-pointer"
            >
              <Palette className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {isThemeMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-52 glass-panel-strong rounded-2xl p-2 shadow-2xl z-40"
                >
                  {THEME_LIST.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors ${
                        settings.theme === t.id
                          ? 'bg-[var(--sx-primary)]/15 text-[var(--sx-primary)] font-semibold'
                          : 'text-[var(--sx-text)] hover:bg-[var(--sx-surface-hover)]'
                      }`}
                    >
                      <span>{t.name}</span>
                      <span className="flex gap-1">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: t.primary }} />
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: t.secondary }} />
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
            title="Ctrl+Shift+M"
            className={`p-2 rounded-xl glass-panel transition-colors cursor-pointer ${
              settings.soundEnabled
                ? 'text-[var(--sx-primary)] hover:border-[var(--sx-primary)]'
                : 'text-[var(--sx-text-muted)]'
            }`}
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings"
            title="Ctrl+Shift+S"
            className="p-2 rounded-xl glass-panel text-[var(--sx-text-dim)] hover:text-[var(--sx-primary)] hover:border-[var(--sx-primary)] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Fullscreen */}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            className="hidden sm:inline-flex p-2 rounded-xl glass-panel text-[var(--sx-text-dim)] hover:text-[var(--sx-primary)] hover:border-[var(--sx-primary)] transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Centered Stage */}
      <main
        className="relative z-10 flex-1 flex flex-col justify-center w-full max-w-[1380px] mx-auto px-4 sm:px-8 py-4"
        onClick={() => {
          if (isModeMenuOpen) setModeMenuOpen(false);
          if (isThemeMenuOpen) setThemeMenuOpen(false);
        }}
      >
        {/* Prominent Dashboard Stats Strip (hidden during Zen mode or Results screen) */}
        {!lastResult && activeMode !== 'zen' && (
          <div className="w-full max-w-[1320px] mx-auto mb-5 flex flex-wrap items-center justify-between gap-3">
            {/* Personal Best Badge */}
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl glass-panel border-[var(--sx-border-strong)]/60">
              <Trophy className="w-4 h-4 text-[var(--sx-warning)]" />
              <div className="flex items-baseline gap-2">
                <span className="text-[11px] uppercase tracking-wider text-[var(--sx-text-dim)]">
                  Best
                </span>
                <span className="font-heading font-bold text-lg text-[var(--sx-warning)] tabular-nums">
                  {bestWpm ? `${bestWpm.wpm.toFixed(1)} WPM` : '— WPM'}
                </span>
              </div>
            </div>

            {/* Live Compact Metrics */}
            {isTypingCore && (
              <div className="flex items-center gap-4 px-4 py-2 rounded-2xl glass-panel text-xs font-mono-typing tabular-nums">
                <span className="flex items-center gap-1.5 text-[var(--sx-text-dim)]">
                  <Zap className="w-3.5 h-3.5 text-[var(--sx-primary)]" />
                  <strong className="text-[var(--sx-text)] text-sm">{Math.round(liveWpm)}</strong> WPM
                </span>
                <span className="w-px h-4 bg-[var(--sx-border)]" />
                <span className="flex items-center gap-1.5 text-[var(--sx-text-dim)]">
                  <Target className="w-3.5 h-3.5 text-[var(--sx-success)]" />
                  <strong className="text-[var(--sx-success)] text-sm">{liveAccuracy.toFixed(0)}%</strong>
                </span>
                <span className="w-px h-4 bg-[var(--sx-border)]" />
                <span className="flex items-center gap-1.5 text-[var(--sx-text-dim)]">
                  <Flame className="w-3.5 h-3.5 text-[var(--sx-secondary)]" />
                  <strong className="text-[var(--sx-secondary)] text-sm">{liveCombo}x</strong>
                </span>
              </div>
            )}
          </div>
        )}

        {/* Classic Mode Option Bar */}
        {isClassic && !lastResult && (
          <div className="w-full max-w-[1320px] mx-auto mb-5 flex flex-wrap items-center justify-center gap-2.5 text-sm sm:text-[15px]">
            <div className="inline-flex items-center gap-1 p-1.5 rounded-xl glass-panel">
              {(['time', 'words', 'quotes', 'custom'] as ClassicSubMode[]).map((sm) => (
                <button
                  key={sm}
                  type="button"
                  onClick={() => {
                    if (sm === 'custom') setCustomModalOpen(true);
                    updateClassicConfig({ subMode: sm });
                  }}
                  className={`px-3.5 py-1.5 rounded-lg capitalize cursor-pointer transition-colors ${
                    classicConfig.subMode === sm
                      ? 'bg-[var(--sx-primary)]/18 text-[var(--sx-primary)] font-semibold'
                      : 'text-[var(--sx-text-dim)] hover:text-[var(--sx-text)]'
                  }`}
                >
                  {sm}
                </button>
              ))}
            </div>

            {classicConfig.subMode === 'time' && (
              <div className="inline-flex items-center gap-1 p-1.5 rounded-xl glass-panel font-mono-typing">
                {([15, 30, 60, 120] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => updateClassicConfig({ timeSec: sec })}
                    className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                      classicConfig.timeSec === sec
                        ? 'text-[var(--sx-primary)] font-bold bg-[var(--sx-primary)]/12'
                        : 'text-[var(--sx-text-dim)] hover:text-[var(--sx-text)]'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            )}

            {classicConfig.subMode === 'words' && (
              <div className="inline-flex items-center gap-1 p-1.5 rounded-xl glass-panel font-mono-typing">
                {([10, 25, 50, 100, 200] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => updateClassicConfig({ wordCount: cnt })}
                    className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                      classicConfig.wordCount === cnt
                        ? 'text-[var(--sx-primary)] font-bold bg-[var(--sx-primary)]/12'
                        : 'text-[var(--sx-text-dim)] hover:text-[var(--sx-text)]'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            )}

            {(classicConfig.subMode === 'time' || classicConfig.subMode === 'words') && (
              <>
                <div className="inline-flex items-center gap-1 p-1.5 rounded-xl glass-panel">
                  {(['easy', 'medium', 'hard', 'expert'] as DifficultyLevel[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => updateClassicConfig({ difficulty: d })}
                      className={`px-3.5 py-1.5 rounded-lg capitalize cursor-pointer ${
                        classicConfig.difficulty === d
                          ? 'text-[var(--sx-secondary)] font-semibold bg-[var(--sx-secondary)]/15'
                          : 'text-[var(--sx-text-dim)] hover:text-[var(--sx-text)]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1 p-1.5 rounded-xl glass-panel">
                  <button
                    type="button"
                    onClick={() => updateClassicConfig({ includeNumbers: !classicConfig.includeNumbers })}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                      classicConfig.includeNumbers ? 'text-[var(--sx-success)] bg-[var(--sx-success)]/12' : 'text-[var(--sx-text-dim)]'
                    }`}
                  >
                    123
                  </button>
                  <button
                    type="button"
                    onClick={() => updateClassicConfig({ includePunctuation: !classicConfig.includePunctuation })}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                      classicConfig.includePunctuation ? 'text-[var(--sx-success)] bg-[var(--sx-success)]/12' : 'text-[var(--sx-text-dim)]'
                    }`}
                  >
                    @!
                  </button>
                  <button
                    type="button"
                    onClick={() => updateClassicConfig({ includeCapitalization: !classicConfig.includeCapitalization })}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                      classicConfig.includeCapitalization ? 'text-[var(--sx-success)] bg-[var(--sx-success)]/12' : 'text-[var(--sx-text-dim)]'
                    }`}
                  >
                    Aa
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Active View */}
        {lastResult ? (
          <ResultsScreen
            result={lastResult}
            onRestart={handleRestart}
            onNext={handleRestart}
          />
        ) : isTypingCore ? (
          <TypingArea
            mode={activeMode}
            restartSignal={restartSignal}
            onComplete={(res) => setLastResult(res)}
          />
        ) : (
          <Suspense
            fallback={
              <div className="w-full max-w-4xl mx-auto h-64 glass-panel rounded-3xl flex items-center justify-center gap-2 text-sm text-[var(--sx-text-dim)]">
                <Sparkles className="w-4 h-4 text-[var(--sx-primary)] animate-spin" />
                Loading {currentModeObj.label}...
              </div>
            }
          >
            {activeMode === 'asteroid' && <AsteroidMode />}
            {activeMode === 'survival' && <SurvivalMode />}
            {activeMode === 'boss' && <BossBattleMode />}
            {activeMode === 'developer' && <DeveloperMode />}
          </Suspense>
        )}
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 w-full max-w-[1380px] mx-auto px-4 sm:px-8 pb-5 pt-3 flex flex-wrap items-center justify-end gap-3 text-xs text-[var(--sx-text-dim)]">
        <div className="flex items-center gap-2 text-[var(--sx-text-muted)]">
          {settings.showRestartShortcut && (
            <>
              <span className="font-mono-typing text-[11px] hidden sm:inline">
                Tab + Enter restart
              </span>
              <span className="hidden sm:inline">•</span>
            </>
          )}
          <span className="font-heading font-semibold text-[var(--sx-text-dim)]">
            Syntax<span className="text-[var(--sx-primary)]">X</span>
          </span>
          <span className="text-[11px]">Type. Destroy. Repeat.</span>
        </div>
      </footer>

      {/* Custom Text Modal */}
      <AnimatePresence>
        {customModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCustomModalOpen(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92%] max-w-lg z-50 glass-panel-strong rounded-3xl p-6"
            >
              <h3 className="font-heading font-bold text-lg text-[var(--sx-text)] mb-2">
                Custom Practice Text
              </h3>
              <p className="text-xs text-[var(--sx-text-dim)] mb-3">
                Paste any paragraph or phrase to practice. Custom tests do not affect Personal Best.
              </p>
              <textarea
                rows={4}
                value={classicConfig.customText}
                onChange={(e) => updateClassicConfig({ customText: e.target.value })}
                className="w-full rounded-xl bg-[var(--sx-bg)] border border-[var(--sx-border)] p-3 text-sm font-mono-typing text-[var(--sx-text)] focus:border-[var(--sx-primary)] outline-none"
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomModalOpen(false);
                    handleRestart();
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--sx-primary)] text-[#08090D] cursor-pointer"
                >
                  Apply & Start
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Modals */}
      <SettingsModal />
      <ShortcutsModal />
    </div>
  );
}
