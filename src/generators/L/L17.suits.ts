/**
 * L17 effects of non-registration (c2) and what Section 69 leaves open (c3). The case set and the
 * case answer share three fact patterns; `classify` reads the pattern back from the printed prompt.
 */
import type { CommonError, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { ACT, SMALL_CLAIM_TEXT, bankMcq, bankTf, caseSteps, err, fill, longTemplate, mcqBody, mcqItem, mcqOk, meta, optionText, pickVars, tfItem, type Body, type McqScenario, type TfEntry, type Vars } from './L17.shared';

const SHOWN = 'The firm is registered and the persons suing are shown in the Register of Firms as partners only where the facts say so.';

// ---------------------------------------------------------------- tf: effects (c2)

const EFFECT_STATEMENTS: TfEntry[] = [
  { id: 'no-suit', text: '{firm}, an unregistered firm, cannot file a suit against {t} to enforce a right arising from a contract.', answer: true, reason: 'Section 69(2): no suit to enforce a right arising from a contract shall be instituted by or on behalf of a firm against a third party unless the firm is registered.', mistake: 'Thought non-registration has no effect on suits.', why: 'This is the chief disability of an unregistered firm.' },
  { id: 'partner-bar', text: '{p}, a partner of an unregistered firm, cannot sue {q}, another partner, to enforce a right arising from their partnership contract.', answer: true, reason: 'Section 69(1): a person suing as a partner cannot enforce such a right against the firm or a partner unless the firm is registered and that person is shown in the Register as a partner.', mistake: 'Thought the bar stops only suits against outsiders.', why: 'Section 69(1) covers suits between partners as well.' },
  { id: 'third-can', text: '{t} can sue {firm}, an unregistered firm, to recover a debt that the firm owes.', answer: true, reason: 'Section 69 restricts only the firm and its partners; a third party’s right to sue an unregistered firm is untouched.', mistake: 'Thought an unregistered firm cannot be sued.', why: 'The disabilities fall on the firm, not on those who deal with it.' },
  { id: 'set-off', text: 'Sued by {t} for {amt}, {firm}, an unregistered firm, cannot claim a set-off of {amt2} that {t} owes it under another contract.', answer: true, reason: 'Section 69(3) applies the bar to a claim of set-off, so the firm cannot set off a contractual claim of more than the small-claims limit.', mistake: 'Thought the bar stops only suits.', why: 'The bar also covers a claim of set-off and other proceedings to enforce a contractual right.' },
  { id: 'firm-immune', text: '{firm}, being unregistered, cannot be sued by anyone.', answer: false, reason: 'Section 69 bars suits by an unregistered firm and its partners, not suits against the firm by third parties.', mistake: 'Reversed the direction of the bar.', why: 'Third parties keep their rights against the firm.' },
  { id: 'can-sue', text: '{firm}, an unregistered firm, can sue {t} for the price of goods sold, as long as the partners sign the plaint.', answer: false, reason: 'Section 69(2) bars a suit by or on behalf of an unregistered firm to enforce a right arising from a contract, whoever signs the plaint.', mistake: 'Thought the partners’ signatures cure the bar.', why: 'The bar turns on registration.' },
  { id: 'void', text: 'A contract made by {firm} with {t} is void because the firm is unregistered.', answer: false, reason: 'Non-registration does not touch the validity of the firm’s contracts; it only stops the firm from suing on them.', mistake: 'Treated non-registration as making contracts void.', why: 'The contract stands, and the other party can enforce it.' },
  { id: 'partner-free', text: '{p}, a partner in an unregistered firm that is still running, can sue the firm for {p}’s share of profits, because Section 69 applies only to outsiders.', answer: false, reason: 'Section 69(1) bars a suit by a partner against the firm or another partner to enforce a right arising from a contract or conferred by the Act.', mistake: 'Thought the bar stops only suits against outsiders.', why: 'Section 69(1) is aimed at suits between partners.' },
];

const EFFECT_VERDICTS: Record<string, boolean> = { 'no-suit': true, 'partner-bar': true, 'third-can': true, 'set-off': true, 'firm-immune': false, 'can-sue': false, void: false, 'partner-free': false };

export const tfEffectsTemplate = bankTf({
  id: 'L17.tf-non-registration',
  conceptId: 'c2',
  difficulty: 'easy',
  entries: EFFECT_STATEMENTS,
  key: EFFECT_VERDICTS,
  hints: ['The bar falls on the firm and its partners, not on outsiders.', 'It stops enforcement; it does not make the firm or its contracts illegal.'],
});

// ---------------------------------------------------------------- mcq: can the suit be brought? (c2)

const Y_REG = 'Yes: the firm is registered and the persons suing are shown in the Register as partners';
const N_FIRM = 'No: Section 69(2) bars a suit by an unregistered firm to enforce a contract';
const N_PARTNER = 'No: Section 69(1) bars a suit by a partner of an unregistered firm';
const N_NOT_SHOWN = 'No: Section 69(1) requires the person suing to be shown in the Register as a partner';
const Y_THIRD = 'Yes: Section 69 does not restrict a third party who sues an unregistered firm';
const Y_LATER = 'Yes: the firm is registered when the suit is filed, and it does not matter that the contract came first';
const N_SETOFF = 'No: Section 69(3) applies the bar to a claim of set-off';
const N_DURING = 'No: the suit was barred when filed, so the firm must withdraw it and file a fresh suit';
const N_NEW = 'No: Section 69(2) requires every person suing to be shown in the Register as a partner';
const Y_SURVIVE = 'Yes: the firm is registered, and both persons suing are shown in the Register as partners';

const SUIT_CASES: McqScenario[] = [
  {
    id: 'firm-v-t',
    text: '{firm}, an unregistered firm, sold goods worth {amt} to {t} and has not been paid. The firm wants to sue {t} for the price.',
    answer: N_FIRM,
    wrong: [
      err('Yes: the debt is a genuine one, so the firm can sue for it', 'Thought a genuine debt overrides the bar.', 'Section 69(2) stops the suit however genuine the debt is.', true),
      err('Yes: a firm may always sue on its own contracts', 'Forgot Section 69.', 'A firm may sue on its contracts only if it is registered.'),
      err('Yes: the partners may sue in their own names instead', 'Thought suing in the partners’ names avoids the bar.', 'Section 69(2) covers a suit by or on behalf of the firm.'),
    ],
    rule: 'Section 69(2): no suit to enforce a right arising from a contract can be filed by or on behalf of a firm against a third party unless the firm is registered.',
  },
  {
    id: 'registered',
    text: '{firm} is registered, and {p} and {q}, its partners, are shown in the Register of Firms. The firm sold goods worth {amt} to {t}, who has not paid. The firm sues {t} through {p} and {q}.',
    answer: Y_REG,
    wrong: [
      err('No: a firm can never sue in its own name', 'Thought a firm has no way to sue.', 'A registered firm can sue on its contracts.', true),
      err('No: the suit must be approved by the Registrar', 'Added a step the Act does not have.', 'The Registrar has no part in a firm’s suits.'),
      err('No: every debt of a firm must first be referred to arbitration', 'Added a step the Act does not have.', 'The Act has no such rule.'),
    ],
    rule: 'Section 69(2) is met: the firm is registered and the persons suing are shown in the Register as partners.',
  },
  {
    id: 'partner',
    text: '{p}, {q} and {r} run {firm}, an unregistered firm that is still in business. {p} wants to sue {q} to enforce a right under their partnership agreement.',
    answer: N_PARTNER,
    wrong: [
      err('Yes: the bar in Section 69 stops only suits against third parties', 'Thought the bar is only about outsiders.', 'Section 69(1) is aimed at suits between partners and against the firm.', true),
      err('Yes: a written partnership agreement overrides the bar', 'Thought a deed cures non-registration.', 'The bar turns on registration, not on the form of the agreement.'),
      err('Yes: any partner may sue any other at any time', 'Forgot Section 69.', 'Section 69(1) needs a registered firm.'),
    ],
    rule: 'Section 69(1): a person suing as a partner cannot enforce a right arising from a contract, or conferred by the Act, against the firm or a partner unless the firm is registered and the person is shown in the Register as a partner.',
  },
  {
    id: 'not-shown',
    text: '{firm} is registered, but {p}, who joined it as a partner last year, has never been entered in the Register of Firms. {p} wants to sue {q}, another partner, to enforce a right under the partnership agreement.',
    answer: N_NOT_SHOWN,
    wrong: [
      err('Yes: the firm is registered, and that is all the Act asks', 'Stopped at the firm’s registration.', 'Section 69(1) also requires the person suing to be shown in the Register as a partner.', true),
      err('Yes: joining the firm makes a person a partner for every purpose', 'Confused being a partner with being shown as one.', 'For a suit, the Register decides.'),
      err('Yes: the bar applies only to firms that were never registered', 'Read the bar too narrowly.', 'The person suing must also be shown as a partner.'),
    ],
    rule: 'Section 69(1) has two requirements: the firm must be registered, and the person suing must be or have been shown in the Register as a partner.',
  },
  {
    id: 't-v-firm',
    text: '{t} sold goods worth {amt} to {firm}, an unregistered firm, and has not been paid. {t} wants to sue the firm for the price.',
    answer: Y_THIRD,
    wrong: [
      err('No: an unregistered firm cannot be a party to a suit at all', 'Reversed the direction of the bar.', 'Section 69 stops suits by the firm, not suits against it.', true),
      err('No: the contract with an unregistered firm is void', 'Treated the contract as void.', 'Non-registration does not affect the validity of the contract.'),
      err('No: {t} must first get the firm registered', 'Put the duty on the third party.', 'A third party has nothing to do with the firm’s registration.'),
    ],
    rule: 'Section 69 binds the firm and its partners. A third party keeps the full right to sue an unregistered firm and its partners.',
  },
  {
    id: 'later',
    text: '{firm} supplied goods worth {amt} to {t} in February, when it was not registered. In August it was registered, with {p} and {q} shown as partners. In September {p} and {q} file a suit for the firm against {t} for the price.',
    answer: Y_LATER,
    wrong: [
      err('No: the firm must have been registered when the contract was made', 'Tested registration at the date of the contract.', 'Section 69(2) is about instituting a suit, so registration is needed when the suit is filed.', true),
      err('No: a firm that begins unregistered can never sue', 'Thought the bar is permanent.', 'Registering at any time before suing removes the bar for that suit.'),
      err('No: the firm needs the leave of the court to sue on an earlier contract', 'Added a step the Act does not have.', 'The Act has no such requirement.'),
    ],
    rule: 'Section 69(2) says no suit shall be instituted unless the firm is registered, so the test is applied when the suit is filed. The firm was then registered, and the persons suing were shown as partners.',
  },
  {
    id: 'set-off',
    text: '{t} sues {firm}, an unregistered firm, for {amt}. In its defence the firm wants to claim a set-off of {amt2} that {t} owes it under a separate contract.',
    answer: N_SETOFF,
    wrong: [
      err('Yes: the bar stops only suits, and a set-off is a defence', 'Thought a defence escapes the bar.', 'Section 69(3) extends the bar to a claim of set-off.', true),
      err('Yes: a firm that is sued is free to raise any claim', 'Thought being sued removes the bar.', 'The firm can defend itself on the merits, but cannot enforce its own contractual claim of this size.'),
      err('Yes: a claim of set-off is outside the Act', 'Overlooked Section 69(3).', 'The Act names a claim of set-off.'),
    ],
    rule: `Section 69(3): the bar applies also to a claim of set-off or other proceeding to enforce a right arising from a contract, and this claim is above the small-claims limit of ${SMALL_CLAIM_TEXT} in Section 69(4).`,
  },
  {
    id: 'during',
    text: '{firm}, an unregistered firm, files a suit against {t} in June for the price of goods worth {amt}. In July, with the suit pending, the firm is registered, with {p} and {q} shown as partners, and it carries on with the same suit.',
    answer: N_DURING,
    wrong: [
      err('Yes: registering while the suit is pending cures the defect', 'Thought a later registration repairs a suit already filed.', 'Section 69(2) is tested when the suit is instituted, and the firm was then unregistered.', true),
      err('Yes: a firm may be registered at any time, so the suit is saved', 'Stretched "at any time" to a suit already filed.', 'Section 58 lets the firm register at any time, but that does not rescue a suit already filed.'),
      err('Yes: the debt is a genuine one, so the suit may go on', 'Thought a genuine debt overrides the bar.', 'Section 69(2) stops the suit however genuine the debt is.'),
    ],
    rule: 'Section 69(2) is tested when the suit is instituted. This suit was filed before registration, so it is bad; the firm must withdraw it and, now registered, file a fresh suit.',
  },
  {
    id: 'new-partner',
    text: '{firm} is registered, with {p} and {q} shown as partners. {r} joins as a partner, but no notice of the change is given to the Registrar. {p}, {q} and {r} then file a suit for the firm against {t} for {amt} due on a contract.',
    answer: N_NEW,
    wrong: [
      err('Yes: the firm is registered, and that is all the Act asks', 'Stopped at the firm’s registration.', 'Section 69(2) also requires the persons suing to be or have been shown in the Register as partners.', true),
      err('Yes: the first registration covers every later partner', 'Thought registration covers future partners.', 'A new partner appears in the Register only after a notice under Section 63.'),
      err('Yes: two of the three persons suing are shown, which is a majority', 'Thought a majority is enough.', 'Every person suing must be shown.'),
    ],
    rule: 'Section 69(2): the firm must be registered, and the persons suing must be or have been shown in the Register as partners. {r} has never been shown there, so the suit fails.',
  },
  {
    id: 'survivors',
    text: '{firm} is registered, with {p}, {q} and {r} shown as partners. {r} dies, the deed says the firm shall continue, and the Registrar is not told. {p} and {q} then file a suit for the firm against {t} for {amt} due on a later contract.',
    answer: Y_SURVIVE,
    wrong: [
      err('No: the firm must be registered afresh after the death', 'Thought a change among the partners needs a fresh registration.', 'Section 69(2) needs a registered firm, and this firm stays registered.', true),
      err('No: the death must first be notified to the Registrar', 'Made a notice a condition of suing.', 'Section 63 lets the change be recorded, but Section 69(2) does not make that a condition here.'),
      err('No: the estate of {r} must join in the suit', 'Added a party the Act does not ask for.', 'Section 69(2) looks only to the persons suing.'),
    ],
    rule: 'Section 69(2) sets two tests: the firm is registered, and the persons suing are or have been shown in the Register as partners. Both are met, though the death has not been notified.',
  },
];

const SUIT_KEY: Record<string, string> = { 'firm-v-t': N_FIRM, registered: Y_REG, partner: N_PARTNER, 'not-shown': N_NOT_SHOWN, 't-v-firm': Y_THIRD, later: Y_LATER, 'set-off': N_SETOFF, during: N_DURING, 'new-partner': N_NEW, survivors: Y_SURVIVE };

export const mcqCanSueTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-can-the-suit-be-brought',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'Can the proceeding go ahead?',
  scenarios: SUIT_CASES,
  key: SUIT_KEY,
  conventions: [SHOWN],
  version: 2,
  hints: ['Ask who is suing: the firm, a partner, or an outsider.', 'Then ask whether the firm was registered, and the person suing shown as a partner, when the suit was filed.'],
});

// ---------------------------------------------------------------- mcq: the exceptions (c3)

const X_DISSOLVE = 'The right to sue for dissolution of the firm (Section 69(3)(a))';
const X_ACCOUNTS = 'The right to sue for accounts of a dissolved firm (Section 69(3)(a))';
const X_REALISE = 'The right to realise the property of a dissolved firm (Section 69(3)(a))';
const X_INSOLVENCY = 'The powers of an official assignee, receiver or court to realise an insolvent partner’s property (Section 69(3)(b))';
const X_PLACE = 'The exemption for a firm with no place of business in the territories to which the Act extends (Section 69(4)(a))';
const X_SMALL = 'The exemption for a small claim within the limit of Section 69(4)(b)';
const X_NONE = 'None: Section 69 bars the proceeding';

const none = (why: string) => err(X_NONE, 'Missed the exception.', why, true);
const other = (x: string, why: string) => err(x, 'Picked an exception the facts do not raise.', why);

const EXCEPTION_CASES: McqScenario[] = [
  {
    id: 'dissolve',
    text: '{p} and {q} are partners in {firm}, an unregistered firm. They have fallen out, and {p} files a suit asking the court to dissolve the firm.',
    answer: X_DISSOLVE,
    wrong: [none('The Act keeps open the right to sue for dissolution, so that partners are not trapped in an unregistered firm.'), other(X_ACCOUNTS, 'The firm has not yet been dissolved.'), other(X_REALISE, 'There is no dissolved firm yet.')],
    rule: 'Section 69(3)(a): the bar does not affect the enforcement of any right to sue for the dissolution of a firm.',
  },
  {
    id: 'accounts',
    text: '{firm}, an unregistered firm, was dissolved in March. {p}, a former partner, files a suit against {q} for accounts of the dissolved firm.',
    answer: X_ACCOUNTS,
    wrong: [none('The Act keeps open the right to sue for accounts of a dissolved firm.'), other(X_DISSOLVE, 'The firm is already dissolved.'), other(X_INSOLVENCY, 'No partner is insolvent.')],
    rule: 'Section 69(3)(a): the bar does not affect the enforcement of any right to sue for accounts of a dissolved firm.',
  },
  {
    id: 'realise',
    text: '{firm}, an unregistered firm, has been dissolved. {p}, a former partner, wants to sell the machinery of the dissolved firm so that its debts can be paid.',
    answer: X_REALISE,
    wrong: [none('The Act keeps open the right to realise the property of a dissolved firm.'), other(X_ACCOUNTS, 'The step is about selling property, not about accounts.'), other(X_DISSOLVE, 'The firm is already dissolved.')],
    rule: 'Section 69(3)(a): the bar does not affect any right or power to realise the property of a dissolved firm.',
  },
  {
    id: 'insolvency',
    text: '{p}, a partner in {firm}, an unregistered firm, has been adjudicated insolvent. The official assignee takes steps to realise {p}’s share in the property of the firm.',
    answer: X_INSOLVENCY,
    wrong: [none('The insolvency machinery is expressly left alone.'), other(X_REALISE, 'The firm has not been dissolved on the facts.'), other(X_ACCOUNTS, 'The firm has not been dissolved on the facts.')],
    rule: 'Section 69(3)(b): the bar does not affect the powers of an official assignee, receiver or court under the insolvency law to realise the property of an insolvent partner.',
  },
  {
    id: 'abroad',
    text: '{firm} is an unregistered firm whose only place of business is in Singapore. It sues {t} in an Indian court on a contract.',
    answer: X_PLACE,
    wrong: [none('Section 69 does not apply to a firm with no place of business in the territories to which the Act extends.'), other(X_SMALL, 'The facts state no small claim.'), other(X_DISSOLVE, 'No one seeks dissolution.')],
    rule: 'Section 69(4)(a): the section does not apply to firms that have no place of business in the territories to which the Act extends.',
  },
  {
    id: 'small',
    text: '{firm}, an unregistered firm, sues {t} on a contract for ₹ 80. The claim is not of a kind listed in the Small Cause Courts Acts.',
    answer: X_SMALL,
    wrong: [none('Section 69 does not apply to a suit or claim of set-off within the limit in Section 69(4)(b).'), other(X_PLACE, 'The facts say nothing about a firm with no place of business here.'), other(X_ACCOUNTS, 'No one seeks accounts.')],
    rule: `Section 69(4)(b): the section does not apply to a suit or claim of set-off not exceeding ${SMALL_CLAIM_TEXT} in value, other than one of the kinds listed in the Small Cause Courts Acts.`,
  },
  {
    id: 'barred',
    text: '{firm}, an unregistered firm that is still in business, sues {t} for the price of goods sold, {amt}.',
    answer: X_NONE,
    wrong: [
      err(X_SMALL, 'Applied the small-claims exemption to a large claim.', `The claim is far above the limit of ${SMALL_CLAIM_TEXT}.`, true),
      other(X_REALISE, 'The firm is not dissolved.'),
      other(X_DISSOLVE, 'No one seeks dissolution.'),
    ],
    rule: 'No exception applies: this is a suit by a running, unregistered firm to enforce a contract, which Section 69(2) bars.',
  },
];

const EXCEPTION_KEY: Record<string, string> = { dissolve: X_DISSOLVE, accounts: X_ACCOUNTS, realise: X_REALISE, insolvency: X_INSOLVENCY, abroad: X_PLACE, small: X_SMALL, barred: X_NONE };

export const mcqExceptionTemplate: Template<McqQuestion> = bankMcq({
  id: 'L17.mcq-section-69-exception',
  conceptId: 'c3',
  difficulty: 'medium',
  ask: 'Which exception to the bar in Section 69, if any, applies?',
  scenarios: EXCEPTION_CASES,
  key: EXCEPTION_KEY,
  version: 2,
  hints: ['Rights that wind up a firm are preserved: dissolution, accounts of a dissolved firm, realising its property.', 'The insolvency machinery, foreign firms and very small claims also fall outside the bar.'],
});

// ---------------------------------------------------------------- mcq: which proceeding is barred? (c3)

const BARRED: string[] = [
  '{firm} sues a customer for the price of goods sold on credit.',
  '{p} sues the firm for a share of the profit while the firm continues in business.',
  '{firm} sues a landlord to enforce a lease agreement with the firm.',
  '{p} sues {q} for accounts of the firm while the firm continues in business.',
];

const SAVED: { text: string; mistake: string; why: string }[] = [
  { text: '{p} sues for the dissolution of the firm.', mistake: 'Missed the right to sue for dissolution.', why: 'Section 69(3)(a) preserves the right to sue for dissolution.' },
  { text: 'After the firm’s dissolution, {p} sues {q} for accounts of the dissolved firm.', mistake: 'Missed the right to accounts of a dissolved firm.', why: 'Section 69(3)(a) preserves the right to sue for accounts of a dissolved firm.' },
  { text: 'After the firm’s dissolution, {p} sells its stock to pay its debts.', mistake: 'Missed the right to realise a dissolved firm’s property.', why: 'Section 69(3)(a) preserves any right or power to realise the property of a dissolved firm.' },
  { text: '{t}, a creditor, sues the firm for an unpaid bill.', mistake: 'Thought an unregistered firm cannot be sued.', why: 'Section 69 restricts only the firm and its partners.' },
  { text: '{firm} sues a neighbour for damage to its stock caused by the neighbour’s negligence, there being no contract between them.', mistake: 'Thought the bar covers every suit by the firm.', why: 'Section 69(2) bars a suit to enforce a right arising from a contract; this claim does not arise from one.' },
];

const BARRED_RE = /sues a customer for the price|for a share of the profit while the firm continues|to enforce a lease agreement|for accounts of the firm while the firm continues/;
const SAVED_RE = /sues for the dissolution|accounts of the dissolved firm|sells its stock to pay its debts|, a creditor, sues the firm|caused by the neighbour’s negligence/;

/** True when the printed proceeding is barred; undefined when it matches neither bank. */
export function isBarred(text: string): boolean | undefined {
  const b = BARRED_RE.test(text);
  return b === SAVED_RE.test(text) ? undefined : b;
}

export const mcqBarredTemplate: Template<McqQuestion> = {
  ...meta('L17.mcq-barred-proceeding', 'c3', 'mcq', 'complex', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const right = fill(rng.pick(BARRED), v);
    const picked = rng.shuffle(SAVED).slice(0, 3);
    const errors: CommonError<string>[] = picked.map((s, i) => err(fill(s.text, v), s.mistake, s.why, i === 0 ? true : undefined));
    return mcqBody(rng, {
      prompt: { text: `${v.firm} has never been registered. ${v.p} and ${v.q} are its partners. Which one of these proceedings does Section 69 bar?` },
      conventions: [ACT],
      hints: ['Ask whether the right arises from a contract or the Act, and whether the firm is still running.', 'Rights that wind up the firm, and claims against the firm, stay open.'],
      working: [{ title: 'The barred proceeding', text: right }],
      explanation: 'The proceeding chosen enforces a contractual right, or a right under the Act, in a running unregistered firm, and no exception covers it. The others are outside the bar.',
      correct: right,
      errors,
    });
  },
  verify(q) {
    const verdicts = q.options.map((o) => isBarred(o.text));
    const barred = q.options.filter((o) => isBarred(o.text) === true);
    return verdicts.every((x) => x !== undefined) && barred.length === 1 && barred[0]?.id === q.answer && mcqOk(q, optionText(q, q.answer));
  },
};

// ---------------------------------------------------------------- tf: the exceptions (c3)

const EXCEPTION_STATEMENTS: TfEntry[] = [
  { id: 'dissolve', text: 'A partner of an unregistered firm can sue for the dissolution of the firm.', answer: true, reason: 'Section 69(3)(a) keeps the right to sue for dissolution of a firm outside the bar.', mistake: 'Thought the bar shuts every door to a partner.', why: 'The Act leaves the way out open.' },
  { id: 'accounts', text: 'After {firm}, an unregistered firm, is dissolved, {p} can sue {q} for accounts of the dissolved firm.', answer: true, reason: 'Section 69(3)(a) keeps the right to sue for accounts of a dissolved firm outside the bar.', mistake: 'Thought accounts can never be claimed in an unregistered firm.', why: 'Only accounts of a running firm are barred.' },
  { id: 'insolvent', text: 'An official assignee can realise the share of an insolvent partner in an unregistered firm.', answer: true, reason: 'Section 69(3)(b) keeps the powers of an official assignee, receiver or court to realise an insolvent partner’s property outside the bar.', mistake: 'Thought the bar stops the insolvency process.', why: 'The insolvency machinery is expressly left alone.' },
  { id: 'abroad', text: 'Section 69 does not apply to a firm that has no place of business in the territories to which the Act extends.', answer: true, reason: 'Section 69(4)(a) takes such a firm outside the section.', mistake: 'Thought the bar binds every firm that sues in India.', why: 'A firm with no place of business here cannot register here.' },
  { id: 'accounts-running', text: 'A partner of an unregistered firm that is still in business can sue for accounts of the firm, because the right to accounts is always preserved.', answer: false, reason: 'Section 69(3)(a) preserves only accounts of a dissolved firm; for a running firm the right is barred by Section 69(1).', mistake: 'Left out the word "dissolved".', why: 'The exception is limited to dissolved firms.' },
  { id: 'any-small', text: 'An unregistered firm may sue on any contract claim, whatever its value, if the claim is an old one.', answer: false, reason: `The only exemption by value is for a suit or claim of set-off not exceeding ${SMALL_CLAIM_TEXT}, and the age of a claim is irrelevant.`, mistake: 'Invented an exception.', why: 'The Act has no exception for old claims.' },
  { id: 'dissolved-all', text: 'Once {firm}, an unregistered firm, is dissolved, Section 69 stops the former partners from selling its property.', answer: false, reason: 'Section 69(3)(a) keeps any right or power to realise the property of a dissolved firm outside the bar.', mistake: 'Thought the bar follows the firm into winding up.', why: 'Winding up must be possible.' },
  { id: 'insolvent-bar', text: 'The bar in Section 69 stops a receiver in insolvency from realising the property of an insolvent partner of an unregistered firm.', answer: false, reason: 'Section 69(3)(b) keeps the powers of an official assignee, receiver or court outside the bar.', mistake: 'Thought the bar stops the insolvency process.', why: 'The insolvency machinery is expressly left alone.' },
];

const EXCEPTION_VERDICTS: Record<string, boolean> = { dissolve: true, accounts: true, insolvent: true, abroad: true, 'accounts-running': false, 'any-small': false, 'dissolved-all': false, 'insolvent-bar': false };

export const tfExceptionsTemplate = bankTf({
  id: 'L17.tf-section-69-exceptions',
  conceptId: 'c3',
  difficulty: 'medium',
  entries: EXCEPTION_STATEMENTS,
  key: EXCEPTION_VERDICTS,
  version: 2,
  hints: ['Section 69(3) keeps the rights that end a firm and share out what is left.', 'Section 69(4) takes foreign firms and small claims outside the section.'],
});

// ---------------------------------------------------------------- long: effects and exceptions (c3)

const OVERVIEW_PROMPTS = [
  (v: Vars) => `${v.p} and ${v.q} have never registered ${v.firm}, saying that registration is only a formality. Explain the effects of non-registration of a firm and the cases that Section 69 of the Indian Partnership Act, 1932 leaves open.`,
  (v: Vars) => `Explain to ${v.p}, a new partner in ${v.firm}, what a firm loses by staying unregistered, and what rights remain in spite of non-registration.`,
  (v: Vars) => `State the consequences of non-registration of a firm under the Indian Partnership Act, 1932, and the exceptions to them, as ${v.q} would explain them to the partners of ${v.firm}.`,
];

export const longSection69Template = longTemplate({
  id: 'L17.long-section-69',
  conceptId: 'c3',
  difficulty: 'medium',
  marks: 5,
  version: 2,
  build: (v, rng) => ({
    prompt: rng.pick(OVERVIEW_PROMPTS)(v),
    hints: ['Take the bars in order: partner against firm, firm against third party, set-off.', 'Then list what stays open under Sections 69(3) and 69(4).'],
    working: 'Registration is optional; then the three bars, then what third parties may still do, then the exceptions.',
    explanation: 'Non-registration does not make a firm illegal, but it stops the firm and its partners from enforcing contractual rights; rights that end the firm, third parties’ rights and a few small cases stay open.',
    steps: [
      { text: 'Partners (Section 69(1)): a person suing as a partner cannot enforce a right arising from a contract or conferred by the Act against the firm or a partner, unless the firm is registered and that person is shown in the Register as a partner.', marks: 1 },
      { text: 'Firm against third parties (Section 69(2)): no suit to enforce a right arising from a contract can be filed by or on behalf of the firm against a third party, unless the firm is registered and the persons suing are shown as partners.', marks: 1 },
      { text: 'Set-off (Section 69(3)): the same bar applies to a claim of set-off and to any other proceeding to enforce a right arising from a contract.', marks: 1 },
      { text: 'What stays open (Section 69(3)): the right to sue for dissolution, for accounts of a dissolved firm, and to realise its property, and the powers of an official assignee, receiver or court over an insolvent partner’s property; third parties can still sue the firm.', marks: 1 },
      { text: `Outside the section (Section 69(4)): firms with no place of business in the territories to which the Act extends, and a suit or claim of set-off not exceeding ${SMALL_CLAIM_TEXT} in value, other than of the kinds listed in the Small Cause Courts Acts.`, marks: 1 },
    ],
  }),
  check: () => [/^Partners \(Section 69\(1\)\): /, /^Firm against third parties \(Section 69\(2\)\): /, /^Set-off \(Section 69\(3\)\): /, /^What stays open \(Section 69\(3\)\): .*third parties can still sue/, /^Outside the section \(Section 69\(4\)\): /],
});

// ---------------------------------------------------------------- facts for the case set and the case answer (c2)

type CaseKind = 'price' | 'partner' | 'third';

function caseFacts(k: CaseKind, v: Vars): string {
  switch (k) {
    case 'price':
      return `${v.firm}, a partnership firm that has never been registered, supplied goods worth ${v.amt} to ${v.t} on credit, and ${v.t} has not paid. The partners ${v.p} and ${v.q} file a suit on behalf of the firm for the price.`;
    case 'partner':
      return `${v.p}, ${v.q} and ${v.r} run ${v.firm}, an unregistered firm that is still in business. ${v.p} claims ${v.amt2} from ${v.q} and ${v.r} as a share of last year’s profit under the partnership agreement, and files a suit without asking for the firm to be dissolved.`;
    case 'third':
      return `${v.firm}, an unregistered firm, bought goods worth ${v.amt} from ${v.t} and has not paid. ${v.t} sues the firm and its partners ${v.p} and ${v.q}. ${v.p} pleads that no suit lies because the firm is not registered.`;
  }
}

const classify = (text: string): CaseKind | undefined => {
  if (/that has never been registered, supplied goods/.test(text)) return 'price';
  if (/as a share of last year’s profit/.test(text)) return 'partner';
  if (/pleads that no suit lies/.test(text)) return 'third';
  return undefined;
};

const P_692 = 'Section 69(2): the bar on a suit by an unregistered firm against a third party.';
const P_691 = 'Section 69(1): the bar on a suit by a partner of an unregistered firm.';
const P_THIRD = 'Section 69 restricts only the firm and its partners, so it does not reach this suit.';
const P_DISS = 'Section 69(3)(a): the saving for suits for dissolution and for accounts of a dissolved firm.';
const P_44 = 'Section 44: dissolution by the court.';

interface CasePart {
  ask: string;
  correct: string;
  errors: CommonError<string>[];
  explain: string;
}

function setParts(k: CaseKind, v: Vars): [CasePart, CasePart] {
  const ask2 = 'Which rule decides the case?';
  switch (k) {
    case 'price':
      return [
        {
          ask: 'Will the suit succeed?',
          correct: 'No: an unregistered firm cannot sue a third party to enforce a contract.',
          errors: [
            err(`Yes: ${v.t} really owes the money, so the court must give a decree.`, 'Thought a genuine debt overrides the bar.', 'Section 69(2) stops the suit however genuine the debt.', true),
            err(`Yes: ${v.p} and ${v.q} are suing as individuals, so the bar is avoided.`, 'Thought suing through the partners avoids the bar.', 'Section 69(2) covers a suit by or on behalf of the firm.'),
            err('Yes: the contract was made before anyone raised the point.', 'Thought an objection must come first.', 'The bar applies whether or not anyone raised it at the time of the contract.'),
          ],
          explain: 'The suit is by an unregistered firm to enforce a contract, so it is barred.',
        },
        {
          ask: ask2,
          correct: P_692,
          errors: [
            err(P_691, 'Mixed up the two bars.', 'Section 69(1) covers suits by a partner against the firm or a partner; this suit is against a third party.', true),
            err(P_DISS, 'Picked an exception the facts do not raise.', 'The firm is running, and no one seeks dissolution.'),
            err(P_THIRD, 'Thought a suit by the firm is outside Section 69.', 'A third party who sues is untouched, but here the firm is the one suing.'),
          ],
          explain: 'Section 69(2) decides the case.',
        },
      ];
    case 'partner':
      return [
        {
          ask: `Will ${v.p}’s suit succeed?`,
          correct: `No: a partner of an unregistered firm cannot sue another partner to enforce the partnership agreement.`,
          errors: [
            err('Yes: the bar in Section 69 protects only third parties.', 'Thought the bar is only about outsiders.', 'Section 69(1) is aimed at suits between partners.', true),
            err(`Yes: ${v.p}’s share of profit is ${v.p}’s own money.`, 'Thought an own share escapes the bar.', 'The claim still arises from the partnership contract.'),
            err('Yes: the partners agreed the profit share in writing.', 'Thought a written agreement cures non-registration.', 'The bar turns on registration.'),
          ],
          explain: 'The suit is by a partner of an unregistered, running firm to enforce a contractual right, so it is barred.',
        },
        {
          ask: ask2,
          correct: P_691,
          errors: [
            err(P_692, 'Mixed up the two bars.', 'Section 69(2) covers suits against third parties; this suit is between partners.', true),
            err(P_DISS, 'Picked an exception the facts do not raise.', `${v.p} has not asked for dissolution, and the firm is running.`),
            err(P_44, 'Picked a section about a different remedy.', 'No one is asking the court to dissolve the firm.'),
          ],
          explain: 'Section 69(1) decides the case.',
        },
      ];
    case 'third':
      return [
        {
          ask: `Is the plea of ${v.p} valid?`,
          correct: `No: non-registration does not stop a third party from suing the firm and its partners.`,
          errors: [
            err('Yes: an unregistered firm can neither sue nor be sued.', 'Reversed the direction of the bar.', 'Section 69 stops suits by the firm, not suits against it.', true),
            err('Yes: the contract with an unregistered firm is void.', 'Treated the contract as void.', 'Non-registration does not affect the contract.'),
            err(`Yes: ${v.t} should have checked the Register first.`, 'Put a duty on the third party.', 'The Act puts no such duty on those who deal with a firm.'),
          ],
          explain: 'The bar binds the firm and its partners, not third parties, so the plea fails.',
        },
        {
          ask: ask2,
          correct: P_THIRD,
          errors: [
            err(P_692, 'Applied the bar to a suit against the firm.', 'Section 69(2) covers suits by the firm.', true),
            err(P_691, 'Applied the bar on partners to an outsider.', `${v.t} is not a partner.`),
            err(P_DISS, 'Picked an exception the facts do not raise.', 'No one seeks dissolution or accounts.'),
          ],
          explain: 'Section 69 restricts only the firm and its partners.',
        },
      ];
  }
}

function variation(k: CaseKind, v: Vars, truth: boolean): { statement: string; reason: string; mistake: string; why: string } {
  switch (k) {
    case 'price':
      return {
        statement: truth
          ? `If ${v.firm} had been registered, with ${v.p} and ${v.q} shown in the Register as partners, before the suit was filed, the suit could go ahead although the goods were supplied before registration.`
          : `Even if ${v.firm} had been registered, with ${v.p} and ${v.q} shown in the Register as partners, before the suit was filed, the suit would be barred because the goods were supplied before registration.`,
        reason: 'Section 69(2) bars the institution of a suit by an unregistered firm, so the test is applied when the suit is filed, not when the contract was made.',
        mistake: 'Tested registration at the date of the contract.',
        why: 'The section speaks of instituting a suit.',
      };
    case 'partner':
      return {
        statement: truth
          ? `If ${v.firm} had already been dissolved, ${v.p} could sue for accounts of the dissolved firm in spite of non-registration.`
          : `Even if ${v.firm} had already been dissolved, Section 69 would stop ${v.p} from suing for accounts of the dissolved firm.`,
        reason: 'Section 69(3)(a) keeps the right to sue for accounts of a dissolved firm outside the bar.',
        mistake: 'Overlooked the saving for dissolved firms.',
        why: 'Partners must be able to settle up after dissolution.',
      };
    case 'third':
      return {
        statement: truth
          ? `If ${v.firm} claimed a set-off of ${v.amt2} that ${v.t} owes it under a separate contract, Section 69 would stop that claim.`
          : `If ${v.firm} claimed a set-off of ${v.amt2} that ${v.t} owes it under a separate contract, Section 69 would allow that claim because the firm is only defending itself.`,
        reason: `Section 69(3) applies the bar to a claim of set-off, and this claim is above the limit of ${SMALL_CLAIM_TEXT} in Section 69(4).`,
        mistake: 'Thought a defence escapes the bar.',
        why: 'A claim of set-off is named in the Act.',
      };
  }
}

const SET_ID = 'L17.set-case-can-the-firm-sue';
const SET_VERSION = 1;
const SET_KINDS: CaseKind[] = ['price', 'partner', 'third'];

const SET_ANSWERS: Record<CaseKind, [RegExp, string]> = {
  price: [/^No: an unregistered firm cannot sue a third party/, P_692],
  partner: [/^No: a partner of an unregistered firm cannot sue/, P_691],
  third: [/^No: non-registration does not stop a third party/, P_THIRD],
};

const judgeVariation = (text: string): boolean | undefined => {
  if (/^\(c\) If .+ had been registered/.test(text)) return true;
  if (/^\(c\) Even if .+ had been registered/.test(text)) return false;
  if (/^\(c\) If .+ had already been dissolved/.test(text)) return true;
  if (/^\(c\) Even if .+ had already been dissolved/.test(text)) return false;
  if (/would stop that claim\.$/.test(text)) return true;
  if (/would allow that claim because/.test(text)) return false;
  return undefined;
};

export const setCaseSuitTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c2', 'set', 'complex', 6, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> {
    const v = pickVars(rng);
    const k = rng.pick(SET_KINDS);
    const [one, two] = setParts(k, v);
    const s = (n: number) => ({ setId: SET_ID, version: SET_VERSION, seed: ctx.seed, n, conceptId: 'c2', difficulty: 'complex' as const });
    const w = variation(k, v, rng.bool());
    const truth = /^If .*(could go ahead|could sue|would stop that claim)/.test(w.statement);
    const items: (McqQuestion | TfQuestion)[] = [
      mcqItem(rng, s(1), 2, `(a) ${one.ask}`, one.correct, one.errors, one.explain),
      mcqItem(rng, s(2), 2, `(b) ${two.ask}`, two.correct, two.errors, two.explain),
      tfItem(s(3), `(c) ${w.statement}`, truth, w.reason, w.mistake, w.why),
    ];
    return {
      prompt: { text: `Read the facts and answer all three parts.\n\n${caseFacts(k, v)}` },
      conventions: [ACT],
      hints: ['Ask who is suing whom, and whether the firm is registered.', 'Then check whether an exception in Section 69(3) or 69(4) applies.'],
      working: [
        { title: 'Part (a)', text: one.explain },
        { title: 'Part (b)', text: two.explain },
        { title: 'Part (c)', text: w.reason },
      ],
      explanation: `${one.explain} ${two.explain}`,
      items,
    };
  },
  verify(q) {
    const k = classify(q.prompt.text);
    if (k === undefined || q.items.length !== 3) return false;
    const [a, b, c] = q.items;
    const [reA, textB] = SET_ANSWERS[k];
    return (
      a?.kind === 'mcq' &&
      reA.test(optionText(a, a.answer)) &&
      mcqOk(a, optionText(a, a.answer)) &&
      b?.kind === 'mcq' &&
      mcqOk(b, textB) &&
      c?.kind === 'tf' &&
      judgeVariation(c.prompt.text.split('\n\n').at(-1) ?? '') === c.answer &&
      c.errors.every((e) => e.value !== c.answer) &&
      q.items.reduce((sum, item) => sum + item.marks, 0) === q.marks
    );
  },
};

// ---------------------------------------------------------------- long: the case answer with a variation limb (c2)

function caseAnswer(k: CaseKind, v: Vars) {
  switch (k) {
    case 'price':
      return {
        ask: `Advise whether the suit can succeed. What would be your answer if the firm had been registered, with ${v.p} and ${v.q} shown in the Register as partners, before the suit was filed?`,
        provision: 'Registration of a firm is optional, but under Section 69(2) no suit to enforce a right arising from a contract can be instituted by or on behalf of a firm against a third party unless the firm is registered and the persons suing are or have been shown in the Register of Firms as partners.',
        facts: `${v.firm} is not registered, and the suit is brought on its behalf against ${v.t}, a third party, to enforce a contract of sale. No exception in Section 69(3) or 69(4) applies: the firm is running and the claim is large.`,
        conclusion: `The suit is barred and cannot succeed, although ${v.t} really owes the price.`,
        variation: 'Section 69(2) is applied when the suit is instituted, so registration before filing satisfies it, even though the contract was made before registration.',
        variationConclusion: `The suit against ${v.t} could then go ahead.`,
      };
    case 'partner':
      return {
        ask: `Advise whether the suit can succeed. What would be your answer if the firm had been dissolved and ${v.p} sued for accounts of the dissolved firm?`,
        provision: 'Under Section 69(1), no suit to enforce a right arising from a contract or conferred by the Act can be instituted by a person suing as a partner against the firm or any partner, unless the firm is registered and that person is or has been shown in the Register of Firms as a partner.',
        facts: `${v.firm} is not registered. ${v.p}, suing as a partner, seeks to enforce the partnership agreement against ${v.q} and ${v.r} while the firm is running, and does not ask for dissolution.`,
        conclusion: `The suit is barred and cannot succeed.`,
        variation: 'Section 69(3)(a) keeps the right to sue for accounts of a dissolved firm outside the bar.',
        variationConclusion: `The suit for accounts could then go ahead, in spite of non-registration.`,
      };
    case 'third':
      return {
        ask: `Is the plea of ${v.p} valid? What would be your answer if the firm also claimed a set-off of ${v.amt2} that ${v.t} owes it under a separate contract?`,
        provision: 'Section 69 restricts the firm and its partners: under Sections 69(1) and 69(2) they cannot sue to enforce contractual rights unless the firm is registered. It says nothing against a third party, whose right to sue an unregistered firm stays intact.',
        facts: `${v.t} is a third party suing on a contract of sale. The firm’s non-registration does not affect the contract or ${v.t}’s right to sue the firm and its partners.`,
        conclusion: `The plea of ${v.p} fails, and the suit can go ahead.`,
        variation: `Section 69(3) applies the bar to a claim of set-off, and this claim is above the limit of ${SMALL_CLAIM_TEXT} in Section 69(4).`,
        variationConclusion: `The set-off would not be allowed, though the firm could still defend the suit on its merits.`,
      };
  }
}

const LONG_RE: Record<CaseKind, [RegExp, RegExp, RegExp]> = {
  price: [/^Provision: .*Section 69\(2\)/, /^Conclusion: The suit is barred/, /^Variation conclusion: The suit against .+ could then go ahead/],
  partner: [/^Provision: Under Section 69\(1\)/, /^Conclusion: The suit is barred/, /^Variation conclusion: The suit for accounts could then go ahead/],
  third: [/^Provision: Section 69 restricts the firm and its partners/, /^Conclusion: The plea of .+ fails/, /^Variation conclusion: The set-off would not be allowed/],
};

export const longCaseSuitTemplate = longTemplate({
  id: 'L17.long-case-can-the-firm-sue',
  conceptId: 'c2',
  difficulty: 'complex',
  marks: 7,
  version: 2,
  build: (v, rng) => {
    const k = rng.pick(SET_KINDS);
    const a = caseAnswer(k, v);
    return {
      prompt: `${caseFacts(k, v)}\n\n${a.ask}`,
      hints: ['State the part of Section 69 the facts raise.', 'Apply it, conclude, then do the same for the changed facts.'],
      working: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.',
      explanation: `${a.conclusion} On the changed facts: ${a.variationConclusion}`,
      steps: caseSteps(a),
    };
  },
  check: (prompt) => {
    const k = classify(prompt);
    if (k === undefined) return undefined;
    const [provision, conclusion, variationEnd] = LONG_RE[k];
    return [provision, /^Facts applied: /, conclusion, /^Variation: /, variationEnd];
  },
});

export const suitsTemplates: Template[] = [
  tfEffectsTemplate,
  mcqCanSueTemplate,
  setCaseSuitTemplate,
  longCaseSuitTemplate,
  mcqExceptionTemplate,
  mcqBarredTemplate,
  tfExceptionsTemplate,
  longSection69Template,
] as Template[];
