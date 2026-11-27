/**
 * L03 what consideration is: its forms (c1), the essentials of good consideration (c2), adequacy (c3)
 * and past, present and future consideration (c4).
 */
import type { LongQuestion, McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { ACT, bankMcq, bankTf, err, fill, findOne, meta, pickVars, type Body, type McqScenario, type TfEntry } from './L03.shared';

// ---------------------------------------------------------------- c1: the form consideration takes

const ACT_DONE = 'An act done at the desire of the promisor';
const ABSTINENCE = 'An abstinence: holding back from doing something, at the desire of the promisor';
const RETURN_PROMISE = 'A return promise';
const NO_CONSIDERATION = 'There is no consideration for the promise';

const FORM_IS: Record<string, string> = {
  [ACT_DONE]: 'an act means something actually done in return for the promise',
  [ABSTINENCE]: 'an abstinence means holding back from something one is free to do',
  [RETURN_PROMISE]: 'a return promise means the other side has only promised so far, and has not yet performed',
  [NO_CONSIDERATION]: 'there is no consideration only where nothing at all is done, held back or promised at the promisor’s desire',
};

const form = (s: string, mistake: string, key?: true) => err(s, mistake, `Not here: ${FORM_IS[s] ?? ''}.`, key);

const FORM_SCENARIOS: McqScenario[] = [
  {
    id: 'bricks',
    text: '{p} promises to pay {q} {y} if {q} delivers a load of bricks to a building site. {q} delivers the bricks.',
    answer: ACT_DONE,
    wrong: [form(RETURN_PROMISE, 'Looked for a promise by {q}, who simply did the act.', true), form(ABSTINENCE, 'Took a positive act for holding back.'), form(NO_CONSIDERATION, 'Thought consideration must be money.')],
    rule: 'Under Section 2(d) an act done at the desire of the promisor is consideration: delivering the bricks is the price of the promise.',
  },
  {
    id: 'reward',
    text: '{p} announces a reward of {y} for anyone who finds a lost laptop. {q}, knowing of the reward, finds the laptop and brings it to {p}.',
    answer: ACT_DONE,
    wrong: [form(NO_CONSIDERATION, 'Thought a reward is a mere gift.', true), form(RETURN_PROMISE, 'Looked for a promise by {q}, who simply did the act.'), form(ABSTINENCE, 'Took a positive act for holding back.')],
    rule: 'Under Section 2(d) finding and returning the laptop, done at the desire of {p} expressed in the announcement, is the consideration for the promised reward.',
  },
  {
    id: 'suit',
    text: '{q} has a genuine claim of {y} against {p} and is about to sue. {p} asks {q} not to file the suit for six months and promises to pay the claim at the end of that time. {q} does not file it.',
    answer: ABSTINENCE,
    wrong: [form(NO_CONSIDERATION, 'Thought that doing nothing cannot be consideration.', true), form(ACT_DONE, 'Took holding back for a positive act.'), form(RETURN_PROMISE, 'Missed that {q} actually held back, which is more than a promise.')],
    rule: 'Under Section 2(d) abstaining from something at the desire of the promisor is consideration: {q} held back from a suit that {q} was free to bring.',
  },
  {
    id: 'lane',
    text: '{q} has a right to use a lane across the land of {p}. At the request of {p}, {q} stops using the lane for a year, and {p} promises to pay {q} {y}.',
    answer: ABSTINENCE,
    wrong: [form(NO_CONSIDERATION, 'Thought that doing nothing cannot be consideration.', true), form(ACT_DONE, 'Took holding back for a positive act.'), form(RETURN_PROMISE, 'Missed that {q} actually held back, which is more than a promise.')],
    rule: 'Under Section 2(d) giving up the use of the lane at the desire of {p} is an abstinence, and that is consideration for the promise to pay.',
  },
  {
    id: 'sofa',
    text: '{p} promises to pay {q} {y} next month for a sofa, and {q} promises to deliver the sofa next month.',
    answer: RETURN_PROMISE,
    wrong: [form(ACT_DONE, 'Treated the delivery as done, though it is still to come.', true), form(NO_CONSIDERATION, 'Thought nothing is given until someone performs.'), form(ABSTINENCE, 'Saw holding back where {q} has promised to do something.')],
    rule: 'Under Section 2(d) a promise to do something is consideration, and Section 2(f) calls promises that form the consideration for each other reciprocal promises.',
  },
  {
    id: 'paint',
    text: '{co} promises to paint the office of {p} next week, and {p} promises to pay {co} {y} when the work is done.',
    answer: RETURN_PROMISE,
    wrong: [form(ACT_DONE, 'Treated the painting as done, though it is still to come.', true), form(NO_CONSIDERATION, 'Thought nothing is given until someone performs.'), form(ABSTINENCE, 'Saw holding back where {co} has promised to do something.')],
    rule: 'Under Section 2(d) the promise of {co} to paint is consideration for the promise of {p} to pay; each promise supports the other.',
  },
  {
    id: 'gift',
    text: '{p} tells {q}, a friend, that {p} will give {q} {y} next week. {p} asks for nothing, and {q} neither does nor promises anything in return.',
    answer: NO_CONSIDERATION,
    wrong: [form(RETURN_PROMISE, 'Treated the willingness to receive as a return promise.', true), form(ACT_DONE, 'Saw an act where {q} does nothing.'), form(ABSTINENCE, 'Treated doing nothing as an abstinence, though {p} asked for nothing.')],
    rule: 'Nothing was done, held back or promised at the desire of {p}, so Section 2(d) is not met; this is a bare promise of a gift.',
  },
  {
    id: 'letter',
    text: '{p} writes to {q}, a former classmate, promising to pay {q} {y} on New Year’s Day. {p} asks for nothing, and {q} gives nothing.',
    answer: NO_CONSIDERATION,
    wrong: [form(RETURN_PROMISE, 'Thought a written promise supplies its own consideration.', true), form(ACT_DONE, 'Saw an act where {q} does nothing.'), form(ABSTINENCE, 'Treated doing nothing as an abstinence, though {p} asked for nothing.')],
    rule: 'A promise in a letter is still a bare promise if nothing is done, held back or promised at the desire of {p}: Section 2(d) is not met.',
  },
];

const FORM_KEY: Record<string, string> = { bricks: ACT_DONE, reward: ACT_DONE, suit: ABSTINENCE, lane: ABSTINENCE, sofa: RETURN_PROMISE, paint: RETURN_PROMISE, gift: NO_CONSIDERATION, letter: NO_CONSIDERATION };

export const mcqFormTemplate: Template<McqQuestion> = bankMcq({
  id: 'L03.mcq-form-of-consideration',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'What form does the consideration for the promise of {p} take?',
  scenarios: FORM_SCENARIOS,
  key: FORM_KEY,
  hints: ['Section 2(d) names three forms: an act, an abstinence and a promise.', 'Ask what the promisor gets in return, and whether it has already been done or only promised.'],
});

// ---------------------------------------------------------------- c2: is the consideration good?

const NO_DESIRE = 'No: the market was not built at the desire of {p}';
const OTHER_PERSON = 'Yes: consideration may move from the promisee or from any other person';
const DUTY = 'No: {q} did only what {q} was already bound by law to do';
const ENGAGED = 'No: {q} is only doing what {q} is already legally bound to do under the engagement';
const MORE = 'Yes: {q} has promised more than {q} was already legally bound to do';
const UNLAWFUL = 'No: the promise of {q} is unlawful, so it cannot be good consideration';
const ILLUSORY = 'No: the promise of {q} is physically impossible, so it is not real consideration';
const UNCERTAIN = 'No: the promise of {q} is too uncertain to be real consideration';
const CLAIM = 'Yes: giving up a genuine claim at the desire of {p} is an abstinence';

const ESSENTIAL_SCENARIOS: McqScenario[] = [
  {
    id: 'market',
    text: 'At the request of the municipal officer, {q} spends {x} building a vegetable market for the town. {p}, a trader who later rents a stall there, promises {q} a commission of {y}. {p} had not asked {q} to build anything.',
    answer: NO_DESIRE,
    wrong: [
      err('Yes: {p} benefits from the market, and a benefit to the promisor is enough', 'Looked for a benefit and not for the promisor’s desire.', 'Section 2(d) needs the act to be done at the desire of the promisor; a benefit reached by chance does not make it consideration.', true),
      err('Yes: the work cost {q} money, and a loss to the promisee is enough', 'Looked for a loss and not for the promisor’s desire.', 'The act was done at the desire of the officer, not of {p}.'),
      err('Yes: the market was built before the promise, and past consideration is good', 'Forgot that past consideration needs the desire of the promisor.', 'Past consideration is good only if it was given at the desire of the promisor, and {p} asked for nothing.'),
    ],
    rule: 'Section 2(d) requires the act to be done at the desire of the promisor. {q} built the market for the town at the desire of the officer, so it is no consideration for the promise of {p}.',
  },
  {
    id: 'third-person',
    text: 'At the desire of {p}, {r} pays {p} {x}. In return {p} promises {q} to supply fertiliser to {q} for a year. {q} personally gives nothing.',
    answer: OTHER_PERSON,
    wrong: [
      err('No: consideration must move from {q}, the promisee', 'Applied the English rule that consideration must move from the promisee.', 'Section 2(d) says “the promisee or any other person”, so the payment by {r} is enough.', true),
      err('No: {r} is not a party to the promise, so the payment counts for nothing', 'Mixed up who gives the consideration with who holds the promise.', 'Consideration may come from a person who is not the promisee.'),
      err('No: {p} received nothing from {q}, so the promise is bare', 'Looked for something given by the promisee.', 'Section 2(d) is met by the payment that {r} made at the desire of {p}.'),
    ],
    rule: 'Under Section 2(d) the act may be done by “the promisee or any other person”. {r} paid at the desire of {p}, so the promise to {q} is supported.',
  },
  {
    id: 'constable',
    text: '{q}, a police constable, is assigned by the police station to trace a stolen scooter. {p}, its owner, promises {q} {y} for tracing it, and {q} traces it in the course of that assignment.',
    answer: DUTY,
    wrong: [
      err('Yes: {q} did the very act that {p} desired', 'Stopped at the promisor’s desire.', 'Doing what the law already requires of the promisee adds nothing, so it is not consideration.', true),
      err('Yes: tracing a scooter has value for {p}, and value is all that is needed', 'Looked only at the value to the promisor.', 'The law already entitled {p} to that service from a constable on duty.'),
      err('Yes: {p} agreed freely to pay, and free consent is enough', 'Thought free consent takes the place of consideration.', 'Free consent and consideration are separate requirements; here there is no consideration.'),
    ],
    rule: 'A person who merely does what the law already requires of that person gives no consideration. Tracing the scooter was part of the official duty of {q}.',
  },
  {
    id: 'witness',
    text: '{q} has been served with a summons to give evidence in a suit brought by {p}. {p} promises to pay {q} {y} if {q} attends court and gives evidence. Attending does nothing more than the summons requires.',
    answer: DUTY,
    wrong: [
      err('Yes: {q} did the very act that {p} desired', 'Stopped at the promisor’s desire.', 'Doing what the law already requires of the promisee adds nothing, so it is not consideration.', true),
      err('Yes: attending court costs {q} time, and any loss to the promisee is enough', 'Looked only at the trouble to the promisee.', 'The summons already obliged {q} to attend.'),
      err('Yes: {p} agreed freely to pay, and free consent is enough', 'Thought free consent takes the place of consideration.', 'Free consent and consideration are separate requirements; here there is no consideration.'),
    ],
    rule: 'A person who merely does what the law already requires of that person gives no consideration. The summons already bound {q} to attend.',
  },
  {
    id: 'counsel',
    text: '{q}, an advocate, is already engaged by {p} for an agreed fee to argue a suit. {p} promises {q} a further {y} if the suit is won. {q} is to do nothing beyond the work already agreed.',
    answer: ENGAGED,
    wrong: [
      err('Yes: winning the suit is the very thing that {p} desires', 'Stopped at the promisor’s desire.', '{q} gives nothing beyond the work the existing engagement already requires.', true),
      err('Yes: a success fee is a real benefit, and a benefit is enough', 'Looked only at the value to the promisor.', '{p} is already entitled to that work for the agreed fee.'),
      err('Yes: {p} agreed freely to pay, and free consent is enough', 'Thought free consent takes the place of consideration.', 'Free consent and consideration are separate requirements; here there is no consideration.'),
    ],
    rule: 'The performance of what a person is already legally bound to do is no consideration. {q} was already bound to argue the suit for the agreed fee, so the further promise has nothing to support it.',
  },
  {
    id: 'extra-work',
    text: '{q}, an advocate, is already engaged by {p} for an agreed fee to argue a suit. At the request of {p}, {q} promises also to draft a partnership deed for {p}, work that is no part of the engagement. {p} promises to pay {q} {y} for it.',
    answer: MORE,
    wrong: [
      err('No: {q} is already engaged by {p}, so no further promise can be consideration', 'Applied the existing-duty rule to work outside the duty.', 'The rule bars only what a person is already bound to do; a promise to do more is good consideration.', true),
      err('No: consideration must be a payment of money', 'Thought only money counts.', 'Section 2(d) names an act, an abstinence and a promise.'),
      err('No: the promise of {q} is future, and consideration must be present', 'Forgot that a promise can be consideration.', 'Section 2(d) covers what a person promises to do.'),
    ],
    rule: 'A promise to do more than one is legally bound to do is good consideration, as long as it is not vague or opposed to public policy. Drafting the deed is outside the engagement.',
  },
  {
    id: 'unlawful',
    text: '{q} promises to bring a load of goods past a customs post for {p} without paying the duty the law requires. In return {p} promises to pay {q} {y}.',
    answer: UNLAWFUL,
    wrong: [
      err('Yes: a promise is enough, whatever it says', 'Thought any promise will do.', 'Consideration must be lawful; the mere presence of consideration is not enough.', true),
      err('Yes: {q} takes a real risk, and a detriment to the promisee is enough', 'Looked only at the detriment to the promisee.', 'A detriment that the law forbids cannot be good consideration.'),
      err('Yes: {p} agreed freely to pay, and free consent is enough', 'Thought free consent takes the place of consideration.', 'Free consent does not make an unlawful consideration lawful.'),
    ],
    rule: 'Consideration must not be unlawful, immoral or opposed to public policy. Evading the duty the law requires is unlawful, so it cannot support the promise.',
  },
  {
    id: 'spell',
    text: '{q} promises {p} to double the savings of {p} by chanting a secret spell. In return {p} promises to pay {q} {y}.',
    answer: ILLUSORY,
    wrong: [
      err('Yes: a promise is enough, whatever it says', 'Thought any promise will do.', 'Consideration must be real; a promise that cannot be performed is worth nothing in law.', true),
      err('Yes: {p} agreed freely, so the court will not ask what {q} gave', 'Confused adequacy with reality.', 'A court does not weigh the value of what is given, but something real must be given.'),
      err('Yes: {q} is willing to try, and an honest effort is enough', 'Treated a willingness to try as consideration.', 'No effort can make a spell double savings, so nothing real is promised.'),
    ],
    rule: 'Consideration must be real, not illusory. A promise that is physically impossible to perform gives the promisor nothing.',
  },
  {
    id: 'vague',
    text: '{q} tells {p} that {q} will do something useful for {p} some day. In return {p} promises to pay {q} {y}.',
    answer: UNCERTAIN,
    wrong: [
      err('Yes: a promise is enough, whatever it says', 'Thought any promise will do.', 'Consideration must be real; a promise of nothing definite gives the promisor nothing.', true),
      err('Yes: {p} agreed freely, so the court will not ask what {q} gave', 'Confused adequacy with reality.', 'A court does not weigh the value of what is given, but something definite must be given.'),
      err('Yes: {q} can always do something useful, so the promise can be kept', 'Thought a promise that could be kept must be real.', 'Nobody can say what was promised, so nothing can be held to be kept or broken.'),
    ],
    rule: 'Consideration must be real, not illusory. A promise so vague that nobody can tell what is promised gives the promisor nothing.',
  },
  {
    id: 'claim',
    text: '{q} has a genuine claim of {x} against {p}. At the request of {p}, {q} agrees not to sue, and {p} promises to pay {q} {y} at once in settlement.',
    answer: CLAIM,
    wrong: [
      err('No: consideration must be a positive act or payment', 'Thought that holding back cannot be consideration.', 'Section 2(d) expressly includes abstaining from doing something.', true),
      err('No: {q} takes less than {x}, so the consideration is inadequate', 'Treated a low figure as no consideration.', 'The parties may settle at any figure; adequacy is not the test.'),
      err('No: {p} already owed the money, so nothing new was given', 'Looked only at the old claim.', 'The new thing given is {q} holding back from a suit that {q} was free to bring.'),
    ],
    rule: 'Under Section 2(d) abstaining at the desire of the promisor is consideration, so giving up a genuine claim supports the promise to pay.',
  },
];

const ESSENTIAL_KEY: Record<string, string> = { market: NO_DESIRE, 'third-person': OTHER_PERSON, constable: DUTY, witness: DUTY, counsel: ENGAGED, 'extra-work': MORE, unlawful: UNLAWFUL, spell: ILLUSORY, vague: UNCERTAIN, claim: CLAIM };

export const mcqGoodConsiderationTemplate: Template<McqQuestion> = bankMcq({
  id: 'L03.mcq-good-consideration',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'Is there good consideration for the promise of {p}?',
  scenarios: ESSENTIAL_SCENARIOS,
  key: ESSENTIAL_KEY,
  hints: ['Whose desire was it? Section 2(d) looks to the desire of the promisor.', 'Is what was given real and lawful, and more than the person was already legally bound to do?'],
  version: 2,
});

const ESSENTIAL_STATEMENTS: TfEntry[] = [
  { id: 'desire', text: 'An act done at the desire of a third person can be consideration for a promise, so long as it benefits the promisor.', answer: false, reason: 'Section 2(d) requires the act, abstinence or promise to be at the desire of the promisor; a benefit does not replace that desire.', mistake: 'Looked for a benefit instead of the promisor’s desire.', why: 'The test in Section 2(d) is whose desire it was.' },
  { id: 'any-person', text: 'Under the Indian Contract Act, consideration may move from the promisee or from any other person.', answer: true, reason: 'Section 2(d) says “the promisee or any other person”, so consideration need not come from the promisee personally.', mistake: 'Applied the English rule that consideration must move from the promisee.', why: 'Section 2(d) is wider than the English rule.' },
  { id: 'abstinence', text: 'Holding back from doing something can be consideration.', answer: true, reason: 'Section 2(d) includes abstaining from doing something, such as not bringing a suit one could bring, at the desire of the promisor.', mistake: 'Thought only a positive act counts.', why: 'Section 2(d) names abstinence with acts and promises.' },
  { id: 'money', text: 'Consideration must always be in the form of money.', answer: false, reason: 'Section 2(d) speaks of an act, an abstinence or a promise, so consideration may be anything the law values, not only money.', mistake: 'Thought only money counts.', why: 'Goods, services, promises and giving up a right can all be consideration.' },
  { id: 'legal-duty', text: 'A witness served with a summons gives consideration by attending court as the summons requires.', answer: false, reason: 'Doing what the law already requires of a person is not consideration, and the summons already bound the witness to attend.', mistake: 'Treated performing a legal duty as giving something.', why: 'Nothing is added to what the law already required.' },
  { id: 'real', text: 'Consideration must be real and not illusory.', answer: true, reason: 'A promise that is physically or legally impossible, or too uncertain to be understood, gives the promisor nothing and so is not consideration.', mistake: 'Thought any form of words will do.', why: 'The law requires something real, though not something of equal value.' },
  { id: 'lawful', text: 'An agreement whose consideration is unlawful cannot be enforced.', answer: true, reason: 'Section 10 makes a lawful consideration one of the requirements of a contract, so an unlawful consideration cannot support a promise.', mistake: 'Thought any consideration will do.', why: 'Section 10 requires a lawful consideration.' },
  { id: 'immoral', text: 'Consideration that is immoral or opposed to public policy is good, as long as something real is given.', answer: false, reason: 'Consideration must not be unlawful, immoral or opposed to public policy; the mere presence of something in return is not enough.', mistake: 'Thought any real consideration will do.', why: 'The law also asks whether the consideration is lawful.' },
  { id: 'more-than-duty', text: 'A promise to do more than one is already legally bound to do can be good consideration.', answer: true, reason: 'The bar covers only what a person is already bound to do, so a promise of something more is good consideration if it is certain and not opposed to public policy.', mistake: 'Thought a person under a duty can never give consideration.', why: 'The rule stops at the existing duty.' },
  { id: 'extra-fee', text: 'A client’s promise to pay an advocate more than the agreed fee, for the same work, is supported by consideration.', answer: false, reason: 'The advocate is already legally bound to do that work for the agreed fee, so nothing new is given for the further promise.', mistake: 'Treated work already owed as something new.', why: 'A person who only does what is already owed gives nothing fresh.' },
  { id: 'double-aspect', text: 'Consideration means something in return: some benefit to the promisor or some detriment to the promisee.', answer: true, reason: 'This is the double aspect of consideration, often called quid pro quo, and Section 2(d) adds that it must be at the desire of the promisor.', mistake: 'Thought consideration has only one side.', why: 'It may be seen as a benefit to one party or a detriment to the other.' },
  { id: 'nothing-return', text: 'A promise is supported by consideration even if nothing at all is given in return for it.', answer: false, reason: 'Consideration is quid pro quo, something in return, so a promise with nothing in return has no consideration.', mistake: 'Took a bare promise for a bargain.', why: 'The law enforces a bargain, not a bare promise.' },
  { id: 'reciprocal', text: 'Promises that form the consideration for each other are called reciprocal promises.', answer: true, reason: 'Section 2(f) gives this name to promises that form the consideration, or part of the consideration, for each other.', mistake: 'Thought a promise cannot be consideration for another promise.', why: 'Section 2(d) includes a promise as consideration.' },
  { id: 'after-promise', text: 'Consideration must always be given at the same moment as the promise.', answer: false, reason: 'Section 2(d) covers what the promisee has done, does or promises to do, so consideration may be past, present or future.', mistake: 'Thought the two must happen together.', why: 'The words of Section 2(d) cover all three times.' },
  { id: 'both-sides', text: 'A promise to make a gift of money is supported by consideration, because the promisee will be pleased to receive it.', answer: false, reason: 'A wish to receive a gift is no act, abstinence or promise at the desire of the promisor, so Section 2(d) is not met.', mistake: 'Treated a feeling as consideration.', why: 'Moral or personal satisfaction is not an act, abstinence or promise.' },
];

const ESSENTIAL_VERDICTS: Record<string, boolean> = { desire: false, 'any-person': true, abstinence: true, money: false, 'legal-duty': false, real: true, lawful: true, immoral: false, 'more-than-duty': true, 'extra-fee': false, 'double-aspect': true, 'nothing-return': false, reciprocal: true, 'after-promise': false, 'both-sides': false };

export const tfEssentialsTemplate: Template<TfQuestion> = bankTf({
  id: 'L03.tf-essentials',
  conceptId: 'c2',
  difficulty: 'medium',
  entries: ESSENTIAL_STATEMENTS,
  key: ESSENTIAL_VERDICTS,
  hints: ['Go through Section 2(d) word by word: at whose desire, from whom, in what form, and when.', 'Consideration must be real and lawful, and more than an existing legal duty.'],
  version: 2,
});

// ---------------------------------------------------------------- c3: adequacy

const VALID_LOW = 'The contract is valid: inadequate consideration does not make it void';
const WEIGHED = 'The low price does not by itself void the sale, but the court may weigh it in deciding whether {p} consented freely';
const NONE_AT_ALL = 'The agreement is void: there is no consideration at all';
const NO_REWRITE = 'The sale stands: the court will not raise the price to the market value';

const VOID_LOW = 'The contract is void: consideration must equal the value of what is given';
const VOIDABLE_LOW = 'The contract is voidable at the option of {p}, because the price is low';
const REWRITE = 'The contract stands, but the court must raise the price to the market value';

const ADEQUACY_SCENARIOS: McqScenario[] = [
  {
    id: 'free-car',
    text: '{p} wants a quick sale and agrees to sell a used truck worth {x} to {q} for {y}. {p} knows the value and agrees freely.',
    answer: VALID_LOW,
    wrong: [
      err(VOID_LOW, 'Thought the price must match the value.', 'Explanation 2 to Section 25 says an agreement is not void merely because the consideration is inadequate.', true),
      err(VOIDABLE_LOW, 'Treated a low price as a defect of consent.', '{p} agreed freely, so there is no option to avoid.'),
      err(REWRITE, 'Thought the court fixes a fair price.', 'The parties fix the price; the court only asks whether there is consideration.'),
    ],
    rule: 'Under Explanation 2 to Section 25 an agreement to which the promisor freely consents is not void merely because the consideration is inadequate.',
  },
  {
    id: 'free-rent',
    text: '{p} agrees freely to let {q} use a warehouse with a yearly rental value of {x} for a rent of {y} a year.',
    answer: VALID_LOW,
    wrong: [
      err(VOID_LOW, 'Thought the price must match the value.', 'Explanation 2 to Section 25 says an agreement is not void merely because the consideration is inadequate.', true),
      err(VOIDABLE_LOW, 'Treated a low price as a defect of consent.', '{p} agreed freely, so there is no option to avoid.'),
      err(REWRITE, 'Thought the court fixes a fair price.', 'The parties fix the price; the court only asks whether there is consideration.'),
    ],
    rule: 'Under Explanation 2 to Section 25 the law requires some consideration, not an equal one, so a freely agreed low rent is good.',
  },
  {
    id: 'not-free',
    text: '{p} sold a plot worth {x} to {q} for {y}. {p} now tells the court that the consent to the sale was not free.',
    answer: WEIGHED,
    wrong: [
      err('The sale is void: a price so low proves that consent was not free', 'Treated inadequacy as conclusive.', 'Inadequacy is only a fact the court may take into account; it proves nothing by itself.', true),
      err('The low price has nothing to do with the case, and the court must ignore it', 'Forgot the second part of Explanation 2.', 'Explanation 2 lets the court take inadequacy into account on the question of free consent.'),
      err(REWRITE, 'Thought the court fixes a fair price.', 'The court decides whether consent was free; it does not rewrite the price.'),
    ],
    rule: 'Under Explanation 2 to Section 25 inadequacy does not void the agreement, but the court may take it into account in deciding whether the consent of the promisor was freely given.',
  },
  {
    id: 'nothing',
    text: '{p} orally promises to give {q} a used truck worth {x}. {q} pays nothing and promises nothing.',
    answer: NONE_AT_ALL,
    wrong: [
      err('The contract is valid: inadequate consideration does not matter', 'Mixed up inadequate consideration with no consideration.', 'Explanation 2 protects a small consideration, not the absence of one; Section 25 makes this agreement void.', true),
      err('The contract is valid, because {p} made the promise freely', 'Thought free consent is enough.', 'A freely made promise still needs consideration or an exception.'),
      err('The contract is voidable at the option of {q}', 'Took a want of consideration for a defect of consent.', 'A voidable contract is about consent; an agreement without consideration is void.'),
    ],
    rule: 'Section 25 makes an agreement without consideration void unless an exception applies. Explanation 2 helps only where there is some consideration.',
  },
  {
    id: 'regret',
    text: '{p} freely sold a stock of timber worth {x} to {q} for {y}. {p} now regrets the bargain and asks the court to order {q} to pay the market value.',
    answer: NO_REWRITE,
    wrong: [
      err('The court will order {q} to pay the market value, as consideration must be fair', 'Thought the court fixes a fair price.', 'The parties fix the value of what they exchange; the court does not.', true),
      err('The sale is void, and the timber goes back to {p}', 'Thought a low price voids the sale.', 'Explanation 2 to Section 25 says it does not.'),
      err('The sale is voidable at the option of {p}, as the price is low', 'Treated a low price as a defect of consent.', '{p} sold freely, so there is no option to avoid.'),
    ],
    rule: 'Under Explanation 2 to Section 25 a freely made bargain is not undone because it was a poor one. The law asks whether there is consideration, not whether it is enough.',
  },
];

const ADEQUACY_KEY: Record<string, string> = { 'free-car': VALID_LOW, 'free-rent': VALID_LOW, 'not-free': WEIGHED, nothing: NONE_AT_ALL, regret: NO_REWRITE };

export const mcqAdequacyTemplate: Template<McqQuestion> = bankMcq({
  id: 'L03.mcq-adequacy',
  conceptId: 'c3',
  difficulty: 'medium',
  ask: 'What is the position in law?',
  scenarios: ADEQUACY_SCENARIOS,
  key: ADEQUACY_KEY,
  hints: ['Is there some consideration, however small, or none at all?', 'Explanation 2 to Section 25 deals with inadequacy, and with what a court may do with it.'],
});

// ---------------------------------------------------------------- c3: 4-mark case on adequacy

interface ShortCase {
  id: string;
  facts: string;
  applied: string;
  conclusion: string;
}

const ADEQUACY_PROVISION = 'Under Explanation 2 to Section 25, an agreement to which the consent of the promisor is freely given is not void merely because the consideration is inadequate.';
const ADEQUACY_PROVISION_2 = 'The court may, however, take the inadequacy into account in deciding whether the consent of the promisor was freely given.';

export const ADEQUACY_CASES: ShortCase[] = [
  {
    id: 'shop-free',
    facts: '{p} owned a shop worth {x}. Wishing to move abroad quickly, {p} agreed in writing to sell it to {q} for {y}, after being told its value by a valuer. Before the sale deed was signed {p} changed the plan and refused to go on, saying that the price was too low for the agreement to bind {p}. Decide.',
    applied: '{p} knew the value and agreed freely. {y} is real consideration, though far below the value of {x}, and nothing suggests that the consent of {p} was not free.',
    conclusion: 'The low price is no defence: the agreement binds {p}.',
  },
  {
    id: 'machine-pressed',
    facts: '{p}, an elderly owner of a machine worth {x}, sold it to {q}, a business adviser, for {y}. {p} says that {q} hurried the signing and that {p} did not understand the value of the machine, and asks the court to set the sale aside. Is the low price enough by itself to set the sale aside? Decide.',
    applied: 'The gap between {x} and {y} does not by itself void the sale, but because {p} denies free consent, the court may treat the low price as evidence on that question, along with the other facts.',
    conclusion: 'The low price is not enough by itself; the court may weigh it and will set the sale aside only if it finds that the consent of {p} was not free.',
  },
];

const ADEQUACY_VERDICT: Record<string, RegExp> = { 'shop-free': /binds \S+/, 'machine-pressed': /only if it finds/ };

const shortText = (c: ShortCase) => `${c.facts} ${ACT}`;

export const longAdequacyTemplate: Template<LongQuestion> = {
  ...meta('L03.long-adequacy-case', 'c3', 'long', 'medium', 4),
  generate(rng): Body<LongQuestion> {
    const c = rng.pick(ADEQUACY_CASES);
    const v = pickVars(rng);
    return {
      prompt: { text: fill(shortText(c), v) },
      conventions: [ACT],
      hints: ['Is there some consideration here, however small?', 'What may a court do with a low price, and when?'],
      working: [{ title: 'Plan the answer', text: 'State Explanation 2 to Section 25 in both its parts, apply it to the facts and conclude.' }],
      explanation: fill(c.conclusion, v),
      steps: [
        { text: `Provision: ${ADEQUACY_PROVISION}`, marks: 1 },
        { text: `Provision: ${ADEQUACY_PROVISION_2}`, marks: 1 },
        { text: `Facts applied: ${fill(c.applied, v)}`, marks: 1 },
        { text: `Conclusion: ${fill(c.conclusion, v)}`, marks: 1 },
      ],
    };
  },
  verify(q) {
    const hit = findOne(ADEQUACY_CASES, shortText, q.prompt.text);
    const verdict = hit === null ? undefined : ADEQUACY_VERDICT[hit.item.id];
    return (
      hit !== null &&
      verdict !== undefined &&
      verdict.test(q.steps[3]?.text ?? '') &&
      q.steps.length === 4 &&
      q.steps.every((s) => s.marks === 1) &&
      q.steps[0]?.text === `Provision: ${ADEQUACY_PROVISION}` &&
      q.conventions[0] === ACT
    );
  },
};

// ---------------------------------------------------------------- c4: past, present and future

const PAST = 'Past consideration';
const PRESENT = 'Present (executed) consideration';
const FUTURE = 'Future (executory) consideration';
const NOT_DESIRED = 'None under Section 2(d), as the act was not done at the desire of the promisor';

const TIME_IS: Record<string, string> = {
  [PAST]: 'past consideration was given before the promise, at the desire of the promisor',
  [PRESENT]: 'present consideration moves at the same moment as the promise',
  [FUTURE]: 'future consideration is still to be given when the promise is made',
  [NOT_DESIRED]: 'this applies only to an act nobody asked for',
};

const when = (s: string, mistake: string, key?: true) => err(s, mistake, `Not here: ${TIME_IS[s] ?? ''}.`, key);

const TIME_SCENARIOS: McqScenario[] = [
  {
    id: 'accounts',
    text: 'Last year, at the request of {p}, {q} prepared the accounts of a shop owned by {p}. No fee was fixed. This month {p} promises to pay {q} {y} for that work.',
    answer: PAST,
    wrong: [when(NOT_DESIRED, 'Thought an act before the promise is never consideration.', true), when(PRESENT, 'Looked at the date of the promise, not of the work.'), when(FUTURE, 'Looked at the payment, which is the promise itself, and not at the consideration for it.')],
    rule: 'The work was done before the promise, at the desire of {p}. Section 2(d) covers what the promisee “has done”, so this is past consideration, which is good in India.',
  },
  {
    id: 'tenant',
    text: 'In January, {p} asked {q} to find a tenant for a flat, and {q} found one. In March {p} promises to pay {q} {y} for the trouble.',
    answer: PAST,
    wrong: [when(NOT_DESIRED, 'Thought an act before the promise is never consideration.', true), when(PRESENT, 'Looked at the date of the promise, not of the work.'), when(FUTURE, 'Looked at the payment, which is the promise itself, and not at the consideration for it.')],
    rule: 'The tenant was found before the promise, at the desire of {p}. Section 2(d) covers what the promisee “has done”, so this is past consideration.',
  },
  {
    id: 'counter',
    text: '{q} pays {y} in cash to {p} at a showroom counter, and at that same moment {p} promises to deliver a carpet to {q} next week.',
    answer: PRESENT,
    wrong: [when(FUTURE, 'Looked at the delivery, which is the promise itself, and not at the consideration for it.', true), when(PAST, 'Thought the payment came before the promise.'), when(NOT_DESIRED, 'Forgot that {p} asked for the price.')],
    rule: 'The consideration for the promise of {p} is the cash, which moves at the same moment as the promise. That is present (executed) consideration.',
  },
  {
    id: 'machine',
    text: 'At a shop, {q} hands a sewing machine to {p}, and at that same moment {p} promises to pay {q} {y} at the end of the month.',
    answer: PRESENT,
    wrong: [when(FUTURE, 'Looked at the payment, which is the promise itself, and not at the consideration for it.', true), when(PAST, 'Thought the delivery came before the promise.'), when(NOT_DESIRED, 'Forgot that {p} wanted the machine.')],
    rule: 'The consideration for the promise of {p} is the machine, handed over at the same moment as the promise. That is present (executed) consideration.',
  },
  {
    id: 'exchange',
    text: 'On 1 February {p} promises to pay {q} {y} on 1 March, and {q} promises to deliver a generator to {p} on 1 March.',
    answer: FUTURE,
    wrong: [when(PRESENT, 'Took the date of the promises for the date of performance.', true), when(PAST, 'Thought something had already been done.'), when(NOT_DESIRED, 'Forgot that a promise can be consideration.')],
    rule: 'On 1 February {q} has only promised to deliver. A promise to be performed later is future (executory) consideration.',
  },
  {
    id: 'builder',
    text: '{co} promises to build a shed for {p} by the end of the year, and {p} promises to pay {co} {y} on completion.',
    answer: FUTURE,
    wrong: [when(PRESENT, 'Took the date of the promises for the date of performance.', true), when(PAST, 'Thought something had already been done.'), when(NOT_DESIRED, 'Forgot that a promise can be consideration.')],
    rule: 'The consideration for the promise of {p} is the promise of {co} to build later, which is future (executory) consideration.',
  },
  {
    id: 'gate',
    text: 'Without being asked by anyone, {q} mends the broken gate at the house of {p}. A week later {p} promises to pay {q} {y} for it.',
    answer: NOT_DESIRED,
    wrong: [when(PAST, 'Forgot that past consideration needs the desire of the promisor.', true), when(PRESENT, 'Looked at the date of the promise, not of the work.'), when(FUTURE, 'Looked at the payment, which is the promise itself.')],
    rule: 'Nobody asked {q} to mend the gate, so Section 2(d) is not met. The promise may still bind {p}, but only under the separate rule in Section 25(2) for past voluntary acts.',
  },
];

const TIME_KEY: Record<string, string> = { accounts: PAST, tenant: PAST, counter: PRESENT, machine: PRESENT, exchange: FUTURE, builder: FUTURE, gate: NOT_DESIRED };

export const mcqTimeTemplate: Template<McqQuestion> = bankMcq({
  id: 'L03.mcq-past-present-future',
  conceptId: 'c4',
  difficulty: 'easy',
  ask: 'How is the consideration for the promise of {p} classified?',
  scenarios: TIME_SCENARIOS,
  key: TIME_KEY,
  hints: ['Find the consideration first: it is what the promisor gets, not the promise itself.', 'Was it given before the promise, at the same moment, or is it still to come?'],
});

const TIME_STATEMENTS: TfEntry[] = [
  { id: 'past-good', text: 'Under the Indian Contract Act, an act done before the promise, at the desire of the promisor, is good consideration.', answer: true, reason: 'Section 2(d) covers what the promisee “has done” at the desire of the promisor, so past consideration is good in India.', mistake: 'Applied the English rule that past consideration is no consideration.', why: 'The words “has done” in Section 2(d) cover past acts.' },
  { id: 'past-bad', text: 'Past consideration can never support a promise under the Indian Contract Act.', answer: false, reason: 'Section 2(d) covers what the promisee “has done” at the desire of the promisor, so past consideration is good in India.', mistake: 'Applied the English rule that past consideration is no consideration.', why: 'The words “has done” in Section 2(d) cover past acts.' },
  { id: 'past-unasked', text: 'A past act done without the desire of the promisor is consideration within Section 2(d).', answer: false, reason: 'Section 2(d) needs the desire of the promisor at every point of time; an unasked past act can help only through Section 25(2).', mistake: 'Treated every past act as past consideration.', why: 'The desire of the promisor is needed whether the act is past, present or future.' },
  { id: 'future-promise', text: 'A contract made only of promises to be performed later has future consideration.', answer: true, reason: 'Section 2(d) includes what the promisee “promises to do”, so an exchange of promises for later performance is good, and is called executory.', mistake: 'Thought something must be done before a contract exists.', why: 'A promise is itself consideration.' },
  { id: 'present-executed', text: 'Present consideration is also called executed consideration.', answer: true, reason: 'It moves at the same moment as the promise, so on that side it is already performed, or executed.', mistake: 'Mixed up executed and executory.', why: 'Executory means still to be performed.' },
  { id: 'executory-past', text: 'Executory consideration is consideration that was given before the promise.', answer: false, reason: 'Executory consideration is still to be performed, so it is future consideration; consideration given before the promise is past.', mistake: 'Mixed up executory and past.', why: 'Executory means still to be performed.' },
  { id: 'one-side-paid', text: 'Where {p} pays {q} now and {q} promises to deliver goods next month, the consideration from {p} is executed and the consideration from {q} is executory.', answer: true, reason: 'Consideration that consists in performing an act is executed, and consideration that consists in a promise is executory.', mistake: 'Thought both sides must be of one kind.', why: 'Each side is classified by what it has done so far.' },
  { id: 'cash-sale', text: 'In a cash sale over the counter, the consideration on each side is future consideration.', answer: false, reason: 'In a cash sale the goods and the price move at the same moment, so the consideration is present (executed).', mistake: 'Took present consideration for future consideration.', why: 'Nothing is left to be done on either side.' },
  { id: 'request-then-pay', text: 'If {q} does work at the request of {p} and {p} promises payment a month later, the work can support that promise.', answer: true, reason: 'The work was done at the desire of the promisor before the promise, so it is past consideration within Section 2(d).', mistake: 'Thought the promise must come before the work.', why: 'Section 2(d) covers what the promisee “has done”.' },
];

const TIME_VERDICTS: Record<string, boolean> = { 'past-good': true, 'past-bad': false, 'past-unasked': false, 'future-promise': true, 'present-executed': true, 'executory-past': false, 'one-side-paid': true, 'cash-sale': false, 'request-then-pay': true };

export const tfTimeTemplate: Template<TfQuestion> = bankTf({
  id: 'L03.tf-past-present-future',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: TIME_STATEMENTS,
  key: TIME_VERDICTS,
  hints: ['Section 2(d) has three tenses: has done, does, promises to do.', 'Past consideration still needs the desire of the promisor.'],
  version: 2,
});

export const basicsTemplates: Template[] = [
  mcqFormTemplate,
  mcqGoodConsiderationTemplate,
  tfEssentialsTemplate,
  mcqAdequacyTemplate,
  longAdequacyTemplate,
  mcqTimeTemplate,
  tfTimeTemplate,
] as Template[];
