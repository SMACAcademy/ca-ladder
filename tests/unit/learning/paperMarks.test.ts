import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { LongQuestion, McqQuestion } from '@/content/types';
import { countedEvents } from '@/learning/mockLog';
import { loadTopic, type LoadedTopic } from '@/learning/load';
import { createMockClock } from '@/learning/mockClock';
import { mockStates, rebuildMockQuestions } from '@/learning/mockState';
import { countedGroups, objectiveIds, paperTotals, unansweredIn } from '@/learning/paperMarks';
import { writtenResult } from '@/learning/writtenResult';
import { deriveStats } from '@/learning/stats';
import { planWrittenMock, seenTemplates, type WrittenPlan } from '@/learning/writtenMock';
import { openStore, type Learner, type Store, type StoredEvent, type WrittenPaper } from '@/storage';
import { exportBackup, importBackup, validateBackup } from '@/storage/backup';
import { questionLabels, choiceRule } from '@/ui/mock/paperLabels';
import { activityLabel } from '@/ui/progress/activityLabel';
import { answerMock, markWritten, startMock, submitMock, type MockDeps } from '@/ui/store/mockActions';
import { syllabusOf } from '@/content/syllabus';

const T0 = Date.UTC(2026, 11, 24, 4, 0, 0);
const ofType = <T extends StoredEvent['type']>(events: readonly StoredEvent[], type: T) => events.filter((e) => e.type === type) as StoredEvent<T>[];

describe('countedGroups', () => {
  const paper: WrittenPaper = {
    marks: 50,
    answerAny: 2,
    groups: ['q1', 'q2', 'q3', 'q4'].map((id, i) => ({ label: `Question ${i + 1}`, ids: [`${id}a`, `${id}b`], compulsory: i === 0 })),
  };
  const by = (...ids: string[]) => countedGroups(paper, (id) => ids.includes(id));

  it('counts the compulsory question always, and the first ones answered up to the number asked for', () => {
    expect(by()).toEqual([true, false, false, false]);
    expect(by('q3b')).toEqual([true, false, true, false]);
    expect(by('q2a', 'q3a', 'q4a')).toEqual([true, true, true, false]);
    expect(by('q3a', 'q4a')).toEqual([true, false, true, true]);
  });

  it('says how much is still open: every part of what must be answered, and no more than is asked for', () => {
    const questionIds = ['m1', 'm2', ...paper.groups.flatMap((g) => g.ids)];
    const open = (...ids: string[]) => unansweredIn({ questionIds, paper }, (id) => ids.includes(id));
    expect(open()).toBe(8);
    expect(open('m1', 'q1a')).toBe(6);
    // A question begun is not a question done.
    expect(open('m1', 'm2', 'q1a', 'q1b', 'q3a')).toBe(3);
    expect(open('m1', 'm2', 'q1a', 'q1b', 'q3a', 'q3b', 'q4a', 'q4b')).toBe(0);
    expect(open('m1', 'm2', 'q1a', 'q1b', 'q2a', 'q3a', 'q4a')).toBe(2);
  });
});

describe('a paper sat from start to marks', () => {
  let topics: LoadedTopic[] = [];
  beforeAll(async () => {
    topics = await Promise.all(syllabusOf('S').map((t) => loadTopic(t.id)));
  }, 60_000);

  async function sit(kind: 'full' | 'sprint' = 'full'): Promise<{ store: Store; learner: Learner; plan: WrittenPlan; mockId: string; deps: MockDeps; clock: { now: number } }> {
    const store = await openStore({ forceMemory: true });
    const spy = vi.spyOn(Date, 'now').mockReturnValue(T0 - 1000);
    const learner = await store.createLearner({ nickname: 'Asha', courseId: 'S', dailyGoalXp: 200, avatar: 0 });
    spy.mockRestore();
    const clock = { now: T0 };
    const deps: MockDeps = { clock: createMockClock(() => clock.now, () => clock.now - T0), load: loadTopic, tz: 'Asia/Kolkata' };
    const plan = planWrittenMock({ kind, courseId: 'S', liveTopics: topics, seed: 'unit' });
    const mockId = await startMock(store, learner, plan, deps);
    return { store, learner, plan, mockId, deps, clock };
  }
  const rebuilt = (plan: WrittenPlan) => {
    const { questions, cases } = rebuildMockQuestions(topics, plan.questionIds);
    return { byId: new Map(questions.map((q) => [q.id, q])), cases };
  };

  it('stores the paper’s shape with its start', async () => {
    const { store, learner, plan } = await sit();
    const [started] = ofType(await store.eventsFor(learner.id), 'mock_started');
    expect(started?.payload).toMatchObject({ courseId: 'S', paper: plan.paper, deadline: T0 + plan.durationMs });
  });

  it('writes one attempt for a case at the hand-in, then the written marks as they are given', async () => {
    const { store, learner, plan, mockId, deps, clock } = await sit();
    const { byId, cases } = rebuilt(plan);
    const answer = async (questionId: string, option: string) => {
      clock.now += 1000;
      await answerMock(store, learner, mockId, { questionId, option, marked: false, msSpent: 1000 }, deps);
    };
    const choices = objectiveIds(plan).map((id) => byId.get(id) as McqQuestion);
    // Every multiple-choice question right but the first, which is left out.
    for (const q of choices.slice(1)) await answer(q.id, q.answer);
    const written = plan.paper.groups.flatMap((g) => g.ids);
    for (const id of written) await answer(id, 'done');
    await markWritten(store, learner, mockId, written[0]!, [0], deps);
    expect(ofType(await store.eventsFor(learner.id), 'mock_marked')).toHaveLength(0);
    await submitMock(store, learner, mockId, 'submit', deps);

    let events = await store.eventsFor(learner.id);
    const attempts = ofType(events, 'attempt');
    const caseCount = new Set([...cases.values()].map((c) => c.id)).size;
    expect(attempts.filter((a) => a.payload.kind === 'set')).toHaveLength(caseCount);
    expect(attempts.some((a) => a.payload.kind === 'long')).toBe(false);
    const choiceScore = choices.slice(1).reduce((n, q) => n + q.marks, 0);
    // Two of the three optional questions count, so the parts of the last wait for no marks.
    const counted = plan.paper.groups.slice(0, 3).flatMap((g) => g.ids);
    expect(paperTotals(events).get(mockId)).toEqual({ score: choiceScore, outOf: 50, toMark: counted.length });

    // Full marks on every part; then the first is marked again, down to its first step.
    for (const id of written) {
      clock.now += 1000;
      await markWritten(store, learner, mockId, id, (byId.get(id) as LongQuestion).steps.map((_, i) => i), deps);
    }
    events = await store.eventsFor(learner.id);
    expect(paperTotals(events).get(mockId)).toEqual({ score: choiceScore + 35, outOf: 50, toMark: 0 });
    const longs = ofType(events, 'attempt').filter((a) => a.payload.kind === 'long').length;
    expect(longs).toBe(written.length);
    expect(countedEvents(events)).toHaveLength(events.length);

    const first = byId.get(written[0]!) as LongQuestion;
    await markWritten(store, learner, mockId, first.id, [0, 0, 99], deps);
    events = await store.eventsFor(learner.id);
    expect(ofType(events, 'attempt').filter((a) => a.payload.kind === 'long')).toHaveLength(longs);
    const total = choiceScore + 35 - first.marks + first.steps[0]!.marks;
    expect(paperTotals(events).get(mockId)).toEqual({ score: total, outOf: 50, toMark: 0 });

    // The result screen, read from the questions, agrees with the log.
    const state = mockStates(events)[0]!;
    const result = writtenResult(state, byId, cases);
    expect(result).toMatchObject({ score: total, outOf: 50, toMark: 0, choice: { score: choiceScore, outOf: 15 }, written: { outOf: 35 }, unavailable: 0 });
    expect(result.groups.map((g) => g.counts)).toEqual([true, true, true, false]);
    expect(result.byTopic.reduce((n, t) => n + t.score, 0)).toBeCloseTo(total);

    // The activity list and the templates already asked.
    const item = deriveStats(events, learner.id, 'Asia/Kolkata').activity.find((a) => a.mock)!;
    expect(item).toMatchObject({ score: total, max: 50, passed: true, mock: { kind: 'full', toMark: 0 } });
    expect(activityLabel(item).result).toBe(`${total} of 50`);
    expect(seenTemplates(events, 'S').size).toBe(new Set(plan.questionIds.map((id) => id.split(':')[1])).size);
    expect(seenTemplates(events, 'F').size).toBe(0);
  });

  it('marks nothing for a written answer that was not given', async () => {
    const { store, learner, plan, mockId, deps } = await sit();
    await submitMock(store, learner, mockId, 'submit', deps);
    await markWritten(store, learner, mockId, plan.paper.groups[0]!.ids[0]!, [0], deps);
    const events = await store.eventsFor(learner.id);
    expect(ofType(events, 'mock_marked')).toHaveLength(0);
    expect(paperTotals(events).get(mockId)).toEqual({ score: 0, outOf: 50, toMark: 0 });
  });

  it('takes a wrong answer as 0, with no mark lost', async () => {
    const { store, learner, plan, mockId, deps } = await sit('sprint');
    const { byId, cases } = rebuilt(plan);
    for (const id of plan.questionIds) {
      const q = byId.get(id) as McqQuestion;
      await answerMock(store, learner, mockId, { questionId: id, option: q.options.find((o) => o.id !== q.answer)!.id, marked: false, msSpent: 1 }, deps);
    }
    await submitMock(store, learner, mockId, 'submit', deps);
    const events = await store.eventsFor(learner.id);
    expect(paperTotals(events).get(mockId)).toEqual({ score: 0, outOf: 15, toMark: 0 });
    expect(writtenResult(mockStates(events)[0]!, byId, cases)).toMatchObject({ score: 0, outOf: 15, written: { outOf: 0 } });
  });

  it('comes back whole from a backup', async () => {
    const { store, learner, plan, mockId, deps } = await sit();
    const id = plan.paper.groups[0]!.ids[0]!;
    await answerMock(store, learner, mockId, { questionId: id, option: 'done', marked: false, msSpent: 5 }, deps);
    await submitMock(store, learner, mockId, 'submit', deps);
    await markWritten(store, learner, mockId, id, [0], deps);
    const before = await store.eventsFor(learner.id);
    const other = await openStore({ forceMemory: true });
    const file = validateBackup(JSON.parse(JSON.stringify(await exportBackup(store))));
    if (!file.ok) throw new Error('The backup was refused');
    await importBackup(other, file.file, 'replace');
    const [copy] = await other.listLearners();
    const after = await other.eventsFor(copy!.id);
    expect(ofType(after, 'mock_marked').map((e) => e.payload)).toEqual(ofType(before, 'mock_marked').map((e) => e.payload));
    expect(paperTotals(after).get(mockId)).toEqual(paperTotals(before).get(mockId));
    expect(ofType(after, 'mock_started')[0]?.payload.paper).toEqual(plan.paper);
  });

  it('names every question once, and says what to answer', async () => {
    const { plan } = await sit();
    const labels = questionLabels(plan);
    expect(new Set(labels.map((l) => l.name)).size).toBe(plan.questionIds.length);
    expect(new Set(labels.map((l) => `${l.section} ${l.short}`)).size).toBe(plan.questionIds.length);
    for (const l of labels) expect(l.name).toContain(l.short);
    expect(labels[0]).toEqual({ short: '1', name: 'Multiple choice 1', section: 'Multiple choice' });
    expect(choiceRule(plan.paper)).toBe('Question 1 is compulsory. Answer any 2 of the other 3.');
    expect(questionLabels({ questionIds: ['x', 'y'] }).map((l) => l.name)).toEqual(['Question 1', 'Question 2']);
  });
});
