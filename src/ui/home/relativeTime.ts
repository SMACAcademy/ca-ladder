import { dayKey } from '@/learning/progress';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * When something happened, as recent activity says it: "Just now", "5 min ago" and "2 h ago" today,
 * "Yesterday", the weekday ("Sun") within the last week, and the date ("12 Oct") before that.
 * Days are local days in `tz`.
 */
export function relativeTime(at: number, now: number, tz?: string): string {
  const ago = Math.max(0, now - at);
  const today = dayKey(now, tz);
  const day = dayKey(at, tz);
  if (day === today) {
    if (ago < MINUTE) return 'Just now';
    if (ago < HOUR) return `${Math.floor(ago / MINUTE)} min ago`;
    return `${Math.floor(ago / HOUR)} h ago`;
  }
  if (day === dayKey(now - DAY, tz)) return 'Yesterday';
  const options = tz === undefined ? {} : { timeZone: tz };
  if (ago < 6 * DAY) return new Date(at).toLocaleDateString('en-GB', { ...options, weekday: 'short' });
  return new Date(at).toLocaleDateString('en-GB', { ...options, day: 'numeric', month: 'short' });
}
