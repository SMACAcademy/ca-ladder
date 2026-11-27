/**
 * L11 Sale of goods: formation of the contract: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). What a contract of sale is and how it is made (Sections 4 and 5),
 * sale against agreement to sell, what counts as goods and their kinds (Sections 2 and 6), sale against
 * hire purchase and bailment, the price (Sections 2(10), 9 and 10), perishing goods (Sections 7 and 8), and
 * the other terms the Act defines.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L11';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const SGA = 'Answer under the Sale of Goods Act, 1930.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const RISK_SILENT = 'The contract says nothing separate about risk, so the risk goes with the ownership.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'The contract of sale',
    oneLiner: 'A contract by which a seller transfers or agrees to transfer the property in goods to a buyer for a money price, made by offer and acceptance, in any form, with delivery and payment at any time agreed.',
    links: ['c2', 'c3', 'c6'],
  },
  {
    id: 'c2',
    title: 'Sale and agreement to sell',
    oneLiner: 'Under a sale the property passes by the contract itself; under an agreement to sell it is to pass at a future time or on a condition, and the agreement becomes a sale when that happens.',
    links: ['c1', 'c7'],
  },
  {
    id: 'c3',
    title: 'What counts as goods',
    oneLiner: 'Every kind of movable property except actionable claims and money, including stock and shares, growing crops, grass and things attached to land that are to be severed.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c4',
    title: 'Existing, future and contingent goods',
    oneLiner: 'Existing goods are specific, ascertained or unascertained; future goods are made or acquired after the contract; contingent goods depend on an uncertain event; a present sale of future goods is only an agreement to sell.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c5',
    title: 'Sale, hire purchase and bailment',
    oneLiner: 'A sale passes ownership; a bailment passes possession for a purpose; a hire purchase is a bailment with an option to buy, so the hirer is a bailee until the last instalment.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c6',
    title: 'The price',
    oneLiner: 'The price may be fixed by the contract, in an agreed manner or by the course of dealing, and otherwise is a reasonable price; a failed third-party valuation avoids the agreement, subject to goods already taken and to fault.',
    links: ['c1'],
  },
  {
    id: 'c7',
    title: 'Perishing of goods',
    oneLiner: 'Specific goods lost before the contract, without the seller knowing, make it void; specific goods lost without fault after an agreement to sell, before the risk passes, avoid the agreement; specific future goods lost without fault end the contract as a supervening impossibility.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c8',
    title: 'Terms the Act defines',
    oneLiner: 'Delivery is the voluntary transfer of possession, actual, constructive or symbolic; a document of title lets its holder transfer or receive the goods; property means ownership; and the Act also defines mercantile agent, insolvent, deliverable state and quality.',
    links: ['c1', 'c2'],
  },
];

// ---------------------------------------------------------------- the worked example

/** Kaveri Cycles: the figures quoted in the lesson, checked by the pack test. */
export const EXAMPLE = {
  vanPrice: 480000,
  advance: 60000,
  boxes: 50,
  boxesDelivered: 30,
  reasonable: 1200,
  asked: 1500,
  pay: 36000,
  wholeLot: 60000,
  askedOnPart: 45000,
} as const;

const X = EXAMPLE;

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L11:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `In the worked example, Kaveri Cycles took ${X.boxesDelivered} of the ${X.boxes} boxes of spare parts and fitted them to its cycles before the valuer withdrew. The seller had hoped for ${r(X.asked)} a box; a reasonable price is ${r(X.reasonable)} a box. How much must Kaveri Cycles pay for the parts?`,
    },
    conventions: [SGA, WHOLE_RUPEES],
    hints: ['The agreement is avoided, but goods delivered and appropriated are paid for at a reasonable price.'],
    working: [{ title: 'Boxes taken × reasonable price', text: `${X.boxesDelivered} × ${r(X.reasonable)} = ${r(X.pay)}` }],
    explanation: `Under the proviso to Section 10(1), the buyer pays a reasonable price for the goods delivered and appropriated: ${r(X.pay)}.`,
    unit: 'rupees',
    answer: X.pay,
    tolerance: 0,
    display: r(X.pay),
    errors: [
      { value: X.wholeLot, mistake: 'Charged for all the boxes.', why: 'The boxes not delivered are outside the proviso; the agreement is avoided for them.', key: true },
      { value: X.askedOnPart, mistake: 'Used the rate the seller hoped for.', why: 'The proviso says a reasonable price.' },
    ],
  },
  {
    id: 'lesson:L11:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nIn the worked example, Kaveri Cycles must still pay for the van, because it had agreed to buy that van before the lightning struck.`,
    },
    conventions: [SGA, RISK_SILENT],
    hints: ['Had the ownership passed when the lightning struck? Was anyone at fault?'],
    working: [{ title: 'Check the statement', text: 'The ownership was to pass on Friday, the loss came on Thursday, and nobody was at fault, so Section 8 applies.' }],
    explanation: 'False. The van was specific, it perished without fault, and the risk had not passed, so the agreement is avoided.',
    answer: false,
    reason: 'Under Section 8, an agreement to sell specific goods is avoided if they perish without the fault of the seller or buyer before the risk passes to the buyer.',
    errors: [{ value: true, mistake: 'Put the risk on the buyer from the date of the agreement.', why: 'The risk goes with the ownership, and the ownership had not passed.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One busy week at Kaveri Cycles**',
      `Farida Sheikh runs Kaveri Cycles in Mysuru. On Monday the shop agrees to buy a particular used delivery van from a local dealer for ${r(X.vanPrice)}, pays ${r(X.advance)} in advance, and agrees that the van becomes the shop’s on Friday. It orders twenty cargo tricycles that a workshop will build next month. It agrees to take ${X.boxes} boxes of spare parts at a price a named valuer will fix. And it takes a display rack on hire purchase.`,
      '',
      `On Thursday lightning destroys the van. The valuer withdraws, after ${X.boxesDelivered} boxes have already been fitted to cycles. And two months later, short of cash, Farida wants to hand back the rack.`,
      '',
      'Who loses the van, and what happens to the advance? What is the price of the parts? Does the shop own the tricycles yet, or the rack? This topic answers each question.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the Act separates a sale from an agreement to sell**',
      'A contract can be made today and the ownership can move later. Between those two moments someone has to carry the loss if the goods burn, and someone has to be able to deal with them as owner.',
      'So the first question in almost every dispute over goods is the same: has the ownership passed yet?',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Scope.** The Act came into force on 1 July 1930 and deals only with movable property; land and houses are outside it. The Indian Contract Act, 1872 goes on applying to a contract of sale, except where it is inconsistent with the Act (Section 3).',
      '• **Contract of sale (Sections 4 and 5).** A seller transfers or agrees to transfer the property in goods to a different person, the buyer, for a price. It is made by offer and acceptance, in writing, orally, partly each way, or by conduct, and delivery and payment may be at once, by instalments or later. Goods for goods alone are a barter, but a price paid partly in money and partly in goods is a sale. Where no goods are sold, and the substance is skill and labour, the contract is one for work and labour.',
      '• **Sale or agreement to sell (Section 4).** If the ownership passes under the contract, it is a sale. If it is to pass at a future time or on a condition, it is an agreement to sell, and it becomes a sale when that time arrives or the condition is met. Unless agreed otherwise, the risk goes with the ownership (Section 26).',
      '• **Goods (Section 2(7)).** Every kind of movable property except actionable claims and money, and including stock and shares, growing crops, grass and things attached to the land that are to be severed. Goods may be tangible or intangible: goodwill, copyrights, patents, trade marks, gas, steam, water, electricity and a decree of a court all count.',
      '• **Kinds of goods (Section 6).** Existing goods may be specific (identified at the contract), ascertained (identified afterwards) or unascertained. Future goods are made or acquired after the contract. Contingent goods depend on an event that may not happen.',
      '• **Hire purchase and bailment.** Neither passes ownership at the start. A hirer has an option to buy and stays a bailee until the last instalment.',
      '• **Price (Sections 2(10), 9 and 10).** A price is money. It is fixed by the contract, in an agreed manner or by the course of dealing; failing those, the buyer pays a reasonable price.',
      '• **Perishing (Sections 7 and 8).** These two sections deal with specific goods lost before the contract, and lost after an agreement to sell but before the risk passes. Where future goods are specific, as a crop from a named field is, their loss without fault is a supervening impossibility, and the contract becomes void.',
      '• **Other terms.** Delivery is the voluntary transfer of possession (Section 2(2)), and it may be actual, constructive or symbolic. A document of title (Section 2(4)), such as a railway receipt, lets its holder transfer or receive the goods. Property means the general property, or ownership, and not merely a special property (Section 2(11)).',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Sale, agreement to sell and hire purchase',
      head: ['Point', 'Sale', 'Agreement to sell', 'Hire purchase'],
      rows: [
        ['Ownership', 'Passes under the contract', 'Passes at a future time or on a condition', 'Passes on the last instalment'],
        ['Person taking the goods', 'Owner', 'Owner only when it becomes a sale', 'Bailee until the last instalment'],
        ['Accidental loss, unless agreed otherwise', 'Falls on the buyer', 'Falls on the seller', 'Falls on the owner, if the hirer took due care'],
        ['If the money is not paid', 'Seller sues for the price', 'Seller claims damages only, unless the price was payable on a stated date', 'Owner takes the goods back and keeps what was paid'],
        ['Can the taker end the deal by returning the goods?', 'No', 'No', 'Yes'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Deciding what the loss of goods does to a contract',
    steps: [
      { title: 'Are the goods specific?', md: 'If any goods of the description will do, Sections 7 and 8 do not apply, and the seller must still deliver. If they are specific future goods, such as a crop from a named field, their loss without fault makes the contract void as a supervening impossibility.' },
      { title: 'Lost before or after the contract?', md: 'Before: go to Section 7. After: go to Section 8.' },
      { title: 'Section 7: did the seller know?', md: 'If the seller did not know, the contract is void. A seller who knew cannot rely on the section, and must compensate the buyer (Section 56 of the Indian Contract Act, 1872).' },
      { title: 'Section 8: has the risk passed, and was anyone at fault?', md: 'If the risk is still with the seller and nobody is at fault, the agreement is avoided, and any advance goes back (Section 65 of the Indian Contract Act, 1872). If the risk has passed, the buyer bears the loss. A party at fault is liable.' },
    ],
  },
  {
    type: 'example',
    title: 'Kaveri Cycles',
    md: [
      `The van was a particular article, so the goods were specific. The ownership was to pass on Friday, so on Thursday the contract was an agreement to sell and the risk was with the dealer. Nobody was at fault, so Section 8 avoids the agreement: Kaveri Cycles owes nothing and gets back its advance of ${r(X.advance)} under Section 65 of the Indian Contract Act, 1872.`,
      'The tricycles are future goods, so the order is an agreement to sell, whatever words it uses, and the shop owns none of them yet.',
      `The parts were to be priced by a valuer who did not act, so Section 10(1) avoids the agreement. The ${X.boxesDelivered} boxes already fitted were delivered and appropriated, so the shop pays a reasonable price for them: ${X.boxesDelivered} × ${r(X.reasonable)} = ${r(X.pay)}.`,
      'The rack belongs to the hire purchase company until the last instalment, so the shop may hand it back, owes no more, and cannot ask for what it has paid.',
    ].join('\n'),
    table: {
      head: ['Item', 'Provision', 'Result'],
      rows: [
        ['Van', 'Sections 8 and 65', `Agreement avoided; advance of ${r(X.advance)} returned`],
        ['Tricycles', 'Section 6(3)', 'Agreement to sell'],
        ['Spare parts', 'Section 10(1) and its proviso', `Pay ${r(X.pay)} for the ${X.boxesDelivered} boxes`],
        ['Display rack', 'Hire purchase terms', 'May be returned; nothing more is due'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'why',
    md: [
      '**Why the Act treats the two perishing cases differently**',
      'Under Section 7 the goods were already gone, so the parties made a contract about something that did not exist, and there was never anything to sell. Under Section 8 the contract was good when it was made, and a later accident ends it because neither party caused the loss and the seller still carried the risk.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const cards: Card[] = [
  {
    id: 'L11-k01',
    conceptId: 'c1',
    front: 'What is a contract of sale of goods?',
    back: 'A contract by which the seller transfers or agrees to transfer the property in goods to the buyer for a price (Section 4(1)). There must be two different persons, a seller and a buyer. It may be absolute or conditional, and it may be between one part-owner and another.',
    example: `Two brothers jointly own a tempo; one buys the other’s share for ${r(150000)}: a contract of sale.`,
    usualMistake: 'Thinking a part-owner cannot buy from another part-owner.',
  },
  {
    id: 'L11-k02',
    conceptId: 'c1',
    front: 'How is a contract of sale made?',
    back: 'By an offer to buy or sell goods for a price and its acceptance (Section 5(1)). Subject to any other law, it may be in writing, by word of mouth, partly each way, or implied from conduct (Section 5(2)). Delivery and payment may be immediate, by instalments or postponed.',
    example: `Picking a kettle of ${r(1800)} from a shelf and paying at the till is a sale by conduct.`,
    usualMistake: 'Assuming a contract of sale must be in writing.',
  },
  {
    id: 'L11-k03',
    conceptId: 'c2',
    front: 'Sale and agreement to sell: the test',
    back: 'If the property passes under the contract, it is a sale. If it is to pass at a future time or on a condition to be fulfilled, it is an agreement to sell (Section 4(3)).',
    example: `A lathe sold for ${r(320000)}, to become the buyer’s on 1 June: an agreement to sell until that date.`,
    usualMistake: 'Looking at delivery or payment instead of ownership.',
  },
  {
    id: 'L11-k04',
    conceptId: 'c2',
    front: 'When does an agreement to sell become a sale?',
    back: 'When the time elapses or the conditions are fulfilled subject to which the property is to be transferred (Section 4(4)). No fresh contract is needed.',
    example: `A car at ${r(700000)}, to pass when the loan is approved, passes on the approval.`,
    usualMistake: 'Thinking the parties must sign again.',
  },
  {
    id: 'L11-k05',
    conceptId: 'c2',
    front: 'What follows from the ownership having passed, or not?',
    back: 'Unless agreed otherwise the risk goes with the ownership (Section 26). After a sale, an unpaid seller sues for the price, and the buyer’s right is a right in the goods against everyone (jus in rem). Under an agreement to sell, the seller claims damages only, unless the price was payable on a stated date, and the buyer’s right is only against the seller (jus in personam).',
    example: `Goods worth ${r(90000)}, sold and left with the seller, burn: the buyer’s loss after a sale, the seller’s under an agreement to sell.`,
    usualMistake: 'Tying the risk to who holds the goods.',
  },
  {
    id: 'L11-k06',
    conceptId: 'c3',
    front: 'What are goods under Section 2(7)?',
    back: 'Every kind of movable property other than actionable claims and money. Goods include stock and shares, growing crops, grass, and things attached to or forming part of the land that are agreed to be severed before sale or under the contract of sale. Intangible property counts too: goodwill, copyrights, patents and trade marks, and also gas, steam, water, electricity and a decree of a court.',
    example: `Standing paddy worth ${r(250000)}, to be harvested by the buyer, is goods.`,
    usualMistake: 'Thinking goods must be things that can be touched.',
  },
  {
    id: 'L11-k07',
    conceptId: 'c3',
    front: 'What is left out of goods?',
    back: 'Actionable claims, such as a debt owed to the seller, and money that is legal tender. Land and houses are immovable, so they fall outside too. Old coins sold as collector’s pieces are not money, so they can be goods.',
    example: `The right to recover a debt of ${r(80000)} is an actionable claim, not goods.`,
    usualMistake: 'Treating every asset that can be sold as goods.',
  },
  {
    id: 'L11-k08',
    conceptId: 'c4',
    front: 'Specific, ascertained and unascertained goods',
    back: 'Specific: identified and agreed upon when the contract is made (Section 2(14)). Ascertained: identified afterwards. Unascertained: described only by kind and quantity, not yet picked out.',
    example: `50 bags from a stock of 500, each worth ${r(4000)}, are unascertained until they are picked out.`,
    usualMistake: 'Treating goods identified after the contract as specific.',
  },
  {
    id: 'L11-k09',
    conceptId: 'c4',
    front: 'Future goods and contingent goods',
    back: 'Future goods are to be manufactured, produced or acquired by the seller after the contract (Section 2(6)). Contingent goods are goods whose acquisition by the seller depends on a contingency that may or may not happen (Section 6(2)).',
    example: `Sale at ${r(95000)} of a painting if the dealer can buy it at an auction: contingent goods.`,
    usualMistake: 'Thinking a seller must hold the goods at the contract.',
  },
  {
    id: 'L11-k10',
    conceptId: 'c4',
    front: 'What if a seller claims to sell future goods today?',
    back: 'Where the seller purports to effect a present sale of future goods, the contract operates as an agreement to sell the goods (Section 6(3)).',
    example: `“I hereby sell next month’s output” for ${r(600000)} passes no ownership today.`,
    usualMistake: 'Thinking the words of the contract pass the ownership at once.',
  },
  {
    id: 'L11-k11',
    conceptId: 'c5',
    front: 'Sale and hire purchase: the main differences',
    back: 'In a sale the ownership passes under the contract; in a hire purchase it passes on the last instalment. A buyer must pay the price; a hirer has an option to buy and may return the goods. A hirer cannot sell as owner, or pass title even to a good-faith buyer, before the last instalment. A seller on credit carries the risk of the buyer’s insolvency; an owner on hire purchase does not, as the goods can be taken back.',
    example: `A hirer returning a machine after 6 of 12 instalments of ${r(9000)} owes no more.`,
    usualMistake: 'Treating every purchase by instalments as a hire purchase.',
  },
  {
    id: 'L11-k12',
    conceptId: 'c5',
    front: 'Default under a hire purchase compared with default on a sale by instalments',
    back: 'Hire purchase: the owner may take the goods back and keep what was paid as hire charges. Sale by instalments: the ownership has passed, so the seller can only sue for the money due.',
    example: `Default after paying ${r(40000)}: a hire purchase owner keeps that sum and retakes the goods.`,
    usualMistake: 'Letting an unpaid seller who has parted with ownership retake the goods.',
  },
  {
    id: 'L11-k13',
    conceptId: 'c5',
    front: 'Sale and bailment',
    back: 'A sale transfers ownership for a price. A bailment transfers possession for a purpose, and the goods are to be returned. A bailee cannot pass ownership, and a bailment need not be paid for: it may be gratuitous or for reward.',
    example: `A watch left for repair at ${r(2500)} is a bailment, though money is paid.`,
    usualMistake: 'Treating any delivery with a payment as a sale.',
  },
  {
    id: 'L11-k14',
    conceptId: 'c6',
    front: 'How is the price found under Section 9?',
    back: 'By the contract, in a manner the contract agrees, or by the course of dealing between the parties. Failing all of these, the buyer pays a reasonable price, which is a question of fact in each case. Price means the money consideration (Section 2(10)).',
    example: `Silence on price, no past dealings, goods of a market value of ${r(30000)}: a reasonable price is due.`,
    usualMistake: 'Thinking silence on price makes the contract fail.',
  },
  {
    id: 'L11-k15',
    conceptId: 'c6',
    front: 'What if a third party is to fix the price and does not?',
    back: 'The agreement is avoided (Section 10(1)). But the buyer pays a reasonable price for goods delivered and appropriated (the proviso). If the seller or the buyer prevented the valuation, the party not at fault may sue the other for damages (Section 10(2)).',
    example: `The valuer withdraws after goods of a reasonable value of ${r(70000)} are used: the buyer pays ${r(70000)}.`,
    usualMistake: 'Applying Section 9(2) to the whole contract.',
  },
  {
    id: 'L11-k16',
    conceptId: 'c7',
    front: 'Goods perishing before the contract (Section 7)',
    back: 'A contract for the sale of specific goods is void if, without the knowledge of the seller, they had at the time of the contract perished or become so damaged as no longer to answer to their description.',
    example: `A boat sold for ${r(350000)} had sunk the day before, unknown to the seller: the contract is void.`,
    usualMistake: 'Forgetting that the section protects only a seller who did not know.',
  },
  {
    id: 'L11-k17',
    conceptId: 'c7',
    front: 'Goods perishing after an agreement to sell (Section 8)',
    back: 'An agreement to sell specific goods is avoided if they perish, or become so damaged as no longer to answer to their description, without any fault of the seller or buyer, before the risk passes to the buyer. Any advance goes back under Section 65 of the Indian Contract Act, 1872.',
    example: `A horse agreed to be sold for ${r(200000)} dies of illness before the risk passes: the agreement ends and the advance is returned.`,
    usualMistake: 'Applying the section after the risk has passed, or to goods that are not specific.',
  },
  {
    id: 'L11-k18',
    conceptId: 'c1',
    front: 'What does the Sale of Goods Act, 1930 cover?',
    back: 'It came into force on 1 July 1930 and deals only with goods, which are movable property; land and houses fall under other law. The Indian Contract Act, 1872 goes on applying to a contract of sale, except where it is inconsistent with the express provisions of the Act (Section 3).',
    example: `A sale of a shop for ${r(2500000)} is outside the Act; a sale of its furniture for ${r(150000)} is within it.`,
    usualMistake: 'Thinking the Act replaces the Contract Act for sales.',
  },
  {
    id: 'L11-k19',
    conceptId: 'c1',
    front: 'Part exchange, barter, and work and labour',
    back: 'Goods for goods alone are a barter. A price paid partly in money and partly in goods is still a contract of sale. Where no goods are sold, and the substance is skill and labour, as when gold is given to a goldsmith or an artist is asked to paint a picture, it is a contract for work and labour.',
    example: `An old car taken at ${r(120000)} against a new one, with the balance in cash: a contract of sale.`,
    usualMistake: 'Calling every exchange a barter.',
  },
  {
    id: 'L11-k20',
    conceptId: 'c2',
    front: 'Insolvency: sale and agreement to sell',
    back: 'After a sale, the official assignee of an insolvent seller cannot take the goods but can recover the price, and the official assignee of an insolvent buyer has control of the goods. Under an agreement to sell, the official assignee of an insolvent seller takes the goods, and the official assignee of an insolvent buyer has no control over them.',
    example: `Goods worth ${r(300000)}, sold and awaiting collection, are outside the estate of an insolvent seller.`,
    usualMistake: 'Asking who holds the goods instead of who owns them.',
  },
  {
    id: 'L11-k21',
    conceptId: 'c7',
    front: 'Perishing of specific future goods',
    back: 'Where future goods are specific, as a crop from a named field is, their destruction without fault makes performance impossible, and the contract becomes void as a supervening impossibility (Section 56 of the Indian Contract Act, 1872). The seller is not liable for what could not be delivered.',
    example: `A crop of a named field, sold for ${r(900000)}, fails through disease: no damages for the shortfall.`,
    usualMistake: 'Holding a farmer to the full quantity of a failed crop.',
  },
  {
    id: 'L11-k22',
    conceptId: 'c8',
    front: 'Delivery and its forms',
    back: 'Delivery is the voluntary transfer of possession from one person to another (Section 2(2)). Actual: the goods themselves are handed over. Constructive, or by acknowledgement: the person holding the goods acknowledges holding them for the buyer. Symbolic: something standing for the goods is handed over, such as the keys of a warehouse or a document of title.',
    example: `Handing over a railway receipt for goods of ${r(450000)} in transit is symbolic delivery.`,
    usualMistake: 'Thinking the goods must be physically moved.',
  },
  {
    id: 'L11-k23',
    conceptId: 'c8',
    front: 'Document of title and document showing title',
    back: 'A document of title (Section 2(4)) lets its possessor transfer or receive the goods it covers, by endorsement or delivery: a bill of lading, dock warrant, warehouse keeper’s or wharfinger’s certificate, railway receipt, multimodal transport document, or delivery order. The list is not closed. A share certificate only shows title, and a mate’s receipt is only an acknowledgement that goods were received.',
    example: `A railway receipt for goods of ${r(250000)} can be endorsed to the buyer; a share certificate of ${r(250000)} cannot pass the shares that way.`,
    usualMistake: 'Treating every document that names an owner as a document of title.',
  },
  {
    id: 'L11-k24',
    conceptId: 'c8',
    front: 'Property: general and special',
    back: 'Property means the general property in goods, that is, ownership, and not merely a special property (Section 2(11)). When goods are pledged, the pledger keeps the general property and the pledgee has a special property until the debt is paid.',
    example: `Gold pledged for a loan of ${r(100000)} still belongs to the borrower.`,
    usualMistake: 'Reading property as possession.',
  },
  {
    id: 'L11-k25',
    conceptId: 'c8',
    front: 'Mercantile agent, insolvent, deliverable state, quality',
    back: 'A mercantile agent has, in the customary course of business, authority to sell goods, consign them for sale, buy goods, or raise money on their security (Section 2(9)). A person is insolvent who has ceased to pay debts in the ordinary course of business or cannot pay them as they fall due, whether or not an act of insolvency has been committed (Section 2(8)). Goods are in a deliverable state when the buyer would be bound to take delivery of them (Section 2(3)). Quality includes state or condition (Section 2(12)).',
    example: `A broker who sells goods of ${r(500000)} for others is a mercantile agent.`,
    usualMistake: 'Thinking insolvency needs an act of insolvency.',
  },
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:L11:01',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA contract of sale can be made only by people who are strangers to the goods; a part-owner cannot buy from another part-owner.` },
    conventions: [SGA],
    hints: ['Read the last sentence of Section 4(1).'],
    working: [{ title: 'Check the statement', text: 'Section 4(1) expressly allows a contract of sale between one part-owner and another.' }],
    explanation: 'False. The Act says in terms that there may be a contract of sale between one part-owner and another.',
    answer: false,
    reason: 'Section 4(1) says that there may be a contract of sale between one part-owner and another.',
    errors: [{ value: true, mistake: 'Thought a part-owner already owns what is bought.', why: 'What the part-owner buys is the share of the other.', key: true }],
  },
  {
    id: 'hw:L11:02',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nLalita Murthy agreed to sell a particular harvester to Dhanraj and Sons, not knowing that it had been wrecked in an accident on the road that morning. The contract is void.`,
    },
    conventions: [SGA],
    hints: ['Specific goods? Lost before the contract? Did the seller know?'],
    working: [{ title: 'Check the statement', text: 'The harvester was specific, it had been wrecked before the contract, and the seller did not know.' }],
    explanation: 'True. All the conditions of Section 7 are met, so the contract is void.',
    answer: true,
    reason: 'Under Section 7, a contract for specific goods is void if, without the knowledge of the seller, they had perished or become so damaged as no longer to answer to their description when the contract was made.',
    errors: [{ value: false, mistake: 'Thought the seller must deliver or pay damages anyway.', why: 'Section 7 protects a seller who did not know of the loss.', key: true }],
  },
  {
    id: 'hw:L11:03',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Which one of these is a contract for future goods?' },
    conventions: [SGA],
    hints: ['Future goods are made, produced or acquired by the seller after the contract.'],
    working: [{ title: 'The class', text: 'Sarees that the weaver has yet to weave will be produced after the contract.' }],
    explanation: 'Future goods are goods to be manufactured, produced or acquired by the seller after the contract is made.',
    options: [
      { id: 'a', text: 'A particular saree on the shop counter, chosen by the buyer' },
      { id: 'b', text: 'Twenty sarees that the weaver will weave next month' },
      { id: 'c', text: 'Twenty sarees out of the two hundred in the stock of the shop' },
      { id: 'd', text: 'A saree bought and paid for, to be collected tomorrow' },
    ],
    answer: 'b',
    errors: [
      { value: 'c', mistake: 'Took unascertained goods as future goods.', why: 'The two hundred sarees already exist; they are only not yet picked out.', key: true },
      { value: 'a', mistake: 'Took specific goods as future goods.', why: 'The saree exists and has been identified.' },
      { value: 'd', mistake: 'Thought goods not yet collected are future goods.', why: 'Delivery does not decide the class; the saree exists now.' },
    ],
  },
  {
    id: 'hw:L11:04',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Pallavi Enterprises agreed to sell a particular printing press to Coromandel Agencies for ${r(850000)}, the ownership to pass on 1 August 2026. Coromandel Agencies refused on 20 July 2026 to go through with the deal. What is the normal claim of Pallavi Enterprises?`,
    },
    conventions: [SGA],
    hints: ['Who owns the press on 20 July 2026?'],
    working: [{ title: 'Find the owner', text: 'The ownership was still with the seller, so this is an agreement to sell, and the claim is for damages.' }],
    explanation: 'Under an agreement to sell the seller still owns the goods, so the normal claim is for damages for the breach.',
    options: [
      { id: 'a', text: 'Damages for breach of the agreement' },
      { id: 'b', text: `The price of ${r(850000)}` },
      { id: 'c', text: 'Possession of the press from Coromandel Agencies' },
      { id: 'd', text: 'No claim, because the ownership had not passed' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Treated the agreement as a sale.', why: 'The price is due for goods the buyer owns; here the seller still owns the press.', key: true },
      { value: 'c', mistake: 'Overlooked who holds the goods.', why: 'The press is still with the seller.' },
      { value: 'd', mistake: 'Thought only a sale can be broken.', why: 'An agreement to sell is a binding contract.' },
    ],
  },
  {
    id: 'hw:L11:05',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: 'Tenzin Dorjee took a tractor under a hire purchase agreement of 24 monthly instalments, with an option to buy on paying the last one. Which statement is correct after 23 instalments have been paid?',
    },
    conventions: [SGA, 'The agreement has no other term about ownership.'],
    hints: ['When does the ownership pass under a hire purchase?'],
    working: [{ title: 'The rule', text: 'Ownership passes only on the last instalment, so Tenzin Dorjee is still a bailee.' }],
    explanation: 'However many instalments have been paid, the hirer is a bailee until the last one.',
    options: [
      { id: 'a', text: 'Tenzin Dorjee owns the tractor, as nearly all the money has been paid' },
      { id: 'b', text: 'Tenzin Dorjee owns twenty-three twenty-fourths of the tractor' },
      { id: 'c', text: 'Tenzin Dorjee is still a bailee of the tractor' },
      { id: 'd', text: 'Tenzin Dorjee has become a buyer bound to pay the last instalment' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Treated nearly full payment as full payment.', why: 'Only the last instalment passes the ownership.', key: true },
      { value: 'b', mistake: 'Split ownership by the instalments paid.', why: 'Ownership does not pass in parts.' },
      { value: 'd', mistake: 'Turned the option into a duty.', why: 'A hirer has an option to buy and is not bound to exercise it.' },
    ],
  },
  {
    id: 'hw:L11:06',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c6',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Kothari Brothers agreed to supply 250 quintals of soyabean to Tapti Traders at the market committee’s rate on the day of delivery, less ${r(100)} per quintal. On the day of delivery that rate was ${r(4800)} per quintal. How much must Tapti Traders pay?`,
    },
    conventions: [SGA, WHOLE_RUPEES],
    hints: ['Section 9(1): follow the manner the contract fixes.'],
    working: [{ title: 'Quantity × rate', text: `250 × (${r(4800)} − ${r(100)}) = ${r(1175000)}` }],
    explanation: `The price is fixed in the agreed manner: ${r(1175000)}.`,
    unit: 'rupees',
    answer: 1175000,
    tolerance: 0,
    display: r(1175000),
    errors: [
      { value: 1200000, mistake: 'Left out the agreed deduction.', why: 'The contract takes a fixed sum off the rate.', key: true },
      { value: 1225000, mistake: 'Added the deduction.', why: 'The contract says less, so the sum comes off the rate.' },
    ],
  },
  {
    id: 'hw:L11:07',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c6',
    kind: 'numeric',
    difficulty: 'complex',
    marks: 3,
    prompt: {
      text: `Saraswati Furnishers agreed to buy 120 cartons of hinges from Nandi Motors at a price to be fixed by a named valuer, and paid ${r(20000)} in advance. Nandi Motors delivered 70 cartons, and Saraswati Furnishers used them. The valuer then died. A reasonable price is found to be ${r(450)} a carton. How much more must Saraswati Furnishers pay?`,
    },
    conventions: [SGA, WHOLE_RUPEES, 'Neither party was at fault for the failure of the valuation.'],
    hints: ['Under the proviso to Section 10(1), which cartons are paid for?', 'Then take off what was paid in advance.'],
    working: [
      { title: 'Reasonable price', text: `70 × ${r(450)} = ${r(31500)}` },
      { title: 'Less the advance', text: `${r(31500)} − ${r(20000)} = ${r(11500)}` },
    ],
    explanation: `The agreement is avoided, a reasonable price is due for the 70 cartons delivered and appropriated, and the advance counts towards it: ${r(11500)}.`,
    unit: 'rupees',
    answer: 11500,
    tolerance: 0,
    display: r(11500),
    errors: [
      { value: 34000, mistake: 'Charged for all 120 cartons.', why: 'Only the goods delivered and appropriated are paid for.', key: true },
      { value: 31500, mistake: 'Forgot the advance.', why: 'The advance has already been paid towards the goods.' },
    ],
  },
  {
    id: 'hw:L11:08',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c4',
    kind: 'long',
    difficulty: 'complex',
    marks: 7,
    prompt: {
      text: `Yusuf Merchant, a dealer in antiques, agreed to sell to Pooja Saxena, for ${r(420000)}, a carved chest that belonged to another collector, if Yusuf Merchant succeeded in buying it from that collector within a month. The collector, acting in good faith, refused to sell, and Yusuf Merchant was not at fault. Pooja Saxena sues for damages.\n\n(a) Advise Yusuf Merchant.\n(b) What would your answer be if Yusuf Merchant had owned no such chest and the contract had said “I hereby sell to you the chest I will make next month”, and Pooja Saxena now claimed to own the chest from the date of the contract?`,
    },
    conventions: [SGA],
    hints: ['What kind of goods depend on an event that may not happen?', 'In (b), can ownership pass today in goods not yet made?'],
    working: [{ title: 'Plan the answer', text: 'Provision (Section 6(2)) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
    explanation: 'The chest was contingent goods, so the promise depended on an event that did not happen, and Yusuf Merchant is not liable. On the changed facts: the contract is only an agreement to sell, so Pooja Saxena does not own the chest.',
    steps: [
      { text: 'Provision: under Section 6(2), there may be a contract for the sale of goods the acquisition of which by the seller depends upon a contingency which may or may not happen. Such a contract operates as an agreement to sell: no ownership passes when it is made, and the duty of the seller depends on the contingency.', marks: 2 },
      { text: 'Facts applied: the chest belonged to another collector, and Yusuf Merchant would have it only if that collector agreed to sell, which might or might not happen. The chest was contingent goods. The collector refused, without any fault of Yusuf Merchant, so the event did not happen.', marks: 2 },
      { text: 'Conclusion: Yusuf Merchant is not liable to Pooja Saxena for damages.', marks: 1 },
      { text: 'Variation: the chest would be future goods under Section 2(6), and under Section 6(3), where the seller purports to effect a present sale of future goods, the contract operates as an agreement to sell.', marks: 1 },
      { text: 'Variation conclusion: no ownership passed at the contract, so Pooja Saxena does not own the chest; the rights of Pooja Saxena are those of a party to an agreement to sell.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: from a contract to a sale'),
  cardsLevel(T, 2, 'Cards: formation of the contract'),
  questionLevel(T, 3, 'recognition', 'Spot the rule', 8, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 3),
  }),
  questionLevel(T, 4, 'practice', 'The contract and the goods', 6, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2', 'c3', 'c4', 'c8'],
    handwrittenIds: hw(4),
  }),
  questionLevel(T, 5, 'guided', 'Hire purchase and the price', 6, 0.7, {
    kinds: ['mcq', 'numeric'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c5', 'c6'],
    handwrittenIds: hw(5, 6),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Sale, goods and perishing', 6, 0.7, {
    templateIds: ['L11.tf-sale-agreement', 'L11.tf-goods', 'L11.tf-goods-kind', 'L11.mcq-hire', 'L11.mcq-price-route', 'L11.tf-perishing'],
    handwrittenIds: hw(2),
  }),
  questionLevel(T, 7, 'complex', 'Harder cases', 4, 0.7, {
    kinds: ['mcq', 'numeric', 'set'],
    difficulty: ['complex'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 8, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 9, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 10, 'long', 'Exam-length cases', 2, 0.6, {
    templateIds: ['L11.long-sale-note', 'L11.long-price-case', 'L11.long-perishing-case', 'L11.set-hire-default', 'L11.set-perishing'],
    handwrittenIds: hw(8),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Contract of sale', definition: 'A contract by which the seller transfers or agrees to transfer the property in goods to the buyer for a price; it covers both a sale and an agreement to sell.' },
  { term: 'Sale', definition: 'A contract of sale under which the property in the goods passes to the buyer.' },
  { term: 'Agreement to sell', definition: 'A contract of sale under which the property is to pass at a future time or on a condition to be fulfilled.' },
  { term: 'Property in goods', definition: 'Ownership of the goods, as distinct from possession of them.' },
  { term: 'Goods', definition: 'Every kind of movable property other than actionable claims and money, including stock and shares, growing crops, grass and things attached to land that are agreed to be severed.' },
  { term: 'Actionable claim', definition: 'A right that can be enforced only by a claim, such as a debt owed to the holder.' },
  { term: 'Specific goods', definition: 'Goods identified and agreed upon at the time a contract of sale is made.' },
  { term: 'Ascertained goods', definition: 'Goods identified after the contract is made, as the goods of that contract.' },
  { term: 'Unascertained goods', definition: 'Goods described only by kind and quantity, not yet picked out.' },
  { term: 'Future goods', definition: 'Goods to be manufactured, produced or acquired by the seller after the making of the contract.' },
  { term: 'Contingent goods', definition: 'Goods whose acquisition by the seller depends on an event that may or may not happen.' },
  { term: 'Price', definition: 'The money consideration for a sale of goods.' },
  { term: 'Barter', definition: 'An exchange of goods for goods, with no money price.' },
  { term: 'Hire purchase', definition: 'A bailment of goods with an option for the hirer to buy them, the ownership passing on the last instalment.' },
  { term: 'Bailment', definition: 'Delivery of goods for a purpose, on the terms that they are to be returned or dealt with as directed when the purpose is met.' },
  { term: 'Risk', definition: 'Who bears accidental loss of or damage to the goods; unless agreed otherwise it goes with the ownership.' },
  { term: 'Delivery', definition: 'The voluntary transfer of possession from one person to another; it may be actual, constructive or symbolic.' },
  { term: 'Document of title', definition: 'A document, such as a bill of lading or railway receipt, that lets its possessor transfer or receive the goods it covers.' },
  { term: 'Mercantile agent', definition: 'An agent with authority, in the customary course of business, to sell goods, consign them for sale, buy goods or raise money on their security.' },
  { term: 'Insolvent', definition: 'A person who has ceased to pay debts in the ordinary course of business, or cannot pay them as they fall due.' },
  { term: 'Deliverable state', definition: 'A condition in which the buyer would, under the contract, be bound to take delivery of the goods.' },
  { term: 'Contract for work and labour', definition: 'A contract whose substance is skill and labour, with no goods sold.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U3',
    unitTitle: 'The Sale of Goods Act, 1930',
    title: 'Sale of goods: formation of the contract',
    summary:
      'What a contract of sale is and how it is made; sale against agreement to sell; what counts as goods and their kinds; sale against hire purchase and bailment; how the price is found; what happens when specific goods perish; and the other terms the Act defines.',
    order: 11,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
