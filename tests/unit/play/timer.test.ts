import { describe, expect, it } from 'vitest';
import { visibilityAction } from '@/play/timer';

describe('visibilityAction', () => {
  it('pauses when hidden and resumes when visible', () => {
    expect(visibilityAction(true, 123)).toEqual({ type: 'pause', now: 123 });
    expect(visibilityAction(false, 456)).toEqual({ type: 'resume', now: 456 });
  });
});
