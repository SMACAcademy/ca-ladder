/**
 * A03 foundations: double entry, the T account, classifying accounts both ways, the golden rules, and
 * which accounts a transaction touches. Bank A/c is left out of every classification question on
 * purpose: it is taught through entries, not through its label.
 */
import type { CommonError, LongQuestion, McqQuestion, NumericQuestion, SetQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { readPrompt } from './A03.check';
import * as deal from './A03.deals';
import {
  AC,
  WHOLE_ANSWER,
  err,
  longOk,
  mcqBody,
  mcqOk,
  meta,
  near,
  numericBody,
  partyAccount,
  pickCast,
  readAmount,
  rupees,
  sumOf,
  tfTemplate,
  type Body,
  type Cast,
  type Spec,
  type TfItem,
} from './A03.shared';

// ---------------------------------------------------------------- c1: true or false on double entry

const DOUBLE_ENTRY_ITEMS: TfItem[] = [
  { statement: 'Under the double entry system, every transaction is recorded in at least two accounts.', answer: true, reason: 'Every transaction has a giving side and a receiving side, so at least one account is debited and at least one is credited.', mistake: 'Thought a transaction could touch one account alone.', why: 'Value always passes from one place to another, so two aspects must be recorded.' },
  { statement: 'In any journal entry, the total debited equals the total credited.', answer: true, reason: 'Each rupee received somewhere is given by somewhere else, so the two sides always agree, even when there are several lines.', mistake: 'Thought a compound entry could have unequal sides.', why: 'However many lines an entry has, its debits and credits add up to the same total.' },
  { statement: 'Debit means the left-hand side of an account, and credit means the right-hand side.', answer: true, reason: 'The two words only name the two sides of an account.', mistake: 'Took debit and credit to carry another meaning.', why: 'They are names of sides and nothing more.' },
  { statement: 'A trial balance helps to test the arithmetic accuracy of accounts kept under the double entry system.', answer: true, reason: 'Since debits equal credits for each transaction, the totals of all balances should agree too.', mistake: 'Did not link equal debits and credits with a check on accuracy.', why: 'Equal debits and credits give the books a built-in test.' },
  { statement: 'The journal is a book of original entry, and it records transactions in the order of their dates.', answer: true, reason: 'A transaction is entered there first, day by day, before it is posted to the ledger.', mistake: 'Thought the ledger came first.', why: 'The ledger is written up from the journal.' },
  { statement: 'A narration is written under a journal entry to explain the transaction.', answer: true, reason: 'It gives a short reason for the entry, so that it can be understood later.', mistake: 'Took the narration for an amount or a page number.', why: 'It is words, not figures.' },
  { statement: 'The ledger folio column of a journal shows the amount of the transaction.', answer: false, reason: 'It shows the ledger page on which the account is written up; the amounts have their own columns.', mistake: 'Mixed up the columns of the journal.', why: 'A folio is a page number.' },
  { statement: 'A debit in an account is always bad news for the business, and a credit is always good news.', answer: false, reason: 'Debit and credit only name the two sides of an account; a debit to Cash A/c, for example, is money coming in.', mistake: 'Read debit and credit as unfavourable and favourable.', why: 'Those are everyday meanings. In accounts the words only mark a side.' },
  { statement: 'A debit to an asset account shows that the asset has gone down.', answer: false, reason: 'Assets increase on the debit side and decrease on the credit side.', mistake: 'Mixed up the sides for assets.', why: 'A rise in an asset is a debit; a fall is a credit.' },
  { statement: 'An increase in a liability is recorded on the debit side of its account.', answer: false, reason: 'Liabilities increase on the credit side and decrease on the debit side.', mistake: 'Used the rule for assets on a liability.', why: 'Liabilities and capital work the opposite way to assets.' },
  { statement: 'A transaction needs no supporting document as long as both of its aspects are recorded.', answer: false, reason: 'Transactions are entered on the evidence of documents such as invoices, cash memos, pay slips and bank pass books.', mistake: 'Thought recording two sides was enough.', why: 'Double entry shows how to record a transaction; a document proves that it happened.' },
];

export const tfDoubleEntryTemplate = tfTemplate({
  id: 'A03.tf-double-entry',
  conceptId: 'c1',
  difficulty: 'easy',
  items: DOUBLE_ENTRY_ITEMS,
  hints: ['Debit and credit are the names of the left and right sides of an account.'],
});

// ---------------------------------------------------------------- c1: a T account

export const numericTAccountTemplate: Template<NumericQuestion> = {
  ...meta('A03.numeric-t-account', 'c1', 'numeric', 'easy', 2),
  generate(rng): Body<NumericQuestion> | null {
    const { firm } = pickCast(rng);
    const opening = rng.step(10000, 80000, 1000);
    const receipts = [rng.step(5000, 60000, 500), rng.step(5000, 60000, 500)];
    const payments = [rng.step(3000, 30000, 500), rng.step(3000, 30000, 500), rng.step(1000, 15000, 500)];
    const inn = sumOf(receipts);
    const out = sumOf(payments);
    const closing = opening + inn - out;
    if (closing <= 0) return null;
    const rows = [
      ['Opening balance', rupees(opening), 'Paid for goods', rupees(payments[0] as number)],
      ['Cash sales', rupees(receipts[0] as number), 'Paid salaries', rupees(payments[1] as number)],
      ['Received from a customer', rupees(receipts[1] as number), 'Paid rent', rupees(payments[2] as number)],
    ];
    return numericBody({
      prompt: rich(`The cash account of ${firm} for a month is set out below in T form. Find the closing cash balance.`, [table(['Increase (debit)', 'Amount', 'Decrease (credit)', 'Amount'], rows)]),
      conventions: ['The opening balance is a debit balance.', WHOLE_ANSWER],
      hints: ['Add the opening balance to the increases.', 'Take away all the decreases.'],
      working: [
        { title: 'Debit side', text: `${rupees(opening)} + ${rupees(inn)} = ${rupees(opening + inn)}` },
        { title: 'Closing balance', text: `${rupees(opening + inn)} − ${rupees(out)} = ${rupees(closing)}` },
      ],
      explanation: `The closing balance is what the debit side exceeds the credit side by: ${rupees(closing)}.`,
      answer: closing,
      errors: [
        err(inn - out, 'Left out the opening balance.', 'The money held at the start is part of what is available.', true),
        err(opening + inn, 'Did not take away the payments.', 'Payments reduce cash, so they are deducted.'),
        err(opening + inn + out, 'Added the payments.', 'The right-hand side shows decreases.'),
        err(out, 'Gave the total of the credit side.', 'That is the money paid out, not the balance left.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const left = sumOf(rows.map((r) => readAmount(r[1])));
    const right = sumOf(rows.map((r) => readAmount(r[3])));
    return rows.length === 3 && near(q.answer, left - right);
  },
};

// ---------------------------------------------------------------- c3: classifying accounts

export type Traditional = 'Personal (natural person)' | 'Personal (artificial person)' | 'Personal (representative)' | 'Real' | 'Nominal';
export type Modern = 'Asset' | 'Liability' | 'Capital' | 'Revenue or gain' | 'Expense';

/** Accounts with an agreed label under the traditional approach. */
const TRADITIONAL: Record<Traditional, string[]> = {
  'Personal (natural person)': ['Kiran Joshi A/c', 'Deepa Nair A/c', 'Vinod Kulkarni A/c', 'Harish Gupta A/c'],
  'Personal (artificial person)': ['Nilgiri Textiles Ltd. A/c', 'Rotary Sports Club A/c', 'Kaveri Co-operative Society A/c', 'Deccan Polymers Ltd. A/c'],
  'Personal (representative)': ['Outstanding Rent A/c', 'Prepaid Insurance A/c', 'Rent Received in Advance A/c', 'Outstanding Salary A/c'],
  Real: ['Land A/c', 'Machinery A/c', 'Furniture A/c', 'Cash A/c', 'Investments A/c', 'Building A/c'],
  Nominal: ['Rent A/c', 'Salaries A/c', 'Wages A/c', 'Purchases A/c', 'Sales A/c', 'Commission Received A/c', 'Discount Allowed A/c', 'Bad Debts A/c', 'Depreciation A/c'],
};

/** The same answer by another route: read from the account's own name. */
function traditionalOf(name: string): Traditional {
  if (/^(Outstanding|Prepaid)|in Advance/.test(name)) return 'Personal (representative)';
  if (/Ltd\.|Club|Society/.test(name)) return 'Personal (artificial person)';
  if (/^(Land|Machinery|Furniture|Cash|Investments|Building) A\/c$/.test(name)) return 'Real';
  if (/^(Rent|Salaries|Wages|Purchases|Sales|Commission Received|Discount Allowed|Bad Debts|Depreciation) A\/c$/.test(name)) return 'Nominal';
  return 'Personal (natural person)';
}

const TRADITIONAL_WHY: Record<Traditional, string> = {
  'Personal (natural person)': 'It is the account of a human being.',
  'Personal (artificial person)': 'A company, club or society is a person in the eye of the law, though not a human being.',
  'Personal (representative)': 'It stands for the person to whom the amount is owed, or who owes a service, so it is personal, though no name appears.',
  Real: 'It is the account of a thing the business owns, and it is not a debt due from anyone.',
  Nominal: 'It records an expense, loss, income or gain, and is closed to profit or loss at the end of the year.',
};

const TRADITIONAL_KEY: Record<Traditional, Traditional> = {
  'Personal (natural person)': 'Personal (artificial person)',
  'Personal (artificial person)': 'Personal (natural person)',
  'Personal (representative)': 'Nominal',
  Real: 'Nominal',
  Nominal: 'Real',
};

const TRADITIONAL_KINDS = Object.keys(TRADITIONAL) as Traditional[];

function traditionalParts(rng: Rng, kind: Traditional) {
  const account = rng.pick(TRADITIONAL[kind]);
  const errors: CommonError<string>[] = TRADITIONAL_KINDS.filter((k) => k !== kind).map((k) =>
    err(k, `Classed it as ${k}.`, TRADITIONAL_WHY[kind], k === TRADITIONAL_KEY[kind] ? true : undefined),
  );
  return { account, errors };
}

const MODERN: Record<Modern, string[]> = {
  Asset: ['Machinery A/c', 'Cash A/c', 'Sundry Debtors A/c', 'Closing Stock A/c', 'Prepaid Insurance A/c'],
  Liability: ['Sundry Creditors A/c', 'Outstanding Rent A/c', 'Rent Received in Advance A/c'],
  Capital: ['Capital A/c'],
  'Revenue or gain': ['Sales A/c', 'Commission Received A/c', 'Interest Received A/c', 'Bad Debts Recovered A/c'],
  Expense: ['Rent A/c', 'Salaries A/c', 'Purchases A/c', 'Depreciation A/c', 'Bad Debts A/c', 'Discount Allowed A/c'],
};

function modernOf(name: string): Modern | null {
  if (name === AC.capital) return 'Capital';
  if (/^Outstanding|Creditors|in Advance/.test(name)) return 'Liability';
  if (/^Prepaid|Machinery|Cash|Debtors|Stock/.test(name)) return 'Asset';
  if (/^(Sales|Commission Received|Interest Received|Bad Debts Recovered) A\/c$/.test(name)) return 'Revenue or gain';
  if (/^(Rent|Salaries|Purchases|Depreciation|Bad Debts|Discount Allowed) A\/c$/.test(name)) return 'Expense';
  return null;
}

const MODERN_WHY: Record<Modern, string> = {
  Asset: 'The business owns it, or is due to receive its benefit.',
  Liability: 'The business owes this to an outsider.',
  Capital: 'It is the owner’s claim on the business.',
  'Revenue or gain': 'It adds to profit and so to the owner’s claim.',
  Expense: 'It is a cost that reduces profit and so the owner’s claim.',
};

const MODERN_KEY: Record<Modern, Modern> = {
  Asset: 'Expense',
  Liability: 'Expense',
  Capital: 'Asset',
  'Revenue or gain': 'Liability',
  Expense: 'Asset',
};

const MODERN_KINDS = Object.keys(MODERN) as Modern[];

export const mcqClassifyTraditionalTemplate: Template<McqQuestion> = {
  ...meta('A03.mcq-classify-traditional', 'c3', 'mcq', 'easy', 1),
  generate(rng) {
    const kind = rng.pick(TRADITIONAL_KINDS);
    const { account, errors } = traditionalParts(rng, kind);
    return mcqBody(rng, {
      prompt: rich(`How is ${account} classified under the traditional approach?`),
      conventions: [],
      hints: ['Ask whether it is a person, a thing the business owns, or an expense or income.'],
      working: [{ title: 'Classify', text: TRADITIONAL_WHY[kind] }],
      explanation: `${account} is ${kind}. ${TRADITIONAL_WHY[kind]}`,
      correct: kind,
      errors,
    });
  },
  verify(q) {
    const name = /How is (.+) classified/.exec(q.prompt.text)?.[1] ?? '';
    return mcqOk(q, traditionalOf(name));
  },
};

export const mcqClassifyModernTemplate: Template<McqQuestion> = {
  ...meta('A03.mcq-classify-modern', 'c3', 'mcq', 'easy', 1),
  generate(rng) {
    const kind = rng.pick(MODERN_KINDS);
    const account = rng.pick(MODERN[kind]);
    return mcqBody(rng, {
      prompt: rich(`Under the modern approach, which class does ${account} belong to?`),
      conventions: [],
      hints: ['Think of the equation: what is owned, what is owed, and what changes the owner’s claim.'],
      working: [{ title: 'Classify', text: MODERN_WHY[kind] }],
      explanation: `${account} is in the class ${kind}. ${MODERN_WHY[kind]}`,
      correct: kind,
      // Capital is never offered with Liability as a wrong option: one printed table puts it under that head.
      errors: MODERN_KINDS.filter((k) => k !== kind && !(kind === 'Capital' && k === 'Liability')).map((k) => err(k, `Classed it as ${k}.`, MODERN_WHY[kind], k === MODERN_KEY[kind] ? true : undefined)),
    });
  },
  verify(q) {
    const name = /does (.+) belong to/.exec(q.prompt.text)?.[1] ?? '';
    return mcqOk(q, modernOf(name));
  },
};

const CLASSIFICATION_ITEMS: TfItem[] = [
  { statement: 'Capital plus long-term liabilities equals fixed assets plus current assets less current liabilities.', answer: true, reason: 'Moving current liabilities to the other side leaves the accounting equation unchanged.', mistake: 'Did not see this as the same equation.', why: 'It is assets = liabilities + capital with the items spread out by term.' },
  { statement: 'The owner’s Capital A/c belongs to the personal class of accounts.', answer: true, reason: 'It is the account of the owner, who is a person separate from the business.', mistake: 'Thought capital was a thing the business owns.', why: 'Capital is what the business owes its owner.' },
  { statement: 'Purchases A/c falls in the nominal class under the traditional approach.', answer: true, reason: 'Purchases of goods are treated as an expense, and expenses are nominal.', mistake: 'Treated Purchases A/c as a real account.', why: 'Goods held at the year end are a separate item; Purchases A/c itself records a cost.' },
  { statement: 'The balance of Capital A/c is normally a credit balance.', answer: true, reason: 'Capital is a claim on the business, and claims rise on the credit side.', mistake: 'Used the rule for assets on capital.', why: 'Capital behaves like a liability: it increases by a credit.' },
  { statement: 'Nominal accounts are temporary, because their balances are closed to profit or loss at the end of the year.', answer: true, reason: 'Their net result becomes profit or loss and passes into capital.', mistake: 'Thought nominal accounts carry forward.', why: 'Only assets, liabilities and capital are carried into the next year.' },
  { statement: 'Drawings reduce the capital of the owner, so Drawings A/c normally has a debit balance.', answer: true, reason: 'A decrease in capital is a debit, and Drawings A/c collects those decreases.', mistake: 'Treated drawings as income of the owner.', why: 'Money taken out lowers the owner’s claim on the business.' },
  { statement: 'Outstanding Rent A/c is a nominal account.', answer: false, reason: 'It stands for the person to whom rent is owed, so it is a representative personal account, and a liability.', mistake: 'Went by the word rent in its name.', why: 'Rent A/c is nominal, but the amount still owed is a debt to a person.' },
  { statement: 'The balance of Sundry Creditors A/c is normally a debit balance.', answer: false, reason: 'Creditors are a liability, and a liability normally has a credit balance.', mistake: 'Used the rule for assets on a liability.', why: 'A liability rises by a credit, so its balance stays on the credit side.' },
  { statement: 'Land A/c and Rent A/c are both real accounts.', answer: false, reason: 'Land is a thing owned, so it is real; rent is an expense, so it is nominal.', mistake: 'Linked rent with the land it is paid for.', why: 'Rent is a cost of using property, not something the business owns.' },
  { statement: 'Under the modern approach, salaries paid are treated as a decrease in an asset only, with no effect on capital.', answer: false, reason: 'An expense reduces the owner’s claim, so assets and capital both fall.', mistake: 'Looked at the cash going out and missed the expense.', why: 'Every transaction keeps the equation in balance, so the fall in cash needs a matching fall on the other side.' },
];

export const tfClassificationTemplate = tfTemplate({
  id: 'A03.tf-classification',
  conceptId: 'c3',
  difficulty: 'medium',
  items: CLASSIFICATION_ITEMS,
  hints: ['Personal accounts are people or debts; real accounts are things owned; nominal accounts are expenses and incomes.'],
});

const SET_ID = 'A03.set-classify-accounts';

export const setClassifyAccountsTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c3', 'set', 'medium', 6),
  generate(rng, ctx): Body<SetQuestion> | null {
    const { firm } = pickCast(rng);
    const kinds = rng.shuffle([...TRADITIONAL_KINDS, 'Real' as Traditional]);
    const used = new Set<string>();
    const items: McqQuestion[] = [];
    for (const [i, kind] of kinds.entries()) {
      const { account, errors } = traditionalParts(rng, kind);
      if (used.has(account)) return null;
      used.add(account);
      const body = mcqBody(rng, {
        prompt: rich(`(${String.fromCharCode(97 + i)}) ${account}`),
        conventions: [],
        hints: [],
        working: [],
        explanation: `${account} is ${kind}. ${TRADITIONAL_WHY[kind]}`,
        correct: kind,
        errors,
      });
      if (body === null) return null;
      items.push({ ...body, id: `gen:${SET_ID}:1:${ctx.seed}#${i + 1}`, templateId: SET_ID, topicId: 'A03', conceptId: 'c3', kind: 'mcq', difficulty: 'medium', marks: 1 });
    }
    return {
      prompt: rich(`While opening its ledger, ${firm} lists six accounts. Classify each under the traditional approach.`),
      conventions: [],
      hints: ['Ask of each one: a person, a thing owned, or an expense or income?', 'An amount owed or paid ahead stands for a person, even without a name.'],
      working: [{ title: 'Method', text: 'People and debts are personal, things owned are real, and expenses and incomes are nominal.' }],
      explanation: 'The name of an account can mislead: look at what the balance stands for.',
      items,
    };
  },
  verify(q) {
    return (
      q.items.length === 6 &&
      q.items.every((it) => {
        if (it.kind !== 'mcq') return false;
        const name = it.prompt.text.replace(/^\([a-f]\) /, '');
        return mcqOk(it, traditionalOf(name));
      }) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c4: golden rules

const RULES = {
  receiver: 'Debit the receiver',
  giver: 'Credit the giver',
  comesIn: 'Debit what comes in',
  goesOut: 'Credit what goes out',
  expense: 'Debit all expenses and losses',
  income: 'Credit all incomes and gains',
} as const;

const RULE_TEXT = Object.values(RULES);

interface Case {
  text: string;
  account: string;
  rule: string;
  key: string;
}

function goldenCases(rng: Rng, c: Cast): Case[] {
  const a = rupees(rng.step(5000, 90000, 500));
  const customer = partyAccount(c.customer);
  const supplier = partyAccount(c.supplier);
  return [
    { text: `Goods worth ${a} are sold on credit to ${c.customer}.`, account: customer, rule: RULES.receiver, key: RULES.giver },
    { text: `Cash of ${a} is paid to ${c.supplier}, a supplier.`, account: supplier, rule: RULES.receiver, key: RULES.giver },
    { text: `${c.customer}, a credit customer, pays ${a} in cash.`, account: customer, rule: RULES.giver, key: RULES.receiver },
    { text: `Goods worth ${a} are bought on credit from ${c.supplier}.`, account: supplier, rule: RULES.giver, key: RULES.receiver },
    { text: `Furniture is bought for ${a} in cash.`, account: AC.furniture, rule: RULES.comesIn, key: RULES.goesOut },
    { text: `Furniture is bought for ${a} in cash.`, account: AC.cash, rule: RULES.goesOut, key: RULES.comesIn },
    { text: `Salaries of ${a} are paid in cash.`, account: AC.salaries, rule: RULES.expense, key: RULES.income },
    { text: `Interest of ${a} is received in cash.`, account: AC.interestReceived, rule: RULES.income, key: RULES.expense },
    { text: `Interest of ${a} is received in cash.`, account: AC.cash, rule: RULES.comesIn, key: RULES.goesOut },
  ];
}

/** The rule, worked out from the words of the transaction and the account named. */
function ruleOf(text: string, account: string): string | null {
  if (account === AC.cash) return /received/.test(text) ? RULES.comesIn : /Furniture|paid/.test(text) ? RULES.goesOut : null;
  if (account === AC.furniture) return RULES.comesIn;
  if (account === AC.salaries) return RULES.expense;
  if (account === AC.interestReceived) return RULES.income;
  if (/sold on credit|is paid to/.test(text)) return RULES.receiver;
  if (/pays|bought on credit/.test(text)) return RULES.giver;
  return null;
}

export const mcqGoldenRuleTemplate: Template<McqQuestion> = {
  ...meta('A03.mcq-golden-rule', 'c4', 'mcq', 'easy', 1),
  generate(rng) {
    const c = pickCast(rng);
    const x = rng.pick(goldenCases(rng, c));
    return mcqBody(rng, {
      prompt: rich(`${x.text}\n\nWhich golden rule applies to ${x.account}?`),
      conventions: [],
      hints: ['First class the account as personal, real or nominal; each class has its own pair of rules.'],
      working: [{ title: 'Apply the rule', text: `${x.account} falls under: ${x.rule.toLowerCase()}.` }],
      explanation: `${x.rule}. Personal accounts follow receiver and giver, real accounts follow what comes in and goes out, and nominal accounts follow expenses and incomes.`,
      correct: x.rule,
      errors: RULE_TEXT.filter((r) => r !== x.rule).map((r) =>
        err(r, `Chose “${r}”.`, r === x.key ? 'That is the other half of the right pair of rules, for the opposite side of the entry.' : 'That rule belongs to another class of account.', r === x.key ? true : undefined),
      ),
    });
  },
  verify(q) {
    const [text = '', ask = ''] = q.prompt.text.split('\n\n');
    const account = /applies to (.+)\?$/.exec(ask)?.[1] ?? '';
    return mcqOk(q, ruleOf(text, account));
  },
};

// ---------------------------------------------------------------- c4: which accounts?

const accountsLine = (dr: string, cr: string) => `Debit ${dr}; credit ${cr}`;

function simpleSpec(rng: Rng, c: Cast): Spec {
  const a = rng.step(5000, 200000, 1000);
  const cheque = rng.bool();
  return rng.pick([
    () => deal.capitalIn(rng.step(200000, 1500000, 50000)),
    () => deal.cashFromBank(a),
    () => deal.buyCash(a),
    () => deal.buyCredit(a, c.supplier),
    () => deal.sellCheque(a),
    () => deal.sellCredit(a, c.customer),
    () => deal.payExpense(rng.pick(deal.EXPENSE_NAMES), a, cheque),
    () => deal.receiveIncome(rng.pick(['interest', 'commission'] as const), a, cheque),
    () => deal.receiveFromCustomer(a, c.customer),
    () => deal.payToSupplier(a, c.supplier),
    () => deal.buyFurniture(a),
  ])();
}

export const mcqWhichAccountsTemplate: Template<McqQuestion> = {
  ...meta('A03.mcq-which-accounts', 'c4', 'mcq', 'easy', 1),
  generate(rng) {
    const c = pickCast(rng);
    const s = simpleSpec(rng, c);
    const dr = s.answer.find((l) => l.side === 'dr')?.account ?? '';
    const cr = s.answer.find((l) => l.side === 'cr')?.account ?? '';
    const errors = s.errors.map((e) => ({ ...e, value: accountsLine(e.value.find((l) => l.side === 'dr')?.account ?? '', e.value.find((l) => l.side === 'cr')?.account ?? '') }));
    return mcqBody(rng, {
      prompt: rich(`${s.text}\n\nWhich accounts does ${c.firm} debit and credit?`),
      conventions: s.conventions,
      hints: ['What came in, or who received? What went out, or who gave?'],
      working: [{ title: 'Analyse', text: s.why }],
      explanation: s.why,
      correct: accountsLine(dr, cr),
      errors,
    });
  },
  verify(q) {
    const lines = readPrompt(q.prompt.text);
    const dr = lines?.find((l) => l.side === 'dr')?.account;
    const cr = lines?.find((l) => l.side === 'cr')?.account;
    return dr !== undefined && cr !== undefined && mcqOk(q, accountsLine(dr, cr));
  },
};

// ---------------------------------------------------------------- c1: written answer

const LONG_CHECKS = [/two-fold|two aspects/i, /trial balance/i, /profit or loss/i, /financial position/i, /compare/i];

export const longDoubleEntryTemplate: Template<LongQuestion> = {
  ...meta('A03.long-double-entry', 'c1', 'long', 'medium', 5),
  generate(rng): Body<LongQuestion> {
    const { firm } = pickCast(rng);
    return {
      prompt: rich(
        rng.pick([
          `The owner of ${firm} keeps only a record of cash and asks why the double entry system is worth the effort. Explain the system and set out its advantages.`,
          `${firm} is moving from a simple cash diary to the double entry system. Explain what the system is and what the firm gains from it.`,
        ]),
      ),
      conventions: [],
      hints: ['Start with what the system records, then give at least four advantages.'],
      working: [{ title: 'Plan the answer', text: 'One point on meaning, then one each on accuracy, profit, financial position and comparison.' }],
      explanation: 'The system records both aspects of every transaction, and its advantages all follow from that completeness.',
      steps: [
        { text: 'Meaning: every transaction has two aspects, a debit and a credit, and both are recorded, so at least two accounts are touched.', marks: 1 },
        { text: 'Accuracy: the arithmetic of the work can be tested through a trial balance.', marks: 1 },
        { text: 'Result: the profit or loss of a period can be found, with the details behind it.', marks: 1 },
        { text: 'Position: the financial position at the end of the period can be shown in financial statements.', marks: 1 },
        { text: 'Control: accounts can be as detailed as needed, and one year can be compared with earlier years to find reasons for change.', marks: 1 },
      ],
    };
  },
  verify(q) {
    return longOk(q, LONG_CHECKS);
  },
};

export const basicsTemplates: Template[] = [
  tfDoubleEntryTemplate,
  numericTAccountTemplate,
  mcqClassifyTraditionalTemplate,
  mcqClassifyModernTemplate,
  tfClassificationTemplate,
  setClassifyAccountsTemplate,
  mcqGoldenRuleTemplate,
  mcqWhichAccountsTemplate,
  longDoubleEntryTemplate,
];

