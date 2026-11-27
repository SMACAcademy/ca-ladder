/**
 * L02 templates on offer and invitation to offer (c4) and the kinds of offer (c5). A scene is
 * classified again by `verify` from marker phrases in the printed text.
 */
import type { CommonError, McqQuestion, SetQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ACT,
  byRules,
  caseMcqTemplate,
  err,
  mcqItem,
  mcqOk,
  pickCast,
  poss,
  rupees,
  setMeta,
  tf,
  tfTemplate,
  type Body,
  type Cast,
  type McqCase,
} from './L02.shared';

// ---------------------------------------------------------------- scenes: offer, invitation or statement of price (c4)

const OFFER = 'An offer (a proposal)';
const INVITATION = 'An invitation to offer';
const PRICE = 'A mere statement of price, not an offer';
const ACCEPTANCE = 'An acceptance';
const COUNTER = 'A counter-offer';

type SceneClass = 'offer' | 'invitation' | 'price';

interface Scene {
  text: string;
  /** What the question asks about: 'the display'. */
  subject: string;
  cls: SceneClass;
  /** Why the key slip is wrong, in the words of this scene. */
  why: string;
}

const reward = (rng: Rng) => rng.step(2000, 20000, 1000);

const SCENES: ((c: Cast, rng: Rng) => Scene)[] = [
  (c) => ({
    text: `${c.firm} displays ${c.goods.a} in its shop window with a price tag of ${rupees(c.price)}.`,
    subject: 'the display',
    cls: 'invitation',
    why: 'Goods displayed with a price invite customers to make offers; the shop may still accept or refuse.',
  }),
  (c) => ({
    text: `${c.firm} sends ${c.a} its new catalogue, listing its goods with their prices.`,
    subject: 'the catalogue',
    cls: 'invitation',
    why: 'A catalogue invites customers to place orders; each order is the offer, which the seller may accept or refuse.',
  }),
  (c) => ({
    text: `${c.firm} advertises in a newspaper inviting tenders for the supply of ${c.goods.a}.`,
    subject: 'the advertisement',
    cls: 'invitation',
    why: 'An advertisement inviting tenders asks suppliers to make offers; each tender is an offer that the firm may accept or reject.',
  }),
  (c) => ({
    text: `At an auction held by ${c.firm}, the auctioneer puts up ${c.goods.a} and asks those present for bids.`,
    subject: 'the auctioneer’s call for bids',
    cls: 'invitation',
    why: 'Calling for bids invites offers; each bid is an offer, which the auctioneer may accept or refuse.',
  }),
  (c) => ({
    text: `${c.p} writes to ${c.a}: "I will sell you ${c.goods.a} for ${rupees(c.price)}. Let me know by Friday if you accept."`,
    subject: 'the letter',
    cls: 'offer',
    why: 'The letter states definite terms and seeks the other person’s assent, which is a proposal under Section 2(a).',
  }),
  (c, rng) => ({
    text: `${c.p} announces in a local newspaper a reward of ${rupees(reward(rng))} for anyone who finds and returns a lost pet dog.`,
    subject: 'the announcement',
    cls: 'offer',
    why: 'A promise to pay anyone who does a stated act is a general offer, accepted by doing the act (Section 8).',
  }),
  (c) => ({
    text: `In reply to a newspaper advertisement inviting tenders, ${c.firm} submits a sealed tender to supply ${c.goods.a} for ${rupees(c.price)}.`,
    subject: 'the tender',
    cls: 'offer',
    why: 'The advertisement was only an invitation; the tender states definite terms and is the offer.',
  }),
  (c) => ({
    text: `At an auction, ${c.a} calls out a bid of ${rupees(c.price)} for ${c.goods.a}.`,
    subject: 'the bid',
    cls: 'offer',
    why: 'The call for bids was only an invitation; each bid is an offer, which the auctioneer may accept.',
  }),
  (c) => ({
    text: `${c.a} sends ${c.p} a text message: "Will you sell me your ${c.goods.the}? Tell me your lowest price." ${c.p} replies: "Lowest price ${rupees(c.price)}."`,
    subject: `${c.p}’s reply`,
    cls: 'price',
    why: 'Answering a question about the price only gives information; it does not show a willingness to sell on those terms.',
  }),
];

const NO_EARLIER = [
  err(ACCEPTANCE, 'Saw an acceptance where there is nothing to accept.', 'No offer had been made before, so this statement or act cannot accept one.'),
  err(COUNTER, 'Saw a counter-offer where no earlier offer exists.', 'A counter-offer answers an offer with new terms; here there is no earlier offer to answer.'),
];

function sceneAnswer(s: Scene): { correct: string; errors: CommonError<string>[] } {
  switch (s.cls) {
    case 'offer':
      return { correct: OFFER, errors: [err(INVITATION, 'Read a definite proposal as an invitation.', s.why, true), ...NO_EARLIER] };
    case 'invitation':
      return { correct: INVITATION, errors: [err(OFFER, 'Took an invitation for an offer.', s.why, true), ...NO_EARLIER] };
    case 'price':
      return { correct: PRICE, errors: [err(OFFER, 'Treated a quoted lowest price as an offer to sell.', s.why, true), ...NO_EARLIER] };
  }
}

const sceneQuestion = (s: Scene) => `${s.text} What is ${s.subject} in law?`;

const sceneCase = (s: Scene): McqCase => {
  const { correct, errors } = sceneAnswer(s);
  return {
    text: sceneQuestion(s),
    correct,
    errors,
    working: s.why,
    explanation: `${correct}. ${s.why}`,
  };
};

/** Independent classifier: marker phrases decide the class of a printed scene. */
const classifyScene = byRules<SceneClass>([
  [/submits a sealed tender/, 'offer'],
  [/calls out a bid/, 'offer'],
  [/Let me know by Friday/, 'offer'],
  [/announces in a local newspaper a reward/, 'offer'],
  [/shop window with a price tag/, 'invitation'],
  [/new catalogue/, 'invitation'],
  [/advertises in a newspaper inviting tenders/, 'invitation'],
  [/asks those present for bids/, 'invitation'],
  [/Lowest price/, 'price'],
]);

const CLASS_RE: Record<SceneClass, RegExp> = {
  offer: /^An offer \(a proposal\)$/,
  invitation: /^An invitation to offer$/,
  price: /^A mere statement of price/,
};

const judgeScene = (text: string): RegExp | undefined => {
  const cls = classifyScene(text);
  return cls === undefined ? undefined : CLASS_RE[cls];
};

export const mcqOfferOrInvitationTemplate = caseMcqTemplate({
  id: 'L02.mcq-offer-or-invitation',
  conceptId: 'c4',
  difficulty: 'easy',
  cases: SCENES.map((s) => (c: Cast, rng: Rng) => sceneCase(s(c, rng))),
  hints: ['An offer shows a willingness to be bound on definite terms as soon as the other person accepts.', 'Displays, catalogues, calls for tenders and calls for bids only invite offers.'],
  judge: judgeScene,
});

// ---------------------------------------------------------------- set: four scenes (c4)

const SET_ID = 'L02.set-offer-or-not';
const SET_VERSION = 1;

export const setOfferOrNotTemplate: Template<SetQuestion> = {
  ...setMeta(SET_ID, 'c4', 'medium', 4, SET_VERSION),
  kind: 'set',
  generate(rng, ctx): Body<SetQuestion> {
    const picks = rng.shuffle(SCENES).slice(0, 4);
    const scenes = picks.map((s) => s(pickCast(rng), rng));
    const items = scenes.map((s, i) => {
      const { correct, errors } = sceneAnswer(s);
      return mcqItem(
        rng,
        { setId: SET_ID, version: SET_VERSION, seed: ctx.seed, n: i + 1, conceptId: 'c4', difficulty: 'medium', marks: 1 },
        `(${String.fromCharCode(97 + i)}) ${sceneQuestion(s)}`,
        correct,
        errors,
        `${correct}. ${s.why}`,
      );
    });
    return {
      prompt: { text: 'Each part describes a statement or an act. Say what it is in law: an offer, an invitation to offer, or something else.' },
      conventions: [ACT],
      hints: [
        'Ask whether the person shows a willingness to be bound as soon as the other side says yes.',
        'Displays, catalogues, calls for tenders and calls for bids only invite offers; the tender or bid itself is the offer.',
      ],
      working: scenes.map((s, i) => ({ title: `Part (${String.fromCharCode(97 + i)})`, text: s.why })),
      explanation: 'An offer states definite terms and seeks assent; an invitation only asks others to make offers, and a statement of the lowest price only gives information.',
      items,
    };
  },
  verify(q) {
    return (
      q.items.length === 4 &&
      q.items.every((item) => item.kind === 'mcq' && mcqOk(item as McqQuestion, judgeScene(item.prompt.text))) &&
      q.items.reduce((sum, item) => sum + item.marks, 0) === q.marks
    );
  },
};

// ---------------------------------------------------------------- tf: offer and invitation (c4)

const offerItems = [
  (c: Cast) =>
    tf(
      `${c.firm} displays ${c.goods.a} in its window with a price tag of ${rupees(c.price)}. The display is an offer, so ${c.firm} must sell to any customer who tenders that price.`,
      false,
      'Goods displayed with a price are an invitation to offer; the customer makes the offer, which the shop may accept or refuse.',
      'Took a display of goods for an offer.',
      'A price tag invites offers; it does not bind the shop to sell to everyone.',
    ),
  (c: Cast) =>
    tf(
      `When ${c.firm} advertises inviting tenders for the supply of ${c.goods.a}, each tender it receives is an offer, which ${c.firm} is free to accept or reject.`,
      true,
      'The advertisement is only an invitation to offer; each tender is an offer, and the firm may accept any one or none.',
      'Thought the advertisement itself is the offer.',
      'Inviting tenders asks suppliers to make offers; the firm has not offered anything.',
    ),
  (c: Cast) =>
    tf(
      `A catalogue sent by ${c.firm} to ${c.a}, listing its goods and their prices, is an invitation to offer, not an offer.`,
      true,
      'A catalogue invites customers to order; an order placed from it is the offer, which the seller may accept.',
      'Took a price list for an offer.',
      'A seller with limited stock cannot be bound to every reader of its catalogue.',
    ),
  (c: Cast) =>
    tf(
      `${c.a} asks ${c.p} for the lowest price of ${c.p}’s ${c.goods.the}, and ${c.p} replies, "Lowest price ${rupees(c.price)}." This reply is an offer, which ${c.a} can accept to make a binding contract.`,
      false,
      'A reply stating the lowest price only gives information in answer to a question; it is not an offer to sell, so there is nothing to accept.',
      'Treated a quoted price as an offer.',
      'Stating a price shows no willingness to be bound to sell at it.',
    ),
  (c: Cast) =>
    tf(
      `${c.p} tells ${c.a}, "I may sell my ${c.goods.the} if a good price comes along." This is not an offer.`,
      true,
      'An offer must show a willingness to be bound on definite terms once accepted; a vague statement of a possible sale does not.',
      'Took a statement of a possible sale for an offer.',
      'Nothing definite is proposed, so there is nothing that could be accepted.',
    ),
  (c: Cast) =>
    tf(
      `At an auction held by ${c.firm}, the auctioneer’s call for bids is an offer, and the highest bidder accepts it by bidding.`,
      false,
      'The call for bids is an invitation to offer; each bid is an offer, which the auctioneer may accept or refuse.',
      'Reversed the roles of the auctioneer and the bidder.',
      'Bidders make the offers; the auctioneer decides whether to accept one.',
    ),
];

const judgeOfferTf = byRules<boolean>([
  [/The display is an offer/, false],
  [/each tender it receives is an offer/, true],
  [/is an invitation to offer, not an offer/, true],
  [/This reply is an offer/, false],
  [/if a good price comes along/, true],
  [/call for bids is an offer/, false],
]);

export const tfOfferInvitationTemplate = tfTemplate({
  id: 'L02.tf-offer-invitation',
  conceptId: 'c4',
  difficulty: 'easy',
  items: offerItems,
  hints: ['Ask who is showing a willingness to be bound on definite terms.', 'Displays, catalogues and calls for tenders or bids only invite offers.'],
  judge: judgeOfferTf,
});

// ---------------------------------------------------------------- mcq: kind of offer (c5)

const GENERAL = 'A general offer';
const SPECIFIC = 'A specific offer';
const CROSS = 'Cross offers';
const STANDING = 'A standing (continuing) offer';
const KIND_ACCEPT = 'An acceptance';

const kindCases = [
  (c: Cast, rng: Rng): McqCase => ({
    text: `${c.firm} announces in newspapers that it will pay ${rupees(reward(rng))} to anyone who gives information leading to the recovery of its stolen delivery van. What kind of offer is this?`,
    correct: GENERAL,
    errors: [
      err(SPECIFIC, 'Thought a reward is offered only to whoever claims it.', 'The offer is made to the public at large; anyone who performs the condition can accept it.', true),
      err(STANDING, 'Mixed up a general offer with a standing offer.', 'A standing offer is open for a series of orders over a period; this is one offer to the public.'),
      err(CROSS, 'Mixed up the kinds of offer.', 'Cross offers are two identical offers that pass each other; here there is only one offer.'),
    ],
    working: 'The offer is made to the world at large, so it is a general offer; anyone who performs the condition accepts it (Section 8).',
    explanation: 'An offer made to the public at large is a general offer.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} writes only to ${c.a}, offering to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. What kind of offer is this?`,
    correct: SPECIFIC,
    errors: [
      err(GENERAL, 'Thought any written offer is open to all.', `An offer made to a definite person can be accepted only by that person, here ${c.a}.`, true),
      err(STANDING, 'Mixed up the kinds of offer.', 'A standing offer covers a series of orders over a period; this is a single sale.'),
      err(COUNTER, 'Saw a counter-offer where nothing was offered first.', 'A counter-offer answers an earlier offer; this letter is the first offer.'),
    ],
    working: `The offer is made to one definite person, ${c.a}, so it is a specific offer.`,
    explanation: 'An offer made to a definite person is a specific offer, and only that person can accept it.',
  }),
  (c: Cast): McqCase => ({
    text: `On the same day, ${c.p} posts a letter offering to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}, and ${c.a}, not knowing of it, posts a letter offering to buy the same goods from ${c.p} for the same price. The letters cross in the post. How are the two letters described in law?`,
    correct: CROSS,
    errors: [
      err(KIND_ACCEPT, 'Treated one letter as accepting the other.', 'Each was sent without knowledge of the other, so neither is an acceptance; there is no contract until one party accepts.', true),
      err(COUNTER, 'Thought the second letter answers the first.', 'Neither letter responds to the other, so neither is a counter-offer.'),
      err(GENERAL, 'Mixed up the kinds of offer.', 'Each letter is made to one definite person.'),
    ],
    working: 'Two identical offers made in ignorance of each other are cross offers. Neither accepts the other.',
    explanation: 'The letters are cross offers, and no contract arises until one of them is accepted.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.p} offers to sell ${c.goods.a} to ${c.a} for ${rupees(c.price)}. ${c.a} replies: "I accept, provided you reduce the price to ${rupees(c.lower)}." How is ${c.a}’s reply described in law?`,
    correct: COUNTER,
    errors: [
      err(KIND_ACCEPT, 'Read a conditional reply as an acceptance.', 'Section 7 requires acceptance to be absolute and unqualified; a change of terms is a counter-offer that rejects the original offer.', true),
      err(CROSS, 'Thought the two offers crossed.', `${c.a} replied knowing of the offer, so this is not a case of cross offers.`),
      err(STANDING, 'Mixed up the kinds of offer.', 'A standing offer covers a series of orders; this is a one-off reply with new terms.'),
    ],
    working: 'The reply changes the price, so it is not an absolute acceptance (Section 7); it rejects the offer and makes a new one.',
    explanation: 'A reply that changes the terms is a counter-offer, which ends the original offer.',
  }),
  (c: Cast): McqCase => ({
    text: `${c.firm} offers, by a tender, to supply rice to ${c.a}’s hostel as and when ordered during the next twelve months, at a fixed rate per kg. What kind of offer is this?`,
    correct: STANDING,
    errors: [
      err(KIND_ACCEPT, 'Took the tender for an acceptance.', 'The tender is the offer; each order the hostel places is an acceptance of it.', true),
      err(GENERAL, 'Thought a tender is open to everyone.', 'The tender is made to the hostel only.'),
      err(COUNTER, 'Saw a counter-offer where nothing was offered first.', 'The tender is itself the first offer.'),
    ],
    working: 'An offer to supply as and when ordered over a period stays open; each order accepts it for that quantity.',
    explanation: 'A tender to supply goods as and when ordered is a standing (continuing) offer; each order is a separate acceptance.',
  }),
];

const judgeKind = byRules<RegExp>([
  [/to anyone who gives information/, /^A general offer$/],
  [/writes only to/, /^A specific offer$/],
  [/cross in the post/, /^Cross offers$/],
  [/provided you reduce the price/, /^A counter-offer$/],
  [/as and when ordered/, /^A standing/],
]);

export const mcqKindOfOfferTemplate = caseMcqTemplate({
  id: 'L02.mcq-kind-of-offer',
  conceptId: 'c5',
  difficulty: 'medium',
  cases: kindCases,
  hints: ['Ask to whom the offer is made: one person or the public.', 'A reply that changes the terms is not an acceptance.'],
  judge: judgeKind,
});

// ---------------------------------------------------------------- tf: kinds of offer (c5)

const kindItems = [
  (c: Cast) =>
    tf(
      `${c.p} and ${c.a} post identical offers to each other on the same day, each unaware of the other’s letter. A contract arises as soon as both letters are received.`,
      false,
      'Cross offers do not make a contract, because neither letter accepts the other; one party must still accept.',
      'Thought matching cross offers make a contract.',
      'A contract needs an acceptance of an offer; two offers alone are not enough.',
    ),
  (c: Cast) =>
    tf(
      `${c.a} replies to ${c.p}’s offer to sell ${c.goods.a} for ${rupees(c.price)} with "I will buy at ${rupees(c.lower)}." This counter-offer ends ${c.p}’s original offer.`,
      true,
      'A counter-offer rejects the original offer, which then comes to an end; the reply is a new offer.',
      'Thought the original offer stays open after a counter-offer.',
      'Proposing new terms is a rejection of the old ones.',
    ),
  (c: Cast) =>
    tf(
      `After ${c.p} rejects ${c.a}’s counter-offer of ${rupees(c.lower)}, ${c.a} can still accept ${c.p}’s original offer of ${rupees(c.price)} and hold ${c.p} to it.`,
      false,
      `The counter-offer rejected the original offer, which no longer exists to be accepted; ${c.a} can only make a fresh offer.`,
      'Thought a rejected counter-offer revives the original offer.',
      'Once an offer is rejected by a counter-offer, it cannot be accepted later.',
    ),
  (c: Cast) =>
    tf(
      `A general offer, such as ${poss(c.firm)} public announcement of a reward for returning a lost parcel, can be accepted by anyone who performs its conditions with knowledge of the offer.`,
      true,
      'A general offer is made to the public at large; under Section 8 anyone who performs its conditions, knowing of the offer, accepts it.',
      'Thought only a named person can accept an offer.',
      'An offer to the world can be accepted by anyone who does what it asks.',
    ),
  (c: Cast) =>
    tf(
      `A specific offer made by ${c.p} to ${c.a} can be accepted by ${c.c}, who learned of it from ${c.a}.`,
      false,
      `A specific offer can be accepted only by the person to whom it is made, here ${c.a}.`,
      'Treated a specific offer as open to anyone who hears of it.',
      'Only the offeree of a specific offer can accept it.',
    ),
  (c: Cast) =>
    tf(
      `${poss(c.firm)} tender to supply goods to ${c.a} "as and when required" over a year is a standing offer, and each order placed under it is a separate acceptance.`,
      true,
      'A tender to supply as and when required is a standing (continuing) offer; each order accepts it for the quantity ordered.',
      'Thought accepting the tender binds the buyer to order the whole quantity.',
      'Each order is a separate acceptance, so a contract arises only when an order is placed.',
    ),
];

const judgeKindTf = byRules<boolean>([
  [/A contract arises as soon as both letters are received/, false],
  [/This counter-offer ends/, true],
  [/can still accept .+ original offer/, false],
  [/can be accepted by anyone who performs its conditions/, true],
  [/who learned of it from/, false],
  [/is a standing offer/, true],
]);

export const tfKindsOfOfferTemplate = tfTemplate({
  id: 'L02.tf-kinds-of-offer',
  conceptId: 'c5',
  difficulty: 'medium',
  items: kindItems,
  hints: ['A counter-offer rejects the original offer.', 'Ask to whom the offer was made: one person, or the public at large.'],
  judge: judgeKindTf,
  version: 2,
});

export const offerTemplates: Template[] = [
  mcqOfferOrInvitationTemplate,
  setOfferOrNotTemplate,
  tfOfferInvitationTemplate,
  mcqKindOfOfferTemplate,
  tfKindsOfOfferTemplate,
] as Template[];
