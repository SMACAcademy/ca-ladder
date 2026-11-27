/**
 * L14 stoppage in transit (concept c3): the right under Section 50, the duration of transit under
 * Section 51, how it is exercised under Section 52, and the effect of a sub-sale under Section 53.
 */
import type { McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { ACT, TF_ASK, bankMcq, bankTf, err, fill, mcqBody, mcqOk, meta, pickVars, readBack, rupees, rupeesIn, sumOf, type Body, type McqScenario, type TfEntry, type Vars } from './L14.shared';

export const STOP_ASK = 'Is the stoppage in transit by the seller effective?';

export const STOP_KEY: Record<string, string> = {
  valid: 'Yes: {B} is insolvent, the price is unpaid and the goods are still in the course of transit',
  solvent: 'No: the right of stoppage arises only when the buyer has become insolvent',
  midway: 'No: the transit ended when the agent of {B} obtained delivery before the goods reached the destination',
  ack: 'No: the transit ended when {T} acknowledged to {B} that it held the goods for {B}',
  rejected: 'Yes: the buyer rejected the goods and {T} still has them, so the transit has not ended',
  refusal: 'No: the transit is deemed to have ended when {T} wrongfully refused to deliver the goods to {B}',
  part: 'Yes: the rest of the goods may be stopped, as the part delivery did not show an agreement to give up the whole',
  late: 'No: the notice reached the head office too late for it to tell the driver before delivery',
  subsale: 'Yes: the resale by {B} does not affect the right, because {S} did not assent to it',
  title: 'No: the right was defeated when the document of title was transferred by way of sale to a person who took it in good faith for consideration',
  pledge: 'Yes, but only subject to the rights of {C} as pledgee, and {S} may require {C} to look first to any other security of {B} that it holds',
};

const BASE = '{S} sold {G} to {B} for {P} on credit, and handed the goods to {T} for carriage to the town of {B}, reserving no right of disposal.';

const NOT_PAID = (mistake: string, why: string) => err('Yes: {S} has not been paid and may always recall the goods', mistake, why);
const CARRIER_HAS = (mistake: string, why: string) => err('Yes: the goods are still with {T}', mistake, why);

export const STOP_SCENARIOS: McqScenario[] = [
  {
    id: 'valid',
    text: `${BASE} While the truck was on the road, {B} became insolvent. {S} at once gave notice of its claim to {T}, which received it in time to hold back the goods.`,
    rule: 'Under Section 50, the unpaid seller who has parted with possession may stop the goods in the course of transit when the buyer has become insolvent; under Section 52(1), notice to the carrier in time is enough.',
    wrong: [
      err('No: {S} lost every right in the goods on handing them to {T}', 'Confused the end of the lien with the end of every right.', 'Handing the goods to a carrier ends the lien, and that is the moment the right of stoppage begins.', true),
      err('No: {S} must take actual possession of the goods from {T}', 'Thought actual possession is the only way.', 'Under Section 52(1), notice to the carrier is an alternative to taking actual possession.'),
      err('No: the property in the goods has passed to {B}', 'Tied stoppage to ownership.', 'Section 46(1) gives the right notwithstanding that the property may have passed.'),
    ],
  },
  {
    id: 'solvent',
    text: `${BASE} While the truck was on the road, {S} heard that {B} was slow in paying its bills, though {B} was not insolvent and the credit had expired. {S} gave notice of its claim to {T}.`,
    rule: 'Section 50 gives the right of stoppage only when the buyer of the goods becomes insolvent. Non-payment alone is not enough.',
    wrong: [
      { ...NOT_PAID('Thought non-payment alone is enough.', 'Section 50 requires the insolvency of the buyer.'), key: true },
      CARRIER_HAS('Tested only whether transit continues.', 'Transit is one condition; the insolvency of the buyer is another.'),
      err('Yes: the credit has expired', 'Applied the rule for a lien to stoppage.', 'The expiry of credit gives a lien to a seller in possession; it does not give a right of stoppage.'),
    ],
  },
  {
    id: 'midway',
    text: `${BASE} {B} became insolvent. At a depot on the way, an agent sent by {B} met the truck and took delivery of all the goods. {S} gave notice of its claim to {T} the next day.`,
    rule: 'Under Section 51(2), if the buyer or the agent of the buyer obtains delivery before the goods arrive at the destination, the transit is at an end.',
    wrong: [
      err('Yes: the goods had not reached the destination named in the contract', 'Thought transit runs to the destination in every case.', 'Section 51(2) ends the transit when the buyer or the agent of the buyer obtains delivery before arrival.', true),
      NOT_PAID('Ignored the end of the transit.', 'The right lasts only while the goods are in the course of transit.'),
      err('Yes: an agent cannot take delivery on behalf of an insolvent buyer', 'Invented a limit on the agent.', 'Delivery to the agent of the buyer ends the transit just as delivery to the buyer does.'),
    ],
  },
  {
    id: 'ack',
    text: `${BASE} When the goods reached that town, {T} told {B} that it was now holding them on behalf of {B} in its own warehouse, and {B} agreed. {B} then became insolvent, and {S} gave notice of its claim to {T}.`,
    rule: 'Under Section 51(3), if after arrival the carrier acknowledges to the buyer that it holds the goods on behalf of the buyer and continues in possession as bailee for the buyer, the transit is at an end.',
    wrong: [
      { ...CARRIER_HAS('Looked only at who physically holds the goods.', 'After the acknowledgement the carrier holds the goods as bailee for the buyer, not as a carrier.'), key: true },
      NOT_PAID('Ignored the end of the transit.', 'The right lasts only while the goods are in the course of transit.'),
      err('Yes: the goods were never physically handed to {B}', 'Thought transit ends only on physical delivery.', 'An acknowledgement by the carrier after arrival also ends the transit.'),
    ],
  },
  {
    id: 'rejected',
    text: `${BASE} On arrival {B} rejected the goods and {T} kept them in its warehouse, as {S} had refused to take them back. {B} then became insolvent, and {S} gave notice of its claim to {T}.`,
    rule: 'Under Section 51(4), if the buyer rejects the goods and the carrier continues in possession, the transit is not deemed to be at an end, even if the seller has refused to receive them back.',
    wrong: [
      err('No: the goods reached the destination, so the transit is over', 'Thought arrival always ends the transit.', 'Where the buyer rejects the goods and the carrier keeps them, Section 51(4) says the transit continues.', true),
      err('No: {S} refused to take the goods back and so gave up the right', 'Treated the refusal as a waiver.', 'Section 51(4) says the transit continues even if the seller has refused to receive them back.'),
      err('No: a buyer who rejects goods has no part in the transit', 'Thought rejection ends the transit.', 'The goods are still in the hands of the carrier, so the transit continues.'),
    ],
  },
  {
    id: 'refusal',
    text: `${BASE} On arrival {B} asked for the goods, but {T} wrongfully refused to deliver them. {B} then became insolvent, and {S} gave notice of its claim to {T}.`,
    rule: 'Under Section 51(6), where the carrier wrongfully refuses to deliver the goods to the buyer, the transit is deemed to be at an end.',
    wrong: [
      { ...CARRIER_HAS('Looked only at who physically holds the goods.', 'Section 51(6) treats the transit as ended when the carrier wrongfully refuses delivery to the buyer.'), key: true },
      NOT_PAID('Ignored the end of the transit.', 'The right lasts only while the goods are in the course of transit.'),
      err('Yes: {B} never received the goods', 'Thought transit ends only on physical delivery.', 'A wrongful refusal by the carrier also ends the transit.'),
    ],
  },
  {
    id: 'part',
    text: `${BASE} On arrival {T} delivered a part of the goods to {B}, the rest being left on its truck for the next day, and nothing showed any agreement to give up possession of the whole. {B} then became insolvent, and {S} gave notice of its claim to {T} for the rest.`,
    rule: 'Under Section 51(7), where part delivery has been made to the buyer, the remainder may be stopped in transit, unless the part delivery shows an agreement to give up possession of the whole.',
    wrong: [
      err('No: part delivery ended the transit of all the goods', 'Thought part delivery ends the whole transit.', 'Section 51(7) lets the seller stop the remainder unless the part delivery shows an agreement to give up the whole.', true),
      err('Yes: {S} may also recover the part already delivered', 'Stretched the right to goods out of transit.', 'Only the goods still in transit can be stopped.'),
      err('No: the goods had reached the town of {B}', 'Thought arrival always ends the transit.', 'The transit lasts until the buyer or the agent of the buyer takes delivery.'),
    ],
  },
  {
    id: 'late',
    text: `${BASE} {B} became insolvent. {S} sent a notice to the head office of {T} in another city, ten minutes before the truck, which was out of contact, reached {B} and the driver handed over the goods.`,
    rule: 'Under Section 52(1), a notice to the principal of the person in possession works only if given at such a time that the principal, using reasonable diligence, can pass it on in time to prevent delivery to the buyer.',
    wrong: [
      err('Yes: notice to the head office of the carrier is always enough', 'Forgot the timing condition.', 'Notice to the principal must be given in time for it to reach the servant or agent before delivery.', true),
      NOT_PAID('Ignored the end of the transit.', 'The goods had been delivered, so nothing remained to stop.'),
      err('Yes: {T} must recover the goods from {B} at its own cost', 'Made the carrier undo the delivery.', 'A notice given too late has no effect on a delivery already made.'),
    ],
  },
  {
    id: 'subsale',
    text: `${BASE} While the goods were on the road, {B} resold them to {C} without telling {S}, no document of title being involved, and then became insolvent. {S} gave notice of its claim to {T} in time.`,
    rule: 'Under Section 53(1), the right of stoppage is not affected by any sale or other disposition by the buyer, unless the seller has assented to it.',
    wrong: [
      err('No: {C} became the owner when {B} resold the goods', 'Let a sub-sale defeat the right.', 'A sub-sale defeats the right only with the assent of the seller, or by the transfer of a document of title to a person who takes it in good faith for consideration.', true),
      err('No: the right ended when {B} dealt with the goods', 'Thought any dealing by the buyer ends the transit.', 'The transit ends on delivery to the buyer or the agent of the buyer, not on a resale.'),
      err('No: the property in the goods has passed to {B}', 'Tied stoppage to ownership.', 'Section 46(1) gives the right notwithstanding that the property may have passed.'),
    ],
  },
  {
    id: 'title',
    text: `${BASE} {T} issued a lorry receipt, a document of title to the goods, in the name of {B}. While the goods were on the road, {B} sold them to {C} and endorsed that document to {C}, which took it in good faith and paid for it. {B} then became insolvent, and {S} gave notice of its claim to {T}.`,
    rule: 'Under the proviso to Section 53(1), where a document of title issued to the buyer is transferred by way of sale to a person who takes it in good faith and for consideration, the right of stoppage is defeated.',
    wrong: [
      err('Yes: {S} never assented to the resale', 'Overlooked the proviso on documents of title.', 'The proviso defeats the right, without the assent of the seller, when a document of title is transferred by way of sale to a person who takes it in good faith for consideration.', true),
      CARRIER_HAS('Looked only at who physically holds the goods.', 'The right is defeated by the transfer of the document, wherever the goods are.'),
      err('Yes: a sub-buyer always takes subject to the rights of the unpaid seller', 'Applied the general rule without its proviso.', 'The general rule in Section 53(1) has a proviso for documents of title.'),
    ],
  },
  {
    id: 'pledge',
    text: `${BASE} {T} issued a lorry receipt, a document of title to the goods, in the name of {B}. While the goods were on the road, {B} pledged that document to {C}, which took it in good faith for a loan of {D}. {B} then became insolvent, and {S} gave notice of its claim to {T}.`,
    rule: 'Under the proviso to Section 53(1), where the document is transferred by way of pledge, the right of stoppage can be exercised only subject to the rights of the pledgee. Under Section 53(2), the seller may require the pledgee to satisfy the loan first, as far as possible, out of other goods or securities of the buyer in its hands.',
    wrong: [
      err('No: a pledge defeats the right just as a sale does', 'Treated a pledge like a sale.', 'A sale of the document defeats the right; a pledge only makes it subject to the rights of the pledgee.', true),
      err('Yes: {C} loses its security, because {S} never assented to the pledge', 'Overlooked the proviso on documents of title.', 'The proviso protects a person who takes the document in good faith for consideration, without the assent of the seller.'),
      err('No: any dealing with a document of title ends the transit', 'Confused the end of the transit with a defeat of the right.', 'The transit ends on delivery to the buyer or the agent of the buyer, not on a dealing with the document.'),
    ],
  },
];

export const mcqStoppageTemplate = bankMcq({
  id: 'L14.mcq-stoppage',
  conceptId: 'c3',
  difficulty: 'complex',
  ask: STOP_ASK,
  scenarios: STOP_SCENARIOS,
  key: STOP_KEY,
  version: 2,
  conventions: ['The price has not been paid or tendered.'],
  hints: ['Three tests: is the seller unpaid, is the buyer insolvent, and are the goods still in the course of transit?', 'Section 51 says when the transit ends; Section 53 deals with a resale by the buyer.'],
});

export const STOP_ENTRIES: TfEntry[] = [
  {
    id: 'insolvent-t',
    text: '{S} can stop goods in transit to {B} only if {B} has become insolvent.',
    answer: true,
    reason: 'Section 50 gives the unpaid seller the right of stoppage when the buyer of the goods becomes insolvent.',
    mistake: 'Thought non-payment alone is enough.',
    why: 'Insolvency of the buyer is a condition of the right.',
  },
  {
    id: 'unpaid-f',
    text: 'If {B} has not paid when the credit expires, {S} can stop the goods in transit, even though {B} is solvent.',
    answer: false,
    reason: 'Section 50 gives the unpaid seller the right of stoppage only when the buyer of the goods becomes insolvent.',
    mistake: 'Thought non-payment alone is enough.',
    why: 'Insolvency of the buyer is a condition of the right.',
  },
  {
    id: 'notice-t',
    text: '{S} may stop goods in transit either by taking actual possession of them or by giving notice of its claim to {T}, the carrier holding them.',
    answer: true,
    reason: 'Under Section 52(1), the right is exercised by taking actual possession of the goods or by giving notice of the claim to the carrier or other bailee in possession.',
    mistake: 'Thought actual possession is the only way.',
    why: 'Notice to the carrier is an alternative.',
  },
  {
    id: 'cost-f',
    text: 'When {S} stops goods in transit by notice, {T}, the carrier, must re-deliver them to {S} at the expense of {T}.',
    answer: false,
    reason: 'Under Section 52(2), the carrier must re-deliver the goods to, or according to the directions of, the seller, and the expenses of re-delivery are borne by the seller.',
    mistake: 'Put the cost of re-delivery on the carrier.',
    why: 'The seller, who gave the notice, pays for the re-delivery.',
  },
  {
    id: 'acquired-f',
    text: 'A resale of the goods by {B} to {C} while they are in transit always defeats the right of stoppage of {S}.',
    answer: false,
    reason: 'Under Section 53(1), the right is not affected by a sale or other disposition by the buyer unless the seller has assented, or a document of title has been transferred by way of sale to a person taking it in good faith for consideration.',
    mistake: 'Let a sub-sale defeat the right.',
    why: 'A sub-sale defeats the right only in the two cases the section names.',
  },
  {
    id: 'rejected-t',
    text: 'If {B} rejects the goods and {T}, the carrier, stays in possession of them, the transit is not at an end, even if {S} has refused to take them back.',
    answer: true,
    reason: 'Under Section 51(4), if the goods are rejected by the buyer and the carrier continues in possession, the transit is not deemed to be at an end, even if the seller has refused to receive them back.',
    mistake: 'Thought arrival or rejection ends the transit.',
    why: 'The goods have not come into the hands of the buyer.',
  },
  {
    id: 'arrival-f',
    text: 'The transit always ends the moment the goods arrive at the town of {B}, whoever then holds them.',
    answer: false,
    reason: 'Under Section 51(1), the goods are in transit until the buyer or the agent of the buyer takes delivery of them from the carrier.',
    mistake: 'Thought arrival always ends the transit.',
    why: 'The test is delivery to the buyer or the agent of the buyer, or an acknowledgement by the carrier.',
  },
  {
    id: 'early-t',
    text: 'If {B} obtains delivery from {T}, the carrier, before the goods reach the agreed destination, the transit is at an end.',
    answer: true,
    reason: 'Under Section 51(2), if the buyer or the agent of the buyer obtains delivery before the goods arrive at the appointed destination, the transit is at an end.',
    mistake: 'Thought transit runs to the destination in every case.',
    why: 'Delivery to the buyer ends the transit wherever it happens.',
  },
];

export const tfStoppageTemplate = bankTf({
  id: 'L14.tf-stoppage',
  conceptId: 'c3',
  difficulty: 'medium',
  entries: STOP_ENTRIES,
  hints: ['Section 50 gives the right; Section 51 fixes the duration of transit; Section 52 says how the right is exercised.'],
});

// ---------------------------------------------------------------- c3: set on a stoppage

const SET_ID = 'L14.set-stoppage-case';
const SET_VERSION = 1;

export const SET_FACTS =
  '{S} sold {G} to {B} for {P} on 30 days of credit and handed them to {T} for carriage to {B}, reserving no right of disposal. Before the goods arrived, {B} was adjudged insolvent. {S} gave notice to {T} not to deliver, and {T} received it in time. Answer each part.';

export const SET_A = 'Stoppage in transit, because the goods have left the possession of {S} and {B} is insolvent';
export const SET_C = '{S} could not stop the goods, because the transit ended when the agent of {B} obtained delivery';

export const setStoppageCaseTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c3', 'set', 'complex', 4, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const v: Vars = pickVars(rng);
    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: SET_ID, topicId: 'L14', conceptId: 'c3', difficulty: 'complex' as const, conventions: [], hints: [], working: [] };
    const a = mcqBody(rng, {
      prompt: rich('(a) Which right has the seller used?'),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'The seller had parted with possession and the buyer was insolvent, so the right is stoppage in transit under Section 50.',
      correct: fill(SET_A, v),
      errors: [
        err(fill('Lien, because {S} has not been paid', v), 'Confused lien with stoppage.', 'A lien needs possession, and the seller gave that up on handing the goods to the carrier.', true),
        err(fill('Resale, because {B} has become insolvent', v), 'Confused stoppage with resale.', 'The seller has only ordered the carrier to hold back the goods; nothing has been resold.'),
        err(fill('Rescission of the contract, because {B} has defaulted', v), 'Thought stoppage rescinds the sale.', 'Under Section 54(1), a contract of sale is not rescinded by the mere exercise of the right of stoppage.'),
      ],
    });
    const statement = rng.pick(STOP_ENTRIES.filter((e) => ['cost-f', 'notice-t', 'rejected-t', 'early-t'].includes(e.id)));
    const c = mcqBody(rng, {
      prompt: rich(fill('(c) What would the position be if, before the notice was given, an agent of {B} had taken delivery of the goods from {T} at a depot on the way?', v)),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'Under Section 51(2), delivery to the agent of the buyer before arrival at the destination ends the transit.',
      correct: fill(SET_C, v),
      errors: [
        err(fill('{S} could still stop the goods, because they had not reached the destination', v), 'Thought transit runs to the destination in every case.', 'Section 51(2) ends the transit when the buyer or the agent of the buyer obtains delivery before arrival.', true),
        err(fill('{S} could stop the goods, because an insolvent buyer cannot appoint an agent', v), 'Invented a limit on the agent.', 'Delivery to the agent of the buyer ends the transit just as delivery to the buyer does.'),
        err(fill('{T} would have to pay {S} the price', v), 'Made the carrier liable for the price.', 'The carrier is not the buyer; the seller would have to prove for the price in the insolvency.'),
      ],
    });
    if (a === null || c === null) return null;
    const verdict = statement.answer;
    const tf: Body<TfQuestion> = {
      prompt: rich(`(b) ${TF_ASK}\n\n${fill(statement.text, v)}`),
      conventions: [],
      hints: ['Recall Sections 51 and 52.'],
      working: [],
      explanation: `${verdict ? 'True' : 'False'}. ${fill(statement.reason, v)}`,
      answer: verdict,
      reason: fill(statement.reason, v),
      errors: [err(!verdict, fill(statement.mistake, v), fill(statement.why, v), true)],
    };
    return {
      prompt: rich(fill(SET_FACTS, v)),
      conventions: [ACT],
      hints: ['Who has the goods now, and is the buyer insolvent?', 'Part (c) asks when the transit ends.'],
      working: [{ title: 'The right', text: 'The seller has parted with possession, the price is unpaid, the buyer is insolvent and the goods are in transit: Sections 50 to 52.' }],
      explanation: 'The notice to the carrier in time is a good stoppage. It would have come too late if the agent of the buyer had already taken delivery.',
      items: [
        { ...base, ...a, id: id(1), kind: 'mcq', marks: 1 } as McqQuestion,
        { ...base, ...tf, id: id(2), kind: 'tf', marks: 2, conventions: [], hints: [], working: [] } as TfQuestion,
        { ...base, ...c, id: id(3), kind: 'mcq', marks: 1 } as McqQuestion,
      ],
    };
  },
  verify(q) {
    const v = readBack(SET_FACTS, q.prompt.text);
    const [a, b, c] = q.items;
    if (v === null || rupeesIn(q.prompt.text).length !== 1) return false;
    if (q.items.length !== 3 || a?.kind !== 'mcq' || b?.kind !== 'tf' || c?.kind !== 'mcq') return false;
    const head = `(b) ${TF_ASK}\n\n`;
    if (!b.prompt.text.startsWith(head)) return false;
    const statement = b.prompt.text.slice(head.length);
    const hits = STOP_ENTRIES.filter((e) => readBack(e.text, statement) !== null);
    return (
      rupees(rupeesIn(q.prompt.text)[0] ?? 0) === v.P &&
      mcqOk(a, fill(SET_A, v)) &&
      hits.length === 1 &&
      hits[0]?.answer === b.answer &&
      mcqOk(c, fill(SET_C, v)) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c3: lien and stoppage compared

export const COMPARE_ENTRIES: TfEntry[] = [
  {
    id: 'essence-t',
    text: 'The essence of the lien of {S} is to retain possession of the goods, while the essence of stoppage in transit is to regain it.',
    answer: true,
    reason: 'Under Section 47(1), a lien is a right to retain possession; under Section 50, stoppage is a right to resume possession that has been given up.',
    mistake: 'Treated the two rights as the same.',
    why: 'A lien keeps possession; stoppage takes it back.',
  },
  {
    id: 'solvent-t',
    text: '{S} may exercise a lien though {B} is solvent, but may stop goods in transit only if {B} is insolvent.',
    answer: true,
    reason: 'Section 47(1) gives a lien where no credit was agreed or the credit has expired, whether or not the buyer is insolvent; Section 50 requires the insolvency of the buyer.',
    mistake: 'Required insolvency for both rights, or for neither.',
    why: 'Insolvency is one case of a lien, but the only case of stoppage.',
  },
  {
    id: 'begins-t',
    text: 'The right of {S} to stop goods in transit can begin only when the lien of {S} has ended by the handing over of the goods to {T}, the carrier.',
    answer: true,
    reason: 'The lien ends on delivery to a carrier with no right of disposal reserved (Section 49(1)), and stoppage is open to a seller who has parted with possession (Section 50).',
    mistake: 'Thought both rights can run together.',
    why: 'One needs possession, and the other needs possession to have been given up.',
  },
  {
    id: 'possession-f',
    text: 'Both the lien of {S} and the right of {S} to stop goods in transit require {S} to be in possession of the goods.',
    answer: false,
    reason: 'A lien needs possession (Section 47(1)), but stoppage is for a seller who has parted with possession (Section 50).',
    mistake: 'Required possession for stoppage.',
    why: 'Stoppage exists for the seller who has given up possession.',
  },
  {
    id: 'insolvent-f',
    text: '{S} has a lien on goods sold to {B} without credit only if {B} has become insolvent.',
    answer: false,
    reason: 'Under Section 47(1), insolvency is only one of three cases; goods sold without any stipulation as to credit carry a lien whether or not the buyer is insolvent.',
    mistake: 'Carried the condition for stoppage across to the lien.',
    why: 'Insolvency is a condition of stoppage, not of every lien.',
  },
  {
    id: 'ends-f',
    text: 'The right of {S} to stop goods in transit ends as soon as the goods leave the possession of {S}.',
    answer: false,
    reason: 'That is when the lien ends. Under Section 51(1), the right of stoppage lasts until the buyer or the agent of the buyer takes delivery from the carrier.',
    mistake: 'Gave stoppage the end point of the lien.',
    why: 'Stoppage starts where the lien stops, and runs until delivery to the buyer.',
  },
];

export const tfLienStoppageTemplate = bankTf({
  id: 'L14.tf-lien-stoppage',
  conceptId: 'c3',
  difficulty: 'easy',
  entries: COMPARE_ENTRIES,
  hints: ['Ask of each right: must the seller have possession, and must the buyer be insolvent?'],
});

export const transitTemplates: Template[] = [mcqStoppageTemplate, tfStoppageTemplate, setStoppageCaseTemplate, tfLienStoppageTemplate] as Template[];
