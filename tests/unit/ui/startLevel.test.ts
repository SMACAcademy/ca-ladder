import { describe, expect, it } from 'vitest';
import { loadTopic } from '@/learning/load';
import { eventsForAttempt, reduce } from '@/play/session';
import { openStore, type Learner, type Store, type StoredEvent } from '@/storage';
import { eventsForReadingLevel } from '@/play/completion';
import { startLevel, startReadingRun } from '@/ui/play/startLevel';
import { createAndActivateLearner } from '@/ui/store/actions';

async function setup(): Promise<{ store: Store; learner: Learner }> {
  const store = await openStore({ forceMemory: true });
  const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 50 });
  return { store, learner };
}

const of = (events: StoredEvent[], type: StoredEvent['type']) => events.filter((e) => e.type === type);

describe('startLevel', () => {
  it('plans a new run and writes session_started before the first question', async () => {
    const { store, learner } = await setup();
    const started = await startLevel(store, learner, 'A09', 'A09.L03', true);
    expect(started.resumed).toBe(0);
    expect(started.state.plan.questions).toHaveLength(10);
    expect(started.state.index).toBe(0);
    const events = await store.eventsFor(learner.id);
    const [session] = of(events, 'session_started') as StoredEvent<'session_started'>[];
    expect(session?.payload).toMatchObject({
      sessionId: `${learner.id}:A09.L03:0`,
      levelId: 'A09.L03',
      questionIds: started.state.plan.questions.map((q) => q.id),
    });
  });

  it('resumes an unfinished run with its saved attempts', async () => {
    const { store, learner } = await setup();
    const first = await startLevel(store, learner, 'A09', 'A09.L03', true);
    let s = reduce(first.state, { type: 'answer', response: { kind: 'skip' }, now: Date.now() });
    await store.appendEvents(eventsForAttempt(s, learner, 0));
    s = reduce(s, { type: 'next', now: Date.now() });

    const again = await startLevel(store, learner, 'A09', 'A09.L03', true);
    expect(again.resumed).toBe(1);
    expect(again.state.index).toBe(1);
    expect(again.state.plan.sessionId).toBe(first.state.plan.sessionId);
    expect(again.state.plan.questions.map((q) => q.id)).toEqual(first.state.plan.questions.map((q) => q.id));
    expect(again.state.attempts[0]).toMatchObject({ questionId: s.attempts[0]?.questionId, response: { kind: 'skip' } });
    expect(of(await store.eventsFor(learner.id), 'session_started')).toHaveLength(1);
  });

  it('abandons a run whose questions can no longer be built and starts afresh with a new id', async () => {
    const { store, learner } = await setup();
    const stale = `${learner.id}:A09.L03:0`;
    await store.appendEvents([
      {
        learnerId: learner.id,
        courseId: 'A',
        type: 'session_started',
        at: Date.now() - 1000,
        payload: { sessionId: stale, levelId: 'A09.L03', seed: stale, questionIds: ['gen:A09.no-such-template:1:5'] },
      },
    ]);
    const started = await startLevel(store, learner, 'A09', 'A09.L03', true);
    expect(started.state.plan.sessionId).toBe(`${learner.id}:A09.L03:1`);
    const events = await store.eventsFor(learner.id);
    expect(of(events, 'session_abandoned')).toMatchObject([{ payload: { sessionId: stale } }]);
    expect(of(events, 'session_started')).toHaveLength(2);
  });

  it('rebuilds a seeded session from its question ids (the e2e fixtures rely on this)', async () => {
    const { store, learner } = await setup();
    const { templates } = await loadTopic('A09');
    expect(templates.some((t) => t.id === 'A09.format-asset-account-one-year')).toBe(true);
    const id = 'gen:A09.format-asset-account-one-year:1:101';
    await store.appendEvents([
      { learnerId: learner.id, courseId: 'A', type: 'session_started', at: Date.now() - 1000, payload: { sessionId: 's-fixed', levelId: 'A09.L06', seed: 's', questionIds: [id] } },
    ]);
    const started = await startLevel(store, learner, 'A09', 'A09.L06', true);
    expect(started.state.plan.questions.map((q) => q.kind)).toEqual(['format']);
  });
});

describe('startReadingRun', () => {
  it('reads the stored log, so "Read it again" right after a finished run gets a new id and no second pass bonus', async () => {
    const { store, learner } = await setup();
    const first = await startReadingRun(store, learner, 'A09.L01');
    expect(first).toMatchObject({ sessionId: `${learner.id}:A09.L01:0`, alreadyPassed: false });

    // The first run finishes; the screen's snapshot may not have caught up yet.
    await store.appendEvents(
      eventsForReadingLevel({ learner, levelId: 'A09.L01', sessionId: first.sessionId, alreadyPassed: false, at: Date.now() }),
    );

    const again = await startReadingRun(store, learner, 'A09.L01');
    expect(again.sessionId).toBe(`${learner.id}:A09.L01:1`);
    expect(again.alreadyPassed).toBe(true);
    const third = await startReadingRun(store, learner, 'A09.L01');
    expect(third.sessionId).toBe(again.sessionId);
  });

  it('takes the cards as stored when the run opens', async () => {
    const { store, learner } = await setup();
    const at = Date.now();
    await store.appendEvents([
      {
        learnerId: learner.id,
        courseId: 'A',
        type: 'card_review',
        at,
        payload: { cardId: 'A09.card.1', topicId: 'A09', grade: 'good', nextDue: at + 86_400_000, interval: 1, state: 'learning' },
      },
    ]);
    const started = await startReadingRun(store, learner, 'A09.L02', at);
    expect(started.cardsBefore['A09.card.1']).toMatchObject({ state: 'learning', interval: 1 });
  });
});
