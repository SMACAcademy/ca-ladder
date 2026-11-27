import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q26';
import { ITEMS, aggregates, geoMeanOfRelatives, meanOfRelatives, type Line } from '@/generators/Q/Q26.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q26.price-relative', 'easy', 'c1'],
  ['Q26.quantity-relative', 'easy', 'c1'],
  ['Q26.simple-aggregate', 'easy', 'c1'],
  ['Q26.value-index', 'easy', 'c1'],
  ['Q26.laspeyres-price', 'easy', 'c3'],
  ['Q26.paasche-price', 'easy', 'c3'],
  ['Q26.method-from-formula', 'easy', 'c3'],
  ['Q26.fisher-from-two-indices', 'easy', 'c4'],
  ['Q26.test-from-statement', 'easy', 'c5'],
  ['Q26.percent-change-from-indices', 'easy', 'c6'],
  ['Q26.real-wage', 'easy', 'c7'],
  ['Q26.purchasing-power-of-rupee', 'easy', 'c7'],
  ['Q26.true-statement', 'easy', 'c8'],
  ['Q26.share-index-facts', 'easy', 'c8'],
  ['Q26.simple-mean-of-relatives', 'medium', 'c2'],
  ['Q26.weighted-mean-of-relatives', 'medium', 'c2'],
  ['Q26.family-budget-method', 'medium', 'c2'],
  ['Q26.laspeyres-quantity', 'medium', 'c3'],
  ['Q26.fisher-from-basket', 'medium', 'c4'],
  ['Q26.marshall-edgeworth', 'medium', 'c4'],
  ['Q26.which-index-property', 'medium', 'c5'],
  ['Q26.time-reversal-turn-round', 'medium', 'c5'],
  ['Q26.factor-reversal-quantity', 'medium', 'c5'],
  ['Q26.chain-from-link-relatives', 'medium', 'c6'],
  ['Q26.link-relative-from-fixed-base', 'medium', 'c6'],
  ['Q26.shift-the-base', 'medium', 'c6'],
  ['Q26.wage-to-keep-standard', 'medium', 'c7'],
  ['Q26.share-index-free-float', 'medium', 'c8'],
  ['Q26.missing-weight', 'complex', 'c2'],
  ['Q26.missing-price-laspeyres', 'complex', 'c3'],
  ['Q26.paasche-from-fisher', 'complex', 'c4'],
  ['Q26.fisher-quantity-index', 'complex', 'c5'],
  ['Q26.splice-two-series', 'complex', 'c6'],
  ['Q26.chain-index-later-base', 'complex', 'c6'],
  ['Q26.real-wage-change', 'complex', 'c7'],
  ['Q26.real-sales-growth', 'complex', 'c7'],
];

/** Templates whose options are words or formulas rather than a single figure. */
const TEXT_OPTIONS = new Set([
  'Q26.method-from-formula',
  'Q26.test-from-statement',
  'Q26.true-statement',
  'Q26.share-index-facts',
  'Q26.which-index-property',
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
/** First number in a string such as '₹ 1,20,000', '125.40' or '12.50%'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const cells = (q: McqQuestion, row = 0) => q.prompt.tables?.[0]?.rows[row] ?? [];

/** Shape of an option's figures: rupee prefix, decimals of every number, and the words after the last number. */
function shape(text: string): string {
  const nums = [...text.matchAll(/\d[\d,]*(?:\.(\d+))?/g)];
  const last = nums.at(-1);
  const suffix = last === undefined ? text : text.slice((last.index ?? 0) + last[0].length);
  return `${text.startsWith('₹') ? '₹' : ''}|${nums.map((m) => (m[1] ?? '').length).join(',')}|${suffix}`;
}

describe('Q26 index-number generators', () => {
  it('Q26 has 36 templates, all one-mark MCQs, as planned', () => {
    expect(templates).toHaveLength(36);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q26');
      expect(t.marks, id).toBe(1);
      expect(t.version, id).toBeGreaterThanOrEqual(1);
    }
  });

  it('all Q26 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q26 option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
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

  it('every option list shows its figures in one format', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const shapes = new Set(q.options.map((o) => shape(o.text)));
      expect([...shapes], `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`).toHaveLength(1);
    }, 100);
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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.id === 'Q26.true-statement' ? 8 : 12);
    }
  });

  it('every figure question states the base 100 and its rounding', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const where = `${t.id} seed ${seed}`;
      if (t.id !== 'Q26.share-index-free-float') expect(q.conventions, where).toContain('Index numbers are to base 100: the base period has an index of 100.');
      const rounding = q.conventions.some((c) => /nearest rupee|nearest whole|decimal place/.test(c));
      const whole = /^₹ [\d,]+$|^\d+$/.test(answerText(q));
      expect(rounding || whole, where).toBe(true);
    });
  });

  it('names the method wherever a weighted or averaged index is asked for', () => {
    const named: Record<string, RegExp> = {
      'Q26.laspeyres-price': /Laspeyres’ price index/,
      'Q26.paasche-price': /Paasche’s price index/,
      'Q26.value-index': /value index/,
      'Q26.simple-aggregate': /simple aggregative/,
      'Q26.simple-mean-of-relatives': /simple (arithmetic mean|average) of price relatives|simple arithmetic mean/,
      'Q26.weighted-mean-of-relatives': /weighted (arithmetic )?(mean|average) of price relatives/,
      'Q26.family-budget-method': /family budget method/,
      'Q26.laspeyres-quantity': /Laspeyres’ quantity index/,
      'Q26.fisher-from-basket': /Fisher’s ideal price index/,
      'Q26.marshall-edgeworth': /Marshall-Edgeworth’s price index/,
      'Q26.fisher-quantity-index': /Fisher’s (ideal )?quantity index/,
      'Q26.chain-from-link-relatives': /chain/,
      'Q26.chain-index-later-base': /chain index/,
    };
    for (const [id, re] of Object.entries(named)) {
      for (let seed = 1; seed <= 30; seed++) expect([build(id, seed).prompt.text, ...build(id, seed).conventions].join(' '), `${id} seed ${seed}`).toMatch(re);
    }
  });

  it('keeps the numbers believable', () => {
    each((t, q, seed) => {
      if (t.id === 'Q26.share-index-free-float') return; // its four-digit figures are crore amounts, not years
      const where = `${t.id} seed ${seed}`;
      const text = [q.prompt.text, ...(q.prompt.tables ?? []).flatMap((x) => x.rows.flat()), ...(q.prompt.tables ?? []).flatMap((x) => x.head)].join(' ');
      for (const m of text.matchAll(/\b(20\d\d|19\d\d)\b/g)) {
        const y = Number(m[1]);
        expect(y, where).toBeLessThanOrEqual(2026);
        expect(y, where).toBeGreaterThanOrEqual(t.id === 'Q26.share-index-facts' ? 1978 : 2005);
      }
      for (const m of text.matchAll(/₹ ([\d,]+)/g)) expect(Number((m[1] ?? '').replace(/,/g, '')), where).toBeLessThan(10_000_000);
    });
  });

  it('never refers to a source', () => {
    each((t, q) => {
      for (const s of visibleStrings(q)) expect(s, t.id).not.toMatch(/study material|textbook|the book|publisher|author|\bpage \d|edition/i);
    });
  });

  // ------------------------------------------------------------ hand checks

  it('the index arithmetic agrees with a basket worked by hand', () => {
    const it0 = ITEMS[0] as Line['item'];
    // Rice: 40 → 50, 10 kg → 8 kg; Tea: 300 → 330, 2 kg → 3 kg.
    const rows: Line[] = [
      { item: it0, p0: 40, q0: 10, p1: 50, q1: 8 },
      { item: it0, p0: 300, q0: 2, p1: 330, q1: 3 },
    ];
    const a = aggregates(rows);
    // Σp0q0 = 1000, Σp1q0 = 1160, Σp0q1 = 1220, Σp1q1 = 1390.
    expect([a.p0q0, a.p1q0, a.p0q1, a.p1q1]).toEqual([1000, 1160, 1220, 1390]);
    expect(a.laspeyres).toBeCloseTo(116, 9);
    expect(a.paasche).toBeCloseTo((1390 / 1220) * 100, 9);
    expect(a.fisher).toBeCloseTo(Math.sqrt(116 * (139000 / 1220)), 9);
    expect(a.marshall).toBeCloseTo((2550 / 2220) * 100, 9);
    expect(a.value).toBeCloseTo(139, 9);
    expect(a.simple).toBeCloseTo((380 / 340) * 100, 9);
    expect(a.qLaspeyres).toBeCloseTo(122, 9);
    expect(a.qPaasche).toBeCloseTo((1390 / 1160) * 100, 9);
    // Factor reversal: Fisher's price × Fisher's quantity = value ratio.
    expect((a.fisher / 100) * (Math.sqrt(a.qLaspeyres * a.qPaasche) / 100)).toBeCloseTo(1.39, 9);
    // Time reversal for Fisher: swapping the years gives the reciprocal.
    const back = aggregates(rows.map((r) => ({ item: r.item, p0: r.p1, q0: r.q1, p1: r.p0, q1: r.q0 })));
    expect((a.fisher / 100) * (back.fisher / 100)).toBeCloseTo(1, 9);
    expect((a.marshall / 100) * (back.marshall / 100)).toBeCloseTo(1, 9);
    expect(Math.abs((a.laspeyres / 100) * (back.laspeyres / 100) - 1)).toBeGreaterThan(0.001);
    expect(meanOfRelatives([40, 300], [50, 330])).toBeCloseTo(117.5, 9);
    expect(geoMeanOfRelatives([40, 300], [50, 330])).toBeCloseTo(Math.sqrt(125 * 110), 9);
  });

  it('the Laspeyres and Paasche questions agree with their printed baskets', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const [id, top, bottom] of [
        ['Q26.laspeyres-price', 3, 2],
        ['Q26.paasche-price', 3, 4],
      ] as const) {
        const q = build(id, seed);
        const rows = q.prompt.tables?.[0]?.rows ?? [];
        // Columns: item, p0, q0, p1, q1. Laspeyres: Σp1q0 / Σp0q0; Paasche: Σp1q1 / Σp0q1.
        const weight = id === 'Q26.laspeyres-price' ? bottom : 4;
        const n = rows.reduce((s, r) => s + num(r[top]) * num(r[weight]), 0);
        const d = rows.reduce((s, r) => s + num(r[1]) * num(r[weight]), 0);
        expect(num(answerText(q)), `${id} seed ${seed}`).toBeCloseTo((n / d) * 100, 2);
      }
    }
  });

  it('the real wage answer re-inflates to the money wage', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q26.real-wage', seed);
      const wage = num(/₹ [\d,]+/.exec(q.prompt.text)?.[0]);
      const index = Number(/is (\d{3}) |at (\d{3}) /.exec(q.prompt.text)?.slice(1).find((s) => s !== undefined));
      expect((num(answerText(q)) * index) / 100, `seed ${seed}`).toBe(wage);
      expect(q.errors.find((e) => e.key === true)?.mistake, `seed ${seed}`).toMatch(/Multiplied/);
    }
  });

  it('the time reversal answer times the forward index is 10000', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q26.time-reversal-turn-round', seed);
      const x = Number(/(\d{3}(?:\.5)?)\./.exec(q.prompt.text)?.[1] ?? /(\d{3}(?:\.5)?)[ .]/.exec(q.prompt.text.replace(/\d{4}/g, ''))?.[1]);
      expect(Math.abs(num(answerText(q)) * x - 10000), `seed ${seed}`).toBeLessThan(x * 0.006);
    }
  });

  it('the missing weight and missing price put back give the stated index', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q26.missing-weight', seed);
      expect(byId('Q26.missing-weight').verify(q), `missing-weight seed ${seed}`).toBe(true);
      const p = build('Q26.missing-price-laspeyres', seed);
      expect(cells(p).length).toBe(4);
      expect(p.prompt.tables?.[0]?.rows.some((r) => r[3] === 'x'), `missing-price seed ${seed}`).toBe(true);
    }
  });

  it('the share-index key slip is the other base value', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q26.share-index-free-float', seed);
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value);
      const ratio = num(key?.text) / num(answerText(q));
      expect([10, 0.1].some((r) => Math.abs(ratio - r) < 0.001), `seed ${seed}`).toBe(true);
    }
  });

  // ------------------------------------------------------------ option spread

  it('every wrong option keeps the minimum gap from the answer and stays within ten times it', () => {
    const numeric = templates.filter((t) => !TEXT_OPTIONS.has(t.id));
    for (const t of numeric) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
        for (const v of values) {
          expect(v, `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer + 1e-9);
          expect(v, `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10 - 1e-9);
        }
      }
    }
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => num(o.text));
        const answer = num(answerText(q));
        tally[values.filter((v) => v < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });
});
