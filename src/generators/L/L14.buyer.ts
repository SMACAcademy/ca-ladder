/**
 * L14 remedies of the buyer against the seller (concept c8): damages for non-delivery (Section 57),
 * specific performance (Section 58), breach of warranty (Section 59), repudiation by the seller
 * (Section 60) and interest on a refund (Section 61).
 */
import type { Template } from '../api';
import { bankMcq, bankTf, err, type McqScenario, type TfEntry } from './L14.shared';

export const BUYER_ASK = 'Which remedy does the buyer have against the seller?';

export const BUYER_KEY: Record<string, string> = {
  nondelivery: 'A suit for damages for non-delivery, because {S} has wrongfully refused to deliver the goods',
  specific: 'The court may direct {S} to deliver the door, because the goods are specific and damages would not be an adequate remedy',
  market: 'A suit for damages for non-delivery, because {B} can buy the same goods elsewhere and money is an adequate remedy',
  warranty: '{B} may set up the breach to reduce the price, or sue for damages, but may not reject the goods',
  repudiate: 'A choice: treat the contract as subsisting and wait for the delivery date, or treat it as rescinded and sue for damages now',
  refund: 'A suit for the refund of the price, in which the court may award interest from the date on which the payment was made',
};

const AGREED = '{S} agreed to sell {G} to {B} for {P}.';

export const BUYER_SCENARIOS: McqScenario[] = [
  {
    id: 'nondelivery',
    text: `${AGREED} On the delivery date {B} was ready to pay, but {S} wrongfully refused to deliver the goods. {B} has paid nothing so far.`,
    rule: 'Under Section 57, where the seller wrongfully neglects or refuses to deliver the goods to the buyer, the buyer may sue the seller for damages for non-delivery.',
    wrong: [
      err('A suit for the price of the goods', 'Gave the buyer the remedy of the seller.', 'A suit for the price is the remedy of a seller; the buyer has paid nothing and claims for the loss.', true),
      err('A lien on other goods of {S}', 'Gave the buyer a right of the unpaid seller.', 'A lien belongs to an unpaid seller in possession of the goods sold.'),
      err('None, unless the contract provides for damages', 'Thought the remedy must be agreed.', 'Section 57 gives the remedy without any term in the contract.'),
    ],
  },
  {
    id: 'specific',
    text: '{S} agreed to sell {B} a carved rosewood door from a demolished palace, the only one of its kind, for {P}. {S} then refused to deliver it, and offered to pay damages instead. {B} wants the door itself, and no sum of money would make up for its loss.',
    rule: 'Under Section 58, in a suit for breach of a contract to deliver specific or ascertained goods, the court may, if it thinks fit, direct that the contract be performed specifically, without giving the seller the option of paying damages.',
    wrong: [
      err('Only damages, because {S} has offered to pay them', 'Gave the seller the choice.', 'Section 58 lets the court decree performance without giving the seller the option of paying damages.', true),
      err('Only damages, because a court never orders delivery of goods', 'Ruled out specific performance.', 'Section 58 allows it for specific or ascertained goods.'),
      err('A suit for the price of the door', 'Gave the buyer the remedy of the seller.', 'A suit for the price is the remedy of a seller.'),
    ],
  },
  {
    id: 'market',
    text: `${AGREED} The goods were to come from no particular stock, and the same goods are freely on sale in the market. {S} wrongfully refused to deliver, and {B} asks the court to order delivery.`,
    rule: 'Section 58 applies to specific or ascertained goods, and the order is at the discretion of the court. Goods freely on sale are neither unique nor ascertained, so the remedy is damages for non-delivery under Section 57.',
    wrong: [
      err('The court must order delivery, because {S} has broken the contract', 'Thought every breach earns specific performance.', 'Section 58 is limited to specific or ascertained goods and is at the discretion of the court.', true),
      err('None, because the goods can be bought elsewhere', 'Thought a market removes the claim.', 'The market decides how much the damages are, not whether they are due.'),
      err('A suit for the price of the goods', 'Gave the buyer the remedy of the seller.', 'A suit for the price is the remedy of a seller.'),
    ],
  },
  {
    id: 'warranty',
    text: `{S} sold {G} to {B} for {P} with a warranty of quality, and {B} accepted them. {B} has not paid, and the goods turn out to be worth {D} less than they would have been if the warranty had been kept.`,
    rule: 'Under Section 59(1), on a breach of warranty the buyer is not entitled to reject the goods, but may set up the breach in diminution or extinction of the price, or sue the seller for damages.',
    wrong: [
      err('{B} may reject the goods and refuse to pay', 'Treated a warranty as a condition.', 'Section 59(1) says a breach of warranty alone gives no right to reject.', true),
      err('{B} must pay the whole price and has no claim', 'Thought acceptance ends every claim.', 'Acceptance ends the right to reject, not the claim on the warranty.'),
      err('{B} may only sue for damages, and must first pay the whole price', 'Left out the reduction of the price.', 'Section 59(1) lets the buyer set up the breach against the price.'),
    ],
  },
  {
    id: 'repudiate',
    text: `${AGREED} Delivery was fixed for 30 June 2026. On 10 May 2026, {S} wrote to {B} that it would not deliver the goods.`,
    rule: 'Under Section 60, where either party repudiates the contract before the date of delivery, the other may treat the contract as subsisting and wait till that date, or treat it as rescinded and sue for damages for the breach.',
    wrong: [
      err('Nothing until the delivery date, because no breach can happen before then', 'Overlooked repudiation before the due date.', 'Section 60 lets the buyer treat the contract as rescinded at once and sue for damages.', true),
      err('Only a right to wait for the delivery date', 'Gave the buyer only one of the two choices.', 'Section 60 also allows the buyer to treat the contract as rescinded and sue at once.'),
      err('A right to take the goods from the godown of {S}', 'Invented a right of self-help.', 'The Act gives the buyer a suit, not a right to seize the goods.'),
    ],
  },
  {
    id: 'refund',
    text: `${AGREED} {B} paid the whole price in advance. {S} then wrongfully failed to deliver the goods, and {B} sues for the refund of the price. The contract says nothing about interest.`,
    rule: 'Under Section 61(2), in the absence of a contract to the contrary, the court may award the buyer interest on the price, at such rate as it thinks fit, from the date on which the payment was made.',
    wrong: [
      err('A refund only, because the contract says nothing about interest', 'Thought interest needs an agreement.', 'Section 61(2) lets the court award interest in the absence of a contract to the contrary.', true),
      err('A refund, with interest only from the date of the decree', 'Took the wrong starting date.', 'Interest may run from the date on which the payment was made.'),
      err('No refund, because the price was paid of the free will of {B}', 'Thought an advance cannot be recovered.', 'Section 61(1) keeps the right to recover money paid where the consideration has failed.'),
    ],
  },
];

export const mcqBuyerRemedyTemplate = bankMcq({
  id: 'L14.mcq-buyer-remedy',
  conceptId: 'c8',
  difficulty: 'medium',
  ask: BUYER_ASK,
  scenarios: BUYER_SCENARIOS,
  key: BUYER_KEY,
  hints: ['Did the seller fail to deliver, deliver something short of a warranty, or repudiate before the delivery date?', 'Are the goods specific or ascertained, and would money be an adequate remedy?'],
});

export const BUYER_ENTRIES: TfEntry[] = [
  {
    id: 'nondelivery-t',
    text: 'Where {S} wrongfully refuses to deliver goods sold to {B}, {B} may sue {S} for damages for non-delivery.',
    answer: true,
    reason: 'Section 57 gives the buyer a suit for damages for non-delivery where the seller wrongfully neglects or refuses to deliver the goods.',
    mistake: 'Thought the remedy must be agreed in the contract.',
    why: 'Section 57 gives it without any term in the contract.',
  },
  {
    id: 'warranty-t',
    text: 'On a breach of warranty by {S}, {B} may set up the breach to reduce or wipe out the price, or may sue {S} for damages.',
    answer: true,
    reason: 'Section 59(1) lets the buyer set up the breach of warranty in diminution or extinction of the price, or sue the seller for damages.',
    mistake: 'Left the buyer with only one remedy.',
    why: 'The section gives the two remedies.',
  },
  {
    id: 'further-t',
    text: 'A buyer who has set up a breach of warranty against the price may still sue {S} on the same breach if further damage has been suffered.',
    answer: true,
    reason: 'Under Section 59(2), setting up the breach against the price does not prevent a suit on the same breach if the buyer has suffered further damage.',
    mistake: 'Thought a reduction of the price ends the claim.',
    why: 'The section keeps the claim open for further damage.',
  },
  {
    id: 'any-f',
    text: 'A court may order {S} to perform specifically any contract for the sale of goods, whatever the goods are.',
    answer: false,
    reason: 'Section 58 applies to a contract to deliver specific or ascertained goods, and the order is at the discretion of the court.',
    mistake: 'Stretched specific performance to all goods.',
    why: 'The section is limited to specific or ascertained goods.',
  },
  {
    id: 'option-f',
    text: 'Once a court orders specific performance of a contract to deliver specific goods, {S} may choose to pay damages instead.',
    answer: false,
    reason: 'Section 58 lets the court direct performance without giving the defendant the option of retaining the goods on payment of damages.',
    mistake: 'Gave the seller the choice.',
    why: 'The decree leaves the seller no such option.',
  },
  {
    id: 'reject-f',
    text: 'A breach of warranty by {S} entitles {B} to reject the goods.',
    answer: false,
    reason: 'Under Section 59(1), the buyer is not by reason only of a breach of warranty entitled to reject the goods.',
    mistake: 'Treated a warranty as a condition.',
    why: 'Rejection follows a breach of condition, not of warranty.',
  },
  {
    id: 'interest-f',
    text: 'A court can never award interest to {B} on a price refunded by {S}, unless the contract provides for it.',
    answer: false,
    reason: 'Under Section 61(2), in the absence of a contract to the contrary, the court may award the buyer interest from the date on which the payment was made.',
    mistake: 'Thought interest needs an agreement.',
    why: 'The court has this power unless the contract says otherwise.',
  },
];

export const tfBuyerRemedyTemplate = bankTf({
  id: 'L14.tf-buyer-remedy',
  conceptId: 'c8',
  difficulty: 'easy',
  entries: BUYER_ENTRIES,
  hints: ['Sections 57 to 59 give the remedies of the buyer; Sections 60 and 61 apply to both parties.'],
});

export const buyerTemplates: Template[] = [mcqBuyerRemedyTemplate, tfBuyerRemedyTemplate] as Template[];
