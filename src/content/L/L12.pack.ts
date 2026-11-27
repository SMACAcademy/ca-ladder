/**
 * L12 Conditions and warranties (Sale of Goods Act, 1930): the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary). Stipulations, conditions and warranties (Sections 11
 * and 12), when a condition is treated as a warranty (Section 13), the implied conditions and
 * warranties (Sections 14 to 17) and caveat emptor with its exceptions.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L12';
const ACT = 'Answer under the Sale of Goods Act, 1930.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Stipulations: conditions and warranties',
    oneLiner: 'A condition is essential to the main purpose of the contract and its breach allows repudiation; a warranty is collateral and its breach gives damages only.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'When a condition is treated as a warranty',
    oneLiner: 'A buyer who waives a condition, elects to treat its breach as a warranty, or accepts goods under a contract that is not severable is left with damages.',
    links: ['c1'],
  },
  {
    id: 'c3',
    title: 'Implied conditions: title and description',
    oneLiner: 'The seller must have the right to sell, and goods sold by description must correspond with the description, whoever the seller is.',
    links: ['c1', 'c4', 'c6'],
  },
  {
    id: 'c4',
    title: 'Sale by sample',
    oneLiner: 'The bulk must match the sample in quality, the buyer must be able to compare them, and the goods must be free from hidden defects that make them unmerchantable.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Quality and fitness',
    oneLiner: 'Goods must be fit for a purpose made known to a dealer who is relied on, and goods bought by description from a dealer must be merchantable and, if eatables, wholesome.',
    links: ['c4', 'c7'],
  },
  {
    id: 'c6',
    title: 'Implied warranties',
    oneLiner: 'The buyer is to enjoy quiet possession, the goods are to be free from undisclosed charges, and usage of trade may annex a warranty as to quality.',
    links: ['c3', 'c1'],
  },
  {
    id: 'c7',
    title: 'Caveat emptor and its exceptions',
    oneLiner: 'Let the buyer beware is the general rule on quality and fitness, but the implied conditions, usage of trade and the seller’s fraud take most cases out of it.',
    links: ['c5', 'c4', 'c3'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L12:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `In the story, the contract said the cold-room unit must hold 2 °C for 3,000 kg of produce, and also promised a free wall clock. Which of these two promises is a condition?` },
    conventions: [ACT],
    hints: ['Which promise is the whole reason for the purchase?'],
    working: [{ title: 'Apply the rule', text: 'Section 12(2): a condition is essential to the main purpose. Holding 2 °C for 3,000 kg is why the unit was bought; the clock is a side item.' }],
    explanation: 'The cooling capacity is essential to the main purpose, so it is a condition; the free clock is collateral, so it is a warranty.',
    options: [
      { id: 'a', text: 'The promise about holding 2 °C for 3,000 kg.' },
      { id: 'b', text: 'The promise of the free wall clock.' },
      { id: 'c', text: 'Both, because both are written into the contract.' },
      { id: 'd', text: 'Neither, because neither is called a condition.' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Took the side promise as the essential one.', why: 'A free clock is collateral to the main purpose of buying a cold-room unit.' },
      { value: 'c', mistake: 'Treated every written term as a condition.', why: 'Only a term essential to the main purpose is a condition.', key: true },
      { value: 'd', mistake: 'Went by the label instead of the substance.', why: 'Section 12(4): the construction of the contract decides, not the word used.' },
    ],
  },
  {
    id: 'lesson:L12:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nHad Kaveri Cold Chain used the cold-room unit for five months before finding the fault, it could still have rejected the unit.` },
    conventions: [ACT],
    hints: ['What does keeping and using the goods amount to?'],
    working: [{ title: 'Check the statement', text: 'Using the unit for five months is acceptance; the contract was not severable.' }],
    explanation: 'False. After acceptance under a contract that is not severable, the breach of condition can be treated only as a breach of warranty (Section 13(2)).',
    answer: false,
    reason: 'Under Section 13(2), once the buyer has accepted the goods under a contract that is not severable, the breach of a condition can be treated only as a breach of warranty, so only damages would remain.',
    errors: [{ value: true, mistake: 'Thought the right to reject survives acceptance.', why: 'Acceptance under a contract that is not severable limits the buyer to damages.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The cold room that would not stay cold**',
      `Kaveri Cold Chain, a fruit wholesaler in Nashik, orders a cold-room unit from Deccan Refrigeration for ${r(840000)}. The contract says the unit must hold 2 °C with 3,000 kg of grapes inside, because that is the only reason Kaveri is buying it. It also promises a free wall clock with the company logo.`,
      '',
      'The unit arrives. On the first test it cannot get below 9 °C with a full load, and Kaveri refuses it the same day. The clock never comes either.',
      '',
      'Deccan Refrigeration replies: "Our unit works; it just cools a little less. And you checked the brochure yourself: let the buyer beware." Kaveri’s lawyer answers with three questions. Which promise was essential? Has Kaveri done anything to lose the right to reject? And does the law imply anything the contract did not spell out?',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the label of a term matters so much**',
      'Every promise in a contract of sale is a stipulation, but the remedy for breaking it depends on what kind it is. Break a condition and the buyer may throw back the goods and walk away. Break a warranty and the buyer keeps the goods and claims money.',
      'So the first step in any sale-of-goods case is to classify the term, and the second is to ask whether the buyer has done something (waiving, electing, accepting) that turns a condition into a warranty.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Condition and warranty (Section 12).** A condition is a stipulation essential to the main purpose of the contract; its breach gives a right to treat the contract as repudiated. A warranty is collateral to the main purpose; its breach gives a claim for damages but not a right to reject. Which it is depends on the construction of the contract, and a term may be a condition though called a warranty.',
      '• **Time (Section 11).** Unless the contract shows otherwise, time of payment is not of the essence. Whether any other time, such as a delivery date, is of the essence depends on the terms.',
      '• **Condition treated as warranty (Section 13).** The buyer may waive a condition, or elect to treat its breach as a breach of warranty. Where the contract is not severable and the buyer has accepted the goods, the breach of a condition can be treated only as a breach of warranty, unless the contract says otherwise.',
      '• **Caveat emptor (Section 16).** Let the buyer beware: apart from the exceptions, nothing is implied about quality or fitness. The exceptions are the implied conditions in the table below, usage of trade, and fraud or active concealment by the seller.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The terms the Act implies, unless the contract shows a different intention',
      head: ['Term', 'Section', 'Condition or warranty', 'Limit to watch'],
      rows: [
        ['Seller has a right to sell (in an agreement to sell, will have it when the property is to pass)', 'Section 14(a)', 'Condition', 'Applies to every seller'],
        ['Buyer shall have and enjoy quiet possession', 'Section 14(b)', 'Warranty', 'Damages only'],
        ['Goods free from charges in favour of a third party', 'Section 14(c)', 'Warranty', 'Only charges not declared or known to the buyer'],
        ['Goods correspond with the description (and with both, if by sample and description)', 'Section 15', 'Condition', 'Applies whether or not the seller is a dealer'],
        ['Reasonably fit for a purpose made known', 'Section 16(1)', 'Condition', 'Buyer relies on a seller who supplies such goods; none for an article bought by trade name'],
        ['Merchantable quality (and wholesome, for eatables)', 'Section 16(2)', 'Condition', 'Bought by description from a dealer; none for defects the buyer’s examination ought to have revealed'],
        ['Bulk matches sample; chance to compare; no hidden unmerchantable defect', 'Section 17', 'Condition', 'Hidden means not apparent on reasonable examination of the sample'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked case: answering for Kaveri Cold Chain',
    steps: [
      { title: 'Provision', md: 'Section 12(2): a condition is a stipulation essential to the main purpose; its breach allows the buyer to treat the contract as repudiated. Section 12(3): a warranty is collateral; its breach gives damages only. Section 13 limits the buyer to damages only after waiver, election or acceptance.' },
      { title: 'Facts applied', md: 'Holding 2 °C with 3,000 kg is the whole purpose of the purchase, so it is a condition. Kaveri refused the unit on the day of the test: no waiver, no election, no acceptance. The free clock is collateral, so it is a warranty.' },
      { title: 'Conclusion', md: 'Kaveri may reject the unit and treat the contract as repudiated. For the missing clock alone, Kaveri could claim only damages. The plea of caveat emptor fails, because the express condition was broken.' },
      { title: 'Variation', md: 'Had Kaveri used the unit for five months before complaining, it would have accepted the goods under a contract that is not severable. Section 13(2) would then limit Kaveri to damages.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the Act implies terms at all**',
      'Most buyers do not write down that the seller owns the goods, that rice ordered as basmati will be basmati, or that a machine bought from a dealer will work. The Act writes those terms in for them, so that "let the buyer beware" protects a seller only where the buyer chose on the buyer’s own judgment.',
      'The limits are the other half of the lesson: a buyer who examined the goods, chose by trade name, or bought from someone who does not deal in such goods takes more of the risk.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `L12.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Condition (Section 12(2))', 'A stipulation essential to the main purpose of the contract; its breach gives the buyer a right to treat the contract as repudiated.', `A tractor bought for ${r(780000)} must have a 50 horsepower engine to pull the buyer’s harvester: a condition.`, 'Calling every written term a condition.'),
  card(2, 'c1', 'Warranty (Section 12(3))', 'A stipulation collateral to the main purpose; its breach gives a claim for damages but not a right to reject the goods.', `A free dust cover promised with a ${r(45000)} sewing machine: a warranty.`, 'Rejecting the goods for the breach of a side promise.'),
  card(3, 'c1', 'Does the label decide? (Section 12(4))', 'No. It depends on the construction of the contract; a stipulation may be a condition though called a warranty.', `A "warranty" that a ${r(160000)} generator carries 40 kilowatts, the only load it is bought for, is a condition.`, 'Going by the word the parties used.'),
  card(4, 'c1', 'Time of payment (Section 11)', 'Not of the essence unless a different intention appears from the contract; any other time, such as delivery, depends on the terms.', `Payment of ${r(90000)} made a week late under a contract silent on the point: the seller cannot repudiate.`, 'Treating every time limit as essential, or none.'),
  card(5, 'c2', 'Waiver and election (Section 13(1))', 'The buyer may waive a condition, or elect to treat its breach as a breach of warranty and keep the goods.', `Buyer keeps an under-powered pump and asks for ${r(5000)} compensation: the election is made, and rejection is gone.`, 'Thinking the buyer can later change course and reject.'),
  card(6, 'c2', 'Acceptance of goods (Section 13(2))', 'Where the contract is not severable and the buyer has accepted the goods, the breach of a condition can be treated only as a breach of warranty, unless the contract says otherwise.', `An oven bought for ${r(120000)} and used for four months before the fault is found: damages only.`, 'Thinking delivery alone, rather than acceptance, ends the right to reject.'),
  card(7, 'c3', 'Condition as to title (Section 14(a))', 'In a sale, the seller has a right to sell; in an agreement to sell, the seller will have that right when the property is to pass.', `A stolen scooter sold for ${r(48000)} is taken back by its owner: the buyer recovers the full price.`, 'Taking a charge for the buyer’s use off the price.'),
  card(8, 'c3', 'Sale by description (Section 15)', 'The goods must correspond with the description; if sold by sample as well, they must match both. It applies to every seller.', `Ordered: 100 quintals of basmati rice for ${r(750000)}; delivered: parmal rice of equal value. The buyer may reject.`, 'Thinking equal quality or value cures a wrong description.'),
  card(9, 'c4', 'Sale by sample: three conditions (Section 17)', 'Bulk corresponds with the sample in quality; reasonable opportunity to compare; no defect making the goods unmerchantable that a reasonable examination of the sample would not reveal.', `Tea worth ${r(240000)} bought by sample but delivered at a lower grade: breach of the first condition.`, 'Thinking that seeing a sample puts every risk on the buyer.'),
  card(10, 'c4', 'Sample and description together', 'Matching the sample is not enough if the goods do not also correspond with the description.', `Bulk matches the sample, but both are Assam tea, sold as Darjeeling for ${r(300000)}: breach of Section 15.`, 'Stopping at the match with the sample.'),
  card(11, 'c5', 'Fitness for purpose (Section 16(1))', 'Purpose made known, reliance on the seller’s skill or judgment, and goods the seller supplies in the course of business: the goods must be reasonably fit for that purpose.', `A ${r(28000)} pump chosen by the dealer to lift water four storeys reaches only two: breach of condition.`, 'Thinking a machine that works for ordinary use has met this condition.'),
  card(12, 'c5', 'Trade-name proviso', 'In a sale of a specified article under its patent or other trade name, no condition as to fitness for any particular purpose is implied.', `The buyer insists on "the Garuda Z-300" sprayer, priced at ${r(32000)}, and it clogs with thick coatings: no breach of fitness.`, 'Thinking a purpose mentioned in passing brings the condition back.'),
  card(13, 'c5', 'Merchantable quality and wholesomeness (Section 16(2))', 'Goods bought by description from a dealer in such goods must be merchantable, and eatables wholesome; there is no condition as to defects the buyer’s examination ought to have revealed.', `Contaminated snacks worth ${r(1200)} from a grocer make the family ill: breach, though the packets were sealed.`, 'Expecting the condition from a seller who does not deal in such goods.'),
  card(14, 'c6', 'Implied warranties (Sections 14(b) and 14(c))', 'Quiet possession, and freedom from any charge in favour of a third party not declared or known to the buyer when contracting.', `An undisclosed hypothecation forces the buyer of a van to pay a lender ${r(80000)}: damages for breach of warranty.`, 'Treating a charge on the goods as a lack of title.'),
  card(15, 'c6', 'Usage of trade (Section 16(3)) and express terms (Section 16(4))', 'Usage of trade may annex a condition or warranty as to quality or fitness; an express term does not negative an implied one unless inconsistent with it.', `An express promise that a ${r(60000)} compressor has a one-year service plan does not remove its merchantable quality.`, 'Thinking any express term replaces the implied ones.'),
  card(16, 'c7', 'Caveat emptor (Section 16)', 'Let the buyer beware: apart from the exceptions, there is no implied condition or warranty as to quality or fitness for any particular purpose.', `A buyer picks a ${r(15000)} heater on the buyer’s own judgment for a use never mentioned: the risk is the buyer’s.`, 'Reading the rule as "the seller is never responsible".'),
  card(17, 'c7', 'Exceptions to caveat emptor', 'Fitness for a purpose made known, merchantable quality, description, sample, usage of trade, and fraud or active concealment by the seller.', `A private seller paints over a crack in a ${r(70000)} machine: caveat emptor gives no protection.`, 'Forgetting that a private seller who conceals a defect is liable too.'),
];

// ---------------------------------------------------------------- hand-written questions

const base = (n: number, conceptId: string, kind: Question['kind'], difficulty: Question['difficulty'], marks: number) => ({
  id: `hw:${T}:${String(n).padStart(2, '0')}`,
  templateId: 'handwritten',
  topicId: T,
  conceptId,
  kind,
  difficulty,
  marks,
});

const handwritten: Question[] = [
  {
    ...base(1, 'c1', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nA term that the contract between Sunita Rao and Malabar Stores calls a "warranty" can never be treated as a condition.` },
    conventions: [ACT],
    hints: ['What does Section 12(4) say about labels?'],
    working: [{ title: 'Check the statement', text: 'Section 12(4): a stipulation may be a condition though called a warranty in the contract.' }],
    explanation: 'False. The construction of the contract, not the label, decides whether a term is a condition or a warranty.',
    answer: false,
    reason: 'Under Section 12(4), whether a stipulation is a condition or a warranty depends on the construction of the contract, and a stipulation may be a condition though called a warranty.',
    errors: [{ value: true, mistake: 'Went by the label the parties used.', why: 'The substance of the term decides.', key: true }],
  },
  {
    ...base(2, 'c6', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Which of these terms is implied in a contract of sale as a warranty, not as a condition?' },
    conventions: [ACT],
    hints: ['Section 14 gives one condition and two warranties.'],
    working: [{ title: 'Apply the rule', text: 'Section 14(b): quiet possession is an implied warranty. Title, description and merchantable quality are implied conditions.' }],
    explanation: 'The buyer’s right to have and enjoy quiet possession is an implied warranty.',
    options: [
      { id: 'a', text: 'That the seller has a right to sell the goods.' },
      { id: 'b', text: 'That the buyer shall have and enjoy quiet possession of the goods.' },
      { id: 'c', text: 'That the goods correspond with their description.' },
      { id: 'd', text: 'That goods bought by description from a dealer are of merchantable quality.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took the title term as a warranty.', why: 'The right to sell is an implied condition under Section 14(a).', key: true },
      { value: 'c', mistake: 'Took the description term as a warranty.', why: 'Correspondence with description is an implied condition under Section 15.' },
      { value: 'd', mistake: 'Took merchantable quality as a warranty.', why: 'Merchantable quality is an implied condition under Section 16(2).' },
    ],
  },
  {
    ...base(3, 'c3', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Harpreet Gill orders 60 bags of "Sona Masoori rice" from Godavari Traders for ${r(198000)}. Godavari Traders delivers 60 bags of a different variety of rice, of equal quality and price. Can Harpreet reject the rice?` },
    conventions: [ACT],
    hints: ['Compare what was described with what was delivered.'],
    working: [{ title: 'Apply the rule', text: 'Section 15: goods sold by description must correspond with the description. Another variety is not Sona Masoori rice.' }],
    explanation: 'Yes. The goods do not correspond with the description, which is an implied condition, so Harpreet may reject them.',
    options: [
      { id: 'a', text: 'Yes: the rice does not correspond with its description, which is an implied condition.' },
      { id: 'b', text: 'No: the rice is of equal quality, so it is of merchantable quality.' },
      { id: 'c', text: 'No: the price is the same, so Harpreet has suffered no loss.' },
      { id: 'd', text: 'No: a wrong variety gives only a claim for damages.' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Took a wrong variety as a question of quality.', why: 'Description and quality are separate conditions; the description is broken.', key: true },
      { value: 'c', mistake: 'Thought equal value cures a wrong description.', why: 'The buyer contracted for a particular description, whatever the value of what came.' },
      { value: 'd', mistake: 'Treated the description as a warranty.', why: 'Section 15 makes correspondence with description a condition.' },
    ],
  },
  {
    ...base(4, 'c2', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nAnil Kumar bought a printing machine from Konark Sales in a single delivery, used it for six months and then found that it could not print the paper size the contract made essential. The contract says nothing on the point. Anil can now claim damages but cannot reject the machine.` },
    conventions: [ACT],
    hints: ['Has Anil accepted the goods under a contract that is not severable?'],
    working: [{ title: 'Check the statement', text: 'The term was a condition, but Anil accepted the machine by using it for six months under a contract that is not severable.' }],
    explanation: 'True. Section 13(2) limits Anil to treating the breach of condition as a breach of warranty.',
    answer: true,
    reason: 'Under Section 13(2), where the contract is not severable and the buyer has accepted the goods, the breach of a condition can be treated only as a breach of warranty, so Anil may claim damages but not reject.',
    errors: [{ value: false, mistake: 'Thought a breach of condition always allows rejection.', why: 'Acceptance under a contract that is not severable ends the right to reject.', key: true }],
  },
  {
    ...base(5, 'c4', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Rekha Pillai buys 40 bags of cumin seed from Sahyadri Agencies for ${r(320000)} on the basis of a sample. On delivery, Sahyadri Agencies insists that Rekha sign for the sealed bags and pay before opening any of them. Which implied condition is Sahyadri Agencies denying Rekha?` },
    conventions: [ACT],
    hints: ['Section 17 implies three conditions in a sale by sample.'],
    working: [{ title: 'Apply the rule', text: 'Section 17(2)(b): the buyer shall have a reasonable opportunity of comparing the bulk with the sample.' }],
    explanation: 'Refusing Rekha any chance to compare the bulk with the sample denies the second condition implied in a sale by sample.',
    options: [
      { id: 'a', text: 'That the bulk shall correspond with the sample in quality.' },
      { id: 'b', text: 'That the buyer shall have a reasonable opportunity of comparing the bulk with the sample.' },
      { id: 'c', text: 'That the seller has a right to sell the goods.' },
      { id: 'd', text: 'None: a buyer by sample must take the goods as delivered.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Assumed the bulk is below the sample.', why: 'Nothing yet shows the bulk differs; the chance to compare is what is denied.', key: true },
      { value: 'c', mistake: 'Picked a condition about ownership.', why: 'Nothing questions the seller’s right to sell.' },
      { value: 'd', mistake: 'Thought a buyer by sample has no right to check.', why: 'Section 17(2)(b) gives that right.' },
    ],
  },
  {
    ...base(6, 'c5', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nVijay Menon asks Lotus Enterprises for "the Surya M-200" water heater by its trade name, mentioning that it is for a hotel kitchen. If it cannot meet the kitchen’s needs, Lotus Enterprises has broken the implied condition of fitness for purpose.` },
    conventions: [ACT],
    hints: ['Look at the proviso to Section 16(1).'],
    working: [{ title: 'Check the statement', text: 'A specified article bought under its trade name carries no implied condition as to fitness for any particular purpose.' }],
    explanation: 'False. The trade-name proviso to Section 16(1) applies, so no condition of fitness is implied.',
    answer: false,
    reason: 'Under the proviso to Section 16(1), in a sale of a specified article under its patent or other trade name, there is no implied condition as to its fitness for any particular purpose.',
    errors: [{ value: true, mistake: 'Overlooked the trade-name proviso.', why: 'Buying by trade name means relying on the brand, not the seller.', key: true }],
  },
  {
    ...base(7, 'c7', 'mcq', 'complex', 1),
    kind: 'mcq',
    prompt: { text: `Nisha Batra, who does not deal in machinery, sells a used lathe to Rahul Desai for ${r(85000)}. Before the sale, Nisha welded over a crack in its bed and painted the joint so that Rahul would not notice. The crack reopens a month later. Nisha pleads caveat emptor. Is the plea valid?` },
    conventions: [ACT],
    hints: ['Does caveat emptor protect a seller who hides a defect?'],
    working: [{ title: 'Apply the rule', text: 'Caveat emptor does not apply where the seller actively conceals a defect or is guilty of fraud.' }],
    explanation: 'No. Nisha actively concealed the crack, which takes the case out of caveat emptor, even though Nisha is not a dealer.',
    options: [
      { id: 'a', text: 'Yes: Nisha does not deal in machinery, so no condition of quality is implied.' },
      { id: 'b', text: 'No: Nisha actively concealed the defect, and caveat emptor does not protect such a seller.' },
      { id: 'c', text: 'Yes: Rahul could have inspected the lathe more closely.' },
      { id: 'd', text: 'Yes: Rahul named no particular purpose.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Stopped at the dealer requirement of Section 16(2).', why: 'Active concealment is an exception to caveat emptor whoever the seller is.', key: true },
      { value: 'c', mistake: 'Blamed the buyer for missing a hidden defect.', why: 'The defect was deliberately hidden from inspection.' },
      { value: 'd', mistake: 'Looked only for fitness for purpose.', why: 'The exception here is concealment, not a purpose made known.' },
    ],
  },
  {
    ...base(8, 'c5', 'long', 'complex', 7),
    kind: 'long',
    prompt: {
      text: `Farida Shaikh buys 20 kg of cashew nuts, described in the price list as "W240 grade, fresh", from Aravalli Agencies, a dry-fruit dealer, for ${r(19000)}. The nuts were packed in sealed tins, and Farida did not open any before buying. Mould inside the tins makes the family members who eat the nuts ill. Aravalli Agencies says it could not have known, as the tins were sealed.\n\nAdvise Farida. What would be your answer if Farida had opened the tins in the shop, and the mould had been plainly visible?`,
    },
    conventions: [ACT],
    hints: ['Name the implied condition that covers food bought by description from a dealer, with its section and proviso.', 'Apply it, conclude, then do the same for the changed facts.'],
    working: [{ title: 'Plan the answer', text: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.' }],
    explanation: 'Aravalli Agencies has broken the implied condition of merchantable quality and wholesomeness, and is liable though it did not know. On the changed facts: the examination proviso would apply and Farida would bear the loss.',
    steps: [
      { text: 'Provision: Under Section 16(2), where goods are bought by description from a seller who deals in goods of that description, there is an implied condition that the goods are of merchantable quality, which for eatables includes being wholesome; but if the buyer has examined the goods, there is no implied condition as regards defects that the examination ought to have revealed.', marks: 2 },
      { text: 'Facts applied: Farida bought the nuts by description from a dealer in dry fruit, without examining them. Mouldy nuts that make people ill are neither merchantable nor wholesome, and the seller’s lack of knowledge does not matter.', marks: 2 },
      { text: 'Conclusion: Aravalli Agencies has broken the implied condition, and Farida may recover the price and damages for the illness caused.', marks: 1 },
      { text: 'Variation: If Farida had opened the tins and the mould had been plainly visible, the examination ought to have revealed the defect, so the proviso to Section 16(2) would apply.', marks: 1 },
      { text: 'Variation conclusion: There would be no implied condition as to the mould; caveat emptor would apply and Farida would bear the loss.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: conditions, warranties and caveat emptor'),
  cardsLevel(T, 2, 'Cards: the terms and their sections'),
  questionLevel(T, 3, 'recognition', 'Condition, warranty or implied term?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'Remedies and time', 8, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2'],
    handwrittenIds: hw(4),
  }),
  questionLevel(T, 5, 'guided', 'Title, description and sample', 6, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c3', 'c4'],
    handwrittenIds: hw(3, 5),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Fitness and merchantable quality', 6, 0.7, {
    templateIds: ['L12.mcq-fitness-for-purpose', 'L12.mcq-merchantable-quality', 'L12.tf-quality-fitness', 'L12.mcq-implied-warranty', 'L12.tf-implied-warranties'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 7, 'medium', 'Let the buyer beware', 6, 0.7, {
    templateIds: ['L12.mcq-caveat-emptor-exception', 'L12.tf-caveat-emptor', 'L12.mcq-caveat-emptor-applies'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 8, 'complex', 'Harder cases', 6, 0.7, {
    kinds: ['mcq', 'tf', 'set'],
    difficulty: ['complex'],
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Case answers', 2, 0.6, {
    templateIds: ['L12.long-case-remedy', 'L12.long-case-caveat-emptor', 'L12.set-case-remedy', 'L12.set-case-caveat-emptor', 'L12.long-implied-conditions', 'L12.long-caveat-emptor-exceptions'],
    handwrittenIds: hw(8),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Stipulation', definition: 'A term of a contract of sale; it is either a condition or a warranty.' },
  { term: 'Condition', definition: 'A stipulation essential to the main purpose of the contract, whose breach gives a right to treat the contract as repudiated (Section 12(2)).' },
  { term: 'Warranty', definition: 'A stipulation collateral to the main purpose of the contract, whose breach gives a claim for damages but not a right to reject the goods (Section 12(3)).' },
  { term: 'Repudiation', definition: 'Treating the contract as at an end: the buyer rejects the goods and need not pay, or recovers the price paid.' },
  { term: 'Waiver', definition: 'The buyer giving up a condition that the seller was to fulfil (Section 13(1)).' },
  { term: 'Severable contract', definition: 'A contract whose goods are delivered and paid for in separate parts, each treated on its own; acceptance of one part does not bind the buyer as to the others.' },
  { term: 'Implied term', definition: 'A condition or warranty that the Act reads into a contract of sale unless the circumstances show a different intention.' },
  { term: 'Sale by description', definition: 'A sale in which the buyer relies on a description of the goods, such as a variety, grade, model or catalogue entry.' },
  { term: 'Sale by sample', definition: 'A sale in which a term of the contract, express or implied, makes the sample the standard for the bulk (Section 17).' },
  { term: 'Merchantable quality', definition: 'Fit to be sold under the description used, and fit for the ordinary use of such goods, without hidden defects.' },
  { term: 'Wholesomeness', definition: 'For eatables, being fit to eat; part of the condition of merchantable quality.' },
  { term: 'Trade name', definition: 'The patent or brand name under which a specified article is bought; buying by it removes the implied condition of fitness for a particular purpose.' },
  { term: 'Encumbrance', definition: 'A charge on goods in favour of a third party, such as a pledge or hypothecation to a lender.' },
  { term: 'Caveat emptor', definition: 'Let the buyer beware: apart from the exceptions in the Act, the seller gives no implied promise as to quality or fitness.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U3',
    unitTitle: 'The Sale of Goods Act, 1930',
    title: 'Conditions and warranties',
    summary:
      'Conditions and warranties and the remedy for breaking each, stipulations as to time, when a condition is treated as a warranty, the implied conditions as to title, description, sample, fitness and merchantable quality, the implied warranties, and caveat emptor with its exceptions.',
    order: 12,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
