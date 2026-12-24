import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { CASE_STUDY_TOPIC, HIGHER_BLUEPRINT, type HigherCourseId } from '@/content/higherBlueprint';
import { isHigher } from '@/content/exams';
import { syllabusOf } from '@/content/syllabus';
import { COURSE_IDS, type Question } from '@/content/types';
import type { LoadedTopic } from '@/learning/load';
import type { MockKind } from '@/learning/mock';
import { caseIdOf, rebuildMockQuestions } from '@/learning/mockState';
import { objectiveIds } from '@/learning/paperMarks';
import { planWrittenMock, type WrittenPlan } from '@/learning/writtenMock';

const PAPERS = Object.keys(HIGHER_BLUEPRINT) as HigherCourseId[];

async function topicsOf(paper: HigherCourseId): Promise<LoadedTopic[]> {
  const dir = join(process.cwd(), 'src', 'content', paper);
  const files = readdirSync(dir).filter((f) => /^[A-Z]\d{2}\.pack\.ts$/.test(f)).sort();
  return Promise.all(files.map((f) => import(/* @vite-ignore */ join(dir, f).replace(/\\/g, '/')) as Promise<LoadedTopic>));
}

const templateOf = (id: string) => id.split(':')[1] ?? '';

describe('the blueprint of Intermediate and Final', () => {
  it('covers every paper but Foundation’s, with every topic in one section', () => {
    expect(COURSE_IDS.filter(isHigher).sort()).toEqual([...PAPERS].sort());
    for (const paper of PAPERS) {
      const listed = HIGHER_BLUEPRINT[paper].sections.flatMap((s) => s.topicIds);
      expect([...listed].sort(), paper).toEqual(syllabusOf(paper).map((t) => t.id).sort());
      expect(HIGHER_BLUEPRINT[paper].sections.reduce((n, s) => n + s.weight, 0), paper).toBe(100);
    }
  });

  it('has written shapes that add up to the exam’s marks', () => {
    for (const { marks, objective, written, half } of Object.values(HIGHER_BLUEPRINT)) {
      if (written) expect(objective + written.compulsory + written.answer * written.optional).toBe(marks);
      if (half) expect(objective / 2 + half.compulsory + half.answer * half.optional).toBe(marks / 2);
    }
  });
});

describe.each(PAPERS)('a mock of paper %s', (paper) => {
  let topics: LoadedTopic[] = [];
  beforeAll(async () => {
    topics = await topicsOf(paper);
  }, 60_000);

  const shape = HIGHER_BLUEPRINT[paper];
  const kinds = (['full', 'half', 'sprint'] as const).filter((k) => k !== 'half' || shape.half !== null || shape.written === null);
  const plan = (kind: MockKind, seed: string, seen?: ReadonlySet<string>): WrittenPlan =>
    planWrittenMock({ kind, courseId: paper, liveTopics: topics, seed, ...(seen ? { seen } : {}) });
  /** The questions of a plan, each checked to be rebuilt from its id. */
  const questionsOf = (p: WrittenPlan): Map<string, Question> => {
    const { questions, changed, missing } = rebuildMockQuestions(topics, p.questionIds);
    expect([...changed, ...missing]).toEqual([]);
    return new Map(questions.map((q) => [q.id, q]));
  };
  const marksIn = (ids: readonly string[], byId: ReadonlyMap<string, Question>) => ids.reduce((n, id) => n + (byId.get(id)?.marks ?? 0), 0);

  it.each(kinds)('sets a %s paper of the exact marks, no question twice', (kind) => {
    const total = kind === 'full' ? shape.marks : kind === 'half' ? shape.marks / 2 : shape.objective;
    for (let i = 0; i < 6; i++) {
      const p = plan(kind, `s${i}`);
      const byId = questionsOf(p);
      expect(p.paper.marks).toBe(total);
      expect(p.durationMs).toBe(Math.ceil((total * shape.msPerMark) / 60_000) * 60_000);
      expect(p.isFull).toBe(kind === 'full');
      expect(new Set(p.questionIds).size).toBe(p.questionIds.length);
      // One draw of each template: a case is one, whatever its questions.
      const drawn = [...new Set(p.questionIds.map(caseIdOf))].map(templateOf);
      expect(new Set(drawn).size).toBe(drawn.length);

      const groups = p.paper.groups.map((g) => ({ ...g, marks: marksIn(g.ids, byId) }));
      const optional = new Set(groups.filter((g) => !g.compulsory).map((g) => g.marks));
      expect(optional.size).toBeLessThanOrEqual(1);
      const objective = marksIn(objectiveIds(p), byId);
      const compulsory = groups.filter((g) => g.compulsory).reduce((n, g) => n + g.marks, 0);
      expect(objective + compulsory + ([...optional][0] ?? 0) * p.paper.answerAny).toBe(total);
      if (shape.written) expect(objective).toBe(kind === 'half' ? shape.objective / 2 : shape.objective);
      for (const id of objectiveIds(p)) expect(byId.get(id)?.kind).toBe('mcq');
    }
  });

  it('gives the same paper for the same seed and another for another', () => {
    expect(plan('full', 'same')).toEqual(plan('full', 'same'));
    expect(plan('sprint', 'one').questionIds).not.toEqual(plan('sprint', 'two').questionIds);
  });

  it('asks nothing again in the second paper while there is enough that is new', () => {
    const first = new Set(plan('sprint', 'a').questionIds.map(templateOf));
    const second = plan('sprint', 'b', first).questionIds.map(templateOf);
    expect(second.filter((t) => first.has(t))).toEqual([]);
  });

  if (shape.written) {
    it('keeps each section near its share of the marks', () => {
      for (let i = 0; i < 4; i++) {
        const p = plan('full', `w${i}`);
        const byId = questionsOf(p);
        const all = marksIn(p.questionIds, byId);
        for (const s of shape.sections) {
          const got = marksIn(p.questionIds.filter((id) => s.topicIds.includes(byId.get(id)?.topicId ?? '')), byId);
          expect(Math.abs((got / all) * 100 - s.weight), `${s.title} of w${i}`).toBeLessThan(15);
        }
      }
    });
  } else {
    it('sets case studies with their own written part, never in a sprint', () => {
      const p = plan('full', 'x');
      expect(p.paper.groups).toHaveLength(5);
      expect(p.paper.answerAny).toBe(4);
      const byId = questionsOf(p);
      for (const g of p.paper.groups) {
        expect(marksIn(g.ids, byId)).toBe(25);
        const written = g.ids.map((id) => byId.get(id)).find((q) => q?.kind === 'long');
        expect(JSON.stringify(written?.prompt).toLowerCase()).toContain(g.label.toLowerCase());
      }
      expect(plan('half', 'x').paper).toMatchObject({ marks: 50, answerAny: 0, groups: [{ compulsory: true }, { compulsory: true }] });
      expect(plan('sprint', 'x').questionIds.some((id) => id.includes(`:${CASE_STUDY_TOPIC}.`))).toBe(false);
    });
  }

  it('sets a topic test on every topic, from that topic alone', () => {
    for (const { pack } of topics) {
      const p = planWrittenMock({ kind: 'topic', courseId: paper, topicId: pack.topic.id, liveTopics: topics, seed: 't' });
      const byId = questionsOf(p);
      expect(marksIn(p.questionIds, byId)).toBe(p.paper.marks);
      expect(p.paper.marks).toBeGreaterThan(10);
      expect(new Set([...byId.values()].map((q) => q.topicId))).toEqual(new Set([pack.topic.id]));
    }
  });
});
