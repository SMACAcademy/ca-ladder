import { beforeAll, describe, expect, it } from 'vitest';
import type { LevelSpec, Question, Response } from '@/content/types';
import { isUnlocked, planFromStored, planSession, rebuildSession, starsFor } from '@/learning/ladder';
import { loadTopic, type LoadedTopic } from '@/learning/load';
import type { Progress } from '@/learning/progress';
import { mark } from '@/play/marking';

let q05: LoadedTopic;
let a09: LoadedTopic;

beforeAll(async () => {
  [q05, a09] = await Promise.all([loadTopic('Q05'), loadTopic('A09')]);
});

function level(topic: LoadedTopic, n: number): LevelSpec {
  return topic.pack.ladder[n - 1] as LevelSpec;
}

function correctResponse(q: Question): Response {
  switch (q.kind) {
    case 'mcq':
      return { kind: 'mcq', option: q.answer };
    case 'tf':
      return { kind: 'tf', value: q.answer };
    case 'numeric':
      return { kind: 'numeric', text: String(q.answer) };
    case 'entry':
      return { kind: 'entry', lines: q.answer };
    case 'format':
      return { kind: 'format', rows: q.answer.map((r) => ({ label: r.label, cells: r.cells })) };
    case 'set':
      return { kind: 'set', items: q.items.map(correctResponse) };
    case 'long':
      return { kind: 'long', tickedSteps: q.steps.map((_, i) => i) };
  }
}

function progressWith(levels: Record<string, { passed: boolean }> = {}): Progress {
  return {
    xpTotal: 0,
    xpToday: 0,
    streak: 0,
    streakState: { current: 0, best: 0, freezes: 1, usedFreezeDays: [], repair: null },
    xpByDay: {},
    lastActiveDay: null,
    levels: Object.fromEntries(
      Object.entries(levels).map(([id, { passed }]) => [
        id,
        { levelId: id, bestScore: passed ? 1 : 0.4, stars: passed ? (3 as const) : (0 as const), passed, attempts: 1, lastAt: 0 },
      ]),
    ),
    openSession: null,
    conceptMastery: {},
    answeredCorrectly: {},
    cards: {},
    personalBests: {},
    openMistakes: [],
    mistakesCorrected: 0,
  };
}

describe('planSession', () => {
  it('is deterministic for the same learner, level and attempt', () => {
    const l = level(q05, 7);
    const a = planSession(q05.pack, q05.templates, l, 'learner-1', 1);
    const b = planSession(q05.pack, q05.templates, l, 'learner-1', 1);
    expect(b).toEqual(a);
    expect(a.seed).toBe('learner-1:Q05.L07:1');
    expect(a.levelId).toBe('Q05.L07');
    expect(a.passMark).toBe(l.passMark);
    expect(a.hintsOpen).toBe(false);
    expect(a.timerSeconds).toBeUndefined();
  });

  it('differs across attempts', () => {
    const l = level(q05, 7);
    const ids = (n: number) => planSession(q05.pack, q05.templates, l, 'learner-1', n).questions.map((q) => q.id);
    expect(ids(1)).not.toEqual(ids(2));
  });

  it('never repeats a template when enough templates exist', () => {
    const l = level(q05, 7); // 12 templates, 1 handwritten, 10 questions
    for (let attempt = 1; attempt <= 5; attempt++) {
      const plan = planSession(q05.pack, q05.templates, l, 'learner-1', attempt);
      const generated = plan.questions.filter((q) => q.id.startsWith('gen:'));
      expect(generated.length).toBeGreaterThan(0);
      const templateIds = generated.map((q) => q.templateId);
      expect(new Set(templateIds).size).toBe(templateIds.length);
    }
  });

  it('puts handwritten questions first and takes a seeded subset when there are too many', () => {
    const l = level(q05, 3);
    const handwrittenIds = l.source.handwrittenIds ?? [];
    const plan = planSession(q05.pack, q05.templates, l, 'learner-1', 1);
    expect(
      plan.questions
        .slice(0, handwrittenIds.length)
        .map((q) => q.id)
        .sort(),
    ).toEqual([...handwrittenIds].sort());

    const few: LevelSpec = { ...l, count: 2 };
    const subset = planSession(q05.pack, q05.templates, few, 'learner-1', 1);
    expect(subset.questions).toHaveLength(2);
    expect(subset.questions.every((q) => handwrittenIds.includes(q.id))).toBe(true);
    expect(planSession(q05.pack, q05.templates, few, 'learner-1', 1)).toEqual(subset);
  });

  it('matches templates on all given filters', () => {
    const l = level(q05, 4); // mcq and easy
    const plan = planSession(q05.pack, q05.templates, l, 'learner-1', 1);
    const generated = plan.questions.filter((x) => x.id.startsWith('gen:'));
    expect(generated.length).toBeGreaterThan(0);
    for (const q of generated) {
      expect(q.kind).toBe('mcq');
      expect(q.difficulty).toBe('easy');
    }
  });

  it('returns no questions for lesson and cards levels', () => {
    for (const n of [1, 2]) {
      const plan = planSession(q05.pack, q05.templates, level(q05, n), 'learner-1', 1);
      expect(plan.questions).toEqual([]);
    }
  });

  it('reads hintsOpen and timerSeconds from the level', () => {
    const guided = planSession(q05.pack, q05.templates, level(q05, 5), 'learner-1', 1);
    expect(guided.hintsOpen).toBe(true);
    const challenge = level(q05, 10);
    expect(challenge.timerSeconds).toBeDefined();
    const plan = planSession(q05.pack, q05.templates, challenge, 'learner-1', 1);
    expect(plan.timerSeconds).toBe(challenge.timerSeconds);
  });

  it('carries the level kind', () => {
    expect(planSession(q05.pack, q05.templates, level(q05, 10), 'learner-1', 1).levelKind).toBe('challenge');
    expect(planSession(q05.pack, q05.templates, level(q05, 5), 'learner-1', 1).levelKind).toBe('guided');
    expect(planSession(q05.pack, q05.templates, level(q05, 1), 'learner-1', 1).levelKind).toBe('lesson');
  });

  it('throws for lookback levels', () => {
    const lookback: LevelSpec = { ...level(q05, 3), kind: 'lookback', source: { topicIds: ['A09'] } };
    expect(() => planSession(q05.pack, q05.templates, lookback, 'learner-1', 1)).toThrow(
      'lookback levels arrive in Phase 3',
    );
  });

  it('throws naming the level when nothing matches', () => {
    const none: LevelSpec = { ...level(q05, 3), id: 'Q05.L99', source: { templateIds: ['nope'] } };
    expect(() => planSession(q05.pack, q05.templates, none, 'learner-1', 1)).toThrow(/Q05\.L99/);
    const noSource: LevelSpec = { ...level(q05, 3), id: 'Q05.L98', source: {} };
    expect(() => planSession(q05.pack, q05.templates, noSource, 'learner-1', 1)).toThrow(/Q05\.L98/);
  });

  it('throws for an unknown handwritten id', () => {
    const bad: LevelSpec = { ...level(q05, 3), source: { handwrittenIds: ['hw:Q05:99'] } };
    expect(() => planSession(q05.pack, q05.templates, bad, 'learner-1', 1)).toThrow(/hw:Q05:99/);
  });

  it('repeats templates only after every matching template was used', () => {
    const two: LevelSpec = {
      ...level(q05, 3),
      count: 5,
      source: { templateIds: ['Q05.definition-mcq', 'Q05.rule-identify-formula'] },
    };
    const plan = planSession(q05.pack, q05.templates, two, 'learner-1', 1);
    expect(plan.questions).toHaveLength(5);
    const ids = plan.questions.map((q) => q.templateId);
    expect(new Set(ids.slice(0, 2)).size).toBe(2);
    expect(new Set(ids.slice(2, 4)).size).toBe(2);
    expect(new Set(plan.questions.map((q) => q.id)).size).toBe(5);
  });

  it.each([
    ['A09', () => a09],
    ['Q05', () => q05],
  ])('works for every level of the real %s ladder', (_name, get) => {
    const topic = get();
    for (const l of topic.pack.ladder) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        const plan = planSession(topic.pack, topic.templates, l, 'learner-1', attempt);
        expect(plan.questions).toHaveLength(l.count);
        for (const q of plan.questions) {
          const result = mark(q, correctResponse(q));
          expect(result.correct).toBe(true);
          expect(result.score).toBe(result.maxScore);
        }
      }
    }
  });
});

describe('rebuildSession', () => {
  it('reproduces identical questions', () => {
    const l = level(q05, 7);
    const plan = planSession(q05.pack, q05.templates, l, 'learner-1', 2);
    const rebuilt = rebuildSession(q05.pack, q05.templates, l, plan.questions.map((q) => q.id));
    expect(rebuilt.missing).toEqual([]);
    expect(rebuilt.questions).toEqual(plan.questions);
  });

  it('reports missing ids and keeps the order of the rest', () => {
    const l = level(q05, 7);
    const plan = planSession(q05.pack, q05.templates, l, 'learner-1', 2);
    const [first, second] = plan.questions as [Question, Question];
    const ids = [first.id, 'gen:Q05.no-such-template:1:5', second.id, 'hw:Q05:99'];
    const rebuilt = rebuildSession(q05.pack, q05.templates, l, ids);
    expect(rebuilt.questions).toEqual([first, second]);
    expect(rebuilt.missing).toEqual(['gen:Q05.no-such-template:1:5', 'hw:Q05:99']);
  });

  it('rebuilds with the current template version and the stored seed when versions differ', () => {
    const l = level(q05, 7);
    const template = q05.templates.find((t) => t.id === 'Q05.ci-quarterly-amount');
    if (!template) throw new Error('template missing');
    const newer = { ...template, version: template.version + 1 };
    const rebuilt = rebuildSession(q05.pack, [newer], l, [`gen:${template.id}:${template.version}:4242`]);
    expect(rebuilt.missing).toEqual([]);
    expect(rebuilt.questions).toHaveLength(1);
    expect(rebuilt.questions[0]?.id).toBe(`gen:${template.id}:${newer.version}:4242`);
  });
});

describe('planFromStored', () => {
  it('rebuilds the stored plan', () => {
    const l = level(q05, 7);
    const plan = planSession(q05.pack, q05.templates, l, 'learner-1', 2);
    const stored = { sessionId: plan.sessionId, seed: plan.seed, questionIds: plan.questions.map((q) => q.id) };
    expect(planFromStored(q05.pack, q05.templates, l, stored)).toEqual({ plan, missing: [] });
  });

  it('lists the stored ids that can no longer be built', () => {
    const l = level(q05, 7);
    const plan = planSession(q05.pack, q05.templates, l, 'learner-1', 2);
    const [first] = plan.questions as [Question];
    const stored = { sessionId: plan.sessionId, seed: plan.seed, questionIds: [first.id, 'hw:Q05:99'] };
    const rebuilt = planFromStored(q05.pack, q05.templates, l, stored);
    expect(rebuilt.plan.questions).toEqual([first]);
    expect(rebuilt.missing).toEqual(['hw:Q05:99']);
  });
});

describe('isUnlocked', () => {
  it('respects pass and unlockAll', () => {
    const ladder = q05.pack.ladder;
    const [l1, l2, l3, l4] = ladder.map((l) => l.id) as [string, string, string, string];
    const none = progressWith();
    expect(isUnlocked(ladder, l1, none, false)).toBe(true);
    expect(isUnlocked(ladder, l2, none, false)).toBe(true);
    expect(isUnlocked(ladder, l3, none, false)).toBe(false);
    expect(isUnlocked(ladder, l3, none, true)).toBe(true);
    expect(isUnlocked(ladder, l4, progressWith({ [l2]: { passed: true } }), false)).toBe(false);
    expect(isUnlocked(ladder, l4, progressWith({ [l3]: { passed: false } }), false)).toBe(false);
    expect(isUnlocked(ladder, l4, progressWith({ [l3]: { passed: true } }), false)).toBe(true);
  });

  it('is false for an unknown level id even when everything is unlocked', () => {
    expect(isUnlocked(q05.pack.ladder, 'nope', progressWith(), true)).toBe(false);
  });
});

describe('starsFor', () => {
  it('stars thresholds', () => {
    expect(starsFor(0, 0, 0.7)).toBe(0);
    expect(starsFor(5, 10, 0.7)).toBe(0);
    expect(starsFor(6.99, 10, 0.7)).toBe(0);
    expect(starsFor(7, 10, 0.7)).toBe(1);
    expect(starsFor(8.4, 10, 0.7)).toBe(1);
    expect(starsFor(8.5, 10, 0.7)).toBe(2);
    expect(starsFor(9.9, 10, 0.7)).toBe(2);
    expect(starsFor(10, 10, 0.7)).toBe(3);
    expect(starsFor(0.7 * 3, 3, 0.7)).toBe(1);
    expect(starsFor(-1, 10, 0.7)).toBe(0);
  });
});
