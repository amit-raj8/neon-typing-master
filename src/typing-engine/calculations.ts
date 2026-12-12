import type { KeyStats, TimelineSample, VelocityTier } from '../types';

/**
 * SyntaxX Typing Engine Calculation Rules:
 * - WPM = (correct credited characters / 5) / elapsed minutes
 * - Raw WPM = (all entered characters / 5) / elapsed minutes
 * - Accuracy = (correct character attempts / total character attempts) * 100
 * - Consistency = max(0, min(100, 100 - (coefficientOfVariation * 100)))
 * All functions guard against division by zero, NaN, negative, or Infinity outputs.
 */

export function calculateWpm(correctChars: number, elapsedSeconds: number): number {
  if (!Number.isFinite(correctChars) || !Number.isFinite(elapsedSeconds)) return 0;
  if (correctChars <= 0 || elapsedSeconds < 0.25) return 0;
  const minutes = elapsedSeconds / 60;
  const wpm = correctChars / 5 / minutes;
  return Math.max(0, Math.min(400, Math.round(wpm * 10) / 10));
}

export function calculateRawWpm(totalEnteredChars: number, elapsedSeconds: number): number {
  if (!Number.isFinite(totalEnteredChars) || !Number.isFinite(elapsedSeconds)) return 0;
  if (totalEnteredChars <= 0 || elapsedSeconds < 0.25) return 0;
  const minutes = elapsedSeconds / 60;
  const raw = totalEnteredChars / 5 / minutes;
  return Math.max(0, Math.min(500, Math.round(raw * 10) / 10));
}

export function calculateAccuracy(correctAttempts: number, totalAttempts: number): number {
  if (!Number.isFinite(correctAttempts) || !Number.isFinite(totalAttempts)) return 100;
  if (totalAttempts <= 0) return 100;
  const pct = (Math.max(0, correctAttempts) / totalAttempts) * 100;
  return Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
}

export function calculateConsistency(samples: TimelineSample[]): number {
  if (samples.length < 2) return 100;
  const values = samples.map((s) => s.wpm).filter((v) => Number.isFinite(v) && v >= 0);
  if (values.length < 2) return 100;
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  if (mean <= 0) return 100;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / mean;
  return Math.max(0, Math.min(100, Math.round((1 - cv) * 1000) / 10));
}

export function getVelocityTier(wpm: number): VelocityTier {
  if (wpm > 120) {
    return { id: 'overdrive', label: 'Overdrive', minWpm: 121, intensity: 1, color: '#FF4757' };
  }
  if (wpm >= 91) {
    return { id: 'hyperdrive', label: 'Hyperdrive', minWpm: 91, intensity: 0.8, color: '#8B5CF6' };
  }
  if (wpm >= 61) {
    return { id: 'high', label: 'High Velocity', minWpm: 61, intensity: 0.6, color: '#00FF9D' };
  }
  if (wpm >= 31) {
    return { id: 'energized', label: 'Energized', minWpm: 31, intensity: 0.35, color: '#00E5FF' };
  }
  return { id: 'calm', label: 'Calm', minWpm: 0, intensity: 0.15, color: '#64748B' };
}

export const COMBO_MILESTONES: Array<{ count: number; label: string }> = [
  { count: 100, label: 'Beyond Human!' },
  { count: 50, label: 'Legendary!' },
  { count: 30, label: 'Godlike!' },
  { count: 20, label: 'Unstoppable!' },
  { count: 10, label: 'On Fire!' },
  { count: 5, label: 'Nice!' },
];

export function getComboMilestone(combo: number): string | null {
  const match = COMBO_MILESTONES.find((m) => m.count === combo);
  return match ? match.label : null;
}

export function getTopMistypedChars(
  keyStats: Record<string, KeyStats>,
  limit = 6
): Array<{ char: string; errors: number; attempts: number; accuracy: number }> {
  return Object.entries(keyStats)
    .filter(([, s]) => s.errors > 0)
    .map(([char, s]) => ({
      char,
      errors: s.errors,
      attempts: s.attempts,
      accuracy: calculateAccuracy(s.attempts - s.errors, s.attempts),
    }))
    .sort((a, b) => b.errors - a.errors || a.accuracy - b.accuracy)
    .slice(0, limit);
}

export function getPerformanceFeedback(wpm: number, accuracy: number): string {
  if (wpm >= 120 && accuracy >= 96) return 'Overdrive mastery. Precision and velocity are firing in complete sync.';
  if (wpm >= 95 && accuracy >= 95) return 'Hyperdrive pace! You are shredding words with surgical control.';
  if (wpm >= 70 && accuracy >= 94) return 'High-velocity flow. Stay relaxed and push past your next ceiling.';
  if (accuracy < 90) return 'Accuracy dipped under pressure. Try Smart Practice to lock in weak keys.';
  if (wpm >= 45) return 'Solid rhythm building nicely. Keep your eyes scanning one word ahead.';
  return 'Clean foundation. Consistency beats speed—your pace will surge naturally.';
}
