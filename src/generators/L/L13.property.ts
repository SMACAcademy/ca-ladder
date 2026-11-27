/**
 * L13 passing of property: specific goods under Sections 18 to 22 (concept c1), unascertained goods,
 * appropriation and the reserved right of disposal under Sections 23 and 25 (c2), and goods on approval
 * or sale or return under Section 24 (c3). Verdicts are rebuilt from the printed dates and the words that
 * describe what each party did.
 */
import type { CommonError, LongQuestion, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  ARTICLES,
  BULK,
  FIRMS,
  GOODS,
  PEOPLE,
  SGA,
  datesIn,
  dayText,
  err,
  fill,
  fills,
  firmSlots,
  housePattern,
  increasing,
  mcqBody,
  mcqOk,
  meta,
  numberOf,
  optionText,
  pickDays,
  pickNames,
  qtyText,
  rupees,
  rupeesIn,
  tfTemplate,
  type Body,
  type Slots,
  type TfPair,
} from './L13.shared';

// ---------------------------------------------------------------- c1: which rule passes the property

export const PASS = {
  contract: 'When the contract is made, even though payment and delivery are postponed',
  act: 'When the seller has done what remains to be done and the buyer has notice of it',
  appropriation: 'When goods of that description are unconditionally appropriated to the contract by one party with the assent of the other',
  approval: 'When the buyer approves or adopts the transaction, or keeps the goods beyond the time for return without rejecting them',
  payment: 'When the buyer pays the price in full',
  delivery: 'When the goods are delivered to the buyer',
} as const;

type PassKey = keyof typeof PASS;

interface PassCase {
  id: 's20' | 's21' | 's22' | 's23' | 's24';
  text: string;
  correct: PassKey;
  errors: CommonError<string>[];
}

const PAY_SLIP = (why: string) => err<string>(PASS.payment, 'Thought ownership passes only on payment.', why);
const DELIVERY_SLIP = (why: string) => err<string>(PASS.delivery, 'Thought ownership passes only on delivery.', why);

export const PASS_CASES: readonly PassCase[] = [
  {
    id: 's20',
    text: '%S% agreed to sell to %B% a particular second-hand printing machine standing ready for use in the workshop of %S%, by an unconditional contract. The price is payable next month and %B% will collect the machine next week.',
    correct: 'contract',
    errors: [
      { ...PAY_SLIP('Under Section 20 the property in specific goods in a deliverable state passes when an unconditional contract is made, even if the time of payment is postponed.'), key: true },
      DELIVERY_SLIP('Under Section 20 it is immaterial that the time of delivery is postponed.'),
      err(PASS.act, 'Looked for something the seller still had to do.', 'The machine is already in a deliverable state, so nothing remains to be done before the property passes.'),
    ],
  },
  {
    id: 's21',
    text: '%S% agreed to sell to %B% a particular used delivery van, and promised to repaint it and fit new tyres before handing it over.',
    correct: 'act',
    errors: [
      err(PASS.contract, 'Applied the rule for goods already in a deliverable state.', 'The van must first be put into a deliverable state, so under Section 21 the property passes only when that is done and the buyer has notice of it.', true),
      PAY_SLIP('Payment is not the test; Section 21 looks to the work being done and the buyer being told.'),
      DELIVERY_SLIP('The property can pass before delivery, once the work is done and the buyer has notice.'),
    ],
  },
  {
    id: 's22',
    text: '%S% agreed to sell to %B% the whole heap of copra lying in the yard of %S% at a price per quintal, and %S% must weigh the heap to find the price.',
    correct: 'act',
    errors: [
      err(PASS.contract, 'Ignored the weighing needed to fix the price.', 'Under Section 22, where the seller must weigh specific goods to find the price, the property passes only when that is done and the buyer has notice of it.', true),
      PAY_SLIP('Payment is not the test; Section 22 looks to the weighing being done and the buyer being told.'),
      DELIVERY_SLIP('The property can pass before delivery, once the heap is weighed and the buyer has notice.'),
    ],
  },
  {
    id: 's23',
    text: '%S% agreed to sell to %B% fifty quintals of wheat of a stated grade, to be taken from any stock that %S% chooses.',
    correct: 'appropriation',
    errors: [
      err(PASS.contract, 'Applied the rule for specific goods to unascertained goods.', 'Under Section 18 no property passes in unascertained goods until they are ascertained; Section 23 then passes it on appropriation with assent.', true),
      PAY_SLIP('Payment does not identify which wheat is sold; the property passes on appropriation under Section 23.'),
      DELIVERY_SLIP('Delivery is one way of appropriating, but the property passes on unconditional appropriation with assent, which can come earlier.'),
    ],
  },
  {
    id: 's24',
    text: '%S% delivered a diamond necklace to %B% on approval, to be returned within a week if %B% does not want it.',
    correct: 'approval',
    errors: [
      err(PASS.delivery, 'Treated delivery on approval as a sale.', 'Under Section 24 goods on approval stay the property of the seller until the buyer approves, adopts the transaction or keeps them beyond the time for return.', true),
      PAY_SLIP('Section 24 passes the property on approval or adoption, not on payment.'),
      err(PASS.contract, 'Took the arrangement to send goods on approval as the moment of sale.', 'Sending goods on approval is not yet a sale; nothing is sold until the buyer approves or is treated as having approved under Section 24.'),
    ],
  },
];

const RULE_ASK = / When does the property in the goods pass to .+\?$/;

export const mcqPropertyRuleTemplate: Template<McqQuestion> = {
  ...meta('L13.mcq-property-rule', 'c1', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const c = rng.pick(PASS_CASES);
    const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
    return mcqBody(rng, {
      prompt: rich(`${fill(c.text, { S, B })} When does the property in the goods pass to ${B}?`),
      conventions: [SGA],
      hints: ['First ask: are the goods specific (identified when the contract is made) or unascertained?', 'For specific goods, ask whether anything remains to be done before the goods are ready or the price is known.'],
      working: [{ title: 'The rule', text: `${PASS[c.correct]}.` }],
      explanation:
        c.id === 's20'
          ? 'Specific goods in a deliverable state under an unconditional contract pass to the buyer when the contract is made (Section 20).'
          : c.id === 's21'
            ? 'Specific goods that the seller must put into a deliverable state pass only when that is done and the buyer has notice (Section 21).'
            : c.id === 's22'
              ? 'Specific goods that the seller must weigh to find the price pass only when the weighing is done and the buyer has notice (Section 22).'
              : c.id === 's23'
                ? 'Unascertained goods pass when goods of the description are unconditionally appropriated to the contract with the assent of the other party (Section 23).'
                : 'Goods on approval pass when the buyer approves or adopts the transaction, or keeps them beyond the time for return (Section 24).',
      correct: PASS[c.correct],
      errors: c.errors,
    });
  },
  verify(q) {
    const scenario = q.prompt.text.replace(RULE_ASK, '');
    const c = PASS_CASES.find((x) => fills(x.text, scenario));
    return c !== undefined && RULE_ASK.test(q.prompt.text) && mcqOk(q, PASS[c.correct]);
  },
};

// ---------------------------------------------------------------- c1: on which date did the property pass

/** Read the date on which property passed in a Section 21 or 22 fact pattern: the date the buyer was told. */
export function readNoticeDate(text: string): number | undefined {
  const ds = datesIn(text);
  if (ds.length !== 4 || !increasing(ds)) return undefined;
  if (!/(finished the work on|weighed it on)/.test(text) || !/told .+ (that the .+ was ready|the weight and the price)/.test(text)) return undefined;
  return ds[2];
}

export const mcqPropertyDateTemplate: Template<McqQuestion> = {
  ...meta('L13.mcq-property-date', 'c1', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
    const [d1, d2, d3, d4] = pickDays(rng, 4);
    if (!d1 || !d2 || !d3 || !d4) return null;
    const work = rng.bool();
    let text: string;
    let thing: string;
    if (work) {
      const a = rng.pick(ARTICLES);
      thing = a.item;
      text = `On ${dayText(d1)}, ${B} agreed to buy a particular ${a.item} from ${S} for ${rupees(rng.step(a.low, a.high, a.step))}, and ${S} agreed to ${a.fix} before handing it over. ${S} finished the work on ${dayText(d2)}. On ${dayText(d3)}, ${S} told ${B} that the ${a.item} was ready. ${B} paid the price and took delivery on ${dayText(d4)}.`;
    } else {
      thing = rng.pick(BULK);
      text = `On ${dayText(d1)}, ${B} agreed to buy from ${S} the whole stock of ${thing} lying in the godown of ${S}, at ${rupees(rng.step(2000, 9000, 100))} per quintal; ${S} was to weigh the stock to find the price. ${S} weighed it on ${dayText(d2)}. On ${dayText(d3)}, ${S} told ${B} the weight and the price. ${B} paid the price and took delivery on ${dayText(d4)}.`;
    }
    const section = work ? 'Section 21' : 'Section 22';
    return mcqBody(rng, {
      prompt: rich(`${text} On which date did the property in the ${thing} pass to ${B}?`),
      conventions: [SGA],
      hints: [`The goods are specific, but something remained to be done: look at ${section}.`, 'Two things are needed: the act done, and notice of it to the buyer.'],
      working: [{ title: `Apply ${section}`, text: `${work ? 'The work' : 'The weighing'} was done on ${dayText(d2)}, but ${B} had notice only on ${dayText(d3)}; the property passed then.` }],
      explanation: `Under ${section} the property passes when the seller has done the thing and the buyer has notice that it has been done: ${dayText(d3)}.`,
      correct: dayText(d3),
      errors: [
        err(dayText(d2), 'Forgot that the buyer must have notice.', `The ${work ? 'work was finished' : 'heap was weighed'} on ${dayText(d2)}, but the property passes only when the buyer also has notice, which came on ${dayText(d3)}.`, true),
        err(dayText(d1), 'Applied the rule for goods already in a deliverable state with the price known.', `Section 20 does not apply, because something remained to be done when the contract was made on ${dayText(d1)}.`),
        err(dayText(d4), 'Thought the property passes on payment and delivery.', 'Payment and delivery are not the test; the property had already passed when the buyer was told.'),
      ],
    });
  },
  verify(q) {
    const at = readNoticeDate(q.prompt.text);
    const answer = optionText(q, q.answer);
    return at !== undefined && datesIn(answer)[0] === at && mcqOk(q, answer);
  },
};

// ---------------------------------------------------------------- c1: true/false on the rules for specific goods

export const PROPERTY_PAIRS: readonly TfPair[] = [
  {
    truth: 'Where %A% agrees to sell %B% one hundred bags of sugar out of a larger stock, without separating them, no property in any bag passes to %B% until the goods are ascertained.',
    lie: 'Where %A% agrees to sell %B% one hundred bags of sugar out of a larger stock, without separating them, the property in one hundred bags passes to %B% as soon as the contract is made.',
    rule: 'Under Section 18, where there is a contract for the sale of unascertained goods, no property in the goods is transferred to the buyer unless and until the goods are ascertained.',
    slip: 'Treated unascertained goods like specific goods.',
    slipWhy: 'Until the bags are identified, there is nothing to which the property of the buyer can attach.',
  },
  {
    truth: 'Where %A% sells %B% a particular car in a deliverable state by an unconditional contract, the property passes when the contract is made, even though payment is to be made a month later.',
    lie: 'Where %A% sells %B% a particular car in a deliverable state by an unconditional contract, the property passes only when %B% pays the price a month later.',
    rule: 'Under Section 20, in an unconditional contract for specific goods in a deliverable state, the property passes when the contract is made, and it is immaterial that payment or delivery is postponed.',
    slip: 'Thought ownership passes only on payment.',
    slipWhy: 'Section 20 makes the time of payment immaterial for specific goods in a deliverable state.',
  },
  {
    truth: 'Where %A% sells %B% a particular machine that %A% must repair to put it into a deliverable state, the property does not pass until the repair is done and %B% has notice of it.',
    lie: 'Where %A% sells %B% a particular machine that %A% must repair to put it into a deliverable state, the property passes when the contract is made, before the repair is done.',
    rule: 'Under Section 21, where the seller is bound to do something to specific goods to put them into a deliverable state, the property does not pass until that thing is done and the buyer has notice of it.',
    slip: 'Applied Section 20 to goods not yet in a deliverable state.',
    slipWhy: 'Section 20 needs the goods to be in a deliverable state when the contract is made; here they were not.',
  },
  {
    truth: 'Where %A% sells %B% a particular heap of coal that %A% must weigh to find the price, the property does not pass until the weighing is done and %B% has notice of it.',
    lie: 'Where %A% sells %B% a particular heap of coal that %A% must weigh to find the price, the property passes as soon as %A% weighs the heap, even if %B% has not been told.',
    rule: 'Under Section 22, where the seller must weigh, measure or test specific goods to find the price, the property does not pass until that is done and the buyer has notice of it.',
    slip: 'Forgot that the buyer must have notice.',
    slipWhy: 'Section 22 needs both the weighing and notice of it to the buyer.',
  },
  {
    truth: 'In a sale of specific goods by %A% to %B%, the property passes at the time the parties intend it to pass, found from the terms of the contract, their conduct and the circumstances.',
    lie: 'In a sale of specific goods by %A% to %B%, the property always passes on delivery, whatever the parties intend.',
    rule: 'Under Section 19, in a sale of specific or ascertained goods the property passes when the parties intend it to pass, and their intention is found from the terms, their conduct and the circumstances.',
    slip: 'Tied the passing of property to delivery.',
    slipWhy: 'The Act lets the parties fix the time; delivery is not the test.',
  },
];

export const tfPropertyRulesTemplate = tfTemplate({
  id: 'L13.tf-property-rules',
  conceptId: 'c1',
  difficulty: 'easy',
  pairs: PROPERTY_PAIRS,
  slots: firmSlots,
  hints: ['Are the goods specific or unascertained? If specific, is anything left to be done before they are ready or the price is known?'],
});

// ---------------------------------------------------------------- c2: appropriation of unascertained goods

export const NOT_YET = 'The property has not yet passed to the buyer';

type AppropriationKind = 'assent' | 'carrier' | 'reserved' | 'unassented';

/** Read the outcome from printed facts: the index (0 to 2) of the date on which property passed, or 'none'. */
export function readAppropriation(text: string): number | 'none' | undefined {
  const ds = datesIn(text);
  if (ds.length !== 3 || !increasing(ds)) return undefined;
  if (/wrote back approving that lot/.test(text)) return 2;
  if (/without reserving any right of disposal/.test(text)) return 1;
  if (/taking the railway receipt made out to the order of/.test(text)) return 'none';
  if (/without telling .+, remaining free to use them for other customers/.test(text)) return 'none';
  return undefined;
}

export const mcqAppropriationTemplate: Template<McqQuestion> = {
  ...meta('L13.mcq-appropriation', 'c2', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
    const g = rng.pick(GOODS);
    const q = `${qtyText(rng.step(g.qty[0], g.qty[1], g.qty[2]))} ${g.units}`;
    const [a, b, c] = pickDays(rng, 3);
    if (!a || !b || !c) return null;
    const [d1, d2, d3] = [dayText(a), dayText(b), dayText(c)];
    const kind = rng.pick<AppropriationKind>(['assent', 'carrier', 'reserved', 'unassented']);
    const order = `On ${d1}, ${B} ordered ${q} of ${g.name} from ${S}, out of a much larger stock held by ${S}`;
    const text =
      kind === 'assent'
        ? `${order}, on the terms that ${B} would approve the lot chosen before it was treated as set aside for ${B}. On ${d2}, ${S} separated ${q}, marked them with the name of ${B} and wrote to ${B} that they were ready. On ${d3}, ${B} wrote back approving that lot.`
        : kind === 'carrier'
          ? `${order}, to be sent by rail, the price being payable 30 days after arrival. On ${d2}, ${S} took ${q} out of the stock and handed them to the railway, consigned to ${B}, without reserving any right of disposal. The goods reached ${B} on ${d3}, and ${B} has not yet paid.`
          : kind === 'reserved'
            ? `${order}, to be sent by rail. On ${d2}, ${S} handed ${q} to the railway, taking the railway receipt made out to the order of ${S}, to be handed to ${B} only against payment of the price. On ${d3}, ${S} sent ${B} notice of the dispatch. ${B} has not yet paid.`
            : `${order}, to be collected by ${B}. On ${d2}, ${S} separated ${q} and kept them aside in the godown, without telling ${B}, remaining free to use them for other customers. On ${d3}, the staff of ${S} weighed and labelled that lot.`;
    const early = err(d1, 'Treated unascertained goods like specific goods.', 'Under Section 18 no property passes in unascertained goods until they are ascertained, so the order alone passed nothing.');
    const errors: Record<AppropriationKind, CommonError<string>[]> = {
      assent: [
        err(d2, 'Treated the choice of the seller alone as appropriation.', `The terms required ${B} to approve the lot, so under Section 23(1) the appropriation was complete only when ${B} assented on ${d3}.`, true),
        early,
        err(NOT_YET, 'Thought the property passes only on delivery or payment.', 'Once goods are unconditionally appropriated with the assent of the other party, the property passes under Section 23(1) even before delivery or payment.'),
      ],
      carrier: [
        err(d3, 'Waited for the goods to reach the buyer.', `Under Section 23(2), delivering the goods to a carrier for the buyer without reserving the right of disposal is an unconditional appropriation, so the property passed on ${d2}.`, true),
        early,
        err(NOT_YET, 'Thought the property waits for payment.', 'Postponing payment does not postpone the property once the goods are unconditionally appropriated.'),
      ],
      reserved: [
        err(d2, 'Treated the handing over to the carrier as unconditional.', `By taking the railway receipt to its own order, ${S} reserved the right of disposal, so under Section 25 the property does not pass until the condition, payment, is fulfilled.`, true),
        err(d3, 'Treated notice of dispatch as completing the appropriation.', `The notice does not remove the condition that ${S} reserved; the property waits until ${B} pays.`),
        early,
      ],
      unassented: [
        err(d2, 'Treated setting goods aside as appropriation.', 'Setting goods aside, while the seller stays free to use them elsewhere and without the assent of the buyer, is not an unconditional appropriation under Section 23(1).', true),
        err(d3, 'Treated weighing and labelling as appropriation.', 'Weighing and labelling by the seller alone, without the assent of the buyer, does not appropriate the goods to the contract.'),
        early,
      ],
    };
    const correct = kind === 'assent' ? d3 : kind === 'carrier' ? d2 : NOT_YET;
    return mcqBody(rng, {
      prompt: rich(`${text} Has the property in the goods passed to ${B}, and if so, on which date?`),
      conventions: [SGA],
      hints: ['The goods are unascertained: Section 18 says nothing passes until they are ascertained.', 'Under Section 23, look for an unconditional appropriation with the assent of the other party, and check whether the seller reserved the right of disposal.'],
      working: [
        {
          title: 'Apply Sections 18, 23 and 25',
          text:
            kind === 'assent'
              ? `The lot was appropriated with the assent of ${B} on ${d3}.`
              : kind === 'carrier'
                ? `Delivery to the carrier on ${d2}, without reserving the right of disposal, was an unconditional appropriation.`
                : kind === 'reserved'
                  ? `${S} reserved the right of disposal until payment, and ${B} has not paid.`
                  : `There was no appropriation with the assent of ${B}; the goods could still be used elsewhere.`,
        },
      ],
      explanation:
        kind === 'assent' || kind === 'carrier'
          ? `The property passed on ${correct}, when goods matching the contract were unconditionally appropriated to it with the assent of the other party.`
          : 'The property has not passed: the goods have not been unconditionally appropriated to the contract.',
      correct,
      errors: errors[kind],
    });
  },
  verify(q) {
    const outcome = readAppropriation(q.prompt.text);
    if (outcome === undefined) return false;
    const answer = optionText(q, q.answer);
    const fits = outcome === 'none' ? answer === NOT_YET : datesIn(answer)[0] === datesIn(q.prompt.text)[outcome];
    return fits && mcqOk(q, answer);
  },
};

export const APPROPRIATION_PAIRS: readonly TfPair[] = [
  {
    truth: 'The assent of %B% to the appropriation by %A% of goods to their contract may be express or implied, and may be given either before or after the appropriation is made.',
    lie: 'The assent of %B% to the appropriation by %A% of goods to their contract must be express, and must be given after the appropriation is made.',
    rule: 'Under Section 23(1), the assent of the other party to an appropriation may be express or implied, and may be given either before or after the appropriation is made.',
    slip: 'Required express assent given afterwards.',
    slipWhy: 'Section 23(1) accepts implied assent, and assent given in advance.',
  },
  {
    truth: 'When %A% delivers goods matching the contract to a carrier for transmission to %B% and does not reserve the right of disposal, %A% is taken to have unconditionally appropriated the goods to the contract.',
    lie: 'When %A% delivers goods matching the contract to a carrier for transmission to %B% and does not reserve the right of disposal, the goods are not appropriated to the contract until they reach %B%.',
    rule: 'Under Section 23(2), delivery to a carrier for transmission to the buyer, without reserving the right of disposal, is an unconditional appropriation of the goods to the contract.',
    slip: 'Waited for the goods to reach the buyer.',
    slipWhy: 'The appropriation is complete when the goods are handed to the carrier for the buyer.',
  },
  {
    truth: 'Where %A% ships goods to %B% but takes the bill of lading making the goods deliverable to the order of %A%, %A% is prima facie taken to reserve the right of disposal.',
    lie: 'Where %A% ships goods to %B% but takes the bill of lading making the goods deliverable to the order of %A%, the property passes to %B% on shipment, whatever the terms of the bill of lading.',
    rule: 'Under Section 25(2), where goods are shipped and the bill of lading makes them deliverable to the order of the seller, the seller is prima facie taken to reserve the right of disposal.',
    slip: 'Ignored the reserved right of disposal.',
    slipWhy: 'A seller who keeps control of the documents keeps the property until its conditions are met.',
  },
  {
    truth: 'Where %A% merely sets aside goods for %B% in the godown of %A%, without the assent of %B%, the property in them does not pass to %B%.',
    lie: 'Where %A% merely sets aside goods for %B% in the godown of %A%, without the assent of %B%, the property in them passes to %B%.',
    rule: 'Under Section 23(1), property in unascertained goods passes only on an unconditional appropriation made with the assent of the other party.',
    slip: 'Treated setting goods aside as appropriation.',
    slipWhy: 'Without assent, the seller can still change its mind about which goods to supply.',
  },
  {
    truth: 'For the property in unascertained goods to pass from %A% to %B% by appropriation, the goods must be in a deliverable state when they are appropriated.',
    lie: 'For the property in unascertained goods to pass from %A% to %B% by appropriation, the goods need not be in a deliverable state when they are appropriated.',
    rule: 'Section 23(1) speaks of goods of the contract description in a deliverable state being unconditionally appropriated to the contract.',
    slip: 'Overlooked the deliverable state.',
    slipWhy: 'Goods that still need work before the buyer can take them cannot be appropriated so as to pass the property.',
  },
];

export const tfAppropriationTemplate = tfTemplate({
  id: 'L13.tf-appropriation',
  conceptId: 'c2',
  difficulty: 'medium',
  pairs: APPROPRIATION_PAIRS,
  slots: firmSlots,
  hints: ['Recall Section 23 on appropriation with assent, and Section 25 on reserving the right of disposal.'],
  version: 2,
});

// ---------------------------------------------------------------- c2: long case on appropriation

export const longAppropriationCaseTemplate: Template<LongQuestion> = {
  ...meta('L13.long-appropriation-case', 'c2', 'long', 'complex', 7),
  generate(rng): Body<LongQuestion> | null {
    const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
    const g = rng.pick(GOODS);
    const qty = rng.step(g.qty[0], g.qty[1], g.qty[2]);
    const stock = qty * rng.int(3, 6);
    const price = rng.step(g.low, g.high, g.step);
    const [a, b, c, d] = pickDays(rng, 4);
    if (!a || !b || !c || !d) return null;
    const [d1, d2, d3, d4] = [dayText(a), dayText(b), dayText(c), dayText(d)];
    const q = `${qtyText(qty)} ${g.units}`;
    const total = rupees(qty * price);
    const variant = rng.pick(['assent', 'carrier'] as const);
    const partB =
      variant === 'assent'
        ? `${S} had written to ${B} on ${d2} that the marked ${g.units} were ready for collection, and ${B} had replied on ${d3} accepting them`
        : `${S}, instead of setting the ${g.units} aside, had on ${d3} handed ${q} to a carrier, consigned to ${B}, without reserving the right of disposal, and those ${g.units} had been destroyed in a fire at the depot of the carrier on ${d4}`;
    const variation =
      variant === 'assent'
        ? `Variation: the letter of ${S} and the reply of ${B} on ${d3} gave the assent of ${B}, so the marked ${g.units} were unconditionally appropriated to the contract on ${d3}; under Sections 23(1) and 26 the property and the risk passed to ${B} before the fire.`
        : `Variation: under Section 23(2), delivery to a carrier for transmission to the buyer, without reserving the right of disposal, is an unconditional appropriation, so the property and the risk passed to ${B} on ${d3}, before the fire.`;
    const variationConclusion = `Variation conclusion: ${B} bears the loss and must pay ${S} the price of ${total}.`;
    return {
      prompt: rich(
        `On ${d1}, ${B} agreed to buy ${q} of ${g.name} from ${S} at ${rupees(price)} per ${g.unit}, to be taken from the stock of ${qtyText(stock)} ${g.units} in the godown of ${S}. On ${d2}, ${S} set aside ${q} in a corner of the godown and marked them for ${B}, but did not tell ${B}, and remained free to use them for other customers. On ${d4}, a fire that was nobody's fault destroyed the godown and everything in it.

(a) ${S} demands the price from ${B}. Advise ${B}.
(b) What would your answer be if ${partB}?`,
      ),
      conventions: [SGA],
      hints: ['Start from Section 18: were the goods ascertained when the fire came?', 'Then Section 23: was there an unconditional appropriation with assent? Risk follows the property under Section 26.'],
      working: [{ title: 'Plan the answer', text: 'Provision (Sections 18, 23 and 26) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
      explanation: `Setting the ${g.units} aside without the assent of ${B} was not an appropriation, so the property and the risk stayed with ${S}, who bears the loss and cannot claim the price. On the changed facts: ${variationConclusion.replace(/^Variation conclusion: /, '')}`,
      steps: [
        {
          text: 'Provision: under Section 18, no property passes in unascertained goods unless and until they are ascertained. Under Section 23(1), the property in unascertained goods sold by description passes when goods of that description, in a deliverable state, are unconditionally appropriated to the contract by one party with the assent, express or implied, of the other. Under Section 26, unless otherwise agreed, the risk passes with the property.',
          marks: 2,
        },
        {
          text: `Facts applied: the contract of ${d1} was for ${q} out of a larger stock, so the goods were unascertained. Marking ${q} on ${d2} without telling ${B}, while ${S} stayed free to use them elsewhere, was not an unconditional appropriation with the assent of ${B}, so the property and the risk were still with ${S} when the fire came on ${d4}.`,
          marks: 2,
        },
        { text: `Conclusion: ${S} bears the loss and cannot recover the price from ${B}.`, marks: 1 },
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
    const later = datesIn(t.slice(at));
    const qty = numberOf(/agreed to buy ([\d,]+) /.exec(t)?.[1]);
    const [price] = rupeesIn(t);
    if (base.length !== 3 || !increasing(base) || later.length === 0 || price === undefined) return false;
    const fire = base[2] ?? 0;
    const assent = /replied on .+ accepting them/.test(t);
    const carrier = /without reserving the right of disposal/.test(t);
    if (assent === carrier) return false;
    // In (b) the goods must have passed before the fire (for the carrier, the fire date is repeated last).
    const passedOn = assent ? later[1] : later[0];
    if (passedOn === undefined || !(passedOn < fire && (base[1] ?? 0) <= passedOn)) return false;
    return (
      housePattern(q) &&
      /^Provision: under Section 18/.test(q.steps[0]?.text ?? '') &&
      /^Conclusion: .+ bears the loss and cannot recover the price/.test(q.steps[2]?.text ?? '') &&
      (q.steps[4]?.text ?? '').endsWith(`must pay ${/ from (.+?) at ₹/.exec(t)?.[1] ?? '?'} the price of ${rupees(qty * price)}.`)
    );
  },
};

// ---------------------------------------------------------------- c3: goods on approval or sale or return

export const APPROVAL = {
  act: 'When the buyer did an act adopting the transaction',
  expiry: 'When the time for return, fixed or reasonable, ran out',
  notice: 'When the buyer told the seller of approval',
  delivery: 'When the goods were delivered to the buyer',
  none: 'It has not passed; the goods still belong to the seller',
} as const;

type ApprovalKey = keyof typeof APPROVAL;

interface ApprovalCase {
  id: 'pledge' | 'resold' | 'kept' | 'reasonable' | 'rejected' | 'approved';
  text: string;
  correct: ApprovalKey;
  errors: CommonError<string>[];
}

const ON_APPROVAL = '%S% delivered a %G% to %B% on approval, to be returned within 10 days if not wanted.';
const NOT_SALE = err<string>(APPROVAL.delivery, 'Treated delivery on approval as a sale.', 'Goods on approval or on sale or return remain the property of the seller until the buyer approves, adopts the transaction or keeps them too long (Section 24).');

export const APPROVAL_CASES: readonly ApprovalCase[] = [
  {
    id: 'pledge',
    text: '%S% delivered a %G% to %B% on sale or return, to be returned within 15 days if not wanted. Within those 15 days, %B% pledged the %G% with %C% as security for a loan, without telling %S%.',
    correct: 'act',
    errors: [
      err(APPROVAL.none, 'Looked for approval in words.', 'Under Section 24(a) the property passes when the buyer signifies approval or does any other act adopting the transaction; pledging the goods is such an act.', true),
      err(APPROVAL.expiry, 'Waited for the return period to run out.', 'An act adopting the transaction passes the property at once, before the period ends.'),
      NOT_SALE,
    ],
  },
  {
    id: 'resold',
    text: `${ON_APPROVAL} On the fourth day, %B% sold the %G% to %C%, without telling %S%.`,
    correct: 'act',
    errors: [
      err(APPROVAL.none, 'Looked for approval in words.', 'Under Section 24(a) the property passes when the buyer signifies approval or does any other act adopting the transaction; selling the goods is such an act.', true),
      err(APPROVAL.expiry, 'Waited for the return period to run out.', 'An act adopting the transaction passes the property at once, before the period ends.'),
      NOT_SALE,
    ],
  },
  {
    id: 'kept',
    text: `${ON_APPROVAL} %B% neither approved nor returned the %G%, and gave no notice of rejection within those 10 days.`,
    correct: 'expiry',
    errors: [
      err(APPROVAL.none, 'Thought silence means no sale.', 'Under Section 24(b) a buyer who keeps the goods beyond the time fixed without giving notice of rejection is treated as having bought them.', true),
      NOT_SALE,
      err(APPROVAL.notice, 'Assumed an approval that was never given.', 'The buyer said nothing; the property passed only when the time for return ran out.'),
    ],
  },
  {
    id: 'reasonable',
    text: '%S% delivered a %G% to %B% on approval, with no time fixed for return. %B% neither approved nor rejected the %G%, and was still keeping it five months later, well beyond a reasonable time.',
    correct: 'expiry',
    errors: [
      err(APPROVAL.none, 'Thought that without a fixed time the goods can be kept indefinitely.', 'Under Section 24(b), where no time is fixed, the property passes on the expiry of a reasonable time if the buyer keeps the goods without giving notice of rejection.', true),
      NOT_SALE,
      err(APPROVAL.notice, 'Assumed an approval that was never given.', 'The buyer said nothing; the property passed only when a reasonable time ran out.'),
    ],
  },
  {
    id: 'rejected',
    text: `${ON_APPROVAL} On the eighth day, %B% told %S% in writing that %B% did not want the %G% and asked %S% to collect it.`,
    correct: 'none',
    errors: [
      err(APPROVAL.expiry, 'Thought keeping the goods after the period passes the property, despite the rejection.', 'Notice of rejection given within the time fixed stops the property passing under Section 24(b).', true),
      NOT_SALE,
      err(APPROVAL.act, 'Treated asking the seller to collect as adopting the transaction.', 'Asking the seller to take the goods back is a rejection, the opposite of adopting the transaction.'),
    ],
  },
  {
    id: 'approved',
    text: `${ON_APPROVAL} On the third day, %B% told %S% by telephone that %B% would keep the %G%.`,
    correct: 'notice',
    errors: [
      { ...NOT_SALE, key: true },
      err(APPROVAL.expiry, 'Waited for the return period to run out.', 'Approval signified to the seller passes the property at once under Section 24(a).'),
      err(APPROVAL.none, 'Thought the property waits for payment.', 'Under Section 24(a) approval signified to the seller passes the property; payment is not needed for that.'),
    ],
  },
];

export const APPROVAL_GOODS = ['gold bracelet', 'silk carpet', 'crystal dinner set', 'camera with two lenses', 'sandalwood carving'] as const;

const APPROVAL_ASK = / When, if at all, did the property in the .+ pass to .+\?$/;

export function approvalSlots(rng: { pick<T>(xs: readonly T[]): T; shuffle<T>(xs: readonly T[]): T[] }): Slots {
  const [B = '', C = ''] = rng.shuffle(PEOPLE).slice(0, 2);
  return { S: rng.pick(FIRMS), B, C, G: rng.pick(APPROVAL_GOODS) };
}

export const mcqApprovalTemplate: Template<McqQuestion> = {
  ...meta('L13.mcq-approval', 'c3', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const c = rng.pick(APPROVAL_CASES);
    const slots = approvalSlots(rng);
    return mcqBody(rng, {
      prompt: rich(`${fill(c.text, slots)} When, if at all, did the property in the ${slots.G} pass to ${slots.B}?`),
      conventions: [SGA],
      hints: ['Section 24: approval or an act adopting the transaction, or keeping the goods too long without rejecting them.'],
      working: [{ title: 'Apply Section 24', text: `${APPROVAL[c.correct]}.` }],
      explanation:
        c.correct === 'none'
          ? 'The buyer rejected the goods within the time fixed, so the property never passed and the goods remain the seller’s.'
          : c.correct === 'expiry'
            ? 'A buyer who keeps goods on approval beyond the time for return without rejecting them is treated as having bought them.'
            : c.correct === 'act'
              ? 'By dealing with the goods as owner, the buyer adopted the transaction, and the property passed at that moment.'
              : 'Approval signified to the seller passes the property at once.',
      correct: APPROVAL[c.correct],
      errors: c.errors,
    });
  },
  verify(q) {
    const scenario = q.prompt.text.replace(APPROVAL_ASK, '');
    const c = APPROVAL_CASES.find((x) => fills(x.text, scenario));
    return c !== undefined && APPROVAL_ASK.test(q.prompt.text) && mcqOk(q, APPROVAL[c.correct]);
  },
};

export const APPROVAL_PAIRS: readonly TfPair[] = [
  {
    truth: 'If %B%, holding goods of %A% on sale or return, sells them to a customer, the property passes to %B% at that point.',
    lie: 'If %B%, holding goods of %A% on sale or return, sells them to a customer, the property stays with %A% until %B% tells %A% of approval.',
    rule: 'Under Section 24(a), the property in goods on approval or sale or return passes when the buyer signifies approval or does any other act adopting the transaction, such as reselling the goods.',
    slip: 'Looked for approval in words.',
    slipWhy: 'Dealing with the goods as owner is an act adopting the transaction.',
  },
  {
    truth: 'If %B% keeps goods sent by %A% on approval beyond the time fixed for their return, without giving notice of rejection, the property passes to %B% when that time expires.',
    lie: 'If %B% keeps goods sent by %A% on approval beyond the time fixed for their return, without giving notice of rejection, the property stays with %A% because %B% never approved them.',
    rule: 'Under Section 24(b), a buyer who retains goods on approval without giving notice of rejection becomes the owner on the expiry of the time fixed for their return.',
    slip: 'Thought silence means no sale.',
    slipWhy: 'Keeping the goods beyond the time fixed is treated as approval.',
  },
  {
    truth: 'Where no time is fixed for returning goods that %A% sent to %B% on approval, the property passes to %B% on the expiry of a reasonable time if %B% keeps them without giving notice of rejection.',
    lie: 'Where no time is fixed for returning goods that %A% sent to %B% on approval, %B% may keep them as long as %B% likes without the property ever passing.',
    rule: 'Under Section 24(b), where no time is fixed, the property passes on the expiry of a reasonable time, which is a question of fact.',
    slip: 'Thought goods on approval can be kept indefinitely.',
    slipWhy: 'The Act fills the gap with a reasonable time.',
  },
  {
    truth: 'Until %B% approves, adopts the transaction or keeps them too long, goods delivered by %A% on approval remain the property of %A%.',
    lie: 'Goods delivered by %A% to %B% on approval become the property of %B% as soon as they are delivered.',
    rule: 'Under Section 24, goods delivered on approval or on sale or return pass to the buyer only on approval, adoption of the transaction or retention beyond the time for return.',
    slip: 'Treated delivery on approval as a sale.',
    slipWhy: 'Delivery on approval is only an offer to sell; the buyer decides later.',
  },
];

export const tfApprovalTemplate = tfTemplate({
  id: 'L13.tf-approval',
  conceptId: 'c3',
  difficulty: 'easy',
  pairs: APPROVAL_PAIRS,
  slots: firmSlots,
  hints: ['Section 24 gives three ways for the property to pass: approval, an act adopting the transaction, or keeping the goods too long.'],
});

export const propertyTemplates: Template[] = [
  mcqPropertyRuleTemplate,
  mcqPropertyDateTemplate,
  tfPropertyRulesTemplate,
  mcqAppropriationTemplate,
  tfAppropriationTemplate,
  longAppropriationCaseTemplate,
  mcqApprovalTemplate,
  tfApprovalTemplate,
] as Template[];
