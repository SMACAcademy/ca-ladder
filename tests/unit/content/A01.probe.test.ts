/**
 * Examiner probe for A01. Every answer is recomputed from the printed question alone for seeds 1000 to
 * 1300 of every template, with rules written here from the prompt wording (not the author's judges).
 * Numeric and amount questions are recomputed, and every wrong option is checked to be the exact result
 * of its named slip. Theory questions are judged by the examiner's own keyword map, and each test keeps
 * drawing past seed 1300 until every scenario the template can take has appeared.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A01';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const probed = new Set<string>();
function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

function sweep(want: string[], body: (seed: number, hit: (b: string) => void) => void) {
  const seen = new Set<string>();
  const hit = (b: string) => seen.add(b);
  for (const seed of SEEDS) body(seed, hit);
  for (let seed = 1301; !want.every((w) => seen.has(w)) && seed <= 20000; seed++) body(seed, hit);
  expect(want.filter((w) => !seen.has(w))).toEqual([]);
  expect([...seen].filter((s) => !want.includes(s))).toEqual([]);
}

const amt = (s: string | undefined) => Number((/₹ ([\d,]+)/.exec(s ?? '')?.[1] ?? 'x').replace(/,/g, ''));
/** The first three amounts written in a string (NaN where missing). */
const amts = (s: string): [number, number, number] => {
  const xs = [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
  return [xs[0] ?? NaN, xs[1] ?? NaN, xs[2] ?? NaN];
};
const row = (q: Question, re: RegExp) => amt(q.prompt.tables?.[0]?.rows.find((r) => re.test(r[0] ?? ''))?.[1]);
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const wrong = (q: McqQuestion) =>
  q.errors.map((e) => ({ text: q.options.find((o) => o.id === e.value)?.text ?? '', mistake: e.mistake, key: e.key === true }));

/** The examiner's map from scenario wording to the right option, for a theory MCQ. */
function theoryMcq(id: string, rules: [string, RegExp, string][], forbidden: Record<string, string[]> = {}) {
  it(`${id}: every scenario judged from the prompt`, () => {
    sweep(
      rules.map(([b]) => b),
      (seed, hit) => {
        const q = build<McqQuestion>(id, seed);
        const r = rules.find(([, re]) => re.test(q.prompt.text));
        expect(r, `${id} seed ${seed}: no rule for ${q.prompt.text}`).toBeDefined();
        if (!r) return;
        hit(r[0]);
        expect(answerText(q), `${id} seed ${seed}`).toBe(r[2]);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
        expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
        for (const bad of forbidden[r[0]] ?? []) expect(q.options.map((o) => o.text), `${id} ${r[0]}`).not.toContain(bad);
      },
    );
  });
}

function theoryTf(id: string, rules: [string, RegExp, boolean | ((t: string) => boolean)][]) {
  it(`${id}: every statement judged from the prompt`, () => {
    sweep(
      rules.map(([b]) => b),
      (seed, hit) => {
        const q = build<TfQuestion>(id, seed);
        const r = rules.find(([, re]) => re.test(q.prompt.text));
        expect(r, `${id} seed ${seed}: no rule for ${q.prompt.text}`).toBeDefined();
        if (!r) return;
        hit(r[0]);
        const truth = typeof r[2] === 'function' ? r[2](q.prompt.text) : r[2];
        expect(q.answer, `${id} seed ${seed}: ${q.prompt.text}`).toBe(truth);
        expect(q.marks).toBe(2);
        expect(q.reason.length).toBeGreaterThan(20);
      },
    );
  });
}

// ---------------------------------------------------------------- c1 to c3

describe('A01 probe: meaning, users, sub-fields', () => {
  theoryMcq('A01.mcq-process-stage', [
    ['identify', /gift .* received from a relative must not/, 'Identifying the transaction'],
    ['record', /writes each day’s transactions in the journal/, 'Recording (journalising)'],
    ['classify', /transfers every journal entry into separate accounts/, 'Classifying (posting to ledger accounts)'],
    ['summarise', /lists the ledger balances in a trial balance/, 'Summarising (trial balance and financial statements)'],
    ['analyse', /gross profit .* as a percentage of sales/, 'Analysing and interpreting'],
    ['communicate', /sends its financial statements, with a short note/, 'Communicating'],
  ]);

  theoryTf('A01.tf-meaning', [
    ['beyond recording', /goes beyond recording/, true],
    ['strike', /strike threatened by its workers/, false],
    ['profit objective', /objective of keeping accounts .* profit or loss/, true],
    ['cash only', /only objective of accounting .* cash received/, false],
    ['language', /language of business/, true],
    ['process complete', /accounting process is complete/, false],
    ['protect assets', /protect its assets/, true],
    ['no judgment', /never depend on anyone’s personal judgment/, false],
  ]);

  theoryMcq('A01.mcq-user-need', [
    ['lender', /pay interest on time and repay a five-year loan/, 'Lenders, such as banks'],
    ['investor', /deciding whether to buy its shares/, 'Investors, present and prospective'],
    ['employee', /salaries and bonus and to provide retirement benefits/, 'Employees'],
    ['supplier', /has sold goods to it on credit/, 'Suppliers who give credit'],
    ['government', /assess the taxes/, 'Government and its agencies'],
    ['customer', /buys its products under a long-term contract/, 'Customers'],
    ['management', /inside the company to plan, to control costs/, 'Management'],
  ]);

  theoryTf('A01.tf-users', [
    ['bank', /bank that has lent money .* interest and the loan/, true],
    ['only owner', /as owner, has any use/, false],
    ['internal external', /management .* is an internal user .* while its lenders/, true],
    ['supplier internal', /sell goods on credit to .* are internal users/, false],
    ['government', /assess its taxes and to frame economic policy/, true],
    ['prospective', /only thinking of buying shares/, false],
    ['customer', /customer who buys .* long-term contract may use/, true],
    ['once a year', /only once a year/, false],
  ]);

  theoryMcq('A01.mcq-subfield', [
    ['financial', /Statement of Profit and Loss and the Balance Sheet for shareholders/, 'Financial accounting'],
    ['cost', /cost of making one unit of each product/, 'Cost accounting'],
    ['management', /budgets and reports .* make a part in-house or buy/, 'Management accounting'],
    ['social', /reducing pollution/, 'Social responsibility accounting'],
    ['human', /value on the skills and experience of its employees/, 'Human resource accounting'],
  ]);

  theoryTf('A01.tf-bookkeeping', [
    ['bk records', /book-keeping is concerned with recording/, true],
    ['reversed', /accounting is one part of book-keeping/, false],
    ['base', /base on which accounting is built/, true],
    ['skill', /book-keeping calls for more analytical skill/, false],
    ['subfields', /are all sub-fields of accounting/, true],
    ['bk analyses', /book-keeping ends with analysing/, false],
    ['hra', /human resource accounting .* value of the people/, true],
    ['sra', /Social responsibility accounting .* another name/, false],
  ]);

  it('long answers: one mark per point, marks add up, every basis order appears', () => {
    const orders = new Set<string>();
    for (const seed of SEEDS) {
      const l = build<LongQuestion>('A01.long-limitations', seed);
      expect(l.marks).toBe(5);
      expect(l.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1, 1]);
      const b = build<LongQuestion>('A01.long-bookkeeping-vs-accounting', seed);
      expect(b.marks).toBe(4);
      expect(b.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1]);
      const asked = /in this order: (.+)\.$/.exec(b.prompt.text)?.[1]?.split(/, | and /) ?? [];
      expect(b.steps.map((s) => (s.text.split(':')[0] ?? '').toLowerCase())).toEqual(asked);
      for (const s of b.steps) expect(s.text, `seed ${seed}`).toMatch(/: book-keeping .*; accounting /);
      orders.add([...asked].sort().join('|'));
    }
    // All five 4-of-5 selections of the bases appear.
    expect(orders.size).toBe(5);
  });
});

// ---------------------------------------------------------------- c4 to c6

describe('A01 probe: basic concepts, accrual, cost', () => {
  theoryMcq('A01.mcq-basic-concept', [
    ['drawings household', /for household expenses/, 'Business entity concept'],
    ['loyalty', /loyalty of the staff/, 'Money measurement concept'],
    ['year ending', /prepares its accounts for each year ending 31 March/, 'Periodicity concept'],
    ['van', /buys a delivery van/, 'Dual aspect concept'],
    ['rice', /kg of rice/, 'Money measurement concept'],
    ['school fees', /school fees of a child/, 'Business entity concept'],
    ['equation', /equation assets = liabilities \+ capital in balance/, 'Dual aspect concept'],
    ['profit each year', /measures its profit for each year/, 'Periodicity concept'],
  ]);

  it('A01.mcq-entity-profit: add back the two personal items; every slip exact', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A01.mcq-entity-profit', seed);
      const shown = row(q, /^Net profit as shown/);
      const shop = row(q, /of the shop/);
      const home = row(q, /owner’s home/);
      const life = row(q, /owner’s life/);
      expect(amt(answerText(q)), `seed ${seed}`).toBe(shown + home + life);
      const slips: Record<string, number> = {
        'Accepted the profit as shown by the books.': shown,
        'Added back the shop’s electricity too.': shown + home + life + shop,
        'Deducted the personal items a second time.': shown - home - life,
        'Added back the home electricity but not the life insurance premium.': shown + home,
        'Added back the life insurance premium but not the home electricity.': shown + life,
      };
      for (const w of wrong(q)) expect(amt(w.text), `${seed} ${w.mistake}`).toBe(slips[w.mistake]);
      expect(wrong(q).find((w) => w.key)?.mistake).toBe('Accepted the profit as shown by the books.');
    }
  });

  theoryTf('A01.tf-basic-concepts', [
    ['capital liability', /capital .* brought into .* liability of the business towards/, true],
    ['car loan', /personal car loan/, false],
    ['money only', /records only the transactions and events that can be expressed in money/, true],
    ['inflation', /adjusts its recorded amounts for changes in the purchasing power/, false],
    ['dual equation', /two equal effects, so its total assets always equal/, true],
    ['asset capital', /increases an asset must also increase its capital/, false],
    ['period', /periodicity concept is the reason/, true],
    ['stop', /stop its operations/, false],
    ['capital figure', /has total assets of .* owes outsiders/, (t) => { const [a, l, c] = amts(t); return a - l === c; }],
  ]);

  it('A01.numeric-accrual-revenue: cash sales plus credit sales; every slip exact', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A01.numeric-accrual-revenue', seed);
      const cash = row(q, /^Cash sales/);
      const credit = row(q, /^Credit sales/);
      const received = row(q, /^Cash received/);
      const old = row(q, /^Of the cash received/);
      const adv = row(q, /^Advance/);
      expect(q.answer, `seed ${seed}`).toBe(cash + credit);
      expect(received - old, 'this year’s collections cannot exceed this year’s credit sales').toBeLessThan(credit);
      const slips: Record<string, number> = {
        'Counted every rupee received in the year.': cash + received + adv,
        'Included the advance as revenue.': cash + credit + adv,
        'Took cash sales plus collections from customers.': cash + received,
        'Counted only this year’s sales for which cash came in.': cash + received - old,
        'Left out the cash sales.': credit,
      };
      for (const e of q.errors) expect(e.value, `${seed} ${e.mistake}`).toBe(slips[e.mistake]);
      expect(q.conventions.join(' ')).toMatch(/accrual basis/);
      expect(q.conventions.join(' ')).toMatch(/recognised when the goods are delivered/);
    }
  });

  it('A01.mcq-matching-expense: twelve months of rent; every slip exact; every owing/advance pair', () => {
    const want: string[] = [];
    for (const o of [1, 2, 3]) for (const a of [1, 2, 3]) if (a !== o - 1) want.push(`${o}/${a}`);
    sweep(want, (seed, hit) => {
      const q = build<McqQuestion>('A01.mcq-matching-expense', seed);
      const paid = row(q, /^Rent paid/);
      const arrears = row(q, /March 2026/);
      const ahead = row(q, /April 2027/);
      const owing = row(q, /still unpaid/);
      const monthly = arrears;
      hit(`${owing / monthly}/${ahead / monthly}`);
      const expense = paid - arrears - ahead + owing;
      expect(expense, `seed ${seed}`).toBe(12 * monthly);
      expect(amt(answerText(q))).toBe(expense);
      const slips: Record<string, number> = {
        'Charged the rent actually paid in the year.': paid,
        'Removed the other years’ rent but forgot the rent still owing.': paid - arrears - ahead,
        'Added the rent owing but kept the other years’ rent in.': paid + owing,
        'Kept last year’s arrears in this year’s expense.': paid - ahead + owing,
        'Kept the rent paid in advance in this year’s expense.': paid - arrears + owing,
      };
      for (const w of wrong(q)) expect(amt(w.text), `${seed} ${w.mistake}`).toBe(slips[w.mistake]);
      expect(wrong(q).some((w) => w.key && w.mistake.startsWith('Charged the rent actually paid'))).toBe(true);
    });
  });

  it('A01.mcq-realisation-point: delivery date; both event patterns; slips name their dates', () => {
    sweep(['prepaid', 'paid later'], (seed, hit) => {
      const q = build<McqQuestion>('A01.mcq-realisation-point', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const date = (re: RegExp) => rows.find((r) => re.test(r[1] ?? ''))?.[0];
      hit(rows.some((r) => /with full payment/.test(r[1] ?? '')) ? 'prepaid' : 'paid later');
      expect(answerText(q), `seed ${seed}`).toBe(date(/delivered to the customer/));
      for (const w of wrong(q)) {
        if (/cash was received/.test(w.mistake)) expect(w.text).toBe(date(/payment|pays/));
        else if (/made ready/.test(w.mistake)) expect(w.text).toBe(date(/packed/));
        else if (/order arrived/.test(w.mistake)) expect(w.text).toBe(date(/^Order received/));
        else if (/summarised/.test(w.mistake)) expect(w.text).toBe(date(/summary/));
        else throw new Error(`unexpected slip ${w.mistake}`);
      }
      expect(q.conventions.join(' ')).toMatch(/no doubt that the full price will be collected/);
    });
  });

  theoryTf('A01.tf-accrual-matching', [
    ['salary', /Salary of .* still unpaid/, true],
    ['advance', /as an advance for goods to be delivered in May 2027/, false],
    ['credit sale', /delivered goods worth .* on credit in March 2027/, (t) => !/is not revenue/.test(t)],
    ['cogs', /set the cost of the goods it sold/, true],
    ['cash basis', /records income only when cash is received/, false],
    ['prepaid insurance', /Insurance .* paid in advance .* shown as an asset/, true],
    ['machine', /whole cost of a machine/, false],
    ['rent', /paid rent of .* including .* for April 2027 onwards/, (t) => { const [p, a, c] = amts(t); return c === p - a; }],
  ]);

  it('A01.mcq-cost-concept-value: price plus stamp duty and registration; every slip exact', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A01.mcq-cost-concept-value', seed);
      const price = row(q, /^Price paid/);
      const fees = row(q, /^Registration fee/);
      const market = row(q, /^Market value/);
      expect(amt(answerText(q)), `seed ${seed}`).toBe(price + fees);
      const slips: Record<string, number> = {
        'Showed the land at its market value.': market,
        'Left out the registration fee and stamp duty.': price,
        'Added the purchase costs to the market value.': market + fees,
      };
      for (const w of wrong(q)) expect(amt(w.text), `${seed} ${w.mistake}`).toBe(slips[w.mistake]);
    }
  });

  theoryTf('A01.tf-going-concern-cost', [
    ['machinery', /machinery at cost less depreciation/, true],
    ['close each year', /close down and sell its assets at the end of each accounting year/, false],
    ['closing', /decided to close .* within three months/, true],
    ['restate land', /restate its land to the current market value/, false],
    ['machine cost', /purchase price plus the costs of bringing it to working condition/, true],
    ['book equals market', /always equals its market value/, false],
    ['land figure', /bought land for .* market value is now/, (t) => { const [c, , s] = amts(t); return c === s; }],
    ['prepaid', /carries forward prepaid expenses as assets/, true],
  ]);
});

// ---------------------------------------------------------------- c7 to c9

describe('A01 probe: conventions, assumptions, qualitative characteristics', () => {
  theoryMcq('A01.mcq-which-convention', [
    ['fifo every year', /first-in, first-out basis for years/, 'Consistency'],
    ['lawsuit', /lawsuit it is likely to lose/, 'Conservatism (prudence)'],
    ['stapler', /buys a stapler/, 'Materiality'],
    ['notes', /gives notes to its accounts/, 'Full disclosure'],
    ['nrv', /can now be sold for only/, 'Conservatism (prudence)'],
    ['postage', /spent on postage/, 'Materiality'],
  ]);

  // Point 5: no remaining option is arguable; the insurance case never offers accrual.
  theoryMcq(
    'A01.mcq-concept-violated',
    [
      ['family flat', /for the family flat/, 'Business entity concept'],
      ['switching', /switches its inventory valuation/, 'Consistency'],
      ['insurance', /fire insurance covering the twelve months/, 'Matching concept'],
      ['guarantee', /mentions the guarantee nowhere/, 'Full disclosure'],
      ['doubtful debt', /unlikely to pay, but the firm makes no provision/, 'Conservatism (prudence)'],
    ],
    {
      insurance: ['Accrual concept', 'Accrual'],
      'family flat': ['Drawings'],
      'doubtful debt': ['Matching concept', 'Accrual concept'],
    },
  );

  // Point 2: the lower of the two totals always equals the all-at-cost or the all-at-NRV figure, so it is
  // already offered as an exact value; it needs no option of its own.
  it('A01.numeric-inventory-lower: item by item; every slip exact; the lower of the totals is always an offered slip', () => {
    sweep(['third item down', 'third item up'], (seed, hit) => {
      const q = build<NumericQuestion>('A01.numeric-inventory-lower', seed);
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => [amt(r[1]), amt(r[2])] as const);
      expect(rows).toHaveLength(3);
      const down = rows.filter(([c, n]) => n < c).length;
      hit(down === 2 ? 'third item down' : 'third item up');
      const cost = rows.reduce((s, [c]) => s + c, 0);
      const nrv = rows.reduce((s, [, n]) => s + n, 0);
      expect(q.answer, `seed ${seed}`).toBe(rows.reduce((s, [c, n]) => s + Math.min(c, n), 0));
      const slips: Record<string, number> = {
        'Valued every item at cost.': cost,
        'Valued every item at net realisable value.': nrv,
        'Took the higher of cost and net realisable value for each item.': rows.reduce((s, [c, n]) => s + Math.max(c, n), 0),
      };
      for (const e of q.errors) expect(e.value, `${seed} ${e.mistake}`).toBe(slips[e.mistake]);
      expect(q.errors.map((e) => e.value)).toContain(Math.min(cost, nrv));
      expect(new Set(q.errors.map((e) => e.value)).size).toBe(q.errors.length);
      expect(q.errors.map((e) => e.value)).not.toContain(q.answer);
      expect(q.conventions.join(' ')).toMatch(/item by item/);
    });
  });

  theoryTf('A01.tf-conventions', [
    ['lopsided', /provides for all known and likely losses/, true],
    ['secret reserves', /secret reserves/, false],
    ['may change', /may change an accounting policy if a law/, true],
    ['never change', /can never change it/, false],
    ['nature', /depends on its nature as well as its amount/, true],
    ['every line', /every transaction, however small, as a separate line/, false],
    ['nrv figure', /closing inventory of .* cost .* net realisable value is/, (t) => { const [c, n, s] = amts(t); return s === Math.min(c, n); }],
  ]);

  it('A01.mcq-fundamental-assumption: every case; the three are going concern, consistency, accrual', () => {
    sweep(['odd one out', 'all followed', 'departure', 'which three'], (seed, hit) => {
      const q = build<McqQuestion>('A01.mcq-fundamental-assumption', seed);
      const t = q.prompt.text;
      const a = answerText(q);
      if (/is not one of the fundamental accounting assumptions/.test(t)) {
        hit('odd one out');
        expect(['Going concern', 'Consistency', 'Accrual']).not.toContain(a);
        expect(q.options.filter((o) => ['Going concern', 'Consistency', 'Accrual'].includes(o.text))).toHaveLength(3);
      } else if (/follows all three/.test(t)) {
        hit('all followed');
        expect(a).toBe('No specific disclosure is needed');
      } else if (/has not followed the accrual assumption/.test(t)) {
        hit('departure');
        expect(a).toBe('The fact that the assumption has not been followed must be disclosed');
      } else if (/Which three are/.test(t)) {
        hit('which three');
        expect(a).toBe('Going concern, consistency and accrual');
        // Point 7: the policy considerations appear as the key slip.
        expect(wrong(q).find((w) => w.key)?.text).toBe('Prudence, substance over form and materiality');
      } else throw new Error(`no rule: ${t}`);
    });
  });

  theoryTf('A01.tf-fundamental', [
    ['three named', /assumptions are going concern, consistency and accrual/, true],
    ['considerations named', /assumptions are prudence, substance over form/, false],
    ['no disclosure', /does not require it to disclose that it has followed them/, true],
    ['must state', /requires .* to state in its accounts/, false],
    ['departure', /does not follow one of the fundamental accounting assumptions/, true],
    ['conservatism', /conservatism is one of the three/, false],
    ['considerations', /asks it to consider prudence, substance over form and materiality/, true],
    ['consistency convention', /consistency is only a convention/, false],
  ]);

  // Point 1: the four characteristics of the framework under Accounting Standards.
  theoryMcq('A01.mcq-qualitative', [
    ['comparability', /same format and accounting policies each year/, 'Comparability'],
    ['reliability error', /free from material error and bias/, 'Reliability'],
    ['relevance timely', /publishes its results soon after the year-end/, 'Relevance'],
    ['understandability', /groups and labels the items/, 'Understandability'],
    ['reliability substance', /substance and economic reality/, 'Reliability'],
    ['relevance predictive', /judge past events and to predict future results/, 'Relevance'],
  ]);

  theoryTf('A01.tf-qualitative', [
    ['relevance', /is relevant when it can influence/, true],
    ['reliable relevant', /reliable is automatically relevant/, false],
    ['reliable', /To be reliable/, true],
    ['identical policies', /exactly the same accounting policies as every other company/, false],
    ['reasonable knowledge', /reasonable knowledge of business/, true],
    ['leave out complex', /leave information about complex matters out/, false],
    ['material', /is material if leaving it out/, true],
    ['late', /releases long after the year-end/, false],
  ]);

  it('qualitative-characteristic text never uses the newer fundamental/enhancing split or calls timeliness part of relevance', () => {
    for (const id of ['A01.mcq-qualitative', 'A01.tf-qualitative']) {
      for (const seed of SEEDS) {
        const q = build<Question>(id, seed);
        const text = JSON.stringify(q);
        expect(text, `${id} ${seed}`).not.toMatch(/enhancing|fundamental qualitative/i);
        expect(text, `${id} ${seed}`).not.toMatch(/timeliness is part of relevance/i);
      }
    }
  });
});

describe('A01 probe: coverage', () => {
  it('every template was probed', () => {
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
