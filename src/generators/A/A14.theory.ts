/**
 * A14 theory templates: true/false with a reason, multiple choice and long answers on the single entry
 * system, the statement of affairs, and the sides of the total debtors and total creditors accounts.
 * Each `verify` judges the question from its text with a separate rule list.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, longTemplate, mcqBody, meta, optionText, pickTrader, pickYear, rupees, tfTemplate, yearEnd, yearStart, type TfItem, type Trader } from './A14.shared';

const amount = (rng: Rng, lo: number, hi: number, unit = 500) => rng.step(lo, hi, unit);

// ---------------------------------------------------------------- c1: the single entry system

const singleEntryItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const ok = rng.bool();
    return {
      statement: `${t.owner} keeps the books of ${t.firm} on the single entry system: a cash book and the personal accounts of debtors and creditors${ok ? ', but no real or nominal accounts' : ', and also a full set of real and nominal accounts'}. This is a typical single entry record.`,
      answer: ok,
      reason: 'Single entry usually keeps only a cash book and personal accounts; real and nominal accounts are not kept, which is why a full set of final accounts cannot be drawn straight from the books.',
      mistake: ok ? 'Thought single entry keeps no accounts at all.' : 'Thought single entry keeps real and nominal accounts too.',
      why: 'A business that keeps real and nominal accounts for everything is keeping double entry records.',
      working: 'Single entry: cash book and personal accounts only; real and nominal accounts are missing.',
    };
  },
  (t, rng) => {
    const ok = rng.bool();
    return {
      statement: ok
        ? `As ${t.firm} keeps its books on the single entry system, a trial balance cannot be prepared from them.`
        : `As ${t.firm} keeps its books on the single entry system, a trial balance can be prepared from them to check the arithmetical accuracy of the books.`,
      answer: ok,
      reason: 'Many transactions are recorded on one side only, or not at all, so the debits and credits in single entry books do not agree and no trial balance can be drawn up.',
      mistake: ok ? 'Thought single entry books still balance.' : 'Accepted that single entry books give a trial balance.',
      why: 'A trial balance needs both sides of every transaction to be recorded.',
      working: 'No double entry, so no agreement of debits and credits, so no trial balance.',
    };
  },
  (t, rng) => {
    const ok = rng.bool();
    return {
      statement: ok
        ? `Under the single entry system, the profit of ${t.firm} can be found by comparing the capital at the start and at the end of the year, after adjusting for drawings and any fresh capital brought in.`
        : `Under the single entry system, the profit of ${t.firm} can be found only by drawing up a Trading and Profit and Loss Account from the ledger balances.`,
      answer: ok,
      reason: 'Without nominal accounts there are no ledger balances for incomes and expenses, so the profit is found by comparing capitals (or by converting the records to double entry first).',
      mistake: ok ? 'Thought profit always needs a ledger of incomes and expenses.' : 'Assumed single entry books hold the nominal account balances.',
      why: 'Capital grows by the profit kept in the business, so the change in capital, adjusted for drawings and fresh capital, gives the profit.',
      working: 'Profit = closing capital + drawings - fresh capital - opening capital.',
    };
  },
  (t, rng) => {
    const ok = rng.bool();
    return {
      statement: ok
        ? `Single entry is not a complete system of book-keeping; it is an incomplete form of double entry, used mostly by small traders such as ${t.firm}.`
        : `Single entry is a complete and recognised system of book-keeping, suitable for every kind of business, companies included, such as the business of ${t.firm}.`,
      answer: ok,
      reason: 'Single entry follows no fixed rules and records only part of the transactions, so it is an incomplete form of double entry, used by small sole traders and some partnerships, not by companies.',
      mistake: ok ? 'Took single entry to be a separate, complete system.' : 'Accepted single entry as a complete system fit for companies.',
      why: 'Companies must keep their books on the double entry system; single entry is only an incomplete version of it.',
      working: 'Single entry: incomplete double entry, no fixed rules, small businesses only.',
    };
  },
];

function judgeSingleEntry(s: string): boolean | undefined {
  if (/, but no real or nominal accounts\. This is a typical/.test(s)) return true;
  if (/also a full set of real and nominal accounts/.test(s)) return false;
  if (/a trial balance cannot be prepared/.test(s)) return true;
  if (/a trial balance can be prepared/.test(s)) return false;
  if (/can be found by comparing the capital/.test(s)) return true;
  if (/can be found only by drawing up/.test(s)) return false;
  if (/is not a complete system/.test(s)) return true;
  if (/is a complete and recognised system/.test(s)) return false;
  return undefined;
}

export const tfSingleEntryTemplate = tfTemplate({
  id: 'A14.tf-single-entry',
  conceptId: 'c1',
  difficulty: 'easy',
  items: singleEntryItems,
  hints: ['What does a single entry trader usually record, and what is left out?'],
  judge: judgeSingleEntry,
});

const FEATURES = [
  'Usually only a cash book and the personal accounts of debtors and creditors are kept',
  'It is used mainly by small sole traders and partnerships',
  'The records kept differ from one business to another, as suits the owner',
  'Profit is usually found by comparing the capital at two dates',
];
const NOT_FEATURES = [
  'Every transaction is recorded in two accounts, one debit and one credit',
  'A trial balance can be drawn up to check the accuracy of posting',
  'Real and nominal accounts are kept for every asset, expense and income',
  'Companies may use it for their statutory books of account',
];

export const mcqSingleEntryTemplate: Template<McqQuestion> = {
  ...meta('A14.mcq-single-entry', 'c1', 'mcq', 'easy', 1),
  generate(rng) {
    const t = pickTrader(rng);
    const askTrue = rng.bool();
    const correct = rng.pick(askTrue ? FEATURES : NOT_FEATURES);
    const wrong = rng.shuffle(askTrue ? NOT_FEATURES : FEATURES).slice(0, 3);
    return mcqBody(rng, {
      prompt: rich(
        askTrue
          ? `${t.owner} keeps the books of ${t.firm} on the single entry system. Which of these is true of that system?`
          : `${t.owner} keeps the books of ${t.firm} on the single entry system. Which of these is NOT true of that system?`,
      ),
      conventions: [],
      hints: ['Single entry records only part of each transaction, with no fixed rules.', 'Statements about two-sided recording describe double entry.'],
      working: [{ title: 'Classify', text: `${correct}: ${askTrue ? 'true of single entry' : 'true of double entry only'}.` }],
      explanation: askTrue
        ? `${correct}. The other statements describe double entry, which records both sides of every transaction.`
        : `${correct}: that is true only of double entry. The other statements are features of single entry.`,
      correct,
      errors: wrong.map((w, i) =>
        err(
          w,
          askTrue ? 'Chose a feature of double entry.' : 'Chose a true feature of single entry.',
          askTrue ? `${w}: that holds only when both sides of every transaction are recorded.` : `${w}: this is how single entry records are kept.`,
          i === 0 ? true : undefined,
        ),
      ),
    });
  },
  verify(q) {
    const askTrue = !/NOT true/.test(q.prompt.text);
    const isFeature = (s: string) => /^(Usually only a cash book|It is used mainly by small|The records kept differ|Profit is usually found by comparing)/.test(s);
    return (
      isFeature(optionText(q, q.answer)) === askTrue &&
      q.options.filter((o) => isFeature(o.text) === askTrue).length === 1 &&
      q.errors.some((e) => e.key === true)
    );
  },
};

export const longSingleVsDoubleTemplate = longTemplate({
  id: 'A14.long-single-vs-double',
  conceptId: 'c1',
  difficulty: 'medium',
  prompts: [
    (t) => `${t.owner} keeps the books of ${t.firm} on the single entry system and asks whether to change to double entry. Distinguish between the two systems.`,
    (t) => `Give five points of difference between single entry and double entry, using ${t.firm} as the example of a single entry trader.`,
  ],
  steps: [
    'Recording: double entry records both aspects of every transaction; single entry records some transactions on one side only and leaves others out.',
    'Accounts kept: double entry keeps personal, real and nominal accounts; single entry usually keeps only a cash book and personal accounts.',
    'Trial balance: double entry books give a trial balance that checks arithmetical accuracy; single entry books cannot give one.',
    'Profit and position: double entry gives a Trading and Profit and Loss Account and a Balance Sheet straight from the ledger; single entry finds profit by comparing capitals and shows the position in a statement of affairs built partly on estimates.',
    'Suitability: double entry suits every business and is required of companies; single entry is used only by small sole traders and some partnerships.',
  ],
  checks: [/^Recording: .*both aspects.*one side/, /^Accounts kept: .*real and nominal.*cash book/, /^Trial balance: .*cannot/, /^Profit and position: .*comparing capitals.*statement of affairs/, /^Suitability: .*companies.*small/],
  hints: ['Take each head in turn: recording, accounts kept, trial balance, profit and position, suitability.'],
  working: 'Five points, each giving the double entry side and the single entry side.',
  explanation: 'Double entry records both sides of every transaction in a full set of accounts; single entry records part of them, gives no trial balance, and finds profit by comparing capitals.',
});

// ---------------------------------------------------------------- c2: the statement of affairs

const affairsItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const ok = rng.bool();
    return {
      statement: ok
        ? `The statement of affairs of ${t.firm} is drawn up partly from estimates and the information at hand, because a complete ledger is not kept.`
        : `The statement of affairs of ${t.firm} is drawn up from the balances of a complete ledger, exactly as a Balance Sheet is.`,
      answer: ok,
      reason: 'A single entry trader has no complete ledger, so assets such as stock and fixed assets are taken at estimated figures and the statement of affairs rests partly on estimates, unlike a Balance Sheet.',
      mistake: ok ? 'Thought a statement of affairs needs ledger balances.' : 'Treated a statement of affairs as a Balance Sheet.',
      why: 'The ledger balances a Balance Sheet uses do not exist under single entry.',
      working: 'Statement of affairs: from records at hand and estimates. Balance Sheet: from ledger balances.',
    };
  },
  (t, rng) => {
    const ok = rng.bool();
    return {
      statement: ok
        ? `In the statement of affairs of ${t.firm}, the capital is the balancing figure: the excess of the assets over the outside liabilities.`
        : `In the statement of affairs of ${t.firm}, the capital is copied from the capital account and the assets are the balancing figure.`,
      answer: ok,
      reason: 'With no capital account to copy from, the capital is found as assets less outside liabilities, the figure that balances the statement of affairs.',
      mistake: ok ? 'Thought the capital comes from a ledger account.' : 'Accepted that a single entry trader has a capital account to copy from.',
      why: 'Capital = assets - liabilities is the accounting equation turned round.',
      working: 'Capital = assets - outside liabilities.',
    };
  },
  (t, rng) => {
    const assets = amount(rng, 300000, 900000, 5000);
    const liabilities = amount(rng, 40000, 200000, 5000);
    const ok = rng.bool();
    const shown = ok ? assets - liabilities : assets + liabilities;
    return {
      statement: `On ${yearStart(pickYear(rng))}, ${t.firm} has assets of ${rupees(assets)} and outside liabilities of ${rupees(liabilities)}. Its capital by the statement of affairs is ${rupees(shown)}.`,
      answer: ok,
      reason: `Capital is assets less outside liabilities: ${rupees(assets)} - ${rupees(liabilities)} = ${rupees(assets - liabilities)}.`,
      mistake: ok ? 'Added the liabilities to the assets.' : 'Accepted a capital found by adding the liabilities.',
      why: 'The outside liabilities are owed to others, so they come off the assets.',
      working: `${rupees(assets)} - ${rupees(liabilities)} = ${rupees(assets - liabilities)}`,
    };
  },
  (t, rng) => {
    const x = rupees(amount(rng, 5000, 60000));
    const ok = rng.bool();
    return {
      statement: `${t.firm} has a bank overdraft of ${x} on 31 March. In its statement of affairs, the overdraft is shown on the ${ok ? 'liabilities' : 'assets'} side.`,
      answer: ok,
      reason: 'A bank overdraft is money owed to the bank, so it is an outside liability; showing it as an asset would overstate the capital by twice its amount.',
      mistake: ok ? 'Took a bank overdraft as money in the bank.' : 'Accepted a bank overdraft as an asset.',
      why: 'An overdraft means the business owes the bank.',
      working: 'Bank overdraft: an amount owed, so a liability.',
    };
  },
];

function judgeAffairs(s: string): boolean | undefined {
  if (/partly from estimates/.test(s)) return true;
  if (/from the balances of a complete ledger/.test(s)) return false;
  if (/the capital is the balancing figure/.test(s)) return true;
  if (/the capital is copied from the capital account/.test(s)) return false;
  const m = /assets of ₹ ([\d,]+) and outside liabilities of ₹ ([\d,]+)\. Its capital by the statement of affairs is ₹ ([\d,]+)\./.exec(s);
  if (m) {
    const n = (i: number) => Number((m[i] ?? '').replace(/,/g, ''));
    return n(1) - n(2) === n(3);
  }
  if (/overdraft is shown on the liabilities side/.test(s)) return true;
  if (/overdraft is shown on the assets side/.test(s)) return false;
  return undefined;
}

export const tfStatementOfAffairsTemplate = tfTemplate({
  id: 'A14.tf-statement-of-affairs',
  conceptId: 'c2',
  difficulty: 'medium',
  items: affairsItems,
  hints: ['A statement of affairs is the single entry trader’s version of a Balance Sheet.', 'Which figure has to balance it?'],
  judge: judgeAffairs,
});

export const longAffairsVsBalanceSheetTemplate = longTemplate({
  id: 'A14.long-affairs-vs-balance-sheet',
  conceptId: 'c2',
  difficulty: 'medium',
  prompts: [
    (t) => `${t.owner} has been given a statement of affairs of ${t.firm} and asks how it differs from a Balance Sheet. Explain the differences.`,
    (t) => `Distinguish between a statement of affairs and a Balance Sheet, with reference to the books of ${t.firm}.`,
  ],
  steps: [
    'Basis: a Balance Sheet is drawn up from the ledger balances of double entry books; a statement of affairs is drawn up from incomplete records, partly from estimates.',
    'Capital: in a Balance Sheet the capital comes from the capital account; in a statement of affairs the capital is the balancing figure, assets less outside liabilities.',
    'Reliability: a Balance Sheet is reliable because it rests on a trial balance; a statement of affairs is less reliable because estimated figures go into it.',
    'Omissions: an asset or liability left out of a Balance Sheet shows up because the books do not agree; one left out of a statement of affairs goes unnoticed and simply changes the capital.',
  ],
  checks: [/^Basis: .*ledger balances.*estimates/, /^Capital: .*capital account.*balancing figure/, /^Reliability: .*trial balance.*less reliable/, /^Omissions: .*unnoticed/],
  hints: ['Compare where the figures come from, how the capital is found, how far each can be trusted, and what happens to an omission.'],
  working: 'Four points: basis, capital, reliability, omissions.',
  explanation: 'A Balance Sheet rests on a complete ledger and takes capital from the capital account; a statement of affairs rests on incomplete records and estimates, with capital as its balancing figure.',
});

// ---------------------------------------------------------------- c4, c5: sides of the total accounts

type Place = 'TD-dr' | 'TD-cr' | 'TC-dr' | 'TC-cr';

/** Each item and where it is entered; independent of the wording the templates use. */
export const CONTROL_ITEMS: { item: string; place: Place }[] = [
  { item: 'Credit sales', place: 'TD-dr' },
  { item: 'Cash received from debtors', place: 'TD-cr' },
  { item: 'Discount allowed to debtors', place: 'TD-cr' },
  { item: 'Sales returns', place: 'TD-cr' },
  { item: 'Bad debts written off', place: 'TD-cr' },
  { item: 'Bills receivable received from debtors', place: 'TD-cr' },
  { item: 'Bills receivable dishonoured', place: 'TD-dr' },
  { item: 'Credit purchases', place: 'TC-cr' },
  { item: 'Cash paid to creditors', place: 'TC-dr' },
  { item: 'Discount received from creditors', place: 'TC-dr' },
  { item: 'Purchases returns', place: 'TC-dr' },
  { item: 'Bills payable accepted', place: 'TC-dr' },
  { item: 'Bills payable dishonoured', place: 'TC-cr' },
];

const PLACE_TEXT: Record<Place, string> = {
  'TD-dr': 'Debit side of the Total Debtors Account',
  'TD-cr': 'Credit side of the Total Debtors Account',
  'TC-dr': 'Debit side of the Total Creditors Account',
  'TC-cr': 'Credit side of the Total Creditors Account',
};

const WHY: Record<Place, string> = {
  'TD-dr': 'It increases what debtors owe, so it is debited to the Total Debtors Account.',
  'TD-cr': 'It reduces what debtors owe, so it is credited to the Total Debtors Account.',
  'TC-dr': 'It reduces what is owed to creditors, so it is debited to the Total Creditors Account.',
  'TC-cr': 'It increases what is owed to creditors, so it is credited to the Total Creditors Account.',
};

const flip = (p: Place): Place => (p.endsWith('dr') ? (p.replace('dr', 'cr') as Place) : (p.replace('cr', 'dr') as Place));
const otherAccount = (p: Place): Place => (p.startsWith('TD') ? (p.replace('TD', 'TC') as Place) : (p.replace('TC', 'TD') as Place));

const controlItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const c = rng.pick(CONTROL_ITEMS);
    const x = rupees(amount(rng, 2000, 90000));
    const ok = rng.bool();
    const shown = ok ? c.place : flip(c.place);
    const account = shown.startsWith('TD') ? 'Total Debtors Account' : 'Total Creditors Account';
    const side = shown.endsWith('dr') ? 'debit' : 'credit';
    return {
      statement: `${c.item}, ${x} in the records of ${t.firm}, is entered on the ${side} side of the ${account}.`,
      answer: ok,
      reason: WHY[c.place],
      mistake: ok ? 'Put the item on the other side of the account.' : 'Accepted the item on the wrong side of the account.',
      why: c.place.startsWith('TD') ? 'Items that raise what debtors owe are debits; items that lower it are credits.' : 'Items that raise what is owed to creditors are credits; items that lower it are debits.',
      working: `${c.item}: ${PLACE_TEXT[c.place]}.`,
    };
  },
  (t, rng) => {
    const ok = rng.bool();
    const isDebtors = rng.bool();
    const figure = isDebtors ? 'credit sales' : 'credit purchases';
    const account = isDebtors ? 'Total Debtors Account' : 'Total Creditors Account';
    return {
      statement: ok
        ? `When ${t.firm} does not record its ${figure}, the figure can be found as the balancing figure of the ${account}.`
        : `When ${t.firm} does not record its ${figure}, the figure cannot be found from a ${account} and must be estimated.`,
      answer: ok,
      reason: `Every other entry of the ${account} (opening and closing balances, cash, discounts, returns, bills) is known, so the ${figure} are the figure that makes the account balance.`,
      mistake: ok ? 'Did not see that a missing figure balances the account.' : `Accepted that the ${figure} cannot be worked out.`,
      why: 'A total account, like any account, must balance; one missing entry is the difference between the two sides.',
      working: `${figure.charAt(0).toUpperCase()}${figure.slice(1)} = the balancing figure of the ${account}.`,
    };
  },
];

function judgeControl(s: string): boolean | undefined {
  const m = /\n\n(.+), ₹ [\d,]+ in the records of .+, is entered on the (debit|credit) side of the Total (Debtors|Creditors) Account\.$/.exec(s);
  if (m) {
    const c = CONTROL_ITEMS.find((x) => x.item === m[1]);
    if (c === undefined) return undefined;
    const place = `${m[3] === 'Debtors' ? 'TD' : 'TC'}-${m[2] === 'debit' ? 'dr' : 'cr'}`;
    return place === c.place;
  }
  if (/can be found as the balancing figure of the Total/.test(s)) return true;
  if (/cannot be found from a Total/.test(s)) return false;
  return undefined;
}

export const tfTotalAccountsTemplate = tfTemplate({
  id: 'A14.tf-total-accounts',
  conceptId: 'c4',
  difficulty: 'medium',
  items: controlItems,
  hints: ['Does the item raise or lower what debtors owe (or what is owed to creditors)?', 'One missing entry in an account is the difference between its two sides.'],
  judge: judgeControl,
  version: 2,
});

export const mcqControlSideTemplate: Template<McqQuestion> = {
  ...meta('A14.mcq-control-account-side', 'c5', 'mcq', 'easy', 1),
  generate(rng) {
    const t = pickTrader(rng);
    const c = rng.pick(CONTROL_ITEMS);
    const x = rupees(amount(rng, 2000, 90000));
    const wrongSide = flip(c.place);
    const wrongAccount = otherAccount(c.place);
    const both = flip(wrongAccount);
    return mcqBody(rng, {
      prompt: rich(`${t.owner} is drawing up the total accounts of ${t.firm} for the year ended ${yearEnd(pickYear(rng))}. Where is this item entered?\n\n${c.item}: ${x}`),
      conventions: [],
      hints: ['Is the item about customers (debtors) or suppliers (creditors)?', 'Does it raise or lower the amount owed?'],
      working: [{ title: 'Place', text: `${c.item}: ${PLACE_TEXT[c.place]}.` }],
      explanation: `${WHY[c.place]}`,
      correct: PLACE_TEXT[c.place],
      errors: [
        err(PLACE_TEXT[wrongSide], 'Put the item on the wrong side.', WHY[c.place], true),
        err(PLACE_TEXT[wrongAccount], 'Put the item in the wrong total account.', c.place.startsWith('TD') ? 'The item concerns customers, so it belongs to the Total Debtors Account.' : 'The item concerns suppliers, so it belongs to the Total Creditors Account.'),
        err(PLACE_TEXT[both], 'Chose the wrong account and the wrong side.', WHY[c.place]),
      ],
    });
  },
  verify(q) {
    const name = /\n\n(.+): ₹ [\d,]+$/.exec(q.prompt.text)?.[1];
    // Rules in words: what raises the debtors is a TD debit, what lowers them a TD credit; mirror for creditors.
    const raisesDebtors = /^(Credit sales|Bills receivable dishonoured)$/;
    const lowersDebtors = /^(Cash received from debtors|Discount allowed|Sales returns|Bad debts|Bills receivable received)/;
    const raisesCreditors = /^(Credit purchases|Bills payable dishonoured)$/;
    const lowersCreditors = /^(Cash paid to creditors|Discount received|Purchases returns|Bills payable accepted)/;
    if (name === undefined) return false;
    const want = raisesDebtors.test(name)
      ? 'Debit side of the Total Debtors Account'
      : lowersDebtors.test(name)
        ? 'Credit side of the Total Debtors Account'
        : raisesCreditors.test(name)
          ? 'Credit side of the Total Creditors Account'
          : lowersCreditors.test(name)
            ? 'Debit side of the Total Creditors Account'
            : undefined;
    return want !== undefined && optionText(q, q.answer) === want && q.errors.some((e) => e.key === true);
  },
};

export const theoryTemplates: Template[] = [
  tfSingleEntryTemplate,
  mcqSingleEntryTemplate,
  longSingleVsDoubleTemplate,
  tfStatementOfAffairsTemplate,
  longAffairsVsBalanceSheetTemplate,
  tfTotalAccountsTemplate,
  mcqControlSideTemplate,
];
