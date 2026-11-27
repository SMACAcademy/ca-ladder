import { describe, expect, it } from 'vitest';
import { inFilter, paletteName, paletteState, PALETTE_LABELS, submitWarning } from '@/ui/mock/paletteState';

describe('paletteState', () => {
  it.each([
    [{ answered: false, marked: false, seen: false }, 'not-visited'],
    [{ answered: false, marked: false, seen: true }, 'seen'],
    [{ answered: true, marked: false, seen: true }, 'answered'],
    [{ answered: false, marked: true, seen: true }, 'marked'],
    [{ answered: true, marked: true, seen: true }, 'answered-marked'],
  ] as const)('%o is %s', (q, state) => {
    expect(paletteState(q)).toBe(state);
  });

  it('names each state in words', () => {
    expect(Object.values(PALETTE_LABELS)).toEqual(['Not visited', 'Seen', 'Answered', 'Marked', 'Answered and marked']);
  });

  it('gives every button its full name', () => {
    expect(paletteName(12, 'answered-marked')).toBe('Question 12, answered, marked for review');
    expect(paletteName(3, 'not-visited')).toBe('Question 3, not visited');
    expect(paletteName(4, 'marked')).toBe('Question 4, marked for review');
  });

  it('filters marked and unanswered questions', () => {
    expect(['not-visited', 'seen', 'answered', 'marked', 'answered-marked'].filter((s) => inFilter(s as never, 'marked'))).toEqual(['marked', 'answered-marked']);
    expect(['not-visited', 'seen', 'answered', 'marked', 'answered-marked'].filter((s) => inFilter(s as never, 'unanswered'))).toEqual(['not-visited', 'seen', 'marked']);
  });
});

describe('submitWarning', () => {
  it('says what is left, in words', () => {
    expect(submitWarning(6, 2)).toBe('6 questions are unanswered and 2 questions are marked for review. An unanswered question scores 0, and no answer can be changed once the paper is submitted.');
    expect(submitWarning(1, 0)).toMatch(/^1 question is unanswered\./);
    expect(submitWarning(0, 1)).toMatch(/^1 question is marked for review\./);
  });

  it('is null when nothing is left', () => {
    expect(submitWarning(0, 0)).toBeNull();
  });
});
