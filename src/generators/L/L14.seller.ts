/**
 * L14 who is an unpaid seller (concept c1, Sections 45 and 46) and the lien of the unpaid seller
 * (concept c2, Sections 47 to 49, with Section 53 on sub-sales).
 */
import type { NumericQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { ACT, WHOLE, bankMcq, bankTf, err, meta, numericBody, pickVars, qtyText, rupees, rupeesIn, type Body, type McqScenario, type TfEntry } from './L14.shared';

// ---------------------------------------------------------------- c1: who is an unpaid seller

export const WHO_ASK = 'Who is an unpaid seller on these facts?';

export const WHO_KEY: Record<string, string> = {
  part: '{S}, because the whole of the price has not been paid or tendered',
  cheque: '{S}, because the cheque taken as conditional payment has been dishonoured',
  tender: 'No one, because {B} has tendered the whole of the price',
  agent: '{C}, because an agent of the seller who has paid the price and holds the endorsed bill of lading is in the position of a seller',
  absolute: 'No one, because the promissory note was taken as absolute payment of the price',
};

export const WHO_SCENARIOS: McqScenario[] = [
  {
    id: 'part',
    text: '{B} bought {G} from {S} for {P} and has paid all of it except {D}. The goods are still with {S}.',
    rule: 'Under Section 45(1), a seller is unpaid when the whole of the price has not been paid or tendered, so a balance of any size is enough.',
    wrong: [
      err('No one, because {B} has paid most of the price', 'Thought a large part payment is enough.', 'Section 45(1) looks at the whole of the price: even a small balance leaves the seller unpaid.', true),
      err('No one, because {S} still holds the goods and so has lost nothing', 'Confused being unpaid with having security.', 'Holding the goods is what gives the seller a remedy; it does not mean the seller has been paid.'),
      err('{B}, because {B} has paid for goods not yet received', 'Treated the buyer as the unpaid party.', 'An unpaid seller is a seller; a buyer who has paid in advance has other remedies.'),
    ],
  },
  {
    id: 'cheque',
    text: '{S} sold {G} to {B} for {P} and took a cheque from {B} as conditional payment. The bank dishonoured the cheque when it was presented.',
    rule: 'Under Section 45(1), a seller is unpaid when a bill of exchange or other negotiable instrument was received as conditional payment and the condition has failed because the instrument was dishonoured.',
    wrong: [
      err('No one, because {S} accepted a negotiable instrument for the price', 'Treated a conditional payment as final.', 'A cheque taken as conditional payment pays the price only if it is honoured.', true),
      err('No one, because a cheque is as good as cash once it has been handed over', 'Thought handing over a cheque ends the matter.', 'The condition on which the cheque was taken was that it would be honoured, and it was not.'),
      err('The bank, because it refused to pay on the cheque', 'Looked to the bank instead of the seller.', 'The bank sold nothing; the unpaid seller is the party who sold the goods.'),
    ],
  },
  {
    id: 'tender',
    text: '{B} bought {G} from {S} for {P}. On the due date {B} offered the full price in cash, in the proper way, but {S} refused to take it.',
    rule: 'Under Section 45(1), a seller is unpaid only when the whole of the price has been neither paid nor tendered; a proper tender of the whole price takes the seller out of the definition.',
    wrong: [
      err('{S}, because {S} has not actually received the money', 'Overlooked tender.', 'The definition says paid or tendered, so a proper tender that the seller refuses is enough.', true),
      err('{S}, because the refusal of the money cancels the tender', 'Thought a tender needs acceptance.', 'A tender is complete when properly made, whether or not the seller takes the money.'),
      err('{B}, because {B} still holds the money', 'Treated the buyer as the unpaid party.', 'The buyer owes the price; the buyer is not a seller of anything.'),
    ],
  },
  {
    id: 'agent',
    text: '{S} shipped {G} to {B} at a price of {P}. {C}, the agent of {S} for the shipment, paid {S} the price out of its own funds, and {S} endorsed the bill of lading to {C}. {B} has paid nothing.',
    rule: 'Under Section 45(2), a seller includes any person in the position of a seller, such as an agent of the seller to whom the bill of lading has been endorsed, or one who has paid the price.',
    wrong: [
      err('No one, because {S} has received the price in full', 'Looked only at the original seller.', 'Section 45(2) extends the term to a person in the position of a seller, and that person is still owed the price.', true),
      err('{S}, because only the party who made the contract can be a seller', 'Limited the term to the contracting party.', 'The original seller has been paid; the agent now stands in the position of a seller.'),
      err('{S} and {C} together, because each has played a part in the sale', 'Made two parties share the position.', 'The original seller has been paid and has nothing left to claim.'),
    ],
  },
  {
    id: 'absolute',
    text: '{S} sold {G} to {B} for {P} and took a promissory note of {B} for the whole amount, agreeing in writing to take it as absolute payment of the price. When the note fell due, {B} failed to pay it.',
    rule: 'Section 45(1) covers an instrument received as conditional payment. A note taken as absolute payment discharges the price, so the seller is left with a claim on the note, not the rights of an unpaid seller.',
    wrong: [
      err('{S}, because the note was not honoured', 'Applied the rule for conditional payment.', 'The rule on dishonour applies to an instrument taken as conditional payment; here the note was taken as absolute payment.', true),
      err('{S}, because a seller who holds only a note has not been paid', 'Ignored the agreement on the note.', 'The parties agreed that the note itself paid the price.'),
      err('{S}, because a negotiable instrument can never discharge a price', 'Ruled out payment by an instrument.', 'The parties may agree that an instrument is itself absolute payment.'),
    ],
  },
];

export const mcqUnpaidSellerTemplate = bankMcq({
  id: 'L14.mcq-unpaid-seller',
  conceptId: 'c1',
  difficulty: 'easy',
  ask: WHO_ASK,
  scenarios: WHO_SCENARIOS,
  key: WHO_KEY,
  hints: ['Has the whole of the price been paid or tendered?', 'If an instrument was given, was it taken as conditional or as absolute payment?'],
});

export const UNPAID_ENTRIES: TfEntry[] = [
  {
    id: 'part-t',
    text: '{S}, who has received part of the price of goods sold to {B} but not the whole of it, is an unpaid seller.',
    answer: true,
    reason: 'Under Section 45(1), a seller is unpaid when the whole of the price has not been paid or tendered.',
    mistake: 'Thought a part payment takes the seller out of the definition.',
    why: 'The definition speaks of the whole of the price.',
  },
  {
    id: 'part-f',
    text: '{S}, who has received most of the price of goods sold to {B}, is not an unpaid seller, because only a seller who has received nothing is unpaid.',
    answer: false,
    reason: 'Under Section 45(1), a seller is unpaid when the whole of the price has not been paid or tendered, so an unpaid balance of any size is enough.',
    mistake: 'Thought only a seller who has received nothing is unpaid.',
    why: 'Any balance of the price leaves the seller unpaid.',
  },
  {
    id: 'cheque-t',
    text: '{S}, who took a cheque from {B} as conditional payment of the price, is an unpaid seller once that cheque has been dishonoured.',
    answer: true,
    reason: 'Under Section 45(1), a seller is unpaid when a negotiable instrument received as conditional payment is dishonoured, so that the condition is not fulfilled.',
    mistake: 'Treated a conditional payment as final.',
    why: 'A cheque taken as conditional payment pays the price only if it is honoured.',
  },
  {
    id: 'cheque-f',
    text: 'Once {S} has taken a cheque from {B} as conditional payment of the price, {S} stops being an unpaid seller, even if the cheque is later dishonoured.',
    answer: false,
    reason: 'Under Section 45(1), a seller is unpaid when a negotiable instrument received as conditional payment is dishonoured, so that the condition is not fulfilled.',
    mistake: 'Treated a conditional payment as final.',
    why: 'The condition was that the cheque would be honoured.',
  },
  {
    id: 'property-t',
    text: '{S} can have the rights of an unpaid seller against the goods even though the property in them has passed to {B}.',
    answer: true,
    reason: 'Section 46(1) gives the unpaid seller these rights notwithstanding that the property in the goods may have passed to the buyer.',
    mistake: 'Tied the rights of the unpaid seller to ownership.',
    why: 'These rights exist by implication of law precisely because the seller may no longer be the owner.',
  },
  {
    id: 'property-f',
    text: 'Once the property in the goods has passed to {B}, {S} has no rights against the goods, even if the price has not been paid.',
    answer: false,
    reason: 'Section 46(1) gives the unpaid seller a lien, a right of stoppage in transit and a right of resale notwithstanding that the property in the goods may have passed to the buyer.',
    mistake: 'Tied the rights of the unpaid seller to ownership.',
    why: 'These rights exist by implication of law even after the property has passed.',
  },
  {
    id: 'withhold-t',
    text: 'Where the property in the goods has not passed to {B}, {S} as an unpaid seller has a right of withholding delivery similar to the rights of lien and stoppage in transit.',
    answer: true,
    reason: 'Under Section 46(2), where the property has not passed, the unpaid seller has, in addition to other remedies, a right of withholding delivery similar to and co-extensive with the rights of lien and stoppage in transit.',
    mistake: 'Thought the seller has these protections only after the property has passed.',
    why: 'A seller who still owns the goods is given a matching right to withhold delivery.',
  },
  {
    id: 'tender-f',
    text: '{S} remains an unpaid seller even after {B} has properly tendered the whole of the price and {S} has refused to take it.',
    answer: false,
    reason: 'Under Section 45(1), a seller is unpaid only when the whole of the price has not been paid or tendered, so a proper tender of the whole price is enough.',
    mistake: 'Overlooked tender.',
    why: 'The definition says paid or tendered.',
  },
];

export const tfUnpaidSellerTemplate = bankTf({
  id: 'L14.tf-unpaid-seller',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: UNPAID_ENTRIES,
  hints: ['Recall Section 45 on who is unpaid, and Section 46 on when the rights arise.'],
});

// ---------------------------------------------------------------- c2: lien

export const LIEN_ASK = 'What is the position of the seller on a lien over the goods?';

export const LIEN_KEY: Record<string, string> = {
  cash: '{S} may retain the goods until {B} pays or tenders the price',
  running: '{S} has no lien at present, because the term of credit has not expired and {B} is solvent',
  insolvent: '{S} may retain the goods until the price is paid or tendered, because {B} has become insolvent',
  expired: '{S} may retain the goods until the price is paid or tendered, because the term of credit has expired',
  part: '{S} may retain the rest of the goods, because the part delivery did not show any agreement to waive the lien',
  bailee: '{S} may retain the goods, though {S} now holds them as bailee for {B}',
  carrier: '{S} has lost the lien, because the goods were delivered to a carrier for {B} with no right of disposal reserved',
  possession: '{S} has lost the lien, because {B} has lawfully obtained possession of the goods',
  decree: '{S} still has the lien, because obtaining a decree for the price does not by itself end it',
  subsale: '{S} may retain the goods, because the sale by {B} was made without the assent of {S}',
  waiver: '{S} has lost the lien by waiver',
  estoppel: '{S} cannot set up the lien against {C}, because {S} led {C} to believe that no lien existed',
  assent: '{S} cannot hold the goods back from {C}, because {S} assented to the resale',
  title: '{S} cannot hold the goods back from {C}, because the transfer of the document of title by way of sale defeated the lien',
};

const NO_LIEN_PROPERTY = err('{S} has no lien, because the property has passed to {B}', 'Tied the lien to ownership.', 'Section 46(1) gives the lien notwithstanding that the property may have passed.');
const RESELL_AT_ONCE = err('{S} may sell the goods at once, without giving any notice to {B}', 'Jumped from the lien to a resale.', 'A lien is a right to keep the goods until paid; a resale is governed by Section 54.');

export const LIEN_SCENARIOS: McqScenario[] = [
  {
    id: 'cash',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit. The property has passed, but the goods are still in the godown of {S} and {B} has paid nothing.',
    rule: 'Under Section 47(1), an unpaid seller in possession may retain the goods until payment or tender of the price where they were sold without any stipulation as to credit.',
    wrong: [
      { ...NO_LIEN_PROPERTY, key: true },
      RESELL_AT_ONCE,
      err('{S} must deliver the goods and then sue for the price', 'Thought the seller must part with the goods first.', 'Without credit, the seller may keep the goods until paid.'),
    ],
  },
  {
    id: 'running',
    text: '{S} sold {G} to {B} for {P} on 90 days of credit. Thirty days later, the goods are still in the godown of {S}, {B} has asked for them, and {B} is solvent.',
    rule: 'Under Section 47(1), goods sold on credit carry a lien only once the term of credit has expired or the buyer has become insolvent; neither has happened.',
    wrong: [
      err('{S} may retain the goods, because {B} has not paid the price', 'Looked only at non-payment.', 'A seller who gave credit agreed to deliver before payment; the lien arises only when the term expires or the buyer becomes insolvent.', true),
      err('{S} may retain the goods, because a seller has a lien in every sale until the price is paid', 'Treated the lien as universal.', 'Section 47(1) lists the cases, and running credit to a solvent buyer is not one of them.'),
      err('{S} may retain the goods, because 90 days is an unusually long credit', 'Tested the length of the credit.', 'The Act asks only whether the term agreed has expired.'),
    ],
  },
  {
    id: 'insolvent',
    text: '{S} sold {G} to {B} for {P} on 90 days of credit. Thirty days later, with the goods still in the godown of {S}, {B} became insolvent.',
    rule: 'Under Section 47(1), the unpaid seller in possession has a lien where the buyer becomes insolvent, even though the term of credit has not expired.',
    wrong: [
      err('{S} has no lien, because the term of credit has not expired', 'Overlooked insolvency.', 'Insolvency of the buyer gives the lien even while credit is running.', true),
      NO_LIEN_PROPERTY,
      err('The contract ended on the insolvency, so {S} simply owns the goods again', 'Thought insolvency ends the contract.', 'Insolvency gives the seller a lien; it does not by itself end the sale.'),
    ],
  },
  {
    id: 'expired',
    text: '{S} sold {G} to {B} for {P} on 30 days of credit. The 30 days have passed, {B} has not paid, and the goods are still in the godown of {S}.',
    rule: 'Under Section 47(1), the unpaid seller in possession has a lien where goods sold on credit remain unpaid after the term of credit has expired.',
    wrong: [
      err('{S} has no lien, because {S} agreed to give credit', 'Thought a grant of credit gives up the lien for good.', 'Credit only postpones the lien; it arises when the term expires.', true),
      NO_LIEN_PROPERTY,
      RESELL_AT_ONCE,
    ],
  },
  {
    id: 'part',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit, and delivered a part of them to {B} without being paid. Nothing in the facts shows any agreement that the rest would be released. {B} has paid nothing.',
    rule: 'Under Section 48, an unpaid seller who has made part delivery may exercise the lien on the remainder, unless the part delivery shows an agreement to waive the lien.',
    wrong: [
      err('{S} has lost the lien over all the goods by delivering a part of them', 'Thought part delivery ends the whole lien.', 'Section 48 keeps the lien on the remainder unless the circumstances show an agreement to waive it.', true),
      err('{S} may take back the part already delivered', 'Stretched the lien to goods that have left the seller.', 'A lien depends on possession; goods the buyer has lawfully obtained are outside it.'),
      NO_LIEN_PROPERTY,
    ],
  },
  {
    id: 'bailee',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit. The parties agreed that {S} would keep the goods in its own godown as bailee for {B} until {B} sent for them. {B} has not paid.',
    rule: 'Under Section 47(2), the seller may exercise the lien even though the seller is in possession of the goods as agent or bailee for the buyer.',
    wrong: [
      err('{S} has no lien, because {S} now holds the goods only as bailee for {B}', 'Thought holding as bailee ends the lien.', 'Section 47(2) says the lien may be exercised notwithstanding possession as agent or bailee for the buyer.', true),
      NO_LIEN_PROPERTY,
      RESELL_AT_ONCE,
    ],
  },
  {
    id: 'carrier',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit, and handed the goods to {T} to carry to {B}, reserving no right of disposal. The goods are now on the road, and {B} has not paid.',
    rule: 'Under Section 49(1), the unpaid seller loses the lien on delivering the goods to a carrier for transmission to the buyer without reserving the right of disposal.',
    wrong: [
      err('{S} still has the lien, because {B} has not yet received the goods', 'Tied the end of the lien to receipt by the buyer.', 'The lien needs possession, and the seller gave that up on handing the goods to the carrier without reserving the right of disposal.', true),
      err('{S} still has the lien, because {B} has not paid', 'Looked only at non-payment.', 'A lien cannot outlast possession of the goods.'),
      err('{S} still has the lien, because {T} holds the goods for {S}', 'Treated the carrier as the agent of the seller.', 'A carrier taking goods for the buyer with no right of disposal reserved does not hold them for the seller.'),
    ],
  },
  {
    id: 'possession',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit. Using a delivery order that {S} had duly issued, {B} lawfully collected all the goods from the godown of {S}, and has not paid.',
    rule: 'Under Section 49(1), the unpaid seller loses the lien when the buyer or the agent of the buyer lawfully obtains possession of the goods.',
    wrong: [
      err('{S} may still retain the goods, because the price is unpaid', 'Thought the lien outlasts possession.', 'A lien is a right to keep possession; once the buyer lawfully has the goods, there is nothing to keep.', true),
      err('{S} may recover the goods from {B} under the lien', 'Thought a lien can be revived.', 'A lien that has ended gives no right to take the goods back.'),
      err('{S} has a right of stoppage in transit instead', 'Applied stoppage after delivery was complete.', 'The buyer already has the goods, so no transit remains.'),
    ],
  },
  {
    id: 'decree',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit, and kept the goods when {B} failed to pay. {S} then sued {B} and obtained a decree for the price, which {B} has not satisfied.',
    rule: 'Under Section 49(2), the unpaid seller does not lose the lien by reason only of having obtained a decree for the price.',
    wrong: [
      err('{S} has lost the lien, because the decree replaced it', 'Thought going to court gives up the lien.', 'Section 49(2) keeps the lien alive after a decree for the price.', true),
      err('{S} must hand the goods to the court that passed the decree', 'Invented a duty to surrender the goods.', 'The Act keeps the lien; it does not move the goods.'),
      RESELL_AT_ONCE,
    ],
  },
  {
    id: 'subsale',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit. Without telling {S}, {B} resold the goods to {C} while they were still in the godown of {S}, and no document of title was issued. {B} has not paid.',
    rule: 'Under Section 53(1), the lien of the unpaid seller is not affected by any sale or other disposition of the goods by the buyer, unless the seller has assented to it.',
    wrong: [
      err('{S} must hand the goods to {C}, because {C} is now the owner', 'Let a sub-sale defeat the lien.', 'A sub-sale defeats the lien only with the assent of the seller, or by the transfer of a document of title to a person who takes it in good faith for value.', true),
      NO_LIEN_PROPERTY,
      RESELL_AT_ONCE,
    ],
  },
  {
    id: 'waiver',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit. While the goods were still in the godown of {S}, {S} wrote to {B} that {S} gave up any right to hold them back for the price and would rely only on the promise of {B} to pay.',
    rule: 'Under Section 49(1), the unpaid seller loses the lien by waiver of it.',
    wrong: [
      err('{S} may retain the goods, because possession alone keeps the lien alive', 'Overlooked waiver.', 'A seller who gives up the lien loses it, though still in possession.', true),
      err('{S} may retain the goods, because a waiver must be made before a court', 'Added a formality.', 'Nothing in Section 49 requires any court process for a waiver.'),
      RESELL_AT_ONCE,
    ],
  },
  {
    id: 'estoppel',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit, and the goods stayed in the godown of {S}. Before buying them from {B}, {C} asked {S} whether it claimed any right to hold them, and {S} replied that it did not. Relying on that reply, {C} bought the goods from {B} and paid for them. {B} has not paid {S}.',
    rule: 'An unpaid seller also loses the lien by estoppel: a seller whose conduct leads a third party to believe that no lien exists cannot later set it up against that party.',
    wrong: [
      err('{S} may retain the goods, because the reply to {C} was not a contract', 'Overlooked estoppel.', 'A seller who leads another to act on the belief that there is no lien cannot go back on that.', true),
      NO_LIEN_PROPERTY,
      RESELL_AT_ONCE,
    ],
  },
  {
    id: 'assent',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit. {B} told {S} that it wished to resell the goods to {C}, and {S} agreed in writing to that resale. {B} resold the goods to {C} while they were still in the godown of {S}, no document of title being issued, and has not paid {S}.',
    rule: 'Under Section 53(1), a sale by the buyer does not affect the lien unless the seller has assented to it; here the seller assented.',
    wrong: [
      err('{S} may retain the goods, because a sale by the buyer never affects the lien', 'Forgot the exception for assent.', 'Section 53(1) keeps the lien unless the seller has assented, and this seller did.', true),
      NO_LIEN_PROPERTY,
      RESELL_AT_ONCE,
    ],
  },
  {
    id: 'title',
    text: '{S} sold {G} to {B} for {P}, with nothing said about credit, and gave {B} a delivery order for them, a document of title to the goods. While the goods stayed in the godown of {S}, {B} sold them to {C} and transferred the delivery order to {C}, which took it in good faith and paid for it. {B} has not paid {S}.',
    rule: 'Under the proviso to Section 53(1), where a document of title issued to the buyer is transferred by way of sale to a person who takes it in good faith and for consideration, the lien is defeated.',
    wrong: [
      err('{S} may retain the goods, because {S} never assented to the resale', 'Overlooked the proviso on documents of title.', 'The proviso defeats the lien, without the assent of the seller, when a document of title passes by way of sale to a person taking it in good faith for consideration.', true),
      NO_LIEN_PROPERTY,
      RESELL_AT_ONCE,
    ],
  },
];

export const mcqLienRightTemplate = bankMcq({
  id: 'L14.mcq-lien-right',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: LIEN_ASK,
  scenarios: LIEN_SCENARIOS,
  key: LIEN_KEY,
  version: 2,
  conventions: ['Unless the facts say so, no document of title has been issued and no right of resale has been reserved.'],
  hints: ['Is the seller unpaid and still in possession?', 'Sections 47 and 48 give the lien; Section 49 lists how it ends; Section 53 deals with a resale by the buyer.'],
});

export const LIEN_ENTRIES: TfEntry[] = [
  {
    id: 'possession-t',
    text: 'The lien of {S} as an unpaid seller depends on {S} being in possession of the goods.',
    answer: true,
    reason: 'Under Section 47(1), the lien belongs to the unpaid seller who is in possession of the goods, and it is a right to retain that possession.',
    mistake: 'Thought a lien can reach goods already handed over.',
    why: 'A lien is a right to keep possession, not to recover it.',
  },
  {
    id: 'price-f',
    text: 'The lien of {S} as an unpaid seller lets {S} keep the goods until {B} pays both the price and the charges of {S} for storing them under the lien.',
    answer: false,
    reason: 'Under Section 47(1), the lien is to retain possession until payment or tender of the price, so it does not secure a charge for keeping the goods.',
    mistake: 'Extended the lien beyond the price.',
    why: 'The words of Section 47(1) are payment or tender of the price.',
  },
  {
    id: 'bailee-t',
    text: '{S} may exercise a lien on goods that {S} is holding as bailee for {B}.',
    answer: true,
    reason: 'Under Section 47(2), the seller may exercise the lien even though in possession of the goods as agent or bailee for the buyer.',
    mistake: 'Thought holding as bailee ends the lien.',
    why: 'Section 47(2) expressly keeps the lien.',
  },
  {
    id: 'credit-f',
    text: 'Having sold goods to {B} on credit, {S} can never have a lien on them, even after the term of credit has expired.',
    answer: false,
    reason: 'Under Section 47(1), goods sold on credit carry a lien once the term of credit has expired or the buyer has become insolvent.',
    mistake: 'Thought credit gives up the lien for good.',
    why: 'Credit only postpones the lien.',
  },
  {
    id: 'decree-f',
    text: '{S} loses the lien as soon as {S} obtains a decree against {B} for the price.',
    answer: false,
    reason: 'Under Section 49(2), the unpaid seller does not lose the lien by reason only of having obtained a decree for the price.',
    mistake: 'Thought a decree replaces the lien.',
    why: 'The decree and the lien can stand together until the price is paid.',
  },
  {
    id: 'part-t',
    text: 'Where {S} has delivered a part of the goods to {B}, {S} may still exercise a lien on the remainder, unless the part delivery shows an agreement to waive the lien.',
    answer: true,
    reason: 'Section 48 keeps the lien on the remainder after a part delivery, unless the part delivery was made in circumstances showing an agreement to waive it.',
    mistake: 'Thought part delivery ends the whole lien.',
    why: 'Part delivery ends the lien only on the goods delivered.',
  },
  {
    id: 'carrier-f',
    text: '{S} keeps the lien after handing the goods to a carrier for {B} without reserving the right of disposal, because the goods have not yet reached {B}.',
    answer: false,
    reason: 'Under Section 49(1), the lien is lost on delivery to a carrier for transmission to the buyer without reserving the right of disposal.',
    mistake: 'Tied the end of the lien to receipt by the buyer.',
    why: 'The lien ends when the seller gives up possession.',
  },
  {
    id: 'subsale-t',
    text: 'A resale of the goods by {B} to {C}, made without the assent of {S} and with no document of title, does not affect the lien of {S}.',
    answer: true,
    reason: 'Under Section 53(1), the lien is not affected by any sale or other disposition by the buyer unless the seller has assented to it.',
    mistake: 'Let a sub-sale defeat the lien.',
    why: 'The seller is not bound by a resale to which the seller has not assented.',
  },
];

export const tfLienTemplate = bankTf({
  id: 'L14.tf-lien',
  conceptId: 'c2',
  difficulty: 'easy',
  entries: LIEN_ENTRIES,
  hints: ['A lien is a right to keep possession until the price is paid or tendered.', 'Sections 47 to 49 say when it arises and how it ends.'],
});

// ---------------------------------------------------------------- c2: what ends the lien, in rupees

export const numLienTenderTemplate: Template<NumericQuestion> = {
  ...meta('L14.num-lien-tender', 'c2', 'numeric', 'medium', 2, 2),
  generate(rng): Body<NumericQuestion> | null {
    const v = pickVars(rng);
    const qty = rng.step(100, 600, 20);
    const rate = rng.step(2000, 9000, 100);
    const name = rng.pick(['bags of pepper', 'cartons of tiles', 'drums of paint', 'bales of jute']);
    const price = qty * rate;
    const advance = Math.round((price * rng.int(1, 4)) / 10 / 1000) * 1000;
    const storage = rng.step(5000, 30000, 1000);
    const answer = price - advance;
    return numericBody({
      prompt: rich(
        `${v.S} sold ${qtyText(qty)} ${name} to ${v.B} at ${rupees(rate)} each, with nothing said about credit, and received an advance of ${rupees(advance)}. The goods remain in the godown of ${v.S}, which is holding them under a lien. ${v.S} has also spent ${rupees(storage)} on storing them during the lien. How much must ${v.B} pay or tender to bring the lien to an end?`,
      ),
      conventions: [ACT, WHOLE],
      hints: ['What does Section 47(1) say the seller may retain the goods until?', 'Work out the price first, then take off what has been paid.'],
      working: [
        { title: 'The price', text: `${qtyText(qty)} × ${rupees(rate)} = ${rupees(price)}` },
        { title: 'The unpaid price', text: `${rupees(price)} − ${rupees(advance)} = ${rupees(answer)}` },
      ],
      explanation: `The lien lasts until payment or tender of the price, so ${rupees(answer)} ends it. The storage cost is not part of the price, so the lien does not secure it; any claim for it under Section 44 stands apart from the lien.`,
      answer,
      errors: [
        err(answer + storage, 'Added the storage cost to the sum secured by the lien.', 'Section 47(1) lets the seller retain the goods until payment or tender of the price; a charge for keeping them is not part of the price.', true),
        err(price, 'Ignored the advance.', 'Only what is still unpaid of the price has to be paid or tendered.'),
        err(price + storage, 'Ignored the advance and added the storage cost.', 'The advance counts towards the price, and the storage cost does not.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const qty = Number(/ sold ([\d,]+) /.exec(t)?.[1]?.replace(/,/g, ''));
    const [rate, advance, storage] = rupeesIn(t);
    if (!(qty > 0) || rate === undefined || advance === undefined || storage === undefined) return false;
    return Math.abs(q.answer - (qty * rate - advance)) < 1e-6 && advance > 0 && advance < qty * rate;
  },
};

export const sellerTemplates: Template[] = [mcqUnpaidSellerTemplate, tfUnpaidSellerTemplate, mcqLienRightTemplate, tfLienTemplate, numLienTenderTemplate] as Template[];
