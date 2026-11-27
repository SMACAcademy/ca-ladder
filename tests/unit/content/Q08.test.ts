import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q08';
import { P, PLAIN_WORDS, RANK_WORDS, REPEAT_WORDS, countArrangements, fact, labels, letterCounts, numbersIn, walk } from '@/generators/Q/Q08.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q08.multiply-choices', 'easy', 'c1'],
  ['Q08.add-alternatives', 'easy', 'c1'],
  ['Q08.factorial-quotient', 'easy', 'c2'],
  ['Q08.fill-named-posts', 'easy', 'c3'],
  ['Q08.one-person-fixed', 'easy', 'c4'],
  ['Q08.two-always-together', 'easy', 'c5'],
  ['Q08.repetition-allowed', 'easy', 'c6'],
  ['Q08.words-of-given-length', 'easy', 'c7'],
  ['Q08.even-numbers-from-digits', 'easy', 'c8'],
  ['Q08.round-table', 'easy', 'c9'],
  ['Q08.route-through-or-direct', 'medium', 'c1'],
  ['Q08.solve-factorial-equation', 'medium', 'c2'],
  ['Q08.find-n-from-npr-ratio', 'medium', 'c3'],
  ['Q08.particular-thing-always-or-never', 'medium', 'c4'],
  ['Q08.two-people-at-the-ends', 'medium', 'c4'],
  ['Q08.two-never-together', 'medium', 'c5'],
  ['Q08.groups-kept-in-blocks', 'medium', 'c5'],
  ['Q08.letters-alike', 'medium', 'c6'],
  ['Q08.vowels-together', 'medium', 'c7'],
  ['Q08.vowels-in-odd-or-even-places', 'medium', 'c7'],
  ['Q08.numbers-with-zero-among-digits', 'medium', 'c8'],
  ['Q08.numbers-above-a-limit', 'medium', 'c8'],
  ['Q08.round-table-two-together', 'medium', 'c9'],
  ['Q08.necklace-or-same-neighbours', 'medium', 'c9'],
  ['Q08.factorial-fractions', 'complex', 'c2'],
  ['Q08.npr-recurrence', 'complex', 'c3'],
  ['Q08.no-two-next-to-each-other', 'complex', 'c5'],
  ['Q08.two-groups-alternate', 'complex', 'c5'],
  ['Q08.alike-letters-together-or-apart', 'complex', 'c6'],
  ['Q08.codes-with-a-repeat', 'complex', 'c6'],
  ['Q08.place-in-dictionary-order', 'complex', 'c7'],
  ['Q08.sum-of-all-the-numbers', 'complex', 'c8'],
  ['Q08.numbers-of-mixed-lengths', 'complex', 'c8'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 60) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const value = (s: string) => Number(s.replace(/[^\d]/g, ''));

describe('Q08 counting helpers', () => {
  it('fact and P agree with listing the arrangements', () => {
    expect([0, 1, 5].map(fact)).toEqual([1, 1, 120]);
    for (let n = 1; n <= 6; n++) for (let r = 0; r <= n; r++) expect(P(n, r), `${n}P${r}`).toBe(countArrangements(labels(n), r));
    expect(P(3, 4)).toBe(0);
  });

  it('walk treats equal strings as alike and goes in sorted order', () => {
    expect(countArrangements(['A', 'A', 'B'], 3)).toBe(3);
    const seen: string[] = [];
    walk(['B', 'A', 'C'], 2, (s) => seen.push(s.join('')));
    expect(seen).toEqual(['AB', 'AC', 'BA', 'BC', 'CA', 'CB']);
  });

  it('the word lists are what they claim', () => {
    for (const w of [...PLAIN_WORDS, ...RANK_WORDS]) {
      expect(new Set(w).size, w).toBe(w.length);
      expect(w, w).not.toContain('Y');
    }
    for (const w of REPEAT_WORDS) expect([...letterCounts(w).values()].filter((c) => c > 1).length, w).toBeGreaterThanOrEqual(2);
  });
});

describe('Q08 permutation generators', () => {
  it('has 33 templates as planned, all one-mark MCQs', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q08');
      expect(t.marks, id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(4);
  });

  it('all Q08 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every option list has 4 distinct options, a shown key mistake, and every wrong option has its slip', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
      expect(q.errors.filter((e) => e.key === true), where).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      for (const e of q.errors) {
        expect(e.mistake.length, where).toBeGreaterThan(8);
        expect(e.why.length, where).toBeGreaterThan(8);
      }
    });
  });

  it('options are whole numbers, no option is rounded, and no count comes to zero', () => {
    each((t, q, seed) => {
      for (const o of q.options) {
        expect(o.text, `${t.id} seed ${seed}`).toMatch(/^(n = −?)?[\d,]+$/);
        expect(value(o.text), `${t.id} seed ${seed}`).toBeGreaterThan(0);
      }
      expect(q.conventions.join(' '), `${t.id} seed ${seed}`).not.toMatch(/rounded/);
    });
  });

  it('marking accepts the answer and refuses every wrong option', () => {
    each((t, q, seed) => {
      expect(mark(q, { kind: 'mcq', option: q.answer }).correct, `${t.id} seed ${seed}`).toBe(true);
      for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).correct, `${t.id} seed ${seed}`).toBe(false);
    }, 10);
  });

  it('hand-computed cases', () => {
    const find = (id: string, test: (q: McqQuestion) => boolean) => {
      for (let s = 1; s <= 400; s++) {
        const q = build(id, s);
        if (test(q)) return q;
      }
      throw new Error(`no seed for ${id}`);
    };
    // 3 × 4 × 5.
    expect(answerOf(find('Q08.multiply-choices', (q) => numbersIn(q.prompt.text).join() === '3,4,5'))).toBe('60');
    // Three posts from 8 members: 8 × 7 × 6.
    expect(answerOf(find('Q08.fill-named-posts', (q) => q.prompt.text.includes(' 8 members') && q.prompt.text.includes('Auditor') && !q.prompt.text.includes('Spokesperson')))).toBe('336');
    // 8 people, one at the end: 7!.
    expect(answerOf(find('Q08.one-person-fixed', (q) => q.prompt.text.startsWith('8 ')))).toBe('5,040');
    // 7 at a round table: 6!.
    expect(answerOf(find('Q08.round-table', (q) => q.prompt.text.startsWith('6 ')))).toBe('120');
    // 7 beads: 6! ÷ 2.
    expect(answerOf(find('Q08.necklace-or-same-neighbours', (q) => q.prompt.text.startsWith('7 ')))).toBe('360');
    // KOLKATA: 7!/(2! 2!).
    expect(answerOf(find('Q08.letters-alike', (q) => q.prompt.text.includes('KOLKATA')))).toBe('1,260');
    // ASSAM, the two Ss together: 4!/2!.
    expect(answerOf(find('Q08.alike-letters-together-or-apart', (q) => q.prompt.text.includes('ASSAM') && q.prompt.text.includes('two Ss next')))).toBe('12');
    // BHOPAL, vowels O and A together: 5! × 2!.
    expect(answerOf(find('Q08.vowels-together', (q) => q.prompt.text.includes('BHOPAL')))).toBe('240');
    // DELHI: D, E fixed; L has H and I before it, 2 × 2! = 4 words before; rank 5.
    expect(answerOf(find('Q08.place-in-dictionary-order', (q) => q.prompt.text.includes('DELHI')))).toBe('5');
    // 5 seniors, 3 juniors: 5! × 6P3.
    expect(answerOf(find('Q08.no-two-next-to-each-other', (q) => /^5 \w+ and 3 /.test(q.prompt.text)))).toBe('14,400');
    // 4 and 3 in turns: 4! × 3!; 3 and 3: 2 × 3! × 3!.
    expect(answerOf(find('Q08.two-groups-alternate', (q) => q.prompt.text.startsWith('4 accountants and 3')))).toBe('144');
    expect(answerOf(find('Q08.two-groups-alternate', (q) => q.prompt.text.startsWith('3 accountants and 3')))).toBe('72');
  });
});
