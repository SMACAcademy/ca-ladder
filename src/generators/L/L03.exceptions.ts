/**
 * L03 c7: "no consideration, no contract" and its exceptions: Section 25(1), (2) and (3), completed
 * gifts, agency, bailment and charitable subscriptions.
 */
import type { LongQuestion, McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { bankMcq, bankTf, err, lawCaseTemplate, type LawCase, type McqScenario, type TfEntry } from './L03.shared';

// ---------------------------------------------------------------- which exception?

const LOVE = 'Natural love and affection: written, registered, between near relations (Section 25(1))';
const VOLUNTARY = 'Compensation for a past voluntary act (Section 25(2))';
const BARRED = 'Promise to pay a time-barred debt (Section 25(3))';
const GIFT = 'Completed gift (Explanation 1 to Section 25)';
const AGENCY = 'Creation of an agency (Section 185)';
const BAILMENT = 'Bailment without any charge (Section 148)';
const CHARITY = 'Charitable subscription on which the promisee has acted';

const EXC_IS: Record<string, string> = {
  [LOVE]: 'this needs a written, registered promise between near relations, made out of natural love and affection',
  [VOLUNTARY]: 'this needs a promise to compensate someone who has already voluntarily done something for the promisor, who existed at the time',
  [BARRED]: 'this needs a written, signed promise to pay a debt the law of limitation bars',
  [GIFT]: 'this protects a gift actually made, not a promise',
  [AGENCY]: 'this concerns a person appointed to act for another',
  [BAILMENT]: 'this concerns goods delivered for a purpose and to be returned',
  [CHARITY]: 'this needs a promise to contribute to a charitable purpose, on which the promisee has taken on a liability',
};

const opt = (s: string, mistake: string, key?: true) => err(s, mistake, `Not here: ${EXC_IS[s] ?? ''}.`, key);

const WHICH_SCENARIOS: McqScenario[] = [
  {
    id: 'love',
    text: 'Out of natural love and affection, {p} signs a registered document promising to pay {q}, the child of {p}, {x}. {q} gives nothing in return.',
    answer: LOVE,
    wrong: [opt(GIFT, 'Treated a promise of a gift as a gift already made.', true), opt(VOLUNTARY, 'Looked for a past act where there is none.'), opt(BARRED, 'Looked for an old debt where there is none.')],
    rule: 'Section 25(1) saves a promise made in writing and registered, on account of natural love and affection, between parties standing in a near relation.',
  },
  {
    id: 'purse',
    text: '{q} finds a wallet dropped by {p} and returns it. Nobody had asked {q} to do so. {p} then promises to pay {q} {y}.',
    answer: VOLUNTARY,
    wrong: [opt(GIFT, 'Treated the promise of money as a gift already made.', true), opt(LOVE, 'Looked for a registered document where there is none.'), opt(CHARITY, 'Treated the reward as a charitable gift.')],
    rule: 'Section 25(2) saves a promise to compensate a person who has already voluntarily done something for the promisor.',
  },
  {
    id: 'child',
    text: 'While {p} was abroad, {q}, without being asked, looked after a child of {p}, for whom {p} was legally bound to provide. On returning {p} promises to pay {q} {y} for the expenses.',
    answer: VOLUNTARY,
    wrong: [opt(LOVE, 'Looked for a registered document where there is none.', true), opt(GIFT, 'Treated the promise of money as a gift already made.'), opt(AGENCY, 'Thought {q} became an agent by acting.')],
    rule: 'Section 25(2) covers a promise to compensate a person who has voluntarily done something the promisor was legally compellable to do.',
  },
  {
    id: 'barred',
    text: '{p} owes {q} {x}, but the debt is barred by the law of limitation. {p} signs a written promise to pay {q} {y} towards it.',
    answer: BARRED,
    wrong: [opt(VOLUNTARY, 'Treated the old loan as a past voluntary act.', true), opt(LOVE, 'Looked for a registered document between relations.'), opt(GIFT, 'Treated the promise of money as a gift already made.')],
    rule: 'Section 25(3) saves a written and signed promise to pay, wholly or in part, a debt that the creditor could have enforced but for the law of limitation.',
  },
  {
    id: 'gift',
    text: '{p} hands a gold chain to {q} as a gift, and {q} accepts it. A year later {p} asks for it back, saying there was no consideration.',
    answer: GIFT,
    wrong: [opt(LOVE, 'Thought a gift needs writing and registration under Section 25(1).', true), opt(VOLUNTARY, 'Looked for a past act by {q}.'), opt(BAILMENT, 'Treated a gift as a delivery of goods to be returned.')],
    rule: 'Explanation 1 to Section 25 says nothing in the section affects the validity, between donor and donee, of a gift actually made.',
  },
  {
    id: 'agency',
    text: '{p} appoints {q} to collect rents for {p}. No payment is agreed for {q}, and {q} agrees to do it as a favour.',
    answer: AGENCY,
    wrong: [opt(VOLUNTARY, 'Treated the agent’s work as a past voluntary act.', true), opt(GIFT, 'Treated the free service as a gift already made.'), opt(BAILMENT, 'Treated the appointment as a delivery of goods.')],
    rule: 'Section 185 says that no consideration is necessary to create an agency.',
  },
  {
    id: 'bailment',
    text: '{p} leaves a bicycle with {q}, a neighbour, for a month for safe keeping, and is to take it back after that. {q} charges nothing.',
    answer: BAILMENT,
    wrong: [opt(GIFT, 'Treated the goods as given away, though they are to come back.', true), opt(AGENCY, 'Treated the neighbour as an agent.'), opt(VOLUNTARY, 'Treated the safe keeping as a past voluntary act.')],
    rule: 'No consideration is needed for a bailment, the delivery of goods for a purpose under Section 148, so goods may be kept without any charge.',
  },
  {
    id: 'charity',
    text: '{p} promises {y} to the building fund of a charitable school. Relying on that and similar promises, {q}, the secretary, signs a contract with builders for the new block.',
    answer: CHARITY,
    wrong: [opt(GIFT, 'Treated a promise to give as a gift already made.', true), opt(LOVE, 'Looked for a registered document between relations.'), opt(VOLUNTARY, 'Looked for a past act done for the promisor.')],
    rule: 'A promise to contribute to a charitable purpose binds the promisor once the promisee, relying on it, has taken on a liability to carry out that purpose.',
  },
];

const WHICH_KEY: Record<string, string> = { love: LOVE, purse: VOLUNTARY, child: VOLUNTARY, barred: BARRED, gift: GIFT, agency: AGENCY, bailment: BAILMENT, charity: CHARITY };

export const mcqWhichExceptionTemplate: Template<McqQuestion> = bankMcq({
  id: 'L03.mcq-which-exception',
  conceptId: 'c7',
  difficulty: 'easy',
  ask: 'Which exception to the rule “no consideration, no contract” applies here?',
  scenarios: WHICH_SCENARIOS,
  key: WHICH_KEY,
  hints: ['Section 25 has three numbered exceptions and an explanation on gifts actually made.', 'Agency, bailment and charitable subscriptions stand outside the three numbered exceptions.'],
  version: 2,
});

// ---------------------------------------------------------------- does the exception really apply?

const NOT_REGISTERED = 'No: the promise was not registered, so Section 25(1) is not met';
const NOT_NEAR = 'No: {q} is not a near relation, so Section 25(1) is not met';
const NO_LOVE = 'No: the document shows no natural love and affection, so Section 25(1) is not met';
const ORAL = 'No: the promise is not in writing, so Section 25(3) is not met';
const UNSIGNED = 'No: neither {p} nor an authorised agent signed it, so Section 25(3) is not met';
const PART = 'Yes: Section 25(3) applies to a promise to pay a time-barred debt in part';
const OTHER = 'No: the act was not done for {p}, so Section 25(2) is not met';
const UNFORMED = 'No: {co} Private Limited did not exist when the act was done, so Section 25(2) is not met';
const UNDELIVERED = 'No: this is only a promise of a gift, and Explanation 1 protects only a gift actually made';
const NO_STEP = 'No: {q} has taken on no liability in reliance on the promise';

const ENFORCE_SCENARIOS: McqScenario[] = [
  {
    id: 'unregistered',
    text: 'Out of natural love and affection, {p} writes and signs a promise to pay {y} to {q}, the child of {p}. The document is not registered, and {q} gives nothing.',
    answer: NOT_REGISTERED,
    wrong: [
      err('Yes: a written promise to a child is enough', 'Forgot that registration is needed as well.', 'Section 25(1) needs writing and registration.', true),
      err('Yes: natural love and affection is itself consideration', 'Treated affection as consideration.', 'It is an exception only when all the conditions of Section 25(1) are met.'),
      err('Yes: {p} signed it, and a signature is as good as registration', 'Treated a signature as registration.', 'Section 25(1) needs registration under the law, which a signature does not supply.'),
    ],
    rule: 'Section 25(1) needs writing, registration, near relation and natural love and affection, all together. This promise is unregistered, so it is void.',
  },
  {
    id: 'friend',
    text: 'Out of long friendship, {p} signs and registers a document promising to pay {y} to {q}, a neighbour who is no relation. {q} gives nothing.',
    answer: NOT_NEAR,
    wrong: [
      err('Yes: the promise is written and registered, which is all that is needed', 'Forgot the near relation.', 'Section 25(1) also needs natural love and affection between near relations.', true),
      err('Yes: friendship is natural love and affection', 'Stretched the exception to friends.', 'The parties must stand in a near relation to each other.'),
      err('Yes: {p} signed and registered it freely, and free consent is enough', 'Thought free consent takes the place of the conditions.', 'Free consent does not supply the near relation that Section 25(1) needs.'),
    ],
    rule: 'Section 25(1) applies only between parties standing in a near relation. Writing and registration alone do not save the promise.',
  },
  {
    id: 'quarrel',
    text: '{p} and {q} are spouses who have long lived apart after bitter quarrels. To end the quarrels, {p} signs and registers a document promising {q} {y} a month. The document itself records the ill feeling, and {q} gives nothing in return.',
    answer: NO_LOVE,
    wrong: [
      err('Yes: spouses are near relations, and the document is written and registered', 'Stopped at relation and registration.', 'Section 25(1) also needs the promise to be made on account of natural love and affection.', true),
      err('Yes: the law presumes affection between spouses, whatever the document says', 'Ignored what the document itself shows.', 'Here the document shows that the promise was made out of ill feeling.'),
      err('Yes: a promise made to end a quarrel is made out of natural love and affection', 'Took the wish to end a quarrel for affection.', 'The document records ill feeling, not natural love and affection.'),
    ],
    rule: 'Near relation, writing and registration are not enough: Section 25(1) also needs natural love and affection, which the document itself rules out.',
  },
  {
    id: 'oral-barred',
    text: '{p} owes {q} {x}, but the debt is barred by the law of limitation. {p} meets {q} and promises by word of mouth, before two witnesses, to pay the whole amount.',
    answer: ORAL,
    wrong: [
      err('Yes: a promise made before witnesses is as good as a written one', 'Thought witnesses replace writing.', 'Section 25(3) needs a promise in writing.', true),
      err('Yes: the original loan is consideration for the new promise', 'Looked to the old debt as consideration.', 'That is why Section 25(3) is needed at all; its conditions must be met.'),
      err('Yes: writing is needed only for a promise to pay part of the debt', 'Thought a promise of the whole debt needs no writing.', 'Section 25(3) needs writing and a signature whether the promise is for the whole or a part.'),
    ],
    rule: 'Section 25(3) needs a promise in writing, signed by the person to be charged or by that person’s authorised agent. An oral promise does not qualify.',
  },
  {
    id: 'unsigned',
    text: '{p} owes {q} {x}, but the debt is barred by the law of limitation. A clerk of {q} writes out a note that {p} will pay the debt. {p} agrees to it aloud but neither {p} nor any agent of {p} signs it.',
    answer: UNSIGNED,
    wrong: [
      err('Yes: the promise is in writing, which is all that is needed', 'Forgot the signature.', 'Section 25(3) needs the writing to be signed by the person to be charged or an authorised agent.', true),
      err('Yes: {p} agreed to the note, and that is as good as signing', 'Treated spoken assent as a signature.', 'The section requires a signature on the writing.'),
      err('Yes: a clerk of {q} recorded it, and the record of the creditor is enough', 'Took the creditor’s record for the debtor’s promise.', 'The writing must be signed by the person to be charged, not merely noted by the creditor’s side.'),
    ],
    rule: 'Section 25(3) needs writing and a signature by the person to be charged or by an agent generally or specially authorised. The note is unsigned.',
  },
  {
    id: 'part',
    text: '{p} owes {q} {x}, but the debt is barred by the law of limitation. {p} signs a written promise to pay {q} {y} in full settlement of it.',
    answer: PART,
    wrong: [
      err('No: a promise to pay only part of a debt does not qualify', 'Thought the whole debt must be promised.', 'Section 25(3) says “wholly or in part”.', true),
      err('No: the promise must also be registered', 'Carried over the conditions of Section 25(1).', 'Registration belongs to Section 25(1); Section 25(3) needs writing and a signature only.'),
      err('No: a time-barred debt can never be revived by a promise', 'Forgot the exception altogether.', 'Section 25(3) is the exception that does so.'),
    ],
    rule: 'Section 25(3) covers a written and signed promise to pay a time-barred debt wholly or in part, so {p} is bound to pay {y}.',
  },
  {
    id: 'for-other',
    text: '{q}, without being asked, saves goods belonging to {r} from a fire. {p}, a friend of {r}, is pleased and promises to pay {q} {y}. {p} had no duty in respect of the goods.',
    answer: OTHER,
    wrong: [
      err('Yes: {q} did a voluntary act, and that is all Section 25(2) needs', 'Forgot for whom the act must be done.', 'The act must be done for the promisor, or be something the promisor was legally compellable to do.', true),
      err('Yes: {r} is a friend of {p}, so the act benefits {p}', 'Stretched the section to acts that merely please the promisor.', 'The act was done for {r}, not for {p}.'),
      err('Yes: the act came before the promise, so it is past consideration', 'Treated every earlier act as past consideration.', 'Past consideration needs the desire of the promisor, and {p} asked for nothing.'),
    ],
    rule: 'Section 25(2) needs the act to have been done for the promisor, or to be something the promisor was legally compellable to do. {q} acted for {r}.',
  },
  {
    id: 'unformed',
    text: 'In January {q}, without being asked by anyone, cleared a site on which {co} Private Limited was later to build. That company was incorporated in March. In April the company promises to pay {q} {y} for the work.',
    answer: UNFORMED,
    wrong: [
      err('Yes: {q} did a voluntary act, and that is all Section 25(2) needs', 'Forgot that the promisor must exist when the act is done.', 'An act cannot be done for a promisor that does not yet exist.', true),
      err('Yes: the company has the benefit of the work, and a benefit is enough', 'Looked for a benefit and not at the conditions of Section 25(2).', 'A later benefit does not make it an act done for the promisor.'),
      err('Yes: the act came before the promise, so it is past consideration', 'Treated every earlier act as past consideration.', 'Past consideration needs the desire of the promisor, and the company did not exist to desire anything.'),
    ],
    rule: 'Section 25(2) needs the act to have been done voluntarily for the promisor, so the promisor must have been in existence at that time. The company did not exist in January.',
  },
  {
    id: 'undelivered',
    text: '{p} orally tells {q}, a friend, that a car owned by {p} is now a gift to {q}, but keeps the car and its papers and hands nothing over. {q} gives nothing, and {p} later refuses to hand it over.',
    answer: UNDELIVERED,
    wrong: [
      err('Yes: a gift needs no consideration, so {q} can claim the car', 'Treated a promise of a gift as a gift actually made.', 'Explanation 1 protects only a gift actually made.', true),
      err('Yes: {p} spoke the words of gift, and nothing more is needed', 'Thought the words alone complete a gift.', 'Nothing was handed over, so the gift was not made.'),
      err('Yes: {p} cannot go back on a promise that was freely made', 'Thought a free promise binds by itself.', 'A bare promise with no consideration is void, however freely made.'),
    ],
    rule: 'Explanation 1 to Section 25 protects a gift actually made. Here nothing was handed over, so there is only a bare promise, which is void.',
  },
  {
    id: 'no-step',
    text: '{p} promises {y} to the building fund of a charitable hospital. {q}, its secretary, notes the promise, but no work is ordered and no liability is taken on because of it. {p} then withdraws.',
    answer: NO_STEP,
    wrong: [
      err('Yes: a promise to a charity is binding as soon as it is made', 'Thought charity alone makes a promise binding.', 'The promise binds only once the promisee, relying on it, has taken on a liability.', true),
      err('Yes: the good cause is itself the consideration', 'Treated a good cause as consideration.', 'A good cause is no act, abstinence or promise at the desire of the promisor.'),
      err('Yes: {q} noted the promise, and that is reliance enough', 'Took a note of the promise for reliance on it.', 'The promisee must have taken on a liability; noting the promise is not that.'),
    ],
    rule: 'A charitable subscription is enforceable only if the promisee, relying on the promise, has taken on a liability. {q} has done nothing of the kind.',
  },
];

const ENFORCE_KEY: Record<string, string> = { unregistered: NOT_REGISTERED, friend: NOT_NEAR, quarrel: NO_LOVE, 'oral-barred': ORAL, unsigned: UNSIGNED, part: PART, 'for-other': OTHER, unformed: UNFORMED, undelivered: UNDELIVERED, 'no-step': NO_STEP };

export const mcqExceptionMetTemplate: Template<McqQuestion> = bankMcq({
  id: 'L03.mcq-exception-met',
  conceptId: 'c7',
  difficulty: 'complex',
  ask: 'Can the promise be enforced?',
  scenarios: ENFORCE_SCENARIOS,
  key: ENFORCE_KEY,
  hints: ['Name the exception that might apply, then check every one of its conditions.', 'Section 25(1) has four conditions; Section 25(2) needs a voluntary act for a promisor who then existed; Section 25(3) needs writing and a signature.'],
  version: 2,
});

const EXCEPTION_STATEMENTS: TfEntry[] = [
  { id: 'general', text: 'An agreement made without consideration is void, unless the law provides an exception.', answer: true, reason: 'Section 25 states this rule, and it and other provisions set out the exceptions.', mistake: 'Thought a freely made promise is enough.', why: 'Section 25 starts from the rule that such an agreement is void.' },
  { id: 'registered', text: 'A written promise made out of natural love and affection between near relations need not be registered.', answer: false, reason: 'Section 25(1) needs the promise to be in writing and registered under the law for the time being in force.', mistake: 'Forgot registration.', why: 'Writing alone does not meet Section 25(1).' },
  { id: 'existence', text: 'A promise to compensate for a past voluntary act binds a company that had not been formed when the act was done.', answer: false, reason: 'Section 25(2) needs the act to have been done for the promisor, so the promisor must have been in existence at that time.', mistake: 'Forgot that the promisor must exist when the act is done.', why: 'An act cannot be done for a promisor that does not yet exist.' },
  { id: 'unasked', text: 'A promise to compensate a person who has already voluntarily done something for the promisor is enforceable without fresh consideration.', answer: true, reason: 'Section 25(2) makes such a promise enforceable, whether the compensation promised is whole or in part.', mistake: 'Thought a past act never supports a promise.', why: 'Section 25(2) is an exception for past voluntary acts.' },
  { id: 'barred-oral', text: 'An oral promise to pay a time-barred debt is enforceable.', answer: false, reason: 'Section 25(3) needs a promise in writing, signed by the person to be charged or by an authorised agent.', mistake: 'Forgot the writing and the signature.', why: 'An oral promise does not meet Section 25(3).' },
  { id: 'barred-part', text: 'A written and signed promise to pay part of a time-barred debt is enforceable.', answer: true, reason: 'Section 25(3) applies to a promise to pay a time-barred debt wholly or in part.', mistake: 'Thought the whole debt must be promised.', why: 'The section says “wholly or in part”.' },
  { id: 'gift-back', text: 'A donor can take back a gift actually made, on the ground that the donee gave no consideration.', answer: false, reason: 'Explanation 1 to Section 25 keeps a gift actually made valid between donor and donee.', mistake: 'Applied the rule to a completed gift.', why: 'The rule concerns promises to give, not gifts already made.' },
  { id: 'agency', text: 'No consideration is necessary to create an agency.', answer: true, reason: 'Section 185 says so in terms.', mistake: 'Thought an agent must be paid for the agency to exist.', why: 'An agent may act without any payment.' },
  { id: 'bailment', text: 'A bailment of goods is invalid if the bailee is paid nothing.', answer: false, reason: 'No consideration is needed for a bailment under Section 148, so goods may be kept without any charge.', mistake: 'Thought every bailment needs a charge.', why: 'A bailment may be free.' },
  { id: 'charity', text: 'A promise to give to a charity binds the promisor the moment it is made, even if nothing is done in reliance on it.', answer: false, reason: 'A charitable subscription is enforceable only where the promisee, relying on the promise, has taken on a liability.', mistake: 'Thought charity alone makes a promise binding.', why: 'The exception needs reliance by the promisee.' },
];

const EXCEPTION_VERDICTS: Record<string, boolean> = { general: true, registered: false, existence: false, unasked: true, 'barred-oral': false, 'barred-part': true, 'gift-back': false, agency: true, bailment: false, charity: false };

export const tfExceptionsTemplate: Template<TfQuestion> = bankTf({
  id: 'L03.tf-exceptions',
  conceptId: 'c7',
  difficulty: 'medium',
  entries: EXCEPTION_STATEMENTS,
  key: EXCEPTION_VERDICTS,
  hints: ['Each exception has its own conditions: check them one by one.', 'A gift already made is different from a promise to make one.'],
  version: 2,
});

// ---------------------------------------------------------------- law cases

export const EXCEPTION_CASES: LawCase[] = [
  {
    id: 'parent',
    facts: '{p}, out of natural love and affection, promised in a signed letter to give {x} to {q}, the only child of {p}, on the next birthday of {q}. The letter was never registered. {q} gave nothing in return and, when the birthday came, claimed the money. {p} refuses to pay.',
    ask: 'Can {q} enforce the promise? What would be your answer if the letter had been duly registered?',
    provision: 'Under Section 25, an agreement without consideration is void, unless, under Section 25(1), it is expressed in writing and registered under the law for the time being in force, and is made on account of natural love and affection between parties standing in a near relation to each other.',
    applied: '{q} gave no consideration. {p} and {q} are parent and child, a near relation, and the promise is written and made out of natural love and affection, but it was never registered, so one condition is missing.',
    conclusion: '{q} cannot enforce the promise: the agreement is void.',
    variation: 'With registration, all the conditions of Section 25(1) would be met: writing, registration, near relation, and natural love and affection.',
    variationConclusion: '{q} could enforce the promise, though no consideration was given.',
    hints: ['List the conditions of Section 25(1) and tick each one.', 'Is the absence of one condition fatal?'],
  },
  {
    id: 'debt',
    facts: '{p} borrowed {x} from {q}. {q} did not recover it in time, and the debt became barred by the law of limitation. {q} then met {p}, who said aloud, before friends, that {p} would repay {y} of it. Nothing was written. {q} sues {p} for {y}.',
    ask: 'Will the suit succeed? What would be your answer if {p} had signed a letter promising to pay {y} towards the debt?',
    provision: 'Under Section 25, an agreement without consideration is void, unless, under Section 25(3), it is a promise made in writing and signed by the person to be charged, or by that person’s agent generally or specially authorised, to pay wholly or in part a debt of which the creditor might have enforced payment but for the law for the limitation of suits.',
    applied: 'The debt could have been enforced but for the law of limitation, and a promise to pay part is enough. But the promise of {p} was only oral, so the requirement of writing and signature is not met.',
    conclusion: 'The suit fails: the oral promise is void.',
    variation: 'A signed letter promising to pay {y} is a written and signed promise to pay a time-barred debt in part, which Section 25(3) covers.',
    variationConclusion: 'The suit would succeed for {y}, the amount promised, and not for the whole {x}.',
    hints: ['Section 25(3) has its own conditions of form.', 'How much is revived by a promise to pay part?'],
  },
  {
    id: 'rescue',
    facts: 'During a storm, while {p} was away, {q} on {q}’s own initiative covered the roof of a shop owned by {p} and so saved the stock in it. On returning, {p} thanked {q} and promised to pay {q} {y}, but later refused. {p} says that {q} acted without being asked, so the promise has no consideration.',
    ask: 'Can {q} enforce the promise? What would be your answer if {q} had saved the stock of {r}, a neighbouring trader, and {p} had made the promise only because {p} was a friend of {r}?',
    provision: 'Under Section 2(d), an act is consideration only if done at the desire of the promisor. Under Section 25(2), however, an agreement without consideration is not void if it is a promise to compensate, wholly or in part, a person who has already voluntarily done something for the promisor, or something the promisor was legally compellable to do.',
    applied: 'The argument of {p} is right as far as Section 2(d) goes, as nobody asked {q} to act. But {q} voluntarily did something for {p}, the promisor, and {p} then promised compensation, which is what Section 25(2) covers.',
    conclusion: '{q} can enforce the promise and recover {y}.',
    variation: 'The act was done for {r}, not for {p}, and {p} was not legally compellable to do it, so Section 25(2) does not apply, and there is no consideration under Section 2(d) either.',
    variationConclusion: '{q} could not enforce the promise against {p}.',
    hints: ['Start with Section 2(d), then turn to Section 25(2).', 'For whom was the act done?'],
  },
];

const EXCEPTION_CASE_VERDICTS: Record<string, [RegExp, RegExp]> = {
  parent: [/cannot enforce/, /could enforce/],
  debt: [/fails/, /would succeed/],
  rescue: [/can enforce/, /could not enforce/],
};

export const longExceptionTemplate: Template<LongQuestion> = lawCaseTemplate({ id: 'L03.long-exception-case', conceptId: 'c7', difficulty: 'complex', cases: EXCEPTION_CASES, verdicts: EXCEPTION_CASE_VERDICTS, version: 2 });

export const exceptionTemplates: Template[] = [mcqWhichExceptionTemplate, mcqExceptionMetTemplate, tfExceptionsTemplate, longExceptionTemplate] as Template[];
