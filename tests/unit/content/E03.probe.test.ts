/**
 * Examiner probe for E03. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions) with plain arithmetic written here, for seeds 1000 to 1300 of every
 * template. For the numeric templates each wrong option is also recomputed from its named mistake.
 * Each test records which branch every seed took (scenario, direction, class, variant) and fails if
 * a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E03';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

/** First signed number in a string: '−0.80', '1,250 units', '₹ 2,400', '12.50%'. */
function n(s: string | undefined): number {
  const m = /([−-])?(\d[\d,]*(?:\.\d+)?)/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number((m[2] ?? '').replace(/,/g, ''));
  return m[1] ? -v : v;
}
const rupeesIn = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const optText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answer = (q: McqQuestion) => optText(q, q.answer);
const cell = (q: McqQuestion, r: number, c: number) => n(q.prompt.tables?.[0]?.rows[r]?.[c]);
const dpOf = (s: string) => (/\d\.(\d+)/.exec(s)?.[1] ?? '').length;

/** The option shows `value` at the decimals it is printed with. */
function shows(text: string, value: number): boolean {
  return Number.isFinite(value) && Math.abs(n(text) - value) <= 0.5 * 10 ** -dpOf(text) + 1e-9;
}

/** Answer and every wrong option against the named slips (mistake text → value). */
function checkFigures(q: McqQuestion, expected: number, slips: Record<string, number>) {
  expect(shows(answer(q), expected), `${q.id} answer ${answer(q)} vs ${expected}`).toBe(true);
  for (const e of q.errors ?? []) {
    const v = slips[e.mistake];
    expect(v, `${q.id}: unknown mistake “${e.mistake}”`).toBeDefined();
    expect(shows(optText(q, e.value), v as number), `${q.id}: ${e.mistake} shows ${optText(q, e.value)}, slip gives ${v}`).toBe(true);
  }
  expect((q.errors ?? []).some((e) => e.key === true)).toBe(true);
}

function expectBranches(seen: Set<string>, all: string[]) {
  for (const b of all) expect(seen.has(b), `branch ${b} never appeared`).toBe(true);
}

// ---------------------------------------------------------------- recognition templates

describe('E03 probe: recognition and theory', () => {
  it('determinant-of-demand: the answer works on buyers (or on sellers when “not” is asked)', () => {
    const seen = new Set<string>();
    const supply = /raw materials|technology|number of firms|wages/;
    for (const s of SEEDS) {
      const q = build('E03.determinant-of-demand', s);
      const not = / not a determinant/.test(q.prompt.text);
      seen.add(not ? 'not' : 'is');
      expect(supply.test(answer(q))).toBe(not);
      for (const o of q.options) if (o.id !== q.answer) expect(supply.test(o.text)).toBe(!not);
    }
    expectBranches(seen, ['is', 'not']);
  });

  it('law-exception-identify: scene read by its own words; Giffen and Veblen are each other’s key slip', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.law-exception-identify', s);
      const t = q.prompt.text;
      const kind = /no longer afford/.test(t)
        ? 'Giffen'
        : /sign of status/.test(t)
          ? 'Veblen'
          : /standard of living/.test(t)
            ? 'conspicuous necessity'
            : /expecting it to rise further/.test(t)
              ? 'Expectation'
              : /falls in .+ buy more/.test(t)
                ? 'No exception'
                : '?';
      seen.add(kind);
      expect(answer(q)).toContain(kind);
      const key = q.errors?.find((e) => e.key === true);
      const keyText = optText(q, key?.value ?? '');
      if (kind === 'Giffen') expect(keyText).toContain('Veblen');
      if (kind === 'Veblen') expect(keyText).toContain('Giffen');
      if (kind === 'conspicuous necessity') expect(keyText).toContain('Veblen');
    }
    expectBranches(seen, ['Giffen', 'Veblen', 'conspicuous necessity', 'Expectation', 'No exception']);
  });

  it('external-effect-on-demand: others’ buying or the price decides the effect; snob and Veblen are told apart', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.external-effect-on-demand', s);
      const t = q.prompt.text;
      const kind = /friends and neighbours have bought/.test(t) ? 'bandwagon' : /has become common/.test(t) ? 'snob' : /price is raised/.test(t) ? 'Veblen' : '?';
      seen.add(kind);
      expect(answer(q).toLowerCase()).toContain(kind.toLowerCase());
      expect(q.options).toHaveLength(4);
      // Every scene reads as a sentence: no 'buy more a ...'.
      expect(t).not.toMatch(/buy more an? /);
      const keyText = optText(q, q.errors?.find((e) => e.key === true)?.value ?? '');
      if (kind === 'bandwagon') expect(keyText).toContain('snob');
      if (kind === 'snob') expect(keyText).toContain('Veblen');
      if (kind === 'Veblen') expect(keyText).toContain('snob');
    }
    expectBranches(seen, ['bandwagon', 'snob', 'Veblen']);
  });

  it('law-reasons: each case gets its own explanation', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.law-reasons', s);
      const t = q.prompt.text;
      const a = answer(q);
      if (/Giffen good slope/.test(t)) {
        seen.add('giffen');
        expect(a).toBe('Its negative income effect is stronger than its substitution effect.');
      } else if (/Veblen good rise/.test(t)) {
        seen.add('veblen');
        expect(a).toMatch(/mark of status/);
      } else if (/conspicuous necessity still bought/.test(t)) {
        seen.add('necessity');
        expect(a).toMatch(/standard of living/);
      } else if (/shortage/.test(t)) {
        seen.add('expect');
        expect(a).toMatch(/expect its price to rise/);
      } else {
        seen.add('not-a-reason');
        expect(t).toMatch(/not one of the reasons/);
        expect(a).toMatch(/^Sellers offer more|sign of status/);
      }
    }
    expectBranches(seen, ['giffen', 'veblen', 'necessity', 'expect', 'not-a-reason']);
  });

  /** Effect of one event on the market's demand, from the relations the question states. */
  function effect(event: string, good: string, sub: string, comp: string): string {
    const p = /The price of (.+) (falls|rises)\./.exec(event);
    if (p) {
      const up = p[2] === 'rises';
      if (p[1] === good) return up ? 'con' : 'ext';
      if (p[1] === sub) return up ? 'inc' : 'dec';
      if (p[1] === comp) return up ? 'dec' : 'inc';
      return '?';
    }
    if (/incomes rise/.test(event)) return 'inc';
    if (/incomes fall/.test(event)) return 'dec';
    if (/tastes turn towards|expect the price/.test(event)) return 'inc';
    return '?';
  }
  const OUT: Record<string, RegExp> = {
    ext: /^An extension of demand/,
    con: /^A contraction of demand/,
    inc: /^An increase in demand/,
    dec: /^A decrease in demand/,
  };

  it('movement-or-shift: relations are stated in the conventions; outcome recomputed', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.movement-or-shift', s);
      const rel = /^(.+) and (.+) are substitutes; (.+) and .+ are complements\.$/.exec(q.conventions?.[1] ?? '');
      expect(rel, q.id).not.toBeNull();
      const good = /demand for (.+)\?$/.exec(q.prompt.text)?.[1] ?? '';
      const sub = (rel?.[1] ?? '').toLowerCase();
      const comp = rel?.[3] ?? '';
      expect(rel?.[2]).toBe(good);
      const o = effect(q.prompt.text.split(' What happens')[0] ?? '', good, sub, comp);
      seen.add(o);
      expect(answer(q)).toMatch(OUT[o] as RegExp);
    }
    expectBranches(seen, ['ext', 'con', 'inc', 'dec']);
  });

  it('which-change-shifts-demand: the answer has the asked effect; own price is the key slip for a shift', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.which-change-shifts-demand', s);
      const t = q.prompt.text;
      const m = /, (.+) and (.+) are substitutes, while (.+) and .+ are complements\./.exec(t);
      if (!m) throw new Error(t);
      const [, sub, good, comp] = m as unknown as [string, string, string, string];
      const want = /to the right\?/.test(t) ? 'inc' : /to the left\?/.test(t) ? 'dec' : 'ext';
      seen.add(want);
      expect(effect(answer(q), good, sub, comp)).toBe(want);
      for (const o of q.options) if (o.id !== q.answer) expect(effect(o.text, good, sub, comp)).not.toBe(want);
      const key = optText(q, q.errors?.find((e) => e.key === true)?.value ?? '');
      const k = effect(key, good, sub, comp);
      expect(want === 'ext' ? k === 'inc' : k === 'ext' || k === 'con').toBe(true);
    }
    expectBranches(seen, ['inc', 'dec', 'ext']);
  });

  it('movement-and-shift-together: both changes classified from the stated relations', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.movement-and-shift-together', s);
      const t = q.prompt.text;
      const m = /where (.+) and (.+) are substitutes and (.+) and .+ are complements\. First: (.+?\.) Second: (.+?\.) How/.exec(t);
      if (!m) throw new Error(t);
      const [, sub, good, comp, first, second] = m as unknown as string[];
      const a = effect(first as string, good as string, sub as string, comp as string);
      const b = effect(second as string, good as string, sub as string, comp as string);
      seen.add(`${a}+${b}`);
      const want = `${a === 'ext' ? 'An extension' : 'A contraction'} along the demand curve, together with a shift of the curve to the ${b === 'inc' ? 'right' : 'left'}`;
      expect(answer(q)).toBe(want);
    }
    expectBranches(seen, ['ext+inc', 'ext+dec', 'con+inc', 'con+dec']);
  });

  it('degree-of-elasticity: degree from the description', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.degree-of-elasticity', s);
      const t = q.prompt.text;
      let d: string;
      if (/vertical|Whatever the price/.test(t)) d = 'Perfectly inelastic';
      else if (/horizontal/.test(t)) d = 'Perfectly elastic';
      else if (/rectangular hyperbola/.test(t)) d = 'Unitary elastic';
      else {
        const m = /A (\d+)% fall .+ by (?:exactly )?(\d+)%/.exec(t);
        const r = Number(m?.[2]) / Number(m?.[1]);
        d = r === 1 ? 'Unitary elastic' : r > 1 ? 'Relatively elastic' : 'Relatively inelastic';
      }
      seen.add(d);
      expect(answer(q).startsWith(d)).toBe(true);
    }
    expectBranches(seen, ['Perfectly inelastic', 'Relatively inelastic', 'Unitary elastic', 'Relatively elastic', 'Perfectly elastic']);
  });

  it('total-outlay-verdict: outlays recomputed; percentage and arc methods agree with the verdict', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.total-outlay-verdict', s);
      const [p1, q1, p2, q2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as number[];
      const dOut = (p2 as number) * (q2 as number) - (p1 as number) * (q1 as number);
      const fall = (p2 as number) < (p1 as number);
      const v = dOut === 0 ? 'Equal to 1' : (dOut > 0) === fall ? 'Greater than 1' : 'Less than 1';
      seen.add(`${v}/${fall ? 'fall' : 'rise'}`);
      expect(answer(q).startsWith(v)).toBe(true);
      const dq = Math.abs((q2 as number) - (q1 as number));
      const dp = Math.abs((p2 as number) - (p1 as number));
      const arc = (dq / ((q1 as number) + (q2 as number))) / (dp / ((p1 as number) + (p2 as number)));
      if (v === 'Equal to 1') expect(Math.abs(arc - 1)).toBeLessThan(1e-9);
      else {
        const pct = dq / (q1 as number) / (dp / (p1 as number));
        expect(v === 'Greater than 1' ? pct > 1 && arc > 1 : pct < 1 && arc < 1).toBe(true);
      }
    }
    expectBranches(seen, ['Greater than 1/fall', 'Greater than 1/rise', 'Less than 1/fall', 'Less than 1/rise', 'Equal to 1/fall', 'Equal to 1/rise']);
  });

  it('total-outlay-schedule: exactly one range fits the question', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.total-outlay-schedule', s);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const out = rows.map((r) => n(r[0]) * n(r[1]));
      const wantU = /unitary elastic\?/.test(q.prompt.text);
      seen.add(wantU ? 'u' : 'i');
      const hits = out.slice(0, -1).map((o, k) => (wantU ? out[k + 1] === o : (out[k + 1] as number) < o)).flatMap((h, k) => (h ? [k] : []));
      expect(hits.length).toBe(1);
      const k = hits[0] as number;
      expect(answer(q)).toBe(`From ${rows[k]?.[0]} to ${rows[k + 1]?.[0]}`);
    }
    expectBranches(seen, ['u', 'i']);
  });

  it('good-from-income-response: class from the two percentages', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.good-from-income-response', s);
      const t = q.prompt.text;
      const y = Number(/rises by (\d+)%/.exec(t)?.[1]);
      let c: string;
      if (/do not change/.test(t)) c = 'zero';
      else {
        const m = /(rise|fall) by (\d+)%\. Prices/.exec(t);
        const e = (m?.[1] === 'fall' ? -1 : 1) * (Number(m?.[2]) / y);
        c = e < 0 ? 'inferior' : e < 1 ? 'necessity' : 'luxury';
      }
      seen.add(c);
      expect(answer(q)).toContain(c);
    }
    expectBranches(seen, ['zero', 'inferior', 'necessity', 'luxury']);
  });

  it('income-substitution-effects: price effect and class recomputed', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.income-substitution-effects', s);
      const t = q.prompt.text;
      const se = Number(/alone would raise the quantity bought by (\d+) kg/.exec(t)?.[1]);
      const m = /fall (raises|lowers) the quantity bought by (\d+) kg/.exec(t);
      const ie = (m?.[1] === 'raises' ? 1 : -1) * Number(m?.[2]);
      const net = se + ie;
      const cls = ie > 0 ? 'a normal good' : net > 0 ? 'an inferior good that still obeys the law of demand' : 'a Giffen good';
      seen.add(cls);
      expect(answer(q)).toBe(`Quantity ${net >= 0 ? 'rises' : 'falls'} by ${Math.abs(net)} kg: ${cls}`);
    }
    expectBranches(seen, ['a normal good', 'an inferior good that still obeys the law of demand', 'a Giffen good']);
  });
});

// ---------------------------------------------------------------- price elasticity figures

describe('E03 probe: price elasticity', () => {
  it('percent-method-elasticity', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.percent-method-elasticity', s);
      const [p1, q1, p2, q2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as [number, number, number, number];
      seen.add(p2 > p1 ? 'rise' : 'fall');
      const dq = Math.abs(q2 - q1);
      const dp = Math.abs(p2 - p1);
      checkFigures(q, dq / q1 / (dp / p1), {
        'Took the new price and quantity as the base.': dq / q2 / (dp / p2),
        'Used the arc (mid-point) formula.': dq / (q1 + q2) / (dp / (p1 + p2)),
        'Divided the price change by the quantity change.': dp / p1 / (dq / q1),
        'Divided the change in units by the change in rupees.': dq / dp,
      });
    }
    expectBranches(seen, ['rise', 'fall']);
  });

  it('quantity-change-from-elasticity', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.quantity-change-from-elasticity', s);
      const t = q.prompt.text;
      const e = n(/ is (\d+\.\d+)\./.exec(t)?.[1]);
      const [p1, p2] = rupeesIn(t) as [number, number];
      seen.add(p2 > p1 ? 'rise' : 'fall');
      expect(t).toMatch(p2 > p1 ? /fall\?$/ : /rise\?$/);
      const dp = (Math.abs(p2 - p1) / p1) * 100;
      checkFigures(q, e * dp, {
        'Measured the price change from the new price.': e * (Math.abs(p2 - p1) / p2) * 100,
        'Divided the price change by the elasticity.': dp / e,
        'Took quantity to change by the same percentage as price.': dp,
        'Multiplied the elasticity by the change in rupees.': e * Math.abs(p2 - p1),
      });
    }
    expectBranches(seen, ['rise', 'fall']);
  });

  it('price-for-sales-target', () => {
    for (const s of SEEDS) {
      const q = build('E03.price-for-sales-target', s);
      const t = q.prompt.text;
      const p = rupeesIn(t)[0] as number;
      const e = n(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
      const x = Number(/by (\d+)%/.exec(t)?.[1]);
      const cut = x / e / 100;
      checkFigures(q, p * (1 - cut), {
        'Multiplied the target by the elasticity.': p * (1 - (x * e) / 100),
        [`Cut the price by ${x}%, the same as the sales target.`]: p * (1 - x / 100),
        'Raised the price instead of cutting it.': p * (1 + cut),
        'Measured the cut from the new price.': p / (1 + cut),
      });
    }
  });

  it('new-quantity-after-price-change', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.new-quantity-after-price-change', s);
      const t = q.prompt.text;
      const q1 = n(/sells ([\d,]+) /.exec(t)?.[1]);
      const [p1, p2] = rupeesIn(t) as [number, number];
      const e = n(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
      const rise = p2 > p1;
      seen.add(rise ? 'rise' : 'fall');
      const sg = rise ? -1 : 1;
      const dp = Math.abs(p2 - p1) / p1;
      checkFigures(q, q1 * (1 + sg * e * dp), {
        'Measured the price change from the new price.': q1 * (1 + (sg * e * Math.abs(p2 - p1)) / p2),
        'Moved quantity in the same direction as price.': q1 * (1 - sg * e * dp),
        'Divided the price change by the elasticity.': q1 * (1 + (sg * dp) / e),
        'Gave the change in quantity, not the new quantity.': q1 * e * dp,
      });
    }
    expectBranches(seen, ['rise', 'fall']);
  });

  it('arc-elasticity: key slip names the percentage method without calling it point elasticity', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.arc-elasticity', s);
      const [p1, q1, p2, q2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as [number, number, number, number];
      seen.add(p2 > p1 ? 'rise' : 'fall');
      const dq = Math.abs(q2 - q1);
      const dp = Math.abs(p2 - p1);
      const qs = dq / (q1 + q2);
      const ps = dp / (p1 + p2);
      checkFigures(q, qs / ps, {
        'Used the percentage method, dividing by the original values.': dq / q1 / (dp / p1),
        'Took the new price and quantity as the base.': dq / q2 / (dp / p2),
        'Divided the price term by the quantity term.': ps / qs,
        'Divided the quantity change by the average but the price change by the sum.': (2 * qs) / ps,
        'Divided the quantity change by the sum but the price change by the average.': qs / (2 * ps),
      });
      expect(JSON.stringify(q)).not.toMatch(/\(point\)/);
    }
    expectBranches(seen, ['rise', 'fall']);
  });

  it('point-elasticity-from-function', () => {
    for (const s of SEEDS) {
      const q = build('E03.point-elasticity-from-function', s);
      const t = q.prompt.text;
      const m = /Q = ([\d,]+) − ([\d.]+)P/.exec(t);
      const a = n(m?.[1]);
      const b = n(m?.[2]);
      const p = n(/price of ₹ ([\d,]+)/.exec(t)?.[1]);
      const qty = a - b * p;
      checkFigures(q, (b * p) / qty, {
        'Took the coefficient of P (ΔQ ÷ ΔP) alone as the elasticity.': b,
        'Used ΔP ÷ ΔQ, the slope of the curve as drawn.': p / qty / b,
        'Multiplied by quantity ÷ price.': (b * qty) / p,
        'Left out the coefficient of P.': p / qty,
      });
    }
  });

  it('arc-elasticity-from-function', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.arc-elasticity-from-function', s);
      const t = q.prompt.text;
      const m = /Q = ([\d,]+) − ([\d.]+)P/.exec(t);
      const a = n(m?.[1]);
      const b = n(m?.[2]);
      const [p1, p2] = rupeesIn(t) as [number, number];
      seen.add(p2 > p1 ? 'rise' : 'fall');
      const q1 = a - b * p1;
      const q2 = a - b * p2;
      const arc = (Math.abs(q2 - q1) / (q1 + q2)) / (Math.abs(p2 - p1) / (p1 + p2));
      checkFigures(q, arc, {
        'Gave the point elasticity at the starting price.': (b * p1) / q1,
        'Gave the point elasticity at the new price.': (b * p2) / q2,
        'Divided the price term by the quantity term.': 1 / arc,
      });
    }
    expectBranches(seen, ['rise', 'fall']);
  });

  it('point-elasticity-from-two-observations', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.point-elasticity-from-two-observations', s);
      const [p1, q1, p2, q2] = [cell(q, 0, 0), cell(q, 0, 1), cell(q, 1, 0), cell(q, 1, 1)] as [number, number, number, number];
      const p3 = n(/price of ₹ ([\d,]+)\?/.exec(q.prompt.text)?.[1]);
      const b = Math.abs((q2 - q1) / (p2 - p1));
      const q3 = q1 - b * (p3 - p1);
      seen.add(p3 > Math.max(p1, p2) ? 'above' : p3 < Math.min(p1, p2) ? 'below' : 'between');
      checkFigures(q, (b * p3) / q3, {
        'Gave the arc elasticity between the two observed points.': (Math.abs(q2 - q1) / (q1 + q2)) / (Math.abs(p2 - p1) / (p1 + p2)),
        'Gave the point elasticity at the first observed price.': (b * p1) / q1,
        'Gave the point elasticity at the second observed price.': (b * p2) / q2,
        'Used ΔP ÷ ΔQ instead of ΔQ ÷ ΔP.': p3 / q3 / b,
      });
    }
    expectBranches(seen, ['above', 'below', 'between']);
  });

  it('geometric-point-elasticity', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.geometric-point-elasticity', s);
      const t = q.prompt.text;
      const [top, p] = rupeesIn(t) as [number, number];
      const base = n(/quantity axis at ([\d,]+)/.exec(t)?.[1]);
      const qty = n(/and ([\d,]+) \w+ are demanded/.exec(t)?.[1]);
      expect(Math.abs(qty - base * (1 - p / top))).toBeLessThan(1e-9);
      const lower = base - qty;
      const upper = qty;
      // Segments measured along the quantity axis are in the same ratio as along the line.
      seen.add(lower > upper ? 'elastic' : 'inelastic');
      checkFigures(q, lower / upper, {
        'Divided the upper segment by the lower segment.': upper / lower,
        'Divided the lower segment by the whole line.': lower / base,
        'Divided the upper segment by the whole line.': upper / base,
      });
    }
    expectBranches(seen, ['elastic', 'inelastic']);
  });

  it('unit-elastic-price: mid-point of the line, both coefficient kinds', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.unit-elastic-price', s);
      const m = /Q = ([\d,]+) − ([\d.]+)P/.exec(q.prompt.text);
      const a = n(m?.[1]);
      const b = n(m?.[2]);
      seen.add(Number.isInteger(b) ? 'whole b' : 'fractional b');
      checkFigures(q, a / b / 2, {
        'Gave the price at which nothing is demanded.': a / b,
        'Set price equal to quantity.': a / (1 + b),
        'Used ΔP ÷ ΔQ instead of ΔQ ÷ ΔP.': (a * b) / (1 + b * b),
        'Took half the quantity intercept as the price.': a / 2,
      });
      expect(q.errors?.find((e) => e.key === true)?.mistake).toBe('Gave the price at which nothing is demanded.');
    }
    expectBranches(seen, ['whole b', 'fractional b']);
  });

  it('price-for-given-elasticity: every k', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.price-for-given-elasticity', s);
      const t = q.prompt.text;
      const m = /Q = ([\d,]+) − ([\d.]+)P/.exec(t);
      const a = n(m?.[1]);
      const b = n(m?.[2]);
      const k = n(/equal to (\d+\.\d+)\?/.exec(t)?.[1]);
      seen.add(String(k));
      checkFigures(q, (k * a) / (b * (1 + k)), {
        [`Found the price where elasticity is ${(1 / k).toFixed(2)}.`]: a / (b * (1 + k)),
        'Left out the (1 + k) when solving.': (k * a) / b,
        'Gave the price of unit elasticity.': a / (2 * b),
      });
    }
    expectBranches(seen, ['0.25', '0.75', '1.5', '2', '3', '4']);
  });

  it('revenue-after-price-change', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.revenue-after-price-change', s);
      const t = q.prompt.text;
      const q1 = n(/sells ([\d,]+) /.exec(t)?.[1]);
      const p1 = rupeesIn(t)[0] as number;
      const e = n(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
      const d = Number(/by (\d+)%/.exec(t)?.[1]) / 100;
      const sg = /raised/.test(t) ? 1 : -1;
      const p2 = p1 * (1 + sg * d);
      const q2 = q1 * (1 - sg * e * d);
      seen.add(`${sg > 0 ? 'raise' : 'cut'}/${e > 1 ? 'elastic' : 'inelastic'}`);
      checkFigures(q, p2 * q2, {
        'Left the quantity unchanged.': p2 * q1,
        'Moved quantity in the same direction as price.': p2 * q1 * (1 + sg * e * d),
        'Used the old price with the new quantity.': p1 * q2,
        'Assumed the total outlay stays the same.': p1 * q1,
      });
    }
    expectBranches(seen, ['raise/elastic', 'raise/inelastic', 'cut/elastic', 'cut/inelastic']);
  });
});

// ---------------------------------------------------------------- the demand function

describe('E03 probe: demand function', () => {
  const fn = (t: string) => {
    const m = /Qd = ([\d,]+) − (\d+)P \+ (\d+)I/.exec(t);
    return [n(m?.[1]), n(m?.[2]), n(m?.[3])] as [number, number, number];
  };

  it('demand-function-value', () => {
    for (const s of SEEDS) {
      const q = build('E03.demand-function-value', s);
      const t = q.prompt.text;
      const [a, b, c] = fn(t);
      const p = n(/price is ₹ ([\d,]+)/.exec(t)?.[1]);
      const inc = n(/income is ₹ (\d+) thousand/.exec(t)?.[1]);
      checkFigures(q, a - b * p + c * inc, {
        'Added the price term.': a + b * p + c * inc,
        'Left out the income term.': a - b * p,
        'Subtracted the income term.': a - b * p - c * inc,
        'Swapped price and income.': a - b * inc + c * p,
      });
    }
  });

  it('demand-function-shift-or-movement: both questions', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.demand-function-shift-or-movement', s);
      const t = q.prompt.text;
      const [, b, c] = fn(t);
      const [p1, p2] = [...t.matchAll(/₹ ([\d,]+)(?![\d,]| thousand)/g)].map((m) => n(m[1])) as [number, number];
      const [i1, i2] = [...t.matchAll(/₹ (\d+) thousand/g)].map((m) => n(m[1])) as [number, number];
      const shift = c * (i2 - i1);
      const move = b * (p2 - p1);
      if (/shift the demand curve/.test(t)) {
        seen.add('shift');
        checkFigures(q, shift, {
          'Took the net change in quantity.': shift - move,
          'Gave the movement caused by the price rise.': move,
          'Multiplied by the new income level.': c * i2,
          'Multiplied by the old income level.': c * i1,
        });
      } else {
        seen.add('movement');
        checkFigures(q, move, {
          'Gave the shift caused by the rise in income.': shift,
          'Took the net change in quantity.': Math.abs(shift - move),
          'Multiplied by the new price level.': b * p2,
          'Multiplied by the old price level.': b * p1,
        });
      }
    }
    expectBranches(seen, ['shift', 'movement']);
  });
});

// ---------------------------------------------------------------- income, cross and advertisement

describe('E03 probe: income, cross and advertisement elasticity', () => {
  const classOf = (e: number) => (e < 0 ? 'an inferior good' : e < 1 ? 'a normal good and a necessity' : 'a normal good and a luxury');

  it('income-elasticity: sign kept, original base', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.income-elasticity', s);
      const [y1, q1, y2, q2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as [number, number, number, number];
      const e = (q2 - q1) / q1 / ((y2 - y1) / y1);
      seen.add(classOf(e));
      checkFigures(q, e, {
        'Dropped the minus sign.': -e,
        'Gave the answer a minus sign.': -e,
        'Took the new income and quantity as the base.': (q2 - q1) / q2 / ((y2 - y1) / y2),
        'Divided the income change by the quantity change.': 1 / e,
        'Used the arc (mid-point) formula.': (q2 - q1) / (q1 + q2) / ((y2 - y1) / (y1 + y2)),
      });
      expect(q.explanation).toContain(classOf(e));
      expect(q.prompt.text).not.toMatch(/(\w+) of \1/);
    }
    expectBranches(seen, ['an inferior good', 'a normal good and a necessity', 'a normal good and a luxury']);
  });

  it('income-elasticity-and-class: figure and class', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.income-elasticity-and-class', s);
      const [y1, q1, y2, q2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as [number, number, number, number];
      const e = (q2 - q1) / q1 / ((y2 - y1) / y1);
      seen.add(classOf(e));
      expect(shows(answer(q), e)).toBe(true);
      expect(answer(q).endsWith(classOf(e))).toBe(true);
    }
    expectBranches(seen, ['an inferior good', 'a normal good and a necessity', 'a normal good and a luxury']);
  });

  it('income-elasticity-new-quantity: amounts read naturally; slips recomputed', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.income-elasticity-new-quantity', s);
      const t = q.prompt.text;
      expect(t).not.toMatch(/(\w+) of [\w ]*\1 a month/);
      const q1 = n(/buy ([\d,]+) /.exec(t)?.[1]);
      const e = n(/ is ([−-]?\d+\.\d+)\./.exec(t)?.[1]);
      const [y1, y2] = rupeesIn(t) as [number, number];
      const dy = (y2 - y1) / y1;
      seen.add(`${e < 0 ? 'inferior' : 'normal'}/${dy > 0 ? 'up' : 'down'}`);
      checkFigures(q, q1 * (1 + e * dy), {
        'Dropped the minus sign of the income elasticity.': q1 * (1 - e * dy),
        'Moved quantity against income.': q1 * (1 - e * dy),
        'Measured the income change from the new income.': q1 * (1 + (e * (y2 - y1)) / y2),
        'Divided the income change by the elasticity.': q1 * (1 + dy / e),
        'Gave the change in quantity, not the new quantity.': Math.abs(q1 * e * dy),
      });
      expect(q.explanation.charAt(0)).toBe(q.explanation.charAt(0).toUpperCase());
    }
    expectBranches(seen, ['inferior/up', 'inferior/down', 'normal/up', 'normal/down']);
  });

  it('price-and-income-together: first-order sum, as the conventions state', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.price-and-income-together', s);
      const t = q.prompt.text;
      expect(q.conventions).toContain('Work out each effect from the original values and add the two effects.');
      const ep = n(/price elasticity of demand is ([−-]?\d+\.\d+)/.exec(t)?.[1]);
      const ey = n(/income elasticity of demand is ([−-]?\d+\.\d+)/.exec(t)?.[1]);
      const pm = /price of .+? (rises|falls) by (\d+)%/.exec(t);
      const p = (pm?.[1] === 'rises' ? 1 : -1) * Number(pm?.[2]);
      const ym = /incomes (rise|fall) by (\d+)%/.exec(t);
      const y = (ym?.[1] === 'rise' ? 1 : -1) * Number(ym?.[2]);
      seen.add(`${p > 0 ? 'p up' : 'p down'}/${y > 0 ? 'y up' : 'y down'}/${ey < 0 ? 'inferior' : 'normal'}`);
      checkFigures(q, -ep * p + ey * y, {
        'Let quantity move with price.': ep * p + ey * y,
        'Left out the income effect.': -ep * p,
        'Left out the price effect.': ey * y,
        'Subtracted the income effect.': -ep * p - ey * y,
      });
    }
    for (const b of ['p up/y up', 'p down/y up', 'p up/y down', 'p down/y down']) {
      expect([...seen].some((x) => x.startsWith(b)), b).toBe(true);
    }
    expect([...seen].some((x) => x.endsWith('inferior'))).toBe(true);
  });

  it('cross-elasticity: sign kept, original base', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.cross-elasticity', s);
      const [p1, q1, p2, q2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as [number, number, number, number];
      const e = (q2 - q1) / q1 / ((p2 - p1) / p1);
      seen.add(e > 0 ? 'substitutes' : 'complements');
      checkFigures(q, e, {
        'Dropped the minus sign.': -e,
        'Gave the answer a minus sign.': -e,
        'Took the new price and quantity as the base.': (q2 - q1) / q2 / ((p2 - p1) / p2),
        'Divided the price change by the quantity change.': 1 / e,
        'Used the arc (mid-point) formula.': (q2 - q1) / (q1 + q2) / ((p2 - p1) / (p1 + p2)),
      });
    }
    expectBranches(seen, ['substitutes', 'complements']);
  });

  it('cross-elasticity-and-relation', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.cross-elasticity-and-relation', s);
      const [p1, q1, p2, q2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as [number, number, number, number];
      const e = (q2 - q1) / q1 / ((p2 - p1) / p1);
      const rel = e > 0 ? 'substitutes' : 'complements';
      seen.add(rel);
      expect(shows(answer(q), e)).toBe(true);
      expect(answer(q).endsWith(rel)).toBe(true);
      expect(q.explanation.charAt(0)).toBe(q.explanation.charAt(0).toUpperCase());
    }
    expectBranches(seen, ['substitutes', 'complements']);
  });

  it('cross-elasticity-new-quantity', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('E03.cross-elasticity-new-quantity', s);
      const t = q.prompt.text;
      const q1 = n(/sells ([\d,]+) /.exec(t)?.[1]);
      const e = n(/price of .+? is ([−-]?\d+\.\d+)\./.exec(t)?.[1]);
      const [p1, p2] = rupeesIn(t) as [number, number];
      const d = (p2 - p1) / p1;
      seen.add(`${e > 0 ? 'sub' : 'comp'}/${d > 0 ? 'up' : 'down'}`);
      checkFigures(q, q1 * (1 + e * d), {
        'Dropped the minus sign of the cross elasticity.': q1 * (1 - e * d),
        [`Moved ${/demand for (.+?) with respect/.exec(t)?.[1]} against the price of ${/price of (.+?) is/.exec(t)?.[1]}.`]: q1 * (1 - e * d),
        'Measured the price change from the new price.': q1 * (1 + (e * (p2 - p1)) / p2),
        'Divided the price change by the elasticity.': q1 * (1 + d / e),
        'Gave the change in quantity, not the new quantity.': Math.abs(q1 * e * d),
      });
    }
    expectBranches(seen, ['sub/up', 'sub/down', 'comp/up', 'comp/down']);
  });

  it('advertisement-elasticity: mixed-base slips are each one base taken from the new values', () => {
    for (const s of SEEDS) {
      const q = build('E03.advertisement-elasticity', s);
      const [a1, s1, a2, s2] = [cell(q, 0, 1), cell(q, 0, 2), cell(q, 1, 1), cell(q, 1, 2)] as [number, number, number, number];
      const ds = s2 - s1;
      const da = a2 - a1;
      checkFigures(q, ds / s1 / (da / a1), {
        'Took the new spending and sales as the base.': ds / s2 / (da / a2),
        'Divided the change in advertising by the change in sales.': da / a1 / (ds / s1),
        'Used the arc (mid-point) formula.': ds / (s1 + s2) / (da / (a1 + a2)),
        'Measured the change in sales from the new sales.': ds / s2 / (da / a1),
        'Measured the change in advertising from the new budget.': ds / s1 / (da / a2),
      });
    }
  });

  it('advertisement-new-sales', () => {
    for (const s of SEEDS) {
      const q = build('E03.advertisement-new-sales', s);
      const t = q.prompt.text;
      const s1 = n(/sells ([\d,]+) units/.exec(t)?.[1]);
      const e = n(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
      const [a1, a2] = rupeesIn(t) as [number, number];
      const d = (a2 - a1) / a1;
      checkFigures(q, s1 * (1 + e * d), {
        'Measured the budget change from the new budget.': s1 * (1 + (e * (a2 - a1)) / a2),
        'Divided the budget change by the elasticity.': s1 * (1 + d / e),
        'Raised sales by the same percentage as the budget.': s1 * (1 + d),
        'Gave the rise in sales, not the new sales.': s1 * e * d,
      });
    }
  });

  it('advertisement-budget-needed', () => {
    for (const s of SEEDS) {
      const q = build('E03.advertisement-budget-needed', s);
      const t = q.prompt.text;
      const a1 = rupeesIn(t)[0] as number;
      const e = n(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
      const x = Number(/by (\d+)%/.exec(t)?.[1]);
      const rise = x / e / 100;
      checkFigures(q, a1 * (1 + rise), {
        'Multiplied the sales target by the elasticity.': a1 * (1 + (x * e) / 100),
        [`Raised the budget by ${x}%, the same as the sales target.`]: a1 * (1 + x / 100),
        'Measured the rise from the new budget.': a1 / (1 - rise),
        'Gave the extra spending, not the new budget.': a1 * rise,
      });
    }
  });
});

describe('E03 probe: coverage', () => {
  it('every template was probed', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});

describe('E03 examiner probe: external effects', () => {
  it('external-effect-on-demand: all twelve goods are reached and the answer letter varies', () => {
    const goods = new Set<string>();
    const letters = new Set<string>();
    for (let s = 1000; s <= 1600; s++) {
      const q = build('E03.external-effect-on-demand', s);
      const m = /buy (.+?) because|stop buying (.+?) now|buy more (.+?) after/.exec(q.prompt.text);
      goods.add(m?.[1] ?? m?.[2] ?? m?.[3] ?? '?');
      letters.add(q.answer);
    }
    expect(goods.has('?')).toBe(false);
    expect(goods.size).toBe(12);
    expect(letters.size).toBe(4);
  });
});
