/**
 * E16 deficit templates (c3): revenue, effective revenue, fiscal and primary deficits worked out
 * from budget items, and as a share of GDP. Every wrong option is the exact result of a named slip:
 * borrowings counted as a receipt, interest not taken out for the primary deficit, a recovery of
 * loans classed as revenue, and so on. Each verify reads the printed table and rebuilds the answer
 * by a different route from the generator.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  effectiveRevenueDeficit,
  fiscalDeficit,
  pctOfGdp,
  primaryDeficit,
  revenueDeficit,
  type Budget,
} from './E16.math';
import {
  CRORE,
  CRORE_YEAR,
  L,
  PART_OF_REV_EXP,
  PERCENT,
  ROUND_PCT,
  SELECTED,
  amount,
  correctText,
  crore,
  err,
  items,
  itemsOf,
  mcqMeta,
  near,
  numericMcq,
  readNumber,
  roundSafe,
  scene,
  shows,
  sumLine,
  termTemplate,
  textMcq,
  withRetries,
  type McqBody,
  type Term,
} from './E16.shared';

/** Round to a multiple of `by`. */
const roundBy = (x: number, by: number) => Math.round(x / by) * by;

/**
 * A believable budget: revenue deficit of ₹ 20,000 to 50,000 crore, interest a fifth to a quarter
 * of revenue expenditure, market borrowings half to three quarters of the fiscal deficit. Null when
 * interest would leave no primary deficit worth asking about.
 */
export function drawBudget(rng: Rng): Budget | null {
  const tax = rng.step(120000, 200000, 500);
  const nonTax = rng.step(12000, 30000, 500);
  const rd = rng.step(20000, 50000, 500);
  const revExp = tax + nonTax + rd;
  const interest = roundBy((revExp * rng.int(15, 24)) / 100, 500);
  const grants = rng.step(4000, Math.max(4000, roundBy(rd * 0.4, 500)), 500);
  const capExp = rng.step(40000, 80000, 500);
  const rec = rng.step(1500, 6000, 100);
  const dis = rng.step(3000, 12000, 100);
  const partial: Omit<Budget, 'mb'> = { tax, nonTax, rec, dis, revExp, interest, grants, capExp };
  const fd = fiscalDeficit(partial);
  const mb = roundBy((fd * rng.int(50, 75)) / 100, 500);
  if (fd - interest < 5000) return null;
  return { ...partial, mb };
}

/** The basis stated wherever interest received is printed: the current material's definition. */
const NET_INTEREST_BASIS =
  'Primary deficit = fiscal deficit − net interest liabilities, where net interest liabilities = interest payments − interest received on the government’s own lending.';

const keyOption = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const shownAmount = (q: McqQuestion, v: number) => shows(q, v);

const FULL_ROWS = (b: Budget): [string, number][] => [
  [L.tax, b.tax],
  [L.nonTax, b.nonTax],
  [L.rec, b.rec],
  [L.dis, b.dis],
  [L.mb, b.mb],
  [L.revExp, b.revExp],
  [`${L.interest} (part of revenue expenditure)`, b.interest],
  [L.capExp, b.capExp],
];

/** The full budget read back from a printed table. */
function budgetOf(q: McqQuestion): Budget {
  const m = itemsOf(q);
  return {
    tax: amount(m, L.tax),
    nonTax: amount(m, L.nonTax),
    rec: amount(m, L.rec),
    dis: amount(m, L.dis),
    mb: amount(m, L.mb),
    revExp: amount(m, L.revExp),
    interest: amount(m, `${L.interest} (part of revenue expenditure)`),
    grants: 0,
    capExp: amount(m, L.capExp),
  };
}

// ---------------------------------------------------------------- slips

const SLIP = {
  borrowings: (v: number, key?: true) =>
    err(
      v,
      'Subtracted market borrowings as if they were a non-debt receipt.',
      'Borrowing is how the fiscal deficit is financed. Counting it among the receipts hides the very gap the fiscal deficit measures.',
      key,
    ),
  recLeftOut: (v: number) =>
    err(v, 'Left the recovery of loans out of the receipts.', 'A recovery of loans is a non-debt capital receipt: it brings money in without any new borrowing, so it reduces the fiscal deficit.'),
  disLeftOut: (v: number) =>
    err(v, 'Left the disinvestment proceeds out of the receipts.', 'Selling shares in public sector companies is a non-debt capital receipt, so it reduces the fiscal deficit.'),
  bothLeftOut: (v: number) =>
    err(
      v,
      'Subtracted only revenue receipts from total expenditure.',
      'The fiscal deficit also subtracts the non-debt capital receipts (recovery of loans and disinvestment proceeds).',
    ),
  gavePrimary: (v: number) =>
    err(v, 'Subtracted interest payments as well.', 'Taking interest out gives the primary deficit; the fiscal deficit includes interest payments.'),
  gaveRevenue: (v: number) =>
    err(v, 'Worked out only the revenue deficit.', 'The fiscal deficit covers capital expenditure and capital receipts too, not just the revenue account.'),
  interestTwice: (v: number) =>
    err(v, 'Added interest payments on top of revenue expenditure.', 'Interest payments are already part of revenue expenditure, so adding them again counts them twice.'),
  recAsRevenue: (v: number, key?: true) =>
    err(
      v,
      'Classed the recovery of loans as a revenue receipt.',
      'A loan given is an asset of the government; getting it back reduces that asset, so the recovery is a capital receipt and stays out of the revenue account.',
      key,
    ),
};

// ---------------------------------------------------------------- easy: revenue deficit

export const revenueDeficitTemplate: Template<McqQuestion> = {
  ...mcqMeta('revenue-deficit', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const b = drawBudget(rng);
    if (b === null) return null;
    const rd = revenueDeficit(b);
    if (b.rec + b.dis > rd - 3000) return null;
    const rr = b.tax + b.nonTax;
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} What is the revenue deficit?`, [
        items([
          [L.tax, b.tax],
          [L.nonTax, b.nonTax],
          [L.rec, b.rec],
          [L.dis, b.dis],
          [L.revExp, b.revExp],
          [L.capExp, b.capExp],
        ]),
      ]),
      conventions: [CRORE_YEAR],
      hints: ['Revenue deficit = revenue expenditure − revenue receipts.', 'Revenue receipts are tax and non-tax revenue only. Ask whether each receipt creates a liability or reduces an asset.'],
      working: [
        { title: 'Revenue receipts', text: sumLine([['+', b.tax], ['+', b.nonTax]], rr) },
        { title: 'Revenue deficit', text: sumLine([['+', b.revExp], ['−', rr]], rd) },
        { title: 'Left out', text: `The recovery of loans (${crore(b.rec)}) and the disinvestment proceeds (${crore(b.dis)}) reduce assets, so they are capital receipts; capital expenditure belongs to the capital account. None of them enters the revenue deficit.` },
      ],
      explanation: `Revenue expenditure exceeds revenue receipts by ${crore(rd)}: the government spends more on its running costs than its tax and non-tax revenue brings in.`,
      answer: rd,
      errors: [
        SLIP.recAsRevenue(rd - b.rec, true),
        err(rd + b.capExp, 'Added capital expenditure to revenue expenditure.', 'The revenue deficit compares the revenue account only; capital expenditure belongs to the capital account.'),
        err(rd + b.nonTax, 'Left non-tax revenue out of revenue receipts.', 'Non-tax revenue such as interest, dividends and fees is a revenue receipt.'),
        err(rd - b.dis, 'Classed the disinvestment proceeds as a revenue receipt.', 'Selling shares reduces the government’s assets, so the proceeds are a capital receipt.'),
        err(rd - b.rec - b.dis, 'Classed both the recovery of loans and the disinvestment proceeds as revenue receipts.', 'Both reduce the government’s assets, so both are capital receipts.'),
        err(rd + b.capExp - b.rec - b.dis, 'Worked out the fiscal deficit instead.', 'The revenue deficit compares revenue expenditure with revenue receipts only; capital items stay out.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const receipts = [L.tax, L.nonTax].reduce((s, k) => s + amount(m, k), 0);
    const rd = amount(m, L.revExp) - receipts;
    return shownAmount(q, rd) && readNumber(keyOption(q)) === rd - amount(m, L.rec);
  },
};

// ---------------------------------------------------------------- easy: fiscal deficit from totals

export const fiscalDeficitSimpleTemplate: Template<McqQuestion> = {
  ...mcqMeta('fiscal-deficit-simple', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = drawBudget(rng);
    if (b === null) return null;
    const rr = b.tax + b.nonTax;
    const te = b.revExp + b.capExp;
    const fd = fiscalDeficit(b);
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} What is the fiscal deficit?`, [
        items([
          [L.totalExp, te],
          [`${L.capExp} (part of total expenditure)`, b.capExp],
          [`${L.interest} (part of total expenditure)`, b.interest],
          [L.revReceipts, rr],
          [L.rec, b.rec],
          [L.dis, b.dis],
          [L.mb, b.mb],
        ]),
      ]),
      conventions: [CRORE_YEAR, SELECTED],
      hints: [
        'Fiscal deficit = total expenditure − (revenue receipts + non-debt capital receipts).',
        'Non-debt capital receipts bring money in without creating a liability. Borrowing does create one.',
      ],
      working: [
        { title: 'Receipts other than borrowing', text: sumLine([['+', rr], ['+', b.rec], ['+', b.dis]], rr + b.rec + b.dis) },
        { title: 'Fiscal deficit', text: sumLine([['+', te], ['−', rr + b.rec + b.dis]], fd) },
        { title: 'Borrowings', text: `Market borrowings of ${crore(b.mb)} are part of how the deficit is financed, so they are not subtracted.` },
      ],
      explanation: `The government has to borrow ${crore(fd)} in the year: total expenditure less every receipt that does not create a liability.`,
      answer: fd,
      errors: [
        SLIP.borrowings(fd - b.mb, true),
        SLIP.recLeftOut(fd + b.rec),
        SLIP.disLeftOut(fd + b.dis),
        SLIP.bothLeftOut(fd + b.rec + b.dis),
        SLIP.gavePrimary(fd - b.interest),
        err(te - b.capExp - rr, 'Worked out only the revenue deficit.', 'The fiscal deficit covers all expenditure, capital included, and the non-debt capital receipts.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const nonDebt = amount(m, L.revReceipts) + amount(m, L.rec) + amount(m, L.dis);
    const fd = amount(m, L.totalExp) - nonDebt;
    return shownAmount(q, fd) && readNumber(keyOption(q)) === fd - amount(m, L.mb);
  },
};

// ---------------------------------------------------------------- easy: primary deficit from the fiscal deficit

export const primaryFromFiscalTemplate: Template<McqQuestion> = {
  // v2: the current material defines the primary deficit as fiscal deficit − net interest liabilities
  // (interest paid less interest received on the government's own lending). This question prints
  // interest received, so it follows that definition and states it; taking out interest payments in
  // full is the key slip.
  ...mcqMeta('primary-from-fiscal', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const fd = rng.step(40000, 120000, 500);
    const interest = roundBy((fd * rng.int(30, 70)) / 100, 500);
    const recv = rng.step(2000, 8000, 100);
    const rec = rng.step(1500, 6000, 100);
    const net = interest - recv;
    const pd = fd - net;
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} What is the primary deficit?`, [
        items([
          [L.fd, fd],
          [L.interest, interest],
          [L.interestRecv, recv],
          [L.rec, rec],
        ]),
      ]),
      conventions: [CRORE_YEAR, NET_INTEREST_BASIS],
      hints: ['Net interest liabilities = interest payments − interest received.', 'Primary deficit = fiscal deficit − net interest liabilities. The recovery of loans is already inside the fiscal deficit figure.'],
      working: [
        { title: 'Net interest liabilities', text: sumLine([['+', interest], ['−', recv]], net) },
        { title: 'Primary deficit', text: sumLine([['+', fd], ['−', net]], pd) },
      ],
      explanation: `Leaving out the net interest on past borrowing, the government still has to borrow ${crore(pd)} for its other spending.`,
      answer: pd,
      errors: [
        err(fd - interest, 'Took out interest payments in full, without netting interest received.', 'The primary deficit takes out net interest liabilities: interest paid less interest received on the government’s own lending.', true),
        err(fd, 'Did not subtract interest at all.', 'That is the fiscal deficit. The primary deficit removes net interest to show the borrowing needed for everything else.'),
        err(fd + net, 'Added net interest liabilities to the fiscal deficit.', 'The primary deficit is smaller than the fiscal deficit: net interest is taken out, not added.'),
        err(fd - interest - recv, 'Subtracted interest received as well as interest paid.', 'Interest received reduces net interest liabilities, so it is set against interest paid, not taken out a second time.'),
        err(fd - recv, 'Subtracted interest received instead of net interest.', 'The primary deficit removes the interest the government pays, less what it receives.'),
        err(pd - rec, 'Subtracted the recovery of loans again.', 'The recovery of loans was already subtracted in reaching the fiscal deficit.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const pd = amount(m, L.fd) - (amount(m, L.interest) - amount(m, L.interestRecv));
    return shownAmount(q, pd) && readNumber(keyOption(q)) === amount(m, L.fd) - amount(m, L.interest);
  },
};

// ---------------------------------------------------------------- easy: what each deficit measures

export const DEFICIT_TERMS: Term[] = [
  {
    term: 'Revenue deficit',
    definition: 'The excess of revenue expenditure over revenue receipts.',
    confused: 'Effective revenue deficit',
  },
  {
    term: 'Effective revenue deficit',
    definition: 'The revenue deficit less the grants given for creation of capital assets.',
    confused: 'Revenue deficit',
  },
  {
    term: 'Fiscal deficit',
    definition: 'The excess of total expenditure over revenue receipts and non-debt capital receipts, equal to the government’s borrowing and other liabilities.',
    confused: 'Primary deficit',
  },
  {
    term: 'Primary deficit',
    definition: 'The fiscal deficit less interest payments, showing the borrowing needed for spending other than interest.',
    confused: 'Fiscal deficit',
  },
];

export const deficitMeaningTemplate = termTemplate({
  name: 'deficit-meaning',
  conceptId: 'c3',
  difficulty: 'easy',
  terms: DEFICIT_TERMS,
  noun: 'measure of the deficit',
  hint: 'Revenue deficits look at the revenue account; the fiscal deficit at all spending against non-debt receipts; the primary deficit takes out interest.',
});

// ---------------------------------------------------------------- medium: fiscal deficit from the full table

export const fiscalDeficitTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('fiscal-deficit-table', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = drawBudget(rng);
    if (b === null) return null;
    const rr = b.tax + b.nonTax;
    const fd = fiscalDeficit(b);
    const rd = revenueDeficit(b);
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} What is the fiscal deficit?`, [items(FULL_ROWS(b))]),
      conventions: [CRORE_YEAR, SELECTED, PART_OF_REV_EXP],
      hints: [
        'Total expenditure = revenue expenditure + capital expenditure.',
        'Subtract revenue receipts and the capital receipts that create no liability; borrowing is what fills the gap.',
      ],
      working: [
        { title: 'Total expenditure', text: sumLine([['+', b.revExp], ['+', b.capExp]], b.revExp + b.capExp) },
        { title: 'Receipts other than borrowing', text: sumLine([['+', b.tax], ['+', b.nonTax], ['+', b.rec], ['+', b.dis]], rr + b.rec + b.dis) },
        { title: 'Fiscal deficit', text: sumLine([['+', b.revExp + b.capExp], ['−', rr + b.rec + b.dis]], fd) },
      ],
      explanation: `The government must borrow ${crore(fd)}. Market borrowings of ${crore(b.mb)} finance part of it; they are not a receipt to subtract.`,
      answer: fd,
      errors: [
        SLIP.borrowings(fd - b.mb, true),
        SLIP.recLeftOut(fd + b.rec),
        SLIP.disLeftOut(fd + b.dis),
        SLIP.bothLeftOut(fd + b.rec + b.dis),
        SLIP.gavePrimary(fd - b.interest),
        SLIP.gaveRevenue(rd),
        SLIP.interestTwice(fd + b.interest),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const b = budgetOf(q);
    // Route: capital account gap plus revenue account gap.
    const capitalGap = b.capExp - b.rec - b.dis;
    const fd = b.revExp - b.tax - b.nonTax + capitalGap;
    return shownAmount(q, fd) && readNumber(keyOption(q)) === fd - b.mb;
  },
};

// ---------------------------------------------------------------- medium: primary deficit from the full table

export const primaryDeficitTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('primary-deficit-table', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const drawn = drawBudget(rng);
    if (drawn === null) return null;
    // Interest between a quarter and nearly half of the fiscal deficit, so the primary deficit is substantial.
    const b: Budget = { ...drawn, interest: roundBy((fiscalDeficit(drawn) * rng.int(25, 45)) / 100, 500) };
    const fd = fiscalDeficit(b);
    const pd = primaryDeficit(b);
    const rd = revenueDeficit(b);
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} What is the primary deficit?`, [items(FULL_ROWS(b))]),
      conventions: [CRORE_YEAR, SELECTED, PART_OF_REV_EXP],
      hints: ['Work out the fiscal deficit first: total expenditure − (revenue receipts + non-debt capital receipts).', 'Primary deficit = fiscal deficit − interest payments.'],
      working: [
        { title: 'Fiscal deficit', text: sumLine([['+', b.revExp], ['+', b.capExp], ['−', b.tax], ['−', b.nonTax], ['−', b.rec], ['−', b.dis]], fd) },
        { title: 'Primary deficit', text: sumLine([['+', fd], ['−', b.interest]], pd) },
      ],
      explanation: `Of the ${crore(fd)} the government borrows, ${crore(b.interest)} goes on interest on past debt; the remaining ${crore(pd)} is the primary deficit.`,
      answer: pd,
      errors: [
        err(fd, 'Did not subtract interest payments.', 'That is the fiscal deficit. The primary deficit takes interest payments out.', true),
        err(fd - b.mb - b.interest, 'Subtracted market borrowings as if they were a non-debt receipt, then took out interest.', 'Borrowing finances the deficit; it is never subtracted as a receipt.'),
        err(rd - b.interest, 'Took interest out of the revenue deficit.', 'The primary deficit starts from the fiscal deficit, which includes the capital account.'),
        err(pd + b.rec + b.dis, 'Left the non-debt capital receipts out.', 'Recovery of loans and disinvestment proceeds reduce the borrowing needed, so they are subtracted.'),
        err(fd + b.interest, 'Added interest payments to the fiscal deficit.', 'Interest is taken out of the fiscal deficit to get the primary deficit.'),
        err(pd - b.interest, 'Took interest out twice.', 'Interest is taken out once, from the fiscal deficit; revenue expenditure in the fiscal deficit still includes it.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const b = budgetOf(q);
    const nonInterestSpending = b.revExp - b.interest + b.capExp;
    const pd = nonInterestSpending - (b.tax + b.nonTax + b.rec + b.dis);
    return shownAmount(q, pd) && readNumber(keyOption(q)) === pd + b.interest;
  },
};

// ---------------------------------------------------------------- medium: effective revenue deficit

export const effectiveRevenueDeficitTemplate: Template<McqQuestion> = {
  ...mcqMeta('effective-revenue-deficit', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = drawBudget(rng);
    if (b === null) return null;
    const rd = revenueDeficit(b);
    const erd = effectiveRevenueDeficit(b);
    if (b.grants + b.rec > rd - 4000) return null;
    const rr = b.tax + b.nonTax;
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} What is the effective revenue deficit?`, [
        items([
          [L.tax, b.tax],
          [L.nonTax, b.nonTax],
          [L.rec, b.rec],
          [L.revExp, b.revExp],
          [`${L.grants} (part of revenue expenditure)`, b.grants],
          [L.capExp, b.capExp],
        ]),
      ]),
      conventions: [CRORE_YEAR, SELECTED, PART_OF_REV_EXP],
      hints: ['Revenue deficit = revenue expenditure − revenue receipts.', 'Effective revenue deficit = revenue deficit − grants for creation of capital assets.'],
      working: [
        { title: 'Revenue deficit', text: sumLine([['+', b.revExp], ['−', rr]], rd) },
        { title: 'Effective revenue deficit', text: sumLine([['+', rd], ['−', b.grants]], erd) },
      ],
      explanation: `The grants are revenue expenditure for the government that gives them, but they pay for assets built by the receivers. Taking them out leaves ${crore(erd)} of revenue deficit that builds no asset at all.`,
      answer: erd,
      errors: [
        err(rd, 'Did not subtract the grants for creation of capital assets.', 'That is the revenue deficit; the effective revenue deficit takes those grants out.', true),
        err(rd + b.grants, 'Added the grants instead of subtracting them.', 'The grants are already in revenue expenditure; the effective measure removes them.'),
        err(erd - b.rec, 'Classed the recovery of loans as a revenue receipt.', 'A recovery of loans reduces an asset, so it is a capital receipt and stays out of every revenue deficit.'),
        err(rd - b.rec, 'Classed the recovery of loans as revenue and did not subtract the grants.', 'Recovery of loans is a capital receipt, and the effective measure removes the grants for capital assets.'),
        err(erd - b.grants, 'Subtracted the grants twice.', 'The grants are taken out once, from the revenue deficit.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const nonGrantRevExp = amount(m, L.revExp) - amount(m, `${L.grants} (part of revenue expenditure)`);
    const erd = nonGrantRevExp - amount(m, L.tax) - amount(m, L.nonTax);
    return shownAmount(q, erd) && readNumber(keyOption(q)) === erd + amount(m, `${L.grants} (part of revenue expenditure)`);
  },
};

// ---------------------------------------------------------------- complex: revenue and fiscal deficit together

const pair = (rd: number, fd: number) => `Revenue deficit ${crore(rd)}; fiscal deficit ${crore(fd)}`;

export const revenueAndFiscalTemplate: Template<McqQuestion> = {
  ...mcqMeta('revenue-and-fiscal-deficit', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = drawBudget(rng);
    if (b === null) return null;
    const rd = revenueDeficit(b);
    const fd = fiscalDeficit(b);
    const rr = b.tax + b.nonTax;
    return textMcq(rng, {
      prompt: rich(`${scene(rng)} What are the revenue deficit and the fiscal deficit?`, [items(FULL_ROWS(b))]),
      conventions: [CRORE_YEAR, SELECTED, PART_OF_REV_EXP],
      hints: [
        'Revenue deficit = revenue expenditure − revenue receipts.',
        'Fiscal deficit = total expenditure − (revenue receipts + non-debt capital receipts).',
        'Classify each receipt first: does it create a liability or reduce an asset?',
      ],
      working: [
        { title: 'Revenue receipts', text: sumLine([['+', b.tax], ['+', b.nonTax]], rr) },
        { title: 'Revenue deficit', text: sumLine([['+', b.revExp], ['−', rr]], rd) },
        { title: 'Fiscal deficit', text: sumLine([['+', b.revExp + b.capExp], ['−', rr], ['−', b.rec], ['−', b.dis]], fd) },
      ],
      explanation: `The revenue account is short by ${crore(rd)}; after capital spending and the non-debt capital receipts, the government must borrow ${crore(fd)}.`,
      correct: pair(rd, fd),
      // Each slip as its two numbers; a slip that would print a non-positive figure is dropped
      // (the printed amounts carry no sign, so a surplus cannot be shown as a deficit).
      errors: (
        [
          [rd - b.rec, fd, 'Classed the recovery of loans as a revenue receipt.', 'Recovering a loan reduces the government’s assets, so it is a capital receipt. It lowers the fiscal deficit but not the revenue deficit.', true],
          [rd, fd - b.mb, 'Subtracted market borrowings as if they were a non-debt receipt.', 'Borrowing finances the fiscal deficit, so it cannot also be subtracted from it.'],
          [rd, fd + b.rec + b.dis, 'Left the non-debt capital receipts out of the fiscal deficit.', 'Recovery of loans and disinvestment proceeds reduce the borrowing needed.'],
          [rd - b.interest, fd - b.interest, 'Left interest payments out of expenditure.', 'Interest is revenue expenditure. Leaving it out gives primary figures, not the revenue and fiscal deficits.'],
          [rd - b.rec - b.dis, fd, 'Classed both the recovery of loans and the disinvestment proceeds as revenue receipts.', 'Both reduce the government’s assets, so both are capital receipts.'],
        ] as [number, number, string, string, true?][]
      )
        .filter(([r, f]) => r > 0 && f > 0)
        .map(([r, f, mistake, why, key]) => err(pair(r, f), mistake, why, key)),
    });
  }),
  verify(q) {
    const b = budgetOf(q);
    const rd = b.revExp - (b.tax + b.nonTax);
    const fd = rd + b.capExp - b.rec - b.dis;
    const text = correctText(q);
    return text === pair(rd, fd) && keyOption(q) === pair(rd - b.rec, fd);
  },
};

// ---------------------------------------------------------------- complex: deficit as a share of GDP

export const deficitShareOfGdpTemplate: Template<McqQuestion> = {
  ...mcqMeta('deficit-share-of-gdp', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = drawBudget(rng);
    if (b === null) return null;
    const gdp = rng.step(1200000, 2500000, 10000);
    const fd = fiscalDeficit(b);
    const pd = primaryDeficit(b);
    const rd = revenueDeficit(b);
    const askPrimary = rng.bool();
    const target = askPrimary ? pd : fd;
    const answer = roundSafe(pctOfGdp(target, gdp), 2);
    if (answer === null) return null;
    const p = (x: number) => pctOfGdp(x, gdp);
    const name = askPrimary ? 'primary deficit' : 'fiscal deficit';
    const errors = askPrimary
      ? [
          err(p(fd), 'Did not subtract interest payments.', 'That is the fiscal deficit as a share of GDP; the primary deficit takes interest out.', true),
          err(p(fd - b.mb - b.interest), 'Subtracted market borrowings as if they were a non-debt receipt.', 'Borrowing finances the deficit; it is never subtracted as a receipt.'),
          err(p(pd + b.rec + b.dis), 'Left the non-debt capital receipts out.', 'Recovery of loans and disinvestment proceeds reduce the borrowing needed.'),
          err(p(rd), 'Gave the revenue deficit.', 'The revenue deficit covers the revenue account only and keeps interest in.'),
        ]
      : [
          err(p(fd - b.mb), 'Subtracted market borrowings as if they were a non-debt receipt.', 'Borrowing is how the fiscal deficit is financed; subtracting it hides the gap.', true),
          err(p(rd), 'Gave the revenue deficit.', 'The fiscal deficit also covers capital expenditure and non-debt capital receipts.'),
          err(p(pd), 'Subtracted interest payments.', 'That is the primary deficit; the fiscal deficit includes interest.'),
          err(p(fd + b.rec + b.dis), 'Left the non-debt capital receipts out.', 'Recovery of loans and disinvestment proceeds reduce the fiscal deficit.'),
        ];
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} GDP at current market prices for the year is ${crore(gdp)}. What is the ${name} as a percentage of GDP?`, [items(FULL_ROWS(b))]),
      conventions: [CRORE_YEAR, SELECTED, PART_OF_REV_EXP, ROUND_PCT],
      hints: [
        'Fiscal deficit = total expenditure − (revenue receipts + non-debt capital receipts).',
        askPrimary ? 'Primary deficit = fiscal deficit − interest payments.' : 'Borrowing is how the deficit is financed, not a receipt.',
        'Divide by GDP and multiply by 100.',
      ],
      working: [
        { title: 'Fiscal deficit', text: sumLine([['+', b.revExp], ['+', b.capExp], ['−', b.tax], ['−', b.nonTax], ['−', b.rec], ['−', b.dis]], fd) },
        ...(askPrimary ? [{ title: 'Primary deficit', text: sumLine([['+', fd], ['−', b.interest]], pd) }] : []),
        { title: 'Share of GDP', text: `${crore(target)} ÷ ${crore(gdp)} × 100 = ${answer.toFixed(2)}%` },
      ],
      explanation: `The ${name} is ${crore(target)}, which is ${answer.toFixed(2)}% of GDP. Deficits are compared across years and countries as a share of GDP.`,
      answer,
      errors,
      format: PERCENT,
    });
  }),
  verify(q) {
    const b = budgetOf(q);
    const gdp = readNumber(/GDP at current market prices for the year is (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const borrowingNeed = b.revExp + b.capExp - (b.tax + b.nonTax + b.rec + b.dis);
    const primary = q.prompt.text.includes('primary deficit as a percentage');
    const target = primary ? borrowingNeed - b.interest : borrowingNeed;
    return shows(q, (target * 100) / gdp) && Number.isFinite(gdp);
  },
};

// ---------------------------------------------------------------- complex: capital expenditure from the deficits

export const capitalExpenditureTemplate: Template<McqQuestion> = {
  ...mcqMeta('capital-expenditure-from-deficits', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = drawBudget(rng);
    if (b === null) return null;
    const fd = fiscalDeficit(b);
    const rd = revenueDeficit(b);
    const rr = b.tax + b.nonTax;
    const ce = b.capExp;
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} What is the government’s capital expenditure?`, [
        items([
          [L.fd, fd],
          [L.revReceipts, rr],
          [L.revExp, b.revExp],
          [L.rec, b.rec],
          [L.dis, b.dis],
        ]),
      ]),
      conventions: [CRORE_YEAR],
      hints: [
        'Fiscal deficit = revenue expenditure + capital expenditure − revenue receipts − non-debt capital receipts.',
        'Rearrange: capital expenditure = fiscal deficit − revenue deficit + non-debt capital receipts.',
      ],
      working: [
        { title: 'Revenue deficit', text: sumLine([['+', b.revExp], ['−', rr]], rd) },
        { title: 'Capital expenditure', text: sumLine([['+', fd], ['−', rd], ['+', b.rec], ['+', b.dis]], ce) },
      ],
      explanation: `Part of the fiscal deficit (${crore(rd)}) covers the revenue account; the rest, together with the ${crore(b.rec + b.dis)} of non-debt capital receipts, pays for capital expenditure of ${crore(ce)}.`,
      answer: ce,
      errors: [
        err(fd - rd, 'Ignored the non-debt capital receipts.', 'Recovery of loans and disinvestment proceeds also pay for capital expenditure, so they are added back.', true),
        err(fd - rd - b.rec - b.dis, 'Subtracted the non-debt capital receipts.', 'They were subtracted in reaching the fiscal deficit, so they must be added back.'),
        err(fd, 'Took the fiscal deficit as capital expenditure.', 'Part of the fiscal deficit finances the revenue deficit, not capital spending.'),
        err(fd + rd + b.rec + b.dis, 'Added the revenue deficit instead of subtracting it.', 'The revenue deficit uses up part of the borrowing, leaving less for capital expenditure.'),
        err(fd - rd + b.rec, 'Added back the recovery of loans but not the disinvestment proceeds.', 'Both are non-debt capital receipts that help pay for capital expenditure.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const te = amount(m, L.fd) + amount(m, L.revReceipts) + amount(m, L.rec) + amount(m, L.dis);
    const ce = te - amount(m, L.revExp);
    return shownAmount(q, ce) && near(readNumber(keyOption(q)), ce - amount(m, L.rec) - amount(m, L.dis));
  },
};
