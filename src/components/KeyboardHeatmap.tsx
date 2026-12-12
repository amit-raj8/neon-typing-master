import { useState } from 'react';
import type { KeyStats } from '../types';
import { calculateAccuracy } from '../typing-engine/calculations';

const QWERTY_ROWS: string[][] = [
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

interface KeyboardHeatmapProps {
  keyStats: Record<string, KeyStats>;
  title?: string;
}

export function KeyboardHeatmap({ keyStats, title = 'Keyboard Heatmap' }: KeyboardHeatmapProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const getKeyVisual = (key: string) => {
    const stat = keyStats[key.toLowerCase()];
    if (!stat || stat.attempts === 0) {
      return {
        bg: 'rgba(100, 116, 139, 0.12)',
        border: 'rgba(100, 116, 139, 0.22)',
        text: 'var(--sx-text-dim)',
        status: 'Unused',
        accuracy: 100,
        avgMs: null as number | null,
        stat: null as KeyStats | null,
      };
    }
    const accuracy = calculateAccuracy(stat.attempts - stat.errors, stat.attempts);
    const avgMs =
      stat.timedAttempts > 0 ? Math.round(stat.totalTimeMs / stat.timedAttempts) : null;

    if (accuracy >= 95) {
      return {
        bg: 'rgba(0, 255, 157, 0.16)',
        border: 'rgba(0, 255, 157, 0.45)',
        text: 'var(--sx-success)',
        status: 'Accurate',
        accuracy,
        avgMs,
        stat,
      };
    }
    if (accuracy >= 82) {
      return {
        bg: 'rgba(255, 184, 0, 0.16)',
        border: 'rgba(255, 184, 0, 0.48)',
        text: 'var(--sx-warning)',
        status: 'Moderate',
        accuracy,
        avgMs,
        stat,
      };
    }
    return {
      bg: 'rgba(255, 71, 87, 0.2)',
      border: 'rgba(255, 71, 87, 0.55)',
      text: 'var(--sx-error)',
      status: 'Needs Focus',
      accuracy,
      avgMs,
      stat,
    };
  };

  const activeInfo = hoveredKey ? getKeyVisual(hoveredKey) : null;

  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <h3 className="font-heading font-semibold text-sm text-[var(--sx-text)]">
            {title}
          </h3>
          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--sx-surface)] text-[var(--sx-text-dim)] border border-[var(--sx-border)]">
            QWERTY
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[var(--sx-text-dim)]">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--sx-success)]/40 border border-[var(--sx-success)]" />
            Accurate
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--sx-warning)]/40 border border-[var(--sx-warning)]" />
            Moderate
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--sx-error)]/40 border border-[var(--sx-error)]" />
            Weak
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-500/20 border border-slate-500/40" />
            Unused
          </span>
        </div>
      </div>

      {/* Clean QWERTY key layout (no modifier keys) */}
      <div className="flex flex-col items-center gap-1.5 overflow-x-auto pb-1">
        {QWERTY_ROWS.map((row, rIdx) => (
          <div
            key={rIdx}
            className="flex gap-1.5 shrink-0"
            style={{ paddingLeft: `${rIdx === 1 ? 18 : rIdx === 2 ? 28 : rIdx === 3 ? 44 : 0}px` }}
          >
            {row.map((key) => {
              const info = getKeyVisual(key);
              const isHovered = hoveredKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onMouseEnter={() => setHoveredKey(key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(key)}
                  onBlur={() => setHoveredKey(null)}
                  aria-label={`Key ${key.toUpperCase()}: ${info.status}${info.stat ? `, ${info.accuracy}% accuracy` : ''}`}
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg font-mono-typing text-xs sm:text-sm font-semibold uppercase flex items-center justify-center transition-transform duration-150 cursor-pointer ${
                    isHovered ? 'scale-110 z-10' : ''
                  }`}
                  style={{
                    backgroundColor: info.bg,
                    border: `1px solid ${info.border}`,
                    color: info.text,
                  }}
                >
                  <span>{key}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Hover detail bar */}
      <div className="mt-3 min-h-[28px] flex items-center justify-center text-xs text-[var(--sx-text-dim)] bg-[var(--sx-bg)]/45 rounded-xl px-3 py-1.5 border border-[var(--sx-border)]">
        {hoveredKey && activeInfo ? (
          activeInfo.stat ? (
            <div className="flex flex-wrap items-center gap-4 tabular-nums">
              <span className="font-mono-typing font-bold text-[var(--sx-text)] uppercase">
                Key [{hoveredKey}]
              </span>
              <span>
                Attempts: <strong className="text-[var(--sx-text)]">{activeInfo.stat.attempts}</strong>
              </span>
              <span>
                Errors: <strong className="text-[var(--sx-error)]">{activeInfo.stat.errors}</strong>
              </span>
              <span>
                Accuracy: <strong style={{ color: activeInfo.text }}>{activeInfo.accuracy.toFixed(1)}%</strong>
              </span>
              {activeInfo.avgMs !== null && (
                <span>
                  Avg: <strong className="text-[var(--sx-primary)]">{activeInfo.avgMs}ms</strong>
                </span>
              )}
            </div>
          ) : (
            <span>Key [{hoveredKey.toUpperCase()}] — not pressed in this session</span>
          )
        ) : (
          <span>Hover any key to inspect attempts, errors, accuracy, and speed</span>
        )}
      </div>
    </div>
  );
}
