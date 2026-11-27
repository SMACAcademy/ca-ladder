import { describe, expect, it } from 'vitest';
import type { McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q03';
import { equationsIn, evaluate, holds, lin, poly, realRoots, show, smallest, valuesIn } from '@/generators/Q/Q03.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 60) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const build = (id: string, seed: number) => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
};

describe('Q03 helpers', () => {
  it('prints exact values and equations with true minus signs', () => {
    expect(show(-3, 2)).toBe('−3/2');
    expect(show(6, 3)).toBe('2');
    expect(show(1, 0)).toBe('');
    expect(lin([[2, 'x'], [-1, 'y'], [5, '']])).toBe('2x − y + 5');
    expect(poly([1, -5, 6])).toBe('x² − 5x + 6');
    expect(poly([2, 0, -3])).toBe('2x² − 3');
    expect(poly([1, -6, 11, -6])).toBe('x³ − 6x² + 11x − 6');
    expect(smallest([-2, 4, 6])).toEqual([1, -2, -3]);
  });

  it('evaluates printed expressions', () => {
    expect(evaluate('3(x + 2)²', { x: 1 })).toBe(27);
    expect(evaluate('x − 2√x', { x: 16 })).toBe(8);
    expect(evaluate('4^x − 12 × 2^x + 32', { x: 3 })).toBe(0);
    expect(evaluate('(x + 7)/3 − (x − 2)/4', { x: 5 })).toBeCloseTo(13 / 4);
    expect(evaluate('2/x + 3/y', { x: 2, y: 3 })).toBe(2);
    expect(() => evaluate('2 ? 3', {})).toThrow();
    expect(holds('x² − 5x + 6 = 0', { x: 3 })).toBe(true);
  });

  it('reads the equations out of a prompt and the values out of an option', () => {
    expect(equationsIn('Solve 2x + 3y = 7 and x − y = 1.')).toEqual(['2x + 3y = 7', 'x − y = 1']);
    expect(equationsIn('Solve for x: (x + 7)/3 − (x − 2)/4 = 2.')).toEqual(['(x + 7)/3 − (x − 2)/4 = 2']);
    expect(valuesIn('x = −3/2, y = 4')).toEqual([-1.5, 4]);
    expect(realRoots(1, -5, 6)).toEqual([2, 3]);
    expect(realRoots(1, 0, 1)).toEqual([]);
  });
});

describe('Q03 equations generators', () => {
  it('has the planned templates, all one-mark MCQs, at least four at each difficulty', () => {
    expect(templates).toHaveLength(35);
    expect(new Set(templates.map((t) => t.id)).size).toBe(35);
    for (const t of templates) {
      expect(t.kind, t.id).toBe('mcq');
      expect(t.topicId, t.id).toBe('Q03');
      expect(t.marks, t.id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(4);
  });

  it('all Q03 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 30_000);

  it('every option list has 4 distinct options, one key mistake and a why for each wrong one', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
      expect(q.errors.filter((e) => e.key === true), where).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      for (const e of q.errors) {
        expect(e.mistake.length, where).toBeGreaterThan(10);
        expect(e.why.length, where).toBeGreaterThan(10);
      }
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[(buildQuestion(t, seed).question as McqQuestion).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        seen.add(q.prompt.text + q.options.map((o) => o.text).sort().join('|'));
      }
      expect(seen.size, t.id).toBeGreaterThanOrEqual(8);
    }
  });

  it('no gendered words and no hyphen used as a minus sign', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect([q.prompt.text, ...q.conventions, ...q.options.map((o) => o.text)].join(' '), where).not.toMatch(/\b(he|she|his|her)\b/i);
      for (const o of q.options) expect(o.text, where).not.toMatch(/\d-\d| -\d/);
    }, 30);
  });

  it('no two options are equal in value', () => {
    each((t, q, seed) => {
      if (q.options.some((o) => /x²|\(x/.test(o.text))) return;
      const read = q.options.map((o) => valuesIn(o.text.replace(/₹ |degree /g, '').replace(/,(?=\d)/g, '')).join(' '));
      if (read.every((v) => v === '')) return;
      expect(new Set(read).size, `${t.id} seed ${seed}: ${read.join(' | ')}`).toBe(new Set(q.options.map((o) => o.text)).size);
    }, 100);
  });

  it('equal-roots and pairwise-sums answers match the closed formulas', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q03.equal-roots-constant', seed);
      const [a = NaN, b = NaN] = [...(equationsIn(q.prompt.text)[0] ?? '').matchAll(/(\d*)x/g)].map((m) => Number(m[1] === '' ? 1 : m[1]));
      expect(valuesIn(answerOf(q))[0], `seed ${seed}`).toBe((b * b) / (4 * a));

      const s = build('Q03.pairwise-sums', seed);
      const [p = 0, r = 0, u = 0] = valuesIn(s.prompt.text);
      expect(valuesIn(answerOf(s))[0], `seed ${seed}`).toBe((p + r + u) / 2);
    }
  });
});
