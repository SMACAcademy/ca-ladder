/**
 * L12 templates on the terms the Act implies: the condition as to title and the condition of
 * correspondence with description (c3: Sections 14(a) and 15), the conditions in a sale by sample
 * (c4: Section 17), the conditions of fitness for purpose, merchantable quality and wholesomeness
 * (c5: Section 16) and the implied warranties (c6: Sections 14(b), 14(c) and 16(3)). Every scenario
 * carries a marker phrase, and the judges re-classify the printed facts by those phrases.
 */
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  byRules,
  caseMcqTemplate,
  err,
  foodLot,
  longTemplate,
  pickFood,
  pickGoods,
  priceOf,
  rupees,
  tf,
  tfTemplate,
  type Cast,
  type McqCase,
  type TfItem,
} from './L12.shared';

const VEHICLES = [
  { a: 'a used scooter', the: 'scooter', min: 30000, max: 70000, step: 1000 },
  { a: 'a used motorcycle', the: 'motorcycle', min: 45000, max: 110000, step: 1000 },
  { a: 'a second-hand car', the: 'car', min: 250000, max: 650000, step: 5000 },
  { a: 'a used delivery van', the: 'van', min: 300000, max: 700000, step: 10000 },
] as const;

const pickVehicle = (rng: Rng) => rng.pick(VEHICLES);
const vehiclePrice = (rng: Rng, v: (typeof VEHICLES)[number]) => rng.step(v.min, v.max, v.step);

const MONTHS = ['two', 'three', 'four', 'five'] as const;

export const BRANDS = ['Vajra', 'Garuda', 'Prabal', 'Surya', 'Kesari', 'Nilam'] as const;
const brandOf = (rng: Rng) => `${rng.pick(BRANDS)} ${rng.pick(['X', 'Z', 'M'])}-${rng.pick([100, 200, 300, 450])}`;

const GRAIN = ['basmati rice', 'Sharbati wheat', 'tur dal', 'Byadgi chillies', 'black pepper'] as const;

// ---------------------------------------------------------------- mcq: the condition as to title (c3)

const titleCases = [
  (c: Cast, rng: Rng): McqCase => {
    const v = pickVehicle(rng);
    const m = rng.pick(MONTHS);
    return {
      text: `${c.s} sells ${v.a} to ${c.b} for ${rupees(vehiclePrice(rng, v))}. ${c.b} uses it for ${m} months. Then the police take it from ${c.b} and return it to ${c.c}, its true owner, from whom it had been stolen before ${c.s} sold it. What can ${c.b} recover from ${c.s}?`,
      correct: `The full price: ${c.s} broke the implied condition as to title, so ${c.b} got nothing for the price.`,
      errors: [
        err(`The price less a charge for the ${m} months’ use.`, 'Set the use of the vehicle against the price.', `${c.b} never received the ownership that was paid for, so there is a total failure of consideration and the whole price is recoverable.`, true),
        err(`Damages only: having used the ${v.the} for ${m} months, ${c.b} has accepted it.`, 'Applied the acceptance rule of Section 13(2) to a seller with no title.', 'A buyer who has to give the goods up to the true owner has received nothing; the price paid is recoverable in full.'),
        err('Nothing: the risk of a defective title lies on the buyer.', 'Thought caveat emptor covers title.', 'Section 14(a) implies a condition that the seller has a right to sell; caveat emptor is about quality, not title.'),
      ],
      working: `Section 14(a): in a sale there is an implied condition that the seller has a right to sell the goods. ${c.s} had no right to sell stolen goods, and ${c.b} lost them to the true owner.`,
      explanation: `The breach of the condition as to title left ${c.b} with nothing, so ${c.b} recovers the full price from ${c.s}.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const food = pickFood(rng);
    const lot = foodLot(rng, food);
    return {
      text: `${c.firm} agrees on 1 June to sell ${lot.qty} ${food.unit} of ${food.name} to ${c.b} for ${rupees(lot.price)}, to be delivered on 1 July. ${c.firm} does not own the goods when the agreement is made, but buys them from a grower on 20 June and delivers them on 1 July. Has ${c.firm} broken the implied condition as to title?`,
      correct: 'No: in an agreement to sell, the seller need only have the right to sell when the property is to pass.',
      errors: [
        err('Yes: the seller must own the goods on the day the agreement is made.', 'Applied the rule for a sale to an agreement to sell.', 'Section 14(a) requires, in an agreement to sell, only that the seller will have the right to sell when the property is to pass.', true),
        err('Yes: agreeing to sell goods one does not own is always a breach of condition.', 'Thought a seller can never deal in goods not yet owned.', 'An agreement to sell future goods is valid; the seller must have the right to sell by the time the property is to pass.'),
        err(`Yes: ${c.b} could have treated the contract as repudiated on 1 June.`, 'Thought the lack of ownership on the date of the agreement is a breach.', 'There was no breach on 1 June, because the right to sell is needed only when the property is to pass.'),
      ],
      working: 'Section 14(a): in an agreement to sell, there is an implied condition that the seller will have a right to sell the goods at the time when the property is to pass.',
      explanation: `${c.firm} had the right to sell by the time the goods were to pass to ${c.b}, so the condition is met.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.s} sells ${goods.a} to ${c.b} for ${rupees(priceOf(rng, goods))}. Neither knows that the ${goods.the} belongs to ${c.c}, who had only lent it to ${c.s}. A week later ${c.c} lawfully takes it back. Which implied term has ${c.s} broken?`,
      correct: 'The implied condition that the seller has a right to sell the goods.',
      errors: [
        err('The implied warranty that the goods are free from any undisclosed charge.', 'Mixed up a lack of title with a charge on the goods.', `${c.s} had no right to sell at all; there is no charge in favour of a lender on goods that ${c.s} owned.`, true),
        err('The implied condition that the goods are of merchantable quality.', 'Looked for a defect in quality.', 'Nothing is wrong with the quality of the goods; the defect is in the seller’s title.'),
        err(`No implied term: ${c.s} acted in good faith.`, 'Thought good faith excuses the seller.', 'The condition as to title is broken whether or not the seller knew of the defect in title.'),
      ],
      working: `Section 14(a): in a sale there is an implied condition that the seller has a right to sell the goods. ${c.s} only had them on loan.`,
      explanation: 'A seller who sells goods belonging to someone else breaks the implied condition as to title.',
    };
  },
];

const judgeTitle = byRules<RegExp>([
  [/return it to .+ its true owner/, /^The full price: /],
  [/does not own the goods when the agreement is made/, /^No: in an agreement to sell/],
  [/who had only lent it to/, /^The implied condition that the seller has a right to sell/],
]);

export const mcqTitleTemplate = caseMcqTemplate({
  id: 'L12.mcq-title',
  conceptId: 'c3',
  difficulty: 'easy',
  cases: titleCases,
  hints: ['Is it a sale or an agreement to sell?', 'Did the seller have the right to sell when it mattered?'],
  judge: judgeTitle,
});

// ---------------------------------------------------------------- mcq: correspondence with description (c3)

const descriptionCases = [
  (c: Cast, rng: Rng): McqCase => {
    const food = pickFood(rng);
    const lot = foodLot(rng, food);
    return {
      text: `${c.b} orders ${lot.qty} ${food.unit} of ${food.name} from ${c.firm} for ${rupees(lot.price)}. ${c.firm} delivers ${food.other} of equally good quality and of the same market price. Which implied term has ${c.firm} broken?`,
      correct: 'The implied condition that the goods shall correspond with the description.',
      errors: [
        err('The implied condition that the goods shall be of merchantable quality.', 'Took a wrong variety as a defect in quality.', `The ${food.other} is of good quality; what is wrong is that it is not ${food.name}.`, true),
        err('The implied warranty of quiet possession.', 'Picked a warranty that has nothing to do with the goods supplied.', 'Nobody has disturbed the buyer’s possession.'),
        err('None: the goods are of the same quality and price, so the buyer has lost nothing.', 'Thought equal value cures a wrong description.', `${c.b} contracted for ${food.name}; goods of another description are not what was bought, whatever their value.`),
      ],
      working: 'Section 15: where goods are sold by description, there is an implied condition that the goods shall correspond with the description.',
      explanation: `${c.b} may reject the ${food.other}, because goods of a different description are not the goods contracted for.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const food = pickFood(rng);
    const lot = foodLot(rng, food);
    return {
      text: `${c.b} buys ${lot.qty} ${food.unit} described as "${food.name}" from ${c.firm} for ${rupees(lot.price)}, after seeing a sample. The bulk delivered matches the sample exactly, but both the sample and the bulk turn out to be ${food.other}. Which implied term has ${c.firm} broken?`,
      correct: 'The implied condition of correspondence with description, which a match with the sample does not satisfy.',
      errors: [
        err('None: the bulk corresponds with the sample, so the seller has performed.', 'Thought a match with the sample is enough in a sale by sample and description.', 'Section 15: in a sale by sample as well as by description, the goods must correspond with the description too.', true),
        err('The implied condition that the bulk shall correspond with the sample in quality.', 'Picked a condition that was in fact met.', 'The bulk matches the sample exactly; the failure is against the description.'),
        err('The implied warranty that the goods are free from any undisclosed charge.', 'Picked a warranty about third-party claims.', 'No third party has any charge on the goods.'),
      ],
      working: 'Section 15: if the sale is by sample as well as by description, it is not sufficient that the bulk of the goods corresponds with the sample if the goods do not also correspond with the description.',
      explanation: `The goods had to be ${food.name}; matching a sample of ${food.other} does not meet the description.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const v = VEHICLES[2];
    return {
      text: `${c.s}, a schoolteacher who does not deal in vehicles, advertises ${v.a} as a "2023 model, diesel" and sells it to ${c.b} for ${rupees(vehiclePrice(rng, v))}. ${c.b} saw only photographs. On delivery ${c.b} finds that it is a 2019 petrol model and refuses to take it. May ${c.b} reject the car?`,
      correct: 'Yes: the car does not correspond with its description, and that condition binds every seller, dealer or not.',
      errors: [
        err('No: the condition of description applies only when the seller deals in goods of that description.', 'Mixed up Section 15 with the dealer requirement of Section 16(2).', 'Section 15 applies to every sale by description; only merchantable quality needs a dealer.', true),
        err(`No: ${c.b} chose the car from the photographs, so let the buyer beware.`, 'Applied caveat emptor to a wrong description.', 'Correspondence with description is an exception to caveat emptor.'),
        err('No: a wrong description gives only a claim for damages.', 'Treated the description as a warranty.', 'Section 15 makes correspondence with description a condition, and the buyer refused the car on delivery.'),
      ],
      working: 'Section 15: in a sale by description, there is an implied condition that the goods correspond with the description, whoever the seller is.',
      explanation: 'A car of a different model year and fuel is not the car described, so the buyer may reject it.',
    };
  },
];

const judgeDescription = byRules<RegExp>([
  [/after seeing a sample/, /^The implied condition of correspondence with description, which/],
  [/of equally good quality and of the same market price/, /^The implied condition that the goods shall correspond with the description\.$/],
  [/who does not deal in vehicles, advertises/, /^Yes: the car does not correspond/],
]);

export const mcqDescriptionTemplate = caseMcqTemplate({
  id: 'L12.mcq-description',
  conceptId: 'c3',
  difficulty: 'easy',
  cases: descriptionCases,
  hints: ['Compare what was described with what was delivered.', 'Quality and description are separate questions.'],
  judge: judgeDescription,
});

// ---------------------------------------------------------------- tf: title and description (c3)

const tfC3Truths = [
  (c: Cast): TfItem => tf(`${c.firm} agrees to sell goods to ${c.b} next month. The implied condition as to title requires only that ${c.firm} will have the right to sell when the property is to pass.`, true, 'Section 14(a): in an agreement to sell, the implied condition is that the seller will have a right to sell the goods at the time when the property is to pass.', 'Applied the rule for a sale to an agreement to sell.', 'The seller need not own the goods on the date of the agreement.'),
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} by sample as well as by description. It is not enough that the bulk corresponds with the sample if the goods do not also correspond with the description.`, true, 'Section 15: in a sale by sample as well as by description, the goods must correspond with both.', 'Thought a match with the sample is enough.', 'The description must be met as well.'),
  (c: Cast): TfItem => tf(`${c.s}, who does not deal in such goods, sells goods to ${c.b} by description. The goods must still correspond with the description.`, true, 'Section 15 implies the condition of correspondence with description in every sale by description, whether or not the seller deals in such goods.', 'Mixed up Section 15 with the dealer requirement of Section 16(2).', 'Only the condition of merchantable quality needs a dealer.'),
];

const tfC3Falsehoods = [
  (c: Cast): TfItem => tf(`${c.s} sold stolen goods to ${c.b}, who later lost them to the true owner. Because the right to sell is only an implied warranty, ${c.b} can claim damages but not the return of the price.`, false, 'Section 14(a) makes the seller’s right to sell an implied condition; a buyer who loses the goods to the true owner may recover the price paid.', 'Treated the right to sell as a warranty.', 'Title is the first implied condition of a contract of sale.'),
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} by sample as well as by description. If the bulk corresponds with the sample, ${c.firm} has performed even though the goods do not correspond with the description.`, false, 'Section 15: in a sale by sample as well as by description, it is not sufficient that the bulk corresponds with the sample if the goods do not also correspond with the description.', 'Thought a match with the sample is enough.', 'The description must be met as well.'),
  (c: Cast): TfItem => tf(`${c.s}, who does not deal in such goods, sells goods to ${c.b} by description. Because ${c.s} is not a dealer, the goods need not correspond with the description.`, false, 'Section 15 implies the condition of correspondence with description in every sale by description, whether or not the seller deals in such goods.', 'Mixed up Section 15 with the dealer requirement of Section 16(2).', 'Only the condition of merchantable quality needs a dealer.'),
];

const judgeTfC3 = byRules<boolean>([
  [/requires only that .+ will have the right to sell when the property is to pass\./, true],
  [/It is not enough that the bulk corresponds with the sample/, true],
  [/has performed even though the goods do not correspond/, false],
  [/The goods must still correspond with the description\./, true],
  [/need not correspond with the description\./, false],
  [/the right to sell is only an implied warranty/, false],
]);

export const tfTitleDescriptionTemplate = tfTemplate({
  id: 'L12.tf-title-description',
  conceptId: 'c3',
  difficulty: 'medium',
  truths: tfC3Truths,
  falsehoods: tfC3Falsehoods,
  hints: ['Recall Section 14(a) on title and Section 15 on description.', 'Which of these conditions depends on the seller being a dealer? Neither does.'],
  judge: judgeTfC3,
});

// ---------------------------------------------------------------- mcq: sale by sample (c4)

const sampleCases = [
  (c: Cast, rng: Rng): McqCase => {
    const food = pickFood(rng);
    const lot = foodLot(rng, food);
    return {
      text: `${c.b} buys ${lot.qty} ${food.unit} of ${food.name} from ${c.firm} for ${rupees(lot.price)} on the basis of a sample. The bulk delivered is of the right variety but of a clearly lower grade than the sample. Which implied condition has ${c.firm} broken?`,
      correct: 'The condition that the bulk shall correspond with the sample in quality.',
      errors: [
        err('None: the buyer saw the sample, so let the buyer beware.', 'Applied caveat emptor to a sale by sample.', 'A sale by sample is an exception to caveat emptor: the bulk must match the sample in quality (Section 17(2)(a)).', true),
        err('The condition of fitness for a particular purpose.', 'Picked a condition the facts do not raise.', 'The buyer made no particular purpose known; the complaint is that the bulk is below the sample.'),
        err('The condition that the goods shall correspond with the description.', 'Took a lower grade as a wrong description.', `The goods are ${food.name}, as described; only their grade falls short of the sample.`),
      ],
      working: 'Section 17(2)(a): in a contract for sale by sample, there is an implied condition that the bulk shall correspond with the sample in quality.',
      explanation: 'A bulk of lower grade than the sample breaks the first condition implied in a sale by sample.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const food = pickFood(rng);
    const lot = foodLot(rng, food);
    return {
      text: `${c.b} buys ${lot.qty} ${food.unit} of ${food.name} from ${c.firm} for ${rupees(lot.price)} on the basis of a sample. ${c.firm} delivers the goods sealed and insists that ${c.b} sign for them and pay before opening any of them. Which implied condition is ${c.firm} denying ${c.b}?`,
      correct: 'The condition that the buyer shall have a reasonable opportunity of comparing the bulk with the sample.',
      errors: [
        err('The condition that the bulk shall correspond with the sample in quality.', 'Assumed the bulk is below the sample.', 'Nothing yet shows that the bulk differs; what is denied is the chance to compare.', true),
        err('None: a buyer who buys by sample must take the goods as delivered.', 'Thought a buyer by sample has no right to check.', 'Section 17(2)(b) gives the buyer a reasonable opportunity of comparing the bulk with the sample.'),
        err('The condition as to title.', 'Picked a condition about ownership.', 'Nothing in the facts questions the seller’s right to sell.'),
      ],
      working: 'Section 17(2)(b): in a contract for sale by sample, there is an implied condition that the buyer shall have a reasonable opportunity of comparing the bulk with the sample.',
      explanation: 'Refusing the buyer any chance to compare the bulk with the sample denies the second condition implied in a sale by sample.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const food = pickFood(rng);
    const lot = foodLot(rng, food);
    return {
      text: `${c.b} buys ${lot.qty} ${food.unit} of ${food.name} from ${c.firm} for ${rupees(lot.price)} on the basis of a sample. The bulk looks exactly like the sample, but a hidden fungus, which only a laboratory test could detect, makes the whole lot unfit for sale. The same hidden fungus is later found in the sample too. Which implied condition has ${c.firm} broken?`,
      correct: 'The condition that the goods are free from any defect making them unmerchantable that a reasonable examination of the sample would not reveal.',
      errors: [
        err('None: the bulk corresponds with the sample, so the seller has performed.', 'Stopped at the first condition of a sale by sample.', 'Section 17(2)(c) also protects the buyer against hidden defects that make the goods unmerchantable.', true),
        err('The condition that the bulk shall correspond with the sample in quality.', 'Picked a condition that was in fact met.', 'The bulk and the sample are alike, fungus and all.'),
        err('None: the buyer examined the sample, so let the buyer beware.', 'Thought examining the sample covers every defect.', 'A reasonable examination of the sample could not reveal a defect that only a laboratory test detects.'),
      ],
      working: 'Section 17(2)(c): in a sale by sample, the goods shall be free from any defect, rendering them unmerchantable, which would not be apparent on reasonable examination of the sample.',
      explanation: 'A hidden defect that makes the goods unsaleable breaks the third condition implied in a sale by sample, even though the bulk matches the sample.',
    };
  },
];

const judgeSample = byRules<RegExp>([
  [/clearly lower grade than the sample/, /^The condition that the bulk shall correspond with the sample in quality\.$/],
  [/insists that .+ sign for them and pay before opening/, /^The condition that the buyer shall have a reasonable opportunity/],
  [/only a laboratory test could detect/, /^The condition that the goods are free from any defect/],
]);

export const mcqSampleTemplate = caseMcqTemplate({
  id: 'L12.mcq-sample',
  conceptId: 'c4',
  difficulty: 'medium',
  cases: sampleCases,
  hints: ['Section 17 implies three conditions in a sale by sample.', 'Match the complaint to one of them: quality against the sample, a chance to compare, or a hidden defect.'],
  judge: judgeSample,
});

// ---------------------------------------------------------------- tf: sale by sample (c4)

const tfC4Truths = [
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} by sample. There is an implied condition that the bulk shall correspond with the sample in quality.`, true, 'Section 17(2)(a) implies that the bulk shall correspond with the sample in quality.', 'Thought a sale by sample carries no implied condition.', 'A sale by sample is an exception to caveat emptor.'),
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} by sample. ${c.b} is entitled to a reasonable opportunity of comparing the bulk with the sample.`, true, 'Section 17(2)(b) implies that the buyer shall have a reasonable opportunity of comparing the bulk with the sample.', 'Thought the buyer must take the goods unseen.', 'The buyer has a right to compare.'),
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} by sample. ${c.firm} is liable for a hidden defect making the goods unmerchantable that a reasonable examination of the sample would not have revealed.`, true, 'Section 17(2)(c) implies that the goods are free from any defect, rendering them unmerchantable, which would not be apparent on reasonable examination of the sample.', 'Thought a match with the sample ends the seller’s duty.', 'Hidden defects are covered by the third condition.'),
];

const tfC4Falsehoods = [
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} by sample. ${c.firm} is liable even for a defect that a reasonable examination of the sample would have revealed.`, false, 'Section 17(2)(c) covers only defects that would not be apparent on reasonable examination of the sample.', 'Thought the seller answers for every defect.', 'A defect the buyer could see in the sample is the buyer’s risk.'),
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} by sample. Once the bulk corresponds with the sample, ${c.b} has no claim even if a hidden defect makes the goods unmerchantable.`, false, 'Section 17(2)(c) implies that the goods are free from any defect, rendering them unmerchantable, which would not be apparent on reasonable examination of the sample.', 'Thought a match with the sample ends the seller’s duty.', 'Hidden defects are covered by the third condition.'),
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} by sample. ${c.firm} may require ${c.b} to accept the goods without any chance of comparing the bulk with the sample.`, false, 'Section 17(2)(b) implies that the buyer shall have a reasonable opportunity of comparing the bulk with the sample.', 'Thought the buyer must take the goods unseen.', 'The buyer has a right to compare.'),
];

const judgeTfC4 = byRules<boolean>([
  [/implied condition that the bulk shall correspond with the sample in quality\./, true],
  [/is entitled to a reasonable opportunity of comparing/, true],
  [/without any chance of comparing/, false],
  [/would not have revealed\./, true],
  [/would have revealed\./, false],
  [/has no claim even if a hidden defect/, false],
]);

export const tfSampleTemplate = tfTemplate({
  id: 'L12.tf-sample',
  conceptId: 'c4',
  difficulty: 'medium',
  truths: tfC4Truths,
  falsehoods: tfC4Falsehoods,
  hints: ['Recall the three conditions Section 17 implies in a sale by sample.'],
  judge: judgeTfC4,
});

// ---------------------------------------------------------------- mcq: fitness for a particular purpose (c5)

const ASK_FIT = 'Is there an implied condition that the goods are fit for the buyer’s purpose?';

const fitnessCases = [
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.b} tells ${c.firm}, a dealer in ${goods.trade}, that ${c.b} needs ${goods.a} ${goods.purpose}, and asks the firm to choose a suitable one. ${c.b} buys the one recommended for ${rupees(priceOf(rng, goods))}. It works well for ordinary use but ${goods.failsPurpose}. ${ASK_FIT}`,
      correct: `Yes: ${c.b} made the purpose known and relied on the dealer’s skill and judgment, so the goods must be reasonably fit for it.`,
      errors: [
        err(`No: ${c.b} chose to buy, so let the buyer beware.`, 'Applied caveat emptor where the buyer relied on the seller.', 'Section 16(1) is an exception to caveat emptor when the buyer makes the purpose known and relies on the seller.', true),
        err('No: the goods work well for ordinary use, so they are of merchantable quality and nothing more is implied.', 'Mixed up fitness for purpose with merchantable quality.', 'Goods may be merchantable and still unfit for the particular purpose the buyer made known.'),
        err(`No: ${c.firm} gave no express promise about the purpose.`, 'Looked only for an express term.', 'The condition is implied by Section 16(1); no express promise is needed.'),
      ],
      working: 'Section 16(1): where the buyer makes known the particular purpose so as to show reliance on the seller’s skill or judgment, and the goods are of a description the seller supplies in the course of business, the goods must be reasonably fit for that purpose.',
      explanation: `All the requirements of Section 16(1) are met, so ${c.b} may treat the unfitness as a breach of condition.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    const brand = brandOf(rng);
    return {
      text: `${c.b} goes to ${c.firm}, a dealer in ${goods.trade}, and asks for "the ${brand}" ${goods.the} by its trade name, mentioning that it is wanted ${goods.purpose}. ${c.firm} supplies exactly that article for ${rupees(priceOf(rng, goods))}. It works well for ordinary use but ${goods.failsPurpose}. ${ASK_FIT}`,
      correct: 'No: it was a sale of a specified article under its trade name, so no condition of fitness for a particular purpose is implied.',
      errors: [
        err(`Yes: ${c.b} told the seller the purpose, so the goods must be fit for it.`, 'Overlooked the trade-name proviso.', 'Under the proviso to Section 16(1), a sale of a specified article under its trade name carries no implied condition as to fitness for any particular purpose.', true),
        err('Yes: a dealer must always supply goods fit for the buyer’s purpose.', 'Thought fitness is implied in every sale by a dealer.', 'Fitness for purpose is implied only when the buyer relies on the seller’s skill or judgment, and never for an article bought by trade name.'),
        err('Yes: a branded article carries an implied condition that it suits every purpose.', 'Thought a brand guarantees every use.', 'The trade name is the very reason no fitness condition is implied.'),
      ],
      working: 'Proviso to Section 16(1): in the case of a contract for the sale of a specified article under its patent or other trade name, there is no implied condition as to its fitness for any particular purpose.',
      explanation: `${c.b} chose the article by its trade name, relying on the brand rather than on the seller, so the risk as to its fitness lies with ${c.b}.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.s}, a furniture dealer who has never dealt in ${goods.trade}, sells ${c.b} ${goods.a} that had been lying in the showroom, for ${rupees(priceOf(rng, goods))}. ${c.b} explains that it is wanted ${goods.purpose}, and ${c.s} says it should do. It works well for ordinary use but ${goods.failsPurpose}. ${ASK_FIT}`,
      correct: `No: such goods are not of a description that it is in the course of ${c.s}’s business to supply, so no condition of fitness is implied.`,
      errors: [
        err(`Yes: ${c.b} made the purpose known, which is enough.`, 'Ignored the requirement about the seller’s business.', 'Section 16(1) also needs goods of a description that it is in the course of the seller’s business to supply.', true),
        err('Yes: every seller impliedly promises that the goods suit the buyer’s purpose.', 'Thought fitness is implied in every sale.', 'Caveat emptor is the general rule; fitness is implied only when Section 16(1) is met in full.'),
        err(`Yes: ${c.s} said it should do, which is an implied condition of fitness.`, 'Took a passing opinion as the implied condition.', 'The implied condition depends on the seller’s business, which is not in such goods.'),
      ],
      working: 'Section 16(1) needs: the purpose made known, reliance on the seller’s skill or judgment, and goods of a description which it is in the course of the seller’s business to supply.',
      explanation: `${c.s} does not deal in such goods, so the implied condition of fitness does not arise and caveat emptor applies.`,
    };
  },
];

const judgeFitness = byRules<RegExp>([
  [/by its trade name, mentioning/, /^No: it was a sale of a specified article under its trade name/],
  [/a furniture dealer who has never dealt in/, /^No: such goods are not of a description/],
  [/asks the firm to choose a suitable one/, /^Yes: \S+ made the purpose known and relied/],
]);

export const mcqFitnessTemplate = caseMcqTemplate({
  id: 'L12.mcq-fitness-for-purpose',
  conceptId: 'c5',
  difficulty: 'medium',
  cases: fitnessCases,
  hints: ['Section 16(1) needs the purpose made known, reliance on the seller, and a seller who supplies such goods in the course of business.', 'Was the article asked for by its trade name?'],
  judge: judgeFitness,
});

// ---------------------------------------------------------------- mcq: merchantable quality and wholesomeness (c5)

const ASK_QUALITY = 'Has the seller broken an implied condition as to quality?';
const SNACKS = ['namkeen', 'chikki', 'khakhra', 'banana chips'] as const;

const qualityCases = [
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.b} orders ${goods.a} from ${c.firm}, a dealer in ${goods.trade}, by its catalogue description, without saying what it is wanted for, and pays ${rupees(priceOf(rng, goods))}. ${c.b} uses it normally, and ${goods.latent}. ${ASK_QUALITY}`,
      correct: 'Yes: goods bought by description from a dealer in such goods must be of merchantable quality, and these are not.',
      errors: [
        err(`No: ${c.b} named no particular purpose, so caveat emptor applies.`, 'Thought merchantable quality needs a purpose made known.', 'Section 16(2) needs only a purchase by description from a dealer in such goods; no purpose need be named.', true),
        err(`No: ${c.firm} did not know of the defect.`, 'Thought the seller must know of the defect.', 'The condition is broken whether or not the seller knew.'),
        err('No: the goods matched their catalogue description.', 'Took correspondence with description as proof of quality.', 'Description and merchantable quality are separate conditions.'),
      ],
      working: 'Section 16(2): where goods are bought by description from a seller who deals in goods of that description, there is an implied condition that the goods shall be of merchantable quality.',
      explanation: 'A machine that fails in normal use from a hidden defect is not of merchantable quality.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const grain = rng.pick(GRAIN);
    const bags = rng.step(40, 200, 10);
    return {
      text: `Before buying, ${c.b} inspects ${bags} bags of ${grain} at the godown of ${c.firm}, a wholesale dealer, opening several bags; damage by insects was plainly visible in every bag opened. ${c.b} buys the lot for ${rupees(bags * rng.step(3000, 6000, 100))} and, after delivery, complains of the insect damage. ${ASK_QUALITY}`,
      correct: `No: ${c.b} examined the goods, and that examination ought to have revealed the insect damage.`,
      errors: [
        err('Yes: goods bought from a dealer must always be of merchantable quality.', 'Overlooked the examination proviso.', 'Under the proviso to Section 16(2), there is no implied condition as regards defects that the buyer’s examination ought to have revealed.', true),
        err(`Yes: ${c.b} opened only some of the bags.`, 'Thought a partial inspection keeps the condition alive.', 'The same damage was plain in every bag opened, so the examination ought to have revealed it.'),
        err(`Yes: ${c.firm} should have pointed out the damage.`, 'Thought the seller must point out visible defects.', 'The seller did nothing to hide the damage; the buyer saw what was there to be seen.'),
      ],
      working: 'Proviso to Section 16(2): if the buyer has examined the goods, there is no implied condition as regards defects which such examination ought to have revealed.',
      explanation: 'The buyer examined the goods and the defect was plain to see, so caveat emptor applies to it.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.b} inspects ${goods.a} in the showroom of ${c.firm}, a dealer in ${goods.trade}, finds nothing wrong and buys it by its catalogue description for ${rupees(priceOf(rng, goods))}. After delivery, ${goods.latent}; the cause lay inside the machine, where no reasonable examination could have found it. ${ASK_QUALITY}`,
      correct: 'Yes: the examination proviso covers only defects that the examination ought to have revealed, and this one was hidden.',
      errors: [
        err('No: a buyer who examines the goods loses the condition of merchantable quality altogether.', 'Read the examination proviso too widely.', 'The proviso removes the condition only as regards defects which the examination ought to have revealed.', true),
        err(`No: ${c.b} chose the goods after inspecting them, so caveat emptor applies.`, 'Applied caveat emptor to a hidden defect.', 'A hidden defect is not one the inspection ought to have revealed, so the condition still applies.'),
        err('No: the defect appeared only after delivery.', 'Thought only defects present at delivery count.', 'The defect lay inside the machine from the start; it merely showed itself later.'),
      ],
      working: 'Section 16(2) with its proviso: goods bought by description from a dealer must be of merchantable quality, except as regards defects the buyer’s examination ought to have revealed.',
      explanation: 'The defect was hidden, so the inspection does not remove the implied condition of merchantable quality.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.c}, who does not deal in such goods, sells a used ${goods.the} to ${c.b} for ${rupees(priceOf(rng, goods))}. ${c.c} knew of no defect, and ${c.b} named no purpose. Soon after the sale, ${goods.latent}. ${ASK_QUALITY}`,
      correct: `No: ${c.c} does not deal in goods of that description, so no condition of merchantable quality is implied.`,
      errors: [
        err('Yes: every seller impliedly promises that the goods are of merchantable quality.', 'Ignored the dealer requirement of Section 16(2).', 'Merchantable quality is implied only when the seller deals in goods of that description.', true),
        err(`Yes: the defect was hidden, so ${c.b} is protected.`, 'Thought a hidden defect is always the seller’s risk.', 'Without a dealer, no condition of quality arises and caveat emptor applies.'),
        err('Yes: the goods were sold by description, which implies merchantable quality from any seller.', 'Mixed up Section 15 with Section 16(2).', 'Section 15 requires correspondence with description, not quality; quality needs a dealer.'),
      ],
      working: 'Section 16(2) needs goods bought by description from a seller who deals in goods of that description. Without that, the general rule of caveat emptor in Section 16 applies.',
      explanation: `${c.c} is not a dealer and made no false statement, so ${c.b} bears the loss.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const snack = rng.pick(SNACKS);
    const packets = rng.step(10, 60, 5);
    return {
      text: `${c.b} buys ${packets} sealed packets of ready-to-eat ${snack} from ${c.firm}, a grocery dealer, for ${rupees(packets * rng.step(40, 120, 5))}. The ${snack} turns out to be contaminated, and the family members who eat it fall ill. ${ASK_QUALITY}`,
      correct: 'Yes: food bought by description from a dealer must be of merchantable quality and wholesome, and this was not.',
      errors: [
        err(`No: the packets were sealed, so ${c.firm} could not have known of the contamination.`, 'Thought the seller must know of the defect.', 'The implied condition is broken whether or not the seller knew or could have found the defect.', true),
        err(`No: ${c.b} did not tell ${c.firm} that the ${snack} was for eating.`, 'Thought the buyer must state an obvious purpose.', 'Eatables are bought to be eaten; they must be wholesome without anything being said.'),
        err(`No: ${c.b} chose the packets, so caveat emptor applies.`, 'Applied caveat emptor to a hidden defect in food from a dealer.', 'Merchantable quality and wholesomeness are exceptions to caveat emptor.'),
      ],
      working: 'Section 16(2): goods bought by description from a dealer in such goods must be of merchantable quality; for eatables this includes being wholesome, that is, fit to eat.',
      explanation: 'Contaminated food is neither merchantable nor wholesome, so the dealer has broken the implied condition.',
    };
  },
];

const judgeQuality = byRules<RegExp>([
  [/plainly visible in every bag opened/, /^No: \S+ examined the goods, and that examination ought to have revealed/],
  [/no reasonable examination could have found it/, /^Yes: the examination proviso covers only/],
  [/who does not deal in such goods, sells a used/, /^No: \S+ does not deal in goods of that description/],
  [/ready-to-eat/, /^Yes: food bought by description from a dealer/],
  [/by its catalogue description, without saying/, /^Yes: goods bought by description from a dealer in such goods/],
]);

export const mcqMerchantableTemplate = caseMcqTemplate({
  id: 'L12.mcq-merchantable-quality',
  conceptId: 'c5',
  difficulty: 'complex',
  version: 2,
  cases: qualityCases,
  hints: ['Section 16(2) needs a purchase by description from a dealer in such goods.', 'If the buyer examined the goods, ask whether that examination ought to have revealed this defect.'],
  judge: judgeQuality,
});

// ---------------------------------------------------------------- tf: quality and fitness (c5)

const tfC5Truths = [
  (c: Cast): TfItem => tf(`${c.b} examined the goods before buying them from ${c.firm}, a dealer. There is no implied condition of merchantable quality as regards defects that the examination ought to have revealed.`, true, 'The proviso to Section 16(2) removes the condition only as regards defects which such examination ought to have revealed.', 'Thought the condition always protects a buyer from a dealer.', 'A buyer who examines takes the risk of the defects that examination would show.'),
  (c: Cast, rng: Rng): TfItem => tf(`${c.b} buys "the ${brandOf(rng)}" by its trade name from ${c.firm}. There is no implied condition as to its fitness for any particular purpose.`, true, 'The proviso to Section 16(1): in a sale of a specified article under its patent or other trade name, there is no implied condition as to its fitness for any particular purpose.', 'Thought a named purpose always brings in the fitness condition.', 'A buyer who chooses by trade name relies on the brand, not the seller.'),
  (c: Cast): TfItem => tf(`The contract between ${c.b} and ${c.firm} contains an express warranty about the goods. That express warranty does not take away a condition implied by the Act unless it is inconsistent with it.`, true, 'Section 16(4): an express warranty or condition does not negative a warranty or condition implied by the Act unless inconsistent with it.', 'Thought express terms always replace implied ones.', 'Implied terms stand beside consistent express terms.'),
  (c: Cast): TfItem => tf(`${c.firm} deals in the goods but does not make them. If ${c.b} makes a particular purpose known and relies on the skill or judgment of ${c.firm}, the goods must be reasonably fit for that purpose.`, true, 'Section 16(1) applies whether or not the seller is the manufacturer or producer, so long as the goods are of a description the seller supplies in the course of business.', 'Thought only a manufacturer is bound.', 'A dealer who supplies such goods is bound too.'),
];

const tfC5Falsehoods = [
  (c: Cast): TfItem => tf(`${c.s}, who does not deal in such goods, sells goods to ${c.b} by description. There is an implied condition that the goods are of merchantable quality.`, false, 'Section 16(2) implies merchantable quality only where the goods are bought by description from a seller who deals in goods of that description.', 'Ignored the dealer requirement.', 'Without a dealer, caveat emptor applies to quality.'),
  (c: Cast): TfItem => tf(`${c.b} never makes known to ${c.firm}, expressly or by implication, the purpose for which the goods are wanted. There is still an implied condition that the goods are fit for that purpose.`, false, 'Section 16(1) implies fitness only where the buyer makes the particular purpose known, expressly or by implication, so as to show reliance on the seller.', 'Thought the seller must guess the purpose.', 'A purpose never made known cannot be relied on.'),
  (c: Cast): TfItem => tf(`The contract between ${c.b} and ${c.firm} contains an express warranty about the goods. That express warranty always takes away every condition implied by the Act.`, false, 'Section 16(4): an express warranty or condition does not negative a warranty or condition implied by the Act unless inconsistent with it.', 'Thought express terms always replace implied ones.', 'Implied terms stand beside consistent express terms.'),
  (c: Cast): TfItem => tf(`${c.b} examined the goods before buying them from ${c.firm}, a dealer. ${c.firm} is therefore free of the condition of merchantable quality even for a hidden defect that no examination could reveal.`, false, 'The proviso to Section 16(2) removes the condition only as regards defects which such examination ought to have revealed; hidden defects remain covered.', 'Read the examination proviso too widely.', 'The proviso is limited to defects the examination ought to have shown.'),
];

const judgeTfC5 = byRules<boolean>([
  [/as regards defects that the examination ought to have revealed\./, true],
  [/even for a hidden defect that no examination could reveal\./, false],
  [/by its trade name from .+ There is no implied condition as to its fitness/, true],
  [/does not take away a condition implied by the Act unless it is inconsistent/, true],
  [/always takes away every condition implied by the Act\./, false],
  [/deals in the goods but does not make them/, true],
  [/who does not deal in such goods, sells goods to .+ There is an implied condition/, false],
  [/never makes known .+ There is still an implied condition/, false],
]);

export const tfQualityFitnessTemplate = tfTemplate({
  id: 'L12.tf-quality-fitness',
  conceptId: 'c5',
  difficulty: 'complex',
  truths: tfC5Truths,
  falsehoods: tfC5Falsehoods,
  hints: ['Recall what each of Section 16(1) and 16(2) needs, and the proviso to each.', 'Section 16(4) deals with express terms.'],
  judge: judgeTfC5,
});

// ---------------------------------------------------------------- long: the implied conditions (c5)

const IMPLIED_PROMPTS = [
  (c: Cast) => `${c.b} is about to buy goods from ${c.firm} under a short written contract that is silent on quality and title. Explain the conditions that the Sale of Goods Act, 1930 implies in such a contract.`,
  (c: Cast) => `${c.b}, a trainee at ${c.firm}, is asked to list and explain the implied conditions in a contract of sale of goods, citing the sections. Write the answer.`,
  (c: Cast) => `"A contract of sale carries more terms than the parties write down." Explain the statement with reference to the implied conditions, as ${c.b} would explain it to the staff of ${c.firm}.`,
];

export const longImpliedConditionsTemplate = longTemplate({
  id: 'L12.long-implied-conditions',
  conceptId: 'c5',
  difficulty: 'medium',
  marks: 5,
  build: (c, rng) => ({
    prompt: rng.pick(IMPLIED_PROMPTS)(c),
    hints: ['Work through Sections 14 to 17 in order.', 'Give each condition its limits: the trade-name proviso, the dealer requirement and the examination proviso.'],
    working: 'Title, description, sample, fitness for purpose, then merchantable quality and wholesomeness: one point each, with its section.',
    explanation: 'The Act implies five kinds of condition: title, correspondence with description, the conditions of a sale by sample, fitness for a purpose made known, and merchantable quality with wholesomeness.',
    steps: [
      { text: 'Title (Section 14(a)): in a sale, the seller has a right to sell the goods; in an agreement to sell, the seller will have that right when the property is to pass.', marks: 1 },
      { text: 'Description (Section 15): the goods must correspond with their description; in a sale by sample as well as by description, they must correspond with both.', marks: 1 },
      { text: 'Sample (Section 17): the bulk must correspond with the sample in quality, the buyer must have a reasonable opportunity of comparing them, and the goods must be free from defects making them unmerchantable that a reasonable examination of the sample would not reveal.', marks: 1 },
      { text: 'Fitness for purpose (Section 16(1)): where the buyer makes the particular purpose known, relying on the skill or judgment of a seller who supplies such goods in the course of business, the goods must be reasonably fit for that purpose; there is no such condition in a sale of a specified article under its trade name.', marks: 1 },
      { text: 'Merchantable quality and wholesomeness (Section 16(2)): goods bought by description from a seller who deals in such goods must be of merchantable quality, and eatables must be wholesome; there is no condition as to defects that the buyer’s examination ought to have revealed.', marks: 1 },
    ],
  }),
  check: () => [/^Title \(Section 14\(a\)\): /, /^Description \(Section 15\): /, /^Sample \(Section 17\): /, /^Fitness for purpose \(Section 16\(1\)\): .*trade name/, /^Merchantable quality and wholesomeness \(Section 16\(2\)\): .*examination/],
});

// ---------------------------------------------------------------- mcq: implied warranties (c6)

const warrantyCases = [
  (c: Cast, rng: Rng): McqCase => {
    const v = VEHICLES[3];
    const charge = rng.step(40000, 150000, 5000);
    return {
      text: `${c.s} sells ${v.a} to ${c.b} for ${rupees(vehiclePrice(rng, v))}. ${c.s} had hypothecated the van to ${c.c}, a lender, and did not tell ${c.b}. ${c.c} demands ${rupees(charge)} from ${c.b} before releasing the van, and ${c.b} pays. What is ${c.b}’s remedy against ${c.s}?`,
      correct: 'Damages, for breach of the implied warranty that the goods are free from any undisclosed charge or encumbrance.',
      errors: [
        err('Rejection of the van, for breach of the implied condition as to title.', 'Took a charge on the goods as a lack of title.', `${c.s} owned the van and had the right to sell it; the undisclosed charge is covered by the warranty in Section 14(c).`, true),
        err(`No remedy: ${c.b} should have checked for charges before buying.`, 'Thought caveat emptor covers undisclosed charges.', 'Section 14(c) protects the buyer against a charge not declared or known before or at the time of the contract.'),
        err('Rejection of the van, for breach of the implied condition of merchantable quality.', 'Took a third-party charge as a defect in quality.', 'Nothing is wrong with the van itself.'),
      ],
      working: 'Section 14(c): there is an implied warranty that the goods are free from any charge or encumbrance in favour of a third party not declared or known to the buyer before or at the time the contract is made. The breach of a warranty gives a claim for damages.',
      explanation: `${c.b} may recover from ${c.s} what was paid to clear the charge, as damages for breach of warranty.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    const correct = rng.pick([
      'That the buyer shall have and enjoy quiet possession of the goods.',
      'That the goods are free from any charge in favour of a third party not declared or known to the buyer.',
    ]);
    return {
      text: `${c.b} is about to buy ${goods.a} from ${c.firm}. Which of these terms does the Act imply as a warranty, not as a condition?`,
      correct,
      errors: [
        err('That the seller has a right to sell the goods.', 'Took the title term as a warranty.', 'The right to sell is an implied condition under Section 14(a).', true),
        err('That the goods shall correspond with their description.', 'Took the description term as a warranty.', 'Correspondence with description is an implied condition under Section 15.'),
        err('That the goods shall be of merchantable quality, if bought by description from a dealer.', 'Took merchantable quality as a warranty.', 'Merchantable quality is an implied condition under Section 16(2).'),
      ],
      working: 'Section 14(b) and (c) imply two warranties: quiet possession, and freedom from undisclosed charges. Title, description, sample, fitness and merchantable quality are implied conditions.',
      explanation: 'Quiet possession and freedom from undisclosed charges are implied warranties; the rest are implied conditions.',
    };
  },
];

const judgeWarranty = byRules<RegExp>([
  [/had hypothecated the van to/, /^Damages, for breach of the implied warranty/],
  [/Which of these terms does the Act imply as a warranty/, /^That the buyer shall have and enjoy quiet possession|^That the goods are free from any charge/],
]);

export const mcqImpliedWarrantyTemplate = caseMcqTemplate({
  id: 'L12.mcq-implied-warranty',
  conceptId: 'c6',
  difficulty: 'easy',
  cases: warrantyCases,
  hints: ['Section 14 gives one implied condition and two implied warranties.', 'A breach of warranty gives damages, not rejection.'],
  judge: judgeWarranty,
});

// ---------------------------------------------------------------- tf: implied warranties (c6)

const tfC6Truths = [
  (c: Cast): TfItem => tf(`In a contract of sale between ${c.firm} and ${c.b}, there is an implied warranty that ${c.b} shall have and enjoy quiet possession of the goods.`, true, 'Section 14(b) implies a warranty that the buyer shall have and enjoy quiet possession of the goods.', 'Took quiet possession as a condition or as no term at all.', 'It is one of the two warranties in Section 14.'),
  (c: Cast): TfItem => tf(`In a contract of sale between ${c.firm} and ${c.b}, there is an implied warranty that the goods are free from any charge in favour of a third party not declared or known to ${c.b} before or at the time of the contract.`, true, 'Section 14(c) implies a warranty that the goods shall be free from any charge or encumbrance in favour of a third party not declared or known to the buyer before or at the time the contract is made.', 'Took freedom from charges as a condition or as no term at all.', 'It is one of the two warranties in Section 14.'),
  (c: Cast): TfItem => tf(`A warranty as to the quality of goods sold by ${c.firm} to ${c.b} may be annexed to the contract by the usage of trade.`, true, 'Section 16(3): an implied warranty or condition as to quality or fitness for a particular purpose may be annexed by the usage of trade.', 'Thought only the parties or the Act can add terms.', 'An established usage of trade can annex such a term.'),
];

const tfC6Falsehoods = [
  (c: Cast): TfItem => tf(`In a contract of sale between ${c.firm} and ${c.b}, the right of ${c.b} to quiet possession of the goods is an implied condition, so any disturbance allows ${c.b} to reject the goods.`, false, 'Section 14(b) makes quiet possession an implied warranty, whose breach gives a claim for damages.', 'Took quiet possession as a condition.', 'It is one of the two warranties in Section 14.'),
  (c: Cast): TfItem => tf(`${c.firm} sold goods to ${c.b}, who knew when contracting that the goods were pledged to a bank. ${c.firm} is liable under the implied warranty against encumbrances for that pledge.`, false, 'Section 14(c) covers only a charge not declared or known to the buyer before or at the time the contract is made.', 'Forgot the limit to charges unknown to the buyer.', 'A buyer who knew of the charge took the goods subject to it.'),
  (c: Cast): TfItem => tf(`No warranty as to the quality of goods sold by ${c.firm} to ${c.b} can be annexed to the contract by the usage of trade.`, false, 'Section 16(3): an implied warranty or condition as to quality or fitness for a particular purpose may be annexed by the usage of trade.', 'Thought only the parties or the Act can add terms.', 'An established usage of trade can annex such a term.'),
];

const judgeTfC6 = byRules<boolean>([
  [/is an implied condition, so any disturbance/, false],
  [/implied warranty that \S+ shall have and enjoy quiet possession/, true],
  [/who knew when contracting that the goods were pledged/, false],
  [/implied warranty that the goods are free from any charge/, true],
  [/^No warranty as to the quality/m, false],
  [/may be annexed to the contract by the usage of trade\./, true],
]);

export const tfImpliedWarrantiesTemplate = tfTemplate({
  id: 'L12.tf-implied-warranties',
  conceptId: 'c6',
  difficulty: 'easy',
  truths: tfC6Truths,
  falsehoods: tfC6Falsehoods,
  hints: ['Section 14(b) and (c) imply two warranties; Section 16(3) lets usage of trade add terms.'],
  judge: judgeTfC6,
});

export const impliedTemplates: Template[] = [
  mcqTitleTemplate,
  mcqDescriptionTemplate,
  tfTitleDescriptionTemplate,
  mcqSampleTemplate,
  tfSampleTemplate,
  mcqFitnessTemplate,
  mcqMerchantableTemplate,
  tfQualityFitnessTemplate,
  longImpliedConditionsTemplate,
  mcqImpliedWarrantyTemplate,
  tfImpliedWarrantiesTemplate,
] as Template[];
