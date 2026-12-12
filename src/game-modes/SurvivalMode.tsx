import { Heart, Play, RotateCcw, Skull, Timer, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio-engine/SoundEngine';
import { generateArcadeWord } from '../data/words';
import { particleEngine } from '../particle-engine/ParticleEngine';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';
import { THEMES } from '../themes';

interface FallingWord {
  id: number;
  word: string;
  x: number; // % 8..88
  y: number; // % 0..100
  speed: number;
}

export default function SurvivalMode() {
  const settings = useSyntaxXStore((s) => s.settings);
  const palette = THEMES[settings.theme];

  const [status, setStatus] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [words, setWords] = useState<FallingWord[]>([]);
  const [typed, setTyped] = useState('');
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [elapsed, setElapsed] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextIdRef = useRef(1);
  const spawnTimerRef = useRef(0);
  const elapsedRef = useRef(0);
  const wordsRef = useRef<FallingWord[]>([]);
  wordsRef.current = words;

  const start = useCallback(() => {
    setStatus('playing');
    setWords([]);
    setTyped('');
    setLives(3);
    setScore(0);
    setLevel(1);
    setElapsed(0);
    elapsedRef.current = 0;
    spawnTimerRef.current = 0;
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (status !== 'playing') return;
    let rafId: number | null = null;
    let last = performance.now();

    const spawn = () => {
      const lvl = 1 + Math.floor(elapsedRef.current / 18);
      const word = generateArcadeWord(lvl);
      setWords((prev) => [
        ...prev,
        {
          id: nextIdRef.current++,
          word,
          x: 10 + Math.random() * 78,
          y: -6,
          speed: 9 + lvl * 2.1 + Math.random() * 3,
        },
      ]);
    };

    spawn();

    const tick = (now: number) => {
      if (document.hidden) {
        last = now;
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsedRef.current += dt;
      setElapsed(elapsedRef.current);

      const lvl = 1 + Math.floor(elapsedRef.current / 18);
      setLevel(lvl);

      spawnTimerRef.current += dt;
      const interval = Math.max(0.95, 2.35 - lvl * 0.16);
      if (spawnTimerRef.current >= interval && wordsRef.current.length < 8) {
        spawnTimerRef.current = 0;
        spawn();
      }

      let missed = 0;
      setWords((prev) => {
        const next: FallingWord[] = [];
        for (const w of prev) {
          const ny = w.y + w.speed * dt;
          if (ny >= 94) {
            missed++;
            soundEngine.playError();
          } else {
            next.push({ ...w, y: ny });
          }
        }
        return next;
      });

      if (missed > 0) {
        setLives((l) => {
          const nl = Math.max(0, l - missed);
          if (nl <= 0) setStatus('gameover');
          return nl;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [status]);

  const handleChange = (raw: string) => {
    if (status !== 'playing') return;
    const val = raw.replace(/\s+/g, '').toLowerCase();
    const hit = words.find((w) => w.word.toLowerCase() === val);
    if (hit) {
      const stageRect = stageRef.current?.getBoundingClientRect();
      if (stageRect && !settings.performanceMode && !settings.reducedMotion && settings.particleIntensity > 0) {
        const px = stageRect.left + (hit.x / 100) * stageRect.width;
        const py = stageRect.top + (hit.y / 100) * stageRect.height;
        particleEngine.destroyWord({
          text: hit.word,
          x: px - hit.word.length * 6,
          y: py - 12,
          width: hit.word.length * 14,
          height: 28,
          font: '700 20px JetBrains Mono, monospace',
          colors: palette.particleColors,
          style: settings.particleStyle,
          intensity: settings.particleIntensity,
        });
      }
      soundEngine.playWordDestroy(level);
      setWords((prev) => prev.filter((w) => w.id !== hit.id));
      setScore((s) => s + hit.word.length * 12 + level * 10);
      setTyped('');
      return;
    }
    if (val.length > typed.length) {
      const valid = words.some((w) => w.word.toLowerCase().startsWith(val));
      if (valid) soundEngine.playKeypress();
      else soundEngine.playError();
    }
    setTyped(val);
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4 px-2">
        <div className="flex items-center gap-5 text-sm font-mono-typing">
          <span className="flex items-center gap-1.5 text-[var(--sx-primary)]">
            <Trophy className="w-4 h-4" /> <strong>{score}</strong>
          </span>
          <span className="flex items-center gap-1.5 text-[var(--sx-text-dim)]">
            <Timer className="w-4 h-4 text-[var(--sx-success)]" /> {elapsed.toFixed(1)}s
          </span>
          <span className="text-[var(--sx-text-dim)]">
            LVL <strong className="text-[var(--sx-text)]">{level}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`w-5 h-5 transition-all ${
                i < lives
                  ? 'text-[var(--sx-error)] fill-[var(--sx-error)]'
                  : 'text-[var(--sx-text-muted)] opacity-35'
              }`}
            />
          ))}
        </div>
      </div>

      <div
        ref={stageRef}
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
        className="relative glass-panel rounded-3xl overflow-hidden h-[430px] sm:h-[480px] select-none cursor-text"
      >
        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setTyped('');
          }}
          aria-label="Survival mode typing input"
          className="absolute opacity-0 w-1 h-1 pointer-events-none"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />

        {/* Danger line */}
        <div
          className="absolute bottom-[6%] inset-x-0 h-[1px]"
          style={{
            background: `linear-gradient(90deg, transparent, ${palette.error}88, transparent)`,
          }}
        />

        {status === 'playing' &&
          words.map((w) => {
            const matchedPrefix =
              typed.length > 0 && w.word.toLowerCase().startsWith(typed.toLowerCase());
            return (
              <div
                key={w.id}
                className={`absolute -translate-x-1/2 font-mono-typing font-bold text-base px-2.5 py-1 rounded-xl ${
                  matchedPrefix
                    ? 'bg-[var(--sx-primary)]/18 border border-[var(--sx-primary)] shadow-[0_0_16px_var(--sx-glow)]'
                    : 'bg-[var(--sx-bg)]/70 border border-[var(--sx-border)]'
                }`}
                style={{ left: `${w.x}%`, top: `${w.y}%` }}
              >
                {w.word.split('').map((ch, idx) => (
                  <span
                    key={idx}
                    className={
                      matchedPrefix && idx < typed.length
                        ? 'text-[var(--sx-success)]'
                        : 'text-[var(--sx-text)]'
                    }
                  >
                    {ch}
                  </span>
                ))}
              </div>
            );
          })}

        {status === 'playing' && typed && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[var(--sx-bg)]/85 border border-[var(--sx-primary)]/40 font-mono-typing text-xs text-[var(--sx-primary)]">
            {typed}
          </div>
        )}

        {status !== 'playing' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[var(--sx-bg)]/75 backdrop-blur-sm text-center p-6">
            {status === 'gameover' ? (
              <>
                <Skull className="w-12 h-12 text-[var(--sx-error)] mb-3" />
                <h2 className="font-heading font-bold text-3xl text-[var(--sx-text)]">
                  Game Over
                </h2>
                <p className="text-sm text-[var(--sx-text-dim)] mt-2 mb-6">
                  Survived <strong className="text-[var(--sx-primary)]">{elapsed.toFixed(1)}s</strong> • Score{' '}
                  <strong className="text-[var(--sx-success)]">{score}</strong> • Level {level}
                </p>
              </>
            ) : (
              <>
                <h2 className="font-heading font-bold text-3xl text-[var(--sx-text)]">
                  Survival Mode
                </h2>
                <p className="text-sm text-[var(--sx-text-dim)] max-w-md mt-2 mb-6">
                  Type falling words before they cross the red line. You have 3 lives. Falling speed escalates continuously.
                </p>
              </>
            )}
            <button
              type="button"
              onClick={start}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-heading font-semibold text-sm text-[#08090D] cursor-pointer hover:brightness-110 transition-all"
              style={{
                background: `linear-gradient(135deg, ${palette.primary}, ${palette.success})`,
                boxShadow: `0 0 24px ${palette.primary}44`,
              }}
            >
              {status === 'gameover' ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {status === 'gameover' ? 'Restart Survival' : 'Start Survival'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
