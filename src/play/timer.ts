import { useEffect } from 'react';
import type { SessionAction, SessionState } from './session';

const TICK_MS = 250;

/** Hiding the page pauses the question's clock; showing it again resumes. */
export function visibilityAction(hidden: boolean, now: number): SessionAction {
  return hidden ? { type: 'pause', now } : { type: 'resume', now };
}

/**
 * Drives a session's clock: while the countdown runs it dispatches `tick` every 250 ms, and while a
 * question is being answered it pauses and resumes the session as the page is hidden and shown.
 */
export function useCountdown(state: SessionState, dispatch: (action: SessionAction) => void): void {
  const ticking = state.timer?.running === true;
  const answering = state.phase === 'answering';

  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => dispatch({ type: 'tick', now: Date.now() }), TICK_MS);
    return () => clearInterval(id);
  }, [ticking, dispatch]);

  useEffect(() => {
    if (!answering) return;
    const onChange = () => dispatch(visibilityAction(document.hidden, Date.now()));
    if (document.hidden) onChange();
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [answering, dispatch]);
}
