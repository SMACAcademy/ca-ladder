/**
 * L13 risk (concept c4): under Section 26 the risk passes with the property, whether delivery has
 * been made or not, unless otherwise agreed; where delivery is delayed through the fault of either
 * party, the party at fault bears any loss that would not have happened but for that fault.
 */
import type { CommonError, LongQuestion, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  ARTICLES,
  BULK,
  FIRMS,
  GOODS,
  SGA,
  datesIn,
  dayText,
  err,
  firmSlots,
  housePattern,
  mcqBody,
  mcqOk,
  meta,
  pickDays,
  pickNames,
  qtyText,
  rupees,
  rupeesIn,
  tfTemplate,
  type Body,
  type TfPair,
} from './L13.shared';

export type RiskKind = 'passed' | 'bulk' | 'repair' | 'sellerDelay' | 'buyerDelay';

/** Who bears the loss for each kind of fact pattern. */
export const BEARER: Record<RiskKind, 'seller' | 'buyer'> = {
  passed: 'buyer',
  bulk: 'seller',
  repair: 'seller',
  sellerDelay: 'seller',
  buyerDelay: 'buyer',
};

/** The correct option, rebuilt from the names of the seller and the buyer. */
export function riskAnswer(kind: RiskKind, S: string, B: string): string {
  switch (kind) {
    case 'passed':
      return `${B} bears the loss, because the property passed when the contract was made and the risk passed with it`;
    case 'bulk':
      return `${S} bears the loss, because no goods had been ascertained, so the property and the risk were still with ${S}`;
    case 'repair':
      return `${S} bears the loss, because the goods were not yet in a deliverable state, so the property and the risk were still with ${S}`;
    case 'sellerDelay':
      return `${S} bears the loss, because it would not have happened but for the delay of ${S} in delivering`;
    case 'buyerDelay':
      return `${B} bears the loss, because it would not have happened but for the failure of ${B} to attend the weighing`;
  }
}

/** Read the kind of fact pattern and the two parties from a printed prompt. */
export function readRisk(text: string): { kind: RiskKind; S: string; B: string } | undefined {
  const m =
    /^On .+?, (.+?) agreed to buy from (.+?) (?:a particular|the whole heap) /.exec(text) ??
    /^On .+?, (.+?) agreed to buy (?:[\d,]+ .+? of .+?|a particular .+?) from (.+?) (?:at|for) ₹/.exec(text);
  const ds = [...new Set(datesIn(text))];
  if (!m || ds.length !== 3 || Math.min(...ds) !== ds[0]) return undefined;
  const B = m[1] ?? '';
  const S = m[2] ?? '';
  const kind: RiskKind | undefined = /before any .+ had been set aside/.test(text)
    ? 'bulk'
    : /agreed to .+ before delivery\. On .+, before the work was done/.test(text)
      ? 'repair'
      : /failed, without excuse, to deliver/.test(text)
        ? 'sellerDelay'
        : /failed, without excuse, to attend/.test(text)
          ? 'buyerDelay'
          : /by an unconditional contract\. Payment and collection/.test(text)
            ? 'passed'
            : undefined;
  return kind === undefined ? undefined : { kind, S, B };
}

const SHARED = (S: string, B: string) =>
  err<string>(`The loss is shared equally between ${S} and ${B}, as neither was at fault`, 'Split an accidental loss between the parties.', 'The Act places the whole risk on one party, normally the owner; it does not divide an accidental loss.');

function riskErrors(kind: RiskKind, S: string, B: string): CommonError<string>[] {
  switch (kind) {
    case 'passed':
      return [
        err(`${S} bears the loss, because the goods were still in the possession of ${S}`, 'Tied the risk to possession.', 'Under Section 26 the risk passes with the property, whether delivery has been made or not.', true),
        err(`${S} bears the loss, because ${B} had not yet paid the price`, 'Tied the risk to payment.', 'Under Section 20 the property, and with it the risk, passed when the contract was made, though payment was postponed.'),
        SHARED(S, B),
      ];
    case 'bulk':
      return [
        err(`${B} bears the loss, because ${B} had already paid the price`, 'Tied the risk to payment.', 'Under Section 18 no property passes in unascertained goods, so the risk stayed with the seller, whatever was paid.', true),
        err(`${B} bears the loss, because the contract had been made`, 'Applied the rule for specific goods to unascertained goods.', 'The contract was for goods out of a bulk; nothing was ascertained, so nothing passed.'),
        SHARED(S, B),
      ];
    case 'repair':
      return [
        err(`${B} bears the loss, because the contract was for particular goods already identified`, 'Applied Section 20 to goods not yet in a deliverable state.', 'Under Section 21 the property passes only when the seller has done the work and the buyer has notice; the work was never done.', true),
        err(`${B} bears the loss, because the risk passed when the contract was made`, 'Separated the risk from the property.', 'Unless otherwise agreed, the risk follows the property under Section 26, and the property had not passed.'),
        SHARED(S, B),
      ];
    case 'sellerDelay':
      return [
        err(`${B} bears the loss, because the property and the risk had passed to ${B} when the contract was made`, 'Ignored the delay of the seller.', 'Under Section 26, where delivery is delayed through the fault of either party, the goods are at the risk of the party at fault for any loss that would not have happened but for that fault.', true),
        err(`${B} bears the loss, because the flood was beyond the control of either party`, 'Treated the flood as excusing the seller.', 'The flood reached the goods only because the seller kept them past the delivery date; the loss follows the fault.'),
        SHARED(S, B),
      ];
    case 'buyerDelay':
      return [
        err(`${S} bears the loss, because the heap had not been weighed, so the property had not passed`, 'Ignored the delay caused by the buyer.', 'Under Section 26, where delivery is delayed through the fault of a party, that party bears any loss that would not have happened but for the fault, even if the property has not passed.', true),
        err(`${S} bears the loss, because the heap was still in the yard of ${S}`, 'Tied the risk to possession.', 'Possession is not the test; the loss followed the failure of the buyer to attend.'),
        SHARED(S, B),
      ];
  }
}

export const mcqRiskTemplate: Template<McqQuestion> = {
  ...meta('L13.mcq-risk', 'c4', 'mcq', 'complex', 1),
  generate(rng): Body<McqQuestion> | null {
    const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
    const [a, b, c] = pickDays(rng, 3);
    if (!a || !b || !c) return null;
    const [d1, d2, d3] = [dayText(a), dayText(b), dayText(c)];
    const kind = rng.pick<RiskKind>(['passed', 'bulk', 'repair', 'sellerDelay', 'buyerDelay']);
    const art = rng.pick(ARTICLES);
    const price = rupees(rng.step(art.low, art.high, art.step));
    const g = rng.pick(GOODS);
    const qty = rng.step(g.qty[0], g.qty[1], g.qty[2]);
    const heap = rng.pick(BULK);
    const text =
      kind === 'passed'
        ? `On ${d1}, ${B} agreed to buy from ${S} a particular ${art.item} lying ready for delivery at the premises of ${S}, for ${price}, by an unconditional contract. Payment and collection were to take place on ${d3}. On ${d2}, before ${B} collected it, a fire that was nobody's fault destroyed the premises, and the ${art.item} with them.`
        : kind === 'bulk'
          ? `On ${d1}, ${B} agreed to buy ${qtyText(qty)} ${g.units} of ${g.name} from ${S} at ${rupees(rng.step(g.low, g.high, g.step))} per ${g.unit} and paid the full price in advance; the goods were to come out of a stock of ${qtyText(qty * 4)} ${g.units} held by ${S}, for collection on ${d3}. On ${d2}, before any ${g.units} had been set aside for ${B}, a flood that was nobody's fault destroyed the whole stock.`
          : kind === 'repair'
            ? `On ${d1}, ${B} agreed to buy a particular ${art.item} from ${S} for ${price}, and ${S} agreed to ${art.fix} before delivery. On ${d2}, before the work was done, the ${art.item} was destroyed in a fire that was nobody's fault. Delivery had been fixed for ${d3}.`
            : kind === 'sellerDelay'
              ? `On ${d1}, ${B} agreed to buy from ${S} a particular ${art.item} lying ready in the warehouse of ${S}, for ${price}, by an unconditional contract, with delivery to be made by ${S} at the premises of ${B} on ${d2}. ${S} failed, without excuse, to deliver on ${d2}. On ${d3}, floodwater entered the warehouse and ruined the ${art.item}; it would have been safe had it been delivered on ${d2}.`
              : `On ${d1}, ${B} agreed to buy from ${S} the whole heap of ${heap} lying in the yard of ${S}, at ${rupees(rng.step(2000, 9000, 100))} per quintal, the heap to be weighed in the presence of ${B} on ${d2} to find the price. ${B} failed, without excuse, to attend on ${d2}, so the weighing did not take place. On ${d3}, unseasonal rain spoiled the heap; it would have been weighed and removed by ${B} had ${B} attended on ${d2}.`;
    return mcqBody(rng, {
      prompt: rich(`${text} Who bears the loss?`),
      conventions: [SGA, 'The contract says nothing about risk.'],
      hints: ['Under Section 26 the risk normally follows the property: first find out whether the property had passed.', 'Then ask whether delivery was delayed through the fault of either party.'],
      working: [{ title: 'Apply Section 26', text: `${riskAnswer(kind, S, B)}.` }],
      explanation:
        kind === 'sellerDelay' || kind === 'buyerDelay'
          ? 'Where delivery is delayed through the fault of a party, the goods are at the risk of that party for any loss that would not have happened but for the fault.'
          : 'Unless otherwise agreed, the goods are at the risk of whoever owns them, whether or not delivery has been made.',
      correct: riskAnswer(kind, S, B),
      errors: riskErrors(kind, S, B),
    });
  },
  verify(q) {
    const r = readRisk(q.prompt.text);
    if (r === undefined || !/ Who bears the loss\?$/.test(q.prompt.text)) return false;
    const expected = riskAnswer(r.kind, r.S, r.B);
    const bearer = BEARER[r.kind] === 'seller' ? r.S : r.B;
    return expected.startsWith(`${bearer} bears the loss`) && mcqOk(q, expected);
  },
};

export const RISK_PAIRS: readonly TfPair[] = [
  {
    truth: 'Once the property in the goods has passed from %A% to %B%, the goods are at the risk of %B%, whether delivery has been made or not.',
    lie: 'Even after the property in the goods has passed from %A% to %B%, the goods stay at the risk of %A% until they are delivered to %B%.',
    rule: 'Under Section 26, unless otherwise agreed, the goods remain at the risk of the seller until the property passes, and once it passes they are at the risk of the buyer, whether delivery has been made or not.',
    slip: 'Tied the risk to delivery.',
    slipWhy: 'The risk follows the property, not possession.',
  },
  {
    truth: 'Where delivery is delayed through the fault of %A%, the goods are at the risk of %A% for any loss that would not have happened but for that fault, even if the property has passed to %B%.',
    lie: 'Where delivery is delayed through the fault of %A%, the goods are still at the risk of %B% for every loss, because the property has passed to %B%.',
    rule: 'Under the proviso to Section 26, where delivery is delayed through the fault of either party, the goods are at the risk of the party at fault as regards any loss which might not have occurred but for that fault.',
    slip: 'Ignored the fault proviso.',
    slipWhy: 'A party who causes the delay cannot shift onto the other a loss that the delay itself caused.',
  },
  {
    truth: '%A% and %B% may agree that the risk passes to %B% at a different time from the property.',
    lie: 'The risk always passes from %A% to %B% at the same time as the property, whatever %A% and %B% agree.',
    rule: 'Section 26 lays down that the risk follows the property only unless otherwise agreed, so the parties may separate the two.',
    slip: 'Treated the rule on risk as fixed.',
    slipWhy: 'The rule applies only where the parties have not agreed otherwise.',
  },
  {
    truth: 'Where the property has passed but %A% still holds the goods for %B%, %A% remains responsible as a bailee for taking reasonable care of them.',
    lie: 'Where the property has passed but %A% still holds the goods for %B%, %A% owes no duty of care at all, because the goods are at the risk of %B%.',
    rule: 'Section 26 does not affect the duties or liabilities of either party as a bailee or custodier of the goods of the other.',
    slip: 'Thought the passing of risk ends every duty of the party holding the goods.',
    slipWhy: 'The holder of the goods of another still owes the care of a bailee.',
  },
];

export const tfRiskTemplate = tfTemplate({
  id: 'L13.tf-risk',
  conceptId: 'c4',
  difficulty: 'medium',
  pairs: RISK_PAIRS,
  slots: firmSlots,
  hints: ['Recall Section 26: the general rule, the words “unless otherwise agreed”, the fault proviso and the duties of a bailee.'],
});

// ---------------------------------------------------------------- c4: long case on risk

export const longRiskCaseTemplate: Template<LongQuestion> = {
  ...meta('L13.long-risk-case', 'c4', 'long', 'complex', 7),
  generate(rng): Body<LongQuestion> | null {
    const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
    const art = rng.pick(ARTICLES);
    const amount = rng.step(art.low, art.high, art.step);
    const [a, b, c, d] = pickDays(rng, 4);
    if (!a || !b || !c || !d) return null;
    const [d1, dv, d2, d3] = [dayText(a), dayText(b), dayText(c), dayText(d)];
    const variant = rng.pick(['repair', 'delay'] as const);
    const partB =
      variant === 'repair'
        ? `the contract had required ${S} to ${art.fix} before ${B} collected it, and the fire had come before that work was done`
        : `the contract had required ${S} to deliver the ${art.item} at the premises of ${B} on ${dv}, ${S} had failed without excuse to do so, and the ${art.item} would have been safe from the fire had it been delivered on that date`;
    const variation =
      variant === 'repair'
        ? `Variation: the ${art.item} would not be in a deliverable state until ${S} did the work, so under Section 21 the property would pass only when the work was done and ${B} had notice of it; the fire came first, so the property and the risk were still with ${S}.`
        : `Variation: under the proviso to Section 26, where delivery is delayed through the fault of either party, the goods are at the risk of the party at fault as regards any loss which might not have occurred but for that fault; ${S} delayed delivery beyond ${dv}, and the loss would not have occurred but for that delay.`;
    const variationConclusion =
      variant === 'repair'
        ? `Variation conclusion: ${S} bears the loss and cannot recover the price from ${B}.`
        : `Variation conclusion: ${S} bears the loss, though the property had passed, and cannot recover the price from ${B}.`;
    return {
      prompt: rich(
        `On ${d1}, ${B} agreed to buy from ${S} a particular ${art.item} lying ready for delivery at the premises of ${S}, for ${rupees(amount)}, by an unconditional contract. The price was to be paid, and the ${art.item} collected, on ${d3}. On ${d2}, a fire that was nobody's fault destroyed the premises of ${S}, and the ${art.item} with them.

(a) ${S} demands the price of ${rupees(amount)} from ${B}. Advise ${B}.
(b) What would your answer be if ${partB}?`,
      ),
      conventions: [SGA, 'The contract says nothing about risk.'],
      hints: ['When did the property pass? Section 20 for specific goods in a deliverable state.', 'Risk follows the property under Section 26, except where a party at fault delayed delivery.'],
      working: [{ title: 'Plan the answer', text: 'Provision (Sections 20 and 26) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
      explanation: `The ${art.item} was specific and ready, so the property and the risk passed to ${B} when the contract was made; ${B} bears the loss and must pay the price. On the changed facts: ${variationConclusion.replace(/^Variation conclusion: /, '')}`,
      steps: [
        {
          text: 'Provision: under Section 20, where there is an unconditional contract for the sale of specific goods in a deliverable state, the property passes to the buyer when the contract is made, and it is immaterial that the time of payment or of delivery is postponed. Under Section 26, unless otherwise agreed, the goods remain at the risk of the seller until the property passes, and then they are at the risk of the buyer, whether delivery has been made or not.',
          marks: 2,
        },
        {
          text: `Facts applied: the ${art.item} was a specific article, ready for delivery, sold by an unconditional contract on ${d1}, so the property passed to ${B} on that date though payment and collection were postponed to ${d3}. When the fire destroyed it on ${d2}, it was at the risk of ${B}, though it was still with ${S}.`,
          marks: 2,
        },
        { text: `Conclusion: ${B} bears the loss and must pay ${S} the price of ${rupees(amount)}.`, marks: 1 },
        { text: variation, marks: 1 },
        { text: variationConclusion, marks: 1 },
      ],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const at = t.indexOf('(b)');
    if (at < 0) return false;
    const base = datesIn(t.slice(0, at));
    const [made, payDay, fire] = base;
    const [price] = rupeesIn(t);
    if (made === undefined || payDay === undefined || fire === undefined || price === undefined) return false;
    // Printed order: contract, payment day, fire; the fire comes before the payment day.
    if (!(made < fire && fire < payDay)) return false;
    const delay = /failed without excuse to do so/.test(t);
    if (delay) {
      const dv = datesIn(t.slice(at))[0];
      if (dv === undefined || !(made < dv && dv < fire)) return false;
    }
    return (
      housePattern(q) &&
      /^Provision: under Section 20/.test(q.steps[0]?.text ?? '') &&
      (q.steps[2]?.text ?? '').endsWith(`the price of ${rupees(price)}.`) &&
      /^Conclusion: .+ bears the loss and must pay/.test(q.steps[2]?.text ?? '') &&
      (delay ? /^Variation: under the proviso to Section 26/ : /^Variation: .+ under Section 21/).test(q.steps[3]?.text ?? '') &&
      /^Variation conclusion: .+ bears the loss.* cannot recover the price/.test(q.steps[4]?.text ?? '')
    );
  },
};

export const riskTemplates: Template[] = [mcqRiskTemplate, tfRiskTemplate, longRiskCaseTemplate] as Template[];
