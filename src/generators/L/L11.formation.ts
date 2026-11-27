/**
 * L11 the contract of sale (c1: Sections 4(1), 4(2) and 5) and sale against agreement to sell
 * (c2: Sections 4(3) and 4(4)).
 */
import type { LongQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { SGA, bankMcq, bankTf, err, meta, stepMarks, type Body, type McqScenario, type TfEntry } from './L11.shared';

// ---------------------------------------------------------------- c1: is it a contract of sale?

export const IS_SALE = {
  yes: 'Yes: the property in goods is transferred, or agreed to be transferred, for a price',
  noPrice: 'No: there is no price, because a price must be a money consideration',
  noProperty: 'No: only possession passes, and the ownership stays where it was',
  twoOwners: 'No: a person cannot buy goods that the person already part-owns',
  work: 'No: it is a contract for work and labour, and no goods are sold',
} as const;

const X = IS_SALE;

export const CONTRACT_SCENARIOS: McqScenario[] = [
  {
    id: 'cash',
    text: '{s} sold a {art} to {b} for {amt}, payable in cash at once.',
    answer: X.yes,
    wrong: [
      err(X.noProperty, 'Doubted a plain sale.', 'The ownership of the {art} passes to {b}, not just possession.', true),
      err(X.noPrice, 'Overlooked the money price.', 'The buyer pays {amt} in money, which is a price.'),
      err(X.twoOwners, 'Applied a bar that does not exist.', 'The two are simply a seller and a buyer, and nothing bars the contract.'),
    ],
    rule: 'Section 4(1) needs a seller and a buyer, goods, a transfer or an agreement to transfer the property, and a price; all are present.',
  },
  {
    id: 'credit',
    text: '{s} sold a {art} to {b} for {amt} and handed it over at once. {b} is to pay after three months.',
    answer: X.yes,
    wrong: [
      err(X.noPrice, 'Thought a price must be paid at once.', 'Section 5(1) lets payment be postponed; a price promised is still a price.', true),
      err(X.noProperty, 'Tied ownership to payment.', 'Nothing in the contract keeps the ownership with {s} until payment.'),
      err(X.twoOwners, 'Applied a bar that does not exist.', 'The two are simply a seller and a buyer, and nothing bars the contract.'),
    ],
    rule: 'A contract of sale may postpone delivery or payment or both under Section 5(1), so a sale on credit is a contract of sale.',
  },
  {
    id: 'part-owner',
    text: '{p} and {q} jointly own a {art}. {p} bought the share of {q} for {amt}.',
    answer: X.yes,
    wrong: [
      err(X.twoOwners, 'Thought a part-owner cannot buy.', 'Section 4(1) says in terms that there may be a contract of sale between one part-owner and another.', true),
      err(X.noProperty, 'Saw no change of ownership.', 'The share of {q} passes to {p}, which is a transfer of property.'),
      err(X.noPrice, 'Overlooked the money price.', '{p} pays {amt} in money, which is a price.'),
    ],
    rule: 'Section 4(1) expressly allows a contract of sale between one part-owner and another.',
  },
  {
    id: 'barter',
    text: '{p} gave a scooter to {q} and took a motorcycle from {q} in return. No money passed either way.',
    answer: X.noPrice,
    wrong: [
      err(X.yes, 'Treated an exchange as a sale.', 'Goods given for goods alone are a barter; under Section 2(10) a price is a money consideration.', true),
      err(X.noProperty, 'Thought ownership stays put.', 'Each of them does become the owner of the other vehicle; what is missing is the price.'),
      err(X.twoOwners, 'Applied a bar that does not exist.', 'Neither of them part-owned the other vehicle.'),
    ],
    rule: 'Under Section 2(10) a price is the money consideration for a sale, so an exchange of goods for goods alone is a barter.',
  },
  {
    id: 'gift',
    text: '{p} gave a {art} to {q} as a gift on a family occasion, and took nothing in return.',
    answer: X.noPrice,
    wrong: [
      err(X.yes, 'Treated any transfer of ownership as a sale.', 'A transfer without a price is a gift; Section 4(1) needs a price.', true),
      err(X.noProperty, 'Thought ownership stays put.', 'A completed gift does pass the ownership; what is missing is the price.'),
      err(X.twoOwners, 'Applied a bar that does not exist.', 'Neither of them part-owned the {art}.'),
    ],
    rule: 'Section 4(1) needs a transfer for a price; a transfer for nothing is a gift.',
  },
  {
    id: 'pledge',
    text: '{p} took a loan of {amt} from {q} and handed over a gold necklace as security, to be returned when the loan is repaid.',
    answer: X.noProperty,
    wrong: [
      err(X.yes, 'Treated a pledge as a sale.', 'The necklace is only held as security; {p} stays the owner and gets it back on repayment.', true),
      err(X.noPrice, 'Took the wrong reason.', 'Money does change hands, as a loan; the real gap is that no ownership passes.'),
      err(X.twoOwners, 'Applied a bar that does not exist.', 'Neither of them part-owned the necklace.'),
    ],
    rule: 'A sale transfers ownership; a pledge transfers possession only, as security for a debt.',
  },
  {
    id: 'hire',
    text: '{s} let a {art} to {b} for one month at a monthly rent, the {art} to come back at the end of the month.',
    answer: X.noProperty,
    wrong: [
      err(X.yes, 'Treated a hiring as a sale.', 'The rent pays for use of the {art}; {s} stays the owner and gets it back.', true),
      err(X.noPrice, 'Took the wrong reason.', 'Money is paid, as rent; the real gap is that no ownership passes.'),
      err(X.twoOwners, 'Applied a bar that does not exist.', 'Neither of them part-owned the {art}.'),
    ],
    rule: 'In a bailment for hire only possession passes, for a time, and the goods are to be returned.',
  },
  {
    id: 'part-exchange',
    text: '{b} agreed to buy a {art} from {s} for {amt}. {b} will hand over an older one at an agreed value and pay the balance in cash.',
    answer: X.yes,
    wrong: [
      err(X.noPrice, 'Treated a part exchange as a barter.', 'Only goods given for goods alone are a barter; here part of the price is paid in cash.', true),
      err(X.noProperty, 'Thought ownership stays put.', 'The ownership of the {art} passes to {b}.'),
      err(X.twoOwners, 'Applied a bar that does not exist.', 'Neither of them part-owned the {art}.'),
    ],
    rule: 'A price is a money consideration, but the consideration may be partly in money and partly in goods, so a part exchange for a stated price is a contract of sale.',
  },
  {
    id: 'goldsmith',
    text: '{p} gave gold to {q}, a goldsmith, to make a necklace from it, and agreed to pay a making charge for the work.',
    answer: X.work,
    wrong: [
      err(X.yes, 'Treated work on the customer’s own material as a sale.', 'The charge pays for skill and labour; no goods are sold to {p}.', true),
      err(X.noPrice, 'Took the wrong reason.', 'Money is paid, but for work; what is missing is a sale of goods.'),
      err(X.twoOwners, 'Applied a bar that does not exist.', 'Neither of them part-owned the gold.'),
    ],
    rule: 'Where no goods are sold, and the substance of the contract is the skill and labour of the person doing the work, it is a contract for work and labour and not a sale of goods.',
  },
];

export const CONTRACT_KEY: Record<string, string> = {
  cash: X.yes,
  credit: X.yes,
  'part-owner': X.yes,
  barter: X.noPrice,
  gift: X.noPrice,
  pledge: X.noProperty,
  hire: X.noProperty,
  'part-exchange': X.yes,
  goldsmith: X.work,
};

export const mcqContractOfSaleTemplate = bankMcq({
  id: 'L11.mcq-contract-of-sale',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: 'Is this a contract of sale of goods?',
  scenarios: CONTRACT_SCENARIOS,
  key: CONTRACT_KEY,
  hints: ['Look for the three things in Section 4(1): goods, a transfer of the property in them, and a price in money.'],
  version: 2,
});

export const CONTRACT_TF: TfEntry[] = [
  {
    id: 'writing-f',
    text: 'A contract of sale between {s} and {b} is valid only if it is in writing.',
    answer: false,
    reason: 'Under Section 5(2), subject to any other law, a contract of sale may be in writing, by word of mouth, partly in each, or implied from the conduct of the parties.',
    mistake: 'Required writing for every sale.',
    why: 'The Act sets no such requirement; a sale across a shop counter is often made without a word written.',
  },
  {
    id: 'conduct-t',
    text: 'A contract of sale between {s} and {b} may be implied from their conduct, without any words.',
    answer: true,
    reason: 'Section 5(2) says that a contract of sale may be implied from the conduct of the parties.',
    mistake: 'Required express words for every sale.',
    why: 'Taking goods from a self-service shelf and paying at the till is a sale made by conduct.',
  },
  {
    id: 'instalments-t',
    text: 'A contract of sale between {s} and {b} may provide for delivery by instalments and for payment by instalments.',
    answer: true,
    reason: 'Section 5(1) allows immediate delivery or payment or both, delivery or payment by instalments, or the postponement of delivery or payment or both.',
    mistake: 'Thought delivery and payment must be immediate.',
    why: 'The parties are free to fix the timing of both.',
  },
  {
    id: 'immediate-f',
    text: 'There is no contract of sale between {s} and {b} unless the goods are delivered or the price is paid at once.',
    answer: false,
    reason: 'Under Section 5(1) a contract of sale is made by offer and acceptance, and delivery or payment or both may be postponed.',
    mistake: 'Treated delivery or payment as what makes the contract.',
    why: 'The contract is made by offer and acceptance; delivery and payment are its performance.',
  },
  {
    id: 'conditional-t',
    text: 'A contract of sale between {s} and {b} may be absolute or conditional.',
    answer: true,
    reason: 'Section 4(2) says that a contract of sale may be absolute or conditional.',
    mistake: 'Thought a condition takes a contract outside the Act.',
    why: 'The Act expressly covers conditional contracts.',
  },
  {
    id: 'money-f',
    text: 'If {b} pays {s} for goods only by handing over other goods of equal value, the contract is a contract of sale.',
    answer: false,
    reason: 'Under Section 2(10) a price is the money consideration for a sale of goods, so goods given for goods alone are a barter and not a sale.',
    mistake: 'Treated value as a price.',
    why: 'The Act asks for money, not merely for something of value.',
  },
  {
    id: 'part-money-t',
    text: 'Where {b} pays {s} partly in money and partly by handing over other goods, the contract can still be a contract of sale.',
    answer: true,
    reason: 'A price is a money consideration, but nothing prevents the consideration being partly in money and partly in goods; only goods for goods alone are a barter.',
    mistake: 'Treated a part exchange as a barter.',
    why: 'Part of the price is paid in money, so there is a price.',
  },
  {
    id: 'self-f',
    text: '{s} can sell its own goods to itself, and so be both the seller and the buyer under one contract of sale.',
    answer: false,
    reason: 'A contract of sale needs at least two parties, a seller and a buyer, who must be different persons.',
    mistake: 'Overlooked the need for two parties.',
    why: 'A person cannot contract with itself; even part-owners are two different persons.',
  },
  {
    id: 'contract-act-t',
    text: 'The Indian Contract Act, 1872 continues to apply to a contract of sale of goods, so far as it is not inconsistent with the express provisions of the Sale of Goods Act, 1930.',
    answer: true,
    reason: 'Section 3 keeps the unrepealed provisions of the Indian Contract Act, 1872 in force for contracts of sale, except where they are inconsistent with the express provisions of the Act.',
    mistake: 'Treated the Sale of Goods Act as a complete code.',
    why: 'A contract of sale is still a contract, and it needs consent, capacity and a lawful object.',
  },
];

export const CONTRACT_TF_KEY: Record<string, boolean> = {
  'writing-f': false,
  'conduct-t': true,
  'instalments-t': true,
  'immediate-f': false,
  'conditional-t': true,
  'money-f': false,
  'part-money-t': true,
  'self-f': false,
  'contract-act-t': true,
};

export const tfContractTemplate = bankTf({
  id: 'L11.tf-contract-of-sale',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: CONTRACT_TF,
  key: CONTRACT_TF_KEY,
  hints: ['Section 4 says what a contract of sale is; Section 5 says how it is made.'],
  version: 2,
});

// ---------------------------------------------------------------- c2: sale or agreement to sell

export const WHICH = {
  sale: 'A sale, because the property passed to the buyer under the contract itself',
  time: 'An agreement to sell, because the property is to pass at a future time',
  cond: 'An agreement to sell, because the property is to pass on a condition still to be fulfilled',
  none: 'Not a contract of sale, because the goods have not been handed over',
} as const;

const W = WHICH;

export const WHICH_SCENARIOS: McqScenario[] = [
  {
    id: 'now',
    text: '{b} agreed to buy a particular {art} from {s} for {amt}. The contract says that the {art} belongs to {b} from that moment. It will stay with {s} for a week, and {b} will pay next month.',
    answer: W.sale,
    wrong: [
      err(W.time, 'Looked at delivery and payment, not at ownership.', 'Only delivery and payment are in the future; the ownership passed at once.', true),
      err(W.cond, 'Treated payment as a condition.', 'The contract makes ownership pass at once, whatever the time of payment.'),
      err(W.none, 'Tied the contract to delivery.', 'Section 5(1) lets delivery be postponed.'),
    ],
    rule: 'Under Section 4(3) a contract under which the property is transferred from the seller to the buyer is a sale, even if delivery and payment come later.',
  },
  {
    id: 'date',
    text: '{b} agreed to buy a particular {art} from {s} for {amt}. The contract says that the {art} becomes the property of {b} on the first day of next month.',
    answer: W.time,
    wrong: [
      err(W.sale, 'Treated the contract date as the transfer.', 'The parties chose a later date for the ownership to pass.', true),
      err(W.cond, 'Treated a date as a condition.', 'A date is sure to arrive; here the transfer depends on time, not on an uncertain event.'),
      err(W.none, 'Tied the contract to delivery.', 'It is a contract of sale already; it is only that ownership has not yet passed.'),
    ],
    rule: 'Under Section 4(3), where the transfer of the property is to take place at a future time, the contract is an agreement to sell.',
  },
  {
    id: 'loan',
    text: '{b} agreed to buy a particular {art} from {s} for {amt}. The contract says that the {art} becomes the property of {b} only if the bank of {b} approves a loan for it.',
    answer: W.cond,
    wrong: [
      err(W.sale, 'Ignored the condition.', 'Ownership cannot pass until the loan is approved.', true),
      err(W.time, 'Treated a condition as a date.', 'The approval may never come; the transfer hangs on a condition, not on the passing of time.'),
      err(W.none, 'Thought a condition prevents any contract.', 'Section 4(2) says a contract of sale may be conditional.'),
    ],
    rule: 'Under Section 4(3), where the transfer of the property is subject to a condition thereafter to be fulfilled, the contract is an agreement to sell.',
  },
  {
    id: 'trial',
    text: '{b} agreed to buy a particular {art} from {s} for {amt}. The contract says that the {art} becomes the property of {b} only when a government inspector has passed it as fit for use.',
    answer: W.cond,
    wrong: [
      err(W.none, 'Tied the contract to handing over.', 'A contract exists already; it is the transfer of ownership that waits for the inspector.', true),
      err(W.sale, 'Ignored the condition.', 'Ownership cannot pass until the inspector has passed the {art}.'),
      err(W.time, 'Treated a condition as a date.', 'No date is fixed, and the inspector may refuse; the transfer hangs on a condition.'),
    ],
    rule: 'Under Section 4(3), where the transfer of the property is subject to a condition thereafter to be fulfilled, the contract is an agreement to sell.',
  },
];

export const WHICH_KEY: Record<string, string> = { now: W.sale, date: W.time, loan: W.cond, trial: W.cond };

export const mcqSaleOrAgreementTemplate = bankMcq({
  id: 'L11.mcq-sale-or-agreement',
  conceptId: 'c2',
  difficulty: 'easy',
  ask: 'What is this contract under Section 4?',
  scenarios: WHICH_SCENARIOS,
  key: WHICH_KEY,
  hints: ['Ask one question only: has the ownership passed under the contract itself, or is it still to pass?'],
});

export const SALE_TF: TfEntry[] = [
  {
    id: 'ripens-t',
    text: 'An agreement to sell between {s} and {b} becomes a sale when the agreed time passes or the agreed condition is fulfilled.',
    answer: true,
    reason: 'Section 4(4) says that an agreement to sell becomes a sale when the time elapses or the conditions are fulfilled subject to which the property is to be transferred.',
    mistake: 'Thought a second contract is needed.',
    why: 'The change happens by itself under Section 4(4).',
  },
  {
    id: 'fresh-f',
    text: 'When the agreed time arrives, an agreement to sell between {s} and {b} becomes a sale only if the two sign a fresh contract.',
    answer: false,
    reason: 'Section 4(4) says that an agreement to sell becomes a sale when the time elapses or the conditions are fulfilled, and it asks for nothing more.',
    mistake: 'Thought a second contract is needed.',
    why: 'The change happens by itself under Section 4(4).',
  },
  {
    id: 'owner-f',
    text: 'Under an agreement to sell, {b} becomes the owner of the goods as soon as the agreement is made.',
    answer: false,
    reason: 'Under Section 4(3) an agreement to sell leaves the property with the seller until a future time or until a condition is fulfilled.',
    mistake: 'Confused an agreement to sell with a sale.',
    why: 'Only a sale transfers the ownership by the contract itself.',
  },
  {
    id: 'risk-t',
    text: 'Where goods sold to {b} are destroyed by accident after the ownership has passed, the loss normally falls on {b}, even if the goods are still with {s}.',
    answer: true,
    reason: 'Under Section 26, unless the parties agree otherwise, the risk goes with the ownership, so under a sale the buyer normally bears an accidental loss, wherever the goods are.',
    mistake: 'Tied the risk to possession.',
    why: 'The risk normally goes with the ownership, not with the goods’ location.',
  },
  {
    id: 'risk-f',
    text: 'Under an agreement to sell, an accidental loss of the goods normally falls on {b}, because the contract has been made.',
    answer: false,
    reason: 'Under Section 26, unless the parties agree otherwise, the risk goes with the ownership, and under an agreement to sell the ownership is still with the seller.',
    mistake: 'Tied the risk to the contract date.',
    why: 'The seller is still the owner, so the seller normally carries the risk.',
  },
  {
    id: 'remedy-t',
    text: 'Where {b} breaks an agreement to sell, and the ownership is still with {s}, the normal remedy of {s} is a claim for damages and not for the price.',
    answer: true,
    reason: 'A seller who has parted with ownership can sue for the price, but a seller who still owns the goods can sue only for damages, unless the price was payable on a stated date.',
    mistake: 'Gave the seller the price in every case.',
    why: 'The price is due for goods the buyer owns; here the seller still has the goods as owner.',
  },
  {
    id: 'insolvent-seller-t',
    text: 'After a sale, the official assignee of {s}, now insolvent, cannot take the goods sold to {b}, but can recover any unpaid price from {b}.',
    answer: true,
    reason: 'The goods sold already belong to the buyer, so they are outside the estate of the seller; the official assignee can only recover the price.',
    mistake: 'Treated goods sold as the seller’s estate.',
    why: 'The ownership passed under the sale, whoever holds the goods.',
  },
  {
    id: 'insolvent-buyer-f',
    text: 'Under an agreement to sell, the official assignee of {b}, now insolvent, can take control of the goods, because the agreement has been made.',
    answer: false,
    reason: 'Under an agreement to sell the goods still belong to the seller, so the official assignee of the buyer has no control over them.',
    mistake: 'Treated an agreement to sell as a sale.',
    why: 'The buyer owns nothing yet, so there is nothing for the official assignee to take.',
  },
];

export const SALE_TF_KEY: Record<string, boolean> = {
  'ripens-t': true,
  'fresh-f': false,
  'owner-f': false,
  'risk-t': true,
  'risk-f': false,
  'remedy-t': true,
  'insolvent-seller-t': true,
  'insolvent-buyer-f': false,
};

export const tfSaleAgreementTemplate = bankTf({
  id: 'L11.tf-sale-agreement',
  conceptId: 'c2',
  difficulty: 'medium',
  entries: SALE_TF,
  key: SALE_TF_KEY,
  hints: ['Find who owns the goods: the risk and the remedies follow from that.'],
  conventions: ['The parties have agreed nothing special about risk.'],
  version: 2,
});

// ---------------------------------------------------------------- c2: note on the distinction

const NOTE_PROMPTS = [
  'Distinguish between a sale and an agreement to sell under the Sale of Goods Act, 1930.',
  'Explain how a sale differs from an agreement to sell, under the Sale of Goods Act, 1930.',
  'Write a short note on the points of difference between a sale and an agreement to sell.',
] as const;

const NOTE_STEPS: [RegExp, string][] = [
  [/^Meaning:/, 'Meaning: under Section 4(3), a contract under which the property in the goods passes to the buyer is a sale; one under which it is to pass at a future time or on a condition to be fulfilled is an agreement to sell, which becomes a sale under Section 4(4) when the time elapses or the condition is fulfilled.'],
  [/^Nature:/, 'Nature: a sale is an executed contract that also passes ownership, so the buyer has a right in the goods against everyone (jus in rem); an agreement to sell is executory, and the buyer has only a right against the seller under the contract (jus in personam).'],
  [/^Risk:/, 'Risk: under Section 26, unless otherwise agreed, the risk goes with the ownership, so under a sale an accidental loss falls on the buyer, even if the goods are with the seller; under an agreement to sell it falls on the seller, even if the goods are with the buyer.'],
  [/^Remedy on breach:/, 'Remedy on breach: under a sale, if the buyer does not pay, the seller can sue for the price; under an agreement to sell, the seller can claim damages only, unless the price was payable on a stated date.'],
  [/^Resale and insolvency:/, 'Resale and insolvency: after a sale the seller has no right to resell, and if the seller becomes insolvent the official assignee cannot take the goods and can only recover the price. Under an agreement to sell the seller is still the owner, so a resale passes ownership and leaves the first buyer a claim for damages, and the official assignee of an insolvent seller takes the goods.'],
];

export const longSaleNoteTemplate: Template<LongQuestion> = {
  ...meta('L11.long-sale-note', 'c2', 'long', 'medium', 5, 2),
  generate(rng): Body<LongQuestion> {
    return {
      prompt: rich(rng.pick(NOTE_PROMPTS)),
      conventions: [SGA],
      hints: ['Start from who owns the goods; each other difference follows from that.'],
      working: [{ title: 'Plan the answer', text: 'Meaning, then nature of the right, risk, remedy on breach, and resale and insolvency, one mark each.' }],
      explanation: 'Every difference comes back to one fact: under a sale the buyer already owns the goods, and under an agreement to sell the seller still does.',
      steps: NOTE_STEPS.map(([, text]) => ({ text, marks: 1 })),
    };
  },
  verify(q) {
    return (
      NOTE_PROMPTS.some((p) => p === q.prompt.text) &&
      q.steps.length === NOTE_STEPS.length &&
      q.steps.every((s, i) => s.marks === 1 && (NOTE_STEPS[i]?.[0].test(s.text) ?? false)) &&
      stepMarks(q) === q.marks
    );
  },
};

export const formationTemplates: Template[] = [
  mcqContractOfSaleTemplate,
  tfContractTemplate,
  mcqSaleOrAgreementTemplate,
  tfSaleAgreementTemplate,
  longSaleNoteTemplate,
] as Template[];
