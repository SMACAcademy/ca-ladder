/**
 * L11 terms the Act defines (c8): the forms of delivery (Section 2(2)), documents of title (Section 2(4)),
 * property (Section 2(11)), mercantile agent (Section 2(9)), insolvent (Section 2(8)), deliverable state
 * (Section 2(3)), quality (Section 2(12)) and the date the Act came into force.
 */
import type { Template } from '../api';
import { bankMcq, bankTf, err, type McqScenario, type TfEntry } from './L11.shared';

export const DELIVERY = {
  actual: 'Actual delivery: the goods themselves are handed over',
  constructive: 'Constructive delivery: the person holding the goods acknowledges holding them for the buyer',
  symbolic: 'Symbolic delivery: something that stands for the goods is handed over',
  none: 'No delivery: possession has not passed',
} as const;

const D = DELIVERY;

export const DELIVERY_SCENARIOS: McqScenario[] = [
  {
    id: 'actual',
    text: '{s} brought the {art} sold to {b} to the premises of {b} and handed it over to {b}.',
    answer: D.actual,
    wrong: [
      err(D.symbolic, 'Took a physical handing over for a token.', 'The {art} itself reached {b}; nothing stood in for it.', true),
      err(D.constructive, 'Looked for a third person holding the goods.', 'No third person held the {art} here.'),
      err(D.none, 'Looked for payment as well.', 'Possession of the {art} has passed to {b}.'),
    ],
    rule: 'Actual delivery takes place when the physical possession of the goods is transferred to the buyer, or to a person authorised to hold them for the buyer.',
  },
  {
    id: 'constructive',
    text: 'The {art} sold by {s} to {b} was lying with {p}, a warehouse keeper. At the request of {s}, {p} told {b} that the {art} was now held for {b}. The {art} did not move.',
    answer: D.constructive,
    wrong: [
      err(D.none, 'Thought goods must move for delivery to happen.', 'The custody stays put, but {p} now holds the {art} for {b}.', true),
      err(D.actual, 'Took the acknowledgement for a handing over.', 'The {art} was not handed to {b}.'),
      err(D.symbolic, 'Looked for a token.', 'Nothing was handed over in place of the {art}.'),
    ],
    rule: 'Constructive delivery takes place when a person holding goods of the seller acknowledges to the buyer that the goods are held on the buyer’s behalf, with no change in actual custody.',
  },
  {
    id: 'keys',
    text: '{s} sold {b} {n} {units} of {g} lying in a locked godown of {s}, and handed the keys of the godown to {b}.',
    answer: D.symbolic,
    wrong: [
      err(D.actual, 'Took the keys for the goods.', 'The {g} did not move; the keys only stand for it.', true),
      err(D.constructive, 'Looked for a third person holding the goods.', 'No third person acknowledged anything.'),
      err(D.none, 'Thought goods must move for delivery to happen.', 'Handing over the means of getting the {g} is a delivery.'),
    ],
    rule: 'Symbolic delivery takes place when something is handed over in token of a transfer of something else, such as the keys of a warehouse holding the goods.',
  },
  {
    id: 'receipt',
    text: 'While {n} {units} of {g} were in transit by rail, {s} endorsed the railway receipt for them and handed it to {b}, the buyer.',
    answer: D.symbolic,
    wrong: [
      err(D.none, 'Thought goods in transit cannot be delivered.', 'Handing over a document of title gives {b} the means of getting the {g}.', true),
      err(D.actual, 'Took the document for the goods.', 'The {g} is still in transit.'),
      err(D.constructive, 'Looked for an acknowledgement.', 'The railway has acknowledged nothing to {b}.'),
    ],
    rule: 'Goods in transit may be delivered symbolically by handing over a document of title, such as a railway receipt or bill of lading.',
  },
];

export const DELIVERY_KEY: Record<string, string> = {
  actual: D.actual,
  constructive: D.constructive,
  keys: D.symbolic,
  receipt: D.symbolic,
};

export const mcqDeliveryTemplate = bankMcq({
  id: 'L11.mcq-delivery',
  conceptId: 'c8',
  difficulty: 'easy',
  ask: 'Which form of delivery, if any, is this?',
  scenarios: DELIVERY_SCENARIOS,
  key: DELIVERY_KEY,
  hints: ['Ask what was handed over: the goods, something that stands for them, or only an acknowledgement by the person holding them.'],
});

export const TERMS_TF: TfEntry[] = [
  {
    id: 'delivery-t',
    text: 'Delivery under the Act means the voluntary transfer of possession from one person to another.',
    answer: true,
    reason: 'That is the definition in Section 2(2).',
    mistake: 'Took delivery to mean a transfer of ownership.',
    why: 'Delivery concerns possession; ownership is a separate question.',
  },
  {
    id: 'receipt-t',
    text: 'A railway receipt held by {b} is a document of title to goods.',
    answer: true,
    reason: 'Section 2(4) names a railway receipt among the documents of title to goods.',
    mistake: 'Took a railway receipt for a mere acknowledgement.',
    why: 'It lets its holder transfer or receive the goods it covers.',
  },
  {
    id: 'share-f',
    text: 'A share certificate held by {p} is a document of title to goods.',
    answer: false,
    reason: 'A share certificate only shows title: it does not let the holder transfer the shares by endorsement and delivery of the certificate.',
    mistake: 'Confused a document showing title with a document of title.',
    why: 'A document of title must let its holder transfer or receive the goods.',
  },
  {
    id: 'mate-f',
    text: 'A mate’s receipt held by {b} is a document of title to goods, just as a bill of lading is.',
    answer: false,
    reason: 'A mate’s receipt is only an acknowledgement that goods have been received; it is not a document of title.',
    mistake: 'Treated every shipping document as a document of title.',
    why: 'A document of title shows an unconditional undertaking to deliver the goods to its holder.',
  },
  {
    id: 'property-f',
    text: 'Property in goods, under the Act, means possession of the goods.',
    answer: false,
    reason: 'Under Section 2(11) property means the general property in goods, that is, ownership, and not merely a special property.',
    mistake: 'Read property as possession.',
    why: 'A person can hold goods without owning them.',
  },
  {
    id: 'pledge-t',
    text: 'When {p} pledges goods with {q}, {p} keeps the general property in them, and {q} has only a special property.',
    answer: true,
    reason: 'A pledge passes a special property to the pledgee; the general property stays with the pledger.',
    mistake: 'Thought a pledge passes ownership.',
    why: 'The pledgee holds the goods only as security for the debt.',
  },
  {
    id: 'agent-t',
    text: 'A mercantile agent is an agent who, in the customary course of business, has authority to sell goods, consign them for sale, buy goods, or raise money on their security.',
    answer: true,
    reason: 'That is the definition in Section 2(9).',
    mistake: 'Limited a mercantile agent to selling.',
    why: 'The definition also covers buying, consigning and raising money on goods.',
  },
  {
    id: 'insolvent-f',
    text: '{p} is insolvent under the Act only after committing an act of insolvency.',
    answer: false,
    reason: 'Under Section 2(8) a person is insolvent who has ceased to pay debts in the ordinary course of business, or cannot pay them as they become due, whether or not an act of insolvency has been committed.',
    mistake: 'Required an act of insolvency.',
    why: 'The definition says in terms that no such act is needed.',
  },
  {
    id: 'deliverable-t',
    text: 'Goods are in a deliverable state when they are in such a condition that the buyer would, under the contract, be bound to take delivery of them.',
    answer: true,
    reason: 'That is the definition in Section 2(3).',
    mistake: 'Took a deliverable state to mean goods already delivered.',
    why: 'The test is whether the buyer would be bound to take them.',
  },
  {
    id: 'force-f',
    text: 'The Sale of Goods Act, 1930 came into force on 1 January 1930.',
    answer: false,
    reason: 'The Act came into force on 1 July 1930.',
    mistake: 'Assumed the Act began with the calendar year.',
    why: 'The date of the Act is 1 July 1930.',
  },
];

export const TERMS_TF_KEY: Record<string, boolean> = {
  'delivery-t': true,
  'receipt-t': true,
  'share-f': false,
  'mate-f': false,
  'property-f': false,
  'pledge-t': true,
  'agent-t': true,
  'insolvent-f': false,
  'deliverable-t': true,
  'force-f': false,
};

export const tfTermsTemplate = bankTf({
  id: 'L11.tf-terms',
  conceptId: 'c8',
  difficulty: 'easy',
  entries: TERMS_TF,
  key: TERMS_TF_KEY,
  hints: ['Recall the words of the definition in Section 2.'],
});

export const termsTemplates: Template[] = [mcqDeliveryTemplate, tfTermsTemplate] as Template[];
