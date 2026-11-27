import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { SPEC_LIST, templates } from '@/generators/Q/Q17';
import { answer, checkPuzzle, parse, solve, type Solution } from '@/generators/Q/Q17.solve';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q17.row-north-neighbour', 'easy', 'c1'],
  ['Q17.row-south-neighbour', 'easy', 'c1'],
  ['Q17.row-end-seat', 'easy', 'c1'],
  ['Q17.row-count-between', 'easy', 'c1'],
  ['Q17.two-rows-end', 'easy', 'c2'],
  ['Q17.circle-in-neighbour', 'easy', 'c3'],
  ['Q17.circle-in-second', 'easy', 'c3'],
  ['Q17.circle-out-neighbour', 'easy', 'c4'],
  ['Q17.circle-out-second', 'easy', 'c4'],
  ['Q17.row-likes-neighbour', 'easy', 'c6'],
  ['Q17.row-kth-seat', 'medium', 'c1'],
  ['Q17.row-position', 'medium', 'c1'],
  ['Q17.two-rows-faces-neighbour', 'medium', 'c2'],
  ['Q17.two-rows-from-end', 'medium', 'c2'],
  ['Q17.two-rows-across-neighbour', 'medium', 'c2'],
  ['Q17.circle-seven-kth', 'medium', 'c3'],
  ['Q17.circle-out-kth', 'medium', 'c4'],
  ['Q17.circle-in-count', 'medium', 'c5'],
  ['Q17.circle-out-opposite-kth', 'medium', 'c5'],
  ['Q17.row-likes-second', 'medium', 'c6'],
  ['Q17.row-seven-kth', 'complex', 'c1'],
  ['Q17.row-seven-count', 'complex', 'c1'],
  ['Q17.row-eight-kth', 'complex', 'c1'],
  ['Q17.two-rows-across-kth', 'complex', 'c2'],
  ['Q17.circle-eight-kth', 'complex', 'c3'],
  ['Q17.circle-out-eight-kth', 'complex', 'c4'],
  ['Q17.circle-eight-opposite-kth', 'complex', 'c5'],
  ['Q17.circle-out-count', 'complex', 'c5'],
  ['Q17.circle-likes-kth', 'complex', 'c6'],
  ['Q17.circle-out-likes-kth', 'complex', 'c6'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const built = new Map<string, McqQuestion>();
/** Questions are built once and shared by the checks below. */
const build = (t: Template, seed: number) => {
  const key = `${t.id}:${seed}`;
  let q = built.get(key);
  if (q === undefined) {
    q = buildQuestion(t, seed).question as McqQuestion;
    built.set(key, q);
  }
  return q;
};
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, build(t, seed), seed);
};
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const lines = (q: McqQuestion) => q.prompt.text.split('\n');
const clueLines = (q: McqQuestion) => lines(q).filter((l) => /^\d+\. /.test(l));
const questionLine = (q: McqQuestion) => lines(q)[lines(q).length - 1] ?? '';
const swapSides = (s: string) => s.replace(/\b(left|right)\b/g, (m) => (m === 'left' ? 'right' : 'left'));
const specOf = (t: Template) => SPEC_LIST.find((s) => `Q17.${s.name}` === t.id);

describe('Q17 seating arrangement generators', () => {
  it('Q17 has 30 templates as planned, all one-mark MCQs, at least 6 at each difficulty', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q17');
      expect(t.marks, id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  // One harness run per template: each solves 300 puzzles by brute force, so they are kept apart.
  for (const t of templates) {
    it(`${t.id} passes the harness over 300 seeds`, () => {
      const result = runHarness([t], { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
      expect(result.issues.slice(0, 10)).toEqual([]);
    });
  }

  it('every option list has 4 distinct options, one key mistake, and a mistake for each wrong option', () => {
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
    });
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    }, 20);
  });

  it('each puzzle has 5 to 8 people and 4 to 7 numbered clues, given in words with no diagram', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const P = parse(q.prompt.text);
      expect(P.names.length, where).toBeGreaterThanOrEqual(5);
      expect(P.names.length, where).toBeLessThanOrEqual(8);
      const clues = clueLines(q);
      expect(clues.length, where).toBeGreaterThanOrEqual(4);
      expect(clues.length, where).toBeLessThanOrEqual(7);
      expect(clues.map((c) => Number(c.split('.')[0])), where).toEqual(clues.map((_, i) => i + 1));
      expect(q.prompt.tables ?? [], where).toEqual([]);
      expect(q.prompt.text, where).not.toMatch(/diagram|figure|picture/i);
      expect(q.conventions[0], where).toMatch(/own left and right/);
    });
  });

  it('brute force finds exactly one arrangement, and the marked option is its answer', () => {
    each((t, q, seed) => {
      expect(checkPuzzle(q.prompt.text, answerText(q)), `${t.id} seed ${seed}`).toBe(true);
    }, 60);
  });

  it('every clue is needed: leaving any one out allows a second arrangement', () => {
    each((t, q, seed) => {
      const all = clueLines(q);
      for (let i = 0; i < all.length; i++) {
        const text = lines(q).filter((l) => l !== all[i]).join('\n');
        expect(solve(parse(text), 2).length, `${t.id} seed ${seed} without clue ${i + 1}`).toBe(2);
      }
    }, 10);
  });

  it('no clue states the answer outright: the person asked about and the answer are never in one clue', () => {
    each((t, q, seed) => {
      const spec = specOf(t);
      if (spec?.ask !== 'kth') return;
      const m = /of (\w+)\?$/.exec(questionLine(q));
      const asked = m?.[1] ?? '';
      const found = answerText(q);
      for (const c of clueLines(q)) expect(c.includes(asked) && c.includes(found), `${t.id} seed ${seed}: ${c}`).toBe(false);
    });
  });

  it('the key slip is the answer for the other side (or the other way round the table), worked out by the solver', () => {
    each((t, q, seed) => {
      const spec = specOf(t);
      const where = `${t.id} seed ${seed}`;
      const P = parse(q.prompt.text);
      const S = solve(P, 2)[0] as Solution;
      const flipped = answer(P, S, swapSides(questionLine(q)));
      if (spec?.ask === 'count') {
        expect(Number(keyText(q)), where).toBe(Number(answerText(q)) + 1);
      } else if (spec?.ask === 'position') {
        expect(keyText(q).split(' ')[0], where).toBe(flipped.split(' ')[0]);
      } else {
        expect(keyText(q), where).toBe(flipped);
      }
    }, 40);
  });

  it('the solver reads a hand-made puzzle as a person would', () => {
    // Row facing south, from the people's own left: Asha, Bala, Chand, Dina, Eshu.
    const text = [
      'Five friends, Asha, Bala, Chand, Dina and Eshu, sit in a row, all facing south.',
      '1. Asha sits at the extreme left end of the row.',
      '2. Chand sits second to the right of Asha.',
      '3. Eshu sits at one end of the row.',
      '4. Dina sits next to Eshu.',
      'Who sits immediately to the left of Chand?',
    ].join('\n');
    const P = parse(text);
    const found = solve(P, 3);
    expect(found).toHaveLength(1);
    expect(answer(P, found[0] as Solution)).toBe('Bala');
    expect(answer(P, found[0] as Solution, 'Who sits immediately to the right of Chand?')).toBe('Dina');
    expect(answer(P, found[0] as Solution, 'What is Dina’s position from the left end of the row?')).toBe('Fourth from the left end');
    expect(answer(P, found[0] as Solution, 'How many people sit between Asha and Eshu?')).toBe('3');
    // Without clue 4, Bala and Dina can swap.
    expect(solve(parse(text.replace('4. Dina sits next to Eshu.\n', '')), 3)).toHaveLength(2);
  });

  it('the solver turns right anticlockwise for the centre and clockwise for outward, and counts a turned table once', () => {
    const round = (facing: string) =>
      [
        `Five friends, Asha, Bala, Chand, Dina and Eshu, sit around a circular table, all facing ${facing}.`,
        '1. Bala sits immediately to the right of Asha.',
        '2. Chand sits immediately to the right of Bala.',
        '3. Dina sits immediately to the right of Chand.',
        'Who sits immediately to the left of Asha?',
      ].join('\n');
    for (const facing of ['the centre', 'away from the centre']) {
      const P = parse(round(facing));
      const found = solve(P, 3);
      expect(found, facing).toHaveLength(1);
      expect(answer(P, found[0] as Solution), facing).toBe('Eshu');
    }
    // The same order seen from above runs the other way round for the two facings.
    const inP = parse(round('the centre'));
    const outP = parse(round('away from the centre'));
    const a = solve(inP, 1)[0] as Solution;
    const b = solve(outP, 1)[0] as Solution;
    expect(a.seatOf[1]).not.toBe(b.seatOf[1]);
  });
});
