import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q22';
import { FRACTION, choose, decimals, err, exactDecimal, frac, fractionMcq, parseDecimal, parseFraction, ratio } from '@/generators/Q/Q22.shared';
import { makeRng } from '@/generators/rng';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q22.coins-heads', 'easy', 'c1'],
  ['Q22.dice-sum', 'easy', 'c1'],
  ['Q22.card-single', 'easy', 'c1'],
  ['Q22.ball-single', 'easy', 'c1'],
  ['Q22.axiom-valid-assignment', 'easy', 'c1'],
  ['Q22.card-either-or', 'easy', 'c2'],
  ['Q22.addition-theorem', 'easy', 'c2'],
  ['Q22.two-balls-no-replacement', 'easy', 'c3'],
  ['Q22.conditional-formula', 'easy', 'c3'],
  ['Q22.independent-both-neither', 'easy', 'c4'],
  ['Q22.odds-to-probability', 'easy', 'c6'],
  ['Q22.probability-to-odds', 'easy', 'c6'],
  ['Q22.expectation-from-table', 'easy', 'c7'],
  ['Q22.fifty-three-days', 'medium', 'c1'],
  ['Q22.divisible-either', 'medium', 'c2'],
  ['Q22.survey-two-activities', 'medium', 'c2'],
  ['Q22.conditional-two-way-table', 'medium', 'c3'],
  ['Q22.two-cards-no-replacement', 'medium', 'c3'],
  ['Q22.dice-given-total', 'medium', 'c3'],
  ['Q22.independent-union', 'medium', 'c4'],
  ['Q22.at-least-one-solves', 'medium', 'c4'],
  ['Q22.at-least-one-success-in-tries', 'medium', 'c4'],
  ['Q22.independent-or-exclusive', 'medium', 'c4'],
  ['Q22.total-probability', 'medium', 'c5'],
  ['Q22.variance-from-table', 'medium', 'c7'],
  ['Q22.game-expected-gain', 'medium', 'c7'],
  ['Q22.expectation-unknown-k', 'medium', 'c7'],
  ['Q22.committee-at-random', 'complex', 'c1'],
  ['Q22.seated-together', 'complex', 'c1'],
  ['Q22.survey-three-events', 'complex', 'c2'],
  ['Q22.three-balls-no-replacement', 'complex', 'c3'],
  ['Q22.second-ball-colour', 'complex', 'c3'],
  ['Q22.exactly-one-solves', 'complex', 'c4'],
  ['Q22.bayes-two-sources', 'complex', 'c5'],
  ['Q22.bayes-three-sources', 'complex', 'c5'],
  ['Q22.bayes-which-bag', 'complex', 'c5'],
  ['Q22.odds-two-solvers', 'complex', 'c6'],
  ['Q22.linear-change-mean-variance', 'complex', 'c7'],
];

/** Templates whose options are statements rather than a single value. */
const TEXT_OPTIONS = new Set(['Q22.axiom-valid-assignment', 'Q22.independent-or-exclusive']);
/** Templates whose options are odds a:b. */
const RATIO_OPTIONS = new Set(['Q22.probability-to-odds']);
/** Templates whose options are expected values rather than probabilities. */
const NOT_PROBABILITY = new Set([
  'Q22.probability-to-odds',
  'Q22.expectation-from-table',
  'Q22.variance-from-table',
  'Q22.game-expected-gain',
  'Q22.expectation-unknown-k',
  'Q22.linear-change-mean-variance',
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
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';

/** The value an option stands for: a fraction, a decimal, odds a:b as a/b, or a gain or loss in rupees. */
function optionValue(text: string): number {
  let m = /^(\d+)\/(\d+)$/.exec(text);
  if (m) return Number(m[1]) / Number(m[2]);
  m = /^(\d+):(\d+)$/.exec(text);
  if (m) return Number(m[1]) / Number(m[2]);
  if (text === 'No gain or loss') return 0;
  m = /^A (gain|loss) of ₹ ([\d,]+\.\d{2})$/.exec(text);
  if (m) return (m[1] === 'loss' ? -1 : 1) * Number((m[2] ?? '').replace(/,/g, ''));
  return Number(text.replace(/%$/, '').replace(/^−/, '-'));
}

describe('Q22 probability generators', () => {
  it('Q22 has 38 templates, as planned', () => {
    expect(templates).toHaveLength(38);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q22');
      expect(t.marks, id).toBe(1);
    }
  });

  it('all Q22 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(60_000);
  }, 90_000);

  it('every Q22 option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      // Every wrong option carries a named mistake.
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
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('options share one format; fractions are in lowest terms and probabilities lie between 0 and 1', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const where = `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`;
      const texts = q.options.map((o) => o.text);
      const fractions = texts.filter((s) => /^\d+\/\d+$/.test(s));
      if (fractions.length > 0) {
        expect(fractions, where).toHaveLength(4);
        for (const s of fractions) expect(parseFraction(s)?.toString(), where).toBe(s);
        expect(q.conventions, where).toContain('Options are fractions in their lowest terms.');
      }
      if (RATIO_OPTIONS.has(t.id)) for (const s of texts) expect(s, where).toMatch(/^\d+:\d+$/);
      const decimalsShown = texts.filter((s) => /^-?\d+\.\d+$/.test(s));
      if (decimalsShown.length > 0) {
        expect(decimalsShown, where).toHaveLength(4);
        expect(new Set(decimalsShown.map((s) => s.split('.')[1]?.length)).size, where).toBe(1);
        expect(q.conventions.join(' '), where).toMatch(/two places|four places|two decimal places/);
      }
      if (!NOT_PROBABILITY.has(t.id)) {
        for (const s of texts) {
          const v = optionValue(s);
          expect(v, where).toBeGreaterThan(0);
          expect(v, where).toBeLessThanOrEqual(1);
        }
      }
    }, 100);
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => optionValue(o.text));
        const answer = optionValue(answerText(q));
        tally[values.filter((v) => v < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.85);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });

  it('never needs a later topic: no binomial, Poisson or normal language', () => {
    each((t, q) => {
      for (const s of visibleStrings(q)) expect(s, t.id).not.toMatch(/binomial|poisson|normal distribution|\bnCr\b/i);
    });
  });

  // ------------------------------------------------------------ hand checks by closed formulas

  it('coins: the answer is the sum of C(n, j) over the asked range, out of 2^n', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q22.coins-heads', seed);
      const n = Number(/(\d) fair coins|tossed (\d) times/.exec(q.prompt.text)?.slice(1).find(Boolean));
      const m = /(exactly|at least|at most) (\d)/.exec(q.prompt.text);
      const k = Number(m?.[2]);
      let good = 0;
      for (let j = 0; j <= n; j++) if (m?.[1] === 'exactly' ? j === k : m?.[1] === 'at least' ? j >= k : j <= k) good += choose(n, j);
      expect(answerText(q), `seed ${seed}`).toBe(frac(good, 2 ** n).toString());
    }
  });

  it('dice-sum: the answer uses 6 − |s − 7| ways and the key is the 11-totals slip', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q22.dice-sum', seed);
      const m = /(exactly|at least|at most) (\d+)/.exec(q.prompt.text);
      const s = Number(m?.[2]);
      let good = 0;
      for (let t = 2; t <= 12; t++) if (m?.[1] === 'exactly' ? t === s : m?.[1] === 'at least' ? t >= s : t <= s) good += 6 - Math.abs(t - 7);
      expect(answerText(q), `seed ${seed}`).toBe(frac(good, 36).toString());
      expect(q.errors.find((e) => e.key === true)?.mistake).toMatch(/11 possible totals/);
    }
  });

  it('fifty-three-days: every variant appears and the answers are 1/7, 2/7, 3/7 or 4/7 as expected', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = build('Q22.fifty-three-days', seed);
      const leap = !/not a leap year/.test(q.prompt.text);
      const days = [...q.prompt.text.matchAll(/53 (\w+)s/g)].map((m) => m[1]);
      const order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const [x, y] = days.map((d) => order.indexOf(d ?? ''));
      const adjacent = days.length === 2 && ((x! + 1) % 7 === y || (y! + 1) % 7 === x);
      const expected = days.length === 1 ? (leap ? '2/7' : '1/7') : leap ? (adjacent ? '3/7' : '4/7') : '2/7';
      seen.add(`${leap}-${days.length}-${adjacent}`);
      expect(answerText(q), `seed ${seed}`).toBe(expected);
    }
    expect(seen.size).toBe(6);
  });

  it('addition-theorem and survey-two-activities ask every variant', () => {
    const asks = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const t = build('Q22.addition-theorem', seed).prompt.text;
      asks.add(/Find P\(\w ∪/.test(t) ? 'union' : /Find P\(\w ∩/.test(t) ? 'both' : 'neither');
    }
    expect(asks.size).toBe(3);
    const surveys = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const t = build('Q22.survey-two-activities', seed).prompt.text;
      surveys.add(/neither/.test(t) ? 'neither' : /exactly one/.test(t) ? 'one' : 'only');
    }
    expect(surveys.size).toBe(3);
  });

  it('independent-or-exclusive: the right statement for each case, and every case appears', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const q = build('Q22.independent-or-exclusive', seed);
      const [a, b, c] = [...q.prompt.text.matchAll(/= (\d+\.\d+)/g)].map((m) => Number(m[1]));
      const product = Math.round((a ?? 0) * (b ?? 0) * 100) / 100;
      const expected = c === 0 ? /mutually exclusive, because/ : Math.abs((c ?? 0) - product) < 1e-9 ? /independent, because/ : /neither independent nor/;
      expect(answerText(q), `seed ${seed}`).toMatch(expected);
      seen.add(expected.source);
    }
    expect(seen.size).toBe(3);
  });

  it('bayes templates: the answer is one path over the total, worked from the table', () => {
    for (const id of ['Q22.bayes-two-sources', 'Q22.bayes-three-sources']) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(id, seed);
        const rows = q.prompt.tables?.[0]?.rows ?? [];
        const good = /not |free of/.test(/(?:found to be|turns out to be) (.+?)\./.exec(q.prompt.text)?.[1] ?? '');
        const from = /came from (.+?)[?.]$/.exec(q.prompt.text)?.[1];
        const paths = rows.map((r) => {
          const share = Number((r[1] ?? '').replace('%', ''));
          const rate = Number((r[2] ?? '').replace('%', ''));
          return share * (good ? 100 - rate : rate);
        });
        const j = rows.findIndex((r) => r[0] === from);
        const total = paths.reduce((x, y) => x + y, 0);
        expect(answerText(q), `${id} seed ${seed}`).toBe(frac(paths[j] ?? 0, total).toString());
      }
    }
  });

  it('bayes-which-bag: the answer is the Bag I path over both paths', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q22.bayes-which-bag', seed);
      const [r1, w1, r2, w2] = [...q.prompt.text.matchAll(/(\d+) red and (\d+) white/g)].flatMap((m) => [Number(m[1]), Number(m[2])]);
      const pI = /1 or 2|greater than 4/.test(q.prompt.text) ? 1 / 3 : 1 / 2;
      const a = (pI * (r1 ?? 0)) / ((r1 ?? 0) + (w1 ?? 0));
      const b = ((1 - pI) * (r2 ?? 0)) / ((r2 ?? 0) + (w2 ?? 0));
      expect(optionValue(answerText(q)), `seed ${seed}`).toBeCloseTo(a / (a + b), 12);
    }
  });

  it('total-probability: the answer weights each rate by its share', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q22.total-probability', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const p = rows.reduce((s, r) => s + (Number((r[1] ?? '').replace('%', '')) / 100) * (Number((r[2] ?? '').replace('%', '')) / 100), 0);
      expect(Number(answerText(q)), `seed ${seed}`).toBeCloseTo(p, 10);
      expect(q.errors.find((e) => e.key === true)?.mistake).toMatch(/simple average/);
    }
  });

  it('expectation and variance tables agree with Σxp and Σx²p − (Σxp)²', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const id of ['Q22.expectation-from-table', 'Q22.variance-from-table']) {
        const q = build(id, seed);
        const rows = q.prompt.tables?.[0]?.rows ?? [];
        const mean = rows.reduce((s, r) => s + Number(r[0]) * Number(r[1]), 0);
        const ex2 = rows.reduce((s, r) => s + Number(r[0]) ** 2 * Number(r[1]), 0);
        expect(rows.reduce((s, r) => s + Number(r[1]), 0)).toBeCloseTo(1, 10);
        expect(Number(answerText(q)), `${id} seed ${seed}`).toBeCloseTo(id.includes('variance') ? ex2 - mean ** 2 : mean, 9);
      }
    }
  });

  it('expectation-unknown-k: k = 1/Σ coefficients, then Σ x × p', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q22.expectation-unknown-k', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const coef = rows.map((r) => Number((r[1] ?? '').replace('k', '') || 1));
      const k = 1 / coef.reduce((a, b) => a + b, 0);
      expect(Number(answerText(q)), `seed ${seed}`).toBeCloseTo(rows.reduce((s, r, i) => s + Number(r[0]) * (coef[i] ?? 0) * k, 0), 9);
    }
  });

  it('game-expected-gain: the answer is P(win) × prize − fee, and the fee is never refunded', () => {
    const faces: [RegExp, number][] = [
      [/a six/, 1],
      [/a four/, 1],
      [/a 5 or a 6/, 2],
      [/a multiple of 3/, 2],
      [/a number less than 3/, 2],
      [/a number from 2 to 5/, 4],
      [/a number greater than 1/, 5],
    ];
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q22.game-expected-gain', seed);
      const [fee = 0, prize = 0] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
      const wins = faces.find(([re]) => re.test(q.prompt.text))?.[1] ?? NaN;
      expect(optionValue(answerText(q)), `seed ${seed}`).toBeCloseTo((wins / 6) * prize - fee, 9);
      expect(q.conventions.join(' ')).toMatch(/not returned/);
    }
  });

  it('linear-change: E(aX + b) = aE(X) + b, V = a²V(X), SD = |a|SD(X)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q22.linear-change-mean-variance', seed);
      const t = q.prompt.text;
      const [mu, v] = [...t.matchAll(/(?:mean|E\(X\) =) (\d+)|(?:variance|V\(X\) =) (\d+)/g)].map((m) => Number(m[1] ?? m[2]));
      const y = /Y = (−?)(\d*)X ([+−]) (\d+)/.exec(t);
      const a = (y?.[1] === '−' ? -1 : 1) * Number(y?.[2] || 1);
      const b = (y?.[3] === '−' ? -1 : 1) * Number(y?.[4]);
      const want = /variance of Y/.test(t) ? a * a * (v ?? 0) : /standard deviation of Y/.test(t) ? Math.abs(a) * Math.sqrt(v ?? 0) : a * (mu ?? 0) + b;
      expect(optionValue(answerText(q)), `seed ${seed}: ${t}`).toBe(want);
    }
  });

  it('second-ball-colour: unseen first ball leaves the chance unchanged; a seen ball changes it', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q22.second-ball-colour', seed);
      const m = /(\d+) (\w+) and (\d+) (\w+) balls/.exec(q.prompt.text);
      const want = /second ball is (\w+)\?/.exec(q.prompt.text)?.[1];
      const [x, cx, y] = [Number(m?.[1]), m?.[2], Number(m?.[3])];
      const wantCount = want === cx ? x : y;
      const seen = /; it is/.test(q.prompt.text);
      expect(answerText(q), `seed ${seed}`).toBe(frac(wantCount, x + y - (seen ? 1 : 0)).toString());
      if (!seen) expect(keyText(q)).toBe(frac(wantCount - 1, x + y - 1).toString());
    }
  });

  it('two-balls and two-cards: the key slip is drawing with replacement where both draws match', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q22.two-cards-no-replacement', seed);
      expect(q.errors.find((e) => e.key === true)?.mistake).toMatch(/put back/);
      const b = build('Q22.two-balls-no-replacement', seed);
      if (/both balls are/.test(b.prompt.text)) expect(b.errors.find((e) => e.key === true)?.mistake).toMatch(/put back/);
    }
  });

  // ------------------------------------------------------------ the shared builders

  it('fractionMcq drops slips equal to the answer, outside 0 to 1 or repeated, and rejects a lost key', () => {
    const base = { prompt: { text: 'Find it.' }, conventions: [], hints: ['h'], working: [{ title: 't', text: 'w' }], explanation: 'e' };
    const q = fractionMcq(makeRng('f'), {
      ...base,
      answer: frac(1, 4),
      errors: [err(frac(1, 3), 'k', 'w', true), err(frac(2, 8), 'same', 'w'), err(frac(5, 4), 'big', 'w'), err(frac(1, 2), 'a', 'w'), err(frac(2, 4), 'dup', 'w'), err(frac(1, 8), 'b', 'w')],
      show: FRACTION,
    });
    expect(q?.options.map((o) => o.text).sort()).toEqual(['1/2', '1/3', '1/4', '1/8']);
    expect(fractionMcq(makeRng('f'), { ...base, answer: frac(1, 4), errors: [err(frac(1, 4), 'k', 'w', true), err(frac(1, 2), 'a', 'w'), err(frac(1, 8), 'b', 'w')], show: FRACTION })).toBeNull();
    expect(fractionMcq(makeRng('f'), { ...base, answer: frac(1, 4), errors: [err(frac(3, 2), 'k', 'w', true), err(frac(1, 2), 'a', 'w'), err(frac(1, 8), 'b', 'w')], show: FRACTION })).toBeNull();
    // A decimal format drops a slip that does not end within its places.
    const d = fractionMcq(makeRng('f'), {
      ...base,
      answer: frac(3, 10),
      errors: [err(frac(1, 5), 'k', 'w', true), err(frac(1, 3), 'endless', 'w'), err(frac(1, 2), 'a', 'w'), err(frac(7, 10), 'b', 'w')],
      show: decimals(2),
    });
    expect(d?.options.map((o) => o.text).sort()).toEqual(['0.20', '0.30', '0.50', '0.70']);
  });

  it('exact helpers write and read fractions and decimals without rounding', () => {
    expect(exactDecimal(frac(27, 400), 4)).toBe('0.0675');
    expect(exactDecimal(frac(1, 3), 4)).toBeNull();
    expect(exactDecimal(frac(-5, 2), 2)).toBe('-2.50');
    expect(parseDecimal('0.0675')?.eq(frac(27, 400))).toBe(true);
    expect(parseFraction('15/36')?.toString()).toBe('5/12');
    expect(ratio(15, 36)).toBe('15/36 = 5/12');
    expect(ratio(5, 12)).toBe('5/12');
  });
});
