/**
 * When (by the mock clock) a stint's time spent was changed, for `answerMock`'s `madeAt`: the time
 * now, but the deadline for a stint begun by the deadline and ended after it (the paper's time ran
 * out on screen), so the time of that last stint is kept. A stint begun after the deadline keeps
 * the time now, so its time is never kept.
 */
export const stintMadeAt = (begunAt: number, now: number, deadline: number): number => (begunAt <= deadline ? Math.min(now, deadline) : now);
