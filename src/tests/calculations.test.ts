import { describe, expect, it } from 'vitest';
import {
  calculateAccuracy,
  calculateConsistency,
  calculateRawWpm,
  calculateWpm,
  getComboMilestone,
  getTopMistypedChars,
  getVelocityTier,
} from '../typing-engine/calculations';
import { generateClassicWords, generateSmartPracticeWords } from '../data/words';

describe('SyntaxX Typing Engine Calculations', () => {
  it('computes WPM accurately and safely guards edge cases', () => {
    expect(calculateWpm(250, 60)).toBe(50);
    expect(calculateWpm(500, 60)).toBe(100);
    expect(calculateWpm(0, 60)).toBe(0);
    expect(calculateWpm(50, 0)).toBe(0);
    expect(calculateWpm(-10, 30)).toBe(0);
    expect(calculateWpm(NaN, 30)).toBe(0);
    expect(calculateWpm(100, 0.1)).toBe(0);
  });

  it('computes Raw WPM correctly', () => {
    expect(calculateRawWpm(300, 60)).toBe(60);
    expect(calculateRawWpm(0, 30)).toBe(0);
  });

  it('computes Accuracy accurately between 0 and 100', () => {
    expect(calculateAccuracy(95, 100)).toBe(95);
    expect(calculateAccuracy(0, 0)).toBe(100);
    expect(calculateAccuracy(10, 0)).toBe(100);
    expect(calculateAccuracy(0, 10)).toBe(0);
    expect(calculateAccuracy(120, 100)).toBe(100);
  });

  it('computes Consistency from timeline samples', () => {
    const steady = [
      { second: 1, wpm: 80, rawWpm: 82, accuracy: 98, errors: 0 },
      { second: 2, wpm: 80, rawWpm: 82, accuracy: 98, errors: 0 },
      { second: 3, wpm: 80, rawWpm: 82, accuracy: 98, errors: 0 },
    ];
    expect(calculateConsistency(steady)).toBe(100);

    const spiky = [
      { second: 1, wpm: 40, rawWpm: 50, accuracy: 90, errors: 1 },
      { second: 2, wpm: 120, rawWpm: 120, accuracy: 99, errors: 1 },
    ];
    expect(calculateConsistency(spiky)).toBeLessThan(60);
  });

  it('maps velocity tiers and combo milestones', () => {
    expect(getVelocityTier(10).id).toBe('calm');
    expect(getVelocityTier(45).id).toBe('energized');
    expect(getVelocityTier(75).id).toBe('high');
    expect(getVelocityTier(105).id).toBe('hyperdrive');
    expect(getVelocityTier(140).id).toBe('overdrive');

    expect(getComboMilestone(5)).toBe('Nice!');
    expect(getComboMilestone(10)).toBe('On Fire!');
    expect(getComboMilestone(20)).toBe('Unstoppable!');
    expect(getComboMilestone(30)).toBe('Godlike!');
    expect(getComboMilestone(50)).toBe('Legendary!');
    expect(getComboMilestone(100)).toBe('Beyond Human!');
    expect(getComboMilestone(7)).toBeNull();
  });

  it('ranks mistyped characters accurately', () => {
    const ranked = getTopMistypedChars({
      a: { attempts: 10, errors: 0, totalTimeMs: 900, timedAttempts: 10 },
      x: { attempts: 5, errors: 3, totalTimeMs: 600, timedAttempts: 5 },
      z: { attempts: 10, errors: 5, totalTimeMs: 1200, timedAttempts: 10 },
    });
    expect(ranked[0].char).toBe('z');
    expect(ranked[1].char).toBe('x');
    expect(ranked.length).toBe(2);
  });

  it('generates classic and smart practice word lists', () => {
    const classic = generateClassicWords({
      subMode: 'words',
      timeSec: 30,
      wordCount: 25,
      difficulty: 'medium',
      includeNumbers: true,
      includePunctuation: true,
      includeCapitalization: true,
      customText: '',
    });
    expect(classic.length).toBe(25);

    const smart = generateSmartPracticeWords(
      {
        keyStats: { q: { attempts: 4, errors: 3, totalTimeMs: 500, timedAttempts: 4 } },
        bigrams: { qu: { attempts: 3, errors: 2 } },
        correctedWords: { quantum: 3 },
        sessionsCompleted: 1,
      },
      20
    );
    expect(smart.length).toBe(20);
  });
});
