/**
 * Examiner probe for A13. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), with plain arithmetic written here and no call into the A13 case model or
 * its ledger check, for seeds 50 to 349 of every template. Each wrong answer is recomputed from its named
 * mistake. Each test also records which branch every seed took (scenario, treatment, wording, statement
 * builder) and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type {
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  LongQuestion,
  McqQuestion,
  NumericQuestion,
  Question,
  SetQuestion,
  TfQuestion,
} from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A13';

const SEEDS = Array.from({ length: 300 }, (_, i) => 50 + i);

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

/** '₹ 1,20,000', '15% a year' as a number; NaN when absent. */
function num(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rupeesIn = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const fmt = (n: number) => {
  const s = String(Math.abs(n));
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  return `${n < 0 ? '-' : ''}₹ ${rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3}`;
};
const rows = (q: Question, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];
const tv = (q: Question, label: string, t = 0) => num(rows(q, t).find((r) => r[0] === label)?.[1]);
const tvStart = (q: Question, start: string, t = 0) => num(rows(q, t).find((r) => (r[0] ?? '').startsWith(start))?.[1]);

/** The value of the error whose mistake matches. */
function errVal<T>(q: { errors: { value: T; mistake: string }[] }, re: RegExp): T | undefined {
  return q.errors.find((e) => re.test(e.mistake))?.value;
}
/** The named mistake gives exactly `v`; an absent mistake is one whose result is not shown (not above nil, or the same as the answer or another option). */
function expectErr(q: NumericQuestion, re: RegExp, v: number) {
  const e = q.errors.find((x) => re.test(x.mistake));
  if (e) expect(e.value, e.mistake).toBe(v);
  else expect(v <= 0 || v === q.answer || q.errors.some((x) => x.value === v), String(re)).toBe(true);
}
function expectKey(q: { errors: { key?: boolean }[] }) {
  expect(q.errors.some((e) => e.key === true)).toBe(true);
}
const mcqText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;
const optText = (q: McqQuestion, id: string | undefined) => q.options.find((o) => o.id === id)?.text;

function seen(branches: Map<string, number>, key: string) {
  branches.set(key, (branches.get(key) ?? 0) + 1);
}
function expectBranches(branches: Map<string, number>, want: string[]) {
  for (const w of want) expect(branches.get(w) ?? 0, `branch ${w} never taken`).toBeGreaterThan(0);
}

const CONSUMABLES = ['Sports Material', 'Medicines', 'Stationery'];
const SPENT_HEADS = ['Prizes Awarded', 'Medical Relief to Patients', 'Scholarships Paid'];

// ---------------------------------------------------------------- reading a case

interface Case {
  consumable: string;
  cash1: number;
  furniture1: number;
  stock1: number;
  inv: number;
  out1: number;
  adv1: number;
  cred1: number;
  sal1: number;
  fundName?: string;
  fund1: number;
  receipts: Map<string, number>;
  payments: Map<string, number>;
  out2: number;
  adv2: number;
  stock2: number;
  cred2: number;
  sal2: number;
  prepaid: number;
  bookValue?: number;
  rate: number;
  entranceCapital: boolean;
}

function readCase(tables: { rows: string[][] }[] | undefined, conventions: string[]): Case {
  const [open, rp, close] = tables ?? [];
  if (!open || !rp || !close) throw new Error('case tables missing');
  const ov = (label: string) => num(open.rows.find((r) => r[0] === label)?.[1]);
  const consumable = CONSUMABLES.find((c) => open.rows.some((r) => r[0] === `Stock of ${c.toLowerCase()}`)) ?? '';
  const fundRow = open.rows.find((r) => / Fund$/.test(r[0] ?? ''));
  const receipts = new Map<string, number>();
  const payments = new Map<string, number>();
  for (const [a, b, c, d] of rp.rows) {
    if (a && a !== '—' && a !== 'Total') receipts.set(a.replace(/^To /, ''), num(b));
    if (c && c !== '—' && c !== 'Total') payments.set(c.replace(/^By /, ''), num(d));
  }
  const cv = (label: string) => num(close.rows.find((r) => r[0] === label)?.[1]);
  const lc = consumable.toLowerCase();
  const prepaid = cv('Prepaid insurance');
  const bv = cv('Book value of the old furniture sold (on the date of sale)');
  return {
    consumable,
    cash1: receipts.get('Balance b/d (cash and bank)') ?? ov('Cash and bank balance'),
    furniture1: ov('Furniture'),
    stock1: ov(`Stock of ${lc}`),
    inv: fundRow ? ov(`${fundRow[0]} Investments`) : 0,
    out1: ov('Subscriptions outstanding'),
    adv1: ov('Subscriptions received in advance'),
    cred1: ov(`Creditors for ${lc}`),
    sal1: ov('Outstanding salaries'),
    ...(fundRow ? { fundName: fundRow[0] } : {}),
    fund1: fundRow ? num(fundRow[1]) : 0,
    receipts,
    payments,
    out2: cv('Subscriptions outstanding'),
    adv2: cv('Subscriptions received in advance'),
    stock2: cv(`Stock of ${lc}`),
    cred2: cv(`Creditors for ${lc}`),
    sal2: cv('Outstanding salaries'),
    prepaid: Number.isFinite(prepaid) ? prepaid : 0,
    ...(Number.isFinite(bv) ? { bookValue: bv } : {}),
    rate: cv('Depreciation on furniture'),
    entranceCapital: conventions.some((c) => /capitalises entrance fees/.test(c)),
  };
}

const KNOWN_RECEIPTS = /^(Balance b\/d \(cash and bank\)|Subscriptions|Entrance Fees|General Donations|Legacy|Life Membership Fees|Donations for .+ Fund|Interest on .+ Fund Investments|Sale of Old Furniture)$/;

interface Worked {
  subs: number;
  purchases: number;
  consumed: number;
  salaries: number;
  insurance: number;
  depBase: number;
  dep: number;
  sale: number;
  otherIncome: [string, number][];
  otherExp: [string, number][];
  income: number;
  expenditure: number;
  surplus: number;
  capitalAdds: number;
  cf1: number;
  cf2: number;
  fund2: number;
  cash2: number;
  furniture2: number;
  bsTotal: number;
  soaTotal: number;
}

function work(c: Case): Worked {
  const r = (k: string) => c.receipts.get(k) ?? 0;
  const p = (k: string) => c.payments.get(k) ?? 0;
  const subs = r('Subscriptions') - c.out1 + c.out2 + c.adv1 - c.adv2;
  const purchases = p(`${c.consumable} (paid to suppliers)`) - c.cred1 + c.cred2;
  const consumed = c.stock1 + purchases - c.stock2;
  const salaries = p('Salaries') - c.sal1 + c.sal2;
  const insurance = c.payments.has('Insurance') ? p('Insurance') - c.prepaid : 0;
  const depBase = c.furniture1 - (c.bookValue ?? 0) + p('Purchase of Furniture');
  const dep = (depBase * c.rate) / 100;
  const sale = c.receipts.has('Sale of Old Furniture') ? r('Sale of Old Furniture') - (c.bookValue ?? NaN) : 0;
  const otherIncome = [...c.receipts].filter(([k]) => !KNOWN_RECEIPTS.test(k));
  const knownPay = new Set(['Salaries', `${c.consumable} (paid to suppliers)`, 'Insurance', 'Purchase of Furniture', 'Balance c/d (cash and bank)', ...SPENT_HEADS]);
  const otherExp = [...c.payments].filter(([k]) => !knownPay.has(k));
  const entrance = r('Entrance Fees');
  const income = subs + (c.entranceCapital ? 0 : entrance) + r('General Donations') + otherIncome.reduce((s, [, v]) => s + v, 0) + Math.max(sale, 0);
  const expenditure = salaries + consumed + otherExp.reduce((s, [, v]) => s + v, 0) + insurance + dep + Math.max(-sale, 0);
  const surplus = income - expenditure;
  const capitalAdds = r('Legacy') + r('Life Membership Fees') + (c.entranceCapital ? entrance : 0);
  const soaTotal = c.cash1 + c.furniture1 + c.stock1 + c.inv + c.out1;
  const cf1 = soaTotal - c.adv1 - c.cred1 - c.sal1 - c.fund1;
  const cf2 = cf1 + capitalAdds + surplus;
  const spent = SPENT_HEADS.reduce((s, h) => s + p(h), 0);
  const fund2 = c.fundName ? c.fund1 + r(`Donations for ${c.fundName}`) + r(`Interest on ${c.fundName} Investments`) - spent : 0;
  let receiptsTotal = 0;
  for (const [k, v] of c.receipts) if (k !== 'Balance b/d (cash and bank)') receiptsTotal += v;
  let paymentsTotal = 0;
  for (const [k, v] of c.payments) if (k !== 'Balance c/d (cash and bank)') paymentsTotal += v;
  const cash2 = c.cash1 + receiptsTotal - paymentsTotal;
  const furniture2 = depBase - dep;
  const bsTotal = furniture2 + c.inv + c.stock2 + c.out2 + c.prepaid + cash2;
  return { subs, purchases, consumed, salaries, insurance, depBase, dep, sale, otherIncome, otherExp, income, expenditure, surplus, capitalAdds, cf1, cf2, fund2, cash2, furniture2, bsTotal, soaTotal };
}

/** Income and Expenditure Account rows by label. */
function ieWant(c: Case, w: Worked): Map<string, [number | null, number | null]> {
  const m = new Map<string, [number | null, number | null]>();
  m.set('To Salaries', [w.salaries, null]);
  m.set(`To ${c.consumable} Consumed`, [w.consumed, null]);
  for (const [k, v] of w.otherExp) m.set(`To ${k}`, [v, null]);
  if (c.payments.has('Insurance')) m.set('To Insurance', [w.insurance, null]);
  m.set('To Depreciation on Furniture', [w.dep, null]);
  if (w.sale < 0) m.set('To Loss on Sale of Furniture', [-w.sale, null]);
  if (w.surplus > 0) m.set('To Excess of Income over Expenditure', [w.surplus, null]);
  m.set('By Subscriptions', [null, w.subs]);
  if (c.receipts.has('Entrance Fees') && !c.entranceCapital) m.set('By Entrance Fees', [null, c.receipts.get('Entrance Fees') ?? 0]);
  if (c.receipts.has('General Donations')) m.set('By General Donations', [null, c.receipts.get('General Donations') ?? 0]);
  for (const [k, v] of w.otherIncome) m.set(`By ${k}`, [null, v]);
  if (w.sale > 0) m.set('By Profit on Sale of Furniture', [null, w.sale]);
  if (w.surplus < 0) m.set('By Excess of Expenditure over Income', [null, -w.surplus]);
  const total = Math.max(w.income, w.expenditure);
  m.set('Total', [total, total]);
  return m;
}

function bsWant(c: Case, w: Worked): Map<string, [number | null, number | null]> {
  const m = new Map<string, [number | null, number | null]>();
  const lc = c.consumable;
  m.set('Capital Fund', [w.cf2, null]);
  if (c.fundName) m.set(c.fundName, [w.fund2, null]);
  m.set('Subscriptions Received in Advance', [c.adv2, null]);
  m.set(`Creditors for ${lc}`, [c.cred2, null]);
  m.set('Outstanding Salaries', [c.sal2, null]);
  m.set('Furniture', [null, w.furniture2]);
  if (c.fundName) m.set(`${c.fundName} Investments`, [null, c.inv]);
  m.set(`Stock of ${lc}`, [null, c.stock2]);
  m.set('Subscriptions Outstanding', [null, c.out2]);
  if (c.payments.has('Insurance')) m.set('Prepaid Insurance', [null, c.prepaid]);
  m.set('Cash and Bank Balance', [null, w.cash2]);
  m.set('Total', [w.bsTotal, w.bsTotal]);
  return m;
}

function expectRows(answer: FormatRow[], want: Map<string, [number | null, number | null]>) {
  expect(answer.map((r) => r.label).sort()).toEqual([...want.keys()].sort());
  for (const r of answer) expect(r.cells, r.label).toEqual(want.get(r.label));
}

/** The conventions a case question must print for its capital receipts and treatments. */
function expectCaseConventions(c: Case, conventions: string[]) {
  if (c.receipts.has('Legacy')) expect(conventions).toContain('A legacy is a capital receipt and is added to the capital fund.');
  if (c.receipts.has('Life Membership Fees')) expect(conventions).toContain('Life membership fees are a capital receipt and are added to the capital fund.');
  if (c.receipts.has('Entrance Fees')) expect(conventions.some((x) => /entrance fees/.test(x))).toBe(true);
  if (c.receipts.has('General Donations')) expect(conventions.some((x) => /General donations/.test(x))).toBe(true);
  if (c.receipts.has('Sale of Old Furniture')) expect(conventions.some((x) => /profit or loss on furniture sold/.test(x))).toBe(true);
  if (c.fundName) expect(conventions.some((x) => /special fund is added to that fund/.test(x))).toBe(true);
  expect(conventions.some((x) => /full year on the furniture held on 31 March/.test(x))).toBe(true);
}

function caseBranches(b: Map<string, number>, c: Case, w: Worked) {
  seen(b, c.fundName ? 'fund' : 'no-fund');
  if (c.receipts.has('Sale of Old Furniture')) seen(b, w.sale > 0 ? 'sale-profit' : 'sale-loss');
  if (c.receipts.has('Entrance Fees')) seen(b, c.entranceCapital ? 'entrance-capital' : 'entrance-revenue');
  if (c.receipts.has('Legacy')) seen(b, 'legacy');
  if (c.receipts.has('Life Membership Fees')) seen(b, 'life');
  if (c.payments.has('Insurance')) seen(b, 'insurance');
  if (c.payments.has('Purchase of Furniture')) seen(b, 'furniture-bought');
  seen(b, w.surplus > 0 ? 'surplus' : 'deficit');
}
const CASE_BRANCHES = ['fund', 'no-fund', 'sale-profit', 'sale-loss', 'entrance-capital', 'entrance-revenue', 'legacy', 'life', 'insurance', 'furniture-bought'];

// ---------------------------------------------------------------- simple numeric templates

describe('A13 probe: subscriptions', () => {
  it('subscription-income', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.subscription-income', s);
      seen(b, /started on/.test(q.prompt.text) ? 'w-started' : 'w-first-year');
      expect(/started on|its first year/.test(q.prompt.text)).toBe(true);
      const recv = tvStart(q, 'Subscriptions received during');
      const out2 = tvStart(q, 'Subscriptions outstanding on 31 March');
      const adv2 = tvStart(q, 'Subscriptions received in advance on 31 March');
      expect(q.answer).toBe(recv + out2 - adv2);
      expectErr(q, /^Took the cash/, recv);
      expectErr(q, /^Deducted the outstanding/, recv - out2 + adv2);
      expectErr(q, /^Added the advance/, recv + out2 + adv2);
      expectErr(q, /^Left out the subscriptions still/, recv - adv2);
      expectKey(q);
    }
    expectBranches(b, ['w-started', 'w-first-year']);
  });

  it('subscription-income-four-balances', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.subscription-income-four-balances', s);
      seen(b, q.prompt.text.slice(0, 12));
      const recv = tvStart(q, 'Subscriptions received during');
      const o1 = tvStart(q, 'Subscriptions outstanding on 1 April');
      const a1 = tvStart(q, 'Subscriptions received in advance on 1 April');
      const o2 = tvStart(q, 'Subscriptions outstanding on 31 March');
      const a2 = tvStart(q, 'Subscriptions received in advance on 31 March');
      expect(q.answer).toBe(recv - o1 + o2 + a1 - a2);
      expectErr(q, /^Took the cash/, recv);
      expectErr(q, /^Added last year/, recv + o1 - a1 + o2 - a2);
      expectErr(q, /^Ignored the opening/, recv + o2 - a2);
      expectErr(q, /^Ignored the closing/, recv - o1 + a1);
      expectKey(q);
    }
    expect(b.size).toBe(3);
  });

  it('subscriptions-outstanding-from-members', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.subscriptions-outstanding-from-members', s);
      const m = /has (\d+) members, each paying an annual subscription of (₹ [\d,]+)|Each of the (\d+) members .*? pays (₹ [\d,]+) a year/.exec(q.prompt.text);
      expect(m).not.toBeNull();
      seen(b, m?.[1] ? 'w-has' : 'w-each');
      const members = Number(m?.[1] ?? m?.[3]);
      const rate = num(m?.[2] ?? m?.[4]);
      const [last, thisYear, next] = rows(q).map((r) => num(r[1]));
      const total = rupeesIn(q.prompt.text)[1];
      expect(total).toBe((last ?? 0) + (thisYear ?? 0) + (next ?? 0));
      const due = members * rate;
      expect(q.answer).toBe(due - (thisYear ?? 0));
      expectErr(q, /^Deducted everything/, due - (total ?? 0));
      expectErr(q, /^Counted the advance/, due - (thisYear ?? 0) - (next ?? 0));
      expectErr(q, /^Counted last year/, due - (thisYear ?? 0) - (last ?? 0));
      expectErr(q, /^Gave the subscription due/, due);
      // believable: some but not most members unpaid
      expect(q.answer).toBeGreaterThan(0);
      expect(q.answer).toBeLessThan(due / 2);
    }
    expectBranches(b, ['w-has', 'w-each']);
  });

  it('subscriptions-received-in-cash states that the opening arrears were received', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.subscriptions-received-in-cash', s);
      seen(b, /lost its cash book/.test(q.prompt.text) ? 'w-lost' : 'w-shows');
      expect(q.conventions).toContain('Subscriptions outstanding on 1 April were received during the year.');
      expect(q.conventions).toContain('No subscription was written off.');
      const inc = tvStart(q, 'Subscription income for');
      const o1 = tvStart(q, 'Subscriptions outstanding on 1 April');
      const a1 = tvStart(q, 'Subscriptions received in advance on 1 April');
      const o2 = tvStart(q, 'Subscriptions outstanding on 31 March');
      const a2 = tvStart(q, 'Subscriptions received in advance on 31 March');
      expect(q.answer).toBe(inc + o1 - o2 - a1 + a2);
      expectErr(q, /^Applied the income formula/, inc - o1 + o2 + a1 - a2);
      expectErr(q, /^Took the income/, inc);
      expectErr(q, /^Ignored the subscriptions received in advance/, inc + o1 - o2);
      expectErr(q, /^Ignored the outstanding/, inc - a1 + a2);
      expectKey(q);
    }
    expectBranches(b, ['w-lost', 'w-shows']);
  });
});

describe('A13 probe: consumables, expenses, funds', () => {
  it('consumables-consumed', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.consumables-consumed', s);
      const [s1, p, s2] = rows(q).map((r) => num(r[1])) as [number, number, number];
      seen(b, CONSUMABLES.find((c) => q.prompt.text.includes(c.toLowerCase())) ?? '?');
      expect(q.answer).toBe(s1 + p - s2);
      expect(q.answer).toBeGreaterThanOrEqual(10000);
      expectErr(q, /^Charged the purchases/, p);
      expectErr(q, /^Left out the opening/, p - s2);
      expectErr(q, /^Added the closing/, s1 + p + s2);
      expectErr(q, /^Swapped/, s2 + p - s1);
    }
    expectBranches(b, CONSUMABLES);
  });

  it('consumables-with-creditors', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.consumables-with-creditors', s);
      const [s1, c1, paid, s2, c2] = rows(q).map((r) => num(r[1])) as [number, number, number, number, number];
      const purchases = paid - c1 + c2;
      expect(q.answer).toBe(s1 + purchases - s2);
      expectErr(q, /^Took the cash paid/, s1 + paid - s2);
      expectErr(q, /^Added the opening creditors/, s1 + paid + c1 - c2 - s2);
      expectErr(q, /^Gave the purchases/, purchases);
      expectErr(q, /^Swapped/, s2 + purchases - s1);
      expect(q.answer).toBeGreaterThanOrEqual(10000);
    }
  });

  it('expense-on-accrual-basis', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.expense-on-accrual-basis', s);
      const [paid, o1, o2] = rows(q).map((r) => num(r[1])) as [number, number, number];
      seen(b, (rows(q)[0]?.[0] ?? '').replace(' paid during the year', ''));
      expect(q.answer).toBe(paid - o1 + o2);
      expectErr(q, /^Took the amount paid/, paid);
      expectErr(q, /^Added last year/, paid + o1 - o2);
      expectErr(q, /^Did not take off/, paid + o2);
      expectErr(q, /^Left out the amount still owed/, paid - o1);
    }
    expectBranches(b, ['Salaries', 'Rent of premises', 'Electricity charges', 'Wages of the groundsman']);
  });

  it('capital-fund-opening', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.capital-fund-opening', s);
      const t = rows(q);
      const fundRow = t.find((r) => / Fund$/.test(r[0] ?? ''));
      seen(b, fundRow ? 'fund' : 'no-fund');
      let assets = 0;
      let liabilities = 0;
      for (const [label = '', v] of t) {
        if (/^(Cash and bank balance|Furniture|Stock of|Subscriptions outstanding)|Investments$/.test(label)) assets += num(v);
        else liabilities += num(v);
      }
      const cf = assets - liabilities;
      expect(q.answer).toBe(cf);
      if (fundRow) expect(q.conventions).toContain('A special fund is a liability of the organisation.');
      expectErr(q, /^Treated the subscriptions received in advance/, cf + 2 * tv(q, 'Subscriptions received in advance'));
      expectErr(q, /^Left out the subscriptions outstanding/, cf - tv(q, 'Subscriptions outstanding'));
      expectErr(q, /^Treated the outstanding salaries/, cf + 2 * tv(q, 'Outstanding salaries'));
      expectErr(q, /^Left out the cash/, cf - tv(q, 'Cash and bank balance'));
      if (fundRow) expectErr(q, /as part of the capital fund/, cf + num(fundRow[1]));
    }
    expectBranches(b, ['fund', 'no-fund']);
  });

  it('special-fund-closing-balance', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.special-fund-closing-balance', s);
      const [open, don, int, spent] = rows(q).map((r) => num(r[1])) as [number, number, number, number];
      seen(b, rows(q)[0]?.[0]?.replace(/ on 1 April.*/, '') ?? '?');
      const ans = open + don + int - spent;
      expect(q.answer).toBe(ans);
      expect(Number.isInteger(int)).toBe(true);
      expectErr(q, /^Credited the interest/, ans - int);
      expectErr(q, /^Charged the fund/, ans + spent);
      expectErr(q, /^Left out the donations/, ans - don);
      expectErr(q, /^Ignored the interest and/, open - spent);
      expect(ans).toBeGreaterThan(0);
    }
    expectBranches(b, ['Prize Fund', 'Medical Relief Fund', 'Scholarship Fund']);
  });

  it('fund-excess-charged-to-income', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.fund-excess-charged-to-income', s);
      const [open, int, spent] = rows(q).map((r) => num(r[1])) as [number, number, number];
      expect(q.conventions).toContain('Spending beyond the balance of the fund is an expense of the year.');
      expect(spent).toBeGreaterThan(open + int);
      expect(q.answer).toBe(spent - open - int);
      expectErr(q, /^Charged all/, spent);
      expectErr(q, /^Did not add the interest/, spent - open);
      expectErr(q, /^Gave the amount the fund meets/, open + int);
    }
  });
});

// ---------------------------------------------------------------- case templates

describe('A13 probe: statements from a case', () => {
  it('format-income-and-expenditure, with every treatment printed', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A13.format-income-and-expenditure', s);
      const c = readCase(q.prompt.tables, q.conventions);
      const w = work(c);
      caseBranches(b, c, w);
      expectCaseConventions(c, q.conventions);
      expectRows(q.answer, ieWant(c, w));
      // the given rows are exactly the items that need no adjustment
      for (const r of q.answer) if (r.given) expect([...w.otherExp.map(([k]) => `To ${k}`), ...w.otherIncome.map(([k]) => `By ${k}`)]).toContain(r.label);
      expectKey(q);
    }
    expectBranches(b, [...CASE_BRANCHES, 'surplus']);
  });

  it('format-balance-sheet', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A13.format-balance-sheet', s);
      const c = readCase(q.prompt.tables, q.conventions);
      const w = work(c);
      caseBranches(b, c, w);
      expectCaseConventions(c, q.conventions);
      const m = /shows a (surplus|deficit) of (₹ [\d,]+)/.exec(q.prompt.text);
      expect((m?.[1] === 'surplus' ? 1 : -1) * num(m?.[2])).toBe(w.surplus);
      expectRows(q.answer, bsWant(c, w));
      // closing cash printed in the account agrees
      expect(c.payments.get('Balance c/d (cash and bank)')).toBe(w.cash2);
      expectKey(q);
    }
    expectBranches(b, CASE_BRANCHES);
  });

  it('set-final-statements', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<SetQuestion>('A13.set-final-statements', s);
      const c = readCase(q.prompt.tables, q.conventions);
      const w = work(c);
      caseBranches(b, c, w);
      expectCaseConventions(c, q.conventions);
      const [ie, bs] = q.items as [FormatQuestion, FormatQuestion];
      expect(q.items.length).toBe(2);
      expectRows(ie.answer, ieWant(c, w));
      expectRows(bs.answer, bsWant(c, w));
      expect(ie.marks + bs.marks).toBe(10);
      expect(w.otherIncome.length + w.otherExp.length).toBeGreaterThanOrEqual(2);
    }
    expectBranches(b, CASE_BRANCHES);
  });

  it('format-statement-of-affairs', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A13.format-statement-of-affairs', s);
      const t = rows(q);
      const fundRow = t.find((r) => / Fund$/.test(r[0] ?? ''));
      seen(b, fundRow ? 'fund' : 'no-fund');
      seen(b, /has not kept/.test(q.prompt.text) ? 'w-not-kept' : 'w-prepare');
      const lc = CONSUMABLES.find((x) => t.some((r) => r[0] === `Stock of ${x.toLowerCase()}`)) ?? '';
      const assets = tv(q, 'Cash and bank balance') + tv(q, 'Furniture') + tv(q, `Stock of ${lc.toLowerCase()}`) + (fundRow ? tv(q, `${fundRow[0]} Investments`) : 0) + tv(q, 'Subscriptions outstanding');
      const liab = tv(q, 'Subscriptions received in advance') + tv(q, `Creditors for ${lc.toLowerCase()}`) + tv(q, 'Outstanding salaries') + (fundRow ? num(fundRow[1]) : 0);
      const want = new Map<string, [number | null, number | null]>([
        ['Capital Fund', [assets - liab, null]],
        ['Subscriptions Received in Advance', [tv(q, 'Subscriptions received in advance'), null]],
        [`Creditors for ${lc}`, [tv(q, `Creditors for ${lc.toLowerCase()}`), null]],
        ['Outstanding Salaries', [tv(q, 'Outstanding salaries'), null]],
        ['Furniture', [null, tv(q, 'Furniture')]],
        [`Stock of ${lc}`, [null, tv(q, `Stock of ${lc.toLowerCase()}`)]],
        ['Subscriptions Outstanding', [null, tv(q, 'Subscriptions outstanding')]],
        ['Cash and Bank Balance', [null, tv(q, 'Cash and bank balance')]],
        ['Total', [assets, assets]],
      ]);
      if (fundRow) {
        want.set(fundRow[0] ?? '', [num(fundRow[1]), null]);
        want.set(`${fundRow[0]} Investments`, [null, tv(q, `${fundRow[0]} Investments`)]);
      }
      expectRows(q.answer, want);
      expect(assets - liab).toBeGreaterThan(0);
    }
    expectBranches(b, ['fund', 'no-fund', 'w-not-kept', 'w-prepare']);
  });

  it('closing-cash-balance', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.closing-cash-balance', s);
      let open = 0;
      let rec = 0;
      let pay = 0;
      let capital = 0;
      let furniture: number | undefined;
      for (const [a = '—', x, c = '—', y] of rows(q)) {
        if (a === 'To Balance b/d (cash and bank)') open = num(x);
        else if (a !== '—') rec += num(x);
        if (a === 'To Legacy' || a === 'To Life Membership Fees') capital += num(x);
        if (c !== '—') pay += num(y);
        if (c === 'By Purchase of Furniture') furniture = num(y);
      }
      expect(rows(q).some((r) => r[2] === 'By Balance c/d (cash and bank)')).toBe(false);
      const cash = open + rec - pay;
      seen(b, capital > 0 ? 'capital' : 'no-capital');
      seen(b, furniture !== undefined ? 'furniture' : 'no-furniture');
      expect(q.answer).toBe(cash);
      expectErr(q, /^Left out the opening/, cash - open);
      expectErr(q, /^Gave the total of the receipts/, open + rec);
      expectErr(q, /^Deducted the opening/, cash - 2 * open);
      if (capital > 0) expectErr(q, /^Left out the capital receipts/, cash - capital);
      if (furniture !== undefined) expectErr(q, /^Left out the furniture bought/, cash + furniture);
    }
    expectBranches(b, ['capital', 'no-capital', 'furniture', 'no-furniture']);
  });

  it('surplus-or-deficit', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.surplus-or-deficit', s);
      const c = readCase(q.prompt.tables, q.conventions);
      const w = work(c);
      caseBranches(b, c, w);
      expectCaseConventions(c, q.conventions);
      expect(q.conventions).toContain('Give a deficit as a negative number.');
      expect(q.answer).toBe(w.surplus);
      expect(q.display).toBe(w.surplus > 0 ? fmt(w.surplus) : `-${fmt(-w.surplus)}`);
      expectErr(q, /^Took the subscriptions received/, w.surplus - w.subs + (c.receipts.get('Subscriptions') ?? 0));
      expectErr(q, /^Left out the depreciation/, w.surplus + w.dep);
      expectErr(q, /^Charged the cash paid for/, w.surplus + w.consumed - (c.payments.get(`${c.consumable} (paid to suppliers)`) ?? 0));
      if (w.capitalAdds > 0) expectErr(q, /^Credited capital receipts/, w.surplus + w.capitalAdds);
      if (c.payments.has('Purchase of Furniture')) expectErr(q, /^Charged the furniture bought/, w.surplus - (c.payments.get('Purchase of Furniture') ?? 0));
      if (c.fundName) expectErr(q, /^Credited the interest on the fund/, w.surplus + (c.receipts.get(`Interest on ${c.fundName} Investments`) ?? 0));
    }
    expectBranches(b, [...CASE_BRANCHES, 'surplus', 'deficit']);
  });

  it('capital-fund-closing', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.capital-fund-closing', s);
      const c = readCase(q.prompt.tables, q.conventions);
      const w = work(c);
      caseBranches(b, c, w);
      expectCaseConventions(c, q.conventions);
      const m = /shows a (surplus|deficit) of (₹ [\d,]+)/.exec(q.prompt.text);
      expect((m?.[1] === 'surplus' ? 1 : -1) * num(m?.[2])).toBe(w.surplus);
      expect(w.capitalAdds).toBeGreaterThan(0);
      expect(q.answer).toBe(w.cf2);
      expectErr(q, /^Did not add the capital receipts/, w.cf2 - w.capitalAdds);
      expectErr(q, /^Left out the surplus or deficit/, w.cf1 + w.capitalAdds);
      expectErr(q, /^(Deducted the surplus|Added the deficit)/, w.cf2 - 2 * w.surplus);
      expectErr(q, /^Treated the opening subscriptions received in advance/, w.cf2 + 2 * c.adv1);
      if (c.fundName) expectErr(q, /as part of the capital fund/, w.cf2 + c.fund1);
    }
    expectBranches(b, [...CASE_BRANCHES, 'surplus', 'deficit']);
  });

  it('balance-sheet-total', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A13.balance-sheet-total', s);
      const c = readCase(q.prompt.tables, q.conventions);
      const w = work(c);
      caseBranches(b, c, w);
      expectCaseConventions(c, q.conventions);
      // both sides agree: liabilities side rebuilt independently
      const liabilities = w.cf2 + w.fund2 + c.adv2 + c.cred2 + c.sal2;
      expect(liabilities).toBe(w.bsTotal);
      expect(q.answer).toBe(w.bsTotal);
      expectErr(q, /^Took the opening cash/, w.bsTotal - w.cash2 + c.cash1);
      expectErr(q, /^Showed the furniture before/, w.bsTotal + w.dep);
      expectErr(q, /^Left out the subscriptions outstanding/, w.bsTotal - c.out2);
      expectErr(q, /^Showed the subscriptions received in advance/, w.bsTotal + c.adv2);
    }
    expectBranches(b, CASE_BRANCHES);
  });
});

// ---------------------------------------------------------------- entries and the Subscriptions Account

const lineKey = (l: EntryLine[]) => l.map((x) => `${x.side}:${x.account}:${x.amount}`).sort().join('|');

describe('A13 probe: entries', () => {
  it('entry-subscription-adjustment', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A13.entry-subscription-adjustment', s);
      const [x = NaN] = rupeesIn(q.prompt.text);
      const out = /still owe/.test(q.prompt.text);
      seen(b, out ? 'outstanding' : 'advance');
      seen(b, /Journalise/.test(q.prompt.text) ? 'w-journalise' : 'w-pass');
      const want: EntryLine[] = out
        ? [{ account: 'Subscriptions Outstanding A/c', side: 'dr', amount: x }, { account: 'Subscriptions A/c', side: 'cr', amount: x }]
        : [{ account: 'Subscriptions A/c', side: 'dr', amount: x }, { account: 'Subscriptions Received in Advance A/c', side: 'cr', amount: x }];
      expect(lineKey(q.answer)).toBe(lineKey(want));
      const rev = errVal(q, /^Reversed/);
      expect(lineKey(rev ?? [])).toBe(lineKey(want.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }))));
      expect(q.errors.find((e) => e.key)?.mistake).toBe('Reversed the entry.');
    }
    expectBranches(b, ['outstanding', 'advance', 'w-journalise', 'w-pass']);
  });

  it('entry-special-receipt', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A13.entry-special-receipt', s);
      const t = q.prompt.text;
      const [x = NaN] = rupeesIn(t);
      expect(/Pass one journal entry that records the receipt in the account where it finally belongs\./.test(t)).toBe(true);
      const [kind, credit, rule] = /legacy/.test(t)
        ? ['legacy', 'Capital Fund A/c', 'A legacy is a capital receipt and is added to the capital fund.']
        : /new building/.test(t)
          ? ['building', 'Building Fund A/c', 'A donation for a stated purpose is credited to a fund for that purpose.']
          : /life membership/.test(t)
            ? ['life', 'Capital Fund A/c', 'Life membership fees are a capital receipt and are added to the capital fund.']
            : /capitalised\./.test(t)
              ? ['entrance-capital', 'Capital Fund A/c', 'The organisation capitalises entrance fees: they are added to the capital fund.']
              : ['entrance-revenue', 'Entrance Fees A/c', 'The organisation treats entrance fees as revenue income of the year.'];
      seen(b, kind);
      expect(q.conventions).toContain(rule);
      expect(lineKey(q.answer)).toBe(lineKey([{ account: 'Bank A/c', side: 'dr', amount: x }, { account: credit, side: 'cr', amount: x }]));
      const key = q.errors.find((e) => e.key)?.value ?? [];
      const keyCredit = key.find((l) => l.side === 'cr')?.account;
      expect(keyCredit).toBe(kind === 'entrance-capital' ? 'Entrance Fees A/c' : kind === 'entrance-revenue' ? 'Capital Fund A/c' : 'Income and Expenditure A/c');
    }
    expectBranches(b, ['legacy', 'building', 'life', 'entrance-capital', 'entrance-revenue']);
  });

  it('entry-special-fund', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A13.entry-special-fund', s);
      const t = q.prompt.text;
      const [x = NaN] = rupeesIn(t);
      const fund = /its (.+? Fund)\. Pass/.exec(t)?.[1] ?? '';
      const kind = / paid ₹/.test(t) ? 'spent' : /interest/.test(t) ? 'interest' : 'donation';
      seen(b, kind);
      const want: EntryLine[] =
        kind === 'spent'
          ? [{ account: `${fund} A/c`, side: 'dr', amount: x }, { account: 'Bank A/c', side: 'cr', amount: x }]
          : [{ account: 'Bank A/c', side: 'dr', amount: x }, { account: `${fund} A/c`, side: 'cr', amount: x }];
      expect(lineKey(q.answer)).toBe(lineKey(want));
      const key = q.errors.find((e) => e.key)?.value ?? [];
      expect(key.some((l) => l.account === 'Income and Expenditure A/c')).toBe(true);
    }
    expectBranches(b, ['spent', 'interest', 'donation']);
  });

  it('format-subscriptions-account', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A13.format-subscriptions-account', s);
      seen(b, /keeps a Subscriptions Account/.test(q.prompt.text) ? 'w-keeps' : 'w-prepare');
      const recv = tvStart(q, 'Subscriptions received during');
      const o1 = tvStart(q, 'Subscriptions outstanding on 1 April');
      const a1 = tvStart(q, 'Subscriptions received in advance on 1 April');
      const o2 = tvStart(q, 'Subscriptions outstanding on 31 March');
      const a2 = tvStart(q, 'Subscriptions received in advance on 31 March');
      const inc = recv - o1 + o2 + a1 - a2;
      const total = a1 + recv + o2;
      expectRows(
        q.answer,
        new Map<string, [number | null, number | null]>([
          ['To Balance b/d (outstanding)', [o1, null]],
          ['To Income and Expenditure A/c', [inc, null]],
          ['To Balance c/d (in advance)', [a2, null]],
          ['By Balance b/d (in advance)', [null, a1]],
          ['By Bank A/c', [null, recv]],
          ['By Balance c/d (outstanding)', [null, o2]],
          ['Total', [total, total]],
        ]),
      );
      expect(o1 + inc + a2).toBe(total);
    }
    expectBranches(b, ['w-keeps', 'w-prepare']);
  });

  it('set-subscriptions', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<SetQuestion>('A13.set-subscriptions', s);
      seen(b, /Answer each part/.test(q.prompt.text) ? 'w-each' : 'w-collects');
      const recv = tvStart(q, 'Subscriptions received during');
      const o1 = tvStart(q, 'Subscriptions outstanding on 1 April');
      const a1 = tvStart(q, 'Subscriptions received in advance on 1 April');
      const o2 = tvStart(q, 'Subscriptions outstanding on 31 March');
      const a2 = tvStart(q, 'Subscriptions received in advance on 31 March');
      const [n, e1, e2] = q.items as [NumericQuestion, EntryQuestion, EntryQuestion];
      expect(n.answer).toBe(recv - o1 + o2 + a1 - a2);
      expectErr(n, /^Took the cash/, recv);
      expectErr(n, /^Added last year/, recv + o1 - a1 + o2 - a2);
      expectErr(n, /^Ignored the opening/, recv + o2 - a2);
      expect(lineKey(e1.answer)).toBe(lineKey([{ account: 'Subscriptions Outstanding A/c', side: 'dr', amount: o2 }, { account: 'Subscriptions A/c', side: 'cr', amount: o2 }]));
      expect(lineKey(e2.answer)).toBe(lineKey([{ account: 'Subscriptions A/c', side: 'dr', amount: a2 }, { account: 'Subscriptions Received in Advance A/c', side: 'cr', amount: a2 }]));
      expect(q.items.reduce((t, i) => t + i.marks, 0)).toBe(q.marks);
    }
    expectBranches(b, ['w-each', 'w-collects']);
  });
});

// ---------------------------------------------------------------- true/false

/** An independent verdict from the statement, by the treatment rules, with the rule that decided it. */
function verdict(t: string): [string, boolean] | undefined {
  const rules: [RegExp, boolean][] = [
    [/records every cash receipt and payment of the year/, true],
    [/records only the receipts and payments that relate to the current year/, false],
    [/Depreciation .* appears in the Income and Expenditure Account but not/, true],
    [/Depreciation .* appears in its Receipts and Payments Account/, false],
    [/closing balance .* is shown as cash and bank on the assets side/, true],
    [/closing balance .* is its surplus/, false],
    [/shows capital items, such as furniture bought, as well as revenue items/, true],
    [/shows only revenue items; furniture bought is left out/, false],
    [/for next year are shown on the liabilities side/, true],
    [/for next year are shown on the assets side/, false],
    [/still due from members for this year are added to/, true],
    [/still due from members for this year are deducted from/, false],
    [/Arrears .* are not income of this year/, true],
    [/Arrears .* are income of this year, because/, false],
    [/charges the .* consumed: opening stock plus purchases less closing stock/, true],
    [/charges the full .* purchased, whatever the stocks/, false],
    [/on 31 March, ₹ [\d,]+, is shown as an asset/, true],
    [/is not shown in its Balance Sheet, because it is held for use/, false],
    [/A legacy of .* is added to its capital fund/, true],
    [/A legacy of .* is credited to its Income and Expenditure Account/, false],
    [/The whole ₹ [\d,]+ is credited/, false],
    [/specifically for a new building is credited to a Building Fund/, true],
    [/specifically for a new building is credited to its Income/, false],
    [/newspapers .* is revenue income/, true],
    [/newspapers .* is a capital receipt/, false],
    [/Interest of .* is added to the/, true],
    [/Interest of .* is credited to its Income/, false],
    [/out of its .*, are deducted from the/, true],
    [/out of its .*, are debited to the Income/, false],
    [/is shown on the liabilities side and its investments on the assets side/, true],
    [/set off against each other/, false],
    [/found by deducting its liabilities from its assets/, true],
    [/is the opening balance of its Receipts and Payments Account/, false],
    [/deficit .* is deducted from its capital fund/, true],
    [/deficit .* is shown as an asset/, false],
    [/received in advance last year are shown as a liability/, true],
    [/received in advance last year are shown as an asset/, false],
  ];
  const m = /book value of (₹ [\d,]+) was sold for (₹ [\d,]+)\. Only the profit of (₹ [\d,]+)/.exec(t);
  if (m) return ['profit-only', num(m[3]) === num(m[2]) - num(m[1])];
  const hit = rules.filter(([re]) => re.test(t));
  const h = hit[0];
  return hit.length === 1 && h ? [String(h[0]), h[1]] : undefined;
}

describe('A13 probe: true or false', () => {
  const TF: [string, number][] = [
    ['A13.tf-receipts-and-payments', 8],
    ['A13.tf-subscriptions', 6],
    ['A13.tf-consumables', 4],
    ['A13.tf-special-items', 8],
    ['A13.tf-special-funds', 6],
    ['A13.tf-capital-fund', 6],
  ];
  for (const [id, statements] of TF) {
    it(`${id}: verdict from the statement, every statement and verdict drawn`, () => {
      const b = new Map<string, number>();
      for (const s of SEEDS) {
        const q = build<TfQuestion>(id, s);
        const statement = q.prompt.text.split('\n\n')[1] ?? '';
        const v = verdict(statement);
        expect(v?.[1], statement).toBe(q.answer);
        seen(b, `${v?.[0]}|${q.answer}`);
        expect(q.errors[0]?.value).toBe(!q.answer);
        expect(q.marks).toBe(2);
      }
      // every statement builder drawn in both its true and its false form
      expect(b.size).toBe(statements);
    });
  }
});

// ---------------------------------------------------------------- multiple choice

describe('A13 probe: multiple choice', () => {
  it('mcq-treatment-of-receipt', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A13.mcq-treatment-of-receipt', s);
      const t = q.prompt.text;
      const [kind, want] = /legacy/.test(t)
        ? ['legacy', 'Added to the capital fund']
        : /new hall/.test(t)
          ? ['hall-donation', 'Added to the fund kept for its stated purpose']
          : /newspapers/.test(t)
            ? ['newspapers', 'Credited to the Income and Expenditure Account as income']
            : /old computer/.test(t)
              ? ['computer', 'Only the profit or loss on it goes to the Income and Expenditure Account']
              : /for next year/.test(t)
                ? ['advance', 'Shown as a liability in the Balance Sheet']
                : /investments of the/.test(t)
                  ? ['fund-interest', 'Added to the fund kept for its stated purpose']
                  : ['hall-rent', 'Credited to the Income and Expenditure Account as income'];
      seen(b, kind);
      expect(mcqText(q)).toBe(want);
      expectKey(q);
      if (kind === 'legacy') expect(rupeesIn(t)[0]).toBeGreaterThanOrEqual(20000);
    }
    expectBranches(b, ['legacy', 'hall-donation', 'newspapers', 'computer', 'advance', 'fund-interest', 'hall-rent']);
  });

  it('mcq-capital-or-revenue prints the life membership convention and has one right option', () => {
    const CAP = ['A legacy received under a will', 'A donation received for building a new wing', 'Sale proceeds of an old computer', 'Life membership fees received'];
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A13.mcq-capital-or-revenue', s);
      expect(q.conventions).toContain('Life membership fees are a capital receipt and are added to the capital fund.');
      const askCap = /capital receipt\?$/.test(q.prompt.text);
      seen(b, askCap ? 'ask-capital' : 'ask-revenue');
      const matching = q.options.filter((o) => CAP.includes(o.text) === askCap);
      expect(matching.length).toBe(1);
      expect(mcqText(q)).toBe(matching[0]?.text);
      seen(b, mcqText(q) ?? '');
    }
    expectBranches(b, ['ask-capital', 'ask-revenue', 'A legacy received under a will', 'Sale proceeds of an old computer', 'Annual subscriptions for the year']);
  });

  it('mcq-which-account', () => {
    const RP_ONLY = ['Opening balance of cash and bank', 'Purchase of furniture paid in cash', 'A legacy received by cheque', 'Subscriptions received in advance for next year'];
    const IE_ONLY = ['Depreciation on furniture', 'Salaries outstanding at the year end', 'Loss on sale of old furniture', 'Subscriptions due for this year but unpaid'];
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A13.mcq-which-account', s);
      const rpOnly = /appears in the Receipts and Payments Account but not/.test(q.prompt.text);
      seen(b, rpOnly ? 'rp-only' : 'ie-only');
      const pool = rpOnly ? RP_ONLY : IE_ONLY;
      expect(q.options.filter((o) => pool.includes(o.text)).length).toBe(1);
      expect(pool).toContain(mcqText(q));
      expect(optText(q, q.errors.find((e) => e.key)?.value)).toMatch(/for this year$/);
    }
    expectBranches(b, ['rp-only', 'ie-only']);
  });

  it('mcq-balance-sheet-placement, with a believable legacy', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A13.mcq-balance-sheet-placement', s);
      const t = q.prompt.text;
      const [kind, want] = /received in advance/.test(t)
        ? ['advance', 'Liabilities side, as a current liability']
        : /due for this year but unpaid/.test(t)
          ? ['outstanding', 'Assets side, as a current asset']
          : /^Stock of/.test(t)
            ? ['stock', 'Assets side, as a current asset']
            : /^Creditors for/.test(t)
              ? ['creditors', 'Liabilities side, as a current liability']
              : /^The balance of the/.test(t)
                ? ['fund', 'Liabilities side, as a separate fund']
                : /^Investments of the/.test(t)
                  ? ['investments', 'Assets side, as an investment']
                  : ['legacy', 'Liabilities side, added to the capital fund'];
      seen(b, kind);
      expect(mcqText(q)).toBe(want);
      if (kind === 'legacy') expect(rupeesIn(t)[0]).toBeGreaterThanOrEqual(20000);
      expectKey(q);
    }
    expectBranches(b, ['advance', 'outstanding', 'stock', 'creditors', 'fund', 'investments', 'legacy']);
  });

  it('mcq-subscription-income', () => {
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A13.mcq-subscription-income', s);
      const [recv = 0, o1 = 0, o2 = 0, a1 = 0, a2 = 0] = rupeesIn(q.prompt.text);
      const inc = recv - o1 + o2 + a1 - a2;
      expect(mcqText(q)).toBe(fmt(inc));
      const byMistake = (re: RegExp) => optText(q, errVal(q, re));
      expect(byMistake(/^Added last year/)).toBe(fmt(recv + o1 - a1 + o2 - a2));
      const shown = (re: RegExp, v: number) => {
        const t = byMistake(re);
        if (t !== undefined) expect(t).toBe(fmt(v));
      };
      shown(/^Took the cash/, recv);
      shown(/^Ignored the opening/, recv + o2 - a2);
      shown(/^Ignored the closing/, recv - o1 + a1);
    }
  });

  it('mcq-consumables', () => {
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A13.mcq-consumables', s);
      const [paid = 0, s1 = 0, s2 = 0, c1 = 0, c2 = 0] = rupeesIn(q.prompt.text);
      const purchases = paid - c1 + c2;
      expect(mcqText(q)).toBe(fmt(s1 + purchases - s2));
      expect(s1 + purchases - s2).toBeGreaterThanOrEqual(10000);
      for (const o of q.options) expect(o.text.startsWith('₹ ')).toBe(true);
      expect(optText(q, errVal(q, /^Took the cash paid/))).toBe(fmt(s1 + paid - s2));
      const shown = (re: RegExp, v: number) => {
        const t = optText(q, errVal(q, re));
        if (t !== undefined) expect(t).toBe(fmt(v));
      };
      shown(/^Gave the purchases/, purchases);
      shown(/^Added the opening creditors/, s1 + paid + c1 - c2 - s2);
      shown(/^Swapped/, s2 + purchases - s1);
    }
  });

  it('mcq-fund-excess', () => {
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A13.mcq-fund-excess', s);
      const [bal = 0, spent = 0] = rupeesIn(q.prompt.text);
      expect(spent).toBeGreaterThan(bal);
      expect(mcqText(q)).toMatch(new RegExp(`closed at nil; ${fmt(spent - bal)} debited to the Income and Expenditure Account$`));
      expect(optText(q, errVal(q, /overspent fund as an asset/))).toMatch(/assets side/);
    }
  });

  it('mcq-capital-fund-closing', () => {
    const b = new Map<string, number>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A13.mcq-capital-fund-closing', s);
      const [cf1 = 0, legacy = 0, entrance = 0, r = 0] = rupeesIn(q.prompt.text);
      const signed = /shows a deficit/.test(q.prompt.text) ? -r : r;
      const cap = q.conventions.includes('The organisation capitalises entrance fees: they are added to the capital fund.');
      expect(q.conventions).toContain('A legacy is a capital receipt and is added to the capital fund.');
      seen(b, `${cap ? 'cap' : 'rev'}-${signed > 0 ? 'surplus' : 'deficit'}`);
      const cf2 = cf1 + legacy + (cap ? entrance : 0) + signed;
      expect(mcqText(q)).toBe(fmt(cf2));
      expect(optText(q, errVal(q, /^Did not add the capital receipts/))).toBe(fmt(cf1 + signed));
      const shown = (re: RegExp, v: number) => {
        const t = optText(q, errVal(q, re));
        if (t !== undefined) expect(t).toBe(fmt(v));
      };
      shown(/^(Deducted the surplus|Added the deficit)/, cf2 - 2 * signed);
      shown(/^Left out the result/, cf1 + legacy + (cap ? entrance : 0));
      shown(/^Treated the entrance fees as revenue/, cf2 - entrance);
      shown(/^Added the revenue entrance fees again/, cf2 + entrance);
    }
    expectBranches(b, ['cap-surplus', 'cap-deficit', 'rev-surplus', 'rev-deficit']);
  });
});

// ---------------------------------------------------------------- long answers and coverage

describe('A13 probe: long answers', () => {
  for (const [id, steps, prompts] of [
    ['A13.long-receipts-and-payments-vs-income-and-expenditure', 4, 3],
    ['A13.long-special-items', 5, 2],
  ] as const) {
    it(`${id}: step marks add up and every prompt is drawn`, () => {
      const b = new Set<string>();
      for (const s of SEEDS) {
        const q = build<LongQuestion>(id, s);
        expect(q.steps.length).toBe(steps);
        expect(q.steps.reduce((t, x) => t + x.marks, 0)).toBe(q.marks);
        b.add(q.prompt.text.slice(0, 12));
      }
      expect(b.size).toBe(prompts);
    });
  }
});

describe('A13 probe: coverage', () => {
  it('every template was probed', () => {
    expect(templates.filter((t) => !probed.has(t.id)).map((t) => t.id)).toEqual([]);
  });
});
