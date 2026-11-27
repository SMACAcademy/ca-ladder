import { describe, expect, it } from 'vitest';
import { levelId } from '@/content/pack';
import { parseQuestion, questionSchema, topicPackSchema, validatePack } from '@/content/schema';
import type { TopicPack } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { sampleTemplates } from '@/generators/samples';
import { pack as fixturePack } from '../../fixtures/content-root/src/content/A/A99.pack';

const fresh = (): TopicPack => structuredClone(fixturePack);

function errorsOf(p: unknown): string[] {
  const r = validatePack(p);
  if (r.ok) throw new Error('expected validation to fail');
  return r.errors;
}

function conceptFor(n: number) {
  return { id: `x${n}`, title: `Idea ${n}`, oneLiner: 'An idea.', links: [] };
}

describe('questionSchema', () => {
  it.each(sampleTemplates.map((t) => [t.kind, t] as const))('accepts a built %s question', (_kind, t) => {
    const { question } = buildQuestion(t, 7);
    expect(questionSchema.safeParse(question).success).toBe(true);
    expect(parseQuestion(question)).toEqual(question);
  });

  it('covers all seven kinds', () => {
    expect(new Set(sampleTemplates.map((t) => t.kind)).size).toBe(7);
  });

  it('rejects a question with a missing field', () => {
    const { question } = buildQuestion(sampleTemplates[0]!, 1);
    const broken: Record<string, unknown> = { ...question };
    delete broken.explanation;
    expect(questionSchema.safeParse(broken).success).toBe(false);
    expect(() => parseQuestion(broken)).toThrow();
  });

  it('rejects an unknown kind and unknown keys', () => {
    const { question } = buildQuestion(sampleTemplates[0]!, 1);
    expect(questionSchema.safeParse({ ...question, kind: 'essay' }).success).toBe(false);
    expect(questionSchema.safeParse({ ...question, extra: 1 }).success).toBe(false);
  });

  it('rejects a set nested inside a set', () => {
    const setT = sampleTemplates.find((t) => t.kind === 'set')!;
    const { question } = buildQuestion(setT, 3);
    expect(question.kind).toBe('set');
    const nested = { ...question, items: [question] };
    expect(questionSchema.safeParse(nested).success).toBe(false);
  });
});

describe('validatePack', () => {
  it('accepts the fixture pack and returns it', () => {
    const r = validatePack(fresh());
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.pack.topic.id).toBe('A99');
    expect(topicPackSchema.safeParse(fresh()).success).toBe(true);
  });

  it('rejects fewer than 5 concepts', () => {
    const p = fresh();
    p.concepts = p.concepts.slice(0, 4);
    p.cards = p.cards.map((c) => (c.conceptId === 'c5' ? { ...c, conceptId: 'c1' } : c));
    expect(errorsOf(p)).toEqual(['concepts: need 5 to 9 concepts, found 4']);
  });

  it('rejects more than 9 concepts', () => {
    const p = fresh();
    for (let i = 6; i <= 10; i++) p.concepts.push(conceptFor(i));
    expect(errorsOf(p)).toEqual(['concepts: need 5 to 9 concepts, found 10']);
  });

  it('rejects a ladder that does not start with lesson and cards', () => {
    const p = fresh();
    p.ladder = [p.ladder[2]!, p.ladder[0]!, p.ladder[1]!].map((l, i) => ({ ...l, id: levelId('A99', i + 1) }));
    const errors = errorsOf(p);
    expect(errors).toContain("ladder[0].kind: the first level must be 'lesson'");
    expect(errors).toContain("ladder[1].kind: the second level must be 'cards'");
  });

  it('rejects an empty ladder', () => {
    const p = fresh();
    p.ladder = [];
    expect(errorsOf(p)).toEqual([
      "ladder[0].kind: the first level must be 'lesson'",
      "ladder[1].kind: the second level must be 'cards'",
    ]);
  });

  it('rejects an unknown conceptId in a card, naming the path', () => {
    const p = fresh();
    p.cards[3]!.conceptId = 'c9';
    expect(errorsOf(p)).toEqual(["cards[3].conceptId: unknown concept 'c9'"]);
  });

  it('rejects unknown concept links, hand-written concepts and level sources', () => {
    const p = fresh();
    p.concepts[0]!.links = ['nope'];
    p.handwritten[0]!.conceptId = 'nope';
    p.ladder[2]!.source = { conceptIds: ['nope'], handwrittenIds: ['hw:A99:02'] };
    const errors = errorsOf(p);
    expect(errors).toContain("concepts[0].links[0]: unknown concept 'nope'");
    expect(errors).toContain("handwritten[0].conceptId: unknown concept 'nope'");
    expect(errors).toContain("ladder[2].source.conceptIds[0]: unknown concept 'nope'");
    expect(errors).toContain("ladder[2].source.handwrittenIds[0]: unknown hand-written question 'hw:A99:02'");
  });

  it('needs 12 cards, or 15 for Business Laws and theory topics', () => {
    const short = fresh();
    short.cards = short.cards.slice(0, 11);
    expect(errorsOf(short)).toEqual(['cards: need at least 12 cards for this topic, found 11']);

    const theory = fresh();
    theory.topic.theory = true;
    expect(errorsOf(theory)).toEqual(['cards: need at least 15 cards for this topic, found 12']);
    for (let i = 0; i < 3; i++) theory.cards.push({ ...theory.cards[0]!, id: `more-${i}` });
    expect(validatePack(theory).ok).toBe(true);

    const law = fresh();
    law.topic = { ...law.topic, id: 'L01', courseId: 'L' };
    law.handwritten = [];
    law.lesson = law.lesson.filter((b) => b.type !== 'check');
    law.ladder = [
      { ...law.ladder[0]!, id: 'L01.L01' },
      { ...law.ladder[1]!, id: 'L01.L02' },
    ];
    expect(errorsOf(law)).toEqual(['cards: need at least 15 cards for this topic, found 12']);
  });

  it('counts only teaching blocks towards the 3 to 6 lesson rule and needs a why block', () => {
    const many = fresh();
    for (let i = 0; i < 3; i++) many.lesson.unshift({ type: 'text', md: `More ${i}.` });
    expect(errorsOf(many)).toEqual(['lesson: need 3 to 6 blocks other than check and why, found 7']);

    const few = fresh();
    few.lesson = few.lesson.filter((b) => b.type !== 'steps' && b.type !== 'table');
    expect(errorsOf(few)).toEqual(['lesson: need 3 to 6 blocks other than check and why, found 2']);

    const noWhy = fresh();
    noWhy.lesson = noWhy.lesson.filter((b) => b.type !== 'why');
    expect(errorsOf(noWhy)).toEqual(["lesson: needs at least one 'why' block"]);

    const checks = fresh();
    const check = checks.lesson.find((b) => b.type === 'check')!;
    checks.lesson.push(check, check, check);
    expect(validatePack(checks).ok).toBe(true);
  });

  it('rejects duplicate concept, card and hand-written ids', () => {
    const p = fresh();
    p.concepts[1]!.id = 'c1';
    p.cards[1]!.id = p.cards[0]!.id;
    p.handwritten.push(structuredClone(p.handwritten[0]!));
    const errors = errorsOf(p);
    expect(errors).toContain("concepts: duplicate concept id 'c1'");
    expect(errors).toContain(`cards: duplicate card id '${p.cards[0]!.id}'`);
    expect(errors).toContain("handwritten: duplicate question id 'hw:A99:01'");
  });

  it('checks the hand-written id form and topic', () => {
    const p = fresh();
    p.handwritten[0]!.id = 'hw:A98:01';
    p.handwritten[0]!.topicId = 'A98';
    p.ladder[2]!.source = {};
    const errors = errorsOf(p);
    expect(errors).toContain("handwritten[0].id: 'hw:A98:01' must look like hw:A99:01");
    expect(errors).toContain("handwritten[0].topicId: 'A98' must be 'A99'");
  });

  it('checks level ids, pass marks and counts', () => {
    const p = fresh();
    p.ladder[2]!.id = 'A99.L04';
    expect(errorsOf(p)).toEqual(["ladder[2].id: 'A99.L04' should be 'A99.L03'"]);

    for (const passMark of [0, -0.5, 1.2]) {
      const q = fresh();
      q.ladder[2]!.passMark = passMark;
      expect(errorsOf(q)).toEqual([`ladder[2].passMark: ${passMark} must be above 0 and at most 1`]);
    }
    const ok = fresh();
    ok.ladder[2]!.passMark = 1;
    expect(validatePack(ok).ok).toBe(true);

    const zero = fresh();
    zero.ladder[2]!.count = 0;
    expect(errorsOf(zero)).toEqual(["ladder[2].count: a 'recognition' level needs at least 1 question"]);
  });

  it('reports shape errors with a readable path', () => {
    const p = fresh() as unknown as { cards: { front: unknown }[] };
    p.cards[2]!.front = 42;
    const errors = errorsOf(p);
    expect(errors.some((e) => e.startsWith('cards[2].front: '))).toBe(true);
  });

  it('rejects unknown keys and non-objects', () => {
    expect(validatePack({ ...fresh(), extra: true }).ok).toBe(false);
    expect(validatePack(null).ok).toBe(false);
    expect(validatePack('pack').ok).toBe(false);
  });

  it('requires the topic id to start with the course id', () => {
    const p = fresh();
    p.topic.courseId = 'Q';
    expect(errorsOf(p)).toEqual(["topic.id: 'A99' must start with the course id 'Q'"]);
  });
});
