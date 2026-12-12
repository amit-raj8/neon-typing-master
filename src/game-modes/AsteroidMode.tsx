import { Heart, Play, RotateCcw, ShieldAlert, Trophy, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio-engine/SoundEngine';
import { generateArcadeWord } from '../data/words';
import { particleEngine } from '../particle-engine/ParticleEngine';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';
import { THEMES } from '../themes';

interface Asteroid {
  id: number;
  word: string;
  x: number; // % 10..90
  y: number; // % 0..100
  speed: number; // % per sec
  radius: number;
}

export default function AsteroidMode() {
  const settings = useSyntaxXStore((s) => s.settings);
  const palette = THEMES[settings.theme];

  const [status, setStatus] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [asteroids, setAsteroids] = useState<Asteroid[]>([]);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [health, setHealth] = useState(100);
  const [level, setLevel] = useState(1);
  const [destroyed, setDestroyed] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextIdRef = useRef(1);
  const spawnTimerRef = useRef(0);
  const levelRef = useRef(1);
  const asteroidsRef = useRef<Asteroid[]>([]);
  asteroidsRef.current = asteroids;
  levelRef.current = level;

  const startGame = useCallback(() => {
    setStatus('playing');
    setAsteroids([]);
    setTyped('');
    setScore(0);
    setCombo(0);
    setHealth(100);
    setLevel(1);
    setDestroyed(0);
    spawnTimerRef.current = 0;
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, []);

  // Game loop
  useEffect(() => {
    if (status !== 'playing') return;
    let rafId: number | null = null;
    let last = performance.now();

    const spawnAsteroid = () => {
      const lvl = levelRef.current;
      const word = generateArcadeWord(lvl);
      const item: Asteroid = {
        id: nextIdRef.current++,
        word,
        x: 12 + Math.random() * 76,
        y: -8,
        speed: 8 + lvl * 1.65 + Math.random() * 3.5,
        radius: 26 + word.length * 4,
      };
      setAsteroids((prev) => [...prev, item]);
    };

    // Immediate opening asteroid
    spawnAsteroid();

    const tick = (now: number) => {
      if (document.hidden) {
        last = now;
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const lvl = levelRef.current;
      spawnTimerRef.current += dt;
      const interval = Math.max(1.05, 2.55 - lvl * 0.19);
      if (spawnTimerRef.current >= interval && asteroidsRef.current.length < 7) {
        spawnTimerRef.current = 0;
        spawnAsteroid();
      }

      let damage = 0;
      setAsteroids((prev) => {
        const alive: Asteroid[] = [];
        for (const a of prev) {
          const nextY = a.y + a.speed * dt;
          if (nextY >= 89) {
            damage += 20;
            soundEngine.playError();
          } else {
            alive.push({ ...a, y: nextY });
          }
        }
        return alive;
      });

      if (damage > 0) {
        setCombo(0);
        setHealth((h) => {
          const next = Math.max(0, h - damage);
          if (next <= 0) {
            setStatus('gameover');
          }
          return next;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [status]);

  const destroyAsteroid = (target: Asteroid) => {
    const stageRect = stageRef.current?.getBoundingClientRect();
    if (stageRect && !settings.performanceMode && !settings.reducedMotion && settings.particleIntensity > 0) {
      const px = stageRect.left + (target.x / 100) * stageRect.width;
      const py = stageRect.top + (target.y / 100) * stageRect.height;
      particleEngine.destroyWord({
        text: target.word,
        x: px - target.word.length * 6,
        y: py - 12,
        width: target.word.length * 14,
        height: 28,
        font: '700 20px JetBrains Mono, monospace',
        colors: palette.particleColors,
        style: settings.particleStyle,
        intensity: settings.particleIntensity,
      });
      particleEngine.emitShockwave(px, py, palette.primary, 130, 2);
    }

    soundEngine.playWordDestroy(combo + 1);
    setAsteroids((prev) => prev.filter((a) => a.id !== target.id));
    setTyped('');
    setDestroyed((d) => {
      const nd = d + 1;
      setLevel(1 + Math.floor(nd / 6));
      return nd;
    });
    setCombo((c) => c + 1);
    setScore((s) => s + target.word.length * 15 * (1 + Math.floor(combo / 5)));
  };

  const handleInput = (val: string) => {
    if (status !== 'playing') return;
    const cleaned = val.replace(/\s+/g, '').toLowerCase();
    const match = asteroids.find((a) => a.word.toLowerCase() === cleaned);
    if (match) {
      destroyAsteroid(match);
      return;
    }
    const anyPrefix = asteroids.some((a) => a.word.toLowerCase().startsWith(cleaned));
    if (cleaned.length > typed.length) {
      if (anyPrefix) soundEngine.playKeypress();
      else {
        soundEngine.playError();
        setCombo(0);
      }
    }
    setTyped(cleaned);
  };

  const lockedId =
    typed.length > 0
      ? asteroids.find((a) => a.word.toLowerCase().startsWith(typed.toLowerCase()))?.id ?? null
      : null;

  return (
    <div className="w-full max-w-5xl mx-auto">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4 px-2">
        <div className="flex items-center gap-5 text-sm font-mono-typing">
          <span className="flex items-center gap-1.5 text-[var(--sx-primary)]">
            <Trophy className="w-4 h-4" /> <strong>{score}</strong>
          </span>
          <span className="flex items-center gap-1.5 text-[var(--sx-secondary)]">
            <Zap className="w-4 h-4" /> {combo}x
          </span>
          <span className="text-[var(--sx-text-dim)]">
            LVL <strong className="text-[var(--sx-text)]">{level}</strong>
          </span>
          <span className="text-[var(--sx-text-dim)]">
            Destroyed <strong className="text-[var(--sx-success)]">{destroyed}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2.5 min-w-[160px]">
          <Heart className="w-4 h-4 text-[var(--sx-error)]" />
          <div className="flex-1 h-2.5 rounded-full bg-[var(--sx-bg)] border border-[var(--sx-border)] overflow-hidden">
            <div
              className="h-full transition-all duration-200 rounded-full"
              style={{
                width: `${health}%`,
                background:
                  health > 45
                    ? `linear-gradient(90deg, ${palette.success}, ${palette.primary})`
                    : palette.error,
              }}
            />
          </div>
          <span className="text-xs font-mono-typing w-9 text-right text-[var(--sx-text)]">
            {health}%
          </span>
        </div>
      </div>

      {/* Arena */}
      <div
        ref={stageRef}
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
        className="relative glass-panel rounded-3xl overflow-hidden h-[430px] sm:h-[480px] select-none cursor-crosshair"
        style={{
          background: `radial-gradient(circle at 50% 92%, ${palette.primary}18, transparent 48%), var(--sx-surface)`,
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setTyped('');
          }}
          aria-label="Asteroid mode typing input"
          className="absolute opacity-0 w-1 h-1 pointer-events-none"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />

        {/* Asteroid entities */}
        {status === 'playing' &&
          asteroids.map((a) => {
            const isLocked = a.id === lockedId;
            return (
              <div
                key={a.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-shadow duration-150"
                style={{ left: `${a.x}%`, top: `${a.y}%` }}
              >
                <div
                  className={`px-3.5 py-2 rounded-2xl border font-mono-typing font-bold text-sm sm:text-base whitespace-nowrap backdrop-blur-md ${
                    isLocked
                      ? 'border-[var(--sx-primary)] bg-[var(--sx-primary)]/18 shadow-[0_0_24px_var(--sx-glow)]'
                      : 'border-[var(--sx-border)] bg-[var(--sx-bg)]/85'
                  }`}
                >
                  {a.word.split('').map((ch, idx) => {
                    const matched = isLocked && idx < typed.length;
                    return (
                      <span
                        key={idx}
                        className={matched ? 'text-[var(--sx-success)]' : 'text-[var(--sx-text)]'}
                      >
                        {ch}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}

        {/* Defender ship / core */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
          <div
            className="w-12 h-3 rounded-full"
            style={{
              background: `linear-gradient(90deg, transparent, ${palette.primary}, transparent)`,
              boxShadow: `0 0 18px ${palette.primary}`,
            }}
          />
          {status === 'playing' && typed && (
            <span className="mt-1 px-2.5 py-0.5 rounded-full bg-[var(--sx-bg)]/80 border border-[var(--sx-primary)]/40 text-xs font-mono-typing text-[var(--sx-primary)]">
              {typed}
            </span>
          )}
        </div>

        {/* Idle / Gameover overlay */}
        {status !== 'playing' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[var(--sx-bg)]/70 backdrop-blur-sm p-6 text-center">
            {status === 'gameover' ? (
              <>
                <ShieldAlert className="w-12 h-12 text-[var(--sx-error)] mb-3" />
                <h2 className="font-heading font-bold text-3xl text-[var(--sx-text)]">
                  Core Breached
                </h2>
                <p className="text-sm text-[var(--sx-text-dim)] mt-2 mb-6">
                  Score <strong className="text-[var(--sx-primary)]">{score}</strong> •{' '}
                  {destroyed} asteroids destroyed • Level {level}
                </p>
              </>
            ) : (
              <>
                <h2 className="font-heading font-bold text-3xl text-[var(--sx-text)]">
                  Asteroid Mode
                </h2>
                <p className="text-sm text-[var(--sx-text-dim)] max-w-md mt-2 mb-6">
                  Type incoming words before they impact your core. Longer words earn bonus points and explode into particles.
                </p>
              </>
            )}
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-heading font-semibold text-sm text-[#08090D] cursor-pointer hover:brightness-110 transition-all"
              style={{
                background: `linear-gradient(135deg, ${palette.primary}, ${palette.success})`,
                boxShadow: `0 0 24px ${palette.primary}44`,
              }}
            >
              {status === 'gameover' ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {status === 'gameover' ? 'Play Again' : 'Launch Mission'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
