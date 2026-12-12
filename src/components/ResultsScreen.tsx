import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Flame,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';
import { DragonCompanion } from '../dragon-engine/DragonCompanion';
import { THEMES } from '../themes';
import type { TestResult } from '../types';
import { getPerformanceFeedback } from '../typing-engine/calculations';
import { KeyboardHeatmap } from './KeyboardHeatmap';

interface ResultsScreenProps {
  result: TestResult;
  onRestart: () => void;
  onNext: () => void;
}

export function ResultsScreen({ result, onRestart, onNext }: ResultsScreenProps) {
  const themeId = useSyntaxXStore((s) => s.settings.theme);
  const palette = THEMES[themeId];
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const feedback = useMemo(
    () => getPerformanceFeedback(result.wpm, result.accuracy),
    [result.wpm, result.accuracy]
  );

  // Build SVG path points for WPM & Raw WPM & Accuracy
  const chart = useMemo(() => {
    const samples = result.timeline.length > 0
      ? result.timeline
      : [
          { second: 0, wpm: 0, rawWpm: 0, accuracy: 100, errors: 0 },
          { second: Math.max(1, Math.round(result.durationSec)), wpm: result.wpm, rawWpm: result.rawWpm, accuracy: result.accuracy, errors: result.incorrectChars },
        ];
    const width = 680;
    const height = 190;
    const padX = 36;
    const padY = 20;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    const maxWpm = Math.max(40, ...samples.map((s) => Math.max(s.wpm, s.rawWpm)));
    const maxSec = Math.max(1, samples[samples.length - 1].second);

    const points = samples.map((s) => ({
      x: padX + (s.second / maxSec) * innerW,
      yWpm: padY + innerH - (s.wpm / maxWpm) * innerH,
      yRaw: padY + innerH - (s.rawWpm / maxWpm) * innerH,
      yAcc: padY + innerH - (s.accuracy / 100) * innerH,
      sample: s,
    }));

    const toLine = (key: 'yWpm' | 'yRaw' | 'yAcc') =>
      points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p[key].toFixed(1)}`).join(' ');

    const wpmArea =
      `${toLine('yWpm')} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`;

    return { width, height, padX, padY, innerH, maxWpm, points, toLine, wpmArea };
  }, [result]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="w-full max-w-[1320px] mx-auto space-y-5 pb-8"
    >
      {/* New Personal Best Banner */}
      {result.isNewPersonalBest && (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative overflow-hidden rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 neon-border-flow"
          style={{
            background: `linear-gradient(120deg, ${palette.primary}1F, ${palette.secondary}24)`,
          }}
        >
          <div className="flex items-center gap-3">
            <DragonCompanion mood="celebrating" combo={result.highestCombo} size={58} />
            <div>
              <p className="font-heading font-bold text-lg text-[var(--sx-text)] flex items-center gap-2">
                New Personal Best!
                <Sparkles className="w-4 h-4 text-[var(--sx-warning)]" />
              </p>
              <p className="text-xs text-[var(--sx-text-dim)]">
                Up from {result.previousBestWpm.toFixed(1)} WPM to{' '}
                <strong className="text-[var(--sx-primary)]">{result.wpm.toFixed(1)} WPM</strong> — saved locally.
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-block font-mono-typing text-xs uppercase tracking-widest px-3 py-1 rounded-full bg-[var(--sx-warning)]/15 text-[var(--sx-warning)] border border-[var(--sx-warning)]/35">
            Record Broken
          </span>
        </motion.div>
      )}

      {/* Hero Stats Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-7">
          <div className="flex flex-wrap items-end gap-8 sm:gap-12">
            <div>
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--sx-text-dim)] flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-[var(--sx-primary)]" /> WPM
              </span>
              <p className="font-heading font-bold text-5xl sm:text-6xl text-[var(--sx-primary)] neon-text tabular-nums leading-none mt-1">
                {Math.round(result.wpm)}
              </p>
              <span className="text-xs text-[var(--sx-text-muted)] font-mono-typing">
                raw {result.rawWpm.toFixed(1)}
              </span>
            </div>

            <div>
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--sx-text-dim)] flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-[var(--sx-success)]" /> Accuracy
              </span>
              <p className="font-heading font-bold text-5xl sm:text-6xl text-[var(--sx-success)] tabular-nums leading-none mt-1">
                {result.accuracy.toFixed(1)}%
              </p>
              <span className="text-xs text-[var(--sx-text-muted)] font-mono-typing">
                {result.correctChars} ok / {result.incorrectChars} err
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right max-w-xs">
            <span className="inline-block text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--sx-surface)] border border-[var(--sx-border)] text-[var(--sx-secondary)] mb-2">
              {result.subModeLabel}
            </span>
            <p className="text-sm text-[var(--sx-text-dim)] leading-relaxed">{feedback}</p>
          </div>
        </div>

        {/* Secondary metrics row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7">
          <div className="rounded-2xl bg-[var(--sx-bg)]/55 border border-[var(--sx-border)] p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-[var(--sx-text-dim)] flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-[var(--sx-secondary)]" /> Consistency
            </span>
            <p className="font-mono-typing font-bold text-xl text-[var(--sx-text)] mt-1 tabular-nums">
              {result.consistency.toFixed(1)}%
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--sx-bg)]/55 border border-[var(--sx-border)] p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-[var(--sx-text-dim)] flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[var(--sx-warning)]" /> Max Combo
            </span>
            <p className="font-mono-typing font-bold text-xl text-[var(--sx-text)] mt-1 tabular-nums">
              {result.highestCombo}x
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--sx-bg)]/55 border border-[var(--sx-border)] p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-[var(--sx-text-dim)] flex items-center gap-1">
              <Timer className="w-3.5 h-3.5 text-[var(--sx-primary)]" /> Duration
            </span>
            <p className="font-mono-typing font-bold text-xl text-[var(--sx-text)] mt-1 tabular-nums">
              {result.durationSec.toFixed(1)}s
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--sx-bg)]/55 border border-[var(--sx-border)] p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-[var(--sx-text-dim)] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[var(--sx-success)]" /> Destroyed
            </span>
            <p className="font-mono-typing font-bold text-xl text-[var(--sx-text)] mt-1 tabular-nums">
              {result.wordsDestroyed} words
            </p>
          </div>
        </div>

        {/* Interactive WPM & Accuracy Graph */}
        <div className="rounded-2xl bg-[var(--sx-bg)]/55 border border-[var(--sx-border)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="font-heading font-semibold text-sm text-[var(--sx-text)]">
              Speed & Accuracy Timeline
            </span>
            <div className="flex items-center gap-4 text-[11px] text-[var(--sx-text-dim)]">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 rounded-full bg-[var(--sx-primary)]" /> WPM
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 rounded-full bg-[var(--sx-text-dim)]" /> Raw
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 rounded-full bg-[var(--sx-success)]" /> Acc %
              </span>
            </div>
          </div>

          <div className="relative w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              className="w-full h-auto max-h-[210px]"
              onMouseLeave={() => setHoverIdx(null)}
            >
              <defs>
                <linearGradient id="sx-wpm-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={palette.primary} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={palette.primary} stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                const y = chart.padY + chart.innerH * (1 - f);
                return (
                  <g key={f}>
                    <line
                      x1={chart.padX}
                      x2={chart.width - chart.padX}
                      y1={y}
                      y2={y}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={chart.padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="var(--sx-text-muted)"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {Math.round(chart.maxWpm * f)}
                    </text>
                  </g>
                );
              })}

              {/* Area fill */}
              <path d={chart.wpmArea} fill="url(#sx-wpm-fill)" />

              {/* Raw WPM line */}
              <path
                d={chart.toLine('yRaw')}
                fill="none"
                stroke={palette.textDim}
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />

              {/* Accuracy line */}
              <path
                d={chart.toLine('yAcc')}
                fill="none"
                stroke={palette.success}
                strokeWidth="1.5"
                opacity="0.7"
              />

              {/* WPM line */}
              <path
                d={chart.toLine('yWpm')}
                fill="none"
                stroke={palette.primary}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Hover targets */}
              {chart.points.map((p, idx) => (
                <g key={idx} onMouseEnter={() => setHoverIdx(idx)} className="cursor-crosshair">
                  <rect
                    x={p.x - 10}
                    y={chart.padY}
                    width={20}
                    height={chart.innerH}
                    fill="transparent"
                  />
                  <circle
                    cx={p.x}
                    cy={p.yWpm}
                    r={hoverIdx === idx ? 5 : 2.5}
                    fill={palette.primary}
                    opacity={hoverIdx === idx ? 1 : 0.75}
                  />
                </g>
              ))}
            </svg>

            {hoverIdx !== null && chart.points[hoverIdx] && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-5 py-1 text-sm sm:text-[15px] font-medium font-mono-typing text-[var(--sx-text-dim)] tabular-nums">
                <span>t = <strong className="text-[var(--sx-text)]">{chart.points[hoverIdx].sample.second}s</strong></span>
                <span className="text-[var(--sx-primary)] font-semibold">
                  WPM {chart.points[hoverIdx].sample.wpm.toFixed(1)}
                </span>
                <span>Raw <strong className="text-[var(--sx-text)]">{chart.points[hoverIdx].sample.rawWpm.toFixed(1)}</strong></span>
                <span className="text-[var(--sx-success)] font-semibold">
                  Acc {chart.points[hoverIdx].sample.accuracy.toFixed(1)}%
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Mistyped Characters */}
        {result.mistypedChars.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-[var(--sx-text-dim)] mr-2">
              Mistyped Keys:
            </span>
            {result.mistypedChars.map((m) => (
              <span
                key={m.char}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--sx-error)]/12 border border-[var(--sx-error)]/35 text-xs font-mono-typing"
              >
                <strong className="text-[var(--sx-error)] uppercase">{m.char}</strong>
                <span className="text-[var(--sx-text-dim)]">{m.errors} err</span>
              </span>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-heading font-semibold text-sm bg-[var(--sx-surface)] hover:bg-[var(--sx-surface-hover)] border border-[var(--sx-border)] hover:border-[var(--sx-primary)] text-[var(--sx-text)] transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Test
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-heading font-semibold text-sm text-[#08090D] transition-all cursor-pointer hover:brightness-110"
            style={{
              background: `linear-gradient(135deg, ${palette.primary}, ${palette.success})`,
              boxShadow: `0 0 24px ${palette.primary}44`,
            }}
          >
            Next Test
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Virtual Keyboard Heatmap */}
      <KeyboardHeatmap keyStats={result.keyStats} />
    </motion.div>
  );
}
