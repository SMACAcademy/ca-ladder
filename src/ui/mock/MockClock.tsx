'use client';

import { useEffect, useRef, useState } from 'react';
import { CONFIG } from '@/learning/config';

/** The warnings, the longest first: 10 minutes, then 1 minute left. */
const WARNINGS = [...CONFIG.mock.clockWarnMs].sort((a, b) => b - a);

/** How many warnings `ms` left has passed: 0 while calm, then 1 ("warn"), then 2 and on (the last). */
const levelOf = (ms: number): number => WARNINGS.filter((w) => ms <= w).length;

const levelName = (level: number): 'calm' | 'warn' | 'last' => (level === 0 ? 'calm' : level < WARNINGS.length ? 'warn' : 'last');

const minutesLeft = (ms: number): string => {
  const minutes = Math.round(ms / 60_000);
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} left`;
};

/**
 * The clock's icon, so a warning never rests on colour alone: a clock while calm, a warning triangle
 * from 10 minutes left and an alert circle from 1 minute left.
 */
function ClockIcon({ level }: { level: 'calm' | 'warn' | 'last' }) {
  return (
    <svg aria-hidden="true" data-icon={level} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {level === 'calm' ? (
        <>
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2 2M9 2h6" />
        </>
      ) : level === 'warn' ? (
        <path d="M12 3 2 20h20L12 3zM12 10v4M12 17h.01" />
      ) : (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v6M12 16.5h.01" />
        </>
      )}
    </svg>
  );
}

/** "17:59", or "1:59:59" from an hour. */
function clockText(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

/** "1 hour 5 minutes 3 seconds", leaving out the parts that are 0 (but never all of them). */
function spokenTime(seconds: number): string {
  const parts: [number, string][] = [
    [Math.floor(seconds / 3600), 'hour'],
    [Math.floor((seconds % 3600) / 60), 'minute'],
    [seconds % 60, 'second'],
  ];
  const said = parts.filter(([n]) => n > 0).map(([n, unit]) => `${n} ${unit}${n === 1 ? '' : 's'}`);
  return said.length > 0 ? said.join(' ') : '0 seconds';
}

/**
 * The paper's time left, read from the deadline (the player passes it in; nothing here counts down,
 * so nothing can pause it). The visible clock is not a live region: a polite announcement is made
 * only when 10 minutes and then 1 minute are left (`CONFIG.mock.clockWarnMs`), as the clock changes colour
 * and its icon (see `ClockIcon`).
 */
export function MockClock({ remainingMs }: { remainingMs: number }) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const level = levelOf(remainingMs);
  const name = levelName(level);
  const [announcement, setAnnouncement] = useState('');
  const previous = useRef(level);

  useEffect(() => {
    // Only a warning passed while the paper is open is announced, not the one it opened at.
    if (level > previous.current) setAnnouncement(minutesLeft(WARNINGS[level - 1] as number));
    previous.current = level;
  }, [level]);

  return (
    <div className="flex items-center">
      <div
        role="timer"
        data-level={name}
        aria-label={`Time left: ${spokenTime(seconds)}`}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 px-3 font-semibold tabular-nums ${
          name === 'last' ? 'border-danger bg-danger text-danger-fg' : name === 'warn' ? 'border-warning-fg bg-warning-bg text-warning-fg' : 'border-control'
        }`}
      >
        <ClockIcon level={name} />
        <span aria-hidden="true">{clockText(seconds)}</span>
      </div>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
