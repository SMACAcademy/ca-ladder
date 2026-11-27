/**
 * L12 templates on stipulations, conditions and warranties (c1: Sections 11 and 12) and on when a
 * condition is treated as a warranty (c2: Section 13), with the remedy each breach gives. Every
 * scenario carries a marker phrase, and the judges re-classify the printed facts by those phrases.
 */
import type { CommonError, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ACT,
  SILENT,
  byRules,
  caseMcqTemplate,
  caseSteps,
  err,
  longTemplate,
  mcqItem,
  mcqOk,
  pickCast,
  pickGoods,
  priceOf,
  rupees,
  setMeta,
  tf,
  tfItem,
  tfTemplate,
  type Body,
  type Cast,
  type Goods,
  type McqCase,
  type TfItem,
} from './L12.shared';

const EXTRAS = ['dust cover', 'user manual in Marathi', 'branded tool bag', 'wall-mounting bracket'] as const;

/** The facts of an essential stipulation: the goods must serve the purpose the buyer names. */
const essential = (c: Cast, goods: Goods, price: number) =>
  `${c.b} agrees to buy ${goods.a} from ${c.firm} for ${rupees(price)}. The contract states that the ${goods.the} must be able ${goods.purpose}, which is the whole reason ${c.b} is buying it.`;

/** The facts of a collateral stipulation: a free extra item. */
const collateral = (c: Cast, goods: Goods, price: number, extra: string) =>
  `${c.b} agrees to buy ${goods.a} from ${c.firm} for ${rupees(price)}. The contract also states that ${c.firm} will supply a free ${extra} with it.`;

// ---------------------------------------------------------------- mcq: condition or warranty (c1)

const ASK_CLASS = 'How is this stipulation classified?';

const classifyCases = [
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${essential(c, goods, priceOf(rng, goods))} ${ASK_CLASS}`,
      correct: 'A condition: it is essential to the main purpose of the contract.',
      errors: [
        err('A warranty: it is collateral to the main purpose of the contract.', 'Took an essential term as a side term.', `${c.b} buys the ${goods.the} only for this use, so the stipulation goes to the main purpose of the contract (Section 12(2)).`, true),
        err('A warranty: the contract does not call it a condition.', 'Went by the label instead of the substance.', 'Whether a stipulation is a condition depends on the construction of the contract, not on the word used (Section 12(4)).'),
        err('Neither: it is only a statement of what the buyer hopes for.', 'Treated a term of the contract as a mere hope.', 'The contract states it as a term, so it is a stipulation of the contract.'),
      ],
      working: `Section 12(2): a condition is a stipulation essential to the main purpose of the contract. The ${goods.the} is useless to ${c.b} without this capacity.`,
      explanation: 'A term on which the whole purpose of the purchase depends is a condition; its breach allows the buyer to treat the contract as repudiated.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    const extra = rng.pick(EXTRAS);
    return {
      text: `${collateral(c, goods, priceOf(rng, goods), extra)} How is the promise of the free ${extra} classified?`,
      correct: 'A warranty: it is collateral to the main purpose of the contract.',
      errors: [
        err('A condition: every stipulation written into a contract of sale is a condition.', 'Treated every term as essential.', `The ${extra} is a side item; the main purpose is the ${goods.the} itself (Section 12(3)).`, true),
        err('A condition: the buyer would not have bought without it.', 'Assumed a free extra is what the buyer really bought.', `Nothing in the facts makes the ${extra} essential; ${c.b} buys the ${goods.the} for its own use.`),
        err('Neither: a free item cannot be a term of a contract of sale.', 'Thought a free extra lies outside the contract.', 'It is a term of the contract, collateral to its main purpose, so it is a warranty.'),
      ],
      working: `Section 12(3): a warranty is a stipulation collateral to the main purpose of the contract. The free ${extra} does not go to the root of the purchase.`,
      explanation: 'A side promise that does not go to the root of the contract is a warranty; its breach gives a claim for damages only.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.b} agrees to buy ${goods.a} from ${c.firm} for ${rupees(priceOf(rng, goods))}. The contract calls it a "warranty" that the ${goods.the} will be able ${goods.purpose}, and both parties know that ${c.b} is buying it only for that use. ${ASK_CLASS}`,
      correct: 'A condition: the parties’ label does not decide, and the term is essential to the main purpose.',
      errors: [
        err('A warranty: the parties themselves called it a warranty.', 'Went by the label the parties used.', 'Section 12(4): a stipulation may be a condition though called a warranty in the contract.', true),
        err('A warranty: a term about the working of the goods is always a warranty.', 'Thought terms about performance are always side terms.', `Here the performance is the very purpose of the purchase, so it is essential.`),
        err('Neither: a term the parties mislabelled has no effect.', 'Thought a wrong label destroys the term.', 'The term stands; the court looks at its substance to decide what it is.'),
      ],
      working: 'Section 12(4): whether a stipulation is a condition or a warranty depends on the construction of the contract; a stipulation may be a condition though called a warranty.',
      explanation: 'The substance of the term, not its label, decides. A term going to the main purpose is a condition.',
    };
  },
];

const judgeClass = byRules<RegExp>([
  [/calls it a "warranty"/, /^A condition: the parties’ label does not decide/],
  [/will supply a free /, /^A warranty: it is collateral/],
  [/which is the whole reason/, /^A condition: it is essential/],
]);

export const mcqConditionOrWarrantyTemplate = caseMcqTemplate({
  id: 'L12.mcq-condition-or-warranty',
  conceptId: 'c1',
  difficulty: 'easy',
  cases: classifyCases,
  hints: ['Ask whether the term goes to the main purpose of the contract or sits beside it.', 'The name the parties give a term does not decide what it is.'],
  judge: judgeClass,
});

// ---------------------------------------------------------------- tf: conditions and warranties (c1)

const tfClassTruths = [
  (c: Cast): TfItem => tf(`${c.b} and ${c.firm} call one of the terms of their contract of sale a "warranty". That term may still be a condition.`, true, 'Under Section 12(4), whether a stipulation is a condition or a warranty depends on the construction of the contract; a stipulation may be a condition though called a warranty.', 'Went by the label the parties used.', 'The substance of the term decides, not its name.'),
  (c: Cast): TfItem => tf(`If ${c.firm} breaks a warranty in its contract with ${c.b}, ${c.b} may claim damages but may not reject the goods and treat the contract as repudiated.`, true, 'Under Section 12(3), the breach of a warranty gives rise to a claim for damages but not to a right to reject the goods and treat the contract as repudiated.', 'Thought any breach allows the goods to be rejected.', 'Only the breach of a condition gives a right to treat the contract as repudiated.'),
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} on 30 days’ credit, and the contract says nothing more about payment. The time of payment is not of the essence of this contract.`, true, 'Under Section 11, unless a different intention appears from the terms of the contract, stipulations as to time of payment are not deemed to be of the essence of a contract of sale.', 'Thought every time limit in a contract of sale is essential.', 'The Act presumes that time of payment is not of the essence.'),
  (c: Cast): TfItem => tf(`A stipulation in the contract between ${c.b} and ${c.firm} that is essential to its main purpose is a condition.`, true, 'Under Section 12(2), a condition is a stipulation essential to the main purpose of the contract, the breach of which gives a right to treat the contract as repudiated.', 'Mixed up the definitions of condition and warranty.', 'Essential to the main purpose is the mark of a condition; collateral is the mark of a warranty.'),
];

const tfClassFalsehoods = [
  (c: Cast): TfItem => tf(`If ${c.firm} breaks a warranty in its contract with ${c.b}, ${c.b} may reject the goods and treat the contract as repudiated.`, false, 'Under Section 12(3), the breach of a warranty gives only a claim for damages, not a right to reject the goods and treat the contract as repudiated.', 'Gave the remedy for a breach of condition to a breach of warranty.', 'Rejection is the remedy for breach of a condition only.'),
  (c: Cast): TfItem => tf(`Whether a term in the contract between ${c.b} and ${c.firm} is a condition or a warranty depends only on the word the contract uses for it.`, false, 'Under Section 12(4), it depends on the construction of the contract as a whole; a stipulation may be a condition though called a warranty.', 'Went by the label the parties used.', 'The court looks at the substance of the term.'),
  (c: Cast): TfItem => tf(`${c.b} buys goods from ${c.firm} on 30 days’ credit, and the contract says nothing more about payment. The time of payment is of the essence of this contract.`, false, 'Under Section 11, unless a different intention appears from the terms of the contract, stipulations as to time of payment are not deemed to be of the essence of a contract of sale.', 'Thought every time limit in a contract of sale is essential.', 'Time of payment is of the essence only if the contract shows that intention.'),
  (c: Cast): TfItem => tf(`A stipulation in the contract between ${c.b} and ${c.firm} that is collateral to its main purpose is a condition.`, false, 'Under Section 12(3), a stipulation collateral to the main purpose of the contract is a warranty; a condition is one essential to that purpose.', 'Mixed up the definitions of condition and warranty.', 'Collateral is the mark of a warranty.'),
];

const judgeTfClass = byRules<boolean>([
  [/call one of the terms .* "warranty"\. That term may still be a condition\./, true],
  [/breaks a warranty .* may claim damages but may not reject/, true],
  [/breaks a warranty .* may reject the goods/, false],
  [/The time of payment is not of the essence/, true],
  [/The time of payment is of the essence/, false],
  [/essential to its main purpose is a condition\./, true],
  [/collateral to its main purpose is a condition\./, false],
  [/depends only on the word/, false],
]);

export const tfConditionWarrantyTemplate = tfTemplate({
  id: 'L12.tf-condition-warranty',
  conceptId: 'c1',
  difficulty: 'easy',
  truths: tfClassTruths,
  falsehoods: tfClassFalsehoods,
  hints: ['Recall the two definitions in Section 12 and the remedy that goes with each.', 'For a time limit, recall the presumption in Section 11.'],
  judge: judgeTfClass,
});

// ---------------------------------------------------------------- mcq: remedy for breach (c1)

const ASK_REMEDY = 'What remedy does the buyer have?';

const remedyCases = [
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${essential(c, goods, priceOf(rng, goods))} On delivery, ${c.b} tests it, finds that it ${goods.failsPurpose}, and at once refuses to take it. ${ASK_REMEDY}`,
      correct: `${c.b} may reject the ${goods.the} and treat the contract as repudiated.`,
      errors: [
        err(`${c.b} may claim damages only and must keep the ${goods.the}.`, 'Gave the remedy for a breach of warranty.', 'The broken term is essential to the main purpose, so it is a condition, and its breach allows rejection (Section 12(2)).', true),
        err(`${c.b} has no remedy, because the ${goods.the} is in working order.`, 'Looked only at whether the goods work at all.', 'The goods must meet the stipulation the contract makes essential, not merely work.'),
        err(`${c.b} may only ask ${c.firm} to repair the ${goods.the}, without rejecting it or claiming damages.`, 'Invented a repair-only remedy.', 'The Act gives the buyer the right to treat the contract as repudiated; repair is for the parties to agree.'),
      ],
      working: `The stipulation is essential to the main purpose, so it is a condition (Section 12(2)). ${c.b} rejected the goods at once and has not accepted them, so the right to repudiate is intact.`,
      explanation: 'Breach of a condition gives the buyer the right to reject the goods and treat the contract as repudiated.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    const extra = rng.pick(EXTRAS);
    return {
      text: `${collateral(c, goods, priceOf(rng, goods), extra)} The ${goods.the} is delivered and works exactly as agreed, but ${c.firm} fails to supply the free ${extra}. ${ASK_REMEDY}`,
      correct: `${c.b} may claim damages but may not reject the ${goods.the}.`,
      errors: [
        err(`${c.b} may reject the ${goods.the} and treat the contract as repudiated.`, 'Gave the remedy for a breach of condition.', `The free ${extra} is collateral to the main purpose, so the term is a warranty (Section 12(3)).`, true),
        err(`${c.b} has no remedy, because the ${extra} was free.`, 'Thought a free item cannot be enforced.', 'The promise of the free item is a term of the contract; its breach gives a claim for damages.'),
        err(`${c.b} has no remedy, because receiving the main goods waives every other term.`, 'Thought taking delivery waives side terms.', 'Taking the goods does not waive a warranty; damages remain available.'),
      ],
      working: `The free ${extra} is a stipulation collateral to the main purpose, so it is a warranty. Section 12(3): its breach gives a claim for damages, not a right to reject.`,
      explanation: 'Breach of a warranty gives a claim for damages only.',
    };
  },
];

const judgeRemedy = byRules<RegExp>([
  [/at once refuses to take it/, /may reject the .+ and treat the contract as repudiated\.$/],
  [/fails to supply the free/, /may claim damages but may not reject/],
]);

export const mcqRemedyForBreachTemplate = caseMcqTemplate({
  id: 'L12.mcq-remedy-for-breach',
  conceptId: 'c1',
  difficulty: 'medium',
  cases: remedyCases,
  hints: ['Decide first whether the broken term is a condition or a warranty.', 'Then recall the remedy Section 12 gives for that kind of breach.'],
  judge: judgeRemedy,
});

// ---------------------------------------------------------------- mcq: stipulations as to time (c1)

const DAYS = [5, 8, 10, 12, 15] as const;

const timeCases = [
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    const late = rng.pick(DAYS);
    return {
      text: `${c.firm} agrees to sell ${goods.a} to ${c.b} for ${rupees(priceOf(rng, goods))}. The contract states that the price is payable on 1 March and that the goods will be delivered on payment. By ${1 + late} March ${c.b} has still not paid. Can ${c.firm} treat the contract as repudiated because of the delay in payment alone?`,
      correct: 'No: unless a different intention appears from the contract, time of payment is not of the essence.',
      errors: [
        err('Yes: every time limit in a contract of sale is of the essence.', 'Treated every time limit as essential.', 'Section 11 presumes that time of payment is not of the essence unless the contract shows otherwise.', true),
        err('Yes: late payment is a breach of condition by the buyer.', 'Treated the payment date as a condition.', 'Nothing in the contract makes the payment date essential.'),
        err(`Yes: a delay of ${late} days entitles the seller to treat the contract as at an end.`, 'Thought a long enough delay always allows cancellation.', 'The length of the delay does not make time of payment essential.'),
      ],
      working: 'Section 11: unless a different intention appears from the terms of the contract, stipulations as to time of payment are not deemed to be of the essence of a contract of sale.',
      explanation: `The contract does not make the payment date essential, so the late payment does not allow ${c.firm} to treat the contract as repudiated.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    const late = rng.pick(DAYS);
    return {
      text: `${c.firm} agrees to sell ${goods.a} to ${c.b} for ${rupees(priceOf(rng, goods))}. The contract states: "The price is payable on 1 March, the goods will be delivered on payment, and time of payment is of the essence of this contract." By ${1 + late} March ${c.b} has still not paid. Can ${c.firm} treat the contract as repudiated because of the delay in payment alone?`,
      correct: 'Yes: the contract shows an intention that time of payment is of the essence.',
      errors: [
        err('No: time of payment is never of the essence in a contract of sale.', 'Read the presumption in Section 11 as an absolute rule.', 'The presumption gives way when a different intention appears from the terms of the contract, as it does here.', true),
        err('No: the seller can only sue for the price with interest.', 'Ignored the term the parties agreed.', 'The parties made time of payment essential, so its breach allows the contract to be treated as repudiated.'),
        err(`No: a delay of only ${late} days in payment is too short to matter.`, 'Thought a short delay cannot be a breach of an essential term.', 'Once time is of the essence, any delay is a breach of that term.'),
      ],
      working: 'Section 11: time of payment is not of the essence unless a different intention appears from the terms of the contract. Here the contract states that intention expressly.',
      explanation: 'The parties made time of payment of the essence, so the late payment allows the seller to treat the contract as repudiated.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    const late = rng.pick(DAYS);
    return {
      text: `${c.b} orders ${goods.a} from ${c.firm} for ${rupees(priceOf(rng, goods))} for a season that opens on 1 October. The contract states: "Delivery by 25 September; time of delivery is of the essence." ${c.firm} delivers ${late} days late and ${c.b} refuses to take the goods. May ${c.b} reject them?`,
      correct: 'Yes: the contract makes time of delivery of the essence, so the late delivery is a breach of condition.',
      errors: [
        err('No: stipulations as to time are never of the essence in a sale of goods.', 'Extended the presumption about time of payment to every stipulation as to time.', 'Section 11 presumes only time of payment to be non-essential; any other stipulation as to time depends on the terms of the contract.', true),
        err('No: the buyer can only claim damages for the delay.', 'Treated the delivery date as a warranty.', 'The contract makes time of delivery essential, so it is a condition.'),
        err(`No: a delay of ${late} days is too short to justify rejection.`, 'Thought a short delay cannot be a breach of condition.', 'Once time is of the essence, any delay is a breach of that condition.'),
      ],
      working: 'Section 11: whether a stipulation as to time other than time of payment is of the essence depends on the terms of the contract. Here the contract makes the delivery date essential.',
      explanation: 'An essential delivery date is a condition; delivering late allows the buyer to reject the goods.',
    };
  },
];

const judgeTime = byRules<RegExp>([
  [/time of delivery is of the essence/, /^Yes: the contract makes time of delivery of the essence/],
  [/time of payment is of the essence of this contract/, /^Yes: the contract shows an intention/],
  [/the price is payable on 1 March and that the goods/, /^No: unless a different intention appears/],
]);

export const mcqTimeStipulationTemplate = caseMcqTemplate({
  id: 'L12.mcq-time-stipulation',
  conceptId: 'c1',
  difficulty: 'medium',
  cases: timeCases,
  conventions: [SILENT],
  hints: ['Is the stipulation about the time of payment or some other time?', 'Then ask whether the contract shows that time is of the essence.'],
  judge: judgeTime,
});

// ---------------------------------------------------------------- facts for c2 (condition treated as warranty)

type C2Case = 'rejected' | 'accepted' | 'elected';
const MONTHS_USED = ['three', 'four', 'five', 'six'] as const;

interface C2Facts {
  facts: string;
  goods: Goods;
  months: string;
}

function c2Facts(k: C2Case, c: Cast, rng: Rng): C2Facts {
  const goods = pickGoods(rng);
  const months = rng.pick(MONTHS_USED);
  const head = `${essential(c, goods, priceOf(rng, goods))} The goods are delivered in one lot and paid for in full.`;
  switch (k) {
    case 'rejected':
      return { goods, months, facts: `${head} On delivery, ${c.b} tests the ${goods.the}, finds that it ${goods.failsPurpose}, and returns it to ${c.firm} the same day.` };
    case 'accepted':
      return { goods, months, facts: `${head} ${c.b} keeps the ${goods.the} and uses it in the business for ${months} months without complaint, and only then complains that it ${goods.failsPurpose}. ${c.b} now wants to return it.` };
    case 'elected':
      return { goods, months, facts: `${head} On delivery, ${c.b} finds that it ${goods.failsPurpose}, and writes to ${c.firm}: "I will keep the ${goods.the}; please pay me compensation for the shortfall." A week later ${c.b} changes course and wants to return it.` };
  }
}

const classifyC2 = byRules<C2Case>([
  [/returns it to .+ the same day/, 'rejected'],
  [/uses it in the business for \w+ months without complaint/, 'accepted'],
  [/please pay me compensation for the shortfall/, 'elected'],
]);

// ---------------------------------------------------------------- mcq: when a condition becomes a warranty (c2)

const ASK_REJECT = 'Can the buyer reject the goods?';

const c2McqCases = [
  (c: Cast, rng: Rng): McqCase => {
    const f = c2Facts('rejected', c, rng);
    return {
      text: `${f.facts} ${ASK_REJECT}`,
      correct: `Yes: ${c.b} has neither waived the condition nor accepted the goods, so ${c.b} may reject them.`,
      errors: [
        err('No: once goods are delivered, a breach of condition can be treated only as a breach of warranty.', 'Thought delivery alone turns a condition into a warranty.', 'Section 13(2) applies only once the buyer has accepted the goods; returning them the same day is not acceptance.', true),
        err(`No: ${c.b} must first allow ${c.firm} a chance to replace the ${f.goods.the}.`, 'Invented a duty to allow replacement.', 'The Act gives no such duty; the breach of condition allows rejection at once.'),
        err(`No: ${c.b} paid in full, so ${c.b} can only claim the difference in value.`, 'Thought payment of the price ends the right to reject.', 'Paying the price is not acceptance of goods that fail the condition.'),
      ],
      working: 'Section 12(2): breach of a condition allows the buyer to treat the contract as repudiated. Section 13 limits this only where the buyer waives the condition, elects to treat it as a warranty, or has accepted the goods under a contract that is not severable. None of these happened.',
      explanation: `${c.b} rejected the goods at once, so the breach of condition keeps its full effect.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const f = c2Facts('accepted', c, rng);
    return {
      text: `${f.facts} ${ASK_REJECT}`,
      correct: `No: the contract is not severable and ${c.b} has accepted the goods, so the breach can be treated only as a breach of warranty.`,
      errors: [
        err('Yes: a breach of condition always allows the buyer to reject the goods.', 'Ignored Section 13(2).', `Once the buyer has accepted the goods under a contract that is not severable, the breach of condition can be treated only as a breach of warranty.`, true),
        err(`Yes: the right to reject lasts as long as the shortfall continues.`, 'Thought the right to reject lasts while the defect lasts.', `${c.b} kept and used the goods for ${f.months} months, which is acceptance; the right to reject is lost.`),
        err('Yes: the contract made the stipulation essential, so it stays a condition for all purposes.', 'Thought an essential term can never be treated as a warranty.', 'Section 13(2) changes the remedy, though the term itself is a condition.'),
      ],
      working: `Section 13(2): where a contract of sale is not severable and the buyer has accepted the goods, the breach of a condition can be treated only as a breach of warranty, unless the contract provides otherwise. ${c.b} used the goods for ${f.months} months.`,
      explanation: `${c.b} can no longer reject the goods but may claim damages.`,
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const f = c2Facts('elected', c, rng);
    return {
      text: `${f.facts} ${ASK_REJECT}`,
      correct: `No: ${c.b} elected to treat the breach of condition as a breach of warranty, so ${c.b} is left with damages.`,
      errors: [
        err('Yes: a breach of condition always allows the buyer to reject the goods.', 'Ignored Section 13(1).', 'The buyer may elect to treat a breach of condition as a breach of warranty, and having done so cannot fall back on rejection.', true),
        err(`Yes: ${c.b} changed course within a week, which is a reasonable time.`, 'Thought an election can be withdrawn within a reasonable time.', 'The letter keeping the goods and asking for compensation was the election.'),
        err(`Yes: the election binds only after ${c.firm} pays the compensation.`, 'Thought the election waits for the seller’s payment.', 'The election is the buyer’s own choice, made when the buyer kept the goods and asked for compensation.'),
      ],
      working: 'Section 13(1): where a contract is subject to a condition to be fulfilled by the seller, the buyer may waive the condition or elect to treat its breach as a breach of warranty and not as a ground for treating the contract as repudiated.',
      explanation: `${c.b} chose to keep the goods and claim compensation, so ${c.b} may claim damages but cannot now reject.`,
    };
  },
];

const judgeC2 = (prompt: string): RegExp | undefined => {
  const k = classifyC2(prompt);
  return k === undefined ? undefined : k === 'rejected' ? /^Yes: \S+ has neither waived/ : k === 'accepted' ? /^No: the contract is not severable/ : /^No: \S+ elected to treat/;
};

export const mcqConditionAsWarrantyTemplate = caseMcqTemplate({
  id: 'L12.mcq-condition-as-warranty',
  conceptId: 'c2',
  difficulty: 'medium',
  cases: c2McqCases,
  hints: ['The broken term is a condition. Ask whether anything has happened since that limits the buyer to damages.', 'Look for a waiver, an election or an acceptance of the goods.'],
  judge: judgeC2,
});

// ---------------------------------------------------------------- tf: when a condition becomes a warranty (c2)

const tfC2Truths = [
  (c: Cast): TfItem => tf(`Where ${c.firm} breaks a condition it was to fulfil, ${c.b} may waive the condition or elect to treat the breach as a breach of warranty.`, true, 'Section 13(1) allows the buyer to waive a condition to be fulfilled by the seller, or to elect to treat its breach as a breach of warranty and not as a ground for treating the contract as repudiated.', 'Thought a breach of condition must always end the contract.', 'The buyer may choose to keep the goods and claim damages.'),
  (c: Cast): TfItem => tf(`${c.b} has accepted the whole of the goods delivered by ${c.firm} under a contract that is not severable, and the contract says nothing on the point. ${c.b} can treat a breach of condition by ${c.firm} only as a breach of warranty.`, true, 'Under Section 13(2), once the buyer has accepted the goods under a contract that is not severable, the breach of a condition can be treated only as a breach of warranty, unless the contract provides otherwise.', 'Thought a breach of condition always allows rejection.', 'Acceptance of the goods limits the buyer to damages.'),
  (c: Cast): TfItem => tf(`If ${c.b} elects to treat a breach of condition by ${c.firm} as a breach of warranty, ${c.b} may still claim damages.`, true, 'Treating the breach as a breach of warranty gives the remedy for a breach of warranty, which is a claim for damages (Sections 12(3) and 13(1)).', 'Thought the election gives up every remedy.', 'Only the right to reject is given up.'),
];

const tfC2Falsehoods = [
  (c: Cast): TfItem => tf(`${c.b} has accepted the whole of the goods delivered by ${c.firm} under a contract that is not severable, and the contract says nothing on the point. ${c.b} may still reject the goods for a breach of condition.`, false, 'Under Section 13(2), once the buyer has accepted the goods under a contract that is not severable, the breach of a condition can be treated only as a breach of warranty, unless the contract provides otherwise.', 'Thought a breach of condition always allows rejection.', 'Acceptance of the goods limits the buyer to damages.'),
  (c: Cast): TfItem => tf(`If ${c.b} elects to treat a breach of condition by ${c.firm} as a breach of warranty, ${c.b} loses every remedy.`, false, 'Treating the breach as a breach of warranty leaves the buyer the remedy for a breach of warranty, a claim for damages (Sections 12(3) and 13(1)).', 'Thought the election gives up every remedy.', 'Only the right to reject is given up.'),
  (c: Cast): TfItem => tf(`${c.b} cannot waive a condition that ${c.firm} was to fulfil under their contract of sale.`, false, 'Section 13(1) expressly allows the buyer to waive a condition to be fulfilled by the seller.', 'Thought conditions cannot be waived.', 'A condition exists for the buyer’s benefit, and the buyer may give it up.'),
];

const judgeTfC2 = byRules<boolean>([
  [/may waive the condition or elect/, true],
  [/can treat a breach of condition by .+ only as a breach of warranty\./, true],
  [/may still reject the goods for a breach of condition\./, false],
  [/may still claim damages\./, true],
  [/loses every remedy\./, false],
  [/cannot waive a condition/, false],
]);

export const tfConditionAsWarrantyTemplate = tfTemplate({
  id: 'L12.tf-condition-as-warranty',
  conceptId: 'c2',
  difficulty: 'medium',
  truths: tfC2Truths,
  falsehoods: tfC2Falsehoods,
  hints: ['Recall the three ways in Section 13 by which a breach of condition is treated as a breach of warranty.'],
  judge: judgeTfC2,
});

// ---------------------------------------------------------------- set: the remedy case (c2)

const SET_ID = 'L12.set-case-remedy';
const SET_VERSION = 1;
type SetCase = 'rejected' | 'accepted' | 'collateral';
const SET_CASES: SetCase[] = ['rejected', 'accepted', 'collateral'];

interface SetFacts {
  facts: string;
  goods: Goods;
  extra: string;
  months: string;
}

function setFacts(k: SetCase, c: Cast, rng: Rng): SetFacts {
  if (k === 'collateral') {
    const goods = pickGoods(rng);
    const extra = rng.pick(EXTRAS);
    return {
      goods,
      extra,
      months: '',
      facts: `${collateral(c, goods, priceOf(rng, goods), extra)} The ${goods.the} is delivered and works exactly as agreed, but ${c.firm} never supplies the free ${extra}.`,
    };
  }
  const f = c2Facts(k, c, rng);
  return { goods: f.goods, extra: '', months: f.months, facts: f.facts };
}

const classifySet = (text: string): SetCase | undefined => (/never supplies the free/.test(text) ? 'collateral' : (classifyC2(text) as SetCase | undefined));

function setParts(k: SetCase, c: Cast, f: SetFacts): { ask: string; correct: string; errors: CommonError<string>[]; explain: string }[] {
  const kind =
    k === 'collateral'
      ? {
          ask: `Is the stipulation about the free ${f.extra} a condition or a warranty?`,
          correct: 'A warranty: it is collateral to the main purpose of the contract.',
          errors: [
            err('A condition: every stipulation written into a contract of sale is a condition.', 'Treated every term as essential.', 'A side item is collateral to the main purpose (Section 12(3)).', true),
            err('A condition: the buyer relies on the seller to supply it.', 'Confused reliance with essentiality.', 'Reliance does not make a side item essential.'),
            err('Neither: a free item cannot be a term of a contract of sale.', 'Thought a free extra lies outside the contract.', 'It is a term of the contract, collateral to its main purpose.'),
          ],
          explain: `The free ${f.extra} is collateral to the main purpose, so the stipulation is a warranty.`,
        }
      : {
          ask: `Is the stipulation that the ${f.goods.the} must be able to serve ${c.b}’s stated use a condition or a warranty?`,
          correct: 'A condition: it is essential to the main purpose of the contract.',
          errors: [
            err('A warranty: it is collateral to the main purpose of the contract.', 'Took an essential term as a side term.', `${c.b} buys the goods only for this use (Section 12(2)).`, true),
            err('A warranty: the contract does not call it a condition.', 'Went by the label instead of the substance.', 'The construction of the contract decides, not the word used (Section 12(4)).'),
            err('Neither: it is only a statement of what the buyer hopes for.', 'Treated a term of the contract as a mere hope.', 'The contract states it as a term.'),
          ],
          explain: 'The stipulation goes to the main purpose of the contract, so it is a condition.',
        };
  const remedy =
    k === 'rejected'
      ? {
          ask: `What remedy does ${c.b} have now?`,
          correct: `Reject the ${f.goods.the} and treat the contract as repudiated.`,
          errors: [
            err('Claim damages only, keeping the goods.', 'Thought delivery alone limits the buyer to damages.', 'The buyer returned the goods the same day and never accepted them.', true),
            err('No remedy, because the price has been paid.', 'Thought payment ends the buyer’s rights.', 'Paying the price is not acceptance of goods that break a condition.'),
            err(`Only a replacement from ${c.firm}, without any right to reject.`, 'Invented a replacement-only remedy.', 'The Act gives the right to treat the contract as repudiated.'),
          ],
          explain: `${c.b} has not waived the condition or accepted the goods, so the right to reject remains.`,
        }
      : k === 'accepted'
        ? {
            ask: `What remedy does ${c.b} have now?`,
            correct: 'Claim damages only, keeping the goods.',
            errors: [
              err(`Reject the ${f.goods.the} and treat the contract as repudiated.`, 'Ignored Section 13(2).', 'The buyer has accepted the goods under a contract that is not severable, so the breach is treated as a breach of warranty.', true),
              err('No remedy, because the buyer used the goods without complaint.', 'Thought acceptance ends every remedy.', 'Acceptance ends only the right to reject; damages remain.'),
              err(`Only a replacement from ${c.firm}, without any claim for damages.`, 'Invented a replacement-only remedy.', 'The remedy for a breach treated as a warranty is damages.'),
            ],
            explain: 'After acceptance under a contract that is not severable, the breach of condition can be treated only as a breach of warranty: damages, not rejection.',
          }
        : {
            ask: `What remedy does ${c.b} have now?`,
            correct: 'Claim damages only, keeping the goods.',
            errors: [
              err(`Reject the ${f.goods.the} and treat the contract as repudiated.`, 'Gave the remedy for a breach of condition.', 'The broken term is a warranty, whose breach gives only damages (Section 12(3)).', true),
              err(`No remedy, because the ${f.extra} was free.`, 'Thought a free item cannot be enforced.', 'The promise is a term of the contract, and its breach gives damages.'),
              err('No remedy, because receiving the main goods waives every other term.', 'Thought taking delivery waives side terms.', 'Taking delivery does not waive a warranty.'),
            ],
            explain: 'Breach of a warranty gives a claim for damages only.',
          };
  return [kind, remedy];
}

function variationItem(k: SetCase, c: Cast, f: SetFacts, truth: boolean): TfItem {
  switch (k) {
    case 'rejected':
      return truth
        ? tf(`If ${c.b} had kept the ${f.goods.the} and used it for ${f.months} months before complaining of the shortfall, ${c.b} would be left with a claim for damages only.`, true, 'Keeping and using the goods is acceptance; under Section 13(2) the breach of condition could then be treated only as a breach of warranty.', 'Thought the right to reject survives acceptance.', 'Acceptance under a contract that is not severable ends the right to reject.')
        : tf(`If ${c.b} had kept the ${f.goods.the} and used it for ${f.months} months before complaining of the shortfall, ${c.b} could still reject it.`, false, 'Keeping and using the goods is acceptance; under Section 13(2) the breach of condition could then be treated only as a breach of warranty.', 'Thought the right to reject survives acceptance.', 'Acceptance under a contract that is not severable ends the right to reject.');
    case 'accepted':
      return truth
        ? tf(`If ${c.b} had tested the ${f.goods.the} on delivery and returned it the same day, ${c.b} could have rejected it.`, true, 'Without acceptance, waiver or election, the breach of a condition allows the buyer to reject the goods and treat the contract as repudiated (Section 12(2)).', 'Thought delivery alone limits the buyer to damages.', 'Only acceptance, waiver or election does that.')
        : tf(`Even if ${c.b} had tested the ${f.goods.the} on delivery and returned it the same day, ${c.b} would be limited to damages.`, false, 'Without acceptance, waiver or election, the breach of a condition allows the buyer to reject the goods and treat the contract as repudiated (Section 12(2)).', 'Thought delivery alone limits the buyer to damages.', 'Only acceptance, waiver or election does that.');
    case 'collateral':
      return truth
        ? tf(`If the contract had shown that the ${f.extra} was essential to the main purpose of the purchase, the stipulation would have been a condition.`, true, 'A stipulation essential to the main purpose of the contract is a condition, whatever its size (Section 12(2)).', 'Thought a small item can never be a condition.', 'Essentiality to the main purpose decides.')
        : tf(`If ${c.firm} had supplied the ${f.extra} a month late instead of never, ${c.b} could have rejected the ${f.goods.the}.`, false, 'The stipulation is still a warranty; its breach, late or total, gives only damages (Section 12(3)).', 'Thought a late supply turns a warranty into a condition.', 'The nature of the term does not change with the kind of breach.');
  }
}

const SET_RE: Record<SetCase, [RegExp, RegExp]> = {
  rejected: [/^A condition: it is essential/, /^Reject the .+ and treat the contract as repudiated\.$/],
  accepted: [/^A condition: it is essential/, /^Claim damages only, keeping the goods\.$/],
  collateral: [/^A warranty: it is collateral/, /^Claim damages only, keeping the goods\.$/],
};

const judgeVariation = byRules<boolean>([
  [/would be left with a claim for damages only\./, true],
  [/before complaining of the shortfall, \S+ could still reject it\./, false],
  [/^\(c\) If \S+ had tested the .+ returned it the same day, \S+ could have rejected it\./, true],
  [/Even if .+ would be limited to damages\./, false],
  [/was essential to the main purpose of the purchase/, true],
  [/a month late instead of never/, false],
]);

export const setCaseRemedyTemplate: Template<SetQuestion> = {
  ...setMeta(SET_ID, 'c2', 'complex', 6, SET_VERSION),
  kind: 'set',
  generate(rng, ctx): Body<SetQuestion> {
    const c = pickCast(rng);
    const k = rng.pick(SET_CASES);
    const f = setFacts(k, c, rng);
    const [one, two] = setParts(k, c, f) as [ReturnType<typeof setParts>[number], ReturnType<typeof setParts>[number]];
    const s = (n: number) => ({ setId: SET_ID, version: SET_VERSION, seed: ctx.seed, n, conceptId: 'c2', difficulty: 'complex' as const });
    const v = variationItem(k, c, f, rng.bool());
    const items: (McqQuestion | TfQuestion)[] = [
      mcqItem(rng, s(1), 2, `(a) ${one.ask}`, one.correct, one.errors, one.explain),
      mcqItem(rng, s(2), 2, `(b) ${two.ask}`, two.correct, two.errors, two.explain),
      tfItem(s(3), { ...v, statement: `(c) ${v.statement}` }),
    ];
    return {
      prompt: { text: `Read the facts and answer all three parts.\n\n${f.facts}` },
      conventions: [ACT],
      hints: ['Classify the broken term first: essential to the main purpose, or collateral to it.', 'Then ask whether the buyer has waived the condition, elected to treat it as a warranty, or accepted the goods.'],
      working: [
        { title: 'Part (a)', text: one.explain },
        { title: 'Part (b)', text: two.explain },
        { title: 'Part (c)', text: v.reason },
      ],
      explanation: `${one.explain} ${two.explain}`,
      items,
    };
  },
  verify(q) {
    const k = classifySet(q.prompt.text);
    if (k === undefined || q.items.length !== 3) return false;
    const [a, b, v] = q.items;
    const [reA, reB] = SET_RE[k];
    return (
      a?.kind === 'mcq' &&
      mcqOk(a, reA) &&
      b?.kind === 'mcq' &&
      mcqOk(b, reB) &&
      v?.kind === 'tf' &&
      judgeVariation(v.prompt.text.split('\n\n').at(-1) ?? '') === v.answer &&
      v.errors.every((e) => e.value !== v.answer) &&
      q.items.reduce((sum, item) => sum + item.marks, 0) === q.marks
    );
  },
};

// ---------------------------------------------------------------- long: the remedy case with a variation limb (c2)

type LongCase = 'accepted' | 'labelled' | 'elected';
const LONG_CASES: LongCase[] = ['accepted', 'labelled', 'elected'];

interface CaseAnswer {
  facts: string;
  ask: string;
  provision: string;
  applied: string;
  conclusion: string;
  variation: string;
  variationConclusion: string;
}

function longCase(k: LongCase, c: Cast, rng: Rng): CaseAnswer {
  if (k === 'labelled') {
    const goods = pickGoods(rng);
    const extra = rng.pick(EXTRAS);
    return {
      facts: `${c.b} buys ${goods.a} from ${c.firm} for ${rupees(priceOf(rng, goods))}. The contract calls it a "warranty" that the ${goods.the} will be able ${goods.purpose}, the only use for which ${c.b} is buying it. On delivery, ${c.b} tests it, finds that it ${goods.failsPurpose}, and refuses to take it. ${c.firm} says that a breach of warranty gives only damages.`,
      ask: `Advise ${c.b}. What would be your answer if the only term broken had been the promise of ${c.firm} to supply a free ${extra} with the ${goods.the}?`,
      provision: 'Under Section 12(2), a condition is a stipulation essential to the main purpose of the contract, whose breach gives a right to treat the contract as repudiated; under Section 12(3), a warranty is collateral to that purpose and its breach gives only a claim for damages. Section 12(4): which it is depends on the construction of the contract, and a stipulation may be a condition though called a warranty.',
      applied: `The stipulation about the use is the whole purpose of ${c.b}’s purchase, so it is essential and is a condition, whatever the contract calls it. ${c.b} refused the goods on delivery and has not accepted them.`,
      conclusion: `${c.b} may reject the ${goods.the} and treat the contract as repudiated; the plea of ${c.firm} fails.`,
      variation: `A free ${extra} is collateral to the main purpose of buying the ${goods.the}, so that promise is a warranty under Section 12(3).`,
      variationConclusion: `${c.b} could then claim damages only, and could not reject the ${goods.the}.`,
    };
  }
  const f = c2Facts(k, c, rng);
  if (k === 'accepted') {
    return {
      facts: f.facts,
      ask: `Can ${c.b} return the ${f.goods.the} and recover the price? What would be your answer if ${c.b} had tested it on delivery and returned it the same day?`,
      provision: 'Under Section 12(2), the breach of a condition gives the buyer a right to treat the contract as repudiated. But under Section 13(2), where a contract of sale is not severable and the buyer has accepted the goods, the breach of a condition can be treated only as a breach of warranty, and not as a ground for rejecting the goods, unless the contract provides otherwise.',
      applied: `The stipulation about the use is essential to the main purpose, so it is a condition, and ${c.firm} has broken it. But the goods came in one lot under a contract that is not severable, and ${c.b} kept and used them for ${f.months} months, which is acceptance.`,
      conclusion: `${c.b} cannot reject the ${f.goods.the} or recover the price, but may claim damages for the breach.`,
      variation: `Returning the goods on the day of delivery is not acceptance, and ${c.b} would not have waived the condition or elected to treat it as a warranty, so Section 13 would not apply.`,
      variationConclusion: `${c.b} could then reject the ${f.goods.the}, treat the contract as repudiated and recover the price.`,
    };
  }
  return {
    facts: f.facts,
    ask: `Can ${c.b} now return the ${f.goods.the}? What would be your answer if ${c.b} had simply refused the goods on delivery, without writing that letter?`,
    provision: 'Under Section 12(2), the breach of a condition gives the buyer a right to treat the contract as repudiated. Under Section 13(1), where a contract of sale is subject to a condition to be fulfilled by the seller, the buyer may waive the condition or elect to treat the breach as a breach of warranty and not as a ground for treating the contract as repudiated.',
    applied: `The stipulation about the use is essential, so it is a condition, and ${c.firm} has broken it. By writing that it would keep the ${f.goods.the} and asking for compensation, ${c.b} elected to treat the breach as a breach of warranty.`,
    conclusion: `${c.b} cannot now return the ${f.goods.the}, but may claim damages for the shortfall.`,
    variation: `Refusing the goods at once is neither a waiver nor an election, and there is no acceptance, so the breach of condition would keep its full effect under Section 12(2).`,
    variationConclusion: `${c.b} could then reject the ${f.goods.the} and treat the contract as repudiated.`,
  };
}

const classifyLong = byRules<LongCase>([
  [/calls it a "warranty"/, 'labelled'],
  [/uses it in the business for \w+ months without complaint/, 'accepted'],
  [/please pay me compensation for the shortfall/, 'elected'],
]);

const LONG_RE: Record<LongCase, [RegExp, RegExp, RegExp]> = {
  labelled: [/^Provision: Under Section 12\(2\).*Section 12\(4\)/, /^Conclusion: \S+ may reject the .+ and treat the contract as repudiated/, /^Variation conclusion: \S+ could then claim damages only/],
  accepted: [/^Provision: Under Section 12\(2\).*Section 13\(2\)/, /^Conclusion: \S+ cannot reject the .+ but may claim damages/, /^Variation conclusion: \S+ could then reject/],
  elected: [/^Provision: Under Section 12\(2\).*Section 13\(1\)/, /^Conclusion: \S+ cannot now return the .+ but may claim damages/, /^Variation conclusion: \S+ could then reject/],
};

export const longCaseRemedyTemplate = longTemplate({
  id: 'L12.long-case-remedy',
  conceptId: 'c2',
  difficulty: 'complex',
  marks: 7,
  build: (c, rng) => {
    const k = rng.pick(LONG_CASES);
    const a = longCase(k, c, rng);
    return {
      prompt: `${a.facts}\n\n${a.ask}`,
      hints: ['State the rule on conditions and warranties, with its section, and any rule that limits the buyer to damages.', 'Apply it to the facts, conclude, then do the same for the changed facts.'],
      working: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.',
      explanation: `${a.conclusion} On the changed facts: ${a.variationConclusion}`,
      steps: caseSteps({ provision: a.provision, facts: a.applied, conclusion: a.conclusion, variation: a.variation, variationConclusion: a.variationConclusion }),
    };
  },
  check: (prompt) => {
    const k = classifyLong(prompt);
    if (k === undefined) return undefined;
    const [provision, conclusion, variation] = LONG_RE[k];
    return [provision, /^Facts applied: /, conclusion, /^Variation: /, variation];
  },
});

export const termsTemplates: Template[] = [
  mcqConditionOrWarrantyTemplate,
  tfConditionWarrantyTemplate,
  mcqRemedyForBreachTemplate,
  mcqTimeStipulationTemplate,
  mcqConditionAsWarrantyTemplate,
  tfConditionAsWarrantyTemplate,
  setCaseRemedyTemplate,
  longCaseRemedyTemplate,
] as Template[];
