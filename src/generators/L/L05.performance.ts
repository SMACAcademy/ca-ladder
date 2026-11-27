/**
 * L05 who performs (c1: Sections 37, 40 to 45) and the time and place of performance (c2: Sections
 * 46 to 50 and 55).
 */
import type { CommonError, NumericQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { FIRMS, ICA, PEOPLE, WHOLE_ANSWER, bankMcq, bankTf, err, meta, near, numericBody, pickVars, rupees, rupeesIn, type Body, type McqScenario, type TfEntry } from './L05.shared';

// ---------------------------------------------------------------- c1: who must perform

export const WHO = {
  personal: 'The promisor personally, because the promise depends on the promisor’s own skill',
  any: 'The promisor, or a competent person employed by the promisor',
  reps: 'The representatives of the promisor who died',
  ended: 'No one: the contract cannot be enforced by either side',
  promisee: 'Only a person chosen by the promisee',
} as const;

const substitute = (why: string, key?: true) => err(WHO.any, 'Allowed a substitute for a personal promise.', why, key);
const mustBeSelf = (why: string, key?: true) => err(WHO.personal, 'Thought every promise must be performed by the promisor in person.', why, key);
const chosenByPromisee = err(WHO.promisee, 'Gave the choice of performer to the promisee.', 'Section 40 never hands the choice to the promisee; it asks whether the promise was meant to be personal.');
const reps = (why: string, key?: true) => err(WHO.reps, 'Sent a personal promise to the representatives.', why, key);
const ended = (why: string, key?: true) => err(WHO.ended, 'Thought death ends every promise.', why, key);
const noEnd = (why: string) => err(WHO.ended, 'Thought the promise had come to an end.', why);

const WHO_SCENARIOS: McqScenario[] = [
  {
    id: 'sculptor',
    text: '{p}, a sculptor of repute, promised to carve a marble statue for the new office of {f}. {f} chose {p} for the style of {p}’s work.',
    answer: WHO.personal,
    wrong: [substitute('The parties plainly meant {p} to carve the statue, so Section 40 requires {p} to do it personally.', true), chosenByPromisee, reps('{p} is alive, and an artist’s personal promise does not pass to anyone else in any case.')],
    rule: 'Under Section 40, where the nature of the case shows the parties meant the promisor to perform personally, the promisor must do so.',
  },
  {
    id: 'vocalist',
    text: '{p}, a classical vocalist, promised to sing at the annual day of {f}, whose members asked for {p} by name.',
    answer: WHO.personal,
    wrong: [substitute('A singer is engaged for personal talent, so another singer is not the performance promised.', true), chosenByPromisee, noEnd('{p} is alive and able to sing, so nothing has ended the promise.')],
    rule: 'Under Section 40, a promise that rests on the promisor’s personal skill must be performed by the promisor.',
  },
  {
    id: 'loan',
    text: '{p} owes {q} {s}, repayable on a fixed date. Nothing in the loan agreement says who must hand over the money.',
    answer: WHO.any,
    wrong: [mustBeSelf('Repaying money needs no personal skill, so someone else may pay on behalf of {p}.', true), chosenByPromisee, noEnd('A debt is not ended by anyone’s choice of who pays it.')],
    rule: 'Under Section 40, where the promise need not be performed personally, the promisor may employ a competent person to perform it.',
  },
  {
    id: 'supply',
    text: '{f} promised to deliver 500 cartons of floor tiles to a building site of {g}. The tiles are a standard make sold by many dealers.',
    answer: WHO.any,
    wrong: [mustBeSelf('Delivering standard goods needs no personal skill, so a competent carrier or agent may do it.', true), chosenByPromisee, noEnd('Nothing has ended the contract.')],
    rule: 'Under Section 40, a promise with no personal element may be performed through a competent person.',
  },
  {
    id: 'death-goods',
    text: '{p}, a dealer, promised to deliver 30 sewing machines to {q} on a fixed date, against payment of {s}. {p} died before that date, and the contract shows no contrary intention.',
    answer: WHO.reps,
    wrong: [ended('Under Section 37 promises bind the representatives of a promisor who dies before performance, unless a contrary intention appears.', true), mustBeSelf('Delivering machines was not a personal promise, and {p} can no longer perform it anyway.'), chosenByPromisee],
    rule: 'Under Section 37, promises bind the representatives of a promisor who dies before performance, unless a contrary intention appears from the contract.',
  },
  {
    id: 'death-loan',
    text: '{p} borrowed {s} from {q}, repayable on a fixed date, and died before that date. The loan agreement shows no contrary intention.',
    answer: WHO.reps,
    wrong: [ended('Under Section 37 the promise to repay binds the representatives of {p}.', true), mustBeSelf('A promise to repay money is not personal, and {p} can no longer perform it anyway.'), chosenByPromisee],
    rule: 'Under Section 37, a promise to pay money binds the representatives of a promisor who dies before performance.',
  },
  {
    id: 'death-personal',
    text: '{p}, a sculptor of repute, promised to carve a marble statue for {q} at an agreed price. {p} died before starting the work.',
    answer: WHO.ended,
    wrong: [reps('The promise depended on the skill of {p}, so it shows a contrary intention under Section 37 and does not bind the representatives.', true), substitute('The personal promise of {p} cannot be performed by someone else.'), chosenByPromisee],
    rule: 'A promise resting on the promisor’s own skill shows a contrary intention under Section 37, so on death it binds neither the representatives nor the promisee.',
  },
];

export const WHO_KEY: Record<string, string> = {
  sculptor: WHO.personal,
  vocalist: WHO.personal,
  loan: WHO.any,
  supply: WHO.any,
  'death-goods': WHO.reps,
  'death-loan': WHO.reps,
  'death-personal': WHO.ended,
};

export const mcqWhoPerformsTemplate = bankMcq({
  id: 'L05.mcq-who-performs',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'Who must perform the promise?',
  version: 2,
  scenarios: WHO_SCENARIOS,
  key: WHO_KEY,
  hints: ['Ask first: did the parties mean this promisor to do it personally?', 'If the promisor has died, ask whether the promise depended on personal skill.'],
});

const WHO_TF: TfEntry[] = [
  {
    id: 'third-person',
    text: '{q} accepted full repayment of a loan from {r}, a friend of the borrower {p}. {q} cannot afterwards enforce the promise against {p}.',
    answer: true,
    reason: 'Under Section 41, when a promisee accepts performance of the promise from a third person, the promisee cannot afterwards enforce it against the promisor.',
    mistake: 'Thought only the promisor’s own performance counts.',
    why: 'Once the promisee accepts performance from a third person, the promise cannot be enforced again against the promisor.',
  },
  {
    id: 'any-one',
    text: '{p}, {q} and {r} jointly promised to pay {f} {s}. Unless they have expressly agreed otherwise, {f} may compel {q} alone to pay the whole {s}.',
    answer: true,
    reason: 'Under Section 43, in the absence of express agreement to the contrary, the promisee may compel any one or more of the joint promisors to perform the whole promise.',
    mistake: 'Limited each joint promisor to a share.',
    why: 'The shares matter only among the joint promisors; the promisee may look to any one of them for the whole.',
  },
  {
    id: 'release',
    text: '{p}, {q} and {r} jointly promised to pay {f} {s}, and {f} released {p}. {q} and {r} remain bound to {f}.',
    answer: true,
    reason: 'Under Section 44, the release of one joint promisor by the promisee does not discharge the other joint promisors.',
    mistake: 'Thought the release of one joint promisor frees them all.',
    why: 'Section 44 keeps the others bound after the release of one.',
  },
  {
    id: 'joint-rights',
    text: '{p} promised to pay {s} jointly to {q} and {r}. {q} died before payment. Unless the contract shows otherwise, the right to claim now rests with the representative of {q} jointly with {r}.',
    answer: true,
    reason: 'Under Section 45, after the death of a joint promisee the right to claim performance rests with the representative of that person jointly with the survivor.',
    mistake: 'Thought the survivor alone takes the right.',
    why: 'Section 45 gives the right to the representative of the deceased jointly with the survivor.',
  },
  {
    id: 'always-self',
    text: 'A promise to pay {s} to {q} must always be performed by the promisor {p} in person.',
    answer: false,
    reason: 'Under Section 40, a promise need be performed by the promisor personally only where the nature of the case shows the parties intended it; otherwise a competent person may be employed.',
    mistake: 'Treated every promise as personal.',
    why: 'Paying money needs no personal skill, so a competent person may do it for the promisor.',
  },
  {
    id: 'share-only',
    text: '{p}, {q} and {r} jointly promised to pay {f} {s}. {f} can recover no more than one-third of {s} from any one of them.',
    answer: false,
    reason: 'Under Section 43, unless expressly agreed otherwise, the promisee may compel any one or more of the joint promisors to perform the whole promise.',
    mistake: 'Limited the promisee to equal shares.',
    why: 'Equal contribution is the rule among the joint promisors, not a limit on what the promisee can claim.',
  },
  {
    id: 'release-all',
    text: '{p}, {q} and {r} jointly promised to pay {f} {s}, and {f} released {p}. That release also frees {p} from all responsibility to {q} and {r}.',
    answer: false,
    reason: 'Under Section 44, the release of a joint promisor does not free that promisor from responsibility to the other joint promisors.',
    mistake: 'Took a release by the promisee to end the duty to contribute.',
    why: 'The release binds only the promisee; the others can still claim contribution from the released promisor.',
  },
  {
    id: 'death-ends',
    text: '{p} promised to deliver 200 steel chairs to {q} at an agreed price. If {p} dies before delivery, the promise is at an end in every case, whatever the contract shows.',
    answer: false,
    reason: 'Under Section 37, promises bind the representatives of a promisor who dies before performance, unless a contrary intention appears from the contract.',
    mistake: 'Thought death ends every contract.',
    why: 'Only a promise showing a contrary intention, such as one resting on personal skill, ends with the promisor.',
  },
];

export const WHO_TF_KEY: Record<string, boolean> = {
  'third-person': true,
  'any-one': true,
  release: true,
  'joint-rights': true,
  'always-self': false,
  'share-only': false,
  'release-all': false,
  'death-ends': false,
};

export const tfWhoPerformsTemplate = bankTf({
  id: 'L05.tf-who-performs',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: WHO_TF,
  key: WHO_TF_KEY,
  hints: ['Sections 37 and 40 to 45 say who must perform and who may claim.', 'Keep apart what the promisee can claim and what joint promisors owe one another.'],
});

// ---------------------------------------------------------------- c1: contribution among joint promisors

const SHARE = { 'one-quarter': 1 / 4, 'one-half': 1 / 2, 'three-quarters': 3 / 4 } as const;
type Dividend = keyof typeof SHARE;

/** A fraction written in the prompt, or 0 when the default is total, or 1 when no one defaulted. */
export function readRecovered(text: string): number | undefined {
  if (/can pay nothing/.test(text)) return 0;
  if (/all three are able to pay/.test(text)) return 1;
  const m = /estate can pay only (one-quarter|one-half|three-quarters) of/.exec(text);
  return m === null ? undefined : SHARE[m[1] as Dividend];
}

export const numJointContributionTemplate: Template<NumericQuestion> = {
  ...meta('L05.num-joint-contribution', 'c1', 'numeric', 'medium', 3, 2),
  generate(rng): Body<NumericQuestion> | null {
    const [a = '', b = '', c = ''] = rng.shuffle(PEOPLE);
    const firm = rng.pick(FIRMS);
    const total = 24000 * rng.int(5, 60);
    const share = total / 3;
    const branch = rng.pick(['none', 'nil', 'part'] as const);
    const name = rng.pick(Object.keys(SHARE) as Dividend[]);
    const paid = branch === 'none' ? share : branch === 'nil' ? 0 : share * SHARE[name];
    const answer = (total - paid) / 2;
    const tail =
      branch === 'none'
        ? 'all three are able to pay'
        : branch === 'nil'
          ? `${c} can pay nothing`
          : `${c} is insolvent, and ${c}’s estate can pay only ${name} of ${c}’s debts`;
    const errors: CommonError<number>[] =
      branch === 'none'
        ? [
            err(total / 2, 'Split the whole sum between two promisors.', `All three are able to pay, so ${b} bears one-third, not one-half.`, true),
            err(total, 'Claimed the whole sum from one co-promisor.', 'Section 43 gives contribution, not a full refund from one person.'),
          ]
        : [
            err(share, 'Stopped at the equal share and forgot the default.', `Under Section 43 the loss from the default of ${c} falls on the remaining promisors in equal shares, so ${b} bears more than one-third.`, true),
            err(total, 'Claimed the whole sum from one co-promisor.', `${a} must bear a share of the burden too.`),
            err(share + (share - paid), 'Put the whole default on the co-promisor.', `The default is shared equally between ${a} and ${b}.`),
          ];
    return numericBody({
      prompt: rich(`${a}, ${b} and ${c} jointly promised to pay ${firm} ${rupees(total)}. ${firm} compelled ${a} to pay the whole amount. On the date ${a} seeks contribution, ${tail}. How much can ${a} recover from ${b}?`),
      conventions: [
        ICA,
        'The three are joint promisors: none is a surety for the others, and the contract shows no contrary intention.',
        ...(branch === 'part' ? ['The estate pays that fraction of the equal share owed by the insolvent promisor.'] : []),
        WHOLE_ANSWER,
      ],
      hints: ['Each joint promisor contributes equally.', 'What one promisor fails to contribute falls on the remaining promisors in equal shares.'],
      working: [
        { title: 'Equal share', text: `${rupees(total)} ÷ 3 = ${rupees(share)}` },
        { title: `Borne by ${c}`, text: rupees(paid) },
        { title: `Left for ${a} and ${b} equally`, text: `(${rupees(total)} - ${rupees(paid)}) ÷ 2 = ${rupees(answer)}` },
      ],
      explanation: `Under Section 43 each joint promisor contributes equally, and the loss from any default falls equally on the rest, so ${b} bears ${rupees(answer)}.`,
      answer,
      errors,
    });
  },
  verify(q) {
    const [total] = rupeesIn(q.prompt.text);
    const f = readRecovered(q.prompt.text);
    if (total === undefined || f === undefined) return false;
    // One share plus half of what the third promisor leaves unpaid of it.
    return near(q.answer, total / 3 + ((1 - f) * (total / 3)) / 2) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c2: time and place

export const PLACE = {
  reasonable: 'Within a reasonable time, which is a question of fact in each case',
  hours: 'At any time during the usual hours of business on that day, at the place where the promise ought to be performed',
  apply: 'The promisee must apply at the proper place and within the usual hours of business',
  appoint: 'The promisor must ask the promisee to appoint a reasonable place, and perform there',
  manner: 'The debt is discharged, because performance may be in any manner the promisee prescribes',
  now: 'At once, on the day of the contract',
  anyHour: 'At any hour of that day, even after business has closed',
  seek: 'The promisor must go looking for the promisee, wherever the promisee may be',
  pick: 'Any place the promisor picks, by simply sending notice of it',
  cash: 'The debt stands, because a debt can be paid only in cash into the creditor’s hand',
  later: 'Within a reasonable time after that day',
} as const;

const TIME_SCENARIOS: McqScenario[] = [
  {
    id: 's46',
    text: '{f} promised to fit a goods lift in the warehouse of {g}. The contract fixes no time for the work, and the work does not depend on any application by {g}.',
    answer: PLACE.reasonable,
    wrong: [
      err(PLACE.now, 'Took silence on time to mean at once.', 'Section 46 allows a reasonable time, not immediate performance.', true),
      err(PLACE.later, 'Borrowed a rule for a fixed day.', 'No day is fixed here, so there is no such day to run from.'),
      err(PLACE.pick, 'Answered on place, not on time.', 'The gap in this contract is the time, and Section 46 fills it.'),
    ],
    rule: 'Under Section 46, where no time is fixed and no application is needed, the promise must be performed within a reasonable time, a question of fact in each case.',
  },
  {
    id: 's47',
    text: '{f} promised to deliver 80 drums of paint to {g} on a certain day, and delivery does not depend on any application by {g}.',
    answer: PLACE.hours,
    wrong: [
      err(PLACE.anyHour, 'Treated the whole day as open for performance.', 'Section 47 confines performance to the usual hours of business on the day.', true),
      err(PLACE.later, 'Gave extra time past the fixed day.', 'A day is fixed, so a reasonable time after it does not apply.'),
      err(PLACE.apply, 'Required an application the contract does not need.', 'Delivery here does not depend on any application by the promisee.'),
    ],
    rule: 'Under Section 47, a promise for a certain day without application may be performed at any time during the usual hours of business on that day, at the proper place.',
  },
  {
    id: 's48',
    text: '{f} promised to hand over a bank guarantee to {g}, but only when {g} calls for it at the office of {f} on a certain day.',
    answer: PLACE.apply,
    wrong: [
      err(PLACE.seek, 'Put the duty on the wrong party.', 'Where performance depends on application, Section 48 places the duty to apply on the promisee.', true),
      err(PLACE.anyHour, 'Allowed the application at any hour.', 'Section 48 requires the application within the usual hours of business.'),
      err(PLACE.reasonable, 'Used the rule for a contract with no fixed day.', 'A day is fixed here, so Section 46 is not the rule.'),
    ],
    rule: 'Under Section 48, when performance on a certain day depends on application by the promisee, the promisee must apply at the proper place and within the usual hours of business.',
  },
  {
    id: 's49',
    text: '{f} promised to deliver 60 tonnes of coal to {g} on a certain day. No place of delivery is fixed, and delivery does not depend on any application by {g}.',
    answer: PLACE.appoint,
    wrong: [
      err(PLACE.pick, 'Let the promisor choose the place alone.', 'Section 49 requires the promisor to ask the promisee to appoint a reasonable place.', true),
      err(PLACE.seek, 'Sent the promisor to find the promisee.', 'The Act’s step is to ask for a place to be appointed, then to perform there.'),
      err(PLACE.apply, 'Required an application the contract does not need.', 'It is the promisor who must apply here, for a place to be appointed.'),
    ],
    rule: 'Under Section 49, where no application is needed and no place is fixed, the promisor must apply to the promisee to appoint a reasonable place, and perform there.',
  },
  {
    id: 's50',
    text: '{p} owes {q} {s}. {q} asks {p} to pay the sum into the account of {q} at a named bank instead of in cash, and {p} does so on the due date.',
    answer: PLACE.manner,
    wrong: [
      err(PLACE.cash, 'Insisted on cash.', 'Section 50 lets the promisee prescribe or sanction the manner of performance.', true),
      err(PLACE.pick, 'Answered on the place of performance.', 'The promisee has already prescribed how to pay, so nothing is left to choose.'),
      err(PLACE.later, 'Treated the payment as late.', 'The money was paid on the due date in the manner asked for.'),
    ],
    rule: 'Under Section 50, a promise may be performed in any manner, or at any time, which the promisee prescribes or sanctions.',
  },
];

export const TIME_KEY: Record<string, string> = { s46: PLACE.reasonable, s47: PLACE.hours, s48: PLACE.apply, s49: PLACE.appoint, s50: PLACE.manner };

export const mcqTimePlaceTemplate = bankMcq({
  id: 'L05.mcq-time-place',
  conceptId: 'c2',
  difficulty: 'easy',
  ask: 'What is the rule here?',
  scenarios: TIME_SCENARIOS,
  key: TIME_KEY,
  hints: ['Check three things: is a day fixed, is a place fixed, and does performance depend on an application by the promisee?'],
});

export const ESSENCE = {
  voidable: 'The contract is voidable at the option of {q}',
  compensation: 'The contract is not voidable, but {q} may claim compensation for the loss',
  noClaim: '{q} cannot claim compensation for the delay',
  claim: '{q} may claim compensation for the delay',
  void: 'The contract is void from the moment of the delay',
  noRight: '{q} has no remedy, since delay is not a failure to perform',
} as const;

const ESSENCE_SCENARIOS: McqScenario[] = [
  {
    id: 'essence',
    text: '{p} agreed to deliver a wedding cake to {q} by 10 a.m. on the wedding day, and the contract says that time is of the essence. {p} did not deliver by that hour.',
    answer: ESSENCE.voidable,
    wrong: [
      err(ESSENCE.compensation, 'Applied the rule for time not being essential.', 'The parties made time essential, so the first paragraph of Section 55 applies.', true),
      err(ESSENCE.void, 'Treated voidable as void.', 'The contract stands until {q} chooses to end it.'),
      err(ESSENCE.noRight, 'Thought delay is no breach.', 'Failure to perform at the time fixed is the very case Section 55 deals with.'),
    ],
    rule: 'Under Section 55, if the parties intended time to be of the essence, failure to perform by the time fixed makes the contract voidable at the option of the promisee.',
  },
  {
    id: 'not-essence',
    text: '{p} agreed to repaint the house of {q} by the end of the month. The parties did not intend time to be of the essence. {p} finished 12 days late, and the delay cost {q} {t} in extra rent elsewhere.',
    answer: ESSENCE.compensation,
    wrong: [
      err(ESSENCE.voidable, 'Let any delay end the contract.', 'Where time is not of the essence, Section 55 does not make the contract voidable.', true),
      err(ESSENCE.noRight, 'Thought no remedy is left.', 'The second paragraph of Section 55 gives compensation for the loss.'),
      err(ESSENCE.void, 'Treated the delay as ending the contract automatically.', 'The contract stays good; only compensation is due.'),
    ],
    rule: 'Under Section 55, where time is not of the essence, the contract does not become voidable, but the promisee is entitled to compensation for loss from the failure.',
  },
  {
    id: 'late-silent',
    text: '{p} agreed to deliver a generator to {q} on a day fixed, time being of the essence. {p} delivered it a week late, and {q} accepted it without saying anything about compensation.',
    answer: ESSENCE.noClaim,
    wrong: [
      err(ESSENCE.claim, 'Kept the claim alive without notice.', 'Under Section 55 a promisee who accepts late performance needs to give notice at the time of acceptance.', true),
      err(ESSENCE.voidable, 'Let {q} end the contract after accepting.', 'By accepting the generator, {q} took the performance rather than ending the contract.'),
      err(ESSENCE.void, 'Treated the contract as dead on the delay.', 'It was voidable, not void, and {q} accepted performance under it.'),
    ],
    rule: 'Under Section 55, a promisee who accepts late performance of a voidable contract cannot claim compensation for the delay, unless notice of that intention is given at the time of acceptance.',
  },
  {
    id: 'late-notice',
    text: '{p} agreed to deliver a generator to {q} on a day fixed, time being of the essence. {p} delivered it a week late. While accepting it, {q} told {p} that compensation for the delay would be claimed.',
    answer: ESSENCE.claim,
    wrong: [
      err(ESSENCE.noClaim, 'Thought acceptance always ends the claim.', 'Notice given at the time of acceptance keeps the claim alive under Section 55.', true),
      err(ESSENCE.void, 'Treated the contract as dead on the delay.', 'It was voidable, not void, and {q} accepted performance under it.'),
      err(ESSENCE.noRight, 'Thought delay is no breach.', 'Failure to perform at the time agreed is the very case Section 55 deals with.'),
    ],
    rule: 'Under Section 55, a promisee who accepts late performance keeps the claim for compensation by giving notice of that intention at the time of acceptance.',
  },
];

export const ESSENCE_KEY: Record<string, string> = { essence: ESSENCE.voidable, 'not-essence': ESSENCE.compensation, 'late-silent': ESSENCE.noClaim, 'late-notice': ESSENCE.claim };

export const mcqTimeEssenceTemplate = bankMcq({
  id: 'L05.mcq-time-essence',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'What is the legal position under Section 55?',
  version: 2,
  vars: (rng) => ({ ...pickVars(rng), t: rupees(rng.step(15000, 45000, 5000)) }),
  scenarios: ESSENCE_SCENARIOS,
  key: ESSENCE_KEY,
  hints: ['First ask whether the parties intended time to be of the essence.', 'If late performance was accepted, ask whether notice was given at that moment.'],
});

const TIME_TF: TfEntry[] = [
  {
    id: 'reasonable',
    text: '{f} promised to repair the boundary wall of {g}, with no time fixed and no application needed. {f} must do the work within a reasonable time, and what is reasonable depends on the facts of the case.',
    answer: true,
    reason: 'Under Section 46, where no time is fixed and no application is needed, performance is due within a reasonable time, and that is a question of fact in each case.',
    mistake: 'Looked for a fixed period in the Act.',
    why: 'The Act fixes no period; reasonable time is decided on the facts of each case.',
  },
  {
    id: 'prescribes',
    text: '{q} is owed {s} by {p} and may direct {p} to pay it to a named bank account of {q} instead of in cash.',
    answer: true,
    reason: 'Under Section 50, a promise may be performed in any manner, or at any time, which the promisee prescribes or sanctions.',
    mistake: 'Held the promisee strictly to the original manner of performance.',
    why: 'The promisee, for whose benefit the promise stands, may prescribe or sanction another manner.',
  },
  {
    id: 'notice',
    text: '{q} accepted goods delivered late under a contract in which time was of the essence, and told {p} at that moment that compensation for the delay would be claimed. {q} can still claim that compensation.',
    answer: true,
    reason: 'Under Section 55, a promisee who accepts late performance can claim compensation for the delay only by giving notice of that intention at the time of acceptance.',
    mistake: 'Thought acceptance always ends the claim for delay.',
    why: 'Notice at the time of acceptance keeps the claim alive.',
  },
  {
    id: 'not-essence-true',
    text: 'Where the parties did not intend time to be of the essence, the failure of {p} to perform by the date fixed does not make the contract voidable, though {q} may claim compensation for any loss.',
    answer: true,
    reason: 'Under Section 55, where time is not of the essence, the contract does not become voidable, but the promisee is entitled to compensation for the loss.',
    mistake: 'Let any delay end the contract.',
    why: 'Only where time is of the essence does the delay make the contract voidable.',
  },
  {
    id: 'at-once',
    text: 'Where a contract fixes no time for performance and needs no application, {p} must perform on the very day of the contract.',
    answer: false,
    reason: 'Under Section 46, where no time is fixed and no application is needed, performance is due within a reasonable time, not at once.',
    mistake: 'Took silence on time to mean at once.',
    why: 'Section 46 gives a reasonable time.',
  },
  {
    id: 'any-hour',
    text: '{f} promised to deliver goods to {g} on a certain day, without any application by {g}. {f} performs properly by delivering them at midnight, so long as the date is right.',
    answer: false,
    reason: 'Under Section 47, a promise for a certain day without application may be performed only during the usual hours of business on that day, at the proper place.',
    mistake: 'Treated the whole calendar day as open.',
    why: 'The day is limited to the usual hours of business.',
  },
  {
    id: 'no-place',
    text: 'Where {f} must deliver goods to {g} on a certain day, with no place fixed and no application needed, {f} may simply choose a place and tell {g} about it afterwards.',
    answer: false,
    reason: 'Under Section 49, the promisor must apply to the promisee to appoint a reasonable place for performance, and perform there.',
    mistake: 'Let the promisor choose the place alone.',
    why: 'The choice is for the promisee, on the application of the promisor.',
  },
  {
    id: 'silent-keeps',
    text: '{q} accepted goods delivered late under a contract in which time was of the essence, and said nothing about the delay. {q} may still claim compensation for the delay a month later.',
    answer: false,
    reason: 'Under Section 55, a promisee who accepts late performance cannot claim compensation for the delay unless notice of that intention is given at the time of acceptance.',
    mistake: 'Thought the claim survives silent acceptance.',
    why: 'Notice must be given at the moment of acceptance, not later.',
  },
];

export const TIME_TF_KEY: Record<string, boolean> = {
  reasonable: true,
  prescribes: true,
  notice: true,
  'not-essence-true': true,
  'at-once': false,
  'any-hour': false,
  'no-place': false,
  'silent-keeps': false,
};

export const tfTimeTemplate = bankTf({
  id: 'L05.tf-time-of-performance',
  conceptId: 'c2',
  difficulty: 'medium',
  entries: TIME_TF,
  key: TIME_TF_KEY,
  hints: ['Sections 46 to 50 fill the gaps on time and place; Section 55 deals with a failure to perform on time.'],
});

export const performanceTemplates: Template[] = [
  mcqWhoPerformsTemplate,
  tfWhoPerformsTemplate,
  numJointContributionTemplate,
  mcqTimePlaceTemplate,
  mcqTimeEssenceTemplate,
  tfTimeTemplate,
];
