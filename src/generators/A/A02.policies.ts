/**
 * A02 templates for accounting policies (c5), measurement bases (c6), changes in estimates (c7) and
 * Accounting Standards (c8). Verify re-derives each answer from the prompt with its own rules or by
 * recomputing figures by a different route.
 */
import type { McqQuestion, NumericQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  FY_END,
  WHOLE_RUPEES,
  answerText,
  meta,
  byRules,
  err,
  firm,
  near,
  numericBody,
  pickMcq,
  readAmount,
  rupees,
  rupeesIn,
  tf,
  tfTemplate,
  yearEnd,
  type McqBody,
  type NumericBody,
  type Wrong,
} from './A02.shared';

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---------------------------------------------------------------- mcq: assumptions and considerations (c5)

const ASSUMPTIONS = ['Going concern', 'Consistency', 'Accrual'] as const;
const CONSIDERATIONS = ['Prudence', 'Substance over form', 'Materiality'] as const;

export const mcqAssumptionTemplate: Template<McqQuestion> = {
  ...meta('A02.mcq-fundamental-assumption', 'c5', 'easy', 'mcq', 1),
  generate(rng): McqBody {
    const name = firm(rng);
    const askAssumption = rng.bool();
    const correct = rng.pick(askAssumption ? ASSUMPTIONS : CONSIDERATIONS);
    const pool: Wrong[] = askAssumption
      ? [
          ...CONSIDERATIONS.map((c, k): Wrong => ({
            text: c,
            mistake: 'Took a consideration in selecting accounting policies for a fundamental assumption.',
            why: `${c} is one of the considerations AS 1 names for selecting policies; the fundamental assumptions are going concern, consistency and accrual.`,
            ...(k === 0 ? { key: true as const } : {}),
          })),
          { text: 'Money measurement', mistake: 'Took a basic accounting concept for one of the fundamental assumptions AS 1 names.', why: 'AS 1 names only three fundamental assumptions: going concern, consistency and accrual.' },
        ]
      : [
          ...ASSUMPTIONS.map((a, k): Wrong => ({
            text: a,
            mistake: 'Took a fundamental assumption for a consideration in selecting policies.',
            why: `${a} is a fundamental accounting assumption under AS 1; the considerations in selecting policies are prudence, substance over form and materiality.`,
            ...(k === 0 ? { key: true as const } : {}),
          })),
        ];
    const { options, answer, errors } = pickMcq(rng, correct, pool);
    const ask = askAssumption
      ? `${name} is preparing its financial statements. Which of the following is one of the fundamental accounting assumptions under AS 1?`
      : `${name} is choosing its accounting policies. Which of the following is one of the major considerations that AS 1 names for selecting them?`;
    return {
      prompt: rich(ask),
      conventions: [],
      hints: ['AS 1 names three fundamental assumptions and three major considerations in selecting policies.', 'Assumptions: going concern, consistency, accrual. Considerations: prudence, substance over form, materiality.'],
      working: [{ title: 'Match the list', text: askAssumption ? `${correct} is one of going concern, consistency and accrual.` : `${correct} is one of prudence, substance over form and materiality.` }],
      explanation: askAssumption
        ? `${correct} is a fundamental accounting assumption. If the fundamental assumptions are followed, no disclosure is needed; if one is not followed, that fact is disclosed.`
        : `${correct} is one of the major considerations in selecting accounting policies under AS 1.`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const assumption = /fundamental accounting assumptions/.test(q.prompt.text);
    const list = assumption ? /^(Going concern|Consistency|Accrual)$/ : /^(Prudence|Substance over form|Materiality)$/;
    return q.options.length === 4 && q.options.every((o) => list.test(o.text) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- mcq: when a policy may change (c5)

const VALID_REASONS = [
  'The change is required by a statute',
  'The change is needed to comply with an Accounting Standard',
  'The change will give a more appropriate presentation of the financial statements',
] as const;

const INVALID_REASONS: Wrong[] = [
  { text: 'The change will show a higher profit this year', mistake: 'Thought a policy may be changed to improve the results.', why: 'AS 5 allows a change only when a statute or an Accounting Standard requires it, or when it gives a more appropriate presentation; a better profit is not a reason.', key: true },
  { text: 'The change will reduce the tax payable this year', mistake: 'Thought a policy may be changed to save tax.', why: 'Saving tax is not one of the reasons AS 5 accepts for changing a policy.' },
  { text: 'A competing firm uses the other policy', mistake: 'Thought copying a competitor justifies a change.', why: 'What another firm does is not a reason AS 5 accepts; consistency within the firm matters more.' },
  { text: 'The new accountant is more familiar with the other method', mistake: 'Thought convenience justifies a change.', why: 'A change for convenience would break consistency without a reason AS 5 accepts.' },
];

export const mcqPolicyChangeTemplate: Template<McqQuestion> = {
  ...meta('A02.mcq-policy-change-reason', 'c5', 'medium', 'mcq', 1),
  generate(rng): McqBody {
    const name = firm(rng);
    const correct = rng.pick(VALID_REASONS);
    const { options, answer, errors } = pickMcq(rng, correct, INVALID_REASONS);
    return {
      prompt: rich(`${name} wants to change the cost formula it uses for its inventory. Under AS 5, which of the following is an acceptable reason for changing an accounting policy?`),
      conventions: [],
      hints: ['Consistency is the rule; AS 5 allows a change only for a few reasons.', 'The reasons are a statute, an Accounting Standard, or a more appropriate presentation.'],
      working: [{ title: 'Check against AS 5', text: `${correct}: this is one of the three reasons AS 5 accepts.` }],
      explanation: 'A policy is changed only if a statute or an Accounting Standard requires it, or if the change gives a more appropriate presentation. A material effect of the change is disclosed and, where it can be found, quantified.',
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const valid = (t: string) => /required by a statute|comply with an Accounting Standard|more appropriate presentation/.test(t);
    return q.options.length === 4 && q.options.every((o) => valid(o.text) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- tf: accounting policies (c5)

const policyItems = [
  tf(
    true,
    () => 'Accounting policies are the specific accounting principles, and the methods of applying them, that an enterprise adopts in preparing and presenting its financial statements.',
    'That is how AS 1 describes accounting policies: the principles chosen and the methods of applying them.',
    'Thought accounting policies are the same as accounting standards.',
    'Standards set the rules; policies are the particular choices an enterprise makes within them.',
  ),
  tf(
    true,
    (n) => `If ${n} follows the fundamental accounting assumptions, it need not disclose them; if it does not follow one of them, it must disclose that fact.`,
    'AS 1 treats going concern, consistency and accrual as followed unless stated otherwise, so only a departure is disclosed.',
    'Thought the fundamental assumptions must always be disclosed.',
    'Readers assume the fundamental assumptions are followed; only a departure needs to be told.',
  ),
  tf(
    false,
    (n) => `${n} need not disclose its significant accounting policies as long as it follows them consistently.`,
    'AS 1 requires all significant accounting policies to be disclosed, normally in one place, whether or not they have changed.',
    'Thought consistency removes the need to disclose policies.',
    'Readers need the policies to understand the figures, even when they never change.',
  ),
  tf(
    false,
    (n) => `If ${n} discloses the accounting policy it followed, a wrong treatment of an item in its accounts becomes acceptable.`,
    'AS 1 states that disclosure does not remedy a wrong or inappropriate treatment of an item.',
    'Thought disclosure can cure a wrong treatment.',
    'A wrong treatment stays wrong; disclosure only explains what was done.',
  ),
  tf(
    true,
    (n) => `When ${n} adopts a policy for events that differ in substance from those that occurred before, this is not a change in accounting policy.`,
    'AS 5 does not treat a policy adopted for new or different events as a change in accounting policy.',
    'Thought every new policy is a change of policy.',
    'A change of policy means treating the same kind of event differently; a new kind of event simply needs a policy.',
  ),
  tf(
    false,
    () => 'There is only one acceptable accounting policy for each item, so all businesses treat every item in the same way.',
    'For many items more than one policy is acceptable, such as FIFO or weighted average cost for inventory, which is why policies must be disclosed.',
    'Thought the standards leave no choice of policy.',
    'Choices remain within the standards, so a reader needs to know which one was used.',
  ),
];

const judgePolicy = byRules<boolean>([
  [/Accounting policies are the specific accounting principles/, true],
  [/need not disclose them; if it does not follow one of them, it must disclose/, true],
  [/need not disclose its significant accounting policies/, false],
  [/a wrong treatment of an item in its accounts becomes acceptable/, false],
  [/events that differ in substance .* is not a change in accounting policy/, true],
  [/There is only one acceptable accounting policy/, false],
]);

export const tfPolicyTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A02.tf-accounting-policy',
  conceptId: 'c5',
  difficulty: 'easy',
  items: policyItems,
  hints: ['AS 1 deals with disclosing policies; AS 5 with changing them.', 'Disclosure explains what was done; it cannot make a wrong treatment right.'],
  judge: judgePolicy,
});

// ---------------------------------------------------------------- measurement bases (c6)

type Basis = 'historical' | 'current' | 'realisable' | 'present';

const BASIS_LABEL: Record<Basis, string> = {
  historical: 'Historical cost',
  current: 'Current cost',
  realisable: 'Realisable (settlement) value',
  present: 'Present value',
};

const BASIS_DEF: Record<Basis, string> = {
  historical: 'uses the amount paid or received when the item was acquired or the obligation taken on.',
  current: 'uses the amount that would have to be paid today to acquire the same or an equivalent asset, or to settle the liability.',
  realisable: 'uses the amount the asset would fetch if sold today in an orderly way, or the undiscounted amount expected to settle the liability.',
  present: 'discounts the future net cash flows the item is expected to bring in or take out.',
};

const DESCRIPTIONS: [Basis, string][] = [
  ['historical', 'An asset is recorded at the amount of cash paid, or the fair value of what was given for it, at the time it was acquired.'],
  ['historical', 'A liability is recorded at the amount received in exchange for taking on the obligation.'],
  ['current', 'An asset is carried at the amount that would have to be paid if the same or an equivalent asset were acquired today.'],
  ['current', 'A liability is carried at the undiscounted amount of cash that would be needed to settle it today.'],
  ['realisable', 'An asset is carried at the amount that could be obtained today by selling it in an orderly disposal.'],
  ['realisable', 'A liability is carried at the undiscounted amount expected to be paid to settle it in the normal course of business.'],
  ['present', 'An asset is carried at the discounted value of the future net cash inflows it is expected to generate in the normal course of business.'],
  ['present', 'A liability is carried at the discounted value of the future net cash outflows expected to settle it in the normal course of business.'],
];

/** The confusion most likely for each correct basis. */
const KEY_CONFUSION: Record<Basis, Basis> = { historical: 'current', current: 'realisable', realisable: 'current', present: 'realisable' };

const MISTAKE: Record<Basis, string> = {
  historical: 'Took a current or future amount for the amount at acquisition.',
  current: 'Mixed up the cost of buying today with another amount.',
  realisable: 'Mixed up the amount from selling today with another amount.',
  present: 'Treated an undiscounted amount as a discounted one.',
};

function basisPool(correct: Basis, text: (b: Basis) => string, mode: 'describe' | 'figure' = 'describe'): Wrong[] {
  return (Object.keys(BASIS_LABEL) as Basis[])
    .filter((b) => b !== correct)
    .map((b) => ({
      text: text(b),
      mistake:
        mode === 'describe'
          ? `Chose ${BASIS_LABEL[b].toLowerCase()}: ${lower(MISTAKE[b])}`
          : `Took the ${BASIS_LABEL[b].toLowerCase()} figure instead of the ${BASIS_LABEL[correct].toLowerCase()} figure.`,
      why: `${BASIS_LABEL[b]} ${BASIS_DEF[b]} ${mode === 'describe' ? 'The description fits' : 'The basis asked for is'} ${BASIS_LABEL[correct].toLowerCase()}, which ${BASIS_DEF[correct]}`,
      ...(b === KEY_CONFUSION[correct] ? { key: true as const } : {}),
    }));
}

/** Basis read from a description by its own key phrases. */
const judgeBasis = byRules<Basis>([
  [/the discounted value of the future/, 'present'],
  [/at the time it was acquired|received in exchange/, 'historical'],
  [/acquired today|needed to settle it today/, 'current'],
  [/selling it in an orderly disposal|expected to be paid to settle it in the normal course/, 'realisable'],
]);

export const mcqIdentifyBasisTemplate: Template<McqQuestion> = {
  ...meta('A02.mcq-identify-basis', 'c6', 'easy', 'mcq', 1),
  generate(rng): McqBody {
    const [basis, description] = rng.pick(DESCRIPTIONS);
    const { options, answer, errors } = pickMcq(rng, BASIS_LABEL[basis], basisPool(basis, (b) => BASIS_LABEL[b]));
    return {
      prompt: rich(`Which measurement basis is described below?\n\n${description}`),
      conventions: [],
      hints: ['Is the amount from the past, today, or the future?', 'Buying today is current cost; selling today is realisable value; discounting future cash is present value.'],
      working: [{ title: 'Read the description', text: `${BASIS_LABEL[basis]} ${BASIS_DEF[basis]}` }],
      explanation: `This is ${BASIS_LABEL[basis].toLowerCase()}, which ${BASIS_DEF[basis]}`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const b = judgeBasis(q.prompt.text);
    return b !== undefined && answerText(q) === BASIS_LABEL[b];
  },
};

const ROW_LABEL: Record<Basis, string> = {
  historical: 'Price paid when it was bought',
  current: 'Price to buy the same machine today',
  realisable: 'Amount it would fetch if sold today in an orderly sale',
  present: 'Discounted value of the net cash it will generate',
};

export const mcqValueUnderBasisTemplate: Template<McqQuestion> = {
  ...meta('A02.mcq-value-under-basis', 'c6', 'medium', 'mcq', 2),
  generate(rng): McqBody | null {
    const name = firm(rng);
    const y = rng.int(2022, 2025);
    const amounts: Record<Basis, number> = {
      historical: rng.step(300000, 900000, 10000),
      current: rng.step(300000, 1200000, 10000),
      realisable: rng.step(150000, 700000, 10000),
      present: rng.step(200000, 1000000, 10000),
    };
    if (new Set(Object.values(amounts)).size !== 4) return null;
    const basis = rng.pick<Basis>(['historical', 'current', 'realisable', 'present']);
    const order = rng.shuffle<Basis>(['historical', 'current', 'realisable', 'present']);
    const { options, answer, errors } = pickMcq(rng, rupees(amounts[basis]), basisPool(basis, (b) => rupees(amounts[b]), 'figure'));
    return {
      prompt: rich(`${name} holds a machine on ${yearEnd(y)}. The figures below relate to it. At what amount is the machine shown if the ${BASIS_LABEL[basis].toLowerCase()} basis is used?`, [
        table(['Figure', 'Amount'], order.map((b) => [ROW_LABEL[b], rupees(amounts[b])])),
      ]),
      conventions: ['Ignore depreciation; the question is only about the measurement basis.'],
      hints: ['Match the basis to the figure that describes it.', 'Buying today is current cost; selling today is realisable value; discounting future cash is present value.'],
      working: [{ title: 'Pick the figure', text: `${BASIS_LABEL[basis]} ${BASIS_DEF[basis]} The matching figure is ${lower(ROW_LABEL[basis])}: ${rupees(amounts[basis])}.` }],
      explanation: `On the ${BASIS_LABEL[basis].toLowerCase()} basis the machine is shown at ${rupees(amounts[basis])}.`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const m = /if the (.+) basis is used/.exec(q.prompt.text);
    const asked = m?.[1] ?? '';
    const pattern = /historical/.test(asked) ? /when it was bought/ : /current/.test(asked) ? /buy the same/ : /realisable/.test(asked) ? /fetch if sold/ : /present/.test(asked) ? /Discounted value/ : null;
    const row = pattern ? (q.prompt.tables?.[0]?.rows ?? []).find((r) => pattern.test(r[0] ?? '')) : undefined;
    return row !== undefined && near(readAmount(answerText(q)), readAmount(row[1]));
  },
};

export const numPresentValueTemplate: Template<NumericQuestion> = {
  ...meta('A02.num-present-value', 'c6', 'complex', 'numeric', 2),
  generate(rng): NumericBody | null {
    const name = firm(rng);
    const y = rng.int(2022, 2025);
    const rate = rng.pick([8, 10, 12]);
    const flows = [0, 1, 2].map(() => rng.step(50000, 300000, 10000));
    const f = 1 + rate / 100;
    const pv = flows.reduce((s, c, t) => s + c / f ** (t + 1), 0);
    const frac = pv - Math.floor(pv);
    if (Math.abs(frac - 0.5) < 0.02) return null; // rounding too close to call
    const answer = Math.round(pv);
    const undiscounted = flows.reduce((s, c) => s + c, 0);
    const startOfYear = flows.reduce((s, c, t) => s + c / f ** t, 0);
    const simple = flows.reduce((s, c, t) => s + c / (1 + (rate * (t + 1)) / 100), 0);
    const allAtEnd = undiscounted / f ** 3;
    const factors = [1, 2, 3].map((t) => roundTo(1 / f ** t, 4));
    return numericBody({
      prompt: rich(`${name} measures a machine on the present value basis at ${yearEnd(y)}. The machine is expected to generate the net cash inflows below, each received at the end of the year shown. Find its present value.`, [
        table(['Year', 'Net cash inflow'], flows.map((c, t) => [`Year ${t + 1}`, rupees(c)])),
      ]),
      conventions: [`Discount at ${rate}% a year, compounded annually.`, 'Round the present value to the nearest rupee.', FY_END],
      hints: [`Divide each inflow by 1.${String(rate).padStart(2, '0')} raised to the number of years until it is received.`, 'Add the three discounted amounts.'],
      working: [
        ...flows.map((c, t) => ({ title: `Year ${t + 1}`, text: `${rupees(c)} ÷ 1.${String(rate).padStart(2, '0')}^${t + 1} is about ${rupees(c / f ** (t + 1))} (factor about ${factors[t]})` })),
        { title: 'Total', text: `Present value = ${rupees(answer)}, to the nearest rupee.` },
      ],
      explanation: `Present value discounts each future inflow back to today at ${rate}% and adds them: ${rupees(answer)}.`,
      answer,
      errors: [
        err(undiscounted, 'Added the inflows without discounting.', 'The present value basis discounts future cash to today; an undiscounted total ignores when the money arrives.', true),
        err(startOfYear, 'Discounted each inflow one year too few.', 'An inflow at the end of Year 1 is a full year away, so it is divided by the factor once, not left as it is.'),
        err(simple, 'Used simple instead of compound discounting.', 'The rate is compounded annually, so the factor for year n is the yearly factor raised to the power n.'),
        err(allAtEnd, 'Discounted every inflow for three years.', 'Each inflow is discounted only for the years until it is received.'),
      ],
    });
  },
  verify(q) {
    const rate = Number(/Discount at (\d+)%/.exec(q.conventions.join(' '))?.[1]);
    const flows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    if (!rate || flows.length !== 3) return false;
    // A different route: fold the flows back from the last year.
    const f = 1 + rate / 100;
    const pv = flows.reduceRight((acc, c) => (acc + c) / f, 0);
    return Math.abs(q.answer - pv) <= 0.5;
  },
};

// ---------------------------------------------------------------- tf: measurement bases (c6)

const measurementItems = [
  tf(
    true,
    (n) => `Under the historical cost basis, an asset of ${n} is recorded at the amount paid for it when it was acquired.`,
    'Historical cost records an asset at the cash paid, or the fair value of what was given, at the time of acquisition.',
    'Thought historical cost is updated to today’s prices.',
    'Historical cost looks back to the acquisition; today’s buying price is current cost.',
  ),
  tf(
    false,
    (n) => `Under the current cost basis, an asset of ${n} is carried at the amount it would fetch if sold today.`,
    'Current cost is the amount needed to buy the same or an equivalent asset today; the amount it would fetch on sale is realisable value.',
    'Mixed up current cost with realisable value.',
    'Current cost looks at buying today; realisable value looks at selling today.',
  ),
  tf(
    true,
    (n) => `Under the present value basis, a liability of ${n} is carried at the discounted value of the future net cash outflows expected to settle it.`,
    'Present value discounts the future cash flows of an item back to today.',
    'Thought present value means the undiscounted amount payable.',
    'The undiscounted amount is the settlement value; present value discounts it.',
  ),
  tf(
    false,
    (n) => `The realisable value of an asset of ${n} means the discounted value of the cash it will generate in future.`,
    'Realisable value is the amount the asset would fetch if sold today in an orderly way; discounting future cash gives present value.',
    'Mixed up realisable value with present value.',
    'Realisable value is a selling price today, not a discounted future amount.',
  ),
  tf(
    true,
    () => 'Historical cost is the measurement basis most commonly used in financial statements, usually combined with other bases, as when inventory is carried at the lower of cost and net realisable value.',
    'Historical cost is the basis most often adopted, and other bases are combined with it where a standard requires.',
    'Thought only one basis can be used in a set of financial statements.',
    'Financial statements often combine bases, with historical cost as the main one.',
  ),
  tf(
    false,
    (n) => `Under the historical cost basis, a liability of ${n} is recorded at the amount that would be needed to settle it today.`,
    'Under historical cost a liability is recorded at the amount received in exchange for the obligation; the amount needed to settle it today is current cost.',
    'Mixed up historical cost with current cost for a liability.',
    'Historical cost looks back to when the obligation was taken on.',
  ),
];

const judgeMeasurement = byRules<boolean>([
  [/historical cost basis, an asset .* paid for it when it was acquired/, true],
  [/current cost basis, an asset .* would fetch if sold today/, false],
  [/present value basis, a liability .* discounted value/, true],
  [/realisable value of an asset .* means the discounted value/, false],
  [/Historical cost is the measurement basis most commonly used/, true],
  [/historical cost basis, a liability .* needed to settle it today/, false],
]);

export const tfMeasurementTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A02.tf-measurement-bases',
  conceptId: 'c6',
  difficulty: 'medium',
  items: measurementItems,
  hints: ['Past amount: historical cost. Buying today: current cost. Selling today: realisable value. Discounted future cash: present value.'],
  judge: judgeMeasurement,
});

// ---------------------------------------------------------------- mcq: policy, estimate, prior period or extraordinary (c7)

type ChangeKind = 'estimate' | 'policy' | 'prior' | 'extraordinary';

const CHANGE_LABEL: Record<ChangeKind, string> = {
  estimate: 'A change in an accounting estimate',
  policy: 'A change in an accounting policy',
  prior: 'A prior period item',
  extraordinary: 'An extraordinary item',
};

const CHANGE_DEF: Record<ChangeKind, string> = {
  estimate: 'a revision of a judgement, such as a useful life, a provision rate or the depreciation method (which AS 10 treats as an estimate), made because circumstances changed or new information arrived',
  policy: 'a change in the accounting principles adopted, or the method of applying them, such as the cost formula for inventory',
  prior: 'income or expense that arises in the current period because of an error or omission in an earlier period’s financial statements',
  extraordinary: 'income or expense from an event clearly distinct from the ordinary activities of the business and not expected to recur often',
};

const SCENARIOS: [ChangeKind, string][] = [
  ['estimate', 'revises the useful life of its delivery vans from 8 years to 6 years because they are now used more heavily'],
  ['estimate', 'changes the depreciation method of its machinery from written-down value to straight-line because the pattern in which it uses up the machines has changed'],
  ['estimate', 'raises its provision for doubtful debts from 2% to 4% of debtors after several customers began paying late'],
  ['estimate', 'lowers the expected residual value of its trucks after a fall in second-hand prices'],
  ['estimate', 'raises its provision for warranty claims from 1% to 1.5% of sales after a rise in claims'],
  ['policy', 'changes the cost formula for its inventory from FIFO to weighted average cost, because this gives a more appropriate presentation'],
  ['policy', 'changes the cost formula for its spare parts from weighted average cost to FIFO, because this gives a more appropriate presentation'],
  ['prior', 'finds that sales invoices of the previous year were left out of that year’s accounts by mistake'],
  ['extraordinary', 'loses a warehouse and its contents in an earthquake'],
];

const KEY_CHANGE: Record<ChangeKind, ChangeKind> = { estimate: 'policy', policy: 'estimate', prior: 'estimate', extraordinary: 'prior' };

export const mcqPolicyOrEstimateTemplate: Template<McqQuestion> = {
  ...meta('A02.mcq-policy-or-estimate', 'c7', 'medium', 'mcq', 2),
  generate(rng): McqBody {
    const name = firm(rng);
    // Estimates and policies are the heart of the concept; the other two appear now and then.
    const kind = rng.pick<ChangeKind>(['estimate', 'estimate', 'estimate', 'policy', 'policy', 'prior', 'extraordinary']);
    const scenario = rng.pick(SCENARIOS.filter(([k]) => k === kind))[1];
    const pool: Wrong[] = (Object.keys(CHANGE_LABEL) as ChangeKind[])
      .filter((k) => k !== kind)
      .map((k) => ({
        text: CHANGE_LABEL[k],
        mistake: `Classified it as ${lower(CHANGE_LABEL[k])}.`,
        why: `${CHANGE_LABEL[k]} is ${CHANGE_DEF[k]}. This is ${lower(CHANGE_LABEL[kind])}: ${CHANGE_DEF[kind]}.`,
        ...(k === KEY_CHANGE[kind] ? { key: true as const } : {}),
      }));
    const { options, answer, errors } = pickMcq(rng, CHANGE_LABEL[kind], pool);
    const treatment: Record<ChangeKind, string> = {
      estimate: 'Its effect is included in the profit or loss of the period of the change, and of later periods if they are affected; earlier years are not restated.',
      policy: 'It is allowed only for a reason AS 5 accepts, and a material effect is disclosed and quantified where possible.',
      prior: 'It is shown separately in the current Profit and Loss Account so that its effect on the current profit can be seen.',
      extraordinary: 'It is disclosed separately in the Profit and Loss Account, so that its effect on the profit can be seen.',
    };
    return {
      prompt: rich(`During the year, ${name} ${scenario}. Under the current Accounting Standards, how is this classified?`),
      conventions: [],
      hints: ['Is a judgement being revised (a useful life, a rate, or the depreciation method under AS 10), or is an accounting policy such as the inventory cost formula changing?', 'An error in an earlier year, or an event outside ordinary activities, is something else again.'],
      working: [{ title: 'Classify', text: `${CHANGE_LABEL[kind]}: ${CHANGE_DEF[kind]}.` }],
      explanation: `${CHANGE_LABEL[kind]}. ${treatment[kind]}`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const judge = byRules<ChangeKind>([
      [/useful life|depreciation method|doubtful debts|residual value|warranty claims/, 'estimate'],
      [/cost formula/, 'policy'],
      [/left out of that year’s accounts by mistake/, 'prior'],
      [/earthquake/, 'extraordinary'],
    ]);
    const k = judge(q.prompt.text);
    return k !== undefined && answerText(q) === CHANGE_LABEL[k];
  },
};

// ---------------------------------------------------------------- tf: changes in estimates (c7)

const estimateItems = [
  tf(
    true,
    (n) => `The effect of a change in an accounting estimate by ${n} is included in the profit or loss of the period of the change, and of later periods if they are affected too.`,
    'A change in estimate is applied prospectively: its effect falls in the period of the change and in any later periods it affects.',
    'Thought a change in estimate is applied to earlier years.',
    'New information changes the figures from now on; earlier estimates were made in good faith.',
  ),
  tf(
    false,
    (n) => `When ${n} revises the useful life of a machine, it must restate the depreciation charged in earlier years.`,
    'A revised useful life is a change in estimate, so it is applied from the period of the change; earlier years are not restated.',
    'Applied a change in estimate retrospectively.',
    'The earlier charges were right on the information then available.',
  ),
  tf(
    false,
    (n) => `A revision of an accounting estimate by ${n} is a prior period item.`,
    'A prior period item comes from an error or omission in earlier financial statements; revising an estimate on new information is not an error.',
    'Confused a revision of an estimate with the correction of an error.',
    'Estimates are expected to change as information changes; that does not make the earlier estimate an error.',
  ),
  tf(
    true,
    (n) => `Under AS 10, a change in the depreciation method of ${n} is treated as a change in an accounting estimate.`,
    'AS 10 treats the depreciation method as an estimate of how the benefits of an asset are used up, so changing it is a change in estimate.',
    'Thought a change of depreciation method is a change in policy.',
    'AS 10 settles this: the method reflects an expected pattern of use, which is an estimate.',
  ),
  tf(
    false,
    (n) => `Because estimates involve judgement, the use of estimates by ${n} makes its financial statements unreliable.`,
    'Reasonable estimates are an essential part of preparing financial statements and do not undermine their reliability.',
    'Thought estimates make the accounts unreliable.',
    'Many figures, such as useful lives and provisions, cannot be known exactly and must be estimated.',
  ),
  tf(
    true,
    () => 'An estimate such as the useful life of an asset or the rate of a provision is revised when the circumstances it was based on change or new information becomes available.',
    'Estimates rest on the information available at the time, so they are revised when that information changes.',
    'Thought an estimate, once made, cannot be revised.',
    'Keeping an estimate that new information has overtaken would misstate the accounts.',
  ),
];

const judgeEstimate = byRules<boolean>([
  [/is included in the profit or loss of the period of the change/, true],
  [/must restate the depreciation charged in earlier years/, false],
  [/revision of an accounting estimate .* is a prior period item/, false],
  [/change in the depreciation method .* is treated as a change in an accounting estimate/, true],
  [/makes its financial statements unreliable/, false],
  [/is revised when the circumstances it was based on change/, true],
]);

export const tfEstimateTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A02.tf-change-in-estimate',
  conceptId: 'c7',
  difficulty: 'medium',
  items: estimateItems,
  hints: ['A change in estimate is applied from the period of the change onwards.', 'Revising an estimate is not correcting an error.'],
  judge: judgeEstimate,
});

// ---------------------------------------------------------------- numeric: effect of a revised useful life (c7)

export const numEstimateEffectTemplate: Template<NumericQuestion> = {
  ...meta('A02.num-revised-life-effect', 'c7', 'complex', 'numeric', 2),
  generate(rng): NumericBody | null {
    const name = firm(rng);
    const y = rng.int(2016, 2020);
    const life = rng.pick([8, 10, 12]);
    const used = rng.int(2, 4);
    const remaining = rng.int(2, life - used - 1);
    const cost = life * remaining * rng.int(5, 40) * 1000;
    const old = cost / life;
    const book = cost - used * old;
    const revised = book / remaining;
    const answer = revised - old;
    const retro = ((used + 1) * cost) / (used + remaining) - used * old - old;
    const totalLife = cost / (used + remaining) - old;
    if (answer <= 0) return null;
    const change = `1 April ${y + used}`;
    const yearOfChange = yearEnd(y + used);
    return numericBody({
      prompt: rich(
        `${name} bought a machine for ${rupees(cost)} on 1 April ${y} and has depreciated it on the straight-line method over an estimated useful life of ${life} years, with no residual value. On ${change}, after ${used} full years of depreciation, it estimates that the machine has only ${remaining} years of useful life left. By how much does this revision reduce the profit for the year ended ${yearOfChange}, compared with keeping the old estimate?`,
      ),
      conventions: ['The change in estimate is applied prospectively, from the year of the change.', 'No residual value is expected.', FY_END, WHOLE_RUPEES],
      hints: ['Find the book value on the date of the change.', 'Spread that book value over the remaining life, then compare with the old yearly charge.'],
      working: [
        { title: 'Old yearly charge', text: `${rupees(cost)} ÷ ${life} = ${rupees(old)}.` },
        { title: 'Book value on the date of change', text: `${rupees(cost)} − ${used} × ${rupees(old)} = ${rupees(book)}.` },
        { title: 'New yearly charge', text: `${rupees(book)} ÷ ${remaining} = ${rupees(revised)}.` },
        { title: 'Reduction in profit', text: `${rupees(revised)} − ${rupees(old)} = ${rupees(answer)}.` },
      ],
      explanation: `Applied prospectively, the book value is spread over the remaining life. The charge rises from ${rupees(old)} to ${rupees(revised)}, so profit falls by ${rupees(answer)}.`,
      answer,
      errors: [
        err(revised, 'Gave the new yearly charge instead of the change in profit.', 'The question asks how much more is charged than under the old estimate.', true),
        err(retro, 'Caught up the earlier years in the year of change.', 'A change in estimate is not applied to earlier years; only the remaining book value is spread forward.'),
        err(totalLife, 'Spread the original cost over the revised total life.', 'Prospective application starts from the book value on the date of change and the remaining life.'),
      ],
    });
  },
  verify(q) {
    const [cost] = rupeesIn(q.prompt.text);
    const life = Number(/useful life of (\d+) years/.exec(q.prompt.text)?.[1]);
    const used = Number(/after (\d+) full years/.exec(q.prompt.text)?.[1]);
    const left = Number(/only (\d+) years of useful life left/.exec(q.prompt.text)?.[1]);
    if (cost === undefined || !life || !used || !left) return false;
    // A different route: the share of cost still unwritten, over the remaining years, less the old share.
    return near(q.answer, cost * ((life - used) / (life * left) - 1 / life));
  },
};

// ---------------------------------------------------------------- tf: Accounting Standards (c8)

const standardsItems = [
  tf(
    true,
    () => 'In India, the Accounting Standards Board of the Institute of Chartered Accountants of India formulates Accounting Standards, and for non-corporate entities they are issued by the Council of the Institute.',
    'The Accounting Standards Board formulates the standards, and the Council of the Institute issues them for non-corporate entities.',
    'Thought a government body formulates the standards.',
    'The drafting is done by the Institute’s Accounting Standards Board.',
  ),
  tf(
    true,
    () => 'For companies, Accounting Standards are notified by the Central Government in consultation with the National Financial Reporting Authority.',
    'Standards for companies get legal force when the Central Government notifies them, after considering the recommendations of the National Financial Reporting Authority.',
    'Thought the Institute alone makes standards binding on companies.',
    'For companies the standards apply through the Central Government’s notification.',
  ),
  tf(
    false,
    (n) => `Where an Accounting Standard conflicts with the law that governs ${n}, the standard prevails.`,
    'Accounting Standards cannot override the law: where the two conflict, the law prevails.',
    'Thought standards rank above the law.',
    'Standards are framed within the law that governs the entity.',
  ),
  tf(
    true,
    (n) => `By narrowing the alternative treatments available, Accounting Standards make the financial statements of ${n} easier to compare with those of other businesses.`,
    'Standards reduce the choices available, which brings uniformity and makes statements more comparable.',
    'Thought standards do not affect comparability.',
    'Fewer alternatives mean more businesses treat similar items in the same way.',
  ),
  tf(
    false,
    (n) => `Accounting Standards remove every choice of method, so ${n} and its competitors will always use identical methods.`,
    'Standards narrow the alternatives but some choices remain, such as FIFO or weighted average cost for inventory.',
    'Thought standards leave no choice at all.',
    'Where a standard allows more than one method, businesses may choose differently and disclose their choice.',
  ),
  tf(
    false,
    () => 'Accounting Standards are meant to be applied in full even to items that are not material.',
    'Accounting Standards are intended to apply only to items that are material.',
    'Ignored materiality.',
    'Applying every rule to trivial items would add cost without helping any reader.',
  ),
  tf(
    true,
    () => 'Accounting Standards deal with how items are recognised, measured, presented and disclosed in financial statements.',
    'Standards set rules for the recognition, measurement, presentation and disclosure of items.',
    'Thought standards deal only with disclosure.',
    'Standards also decide when an item is recorded and at what amount.',
  ),
];

const judgeStandards = byRules<boolean>([
  [/Accounting Standards Board of the Institute .* formulates/, true],
  [/notified by the Central Government in consultation with the National Financial Reporting Authority/, true],
  [/conflicts with the law .* the standard prevails/, false],
  [/narrowing the alternative treatments .* easier to compare/, true],
  [/remove every choice of method/, false],
  [/even to items that are not material/, false],
  [/recognised, measured, presented and disclosed/, true],
]);

export const tfStandardsTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A02.tf-accounting-standards',
  conceptId: 'c8',
  difficulty: 'easy',
  items: standardsItems,
  hints: ['Standards narrow choices; they do not remove them all.', 'Standards work within the law and apply to material items.'],
  judge: judgeStandards,
});

// ---------------------------------------------------------------- mcq: Accounting Standards (c8)

const PURPOSE = 'To reduce the alternative treatments available, so that financial statements are more uniform and comparable';
const PURPOSE_WRONG: Wrong[] = [
  { text: 'To remove every choice of accounting method', mistake: 'Thought standards leave no choice at all.', why: 'Standards narrow the alternatives, but some choices remain, such as FIFO or weighted average cost for inventory.', key: true },
  { text: 'To override the law that governs the entity where the two differ', mistake: 'Thought standards rank above the law.', why: 'Where a standard and the law conflict, the law prevails.' },
  { text: 'To apply the same rules to every item, however small', mistake: 'Ignored materiality.', why: 'Standards are intended to apply only to material items.' },
  { text: 'To guarantee that the accounts are free from fraud', mistake: 'Expected standards to guarantee honest accounts.', why: 'Standards set how items are recognised, measured, presented and disclosed; they cannot by themselves prevent fraud.' },
];

const FORMULATOR = 'The Accounting Standards Board of the Institute of Chartered Accountants of India';
const FORMULATOR_WRONG: Wrong[] = [
  { text: 'The National Financial Reporting Authority', mistake: 'Confused recommending standards for companies with formulating them.', why: 'The Authority recommends standards for companies to the Central Government; the drafts are formulated by the Institute’s Accounting Standards Board.', key: true },
  { text: 'The Central Government', mistake: 'Confused notifying standards for companies with formulating them.', why: 'The Central Government notifies standards for companies; it does not draft them.' },
  { text: 'The Reserve Bank of India', mistake: 'Took a financial regulator for the standard setter.', why: 'The Reserve Bank regulates banks and money; it does not formulate Accounting Standards.' },
  { text: 'The Securities and Exchange Board of India', mistake: 'Took the securities market regulator for the standard setter.', why: 'The Board regulates the securities market; it does not formulate Accounting Standards.' },
];

export const mcqStandardsTemplate: Template<McqQuestion> = {
  ...meta('A02.mcq-accounting-standards', 'c8', 'easy', 'mcq', 1),
  generate(rng): McqBody {
    const askPurpose = rng.bool();
    const correct = askPurpose ? PURPOSE : FORMULATOR;
    const { options, answer, errors } = pickMcq(rng, correct, askPurpose ? PURPOSE_WRONG : FORMULATOR_WRONG);
    return {
      prompt: rich(askPurpose ? 'What is the main purpose of Accounting Standards?' : 'Which body formulates Accounting Standards in India?'),
      conventions: [],
      hints: askPurpose
        ? ['Think about what changes when every business may choose its own treatment.', 'Standards work within the law and apply to material items.']
        : ['The body sits within the professional institute of chartered accountants.', 'Notifying standards for companies is a different step from drafting them.'],
      working: [{ title: 'Answer', text: `${correct}.` }],
      explanation: askPurpose
        ? 'Standards narrow the choices available, so similar items are treated alike and statements can be compared; some choices remain, and the law prevails over a standard.'
        : 'The Accounting Standards Board of the Institute formulates the standards. The Council of the Institute issues them for non-corporate entities; for companies the Central Government notifies them in consultation with the National Financial Reporting Authority.',
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const want = /main purpose/.test(q.prompt.text) ? /^To reduce the alternative treatments/ : /^The Accounting Standards Board/;
    return q.options.length === 4 && q.options.every((o) => want.test(o.text) === (o.id === q.answer));
  },
};

export const policyTemplates: Template[] = [
  mcqAssumptionTemplate,
  mcqPolicyChangeTemplate,
  tfPolicyTemplate,
  mcqIdentifyBasisTemplate,
  mcqValueUnderBasisTemplate,
  numPresentValueTemplate,
  tfMeasurementTemplate,
  mcqPolicyOrEstimateTemplate,
  tfEstimateTemplate,
  numEstimateEffectTemplate,
  tfStandardsTemplate,
  mcqStandardsTemplate,
] as Template[];
