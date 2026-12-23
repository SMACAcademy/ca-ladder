import { describe, expect, it } from 'vitest';
import { EXAMS } from '@/content/exams';
import type { CourseId } from '@/content/types';
import type { StoredEvent } from '@/storage';
import { paperToOpen } from '@/ui/store/examChoice';

const xp = (courseId: CourseId, at: number): StoredEvent => ({ learnerId: 'u1', courseId, type: 'xp', at, payload: { amount: 5, reason: 'answer' } });

describe('paperToOpen', () => {
  const [foundation, intermediate, final] = EXAMS;

  it('opens an exam on its first paper before any of its papers is used', () => {
    expect(paperToOpen(intermediate, [])).toBe('B');
    expect(paperToOpen(final, [xp('A', 1), xp('T', 2)])).toBe('R');
  });

  it('comes back to the paper used last in that exam', () => {
    const events = [xp('Q', 1), xp('L', 2), xp('U', 3), xp('T', 4), xp('D', 5)];
    expect(paperToOpen(foundation, events)).toBe('L');
    expect(paperToOpen(intermediate, events)).toBe('T');
  });
});
