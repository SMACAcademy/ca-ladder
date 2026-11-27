/**
 * L18 incorporation (c3), and the name of an LLP and its change (c4). The order question and the name
 * case work their answers out in verify from the printed steps and dates.
 */
import type { CommonError, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import { ACT, FIRMS, MIN_PARTNERS, TF_ASK, TOPIC, bankMcq, bankTf, dateWords, err, mcqBody, mcqOk, meta, sumOf, type Body, type McqScenario, type TfEntry } from './L18.shared';

// ---------------------------------------------------------------- c3: order of the incorporation steps

interface Step {
  id: string;
  text: string;
  /** Why this step has to come before the next one. */
  why: string;
}

const STEPS: Step[] = [
  { id: 'name', text: 'Have the proposed name reserved with the Registrar', why: 'The incorporation document must state the name, so the name is settled first.' },
  { id: 'file', text: 'Subscribe the incorporation document and file it with the statement of compliance', why: 'Under Section 12 the Registrar registers and issues the certificate only after the filing.' },
  { id: 'certificate', text: 'Receive the certificate of incorporation from the Registrar', why: 'The LLP must exist before its agreement can be filed under Section 23.' },
  { id: 'agreement', text: 'File the LLP agreement with the Registrar', why: 'This is the last of the four steps.' },
];

/** Each step's place in the process, written apart from the list so verify does not echo the generator. */
const RANK: Record<string, number> = {
  'Have the proposed name reserved with the Registrar': 1,
  'Subscribe the incorporation document and file it with the statement of compliance': 2,
  'Receive the certificate of incorporation from the Registrar': 3,
  'File the LLP agreement with the Registrar': 4,
};

const LABELS = ['P', 'Q', 'R', 'S'] as const;

const ORDER_ASK = 'The steps below are in no particular order. Which order is right for forming an LLP?';

export const mcqIncorporationOrderTemplate: Template<McqQuestion> = {
  ...meta('L18.mcq-incorporation-order', 'c3', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const shown = rng.shuffle(STEPS);
    const label = new Map(shown.map((s, i) => [s.id, LABELS[i] ?? '']));
    const text = (seq: Step[]) => seq.map((s) => label.get(s.id)).join(', ');
    const swap = (i: number) => {
      const out = [...STEPS];
      out[i] = STEPS[i + 1] as Step;
      out[i + 1] = STEPS[i] as Step;
      return out;
    };
    const errors: CommonError<string>[] = [0, 1, 2].map((i) => {
      const later = STEPS[i + 1] as Step;
      const earlier = STEPS[i] as Step;
      return err(text(swap(i)), `Put step ${label.get(later.id)} before step ${label.get(earlier.id)}.`, earlier.why, i === 1 ? true : undefined);
    });
    const line = STEPS.map((s) => `${label.get(s.id)}: ${s.text}`).join('; ');
    return mcqBody(rng, {
      prompt: rich(ORDER_ASK, [table(['Label', 'Step'], shown.map((s, i) => [LABELS[i] ?? '', s.text]))]),
      conventions: [ACT, 'Take the usual course, in which the name is reserved before the incorporation document is filed.'],
      hints: ['What must exist before the Registrar can act?', 'The LLP agreement is filed once the LLP exists.'],
      working: [{ title: 'The order', text: line }],
      explanation: `The right order is ${text(STEPS)}. ${line}.`,
      correct: text(STEPS),
      errors,
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    if (q.prompt.text !== ORDER_ASK || rows.length !== 4) return false;
    if (rows.some((r) => RANK[r[1] ?? ''] === undefined)) return false;
    const sorted = [...rows].sort((a, b) => (RANK[a[1] ?? ''] ?? 0) - (RANK[b[1] ?? ''] ?? 0));
    return mcqOk(q, sorted.map((r) => r[0]).join(', '));
  },
};

const INCORPORATION_STATEMENTS: TfEntry[] = [
  {
    id: 'false-statement',
    text: 'A person who makes the statement of compliance knowing it to be false is punishable with imprisonment of up to 2 years and a fine of ₹ 10,000 to ₹ 5 lakh.',
    answer: true,
    reason: 'Section 11(3) sets this punishment for a person who knows the statement to be false or does not believe it to be true.',
    mistake: 'Treated the statement as a formality.',
    why: 'The Registrar may rely on the statement, so the Act punishes a false one.',
  },
  {
    id: 'service',
    text: 'A document may be served on {llp} LLP by sending it by registered post to its registered office.',
    answer: true,
    reason: 'Section 13(2) allows service by post under a certificate of posting or by registered post at the registered office.',
    mistake: 'Thought a document must be handed to a partner.',
    why: 'The registered office exists to receive communications and notices.',
  },
  {
    id: 'any-state',
    text: 'The incorporation document may be filed with the Registrar of any State the partners choose.',
    answer: false,
    reason: 'Section 11(1)(b) requires filing with the Registrar of the State in which the registered office is to be situated.',
    mistake: 'Missed the link with the registered office.',
    why: 'The registered office decides which Registrar it is.',
  },
  {
    id: 'cannot-sue',
    text: 'After registration, {llp} LLP can sue only through the names of its partners.',
    answer: false,
    reason: 'Section 14 makes a registered LLP capable, by its name, of suing and being sued.',
    mistake: 'Applied the position of a firm’s partners.',
    why: 'An LLP is a person in law and sues in its own name.',
  },
  {
    id: 'two-persons',
    text: `At least ${MIN_PARTNERS} persons associated for carrying on a lawful business with a view to profit must subscribe their names to the incorporation document.`,
    answer: true,
    reason: `Section 11(1) requires ${MIN_PARTNERS} or more persons associated for carrying on a lawful business with a view to profit to subscribe to the incorporation document.`,
    mistake: 'Thought one person can form an LLP.',
    why: 'An LLP needs at least that many subscribers from the start.',
  },
  {
    id: 'fourteen',
    text: 'If the filing requirements are met, the Registrar must register the incorporation document and issue a certificate within fourteen days.',
    answer: true,
    reason: 'Section 12 requires the Registrar to register the incorporation document and give a certificate of incorporation within fourteen days of the filing.',
    mistake: 'Thought the Registrar has no time limit.',
    why: 'The section fixes fourteen days.',
  },
  {
    id: 'conclusive',
    text: 'The certificate of incorporation of {llp} LLP is conclusive evidence that it is incorporated by that name.',
    answer: true,
    reason: 'Section 12 makes the certificate conclusive evidence that the LLP is incorporated by the name specified in it.',
    mistake: 'Thought the certificate can be questioned later.',
    why: 'Conclusive evidence cannot be challenged by other proof of the same point.',
  },
  {
    id: 'statement',
    text: 'The statement that the requirements of the Act have been complied with comes from a professional engaged in the formation and from one subscriber.',
    answer: true,
    reason: 'Section 11(1)(c) calls for the statement from an advocate, company secretary, chartered accountant or cost accountant engaged in the formation, and from any one subscriber.',
    mistake: 'Thought one signature is enough.',
    why: 'The section asks for both.',
  },
  {
    id: 'charity',
    text: '{p} and {q} can register an LLP to run a free school with no view to profit.',
    answer: false,
    reason: 'Section 11(1) requires association for carrying on a lawful business with a view to profit, so a purely charitable activity does not qualify.',
    mistake: 'Missed the words with a view to profit.',
    why: 'An LLP is a form for carrying on business for profit.',
  },
  {
    id: 'on-agreement',
    text: '{llp} LLP comes into existence when its partners sign the LLP agreement.',
    answer: false,
    reason: 'An LLP is formed by registration: it comes into existence on registration of the incorporation document under Section 12.',
    mistake: 'Treated an LLP like a firm formed by agreement.',
    why: 'A firm arises from agreement; an LLP arises from registration.',
  },
  {
    id: 'no-office',
    text: 'The incorporation document of {llp} LLP need not give the address of its registered office.',
    answer: false,
    reason: 'Section 11(2) requires the incorporation document to state the address of the registered office.',
    mistake: 'Left out a required particular.',
    why: 'Section 13 requires every LLP to have a registered office, and the document must give it.',
  },
  {
    id: 'office-change',
    text: 'A change in the registered office of {llp} LLP takes effect as soon as its partners decide on it.',
    answer: false,
    reason: 'Section 13(3) gives effect to the change only when notice of it has been filed with the Registrar.',
    mistake: 'Thought the partners’ decision is enough.',
    why: 'Notice to the Registrar is what makes the change effective.',
  },
];

const INCORPORATION_VERDICTS: Record<string, boolean> = {
  'false-statement': true,
  service: true,
  'any-state': false,
  'cannot-sue': false,
  'two-persons': true,
  fourteen: true,
  conclusive: true,
  statement: true,
  charity: false,
  'on-agreement': false,
  'no-office': false,
  'office-change': false,
};

export const tfIncorporationTemplate: Template<TfQuestion> = bankTf({
  id: 'L18.tf-incorporation',
  conceptId: 'c3',
  difficulty: 'easy',
  entries: INCORPORATION_STATEMENTS,
  key: INCORPORATION_VERDICTS,
  version: 2,
  hints: ['An LLP is born of registration, not of agreement.', 'Business with a view to profit is the only purpose allowed.'],
});

// ---------------------------------------------------------------- c4: the name

const OK_NAME = 'Yes, the name meets Section 15';
const NO_SUFFIX = 'No, the name must end with the words limited liability partnership or the letters LLP';
const NO_SAME = 'No, the name is identical with or too nearly resembles that of an existing LLP';
const NO_MARK = 'No, the name is identical with or too nearly resembles a registered trade mark';
const NO_UNDESIRABLE = 'No, the Central Government considers the name undesirable';
const YES_FIRST = 'Yes, a name goes to whoever applies first';
const YES_SUFFIX = 'Yes, a suffix is a matter of choice';
const YES_DIFFERENT = 'Yes, the name is free because the business is different';
const YES_MARK = 'Yes, a trade mark protects goods and not names';
const YES_PARTNERS = 'Yes, the partners’ choice of name is final';
const NO_LIMITED = 'No, the name must end with the word Limited';
const NO_PERSON = 'No, the name must contain the name of a partner';
const NO_FIRM = 'No, the name must contain the word Firm';

const NAME_SCENARIOS: McqScenario[] = [
  {
    id: 'fine',
    text: '{p} and {q} propose the name {llp} LLP. It is not undesirable and is not like any existing name or registered trade mark.',
    answer: OK_NAME,
    wrong: [
      err(NO_LIMITED, 'Applied the rule for a company.', 'The suffix for an LLP is LLP or limited liability partnership.', true),
      err(NO_PERSON, 'Gave a rule the Act does not contain.', 'Section 15 does not require a partner’s name.'),
      err(NO_FIRM, 'Gave a rule the Act does not contain.', 'Section 15 does not ask for this word.'),
    ],
    rule: 'Section 15(1) requires the name to end with limited liability partnership or LLP, and none of the bars in Section 15(2) applies',
  },
  {
    id: 'no-suffix',
    text: '{p} and {q} propose the name {llp} Associates for their limited liability partnership.',
    answer: NO_SUFFIX,
    wrong: [
      err(YES_SUFFIX, 'Thought the suffix is optional.', 'Section 15(1) makes the suffix compulsory.', true),
      err(YES_PARTNERS, 'Let the partners’ choice override the Act.', 'The choice is subject to Section 15.'),
      err(YES_FIRST, 'Applied a first-come rule.', 'Being first does not cure a missing suffix.'),
    ],
    rule: 'Section 15(1) says the name of every LLP must end with the words limited liability partnership or the acronym LLP',
  },
  {
    id: 'same',
    text: '{llp} LLP already exists in the export trade. {p} and {q} propose the name {llp} LLP for a new business in another trade.',
    answer: NO_SAME,
    wrong: [
      err(YES_DIFFERENT, 'Thought a different trade makes the name free.', 'Section 15(2)(b) looks at the name, not the trade.', true),
      err(YES_FIRST, 'Applied a first-come rule the wrong way.', 'The existing LLP came first, and its name stands in the way.'),
      err(YES_PARTNERS, 'Let the partners’ choice override the Act.', 'The choice is subject to Section 15.'),
    ],
    rule: 'Section 15(2)(b) bars a name identical with or too nearly resembling that of any other LLP, a company or a registered trade mark',
  },
  {
    id: 'mark',
    text: '{co} is a trade mark registered under the Trade Marks Act, 1999 by a person with no link to {p} or {q}. They propose the name {co} LLP.',
    answer: NO_MARK,
    wrong: [
      err(YES_MARK, 'Thought trade marks are outside the name rules.', 'Section 15(2)(b) expressly covers a registered trade mark.', true),
      err(YES_FIRST, 'Applied a first-come rule.', 'The registered mark already exists.'),
      err(YES_PARTNERS, 'Let the partners’ choice override the Act.', 'The choice is subject to Section 15.'),
    ],
    rule: 'Section 15(2)(b) bars a name identical with or too nearly resembling a registered trade mark',
  },
  {
    id: 'undesirable',
    text: '{p} and {q} propose the name {llp} LLP. No such name or trade mark exists, but the Central Government is of the opinion that the name is undesirable.',
    answer: NO_UNDESIRABLE,
    wrong: [
      err(YES_FIRST, 'Thought an unused name must be allowed.', 'Section 15(2)(a) lets the Central Government refuse an undesirable name.', true),
      err(YES_SUFFIX, 'Looked only at the suffix.', 'A correct suffix does not cure an undesirable name.'),
      err(YES_PARTNERS, 'Let the partners’ choice override the Act.', 'The choice is subject to Section 15.'),
    ],
    rule: 'Section 15(2)(a) bars a name that, in the opinion of the Central Government, is undesirable',
  },
];

const NAME_KEY: Record<string, string> = {
  fine: 'Yes, the name meets Section 15',
  'no-suffix': 'No, the name must end with the words limited liability partnership or the letters LLP',
  same: 'No, the name is identical with or too nearly resembles that of an existing LLP',
  mark: 'No, the name is identical with or too nearly resembles a registered trade mark',
  undesirable: 'No, the Central Government considers the name undesirable',
};

export const mcqNameRuleTemplate: Template<McqQuestion> = bankMcq({
  id: 'L18.mcq-name-rule',
  conceptId: 'c4',
  difficulty: 'easy',
  ask: 'Can the LLP be registered under the proposed name?',
  scenarios: NAME_SCENARIOS,
  key: NAME_KEY,
  hints: ['Check the ending first.', 'Then ask whether the name is undesirable, or like another LLP, a company or a registered trade mark.'],
});

const NAME_STATEMENTS: TfEntry[] = [
  {
    id: 'reserve',
    text: 'A name approved for reservation is reserved for three months from the date of intimation by the Registrar.',
    answer: true,
    reason: 'Section 16 lets the Registrar reserve an approved name for three months from the date of intimation.',
    mistake: 'Thought a reservation lasts until used.',
    why: 'The reservation lapses after three months.',
  },
  {
    id: 'voluntary',
    text: '{llp} LLP may change its registered name by filing a notice of the change with the Registrar in the prescribed form and with the prescribed fee.',
    answer: true,
    reason: 'Section 19 allows any LLP to change its registered name by filing such a notice.',
    mistake: 'Thought only the Central Government can change a name.',
    why: 'A voluntary change is open to any LLP, within Sections 15 and 16.',
  },
  {
    id: 'publish',
    text: 'Every invoice of {llp} LLP must show its name, registered office address, registration number and that it is registered with limited liability.',
    answer: true,
    reason: 'Section 21 requires these particulars on the invoices, official correspondence and publications of an LLP.',
    mistake: 'Thought the name alone is enough.',
    why: 'Those dealing with the LLP must see that liability is limited.',
  },
  {
    id: 'misuse',
    text: 'A person who is not incorporated as an LLP is punishable for carrying on business under a name ending with the letters LLP.',
    answer: true,
    reason: 'Section 20 punishes carrying on business under a name ending with limited liability partnership or LLP, or any imitation of them, without being so incorporated.',
    mistake: 'Thought the suffix is free for anyone to use.',
    why: 'The suffix tells the public that the business has limited liability.',
  },
  {
    id: 'limited-word',
    text: 'The name of {llp} LLP may instead end with the word Limited.',
    answer: false,
    reason: 'Section 15(1) requires the name to end with limited liability partnership or LLP.',
    mistake: 'Applied the rule for a company.',
    why: 'Limited is a company ending, not an LLP ending.',
  },
  {
    id: 'mark-any-time',
    text: 'The proprietor of a registered trade mark may apply against the name of {llp} LLP at any time, however long after its incorporation.',
    answer: false,
    reason: 'Under Section 17 the proprietor must apply within three years of the incorporation, registration or change of name of the LLP.',
    mistake: 'Missed the time limit.',
    why: 'The proprietor has three years, not for ever.',
  },
  {
    id: 'liquidate',
    text: 'If {llp} LLP does not obey a direction to change its name, the Central Government must order it to be wound up.',
    answer: false,
    reason: 'Under Section 17(3) the Central Government allots a new name, and the Registrar records it and issues a fresh certificate.',
    mistake: 'Assumed the harshest outcome.',
    why: 'The Act fixes the problem by giving the LLP a new name.',
  },
  {
    id: 'direction-free',
    text: 'After a direction under Section 17, {llp} LLP may take as long as it likes to change its name.',
    answer: false,
    reason: 'Section 17(1) requires the change within three months of the direction.',
    mistake: 'Missed the time limit.',
    why: 'The LLP has three months, or else a new name is allotted.',
  },
];

const NAME_VERDICTS: Record<string, boolean> = {
  reserve: true,
  voluntary: true,
  publish: true,
  misuse: true,
  'limited-word': false,
  'mark-any-time': false,
  liquidate: false,
  'direction-free': false,
};

export const tfNameTemplate: Template<TfQuestion> = bankTf({
  id: 'L18.tf-name',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: NAME_STATEMENTS,
  key: NAME_VERDICTS,
  hints: ['Keep apart a voluntary change under Section 19 and a direction under Section 17.', 'Three months and three years mean different things in Section 17.'],
});

// ---------------------------------------------------------------- c4: the name case

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** Add calendar months; every date used has a day of 28 or less, so the day never overflows. */
export function addMonths(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const total = y * 12 + (m - 1) + n;
  return iso(Math.floor(total / 12), (total % 12) + 1, d);
}

export function addDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}

const MONTH_NUMBER: Record<string, number> = {
  January: 1,
  February: 2,
  March: 3,
  April: 4,
  May: 5,
  June: 6,
  July: 7,
  August: 8,
  September: 9,
  October: 10,
  November: 11,
  December: 12,
};

/** A date in words read back to 'YYYY-MM-DD'. */
export function readDate(words: string | undefined): string {
  const m = /^(\d+) (\w+) (\d{4})$/.exec(words ?? '');
  if (m === null) return '';
  return iso(Number(m[3]), MONTH_NUMBER[m[2] ?? ''] ?? 0, Number(m[1]));
}

const SET_ID = 'L18.set-name-case';
const SET_VERSION = 2;

const RIGHT_SECTION = 'Section 17';
const FAIL_RIGHT = 'The Central Government allots a new name, and the Registrar records it and issues a fresh certificate';

const DATE_WORDS = String.raw`(\d+ \w+ \d{4})`;

export const setNameCaseTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c4', 'set', 'complex', 7, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const llp = rng.pick(FIRMS);
    const incorporated = iso(rng.int(2024, 2025), rng.int(1, 12), rng.int(1, 28));
    const direction = addMonths(incorporated, rng.int(7, 14));
    const last = addMonths(direction, 3);
    const changed = addDays(direction, rng.int(20, 60));
    const noticeDays = rng.pick([10, 14, 15, 16, 20, 30]);
    const notice = addDays(changed, noticeDays);
    const applied = addMonths(incorporated, rng.pick([18, 30, 35, 36, 37, 42, 50]));
    const inTime = applied <= addMonths(incorporated, 36);
    const noticeOk = noticeDays <= 15;

    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const conventions = [ACT];
    const base = { templateId: SET_ID, topicId: TOPIC, conceptId: 'c4', difficulty: 'complex' as const, conventions, hints: [], working: [] };

    const section: McqQuestion = {
      ...base,
      id: id(1),
      kind: 'mcq',
      marks: 1,
      prompt: { text: `Under which section can the Central Government direct ${llp} LLP to change its name?` },
      explanation: `${RIGHT_SECTION}: it deals with an LLP registered under a name identical with or too nearly resembling that of another LLP, a company or a registered trade mark.`,
      ...mcqFromErrors(rng, RIGHT_SECTION, [
        err('Section 19', 'Chose the voluntary route.', 'Section 19 lets an LLP change its name of its own accord; it gives no power of direction.', true),
        err('Section 16', 'Chose the reservation section.', 'Section 16 deals with reserving a name before it is used.'),
        err('Section 15', 'Stopped at the ban on such names.', 'Section 15 stops a name being registered; it says nothing on rectifying one already registered.'),
      ]),
    };

    const deadline: McqQuestion = {
      ...base,
      id: id(2),
      kind: 'mcq',
      marks: 1,
      prompt: { text: `By what date must ${llp} LLP change its name?` },
      explanation: `${dateWords(last)}: three months from the direction of ${dateWords(direction)}.`,
      ...mcqFromErrors(rng, dateWords(last), [
        err(dateWords(addMonths(incorporated, 3)), 'Counted from the date of incorporation.', 'The three months run from the direction.', true),
        err(dateWords(addDays(direction, 15)), 'Used the period for notice to the Registrar.', 'Fifteen days is the time to tell the Registrar after the name has changed.'),
        err(dateWords(addMonths(direction, 36)), 'Used the trade mark proprietor’s period.', 'Three years is the time for the proprietor’s application, not for obeying a direction.'),
      ]),
    };

    const noticeTf: TfQuestion = {
      ...base,
      id: id(3),
      kind: 'tf',
      marks: 2,
      prompt: { text: `${TF_ASK}\n\n${llp} LLP changes its name on ${dateWords(changed)} and gives notice of the change, with the order, to the Registrar on ${dateWords(notice)}. The notice is in time.` },
      explanation: `${noticeOk ? 'True' : 'False'}. The notice comes ${noticeDays} days after the change, against a limit of fifteen days.`,
      answer: noticeOk,
      reason: `Section 17(2) requires notice within fifteen days from the change, and ${noticeDays} days ${noticeOk ? 'is within' : 'is beyond'} that period.`,
      errors: [
        noticeOk
          ? err(false, 'Counted the time too strictly.', `${noticeDays} days does not go beyond fifteen days.`, true)
          : err(true, 'Allowed the longer period of thirty days.', 'Thirty days is the time for updating the LLP agreement; the notice has fifteen days.', true),
      ],
    };

    const markTf: TfQuestion = {
      ...base,
      id: id(4),
      kind: 'tf',
      marks: 2,
      prompt: { text: `${TF_ASK}\n\nSuppose instead that the proprietor of a registered trade mark had applied against the name on ${dateWords(applied)}, the name not having been changed since incorporation. The application is in time.` },
      explanation: `${inTime ? 'True' : 'False'}. Three years from incorporation end on ${dateWords(addMonths(incorporated, 36))}.`,
      answer: inTime,
      reason: `Section 17 requires the proprietor to apply within three years of incorporation, which end on ${dateWords(addMonths(incorporated, 36))}, so an application on ${dateWords(applied)} is ${inTime ? 'in time' : 'too late'}.`,
      errors: [
        inTime
          ? err(false, 'Used too short a period.', 'The proprietor has three years, not three months.', true)
          : err(true, 'Thought the proprietor has no time limit.', 'The application must be made within three years.', true),
      ],
    };

    const failure: McqQuestion = {
      ...base,
      id: id(5),
      kind: 'mcq',
      marks: 1,
      prompt: { text: `What follows if ${llp} LLP does not change its name as directed?` },
      explanation: `${FAIL_RIGHT}, under Section 17(3).`,
      ...mcqFromErrors(rng, FAIL_RIGHT, [
        err('The LLP is dissolved at once', 'Assumed the harshest outcome.', 'Section 17(3) keeps the LLP alive and gives it a new name.', true),
        err('The LLP keeps its name until a court orders otherwise', 'Thought the direction has no force of its own.', 'Section 17(3) gives the Central Government power to allot a name.'),
        err('The partners lose their limited liability', 'Mixed this up with fraud.', 'Unlimited liability under Section 30 is for fraud, not for keeping a name.'),
      ]),
    };

    return {
      prompt: {
        text: `${llp} LLP was incorporated on ${dateWords(incorporated)}. ${llp} Limited, a company with an older name, applied to the Central Government. On ${dateWords(direction)} the Central Government directed ${llp} LLP to change its name. Answer every part.`,
      },
      conventions,
      hints: ['Section 17 has several periods: tell them apart by what each one runs from.', 'A direction leads to a change, then a notice; failure leads to a new name.'],
      working: [
        { title: 'Part 1', text: 'Section 17 gives the power of direction.' },
        { title: 'Part 2', text: `${dateWords(direction)} plus three months is ${dateWords(last)}.` },
        { title: 'Part 3', text: `${dateWords(changed)} to ${dateWords(notice)} is ${noticeDays} days, against fifteen days.` },
        { title: 'Part 4', text: `${dateWords(incorporated)} plus three years is ${dateWords(addMonths(incorporated, 36))}.` },
        { title: 'Part 5', text: FAIL_RIGHT },
      ],
      explanation: 'Section 17 is the rectification route: a direction, three months to obey it, fifteen days to tell the Registrar, and a new name allotted on failure.',
      items: [section, deadline, noticeTf, markTf, failure],
    };
  },
  verify(q) {
    if (q.items.length !== 5) return false;
    const m = new RegExp(`was incorporated on ${DATE_WORDS}\\..* On ${DATE_WORDS} the Central Government directed`).exec(q.prompt.text);
    const [section, deadline, notice, mark, failure] = q.items;
    if (m === null || section?.kind !== 'mcq' || deadline?.kind !== 'mcq' || notice?.kind !== 'tf' || mark?.kind !== 'tf' || failure?.kind !== 'mcq') return false;
    const incorporated = readDate(m[1]);
    const direction = readDate(m[2]);
    const n = new RegExp(`changes its name on ${DATE_WORDS} and gives notice .* on ${DATE_WORDS}\\.`).exec(notice.prompt.text);
    const a = new RegExp(`had applied against the name on ${DATE_WORDS},`).exec(mark.prompt.text);
    if (n === null || a === null) return false;
    const gap = (Date.parse(readDate(n[2])) - Date.parse(readDate(n[1]))) / 86400000;
    const limit = addMonths(incorporated, 36);
    return (
      mcqOk(section, 'Section 17') &&
      mcqOk(deadline, dateWords(addMonths(direction, 3))) &&
      notice.answer === gap <= 15 &&
      mark.answer === readDate(a[1]) <= limit &&
      mcqOk(failure, 'The Central Government allots a new name, and the Registrar records it and issues a fresh certificate') &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

export const formationTemplates: Template[] = [mcqIncorporationOrderTemplate, tfIncorporationTemplate, mcqNameRuleTemplate, tfNameTemplate, setNameCaseTemplate];
