/**
 * L17 registration of a firm (c1): Sections 56 to 63 and 70. Whether and when to register, the
 * statement, who signs it, the name rule, the steps in order, and later changes in the Register.
 */
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import { ACT, CENTRAL, ROMAN, bankMcq, bankTf, err, mcqBody, mcqOk, meta, neighbourSwaps, pickVars, readLabelled, sequenceText, type Body, type McqScenario, type TfEntry } from './L17.shared';

// ---------------------------------------------------------------- mcq: procedure (c1)

const AT_ANY_TIME = 'The firm may be registered at any time; the Act sets no time limit';
const OPTIONAL = 'The firm is lawful: registration is optional, though an unregistered firm suffers the disabilities in Section 69';
const ALL_SIGN = 'The statement must be signed and verified by all the partners, or by their agents specially authorised';
const TO_REGISTRAR = 'To the Registrar of Firms of an area where a place of business of the firm is, or is proposed to be, situated';
const NO_RATIO = 'It need not be stated: the Act asks for the firm name, its places of business, the date each partner joined, the partners’ names and addresses, and the firm’s duration';
const NAME_RULE = 'The word cannot be used unless the State Government consents in writing';
const ON_SATISFIED = 'The Registrar records an entry of the statement in the Register of Firms and files the statement';

const PROCEDURE: McqScenario[] = [
  {
    id: 'when',
    text: '{p} and {q} have run {firm} for three years without registering it. They now wish to register the firm.',
    answer: AT_ANY_TIME,
    wrong: [
      err('Too late: a firm must be registered within one year of its formation', 'Read a time limit into the Act.', 'Section 58 says the registration may be effected at any time.', true),
      err('Too late: a firm can be registered only when it is formed', 'Thought registration belongs only to the start of a firm.', 'Section 58 allows registration at any time.'),
      err('They need an order of the court to register now', 'Thought a late registration needs permission.', 'Registration is an application to the Registrar, and no court is involved.'),
    ],
    rule: 'Section 58(1): the registration of a firm may be effected at any time, so three years’ delay is no obstacle.',
  },
  {
    id: 'optional',
    text: '{x} says that {firm}, which {p} and {q} have never registered, is an illegal association, because the Act requires every firm to be registered.',
    answer: OPTIONAL,
    wrong: [
      err('The firm is illegal and its contracts are void', 'Treated non-registration as illegality.', 'The Act does not make registration compulsory; it only attaches disabilities to an unregistered firm.', true),
      err('The firm is lawful, and non-registration has no effect at all', 'Forgot Section 69.', 'An unregistered firm cannot sue on its contracts.'),
      err('The firm is not a partnership until it is registered', 'Thought registration creates the partnership.', 'A partnership arises from the agreement between the partners, not from registration.'),
    ],
    rule: 'The Act makes registration optional. Non-registration does not make a firm illegal; its effect is the set of disabilities in Section 69.',
  },
  {
    id: 'sign',
    text: '{firm} has three partners, {p}, {q} and {r}. {p}, the managing partner, proposes to sign the statement for registration alone.',
    answer: ALL_SIGN,
    wrong: [
      err('The managing partner’s signature is enough', 'Applied a partner’s implied authority to the statement.', 'Section 58(1) requires the signature of all the partners or their specially authorised agents.', true),
      err('Any two of the partners may sign', 'Thought a majority is enough.', 'Every partner must sign, personally or through a specially authorised agent.'),
      err('No signature is needed, as the fee identifies the firm', 'Overlooked the signature rule.', 'The statement must be signed and verified.'),
    ],
    rule: 'Section 58(1): the statement must be signed by all the partners or by their agents specially authorised; Section 58(2): each person signing must verify it in the prescribed manner.',
  },
  {
    id: 'where',
    text: '{firm}, with its only place of business in Pune, wants to apply for registration.',
    answer: TO_REGISTRAR,
    wrong: [
      err('To the Registrar of Companies of the State', 'Mixed up firms and companies.', 'A firm is registered with the Registrar of Firms; the Registrar of Companies deals with companies.', true),
      err('To the District Court of the area', 'Thought registration is a court process.', 'Registration is done by the Registrar, not a court.'),
      err('To the Income Tax Department', 'Mixed up registration with tax filing.', 'The Act names the Registrar of Firms.'),
    ],
    rule: 'Section 58(1): the statement is sent by post or delivered to the Registrar of the area in which a place of business of the firm is, or is proposed to be, situated.',
  },
  {
    id: 'ratio',
    text: '{p} and {q}, preparing the statement for registering {firm}, ask whether it must state their profit-sharing ratio.',
    answer: NO_RATIO,
    wrong: [
      err('It must be stated, as the statement must set out every term of the partnership agreement', 'Thought the statement copies the agreement.', 'Section 58 lists the particulars, and the profit-sharing ratio is not among them.', true),
      err('It must be stated, and each partner’s capital too', 'Added financial particulars the Act does not ask for.', 'Neither figure is among the particulars in Section 58.'),
      err('The statement needs nothing except the firm name', 'Thought the statement is only a name reservation.', 'Section 58 lists six particulars.'),
    ],
    rule: 'Section 58(1) lists the firm name, the place or principal place of business, other places of business, the date each partner joined, the partners’ names in full and permanent addresses, and the duration of the firm.',
  },
  {
    id: 'name',
    text: '{p} and {q} wish to register their firm under the name "Royal {firm}".',
    answer: NAME_RULE,
    wrong: [
      err('Any name may be used, as a firm chooses its own name', 'Overlooked the restricted words.', 'Section 58(3) restricts words such as Crown, Imperial, King, Queen and Royal.', true),
      err('The word is banned outright, and no consent can cure it', 'Missed the consent exception.', 'The State Government may consent in writing to the use of the word.'),
      err('The word needs the consent of the Registrar of Companies', 'Named the wrong authority.', 'The consent is that of the State Government.'),
    ],
    rule: 'Section 58(3): a firm name shall not contain words such as Crown, Emperor, Empress, Empire, Imperial, King, Queen or Royal, or words implying the sanction of Government, unless the State Government signifies its consent in writing.',
  },
  {
    id: 'satisfied',
    text: 'The Registrar is satisfied that the statement for {firm} complies with Section 58.',
    answer: ON_SATISFIED,
    wrong: [
      err('The Registrar issues a licence to carry on business', 'Took registration for a business licence.', 'The Act speaks of an entry in the Register of Firms, not a licence.', true),
      err('The Registrar sends the statement to the State Government for approval', 'Added an approval stage.', 'Section 59 leaves the matter with the Registrar.'),
      err('The partners must first publish the statement in a newspaper', 'Mixed up registration with public notice.', 'Publication is for later events such as dissolution, not for registration.'),
    ],
    rule: 'Section 59: when the Registrar is satisfied that Section 58 has been complied with, the Registrar records an entry of the statement in the Register of Firms and files the statement.',
  },
];

const PROCEDURE_KEY: Record<string, string> = { when: AT_ANY_TIME, optional: OPTIONAL, sign: ALL_SIGN, where: TO_REGISTRAR, ratio: NO_RATIO, name: NAME_RULE, satisfied: ON_SATISFIED };

export const mcqProcedureTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-registration-procedure',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'What is the correct position under the Act?',
  scenarios: PROCEDURE,
  key: PROCEDURE_KEY,
  conventions: [CENTRAL],
  version: 2,
  hints: ['Sections 58 and 59 deal with the statement, who signs it, where it goes and what the Registrar does.', 'Registration is optional and has no time limit.'],
});

// ---------------------------------------------------------------- tf: registration (c1)

const REG_STATEMENTS: TfEntry[] = [
  { id: 'optional', text: 'Registration of a partnership firm is optional under the Act.', answer: true, reason: 'The Act does not compel registration; it attaches the disabilities in Section 69 to a firm that is not registered.', mistake: 'Thought every firm must register.', why: 'Non-registration brings disabilities, not illegality.' },
  { id: 'any-time', text: 'A firm may be registered at any time, even many years after it was formed.', answer: true, reason: 'Section 58(1) says the registration of a firm may be effected at any time.', mistake: 'Read a time limit into the Act.', why: 'The Act sets none.' },
  { id: 'all-sign', text: 'The statement for registering {firm} must be signed by all its partners or by their agents specially authorised.', answer: true, reason: 'Section 58(1) requires the signature of all the partners or their specially authorised agents, and Section 58(2) requires each signer to verify the statement.', mistake: 'Thought one partner may sign for all.', why: 'Every partner must sign, personally or through an agent specially authorised.' },
  { id: 'false', text: '{p} signs the statement for registering {firm}, knowing that a date in it is false. {p} commits an offence under the Act.', answer: true, reason: 'Section 70 makes it an offence, punishable with imprisonment, fine or both, to sign such a statement knowing it to be false or incomplete.', mistake: 'Thought a wrong particular has no consequence.', why: 'The Act punishes false particulars.' },
  { id: 'compulsory', text: 'A firm that is not registered is an illegal association.', answer: false, reason: 'Registration is optional; an unregistered firm is lawful and only suffers the disabilities in Section 69.', mistake: 'Treated non-registration as illegality.', why: 'The Act attaches disabilities, not illegality.' },
  { id: 'one-year', text: 'A firm must apply for registration within one year of its formation.', answer: false, reason: 'Section 58(1) lets a firm be registered at any time, so there is no such limit.', mistake: 'Read a time limit into the Act.', why: 'The Act sets none.' },
  { id: 'capital', text: 'The statement for registering {firm} must state the capital of each partner.', answer: false, reason: 'Section 58(1) lists the firm name, places of business, the dates the partners joined, their names and addresses, and the duration of the firm; capital is not one of them.', mistake: 'Added a particular the Act does not ask for.', why: 'Capital is a matter for the partners’ agreement.' },
  { id: 'creates', text: 'A partnership between {p} and {q} comes into existence only when the firm is entered in the Register of Firms.', answer: false, reason: 'A partnership arises from the agreement between the partners; registration only records the firm in the Register.', mistake: 'Thought registration creates the partnership.', why: 'A firm exists before it is registered.' },
];

const REG_VERDICTS: Record<string, boolean> = { optional: true, 'any-time': true, 'all-sign': true, false: true, compulsory: false, 'one-year': false, capital: false, creates: false };

export const tfRegistrationTemplate = bankTf({
  id: 'L17.tf-registration',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: REG_STATEMENTS,
  key: REG_VERDICTS,
  conventions: [CENTRAL],
  version: 2,
  hints: ['Registration is optional, may be done at any time, and records the firm; it does not create it.'],
});

// ---------------------------------------------------------------- mcq: the steps in order (c1)

const STEPS = [
  'Preparing the statement in the prescribed form',
  'Signing and verifying of the statement by all the partners or their authorised agents',
  'Sending or delivering the statement with the prescribed fee to the Registrar',
  'The Registrar being satisfied that Section 58 has been complied with',
  'Recording an entry in the Register of Firms and filing the statement',
] as const;

const STEP_BEFORE: Record<string, string> = {
  [STEPS[0]]: 'nothing can be signed or sent until the statement exists',
  [STEPS[1]]: 'only a signed and verified statement can be sent in',
  [STEPS[2]]: 'the Registrar can examine only what has been received',
  [STEPS[3]]: 'the entry follows the Registrar’s satisfaction',
};

function stepRank(text: string): number {
  const rules: [RegExp, number][] = [
    [/^Preparing/, 1],
    [/^Signing/, 2],
    [/^Sending/, 3],
    [/^The Registrar being/, 4],
    [/^Recording/, 5],
  ];
  return rules.find(([re]) => re.test(text))?.[1] ?? 0;
}

const ORDER_ASK = 'Arrange these steps in the order in which they happen:';

export const mcqRegistrationOrderTemplate: Template<McqQuestion> = {
  ...meta('L17.mcq-registration-order', 'c1', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const skip = rng.int(0, STEPS.length - 1);
    const order = STEPS.filter((_, i) => i !== skip);
    const shown = rng.shuffle(order);
    if (shown.every((s, i) => s === order[i])) return null;
    const swaps = neighbourSwaps(order);
    const errors = swaps.map(({ at, seq }) => {
      const first = order[at] ?? '';
      const second = order[at + 1] ?? '';
      return err(sequenceText(shown, seq), `Put “${second}” before “${first}”.`, `“${first}” comes first: ${STEP_BEFORE[first] ?? ''}.`, at === swaps.length - 1 ? true : undefined);
    });
    const list = shown.map((s, i) => `${ROMAN[i]} ${s}`).join('\n');
    return mcqBody(rng, {
      prompt: { text: `${v.p} and ${v.q} decide to register ${v.firm}.\n\n${ORDER_ASK}\n${list}` },
      conventions: [ACT, CENTRAL],
      hints: ['The partners act first: the statement is made, signed and sent in.', 'The Registrar acts last.'],
      working: [{ title: 'The route to the Register', text: order.map((s) => `${ROMAN[shown.indexOf(s)]} ${s}`).join(', then ') + '.' }],
      explanation: `${sequenceText(shown, order)}. Under Sections 58 and 59 the statement is prepared, signed and verified, then sent with the fee; the Registrar, once satisfied, makes the entry and files the statement.`,
      correct: sequenceText(shown, order),
      errors,
    });
  },
  verify(q) {
    if (q.conventions[0] !== ACT || !q.prompt.text.includes(ORDER_ASK)) return false;
    const shown = readLabelled(q.prompt.text);
    if (shown.length !== 4 || shown.some((s) => stepRank(s) === 0)) return false;
    const sorted = [...shown].sort((a, b) => stepRank(a) - stepRank(b));
    return mcqOk(q, sequenceText(shown, sorted));
  },
};

// ---------------------------------------------------------------- mcq: changes after registration (c1)

const S60 = 'Send the Registrar a statement of the change, with the fee, signed and verified as for registration (Section 60)';
const S61 = 'Any partner or authorised agent may send the Registrar an intimation of it (Section 61)';
const S62 = 'Any partner or authorised agent may send the Registrar an intimation of the change (Section 62)';
const S63 = 'A partner concerned, or an authorised agent, may give the Registrar notice of the change with its date (Section 63)';
const FRESH = 'Register the firm afresh as a new firm';
const NOTHING = 'Do nothing: the Register does not record such a matter';
const COURT = 'Obtain an order of the court directing the Registrar to change the Register';

const fresh = err(FRESH, 'Thought any change needs a fresh registration.', 'The Act keeps the Register up to date by statements and notices, without a new registration.');
const nothing = err(NOTHING, 'Thought the Register stays as first entered.', 'The Act has a provision for recording this change.');
const court = err(COURT, 'Thought a court must order the change.', 'The partners deal with the Registrar directly.');

const CHANGES: McqScenario[] = [
  {
    id: 'name',
    text: '{firm}, a registered firm, wants to change its firm name.',
    answer: S60,
    wrong: [err(S61, 'Treated the firm name like a branch.', 'A change of firm name needs a signed and verified statement, not a simple intimation.', true), fresh, court],
    rule: 'Section 60: a change in the firm name or the principal place of business is recorded on a statement, with the fee, signed and verified as under Section 58.',
  },
  {
    id: 'principal',
    text: '{firm}, a registered firm, moves its principal place of business from Nagpur to Nashik.',
    answer: S60,
    wrong: [err(S61, 'Took the principal place of business for a branch.', 'Section 61 covers other places of business; the principal place falls under Section 60.', true), fresh, nothing],
    rule: 'Section 60: a change in the principal place of business is recorded on a statement, with the fee, signed and verified as under Section 58.',
  },
  {
    id: 'branch',
    text: '{firm}, a registered firm, opens a new branch at Thane in addition to its principal place of business.',
    answer: S61,
    wrong: [err(S60, 'Took a branch for the principal place of business.', 'A branch needs only an intimation by any partner or agent.', true), fresh, court],
    rule: 'Section 61: when a registered firm begins or stops business at a place other than its principal place of business, any partner or agent may send intimation to the Registrar.',
  },
  {
    id: 'address',
    text: '{p}, a partner of {firm}, a registered firm, moves house, so {p}’s permanent address changes.',
    answer: S62,
    wrong: [err(S60, 'Thought every change needs a statement signed by all.', 'A partner’s name or permanent address needs only an intimation.', true), fresh, nothing],
    rule: 'Section 62: when an alteration occurs in the name or permanent address of a partner, any partner or agent may send intimation to the Registrar.',
  },
  {
    id: 'joins',
    text: '{x} joins {firm}, a registered firm, as a new partner, and the others carry on the business.',
    answer: S63,
    wrong: [err(FRESH, 'Thought a new partner makes a new firm for the Register.', 'A change in the constitution of a registered firm is noted on a notice under Section 63.', true), err(S60, 'Thought every change needs a statement signed by all.', 'Section 60 covers the firm name and principal place of business.'), nothing],
    rule: 'Section 63(1): when a change occurs in the constitution of a registered firm, any incoming, continuing or outgoing partner may give notice of the change and its date to the Registrar.',
  },
  {
    id: 'retires',
    text: '{p} retires from {firm}, a registered firm, and the other partners carry on the business.',
    answer: S63,
    wrong: [err(NOTHING, 'Thought a retirement is a private matter.', 'A change in the constitution of a registered firm is noted under Section 63, and a retiring partner has every reason to see it done.', true), fresh, err(S61, 'Applied the branch rule.', 'Section 61 covers places of business.')],
    rule: 'Section 63(1): when a change occurs in the constitution of a registered firm, any incoming, continuing or outgoing partner may give notice of the change and its date to the Registrar.',
  },
];

const CHANGES_KEY: Record<string, string> = { name: S60, principal: S60, branch: S61, address: S62, joins: S63, retires: S63 };

export const mcqRegisterChangesTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-register-changes',
  conceptId: 'c1',
  difficulty: 'medium',
  ask: 'What does the Act provide for recording this in the Register of Firms?',
  scenarios: CHANGES,
  key: CHANGES_KEY,
  conventions: [CENTRAL],
  version: 2,
  hints: ['Firm name and principal place of business: a full statement. Branches and a partner’s name or address: a simple intimation.', 'A change in the partners: a notice under Section 63.'],
});

export const registerTemplates: Template[] = [mcqProcedureTemplate, tfRegistrationTemplate, mcqRegistrationOrderTemplate, mcqRegisterChangesTemplate] as Template[];
