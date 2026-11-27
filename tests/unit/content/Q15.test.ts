import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q15';
import {
  codesFor,
  fitsAnyRule,
  isCube,
  isPrime,
  isSquare,
  nextByAnyRule,
  numberCodesFor,
  oneAnswer,
  pos,
  rulesFitting,
  seriesIn,
  singledOut,
  NUMBER_PROPERTIES,
} from '@/generators/Q/Q15.shared';
import { blanksOf, fillIn, growing, mirrored, repeatLengths, rowIn } from '@/generators/Q/Q15.blanks';
import { deduceCode } from '@/generators/Q/Q15.substitution';
import { fixable, nthByAnyRule } from '@/generators/Q/Q15.series';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q15.ap-next', 'easy', 'c1'],
  ['Q15.rising-difference-next', 'easy', 'c1'],
  ['Q15.ratio-next', 'easy', 'c2'],
  ['Q15.square-series-next', 'easy', 'c3'],
  ['Q15.alternating-next', 'easy', 'c4'],
  ['Q15.letter-step-next', 'easy', 'c5'],
  ['Q15.letter-blanks', 'easy', 'c5'],
  ['Q15.shift-code', 'easy', 'c6'],
  ['Q15.opposite-letter-code', 'easy', 'c6'],
  ['Q15.letter-digit-code', 'easy', 'c7'],
  ['Q15.odd-number-out', 'easy', 'c8'],
  ['Q15.second-difference-missing', 'medium', 'c1'],
  ['Q15.special-difference-next', 'medium', 'c1'],
  ['Q15.multiply-add-next', 'medium', 'c2'],
  ['Q15.successive-multiplier-next', 'medium', 'c2'],
  ['Q15.cube-series-next', 'medium', 'c3'],
  ['Q15.alternating-mixed-missing', 'medium', 'c4'],
  ['Q15.letter-rising-gap-next', 'medium', 'c5'],
  ['Q15.letter-blanks-hidden-block', 'medium', 'c5'],
  ['Q15.decode-shift', 'medium', 'c6'],
  ['Q15.letter-number-code', 'medium', 'c6'],
  ['Q15.odd-letter-number-pair', 'medium', 'c8'],
  ['Q15.wrong-term', 'complex', 'c1'],
  ['Q15.alternating-operations-next', 'complex', 'c2'],
  ['Q15.square-cube-alternate-next', 'complex', 'c3'],
  ['Q15.alternating-nth-term', 'complex', 'c4'],
  ['Q15.letter-group-next', 'complex', 'c5'],
  ['Q15.position-shift-code', 'complex', 'c6'],
  ['Q15.reverse-shift-code', 'complex', 'c6'],
  ['Q15.sentence-code', 'complex', 'c7'],
  ['Q15.digit-letter-decode', 'complex', 'c7'],
  ['Q15.odd-pair-out', 'complex', 'c8'],
];

/** Series templates whose prompt ends with the series and whose options are whole numbers. */
const NUMBER_SERIES = PLAN.filter(([id, , c]) => ['c1', 'c2', 'c3', 'c4'].includes(c) && id !== 'Q15.wrong-term' && id !== 'Q15.alternating-nth-term').map(([id]) => id);

/** Small-letter blank series templates. */
const BLANKS = ['Q15.letter-blanks', 'Q15.letter-blanks-hidden-block'];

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
const wrong = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
const caps = (s: string) => [...s.matchAll(/\b[A-Z]{3,}\b/g)].map((m) => m[0]);
const placesOf = (w: string) => [...w].map(pos);

describe('Q15 number series, coding-decoding and odd man out generators', () => {
  it('Q15 has 32 templates as planned, all one-mark MCQs, at least 6 at each difficulty', () => {
    expect(templates).toHaveLength(32);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q15');
      expect(t.marks, id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('all Q15 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q15 option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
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
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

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
      const seen = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) seen.add(build(t.id, seed).prompt.text);
      expect(seen.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('the question never names the property or rule it tests', () => {
    each((t, q, seed) => {
      expect(q.prompt.text, `${t.id} seed ${seed}`).not.toMatch(/prime|square|cube|difference|ratio|alternat|opposite|reverse|shift/i);
    });
  });

  // ------------------------------------------------------------ one answer only

  it('number series: the answer fits a common rule, no wrong option fits any, and nothing else comes next', () => {
    for (const id of NUMBER_SERIES) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build(id, seed);
        const terms = seriesIn(q.prompt.text);
        const answer = Number(answerText(q));
        const where = `${id} seed ${seed}`;
        expect(oneAnswer(terms, answer, wrong(q).map(Number)), where).toBe(true);
        for (const w of wrong(q)) expect(fitsAnyRule(terms.map((x) => (x === null ? Number(w) : x))), `${where}: ${w}`).toBe(false);
        if (terms.at(-1) === null) expect([...nextByAnyRule(terms.slice(0, -1) as number[])], where).toEqual([answer]);
      }
    }
  });

  it('wrong-term: only the answer can be corrected into a common rule', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q15.wrong-term', seed);
      const s = seriesIn(q.prompt.text) as number[];
      expect(fixable(s, s.indexOf(Number(answerText(q)))), `seed ${seed}`).toBe(true);
      for (const w of wrong(q)) expect(fixable(s, s.indexOf(Number(w))), `seed ${seed}: ${w}`).toBe(false);
    }
  });

  it('alternating-nth-term: every common rule gives the same far term', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q15.alternating-nth-term', seed);
      const n = Number(/the (\d+)(st|nd|rd|th) term/.exec(q.prompt.text)?.[1]);
      const all = nthByAnyRule(seriesIn(q.prompt.text) as number[], n);
      expect([...all], `seed ${seed}`).toEqual([Number(answerText(q))]);
    }
  });

  it('letter codes: every common code that fits the example gives the answer', () => {
    for (const id of ['Q15.shift-code', 'Q15.opposite-letter-code', 'Q15.position-shift-code', 'Q15.reverse-shift-code']) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build(id, seed);
        const [w, c, t] = caps(q.prompt.text) as [string, string, string];
        expect([...codesFor(w, c, t)], `${id} seed ${seed}`).toEqual([answerText(q)]);
      }
    }
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q15.letter-number-code', seed);
      const [w, t] = caps(q.prompt.text) as [string, string];
      const code = /\d+(?:-\d+)+/.exec(q.prompt.text)?.[0] ?? '';
      expect([...numberCodesFor(w, code, t)], `seed ${seed}`).toEqual([answerText(q)]);
    }
  });

  it('odd one out: no common property singles out any item but the answer', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q15.odd-number-out', seed);
      const items = q.prompt.text.slice(q.prompt.text.lastIndexOf(': ') + 2).split(', ').map(Number);
      const out = singledOut(items, NUMBER_PROPERTIES);
      expect([...out], `seed ${seed}`).toEqual([items.indexOf(Number(answerText(q)))]);
    }
  });

  it('letter blanks: the answer rebuilds a repeating series, and no wrong option makes the row repeat', () => {
    for (const id of BLANKS) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = build(id, seed);
        const where = `${id} seed ${seed}`;
        const masked = rowIn(q.prompt.text);
        const full = fillIn(masked, answerText(q)) ?? [];
        const p = repeatLengths(full)[0] ?? 0;
        expect(p, where).toBeGreaterThan(0);
        // The whole series is the first p letters written again and again, at least three times.
        expect(full.join(''), where).toBe(full.slice(0, p).join('').repeat(full.length / p));
        expect(full.length / p, where).toBeGreaterThanOrEqual(3);
        for (const w of wrong(q)) expect(repeatLengths(fillIn(masked, w) ?? []), `${where}: ${w}`).toEqual([]);
      }
    }
  });

  it('letter blanks: every slip is drawn, and the answer takes different places in the sorted options', () => {
    for (const id of BLANKS) {
      const mistakes = new Set<string>();
      const ranks = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(id, seed);
        for (const e of q.errors) {
          const m = /^Took the block as (\d+) letters long instead of (\d+)/.exec(e.mistake);
          mistakes.add(m ? `block length ${Number(m[1]) - Number(m[2])}` : e.mistake);
        }
        ranks.add(q.options.map((o) => o.text).sort().indexOf(answerText(q)));
      }
      const expected = id === 'Q15.letter-blanks' ? 4 : 5;
      expect(mistakes.size, id).toBe(expected);
      expect(ranks.size, id).toBe(4);
    }
  });

  it('letter blanks: a hand-made row is read as the solver expects', () => {
    const masked = rowIn('Fill: a b c a _ c a b _ a _ c');
    expect(blanksOf(masked)).toEqual([4, 8, 10]);
    expect(repeatLengths(fillIn(masked, 'bcb') ?? [])).toEqual([3, 6]);
    expect(repeatLengths(fillIn(masked, 'bbc') ?? [])).toEqual([]);
    expect(fillIn(masked, 'bc')).toBeNull();
    // Other readings a wrong option must not give: a mirror, or runs growing round by round.
    expect(mirrored([...'abccba'])).toBe(true);
    expect(mirrored([...'abcabc'])).toBe(false);
    expect(growing([...'aabbaaabbbaa'])).toBe(true);
    expect(growing([...'abcaabbccaa'])).toBe(true);
    expect(growing([...'aabbaabb'])).toBe(false);
  });

  // ------------------------------------------------------------ hand checks

  it('the rule family knows the textbook cases', () => {
    expect(rulesFitting([2, 5, 8, 11, 14])).toContain('constant difference');
    expect(rulesFitting([3, 6, 12, 24, 48])).toContain('constant ratio');
    expect(rulesFitting([2, 5, 10, 17, 26, 37])).toContain('constant second difference');
    expect(rulesFitting([1, 8, 27, 64, 125, 216])).toContain('constant third difference');
    expect(rulesFitting([3, 7, 15, 31, 63])).toContain('multiply by a whole number, then add or subtract');
    expect(rulesFitting([2, 2, 4, 12, 48])).toContain('multipliers that change by a fixed step');
    expect(rulesFitting([1, 20, 4, 18, 7, 16, 10])).toContain('two alternating sub-series');
    expect(rulesFitting([3, 6, 10, 20, 24, 48])).toContain('multiply and add by turns');
    expect(rulesFitting([10, 12, 15, 20, 27])).toContain('differences that are consecutive primes');
    expect(rulesFitting([1, 8, 9, 64, 25, 216])).toContain('squares and cubes of consecutive numbers by turns');
    expect([...nextByAnyRule([2, 5, 8, 11, 14])]).toEqual([17]);
    expect(rulesFitting([1, 2, 4, 7, 12])).toEqual([]);
  });

  it('series answers match a fresh calculation', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const ap = seriesIn(build('Q15.ap-next', seed).prompt.text) as number[];
      expect(Number(answerText(build('Q15.ap-next', seed)))).toBe(2 * (ap.at(-2) ?? 0) - (ap.at(-3) ?? 0));
      const sq = build('Q15.square-series-next', seed);
      const st = seriesIn(sq.prompt.text) as number[];
      const n0 = ((st[1] ?? 0) - (st[0] ?? 0) - 1) / 2;
      expect(Number(answerText(sq))).toBe((n0 + 5) ** 2 + (st[0] ?? 0) - n0 ** 2);
      const sc = build('Q15.square-cube-alternate-next', seed);
      const a = Number(answerText(sc));
      expect(isSquare(a) || isCube(a)).toBe(true);
    }
  });

  it('letter code answers match a hand rule', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q15.opposite-letter-code', seed);
      const [, , t] = caps(q.prompt.text) as [string, string, string];
      expect(placesOf(answerText(q)).map((p, i) => p + (placesOf(t)[i] ?? 0))).toEqual(placesOf(t).map(() => 27));
      const r = build('Q15.reverse-shift-code', seed);
      const [w, c, t2] = caps(r.prompt.text) as [string, string, string];
      const k = pos(c[0] ?? '') - pos(w.at(-1) ?? '');
      expect(answerText(r)).toBe([...t2].reverse().map((l) => String.fromCharCode(l.charCodeAt(0) + k)).join(''));
    }
  });

  it('sentence codes and odd numbers check out', () => {
    expect(deduceCode([[['fresh', 'green', 'tea'], ['ka', 'pa', 'ta']], [['green', 'leaf', 'tea'], ['pa', 'la', 'ta']], [['leaf', 'tea', 'cup'], ['la', 'ta', 'mo']]], 'green')).toEqual(['pa']);
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q15.odd-number-out', seed);
      const items = q.prompt.text.slice(q.prompt.text.lastIndexOf(': ') + 2).split(', ').map(Number);
      const odd = Number(answerText(q));
      const rest = items.filter((x) => x !== odd);
      const shared = [isPrime, isSquare, isCube].filter((f) => rest.every(f) && !f(odd));
      expect(shared.length, `seed ${seed}`).toBeGreaterThan(0);
    }
  });

  it('a series with no common rule is never offered, and a wrong option that fits a rule is refused', () => {
    expect(oneAnswer([2, 4, 8, 16, null], 32, [31, 24, 30])).toBe(true);
    expect(oneAnswer([2, 4, 8, 16, 32, null], 64, [48, 62, 80])).toBe(true);
    expect(oneAnswer([1, 2, 4, 8, null], 16, [15, 10, 12])).toBe(true);
    // 1, 2, 4, 7, 11: rising differences give 16; a wrong option of 16 would not be allowed.
    expect(oneAnswer([1, 2, 4, 7, 11, null], 17, [16, 20, 18])).toBe(false);
  });
});
