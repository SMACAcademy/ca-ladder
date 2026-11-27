/**
 * L11 perishing of goods (c7): specific goods perishing before the contract (Section 7) and after an
 * agreement to sell but before the risk passes (Section 8). Both sections speak of specific goods only.
 */
import type { LongQuestion, McqQuestion, NumericQuestion, SetQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  ARTICLES,
  FIRMS,
  RISK_SILENT,
  SGA,
  WHOLE_ANSWER,
  bankMcq,
  bankTf,
  datesIn,
  err,
  housePattern,
  mcqBody,
  mcqOk,
  meta,
  numericBody,
  pickDates,
  pickNames,
  rupees,
  rupeesIn,
  sumOf,
  type Body,
  type McqScenario,
  type TfEntry,
} from './L11.shared';

export const EFFECT = {
  void: 'The contract is void under Section 7, and neither party is liable to the other',
  avoided: 'The agreement is avoided under Section 8, and neither party is liable to the other',
  buyerPays: '{b} must pay the price, because the ownership and the risk had passed to {b}',
  sellerLiable: '{s} stays liable to {b}, because neither Section 7 nor Section 8 protects {s}',
  impossible: 'The contract becomes void for supervening impossibility, so {s} is not liable for the shortfall',
} as const;

const E = EFFECT;

export const PERISH_SCENARIOS: McqScenario[] = [
  {
    id: 's7-fire',
    text: '{s} agreed to sell a particular {art}, lying at its depot in another town, to {b}. Unknown to {s}, a fire had destroyed the {art} the night before the contract was made.',
    answer: E.void,
    wrong: [
      err(E.avoided, 'Used the section for later events.', 'Section 8 deals with goods that perish after an agreement to sell; these had perished before the contract.', true),
      err(E.sellerLiable, 'Blamed the seller for a loss unknown to it.', 'Section 7 protects a seller who did not know of the loss.'),
      err(E.buyerPays, 'Put a loss before the contract on the buyer.', 'No ownership could pass in goods that no longer existed.'),
    ],
    rule: 'Under Section 7 a contract for the sale of specific goods is void if, without the knowledge of the seller, they had perished when the contract was made.',
  },
  {
    id: 's7-damage',
    text: '{s} agreed to sell {b} a particular lot of 300 bags of sugar, stored in a named warehouse. Unknown to {s}, floodwater had turned the whole lot into a sticky mass, no longer fit to be sold as sugar, two days before the contract.',
    answer: E.void,
    wrong: [
      err(E.sellerLiable, 'Required total destruction.', 'It is enough that the goods have become so damaged as no longer to answer to their description.', true),
      err(E.avoided, 'Used the section for later events.', 'The damage came before the contract, so Section 7 applies.'),
      err(E.buyerPays, 'Put a loss before the contract on the buyer.', 'Goods no longer answering to their description could not be sold under this contract.'),
    ],
    rule: 'Section 7 covers goods that have become so damaged as no longer to answer to their description, as well as goods destroyed.',
  },
  {
    id: 's7-part',
    text: '{s} agreed to sell {b} a particular lot of 1,000 bags of rice lying in a named warehouse, as one lot for one price. Unknown to {s}, thieves had removed 600 of the bags before the contract was made.',
    answer: E.void,
    wrong: [
      err(E.sellerLiable, 'Thought part of a lot surviving saves the contract.', 'The lot was sold as one whole, and that whole no longer existed when the contract was made.', true),
      err(E.avoided, 'Used the section for later events.', 'The loss came before the contract, so Section 7 applies.'),
      err(E.buyerPays, 'Put a loss before the contract on the buyer.', 'No ownership could pass in a whole lot that no longer existed.'),
    ],
    rule: 'Where a specific lot is sold as one indivisible whole and part of it has gone at the time of the contract, the goods contracted for no longer exist, so Section 7 makes the contract void.',
  },
  {
    id: 's7-known',
    text: '{s} agreed to sell a particular {art}, lying at its depot, to {b}. {s} knew when contracting that a fire had destroyed the {art} the night before, but said nothing.',
    answer: E.sellerLiable,
    wrong: [
      err(E.void, 'Overlooked the words “without the knowledge of the seller”.', 'Section 7 protects only a seller who did not know; a seller who knew cannot use it.', true),
      err(E.avoided, 'Used the section for later events.', 'The fire came before the contract.'),
      err(E.buyerPays, 'Put the loss on the buyer.', 'The buyer was the party kept in the dark.'),
    ],
    rule: 'Section 7 applies only where the goods perished without the knowledge of the seller, and under Section 56 of the Indian Contract Act, 1872 a promisor who knew that performance was impossible must compensate the promisee.',
  },
  {
    id: 's8-accident',
    text: '{s} agreed to sell a particular {art} to {b}, the ownership to pass on the first day of next month. Before that day, lightning set fire to the store of {s}, and the {art} was destroyed. Neither party was at fault.',
    answer: E.avoided,
    wrong: [
      err(E.sellerLiable, 'Blamed the seller for an accident.', 'Section 8 applies where neither party is at fault; the seller need not supply a replacement.', true),
      err(E.buyerPays, 'Thought the risk passes when the agreement is made.', 'The ownership, and with it the risk, was still with {s}.'),
      err(E.void, 'Used the section for earlier events.', 'Section 7 covers loss before the contract; this fire came after it.'),
    ],
    rule: 'Under Section 8, where specific goods under an agreement to sell perish without the fault of either party before the risk passes to the buyer, the agreement is avoided.',
  },
  {
    id: 's8-fault',
    text: '{s} agreed to sell a particular {art} to {b}, the ownership to pass on the first day of next month. Before that day, the staff of {s} carelessly left a fire burning in the store, and the {art} was destroyed.',
    answer: E.sellerLiable,
    wrong: [
      err(E.avoided, 'Overlooked the fault of the seller.', 'Section 8 applies only where the goods perish without any fault of the seller or buyer.', true),
      err(E.void, 'Used the section for earlier events.', 'Section 7 covers loss before the contract; this fire came after it.'),
      err(E.buyerPays, 'Thought the risk passes when the agreement is made.', 'The ownership, and with it the risk, was still with {s}.'),
    ],
    rule: 'Section 8 needs the goods to perish without any fault of the seller or buyer, so a seller at fault cannot use it and is liable for the breach.',
  },
  {
    id: 'passed',
    text: '{b} bought a particular {art} from {s}, and the contract said that the {art} belonged to {b} from that moment. It was left with {s} for collection the next week. Before then, lightning destroyed the {art} in the store of {s}. Neither party was at fault.',
    answer: E.buyerPays,
    wrong: [
      err(E.avoided, 'Applied Section 8 to a sale.', 'Section 8 deals with an agreement to sell before the risk passes; here the ownership and the risk had already passed.', true),
      err(E.void, 'Used the section for earlier events.', 'Section 7 covers loss before the contract; this fire came after it.'),
      err(E.sellerLiable, 'Tied the risk to possession.', 'The risk goes with the ownership, not with possession.'),
    ],
    rule: 'Section 8 stops applying once the risk has passed: goods at the risk of the buyer are the loss of the buyer, wherever they are.',
  },
  {
    id: 'generic',
    text: '{s} agreed to sell 200 quintals of wheat of a stated grade to {b}, with no particular stock named. Before delivery, a fire that was nobody’s fault destroyed all the wheat in the godown of {s}.',
    answer: E.sellerLiable,
    wrong: [
      err(E.avoided, 'Applied Section 8 to goods that are not specific.', 'Section 8 speaks of specific goods. Wheat of that grade can still be bought elsewhere, so {s} must still deliver.', true),
      err(E.void, 'Applied Section 7 to goods that are not specific.', 'Section 7 speaks of specific goods, and this wheat had not perished at the contract.'),
      err(E.buyerPays, 'Put the loss on the buyer.', 'Nothing had been identified for {b}, so no ownership or risk had passed.'),
    ],
    rule: 'Sections 7 and 8 apply only to specific goods; where any wheat of the grade will do, the loss of the seller’s own stock does not end the contract.',
  },
  {
    id: 'crop-fail',
    text: '{s} agreed to sell {b} 500 quintals of groundnut to be grown on a named field of {s} next season. A plant disease that was nobody’s fault ruined most of the crop, and {s} could deliver only 320 quintals.',
    answer: E.impossible,
    wrong: [
      err(E.sellerLiable, 'Treated a crop from a named field as any goods of the kind.', 'The goods had to come from that field, so {s} cannot buy elsewhere to perform this contract.', true),
      err(E.void, 'Used the section for goods lost at the contract.', 'Section 7 covers goods already lost when the contract was made; this crop failed later.'),
      err(E.buyerPays, 'Put the loss on the buyer.', 'A crop not yet grown belonged to nobody but {s}, so neither ownership nor risk had passed.'),
    ],
    rule: 'Where future goods are specific, as a crop from a named field is, their destruction without fault makes performance impossible, and the contract becomes void under Section 56 of the Indian Contract Act, 1872.',
  },
];

export const PERISH_KEY: Record<string, string> = {
  's7-fire': E.void,
  's7-damage': E.void,
  's7-part': E.void,
  's7-known': E.sellerLiable,
  's8-accident': E.avoided,
  's8-fault': E.sellerLiable,
  passed: E.buyerPays,
  generic: E.sellerLiable,
  'crop-fail': E.impossible,
};

export const mcqPerishingTemplate = bankMcq({
  id: 'L11.mcq-perishing',
  conceptId: 'c7',
  difficulty: 'complex',
  ask: 'What is the effect of the loss?',
  scenarios: PERISH_SCENARIOS,
  key: PERISH_KEY,
  hints: ['Four questions: are the goods specific? Was the loss before or after the contract? Did the seller know, or was anyone at fault? Had the ownership passed?'],
  conventions: [RISK_SILENT],
  version: 2,
});

export const PERISH_TF: TfEntry[] = [
  {
    id: 's7-t',
    text: 'A contract between {s} and {b} for specific goods that had, without the knowledge of {s}, perished when the contract was made is void.',
    answer: true,
    reason: 'Section 7 makes a contract for the sale of specific goods void if the goods, without the knowledge of the seller, had perished or become so damaged as no longer to answer to their description when the contract was made.',
    mistake: 'Rejected a correct statement of Section 7.',
    why: 'Goods that no longer exist cannot be sold.',
  },
  {
    id: 'unascertained-f',
    text: 'Sections 7 and 8 apply to every contract between {s} and {b} for the sale of goods, whether or not the goods are specific.',
    answer: false,
    reason: 'Sections 7 and 8 speak only of specific goods.',
    mistake: 'Read the sections as covering all goods.',
    why: 'Where any goods of the description will do, the loss of one stock does not end the contract.',
  },
  {
    id: 'advance-t',
    text: 'Where an agreement to sell between {s} and {b} is avoided under Section 8, {s} must return any advance that {b} paid.',
    answer: true,
    reason: 'Under Section 65 of the Indian Contract Act, 1872, a person who has received an advantage under a contract that becomes void must restore it, so the seller returns the advance.',
    mistake: 'Let the seller keep the advance.',
    why: 'The buyer gets nothing for the money, and the agreement is at an end.',
  },
  {
    id: 'pay-f',
    text: 'Where specific goods under an agreement to sell between {s} and {b} perish by accident before the risk passes, {b} must still pay the price.',
    answer: false,
    reason: 'Under Section 8, where specific goods perish without the fault of either party before the risk passes to the buyer, the agreement is avoided.',
    mistake: 'Put the risk on the buyer too early.',
    why: 'Until the risk passes, the loss is not the buyer’s.',
  },
  {
    id: 'damage-f',
    text: 'Goods have perished for the purpose of Sections 7 and 8 only if they are totally destroyed.',
    answer: false,
    reason: 'Both sections also cover goods that have become so damaged as no longer to answer to their description.',
    mistake: 'Required total destruction.',
    why: 'Goods that can no longer be called what the contract calls them count too.',
  },
  {
    id: 'fault-f',
    text: 'Where specific goods perish after an agreement to sell through the fault of {s}, the agreement is avoided under Section 8 and {s} is not liable.',
    answer: false,
    reason: 'Section 8 applies only where the goods perish without any fault on the part of the seller or buyer.',
    mistake: 'Overlooked the words about fault.',
    why: 'A party at fault cannot use Section 8.',
  },
  {
    id: 'crop-t',
    text: 'Where {s} agrees to sell {b} a crop to be grown on a named field, and the crop fails without the fault of {s}, {s} is not liable for the goods that could not be delivered.',
    answer: true,
    reason: 'Where future goods are specific, their destruction without fault is a supervening impossibility, and the contract becomes void under Section 56 of the Indian Contract Act, 1872.',
    mistake: 'Held the seller to a crop that could not be grown.',
    why: 'The goods had to come from that field, and it is impossible to supply them.',
  },
];

export const PERISH_TF_KEY: Record<string, boolean> = {
  's7-t': true,
  'unascertained-f': false,
  'advance-t': true,
  'pay-f': false,
  'damage-f': false,
  'fault-f': false,
  'crop-t': true,
};

export const tfPerishingTemplate = bankTf({
  id: 'L11.tf-perishing',
  conceptId: 'c7',
  difficulty: 'medium',
  entries: PERISH_TF,
  key: PERISH_TF_KEY,
  hints: ['Check each limb of the section: specific goods, time of the loss, knowledge or fault, and whether the risk has passed.'],
  conventions: [RISK_SILENT],
  version: 2,
});

// ---------------------------------------------------------------- c7: set on an agreement to sell

const SET_ID = 'L11.set-perishing';
const SET_VERSION = 2;

export const setPerishingTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c7', 'set', 'complex', 4, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
    const art = rng.pick(ARTICLES);
    const price = rng.step(art.low, art.high, art.step);
    const advance = rng.step(Math.ceil(price / 40000) * 10000, Math.ceil(price / 20000) * 10000, 5000);
    const profit = rng.step(10000, 50000, 5000);
    const [d1, d2, d3] = pickDates(rng, 3);
    if (!d1 || !d2 || !d3) return null;
    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: SET_ID, topicId: 'L11', conceptId: 'c7', difficulty: 'complex' as const, hints: [], working: [] };
    const a = mcqBody(rng, {
      prompt: rich('(a) What is the effect of the flood on the agreement?'),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'The goods were specific, and they perished after the agreement, without fault, before the risk passed.',
      correct: 'The agreement is avoided under Section 8',
      errors: [
        err('The agreement is void under Section 7', 'Used the section for earlier events.', 'Section 7 covers loss before the contract; the flood came after it.', true),
        err(`The agreement stands, and ${B} must pay the balance of the price`, 'Put the risk on the buyer too early.', `The ownership and the risk were still with ${S}.`),
        err(`The agreement stands, and ${S} must find another ${art.item}`, 'Treated specific goods as replaceable.', 'The agreement was for that particular article, so another will not do.'),
      ],
    });
    const b = numericBody({
      prompt: rich(`(b) ${B} claims the advance and also ${rupees(profit)} as the profit it expected from using the ${art.item}. How much can ${B} recover from ${S}?`),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `The advance of ${rupees(advance)} comes back under Section 65 of the Indian Contract Act, 1872, and neither party owes damages when the agreement is avoided.`,
      answer: advance,
      errors: [
        err(advance + profit, 'Added damages.', 'The seller did not break the agreement, so no damages are due.', true),
        err(profit, 'Claimed the profit in place of the advance.', 'The profit is not recoverable; the advance is.'),
      ],
    });
    const c = mcqBody(rng, {
      prompt: rich(`(c) What would the position be if the flood had reached the ${art.item} only because ${S} had carelessly left it outside the store?`),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'Section 8 needs the absence of fault on the part of the seller or buyer.',
      correct: `The agreement is not avoided, and ${S} is liable to ${B} for failing to deliver`,
      errors: [
        err('The agreement is still avoided under Section 8, as the flood was an act of nature', 'Overlooked the fault of the seller.', 'Section 8 applies only where the goods perish without any fault of the seller or buyer.', true),
        err('The agreement is void under Section 7', 'Used the section for earlier events.', 'Section 7 covers loss before the contract.'),
        err(`${B} must pay the balance of the price`, 'Put the loss on the buyer.', 'The loss came from the carelessness of the seller.'),
      ],
    });
    if (a === null || b === null || c === null) return null;
    return {
      prompt: rich(
        `On ${d1}, ${S} agreed to sell a particular ${art.item} to ${B} for ${rupees(price)}, and ${B} paid ${rupees(advance)} in advance. The ownership was to pass on ${d3}, on payment of the balance. On ${d2}, a flood that was nobody’s fault destroyed the ${art.item} in the store of ${S}. Answer each part.`,
      ),
      conventions: [SGA, RISK_SILENT],
      hints: ['Are the goods specific? Is the loss before or after the agreement? Who carries the risk on the day of the flood?'],
      working: [{ title: 'Apply Section 8', text: 'The agreement is avoided, and the advance goes back under Section 65 of the Indian Contract Act, 1872, because a person who received an advantage under a contract that becomes void must restore it.' }],
      explanation: 'An agreement to sell specific goods ends when they perish without fault before the risk passes; a party at fault cannot rely on that rule.',
      items: [
        { ...base, ...a, id: id(1), kind: 'mcq', marks: 1 } as McqQuestion,
        { ...base, ...b, id: id(2), kind: 'numeric', marks: 2 } as NumericQuestion,
        { ...base, ...c, id: id(3), kind: 'mcq', marks: 1 } as McqQuestion,
      ],
    };
  },
  verify(q) {
    const m = /, (.+?) agreed to sell a particular .+? to (.+?) for ₹/.exec(q.prompt.text);
    const [price, advance] = rupeesIn(q.prompt.text);
    const [made, pass, flood] = datesIn(q.prompt.text);
    const [a, b, c] = q.items;
    if (!m || price === undefined || advance === undefined || made === undefined || pass === undefined || flood === undefined) return false;
    if (q.items.length !== 3 || a?.kind !== 'mcq' || b?.kind !== 'numeric' || c?.kind !== 'mcq') return false;
    return (
      made < flood &&
      flood < pass &&
      advance < price &&
      mcqOk(a, 'The agreement is avoided under Section 8') &&
      b.answer === advance &&
      mcqOk(c, `The agreement is not avoided, and ${m[1]} is liable to ${m[2]} for failing to deliver`) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c7: long case

export const longPerishingTemplate: Template<LongQuestion> = {
  ...meta('L11.long-perishing-case', 'c7', 'long', 'complex', 7, 2),
  generate(rng): Body<LongQuestion> | null {
    const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
    const art = rng.pick(ARTICLES);
    const price = rng.step(art.low, art.high, art.step);
    const [d1, d2, d3] = pickDates(rng, 3);
    if (!d1 || !d2 || !d3) return null;
    if (rng.bool()) {
      return {
        prompt: rich(
          `On ${d2}, ${S} agreed to sell a particular ${art.item}, lying at its depot in another town, to ${B} for ${rupees(price)}. Unknown to ${S}, a fire had destroyed the ${art.item} on ${d1}. ${B} learns of this and sues ${S} for damages for non-delivery.

(a) Advise ${S}.
(b) What would your answer be if ${S} had known of the fire when making the contract?`,
        ),
        conventions: [SGA],
        hints: ['Are the goods specific, and when were they lost: before or after the contract?', 'In (b), read Section 7 again for the words about the seller’s knowledge.'],
        working: [{ title: 'Plan the answer', text: 'Provision (Section 7) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
        explanation: `The ${art.item} had perished before the contract without the knowledge of the seller, so the contract is void. On the changed facts: ${S} cannot rely on Section 7, and is liable to ${B}.`,
        steps: [
          { text: 'Provision: under Section 7, where there is a contract for the sale of specific goods, the contract is void if the goods, without the knowledge of the seller, have at the time when the contract was made perished or become so damaged as no longer to answer to their description in the contract.', marks: 2 },
          { text: `Facts applied: the ${art.item} was a particular article, so the goods were specific. It was destroyed on ${d1}, before the contract of ${d2}, and ${S} did not know of the fire.`, marks: 2 },
          { text: `Conclusion: the contract is void, so ${S} is not liable for non-delivery, and ${B} owes no price.`, marks: 1 },
          { text: `Variation: Section 7 protects only a seller who does not know of the loss; ${S} contracted knowing that the ${art.item} no longer existed, so the condition of Section 7 is not met, and under Section 56 of the Indian Contract Act, 1872 a promisor who knew that performance was impossible must compensate the promisee.`, marks: 1 },
          { text: `Variation conclusion: ${S} cannot rely on Section 7 and is liable to ${B} in damages.`, marks: 1 },
        ],
      };
    }
    return {
      prompt: rich(
        `On ${d1}, ${S} agreed to sell a particular ${art.item} to ${B} for ${rupees(price)}, the ownership to pass on ${d3}. On ${d2}, lightning set fire to the store of ${S} and destroyed the ${art.item}. Neither party was at fault. ${S} demands the price from ${B}.

(a) Advise ${B}.
(b) What would your answer be if the contract had said that the ${art.item} belonged to ${B} from ${d1}?`,
      ),
      conventions: [SGA, RISK_SILENT],
      hints: ['Is this a sale or an agreement to sell on the day of the fire?', 'In (b), who carried the risk on that day?'],
      working: [{ title: 'Plan the answer', text: 'Provision (Section 8) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
      explanation: `The ${art.item} perished without fault before the risk passed, so the agreement is avoided. On the changed facts: ${B} bears the loss and must pay the price of ${rupees(price)}.`,
      steps: [
        { text: 'Provision: under Section 8, where there is an agreement to sell specific goods, and subsequently the goods without any fault on the part of the seller or buyer perish or become so damaged as no longer to answer to their description in the agreement before the risk passes to the buyer, the agreement is avoided.', marks: 2 },
        { text: `Facts applied: the ${art.item} was a particular article, so the goods were specific, and the contract was an agreement to sell because the ownership was to pass on ${d3}. The fire on ${d2} was nobody’s fault, and it came while the ownership, and so the risk, was with ${S}.`, marks: 2 },
        { text: `Conclusion: the agreement is avoided, so ${B} need not pay the price and ${S} is not liable for non-delivery.`, marks: 1 },
        { text: `Variation: the contract would then be a sale under Section 4(3), so the ownership and the risk passed to ${B} on ${d1}, and Section 8 does not apply; the risk goes with the ownership, wherever the goods are.`, marks: 1 },
        { text: `Variation conclusion: ${B} bears the loss and must pay the price of ${rupees(price)}.`, marks: 1 },
      ],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const [price] = rupeesIn(t);
    const [first, second] = datesIn(t);
    if (price === undefined || first === undefined || second === undefined || !housePattern(q)) return false;
    if (/Unknown to /.test(t)) {
      // Printed order: contract, fire; the fire came first.
      return second < first && /^Provision: under Section 7/.test(q.steps[0]?.text ?? '') && /^Conclusion: the contract is void/.test(q.steps[2]?.text ?? '') && /liable to .+ in damages\.$/.test(q.steps[4]?.text ?? '');
    }
    return (
      first < second &&
      /^Provision: under Section 8/.test(q.steps[0]?.text ?? '') &&
      /^Conclusion: the agreement is avoided/.test(q.steps[2]?.text ?? '') &&
      (q.steps[4]?.text ?? '').endsWith(`must pay the price of ${rupees(price)}.`)
    );
  },
};

export const perishingTemplates: Template[] = [mcqPerishingTemplate, tfPerishingTemplate, setPerishingTemplate, longPerishingTemplate] as Template[];
