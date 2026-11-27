const WARN_AT = 10;

function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * The question's countdown, shown only while the question is being answered. The visible clock is
 * not a live region; the live region's text changes once per question, so screen readers hear
 * "10 seconds left" and nothing else. When time runs out the question moves straight to its
 * feedback, whose focused heading ("Time is up") is what is heard at 0 s.
 */
export function Countdown({ remainingMs }: { remainingMs: number }) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const low = seconds <= WARN_AT;
  const announcement = low ? `${WARN_AT} seconds left` : '';
  return (
    <div className="flex items-center">
      <div
        role="timer"
        aria-label={`Time left: ${seconds} ${seconds === 1 ? 'second' : 'seconds'}`}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 px-3 font-semibold tabular-nums ${
          low ? 'border-danger text-danger' : 'border-control'
        }`}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2 2M9 2h6" />
        </svg>
        <span aria-hidden="true">{clock(seconds)}</span>
      </div>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
