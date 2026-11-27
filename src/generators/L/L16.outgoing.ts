/**
 * L16 the minor admitted to benefits (c6: Section 30), changes in the firm and incoming and outgoing
 * partners (c7: Sections 17, 29, 31, 32, 34, 35 and 38), expulsion (c8: Section 33) and the outgoing partner's competing business
 * (c9: Sections 36 and 37). The notice-date template works its answer again from the printed dates.
 */
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { ACT, SILENT, bankLongCase, bankMcq, bankSet, bankTf, err, mcqBody, mcqOk, meta, pickVars, type Body, type LongCase, type McqScenario, type SetCase, type TfEntry } from './L16.shared';

// ---------------------------------------------------------------- mcq: the minor's position (c6)

const MINOR: McqScenario[] = [
  {
    id: 'consent',
    text: '{a} and {b} want to admit {m}, a minor, to the benefits of {firm}. {c}, the third partner, refuses.',
    answer: '{m} cannot be admitted: the consent of all the partners is needed.',
    wrong: [
      err('{m} can be admitted by the majority of the partners.', 'Applied the majority rule.', 'Section 30(1) asks for the consent of all the partners for the time being.', true),
      err('{m} can be admitted if a guardian of {m} agrees.', 'Looked to the guardian’s consent.', 'The consent that counts is that of the partners.'),
      err('{m} can never be admitted to a firm in any form.', 'Thought a minor is wholly shut out.', 'A minor may be admitted to the benefits of partnership.'),
    ],
    rule: 'Section 30(1): with the consent of all the partners for the time being, a minor may be admitted to the benefits of partnership.',
  },
  {
    id: 'partner',
    text: 'All the partners of {firm} want to make {m}, a minor, a full partner with the same rights and liabilities as the others.',
    answer: '{m} cannot be a partner, but may be admitted to the benefits of partnership with the consent of all.',
    wrong: [
      err('{m} can be a full partner, as all the partners consent.', 'Thought consent cures minority.', 'Section 30(1): a minor may not be a partner in a firm.', true),
      err('{m} can be a full partner if a guardian signs for {m}.', 'Thought a guardian can make a minor a partner.', 'No one can do this for a minor.'),
      err('{m} can have no connection with the firm until majority.', 'Thought a minor is wholly shut out.', 'Admission to the benefits is allowed.'),
    ],
    rule: 'Section 30(1): a minor may not be a partner in a firm, but with the consent of all the partners may be admitted to the benefits of partnership.',
  },
  {
    id: 'inspect',
    text: '{m}, a minor admitted to the benefits of {firm}, asks to see and copy its accounts. {a} refuses until {m} comes of age.',
    answer: '{m} may have access to and inspect and copy the accounts of the firm.',
    wrong: [
      err('{m} has no right to the accounts until {m} comes of age.', 'Thought a minor has no rights of that kind.', 'Section 30(2) gives the right now.', true),
      err('{m} may see the accounts but may not copy them.', 'Cut the right down.', 'Section 30(2) covers access, inspection and copying.'),
      err('{m} may see the accounts only with the consent of all the partners.', 'Required fresh consent.', 'The right comes from Section 30(2).'),
    ],
    rule: 'Section 30(2): a minor admitted to the benefits has a right to the agreed share of property and profits, and may have access to and inspect and copy any of the accounts of the firm.',
  },
  {
    id: 'personal',
    text: '{firm} cannot pay {x} a debt of {amt}. {m}, a minor, was admitted to its benefits and also owns a house in {m}’s own name. {x} wants to recover from {m}.',
    answer: '{x} can reach {m}’s share in the firm, but not {m} personally or {m}’s house.',
    wrong: [
      err('{x} can recover from the house as well, as {m} shares in the profits.', 'Made a minor personally liable.', 'Section 30(3): the minor is not personally liable.', true),
      err('{x} can recover nothing from {m}’s share either, as {m} is a minor.', 'Thought the share is safe too.', 'Section 30(3): the minor’s share is liable for the acts of the firm.'),
      err('{x} can recover from the house, but only after {m} comes of age.', 'Delayed the personal liability.', 'Personal liability arises only if {m} becomes a partner.'),
    ],
    rule: 'Section 30(3): the minor’s share is liable for the acts of the firm, but the minor is not personally liable for any such act.',
  },
  {
    id: 'sue',
    text: '{m}, a minor admitted to the benefits of {firm}, is unhappy with the share of profit paid. {m} wants to sue the partners for an account while staying with the firm.',
    answer: '{m} cannot sue for an account or share except when severing the connection with the firm.',
    wrong: [
      err('{m} may sue for an account at any time.', 'Gave the minor an open right to sue.', 'Section 30(4) allows the suit only when severing the connection.', true),
      err('{m} can never sue the partners for an account or share.', 'Took away the right altogether.', 'Section 30(4) allows it on severing the connection.'),
      err('{m} may sue only after dissolution of the firm.', 'Named the wrong event.', 'The event is severing the connection with the firm.'),
    ],
    rule: 'Section 30(4): the minor may not sue the partners for an account or payment of a share of the property or profits, save when severing the connection with the firm.',
  },
];

const MINOR_KEY: Record<string, string> = {
  consent: '{m} cannot be admitted: the consent of all the partners is needed.',
  partner: '{m} cannot be a partner, but may be admitted to the benefits of partnership with the consent of all.',
  inspect: '{m} may have access to and inspect and copy the accounts of the firm.',
  personal: '{x} can reach {m}’s share in the firm, but not {m} personally or {m}’s house.',
  sue: '{m} cannot sue for an account or share except when severing the connection with the firm.',
};

export const mcqMinorPositionTemplate = bankMcq({
  id: 'L16.mcq-minor-position',
  conceptId: 'c6',
  difficulty: 'easy',
  ask: 'What is the position under the Act?',
  scenarios: MINOR,
  key: MINOR_KEY,
  hints: ['A minor can be admitted to the benefits of partnership but cannot be a partner.', 'Sections 30(2) to 30(4) set the rights and limits while the person is a minor.'],
});

const MINOR_TF: TfEntry[] = [
  { id: 'default', text: 'If {m}, admitted to the benefits of {firm} as a minor, gives no public notice within the six months allowed, {m} becomes a partner on the expiry of those six months.', answer: true, reason: 'Section 30(5): if the person fails to give public notice, the person becomes a partner in the firm on the expiry of the six months.', mistake: 'Thought silence keeps a person out of the firm.', why: 'Silence works as joining.' },
  { id: 'since-admission', text: 'If {m}, admitted to the benefits of {firm} as a minor, becomes a partner, {m} is personally liable to third parties for all acts of the firm done since {m} was admitted to the benefits.', answer: true, reason: 'Section 30(7)(a): the person also becomes personally liable to third parties for all acts of the firm done since admission to the benefits.', mistake: 'Dated the liability from the day of becoming a partner.', why: 'It runs back to the date of admission.' },
  { id: 'after-notice', text: 'If {m}, admitted to the benefits of {firm} as a minor, gives public notice electing not to become a partner, {m}’s share is not liable for acts of the firm done after the date of the notice.', answer: true, reason: 'Section 30(8)(b): the share is not liable for any acts of the firm done after the date of the notice.', mistake: 'Thought the share stays liable.', why: 'The notice ends that liability.' },
  { id: 'burden', text: 'A person who claims that {m} had no knowledge of the admission to the benefits of {firm} until a date after six months from majority must prove it.', answer: true, reason: 'Section 30(6): the burden of proving that fact lies on the persons asserting it.', mistake: 'Put the burden on the other side.', why: 'The person asserting the late knowledge proves it.' },
  { id: 'after-only', text: 'If {m}, admitted to the benefits of {firm} as a minor, becomes a partner, {m} is personally liable only for acts of the firm done after {m} becomes a partner.', answer: false, reason: 'Section 30(7)(a): the person is personally liable to third parties for all acts of the firm done since admission to the benefits.', mistake: 'Dated the liability from the day of becoming a partner.', why: 'It runs back to the date of admission.' },
  { id: 'share-free', text: 'The share of {m}, a minor admitted to the benefits of {firm}, cannot be touched for the debts of the firm.', answer: false, reason: 'Section 30(3): the minor’s share is liable for the acts of the firm, though the minor is not personally liable.', mistake: 'Thought minority protects the share.', why: 'Only personal liability is excluded.' },
  { id: 'any-time', text: '{m}, admitted to the benefits of {firm} as a minor, may elect not to become a partner at any time, however long after six months from majority and from knowing of the admission.', answer: false, reason: 'Section 30(5): the election must be by public notice within six months of attaining majority or of obtaining knowledge of the admission, whichever date is later.', mistake: 'Thought the choice is open for ever.', why: 'A person who lets the six months pass becomes a partner.' },
  { id: 'silent-out', text: 'If {m}, admitted to the benefits of {firm} as a minor and always aware of it, says nothing within six months of attaining majority, {m} is treated as having chosen not to join the firm.', answer: false, reason: 'Section 30(5): if the person fails to give public notice, the person becomes a partner on the expiry of the six months.', mistake: 'Thought silence keeps a person out of the firm.', why: 'Silence works as joining.' },
];

const MINOR_TF_KEY: Record<string, boolean> = { default: true, 'since-admission': true, 'after-notice': true, burden: true, 'after-only': false, 'share-free': false, 'any-time': false, 'silent-out': false };

export const tfMinorTemplate = bankTf({
  id: 'L16.tf-minor',
  conceptId: 'c6',
  difficulty: 'medium',
  entries: MINOR_TF,
  key: MINOR_TF_KEY,
  version: 2,
  hints: ['Section 30(5) sets the choice at majority; Sections 30(7) and 30(8) set what follows from it.'],
});

// ---------------------------------------------------------------- mcq: the last date for notice (c6)

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

/** Months since year 0, with the day apart: a date in this template is always the 1st to the 28th. */
interface D {
  m: number;
  day: number;
}

const show = (d: D) => `${d.day} ${MONTH_NAMES[d.m % 12] ?? ''} ${Math.floor(d.m / 12)}`;
const plus = (d: D, months: number): D => ({ m: d.m + months, day: d.day });
const parseDate = (text: string) => {
  const hit = /^(\d+) (\w+) (\d{4})$/.exec(text);
  return hit === null ? undefined : Date.UTC(Number(hit[3]), MONTH_NAMES.indexOf((hit[2] ?? '') as (typeof MONTH_NAMES)[number]), Number(hit[1]));
};

/** The later of two printed dates, six calendar months on, worked with `Date` rather than month counts. */
function lastDateFrom(one: string, two: string): string | undefined {
  const [p, q] = [parseDate(one), parseDate(two)];
  if (p === undefined || q === undefined) return undefined;
  const later = new Date(Math.max(p, q));
  later.setUTCMonth(later.getUTCMonth() + 6);
  return `${later.getUTCDate()} ${MONTH_NAMES[later.getUTCMonth()] ?? ''} ${later.getUTCFullYear()}`;
}

const NOTICE_ASK = 'What is the last date on which the public notice can be given?';

export const mcqNoticeDateTemplate: Template<McqQuestion> = {
  ...meta('L16.mcq-notice-date', 'c6', 'mcq', 'complex', 1, 2),
  generate(rng: Rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const majority: D = { m: 2026 * 12 + rng.int(0, 11), day: rng.int(1, 28) };
    const gap = rng.pick([1, 2, 4, 5]);
    const learnedLater = rng.bool();
    const knowledge = plus({ m: majority.m, day: rng.int(1, 28) }, learnedLater ? gap : -gap);
    const later = learnedLater ? knowledge : majority;
    const earlier = learnedLater ? majority : knowledge;
    const facts = learnedLater
      ? `${v.m} was admitted to the benefits of ${v.firm} as a child, without being told. ${v.m} attained majority on ${show(majority)} and first learned of the admission on ${show(knowledge)}.`
      : `${v.m} was admitted to the benefits of ${v.firm} as a child. ${v.m} first learned of the admission on ${show(knowledge)} and attained majority on ${show(majority)}.`;
    const correct = show(plus(later, 6));
    return mcqBody(rng, {
      prompt: { text: `${facts} ${v.m} wants to give public notice electing not to become a partner.\n\n${NOTICE_ASK}` },
      conventions: [ACT, 'Six months from a date end on the same date of the sixth month after it, and that date is within the period.'],
      hints: ['Section 30(5) gives two starting points. Which one counts?', 'Count six months from that date.'],
      working: [{ title: 'Apply the rule', text: `Section 30(5): six months of attaining majority or of obtaining knowledge of the admission, whichever date is later. The later date is ${show(later)}, so the period ends on ${correct}.` }],
      explanation: `The six months run from the later of the two dates, ${show(later)}, so the last date is ${correct}. If no notice is given by then, ${v.m} becomes a partner.`,
      correct,
      errors: [
        err(show(plus(earlier, 6)), 'Counted from the earlier of the two dates.', 'Section 30(5) takes whichever date is later.', true),
        err(show(plus(later, 12)), 'Allowed one year.', 'The period is six months.'),
        err(show(plus(later, 3)), 'Allowed three months.', 'The period is six months.'),
      ],
    });
  },
  verify(q) {
    const dates = [...q.prompt.text.matchAll(/\b(\d{1,2} [A-Z][a-z]+ \d{4})\b/g)].map((m) => m[1] ?? '');
    const [one, two] = dates;
    if (dates.length !== 2 || one === undefined || two === undefined) return false;
    const answer = lastDateFrom(one, two);
    return answer !== undefined && mcqOk(q, answer);
  },
};

// ---------------------------------------------------------------- set and long: the minor's case (c6)

const IS_PARTNER_WRONG = [
  err('No: {m} gave no notice, so {m} stays outside the firm.', 'Thought silence keeps a person out of the firm.', 'Section 30(5): failing to give notice makes the person a partner.', true),
  err('No: a person admitted as a minor can never become a partner.', 'Thought the minor’s position lasts for ever.', 'Section 30(5) gives the choice at majority.'),
  err('No: {m} becomes a partner only if the partners vote for it.', 'Required a fresh vote.', 'The Act decides this by notice or silence.'),
];

const MINOR_SET: SetCase[] = [
  {
    id: 'silent',
    text: '{m} was admitted to the benefits of {firm} as a minor, with the consent of all the partners, and always knew of it. While {m} was a minor, {x} supplied goods worth {amt} to the firm on credit. {m} attained majority and gave no public notice in the next six months. {x} is still unpaid and now claims from {m} personally.',
    parts: [
      { ask: 'Is {m} a partner now?', answer: 'Yes: {m} became a partner on the expiry of the six months.', wrong: IS_PARTNER_WRONG, explain: 'Section 30(5): a person who gives no public notice within the six months becomes a partner on their expiry.' },
      {
        ask: 'Is {m} personally liable to {x}?',
        answer: 'Yes: a person who becomes a partner is personally liable for acts of the firm since admission to the benefits.',
        wrong: [
          err('No: the debt arose while {m} was a minor.', 'Dated the liability from the day of becoming a partner.', 'Section 30(7)(a) runs back to the date of admission.', true),
          err('No: only {m}’s share can be reached for this debt.', 'Kept the minor’s position after {m} became a partner.', 'That limit lasts only until the person becomes a partner, and then Section 30(7)(a) applies.'),
          err('No: a minor’s contract is void, so the debt cannot bind {m}.', 'Applied the rule on minors’ contracts.', 'Section 30(7)(a) is a statutory liability on becoming a partner.'),
        ],
        explain: 'Section 30(7)(a): the person also becomes personally liable to third parties for all acts of the firm done since admission to the benefits.',
      },
    ],
    variation: [
      { id: 'silent-t', text: 'If {m} had given public notice within the six months electing not to become a partner, {m} would not be personally liable to {x}.', answer: true, reason: 'Section 30(8)(a): until the notice the person’s rights and liabilities remain those of a minor, so only the share is liable, not the person.', mistake: 'Thought personal liability follows from having shared in profits.', why: 'A person who opts out never takes on personal liability.' },
      { id: 'silent-f', text: 'Even if {m} had given public notice within the six months electing not to become a partner, {m} would be personally liable to {x}.', answer: false, reason: 'Section 30(8)(a): until the notice the person’s rights and liabilities remain those of a minor, so only the share is liable, not the person.', mistake: 'Thought personal liability follows from having shared in profits.', why: 'A person who opts out never takes on personal liability.' },
    ],
  },
  {
    id: 'out',
    text: '{m} was admitted to the benefits of {firm} as a minor, with the consent of all the partners. Five months after attaining majority, {m} gave public notice electing not to become a partner. A month after that notice, {x} supplied goods worth {amt} to the firm on credit. {x} is unpaid and claims against {m}’s share in the firm.',
    parts: [
      {
        ask: 'Is {m} a partner?',
        answer: 'No: {m} gave public notice within six months electing not to become a partner.',
        wrong: [
          err('Yes: a person admitted to the benefits becomes a partner at majority.', 'Thought joining is automatic at majority.', 'Section 30(5): the public notice decides the position.', true),
          err('Yes: {m} took a share of the profits as a minor, and so cannot opt out.', 'Thought past benefit bars the choice.', 'Section 30(5) gives the choice to every such person.'),
          err('Yes: the partners must agree before {m} can opt out.', 'Required the partners’ consent.', 'The choice is the person’s alone.'),
        ],
        explain: 'Section 30(5): a public notice within the six months determines the person’s position; {m} is not a partner.',
      },
      {
        ask: 'Can {x} reach {m}’s share for this debt?',
        answer: 'No: the share is not liable for acts of the firm done after the date of the notice.',
        wrong: [
          err('Yes: the share of a person admitted as a minor stays liable until it is paid out.', 'Thought the share stays liable.', 'Section 30(8)(b) ends that liability at the notice.', true),
          err('Yes: {x} did not know of the notice.', 'Asked what the creditor knew.', 'The notice was public, and Section 30(8)(b) turns on its date.'),
          err('Yes: the debt is a debt of the firm, and every share in it is liable.', 'Ignored the notice.', 'Section 30(8)(b) takes the share out.'),
        ],
        explain: 'Section 30(8)(b): the share shall not be liable for any acts of the firm done after the date of the notice.',
      },
    ],
    variation: [
      { id: 'out-t', text: 'If {x} had supplied the goods before the notice, {x} could have reached {m}’s share but not {m} personally.', answer: true, reason: 'Section 30(8)(a): up to the notice the rights and liabilities remain those of a minor, so the share is liable and the person is not.', mistake: 'Thought an opted-out person is free of all earlier acts or personally liable for them.', why: 'The position up to the notice is that of a minor.' },
      { id: 'out-f', text: 'If {x} had supplied the goods before the notice, {x} could have held {m} personally liable.', answer: false, reason: 'Section 30(8)(a): up to the notice the rights and liabilities remain those of a minor, so the share is liable and the person is not.', mistake: 'Thought an opted-out person is free of all earlier acts or personally liable for them.', why: 'The position up to the notice is that of a minor.' },
    ],
  },
];

export const setCaseMinorTemplate = bankSet({
  id: 'L16.set-case-minor',
  conceptId: 'c6',
  difficulty: 'complex',
  cases: MINOR_SET,
  key: {
    silent: ['Yes: {m} became a partner on the expiry of the six months.', 'Yes: a person who becomes a partner is personally liable for acts of the firm since admission to the benefits.'],
    out: ['No: {m} gave public notice within six months electing not to become a partner.', 'No: the share is not liable for acts of the firm done after the date of the notice.'],
  },
  variationKey: { 'silent-t': true, 'silent-f': false, 'out-t': true, 'out-f': false },
  hints: ['Decide first whether the person became a partner, from the notice or the lack of it.', 'Then apply Section 30(7) or Section 30(8) to the date of the act.'],
});

const MINOR_LONG: LongCase[] = [
  {
    id: 'silent',
    text: '{m} was admitted to the benefits of {firm} as a minor, with the consent of all the partners, and always knew of it. While {m} was a minor, the firm bought {goods} worth {amt} from {x} on credit. {m} attained majority eight months ago and has given no public notice. {x} is unpaid and sues {m} personally.\n\nAdvise {m}. What would be your answer if {m} had given public notice within six months of attaining majority, electing not to become a partner?',
    provision: 'Under Section 30(5), within six months of attaining majority or of obtaining knowledge of the admission, whichever date is later, such a person may give public notice of electing to become or not to become a partner, and if no notice is given, the person becomes a partner on the expiry of the six months. Under Section 30(7)(a), a person who becomes a partner is personally liable to third parties for all acts of the firm done since admission to the benefits. Under Section 30(8)(a), one who elects not to become a partner keeps the rights and liabilities of a minor up to the date of the notice.',
    facts: '{m} knew of the admission all along, and more than six months have passed since majority with no public notice, so {m} became a partner on the expiry of the six months. The debt to {x} arose after {m} was admitted to the benefits.',
    conclusion: '{m} is personally liable to {x} for the {amt}, though the debt arose while {m} was a minor.',
    variation: 'With a public notice in time, {m} would not have become a partner, and under Sections 30(3) and 30(8)(a) the position up to the notice would be that of a minor: the share is liable, but not the person.',
    variationConclusion: '{m} would then not be personally liable to {x}, and {x} could reach only {m}’s share in the firm.',
  },
  {
    id: 'sue',
    text: '{m}, a minor, was admitted to the benefits of {firm} with the consent of all the partners. {m} believes the profit credited for the year is too low, and wishes to sue the partners for an account and for payment of {m}’s share while remaining with the firm.\n\nCan {m} do so? What would be your answer if {m} were severing the connection with the firm?',
    provision: 'Under Section 30(2), a minor admitted to the benefits has a right to the agreed share of the property and profits, and may have access to and inspect and copy any of the accounts of the firm. Under Section 30(4), the minor may not sue the partners for an account or payment of a share of the property or profits, save when severing the connection with the firm; the share is then determined by a valuation.',
    facts: '{m} remains with the firm and is not severing the connection, so Section 30(4) bars the suit. {m} may still inspect and copy the accounts under Section 30(2).',
    conclusion: '{m} cannot sue the partners for an account or for payment of the share while remaining with the firm.',
    variation: 'The bar in Section 30(4) lifts when the minor severs the connection with the firm, and the share is then settled by a valuation.',
    variationConclusion: '{m} could then sue the partners for an account and for payment of the share.',
  },
];

export const longCaseMinorTemplate = bankLongCase({
  id: 'L16.long-case-minor',
  conceptId: 'c6',
  difficulty: 'complex',
  cases: MINOR_LONG,
  key: {
    silent: [/Section 30\(5\).*Section 30\(7\)\(a\)/, /^Conclusion: \S+ is personally liable/, /^Variation conclusion: \S+ would then not be personally liable/],
    sue: [/Section 30\(4\)/, /^Conclusion: \S+ cannot sue/, /^Variation conclusion: \S+ could then sue/],
  },
  hints: ['State the rule in Section 30 that fits the question, with its sub-section.', 'Apply it to the facts, conclude, then do the same for the changed facts.'],
});

// ---------------------------------------------------------------- mcq: incoming and outgoing partners (c7)

const MOVES: McqScenario[] = [
  {
    id: 'introduce',
    text: '{a} and {b} want to bring {y} into {firm} as a partner. {c}, the third partner, refuses.',
    answer: '{y} cannot be introduced: the consent of all the existing partners is needed.',
    wrong: [
      err('{y} can be introduced by the majority of the partners.', 'Applied the majority rule.', 'Section 31(1) asks for the consent of all the existing partners.', true),
      err('{y} can be introduced if {y} pays in capital.', 'Thought capital buys entry.', 'Capital does not replace consent.'),
      err('{y} can be introduced, and {c} must then retire.', 'Forced the objector out.', 'The objection stops the entry.'),
    ],
    rule: 'Section 31(1): subject to contract between the partners and to Section 30, no person shall be introduced as a partner into a firm without the consent of all the existing partners.',
  },
  {
    id: 'old-debt',
    text: '{y} joins {firm} as a partner on 1 April. {x} claims {amt} from {y} for goods supplied to the firm in the January before that.',
    answer: '{y} is not liable for an act of the firm done before becoming a partner.',
    wrong: [
      err('{y} is liable, as every partner is liable for all the debts of the firm.', 'Left out the words about the time of the act.', 'Section 25 covers acts done while a partner; Section 31(2) protects the incoming partner.', true),
      err('{y} is liable for a share of the debt.', 'Gave the incoming partner a share of old debts.', 'Section 31(2) says no liability arises by joining.'),
      err('{y} is liable if the debt is still unpaid on the date of joining.', 'Looked at when the debt is paid.', 'The date of the act decides.'),
    ],
    rule: 'Section 31(2): subject to Section 30, a person introduced as a partner does not thereby become liable for any act of the firm done before becoming a partner.',
  },
  {
    id: 'no-notice',
    text: '{c} retires from {firm}, and no public notice of the retirement is given. {x}, who knew {c} as a partner, later supplies goods worth {amt} to the firm on credit.',
    answer: '{c} is liable to {x}, because no public notice of the retirement was given.',
    wrong: [
      err('{c} is not liable, because the act was done after the retirement.', 'Thought retirement alone ends liability.', 'Section 32(3): liability continues until public notice is given.', true),
      err('{c} is not liable, because the other partners knew of the retirement.', 'Looked to what the partners knew.', 'Public notice is what counts.'),
      err('{c} is liable for only a share of the debt.', 'Limited the liability to a share.', 'A retired partner remains liable as a partner.'),
    ],
    rule: 'Section 32(3): notwithstanding retirement, a retired partner and the partners continue to be liable as partners to third parties for any act which would have been an act of the firm if done before the retirement, until public notice is given.',
  },
  {
    id: 'stranger',
    text: '{c} retires from {firm}, and no public notice is given. {x}, who has never heard of {c} and did not know that {c} had been a partner, then deals with the firm for the first time.',
    answer: '{c} is not liable to {x}, who did not know that {c} was a partner.',
    wrong: [
      err('{c} is liable, because no public notice was given.', 'Forgot the proviso.', 'Section 32(3) proviso protects a retired partner against one who deals without knowing of the partnership.', true),
      err('{c} is liable, because a retired partner is liable to all creditors for a year.', 'Invented a period.', 'The Act gives no such period.'),
      err('{c} is liable only if the firm cannot pay.', 'Treated the liability as a fall-back.', 'There is no liability here.'),
    ],
    rule: 'Proviso to Section 32(3): a retired partner is not liable to any third party who deals with the firm without knowing that the person was a partner.',
  },
  {
    id: 'discharged',
    text: 'Before {c} retired from {firm}, the firm owed {x} {amt}. {x}, {c} and the partners of the reconstituted firm agree that {x} will look only to the reconstituted firm for that debt.',
    answer: '{c} is discharged, by an agreement with {x} and the reconstituted firm.',
    wrong: [
      err('{c} stays liable, because the debt arose before retirement.', 'Thought the liability can never end.', 'Section 32(2) allows a discharge by such an agreement.', true),
      err('{c} is discharged only if {x} is paid in full by the firm.', 'Required payment first.', 'The agreement itself discharges.'),
      err('{c} is discharged only by public notice.', 'Mixed up the notice and the agreement.', 'Public notice deals with later acts, not earlier debts.'),
    ],
    rule: 'Section 32(2): a retiring partner may be discharged from liability to a third party for acts of the firm done before retirement by an agreement with that third party and the partners of the reconstituted firm.',
  },
  {
    id: 'death',
    text: 'The agreement of {firm} says that the firm is not dissolved by the death of a partner. {b} dies. A month later the firm buys goods worth {amt} from {x} and does not pay.',
    answer: '{b}’s estate is not liable for an act of the firm done after the death.',
    wrong: [
      err('{b}’s estate is liable, as no public notice of the death was given.', 'Applied the notice rule to a death.', 'Section 35 needs no notice.', true),
      err('{b}’s estate is liable for a share of the debt.', 'Gave the estate a share of later debts.', 'Section 35 says not liable.'),
      err('{b}’s estate is liable until the accounts are settled.', 'Invented a time limit.', 'Liability stops with the death.'),
    ],
    rule: 'Section 35: where under a contract between the partners the firm is not dissolved by the death of a partner, the estate of the deceased partner is not liable for any act of the firm done after the death.',
  },
  {
    id: 'at-will',
    text: '{firm} is a partnership at will. {c} gives written notice to all the other partners of the intention to retire. {a} objects.',
    answer: '{c} may retire by the written notice, without {a}’s consent.',
    wrong: [
      err('{c} may retire only with the consent of all the other partners.', 'Forgot the rule for a partnership at will.', 'Section 32(1)(c) allows retirement by written notice in a partnership at will.', true),
      err('{c} may retire only if the partnership agreement says so.', 'Required an express term.', 'Section 32(1) gives three separate routes.'),
      err('{c} may not retire until the firm is closed.', 'Thought a partner is tied in.', 'A partner may retire.'),
    ],
    rule: 'Section 32(1)(c): where the partnership is at will, a partner may retire by giving notice in writing to all the other partners of the intention to retire.',
  },
];

const MOVES_KEY: Record<string, string> = {
  introduce: '{y} cannot be introduced: the consent of all the existing partners is needed.',
  'old-debt': '{y} is not liable for an act of the firm done before becoming a partner.',
  'no-notice': '{c} is liable to {x}, because no public notice of the retirement was given.',
  stranger: '{c} is not liable to {x}, who did not know that {c} was a partner.',
  discharged: '{c} is discharged, by an agreement with {x} and the reconstituted firm.',
  death: '{b}’s estate is not liable for an act of the firm done after the death.',
  'at-will': '{c} may retire by the written notice, without {a}’s consent.',
};

export const mcqIncomingOutgoingTemplate = bankMcq({
  id: 'L16.mcq-incoming-outgoing',
  conceptId: 'c7',
  difficulty: 'medium',
  ask: 'What is the position under the Act?',
  scenarios: MOVES,
  key: MOVES_KEY,
  conventions: [SILENT],
  hints: ['Fix the date of the act against the date the person came in or went out.', 'For a retired partner, ask whether public notice was given and whether the third party knew of the partnership.'],
});

const TRANSFERS: McqScenario[] = [
  {
    id: 'interfere',
    text: '{c}, a partner in {firm}, sells {c}’s interest in the firm to {y} for {amt}. The firm carries on, and {y} demands a say in how the business is run.',
    answer: '{y} may not interfere in the conduct of the business, and is entitled only to {c}’s share of the profits.',
    wrong: [
      err('{y} takes {c}’s place as a partner, with all {c}’s rights.', 'Treated the buyer of a share as a partner.', 'Section 29(1): while the firm carries on, the transferee gets only the share of profits.', true),
      err('{y} may take part in the business once the full price has been paid.', 'Thought the price buys a right to manage.', 'Section 29(1) bars interference, whatever was paid.'),
      err('{y} gets nothing at all until the firm is dissolved.', 'Took away the right to profits.', 'Section 29(1) gives the transferee the transferring partner’s share of profits.'),
    ],
    rule: 'Section 29(1): a transfer of a partner’s interest does not entitle the transferee, during the continuance of the firm, to interfere in the conduct of the business, but entitles the transferee to receive the share of profits of the transferring partner.',
  },
  {
    id: 'accounts',
    text: '{c}, a partner in {firm}, mortgages {c}’s interest in the firm to {y}, a lender. The firm carries on. {y} thinks that the profit declared is too low and asks for accounts and to inspect the books.',
    answer: '{y} may neither require accounts nor inspect the books, and must accept the account of profits agreed by the partners.',
    wrong: [
      err('{y} may require accounts and inspect the books, as the interest is mortgaged to {y}.', 'Gave a transferee the rights of a partner.', 'Section 29(1): a transfer by mortgage gives neither right during the continuance of the firm.', true),
      err('{y} may require accounts, but may not inspect the books.', 'Split the two rights.', 'Section 29(1) withholds both.'),
      err('{y} may have the profit fixed afresh by a valuer of {y}’s choice.', 'Let the transferee reopen the profit.', 'Section 29(1): the transferee accepts the account of profits agreed by the partners.'),
    ],
    rule: 'Section 29(1): during the continuance of the firm the transferee may not require accounts or inspect the books, and shall accept the account of profits agreed to by the partners.',
  },
  {
    id: 'retires',
    text: '{c}, a partner in {firm}, transfers {c}’s interest in the firm to {y}. Two years later {c} retires from the firm.',
    answer: '{y} may claim from the remaining partners the share of the assets due to {c}, with an account to find that share.',
    wrong: [
      err('{y} has no claim on the assets, because {y} was never a partner.', 'Stopped at the rule for a going firm.', 'Section 29(2) gives the transferee the share of the assets once the transferring partner ceases to be a partner.', true),
      err('{y} becomes a partner in place of {c} on the retirement.', 'Made the transferee a partner.', 'A new partner needs the consent of all the partners.'),
      err('{y} may claim only the profits of the year of the retirement.', 'Stopped at the share of profits.', 'Section 29(2) reaches the share of the assets.'),
    ],
    rule: 'Section 29(2): if the firm is dissolved or the transferring partner ceases to be a partner, the transferee may receive from the remaining partners the share of the assets to which the transferring partner is entitled, and an account to ascertain that share.',
  },
  {
    id: 'consent',
    text: '{a} transfers the whole of {a}’s interest in {firm} to {y} and tells the other partners that {y} is now a partner. {b} and {c} do not agree.',
    answer: '{y} takes the interest but is not a partner, as a new partner needs the consent of all the partners.',
    wrong: [
      err('{y} is a partner, because a share is transferable like any other property.', 'Took a transfer of the share as entry to the firm.', 'Section 31(1): no one is introduced as a partner without the consent of all the existing partners.', true),
      err('The transfer is void, because a partner can never transfer an interest in a firm.', 'Thought a share cannot be transferred.', 'Section 29 deals with such a transfer: the transferee takes the rights it gives.'),
      err('{y} is a partner for the old debts of the firm only.', 'Split the position.', 'The transferee is not a partner at all.'),
    ],
    rule: 'Section 29 lets a partner transfer an interest in the firm, but under Section 31(1) no person is introduced as a partner without the consent of all the existing partners.',
  },
];

const TRANSFERS_KEY: Record<string, string> = {
  interfere: '{y} may not interfere in the conduct of the business, and is entitled only to {c}’s share of the profits.',
  accounts: '{y} may neither require accounts nor inspect the books, and must accept the account of profits agreed by the partners.',
  retires: '{y} may claim from the remaining partners the share of the assets due to {c}, with an account to find that share.',
  consent: '{y} takes the interest but is not a partner, as a new partner needs the consent of all the partners.',
};

export const mcqShareTransferTemplate = bankMcq({
  id: 'L16.mcq-share-transfer',
  conceptId: 'c7',
  difficulty: 'medium',
  ask: 'What is the position under the Act?',
  scenarios: TRANSFERS,
  key: TRANSFERS_KEY,
  conventions: [SILENT],
  hints: ['Section 29 separates what a transferee gets while the firm carries on from what the transferee gets when it is dissolved or the transferring partner leaves.', 'Only the consent of all the partners makes a transferee a partner.'],
});

const MOVES_TF: TfEntry[] = [
  { id: 'notice-by', text: 'Public notice of the retirement of {c} from {firm} may be given by {c} or by any partner of the reconstituted firm.', answer: true, reason: 'Section 32(4): notices under Section 32(3) may be given by the retired partner or by any partner of the reconstituted firm.', mistake: 'Thought only the firm can give it.', why: 'The retired partner may give it too.' },
  { id: 'insolvent', text: 'A partner of {firm} who is adjudicated an insolvent ceases to be a partner on the date of the order of adjudication.', answer: true, reason: 'Section 34(1): the partner ceases to be a partner on the date on which the order of adjudication is made, whether or not the firm is thereby dissolved.', mistake: 'Thought the partner stays until the debts are settled.', why: 'The date of the order decides.' },
  { id: 'guarantee', text: 'A continuing guarantee given to {firm} is, unless agreed otherwise, revoked as to future transactions from the date of any change in the firm’s constitution.', answer: true, reason: 'Section 38: in the absence of agreement to the contrary, such a guarantee is revoked as to future transactions from the date of any change in the constitution of the firm.', mistake: 'Thought a guarantee outlives every change in the firm.', why: 'The guarantor agreed to back the firm as it then was.' },
  { id: 'implied-discharge', text: 'The discharge of {c}, a retired partner of {firm}, from an old debt to {x} may be implied by a course of dealing between {x} and the reconstituted firm after {x} knew of the retirement.', answer: true, reason: 'Section 32(2): the agreement may be implied by a course of dealing between the third party and the reconstituted firm after the third party had knowledge of the retirement.', mistake: 'Thought only a written release will do.', why: 'A course of dealing may imply the agreement.' },
  { id: 'after-change', text: 'When {y} joins {firm} as a partner, the mutual rights and duties of the partners stay, as far as may be, as they were before the change, unless the partners agree otherwise.', answer: true, reason: 'Section 17(a): subject to contract, the mutual rights and duties of the partners in the reconstituted firm remain the same as they were immediately before the change, as far as may be.', mistake: 'Thought every change in the firm wipes out the old terms.', why: 'The old terms carry on in the reconstituted firm.' },
  { id: 'after-term', text: '{firm} was formed for a fixed term of three years and carries on after the term ends. Unless the partners agree otherwise, their mutual rights and duties stay as they were, so far as these fit a partnership at will.', answer: true, reason: 'Section 17(b): subject to contract, the mutual rights and duties remain the same as before the expiry, so far as consistent with the incidents of partnership at will.', mistake: 'Thought the old terms end with the term.', why: 'The old terms carry on, so far as they fit a partnership at will.' },
  { id: 'old-acts', text: '{y}, on joining {firm} as a partner, becomes liable for all acts of the firm done before joining.', answer: false, reason: 'Section 31(2): a person introduced as a partner does not thereby become liable for any act of the firm done before becoming a partner.', mistake: 'Thought a new partner takes on the old debts.', why: 'Joining alone creates no liability for the past.' },
  { id: 'retire-ends', text: 'Once {c} retires from {firm}, {c} can never be liable for acts done after the retirement, whether or not public notice is given.', answer: false, reason: 'Section 32(3): the retired partner stays liable to third parties until public notice of the retirement is given, except to one who did not know of the partnership.', mistake: 'Thought retirement alone ends liability.', why: 'Public notice is what ends it.' },
  { id: 'old-debts-end', text: 'Public notice of {c}’s retirement from {firm} ends {c}’s liability for debts incurred before the retirement.', answer: false, reason: 'Public notice under Section 32(3) deals with later acts; earlier liability ends only by an agreement under Section 32(2).', mistake: 'Treated the notice as a discharge.', why: 'The notice looks forward only.' },
  { id: 'new-venture', text: 'If {firm}, formed for one undertaking, takes up another, the partners have no mutual rights or duties in the new undertaking unless they make a fresh contract.', answer: false, reason: 'Section 17(c): subject to contract, the mutual rights and duties in respect of the other undertakings are the same as those in respect of the original one.', mistake: 'Thought a new undertaking needs a new contract.', why: 'The rights and duties for the first undertaking carry over.' },
  { id: 'transfer-partner', text: 'When {c} transfers {c}’s interest in {firm} to {y}, {y} becomes a partner in place of {c}.', answer: false, reason: 'Section 29(1) gives the transferee only the share of profits while the firm carries on, and under Section 31(1) a new partner needs the consent of all the existing partners.', mistake: 'Took a transfer of the share as entry to the firm.', why: 'A transferee is not a partner.' },
  { id: 'majority-entry', text: 'Unless the partners have agreed otherwise, the majority of the partners of {firm} may bring in a new partner.', answer: false, reason: 'Section 31(1): subject to contract and to Section 30, no person shall be introduced as a partner without the consent of all the existing partners.', mistake: 'Applied the majority rule.', why: 'All must consent.' },
];

const MOVES_TF_KEY: Record<string, boolean> = { 'notice-by': true, insolvent: true, guarantee: true, 'implied-discharge': true, 'after-change': true, 'after-term': true, 'old-acts': false, 'retire-ends': false, 'old-debts-end': false, 'new-venture': false, 'transfer-partner': false, 'majority-entry': false };

export const tfOutgoingTemplate = bankTf({
  id: 'L16.tf-outgoing',
  conceptId: 'c7',
  difficulty: 'medium',
  entries: MOVES_TF,
  key: MOVES_TF_KEY,
  version: 2,
  hints: ['Section 17 deals with a change in the firm and Section 29 with a transfer of a share; Section 31 deals with coming in; Sections 32, 34 and 35 deal with going out; Section 38 deals with a continuing guarantee.'],
});

// ---------------------------------------------------------------- expulsion (c8)

const POWER = 'The partnership agreement of {firm}, whose partners are {a}, {b} and {c}, says that the majority of the partners may expel a partner for taking the firm’s money.';

const EXPEL_YES_WRONG = [
  err('Yes: the majority of the partners may always expel a partner.', 'Treated expulsion as an ordinary matter for the majority.', 'Section 33(1): a majority may expel only in the exercise, in good faith, of powers given by contract.', true),
  err('Yes: the other partners have lost trust, and that is enough.', 'Took loss of trust as a ground in itself.', 'The Act asks for a power in the contract, used in good faith.'),
  err('Yes: a partner who is voted out has no remedy.', 'Thought the vote settles everything.', 'An expulsion outside Section 33(1) is null and void.'),
];

const EXPEL: McqScenario[] = [
  {
    id: 'no-power',
    text: 'The partnership agreement of {firm}, whose partners are {a}, {b} and {c}, gives no power to expel a partner. After a quarrel, {a} and {b} vote to expel {c}.',
    answer: 'No: there is no power of expulsion in the contract between the partners.',
    wrong: EXPEL_YES_WRONG,
    rule: 'Section 33(1): a partner may not be expelled by any majority of the partners, save in the exercise in good faith of powers conferred by contract between the partners. Here no such power exists.',
  },
  {
    id: 'bad-faith',
    text: `${POWER} {c} has taken nothing, but refuses to sell {c}’s share cheaply to {a} and {b}. They accuse {c} of taking money, and vote to expel {c}, to get the share.`,
    answer: 'No: the power was not exercised in good faith.',
    wrong: EXPEL_YES_WRONG,
    rule: 'Section 33(1): the power must be exercised in good faith. {a} and {b} used it for their own gain, not in the interest of the firm.',
  },
  {
    id: 'no-hearing',
    text: `${POWER} {a} and {b} hear a rumour that {c} has taken money from the firm, and vote to expel {c} the same day without telling {c} or hearing {c}.`,
    answer: 'No: an expulsion without notice or a hearing is not in good faith.',
    wrong: EXPEL_YES_WRONG,
    rule: 'Section 33(1): the power must be exercised in good faith, and that calls for notice to the partner and a chance to be heard, in the interest of the firm.',
  },
  {
    id: 'valid',
    text: `${POWER} An audit shows that {c} has taken {small} from the firm. {a} and {b} give {c} notice and hear {c}’s explanation, and then in the interest of the firm vote to expel {c}.`,
    answer: 'Yes: a power in the contract was exercised by the majority in good faith.',
    wrong: [
      err('No: a partner can never be expelled from a firm.', 'Thought expulsion is impossible.', 'Section 33(1) allows it through a power in the contract used in good faith.', true),
      err('No: every partner, including {c}, must agree to the expulsion.', 'Required the expelled partner’s consent.', 'The contract gives the power to the majority.'),
      err('No: only a court can expel a partner.', 'Sent the matter to a court.', 'The partners may use the contractual power themselves.'),
    ],
    rule: 'Section 33(1): all the conditions are met: a power in the contract, exercised by the majority, in good faith, in the interest of the firm and after notice and a hearing.',
  },
];

const EXPEL_KEY: Record<string, string> = {
  'no-power': 'No: there is no power of expulsion in the contract between the partners.',
  'bad-faith': 'No: the power was not exercised in good faith.',
  'no-hearing': 'No: an expulsion without notice or a hearing is not in good faith.',
  valid: 'Yes: a power in the contract was exercised by the majority in good faith.',
};

export const mcqExpulsionTemplate = bankMcq({
  id: 'L16.mcq-expulsion',
  conceptId: 'c8',
  difficulty: 'medium',
  ask: 'Is the expulsion valid?',
  scenarios: EXPEL,
  key: EXPEL_KEY,
  conventions: [SILENT],
  version: 2,
  hints: ['Is there a power to expel in the contract between the partners?', 'Was it used in good faith: in the firm’s interest, with notice and a chance to be heard?'],
});

const EXPEL_TF: TfEntry[] = [
  { id: 'rule', text: 'A partner of {firm} may be expelled by a majority of the partners only in the exercise, in good faith, of powers conferred by contract between the partners.', answer: true, reason: 'Section 33(1) states exactly this rule.', mistake: 'Thought a majority may always expel.', why: 'A power in the contract and good faith are both needed.' },
  { id: 'no-power', text: 'If the contract between the partners of {firm} gives no power of expulsion, the majority cannot expel {c}.', answer: true, reason: 'Section 33(1) allows expulsion by a majority only in the exercise of powers conferred by contract.', mistake: 'Thought the Act itself gives the power.', why: 'The power must come from the contract.' },
  { id: 'liability', text: '{c}, expelled from {firm}, stays liable to third parties for acts of the firm until public notice of the expulsion is given.', answer: true, reason: 'Section 33(2) applies Sections 32(2), 32(3) and 32(4) to an expelled partner as if a retired partner.', mistake: 'Thought expulsion ends all liability at once.', why: 'An expelled partner is treated like a retired one.' },
  { id: 'always', text: 'The majority of the partners of {firm} may expel {c} whenever they think fit, as expulsion is an ordinary matter.', answer: false, reason: 'Section 33(1): a partner may not be expelled by any majority, save in the exercise in good faith of powers conferred by contract.', mistake: 'Treated expulsion as an ordinary matter.', why: 'Section 33(1) sets a stricter rule.' },
  { id: 'faith-optional', text: 'A power to expel in the contract of {firm} may be used for any reason, as good faith is not needed.', answer: false, reason: 'Section 33(1) requires the power to be exercised in good faith.', mistake: 'Stopped at the existence of the power.', why: 'Good faith is a separate requirement.' },
  { id: 'no-notice-needed', text: 'When {c} is expelled from {firm}, no public notice is needed to protect {c} against later acts of the firm.', answer: false, reason: 'Section 33(2) applies Section 32(3) to an expelled partner, so liability to third parties continues until public notice.', mistake: 'Thought expulsion ends all liability at once.', why: 'An expelled partner is treated like a retired one.' },
];

const EXPEL_TF_KEY: Record<string, boolean> = { rule: true, 'no-power': true, liability: true, always: false, 'faith-optional': false, 'no-notice-needed': false };

export const tfExpulsionTemplate = bankTf({
  id: 'L16.tf-expulsion',
  conceptId: 'c8',
  difficulty: 'easy',
  entries: EXPEL_TF,
  key: EXPEL_TF_KEY,
  hints: ['Section 33(1) sets the conditions for expulsion; Section 33(2) sets what follows.'],
});

const CONDITION_ASK = 'Which requirement of Section 33(1) is missing?';
const NO_POWER = 'A power of expulsion in the contract between the partners.';
const NO_FAITH = 'Exercise of the power in good faith.';
const REQ_WRONG = (right: string) => [
  err(right === NO_POWER ? NO_FAITH : NO_POWER, right === NO_POWER ? 'Looked at the motive before asking whether any power exists.' : 'Missed that the contract does give the power.', right === NO_POWER ? 'The first question is whether the contract gives the power at all, and it does not.' : 'The contract gives the power; the fault lies in how it was used.', true),
  err('The consent of the partner who is expelled.', 'Required the expelled partner’s consent.', 'The Act does not ask for it.'),
  err('The approval of a court.', 'Sent the matter to a court.', 'The Act does not ask for it.'),
];

const EXPEL_SET: SetCase[] = [
  {
    id: 'no-power',
    text: '{a}, {b} and {c} are partners in {firm}. Their agreement gives no power to expel a partner. After a dispute about the firm’s policy, {a} and {b} pass a resolution expelling {c} and tell {c} to stay away.',
    parts: [
      { ask: CONDITION_ASK, answer: NO_POWER, wrong: REQ_WRONG(NO_POWER), explain: 'The agreement gives no power to expel, so the first requirement of Section 33(1) fails.' },
      {
        ask: 'Is {c} still a partner?',
        answer: 'Yes: the expulsion is null and void, and {c} remains a partner.',
        wrong: [
          err('No: the majority has expelled {c}.', 'Treated expulsion as a matter for the majority.', 'Section 33(1) bars expulsion by a majority without a power in the contract.', true),
          err('No: {c} must accept the decision and retire.', 'Forced a retirement.', 'Retirement needs one of the routes in Section 32(1).'),
          err('No: {c} is a partner only for the old debts of the firm.', 'Split the position.', 'The resolution has no effect at all.'),
        ],
        explain: 'An expulsion outside Section 33(1) is null and void, so {c} remains a partner.',
      },
    ],
    variation: [
      { id: 'np-t', text: 'If the agreement had given the majority a power to expel, and {a} and {b} had used it in good faith after hearing {c}, the expulsion could be valid.', answer: true, reason: 'Section 33(1) allows expulsion by a majority in the exercise, in good faith, of powers conferred by contract.', mistake: 'Thought a partner can never be expelled.', why: 'The Act allows it on these conditions.' },
      { id: 'np-f', text: 'Even if the agreement had given the majority a power to expel, and {a} and {b} had used it in good faith after hearing {c}, the expulsion could not be valid.', answer: false, reason: 'Section 33(1) allows expulsion by a majority in the exercise, in good faith, of powers conferred by contract.', mistake: 'Thought a partner can never be expelled.', why: 'The Act allows it on these conditions.' },
    ],
  },
  {
    id: 'bad-faith',
    text: '{a}, {b} and {c} are partners in {firm}. Their agreement allows the majority to expel a partner for serious misconduct. {c} has done nothing wrong, but {a} and {b} want {c}’s share for {y}, a relative of {a}. Without telling {c}, they pass a resolution expelling {c} for misconduct.',
    parts: [
      { ask: CONDITION_ASK, answer: NO_FAITH, wrong: REQ_WRONG(NO_FAITH), explain: 'The contract gives the power, but it was used for a private end, without notice or a hearing, so it was not used in good faith.' },
      {
        ask: 'Is {c} still a partner?',
        answer: 'Yes: the expulsion is null and void, and {c} remains a partner.',
        wrong: [
          err('No: the contract gives the power, so the resolution stands.', 'Stopped at the existence of the power.', 'Section 33(1) also needs good faith.', true),
          err('No: {c} is out, but may claim damages.', 'Thought bad faith only sounds in money.', 'An expulsion in bad faith is null and void.'),
          err('No: the majority’s reasons cannot be questioned.', 'Put the majority beyond question.', 'Good faith is a test the expulsion must pass.'),
        ],
        explain: 'An expulsion that is not in good faith is outside Section 33(1), and so null and void.',
      },
    ],
    variation: [
      { id: 'bf-t', text: 'If {c} had in fact committed serious misconduct, and {a} and {b} had given notice and heard {c} before voting in the firm’s interest, the expulsion could be valid.', answer: true, reason: 'The power would then be exercised in good faith: in the firm’s interest, with notice and a hearing (Section 33(1)).', mistake: 'Thought the first bad motive taints every later expulsion.', why: 'On these facts every requirement would be met.' },
      { id: 'bf-f', text: 'Even if {c} had in fact committed serious misconduct, and {a} and {b} had given notice and heard {c} before voting in the firm’s interest, the expulsion could not be valid.', answer: false, reason: 'The power would then be exercised in good faith: in the firm’s interest, with notice and a hearing (Section 33(1)).', mistake: 'Thought a partner can never be expelled.', why: 'On these facts every requirement would be met.' },
    ],
  },
];

export const setCaseExpulsionTemplate = bankSet({
  id: 'L16.set-case-expulsion',
  conceptId: 'c8',
  difficulty: 'complex',
  cases: EXPEL_SET,
  key: {
    'no-power': [NO_POWER, 'Yes: the expulsion is null and void, and {c} remains a partner.'],
    'bad-faith': [NO_FAITH, 'Yes: the expulsion is null and void, and {c} remains a partner.'],
  },
  variationKey: { 'np-t': true, 'np-f': false, 'bf-t': true, 'bf-f': false },
  conventions: [SILENT],
  version: 2,
  hints: ['Look for a power in the contract first.', 'Then test how it was used: in the firm’s interest, with notice and a chance to be heard.'],
});

const EXPEL_LONG: LongCase[] = [
  {
    id: 'no-power',
    text: '{a}, {b} and {c} are partners in {firm}. The partnership deed is silent on expulsion. {c} often disagrees with the others about the firm’s prices, so {a} and {b} pass a resolution expelling {c} from the firm.\n\nIs the expulsion valid? What would be your answer if the deed gave the majority a power to expel a partner, and {a} and {b} used it in good faith for {c}’s proved dishonesty, after notice and a hearing?',
    provision: 'Under Section 33(1), a partner may not be expelled from a firm by any majority of the partners, save in the exercise in good faith of powers conferred by contract between the partners. So the power must exist in the contract, it must be exercised by the majority, and it must be exercised in good faith.',
    facts: 'The deed gives no power of expulsion, so {a} and {b} had nothing to exercise, though they are a majority. Disagreement about prices cannot supply the power.',
    conclusion: 'The expulsion is not valid: it is null and void, and {c} remains a partner.',
    variation: 'The deed would give the power, the majority would exercise it, and proved dishonesty with notice and a hearing shows good faith in the interest of the firm, so every requirement of Section 33(1) would be met.',
    variationConclusion: 'The expulsion would then be valid.',
  },
  {
    id: 'bad-faith',
    text: '{a}, {b} and {c} are partners in {firm}. The partnership deed allows the majority to expel a partner for acting against the firm’s interest. {c} has done no such thing, but {a} and {b} want to remove {c} so that they can divide {c}’s profit share. Without any notice to {c}, they vote to expel {c}.\n\nIs the expulsion valid? What would be your answer if {c} had in fact been diverting the firm’s customers to a rival, and {a} and {b} had given {c} notice and a hearing before voting?',
    provision: 'Under Section 33(1), a partner may not be expelled from a firm by any majority of the partners, save in the exercise in good faith of powers conferred by contract between the partners. Good faith calls for action in the interest of the partnership, with notice to the partner and a chance to be heard.',
    facts: 'The deed gives the power and {a} and {b} are a majority, but they acted to gain {c}’s profit share, not in the firm’s interest, and gave no notice or hearing. The power was not exercised in good faith.',
    conclusion: 'The expulsion is not valid: it is null and void, and {c} remains a partner.',
    variation: 'Diverting customers would be acting against the firm’s interest, and notice and a hearing would show good faith, so the deed’s power would be exercised as Section 33(1) requires.',
    variationConclusion: 'The expulsion would then be valid.',
  },
];

export const longCaseExpulsionTemplate = bankLongCase({
  id: 'L16.long-case-expulsion',
  conceptId: 'c8',
  difficulty: 'complex',
  cases: EXPEL_LONG,
  key: {
    'no-power': [/Section 33\(1\)/, /^Conclusion: The expulsion is not valid/, /^Variation conclusion: The expulsion would then be valid/],
    'bad-faith': [/Section 33\(1\).*Good faith/, /^Conclusion: The expulsion is not valid/, /^Variation conclusion: The expulsion would then be valid/],
  },
  version: 2,
  hints: ['State Section 33(1) and its requirements.', 'Test the facts against each requirement, conclude, then do the same for the changed facts.'],
});

// ---------------------------------------------------------------- the outgoing partner's competing business (c9)

const COMPETE: McqScenario[] = [
  {
    id: 'compete',
    text: '{c} retires from {firm}, which deals in {goods}, and opens a shop selling {goods} in the same town. {c} advertises it in the local paper. There is no agreement restraining {c}.',
    answer: 'Yes: an outgoing partner may carry on a competing business and advertise it.',
    wrong: [
      err('No: a former partner may never compete with the firm.', 'Thought the duty not to compete survives leaving.', 'Section 36(1): an outgoing partner may carry on a competing business.', true),
      err('No: {c} may compete but may not advertise.', 'Cut the right down.', 'Section 36(1) allows advertising too.'),
      err('No: {c} needs the firm’s consent to compete.', 'Required consent.', 'The right comes from Section 36(1).'),
    ],
    rule: 'Section 36(1): an outgoing partner may carry on a business competing with that of the firm and may advertise such business.',
  },
  {
    id: 'name',
    text: '{c} retires from {firm} and opens a competing shop under the name "{firm}". There is no agreement allowing this.',
    answer: 'No: an outgoing partner may not use the firm name.',
    wrong: [
      err('Yes: {c} helped build that name, and may use it.', 'Thought a former partner owns a share of the name.', 'Section 36(1)(a): subject to contract, an outgoing partner may not use the firm name.', true),
      err('Yes: any outgoing partner may compete in any way.', 'Forgot the three limits.', 'Section 36(1) lists what may not be done.'),
      err('Yes: if {c} pays the firm for the use of the name.', 'Thought payment alone gives the right.', 'A contract is needed, not a one-sided payment.'),
    ],
    rule: 'Section 36(1)(a): subject to contract, an outgoing partner may not use the firm name.',
  },
  {
    id: 'represent',
    text: '{c} retires from {firm} and opens a competing shop, telling the public that it is the same business as that of the firm, moved to a new address.',
    answer: 'No: an outgoing partner may not represent carrying on the business of the firm.',
    wrong: [
      err('Yes: {c} may describe the shop in any way, being free to compete.', 'Thought the right to compete has no limit.', 'Section 36(1)(b) bars this.', true),
      err('Yes: the statement is only advertising, which is allowed.', 'Stretched the right to advertise.', 'Advertising the new business is allowed; passing it off as the firm’s business is not.'),
      err('Yes: the firm has a remedy only if its sales fall.', 'Required proof of loss.', 'The bar does not depend on loss.'),
    ],
    rule: 'Section 36(1)(b): subject to contract, an outgoing partner may not represent carrying on the business of the firm.',
  },
  {
    id: 'solicit',
    text: '{c} retires from {firm} and opens a competing shop, then writes to the people who were dealing with the firm before {c} left, asking them to shift their custom.',
    answer: 'No: an outgoing partner may not solicit the custom of persons who dealt with the firm before the partner left.',
    wrong: [
      err('Yes: {c} may approach anyone, being free to compete.', 'Thought the right to compete has no limit.', 'Section 36(1)(c) bars this.', true),
      err('Yes: {c} met these customers while a partner, so may keep them.', 'Thought old contacts are a partner’s own.', 'Section 36(1)(c) protects these customers for the firm.'),
      err('Yes: the letters are only advertising, which is allowed.', 'Stretched the right to advertise.', 'General advertising is allowed; soliciting the firm’s customers is not.'),
    ],
    rule: 'Section 36(1)(c): subject to contract, an outgoing partner may not solicit the custom of persons who were dealing with the firm before the partner ceased to be a partner.',
  },
  {
    id: 'reasonable',
    text: 'On retiring from {firm}, {c} agrees with the partners not to carry on a similar business within the same district for two years. Six months later {c} opens a similar shop in that district.',
    answer: 'No: the agreement is valid, as the limits on time and place are reasonable.',
    wrong: [
      err('Yes: every agreement in restraint of trade is void.', 'Applied the general rule on restraint of trade.', 'Section 36(2) saves a reasonable restraint, despite Section 27 of the Indian Contract Act, 1872.', true),
      err('Yes: an outgoing partner’s right to compete cannot be given up.', 'Treated the right as absolute.', 'Section 36(2) allows such an agreement.'),
      err('Yes: a restraint on a former partner binds only for one year.', 'Invented a limit.', 'The test is reasonableness, not a fixed period.'),
    ],
    rule: 'Section 36(2): a partner may agree with the partners not to carry on a similar business within a specified period or within specified local limits; despite Section 27 of the Indian Contract Act, 1872, the agreement is valid if the restrictions are reasonable.',
  },
  {
    id: 'unreasonable',
    text: 'On retiring from {firm}, a small local dealer in {goods}, {c} agrees never again to carry on a similar business anywhere in India. Years later {c} opens such a shop in another state, without using the firm’s name, or approaching its customers.',
    answer: 'Yes: a restraint for all time and all of India is not reasonable, so it is not valid.',
    wrong: [
      err('No: the agreement binds {c}, because {c} signed it freely.', 'Stopped at consent.', 'Section 36(2) saves only reasonable restrictions.', true),
      err('No: any restraint on an outgoing partner is valid.', 'Read Section 36(2) too widely.', 'The restrictions must be reasonable.'),
      err('No: {c} may never compete with the firm.', 'Thought the duty not to compete survives leaving.', 'Section 36(1) allows competition.'),
    ],
    rule: 'Section 36(2) saves an agreement only if the restrictions are reasonable. A restraint with no limit of time or place for a small local firm is not, so Section 27 of the Indian Contract Act, 1872 applies.',
  },
];

const COMPETE_KEY: Record<string, string> = {
  compete: 'Yes: an outgoing partner may carry on a competing business and advertise it.',
  name: 'No: an outgoing partner may not use the firm name.',
  represent: 'No: an outgoing partner may not represent carrying on the business of the firm.',
  solicit: 'No: an outgoing partner may not solicit the custom of persons who dealt with the firm before the partner left.',
  reasonable: 'No: the agreement is valid, as the limits on time and place are reasonable.',
  unreasonable: 'Yes: a restraint for all time and all of India is not reasonable, so it is not valid.',
};

export const mcqCompetingBusinessTemplate = bankMcq({
  id: 'L16.mcq-competing-business',
  conceptId: 'c9',
  difficulty: 'medium',
  ask: 'May the outgoing partner do this?',
  scenarios: COMPETE,
  key: COMPETE_KEY,
  conventions: [SILENT],
  hints: ['Section 36(1) allows competition with three limits.', 'If there is an agreement not to compete, ask whether its limits are reasonable.'],
});

const COMPETE_TF: TfEntry[] = [
  { id: 'may-compete', text: '{c}, having retired from {firm}, may carry on a business competing with the firm and advertise it.', answer: true, reason: 'Section 36(1): an outgoing partner may carry on a competing business and advertise it, within the three limits stated there.', mistake: 'Thought a former partner may never compete.', why: 'The right is given by Section 36(1).' },
  { id: 'reasonable', text: 'An agreement that {c} will not carry on a similar business for a specified period after leaving {firm} is valid if the restriction is reasonable.', answer: true, reason: 'Section 36(2) makes such an agreement valid, despite Section 27 of the Indian Contract Act, 1872, if the restrictions are reasonable.', mistake: 'Thought every restraint is void.', why: 'Section 36(2) is an exception.' },
  { id: 'later-profits', text: 'If {a} and {b} carry on the business of {firm} with its property after {c} retires, with no final settlement of accounts or contrary contract, {c} may choose interest at 6% a year on {c}’s share of the property instead of a share of the later profits.', answer: true, reason: 'Section 37 gives the outgoing partner the option of the share of profits attributable to the use of the partner’s share of the property or interest at 6% a year on that share.', mistake: 'Thought an outgoing partner’s money earns nothing after leaving.', why: 'Section 37 gives the option.' },
  { id: 'never', text: 'Once {c} leaves {firm}, {c} may never carry on a business competing with the firm, unless the firm agrees.', answer: false, reason: 'Section 36(1) allows an outgoing partner to carry on a competing business and advertise it.', mistake: 'Thought the duty not to compete survives leaving.', why: 'The rule against competing applies while a person is a partner.' },
  { id: 'solicit', text: 'After leaving {firm}, {c} may write to its old customers asking for their custom, unless a contract forbids it.', answer: false, reason: 'Section 36(1)(c): subject to contract, an outgoing partner may not solicit the custom of persons who were dealing with the firm before the partner left.', mistake: 'Reversed the effect of the contract.', why: 'The bar applies unless a contract allows the act.' },
  { id: 'later-nil', text: 'If {a} and {b} carry on the business of {firm} with its property after {c} retires, with no final settlement of accounts or contrary contract, {c} has no claim on the later profits.', answer: false, reason: 'Section 37 entitles the outgoing partner, at the partner’s option, to the share of profits attributable to the use of the partner’s share of the property, or to interest at 6% a year on that share.', mistake: 'Thought the claim ends on leaving.', why: 'The firm is still using the outgoing partner’s money.' },
];

const COMPETE_TF_KEY: Record<string, boolean> = { 'may-compete': true, reasonable: true, 'later-profits': true, never: false, solicit: false, 'later-nil': false };

export const tfCompetingTemplate = bankTf({
  id: 'L16.tf-competing',
  conceptId: 'c9',
  difficulty: 'medium',
  entries: COMPETE_TF,
  key: COMPETE_TF_KEY,
  hints: ['Section 36 sets what an outgoing partner may do; Section 37 sets what the partner may claim if the business goes on without a settlement.'],
});

export const outgoingTemplates: Template[] = [
  mcqMinorPositionTemplate,
  tfMinorTemplate,
  mcqNoticeDateTemplate,
  setCaseMinorTemplate,
  longCaseMinorTemplate,
  mcqIncomingOutgoingTemplate,
  mcqShareTransferTemplate,
  tfOutgoingTemplate,
  mcqExpulsionTemplate,
  tfExpulsionTemplate,
  setCaseExpulsionTemplate,
  longCaseExpulsionTemplate,
  mcqCompetingBusinessTemplate,
  tfCompetingTemplate,
] as Template[];
