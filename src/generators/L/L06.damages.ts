/**
 * L06 damages templates: the measure of compensation under Section 73 (concept c2: loss arising
 * naturally, special loss known when contracting, remote loss, mitigation) and the kinds of damages
 * (concept c3: ordinary, special, exemplary, nominal). Numeric answers are recomputed from the
 * printed prices and quantities; verdicts from the printed wording.
 */
import type { CommonError, LongQuestion, McqQuestion, NumericQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  FIRMS,
  GOODS,
  ICA,
  NO_ADVANCE,
  PEOPLE,
  TF_ASK,
  WHOLE_ANSWER,
  addMonths,
  dayText,
  datesIn,
  err,
  fill,
  fills,
  firmSlots,
  judgeStatement,
  mcqBody,
  mcqOk,
  meta,
  numericBody,
  optionText,
  pickDates,
  pickNames,
  qtyText,
  readRupees,
  rupees,
  rupeesIn,
  stepMarks,
  sumOf,
  tfBody,
  tfTemplate,
  type Body,
  type Goods,
  type Slots,
  type TfPair,
} from './L06.shared';

/** Quantity of goods in a printed sale: '... agreed to sell 300 quintals of ...'. */
export function readQty(text: string): number {
  const m = /agreed to (?:sell|buy) ([\d,]+) /.exec(text);
  return m ? Number((m[1] ?? '').replace(/,/g, '')) : NaN;
}

interface Sale {
  S: string;
  B: string;
  C: string;
  g: Goods;
  qty: number;
  price: number;
}

/** A seller, a buyer, a sub-buyer, goods, a quantity and a contract price per unit. */
export function drawSale(rng: Rng): Sale {
  const [S = '', B = '', C = ''] = pickNames(rng, FIRMS, 3);
  const g = rng.pick(GOODS);
  return { S, B, C, g, qty: rng.step(g.qty[0], g.qty[1], g.qty[2]), price: rng.step(g.low, g.high, g.step) };
}

/** A market price above the contract price by 2 to 12 price steps. */
const rise = (rng: Rng, s: Sale, lo = 2, hi = 12) => s.price + s.g.step * rng.int(lo, hi);

const REMOTE = [
  'a stall at a trade fair that was cancelled because of the worry over the dispute',
  'interest on a bank loan taken later for an unrelated expansion',
  'profit on an unrelated venture that was dropped for want of funds after the dispute',
] as const;

const SALE_HINTS = ['Damages put the buyer where performance would have put it: compare the contract price with the market price on the date of breach.'];

// ---------------------------------------------------------------- c2: ordinary damages

export const numOrdinaryDamagesTemplate: Template<NumericQuestion> = {
  ...meta('L06.num-ordinary-damages', 'c2', 'numeric', 'easy', 2),
  generate(rng): Body<NumericQuestion> | null {
    const s = drawSale(rng);
    const { made, due } = pickDates(rng);
    const suit = addMonths(due, 2);
    const market = rise(rng, s);
    const later = market + s.g.step * rng.int(2, 8);
    const answer = (market - s.price) * s.qty;
    return numericBody({
      prompt: rich(
        `On ${dayText(made)}, ${s.S} agreed to sell ${qtyText(s.qty)} ${s.g.units} of ${s.g.name} to ${s.B} at ${rupees(s.price)} per ${s.g.unit}, delivery on ${dayText(due)}. ${s.S} failed to deliver. ${s.B} bought the same quantity in the market on ${dayText(due)} and filed a suit on ${dayText(suit)}. How much can ${s.B} recover from ${s.S} as damages?`,
        [
          table(
            ['Date', `Market price per ${s.g.unit}`],
            [
              [dayText(made), rupees(s.price)],
              [dayText(due), rupees(market)],
              [dayText(suit), rupees(later)],
            ],
          ),
        ],
      ),
      conventions: [ICA, NO_ADVANCE, 'The buyer suffered no other loss.', WHOLE_ANSWER],
      hints: [...SALE_HINTS, 'Use the market price on the date fixed for delivery, the date of the breach.'],
      working: [{ title: 'Ordinary damages', text: `(${rupees(market)} - ${rupees(s.price)}) × ${qtyText(s.qty)} = ${rupees(answer)}` }],
      explanation: `Under Section 73 the loss that arises naturally from non-delivery is the extra cost of buying the goods at the market price on the date of breach: ${rupees(answer)}.`,
      answer,
      errors: [
        err((later - s.price) * s.qty, 'Used the market price on the date of the suit.', 'Damages are measured on the date of breach, the date fixed for delivery, not when the suit is filed.', true),
        err(market * s.qty, 'Claimed the whole cost of the substitute goods.', 'The buyer would have paid the contract price anyway; only the extra over that price is a loss.'),
        err(s.price * s.qty, 'Claimed the contract price.', 'The buyer paid nothing and saved the contract price; the loss is only the rise in price.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const qty = readQty(t);
    const price = readRupees(t);
    const dueDate = datesIn(t)[1];
    const row = (q.prompt.tables?.[0]?.rows ?? []).find((r) => datesIn(r[0] ?? '')[0] === dueDate);
    const market = readRupees(row?.[1]);
    return Number.isFinite(qty * price * market) && Math.abs(q.answer - (qty * market - qty * price)) < 1e-6 && q.answer > 0;
  },
};

// ---------------------------------------------------------------- c2: special damages

type Knowledge = 'told' | 'later' | 'never';

const knowledgeText = (k: Knowledge, s: Sale) =>
  k === 'told'
    ? `${s.B} told ${s.S} about this resale when the contract was made`
    : k === 'later'
      ? `${s.B} told ${s.S} about this resale only after the contract was made`
      : `${s.S} was never told about this resale`;

/** Was the seller told of the resale when contracting, by the printed wording? */
export const toldAtContract = (text: string) => / about this resale when the contract was made/.test(text) && !/only after the contract was made|was never told/.test(text);

export const numSpecialDamagesTemplate: Template<NumericQuestion> = {
  ...meta('L06.num-special-damages', 'c2', 'numeric', 'medium', 3),
  generate(rng): Body<NumericQuestion> | null {
    const s = drawSale(rng);
    const { made, due } = pickDates(rng);
    const market = rise(rng, s);
    const k = rng.step(20000, 150000, 5000);
    const r = rng.step(10000, 80000, 5000);
    const know = rng.pick<Knowledge>(['told', 'later', 'never']);
    const remote = rng.pick(REMOTE);
    const ordinary = (market - s.price) * s.qty;
    const answer = ordinary + (know === 'told' ? k : 0);
    const errors: CommonError<number>[] =
      know === 'told'
        ? [
            err(ordinary, 'Left out the special loss.', 'The seller knew of the resale when the contract was made, so the loss on it was in both parties’ minds and is recoverable.', true),
            err(ordinary + k + r, 'Added the remote loss as well.', 'Section 73 gives no compensation for remote and indirect loss.'),
            err(market * s.qty + k, 'Took the whole cost of the substitute goods.', 'Only the extra over the contract price is a loss.'),
          ]
        : [
            err(ordinary + k, 'Allowed a special loss the seller did not know of when contracting.', 'A loss from special circumstances is recoverable only if both parties knew of them when the contract was made.', true),
            err(ordinary + k + r, 'Added the special and the remote loss.', 'Neither an unknown special loss nor a remote loss is recoverable under Section 73.'),
            err(ordinary + r, 'Added the remote loss.', 'Section 73 gives no compensation for remote and indirect loss.'),
          ];
    return numericBody({
      prompt: rich(
        `On ${dayText(made)}, ${s.S} agreed to sell ${qtyText(s.qty)} ${s.g.units} of ${s.g.name} to ${s.B} at ${rupees(s.price)} per ${s.g.unit}, delivery on ${dayText(due)}. ${s.B} had agreed to resell the goods to ${s.C} at a higher price; ${knowledgeText(know, s)}. ${s.S} failed to deliver. On ${dayText(due)} the market price was ${rupees(market)} per ${s.g.unit}, and ${s.B} bought the goods in the market that day. Because the goods reached ${s.C} late, ${s.B} had to pay ${s.C} compensation of ${rupees(k)}. ${s.B} also claims ${rupees(r)} for ${remote}. How much can ${s.B} recover from ${s.S}?`,
      ),
      conventions: [ICA, NO_ADVANCE, WHOLE_ANSWER],
      hints: [
        'Start with the loss that arises naturally: the rise in price on the date of breach.',
        'A loss from special circumstances counts only if the seller knew of them when the contract was made.',
        'Remote and indirect loss is never compensated.',
      ],
      working: [
        { title: 'Ordinary damages', text: `(${rupees(market)} - ${rupees(s.price)}) × ${qtyText(s.qty)} = ${rupees(ordinary)}` },
        { title: 'Special loss', text: know === 'told' ? `Known when contracting: add ${rupees(k)}.` : `Not known when contracting: ${rupees(k)} is not recoverable.` },
        { title: 'Remote loss', text: `${rupees(r)} is remote and indirect: not recoverable. Total ${rupees(answer)}.` },
      ],
      explanation: `${s.B} recovers ${rupees(answer)}: the natural loss of ${rupees(ordinary)}${know === 'told' ? ` and the known special loss of ${rupees(k)}` : ''}. ${know === 'told' ? '' : 'The resale loss is out because the seller did not know of the resale when the contract was made. '}The remote item is never recoverable.`,
      answer,
      errors,
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const [price, market, k, r] = rupeesIn(t);
    const qty = readQty(t);
    if (price === undefined || market === undefined || k === undefined || r === undefined) return false;
    const expected = qty * market - qty * price + (toldAtContract(t) ? k : 0);
    return Math.abs(q.answer - expected) < 1e-6;
  },
};

// ---------------------------------------------------------------- c2: mitigation

export const numMitigationTemplate: Template<NumericQuestion> = {
  ...meta('L06.num-mitigation', 'c2', 'numeric', 'complex', 4),
  generate(rng): Body<NumericQuestion> | null {
    const s = drawSale(rng);
    const { made, due } = pickDates(rng);
    const late = { ...addMonths(due, 1), d: rng.int(1, 28) };
    const m1 = rise(rng, s, 2, 8);
    const m2 = m1 + s.g.step * rng.int(2, 8);
    const carriage = rng.step(5000, 40000, 1000);
    const r = rng.step(10000, 60000, 5000);
    const remote = rng.pick(REMOTE);
    const answer = (m1 - s.price) * s.qty + carriage;
    return numericBody({
      prompt: rich(
        `On ${dayText(made)}, ${s.S} agreed to sell ${qtyText(s.qty)} ${s.g.units} of ${s.g.name} to ${s.B} at ${rupees(s.price)} per ${s.g.unit}, delivery on ${dayText(due)}. ${s.S} failed to deliver. On ${dayText(due)} the goods were freely available in the market at ${rupees(m1)} per ${s.g.unit}, but ${s.B} waited and bought the same quantity only on ${dayText(late)}, when the price had risen to ${rupees(m2)} per ${s.g.unit}. Bringing the goods from the market cost ${s.B} extra carriage of ${rupees(carriage)}, which would have been the same on either date. ${s.B} also claims ${rupees(r)} for ${remote}. How much can ${s.B} recover from ${s.S}?`,
      ),
      conventions: [ICA, NO_ADVANCE, WHOLE_ANSWER],
      hints: [
        'The means of remedying the loss must be taken into account: what would it have cost to buy on the due date?',
        'Reasonable extra costs of buying substitute goods arise naturally from the breach.',
        'Remote and indirect loss is never compensated.',
      ],
      working: [
        { title: 'Price difference on the due date', text: `(${rupees(m1)} - ${rupees(s.price)}) × ${qtyText(s.qty)} = ${rupees((m1 - s.price) * s.qty)}` },
        { title: 'Add carriage', text: `${rupees((m1 - s.price) * s.qty)} + ${rupees(carriage)} = ${rupees(answer)}` },
        { title: 'Left out', text: `The further rise to ${rupees(m2)} (the buyer could have avoided it) and the remote claim of ${rupees(r)}.` },
      ],
      explanation: `The Explanation to Section 73 takes into account the means of remedying the loss: the goods could be bought on ${dayText(due)} at ${rupees(m1)}, so the later rise is the buyer’s own loss. With the carriage, ${s.B} recovers ${rupees(answer)}.`,
      answer,
      errors: [
        err((m2 - s.price) * s.qty + carriage, 'Used the price the buyer actually paid on the later date.', 'The buyer could have bought on the due date; the loss from waiting could have been avoided and is not recoverable.', true),
        err((m1 - s.price) * s.qty, 'Left out the extra carriage.', 'The extra cost of bringing substitute goods arises naturally from the breach.'),
        err((m1 - s.price) * s.qty + carriage + r, 'Added the remote loss.', 'Section 73 gives no compensation for remote and indirect loss.'),
        err((m2 - s.price) * s.qty + carriage + r, 'Ignored both mitigation and remoteness.', 'The avoidable rise and the remote claim are both outside Section 73.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const [price, m1, , carriage] = rupeesIn(t);
    const qty = readQty(t);
    if (price === undefined || m1 === undefined || carriage === undefined) return false;
    return Math.abs(q.answer - (qty * m1 - qty * price + carriage)) < 1e-6 && /freely available/.test(t);
  },
};

// ---------------------------------------------------------------- c2: which loss is recoverable?

export const LOSS = {
  ordinary: 'The extra price %B% paid to buy the same goods in the market on the due date',
  special: 'Compensation %B% paid to %C% under a resale contract that %A% was told about when the contract was made',
  later: 'Compensation %B% paid to %C% under a resale contract that %A% first heard of after the contract was made',
  remote: 'Profit %B% expected from an unrelated venture that %B% dropped for want of funds after the dispute',
  mitigate: 'The further rise in price because %B% waited two weeks after the due date to buy, though the goods were freely available on the due date',
} as const;

const RECOVERABLE = ['ordinary', 'special'] as const;

export const mcqRecoverableLossTemplate: Template<McqQuestion> = {
  ...meta('L06.mcq-recoverable-loss', 'c2', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const [A = '', B = '', C = ''] = pickNames(rng, FIRMS, 3);
    const slots: Slots = { A, B, C };
    const right = rng.pick(RECOVERABLE);
    const f = (k: keyof typeof LOSS) => fill(LOSS[k], slots);
    return mcqBody(rng, {
      prompt: rich(`${A} failed to deliver goods to ${B} on the due date under a contract of sale. Which one of these losses can ${B} recover from ${A} under Section 73?`),
      conventions: [ICA],
      hints: ['Ask of each loss: did it arise naturally from the breach, or from special circumstances known to both parties when they contracted?', 'A loss the buyer could have avoided, or one that is remote, is not compensated.'],
      working: [{ title: 'The recoverable loss', text: `${f(right)}: ${right === 'ordinary' ? 'it arises naturally in the usual course of things' : 'the seller knew of the special circumstances when contracting'}.` }],
      explanation:
        right === 'ordinary'
          ? 'The rise in price on the due date is the loss that arises naturally from non-delivery; the other losses are remote, unknown when contracting, or avoidable.'
          : 'A loss from special circumstances is recoverable when both parties knew of them when contracting; the other losses are remote, unknown when contracting, or avoidable.',
      correct: f(right),
      errors: [
        err(f('later'), 'Allowed a special loss the seller learned of only after contracting.', 'Knowledge must exist when the contract is made; being told later does not count.', right === 'special' ? true : undefined),
        err(f('mitigate'), 'Allowed a loss the buyer could have avoided.', 'The means of remedying the loss must be taken into account; the goods could have been bought on the due date.', right === 'ordinary' ? true : undefined),
        err(f('remote'), 'Allowed a remote loss.', 'Section 73 gives no compensation for remote and indirect loss.'),
      ],
    });
  },
  verify(q) {
    const kinds = q.options.map((o) => (Object.keys(LOSS) as (keyof typeof LOSS)[]).find((k) => fills(LOSS[k], o.text)));
    const ok = kinds.map((k) => k === 'ordinary' || k === 'special');
    const at = q.options.findIndex((o) => o.id === q.answer);
    return kinds.every((k) => k !== undefined) && ok.filter(Boolean).length === 1 && ok[at] === true && mcqOk(q, optionText(q, q.answer));
  },
};

// ---------------------------------------------------------------- c2: true/false on Section 73

export const DAMAGES_PAIRS: readonly TfPair[] = [
  {
    truth: 'Compensation under Section 73 is not given for remote and indirect loss that %B% suffers because of the breach by %A%.',
    lie: 'Compensation under Section 73 covers every loss that %B% can trace to the breach by %A%, however remote or indirect.',
    rule: 'Section 73 allows compensation for loss arising naturally in the usual course of things or known to both parties when contracting, and expressly denies it for remote and indirect loss.',
    slip: 'Thought every loss caused by a breach is recoverable.',
    slipWhy: 'Section 73 expressly excludes remote and indirect loss.',
  },
  {
    truth: 'In estimating the loss of %B% from the breach by %A%, the means that existed of remedying the inconvenience caused by the non-performance must be taken into account.',
    lie: 'After the breach by %A%, %B% may wait as long as %B% likes before buying substitute goods and still recover the full extra price paid.',
    rule: 'The Explanation to Section 73 takes into account the means that existed of remedying the inconvenience, so a loss the injured party could reasonably have avoided is not recoverable.',
    slip: 'Ignored the duty to keep the loss down.',
    slipWhy: 'A rise in price that the buyer could have avoided by buying promptly is not compensated.',
  },
  {
    truth: 'Special damages are recoverable from %A% only if both %A% and %B% knew, when they made the contract, of the special circumstances likely to cause the loss.',
    lie: 'Special damages are recoverable from %A% if %A% learns of the special circumstances at any time before the due date.',
    rule: 'Under Section 73, a loss from special circumstances is compensated only where the parties knew, when they made the contract, that it was likely to result from the breach.',
    slip: 'Took knowledge gained after contracting as enough.',
    slipWhy: 'The test is what both parties knew when the contract was made, not what the promisor learned later.',
  },
  {
    truth: 'Damages for a breach of a commercial contract by %A% are meant to compensate %B% for the loss, not to punish %A%.',
    lie: 'Damages for a breach of a commercial contract by %A% are fixed to punish %A%, so they may be set well above the loss of %B%.',
    rule: 'Damages under Section 73 are compensation for the loss suffered; damages beyond the loss, to punish, are not given for an ordinary commercial breach.',
    slip: 'Thought contract damages are a punishment.',
    slipWhy: 'The aim is to put the injured party in the position performance would have given, not to penalise the party in breach.',
  },
];

export const tfDamagesRulesTemplate = tfTemplate({
  id: 'L06.tf-damages-rules',
  conceptId: 'c2',
  difficulty: 'medium',
  pairs: DAMAGES_PAIRS,
  slots: firmSlots,
  hints: ['Recall what Section 73 and its Explanation say about which losses are compensated.'],
});

// ---------------------------------------------------------------- c3: kind of damages

export const KIND = {
  ordinary: 'Ordinary damages',
  special: 'Special damages',
  exemplary: 'Exemplary damages',
  nominal: 'Nominal damages',
} as const;
type Kind = keyof typeof KIND;

interface KindCase {
  kind: Kind;
  text: string;
  key: Kind;
  people?: true;
}

export const KIND_CASES: readonly KindCase[] = [
  { kind: 'ordinary', key: 'special', text: '%A% failed to deliver goods to %B% on the due date. The court awarded %B% the difference between the contract price and the market price on that date.' },
  { kind: 'special', key: 'ordinary', text: '%A% failed to deliver goods to %B% on time. Besides the rise in price, the court awarded %B% the loss on a resale contract that %A% was told about when the contract was made.' },
  { kind: 'exemplary', key: 'special', text: 'The bank of %B% wrongfully dishonoured a cheque drawn by %B%, though the account of %B% had enough funds to meet it. The court awarded %B% damages for the injury to credit and reputation.', people: true },
  { kind: 'exemplary', key: 'nominal', text: '%A% broke a promise to marry %B%. The court awarded %B% damages for the injury to feelings.', people: true },
  { kind: 'nominal', key: 'ordinary', text: '%A% failed to deliver goods to %B%, but on the due date the market price was below the contract price, so %B% lost nothing. %B% still sued to establish that the contract had been broken.' },
];

const KIND_WHY: Record<Kind, Record<Kind, string>> = {
  ordinary: {
    ordinary: '',
    special: 'No special circumstances were involved; the price difference arises naturally from non-delivery.',
    exemplary: 'Exemplary damages are given only for a broken promise to marry or a bank’s wrongful dishonour of a cheque.',
    nominal: 'The buyer suffered a real loss, the rise in price, and recovers it.',
  },
  special: {
    ordinary: 'The resale loss came from special circumstances, recoverable because the seller knew of them when contracting.',
    special: '',
    exemplary: 'Exemplary damages are given only for a broken promise to marry or a bank’s wrongful dishonour of a cheque.',
    nominal: 'A real loss was proved and recovered, so the damages are not a token sum.',
  },
  exemplary: {
    ordinary: 'The award is for injury to credit, reputation or feelings, not a loss arising in the usual course of trade.',
    special: 'No special circumstances were communicated; this is one of the two cases where damages beyond the money loss are given.',
    exemplary: '',
    nominal: 'The award marks a real injury, not a token sum for a breach that caused no loss.',
  },
  nominal: {
    ordinary: 'There was no loss to compensate; the market price was below the contract price.',
    special: 'No special circumstances or special loss are involved.',
    exemplary: 'Exemplary damages are given only for a broken promise to marry or a bank’s wrongful dishonour of a cheque.',
    nominal: '',
  },
};

export const mcqKindOfDamagesTemplate: Template<McqQuestion> = {
  ...meta('L06.mcq-kind-of-damages', 'c3', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const c = rng.pick(KIND_CASES);
    const [A = '', B = ''] = pickNames(rng, c.people ? PEOPLE : FIRMS, 2);
    const errors = (Object.keys(KIND) as Kind[])
      .filter((k) => k !== c.kind)
      .map((k) => err(KIND[k], `Called it ${KIND[k].toLowerCase()}.`, KIND_WHY[c.kind][k], k === c.key ? true : undefined));
    return mcqBody(rng, {
      prompt: rich(`${fill(c.text, { A, B })} Which kind of damages is this?`),
      conventions: [ICA],
      hints: ['Ordinary: arise naturally. Special: from circumstances known when contracting. Exemplary: only for a broken promise to marry or wrongful dishonour of a cheque. Nominal: a token sum where there is no loss.'],
      working: [{ title: 'Classify', text: `${KIND[c.kind]}.` }],
      explanation: `${KIND[c.kind]}. ${
        c.kind === 'ordinary'
          ? 'The loss arose naturally in the usual course of things from the breach.'
          : c.kind === 'special'
            ? 'The loss came from special circumstances that both parties knew of when contracting.'
            : c.kind === 'exemplary'
              ? 'Damages beyond the money loss are given in two cases only: a broken promise to marry and a bank’s wrongful dishonour of a cheque.'
              : 'A breach was proved but caused no loss, so only a token sum recognises the right.'
      }`,
      correct: KIND[c.kind],
      errors,
    });
  },
  verify(q) {
    const scenario = q.prompt.text.replace(/ Which kind of damages is this\?$/, '');
    const c = KIND_CASES.find((x) => fills(x.text, scenario));
    return c !== undefined && mcqOk(q, KIND[c.kind]);
  },
};

// ---------------------------------------------------------------- c3: true/false on kinds of damages

export const KINDS_PAIRS: readonly TfPair[] = [
  {
    truth: 'Nominal damages may be awarded where %B% proves a breach by %A% but has suffered no actual loss.',
    lie: 'Where %B% proves a breach by %A% but has suffered no actual loss, the court must dismiss the suit without awarding anything.',
    rule: 'Nominal damages are a token sum awarded to recognise that a contract was broken where the breach caused no real loss.',
    slip: 'Thought a breach without loss earns nothing at all.',
    slipWhy: 'The right was still infringed, so a token sum, nominal damages, may be awarded.',
  },
  {
    truth: 'Exemplary damages are not awarded for an ordinary commercial breach, such as the failure of %A% to deliver goods to %B% on time.',
    lie: 'Exemplary damages are awarded for every deliberate commercial breach, such as the failure of %A% to deliver goods to %B% on time.',
    rule: 'In contract, exemplary damages are given only for a broken promise to marry and for a bank’s wrongful dishonour of a customer’s cheque when the account has enough funds.',
    slip: 'Thought a deliberate breach attracts exemplary damages.',
    slipWhy: 'A commercial breach is met with compensation for the loss, however deliberate it was.',
  },
  {
    truth: 'Damages for a bank’s wrongful dishonour of a cheque drawn by %B%, when the account of %B% had enough funds, may be exemplary.',
    lie: 'Damages for a bank’s wrongful dishonour of a cheque drawn by %B%, when the account of %B% had enough funds, are limited to the money %B% can show was lost.',
    rule: 'Wrongful dishonour of a cheque by a bank holding enough funds is one of the two cases in which exemplary damages may be awarded for breach of contract.',
    slip: 'Limited every award to the money loss.',
    slipWhy: 'The injury to the customer’s credit and reputation is recognised by exemplary damages in this case.',
  },
  {
    truth: 'Ordinary damages are those that arise naturally in the usual course of things from a breach by %A% of the contract with %B%.',
    lie: 'Ordinary damages are recoverable from %A% only if %A% was told of them when the contract with %B% was made.',
    rule: 'Ordinary damages arise naturally in the usual course of things from the breach; it is special damages that need knowledge of the special circumstances when contracting.',
    slip: 'Mixed up ordinary and special damages.',
    slipWhy: 'Knowledge when contracting is the test for special damages; ordinary damages need no notice.',
  },
];

export const tfKindsOfDamagesTemplate = tfTemplate({
  id: 'L06.tf-kinds-of-damages',
  conceptId: 'c3',
  difficulty: 'easy',
  pairs: KINDS_PAIRS,
  slots: firmSlots,
  hints: ['Name the four kinds of damages and when each is given.'],
});

// ---------------------------------------------------------------- c2: set on a supply dispute

export const RESALE = {
  known: 'Yes, because the seller knew of the resale when the contract was made',
  unknown: 'No, because the seller did not know of the resale when the contract was made',
  before: 'Yes, because the seller was told of the resale before the date of breach',
  always: 'Yes, because every loss caused by a breach is recoverable',
  never: 'No, because a loss on a resale is never recoverable',
  remote: 'No, because compensation paid to a third person is a remote loss',
} as const;

const SET_SUPPLY_VERSION = 2;

export const MITIGATION_PAIR: TfPair = {
  truth: 'Had %B% waited a month after the due date to buy, though the goods were freely available on the due date, %B% could recover only the rise in price up to the due date.',
  lie: 'Had %B% waited a month after the due date to buy, though the goods were freely available on the due date, %B% could recover the full rise in price up to the day of buying.',
  rule: 'The Explanation to Section 73 takes into account the means of remedying the loss, so a rise in price the buyer could have avoided by buying on the due date is not recoverable.',
  slip: 'Ignored the duty to keep the loss down.',
  slipWhy: 'The buyer could have bought on the due date; the extra rise from waiting is the buyer’s own loss.',
};

export const setSupplyDisputeTemplate: Template<SetQuestion> = {
  ...meta('L06.set-supply-dispute', 'c2', 'set', 'complex', 7, SET_SUPPLY_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const s = drawSale(rng);
    const { made, due } = pickDates(rng);
    const market = rise(rng, s);
    const k = rng.step(20000, 150000, 5000);
    const know = rng.pick<Knowledge>(['told', 'later', 'never']);
    const ordinary = (market - s.price) * s.qty;
    const total = ordinary + (know === 'told' ? k : 0);
    const id = (n: number) => `gen:L06.set-supply-dispute:${SET_SUPPLY_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: 'L06.set-supply-dispute', topicId: 'L06', conceptId: 'c2', difficulty: 'complex' as const, conventions: [], hints: [], working: [] };

    const n1 = numericBody({
      prompt: rich('(a) What are the ordinary damages for non-delivery?'),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `(${rupees(market)} - ${rupees(s.price)}) × ${qtyText(s.qty)} = ${rupees(ordinary)}.`,
      answer: ordinary,
      errors: [
        err(market * s.qty, 'Claimed the whole cost of the substitute goods.', 'Only the extra over the contract price is a loss.', true),
        err(s.price * s.qty, 'Claimed the contract price.', 'The buyer paid nothing and saved the contract price.'),
      ],
    });
    const mcq = mcqBody(rng, {
      prompt: rich(`(b) Can ${s.B} recover from ${s.S} the compensation paid to ${s.C}?`),
      conventions: [],
      hints: [],
      working: [],
      explanation: know === 'told' ? 'The seller knew of the resale when contracting, so the loss was within the parties’ contemplation.' : 'A special loss is recoverable only if the seller knew of the special circumstances when the contract was made.',
      correct: know === 'told' ? RESALE.known : RESALE.unknown,
      errors:
        know === 'told'
          ? [
              err(RESALE.never, 'Treated a resale loss as never recoverable.', 'A special loss is recoverable when both parties knew of the special circumstances when contracting.', true),
              err(RESALE.unknown, 'Misread the facts on knowledge.', 'The facts say the seller was told when the contract was made.'),
              err(RESALE.remote, 'Treated a known resale loss as remote.', 'A loss the parties knew, when contracting, to be likely to result is within Section 73, not remote.'),
            ]
          : [
              know === 'later'
                ? err(RESALE.before, 'Took knowledge gained after contracting as enough.', 'The test is what both parties knew when the contract was made.', true)
                : err(RESALE.always, 'Thought every loss caused by a breach is recoverable.', 'A special loss needs knowledge of the special circumstances when contracting.', true),
              err(know === 'later' ? RESALE.always : RESALE.before, 'Allowed an unknown special loss.', 'A special loss needs knowledge of the special circumstances when contracting.'),
              err(RESALE.known, 'Misread the facts on knowledge.', 'The seller was not told of the resale when the contract was made.'),
            ],
    });
    const n3 = numericBody({
      prompt: rich(`(c) What is the total that ${s.B} can recover from ${s.S}?`),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `${rupees(ordinary)}${know === 'told' ? ` + ${rupees(k)}` : ''} = ${rupees(total)}.`,
      answer: total,
      errors:
        know === 'told'
          ? [
              err(ordinary, 'Left out the known special loss.', 'The seller knew of the resale when contracting.', true),
              err(market * s.qty + k, 'Took the whole cost of the substitute goods.', 'Only the extra over the contract price is a loss.'),
            ]
          : [
              err(ordinary + k, 'Added a special loss the seller did not know of when contracting.', 'Knowledge when contracting is required.', true),
              err(market * s.qty, 'Took the whole cost of the substitute goods.', 'Only the extra over the contract price is a loss.'),
            ],
    });
    if (n1 === null || mcq === null || n3 === null) return null;
    const truth = rng.bool();
    const tf = tfBody(MITIGATION_PAIR, { B: s.B }, truth, ['Recall the Explanation to Section 73.']);
    const items: SetQuestion['items'] = [
      { ...base, ...n1, id: id(1), kind: 'numeric', marks: 2 } as NumericQuestion,
      { ...base, ...mcq, id: id(2), kind: 'mcq', marks: 1 } as McqQuestion,
      { ...base, ...n3, id: id(3), kind: 'numeric', marks: 2 } as NumericQuestion,
      { ...base, ...tf, prompt: rich(`(d) ${tf.prompt.text}`), id: id(4), kind: 'tf', marks: 2, conventions: [], hints: [], working: [] } as TfQuestion,
    ];
    return {
      prompt: rich(
        `On ${dayText(made)}, ${s.S} agreed to sell ${qtyText(s.qty)} ${s.g.units} of ${s.g.name} to ${s.B} at ${rupees(s.price)} per ${s.g.unit}, delivery on ${dayText(due)}. ${s.B} had agreed to resell the goods to ${s.C} at a higher price; ${knowledgeText(know, s)}. ${s.S} failed to deliver. On ${dayText(due)} the market price was ${rupees(market)} per ${s.g.unit}, and ${s.B} bought the goods in the market that day. Because the goods reached ${s.C} late, ${s.B} had to pay ${s.C} compensation of ${rupees(k)}. Answer each part.`,
      ),
      conventions: [ICA, NO_ADVANCE],
      hints: ['Ordinary damages: the rise in price on the date of breach.', 'A special loss counts only if the seller knew of it when contracting.'],
      working: [
        { title: 'Ordinary damages', text: `(${rupees(market)} - ${rupees(s.price)}) × ${qtyText(s.qty)} = ${rupees(ordinary)}` },
        { title: 'Special loss', text: know === 'told' ? `Known when contracting: add ${rupees(k)}, total ${rupees(total)}.` : `Not known when contracting: left out, total ${rupees(total)}.` },
      ],
      explanation: 'Section 73 compensates the loss that arises naturally and the loss from special circumstances known to both parties when contracting, and takes into account the means of remedying the loss.',
      items,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const [price, market, k] = rupeesIn(t);
    const qty = readQty(t);
    if (price === undefined || market === undefined || k === undefined) return false;
    const told = toldAtContract(t);
    const [a, b, c, d] = q.items;
    if (q.items.length !== 4 || a?.kind !== 'numeric' || b?.kind !== 'mcq' || c?.kind !== 'numeric' || d?.kind !== 'tf') return false;
    const ordinary = qty * market - qty * price;
    const statement = d.prompt.text.replace(/^\(d\) /, '').slice(TF_ASK.length + 2);
    return (
      Math.abs(a.answer - ordinary) < 1e-6 &&
      Math.abs(c.answer - (ordinary + (told ? k : 0))) < 1e-6 &&
      mcqOk(b, told ? RESALE.known : RESALE.unknown) &&
      judgeStatement([MITIGATION_PAIR], statement) === d.answer &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c2: long case on damages

export const longDamagesCaseTemplate: Template<LongQuestion> = {
  ...meta('L06.long-damages-case', 'c2', 'long', 'complex', 7, 3),
  generate(rng): Body<LongQuestion> {
    const s = drawSale(rng);
    const { made, due } = pickDates(rng);
    const market = rise(rng, s);
    const k = rng.step(20000, 150000, 5000);
    const r = rng.step(10000, 80000, 5000);
    const told = rng.bool();
    const remote = rng.pick(REMOTE);
    const ordinary = (market - s.price) * s.qty;
    const total = ordinary + (told ? k : 0);
    const other = told ? ordinary : ordinary + k;
    const know: Knowledge = told ? 'told' : rng.pick(['later', 'never'] as const);
    const partB = told
      ? `(b) What would your answer be if ${s.B} had told ${s.S} about the resale only after the contract was made?`
      : `(b) What would your answer be if ${s.B} had told ${s.S} about the resale when the contract was made?`;
    const variation = told
      ? `Variation: if ${s.S} had learned of the resale only after the contract was made, the loss of ${rupees(k)} would not have been within the parties’ knowledge when contracting, so it would not be recoverable.`
      : `Variation: if ${s.S} had been told of the resale when the contract was made, the loss of ${rupees(k)} would have been within the parties’ knowledge when contracting, so it would be recoverable.`;
    const special = told
      ? `the compensation of ${rupees(k)} paid to ${s.C} is a special loss, and ${s.S} was told of the resale when the contract was made, so it is recoverable`
      : `the compensation of ${rupees(k)} paid to ${s.C} is a special loss, and ${s.S} did not know of the resale when the contract was made, so it is not recoverable`;
    return {
      prompt: rich(
        `On ${dayText(made)}, ${s.S} agreed to sell ${qtyText(s.qty)} ${s.g.units} of ${s.g.name} to ${s.B} at ${rupees(s.price)} per ${s.g.unit}, delivery on ${dayText(due)}. ${s.B} had agreed to resell the goods to ${s.C} at a higher price; ${knowledgeText(know, s)}. ${s.S} failed to deliver. On ${dayText(due)} the market price was ${rupees(market)} per ${s.g.unit}, and ${s.B} bought the goods in the market that day. ${s.B} had to pay ${s.C} compensation of ${rupees(k)} for late delivery, and also claims ${rupees(r)} for ${remote}.

(a) Advise ${s.B} on the compensation that can be recovered from ${s.S}.
${partB}`,
      ),
      conventions: [ICA, NO_ADVANCE],
      hints: ['Start from Section 73: which losses are compensated and which are not?', 'Take each item of loss in turn and test it against the section.'],
      working: [{ title: 'Plan the answer', text: 'Provision (Section 73 and its Explanation) → each item of loss tested against it → the amount for (a); then the changed facts of (b) and the amount for (b).' }],
      explanation: `${s.B} recovers ${rupees(total)}: the rise in price${told ? ' and the resale loss the seller knew of when contracting' : '; the resale loss is out because the seller did not know of the resale when contracting'}; the remote claim is never recoverable. On the changed facts: ${s.B} would recover ${rupees(other)}.`,
      steps: [
        {
          text: 'Provision: under Section 73, the party who suffers by a breach of contract is entitled to compensation for any loss which naturally arose in the usual course of things from the breach, or which the parties knew, when they made the contract, to be likely to result from the breach. No compensation is given for any remote and indirect loss, and in estimating the loss the means which existed of remedying the inconvenience caused by the non-performance must be taken into account.',
          marks: 2,
        },
        {
          text: `Facts applied: the rise in price on the due date is the natural loss: (${rupees(market)} - ${rupees(s.price)}) × ${qtyText(s.qty)} = ${rupees(ordinary)}, and ${s.B} bought at once, so nothing more could have been avoided; ${special}; the claim of ${rupees(r)} is remote and indirect, so it is not recoverable.`,
          marks: 2,
        },
        { text: `Conclusion: ${s.B} can recover ${rupees(total)} from ${s.S}.`, marks: 1 },
        { text: variation, marks: 1 },
        { text: `Variation conclusion: ${s.B} would recover ${rupees(other)} from ${s.S}.`, marks: 1 },
      ],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const [price, market, k] = rupeesIn(t);
    const qty = readQty(t);
    if (price === undefined || market === undefined || k === undefined) return false;
    const ordinary = qty * market - qty * price;
    const told = toldAtContract(t.slice(0, t.indexOf('(a)')));
    const [a, b, c, d, e] = q.steps.map((x) => x.text);
    return (
      q.steps.length === 5 &&
      /^Provision: under Section 73/.test(a ?? '') &&
      /^Facts applied: /.test(b ?? '') &&
      /^Conclusion: /.test(c ?? '') &&
      rupeesIn(c ?? '')[0] === ordinary + (told ? k : 0) &&
      /^Variation: /.test(d ?? '') &&
      /^Variation conclusion: /.test(e ?? '') &&
      rupeesIn(e ?? '')[0] === (told ? ordinary : ordinary + k) &&
      q.steps.map((x) => x.marks).join('/') === '2/2/1/1/1' &&
      stepMarks(q) === q.marks
    );
  },
};

export const damagesTemplates: Template[] = [
  numOrdinaryDamagesTemplate,
  numSpecialDamagesTemplate,
  numMitigationTemplate,
  mcqRecoverableLossTemplate,
  tfDamagesRulesTemplate,
  mcqKindOfDamagesTemplate,
  tfKindsOfDamagesTemplate,
  setSupplyDisputeTemplate,
  longDamagesCaseTemplate,
] as Template[];
