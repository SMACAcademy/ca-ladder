import { describe, expect, it } from 'vitest';
import { relativeTime } from '@/ui/home/relativeTime';

const TZ = 'Asia/Kolkata';
// Wednesday 21 October 2026, 18:00 in India.
const NOW = Date.UTC(2026, 9, 21, 12, 30);
const MIN = 60_000;
const HOUR = 60 * MIN;

describe('relativeTime', () => {
  it('counts minutes and hours today', () => {
    expect(relativeTime(NOW - 20_000, NOW, TZ)).toBe('Just now');
    expect(relativeTime(NOW - 5 * MIN, NOW, TZ)).toBe('5 min ago');
    expect(relativeTime(NOW - 2 * HOUR - 10 * MIN, NOW, TZ)).toBe('2 h ago');
  });

  it('names yesterday, then the weekday, then the date', () => {
    // 23:00 yesterday in India is only 19 hours back, but on another day.
    expect(relativeTime(NOW - 19 * HOUR, NOW, TZ)).toBe('Yesterday');
    expect(relativeTime(NOW - 3 * 24 * HOUR, NOW, TZ)).toBe('Sun');
    expect(relativeTime(NOW - 9 * 24 * HOUR, NOW, TZ)).toBe('12 Oct');
  });

  it('treats a time ahead of now as just now', () => {
    expect(relativeTime(NOW + 5 * MIN, NOW, TZ)).toBe('Just now');
  });
});
