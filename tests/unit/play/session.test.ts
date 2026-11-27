import { describe, expect, it } from 'vitest';
import type { MarkResult, McqQuestion, NumericQuestion, Question, QuestionBase, Response } from '@/content/types';
import { CONFIG } from '@/learning/config';
import type { SessionPlan } from '@/learning/ladder';
import { XP } from '@/learning/xp';
import {
  createSession,
  eventsForAttempt,
  eventsForCompletion,
  reduce,
  summary,
  TIMER_BY_KIND,
  type SessionAction,
  type SessionState,
} from '@/play/session';
import type { EventPayload, Learner } from '@/storage/types';

function base(id: string, kind: Question['kind'], hints = ['h1', 'h2']): QuestionBase {
  return {
    id,
    templateId: `t-${id}`,
    topicId: 'topic',
    conceptId: `c-${id}`,
    kind,
    difficulty: 'medium',
    marks: 2,
    prompt: { text: 'prompt' },
    conventions: [],
    hints,
    working: [],
    explanation: 'because',
  };
}

function mcq(id: string, hints?: string[]): McqQuestion {
  return {
    ...base(id, 'mcq', hints),
    kind: 'mcq',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
      { id: 'c', text: 'C' },
      { id: 'd', text: 'D' },
    ],
    answer: 'b',
    errors: [],
  };
}

function numeric(id: string): NumericQuestion {
  return { ...base(id, 'numeric'), kind: 'numeric', unit: 'plain', answer: 10, tolerance: 0, display: '10', errors: [] };
}

function plan(over: Partial<SessionPlan> = {}): SessionPlan {
  return {
    sessionId: 's1',
    levelId: 'Q05.L07',
    levelKind: 'practice',
    seed: 's1',
    questions: [mcq('q1'), mcq('q2'), mcq('q3')],
    hintsOpen: false,
    passMark: 0.6,
    ...over,
  };
}

const learner: Learner = { id: 'L1', nickname: 'N', courseId: 'A', createdAt: 0, dailyGoalXp: 50, avatar: 0 };

const RIGHT: Response = { kind: 'mcq', option: 'b' };
const WRONG: Response = { kind: 'mcq', option: 'a' };

function run(s: SessionState, ...actions: SessionAction[]): SessionState {
  return actions.reduce(reduce, s);
}

function answered(s: SessionState, response: Response, now: number): SessionState {
  return run(s, { type: 'answer', response, now }, { type: 'next', now: now + 1 });
}

describe('session reducer', () => {
  it('answer moves to feedback and records result', () => {
    const s0 = createSession(plan(), false, 1000);
    expect(s0.phase).toBe('answering');
    expect(s0.index).toBe(0);
    const s1 = reduce(s0, { type: 'answer', response: RIGHT, now: 4000 });
    expect(s1.phase).toBe('feedback');
    expect(s1.attempts).toHaveLength(1);
    expect(s1.attempts[0]).toMatchObject({ questionId: 'q1', response: RIGHT, hintsUsed: 0, ms: 3000, at: 4000 });
    expect(s1.attempts[0]?.result).toMatchObject({ correct: true, score: 2, maxScore: 2 });
    expect(s0.attempts).toHaveLength(0);
  });

  it('answer is ignored unless answering', () => {
    const fb = run(createSession(plan(), false, 0), { type: 'answer', response: RIGHT, now: 10 });
    expect(reduce(fb, { type: 'answer', response: WRONG, now: 20 })).toBe(fb);
  });

  it('next advances, then completes after the last question', () => {
    let s = createSession(plan(), false, 0);
    s = answered(s, RIGHT, 10);
    expect(s).toMatchObject({ index: 1, phase: 'answering', hintsOpen: 0 });
    s = answered(s, RIGHT, 20);
    s = run(s, { type: 'answer', response: RIGHT, now: 30 });
    expect(s.phase).toBe('feedback');
    s = reduce(s, { type: 'next', now: 31 });
    expect(s.phase).toBe('done');
    expect(s.attempts).toHaveLength(3);
    expect(reduce(s, { type: 'answer', response: RIGHT, now: 40 })).toBe(s);
  });

  it('next is ignored while answering', () => {
    const s = createSession(plan(), false, 0);
    expect(reduce(s, { type: 'next', now: 5 })).toBe(s);
  });

  it('hint increments hintsUsed and xp cost applies', () => {
    let s = createSession(plan(), false, 0);
    s = run(s, { type: 'hint', now: 1 }, { type: 'hint', now: 2 });
    expect(s.hintsOpen).toBe(2);
    // no more hints than the question has
    expect(reduce(s, { type: 'hint', now: 3 })).toBe(s);
    s = reduce(s, { type: 'answer', response: RIGHT, now: 5 });
    expect(s.attempts[0]?.hintsUsed).toBe(2);
    const events = eventsForAttempt(s, learner, 0);
    const xp = events.find((e) => e.type === 'xp');
    expect(xp?.payload).toEqual({ amount: XP.answer + XP.firstTry + 2 * XP.hint, reason: 'answer' });
  });

  it('hint is ignored outside answering', () => {
    const s = run(createSession(plan(), false, 0), { type: 'answer', response: RIGHT, now: 5 });
    expect(reduce(s, { type: 'hint', now: 6 })).toBe(s);
  });

  it('hints open in guided levels are not counted', () => {
    let s = createSession(plan({ levelKind: 'guided', hintsOpen: true }), false, 0);
    expect(s.hintsOpen).toBe(2);
    expect(reduce(s, { type: 'hint', now: 1 })).toBe(s);
    s = reduce(s, { type: 'answer', response: RIGHT, now: 5 });
    expect(s.attempts[0]?.hintsUsed).toBe(0);
    s = reduce(s, { type: 'next', now: 6 });
    expect(s.hintsOpen).toBe(2);
  });

  it('timeout counts as wrong attempt', () => {
    const s = run(createSession(plan(), false, 0), { type: 'timeout', now: 7000 });
    const a = s.attempts[0];
    expect(a?.response).toEqual({ kind: 'timeout' });
    expect(a?.result.correct).toBe(false);
    expect(a?.result.score).toBe(0);
    expect(s.phase).toBe('feedback');
  });

  it('pauses timer when hidden', () => {
    const s0 = createSession(plan({ levelKind: 'challenge' }), true, 0);
    expect(s0.timer).toEqual({ remainingMs: (TIMER_BY_KIND.mcq as number) * 1000, running: true, startedAt: 0 });
    const paused = reduce(s0, { type: 'pause', now: 10_000 });
    expect(paused.timer).toMatchObject({ remainingMs: 35_000, running: false });
    // time passing while paused changes nothing
    expect(reduce(paused, { type: 'tick', now: 500_000 })).toBe(paused);
    const resumed = reduce(paused, { type: 'resume', now: 100_000 });
    expect(resumed.timer).toEqual({ remainingMs: 35_000, running: true, startedAt: 100_000 });
    const ticked = reduce(resumed, { type: 'tick', now: 105_000 });
    expect(ticked.timer).toEqual({ remainingMs: 30_000, running: true, startedAt: 105_000 });
    // active time excludes the paused gap
    const done = reduce(ticked, { type: 'answer', response: RIGHT, now: 107_000 });
    expect(done.attempts[0]?.ms).toBe(10_000 + 7000);
  });

  it('tick to zero applies timeout', () => {
    const s0 = createSession(plan({ levelKind: 'challenge' }), true, 0);
    const mid = reduce(s0, { type: 'tick', now: 44_000 });
    expect(mid.phase).toBe('answering');
    const s1 = reduce(mid, { type: 'tick', now: 46_000 });
    expect(s1.phase).toBe('feedback');
    expect(s1.attempts[0]).toMatchObject({ response: { kind: 'timeout' } });
    expect(s1.attempts[0]?.result.correct).toBe(false);
    expect(s1.timer).toMatchObject({ remainingMs: 0, running: false });
  });

  it('an answer that arrives after the deadline is a timeout', () => {
    const s = reduce(createSession(plan({ levelKind: 'challenge' }), true, 0), { type: 'answer', response: RIGHT, now: 50_000 });
    expect(s.attempts[0]?.response).toEqual({ kind: 'timeout' });
  });

  it('timer resets for each question and honours the level override and kind', () => {
    const p = plan({ levelKind: 'challenge', timerSeconds: 20, questions: [mcq('q1'), numeric('q2')] });
    let s = createSession(p, true, 0);
    expect(s.timer?.remainingMs).toBe(20_000);
    s = answered(s, RIGHT, 5000);
    expect(s.timer).toEqual({ remainingMs: 20_000, running: true, startedAt: 5001 });
    const byKind = createSession(plan({ levelKind: 'challenge', questions: [numeric('q1')] }), true, 0);
    expect(byKind.timer?.remainingMs).toBe(90_000);
  });

  it('no timer outside challenge levels', () => {
    expect(createSession(plan({ levelKind: 'practice' }), true, 0).timer).toBeNull();
    expect(createSession(plan({ levelKind: 'challenge' }), false, 0).timer).toBeNull();
    const longQ: Question = { ...base('l1', 'long'), kind: 'long', steps: [{ text: 's', marks: 2 }] };
    expect(createSession(plan({ levelKind: 'challenge', questions: [longQ] }), true, 0).timer).toBeNull();
    // a pause without a timer still banks active time
    const s = run(
      createSession(plan(), false, 0),
      { type: 'pause', now: 4000 },
      { type: 'resume', now: 9000 },
      { type: 'answer', response: RIGHT, now: 10_000 },
    );
    expect(s.attempts[0]?.ms).toBe(5000);
  });

  it('resume from attempts starts at next unanswered', () => {
    const first = answered(createSession(plan(), false, 0), RIGHT, 10);
    const resumed = createSession(plan(), false, 5000, first.attempts);
    expect(resumed.index).toBe(1);
    expect(resumed.phase).toBe('answering');
    expect(resumed.attempts).toEqual(first.attempts);
    const all = createSession(plan(), false, 5000, answered(answered(first, RIGHT, 20), WRONG, 30).attempts);
    expect(all.phase).toBe('done');
  });

  it('try_similar opens an unscored practice question', () => {
    const s0 = createSession(plan(), false, 0);
    expect(reduce(s0, { type: 'try_similar', question: mcq('p1') })).toBe(s0);
    const fb = reduce(s0, { type: 'answer', response: WRONG, now: 10 });
    const withPractice = reduce(fb, { type: 'try_similar', question: mcq('p1') });
    expect(withPractice.practice?.question.id).toBe('p1');
    expect(withPractice.attempts).toEqual(fb.attempts);
    expect(withPractice.index).toBe(fb.index);
    const marked = reduce(withPractice, { type: 'practice_answer', response: RIGHT, now: 20 });
    expect(marked.practice?.result?.correct).toBe(true);
    expect(marked.attempts).toEqual(fb.attempts);
    expect(summary(marked).score).toBe(0);
    // a practice question is answered once
    expect(reduce(marked, { type: 'practice_answer', response: WRONG, now: 21 })).toBe(marked);
    expect(reduce(marked, { type: 'next', now: 30 }).practice).toBeUndefined();
    expect(reduce(s0, { type: 'practice_answer', response: RIGHT, now: 1 })).toBe(s0);
  });
});

describe('summary', () => {
  it('scores, passes and awards stars', () => {
    let s = createSession(plan(), false, 0);
    s = answered(s, RIGHT, 1);
    s = answered(s, RIGHT, 2);
    s = answered(s, WRONG, 3);
    expect(summary(s)).toMatchObject({ score: 4, max: 6, passed: true, stars: 1 });
    const unanswered = answered(createSession(plan(), false, 0), RIGHT, 1);
    expect(summary(unanswered)).toMatchObject({ score: 2, max: 6, passed: false, stars: 0 });
  });

  it('is not passed when there is nothing to score', () => {
    expect(summary(createSession(plan({ questions: [] }), false, 0))).toMatchObject({
      score: 0,
      max: 0,
      passed: false,
      stars: 0,
    });
  });

  it('summary netNegative for mcq-only plan', () => {
    let s = createSession(plan({ questions: [mcq('q1'), mcq('q2'), mcq('q3'), mcq('q4')] }), false, 0);
    s = answered(s, RIGHT, 1);
    s = answered(s, RIGHT, 2);
    s = answered(s, WRONG, 3);
    s = answered(s, WRONG, 4);
    expect(summary(s).netNegative).toBeCloseTo(1.5);
    const mixed = createSession(plan({ questions: [mcq('q1'), numeric('q2')] }), false, 0);
    expect('netNegative' in summary(mixed)).toBe(false);
  });

  it('netNegative ignores skips and timeouts', () => {
    let s = createSession(plan({ questions: [mcq('q1'), mcq('q2'), mcq('q3'), mcq('q4')] }), false, 0);
    s = answered(s, RIGHT, 1);
    s = answered(s, { kind: 'skip' }, 2);
    s = run(s, { type: 'timeout', now: 3 }, { type: 'next', now: 4 });
    s = answered(s, WRONG, 5);
    expect(summary(s).netNegative).toBeCloseTo(0.75);
  });
});

describe('events', () => {
  it('eventsForAttempt maps an attempt and its xp', () => {
    let s = createSession(plan(), false, 0);
    s = reduce(s, { type: 'answer', response: RIGHT, now: 2500 });
    const [attempt, xp, ...rest] = eventsForAttempt(s, learner, 0);
    expect(rest).toEqual([]);
    expect(attempt).toEqual({
      learnerId: 'L1',
      courseId: 'A',
      type: 'attempt',
      at: 2500,
      payload: {
        sessionId: 's1',
        levelId: 'Q05.L07',
        questionId: 'q1',
        templateId: 't-q1',
        topicId: 'topic',
        conceptId: 'c-q1',
        kind: 'mcq',
        difficulty: 'medium',
        response: RIGHT,
        result: s.attempts[0]?.result as MarkResult,
        hintsUsed: 0,
        ms: 2500,
      } satisfies EventPayload['attempt'],
    });
    expect(xp).toMatchObject({
      type: 'xp',
      at: 2500,
      learnerId: 'L1',
      courseId: 'A',
      payload: { amount: 15, reason: 'answer' },
    });
  });

  it('a wrong answer writes no xp event', () => {
    const s = reduce(createSession(plan(), false, 0), { type: 'answer', response: WRONG, now: 10 });
    expect(eventsForAttempt(s, learner, 0).map((e) => e.type)).toEqual(['attempt']);
  });

  it('level pass xp only on first pass', () => {
    const one = plan({ questions: [mcq('q1')] });
    const s = answered(createSession(one, false, 0), RIGHT, 100);
    const first = eventsForCompletion(s, learner, false);
    expect(first.map((e) => e.type)).toEqual(['level_result', 'xp']);
    expect(first[0]?.payload).toEqual({
      sessionId: 's1',
      levelId: 'Q05.L07',
      score: 2,
      max: 2,
      passed: true,
      stars: 3,
      questionIds: ['q1'],
    });
    expect(first[1]?.payload).toEqual({ amount: XP.levelPass, reason: 'level_pass' });
    expect(first[0]).toMatchObject({ at: 100, learnerId: 'L1', courseId: 'A' });
    expect(eventsForCompletion(s, learner, true).map((e) => e.type)).toEqual(['level_result']);

    const failed = answered(createSession(one, false, 0), WRONG, 100);
    expect(eventsForCompletion(failed, learner, false).map((e) => e.type)).toEqual(['level_result']);

    const challenge = answered(createSession({ ...one, levelKind: 'challenge' }, false, 0), RIGHT, 100);
    expect(eventsForCompletion(challenge, learner, false)[1]?.payload).toEqual({
      amount: XP.challengePass,
      reason: 'challenge_pass',
    });
  });

  it('a practice set writes its attempts and xp but no level result or pass bonus', () => {
    const practice = plan({ levelId: 'practice:concept:Q05:c1', questions: [mcq('q1')] });
    const s = answered(createSession(practice, false, 0), RIGHT, 100);
    expect(eventsForAttempt(s, learner, 0).map((e) => e.type)).toEqual(['attempt', 'xp']);
    expect(eventsForCompletion(s, learner, false)).toEqual([]);
  });

  it('a mock paper level writes no level result or pass bonus either', () => {
    const s = answered(createSession(plan({ levelId: 'mock:m1', questions: [mcq('q1')] }), false, 0), RIGHT, 100);
    expect(eventsForCompletion(s, learner, false)).toEqual([]);
  });

  it('a daily mission or challenge writes only its bonus, and only when asked for and earned', () => {
    const daily = plan({ levelId: 'practice:mission:A:2026-10-20', questions: [mcq('q1'), mcq('q2')] });
    const half = answered(answered(createSession(daily, false, 0), RIGHT, 100), WRONG, 200);
    expect(eventsForCompletion(half, learner, false)).toEqual([]);
    expect(eventsForCompletion(half, learner, false, { dailyBonus: 'mission_bonus' })).toEqual([
      { learnerId: 'L1', courseId: 'A', type: 'xp', at: 200, payload: { amount: CONFIG.daily.bonus.mission, reason: 'mission_bonus' } },
    ]);
    const challenge = eventsForCompletion(half, learner, false, { dailyBonus: 'challenge_bonus' });
    expect(challenge[0]?.payload).toEqual({ amount: CONFIG.daily.bonus.challenge, reason: 'challenge_bonus' });

    const under = answered(answered(createSession(daily, false, 0), WRONG, 100), RIGHT, 200);
    const third = plan({ levelId: daily.levelId, questions: [mcq('q1'), mcq('q2'), mcq('q3')] });
    const low = answered(answered(answered(createSession(third, false, 0), RIGHT, 100), WRONG, 200), WRONG, 300);
    expect(eventsForCompletion(under, learner, false, { dailyBonus: 'mission_bonus' })).toHaveLength(1);
    expect(eventsForCompletion(low, learner, false, { dailyBonus: 'mission_bonus' })).toEqual([]);

    const none = reduce(createSession(daily, false, 0), { type: 'stop', now: 50 });
    expect(eventsForCompletion(none, learner, false, { dailyBonus: 'mission_bonus' })).toEqual([]);
  });
});

describe('append', () => {
  it('append continues a finished session', () => {
    let s = createSession(plan({ questions: [mcq('q1'), mcq('q2')] }), false, 0);
    s = answered(s, RIGHT, 10);
    s = answered(s, RIGHT, 20);
    expect(s.phase).toBe('done');
    const more = [mcq('q3'), mcq('q4')];
    const next = reduce(s, { type: 'append', questions: more, now: 30 });
    expect(next.phase).toBe('answering');
    expect(next.index).toBe(2);
    expect(next.plan.questions.map((q) => q.id)).toEqual(['q1', 'q2', 'q3', 'q4']);
    expect(next.attempts).toHaveLength(2);
    expect(s.plan.questions).toHaveLength(2);
    const after = run(next, { type: 'answer', response: RIGHT, now: 40 });
    expect(after.attempts.map((a) => a.questionId)).toEqual(['q1', 'q2', 'q3']);
    expect(eventsForAttempt(after, learner, 2).some((e) => e.type === 'attempt')).toBe(true);
  });

  it('append while answering or in feedback only extends the plan', () => {
    const s0 = createSession(plan({ questions: [mcq('q1')] }), false, 0);
    const added = reduce(s0, { type: 'append', questions: [mcq('q2')], now: 5 });
    expect(added).toMatchObject({ index: 0, phase: 'answering' });
    expect(added.plan.questions.map((q) => q.id)).toEqual(['q1', 'q2']);
    const fb = run(added, { type: 'answer', response: RIGHT, now: 10 });
    const more = reduce(fb, { type: 'append', questions: [mcq('q3')], now: 11 });
    expect(more).toMatchObject({ index: 0, phase: 'feedback' });
    expect(more.plan.questions.map((q) => q.id)).toEqual(['q1', 'q2', 'q3']);
    expect(reduce(more, { type: 'next', now: 11 })).toMatchObject({ index: 1, phase: 'answering' });
  });

  it('append restarts a finished timed session at the given time with the full allowance', () => {
    let s = createSession(plan({ levelKind: 'challenge', questions: [mcq('q1')] }), true, 0);
    s = answered(s, RIGHT, 10_000);
    expect(s.phase).toBe('done');
    const next = reduce(s, { type: 'append', questions: [mcq('q2')], now: 500_000 });
    expect(next).toMatchObject({ phase: 'answering', index: 1, activeMs: 0, activeSince: 500_000, questionStartedAt: 500_000 });
    expect(next.timer).toEqual({ remainingMs: (TIMER_BY_KIND.mcq as number) * 1000, running: true, startedAt: 500_000 });
  });

  it('appending nothing changes nothing', () => {
    const s = createSession(plan(), false, 0);
    expect(reduce(s, { type: 'append', questions: [], now: 0 })).toBe(s);
  });
});

describe('stop', () => {
  it('stop ends a run now, dropping the question not answered and any questions ahead', () => {
    let s = createSession(plan({ questions: [mcq('q1'), mcq('q2'), mcq('q3')] }), false, 0);
    s = answered(s, RIGHT, 10);
    const stopped = reduce(s, { type: 'stop', now: 20 });
    expect(stopped.phase).toBe('done');
    expect(stopped.plan.questions.map((q) => q.id)).toEqual(['q1']);
    expect(stopped.attempts).toHaveLength(1);
    expect(stopped).toMatchObject({ timer: null, activeSince: null });
  });

  it('stop in feedback keeps the question just answered', () => {
    const fb = run(createSession(plan({ questions: [mcq('q1'), mcq('q2')] }), false, 0), { type: 'answer', response: RIGHT, now: 10 });
    const stopped = reduce(fb, { type: 'stop', now: 11 });
    expect(stopped.phase).toBe('done');
    expect(stopped.plan.questions.map((q) => q.id)).toEqual(['q1']);
  });

  it('stop with nothing answered leaves an empty finished run, and does nothing once done', () => {
    const stopped = reduce(createSession(plan({ questions: [mcq('q1')] }), false, 0), { type: 'stop', now: 5 });
    expect(stopped).toMatchObject({ phase: 'done', attempts: [] });
    expect(stopped.plan.questions).toEqual([]);
    expect(reduce(stopped, { type: 'stop', now: 6 })).toBe(stopped);
  });
});
