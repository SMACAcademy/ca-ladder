/**
 * Examiner probe for E16. Every numeric answer and every wrong option is recomputed from the
 * printed question alone (prompt text and item table), with plain arithmetic written here, for
 * seeds 1000 to 1300. Each wrong option must be the exact result of the slip its mistake names.
 * Branches (which deficit is asked, which multiplier, which item is classified, whether a slip is
 * dropped because it would print a non-positive figure) are recorded and must all appear. Text
 * checks cover the review's corrections: FRBM statements hold under the Act as it stands now, a
 * borrowing slip never calls borrowings "not a capital receipt", and class-and-reason never pairs
 * the right class with a size or regularity reason.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, Question } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/E/E16';
import { ITEMS, rightReason } from '@/generators/E/E16.classify';
import { FUND_TERMS, LAG_TERMS } from '@/generators/E/E16.terms';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

/** Every template the probe has built, so the last test can check none was left out. */
const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

/** First number in a string such as '₹ 1,20,000 crore' or '3.92%'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
/** The item table as label → amount. */
function table(q: Question): Map<string, number> {
  return new Map((q.prompt.tables?.[0]?.rows ?? []).map((r) => [r[0] ?? '', num(r[1])]));
}
function get(m: Map<string, number>, label: string): number {
  const v = m.get(label);
  if (v === undefined) throw new Error(`no item ${label}`);
  return v;
}
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/**
 * Check a numeric MCQ: the answer option shows `answer`, and every wrong option shows the value of
 * the slip its mistake names (rounded as the options are: whole crore, or 2 decimals for percent).
 */
function checkNumeric(q: McqQuestion, answer: number, slips: Record<string, number>, dp = 0) {
  const r = (x: number) => Number(x.toFixed(dp));
  expect(num(answerText(q)), `${q.id} answer`).toBeCloseTo(r(answer), 6);
  for (const e of q.errors) {
    const named = slips[e.mistake];
    expect(named, `${q.id}: unknown slip "${e.mistake}"`).toBeDefined();
    expect(num(optionText(q, e.value)), `${q.id}: ${e.mistake}`).toBeCloseTo(r(named ?? NaN), 6);
  }
  expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
  // An option that had to be rounded needs the rounding stated.
  const shownValues = [answer, ...q.errors.map((e) => slips[e.mistake] ?? NaN)];
  if (shownValues.some((x) => Math.abs(x - r(x)) > 1e-9)) {
    expect(q.conventions.some((c) => /[Rr]ound/.test(c)), `${q.id}: rounding not stated`).toBe(true);
  }
}

const INT_RE = 'Interest payments (part of revenue expenditure)';
const GRANTS_RE = 'Grants for creation of capital assets (part of revenue expenditure)';

/** The full budget table used by the medium and complex deficit templates. */
function fullBudget(q: Question) {
  const m = table(q);
  const b = {
    tax: get(m, 'Tax revenue'),
    nonTax: get(m, 'Non-tax revenue'),
    rec: get(m, 'Recovery of loans'),
    dis: get(m, 'Disinvestment proceeds'),
    mb: get(m, 'Market borrowings'),
    revExp: get(m, 'Revenue expenditure'),
    interest: get(m, INT_RE),
    capExp: get(m, 'Capital expenditure'),
  };
  const rr = b.tax + b.nonTax;
  const rd = b.revExp - rr;
  const fd = b.revExp + b.capExp - rr - b.rec - b.dis;
  return { ...b, rr, rd, fd, pd: fd - b.interest };
}

const BORROW = 'Subtracted market borrowings as if they were a non-debt receipt.';

describe('E16 probe: deficits recomputed from the printed table', () => {
  it('revenue-deficit', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.revenue-deficit', seed);
      const m = table(q);
      const rd = get(m, 'Revenue expenditure') - get(m, 'Tax revenue') - get(m, 'Non-tax revenue');
      const rec = get(m, 'Recovery of loans');
      const dis = get(m, 'Disinvestment proceeds');
      const ce = get(m, 'Capital expenditure');
      checkNumeric(q, rd, {
        'Classed the recovery of loans as a revenue receipt.': rd - rec,
        'Added capital expenditure to revenue expenditure.': rd + ce,
        'Left non-tax revenue out of revenue receipts.': rd + get(m, 'Non-tax revenue'),
        'Classed the disinvestment proceeds as a revenue receipt.': rd - dis,
        'Classed both the recovery of loans and the disinvestment proceeds as revenue receipts.': rd - rec - dis,
        'Worked out the fiscal deficit instead.': rd + ce - rec - dis,
      });
    }
  });

  it('fiscal-deficit-simple', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.fiscal-deficit-simple', seed);
      const m = table(q);
      const te = get(m, 'Total expenditure');
      const rr = get(m, 'Revenue receipts');
      const rec = get(m, 'Recovery of loans');
      const dis = get(m, 'Disinvestment proceeds');
      const fd = te - rr - rec - dis;
      checkNumeric(q, fd, {
        [BORROW]: fd - get(m, 'Market borrowings'),
        'Left the recovery of loans out of the receipts.': fd + rec,
        'Left the disinvestment proceeds out of the receipts.': fd + dis,
        'Subtracted only revenue receipts from total expenditure.': fd + rec + dis,
        'Subtracted interest payments as well.': fd - get(m, 'Interest payments (part of total expenditure)'),
        'Worked out only the revenue deficit.': te - get(m, 'Capital expenditure (part of total expenditure)') - rr,
      });
    }
  });

  it('primary-from-fiscal', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.primary-from-fiscal', seed);
      // The basis is stated: the current material's net interest liabilities.
      expect(q.conventions.join(' ')).toContain('net interest liabilities = interest payments − interest received');
      const m = table(q);
      const fd = get(m, 'Fiscal deficit');
      const i = get(m, 'Interest payments');
      const recv = get(m, 'Interest received on loans given');
      const pd = fd - (i - recv);
      checkNumeric(q, pd, {
        'Took out interest payments in full, without netting interest received.': fd - i,
        'Did not subtract interest at all.': fd,
        'Added net interest liabilities to the fiscal deficit.': fd + (i - recv),
        'Subtracted interest received as well as interest paid.': fd - i - recv,
        'Subtracted interest received instead of net interest.': fd - recv,
        'Subtracted the recovery of loans again.': pd - get(m, 'Recovery of loans'),
      });
    }
  });

  it('fiscal-deficit-table', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.fiscal-deficit-table', seed);
      const b = fullBudget(q);
      checkNumeric(q, b.fd, {
        [BORROW]: b.fd - b.mb,
        'Left the recovery of loans out of the receipts.': b.fd + b.rec,
        'Left the disinvestment proceeds out of the receipts.': b.fd + b.dis,
        'Subtracted only revenue receipts from total expenditure.': b.fd + b.rec + b.dis,
        'Subtracted interest payments as well.': b.pd,
        'Worked out only the revenue deficit.': b.rd,
        'Added interest payments on top of revenue expenditure.': b.fd + b.interest,
      });
    }
  });

  it('primary-deficit-table', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.primary-deficit-table', seed);
      const b = fullBudget(q);
      // The interest row is a believable share of the fiscal deficit (a quarter to just under half).
      expect(b.interest / b.fd).toBeGreaterThanOrEqual(0.24);
      expect(b.interest / b.fd).toBeLessThanOrEqual(0.46);
      checkNumeric(q, b.pd, {
        'Did not subtract interest payments.': b.fd,
        [`${BORROW.slice(0, -1)}, then took out interest.`]: b.fd - b.mb - b.interest,
        'Took interest out of the revenue deficit.': b.rd - b.interest,
        'Left the non-debt capital receipts out.': b.pd + b.rec + b.dis,
        'Added interest payments to the fiscal deficit.': b.fd + b.interest,
        'Took interest out twice.': b.pd - b.interest,
      });
    }
  });

  it('effective-revenue-deficit', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.effective-revenue-deficit', seed);
      const m = table(q);
      const rd = get(m, 'Revenue expenditure') - get(m, 'Tax revenue') - get(m, 'Non-tax revenue');
      const g = get(m, GRANTS_RE);
      const rec = get(m, 'Recovery of loans');
      const erd = rd - g;
      checkNumeric(q, erd, {
        'Did not subtract the grants for creation of capital assets.': rd,
        'Added the grants instead of subtracting them.': rd + g,
        'Classed the recovery of loans as a revenue receipt.': erd - rec,
        'Classed the recovery of loans as revenue and did not subtract the grants.': rd - rec,
        'Subtracted the grants twice.': erd - g,
      });
    }
  });

  it('deficit-share-of-gdp: both the primary and the fiscal branch', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.deficit-share-of-gdp', seed);
      const b = fullBudget(q);
      const gdp = num(/GDP at current market prices for the year is (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const p = (x: number) => (x * 100) / gdp;
      const primary = q.prompt.text.includes('What is the primary deficit as a percentage of GDP?');
      seen.add(primary ? 'primary' : 'fiscal');
      expect(q.conventions).toContain('Round the percentage to two decimal places.');
      if (primary) {
        checkNumeric(
          q,
          p(b.pd),
          {
            'Did not subtract interest payments.': p(b.fd),
            'Subtracted market borrowings as if they were a non-debt receipt.': p(b.fd - b.mb - b.interest),
            'Left the non-debt capital receipts out.': p(b.pd + b.rec + b.dis),
            'Gave the revenue deficit.': p(b.rd),
          },
          2,
        );
      } else {
        expect(q.prompt.text).toContain('What is the fiscal deficit as a percentage of GDP?');
        checkNumeric(
          q,
          p(b.fd),
          {
            [BORROW]: p(b.fd - b.mb),
            'Gave the revenue deficit.': p(b.rd),
            'Subtracted interest payments.': p(b.pd),
            'Left the non-debt capital receipts out.': p(b.fd + b.rec + b.dis),
          },
          2,
        );
      }
    }
    expect([...seen].sort()).toEqual(['fiscal', 'primary']);
  });

  it('capital-expenditure-from-deficits', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.capital-expenditure-from-deficits', seed);
      const m = table(q);
      const fd = get(m, 'Fiscal deficit');
      const rd = get(m, 'Revenue expenditure') - get(m, 'Revenue receipts');
      const rec = get(m, 'Recovery of loans');
      const dis = get(m, 'Disinvestment proceeds');
      checkNumeric(q, fd - rd + rec + dis, {
        'Ignored the non-debt capital receipts.': fd - rd,
        'Subtracted the non-debt capital receipts.': fd - rd - rec - dis,
        'Took the fiscal deficit as capital expenditure.': fd,
        'Added the revenue deficit instead of subtracting it.': fd + rd + rec + dis,
        'Added back the recovery of loans but not the disinvestment proceeds.': fd - rd + rec,
      });
    }
  });

  it('revenue-and-fiscal-deficit: every pair is its slip, and a slip that would print a surplus is dropped', () => {
    const branches = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.revenue-and-fiscal-deficit', seed);
      const b = fullBudget(q);
      const pairOf = (s: string) => {
        const m = /^Revenue deficit ₹ ([\d,]+) crore; fiscal deficit ₹ ([\d,]+) crore$/.exec(s);
        expect(m, s).not.toBeNull();
        return [num(m?.[1]), num(m?.[2])];
      };
      expect(pairOf(answerText(q))).toEqual([b.rd, b.fd]);
      const slips: Record<string, [number, number]> = {
        'Classed the recovery of loans as a revenue receipt.': [b.rd - b.rec, b.fd],
        [BORROW]: [b.rd, b.fd - b.mb],
        'Left the non-debt capital receipts out of the fiscal deficit.': [b.rd, b.fd + b.rec + b.dis],
        'Left interest payments out of expenditure.': [b.rd - b.interest, b.fd - b.interest],
        'Classed both the recovery of loans and the disinvestment proceeds as revenue receipts.': [b.rd - b.rec - b.dis, b.fd],
      };
      for (const e of q.errors) {
        const named = slips[e.mistake];
        expect(named, `unknown slip "${e.mistake}"`).toBeDefined();
        expect(pairOf(optionText(q, e.value))).toEqual(named);
      }
      const interestShown = q.errors.some((e) => e.mistake === 'Left interest payments out of expenditure.');
      if (b.rd - b.interest <= 0) {
        expect(interestShown, `seed ${seed}: a revenue surplus printed as a deficit`).toBe(false);
        branches.add('interest slip dropped');
      } else if (interestShown) branches.add('interest slip shown');
    }
    expect([...branches].sort()).toEqual(['interest slip dropped', 'interest slip shown']);
  });
});

describe('E16 probe: classification totals recomputed from the printed items', () => {
  const RE = ['Salaries of government employees', 'Interest paid on public debt', 'Subsidy on fertilisers', 'Grants to state governments for building schools'];

  it('revenue-expenditure-total', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.revenue-expenditure-total', seed);
      const m = table(q);
      const total = RE.reduce((s, l) => s + get(m, l), 0);
      const grants = get(m, 'Grants to state governments for building schools');
      const interest = get(m, 'Interest paid on public debt');
      checkNumeric(q, total, {
        'Treated the grants for building schools as capital expenditure.': total - grants,
        'Treated interest on public debt as capital expenditure.': total - interest,
        'Counted the repayment of a loan as revenue expenditure.': total + get(m, 'Repayment of a loan taken earlier'),
        'Counted the loans given as revenue expenditure.': total + get(m, 'Loans given to state governments'),
        'Counted the new railway line as revenue expenditure.': total + get(m, 'Construction of a new railway line'),
        'Treated both the grants and the interest as capital expenditure.': total - grants - interest,
      });
    }
  });

  it('capital-receipts-total', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.capital-receipts-total', seed);
      const m = table(q);
      const rec = get(m, 'Recovery of loans from state governments');
      const dis = get(m, 'Proceeds from selling shares of a public sector company');
      const small = get(m, 'Net collections under small savings schemes');
      const total = rec + dis + get(m, 'Market borrowings through government bonds') + small;
      checkNumeric(q, total, {
        'Classed the recovery of loans as a revenue receipt.': total - rec,
        'Counted interest received as a capital receipt.': total + get(m, 'Interest received on loans given to state governments'),
        'Counted dividends as a capital receipt.': total + get(m, 'Dividends received from public sector companies'),
        'Left out the borrowings.': rec + dis,
        'Left out small savings collections.': total - small,
      });
    }
  });
});

describe('E16 probe: multipliers', () => {
  it('fiscal-multiplier: spending, tax cut and income gap branches', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.fiscal-multiplier', seed);
      const t = q.prompt.text;
      const mpc = Number(/MPC is (0\.\d+)/.exec(t)?.[1]);
      const d = num(/(₹ [\d,]+) crore/.exec(t)?.[1]);
      const k = 1 / (1 - mpc);
      const kt = mpc / (1 - mpc);
      if (t.includes('raises its spending by')) {
        seen.add('spend');
        checkNumeric(q, d * k, {
          'Used the tax multiplier for a rise in spending.': d * kt,
          'Divided by the MPC instead of by 1 − MPC.': d / mpc,
          'Multiplied the spending by the MPC.': d * mpc,
          'Ignored the multiplier.': d,
        });
      } else if (t.includes('cuts lump-sum taxes by')) {
        seen.add('taxcut');
        checkNumeric(q, d * kt, {
          'Used the spending multiplier for a tax cut.': d * k,
          'Counted only the first round of spending.': d * mpc,
          'Ignored the multiplier.': d,
          'Divided the tax cut by the MPC.': d / mpc,
        });
      } else {
        expect(t).toContain('below the full-employment level');
        seen.add('gap');
        checkNumeric(q, d / k, {
          'Multiplied the gap by the MPC.': d * mpc,
          'Ignored the multiplier.': d,
          'Worked out the tax cut needed instead.': d / kt,
          'Multiplied the gap by the multiplier.': d * k,
        });
      }
    }
    expect([...seen].sort()).toEqual(['gap', 'spend', 'taxcut']);
  });
});

describe('E16 probe: corrected wording', () => {
  it('class-and-reason: every eligible item appears, one defensible option, and no right class with a size reason', () => {
    const eligible = ITEMS.filter((i) => i.confusedWith !== undefined || i.test !== 'neither').map((i) => i.label);
    const seen = new Set<string>();
    for (let seed = 1; seed <= 1500; seed++) {
      const q = build<McqQuestion>('E16.class-and-reason', seed);
      const label = q.prompt.text.split('\n\n')[1] ?? '';
      const item = ITEMS.find((i) => i.label === label);
      expect(item, label).toBeDefined();
      if (!item) continue;
      seen.add(label);
      expect(answerText(q)).toBe(rightReason(item));
      const rightClass = rightReason(item).split(',')[0] ?? '';
      for (const o of q.options) {
        if (o.id === q.answer) continue;
        const sameClass = o.text.startsWith(`${rightClass},`);
        expect(sameClass && /regularly|every year|large, one-time/.test(o.text), `${label}: ${o.text}`).toBe(false);
      }
    }
    expect([...seen].sort()).toEqual([...eligible].sort());
  });

  it('no learner-facing text states the dropped revenue deficit target as current law, or calls borrowings not a capital receipt', () => {
    const presentTense = /(Act|framework) (aims|targets|has a target|treats eliminating)|aim of eliminating the revenue deficit/;
    for (const t of templates) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = build<Question>(t.id, seed);
        for (const s of visibleStrings(q)) {
          expect(presentTense.test(s), `${t.id}#${seed}: ${s}`).toBe(false);
          expect(/Counted market borrowings as a (capital )?receipt/.test(s), `${t.id}#${seed}: ${s}`).toBe(false);
          if (/eliminat\w* the revenue deficit/.test(s)) {
            expect(/first passed|as passed|original|2003|dropped/.test(s), `${t.id}#${seed}: ${s}`).toBe(true);
          }
        }
      }
    }
  });

  it('budget-funds-and-devices and fiscal-policy-lag: the answer is the one bank entry that fits, both ways of asking', () => {
    for (const [id, bank] of [
      ['E16.budget-funds-and-devices', FUND_TERMS],
      ['E16.fiscal-policy-lag', LAG_TERMS],
    ] as const) {
      const asks = new Set<string>();
      const targets = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<McqQuestion>(id, seed);
        const a = q.options.find((o) => o.id === q.answer)?.text ?? '';
        const byDefinition = bank.find((t) => q.prompt.text.includes(t.definition));
        const byTerm = bank.find((t) => q.prompt.text.includes(`“${t.term}”`));
        if (byDefinition) {
          asks.add('term');
          targets.add(byDefinition.term);
          expect(a, `${id} ${seed}`).toBe(byDefinition.term);
        } else {
          expect(byTerm, `${id} ${seed}`).toBeDefined();
          asks.add('definition');
          targets.add(byTerm?.term ?? '');
          expect(a, `${id} ${seed}`).toBe(byTerm?.definition);
        }
        expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
      }
      expect(asks.size, id).toBe(2);
      expect(targets.size, id).toBe(bank.length);
    }
  });

  it('primary-from-fiscal (examiner): the answer does not always sit in one place among the options', () => {
    const places = new Set<number>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E16.primary-from-fiscal', seed);
      const vals = q.options.map((o) => num(o.text)).sort((x, y) => x - y);
      places.add(vals.indexOf(num(answerText(q))));
    }
    expect(places.size).toBeGreaterThanOrEqual(3);
  });

  it('probed every template', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
