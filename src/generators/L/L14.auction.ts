/**
 * L14 auction sales (concept c6, Section 64): lots, completion and withdrawal of bids, bidding by or
 * for the seller, a reserved price and pretended bidding.
 */
import type { LongQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { ACT, bankMcq, bankTf, err, housePattern, meta, pickVars, rupees, rupeesIn, type Body, type McqScenario, type TfEntry } from './L14.shared';

export const AUCTION_ASK = 'What is the legal position?';

export const AUCTION_KEY: Record<string, string> = {
  retract: '{X} may withdraw the bid, because the sale is not complete until the auctioneer announces its completion',
  hammer: '{X} is bound to buy, because the sale was complete when the hammer fell',
  lots: 'Each lot is prima facie a separate contract of sale, so {X} may be held to the first lot alone',
  noRight: '{X} may treat the sale as fraudulent, because no right to bid had been notified',
  oneBidder: 'The sale stands, because the right to bid was expressly reserved and only one person bid for the seller',
  pretended: 'The sale is voidable at the option of {X}, because the seller used pretended bidding to raise the price',
  reserve: '{C} need not sell, because the sale was notified to be subject to a reserved price',
  reserveSlip: '{C} is not bound to sell to {X}, because the sale was notified to be subject to a reserved price',
};

export const AUCTION_SCENARIOS: McqScenario[] = [
  {
    id: 'retract',
    text: 'At an auction by {C} of {L}, {X} made the highest bid of {P}. Before the auctioneer brought down the hammer, {X} called out that the bid was withdrawn.',
    rule: 'Under Section 64(2), the sale is complete when the auctioneer announces its completion by the fall of the hammer or in other customary manner, and until then any bidder may retract the bid.',
    wrong: [
      err('{X} is bound by the bid, because it was the highest', 'Treated the bid as binding at once.', 'A bid is only an offer, and it may be retracted until the announcement of completion.', true),
      err('{X} may withdraw only with the consent of the auctioneer', 'Added a condition to retraction.', 'Section 64(2) lets any bidder retract until the announcement, with no consent needed.'),
      err('{X} must pay the auctioneer a fee to withdraw', 'Invented a charge.', 'Nothing in Section 64 charges a bidder for retracting a bid.'),
    ],
  },
  {
    id: 'hammer',
    text: 'At an auction by {C} of {L}, the auctioneer brought down the hammer on the bid of {P} by {X}. A minute later, {X} said the bid was withdrawn.',
    rule: 'Under Section 64(2), the sale is complete when the auctioneer announces its completion by the fall of the hammer, so a bid can be retracted only before then.',
    wrong: [
      err('{X} may withdraw the bid, because the goods have not been delivered', 'Tied completion to delivery.', 'The sale is complete on the fall of the hammer, whether or not the goods have been delivered.', true),
      err('{X} may withdraw the bid, because the price has not been paid', 'Tied completion to payment.', 'The sale is complete on the fall of the hammer, whether or not the price has been paid.'),
      err('{X} may withdraw the bid, because a written contract is needed', 'Added a formality.', 'Section 64(2) says the announcement completes the sale.'),
    ],
  },
  {
    id: 'lots',
    text: 'At an auction by {C}, {G} were put up in two lots, each with its own bidding. {X} bought both. After the sale, {C} failed to produce the second lot, and {X} refused to take the first.',
    rule: 'Under Section 64(1), where goods are put up for sale in lots, each lot is prima facie deemed to be the subject of a separate contract of sale.',
    wrong: [
      err('The two lots form one contract, so {X} may refuse both', 'Treated the lots as one sale.', 'Section 64(1) makes each lot prima facie a separate contract.', true),
      err('The auction as a whole is void, because one lot failed', 'Let one failure end the auction.', 'A failure on one lot leaves the contract on the other standing.'),
      err('{X} must pay for both lots, whether or not both are produced', 'Charged the buyer for a lot not produced.', 'The contract on the second lot is separate, and the seller has not performed it.'),
    ],
  },
  {
    id: 'noRight',
    text: 'At an auction of {L} by {C}, the sale was not notified to be subject to any right to bid for the seller. Even so, {Y} bid for {C} on its instructions, and the auctioneer knowingly took those bids. {X} bought for {P}, above the last bid of {Y}.',
    rule: 'Under Section 64(4), where the sale is not notified to be subject to a right to bid for the seller, the seller may not bid or employ anyone to bid, nor may the auctioneer knowingly take such a bid; a sale contravening this rule may be treated as fraudulent by the buyer.',
    wrong: [
      err('{X} is bound, because {X} was the highest bidder', 'Overlooked the bar on bidding for the seller.', 'Without a notified right to bid, the bids for the seller break Section 64(4), and the buyer may treat the sale as fraudulent.', true),
      err('{X} is bound, because the seller may always bid through one person', 'Applied the rule that needs an express reservation.', 'One person may bid for the seller only where the right is expressly reserved.'),
      err('The sale is void from the start, whatever {X} wishes', 'Took the choice away from the buyer.', 'The Act lets the buyer treat the sale as fraudulent; it does not void it automatically.'),
    ],
  },
  {
    id: 'oneBidder',
    text: 'The notice of an auction of {L} by {C} expressly reserved a right to bid for the seller. At the auction, {Y} alone bid for {C}. {X} bought for {P}, above the last bid of {Y}.',
    rule: 'Under Section 64(3), a right to bid may be reserved expressly, and where it is so reserved the seller or any one person on behalf of the seller may bid.',
    wrong: [
      err('{X} may treat the sale as fraudulent, because the seller may never bid', 'Forgot the express reservation.', 'Section 64(3) allows the seller, or one person for the seller, to bid where the right is expressly reserved.', true),
      err('The sale is voidable, because any bid for the seller is pretended bidding', 'Treated a reserved bid as pretended.', 'A bid made under an express reservation is open and lawful.'),
      err('The sale stands only if {X} had personally agreed to the reservation', 'Added a condition.', 'It is enough that the right was expressly reserved.'),
    ],
  },
  {
    id: 'pretended',
    text: 'At an auction of {L}, the seller {C} arranged for friends to bid with no intention of buying, simply to push up the bidding, and they did so. {X} was misled into bidding {P}, and the hammer fell.',
    rule: 'Under Section 64(6), if the seller makes use of pretended bidding to raise the price, the sale is voidable at the option of the buyer.',
    wrong: [
      err('{X} is bound, because the sale was complete when the hammer fell', 'Stopped at completion of the sale.', 'A complete sale may still be voidable; Section 64(6) gives the buyer the option.', true),
      err('The sale is void from the start, whatever {X} wishes', 'Took the choice away from the buyer.', 'The sale is voidable at the option of the buyer, not void.'),
      err('{X} may only reduce the price to the last genuine bid', 'Invented a price cut.', 'The option is to avoid the sale, not to reprice it.'),
    ],
  },
  {
    id: 'reserve',
    text: 'The notice of an auction of {L} by {C} said that the sale was subject to a reserved price of {P}. The highest bid, by {X}, was below that price, and the auctioneer did not accept it.',
    rule: 'Under Section 64(5), the sale may be notified to be subject to a reserved or upset price, so the seller need not sell for less.',
    wrong: [
      err('{C} must sell to {X}, because {X} made the highest bid', 'Ignored the reserved price.', 'A sale may be notified as subject to a reserved price, and a bid below it need not be accepted.', true),
      err('{C} must sell to {X} at the reserved price', 'Made the bidder pay more than the bid.', 'A bid below the reserve creates no contract at any price.'),
      err('The auction was unlawful, because a seller cannot fix a minimum price', 'Thought a reserve is not allowed.', 'Section 64(5) expressly allows a reserved or upset price.'),
    ],
  },
  {
    id: 'reserveSlip',
    text: 'The notice of an auction of {L} by {C} said that the sale was subject to a reserved price of {P}. By a mistake of the auctioneer, the hammer fell on a bid by {X} that was below that price.',
    rule: 'Under Section 64(5), the sale may be notified to be subject to a reserved or upset price. The auctioneer is only the agent of the seller, and a bidder who has seen the notice knows the auctioneer has no authority to sell below it.',
    wrong: [
      err('{C} is bound to sell to {X}, because the sale was complete when the hammer fell', 'Stopped at the fall of the hammer.', 'The notified reserve limits what the auctioneer can sell for, and the bidder had notice of it.', true),
      err('The auctioneer must pay {C} the difference and the sale stands', 'Kept the sale alive by making the auctioneer pay.', 'A sale below a notified reserve does not bind the seller.'),
      err('{X} must pay the reserved price', 'Made the bidder pay more than the bid.', 'A bid below the reserve creates no contract at any price.'),
    ],
  },
];

export const mcqAuctionTemplate = bankMcq({
  id: 'L14.mcq-auction',
  conceptId: 'c6',
  difficulty: 'easy',
  ask: AUCTION_ASK,
  scenarios: AUCTION_SCENARIOS,
  key: AUCTION_KEY,
  version: 2,
  hints: ['Has the auctioneer announced completion?', 'Was any right to bid, or any reserved price, notified before the sale?'],
});

export const AUCTION_ENTRIES: TfEntry[] = [
  {
    id: 'retract-t',
    text: 'A bidder at an auction by {C} may withdraw a bid at any time before the auctioneer announces completion of the sale.',
    answer: true,
    reason: 'Under Section 64(2), until the auctioneer announces completion of the sale, any bidder may retract the bid.',
    mistake: 'Treated a bid as binding at once.',
    why: 'A bid is an offer, which may be withdrawn until it is accepted by the fall of the hammer.',
  },
  {
    id: 'pay-f',
    text: 'A sale by auction is complete only when the buyer has paid the price and taken the goods.',
    answer: false,
    reason: 'Under Section 64(2), the sale is complete when the auctioneer announces its completion by the fall of the hammer or in other customary manner.',
    mistake: 'Tied completion to payment or delivery.',
    why: 'The announcement completes the sale.',
  },
  {
    id: 'lots-t',
    text: 'Where goods are put up for sale by {C} in lots, each lot is prima facie the subject of a separate contract of sale.',
    answer: true,
    reason: 'Section 64(1) deems each lot prima facie to be the subject of a separate contract of sale.',
    mistake: 'Treated the lots as one sale.',
    why: 'The Act starts from a separate contract for each lot.',
  },
  {
    id: 'two-f',
    text: 'Where a right to bid is expressly reserved, {C}, the seller, may employ as many persons as it wishes to bid on its behalf.',
    answer: false,
    reason: 'Under Section 64(3), where the right to bid is expressly reserved, the seller or any one person on behalf of the seller may bid.',
    mistake: 'Allowed several bidders for the seller.',
    why: 'The Act allows the seller or any one person, not several.',
  },
  {
    id: 'silent-f',
    text: '{C}, the seller, may bid at its own auction even though no right to bid has been notified, as long as it bids only once.',
    answer: false,
    reason: 'Under Section 64(4), where the sale is not notified to be subject to a right to bid on behalf of the seller, it is not lawful for the seller to bid or to employ anyone to bid.',
    mistake: 'Allowed a bid without a notified right.',
    why: 'The right must be notified; the number of bids does not matter.',
  },
  {
    id: 'pretended-t',
    text: 'If {C}, the seller, uses pretended bidding to raise the price at an auction, the sale is voidable at the option of the buyer.',
    answer: true,
    reason: 'Section 64(6) makes the sale voidable at the option of the buyer if the seller makes use of pretended bidding to raise the price.',
    mistake: 'Thought the fall of the hammer closes the matter.',
    why: 'A complete sale may still be voidable.',
  },
  {
    id: 'reserve-t',
    text: 'An auction by {C} may be notified to be subject to a reserved or upset price.',
    answer: true,
    reason: 'Section 64(5) says that the sale may be notified to be subject to a reserved or upset price.',
    mistake: 'Thought a seller cannot fix a minimum price.',
    why: 'The Act expressly allows a reserved or upset price.',
  },
  {
    id: 'void-f',
    text: 'A sale at which {C}, the seller, used pretended bidding to raise the price is void, whatever the buyer may wish.',
    answer: false,
    reason: 'Section 64(6) makes such a sale voidable at the option of the buyer, not void.',
    mistake: 'Took the choice away from the buyer.',
    why: 'The buyer may keep the bargain or avoid it.',
  },
];

export const tfAuctionTemplate = bankTf({
  id: 'L14.tf-auction',
  conceptId: 'c6',
  difficulty: 'medium',
  entries: AUCTION_ENTRIES,
  hints: ['Recall the six rules of Section 64: lots, completion, reserved right to bid, no notified right, reserved price and pretended bidding.'],
});

// ---------------------------------------------------------------- c6: long case

export const longAuctionCaseTemplate: Template<LongQuestion> = {
  ...meta('L14.long-auction-case', 'c6', 'long', 'complex', 7),
  generate(rng): Body<LongQuestion> | null {
    const v = pickVars(rng);
    const price = rng.step(200000, 900000, 10000);
    const last = price - rng.step(5000, 25000, 5000);
    const variant = rng.pick(['reserved', 'withdrawn'] as const);
    const partB =
      variant === 'reserved'
        ? `the notice of the auction had expressly reserved a right to bid for the seller, and ${v.Y} alone had bid for ${v.C}`
        : `${v.X} had called out that the bid was withdrawn just before the auctioneer brought down the hammer`;
    const variation =
      variant === 'reserved'
        ? `Variation: under Section 64(3), a right to bid may be reserved expressly, and then the seller or any one person on behalf of the seller may bid. ${v.Y} was the only person bidding for ${v.C}, and the right was expressly reserved.`
        : 'Variation: under Section 64(2), the sale is complete only on the announcement of completion, and until then any bidder may retract the bid. The bid was withdrawn before the hammer fell, so no contract came into being.';
    const variationConclusion =
      variant === 'reserved'
        ? `Variation conclusion: the sale is valid and ${v.X} is bound to buy at ${rupees(price)}.`
        : `Variation conclusion: there is no sale, and ${v.X} owes ${v.C} nothing.`;
    return {
      prompt: rich(
        `${v.C} put ${v.L} up for sale by auction. The notice of the auction said nothing about any right to bid for the seller. On the instructions of ${v.C}, ${v.Y} bid against the other bidders, up to ${rupees(last)}, and the auctioneer, who knew of this, took those bids. ${v.X} bid ${rupees(price)} and the hammer fell. ${v.X} then learned the truth, and refuses to pay.

(a) ${v.C} sues ${v.X} for the price. Advise ${v.X}.
(b) What would your answer be if ${partB}?`,
      ),
      conventions: [ACT],
      hints: ['Was a right to bid notified? Section 64(3) and Section 64(4) turn on that.', 'For part (b), see what each changed fact does under Section 64.'],
      working: [{ title: 'Plan the answer', text: 'Provision (Section 64) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
      explanation: `With no right to bid notified, the bids for the seller were unlawful, so ${v.X} may treat the sale as fraudulent and need not pay. On the changed facts: ${variationConclusion.replace(/^Variation conclusion: /, '')}`,
      steps: [
        {
          text: 'Provision: under Section 64(4), where the sale is not notified to be subject to a right to bid on behalf of the seller, it is not lawful for the seller to bid or to employ any person to bid, or for the auctioneer knowingly to take any such bid, and a sale contravening this rule may be treated as fraudulent by the buyer. Under Section 64(6), if the seller uses pretended bidding to raise the price, the sale is voidable at the option of the buyer.',
          marks: 2,
        },
        {
          text: `Facts applied: the notice reserved no right to bid. ${v.Y} bid on the instructions of ${v.C}, and the auctioneer knowingly took those bids, which drove the price up to the ${rupees(price)} bid by ${v.X}.`,
          marks: 2,
        },
        { text: `Conclusion: ${v.X} may treat the sale as fraudulent and avoid it, so ${v.C} cannot recover the price.`, marks: 1 },
        { text: variation, marks: 1 },
        { text: variationConclusion, marks: 1 },
      ],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const at = t.indexOf('(b)');
    const [last, price] = rupeesIn(t);
    if (at < 0 || last === undefined || price === undefined || !(last < price)) return false;
    const reserved = /expressly reserved/.test(t.slice(at));
    return (
      housePattern(q) &&
      /^Provision: under Section 64\(4\)/.test(q.steps[0]?.text ?? '') &&
      /^Conclusion: .+ may treat the sale as fraudulent/.test(q.steps[2]?.text ?? '') &&
      (reserved ? /^Variation: under Section 64\(3\)/ : /^Variation: under Section 64\(2\)/).test(q.steps[3]?.text ?? '') &&
      (reserved ? (q.steps[4]?.text ?? '').endsWith(`bound to buy at ${rupees(price)}.`) : /there is no sale/.test(q.steps[4]?.text ?? ''))
    );
  },
};

export const auctionTemplates: Template[] = [mcqAuctionTemplate, tfAuctionTemplate, longAuctionCaseTemplate] as Template[];
