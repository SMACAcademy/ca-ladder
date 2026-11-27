/**
 * L14 Unpaid seller and auction sale: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Who is an unpaid seller (Sections 45 and 46), the lien (Sections 47 to 49),
 * stoppage in transit (Sections 50 to 52), resale and sub-sales (Sections 53 and 54), remedies against
 * the buyer (Sections 55, 56, 60 and 61), remedies of the buyer (Sections 57 to 61), auction sales
 * (Section 64) and tax changes (Section 64A).
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L14';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const SGA = 'Answer under the Sale of Goods Act, 1930.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Who is an unpaid seller',
    oneLiner: 'A seller is unpaid while the whole of the price has not been paid or tendered, or when an instrument taken as conditional payment is dishonoured; the rights arise even after the property has passed.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'The lien of the unpaid seller',
    oneLiner: 'An unpaid seller in possession may keep the goods until the price is paid or tendered where there is no credit, the credit has expired or the buyer is insolvent; the lien ends on delivery to a carrier, lawful possession by the buyer or waiver.',
    links: ['c1', 'c3', 'c4'],
  },
  {
    id: 'c3',
    title: 'Stoppage in transit',
    oneLiner: 'When the buyer is insolvent, an unpaid seller who has parted with possession may take back the goods while they are in the course of transit, by actual possession or by notice to the carrier.',
    links: ['c1', 'c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Resale by the unpaid seller',
    oneLiner: 'A lien or stoppage does not rescind the sale. The unpaid seller may resell perishable goods, or other goods after notice, and recover the loss; where notice was needed and not given, there are no damages and the buyer takes any profit.',
    links: ['c2', 'c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Remedies against the buyer',
    oneLiner: 'The seller may sue for the price where the property has passed or the price is payable on a day certain, for damages for non-acceptance, for damages on repudiation before the delivery date, and for interest.',
    links: ['c4', 'c8'],
  },
  {
    id: 'c6',
    title: 'Auction sales',
    oneLiner: 'Each lot is prima facie a separate contract, the sale is complete on the fall of the hammer, a bid may be retracted until then, and the seller may bid only under a right expressly reserved.',
    links: ['c4'],
  },
  {
    id: 'c7',
    title: 'Tax changes after the contract',
    oneLiner: 'Unless the contract shows a different intention, a duty of customs or excise or a tax on sale imposed or raised after the contract is added to the price, and one cut or remitted is deducted.',
    links: ['c5'],
  },
  {
    id: 'c8',
    title: 'Remedies of the buyer',
    oneLiner: 'If the seller breaks the contract, the buyer may sue for damages for non-delivery, ask for specific performance of a contract for specific or ascertained goods, claim on a breach of warranty, act on a repudiation before the delivery date, and claim interest.',
    links: ['c5'],
  },
];

// ---------------------------------------------------------------- the worked example

/** Malnad Pepper Traders: the figures quoted in the lesson, checked by the pack test. */
export const EXAMPLE = {
  bags: 200,
  rate: 9000,
  price: 1800000,
  bagsSent: 60,
  bagsHeld: 140,
  resale: 1600000,
  resaleCost: 20000,
  shortfall: 200000,
  damages: 220000,
} as const;

const X = EXAMPLE;

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L14:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `In the worked example, Malnad Pepper Traders resold all ${X.bags} bags for ${r(X.resale)} after giving notice, against a contract price of ${r(X.price)}, and spent ${r(X.resaleCost)} on the resale. How much can it claim from Coromandel Foods as damages?`,
    },
    conventions: [SGA, 'The goods are not perishable.', 'The resale expenses are a loss caused by the breach. Nothing has been paid towards the price.', WHOLE_RUPEES],
    hints: ['The loss is the shortfall on the resale plus the cost of making it.'],
    working: [
      { title: 'The shortfall', text: `${r(X.price)} − ${r(X.resale)} = ${r(X.shortfall)}` },
      { title: 'Add the resale expenses', text: `${r(X.shortfall)} + ${r(X.resaleCost)} = ${r(X.damages)}` },
    ],
    explanation: `After notice, Section 54(2) allows damages for the loss caused by the breach: ${r(X.damages)}.`,
    unit: 'rupees',
    answer: X.damages,
    tolerance: 0,
    display: r(X.damages),
    errors: [
      { value: X.shortfall, mistake: 'Left out the resale expenses.', why: 'The expenses are part of the loss caused by the breach.', key: true },
      { value: X.price, mistake: 'Claimed the whole price as well as keeping the resale proceeds.', why: 'The goods have been resold, so the claim is for the loss.' },
    ],
  },
  {
    id: 'lesson:L14:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nBy sending ${X.bagsSent} bags to Coromandel Foods, Malnad Pepper Traders lost its lien on the ${X.bagsHeld} bags still in its godown.`,
    },
    conventions: [SGA, 'Nothing in the facts shows an agreement to waive the lien.'],
    hints: ['Look at Section 48 on part delivery.'],
    working: [{ title: 'Check the statement', text: 'A part delivery ends the lien only on the goods delivered, unless it shows an agreement to waive the lien.' }],
    explanation: 'False. Malnad Pepper Traders keeps the lien on the bags still in its possession.',
    answer: false,
    reason: 'Under Section 48, an unpaid seller who has made part delivery may exercise the lien on the remainder, unless the part delivery shows an agreement to waive the lien.',
    errors: [{ value: true, mistake: 'Thought part delivery ends the whole lien.', why: 'Part delivery ends the lien only on the goods delivered.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The pepper that was never paid for**',
      `Rekha Iyer runs Malnad Pepper Traders in Kochi. It sells ${X.bags} bags of pepper to Coromandel Foods at ${r(X.rate)} a bag, ${r(X.price)} in all, nothing being said about credit. It takes a cheque for the price as conditional payment.`,
      '',
      `Rekha sends ${X.bagsSent} bags by road and keeps ${X.bagsHeld} in the godown until the rest of the trucks are ready. Then the cheque is dishonoured, and word comes that Coromandel Foods has become insolvent. The ${X.bagsSent} bags are still on the road.`,
      '',
      'Must Rekha hand over the bags in the godown? Can the truck be turned back? If Rekha sells the pepper to someone else at a mandi auction and gets less, who bears the shortfall? This topic answers each question.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the law gives a seller rights against the goods**',
      'A suit for the price is only a promise of money, and it is worth little against a buyer who has become insolvent. Other creditors would share whatever is left.',
      'So the Act lets an unpaid seller use the goods themselves as security, even after the buyer has become their owner. The seller may hold on to them, call them back, and sometimes sell them again.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Unpaid seller (Sections 45 and 46).** The whole price has not been paid or tendered, or an instrument taken as conditional payment was dishonoured. The rights arise even though the property has passed; where it has not, the seller has a matching right to withhold delivery.',
      '• **Lien (Sections 47 to 49).** The seller in possession may retain the goods until the price is paid or tendered. It ends on delivery to a carrier with no right of disposal reserved, on lawful possession by the buyer, by waiver, or by estoppel where the seller leads others to believe there is no lien.',
      '• **Stoppage in transit (Sections 50 to 52).** Where the buyer is insolvent, the seller may resume possession while the goods are in transit, by taking them or by notice to the carrier.',
      '• **Resale and sub-sales (Sections 53 and 54).** A lien or stoppage does not rescind the sale. If the goods are perishable, or after notice, the seller may resell and claim the loss. A sub-sale by the buyer does not defeat these rights unless the seller assents, or a document of title passes to a person who takes it in good faith for consideration.',
      '• **Against the buyer (Sections 55, 56, 60 and 61).** A suit for the price, damages for non-acceptance, damages on repudiation before the delivery date, and interest.',
      '• **The remedies of the buyer (Sections 57 to 61).** If it is the seller who defaults: damages for non-delivery, specific performance for specific or ascertained goods, a claim on a breach of warranty, the same choice on a repudiation, and interest on a refund.',
      '• **Auctions (Section 64).** The hammer completes the sale; a bid may be retracted before it falls. The seller may bid only under an express reservation, and pretended bidding makes the sale voidable.',
      '• **Tax changes (Section 64A).** Unless the contract shows a different intention, a duty of customs or excise or a tax on sale imposed or raised after the contract is added to the price; one cut or remitted is deducted.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Which right against the goods?',
      head: ['Where the goods are', 'What the seller needs', 'The right', 'Where in the Act'],
      rows: [
        ['With the seller', 'Unpaid; no credit, credit expired, or buyer insolvent', 'Lien', 'Section 47'],
        ['With a carrier, on the way to the buyer', 'Unpaid; buyer insolvent', 'Stoppage in transit', 'Section 50'],
        ['Held under a lien or stopped', 'Perishable goods, or notice of resale, and no payment within a reasonable time', 'Resale', 'Section 54'],
        ['With the buyer', 'Property passed, or price due on a day certain', 'No right against the goods; suit for the price', 'Section 55'],
      ],
    },
  },
  {
    type: 'table',
    table: {
      caption: 'Lien and stoppage in transit compared',
      head: ['Point', 'Lien', 'Stoppage in transit'],
      rows: [
        ['Essence', 'Retains possession', 'Regains possession'],
        ['Possession', 'Seller must hold the goods', 'Seller has parted with them; a carrier holds them'],
        ['Buyer', 'May be solvent or insolvent', 'Must be insolvent'],
        ['Begins and ends', 'Ends when the goods leave the seller', 'Begins where the lien ends; ends on delivery to the buyer'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Working out what an unpaid seller can do',
    steps: [
      { title: 'Is the seller unpaid?', md: 'Has the whole price been paid or tendered? Was any instrument taken as conditional payment, and was it dishonoured?' },
      { title: 'Where are the goods?', md: 'With the seller, with a carrier, or with the buyer or the agent of the buyer? Part delivery splits the goods into two groups.' },
      { title: 'Test the right', md: 'For a lien, check the credit and possession. For stoppage, check that the buyer is insolvent and that the transit has not ended.' },
      { title: 'Look at any sub-sale', md: 'It matters only if the seller assented, or a document of title passed to a person taking it in good faith for consideration.' },
      { title: 'Then the money', md: 'Decide on resale after notice, and on the claim against the buyer for the price, for damages and for interest.' },
    ],
  },
  {
    type: 'example',
    title: 'Malnad Pepper Traders',
    md: [
      'The cheque was conditional payment and it was dishonoured, so Malnad Pepper Traders is an unpaid seller.',
      `• The ${X.bagsHeld} bags in the godown: no credit was given, so it has a lien, and the part delivery did not waive it.`,
      `• The ${X.bagsSent} bags on the road: the lien on them ended when they went to the carrier, but the buyer is insolvent and the goods are in transit, so a notice to the carrier in time stops them. It pays for the re-delivery.`,
      `• The resale: holding the goods has not ended the sale. It gives notice of resale, nothing is paid within a reasonable time, and all ${X.bags} bags go at a mandi auction for ${r(X.resale)}, with expenses of ${r(X.resaleCost)}.`,
      '• The auction: each lot is prima facie a separate contract. A bidder who calls out a withdrawal before the hammer falls is free; one who waits too long is bound.',
    ].join('\n'),
    table: {
      head: ['Item', 'Working', 'Amount'],
      rows: [
        ['Contract price', `${X.bags} × ${r(X.rate)}`, r(X.price)],
        ['Shortfall on resale', `${r(X.price)} − ${r(X.resale)}`, r(X.shortfall)],
        ['Damages with expenses', `${r(X.shortfall)} + ${r(X.resaleCost)}`, r(X.damages)],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'why',
    md: [
      '**Why a notice of resale matters**',
      'A lien only keeps the goods. Selling them is a much bigger step, because the buyer may still want to pay and take them. Notice gives the buyer a last chance, so the Act makes it the price of claiming any loss. Perishable goods cannot wait for that, so they need no notice.',
      'A new buyer is not put at risk by this: under Section 54(3), the person who buys on the resale gets a good title even if no notice was given.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const cards: Card[] = [
  {
    id: 'L14-k01',
    conceptId: 'c1',
    front: 'Who is an unpaid seller?',
    back: 'A seller when the whole of the price has not been paid or tendered, or when a bill of exchange or other negotiable instrument received as conditional payment has been dishonoured (Section 45(1)). An agent or other person in the position of a seller is included (Section 45(2)).',
    example: `A seller of goods priced at ${r(500000)} who has received ${r(495000)} is still an unpaid seller.`,
    usualMistake: 'Thinking a large part payment takes the seller out of the definition.',
  },
  {
    id: 'L14-k02',
    conceptId: 'c1',
    front: 'What rights does an unpaid seller have against the goods?',
    back: 'A lien, stoppage in transit on the insolvency of the buyer, and resale as limited by the Act, even though the property has passed (Section 46(1)). Where it has not passed, a matching right to withhold delivery (Section 46(2)), sometimes called a quasi-lien.',
    example: `A seller of a machine worth ${r(300000)} can keep it for the price though the buyer already owns it.`,
    usualMistake: 'Thinking these rights end when the property passes to the buyer.',
  },
  {
    id: 'L14-k03',
    conceptId: 'c2',
    front: 'When does the unpaid seller have a lien?',
    back: 'When in possession of the goods and (1) they were sold with no stipulation as to credit, (2) the term of credit has expired, or (3) the buyer has become insolvent (Section 47(1)). It holds even if the seller has possession as agent or bailee for the buyer (Section 47(2)).',
    example: `Goods worth ${r(250000)} on 60 days of credit carry no lien on day 20 unless the buyer is insolvent.`,
    usualMistake: 'Claiming a lien while credit is running and the buyer is solvent.',
  },
  {
    id: 'L14-k04',
    conceptId: 'c2',
    front: 'What does the lien secure?',
    back: 'The price only: the seller may retain possession until payment or tender of the price (Section 47(1)). Any claim for keeping the goods stands apart from the lien. On part delivery, the lien continues on the remainder unless the delivery shows an agreement to waive it (Section 48).',
    example: `With ${r(180000)} of the price unpaid and ${r(9000)} spent on storage, a tender of ${r(180000)} ends the lien.`,
    usualMistake: 'Adding storage charges to the sum the lien secures.',
  },
  {
    id: 'L14-k05',
    conceptId: 'c2',
    front: 'How is the lien lost?',
    back: 'By delivery to a carrier for the buyer without reserving the right of disposal, by the buyer or the agent of the buyer lawfully obtaining possession, or by waiver (Section 49(1)); also by estoppel, where the conduct of the seller leads others to believe there is no lien. Payment or tender of the price ends it too. A decree for the price does not by itself end it (Section 49(2)).',
    example: `A seller who gets a decree for ${r(600000)} and still holds the goods keeps the lien.`,
    usualMistake: 'Thinking that going to court gives up the lien.',
  },
  {
    id: 'L14-k06',
    conceptId: 'c3',
    front: 'When can goods be stopped in transit?',
    back: 'When the buyer has become insolvent and the unpaid seller has parted with possession, as long as the goods are in the course of transit (Section 50). The seller may then retain them until the price is paid or tendered.',
    example: `Goods worth ${r(400000)} on a truck may be stopped once the buyer is insolvent, not merely because the buyer is late in paying.`,
    usualMistake: 'Thinking non-payment alone gives the right of stoppage.',
  },
  {
    id: 'L14-k07',
    conceptId: 'c3',
    front: 'When does the transit end?',
    back: 'When the buyer or the agent of the buyer takes delivery, even before the destination; when after arrival the carrier acknowledges holding for the buyer; or when the carrier wrongfully refuses delivery. It does not end if the buyer rejects the goods and the carrier keeps them. After part delivery the rest may be stopped, unless the delivery shows an agreement to give up the whole. Delivery to a ship chartered by the buyer depends on whether the master holds as carrier or as agent of the buyer (Section 51).',
    example: `Goods worth ${r(350000)} rejected on arrival and left with the carrier can still be stopped.`,
    usualMistake: 'Thinking the transit always ends on arrival at the destination.',
  },
  {
    id: 'L14-k08',
    conceptId: 'c3',
    front: 'How is stoppage in transit carried out?',
    back: 'By taking actual possession, or by notice to the carrier in possession or to its principal; notice to a principal must come in time to be passed on before delivery. The carrier re-delivers as the seller directs, at the expense of the seller (Section 52).',
    example: `A seller who stops goods by notice pays the re-delivery charge of ${r(7500)}.`,
    usualMistake: 'Putting the cost of re-delivery on the carrier.',
  },
  {
    id: 'L14-k09',
    conceptId: 'c4',
    front: 'Does a sub-sale by the buyer defeat the lien or stoppage?',
    back: 'No, unless the seller assented, or a document of title issued to the buyer is transferred to a person who takes it in good faith for consideration. A transfer by way of sale defeats the right; a pledge leaves it subject to the rights of the pledgee, who may be required to look first to other goods or securities of the buyer (Section 53).',
    example: `A resale of goods worth ${r(450000)} with no document of title leaves the lien untouched.`,
    usualMistake: 'Forgetting the proviso on documents of title.',
  },
  {
    id: 'L14-k10',
    conceptId: 'c4',
    front: 'When may the unpaid seller resell, and with what result?',
    back: 'A lien or stoppage does not rescind the sale. If the goods are perishable, or after notice of resale, and the buyer does not pay within a reasonable time, the seller may resell and recover the loss, keeping any profit. Perishable goods need no notice. For other goods, with no notice there are no damages and the buyer takes any profit (Section 54(2)). The new buyer gets a good title (Section 54(3)).',
    example: `Sold at ${r(800000)}, resold after notice at ${r(740000)}: the claim is ${r(60000)}.`,
    usualMistake: 'Thinking the original buyer is liable for a shortfall on a resale without notice.',
  },
  {
    id: 'L14-k11',
    conceptId: 'c4',
    front: 'What is the effect of an express right of resale?',
    back: 'Where the seller expressly reserves a right of resale on default and resells on default, the original contract is rescinded, without prejudice to any claim for damages (Section 54(4)).',
    example: `A contract reserving resale, a default, and a resale ${r(50000)} below the price: the seller can still claim that sum as damages.`,
    usualMistake: 'Thinking rescission on resale ends the claim for damages.',
  },
  {
    id: 'L14-k12',
    conceptId: 'c5',
    front: 'When can the seller sue for the price?',
    back: 'Where the property has passed and the buyer wrongfully neglects or refuses to pay, or where the price is payable on a day certain irrespective of delivery, even if the property has not passed and the goods have not been appropriated (Section 55).',
    example: `A price of ${r(200000)} payable on 1 March whatever the delivery date can be sued for after that day.`,
    usualMistake: 'Thinking a suit for the price always needs the property to have passed.',
  },
  {
    id: 'L14-k13',
    conceptId: 'c5',
    front: 'Damages, repudiation and interest',
    back: 'For a wrongful refusal to accept and pay, damages for non-acceptance (Section 56), measured under Section 73 of the Contract Act. On repudiation before the delivery date, wait for that date or treat the contract as rescinded and sue (Section 60). Interest agreed may be recovered; with no agreement, the seller may charge it from a day notified to the buyer, and the court may award it on the price from the tender of the goods or the due date (Section 61(2)).',
    example: `On a price of ${r(500000)} the court may award interest from the date it fell due, though the contract is silent.`,
    usualMistake: 'Thinking the seller must wait for the delivery date after a repudiation.',
  },
  {
    id: 'L14-k14',
    conceptId: 'c6',
    front: 'Auction: lots, completion and retraction',
    back: 'The auctioneer is the agent of the seller. Each lot is prima facie a separate contract of sale (Section 64(1)). The sale is complete when the auctioneer announces it by the fall of the hammer or in other customary manner, and until then any bidder may retract (Section 64(2)).',
    example: `A bid of ${r(150000)} withdrawn before the hammer falls binds no one.`,
    usualMistake: 'Thinking the highest bid binds the bidder at once.',
  },
  {
    id: 'L14-k15',
    conceptId: 'c6',
    front: 'Auction: when may the seller bid?',
    back: 'Only where a right to bid is expressly reserved, and then the seller or any one person for the seller (Section 64(3)). Otherwise the seller may not bid or employ anyone to bid, and the buyer may treat the sale as fraudulent (Section 64(4)).',
    example: `A bid of ${r(90000)} by the friend of the seller, with no right notified, lets the buyer treat the sale as fraudulent.`,
    usualMistake: 'Letting more than one person bid for the seller.',
  },
  {
    id: 'L14-k16',
    conceptId: 'c6',
    front: 'Auction: reserved price and pretended bidding',
    back: 'A sale may be notified to be subject to a reserved or upset price (Section 64(5)); a knock-down below it by mistake does not bind the seller. If the seller uses pretended bidding to raise the price, the sale is voidable at the option of the buyer (Section 64(6)).',
    example: `With a notified reserve of ${r(300000)}, a top bid of ${r(280000)} need not be accepted.`,
    usualMistake: 'Calling a sale with pretended bidding void rather than voidable.',
  },
  {
    id: 'L14-k17',
    conceptId: 'c7',
    front: 'How does Section 64A adjust the price?',
    back: 'Unless a different intention appears from the contract, a tax imposed or increased after the contract may be added to the price by the seller; a tax decreased or remitted may be deducted by the buyer. The adjustment equals the change in the tax.',
    example: `Tax on a value of ${r(1000000)} moves by ${r(40000)}: a tax-paid price moves by ${r(40000)}.`,
    usualMistake: 'Working out the change on the tax-paid price and not on the value.',
  },
  {
    id: 'L14-k18',
    conceptId: 'c7',
    front: 'When does Section 64A apply?',
    back: 'To a contract made without stipulation as to tax where none was chargeable, or tax-paid where tax was chargeable, when the change comes after the contract. It covers a duty of customs or excise on goods and a tax on the sale or purchase of goods (Section 64A(2)).',
    example: `A rise in income tax on a seller does not change a contract price of ${r(600000)}.`,
    usualMistake: 'Applying the section to every kind of tax.',
  },
  {
    id: 'L14-k19',
    conceptId: 'c3',
    front: 'How do a lien and stoppage in transit differ?',
    back: 'A lien retains possession; stoppage regains it. A lien needs the seller to hold the goods and is open against a solvent buyer; stoppage needs the seller to have parted with them, a carrier to hold them and the buyer to be insolvent. Stoppage begins where the lien ends, and lasts until delivery to the buyer.',
    example: `A solvent buyer owes ${r(350000)}: the seller may keep goods in the godown but may not stop goods on the road.`,
    usualMistake: 'Requiring insolvency for a lien, or possession for stoppage.',
  },
  {
    id: 'L14-k20',
    conceptId: 'c8',
    front: 'Damages for non-delivery and specific performance',
    back: 'Where the seller wrongfully neglects or refuses to deliver, the buyer may sue for damages for non-delivery (Section 57). In a suit on a contract for specific or ascertained goods, the court may, if it thinks fit, direct performance, without giving the seller the option of paying damages instead (Section 58).',
    example: `A one-of-a-kind sculpture sold for ${r(900000)} may be ordered to be delivered; bags of sugar on sale everywhere will not be.`,
    usualMistake: 'Thinking specific performance is open for any goods as of right.',
  },
  {
    id: 'L14-k21',
    conceptId: 'c8',
    front: 'What may the buyer do on a breach of warranty?',
    back: 'The buyer may not reject the goods for that reason alone, but may set up the breach in diminution or extinction of the price, or sue for damages (Section 59(1)). Setting it up against the price does not bar a suit for further damage (Section 59(2)).',
    example: `Goods worth ${r(40000)} less than warranted: the buyer may pay ${r(40000)} less and keep them.`,
    usualMistake: 'Thinking a breach of warranty allows rejection.',
  },
  {
    id: 'L14-k22',
    conceptId: 'c8',
    front: 'Repudiation by the seller, and interest for the buyer',
    back: 'Where the seller repudiates before the delivery date, the buyer may wait for that date or treat the contract as rescinded and sue for damages (Section 60). In a suit for refund of the price on a breach by the seller, the court may award interest from the date of payment, unless the contract says otherwise (Section 61(2)).',
    example: `An advance of ${r(250000)} refunded by decree may carry interest from the day it was paid.`,
    usualMistake: 'Thinking interest on a refund runs only from the decree.',
  },
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:L14:01',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nLata Naidu sold a sofa set to Hemant Rawat for ${r(45000)} and has received ${r(40000)} of it. Lata Naidu is an unpaid seller.` },
    conventions: [SGA],
    hints: ['Has the whole of the price been paid or tendered?'],
    working: [{ title: 'Check the statement', text: `A balance of ${r(5000)} remains unpaid, so the whole of the price has not been paid.` }],
    explanation: 'True. A seller is unpaid until the whole of the price has been paid or tendered.',
    answer: true,
    reason: 'Under Section 45(1), a seller is unpaid when the whole of the price has not been paid or tendered.',
    errors: [{ value: false, mistake: 'Thought a large part payment is enough.', why: 'Any balance of the price leaves the seller unpaid.', key: true }],
  },
  {
    id: 'hw:L14:02',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c3',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nA seller who sends a notice of stoppage to the head office of a carrier can never lose by delay, because a notice to the principal of the carrier takes effect the moment it is received, even if the driver has no chance of hearing of it before delivery.`,
    },
    conventions: [SGA],
    hints: ['Section 52(1): when is a notice to the principal effective?'],
    working: [{ title: 'Check the statement', text: 'Notice to a principal must come in time for it to be passed on before delivery to the buyer.' }],
    explanation: 'False. A notice to the principal works only if the principal, using reasonable diligence, can pass it on in time to prevent delivery.',
    answer: false,
    reason: 'Under Section 52(1), notice to the principal must be given at such a time and in such circumstances that the principal, by the exercise of reasonable diligence, may communicate it in time to prevent a delivery to the buyer.',
    errors: [{ value: true, mistake: 'Forgot the timing condition.', why: 'A notice that cannot reach the person holding the goods before delivery has no effect.', key: true }],
  },
  {
    id: 'hw:L14:03',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Which one of these does NOT by itself end the lien of an unpaid seller?' },
    conventions: [SGA],
    hints: ['Section 49(1) lists three ways of losing the lien; Section 49(2) adds a warning.'],
    working: [{ title: 'The rule', text: 'Section 49(2): the seller does not lose the lien by reason only of having obtained a decree for the price.' }],
    explanation: 'Delivery to a carrier with no right of disposal reserved, lawful possession by the buyer and waiver all end the lien. A decree for the price does not.',
    options: [
      { id: 'a', text: 'The seller obtains a decree for the price' },
      { id: 'b', text: 'The seller delivers the goods to a carrier for the buyer, reserving no right of disposal' },
      { id: 'c', text: 'The buyer lawfully obtains possession of the goods' },
      { id: 'd', text: 'The seller waives the lien' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Thought the lien lasts until the goods reach the buyer.', why: 'Section 49(1) ends the lien on delivery to a carrier with no right of disposal reserved.', key: true },
      { value: 'c', mistake: 'Thought the lien survives possession by the buyer.', why: 'A lien is a right to keep possession, so it ends when the buyer lawfully obtains the goods.' },
      { value: 'd', mistake: 'Thought a lien cannot be given up.', why: 'Section 49(1) lists waiver as a way of losing the lien.' },
    ],
  },
  {
    id: 'hw:L14:04',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `The notice of an auction of a used bus expressly reserved a right to bid for the seller, Sona Rice Mills. At the auction, Jyoti Mishra and Chirag Mehta both bid on behalf of Sona Rice Mills. Faisal Sheikh bought the bus for ${r(780000)}. What is the position?`,
    },
    conventions: [SGA],
    hints: ['Section 64(3): who may bid under an express reservation?'],
    working: [{ title: 'Apply Section 64', text: 'The reservation allows the seller or any one person to bid. Two persons bid, so the bidding went beyond the right reserved and broke the rule.' }],
    explanation: 'An express reservation permits the seller or any one person on behalf of the seller. A sale with two such bidders is outside the reservation, so it is voidable at the option of the buyer, who may treat it as fraudulent.',
    options: [
      { id: 'a', text: 'Faisal Sheikh is bound, because the right to bid was reserved' },
      { id: 'b', text: 'Faisal Sheikh may avoid the sale as fraudulent, because the reservation covers only one person bidding for the seller' },
      { id: 'c', text: 'The sale is void from the start, whatever Faisal Sheikh wishes' },
      { id: 'd', text: 'Faisal Sheikh is bound, but pays only the last bid made before the bidders for the seller joined in' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Stopped at the fact of a reservation.', why: 'The reservation allows the seller or any one person, not two.', key: true },
      { value: 'c', mistake: 'Took the choice away from the buyer.', why: 'The sale is voidable at the option of the buyer; it is not void of itself.' },
      { value: 'd', mistake: 'Invented a price cut.', why: 'The Act gives no right to reprice the sale.' },
    ],
  },
  {
    id: 'hw:L14:05',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Meghna Tea Company agreed to sell 40 chests of tea to Yamuna Provision Stores for ${r(320000)}, delivery on 30 April 2026. On 2 April 2026, Yamuna Provision Stores wrote that it would not take the tea. What may Meghna Tea Company do?`,
    },
    conventions: [SGA],
    hints: ['Section 60 deals with repudiation before the date of delivery.'],
    working: [{ title: 'Apply Section 60', text: 'The other party may treat the contract as subsisting and wait for the delivery date, or treat it as rescinded and sue for damages.' }],
    explanation: 'Repudiation before the delivery date gives the other party a choice under Section 60.',
    options: [
      { id: 'a', text: `Sue for the price of ${r(320000)} at once` },
      { id: 'b', text: 'Do nothing until 30 April 2026, as no breach can happen before then' },
      { id: 'c', text: 'Either wait until 30 April 2026, or treat the contract as rescinded and sue for damages now' },
      { id: 'd', text: 'Stop the tea in transit' },
    ],
    answer: 'c',
    errors: [
      { value: 'b', mistake: 'Overlooked repudiation before the due date.', why: 'Section 60 lets the seller treat the contract as rescinded at once and sue.', key: true },
      { value: 'a', mistake: 'Sued for the price on a repudiation.', why: 'The property has not passed and no price is yet due, so the remedy is damages.' },
      { value: 'd', mistake: 'Used stoppage with no goods in transit.', why: 'Nothing has been sent, and the buyer is not said to be insolvent.' },
    ],
  },
  {
    id: 'hw:L14:06',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c7',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Ajanta Hardware Stores agreed to sell tools to Pushpak Electricals tax-paid, at a contract price of ${r(1060000)}: a value of ${r(1000000)} and a tax on the sale of goods of 6% on that value, which was chargeable at the time. Before delivery, the tax was raised to 9%. How much must Pushpak Electricals pay?`,
    },
    conventions: [SGA, 'The contract shows no different intention, and the new tax is payable on this sale.', 'The tax rates are assumed figures for this question.', WHOLE_RUPEES],
    hints: ['Find the change in the tax on the value, then add it to the contract price.'],
    working: [
      { title: 'The change in the tax', text: `9% of ${r(1000000)} − 6% of ${r(1000000)} = ${r(30000)}` },
      { title: 'Add it to the contract price', text: `${r(1060000)} + ${r(30000)} = ${r(1090000)}` },
    ],
    explanation: `Under Section 64A(1), the seller adds the increase in the tax: ${r(1090000)}.`,
    unit: 'rupees',
    answer: 1090000,
    tolerance: 0,
    display: r(1090000),
    errors: [
      { value: 1091800, mistake: 'Applied the change in the rate to the tax-paid price.', why: 'The tax is charged on the value before tax.', key: true },
      { value: 1060000, mistake: 'Left the contract price alone.', why: 'Section 64A(1) moves a tax-paid price by the change in the tax.' },
      { value: 1030000, mistake: 'Moved the price the wrong way.', why: 'A rise in the tax is added to the price.' },
    ],
  },
  {
    id: 'hw:L14:07',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c4',
    kind: 'numeric',
    difficulty: 'complex',
    marks: 3,
    prompt: {
      text: `Chetak Tyre House sold 300 tyres to Indus Textile Corporation for ${r(1200000)} and received an advance of ${r(100000)}. Indus Textile Corporation failed to pay the balance, and Chetak Tyre House held the tyres under a lien. After notice of its intention to resell, and no payment within a reasonable time, it resold the tyres for ${r(950000)}, spending ${r(10000)} on the resale. How much can Chetak Tyre House recover from Indus Textile Corporation?`,
    },
    conventions: [SGA, 'The goods are not perishable.', 'The advance counts towards the price, and is kept by the seller against the loss.', 'The resale expenses are a loss caused by the breach.', WHOLE_RUPEES],
    hints: ['Start from the shortfall, add the expenses, then take off what the seller already holds.'],
    working: [
      { title: 'The shortfall', text: `${r(1200000)} − ${r(950000)} = ${r(250000)}` },
      { title: 'Add the expenses', text: `${r(250000)} + ${r(10000)} = ${r(260000)}` },
      { title: 'Take off the advance', text: `${r(260000)} − ${r(100000)} = ${r(160000)}` },
    ],
    explanation: `After notice, Section 54(2) allows the loss, less the advance already held: ${r(160000)}.`,
    unit: 'rupees',
    answer: 160000,
    tolerance: 0,
    display: r(160000),
    errors: [
      { value: 260000, mistake: 'Ignored the advance.', why: 'The seller already holds that part of the price, so it reduces the loss.', key: true },
      { value: 150000, mistake: 'Left out the resale expenses.', why: 'The expenses are part of the loss.' },
      { value: 250000, mistake: 'Ignored both the advance and the expenses.', why: 'Both enter the calculation of the loss.' },
    ],
  },
  {
    id: 'hw:L14:08',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c3',
    kind: 'long',
    difficulty: 'complex',
    marks: 7,
    prompt: {
      text: `On 4 August 2026, Sagar Paper Agencies sold 90 rolls of printing paper to Nandi Fertiliser Agency for ${r(540000)} on 30 days of credit and handed them to Trimurti Transport for carriage to Nandi Fertiliser Agency, reserving no right of disposal. On 7 August 2026, while the rolls were on the road, Nandi Fertiliser Agency became insolvent. On the same day, Sagar Paper Agencies gave Trimurti Transport notice to hold the rolls.\n\n(a) The official in charge of the insolvency says the rolls belong to Nandi Fertiliser Agency and must be delivered. Advise Sagar Paper Agencies.\n(b) What would your answer be if, before the notice, the rolls had reached their destination and Trimurti Transport had told Nandi Fertiliser Agency that it was now holding them on its behalf in its warehouse?`,
    },
    conventions: [SGA, 'The price has not been paid or tendered.'],
    hints: ['Sections 46 and 50: does it matter that the property has passed?', 'Section 51(3) deals with an acknowledgement by the carrier after arrival.'],
    working: [{ title: 'Plan the answer', text: 'Provision (Sections 46, 50 and 52) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
    explanation: 'The buyer was insolvent, the seller unpaid and the goods in transit, so the notice was a good stoppage, whoever held the property. On the changed facts: the acknowledgement by the carrier ended the transit, so the notice came too late.',
    steps: [
      { text: 'Provision: under Section 46(1), an unpaid seller has its rights against the goods even though the property has passed. Under Section 50, when the buyer becomes insolvent, the unpaid seller who has parted with possession may resume possession while the goods are in the course of transit, and retain them until payment or tender of the price. Under Section 52(1), this may be done by notice to the carrier in possession.', marks: 2 },
      { text: 'Facts applied: Sagar Paper Agencies was unpaid, the buyer became insolvent on 7 August 2026, the rolls were still with Trimurti Transport, and notice was given to it on that day. The credit that had been allowed does not matter, and neither does the passing of the property.', marks: 2 },
      { text: 'Conclusion: the stoppage is effective, and Sagar Paper Agencies may retain the rolls until the price is paid or tendered.', marks: 1 },
      { text: 'Variation: under Section 51(3), if after arrival the carrier acknowledges to the buyer that it holds the goods on behalf of the buyer and continues in possession as bailee for the buyer, the transit is at an end.', marks: 1 },
      { text: 'Variation conclusion: the transit had ended before the notice, so the stoppage fails and Sagar Paper Agencies is left with a claim for the price.', marks: 1 },
    ],
  },
  {
    id: 'hw:L14:09',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c8',
    kind: 'long',
    difficulty: 'complex',
    marks: 7,
    prompt: {
      text: `Neha Joshi agreed to buy from Deccan Weavers, for ${r(240000)}, a hand-woven tapestry that is the only one of its design, and paid ${r(60000)} in advance. Before the delivery date of 15 September 2026, Deccan Weavers wrote that it would not deliver and would return the advance.\n\n(a) Neha Joshi wants the tapestry itself. Advise Neha Joshi.\n(b) What would your answer be if the goods had been ordinary machine-made carpets, freely on sale in the market?`,
    },
    conventions: [SGA],
    hints: ['Section 60 deals with repudiation before the date of delivery.', 'Section 58: are the goods specific or ascertained, and would money be enough?'],
    working: [{ title: 'Plan the answer', text: 'Provision (Sections 60, 57 and 58) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
    explanation: 'The seller repudiated before the delivery date, and the tapestry is specific and one of a kind, so the buyer may ask the court to direct delivery. On the changed facts: the remedy is damages and the refund of the advance.',
    steps: [
      { text: 'Provision: under Section 60, where a party repudiates before the date of delivery, the other may treat the contract as subsisting and wait, or treat it as rescinded and sue for damages. Under Section 57, the buyer may sue for damages for non-delivery. Under Section 58, in a suit on a contract to deliver specific or ascertained goods, the court may, if it thinks fit, direct performance without giving the seller the option of paying damages.', marks: 2 },
      { text: 'Facts applied: Deccan Weavers repudiated before 15 September 2026. The tapestry is specific, it is the only one of its design, and Neha Joshi wants the thing itself, so damages would not be an adequate remedy. An offer to return the advance does not give the seller a way out.', marks: 2 },
      { text: 'Conclusion: Neha Joshi may keep the contract alive and sue, and the court may direct Deccan Weavers to deliver the tapestry on payment of the balance of the price.', marks: 1 },
      { text: 'Variation: Section 58 is limited to specific or ascertained goods and is at the discretion of the court. Goods freely on sale can be bought elsewhere, so money is an adequate remedy, and the buyer may recover the advance as money paid for a consideration that has failed (Section 61(1)).', marks: 1 },
      { text: 'Variation conclusion: Neha Joshi may treat the contract as rescinded, recover the advance with any interest the court awards under Section 61(2), and claim damages for non-delivery, but will not get an order for delivery.', marks: 1 },
    ],
  },
  {
    id: 'hw:L14:10',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Which statement correctly compares the lien of an unpaid seller with the right of stoppage in transit?' },
    conventions: [SGA],
    hints: ['Ask of each right: who has the goods, and must the buyer be insolvent?'],
    working: [{ title: 'Compare the two', text: 'A lien retains possession and can be used against a solvent buyer. Stoppage regains possession and needs an insolvent buyer.' }],
    explanation: 'A lien keeps possession the seller still has; stoppage takes back possession the seller has given up, and only when the buyer is insolvent.',
    options: [
      { id: 'a', text: 'A lien retains possession and may be used against a solvent buyer; stoppage regains possession and needs an insolvent buyer' },
      { id: 'b', text: 'Both rights need an insolvent buyer' },
      { id: 'c', text: 'Both rights need the seller to be in possession of the goods' },
      { id: 'd', text: 'A lien regains possession and stoppage retains it' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Carried the condition for stoppage across to the lien.', why: 'A lien arises in three cases, and insolvency is only one of them.', key: true },
      { value: 'c', mistake: 'Required possession for stoppage.', why: 'Stoppage is for a seller who has parted with possession.' },
      { value: 'd', mistake: 'Swapped the two rights.', why: 'A lien keeps possession, and stoppage takes it back.' },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: when the buyer does not pay'),
  cardsLevel(T, 2, 'Cards: unpaid seller and auctions'),
  questionLevel(T, 3, 'recognition', 'Spot the rule', 8, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 3),
  }),
  questionLevel(T, 4, 'practice', 'Lien and stoppage', 6, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2', 'c3'],
    handwrittenIds: hw(2, 10),
  }),
  questionLevel(T, 5, 'guided', 'Working out the money', 6, 0.7, {
    kinds: ['mcq', 'tf', 'numeric'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c2', 'c4', 'c7'],
    handwrittenIds: hw(6),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Remedies and auctions', 6, 0.7, {
    templateIds: ['L14.mcq-remedy', 'L14.mcq-buyer-remedy', 'L14.mcq-resale', 'L14.mcq-auction', 'L14.tf-auction', 'L14.mcq-lien-right', 'L14.tf-stoppage'],
    handwrittenIds: hw(4, 5),
  }),
  questionLevel(T, 7, 'complex', 'Harder cases', 4, 0.7, {
    kinds: ['mcq', 'numeric', 'set'],
    difficulty: ['complex'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 8, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(9),
  }),
  questionLevel(T, 9, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 10, 'long', 'Exam-length cases', 2, 0.6, {
    templateIds: ['L14.long-resale-case', 'L14.long-auction-case', 'L14.set-stoppage-case', 'L14.set-rights-case'],
    handwrittenIds: hw(8),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Unpaid seller', definition: 'A seller who has not received or been tendered the whole of the price, or whose instrument taken as conditional payment has been dishonoured.' },
  { term: 'Tender', definition: 'A proper offer of payment of the price, which counts under the definition whether or not the seller takes the money.' },
  { term: 'Conditional payment', definition: 'A cheque, bill or note taken on the footing that the price is paid only if the instrument is honoured.' },
  { term: 'Lien', definition: 'The right of an unpaid seller in possession of the goods to retain them until the price is paid or tendered.' },
  { term: 'Waiver', definition: 'Giving up a right, by words or conduct, so that it can no longer be used.' },
  { term: 'Stoppage in transit', definition: 'The right of an unpaid seller, on the insolvency of the buyer, to resume possession of goods while they are in the course of transit.' },
  { term: 'Course of transit', definition: 'The period from delivery to a carrier for transmission to the buyer until the buyer or the agent of the buyer takes delivery from the carrier.' },
  { term: 'Insolvent', definition: 'Having ceased to pay debts in the ordinary course of business, or being unable to pay debts as they become due; the insolvency of the buyer is the condition for stoppage in transit.' },
  { term: 'Sub-sale', definition: 'A resale of the goods by the buyer to another person.' },
  { term: 'Suit for the price', definition: 'A claim for the agreed price itself, open where the property has passed or the price is payable on a day certain.' },
  { term: 'Damages for non-acceptance', definition: 'Compensation claimed by the seller when the buyer wrongfully neglects or refuses to accept and pay for the goods.' },
  { term: 'Reserved or upset price', definition: 'A minimum price, notified for an auction, below which the seller need not sell.' },
  { term: 'Pretended bidding', definition: 'Bids made for the seller, with no intention of buying, simply to push up the price.' },
  { term: 'Tax-paid price', definition: 'A contract price that already carries the tax chargeable when the contract is made.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U3',
    unitTitle: 'The Sale of Goods Act, 1930',
    title: 'Unpaid seller and auction sale',
    summary:
      'Who is an unpaid seller; the lien, stoppage in transit and resale; the effect of a sub-sale; the suit for the price, damages for non-acceptance and interest; the remedies of the buyer; the rules of an auction sale; and how a tax change after the contract moves the price.',
    order: 14,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
