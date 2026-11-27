/**
 * L18 partners and designated partners (c2). The designated partner questions print the facts in a
 * table or in words, and verify works the answer out again from the printed figures through
 * `namedVerdict`, which reads only the printed cells.
 */
import type { CommonError, LongQuestion, McqQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  ACT,
  DESIGNATED_RULE,
  FIRMS,
  LONG_MARKS,
  MIN_DESIGNATED,
  PEOPLE,
  RESIDENT_DAYS,
  bankMcq,
  bankTf,
  err,
  longParts,
  mcqBody,
  mcqOk,
  meta,
  pickTwo,
  type Body,
  type McqScenario,
  type TfEntry,
} from './L18.shared';

// ---------------------------------------------------------------- who can be a partner

const YES_ANY = 'Yes, any individual or body corporate may be a partner unless disqualified';
const NO_COMPANY = 'No, only individuals may be partners';
const NO_DESIGNATED = 'No, a body corporate can never take part in an LLP';
const NO_RECORD = 'No, a past adjudication of insolvency bars a person for life';
const NO_SHARES = 'No, a company can hold only shares and not contribution';
const YES_APPLY = 'Yes, a person becomes disqualified only once adjudicated insolvent';
const YES_INSOLVENT = 'Yes, insolvency affects only the person’s own debts';
const YES_SOUND = 'Yes, unsoundness of mind matters only for a designated partner';
const YES_CONSENT = 'Yes, the other partners may agree to admit anyone';
const YES_EXPERT = 'Yes, a person with capital to contribute cannot be refused';
const NO_LABEL = (reason: string) => `No, ${reason}`;
const INSOLVENT = NO_LABEL('an undischarged insolvent cannot be a partner');
const PENDING = NO_LABEL('a person whose application to be adjudicated insolvent is pending cannot be a partner');
const UNSOUND = NO_LABEL('a person found by a court to be of unsound mind cannot be a partner while the finding is in force');

const ELIGIBLE_SCENARIOS: McqScenario[] = [
  {
    id: 'company',
    text: '{co} Limited, a company incorporated in India, wishes to become a partner of {llp} LLP.',
    answer: YES_ANY,
    wrong: [
      err(NO_COMPANY, 'Limited partners to individuals.', 'Section 5 allows any individual or body corporate.', true),
      err(NO_DESIGNATED, 'Mixed up partners and designated partners.', 'Only a designated partner must be an individual; a body corporate may be a partner.'),
      err(NO_SHARES, 'Treated contribution as something a company cannot make.', 'Nothing in Section 5 stops a body corporate from making a contribution.'),
    ],
    rule: 'Section 5 says any individual or body corporate may be a partner in an LLP; the disqualifications apply to individuals',
  },
  {
    id: 'discharged',
    text: '{p} was adjudicated insolvent some years ago and has since been discharged. {p} now wishes to become a partner of {llp} LLP. No other disqualification applies.',
    answer: YES_ANY,
    wrong: [
      err(NO_RECORD, 'Treated a discharged insolvent as still disqualified.', 'Section 5 bars only an undischarged insolvent.', true),
      err(NO_COMPANY, 'Gave a rule the Act does not contain.', '{p} is an individual, and individuals may be partners.'),
      err(NO_DESIGNATED, 'Gave a rule the Act does not contain.', 'Bodies corporate may be partners, and {p} is an individual in any case.'),
    ],
    rule: 'Section 5 bars an undischarged insolvent; {p} has been discharged, so no bar remains',
  },
  {
    id: 'undischarged',
    text: '{p} has been adjudicated insolvent and has not been discharged. The partners of {llp} LLP are willing to admit {p} as a partner.',
    answer: INSOLVENT,
    wrong: [
      err(YES_CONSENT, 'Let the partners’ consent override the Act.', 'The disqualification in Section 5 cannot be waived by agreement.', true),
      err(YES_INSOLVENT, 'Thought insolvency has no effect on capacity to be a partner.', 'Section 5 expressly bars an undischarged insolvent.'),
      err(YES_ANY, 'Missed the disqualification.', 'Section 5 opens the door to individuals, but only if none of its bars applies.'),
    ],
    rule: 'Section 5 says an individual who is an undischarged insolvent cannot become a partner',
  },
  {
    id: 'pending',
    text: '{p} has applied to be adjudicated insolvent and the application is pending. {p} wishes to become a partner of {llp} LLP.',
    answer: PENDING,
    wrong: [
      err(YES_APPLY, 'Thought the bar begins only with adjudication.', 'Section 5 also bars a person whose application is pending.', true),
      err(YES_EXPERT, 'Let the wish to contribute override the Act.', 'Capital does not remove a disqualification.'),
      err(YES_ANY, 'Missed the disqualification.', 'Section 5 opens the door to individuals, but only if none of its bars applies.'),
    ],
    rule: 'Section 5 says an individual who has applied to be adjudicated insolvent, while the application is pending, cannot become a partner',
  },
  {
    id: 'unsound',
    text: 'A competent court has found {p} to be of unsound mind and the finding is in force. {p} wishes to become a partner of {llp} LLP.',
    answer: UNSOUND,
    wrong: [
      err(YES_SOUND, 'Limited the bar to designated partners.', 'Section 5 applies to anyone becoming a partner.', true),
      err(YES_CONSENT, 'Let the partners’ consent override the Act.', 'The disqualification in Section 5 cannot be waived by agreement.'),
      err(YES_ANY, 'Missed the disqualification.', 'Section 5 opens the door to individuals, but only if none of its bars applies.'),
    ],
    rule: 'Section 5 says an individual found by a court of competent jurisdiction to be of unsound mind, while the finding is in force, cannot become a partner',
  },
];

const ELIGIBLE_KEY: Record<string, string> = {
  company: 'Yes, any individual or body corporate may be a partner unless disqualified',
  discharged: 'Yes, any individual or body corporate may be a partner unless disqualified',
  undischarged: 'No, an undischarged insolvent cannot be a partner',
  pending: 'No, a person whose application to be adjudicated insolvent is pending cannot be a partner',
  unsound: 'No, a person found by a court to be of unsound mind cannot be a partner while the finding is in force',
};

export const mcqPartnerEligibleTemplate: Template<McqQuestion> = bankMcq({
  id: 'L18.mcq-partner-eligible',
  conceptId: 'c2',
  difficulty: 'easy',
  ask: 'Can this person become a partner of the LLP?',
  scenarios: ELIGIBLE_SCENARIOS,
  key: ELIGIBLE_KEY,
  hints: ['Any individual or body corporate may be a partner.', 'Three things disqualify an individual: unsound mind found by a court, undischarged insolvency, and a pending insolvency application.'],
});

// ---------------------------------------------------------------- do the named designated partners meet Section 7(1)

export const MEETS = 'Yes, the persons named meet it';
export const TOO_FEW = `No, they include fewer than ${MIN_DESIGNATED} individuals`;
export const NO_RESIDENT = 'No, none of them is resident in India';
const ALL_RESIDENT = 'No, every one of them must be resident in India';

const KIND_PARTNER = 'Individual partner';
const KIND_NOMINEE = 'Individual nominee of a partner that is a body corporate';
const KIND_CORPORATE = 'Body corporate partner';

export const NAMED_HEAD = ['Person named as designated partner', 'Who the person is', 'Days stayed in India during the financial year'];

/** Whether a stay makes a person resident in India; a stay equal to the figure is enough. */
const isResident = (days: number) => days >= RESIDENT_DAYS;

/** The verdict worked out from the printed rows alone (the independent route used by verify). */
export function namedVerdict(rows: string[][]): string {
  const individuals = rows.filter((r) => r[1] === KIND_PARTNER || r[1] === KIND_NOMINEE);
  if (individuals.length < MIN_DESIGNATED) return TOO_FEW;
  return individuals.some((r) => Number(r[2]) >= RESIDENT_DAYS) ? MEETS : NO_RESIDENT;
}

const UNDER = [45, 80, 100, RESIDENT_DAYS - 1];
const OVER = [RESIDENT_DAYS, RESIDENT_DAYS + 15, RESIDENT_DAYS + 60, RESIDENT_DAYS + 130];

type DesignatedCase = 'one-resident' | 'nominee' | 'no-resident' | 'corporate';

export const mcqDesignatedTemplate: Template<McqQuestion> = {
  ...meta('L18.mcq-designated', 'c2', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const [llp, co] = pickTwo(rng, FIRMS);
    const [p, q] = pickTwo(rng, PEOPLE);
    const c = rng.pick<DesignatedCase>(['one-resident', 'nominee', 'no-resident', 'corporate']);
    const here = rng.pick(OVER);
    const away = rng.pick(UNDER);
    const rows: string[][] =
      c === 'no-resident'
        ? [
            [p, KIND_PARTNER, String(away)],
            [q, KIND_PARTNER, String(rng.pick(UNDER))],
          ]
        : c === 'corporate'
          ? [
              [p, KIND_PARTNER, String(here)],
              [`${co} Limited`, KIND_CORPORATE, '—'],
            ]
          : [
              [p, KIND_PARTNER, String(here)],
              [q, c === 'nominee' ? KIND_NOMINEE : KIND_PARTNER, String(away)],
            ];
    const right = c === 'no-resident' ? NO_RESIDENT : c === 'corporate' ? TOO_FEW : MEETS;
    const errors: Record<DesignatedCase, CommonError<string>[]> = {
      'one-resident': [
        err(ALL_RESIDENT, 'Required both to be resident in India.', 'Section 7(1) requires only one of them to be resident in India.', true),
        err(TOO_FEW, 'Miscounted the individuals.', `Both persons named are individuals, so there are ${MIN_DESIGNATED}.`),
        err(NO_RESIDENT, 'Missed the stay that satisfies the rule.', `${p} stayed ${here} days, which is not less than ${RESIDENT_DAYS}.`),
      ],
      nominee: [
        err(TOO_FEW, 'Did not count the nominee.', 'The proviso to Section 7(1) lets an individual nominee of a partner that is a body corporate act as a designated partner.', true),
        err(ALL_RESIDENT, 'Required both to be resident in India.', 'Section 7(1) requires only one of them to be resident in India.'),
        err(NO_RESIDENT, 'Missed the stay that satisfies the rule.', `${p} stayed ${here} days, which is not less than ${RESIDENT_DAYS}.`),
      ],
      'no-resident': [
        err(MEETS, 'Counted the individuals but did not test residence.', `Each stay is under ${RESIDENT_DAYS} days, so neither person is resident in India.`, true),
        err(TOO_FEW, 'Miscounted the individuals.', `Both persons named are individuals, so there are ${MIN_DESIGNATED}.`),
        err(ALL_RESIDENT, 'Gave a rule the Act does not contain.', 'One resident would be enough; the fault here is that there is none.'),
      ],
      corporate: [
        err(MEETS, 'Counted a body corporate as a designated partner.', `A designated partner must be an individual; ${co} Limited could act only through an individual nominee.`, true),
        err(NO_RESIDENT, 'Missed the stay that satisfies the rule.', `${p} stayed ${here} days, which is not less than ${RESIDENT_DAYS}.`),
        err(ALL_RESIDENT, 'Gave a rule the Act does not contain.', 'One resident is enough; the fault here is the number of individuals.'),
      ],
    };
    const counted = rows.filter((r) => r[1] !== KIND_CORPORATE).length;
    const stayed = rows.filter((r) => r[1] !== KIND_CORPORATE && isResident(Number(r[2]))).length;
    const working = `Individuals named: ${counted}. Of them, resident in India on a stay of ${RESIDENT_DAYS} days or more: ${stayed}.`;
    return mcqBody(rng, {
      prompt: rich(`${llp} LLP has named the persons below as its designated partners. Taken on their own, without regard to Section 9, do the persons named meet the requirement of Section 7(1)?`, [table(NAMED_HEAD, rows)]),
      conventions: [ACT, DESIGNATED_RULE],
      hints: ['First count the individuals; a nominee of a body corporate is an individual.', 'Then look for one person with a stay that makes the person resident in India.'],
      working: [{ title: 'Test both limbs', text: working }],
      explanation: `${right}. ${working}`,
      correct: right,
      errors: errors[c],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    return rows.length === 2 && q.conventions.includes(DESIGNATED_RULE) && mcqOk(q, namedVerdict(rows));
  },
};

const DESIGNATED_STATEMENTS: TfEntry[] = [
  {
    id: 'min-two',
    text: `Every LLP must have at least ${MIN_DESIGNATED} designated partners who are individuals, and at least one of them must be resident in India.`,
    answer: true,
    reason: `Section 7(1) requires at least ${MIN_DESIGNATED} designated partners who are individuals, at least one of them resident in India.`,
    mistake: 'Thought residence is not part of the rule.',
    why: 'One resident designated partner keeps someone within reach of Indian authorities.',
  },
  {
    id: 'consent',
    text: 'An individual cannot become a designated partner of {llp} LLP without first giving consent to act as one.',
    answer: true,
    reason: 'Section 7(3) requires the prior consent of an individual before becoming a designated partner, given in the prescribed form and manner.',
    mistake: 'Thought the partners can appoint someone without consent.',
    why: 'Designated partners carry personal responsibility, so the Act insists on consent first.',
  },
  {
    id: 'dpin',
    text: 'Every designated partner must obtain a Designated Partner Identification Number.',
    answer: true,
    reason: 'Section 7(6) requires every individual who is to be a designated partner to obtain a Designated Partner Identification Number from the Central Government.',
    mistake: 'Thought the number is needed only by resident partners.',
    why: 'The requirement applies to every designated partner.',
  },
  {
    id: 'penalties',
    text: 'The designated partners of {llp} LLP answer for its compliance with the Act, including filing documents and returns.',
    answer: true,
    reason: 'Section 8 makes a designated partner responsible for compliance with the Act, including filings, and liable to penalties imposed on the LLP for contraventions.',
    mistake: 'Thought all partners carry this duty equally.',
    why: 'Section 8 places it on the designated partners.',
  },
  {
    id: 'corporate-dp',
    text: '{co} Limited, a partner of {llp} LLP, may itself be named as a designated partner.',
    answer: false,
    reason: 'Section 7(1) requires designated partners to be individuals, so a body corporate can act only through an individual nominee.',
    mistake: 'Missed the word individuals in Section 7(1).',
    why: 'A body corporate may be a partner, but not a designated partner.',
  },
  {
    id: 'vacancy',
    text: 'When a designated partner of {llp} LLP leaves, the LLP has six months to appoint a replacement.',
    answer: false,
    reason: 'Section 9 allows thirty days from the vacancy to appoint a designated partner.',
    mistake: 'Mixed up two periods in the Act.',
    why: 'Six months is the period in Section 6(2) for a sole partner; a vacancy has thirty days.',
  },
  {
    id: 'file-particulars',
    text: 'The particulars of a new designated partner need never be filed with the Registrar if the LLP agreement records the appointment.',
    answer: false,
    reason: 'Section 7(4) requires the LLP to file the particulars of every such individual with the Registrar within thirty days of appointment.',
    mistake: 'Treated the LLP agreement as enough.',
    why: 'The Registrar’s record must show who answers for compliance.',
  },
  {
    id: 'all-resident',
    text: 'All the designated partners of {llp} LLP must be resident in India.',
    answer: false,
    reason: 'Section 7(1) requires only one of the designated partners to be resident in India.',
    mistake: 'Read one resident as all resident.',
    why: 'The others may live abroad.',
  },
];

const DESIGNATED_VERDICTS: Record<string, boolean> = {
  'min-two': true,
  consent: true,
  dpin: true,
  penalties: true,
  'corporate-dp': false,
  vacancy: false,
  'file-particulars': false,
  'all-resident': false,
};

export const tfDesignatedTemplate: Template<TfQuestion> = bankTf({
  id: 'L18.tf-designated',
  conceptId: 'c2',
  difficulty: 'medium',
  entries: DESIGNATED_STATEMENTS,
  key: DESIGNATED_VERDICTS,
  conventions: [DESIGNATED_RULE],
  version: 2,
  hints: ['Designated partners are individuals who answer for compliance.', 'Vacancies and filings each run for thirty days.'],
});

// ---------------------------------------------------------------- long answer

type LongVariation = 'days' | 'nominee' | 'vacancy';

const WOULD_MEET = 'the designated partners would meet the requirement of Section 7(1)';
const WOULD_NOT = 'the designated partners would not meet the requirement of Section 7(1)';
const DEEMED = 'each partner of the LLP would be deemed to be a designated partner';

export const longDesignatedTemplate: Template<LongQuestion> = {
  ...meta('L18.long-designated', 'c2', 'long', 'complex', 7, 2),
  generate(rng): Body<LongQuestion> | null {
    const [llp, co] = pickTwo(rng, FIRMS);
    const [p, q, r] = rng.shuffle(PEOPLE);
    if (p === undefined || q === undefined || r === undefined) return null;
    const d1 = rng.pick(rng.bool() ? OVER : UNDER);
    const d2 = rng.pick(UNDER);
    const base = isResident(d1) || isResident(d2);
    const variation = rng.pick<LongVariation>(['days', 'nominee', 'vacancy']);
    const newDays = isResident(d1) ? rng.pick(UNDER) : rng.pick(OVER);
    const nomineeDays = rng.pick([...UNDER, ...OVER]);
    const ask: Record<LongVariation, string> = {
      days: `${p} had stayed in India for ${newDays} days during the financial year`,
      nominee: `${q} had left the LLP and had been replaced as designated partner by ${r}, an individual nominee of ${co} Limited, who stayed in India for ${nomineeDays} days during the financial year`,
      vacancy: `${q} had ceased to be a designated partner, while staying on as a partner, and no one had been appointed in that place within thirty days`,
    };
    const vMeets = variation === 'days' ? isResident(newDays) || isResident(d2) : variation === 'nominee' ? isResident(d1) || isResident(nomineeDays) : null;
    const vRule: Record<LongVariation, string> = {
      days: `The test is the same: ${p} with ${newDays} days and ${q} with ${d2} days, against a stay of not less than ${RESIDENT_DAYS} days during the financial year.`,
      nominee: `Under the proviso to Section 7(1), where a partner is a body corporate, an individual nominee of that body corporate can act as a designated partner; the stays to test are ${p} with ${d1} days and ${r} with ${nomineeDays} days.`,
      vacancy: `Section 9 allows thirty days to fill a vacancy; if no designated partner is appointed, or there is only one, each partner is deemed to be a designated partner.`,
    };
    const vText = vMeets === null ? DEEMED : vMeets ? WOULD_MEET : WOULD_NOT;
    const meets = (yes: boolean) => (yes ? 'The designated partners meet the requirement of Section 7(1).' : 'The designated partners do not meet the requirement of Section 7(1).');
    const steps = [
      `Section 7(1) requires every LLP to have at least ${MIN_DESIGNATED} designated partners who are individuals, at least one of them resident in India, and the Explanation treats a person as resident in India on a stay of not less than ${RESIDENT_DAYS} days during the financial year.`,
      `${p} and ${q} are ${MIN_DESIGNATED} individuals; ${p} stayed ${d1} days and ${q} stayed ${d2} days, so ${base ? `${isResident(d1) ? p : q} is resident in India` : 'neither of them is resident in India'}.`,
      meets(base),
      vRule[variation],
      `In that case ${vText}.`,
    ];
    return {
      prompt: {
        text: `${llp} LLP has three partners: ${p} and ${q}, who are individuals, and ${co} Limited. ${p} and ${q} are its designated partners. During the financial year ${p} stayed in India for ${d1} days and ${q} for ${d2} days.\n\n(a) Do the designated partners of ${llp} LLP meet the requirement of Section 7(1)?\n(b) What would be your answer if ${ask[variation]}, other facts being the same?`,
      },
      conventions: [ACT, DESIGNATED_RULE],
      hints: ['Count the individuals, then test the stay of each; one resident is enough.', 'For part (b), ask whether Section 9 comes into play.'],
      ...longParts(steps),
      explanation: `On the facts given: ${meets(base)} On the changed facts: ${vText}.`,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const m = /During the financial year (.+?) stayed in India for (\d+) days and (.+?) for (\d+) days\./.exec(t);
    if (m === null) return false;
    const d1 = Number(m[2]);
    const d2 = Number(m[4]);
    const base = Math.max(d1, d2) >= RESIDENT_DAYS;
    const after = t.split('(b)')[1] ?? '';
    const vDays = /had stayed in India for (\d+) days/.exec(after);
    const vNominee = /who stayed in India for (\d+) days/.exec(after);
    const vacancy = /no one had been appointed/.test(after);
    let expected: string;
    if (vDays !== null) expected = Math.max(Number(vDays[1]), d2) >= RESIDENT_DAYS ? WOULD_MEET : WOULD_NOT;
    else if (vNominee !== null) expected = Math.max(Number(vNominee[1]), d1) >= RESIDENT_DAYS ? WOULD_MEET : WOULD_NOT;
    else if (vacancy) expected = DEEMED;
    else return false;
    return (
      q.conventions.includes(DESIGNATED_RULE) &&
      q.steps.length === 5 &&
      q.steps.every((s, i) => s.marks === LONG_MARKS[i]) &&
      q.steps[2]?.text === `Conclusion: The designated partners ${base ? 'meet' : 'do not meet'} the requirement of Section 7(1).` &&
      q.steps[4]?.text === `Variation conclusion: In that case ${expected}.`
    );
  },
};

export const partnerTemplates: Template[] = [mcqPartnerEligibleTemplate, mcqDesignatedTemplate, tfDesignatedTemplate, longDesignatedTemplate];
