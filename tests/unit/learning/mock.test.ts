import { describe, expect, it } from 'vitest';
import { BLUEPRINT, largestRemainder, type BlueprintChapter } from '@/content/blueprint';
import { SYLLABUS } from '@/content/syllabus';
import type { CourseId, Difficulty, Question, QuestionKind, TopicPack } from '@/content/types';
import { catalogue } from '@/generated/catalogue';
import type { Template } from '@/generators/api';
import { CONFIG } from '@/learning/config';
import { rebuildQuestions } from '@/learning/ladder';
import { loadTopic, type LoadedTopic } from '@/learning/load';
import { paperCoverage, planMock, type MockPlan } from '@/learning/mock';

// Live topics are built here as fixtures (ruling R2): which topics are written changes while the
// content batches merge, so no test below depends on it.

type Mix = Partial<Record<Difficulty, number>>;
const AMPLE: Mix = { easy: 8, medium: 12, complex: 6 };
const MS = CONFIG.mock.msPerQuestion;

function fakeTemplate(topicId: string, kind: QuestionKind, difficulty: Difficulty, n: number): Template {
  return {
    id: `${topicId}.${kind}-${difficulty}-${n}`,
    topicId,
    conceptId: 'c1',
    kind,
    difficulty,
    version: 1,
    marks: 1,
    generate: (rng) =>
      ({
        prompt: [{ kind: 'p', text: `Question ${rng.int(1, 1000)}` }],
        conventions: [],
        hints: [],
        working: [],
        explanation: '',
        options: [
          { id: 'a', text: '1' },
          { id: 'b', text: '2' },
          { id: 'c', text: '3' },
          { id: 'd', text: '4' },
        ],
        answer: 'a',
        errors: [],
      }) as never,
    verify: () => true,
  };
}

/** A topic of the syllabus as if written, with `mix` MCQ templates per difficulty and `others` true/false ones. */
function fakeTopic(topicId: string, mix: Mix = AMPLE, others = 0): LoadedTopic {
  const s = SYLLABUS.find((t) => t.id === topicId);
  if (!s) throw new Error(`not in the syllabus: ${topicId}`);
  const templates: Template[] = [];
  for (const d of ['easy', 'medium', 'complex'] as const) {
    for (let n = 0; n < (mix[d] ?? 0); n++) templates.push(fakeTemplate(topicId, 'mcq', d, n));
  }
  for (let n = 0; n < others; n++) templates.push(fakeTemplate(topicId, 'tf', 'medium', n));
  const pack = {
    topic: { id: topicId, courseId: s.courseId, unitId: s.unitId, unitTitle: s.unitTitle, title: s.title, summary: '', order: 0 },
    concepts: [{ id: 'c1' }],
    lesson: [],
    cards: [],
    handwritten: [],
    ladder: [],
  } as unknown as TopicPack;
  return { pack, templates };
}

const allTopics = (courseId: 'Q' | 'E', mix: Mix = AMPLE) => SYLLABUS.filter((t) => t.courseId === courseId).map((t) => fakeTopic(t.id, mix));
const chapterTopics = (chapters: readonly BlueprintChapter[], mix: Mix = AMPLE) => chapters.flatMap((c) => c.topicIds.map((id) => fakeTopic(id, mix)));
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** `gen:<templateId>:<version>:<seed>` */
const templateOf = (questionId: string) => {
  const m = /^gen:(.+):(\d+):(\d+)$/.exec(questionId);
  if (!m) throw new Error(`not a generated id: ${questionId}`);
  return m[1] as string;
};
const topicOf = (questionId: string) => templateOf(questionId).split('.')[0] as string;
const difficultyOf = (questionId: string) => templateOf(questionId).split('-')[1] as Difficulty;
const chapterOf = (courseId: 'Q' | 'E', topicId: string) => BLUEPRINT[courseId].find((c) => c.topicIds.includes(topicId)) as BlueprintChapter;

/** The plan's ids grouped by blueprint chapter id. */
function idsByChapter(plan: MockPlan): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const id of plan.questionIds) {
    const chapter = chapterOf(plan.courseId, topicOf(id)).id;
    out.set(chapter, [...(out.get(chapter) ?? []), id]);
  }
  return out;
}

/** Every id rebuilds into the same question from its topic's templates (as the mock store will do). */
function rebuild(ids: readonly string[], topics: readonly LoadedTopic[]): Question[] {
  return ids.map((id) => {
    const topic = topics.find((t) => t.pack.topic.id === topicOf(id)) as LoadedTopic;
    const { questions, missing } = rebuildQuestions(topic.pack, topic.templates, [id]);
    expect(missing).toEqual([]);
    return questions[0] as Question;
  });
}

describe('planMock: full paper', () => {
  for (const courseId of ['Q', 'E'] as const) {
    it(`a full Paper ${courseId === 'Q' ? 3 : 4} with every chapter live is 100 MCQs in 2 hours, chapter by chapter as the blueprint`, () => {
      const live = allTopics(courseId);
      const plan = planMock({ kind: 'full', courseId, liveTopics: live, seed: 'full-1' });
      expect(plan.kind).toBe('full');
      expect(plan.courseId).toBe(courseId);
      expect(plan.questionIds).toHaveLength(100);
      expect(new Set(plan.questionIds).size).toBe(100);
      expect(plan.durationMs).toBe(7_200_000);
      expect(plan.isFull).toBe(true);
      expect(plan.coverage).toEqual({ chaptersLive: BLUEPRINT[courseId].length, chaptersTotal: BLUEPRINT[courseId].length });
      expect(plan.byChapter).toEqual(BLUEPRINT[courseId].map((c) => ({ chapterId: c.id, planned: c.questions, drawn: c.questions })));
      const grouped = idsByChapter(plan);
      for (const c of BLUEPRINT[courseId]) expect(grouped.get(c.id)?.length, c.id).toBe(c.questions);
      // In blueprint order, chapter after chapter.
      const order = plan.questionIds.map((id) => chapterOf(courseId, topicOf(id)).id);
      expect(order).toEqual(BLUEPRINT[courseId].flatMap((c) => Array<string>(c.questions).fill(c.id)));
      expect(rebuild(plan.questionIds, live).every((q) => q.kind === 'mcq')).toBe(true);
    });
  }

  it('serves MCQs only: a topic with only other kinds of template does not make its chapter live', () => {
    const [first, second] = BLUEPRINT.Q as [BlueprintChapter, BlueprintChapter];
    const live = [...first.topicIds.map((id) => fakeTopic(id, AMPLE, 10)), ...second.topicIds.map((id) => fakeTopic(id, {}, 10))];
    const plan = planMock({ kind: 'full', courseId: 'Q', liveTopics: live, seed: 's' });
    expect(plan.coverage.chaptersLive).toBe(1);
    expect(plan.questionIds).toHaveLength(first.questions);
    expect(rebuild(plan.questionIds, live).every((q) => q.kind === 'mcq')).toBe(true);
  });

  it('ignores topics of another paper', () => {
    const plan = planMock({ kind: 'full', courseId: 'Q', liveTopics: [...allTopics('E')], seed: 's' });
    expect(plan.questionIds).toEqual([]);
  });
});

describe('planMock: partial paper', () => {
  it('planMock reports coverage and never pads', () => {
    const q = BLUEPRINT.Q;
    const liveChapters = [q[0], q[3], q[14]] as BlueprintChapter[];
    const plan = planMock({ kind: 'full', courseId: 'Q', liveTopics: chapterTopics(liveChapters), seed: 'partial' });
    const count = sum(liveChapters.map((c) => c.questions));
    expect(plan.questionIds).toHaveLength(count);
    expect(plan.isFull).toBe(false);
    expect(plan.durationMs).toBe(MS * count);
    expect(plan.coverage).toEqual({ chaptersLive: 3, chaptersTotal: q.length });
    const live = new Set(liveChapters.map((c) => c.id));
    expect(plan.byChapter).toEqual(q.map((c) => (live.has(c.id) ? { chapterId: c.id, planned: c.questions, drawn: c.questions } : { chapterId: c.id, planned: 0, drawn: 0 })));
    for (const id of plan.questionIds) expect(live.has(chapterOf('Q', topicOf(id)).id), id).toBe(true);
  });

  it('a chapter with only some topics live still gets its full count, from those topics', () => {
    const chapter = BLUEPRINT.Q.find((c) => c.topicIds.length > 1) as BlueprintChapter;
    const only = chapter.topicIds[0] as string;
    const plan = planMock({ kind: 'full', courseId: 'Q', liveTopics: [fakeTopic(only)], seed: 's' });
    expect(plan.questionIds).toHaveLength(chapter.questions);
    expect(plan.questionIds.every((id) => topicOf(id) === only)).toBe(true);
    expect(plan.coverage.chaptersLive).toBe(1);
  });
});

describe('planMock: half paper', () => {
  it('halves each chapter by largest remainder to 50 questions, at 72 s each', () => {
    const plan = planMock({ kind: 'half', courseId: 'E', liveTopics: allTopics('E'), seed: 'half' });
    const half = largestRemainder(BLUEPRINT.E.map((c) => c.questions), 50);
    expect(plan.questionIds).toHaveLength(50);
    expect(plan.byChapter.map((c) => c.planned)).toEqual(half);
    expect(plan.byChapter.map((c) => c.drawn)).toEqual(half);
    expect(plan.durationMs).toBe(50 * MS);
    expect(plan.isFull).toBe(false);
    for (const [chapterId, ids] of idsByChapter(plan)) expect(ids.length).toBe(half[BLUEPRINT.E.findIndex((c) => c.id === chapterId)]);
  });

  it('on a partial paper it is half the live total, rounded half up', () => {
    const liveChapters = [BLUEPRINT.Q[0], BLUEPRINT.Q[1], BLUEPRINT.Q[14]] as BlueprintChapter[]; // 6 + 2 + 7 = 15
    const plan = planMock({ kind: 'half', courseId: 'Q', liveTopics: chapterTopics(liveChapters), seed: 'half' });
    const total = Math.round(sum(liveChapters.map((c) => c.questions)) / 2);
    expect(plan.questionIds).toHaveLength(total);
    expect(plan.durationMs).toBe(total * MS);
    const liveIds = new Set(liveChapters.map((c) => c.id));
    const planned = plan.byChapter.filter((c) => liveIds.has(c.chapterId)).map((c) => c.planned);
    expect(planned).toEqual(largestRemainder(liveChapters.map((c) => c.questions), total));
    expect(plan.coverage).toEqual({ chaptersLive: 3, chaptersTotal: BLUEPRINT.Q.length });
  });
});

describe('planMock: sprint', () => {
  it('is 20 questions over the live chapters, at 72 s each', () => {
    const liveChapters = BLUEPRINT.Q.slice(0, 5);
    const plan = planMock({ kind: 'sprint', courseId: 'Q', liveTopics: chapterTopics(liveChapters), seed: 'sprint' });
    expect(plan.questionIds).toHaveLength(20);
    expect(plan.durationMs).toBe(20 * MS);
    expect(plan.isFull).toBe(false);
    expect(sum(plan.byChapter.map((c) => c.planned))).toBe(20);
    const liveIds = new Set(liveChapters.map((c) => c.id));
    for (const id of plan.questionIds) expect(liveIds.has(chapterOf('Q', topicOf(id)).id)).toBe(true);
  });

  it('draws chapters by their blueprint count', () => {
    const live = allTopics('Q');
    const big = BLUEPRINT.Q.find((c) => c.questions === 14) as BlueprintChapter;
    const small = BLUEPRINT.Q.find((c) => c.questions === 2) as BlueprintChapter;
    let bigDrawn = 0;
    let smallDrawn = 0;
    for (let n = 0; n < 60; n++) {
      const plan = planMock({ kind: 'sprint', courseId: 'Q', liveTopics: live, seed: `sprint-${n}` });
      bigDrawn += plan.byChapter.find((c) => c.chapterId === big.id)?.drawn ?? 0;
      smallDrawn += plan.byChapter.find((c) => c.chapterId === small.id)?.drawn ?? 0;
    }
    // Expected about 168 and 24 over 60 sprints.
    expect(bigDrawn).toBeGreaterThan(3 * smallDrawn);
    expect(smallDrawn).toBeGreaterThan(0);
  });
});

describe('planMock: topic test', () => {
  it('is 15 questions from the one topic, at 72 s each', () => {
    const live = allTopics('E');
    const topicId = 'E07';
    const plan = planMock({ kind: 'topic', courseId: 'E', topicId, liveTopics: live, seed: 'topic' });
    expect(plan.questionIds).toHaveLength(15);
    expect(plan.questionIds.every((id) => topicOf(id) === topicId)).toBe(true);
    expect(plan.durationMs).toBe(15 * MS);
    expect(plan.isFull).toBe(false);
    const chapter = chapterOf('E', topicId);
    expect(plan.byChapter.find((c) => c.chapterId === chapter.id)).toEqual({ chapterId: chapter.id, planned: 15, drawn: 15 });
    expect(sum(plan.byChapter.map((c) => c.planned))).toBe(15);
  });

  it('is empty when the topic is not live, and asks for a topic of the paper', () => {
    const plan = planMock({ kind: 'topic', courseId: 'E', topicId: 'E07', liveTopics: [fakeTopic('E08')], seed: 't' });
    expect(plan.questionIds).toEqual([]);
    expect(plan.durationMs).toBe(0);
    expect(() => planMock({ kind: 'topic', courseId: 'E', liveTopics: [], seed: 't' })).toThrow();
    expect(() => planMock({ kind: 'topic', courseId: 'E', topicId: 'Q05', liveTopics: [], seed: 't' })).toThrow();
  });
});

describe('planMock: no repeats and a fixed seed', () => {
  it('uses no template twice while its chapter has unused ones', () => {
    const plan = planMock({ kind: 'full', courseId: 'Q', liveTopics: allTopics('Q'), seed: 'distinct' });
    const templates = plan.questionIds.map(templateOf);
    expect(new Set(templates).size).toBe(templates.length);
  });

  it('gives the same plan for the same seed, whatever order the topics come in, and another for another seed', () => {
    const live = allTopics('E');
    const a = planMock({ kind: 'full', courseId: 'E', liveTopics: live, seed: 'same' });
    const b = planMock({ kind: 'full', courseId: 'E', liveTopics: [...live].reverse(), seed: 'same' });
    const c = planMock({ kind: 'full', courseId: 'E', liveTopics: live, seed: 'other' });
    expect(b).toEqual(a);
    expect(c.questionIds).not.toEqual(a.questionIds);
  });

  it('repeats a template only once every template of the chapter is used, going round them evenly', () => {
    // A chapter of 14 questions with one live topic of 2 templates: each is used 7 times, with distinct seeds.
    const chapter = BLUEPRINT.Q.find((c) => c.questions === 14) as BlueprintChapter;
    const topicId = chapter.topicIds[0] as string;
    const plan = planMock({ kind: 'full', courseId: 'Q', liveTopics: [fakeTopic(topicId, { easy: 1, complex: 1 })], seed: 'few' });
    expect(plan.questionIds).toHaveLength(14);
    expect(new Set(plan.questionIds).size).toBe(14);
    const uses = new Map<string, number>();
    for (const id of plan.questionIds) uses.set(templateOf(id), (uses.get(templateOf(id)) ?? 0) + 1);
    expect([...uses.values()]).toEqual([7, 7]);
  });
});

describe('planMock: difficulty mix', () => {
  const mixOf = (ids: readonly string[]) => {
    const n = { easy: 0, medium: 0, complex: 0 };
    for (const id of ids) n[difficultyOf(id)] += 1;
    return [n.easy, n.medium, n.complex];
  };
  const target = (planned: number) => largestRemainder([0.3, 0.5, 0.2], planned);

  it('is 30% easy, 50% medium and 20% complex within each chapter, by largest remainder', () => {
    expect(target(14)).toEqual([4, 7, 3]);
    for (const courseId of ['Q', 'E'] as const) {
      const plan = planMock({ kind: 'full', courseId, liveTopics: allTopics(courseId), seed: 'mix' });
      for (const [chapterId, ids] of idsByChapter(plan)) expect(mixOf(ids), chapterId).toEqual(target(ids.length));
    }
  });

  it('falls back from complex to medium before easy', () => {
    const chapter = BLUEPRINT.Q.find((c) => c.questions === 14) as BlueprintChapter;
    const live = [fakeTopic(chapter.topicIds[0] as string, { easy: 10, medium: 10 })];
    const plan = planMock({ kind: 'full', courseId: 'Q', liveTopics: live, seed: 'short' });
    expect(mixOf(plan.questionIds)).toEqual([4, 10, 0]);
  });

  it('falls back from easy to medium before complex', () => {
    const chapter = BLUEPRINT.Q.find((c) => c.questions === 14) as BlueprintChapter;
    const live = [fakeTopic(chapter.topicIds[0] as string, { medium: 20, complex: 10 })];
    const plan = planMock({ kind: 'full', courseId: 'Q', liveTopics: live, seed: 'short' });
    expect(mixOf(plan.questionIds)).toEqual([0, 11, 3]);
  });

  it('never serves fewer than planned while the chapter has unused templates of any difficulty', () => {
    const chapter = BLUEPRINT.Q.find((c) => c.questions === 14) as BlueprintChapter;
    const live = [fakeTopic(chapter.topicIds[0] as string, { easy: 2, complex: 14 })];
    const plan = planMock({ kind: 'full', courseId: 'Q', liveTopics: live, seed: 'short' });
    expect(plan.questionIds).toHaveLength(14);
    expect(mixOf(plan.questionIds)).toEqual([2, 0, 12]);
    expect(new Set(plan.questionIds.map(templateOf)).size).toBe(14);
  });

  it('draws the topics of a chapter by exam weight', () => {
    const chapter = BLUEPRINT.Q.find((c) => c.topicIds.includes('Q06') && c.topicIds.includes('Q07')) as BlueprintChapter;
    const live = chapter.topicIds.map((id) => fakeTopic(id, { easy: 40, medium: 40, complex: 40 }));
    const n = new Map<string, number>();
    for (let s = 0; s < 30; s++) {
      for (const id of planMock({ kind: 'full', courseId: 'Q', liveTopics: live, seed: `w-${s}` }).questionIds) n.set(topicOf(id), (n.get(topicOf(id)) ?? 0) + 1);
    }
    // Q06 weighs 6 and Q07 2.5 (their syllabus midpoints).
    expect(n.get('Q06') ?? 0).toBeGreaterThan(1.5 * (n.get('Q07') ?? 0));
  });
});

describe('planMock: empty paper', () => {
  it('a paper with no live topics plans nothing', () => {
    for (const kind of ['full', 'half', 'sprint'] as const) {
      const plan = planMock({ kind, courseId: 'E', liveTopics: [], seed: 'empty' });
      expect(plan.questionIds).toEqual([]);
      expect(plan.durationMs).toBe(0);
      expect(plan.isFull).toBe(false);
      expect(plan.coverage).toEqual({ chaptersLive: 0, chaptersTotal: BLUEPRINT.E.length });
      expect(plan.byChapter.every((c) => c.planned === 0 && c.drawn === 0)).toBe(true);
    }
  });
});

describe('planMock: the topics written today', () => {
  // Whatever Q and E topics the catalogue holds when the test runs (ruling R2: no fixed list).
  for (const courseId of ['Q', 'E'] as CourseId[]) {
    it(`a full Paper ${courseId === 'Q' ? 3 : 4} over the live topics rebuilds, and fills every chapter that has an MCQ template`, async () => {
      const ids = Object.keys(catalogue).filter((id) => SYLLABUS.find((t) => t.id === id)?.courseId === courseId);
      const live = await Promise.all(ids.map((id) => loadTopic(id)));
      const paper = courseId as 'Q' | 'E';
      const plan = planMock({ kind: 'full', courseId: paper, liveTopics: live, seed: 'today' });
      const hasMcq = (c: BlueprintChapter) => live.some((t) => c.topicIds.includes(t.pack.topic.id) && t.templates.some((x) => x.kind === 'mcq'));
      const expected = BLUEPRINT[paper].map((c) => (hasMcq(c) ? c.questions : 0));
      expect(plan.byChapter.map((c) => c.drawn)).toEqual(expected);
      expect(plan.questionIds).toHaveLength(sum(expected));
      expect(rebuild(plan.questionIds, live).every((q) => q.kind === 'mcq')).toBe(true);
    });
  }
});

describe('paperCoverage', () => {
  it('counts the chapters with a live topic and the questions of a full and a half paper', () => {
    expect(paperCoverage('E', [])).toEqual({ chaptersLive: 0, chaptersTotal: BLUEPRINT.E.length, fullCount: 0, halfCount: 0 });
    // Q05 and Q06 share chapter A4 (14 questions); Q03 is A2 (2); E03 is of the other paper.
    expect(paperCoverage('Q', ['Q05', 'Q06', 'Q03', 'E03'])).toEqual({ chaptersLive: 2, chaptersTotal: BLUEPRINT.Q.length, fullCount: 16, halfCount: 8 });
    const all = SYLLABUS.filter((t) => t.courseId === 'Q').map((t) => t.id);
    expect(paperCoverage('Q', all)).toMatchObject({ chaptersLive: BLUEPRINT.Q.length, fullCount: 100, halfCount: 50 });
    // Half of an odd total rounds half up, as planMock does.
    expect(paperCoverage('Q', ['Q19']).halfCount).toBe(5);
  });

  for (const courseId of ['Q', 'E'] as const) {
    it(`agrees with planMock over the Paper ${courseId === 'Q' ? 3 : 4} topics written today`, async () => {
      const ids = Object.keys(catalogue).filter((id) => SYLLABUS.find((t) => t.id === id)?.courseId === courseId);
      const live = await Promise.all(ids.map((id) => loadTopic(id)));
      const full = planMock({ kind: 'full', courseId, liveTopics: live, seed: 'coverage' });
      const half = planMock({ kind: 'half', courseId, liveTopics: live, seed: 'coverage' });
      const coverage = paperCoverage(courseId, ids);
      expect(coverage.chaptersLive).toBe(full.coverage.chaptersLive);
      expect(coverage.fullCount).toBe(full.questionIds.length);
      expect(coverage.halfCount).toBe(half.questionIds.length);
    });
  }
});
