import { AnimatePresence, motion } from 'framer-motion';
import { Flame, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio-engine/SoundEngine';
import { generateClassicWords, generateSmartPracticeWords } from '../data/words';
import { DragonCompanion } from '../dragon-engine/DragonCompanion';
import type { DragonMood } from '../dragon-engine/types';
import { particleEngine } from '../particle-engine/ParticleEngine';
import { emitSceneEvent } from '../utilities/sceneEvents';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';
import { THEMES } from '../themes';
import type { KeyStats, TestResult, TimelineSample } from '../types';
import {
  calculateAccuracy,
  calculateConsistency,
  calculateRawWpm,
  calculateWpm,
  getComboMilestone,
  getTopMistypedChars,
  getVelocityTier,
} from '../typing-engine/calculations';

interface TypingAreaProps {
  mode: 'classic' | 'zen' | 'smart';
  restartSignal: number;
  onComplete: (result: TestResult) => void;
}

const FONT_FAMILY_MAP = {
  jetbrains: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  fira: "'Fira Code', 'JetBrains Mono', ui-monospace, monospace",
  source: "'Source Code Pro', 'JetBrains Mono', ui-monospace, monospace",
  mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
};

export function TypingArea({ mode, restartSignal, onComplete }: TypingAreaProps) {
  const settings = useSyntaxXStore((s) => s.settings);
  const classicConfig = useSyntaxXStore((s) => s.classicConfig);
  const smartProfile = useSyntaxXStore((s) => s.smartProfile);
  const setLiveTelemetry = useSyntaxXStore((s) => s.setLiveTelemetry);
  const tryUpdatePersonalBest = useSyntaxXStore((s) => s.tryUpdatePersonalBest);
  const recordSmartStats = useSyntaxXStore((s) => s.recordSmartStats);

  const palette = THEMES[settings.theme];
  const isKashi = settings.backgroundScene === 'kashi';
  const kashiColors = ['#FFB347', '#00D9FF', '#FFD980', '#805AD5'];
  const activeParticleColors = isKashi ? kashiColors : palette.particleColors;
  const isZen = mode === 'zen';
  const isTimeMode = mode === 'classic' && classicConfig.subMode === 'time';

  // Core typing state
  const [words, setWords] = useState<string[]>([]);
  const [wordIndex, setWordIndex] = useState(0);
  const [typedHistory, setTypedHistory] = useState<string[]>([]);
  const [destroyedIndices, setDestroyedIndices] = useState<Set<number>>(() => new Set());
  const [currentInput, setCurrentInput] = useState('');
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [focused, setFocused] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState<number>(classicConfig.timeSec);
  const [milestoneToast, setMilestoneToast] = useState<{ id: number; label: string; combo: number } | null>(null);
  const [caretPos, setCaretPos] = useState<{ x: number; y: number; h: number }>({ x: 0, y: 0, h: 38 });
  const [dragonAnchor, setDragonAnchor] = useState<{
    x: number;
    y: number;
    facing: 'left' | 'right';
  }>({ x: 24, y: 16, facing: 'right' });
  const [scrollOffset, setScrollOffset] = useState(0);
  const [dragonMood, setDragonMood] = useState<DragonMood>('idle');
  const cardRef = useRef<HTMLDivElement | null>(null);
  const dragonRef = useRef<HTMLDivElement | null>(null);
  const dragonTimerRef = useRef<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);

  // Refs for low-latency metrics (avoid re-render overhead per keystroke)
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wordsWrapRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<Map<number, HTMLSpanElement>>(new Map());
  const isSettingsOpen = useSyntaxXStore((s) => s.isSettingsOpen);
  const isShortcutsOpen = useSyntaxXStore((s) => s.isShortcutsOpen);
  const isThemeMenuOpen = useSyntaxXStore((s) => s.isThemeMenuOpen);
  const isModeMenuOpen = useSyntaxXStore((s) => s.isModeMenuOpen);

  const accumulatedElapsedRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(false);
  const idlePauseTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastKeyTimeRef = useRef<number>(0);
  const totalAttemptsRef = useRef(0);
  const correctAttemptsRef = useRef(0);
  const backspacesRef = useRef(0);
  const totalEnteredCharsRef = useRef(0);
  const wordsDestroyedRef = useRef(0);
  const incorrectWordsRef = useRef(0);
  const comboRef = useRef(0);
  const highestComboRef = useRef(0);
  const flowRef = useRef(false);
  const timelineRef = useRef<TimelineSample[]>([]);
  const lastSampleSecRef = useRef(0);
  const keyStatsRef = useRef<Record<string, KeyStats>>({});
  const bigramStatsRef = useRef<Record<string, { attempts: number; errors: number }>>({});
  const correctedWordsRef = useRef<Record<string, number>>({});
  const prevCharRef = useRef<string | null>(null);
  const wordHadErrorRef = useRef(false);
  const toastIdRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const timerIdRef = useRef<number | null>(null);
  const isComposingRef = useRef(false);
  const finishedRef = useRef(false);

  // Compute credited correct characters accurately
  const getCorrectCharCount = useCallback(
    (history: string[], activeIdx: number, activeTyped: string, wordList: string[]) => {
      let correct = 0;
      for (let i = 0; i < activeIdx; i++) {
        const target = wordList[i] ?? '';
        const typed = history[i] ?? '';
        if (typed === target) {
          correct += target.length + 1; // +1 for space separator
        } else {
          for (let c = 0; c < Math.min(target.length, typed.length); c++) {
            if (target[c] === typed[c]) correct++;
          }
        }
      }
      const curTarget = wordList[activeIdx] ?? '';
      for (let c = 0; c < Math.min(curTarget.length, activeTyped.length); c++) {
        if (curTarget[c] === activeTyped[c]) correct++;
      }
      return correct;
    },
    []
  );

  const buildWordList = useCallback(() => {
    if (mode === 'zen') {
      return generateClassicWords({
        ...classicConfig,
        subMode: 'words',
        wordCount: 100,
      });
    }
    if (mode === 'smart') {
      return generateSmartPracticeWords(smartProfile, 35);
    }
    return generateClassicWords(classicConfig);
  }, [mode, classicConfig, smartProfile]);

  const resetTest = useCallback(() => {
    if (timerIdRef.current !== null) {
      window.clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (dragonTimerRef.current !== null) {
      window.clearTimeout(dragonTimerRef.current);
      dragonTimerRef.current = null;
    }
    if (sleepTimerRef.current !== null) {
      window.clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    if (idlePauseTimerRef.current !== null) {
      window.clearTimeout(idlePauseTimerRef.current);
      idlePauseTimerRef.current = null;
    }
    setDragonMood('idle');
    setPaused(false);
    pausedRef.current = false;
    accumulatedElapsedRef.current = 0;
    const nextWords = buildWordList();
    setWords(nextWords);
    setWordIndex(0);
    setTypedHistory([]);
    setDestroyedIndices(new Set());
    setCurrentInput('');
    setStarted(false);
    setFinished(false);
    finishedRef.current = false;
    setElapsedSec(0);
    setRemainingSec(classicConfig.timeSec);
    setScrollOffset(0);
    setMilestoneToast(null);
    wordRefs.current.clear();

    startTimeRef.current = 0;
    lastKeyTimeRef.current = 0;
    totalAttemptsRef.current = 0;
    correctAttemptsRef.current = 0;
    backspacesRef.current = 0;
    totalEnteredCharsRef.current = 0;
    wordsDestroyedRef.current = 0;
    incorrectWordsRef.current = 0;
    comboRef.current = 0;
    highestComboRef.current = 0;
    flowRef.current = false;
    timelineRef.current = [];
    lastSampleSecRef.current = 0;
    keyStatsRef.current = {};
    bigramStatsRef.current = {};
    correctedWordsRef.current = {};
    prevCharRef.current = null;
    wordHadErrorRef.current = false;

    setLiveTelemetry(0, 100, 0, false);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, [buildWordList, classicConfig.timeSec, setLiveTelemetry]);

  // Reset on mode / config / restartSignal changes
  useEffect(() => {
    resetTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, restartSignal, classicConfig.subMode, classicConfig.timeSec, classicConfig.wordCount, classicConfig.difficulty, classicConfig.includeNumbers, classicConfig.includePunctuation, classicConfig.includeCapitalization, classicConfig.customText]);

  // Zen mode optional ambient sound
  useEffect(() => {
    if (isZen && settings.ambientSoundEnabled && settings.soundEnabled) {
      soundEngine.setAmbient(true);
    } else {
      soundEngine.setAmbient(false);
    }
    return () => soundEngine.setAmbient(false);
  }, [isZen, settings.ambientSoundEnabled, settings.soundEnabled]);

  const finishTest = useCallback(
    (finalHistory: string[], finalIdx: number, finalTyped: string, finalElapsed: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);
      if (timerIdRef.current !== null) {
        window.clearInterval(timerIdRef.current);
        timerIdRef.current = null;
      }

      const duration = Math.max(0.5, finalElapsed);
      const correctChars = getCorrectCharCount(finalHistory, finalIdx, finalTyped, words);
      const wpm = calculateWpm(correctChars, duration);
      const rawWpm = calculateRawWpm(Math.max(totalEnteredCharsRef.current, correctChars), duration);
      const accuracy = calculateAccuracy(correctAttemptsRef.current, totalAttemptsRef.current);
      const consistency = calculateConsistency(timelineRef.current);

      const isStandardEligible =
        mode === 'classic' &&
        (classicConfig.subMode === 'time' || classicConfig.subMode === 'words') &&
        duration >= 3 &&
        totalAttemptsRef.current >= 10;

      const subModeLabel =
        mode === 'zen'
          ? 'Zen Mode'
          : mode === 'smart'
            ? 'Smart Practice'
            : classicConfig.subMode === 'time'
              ? `Classic ${classicConfig.timeSec}s`
              : classicConfig.subMode === 'words'
                ? `Classic ${classicConfig.wordCount} words`
                : classicConfig.subMode === 'quotes'
                  ? 'Classic Quote'
                  : 'Custom Text';

      const prevBest = useSyntaxXStore.getState().bestWpm?.wpm ?? 0;
      const isNewPB = isStandardEligible ? tryUpdatePersonalBest(wpm, accuracy, subModeLabel) : false;

      if (isNewPB) {
        soundEngine.playPersonalBest();
        emitSceneEvent('personalBest');
        if (!settings.performanceMode && !settings.reducedMotion) {
          particleEngine.emitCelebration(activeParticleColors);
        }
      }

      recordSmartStats(keyStatsRef.current, bigramStatsRef.current, correctedWordsRef.current);

      const result: TestResult = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mode,
        subModeLabel,
        isStandardEligible,
        wpm,
        rawWpm,
        accuracy,
        consistency,
        correctChars,
        incorrectChars: Math.max(0, totalAttemptsRef.current - correctAttemptsRef.current),
        totalKeystrokes: totalAttemptsRef.current,
        backspaces: backspacesRef.current,
        wordsCompleted: finalIdx,
        wordsDestroyed: wordsDestroyedRef.current,
        incorrectWords: incorrectWordsRef.current,
        durationSec: Math.round(duration * 10) / 10,
        highestCombo: highestComboRef.current,
        timeline: timelineRef.current,
        keyStats: { ...keyStatsRef.current },
        mistypedChars: getTopMistypedChars(keyStatsRef.current, 6),
        isNewPersonalBest: isNewPB,
        previousBestWpm: prevBest,
        timestamp: Date.now(),
      };

      onComplete(result);
    },
    [
      classicConfig.subMode,
      classicConfig.timeSec,
      classicConfig.wordCount,
      getCorrectCharCount,
      mode,
      onComplete,
      palette.particleColors,
      recordSmartStats,
      settings.performanceMode,
      settings.reducedMotion,
      tryUpdatePersonalBest,
      words,
    ]
  );

  // Latest values ref for interval timer
  const stateRef = useRef({ typedHistory, wordIndex, currentInput, words });
  stateRef.current = { typedHistory, wordIndex, currentInput, words };

  const pauseTimer = useCallback(() => {
    if (!started || finishedRef.current || pausedRef.current) return;
    if (startTimeRef.current > 0) {
      accumulatedElapsedRef.current += (performance.now() - startTimeRef.current) / 1000;
      startTimeRef.current = 0;
    }
    pausedRef.current = true;
    setPaused(true);
    setDragonMood('sleeping');
    if (idlePauseTimerRef.current !== null) {
      window.clearTimeout(idlePauseTimerRef.current);
      idlePauseTimerRef.current = null;
    }
  }, [started]);

  const resumeOrResetIdle = useCallback(() => {
    if (finishedRef.current) return;
    if (pausedRef.current) {
      pausedRef.current = false;
      setPaused(false);
      startTimeRef.current = performance.now();
    }
    if (idlePauseTimerRef.current !== null) {
      window.clearTimeout(idlePauseTimerRef.current);
    }
    idlePauseTimerRef.current = window.setTimeout(() => {
      pauseTimer();
    }, 3000);
  }, [pauseTimer]);

  // Immediately pause timer when opening Settings, Shortcuts, Theme/Mode menus, or losing focus
  useEffect(() => {
    if (started && !finished && (isSettingsOpen || isShortcutsOpen || isThemeMenuOpen || isModeMenuOpen || !focused)) {
      pauseTimer();
    }
  }, [started, finished, isSettingsOpen, isShortcutsOpen, isThemeMenuOpen, isModeMenuOpen, focused, pauseTimer]);

  // High-precision timer loop once started (respects pause cleanly)
  useEffect(() => {
    if (!started || finished || paused) return;
    timerIdRef.current = window.setInterval(() => {
      const elapsed =
        accumulatedElapsedRef.current +
        (startTimeRef.current > 0 ? (performance.now() - startTimeRef.current) / 1000 : 0);
      setElapsedSec(elapsed);

      const { typedHistory: th, wordIndex: wi, currentInput: ci, words: wl } = stateRef.current;
      const correctChars = getCorrectCharCount(th, wi, ci, wl);
      const wpm = calculateWpm(correctChars, elapsed);
      const rawWpm = calculateRawWpm(Math.max(totalEnteredCharsRef.current, correctChars), elapsed);
      const acc = calculateAccuracy(correctAttemptsRef.current, totalAttemptsRef.current);

      setLiveTelemetry(wpm, acc, comboRef.current, flowRef.current);

      const wholeSec = Math.floor(elapsed);
      if (wholeSec >= 1 && wholeSec > lastSampleSecRef.current) {
        lastSampleSecRef.current = wholeSec;
        timelineRef.current.push({
          second: wholeSec,
          wpm,
          rawWpm,
          accuracy: acc,
          errors: Math.max(0, totalAttemptsRef.current - correctAttemptsRef.current),
        });
      }

      if (isTimeMode) {
        const rem = Math.max(0, classicConfig.timeSec - elapsed);
        setRemainingSec(rem);
        if (rem <= 0) {
          finishTest(th, wi, ci, classicConfig.timeSec);
        }
      }
    }, 100);

    return () => {
      if (timerIdRef.current !== null) {
        window.clearInterval(timerIdRef.current);
        timerIdRef.current = null;
      }
    };
  }, [started, finished, paused, isTimeMode, classicConfig.timeSec, getCorrectCharCount, setLiveTelemetry, finishTest]);

  // Keep Time and Zen modes infinitely stocked with fresh words (no API needed!)
  useEffect(() => {
    if ((isZen || isTimeMode) && words.length > 0 && wordIndex > words.length - 40) {
      const more = generateClassicWords({ ...classicConfig, subMode: 'words', wordCount: 50 });
      setWords((prev) => [...prev, ...more]);
    }
  }, [isZen, isTimeMode, wordIndex, words.length, classicConfig]);

  // Update smooth caret position & auto-scroll offset whenever active word/char changes
  useEffect(() => {
    const activeEl = wordRefs.current.get(wordIndex);
    const wrapEl = wordsWrapRef.current;
    if (!activeEl || !wrapEl) return;

    const wrapRect = wrapEl.getBoundingClientRect();
    const wordRect = activeEl.getBoundingClientRect();

    // Scroll completed lines cleanly off the top so the active line always sits at Row 1
    const nextScroll = activeEl.offsetTop;
    if (Math.abs(nextScroll - scrollOffset) > 4) {
      setScrollOffset(nextScroll);
    }

    // Measure exact character caret position
    const chars = activeEl.querySelectorAll<HTMLSpanElement>('[data-char]');
    const targetIdx = currentInput.length;
    if (chars.length > 0) {
      if (targetIdx < chars.length) {
        const cr = chars[targetIdx].getBoundingClientRect();
        setCaretPos({ x: cr.left - wrapRect.left, y: cr.top - wrapRect.top, h: cr.height });
      } else {
        const last = chars[chars.length - 1].getBoundingClientRect();
        setCaretPos({ x: last.right - wrapRect.left, y: last.top - wrapRect.top, h: last.height });
      }
    }

    // Position Dragon flying smoothly above the word/letter currently being typed
    const cardEl = cardRef.current;
    if (cardEl) {
      const cardRect = cardEl.getBoundingClientRect();
      const isSmall = cardRect.width < 640;
      const dSize = isSmall ? 54 : 68;
      const gap = isSmall ? 8 : 10;
      const wordLeft = wordRect.left - cardRect.left;
      // Track smoothly across the active word using the caret X position
      const caretXInCard =
        chars.length > 0 && targetIdx < chars.length
          ? chars[targetIdx].getBoundingClientRect().left - cardRect.left
          : wordLeft + wordRect.width * 0.5;

      const rawX = Math.max(
        10,
        Math.min(cardRect.width - dSize - 12, caretXInCard - dSize * 0.45)
      );
      // Lock Y above the static scroll stage top so CSS scroll transitions NEVER drop the Dragon onto words
      const stageEl = wordsWrapRef.current?.parentElement;
      const stageTop = stageEl
        ? stageEl.getBoundingClientRect().top - cardRect.top
        : wordRect.top - cardRect.top;
      const rawY = Math.max(8, stageTop - dSize - gap);

      setDragonAnchor({
        x: rawX,
        y: rawY,
        facing: 'right',
      });
    }
  }, [wordIndex, currentInput, words, scrollOffset, settings.fontSize, settings.fontFamily]);

  const showMilestone = useCallback(
    (combo: number) => {
      if (!settings.comboNotifications || isZen) return;
      const label = getComboMilestone(combo);
      if (!label) return;
      soundEngine.playComboMilestone();
      const id = ++toastIdRef.current;
      setMilestoneToast({ id, label, combo });
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setMilestoneToast((cur) => (cur?.id === id ? null : cur));
      }, 1700);
    },
    [settings.comboNotifications, isZen]
  );

  const scheduleSleep = useCallback(() => {
    if (sleepTimerRef.current !== null) window.clearTimeout(sleepTimerRef.current);
    sleepTimerRef.current = window.setTimeout(() => {
      if (!finishedRef.current) {
        setDragonMood('sleeping');
      }
    }, 4500);
  }, []);

  const flashDragonMood = useCallback(
    (next: DragonMood, durationMs = 260) => {
      setDragonMood(next);
      if (dragonTimerRef.current !== null) window.clearTimeout(dragonTimerRef.current);
      dragonTimerRef.current = window.setTimeout(() => {
        setDragonMood(flowRef.current ? 'powered' : 'idle');
      }, durationMs);
      scheduleSleep();
    },
    [scheduleSleep]
  );

  // Trigger genuine text-to-particle disintegration on completed word via Dragon attack
  const triggerWordDestruction = useCallback(
    (idx: number, wordText: string, comboAfter: number) => {
      const el = wordRefs.current.get(idx);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const computed = window.getComputedStyle(el);
      const font = `${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`;
      const powered = flowRef.current || comboAfter >= 20;

      flashDragonMood('attacking', 280);
      soundEngine.playDragonAttack(powered);
      emitSceneEvent('wordDestroyed');

      if (!settings.performanceMode && !settings.reducedMotion && settings.particleIntensity > 0) {
        // Dragon flame breath beam from dragon mouth to completed word center
        const dRect = dragonRef.current?.getBoundingClientRect();
        if (dRect) {
          particleEngine.emitDragonBreath(
            dRect.left + dRect.width * 0.82,
            dRect.top + dRect.height * 0.48,
            rect.left + rect.width * 0.5,
            rect.top + rect.height * 0.5,
            activeParticleColors,
            powered
          );
        }

        particleEngine.destroyWord({
          text: wordText,
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
          font,
          colors: activeParticleColors,
          style: settings.particleStyle,
          intensity: settings.particleIntensity,
          isFlowState: flowRef.current,
        });

        // Expanding shockwave ring every 10 consecutive error-free words
        if (comboAfter > 0 && comboAfter % 10 === 0) {
          emitSceneEvent('combo10');
          particleEngine.emitShockwave(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2,
            isKashi ? '#00D9FF' : palette.primary,
            380,
            3
          );
        }
      } else if (comboAfter > 0 && comboAfter % 10 === 0) {
        emitSceneEvent('combo10');
      }
      soundEngine.playWordDestroy(comboAfter);
    },
    [activeParticleColors, flashDragonMood, isKashi, palette.primary, settings.particleIntensity, settings.particleStyle, settings.performanceMode, settings.reducedMotion]
  );

  const ensureStarted = useCallback(() => {
    if (!started && !finishedRef.current) {
      setStarted(true);
      accumulatedElapsedRef.current = 0;
      pausedRef.current = false;
      setPaused(false);
      startTimeRef.current = performance.now();
      lastKeyTimeRef.current = performance.now();
    }
    resumeOrResetIdle();
  }, [started, resumeOrResetIdle]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (finishedRef.current) return;
    if (isComposingRef.current) return;

    // Prevent Space from scrolling page
    if (e.key === ' ') {
      e.preventDefault();
      if (!started) return;
      resumeOrResetIdle();
      const targetWord = words[wordIndex] ?? '';
      if (currentInput.length === 0) return;

      const isWordCorrect = currentInput === targetWord;
      const nextHistory = [...typedHistory, currentInput];
      setTypedHistory(nextHistory);
      totalEnteredCharsRef.current += 1;

      if (isWordCorrect) {
        wordsDestroyedRef.current += 1;
        comboRef.current += 1;
        if (comboRef.current > highestComboRef.current) highestComboRef.current = comboRef.current;
        if (comboRef.current >= 20) flowRef.current = true;

        setDestroyedIndices((prev) => {
          const next = new Set(prev);
          next.add(wordIndex);
          return next;
        });

        triggerWordDestruction(wordIndex, targetWord, comboRef.current);
        showMilestone(comboRef.current);
      } else {
        incorrectWordsRef.current += 1;
        comboRef.current = 0;
        flowRef.current = false;
        soundEngine.playError();
      }

      const nextIdx = wordIndex + 1;
      setWordIndex(nextIdx);
      setCurrentInput('');
      wordHadErrorRef.current = false;

      if (!isTimeMode && !isZen && nextIdx >= words.length) {
        const elapsed =
          accumulatedElapsedRef.current +
          (startTimeRef.current > 0 ? (performance.now() - startTimeRef.current) / 1000 : 0);
        finishTest(nextHistory, nextIdx, '', elapsed);
      }
      return;
    }

    if (e.key === 'Backspace') {
      if (started) resumeOrResetIdle();
      backspacesRef.current += 1;
      if (currentInput.length === 0 && wordIndex > 0) {
        const prevIdx = wordIndex - 1;
        const prevTyped = typedHistory[prevIdx] ?? '';
        const prevWasWrong = prevTyped !== (words[prevIdx] ?? '');
        const canGoBack =
          !destroyedIndices.has(prevIdx) &&
          (prevWasWrong || settings.allowBackspaceAcrossWords);
        if (canGoBack) {
          e.preventDefault();
          if (prevWasWrong && incorrectWordsRef.current > 0) {
            incorrectWordsRef.current -= 1;
          }
          setTypedHistory((h) => h.slice(0, -1));
          setWordIndex(prevIdx);
          setCurrentInput(prevTyped);
          flashDragonMood('typing', 160);
        }
      }
      return;
    }

    // Track single printable character keystrokes for analytics & effects
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      ensureStarted();
      const targetWord = words[wordIndex] ?? '';
      const expectedChar = targetWord[currentInput.length];
      const isCorrect = expectedChar === e.key;
      const now = performance.now();
      const deltaMs = lastKeyTimeRef.current > 0 ? Math.min(2000, now - lastKeyTimeRef.current) : 0;
      lastKeyTimeRef.current = now;

      totalAttemptsRef.current += 1;
      totalEnteredCharsRef.current += 1;

      const statKey = (expectedChar ?? e.key).toLowerCase();
      const existing = keyStatsRef.current[statKey] ?? {
        attempts: 0,
        errors: 0,
        totalTimeMs: 0,
        timedAttempts: 0,
      };
      existing.attempts += 1;
      if (!isCorrect) existing.errors += 1;
      if (deltaMs > 0) {
        existing.totalTimeMs += deltaMs;
        existing.timedAttempts += 1;
      }
      keyStatsRef.current[statKey] = existing;

      if (prevCharRef.current && expectedChar) {
        const bg = (prevCharRef.current + expectedChar).toLowerCase();
        const curBg = bigramStatsRef.current[bg] ?? { attempts: 0, errors: 0 };
        curBg.attempts += 1;
        if (!isCorrect) curBg.errors += 1;
        bigramStatsRef.current[bg] = curBg;
      }
      prevCharRef.current = expectedChar ?? e.key;

      if (isCorrect) {
        correctAttemptsRef.current += 1;
        soundEngine.playKeypress();
        flashDragonMood('correct', 180);
        // Caret spark micro-effect
        if (!settings.performanceMode && !settings.reducedMotion && settings.particleIntensity > 0 && wordsWrapRef.current) {
          const wr = wordsWrapRef.current.getBoundingClientRect();
          particleEngine.emitCaretSparks(
            wr.left + caretPos.x + 6,
            wr.top + caretPos.y + caretPos.h * 0.5,
            flowRef.current ? palette.success : palette.primary,
            flowRef.current ? 7 : 4
          );
        }
      } else {
        wordHadErrorRef.current = true;
        comboRef.current = 0;
        flowRef.current = false;
        if (targetWord) {
          correctedWordsRef.current[targetWord] = (correctedWordsRef.current[targetWord] ?? 0) + 1;
        }
        soundEngine.playError();
      }

      // Auto-finish word-count test when user types the final character of the final word correctly
      const nextVal = currentInput + e.key;
      if (
        !isTimeMode &&
        !isZen &&
        wordIndex === words.length - 1 &&
        nextVal === targetWord
      ) {
        e.preventDefault();
        wordsDestroyedRef.current += 1;
        comboRef.current += 1;
        if (comboRef.current > highestComboRef.current) highestComboRef.current = comboRef.current;
        triggerWordDestruction(wordIndex, targetWord, comboRef.current);
        const nextHistory = [...typedHistory, nextVal];
        setTypedHistory(nextHistory);
        setCurrentInput('');
        const elapsed =
          accumulatedElapsedRef.current +
          (startTimeRef.current > 0 ? (performance.now() - startTimeRef.current) / 1000 : 0);
        finishTest(nextHistory, words.length, '', elapsed);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (finishedRef.current) return;
    const raw = e.target.value;
    // Strip spaces handled in onKeyDown
    const cleaned = raw.replace(/\s+/g, '');
    const targetWord = words[wordIndex] ?? '';
    if (cleaned.length > targetWord.length + 8) return;
    setCurrentInput(cleaned);
  };

  const velocityTier = useMemo(
    () => getVelocityTier(useSyntaxXStore.getState().liveWpm),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [elapsedSec]
  );

  const liveWpm = useSyntaxXStore((s) => s.liveWpm);
  const liveAccuracy = useSyntaxXStore((s) => s.liveAccuracy);
  const liveCombo = useSyntaxXStore((s) => s.liveCombo);
  const isFlowState = useSyntaxXStore((s) => s.isFlowState);

  return (
    <div
      ref={containerRef}
      onClick={() => inputRef.current?.focus({ preventScroll: true })}
      className={`relative w-full max-w-[1320px] mx-auto rounded-3xl transition-all duration-300 cursor-text ${
        isFlowState ? 'neon-border-flow' : ''
      }`}
    >
      {/* Hidden input keeps mobile virtual keyboard + IME working seamlessly */}
      <input
        ref={inputRef}
        type="text"
        value={currentInput}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPaste={(e) => {
          if (mode === 'classic' && classicConfig.subMode !== 'custom') {
            e.preventDefault();
          }
        }}
        onCompositionStart={() => {
          isComposingRef.current = true;
        }}
        onCompositionEnd={() => {
          isComposingRef.current = false;
        }}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label="Typing input area"
        className="absolute opacity-0 w-1 h-1 pointer-events-none"
      />

      {/* Top inline status strip (hidden in Zen mode for pure distraction-free focus) */}
      {!isZen && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-2 mb-4 min-h-[32px]">
          <div className="flex items-center gap-4 text-sm font-mono-typing">
            <span className="text-[var(--sx-primary)] font-semibold text-2xl sm:text-[26px] tabular-nums">
              {isTimeMode
                ? `${Math.ceil(remainingSec)}s`
                : `${wordIndex}/${words.length}`}
            </span>

            {paused && started && (
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-[var(--sx-warning)]/45 bg-[var(--sx-warning)]/12 text-[var(--sx-warning)]">
                Paused
              </span>
            )}

            {started && (
              <span
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-[var(--sx-border)] bg-[var(--sx-surface)]"
                style={{ color: velocityTier.color }}
              >
                <Zap className="w-3 h-3" />
                {velocityTier.label}
              </span>
            )}

            {isFlowState && (
              <motion.span
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${palette.primary}25, ${palette.secondary}25)`,
                  border: `1px solid ${palette.primary}66`,
                  color: palette.primary,
                }}
              >
                <Flame className="w-3.5 h-3.5" />
                Flow State
              </motion.span>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-[var(--sx-text-dim)] tabular-nums">
            {settings.showLiveWpm && started && (
              <span>
                <strong className="text-[var(--sx-text)] font-semibold">{Math.round(liveWpm)}</strong> WPM
              </span>
            )}
            {settings.showLiveAccuracy && started && (
              <span>
                <strong className="text-[var(--sx-success)] font-semibold">{liveAccuracy.toFixed(1)}%</strong> ACC
              </span>
            )}
            {liveCombo >= 2 && (
              <span className="inline-flex items-center gap-1 text-[var(--sx-secondary)] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                {liveCombo}x
              </span>
            )}
          </div>
        </div>
      )}

      {/* Combo Milestone Floating Toast */}
      <AnimatePresence>
        {milestoneToast && (
          <motion.div
            key={milestoneToast.id}
            initial={{ opacity: 0, y: 12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.92 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel-strong shadow-lg"
          >
            <Flame className="w-4 h-4 text-[var(--sx-warning)]" />
            <span className="font-heading font-bold text-sm text-[var(--sx-text)]">
              {milestoneToast.label}
            </span>
            <span className="text-xs font-mono-typing text-[var(--sx-primary)]">
              {milestoneToast.combo} combo
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Typing Viewport — subtle translucent glass so Neon Kashi shines gracefully behind */}
      <div
        ref={cardRef}
        className={`relative rounded-3xl px-7 sm:px-12 lg:px-16 pt-24 pb-9 sm:pt-28 sm:pb-11 overflow-hidden border transition-all duration-500 ${
          isKashi
            ? 'bg-[rgba(7,11,22,0.46)] backdrop-blur-[5px] border-[rgba(255,179,71,0.18)]'
            : 'glass-panel'
        }`}
        style={{
          minHeight: '330px',
          boxShadow: isFlowState
            ? `0 0 48px ${isKashi ? '#FFB347' : palette.primary}22, inset 0 0 32px ${isKashi ? '#00D9FF' : palette.secondary}16`
            : isKashi
              ? '0 20px 55px rgba(5, 8, 20, 0.42)'
              : '0 24px 60px rgba(0, 0, 0, 0.36)',
        }}
      >
        {/* Signature Dragon Companion flying right above the active word as you type */}
        <motion.div
          animate={{
            x: dragonAnchor.x,
            y: dragonAnchor.y,
          }}
          transition={{ type: 'spring', stiffness: 220, damping: 22, mass: 0.65 }}
          className="absolute left-0 top-0 z-20 pointer-events-none"
        >
          <DragonCompanion
            ref={dragonRef}
            mood={dragonMood}
            combo={liveCombo}
            size={68}
            facing={dragonAnchor.facing}
          />
        </motion.div>
        {/* Focus overlay when user clicks outside */}
        <AnimatePresence>
          {!focused && !finished && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[var(--sx-bg)]/65 backdrop-blur-sm rounded-3xl"
            >
              <span className="font-heading text-lg font-semibold text-[var(--sx-text)]">
                Click or press any key to focus
              </span>
              <span className="text-xs text-[var(--sx-text-dim)] mt-1">
                Ready to destroy words
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scrollable 3-line word stage — shows 3 clean unclipped lines with zero mid-scroll drift */}
        <div
          className="relative overflow-hidden py-1"
          style={{
            height: `${Math.ceil(settings.fontSize * 1.62 * 3) + 28}px`,
          }}
        >
          <div
            ref={wordsWrapRef}
            className="relative flex flex-wrap gap-x-5 gap-y-4 transition-transform duration-200 ease-out select-none"
            style={{
              fontFamily: FONT_FAMILY_MAP[settings.fontFamily],
              fontSize: `clamp(22px, 2.5vw, ${settings.fontSize}px)`,
              lineHeight: 1.62,
              transform: `translateY(-${scrollOffset}px)`,
            }}
          >
            {/* Smooth Animated Caret */}
            {focused && !finished && caretPos.h > 0 && (
              <span
                aria-hidden="true"
                className={`absolute pointer-events-none transition-all duration-75 ease-out rounded-full z-10 ${
                  !started ? 'caret-blink' : ''
                }`}
                style={{
                  left: `${caretPos.x}px`,
                  top: `${
                    settings.caretStyle === 'underline'
                      ? caretPos.y + caretPos.h - 3
                      : caretPos.y + 3
                  }px`,
                  width:
                    settings.caretStyle === 'block'
                      ? '0.6em'
                      : settings.caretStyle === 'underline'
                        ? '0.65em'
                        : settings.caretStyle === 'glow'
                          ? '3.5px'
                          : '2.5px',
                  height:
                    settings.caretStyle === 'underline'
                      ? '3px'
                      : `${Math.max(18, caretPos.h - 6)}px`,
                  backgroundColor:
                    settings.caretStyle === 'block'
                      ? `${palette.primary}40`
                      : palette.primary,
                  boxShadow:
                    settings.caretStyle === 'glow' || isFlowState
                      ? `0 0 14px ${palette.primary}, 0 0 28px ${palette.primary}88`
                      : `0 0 8px ${palette.primary}99`,
                }}
              />
            )}

            {words.map((word, wIdx) => {
              const isPast = wIdx < wordIndex;
              const isActive = wIdx === wordIndex;
              const isDestroyed = destroyedIndices.has(wIdx);
              const typed = isPast ? typedHistory[wIdx] ?? '' : isActive ? currentInput : '';
              const extraChars = typed.length > word.length ? typed.slice(word.length) : '';

              return (
                <span
                  key={`${wIdx}-${word}`}
                  ref={(el) => {
                    if (el) wordRefs.current.set(wIdx, el);
                    else wordRefs.current.delete(wIdx);
                  }}
                  className={`relative inline-flex items-baseline transition-opacity duration-150 ${
                    isDestroyed ? 'opacity-0' : ''
                  }`}
                >
                  {word.split('').map((char, cIdx) => {
                    let colorClass = isPast
                      ? 'text-[var(--sx-text-muted)]'
                      : 'text-[var(--sx-text-dim)]';
                    let extraStyle: React.CSSProperties | undefined;
                    if (cIdx < typed.length) {
                      if (typed[cIdx] === char) {
                        colorClass = isKashi ? 'text-[#F5ECD7]' : 'text-[var(--sx-text)]';
                        if (isActive && cIdx === typed.length - 1) {
                          extraStyle = {
                            textShadow: `0 0 10px ${isKashi ? '#FFB34788' : `${palette.primary}66`}`,
                          };
                        }
                      } else {
                        colorClass = 'text-[var(--sx-error)] underline decoration-[var(--sx-error)] decoration-2 underline-offset-4';
                      }
                    } else if (isPast && !isDestroyed) {
                      colorClass = 'text-[var(--sx-error)]/75';
                    }

                    return (
                      <span
                        key={cIdx}
                        data-char={isActive ? cIdx : undefined}
                        className={colorClass}
                        style={extraStyle}
                      >
                        {char}
                      </span>
                    );
                  })}
                  {extraChars && (
                    <span className="text-[var(--sx-error)]/90 line-through decoration-1">
                      {extraChars}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>

        {/* Quick restart hint inside viewport (always clickable above focus overlay) */}
        <div className="relative z-30 mt-5 flex items-center justify-between text-xs text-[var(--sx-text-muted)]">
          <span>
            {!started
              ? isZen
                ? 'Just start typing — no timer, no pressure.'
                : 'Start typing to begin • Press Space to destroy words'
              : `${wordsDestroyedRef.current} words destroyed`}
          </span>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              resetTest();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[var(--sx-text-dim)] hover:text-[var(--sx-primary)] hover:bg-[var(--sx-primary)]/10 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart
          </button>
        </div>
      </div>
    </div>
  );
}
