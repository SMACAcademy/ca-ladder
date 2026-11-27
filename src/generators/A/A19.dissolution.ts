/**
 * A19 templates (part 1): what dissolution is (c1), the order of settlement (c2), the Realisation Account
 * (c3), closing the books (c4) and the winding up of an LLP (c9). The Realisation Account is built side by
 * side in `generate`; each `verify` reads the printed figures back and finds the result item by item, as a
 * gain or loss on each asset and liability, or from the cash account.
 */
import type { EntryQuestion, FormatQuestion, FormatRow, LongQuestion, NumericQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import { lcm } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { entryBody, entryOk, line, near, numericBody, sumOf, type Body } from '../shared/accountsBody';
import {
  BY_BANK,
  DR_CR,
  PL_RATIO,
  SIGNED_RESULT,
  amount,
  capAc,
  columnarBalances,
  crRow,
  drRow,
  err,
  fact,
  factAmount,
  factsTable,
  firm,
  firmFrom,
  firmSentence,
  given,
  ledgerBody,
  ledgerOk,
  loanAc,
  meta,
  partOf,
  ratioSum,
  signedRupees,
  tfTemplate,
  totalRow,
  twoSidedBalances,
  type Firm,
  type TfEntry,
} from './A19.shared';
import { WHOLE, WHOLE_RUPEES, near as closeTo, ratioText, readAmount, rupees, rupeesIn, yearEnd } from './partnership.shared';

const NUM_MARKS = { easy: 2, medium: 3, complex: 4 } as const;

// ---------------------------------------------------------------- the dissolution case

const ASSETS = ['Machinery', 'Furniture', 'Debtors'] as const;

export interface Case {
  f: Firm;
  date: string;
  caps: number[];
  reserve: number;
  creditors: number;
  /** Index of the partner who has lent to the firm, or -1. */
  lender: number;
  loan: number;
  machinery: number;
  furniture: number;
  stock: number;
  debtors: number;
  provision: number;
  bank: number;
  realised: Record<(typeof ASSETS)[number], number>;
  /** Index of the partner who takes over the stock, and the agreed value. */
  taker: number;
  stockValue: number;
  creditorsPaid: number;
  expenses: number;
}

/** A multiple of `grain` near `share` of `x`, at least one grain. */
const near_ = (x: number, share: number, grain: number) => Math.max(grain, Math.round((x * share) / grain) * grain);

export function buildCase(rng: Rng): Case | null {
  const f = firm(rng);
  const g = lcm(1000, ratioSum(f));
  const caps = [0, 1, 2].map(() => amount(rng, 180000, 720000, g * Math.ceil(10000 / g)));
  const reserve = amount(rng, 30000, 150000, g);
  const creditors = amount(rng, 60000, 300000, g);
  const hasLoan = rng.bool(0.5);
  const loan = hasLoan ? amount(rng, 40000, 150000, g) : 0;
  if (caps.some((c) => c === null) || reserve === null || creditors === null || loan === null) return null;
  const capitals = caps as number[];
  const total = sumOf(capitals) + reserve + creditors + loan;
  const bank = near_(total, rng.int(4, 9) / 100, g);
  const debtors = near_(total, rng.int(12, 18) / 100, g);
  const provision = near_(debtors, rng.pick([0.04, 0.05, 0.08]), g);
  const stock = near_(total, rng.int(14, 20) / 100, g);
  const furniture = near_(total, rng.int(8, 12) / 100, g);
  const machinery = total - bank - debtors + provision - stock - furniture;
  if (machinery < 60000) return null;
  const sold = (book: number) => near_(book, rng.int(75, 112) / 100, g);
  const realised = { Machinery: sold(machinery), Furniture: sold(furniture), Debtors: near_(debtors, rng.int(84, 97) / 100, g) };
  const stockValue = sold(stock);
  const discount = amount(rng, g, Math.max(g, creditors * 0.08), g);
  const expenses = amount(rng, Math.min(5000, g), 30000, g);
  if (discount === null || expenses === null) return null;
  const c: Case = {
    f,
    date: yearEnd(f.startYear),
    caps: capitals,
    reserve,
    creditors,
    lender: hasLoan ? rng.int(0, 2) : -1,
    loan,
    machinery,
    furniture,
    stock,
    debtors,
    provision,
    bank,
    realised,
    taker: rng.int(0, 2),
    stockValue,
    creditorsPaid: creditors - discount,
    expenses,
  };
  if (realisationResult(c) === 0 || closing(c).some((x) => x <= 0)) return null;
  return c;
}

const bookAssets = (c: Case) => c.machinery + c.furniture + c.stock + c.debtors;
const cashRealised = (c: Case) => c.realised.Machinery + c.realised.Furniture + c.realised.Debtors;

/** Credits less debits of the Realisation Account. */
export function realisationResult(c: Case): number {
  return c.creditors + c.provision + cashRealised(c) + c.stockValue - bookAssets(c) - c.creditorsPaid - c.expenses;
}

/** What each partner is paid at the end. */
export function closing(c: Case): number[] {
  const result = realisationResult(c);
  return c.caps.map((cap, i) => cap + partOf(c.reserve + result, c.f.ratio, i) - (i === c.taker ? c.stockValue : 0));
}

/** The balance sheet before dissolution: gross debtors with the provision shown against them. */
function balanceSheet(c: Case): Table {
  const L: [string, number][] = [
    ['Creditors', c.creditors],
    ...(c.lender >= 0 ? [[`${c.f.partners[c.lender]}’s Loan`, c.loan] as [string, number]] : []),
    ['General Reserve', c.reserve],
    ...c.f.partners.map((n, i) => [`${n}’s Capital`, c.caps[i] ?? 0] as [string, number]),
  ];
  const A: [string, string][] = [
    ['Machinery', rupees(c.machinery)],
    ['Furniture', rupees(c.furniture)],
    ['Stock', rupees(c.stock)],
    ['Debtors', rupees(c.debtors)],
    ['Less: Provision for doubtful debts', `(${rupees(c.provision)})`],
    ['Bank', rupees(c.bank)],
  ];
  const total = sumOf(L.map(([, v]) => v));
  const rows = Array.from({ length: Math.max(L.length, A.length) }, (_, i) => {
    const l = L[i];
    const a = A[i];
    return [l?.[0] ?? '—', l === undefined ? '—' : rupees(l[1]), a?.[0] ?? '—', a?.[1] ?? '—'];
  });
  rows.push(['Total', rupees(total), 'Total', rupees(total)]);
  return table(['Liabilities', '₹', 'Assets', '₹'], rows, `Balance sheet on ${c.date}`);
}

const realisationFacts = (c: Case) =>
  factsTable([
    ['Machinery realised', rupees(c.realised.Machinery)],
    ['Furniture realised', rupees(c.realised.Furniture)],
    ['Debtors realised', rupees(c.realised.Debtors)],
    [`Stock taken over by ${c.f.partners[c.taker]} at`, rupees(c.stockValue)],
    ['Creditors settled for', rupees(c.creditorsPaid)],
    ['Realisation expenses paid', rupees(c.expenses)],
  ]);

/** The case as printed in a prompt. */
export function readCase(q: { prompt: { text: string; tables?: Table[] } }): Case | null {
  const ff = firmFrom(q.prompt.text);
  const bs = q.prompt.tables?.[0]?.rows ?? [];
  if (ff === null || bs.length === 0) return null;
  const liab = (label: string) => readAmount(bs.find((r) => r[0] === label)?.[1]);
  const asset = (label: string) => readAmount(bs.find((r) => r[2] === label)?.[3]);
  const lender = ff.partners.findIndex((n) => bs.some((r) => r[0] === `${n}’s Loan`));
  const taker = ff.partners.findIndex((n) => fact(q, `Stock taken over by ${n}`) !== undefined);
  return {
    f: { name: '', partners: ff.partners as Firm['partners'], ratio: ff.ratio as Firm['ratio'], startYear: 0 },
    date: '',
    caps: ff.partners.map((n) => liab(`${n}’s Capital`)),
    reserve: liab('General Reserve'),
    creditors: liab('Creditors'),
    lender,
    loan: lender >= 0 ? liab(`${ff.partners[lender]}’s Loan`) : 0,
    machinery: asset('Machinery'),
    furniture: asset('Furniture'),
    stock: asset('Stock'),
    debtors: asset('Debtors'),
    provision: asset('Less: Provision for doubtful debts'),
    bank: asset('Bank'),
    realised: { Machinery: factAmount(q, 'Machinery realised'), Furniture: factAmount(q, 'Furniture realised'), Debtors: factAmount(q, 'Debtors realised') },
    taker,
    stockValue: factAmount(q, `Stock taken over by ${ff.partners[taker]}`),
    creditorsPaid: factAmount(q, 'Creditors settled for'),
    expenses: factAmount(q, 'Realisation expenses paid'),
  };
}

/** The result worked item by item: the gain or loss on each asset and liability, less the expenses. */
function resultByItems(c: Case): number {
  return (
    c.realised.Machinery - c.machinery +
    (c.realised.Furniture - c.furniture) +
    (c.stockValue - c.stock) +
    (c.realised.Debtors - (c.debtors - c.provision)) +
    (c.creditors - c.creditorsPaid) -
    c.expenses
  );
}

export function realisationRows(c: Case): FormatRow[] {
  const result = realisationResult(c);
  const shares = c.f.partners.map((_, i) => partOf(Math.abs(result), c.f.ratio, i));
  const taker = c.f.partners[c.taker] ?? '';
  return [
    given(drRow('To Machinery A/c', c.machinery)),
    drRow('To Furniture A/c', c.furniture),
    drRow('To Stock A/c', c.stock),
    drRow('To Debtors A/c', c.debtors),
    drRow('To Bank A/c (creditors paid)', c.creditorsPaid),
    drRow('To Bank A/c (expenses)', c.expenses),
    ...(result > 0 ? c.f.partners.map((n, i) => drRow(`To ${capAc(n)} (profit)`, shares[i] ?? 0)) : []),
    crRow('By Creditors A/c', c.creditors),
    crRow('By Provision for Doubtful Debts A/c', c.provision),
    crRow('By Bank A/c (assets realised)', cashRealised(c)),
    crRow(`By ${capAc(taker)} (stock taken over)`, c.stockValue),
    ...(result < 0 ? c.f.partners.map((n, i) => crRow(`By ${capAc(n)} (loss)`, shares[i] ?? 0)) : []),
    totalRow([0, 0]),
  ].map((r, _, all) => {
    if (!r.subtotal) return r;
    const side = sumOf(all.filter((x) => !x.subtotal).map((x) => x.cells[0] ?? 0));
    return totalRow([side, side]);
  });
}

export function capitalRows(c: Case): FormatRow[] {
  const result = realisationResult(c);
  const res = c.f.partners.map((_, i) => partOf(Math.abs(result), c.f.ratio, i));
  const pay = closing(c);
  const by = (i: number) => (c.caps[i] ?? 0) + partOf(c.reserve, c.f.ratio, i) + (result > 0 ? (res[i] ?? 0) : 0);
  return [
    { label: 'To Realisation A/c (stock taken over)', cells: [0, 1, 2].map((i) => (i === c.taker ? c.stockValue : null)) },
    ...(result < 0 ? [{ label: 'To Realisation A/c (loss)', cells: res }] : []),
    { label: 'To Bank A/c', cells: pay },
    given({ label: 'By Balance b/d', cells: c.caps }),
    { label: 'By General Reserve A/c', cells: [0, 1, 2].map((i) => partOf(c.reserve, c.f.ratio, i)) },
    ...(result > 0 ? [{ label: 'By Realisation A/c (profit)', cells: res }] : []),
    { ...totalRow([0, 1, 2].map(by)) },
  ];
}

const REALISATION_HINTS = [
  'Debit the assets at gross book value and the amounts paid; credit the liabilities, the provision and the amounts received.',
  'Cash, the reserve and the capitals stay out of this account.',
  'The balancing figure goes to the partners in the profit-sharing ratio.',
];

export const realisationErrors = (c: Case) => {
  const taker = c.f.partners[c.taker] ?? '';
  return [
    err('To Debtors A/c', 'Transferred debtors net of the provision.', 'Debtors go across at the gross figure, and the provision goes to the credit side as a separate item.', true),
    err(`By ${capAc(taker)} (stock taken over)`, 'Left the stock taken over out of the account.', 'An asset taken over by a partner is credited at the agreed value, and the partner’s capital account is debited.'),
    err('To Bank A/c (creditors paid)', 'Debited the creditors at book value.', 'The debit is what was actually paid; book value is on the credit side.'),
  ];
};

export const formatRealisationTemplate: Template<FormatQuestion> = {
  ...meta('A19.format-realisation', 'c3', 'format', 'medium', 5),
  generate(rng) {
    const c = buildCase(rng);
    if (c === null) return null;
    const result = realisationResult(c);
    const answer = realisationRows(c);
    return ledgerBody(rng, {
      prompt: rich(`${firmSentence(c.f)} They dissolve the firm on ${c.date}. Prepare the Realisation Account from the details below.`, [balanceSheet(c), realisationFacts(c)]),
      conventions: [PL_RATIO, 'Show each partner’s share of the result as a separate row.', WHOLE],
      hints: REALISATION_HINTS,
      working: [
        { title: 'Result', text: `The account shows a ${result > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(result))}.` },
        { title: 'Shares', text: `Shared in the ratio ${ratioText(c.f.ratio)}.` },
      ],
      explanation: `The Realisation Account closes with a ${result > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(result))}, shared in the ratio ${ratioText(c.f.ratio)}.`,
      title: 'Realisation A/c',
      columns: DR_CR,
      answer,
      errors: realisationErrors(c),
      distractors: ['To Bank A/c (balance)', 'To General Reserve A/c', 'By General Reserve A/c', 'By Bank A/c (opening balance)', 'To Provision for Doubtful Debts A/c'],
      check: twoSidedBalances,
    });
  },
  verify(q) {
    const c = readCase(q);
    if (c === null) return false;
    return near(resultByItems(c), realisationResult(c)) && twoSidedBalances(q.answer) && ledgerOk(q, realisationRows(c));
  },
};

export const formatCapitalAccountsTemplate: Template<FormatQuestion> = {
  ...meta('A19.format-capital-accounts', 'c4', 'format', 'complex', 6),
  generate(rng) {
    const c = buildCase(rng);
    if (c === null) return null;
    const result = realisationResult(c);
    const pay = closing(c);
    const answer = capitalRows(c);
    return ledgerBody(rng, {
      prompt: rich(
        `${firmSentence(c.f)} They dissolve the firm on ${c.date}. The Realisation Account shows a ${result > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(result))}. Prepare the partners’ capital accounts in columnar form, closing them by payment from the bank.`,
        [balanceSheet(c), realisationFacts(c)],
      ),
      conventions: [PL_RATIO, BY_BANK, c.lender >= 0 ? 'The partner’s loan is repaid before the capitals, and is not part of the capital account.' : 'No partner has lent money to the firm.', WHOLE],
      hints: ['Credit the opening balances and each partner’s share of the reserve.', 'Bring in the result on realisation and the stock taken over.', 'The amount paid is the balancing figure of each column.'],
      working: [
        { title: 'Reserve', text: `${rupees(c.reserve)} shared in the ratio ${ratioText(c.f.ratio)}.` },
        { title: 'Paid to partners', text: c.f.partners.map((n, i) => `${n} ${rupees(pay[i] ?? 0)}`).join('; ') },
      ],
      explanation: `After the reserve, the result on realisation and the stock taken over, the partners are paid ${c.f.partners.map((n, i) => `${n} ${rupees(pay[i] ?? 0)}`).join(', ')}.`,
      title: 'Partners’ Capital Accounts',
      columns: c.f.partners.map((n) => `${n} ₹`),
      answer,
      errors: [
        err('By General Reserve A/c', 'Shared the reserve in the capital ratio.', 'A reserve is an accumulated profit, so it follows the profit-sharing ratio.', true),
        err('To Realisation A/c (stock taken over)', 'Did not charge the partner with the stock taken over.', 'A partner who takes an asset has received value, so the capital account is debited.'),
      ],
      distractors: ['To General Reserve A/c', 'By Bank A/c', result > 0 ? 'To Realisation A/c (loss)' : 'By Realisation A/c (profit)', 'By Realisation A/c (stock taken over)'],
      check: (rows) => columnarBalances(rows, 3),
    });
  },
  verify(q) {
    const c = readCase(q);
    if (c === null || !columnarBalances(q.answer, 3)) return false;
    // Cash route: what is left in the bank after every outside payment is what the partners receive.
    const cashLeft = c.bank + cashRealised(c) - c.creditorsPaid - c.expenses - c.loan;
    const pay = q.answer.find((r) => r.label === 'To Bank A/c')?.cells ?? [];
    return near(sumOf(pay.map((x) => x ?? 0)), cashLeft) && ledgerOk(q, capitalRows(c));
  },
};

// ---------------------------------------------------------------- c3: realisation result

/** Assets of a small case, as printed. */
const SMALL_ASSETS = ['Land and building', 'Plant', 'Vehicles', 'Stock', 'Debtors'];

export const realisationProfitTemplate: Template<NumericQuestion> = {
  ...meta('A19.realisation-profit', 'c3', 'numeric', 'easy', NUM_MARKS.easy),
  generate(rng) {
    const f = firm(rng);
    const g = 1000;
    const names = rng.shuffle(SMALL_ASSETS).slice(0, 3);
    const books = names.map(() => amount(rng, 80000, 400000, 5000));
    const creditors = amount(rng, 40000, 200000, 2000);
    const expenses = amount(rng, 4000, 20000, g);
    if (books.some((b) => b === null) || creditors === null || expenses === null) return null;
    const book = sumOf(books as number[]);
    const realised = Math.round((book * rng.int(82, 114)) / 100 / g) * g;
    const paid = creditors - (amount(rng, 0, creditors * 0.1, g) ?? 0);
    const result = realised + creditors - book - paid - expenses;
    if (result === 0) return null;
    return numericBody({
      prompt: rich(`${firmSentence(f)} They dissolve the firm. Find the profit or loss on realisation.`, [
        factsTable([
          ...names.map((n, i) => [`${n} at book value`, rupees(books[i] as number)] as [string, string]),
          ['Total realised from these assets', rupees(realised)],
          ['Creditors at book value', rupees(creditors)],
          ['Paid to creditors', rupees(paid)],
          ['Realisation expenses', rupees(expenses)],
        ]),
      ]),
      conventions: [SIGNED_RESULT, WHOLE_RUPEES],
      hints: ['Debit: assets at book value, amounts paid to creditors, expenses.', 'Credit: creditors at book value, amounts realised.'],
      working: [
        { title: 'Debit side', text: `${rupees(book)} + ${rupees(paid)} + ${rupees(expenses)} = ${rupees(book + paid + expenses)}` },
        { title: 'Credit side', text: `${rupees(creditors)} + ${rupees(realised)} = ${rupees(creditors + realised)}` },
        { title: 'Result', text: signedRupees(result) },
      ],
      explanation: `The credit side less the debit side is ${signedRupees(result)}: a ${result > 0 ? 'profit' : 'loss'} on realisation.`,
      answer: result,
      signed: true,
      display: signedRupees(result),
      errors: [
        err(result + expenses, 'Left out the realisation expenses.', 'Expenses of dissolution are debited to the Realisation Account.', true),
        err(result + paid, 'Left out the payment to creditors.', 'The creditors were credited at book value, so what they were paid must be debited.'),
        err(realised - book, 'Compared only the assets with what they fetched.', 'Any saving on creditors and the expenses are part of the result as well.'),
        err(-result, 'Got the sign the wrong way round.', 'A credit side bigger than the debit side is a profit.'),
      ],
    });
  },
  verify(q) {
    const book = (q.prompt.tables?.[0]?.rows ?? []).filter((r) => (r[0] ?? '').endsWith('at book value') && !(r[0] ?? '').startsWith('Creditors')).reduce((a, r) => a + readAmount(r[1]), 0);
    const assetGain = factAmount(q, 'Total realised') - book;
    const saving = factAmount(q, 'Creditors at book value') - factAmount(q, 'Paid to creditors');
    return closeTo(q.answer, assetGain + saving - factAmount(q, 'Realisation expenses'));
  },
};

export const realisationAdjustedTemplate: Template<NumericQuestion> = {
  ...meta('A19.realisation-adjusted', 'c3', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    const taker = f.partners[rng.int(0, 2)] ?? '';
    const assets = amount(rng, 500000, 1500000, 10000);
    const debtors = amount(rng, 100000, 300000, 5000);
    const provision = amount(rng, 5000, 20000, 1000);
    const creditors = amount(rng, 100000, 400000, 5000);
    const unrecorded = amount(rng, 10000, 60000, 1000);
    const claim = amount(rng, 5000, 40000, 1000);
    const expenses = amount(rng, 4000, 20000, 1000);
    if (assets === null || debtors === null || provision === null || creditors === null || unrecorded === null || claim === null || expenses === null) return null;
    const realised = Math.round((assets * rng.int(80, 105)) / 100 / 1000) * 1000;
    const debtorsIn = Math.round((debtors * rng.int(85, 98)) / 100 / 1000) * 1000;
    const taken = Math.round((assets * rng.int(5, 10)) / 100 / 1000) * 1000;
    const proceeds = realised - taken;
    const result = provision + creditors + proceeds + debtorsIn + taken + unrecorded - assets - debtors - creditors - claim - expenses;
    if (result === 0 || proceeds <= 0) return null;
    return numericBody({
      prompt: rich(`${firmSentence(f)} They dissolve the firm. Find the profit or loss on realisation.`, [
        factsTable([
          ['Assets other than debtors and bank, at book value', rupees(assets)],
          ['Cash received for those assets', rupees(proceeds)],
          [`Part of those assets taken over by ${taker} at`, rupees(taken)],
          ['Debtors, gross', rupees(debtors)],
          ['Provision for doubtful debts', rupees(provision)],
          ['Received from debtors', rupees(debtorsIn)],
          ['Creditors at book value, paid in full', rupees(creditors)],
          ['Asset not in the books, sold for', rupees(unrecorded)],
          ['Liability not in the books, paid', rupees(claim)],
          ['Realisation expenses', rupees(expenses)],
        ]),
      ]),
      conventions: [SIGNED_RESULT, 'Assets are transferred at book value, and debtors at the gross figure.', WHOLE_RUPEES],
      hints: ['The provision is a credit in the Realisation Account.', 'An asset taken over by a partner counts as realised at the agreed value.', 'An asset or liability not in the books still passes through this account when it is settled.'],
      working: [
        { title: 'Assets', text: `${rupees(proceeds)} + ${rupees(taken)} − ${rupees(assets)} = ${signedRupees(proceeds + taken - assets)}` },
        { title: 'Debtors', text: `${rupees(debtorsIn)} + ${rupees(provision)} − ${rupees(debtors)} = ${signedRupees(debtorsIn + provision - debtors)}` },
        { title: 'Unrecorded items and expenses', text: `${rupees(unrecorded)} − ${rupees(claim)} − ${rupees(expenses)} = ${signedRupees(unrecorded - claim - expenses)}` },
        { title: 'Result', text: signedRupees(result) },
      ],
      explanation: `Item by item, the assets, debtors, unrecorded items and expenses together give ${signedRupees(result)}.`,
      answer: result,
      signed: true,
      display: signedRupees(result),
      errors: [
        err(result - taken, 'Left out the asset taken over by the partner.', 'The agreed value is credited to the Realisation Account and debited to the partner’s capital account.', true),
        err(result - provision, 'Left out the provision for doubtful debts.', 'Debtors go across gross, so the provision must be credited to the account.'),
        err(result - unrecorded, 'Left out the asset not in the books.', 'What an unrecorded asset fetches is a gain on realisation.'),
        err(result + claim, 'Left out the liability not in the books.', 'Paying an unrecorded liability is a cost of closing the firm, debited to the Realisation Account.'),
      ],
    });
  },
  verify(q) {
    const t = fact(q, 'Part of those assets') !== undefined;
    const taken = (q.prompt.tables?.[0]?.rows ?? []).find((r) => (r[0] ?? '').startsWith('Part of those assets'))?.[1];
    const gains =
      factAmount(q, 'Cash received') + readAmount(taken) - factAmount(q, 'Assets other than') +
      (factAmount(q, 'Received from debtors') - (factAmount(q, 'Debtors, gross') - factAmount(q, 'Provision for doubtful debts'))) +
      factAmount(q, 'Asset not in the books') - factAmount(q, 'Liability not in the books') - factAmount(q, 'Realisation expenses');
    return t && closeTo(q.answer, gains);
  },
};

// ---------------------------------------------------------------- c3: entries

export const entryTransferTemplate: Template<EntryQuestion> = {
  ...meta('A19.entry-transfer', 'c3', 'entry', 'easy', 2),
  generate(rng) {
    const f = firm(rng);
    const stock = amount(rng, 80000, 300000, 1000);
    const debtors = amount(rng, 60000, 240000, 1000);
    const provision = amount(rng, 3000, 15000, 1000);
    const creditors = amount(rng, 50000, 250000, 1000);
    const bank = amount(rng, 20000, 90000, 1000);
    if (stock === null || debtors === null || provision === null || creditors === null || bank === null) return null;
    const assets = rng.bool();
    const facts = factsTable([
      ['Stock', rupees(stock)],
      ['Debtors, gross', rupees(debtors)],
      ['Provision for doubtful debts', rupees(provision)],
      ['Creditors', rupees(creditors)],
      ['Bank', rupees(bank)],
    ]);
    const answer = assets
      ? [line('Realisation A/c', 'dr', stock + debtors), line('Stock A/c', 'cr', stock), line('Debtors A/c', 'cr', debtors)]
      : [line('Creditors A/c', 'dr', creditors), line('Provision for Doubtful Debts A/c', 'dr', provision), line('Realisation A/c', 'cr', creditors + provision)];
    return entryBody(rng, {
      prompt: rich(`${firmSentence(f)} They dissolve the firm. These are the balances. Pass the journal entry to transfer ${assets ? 'the assets' : 'the outside liabilities and the provision'} to the Realisation Account.`, [facts]),
      conventions: ['Bank stays in its own account and closes last.', WHOLE],
      hints: assets ? ['Which side of the Realisation Account takes the assets?', 'Debtors go across at the gross figure.'] : ['Which side of the Realisation Account takes the liabilities?', 'The provision goes across with them.'],
      working: [{ title: 'Entry', text: assets ? `Debit Realisation A/c ${rupees(stock + debtors)}; credit Stock A/c and Debtors A/c.` : `Debit Creditors A/c and Provision for Doubtful Debts A/c; credit Realisation A/c ${rupees(creditors + provision)}.` }],
      explanation: assets
        ? 'Assets other than cash and bank are moved to the debit of the Realisation Account at book value, gross of any provision.'
        : 'Outside liabilities and provisions against assets are moved to the credit of the Realisation Account at book figures.',
      answer,
      narration: assets ? 'Being assets transferred to the Realisation Account.' : 'Being liabilities and the provision transferred to the Realisation Account.',
      distractors: ['Bank A/c', 'General Reserve A/c', ...(assets ? ['Provision for Doubtful Debts A/c'] : ['Debtors A/c'])],
      errors: assets
        ? [
            err([line('Realisation A/c', 'dr', stock + debtors - provision), line('Stock A/c', 'cr', stock), line('Debtors A/c', 'cr', debtors - provision)], 'Transferred debtors net of the provision.', 'The gross figure closes the Debtors Account; the provision has its own transfer.', true),
            err([line('Realisation A/c', 'dr', stock + debtors + bank), line('Stock A/c', 'cr', stock), line('Debtors A/c', 'cr', debtors), line('Bank A/c', 'cr', bank)], 'Transferred the bank balance too.', 'Cash and bank are not realised, so they stay out.'),
          ]
        : [
            err([line('Creditors A/c', 'dr', creditors), line('Realisation A/c', 'cr', creditors)], 'Left the provision out.', 'A provision against an asset is transferred to the credit of the Realisation Account.', true),
            err([line('Realisation A/c', 'dr', creditors + provision), line('Creditors A/c', 'cr', creditors), line('Provision for Doubtful Debts A/c', 'cr', provision)], 'Reversed the entry.', 'Liabilities have credit balances, so they are closed by a debit.'),
          ],
    });
  },
  verify(q) {
    const [stock, debtors, provision, creditors] = ['Stock', 'Debtors, gross', 'Provision', 'Creditors'].map((l) => factAmount(q, l)) as [number, number, number, number];
    const assets = q.prompt.text.includes('transfer the assets');
    return entryOk(
      q,
      assets
        ? [line('Realisation A/c', 'dr', stock + debtors), line('Stock A/c', 'cr', stock), line('Debtors A/c', 'cr', debtors)]
        : [line('Creditors A/c', 'dr', creditors), line('Provision for Doubtful Debts A/c', 'dr', provision), line('Realisation A/c', 'cr', creditors + provision)],
    );
  },
};

type Takeover = 'asset' | 'liability' | 'expense' | 'unrecorded';

const expectedTakeover = (kind: Takeover, n: string, x: number) => {
  switch (kind) {
    case 'asset':
      return [line(capAc(n), 'dr', x), line('Realisation A/c', 'cr', x)];
    case 'liability':
    case 'expense':
      return [line('Realisation A/c', 'dr', x), line(capAc(n), 'cr', x)];
    case 'unrecorded':
      return [line('Bank A/c', 'dr', x), line('Realisation A/c', 'cr', x)];
  }
};

const TAKEOVER: Record<Takeover, (n: string, x: string) => string> = {
  asset: (n, x) => `${n} takes over a delivery van at an agreed value of ${x}.`,
  liability: (n, x) => `${n} agrees to pay a bill of ${x} owed by the firm, which has been transferred to the Realisation Account.`,
  expense: (n, x) => `${n} pays the dissolution expenses of ${x} personally.`,
  unrecorded: (_, x) => `A patent that was never recorded in the books is sold for ${x}, received by cheque.`,
};

export const entryTakeoverTemplate: Template<EntryQuestion> = {
  ...meta('A19.entry-takeover', 'c3', 'entry', 'medium', 3),
  generate(rng) {
    const f = firm(rng);
    const n = f.partners[rng.int(0, 2)] ?? '';
    const x = amount(rng, 10000, 120000, 1000);
    if (x === null) return null;
    const kind = rng.pick<Takeover>(['asset', 'liability', 'expense', 'unrecorded']);
    const answer = expectedTakeover(kind, n, x);
    const flipped = answer.map((l) => line(l.account, l.side === 'dr' ? 'cr' : 'dr', l.amount));
    return entryBody(rng, {
      prompt: rich(`${firmSentence(f)} During the dissolution of the firm: ${TAKEOVER[kind](n, rupees(x))} Pass the journal entry.`),
      conventions: [BY_BANK, WHOLE],
      hints: ['Does this add to the gains or to the costs of realisation?', 'Which account stands for the person, or the bank, on the other side?'],
      working: [{ title: 'Entry', text: `Debit ${answer[0]?.account} and credit ${answer[1]?.account} with ${rupees(x)}.` }],
      explanation:
        kind === 'asset'
          ? `${n} has received value, so ${capAc(n)} is debited; the Realisation Account gets credit as if the asset had been sold.`
          : kind === 'unrecorded'
            ? 'An unrecorded asset is not in the books, so what it fetches is a gain, credited to the Realisation Account.'
            : `${n} has met a cost of the firm, so the Realisation Account is debited and ${capAc(n)} is credited.`,
      answer,
      narration: kind === 'unrecorded' ? 'Being an unrecorded asset sold.' : kind === 'asset' ? `Being an asset taken over by ${n}.` : `Being a payment on behalf of the firm made by ${n}.`,
      distractors: ['Cash A/c', 'Profit and Loss A/c', ...(kind === 'unrecorded' ? [capAc(n)] : ['Bank A/c'])],
      errors: [
        err(flipped, 'Reversed the entry.', 'Decide who gives value and who gets it: the side that gets value is debited.', true),
        err([line(kind === 'unrecorded' ? 'Bank A/c' : capAc(n), 'dr', x), line('Profit and Loss A/c', 'cr', x)], 'Used the Profit and Loss Account.', 'After dissolution, every gain or cost of realisation passes through the Realisation Account.'),
      ],
    });
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    const x = rupeesIn(q.prompt.text)[0];
    const n = f?.partners.find((p) => new RegExp(`: ${p} `).test(q.prompt.text));
    const kind: Takeover | undefined = q.prompt.text.includes('takes over') ? 'asset' : q.prompt.text.includes('agrees to pay') ? 'liability' : q.prompt.text.includes('pays the dissolution') ? 'expense' : q.prompt.text.includes('never recorded') ? 'unrecorded' : undefined;
    if (x === undefined || kind === undefined || (kind !== 'unrecorded' && n === undefined)) return false;
    return entryOk(q, expectedTakeover(kind, n ?? '', x));
  },
};

const REALISATION_TF: TfEntry[] = [
  { text: 'When {firm} is dissolved, the bank balance is transferred to the Realisation Account with the other assets.', answer: false, reason: 'Cash and bank are not realised; they stay in their own account, which receives what is realised and pays what is due.', mistake: 'Treated cash as an asset to be realised.', why: 'Only assets that have to be turned into money go to the Realisation Account.' },
  { text: 'When {firm} is dissolved, a debit balance of the Profit and Loss Account is transferred to the Realisation Account.', answer: false, reason: 'An accumulated loss is not realised; it is shared directly through the capital accounts in the profit-sharing ratio.', mistake: 'Put an accumulated loss in the Realisation Account.', why: 'That account deals with what assets and liabilities fetch, not past results.' },
  { text: 'A provision for doubtful debts is transferred to the credit of the Realisation Account.', answer: true, reason: 'Debtors go across at the gross figure, so the provision against them is credited to the account.', mistake: 'Thought the provision stays out.', why: 'Leaving it out would overstate the loss on debtors.' },
  { text: 'Expenses of realisation paid by {firm} are debited to the Realisation Account.', answer: true, reason: 'Realisation expenses are a cost of closing the firm, so they reduce the gain on realisation.', mistake: 'Thought the expenses are credited.', why: 'A cost goes to the debit side.' },
  { text: 'An asset not in the books of {firm}, sold on dissolution, is credited to the Realisation Account with the amount received.', answer: true, reason: 'What an unrecorded asset fetches is a gain, so the Realisation Account is credited.', mistake: 'Thought only recorded assets pass through the account.', why: 'Every gain on closing the firm passes through this account.' },
  { text: 'If goodwill does not appear in the balance sheet of {firm} and nothing is received for it, an entry is still needed to record it on dissolution.', answer: false, reason: 'Goodwill not in the books needs no entry unless something is received for it or a partner takes it over.', mistake: 'Raised goodwill on dissolution.', why: 'There is nothing to transfer and nothing has been realised.' },
  { text: 'Goodwill appearing in the balance sheet of {firm} is transferred to the Realisation Account like any other asset.', answer: true, reason: 'Goodwill in the books has been paid for, so it is treated like any other asset and moved to the debit side.', mistake: 'Thought goodwill is written off to the capital accounts.', why: 'On dissolution it is realised, or lost, with the other assets.' },
  { text: 'The General Reserve of {firm} is transferred to the credit of the Realisation Account.', answer: false, reason: 'A reserve is an accumulated profit, so it goes straight to the capital accounts in the profit-sharing ratio.', mistake: 'Put the reserve in the Realisation Account.', why: 'A reserve is owed to the partners, not realised.' },
];

export const tfRealisationTemplate = tfTemplate({
  id: 'A19.tf-realisation',
  conceptId: 'c3',
  difficulty: 'medium',
  pool: REALISATION_TF,
  hints: ['Is this item something to be realised or paid off?', 'Accumulated profits and losses go directly to the partners.'],
});

// ---------------------------------------------------------------- c4: closing entries and the final payment

type Closing = 'reserve' | 'loss-balance' | 'result' | 'loan';

export const entryClosingTemplate: Template<EntryQuestion> = {
  ...meta('A19.entry-closing', 'c4', 'entry', 'easy', 2),
  generate(rng) {
    const f = firm(rng);
    const g = lcm(1000, ratioSum(f));
    const x = amount(rng, 30000, 240000, g);
    if (x === null) return null;
    const kind = rng.pick<Closing>(['reserve', 'loss-balance', 'result', 'loan']);
    const parts = f.partners.map((_, i) => partOf(x, f.ratio, i));
    const lender = f.partners[rng.int(0, 2)] ?? '';
    const caps = (side: 'dr' | 'cr') => f.partners.map((n, i) => line(capAc(n), side, parts[i] ?? 0));
    const answer =
      kind === 'reserve'
        ? [line('General Reserve A/c', 'dr', x), ...caps('cr')]
        : kind === 'loss-balance'
          ? [...caps('dr'), line('Profit and Loss A/c', 'cr', x)]
          : kind === 'result'
            ? [line('Realisation A/c', 'dr', x), ...caps('cr')]
            : [line(loanAc(lender), 'dr', x), line('Bank A/c', 'cr', x)];
    const prompts: Record<Closing, string> = {
      reserve: `The General Reserve of ${rupees(x)} is to be closed.`,
      'loss-balance': `The debit balance of ${rupees(x)} in the Profit and Loss Account is to be closed.`,
      result: `The Realisation Account shows a profit of ${rupees(x)}, which is to be closed.`,
      loan: `The loan of ${rupees(x)} from ${lender} is repaid by cheque.`,
    };
    return entryBody(rng, {
      prompt: rich(`${firmSentence(f)} On the dissolution of the firm: ${prompts[kind]} Pass the journal entry.`),
      conventions: [BY_BANK, WHOLE],
      hints: kind === 'loan' ? ['A partner’s loan stands apart from capital.', 'Close the loan by a debit.'] : ['This is shared among the partners.', 'Which ratio applies to profits and losses?'],
      working: [{ title: 'Entry', text: kind === 'loan' ? `Debit ${loanAc(lender)} and credit Bank A/c.` : `The amount is shared in the ratio ${ratioText(f.ratio)}.` }],
      explanation: kind === 'loan' ? 'A loan from a partner is repaid before capital, and the loan account is closed.' : `The item belongs to the partners and is shared in the ratio ${ratioText(f.ratio)}.`,
      answer,
      narration: 'Being the balance closed on dissolution.',
      distractors: ['Cash A/c', ...(kind === 'loan' ? [capAc(lender)] : ['Realisation A/c', 'Bank A/c']).filter((a) => !answer.some((l) => l.account === a))],
      errors:
        kind === 'loan'
          ? [
              err([line(capAc(lender), 'dr', x), line('Bank A/c', 'cr', x)], 'Debited the capital account.', 'A loan is kept apart from capital and has its own account to close.', true),
              err([line('Bank A/c', 'dr', x), line(loanAc(lender), 'cr', x)], 'Reversed the entry.', 'Paying off a liability debits it.'),
            ]
          : [
              err(answer.map((l) => line(l.account, l.side === 'dr' ? 'cr' : 'dr', l.amount)), kind === 'result' ? 'Treated the profit as a loss.' : 'Reversed the entry.', kind === 'loss-balance' ? 'A debit balance is an accumulated loss, so it is debited to the partners.' : 'Amounts owed to the partners are credited to their capital accounts.', true),
              err(answer.map((l) => (l.account.includes('Capital') ? line(l.account, l.side, x / 3) : l)), 'Shared the amount equally.', 'Profits and losses follow the profit-sharing ratio.'),
              ...(kind === 'result' ? [] : [err(kind === 'reserve' ? [line('General Reserve A/c', 'dr', x), line('Realisation A/c', 'cr', x)] : [line('Realisation A/c', 'dr', x), line('Profit and Loss A/c', 'cr', x)], 'Sent the item through the Realisation Account.', 'Accumulated profits and losses go straight to the capital accounts.')]),
            ],
    });
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    const x = rupeesIn(q.prompt.text)[0];
    if (f === null || x === undefined) return false;
    const s = sumOf(f.ratio);
    const caps = (side: 'dr' | 'cr') => f.partners.map((n, i) => line(capAc(n), side, (x * (f.ratio[i] ?? 0)) / s));
    if (q.prompt.text.includes('General Reserve of')) return entryOk(q, [line('General Reserve A/c', 'dr', x), ...caps('cr')]);
    if (q.prompt.text.includes('debit balance')) return entryOk(q, [...caps('dr'), line('Profit and Loss A/c', 'cr', x)]);
    if (q.prompt.text.includes('shows a profit')) return entryOk(q, [line('Realisation A/c', 'dr', x), ...caps('cr')]);
    const lender = /loan of ₹ [\d,]+ from (\p{L}+)/u.exec(q.prompt.text)?.[1];
    return lender !== undefined && entryOk(q, [line(loanAc(lender), 'dr', x), line('Bank A/c', 'cr', x)]);
  },
};

export const finalPaymentTemplate: Template<NumericQuestion> = {
  ...meta('A19.final-payment', 'c4', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const c = buildCase(rng);
    if (c === null) return null;
    const who = rng.int(0, 2);
    const n = c.f.partners[who] ?? '';
    const result = realisationResult(c);
    const pay = closing(c)[who] ?? 0;
    const took = who === c.taker ? c.stockValue : 0;
    const resShare = partOf(result, c.f.ratio, who);
    const resvShare = partOf(c.reserve, c.f.ratio, who);
    const cap = c.caps[who] ?? 0;
    return numericBody({
      prompt: rich(`${firmSentence(c.f)} They dissolve the firm on ${c.date}. The Realisation Account shows a ${result > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(result))}. Find the amount paid to ${n} to close ${n}’s capital account.`, [balanceSheet(c), realisationFacts(c)]),
      conventions: [PL_RATIO, BY_BANK, WHOLE_RUPEES],
      hints: [`Start from ${n}’s capital and add ${n}’s share of the reserve.`, 'Bring in the share of the result on realisation.', 'Deduct anything taken over; a partner’s loan is settled separately.'],
      working: [
        { title: 'Shares', text: `Reserve ${rupees(resvShare)}; result on realisation ${signedRupees(resShare)}${took > 0 ? `; stock taken over ${rupees(took)}` : ''}` },
        { title: 'Amount paid', text: `${rupees(cap)} + ${rupees(resvShare)} ${resShare < 0 ? '−' : '+'} ${rupees(Math.abs(resShare))}${took > 0 ? ` − ${rupees(took)}` : ''} = ${rupees(pay)}` },
      ],
      explanation: `${n}’s capital account closes with ${rupees(pay)} to pay.`,
      answer: pay,
      errors: [
        err(pay - resvShare, 'Left out the share of the reserve.', 'The reserve is an accumulated profit and belongs to the partners.', true),
        err(pay - resShare, 'Left out the result on realisation.', 'Each partner takes a share of the profit or loss on realisation.'),
        err(pay - 2 * resShare, `Treated the ${result > 0 ? 'profit as a loss' : 'loss as a profit'}.`, 'A profit is credited to the capital account and a loss is debited.'),
        err(who === c.taker ? pay + took : pay - c.stockValue, who === c.taker ? 'Did not charge the stock taken over.' : 'Charged this partner with stock another partner took.', 'Only the partner who takes the stock is debited with it.'),
      ],
    });
  },
  verify(q) {
    const c = readCase(q);
    const who = c?.f.partners.findIndex((n) => q.prompt.text.includes(`paid to ${n} `)) ?? -1;
    if (c === null || who < 0) return false;
    const s = sumOf(c.f.ratio);
    const r = c.f.ratio[who] ?? 0;
    return closeTo(q.answer, (c.caps[who] ?? 0) + ((c.reserve + resultByItems(c)) * r) / s - (who === c.taker ? c.stockValue : 0));
  },
};

// ---------------------------------------------------------------- c2: order of settlement

const ORDER_TF: TfEntry[] = [
  { text: 'On the settlement of accounts of {firm}, a loan given by {a} is repaid before the partners’ capitals.', answer: true, reason: 'Under Section 48(b), third-party debts come first, then partners’ advances, and only then capital.', mistake: 'Treated the loan as part of capital.', why: 'An advance is distinct from capital and ranks ahead of it.' },
  { text: 'On the settlement of accounts of {firm}, a loan given by {a} is repaid before the firm’s creditors, because {a} is an owner.', answer: false, reason: 'Under Section 48(b), debts to third parties are paid first; a partner’s advance comes after them.', mistake: 'Put the partner ahead of outsiders.', why: 'Outsiders rank first.' },
  { text: 'Any surplus left after {firm} has repaid its debts, advances and capitals is divided in the ratio of the capitals.', answer: false, reason: 'Under Section 48(b)(iv), the residue is divided in the proportions in which the partners share profits.', mistake: 'Used the capital ratio for the surplus.', why: 'The residue follows the profit-sharing ratio.' },
  { text: 'A deficiency of capital in {firm} is borne by the partners in the proportion in which they share profits.', answer: true, reason: 'Under Section 48(a), losses, including deficiencies of capital, are met in the profit-sharing proportions.', mistake: 'Shared the deficiency in the capital ratio.', why: 'A deficiency of capital is a loss, and losses follow the profit-sharing ratio.' },
  { text: 'Losses of {firm} are met first out of capital, then out of profits.', answer: false, reason: 'Under Section 48(a), losses are paid first out of profits, next out of capital, and lastly by the partners individually.', mistake: 'Took the order the wrong way round.', why: 'Profits are used before capital is touched.' },
  { text: 'The order of settlement in Section 48 applies unless the partners of {firm} have agreed otherwise.', answer: true, reason: 'Section 48 applies subject to agreement by the partners.', mistake: 'Thought the partners cannot vary the order.', why: 'The partners’ mutual rights can be changed by agreement among them.' },
];

export const tfOrderTemplate = tfTemplate({
  id: 'A19.tf-order',
  conceptId: 'c2',
  difficulty: 'easy',
  pool: ORDER_TF,
  hints: ['Outsiders first, then partners as lenders, then partners as owners.', 'Profits and losses follow the profit-sharing ratio.'],
});

export const capitalAvailableTemplate: Template<NumericQuestion> = {
  ...meta('A19.capital-available', 'c2', 'numeric', 'easy', NUM_MARKS.easy),
  generate(rng) {
    const f = firm(rng);
    const lender = f.partners[rng.int(0, 2)] ?? '';
    const bank = amount(rng, 500000, 1800000, 5000);
    const creditors = amount(rng, 100000, 400000, 5000);
    const wages = amount(rng, 10000, 60000, 1000);
    const loan = amount(rng, 40000, 200000, 5000);
    if (bank === null || creditors === null || wages === null || loan === null) return null;
    const left = bank - creditors - wages - loan;
    return numericBody({
      prompt: rich(`${firmSentence(f)} After the assets of the firm are sold, the amounts below are known. Find the amount left to repay the partners’ capitals.`, [
        factsTable([
          ['Cash in hand after selling the assets', rupees(bank)],
          [`Loan from ${lender}`, rupees(loan)],
          ['Creditors', rupees(creditors)],
          ['Wages unpaid', rupees(wages)],
        ]),
      ]),
      conventions: ['The partners have made no agreement that varies Section 48.', 'Nothing else is payable.', WHOLE_RUPEES],
      hints: ['Debts to third parties are paid first.', 'A partner’s loan is paid before capital.'],
      working: [{ title: 'In order', text: `${rupees(bank)} − ${rupees(creditors + wages)} − ${rupees(loan)} = ${rupees(left)}` }],
      explanation: `Third parties take ${rupees(creditors + wages)} and ${lender} takes back the loan of ${rupees(loan)}, leaving ${rupees(left)} for capital.`,
      answer: left,
      errors: [
        err(left + loan, 'Treated the partner’s loan as capital.', 'An advance is repaid ahead of capital, so it is not part of what is left for capital.', true),
        err(left + wages, 'Left out the unpaid wages.', 'Wages owed are a debt to third parties, paid first.'),
        err(left + creditors, 'Left out the creditors.', 'Creditors are paid first of all.'),
        err(left + creditors + wages + loan, 'Deducted nothing.', 'Outsiders and partners’ advances rank ahead of capital.'),
      ],
    });
  },
  verify(q) {
    const loanRow = (q.prompt.tables?.[0]?.rows ?? []).find((r) => (r[0] ?? '').startsWith('Loan from'));
    return closeTo(q.answer + readAmount(loanRow?.[1]) + factAmount(q, 'Creditors') + factAmount(q, 'Wages unpaid'), factAmount(q, 'Cash in hand'));
  },
};

export const rateableAdvancesTemplate: Template<NumericQuestion> = {
  ...meta('A19.rateable-advances', 'c2', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    const [i, j] = rng.shuffle([0, 1, 2]) as [number, number, number];
    const [ta, tb] = rng.pick([[3, 2], [2, 1], [4, 1], [3, 1], [5, 3]] as const);
    const unit = amount(rng, 20000, 60000, 5000);
    if (unit === null) return null;
    const [advA, advB] = [unit * ta, unit * tb];
    const total = advA + advB;
    const cash = (ta + tb) * 1000 * rng.int(Math.ceil((total * 0.45) / ((ta + tb) * 1000)), Math.floor((total * 0.85) / ((ta + tb) * 1000)));
    const creditors = amount(rng, 100000, 400000, 5000);
    if (creditors === null) return null;
    const [A, B] = [f.partners[i] ?? '', f.partners[j] ?? ''];
    const paid = (cash * ta) / (ta + tb);
    const rA = f.ratio[i] ?? 0;
    const rB = f.ratio[j] ?? 0;
    return numericBody({
      prompt: rich(`${firmSentence(f)} On dissolution the firm has ${rupees(cash + creditors)} in cash after selling all its assets. It owes creditors ${rupees(creditors)}. ${A} has an advance of ${rupees(advA)} in the firm and ${B} an advance of ${rupees(advB)}. Find the amount paid to ${A} on account of the advance.`),
      conventions: ['The partners have made no agreement that varies Section 48.', 'The advances are distinct from capital.', WHOLE_RUPEES],
      hints: ['Creditors are paid in full first.', 'What is left does not cover the advances, so they are paid rateably.'],
      working: [
        { title: 'Left for advances', text: `${rupees(cash + creditors)} − ${rupees(creditors)} = ${rupees(cash)}` },
        { title: 'Rateably', text: `${rupees(cash)} × ${rupees(advA)} / ${rupees(total)} = ${rupees(paid)}` },
      ],
      explanation: `The ${rupees(cash)} left after creditors is shared in proportion to the advances, so ${A} gets ${rupees(paid)}.`,
      answer: paid,
      errors: [
        err(Math.min(advA, cash), `Paid ${A} first.`, 'Advances rank equally, so they are paid rateably.', true),
        err((cash * rA) / (rA + rB), 'Shared the cash in the profit-sharing ratio.', 'Advances are repaid in proportion to the amounts advanced.'),
        err(cash / 2, 'Shared the cash equally.', 'Advances are repaid rateably, in proportion to the amounts advanced.'),
        err(((cash + creditors) * ta) / (ta + tb), 'Did not pay the creditors first.', 'Third-party debts rank ahead of partners’ advances.'),
      ],
    });
  },
  verify(q) {
    const m = /has ₹ ([\d,]+) in cash/.exec(q.prompt.text);
    const [cashAll, creditors, advA, advB] = rupeesIn(q.prompt.text);
    if (!m || cashAll === undefined || creditors === undefined || advA === undefined || advB === undefined) return false;
    // Pay out at the rate per rupee of advance.
    const rate = (cashAll - creditors) / (advA + advB);
    return rate < 1 && closeTo(q.answer, rate * advA);
  },
};

interface Shortfall {
  f: Firm;
  caps: number[];
  left: number;
  loss: number;
  shares: number[];
}

function shortfall(rng: Rng): Shortfall | null {
  const f = firm(rng);
  const s = ratioSum(f);
  const caps = [0, 1, 2].map(() => amount(rng, 200000, 700000, 10000)) as number[];
  if (caps.some((c) => c === null)) return null;
  const total = sumOf(caps);
  const g = lcm(1000, s);
  const loss = amount(rng, total * 0.1, total * 0.3, g);
  if (loss === null) return null;
  const shares = f.ratio.map((r) => (loss * r) / s);
  if (caps.some((c, i) => c - (shares[i] ?? 0) <= 0)) return null;
  return { f, caps, left: total - loss, loss, shares };
}

export const capitalShortfallTemplate: Template<NumericQuestion> = {
  ...meta('A19.capital-shortfall', 'c2', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const c = shortfall(rng);
    if (c === null) return null;
    const who = rng.int(0, 2);
    const n = c.f.partners[who] ?? '';
    const cap = c.caps[who] ?? 0;
    const answer = cap - (c.shares[who] ?? 0);
    const total = sumOf(c.caps);
    return numericBody({
      prompt: rich(`${firmSentence(c.f)} On dissolution, after paying all outsiders, ${rupees(c.left)} is left. The partners’ capitals are shown below. Find the amount paid to ${n}.`, [
        factsTable(c.f.partners.map((p, i) => [`${p}’s capital`, rupees(c.caps[i] ?? 0)])),
      ]),
      conventions: ['The partners have made no agreement that varies Section 48.', 'All partners are solvent.', WHOLE_RUPEES],
      hints: ['The shortfall is a loss.', 'Share the loss in the profit-sharing ratio, then deduct each share from the capital.'],
      working: [
        { title: 'Deficiency of capital', text: `${rupees(total)} − ${rupees(c.left)} = ${rupees(c.loss)}` },
        { title: `${n}’s share of it`, text: `${rupees(c.loss)} × ${c.f.ratio[who]}/${sumOf(c.f.ratio)} = ${rupees(c.shares[who] ?? 0)}` },
        { title: 'Amount paid', text: `${rupees(cap)} − ${rupees(c.shares[who] ?? 0)} = ${rupees(answer)}` },
      ],
      explanation: `The capitals exceed the cash by ${rupees(c.loss)}. That deficiency is a loss, shared in the ratio ${ratioText(c.f.ratio)}, so ${n} receives ${rupees(answer)}.`,
      answer,
      errors: [
        err((c.left * cap) / total, 'Shared the cash in the ratio of the capitals.', 'A deficiency of capital is a loss, and Section 48(a) shares it in the profit-sharing ratio.', true),
        err(partOf(c.left, c.f.ratio, who), 'Shared the cash in the profit-sharing ratio.', 'Each partner first has a claim for capital; only the deficiency is shared in that ratio.'),
        err(cap, 'Paid the capital in full.', 'There is not enough cash; the deficiency must be borne.'),
        err(cap - c.loss / 3, 'Shared the deficiency equally.', 'Losses follow the profit-sharing ratio.'),
      ],
    });
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    const left = rupeesIn(q.prompt.text)[0];
    const who = f?.partners.findIndex((n) => q.prompt.text.includes(`paid to ${n}.`)) ?? -1;
    if (f === null || left === undefined || who < 0) return false;
    const caps = f.partners.map((n) => factAmount(q, `${n}’s capital`));
    const perUnitLoss = (sumOf(caps) - left) / sumOf(f.ratio);
    return closeTo(q.answer, (caps[who] ?? 0) - perUnitLoss * (f.ratio[who] ?? 0));
  },
};

export const formatSettlementOrderTemplate: Template<FormatQuestion> = {
  ...meta('A19.format-settlement-order', 'c2', 'format', 'medium', 5, 2),
  generate(rng) {
    const c = shortfall(rng);
    if (c === null) return null;
    const lender = c.f.partners[rng.int(0, 2)] ?? '';
    const creditors = amount(rng, 100000, 400000, 5000);
    const loan = amount(rng, 40000, 200000, 5000);
    if (creditors === null || loan === null) return null;
    const cash = c.left + creditors + loan;
    const total = sumOf(c.caps);
    const answer: FormatRow[] = [
      { label: 'Creditors', cells: [creditors, creditors] },
      { label: `${lender}’s loan`, cells: [loan, loan] },
      ...c.f.partners.map((n, i) => ({ label: `${n}’s capital`, cells: [c.caps[i] ?? 0, (c.caps[i] ?? 0) - (c.shares[i] ?? 0)] })),
      totalRow([creditors + loan + total, cash]),
    ];
    return ledgerBody(rng, {
      prompt: rich(`${firmSentence(c.f)} On dissolution all the assets are sold, leaving ${rupees(cash)} in cash. Show how the cash is applied, in the order the law lays down: what is due and what is paid to each claimant.`, [
        factsTable([['Creditors', rupees(creditors)], [`${lender}’s loan`, rupees(loan)], ...c.f.partners.map((p, i) => [`${p}’s capital`, rupees(c.caps[i] ?? 0)] as [string, string])]),
      ]),
      conventions: ['The partners have made no agreement that varies Section 48.', 'All partners are solvent, and none owes anything to the firm.', WHOLE],
      hints: ['Pay creditors, then the partner’s loan.', 'Whatever is short of the capitals is a loss, shared in the profit-sharing ratio.'],
      working: [
        { title: 'Left for capitals', text: `${rupees(cash)} − ${rupees(creditors)} − ${rupees(loan)} = ${rupees(c.left)}` },
        { title: 'Deficiency', text: `${rupees(total)} − ${rupees(c.left)} = ${rupees(c.loss)}, shared in the ratio ${ratioText(c.f.ratio)}` },
      ],
      explanation: `Creditors and ${lender}’s loan are paid in full. The capitals then bear the deficiency of ${rupees(c.loss)} in the ratio ${ratioText(c.f.ratio)}.`,
      title: 'Application of cash on dissolution',
      columns: ['Due ₹', 'Paid ₹'],
      answer,
      errors: [
        err(`${c.f.partners[0]}’s capital`, 'Shared the cash in the ratio of the capitals.', 'A deficiency of capital is a loss, shared in the profit-sharing ratio.', true),
        err(`${lender}’s loan`, 'Counted the loan with capital.', 'A partner’s advance ranks ahead of capital and is paid in full here.'),
      ],
      distractors: ['Realisation A/c', 'General Reserve', 'Goodwill'],
      check: (rows) => {
        const body = rows.filter((r) => !r.subtotal);
        const t = rows.at(-1);
        return t?.subtotal === true && near(sumOf(body.map((r) => r.cells[0] ?? 0)), t.cells[0] ?? NaN) && near(sumOf(body.map((r) => r.cells[1] ?? 0)), t.cells[1] ?? NaN);
      },
    });
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    const cash = rupeesIn(q.prompt.text)[0];
    if (f === null || cash === undefined) return false;
    const creditors = factAmount(q, 'Creditors');
    const lender = f.partners.find((n) => fact(q, `${n}’s loan`) !== undefined) ?? '';
    const loan = factAmount(q, `${lender}’s loan`);
    const caps = f.partners.map((n) => factAmount(q, `${n}’s capital`));
    const lossUnit = (sumOf(caps) - (cash - creditors - loan)) / sumOf(f.ratio);
    const rows: FormatRow[] = [
      { label: 'Creditors', cells: [creditors, creditors] },
      { label: `${lender}’s loan`, cells: [loan, loan] },
      ...f.partners.map((n, i) => ({ label: `${n}’s capital`, cells: [caps[i] ?? 0, (caps[i] ?? 0) - lossUnit * (f.ratio[i] ?? 0)] })),
      totalRow([creditors + loan + sumOf(caps), cash]),
    ];
    return ledgerOk(q, rows);
  },
};

// ---------------------------------------------------------------- c1: what dissolution is

const DISSOLUTION_TF: TfEntry[] = [
  { text: 'When {c} retires from {firm} and the others carry on, the partnership is reconstituted but the firm is not dissolved.', answer: true, reason: 'The relation among the partners changes, but the business goes on, so only the partnership is dissolved, and the books stay open.', mistake: 'Treated a change of partners as the end of the firm.', why: 'The firm ends only when the business ends for all the partners.' },
  { text: 'A Realisation Account is prepared when {c} retires from {firm} and the others carry on the business.', answer: false, reason: 'A change among partners calls for a Revaluation Account; a Realisation Account is prepared only when the firm itself is dissolved.', mistake: 'Used the account for closing a firm on a reconstitution.', why: 'The assets are not being sold off.' },
  { text: 'The books of {firm} are closed when the firm itself is dissolved.', answer: true, reason: 'On dissolution of the firm, assets are realised, liabilities are paid, and every account is closed.', mistake: 'Thought the books stay open.', why: 'No business is left to record.' },
  { text: 'A firm stands dissolved when all its partners but one become insolvent.', answer: true, reason: 'A partnership needs at least two partners able to contract, so the firm stands dissolved.', mistake: 'Thought the last solvent partner can carry on as the firm.', why: 'One person alone cannot be a firm.' },
  { text: 'A firm stands dissolved when its business becomes illegal.', answer: true, reason: 'An event that makes the business unlawful dissolves the firm, whatever the partners wish.', mistake: 'Thought the partners may choose to continue.', why: 'A firm cannot go on with an unlawful business.' },
  { text: 'In a partnership at will, {a} needs the consent of {b} and {c} to bring the firm to an end.', answer: false, reason: 'In a partnership at will, any partner may dissolve the firm by giving notice.', mistake: 'Required everyone’s consent.', why: 'Notice from one partner is enough.' },
  { text: 'The court may order dissolution of {firm} when its business cannot be carried on except at a loss.', answer: true, reason: 'Continuing losses are one of the grounds on which the court may order dissolution.', mistake: 'Thought losses are no ground.', why: 'The court may step in, along with other grounds such as unsoundness of mind or misconduct.' },
  { text: 'The court must order dissolution of {firm} if {c} persistently disregards the partnership agreement, even if the court thinks otherwise.', answer: false, reason: 'The grounds in law give the court an option; it may order dissolution, but need not.', mistake: 'Made the court’s order automatic.', why: 'The court has a discretion on these grounds.' },
];

export const tfDissolutionTemplate = tfTemplate({
  id: 'A19.tf-dissolution',
  conceptId: 'c1',
  difficulty: 'easy',
  pool: DISSOLUTION_TF,
  hints: ['Does the business go on after the event?', 'Separate events that dissolve a firm from grounds for the court.'],
});

export const premiumRefundTemplate: Template<NumericQuestion> = {
  ...meta('A19.premium-refund', 'c1', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    const who = rng.int(0, 2);
    const [x, y] = [0, 1, 2].filter((i) => i !== who) as [number, number];
    const term = rng.pick([4, 5, 6, 8, 10]);
    const ran = rng.int(1, term - 1);
    const pair = (f.ratio[x] ?? 0) + (f.ratio[y] ?? 0);
    const premium = amount(rng, 60000, 480000, lcm(1000, term * pair));
    if (premium === null) return null;
    const N = f.partners[who] ?? '';
    const [X, Y] = [f.partners[x] ?? '', f.partners[y] ?? ''];
    const refund = (premium * (term - ran)) / term;
    const asked = rng.bool() ? x : y;
    const A = f.partners[asked] ?? '';
    const answer = (refund * (f.ratio[asked] ?? 0)) / pair;
    return numericBody({
      prompt: rich(`${firmSentence(f)} ${N} paid a premium of ${rupees(premium)} to ${X} and ${Y} on joining, on the terms that the firm would not be dissolved for ${term} years. The firm is dissolved by a court order after ${ran} ${ran === 1 ? 'year' : 'years'}, through no fault of ${N}. The refund is to be in proportion to the unexpired part of the term. Find the amount ${A} bears.`),
      conventions: ['The dissolution is not due to a death, and the partners made no agreement for it.', 'The refund is borne by the other partners in their profit-sharing ratio.', WHOLE_RUPEES],
      hints: ['Refund = premium × unexpired years ÷ agreed years.', `Only ${X} and ${Y} bear the refund.`],
      working: [
        { title: 'Refund', text: `${rupees(premium)} × ${term - ran}/${term} = ${rupees(refund)}` },
        { title: `${A}’s part`, text: `${rupees(refund)} × ${f.ratio[asked]}/${pair} = ${rupees(answer)}` },
      ],
      explanation: `The unexpired ${term - ran} of ${term} years gives a refund of ${rupees(refund)}, borne by ${X} and ${Y} in their ratio.`,
      answer,
      errors: [
        err(((premium * ran) / term) * ((f.ratio[asked] ?? 0) / pair), 'Used the years that had already run.', 'The refund is for the unexpired part of the term.', true),
        err(refund, 'Gave the whole refund.', 'Two partners bear the refund between them.'),
        err((refund * (f.ratio[asked] ?? 0)) / sumOf(f.ratio), 'Shared the refund among all three partners.', 'The partner who is owed the refund does not bear any of it.'),
        err((premium * (f.ratio[asked] ?? 0)) / pair, 'Refunded the whole premium.', 'The term has partly run, so only part of the premium comes back.'),
        err(refund / 2, 'Shared the refund equally.', 'It is borne in the profit-sharing ratio of the other partners.'),
      ],
    });
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    const m = /for (\d+) years\. .*after (\d+) years?,/.exec(q.prompt.text);
    const a = /Find the amount (\p{L}+) bears/u.exec(q.prompt.text)?.[1];
    const joiner = /(\p{L}+) paid a premium/u.exec(q.prompt.text)?.[1];
    const premium = rupeesIn(q.prompt.text)[0];
    if (f === null || !m || a === undefined || joiner === undefined || premium === undefined) return false;
    const [term, ran] = [Number(m[1]), Number(m[2])];
    const others = f.ratio.reduce((t, r, i) => t + (f.partners[i] === joiner ? 0 : r), 0);
    return closeTo(q.answer, premium * (1 - ran / term) * ((f.ratio[f.partners.indexOf(a)] ?? 0) / others));
  },
};

type LongBody = Body<LongQuestion>;

export const longCircumstancesTemplate: Template<LongQuestion> = {
  ...meta('A19.long-circumstances', 'c1', 'long', 'medium', 5),
  generate(rng): LongBody {
    const f = firm(rng);
    return {
      prompt: rich(
        rng.pick([
          `The partners of ${f.name} want to know the difference between dissolving the partnership and dissolving the firm. Explain the difference, and state when a firm stands dissolved.`,
          `${firmSentence(f)} ${f.partners[2]} is about to leave. Explain how a dissolution of the partnership differs from a dissolution of the firm, and when a firm stands dissolved.`,
        ]),
      ),
      conventions: [],
      hints: ['Ask whether the business goes on.', 'Compare the accounts prepared in each case.'],
      working: [{ title: 'Plan the answer', text: 'Give one point each on the relation, the business, the accounts, the books, and the events that dissolve a firm.' }],
      explanation: 'Dissolution of the partnership changes the relation among partners and the business goes on; dissolution of the firm ends the business, assets are realised and the books are closed.',
      steps: [
        { text: 'Relation: dissolution of the partnership changes the relation among the partners; dissolution of the firm ends it among all of them.', marks: 1 },
        { text: 'Business: on dissolution of the partnership the business goes on under a reconstituted partnership; on dissolution of the firm the business comes to an end.', marks: 1 },
        { text: 'Accounts: a Revaluation Account is prepared on a reconstitution; a Realisation Account is prepared when the firm is dissolved.', marks: 1 },
        { text: 'Books: the books stay open on a reconstitution and a new balance sheet is prepared; they are closed when the firm is dissolved.', marks: 1 },
        { text: 'A firm stands dissolved by agreement of the partners, when all partners but one become insolvent, when the business becomes illegal, by notice in a partnership at will, or by order of the court.', marks: 1 },
      ],
    };
  },
  verify(q) {
    const heads = [/^Relation: /, /^Business: /, /^Accounts: .*Realisation Account/, /^Books: /, /^A firm stands dissolved /];
    return q.steps.length === heads.length && q.steps.every((s, i) => s.marks === 1 && (heads[i]?.test(s.text) ?? false)) && sumOf(q.steps.map((s) => s.marks)) === q.marks;
  },
};

// ---------------------------------------------------------------- c9: LLP

const LLP_TF: TfEntry[] = [
  { text: 'The winding up of {firm} LLP may be voluntary or by the Tribunal.', answer: true, reason: 'An LLP may be wound up either voluntarily or by the Tribunal, and an LLP so wound up may be dissolved.', mistake: 'Thought only the Tribunal can wind up an LLP.', why: 'Voluntary winding up is also open to an LLP.' },
  { text: 'The Tribunal may wind up {firm} LLP if it has had fewer than two partners for more than six months.', answer: true, reason: 'Having fewer than two partners for more than six months is a ground for winding up by the Tribunal.', mistake: 'Thought one partner may run an LLP without limit.', why: 'An LLP needs at least two partners.' },
  { text: 'The Tribunal may wind up {firm} LLP as soon as it fails to file one annual return.', answer: false, reason: 'The ground is a failure to file the statement of account and solvency or the annual return for five consecutive financial years.', mistake: 'Took one default to be enough.', why: 'The ground needs five consecutive financial years of default.' },
  { text: 'The Tribunal may wind up {firm} LLP if it thinks it just and equitable to do so.', answer: true, reason: 'The just and equitable ground is one of the grounds for winding up by the Tribunal.', mistake: 'Thought the Tribunal needs a specific default.', why: 'The just and equitable ground is a general one.' },
  { text: 'The Tribunal may wind up {firm} LLP only if every partner asks for it.', answer: false, reason: 'The partners’ wish is one ground; others include having too few partners and any case where the Tribunal thinks winding up just and equitable.', mistake: 'Made the partners’ wish the only ground.', why: 'The Tribunal has several other grounds.' },
  { text: 'The Tribunal may wind up {firm} LLP if it acts against the sovereignty and integrity of India.', answer: true, reason: 'Acting against the interests of the sovereignty and integrity of India is a ground for winding up by the Tribunal.', mistake: 'Thought the ground applies only to companies.', why: 'The same ground is there for an LLP.' },
];

export const tfLlpTemplate = tfTemplate({
  id: 'A19.tf-llp',
  version: 2,
  conceptId: 'c9',
  difficulty: 'easy',
  pool: LLP_TF,
  hints: ['Remember the ways of winding up an LLP.', 'Recall the time limits for partners and for filing.'],
});

export const llpRealisationTemplate: Template<NumericQuestion> = {
  ...meta('A19.llp-realisation', 'c9', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    const llp = `${f.name} LLP`;
    const assets = amount(rng, 400000, 1200000, 10000);
    const creditors = amount(rng, 80000, 300000, 5000);
    const investment = amount(rng, 10000, 60000, 1000);
    const recovered = amount(rng, 2000, 12000, 1000);
    const bill = amount(rng, 2000, 15000, 1000);
    if (assets === null || creditors === null || investment === null || recovered === null || bill === null) return null;
    const realised = Math.round((assets * rng.int(82, 108)) / 100 / 1000) * 1000;
    const result = realised + investment + recovered - assets - bill;
    if (result === 0) return null;
    return numericBody({
      prompt: rich(`${f.partners[0]}, ${f.partners[1]} and ${f.partners[2]} are partners in ${llp}, which is being wound up. Find the profit or loss on realisation.`, [
        factsTable([
          ['Assets other than bank, at book value', rupees(assets)],
          ['Realised from those assets', rupees(realised)],
          ['Creditors, paid in full at book value', rupees(creditors)],
          ['Investment not in the books, sold for', rupees(investment)],
          ['Bad debts written off last year, now recovered', rupees(recovered)],
          ['Outstanding bill not in the books, paid', rupees(bill)],
        ]),
      ]),
      conventions: [SIGNED_RESULT, 'The books of the LLP are closed through a Realisation Account in the same way as those of a firm.', WHOLE_RUPEES],
      hints: ['Creditors paid in full cancel out.', 'Unrecorded items pass through the Realisation Account.'],
      working: [
        { title: 'Gains', text: `${rupees(realised)} + ${rupees(investment)} + ${rupees(recovered)} = ${rupees(realised + investment + recovered)}` },
        { title: 'Result', text: `Less ${rupees(assets)} and ${rupees(bill)}: ${signedRupees(result)}` },
      ],
      explanation: `Creditors paid at book value make no difference. The unrecorded investment and the recovery are gains, and the bill is a cost, giving ${signedRupees(result)}.`,
      answer: result,
      signed: true,
      display: signedRupees(result),
      errors: [
        err(result - recovered, 'Left out the bad debts recovered.', 'Debts already written off have left the books, so a recovery is a gain on realisation.', true),
        err(result - investment, 'Left out the unrecorded investment.', 'What an unrecorded asset fetches is a gain.'),
        err(result + bill, 'Left out the outstanding bill.', 'An unrecorded liability paid is a cost of closing the books.'),
        err(result - creditors, 'Credited the creditors but did not debit the payment.', 'Creditors appear on both sides when paid in full.'),
      ],
    });
  },
  verify(q) {
    const gains = factAmount(q, 'Realised from') + factAmount(q, 'Investment not') + factAmount(q, 'Bad debts written off');
    return closeTo(q.answer, gains - factAmount(q, 'Assets other than') - factAmount(q, 'Outstanding bill'));
  },
};

export const longLlpTemplate: Template<LongQuestion> = {
  ...meta('A19.long-llp', 'c9', 'long', 'medium', 5, 2),
  generate(rng): LongBody {
    const f = firm(rng);
    return {
      prompt: rich(
        rng.pick([
          `The partners of ${f.name} LLP ask in which circumstances the Tribunal may wind up an LLP. State the grounds.`,
          `${f.name} LLP is in difficulty. State the circumstances in which the Tribunal may wind it up.`,
        ]),
      ),
      conventions: [],
      hints: ['Think about the LLP’s own wish, its partners, its conduct and its filings.', 'There is also a general ground.'],
      working: [{ title: 'Plan the answer', text: 'Give one point for each ground.' }],
      explanation: 'The Tribunal may wind up an LLP on its own wish, too few partners, acts against the sovereignty and integrity of India, persistent failure to file, or where it is just and equitable. Inability to pay debts is still listed in many texts and may be added, but that clause of Section 64 has been omitted, and such a case now falls under the insolvency code.',
      steps: [
        { text: 'The LLP itself wishes to be wound up by the Tribunal.', marks: 1 },
        { text: 'The number of partners has fallen below two for more than six months.', marks: 1 },
        { text: 'The LLP has acted against the interests of the sovereignty and integrity of India.', marks: 1 },
        { text: 'The LLP has failed to file the statement of account and solvency or the annual return for five consecutive financial years.', marks: 1 },
        { text: 'The Tribunal thinks it just and equitable that the LLP be wound up.', marks: 1 },
      ],
    };
  },
  verify(q) {
    const heads = [/wishes/, /below two for more than six months/, /sovereignty and integrity/, /five consecutive financial years/, /just and equitable/];
    return q.steps.length === heads.length && q.steps.every((s, i) => s.marks === 1 && (heads[i]?.test(s.text) ?? false)) && sumOf(q.steps.map((s) => s.marks)) === q.marks;
  },
};

export const dissolutionTemplates: Template[] = [
  tfDissolutionTemplate,
  premiumRefundTemplate,
  longCircumstancesTemplate,
  tfOrderTemplate,
  capitalAvailableTemplate,
  rateableAdvancesTemplate,
  capitalShortfallTemplate,
  formatSettlementOrderTemplate,
  realisationProfitTemplate,
  realisationAdjustedTemplate,
  entryTransferTemplate,
  entryTakeoverTemplate,
  tfRealisationTemplate,
  formatRealisationTemplate,
  entryClosingTemplate,
  finalPaymentTemplate,
  formatCapitalAccountsTemplate,
  tfLlpTemplate,
  llpRealisationTemplate,
  longLlpTemplate,
] as Template[];

