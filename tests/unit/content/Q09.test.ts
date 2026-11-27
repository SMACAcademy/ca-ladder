import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q09';
import { countAlike, countSelections, factorial, letterCounts, ncr, npr, pascal, taken } from '@/generators/Q/Q09.math';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const PLAN: [string, Difficulty, string][] = [
  ['Q09.selection-or-arrangement', 'easy', 'c1'],
  ['Q09.npr-to-ncr', 'easy', 'c1'],
  ['Q09.ncr-value', 'easy', 'c2'],
  ['Q09.ncr-edge-values', 'easy', 'c2'],
  ['Q09.ncr-meaning', 'easy', 'c2'],
  ['Q09.complement-find-n', 'easy', 'c3'],
  ['Q09.always-in-or-out', 'easy', 'c4'],
  ['Q09.two-independent-groups', 'easy', 'c5'],
  ['Q09.one-or-more', 'easy', 'c7'],
  ['Q09.lines-chords-triangles', 'easy', 'c8'],
  ['Q09.polygon-diagonals', 'easy', 'c8'],
  ['Q09.find-n-r-from-npr-ncr', 'medium', 'c1'],
  ['Q09.complement-find-r', 'medium', 'c3'],
  ['Q09.factorial-equation-find-n', 'medium', 'c3'],
  ['Q09.addition-rule-value', 'medium', 'c3'],
  ['Q09.two-not-together', 'medium', 'c4'],
  ['Q09.three-kinds-of-goods', 'medium', 'c5'],
  ['Q09.at-least-one', 'medium', 'c6'],
  ['Q09.at-least-or-at-most-two', 'medium', 'c6'],
  ['Q09.alike-things-one-or-more', 'medium', 'c7'],
  ['Q09.at-least-one-from-each-section', 'medium', 'c7'],
  ['Q09.votes-up-to-seats', 'medium', 'c7'],
  ['Q09.pairs-find-how-many', 'medium', 'c8'],
  ['Q09.triangles-with-collinear-points', 'medium', 'c8'],
  ['Q09.groups-of-different-sizes', 'medium', 'c9'],
  ['Q09.select-then-arrange', 'medium', 'c9'],
  ['Q09.addition-rule-twice', 'complex', 'c3'],
  ['Q09.neighbouring-values', 'complex', 'c3'],
  ['Q09.factorial-ratio-find-r', 'complex', 'c3'],
  ['Q09.two-groups-not-together', 'complex', 'c4'],
  ['Q09.team-exact-numbers', 'complex', 'c5'],
  ['Q09.limit-from-each-section', 'complex', 'c6'],
  ['Q09.letters-with-repeats', 'complex', 'c7'],
  ['Q09.lines-with-collinear-points', 'complex', 'c8'],
  ['Q09.groups-of-equal-size', 'complex', 'c9'],
];

/** Templates whose options are words or expressions rather than a single count. */
const TEXT_OPTIONS = new Set([
  'Q09.selection-or-arrangement',
  'Q09.ncr-meaning',
  'Q09.find-n-r-from-npr-ncr',
  'Q09.addition-rule-twice',
  'Q09.neighbouring-values',
]);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const num = (s: string | undefined) => Number(/\d[\d,]*/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const ints = (s: string) => [...s.matchAll(/\d+(?:,\d+)*/g)].map((m) => Number(m[0].replace(/,/g, '')));
const row = (q: McqQuestion) => (q.prompt.tables?.[0]?.rows[0] ?? []).map(Number);

describe('Q09 counting arithmetic', () => {
  it('nCr agrees with Pascal, with the factorial formula and with listing', () => {
    for (let n = 0; n <= 14; n++) {
      for (let r = 0; r <= n; r++) {
        expect(ncr(n, r), `${n}C${r}`).toBe(pascal(n, r));
        expect(ncr(n, r), `${n}C${r}`).toBe(factorial(n) / (factorial(r) * factorial(n - r)));
        expect(countSelections(n, r), `${n}C${r}`).toBe(ncr(n, r));
        expect(npr(n, r)).toBe(ncr(n, r) * factorial(r));
      }
    }
    expect(ncr(5, 7)).toBe(0);
    expect(ncr(5, -1)).toBe(0);
  });

  it('counts alike things and letters', () => {
    expect(countAlike([2, 1])).toBe(3 * 2 - 1);
    expect(countAlike([1, 1, 1], 2)).toBe(3);
    expect(letterCounts('BALLOON')).toEqual([2, 2, 1, 1, 1]);
    expect(countAlike(letterCounts('BALLOON'), 4)).toBe(1 + 2 * ncr(4, 2) + ncr(5, 4));
  });
});

describe('Q09 combination generators', () => {
  it('has the planned templates in order', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q09');
      expect(t.marks, id).toBe(1);
    }
  });

  it('all Q09 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every option list has 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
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
  }, 60_000);

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  }, 60_000);

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        prompts.add(q.prompt.text + q.options.map((o) => o.text).sort().join('|'));
      }
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(['Q09.letters-with-repeats', 'Q09.ncr-meaning'].includes(t.id) ? 6 : 10);
    }
  });

  it('every count option is a whole number within ten times the answer', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        for (const o of q.options) {
          const v = num(o.text);
          expect(Number.isInteger(v), `${t.id} seed ${seed}`).toBe(true);
          expect(v, `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(v, `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    const bad: string[] = [];
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        tally[q.options.map((o) => num(o.text)).filter((v) => v < answer).length]! += 1;
      }
      if (Math.max(...tally) / 300 > 0.85) bad.push(`${t.id} ${tally.join('/')}`);
    }
    expect(bad).toEqual([]);
  });

  it('never offers an option with the same value as the answer under another name', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = build('Q09.addition-rule-twice', seed);
      const value = (s: string) => {
        const m = /(\d+)C(\d+)/.exec(s);
        return pascal(Number(m?.[1]), Number(m?.[2]));
      };
      expect(new Set(q.options.map((o) => value(o.text))).size, `seed ${seed}`).toBe(4);
    }
  });

  it('every wrong option carries a slip and a reason', () => {
    each((t, q, seed) => {
      for (const e of q.errors) {
        expect(e.mistake.length, `${t.id} seed ${seed}`).toBeGreaterThan(8);
        expect(e.why.length, `${t.id} seed ${seed}`).toBeGreaterThan(8);
      }
    });
  }, 60_000);

  // ------------------------------------------------------------ hand checks from the printed question

  const hand = (id: string, fn: (q: McqQuestion) => number) => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build(id, seed);
      expect(num(answerText(q)), `${id} seed ${seed}: ${q.prompt.text}`).toBe(fn(q));
    }
  };

  it('at least, at most and limits agree with the case sums', () => {
    hand('Q09.at-least-one', (q) => {
      const [a, b, r] = ints(q.prompt.text) as [number, number, number];
      let sum = 0;
      for (let i = 1; i <= Math.min(a, r); i++) sum += pascal(a, i) * pascal(b, r - i);
      return sum;
    });
    hand('Q09.at-least-or-at-most-two', (q) => {
      const [a, b, r] = ints(q.prompt.text) as [number, number, number];
      const least = /at least/.test(q.prompt.text);
      return ncr(a + b, r) - (least ? pascal(b, r) + a * pascal(b, r - 1) : Array.from({ length: Math.max(0, Math.min(a, r) - 2) }, (_, k) => pascal(a, k + 3) * pascal(b, r - k - 3)).reduce((s, x) => s + x, 0));
    });
    hand('Q09.limit-from-each-section', (q) => {
      const [s, t, m] = ints(q.prompt.text) as [number, number, number];
      return countSelections(2 * s, t, (has) => Math.max(taken(has, 0, s), taken(has, s, 2 * s)) <= m);
    });
  });

  it('conditions agree with total less rejected', () => {
    hand('Q09.two-not-together', (q) => {
      const [r, n] = ints(q.prompt.text) as [number, number];
      return pascal(n - 2, r) + 2 * pascal(n - 2, r - 1);
    });
    hand('Q09.two-groups-not-together', (q) => {
      const [x, y] = ints(q.prompt.text) as [number, number];
      const [a, b] = row(q) as [number, number];
      return pascal(a - 1, x) * pascal(b, y) + pascal(a - 1, x - 1) * pascal(b - 1, y);
    });
    hand('Q09.always-in-or-out', (q) => {
      const [n, r] = ints(q.prompt.text) as [number, number];
      return /must be one/.test(q.prompt.text) ? pascal(n, r) - pascal(n - 1, r) : pascal(n, r) - pascal(n - 1, r - 1);
    });
  });

  it('figures and groups agree with the closed forms', () => {
    hand('Q09.polygon-diagonals', (q) => {
      const n = ints(q.prompt.text)[0] as number;
      return (n * (n - 3)) / 2;
    });
    hand('Q09.lines-with-collinear-points', (q) => {
      const [n, k] = ints(q.prompt.text) as [number, number];
      return ncr(n - k, 2) + k * (n - k) + 1;
    });
    hand('Q09.triangles-with-collinear-points', (q) => {
      const [n, k] = ints(q.prompt.text) as [number, number];
      return ncr(n - k, 3) + ncr(n - k, 2) * k + (n - k) * ncr(k, 2);
    });
    hand('Q09.groups-of-different-sizes', (q) => {
      const [n, a, b] = ints(q.prompt.text) as [number, number, number];
      return ncr(n, a) * ncr(n - a, b);
    });
    hand('Q09.groups-of-equal-size', (q) => {
      const [n, k] = ints(q.prompt.text) as [number, number];
      const g = n / k;
      // Fix the first free person in each unnamed group: the partner choices multiply.
      let unnamed = 1;
      for (let left = n; left > 0; left -= g) unnamed *= ncr(left - 1, g - 1);
      return /branches/.test(q.prompt.text) ? unnamed * factorial(k) : unnamed;
    });
    hand('Q09.select-then-arrange', (q) => {
      const [a, b, x, y] = ints(q.prompt.text) as [number, number, number, number];
      return ncr(a, x) * ncr(b, y) * npr(x + y, x + y);
    });
    hand('Q09.alike-things-one-or-more', (q) => {
      const [a, b, d] = row(q) as [number, number, number];
      return (a + 1) * (b + 1) * (d + 1) - 1;
    });
    hand('Q09.at-least-one-from-each-section', (q) => {
      const [a, b] = ints(q.prompt.text) as [number, number];
      return (2 ** a - 1) * (2 ** b - 1);
    });
  });
});
