/**
 * L11 what counts as goods (c3: Section 2(7)) and the kinds of goods (c4: Sections 2(6), 2(14) and 6).
 */
import type { Template } from '../api';
import { bankMcq, bankTf, err, type McqScenario, type TfEntry } from './L11.shared';

// ---------------------------------------------------------------- c3: goods or not

export const IS_GOODS = {
  movable: 'Yes: it is movable property, and neither money nor an actionable claim',
  listed: 'Yes: Section 2(7) expressly includes it',
  claim: 'No: it is an actionable claim',
  money: 'No: it is money',
  land: 'No: it is immovable property',
} as const;

const G = IS_GOODS;

export const GOODS_SCENARIOS: McqScenario[] = [
  {
    id: 'shares',
    text: '{p} agreed to sell 500 equity shares of a listed company to {q} for {amt}.',
    answer: G.listed,
    wrong: [
      err(G.claim, 'Thought a share is only a right to claim.', 'Section 2(7) names stock and shares as goods.', true),
      err(G.money, 'Confused an investment with money.', 'A share is not currency.'),
      err(G.land, 'Took the wrong class.', 'A share has nothing to do with land.'),
    ],
    rule: 'Section 2(7) says that goods include stock and shares.',
  },
  {
    id: 'crop',
    text: '{p} agreed to sell to {q}, for {amt}, the sugarcane standing in a field, to be cut and carried away by {q}.',
    answer: G.listed,
    wrong: [
      err(G.land, 'Treated a growing crop as land.', 'Section 2(7) names growing crops as goods.', true),
      err(G.money, 'Took the wrong class.', 'A crop is not currency.'),
      err(G.claim, 'Took the wrong class.', 'A crop is a physical thing, not a right to sue.'),
    ],
    rule: 'Section 2(7) says that goods include growing crops, grass and things attached to or forming part of the land that are agreed to be severed before sale or under the contract of sale.',
  },
  {
    id: 'trees',
    text: '{p} agreed to sell to {q}, for {amt}, the teak trees standing on a farm, to be felled and removed under the contract. The farm itself stays with {p}.',
    answer: G.listed,
    wrong: [
      err(G.land, 'Treated things attached to land as land in every case.', 'Things attached to the land that are agreed to be severed under the contract are goods.', true),
      err(G.money, 'Took the wrong class.', 'Trees are not currency.'),
      err(G.claim, 'Took the wrong class.', 'Trees are physical things, not a right to sue.'),
    ],
    rule: 'Section 2(7) says that goods include things attached to or forming part of the land which are agreed to be severed before sale or under the contract of sale.',
  },
  {
    id: 'debt',
    text: '{p} is owed {amt} by a customer. {p} agreed to sell the right to recover that debt to {q}.',
    answer: G.claim,
    wrong: [
      err(G.movable, 'Overlooked the exclusion.', 'A debt is a right to be enforced by a claim, and Section 2(7) leaves actionable claims out of goods.', true),
      err(G.listed, 'Treated a debt like a share.', 'The Act includes stock and shares, but it does not include debts.'),
      err(G.money, 'Treated a debt as money.', 'The right to recover money is a claim; it is not money in hand.'),
    ],
    rule: 'Section 2(7) leaves actionable claims out of goods, and a debt is a right that can be enforced only by a claim.',
  },
  {
    id: 'notes',
    text: '{p} handed {q} currency notes of {amt} now in circulation, in return for a cheque of the same amount from {q}.',
    answer: G.money,
    wrong: [
      err(G.movable, 'Overlooked the exclusion.', 'Notes are movable, but Section 2(7) leaves money out of goods.', true),
      err(G.listed, 'Thought notes are named in the Act.', 'The Act names stock and shares, not money.'),
      err(G.claim, 'Took the wrong class.', 'Notes in circulation are money itself.'),
    ],
    rule: 'Section 2(7) leaves money out of goods; money is what a price is paid in, and it is not bought and sold as goods.',
  },
  {
    id: 'old-coin',
    text: '{p} agreed to sell to {q}, for {amt}, a collection of old coins that are no longer legal tender, kept for their rarity.',
    answer: G.movable,
    wrong: [
      err(G.money, 'Treated all coins as money.', 'Coins that have stopped being legal tender and are sold as collector’s pieces are not money; they are movable things.', true),
      err(G.claim, 'Took the wrong class.', 'A coin is a physical thing, not a right to sue.'),
      err(G.land, 'Took the wrong class.', 'Coins are movable.'),
    ],
    rule: 'Coins that are no longer legal tender and are sold as collector’s pieces are not money, so they are movable property and therefore goods under Section 2(7).',
  },
  {
    id: 'plot',
    text: '{p} agreed to sell to {q}, for {amt}, a house and the plot of land on which it stands.',
    answer: G.land,
    wrong: [
      err(G.listed, 'Stretched the words about things attached to land.', 'Those words cover things to be severed from the land; here the land itself is sold.', true),
      err(G.movable, 'Took the wrong class.', 'A house and its plot cannot be moved.'),
      err(G.claim, 'Took the wrong class.', 'Land is not a right to sue.'),
    ],
    rule: 'Section 2(7) covers movable property only, so a sale of land and a house is outside the Act.',
  },
  {
    id: 'intangible',
    text: '{p} agreed to sell to {q}, for {amt}, a registered trade mark and the goodwill of a business.',
    answer: G.movable,
    wrong: [
      err(G.claim, 'Thought goods must be things that can be touched.', 'Intangible property such as goodwill, trade marks, copyrights and patents counts as goods; it is not a right to sue.', true),
      err(G.money, 'Took the wrong class.', 'Goodwill and a trade mark are not currency.'),
      err(G.land, 'Took the wrong class.', 'Neither is land or anything fixed to it.'),
    ],
    rule: 'Goods cover intangible as well as tangible movable property, so goodwill, copyrights, patents and trade marks are goods.',
  },
  {
    id: 'utility',
    text: '{p} agreed to supply gas and electricity from a private plant to {q} for {amt} a year.',
    answer: G.movable,
    wrong: [
      err(G.claim, 'Thought only solid things are goods.', 'Gas, steam, water and electricity count as goods; a supply of them is not a right to sue.', true),
      err(G.money, 'Took the wrong class.', 'Gas and electricity are not currency.'),
      err(G.land, 'Took the wrong class.', 'Gas and electricity are not land or anything fixed to it.'),
    ],
    rule: 'Stock and shares, gas, steam, water and electricity, and a decree of a court, are all treated as goods.',
  },
];

export const GOODS_KEY: Record<string, string> = {
  shares: G.listed,
  crop: G.listed,
  trees: G.listed,
  debt: G.claim,
  notes: G.money,
  'old-coin': G.movable,
  plot: G.land,
  intangible: G.movable,
  utility: G.movable,
};

export const mcqGoodsTemplate = bankMcq({
  id: 'L11.mcq-goods',
  conceptId: 'c3',
  difficulty: 'easy',
  ask: 'Are these goods under the Act?',
  scenarios: GOODS_SCENARIOS,
  key: GOODS_KEY,
  hints: ['Section 2(7): every kind of movable property, less actionable claims and money, plus the things it names.'],
  version: 2,
});

export const GOODS_TF: TfEntry[] = [
  {
    id: 'crops-t',
    text: 'Growing crops sold by {p} to {q} are goods under the Act.',
    answer: true,
    reason: 'Section 2(7) says that goods include growing crops, grass and things attached to the land that are agreed to be severed before sale or under the contract of sale.',
    mistake: 'Treated a crop as part of the land.',
    why: 'The Act names growing crops as goods.',
  },
  {
    id: 'crops-f',
    text: 'Trees that {p} agrees to fell and sell to {q} cannot be goods, because they are attached to the land.',
    answer: false,
    reason: 'Section 2(7) says that goods include things attached to or forming part of the land which are agreed to be severed before sale or under the contract of sale.',
    mistake: 'Treated everything attached to land as land.',
    why: 'An agreement to sever brings them inside the definition.',
  },
  {
    id: 'shares-f',
    text: 'Only things that can be touched can be goods, so shares sold by {p} to {q} are not goods.',
    answer: false,
    reason: 'Section 2(7) says every kind of movable property and expressly includes stock and shares, so a thing need not be tangible to be goods.',
    mistake: 'Took goods to mean physical things only.',
    why: 'The Act names stock and shares as goods.',
  },
  {
    id: 'debt-t',
    text: 'A debt owed to {p}, sold to {q}, is not goods under the Act.',
    answer: true,
    reason: 'A debt is an actionable claim, and Section 2(7) leaves actionable claims out of goods.',
    mistake: 'Treated every asset as goods.',
    why: 'The definition leaves out actionable claims by name.',
  },
  {
    id: 'money-f',
    text: 'Currency notes in circulation are goods, because they are movable property.',
    answer: false,
    reason: 'Section 2(7) covers movable property other than actionable claims and money, so money in circulation is left out.',
    mistake: 'Overlooked the exclusion of money.',
    why: 'Notes are movable, but the definition leaves money out.',
  },
  {
    id: 'coin-t',
    text: 'Old coins that are no longer legal tender, sold by {p} to {q} as collector’s pieces, can be goods.',
    answer: true,
    reason: 'Coins that have stopped being legal tender and are sold as collector’s pieces are not money, so they fall within the movable property covered by Section 2(7).',
    mistake: 'Treated all coins as money.',
    why: 'The exclusion is for money, and these coins are no longer money.',
  },
  {
    id: 'intangible-t',
    text: 'A patent and a trade mark sold by {p} to {q} can be goods, though they cannot be touched.',
    answer: true,
    reason: 'Goods cover intangible as well as tangible movable property, so goodwill, copyrights, patents and trade marks are goods.',
    mistake: 'Took goods to mean physical things only.',
    why: 'The definition says every kind of movable property.',
  },
  {
    id: 'gas-f',
    text: 'Gas and electricity supplied by {s} to {b} cannot be goods, because they are not solid things.',
    answer: false,
    reason: 'Gas, steam, water and electricity are treated as goods, as are stock and shares and a decree of a court.',
    mistake: 'Took goods to mean solid things only.',
    why: 'Nothing in the definition asks for a solid thing.',
  },
];

export const GOODS_TF_KEY: Record<string, boolean> = {
  'crops-t': true,
  'crops-f': false,
  'shares-f': false,
  'debt-t': true,
  'money-f': false,
  'coin-t': true,
  'intangible-t': true,
  'gas-f': false,
};

export const tfGoodsTemplate = bankTf({
  id: 'L11.tf-goods',
  conceptId: 'c3',
  difficulty: 'medium',
  entries: GOODS_TF,
  key: GOODS_TF_KEY,
  hints: ['Recall the three parts of Section 2(7): what it covers, what it leaves out and what it adds by name.'],
  version: 2,
});

// ---------------------------------------------------------------- c4: kinds of goods

export const KIND = {
  specific: 'Specific goods: identified and agreed upon when the contract is made',
  ascertained: 'Ascertained goods: identified after the contract was made',
  unascertained: 'Unascertained goods: existing goods described only by kind and quantity',
  future: 'Future goods: to be made or acquired by the seller after the contract, with no contingency stated',
  contingent: 'Contingent goods: the seller will have them only if an uncertain event happens',
} as const;

const K = KIND;

export const KIND_SCENARIOS: McqScenario[] = [
  {
    id: 'specific',
    text: 'In the showroom of {s}, {b} picked out a particular {art} and agreed to buy that very {art} for {amt}.',
    answer: K.specific,
    wrong: [
      err(K.ascertained, 'Confused specific with ascertained goods.', 'The {art} was identified at the time of the contract, which makes it specific.', true),
      err(K.unascertained, 'Overlooked the identification.', 'The buyer picked out one particular {art}.'),
      err(K.future, 'Thought goods not yet delivered are future goods.', 'The {art} exists and {s} has it; delivery has nothing to do with the class.'),
    ],
    rule: 'Under Section 2(14), specific goods are goods identified and agreed upon at the time a contract of sale is made.',
  },
  {
    id: 'bulk',
    text: '{s} holds a large stock of {g}. {b} agreed to buy {n} {units} of {g} from {s}, without any part of the stock being set aside or marked.',
    answer: K.unascertained,
    wrong: [
      err(K.specific, 'Treated goods in a known stock as identified.', 'The stock is known, but no part of it has been picked out for {b}.', true),
      err(K.ascertained, 'Assumed a later identification.', 'Nothing has yet been set aside for {b}.'),
      err(K.future, 'Thought undelivered goods are future goods.', 'The stock already exists with {s}.'),
    ],
    rule: 'Goods described only by kind and quantity, not yet picked out from a stock, are unascertained.',
  },
  {
    id: 'marked',
    text: '{s} agreed to sell {n} {units} of {g} from its stock to {b}. Nothing was picked out then. A week later, with the agreement of {b}, {s} set aside and marked {n} {units} for {b}.',
    answer: K.ascertained,
    wrong: [
      err(K.specific, 'Confused specific with ascertained goods.', 'Specific goods are identified when the contract is made; these were identified a week later.', true),
      err(K.unascertained, 'Stopped at the contract date.', 'The question asks about the goods now that they have been set aside for {b}.'),
      err(K.future, 'Thought undelivered goods are future goods.', 'The stock already existed with {s}.'),
    ],
    rule: 'Goods that were unascertained at the contract become ascertained when they are identified afterwards as the goods of that contract.',
  },
  {
    id: 'made',
    text: '{s}, a furniture maker, agreed to make and sell to {b} a set of twenty chairs next month, for {amt}. No wood has been cut yet.',
    answer: K.future,
    wrong: [
      err(K.contingent, 'Treated all goods to be made as contingent.', 'The contract states no uncertain event on which {s} will have the chairs.', true),
      err(K.unascertained, 'Took goods not yet made as existing goods.', 'Unascertained goods exist already; these chairs do not.'),
      err(K.specific, 'Took a clear description for identification.', 'Goods not yet made cannot be identified at the contract.'),
    ],
    rule: 'Under Section 2(6), future goods are goods to be manufactured or produced or acquired by the seller after the making of the contract of sale.',
  },
  {
    id: 'grown',
    text: '{p}, a farmer, agreed to sell to {b} the whole of the wheat that {p} will harvest next season, for a price fixed per quintal. The seed has not been sown yet, and the contract states no other term about the crop.',
    answer: K.future,
    wrong: [
      err(K.unascertained, 'Took goods not yet produced as existing goods.', 'Unascertained goods exist already; this wheat has not been grown.', true),
      err(K.contingent, 'Treated ordinary farming as a stated contingency.', 'The contract states no uncertain event; {p} simply is to produce the wheat after the contract.'),
      err(K.specific, 'Took a clear description for identification.', 'A crop not yet sown cannot be identified at the contract.'),
    ],
    rule: 'Under Section 2(6), future goods are goods to be manufactured or produced or acquired by the seller after the making of the contract of sale.',
  },
  {
    id: 'auction',
    text: '{s} agreed to sell to {b}, for {amt}, a {art} that belongs to another person, if {s} succeeds in buying it at an auction next week.',
    answer: K.contingent,
    wrong: [
      err(K.future, 'Left out the contingency.', 'Whether {s} ever has the {art} depends on an auction that {s} may lose, which is the mark of Section 6(2).', true),
      err(K.specific, 'Looked only at the identified article.', 'The {art} is identified, but {s} neither owns nor holds it, and may never get it.'),
      err(K.unascertained, 'Took the wrong class.', 'The {art} is one identified article, not goods described by kind and quantity.'),
    ],
    rule: 'Under Section 6(2) there may be a contract for the sale of goods the acquisition of which by the seller depends upon a contingency which may or may not happen.',
  },
];

export const KIND_KEY: Record<string, string> = {
  specific: K.specific,
  bulk: K.unascertained,
  marked: K.ascertained,
  made: K.future,
  grown: K.future,
  auction: K.contingent,
};

export const mcqGoodsKindTemplate = bankMcq({
  id: 'L11.mcq-goods-kind',
  conceptId: 'c4',
  difficulty: 'easy',
  ask: 'Which class do these goods fall in?',
  scenarios: KIND_SCENARIOS,
  key: KIND_KEY,
  hints: ['First ask whether the goods exist with the seller. If so, ask when they were identified.', 'If they do not, ask whether the seller’s getting them hangs on an uncertain event.'],
});

export const KIND_TF: TfEntry[] = [
  {
    id: 'present-t',
    text: 'If {s} purports to make a present sale of future goods to {b}, the contract operates as an agreement to sell.',
    answer: true,
    reason: 'Section 6(3) says that where the seller purports to effect a present sale of future goods, the contract operates as an agreement to sell the goods.',
    mistake: 'Thought the words of the contract pass ownership at once.',
    why: 'Goods that do not yet exist with the seller cannot be owned by the buyer.',
  },
  {
    id: 'present-f',
    text: 'If {s} purports to make a present sale of future goods to {b}, the ownership passes to {b} at once, as the contract says.',
    answer: false,
    reason: 'Section 6(3) says that where the seller purports to effect a present sale of future goods, the contract operates as an agreement to sell the goods.',
    mistake: 'Thought the words of the contract pass ownership at once.',
    why: 'Goods that do not yet exist with the seller cannot be owned by the buyer.',
  },
  {
    id: 'void-f',
    text: 'A contract under which {s} agrees to sell goods that {s} has not yet acquired is void, because {s} does not have them.',
    answer: false,
    reason: 'Section 6(1) says the subject of a contract of sale may be existing goods or future goods, so a seller may contract to sell goods not yet acquired.',
    mistake: 'Thought a seller must have the goods at the contract.',
    why: 'The Act expressly allows contracts for future goods.',
  },
  {
    id: 'possessed-t',
    text: 'Existing goods that are the subject of a contract of sale may be goods that {s} owns or goods that {s} only possesses.',
    answer: true,
    reason: 'Section 6(1) speaks of existing goods, owned or possessed by the seller.',
    mistake: 'Required the seller to be the owner.',
    why: 'Section 6(1) says owned or possessed; a selling agent, for one, holds goods without owning them.',
  },
  {
    id: 'specific-f',
    text: 'Goods that {s} picks out for {b} a week after the contract are specific goods.',
    answer: false,
    reason: 'Under Section 2(14) specific goods are identified and agreed upon at the time the contract of sale is made; goods identified later are ascertained goods.',
    mistake: 'Confused specific with ascertained goods.',
    why: 'The time of identification separates the two.',
  },
  {
    id: 'contingent-t',
    text: '{s} may validly contract to sell goods to {b} though getting those goods depends on an event that may not happen.',
    answer: true,
    reason: 'Section 6(2) says there may be a contract for the sale of goods the acquisition of which by the seller depends upon a contingency which may or may not happen.',
    mistake: 'Thought uncertainty makes the contract void.',
    why: 'The Act expressly allows contracts for contingent goods.',
  },
  {
    id: 'contingent-ats-t',
    text: 'A contract between {s} and {b} for contingent goods operates as an agreement to sell, so no ownership passes when it is made.',
    answer: true,
    reason: 'Like future goods, contingent goods are not yet goods the seller can transfer, so the contract is an agreement to sell and not a sale.',
    mistake: 'Treated a contract for contingent goods as a sale.',
    why: 'The seller may never get the goods, so ownership cannot pass at the contract.',
  },
];

export const KIND_TF_KEY: Record<string, boolean> = {
  'present-t': true,
  'present-f': false,
  'void-f': false,
  'possessed-t': true,
  'specific-f': false,
  'contingent-t': true,
  'contingent-ats-t': true,
};

export const tfGoodsKindTemplate = bankTf({
  id: 'L11.tf-goods-kind',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: KIND_TF,
  key: KIND_TF_KEY,
  hints: ['Section 6 has three parts: existing or future goods, contingent goods, and a present sale of future goods.'],
  version: 2,
});

export const goodsTemplates: Template[] = [mcqGoodsTemplate, tfGoodsTemplate, mcqGoodsKindTemplate, tfGoodsKindTemplate] as Template[];
