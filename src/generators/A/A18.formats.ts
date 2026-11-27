/**
 * A18 templates (part 3): accounts and statements on retirement and death (the Revaluation Account,
 * columnar capital accounts, the retiring partner's loan account, the deceased partner's capital
 * account, the executor's account and the balance sheet), two journal and statement sets, and long
 * answers. Each `verify` rebuilds every row from the printed tables and checks that the account balances.
 */
import type {
  CommonError,
  Difficulty,
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  LongQuestion,
  NumericQuestion,
  SetQuestion,
  Table,
} from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import { gcd, interestForMonths, lcm, reduced } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  BY_CHEQUE,
  DR_CR,
  KEEP_OLD_RATIO,
  NO_GOODWILL_AC,
  NO_RATE_AGREED,
  PL_SUSPENSE,
  PREMIUM_EXPENSE,
  SIMPLE_INTEREST,
  TOPIC,
  amount,
  capAc,
  columnarBalances,
  crRow,
  drRow,
  entryBody,
  entryOk,
  err,
  executorAc,
  fact,
  factAmount,
  factsTable,
  firm,
  firmSentence,
  formatBody,
  formatOk,
  given,
  leaver,
  line,
  loanAc,
  meta,
  numericBody,
  others,
  outgoingFrom,
  rateConvention,
  ratioSum,
  share,
  stayers,
  totalRow,
  twoSidedBalances,
  type Firm,
  type FormatBody,
} from './A18.shared';
import {
  FY_END,
  WHOLE,
  WHOLE_RUPEES,
  endOf,
  monthIndexIn,
  months,
  near,
  ratioText,
  readAmount,
  rupees,
  sumOf,
  yearEnd,
} from './partnership.shared';
import { changesTable, flipWhy, liabilitySide, netOf, revaluationChanges, shareGrain, shareLines, signOf, type Change } from './A18.reconstitution';

// ---------------------------------------------------------------- labels and readers

/** Spellings a learner may type for a label: straight apostrophes, and 'A/c' left out or written in full. */
function altsFor(labels: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const label of new Set(labels)) {
    const forms = new Set<string>();
    for (const base of [label, label.replace(/’/g, "'")]) {
      forms.add(base);
      if (/ A\/c$/.test(base)) {
        forms.add(base.replace(/ A\/c$/, ''));
        forms.add(base.replace(/ A\/c$/, ' Account'));
      }
    }
    if (/’s Capital$/.test(label)) {
      forms.add(`${label} A/c`);
      forms.add(`${label.replace(/’/g, "'")} A/c`);
    }
    forms.delete(label);
    if (label === 'Total') forms.add('Totals');
    if (forms.size > 0) out[label] = [...forms];
  }
  return out;
}

/** The interest rate the conventions state: an agreed rate, or 6% when none is agreed. */
function rateIn(conventions: string[]): number {
  for (const c of conventions) {
    const m = /^Interest at (\d+)% a year is agreed/.exec(c);
    if (m) return Number(m[1]);
  }
  return conventions.includes(NO_RATE_AGREED) ? 6 : NaN;
}

const interestConvention = (agreed: boolean, rate: number) => (agreed ? rateConvention(rate) : NO_RATE_AGREED);

/** Account opened in the Revaluation Account for each printed item (verify's own table). */
const ITEM_ACCOUNTS: Record<string, string> = {
  Building: 'Building A/c',
  Land: 'Land A/c',
  Stock: 'Stock A/c',
  Investments: 'Investments A/c',
  Machinery: 'Machinery A/c',
  Furniture: 'Furniture A/c',
  'Motor van': 'Motor Van A/c',
  'Provision for doubtful debts': 'Provision for Doubtful Debts A/c',
  'Outstanding salary': 'Outstanding Salary A/c',
  'Outstanding rent': 'Outstanding Rent A/c',
  'Outstanding repair bill': 'Outstanding Repairs A/c',
  Creditors: 'Creditors A/c',
  'Computer not recorded': 'Computer A/c',
};

/** Signed revaluation effect of one printed change: a gain is positive, a loss negative. */
function printedEffect(item: string, cell: string): number {
  const amt = readAmount(/₹ [\d,]+/.exec(cell.replace(/^To be created at \d+% on debtors of /, ''))?.[0]);
  if (/^To be created at (\d+)% on debtors of/.test(cell)) return -(amt * Number(/at (\d+)%/.exec(cell)?.[1])) / 100;
  if (/^Not yet recorded/.test(cell)) return -amt;
  if (/^Not recorded in the books/.test(cell)) return amt;
  if (item === 'Creditors' && /^Reduced by/.test(cell)) return amt;
  if (/^Value increased by/.test(cell)) return amt;
  if (/^Value reduced by/.test(cell)) return -amt;
  return NaN;
}

/** Revaluation Account rows rebuilt from a printed changes table, in the generator's row order. */
function revaluationRowsFrom(rows: string[][], partners: string[], ratio: number[]): FormatRow[] {
  const effects = rows.map(([item = '', cell = '']) => ({ account: ITEM_ACCOUNTS[item] ?? '?', effect: printedEffect(item, cell) }));
  const net = sumOf(effects.map((e) => e.effect));
  const s = sumOf(ratio);
  const losses = effects.filter((e) => e.effect < 0).map((e) => drRow(`To ${e.account}`, -e.effect));
  const gains = effects.filter((e) => e.effect > 0).map((e) => crRow(`By ${e.account}`, e.effect));
  const parts = partners.map((n, i) => (net > 0 ? drRow(`To ${capAc(n)}`, (net * (ratio[i] ?? 0)) / s) : crRow(`By ${capAc(n)}`, (-net * (ratio[i] ?? 0)) / s)));
  const total = sumOf(effects.filter((e) => e.effect > 0).map((e) => e.effect)) + (net < 0 ? -net : 0);
  return [...losses, ...(net > 0 ? parts : []), ...gains, ...(net < 0 ? parts : []), totalRow([total, total])];
}

/** Generator side: Revaluation Account rows from the changes. */
function revaluationRows(cs: Change[], f: Firm): FormatRow[] {
  const net = netOf(cs);
  const s = ratioSum(f);
  const losses = cs.filter((c) => signOf(c) < 0).map((c) => drRow(`To ${c.account}`, c.amount));
  const gains = cs.filter((c) => signOf(c) > 0).map((c) => crRow(`By ${c.account}`, c.amount));
  const parts = f.partners.map((n, i) => (net > 0 ? drRow(`To ${capAc(n)}`, (net * (f.ratio[i] ?? 0)) / s) : crRow(`By ${capAc(n)}`, (-net * (f.ratio[i] ?? 0)) / s)));
  const lossTotal = sumOf(cs.filter((c) => signOf(c) < 0).map((c) => c.amount));
  const gainTotal = sumOf(cs.filter((c) => signOf(c) > 0).map((c) => c.amount));
  const total = Math.max(lossTotal, gainTotal);
  return [...losses, ...(net > 0 ? parts : []), ...gains, ...(net < 0 ? parts : []), totalRow([total, total])];
}

/** The opposite-side label of each row, offered as distractors. */
const flipped = (rows: FormatRow[]) =>
  rows.filter((r) => !r.subtotal).map((r) => (r.label.startsWith('To ') ? r.label.replace(/^To /, 'By ') : r.label.replace(/^By /, 'To ')));

function revaluationErrors(cs: Change[], f: Firm): CommonError<string>[] {
  const flip = liabilitySide(cs) as Change;
  const net = netOf(cs);
  const L = leaver(f);
  return [
    err(`${signOf(flip) < 0 ? 'To' : 'By'} ${flip.account}`, `Put the change in ${flip.item.toLowerCase()} on the wrong side.`, flipWhy(flip), true),
    err(`${net > 0 ? 'To' : 'By'} ${capAc(L)}`, `Left ${L} out of the ${net > 0 ? 'profit' : 'loss'} on revaluation.`, `The values changed while ${L} was a partner, so ${L} shares the result in the old ratio.`),
    err('Total', 'Totalled the two sides before entering the partners’ shares.', 'The partners’ shares are the balancing figure; enter them first, then both sides total the same.'),
  ];
}

const FORMAT_HINTS_REVAL = [
  'Losses (falls in assets, new or higher liabilities) go on the debit side; gains on the credit side.',
  'The balance is shared by all the partners in the old ratio.',
];

// ---------------------------------------------------------------- c2: Revaluation Account

export const formatRevaluationTemplate: Template<FormatQuestion> = {
  ...meta('A18.format-revaluation-account', 'c2', 'format', 'medium', 4),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const cs = revaluationChanges(rng, shareGrain(f), rng.pick([4, 5]));
    const net = netOf(cs);
    if (net === 0) return null;
    const L = leaver(f);
    const answer = revaluationRows(cs, f);
    return formatBody(rng, {
      prompt: rich(
        rng.pick([
          `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}, and the partners agree to the changes below. Prepare the Revaluation Account.`,
          `${firmSentence(f)} On ${L}’s retirement on ${yearEnd(f.startYear)}, assets and liabilities are revalued as shown below. Prepare the Revaluation Account.`,
        ]),
        [changesTable(cs)],
      ),
      conventions: ['Show each partner’s share of the result as a separate row.', WHOLE],
      hints: FORMAT_HINTS_REVAL,
      working: [
        { title: 'Net result', text: `${net > 0 ? 'Profit' : 'Loss'} of ${rupees(Math.abs(net))}` },
        { title: 'Shares in the old ratio', text: f.partners.map((n, i) => `${n} ${rupees((Math.abs(net) * (f.ratio[i] ?? 0)) / ratioSum(f))}`).join('; ') },
      ],
      explanation: `The Revaluation Account shows a ${net > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(net))}, shared by all three partners in the old ratio ${ratioText(f.ratio)} and ${net > 0 ? 'credited' : 'debited'} to their capital accounts.`,
      title: 'Revaluation A/c',
      columns: DR_CR,
      answer,
      alternatives: altsFor(answer.map((r) => r.label)),
      errors: revaluationErrors(cs, f),
      needed: answer.map((r) => r.label),
      distractors: [...flipped(answer), 'To Profit and Loss A/c'],
      balances: twoSidedBalances,
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    return formatOk(q, revaluationRowsFrom(q.prompt.tables?.[0]?.rows ?? [], f.partners, f.ratio), twoSidedBalances);
  },
};

// ---------------------------------------------------------------- c5: columnar capital accounts on retirement

interface CapitalCase {
  caps: number[];
  reserve: number;
  reval: number;
  goodwill: number;
  paid: number;
}

/** Columnar capital account rows (columns in firm order) for a retirement with nothing new agreed. */
function capitalRows(partners: string[], ratio: number[], out: number, c: CapitalCase): FormatRow[] {
  const s = sumOf(ratio);
  const [a, b] = others(out);
  const L = partners[out] ?? '';
  const col = (vals: Record<number, number>) => [0, 1, 2].map((i) => (i in vals ? (vals[i] as number) : null));
  const all = (x: number) => col({ 0: (x * (ratio[0] ?? 0)) / s, 1: (x * (ratio[1] ?? 0)) / s, 2: (x * (ratio[2] ?? 0)) / s });
  const credit = (c.goodwill * (ratio[out] ?? 0)) / s;
  const ra = ratio[a] ?? 0;
  const rb = ratio[b] ?? 0;
  const ga = (credit * ra) / (ra + rb);
  const gb = (credit * rb) / (ra + rb);
  const end = [0, 1, 2].map((i) => (c.caps[i] ?? 0) + ((c.reserve + c.reval) * (ratio[i] ?? 0)) / s + (i === out ? credit : i === a ? -ga : -gb));
  const due = end[out] ?? 0;
  const rows: FormatRow[] = [
    ...(c.reval < 0 ? [{ label: 'To Revaluation A/c', cells: all(-c.reval) }] : []),
    { label: `To ${capAc(L)}`, cells: col({ [a]: ga, [b]: gb }) },
    { label: 'To Bank A/c', cells: col({ [out]: c.paid }) },
    ...(due - c.paid > 0 ? [{ label: `To ${loanAc(L)}`, cells: col({ [out]: due - c.paid }) }] : []),
    { label: 'To Balance c/d', cells: col({ [a]: end[a] ?? 0, [b]: end[b] ?? 0 }) },
    given({ label: 'By Balance b/d', cells: c.caps.map((x) => x) }),
    { label: 'By General Reserve A/c', cells: all(c.reserve) },
    ...(c.reval > 0 ? [{ label: 'By Revaluation A/c', cells: all(c.reval) }] : []),
    { label: `By ${capAc(partners[a] ?? '')}`, cells: col({ [out]: ga }) },
    { label: `By ${capAc(partners[b] ?? '')}`, cells: col({ [out]: gb }) },
  ];
  const totals = [0, 1, 2].map((i) => sumOf(rows.filter((r) => r.label.startsWith('By ')).map((r) => r.cells[i] ?? 0)));
  return [...rows, totalRow(totals)];
}

/** Capital accounts read back from the printed tables of a retirement question. */
function capitalCaseFrom(q: { prompt: { text: string; tables?: Table[] } }, partners: string[], out: number, capTable = 0): CapitalCase | null {
  const rows = q.prompt.tables?.[capTable]?.rows ?? [];
  const caps = partners.map((n) => readAmount(rows.find((r) => r[0] === n)?.[1]));
  const revalCell = fact(q, 'Result of revaluation');
  const reval = revalCell === undefined ? NaN : readAmount(revalCell) * (/^Loss/.test(revalCell) ? -1 : 1);
  const L = partners[out] ?? '';
  const c = { caps, reserve: factAmount(q, 'General Reserve'), reval, goodwill: factAmount(q, 'Goodwill of the firm'), paid: factAmount(q, `Paid to ${L} by cheque`) };
  return [...caps, c.reserve, c.reval, c.goodwill, c.paid].every(Number.isFinite) ? c : null;
}

export const formatCapitalAccountsTemplate: Template<FormatQuestion> = {
  ...meta('A18.format-capital-accounts-retirement', 'c5', 'format', 'complex', 6, 2),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const [a, b] = stayers(f);
    const s = ratioSum(f);
    const grain = shareGrain(f);
    const caps = [0, 1, 2].map(() => amount(rng, 100000, 800000, 10000));
    const reserve = amount(rng, 30000, 240000, grain);
    const revalAbs = amount(rng, grain, 120000, grain);
    const goodwill = amount(rng, 60000, 600000, lcm(1000, s * ((f.ratio[a] ?? 0) + (f.ratio[b] ?? 0))));
    if (caps.some((x) => x === null) || reserve === null || revalAbs === null || goodwill === null) return null;
    const reval = rng.bool(0.65) ? revalAbs : -revalAbs;
    const L = leaver(f);
    const so = share(f, f.out).toNumber();
    const due = (caps[f.out] as number) + so * (reserve + reval + goodwill);
    const full = rng.bool(0.3);
    const paid = full ? due : amount(rng, Math.round(due * 0.25), Math.round(due * 0.6), 10000);
    if (paid === null || !isWhole(due)) return null;
    const c: CapitalCase = { caps: caps as number[], reserve, reval, goodwill, paid };
    const answer = capitalRows(f.partners, f.ratio, f.out, c);
    const date = yearEnd(f.startYear);
    const [A, B] = [f.partners[a] ?? '', f.partners[b] ?? ''];
    return formatBody(rng, {
      prompt: rich(
        `${firmSentence(f)} ${L} retires on ${date}. Using the figures below, prepare the partners’ capital accounts in columnar form, closing ${L}’s account and carrying down the balances of ${A} and ${B}.`,
        [
          table(['Partner', `Capital on ${date}, before adjustments`], f.partners.map((n, i) => [n, rupees(caps[i] as number)])),
          factsTable([
            ['General Reserve', rupees(reserve)],
            ['Result of revaluation', `${reval < 0 ? 'Loss' : 'Profit'} of ${rupees(revalAbs)}`],
            ['Goodwill of the firm', rupees(goodwill)],
            [`Paid to ${L} by cheque on ${date}`, rupees(paid)],
          ]),
        ],
      ),
      conventions: [KEEP_OLD_RATIO, NO_GOODWILL_AC, full ? 'The amount paid settles the whole amount due.' : `Any balance not paid is transferred to ${L}’s loan account.`, WHOLE],
      hints: [
        'Credit the reserve and a revaluation profit (or debit a loss) to all three partners in the old ratio.',
        `${L}’s share of goodwill is credited to ${L} and debited to ${A} and ${B} in their gaining ratio, here their old ratio.`,
        `${L}’s account is closed by the payment${full ? '' : ' and the loan'}.`,
      ],
      working: [
        { title: `${L}’s share of goodwill`, text: `${rupees(goodwill)} × ${share(f, f.out).toString()} = ${rupees(goodwill * so)}, borne by ${A} and ${B} in the ratio ${reduced(f.ratio[a] ?? 0, f.ratio[b] ?? 0).join(':')}` },
        { title: `Amount due to ${L}`, text: `${rupees(caps[f.out] as number)} + share of reserve, revaluation and goodwill = ${rupees(due)}` },
        { title: 'Settlement', text: full ? `${rupees(paid)} paid by cheque.` : `${rupees(paid)} paid by cheque; ${rupees(due - paid)} to ${loanAc(L)}.` },
      ],
      explanation: `All three partners share the reserve and the revaluation result in the old ratio; ${A} and ${B} pay ${L} for ${L}’s share of goodwill; ${L}’s account closes at ${rupees(due)}, settled ${full ? 'in full by cheque' : 'partly by cheque and partly by a loan'}.`,
      title: 'Partners’ Capital Accounts',
      columns: f.partners.map((n) => `${n} ₹`),
      answer,
      alternatives: altsFor(answer.map((r) => r.label)),
      errors: [
        err('By General Reserve A/c', `Left ${L} out of the reserve.`, `The reserve was built up while ${L} was a partner, so ${L} shares it in the old ratio.`, true),
        err(`To ${capAc(L)}`, 'Debited the continuing partners with their own shares of the whole goodwill.', `They pay only for ${L}’s share, in their gaining ratio.`),
        err(full ? 'To Bank A/c' : `To ${loanAc(L)}`, `Left a balance in ${L}’s capital account.`, `${L} is no longer a partner, so the account is closed${full ? ' by the payment' : '; the unpaid part becomes a loan'}.`),
      ],
      needed: answer.map((r) => r.label),
      distractors: ['By Bank A/c', `To ${executorAc(L)}`, 'By Goodwill A/c', 'To General Reserve A/c', ...(reval > 0 ? ['To Revaluation A/c'] : ['By Revaluation A/c'])],
      balances: (rows) => columnarBalances(rows, 3),
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const c = capitalCaseFrom(q, f.partners, f.out);
    if (c === null) return false;
    return formatOk(q, capitalRows(f.partners, f.ratio, f.out, c), (rows) => columnarBalances(rows, 3));
  },
};

// ---------------------------------------------------------------- c5 and c8: loan and executor's accounts in instalments

interface Schedule {
  /** Label of the first credit row: the capital account the amount came from. */
  opening: string;
  principal: number;
  instalments: number;
  rate: number;
  /** Months of interest in the first year (12 when the amount was due on 1 April). */
  firstMonths: number;
}

/** Rows of a loan or executor's account repaid in equal yearly instalments of principal plus interest. */
function scheduleRows(p: Schedule): FormatRow[] {
  const rows: FormatRow[] = [];
  const step = p.principal / p.instalments;
  let balance = p.principal;
  for (let k = 0; k < p.instalments; k++) {
    const interest = interestForMonths(balance, p.rate, k === 0 ? p.firstMonths : 12);
    const last = k === p.instalments - 1;
    rows.push(k === 0 ? given(crRow(p.opening, balance)) : crRow('By Balance b/d', balance));
    rows.push(crRow('By Interest A/c', interest));
    rows.push(drRow('To Bank A/c', step + interest));
    if (!last) rows.push(drRow('To Balance c/d', balance - step));
    rows.push(totalRow([balance + interest, balance + interest]));
    balance -= step;
  }
  return rows;
}

/** The same rows built a different way: interest on what is still unpaid, year by year, from the total. */
function scheduleRowsCheck(opening: string, principal: number, n: number, rate: number, firstMonths: number): FormatRow[] {
  const rows: FormatRow[] = [];
  for (let k = 0; k < n; k++) {
    const unpaid = (principal * (n - k)) / n;
    const interest = (unpaid * (rate / 100) * (k === 0 ? firstMonths : 12)) / 12;
    rows.push(k === 0 ? given(crRow(opening, unpaid)) : crRow('By Balance b/d', unpaid));
    rows.push(crRow('By Interest A/c', interest));
    rows.push(drRow('To Bank A/c', principal / n + interest));
    if (k < n - 1) rows.push(drRow('To Balance c/d', (principal * (n - k - 1)) / n));
    rows.push(totalRow([unpaid + interest, unpaid + interest]));
  }
  return rows;
}

const SCHEDULE_ERRORS = (opening: string): CommonError<string>[] => [
  err('By Interest A/c', 'Charged interest on the original amount every year.', 'Interest runs on the balance still unpaid, which falls by one instalment each year.', true),
  err('To Bank A/c', 'Paid only the instalment of principal.', 'Each payment clears that year’s interest as well as one instalment of the principal.'),
  err('To Balance c/d', 'Took the interest off the principal.', `The interest is paid in full each year, so the balance falls only by the instalment; the opening credit is ${opening.replace(/^By /, '')}.`),
];

const SCHEDULE_DISTRACTORS = ['By Bank A/c', 'To Interest A/c', 'To Balance b/d', 'By Balance c/d'];

export const formatLoanScheduleTemplate: Template<FormatQuestion> = {
  ...meta('A18.format-loan-schedule', 'c5', 'format', 'complex', 5),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const n = rng.pick([2, 3]);
    const agreed = rng.bool(0.6);
    const rate = agreed ? rng.pick([8, 9, 10, 12]) : 6;
    const principal = amount(rng, 150000, 900000, 1000 * n);
    if (principal === null) return null;
    const L = leaver(f);
    const y = f.startYear;
    const opening = `By ${capAc(L)}`;
    const answer = scheduleRows({ opening, principal, instalments: n, rate, firstMonths: 12 });
    return formatBody(rng, {
      prompt: rich(
        `${firmSentence(f)} ${L} retires on ${yearEnd(y - 1)}, and the amount due, shown below, is transferred to ${L}’s loan account on that day. It is to be repaid in ${n} equal yearly instalments of principal on 31 March each year, starting ${yearEnd(y)}, each paid together with the interest due to that date. Prepare ${L}’s loan account until it is closed.`,
        [factsTable([[`Amount transferred to ${L}’s loan account on ${yearEnd(y - 1)}`, rupees(principal)], ['Number of equal yearly instalments', String(n)]])],
      ),
      conventions: [interestConvention(agreed, rate), SIMPLE_INTEREST, 'Interest is credited to the loan account on 31 March, before the payment.', BY_CHEQUE, WHOLE],
      hints: [
        agreed ? `Interest is at ${rate}% a year on the balance outstanding.` : 'With no rate agreed, the law allows interest at 6% a year on the amount due.',
        `Each instalment of principal is ${rupees(principal / n)}.`,
        'Each year: credit the interest, then debit the payment of instalment plus interest, and carry down what is left.',
      ],
      working: [
        { title: 'Instalment of principal', text: `${rupees(principal)} / ${n} = ${rupees(principal / n)}` },
        { title: 'First year’s interest', text: `${rupees(principal)} × ${rate}% = ${rupees((principal * rate) / 100)}` },
      ],
      explanation: `Each year the loan account is credited with ${rate}% interest on the balance outstanding and debited with ${rupees(principal / n)} of principal plus that interest, so the balance falls by ${rupees(principal / n)} a year until the loan is repaid on ${yearEnd(y + n - 1)}.`,
      title: `${L}’s Loan A/c`,
      columns: DR_CR,
      answer,
      alternatives: altsFor(answer.map((r) => r.label)),
      errors: SCHEDULE_ERRORS(opening),
      needed: answer.map((r) => r.label),
      distractors: SCHEDULE_DISTRACTORS,
      balances: twoSidedBalances,
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const L = f.partners[f.out] ?? '';
    const principal = factAmount(q, `Amount transferred to ${L}’s loan account`);
    const n = Number(fact(q, 'Number of equal yearly instalments'));
    const rate = rateIn(q.conventions);
    if (!(principal > 0) || !(n >= 2) || !Number.isFinite(rate)) return false;
    return formatOk(q, scheduleRowsCheck(`By ${capAc(L)}`, principal, n, rate, 12), twoSidedBalances);
  },
};

export const formatExecutorAccountTemplate: Template<FormatQuestion> = {
  ...meta('A18.format-executor-account', 'c8', 'format', 'complex', 5),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const n = rng.pick([2, 3]);
    const i = rng.int(0, 8);
    const m = 11 - i;
    const agreed = rng.bool(0.5);
    const rate = agreed ? rng.pick([8, 9, 10, 12]) : 6;
    const g = 1200 / gcd(rate * m, 1200);
    const principal = amount(rng, 150000, 900000, lcm(1000 * n, g));
    if (principal === null) return null;
    const L = leaver(f);
    const y = f.startYear;
    const date = endOf(y, i);
    const opening = `By ${capAc(L)}`;
    const answer = scheduleRows({ opening, principal, instalments: n, rate, firstMonths: m });
    if (answer.some((r) => r.cells.some((c) => c !== null && !isWhole(c)))) return null;
    return formatBody(rng, {
      prompt: rich(
        `${firmSentence(f)} ${L} dies on ${date}, and the balance of ${L}’s capital account, shown below, is transferred to ${L}’s executor’s account that day. The executor is to be paid in ${n} equal yearly instalments of principal on 31 March each year, starting ${yearEnd(y)}, each together with the interest due to that date. Prepare the executor’s account until it is closed.`,
        [factsTable([[`Balance transferred on ${date}`, rupees(principal)], ['Number of equal yearly instalments', String(n)]])],
      ),
      conventions: [interestConvention(agreed, rate), SIMPLE_INTEREST, 'Interest is credited to the executor’s account on 31 March, before the payment.', BY_CHEQUE, FY_END, WHOLE],
      hints: [
        `The first year’s interest runs only from ${date} to ${yearEnd(y)}: ${months(m)}.`,
        agreed ? `Interest is at ${rate}% a year on the balance outstanding.` : 'With no rate agreed, the law allows interest at 6% a year on the amount due.',
        `Each instalment of principal is ${rupees(principal / n)}.`,
      ],
      working: [
        { title: 'Instalment of principal', text: `${rupees(principal)} / ${n} = ${rupees(principal / n)}` },
        { title: 'First year’s interest', text: `${rupees(principal)} × ${rate}% × ${m}/12 = ${rupees((principal * rate * m) / 1200)}` },
      ],
      explanation: `The executor’s account is credited with interest at ${rate}% a year on the balance outstanding (for ${months(m)} in the first year) and debited each 31 March with ${rupees(principal / n)} of principal plus the interest, until it is closed on ${yearEnd(y + n - 1)}.`,
      title: executorAc(L),
      columns: DR_CR,
      answer,
      alternatives: altsFor(answer.map((r) => r.label)),
      errors: [
        err('By Interest A/c', 'Charged a full year’s interest in the year of death.', `The amount has been due only since ${date}, so the first year’s interest is for ${months(m)}.`, true),
        ...SCHEDULE_ERRORS(opening).slice(1),
      ],
      needed: answer.map((r) => r.label),
      distractors: SCHEDULE_DISTRACTORS,
      balances: twoSidedBalances,
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const date = /dies on (\d{1,2} \p{L}+ \d{4})/u.exec(q.prompt.text)?.[1];
    if (f === null || date === undefined) return false;
    const L = f.partners[f.out] ?? '';
    const principal = factAmount(q, 'Balance transferred on');
    const n = Number(fact(q, 'Number of equal yearly instalments'));
    const rate = rateIn(q.conventions);
    if (!(principal > 0) || !(n >= 2) || !Number.isFinite(rate)) return false;
    return formatOk(q, scheduleRowsCheck(`By ${capAc(L)}`, principal, n, rate, 11 - monthIndexIn(date)), twoSidedBalances);
  },
};

// ---------------------------------------------------------------- c8: the deceased partner's capital account

interface DeathCase {
  cap: number;
  reserve: number;
  /** Signed; zero when the question has no revaluation. */
  reval: number;
  goodwill: number;
  lastProfit: number;
  months: number;
  drawings: number;
  /** Joint life policy amount; zero when the question has none. */
  policy: number;
}

/** Rows of the deceased partner's capital account, and the balance due to the executor. */
function deathRows(partners: string[], ratio: number[], out: number, d: DeathCase): { rows: FormatRow[]; due: number } {
  const s = sumOf(ratio);
  const so = (ratio[out] ?? 0) / s;
  const [a, b] = others(out);
  const ra = ratio[a] ?? 0;
  const rb = ratio[b] ?? 0;
  const L = partners[out] ?? '';
  const credit = d.goodwill * so;
  const profit = (d.lastProfit * d.months * so) / 12;
  const cr: FormatRow[] = [
    given(crRow('By Balance b/d', d.cap)),
    ...(d.reserve > 0 ? [crRow('By General Reserve A/c', d.reserve * so)] : []),
    ...(d.reval > 0 ? [crRow('By Revaluation A/c', d.reval * so)] : []),
    crRow('By Profit and Loss Suspense A/c', profit),
    crRow(`By ${capAc(partners[a] ?? '')}`, (credit * ra) / (ra + rb)),
    crRow(`By ${capAc(partners[b] ?? '')}`, (credit * rb) / (ra + rb)),
    ...(d.policy > 0 ? [crRow('By Joint Life Policy A/c', d.policy * so)] : []),
  ];
  const credits = sumOf(cr.map((r) => r.cells[1] ?? 0));
  const loss = d.reval < 0 ? -d.reval * so : 0;
  const due = credits - loss - d.drawings;
  const rows: FormatRow[] = [
    ...(loss > 0 ? [drRow('To Revaluation A/c', loss)] : []),
    drRow('To Drawings A/c', d.drawings),
    drRow(`To ${executorAc(L)}`, due),
    ...cr,
    totalRow([credits, credits]),
  ];
  return { rows, due };
}

/** The same account rebuilt from the printed facts. */
function deathCaseFrom(q: { prompt: { text: string; tables?: Table[] } }, L: string, date: string): DeathCase {
  const revalCell = fact(q, 'Result of revaluation');
  return {
    cap: factAmount(q, `${L}’s capital on 1 April`),
    reserve: fact(q, 'General Reserve') === undefined ? 0 : factAmount(q, 'General Reserve'),
    reval: revalCell === undefined ? 0 : readAmount(revalCell) * (/^Loss/.test(revalCell) ? -1 : 1),
    goodwill: factAmount(q, 'Goodwill of the firm'),
    lastProfit: factAmount(q, 'Profit for the year ended'),
    months: monthIndexIn(date) + 1,
    drawings: factAmount(q, `${L}’s drawings`),
    policy: fact(q, 'Joint life policy') === undefined ? 0 : factAmount(q, 'Joint life policy'),
  };
}

/**
 * Figures for a death on the last day of a month (April up to month index `last`). Every firm-level
 * figure is a multiple of 1,000 x the ratio total, so each share, and the balance due, is a whole
 * thousand rupees.
 */
function deathCase(rng: Rng, f: Firm, withPolicy: boolean, last = 10): { d: DeathCase; date: string } | null {
  const [a, b] = stayers(f);
  const s = ratioSum(f);
  const grain = 1000 * s;
  const i = rng.int(0, last);
  const cap = amount(rng, 150000, 900000, 10000);
  const reserve = amount(rng, 30000, 240000, grain);
  const revalAbs = withPolicy ? 0 : amount(rng, grain, 120000, grain);
  const goodwill = amount(rng, 60000, 900000, 1000 * s * ((f.ratio[a] ?? 0) + (f.ratio[b] ?? 0)));
  const lastProfit = amount(rng, 120000, 1200000, 12000 * s);
  const drawings = amount(rng, 5000, 80000, 1000);
  const policy = withPolicy ? amount(rng, 200000, 1500000, lcm(10000, 1000 * s)) : 0;
  if ([cap, reserve, revalAbs, goodwill, lastProfit, drawings, policy].some((x) => x === null)) return null;
  const reval = rng.bool(0.6) ? (revalAbs as number) : -(revalAbs as number);
  return {
    d: { cap: cap as number, reserve: reserve as number, reval, goodwill: goodwill as number, lastProfit: lastProfit as number, months: i + 1, drawings: drawings as number, policy: policy as number },
    date: endOf(f.startYear, i),
  };
}

const deathFacts = (f: Firm, d: DeathCase, date: string): [string, string][] => {
  const L = leaver(f);
  return [
    [`${L}’s capital on 1 April ${f.startYear}`, rupees(d.cap)],
    ['General Reserve', rupees(d.reserve)],
    ...(d.reval !== 0 ? ([['Result of revaluation', `${d.reval < 0 ? 'Loss' : 'Profit'} of ${rupees(Math.abs(d.reval))}`]] as [string, string][]) : []),
    ['Goodwill of the firm', rupees(d.goodwill)],
    [`Profit for the year ended ${yearEnd(f.startYear - 1)}`, rupees(d.lastProfit)],
    [`${L}’s drawings from 1 April ${f.startYear} to ${date}`, rupees(d.drawings)],
    ...(d.policy > 0 ? ([['Joint life policy amount received', rupees(d.policy)]] as [string, string][]) : []),
  ];
};

const DEATH_CONVENTIONS = [
  KEEP_OLD_RATIO,
  NO_GOODWILL_AC,
  'The share of profit up to the date of death is based on the previous year’s profit, on the basis of time.',
  PL_SUSPENSE,
  WHOLE,
];

export const formatDeceasedCapitalTemplate: Template<FormatQuestion> = {
  ...meta('A18.format-deceased-capital', 'c8', 'format', 'complex', 5, 2),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const dc = deathCase(rng, f, false);
    if (dc === null) return null;
    const { d, date } = dc;
    const L = leaver(f);
    const { rows: answer, due } = deathRows(f.partners, f.ratio, f.out, d);
    if (!(due > 0)) return null;
    const so = share(f, f.out);
    const [a, b] = stayers(f);
    return formatBody(rng, {
      prompt: rich(
        `${firmSentence(f)} ${L} dies on ${date}. Using the figures below, prepare ${L}’s capital account and transfer the balance to the executor’s account.`,
        [factsTable(deathFacts(f, d, date))],
      ),
      conventions: DEATH_CONVENTIONS,
      hints: [
        `${L}’s share of each firm-level figure is ${so.toString()}.`,
        `Profit up to the date of death: last year’s profit × ${d.months}/12 × ${so.toString()}.`,
        'The balancing figure on the debit side is the amount due to the executor.',
      ],
      working: [
        { title: 'Share of profit to the date of death', text: `${rupees(d.lastProfit)} × ${d.months}/12 × ${so.toString()} = ${rupees((d.lastProfit * d.months * so.toNumber()) / 12)}` },
        { title: 'Share of goodwill', text: `${rupees(d.goodwill)} × ${so.toString()} = ${rupees(d.goodwill * so.toNumber())}, from ${f.partners[a]} and ${f.partners[b]} in the ratio ${reduced(f.ratio[a] ?? 0, f.ratio[b] ?? 0).join(':')}` },
        { title: 'Amount due to the executor', text: rupees(due) },
      ],
      explanation: `${L}’s account collects ${L}’s ${so.toString()} share of the reserve, the revaluation result, goodwill and the profit for ${months(d.months)}, less drawings; the balance of ${rupees(due)} is owed to the estate and transferred to ${executorAc(L)}.`,
      title: capAc(L),
      columns: DR_CR,
      answer,
      alternatives: altsFor(answer.map((r) => r.label)),
      errors: [
        err('By Profit and Loss Suspense A/c', 'Credited a full year’s share of profit.', `${L} was a partner for only ${months(d.months)} of the year.`, true),
        err(`By ${capAc(f.partners[a] ?? '')}`, 'Credited the whole goodwill of the firm.', `${L} is credited only with ${L}’s ${so.toString()} share, paid by the continuing partners.`),
        err(`To ${executorAc(L)}`, 'Did not deduct the drawings.', 'Drawings reduce what the firm owes the estate.'),
      ],
      needed: answer.map((r) => r.label),
      distractors: ['To Profit and Loss Suspense A/c', `To ${loanAc(L)}`, 'By Goodwill A/c', 'By Bank A/c', ...(d.reval > 0 ? ['To Revaluation A/c'] : ['By Revaluation A/c'])],
      balances: twoSidedBalances,
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const date = /dies on (\d{1,2} \p{L}+ \d{4})/u.exec(q.prompt.text)?.[1];
    if (f === null || date === undefined) return false;
    const d = deathCaseFrom(q, f.partners[f.out] ?? '', date);
    return formatOk(q, deathRowsCheck(f.partners, f.ratio, f.out, d), twoSidedBalances);
  },
};

/**
 * Verify's own build of the deceased partner's account: every credit is a share of a firm-level figure
 * (or a gaining partner's part of the goodwill), and the executor gets whatever balances the account.
 */
function deathRowsCheck(partners: string[], ratio: number[], out: number, d: DeathCase): FormatRow[] {
  const s = sumOf(ratio);
  const t = ratio[out] ?? 0;
  const [a, b] = others(out);
  const L = partners[out] ?? '';
  const part = (x: number) => (x * t) / s;
  const credits: [string, number][] = [
    ['By Balance b/d', d.cap],
    ['By General Reserve A/c', d.reserve > 0 ? part(d.reserve) : 0],
    ['By Revaluation A/c', d.reval > 0 ? part(d.reval) : 0],
    ['By Profit and Loss Suspense A/c', part(d.lastProfit / 12) * d.months],
    [`By ${capAc(partners[a] ?? '')}`, (d.goodwill * t * (ratio[a] ?? 0)) / (s * ((ratio[a] ?? 0) + (ratio[b] ?? 0)))],
    [`By ${capAc(partners[b] ?? '')}`, (d.goodwill * t * (ratio[b] ?? 0)) / (s * ((ratio[a] ?? 0) + (ratio[b] ?? 0)))],
    ['By Joint Life Policy A/c', d.policy > 0 ? part(d.policy) : 0],
  ];
  const kept = credits.filter(([label, v]) => v > 0 || label === 'By Balance b/d');
  const total = sumOf(kept.map(([, v]) => v));
  const loss = d.reval < 0 ? part(-d.reval) : 0;
  return [
    ...(loss > 0 ? [drRow('To Revaluation A/c', loss)] : []),
    drRow('To Drawings A/c', d.drawings),
    drRow(`To ${executorAc(L)}`, total - loss - d.drawings),
    ...kept.map(([label, v]) => (label === 'By Balance b/d' ? given(crRow(label, v)) : crRow(label, v))),
    totalRow([total, total]),
  ];
}

// ---------------------------------------------------------------- set: journalise a retirement

const SET_JOURNAL = 'A18.set-journalise-retirement';
const SET_JOURNAL_VERSION = 2;

function entryItem(rng: Rng, setId: string, version: number, seed: number, n: number, conceptId: string, difficulty: Difficulty, p: { text: string; conventions: string[]; explanation: string; answer: EntryLine[]; narration: string; distractors: string[]; errors: CommonError<EntryLine[]>[] }): EntryQuestion | null {
  const body = entryBody(rng, { ...p, prompt: rich(p.text), hints: [], working: [] });
  if (body === null) return null;
  const { prompt, conventions, explanation, accounts, answer, narration, errors } = body;
  return {
    id: `gen:${setId}:${version}:${seed}#${n}`,
    templateId: setId,
    topicId: TOPIC,
    conceptId,
    kind: 'entry',
    difficulty,
    marks: 2,
    prompt,
    conventions,
    hints: [],
    working: [],
    explanation,
    accounts,
    answer,
    narration,
    errors,
  };
}

export const setJournaliseRetirementTemplate: Template<SetQuestion> = {
  ...meta(SET_JOURNAL, 'c5', 'set', 'medium', 8, SET_JOURNAL_VERSION),
  generate(rng, ctx) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const [a, b] = stayers(f);
    const [A, B, L] = [f.partners[a] ?? '', f.partners[b] ?? '', leaver(f)];
    const [ra, rb] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    const s = ratioSum(f);
    const grain = lcm(shareGrain(f), 1000 * (ra + rb));
    const reserve = amount(rng, 30000, 240000, grain);
    const reval = amount(rng, grain, 150000, grain);
    const goodwill = amount(rng, 60000, 600000, lcm(1000, s * (ra + rb)));
    const cap = amount(rng, 150000, 800000, 10000);
    if (reserve === null || reval === null || goodwill === null || cap === null) return null;
    const so = share(f, f.out).toNumber();
    const credit = goodwill * so;
    const due = cap + so * (reserve + reval) + credit;
    const paid = amount(rng, Math.round(due * 0.2), Math.round(due * 0.6), 10000);
    if (paid === null || !isWhole(due)) return null;
    const names = [...f.partners];
    const date = yearEnd(f.startYear);
    let n = 0;
    const part = (conceptId: string, p: Parameters<typeof entryItem>[7]) => entryItem(rng, SET_JOURNAL, SET_JOURNAL_VERSION, ctx.seed, ++n, conceptId, 'medium', p);
    const gw = [line(capAc(A), 'dr', (credit * ra) / (ra + rb)), line(capAc(B), 'dr', (credit * rb) / (ra + rb)), line(capAc(L), 'cr', credit)];
    const items = [
      part('c4', {
        text: '(a) Journalise the distribution of the General Reserve.',
        conventions: [WHOLE],
        explanation: `The reserve of ${rupees(reserve)} is credited to all three partners in the old ratio ${ratioText(f.ratio)}.`,
        answer: [line('General Reserve A/c', 'dr', reserve), ...shareLines(names, f.ratio, reserve, 'cr')],
        narration: 'Being the General Reserve distributed among all the partners in the old ratio.',
        distractors: ['Revaluation A/c', 'Profit and Loss A/c'],
        errors: [
          err([line('General Reserve A/c', 'dr', reserve), ...shareLines([A, B], [ra, rb], reserve, 'cr')], `Left ${L} out.`, `${L} was a partner while the reserve was built up.`, true),
          err([line('General Reserve A/c', 'dr', reserve), ...shareLines(names, [1, 1, 1], reserve, 'cr')], 'Shared the reserve equally.', `The old ratio ${ratioText(f.ratio)} applies.`),
        ],
      }),
      part('c2', {
        text: `(b) Journalise the transfer of the profit on revaluation.`,
        conventions: [WHOLE],
        explanation: `The revaluation profit of ${rupees(reval)} is credited to all three partners in the old ratio.`,
        answer: [line('Revaluation A/c', 'dr', reval), ...shareLines(names, f.ratio, reval, 'cr')],
        narration: 'Being the profit on revaluation transferred to the partners in the old ratio.',
        distractors: ['General Reserve A/c', 'Profit and Loss A/c'],
        errors: [
          err([line('Revaluation A/c', 'dr', reval), ...shareLines([A, B], [ra, rb], reval, 'cr')], `Left ${L} out.`, `The values changed while ${L} was a partner.`, true),
          err([line('Revaluation A/c', 'cr', reval), ...shareLines(names, f.ratio, reval, 'dr')], 'Reversed the debit and the credit.', 'A profit on revaluation adds to the partners’ capitals.'),
        ],
      }),
      part('c3', {
        text: `(c) Journalise the adjustment for ${L}’s share of goodwill.`,
        conventions: [KEEP_OLD_RATIO, NO_GOODWILL_AC, WHOLE],
        explanation: `${L}’s share of goodwill, ${rupees(credit)}, is credited to ${L} and debited to ${A} and ${B} in their gaining ratio ${reduced(ra, rb).join(':')}.`,
        answer: gw,
        narration: `Being ${L}’s share of goodwill adjusted through the continuing partners’ capital accounts.`,
        distractors: ['Goodwill A/c', 'Revaluation A/c'],
        errors: [
          err([line(capAc(A), 'dr', (goodwill * ra) / s), line(capAc(B), 'dr', (goodwill * rb) / s), line(capAc(L), 'cr', (goodwill * (ra + rb)) / s)], 'Used each continuing partner’s own share of the whole goodwill.', `They pay only for ${L}’s ${share(f, f.out).toString()} share, in their gaining ratio.`, true),
          err([line('Goodwill A/c', 'dr', goodwill), ...shareLines(names, f.ratio, goodwill, 'cr')], 'Raised a Goodwill Account in the books.', 'Goodwill is not to appear in the books, so it is adjusted through the capital accounts.'),
        ],
      }),
      part('c5', {
        text: `(d) Journalise the settlement: ${rupees(paid)} is paid to ${L} by cheque and the balance is transferred to ${L}’s loan account.`,
        conventions: [BY_CHEQUE, WHOLE],
        explanation: `${L}’s account closes at ${rupees(due)}: ${rupees(paid)} is paid and ${rupees(due - paid)} becomes a loan.`,
        answer: [line(capAc(L), 'dr', due), line('Bank A/c', 'cr', paid), line(loanAc(L), 'cr', due - paid)],
        narration: `Being the amount due to ${L} settled partly by cheque and the balance transferred to the loan account.`,
        distractors: [executorAc(L), 'Cash A/c'],
        errors: [
          err([line(capAc(L), 'dr', paid), line('Bank A/c', 'cr', paid)], 'Recorded only the cash paid.', `${L}’s capital account must be closed; the rest becomes a loan.`, true),
          err([line(capAc(L), 'dr', cap), line('Bank A/c', 'cr', paid), line(loanAc(L), 'cr', cap - paid)], 'Settled only the opening capital.', `${L}’s capital has also been credited with the reserve, the revaluation profit and goodwill.`),
        ],
      }),
    ];
    if (items.some((x) => x === null)) return null;
    return {
      prompt: rich(`${firmSentence(f)} ${L} retires on ${date}. Using the figures below, journalise the four parts.`, [
        factsTable([
          [`Balance of ${L}’s capital account, before adjustments`, rupees(cap)],
          ['General Reserve', rupees(reserve)],
          ['Profit on revaluation', rupees(reval)],
          ['Goodwill of the firm', rupees(goodwill)],
        ]),
      ]),
      conventions: [KEEP_OLD_RATIO, NO_GOODWILL_AC, BY_CHEQUE, FY_END, WHOLE],
      hints: ['Reserves and revaluation results go to all the partners in the old ratio.', `${A} and ${B} pay for ${L}’s share of goodwill in their gaining ratio.`, `Add every credit to ${L}’s opening capital before settling.`],
      working: [
        { title: `${L}’s share`, text: `${share(f, f.out).toString()} of the reserve, the revaluation profit and the goodwill` },
        { title: 'Amount due', text: `${rupees(cap)} + ${rupees(reserve * so)} + ${rupees(reval * so)} + ${rupees(credit)} = ${rupees(due)}` },
      ],
      explanation: `The reserve and revaluation profit are shared by all three partners, ${A} and ${B} pay ${L} ${rupees(credit)} for goodwill, and the ${rupees(due)} due to ${L} is settled by ${rupees(paid)} paid by cheque and a loan of ${rupees(due - paid)}.`,
      items: items as EntryQuestion[],
    };
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null || q.items.length !== 4) return false;
    const L = f.partners[f.out] ?? '';
    const [a, b] = others(f.out);
    const s = sumOf(f.ratio);
    const t = (i: number) => f.ratio[i] ?? 0;
    const cap = factAmount(q, `Balance of ${L}’s capital account`);
    const reserve = factAmount(q, 'General Reserve');
    const reval = factAmount(q, 'Profit on revaluation');
    const goodwill = factAmount(q, 'Goodwill of the firm');
    const paid = Number((/(₹ [\d,]+) is paid to/.exec(q.items[3]?.prompt.text ?? '')?.[1] ?? '').replace(/[^\d]/g, ''));
    const toAll = (x: number) => f.partners.map((n, i) => line(capAc(n), 'cr', (x * t(i)) / s));
    // Each continuing partner pays goodwill × (new share − old share).
    const gainOf = (i: number) => t(i) / (t(a) + t(b)) - t(i) / s;
    const due = cap + ((reserve + reval + goodwill) * t(f.out)) / s;
    const want: EntryLine[][] = [
      [line('General Reserve A/c', 'dr', reserve), ...toAll(reserve)],
      [line('Revaluation A/c', 'dr', reval), ...toAll(reval)],
      [line(capAc(f.partners[a] ?? ''), 'dr', goodwill * gainOf(a)), line(capAc(f.partners[b] ?? ''), 'dr', goodwill * gainOf(b)), line(capAc(L), 'cr', (goodwill * t(f.out)) / s)],
      [line(capAc(L), 'dr', due), line('Bank A/c', 'cr', paid), line(loanAc(L), 'cr', due - paid)],
    ];
    return (
      q.items.every((item, i) => item.kind === 'entry' && entryOk(item, (want[i] ?? []).map((l) => ({ ...l, amount: Math.round(l.amount) })))) &&
      want.flat().every((l) => isWhole(l.amount)) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- set: a full retirement (exam length)

const SET_FULL = 'A18.set-full-retirement';
const SET_FULL_VERSION = 1;

function formatItem(setId: string, version: number, seed: number, n: number, conceptId: string, marks: number, body: FormatBody): FormatQuestion {
  return {
    id: `gen:${setId}:${version}:${seed}#${n}`,
    templateId: setId,
    topicId: TOPIC,
    conceptId,
    kind: 'format',
    difficulty: 'complex',
    marks,
    prompt: body.prompt,
    conventions: body.conventions,
    hints: [],
    working: [],
    explanation: body.explanation,
    title: body.title,
    columns: body.columns,
    labels: body.labels,
    answer: body.answer,
    alternatives: body.alternatives,
    errors: body.errors,
  };
}

interface Retirement {
  f: Firm;
  bs: { creditors: number; reserve: number; caps: number[]; building: number; machinery: number; stock: number; debtors: number; bank: number };
  changes: Change[];
  goodwill: number;
  paid: number;
}

const BS_ASSETS = ['Building', 'Machinery', 'Stock', 'Debtors', 'Bank'] as const;

/** Balance sheet table before the retirement: liabilities and assets side by side. */
function balanceSheetTable(r: Retirement, date: string): Table {
  const L = [
    ['Creditors', r.bs.creditors],
    ['General Reserve', r.bs.reserve],
    ...r.f.partners.map((n, i) => [`${n}’s Capital`, r.bs.caps[i] ?? 0] as [string, number]),
  ] as [string, number][];
  const A = [r.bs.building, r.bs.machinery, r.bs.stock, r.bs.debtors, r.bs.bank].map((v, i) => [BS_ASSETS[i] as string, v] as [string, number]);
  const total = sumOf(L.map(([, v]) => v));
  const rows = L.map(([l, v], i) => [l, rupees(v), A[i]?.[0] ?? '—', A[i] === undefined ? '—' : rupees(A[i][1])]);
  rows.push(['Total', rupees(total), 'Total', rupees(total)]);
  return table(['Liabilities', '₹', 'Assets', '₹'], rows, `Balance sheet on ${date}`);
}

/** Balance sheet after the retirement. */
function afterRows(partners: string[], ratio: number[], out: number, bs: Retirement['bs'], effects: Record<string, number>, provision: number, goodwill: number, paid: number): FormatRow[] {
  const s = sumOf(ratio);
  const [a, b] = others(out);
  const net = sumOf(Object.values(effects)) - provision;
  const credit = (goodwill * (ratio[out] ?? 0)) / s;
  const t = (i: number) => ratio[i] ?? 0;
  const capOf = (i: number) => (bs.caps[i] ?? 0) + ((bs.reserve + net) * t(i)) / s;
  const ka = capOf(a) - (credit * t(a)) / (t(a) + t(b));
  const kb = capOf(b) - (credit * t(b)) / (t(a) + t(b));
  const due = capOf(out) + credit;
  const L = partners[out] ?? '';
  const liab: FormatRow[] = [
    given({ label: 'Creditors', cells: [bs.creditors, null] }),
    ...(due - paid > 0 ? [{ label: loanAc(L), cells: [due - paid, null] }] : []),
    { label: `${partners[a]}’s Capital`, cells: [ka, null] },
    { label: `${partners[b]}’s Capital`, cells: [kb, null] },
  ];
  const assets: FormatRow[] = [
    { label: 'Building', cells: [null, bs.building + (effects['Building'] ?? 0)] },
    { label: 'Machinery', cells: [null, bs.machinery + (effects['Machinery'] ?? 0)] },
    { label: 'Stock', cells: [null, bs.stock + (effects['Stock'] ?? 0)] },
    { label: 'Debtors less provision for doubtful debts', cells: [null, bs.debtors - provision] },
    { label: 'Bank', cells: [null, bs.bank - paid] },
  ];
  const total = sumOf(assets.map((r) => r.cells[1] ?? 0));
  return [...liab, ...assets, totalRow([total, total])];
}

export const setFullRetirementTemplate: Template<SetQuestion> = {
  ...meta(SET_FULL, 'c5', 'set', 'complex', 10, SET_FULL_VERSION),
  generate(rng, ctx) {
    const f = firm(rng);
    if (f === null) return null;
    const [a, b] = stayers(f);
    const s = ratioSum(f);
    const grain = shareGrain(f);
    const caps = [0, 1, 2].map(() => amount(rng, 150000, 700000, 10000));
    const creditors = amount(rng, 60000, 400000, 1000);
    const reserve = amount(rng, 30000, 180000, grain);
    if (caps.some((x) => x === null) || creditors === null || reserve === null) return null;
    const totalLiab = creditors + reserve + sumOf(caps as number[]);
    // Assets: a bank balance first, then the rest split into building, machinery, debtors and stock.
    const bank = amount(rng, Math.max(100000, totalLiab * 0.12), totalLiab * 0.3, 1000);
    if (bank === null) return null;
    const rest = totalLiab - bank;
    const building = Math.round((rest * rng.int(40, 55)) / 100 / 10000) * 10000;
    const machinery = Math.round((rest * rng.int(15, 25)) / 100 / 10000) * 10000;
    const rate = rng.pick([5, 10]);
    const debtors = amount(rng, rest * 0.1, rest * 0.18, Math.max(1000, (grain * 100) / rate));
    if (debtors === null) return null;
    const stock = rest - building - machinery - debtors;
    if (stock < 30000) return null;
    const up = amount(rng, grain * 2, Math.min(300000, building * 0.25), grain);
    const down = amount(rng, grain, Math.min(120000, machinery * 0.2), grain);
    const stockDown = amount(rng, grain, Math.min(60000, stock * 0.15), grain);
    if (up === null || down === null || stockDown === null) return null;
    const provision = (debtors * rate) / 100;
    const changes: Change[] = [
      { item: 'Building', account: 'Building A/c', kind: 'asset-up', amount: up },
      { item: 'Machinery', account: 'Machinery A/c', kind: 'asset-down', amount: down },
      { item: 'Stock', account: 'Stock A/c', kind: 'asset-down', amount: stockDown },
      { item: 'Provision for doubtful debts', account: 'Provision for Doubtful Debts A/c', kind: 'provision', amount: provision, rate, debtors },
    ];
    const net = netOf(changes);
    if (net === 0 || !isWhole(provision) || !isWhole((provision * (f.ratio[0] ?? 0)) / s)) return null;
    const goodwill = amount(rng, 60000, 480000, lcm(1000, s * ((f.ratio[a] ?? 0) + (f.ratio[b] ?? 0))));
    if (goodwill === null) return null;
    const so = share(f, f.out).toNumber();
    const due = (caps[f.out] as number) + so * (reserve + net + goodwill);
    const paid = amount(rng, Math.round(due * 0.3), Math.min(Math.round(due * 0.7), bank - 10000), 10000);
    if (paid === null || !isWhole(due) || paid >= due) return null;
    const L = leaver(f);
    const [A, B] = [f.partners[a] ?? '', f.partners[b] ?? ''];
    const date = yearEnd(f.startYear);
    const r: Retirement = {
      f,
      bs: { creditors, reserve, caps: caps as number[], building, machinery, stock, debtors, bank },
      changes,
      goodwill,
      paid,
    };
    const c: CapitalCase = { caps: caps as number[], reserve, reval: net, goodwill, paid };
    const revalAnswer = revaluationRows(changes, f);
    const capAnswer = capitalRows(f.partners, f.ratio, f.out, c);
    const bsAnswer = afterRows(f.partners, f.ratio, f.out, r.bs, { Building: up, Machinery: -down, Stock: -stockDown }, provision, goodwill, paid);
    const conv = [KEEP_OLD_RATIO, NO_GOODWILL_AC, `The balance due to ${L} after the payment is transferred to ${L}’s loan account.`, WHOLE];
    const reval = formatBody(rng, {
      prompt: rich('(a) Prepare the Revaluation Account.'),
      conventions: ['Show each partner’s share of the result as a separate row.', WHOLE],
      hints: [],
      working: [],
      explanation: `The Revaluation Account shows a ${net > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(net))}, shared in the old ratio ${ratioText(f.ratio)}.`,
      title: 'Revaluation A/c',
      columns: DR_CR,
      answer: revalAnswer,
      alternatives: altsFor(revalAnswer.map((x) => x.label)),
      errors: revaluationErrors(changes, f),
      needed: revalAnswer.map((x) => x.label),
      distractors: [...flipped(revalAnswer)],
      balances: twoSidedBalances,
    });
    const capsBody = formatBody(rng, {
      prompt: rich(`(b) Prepare the partners’ capital accounts in columnar form, closing ${L}’s account.`),
      conventions: conv,
      hints: [],
      working: [],
      explanation: `${L}’s account closes at ${rupees(due)}: ${rupees(paid)} by cheque and ${rupees(due - paid)} to the loan account.`,
      title: 'Partners’ Capital Accounts',
      columns: f.partners.map((n) => `${n} ₹`),
      answer: capAnswer,
      alternatives: altsFor(capAnswer.map((x) => x.label)),
      errors: [
        err('By General Reserve A/c', `Left ${L} out of the reserve.`, `The reserve was built up while ${L} was a partner.`, true),
        err(`To ${capAc(L)}`, 'Debited the continuing partners with their own shares of the whole goodwill.', `They pay only for ${L}’s share, in their gaining ratio.`),
        err(`To ${loanAc(L)}`, `Left a balance in ${L}’s capital account.`, 'The unpaid part becomes a loan.'),
      ],
      needed: capAnswer.map((x) => x.label),
      distractors: ['By Bank A/c', `To ${executorAc(L)}`, 'By Goodwill A/c', net > 0 ? 'To Revaluation A/c' : 'By Revaluation A/c'],
      balances: (rows) => columnarBalances(rows, 3),
    });
    const bsBody = formatBody(rng, {
      prompt: rich(`(c) Prepare the balance sheet of ${A} and ${B} on ${date}, after the retirement.`),
      conventions: ['Show debtors net of the provision, as one figure.', WHOLE],
      hints: [],
      working: [],
      explanation: `Assets appear at their revalued figures and the bank balance is reduced by the ${rupees(paid)} paid; ${L}’s unpaid ${rupees(due - paid)} is a liability, and the capitals are those carried down.`,
      title: `Balance sheet of ${A} and ${B}`,
      columns: ['Liabilities ₹', 'Assets ₹'],
      answer: bsAnswer,
      alternatives: altsFor(bsAnswer.map((x) => x.label)),
      errors: [
        err('Bank', 'Left the bank balance unchanged.', `${rupees(paid)} was paid to ${L} by cheque.`, true),
        err('Debtors less provision for doubtful debts', 'Showed debtors without the new provision.', 'The provision is set against debtors in the balance sheet.'),
        err(loanAc(L), `Left out the amount still owed to ${L}.`, 'An amount owed to a former partner is a liability until paid.'),
      ],
      needed: bsAnswer.map((x) => x.label),
      distractors: ['General Reserve', `${L}’s Capital`, 'Goodwill', 'Revaluation A/c'],
      balances: twoSidedBalances,
    });
    if (reval === null || capsBody === null || bsBody === null) return null;
    const items = [
      formatItem(SET_FULL, SET_FULL_VERSION, ctx.seed, 1, 'c2', 3, reval),
      formatItem(SET_FULL, SET_FULL_VERSION, ctx.seed, 2, 'c5', 4, capsBody),
      formatItem(SET_FULL, SET_FULL_VERSION, ctx.seed, 3, 'c5', 3, bsBody),
    ];
    return {
      prompt: rich(
        `${firmSentence(f)} Their balance sheet is given below. ${L} retires on ${date} on these terms: the assets are revalued as shown, goodwill of the firm is valued as stated, and ${L} is paid the amount shown by cheque, the balance being left as a loan. Answer parts (a) to (c).`,
        [
          balanceSheetTable(r, date),
          changesTable(changes),
          factsTable([
            ['Goodwill of the firm', rupees(goodwill)],
            [`Paid to ${L} by cheque on ${date}`, rupees(paid)],
          ]),
        ],
      ),
      conventions: conv,
      hints: ['Revalue first: its result goes to all three partners in the old ratio, with the reserve.', `${A} and ${B} pay for ${L}’s share of goodwill in their old ratio.`, 'The balance sheet shows revalued assets, the reduced bank balance and the loan.'],
      working: [
        { title: 'Revaluation', text: `${net > 0 ? 'Profit' : 'Loss'} of ${rupees(Math.abs(net))}` },
        { title: `Amount due to ${L}`, text: rupees(due) },
        { title: 'Loan', text: `${rupees(due)} − ${rupees(paid)} = ${rupees(due - paid)}` },
      ],
      explanation: `After revaluation (${net > 0 ? 'profit' : 'loss'} ${rupees(Math.abs(net))}), the reserve and goodwill adjustments, ${L} is owed ${rupees(due)}; ${rupees(paid)} is paid and ${rupees(due - paid)} stays as a loan in the new balance sheet.`,
      items,
    };
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null || q.items.length !== 3) return false;
    const bs = q.prompt.tables?.[0]?.rows ?? [];
    const changeRows = q.prompt.tables?.[1]?.rows ?? [];
    const L = f.partners[f.out] ?? '';
    const liab = (label: string) => readAmount(bs.find((r) => r[0] === label)?.[1]);
    const asset = (label: string) => readAmount(bs.find((r) => r[2] === label)?.[3]);
    const caps = f.partners.map((n) => liab(`${n}’s Capital`));
    const effects: Record<string, number> = {};
    let provision = 0;
    for (const [item = '', cell = ''] of changeRows) {
      const e = printedEffect(item, cell);
      if (item === 'Provision for doubtful debts') provision = -e;
      else effects[item] = e;
    }
    const net = sumOf(Object.values(effects)) - provision;
    const goodwill = factAmount(q, 'Goodwill of the firm');
    const paid = factAmount(q, `Paid to ${L} by cheque`);
    const bsBefore = { creditors: liab('Creditors'), reserve: liab('General Reserve'), caps, building: asset('Building'), machinery: asset('Machinery'), stock: asset('Stock'), debtors: asset('Debtors'), bank: asset('Bank') };
    const [revalQ, capQ, bsQ] = q.items as FormatQuestion[];
    if (revalQ === undefined || capQ === undefined || bsQ === undefined) return false;
    return (
      formatOk(revalQ, revaluationRowsFrom(changeRows, f.partners, f.ratio), twoSidedBalances) &&
      formatOk(capQ, capitalRows(f.partners, f.ratio, f.out, { caps, reserve: bsBefore.reserve, reval: net, goodwill, paid }), (rows) => columnarBalances(rows, 3)) &&
      formatOk(bsQ, afterRows(f.partners, f.ratio, f.out, bsBefore, effects, provision, goodwill, paid), twoSidedBalances) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- set: accounts on a death (exam length)

const SET_DEATH = 'A18.set-full-death';
const SET_DEATH_VERSION = 1;

export const setFullDeathTemplate: Template<SetQuestion> = {
  ...meta(SET_DEATH, 'c8', 'set', 'complex', 10, SET_DEATH_VERSION),
  generate(rng, ctx) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const dc = deathCase(rng, f, true, 8);
    if (dc === null) return null;
    const { d, date } = dc;
    const L = leaver(f);
    const so = share(f, f.out);
    const { rows: capAnswer, due } = deathRows(f.partners, f.ratio, f.out, d);
    const m = 12 - d.months;
    const rates = [8, 9, 10, 12].filter((x) => isWhole(interestForMonths(due, x, m)));
    const agreed = rates.length > 0 && rng.bool(0.5);
    const rate = agreed ? rng.pick(rates) : 6;
    const interest = interestForMonths(due, rate, m);
    if (!(due > 0) || !isWhole(interest)) return null;
    const payment = amount(rng, Math.round(due * 0.3), Math.round(due * 0.6), 10000);
    if (payment === null) return null;
    const ye = yearEnd(f.startYear);
    const profit = (d.lastProfit * d.months * so.toNumber()) / 12;
    const numeric = numericBody({
      prompt: rich(`(a) Find ${L}’s share of profit up to the date of death.`),
      conventions: ['The share of profit up to the date of death is based on the previous year’s profit, on the basis of time.', WHOLE_RUPEES],
      hints: [],
      working: [],
      explanation: `${rupees(d.lastProfit)} × ${d.months}/12 × ${so.toString()} = ${rupees(profit)}.`,
      answer: profit,
      errors: [
        err(d.lastProfit * so.toNumber(), 'Gave a full year’s share.', `${L} was a partner for only ${months(d.months)} of the year.`, true),
        err((d.lastProfit * m * so.toNumber()) / 12, 'Counted the months after the death.', 'The share covers the months up to the date of death.'),
        err((d.lastProfit * d.months) / 12, `Gave the firm’s profit for the period instead of ${L}’s share.`, `${L} takes ${so.toString()} of it.`),
      ],
    });
    const capBody = formatBody(rng, {
      prompt: rich(`(b) Prepare ${L}’s capital account, transferring the balance to the executor’s account.`),
      conventions: [...DEATH_CONVENTIONS, PREMIUM_EXPENSE],
      hints: [],
      working: [],
      explanation: `${L}’s account closes with ${rupees(due)} owed to the estate.`,
      title: capAc(L),
      columns: DR_CR,
      answer: capAnswer,
      alternatives: altsFor(capAnswer.map((r) => r.label)),
      errors: [
        err('By Joint Life Policy A/c', `Credited the whole policy amount to ${L}.`, 'The policy belongs to the firm and its premiums were borne by all the partners, so the amount is shared in the old ratio.', true),
        err('By Profit and Loss Suspense A/c', 'Credited a full year’s share of profit.', `${L} was a partner for only ${months(d.months)} of the year.`),
        err(`To ${executorAc(L)}`, 'Did not deduct the drawings.', 'Drawings reduce what the firm owes the estate.'),
      ],
      needed: capAnswer.map((r) => r.label),
      distractors: ['To Profit and Loss Suspense A/c', `To ${loanAc(L)}`, 'By Goodwill A/c', 'To Joint Life Policy A/c'],
      balances: twoSidedBalances,
    });
    const exAnswer = [crRow(`By ${capAc(L)}`, due), crRow('By Interest A/c', interest), drRow('To Bank A/c', payment), drRow('To Balance c/d', due + interest - payment), totalRow([due + interest, due + interest])];
    const exBody = formatBody(rng, {
      prompt: rich(`(c) Prepare the executor’s account up to ${ye}, when ${rupees(payment)} is paid to the executor by cheque.`),
      conventions: [interestConvention(agreed, rate), SIMPLE_INTEREST, 'Interest is credited on 31 March, before the payment.', WHOLE],
      hints: [],
      working: [],
      explanation: `Interest for ${months(m)} at ${rate}% is ${rupees(interest)}; after the payment of ${rupees(payment)}, ${rupees(due + interest - payment)} is carried down.`,
      title: executorAc(L),
      columns: DR_CR,
      answer: exAnswer,
      alternatives: altsFor(exAnswer.map((r) => r.label)),
      errors: [
        err('By Interest A/c', 'Charged a full year’s interest.', `The amount has been due only since ${date}, ${months(m)} before the year end.`, true),
        err('To Balance c/d', 'Carried down the balance before adding the interest.', 'Interest is credited before the payment, so it is part of what is carried down.'),
      ],
      needed: exAnswer.map((r) => r.label),
      distractors: SCHEDULE_DISTRACTORS,
      balances: twoSidedBalances,
    });
    if (numeric === null || capBody === null || exBody === null) return null;
    const numItem: NumericQuestion = {
      id: `gen:${SET_DEATH}:${SET_DEATH_VERSION}:${ctx.seed}#1`,
      templateId: SET_DEATH,
      topicId: TOPIC,
      conceptId: 'c6',
      kind: 'numeric',
      difficulty: 'complex',
      marks: 2,
      ...numeric,
    };
    return {
      prompt: rich(
        `${firmSentence(f)} ${L} dies on ${date}. The firm holds a joint life policy, whose premiums it charges to the Profit and Loss Account; the amount shown below was received after the death. Using the figures below, answer parts (a) to (c).`,
        [factsTable(deathFacts(f, d, date))],
      ),
      conventions: [...DEATH_CONVENTIONS, PREMIUM_EXPENSE, FY_END],
      hints: [`${L}’s share of every firm-level figure is ${so.toString()}.`, 'The joint life policy amount is shared by all the partners in the old ratio.', `Interest on the executor’s balance runs from ${date} to ${ye}.`],
      working: [
        { title: 'Share of profit', text: `${rupees(d.lastProfit)} × ${d.months}/12 × ${so.toString()} = ${rupees(profit)}` },
        { title: 'Due to the executor', text: rupees(due) },
        { title: 'Interest to the year end', text: `${rupees(due)} × ${rate}% × ${m}/12 = ${rupees(interest)}` },
      ],
      explanation: `${L}’s capital account gathers ${L}’s shares of the reserve, goodwill, the policy and profit to the date of death, less drawings, and closes at ${rupees(due)}; the executor’s account then earns interest at ${rate}% until it is paid.`,
      items: [
        numItem,
        formatItem(SET_DEATH, SET_DEATH_VERSION, ctx.seed, 2, 'c8', 5, capBody),
        formatItem(SET_DEATH, SET_DEATH_VERSION, ctx.seed, 3, 'c8', 3, exBody),
      ],
    };
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const date = /dies on (\d{1,2} \p{L}+ \d{4})/u.exec(q.prompt.text)?.[1];
    if (f === null || date === undefined || q.items.length !== 3) return false;
    const L = f.partners[f.out] ?? '';
    const d = deathCaseFrom(q, L, date);
    const [numQ, capQ, exQ] = q.items as [NumericQuestion, FormatQuestion, FormatQuestion];
    const s = sumOf(f.ratio);
    const profit = ((d.lastProfit / 12) * d.months * (f.ratio[f.out] ?? 0)) / s;
    const capRows = deathRowsCheck(f.partners, f.ratio, f.out, d);
    const due = capRows.find((r) => r.label === `To ${executorAc(L)}`)?.cells[0] ?? NaN;
    const payment = Number((/when (₹ [\d,]+) is paid/.exec(exQ.prompt.text)?.[1] ?? '').replace(/[^\d]/g, ''));
    const rate = rateIn(exQ.conventions);
    const interest = due * (rate / 100) * ((12 - d.months) / 12);
    return (
      numQ.kind === 'numeric' &&
      near(numQ.answer, profit) &&
      formatOk(capQ, capRows, twoSidedBalances) &&
      formatOk(exQ, [crRow(`By ${capAc(L)}`, due), crRow('By Interest A/c', interest), drRow('To Bank A/c', payment), drRow('To Balance c/d', due + interest - payment), totalRow([due + interest, due + interest])], twoSidedBalances) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- long answers

type LongBody = Omit<LongQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

interface LongSpec {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((f: Firm) => string)[];
  steps: ((f: Firm) => string)[];
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
  version?: number;
}

function longTemplate(p: LongSpec): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length, p.version ?? 1),
    generate(rng): LongBody | null {
      const f = firm(rng);
      if (f === null) return null;
      return {
        prompt: rich(rng.pick(p.prompts)(f)),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((step) => ({ text: step(f), marks: 1 })),
      };
    },
    verify(q) {
      return (
        q.steps.length === p.checks.length &&
        q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) &&
        sumOf(q.steps.map((s) => s.marks)) === q.marks
      );
    },
  };
}

export const longRetirementAdjustmentsTemplate = longTemplate({
  id: 'A18.long-retirement-adjustments',
  conceptId: 'c5',
  difficulty: 'medium',
  prompts: [
    (f) => `${leaver(f)} is retiring from ${f.name}. Explain the adjustments the firm must make in its books on the retirement.`,
    (f) => `${firmSentence(f)} ${leaver(f)} is about to retire. Explain, point by point, how the retirement is dealt with in the accounts.`,
    (f) => `The partners of ${f.name} ask what has to be done in the books when ${leaver(f)} retires. Explain the adjustments.`,
  ],
  steps: [
    () => 'New and gaining ratio: decide how the continuing partners will share future profits; with nothing agreed they keep their old ratio, and each partner’s gain is the new share less the old share.',
    () => 'Revaluation: assets and liabilities are revalued through a Revaluation Account, and its profit or loss is shared by all the partners, the retiring one included, in the old ratio.',
    () => 'Goodwill: the retiring partner’s share of goodwill is credited to that partner and debited to the continuing partners in their gaining ratio; goodwill already in the books is first written off among all the partners in the old ratio.',
    () => 'Reserves and accumulated profits or losses: reserves and undistributed profits are credited, and accumulated losses debited, to all the partners in the old ratio.',
    () => 'Settlement: the balance of the retiring partner’s capital account is the amount due; it is paid at once, or transferred to a loan account and paid later with interest (6% a year when nothing is agreed), or partly each.',
  ],
  checks: [/^New and gaining ratio: .*new share less the old share/, /^Revaluation: .*old ratio/, /^Goodwill: .*gaining ratio/, /^Reserves and accumulated profits or losses: .*old ratio/, /^Settlement: .*loan account/],
  hints: ['Think of the order: ratio, values, goodwill, reserves, then paying the partner.', 'For each, say which ratio is used and who is credited.'],
  working: 'Give one point for each adjustment: the ratios, revaluation, goodwill, reserves, and settling the amount due.',
  explanation: 'On a retirement the firm settles the new and gaining ratios, revalues assets and liabilities, adjusts goodwill through the gaining partners, shares reserves in the old ratio, and pays or lends back the amount due.',
});

export const longDeathAdjustmentsTemplate = longTemplate({
  id: 'A18.long-death-adjustments',
  conceptId: 'c8',
  difficulty: 'complex',
  prompts: [
    (f) => `${leaver(f)}, a partner in ${f.name}, has died during the year. Besides the adjustments made on a retirement, explain the further matters the firm must deal with in its books.`,
    (f) => `${firmSentence(f)} ${leaver(f)} dies part-way through the year. Explain the adjustments that arise on a death but not on a retirement at the year end.`,
  ],
  steps: [
    () => 'Profit up to the date of death: the deceased partner’s share is estimated on the basis of time (past profit for the months elapsed) or of sales (sales to the date of death at last year’s rate of profit), as the deed says, and credited through a Profit and Loss Suspense Account.',
    () => 'Interest and drawings to the date of death: interest on capital and on drawings, if the deed provides for them, are worked only up to the date of death.',
    () => 'Life policies: the amount received on a joint life policy, or the claim on separate policies, is credited to all the partners, the deceased included, in the old ratio when the premiums have been charged as an expense.',
    () => 'Executor’s account: the balance of the deceased partner’s capital account is transferred to the executor’s account, because the amount is now owed to the estate.',
    () => 'Payment and interest: the executor is paid as agreed, at once or in instalments, with interest on the unpaid balance at the agreed rate, or 6% a year when nothing is agreed.',
  ],
  checks: [/^Profit up to the date of death: .*time.*sales/, /^Interest and drawings to the date of death: /, /^Life policies: .*old ratio/, /^Executor’s account: .*executor’s account/, /^Payment and interest: .*6% a year/],
  hints: ['A death usually happens during the year, so think about the part-year.', 'Think about life policies and about who is now owed the money.'],
  working: 'Give one point for each matter: the part-year profit, interest and drawings to the date, life policies, the executor’s account, and payment with interest.',
  explanation: 'A death adds the part-year profit share, items worked to the date of death, the life policy amounts, and the executor’s account with its payment and interest.',
});

// ---------------------------------------------------------------- export

export const formatTemplates: Template[] = [
  formatRevaluationTemplate,
  formatCapitalAccountsTemplate,
  formatLoanScheduleTemplate,
  formatExecutorAccountTemplate,
  formatDeceasedCapitalTemplate,
  setJournaliseRetirementTemplate,
  setFullRetirementTemplate,
  setFullDeathTemplate,
  longRetirementAdjustmentsTemplate,
  longDeathAdjustmentsTemplate,
];
