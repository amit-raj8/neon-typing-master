import { AnimatePresence, motion } from 'framer-motion';
import { forwardRef } from 'react';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';
import { THEMES } from '../themes';
import type { DragonMood } from './types';

interface DragonCompanionProps {
  mood: DragonMood;
  combo?: number;
  size?: number;
  facing?: 'left' | 'right';
  className?: string;
}

/**
 * SyntaxX signature fixed mascot: an original chibi futuristic neon Dragon.
 * Reacts smoothly to idle breathing, sleep (Zzz), wake, typing, errors,
 * word-destruction attacks, Flow State powered form, and PB celebrations.
 */
export const DragonCompanion = forwardRef<HTMLDivElement, DragonCompanionProps>(
  function DragonCompanion(
    { mood, combo = 0, size = 68, facing = 'right', className = '' },
    ref
  ) {
    const themeId = useSyntaxXStore((s) => s.settings.theme);
    const backgroundScene = useSyntaxXStore((s) => s.settings.backgroundScene);
    const reducedMotion = useSyntaxXStore((s) => s.settings.reducedMotion);
    const palette = THEMES[themeId];
    const isKashi = backgroundScene === 'kashi';

    const isPowered = mood === 'powered' || combo >= 20;
    const isEnergized = isPowered || combo >= 10;
    const isSleeping = mood === 'sleeping';
    const isAttacking = mood === 'attacking';
    const isError = mood === 'error';
    const isCelebrating = mood === 'celebrating';
    const isCorrect = mood === 'correct';

    const coreColor = isError
      ? palette.error
      : isKashi
        ? isPowered
          ? '#FFD080'
          : '#00D9FF'
        : isPowered
          ? palette.success
          : palette.primary;
    const wingColor = isError ? palette.error : isKashi ? '#FFB347' : palette.secondary;

    const bodyAnimate = reducedMotion
      ? {}
      : isAttacking
        ? { scale: [1, 1.12, 1.03], rotate: [0, -6, 3, 0], x: [0, 4, 0] }
        : isError
          ? { x: [-5, 5, -4, 4, 0], rotate: [-6, 6, 0] }
          : isCelebrating
            ? { y: [0, -14, 0, -10, 0], scale: [1, 1.14, 1], rotate: [-6, 6, -4, 4, 0] }
            : isCorrect
              ? { y: [0, -6, 0], scale: [1, 1.07, 1] }
              : isSleeping
                ? { y: [0, 2, 0], scale: [0.97, 0.99, 0.97] }
                : { y: [0, -4, 0] };

    return (
      <div
        ref={ref}
        aria-label={`SyntaxX Dragon companion: ${mood}`}
        className={`relative select-none pointer-events-none ${className}`}
        style={{ width: size, height: size }}
      >
        {/* Ambient energy aura when energized / powered / celebrating */}
        {(isEnergized || isCelebrating || isAttacking) && (
          <motion.div
            animate={
              reducedMotion
                ? { opacity: 0.45 }
                : { opacity: [0.35, 0.72, 0.35], scale: [0.92, 1.16, 0.92] }
            }
            transition={{ duration: isAttacking ? 0.28 : 1.6, repeat: Infinity }}
            className="absolute inset-0 -m-2 rounded-full blur-xl"
            style={{
              background: `radial-gradient(circle, ${coreColor}88 0%, ${wingColor}44 55%, transparent 75%)`,
            }}
          />
        )}

        {/* Sleep Zzz bubbles */}
        <AnimatePresence>
          {isSleeping && (
            <div className="absolute -top-4 -right-2 flex flex-col items-end pointer-events-none">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 8, scale: 0.6 }}
                  animate={{
                    opacity: [0, 0.9, 0],
                    y: -18 - i * 6,
                    x: 4 + i * 5,
                    scale: [0.7, 1.05, 0.9],
                  }}
                  transition={{
                    duration: 2.2,
                    delay: i * 0.55,
                    repeat: Infinity,
                    ease: 'easeOut',
                  }}
                  className="font-heading font-bold leading-none"
                  style={{
                    fontSize: `${10 + i * 2}px`,
                    color: palette.primary,
                    textShadow: `0 0 8px ${palette.primary}`,
                  }}
                >
                  Z
                </motion.span>
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Main animated SVG dragon */}
        <motion.div
          animate={bodyAnimate}
          transition={
            isAttacking || isError || isCorrect
              ? { duration: 0.24, ease: 'easeOut' }
              : { duration: isSleeping ? 2.8 : 2.1, repeat: Infinity, ease: 'easeInOut' }
          }
          className="w-full h-full relative z-10"
          style={{
            transform: facing === 'left' ? 'scaleX(-1)' : undefined,
          }}
        >
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full overflow-visible drop-shadow-[0_4px_14px_rgba(0,229,255,0.35)]"
            fill="none"
          >
            <defs>
              <linearGradient id="sx-dragon-body" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#16223B" />
                <stop offset="100%" stopColor="#091021" />
              </linearGradient>
              <linearGradient id="sx-dragon-wing" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={wingColor} stopOpacity="0.92" />
                <stop offset="100%" stopColor={coreColor} stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="sx-dragon-belly" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={coreColor} stopOpacity="0.95" />
                <stop offset="100%" stopColor={palette.secondary} stopOpacity="0.45" />
              </linearGradient>
            </defs>

            {/* Animated tail */}
            <motion.g
              style={{ transformOrigin: '30px 66px' }}
              animate={
                reducedMotion
                  ? {}
                  : { rotate: isSleeping ? [0, 3, 0] : isPowered ? [-12, 14, -12] : [-7, 9, -7] }
              }
              transition={{ duration: isPowered ? 0.9 : 1.9, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path
                d="M32 66 C18 68, 12 60, 14 48"
                stroke="#16223B"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M32 66 C18 68, 12 60, 14 48"
                stroke={coreColor}
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.7"
              />
              {/* Flame tip */}
              <motion.path
                d="M14 48 C10 42, 11 35, 16 32 C17 37, 21 39, 19 46 Z"
                fill={isPowered ? palette.success : coreColor}
                animate={
                  reducedMotion
                    ? {}
                    : { scale: isPowered ? [1, 1.35, 1] : [0.9, 1.15, 0.9] }
                }
                transition={{ duration: 0.45, repeat: Infinity }}
                style={{ transformOrigin: '14px 44px' }}
              />
            </motion.g>

            {/* Back wing */}
            <motion.path
              d="M42 48 L22 24 C30 22, 39 26, 46 38 Z"
              fill="url(#sx-dragon-wing)"
              opacity="0.72"
              style={{ transformOrigin: '43px 46px' }}
              animate={
                reducedMotion
                  ? {}
                  : { rotate: isSleeping ? 18 : isAttacking ? -22 : [-8, 10, -8] }
              }
              transition={{ duration: isPowered ? 0.5 : 1.3, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Horns */}
            <path d="M51 30 L43 13 L56 26 Z" fill={wingColor} />
            <path d="M62 29 L62 11 L69 27 Z" fill={coreColor} />

            {/* Chibi Body */}
            <ellipse
              cx="50"
              cy="60"
              rx="20"
              ry="19"
              fill="url(#sx-dragon-body)"
              stroke={coreColor}
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />

            {/* Belly glowing scale plate */}
            <path
              d="M48 48 C58 48, 63 56, 61 68 C55 72, 47 72, 44 65 C43 58, 44 50, 48 48 Z"
              fill="url(#sx-dragon-belly)"
              opacity="0.88"
            />

            {/* Cute Head */}
            <ellipse
              cx="59"
              cy="41"
              rx="21"
              ry="17"
              fill="url(#sx-dragon-body)"
              stroke={coreColor}
              strokeOpacity={isPowered ? '0.9' : '0.55'}
              strokeWidth={isPowered ? '2.2' : '1.5'}
            />

            {/* Snout */}
            <ellipse
              cx="77"
              cy="45"
              rx="9"
              ry="7"
              fill="#16223B"
              stroke={coreColor}
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />

            {/* Front wing */}
            <motion.path
              d="M40 53 L17 33 C28 31, 37 35, 45 44 Z"
              fill="url(#sx-dragon-wing)"
              style={{ transformOrigin: '43px 51px' }}
              animate={
                reducedMotion
                  ? {}
                  : { rotate: isSleeping ? 22 : isAttacking ? -28 : [-10, 14, -10] }
              }
              transition={{ duration: isPowered ? 0.45 : 1.2, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Expression / Eyes */}
            {isSleeping ? (
              <path
                d="M57 38 Q62 42 67 38"
                stroke={coreColor}
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
            ) : isError ? (
              <>
                <path
                  d="M56 33 L67 39"
                  stroke={palette.error}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="62" cy="40" r="3" fill={palette.error} />
              </>
            ) : isCelebrating ? (
              <path
                d="M57 40 Q62 33 67 40"
                stroke={palette.success}
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
            ) : (
              <>
                <ellipse
                  cx="62"
                  cy="38"
                  rx="4.6"
                  ry={isAttacking ? '3.4' : '5.2'}
                  fill={isPowered ? palette.success : coreColor}
                />
                <circle cx="63.5" cy="36.2" r="1.7" fill="#FFFFFF" />
              </>
            )}

            {/* Attacking mouth flame core */}
            {isAttacking && (
              <motion.ellipse
                cx="85"
                cy="46"
                rx="6"
                ry="4.5"
                fill="#FFFFFF"
                initial={{ scale: 0.4, opacity: 1 }}
                animate={{ scale: [1, 1.8, 0.4], opacity: [1, 0.9, 0] }}
                transition={{ duration: 0.24 }}
              />
            )}

            {/* Subtle cheek glow */}
            <circle cx="71" cy="47" r="2.2" fill={wingColor} opacity="0.45" />

            {/* Little feet */}
            <ellipse cx="44" cy="78" rx="6" ry="3.5" fill="#16223B" stroke={coreColor} strokeOpacity="0.4" />
            <ellipse cx="59" cy="78" rx="6" ry="3.5" fill="#16223B" stroke={coreColor} strokeOpacity="0.4" />
          </svg>
        </motion.div>
      </div>
    );
  }
);
