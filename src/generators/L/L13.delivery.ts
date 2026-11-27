/**
 * L13 delivery: modes of delivery and the rules of Sections 32 to 36, 39 and 40 (concept c6), and
 * delivery of the wrong quantity, instalments, acceptance and the duties of the buyer under
 * Sections 37, 38 and 41 to 44 (concept c7).
 */
import type { CommonError, McqQuestion, NumericQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  FIRMS,
  GOODS,
  SGA,
  TF_ASK,
  WHOLE_ANSWER,
  dayText,
  err,
  fill,
  fills,
  firmSlots,
  judgeStatement,
  mcqBody,
  mcqOk,
  meta,
  numberOf,
  numericBody,
  pickDays,
  pickNames,
  qtyText,
  rupees,
  rupeesIn,
  statementOf,
  sumOf,
  tfBody,
  tfTemplate,
  type Body,
  type Goods,
  type Slots,
  type TfPair,
} from './L13.shared';

// ---------------------------------------------------------------- c6: modes of delivery

export const MODE = {
  actual: 'Actual delivery',
  symbolic: 'Symbolic delivery',
  constructive: 'Constructive delivery, by acknowledgement',
  none: 'No delivery has yet been made',
} as const;

type ModeKey = keyof typeof MODE;

interface ModeCase {
  id: string;
  text: string;
  correct: ModeKey;
  errors: CommonError<string>[];
}

const NO_THIRD = err<string>(MODE.constructive, 'Looked for an acknowledgement of holding for the buyer.', 'No one acknowledged holding the goods on behalf of the buyer; possession was transferred another way.');

export const MODE_CASES: readonly ModeCase[] = [
  {
    id: 'lorry',
    text: '%S% loaded the forty cartons of floor tiles sold to %B% onto the lorry sent by %B%, and the lorry left for the site of %B%.',
    correct: 'actual',
    errors: [
      err(MODE.none, 'Thought delivery happens only when the goods reach the premises of the buyer.', 'Handing the goods to the buyer, or into the vehicle of the buyer, puts them in the possession of the buyer: that is actual delivery.', true),
      err(MODE.symbolic, 'Called a physical handing over symbolic.', 'The goods themselves changed hands; nothing stood in for them.'),
      NO_THIRD,
    ],
  },
  {
    id: 'keys',
    text: '%S% handed %B% the keys of the godown in which the goods sold to %B% were stored, so that %B% could take them at will.',
    correct: 'symbolic',
    errors: [
      err(MODE.none, 'Thought delivery needs the goods themselves to be handed over.', 'Handing over the means of control, such as the keys of the godown, is delivery: Section 33 accepts anything agreed to put the goods in the possession of the buyer.', true),
      err(MODE.actual, 'Called the handing over of keys actual delivery.', 'The goods did not physically change hands; the keys stand for them.'),
      NO_THIRD,
    ],
  },
  {
    id: 'receipt',
    text: '%S% endorsed and handed to %B% the railway receipt for the goods sold to %B%, which were still in transit by rail.',
    correct: 'symbolic',
    errors: [
      err(MODE.none, 'Thought goods in transit cannot be delivered.', 'Handing over a document of title to the goods, such as a railway receipt, is a recognised mode of delivery.', true),
      err(MODE.actual, 'Called the handing over of a document actual delivery.', 'The goods were still with the railway; only the document changed hands.'),
      NO_THIRD,
    ],
  },
  {
    id: 'warehouse',
    text: 'The goods sold by %S% to %B% are lying in a warehouse run by %C%. At the request of %S%, %C% wrote to %B% acknowledging that %C% now holds the goods on behalf of %B%.',
    correct: 'constructive',
    errors: [
      err(MODE.none, 'Thought delivery needs a physical handing over.', 'When a third person in possession acknowledges to the buyer that it holds the goods on behalf of the buyer, there is delivery by acknowledgement.', true),
      err(MODE.actual, 'Called the acknowledgement actual delivery.', 'The goods did not move; only the capacity in which the warehouse held them changed.'),
      err(MODE.symbolic, 'Called the acknowledgement symbolic delivery.', 'Nothing was handed over in place of the goods; the warehouse keeper attorned to the buyer.'),
    ],
  },
  {
    id: 'bailee',
    text: 'After selling a car to %B%, %S% agreed with %B% to keep it in the garage of %S% for a month as a bailee for %B%, and to hand it over whenever %B% asked.',
    correct: 'constructive',
    errors: [
      err(MODE.none, 'Thought the seller cannot deliver while it keeps the goods.', 'A seller who agrees to hold the goods as bailee for the buyer has delivered them by acknowledgement.', true),
      err(MODE.actual, 'Called the arrangement actual delivery.', 'The car never left the seller; only the capacity in which it was held changed.'),
      err(MODE.symbolic, 'Called the arrangement symbolic delivery.', 'Nothing, such as keys or documents, was handed over in place of the car.'),
    ],
  },
  {
    id: 'noAck',
    text: 'The goods sold by %S% to %B% are lying in a warehouse run by %C%. %S% told %B% that the goods could be collected, but %C% has not yet acknowledged to %B% that it holds them on behalf of %B%.',
    correct: 'none',
    errors: [
      err(MODE.constructive, 'Treated the word of the seller as enough.', 'Under Section 36(3), there is no delivery of goods held by a third person until that person acknowledges to the buyer that it holds them on behalf of the buyer.', true),
      err(MODE.symbolic, 'Treated a message as symbolic delivery.', 'A message from the seller hands over no means of control and no document of title.'),
      err(MODE.actual, 'Treated the goods as handed over.', 'The goods are still with the warehouse, which has not attorned to the buyer.'),
    ],
  },
];

const MODE_ASK = / Which of these best describes the position as to delivery\?$/;

export const mcqDeliveryModeTemplate: Template<McqQuestion> = {
  ...meta('L13.mcq-delivery-mode', 'c6', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const c = rng.pick(MODE_CASES);
    const [S = '', B = '', C = ''] = pickNames(rng, FIRMS, 3);
    return mcqBody(rng, {
      prompt: rich(`${fill(c.text, { S, B, C })} Which of these best describes the position as to delivery?`),
      conventions: [SGA],
      hints: ['Delivery is the voluntary transfer of possession: actual, symbolic, or by acknowledgement.', 'Where a third person holds the goods, look for an acknowledgement to the buyer.'],
      working: [{ title: 'The mode', text: `${MODE[c.correct]}.` }],
      explanation:
        c.correct === 'none'
          ? 'Goods held by a third person are not delivered until that person acknowledges to the buyer that it holds them for the buyer.'
          : c.correct === 'actual'
            ? 'The goods were physically handed over to the buyer.'
            : c.correct === 'symbolic'
              ? 'Something standing for the goods, giving control of them, was handed over.'
              : 'The person holding the goods acknowledged that it now holds them on behalf of the buyer.',
      correct: MODE[c.correct],
      errors: c.errors,
    });
  },
  verify(q) {
    const scenario = q.prompt.text.replace(MODE_ASK, '');
    const c = MODE_CASES.find((x) => fills(x.text, scenario));
    return c !== undefined && MODE_ASK.test(q.prompt.text) && mcqOk(q, MODE[c.correct]);
  },
};

// ---------------------------------------------------------------- c6: the rules of delivery

interface RuleCase {
  id: 'place' | 'expenses' | 'time' | 'hour' | 'apply' | 'concurrent';
  text: string;
  correct: string;
  errors: CommonError<string>[];
}

export const RULE_CASES: readonly RuleCase[] = [
  {
    id: 'place',
    text: '%S% sold to %B% a particular lot of jute bales lying in the warehouse of %S% at Kolkata. The contract says nothing about where or how the bales are to be delivered. Where are the bales to be delivered?',
    correct: 'At the warehouse in Kolkata, where the bales were at the time of the sale',
    errors: [
      err('At the place of business of %B%, to which %S% must send them', 'Assumed the seller must send the goods to the buyer.', 'Under Section 36(1), whether the buyer takes the goods or the seller sends them depends on the contract; apart from it, goods sold are delivered where they are at the time of the sale.', true),
      err('At any place that %B% names', 'Let the buyer choose the place.', 'The Act fixes the place, apart from contract: where the goods are at the time of the sale.'),
      err('At the place where the contract was signed', 'Took the place of contracting as the place of delivery.', 'Section 36(1) looks to where the goods are, not where the parties met.'),
    ],
  },
  {
    id: 'expenses',
    text: '%S% sold a stock of dried chillies to %B%. Before the chillies can be delivered they must be cleaned and packed in bags, and the contract says nothing about who pays for this. Who bears the cost of cleaning and packing?',
    correct: '%S%, the seller',
    errors: [
      err('%B%, the buyer', 'Put the cost on the buyer.', 'Under Section 36(5), unless otherwise agreed, the expenses of and incidental to putting the goods into a deliverable state are borne by the seller.', true),
      err('%S% and %B% equally', 'Split the cost.', 'The Act puts the whole of this cost on the seller, unless otherwise agreed.'),
      err('Whichever of %S% and %B% first asks for delivery', 'Made the cost depend on who asks.', 'Who asks for delivery has nothing to do with who pays to make the goods deliverable.'),
    ],
  },
  {
    id: 'time',
    text: '%S% agreed to send to %B% a consignment of steel pipes, but no time for sending them was fixed. Within what time must %S% send the pipes?',
    correct: 'Within a reasonable time',
    errors: [
      err('Whenever %S% chooses, as no time was fixed', 'Thought that without a fixed time the seller may send the goods whenever it likes.', 'Under Section 36(2), where the seller is bound to send the goods and no time is fixed, it must send them within a reasonable time.', true),
      err('On the very day the contract was made', 'Required immediate dispatch.', 'The Act allows a reasonable time, not immediate dispatch.'),
      err('Within six months, the period fixed by law for every sale', 'Invented a fixed period.', 'The Act fixes no period; it requires a reasonable time, which is a question of fact.'),
    ],
  },
  {
    id: 'hour',
    text: '%S% was to deliver goods at the warehouse of %B% on a fixed day. %S% arrived and tendered the goods at eleven at night, when the warehouse was closed. Is this a valid tender of delivery?',
    correct: 'No; a tender of delivery must be made at a reasonable hour',
    errors: [
      err('Yes; the tender was made on the agreed day', 'Looked only at the day.', 'Under Section 36(4), a demand or tender of delivery is ineffectual unless made at a reasonable hour, which is a question of fact.', true),
      err('Yes, and %B% must pay for storing the goods from that night', 'Charged the buyer for refusing an invalid tender.', 'A tender at an unreasonable hour is ineffectual, so the buyer was not in default.'),
      err('Yes, if %S% gives written notice of the tender the next morning', 'Thought a later notice cures the tender.', 'A notice the next day does not turn a tender at an unreasonable hour into a valid one.'),
    ],
  },
  {
    id: 'apply',
    text: '%S% has the goods sold to %B% ready at the godown of %S%. The contract says nothing about when %S% must deliver, and %B% has not asked for delivery. Is %S% in breach for not delivering?',
    correct: 'No; apart from an express contract, the seller is not bound to deliver until the buyer applies for delivery',
    errors: [
      err('Yes; the seller must deliver as soon as the goods are ready', 'Thought the seller must deliver unasked.', 'Under Section 35, apart from an express contract, the seller is not bound to deliver until the buyer applies for delivery.', true),
      err('Yes; the seller must send the goods to the place of business of %B%', 'Assumed the seller must send the goods.', 'Nothing in the contract requires the seller to send the goods, and the buyer has not applied for them.'),
      err('Yes, because the property has passed to %B%', 'Linked the duty to deliver to the passing of property.', 'The passing of property does not of itself require the seller to deliver before the buyer applies.'),
    ],
  },
  {
    id: 'concurrent',
    text: '%S% and %B% agreed nothing about the time of payment. %B% demands delivery but will pay only a week after delivery. Must %S% deliver?',
    correct: 'No; unless otherwise agreed, delivery and payment are concurrent conditions, so %S% need not deliver unless %B% is ready and willing to pay',
    errors: [
      err('Yes; the seller must deliver first and may then sue for the price', 'Made the seller give credit.', 'Under Section 32, unless otherwise agreed, delivery of the goods and payment of the price are concurrent conditions.', true),
      err('Yes; the law allows the buyer a week of credit', 'Invented a period of credit.', 'No credit is allowed unless the parties agree to it.'),
      err('Yes, if %B% gives written notice of the demand', 'Thought a written demand obliges the seller to deliver without payment.', 'However the demand is made, the seller may insist on payment against delivery.'),
    ],
  },
];

const fillErrors = (errors: CommonError<string>[], slots: Slots) => errors.map((e) => ({ ...e, value: fill(e.value, slots) }));

export const mcqDeliveryRuleTemplate: Template<McqQuestion> = {
  ...meta('L13.mcq-delivery-rule', 'c6', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const c = rng.pick(RULE_CASES);
    const { A = '', B = '' } = firmSlots(rng);
    const named: Slots = { S: A, B };
    return mcqBody(rng, {
      prompt: rich(fill(c.text, named)),
      conventions: [SGA],
      hints: ['Sections 32 to 36 fill the gaps the contract leaves about delivery: who goes to whom, where, when, at what hour and at whose cost.'],
      working: [{ title: 'The rule', text: `${fill(c.correct, named)}.` }],
      explanation:
        c.id === 'place'
          ? 'Apart from contract, goods sold are delivered at the place where they are at the time of the sale (Section 36(1)).'
          : c.id === 'expenses'
            ? 'Unless otherwise agreed, the seller bears the cost of putting the goods into a deliverable state (Section 36(5)).'
            : c.id === 'time'
              ? 'A seller bound to send the goods, with no time fixed, must send them within a reasonable time (Section 36(2)).'
              : c.id === 'hour'
                ? 'A demand or tender of delivery is ineffectual unless made at a reasonable hour (Section 36(4)).'
                : c.id === 'apply'
                  ? 'Apart from an express contract, the seller is not bound to deliver until the buyer applies for delivery (Section 35).'
                  : 'Unless otherwise agreed, delivery and payment are concurrent conditions (Section 32).',
      correct: fill(c.correct, named),
      errors: fillErrors(c.errors, named),
    });
  },
  verify(q) {
    const c = RULE_CASES.find((x) => fills(x.text, q.prompt.text));
    if (c === undefined) return false;
    const answer = q.options.find((o) => o.id === q.answer)?.text ?? '';
    return (c.correct.includes('%') ? fills(c.correct, answer) : answer === c.correct) && mcqOk(q, answer);
  },
};

export const DELIVERY_PAIRS: readonly TfPair[] = [
  {
    truth: 'Delivery of the goods sold by %A% to %B% may be made by doing anything that the parties agree shall have the effect of putting the goods in the possession of %B%.',
    lie: 'Delivery of the goods sold by %A% to %B% can be made only by physically handing the goods themselves to %B%.',
    rule: 'Under Section 33, delivery may be made by doing anything which the parties agree shall be treated as delivery or which has the effect of putting the goods in the possession of the buyer.',
    slip: 'Recognised only actual delivery.',
    slipWhy: 'Symbolic delivery and delivery by acknowledgement are also delivery.',
  },
  {
    truth: 'A delivery by %A% to %B% of part of the goods, in progress of the delivery of the whole, has the same effect as a delivery of the whole, unless the part is delivered with the intention of severing it from the whole.',
    lie: 'A delivery by %A% to %B% of part of the goods never counts as a delivery of the remainder, even when it is made in progress of the delivery of the whole.',
    rule: 'Under Section 34, a delivery of part in progress of the delivery of the whole has the same effect as a delivery of the whole, but not a delivery of part made with the intention of severing it from the whole.',
    slip: 'Overlooked part delivery in progress of the whole.',
    slipWhy: 'Part delivered as a step in delivering the whole counts as delivery of the whole.',
  },
  {
    truth: 'Where %A% is to send the goods to %B% and hands them to a carrier for transmission to %B%, that is prima facie a delivery of the goods to %B%.',
    lie: 'Where %A% is to send the goods to %B% and hands them to a carrier for transmission to %B%, the goods are not delivered to %B% until the carrier hands them over at the premises of %B%.',
    rule: 'Under Section 39(1), delivery of the goods to a carrier for transmission to the buyer is prima facie deemed to be a delivery of the goods to the buyer.',
    slip: 'Waited for the goods to reach the buyer.',
    slipWhy: 'The carrier receives the goods for the buyer, so handing them over is delivery.',
  },
  {
    truth: 'Where %A% agrees to deliver goods at its own risk at a distant place, %B% must still bear the risk of deterioration necessarily incident to the course of transit.',
    lie: 'Where %A% agrees to deliver goods at its own risk at a distant place, %A% bears every kind of deterioration in transit, including deterioration necessarily incident to the journey.',
    rule: 'Under Section 40, a buyer who takes goods delivered at the risk of the seller at a distant place must, unless otherwise agreed, take the risk of deterioration necessarily incident to the course of transit.',
    slip: 'Put deterioration incident to transit on the seller.',
    slipWhy: 'The seller bears accidental loss in transit, but not the deterioration that the journey itself must cause.',
  },
  {
    truth: 'Where the goods sold by %A% are held by a warehouse keeper, there is no delivery to %B% until the warehouse keeper acknowledges to %B% that it holds the goods on behalf of %B%.',
    lie: 'Where the goods sold by %A% are held by a warehouse keeper, there is delivery to %B% as soon as %A% tells %B% that the goods may be collected from the warehouse.',
    rule: 'Under Section 36(3), where the goods are in the possession of a third person, there is no delivery until that person acknowledges to the buyer that it holds the goods on behalf of the buyer.',
    slip: 'Treated the word of the seller as delivery.',
    slipWhy: 'Only the acknowledgement of the third person to the buyer completes delivery.',
  },
  {
    truth: 'Unless %A% and %B% agree otherwise, delivery of the goods and payment of the price are concurrent conditions.',
    lie: 'Unless %A% and %B% agree otherwise, %A% must deliver the goods first and wait for %B% to pay the price afterwards.',
    rule: 'Under Section 32, unless otherwise agreed, delivery and payment are concurrent conditions: the seller must be ready and willing to give possession in exchange for the price, and the buyer to pay the price in exchange for possession.',
    slip: 'Made the seller give credit.',
    slipWhy: 'Without an agreement for credit, the goods and the price change hands together.',
  },
];

export const tfDeliveryRulesTemplate = tfTemplate({
  id: 'L13.tf-delivery-rules',
  conceptId: 'c6',
  difficulty: 'medium',
  pairs: DELIVERY_PAIRS,
  slots: firmSlots,
  hints: ['Recall the rules of delivery in Sections 32 to 36, 39 and 40.'],
});

// ---------------------------------------------------------------- c7: delivery of the wrong quantity

export const QTY = {
  short: 'Reject the goods, or accept them and pay for them at the contract rate',
  excess: 'Accept the goods included in the contract and reject the rest, reject the whole, or accept the whole and pay for it at the contract rate',
  mixed: 'Accept the goods that are in accordance with the contract and reject the rest, or reject the whole',
  bound: 'Accept the goods delivered and claim compensation, with no right to reject them',
} as const;

type QtyKind = 'short' | 'excess' | 'mixed';

const QTY_ERRORS: Record<QtyKind, CommonError<string>[]> = {
  short: [
    err(QTY.bound, 'Thought the buyer must take whatever is delivered.', 'Under Section 37(1), a buyer who receives less than the contract quantity may reject the goods, or accept them and pay at the contract rate.', true),
    err(QTY.excess, 'Applied the rule for a larger quantity.', 'Less than the contract quantity was delivered; there is no excess to reject.'),
    err(QTY.mixed, 'Applied the rule for goods of a different description.', 'All the goods matched the contract; only the quantity fell short.'),
  ],
  excess: [
    err(QTY.short, 'Overlooked the right to keep the contract quantity and reject only the excess.', 'Under Section 37(2), the buyer may accept the contract quantity and reject the rest, reject the whole, or accept the whole at the contract rate.', true),
    err(QTY.bound, 'Thought the buyer must take whatever is delivered.', 'Section 37(2) gives the buyer the right to reject, in whole or in part.'),
    err(QTY.mixed, 'Treated surplus goods of the contract description as goods of a different description.', 'The extra goods match the description; Section 37(2), not Section 37(3), applies.'),
  ],
  mixed: [
    err(QTY.excess, 'Treated goods of a different description like extra goods of the right kind.', 'Under Section 37(3), where goods of a different description are mixed in, the buyer may accept the goods in accordance with the contract and reject the rest, or reject the whole.', true),
    err(QTY.bound, 'Thought the buyer must take whatever is delivered.', 'Section 37(3) lets the buyer reject goods outside the contract, or the whole.'),
    err(QTY.short, 'Overlooked the right to keep the goods that match the contract.', 'The buyer may keep the goods of the contract description and reject only the others.'),
  ],
};

interface QtyFacts {
  S: string;
  B: string;
  g: Goods;
  qty: number;
  price: number;
}

function drawQtyFacts(rng: Rng): QtyFacts {
  const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
  const g = rng.pick(GOODS);
  return { S, B, g, qty: rng.step(g.qty[0], g.qty[1], g.qty[2]), price: rng.step(g.low, g.high, g.step) };
}

/** A different quantity delivered: more or less than the contract quantity by one to four steps. */
function otherQty(rng: Rng, f: QtyFacts, more: boolean): number {
  const d = f.g.qty[2] * rng.int(1, 4);
  return more ? f.qty + d : Math.max(f.g.qty[2], f.qty - d);
}

/** Read the wrong-quantity kind from the printed facts. */
export function readQtyKind(text: string): QtyKind | undefined {
  const sold = numberOf(/agreed to sell ([\d,]+) /.exec(text)?.[1]);
  if (/mixed with [\d,]+ .+ of a lower grade/.test(text)) return 'mixed';
  const delivered = numberOf(/delivered (?:only )?([\d,]+) /.exec(text)?.[1]);
  if (!(sold > 0 && delivered > 0) || sold === delivered) return undefined;
  return delivered < sold ? 'short' : 'excess';
}

export const mcqWrongQuantityTemplate: Template<McqQuestion> = {
  ...meta('L13.mcq-wrong-quantity', 'c7', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const f = drawQtyFacts(rng);
    const kind = rng.pick<QtyKind>(['short', 'excess', 'mixed']);
    const opening = `${f.S} agreed to sell ${qtyText(f.qty)} ${f.g.units} of ${f.g.name} to ${f.B} at ${rupees(f.price)} per ${f.g.unit}.`;
    const what =
      kind === 'mixed'
        ? `${f.S} delivered the ${qtyText(f.qty)} ${f.g.units} contracted for, mixed with ${qtyText(f.g.qty[2] * rng.int(1, 4))} ${f.g.units} of a lower grade of ${f.g.name} not included in the contract.`
        : kind === 'short'
          ? `${f.S} delivered only ${qtyText(otherQty(rng, f, false))} ${f.g.units}.`
          : `${f.S} delivered ${qtyText(otherQty(rng, f, true))} ${f.g.units}.`;
    if (kind === 'short' && f.qty <= f.g.qty[2]) return null;
    return mcqBody(rng, {
      prompt: rich(`${opening} ${what} Which statement sets out every choice open to ${f.B}?`),
      conventions: [SGA, 'The contract says nothing about delivery of a wrong quantity.'],
      hints: ['Section 37 has three cases: less than the contract quantity, more, and goods of a different description mixed in.'],
      working: [{ title: 'Apply Section 37', text: `${QTY[kind]}.` }],
      explanation:
        kind === 'short'
          ? 'A short delivery may be rejected, or accepted and paid for at the contract rate.'
          : kind === 'excess'
            ? 'An excess delivery may be accepted in part (the contract quantity), rejected in full, or accepted in full at the contract rate.'
            : 'Where goods of a different description are mixed in, the buyer may keep the goods of the contract description and reject the rest, or reject the whole.',
      correct: QTY[kind],
      errors: QTY_ERRORS[kind],
    });
  },
  verify(q) {
    const kind = readQtyKind(q.prompt.text);
    return kind !== undefined && / Which statement sets out every choice open to .+\?$/.test(q.prompt.text) && mcqOk(q, QTY[kind]);
  },
};

type QtyChoice = 'acceptAll' | 'keepContract' | 'acceptShort';

const CHOICE_TEXT: Record<QtyChoice, string> = {
  acceptAll: 'accept all the goods delivered',
  keepContract: 'keep the contract quantity and reject the rest',
  acceptShort: 'accept the goods delivered',
};

export const numWrongQuantityTemplate: Template<NumericQuestion> = {
  ...meta('L13.num-wrong-quantity', 'c7', 'numeric', 'medium', 2),
  generate(rng): Body<NumericQuestion> | null {
    const f = drawQtyFacts(rng);
    const choice = rng.pick<QtyChoice>(['acceptAll', 'keepContract', 'acceptShort']);
    const delivered = otherQty(rng, f, choice !== 'acceptShort');
    if (delivered === f.qty) return null;
    const market = f.price + f.g.step * rng.int(2, 10);
    const { qty, price } = f;
    const answer = choice === 'keepContract' ? qty * price : delivered * price;
    const errors: CommonError<number>[] =
      choice === 'acceptAll'
        ? [
            err(qty * price, 'Paid only for the contract quantity.', 'A buyer who accepts the whole of a larger delivery must pay for all of it at the contract rate (Section 37(2)).', true),
            err(qty * price + (delivered - qty) * market, 'Priced the excess at the market rate.', 'Section 37(2) says the whole is paid for at the contract rate.'),
            err(delivered * market, 'Priced all the goods at the market rate.', 'The contract rate, not the market price, applies to goods accepted under the contract.'),
          ]
        : choice === 'keepContract'
          ? [
              err(delivered * price, 'Paid for the rejected excess.', 'The buyer pays only for the goods it keeps, at the contract rate.', true),
              err(qty * market, 'Used the market price.', 'A buyer who accepts goods under the contract pays the contract rate.'),
            ]
          : [
              err(qty * price, 'Paid the full contract price for goods not delivered.', 'Under Section 37(1), a buyer who accepts a short delivery pays for the goods delivered at the contract rate.', true),
              err(delivered * market, 'Used the market price.', 'A buyer who accepts goods under the contract pays the contract rate.'),
            ];
    return numericBody({
      prompt: rich(
        `${f.S} agreed to sell ${qtyText(qty)} ${f.g.units} of ${f.g.name} to ${f.B} at ${rupees(price)} per ${f.g.unit}. ${f.S} delivered ${qtyText(delivered)} ${f.g.units}. On the day of delivery the market price was ${rupees(market)} per ${f.g.unit}. ${f.B} decided to ${CHOICE_TEXT[choice]}. How much must ${f.B} pay ${f.S}?`,
      ),
      conventions: [SGA, 'The contract says nothing about delivery of a wrong quantity.', WHOLE_ANSWER],
      hints: ['Section 37: whatever the buyer keeps is paid for at the contract rate.'],
      working: [{ title: 'Goods kept × contract rate', text: `${qtyText(choice === 'keepContract' ? qty : delivered)} × ${rupees(price)} = ${rupees(answer)}` }],
      explanation: `${f.B} pays for the goods it keeps at the contract rate, whatever the market price: ${rupees(answer)}.`,
      answer,
      errors,
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const sold = numberOf(/agreed to sell ([\d,]+) /.exec(t)?.[1]);
    const delivered = numberOf(/ delivered ([\d,]+) /.exec(t)?.[1]);
    const [price, market] = rupeesIn(t);
    if (!(sold > 0 && delivered > 0) || price === undefined || market === undefined || sold === delivered) return false;
    const keep = /keep the contract quantity and reject the rest/.test(t);
    if (keep && delivered < sold) return false;
    if (/decided to accept the goods delivered\./.test(t) && delivered > sold) return false;
    if (/decided to accept all the goods delivered\./.test(t) && delivered < sold) return false;
    return Math.abs(q.answer - (keep ? sold : delivered) * price) < 1e-6;
  },
};

// ---------------------------------------------------------------- c7: buyer neglecting to take delivery

export const numBuyerNeglectTemplate: Template<NumericQuestion> = {
  ...meta('L13.num-buyer-neglect', 'c7', 'numeric', 'medium', 2),
  generate(rng): Body<NumericQuestion> | null {
    const f = drawQtyFacts(rng);
    const [d1] = pickDays(rng, 1);
    if (!d1) return null;
    const weeks = rng.int(2, 6);
    const charge = rng.step(2000, 15000, 500);
    const loss = rng.step(5000, 40000, 1000);
    const custody = weeks * charge;
    const answer = custody + loss;
    return numericBody({
      prompt: rich(
        `On ${dayText(d1)}, ${f.S} told ${f.B} that the ${qtyText(f.qty)} ${f.g.units} of ${f.g.name} sold to ${f.B} were ready, and asked ${f.B} to take delivery within the 7 days allowed by the contract. ${f.B} took delivery only ${weeks} weeks after those 7 days had run out, without any excuse. During that delay ${f.S} spent ${rupees(charge)} a week on storage and watch, a reasonable charge, and also paid ${rupees(loss)} for extra handling caused by the delay. ${f.B} has paid the price. How much can ${f.S} recover from ${f.B} for the delay?`,
      ),
      conventions: [SGA, 'The extra handling cost is a loss caused by the delay.', WHOLE_ANSWER],
      hints: ['Section 44: the buyer who neglects to take delivery pays for the loss caused and for the care and custody of the goods.', 'Count only the weeks after the time allowed had run out.'],
      working: [
        { title: 'Care and custody', text: `${weeks} × ${rupees(charge)} = ${rupees(custody)}` },
        { title: 'Add the loss', text: `${rupees(custody)} + ${rupees(loss)} = ${rupees(answer)}` },
      ],
      explanation: `Under Section 44 ${f.B} is liable for the loss caused by the neglect to take delivery and for a reasonable charge for the care and custody of the goods: ${rupees(answer)}.`,
      answer,
      errors: [
        err(custody, 'Claimed only the charge for care and custody.', 'Section 44 makes the buyer liable for any loss caused by the neglect or refusal to take delivery, and also for a reasonable charge for care and custody.', true),
        err(loss, 'Claimed only the loss.', 'Section 44 also allows a reasonable charge for the care and custody of the goods.'),
        err((weeks + 1) * charge + loss, 'Counted the 7 days allowed as part of the delay.', 'The buyer was not in default until the time allowed for taking delivery had run out.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const weeks = Number(/took delivery only (\d+) weeks after/.exec(t)?.[1]);
    const [charge, loss] = rupeesIn(t);
    if (!(weeks > 0) || charge === undefined || loss === undefined) return false;
    return Math.abs(q.answer - (weeks * charge + loss)) < 1e-6;
  },
};

// ---------------------------------------------------------------- c7: instalments and acceptance

export const ACCEPTANCE_PAIRS: readonly TfPair[] = [
  {
    truth: 'Unless otherwise agreed, %B% is not bound to accept delivery of the goods bought from %A% by instalments.',
    lie: 'Even without any agreement for it, %B% is bound to accept delivery of the goods bought from %A% by instalments.',
    rule: 'Under Section 38(1), unless otherwise agreed, the buyer is not bound to accept delivery of the goods by instalments.',
    slip: 'Let the seller split the delivery.',
    slipWhy: 'Delivery by instalments needs the agreement of the buyer.',
  },
  {
    truth: 'Where %A% is to deliver goods to %B% in stated instalments, each to be paid for separately, whether one defective instalment lets %B% treat the whole contract as repudiated depends on the terms of the contract and the circumstances of the case.',
    lie: 'Where %A% is to deliver goods to %B% in stated instalments, each to be paid for separately, one defective instalment always lets %B% treat the whole contract as repudiated.',
    rule: 'Under Section 38(2), whether a breach in one or more instalments is a repudiation of the whole contract, or a severable breach giving only a claim for compensation, depends on the terms of the contract and the circumstances of the case.',
    slip: 'Treated every defective instalment as ending the whole contract.',
    slipWhy: 'A breach in one instalment may be only a severable breach, giving a claim for compensation.',
  },
  {
    truth: 'If %B% resells to a customer the goods delivered by %A%, %B% is deemed to have accepted them.',
    lie: 'If %B% resells to a customer the goods delivered by %A%, %B% may still reject them, because %B% never told %A% that %B% accepted them.',
    rule: 'Under Section 42, the buyer is deemed to have accepted the goods when, after delivery, the buyer does any act in relation to them which is inconsistent with the ownership of the seller.',
    slip: 'Looked for acceptance in words only.',
    slipWhy: 'Dealing with the goods as owner is acceptance.',
  },
  {
    truth: 'Where %B% lawfully refuses to accept goods delivered by %A%, %B% need not return them; it is enough to tell %A% of the refusal.',
    lie: 'Where %B% lawfully refuses to accept goods delivered by %A%, %B% must carry them back to %A% at the cost of %B%.',
    rule: 'Under Section 43, unless otherwise agreed, a buyer who lawfully refuses to accept the goods is not bound to return them to the seller; it is enough to intimate the refusal.',
    slip: 'Made the buyer return rejected goods.',
    slipWhy: 'Notice of refusal is enough; the seller must collect the goods.',
  },
  {
    truth: 'Where %B% has not previously examined goods delivered by %A%, %B% is not deemed to have accepted them until %B% has had a reasonable opportunity of examining them.',
    lie: 'Where %B% has not previously examined goods delivered by %A%, %B% is deemed to have accepted them as soon as they are delivered, whether or not %B% has had any chance to examine them.',
    rule: 'Under Section 41(1), a buyer who has not previously examined the goods is not deemed to have accepted them until there has been a reasonable opportunity of examining them.',
    slip: 'Treated delivery as acceptance.',
    slipWhy: 'The buyer is entitled to a reasonable opportunity to examine the goods first.',
  },
  {
    truth: 'If %B% keeps goods delivered by %A% beyond a reasonable time without telling %A% that %B% rejects them, %B% is deemed to have accepted them.',
    lie: 'If %B% keeps goods delivered by %A% beyond a reasonable time without telling %A% that %B% rejects them, %B% may still reject them at any time, because %B% never said that %B% accepted them.',
    rule: 'Under Section 42, the buyer is deemed to have accepted the goods when, after the lapse of a reasonable time, the buyer retains them without intimating to the seller that they are rejected.',
    slip: 'Thought silence keeps the right to reject open.',
    slipWhy: 'Keeping the goods beyond a reasonable time without rejecting them is acceptance.',
  },
];

export const tfAcceptanceTemplate = tfTemplate({
  id: 'L13.tf-instalments-acceptance',
  conceptId: 'c7',
  difficulty: 'medium',
  pairs: ACCEPTANCE_PAIRS,
  slots: firmSlots,
  hints: ['Recall Section 38 on instalments, Sections 41 and 42 on examination and acceptance, and Section 43 on rejected goods.'],
});

// ---------------------------------------------------------------- c7: set on an excess delivery by rail

const SET_EXCESS_ID = 'L13.set-excess-delivery';
const SET_EXCESS_VERSION = 1;

export const setExcessDeliveryTemplate: Template<SetQuestion> = {
  ...meta(SET_EXCESS_ID, 'c7', 'set', 'complex', 5, SET_EXCESS_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const f = drawQtyFacts(rng);
    const delivered = otherQty(rng, f, true);
    const market = f.price + f.g.step * rng.int(2, 10);
    const [a, b, c] = pickDays(rng, 3);
    if (!a || !b || !c) return null;
    const answer = delivered * f.price;
    const id = (n: number) => `gen:${SET_EXCESS_ID}:${SET_EXCESS_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: SET_EXCESS_ID, topicId: 'L13', conceptId: 'c7', difficulty: 'complex' as const, conventions: [], hints: [], working: [] };
    const mcq = mcqBody(rng, {
      prompt: rich(`(a) Which statement sets out every choice open to ${f.B}?`),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'A larger quantity than the contract quantity was delivered: Section 37(2).',
      correct: QTY.excess,
      errors: QTY_ERRORS.excess,
    });
    const num = numericBody({
      prompt: rich(`(b) ${f.B} decides to keep all the goods. How much must ${f.B} pay ${f.S}?`),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `${qtyText(delivered)} × ${rupees(f.price)} = ${rupees(answer)}, at the contract rate.`,
      answer,
      errors: [
        err(f.qty * f.price, 'Paid only for the contract quantity.', 'A buyer who accepts the whole pays for all of it at the contract rate.', true),
        err(f.qty * f.price + (delivered - f.qty) * market, 'Priced the excess at the market rate.', 'Section 37(2) says the whole is paid for at the contract rate.'),
      ],
    });
    if (mcq === null || num === null) return null;
    const carrier = DELIVERY_PAIRS[2];
    if (carrier === undefined) return null;
    const tf = tfBody(carrier, { A: f.S, B: f.B }, rng.bool(), ['Recall Section 39(1).']);
    return {
      prompt: rich(
        `On ${dayText(a)}, ${f.B} agreed to buy ${qtyText(f.qty)} ${f.g.units} of ${f.g.name} from ${f.S} at ${rupees(f.price)} per ${f.g.unit}, to be sent by rail. On ${dayText(b)}, ${f.S} handed ${qtyText(delivered)} ${f.g.units} of that ${f.g.name} to the railway, consigned to ${f.B}. They reached ${f.B} on ${dayText(c)}, when the market price was ${rupees(market)} per ${f.g.unit}. Answer each part.`,
      ),
      conventions: [SGA, 'The contract says nothing about delivery of a wrong quantity.'],
      hints: ['Compare the quantity sent with the quantity bought: Section 37.', 'Part (c) is about the moment of delivery when goods are sent by a carrier.'],
      working: [{ title: 'Goods kept × contract rate', text: `${qtyText(delivered)} × ${rupees(f.price)} = ${rupees(answer)}` }],
      explanation: 'An excess delivery gives the buyer three choices under Section 37(2); whatever is kept is paid for at the contract rate, and handing the goods to the carrier was prima facie delivery to the buyer.',
      items: [
        { ...base, ...mcq, id: id(1), kind: 'mcq', marks: 1 } as McqQuestion,
        { ...base, ...num, id: id(2), kind: 'numeric', marks: 2 } as NumericQuestion,
        { ...base, ...tf, prompt: rich(`(c) ${tf.prompt.text}`), id: id(3), kind: 'tf', marks: 2, conventions: [], hints: [], working: [] } as TfQuestion,
      ],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const bought = numberOf(/agreed to buy ([\d,]+) /.exec(t)?.[1]);
    const sent = numberOf(/ handed ([\d,]+) /.exec(t)?.[1]);
    const [price] = rupeesIn(t);
    const [a, b, c] = q.items;
    if (!(sent > bought && bought > 0) || price === undefined) return false;
    if (q.items.length !== 3 || a?.kind !== 'mcq' || b?.kind !== 'numeric' || c?.kind !== 'tf') return false;
    const statement = statementOf(c.prompt.text.replace(/^\(c\) /, ''));
    return (
      mcqOk(a, QTY.excess) &&
      Math.abs(b.answer - sent * price) < 1e-6 &&
      c.prompt.text.startsWith(`(c) ${TF_ASK}`) &&
      judgeStatement(DELIVERY_PAIRS, statement) === c.answer &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

export const deliveryTemplates: Template[] = [
  mcqDeliveryModeTemplate,
  mcqDeliveryRuleTemplate,
  tfDeliveryRulesTemplate,
  mcqWrongQuantityTemplate,
  numWrongQuantityTemplate,
  numBuyerNeglectTemplate,
  tfAcceptanceTemplate,
  setExcessDeliveryTemplate,
] as Template[];
