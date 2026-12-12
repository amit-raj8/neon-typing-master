import type { ClassicConfig, DifficultyLevel, SmartPracticeProfile } from '../types';

export const EASY_WORDS = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it', 'for', 'not',
  'on', 'with', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they',
  'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there',
  'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
  'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'into',
  'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now', 'look',
  'only', 'come', 'over', 'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first',
  'well', 'way', 'even', 'new', 'want', 'give', 'most', 'us', 'fast', 'flow', 'type',
  'glow', 'neon', 'void', 'code', 'play', 'star', 'fire', 'wave', 'beat', 'jump', 'run',
  'move', 'spark', 'light', 'dark', 'edge', 'grid', 'core', 'pulse', 'zero', 'next',
];

export const MEDIUM_WORDS = [
  'velocity', 'syntax', 'rhythm', 'matrix', 'phantom', 'circuit', 'vector', 'quantum',
  'browser', 'render', 'canvas', 'shader', 'module', 'stream', 'energy', 'carbon',
  'digital', 'gravity', 'plasma', 'kinetic', 'horizon', 'orbital', 'cipher', 'signal',
  'crystal', 'fragment', 'shatter', 'particle', 'electric', 'thunder', 'cascade',
  'reactor', 'eclipse', 'nebula', 'asteroid', 'dynamic', 'instant', 'precision',
  'focused', 'balance', 'control', 'upgrade', 'stealth', 'overdrive', 'hyper',
  'arcade', 'impact', 'trigger', 'pattern', 'session', 'profile', 'system', 'network',
  'console', 'packet', 'memory', 'buffer', 'thread', 'kernel', 'engine', 'graphics',
  'motion', 'frame', 'shadow', 'mirror', 'portal', 'beacon', 'sector', 'launch',
  'orbit', 'comet', 'pulsar', 'aurora', 'ember', 'blossom', 'frost', 'glacier',
  'voltage', 'photon', 'matrix', 'spectrum', 'terminal', 'compile', 'deploy', 'output',
];

export const HARD_WORDS = [
  'algorithm', 'architecture', 'asynchronous', 'authentication', 'cybernetic',
  'disintegration', 'electromagnetic', 'encryption', 'extrapolate', 'fluorescent',
  'fragmentation', 'gyroscope', 'holographic', 'hypersonic', 'infrastructure',
  'interpolation', 'kaleidoscope', 'labyrinth', 'luminescence', 'manifestation',
  'microprocessor', 'momentum', 'nanotechnology', 'oscillation', 'paradigm',
  'parallelism', 'perseverance', 'phenomenon', 'polymorphism', 'propagation',
  'pseudocode', 'quantization', 'recursion', 'resonance', 'reverberation',
  'semiconductor', 'simultaneous', 'singularity', 'spectroscopy', 'synchronization',
  'telemetry', 'thermodynamics', 'trajectory', 'transcendent', 'turbulence',
  'unstoppable', 'vaporization', 'wavelength', 'acceleration', 'calibration',
];

export const EXPERT_WORDS = [
  'decentralization', 'electroluminescence', 'hyperparameterization',
  'incomprehensible', 'interoperability', 'magnetohydrodynamics',
  'mischaracterization', 'neurotransmission', 'overengineering',
  'photolithography', 'pseudorandomness', 'reconceptualization',
  'spectrophotometer', 'superconductivity', 'synchronistically',
  'telecommunication', 'thermoelectricity', 'unpredictability',
  'acknowledgement', 'counterintuitive', 'extraordinary', 'inconsequential',
  'metamorphosis', 'philosophical', 'quintessential', 'rehabilitation',
  'subterranean', 'transcendence', 'vulnerability', 'unquestionable',
];

export const QUOTES = [
  'Speed is nothing without precision. Find your rhythm, lock into the flow, and let every word shatter cleanly behind you.',
  'Great interfaces feel invisible at full speed. Every keystroke should respond before your mind even questions it.',
  'Momentum builds one clean word at a time. Trust the muscle memory, relax your shoulders, and keep your eyes ahead.',
  'Discipline beats haste in every sprint. Slow down to remove friction, and watch your raw speed rise effortlessly.',
  'The best way to predict the future of the web is to build it with craft, clarity, and relentless attention to detail.',
  'Enter the flow state where hesitation disappears and thoughts stream directly from mind to light.',
];

const PUNCTUATION_MARKS = [',', '.', ';', ':', '!', '?'];

function pickWord(pool: string[]): string {
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getWordPool(difficulty: DifficultyLevel): string[] {
  switch (difficulty) {
    case 'easy':
      return EASY_WORDS;
    case 'medium':
      return [...EASY_WORDS.slice(0, 45), ...MEDIUM_WORDS];
    case 'hard':
      return [...MEDIUM_WORDS, ...HARD_WORDS];
    case 'expert':
      return [...HARD_WORDS, ...EXPERT_WORDS];
  }
}

export function generateClassicWords(config: ClassicConfig): string[] {
  if (config.subMode === 'custom') {
    const cleaned = config.customText.trim().split(/\s+/).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ['syntaxx', 'type', 'destroy', 'repeat'];
  }
  if (config.subMode === 'quotes') {
    const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    return quote.split(/\s+/);
  }

  const targetCount = config.subMode === 'time' ? Math.max(90, config.timeSec * 3) : config.wordCount;
  const pool = getWordPool(config.difficulty);
  const words: string[] = [];

  for (let i = 0; i < targetCount; i++) {
    let w = pickWord(pool);
    if (i > 0 && w === words[i - 1]) {
      w = pickWord(pool);
    }

    if (config.includeNumbers && Math.random() < 0.14) {
      w = String(Math.floor(10 + Math.random() * 9890));
    } else {
      if (config.includeCapitalization && (i === 0 || Math.random() < 0.25)) {
        w = w.charAt(0).toUpperCase() + w.slice(1);
      }
      if (config.includePunctuation && Math.random() < 0.18) {
        const mark = PUNCTUATION_MARKS[Math.floor(Math.random() * PUNCTUATION_MARKS.length)];
        w = `${w}${mark}`;
      }
    }
    words.push(w);
  }

  return words;
}

export function generateSmartPracticeWords(profile: SmartPracticeProfile, count = 30): string[] {
  const allWords = [...new Set([...EASY_WORDS, ...MEDIUM_WORDS, ...HARD_WORDS])];

  // Rank weakest characters by error rate
  const weakChars = Object.entries(profile.keyStats)
    .filter(([k, s]) => k.length === 1 && s.attempts >= 2 && s.errors > 0)
    .sort((a, b) => b[1].errors / b[1].attempts - a[1].errors / a[1].attempts)
    .slice(0, 6)
    .map(([k]) => k.toLowerCase());

  const weakBigrams = Object.entries(profile.bigrams)
    .filter(([, s]) => s.attempts >= 2 && s.errors > 0)
    .sort((a, b) => b[1].errors / b[1].attempts - a[1].errors / a[1].attempts)
    .slice(0, 5)
    .map(([b]) => b.toLowerCase());

  const frequentlyCorrected = Object.entries(profile.correctedWords)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w);

  if (weakChars.length === 0 && weakBigrams.length === 0 && frequentlyCorrected.length === 0) {
    // Baseline balanced calibration words
    return Array.from({ length: count }, () => pickWord(MEDIUM_WORDS));
  }

  const scoredPool = allWords
    .map((word) => {
      let score = 0;
      const lower = word.toLowerCase();
      weakChars.forEach((c, idx) => {
        if (lower.includes(c)) score += 6 - idx;
      });
      weakBigrams.forEach((bg, idx) => {
        if (lower.includes(bg)) score += 8 - idx;
      });
      return { word, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 40)
    .map((item) => item.word);

  const source = [...frequentlyCorrected, ...scoredPool];
  if (source.length === 0) {
    return Array.from({ length: count }, () => pickWord(MEDIUM_WORDS));
  }

  return Array.from({ length: count }, () => pickWord(source));
}

export function generateArcadeWord(level: number): string {
  if (level <= 2) return pickWord(EASY_WORDS);
  if (level <= 4) return pickWord(MEDIUM_WORDS);
  if (level <= 6) return pickWord([...MEDIUM_WORDS, ...HARD_WORDS]);
  return pickWord(HARD_WORDS);
}
