/**
 * L14 resale by the unpaid seller (concept c4, Section 54) and the remedies against the buyer
 * personally (concept c5, Sections 55, 56, 60 and 61).
 */
import type { LongQuestion, McqQuestion, NumericQuestion, SetQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { ACT, WHOLE, bankMcq, err, fill, housePattern, mcqBody, mcqOk, meta, numericBody, pickVars, readBack, rupees, rupeesIn, sumOf, type Body, type McqScenario, type Vars } from './L14.shared';

// ---------------------------------------------------------------- c4: resale in rupees

const NOT_PERISHABLE = 'The goods are not perishable.';

export const numResaleTemplate: Template<NumericQuestion> = {
  ...meta('L14.num-resale', 'c4', 'numeric', 'medium', 2),
  generate(rng): Body<NumericQuestion> | null {
    const v = pickVars(rng);
    const price = rng.step(400000, 1500000, 10000);
    const variant = rng.pick(['loss', 'profit'] as const);
    if (variant === 'loss') {
      const resale = price - rng.step(20000, 150000, 5000);
      const cost = rng.step(3000, 15000, 1000);
      const answer = price - resale + cost;
      return numericBody({
        prompt: rich(
          `${v.S} sold ${v.G} to ${v.B} for ${rupees(price)}. ${v.B} failed to pay and ${v.S} held the goods under a lien. ${v.S} gave ${v.B} notice of its intention to resell. ${v.B} still did not pay within a reasonable time, so ${v.S} resold the goods within a reasonable time for ${rupees(resale)}, spending ${rupees(cost)} on the resale. How much can ${v.S} recover from ${v.B}?`,
        ),
        conventions: [ACT, NOT_PERISHABLE, 'The resale expenses were reasonable and are a loss caused by the breach. Nothing has been paid towards the price.', WHOLE],
        hints: ['Section 54(2): was notice of the resale given?', 'The loss is the shortfall on the resale plus the cost of making it.'],
        working: [
          { title: 'The shortfall', text: `${rupees(price)} − ${rupees(resale)} = ${rupees(price - resale)}` },
          { title: 'Add the resale expenses', text: `${rupees(price - resale)} + ${rupees(cost)} = ${rupees(answer)}` },
        ],
        explanation: `Having given notice, ${v.S} may recover the loss caused by the breach: ${rupees(answer)}.`,
        answer,
        errors: [
          err(price - resale, 'Left out the resale expenses.', 'The convention treats the expenses as a loss caused by the breach, and Section 54(2) allows damages for that loss.', true),
          err(price, 'Claimed the whole price as well as keeping the resale proceeds.', 'The goods have been resold, so the claim is for the loss, not for the price.'),
          err(price - resale - cost, 'Took the expenses off the loss.', 'The expenses add to the loss of the seller.'),
        ],
      });
    }
    const resale = price + rng.step(20000, 150000, 5000);
    const answer = resale - price;
    return numericBody({
      prompt: rich(
        `${v.S} sold ${v.G} to ${v.B} for ${rupees(price)}. ${v.B} failed to pay and ${v.S} held the goods under a lien. Without giving ${v.B} any notice of a resale, ${v.S} resold the goods for ${rupees(resale)}. How much of the resale proceeds is ${v.B} entitled to as profit on the resale?`,
      ),
      conventions: [ACT, NOT_PERISHABLE, 'No right of resale was reserved in the contract.', WHOLE],
      hints: ['Section 54(2): what is the effect of resale without notice on any profit?'],
      working: [{ title: 'The profit', text: `${rupees(resale)} − ${rupees(price)} = ${rupees(answer)}` }],
      explanation: `As no notice was given, Section 54(2) gives ${v.B} the profit on the resale: ${rupees(answer)}.`,
      answer,
      errors: [
        err(resale, 'Gave the buyer the whole resale proceeds.', 'The buyer is entitled to the profit, which is the excess over the contract price.', true),
        err(price, 'Gave the buyer the contract price.', 'The buyer has paid nothing; only the profit on the resale can be the buyer’s.'),
        err(Math.round(answer / 2), 'Split the profit equally.', 'The Act gives the whole profit to the buyer where no notice was given.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const [price, resale, cost] = rupeesIn(t);
    if (price === undefined || resale === undefined) return false;
    if (/gave .+ notice of its intention to resell/.test(t)) return cost !== undefined && resale < price && Math.abs(q.answer - (price - resale + cost)) < 1e-6;
    return /Without giving/.test(t) && cost === undefined && resale > price && Math.abs(q.answer - (resale - price)) < 1e-6;
  },
};

// ---------------------------------------------------------------- c4: the effect of a resale

export const RESALE_ASK = 'What is the legal position?';

export const RESALE_KEY: Record<string, string> = {
  perishable: '{S} may recover the loss of {D} from {B}, because for perishable goods no notice of resale is needed',
  notice: '{S} may recover the loss of {D} from {B} as damages, because notice of the resale was given',
  noNotice: '{S} cannot recover the loss of {D} from {B}, because no notice of the resale was given',
  profit: '{S} may keep the profit of {D}, because notice of the resale was given',
  title: '{C} has a good title to the goods, though {B} was given no notice of the resale',
  reserved: 'The original contract is rescinded by the resale, but {S} may still claim the loss of {D} as damages',
};

const LIEN_START = '{S} sold {G} to {B} for {P}, with nothing said about credit. {B} failed to pay and {S} kept the goods under a lien.';

export const RESALE_SCENARIOS: McqScenario[] = [
  {
    id: 'perishable',
    text: '{S} sold 200 crates of fresh mangoes to {B} for {P}, with nothing said about credit. {B} failed to pay and {S} kept the fruit under a lien. {B} still did not pay within such time as the fruit could wait, so {S} resold it, within a reasonable time and without notice to {B}, at a loss of {D}.',
    rule: 'Under Section 54(2), where the goods are of a perishable nature, the unpaid seller may resell if the buyer does not pay within a reasonable time, and may recover damages for the loss. The rule that notice must be given belongs to goods that are not perishable.',
    wrong: [
      err('{S} cannot recover the loss, because no notice of the resale was given', 'Applied the notice rule to perishable goods.', 'For perishable goods the buyer need not be told of the intention to resell.', true),
      err('The resale is void, because {B} was not told of it', 'Made notice a condition of the title of the new buyer.', 'Section 54(3) protects the new buyer even where no notice was given.'),
      err('{S} may recover the whole price and keep the resale proceeds', 'Claimed the price as well as the proceeds.', 'The goods have been resold, so the claim is for the loss.'),
    ],
  },
  {
    id: 'notice',
    text: `${LIEN_START} {S} gave {B} notice of its intention to resell, {B} did not pay within a reasonable time, and {S} resold the goods within a reasonable time at a loss of {D}.`,
    rule: 'Under Section 54(2), after notice of the intention to resell and no payment within a reasonable time, the unpaid seller may resell and recover damages for the loss caused by the breach.',
    wrong: [
      err('{S} cannot recover the loss, because exercising the lien ended the contract', 'Thought a lien rescinds the sale.', 'Under Section 54(1), the mere exercise of a lien does not rescind the contract.', true),
      err('{S} cannot recover the loss, because a seller who resells gives up every claim', 'Thought a resale ends the claim.', 'Section 54(2) gives damages for the loss on a resale after notice.'),
      err('{S} may recover the whole price and keep the resale proceeds', 'Claimed the price as well as the proceeds.', 'The goods have been resold, so the claim is for the loss.'),
    ],
  },
  {
    id: 'noNotice',
    text: `${LIEN_START} Without giving {B} any notice, {S} resold the goods at a loss of {D}.`,
    rule: 'Under Section 54(2), if notice of the intention to resell is not given, the unpaid seller is not entitled to recover damages for the loss, and the buyer is entitled to any profit.',
    wrong: [
      err('{S} may recover the loss of {D} from {B}, because {B} was in default', 'Overlooked the need for notice.', 'For goods that are not perishable, notice is the condition of claiming the loss.', true),
      err('The resale is void, because {B} was not told of it', 'Made notice a condition of the title of the new buyer.', 'Section 54(3) protects the new buyer even where no notice was given.'),
      err('{S} may recover the whole price and keep the resale proceeds', 'Claimed the price as well as the proceeds.', 'The goods have been resold, so there is no claim for the price.'),
    ],
  },
  {
    id: 'profit',
    text: `${LIEN_START} {S} gave {B} notice of its intention to resell, {B} did not pay within a reasonable time, and {S} resold the goods within a reasonable time at a profit of {D}.`,
    rule: 'Under Section 54(2), after notice the buyer is not entitled to any profit on the resale, so the seller keeps it.',
    wrong: [
      err('{B} is entitled to the profit of {D}, because the goods were sold to {B}', 'Applied the rule for a resale without notice.', 'The buyer takes the profit only where no notice was given.', true),
      err('{S} and {B} share the profit equally', 'Split the profit.', 'The Act gives the whole of it to one side.'),
      err('The profit goes to the new buyer', 'Sent the profit to the new buyer.', 'The new buyer simply paid the resale price.'),
    ],
  },
  {
    id: 'title',
    text: `${LIEN_START} Without giving {B} any notice, {S} resold the goods to {C}. {B} now says that {C} got no title to the goods.`,
    rule: 'Under Section 54(3), where an unpaid seller who has exercised a lien or a right of stoppage resells the goods, the new buyer gets a good title as against the original buyer, even though no notice of the resale was given.',
    wrong: [
      err('{C} has no title, because {B} was given no notice of the resale', 'Made notice a condition of the title of the new buyer.', 'Section 54(3) gives a good title notwithstanding that no notice was given; the lack of notice affects only the claim against the original buyer.', true),
      err('{C} has no title, because the property had passed to {B}', 'Tied the resale to ownership.', 'The right of resale exists even though the property has passed.'),
      err('{C} must pay the price again to {B}', 'Made the new buyer answer to the original buyer.', 'The new buyer takes a good title against the original buyer.'),
    ],
  },
  {
    id: 'reserved',
    text: '{S} sold {G} to {B} for {P}. The contract expressly reserved to {S} a right of resale if {B} made default. {B} made default, and {S}, without giving any notice, resold the goods at a loss of {D}.',
    rule: 'Under Section 54(4), where the seller expressly reserves a right of resale on default and resells on default, the original contract is rescinded, without prejudice to any claim for damages.',
    wrong: [
      err('{S} cannot recover the loss, because no notice of the resale was given', 'Carried the notice rule across to a reserved right.', 'Section 54(4) does not make notice a condition where the right of resale was expressly reserved.', true),
      err('{S} cannot recover the loss, because the rescission ended every claim', 'Thought rescission ends the claim for damages.', 'Section 54(4) rescinds the contract without prejudice to any claim for damages.'),
      err('The original contract stands, and {S} may also sue for the price', 'Applied the rule for a lien.', 'A resale under a reserved right rescinds the original contract.'),
    ],
  },
];

export const mcqResaleTemplate = bankMcq({
  id: 'L14.mcq-resale',
  conceptId: 'c4',
  difficulty: 'medium',
  ask: RESALE_ASK,
  scenarios: RESALE_SCENARIOS,
  key: RESALE_KEY,
  conventions: ['Unless the facts say so, the goods are not perishable and no right of resale has been reserved. Nothing has been paid towards the price.'],
  hints: ['Are the goods perishable? Was notice of the resale given? Was a right of resale reserved?', 'Section 54(2) settles the claim against the original buyer; Section 54(3) settles the title of the new buyer.'],
});

// ---------------------------------------------------------------- c4: long case on resale

export const longResaleCaseTemplate: Template<LongQuestion> = {
  ...meta('L14.long-resale-case', 'c4', 'long', 'complex', 7),
  generate(rng): Body<LongQuestion> | null {
    const v = pickVars(rng);
    const price = rng.step(400000, 1500000, 10000);
    const resale = price - rng.step(20000, 150000, 5000);
    const loss = price - resale;
    const variant = rng.pick(['noNotice', 'reserved'] as const);
    const partB =
      variant === 'noNotice'
        ? `${v.S} had resold the goods at the same price without giving ${v.B} any notice of the resale`
        : `the contract had expressly reserved to ${v.S} a right of resale if ${v.B} made default, and ${v.S} had resold at the same price without giving any notice`;
    const variation =
      variant === 'noNotice'
        ? `Variation: under Section 54(2), if notice of the resale is not given, the unpaid seller is not entitled to recover damages for loss on the resale, and the buyer is entitled to any profit. The resale still gives ${v.C} a good title under Section 54(3).`
        : 'Variation: under Section 54(4), where the seller expressly reserves a right of resale in case the buyer makes default, and resells on such default, the original contract is thereby rescinded, but without prejudice to any claim the seller may have for damages. The Act does not make notice a condition of this right.';
    const variationConclusion =
      variant === 'noNotice'
        ? `Variation conclusion: ${v.S} cannot recover the shortfall of ${rupees(loss)} from ${v.B}.`
        : `Variation conclusion: the contract is rescinded and ${v.S} can still claim the shortfall of ${rupees(loss)} as damages from ${v.B}.`;
    return {
      prompt: rich(
        `${v.S} sold ${v.G} to ${v.B} for ${rupees(price)}, with nothing said about credit. ${v.B} failed to pay, and ${v.S} kept the goods in its godown. ${v.S} gave ${v.B} written notice of its intention to resell. ${v.B} did not pay within a reasonable time, and ${v.S} then resold the goods to ${v.C} for ${rupees(resale)}, within a reasonable time.

(a) ${v.S} demands the shortfall from ${v.B}, and ${v.B} says that the contract ended when ${v.S} held back the goods. Advise ${v.S}.
(b) What would your answer be if ${partB}?`,
      ),
      conventions: [ACT, 'The goods are not perishable.'],
      hints: ['Section 54(1): does exercising a lien rescind the contract?', 'Section 54(2): what does a notice of resale add? For part (b), look at Sections 54(2) to 54(4).'],
      working: [{ title: 'Plan the answer', text: 'Provision (Section 54) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
      explanation: `The lien did not rescind the contract, and notice was given, so ${v.S} recovers the shortfall of ${rupees(loss)}. On the changed facts: ${variationConclusion.replace(/^Variation conclusion: /, '')}`,
      steps: [
        {
          text: 'Provision: under Section 54(1), a contract of sale is not rescinded by the mere exercise of a lien or a right of stoppage. Under Section 54(2), where the unpaid seller who has exercised either right gives notice of the intention to resell, and the buyer does not pay or tender the price within a reasonable time, the seller may resell within a reasonable time and recover from the original buyer damages for any loss caused by the breach. The buyer is not entitled to any profit on the resale.',
          marks: 2,
        },
        {
          text: `Facts applied: ${v.S} was unpaid and exercised a lien, which did not end the contract. It gave notice of the resale, ${v.B} did not pay within a reasonable time, and it resold within a reasonable time for ${rupees(resale)}, which is ${rupees(loss)} below the contract price of ${rupees(price)}.`,
          marks: 2,
        },
        { text: `Conclusion: the plea of ${v.B} fails, and ${v.S} can recover ${rupees(loss)} from ${v.B} as damages.`, marks: 1 },
        { text: variation, marks: 1 },
        { text: variationConclusion, marks: 1 },
      ],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const at = t.indexOf('(b)');
    const [price, resale] = rupeesIn(t);
    if (at < 0 || price === undefined || resale === undefined || !(resale < price)) return false;
    const loss = rupees(price - resale);
    const reserved = /expressly reserved/.test(t.slice(at));
    return (
      housePattern(q) &&
      (q.steps[2]?.text ?? '').endsWith(`can recover ${loss} from ${/ to (.+?) for ₹/.exec(t)?.[1] ?? '?'} as damages.`) &&
      (reserved ? /^Variation: under Section 54\(4\)/ : /^Variation: under Section 54\(2\)/).test(q.steps[3]?.text ?? '') &&
      (reserved ? /^Variation conclusion: the contract is rescinded and .+ can still claim the shortfall/ : /^Variation conclusion: .+ cannot recover the shortfall/).test(q.steps[4]?.text ?? '') &&
      (q.steps[4]?.text ?? '').includes(loss)
    );
  },
};

// ---------------------------------------------------------------- c5: remedies against the buyer

export const REMEDY_ASK = 'Which remedy does the seller have against the buyer?';

export const REMEDY_KEY: Record<string, string> = {
  passed: 'A suit for the price, because the property has passed and {B} has wrongfully refused to pay',
  day: 'A suit for the price, because it was payable on a day certain irrespective of delivery',
  nonaccept: 'A suit for damages for non-acceptance, because {B} has wrongfully refused to accept and pay for the goods',
  repudiate: 'A choice: treat the contract as subsisting and wait for the delivery date, or treat it as rescinded and sue for damages now',
  interest: 'A suit for the price, in which the court may also award interest at such rate as it thinks fit from the date the price was payable',
};

const FACTS_START = '{S} agreed to sell {G} to {B} for {P}.';

const DAMAGES_ONLY = err('Only a suit for damages for non-acceptance', 'Forgot the suit for the price.', 'A seller who is within Section 55 may sue for the price itself.');
const NOTHING = err('None, until the goods have been resold', 'Made a resale a condition of suing.', 'Sections 55 and 56 do not require the seller to resell first.');

export const REMEDY_SCENARIOS: McqScenario[] = [
  {
    id: 'passed',
    text: `${FACTS_START} The goods were delivered and accepted, so the property passed to {B}, but {B} wrongfully refuses to pay.`,
    rule: 'Under Section 55(1), where the property has passed to the buyer and the buyer wrongfully neglects or refuses to pay according to the terms of the contract, the seller may sue for the price.',
    wrong: [
      { ...DAMAGES_ONLY, key: true },
      NOTHING,
      err('A right to take the goods back from {B}', 'Thought the seller can undo a completed delivery.', 'Once the property and the goods have gone, the claim is for the price, not the goods.'),
    ],
  },
  {
    id: 'day',
    text: `${FACTS_START} The contract required {B} to pay on 1 March 2026, whatever the date of delivery. The goods have not yet been appropriated to the contract, the property has not passed, and {B} wrongfully refused to pay on 1 March 2026.`,
    rule: 'Under Section 55(2), where the price is payable on a day certain irrespective of delivery and the buyer wrongfully neglects or refuses to pay, the seller may sue for the price although the property has not passed and the goods have not been appropriated.',
    wrong: [
      err('No suit for the price, because the property has not passed', 'Thought a suit for the price always needs the property to have passed.', 'Section 55(2) allows the suit where the price is payable on a day certain irrespective of delivery.', true),
      NOTHING,
      err('Only a right to withhold the goods', 'Stopped at the right against the goods.', 'The seller also has a personal claim against the buyer.'),
    ],
  },
  {
    id: 'nonaccept',
    text: `${FACTS_START} The goods were to be taken from a larger stock, and none has been appropriated, so the property has not passed. No day was fixed for payment apart from delivery. When {S} offered delivery on the agreed date, {B} wrongfully refused to accept the goods.`,
    rule: 'Under Section 56, where the buyer wrongfully neglects or refuses to accept and pay for the goods, the seller may sue for damages for non-acceptance. The property has not passed and no day certain was fixed, so Section 55 does not apply.',
    wrong: [
      err('A suit for the full price, because {B} agreed to buy the goods', 'Sued for the price though the property has not passed.', 'Section 55 needs the property to have passed, or a price payable on a day certain; neither applies.', true),
      NOTHING,
      err('A right to force {B} to take the goods', 'Looked for an order to take the goods.', 'The remedy the Act gives for non-acceptance is damages.'),
    ],
  },
  {
    id: 'repudiate',
    text: `${FACTS_START} Delivery was fixed for 30 June 2026. On 10 May 2026, {B} wrote to {S} that it would not take the goods.`,
    rule: 'Under Section 60, where a party repudiates the contract before the date of delivery, the other may treat the contract as subsisting and wait till that date, or treat it as rescinded and sue for damages for the breach.',
    wrong: [
      err('Nothing until the delivery date, because no breach can happen before then', 'Overlooked repudiation before the due date.', 'Section 60 lets the seller treat the contract as rescinded at once and sue for damages.', true),
      err('A suit for the full price at once', 'Sued for the price on a repudiation.', 'The property has not passed and no price is yet due, so the remedy is damages.'),
      err('Only a right to wait for the delivery date', 'Gave the seller only one of the two choices.', 'Section 60 also allows the seller to treat the contract as rescinded and sue for damages at once.'),
    ],
  },
  {
    id: 'interest',
    text: `${FACTS_START} The goods were delivered, the property passed to {B} and the price fell due on 1 June 2026. {B} wrongfully refused to pay it. The contract says nothing about interest.`,
    rule: 'Under Section 61(2), in the absence of a contract to the contrary, the court may award the seller interest on the price, at such rate as it thinks fit, from the date of the tender of the goods or from the date on which the price was payable.',
    wrong: [
      err('A suit for the price only, because the contract says nothing about interest', 'Thought interest needs an agreement.', 'Section 61(2) lets the court award interest in the absence of a contract to the contrary.', true),
      NOTHING,
      err('A suit for the price, with interest only from the date of the decree', 'Took the wrong starting date.', 'Interest may run from the date of tender of the goods or the date on which the price was payable.'),
    ],
  },
];

export const mcqRemedyTemplate = bankMcq({
  id: 'L14.mcq-remedy',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: REMEDY_ASK,
  scenarios: REMEDY_SCENARIOS,
  key: REMEDY_KEY,
  hints: ['Has the property passed? Was the price payable on a day certain irrespective of delivery?', 'Did the buyer refuse the goods, or repudiate before the date of delivery?'],
});

// ---------------------------------------------------------------- c5: set on the rights together

const SET_ID = 'L14.set-rights-case';
const SET_VERSION = 2;

export const RIGHTS_FACTS =
  '{S} sold {G} to {B} for {P}, with nothing said about credit. The goods are in the godown of {S}. {B} has paid nothing, says it will not take the goods, and is solvent. {S} gives {B} notice of its intention to resell. Answer each part.';

export const RIGHTS_A = '{S} may keep them until the price is paid or tendered';
export const RIGHTS_C = 'A suit for the price, because the property had passed and {B} had wrongfully refused to pay';

export const setRightsCaseTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c5', 'set', 'complex', 4, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const v: Vars = pickVars(rng);
    const price = rng.step(400000, 1500000, 10000);
    v.P = rupees(price);
    const resale = price - rng.step(20000, 150000, 5000);
    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: SET_ID, topicId: 'L14', conceptId: 'c5', difficulty: 'complex' as const, conventions: [], hints: [], working: [] };
    const a = mcqBody(rng, {
      prompt: rich('(a) What right does the seller have over the goods before any resale?'),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'Goods sold without any stipulation as to credit and still with the unpaid seller are subject to a lien under Section 47(1).',
      correct: fill(RIGHTS_A, v),
      errors: [
        err(fill('{S} may stop them in transit', v), 'Used stoppage for goods still with the seller.', 'Stoppage applies only after the seller has parted with possession, and only if the buyer is insolvent.', true),
        err(fill('{S} must deliver them and then sue', v), 'Thought the seller must part with the goods first.', 'Without credit, the seller may keep the goods until paid.'),
        err(fill('{S} has no right over them, because {B} is solvent', v), 'Thought a lien needs an insolvent buyer.', 'Insolvency is a condition of stoppage. Goods sold without credit carry a lien whether or not the buyer is solvent.'),
      ],
    });
    const loss = price - resale;
    const b = numericBody({
      prompt: rich(`(b) ${v.B} does not pay within a reasonable time, and ${v.S} resells the goods within a reasonable time for ${rupees(resale)}. How much can ${v.S} recover from ${v.B} as damages?`),
      conventions: [WHOLE],
      hints: [],
      working: [],
      explanation: `${rupees(price)} − ${rupees(resale)} = ${rupees(loss)}, the loss on the resale after notice.`,
      answer: loss,
      errors: [
        err(price, 'Claimed the whole price as well as keeping the resale proceeds.', 'The goods have been resold, so the claim is for the loss, not for the price.', true),
        err(resale, 'Claimed the resale price.', 'The seller already has the resale price; the loss is the shortfall.'),
      ],
    });
    const c = mcqBody(rng, {
      prompt: rich(fill('(c) Suppose instead that {S} had delivered the goods and {B} had accepted them, but had wrongfully refused to pay. Which remedy would {S} have had?', v)),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'Under Section 55(1), the seller may sue for the price where the property has passed and the buyer wrongfully refuses to pay.',
      correct: fill(RIGHTS_C, v),
      errors: [
        err('Only a suit for damages for non-acceptance', 'Used the remedy for goods refused.', 'The buyer accepted the goods, so the claim is for the price.', true),
        err(fill('A lien on the goods now with {B}', v), 'Claimed a lien without possession.', 'The lien ended when the buyer lawfully obtained possession.'),
        err(fill('A resale of the goods now with {B}', v), 'Claimed a resale after delivery.', 'The right of resale goes with a lien or stoppage, and the seller no longer holds the goods.'),
      ],
    });
    if (a === null || b === null || c === null) return null;
    return {
      prompt: rich(fill(RIGHTS_FACTS, v)),
      conventions: [ACT, 'The goods are not perishable. Nothing has been paid towards the price.'],
      hints: ['First ask where the goods are; that decides which right against the goods is open.', 'Then ask what the seller can claim from the buyer personally.'],
      working: [{ title: 'The rights', text: `Lien over the goods under Section 47(1); then resale after notice under Section 54(2); the loss is ${rupees(price)} − ${rupees(resale)} = ${rupees(loss)}.` }],
      explanation: 'The seller in possession has a lien, may resell after notice and recover the shortfall, and would have had a suit for the price had the goods been delivered and accepted.',
      items: [
        { ...base, ...a, id: id(1), kind: 'mcq', marks: 1 } as McqQuestion,
        { ...base, ...b, id: id(2), kind: 'numeric', marks: 2 } as NumericQuestion,
        { ...base, ...c, id: id(3), kind: 'mcq', marks: 1 } as McqQuestion,
      ],
    };
  },
  verify(q) {
    const v = readBack(RIGHTS_FACTS, q.prompt.text);
    const [a, b, c] = q.items;
    if (v === null || q.items.length !== 3 || a?.kind !== 'mcq' || b?.kind !== 'numeric' || c?.kind !== 'mcq') return false;
    const [price] = rupeesIn(q.prompt.text);
    const [resale] = rupeesIn(b.prompt.text);
    if (price === undefined || resale === undefined || !(resale < price)) return false;
    return mcqOk(a, fill(RIGHTS_A, v)) && Math.abs(b.answer - (price - resale)) < 1e-6 && mcqOk(c, fill(RIGHTS_C, v)) && sumOf(q.items.map((i) => i.marks)) === q.marks;
  },
};

export const resaleTemplates: Template[] = [numResaleTemplate, mcqResaleTemplate, longResaleCaseTemplate, mcqRemedyTemplate, setRightsCaseTemplate] as Template[];
