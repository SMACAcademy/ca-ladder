import { beforeAll, describe, expect, it } from 'vitest';
import { CONFIG } from '@/learning/config';
import { conceptsByFirstLevel } from '@/learning/ladder';
import { loadTopic, type LoadedTopic } from '@/learning/load';
import type { Difficulty } from '@/content/types';
import { conceptKey } from '@/learning/conceptKey';
import {
  cardsDueFromOutline,
  conceptHasPractice,
  isPracticeLevel,
  mistakeQuestion,
  planConceptPractice,
  planFreshQuestions,
  planMistakeReview,
  planSmartPractice,
  planTopicPractice,
  practiceCounts,
  practiceLevelId,
  topicPracticeMix,
} from '@/learning/practice';
import { parsePracticeLevelId } from '@/learning/practiceId';
import { deriveProgress, type Progress } from '@/learning/progress';
import { dueCards } from '@/learning/srs';
import type { StoredEvent } from '@/storage/types';

let a09: LoadedTopic;
let a11: LoadedTopic;
let q05: LoadedTopic;
let a18: LoadedTopic;

beforeAll(async () => {
  [a09, a11, q05, a18] = await Promise.all([loadTopic('A09'), loadTopic('A11'), loadTopic('Q05'), loadTopic('A18')]);
});

const NOW = Date.UTC(2026, 9, 19, 6, 0, 0);
const RANK: Difficulty[] = ['easy', 'medium', 'complex'];

/** Progress after answering each of `questionIds` once, right or wrong. */
function progressAfter(answers: { questionId: string; correct: boolean }[]): Progress {
  const events: StoredEvent[] = answers.map(({ questionId, correct }, i) => ({
    learnerId: 'L1',
    courseId: 'A',
    type: 'attempt',
    at: NOW - 1000 + i,
    payload: {
      sessionId: 's1',
      levelId: 'A09.L03',
      questionId,
      templateId: 'hw',
      topicId: 'A09',
      conceptId: 'c1',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: 'a' },
      result: { correct, score: correct ? 1 : 0, maxScore: 1 },
      hintsUsed: 0,
      ms: 1000,
    },
  }));
  return deriveProgress(events, NOW, { courseId: 'A', tz: 'Asia/Kolkata' });
}

describe('practice level ids', () => {
  it('are practice:<mode>:<scope> and are told apart from ladder levels', () => {
    expect(practiceLevelId('concept', 'A09:c1')).toBe('practice:concept:A09:c1');
    expect(isPracticeLevel('practice:concept:A09:c1')).toBe(true);
    expect(isPracticeLevel('A09.L03')).toBe(false);
  });

  it('parse back into their mode and scope', () => {
    expect(parsePracticeLevelId('practice:smart:Q')).toEqual({ mode: 'smart', scope: 'Q' });
    expect(parsePracticeLevelId('practice:concept:A09:c1')).toEqual({ mode: 'concept', scope: 'A09:c1' });
    expect(parsePracticeLevelId('practice:marathon:A09~neg')).toEqual({ mode: 'marathon', scope: 'A09~neg' });
    expect(parsePracticeLevelId('practice:mission:A:2026-10-20')).toEqual({ mode: 'mission', scope: 'A:2026-10-20' });
  });

  it('parse to null when the id is not a practice set or names no known mode', () => {
    expect(parsePracticeLevelId('A09.L03')).toBeNull();
    expect(parsePracticeLevelId('practice:juggling:A')).toBeNull();
    expect(parsePracticeLevelId('practice:smart')).toBeNull();
  });
});

describe('planConceptPractice', () => {
  it('concept practice uses only that concept', () => {
    for (const [topic, conceptId] of [
      [a09, 'c4'],
      [a09, 'c7'],
      [q05, 'c3'],
    ] as const) {
      const plan = planConceptPractice(topic.pack, topic.templates, conceptId, progressAfter([]), `L1:x:${conceptId}`);
      expect(plan.questions).toHaveLength(CONFIG.practice.conceptCount);
      for (const q of plan.questions) {
        expect(q.topicId).toBe(topic.pack.topic.id);
        expect(q.conceptId).toBe(conceptId);
      }
      expect(new Set(plan.questions.map((q) => q.id)).size).toBe(plan.questions.length);
      expect(plan.levelId).toBe(`practice:concept:${topic.pack.topic.id}:${conceptId}`);
      expect(plan.sessionId).toBe(`L1:x:${conceptId}`);
      expect(plan.seed).toBe(`L1:x:${conceptId}`);
    }
  });

  it('goes round every template of the concept before repeating one', () => {
    const pool = a09.templates.filter((t) => t.conceptId === 'c1');
    const plan = planConceptPractice(a09.pack, a09.templates, 'c1', progressAfter([]), 'L1:round');
    const generated = plan.questions.filter((q) => q.id.startsWith('gen:'));
    const firstRound = generated.slice(0, Math.min(pool.length, generated.length)).map((q) => q.templateId);
    expect(new Set(firstRound).size).toBe(firstRound.length);
  });

  it('unanswered hand-written questions come first', () => {
    // A09 c1 has hw:A09:01, hw:A09:04 and hw:A09:07; 04 is answered right, 07 only wrongly.
    const progress = progressAfter([
      { questionId: 'hw:A09:04', correct: true },
      { questionId: 'hw:A09:07', correct: false },
    ]);
    const plan = planConceptPractice(a09.pack, a09.templates, 'c1', progress, 'L1:hw');
    const ids = plan.questions.map((q) => q.id);
    expect(ids.slice(0, 2)).toEqual(['hw:A09:01', 'hw:A09:07']);
    expect(ids).not.toContain('hw:A09:04');
    expect(ids.slice(2).every((id) => id.startsWith('gen:A09.'))).toBe(true);
    expect(ids).toHaveLength(CONFIG.practice.conceptCount);
  });

  it('draws fresh questions for each run and repeats a run exactly', () => {
    const progress = progressAfter([]);
    const one = planConceptPractice(q05.pack, q05.templates, 'c2', progress, 'L1:practice:concept:Q05:c2:0');
    const again = planConceptPractice(q05.pack, q05.templates, 'c2', progress, 'L1:practice:concept:Q05:c2:0');
    const next = planConceptPractice(q05.pack, q05.templates, 'c2', progress, 'L1:practice:concept:Q05:c2:1');
    expect(again).toEqual(one);
    const generated = (ids: string[]) => ids.filter((id) => id.startsWith('gen:'));
    const first = generated(one.questions.map((q) => q.id));
    expect(generated(next.questions.map((q) => q.id)).filter((id) => first.includes(id))).toEqual([]);
  });

  it('a concept without templates serves its hand-written questions only', () => {
    const plan = planConceptPractice(a09.pack, [], 'c1', progressAfter([{ questionId: 'hw:A09:04', correct: true }]), 'L1:none');
    expect(plan.questions.map((q) => q.id).slice(0, 2)).toEqual(['hw:A09:01', 'hw:A09:07']);
    expect(plan.questions.map((q) => q.id).sort()).toEqual(['hw:A09:01', 'hw:A09:04', 'hw:A09:07']);
  });
});

describe('conceptHasPractice', () => {
  it('is false for a concept with no templates and no hand-written questions, whose plan is empty', () => {
    // A fixture pack: A09 with one extra concept that nothing asks about.
    const pack = { ...a09.pack, concepts: [...a09.pack.concepts, { id: 'c99', title: 'Unused', oneLiner: 'Unused.', links: [] }] };
    expect(conceptHasPractice(pack, a09.templates, 'c99')).toBe(false);
    expect(planConceptPractice(pack, a09.templates, 'c99', progressAfter([]), 'L1:empty').questions).toEqual([]);
    expect(conceptHasPractice(pack, a09.templates, 'c1')).toBe(true);
    // Hand-written questions alone are enough.
    expect(conceptHasPractice(pack, [], 'c1')).toBe(true);
    // Another topic's templates do not count.
    expect(conceptHasPractice({ ...pack, handwritten: [] }, q05.templates, 'c1')).toBe(false);
  });
});

describe('conceptsByFirstLevel', () => {
  it('groups each concept once under the first level that asks about it, in ladder order', () => {
    const groups = conceptsByFirstLevel(q05.pack, q05.templates);
    const all = groups.flatMap((g) => g.concepts.map((c) => c.id));
    expect([...all].sort()).toEqual(q05.pack.concepts.map((c) => c.id).sort());
    const ladderIndex = (id: string | undefined) => q05.pack.ladder.findIndex((l) => l.id === id);
    const order = groups.map((g) => ladderIndex(g.level?.id));
    expect(order).toEqual([...order].sort((x, y) => x - y));
    // Q05.L03 names its templates and hand-written questions: those concepts open the map.
    const l03 = q05.pack.ladder[2];
    const l03Concepts = new Set([
      ...q05.templates.filter((t) => l03?.source.templateIds?.includes(t.id)).map((t) => t.conceptId),
      ...q05.pack.handwritten.filter((h) => l03?.source.handwrittenIds?.includes(h.id)).map((h) => h.conceptId),
    ]);
    expect(groups[0]?.level?.id).toBe('Q05.L03');
    expect(groups[0]?.concepts.map((c) => c.id)).toEqual(q05.pack.concepts.filter((c) => l03Concepts.has(c.id)).map((c) => c.id));
  });

  it('puts concepts no level uses last', () => {
    const pack = { ...a09.pack, concepts: [...a09.pack.concepts, { id: 'c99', title: 'Unused', oneLiner: 'Unused.', links: [] }] };
    const groups = conceptsByFirstLevel(pack, a09.templates);
    expect(groups.at(-1)).toMatchObject({ level: null, concepts: [{ id: 'c99' }] });
  });
});

/** No answers at all, except that each of `values` (concept key → mastery) is set as if earned today. */
function withMastery(values: Record<string, number>): Progress {
  const progress = progressAfter([]);
  for (const [key, value] of Object.entries(values)) {
    progress.conceptMastery[key] = { key, value, raw: value, attempts: 5, lastAt: NOW, fading: false };
  }
  return progress;
}

/** Every concept of the topic at the same mastery. */
const topicAt = (topic: LoadedTopic, value: number): Progress =>
  withMastery(Object.fromEntries(topic.pack.concepts.map((c) => [conceptKey(topic.pack.topic.id, c.id), value])));

describe('planTopicPractice', () => {
  it('topic practice difficulty follows mastery', () => {
    for (const [mastery, leading] of [
      [0, 'easy'],
      [55, 'medium'],
      [85, 'complex'],
    ] as const) {
      const counts: Record<Difficulty, number> = { easy: 0, medium: 0, complex: 0 };
      for (let run = 0; run < 40; run++) {
        const plan = planTopicPractice(a09.pack, a09.templates, topicAt(a09, mastery), `L1:practice:topic:A09:${run}`);
        for (const q of plan.questions) counts[q.difficulty] += 1;
      }
      const total = counts.easy + counts.medium + counts.complex;
      expect(total).toBe(40 * CONFIG.practice.topicCount);
      // The leading difficulty takes most of the questions, as the mix for that band says.
      expect(counts[leading] / total, `${mastery}: ${JSON.stringify(counts)}`).toBeGreaterThan(0.5);
      expect(Math.abs(counts[leading] / total - topicPracticeMix(mastery)[leading]), JSON.stringify(counts)).toBeLessThan(0.08);
    }
  });

  it('chooses the mix by the bands in CONFIG', () => {
    const { topicMix } = CONFIG.practice;
    expect(topicPracticeMix(0)).toBe(topicMix.easy);
    expect(topicPracticeMix(39.9)).toBe(topicMix.easy);
    expect(topicPracticeMix(40)).toBe(topicMix.medium);
    expect(topicPracticeMix(69)).toBe(topicMix.medium);
    expect(topicPracticeMix(70)).toBe(topicMix.complex);
    expect(topicPracticeMix(100)).toBe(topicMix.complex);
  });

  it('serves the topic count from the topic alone, with fresh questions each run', () => {
    const progress = topicAt(q05, 0);
    const one = planTopicPractice(q05.pack, [...a09.templates, ...q05.templates], progress, 'L1:practice:topic:Q05:0');
    const next = planTopicPractice(q05.pack, [...a09.templates, ...q05.templates], progress, 'L1:practice:topic:Q05:1');
    expect(one.levelId).toBe('practice:topic:Q05');
    expect(one.sessionId).toBe('L1:practice:topic:Q05:0');
    expect(one.levelKind).toBe('practice');
    expect(one.questions).toHaveLength(CONFIG.practice.topicCount);
    expect(one.questions.every((q) => q.topicId === 'Q05' && q.id.startsWith('gen:Q05.'))).toBe(true);
    expect(new Set(one.questions.map((q) => q.id)).size).toBe(one.questions.length);
    const first = new Set(one.questions.map((q) => q.id));
    expect(next.questions.filter((q) => first.has(q.id))).toEqual([]);
    expect(planTopicPractice(q05.pack, q05.templates, progress, 'L1:practice:topic:Q05:0')).toEqual(
      planTopicPractice(q05.pack, q05.templates, progress, 'L1:practice:topic:Q05:0'),
    );
  });

  it('shares out the chance of a difficulty the topic has no template for', () => {
    const noComplex = a09.templates.filter((t) => t.difficulty !== 'complex');
    const plan = planTopicPractice(a09.pack, noComplex, topicAt(a09, 90), 'L1:practice:topic:A09:x');
    expect(plan.questions).toHaveLength(CONFIG.practice.topicCount);
    expect(plan.questions.some((q) => q.difficulty === 'complex')).toBe(false);
    expect(planTopicPractice(a09.pack, q05.templates, topicAt(a09, 0), 'L1:none').questions).toEqual([]);
  });

  it('falls back to an even share when the mix gives no chance to any difficulty the topic has', () => {
    const mix = CONFIG.practice.topicMix as { easy: Record<Difficulty, number> };
    const saved = mix.easy;
    // An override that only wants complex questions, for a topic with no complex templates.
    mix.easy = { easy: 0, medium: 0, complex: 1 };
    try {
      const noComplex = a09.templates.filter((t) => t.difficulty !== 'complex');
      const counts: Record<Difficulty, number> = { easy: 0, medium: 0, complex: 0 };
      for (let run = 0; run < 20; run++) {
        const plan = planTopicPractice(a09.pack, noComplex, topicAt(a09, 0), `L1:practice:topic:A09:even:${run}`);
        expect(plan.questions).toHaveLength(CONFIG.practice.topicCount);
        for (const q of plan.questions) counts[q.difficulty] += 1;
      }
      expect(counts.complex).toBe(0);
      expect(counts.easy).toBeGreaterThan(60);
      expect(counts.medium).toBeGreaterThan(60);
    } finally {
      mix.easy = saved;
    }
  });
});

describe('planFreshQuestions', () => {
  it('fresh questions lean to weak concepts', () => {
    // Three A09 concepts are well known (weight 101 - 90 = 11); the other A09 concepts and all of A11's are new (weight 101).
    const strong = ['c1', 'c2', 'c3'].map((c) => conceptKey('A09', c));
    const progress = withMastery(Object.fromEntries(strong.map((key) => [key, 90])));
    const weak = [
      ...a09.pack.concepts.map((c) => conceptKey('A09', c.id)).filter((key) => !strong.includes(key)),
      ...a11.pack.concepts.map((c) => conceptKey('A11', c.id)),
    ];
    const counts = new Map<string, number>();
    let total = 0;
    for (let run = 0; run < 200; run++) {
      const plan = planFreshQuestions([a09, a11], progress, `L1:practice:fresh:A:${run}`);
      for (const q of plan.questions) {
        const key = conceptKey(q.topicId, q.conceptId);
        counts.set(key, (counts.get(key) ?? 0) + 1);
        total += 1;
      }
    }
    expect(total).toBe(200 * CONFIG.practice.freshCount);
    const share = (keys: string[]) => keys.reduce((n, key) => n + (counts.get(key) ?? 0), 0) / total;
    const weightSum = strong.length * 11 + weak.length * 101;
    // Expected: 33 / 1245 (about 2.7%) for the strong concepts together, 101 / 1245 (about 8.1%) for each weak one.
    expect(share(strong)).toBeGreaterThan(0);
    expect(Math.abs(share(strong) - (strong.length * 11) / weightSum)).toBeLessThan(0.012);
    for (const key of weak) expect(Math.abs(share([key]) - 101 / weightSum), key).toBeLessThan(0.025);
    // Each strong concept is drawn far less often than any weak one.
    const maxStrong = Math.max(...strong.map((key) => counts.get(key) ?? 0));
    const minWeak = Math.min(...weak.map((key) => counts.get(key) ?? 0));
    expect(maxStrong * 3).toBeLessThan(minWeak);
  });

  it('serves newly generated questions from the given topics under the paper or the given scope', () => {
    const plan = planFreshQuestions([a09, a11], progressAfter([]), 'L1:practice:fresh:A:0');
    expect(plan.levelId).toBe('practice:fresh:A');
    expect(plan.questions).toHaveLength(CONFIG.practice.freshCount);
    expect(plan.questions.every((q) => q.id.startsWith('gen:') && (q.topicId === 'A09' || q.topicId === 'A11'))).toBe(true);
    expect(new Set(plan.questions.map((q) => q.id)).size).toBe(plan.questions.length);
    const next = planFreshQuestions([a09, a11], progressAfter([]), 'L1:practice:fresh:A:1');
    const first = new Set(plan.questions.map((q) => q.id));
    expect(next.questions.filter((q) => first.has(q.id))).toEqual([]);

    const one = planFreshQuestions([a09], progressAfter([]), 'L1:practice:fresh:A09:0', 'A09');
    expect(one.levelId).toBe('practice:fresh:A09');
    expect(one.questions.every((q) => q.topicId === 'A09')).toBe(true);
  });

  it('needs topics of one paper and is empty without templates', () => {
    expect(() => planFreshQuestions([], progressAfter([]), 's')).toThrow();
    expect(() => planFreshQuestions([a09, q05], progressAfter([]), 's')).toThrow();
    expect(planFreshQuestions([{ pack: a09.pack, templates: [] }], progressAfter([]), 's').questions).toEqual([]);
  });
});

/** A concept's mastery as earned `value` points (`raw` before fading); `fading` says it has faded. */
const earned = (key: string, value: number, fading = false) => ({
  key,
  value,
  raw: fading ? value + 20 : value,
  attempts: 5,
  lastAt: NOW,
  fading,
});

describe('planSmartPractice', () => {
  const seedOf = (n: number) => `L1:practice:smart:A:${n}`;
  const keyOf = (q: { topicId: string; conceptId: string }) => conceptKey(q.topicId, q.conceptId);

  it('smart practice fills weak, due and fresh quotas', () => {
    const { weak, due, fresh, count } = CONFIG.practice.smart;
    const keys = (topic: LoadedTopic, ids: string[]) => ids.map((c) => conceptKey(topic.pack.topic.id, c));
    // Five weak ideas, four that have faded, and every other idea of both topics never tried.
    const weakKeys = keys(a09, ['c1', 'c2', 'c3', 'c4', 'c5']);
    const dueKeys = keys(a11, ['c1', 'c2', 'c3', 'c4']);
    const progress = progressAfter([]);
    for (const key of weakKeys) progress.conceptMastery[key] = earned(key, 20);
    for (const key of dueKeys) progress.conceptMastery[key] = earned(key, 30, true);
    for (let run = 0; run < 30; run++) {
      const plan = planSmartPractice([a09, a11], progress, NOW, seedOf(run));
      expect(plan.questions).toHaveLength(count);
      const inKeys = (list: string[]) => plan.questions.filter((q) => list.includes(keyOf(q))).length;
      expect(inKeys(weakKeys)).toBe(weak);
      expect(inKeys(dueKeys)).toBe(due);
      expect(plan.questions.length - inKeys(weakKeys) - inKeys(dueKeys)).toBe(fresh);
      // Each bucket's questions are on different ideas.
      expect(new Set(plan.questions.map(keyOf)).size).toBe(count);
    }
  });

  it('is a practice plan for the paper, the same for the same seed and different for another', () => {
    const progress = progressAfter([]);
    const plan = planSmartPractice([a09, a11], progress, NOW, seedOf(0));
    expect(plan.levelId).toBe('practice:smart:A');
    expect(plan.levelKind).toBe('practice');
    expect(plan.sessionId).toBe(seedOf(0));
    expect(plan.seed).toBe(seedOf(0));
    expect(plan.passMark).toBe(0);
    expect(plan.questions.every((q) => q.id.startsWith('gen:') && (q.topicId === 'A09' || q.topicId === 'A11'))).toBe(true);
    expect(new Set(plan.questions.map((q) => q.id)).size).toBe(plan.questions.length);
    expect(planSmartPractice([a09, a11], progress, NOW, seedOf(0))).toEqual(plan);
    const next = planSmartPractice([a09, a11], progress, NOW, seedOf(1));
    const first = new Set(plan.questions.map((q) => q.id));
    expect(next.questions.filter((q) => first.has(q.id))).toEqual([]);
  });

  it('smart practice prefers the heavier topic', () => {
    // A11 is worth 17.5 marks, A18 3.7 (15–22 marks shared by 5 topics); every idea is at the same mastery, or all new.
    const allKeys = [...a11.pack.concepts.map((c) => conceptKey('A11', c.id)), ...a18.pack.concepts.map((c) => conceptKey('A18', c.id))];
    for (const progress of [withMastery(Object.fromEntries(allKeys.map((k) => [k, 50]))), progressAfter([])]) {
      let heavy = 0;
      let total = 0;
      for (let run = 0; run < 200; run++) {
        for (const q of planSmartPractice([a11, a18], progress, NOW, seedOf(run)).questions) {
          total += 1;
          if (q.topicId === 'A11') heavy += 1;
        }
      }
      expect(total).toBe(200 * CONFIG.practice.smart.count);
      expect(heavy / total, `${heavy} of ${total}`).toBeGreaterThan(0.6);
    }
  });

  it('prefers the idea known less well, at equal marks', () => {
    // One question per set, from two attempted ideas of A09: c1 well known (weight 6), c2 barely (weight 96).
    const progress = progressAfter([]);
    progress.conceptMastery['A09:c1'] = earned('A09:c1', 95);
    progress.conceptMastery['A09:c2'] = earned('A09:c2', 5);
    const pack = { pack: a09.pack, templates: a09.templates.filter((t) => t.conceptId === 'c1' || t.conceptId === 'c2') };
    const smart = CONFIG.practice.smart as { weak: number; due: number; fresh: number; count: number };
    const saved = { ...smart };
    Object.assign(smart, { weak: 1, due: 0, fresh: 0, count: 1 });
    try {
      let known = 0;
      for (let run = 0; run < 400; run++) {
        const [only] = planSmartPractice([pack], progress, NOW, seedOf(run)).questions;
        if (only?.conceptId === 'c1') known += 1;
      }
      // Expected 6 / 102, about 6 %.
      expect(known / 400).toBeLessThan(0.15);
      expect(known).toBeGreaterThan(0);
    } finally {
      Object.assign(smart, saved);
    }
  });

  it('unseen concepts start on their easiest templates', () => {
    const all = [...a09.templates, ...a11.templates];
    let sawChoice = false;
    for (let run = 0; run < 20; run++) {
      for (const q of planSmartPractice([a09, a11], progressAfter([]), NOW, seedOf(run)).questions) {
        const ranks = all.filter((t) => t.topicId === q.topicId && t.conceptId === q.conceptId).map((t) => RANK.indexOf(t.difficulty));
        if (new Set(ranks).size > 1) sawChoice = true;
        expect(RANK.indexOf(q.difficulty), `${q.topicId}:${q.conceptId}`).toBe(Math.min(...ranks));
      }
    }
    expect(sawChoice).toBe(true);
  });

  it('an idea already tried may be asked at any difficulty', () => {
    const progress = progressAfter([]);
    progress.conceptMastery['A09:c1'] = earned('A09:c1', 40);
    const difficulties = new Set<string>();
    for (let run = 0; run < 60; run++) {
      for (const q of planSmartPractice([a09], progress, NOW, seedOf(run)).questions) if (q.conceptId === 'c1') difficulties.add(q.difficulty);
    }
    expect(difficulties.size).toBeGreaterThan(1);
  });

  it('smart practice with one started topic still fills 10', () => {
    for (const topic of [q05, a09]) {
      for (const progress of [progressAfter([]), withMastery({ [conceptKey(topic.pack.topic.id, 'c1')]: 30 })]) {
        const plan = planSmartPractice([topic], progress, NOW, seedOf(3));
        expect(plan.questions).toHaveLength(10);
        expect(new Set(plan.questions.map((q) => q.id)).size).toBe(10);
        expect(plan.questions.every((q) => q.topicId === topic.pack.topic.id)).toBe(true);
      }
    }
  });

  it('one tried idea among unseen ones is asked at most twice (its quota, then one more round), and unseen ideas fill the rest', () => {
    for (const [topic, tried] of [
      [q05, 'Q05:c1'],
      [a09, 'A09:c1'],
    ] as const) {
      const progress = withMastery({ [tried]: 30 });
      for (let run = 0; run < 30; run++) {
        const plan = planSmartPractice([topic], progress, NOW, seedOf(run));
        expect(plan.questions).toHaveLength(10);
        const ofTried = plan.questions.filter((q) => keyOf(q) === tried).length;
        expect(ofTried, `${tried} run ${run}`).toBe(2);
        // With seven or more ideas, ten questions go to at least six different ones.
        expect(new Set(plan.questions.map(keyOf)).size).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it('never asks more than the set size, whatever the quotas add up to', () => {
    const smart = CONFIG.practice.smart as { weak: number; due: number; fresh: number; count: number };
    const saved = { ...smart };
    Object.assign(smart, { weak: 6, due: 0, fresh: 6, count: 10 });
    try {
      const progress = withMastery(Object.fromEntries(a09.pack.concepts.slice(0, 6).map((c) => [conceptKey('A09', c.id), 20])));
      expect(planSmartPractice([a09], progress, NOW, seedOf(0)).questions).toHaveLength(10);
    } finally {
      Object.assign(smart, saved);
    }
  });

  it('fills up from a single idea and is empty when nothing can be asked', () => {
    const oneIdea = { pack: q05.pack, templates: q05.templates.filter((t) => t.conceptId === 'c1').slice(0, 1) };
    expect(planSmartPractice([oneIdea], progressAfter([]), NOW, seedOf(0)).questions).toHaveLength(10);
    expect(planSmartPractice([{ pack: a09.pack, templates: [] }], progressAfter([]), NOW, seedOf(0)).questions).toEqual([]);
  });

  it('needs the topics of one paper', () => {
    expect(() => planSmartPractice([], progressAfter([]), NOW, 's')).toThrow();
    expect(() => planSmartPractice([a09, q05], progressAfter([]), NOW, 's')).toThrow();
  });
});

describe('practiceCounts', () => {
  const started = (cards: number) => [{ id: 'A09', counts: { cards } }];

  it('counts the cards the review would serve: never-seen ones, then those due', () => {
    const cards = a09.pack.cards;
    expect(cards.length).toBeGreaterThanOrEqual(4);
    const progress = progressAfter([]);
    expect(practiceCounts(progress, NOW, started(cards.length)).cardsDue).toBe(Math.min(cards.length, 10));
    // Every card seen: two due by now, the rest later.
    for (const [i, card] of cards.entries()) {
      progress.cards[card.id] = { state: 'learning', interval: 1, due: i < 2 ? NOW - 1000 : NOW + 86_400_000, topicId: 'A09' };
    }
    expect(practiceCounts(progress, NOW, started(cards.length))).toEqual({ cardsDue: 2, mistakes: 0 });
    expect(practiceCounts(progress, NOW, [])).toEqual({ cardsDue: 0, mistakes: 0 });
  });

  it('counts the open mistakes', () => {
    const progress = progressAfter([
      { questionId: 'q1', correct: false },
      { questionId: 'q2', correct: false },
      { questionId: 'q3', correct: true },
    ]);
    expect(practiceCounts(progress, NOW, []).mistakes).toBe(2);
  });
});

describe('cardsDueFromOutline', () => {
  const outlineOf = (topics: LoadedTopic[]) => topics.map((t) => ({ id: t.pack.topic.id, counts: { cards: t.pack.cards.length } }));

  it('cards due counts without loading topics', () => {
    const cards = a09.pack.cards;
    const progress = progressAfter([]);
    const check = () => expect(cardsDueFromOutline(progress, outlineOf([a09]), NOW)).toBe(dueCards(progress, cards, NOW).length);
    // Nothing reviewed: only the new-card limit applies.
    check();
    expect(cardsDueFromOutline(progress, outlineOf([a09]), NOW)).toBe(Math.min(cards.length, CONFIG.cards.newPerSession));
    // Some reviewed: one due, one due now, one later; the rest still new.
    progress.cards[cards[0]!.id] = { state: 'learning', interval: 1, due: NOW - 1000, topicId: 'A09' };
    progress.cards[cards[1]!.id] = { state: 'known', interval: 3, due: NOW, topicId: 'A09' };
    progress.cards[cards[2]!.id] = { state: 'known', interval: 3, due: NOW + 86_400_000, topicId: 'A09' };
    check();
    // A review stored without its topic is placed by the card's id.
    delete progress.cards[cards[0]!.id]!.topicId;
    check();
    // Every card reviewed, none due.
    for (const card of cards) progress.cards[card.id] = { state: 'learning', interval: 1, due: NOW + 1, topicId: 'A09' };
    check();
    expect(cardsDueFromOutline(progress, outlineOf([a09]), NOW)).toBe(0);
  });

  it('ignores a review of a card that has no topic, and keeps a topic from counting more cards than it has', () => {
    const cards = a09.pack.cards;
    const progress = progressAfter([]);
    // A review whose id names no topic is not counted for any topic.
    progress.cards['nocard'] = { state: 'learning', interval: 1, due: NOW - 1 };
    expect(cardsDueFromOutline(progress, outlineOf([a09]), NOW)).toBe(Math.min(cards.length, CONFIG.cards.newPerSession));
    // Every card reviewed and due, plus stored reviews of cards that are no longer in the pack.
    for (const card of cards) progress.cards[card.id] = { state: 'learning', interval: 1, due: NOW - 1, topicId: 'A09' };
    const due = cardsDueFromOutline(progress, outlineOf([a09]), NOW);
    expect(due).toBe(dueCards(progress, cards, NOW).length);
    for (let i = 0; i < 3; i += 1) progress.cards[`A09.card-removed-${i}`] = { state: 'learning', interval: 1, due: NOW - 1, topicId: 'A09' };
    expect(cardsDueFromOutline(progress, outlineOf([a09]), NOW)).toBe(cards.length);
    expect(cardsDueFromOutline(progress, outlineOf([a09]), NOW)).toBe(dueCards(progress, cards, NOW).length);
  });

  it('adds up several topics and ignores the reviews of topics that are not started', () => {
    const progress = progressAfter([]);
    progress.cards[a11.pack.cards[0]!.id] = { state: 'learning', interval: 1, due: NOW - 1, topicId: 'A11' };
    const both = cardsDueFromOutline(progress, outlineOf([a09, a11]), NOW);
    expect(both).toBe(dueCards(progress, [...a09.pack.cards, ...a11.pack.cards], NOW).length);
    // A11's review is not counted when only A09 is started.
    expect(cardsDueFromOutline(progress, outlineOf([a09]), NOW)).toBe(Math.min(CONFIG.cards.newPerSession, a09.pack.cards.length));
    expect(cardsDueFromOutline(progress, [], NOW)).toBe(0);
  });
});

describe('mistake review', () => {
  /** Twelve different generated A09 questions. */
  function twelve() {
    const first = planTopicPractice(a09.pack, a09.templates, progressAfter([]), 'mistakes-a').questions;
    const more = planTopicPractice(a09.pack, a09.templates, progressAfter([]), 'mistakes-b').questions.filter(
      (q) => !first.some((f) => f.id === q.id),
    );
    const questions = [...first, ...more].slice(0, 12);
    expect(questions).toHaveLength(12);
    return questions;
  }

  it('review serves the oldest ten', () => {
    const questions = twelve();
    const progress = progressAfter(questions.map((q) => ({ questionId: q.id, correct: false })));
    expect(progress.openMistakes.map((m) => m.questionId)).toEqual(questions.map((q) => q.id));
    const plan = planMistakeReview(progress.openMistakes, [a09, q05], 'A', 'seed-1');
    expect(CONFIG.practice.mistakesMax).toBe(10);
    expect(plan.questions.map((q) => q.id)).toEqual(questions.slice(0, 10).map((q) => q.id));
    expect(plan.levelId).toBe('practice:mistakes:A');
    expect(isPracticeLevel(plan.levelId)).toBe(true);
    expect(plan.sessionId).toBe('seed-1');
  });

  it('skips questions that have changed or whose topic is not loaded, and serves the next oldest', () => {
    const questions = twelve();
    const [sample] = questions;
    const changedVersion = sample!.id.replace(/^gen:([^:]+):(\d+):/, (_, t: string, v: string) => `gen:${t}:${Number(v) + 1}:`);
    const progress = progressAfter([
      { questionId: changedVersion, correct: false },
      { questionId: 'gen:A09.no-such-template:1:5', correct: false },
      { questionId: 'hw:A09:999', correct: false },
      ...questions.slice(1).map((q) => ({ questionId: q.id, correct: false })),
    ]);
    expect(progress.openMistakes).toHaveLength(14);
    const plan = planMistakeReview(progress.openMistakes, [a09], 'A', 'seed-2');
    expect(plan.questions.map((q) => q.id)).toEqual(questions.slice(1, 11).map((q) => q.id));
    expect(mistakeQuestion({ questionId: changedVersion }, a09)).toBeNull();
    expect(mistakeQuestion({ questionId: sample!.id }, a09)?.id).toBe(sample!.id);
    const hw = a09.pack.handwritten[0];
    expect(hw).toBeDefined();
    expect(mistakeQuestion({ questionId: hw!.id }, a09)).toBe(hw);
    // A topic that did not load: its mistakes are left out.
    expect(planMistakeReview(progress.openMistakes, [], 'A', 'seed-3').questions).toEqual([]);
  });
});
