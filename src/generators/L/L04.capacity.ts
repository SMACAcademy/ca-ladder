/**
 * L04 capacity templates: minors' agreements and necessaries (c1), unsound mind and persons
 * disqualified by law (c2). The necessaries questions compute the amount a supplier may recover:
 * the reasonable value of the necessaries only, never more than the property of the minor.
 */
import type { CommonError, McqQuestion, NumericQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ACT,
  MINOR_AGE,
  caseMcqTemplate,
  err,
  fill,
  longTemplate,
  mcqBody,
  mcqOk,
  meta,
  optionText,
  pickVars,
  tfTemplate,
  wrong,
  type Body,
  type McqCase,
  type Vars,
} from './L04.shared';

// ---------------------------------------------------------------- c1: the position of a minor

const MINOR_CASES: McqCase[] = [
  {
    facts: '{A}, aged 16, borrowed {Y} from {B} on a promissory note. On turning 18, {A} wrote to {B} confirming the debt and promising to repay it. {B} gave nothing new in return. {B} now sues {A} on the note.',
    correct: '{B} cannot recover: the loan agreement was void from the start, and a minor’s agreement cannot be ratified on attaining majority.',
    wrongs: [
      wrong('{B} can recover, because {A} ratified the agreement on attaining majority.', 'Treated a minor’s agreement as one that can be ratified.', 'A minor’s agreement is void from the start, and what is void cannot be ratified; the later letter gave {B} no new contract.', true),
      wrong('{B} can recover, because the agreement was voidable at the option of {A}, who chose to affirm it.', 'Called a minor’s agreement voidable.', 'A minor is not competent to contract under Section 11, so the agreement is void, not voidable.'),
      wrong('{B} can recover from the parents of {A}, who answer for the debts of their minor child.', 'Held the parents liable.', 'Parents are not liable on the agreement of their minor child merely because they are the parents.'),
    ],
    explain: 'A minor is not competent to contract (Section 11), so the loan agreement made by {A} at 16 was void from the start; a void agreement cannot be ratified on attaining majority, and {B} gave no fresh consideration for the later promise.',
  },
  {
    facts: '{A}, aged 17, obtained a loan of {Y} from {B}, a moneylender, by falsely stating in writing an age of 19. {A} spent the money and now refuses to repay it.',
    correct: '{B} cannot enforce the loan: the false statement of age does not make {A} liable on an agreement that is void.',
    wrongs: [
      wrong('{B} can recover the loan, because {A} cannot plead minority after lying about age.', 'Applied estoppel against a minor.', 'There is no estoppel against a minor; a minor who misstates age is still not bound by the agreement.', true),
      wrong('The agreement is voidable at the option of {B}, who was deceived by {A}.', 'Treated the lie as making a contract voidable.', 'Only a contract can be voidable; an agreement with a minor is void whatever the minor said.'),
      wrong('{B} can recover the loan from {A} personally once {A} turns 18.', 'Postponed the minor’s liability to majority.', 'Reaching majority does not create a liability on an agreement that was void from the start.'),
    ],
    explain: 'An agreement with a minor is void (Section 11) and there is no estoppel against a minor, so the false statement of age does not make {A} liable; the money has been spent, so nothing is left to restore.',
  },
  {
    facts: '{A}, aged 16, lent {Y} to {B}, an adult, and {B} signed a promissory note payable to {A}. When the note fell due, {B} refused to pay, arguing that {A} is a minor.',
    correct: '{A}, acting through a guardian, can recover: a minor may be a promisee and can enforce a promise made in the minor’s favour.',
    wrongs: [
      wrong('{B} need not pay, because an agreement with a minor is void for every party.', 'Thought a minor can never enforce a promise.', 'The rule protects the minor; a minor may be a promisee or beneficiary and enforce a promise made in the minor’s favour.', true),
      wrong('{B} need not pay until {A} turns 18 and ratifies the loan.', 'Required ratification at majority.', 'Nothing here needs ratifying: {A} is enforcing a promise made to {A}, not being held to one.'),
      wrong('{A} can recover only if the parents of {A} had agreed to the loan.', 'Made the minor’s claim depend on the parents.', 'The promise was made to {A}; the consent of the parents is not needed for {A} to enforce it.'),
    ],
    explain: 'The incapacity of a minor protects the minor; it does not stop a minor from being a promisee, so {A}, through a guardian, can enforce the note signed by {B}.',
  },
  {
    facts: '{A}, aged 17, is studying at {T} and has no one else to provide food and lodging. {B}, who runs a hostel, provided {A} with food and lodging for a year on credit, at a reasonable charge of {Y}. {A} owns some property, and the bill is unpaid.',
    correct: '{B} can recover a reasonable price for the food and lodging out of the property of {A}, but {A} is not personally liable.',
    wrongs: [
      wrong('{B} can sue {A} personally for the bill, as for any debt.', 'Made the minor personally liable for necessaries.', 'For necessaries the supplier is only reimbursed out of the property of the minor; the minor is not personally liable.', true),
      wrong('{B} recovers nothing, because every agreement with a minor is void.', 'Ignored the rule on necessaries.', 'Section 68 lets a supplier of necessaries be reimbursed out of the property of the minor.'),
      wrong('{B} can recover the bill from the parents of {A}, who answer for necessaries supplied to their minor child.', 'Held the parents liable.', 'Section 68 reimburses the supplier out of the property of the minor; it does not make the parents liable.'),
    ],
    explain: 'Food and lodging are necessaries for a student with no one else to provide them, so under Section 68 {B} is entitled to be reimbursed a reasonable price out of the property of {A}; {A} incurs no personal liability.',
  },
  {
    facts: '{A}, aged 17, agreed to sell a plot inherited by {A} to {B} for {X}. {A} later refused to complete the sale, and {B} asks the court to order specific performance.',
    correct: 'The court will not order performance: the agreement is void because {A} is a minor.',
    wrongs: [
      wrong('The court will order performance, because the price is fair.', 'Thought a fair price cures the lack of capacity.', 'A minor is not competent to contract, so the agreement is void whatever the price.', true),
      wrong('{B} can enforce the agreement once {A} turns 18.', 'Postponed the agreement to majority.', 'A void agreement does not become enforceable when the minor comes of age.'),
      wrong('The agreement is voidable at the option of {B}, so {B} may insist on it.', 'Called a minor’s agreement voidable.', 'An agreement with a minor is void, so neither party can enforce it.'),
    ],
    explain: 'A minor is not competent to contract (Section 11), so the agreement of {A} to sell the plot is void and the court cannot order it to be performed.',
  },
];

export const mcqMinorTemplate = caseMcqTemplate({
  id: 'L04.mcq-minor-position',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'What is the legal position?',
  cases: MINOR_CASES,
  hints: ['An agreement with a minor is void from the start (Section 11).', 'A minor cannot ratify it at majority and is not stopped by a lie about age, but may be a promisee, and necessaries are paid for out of the minor’s property.'],
  conventions: [ACT, MINOR_AGE],
});

export const tfMinorTemplate = tfTemplate({
  id: 'L04.tf-minor',
  conceptId: 'c1',
  difficulty: 'easy',
  conventions: [ACT, MINOR_AGE],
  hints: ['A minor’s agreement is void from the start, not voidable.', 'For necessaries, Section 68 looks to the property of the minor, not to the minor personally.'],
  items: [
    {
      statement: 'An agreement made by {A} at the age of 16 stays void even if {A} confirms it after turning 18.',
      answer: true,
      reason: 'A minor’s agreement is void from the start, and a void agreement cannot be ratified on attaining majority.',
      mistake: 'Thought a minor’s agreement can be ratified at majority.',
      why: 'An agreement that was void from the start has nothing that can be ratified.',
    },
    {
      statement: 'A supplier of necessaries to {A}, a minor, can be reimbursed out of the property of {A} but cannot hold {A} personally liable.',
      answer: true,
      reason: 'Section 68 entitles the supplier of necessaries to be reimbursed from the property of the minor; the minor incurs no personal liability.',
      mistake: 'Made the minor personally liable for necessaries.',
      why: 'The liability under Section 68 is a liability of the minor’s property only.',
    },
    {
      statement: 'A minor who obtains a loan by falsely claiming to be an adult is still not bound to repay it under the loan agreement.',
      answer: true,
      reason: 'There is no estoppel against a minor, so a false statement of age does not make the minor liable on a void agreement.',
      mistake: 'Applied estoppel against a minor.',
      why: 'The law protects minors even when they lie about their age.',
    },
    {
      statement: 'A minor can be a promisee, so a promise made to {A}, a minor, can be enforced in favour of {A}.',
      answer: true,
      reason: 'The incapacity of a minor protects the minor; a minor may be a promisee or beneficiary and enforce a promise made in the minor’s favour.',
      mistake: 'Thought a minor can never enforce a promise.',
      why: 'The rule stops a minor being bound, not a minor benefiting.',
    },
    {
      statement: 'An agreement made by a minor is voidable at the option of the minor.',
      answer: false,
      reason: 'Under Section 11 a minor is not competent to contract, so the agreement is void from the start, not voidable.',
      mistake: 'Treated minority like a defect of consent.',
      why: 'Lack of capacity makes an agreement void; only defects of consent make it voidable.',
    },
    {
      statement: 'If {A}, a minor, lies about age to get a loan from {B}, {A} is stopped from pleading minority and must repay.',
      answer: false,
      reason: 'There is no estoppel against a minor, so {A} may still plead minority and is not liable on the loan agreement.',
      mistake: 'Applied estoppel against a minor.',
      why: 'A lie about age does not turn a void agreement into a binding one.',
    },
    {
      statement: 'The parents of {A}, a minor, are personally liable for the price of necessaries supplied to {A}.',
      answer: false,
      reason: 'Section 68 reimburses the supplier out of the property of the minor; parents are not liable merely because they are the parents.',
      mistake: 'Held the parents liable for necessaries.',
      why: 'The claim for necessaries lies against the minor’s property only.',
    },
    {
      statement: 'A supplier of necessaries to a minor can recover whatever price was agreed with the minor.',
      answer: false,
      reason: 'The supplier is reimbursed only a reasonable price for the necessaries, out of the property of the minor, not the agreed price.',
      mistake: 'Allowed the agreed price for necessaries.',
      why: 'The claim rests on Section 68, not on the void agreement, so only a reasonable price is reimbursed.',
    },
  ],
});

// ---------------------------------------------------------------- c1: necessaries

interface Item {
  label: string;
  necessary: boolean;
  min: number;
  max: number;
}

export const ITEMS: Item[] = [
  { label: 'Textbooks prescribed for the course', necessary: true, min: 3000, max: 8000 },
  { label: 'Medicines prescribed by a doctor', necessary: true, min: 1500, max: 6000 },
  { label: 'Two sets of ordinary winter clothing', necessary: true, min: 2000, max: 6000 },
  { label: 'Hostel mess charges for three months', necessary: true, min: 9000, max: 18000 },
  { label: 'Spectacles prescribed by an eye doctor', necessary: true, min: 1500, max: 5000 },
  { label: 'A gold chain to wear at a festival', necessary: false, min: 25000, max: 60000 },
  { label: 'A gaming console', necessary: false, min: 20000, max: 45000 },
  { label: 'A designer wristwatch', necessary: false, min: 15000, max: 40000 },
  { label: 'A high-end music system', necessary: false, min: 20000, max: 50000 },
];

const NEC_HEAD = ['Item', 'Price charged', 'Reasonable value'];
const NECESSARIES_RULE = 'Necessaries are goods and services suited to the condition in life of the minor and to the actual needs of the minor at the time they are supplied.';

interface Row {
  item: Item;
  charged: number;
  reasonable: number;
}

/** Three necessaries and one luxury, at least one necessary priced above its reasonable value. */
function drawRows(rng: Rng): Row[] | null {
  const nec = rng.shuffle(ITEMS.filter((i) => i.necessary)).slice(0, 3);
  const lux = rng.pick(ITEMS.filter((i) => !i.necessary));
  const rows = rng.shuffle([...nec, lux]).map((item) => {
    const reasonable = rng.step(item.min, item.max, 500);
    return { item, reasonable, charged: reasonable + rng.step(0, 3000, 500) };
  });
  if (!rows.some((r) => r.item.necessary && r.charged > r.reasonable)) return null;
  return rows;
}

const necTable = (rows: Row[]) => table(NEC_HEAD, rows.map((r) => [r.item.label, formatRupees(r.charged), formatRupees(r.reasonable)]));

const amount = (s: string | undefined) => Number((/₹ ([\d,]+)/.exec(s ?? '')?.[1] ?? 'NaN').replace(/,/g, ''));

/** Rows read back from a printed table; null when an item is not in the bank or an amount is missing. */
function readRows(q: { prompt: { tables?: { head: string[]; rows: string[][] }[] } }): Row[] | null {
  const t = q.prompt.tables?.[0];
  if (t === undefined || t.head.join('|') !== NEC_HEAD.join('|')) return null;
  const rows: Row[] = [];
  for (const [label, charged, reasonable] of t.rows) {
    const item = ITEMS.find((i) => i.label === label);
    const c = amount(charged);
    const r = amount(reasonable);
    if (item === undefined || !Number.isFinite(c) || !Number.isFinite(r)) return null;
    rows.push({ item, charged: c, reasonable: r });
  }
  return rows;
}

const sum = (rows: Row[], f: (r: Row) => number) => rows.reduce((a, r) => a + f(r), 0);

/** The four figures a learner can reach: the right one and three slips. */
export function necessariesFigures(rows: Row[]) {
  const nec = rows.filter((r) => r.item.necessary);
  return {
    reasonableNec: sum(nec, (r) => r.reasonable),
    chargedNec: sum(nec, (r) => r.charged),
    reasonableAll: sum(rows, (r) => r.reasonable),
    chargedAll: sum(rows, (r) => r.charged),
  };
}

const NEC_FACTS = '{A}, aged 17, a student living alone in a hostel at {T}, has no income and no one else supplying the items below. {B}, a trader, supplied them to {A} on credit and has not been paid. {A} owns a fixed deposit of {X}, which is more than the whole bill.';
const NEC_ASK = 'How much can {B} recover out of the property of {A}?';

export const mcqNecessariesTemplate: Template<McqQuestion> = {
  ...meta('L04.mcq-necessaries-amount', 'c1', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const rows = drawRows(rng);
    if (rows === null) return null;
    const v = pickVars(rng);
    const f = necessariesFigures(rows);
    if (amount(v.X) <= f.chargedAll) return null;
    const lux = rows.find((r) => !r.item.necessary)?.item.label.toLowerCase() ?? '';
    return mcqBody(rng, {
      prompt: rich(`${fill(NEC_FACTS, v)}\n\n${fill(NEC_ASK, v)}`, [necTable(rows)]),
      conventions: [ACT, MINOR_AGE, NECESSARIES_RULE],
      hints: ['Strike out anything that is not a necessary for a student living away from home.', 'Section 68 reimburses a reasonable price, not the price charged.'],
      working: [{ title: 'Reasonable value of the necessaries', text: rows.filter((r) => r.item.necessary).map((r) => `${r.item.label}: ${formatRupees(r.reasonable)}`).join('; ') + `; total ${formatRupees(f.reasonableNec)}.` }],
      explanation: fill(`Under Section 68 {B} is reimbursed a reasonable price for necessaries out of the property of {A}: ${formatRupees(f.reasonableNec)}. ${lux.charAt(0).toUpperCase()}${lux.slice(1)} is not a necessary, and the price charged does not bind {A}.`, v),
      correct: formatRupees(f.reasonableNec),
      errors: [
        err(formatRupees(f.chargedNec), 'Allowed the price charged for the necessaries.', 'Section 68 reimburses a reasonable price for necessaries, not whatever price was charged.', true),
        err(formatRupees(f.reasonableAll), 'Treated a luxury as a necessary.', `${lux.charAt(0).toUpperCase()}${lux.slice(1)} is not suited to the actual needs of a student; only necessaries are reimbursed.`),
        err(formatRupees(f.chargedAll), 'Allowed the whole bill.', 'Only necessaries are reimbursed, and only at a reasonable price.'),
        err('Nothing', 'Treated every claim against a minor as lost.', 'Section 68 lets a supplier of necessaries be reimbursed out of the property of the minor.'),
      ],
    });
  },
  verify(q) {
    const rows = readRows(q);
    if (rows === null || rows.filter((r) => !r.item.necessary).length !== 1) return false;
    const f = necessariesFigures(rows);
    const key = q.errors.find((e) => e.key === true);
    return mcqOk(q, formatRupees(f.reasonableNec)) && key !== undefined && optionText(q, key.value) === formatRupees(f.chargedNec);
  },
};

const SET_ID = 'L04.set-necessaries-case';
const SET_VERSION = 2;
const SET_FACTS = '{A}, aged 17, a student living alone in a hostel at {T}, has no income and no one else supplying the items below. {B}, a trader, supplied them to {A} on credit and has not been paid. The only property of {A} is a savings account with a balance of {Y}.';

const NO_PROPERTY = {
  correct: 'Nothing, because the claim lies only against the property of {A}',
  wrongs: [
    wrong('The reasonable price of the necessaries, from {A} personally', 'Made the minor personally liable.', 'Section 68 gives a right to be reimbursed out of the property of the minor; with no property there is nothing to reimburse from.', true),
    wrong('The reasonable price of the necessaries, from the parents of {A}', 'Held the parents liable.', 'Section 68 does not make the parents of a minor liable for necessaries supplied to the minor.'),
    wrong('The reasonable price of the necessaries, once {A} turns 18', 'Postponed a personal liability to majority.', 'Reaching majority creates no personal liability for necessaries supplied during minority.'),
  ],
};

export const setNecessariesTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c1', 'set', 'complex', 7, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const rows = drawRows(rng);
    if (rows === null) return null;
    const f = necessariesFigures(rows);
    const savings = rng.bool(0.3) ? f.reasonableNec - rng.step(1000, Math.max(1000, f.reasonableNec - 3000), 500) : f.reasonableNec + rng.step(1000, 60000, 500);
    const v = { ...pickVars(rng), Y: formatRupees(savings) };
    const capped = savings < f.reasonableNec;
    const answer = Math.min(savings, f.reasonableNec);
    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: SET_ID, topicId: 'L04', conceptId: 'c1', difficulty: 'complex' as const, hints: [], working: [] };

    const tf: TfQuestion = {
      ...base,
      id: id(1),
      kind: 'tf',
      marks: 2,
      prompt: { text: fill('State whether the statement is true or false, and give a reason: {B} can sue {A} personally for the unpaid bill.', v) },
      conventions: [],
      explanation: fill('False. Under Section 68 a supplier of necessaries to a minor is reimbursed out of the property of the minor; {A} is not personally liable.', v),
      answer: false,
      reason: fill('Under Section 68 the supplier is only reimbursed out of the property of {A}; a minor incurs no personal liability, even for necessaries.', v),
      errors: [err(true, 'Made the minor personally liable.', 'A minor is not competent to contract, and Section 68 gives only a claim against the minor’s property.', true)],
    };

    const lux = rows.find((r) => !r.item.necessary);
    const nec = rows.filter((r) => r.item.necessary);
    if (lux === undefined) return null;
    const luxBody = mcqBody(rng, {
      prompt: { text: fill('Which item is not a necessary for {A}?', v) },
      conventions: [],
      hints: [],
      working: [],
      explanation: `${lux.item.label} is not suited to the actual needs of a student living away from home; the other items are.`,
      correct: lux.item.label,
      errors: nec.map((r, i) => err(r.item.label, 'Treated a necessary as a luxury.', `“${r.item.label}” meets an actual need of a student living away from home.`, i === 0 ? true : undefined)),
    });
    if (luxBody === null) return null;
    const luxQ: McqQuestion = { ...base, id: id(2), kind: 'mcq', marks: 1, ...luxBody };

    const numErrors: CommonError<number>[] = [];
    const push = (e: CommonError<number>) => {
      if (e.value > 0 && e.value !== answer && !numErrors.some((x) => x.value === e.value)) numErrors.push(e);
    };
    if (capped) {
      push(err(f.reasonableNec, 'Ignored the limit of the minor’s property.', 'The supplier is reimbursed only out of the property of the minor, so the claim cannot exceed the savings.', true));
      push(err(f.chargedNec, 'Allowed the price charged and ignored the limit of the property.', 'Only a reasonable price is reimbursed, and never more than the property of the minor.'));
      push(err(f.reasonableAll, 'Counted the luxury and ignored the limit of the property.', `${lux.item.label} is not a necessary, and the claim cannot exceed the property of the minor.`));
    } else {
      push(err(f.chargedNec, 'Allowed the price charged for the necessaries.', 'Section 68 reimburses a reasonable price for necessaries, not the price charged.', true));
      push(err(Math.min(savings, f.reasonableAll), 'Treated a luxury as a necessary.', `${lux.item.label} is not a necessary, so it is not reimbursed.`));
      push(err(Math.min(savings, f.chargedAll), 'Allowed the whole bill.', 'Only necessaries are reimbursed, and only at a reasonable price.'));
    }
    if (!numErrors.some((e) => e.key === true) || numErrors.length < 2) return null;
    const num: NumericQuestion = {
      ...base,
      id: id(3),
      kind: 'numeric',
      marks: 2,
      prompt: { text: fill('How much can {B} recover?', v) },
      conventions: ['Give the answer in whole rupees.', NECESSARIES_RULE],
      explanation: capped
        ? `The reasonable value of the necessaries is ${formatRupees(f.reasonableNec)}, but the claim lies only against the property of the minor, which is ${formatRupees(savings)}.`
        : `The reasonable value of the necessaries is ${formatRupees(f.reasonableNec)}, and the savings are enough to meet it.`,
      unit: 'rupees',
      answer,
      tolerance: 0,
      display: formatRupees(answer),
      errors: numErrors,
    };

    const npBody = mcqBody(rng, {
      prompt: { text: fill('Suppose instead that {A} had no property at all. What could {B} recover?', v) },
      conventions: [],
      hints: [],
      working: [],
      explanation: fill('Section 68 gives only a right to be reimbursed out of the property of {A}; with no property, nothing can be recovered.', v),
      correct: fill(NO_PROPERTY.correct, v),
      errors: NO_PROPERTY.wrongs.map((w) => err(fill(w.text, v), w.mistake, w.why, w.key)),
    });
    if (npBody === null) return null;
    const npQ: McqQuestion = { ...base, id: id(4), kind: 'mcq', marks: 2, ...npBody };

    return {
      prompt: rich(fill(SET_FACTS, v), [necTable(rows)]),
      conventions: [ACT, MINOR_AGE],
      hints: ['Section 68: a supplier of necessaries to a minor is reimbursed out of the property of the minor.', 'Only necessaries count, at a reasonable price, and never more than the property.'],
      working: [
        { title: 'Necessaries', text: nec.map((r) => `${r.item.label}: ${formatRupees(r.reasonable)}`).join('; ') + `; total ${formatRupees(f.reasonableNec)}.` },
        { title: 'Limit of the property', text: `The savings are ${formatRupees(savings)}, so ${formatRupees(answer)} can be recovered.` },
      ],
      explanation: 'A minor’s agreement is void, but Section 68 lets the supplier of necessaries be reimbursed a reasonable price out of the property of the minor; the minor is never personally liable.',
      items: [tf, luxQ, num, npQ],
    };
  },
  verify(q) {
    const rows = readRows(q);
    if (rows === null || rows.filter((r) => !r.item.necessary).length !== 1) return false;
    const savings = amount(/a balance of (₹ [\d,]+)\.$/.exec(q.prompt.text)?.[1]);
    if (!Number.isFinite(savings)) return false;
    const f = necessariesFigures(rows);
    const [tf, lux, num, np] = q.items;
    const luxLabel = rows.find((r) => !r.item.necessary)?.item.label ?? '';
    return (
      q.items.length === 4 &&
      tf?.kind === 'tf' &&
      tf.answer === false &&
      lux?.kind === 'mcq' &&
      mcqOk(lux, luxLabel) &&
      num?.kind === 'numeric' &&
      num.answer === Math.min(savings, f.reasonableNec) &&
      np?.kind === 'mcq' &&
      optionText(np, np.answer).startsWith('Nothing, because') &&
      q.items.reduce((a, x) => a + x.marks, 0) === q.marks
    );
  },
};

export const longMinorTemplate = longTemplate({
  id: 'L04.long-minor-agreement',
  version: 2,
  conceptId: 'c1',
  difficulty: 'complex',
  hints: ['Start from Section 11: who is competent to contract.', 'Then the special rules: no ratification, no estoppel, and Section 68 for necessaries.'],
  cases: [
    {
      facts: '{A}, aged 17, obtained a loan of {Y} from {B}, a moneylender, by stating in writing an age of 19. {A} spent the money on a holiday. {B} has now learnt the true age of {A} and sues for repayment.',
      ask: 'Can {B} recover the loan? Answer with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if {A} had not spent the money but still held all of it, untouched, in a separate bank account?',
      provision: [
        'Under Section 11 a person is competent to contract only if that person has attained majority, is of sound mind and is not disqualified by law; an agreement with a minor is void from the start.',
        'There is no estoppel against a minor: a minor who misstates age is still not bound by the agreement, though a court may order the minor to restore a benefit that can still be traced.',
      ],
      application: [
        '{A} was 17 when the loan was taken, so the loan agreement with {B} is void, and the false statement of age does not change this.',
        '{A} has spent the money on a holiday, so there is nothing traceable that a court could order {A} to restore.',
      ],
      conclusion: '{B} cannot recover the loan of {Y} from {A}.',
      variation: 'The loan agreement would still be void, but a minor who obtained money by misstating age may be ordered, on equitable grounds, to restore it while it can still be traced; this is restitution of the benefit, not enforcement of the agreement.',
      variationConclusion: '{B} still could not sue on the loan, but the court could order {A} to restore the {Y} still held in the account.',
    },
    {
      facts: '{A} borrowed {Y} from {B} at the age of 16 and signed a promissory note. Two years later, after turning 18, {A} wrote to {B} accepting the debt and promising to pay it. {B} gave nothing new for that promise. {A} has not paid, and {B} sues on the note.',
      ask: 'Decide the claim of {B}, with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if {A} had been 18 years and two months old when borrowing the money?',
      provision: [
        'Under Section 11 a minor is not competent to contract, so an agreement with a minor is void from the start.',
        'A void agreement cannot be ratified on attaining majority; a promise made after majority would bind only as a fresh contract supported by fresh consideration.',
      ],
      application: [
        '{A} borrowed the money at 16, so the loan agreement and the note were void from the start.',
        'The letter written after {A} turned 18 only tries to ratify the void agreement, and {B} gave no fresh consideration for it.',
      ],
      conclusion: 'The suit of {B} on the note fails, and {A} is not liable to repay {Y}.',
      variation: 'Having completed 18 years, {A} would have been a major and competent to contract under Section 11, so the loan and the note would have been valid from the start, with nothing needing ratification.',
      variationConclusion: '{B} would succeed and could recover {Y} from {A} on the note.',
    },
    {
      facts: '{A}, aged 17, an orphan living alone at {T}, was supplied with food and lodging by {B} for six months; the reasonable value of the supply is {Y}. {A} owns a house that is let out. {B} has not been paid and sues {A}.',
      ask: 'Advise {B}, with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if {A} owned no property at all?',
      provision: [
        'Under Section 68, a person who supplies a minor with necessaries suited to the condition in life of the minor is entitled to be reimbursed out of the property of the minor.',
        'The liability is only of the property of the minor: the minor is not personally liable, and only a reasonable price is recoverable.',
      ],
      application: [
        'Food and lodging for a minor living alone with no one else to provide them are necessaries suited to the needs of {A}.',
        '{A} owns a house, so there is property out of which {B} can be reimbursed.',
      ],
      conclusion: '{B} can recover the reasonable value of {Y} out of the property of {A}, but cannot obtain a personal decree against {A}.',
      variation: 'Section 68 gives only a right to be reimbursed out of the property of the minor; it creates no personal liability, now or after the minor comes of age.',
      variationConclusion: '{B} could recover nothing from {A}, either now or after {A} turns 18.',
    },
  ],
});

// ---------------------------------------------------------------- c2: soundness of mind

const SOUND_CASES: McqCase[] = [
  {
    facts: '{A} is a patient in a mental hospital at {T} and has lucid intervals. During one such interval, confirmed by the doctors, {A} agrees to sell a car to {B} for {X}.',
    correct: 'Yes: a person who is usually of unsound mind may contract while of sound mind.',
    wrongs: [
      wrong('No: a patient of a mental hospital can never make a valid contract.', 'Ignored lucid intervals.', 'Section 12 lets a person usually of unsound mind contract when of sound mind, as {A} was.', true),
      wrong('Yes, but the agreement is voidable at the option of {A}.', 'Treated the illness as a defect of consent.', 'In a lucid interval {A} is of sound mind, so the contract is fully valid.'),
      wrong('Only if a guardian of {A} signs the agreement as well.', 'Required a guardian’s signature.', 'A person of sound mind at the time of contracting needs no one else to join in.'),
    ],
    explain: 'Under Section 12 a person who is usually of unsound mind, but occasionally of sound mind, may make a contract when of sound mind; {A} contracted during a lucid interval.',
  },
  {
    facts: '{A}, a sane businessperson, signs an agreement to sell a shop to {B} for {X} while so drunk as to be unable to understand its terms or judge its effect on the interests of {A}.',
    correct: 'No: a person usually of sound mind cannot contract while of unsound mind, so the agreement is void.',
    wrongs: [
      wrong('Yes: {A} is usually of sound mind, so the agreement binds {A}.', 'Looked only at the usual state of mind.', 'Section 12 looks at the state of mind at the time of contracting; while so drunk {A} could not contract.', true),
      wrong('The agreement is voidable at the option of {A}.', 'Called the agreement voidable.', 'A person not of sound mind at the time is not competent to contract, so the agreement is void, not voidable.'),
      wrong('Yes, because drunkenness brought on by {A} is no defence.', 'Treated self-induced drunkenness as irrelevant.', 'Section 12 asks only whether {A} could understand the contract and judge its effect at the time; {A} could not.'),
    ],
    explain: 'Under Section 12 a person who is usually of sound mind, but occasionally of unsound mind, may not contract while of unsound mind; so drunk that {A} could not understand the agreement, {A} could not contract.',
  },
  {
    facts: '{A} has a high fever and, while delirious from it, signs a promise to pay {B} {Y} for some old furniture.',
    correct: 'No: while delirious {A} cannot understand the contract or judge its effect, so the agreement is void.',
    wrongs: [
      wrong('Yes: a fever does not make a person of unsound mind.', 'Treated soundness of mind as a permanent condition.', 'Section 12 asks about the state of mind when the contract is made; delirium takes away the needed understanding.', true),
      wrong('The agreement is voidable at the option of {A}.', 'Called the agreement voidable.', 'Lack of soundness of mind is lack of capacity, which makes the agreement void.'),
      wrong('Yes, if the price of {Y} is fair.', 'Thought a fair price cures incapacity.', 'Capacity does not depend on the fairness of the bargain.'),
    ],
    explain: 'Under Section 12 a person delirious from fever cannot contract while the delirium lasts, because {A} cannot understand the contract or form a rational judgement about its effect.',
  },
  {
    facts: '{A}, aged 45, is slow at arithmetic but fully understands what buying a refrigerator from {B} for {Y} means and whether the purchase is good for {A}.',
    correct: 'Yes: {A} can understand the contract and form a rational judgement about its effect, which is all Section 12 requires.',
    wrongs: [
      wrong('No: a person of below-average intelligence is of unsound mind.', 'Equated low intelligence with unsound mind.', 'The test in Section 12 is understanding the contract and judging its effect on one’s interests, not intelligence.', true),
      wrong('Yes, but the contract is voidable at the option of {A}.', 'Treated slowness as a defect of consent.', '{A} is of sound mind and consented freely, so the contract is valid.'),
      wrong('Only if a relative of {A} approves the purchase.', 'Required a relative’s approval.', 'A person of sound mind contracts without anyone’s approval.'),
    ],
    explain: 'Under Section 12 a person is of sound mind if capable of understanding the contract and of forming a rational judgement as to its effect on that person’s interests; {A} meets that test.',
  },
  {
    facts: '{A} has had a mental disability since birth and has never been able to understand ordinary business dealings. {A} agrees to buy a plot of land from {B} for {X}.',
    correct: 'No: a person who can never understand a contract or judge its effect is not of sound mind, so the agreement is void.',
    wrongs: [
      wrong('Yes, but the agreement is voidable at the option of {A}.', 'Called the agreement voidable.', 'A person not of sound mind is not competent to contract, so the agreement is void, not voidable.', true),
      wrong('Yes: every adult is competent to contract.', 'Looked only at age.', 'Section 11 also requires the person to be of sound mind.'),
      wrong('Yes, if {B} did not know of the disability.', 'Made capacity depend on what the other party knew.', 'Capacity is a question of the state of mind of {A}, not of what {B} knew.'),
    ],
    explain: 'Under Sections 11 and 12 a person who is incapable of understanding a contract and judging its effect is not of sound mind and cannot contract; the agreement is void.',
  },
];

export const mcqSoundMindTemplate = caseMcqTemplate({
  id: 'L04.mcq-sound-mind',
  conceptId: 'c2',
  difficulty: 'easy',
  ask: 'Can {A} make a valid contract in this situation?',
  cases: SOUND_CASES,
  hints: ['Section 12: can the person understand the contract and form a rational judgement about its effect on that person’s interests?', 'Look at the state of mind at the moment of contracting.'],
});

const DISQUALIFIED_CASES: McqCase[] = [
  {
    facts: '{A}, a national of a country at war with India and living there, agrees during the war to sell goods to {B}, a trader in {T}, without any permission from the Government of India.',
    correct: 'The agreement is void: during a war, an alien enemy cannot contract with a person in India without the permission of the Government of India.',
    wrongs: [
      wrong('The agreement is valid: any foreigner may freely contract with a person in India.', 'Ignored the war.', 'During a war an alien enemy is disqualified from contracting with a person in India unless the Government permits it.', true),
      wrong('The agreement is voidable at the option of {B}.', 'Treated the disqualification as a defect of consent.', 'A disqualification by law makes the agreement void, not voidable.'),
      wrong('The agreement is valid, because only the capacity of {B} matters.', 'Looked at one party only.', 'Both parties must be competent to contract.'),
    ],
    explain: 'An alien enemy is disqualified by law from contracting with a person in India during a war without the permission of the Government of India, so the agreement is void.',
  },
  {
    facts: '{A}, the ambassador of a foreign country posted in New Delhi, buys furniture worth {X} from {B} on credit and does not pay.',
    correct: '{A} could make the contract, but {B} cannot sue {A} in an Indian court without the consent of the Central Government.',
    wrongs: [
      wrong('The agreement is void, because an ambassador has no capacity to contract.', 'Treated an ambassador as unable to contract.', 'Foreign ambassadors can enter into contracts; their privilege is that they cannot be sued without the consent of the Central Government.', true),
      wrong('{B} can sue {A} in any Indian court, like any other buyer.', 'Ignored the privilege of an ambassador.', 'An ambassador cannot be sued in an Indian court without the consent of the Central Government.'),
      wrong('The agreement is voidable at the option of {A}.', 'Gave the ambassador a right to avoid the contract.', 'The privilege concerns being sued, not avoiding the contract.'),
    ],
    explain: 'Foreign sovereigns and ambassadors can enter into contracts in India, but they cannot be sued in Indian courts without the consent of the Central Government.',
  },
  {
    facts: '{A} is serving a sentence of imprisonment for a crime. During the sentence, {A} agrees to sell a flat to {B} for {X}.',
    correct: '{A} cannot enter into this contract while undergoing the sentence; the incapacity ends when the sentence ends.',
    wrongs: [
      wrong('{A} has full capacity, because imprisonment does not affect the capacity to contract.', 'Ignored the disqualification of a convict.', 'A convict is disqualified from contracting while undergoing the sentence.', true),
      wrong('{A} has lost the capacity to contract for life.', 'Made the incapacity permanent.', 'The incapacity lasts only while the sentence is being served.'),
      wrong('The agreement is voidable at the option of {B}.', 'Treated the disqualification as a defect of consent.', 'A disqualification by law makes the agreement void, not voidable.'),
    ],
    explain: 'A convict undergoing a sentence of imprisonment is disqualified from contracting; the incapacity ends when the sentence expires or is remitted.',
  },
  {
    facts: '{A} has been declared insolvent, and the property of {A} has vested in the official receiver. {A} agrees to sell a machine that is part of that property to {B} for {X}.',
    correct: '{A} cannot make this contract: an insolvent cannot deal with property that has vested in the official receiver.',
    wrongs: [
      wrong('The agreement is valid, because an insolvent keeps full control of the property.', 'Ignored the vesting of the property.', 'Once the property vests in the official receiver, the insolvent cannot deal with it.', true),
      wrong('{A} cannot make any contract of any kind until discharged.', 'Stretched the incapacity too far.', 'The incapacity is about dealing with the property that has vested in the receiver.'),
      wrong('The agreement is voidable at the option of {B}.', 'Treated the disqualification as a defect of consent.', 'A disqualification by law makes the agreement void, not voidable.'),
    ],
    explain: 'On being declared insolvent, the property of {A} vests in the official receiver, and {A} is disqualified from contracting about it.',
  },
  {
    facts: '{K}, a company whose memorandum allows it only to run hotels, agrees to build a railway siding for {B} for {X}.',
    correct: 'The agreement is void, because it is beyond the objects of the company stated in its memorandum.',
    wrongs: [
      wrong('The agreement becomes valid if the shareholders later approve it.', 'Thought an act beyond the objects can be ratified.', 'An act beyond the objects in the memorandum is void and cannot be ratified, even by all the shareholders.', true),
      wrong('The agreement is valid, because a company has the same capacity as a person.', 'Ignored the limits set by the memorandum.', 'A company can contract only within the objects in its memorandum.'),
      wrong('The agreement is voidable at the option of {B}.', 'Treated lack of power as a defect of consent.', 'Lack of power makes the agreement void, not voidable.'),
    ],
    explain: 'A company can contract only within the objects stated in its memorandum; an agreement beyond them is void and cannot be ratified.',
  },
];

export const mcqDisqualifiedTemplate = caseMcqTemplate({
  id: 'L04.mcq-disqualified',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'Which statement is correct?',
  cases: DISQUALIFIED_CASES,
  hints: ['Some persons are disqualified by law even though they are adults of sound mind.', 'Ask what the disqualification covers and how long it lasts.'],
});

export const tfCapacityTemplate = tfTemplate({
  id: 'L04.tf-capacity',
  conceptId: 'c2',
  difficulty: 'medium',
  hints: ['Section 12: understanding the contract and judging its effect, at the time of contracting.', 'Disqualified persons include alien enemies, convicts under sentence, insolvents and companies acting beyond their objects.'],
  items: [
    {
      statement: 'A person who is usually of unsound mind, but occasionally of sound mind, may make a contract when of sound mind.',
      answer: true,
      reason: 'Section 12 allows a person usually of unsound mind to contract when of sound mind.',
      mistake: 'Thought a person of unsound mind can never contract.',
      why: 'Section 12 looks at the state of mind at the time of contracting.',
    },
    {
      statement: 'A person who is usually of sound mind, but occasionally of unsound mind, may not make a contract when of unsound mind.',
      answer: true,
      reason: 'Section 12 says a person usually of sound mind may not contract while of unsound mind.',
      mistake: 'Looked only at the usual state of mind.',
      why: 'The test applies at the moment of contracting.',
    },
    {
      statement: 'A supplier of necessaries to {A}, a person of unsound mind, can be reimbursed out of the property of {A}.',
      answer: true,
      reason: 'Section 68 applies to necessaries supplied to any person incapable of contracting, including a person of unsound mind.',
      mistake: 'Thought Section 68 covers only minors.',
      why: 'Section 68 covers every person incapable of entering into a contract.',
    },
    {
      statement: 'A convict cannot enter into a contract while undergoing a sentence of imprisonment, but can do so once the sentence ends.',
      answer: true,
      reason: 'A convict is disqualified from contracting only while undergoing the sentence; the incapacity ends with it.',
      mistake: 'Gave a convict full capacity during the sentence.',
      why: 'The disqualification lasts for the period of the sentence.',
    },
    {
      statement: 'An agreement made by a person of unsound mind is voidable at the option of that person.',
      answer: false,
      reason: 'A person of unsound mind is not competent to contract (Sections 11 and 12), so the agreement is void.',
      mistake: 'Called the agreement voidable.',
      why: 'Lack of capacity makes an agreement void.',
    },
    {
      statement: 'A patient in a mental hospital can never make a valid contract, even during a lucid interval.',
      answer: false,
      reason: 'Under Section 12 a person usually of unsound mind may contract when of sound mind, as in a lucid interval.',
      mistake: 'Ignored lucid intervals.',
      why: 'Capacity is judged at the time the contract is made.',
    },
    {
      statement: 'The test of soundness of mind for making a contract is whether the person is of at least average intelligence.',
      answer: false,
      reason: 'Section 12 asks whether the person can understand the contract and form a rational judgement as to its effect on that person’s interests, not whether the person is of average intelligence.',
      mistake: 'Equated soundness of mind with intelligence.',
      why: 'A person of modest intelligence may still understand a contract and judge its effect.',
    },
    {
      statement: '{K} can make an agreement that is beyond the objects in its memorandum valid by having all its shareholders approve it.',
      answer: false,
      reason: 'An agreement beyond the objects in the memorandum of a company is void and cannot be ratified, even by all the shareholders.',
      mistake: 'Thought shareholders can ratify an act beyond the objects.',
      why: 'An act the company never had power to do cannot be ratified.',
    },
  ],
});

export const capacityTemplates: Template[] = [
  mcqMinorTemplate,
  tfMinorTemplate,
  mcqNecessariesTemplate,
  setNecessariesTemplate,
  longMinorTemplate,
  mcqSoundMindTemplate,
  mcqDisqualifiedTemplate,
  tfCapacityTemplate,
] as Template[];

/** For tests: the figures of a set or multiple-choice necessaries question, re-read from its table. */
export const readNecessaries = (q: { prompt: { tables?: { head: string[]; rows: string[][] }[] } }) => {
  const rows = readRows(q);
  return rows === null ? null : necessariesFigures(rows);
};

export type { Vars };
