import { Code2, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio-engine/SoundEngine';
import { DEV_LANGUAGES, getSnippet } from '../data/codeSnippets';
import { particleEngine } from '../particle-engine/ParticleEngine';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';
import { THEMES } from '../themes';
import type { DifficultyLevel } from '../types';
import { calculateAccuracy, calculateWpm } from '../typing-engine/calculations';

const KEYWORDS = new Set([
  'function', 'const', 'let', 'var', 'return', 'export', 'import', 'from', 'async',
  'await', 'try', 'catch', 'if', 'else', 'for', 'while', 'def', 'class', 'public',
  'static', 'void', 'int', 'string', 'number', 'interface', 'type', 'yield', 'in',
  'SELECT', 'FROM', 'WHERE', 'ORDER', 'BY', 'DESC', 'LIMIT', 'GROUP', 'HAVING',
  'AS', 'COUNT', 'AVG', 'template', 'typename', 'throw', 'new', 'print',
]);

function getSyntaxColor(code: string, idx: number, primary: string, secondary: string): string {
  // Simple fast token coloring for syntax clarity
  const ch = code[idx];
  if ('{}()[]<>:;,'.includes(ch)) return secondary;
  // Check surrounding word
  let start = idx;
  while (start > 0 && /[A-Za-z0-9_]/.test(code[start - 1])) start--;
  let end = idx;
  while (end < code.length && /[A-Za-z0-9_]/.test(code[end])) end++;
  const token = code.slice(start, end);
  if (KEYWORDS.has(token)) return primary;
  return 'var(--sx-text-dim)';
}

export default function DeveloperMode() {
  const settings = useSyntaxXStore((s) => s.settings);
  const devLanguage = useSyntaxXStore((s) => s.devLanguage);
  const devDifficulty = useSyntaxXStore((s) => s.devDifficulty);
  const setDevLanguage = useSyntaxXStore((s) => s.setDevLanguage);
  const setDevDifficulty = useSyntaxXStore((s) => s.setDevDifficulty);
  const palette = THEMES[settings.theme];

  const snippet = useMemo(
    () => getSnippet(devLanguage, devDifficulty),
    [devLanguage, devDifficulty]
  );

  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const reset = useCallback(() => {
    setTyped('');
    setStartedAt(null);
    setDone(false);
    setErrors(0);
    setAttempts(0);
    setElapsed(0);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    reset();
  }, [snippet.id, reset]);

  useEffect(() => {
    if (!startedAt || done) return;
    const id = window.setInterval(() => {
      setElapsed((performance.now() - startedAt) / 1000);
    }, 150);
    return () => window.clearInterval(id);
  }, [startedAt, done]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (done) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      // Insert 2 spaces for clean code indentation
      const next = typed + '  ';
      if (!startedAt) setStartedAt(performance.now());
      setTyped(next);
      soundEngine.playKeypress();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!startedAt) setStartedAt(performance.now());
      const nextIdx = typed.length;
      if (snippet.code[nextIdx] === '\n') {
        // Advance newline and auto-match leading indentation spaces if desired
        let next = typed + '\n';
        let cursor = nextIdx + 1;
        while (snippet.code[cursor] === ' ') {
          next += ' ';
          cursor++;
        }
        setTyped(next);
        soundEngine.playKeypress();
        return;
      }
      setTyped(typed + '\n');
      setAttempts((a) => a + 1);
      setErrors((err) => err + 1);
      soundEngine.playError();
    }
  };

  const handleChange = (val: string) => {
    if (done) return;
    if (!startedAt && val.length > 0) setStartedAt(performance.now());
    if (val.length > snippet.code.length) return;

    if (val.length > typed.length) {
      const idx = val.length - 1;
      setAttempts((a) => a + 1);
      if (val[idx] === snippet.code[idx]) {
        soundEngine.playKeypress();
      } else {
        setErrors((e) => e + 1);
        soundEngine.playError();
      }
    }

    setTyped(val);
    if (val === snippet.code) {
      setDone(true);
      soundEngine.playPersonalBest();
      const rect = editorRef.current?.getBoundingClientRect();
      if (rect && !settings.performanceMode && !settings.reducedMotion) {
        particleEngine.emitShockwave(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          palette.success,
          360,
          3
        );
      }
    }
  };

  let correctChars = 0;
  for (let i = 0; i < Math.min(typed.length, snippet.code.length); i++) {
    if (typed[i] === snippet.code[i]) correctChars++;
  }
  const wpm = calculateWpm(correctChars, elapsed);
  const acc = calculateAccuracy(Math.max(0, attempts - errors), attempts);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-4">
      {/* Language & Difficulty selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {DEV_LANGUAGES.map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => setDevLanguage(lang.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono-typing transition-all cursor-pointer border ${
                devLanguage === lang.id
                  ? 'border-[var(--sx-primary)] bg-[var(--sx-primary)]/15 text-[var(--sx-primary)]'
                  : 'border-[var(--sx-border)] bg-[var(--sx-surface)] text-[var(--sx-text-dim)] hover:text-[var(--sx-text)]'
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5">
          {(['easy', 'medium', 'hard'] as DifficultyLevel[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDevDifficulty(d)}
              className={`px-2.5 py-1 rounded-lg text-[11px] uppercase tracking-wider cursor-pointer border ${
                devDifficulty === d
                  ? 'border-[var(--sx-secondary)] bg-[var(--sx-secondary)]/18 text-[var(--sx-secondary)]'
                  : 'border-[var(--sx-border)] bg-[var(--sx-surface)] text-[var(--sx-text-dim)]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Code Editor Shell */}
      <div
        ref={editorRef}
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
        className="relative glass-panel rounded-3xl overflow-hidden cursor-text"
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--sx-border)] bg-[var(--sx-bg)]/55">
          <div className="flex items-center gap-2 text-xs font-mono-typing text-[var(--sx-text-dim)]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
            <Code2 className="w-3.5 h-3.5 ml-2 text-[var(--sx-primary)]" />
            <span className="text-[var(--sx-text)]">{snippet.title}</span>
            <span className="text-[var(--sx-text-muted)]">
              ({DEV_LANGUAGES.find((l) => l.id === devLanguage)?.ext})
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono-typing tabular-nums">
            <span className="text-[var(--sx-primary)]">{Math.round(wpm)} WPM</span>
            <span className="text-[var(--sx-success)]">{acc.toFixed(1)}%</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                reset();
              }}
              className="inline-flex items-center gap-1 text-[var(--sx-text-dim)] hover:text-[var(--sx-primary)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        <textarea
          ref={inputRef}
          value={typed}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Developer code typing input"
          className="absolute opacity-0 w-1 h-1 pointer-events-none"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />

        <pre className="p-6 sm:p-8 font-mono-typing text-base sm:text-lg leading-relaxed overflow-x-auto select-none whitespace-pre-wrap">
          {snippet.code.split('').map((ch, idx) => {
            const isCaret = idx === typed.length && !done;
            let color = getSyntaxColor(snippet.code, idx, palette.primary, palette.secondary);
            let bg = 'transparent';
            let extra = '';

            if (idx < typed.length) {
              if (typed[idx] === ch) {
                color = 'var(--sx-text)';
              } else {
                color = 'var(--sx-error)';
                bg = 'rgba(255, 71, 87, 0.2)';
              }
            }
            if (isCaret) {
              extra = 'ring-2 ring-[var(--sx-primary)] rounded-[2px]';
            }

            if (ch === '\n') {
              return (
                <span key={idx} className={extra} style={{ backgroundColor: bg }}>
                  <span className="text-[var(--sx-text-muted)] text-xs align-middle">↵</span>
                  {'\n'}
                </span>
              );
            }
            return (
              <span key={idx} className={extra} style={{ color, backgroundColor: bg }}>
                {ch}
              </span>
            );
          })}
        </pre>

        {done && (
          <div className="px-6 py-4 border-t border-[var(--sx-border)] bg-[var(--sx-success)]/10 flex flex-wrap items-center justify-between gap-3">
            <span className="font-heading font-semibold text-sm text-[var(--sx-success)]">
              Snippet compiled cleanly! {Math.round(wpm)} WPM • {acc.toFixed(1)}% accuracy
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                reset();
              }}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[var(--sx-success)] text-[#08090D] cursor-pointer"
            >
              Type Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
