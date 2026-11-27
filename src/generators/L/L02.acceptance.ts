/**
 * L02 templates on the rules of acceptance (c7): absolute and unqualified acceptance, silence, who may
 * accept, communication, acceptance by performing the conditions of a general offer, and the
 * prescribed manner of acceptance. The case set and the case answer re-classify the printed facts by
 * marker phrases and check each verdict against that classification.
 */
import type { CommonError, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ACT,
  CONCLUSION,
  FACTS,
  PROVISION,
  VARIATION,
  byRules,
  caseMcqTemplate,
  dayText,
  err,
  longTemplate,
  mcqItem,
  mcqOk,
  onDay,
  pickCast,
  pickMonth,
  poss,
  rupees,
  setMeta,
  tf,
  tfItem,
  tfTemplate,
  type Body,
  type Cast,
  type McqCase,
  type TfItem,
} from './L02.shared';

const ASK_ACCEPTED = 'Has the offer been validly accepted?';
const rewardOf = (rng: Rng) => rng.step(2000, 25000, 1000);
const deadline = (rng: Rng) => dayText(onDay(pickMonth(rng), rng.int(5, 25)));

// ---------------------------------------------------------------- mcq: is it a valid acceptance (c7)

const acceptanceCases = [
  (c: Cast, rng: Rng): McqCase => {
    const by = deadline(rng);
    return {
      text: `${c.p} writes to ${c.a}: "I offer you ${c.goods.a} for ${rupees(c.price)}. If I do not hear from you by ${by}, I shall take it that you accept." ${c.a} does not reply. ${ASK_ACCEPTED}`,
      correct: 'No: silence does not amount to acceptance, and the proposer cannot make it so.',
      errors: [
        err(`Yes: by staying silent past ${by}, ${c.a} accepted on the proposer’s terms.`, 'Treated silence as acceptance because the proposer said so.', 'Acceptance must be expressed; a proposer cannot impose on the offeree a duty to reply.', true),
        err('Yes: the offer named a date, so it became binding on that date.', 'Thought a deadline makes an offer accept itself.', 'A date limits how long the offer stays open; it cannot replace the acceptance.'),
        err(`Yes: ${c.a} received the letter and kept it, which shows acceptance.`, 'Thought keeping the letter is acceptance.', 'Receiving and keeping an offer is not an acceptance; the acceptance must be expressed.'),
      ],
      working: 'A proposal becomes a promise only when it is accepted (Section 2(b)), and the acceptance must be expressed (Section 7). Silence is not acceptance.',
      explanation: `${c.a} never accepted. A proposer cannot turn the offeree’s silence into an acceptance.`,
    };
  },
  (c: Cast): McqCase => ({
    text: `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}, saying nothing about delivery charges. ${c.a} replies: "I accept, but delivery must be free at my godown." ${ASK_ACCEPTED}`,
    correct: 'No: the reply adds a new term, so it is a counter-offer, not an acceptance.',
    errors: [
      err(`Yes: ${c.a} used the word "accept", so the offer was accepted.`, 'Went by the word "accept" instead of the terms.', 'Section 7 requires acceptance to be absolute and unqualified; any change of terms makes the reply a counter-offer.', true),
      err('Yes: a term about delivery is too small to matter.', 'Thought small changes of terms are allowed.', 'Even a small new term makes the reply a counter-offer.'),
      err('Yes: the delivery term can be settled later, so the rest of the offer is accepted.', 'Thought part of an offer can be accepted.', 'An acceptance must take the offer as it stands; adding a term rejects it.'),
    ],
    working: 'Section 7: acceptance must be absolute and unqualified. Free delivery is a new term, so the reply is a counter-offer.',
    explanation: 'A reply that adds a term is a counter-offer, which rejects the original offer.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. ${c.c}, a neighbour of ${c.a}, hears of the offer and writes to ${c.p} accepting it. ${ASK_ACCEPTED}`,
    correct: 'No: only the person to whom an offer is made can accept it.',
    errors: [
      err('Yes: anyone who learns of an offer may accept it.', 'Treated a specific offer as a general offer.', `The offer was made to ${c.a} alone, so only ${c.a} can accept it.`, true),
      err(`Yes: ${c.c} accepted in writing, which is a valid manner of acceptance.`, 'Looked only at the manner of acceptance.', 'The manner does not matter when the person has no right to accept.'),
      err(`Yes: ${c.p} cannot refuse an acceptance once it is made in writing.`, 'Thought a written acceptance always binds the proposer.', 'Only the offeree can accept; a written reply from anyone else is at most a fresh offer.'),
    ],
    working: `The offer was a specific offer to ${c.a}. A specific offer can be accepted only by the person to whom it is made.`,
    explanation: `${c.c} was not the offeree, so ${c.c}’s letter is at most a fresh offer to ${c.p}.`,
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. ${c.a} decides to accept and writes a letter of acceptance, but leaves it on the desk and never sends it. ${ASK_ACCEPTED}`,
    correct: 'No: a decision to accept that is never communicated is not an acceptance.',
    errors: [
      err(`Yes: ${c.a} accepted when the letter was written.`, 'Treated a written but unsent letter as communicated.', 'Acceptance must be communicated; a letter never put in the course of transmission does nothing (Section 4).', true),
      err(`Yes: ${c.a}’s intention to accept is enough.`, 'Thought a private decision is acceptance.', 'A mental decision that the proposer never learns of is not an acceptance.'),
      err(`Yes: ${c.p} cannot withdraw the offer once ${c.a} has decided to accept.`, 'Thought the offeree’s private decision binds the proposer.', 'Until the acceptance is put in the course of transmission, the proposer is not bound and may still revoke (Sections 4 and 5).'),
    ],
    working: 'Section 4: acceptance is complete against the proposer only when it is put in the course of transmission. The letter never left the desk.',
    explanation: 'An acceptance that is never communicated has no effect, so there is no contract.',
  }),
  (c: Cast, rng: Rng): McqCase => ({
    text: `${c.firm} announces a reward of ${rupees(rewardOf(rng))} for anyone who returns its missing laptop bag. ${c.a}, who has not heard of the reward, finds the bag and returns it. ${c.a} later learns of the reward and claims it. ${ASK_ACCEPTED}`,
    correct: `No: ${c.a} could not accept an offer that ${c.a} did not know of when doing the act.`,
    errors: [
      err('Yes: performing the conditions of a general offer is acceptance, whether or not the person knew of it.', 'Ignored the need to know of the offer.', 'Acceptance by performance (Section 8) needs the act to be done in response to the offer, which requires knowing of it.', true),
      err(`Yes: ${c.a} accepted when ${c.a} later learned of the reward.`, 'Thought later knowledge completes an earlier act.', 'The act must be done in response to the offer; learning of it afterwards does not turn the act into an acceptance.'),
      err(`Yes: the reward was announced publicly, so ${c.a} is presumed to have known of it.`, 'Presumed knowledge of a public announcement.', `The facts say ${c.a} had not heard of the reward; acceptance needs actual knowledge of the offer.`),
    ],
    working: 'A general offer is accepted by performing its conditions (Section 8), but only by someone who acts knowing of the offer.',
    explanation: `${c.a} did not know of the reward when returning the bag, so the return was not an acceptance.`,
  }),
  (c: Cast, rng: Rng): McqCase => ({
    text: `${c.firm} announces in a newspaper a reward of ${rupees(rewardOf(rng))} for anyone who returns its missing laptop bag. ${c.a} reads the notice, finds the bag and returns it. ${ASK_ACCEPTED}`,
    correct: 'Yes: performing the conditions of a general offer, knowing of it, is acceptance (Section 8).',
    errors: [
      err(`No: ${c.a} never told ${c.firm} of an acceptance before returning the bag.`, 'Expected a separate notice of acceptance.', 'Under Section 8, performing the conditions is the acceptance; no separate notice is needed.', true),
      err('No: a member of the public who was not named in the notice cannot accept it.', 'Treated a general offer as a specific one.', 'A general offer is made to the public at large, so anyone may accept it.'),
      err('No: a reward is only a gift, not a contract.', 'Thought a reward promise is a gift.', 'The reward is a promise made in return for an act; doing the act accepts it.'),
    ],
    working: `${c.a} knew of the general offer and performed its condition, which is acceptance under Section 8.`,
    explanation: `${c.a} accepted the general offer by returning the bag with knowledge of the reward, so ${c.firm} must pay.`,
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)} and asks that any acceptance be sent by registered post. ${c.a} accepts in time by a note delivered by hand. ${c.p} receives the note, says nothing for three weeks, and then claims there is no contract. ${ASK_ACCEPTED}`,
    correct: `Yes: ${c.p} did not insist on the prescribed manner within a reasonable time, so ${c.p} has accepted the acceptance (Section 7).`,
    errors: [
      err('No: an acceptance not made in the prescribed manner is always void.', 'Thought a different manner always defeats the acceptance.', 'Section 7 lets the proposer insist on the prescribed manner within a reasonable time; if the proposer does not, the acceptance stands.', true),
      err(`No: ${c.p} may reject it at any time because it was not sent by registered post.`, 'Thought the proposer may object at any time.', 'The right to insist must be used within a reasonable time after the acceptance is communicated.'),
      err(`No: the note reached ${c.p} too late.`, 'Saw a delay the facts do not show.', 'The note was delivered within the time allowed.'),
    ],
    working: 'Section 7: if the proposer does not insist on the prescribed manner within a reasonable time after the acceptance is communicated, the proposer accepts the acceptance.',
    explanation: `By keeping silent for three weeks, ${c.p} lost the right to insist on registered post, so the acceptance is valid.`,
  }),
];

const judgeAcceptance = byRules<RegExp>([
  [/If I do not hear from you by/, /^No: silence does not amount/],
  [/delivery must be free/, /counter-offer, not an acceptance\.$/],
  [/hears of the offer and writes/, /^No: only the person to whom/],
  [/never sends it/, /never communicated is not an acceptance\.$/],
  [/who has not heard of the reward/, /did not know of when doing the act\.$/],
  [/reads the notice, finds the bag/, /^Yes: performing the conditions of a general offer, knowing of it/],
  [/sent by registered post/, /did not insist on the prescribed manner/],
]);

export const mcqAcceptanceValidTemplate = caseMcqTemplate({
  id: 'L02.mcq-acceptance-valid',
  conceptId: 'c7',
  difficulty: 'medium',
  cases: acceptanceCases,
  hints: ['Acceptance must be absolute, unqualified, communicated and made by the offeree.', 'A general offer is accepted by doing the act, knowing of the offer.'],
  judge: judgeAcceptance,
});

// ---------------------------------------------------------------- tf: rules of acceptance (c7)

const acceptanceItems = [
  (c: Cast) =>
    tf(
      `${c.p} writes to ${c.a}: "If I do not hear from you within a week, I shall take it that you accept." ${c.a}’s silence for a week is an acceptance.`,
      false,
      'Silence does not amount to acceptance, and a proposer cannot impose on the offeree a duty to reply.',
      'Treated silence as acceptance because the proposer said so.',
      'An acceptance must be expressed in some usual and reasonable manner.',
    ),
  (c: Cast) =>
    tf(
      `${c.p} asks for acceptance by registered post, and ${c.a} accepts by a note delivered by hand. If ${c.p} does not insist on registered post within a reasonable time after receiving the note, ${c.p} is bound.`,
      true,
      'Under Section 7, a proposer who does not insist on the prescribed manner within a reasonable time after the acceptance is communicated accepts the acceptance.',
      'Thought any departure from the prescribed manner defeats the acceptance.',
      'The proposer must object in time; otherwise the acceptance stands.',
    ),
  (c: Cast) =>
    tf(
      `A reply accepting ${c.p}’s offer "if the price is cut to ${rupees(c.lower)}" is not an acceptance, because an acceptance must be absolute and unqualified.`,
      true,
      'Section 7 requires acceptance to be absolute and unqualified; a reply that changes the price is a counter-offer.',
      'Read a conditional reply as an acceptance.',
      'Any change of terms turns the reply into a counter-offer.',
    ),
  (c: Cast) =>
    tf(
      `${c.c} overheard ${c.p} offering ${c.goods.a} to ${c.a}. ${c.c} can accept the offer and hold ${c.p} to it.`,
      false,
      `A specific offer can be accepted only by the person to whom it is made, here ${c.a}.`,
      'Treated a specific offer as open to anyone who hears of it.',
      'Only the offeree can accept a specific offer.',
    ),
  (c: Cast) =>
    tf(
      `${c.a} reads ${poss(c.firm)} notice of a reward for returning its lost parcel and then returns the parcel. ${c.a} has accepted the offer without any separate notice of acceptance.`,
      true,
      'Under Section 8, performing the conditions of a proposal is acceptance; a general offer needs no separate notice of acceptance.',
      'Expected a separate notice of acceptance.',
      'Doing the act asked for, knowing of the offer, is itself the acceptance.',
    ),
  (c: Cast) =>
    tf(
      `${c.a} wrote a letter accepting ${c.p}’s offer but never sent it. A contract arose when ${c.a} signed the letter.`,
      false,
      'An acceptance must be communicated; a letter never put in the course of transmission is not an acceptance (Section 4).',
      'Treated a written but unsent letter as communicated.',
      'Until the acceptance leaves the acceptor’s hands, the proposer is not bound.',
    ),
  (c: Cast) =>
    tf(
      `${c.a} can accept ${c.p}’s offer after the time fixed for acceptance has passed, so long as ${c.p} has not sold the goods to anyone else.`,
      false,
      'Under Section 6(2) the offer lapses when the time fixed for acceptance passes; a later reply has nothing to accept and is at most a fresh offer.',
      'Thought an offer stays open until the goods are sold elsewhere.',
      'Once the stated time passes, the offer is gone whatever happens to the goods.',
    ),
  (c: Cast) =>
    tf(
      `Once ${c.p}’s notice revoking the offer reaches ${c.a}, ${c.a} can no longer accept it.`,
      true,
      'An offer can be accepted only while it is open; a notice of revocation that reaches the offeree before acceptance ends it (Sections 5 and 6(1)).',
      'Thought an offer can be accepted after it is revoked.',
      'There must be a live offer for an acceptance to work on.',
    ),
];

const judgeAcceptanceTf = byRules<boolean>([
  [/silence for a week is an acceptance/, false],
  [/does not insist on registered post within a reasonable time/, true],
  [/is not an acceptance, because an acceptance must be absolute and unqualified/, true],
  [/can accept the offer and hold/, false],
  [/without any separate notice of acceptance/, true],
  [/A contract arose when .+ signed the letter/, false],
  [/after the time fixed for acceptance has passed/, false],
  [/can no longer accept it/, true],
]);

export const tfAcceptanceTemplate = tfTemplate({
  id: 'L02.tf-acceptance',
  conceptId: 'c7',
  difficulty: 'medium',
  items: acceptanceItems,
  hints: ['Acceptance must be absolute, unqualified and communicated, by the offeree, while the offer is open.', 'Silence is not acceptance.'],
  judge: judgeAcceptanceTf,
  version: 2,
});

// ---------------------------------------------------------------- case facts shared by the set and the long answer

type CaseKey = 'counter' | 'silence' | 'reward' | 'cross' | 'manner';
type SetCase = Exclude<CaseKey, 'manner'>;
type LongCase = Exclude<CaseKey, 'cross'>;

interface CaseFacts {
  key: CaseKey;
  facts: string;
}

function caseFacts(key: CaseKey, c: Cast, rng: Rng): CaseFacts & { by: string; reward: number } {
  const by = deadline(rng);
  const reward = rewardOf(rng);
  const facts: Record<CaseKey, string> = {
    counter: `${c.p} offers by letter to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. ${c.a} replies offering ${rupees(c.lower)}. ${c.p} refuses. ${c.a} then writes, "I now accept your original price of ${rupees(c.price)}," but ${c.p} has meanwhile sold the goods to ${c.c}.`,
    silence: `${c.p} writes to ${c.a} offering ${c.goods.a} for ${rupees(c.price)} and adds, "If I hear nothing from you by ${by}, I will treat the deal as done." ${c.a} does not reply. After ${by}, ${c.p} sends the goods with a bill, and ${c.a} refuses to take delivery.`,
    reward: `${c.firm} announces a reward of ${rupees(reward)} for information leading to the return of its stolen delivery van. ${c.a}, who has not heard of the reward, tells the police where the van is, and the van is recovered. ${c.a} later reads of the reward and claims it.`,
    cross: `On ${by}, ${c.p} posts a letter offering to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. On the same day ${c.a}, not knowing of ${c.p}’s letter, posts a letter offering to buy the same goods from ${c.p} for ${rupees(c.price)}.`,
    manner: `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)} and asks that any acceptance be sent by registered post. ${c.a} accepts in time by a note delivered by hand. ${c.p} receives the note, says nothing for three weeks, and then claims there is no contract because the acceptance was not sent by registered post.`,
  };
  return { key, facts: facts[key], by, reward };
}

/** Independent classifier of the printed facts. */
const classifyCase = byRules<CaseKey>([
  [/replies offering .+ refuses/, 'counter'],
  [/If I hear nothing from you by/, 'silence'],
  [/who has not heard of the reward/, 'reward'],
  [/not knowing of .+ letter, posts a letter offering to buy/, 'cross'],
  [/asks that any acceptance be sent by registered post/, 'manner'],
]);

// ---------------------------------------------------------------- set: a case in three parts (c7)

const SET_ID = 'L02.set-case-acceptance';
const SET_VERSION = 1;
const SET_CASES: SetCase[] = ['counter', 'silence', 'reward', 'cross'];

interface Part {
  ask: string;
  correct: string;
  errors: CommonError<string>[];
  explain: string;
}

function setParts(k: SetCase, c: Cast, by: string): [Part, Part] {
  switch (k) {
    case 'counter':
      return [
        {
          ask: `What was the legal effect of ${c.a}’s first reply?`,
          correct: `It was a counter-offer that rejected ${c.p}’s offer.`,
          errors: [
            err(`It was an acceptance of ${c.p}’s offer.`, 'Read a reply with new terms as an acceptance.', 'Section 7 requires an absolute and unqualified acceptance; a new price is a counter-offer.', true),
            err(`It was an inquiry that kept ${c.p}’s offer open.`, 'Treated a new price as a mere inquiry.', 'Proposing a lower price is a new offer, not a request for information.'),
            err('It had no effect at all.', 'Thought a refused counter-offer leaves the original offer alive.', 'The counter-offer ended the original offer, whatever happened to it afterwards.'),
          ],
          explain: 'A reply at a different price is a counter-offer, which rejects and ends the original offer.',
        },
        {
          ask: `Is ${c.p} bound to sell the goods to ${c.a} at ${rupees(c.price)}?`,
          correct: `No: the original offer had ended, so ${c.a}’s later letter was only a fresh offer, which ${c.p} never accepted.`,
          errors: [
            err(`Yes: ${c.a} accepted the original price before ${c.p} withdrew it.`, 'Thought the original offer revived.', 'Once rejected by the counter-offer, the original offer could not be accepted later.', true),
            err(`Yes: ${c.p} never sent a notice revoking the original offer.`, 'Thought only a notice of revocation ends an offer.', 'A counter-offer also ends the original offer.'),
            err(`Yes: the sale to ${c.c} was a breach of the original offer.`, 'Thought an offer binds the proposer to keep the goods.', `With no contract, ${c.p} was free to sell to ${c.c}.`),
          ],
          explain: `${c.a}’s later letter needed ${c.p}’s acceptance, which never came, so there is no contract.`,
        },
      ];
    case 'silence':
      return [
        {
          ask: `Did ${c.a}’s silence amount to acceptance?`,
          correct: 'No: silence is not acceptance, and the proposer cannot make it so.',
          errors: [
            err(`Yes: ${c.p} said that silence would be treated as acceptance.`, 'Treated silence as acceptance because the proposer said so.', 'A proposer cannot impose on the offeree a duty to reply.', true),
            err(`Yes: ${c.a} had the letter and did not object before ${by}.`, 'Thought failing to object is acceptance.', 'Acceptance must be expressed; doing nothing is not acceptance.'),
            err('Yes: in dealings between traders, silence counts as acceptance.', 'Thought silence binds in business dealings.', 'The rule that silence is not acceptance applies to business dealings too.'),
          ],
          explain: 'Silence is not acceptance, however the proposer words the offer.',
        },
        {
          ask: `Is ${c.a} bound to take delivery and pay for the goods?`,
          correct: `No: there is no contract, so ${c.a} need not take delivery or pay.`,
          errors: [
            err(`Yes: ${c.a} accepted by silence after ${by}.`, 'Treated silence as acceptance.', 'There was no acceptance, so there is no contract to enforce.', true),
            err(`Yes: ${c.p} has already sent the goods, which completes the contract.`, 'Thought the proposer’s performance binds the offeree.', `Sending the goods cannot make up for the missing acceptance by ${c.a}.`),
            err(`Yes: ${c.a} must pay because the goods came with a bill.`, 'Thought sending a bill creates a debt.', 'A bill for goods that were never bought creates no obligation; there is no contract.'),
          ],
          explain: `With no acceptance there is no contract, so ${c.a} may refuse the goods.`,
        },
      ];
    case 'reward':
      return [
        {
          ask: `What kind of offer did ${c.firm} make?`,
          correct: 'A general offer, made to the public at large.',
          errors: [
            err(`A specific offer, made to ${c.a}.`, 'Thought the offer was made to the person who later claims it.', 'The announcement was made to everyone, not to any one person.', true),
            err('An invitation to offer.', 'Read a reward promise as an invitation.', 'It states a definite promise to pay for a definite act, so it is an offer.'),
            err('Cross offers.', 'Mixed up the kinds of offer.', 'Cross offers are two identical offers that pass each other; here there is only one.'),
          ],
          explain: 'A reward announced to everyone is a general offer.',
        },
        {
          ask: `Can ${c.a} claim the reward?`,
          correct: `No: ${c.a} gave the information without knowing of the offer, so there was no acceptance.`,
          errors: [
            err('Yes: anyone who performs the conditions of a general offer may claim, whether or not that person knew of it.', 'Ignored the need to know of the offer.', 'Acceptance by performance needs the act to be done in response to the offer (Section 8).', true),
            err(`Yes: ${c.a} accepted on reading of the reward later.`, 'Thought later knowledge completes an earlier act.', 'The act was over before the offer was known, so it was not done in response to it.'),
            err(`Yes: the reward was announced publicly, so ${c.a} is presumed to have known of it.`, 'Presumed knowledge of a public announcement.', `The facts say ${c.a} had not heard of the reward; acceptance needs actual knowledge of the offer.`),
          ],
          explain: 'An act done without knowing of the offer is not an acceptance of it.',
        },
      ];
    case 'cross':
      return [
        {
          ask: 'How are the two letters described in law?',
          correct: 'Cross offers.',
          errors: [
            err('An offer and its acceptance.', 'Treated one letter as accepting the other.', 'Each letter was written without knowing of the other, so neither accepts the other.', true),
            err('An offer and a counter-offer.', 'Thought the second letter answers the first.', 'Neither letter responds to the other.'),
            err('A general offer.', 'Mixed up the kinds of offer.', 'Each letter is made to one definite person.'),
          ],
          explain: 'Identical offers that pass each other, each made without knowing of the other, are cross offers.',
        },
        {
          ask: 'Is there a contract?',
          correct: 'No: neither letter accepts the other, so no contract arises until one party accepts.',
          errors: [
            err('Yes: the terms in the two letters match exactly.', 'Thought identical cross offers make a contract.', 'Matching terms are not enough; one offer must be accepted.', true),
            err('Yes: the contract was made when the second letter was received.', 'Treated the receipt of an offer as an acceptance.', 'Receiving an offer only communicates it; it does not accept the other offer.'),
            err('Yes: a contract arose on the day both letters were posted.', 'Thought posting two matching offers makes a contract.', 'Posting an offer only starts its communication; neither letter accepts the other.'),
          ],
          explain: 'Cross offers make no contract until one of them is accepted.',
        },
      ];
  }
}

function variationItem(k: SetCase, c: Cast, by: string, truth: boolean): TfItem {
  switch (k) {
    case 'counter':
      return truth
        ? tf(`If ${c.a}’s first reply had been "I accept your offer", posted on the day the offer arrived, a contract would have been made when that letter was posted.`, true, 'An absolute and unqualified acceptance by post is complete as against the proposer when it is posted (Sections 4 and 7).', 'Thought a posted acceptance binds the proposer only on arrival.', 'Against the proposer, the posting of the acceptance completes it.')
        : tf(`If ${c.p} had not refused the counter-offer, ${c.a}’s later letter accepting ${rupees(c.price)} would by itself have made a contract.`, false, `The counter-offer had already ended the original offer, so the later letter is a fresh offer that needs ${c.p}’s acceptance; the refusal makes no difference.`, 'Thought the original offer stays open until the counter-offer is refused.', 'A counter-offer ends the original offer as soon as it is made.');
    case 'silence':
      return truth
        ? tf(`If ${c.a} had replied before ${by}, "I accept your offer", a contract would have been made.`, true, 'An absolute acceptance, communicated in a usual manner, turns the proposal into a promise; the only defect in the case was the missing acceptance.', 'Thought the offer was defective in itself.', 'The offer was valid; it simply was never accepted.')
        : tf(`If ${c.p}’s letter had said in bold letters "Your silence will be taken as acceptance", ${c.a}’s silence would have bound ${c.a}.`, false, 'However the proposer words it, silence is not acceptance; a proposer cannot impose a duty to reply.', 'Thought clear wording can make silence an acceptance.', 'The rule does not depend on how firmly the proposer states it.');
    case 'reward':
      return truth
        ? tf(`If ${c.a} had read the announcement before telling the police, ${c.a} could claim the reward without first notifying ${c.firm} of an acceptance.`, true, 'Under Section 8, performing the conditions of a proposal, knowing of it, is acceptance; no separate notice is needed.', 'Expected a separate notice of acceptance.', 'Doing the act is the acceptance.')
        : tf(`If ${c.a} had read the announcement before telling the police, ${c.a} would still need to send ${c.firm} a formal letter of acceptance before claiming.`, false, 'Under Section 8, performing the conditions of a proposal is acceptance; a general offer needs no separate notice of acceptance.', 'Expected a separate notice of acceptance.', 'Doing the act, knowing of the offer, is itself the acceptance.');
    case 'cross':
      return truth
        ? tf(`If ${c.a} had received ${c.p}’s letter first and then replied "I accept", a contract would have been made.`, true, `${c.a}’s reply would then be an absolute acceptance of ${c.p}’s offer, communicated by post.`, 'Thought a contract is impossible once letters have crossed.', 'An acceptance of either offer would complete the contract.')
        : tf('If both letters had been delivered on the same day, a contract would have been made at once.', false, 'Cross offers make no contract whatever the dates of delivery; one party must accept the other’s offer.', 'Thought delivery on the same day makes the offers meet.', 'Timing does not turn two offers into an offer and an acceptance.');
  }
}

const SET_RE: Record<SetCase, [RegExp, RegExp]> = {
  counter: [/^It was a counter-offer that rejected/, /^No: the original offer had ended/],
  silence: [/^No: silence is not acceptance/, /^No: there is no contract, so .+ need not take delivery/],
  reward: [/^A general offer, made to the public at large\.$/, /^No: \S+ gave the information without knowing of the offer/],
  cross: [/^Cross offers\.$/, /^No: neither letter accepts the other/],
};

const judgeVariation = byRules<boolean>([
  [/posted on the day the offer arrived, a contract would have been made/, true],
  [/had not refused the counter-offer/, false],
  [/had replied before .+ "I accept your offer", a contract would have been made/, true],
  [/in bold letters/, false],
  [/without first notifying/, true],
  [/would still need to send/, false],
  [/had received .+ letter first and then replied/, true],
  [/delivered on the same day/, false],
]);

export const setCaseAcceptanceTemplate: Template<SetQuestion> = {
  ...setMeta(SET_ID, 'c7', 'complex', 6, SET_VERSION),
  kind: 'set',
  generate(rng, ctx): Body<SetQuestion> {
    const c = pickCast(rng);
    const k = rng.pick(SET_CASES);
    const f = caseFacts(k, c, rng);
    const [one, two] = setParts(k, c, f.by);
    const s = (n: number) => ({ setId: SET_ID, version: SET_VERSION, seed: ctx.seed, n, conceptId: 'c7', difficulty: 'complex' as const, marks: 2 });
    const variation = variationItem(k, c, f.by, rng.bool());
    const items: (McqQuestion | TfQuestion)[] = [
      mcqItem(rng, s(1), `(a) ${one.ask}`, one.correct, one.errors, one.explain),
      mcqItem(rng, s(2), `(b) ${two.ask}`, two.correct, two.errors, two.explain),
      tfItem(s(3), { ...variation, statement: `(c) ${variation.statement}` }),
    ];
    return {
      prompt: { text: `Read the facts and answer all three parts.\n\n${f.facts}` },
      conventions: [ACT],
      hints: ['Ask first what each communication is in law: an offer, an acceptance or neither.', 'Then ask whether an offer was still open when the acceptance was made.'],
      working: [
        { title: 'Part (a)', text: one.explain },
        { title: 'Part (b)', text: two.explain },
        { title: 'Part (c)', text: variation.reason },
      ],
      explanation: `${one.explain} ${two.explain}`,
      items,
    };
  },
  verify(q) {
    const k = classifyCase(q.prompt.text);
    if (k === undefined || k === 'manner' || q.items.length !== 3) return false;
    const [a, b, v] = q.items;
    const [reA, reB] = SET_RE[k];
    return (
      a?.kind === 'mcq' &&
      mcqOk(a, reA) &&
      b?.kind === 'mcq' &&
      mcqOk(b, reB) &&
      v?.kind === 'tf' &&
      judgeVariation(v.prompt.text) === v.answer &&
      v.errors.every((e) => e.value !== v.answer) &&
      q.items.reduce((sum, item) => sum + item.marks, 0) === q.marks
    );
  },
};

// ---------------------------------------------------------------- long: a case answer with a variation limb (c7)

const LONG_CASES: LongCase[] = ['counter', 'silence', 'reward', 'manner'];

interface CaseAnswer {
  ask: string;
  provision: string;
  facts: string;
  conclusion: string;
  variation: string;
  variationConclusion: string;
}

function caseAnswer(k: LongCase, c: Cast, by: string): CaseAnswer {
  switch (k) {
    case 'counter':
      return {
        ask: `${c.a} claims that a contract was made at ${rupees(c.price)}. Advise ${c.p}. What would be your answer if ${c.a}’s first reply had been "I accept your offer", without any change of terms?`,
        provision: 'Under Section 7, acceptance must be absolute and unqualified to turn a proposal into a promise. A reply that changes the terms is a counter-offer: it rejects the original offer, which then comes to an end, and it is itself a new offer.',
        facts: `${c.a}’s reply at ${rupees(c.lower)} changed the price, so it was a counter-offer that rejected ${c.p}’s offer. When ${c.p} refused it, nothing remained open; ${c.a}’s later letter at ${rupees(c.price)} was only a fresh offer, which ${c.p} never accepted.`,
        conclusion: `There is no contract; ${c.p} is not bound to sell to ${c.a}.`,
        variation: `An unqualified "I accept your offer" is an absolute acceptance under Section 7, and once posted it is complete as against ${c.p} (Section 4).`,
        variationConclusion: `A contract would have been made at ${rupees(c.price)}, binding ${c.p} to sell to ${c.a}.`,
      };
    case 'silence':
      return {
        ask: `Is ${c.a} bound to take and pay for the goods? What would be your answer if ${c.a} had written back before ${by}, "I accept your offer"?`,
        provision: 'Under Section 2(b), a proposal becomes a promise only when it is accepted, and under Section 7 the acceptance must be expressed in some usual and reasonable manner. Silence is not acceptance, and a proposer cannot impose on the offeree a duty to reply.',
        facts: `${c.a} never replied. ${c.p}’s statement that silence would be treated as acceptance cannot bind ${c.a}, so no acceptance was made, and sending the goods did not create a contract.`,
        conclusion: `There is no contract; ${c.a} need not take delivery or pay.`,
        variation: `A written "I accept your offer", sent before ${by}, is an absolute acceptance communicated in a usual manner (Sections 4 and 7).`,
        variationConclusion: `A contract would have been made, and ${c.a} would be bound to take and pay for the goods.`,
      };
    case 'reward':
      return {
        ask: `Can ${c.a} claim the reward? What would be your answer if ${c.a} had read the announcement before telling the police?`,
        provision: 'A general offer is made to the public at large. Under Section 8, performing the conditions of a proposal is an acceptance of it, but an act can accept an offer only if it is done with knowledge of the offer.',
        facts: `${c.a} gave the information without knowing of ${poss(c.firm)} offer, so the act was not done in response to it. Learning of the reward afterwards cannot turn the earlier act into an acceptance.`,
        conclusion: `There is no contract, and ${c.a} cannot claim the reward.`,
        variation: `Knowing of the announcement, ${c.a}’s act of giving the information would be a performance of the conditions of the general offer, which is acceptance under Section 8; no separate notice of acceptance is needed.`,
        variationConclusion: `${c.a} could then claim the reward.`,
      };
    case 'manner':
      return {
        ask: `Is ${c.p} bound? What would be your answer if ${c.p} had told ${c.a}, on the day the note arrived, that only an acceptance by registered post would do?`,
        provision: 'Under Section 7, if a proposal prescribes a manner of acceptance and the acceptance is not made in that manner, the proposer may, within a reasonable time after the acceptance is communicated, insist that the proposal be accepted in the prescribed manner and not otherwise; if the proposer fails to do so, the proposer accepts the acceptance.',
        facts: `${c.a}’s note did not follow the prescribed manner, but ${c.p} received it and said nothing for three weeks, which is more than a reasonable time in which to object.`,
        conclusion: `${c.p} has accepted the acceptance, so there is a contract and ${c.p} is bound.`,
        variation: `By objecting on the day the note arrived, ${c.p} would have insisted on the prescribed manner within a reasonable time, as Section 7 allows.`,
        variationConclusion: `The hand-delivered note would not be an acceptance, and there would be no contract unless ${c.a} accepted by registered post while the offer was still open.`,
      };
  }
}

/** For each case: the conclusion and the variation conclusion a sound answer reaches. */
const LONG_RE: Record<LongCase, [RegExp, RegExp]> = {
  counter: [/^Conclusion: There is no contract; \S+ is not bound/, /^Variation conclusion: A contract would have been made/],
  silence: [/^Conclusion: There is no contract; \S+ need not take delivery/, /^Variation conclusion: A contract would have been made, and \S+ would be bound/],
  reward: [/^Conclusion: There is no contract, and \S+ cannot claim the reward\.$/, /^Variation conclusion: \S+ could then claim the reward\.$/],
  manner: [/^Conclusion: \S+ has accepted the acceptance, so there is a contract/, /^Variation conclusion: The hand-delivered note would not be an acceptance/],
};

const PROVISION_RE: Record<LongCase, RegExp> = {
  counter: /^Provision: Under Section 7, acceptance must be absolute and unqualified/,
  silence: /^Provision: Under Section 2\(b\).*Silence is not acceptance/,
  reward: /^Provision: A general offer .*Section 8/,
  manner: /^Provision: Under Section 7, if a proposal prescribes a manner of acceptance/,
};

export const longCaseAcceptanceTemplate = longTemplate({
  id: 'L02.long-case-acceptance',
  conceptId: 'c7',
  difficulty: 'complex',
  marks: 7,
  version: 2,
  build: (c, rng) => {
    const k = rng.pick(LONG_CASES);
    const f = caseFacts(k, c, rng);
    const ans = caseAnswer(k, c, f.by);
    return {
      prompt: `${f.facts}\n\n${ans.ask}`,
      hints: ['Name the rule of acceptance the facts turn on, with its section.', 'Apply it to the facts, conclude, then do the same for the changed facts.'],
      working: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.',
      explanation: `${ans.conclusion} On the changed facts: ${ans.variationConclusion}`,
      steps: [
        { text: `${PROVISION} ${ans.provision}`, marks: 2 },
        { text: `${FACTS} ${ans.facts}`, marks: 2 },
        { text: `${CONCLUSION} ${ans.conclusion}`, marks: 1 },
        { text: `${VARIATION} ${ans.variation}`, marks: 1 },
        { text: `Variation conclusion: ${ans.variationConclusion}`, marks: 1 },
      ],
    };
  },
  check: (prompt) => {
    const k = classifyCase(prompt);
    if (k === undefined || k === 'cross') return undefined;
    const [conclusion, variation] = LONG_RE[k];
    return [PROVISION_RE[k], /^Facts applied: /, conclusion, /^Variation: /, variation];
  },
});

export const acceptanceTemplates: Template[] = [
  mcqAcceptanceValidTemplate,
  tfAcceptanceTemplate,
  setCaseAcceptanceTemplate,
  longCaseAcceptanceTemplate,
] as Template[];
