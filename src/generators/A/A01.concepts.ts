/**
 * A01 templates on the basic concepts: business entity, money measurement, periodicity and dual
 * aspect (c4); accrual, matching and realisation (c5); going concern and historical cost (c6).
 */
import type { McqQuestion, NumericQuestion } from '@/content/types';
import { table } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import {
  ACCRUAL_BASIS,
  FY_END,
  WHOLE_RUPEES,
  answerText,
  byRules,
  caseMcqTemplate,
  err,
  meta,
  mcqOk,
  numericBody,
  pickCast,
  poss,
  rowAmount,
  rupees,
  rupeesIn,
  tf,
  tfTemplate,
  type Body,
  type Cast,
  type McqCase,
} from './A01.shared';

const ENTITY = 'Business entity concept';
const MONEY = 'Money measurement concept';
const PERIOD = 'Periodicity concept';
const DUAL = 'Dual aspect concept';
const GOING = 'Going concern concept';
const ACCRUAL = 'Accrual concept';

// ---------------------------------------------------------------- c4: which basic concept

const CONCEPT_ASK = 'Which accounting concept explains this treatment?';

const conceptCase = (text: string, correct: string, errors: McqCase['errors'], working: string): McqCase => ({
  text: `${text}\n\n${CONCEPT_ASK}`,
  correct,
  errors,
  working,
  explanation: `${correct}. ${working}`,
});

const basicCases = [
  (c: Cast, rng: Rng) => {
    const amount = rng.step(5000, 40000, 1000);
    return conceptCase(
      `${c.owner} takes ${rupees(amount)} from the cash of ${c.firm} for household expenses. The firm records it as drawings, which reduce ${poss(c.owner)} capital, not as an expense of the business.`,
      ENTITY,
      [
        err(DUAL, 'Pointed to the two-sided entry rather than the reason for it.', 'The entry does have two sides, but it is treated as drawings because the owner and the business are separate.', true),
        err(MONEY, 'Thought the reason is that the amount is in rupees.', 'Every entry is in money; the point is whose expense it is.'),
        err(PERIOD, 'Thought the treatment is about which year the amount belongs to.', 'The question is whether it is a business expense at all, not when.'),
      ],
      'The business is treated as separate from its owner, so the owner’s household spending is drawings, not a business expense.',
    );
  },
  (c: Cast) =>
    conceptCase(
      `The loyalty of the staff of ${c.firm} and the skill of its manager are not recorded in its books, because they cannot be expressed in rupees.`,
      MONEY,
      [
        err(ENTITY, 'Thought the staff are left out because they are separate from the business.', 'The staff work for the business; they are left out because their loyalty and skill cannot be measured in money.', true),
        err(GOING, 'Thought the reason has to do with the business continuing.', 'Going concern is about the expected life of the business, not about what can be measured.'),
        err(DUAL, 'Thought it is left out because it has no second side.', 'The reason given is that it cannot be expressed in rupees.'),
      ],
      'Only facts that can be expressed in money are recorded, so loyalty and skill stay out of the books.',
    ),
  (c: Cast) =>
    conceptCase(
      `${c.firm} prepares its accounts for each year ending 31 March, although the business is expected to run for many years.`,
      PERIOD,
      [
        err(GOING, 'Mixed up the long life of the business with the reporting period.', 'Going concern says the business will continue; dividing that life into years for reporting is periodicity.', true),
        err(ACCRUAL, 'Thought fixing the year is the accrual concept.', 'Accrual decides in which period an income or expense is recorded; the choice of a fixed period itself is periodicity.'),
        err(MONEY, 'Thought the reason is to measure results in money.', 'The point here is the length of the reporting period, not the unit of measurement.'),
      ],
      'The life of the business is divided into equal periods, usually a year, so that results can be measured and reported regularly.',
    ),
  (c: Cast, rng: Rng) => {
    const amount = rng.step(300000, 900000, 10000);
    return conceptCase(
      `${c.firm} buys a delivery van for ${rupees(amount)} in cash. Its books show the van as an asset of ${rupees(amount)} and a fall of ${rupees(amount)} in cash.`,
      DUAL,
      [
        err(MONEY, 'Thought the point is that the amounts are in rupees.', 'The amounts are in money, but the treatment shows that every transaction has two equal effects.', true),
        err(ENTITY, 'Thought the point is that the van belongs to the business.', 'The van is the firm’s, but the treatment illustrates the two equal sides of the transaction.'),
        err(PERIOD, 'Thought the purchase is about the accounting year.', 'Nothing here turns on the period; it is the two equal effects that matter.'),
      ],
      'Every transaction has two equal and opposite effects: here one asset rises and another falls by the same amount.',
    );
  },
  (c: Cast, rng: Rng) => {
    const kg = rng.step(100, 500, 50);
    return conceptCase(
      `${c.firm} records ${kg} kg of rice and 60 cartons of soap bought for resale at their cost in rupees, not as kilograms and cartons, so that they can be added together.`,
      MONEY,
      [
        err(DUAL, 'Thought the point is that the purchase has two sides.', 'The purchase has two sides, but the reason for using rupees rather than kilograms and cartons is that money is the common measure.', true),
        err(ENTITY, 'Thought it is about the goods belonging to the firm.', 'Ownership is not in question; the issue is the unit in which the goods are recorded.'),
        err(PERIOD, 'Thought it is about when the goods are recorded.', 'The issue is how the goods are measured, not when.'),
      ],
      'Money is the common unit that lets unlike items be recorded and added together.',
    );
  },
  (c: Cast, rng: Rng) => {
    const amount = rng.step(20000, 90000, 1000);
    return conceptCase(
      `${c.owner} pays the school fees of a child, ${rupees(amount)}, from the bank account of ${c.firm}. The firm shows the payment as drawings, not as an expense of the firm.`,
      ENTITY,
      [
        err(DUAL, 'Pointed to the two-sided entry rather than the reason for it.', 'The entry has two sides either way; it is drawings because the owner’s personal spending is not the business’s.', true),
        err(ACCRUAL, 'Thought the treatment is about when the expense is recorded.', 'The point is whose expense it is, not which period it belongs to.'),
        err(PERIOD, 'Thought the treatment concerns the accounting year.', 'Treating it as drawings has nothing to do with the period.'),
      ],
      'The business is a separate entity from its owner, so the owner’s personal payments are drawings.',
    );
  },
  (c: Cast) =>
    conceptCase(
      `Every transaction of ${c.firm} leaves the equation assets = liabilities + capital in balance.`,
      DUAL,
      [
        err(ENTITY, 'Thought the presence of capital in the equation makes it the entity concept.', 'The entity concept explains why capital is owed to the owner; the equation stays in balance because every transaction has two equal effects.', true),
        err(MONEY, 'Thought the equation balances because everything is in rupees.', 'A common unit is needed to add the items, but the balance comes from the two equal effects.'),
        err(GOING, 'Thought the equation depends on the business continuing.', 'The equation holds whatever the expected life of the business.'),
      ],
      'Because each transaction has two equal effects, total assets always equal total liabilities and capital.',
    ),
  (c: Cast) =>
    conceptCase(
      `${c.firm} measures its profit for each year, so that tax can be worked out and this year’s results compared with last year’s.`,
      PERIOD,
      [
        err(ACCRUAL, 'Mixed up the reporting period with the accrual concept.', 'Accrual decides which period an item belongs to; measuring results for fixed periods at all is periodicity.', true),
        err(GOING, 'Thought comparing years points to going concern.', 'Going concern assumes the business continues; splitting its life into years is periodicity.'),
        err(MONEY, 'Thought measuring profit points to money measurement.', 'The point is the fixed period over which profit is measured.'),
      ],
      'Results are measured for fixed periods so that tax can be assessed and periods compared.',
    ),
];

const judgeBasic = byRules<string>([
  [/for household expenses\. The firm records it as drawings/, ENTITY],
  [/loyalty of the staff .* cannot be expressed in rupees/, MONEY],
  [/prepares its accounts for each year ending 31 March, although/, PERIOD],
  [/buys a delivery van for .* in cash\. Its books show the van as an asset/, DUAL],
  [/kg of rice and 60 cartons of soap/, MONEY],
  [/pays the school fees of a child/, ENTITY],
  [/leaves the equation assets = liabilities \+ capital in balance/, DUAL],
  [/measures its profit for each year, so that tax/, PERIOD],
]);

export const mcqBasicConceptTemplate = caseMcqTemplate({
  id: 'A01.mcq-basic-concept',
  conceptId: 'c4',
  difficulty: 'easy',
  cases: basicCases,
  hints: ['Ask what the treatment is really deciding: whose item it is, how it is measured, for what period, or what its two effects are.'],
  judge: judgeBasic,
});

// ---------------------------------------------------------------- c4: profit restated under the business entity concept

const SHOP_POWER = 'Electricity bill of the shop, charged as an expense';
const HOME_POWER = 'Electricity bill of the owner’s home, charged as an expense';
const PREMIUM = 'Premium on a policy insuring the owner’s life, charged as an expense';
const SHOWN = 'Net profit as shown by the books';

export const mcqEntityProfitTemplate: Template<McqQuestion> = {
  ...meta('A01.mcq-entity-profit', 'c4', 'mcq', 'medium', 1),
  kind: 'mcq',
  generate(rng): Body<McqQuestion> | null {
    const c = pickCast(rng);
    const shown = rng.step(150000, 600000, 5000);
    const shop = rng.step(12000, 36000, 500);
    const home = rng.step(6000, 24000, 500);
    const premium = rng.step(10000, 40000, 1000);
    if (home === premium) return null;
    const correct = shown + home + premium;
    const { options, answer, errors } = mcqFromErrors(rng, rupees(correct), [
      err(rupees(shown), 'Accepted the profit as shown by the books.', 'The owner’s home electricity and life insurance are personal expenses; under the business entity concept they are drawings and must be added back.', true),
      err(rupees(correct + shop), 'Added back the shop’s electricity too.', 'The shop’s electricity is a genuine expense of the business and stays charged.'),
      err(rupees(shown - home - premium), 'Deducted the personal items a second time.', 'They were already charged in arriving at the profit shown; correcting the error means adding them back.'),
      err(rupees(shown + home), 'Added back the home electricity but not the life insurance premium.', 'A premium on the owner’s own life is a personal expense too, so it is drawings.'),
      err(rupees(shown + premium), 'Added back the life insurance premium but not the home electricity.', 'Electricity used at the owner’s home is a personal expense, so it is drawings.'),
    ]);
    return {
      prompt: {
        text: `${c.owner} runs ${c.firm}. The books show the net profit below for the year, after charging every item listed as an expense. What is the correct net profit of the firm for the year?`,
        tables: [table(['Item', 'Amount'], [[SHOWN, rupees(shown)], [SHOP_POWER, rupees(shop)], [HOME_POWER, rupees(home)], [PREMIUM, rupees(premium)]])],
      },
      conventions: [FY_END],
      hints: ['Under the business entity concept, which of these are expenses of the owner, not of the business?', 'Items wrongly charged must be added back to the profit.'],
      working: [
        { title: 'Pick out the personal items', text: `The home electricity, ${rupees(home)}, and the premium on the owner’s life, ${rupees(premium)}, are drawings, not business expenses.` },
        { title: 'Add them back', text: `${rupees(shown)} + ${rupees(home)} + ${rupees(premium)} = ${rupees(correct)}` },
      ],
      explanation: `The business is separate from its owner, so the owner’s personal expenses are drawings. Adding them back gives ${rupees(correct)}; the shop’s electricity, ${rupees(shop)}, stays as a business expense.`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const t = q.prompt.tables?.[0];
    const shown = rowAmount(t, /^Net profit as shown/);
    const personal = rowAmount(t, /owner’s home/) + rowAmount(t, /owner’s life/);
    return mcqOk(q, rupees(shown + personal)) && Number.isFinite(rowAmount(t, /of the shop/));
  },
};

// ---------------------------------------------------------------- c4: true/false on the basic concepts

const basicItems = [
  (c: Cast) =>
    tf(
      `Under the business entity concept, the capital ${c.owner} brought into ${c.firm} is treated as a liability of the business towards ${c.owner}.`,
      true,
      'The business is separate from its owner, so the capital the owner brings in is an amount the business owes to the owner.',
      'Thought capital cannot be owed because the owner and the business are the same person.',
      'In the accounts the business and the owner are separate, so the business owes the capital to the owner.',
    ),
  (c: Cast) =>
    tf(
      `Because ${c.owner} owns ${c.firm}, the personal car loan ${c.owner} took from a bank should be shown as a liability in the firm’s Balance Sheet.`,
      false,
      'Under the business entity concept the owner’s personal assets and liabilities are kept out of the business accounts.',
      'Mixed the owner’s personal affairs with the business.',
      'The business is a separate accounting entity; only its own assets and liabilities appear in its accounts.',
    ),
  (c: Cast) =>
    tf(
      `Under the money measurement concept, ${c.firm} records only the transactions and events that can be expressed in money.`,
      true,
      'Money is the common unit of accounting, so only facts that can be measured in money are recorded.',
      'Thought every fact about a business is recorded.',
      'Facts such as staff morale cannot be put in rupees and so are not recorded.',
    ),
  (c: Cast) =>
    tf(
      `Under the money measurement concept, ${c.firm} adjusts its recorded amounts for changes in the purchasing power of the rupee, so that a rupee spent ten years ago and a rupee spent today count the same.`,
      false,
      'The money measurement concept treats the rupee as a stable unit and ignores changes in its purchasing power; amounts are not adjusted for inflation.',
      'Thought the books are adjusted for inflation.',
      'Ignoring changes in the value of money is in fact a limitation of the concept.',
    ),
  (c: Cast) =>
    tf(
      `Under the dual aspect concept every transaction of ${c.firm} has two equal effects, so its total assets always equal its total liabilities and capital.`,
      true,
      'Each transaction affects at least two items by equal amounts, which keeps assets equal to liabilities plus capital.',
      'Did not link the two effects with the accounting equation.',
      'The equation stays in balance precisely because every change has an equal and opposite change.',
    ),
  (c: Cast) =>
    tf(
      `Under the dual aspect concept, any transaction of ${c.firm} that increases an asset must also increase its capital.`,
      false,
      'An increase in an asset can be matched by an increase in a liability, an increase in capital or a decrease in another asset.',
      'Thought every increase in an asset comes from capital.',
      'Buying goods on credit raises an asset and a liability; buying for cash raises one asset and lowers another.',
    ),
  (c: Cast) =>
    tf(
      `The periodicity concept is the reason ${c.firm} prepares accounts for a fixed period, usually a year, even though the business is expected to continue.`,
      true,
      'The life of the business is divided into periods so that results can be measured and reported regularly.',
      'Did not see why a continuing business reports by periods.',
      'Owners, lenders and the tax authorities need results at regular intervals, not only at the end of the business.',
    ),
  (c: Cast) =>
    tf(
      `The periodicity concept requires ${c.firm} to stop its operations at the end of every accounting year.`,
      false,
      'Periodicity only divides the continuing life of the business into reporting periods; the business carries on.',
      'Thought the end of a period means the end of trading.',
      'The year-end is a reporting date, not a closing date for the business.',
    ),
  (c: Cast, rng: Rng) => {
    const liabilities = rng.step(200000, 900000, 10000);
    const capital = rng.step(300000, 1500000, 10000);
    const assets = liabilities + capital;
    const truth = rng.bool();
    const claimed = truth ? capital : assets + liabilities;
    return tf(
      `${c.firm} has total assets of ${rupees(assets)} and owes outsiders ${rupees(liabilities)}. Under the dual aspect concept its capital is ${rupees(claimed)}.`,
      truth,
      truth
        ? `Capital = assets − liabilities = ${rupees(assets)} − ${rupees(liabilities)} = ${rupees(capital)}, which matches the statement.`
        : `Capital = assets − liabilities = ${rupees(assets)} − ${rupees(liabilities)} = ${rupees(capital)}, not ${rupees(claimed)}.`,
      truth ? 'Expected capital to include the liabilities.' : 'Added the liabilities to the assets.',
      'Assets = liabilities + capital, so capital is what is left of the assets after the liabilities to outsiders.',
    );
  },
];

const judgeBasicTf = byRules<boolean>([
  [/brought into .* is treated as a liability of the business towards/, true],
  [/personal car loan/, false],
  [/records only the transactions and events that can be expressed in money/, true],
  [/adjusts its recorded amounts for changes in the purchasing power/, false],
  [/its total assets always equal its total liabilities and capital/, true],
  [/increases an asset must also increase its capital/, false],
  [/is the reason .* prepares accounts for a fixed period/, true],
  [/to stop its operations at the end of every accounting year/, false],
  [
    /has total assets of .* and owes outsiders/,
    (t) => {
      const [assets, liabilities, claimed] = rupeesIn(t);
      return assets !== undefined && liabilities !== undefined && claimed !== undefined ? claimed + liabilities === assets : undefined;
    },
  ],
]);

export const tfBasicConceptsTemplate = tfTemplate({
  id: 'A01.tf-basic-concepts',
  conceptId: 'c4',
  difficulty: 'medium',
  items: basicItems,
  hints: ['The business is separate from its owner; it records only what money can measure.', 'Every transaction has two equal effects.'],
  judge: judgeBasicTf,
});

// ---------------------------------------------------------------- c5: sales revenue on the accrual basis

const CASH_SALES = 'Cash sales during the year';
const CREDIT_SALES = 'Credit sales during the year (goods delivered)';
const RECEIVED = 'Cash received from customers for credit sales during the year';
const OLD = 'Of the cash received, the amount for credit sales made in 2025-26';
const ADVANCE = 'Advance received in March 2027 for goods to be delivered in May 2027';

export const numericAccrualRevenueTemplate: Template<NumericQuestion> = {
  ...meta('A01.numeric-accrual-revenue', 'c5', 'numeric', 'medium', 2),
  kind: 'numeric',
  generate(rng): Body<NumericQuestion> | null {
    const c = pickCast(rng);
    const cash = rng.step(100000, 500000, 5000);
    const credit = rng.step(300000, 900000, 10000);
    const old = rng.step(40000, 150000, 5000);
    const unpaid = rng.step(30000, 200000, 5000);
    const advance = rng.step(20000, 100000, 5000);
    const received = old + credit - unpaid;
    const revenue = cash + credit;
    return numericBody({
      prompt: {
        text: `The figures below relate to ${c.firm} for the year ended 31 March 2027. Find the sales revenue of the firm for the year.`,
        tables: [
          table(['Item', 'Amount'], [
            [CASH_SALES, rupees(cash)],
            [CREDIT_SALES, rupees(credit)],
            [RECEIVED, rupees(received)],
            [OLD, rupees(old)],
            [ADVANCE, rupees(advance)],
          ]),
        ],
      },
      conventions: [FY_END, ACCRUAL_BASIS, 'Revenue from a sale is recognised when the goods are delivered to the customer.', WHOLE_RUPEES],
      hints: ['On the accrual basis, revenue is what was earned in the year, whether or not the cash came in.', 'Which items are cash receipts rather than sales of this year?'],
      working: [
        { title: 'Sales earned in the year', text: `Cash sales ${rupees(cash)} + credit sales ${rupees(credit)} = ${rupees(revenue)}` },
        { title: 'Leave out the cash-only items', text: `The ${rupees(received)} collected from customers settles debts, including ${rupees(old)} for last year’s sales; the ${rupees(advance)} advance is for goods not yet delivered.` },
      ],
      explanation: `Under the accrual and realisation concepts, revenue is the value of goods delivered in the year: ${rupees(cash)} + ${rupees(credit)} = ${rupees(revenue)}. Collections and the advance are cash movements, not this year’s sales.`,
      answer: revenue,
      errors: [
        err(cash + received + advance, 'Counted every rupee received in the year.', 'That is the cash basis; on the accrual basis revenue is what was earned by delivering goods in the year.', true),
        err(revenue + advance, 'Included the advance as revenue.', 'The advance is for goods to be delivered next year; until then it is a liability, not revenue.'),
        err(cash + received, 'Took cash sales plus collections from customers.', 'Collections include last year’s sales and leave out this year’s unpaid sales; revenue is cash sales plus credit sales.'),
        err(cash + received - old, 'Counted only this year’s sales for which cash came in.', 'Credit sales are revenue when the goods are delivered, whether or not the customer has paid.'),
        err(credit, 'Left out the cash sales.', 'Cash sales are revenue of the year too.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.tables?.[0];
    const revenue = rowAmount(t, /^Cash sales/) + rowAmount(t, /^Credit sales/);
    return revenue === q.answer && q.display === rupees(revenue) && Number.isFinite(rowAmount(t, /^Advance/));
  },
};

// ---------------------------------------------------------------- c5: rent expense under the matching concept

const PAID = 'Rent paid during the year';
const ARREARS = 'Of the rent paid, the amount for March 2026';
const AHEAD = 'Of the rent paid, the amount for April 2027 onwards';
const OWING = 'Rent for the last months of the year still unpaid on 31 March 2027';

export const mcqMatchingExpenseTemplate: Template<McqQuestion> = {
  ...meta('A01.mcq-matching-expense', 'c5', 'mcq', 'complex', 1),
  kind: 'mcq',
  generate(rng): Body<McqQuestion> | null {
    const c = pickCast(rng);
    const monthly = rng.step(8000, 45000, 500);
    const owingMonths = rng.int(1, 3);
    const aheadMonths = rng.pick([1, 2, 3].filter((m) => m !== owingMonths - 1));
    const arrears = monthly;
    const owing = owingMonths * monthly;
    const ahead = aheadMonths * monthly;
    const paid = arrears + (12 - owingMonths) * monthly + ahead;
    const expense = paid - arrears - ahead + owing;
    const { options, answer, errors } = mcqFromErrors(rng, rupees(expense), [
      err(rupees(paid), 'Charged the rent actually paid in the year.', 'That is the cash basis; the matching concept charges the rent for the twelve months of this year, paid or not.', true),
      err(rupees(paid - arrears - ahead), 'Removed the other years’ rent but forgot the rent still owing.', 'Rent for months of this year still unpaid is an expense of this year and must be added.'),
      err(rupees(paid + owing), 'Added the rent owing but kept the other years’ rent in.', 'Last year’s arrears and next year’s advance belong to other years and must be taken out.'),
      err(rupees(paid - ahead + owing), 'Kept last year’s arrears in this year’s expense.', 'The rent for March 2026 was last year’s expense, so it is taken out even though it was paid this year.'),
      err(rupees(paid - arrears + owing), 'Kept the rent paid in advance in this year’s expense.', 'Rent paid for April 2027 onwards is a prepaid expense, an asset at the year-end.'),
    ]);
    return {
      prompt: {
        text: `${c.firm} rents its shop at a fixed monthly rent. From the details below, find the rent to be charged to its Profit and Loss Account for the year ended 31 March 2027.`,
        tables: [table(['Item', 'Amount'], [[PAID, rupees(paid)], [ARREARS, rupees(arrears)], [AHEAD, rupees(ahead)], [OWING, rupees(owing)]])],
      },
      conventions: [FY_END, ACCRUAL_BASIS],
      hints: ['Charge the rent for the twelve months of this year, no more and no less.', 'Take out what was paid for other years; add what is owed for this year.'],
      working: [
        { title: 'Start from the rent paid', text: `${rupees(paid)} paid during the year` },
        { title: 'Remove other years’ rent', text: `Less March 2026 ${rupees(arrears)} and less April 2027 onwards ${rupees(ahead)}` },
        { title: 'Add rent owing for this year', text: `${rupees(paid)} − ${rupees(arrears)} − ${rupees(ahead)} + ${rupees(owing)} = ${rupees(expense)}` },
      ],
      explanation: `Under the matching and accrual concepts the expense is the rent for this year’s twelve months, ${rupees(expense)}, which is twelve times the monthly rent of ${rupees(monthly)}.`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const t = q.prompt.tables?.[0];
    const expense = rowAmount(t, /^Rent paid/) - rowAmount(t, /March 2026/) - rowAmount(t, /April 2027/) + rowAmount(t, /still unpaid/);
    // A second route: the expense must be exactly twelve months of a whole-rupee monthly rent.
    return mcqOk(q, rupees(expense)) && expense % 12 === 0 && rowAmount(t, /March 2026/) === expense / 12;
  },
};

// ---------------------------------------------------------------- c5: when revenue is realised

const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

const ORDER = 'Order received from the customer';
const PACKED = 'Goods packed and kept ready in the warehouse';
const DELIVERED = 'Goods delivered to the customer and invoice issued';
const PAYMENT = 'Customer pays the full price';
const SUMMARY = 'Firm prepares its summary of the month’s sales';

export const mcqRealisationPointTemplate: Template<McqQuestion> = {
  ...meta('A01.mcq-realisation-point', 'c5', 'mcq', 'medium', 1),
  kind: 'mcq',
  generate(rng): Body<McqQuestion> | null {
    const c = pickCast(rng);
    const month = rng.pick(MONTHS);
    const price = rng.step(50000, 400000, 5000);
    const [d1, d2, d3, d4] = [rng.int(1, 5), rng.int(7, 11), rng.int(13, 18), rng.int(21, 28)];
    const prepaid = rng.bool();
    const day = (d: number) => `${d} ${month} 2026`;
    // Prepaid: the customer pays with the order and the month's sales are summarised at the month-end;
    // otherwise the customer pays after delivery.
    const events: [number, string][] = prepaid
      ? [[d1, `${ORDER}, with full payment`], [d2, PACKED], [d3, DELIVERED], [30, SUMMARY]]
      : [[d1, ORDER], [d2, PACKED], [d3, DELIVERED], [d4, PAYMENT]];
    const paidOn = prepaid ? d1 : d4;
    const errors = [
      err(day(paidOn), 'Recognised the revenue when the cash was received.', 'Revenue from selling goods is realised when the goods are delivered and the risks and rewards pass to the buyer, not when cash changes hands.', true),
      err(day(d2), 'Recognised the revenue when the goods were made ready.', 'Packed goods still belong to the seller; nothing has passed to the customer yet.'),
      prepaid
        ? err(day(30), 'Took the date the sales were summarised as the date of the sale.', 'The summary only reports sales already made; the sale took place when the goods were delivered.')
        : err(day(d1), 'Recognised the revenue when the order arrived.', 'An order is only a promise to buy; no goods have been transferred.'),
    ];
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, day(d3), errors);
    return {
      prompt: {
        text: `${c.firm} sells goods worth ${rupees(price)} to ${c.other}. The events are listed below. On which date should the firm recognise the revenue from this sale?`,
        tables: [table(['Date', 'Event'], events.map(([d, e]) => [day(d), e]))],
      },
      conventions: [ACCRUAL_BASIS, 'There is no doubt that the full price will be collected.'],
      hints: ['Revenue is realised when the goods pass to the buyer.', 'Neither an order nor a payment is the sale itself.'],
      working: [{ title: 'Find the point of sale', text: `The goods were delivered and invoiced on ${day(d3)}; that is when the risks and rewards passed to ${c.other}.` }],
      explanation: `Under the realisation concept, revenue from a sale of goods is recognised when the goods are transferred to the buyer: ${day(d3)}.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const row = q.prompt.tables?.[0]?.rows.find((r) => /delivered to the customer/.test(r[1] ?? ''));
    return row !== undefined && mcqOk(q, row[0]);
  },
};

// ---------------------------------------------------------------- c5: true/false on accrual, matching and realisation

const accrualItems = [
  (c: Cast, rng: Rng) => {
    const salary = rng.step(20000, 90000, 1000);
    return tf(
      `Salary of ${rupees(salary)} for March 2027 is still unpaid on 31 March 2027. Under the accrual concept it is an expense of ${c.firm} for the year ended 31 March 2027.`,
      true,
      'Under the accrual concept an expense belongs to the period in which it is incurred, whether or not it has been paid; the unpaid salary is shown as outstanding.',
      'Charged the salary only when paid.',
      'The staff worked in March 2027, so the cost belongs to that year even though payment comes later.',
    );
  },
  (c: Cast, rng: Rng) => {
    const advance = rng.step(20000, 150000, 5000);
    return tf(
      `${c.firm} received ${rupees(advance)} in March 2027 as an advance for goods to be delivered in May 2027. This is revenue of the year ended 31 March 2027.`,
      false,
      'Revenue is recognised when the goods are delivered; until then the advance is a liability to the customer, not revenue.',
      'Treated cash received as revenue earned.',
      'No goods have passed to the customer by 31 March 2027, so nothing has been earned yet.',
    );
  },
  (c: Cast, rng: Rng) => {
    const sale = rng.step(30000, 200000, 5000);
    const truth = rng.bool();
    return tf(
      truth
        ? `${c.firm} delivered goods worth ${rupees(sale)} on credit in March 2027 and the customer paid in April 2027. The sale is revenue of the year ended 31 March 2027.`
        : `${c.firm} delivered goods worth ${rupees(sale)} on credit in March 2027 and the customer paid in April 2027. The sale is not revenue of the year ended 31 March 2027, because the cash came only in April.`,
      truth,
      'Revenue is earned when the goods are delivered, so the sale belongs to the year ended 31 March 2027 whatever the date of payment.',
      truth ? 'Waited for the cash before recognising the sale.' : 'Moved the sale to the year in which the cash came.',
      'On the accrual basis the date of delivery, not the date of payment, decides the year of the sale.',
    );
  },
  (c: Cast) =>
    tf(
      `The matching concept requires ${c.firm} to set the cost of the goods it sold in a year against the revenue from those same sales in that year.`,
      true,
      'Matching sets the expenses incurred to earn a period’s revenue against that revenue, so the cost of goods sold is matched with the sales.',
      'Thought costs can be charged in any year.',
      'Profit is measured correctly only when revenue and the costs of earning it fall in the same period.',
    ),
  (c: Cast) =>
    tf(
      `Under the accrual concept, ${c.firm} records income only when cash is received and expenses only when cash is paid.`,
      false,
      'That describes the cash basis; under the accrual concept income is recorded when earned and expenses when incurred.',
      'Mixed up the accrual basis with the cash basis.',
      'Accrual looks at when the income is earned or the cost incurred, not at the movement of cash.',
    ),
  (c: Cast) =>
    tf(
      `Insurance that ${c.firm} paid in advance for part of next year is shown as an asset at the year-end, not charged to this year’s profit.`,
      true,
      'The part of the premium that covers next year is a prepaid expense, an asset carried forward to be charged next year.',
      'Charged the whole premium to the year in which it was paid.',
      'Under matching, a cost is charged to the period it benefits.',
    ),
  (c: Cast) =>
    tf(
      `Under the matching concept, ${c.firm} should charge the whole cost of a machine expected to last ten years against the revenue of the year in which it is bought.`,
      false,
      'The machine helps earn revenue for ten years, so its cost is spread over those years through depreciation.',
      'Charged a long-lived asset entirely to the year of purchase.',
      'Matching sets each year’s share of the cost against that year’s revenue.',
    ),
  (c: Cast, rng: Rng) => {
    const monthly = rng.step(5000, 30000, 500);
    const ahead = rng.int(1, 3) * monthly;
    const paid = 12 * monthly + ahead;
    const truth = rng.bool();
    const claimed = truth ? 12 * monthly : paid;
    return tf(
      `${c.firm} paid rent of ${rupees(paid)} during the year ended 31 March 2027, including ${rupees(ahead)} for April 2027 onwards. Nothing was owing at either end of the year. The rent expense for the year is ${rupees(claimed)}.`,
      truth,
      truth
        ? `The expense is ${rupees(paid)} − ${rupees(ahead)} = ${rupees(12 * monthly)}; the advance is a prepaid expense of next year.`
        : `The expense is ${rupees(paid)} − ${rupees(ahead)} = ${rupees(12 * monthly)}; ${rupees(paid)} wrongly includes rent paid for next year.`,
      truth ? 'Expected the whole amount paid to be the expense.' : 'Charged the rent paid rather than the rent for the year.',
      'Rent paid in advance for next year is an asset at the year-end, not this year’s expense.',
    );
  },
];

const judgeAccrual = byRules<boolean>([
  [/still unpaid on 31 March 2027\. Under the accrual concept it is an expense/, true],
  [/as an advance for goods to be delivered in May 2027/, false],
  [/delivered goods worth .* on credit in March 2027/, (t) => !/is not revenue/.test(t)],
  [/set the cost of the goods it sold in a year against the revenue/, true],
  [/records income only when cash is received/, false],
  [/paid in advance for part of next year is shown as an asset/, true],
  [/whole cost of a machine expected to last ten years/, false],
  [
    /paid rent of .* including .* for April 2027 onwards/,
    (t) => {
      const [paid, ahead, claimed] = rupeesIn(t);
      return paid !== undefined && ahead !== undefined && claimed !== undefined ? claimed === paid - ahead : undefined;
    },
  ],
]);

export const tfAccrualMatchingTemplate = tfTemplate({
  id: 'A01.tf-accrual-matching',
  conceptId: 'c5',
  difficulty: 'complex',
  items: accrualItems,
  hints: ['Accrual: income when earned, expenses when incurred, whatever the cash.', 'Matching: set the costs of earning a period’s revenue against that revenue.'],
  conventions: [FY_END],
  judge: judgeAccrual,
});

// ---------------------------------------------------------------- c6: land under the historical cost concept

export const mcqCostConceptValueTemplate: Template<McqQuestion> = {
  ...meta('A01.mcq-cost-concept-value', 'c6', 'mcq', 'easy', 1),
  kind: 'mcq',
  generate(rng): Body<McqQuestion> | null {
    const c = pickCast(rng);
    const year = rng.int(2015, 2022);
    const price = rng.step(800000, 3000000, 50000);
    const fees = rng.step(40000, 200000, 5000);
    const market = price + fees + rng.step(200000, 2000000, 50000);
    const cost = price + fees;
    const { options, answer, errors } = mcqFromErrors(rng, rupees(cost), [
      err(rupees(market), 'Showed the land at its market value.', 'Under the historical cost concept an asset is shown at what it cost, not at what it could be sold for today.', true),
      err(rupees(price), 'Left out the registration fee and stamp duty.', 'Costs paid to acquire the land are part of its cost.'),
      err(rupees(market + fees), 'Added the purchase costs to the market value.', 'The land is shown at cost; the market value is not used at all.'),
    ]);
    return {
      prompt: {
        text: `${c.firm} bought a plot of land in ${year} for its warehouse. At what amount should the land appear in the firm’s Balance Sheet on 31 March 2027?`,
        tables: [
          table(['Item', 'Amount'], [
            [`Price paid for the land in ${year}`, rupees(price)],
            ['Registration fee and stamp duty paid on the purchase', rupees(fees)],
            ['Market value of the land on 31 March 2027', rupees(market)],
          ]),
        ],
      },
      conventions: ['Land is not depreciated.', 'The firm carries its land at cost; it has not revalued it.'],
      hints: ['Under the historical cost concept, what did the land cost the firm?', 'Costs of acquiring the land are part of its cost.'],
      working: [{ title: 'Cost of the land', text: `${rupees(price)} + ${rupees(fees)} = ${rupees(cost)}` }],
      explanation: `The land is shown at its cost, including the registration fee and stamp duty: ${rupees(cost)}. The market value of ${rupees(market)} is not recorded.`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const t = q.prompt.tables?.[0];
    return mcqOk(q, rupees(rowAmount(t, /^Price paid/) + rowAmount(t, /^Registration fee/))) && answerText(q) !== t?.rows[2]?.[1];
  },
};

// ---------------------------------------------------------------- c6: true/false on going concern and cost

const goingItems = [
  (c: Cast) =>
    tf(
      `Because of the going concern concept, ${c.firm} shows its machinery at cost less depreciation rather than at the price it would fetch if sold today.`,
      true,
      'A business expected to continue will use its fixed assets, not sell them, so their forced-sale value is not relevant; they are shown at cost less depreciation.',
      'Thought assets should be shown at what they would fetch today.',
      'Sale values matter only if the business is about to close; a going concern keeps using its assets.',
    ),
  (c: Cast) =>
    tf(
      `The going concern concept assumes that ${c.firm} will close down and sell its assets at the end of each accounting year.`,
      false,
      'Going concern assumes the business will continue for the foreseeable future, with no intention or need to close down.',
      'Reversed the meaning of going concern.',
      'The concept is that the business goes on, which is why assets are not valued at closing-down prices.',
    ),
  (c: Cast) =>
    tf(
      `${c.owner} has decided to close ${c.firm} within three months and sell everything. The going concern assumption no longer holds, so its assets would be shown at the amounts they are expected to realise.`,
      true,
      'When a business is to be wound up, the going concern assumption is not valid and assets are stated at their expected realisable values.',
      'Kept the going concern basis for a business that is closing.',
      'Cost less depreciation makes sense only if the assets will go on being used.',
    ),
  (c: Cast) =>
    tf(
      `Under the historical cost concept, ${c.firm} must restate its land to the current market value every year.`,
      false,
      'Under the historical cost concept assets are recorded at the cost of acquiring them, and the book value does not follow the market.',
      'Mixed up historical cost with market value.',
      'The cost is a fact that can be verified; a market value changes and is a matter of opinion.',
    ),
  (c: Cast) =>
    tf(
      `Under the historical cost concept, ${c.firm} records a new machine at its purchase price plus the costs of bringing it to working condition, such as carriage and installation.`,
      true,
      'The cost of an asset includes its price and the costs directly needed to bring it to the place and condition for use.',
      'Recorded only the price on the invoice.',
      'Carriage and installation are part of what it cost to get the machine working.',
    ),
  (c: Cast) =>
    tf(
      `Under the historical cost concept, the book value of an asset of ${c.firm} always equals its market value.`,
      false,
      'Book value is cost less depreciation, which usually differs from market value; the cost concept does not aim to show market value.',
      'Thought book value tracks market value.',
      'The books show cost-based amounts, not what the asset would sell for.',
    ),
  (c: Cast, rng: Rng) => {
    const cost = rng.step(1000000, 4000000, 50000);
    const market = cost + rng.step(300000, 2500000, 50000);
    const truth = rng.bool();
    const claimed = truth ? cost : market;
    return tf(
      `${c.firm} bought land for ${rupees(cost)}. Its market value is now ${rupees(market)}. The firm carries land at cost and has not revalued it, so the land appears in its Balance Sheet at ${rupees(claimed)}.`,
      truth,
      truth
        ? `Under the historical cost concept the land stays at its cost of ${rupees(cost)}.`
        : `Under the historical cost concept the land stays at its cost of ${rupees(cost)}; the market value of ${rupees(market)} is not recorded.`,
      truth ? 'Expected the land to be shown at market value.' : 'Showed the land at its market value.',
      'A rise in market value is not recorded under the historical cost concept.',
    );
  },
  (c: Cast) =>
    tf(
      `The going concern concept is one reason ${c.firm} carries forward prepaid expenses as assets: the business is expected to be there to receive the benefit.`,
      true,
      'Carrying costs forward to later periods assumes the business will continue into those periods to enjoy the benefit.',
      'Did not link deferring costs with the going concern assumption.',
      'If the business were closing, there would be no later period to charge the cost to.',
    ),
];

const judgeGoing = byRules<boolean>([
  [/shows its machinery at cost less depreciation rather than/, true],
  [/will close down and sell its assets at the end of each accounting year/, false],
  [/within three months and sell everything/, true],
  [/must restate its land to the current market value every year/, false],
  [/purchase price plus the costs of bringing it to working condition/, true],
  [/always equals its market value/, false],
  [
    /bought land for .* Its market value is now/,
    (t) => {
      const [cost, , claimed] = rupeesIn(t);
      return cost !== undefined && claimed !== undefined ? claimed === cost : undefined;
    },
  ],
  [/carries forward prepaid expenses as assets/, true],
]);

export const tfGoingConcernCostTemplate = tfTemplate({
  id: 'A01.tf-going-concern-cost',
  conceptId: 'c6',
  difficulty: 'medium',
  items: goingItems,
  hints: ['Going concern: the business is expected to carry on.', 'Historical cost: assets are recorded at what they cost to acquire.'],
  judge: judgeGoing,
});

export const conceptsTemplates: Template[] = [
  mcqBasicConceptTemplate,
  mcqEntityProfitTemplate,
  tfBasicConceptsTemplate,
  numericAccrualRevenueTemplate,
  mcqMatchingExpenseTemplate,
  mcqRealisationPointTemplate,
  tfAccrualMatchingTemplate,
  mcqCostConceptValueTemplate,
  tfGoingConcernCostTemplate,
] as Template[];
