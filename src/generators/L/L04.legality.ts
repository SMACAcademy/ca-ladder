/**
 * L04 legality templates: lawful consideration and object (c6) and agreements expressly declared void
 * (c7): restraint of marriage, trade and legal proceedings, uncertainty and wagers, with the
 * exceptions to each.
 */
import type { McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  ACT,
  TF_ASK,
  caseMcqTemplate,
  err,
  fill,
  findOne,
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
  type Wrong,
} from './L04.shared';

// ---------------------------------------------------------------- c6: unlawful object or consideration

interface Agreement {
  text: string;
  unlawful: boolean;
  /** For an unlawful agreement: why it is void. For a lawful one: the slip of calling it unlawful. */
  mistake: string;
  why: string;
}

const AGREEMENTS: Agreement[] = [
  { text: '{A} agrees to pay {B} {Y} for arranging a marriage for {A}.', unlawful: true, mistake: '', why: 'An agreement to pay for procuring a marriage is opposed to public policy, so its object is unlawful under Section 23.' },
  { text: '{A} agrees to pay {B} {X} for using the influence of {B} with officials to get {A} a government post.', unlawful: true, mistake: '', why: 'Trading in public offices is opposed to public policy, so the object is unlawful under Section 23.' },
  { text: '{A} borrows {X} from {B} and agrees never to plead the law of limitation as a defence, however late {B} sues.', unlawful: true, mistake: '', why: 'The object would defeat the provisions of the law of limitation, so it is unlawful under Section 23.' },
  { text: '{A}, {B} and {C} agree to share the money they will get by selling fake gold coins as genuine.', unlawful: true, mistake: '', why: 'The object is fraudulent, so it is unlawful under Section 23.' },
  { text: '{B} lets a house to {A} at {Y} a month, knowing that {A} will use it to run an illegal gambling den.', unlawful: true, mistake: '', why: 'The landlord knows the house is let for a purpose forbidden by law, so the object is unlawful under Section 23.' },
  { text: '{A} borrows {Y} from {B} and agrees that, if any instalment is missed, {A} will work for {B} without pay for five years.', unlawful: true, mistake: '', why: 'The consideration involves injury to the person of {A}, so it is unlawful under Section 23.' },
  {
    text: '{A}, knowing its true worth and acting freely, sells a house to {B} for {X}, well below its market value.',
    unlawful: false,
    mistake: 'Treated a low price as unlawful consideration.',
    why: 'A low price does not make the consideration unlawful when consent is freely given.',
  },
  {
    text: '{A} pays {B}, a property broker, {Y} as commission for finding a buyer for a shop.',
    unlawful: false,
    mistake: 'Confused a property broker’s commission with marriage brokerage.',
    why: 'Brokerage for selling property is a lawful fee; only payment for procuring a marriage is against public policy.',
  },
  {
    text: '{A} agrees to pay {B}, a lawyer, a fee of {Y} for defending {A} in a criminal case.',
    unlawful: false,
    mistake: 'Thought paying for a defence interferes with justice.',
    why: 'Every accused person may engage a lawyer; the fee is lawful consideration for a lawful service.',
  },
  {
    text: '{A} lends {X} to {B} at interest of 12% a year, repayable in two years.',
    unlawful: false,
    mistake: 'Thought charging interest on a loan is unlawful.',
    why: 'Lending money at an agreed rate of interest is a lawful transaction.',
  },
  {
    text: '{A}, a farmer, agrees to sell the next season’s wheat crop to {B} for {X}.',
    unlawful: false,
    mistake: 'Thought selling a future crop is unlawful.',
    why: 'An agreement to sell goods yet to be produced has a lawful object.',
  },
  {
    text: '{B} lets a shop to {A} at {Y} a month for selling medicines under a valid drug licence.',
    unlawful: false,
    mistake: 'Treated a licensed business as unlawful.',
    why: 'Running a licensed pharmacy is a lawful purpose, so the lease is valid.',
  },
];

const UNLAWFUL_ASK = 'Which of these agreements is void because its object or consideration is unlawful?';

export const mcqUnlawfulTemplate: Template<McqQuestion> = {
  ...meta('L04.mcq-unlawful-object', 'c6', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const right = rng.pick(AGREEMENTS.filter((a) => a.unlawful));
    const lookalikes = rng.shuffle(AGREEMENTS.filter((a) => !a.unlawful)).slice(0, 3);
    return mcqBody(rng, {
      prompt: { text: UNLAWFUL_ASK },
      conventions: [ACT],
      hints: ['Section 23: an object or consideration is unlawful if it is forbidden by law, would defeat a law, is fraudulent, injures a person or property, is immoral or is opposed to public policy.', 'A low price, a fee or interest does not by itself make an agreement unlawful.'],
      working: [{ title: 'Apply Section 23', text: fill(right.why, v) }],
      explanation: `${fill(right.text, v)} ${fill(right.why, v)} The other agreements have lawful objects.`,
      correct: fill(right.text, v),
      errors: lookalikes.map((a, i) => err(fill(a.text, v), a.mistake, fill(a.why, v), i === 0 ? true : undefined)),
    });
  },
  verify(q) {
    if (q.prompt.text !== UNLAWFUL_ASK) return false;
    const read = q.options.map((o) => findOne(AGREEMENTS, (a) => a.text, o.text));
    if (read.some((h) => h === null)) return false;
    const unlawful = q.options.filter((_, i) => read[i]?.item.unlawful === true);
    return unlawful.length === 1 && unlawful[0]?.id === q.answer && mcqOk(q, optionText(q, q.answer));
  },
};

export const tfLawfulObjectTemplate = tfTemplate({
  id: 'L04.tf-lawful-object',
  conceptId: 'c6',
  difficulty: 'easy',
  hints: ['Section 23 lists when an object or consideration is unlawful.', 'Section 24: if any part of a single consideration for one or more objects is unlawful, the agreement is void.'],
  items: [
    {
      statement: 'An agreement whose object is opposed to public policy is void.',
      answer: true,
      reason: 'Under Section 23 an object opposed to public policy is unlawful, and an agreement with an unlawful object is void.',
      mistake: 'Thought only crimes make an object unlawful.',
      why: 'Section 23 also covers objects opposed to public policy.',
    },
    {
      statement: 'If {B} lets a house to {A} knowing that {A} will use it for an unlawful purpose, {B} cannot recover the agreed rent.',
      answer: true,
      reason: 'The object of the letting is unlawful under Section 23, so the agreement is void and the rent cannot be recovered.',
      mistake: 'Thought the landlord’s knowledge does not matter.',
      why: 'A landlord who knows of the unlawful purpose is a party to an agreement with an unlawful object.',
    },
    {
      statement: 'Where any part of a single consideration for one or more objects is unlawful, the whole agreement is void.',
      answer: true,
      reason: 'Section 24 makes the agreement void if any part of a single consideration for one or more objects is unlawful.',
      mistake: 'Thought the lawful part can be enforced.',
      why: 'Section 24 voids the whole agreement where the consideration cannot be split.',
    },
    {
      statement: 'An agreement to pay {B} a fee for arranging a marriage for {A} is void.',
      answer: true,
      reason: 'An agreement to pay for procuring a marriage is opposed to public policy and void under Section 23.',
      mistake: 'Treated marriage brokerage as a lawful fee.',
      why: 'Payment for procuring a marriage is against public policy.',
    },
    {
      statement: 'An agreement with an unlawful object is voidable at the option of either party.',
      answer: false,
      reason: 'Under Section 23 an agreement whose object or consideration is unlawful is void, not voidable.',
      mistake: 'Treated an unlawful object as a defect of consent.',
      why: 'An unlawful object makes the agreement void.',
    },
    {
      statement: 'Where part of a single consideration is unlawful, the agreement is enforced for the lawful part.',
      answer: false,
      reason: 'Under Section 24, if any part of a single consideration for one or more objects is unlawful, the whole agreement is void.',
      mistake: 'Thought the lawful part can be saved.',
      why: 'A single consideration cannot be split into lawful and unlawful parts.',
    },
    {
      statement: 'An agreement is unlawful only if its object is a crime.',
      answer: false,
      reason: 'Section 23 also makes an object unlawful if it would defeat a law, is fraudulent, injures a person or property, is immoral or is opposed to public policy.',
      mistake: 'Read Section 23 too narrowly.',
      why: 'Section 23 lists several heads beyond acts forbidden by law.',
    },
    {
      statement: 'An agreement by {A} to pay {B}, a lawyer, a fee for defending {A} in a criminal case is void.',
      answer: false,
      reason: 'Defending an accused person is a lawful service, so the fee is lawful consideration and the agreement is valid.',
      mistake: 'Thought paying for a defence interferes with justice.',
      why: 'Every accused person may engage a lawyer.',
    },
  ],
});

// ---------------------------------------------------------------- c7: which rule makes the agreement void

type Head = 'marriage' | 'trade' | 'legal' | 'uncertain' | 'wager' | 'valid';

const HEAD_LABEL: Record<Head, string> = {
  marriage: 'Restraint of marriage (Section 26)',
  trade: 'Restraint of trade (Section 27)',
  legal: 'Restraint of legal proceedings (Section 28)',
  uncertain: 'Uncertainty (Section 29)',
  wager: 'Wagering (Section 30)',
  valid: 'None: the agreement is valid',
};

const HEAD_MISTAKE: Record<Head, string> = {
  marriage: 'Called it a restraint of marriage.',
  trade: 'Called it a restraint of trade.',
  legal: 'Called it a restraint of legal proceedings.',
  uncertain: 'Called it uncertain.',
  wager: 'Called it a wager.',
  valid: 'Held the agreement valid.',
};

const HEAD_WHY_NOT: Record<Head, string> = {
  marriage: 'Section 26 voids an agreement restraining the marriage of an adult; no marriage is restrained here.',
  trade: 'Section 27 voids an agreement restraining a lawful profession, trade or business; no one is kept from working here.',
  legal: 'Section 28 voids an agreement restricting the enforcement of rights in the courts; no such right is restricted here.',
  uncertain: 'Section 29 voids an agreement whose meaning is not certain or capable of being made certain; that is not the defect here.',
  wager: 'Section 30 voids a bet on an uncertain event in which the parties have no interest except winning or losing; there is no such bet here.',
  valid: '',
};

function headCase(facts: string, head: Exclude<Head, 'valid'>, validWhy: string, explain: string): McqCase {
  const wrongs: Wrong[] = (Object.keys(HEAD_LABEL) as Head[])
    .filter((h) => h !== head)
    .map((h) => (h === 'valid' ? wrong(HEAD_LABEL.valid, HEAD_MISTAKE.valid, validWhy, true) : wrong(HEAD_LABEL[h], HEAD_MISTAKE[h], HEAD_WHY_NOT[h])));
  return { facts, correct: HEAD_LABEL[head], wrongs, explain };
}

const HEAD_CASES: McqCase[] = [
  headCase('{A} promises to pay {B}, an adult, {X} if {B} never marries.', 'marriage', 'An agreement restraining the marriage of an adult is void under Section 26, however freely made.', 'Section 26 makes void every agreement in restraint of the marriage of any person other than a minor; {B} is an adult.'),
  headCase(
    '{B}, a tailor in {T}, agrees with {A}, a rival tailor, to close the shop of {B} and never work as a tailor again, in return for {X}.',
    'trade',
    'No goodwill is sold, so the exception does not apply; a promise never to practise a trade is void under Section 27.',
    'Section 27 makes void an agreement restraining anyone from a lawful trade, except a seller of goodwill within reasonable local limits; {B} sells no goodwill.',
  ),
  headCase(
    '{B} agrees with {A}, an employer, that after leaving the service of {A}, {B} will not work for any other firm in the same line anywhere in India for five years.',
    'trade',
    'A restraint that operates after the service ends is void under Section 27, however freely agreed.',
    'Section 27 makes void an agreement restraining anyone from a lawful profession or trade; a restraint after the employment ends is not saved by any exception.',
  ),
  headCase(
    'A contract between {A} and {B} for the supply of cement says that any claim must be filed in court within one month of a dispute arising, failing which the claim is lost.',
    'legal',
    'Parties cannot agree to cut short the time to sue or to end rights after a set period; Section 28 makes such a clause void.',
    'Section 28 makes void an agreement that limits the time within which a party may enforce rights in the courts, or ends those rights on the expiry of a set period.',
  ),
  headCase(
    '{A}, who sells several kinds of edible oil, agrees to sell {B} 100 tins of oil for {X}, without saying which oil.',
    'uncertain',
    'The kind of oil cannot be made certain from the agreement or from the trade of {A}, so the agreement is void under Section 29.',
    'Section 29 makes void an agreement whose meaning is not certain or capable of being made certain; {A} deals in several oils and none is named.',
  ),
  headCase(
    '{A} and {B} agree that {A} will pay {B} {Y} if India wins its next cricket match against Australia, and {B} will pay {A} the same amount if India loses.',
    'wager',
    'A freely made bet is still a wager, and Section 30 makes it void.',
    'Section 30 makes agreements by way of wager void; {A} and {B} have no interest in the match except winning or losing the bet.',
  ),
  headCase(
    '{A} and {B} agree that, on 30 June, whichever of them guessed wrongly about the closing price of a listed share will pay the other the difference multiplied by 1,000. No share is ever to be bought, sold or delivered.',
    'wager',
    'No share is to be delivered; the parties only win or lose on the price, so it is a wager and void under Section 30.',
    'Section 30 makes agreements by way of wager void; with no intention to deliver any share, the parties merely bet on the price.',
  ),
];

export const mcqExpresslyVoidTemplate = caseMcqTemplate({
  id: 'L04.mcq-expressly-void',
  conceptId: 'c7',
  difficulty: 'easy',
  ask: 'Under which rule, if any, is this agreement void?',
  cases: HEAD_CASES,
  hints: ['Sections 26 to 30 declare certain agreements void: restraints of marriage, trade and legal proceedings, uncertain agreements and wagers.', 'Ask what the agreement stops someone doing, or whether its meaning is uncertain, or whether it is a bet.'],
});

// ---------------------------------------------------------------- c7: exceptions

const EXCEPTION_CASES: McqCase[] = [
  {
    facts: '{A} sells the goodwill of a sweet shop in {T} to {B} for {X} and agrees not to open a sweet shop within the city limits of {T} for three years. {B} carries on the sweet shop.',
    correct: 'Valid: the seller of goodwill may agree not to carry on a similar business within reasonable local limits.',
    wrongs: [
      wrong('Void: every agreement in restraint of trade is void.', 'Missed the goodwill exception.', 'Section 27 lets the seller of goodwill agree not to carry on a similar business within specified local limits, if reasonable, while the buyer carries on a like business.', true),
      wrong('Void, because three years is too long for any restraint.', 'Thought any time limit makes the restraint unreasonable.', 'Three years within one city, to protect the goodwill sold, is reasonable.'),
      wrong('Voidable at the option of {A}.', 'Treated a restraint as a defect of consent.', '{A} agreed freely; the restraint is saved by the goodwill exception.'),
    ],
    explain: 'The exception to Section 27 allows the seller of goodwill to agree not to carry on a similar business within specified local limits, so long as the buyer carries on a like business there, if the limits are reasonable.',
  },
  {
    facts: '{A} and {B} agree in their supply contract that any dispute arising under it will be referred to arbitration.',
    correct: 'Valid: an agreement to refer disputes to arbitration is an exception to Section 28.',
    wrongs: [
      wrong('Void: it restrains the parties from going to court.', 'Missed the arbitration exception.', 'Section 28 expressly saves an agreement to refer disputes that may arise in future to arbitration.', true),
      wrong('Valid only for disputes that have already arisen.', 'Thought future disputes cannot be referred.', 'The exception covers disputes that may arise in future as well as existing ones.'),
      wrong('Voidable at the option of either party.', 'Treated the clause as optional.', 'An arbitration agreement binds both parties; it is neither void nor voidable.'),
    ],
    explain: 'Section 28 makes void a restraint of legal proceedings, but its exceptions save an agreement to refer future or existing disputes to arbitration.',
  },
  {
    facts: '{A} agrees with {C}, the guardian of {B}, aged 15, to pay {Y} a year for the schooling of {B}, on condition that {B} is not married before turning 18.',
    correct: 'Valid: Section 26 does not make void a restraint on the marriage of a minor.',
    wrongs: [
      wrong('Void: every agreement in restraint of marriage is void.', 'Missed the exception for minors.', 'Section 26 voids restraints on the marriage of any person other than a minor; {B} is 15.', true),
      wrong('Void, because {B} is a minor and cannot contract.', 'Treated the minor as a party.', 'The agreement is between {A} and {C}, who are both adults; {B} only benefits.'),
      wrong('Voidable at the option of {B} on turning 18.', 'Treated the condition as a defect of consent.', 'There is no defect of consent; the agreement is valid.'),
    ],
    explain: 'Section 26 makes void every agreement in restraint of the marriage of any person other than a minor; a restraint on the marriage of a minor is not void.',
  },
  {
    facts: '{A} and the other members of a riding club contribute towards a prize of {X} to be awarded to the winner of a horse race.',
    correct: 'Valid: a contribution towards a prize of ₹ 500 or more for the winner of a horse race is not unlawful under Section 30.',
    wrongs: [
      wrong('Void: it is a wager on a horse race.', 'Missed the horse-race prize exception.', 'Section 30 saves a subscription towards a plate, prize or sum of ₹ 500 or more to be awarded to the winner of a horse race.', true),
      wrong('Void, because the winner depends on chance.', 'Treated chance as decisive.', 'Whatever the element of chance, Section 30 expressly saves such prize subscriptions.'),
      wrong('Voidable at the option of a member whose horse loses.', 'Treated the members as betting against each other.', 'The members contribute to a prize; they do not bet against each other.'),
    ],
    explain: 'The exception to Section 30 provides that a subscription towards a prize of ₹ 500 or more to be awarded to the winner of a horse race is not unlawful.',
  },
  {
    facts: '{B}, employed full time by {A}, agrees not to work for any competitor of {A} while in the service of {A}.',
    correct: 'Valid: an agreement not to serve others during the term of employment is not a restraint of trade.',
    wrongs: [
      wrong('Void under Section 27 as a restraint of trade.', 'Treated a restraint during service as a restraint of trade.', 'An agreement to give one’s whole service to the employer during the employment does not restrain a trade.', true),
      wrong('Valid, and it binds {B} for five years after leaving as well.', 'Carried the restraint beyond the service.', 'A restraint that operates after the service ends is void under Section 27.'),
      wrong('Voidable at the option of {B}.', 'Treated the restraint as a defect of consent.', '{B} agreed freely, and the restraint is lawful.'),
    ],
    explain: 'A promise by an employee not to work for others during the employment is not a restraint of trade under Section 27; only restraints after the service ends are void.',
  },
  {
    facts: '{B} agrees with {A}, an employer, that after leaving the service of {A}, {B} will not work for any other firm in the same line anywhere in India for five years.',
    correct: 'Void: a restraint on working after the service ends is void under Section 27.',
    wrongs: [
      wrong('Valid, because {B} signed it freely.', 'Thought free consent saves a restraint of trade.', 'Section 27 voids such a restraint however freely agreed; only the sale of goodwill is excepted.', true),
      wrong('Valid, because it lasts only five years.', 'Thought a time limit saves the restraint.', 'Outside the goodwill exception, even a limited restraint on a trade is void.'),
      wrong('Voidable at the option of {A}.', 'Treated a void restraint as voidable.', 'A restraint of trade is void, not voidable.'),
    ],
    explain: 'Section 27 makes void every agreement restraining a lawful profession or trade, and a restraint operating after the employment ends falls within no exception.',
  },
  {
    facts: '{A} enters a crossword competition run by a magazine, which offers a prize of {Y} to the entrant who solves the puzzle correctly; the winner is decided by skill.',
    correct: 'Valid: a competition whose prize depends on skill is not a wager.',
    wrongs: [
      wrong('Void: every prize competition is a wager.', 'Treated a contest of skill as a wager.', 'A wager turns on an uncertain event; a prize earned by skill in solving a puzzle is not a wager.', true),
      wrong('Void for uncertainty, because the winner is not known in advance.', 'Confused an unknown winner with uncertain terms.', 'The terms of the competition are certain; only the winner is unknown.'),
      wrong('Voidable at the option of the magazine.', 'Gave the organiser a right to avoid the contract.', 'The competition is a valid contract, and no consent was defective.'),
    ],
    explain: 'A wager is a promise to pay on an uncertain event in which the parties have no other interest; where the prize depends on skill, the competition is not a wager.',
  },
  {
    facts: '{A} insures a factory owned by {A} against fire with an insurance company, paying a premium of {Y} a year.',
    correct: 'Valid: a contract of insurance is not a wager, because {A} has an insurable interest in the factory.',
    wrongs: [
      wrong('Void: it is a wager on whether a fire happens.', 'Treated insurance as a wager.', 'The insured has a real interest in the property and is protected against loss, so the contract is not a wager.', true),
      wrong('Void for uncertainty, since no one knows whether a fire will happen.', 'Confused an uncertain event with uncertain terms.', 'An uncertain event does not make the terms of the contract uncertain.'),
      wrong('Voidable at the option of the insurer if no fire happens.', 'Gave the insurer a right to avoid the contract.', 'The insurer earns the premium by bearing the risk; the contract is valid.'),
    ],
    explain: 'A contract of insurance is not a wager, because the insured has an insurable interest in the subject matter and the contract protects against a real loss.',
  },
  {
    facts: 'A contract between {A} and {B} for the supply of cement says that any claim must be filed in court within one month of a dispute arising, failing which the claim is lost.',
    correct: 'Void: a clause that ends a right to sue after a set period is void under Section 28.',
    wrongs: [
      wrong('Valid: the parties may agree any time limit they like.', 'Thought parties can cut short the time to sue.', 'Section 28 makes void an agreement that limits the time to enforce rights in the courts or ends rights after a set period.', true),
      wrong('Valid, because it is an arbitration clause.', 'Confused a time bar with arbitration.', 'Nothing is referred to arbitration; the clause only cuts off claims.'),
      wrong('Voidable at the option of {B}.', 'Treated a void clause as voidable.', 'Section 28 makes the clause void, not voidable.'),
    ],
    explain: 'Section 28 makes void an agreement that limits the time within which a party may enforce rights in the courts, or ends those rights on the expiry of a set period.',
  },
];

export const mcqExceptionsTemplate = caseMcqTemplate({
  id: 'L04.mcq-void-agreement-exceptions',
  conceptId: 'c7',
  difficulty: 'complex',
  ask: 'Is this agreement valid?',
  cases: EXCEPTION_CASES,
  hints: ['Name the rule that might make the agreement void first.', 'Then ask whether an exception saves it: sale of goodwill, arbitration, a minor’s marriage, a horse-race prize, skill, or insurance.'],
});

export const tfVoidAgreementsTemplate = tfTemplate({
  id: 'L04.tf-void-agreements',
  conceptId: 'c7',
  difficulty: 'medium',
  hints: ['Sections 26 to 30 each have their own exceptions.', 'A restraint of trade is void except for the seller of goodwill within reasonable local limits.'],
  items: [
    {
      statement: 'An agreement by which the seller of goodwill agrees not to carry on a similar business within specified local limits is valid if the limits are reasonable.',
      answer: true,
      reason: 'The exception to Section 27 saves such an agreement, so long as the buyer carries on a like business and the limits are reasonable.',
      mistake: 'Thought every restraint of trade is void.',
      why: 'Section 27 has an express exception for the sale of goodwill.',
    },
    {
      statement: 'An agreement to refer disputes that may arise in future to arbitration is not void as a restraint of legal proceedings.',
      answer: true,
      reason: 'The exceptions to Section 28 save agreements to refer future or existing disputes to arbitration.',
      mistake: 'Thought arbitration clauses oust the courts unlawfully.',
      why: 'Section 28 expressly saves arbitration agreements.',
    },
    {
      statement: 'An agreement in restraint of the marriage of a minor is not void under Section 26.',
      answer: true,
      reason: 'Section 26 makes void restraints on the marriage of any person other than a minor.',
      mistake: 'Thought every restraint of marriage is void.',
      why: 'Section 26 leaves out minors.',
    },
    {
      statement: 'An agreement whose meaning is not certain, or capable of being made certain, is void.',
      answer: true,
      reason: 'This is Section 29.',
      mistake: 'Thought the court will fill in the missing terms.',
      why: 'Section 29 makes such an agreement void.',
    },
    {
      statement: 'An agreement by {B} not to take up a similar job anywhere in India after leaving the service of {A} is valid if {B} signed it freely.',
      answer: false,
      reason: 'Section 27 makes void a restraint on a lawful profession or trade after the service ends, however freely it was agreed.',
      mistake: 'Thought free consent saves a restraint of trade.',
      why: 'Only the sale of goodwill is excepted from Section 27.',
    },
    {
      statement: 'A wagering agreement between {A} and {B} is voidable at the option of the loser.',
      answer: false,
      reason: 'Section 30 declares agreements by way of wager void, not voidable.',
      mistake: 'Called a wager voidable.',
      why: 'A wager has no legal effect for either party.',
    },
    {
      statement: 'A clause in a contract between {A} and {B} that ends all rights to sue one month after a dispute arises is valid.',
      answer: false,
      reason: 'Section 28 makes void an agreement that ends a party’s rights, or limits the time to enforce them in the courts, on the expiry of a set period.',
      mistake: 'Thought parties can agree any time limit to sue.',
      why: 'Section 28 protects the right to go to court within the period the law allows.',
    },
    {
      statement: 'A subscription by {A} towards a prize of {X} for the winner of a horse race is void as a wager.',
      answer: false,
      reason: 'The exception to Section 30 provides that a subscription towards a prize of ₹ 500 or more for the winner of a horse race is not unlawful.',
      mistake: 'Missed the horse-race prize exception.',
      why: 'Section 30 expressly saves horse-race prize subscriptions of ₹ 500 or more.',
    },
  ],
});

// ---------------------------------------------------------------- c7: a case with clauses

type ClauseHead = 'valid' | 'trade' | 'legal' | 'uncertain';

const CLAUSE_LABEL: Record<ClauseHead, string> = {
  valid: 'Valid',
  trade: 'Void: restraint of trade',
  legal: 'Void: restraint of legal proceedings',
  uncertain: 'Void: uncertainty',
};

/** The slip of calling a clause void under the wrong head (never the key slip, which each clause names). */
const CLAUSE_MISTAKE: Record<ClauseHead, string> = {
  valid: 'Held a void clause valid.',
  trade: 'Called it a restraint of trade.',
  legal: 'Called it a restraint of legal proceedings.',
  uncertain: 'Called it uncertain.',
};

const CLAUSE_WHY_NOT: Record<ClauseHead, string> = {
  valid: 'The clause falls within a rule that makes it void, and no exception saves it.',
  trade: 'Nothing in the clause stops anyone from carrying on a lawful profession, trade or business.',
  legal: 'Nothing in the clause limits anyone’s right to enforce rights in the courts.',
  uncertain: 'The meaning of the clause is certain.',
};

interface Clause {
  text: string;
  head: ClauseHead;
  key: ClauseHead;
  mistake: string;
  why: string;
}

const CLAUSES: Clause[] = [
  { text: '{A} will not run a printing business within the municipal limits of {T} for three years.', head: 'valid', key: 'trade', mistake: 'Missed the goodwill exception.', why: 'The seller of goodwill may agree not to carry on a similar business within reasonable local limits while the buyer carries it on.' },
  { text: '{A} will not run a business of any kind anywhere in India for the rest of the life of {A}.', head: 'trade', key: 'valid', mistake: 'Stretched the goodwill exception too far.', why: 'The exception covers a similar business within reasonable local limits only, not every business everywhere for life.' },
  { text: 'Any dispute under this agreement will be referred to arbitration in {T}.', head: 'valid', key: 'legal', mistake: 'Missed the arbitration exception.', why: 'Section 28 expressly saves an agreement to refer disputes to arbitration.' },
  { text: 'Neither party may sue on this agreement after one month from the date of sale, and all rights then end.', head: 'legal', key: 'valid', mistake: 'Thought parties can cut short the time to sue.', why: 'Section 28 makes void a clause that ends rights, or limits the time to enforce them, after a set period.' },
  { text: '{B} will pay {A} a further bonus of "a fair amount" if {B} feels the business does well.', head: 'uncertain', key: 'valid', mistake: 'Thought the court will fix a fair amount.', why: 'Neither the amount nor the test is certain or capable of being made certain, so Section 29 makes the clause void.' },
  { text: 'The three employees of the press will continue in service with {B} on their present terms.', head: 'valid', key: 'trade', mistake: 'Treated a transfer of staff as a restraint of trade.', why: 'The employees are not stopped from working anywhere; their service simply continues with the buyer.' },
];

const CLAUSE_SET_ID = 'L04.set-sale-clauses-case';
const CLAUSE_SET_VERSION = 2;
const CLAUSE_FACTS = '{A} sells a running printing press in {T}, with its goodwill, to {B} for {X}. {B} will carry on the printing business. The sale agreement contains the clauses below.';
const clauseAsk = (n: number) => `Is clause ${n} valid or void?`;
const clauseTf = (n: number) => `${TF_ASK} Because clause ${n} is void, the whole sale agreement is void.`;

export const setClausesTemplate: Template<SetQuestion> = {
  ...meta(CLAUSE_SET_ID, 'c7', 'set', 'complex', 6, CLAUSE_SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const chosen = rng.shuffle(CLAUSES).slice(0, 4);
    if (!chosen.some((c) => c.head === 'valid')) return null;
    const restraintAt = chosen.findIndex((c) => c.head === 'trade' || c.head === 'legal');
    if (restraintAt === -1) return null;
    const v = pickVars(rng);
    const id = (n: number) => `gen:${CLAUSE_SET_ID}:${CLAUSE_SET_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: CLAUSE_SET_ID, topicId: 'L04', conceptId: 'c7', difficulty: 'complex' as const, hints: [], working: [], conventions: [] };
    const items: SetQuestion['items'] = [];
    for (let i = 0; i < 4; i++) {
      const c = chosen[i] as Clause;
      const body = mcqBody(rng, {
        prompt: { text: clauseAsk(i + 1) },
        conventions: [],
        hints: [],
        working: [],
        explanation: fill(c.why, v),
        correct: CLAUSE_LABEL[c.head],
        errors: (Object.keys(CLAUSE_LABEL) as ClauseHead[])
          .filter((h) => h !== c.head)
          .map((h) => (h === c.key ? err(CLAUSE_LABEL[h], c.mistake, fill(c.why, v), true) : err(CLAUSE_LABEL[h], CLAUSE_MISTAKE[h], CLAUSE_WHY_NOT[h]))),
      });
      if (body === null) return null;
      items.push({ ...base, id: id(i + 1), kind: 'mcq', marks: 1, ...body } as McqQuestion);
    }
    const tf: TfQuestion = {
      ...base,
      id: id(5),
      kind: 'tf',
      marks: 2,
      prompt: { text: clauseTf(restraintAt + 1) },
      explanation: 'False. Sections 27 and 28 make such a clause void only to that extent; the sale and the other clauses stand.',
      answer: false,
      reason: 'Sections 27 and 28 make a restraint void only to that extent, so the rest of the sale agreement stands.',
      errors: [err(true, 'Let one void clause bring down the whole agreement.', 'A restraint of trade or of legal proceedings is void only to the extent of the restraint.', true)],
    };
    items.push(tf);
    return {
      prompt: rich(fill(CLAUSE_FACTS, v), [table(['Clause', 'Terms'], chosen.map((c, i) => [String(i + 1), fill(c.text, v)]))]),
      conventions: [ACT],
      hints: ['Check each clause against Sections 27, 28 and 29, then against their exceptions.', 'The seller of goodwill may accept a reasonable local restraint; arbitration clauses are saved.'],
      working: chosen.map((c, i) => ({ title: `Clause ${i + 1}`, text: `${CLAUSE_LABEL[c.head]}. ${fill(c.why, v)}` })),
      explanation: 'Each clause is tested on its own: a reasonable local restraint on the seller of goodwill and an arbitration clause are valid, while wider restraints, time bars on suing and uncertain terms are void to that extent.',
      items,
    };
  },
  verify(q) {
    const t = q.prompt.tables?.[0];
    if (t === undefined || t.rows.length !== 4 || q.items.length !== 5) return false;
    let restraint = -1;
    for (let i = 0; i < 4; i++) {
      const hit = findOne(CLAUSES, (c) => c.text, t.rows[i]?.[1] ?? '');
      const item = q.items[i];
      if (hit === null || item?.kind !== 'mcq' || item.prompt.text !== clauseAsk(i + 1) || !mcqOk(item, CLAUSE_LABEL[hit.item.head])) return false;
      if (restraint === -1 && (hit.item.head === 'trade' || hit.item.head === 'legal')) restraint = i;
    }
    const tf = q.items[4];
    return tf?.kind === 'tf' && tf.answer === false && tf.prompt.text === clauseTf(restraint + 1) && q.items.reduce((a, x) => a + x.marks, 0) === q.marks;
  },
};

export const longRestraintTemplate = longTemplate({
  id: 'L04.long-void-agreements',
  version: 2,
  conceptId: 'c7',
  difficulty: 'complex',
  hints: ['Quote the section that makes the kind of agreement void.', 'Then check the exception to that section against the facts.'],
  cases: [
    {
      facts: '{A} sold the goodwill of a sweet shop in {T} to {B} for {X}, agreeing not to open a sweet shop within the city limits of {T} for three years. {B} runs the shop. Within a year {A} opens a sweet shop two streets away, and {B} wants to stop {A}.',
      ask: 'Can {B} enforce the promise of {A}? Answer with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if {A} had agreed never to open a sweet shop anywhere in India?',
      provision: [
        'Under Section 27, every agreement by which anyone is restrained from exercising a lawful profession, trade or business is void to that extent.',
        'By the exception to Section 27, the seller of goodwill may agree with the buyer to refrain from carrying on a similar business within specified local limits, so long as the buyer carries on a like business there, if the limits are reasonable.',
      ],
      application: [
        '{A} sold the goodwill of the sweet shop to {B}, and {B} carries on the same business in {T}.',
        'The restraint covers only sweet shops, only the city limits of {T}, and only three years, which is reasonable to protect the goodwill sold.',
      ],
      conclusion: 'The promise of {A} is valid under the exception, so {B} can enforce it and stop {A} from running the new shop.',
      variation: 'A restraint covering the whole of India for all time goes beyond reasonable local limits, so the exception to Section 27 does not save it.',
      variationConclusion: 'The promise would be void, and {B} could not stop {A} from opening the new shop.',
    },
    {
      facts: '{B} worked as a sales manager for {A}, who runs a trading firm in {T}, and agreed that after leaving the job {B} would not work for any other firm in the same line anywhere in India for five years. {B} has resigned and joined a competitor. {A} wants to stop {B}.',
      ask: 'Advise {A}, with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if the agreement had only barred {B} from working for any competitor while employed by {A}, and {B} had taken up part-time work with the competitor while still employed?',
      provision: [
        'Under Section 27, every agreement by which anyone is restrained from exercising a lawful profession, trade or business is void to that extent.',
        'The only statutory exception is for the seller of goodwill; a restraint on an employee during the employment is valid, but one that operates after the employment ends is void.',
      ],
      application: [
        '{B} has left the service of {A}, so the restraint now operates after the employment has ended.',
        'No goodwill was sold by {B}, and the restraint covers the whole of India for five years.',
      ],
      conclusion: 'The restraint is void under Section 27, so {A} cannot stop {B} from working for the competitor.',
      variation: 'An agreement not to serve anyone else during the employment is not a restraint of trade under Section 27; it only secures the whole service of {B} to {A}.',
      variationConclusion: 'The agreement would be valid, and {A} could stop {B} from working for the competitor during the employment.',
    },
    {
      facts: '{A} and {B} agreed that {A} would pay {B} {Y} if India won its next cricket match against Australia, and {B} would pay {A} the same amount if India lost. India won, {A} refuses to pay, and {B} sues for {Y}.',
      ask: 'Will {B} succeed? Answer with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if, instead of betting, {A} and {B} had agreed with the other members of their riding club to contribute {Y} each towards a prize for the winner of a horse race, and {A} had not paid?',
      provision: [
        'Under Section 30, agreements by way of wager are void, and no suit can be brought to recover anything said to be won on a wager.',
        'A wager is a promise to pay money on the happening or not of an uncertain future event, in which neither party has any interest except winning or losing the bet.',
      ],
      application: [
        'The result of the match was uncertain when {A} and {B} agreed, and each would win or lose depending on it.',
        'Neither has any interest in the match except the bet, and the case does not fall within the horse-race prize exception.',
      ],
      conclusion: 'The agreement is a wager and void under Section 30, so {B} cannot recover {Y} from {A}.',
      variation: 'The exception to Section 30 provides that a subscription or contribution towards a plate, prize or sum of ₹ 500 or more to be awarded to the winner of a horse race is not unlawful, so such an agreement is not void as a wager.',
      variationConclusion: 'The agreement to contribute would not be void, so the contribution of {Y} promised by {A} could be recovered.',
    },
  ],
});

export const legalityTemplates: Template[] = [
  mcqUnlawfulTemplate,
  tfLawfulObjectTemplate,
  mcqExpresslyVoidTemplate,
  mcqExceptionsTemplate,
  tfVoidAgreementsTemplate,
  setClausesTemplate,
  longRestraintTemplate,
] as Template[];
