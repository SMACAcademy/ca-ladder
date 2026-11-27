import { describe, expect, it } from 'vitest';
import { deriveProgress } from '@/learning/progress';
import { nextOpenLevel } from '@/ui/play/nextLevel';

const ladder = [{ id: 'T.L01' }, { id: 'T.L02' }, { id: 'T.L03' }, { id: 'T.L04' }];
const empty = deriveProgress([], 0);

describe('nextOpenLevel', () => {
  it('opens the next level when this run passed, before the stored progress has caught up', () => {
    expect(nextOpenLevel(ladder, 'T.L03', empty, true, false)).toBe('T.L04');
  });

  it('stays closed after a failed run unless the level was passed before or everything is unlocked', () => {
    expect(nextOpenLevel(ladder, 'T.L03', empty, false, false)).toBeNull();
    expect(nextOpenLevel(ladder, 'T.L03', empty, false, true)).toBe('T.L04');
    const passedBefore = {
      ...empty,
      levels: { 'T.L03': { levelId: 'T.L03', bestScore: 1, stars: 3 as const, passed: true, attempts: 1, lastAt: 1 } },
    };
    expect(nextOpenLevel(ladder, 'T.L03', passedBefore, false, false)).toBe('T.L04');
  });

  it('has nothing after the last level', () => {
    expect(nextOpenLevel(ladder, 'T.L04', empty, true, false)).toBeNull();
  });
});
