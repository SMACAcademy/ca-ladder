/**
 * Examiner probe for A11. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), with plain arithmetic written here and no call into the A11 case model or
 * its ledger check, for seeds 50 to 349 of every template. Each wrong answer is recomputed from its named
 * mistake. Each test also records which branch every seed took (adjustment, verdict, wording, statement
 * builder) and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type {
  CommonError,
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  LongQuestion,
  McqQuestion,
  NumericQuestion,
  Question,
  SetQuestion,
  TfQuestion,
} from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A11';

const SEEDS = Array.from({ length: 300 }, (_, i) => 50 + i);

// ---------------------------------------------------------------- reading the printed question

const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];

/** Every template the probe has built, so the last test can check none was left out. */
const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

/** '₹ 1,20,000', '15%' as a number; NaN for '—'. */
function num(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rupeesIn = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const rows = (q: Question, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];
/** The amount on the row of table `t` whose first cell is `label`. */
const tv = (q: Question, label: string, t = 0) => num(rows(q, t).find((r) => r[0] === label)?.[1]);
/** Month index (0 = April) of a printed date such as '1 July 2025'. */
function monthIdx(s: string): number {
  const m = /1 (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}/.exec(s);
  const i = MONTHS.indexOf(m?.[1] ?? '');
  if (i < 0) throw new Error(`no date in ${s}`);
  return i;
}
/** Months from the 1st of month `idx` to 31 March, both ends counted. */
const monthsToMarch = (idx: number) => MONTHS.length - idx;
const round = (n: number) => Math.round(n);

function seen(branches: Set<string>, expected: string[], id: string) {
  for (const b of expected) expect(branches.has(b), `${id}: branch ${b} never seen`).toBe(true);
}

/** Every wrong answer is matched by one named slip and has that slip's value; the key mistake is shown. */
function checkSlips(q: NumericQuestion, slips: [RegExp, number][], label: string) {
  expect(q.errors.some((e) => e.key === true), `${label}: key`).toBe(true);
  for (const e of q.errors) {
    const s = slips.find(([re]) => re.test(e.mistake));
    expect(s, `${label}: unexpected mistake '${e.mistake}'`).toBeDefined();
    expect(e.value, `${label}: '${e.mistake}'`).toBe(round(s?.[1] ?? NaN));
    expect(e.value, `${label}: '${e.mistake}' equals the answer`).not.toBe(q.answer);
  }
}

const L = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
const key = (ls: EntryLine[]) => ls.map((l) => `${l.account}|${l.side}|${round(l.amount)}`).sort().join(';');
const same = (a: EntryLine[], b: EntryLine[]) => key(a) === key(b);

/** The entry answer is `want`; every wrong entry is the one its named mistake gives. */
function checkEntry(q: EntryQuestion, want: EntryLine[], slips: [RegExp, EntryLine[]][], label: string) {
  expect(key(q.answer), label).toBe(key(want));
  for (const l of want) expect(q.accounts, `${label}: ${l.account} offered`).toContain(l.account);
  expect(q.errors.some((e) => e.key === true), `${label}: key`).toBe(true);
  for (const e of q.errors) {
    const s = slips.find(([re]) => re.test(e.mistake));
    expect(s, `${label}: unexpected mistake '${e.mistake}'`).toBeDefined();
    expect(key(e.value), `${label}: '${e.mistake}'`).toBe(key(s?.[1] ?? []));
    expect(same(e.value, q.answer), `${label}: '${e.mistake}' equals the answer`).toBe(false);
  }
}

// ---------------------------------------------------------------- my own reading of a final accounts case

interface Facts {
  tb: Map<string, { side: 'dr' | 'cr'; n: number }>;
  gpLine?: number;
  npLine?: number;
  cs?: number;
  csOther?: number;
  csCostLower?: boolean;
  out?: { head: string; n: number };
  prepaid?: number;
  premium?: { n: number; idx: number };
  accrued?: number;
  advance?: number;
  dep: { head: string; rate: number; add?: { cost: number; idx: number } }[];
  further?: number;
  provRate?: number;
  loan?: { rate: number; months: number };
  ioc?: number;
  iod?: number;
  withdrawn?: number;
  samples?: number;
  fire?: { cost: number; claim: number };
}

const GP_LINE = 'Gross Profit (from the Trading Account)';
const NP_LINE = 'Net Profit for the year (after all adjustments)';

function readCase(tables: { rows: string[][] }[] | undefined): Facts {
  const [tbT, adjT] = tables ?? [];
  const f: Facts = { tb: new Map(), dep: [] };
  for (const [label = '', dr, cr] of tbT?.rows ?? []) {
    if (label === 'Total') continue;
    if (label === GP_LINE) f.gpLine = num(cr);
    else if (label === NP_LINE) f.npLine = num(cr);
    else f.tb.set(label, dr !== '—' ? { side: 'dr', n: num(dr) } : { side: 'cr', n: num(cr) });
  }
  for (const [, text = ''] of adjT?.rows ?? []) {
    let m: RegExpExecArray | null;
    if ((m = /^Closing stock on .+ was valued at (₹ [\d,]+)\.$/.exec(text))) f.cs = num(m[1]);
    else if ((m = /^Closing stock on .+ cost (₹ [\d,]+); its net realisable value was (₹ [\d,]+)\.$/.exec(text))) {
      const [c, n] = [num(m[1]), num(m[2])];
      f.cs = Math.min(c, n);
      f.csOther = Math.max(c, n);
      f.csCostLower = c < n;
    } else if ((m = /^(Wages|Salaries|Rent) of (₹ [\d,]+) for March \d{4} (is|are) still unpaid\.$/.exec(text))) {
      f.out = { head: m[1] ?? '', n: num(m[2]) };
      expect(m[3], text).toBe(m[1] === 'Rent' ? 'is' : 'are');
    } else if ((m = /^Insurance prepaid at the year end is (₹ [\d,]+)\.$/.exec(text))) f.prepaid = num(m[1]);
    else if ((m = /^Insurance includes a premium of (₹ [\d,]+) paid on (1 \w+ \d{4}) for one year\.$/.exec(text))) {
      const idx = monthIdx(m[2] ?? '');
      f.premium = { n: num(m[1]), idx };
      // Paid on the 1st of month idx: the months up to 31 March are used, the rest of the twelve are prepaid.
      f.prepaid = (num(m[1]) * (12 - monthsToMarch(idx))) / 12;
    } else if ((m = /^Commission of (₹ [\d,]+) earned during the year is still to be received\.$/.exec(text))) f.accrued = num(m[1]);
    else if ((m = /^Rent Received includes (₹ [\d,]+) received in advance for the next year\.$/.exec(text))) f.advance = num(m[1]);
    else if ((m = /^Charge depreciation on ([A-Za-z ]+) at (\d+)% a year\.$/.exec(text))) f.dep.push({ head: m[1] ?? '', rate: Number(m[2]) });
    else if ((m = /^([A-Za-z ]+) includes an item costing (₹ [\d,]+) bought on (1 \w+ \d{4}); charge depreciation on ([A-Za-z ]+) at (\d+)% a year, on that item for the months it was in use\.$/.exec(text))) {
      expect(m[4]).toBe(m[1]);
      f.dep.push({ head: m[1] ?? '', rate: Number(m[5]), add: { cost: num(m[2]), idx: monthIdx(m[3] ?? '') } });
    } else if ((m = /^Write off a further (₹ [\d,]+) as bad debts and make the provision for doubtful debts (\d+)% of the remaining debtors\.$/.exec(text))) {
      f.further = num(m[1]);
      f.provRate = Number(m[2]);
    } else if ((m = /^The Bank Loan was taken on 1 April \d{4} at (\d+)% interest a year; Interest on Loan in the trial balance covers (\d+) months\.$/.exec(text)))
      f.loan = { rate: Number(m[1]), months: Number(m[2]) };
    else if ((m = /^Allow interest on capital at (\d+)% a year\.$/.exec(text))) f.ioc = Number(m[1]);
    else if ((m = /^Interest on drawings amounts to (₹ [\d,]+)\.$/.exec(text))) f.iod = num(m[1]);
    else if ((m = /^The proprietor took goods costing (₹ [\d,]+) for personal use; no entry has been made\.$/.exec(text))) f.withdrawn = num(m[1]);
    else if ((m = /^Goods costing (₹ [\d,]+) were given away as free samples; no entry has been made\.$/.exec(text))) f.samples = num(m[1]);
    else if ((m = /^Goods costing (₹ [\d,]+) were destroyed by fire; the insurer admitted a claim of (₹ [\d,]+), not yet received\. No entry has been made\.$/.exec(text)))
      f.fire = { cost: num(m[1]), claim: num(m[2]) };
    else if ((m = /^Goods costing (₹ [\d,]+) were destroyed by fire; they were not insured\. No entry has been made\.$/.exec(text))) f.fire = { cost: num(m[1]), claim: 0 };
    else throw new Error(`adjustment not understood: ${text}`);
  }
  return f;
}

const EXPENSE_HEADS = ['Salaries', 'Rent', 'Insurance', 'Advertisement', 'General Expenses', 'Carriage Outwards', 'Printing and Stationery', 'Repairs'];
const INCOME_HEADS = ['Commission Received', 'Rent Received', 'Discount Received'];
const FIXED_HEADS = ['Buildings', 'Machinery', 'Furniture and Fittings', 'Motor Van'];

type Side = [number | null, number | null];
interface Solved {
  trading: Map<string, Side>;
  pl: Map<string, Side>;
  bs: Map<string, Side>;
  gp: number;
  np: number;
  capital: number;
  total: number;
  newProv: number;
  oldProv: number;
  dep: Map<string, { part: number; full: number }>;
  loanOut: number;
  ioc: number;
}

function solve(f: Facts): Solved {
  const tb = (label: string) => f.tb.get(label)?.n ?? 0;
  const has = (label: string) => f.tb.has(label);
  const dr = (n: number): Side => [n, null];
  const cr = (n: number): Side => [null, n];

  // Trading Account.
  const trading = new Map<string, Side>();
  const wagesOut = f.out?.head === 'Wages' ? f.out.n : 0;
  const purchasesNet = tb('Purchases') - tb('Purchases Returns') - (f.withdrawn ?? 0) - (f.samples ?? 0);
  trading.set('To Opening Stock', dr(tb('Opening Stock')));
  trading.set('To Purchases less Returns', dr(purchasesNet));
  trading.set('To Wages', dr(tb('Wages') + wagesOut));
  trading.set('To Carriage Inwards', dr(tb('Carriage Inwards')));
  trading.set('By Sales less Returns', cr(tb('Sales') - tb('Sales Returns')));
  if (f.fire) trading.set('By Goods Lost by Fire', cr(f.fire.cost));
  trading.set('By Closing Stock', cr(f.cs ?? NaN));
  const tDr = [...trading.values()].reduce((s, [a]) => s + (a ?? 0), 0);
  const tCr = [...trading.values()].reduce((s, [, b]) => s + (b ?? 0), 0);
  const gp = f.gpLine ?? tCr - tDr;
  trading.set('To Gross Profit c/d', dr(tCr - tDr));

  // Profit and Loss Account.
  const pl = new Map<string, Side>();
  for (const h of EXPENSE_HEADS) {
    if (!has(h)) continue;
    let x = tb(h);
    if (f.out?.head === h) x += f.out.n;
    if (h === 'Insurance' && f.prepaid !== undefined) x -= f.prepaid;
    if (h === 'Advertisement' && f.samples !== undefined) x += f.samples;
    pl.set(`To ${h}`, dr(x));
  }
  let loanOut = 0;
  if (has('Interest on Loan')) {
    const paid = tb('Interest on Loan');
    if (f.loan) {
      const full = (tb('Bank Loan') * f.loan.rate) / 100;
      // The paid part covers the stated months, so a year's interest is the paid part scaled to twelve months.
      expect((paid * 12) / f.loan.months).toBe(full);
      loanOut = full - paid;
      pl.set('To Interest on Loan', dr(full));
    } else pl.set('To Interest on Loan', dr(paid));
  }
  const debtors = tb('Sundry Debtors');
  const further = f.further ?? 0;
  const oldProv = tb('Provision for Doubtful Debts');
  const newProv = ((debtors - further) * (f.provRate ?? NaN)) / 100;
  if (has('Bad Debts') || has('Sundry Debtors')) pl.set('To Bad Debts and Provision', dr(tb('Bad Debts') + further + newProv - oldProv));
  const dep = new Map<string, { part: number; full: number }>();
  for (const d of f.dep) {
    const bal = tb(d.head);
    const full = (bal * d.rate) / 100;
    const part = d.add ? ((bal - d.add.cost) * d.rate) / 100 + (d.add.cost * d.rate * monthsToMarch(d.add.idx)) / 1200 : full;
    dep.set(d.head, { part, full });
    pl.set(`To Depreciation on ${d.head}`, dr(part));
  }
  const ioc = f.ioc !== undefined ? (tb('Capital') * f.ioc) / 100 : 0;
  if (ioc > 0) pl.set('To Interest on Capital', dr(ioc));
  if (f.fire && f.fire.cost - f.fire.claim > 0) pl.set('To Loss by Fire', dr(f.fire.cost - f.fire.claim));
  pl.set('By Gross Profit b/d', cr(gp));
  for (const h of INCOME_HEADS) {
    if (!has(h)) continue;
    let x = tb(h);
    if (h === 'Commission Received' && f.accrued !== undefined) x += f.accrued;
    if (h === 'Rent Received' && f.advance !== undefined) x -= f.advance;
    pl.set(`By ${h}`, cr(x));
  }
  if (f.iod !== undefined) pl.set('By Interest on Drawings', cr(f.iod));
  const pDr = [...pl.values()].reduce((s, [a]) => s + (a ?? 0), 0);
  const pCr = [...pl.values()].reduce((s, [, b]) => s + (b ?? 0), 0);
  const np = f.npLine ?? pCr - pDr;
  pl.set('To Net Profit transferred to Capital', dr(pCr - pDr));

  // Balance Sheet: liabilities and assets worked separately; they must agree.
  const bs = new Map<string, Side>();
  const capital = tb('Capital') + np + ioc - tb('Drawings') - (f.withdrawn ?? 0) - (f.iod ?? 0);
  bs.set('Capital', dr(capital));
  for (const h of ['Bank Loan', 'Sundry Creditors', 'Bills Payable']) if (has(h)) bs.set(h, dr(tb(h)));
  if (f.out) bs.set(`Outstanding ${f.out.head}`, dr(f.out.n));
  if (loanOut > 0) bs.set('Outstanding Interest on Loan', dr(loanOut));
  if (f.advance !== undefined) bs.set('Rent Received in Advance', dr(f.advance));
  for (const h of FIXED_HEADS) if (has(h)) bs.set(h, cr(tb(h) - (dep.get(h)?.part ?? NaN)));
  bs.set('Closing Stock', cr(f.cs ?? NaN));
  bs.set('Sundry Debtors less Provision', cr(debtors - further - newProv));
  if (f.fire && f.fire.claim > 0) bs.set('Insurance Claim Receivable', cr(f.fire.claim));
  if (f.prepaid !== undefined) bs.set('Prepaid Insurance', cr(f.prepaid));
  if (f.accrued !== undefined) bs.set('Accrued Commission', cr(f.accrued));
  for (const h of ['Cash at Bank', 'Cash in Hand']) if (has(h)) bs.set(h, cr(tb(h)));
  const liab = [...bs.values()].reduce((s, [a]) => s + (a ?? 0), 0);
  const assets = [...bs.values()].reduce((s, [, b]) => s + (b ?? 0), 0);
  // Liabilities and assets can be totalled only from a whole trial balance, or from an extract with the net profit given.
  if (has('Capital') && (has('Sales') || f.npLine !== undefined)) expect(liab, 'my Balance Sheet agrees').toBeCloseTo(assets, 6);

  return { trading, pl, bs, gp, np, capital, total: assets, newProv, oldProv, dep, loanOut, ioc };
}

/** The TB figure a format row would carry unchanged, if any. */
function tbFigure(f: Facts, label: string): number | undefined {
  if (label === 'By Gross Profit b/d') return f.gpLine;
  const name = label.replace(/^(To|By) /, '');
  return f.tb.get(name)?.n;
}

/** Rows equal my statement; a row is read-only exactly when it carries a trial balance figure unchanged. */
function checkFormat(q: FormatQuestion, want: Map<string, Side>, f: Facts, label: string) {
  const body = q.answer.filter((r) => !r.subtotal);
  expect(body.map((r) => r.label).sort(), `${label}: rows`).toEqual([...want.keys()].sort());
  for (const r of body) {
    const w = want.get(r.label) ?? [NaN, NaN];
    expect(r.cells.map((c) => (c === null ? null : round(c))), `${label}: ${r.label}`).toEqual(w.map((c) => (c === null ? null : round(c))));
    const value = r.cells[0] ?? r.cells[1];
    const carried = tbFigure(f, r.label);
    expect(r.given === true, `${label}: given flag of ${r.label}`).toBe(carried !== undefined && carried === value);
    if (r.given !== true) expect(q.labels, `${label}: ${r.label} offered`).toContain(r.label);
  }
  const total = q.answer.filter((r) => r.subtotal);
  expect(total).toHaveLength(1);
  const sumL = body.reduce((s, r) => s + (r.cells[0] ?? 0), 0);
  const sumR = body.reduce((s, r) => s + (r.cells[1] ?? 0), 0);
  expect(round(sumL), `${label}: sides agree`).toBe(round(sumR));
  expect(total[0]?.cells, `${label}: total row`).toEqual([round(sumL), round(sumR)]);
  for (const r of q.answer) for (const c of r.cells) if (c !== null) expect(c > 0 && Number.isInteger(c), `${label}: ${r.label} whole and positive`).toBe(true);
}

/** Every named slip on a format row applies to this case and points at the row it names. */
function checkFormatErrors(q: FormatQuestion, f: Facts, s: Solved, label: string) {
  const rules: [RegExp, boolean, string][] = [
    [/^Left the goods withdrawn in purchases/, f.withdrawn !== undefined, 'To Purchases less Returns'],
    [/^Left the free samples in purchases/, f.samples !== undefined, 'To Purchases less Returns'],
    [/^Left the goods lost by fire out of/, f.fire !== undefined, 'By Goods Lost by Fire'],
    [/^Left out the outstanding wages/, f.out?.head === 'Wages', 'To Wages'],
    [/^Valued the closing stock at the higher figure/, f.csOther !== undefined, 'By Closing Stock'],
    [/^Did not deduct the sales returns/, true, 'By Sales less Returns'],
    [/^Charged a selling expense/, true, 'To Gross Profit c/d'],
    [/^Charged the new provision in full without taking off the old/, s.oldProv > 0, 'To Bad Debts and Provision'],
    [/^Worked out the provision before writing off/, true, 'To Bad Debts and Provision'],
    [/^Left out the outstanding (salaries|rent)/, f.out !== undefined && f.out.head !== 'Wages', `To ${f.out?.head ?? ''}`],
    [/^Added the prepaid insurance instead/, f.prepaid !== undefined, 'To Insurance'],
    [/^Left out the commission still to be received/, f.accrued !== undefined, 'By Commission Received'],
    [/^Did not deduct the rent received in advance/, f.advance !== undefined, 'By Rent Received'],
    [/^Did not add the free samples to advertisement/, f.samples !== undefined, 'To Advertisement'],
    [/^Charged the whole cost of the goods lost/, (f.fire?.claim ?? 0) > 0, 'To Loss by Fire'],
    [/^Charged a full year of depreciation/, f.dep.some((d) => d.add), `To Depreciation on ${f.dep.find((d) => d.add)?.head ?? ''}`],
    [/^Credited the interest on capital as an income/, f.ioc !== undefined, 'To Interest on Capital'],
    [/^Did not deduct the goods withdrawn from the capital/, f.withdrawn !== undefined, 'Capital'],
    [/^Did not deduct the provision for doubtful debts from the debtors/, true, 'Sundry Debtors less Provision'],
    [/^Did not deduct the drawings from the capital/, true, 'Capital'],
    [/^Did not show the outstanding \w+ as a liability/, f.out !== undefined, `Outstanding ${f.out?.head ?? ''}`],
    [/^Did not show the prepaid insurance as an asset/, f.prepaid !== undefined, 'Prepaid Insurance'],
    [/^Did not show the insurance claim as an asset/, (f.fire?.claim ?? 0) > 0, 'Insurance Claim Receivable'],
    [/^Left the closing stock out of the Balance Sheet/, true, 'Closing Stock'],
  ];
  expect(q.errors.filter((e) => e.key === true), `${label}: one key`).toHaveLength(1);
  for (const e of q.errors) {
    const rule = rules.find(([re]) => re.test(e.mistake));
    expect(rule, `${label}: unexpected mistake '${e.mistake}'`).toBeDefined();
    expect(rule?.[1], `${label}: '${e.mistake}' does not apply`).toBe(true);
    expect(e.value, `${label}: '${e.mistake}'`).toBe(rule?.[2]);
    expect(q.answer.some((r) => r.label === e.value && r.given !== true), `${label}: '${e.mistake}' on a scored row`).toBe(true);
  }
}

/** Conventions the case figures depend on are printed. */
function checkCaseConventions(conventions: string[], f: Facts, parts: { trading?: boolean; pl?: boolean; bs?: boolean }, label: string) {
  const has = (re: RegExp) => conventions.some((c) => re.test(c));
  expect(has(/financial year ends on 31 March/), label).toBe(true);
  if (parts.trading) {
    expect(has(/purchases in one row after deducting purchases returns/), `${label}: net rows`).toBe(true);
    expect(has(/lower of cost and net realisable value/), `${label}: stock rule`).toBe(true);
  }
  if (f.fire && (parts.trading || parts.pl)) expect(has(/goods lost by fire at cost/), `${label}: fire`).toBe(true);
  if (parts.pl) {
    expect(has(/bad debts .* in one row/), `${label}: bad debts row`).toBe(true);
    expect(has(/full year on the balances/), `${label}: full year`).toBe(true);
  }
  if (f.premium && (parts.pl || parts.bs)) expect(has(/Insurance is spread evenly/), `${label}: insurance spread`).toBe(true);
  if (parts.bs) expect(has(/after its depreciation, sundry debtors after the further bad debts/), `${label}: net assets`).toBe(true);
  if (f.ioc !== undefined && (parts.pl || parts.bs)) expect(has(/capital at the start of the year/), `${label}: opening capital`).toBe(true);
}

/** House rules on the case figures: depreciation 5% to 20%, a stated prepaid part not more than half the insurance. */
function checkBelievable(f: Facts, label: string) {
  for (const d of f.dep) {
    expect(d.rate, `${label}: rate on ${d.head}`).toBeGreaterThanOrEqual(5);
    expect(d.rate, `${label}: rate on ${d.head}`).toBeLessThanOrEqual(20);
  }
  if (f.prepaid !== undefined && f.premium === undefined && f.tb.has('Insurance')) expect(2 * f.prepaid, `${label}: prepaid size`).toBeLessThanOrEqual(f.tb.get('Insurance')?.n ?? 0);
}

/** Branch names of a case. */
function caseBranches(f: Facts, s: Solved): string[] {
  const b: string[] = [];
  if (f.csOther !== undefined) b.push(f.csCostLower ? 'nrv:cost lower' : 'nrv:nrv lower');
  if (f.out) b.push(`out:${f.out.head}`);
  if (f.premium) b.push('prepaid:premium');
  else if (f.prepaid !== undefined) b.push('prepaid:figure');
  if (f.accrued !== undefined) b.push('accrued');
  if (f.advance !== undefined) b.push('advance');
  if (f.dep.some((d) => d.add)) b.push('addition');
  if (f.ioc !== undefined) b.push('ioc');
  if (f.iod !== undefined) b.push('iod');
  if (f.withdrawn !== undefined) b.push('withdrawn');
  if (f.samples !== undefined) b.push('samples');
  if (f.fire) b.push(f.fire.claim > 0 ? 'fire:insured' : 'fire:uninsured');
  if (f.loan) b.push('loan');
  if (f.tb.has('Sundry Debtors')) {
    b.push(s.oldProv > 0 ? 'oldProvision' : 'noOldProvision');
    if (s.oldProv > 0) b.push(s.newProv > s.oldProv ? 'provision:raised' : 'provision:lowered');
  }
  return b;
}

// ---------------------------------------------------------------- tests

describe('A11 probe: single-idea numerics', () => {
  it('gross profit and cost of goods sold', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A11.gross-profit', seed);
      const v = (l: string) => tv(q, l);
      const cogs = v('Opening stock') + v('Purchases') - v('Purchases returns') + v('Wages') + v('Carriage inwards') - v('Closing stock');
      const gp = v('Sales') - v('Sales returns') - cogs;
      expect(q.answer, `gp ${seed}`).toBe(gp);
      checkSlips(q, [
        [/^Charged carriage outwards/, gp - v('Carriage outwards')],
        [/^Left out the closing stock/, gp - v('Closing stock')],
        [/^Ignored both kinds of returns/, gp + v('Sales returns') - v('Purchases returns')],
        [/^Added the closing stock/, gp - 2 * v('Closing stock')],
      ], `gp ${seed}`);
      expect(q.errors.find((e) => e.key)?.mistake).toMatch(/carriage outwards/);

      const c = build<NumericQuestion>('A11.cost-of-goods-sold', seed);
      const w = (l: string) => tv(c, l);
      const cg = w('Opening stock') + w('Purchases') - w('Purchases returns') + w('Wages') + w('Carriage inwards') - w('Closing stock');
      expect(c.answer, `cogs ${seed}`).toBe(cg);
      checkSlips(c, [
        [/^Included office salaries/, cg + w('Office salaries')],
        [/^Did not deduct the closing stock/, cg + w('Closing stock')],
        [/^Did not deduct the purchases returns/, cg + w('Purchases returns')],
        [/^Left out the direct expenses/, cg - w('Wages') - w('Carriage inwards')],
      ], `cogs ${seed}`);
    }
  });

  it('net profit from the gross profit', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A11.net-profit-from-gross-profit', seed);
      const gp = num(/gross profit of .+ is (₹ [\d,]+)\. From/.exec(q.prompt.text)?.[1]);
      const adj = (re: RegExp) => num(rows(q, 1).find((r) => re.test(r[1] ?? ''))?.[1]);
      const out = adj(/^Salaries outstanding/);
      const pre = adj(/^Insurance prepaid/);
      const acc = adj(/^Commission earned but not received/);
      const v = (l: string) => tv(q, l);
      const np = gp + v('Commission received') + acc - (v('Salaries') + out) - v('Rent') - (v('Insurance') - pre) - v('General expenses');
      expect(q.answer, `seed ${seed}`).toBe(np);
      checkSlips(q, [
        [/^Left out the outstanding salaries/, np + out],
        [/^Added the prepaid insurance/, np - 2 * pre],
        [/^Deducted the commission still to be received/, np - 2 * acc],
        [/^Ignored all three adjustments/, np + out - pre - acc],
      ], `seed ${seed}`);
    }
  });

  it('expense charged and income credited: every head, outstanding and prepaid, accrued and in advance', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A11.expense-charged', seed);
      const m = /^(\w+) paid by .+, as shown in the trial balance, is (₹ [\d,]+)\. (.+) What amount of (\w+) is charged in the (Trading Account|Profit and Loss Account)\?$/.exec(q.prompt.text);
      expect(m, q.prompt.text).not.toBeNull();
      const head = m?.[1] ?? '';
      const paid = num(m?.[2]);
      const out = /^\w+ of (₹ [\d,]+) for the year is still unpaid\.$/.exec(m?.[3] ?? '');
      const pre = /^(₹ [\d,]+) of the \w+ paid relates to the next year\.$/.exec(m?.[3] ?? '');
      expect(m?.[5]).toBe(head === 'Wages' ? 'Trading Account' : 'Profit and Loss Account');
      const x = num((out ?? pre)?.[1]);
      const want = out ? paid + x : paid - x;
      b.add(`${out ? 'out' : 'pre'}:${head}`);
      expect(q.answer, `seed ${seed}`).toBe(want);
      checkSlips(q, [
        [/^Deducted the outstanding amount/, paid - x],
        [/^Added the prepaid amount/, paid + x],
        [/^Used the trial balance figure/, paid],
        [/^Gave only the adjustment/, x],
      ], `expense ${seed}`);
      expect(q.errors.find((e) => e.key)?.mistake).toMatch(out ? /^Deducted the outstanding/ : /^Added the prepaid/);

      const i = build<NumericQuestion>('A11.income-credited', seed);
      const n = /^(.+) received by .+ during the year ended 31 March \d{4} is (₹ [\d,]+)\. (.+) What amount is credited to the Profit and Loss Account as (.+) for the year\?$/.exec(i.prompt.text);
      expect(n, i.prompt.text).not.toBeNull();
      const got = num(n?.[2]);
      const acc = /^A further (₹ [\d,]+) was earned during the year but has not been received\.$/.exec(n?.[3] ?? '');
      const adv = /^Of this, (₹ [\d,]+) relates to the next year\.$/.exec(n?.[3] ?? '');
      const y = num((acc ?? adv)?.[1]);
      b.add(`${acc ? 'acc' : 'adv'}:${n?.[1]}`);
      expect(i.answer, `income ${seed}`).toBe(acc ? got + y : got - y);
      checkSlips(i, [
        [/^Deducted the income still to be received/, got - y],
        [/^Added the income received in advance/, got + y],
        [/^Used the amount received/, got],
        [/^Gave only the adjustment/, y],
      ], `income ${seed}`);
    }
    seen(b, ['out:Rent', 'out:Salaries', 'out:Wages', 'pre:Insurance', 'pre:Rent', 'acc:Commission', 'acc:Interest on investments', 'adv:Rent', 'adv:Commission'], 'expense/income');
  });

  it('insurance charged by months, for every month of payment', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A11.insurance-charged-by-months', seed);
      const [total, premium, date] = rows(q)[0] ?? [];
      const idx = monthIdx(date ?? '');
      const used = monthsToMarch(idx);
      b.add(String(idx));
      const charged = num(total) - num(premium) + (num(premium) * used) / 12;
      expect(q.answer, `seed ${seed}`).toBe(charged);
      expect(q.prompt.text).toContain(`paid on ${date} for one year`);
      expect(q.conventions).toContain('Insurance is spread evenly over the months it covers.');
      checkSlips(q, [
        [/^Took the months after 31 March/, num(total) - num(premium) + (num(premium) * (12 - used)) / 12],
        [/^Charged the whole trial balance figure/, num(total)],
        [/^Left out the other policies/, (num(premium) * used) / 12],
      ], `seed ${seed}`);
    }
    seen(b, ['3', '4', '5', '7', '8', '9', '10', '11'], 'insurance months');
  });

  it('bad debts and the provision: the charge and the debtors shown, provision raised and lowered', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      for (const id of ['A11.bad-debts-and-provision-charge', 'A11.debtors-in-balance-sheet']) {
        const q = build<NumericQuestion>(id, seed);
        const [debtors, bad, old, further, rate] = (rows(q)[0] ?? []).map(num) as [number, number, number, number, number];
        expect(rows(q)[0]?.[4]).toBe(`${rate}% of the remaining debtors`);
        const remaining = debtors - further;
        const wanted = (remaining * rate) / 100;
        b.add(`${id}:${wanted > old ? 'raised' : 'lowered'}`);
        if (id === 'A11.bad-debts-and-provision-charge') {
          const charge = bad + further + wanted - old;
          expect(q.answer, `${id} ${seed}`).toBe(charge);
          checkSlips(q, [
            [/^Ignored the old provision/, charge + old],
            [/^Worked out the provision before writing off/, bad + further + (debtors * rate) / 100 - old],
            [/^Worked out the provision on the remaining debtors but did not charge the further bad debts/, bad + wanted - old],
            [/^Added the old provision instead/, bad + further + wanted + old],
          ], `${id} ${seed}`);
        } else {
          const shown = remaining - wanted;
          expect(q.answer, `${id} ${seed}`).toBe(shown);
          checkSlips(q, [
            [/^Deducted the old provision instead of the new one/, remaining - old],
            [/^Did not deduct the provision/, remaining],
            [/^Did not write off the further bad debts/, debtors - (debtors * rate) / 100],
            [/^Deducted the bad debts in the trial balance again/, shown - bad],
          ], `${id} ${seed}`);
        }
      }
    }
    seen(b, ['A11.bad-debts-and-provision-charge:raised', 'A11.bad-debts-and-provision-charge:lowered', 'A11.debtors-in-balance-sheet:raised', 'A11.debtors-in-balance-sheet:lowered'], 'provision');
  });

  it('interest on capital with further capital, abnormal loss, closing capital', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A11.interest-on-capital', seed);
      const [cap, extra, date, rate] = rows(q)[0] ?? [];
      const idx = monthIdx(date ?? '');
      const months = monthsToMarch(idx);
      b.add(`ioc:${months}`);
      const r = num(rate);
      // Month by month: the opening capital all year, the further capital from its month.
      let ioc = 0;
      for (let i = 0; i < 12; i++) ioc += ((num(cap) + (i >= idx ? num(extra) : 0)) * r) / 1200;
      expect(q.answer, `ioc ${seed}`).toBeCloseTo(ioc, 6);
      expect(q.conventions.join(' ')).toMatch(/for the months it was in the business/);
      checkSlips(q, [
        [/^Allowed a full year on the further capital/, ((num(cap) + num(extra)) * r) / 100],
        [/^Left out the further capital/, (num(cap) * r) / 100],
        [/^Counted the months before the capital came in/, (num(cap) * r) / 100 + (num(extra) * r * (12 - months)) / 1200],
      ], `ioc ${seed}`);

      const a = build<NumericQuestion>('A11.abnormal-loss-charged', seed);
      const [cost, price, claim] = (rows(a)[0] ?? []).map(num) as [number, number, number];
      b.add(`loss:${/a fire/.test(a.prompt.text) ? 'fire' : /a flood/.test(a.prompt.text) ? 'flood' : /a theft/.test(a.prompt.text) ? 'theft' : '?'}`);
      expect(a.answer, `loss ${seed}`).toBe(cost - claim);
      expect(price).toBeGreaterThan(cost);
      checkSlips(a, [
        [/^Charged the whole cost/, cost],
        [/^Used the selling price/, price - claim],
        [/^Gave the claim instead/, claim],
      ], `loss ${seed}`);

      const c = build<NumericQuestion>('A11.closing-capital', seed);
      const v = (l: string) => tv(c, l);
      const iocC = (v('Capital on 1 April') * v('Interest on capital')) / 100;
      const closing = v('Capital on 1 April') + iocC + v('Net profit for the year') - v('Cash drawings') - v('Goods taken for personal use, at cost') - v('Interest on drawings');
      expect(c.answer, `capital ${seed}`).toBe(closing);
      checkSlips(c, [
        [/^Did not deduct the goods taken/, closing + v('Goods taken for personal use, at cost')],
        [/^Left out the interest on capital/, closing - iocC],
        [/^Added the interest on drawings/, closing + 2 * v('Interest on drawings')],
        [/^Did not deduct the cash drawings/, closing + v('Cash drawings')],
      ], `capital ${seed}`);
    }
    seen(b, ['ioc:2', 'ioc:3', 'ioc:4', 'ioc:5', 'ioc:7', 'ioc:8', 'ioc:9', 'ioc:10', 'loss:fire', 'loss:flood', 'loss:theft'], 'ioc/loss');
  });

  it('capital missing from a trial balance, sides decided here', () => {
    const DEBIT = new Set(['Drawings', 'Furniture', 'Machinery', 'Opening stock', 'Purchases', 'Sales returns', 'Wages', 'Salaries', 'Rent', 'Bad debts', 'Sundry debtors', 'Cash at bank']);
    const CREDIT = new Set(['Sales', 'Purchases returns', 'Sundry creditors', 'Provision for doubtful debts', 'Discount received']);
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A11.capital-missing-from-trial-balance', seed);
      let dr = 0;
      let cr = 0;
      for (const [name = '', cell] of rows(q)) {
        expect(DEBIT.has(name) || CREDIT.has(name), name).toBe(true);
        if (DEBIT.has(name)) dr += num(cell);
        else cr += num(cell);
      }
      const capital = dr - cr;
      const cs = num(/Closing stock, valued at (₹ [\d,]+), has not yet been brought into the books/.exec(q.prompt.text)?.[1]);
      expect(q.answer, `seed ${seed}`).toBe(capital);
      checkSlips(q, [
        [/^Put the closing stock in the trial balance/, capital + cs],
        [/^Treated drawings as a credit/, capital - 2 * tv(q, 'Drawings')],
        [/^Treated the provision for doubtful debts as a debit/, capital + 2 * tv(q, 'Provision for doubtful debts')],
        [/^Treated sales returns as a credit/, capital - 2 * tv(q, 'Sales returns')],
      ], `seed ${seed}`);
    }
  });
});

describe('A11 probe: entries', () => {
  it('outstanding, prepaid, accrued and advance items', () => {
    const b = new Set<string>();
    const HEADS: [RegExp, string][] = [
      [/salaries of the sales staff for March/, 'Salaries'],
      [/wages of the godown workers for March/, 'Wages'],
      [/rent of the shop for March/, 'Rent'],
      [/the electricity bill for March/, 'Electricity Charges'],
    ];
    for (const seed of SEEDS) {
      const q = build<EntryQuestion>('A11.entry-outstanding-expense', seed);
      const head = HEADS.find(([re]) => re.test(q.prompt.text))?.[1] ?? '?';
      const [x = NaN] = rupeesIn(q.prompt.text);
      b.add(`out:${head}`);
      b.add(`outText:${/has not yet paid/.test(q.prompt.text) ? 1 : /finds that/.test(q.prompt.text) ? 2 : /Pass the adjusting entry in the books/.test(q.prompt.text) ? 3 : 0}`);
      checkEntry(q, [L(`${head} A/c`, 'dr', x), L(`Outstanding ${head} A/c`, 'cr', x)], [
        [/^Reversed/, [L(`Outstanding ${head} A/c`, 'dr', x), L(`${head} A/c`, 'cr', x)]],
        [/^Credited Cash A\/c/, [L(`${head} A/c`, 'dr', x), L('Cash A/c', 'cr', x)]],
        [/^Treated the unpaid expense as paid in advance/, [L(`Prepaid ${head} A/c`, 'dr', x), L(`${head} A/c`, 'cr', x)]],
      ], `outstanding ${seed}`);

      const p = build<EntryQuestion>('A11.entry-prepaid-expense', seed);
      const m = /^On (1 \w+ \d{4}), .+ paid (a fire insurance premium|rent) of (₹ [\d,]+) /.exec(p.prompt.text);
      const ph = m?.[2] === 'rent' ? 'Rent' : 'Insurance';
      const idx = monthIdx(m?.[1] ?? '');
      const premium = num(m?.[3]);
      const prepaid = (premium * (12 - monthsToMarch(idx))) / 12;
      b.add(`pre:${ph}`);
      b.add(`preMonth:${idx}`);
      expect(p.conventions.join(' ')).toMatch(/debited in full to the expense account/);
      checkEntry(p, [L(`Prepaid ${ph} A/c`, 'dr', prepaid), L(`${ph} A/c`, 'cr', prepaid)], [
        [/^Took the months already used/, [L(`Prepaid ${ph} A/c`, 'dr', premium - prepaid), L(`${ph} A/c`, 'cr', premium - prepaid)]],
        [/^Reversed/, [L(`${ph} A/c`, 'dr', prepaid), L(`Prepaid ${ph} A/c`, 'cr', prepaid)]],
        [/^Treated the whole payment as prepaid/, [L(`Prepaid ${ph} A/c`, 'dr', premium), L(`${ph} A/c`, 'cr', premium)]],
      ], `prepaid ${seed}`);

      const i = build<EntryQuestion>('A11.entry-accrued-or-advance-income', seed);
      const [y = NaN] = rupeesIn(i.prompt.text);
      const acc = /^(Commission|Interest on Investments) of ₹ [\d,]+ earned by .+ has not yet been received\./.exec(i.prompt.text);
      const adv = /^(Rent|Commission) received by .+ includes ₹ [\d,]+ that relates to the next year\./.exec(i.prompt.text);
      if (acc) {
        const asset = acc[1] === 'Commission' ? 'Accrued Commission A/c' : 'Accrued Interest A/c';
        const income = acc[1] === 'Commission' ? 'Commission Received A/c' : 'Interest on Investments A/c';
        b.add(`acc:${acc[1]}`);
        checkEntry(i, [L(asset, 'dr', y), L(income, 'cr', y)], [
          [/^Reversed/, [L(income, 'dr', y), L(asset, 'cr', y)]],
          [/^Debited Cash A\/c/, [L('Cash A/c', 'dr', y), L(income, 'cr', y)]],
          [/^Credited Profit and Loss A\/c directly/, [L(asset, 'dr', y), L('Profit and Loss A/c', 'cr', y)]],
        ], `income ${seed}`);
      } else {
        expect(adv, i.prompt.text).not.toBeNull();
        const w = adv?.[1] ?? '';
        b.add(`adv:${w}`);
        checkEntry(i, [L(`${w} Received A/c`, 'dr', y), L(`${w} Received in Advance A/c`, 'cr', y)], [
          [/^Reversed/, [L(`${w} Received in Advance A/c`, 'dr', y), L(`${w} Received A/c`, 'cr', y)]],
          [/^Treated the advance as income still to be received/, [L(`Accrued ${w} A/c`, 'dr', y), L(`${w} Received A/c`, 'cr', y)]],
          [/^Credited Cash A\/c as if the money had been refunded/, [L(`${w} Received A/c`, 'dr', y), L('Cash A/c', 'cr', y)]],
        ], `income ${seed}`);
      }
    }
    seen(b, ['out:Salaries', 'out:Wages', 'out:Rent', 'out:Electricity Charges', 'outText:1', 'outText:2', 'outText:3', 'pre:Insurance', 'pre:Rent', 'preMonth:11', 'preMonth:3', 'acc:Commission', 'acc:Interest on Investments', 'adv:Rent', 'adv:Commission'], 'entries c4');
  });

  it('goods withdrawn and samples, abnormal loss, interest, provision and closing entries', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const g = build<EntryQuestion>('A11.entry-goods-withdrawn-or-samples', seed);
      const [cost = NaN, price = NaN] = rupeesIn(g.prompt.text);
      const samples = /as free samples/.test(g.prompt.text);
      expect(samples || /for personal use/.test(g.prompt.text)).toBe(true);
      const debit = samples ? 'Advertisement A/c' : 'Drawings A/c';
      b.add(samples ? 'samples' : 'withdrawn');
      expect(price).toBeGreaterThan(cost);
      checkEntry(g, [L(debit, 'dr', cost), L('Purchases A/c', 'cr', cost)], [
        [/^Credited Sales A\/c at the selling price/, [L(debit, 'dr', price), L('Sales A/c', 'cr', price)]],
        [/^Recorded the goods at the selling price/, [L(debit, 'dr', price), L('Purchases A/c', 'cr', price)]],
        [/^Reversed/, [L('Purchases A/c', 'dr', cost), L(debit, 'cr', cost)]],
        [/^Debited Drawings A\/c/, [L('Drawings A/c', 'dr', cost), L('Purchases A/c', 'cr', cost)]],
      ], `goods ${seed}`);
      if (!samples) expect(g.errors.some((e) => /^Debited Drawings/.test(e.mistake))).toBe(false);

      const a = build<EntryQuestion>('A11.entry-abnormal-loss-claim', seed);
      const [c = NaN, claim = NaN] = rupeesIn(a.prompt.text);
      b.add(/^A fire in the godown/.test(a.prompt.text) ? 'fireText:1' : /^A stock of .+ was destroyed by fire/.test(a.prompt.text) ? 'fireText:2' : 'fireText:?');
      expect(a.conventions.join(' ')).toMatch(/already been recorded by debiting Loss by Fire A\/c and crediting Trading A\/c/);
      const claimAc = 'Insurance Claim Receivable A/c';
      checkEntry(a, [L(claimAc, 'dr', claim), L('Profit and Loss A/c', 'dr', c - claim), L('Loss by Fire A/c', 'cr', c)], [
        [/^Wrote off the whole cost/, [L('Profit and Loss A/c', 'dr', c), L('Loss by Fire A/c', 'cr', c)]],
        [/^Debited Cash A\/c for the claim/, [L('Cash A/c', 'dr', claim), L('Profit and Loss A/c', 'dr', c - claim), L('Loss by Fire A/c', 'cr', c)]],
        [/^Charged the loss to the Trading Account/, [L(claimAc, 'dr', claim), L('Trading A/c', 'dr', c - claim), L('Loss by Fire A/c', 'cr', c)]],
      ], `fire ${seed}`);

      const i = build<EntryQuestion>('A11.entry-interest-on-capital-or-drawings', seed);
      if (/Interest on capital is to be allowed/.test(i.prompt.text)) {
        const [cap, rate] = (rows(i)[0] ?? []).map(num) as [number, number];
        const x = (cap * rate) / 100;
        b.add('interest:capital');
        checkEntry(i, [L('Interest on Capital A/c', 'dr', x), L('Capital A/c', 'cr', x)], [
          [/^Reversed/, [L('Capital A/c', 'dr', x), L('Interest on Capital A/c', 'cr', x)]],
          [/^Credited Cash A\/c/, [L('Interest on Capital A/c', 'dr', x), L('Cash A/c', 'cr', x)]],
          [/^Credited Drawings A\/c/, [L('Interest on Capital A/c', 'dr', x), L('Drawings A/c', 'cr', x)]],
        ], `ioc ${seed}`);
      } else {
        const [x = NaN] = rupeesIn(i.prompt.text);
        b.add('interest:drawings');
        checkEntry(i, [L('Drawings A/c', 'dr', x), L('Interest on Drawings A/c', 'cr', x)], [
          [/^Reversed/, [L('Interest on Drawings A/c', 'dr', x), L('Drawings A/c', 'cr', x)]],
          [/^Debited Cash A\/c/, [L('Cash A/c', 'dr', x), L('Interest on Drawings A/c', 'cr', x)]],
          [/^Credited Capital A\/c/, [L('Drawings A/c', 'dr', x), L('Capital A/c', 'cr', x)]],
        ], `iod ${seed}`);
      }

      const p = build<EntryQuestion>('A11.entry-provision-for-doubtful-debts', seed);
      const [debtors, further, old, rate] = (rows(p)[0] ?? []).map(num) as [number, number, number, number];
      const wanted = ((debtors - further) * rate) / 100;
      const raise = wanted > old;
      const ch = Math.abs(wanted - old);
      const onAll = (debtors * rate) / 100 - old;
      const PDD = 'Provision for Doubtful Debts A/c';
      const PL = 'Profit and Loss A/c';
      b.add(raise ? 'provision:raised' : 'provision:written back');
      expect(p.working.map((w) => w.text).join(' ')).not.toMatch(/-₹/);
      checkEntry(p, raise ? [L(PL, 'dr', ch), L(PDD, 'cr', ch)] : [L(PDD, 'dr', ch), L(PL, 'cr', ch)], [
        [/^Charged the whole new provision/, [L(PL, 'dr', wanted), L(PDD, 'cr', wanted)]],
        [/^Wrote back the whole old provision/, [L(PDD, 'dr', old), L(PL, 'cr', old)]],
        [/^Worked out the provision on the debtors before the further bad debts/, onAll > 0 ? [L(PL, 'dr', onAll), L(PDD, 'cr', onAll)] : [L(PDD, 'dr', -onAll), L(PL, 'cr', -onAll)]],
        [/^Adjusted the debtors account instead/, raise ? [L(PL, 'dr', ch), L('Sundry Debtors A/c', 'cr', ch)] : [L('Sundry Debtors A/c', 'dr', ch), L(PL, 'cr', ch)]],
      ], `provision ${seed}`);
      expect(p.errors.find((e) => e.key)?.mistake).toMatch(raise ? /^Charged the whole new provision/ : /^Wrote back the whole old provision/);

      const e = build<EntryQuestion>('A11.entry-closing', seed);
      const [x = NaN] = rupeesIn(e.prompt.text);
      const s = e.prompt.text;
      if (/^Closing stock of/.test(s)) {
        b.add('closing:stock');
        expect(e.conventions.join(' '), 'method of bringing in stock is stated').toMatch(/through the Trading Account; purchases are not adjusted/);
        checkEntry(e, [L('Closing Stock A/c', 'dr', x), L('Trading A/c', 'cr', x)], [
          [/^Reversed/, [L('Trading A/c', 'dr', x), L('Closing Stock A/c', 'cr', x)]],
          [/^Credited Purchases A\/c/, [L('Closing Stock A/c', 'dr', x), L('Purchases A/c', 'cr', x)]],
        ], `closing ${seed}`);
      } else if (/net profit of/.test(s)) {
        b.add('closing:profit');
        checkEntry(e, [L(PL, 'dr', x), L('Capital A/c', 'cr', x)], [
          [/^Reversed/, [L('Capital A/c', 'dr', x), L(PL, 'cr', x)]],
          [/^Credited Drawings A\/c/, [L(PL, 'dr', x), L('Drawings A/c', 'cr', x)]],
        ], `closing ${seed}`);
      } else if (/net loss of/.test(s)) {
        b.add('closing:loss');
        checkEntry(e, [L('Capital A/c', 'dr', x), L(PL, 'cr', x)], [
          [/^Reversed/, [L(PL, 'dr', x), L('Capital A/c', 'cr', x)]],
          [/^Debited Drawings A\/c/, [L('Drawings A/c', 'dr', x), L(PL, 'cr', x)]],
        ], `closing ${seed}`);
      } else {
        expect(s).toMatch(/^Drawings of/);
        b.add('closing:drawings');
        checkEntry(e, [L('Capital A/c', 'dr', x), L('Drawings A/c', 'cr', x)], [
          [/^Reversed/, [L('Drawings A/c', 'dr', x), L('Capital A/c', 'cr', x)]],
          [/^Debited Profit and Loss A\/c/, [L(PL, 'dr', x), L('Drawings A/c', 'cr', x)]],
        ], `closing ${seed}`);
      }
    }
    seen(b, ['samples', 'withdrawn', 'fireText:1', 'fireText:2', 'interest:capital', 'interest:drawings', 'provision:raised', 'provision:written back', 'closing:stock', 'closing:profit', 'closing:loss', 'closing:drawings'], 'entries');
  });

  it('a set of closing entries from the balances', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('A11.set-closing-entries', seed);
      const v = (l: string) => tv(q, l);
      const os = v('Opening Stock');
      const p = v('Purchases');
      const w = v('Wages');
      const ci = v('Carriage Inwards');
      const sales = v('Sales');
      const cs = v('Closing Stock (valued on the last day)');
      const gp = sales + cs - os - p - w - ci;
      const np = gp + v('Commission Received') - v('Salaries') - v('Rent');
      const PL = 'Profit and Loss A/c';
      const T = 'Trading A/c';
      const want: EntryLine[][] = [
        [L(T, 'dr', os + p + w + ci), L('Opening Stock A/c', 'cr', os), L('Purchases A/c', 'cr', p), L('Wages A/c', 'cr', w), L('Carriage Inwards A/c', 'cr', ci)],
        [L('Sales A/c', 'dr', sales), L(T, 'cr', sales)],
        [L('Closing Stock A/c', 'dr', cs), L(T, 'cr', cs)],
        [L(T, 'dr', gp), L(PL, 'cr', gp)],
        [L(PL, 'dr', v('Salaries') + v('Rent')), L('Salaries A/c', 'cr', v('Salaries')), L('Rent A/c', 'cr', v('Rent'))],
        [L('Commission Received A/c', 'dr', v('Commission Received')), L(PL, 'cr', v('Commission Received'))],
        [L(PL, 'dr', np), L('Capital A/c', 'cr', np)],
        [L('Capital A/c', 'dr', v('Drawings')), L('Drawings A/c', 'cr', v('Drawings'))],
      ];
      expect(q.items).toHaveLength(8);
      expect(q.marks).toBe(8);
      q.items.forEach((item, i) => {
        const e = item as EntryQuestion;
        const flip = (ls: EntryLine[]) => ls.map((l) => ({ ...l, side: l.side === 'dr' ? ('cr' as const) : ('dr' as const) }));
        const ans = want[i] ?? [];
        checkEntry(e, ans, [
          [/^Reversed/, flip(ans)],
          [/^Left carriage inwards out/, [L(T, 'dr', os + p + w), L('Opening Stock A/c', 'cr', os), L('Purchases A/c', 'cr', p), L('Wages A/c', 'cr', w)]],
          [/^Transferred salaries and rent to the Trading Account/, [L(T, 'dr', v('Salaries') + v('Rent')), L('Salaries A/c', 'cr', v('Salaries')), L('Rent A/c', 'cr', v('Rent'))]],
          [/^Transferred the net profit to Drawings/, [L(PL, 'dr', np), L('Drawings A/c', 'cr', np)]],
        ], `set ${seed} item ${i + 1}`);
      });
    }
  });
});

describe('A11 probe: final accounts cases worked here', () => {
  const FULL = ['nrv:cost lower', 'nrv:nrv lower', 'out:Wages', 'out:Salaries', 'out:Rent', 'prepaid:figure', 'prepaid:premium', 'accrued', 'advance', 'addition', 'ioc', 'iod', 'withdrawn', 'samples', 'fire:insured', 'fire:uninsured', 'loan', 'oldProvision', 'noOldProvision', 'provision:raised', 'provision:lowered'];
  const CORE = ['out:Wages', 'out:Salaries', 'out:Rent', 'prepaid:figure', 'accrued', 'advance', 'ioc', 'withdrawn', 'oldProvision', 'noOldProvision', 'provision:raised', 'provision:lowered'];
  const TRADING = ['nrv:cost lower', 'nrv:nrv lower', 'out:Wages', 'withdrawn', 'samples', 'fire:insured', 'fire:uninsured'];
  const PL = ['out:Salaries', 'out:Rent', 'prepaid:figure', 'prepaid:premium', 'accrued', 'advance', 'ioc', 'iod', 'loan', 'addition', 'oldProvision', 'noOldProvision', 'provision:raised', 'provision:lowered'];
  const BS = ['out:Salaries', 'out:Rent', 'prepaid:figure', 'prepaid:premium', 'accrued', 'advance', 'ioc', 'iod', 'withdrawn', 'fire:insured', 'fire:uninsured', 'loan', 'addition', 'oldProvision', 'noOldProvision', 'provision:raised', 'provision:lowered'];

  for (const [id, expected] of [['A11.set-final-accounts', FULL], ['A11.set-final-accounts-core', CORE]] as const) {
    it(`${id}: all three statements, linked and agreeing`, () => {
      const b = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<SetQuestion>(id, seed);
        const f = readCase(q.prompt.tables);
        const s = solve(f);
        caseBranches(f, s).forEach((x) => b.add(x));
        const label = `${id} ${seed}`;
        checkBelievable(f, label);
        checkCaseConventions(q.conventions, f, { trading: true, pl: true, bs: true }, label);
        const [t, p, bsq] = q.items as FormatQuestion[];
        if (!t || !p || !bsq) throw new Error(label);
        checkFormat(t, s.trading, f, `${label} trading`);
        checkFormat(p, s.pl, f, `${label} pl`);
        checkFormat(bsq, s.bs, f, `${label} bs`);
        checkFormatErrors(t, f, s, `${label} trading`);
        checkFormatErrors(p, f, s, `${label} pl`);
        checkFormatErrors(bsq, f, s, `${label} bs`);
        checkCaseConventions(t.conventions, f, { trading: true }, `${label} (a)`);
        checkCaseConventions(p.conventions, f, { pl: true }, `${label} (b)`);
        checkCaseConventions(bsq.conventions, f, { bs: true }, `${label} (c)`);
        expect(q.items.map((x) => x.marks)).toEqual(id === 'A11.set-final-accounts' ? [4, 5, 6] : [3, 4, 5]);
        expect(rows(q, 0).at(-1)?.[1], `${label}: trial balance agrees`).toBe(rows(q, 0).at(-1)?.[2]);
        const tbDr = rows(q, 0).filter((r) => r[0] !== 'Total').reduce((x, r) => x + (r[1] === '—' ? 0 : num(r[1])), 0);
        expect(num(rows(q, 0).at(-1)?.[1]), `${label}: trial balance total`).toBe(tbDr);
        // A believable year: a profit that covers the interest on capital and is not above the opening capital.
        expect(s.np, label).toBeGreaterThanOrEqual(s.ioc);
        expect(s.np, label).toBeLessThanOrEqual(f.tb.get('Capital')?.n ?? 0);
      }
      seen(b, expected, id);
    }, 60_000);
  }

  it('A11.format-trading: the Trading Account alone', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A11.format-trading', seed);
      const f = readCase(q.prompt.tables);
      const s = solve(f);
      caseBranches(f, s).forEach((x) => b.add(x));
      if (f.tb.has('Carriage Outwards')) b.add('carriage outwards printed');
      checkCaseConventions(q.conventions, f, { trading: true }, `trading ${seed}`);
      checkFormat(q, s.trading, f, `trading ${seed}`);
      checkFormatErrors(q, f, s, `trading ${seed}`);
    }
    seen(b, [...TRADING, 'carriage outwards printed'], 'A11.format-trading');
  });

  it('A11.format-profit-and-loss: from the gross profit printed', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A11.format-profit-and-loss', seed);
      const f = readCase(q.prompt.tables);
      expect(f.gpLine, `pl ${seed}: gross profit printed`).toBeDefined();
      const s = solve(f);
      caseBranches(f, s).forEach((x) => b.add(x));
      checkBelievable(f, `pl ${seed}`);
      checkCaseConventions(q.conventions, f, { pl: true }, `pl ${seed}`);
      checkFormat(q, s.pl, f, `pl ${seed}`);
      checkFormatErrors(q, f, s, `pl ${seed}`);
      expect(q.answer.find((r) => r.label === 'By Gross Profit b/d')?.given).toBe(true);
    }
    seen(b, PL, 'A11.format-profit-and-loss');
  });

  it('A11.format-balance-sheet: from the net profit printed', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A11.format-balance-sheet', seed);
      const f = readCase(q.prompt.tables);
      expect(f.npLine, `bs ${seed}: net profit printed`).toBeDefined();
      const s = solve(f);
      caseBranches(f, s).forEach((x) => b.add(x));
      checkBelievable(f, `bs ${seed}`);
      checkCaseConventions(q.conventions, f, { bs: true }, `bs ${seed}`);
      // The trading and P&L parts cannot be worked from an extract; only the Balance Sheet is compared.
      checkFormat(q, s.bs, f, `bs ${seed}`);
      checkFormatErrors(q, f, s, `bs ${seed}`);
    }
    seen(b, BS, 'A11.format-balance-sheet');
  });

  it('gross profit, net profit and Balance Sheet total of a case, with every slip', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const g = build<NumericQuestion>('A11.gross-profit-after-adjustments', seed);
      const fg = readCase(g.prompt.tables);
      const sg = solve(fg);
      caseBranches(fg, sg).forEach((x) => b.add(`gp:${x}`));
      checkCaseConventions(g.conventions, fg, { trading: true }, `gp ${seed}`);
      expect(g.answer, `gp ${seed}`).toBe(round(sg.gp));
      const tb = (l: string) => fg.tb.get(l)?.n ?? NaN;
      checkSlips(g, [
        [/^Did not deduct the sales returns/, sg.gp + tb('Sales Returns')],
        [/^Did not deduct the purchases returns/, sg.gp - tb('Purchases Returns')],
        [/^Did not take the goods withdrawn out of purchases/, sg.gp - (fg.withdrawn ?? NaN)],
        [/^Did not credit the goods lost by fire/, sg.gp - (fg.fire?.cost ?? NaN)],
        [/^Left out the outstanding wages/, sg.gp + (fg.out?.head === 'Wages' ? fg.out.n : NaN)],
        [/^Did not take the free samples out of purchases/, sg.gp - (fg.samples ?? NaN)],
        [/^Valued the closing stock at the higher figure/, sg.gp + (fg.csOther ?? NaN) - (fg.cs ?? NaN)],
        [/^Charged carriage outwards in the Trading Account/, sg.gp - tb('Carriage Outwards')],
        [/^Left out the closing stock/, sg.gp - (fg.cs ?? NaN)],
      ], `gp ${seed}`);

      for (const id of ['A11.net-profit-after-adjustments', 'A11.balance-sheet-total']) {
        const q = build<NumericQuestion>(id, seed);
        const f = readCase(q.prompt.tables);
        const s = solve(f);
        caseBranches(f, s).forEach((x) => b.add(`${id === 'A11.balance-sheet-total' ? 'bs' : 'np'}:${x}`));
        checkBelievable(f, `${id} ${seed}`);
        const lbl = `${id} ${seed}`;
        if (id === 'A11.net-profit-after-adjustments') {
          checkCaseConventions(q.conventions, f, { trading: true, pl: true }, lbl);
          expect(q.answer, lbl).toBe(round(s.np));
          const add = f.dep.find((d) => d.add);
          const d = add ? s.dep.get(add.head) : undefined;
          checkSlips(q, [
            [/^Charged the new provision in full without taking off the old/, s.np - s.oldProv],
            [/^Worked out the provision on the debtors before writing off/, s.np - ((f.further ?? 0) * (f.provRate ?? 0)) / 100],
            [/^Left out the outstanding (wages|salaries|rent)/, s.np + (f.out?.n ?? NaN)],
            [/^Added the prepaid insurance to the expense/, s.np - 2 * (f.prepaid ?? NaN)],
            [/^Left out the commission still to be received/, s.np - (f.accrued ?? NaN)],
            [/^Did not deduct the rent received in advance/, s.np + (f.advance ?? NaN)],
            [/^Charged the whole cost of the goods lost by fire/, s.np - (f.fire?.claim ?? NaN)],
            [/^Left out the interest on capital/, s.np + s.ioc],
            [/^Left out the interest on drawings/, s.np - (f.iod ?? NaN)],
            [/^Took the samples out of purchases but did not add them/, s.np + (f.samples ?? NaN)],
            [/^Charged only the loan interest already paid/, s.np + s.loanOut],
            [/^Charged a full year of depreciation on the item added/, s.np - ((d?.full ?? NaN) - (d?.part ?? NaN))],
            [/^Left out the closing stock/, s.np - (f.cs ?? NaN)],
          ], lbl);
        } else {
          checkCaseConventions(q.conventions, f, { trading: true, pl: true, bs: true }, lbl);
          expect(q.answer, lbl).toBe(round(s.total));
          const dep = [...s.dep.values()].reduce((x, v) => x + v.part, 0);
          checkSlips(q, [
            [/^Showed the fixed assets at the trial balance figures/, s.total + dep],
            [/^Did not deduct the provision for doubtful debts/, s.total + s.newProv],
            [/^Left the closing stock out/, s.total - (f.cs ?? NaN)],
            [/^Did not show the prepaid insurance/, s.total - (f.prepaid ?? NaN)],
            [/^Did not show the insurance claim/, s.total - (f.fire?.claim ?? NaN)],
            [/^Did not deduct the further bad debts/, s.total + (f.further ?? NaN)],
          ], lbl);
        }
      }
    }
    seen(b, [...TRADING.map((x) => `gp:${x}`), ...FULL.map((x) => `np:${x}`), ...FULL.map((x) => `bs:${x}`)], 'case numerics');
  }, 60_000);
});

describe('A11 probe: true or false, judged here', () => {
  function tfRun(id: string, judge: (s: string) => { branch: string; verdict: boolean } | undefined, expected: string[]) {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>(id, seed);
      const statement = q.prompt.text.split('\n\n')[1] ?? '';
      const j = judge(statement);
      expect(j, `${id} ${seed}: not understood: ${statement}`).toBeDefined();
      expect(q.answer, `${id} ${seed}: ${statement}`).toBe(j?.verdict);
      b.add(`${j?.branch}:${j?.verdict}`);
      expect(q.errors).toHaveLength(1);
      expect(q.errors[0]?.value).toBe(!q.answer);
      expect(q.errors[0]?.key).toBe(true);
      expect(q.marks).toBe(2);
      expect(q.reason.length).toBeGreaterThan(20);
    }
    seen(b, expected.flatMap((x) => [`${x}:true`, `${x}:false`]), id);
  }

  it('where adjustments go', () =>
    tfRun('A11.tf-adjustment-placement', (s) => {
      let m;
      if ((m = /outstanding salaries is shown as a current (liability|asset)\.$/.exec(s))) return { branch: 'outstanding', verdict: m[1] === 'liability' };
      if ((m = /this prepaid ₹ [\d,]+ is (deducted from|added to) insurance\.$/.exec(s))) return { branch: 'prepaid', verdict: m[1] === 'deducted from' };
      if ((m = /accrued commission is shown as a current (asset|liability)\.$/.exec(s))) return { branch: 'accrued', verdict: m[1] === 'asset' };
      if ((m = /This rent received in advance is (deducted from rent received in the Profit and Loss Account and shown as a current liability|kept in rent received for this year and shown as a current asset)\.$/.exec(s)))
        return { branch: 'advance', verdict: m[1]?.startsWith('deducted') === true };
      return undefined;
    }, ['outstanding', 'prepaid', 'accrued', 'advance']));

  it('direct or indirect', () =>
    tfRun('A11.tf-direct-or-indirect', (s) => {
      const m = /^(.+), ₹ [\d,]+ in the books of .+, is debited to the (Trading Account|Profit and Loss Account)\.$/.exec(s);
      if (!m) return undefined;
      const direct = /^(Carriage inwards|Wages of the workers who unload|Freight paid to bring goods|Customs duty paid on goods imported)/.test(m[1] ?? '');
      const indirect = /^(Carriage outwards|Salaries of the office|Advertisement|Rent of the sales office|Discount allowed)/.test(m[1] ?? '');
      if (direct === indirect) return undefined;
      return { branch: direct ? 'direct' : 'indirect', verdict: direct === (m[2] === 'Trading Account') };
    }, ['direct', 'indirect']));

  it('closing stock: outside the trial balance, inside it, and at the lower of cost and net realisable value', () =>
    tfRun('A11.tf-closing-stock', (s) => {
      if (/is given as an adjustment below the trial balance/.test(s)) return { branch: 'outside', verdict: /credit side of the Trading Account and also as a current asset/.test(s) };
      if (/purchases have already been reduced by the closing stock/.test(s)) return { branch: 'inside', verdict: /It is shown only as a current asset/.test(s) };
      const m = /cost (₹ [\d,]+) and could be sold for a net (₹ [\d,]+) after selling costs\. It is shown in the final accounts at (₹ [\d,]+)\.$/.exec(s);
      if (!m) return undefined;
      const [c, n, shown] = [num(m[1]), num(m[2]), num(m[3])];
      return { branch: c < n ? 'cost lower' : 'nrv lower', verdict: shown === Math.min(c, n) };
    }, ['outside', 'inside', 'cost lower', 'nrv lower']));

  it('provision or reserve', () =>
    tfRun('A11.tf-provision-or-reserve', (s) => {
      if (/Such a provision is a charge against profit, and must be made whether the year ends in a profit or a loss\.$/.test(s)) return { branch: 'p-charge', verdict: true };
      if (/Such a provision is an appropriation of profit/.test(s)) return { branch: 'p-charge', verdict: false };
      if (/Such a provision is shown in the Balance Sheet as a deduction from sundry debtors\.$/.test(s)) return { branch: 'p-shown', verdict: true };
      if (/Such a provision is shown on the liabilities side .* as a reserve of the proprietor\.$/.test(s)) return { branch: 'p-shown', verdict: false };
      if (/A general reserve is an appropriation of profit/.test(s)) return { branch: 'reserve', verdict: true };
      if (/A general reserve is a charge against profit/.test(s)) return { branch: 'reserve', verdict: false };
      return undefined;
    }, ['p-charge', 'p-shown', 'reserve']));

  it('goods withdrawn, samples and interest on capital', () =>
    tfRun('A11.tf-goods-withdrawn-and-samples', (s) => {
      let m;
      if ((m = /took goods costing (₹ [\d,]+) \(selling price (₹ [\d,]+)\) .* for personal use\. The goods are credited to (Purchases|Sales) at (₹ [\d,]+) and added to drawings\.$/.exec(s)))
        return { branch: 'withdrawn', verdict: m[3] === 'Purchases' && num(m[4]) === num(m[1]) };
      if ((m = /as free samples\. The ₹ [\d,]+ is deducted from purchases and added to (advertisement|the proprietor’s drawings)\.$/.exec(s))) return { branch: 'samples', verdict: m[1] === 'advertisement' };
      if ((m = /allows interest on capital at \d+% a year\. This interest is (debited to the Profit and Loss Account and credited to the proprietor’s capital|credited to the Profit and Loss Account as an income of the business)\.$/.exec(s)))
        return { branch: 'ioc', verdict: m[1]?.startsWith('debited') === true };
      return undefined;
    }, ['withdrawn', 'samples', 'ioc']));

  it('abnormal and normal loss', () =>
    tfRun('A11.tf-abnormal-loss', (s) => {
      let m;
      if ((m = /^Goods costing (₹ [\d,]+) were destroyed by fire at .+, and the insurer admitted a claim of (₹ [\d,]+)\. The amount charged to the Profit and Loss Account as the loss is (₹ [\d,]+)\.$/.exec(s)))
        return { branch: 'fire', verdict: num(m[3]) === num(m[1]) - num(m[2]) };
      if ((m = /This normal loss is (absorbed in the cost of the remaining goods and not shown separately|credited to the Trading Account and debited to the Profit and Loss Account as an abnormal loss)\.$/.exec(s)))
        return { branch: 'normal', verdict: m[1]?.startsWith('absorbed') === true };
      return undefined;
    }, ['fire', 'normal']));
});

describe('A11 probe: multiple choice, answered here', () => {
  const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
  const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text ?? '';
  function wellFormed(q: McqQuestion, label: string) {
    expect(new Set(q.options.map((o) => o.text)).size, label).toBe(4);
    expect(q.errors.filter((e) => e.key === true), label).toHaveLength(1);
    expect(q.errors.map((e) => e.value).sort(), label).toEqual(q.options.map((o) => o.id).filter((i) => i !== q.answer).sort());
    for (const e of q.errors as CommonError<string>[]) expect(e.why.length, label).toBeGreaterThan(10);
  }

  it('the two effects of each adjustment', () => {
    const RIGHT: [RegExp, string, string][] = [
      [/^Wages of ₹ [\d,]+ for March are unpaid/, 'outstanding wages', 'Added to wages in the Trading Account, and shown as a current liability'],
      [/^₹ [\d,]+ of the insurance paid by .+ covers the next year/, 'prepaid insurance', 'Deducted from insurance in the Profit and Loss Account, and shown as a current asset'],
      [/^Commission of ₹ [\d,]+ earned by .+ this year has not been received/, 'accrued commission', 'Added to commission received in the Profit and Loss Account, and shown as a current asset'],
      [/is to charge depreciation of ₹ [\d,]+ on its furniture/, 'depreciation', 'Debited to the Profit and Loss Account, and deducted from furniture in the Balance Sheet'],
      [/^Interest on the proprietor’s drawings/, 'interest on drawings', 'Credited to the Profit and Loss Account, and added to drawings (deducted from capital)'],
      [/took goods costing ₹ [\d,]+ for personal use/, 'goods withdrawn', 'Deducted from purchases in the Trading Account, and added to drawings (deducted from capital)'],
    ];
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A11.mcq-two-effects', seed);
      const r = RIGHT.find(([re]) => re.test(q.prompt.text));
      expect(r, q.prompt.text).toBeDefined();
      b.add(r?.[1] ?? '');
      expect(answerText(q), `seed ${seed}`).toBe(r?.[2]);
      wellFormed(q, `two effects ${seed}`);
    }
    seen(b, RIGHT.map((r) => r[1]), 'two effects');
  });

  it('Trading Account or Profit and Loss Account', () => {
    const direct = (s: string) => /^(Carriage inwards|Wages of the workers who unload|Freight paid to bring goods|Customs duty paid on goods imported)/.test(s);
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A11.mcq-trading-or-profit-and-loss', seed);
      const toTrading = /debited to the Trading Account\?$/.test(q.prompt.text);
      b.add(toTrading ? 'trading' : 'pl');
      expect(q.options.filter((o) => direct(o.text) === toTrading).map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
      wellFormed(q, `trading or pl ${seed}`);
    }
    seen(b, ['trading', 'pl'], 'trading or pl');
  });

  it('marshalling by liquidity and by permanence, with exact slips', () => {
    const ORDER = ['Goodwill', 'Land and Buildings', 'Plant and Machinery', 'Furniture and Fittings', 'Closing Stock', 'Sundry Debtors', 'Cash at Bank', 'Cash in Hand'];
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A11.mcq-marshalling', seed);
      const liquidity = /order of liquidity/.test(q.prompt.text);
      b.add(liquidity ? 'liquidity' : 'permanence');
      const ranks = q.options.map((o) => ORDER.indexOf(o.text));
      expect(ranks.every((r) => r >= 0)).toBe(true);
      const sorted = [...ranks].sort((x, y) => x - y);
      const first = liquidity ? sorted[3] : sorted[0];
      const otherFirst = liquidity ? sorted[0] : sorted[3];
      expect(ORDER.indexOf(answerText(q)), `seed ${seed}`).toBe(first);
      // The answer is two or more places clear of the next asset shown.
      expect(Math.abs((liquidity ? (sorted[3] ?? 0) - (sorted[2] ?? 0) : (sorted[1] ?? 0) - (sorted[0] ?? 0))), `seed ${seed}`).toBeGreaterThanOrEqual(2);
      expect(ORDER.indexOf(keyText(q)), `seed ${seed}: key is the head of the other order`).toBe(otherFirst);
      for (const e of q.errors) {
        const t = q.options.find((o) => o.id === e.value)?.text ?? '';
        if (ORDER.indexOf(t) === otherFirst) expect(e.mistake).toBe(liquidity ? 'Used the order of permanence.' : 'Used the order of liquidity.');
        else expect(e.mistake).toMatch(/^Ranked /);
      }
      wellFormed(q, `marshalling ${seed}`);
    }
    seen(b, ['liquidity', 'permanence'], 'marshalling');
  });

  it('effect on net profit of leaving out an adjustment', () => {
    const KINDS: [RegExp, string, 1 | -1][] = [
      [/forgot to record salaries of ₹ [\d,]+ outstanding/, 'outstanding expense', 1],
      [/did not adjust for insurance of ₹ [\d,]+ paid for the next year/, 'prepaid expense', -1],
      [/did not record commission of ₹ [\d,]+ earned but not yet received/, 'accrued income', -1],
      [/did not adjust for rent of ₹ [\d,]+ received in advance/, 'income in advance', 1],
      [/forgot to charge depreciation of ₹ [\d,]+/, 'depreciation', 1],
    ];
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A11.mcq-effect-of-omission', seed);
      const k = KINDS.find(([re]) => re.test(q.prompt.text));
      expect(k, q.prompt.text).toBeDefined();
      b.add(k?.[1] ?? '');
      const [x = NaN] = rupeesIn(q.prompt.text);
      const fmt = (n: number) => `₹ ${n.toLocaleString('en-IN')}`;
      const word = (sign: number) => (sign > 0 ? 'Overstated' : 'Understated');
      expect(answerText(q), `seed ${seed}`).toBe(`${word(k?.[2] ?? 0)} by ${fmt(x)}`);
      expect(keyText(q), `seed ${seed}`).toBe(`${word(-(k?.[2] ?? 0))} by ${fmt(x)}`);
      const texts = q.options.map((o) => o.text);
      expect(texts).toContain(`${word(k?.[2] ?? 0)} by ${fmt(2 * x)}`);
      expect(texts).toContain('No effect on the net profit');
      wellFormed(q, `omission ${seed}`);
    }
    seen(b, KINDS.map((k) => k[1]), 'omission');
  });

  it('provision or reserve', () => {
    const b = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A11.mcq-provision-or-reserve', seed);
      const askProvision = /\(a provision\)\?$/.test(q.prompt.text);
      b.add(askProvision ? 'provision' : 'reserve');
      const isProvision = (s: string) => /^Provision for (doubtful debts|depreciation|discount on debtors)$/.test(s);
      const isReserve = (s: string) => /reserve/i.test(s) && !isProvision(s);
      for (const o of q.options) expect(isProvision(o.text) !== isReserve(o.text), o.text).toBe(true);
      expect(q.options.filter((o) => isProvision(o.text) === askProvision).map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
      expect(q.options.map((o) => o.text).join(' ')).not.toMatch(/equalise/);
      wellFormed(q, `provision or reserve ${seed}`);
    }
    seen(b, ['provision', 'reserve'], 'provision or reserve');
  });
});

describe('A11 probe: long answers and text', () => {
  it('long answers carry one mark a point, every prompt wording', () => {
    const b = new Set<string>();
    const SPEC: [string, number, RegExp[]][] = [
      ['A11.long-provision-vs-reserve', 5, [/^Meaning: /, /^Nature: /, /^Profit or loss: /, /^Balance Sheet: /, /^Examples: /]],
      ['A11.long-trading-vs-profit-and-loss', 4, [/^Purpose: /, /^Items: /, /^Link: /, /^Result: /]],
      ['A11.long-closing-entries', 4, [/^Meaning: /, /^Trading items: /, /^Profit and Loss items: /, /^Capital: /]],
    ];
    for (const seed of SEEDS) {
      for (const [id, marks, heads] of SPEC) {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(marks);
        expect(q.steps.map((s) => s.marks)).toEqual(heads.map(() => 1));
        q.steps.forEach((s, i) => expect(s.text).toMatch(heads[i] ?? /x/));
        b.add(`${id}:${q.prompt.text.slice(0, 12).replace(/[A-Z][a-z]+ [A-Z][a-z]+/, 'name')}`);
      }
    }
    expect([...b].filter((x) => x.startsWith('A11.long-provision-vs-reserve')).length).toBeGreaterThanOrEqual(3);
    expect([...b].filter((x) => x.startsWith('A11.long-trading-vs-profit-and-loss')).length).toBeGreaterThanOrEqual(2);
    expect([...b].filter((x) => x.startsWith('A11.long-closing-entries')).length).toBeGreaterThanOrEqual(2);
  });

  it('no learner-facing text has a bad month count, a negative working figure, octroi or a source', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 80)) {
        for (const s of visibleStrings(build(t.id, seed))) {
          expect(s, t.id).not.toMatch(/\b1 months\b|-₹|octroi|study material|textbook|\bthe book\b/i);
          expect(s, t.id).not.toMatch(/\b(he|she|him|his|her|hers|himself|herself)\b/i);
        }
      }
    }
  });

  it('every A11 template was probed', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
