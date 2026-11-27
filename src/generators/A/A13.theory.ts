/**
 * A13 theory templates: true/false with a reason, multiple choice and long answers on the two accounts
 * (Receipts and Payments, Income and Expenditure), subscriptions, consumables, special items, special funds,
 * the capital fund and the Balance Sheet. Each `verify` judges the question from its text with a separate
 * rule list or recomputes the figure from the printed numbers.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { fundFor } from './A13.case';
import {
  ENTRANCE_CAPITAL,
  ENTRANCE_REVENUE,
  FUND_RULE,
  FY_END,
  LEGACY_RULE,
  LIFE_RULE,
  err,
  longTemplate,
  lower,
  mcqBody,
  meta,
  pickOrg,
  pickOrgWith,
  pickYear,
  rupees,
  rupeesIn,
  textOf,
  tfTemplate,
  yearEnd,
  yearStart,
  CONSUMABLES,
  type Org,
  type TfItem,
} from './A13.shared';

const amount = (rng: Rng, lo: number, hi: number, unit = 500) => rng.step(lo, hi, unit);

// ---------------------------------------------------------------- true/false, c1: the two accounts

const rpItems: ((o: Org, rng: Rng) => TfItem)[] = [
  (o, rng) => {
    const ok = rng.bool();
    return {
      statement: ok
        ? `The Receipts and Payments Account of ${o.name} records every cash receipt and payment of the year, whichever year it relates to.`
        : `The Receipts and Payments Account of ${o.name} records only the receipts and payments that relate to the current year.`,
      answer: ok,
      reason: 'The Receipts and Payments Account is a summary of the cash book, so it records all cash received and paid in the year, including arrears of last year and advances for next year.',
      mistake: ok ? 'Thought the account is limited to items of the current year.' : 'Accepted that the cash summary leaves out cash of other years.',
      why: 'Cash is cash whatever year it relates to; only the Income and Expenditure Account is limited to the year.',
      working: 'Receipts and Payments Account: all cash of the year, of any period, capital or revenue.',
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 2000, 30000));
    return {
      statement: ok
        ? `Depreciation of ${x} on the furniture of ${o.name} appears in the Income and Expenditure Account but not in the Receipts and Payments Account.`
        : `Depreciation of ${x} on the furniture of ${o.name} appears in its Receipts and Payments Account.`,
      answer: ok,
      reason: 'Depreciation is a non-cash expense: it is charged in the Income and Expenditure Account but never appears in the Receipts and Payments Account, which records only cash.',
      mistake: ok ? 'Thought depreciation is a cash payment.' : 'Accepted a non-cash expense in the cash summary.',
      why: 'No cash leaves the organisation when depreciation is charged.',
      working: 'Depreciation: Income and Expenditure Account only.',
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 5000, 80000));
    return {
      statement: ok
        ? `The closing balance of ${x} in the Receipts and Payments Account of ${o.name} is shown as cash and bank on the assets side of its Balance Sheet.`
        : `The closing balance of ${x} in the Receipts and Payments Account of ${o.name} is its surplus for the year.`,
      answer: ok,
      reason: 'The closing balance of the Receipts and Payments Account is the cash and bank in hand at the year end, an asset; the surplus is the balance of the Income and Expenditure Account.',
      mistake: ok ? 'Took the cash balance for the result of the year.' : 'Accepted the cash in hand as the surplus.',
      why: 'Cash includes capital receipts and leaves out accruals, so it is not the surplus.',
      working: 'Receipts and Payments balance: cash and bank (asset). Income and Expenditure balance: surplus or deficit.',
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    return {
      statement: ok
        ? `The Receipts and Payments Account of ${o.name} shows capital items, such as furniture bought, as well as revenue items.`
        : `The Receipts and Payments Account of ${o.name} shows only revenue items; furniture bought is left out of it.`,
      answer: ok,
      reason: 'Every cash payment is recorded in the Receipts and Payments Account, so furniture bought for cash appears in it although it is kept out of the Income and Expenditure Account.',
      mistake: ok ? 'Mixed up the Receipts and Payments Account with the Income and Expenditure Account.' : 'Accepted that a cash payment is left out of the cash summary.',
      why: 'The capital or revenue split matters only for the Income and Expenditure Account.',
      working: 'Furniture bought: Receipts and Payments Account (payment) and Balance Sheet (asset).',
    };
  },
];

function judgeRp(t: string): boolean | undefined {
  if (/records every cash receipt and payment of the year/.test(t)) return true;
  if (/records only the receipts and payments that relate to the current year/.test(t)) return false;
  if (/Depreciation .* appears in the Income and Expenditure Account but not/.test(t)) return true;
  if (/Depreciation .* appears in its Receipts and Payments Account/.test(t)) return false;
  if (/is shown as cash and bank on the assets side/.test(t)) return true;
  if (/is its surplus for the year/.test(t)) return false;
  if (/shows capital items, such as furniture bought/.test(t)) return true;
  if (/shows only revenue items/.test(t)) return false;
  return undefined;
}

export const tfRpTemplate = tfTemplate({
  id: 'A13.tf-receipts-and-payments',
  conceptId: 'c1',
  difficulty: 'easy',
  items: rpItems,
  hints: ['Is the item a movement of cash?', 'Does it belong to this year, and is it revenue?'],
  judge: judgeRp,
});

// ---------------------------------------------------------------- true/false, c2: subscriptions

const subItems: ((o: Org, rng: Rng) => TfItem)[] = [
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 2000, 20000));
    return {
      statement: `Subscriptions of ${x} received by ${o.name} for next year are shown on the ${ok ? 'liabilities' : 'assets'} side of its Balance Sheet.`,
      answer: ok,
      reason: 'Subscriptions received in advance are owed to the members as service next year, so they are a current liability and are deducted from this year’s subscriptions.',
      mistake: ok ? 'Thought money received in advance is an asset.' : 'Accepted an advance from members as an asset.',
      why: 'The cash is an asset already; the advance is what the organisation owes for it.',
      working: 'Received in advance: deducted from income, shown as a liability.',
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 2000, 20000));
    return {
      statement: `In the Income and Expenditure Account of ${o.name}, subscriptions of ${x} still due from members for this year are ${ok ? 'added to' : 'deducted from'} the subscriptions received.`,
      answer: ok,
      reason: 'Subscriptions due for the year are income of the year whether received or not, so the outstanding amount is added and also shown as a current asset.',
      mistake: ok ? 'Thought unpaid subscriptions are not income.' : 'Accepted deducting income that belongs to the year.',
      why: 'The Income and Expenditure Account is on the accrual basis.',
      working: 'Outstanding for this year: added to income, shown as an asset.',
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 2000, 20000));
    return {
      statement: ok
        ? `Arrears of ${x} for last year received by ${o.name} this year are not income of this year; they clear the subscriptions outstanding brought forward.`
        : `Arrears of ${x} for last year received by ${o.name} this year are income of this year, because the cash came in this year.`,
      answer: ok,
      reason: 'Arrears were income of last year, when they were shown as outstanding; receiving them this year only settles that asset.',
      mistake: ok ? 'Counted last year’s subscriptions as this year’s income.' : 'Accepted that the date of receipt decides the year of income.',
      why: 'Income belongs to the year for which it is due.',
      working: 'Arrears received: deducted from subscriptions received; they reduce the opening outstanding.',
    };
  },
];

function judgeSub(t: string): boolean | undefined {
  if (/for next year are shown on the liabilities side/.test(t)) return true;
  if (/for next year are shown on the assets side/.test(t)) return false;
  if (/still due from members for this year are added to/.test(t)) return true;
  if (/still due from members for this year are deducted from/.test(t)) return false;
  if (/are not income of this year; they clear/.test(t)) return true;
  if (/are income of this year, because the cash came in/.test(t)) return false;
  return undefined;
}

export const tfSubscriptionsTemplate = tfTemplate({
  id: 'A13.tf-subscriptions',
  conceptId: 'c2',
  difficulty: 'easy',
  items: subItems,
  hints: ['Which year does the subscription belong to?', 'Is it owed to the organisation or by it?'],
  judge: judgeSub,
});

// ---------------------------------------------------------------- true/false, c3: consumables

const consumableItems: ((o: Org, rng: Rng) => TfItem)[] = [
  (o, rng) => {
    const ok = rng.bool();
    const c = lower(o.consumable);
    const x = rupees(amount(rng, 20000, 120000, 1000));
    return {
      statement: ok
        ? `${o.name} bought ${c} for ${x} during the year. Its Income and Expenditure Account charges the ${c} consumed: opening stock plus purchases less closing stock.`
        : `${o.name} bought ${c} for ${x} during the year. Its Income and Expenditure Account charges the full ${x} purchased, whatever the stocks.`,
      answer: ok,
      reason: 'Only the consumable used up in the year is an expense; what is still in stock at the end is an asset carried to next year.',
      mistake: ok ? 'Charged the purchases instead of the amount used.' : 'Accepted the purchases as the expense.',
      why: 'Stocks at the start and the end change what was used.',
      working: 'Consumed = opening stock + purchases - closing stock.',
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    const c = lower(o.consumable);
    const x = rupees(amount(rng, 5000, 40000));
    return {
      statement: ok
        ? `The stock of ${c} of ${o.name} on 31 March, ${x}, is shown as an asset in its Balance Sheet.`
        : `The stock of ${c} of ${o.name} on 31 March, ${x}, is not shown in its Balance Sheet, because it is held for use and not for sale.`,
      answer: ok,
      reason: 'A consumable in hand at the year end will be used next year, so it is an asset in the Balance Sheet and is deducted in working out the amount consumed.',
      mistake: ok ? 'Thought only goods for sale can be stock.' : 'Accepted leaving an unused consumable out of the assets.',
      why: 'Anything of value carried to next year is an asset.',
      working: 'Closing stock of a consumable: deducted from consumption, shown as an asset.',
    };
  },
];

function judgeConsumable(t: string): boolean | undefined {
  if (/charges the .+ consumed: opening stock plus purchases less closing stock/.test(t)) return true;
  if (/charges the full ₹ [\d,]+ purchased/.test(t)) return false;
  if (/is shown as an asset in its Balance Sheet/.test(t)) return true;
  if (/is not shown in its Balance Sheet, because it is held for use/.test(t)) return false;
  return undefined;
}

export const tfConsumablesTemplate = tfTemplate({
  id: 'A13.tf-consumables',
  conceptId: 'c3',
  difficulty: 'easy',
  items: consumableItems,
  hints: ['Was the item used up in the year, or is it still in hand?'],
  judge: judgeConsumable,
});

// ---------------------------------------------------------------- true/false, c4: special items

const specialItems: ((o: Org, rng: Rng) => TfItem)[] = [
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 20000, 200000, 5000));
    return {
      statement: ok ? `A legacy of ${x} received by ${o.name} is added to its capital fund.` : `A legacy of ${x} received by ${o.name} is credited to its Income and Expenditure Account as income of the year.`,
      answer: ok,
      reason: 'A legacy is a non-recurring amount left by will, a capital receipt, so it is added to the capital fund and not treated as income.',
      mistake: ok ? 'Treated the legacy as income.' : 'Accepted a capital receipt as income.',
      why: 'Only recurring revenue receipts are income of the year.',
      working: 'Legacy: capital receipt, added to the capital fund.',
    };
  },
  (o, rng) => {
    const bv = amount(rng, 5000, 40000, 1000);
    const proceeds = bv + amount(rng, 1000, 8000, 500);
    const ok = rng.bool();
    return {
      statement: ok
        ? `Old furniture of ${o.name} with a book value of ${rupees(bv)} was sold for ${rupees(proceeds)}. Only the profit of ${rupees(proceeds - bv)} is credited to the Income and Expenditure Account.`
        : `Old furniture of ${o.name} with a book value of ${rupees(bv)} was sold for ${rupees(proceeds)}. The whole ${rupees(proceeds)} is credited to the Income and Expenditure Account.`,
      answer: ok,
      reason: 'The sale proceeds of an asset are a capital receipt; only the profit or loss on sale, the proceeds less the book value, is taken to the Income and Expenditure Account.',
      mistake: ok ? 'Treated the whole proceeds as income.' : 'Accepted the sale of an asset as income.',
      why: 'The book value was already an asset; only the gain over it is income.',
      working: `Profit on sale = ${rupees(proceeds)} - ${rupees(bv)} = ${rupees(proceeds - bv)}.`,
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 50000, 500000, 10000));
    return {
      statement: ok
        ? `A donation of ${x} given to ${o.name} specifically for a new building is credited to a Building Fund on the liabilities side.`
        : `A donation of ${x} given to ${o.name} specifically for a new building is credited to its Income and Expenditure Account.`,
      answer: ok,
      reason: 'A donation for a stated purpose is a capital receipt kept in a fund for that purpose, shown on the liabilities side, and never treated as income.',
      mistake: ok ? 'Treated an earmarked donation as income.' : 'Accepted an earmarked donation as income.',
      why: 'The donor tied the money to the building.',
      working: 'Specific donation: credited to the fund for its purpose.',
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 500, 6000));
    return {
      statement: ok
        ? `Sale of old newspapers for ${x} by ${o.name} is revenue income, credited to the Income and Expenditure Account.`
        : `Sale of old newspapers for ${x} by ${o.name} is a capital receipt, added to the capital fund.`,
      answer: ok,
      reason: 'Old newspapers were charged as an expense when bought, so their sale is a recurring revenue receipt credited to the Income and Expenditure Account.',
      mistake: ok ? 'Treated the sale of newspapers like the sale of an asset.' : 'Accepted a recurring small receipt as capital.',
      why: 'Newspapers are not a fixed asset.',
      working: 'Sale of old newspapers: revenue income.',
    };
  },
];

function judgeSpecial(t: string): boolean | undefined {
  if (/legacy of .* is added to its capital fund/.test(t)) return true;
  if (/legacy of .* is credited to its Income and Expenditure Account/.test(t)) return false;
  if (/Only the profit of ₹ [\d,]+ is credited/.test(t)) {
    const [bv, proceeds, profit] = rupeesIn(t);
    if (bv === undefined || proceeds === undefined || profit === undefined) return undefined;
    return profit === proceeds - bv;
  }
  if (/The whole ₹ [\d,]+ is credited/.test(t)) return false;
  if (/specifically for a new building is credited to a Building Fund/.test(t)) return true;
  if (/specifically for a new building is credited to its Income/.test(t)) return false;
  if (/newspapers .* is revenue income/.test(t)) return true;
  if (/newspapers .* is a capital receipt/.test(t)) return false;
  return undefined;
}

export const tfSpecialItemsTemplate = tfTemplate({
  id: 'A13.tf-special-items',
  conceptId: 'c4',
  difficulty: 'medium',
  items: specialItems,
  hints: ['Is the receipt recurring, or a one-off capital receipt?', 'Was it given for a stated purpose?'],
  judge: judgeSpecial,
});

// ---------------------------------------------------------------- true/false, c6: special funds

const fundItems: ((o: Org, rng: Rng) => TfItem)[] = [
  (o, rng) => {
    const f = fundFor(o);
    const ok = rng.bool();
    const x = rupees(amount(rng, 2000, 20000));
    return {
      statement: ok
        ? `Interest of ${x} on the investments of the ${f.name} of ${o.name} is added to the ${f.name}.`
        : `Interest of ${x} on the investments of the ${f.name} of ${o.name} is credited to its Income and Expenditure Account.`,
      answer: ok,
      reason: 'Income earned on the investments of a special fund belongs to that fund, so it is added to the fund and not credited to the Income and Expenditure Account.',
      mistake: ok ? 'Treated the fund’s income as general income.' : 'Accepted the fund’s income as general income.',
      why: 'The fund and everything it earns are kept for its purpose.',
      working: 'Interest on fund investments: added to the fund.',
    };
  },
  (o, rng) => {
    const f = fundFor(o);
    const ok = rng.bool();
    const x = rupees(amount(rng, 2000, 20000));
    return {
      statement: ok
        ? `${f.spentHead} of ${x}, met by ${o.name} out of its ${f.name}, are deducted from the ${f.name}.`
        : `${f.spentHead} of ${x}, met by ${o.name} out of its ${f.name}, are debited to the Income and Expenditure Account.`,
      answer: ok,
      reason: 'Spending on the purpose of a special fund is deducted from the fund; only an excess over the fund balance would be charged to the Income and Expenditure Account.',
      mistake: ok ? 'Charged the fund’s spending to income.' : 'Accepted charging the fund’s spending to income.',
      why: 'The fund was set aside to meet this spending.',
      working: 'Spending on the fund’s purpose: deducted from the fund.',
    };
  },
  (o, rng) => {
    const f = fundFor(o);
    const ok = rng.bool();
    return {
      statement: ok
        ? `In the Balance Sheet of ${o.name}, the ${f.name} is shown on the liabilities side and its investments on the assets side.`
        : `In the Balance Sheet of ${o.name}, the ${f.name} and its investments are set off against each other and neither is shown.`,
      answer: ok,
      reason: 'A special fund is a liability held for its purpose and the investments bought with it are assets, so both are shown, each on its own side.',
      mistake: ok ? 'Set off the fund against its investments.' : 'Accepted setting off a liability against an asset.',
      why: 'Liabilities and assets are shown in full, not netted.',
      working: 'Fund: liabilities side. Fund investments: assets side.',
    };
  },
];

function judgeFund(t: string): boolean | undefined {
  if (/investments of the .+ is added to the/.test(t)) return true;
  if (/investments of the .+ is credited to its Income/.test(t)) return false;
  if (/out of its .+, are deducted from the/.test(t)) return true;
  if (/out of its .+, are debited to the Income/.test(t)) return false;
  if (/is shown on the liabilities side and its investments on the assets side/.test(t)) return true;
  if (/are set off against each other/.test(t)) return false;
  return undefined;
}

export const tfFundsTemplate = tfTemplate({
  id: 'A13.tf-special-funds',
  conceptId: 'c6',
  difficulty: 'medium',
  items: fundItems,
  hints: ['Does the amount belong to the special fund?', 'Is anything ever set off in the Balance Sheet?'],
  judge: judgeFund,
});

// ---------------------------------------------------------------- true/false, c5: the capital fund

const capitalItems: ((o: Org, rng: Rng) => TfItem)[] = [
  (o, rng) => {
    const ok = rng.bool();
    return {
      statement: ok
        ? `The capital fund of ${o.name} at the start of the year is found by deducting its liabilities from its assets on that date.`
        : `The capital fund of ${o.name} at the start of the year is the opening balance of its Receipts and Payments Account.`,
      answer: ok,
      reason: 'The capital fund is the excess of assets over liabilities, found by an opening statement of affairs; the opening balance of the Receipts and Payments Account is only the cash and bank.',
      mistake: ok ? 'Took the cash balance as the capital fund.' : 'Accepted the cash balance as the capital fund.',
      why: 'Cash is only one of the assets.',
      working: 'Capital fund = assets - liabilities (statement of affairs).',
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 5000, 60000));
    return {
      statement: ok
        ? `A deficit of ${x} in the Income and Expenditure Account of ${o.name} is deducted from its capital fund.`
        : `A deficit of ${x} in the Income and Expenditure Account of ${o.name} is shown as an asset in its Balance Sheet.`,
      answer: ok,
      reason: 'An excess of expenditure over income reduces the capital fund, just as a surplus is added to it.',
      mistake: ok ? 'Showed the deficit as an asset.' : 'Accepted a deficit as an asset.',
      why: 'A deficit is a loss of the organisation’s own funds, not something it owns.',
      working: 'Closing capital fund = opening + capital receipts + surplus (or - deficit).',
    };
  },
  (o, rng) => {
    const ok = rng.bool();
    const x = rupees(amount(rng, 2000, 15000));
    return {
      statement: ok
        ? `In the opening statement of affairs of ${o.name}, subscriptions of ${x} received in advance last year are shown as a liability.`
        : `In the opening statement of affairs of ${o.name}, subscriptions of ${x} received in advance last year are shown as an asset.`,
      answer: ok,
      reason: 'Subscriptions received in advance are owed to the members as service in the new year, so they are a liability and reduce the capital fund.',
      mistake: ok ? 'Took an advance from members as an asset.' : 'Accepted an advance from members as an asset.',
      why: 'The organisation still has to serve the members for it.',
      working: 'Opening advance subscriptions: liability in the statement of affairs.',
    };
  },
];

function judgeCapital(t: string): boolean | undefined {
  if (/is found by deducting its liabilities from its assets/.test(t)) return true;
  if (/is the opening balance of its Receipts and Payments Account/.test(t)) return false;
  if (/deficit .* is deducted from its capital fund/.test(t)) return true;
  if (/deficit .* is shown as an asset/.test(t)) return false;
  if (/received in advance last year are shown as a liability/.test(t)) return true;
  if (/received in advance last year are shown as an asset/.test(t)) return false;
  return undefined;
}

export const tfCapitalFundTemplate = tfTemplate({
  id: 'A13.tf-capital-fund',
  conceptId: 'c5',
  difficulty: 'medium',
  items: capitalItems,
  hints: ['The capital fund is what the organisation owns less what it owes.'],
  judge: judgeCapital,
});

// ---------------------------------------------------------------- mcq, c4: treatment of a receipt

const T_CAP = 'Added to the capital fund';
const T_INC = 'Credited to the Income and Expenditure Account as income';
const T_FUND = 'Added to the fund kept for its stated purpose';
const T_SALE = 'Only the profit or loss on it goes to the Income and Expenditure Account';
const T_LIAB = 'Shown as a liability in the Balance Sheet';
const TREATMENTS = [T_CAP, T_INC, T_FUND, T_SALE, T_LIAB];
const NOUN: Record<string, string> = {
  [T_CAP]: 'a capital receipt for the capital fund',
  [T_INC]: 'income of the year',
  [T_FUND]: 'money for a special fund',
  [T_SALE]: 'the sale of an asset',
  [T_LIAB]: 'an amount owed by the organisation',
};

interface ReceiptItem {
  phrase: (o: Org, x: string) => string;
  short: string;
  right: string;
  key: string;
  why: string;
  /** Lowest, highest and step of a believable amount. */
  range: [number, number, number];
}

const RECEIPT_ITEMS: ReceiptItem[] = [
  { phrase: (o, x) => `a legacy of ${x} left to ${o.name} under a former member’s will`, short: 'legacy', right: T_CAP, key: T_INC, why: 'A legacy is a non-recurring capital receipt, added to the capital fund.', range: [20000, 200000, 5000] },
  { phrase: (o, x) => `a donation of ${x} given to ${o.name} for building a new hall`, short: 'donation for the hall', right: T_FUND, key: T_INC, why: 'A donation for a stated purpose is kept in a fund for that purpose.', range: [50000, 500000, 10000] },
  { phrase: (o, x) => `${x} from the sale of old newspapers by ${o.name}`, short: 'sale of old newspapers', right: T_INC, key: T_SALE, why: 'Newspapers were an expense when bought; their sale is a small recurring revenue receipt.', range: [500, 5000, 100] },
  { phrase: (o, x) => `${x} received by ${o.name} on selling an old computer`, short: 'sale of the old computer', right: T_SALE, key: T_INC, why: 'The proceeds of an asset are a capital receipt; only the gain or loss over the book value is income or expense.', range: [5000, 40000, 1000] },
  { phrase: (o, x) => `subscriptions of ${x} received by ${o.name} for next year`, short: 'advance subscriptions', right: T_LIAB, key: T_INC, why: 'Subscriptions for next year are owed back as service: a liability, not this year’s income.', range: [2000, 20000, 500] },
  { phrase: (o, x) => `interest of ${x} on the investments of the ${fundFor(o).name} of ${o.name}`, short: 'interest on the fund investments', right: T_FUND, key: T_INC, why: 'Income from the investments of a special fund is added to that fund.', range: [2000, 15000, 500] },
  { phrase: (o, x) => `hall rent of ${x} received by ${o.name} for this year`, short: 'hall rent', right: T_INC, key: T_CAP, why: 'Hall rent of the year is a recurring revenue receipt.', range: [5000, 40000, 1000] },
];

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const mcqTreatmentTemplate: Template<McqQuestion> = {
  ...meta('A13.mcq-treatment-of-receipt', 'c4', 'mcq', 'easy', 1),
  generate(rng) {
    const o = pickOrg(rng);
    const item = rng.pick(RECEIPT_ITEMS);
    const x = rupees(amount(rng, ...item.range));
    const what = item.phrase(o, x);
    const errors: CommonError<string>[] = TREATMENTS.filter((t) => t !== item.right).map((t) => err(t, `Treated the ${item.short} as ${NOUN[t] ?? ''}.`, item.why, t === item.key ? true : undefined));
    return mcqBody(rng, {
      prompt: rich(rng.pick([`How is ${what} treated in the final statements?`, `${capital(what)}: which treatment is correct?`])),
      conventions: [FY_END],
      hints: ['Is it a recurring receipt of this year?', 'Was it given for a stated purpose, or is it the sale of an asset?'],
      working: [{ title: 'Classify the receipt', text: item.why }],
      explanation: `${item.right}. ${item.why}`,
      correct: item.right,
      errors,
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const want = /legacy/.test(t)
      ? T_CAP
      : /for building a new hall/.test(t)
        ? T_FUND
        : /old newspapers/.test(t)
          ? T_INC
          : /selling an old computer/.test(t)
            ? T_SALE
            : /for next year/.test(t)
              ? T_LIAB
              : /on the investments of the/.test(t)
                ? T_FUND
                : /hall rent/i.test(t)
                  ? T_INC
                  : undefined;
    return want !== undefined && textOf(q, q.answer) === want && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- mcq, c4: capital or revenue receipt

const CAPITAL_RECEIPTS = ['A legacy received under a will', 'A donation received for building a new wing', 'Sale proceeds of an old computer', 'Life membership fees received'];
const REVENUE_RECEIPTS = ['Annual subscriptions for the year', 'Hall rent received for the year', 'Sale of old newspapers', 'Interest on the savings bank account', 'Locker rent received for the year'];

export const mcqCapitalRevenueTemplate: Template<McqQuestion> = {
  ...meta('A13.mcq-capital-or-revenue', 'c4', 'mcq', 'medium', 1),
  generate(rng) {
    const o = pickOrg(rng);
    const askCapital = rng.bool();
    const right = askCapital ? rng.pick(CAPITAL_RECEIPTS.filter((c) => c !== 'Life membership fees received')) : rng.pick(REVENUE_RECEIPTS);
    const keyItem = askCapital ? 'Sale of old newspapers' : 'Sale proceeds of an old computer';
    const pool = askCapital ? REVENUE_RECEIPTS : CAPITAL_RECEIPTS;
    const others = rng.shuffle(pool.filter((p) => p !== keyItem && p !== right)).slice(0, 2);
    const errors: CommonError<string>[] = [
      err(keyItem, askCapital ? 'Took the sale of old newspapers for the sale of an asset.' : 'Took the sale of an asset as income.', askCapital ? 'Newspapers are an expense when bought; their sale is revenue.' : 'Proceeds of an asset are a capital receipt; only the profit or loss on it is revenue.', true),
      ...others.map((p) => err(p, askCapital ? 'Chose a recurring receipt of the year.' : 'Chose a capital receipt.', askCapital ? 'It recurs every year in the normal course: a revenue receipt.' : 'It is non-recurring and adds to the capital or a fund: a capital receipt.')),
    ];
    return mcqBody(rng, {
      prompt: rich(`Which of these receipts of ${o.name} is a ${askCapital ? 'capital' : 'revenue'} receipt?`),
      conventions: [FY_END, LIFE_RULE],
      hints: ['Revenue receipts recur in the normal course of the year’s activities.', 'Capital receipts are one-off, or come from selling an asset, or are tied to a purpose.'],
      working: [{ title: 'Classify', text: `${right}: ${askCapital ? 'capital' : 'revenue'} receipt.` }],
      explanation: `${right} is a ${askCapital ? 'capital' : 'revenue'} receipt; the others are ${askCapital ? 'revenue' : 'capital'} receipts.`,
      correct: right,
      errors,
    });
  },
  verify(q) {
    const askCapital = /is a capital receipt\?$/.test(q.prompt.text);
    const isCap = (s: string) => CAPITAL_RECEIPTS.includes(s);
    const ans = textOf(q, q.answer);
    return isCap(ans) === askCapital && q.options.filter((o) => isCap(o.text) === askCapital).length === 1 && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- mcq, c1: which account shows it

const RP_ONLY = ['Opening balance of cash and bank', 'Purchase of furniture paid in cash', 'A legacy received by cheque', 'Subscriptions received in advance for next year'];
const IE_ONLY = ['Depreciation on furniture', 'Salaries outstanding at the year end', 'Loss on sale of old furniture', 'Subscriptions due for this year but unpaid'];
const BOTH = ['Salaries paid for this year', 'Hall rent received for this year', 'Electricity charges paid for this year'];

export const mcqWhichAccountTemplate: Template<McqQuestion> = {
  ...meta('A13.mcq-which-account', 'c1', 'mcq', 'easy', 1),
  generate(rng) {
    const o = pickOrg(rng);
    const rpOnly = rng.bool();
    const right = rng.pick(rpOnly ? RP_ONLY : IE_ONLY);
    const both = rng.pick(BOTH);
    const wrong = rng.shuffle(rpOnly ? IE_ONLY : RP_ONLY).slice(0, 2);
    const errors: CommonError<string>[] = [
      err(both, 'Chose an item that appears in both accounts.', 'A revenue item of this year paid or received in cash appears in both.', true),
      ...wrong.map((w) =>
        rpOnly
          ? err(w, 'Chose a non-cash or accrual item.', 'It moves no cash in the year, so it appears only in the Income and Expenditure Account.')
          : err(w, 'Chose a cash item that is capital or not of this year.', 'It appears only in the Receipts and Payments Account.'),
      ),
    ];
    const ask = rpOnly ? 'appears in the Receipts and Payments Account but not in the Income and Expenditure Account' : 'appears in the Income and Expenditure Account but not in the Receipts and Payments Account';
    return mcqBody(rng, {
      prompt: rich(`Which of these items of ${o.name} ${ask}?`),
      conventions: [FY_END],
      hints: ['The Receipts and Payments Account records cash of any kind and any year.', 'The Income and Expenditure Account records revenue items of this year, cash or not.'],
      working: [{ title: 'Classify', text: `${right}: ${rpOnly ? 'cash, but capital or not of this year' : 'revenue of this year, but no cash moves'}.` }],
      explanation: `${right}. ${rpOnly ? 'It is a cash item, but not revenue of this year.' : 'It is revenue of this year, but no cash moved in the year.'}`,
      correct: right,
      errors,
    });
  },
  verify(q) {
    const rpOnly = /appears in the Receipts and Payments Account but not/.test(q.prompt.text);
    const pool = rpOnly ? RP_ONLY : IE_ONLY;
    return pool.includes(textOf(q, q.answer)) && q.options.filter((o) => pool.includes(o.text)).length === 1 && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- mcq, c7: where it goes in the Balance Sheet

const P_CL = 'Liabilities side, as a current liability';
const P_CA = 'Assets side, as a current asset';
const P_FUND = 'Liabilities side, as a separate fund';
const P_INV = 'Assets side, as an investment';
const P_CAP = 'Liabilities side, added to the capital fund';
const P_NONE = 'Not shown in the Balance Sheet';
const PLACES = [P_CL, P_CA, P_FUND, P_INV, P_CAP, P_NONE];

interface PlaceItem {
  phrase: (o: Org, x: string) => string;
  right: string;
  key: string;
  keyMistake: string;
  why: string;
  /** Lowest, highest and step of a believable amount, when the default does not fit. */
  range?: [number, number, number];
}

const PLACE_ITEMS: PlaceItem[] = [
  { phrase: (o, x) => `Subscriptions of ${x} received in advance for next year`, right: P_CL, key: P_CA, keyMistake: 'Took money received in advance as an asset.', why: 'The organisation owes the members a year of service for it.' },
  { phrase: (o, x) => `Subscriptions of ${x} due for this year but unpaid`, right: P_CA, key: P_CL, keyMistake: 'Took an amount due to the organisation as owed by it.', why: 'Members owe the amount to the organisation.' },
  { phrase: (o, x) => `Stock of ${lower(o.consumable)} in hand, ${x}`, right: P_CA, key: P_NONE, keyMistake: 'Treated the consumable as used up.', why: 'Unused stock will be used next year: an asset.' },
  { phrase: (o, x) => `Creditors for ${lower(o.consumable)}, ${x}`, right: P_CL, key: P_CA, keyMistake: 'Took an amount owed as an asset.', why: 'The organisation owes its suppliers.' },
  { phrase: (o, x) => `The balance of the ${fundFor(o).name}, ${x}`, right: P_FUND, key: P_CAP, keyMistake: 'Merged the special fund with the capital fund.', why: 'A special fund is kept for its purpose and shown separately.' },
  { phrase: (o, x) => `Investments of the ${fundFor(o).name}, ${x}`, right: P_INV, key: P_FUND, keyMistake: 'Put the investments with the fund on the liabilities side.', why: 'The investments are assets bought with the fund’s money.' },
  { phrase: (o, x) => `A legacy of ${x} received during the year`, right: P_CAP, key: P_NONE, keyMistake: 'Treated the legacy as income that is used up in the surplus.', why: 'A legacy is a capital receipt added to the capital fund.', range: [20000, 200000, 5000] },
];

export const mcqBalanceSheetTemplate: Template<McqQuestion> = {
  ...meta('A13.mcq-balance-sheet-placement', 'c7', 'mcq', 'easy', 1, 2),
  generate(rng) {
    const o = pickOrg(rng);
    const item = rng.pick(PLACE_ITEMS);
    const x = rupees(amount(rng, ...(item.range ?? [2000, 100000, 1000])));
    const errors: CommonError<string>[] = PLACES.filter((p) => p !== item.right).map((p) =>
      p === item.key ? err(p, item.keyMistake, item.why, true) : err(p, `Placed it as: ${p.charAt(0).toLowerCase()}${p.slice(1)}.`, item.why),
    );
    return mcqBody(rng, {
      prompt: rich(`${item.phrase(o, x)}: where is this shown in the Balance Sheet of ${o.name} on 31 March?`),
      conventions: [FY_END],
      hints: ['Is it owed to the organisation, or by it?', 'Is it a special fund, a fund investment, or part of the capital fund?'],
      working: [{ title: 'Place the item', text: `${item.right}. ${item.why}` }],
      explanation: `${item.right}. ${item.why}`,
      correct: item.right,
      errors,
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const want = /received in advance/.test(t)
      ? P_CL
      : /due for this year but unpaid/.test(t)
        ? P_CA
        : /^Stock of/.test(t)
          ? P_CA
          : /^Creditors for/.test(t)
            ? P_CL
            : /^The balance of the/.test(t)
              ? P_FUND
              : /^Investments of the/.test(t)
                ? P_INV
                : /^A legacy/.test(t)
                  ? P_CAP
                  : undefined;
    return want !== undefined && textOf(q, q.answer) === want && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- mcq, c2: subscription income

export const mcqSubscriptionTemplate: Template<McqQuestion> = {
  ...meta('A13.mcq-subscription-income', 'c2', 'mcq', 'medium', 1),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const recv = amount(rng, 80000, 300000, 1000);
    const [o1, o2, a1, a2] = [amount(rng, 2000, 15000), amount(rng, 2000, 15000), amount(rng, 1000, 10000), amount(rng, 1000, 10000)];
    if (new Set([o1, o2, a1, a2]).size < 4) return null;
    const inc = recv - o1 + o2 + a1 - a2;
    return mcqBody(rng, {
      prompt: rich(
        `During the year ended ${yearEnd(y)}, ${o.name} received subscriptions of ${rupees(recv)}. Subscriptions outstanding were ${rupees(o1)} on ${yearStart(y)} and ${rupees(o2)} on ${yearEnd(y)}; subscriptions received in advance were ${rupees(a1)} on ${yearStart(y)} and ${rupees(a2)} on ${yearEnd(y)}. What is the subscription income of the year?`,
      ),
      conventions: [FY_END, 'The subscriptions received include the arrears of last year and the advance for next year.'],
      hints: ['Start from the cash and adjust for all four balances.', 'Last year’s arrears and next year’s advance come off; this year’s dues and last year’s advance go on.'],
      working: [{ title: 'Income', text: `${rupees(recv)} - ${rupees(o1)} + ${rupees(o2)} + ${rupees(a1)} - ${rupees(a2)} = ${rupees(inc)}` }],
      explanation: `The subscription income is ${rupees(inc)}.`,
      correct: rupees(inc),
      errors: [
        err(rupees(recv + o1 + o2 - a1 - a2), 'Added last year’s arrears and deducted last year’s advance.', 'Arrears received now were last year’s income; last year’s advance is this year’s income.', true),
        err(rupees(recv), 'Took the cash received as the income.', 'Income is on the accrual basis.'),
        err(rupees(recv + o2 - a2), 'Ignored the opening balances.', 'The balances on 1 April also change the income of the year.'),
        err(rupees(recv - o1 + a1), 'Ignored the closing balances.', 'The balances on 31 March are adjusted too.'),
      ],
    });
  },
  verify(q) {
    const [recv, o1, o2, a1, a2] = rupeesIn(q.prompt.text);
    if (a2 === undefined || recv === undefined || o1 === undefined || o2 === undefined || a1 === undefined) return false;
    return textOf(q, q.answer) === rupees(a1 + recv + o2 - o1 - a2) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- mcq, c3: consumables with creditors

export const mcqConsumablesTemplate: Template<McqQuestion> = {
  ...meta('A13.mcq-consumables', 'c3', 'mcq', 'medium', 1, 2),
  generate(rng) {
    const c = rng.pick(CONSUMABLES);
    const o = pickOrgWith(rng, c);
    const lc = lower(c);
    const [s1, s2, c1, c2] = [amount(rng, 4000, 30000), amount(rng, 4000, 30000), amount(rng, 2000, 15000), amount(rng, 2000, 15000)];
    if (new Set([s1, s2, c1, c2]).size < 4) return null;
    const paid = amount(rng, 20000, 120000, 1000);
    const used = s1 + paid - c1 + c2 - s2;
    // A believable consumption, and every option (the named slips too) a positive amount.
    if (used < 10000 || [s1 + paid - s2, s1 + paid + c1 - c2 - s2, s2 + paid - c1 + c2 - s1].some((v) => v <= 0)) return null;
    return mcqBody(rng, {
      prompt: rich(
        `${o.name} paid ${rupees(paid)} to suppliers of ${lc} during the year. Stock of ${lc} was ${rupees(s1)} at the start and ${rupees(s2)} at the end; creditors for ${lc} were ${rupees(c1)} at the start and ${rupees(c2)} at the end. What amount of ${lc} consumed is charged in the Income and Expenditure Account?`,
      ),
      conventions: [FY_END, 'Every purchase was on credit.'],
      hints: ['Purchases = payments - opening creditors + closing creditors.', 'Consumed = opening stock + purchases - closing stock.'],
      working: [{ title: 'Consumed', text: `${rupees(s1)} + (${rupees(paid)} - ${rupees(c1)} + ${rupees(c2)}) - ${rupees(s2)} = ${rupees(used)}` }],
      explanation: `Purchases of ${rupees(paid - c1 + c2)} adjusted for the stocks give ${rupees(used)} consumed.`,
      correct: rupees(used),
      errors: [
        err(rupees(s1 + paid - s2), 'Took the cash paid as the purchases.', 'Payments include last year’s creditors and leave out this year’s.', true),
        err(rupees(paid - c1 + c2), 'Gave the purchases, not the amount consumed.', 'The stocks change what was used.'),
        err(rupees(s1 + paid + c1 - c2 - s2), 'Added the opening creditors and deducted the closing creditors.', 'Opening creditors were last year’s purchases; closing creditors are this year’s.'),
        err(rupees(s2 + paid - c1 + c2 - s1), 'Swapped the opening and closing stock.', 'Opening stock is added, closing stock deducted.'),
      ],
    });
  },
  verify(q) {
    const [paid, s1, s2, c1, c2] = rupeesIn(q.prompt.text);
    if (paid === undefined || s1 === undefined || s2 === undefined || c1 === undefined || c2 === undefined) return false;
    return textOf(q, q.answer) === rupees(s1 + (paid + c2 - c1) - s2) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- mcq, c6: spending beyond a special fund

export const mcqFundExcessTemplate: Template<McqQuestion> = {
  ...meta('A13.mcq-fund-excess', 'c6', 'mcq', 'complex', 1),
  generate(rng) {
    const o = pickOrg(rng);
    const f = fundFor(o);
    const bal = amount(rng, 10000, 60000, 1000);
    const excess = amount(rng, 2000, 15000, 500);
    const spent = bal + excess;
    return mcqBody(rng, {
      prompt: rich(`The ${f.name} of ${o.name} stood at ${rupees(bal)} after adding the year’s interest on its investments. ${f.spentHead} during the year came to ${rupees(spent)}. How are these shown in the final statements?`),
      conventions: [FY_END, FUND_RULE, 'Spending beyond the balance of the fund is an expense of the year.'],
      hints: ['The fund meets the spending as far as its balance goes.', 'A fund cannot show a debit balance as an asset.'],
      working: [{ title: 'Excess', text: `${rupees(spent)} - ${rupees(bal)} = ${rupees(excess)}` }],
      explanation: `The ${f.name} meets ${rupees(bal)} and closes at nil; the excess ${rupees(excess)} is an expense in the Income and Expenditure Account.`,
      correct: `${f.name} closed at nil; ${rupees(excess)} debited to the Income and Expenditure Account`,
      errors: [
        err(`${f.name} shown on the assets side at ${rupees(excess)}`, 'Showed the overspent fund as an asset.', 'Overspending is a cost of the year, not something the organisation owns.', true),
        err(`${rupees(spent)} debited to the Income and Expenditure Account; ${f.name} kept at ${rupees(bal)}`, 'Charged all the spending to income and left the fund untouched.', 'The fund was set aside for this spending and meets it first.'),
        err(`${f.name} closed at nil; ${rupees(excess)} deducted directly from the capital fund`, 'Took the excess straight to the capital fund.', 'An expense of the year goes through the Income and Expenditure Account.'),
      ],
    });
  },
  verify(q) {
    const [bal, spent] = rupeesIn(q.prompt.text);
    if (bal === undefined || spent === undefined || spent <= bal) return false;
    const a = textOf(q, q.answer);
    return a.endsWith(`closed at nil; ${rupees(spent - bal)} debited to the Income and Expenditure Account`) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- mcq, c5: the closing capital fund

export const mcqCapitalFundTemplate: Template<McqQuestion> = {
  ...meta('A13.mcq-capital-fund-closing', 'c5', 'mcq', 'complex', 1),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const cf1 = amount(rng, 150000, 900000, 5000);
    const result = amount(rng, 5000, 80000, 500) * (rng.bool(0.7) ? 1 : -1);
    const legacy = amount(rng, 20000, 100000, 5000);
    const entrance = amount(rng, 5000, 30000, 500);
    const capitalised = rng.bool();
    const adds = legacy + (capitalised ? entrance : 0);
    const cf2 = cf1 + adds + result;
    const word = result > 0 ? `a surplus of ${rupees(result)}` : `a deficit of ${rupees(-result)}`;
    return mcqBody(rng, {
      prompt: rich(
        `${o.name} had a capital fund of ${rupees(cf1)} on ${yearStart(y)}. During the year it received a legacy of ${rupees(legacy)} and entrance fees of ${rupees(entrance)}. Its Income and Expenditure Account for the year ended ${yearEnd(y)}, prepared on the conventions below, shows ${word}. What is the capital fund on ${yearEnd(y)}?`,
      ),
      conventions: [FY_END, LEGACY_RULE, capitalised ? ENTRANCE_CAPITAL : ENTRANCE_REVENUE],
      hints: ['Add the capital receipts to the opening capital fund.', 'A surplus is added and a deficit deducted; revenue entrance fees are already inside the result.'],
      working: [{ title: 'Capital fund', text: `${rupees(cf1)} + ${rupees(adds)} ${result > 0 ? '+' : '-'} ${rupees(Math.abs(result))} = ${rupees(cf2)}` }],
      explanation: `Opening ${rupees(cf1)} plus the legacy${capitalised ? ' and the capitalised entrance fees' : ''} (${rupees(adds)}), ${result > 0 ? 'plus the surplus' : 'less the deficit'}: ${rupees(cf2)}.`,
      correct: rupees(cf2),
      errors: [
        err(rupees(cf1 + result), 'Did not add the capital receipts.', 'A legacy (and capitalised entrance fees) is added straight to the capital fund.', true),
        err(rupees(capitalised ? cf2 - entrance : cf2 + entrance), capitalised ? 'Treated the entrance fees as revenue.' : 'Added the revenue entrance fees again.', capitalised ? 'Here entrance fees are capitalised, so they are added to the capital fund.' : 'Revenue entrance fees are already part of the surplus or deficit.'),
        err(rupees(cf2 - 2 * result), result > 0 ? 'Deducted the surplus.' : 'Added the deficit.', 'A surplus increases the capital fund and a deficit reduces it.'),
        err(rupees(cf1 + adds), 'Left out the result of the year.', 'The surplus or deficit is carried to the capital fund.'),
      ],
    });
  },
  verify(q) {
    const [cf1, legacy, entrance, result] = rupeesIn(q.prompt.text);
    if (cf1 === undefined || legacy === undefined || entrance === undefined || result === undefined) return false;
    const signed = /shows a deficit/.test(q.prompt.text) ? -result : result;
    const cap = q.conventions.includes(ENTRANCE_CAPITAL) ? entrance : 0;
    return textOf(q, q.answer) === rupees(cf1 + legacy + cap + signed) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- long answers

export const longRpVsIeTemplate = longTemplate({
  id: 'A13.long-receipts-and-payments-vs-income-and-expenditure',
  conceptId: 'c1',
  difficulty: 'easy',
  prompts: [
    (o) => `The secretary of ${o.name} asks why the treasurer prepares an Income and Expenditure Account when a Receipts and Payments Account is already ready. Distinguish between the two accounts.`,
    (o) => `Give four points of difference between the Receipts and Payments Account and the Income and Expenditure Account of ${o.name}.`,
    (o) => `Explain how the Income and Expenditure Account of ${o.name} differs from its Receipts and Payments Account.`,
  ],
  steps: [
    'Nature: the Receipts and Payments Account is a summary of the cash book (a real account); the Income and Expenditure Account is a revenue account, like a Profit and Loss Account (a nominal account).',
    'Items: the Receipts and Payments Account records all cash received and paid, capital or revenue, of any year; the Income and Expenditure Account records only revenue items of the current year.',
    'Basis: the Receipts and Payments Account is on the cash basis; the Income and Expenditure Account is on the accrual basis, so it includes outstanding and prepaid items and non-cash items such as depreciation.',
    'Balance: the Receipts and Payments Account opens and closes with the cash and bank balance; the Income and Expenditure Account ends with a surplus or deficit, carried to the capital fund.',
  ],
  checks: [/^Nature: .*cash book.*revenue account/, /^Items: .*capital or revenue.*only revenue items/, /^Basis: .*cash basis.*accrual basis.*depreciation/, /^Balance: .*cash and bank.*surplus or deficit/],
  hints: ['Compare the two accounts on nature, items, basis and balance.'],
  working: 'Four points: nature, items, basis, balance.',
  explanation: 'The Receipts and Payments Account summarises cash of every kind and year; the Income and Expenditure Account measures the surplus or deficit of the year on the accrual basis.',
});

export const longSpecialItemsTemplate = longTemplate({
  id: 'A13.long-special-items',
  conceptId: 'c4',
  difficulty: 'medium',
  prompts: [
    (o) => `The new treasurer of ${o.name} is unsure how to treat some receipts. Explain the treatment of legacies, donations, entrance fees, life membership fees and the sale of old assets.`,
    (o) => `How are the following treated in the final statements of ${o.name}: legacies, donations, entrance fees, life membership fees and the sale of old assets? Explain each.`,
  ],
  steps: [
    'Legacies: an amount left by will is a non-recurring capital receipt, added to the capital fund.',
    'Donations: a donation for a stated purpose is credited to a fund for that purpose on the liabilities side; a general donation is usually treated as income, though a large one may be capitalised.',
    'Entrance fees: paid once on joining; the organisation may capitalise them, or treat them as revenue because they are usually small and new members join every year. The rules of the organisation decide.',
    'Life membership fees: paid once instead of yearly subscriptions, so they are a capital receipt, added to the capital fund (or a life membership fund).',
    'Sale of old assets: the proceeds are a capital receipt; only the profit or loss over the book value goes to the Income and Expenditure Account. The sale of old newspapers is revenue income.',
  ],
  checks: [/^Legacies: .*capital fund/, /^Donations: .*stated purpose.*general donation/, /^Entrance fees: .*capitalise.*revenue/, /^Life membership fees: .*capital receipt/, /^Sale of old assets: .*profit or loss/],
  hints: ['For each item ask: is it recurring, and was it given for a purpose?'],
  working: 'Five points, one for each item.',
  explanation: 'Recurring receipts of the year are income; one-off receipts, receipts for a stated purpose and the proceeds of assets are capital, with only the profit or loss on sale taken to income.',
});

export const theoryTemplates: Template[] = [
  tfRpTemplate,
  tfSubscriptionsTemplate,
  tfConsumablesTemplate,
  tfSpecialItemsTemplate,
  tfFundsTemplate,
  tfCapitalFundTemplate,
  mcqTreatmentTemplate,
  mcqCapitalRevenueTemplate,
  mcqWhichAccountTemplate,
  mcqBalanceSheetTemplate,
  mcqSubscriptionTemplate,
  mcqConsumablesTemplate,
  mcqFundExcessTemplate,
  mcqCapitalFundTemplate,
  longRpVsIeTemplate,
  longSpecialItemsTemplate,
];
