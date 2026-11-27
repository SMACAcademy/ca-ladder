import { describe, expect, it } from 'vitest';
import { SeedRejectedError, buildQuestion, questionId, type Template } from '@/generators/api';
import { mcqFromErrors } from '@/generators/errors';
import { makeRng } from '@/generators/rng';
import type { CommonError, McqQuestion } from '@/content/types';

function mcqTemplate(overrides: Partial<Template<McqQuestion>> = {}): Template<McqQuestion> {
  return {
    id: 'A09.slm-annual',
    topicId: 'A09',
    conceptId: 'A09.slm',
    kind: 'mcq',
    difficulty: 'easy',
    version: 1,
    marks: 2,
    generate: () => ({
      prompt: { text: 'Pick one.' },
      conventions: [],
      hints: [],
      working: [],
      explanation: 'Because.',
      options: [
        { id: 'a', text: '1' },
        { id: 'b', text: '2' },
        { id: 'c', text: '3' },
        { id: 'd', text: '4' },
      ],
      answer: 'a',
      errors: [],
    }),
    verify: () => true,
    ...overrides,
  };
}

describe('questionId', () => {
  it('questionId format', () => {
    expect(questionId(mcqTemplate(), 42)).toBe('gen:A09.slm-annual:1:42');
  });
});

describe('buildQuestion', () => {
  it('assembles static fields and generated content', () => {
    const { question, rejected } = buildQuestion(mcqTemplate(), 5);
    expect(rejected).toBe(0);
    expect(question).toMatchObject({
      id: 'gen:A09.slm-annual:1:5',
      templateId: 'A09.slm-annual',
      topicId: 'A09',
      conceptId: 'A09.slm',
      kind: 'mcq',
      difficulty: 'easy',
      marks: 2,
      answer: 'a',
    });
  });

  it('buildQuestion retries rejected seeds with stable id', () => {
    const seen: { seed: number; attempt: number }[] = [];
    const base = mcqTemplate();
    const t = mcqTemplate({
      generate: (rng, ctx) => {
        seen.push({ ...ctx });
        return ctx.attempt < 3 ? null : base.generate(rng, ctx);
      },
    });
    const { question, rejected } = buildQuestion(t, 7);
    expect(question.id.endsWith(':7')).toBe(true);
    expect(rejected).toBe(3);
    expect(seen).toEqual([
      { seed: 7, attempt: 0 },
      { seed: 7, attempt: 1 },
      { seed: 7, attempt: 2 },
      { seed: 7, attempt: 3 },
    ]);
  });

  it('uses a per-attempt rng derived from template id, version, seed and attempt', () => {
    let first = 0;
    const base = mcqTemplate();
    const t = mcqTemplate({
      generate: (rng, ctx) => {
        if (ctx.attempt === 1) first = rng.next();
        return ctx.attempt < 1 ? null : base.generate(rng, ctx);
      },
    });
    buildQuestion(t, 9);
    expect(first).toBe(makeRng('A09.slm-annual:1:9:1').next());
  });

  it('buildQuestion throws SeedRejectedError after maxAttempts', () => {
    let calls = 0;
    const t = mcqTemplate({
      generate: () => {
        calls++;
        return null;
      },
    });
    expect(() => buildQuestion(t, 3, 4)).toThrow(SeedRejectedError);
    expect(calls).toBe(4);
    try {
      buildQuestion(t, 3, 4);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(SeedRejectedError);
      const err = e as SeedRejectedError;
      expect(err.templateId).toBe('A09.slm-annual');
      expect(err.seed).toBe(3);
      expect(err.attempts).toBe(4);
    }
  });

  it('defaults to 20 attempts', () => {
    let calls = 0;
    const t = mcqTemplate({
      generate: () => {
        calls++;
        return null;
      },
    });
    expect(() => buildQuestion(t, 1)).toThrow(SeedRejectedError);
    expect(calls).toBe(20);
  });
});

describe('mcqFromErrors', () => {
  const errors: CommonError<string>[] = [
    { value: '900', mistake: 'Forgot residual value', why: 'Cost less scrap is depreciable.' },
    { value: '1,100', mistake: 'Added residual value', why: 'Scrap is deducted.', key: true },
    { value: '1,000', mistake: 'Used the right answer', why: 'x' },
    { value: '900', mistake: 'Duplicate', why: 'x' },
    { value: '800', mistake: 'Wrong period', why: 'Time apportion.' },
    { value: '700', mistake: 'Wrong rate', why: 'Rate applies to cost.' },
  ];

  it('mcqFromErrors always includes key mistake and 4 distinct options', () => {
    for (let s = 0; s < 50; s++) {
      const r = mcqFromErrors(makeRng(`m${s}`), '1,000', errors);
      expect(r.options.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);
      const texts = r.options.map((o) => o.text);
      expect(new Set(texts).size).toBe(4);
      expect(texts).toContain('1,000');
      expect(texts).toContain('1,100');
      expect(r.options.find((o) => o.id === r.answer)?.text).toBe('1,000');
      expect(r.errors).toHaveLength(3);
      for (const e of r.errors) {
        expect(r.options.some((o) => o.id === e.value)).toBe(true);
        expect(e.value).not.toBe(r.answer);
      }
      const keyErr = r.errors.find((e) => e.key === true);
      expect(keyErr?.mistake).toBe('Added residual value');
      expect(r.options.find((o) => o.id === keyErr?.value)?.text).toBe('1,100');
      expect(r.errors.filter((e) => 'key' in e)).toHaveLength(1);
    }
  });

  it('maps each error to the option showing its text', () => {
    const r = mcqFromErrors(makeRng('map'), '1,000', errors);
    for (const e of r.errors) {
      const text = r.options.find((o) => o.id === e.value)?.text;
      const source = errors.find((x) => x.value === text);
      expect(e.mistake).toBe(source?.mistake);
      expect(e.why).toBe(source?.why);
    }
  });

  it('is deterministic for a given rng seed', () => {
    expect(mcqFromErrors(makeRng('d'), '1,000', errors)).toEqual(
      mcqFromErrors(makeRng('d'), '1,000', errors),
    );
  });

  it('throws when fewer than 3 distinct wrong texts remain', () => {
    expect(() =>
      mcqFromErrors(makeRng('t'), '1,000', [
        { value: '1,000', mistake: 'same as correct', why: 'x' },
        { value: '900', mistake: 'a', why: 'x' },
        { value: '900', mistake: 'dup', why: 'x' },
        { value: '800', mistake: 'b', why: 'x' },
      ]),
    ).toThrow(Error);
  });

  it('key error wins over earlier non-key duplicate', () => {
    for (let n = 0; n < 20; n++) {
      const r = mcqFromErrors(makeRng('k' + n), '1,000', [
        { value: '900', mistake: 'plain', why: 'x' },
        { value: '800', mistake: 'a', why: 'x' },
        { value: '700', mistake: 'b', why: 'x' },
        { value: '600', mistake: 'c', why: 'x' },
        { value: '900', mistake: 'the key one', why: 'y', key: true },
      ]);
      const shown = r.options.find((o) => o.text === '900');
      expect(shown, 'seed ' + n).toBeDefined();
      const err = r.errors.find((e) => e.value === shown?.id);
      expect(err).toMatchObject({ mistake: 'the key one', why: 'y', key: true });
    }
  });

  it('throws when key mistake equals correct answer', () => {
    expect(() =>
      mcqFromErrors(makeRng('t'), '1,000', [
        { value: '1,000', mistake: 'key', why: 'x', key: true },
        { value: '900', mistake: 'a', why: 'x' },
        { value: '800', mistake: 'b', why: 'x' },
        { value: '700', mistake: 'c', why: 'x' },
      ]),
    ).toThrow(/key mistake equals correct answer/);
  });
});
