import { describe, expect, it } from 'vitest';
import { paperTimeText } from '@/ui/mock/mockTitles';

describe('paperTimeText', () => {
  it('says the time of a paper in hours, minutes and seconds', () => {
    expect(paperTimeText(7_200_000)).toBe('2 hours');
    expect(paperTimeText(3_600_000)).toBe('1 hour');
    expect(paperTimeText(20 * 72_000)).toBe('24 minutes');
    expect(paperTimeText(60_000)).toBe('1 minute');
    expect(paperTimeText(60 * 72_000)).toBe('1 h 12 min');
    expect(paperTimeText(46 * 72_000)).toBe('55 min 12 s');
    expect(paperTimeText(3 * 72_000 + 3_600_000)).toBe('1 h 3 min 36 s');
  });
});
