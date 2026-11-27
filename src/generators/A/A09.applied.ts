/**
 * A09 applied templates (part 2): journal entries, ledger accounts, a journal set and long answers.
 * Answers come from the depreciation engine; each `verify` rebuilds them from the prompt's figures with
 * an independent month-by-month walk and checks that entries and accounts balance.
 */
import type {
  CommonError,
  Difficulty,
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  LongQuestion,
  QuestionKind,
  SetQuestion,
} from '@/content/types';
import { rich, table } from '@/content/rich';
import { disposal, schedule, wdvAnnual, type DepMethod } from '@/engine/accounting/depreciation';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ALL_ASSETS,
  FY_END,
  MONTHS_IN_USE,
  PUT_TO_USE,
  TOPIC,
  assetScenario,
  capital,
  costFor,
  costGrain,
  endOf,
  err,
  firstOf,
  fyOf,
  isRoadVehicle,
  isVehicle,
  ledgerOf,
  monthIndexIn,
  months,
  range,
  readAmount,
  rupees,
  rupeesIn,
  slmRateConvention,
  wdvConvention,
  yearEnd,
  yearStart,
  type AssetName,
} from './A09.shared';

// ---------------------------------------------------------------- conventions and shared pieces

const DIRECT = 'Depreciation is credited directly to the asset account; no provision for depreciation account is kept.';
const PROVISION = 'Depreciation is credited to a Provision for Depreciation Account; the asset account stays at original cost.';
const VIA_DEP = 'Depreciation is first debited to a Depreciation Account, which is closed to the Profit and Loss Account at the year end.';
const BY_CHEQUE = 'All payments and receipts are made by cheque.';
const WHOLE = 'Amounts are in whole rupees.';
const SALE_TO_DATE = 'In the year of sale, depreciation on the asset sold is charged up to the date of sale.';
const ONE_ROW = 'Show each year’s depreciation as a single row.';
const COMBINED = 'Record the sale in one combined journal entry, without an asset disposal account.';
const TRANSFER_TO_ASSET = 'On a sale, the accumulated depreciation on the asset sold is transferred to the asset account.';

const BANK = 'Bank A/c';
const DEP = 'Depreciation A/c';
const PROV = 'Provision for Depreciation A/c';
const PL = 'Profit and Loss A/c';
const LOSS = 'Loss on Sale of Asset A/c';
const PROFIT = 'Profit on Sale of Asset A/c';

function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Months counted from a fixed origin, so that 1 April of year y is month y x 12. */
const monthNo = (date: string) => fyOf(date) * 12 + monthIndexIn(date);

/** Method and rate stated in the conventions. */
function methodIn(conventions: string[]): { method: DepMethod; rate: number } | null {
  for (const c of conventions) {
    const m = /at (\d+)% (?:of original cost )?a year on the (straight-line|written-down value) method/.exec(c);
    if (m) return { method: m[2] === 'straight-line' ? 'slm' : 'wdv', rate: Number(m[1]) };
  }
  return null;
}

const methodConvention = (method: DepMethod, rate: number) =>
  method === 'slm' ? slmRateConvention(rate) : wdvConvention(rate);

/**
 * Depreciation by financial year for one asset held from month `from` up to month `to` (exclusive),
 * built month by month: straight-line on cost, written-down value on the book value at the start of
 * each financial year. Independent of the engine, for `verify`.
 */
function chargesByYear(method: DepMethod, cost: number, rate: number, from: number, to: number): Map<number, number> {
  const out = new Map<number, number>();
  let book = cost;
  for (let fy = Math.floor(from / 12); fy * 12 < to; fy++) {
    const opening = book;
    let charge = 0;
    for (let m = Math.max(from, fy * 12); m < Math.min(to, fy * 12 + 12); m++) {
      charge += ((method === 'slm' ? cost : opening) * rate) / 1200;
    }
    book -= charge;
    out.set(fy, charge);
  }
  return out;
}

const sumOf = (xs: Iterable<number>) => [...xs].reduce((a, b) => a + b, 0);

/** Account for the asset the prompt names in its text or tables (longest name first, so names never clash). */
function accountIn(prompt: { text: string; tables?: { rows: string[][] }[] }): string | undefined {
  const text = [prompt.text, ...(prompt.tables ?? []).flatMap((t) => t.rows.flat())].join(' | ');
  const name = [...ALL_ASSETS].sort((a, b) => b.length - a.length).find((n) => text.includes(n));
  return name === undefined ? undefined : ledgerOf({ a: name, the: name }).account;
}

/** A day of the month other than the 1st: '14 July 2021'. */
const dayOf = (y: number, i: number, day: number) => firstOf(y, i).replace(/^1 /, `${day} `);

/**
 * Sale proceeds in thousands, drawn between `lo` and `hi` times the book value but never at or above
 * 90% of original cost (a used asset does not sell for more than it cost). Null when the draw lands on
 * the book value or outside that range, so the seed is rejected.
 */
function proceedsFor(rng: Rng, book: number, cost: number, lo: number, hi: number): number | null {
  const top = Math.min(book * hi, cost * 0.89);
  const proceeds = Math.round((book * lo + ((top - book * lo) * rng.int(0, 100)) / 100) / 1000) * 1000;
  return proceeds > 0 && proceeds !== book && proceeds < cost * 0.9 ? proceeds : null;
}

// ---------------------------------------------------------------- entries

type EntryBody = Omit<EntryQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

const line = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
const sideTotal = (lines: EntryLine[], side: 'dr' | 'cr') => sumOf(lines.filter((l) => l.side === side).map((l) => l.amount));
const lineKey = (l: EntryLine) => `${l.account}|${l.side}|${Math.round(l.amount)}`;
const sameLines = (a: EntryLine[], b: EntryLine[]) =>
  a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();

/** Drop errors that equal the answer or an earlier error, or carry an amount that is not a positive whole rupee. */
function entryErrors(answer: EntryLine[], errors: CommonError<EntryLine[]>[]): CommonError<EntryLine[]>[] | null {
  const out: CommonError<EntryLine[]>[] = [];
  for (const e of errors) {
    if (e.value.some((l) => !(l.amount > 0) || !isWhole(l.amount))) continue;
    if (sameLines(e.value, answer) || out.some((x) => sameLines(x.value, e.value))) continue;
    out.push(e);
  }
  return out.some((e) => e.key === true) ? out : null;
}

/** Assemble an entry body; the accounts offered are the answer's plus the distractors, shuffled. */
function entryBody(rng: Rng, p: Omit<EntryBody, 'accounts' | 'errors'> & { distractors: string[]; errors: CommonError<EntryLine[]>[] }): EntryBody | null {
  if (p.answer.some((l) => !(l.amount > 0) || !isWhole(l.amount))) return null;
  if (!near(sideTotal(p.answer, 'dr'), sideTotal(p.answer, 'cr'))) return null;
  const errors = entryErrors(p.answer, p.errors);
  if (errors === null) return null;
  const { distractors, ...rest } = p;
  const accounts = rng.shuffle([...new Set([...p.answer.map((l) => l.account), ...distractors])]);
  return { ...rest, accounts, errors };
}

/** The entry equals `expected`, balances, offers its accounts and keeps a key mistake that differs from it. */
function entryOk(q: EntryQuestion, expected: EntryLine[]): boolean {
  return (
    expected.every((l) => isWhole(l.amount) && l.amount > 0) &&
    sameLines(q.answer, expected) &&
    near(sideTotal(q.answer, 'dr'), sideTotal(q.answer, 'cr')) &&
    expected.every((l) => q.accounts.includes(l.account)) &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => !sameLines(e.value, q.answer))
  );
}

/** Lines for a sale under the direct method: proceeds and any loss debited, the book value credited. */
function directSale(account: string, proceeds: number, book: number): EntryLine[] {
  const result = proceeds - book;
  return [
    line(BANK, 'dr', proceeds),
    ...(result < 0 ? [line(LOSS, 'dr', -result)] : []),
    line(account, 'cr', book),
    ...(result > 0 ? [line(PROFIT, 'cr', result)] : []),
  ];
}

/** Lines for a sale under the provision method, in one combined entry. */
function provisionSale(account: string, cost: number, provision: number, proceeds: number): EntryLine[] {
  const result = proceeds - (cost - provision);
  return [
    line(PROV, 'dr', provision),
    line(BANK, 'dr', proceeds),
    ...(result < 0 ? [line(LOSS, 'dr', -result)] : []),
    line(account, 'cr', cost),
    ...(result > 0 ? [line(PROFIT, 'cr', result)] : []),
  ];
}

const tableRow = (q: { prompt: { tables?: { rows: string[][] }[] } }, r: number, t = 0) => q.prompt.tables?.[t]?.rows[r] ?? [];

// ---------------------------------------------------------------- c1: buying an asset

export const entryPurchaseTemplate: Template<EntryQuestion> = {
  ...meta('A09.entry-purchase-with-installation', 'c1', 'entry', 'easy', 2),
  generate(rng) {
    const s = assetScenario(rng);
    const { account, charge, expense } = ledgerOf(s.asset);
    const price = rng.step(50000, 1850000, 10000); // with at most 8% extra, the cost stays within ₹ 20,00,000
    const lo = Math.max(1000, Math.round((price * 0.02) / 1000) * 1000);
    const extra = rng.step(lo, Math.max(lo + 1000, Math.round((price * 0.08) / 1000) * 1000), 1000);
    const cost = price + extra;
    const date = dayOf(s.startYear, rng.int(0, 11), rng.int(2, 28));
    const cash = rng.bool();
    const text = rng.pick([
      `On ${date}, ${s.owner} bought ${s.asset.a} for use in the business and paid the amounts below by cheque. Pass the journal entry for the purchase.`,
      `${s.owner} paid the following amounts by cheque on ${date} to buy ${s.asset.a} and bring it into use. Journalise the transaction.`,
      `The payments below were made by cheque on ${date}, when ${s.owner} acquired ${s.asset.a} for its own use. Record the journal entry.`,
    ]);
    const answer = [line(account, 'dr', cost), line(BANK, 'cr', cost)];
    return entryBody(rng, {
      prompt: rich(text, [table(['Payment', 'Amount'], [[`Price of the ${s.asset.the}`, rupees(price)], [capital(charge), rupees(extra)]])]),
      conventions: [BY_CHEQUE, WHOLE],
      hints: ['Ask what each payment is for: making the asset ready for use, or running the business.', 'The asset account carries everything it cost to bring the asset into use.'],
      working: [
        { title: 'Cost to record', text: `${rupees(price)} + ${rupees(extra)} = ${rupees(cost)}` },
        { title: 'Entry', text: `Debit ${account} and credit ${BANK} with ${rupees(cost)}.` },
      ],
      explanation: `The ${charge} are part of the cost of the ${s.asset.the}, so ${account} is debited with ${rupees(cost)} and the ${BANK} is credited.`,
      answer,
      narration: `Being ${s.asset.a} bought and its ${charge} paid by cheque.`,
      distractors: [expense, 'Purchases A/c', cash ? 'Cash A/c' : 'Repairs A/c'],
      errors: [
        err([line(account, 'dr', price), line(expense, 'dr', extra), line(BANK, 'cr', cost)], `Debited the ${charge} to ${expense}.`, `The ${charge} are paid to bring the ${s.asset.the} into working condition, so they are part of its cost and are debited to ${account}.`, true),
        err([line('Purchases A/c', 'dr', cost), line(BANK, 'cr', cost)], 'Debited Purchases A/c.', 'Purchases A/c is for goods bought for resale. An asset bought for use in the business is debited to its own account.'),
        err([line(account, 'dr', price), line(BANK, 'cr', price)], `Left out the ${charge}.`, `The ${charge} were paid as well, and they form part of the cost of the asset.`),
        ...(cash ? [err([line(account, 'dr', cost), line('Cash A/c', 'cr', cost)], 'Credited Cash A/c.', 'Both amounts were paid by cheque, so the Bank A/c is credited.')] : []),
      ],
    });
  },
  verify(q) {
    const paid = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    const account = accountIn(q.prompt);
    if (paid.length !== 2 || paid.some((n) => !(n > 0)) || account === undefined) return false;
    const total = sumOf(paid);
    return entryOk(q, [line(account, 'dr', total), line(BANK, 'cr', total)]);
  },
};

// ---------------------------------------------------------------- c7: recording the yearly charge

export const entryAnnualDirectTemplate: Template<EntryQuestion> = {
  ...meta('A09.entry-annual-charge-direct', 'c7', 'entry', 'easy', 2),
  generate(rng) {
    const s = assetScenario(rng);
    const { account } = ledgerOf(s.asset);
    const method: DepMethod = rng.bool() ? 'slm' : 'wdv';
    const rate = rng.pick(method === 'slm' ? [10, 15, 20] : [10, 15, 20, 25]);
    const k = method === 'slm' ? rng.int(1, 3) : 1;
    const base = costFor(rng, [rate / 100]);
    if (base === null) return null;
    const lines = schedule({ cost: base, residual: 0, ratePct: rate, purchasedMonth: 12 }, method, k);
    const charge = lines.at(-1)?.depreciation ?? NaN;
    const ended = yearEnd(s.startYear + k - 1);
    const text =
      method === 'slm'
        ? rng.pick([
            `${s.owner} bought ${s.asset.a} on ${yearStart(s.startYear)} for the cost shown below. Pass the journal entry for depreciation for the year ended ${ended}.`,
            `The ${s.asset.the} of ${s.owner} was bought on ${yearStart(s.startYear)}. Journalise the depreciation for the year ended ${ended}.`,
          ])
        : rng.pick([
            `On ${yearStart(s.startYear)}, the ${account} of ${s.owner} showed the book value of its ${s.asset.the}, given below. Pass the journal entry for depreciation for the year ended ${ended}.`,
            `The book value of the ${s.asset.the} of ${s.owner} on ${yearStart(s.startYear)} is shown below. Journalise the depreciation for the year ended ${ended}.`,
          ]);
    const answer = [line(DEP, 'dr', charge), line(account, 'cr', charge)];
    const onBook = (lines.at(-1)?.opening ?? NaN) * (rate / 100);
    return entryBody(rng, {
      prompt: rich(text, [table(['Date', method === 'slm' ? 'Cost' : 'Book value'], [[yearStart(s.startYear), rupees(base)]])]),
      conventions: [methodConvention(method, rate), DIRECT, ...(method === 'slm' ? [PUT_TO_USE] : []), VIA_DEP, FY_END],
      hints:
        method === 'slm'
          ? ['On the straight-line method the charge is the same every year.', 'Debit the expense; credit the account that loses value.']
          : ['Apply the rate to the book value at the start of the year.', 'Debit the expense; credit the account that loses value.'],
      working: [
        { title: 'Charge for the year', text: `${rupees(base)} × ${rate}% = ${rupees(charge)}` },
        { title: 'Entry', text: `Debit ${DEP} and credit ${account} with ${rupees(charge)}.` },
      ],
      explanation: `The year’s depreciation of ${rupees(charge)} is an expense debited to the ${DEP}; under the direct method the ${account} is credited, which lowers the book value of the asset.`,
      answer,
      narration: `Being depreciation on the ${s.asset.the} charged for the year.`,
      distractors: [PROV, PL],
      errors: [
        err([line(DEP, 'dr', charge), line(PROV, 'cr', charge)], `Credited ${PROV}.`, 'No provision account is kept here, so the depreciation is credited directly to the asset account.', true),
        err([line(account, 'dr', charge), line(DEP, 'cr', charge)], 'Reversed the debit and the credit.', 'Depreciation is an expense, so it is debited; the asset loses value, so its account is credited.'),
        err([line(PL, 'dr', charge), line(account, 'cr', charge)], `Debited the ${PL} straight away.`, `The charge is first recorded in the ${DEP}; it reaches the ${PL} when that account is closed at the year end.`),
        ...(k > 1 ? [err([line(DEP, 'dr', onBook), line(account, 'cr', onBook)], 'Applied the rate to the book value.', 'On the straight-line method the rate is applied to the original cost every year.')] : []),
      ],
    });
  },
  verify(q) {
    const mr = methodIn(q.conventions);
    const [date, amount] = tableRow(q, 0);
    const ended = /year ended (\d+ March \d{4})/.exec(q.prompt.text)?.[1];
    const account = accountIn(q.prompt);
    if (mr === null || date === undefined || ended === undefined || account === undefined) return false;
    const charge = chargesByYear(mr.method, readAmount(amount), mr.rate, monthNo(date), monthNo(ended) + 1).get(fyOf(ended)) ?? NaN;
    return entryOk(q, [line(DEP, 'dr', charge), line(account, 'cr', charge)]);
  },
};

export const entryAnnualProvisionTemplate: Template<EntryQuestion> = {
  ...meta('A09.entry-annual-charge-provision', 'c7', 'entry', 'medium', 3),
  generate(rng) {
    const s = assetScenario(rng);
    const { account } = ledgerOf(s.asset);
    const ended = yearEnd(s.startYear);
    const conventionsFor = (method: DepMethod, rate: number) => [methodConvention(method, rate), PROVISION, VIA_DEP, PUT_TO_USE, MONTHS_IN_USE, FY_END];
    const shared = {
      hints: ['Under the provision method the asset account is never credited with depreciation.', 'Work out the charge for this year only.'],
      narration: `Being depreciation on the ${s.asset.the} for the year credited to the provision account.`,
      distractors: [account, PL],
    };
    const credits = (n: number) => [line(DEP, 'dr', n), line(PROV, 'cr', n)];
    const toAsset = (n: number) => err([line(DEP, 'dr', n), line(account, 'cr', n)], `Credited the ${account}.`, `Under the provision method the asset account stays at cost; the charge is credited to the ${PROV}.`);
    const reversed = (n: number) => err([line(PROV, 'dr', n), line(DEP, 'cr', n)], 'Reversed the debit and the credit.', 'Depreciation is an expense and is debited; the provision grows, so it is credited.');

    if (rng.bool()) {
      // First year, straight-line, bought part-way through the year.
      const rate = rng.pick([10, 15, 20]);
      const i = rng.int(1, 11);
      const m = 12 - i;
      const cost = costFor(rng, [(rate * m) / 1200, rate / 100]);
      if (cost === null) return null;
      const charge = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: m }, 'slm', 1)[0]?.depreciation ?? NaN;
      const full = (cost * rate) / 100;
      const bought = firstOf(s.startYear, i);
      return entryBody(rng, {
        ...shared,
        prompt: rich(
          rng.pick([
            `${s.owner} bought ${s.asset.a} on ${bought} and put it to use the same day. Pass the journal entry for depreciation for the year ended ${ended}.`,
            `On ${bought}, ${s.owner} bought and began using ${s.asset.a}. Journalise the depreciation for the year ended ${ended}.`,
          ]),
          [table(['Bought on', 'Cost'], [[bought, rupees(cost)]])],
        ),
        conventions: conventionsFor('slm', rate),
        working: [
          { title: 'Months in use', text: `${bought} to ${ended} is ${months(m)}.` },
          { title: 'Charge for the year', text: `${rupees(cost)} × ${rate}% × ${m}/12 = ${rupees(charge)}` },
        ],
        explanation: `The ${s.asset.the} was used for ${months(m)}, so the charge is ${rupees(charge)}. It is debited to the ${DEP} and credited to the ${PROV}, leaving the asset at cost.`,
        answer: credits(charge),
        errors: [
          err(credits(full), 'Charged a full year’s depreciation.', `The ${s.asset.the} was in use for only ${months(m)} of the year.`, true),
          toAsset(charge),
          reversed(charge),
        ],
      });
    }

    // A later year on the written-down value method, with the provision so far given.
    const rate = rng.pick([10, 15, 20, 25]);
    const k = rng.int(1, 2);
    const f = 1 - rate / 100;
    const cost = costFor(rng, [f ** k, (f ** k * rate) / 100, rate / 100], 100000);
    if (cost === null) return null;
    const lines = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: 12 }, 'wdv', k + 1);
    const provision = cost - (lines[k - 1]?.closing ?? NaN);
    const charge = lines[k]?.depreciation ?? NaN;
    const onCost = (cost * rate) / 100;
    return entryBody(rng, {
      ...shared,
      prompt: rich(
        rng.pick([
          `${s.owner} bought ${s.asset.a} on ${yearStart(s.startYear - k)}. The balances below relate to it on ${yearStart(s.startYear)}. Pass the journal entry for depreciation for the year ended ${ended}.`,
          `The ${s.asset.the} of ${s.owner} was bought on ${yearStart(s.startYear - k)}. Using the balances below on ${yearStart(s.startYear)}, journalise the depreciation for the year ended ${ended}.`,
        ]),
        [table(['Account', 'Balance'], [[account, rupees(cost)], [PROV, rupees(provision)]])],
      ),
      conventions: conventionsFor('wdv', rate),
      working: [
        { title: 'Book value at the start of the year', text: `${rupees(cost)} - ${rupees(provision)} = ${rupees(cost - provision)}` },
        { title: 'Charge for the year', text: `${rupees(cost - provision)} × ${rate}% = ${rupees(charge)}` },
      ],
      explanation: `On the written-down value method the rate applies to cost less the provision so far: ${rupees(charge)}, debited to the ${DEP} and credited to the ${PROV}.`,
      answer: credits(charge),
      errors: [
        err(credits(onCost), 'Applied the rate to the original cost.', 'On the written-down value method the rate is applied to the book value, which is cost less the provision so far.', true),
        err(credits((provision * rate) / 100), 'Applied the rate to the provision balance.', 'The provision is depreciation already charged; the rate applies to cost less that provision.'),
        toAsset(charge),
        reversed(charge),
      ],
    });
  },
  verify(q) {
    const mr = methodIn(q.conventions);
    const ended = /year ended (\d+ March \d{4})/.exec(q.prompt.text)?.[1];
    if (mr === null || ended === undefined) return false;
    const head = q.prompt.tables?.[0]?.head[0];
    let charge: number;
    if (head === 'Bought on') {
      const [bought, cost] = tableRow(q, 0);
      if (bought === undefined) return false;
      charge = chargesByYear(mr.method, readAmount(cost), mr.rate, monthNo(bought), monthNo(ended) + 1).get(fyOf(ended)) ?? NaN;
    } else {
      // Book value at the start of the year, less its value a year later.
      const book = readAmount(tableRow(q, 0)[1]) - readAmount(tableRow(q, 1)[1]);
      charge = book - book * (1 - mr.rate / 100);
    }
    return entryOk(q, [line(DEP, 'dr', Math.round(charge)), line(PROV, 'cr', Math.round(charge))]) && isWhole(charge);
  },
};

export const entryTransferTemplate: Template<EntryQuestion> = {
  ...meta('A09.entry-transfer-to-pl', 'c7', 'entry', 'easy', 2),
  generate(rng) {
    const s = assetScenario(rng);
    const assets: AssetName[] = rng.bool() ? [s.asset, s.other, s.third] : [s.asset, s.other];
    const amounts = assets.map(() => rng.step(3000, 180000, 10));
    const total = sumOf(amounts);
    const first = amounts[0] ?? NaN;
    const ended = yearEnd(s.startYear);
    const account = ledgerOf(s.asset).account;
    const text = rng.pick([
      `At the close of the year ended ${ended}, the ${DEP} of ${s.owner} holds the charges below. Pass the journal entry to transfer the depreciation to the ${PL}.`,
      `${s.owner} has recorded the depreciation below for the year ended ${ended}. Journalise the closing transfer of the ${DEP}.`,
      `The year’s depreciation of ${s.owner}, for the year ended ${ended}, is shown below. Record the entry that closes the ${DEP} at the year end.`,
    ]);
    return entryBody(rng, {
      prompt: rich(text, [table(['Asset', 'Depreciation for the year'], assets.map((a, i) => [capital(a.the), rupees(amounts[i] ?? NaN)]))]),
      conventions: ['The depreciation for the year has already been recorded in the Depreciation Account.', VIA_DEP, FY_END],
      hints: ['The Depreciation A/c is a nominal account, closed to the Profit and Loss A/c at the year end.', 'Transfer the whole balance, not one asset at a time.'],
      working: [
        { title: 'Balance of the Depreciation A/c', text: `${amounts.map(rupees).join(' + ')} = ${rupees(total)}` },
        { title: 'Entry', text: `Debit ${PL} and credit ${DEP} with ${rupees(total)}.` },
      ],
      explanation: `Depreciation is an expense of the year, so its total of ${rupees(total)} is debited to the ${PL} and the ${DEP} is credited, which closes it.`,
      answer: [line(PL, 'dr', total), line(DEP, 'cr', total)],
      narration: 'Being depreciation for the year transferred to the Profit and Loss A/c.',
      distractors: [PROV, account],
      errors: [
        err([line(DEP, 'dr', total), line(PL, 'cr', total)], 'Reversed the transfer.', 'Depreciation is an expense, so closing it debits the Profit and Loss A/c and credits the Depreciation A/c.', true),
        err([line(PL, 'dr', total), line(PROV, 'cr', total)], `Credited ${PROV}.`, 'Any provision was credited when the charge was recorded. This entry closes the Depreciation A/c, so that account is credited.'),
        err([line(PL, 'dr', first), line(DEP, 'cr', first)], 'Transferred only one asset’s depreciation.', 'The Depreciation A/c holds the charge on every asset, and its whole balance is transferred.'),
        err([line(PL, 'dr', total), line(account, 'cr', total)], 'Credited an asset account.', 'The assets were dealt with when depreciation was recorded; this entry only closes the Depreciation A/c.'),
      ],
    });
  },
  verify(q) {
    const total = sumOf((q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1])));
    return total > 0 && entryOk(q, [line(PL, 'dr', total), line(DEP, 'cr', total)]);
  },
};

// ---------------------------------------------------------------- c4: selling an asset

const SALE_HEAD = ['Bought on', 'Cost', 'Sold on', 'Sale proceeds'];

/** Bought-on, cost, sold-on and proceeds read back from a sale table. */
function saleFacts(q: EntryQuestion) {
  const [bought, cost, sold, proceeds] = tableRow(q, 0);
  if (bought === undefined || sold === undefined) return null;
  return { bought, sold, cost: readAmount(cost), proceeds: readAmount(proceeds) };
}

export const entryDisposalLossTemplate: Template<EntryQuestion> = {
  ...meta('A09.entry-disposal-loss', 'c4', 'entry', 'medium', 3),
  generate(rng) {
    const s = assetScenario(rng);
    const { account } = ledgerOf(s.asset);
    const rate = rng.pick([10, 15, 20]);
    const i0 = rng.pick([0, 3, 6, 9]);
    const m1 = 12 - i0;
    const k = rng.int(1, 3);
    const js = rng.int(0, 10);
    const ms = js + 1;
    s.startYear = Math.min(s.startYear, 2025 - k);
    const held = m1 + 12 * (k - 1) + ms;
    const cost = costFor(rng, [(rate * held) / 1200, (rate * (held - ms)) / 1200], 100000);
    if (cost === null) return null;
    const asset = { cost, residual: 0, ratePct: rate, purchasedMonth: m1 };
    const atSale = disposal(asset, 'slm', k, ms, 0, true);
    const book = atSale.bookValueAtSale;
    const bookStart = book + atSale.depreciationToSale;
    const proceeds = proceedsFor(rng, book, cost, 0.55, 0.95);
    if (proceeds === null || proceeds >= book) return null;
    const bought = firstOf(s.startYear, i0);
    const sold = endOf(s.startYear + k, js);
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${bought} and sold it on ${sold}, receiving the proceeds by cheque. Depreciation up to the date of sale has already been charged and credited to the ${account}. Pass the journal entry for the sale.`,
      `On ${sold}, ${s.owner} sold the ${s.asset.the} it had bought on ${bought}; the buyer paid by cheque. The ${account} has already been credited with depreciation up to the date of sale. Journalise the sale.`,
    ]);
    const full = bookStart - (cost * rate) / 100;
    return entryBody(rng, {
      prompt: rich(text, [table(SALE_HEAD, [[bought, rupees(cost), sold, rupees(proceeds)]])]),
      conventions: [slmRateConvention(rate), DIRECT, PUT_TO_USE, MONTHS_IN_USE, SALE_TO_DATE, FY_END],
      hints: ['Find the book value on the date of sale: cost less all depreciation to that date.', 'The asset account is cleared of its book value; the shortfall is a loss.'],
      working: [
        { title: 'Depreciation to the date of sale', text: `${rupees(cost)} × ${rate}% × ${held}/12 = ${rupees(cost - book)}` },
        { title: 'Book value on the date of sale', text: `${rupees(cost)} - ${rupees(cost - book)} = ${rupees(book)}` },
        { title: 'Loss on sale', text: `${rupees(book)} - ${rupees(proceeds)} = ${rupees(book - proceeds)}` },
      ],
      explanation: `The ${account} holds the book value of ${rupees(book)}. The bank receives ${rupees(proceeds)}, and the shortfall of ${rupees(book - proceeds)} is debited as a loss on sale.`,
      answer: directSale(account, proceeds, book),
      narration: `Being the ${s.asset.the} sold and the loss on sale recorded.`,
      distractors: [PROFIT, DEP, PROV],
      errors: [
        err(directSale(account, proceeds, cost), `Credited the ${account} with the original cost.`, `Depreciation to the date of sale has already been credited to the ${account}, so only the book value of ${rupees(book)} is left to remove.`, true),
        err(directSale(account, proceeds, bookStart), 'Left out the depreciation for the year of sale.', `The ${s.asset.the} was used for ${months(ms)} of the year of sale, and that charge was credited to the asset before the sale.`),
        ...(full > proceeds ? [err(directSale(account, proceeds, full), 'Charged a full year in the year of sale.', `Only the ${months(ms)} up to ${sold} are charged.`)] : []),
        err([line(BANK, 'dr', proceeds), line(account, 'cr', proceeds)], `Credited the ${account} with the sale proceeds only.`, 'The whole book value leaves the asset account; the part not recovered is the loss on sale.'),
      ],
    });
  },
  verify(q) {
    const f = saleFacts(q);
    const mr = methodIn(q.conventions);
    const account = accountIn(q.prompt);
    if (f === null || mr === null || account === undefined) return false;
    const book = f.cost - sumOf(chargesByYear(mr.method, f.cost, mr.rate, monthNo(f.bought), monthNo(f.sold) + 1).values());
    return book > f.proceeds && entryOk(q, directSale(account, f.proceeds, Math.round(book))) && near(book, Math.round(book));
  },
};

/** A workable combination for a sale under either method: every charge whole for some cost in range. */
function saleCombo(rng: Rng, method: DepMethod) {
  const rates = method === 'slm' ? [10, 15, 20] : [10, 15, 20, 25];
  const saleMonths = method === 'slm' ? range(0, 10) : [2, 5, 8];
  const combos = rng.shuffle(rates.flatMap((rate) => [0, 3, 6, 9].flatMap((i0) => [1, 2, 3].flatMap((k) => saleMonths.map((js) => ({ rate, i0, k, js }))))));
  const factorsOf = ({ rate, i0, k, js }: { rate: number; i0: number; k: number; js: number }) => {
    const r = rate / 100;
    const m1 = 12 - i0;
    if (method === 'slm') return [(r * (m1 + 12 * (k - 1))) / 12, (r * (js + 1)) / 12];
    const start = (1 - (r * m1) / 12) * (1 - r) ** (k - 1);
    return [start, start * (1 - (r * (js + 1)) / 12)];
  };
  const pick = combos.find((c) => costGrain(factorsOf(c), 1000000) !== null);
  return pick === undefined ? null : { ...pick, factors: factorsOf(pick) };
}

export const entryDisposalProvisionTemplate: Template<EntryQuestion> = {
  ...meta('A09.entry-disposal-provision-method', 'c4', 'entry', 'complex', 4),
  generate(rng) {
    const s = assetScenario(rng);
    const { account } = ledgerOf(s.asset);
    const method: DepMethod = rng.bool() ? 'slm' : 'wdv';
    const combo = saleCombo(rng, method);
    if (combo === null) return null;
    const { rate, i0, k, js } = combo;
    const m1 = 12 - i0;
    const ms = js + 1;
    s.startYear = Math.min(s.startYear, 2025 - k);
    const cost = costFor(rng, combo.factors, 100000);
    if (cost === null) return null;
    const asset = { cost, residual: 0, ratePct: rate, purchasedMonth: m1 };
    const atSale = disposal(asset, method, k, ms, 0, true);
    const book = atSale.bookValueAtSale;
    const bookStart = book + atSale.depreciationToSale;
    const provision = cost - book;
    const proceeds = proceedsFor(rng, book, cost, 0.7, 1.25);
    if (proceeds === null) return null;
    const result = proceeds - book;
    const newPrice = Math.round((cost * (1.1 + rng.int(0, 30) / 100)) / 1000) * 1000;
    const bought = firstOf(s.startYear, i0);
    const sold = endOf(s.startYear + k, js);
    const text = rng.pick([
      `${s.owner} keeps its ${account} at cost and credits depreciation to a Provision for Depreciation Account. It bought ${s.asset.a} on ${bought} and sold it on ${sold}, receiving the proceeds by cheque. Depreciation up to the date of sale has been credited to the provision account. A new ${s.asset.the} of the same model now costs ${rupees(newPrice)}. Pass the journal entry for the sale.`,
      `The ${s.asset.the} of ${s.owner}, bought on ${bought}, was sold on ${sold} and the buyer paid by cheque. The asset account is kept at cost, and depreciation up to the date of sale has been credited to a Provision for Depreciation Account. The dealer’s price for a new one is now ${rupees(newPrice)}. Journalise the sale.`,
    ]);
    const outcome = result > 0 ? 'profit' : 'loss';
    return entryBody(rng, {
      prompt: rich(text, [table(SALE_HEAD, [[bought, rupees(cost), sold, rupees(proceeds)]])]),
      conventions: [methodConvention(method, rate), PROVISION, PUT_TO_USE, MONTHS_IN_USE, SALE_TO_DATE, COMBINED, FY_END],
      hints: [
        'Add up all the depreciation from the date of purchase to the date of sale: that is the provision on this asset.',
        'The asset account is credited with cost; the provision on it is debited.',
        'The price of a new asset has nothing to do with this entry.',
      ],
      working: [
        { title: 'Provision on the asset sold', text: `Depreciation from ${bought} to ${sold} = ${rupees(provision)}` },
        { title: 'Book value on the date of sale', text: `${rupees(cost)} - ${rupees(provision)} = ${rupees(book)}` },
        { title: capital(`${outcome} on sale`), text: `${rupees(proceeds)} - ${rupees(book)} = ${rupees(Math.abs(result))} ${outcome}` },
      ],
      explanation: `The ${account} is credited with the cost of ${rupees(cost)} and the ${PROV} is debited with the ${rupees(provision)} on this asset. With ${rupees(proceeds)} received, the ${outcome} on sale is ${rupees(Math.abs(result))}.`,
      answer: provisionSale(account, cost, provision, proceeds),
      narration: `Being the ${s.asset.the} sold, its accumulated depreciation transferred and the ${outcome} on sale recorded.`,
      distractors: [result > 0 ? LOSS : PROFIT, DEP],
      errors: [
        err(directSale(account, proceeds, cost), 'Did not transfer the accumulated depreciation.', `Under the provision method the depreciation to date sits in the ${PROV}. It is debited to close it against the asset sold; leaving it out ${result > 0 ? 'turns the profit into a loss' : 'overstates the loss'}.`, true),
        err(provisionSale(account, cost, cost - bookStart, proceeds), 'Left out the depreciation for the year of sale.', `The ${s.asset.the} was used for ${months(ms)} of the year of sale, and that charge was credited to the provision before the sale.`),
        err(directSale(account, proceeds, book), `Credited the ${account} with the book value.`, `Under the provision method the asset account carries the original cost, so it is credited with cost and the ${PROV} is debited.`),
      ],
    });
  },
  verify(q) {
    const f = saleFacts(q);
    const mr = methodIn(q.conventions);
    const account = accountIn(q.prompt);
    if (f === null || mr === null || account === undefined) return false;
    const provision = sumOf(chargesByYear(mr.method, f.cost, mr.rate, monthNo(f.bought), monthNo(f.sold) + 1).values());
    return near(provision, Math.round(provision)) && entryOk(q, provisionSale(account, f.cost, Math.round(provision), f.proceeds));
  },
};

// ---------------------------------------------------------------- ledger accounts

const dr = (label: string, n: number): FormatRow => ({ label, cells: [n, null] });
const cr = (label: string, n: number): FormatRow => ({ label, cells: [null, n] });
const totalRow = (n: number): FormatRow => ({ label: 'Total', cells: [n, n], subtotal: true });
const givenRow = (row: FormatRow): FormatRow => ({ ...row, given: true });

const L = {
  bank: 'To Bank A/c',
  bd: 'To Balance b/d',
  dep: 'By Depreciation A/c',
  cd: 'By Balance c/d',
  sale: 'By Bank A/c',
  profit: 'To Profit on Sale A/c',
  loss: 'By Loss on Sale A/c',
  total: 'Total',
  provBd: 'By Balance b/d',
  provCd: 'To Balance c/d',
} as const;

const SYNONYMS: Record<string, string[]> = {
  [L.bank]: ['To Bank', 'To Bank Account'],
  [L.bd]: ['To Balance brought down', 'To Opening Balance b/d'],
  [L.dep]: ['By Depreciation', 'By Depreciation Account'],
  [L.cd]: ['By Balance carried down', 'By Closing Balance c/d'],
  [L.sale]: ['By Bank', 'By Bank Account'],
  [L.profit]: ['To Profit on Sale', 'To Profit and Loss A/c', 'To Profit on Sale of Asset A/c'],
  [L.loss]: ['By Loss on Sale', 'By Profit and Loss A/c', 'By Loss on Sale of Asset A/c'],
  [L.total]: ['Totals'],
  [L.provBd]: ['By Balance brought down', 'By Opening Balance b/d'],
  [L.provCd]: ['To Balance carried down', 'To Closing Balance c/d'],
};

/** Synonyms for the labels the answer uses, plus any extra pairs. */
function alternativesFor(rows: FormatRow[], extra: Record<string, string[]> = {}): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const label of new Set(rows.map((r) => r.label))) {
    const alts = SYNONYMS[label] ?? extra[label];
    if (alts) out[label] = alts;
  }
  return out;
}

/** Each year (closed by a 'Balance c/d' row) has equal debits and credits, and any total row shows them. */
function balancesEachYear(rows: FormatRow[]): boolean {
  let drSum = 0;
  let crSum = 0;
  let closed = false;
  let years = 0;
  for (const row of rows) {
    if (row.subtotal) {
      if (!closed || !near(row.cells[0] ?? NaN, drSum) || !near(row.cells[1] ?? NaN, crSum)) return false;
      [drSum, crSum, closed] = [0, 0, false];
      continue;
    }
    if (closed) [drSum, crSum, closed] = [0, 0, false];
    drSum += row.cells[0] ?? 0;
    crSum += row.cells[1] ?? 0;
    if (/Balance c\/d$/.test(row.label)) {
      years += 1;
      if (!near(drSum, crSum)) return false;
      closed = true;
    }
  }
  return years > 0;
}

/** The answer equals the rows rebuilt from the prompt, every scored label is offered, and each year balances. */
function formatOk(q: FormatQuestion, expected: FormatRow[]): boolean {
  const same =
    q.answer.length === expected.length &&
    q.answer.every((row, i) => {
      const want = expected[i];
      return (
        want !== undefined &&
        row.label === want.label &&
        row.given === want.given &&
        row.subtotal === want.subtotal &&
        row.cells.length === 2 &&
        row.cells.every((c, j) => (c === null ? want.cells[j] === null : near(c, want.cells[j] ?? NaN)))
      );
    });
  return same && balancesEachYear(q.answer) && q.answer.every((r) => r.given === true || q.labels.includes(r.label));
}

const roundRows = (rows: FormatRow[]) => rows.map((r) => ({ ...r, cells: r.cells.map((c) => (c === null ? null : Math.round(c))) }));
const wholeRows = (rows: FormatRow[]) => rows.every((r) => r.cells.every((c) => c === null || near(c, Math.round(c))));

type FormatBody = Omit<FormatQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

/** Assemble a format body; null unless every cell is a whole rupee and each year balances. */
function formatBody(rng: Rng, p: Omit<FormatBody, 'labels' | 'columns'> & { needed: string[]; distractors: string[] }): FormatBody | null {
  if (!wholeRows(p.answer)) return null;
  const answer = roundRows(p.answer);
  if (!balancesEachYear(answer)) return null;
  const { needed, distractors, ...rest } = p;
  return { ...rest, answer, columns: ['Dr ₹', 'Cr ₹'], labels: rng.shuffle([...new Set([...needed, ...distractors])]) };
}

// ---------------------------------------------------------------- c7: asset account for one year

export const formatOneYearTemplate: Template<FormatQuestion> = {
  ...meta('A09.format-asset-account-one-year', 'c7', 'format', 'medium', 4, 2),
  generate(rng) {
    const s = assetScenario(rng);
    const { account } = ledgerOf(s.asset);
    const method: DepMethod = rng.bool() ? 'slm' : 'wdv';
    const rate = rng.pick(method === 'slm' ? [10, 15, 20] : [10, 15, 20, 25]);
    const i = rng.int(1, 11);
    const m = 12 - i;
    const added = costFor(rng, [(rate * m) / 1200], 50000, 1000000);
    if (added === null) return null;
    const k = rng.int(1, 3);
    const base = costFor(rng, [rate / 100], method === 'slm' ? 100000 : 50000, 2000000);
    if (base === null) return null;
    // Straight-line: `base` is the original cost of the asset already held; written-down value: its book value.
    const old = method === 'slm' ? schedule({ cost: base, residual: 0, ratePct: rate, purchasedMonth: 12 }, 'slm', k + 1) : [];
    const opening = method === 'slm' ? (old[k - 1]?.closing ?? NaN) : base;
    const depOld = method === 'slm' ? (old[k]?.depreciation ?? NaN) : wdvAnnual(base, rate);
    const depNew = schedule({ cost: added, residual: 0, ratePct: rate, purchasedMonth: m }, method, 1)[0]?.depreciation ?? NaN;
    const dep = depOld + depNew;
    const closing = opening + added - dep;
    const start = yearStart(s.startYear);
    const ended = yearEnd(s.startYear);
    const bought = firstOf(s.startYear, i);
    // In date order: the original purchase (straight-line only), the opening balance, then the new purchase.
    const rows = [
      ...(method === 'slm' ? [[yearStart(s.startYear - k), `Original cost of the ${s.asset.the} held on ${start}`, rupees(base)]] : []),
      [start, `Balance of the ${account}`, rupees(opening)],
      [bought, `Another ${s.asset.the} bought, paid by cheque`, rupees(added)],
    ];
    const text = rng.pick([
      `${s.owner} credits depreciation directly to its ${account}. The details below relate to the year from ${start}. Prepare the ${account} for the year ended ${ended}.`,
      `The ${account} of ${s.owner} had a debit balance on ${start}, being the book value of the ${s.asset.the} then held. Another one was bought during the year. Prepare the ${account} for the year ended ${ended}.`,
      `Using the details below, prepare the ${account} of ${s.owner} for the year ended ${ended}. Depreciation is written off directly in the asset account.`,
    ]);
    const answer = [
      givenRow(dr(L.bd, opening)),
      dr(L.bank, added),
      cr(L.dep, dep),
      cr(L.cd, closing),
      totalRow(opening + added),
      dr(L.bd, closing),
    ];
    return formatBody(rng, {
      prompt: rich(text, [table(['Date', 'Particulars', 'Amount'], rows)]),
      conventions: [methodConvention(method, rate), DIRECT, PUT_TO_USE, MONTHS_IN_USE, ONE_ROW, BY_CHEQUE, FY_END],
      hints: [
        'The opening balance is printed for you. Work out the year’s depreciation on each asset.',
        'Charge the new asset only for the months it was in use.',
        'The balance carried down is brought down on the first day of the next year.',
      ],
      working: [
        {
          title: `Depreciation on the ${s.asset.the} already held`,
          text: method === 'slm' ? `${rupees(base)} × ${rate}% = ${rupees(depOld)}` : `${rupees(opening)} × ${rate}% = ${rupees(depOld)}`,
        },
        { title: `Depreciation on the ${s.asset.the} bought on ${bought}`, text: `${rupees(added)} × ${rate}% × ${m}/12 = ${rupees(depNew)}` },
        { title: 'Balance carried down', text: `${rupees(opening)} + ${rupees(added)} - ${rupees(dep)} = ${rupees(closing)}` },
      ],
      explanation: `The account starts with the book value of ${rupees(opening)}, is debited with the purchase of ${rupees(added)} and credited with the year’s depreciation of ${rupees(dep)}, leaving ${rupees(closing)} to carry down to ${yearStart(s.startYear + 1)}.`,
      title: account,
      answer,
      alternatives: alternativesFor(answer),
      needed: [L.bd, L.bank, L.dep, L.cd, L.total],
      distractors: ['To Depreciation A/c', 'By Bank A/c', 'By Provision for Depreciation A/c', 'By Balance b/d'],
      errors: [
        err(L.dep, `Charged a full year’s depreciation on the ${s.asset.the} bought on ${bought}.`, `It was in use for only ${months(m)} of the year.`, true),
        method === 'slm'
          ? err(L.dep, 'Applied the rate to the opening book value.', 'On the straight-line method the rate applies to the original cost of each asset.')
          : err(L.dep, 'Charged depreciation on the opening balance only.', 'The asset bought during the year is depreciated too, for the months it was in use.'),
        err(L.cd, 'Carried down the balance before taking off depreciation.', 'Depreciation is credited first; the balance carried down is what is left.'),
      ],
    });
  },
  verify(q) {
    const mr = methodIn(q.conventions);
    const rowOf = (re: RegExp) => (q.prompt.tables?.[0]?.rows ?? []).find((r) => re.test(r[1] ?? '')) ?? [];
    const [start, , openingCell] = rowOf(/^Balance of the /);
    const [bought, , addedCell] = rowOf(/^Another /);
    if (mr === null || start === undefined || bought === undefined) return false;
    const fy = fyOf(start);
    const end = fy * 12 + 12;
    const opening = readAmount(openingCell);
    const added = readAmount(addedCell);
    let depOld: number;
    if (mr.method === 'slm') {
      const [origin, , baseCell] = rowOf(/^Original cost of the /);
      if (origin === undefined) return false;
      const byYear = chargesByYear('slm', readAmount(baseCell), mr.rate, monthNo(origin), end);
      if (!near(readAmount(baseCell) - sumOf([...byYear.entries()].filter(([y]) => y < fy).map(([, c]) => c)), opening)) return false;
      depOld = byYear.get(fy) ?? NaN;
    } else {
      depOld = chargesByYear('wdv', opening, mr.rate, fy * 12, end).get(fy) ?? NaN;
    }
    const dep = depOld + (chargesByYear(mr.method, added, mr.rate, monthNo(bought), end).get(fy) ?? NaN);
    const closing = opening + added - dep;
    return formatOk(q, [givenRow(dr(L.bd, opening)), dr(L.bank, added), cr(L.dep, dep), cr(L.cd, closing), totalRow(opening + added), dr(L.bd, closing)]);
  },
};

// ---------------------------------------------------------------- c4: asset account over three years with a sale

/** Factors that make every charge on an asset a whole rupee: first part-year, full years, then part of a sale year. */
function chargeFactors(method: DepMethod, rate: number, firstMonths: number, fullYears: number, saleMonths: number): number[] {
  const r = rate / 100;
  if (method === 'slm') return [(r * firstMonths) / 12, r, (r * saleMonths) / 12];
  const out = [(r * firstMonths) / 12];
  let book = 1 - (r * firstMonths) / 12;
  for (let y = 0; y < fullYears; y++) {
    out.push(book * r);
    book *= 1 - r;
  }
  if (saleMonths > 0) out.push((book * r * saleMonths) / 12);
  return out;
}

export const formatDisposalTemplate: Template<FormatQuestion> = {
  ...meta('A09.format-asset-account-disposal', 'c4', 'format', 'complex', 10),
  generate(rng) {
    const s = assetScenario(rng);
    const { account } = ledgerOf(s.asset);
    const method: DepMethod = rng.bool() ? 'slm' : 'wdv';
    const quarterly = method === 'wdv';
    const combos = rng.shuffle(
      (method === 'slm' ? [10, 15, 20] : [10, 15, 20, 25]).flatMap((rate) =>
        (quarterly ? [0, 3, 6, 9] : range(0, 11)).flatMap((i1) =>
          (quarterly ? [3, 6, 9] : range(1, 11)).flatMap((i2) => (quarterly ? [2, 5, 8] : range(0, 10)).map((js) => ({ rate, i1, i2, js }))),
        ),
      ),
    ).slice(0, 40);
    const factorsOf = (c: { rate: number; i1: number; i2: number; js: number }) => ({
      first: chargeFactors(method, c.rate, 12 - c.i1, 1, c.js + 1),
      second: chargeFactors(method, c.rate, 12 - c.i2, 1, 0),
    });
    const pick = combos.find((c) => {
      const f = factorsOf(c);
      return costGrain(f.first, 1000000) !== null && costGrain(f.second, 800000) !== null;
    });
    if (pick === undefined) return null;
    const { rate, i1, i2, js } = pick;
    const m1 = 12 - i1;
    const m2 = 12 - i2;
    const ms = js + 1;
    const cost1 = costFor(rng, factorsOf(pick).first, 100000, 2000000);
    const cost2 = costFor(rng, factorsOf(pick).second, 50000, 1500000);
    if (cost1 === null || cost2 === null) return null;

    const first = { cost: cost1, residual: 0, ratePct: rate, purchasedMonth: m1 };
    const second = { cost: cost2, residual: 0, ratePct: rate, purchasedMonth: m2 };
    const [a1, a2] = schedule(first, method, 2);
    const [b1, b2] = schedule(second, method, 2);
    if (!a1 || !a2 || !b1 || !b2) return null;
    const atSale = disposal(first, method, 2, ms, 0, true);
    const book = atSale.bookValueAtSale;
    const proceeds = proceedsFor(rng, book, cost1, 0.7, 1.25);
    if (proceeds === null) return null;
    const result = proceeds - book;
    const repairs = rng.step(2000, 25000, 500);

    const y = s.startYear;
    const d1 = firstOf(y, i1);
    const d2 = firstOf(y + 1, i2);
    const ds = endOf(y + 2, js);
    const dr2 = dayOf(y + 1, rng.int(0, i2 - 1), rng.int(5, 25)); // before the second purchase, so the table runs in date order
    const dep3 = atSale.depreciationToSale + b2.depreciation;
    const answer = [
      dr(L.bank, cost1),
      cr(L.dep, a1.depreciation),
      cr(L.cd, a1.closing),
      dr(L.bd, a1.closing),
      dr(L.bank, cost2),
      cr(L.dep, a2.depreciation + b1.depreciation),
      cr(L.cd, a2.closing + b1.closing),
      dr(L.bd, a2.closing + b1.closing),
      ...(result > 0 ? [dr(L.profit, result)] : []),
      cr(L.sale, proceeds),
      ...(result < 0 ? [cr(L.loss, -result)] : []),
      cr(L.dep, dep3),
      cr(L.cd, b2.closing),
      dr(L.bd, b2.closing),
    ];
    const the = s.asset.the;
    const ends = `${yearEnd(y)}, ${yearEnd(y + 1)} and ${yearEnd(y + 2)}`;
    const text = rng.pick([
      `${s.owner} credits depreciation directly to its ${account}. The table shows the purchases, repairs and sale relating to that account. Prepare the ${account} for the three years ended ${ends}.`,
      `Over three years, ${s.owner} bought and sold the assets below, all recorded in its ${account}; depreciation is written off directly in that account. Prepare the ${account} for the three years ended ${ends}.`,
      `Prepare the ${account} of ${s.owner} for the three years ended ${ends} from the details below. The business does not keep a provision for depreciation account.`,
    ]);
    const outcome = result > 0 ? 'profit' : 'loss';
    return formatBody(rng, {
      prompt: rich(text, [
        table(
          ['Date', 'Event', 'Amount'],
          [
            [d1, `First ${the} bought`, rupees(cost1)],
            [dr2, `Repairs to the first ${the}, charged to the Repairs A/c`, rupees(repairs)],
            [d2, `Second ${the} bought`, rupees(cost2)],
            [ds, `First ${the} sold`, rupees(proceeds)],
          ],
        ),
      ]),
      conventions: [methodConvention(method, rate), DIRECT, PUT_TO_USE, MONTHS_IN_USE, SALE_TO_DATE, ONE_ROW, BY_CHEQUE, FY_END],
      hints: [
        'Work year by year: bring down the balance, add purchases, take off depreciation, carry down what is left.',
        `In the year of sale, charge depreciation on the first ${the} up to the date of sale before working out the profit or loss.`,
        'Repairs are a revenue expense and stay out of the asset account.',
      ],
      working: [
        { title: `Year ended ${yearEnd(y)}`, text: `Depreciation on the first ${the} for ${months(m1)}: ${rupees(a1.depreciation)}; balance ${rupees(a1.closing)}.` },
        { title: `Year ended ${yearEnd(y + 1)}`, text: `First ${the} ${rupees(a2.depreciation)} + second ${the} for ${months(m2)} ${rupees(b1.depreciation)} = ${rupees(a2.depreciation + b1.depreciation)}; balance ${rupees(a2.closing + b1.closing)}.` },
        { title: `Year ended ${yearEnd(y + 2)}`, text: `First ${the} for ${months(ms)} ${rupees(atSale.depreciationToSale)} + second ${the} ${rupees(b2.depreciation)} = ${rupees(dep3)}; balance ${rupees(b2.closing)}.` },
        { title: capital(`${outcome} on sale`), text: `Book value on ${ds}: ${rupees(a2.closing)} - ${rupees(atSale.depreciationToSale)} = ${rupees(book)}; proceeds ${rupees(proceeds)}, so a ${outcome} of ${rupees(Math.abs(result))}.` },
      ],
      explanation: `The first ${the} had a book value of ${rupees(book)} on ${ds}; the sale for ${rupees(proceeds)} gives a ${outcome} of ${rupees(Math.abs(result))}, which clears it from the account. The second ${the} remains, carried down at ${rupees(b2.closing)}.`,
      title: account,
      answer,
      alternatives: alternativesFor(answer),
      needed: [L.bank, L.dep, L.cd, L.bd, L.sale, result > 0 ? L.profit : L.loss],
      distractors: [result > 0 ? L.loss : L.profit, 'To Depreciation A/c', 'By Provision for Depreciation A/c', 'To Repairs A/c'],
      errors: [
        err(result > 0 ? L.profit : L.loss, `Left out the depreciation on the first ${the} for the months of the year of sale.`, `It was used for ${months(ms)} of that year, so its book value on the date of sale is ${rupees(book)}.`, true),
        err(L.dep, `Charged a full year on the second ${the} in its first year.`, `It was in use for only ${months(m2)} of the year ended ${yearEnd(y + 1)}.`),
        err('To Repairs A/c', 'Entered the repairs in the asset account.', 'Repairs keep the asset working; they are a revenue expense and stay in the Repairs A/c.'),
        err(L.sale, 'Credited only the sale proceeds and left the rest of the book value in the account.', 'The whole book value of the asset sold leaves the account: the proceeds plus the loss, or less the profit.'),
      ],
    });
  },
  verify(q) {
    const mr = methodIn(q.conventions);
    const [d1, , c1] = tableRow(q, 0);
    const [d2, , c2] = tableRow(q, 2);
    const [ds, , sCell] = tableRow(q, 3);
    if (mr === null || d1 === undefined || d2 === undefined || ds === undefined) return false;
    const cost1 = readAmount(c1);
    const cost2 = readAmount(c2);
    const proceeds = readAmount(sCell);
    const y = fyOf(d1);
    const first = chargesByYear(mr.method, cost1, mr.rate, monthNo(d1), monthNo(ds) + 1);
    const second = chargesByYear(mr.method, cost2, mr.rate, monthNo(d2), (y + 3) * 12);
    const at = (m: Map<number, number>, fy: number) => m.get(fy) ?? 0;
    const bal1 = cost1 - at(first, y);
    const bal2 = bal1 - at(first, y + 1) + cost2 - at(second, y + 1);
    const book = cost1 - sumOf(first.values());
    const bal3 = cost2 - sumOf(second.values());
    const result = proceeds - book;
    return formatOk(q, [
      dr(L.bank, cost1),
      cr(L.dep, at(first, y)),
      cr(L.cd, bal1),
      dr(L.bd, bal1),
      dr(L.bank, cost2),
      cr(L.dep, at(first, y + 1) + at(second, y + 1)),
      cr(L.cd, bal2),
      dr(L.bd, bal2),
      ...(result > 0 ? [dr(L.profit, result)] : []),
      cr(L.sale, proceeds),
      ...(result < 0 ? [cr(L.loss, -result)] : []),
      cr(L.dep, at(first, y + 2) + at(second, y + 2)),
      cr(L.cd, bal3),
      dr(L.bd, bal3),
    ]);
  },
};

// ---------------------------------------------------------------- c7: provision for depreciation account

export const formatProvisionTemplate: Template<FormatQuestion> = {
  ...meta('A09.format-provision-account', 'c7', 'format', 'complex', 8, 2),
  generate(rng) {
    const s = assetScenario(rng);
    const { account } = ledgerOf(s.asset);
    const rate = rng.pick([10, 15, 20]);
    const a = rng.int(1, rate === 20 ? 2 : 3);
    const [d1, d2, i3, js] = [rng.int(0, 11), rng.int(0, 11), rng.int(1, 11), rng.int(0, 10)] as const;
    // No. 1 and No. 2 are numbered in date order: when both were bought in the same year, No. 1 comes first.
    const [i1, i2] = a === 1 && d1 > d2 ? [d2, d1] : [d1, d2];
    const y = s.startYear;
    const c1 = costFor(rng, [rate / 1200], 100000, 1500000);
    const c2 = costFor(rng, [rate / 1200], 100000, 1500000);
    const c3 = costFor(rng, [rate / 1200], 50000, 1200000);
    if (c1 === null || c2 === null || c3 === null) return null;
    const asset = (cost: number, m: number) => ({ cost, residual: 0, ratePct: rate, purchasedMonth: m });
    const one = schedule(asset(c1, 12 - i1), 'slm', a + 1);
    const two = schedule(asset(c2, 12 - i2), 'slm', 3);
    const three = schedule(asset(c3, 12 - i3), 'slm', 2);
    const sale = disposal(asset(c1, 12 - i1), 'slm', a + 1, js + 1, 0, true);
    const p1 = sumOf(one.slice(0, a).map((l) => l.depreciation));
    const p2 = two[0]?.depreciation ?? NaN;
    const opening = p1 + p2;
    const dep1 = (one[a]?.depreciation ?? NaN) + (two[1]?.depreciation ?? NaN) + (three[0]?.depreciation ?? NaN);
    const dep2 = sale.depreciationToSale + (two[2]?.depreciation ?? NaN) + (three[1]?.depreciation ?? NaN);
    const transfer = c1 - sale.bookValueAtSale;
    const bal1 = opening + dep1;
    const bal2 = bal1 + dep2 - transfer;
    const proceeds = proceedsFor(rng, sale.bookValueAtSale, c1, 0.6, 1.3);
    if (proceeds === null) return null;

    const item = (n: number) => `${capital(s.asset.the)} No. ${n}`;
    const ds = endOf(y + 1, js);
    const ends = `${yearEnd(y)} and ${yearEnd(y + 1)}`;
    const text = rng.pick([
      `${s.owner} keeps its ${account} at cost and credits depreciation to a Provision for Depreciation Account. On ${yearStart(y)} that account had a credit balance of ${rupees(opening)}, all of it on No. 1 and No. 2. No. 3 was bought during the first year, and No. 1 was sold on ${ds} for ${rupees(proceeds)}. Prepare the Provision for Depreciation A/c for the two years ended ${ends}.`,
      `The Provision for Depreciation A/c of ${s.owner} showed a credit balance of ${rupees(opening)} on ${yearStart(y)}, relating to No. 1 and No. 2 below; the ${account} is kept at cost. No. 1 was sold on ${ds} for ${rupees(proceeds)}. Prepare the Provision for Depreciation A/c for the two years ended ${ends}.`,
    ]);
    const answer = [
      givenRow(cr(L.provBd, opening)),
      cr(L.dep, dep1),
      dr(L.provCd, bal1),
      totalRow(bal1),
      cr(L.provBd, bal1),
      dr(`To ${account}`, transfer),
      cr(L.dep, dep2),
      dr(L.provCd, bal2),
      totalRow(bal1 + dep2),
      cr(L.provBd, bal2),
    ];
    const bare = account.replace(/ A\/c$/, '');
    return formatBody(rng, {
      prompt: rich(text, [
        table(
          ['Item', 'Bought on', 'Cost'],
          [
            [item(1), firstOf(y - a, i1), rupees(c1)],
            [item(2), firstOf(y - 1, i2), rupees(c2)],
            [item(3), firstOf(y, i3), rupees(c3)],
          ],
        ),
      ]),
      conventions: [slmRateConvention(rate), PROVISION, VIA_DEP, PUT_TO_USE, MONTHS_IN_USE, SALE_TO_DATE, TRANSFER_TO_ASSET, ONE_ROW, FY_END],
      hints: [
        'The opening balance is printed for you. Each year, credit the year’s depreciation on every item held.',
        'On the sale, take out all the depreciation on No. 1 from its purchase to the date of sale.',
        'The sale proceeds belong to the asset account, not to this one.',
      ],
      working: [
        { title: `Year ended ${yearEnd(y)}`, text: `No. 1 and No. 2 for a full year, No. 3 for ${months(12 - i3)}: ${rupees(dep1)}.` },
        { title: `Year ended ${yearEnd(y + 1)}`, text: `No. 1 for ${months(js + 1)}, No. 2 and No. 3 for a full year: ${rupees(dep2)}.` },
        { title: 'Transfer on the sale of No. 1', text: `All depreciation on No. 1 from ${firstOf(y - a, i1)} to ${ds}: ${rupees(transfer)}.` },
      ],
      explanation: `The provision grows by each year’s depreciation, credited through the Depreciation A/c. When No. 1 is sold, the ${rupees(transfer)} of depreciation on it is debited here and transferred to the ${account}, leaving ${rupees(bal2)} on the items still held.`,
      title: 'Provision for Depreciation A/c',
      answer,
      alternatives: alternativesFor(answer, { [`To ${account}`]: [`To ${bare}`, `To ${bare} Account`] }),
      needed: [L.provBd, L.dep, L.provCd, L.total, `To ${account}`],
      distractors: [`By ${account}`, 'To Depreciation A/c', 'To Loss on Sale A/c', 'By Bank A/c'],
      errors: [
        err(`To ${account}`, 'Transferred only the depreciation charged before the year of sale.', 'The transfer is all the depreciation on the item sold, including the months of the year of sale.', true),
        err(L.dep, 'Charged a full year on No. 3 in the year it was bought.', `No. 3 was in use for only ${months(12 - i3)} of that year.`),
        err(L.dep, 'Charged a full year on No. 1 in the year of sale.', `No. 1 was in use for only ${months(js + 1)} of the year of sale.`),
        err(`By ${account}`, 'Put the transfer on the credit side.', 'The transfer takes depreciation out of the provision, so the provision account is debited.'),
      ],
    });
  },
  verify(q) {
    const mr = methodIn(q.conventions);
    const rows = [0, 1, 2].map((r) => tableRow(q, r));
    const opening = rupeesIn(q.prompt.text)[0];
    const sold = /sold on (\d+ \w+ \d{4})/.exec(q.prompt.text)?.[1];
    if (mr === null || opening === undefined || sold === undefined || rows.some((r) => r[1] === undefined)) return false;
    const y = fyOf(q.prompt.text.match(/On (1 April \d{4})|on (1 April \d{4})/)?.slice(1).find(Boolean) ?? '');
    if (!Number.isFinite(y)) return false;
    const end = (y + 2) * 12;
    const walk = (r: number, to = end) => chargesByYear('slm', readAmount(rows[r]?.[2]), mr.rate, monthNo(rows[r]?.[1] ?? ''), to);
    const [one, two, three] = [walk(0, monthNo(sold) + 1), walk(1), walk(2)];
    const before = (m: Map<number, number>) => sumOf([...m.entries()].filter(([fy]) => fy < y).map(([, c]) => c));
    const at = (m: Map<number, number>, fy: number) => m.get(fy) ?? 0;
    if (!near(before(one) + before(two), opening)) return false;
    const dep1 = at(one, y) + at(two, y) + at(three, y);
    const dep2 = at(one, y + 1) + at(two, y + 1) + at(three, y + 1);
    const transfer = sumOf(one.values());
    const bal1 = opening + dep1;
    const bal2 = bal1 + dep2 - transfer;
    const account = accountIn(q.prompt) ?? q.answer.find((r) => r.label.startsWith('To ') && !r.label.startsWith('To Balance'))?.label.slice(3) ?? '';
    return formatOk(q, [
      givenRow(cr(L.provBd, opening)),
      cr(L.dep, dep1),
      dr(L.provCd, bal1),
      totalRow(bal1),
      cr(L.provBd, bal1),
      dr(`To ${account}`, transfer),
      cr(L.dep, dep2),
      dr(L.provCd, bal2),
      totalRow(bal1 + dep2),
      cr(L.provBd, bal2),
    ]);
  },
};

// ---------------------------------------------------------------- c7: journalising a year

const SET_ID = 'A09.set-journalise-year';
const SET_VERSION = 2;

export const setJournaliseYearTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c7', 'set', 'medium', 8),
  version: SET_VERSION,
  generate(rng, ctx) {
    const s = assetScenario(rng);
    const { account } = ledgerOf(s.asset);
    const rate = rng.pick([10, 15, 20, 25]);
    const i = rng.int(1, 11);
    const m = 12 - i;
    const old = costFor(rng, [rate / 100], 50000, 1500000);
    const added = costFor(rng, [(rate * m) / 1200], 50000, 1500000);
    if (old === null || added === null) return null;
    const depOld = wdvAnnual(old, rate);
    const depNew = schedule({ cost: added, residual: 0, ratePct: rate, purchasedMonth: m }, 'wdv', 1)[0]?.depreciation ?? NaN;
    const dep = depOld + depNew;
    const book = old - depOld;
    // The original cost is not given, so the proceeds are kept below the book value at the start of the
    // year: a used asset sold at a believable price, whether at a profit or a loss.
    const top = Math.min(book * 1.3, old * 0.98);
    const proceeds = Math.round((book * 0.7 + ((top - book * 0.7) * rng.int(0, 60)) / 60) / 1000) * 1000;
    if (proceeds <= 0 || proceeds === book || proceeds >= old) return null;
    const result = proceeds - book;
    const y = s.startYear;
    const bought = firstOf(y, i);
    const ended = yearEnd(y);
    const the = s.asset.the;

    let n = 0;
    const part = (p: { text: string; conventions: string[]; explanation: string; answer: EntryLine[]; narration: string; distractors: string[]; errors: CommonError<EntryLine[]>[] }): EntryQuestion | null => {
      n += 1;
      const body = entryBody(rng, { ...p, prompt: rich(p.text), hints: [], working: [] });
      if (body === null) return null;
      const { prompt, conventions, hints, working, explanation, accounts, answer, narration, errors } = body;
      return {
        id: `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`,
        templateId: SET_ID,
        topicId: TOPIC,
        conceptId: 'c7',
        kind: 'entry',
        difficulty: 'medium',
        marks: 2,
        prompt,
        conventions,
        hints,
        working,
        explanation,
        accounts,
        answer,
        narration,
        errors,
      };
    };
    const outcome = result > 0 ? 'profit' : 'loss';
    const items = [
      part({
        text: `(a) Journalise the purchase of the new ${the} on ${bought}.`,
        conventions: [BY_CHEQUE, PUT_TO_USE],
        explanation: `The new ${the} is an asset bought for use, so ${account} is debited and the bank is credited with ${rupees(added)}.`,
        answer: [line(account, 'dr', added), line(BANK, 'cr', added)],
        narration: `Being a new ${the} bought and paid for by cheque.`,
        distractors: ['Purchases A/c', 'Cash A/c'],
        errors: [
          err([line('Purchases A/c', 'dr', added), line(BANK, 'cr', added)], 'Debited Purchases A/c.', 'Purchases A/c is for goods bought for resale; an asset for use goes to its own account.', true),
          err([line(account, 'dr', added), line('Cash A/c', 'cr', added)], 'Credited Cash A/c.', 'The payment was made by cheque, so the Bank A/c is credited.'),
        ],
      }),
      part({
        text: `(b) Journalise the depreciation for the year ended ${ended}.`,
        conventions: [wdvConvention(rate), DIRECT, PUT_TO_USE, MONTHS_IN_USE, VIA_DEP],
        explanation: `The old ${the} carries a full year, ${rupees(depOld)}, and the new one ${months(m)}, ${rupees(depNew)}: ${rupees(dep)} in all.`,
        answer: [line(DEP, 'dr', dep), line(account, 'cr', dep)],
        narration: 'Being depreciation charged for the year.',
        distractors: [PROV, PL],
        errors: [
          err([line(DEP, 'dr', depOld + (added * rate) / 100), line(account, 'cr', depOld + (added * rate) / 100)], `Charged a full year on the new ${the}.`, `It was in use for only ${months(m)} of the year.`, true),
          err([line(DEP, 'dr', dep), line(PROV, 'cr', dep)], `Credited ${PROV}.`, 'No provision account is kept, so the asset account is credited.'),
          err([line(DEP, 'dr', depOld), line(account, 'cr', depOld)], `Charged depreciation on the old ${the} only.`, 'The new asset is depreciated too, for the months it was in use.'),
        ],
      }),
      part({
        text: `(c) Journalise the sale of the old ${the} on ${ended}.`,
        conventions: [DIRECT, BY_CHEQUE],
        explanation: `After the year’s depreciation the old ${the} stands at ${rupees(book)}; proceeds of ${rupees(proceeds)} give a ${outcome} of ${rupees(Math.abs(result))}.`,
        answer: directSale(account, proceeds, book),
        narration: `Being the old ${the} sold and the ${outcome} on sale recorded.`,
        distractors: [result > 0 ? LOSS : PROFIT, DEP],
        errors: [
          err(directSale(account, proceeds, old), 'Used the book value at the start of the year.', `The year’s depreciation of ${rupees(depOld)} was charged before the sale, so the book value is ${rupees(book)}.`, true),
          err([line(BANK, 'dr', proceeds), line(account, 'cr', proceeds)], `Credited the ${account} with the proceeds only.`, `The whole book value leaves the account, and the difference is the ${outcome} on sale.`),
        ],
      }),
      part({
        text: `(d) Journalise the transfer of the year’s depreciation on ${ended}.`,
        conventions: [VIA_DEP],
        explanation: `The Depreciation A/c balance of ${rupees(dep)} is closed by debiting the Profit and Loss A/c.`,
        answer: [line(PL, 'dr', dep), line(DEP, 'cr', dep)],
        narration: 'Being depreciation for the year transferred to the Profit and Loss A/c.',
        distractors: [PROV, account],
        errors: [
          err([line(DEP, 'dr', dep), line(PL, 'cr', dep)], 'Reversed the transfer.', 'Depreciation is an expense, so it is debited to the Profit and Loss A/c.', true),
          err([line(PL, 'dr', dep), line(PROV, 'cr', dep)], `Credited ${PROV}.`, 'The transfer closes the Depreciation A/c, so that account is credited.'),
        ],
      }),
    ];
    if (items.some((x) => x === null)) return null;
    const text = rng.pick([
      `${s.owner} credits depreciation directly to its ${account}. On ${yearStart(y)} the account held only an old ${the}. Journalise the four parts below for the year ended ${ended}.`,
      `The ${account} of ${s.owner} is kept without a provision account. Using the events below, journalise each part for the year ended ${ended}.`,
    ]);
    return {
      prompt: rich(text, [
        table(
          ['Date', 'Event', 'Amount'],
          [
            [yearStart(y), `Book value of the old ${the}`, rupees(old)],
            [bought, `New ${the} bought, paid by cheque`, rupees(added)],
            [ended, `Old ${the} sold after charging the year’s depreciation; proceeds received by cheque`, rupees(proceeds)],
          ],
        ),
      ]),
      conventions: [wdvConvention(rate), DIRECT, PUT_TO_USE, MONTHS_IN_USE, VIA_DEP, BY_CHEQUE, FY_END],
      hints: [
        'Take the parts in date order.',
        `Charge the old ${the} for a full year and the new one for the months in use.`,
        'The old asset’s book value at sale is after this year’s depreciation.',
      ],
      working: [
        { title: 'Depreciation', text: `${rupees(old)} × ${rate}% + ${rupees(added)} × ${rate}% × ${m}/12 = ${rupees(depOld)} + ${rupees(depNew)} = ${rupees(dep)}` },
        { title: 'Book value of the old asset at sale', text: `${rupees(old)} - ${rupees(depOld)} = ${rupees(book)}` },
        { title: capital(`${outcome} on sale`), text: `${rupees(proceeds)} - ${rupees(book)} = ${rupees(Math.abs(result))} ${outcome}` },
      ],
      explanation: `The purchase is capitalised, the year’s depreciation of ${rupees(dep)} is credited to the ${account}, the old ${the} leaves the account at ${rupees(book)} with a ${outcome} of ${rupees(Math.abs(result))}, and the depreciation is closed to the Profit and Loss A/c.`,
      items: items as EntryQuestion[],
    };
  },
  verify(q) {
    const mr = methodIn(q.conventions);
    const [start, , oldCell] = tableRow(q, 0);
    const [bought, , addedCell] = tableRow(q, 1);
    const [, , proceedsCell] = tableRow(q, 2);
    const account = accountIn(q.prompt);
    if (mr === null || start === undefined || bought === undefined || account === undefined) return false;
    const fy = fyOf(start);
    const [old, added, proceeds] = [readAmount(oldCell), readAmount(addedCell), readAmount(proceedsCell)];
    const depOld = chargesByYear('wdv', old, mr.rate, fy * 12, fy * 12 + 12).get(fy) ?? NaN;
    const dep = depOld + (chargesByYear('wdv', added, mr.rate, monthNo(bought), fy * 12 + 12).get(fy) ?? NaN);
    const book = old - depOld;
    const want = [
      [line(account, 'dr', added), line(BANK, 'cr', added)],
      [line(DEP, 'dr', dep), line(account, 'cr', dep)],
      directSale(account, proceeds, book),
      [line(PL, 'dr', dep), line(DEP, 'cr', dep)],
    ];
    return (
      q.items.length === 4 &&
      q.items.every((item, i) => item.kind === 'entry' && entryOk(item, (want[i] ?? []).map((l) => ({ ...l, amount: Math.round(l.amount) })))) &&
      [dep, book].every((x) => near(x, Math.round(x))) &&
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
  prompts: ((owner: string, asset: AssetName) => string)[];
  steps: ((asset: AssetName) => string)[];
  /** One pattern per step, in order: verify checks each step says what its mark is for. */
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
  version?: number;
}

function longTemplate(p: LongSpec): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length, p.version ?? 1),
    generate(rng): LongBody {
      const s = assetScenario(rng);
      return {
        prompt: rich(rng.pick(p.prompts)(s.owner, s.asset)),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((step) => ({ text: step(s.asset), marks: 1 })),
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

export const longSlmVsWdvTemplate = longTemplate({
  id: 'A09.long-slm-vs-wdv',
  conceptId: 'c2',
  difficulty: 'easy',
  prompts: [
    (o, a) => `The accountant of ${o} is choosing a depreciation method for ${a.a}. Distinguish between the straight-line method and the written-down value method, covering the meaning of each, the basis of the charge, how the yearly charge behaves over time, and the kind of asset each suits.`,
    (o, a) => `${o} has bought ${a.a} and must decide how to depreciate it. Explain how the straight-line method differs from the written-down value method: what each means, what the rate is applied to, how the charge moves from year to year, and where each is suitable.`,
    (o, a) => `Compare the straight-line and written-down value methods of depreciation for ${o}, which has just bought ${a.a}. Cover meaning, basis of calculation, the pattern of the yearly charge, and suitable assets.`,
  ],
  steps: [
    () => 'Straight-line method: the same amount is charged every year, so the cost less residual value is written off evenly over the useful life.',
    () => 'Written-down value method: a fixed rate is applied each year to the book value at the start of that year, so the asset is written down by a fixed percentage of a falling balance.',
    () => 'Basis: the straight-line charge is worked out on the original cost (less residual value); the written-down value charge is worked out on the opening book value of each year.',
    () => 'Effect over time: the straight-line charge stays equal every year, while the written-down value charge is highest in the first year and falls year after year.',
    () => 'Suitability: the straight-line method suits assets that give even service with little repair, such as furniture, leases and patents; the written-down value method suits plant and machinery and vehicles, whose usefulness falls faster in early years and whose repairs grow with age.',
  ],
  checks: [/^Straight-line method: .*same amount/, /^Written-down value method: .*book value at the start/, /^Basis: .*original cost.*opening book value/, /^Effect over time: .*equal.*falls/, /^Suitability: .*straight-line.*written-down value/],
  hints: ['Take each head in turn and say what each method does under it.', 'Think of how the yearly charge looks in year 1 and in year 5 under each method.'],
  working: 'Give one point under each head: meaning of each method, basis of the charge, pattern over time, and suitable assets.',
  explanation: 'The straight-line method spreads cost evenly on the original cost; the written-down value method applies a fixed rate to a falling book value, so its charge falls over time.',
});

export const longFactorsTemplate = longTemplate({
  id: 'A09.long-factors-of-depreciation',
  conceptId: 'c1',
  difficulty: 'easy',
  version: 2,
  prompts: [
    (o, a) => `${o} has just put ${a.a} into use. Explain the factors that must be considered in working out the depreciation to charge on it each year.`,
    (o, a) => `Before charging depreciation on ${a.a}, the accountant of ${o} must settle a few figures and choices. Explain the factors that decide the yearly depreciation.`,
    (o, a) => `What factors does ${o} need to consider in measuring the depreciation on ${a.a}? Explain each briefly.`,
  ],
  steps: [
    // The examples follow the asset's class: vehicles are delivered (and registered for the road), not installed.
    (a) =>
      `Cost of the asset: the price paid plus every cost of bringing it to working condition, such as ${
        isRoadVehicle(a) ? 'delivery and registration charges' : isVehicle(a) ? 'delivery charges and attachments fitted before first use' : 'freight, installation and trial runs'
      }; this is the amount to be written off.`,
    () => 'Estimated useful life: the period over which the business expects to use the asset, set by wear and tear, technical change (obsolescence) and any legal or contract limit.',
    () => 'Estimated residual value: the amount expected on disposal at the end of the useful life, net of disposal costs; cost less residual value is the depreciable amount.',
    () => 'Pattern of use and method: the method chosen should follow the way the asset’s benefits are used up, such as an even charge for even service or a falling charge where service is greater in early years.',
  ],
  checks: [/^Cost of the asset: .*working condition/, /^Estimated useful life: .*obsolescence/, /^Estimated residual value: .*depreciable amount/, /^Pattern of use and method: /],
  hints: ['Ask what amount is written off, over how long, and what is left at the end.', 'Then ask how the charge should be spread across the years.'],
  working: 'Name each factor, then say in a line what it means and how it affects the yearly charge.',
  explanation: 'The yearly depreciation depends on what the asset cost, how long it will be used, what it will fetch at the end, and a method that matches how its benefits are used up.',
});

export const longObjectivesTemplate = longTemplate({
  id: 'A09.long-objectives-of-depreciation',
  conceptId: 'c1',
  difficulty: 'medium',
  prompts: [
    (o, a) => `The owner of ${o} asks why depreciation must be charged on ${a.a} when no cash is paid out for it each year. Explain four objectives of providing depreciation.`,
    (o, a) => `${o} has never charged depreciation on its ${a.the}. Explain four reasons why depreciation should be provided.`,
    (o, a) => `Explain to the owner of ${o} four objectives served by charging depreciation on ${a.a}.`,
  ],
  steps: [
    () => 'Correct profit: the cost of the asset is a cost of earning revenue over its life, so a share is charged each year; without it, profit is overstated.',
    () => 'True financial position: the asset is shown in the balance sheet at cost less depreciation, its book value, instead of at a figure that overstates it.',
    () => 'Keeping funds in the business: depreciation lowers the profit available for withdrawal, so resources stay in the business to help replace the asset; depreciation itself brings in no cash.',
    () => 'Correct cost of production: depreciation on assets used in making goods is part of the cost of those goods, so leaving it out understates cost and can lead to prices set too low.',
  ],
  checks: [/^Correct profit: .*overstated/, /^True financial position: .*balance sheet/, /^Keeping funds in the business: .*no cash/, /^Correct cost of production: /],
  hints: ['Think about the profit figure, the balance sheet, the funds of the business and the cost of goods made.'],
  working: 'Give four objectives, each with a line on what goes wrong if depreciation is not charged.',
  explanation: 'Depreciation is charged to measure profit correctly, show assets at a fair book value, keep funds in the business for replacement, and work out the full cost of production.',
});

// ---------------------------------------------------------------- export

export const appliedTemplates: Template[] = [
  entryPurchaseTemplate,
  entryAnnualDirectTemplate,
  entryAnnualProvisionTemplate,
  entryTransferTemplate,
  entryDisposalLossTemplate,
  entryDisposalProvisionTemplate,
  formatOneYearTemplate,
  formatDisposalTemplate,
  formatProvisionTemplate,
  setJournaliseYearTemplate,
  longSlmVsWdvTemplate,
  longFactorsTemplate,
  longObjectivesTemplate,
];
