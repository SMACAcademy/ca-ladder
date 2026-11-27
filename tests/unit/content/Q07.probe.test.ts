/**
 * Examiner's probe for Q07: every answer and every named slip recomputed from the printed question,
 * over seeds beyond the report. Nothing here imports the generators' arithmetic.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/Q/Q07';
import { pack } from '@/content/Q/Q07.pack';

const SEEDS = 600;
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const cells = (q: McqQuestion, row = 0, t = 0) => (q.prompt.tables?.[t]?.rows[row] ?? []).map(num);
const f4 = (x: number) => Math.round(x * 1e4) / 1e4;
const pvA = (r: number, n: number) => (1 - (1 + r / 100) ** -n) / (r / 100);
const disc = (r: number, n: number) => (1 + r / 100) ** -n;
const rupeesOf = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const byId = (id: string) => templates.find((t) => t.id === id) as Template;
const text = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answer = (q: McqQuestion) => text(q, q.answer);
const rx = (q: McqQuestion, re: RegExp, i = 1) => Number((re.exec(q.prompt.text)?.[i] ?? 'NaN').replace(/,/g, '').replace(/\.$/, ''));
const factors = (q: McqQuestion) => [rx(q, /annuity factor at [\d.]+% for \d+ [a-z-]+ as ([\d.]+)/), rx(q, /discount factor for [a-z-]+ \d+ as ([\d.]+)/)] as [number, number];
const power = (q: McqQuestion) => rx(q, /\^\d+ = ([\d.]+)/);

/** A slip: a pattern on its mistake and the number the option must show. */
type Slip = [RegExp, number];
interface Expect {
  key: number;
  slips: Slip[];
}

function check(id: string, dp: number, solve: (q: McqQuestion) => Expect, seeds = SEEDS): Set<string> {
  const drawn = new Set<string>();
  const close = (a: number, b: number, where: string) => expect(Math.abs(a - b), where).toBeLessThanOrEqual(0.5 * 10 ** -dp + 1e-6);
  for (let seed = 4; seed <= seeds; seed++) {
    const q = buildQuestion(byId(id), seed).question as McqQuestion;
    const e = solve(q);
    const where = `${id} seed ${seed}`;
    close(num(answer(q)), e.key, `${where} answer`);
    for (const w of q.errors) {
      const s = e.slips.find(([re]) => re.test(w.mistake));
      expect(s, `${where} unlisted slip: ${w.mistake}`).toBeDefined();
      close(num(text(q, w.value)), (s as Slip)[1], `${where}: ${w.mistake}`);
      drawn.add((s as Slip)[0].source);
    }
  }
  return drawn;
}

const everyDrawn = (drawn: Set<string>, slips: number) => expect(drawn.size).toBe(slips);

describe('Q07 examiner probe: recomputed from the printed question', () => {
  it('bond-yearly-interest', () => {
    const d = check('Q07.bond-yearly-interest', 0, (q) => {
      const [face = 0, c = 0, price = 0] = cells(q);
      const n = rx(q, /(\d+)(?= (?:of the )?bonds)/);
      const one = (face * c) / 100;
      return { key: n * one, slips: [[/on the price paid/, (n * price * c) / 100], [/half a year/, (n * one) / 2], [/on one bond/, one], [/gain or loss/, n * (one + face - price)]] };
    });
    everyDrawn(d, 4);
  });

  it('bond-price-two-year', () => {
    const d = check('Q07.bond-price-two-year', 0, (q) => {
      const [face = 0, c = 0] = cells(q);
      const d1 = cells(q, 0, 1)[1] ?? 0;
      const d2 = cells(q, 1, 1)[1] ?? 0;
      const C = (face * c) / 100;
      return {
        key: C * d1 + (C + face) * d2,
        slips: [[/face value as the value/, face], [/undiscounted/, C * d1 + C * d2 + face], [/Left out the repayment/, C * d1 + C * d2], [/every payment for 2/, (2 * C + face) * d2], [/without discounting/, 2 * C + face]],
      };
    });
    everyDrawn(d, 5);
  });

  it('bond-price-from-factors', () => {
    const d = check('Q07.bond-price-from-factors', 0, (q) => {
      const [face = 0, c = 0, , n = 0] = cells(q);
      const [A, D] = factors(q);
      const C = (face * c) / 100;
      return {
        key: C * A + face * D,
        slips: [[/face value as the value/, face], [/undiscounted/, C * A + face], [/Left out the repayment/, C * A], [/whole term/, (n * C + face) * D], [/without discounting/, n * C + face]],
      };
    });
    everyDrawn(d, 5);
  });

  it('bond-price-half-yearly', () => {
    const d = check('Q07.bond-price-half-yearly', 0, (q) => {
      const [face = 0, c = 0, y = 0, n = 0] = cells(q);
      const [A, D] = factors(q);
      const h = (face * c) / 200;
      return {
        key: h * A + face * D,
        slips: [
          [/full yearly interest/, 2 * h * A + face * D],
          [/everything fell yearly/, 2 * h * f4(pvA(y, n)) + face * f4(disc(y, n))],
          [/yearly rate of/, h * f4(pvA(y, 2 * n)) + face * f4(disc(y, 2 * n))],
          [/Counted \d+ periods/, h * f4(pvA(y / 2, n)) + face * f4(disc(y / 2, n))],
          [/undiscounted/, h * A + face],
        ],
      };
    });
    everyDrawn(d, 5);
  });

  it('bond-price-when-rate-changes: figure and direction; the coupons-from-the-last-year slip includes the face', () => {
    const d = check('Q07.bond-price-when-rate-changes', 0, (q) => {
      const [face = 0, c = 0, n = 0] = cells(q);
      const [y1 = 0, A1 = 0, D1 = 0] = cells(q, 0, 1);
      const [y2 = 0, A2 = 0, D2 = 0] = cells(q, 1, 1);
      const C = (face * c) / 100;
      const gap = Math.abs(C * A1 + face * D1 - C * A2 - face * D2);
      const dir = y2 > y1 ? 'Falls' : 'Rises';
      expect(answer(q).startsWith(dir), q.prompt.text).toBe(true);
      return {
        key: gap,
        slips: [[/same way/, gap], [/Revalued the coupons/, Math.abs(C * (A1 - A2))], [/Revalued the face/, Math.abs(face * (D1 - D2))], [/change in rate/, (face * Math.abs(y1 - y2)) / 100], [/from the last year/, Math.abs((n * C + face) * (D1 - D2))]],
      };
    });
    everyDrawn(d, 5);
  });

  it('bond-buy-at-market-price: each option’s decision follows from its own figure, except the reversed rule', () => {
    const d = check('Q07.bond-buy-at-market-price', 0, (q) => {
      const [face = 0, c = 0, , n = 0, market = 0] = cells(q);
      const [A, D] = factors(q);
      const C = (face * c) / 100;
      const value = C * A + face * D;
      expect(answer(q).startsWith(value > market ? 'Buy' : 'Do not buy')).toBe(true);
      const num2 = (t: string) => rupeesOf(t)[0] ?? NaN;
      for (const w of q.errors) {
        const t = text(q, w.value);
        const says = t.startsWith('Buy');
        if (/Reversed/.test(w.mistake)) expect(num2(t)).toBe(num2(answer(q)));
        else expect(says, t).toBe(num2(t) > market);
      }
      return { key: value, slips: [[/Reversed/, value], [/undiscounted/, C * A + face], [/without discounting/, n * C + face], [/whole term/, (n * C + face) * D], [/face value as the value/, face]] };
    });
    everyDrawn(d, 5);
  });

  it('bond-premium-or-discount: never a wrong option with the right conclusion', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = buildQuestion(byId('Q07.bond-premium-or-discount'), seed).question as McqQuestion;
      const [, c = 0, y = 0] = cells(q);
      const word = c > y ? 'Above' : c < y ? 'Below' : 'Equal';
      expect(answer(q).startsWith(word)).toBe(true);
      for (const w of q.errors) expect(text(q, w.value).startsWith(word), q.prompt.text).toBe(false);
    }
  });

  it('emi-monthly-after-down-payment', () => {
    const d = check('Q07.emi-monthly-after-down-payment', 0, (q) => {
      const [price = 0, down = 0] = rupeesOf(q.prompt.text);
      const r = rx(q, /at ([\d.]+)% a year/);
      const n = rx(q, /in (\d+) equal/);
      const F = power(q);
      const i = r / 1200;
      const loan = price - down;
      const emi = (L: number) => (L * i) / (1 - 1 / F);
      return {
        key: emi(loan),
        slips: [
          [/original loan/, (loan + loan * i * n) / n],
          [/Divided the loan/, loan / n],
          [/full price/, emi(price)],
          [/on the day of the loan/, emi(loan) / (1 + i)],
          [/yearly rate/, (loan * (r / 100)) / (1 - (1 + r / 100) ** -n)],
        ],
      };
    });
    everyDrawn(d, 5);
  });

  it('emi-total-interest', () => {
    const d = check('Q07.emi-total-interest', 0, (q) => {
      const [loan = 0, r = 0, n = 0] = cells(q);
      const F = power(q);
      const emi = Math.round((loan * (r / 1200)) / (1 - 1 / F));
      const interest = n * emi - loan;
      const flat = (loan * r * n) / 1200;
      return { key: interest, slips: [[/on the original loan/, flat], [/half the loan/, flat / 2], [/too many/, interest + emi], [/too few/, interest - emi], [/all the instalments/, n * emi]] };
    });
    everyDrawn(d, 5);
  });

  it('the printed instalment is the true one, and the instalment parts run the balance', () => {
    const instalment = (L: number, r: number, n: number) => (L * (r / 1200)) / (1 - (1 + r / 1200) ** -n);
    const a = check('Q07.emi-interest-in-first-instalment', 0, (q) => {
      const [L = 0, r = 0, n = 0, E = 0] = cells(q);
      expect(Math.abs(E - instalment(L, r, n))).toBeLessThanOrEqual(0.51);
      const I = (L * r) / 1200;
      return { key: I, slips: [[/Spread/, (n * E - L) / n], [/repays the loan/, E - I], [/off before/, ((L - E) * r) / 1200], [/divided by/, L / n]] };
    });
    everyDrawn(a, 4);
    const b = check('Q07.emi-principal-in-first-instalment', 0, (q) => {
      const [L = 0, r = 0, n = 0, E = 0] = cells(q);
      const I = (L * r) / 1200;
      return { key: E - I, slips: [[/interest part/, I], [/divided by/, L / n], [/whole instalment/, E], [/on the instalment/, E * (1 - r / 1200)]] };
    });
    everyDrawn(b, 4);
    const c = check('Q07.emi-interest-in-second-instalment', 0, (q) => {
      const [L = 0, r = 0, n = 0, E = 0] = cells(q);
      const i = r / 1200;
      const bal = L * (1 + i) - E;
      return { key: bal * i, slips: [[/original loan/, L * i], [/whole first/, (L - E) * i], [/equal share/, (L - L / n) * i], [/repays the loan/, E - bal * i]] };
    });
    everyDrawn(c, 4);
    const t = check('Q07.emi-principal-in-third-instalment', 0, (q) => {
      const [L = 0, r = 0, n = 0, E = 0] = cells(q);
      const i = r / 1200;
      const b1 = L * (1 + i) - E;
      const b2 = b1 * (1 + i) - E;
      return { key: E - b2 * i, slips: [[/first month/, E - L * i], [/second month/, E - b1 * i], [/interest part/, b2 * i], [/divided by/, L / n], [/two whole/, E - (L - 2 * E) * i]] };
    });
    everyDrawn(t, 5);
  });

  it('loan-years-to-clear-by-log, from the printed logs, and the exact answer rounds the same', () => {
    const d = check('Q07.loan-years-to-clear-by-log', 1, (q) => {
      const [L = 0, A = 0] = rupeesOf(q.prompt.text);
      const r = rx(q, /at ([\d.]+)% a year/);
      const logR = rx(q, /Use log [\d.]+ = ([\d.]+)/);
      const logB = rx(q, /and log [\d.]+ = ([\d.]+)/);
      const i = r / 100;
      const n = logR / logB;
      expect(Math.abs(Math.log(A / (A - L * i)) / Math.log(1 + i) - n)).toBeLessThan(0.1);
      return { key: n, slips: [[/Divided the loan/, L / A], [/first year/, L / (A - L * i)], [/by the rate/, logR / i], [/loan ÷ instalment/, Math.log10(L / A) / logB]] };
    });
    everyDrawn(d, 4);
  });

  it('real-rate, each mode', () => {
    const modes = new Set<string>();
    const d = check('Q07.real-rate', 2, (q) => {
      const [a = 0, b = 0] = [...q.prompt.text.matchAll(/([\d.]+)% a year/g)].map((m) => Number(m[1]));
      const t = q.prompt.text;
      if (/What nominal rate/.test(t)) {
        modes.add('nominal');
        return { key: a + b, slips: [[/off the real rate/, a - b], [/Gave the real rate/, a], [/Gave the inflation/, b], [/percentage of the real/, a * (1 + b / 100)]] };
      }
      if (/What is the inflation/.test(t)) {
        modes.add('inflation');
        return { key: a - b, slips: [[/Added the two/, a + b], [/Gave the nominal/, a], [/Gave the real/, b], [/Halved/, (a - b) / 2]] };
      }
      modes.add('real');
      return { key: a - b, slips: [[/Added inflation/, a + b], [/Gave the nominal/, a], [/Gave the inflation/, b], [/percentage of the nominal/, a * (1 - b / 100)]] };
    });
    expect(modes.size).toBe(3);
    expect(d.size).toBeGreaterThanOrEqual(10);
  });

  it('real-rate-from-effective', () => {
    const d = check('Q07.real-rate-from-effective', 2, (q) => {
      const r = rx(q, /([\d.]+)% a year, compounded/);
      const inf = rx(q, /inflation is ([\d.]+)%/);
      const m = /half-yearly/.test(q.prompt.text) ? 2 : 4;
      const e = Math.round(((1 + r / m / 100) ** m - 1) * 1e6) / 1e4;
      return { key: e - inf, slips: [[/quoted rate/, r - inf], [/Left out inflation/, e], [/Added inflation/, e + inf], [/before compounding/, ((1 + (r - inf) / m / 100) ** m - 1) * 100]] };
    });
    everyDrawn(d, 4);
  });

  it('real-return-compare-deposits: the winner on printed rates, no tie', () => {
    const freq = { annually: 1, 'half-yearly': 2, quarterly: 4, monthly: 12 } as const;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = buildQuestion(byId('Q07.real-return-compare-deposits'), seed).question as McqQuestion;
      const inf = rx(q, /inflation is ([\d.]+)%/);
      const offers = [...q.prompt.text.matchAll(/Deposit ([XY]) pays ([\d.]+)% a year compounded ([a-z-]+)/g)].map((m) => {
        const f = freq[m[3] as keyof typeof freq];
        return { d: m[1], e: Math.round(((1 + Number(m[2]) / f / 100) ** f - 1) * 1e4 + 1e-7) / 100 };
      });
      const [a, b] = offers as [{ d: string; e: number }, { d: string; e: number }];
      expect(Math.abs(a.e - b.e)).toBeGreaterThanOrEqual(0.05 - 1e-9);
      const best = a.e > b.e ? a : b;
      expect(answer(q)).toBe(`Deposit ${best.d}, ${(best.e - inf).toFixed(2)}%`);
    }
  });

  it('cagr-two-years: halving, 3-year spread and end-value slips', () => {
    const d = check('Q07.cagr-two-years', 2, (q) => {
      const [a = 0, b = 0] = rupeesOf(q.prompt.text);
      const g = ((b - a) / a) * 100;
      return { key: (Math.sqrt(b / a) - 1) * 100, slips: [[/Halved the total growth\.$/, g / 2], [/whole period/, g], [/over 3 years/, g / 3], [/on the end value/, ((b - a) / b) * 50]] };
    });
    everyDrawn(d, 4);
  });

  it('cagr-investment and cagr-from-yearly-figures use the printed root', () => {
    const a = check('Q07.cagr-investment', 2, (q) => {
      const [s = 0, e = 0] = rupeesOf(q.prompt.text);
      const n = rx(q, /and (\d+) years later/);
      const R = e / s;
      return {
        key: (rx(q, /\^\(1\/\d\) = ([\d.]+)/) - 1) * 100,
        slips: [[/evenly over the years/, ((R - 1) * 100) / n], [/whole period/, (R - 1) * 100], [/on the end value/, ((R - 1) * 100) / (n * R)], [/one year too few/, (R ** (1 / (n - 1)) - 1) * 100]],
      };
    });
    everyDrawn(a, 4);
    const b = check('Q07.cagr-from-yearly-figures', 2, (q) => {
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const v = rows.map((r) => num(r[1]));
      const n = v.length - 1;
      const R = (v[n] as number) / (v[0] as number);
      const steps = v.slice(1).map((x, k) => (x / (v[k] as number) - 1) * 100);
      expect(Number(rows[n]?.[0]) - Number(rows[0]?.[0])).toBe(n);
      const root2 = rx(q, /and \([\d.]+\)\^\(1\/\d\) = ([\d.]+)/);
      return {
        key: (rx(q, /Take \([\d.]+\)\^\(1\/\d\) = ([\d.]+)/) - 1) * 100,
        slips: [[/Counted \d years/, (root2 - 1) * 100], [/Averaged/, steps.reduce((s, x) => s + x, 0) / n], [/evenly over the years/, ((R - 1) * 100) / n], [/evenly over \d years/, ((R - 1) * 100) / (n + 1)], [/whole period/, (R - 1) * 100]],
      };
    });
    everyDrawn(b, 5);
  });

  it('cagr-forecast', () => {
    const d = check('Q07.cagr-forecast', 0, (q) => {
      const a = rx(q, /from ([\d,]+) units/);
      const b = rx(q, /to ([\d,]+) units/);
      const k = rx(q, /be (\d+) years? from now/);
      const f = Math.sqrt(b / a);
      const g = f - 1;
      return {
        key: b * f ** k,
        slips: [[/same number of units/, b + (k * (b - a)) / 2], [/of the present figure/, b * (1 + k * g)], [/old figure instead/, a * f ** k], [/one year too many/, b * f ** (k + 1)], [/rise on the old/, b + k * a * g]],
      };
    });
    everyDrawn(d, 5);
  });

  it('cagr-against-average', () => {
    const d = check('Q07.cagr-against-average', 2, (q) => {
      const row = q.prompt.tables?.[0]?.rows[0]?.slice(1) ?? [];
      const rets = row.map((c) => (c.startsWith('−') ? -num(c) : num(c)));
      const n = rets.length;
      const R = rets.reduce((v, x) => v * (1 + x / 100), 1);
      const sum = rets.reduce((s, x) => s + x, 0);
      const key = n === 3 ? (rx(q, /= ([\d.]+)\./) - 1) * 100 : (Math.sqrt(R) - 1) * 100;
      return { key, slips: [[/Averaged/, sum / n], [/whole period/, (R - 1) * 100], [/Spread/, ((R - 1) * 100) / n], [/Added/, sum], [/one year too many/, (R ** (1 / (n + 1)) - 1) * 100]] };
    });
    everyDrawn(d, 5);
  });

  it('lease decisions: figures, and each option’s decision follows its own figure except the reversed rule', () => {
    const tmpl = (id: string, yes: string) =>
      check(id, 0, (q) => {
        const [cost = 0, rent = 0, n = 0, r = 0] = cells(q);
        const A = rx(q, /for \d+ years as ([\d.]+)/);
        const pv = rent * A;
        const decide = (x: number) => (id.endsWith('lessor') ? x > cost : x < cost);
        const pvOf = (t: string) => rupeesOf(t)[0] ?? NaN;
        expect(answer(q).startsWith(yes)).toBe(decide(pv));
        for (const w of q.errors) {
          const t = text(q, w.value);
          if (!/Reversed/.test(w.mistake)) expect(t.startsWith(yes), t).toBe(decide(pvOf(t)));
        }
        return { key: pv, slips: [[/Reversed/, pv], [/without discounting/, n * rent], [/start of each year/, pv * (1 + r / 100)], [/one year too many/, pv / (1 + r / 100)]] };
      });
    everyDrawn(tmpl('Q07.lease-favourable-to-lessor', 'Favourable'), 4);
    everyDrawn(tmpl('Q07.lease-or-buy', 'Lease'), 4);
  });

  it('decision questions do not always repeat the true figure', () => {
    for (const id of ['Q07.lease-favourable-to-lessor', 'Q07.lease-or-buy', 'Q07.bond-buy-at-market-price', 'Q07.bond-price-when-rate-changes']) {
      let twin = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(byId(id), seed).question as McqQuestion;
        const figures = q.options.map((o) => rupeesOf(o.text)[0]);
        if (figures.filter((x) => x === rupeesOf(answer(q))[0]).length > 1) twin += 1;
      }
      expect(twin, id).toBeGreaterThan(90);
      expect(twin, id).toBeLessThan(210);
    }
  });

  it('lease-rental-to-recover-cost: the working adds up line by line', () => {
    const d = check('Q07.lease-rental-to-recover-cost', 0, (q) => {
      const [cost = 0, sale = 0] = cells(q);
      const [A, D] = factors(q);
      const n = rx(q, /for (\d+) years and sell/);
      const today = rupeesOf(q.working[0]?.text ?? '')[1] ?? NaN;
      const [c1 = 0, c2 = 0, left = 0] = rupeesOf(q.working[1]?.text ?? '');
      expect(c1 - c2).toBe(left);
      expect(c2).toBe(today);
      return { key: (cost - sale * D) / A, slips: [[/without discounting it/, (cost - sale) / A], [/Left out the sale/, cost / A], [/altogether/, (cost - sale) / n], [/Added the sale/, (cost + sale * D) / A]] };
    });
    everyDrawn(d, 4);
  });

  it('scrap-value-at-end-of-life: slips on the exact power', () => {
    const d = check('Q07.scrap-value-at-end-of-life', 0, (q) => {
      const [cost = 0, dep = 0, life = 0] = cells(q);
      const F = power(q);
      const v = 1 - dep / 100;
      return { key: cost * F, slips: [[/of the cost off/, cost * (1 - (life * dep) / 100)], [/total depreciation/, cost * (1 - F)], [/too many/, cost * v ** (life + 1)], [/too few/, cost * v ** (life - 1)]] };
    });
    everyDrawn(d, 4);
  });

  it('depreciation-charge-in-a-year prints the rate in the stem', () => {
    const d = check('Q07.depreciation-charge-in-a-year', 0, (q) => {
      const c = rupeesOf(q.prompt.text)[0] ?? 0;
      const dep = rx(q, /at (\d+)% a year/);
      const k = rx(q, /in year (\d+)/);
      const v = 1 - dep / 100;
      const open = c * v ** (k - 1);
      return { key: (open * dep) / 100, slips: [[/original cost/, (c * dep) / 100], [/value at the end/, open * v], [/Worked the charge/, open * v * (dep / 100)], [/total depreciation/, c - open * v]] };
    });
    everyDrawn(d, 4);
  });

  it('asset-life-by-log', () => {
    const d = check('Q07.asset-life-by-log', 1, (q) => {
      const [cost = 0, scrap = 0] = cells(q);
      const dep = rx(q, /at (\d+)% a year/);
      const logR = rx(q, /Use log [\d.]+ = ([\d.]+)/);
      const logB = rx(q, /and log [\d.]+ = −([\d.]+)/);
      const n = logR / logB;
      expect(Math.abs(Math.log(cost / scrap) / -Math.log(1 - dep / 100) - n)).toBeLessThan(0.1);
      return { key: n, slips: [[/of the cost off/, ((cost - scrap) * 100) / (cost * dep)], [/\(1 \+ r\)/, logR / Math.log10(1 + dep / 100)], [/Divided log/, (logR * 100) / dep], [/the rate, as the yearly/, logR / Math.abs(Math.log10(dep / 100))]] };
    });
    everyDrawn(d, 4);
  });

  it('every numeric template moves the answer around the sorted options', () => {
    for (const t of templates) {
      const ranks = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const a = num(answer(q));
        if (Number.isNaN(a)) break;
        ranks.add(q.options.filter((o) => num(o.text) < a).length);
      }
      if (ranks.size > 0) expect(ranks.size, t.id).toBeGreaterThan(1);
    }
  });

  it('no question reuses a published bond, lease or growth example', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      for (const id of ['Q07.bond-price-from-factors', 'Q07.bond-buy-at-market-price', 'Q07.bond-premium-or-discount']) {
        const q = buildQuestion(byId(id), seed).question as McqQuestion;
        const [, c, y, n] = cells(q);
        expect([c, y, n], id).not.toEqual([10, 14, 3]);
      }
      const l = buildQuestion(byId('Q07.lease-favourable-to-lessor'), seed).question as McqQuestion;
      expect(cells(l).slice(0, 2)).not.toEqual([360000, 105000]);
      const b = buildQuestion(byId('Q07.lease-or-buy'), seed).question as McqQuestion;
      const [p = 0, re = 0, n = 0, r = 0] = cells(b);
      expect(r === 14 && n === 4 && Math.abs(p / re - 3.2) < 0.002, b.prompt.text).toBe(false);
    }
  });

  it('the pack’s worked figures hold', () => {
    let balance = 300000;
    for (let k = 0; k < 24; k++) balance = balance * 1.01 - 14122;
    expect(Math.abs(balance)).toBeLessThan(20);
    expect(Math.round(120000 * 0.01 / (1 - 1.01 ** -24))).toBe(5649);
    expect(Math.round(240000 * 0.01 / (1 - 1.01 ** -24))).toBe(11298);
    expect(Math.round(100 / 1.12 + 1100 / 1.2544)).toBe(966);
    expect(Math.round(100000 * (1.02 ** 4 - 1))).toBe(8243);
    expect(Math.round(42000 * 2.4869)).toBe(104450);
    const text = JSON.stringify(pack);
    expect(text).not.toMatch(/customers of/);
  });
});
