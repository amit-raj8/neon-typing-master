import { motion } from 'framer-motion';
import { Flame, Heart, Play, RotateCcw, Shield, Swords, Zap } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { soundEngine } from '../audio-engine/SoundEngine';
import { generateArcadeWord } from '../data/words';
import { particleEngine } from '../particle-engine/ParticleEngine';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';
import { THEMES } from '../themes';

const BOSSES = [
  { name: 'Aegis Core', title: 'Protocol Guardian', maxHp: 220, accent: '#00E5FF', shape: 'hex' },
  { name: 'Vortex Sentinel', title: 'Gravity Warden', maxHp: 320, accent: '#8B5CF6', shape: 'diamond' },
  { name: 'Chrono Leviathan', title: 'Entropy Engine', maxHp: 440, accent: '#FF6B2B', shape: 'ring' },
  { name: 'Apex Overlord', title: 'Syntax Sovereign', maxHp: 580, accent: '#FF4757', shape: 'crown' },
] as const;

export default function BossBattleMode() {
  const settings = useSyntaxXStore((s) => s.settings);
  const palette = THEMES[settings.theme];

  const [status, setStatus] = useState<'idle' | 'playing' | 'victory' | 'defeat'>('idle');
  const [bossIdx, setBossIdx] = useState(0);
  const [bossHp, setBossHp] = useState<number>(BOSSES[0].maxHp);
  const [playerHp, setPlayerHp] = useState(100);
  const [targetWord, setTargetWord] = useState('strike');
  const [typed, setTyped] = useState('');
  const [combo, setCombo] = useState(0);
  const [damageFlash, setDamageFlash] = useState<{ text: string; crit: boolean; id: number } | null>(null);
  const [bossHit, setBossHit] = useState(false);

  const bossRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const flashIdRef = useRef(0);

  const boss = BOSSES[bossIdx % BOSSES.length];

  const startBattle = useCallback((idx = 0) => {
    const b = BOSSES[idx % BOSSES.length];
    setBossIdx(idx);
    setBossHp(b.maxHp);
    setPlayerHp(100);
    setCombo(0);
    setTyped('');
    setTargetWord(generateArcadeWord(idx + 2));
    setStatus('playing');
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, []);

  const triggerBossExplosion = (big: boolean) => {
    const rect = bossRef.current?.getBoundingClientRect();
    if (!rect || settings.performanceMode || settings.reducedMotion) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (big) {
      particleEngine.emitCelebration([boss.accent, palette.primary, palette.success]);
      particleEngine.emitShockwave(cx, cy, boss.accent, 420, 4);
    } else {
      particleEngine.emitShockwave(cx, cy, boss.accent, 210, 2.5);
      particleEngine.emitCaretSparks(cx, cy, boss.accent, 22);
    }
  };

  const handleChange = (raw: string) => {
    if (status !== 'playing') return;
    const val = raw.replace(/\s+/g, '');

    if (val === targetWord) {
      const nextCombo = combo + 1;
      const isCrit = nextCombo >= 3 && nextCombo % 3 === 0;
      const baseDmg = targetWord.length * 9 + 14;
      const dmg = Math.round(baseDmg * (isCrit ? 1.8 : 1));
      soundEngine.playBossDamage(isCrit);
      setBossHit(true);
      setTimeout(() => setBossHit(false), 180);
      setDamageFlash({
        text: isCrit ? `CRIT -${dmg}!` : `-${dmg}`,
        crit: isCrit,
        id: ++flashIdRef.current,
      });

      const nextHp = Math.max(0, bossHp - dmg);
      setBossHp(nextHp);
      setCombo(nextCombo);
      setTyped('');

      if (nextHp <= 0) {
        triggerBossExplosion(true);
        if (bossIdx + 1 >= BOSSES.length) {
          setStatus('victory');
        } else {
          setTimeout(() => startBattle(bossIdx + 1), 950);
        }
      } else {
        triggerBossExplosion(false);
        setTargetWord(generateArcadeWord(bossIdx + 2));
      }
      return;
    }

    // Check error on newest character
    if (val.length > typed.length) {
      const idx = val.length - 1;
      if (val[idx] !== targetWord[idx]) {
        soundEngine.playError();
        setCombo(0);
        const counterDmg = 8 + bossIdx * 3;
        setPlayerHp((h) => {
          const nh = Math.max(0, h - counterDmg);
          if (nh <= 0) setStatus('defeat');
          return nh;
        });
      } else {
        soundEngine.playKeypress();
      }
    }
    setTyped(val);
  };

  const hpPct = Math.max(0, Math.min(100, (bossHp / boss.maxHp) * 100));

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
        className="relative glass-panel rounded-3xl p-6 sm:p-10 overflow-hidden cursor-text"
      >
        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleChange(e.target.value)}
          aria-label="Boss battle typing input"
          className="absolute opacity-0 w-1 h-1 pointer-events-none"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />

        {/* Boss Header + Health */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[var(--sx-text-dim)]">
              Boss {bossIdx + 1} / {BOSSES.length} • {boss.title}
            </span>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[var(--sx-text)]">
              {boss.name}
            </h2>
          </div>

          <div className="flex items-center gap-3 text-sm font-mono-typing">
            <span className="flex items-center gap-1.5 text-[var(--sx-secondary)]">
              <Flame className="w-4 h-4" /> {combo}x
            </span>
            <span className="flex items-center gap-1.5 text-[var(--sx-error)]">
              <Heart className="w-4 h-4 fill-current" /> {playerHp}%
            </span>
          </div>
        </div>

        {/* Boss HP bar */}
        <div className="h-3 rounded-full bg-[var(--sx-bg)] border border-[var(--sx-border)] overflow-hidden mb-8">
          <div
            className="h-full transition-all duration-200 rounded-full"
            style={{
              width: `${hpPct}%`,
              background: `linear-gradient(90deg, ${boss.accent}, ${palette.secondary})`,
              boxShadow: `0 0 18px ${boss.accent}88`,
            }}
          />
        </div>

        {/* Animated Boss Core */}
        <div className="relative flex flex-col items-center justify-center py-6">
          {damageFlash && (
            <motion.span
              key={damageFlash.id}
              initial={{ opacity: 1, y: 0, scale: 1.1 }}
              animate={{ opacity: 0, y: -38, scale: 0.9 }}
              transition={{ duration: 0.6 }}
              className={`absolute top-0 font-heading font-bold ${
                damageFlash.crit ? 'text-2xl text-[var(--sx-warning)]' : 'text-xl text-[var(--sx-primary)]'
              }`}
            >
              {damageFlash.text}
            </motion.span>
          )}

          <motion.div
            ref={bossRef}
            animate={
              bossHit
                ? { scale: [1, 0.88, 1.05, 1], x: [0, -8, 8, 0] }
                : { y: [0, -10, 0] }
            }
            transition={
              bossHit
                ? { duration: 0.18 }
                : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
            }
            className="w-32 h-32 sm:w-36 sm:h-36 rounded-3xl flex items-center justify-center relative"
            style={{
              background: `radial-gradient(circle, ${boss.accent}35, transparent 70%)`,
              border: `2px solid ${boss.accent}99`,
              boxShadow: `0 0 42px ${boss.accent}44`,
            }}
          >
            {boss.shape === 'hex' && <Shield className="w-16 h-16" style={{ color: boss.accent }} />}
            {boss.shape === 'diamond' && <Zap className="w-16 h-16" style={{ color: boss.accent }} />}
            {boss.shape === 'ring' && <Flame className="w-16 h-16" style={{ color: boss.accent }} />}
            {boss.shape === 'crown' && <Swords className="w-16 h-16" style={{ color: boss.accent }} />}
          </motion.div>

          {/* Attack Word Prompt */}
          {status === 'playing' && (
            <div className="mt-8 text-center">
              <div className="inline-flex items-center px-6 py-3 rounded-2xl bg-[var(--sx-bg)]/80 border border-[var(--sx-border-strong)] font-mono-typing text-2xl sm:text-3xl font-bold tracking-wide">
                {targetWord.split('').map((ch, idx) => {
                  let cls = 'text-[var(--sx-text-dim)]';
                  if (idx < typed.length) {
                    cls = typed[idx] === ch ? 'text-[var(--sx-success)]' : 'text-[var(--sx-error)] underline';
                  }
                  return (
                    <span key={idx} className={cls}>
                      {ch}
                    </span>
                  );
                })}
              </div>
              <p className="text-xs text-[var(--sx-text-muted)] mt-3">
                Complete the word to attack • Every 3rd streak fires a CRITICAL strike
              </p>
            </div>
          )}
        </div>

        {/* Status Overlay */}
        {status !== 'playing' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[var(--sx-bg)]/78 backdrop-blur-sm text-center p-6">
            {status === 'victory' ? (
              <>
                <h2 className="font-heading font-bold text-3xl text-[var(--sx-success)]">
                  All Bosses Defeated!
                </h2>
                <p className="text-sm text-[var(--sx-text-dim)] mt-2 mb-6">
                  You conquered the SyntaxX gauntlet. Ready for another run?
                </p>
              </>
            ) : status === 'defeat' ? (
              <>
                <h2 className="font-heading font-bold text-3xl text-[var(--sx-error)]">
                  Defeated by {boss.name}
                </h2>
                <p className="text-sm text-[var(--sx-text-dim)] mt-2 mb-6">
                  Keep accuracy sharp to dodge enemy counter-attacks.
                </p>
              </>
            ) : (
              <>
                <h2 className="font-heading font-bold text-3xl text-[var(--sx-text)]">
                  Boss Battle Mode
                </h2>
                <p className="text-sm text-[var(--sx-text-dim)] max-w-md mt-2 mb-6">
                  Face 4 escalating bosses. Type words cleanly to launch plasma strikes. Mistakes trigger enemy counter-attacks.
                </p>
              </>
            )}
            <button
              type="button"
              onClick={() => startBattle(0)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-heading font-semibold text-sm text-[#08090D] cursor-pointer hover:brightness-110 transition-all"
              style={{
                background: `linear-gradient(135deg, ${palette.primary}, ${palette.success})`,
                boxShadow: `0 0 24px ${palette.primary}44`,
              }}
            >
              {status === 'idle' ? <Play className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
              {status === 'idle' ? 'Start Battle' : 'Fight Again'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
