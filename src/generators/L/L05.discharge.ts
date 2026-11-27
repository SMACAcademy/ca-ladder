/**
 * L05 discharge (c5: the modes of discharge and Section 56), discharge by agreement (c6: Sections 62
 * and 63) and tender (c7: Section 38).
 */
import type { LongQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { FIRMS, ICA, bankMcq, bankTf, dayText, datesIn, err, housePattern, meta, pickDates, pickVars, rupees, rupeesIn, type Body, type McqScenario, type TfEntry } from './L05.shared';

// ---------------------------------------------------------------- c5: modes of discharge

export const MODE = {
  performance: 'By performance',
  agreement: 'By mutual agreement',
  impossible: 'By supervening impossibility',
  time: 'By lapse of time',
  law: 'By operation of law',
  merger: 'By merger of rights',
} as const;

const wrongMode = (m: keyof typeof MODE, why: string, key?: true) => err(MODE[m], `Named the wrong mode: ${MODE[m].toLowerCase()}.`, why, key);

const MODE_SCENARIOS: McqScenario[] = [
  {
    id: 'done',
    text: '{f} delivered the full quantity of goods ordered by {g}, of the right quality and on the agreed date, and {g} paid the full price of {s}.',
    answer: MODE.performance,
    wrong: [wrongMode('agreement', 'Neither party agreed to give anything up; each did all that it had promised.', true), wrongMode('law', 'No rule of law ended the contract.'), wrongMode('time', 'Nothing ran out; the promises were carried out.')],
    rule: 'When each party has done all that it promised, the contract is discharged by performance.',
  },
  {
    id: 'cancel',
    text: 'Before either party had done anything, {f} and {g} agreed to cancel their contract for the supply of {s} worth of timber.',
    answer: MODE.agreement,
    wrong: [wrongMode('performance', 'Nothing has been done under the contract.', true), wrongMode('impossible', 'Nothing has become impossible; the parties simply changed their minds.'), wrongMode('law', 'It is the parties, not a rule of law, who ended the contract.')],
    rule: 'Under Section 62, the parties may agree to rescind their contract, and it then need not be performed.',
  },
  {
    id: 'ban',
    text: '{f} agreed to export 200 tonnes of onions for {g}. After the contract was made, and with no fault of either party, a Government order banned all onion exports for the period of the contract.',
    answer: MODE.impossible,
    wrong: [wrongMode('performance', 'Nothing has been exported, so nothing has been performed.', true), wrongMode('agreement', 'The parties did not agree to end anything.'), wrongMode('time', 'The contract did not fail for any delay in suing.')],
    rule: 'Under Section 56, a contract to do an act that afterwards becomes impossible or, by an event the promisor could not prevent, unlawful, becomes void when that happens.',
  },
  {
    id: 'fire',
    text: '{p} hired a marriage hall from {q} for {s} for a single day. A week before that day, the hall was destroyed by fire, with no fault of either party.',
    answer: MODE.impossible,
    wrong: [wrongMode('performance', 'The hall was never made available, so nothing was performed.', true), wrongMode('agreement', 'The parties made no agreement to end the contract.'), wrongMode('time', 'Nothing here turns on the passing of time.')],
    rule: 'Under Section 56, destruction of the very thing a contract depends on, after the contract is made and without fault, makes the contract void.',
  },
  {
    id: 'limitation',
    text: '{q} lent {s} to {p}, repayable on a fixed date years ago. {q} never sued, and the time allowed by the law of limitation has run out.',
    answer: MODE.time,
    wrong: [wrongMode('performance', 'Nothing has been repaid.', true), wrongMode('impossible', 'Repaying money has not become impossible; the time to sue has simply run out.'), wrongMode('agreement', 'The parties never agreed on anything further.')],
    rule: 'A contract is discharged by lapse of time when the period for suing under the law of limitation has passed: the right can no longer be enforced in court.',
  },
  {
    id: 'insolvent',
    text: '{p} owed {q} {s}. On the insolvency of {p}, the court passed an order discharging {p} from the debts.',
    answer: MODE.law,
    wrong: [wrongMode('agreement', '{q} never agreed to anything; the court’s order did this.', true), wrongMode('performance', 'The debt was not paid.'), wrongMode('impossible', 'Paying money did not become impossible; a court order released the debtor.')],
    rule: 'A contract may be discharged by operation of law, as when an order of the insolvency court discharges the debtor.',
  },
  {
    id: 'merger',
    text: '{p} ran a canteen in a building rented from {q}, and later bought that building from {q} for {s}.',
    answer: MODE.merger,
    wrong: [wrongMode('agreement', 'The parties agreed on a sale, not on cancelling the tenancy; the tenancy ended because tenant and owner became one person.', true), wrongMode('impossible', 'Nothing outside the parties made anything impossible.'), wrongMode('time', 'The tenancy did not end by the running of any period.')],
    rule: 'When a lesser right and a greater right meet in one person, the lesser right merges in the greater: the owner no longer needs a tenancy, and that contract is discharged by merger.',
  },
];

export const MODE_KEY: Record<string, string> = { done: MODE.performance, cancel: MODE.agreement, ban: MODE.impossible, fire: MODE.impossible, limitation: MODE.time, insolvent: MODE.law, merger: MODE.merger };

export const mcqDischargeModeTemplate = bankMcq({
  id: 'L05.mcq-discharge-mode',
  conceptId: 'c5',
  difficulty: 'easy',
  ask: 'How has the contract been discharged?',
  version: 2,
  scenarios: MODE_SCENARIOS,
  key: MODE_KEY,
  hints: ['Ask what ended the obligations: the parties’ own acts, their agreement, an outside event, time, or the law itself.'],
});

const IMPOSSIBLE_TF: TfEntry[] = [
  {
    id: 'initial',
    text: 'An agreement by {p} to do an act impossible in itself is void.',
    answer: true,
    reason: 'Under Section 56, an agreement to do an act impossible in itself is void.',
    mistake: 'Thought such an agreement binds until set aside.',
    why: 'Section 56 makes it void from the start.',
  },
  {
    id: 'later',
    text: 'A contract to do an act that, after the contract is made, becomes impossible through no fault of {p} becomes void when the act becomes impossible.',
    answer: true,
    reason: 'Under Section 56, a contract to do an act which afterwards becomes impossible becomes void when the act becomes impossible.',
    mistake: 'Held the promisor bound despite the later impossibility.',
    why: 'Supervening impossibility discharges the contract.',
  },
  {
    id: 'knew',
    text: '{p} promised {q} something that {p} knew to be impossible, and {q} did not know it. {p} must compensate {q} for any loss from the non-performance.',
    answer: true,
    reason: 'Under Section 56, a promisor who knew, or with reasonable diligence might have known, of the impossibility, which the promisee did not know, must compensate the promisee.',
    mistake: 'Thought the void agreement ends all liability.',
    why: 'Section 56 itself gives compensation in this case.',
  },
  {
    id: 'illness',
    text: '{p}, a singer, fell seriously ill before a recital promised to {q}, and could not sing. The contract is discharged.',
    answer: true,
    reason: 'A contract resting on the personal skill of the promisor becomes impossible under Section 56 when illness or death prevents that person from performing.',
    mistake: 'Held the singer liable though performance had become impossible.',
    why: 'A personal promise cannot be performed by anyone else, so the illness makes it impossible.',
  },
  {
    id: 'cost',
    text: 'A sharp rise in the cost of raw materials makes the contract of {f} to supply {g} impossible, so that the contract becomes void.',
    answer: false,
    reason: 'Section 56 applies to a real impossibility; a contract that has merely become more costly or difficult to perform stays binding.',
    mistake: 'Treated hardship as impossibility.',
    why: 'Performance is still possible; it has only become less profitable.',
  },
  {
    id: 'supplier',
    text: '{f} is discharged from a contract to supply {g} because the usual supplier of {f} failed to send the goods, though the goods can still be bought elsewhere.',
    answer: false,
    reason: 'Section 56 does not excuse a promisor because a third person on whom the promisor relied has failed, so long as the act itself is still possible.',
    mistake: 'Took the failure of a supplier as impossibility.',
    why: 'The goods can still be had, so the act has not become impossible.',
  },
  {
    id: 'own-act',
    text: '{f} sold its only delivery lorries and so could not carry the goods it had promised to carry for {g}. The contract is discharged by impossibility.',
    answer: false,
    reason: 'Section 56 covers an act that becomes impossible, and a promisor cannot rely on an impossibility of the promisor’s own making.',
    mistake: 'Let a party rely on its own act.',
    why: 'The event was not outside the control of {f}.',
  },
  {
    id: 'knew-free',
    text: '{p} promised {q} something that {p} knew to be impossible, and {q} did not know it. As the agreement is void, {q} has no claim of any kind against {p}.',
    answer: false,
    reason: 'Under Section 56, a promisor who knew, or with reasonable diligence might have known, of the impossibility, which the promisee did not know, must compensate the promisee.',
    mistake: 'Thought the void agreement ends all liability.',
    why: 'Section 56 itself gives compensation in this case.',
  },
];

export const IMPOSSIBLE_KEY: Record<string, boolean> = { initial: true, later: true, knew: true, illness: true, cost: false, supplier: false, 'own-act': false, 'knew-free': false };

export const tfImpossibilityTemplate = bankTf({
  id: 'L05.tf-impossibility',
  conceptId: 'c5',
  difficulty: 'medium',
  entries: IMPOSSIBLE_TF,
  key: IMPOSSIBLE_KEY,
  hints: ['Is the act really impossible, or only harder or dearer?', 'Could the promisor have known of it, or did the promisor bring it about?'],
});

// ---------------------------------------------------------------- c5: what is restored afterwards (Sections 64 to 66)

export const RESTORE = {
  refund: '{q} must repay {s} to {p}, because the agreement is discovered to be void',
  keep: '{q} may keep the {s}, because a void agreement creates no obligation',
  deliver: '{q} must arrange another tractor of the same make for {p}',
  advance: '{f} must return the advance to {g}, because the contract has become void',
  keepAdvance: '{f} may keep the advance, because neither party was at fault',
  damages: '{f} must pay {g} damages for not exporting the onions',
  half: '{f} and {g} must share the advance equally',
  returnVan: '{q} must return the van to {p}, because a party who rescinds must restore any benefit received',
  keepVan: '{q} may keep the van, because {p} was the party at fault',
  stillBound: '{q} must still pay the rest of the price',
  voidAll: 'The contract was void from the start, so nothing need be restored',
  deposit: '{p} may keep the deposit, because it was security for performance and not a benefit under the contract',
  repayDeposit: '{p} must repay the deposit, because a party who rescinds must restore every sum received',
  compel: '{p} can only sue for the price and must first repay the deposit',
  noRescission: 'The contract still stands, because a rescission must be communicated to {p}',
  rescinded: 'The contract ended the moment {q} decided to rescind it',
  writtenOnly: 'The contract still stands, because a rescission is valid only by a registered deed',
  courtOnly: 'The contract still stands, because only a court can rescind a contract',
} as const;

const RESTORE_SCENARIOS: McqScenario[] = [
  {
    id: 'found-void',
    text: '{p} paid {s} to {q} for a used tractor. Neither of them knew that the tractor had been destroyed in a fire the day before the agreement.',
    answer: RESTORE.refund,
    wrong: [
      err(RESTORE.keep, 'Thought a void agreement leaves everything where it fell.', 'Under Section 65 a person who received an advantage under an agreement discovered to be void must restore it.', true),
      err(RESTORE.deliver, 'Treated the agreement as binding.', 'The agreement is void, so nothing can be demanded under it.'),
      err(RESTORE.voidAll, 'Forgot the duty to restore.', 'A void agreement gives no rights, but Section 65 still requires the advantage to be restored.'),
    ],
    rule: 'Under Section 65, when an agreement is discovered to be void, any person who has received an advantage under it must restore it, or compensate the person from whom it was received.',
  },
  {
    id: 'became-void',
    text: '{g} paid {f} an advance of {s} for 200 tonnes of onions to be exported. A Government order then banned all onion exports, with no fault of either party.',
    answer: RESTORE.advance,
    wrong: [
      err(RESTORE.keepAdvance, 'Let the advance stay where it was paid.', 'Under Section 65 an advantage received under a contract that becomes void must be restored, whoever was at fault.', true),
      err(RESTORE.damages, 'Treated the failure as a breach.', 'The contract became void under Section 56, so no damages are due for not performing it.'),
      err(RESTORE.half, 'Invented a sharing of the loss.', 'Section 65 requires the whole advantage to be restored.'),
    ],
    rule: 'Under Section 65, when a contract becomes void, any person who has received an advantage under it must restore it, or compensate the person from whom it was received.',
  },
  {
    id: 'rescind',
    text: '{q} was led by a false statement of {p} to buy a used van for {s}, payable in instalments, and took the van. On learning the truth, {q} rescinded the contract and told {p} so.',
    answer: RESTORE.returnVan,
    wrong: [
      err(RESTORE.keepVan, 'Let the party rescinding keep the benefit.', 'Under Section 64 the party rescinding must restore any benefit received, though the other side was at fault.', true),
      err(RESTORE.stillBound, 'Kept the rescinding party bound.', 'Once the contract is rescinded, the party rescinding need not perform its promises.'),
      err(RESTORE.voidAll, 'Treated voidable as void.', 'The contract was voidable, and it was good until rescinded.'),
    ],
    rule: 'Under Section 64, when the person at whose option a contract is voidable rescinds it, that person need not perform the promises in it, and must restore any benefit received under it.',
  },
  {
    id: 'deposit',
    text: '{q} agreed to buy a godown from {p} for {s}, and paid a deposit of {d} as security, to be forfeited if the sale was not completed within three months. {q} never completed the sale, and {p} rescinded the contract.',
    answer: RESTORE.deposit,
    wrong: [
      err(RESTORE.repayDeposit, 'Treated a security deposit as a benefit under the contract.', 'A deposit given as security for performance is not a benefit that must be restored.', true),
      err(RESTORE.compel, 'Added a condition to the deposit.', 'The contract is rescinded, and the deposit was agreed to be forfeited on this default.'),
      err(RESTORE.voidAll, 'Treated voidable as void.', 'The contract was good until rescinded; the point is the nature of the deposit.'),
    ],
    rule: 'A deposit paid as security that the buyer will perform is not a benefit received under the contract, so a seller who rightly rescinds may keep it.',
  },
  {
    id: 'not-told',
    text: '{q} had the right to rescind a contract with {p} for misrepresentation. {q} decided to rescind and noted the decision in the file, but told {p} nothing.',
    answer: RESTORE.noRescission,
    wrong: [
      err(RESTORE.rescinded, 'Thought a private decision is enough.', 'Under Section 66 a rescission is communicated in the same way as a proposal.', true),
      err(RESTORE.writtenOnly, 'Invented a formality.', 'Section 66 asks for communication, not a deed.'),
      err(RESTORE.courtOnly, 'Thought only a court can rescind.', 'The party with the option may rescind by communicating it.'),
    ],
    rule: 'Under Section 66, the rescission of a voidable contract is communicated, or revoked, in the same manner as a proposal is communicated or revoked.',
  },
];

export const RESTORE_KEY: Record<string, string> = {
  'found-void': RESTORE.refund,
  'became-void': RESTORE.advance,
  rescind: RESTORE.returnVan,
  deposit: RESTORE.deposit,
  'not-told': RESTORE.noRescission,
};

export const mcqRestitutionTemplate = bankMcq({
  id: 'L05.mcq-restitution',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: 'What is the legal position?',
  scenarios: RESTORE_SCENARIOS,
  key: RESTORE_KEY,
  vars: (rng) => {
    const v = pickVars(rng);
    return { ...v, d: rupees(rng.step(10000, 40000, 5000)) };
  },
  hints: ['Is the contract void, or voidable and rescinded?', 'Who received a benefit under it, and was it a benefit or a security?'],
});

// ---------------------------------------------------------------- c6: discharge by agreement

export const AGREED = {
  novation: 'Novation',
  rescission: 'Rescission',
  alteration: 'Alteration',
  remission: 'Remission',
} as const;

const NOT = {
  novation: 'Novation needs a new contract, or a new party, in place of the old contract.',
  rescission: 'Rescission ends the contract with nothing put in its place.',
  alteration: 'Alteration changes a term between the same parties, and the contract goes on.',
  remission: 'Remission is the promisee giving up, or accepting less than, what was promised.',
} as const;

const called = (m: keyof typeof AGREED, key?: true) => err(AGREED[m], `Called it ${AGREED[m].toLowerCase()}.`, NOT[m], key);

const AGREED_SCENARIOS: McqScenario[] = [
  {
    id: 'new-party',
    text: '{f} owes {g} {s}. All three of {f}, {g} and {h} agree that {g} will now look to {h} alone for the money, and that {f} is released.',
    answer: AGREED.novation,
    wrong: [called('alteration', true), called('remission'), called('rescission')],
    rule: 'Under Section 62, a new contract with a new debtor, made with the assent of all, takes the place of the old contract: this is novation.',
  },
  {
    id: 'new-contract',
    text: '{p} owes {q} {s} on an unsecured loan. They agree to replace that loan with a new contract under which {p} owes {q} {t}, secured by a mortgage. The old loan comes to an end.',
    answer: AGREED.novation,
    wrong: [called('remission', true), called('alteration'), called('rescission')],
    rule: 'Under Section 62, a new contract between the same parties in place of the old one is a novation, and the old contract need not be performed.',
  },
  {
    id: 'cancel',
    text: '{f} agreed to supply packing cases to {g}. Before any delivery, the two agreed that neither would have anything further to do with the contract.',
    answer: AGREED.rescission,
    wrong: [called('remission', true), called('novation'), called('alteration')],
    rule: 'Under Section 62, parties who agree to rescind a contract need not perform it; nothing takes its place.',
  },
  {
    id: 'change',
    text: '{f} agreed to deliver goods to {g} at Nagpur. They later agreed that delivery would be at Bhopal instead, with all other terms unchanged.',
    answer: AGREED.alteration,
    wrong: [called('novation', true), called('rescission'), called('remission')],
    rule: 'Under Section 62, a change of a term between the same parties, with the rest of the contract going on, is an alteration.',
  },
  {
    id: 'less',
    text: '{p} owes {q} {s}, due today. Today {q} accepts {t} from {p} in full satisfaction of the whole debt.',
    answer: AGREED.remission,
    wrong: [called('novation', true), called('rescission'), called('alteration')],
    rule: 'Under Section 63, a promisee may remit performance wholly or in part, or accept any satisfaction it thinks fit, and the debt is discharged.',
  },
];

export const AGREED_KEY: Record<string, string> = { 'new-party': AGREED.novation, 'new-contract': AGREED.novation, cancel: AGREED.rescission, change: AGREED.alteration, less: AGREED.remission };

export const mcqAgreedDischargeTemplate = bankMcq({
  id: 'L05.mcq-agreed-discharge',
  conceptId: 'c6',
  difficulty: 'medium',
  ask: 'Which term describes what the parties have done?',
  scenarios: AGREED_SCENARIOS,
  key: AGREED_KEY,
  hints: ['Is there a new contract in place of the old? Is a term changed? Is the contract simply ended? Or does the promisee give something up?'],
});

// ---------------------------------------------------------------- c6: the seven-mark case

const DEBTS = ['supply of raw material', 'printing of catalogues', 'repair of machinery', 'supply of packing cases'] as const;

export const longNovationCaseTemplate: Template<LongQuestion> = {
  ...meta('L05.long-novation-case', 'c6', 'long', 'complex', 7),
  generate(rng): Body<LongQuestion> {
    const [A = '', B = '', C = ''] = rng.shuffle(FIRMS);
    const { made, due } = pickDates(rng);
    const debt = rng.step(300000, 1500000, 50000);
    const less = debt - rng.step(50000, 200000, 25000);
    const reason = rng.pick(DEBTS);
    const variant = rng.pick(['no-assent', 'remission'] as const);
    const partB =
      variant === 'no-assent'
        ? `(b) What would your answer be if only ${A} and ${C} had made that arrangement, and ${B} had never assented to it?`
        : `(b) What would your answer be if ${C} had played no part, and on ${dayText(due)} ${B} had accepted ${rupees(less)} from ${A} in full satisfaction of the whole debt, and later sued ${A} for the rest?`;
    const variation =
      variant === 'no-assent'
        ? `Variation: a novation needs the assent of all the parties, and ${B}, the creditor, never agreed to take ${C} in place of ${A}.`
        : `Variation: under Section 63 a promisee may remit performance in part or accept any satisfaction it thinks fit, and ${B} accepted ${rupees(less)} in full satisfaction.`;
    const variationConclusion =
      variant === 'no-assent'
        ? `Variation conclusion: there is no novation, the original contract stands, and ${B} may recover the debt from ${A}.`
        : `Variation conclusion: the whole debt is discharged, and ${B} cannot recover the rest from ${A}.`;
    return {
      prompt: rich(
        `On ${dayText(made)}, ${A} owed ${B} ${rupees(debt)} for ${reason}. On ${dayText(due)}, ${A}, ${B} and ${C} agreed that ${B} would accept ${C} as debtor for ${rupees(debt)} in place of ${A}, and that ${A} would be released. ${C} has not paid, and ${B} now sues ${A}.

(a) Advise ${A}: is ${A} liable to ${B}?
${partB}`,
      ),
      conventions: [ICA],
      hints: ['Start from Section 62: what happens to the old contract when a new one takes its place?', 'For part (b), ask who agreed to what.'],
      working: [{ title: 'Plan the answer', text: 'Provision (Sections 62 and 63) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
      explanation: `The three parties substituted a new contract, so the old one need not be performed, and ${A} is not liable. On the changed facts: ${variationConclusion.replace(/^Variation conclusion: /, '')}`,
      steps: [
        {
          text: 'Provision: under Section 62, if the parties to a contract agree to substitute a new contract for it, or to rescind or alter it, the original contract need not be performed. A substitution of this kind is a novation; it may bring in a new party, and it needs the assent of all the parties. Under Section 63 a promisee may remit performance, wholly or in part, or accept any satisfaction it thinks fit.',
          marks: 2,
        },
        { text: `Facts applied: ${A}, ${B} and ${C} all agreed that ${C} would become the debtor in place of ${A}, so a new contract replaced the old one. ${B} now holds a promise from ${C}.`, marks: 2 },
        { text: `Conclusion: ${A} is discharged and not liable to ${B}. ${B} must look to ${C} for the ${rupees(debt)}.`, marks: 1 },
        { text: variation, marks: 1 },
        { text: variationConclusion, marks: 1 },
      ],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const [made, due] = datesIn(t);
    const amounts = rupeesIn(t);
    const noAssent = /had never assented/.test(t);
    const remission = /in full satisfaction of the whole debt/.test(t);
    if (made === undefined || due === undefined || !(made < due) || noAssent === remission) return false;
    if (remission && !((amounts[2] ?? Infinity) < (amounts[0] ?? 0))) return false;
    const last = q.steps[4]?.text ?? '';
    return (
      housePattern(q) &&
      /^Provision: under Section 62/.test(q.steps[0]?.text ?? '') &&
      /is discharged and not liable/.test(q.steps[2]?.text ?? '') &&
      (noAssent ? /there is no novation/.test(last) : /the whole debt is discharged/.test(last))
    );
  },
};

// ---------------------------------------------------------------- c7: valid tender

export const TENDER = {
  valid: 'Yes: {p} is not responsible for non-performance and keeps all rights under the contract',
  invalidNeedsAccept: 'No: an offer of performance counts only if it is accepted',
  conditional: 'No: the offer was not unconditional',
  time: 'No: the offer was not made at a proper time',
  place: 'No: the offer was not made at the proper place',
  whole: 'No: {p} did not offer the whole of what was promised',
  inspect: 'No: {q} had no reasonable opportunity to see that the goods were the goods promised',
  all: 'No: an offer to one of two joint promisees is an offer to neither',
} as const;

const noTender = (k: Exclude<keyof typeof TENDER, 'valid'>, mistake: string, why: string, key?: true) => err(TENDER[k], mistake, why, key);
const notThis = (k: Exclude<keyof typeof TENDER, 'valid'>) => noTender(k, 'Gave a reason the facts do not support.', 'Nothing in the facts shows this defect.');
const FAULTY = (why: string) => err(TENDER.valid, 'Overlooked the defect in the offer.', why, true);

const TENDER_SCENARIOS: McqScenario[] = [
  {
    id: 'good',
    text: '{p} promised to deliver 100 cartons of soap to the warehouse of {q} on a certain day. On that day, during business hours, {p} brought all 100 cartons there and let {q} open and check them. {q} refused to take them, giving no reason.',
    answer: TENDER.valid,
    wrong: [noTender('invalidNeedsAccept', 'Thought a tender must be accepted to have effect.', 'Section 38 gives the tender its effect precisely when it is not accepted.', true), notThis('time'), notThis('whole')],
    rule: 'Under Section 38, an unconditional offer of the whole, at a proper time and place and with a chance to inspect, is a valid tender: if it is refused, the promisor is not responsible for non-performance and keeps its rights.',
  },
  {
    id: 'joint',
    text: '{p} promised to deliver 100 cartons of soap to {q} and {r} jointly at their warehouse on a certain day. On that day, during business hours, {p} brought all 100 cartons there and offered them to {q}, who was alone at the warehouse. {q} checked them and refused them for no reason.',
    answer: TENDER.valid,
    wrong: [noTender('all', 'Required an offer to every joint promisee.', 'Under Section 38, an offer to one of several joint promisees has the same legal consequences as an offer to all.', true), noTender('invalidNeedsAccept', 'Thought a tender must be accepted to have effect.', 'Section 38 gives the tender its effect when it is not accepted.'), notThis('place')],
    rule: 'Under Section 38, an offer to one of several joint promisees has the same legal consequences as an offer to all of them.',
  },
  {
    id: 'condition',
    text: '{p} promised to deliver 100 cartons of soap to the warehouse of {q} on a certain day. On that day, during business hours, {p} brought all 100 there, but said they would be unloaded only if {q} agreed to buy another lot next month.',
    answer: TENDER.conditional,
    wrong: [FAULTY('Section 38 requires an unconditional offer, and this one adds a term that the contract does not have.'), notThis('time'), notThis('whole')],
    rule: 'Under Section 38, an offer of performance must be unconditional.',
  },
  {
    id: 'late-hour',
    text: '{p} promised to deliver 100 cartons of soap to the warehouse of {q} on a certain day. {p} arrived with all 100 cartons at 11 p.m. that day, long after the warehouse had closed for business.',
    answer: TENDER.time,
    wrong: [FAULTY('The date was right, but the hour was not a proper time: the warehouse was closed, so {q} had no fair chance to check and take the goods.'), notThis('conditional'), notThis('whole')],
    rule: 'Under Section 38, an offer of performance must be made at a proper time, which for a day fixed means within the usual hours of business.',
  },
  {
    id: 'wrong-place',
    text: '{p} promised to deliver 100 cartons of soap to the warehouse of {q} on a certain day. On that day, during business hours, {p} kept all 100 cartons ready at the shop of {p} and called on {q} to collect them.',
    answer: TENDER.place,
    wrong: [FAULTY('The contract fixed the warehouse of {q} as the place, so an offer elsewhere is not a proper tender.'), notThis('time'), notThis('whole')],
    rule: 'Under Section 38, an offer of performance must be made at the proper place.',
  },
  {
    id: 'part',
    text: '{p} promised to deliver 100 cartons of soap to the warehouse of {q} on a certain day. On that day, during business hours, {p} brought 70 cartons there, promising the other 30 next week.',
    answer: TENDER.whole,
    wrong: [FAULTY('Section 38 requires that the promisor be able and willing, there and then, to do the whole of what was promised.'), notThis('conditional'), notThis('place')],
    rule: 'Under Section 38, the promisor must be able and willing, there and then, to do the whole of what was promised.',
  },
  {
    id: 'sealed',
    text: '{p} promised to deliver 100 cartons of soap of an agreed quality to the warehouse of {q} on a certain day. On that day, during business hours, {p} brought all 100 there, but refused to let {q} open a single carton before taking delivery.',
    answer: TENDER.inspect,
    wrong: [FAULTY('Section 38 requires a reasonable opportunity for the promisee to see that the thing offered is the thing promised.'), notThis('time'), notThis('whole')],
    rule: 'Under Section 38, where goods are offered, the promisee must have a reasonable opportunity of seeing that they are the goods promised.',
  },
];

export const TENDER_KEY: Record<string, string> = {
  good: TENDER.valid,
  joint: TENDER.valid,
  condition: TENDER.conditional,
  'late-hour': TENDER.time,
  'wrong-place': TENDER.place,
  part: TENDER.whole,
  sealed: TENDER.inspect,
};

export const mcqValidTenderTemplate = bankMcq({
  id: 'L05.mcq-valid-tender',
  conceptId: 'c7',
  difficulty: 'medium',
  ask: 'Is this a valid tender under Section 38?',
  version: 2,
  scenarios: TENDER_SCENARIOS,
  key: TENDER_KEY,
  hints: ['Run through the tests in Section 38: unconditional, proper time and place, the whole of it, and a chance to inspect.'],
});

const TENDER_TF: TfEntry[] = [
  {
    id: 'not-liable',
    text: '{p} made a valid offer of performance to {q}, and {q} refused it. {p} is not responsible for non-performance.',
    answer: true,
    reason: 'Under Section 38, where a valid offer of performance is not accepted, the promisor is not responsible for non-performance and does not lose its rights under the contract.',
    mistake: 'Thought the promisor stays bound to try again.',
    why: 'A valid tender that is refused protects the promisor.',
  },
  {
    id: 'keeps-rights',
    text: 'A promisor whose valid offer of performance is refused keeps its rights under the contract.',
    answer: true,
    reason: 'Under Section 38, the promisor whose valid offer is not accepted does not lose its rights under the contract.',
    mistake: 'Thought refusal ends the promisor’s rights.',
    why: 'The promisor’s rights stand; the refusal is the promisee’s fault.',
  },
  {
    id: 'joint-one',
    text: 'An offer of performance made to {q}, one of two joint promisees, has the same legal consequences as an offer to both.',
    answer: true,
    reason: 'Under Section 38, an offer to one of several joint promisees has the same legal consequences as an offer to all of them.',
    mistake: 'Required an offer to every joint promisee.',
    why: 'The Act treats an offer to one as an offer to all.',
  },
  {
    id: 'whole-needed',
    text: 'A promisor who owes {s} and offers only part of it has not made a valid tender.',
    answer: true,
    reason: 'Under Section 38, the promisor must be able and willing, there and then, to do the whole of what was promised.',
    mistake: 'Accepted a part as a valid tender.',
    why: 'Part is not the whole of what is owed.',
  },
  {
    id: 'must-accept',
    text: 'An offer of performance by {p} has no legal effect unless {q} accepts it.',
    answer: false,
    reason: 'Under Section 38, a valid offer that is not accepted still frees the promisor from responsibility for non-performance.',
    mistake: 'Thought a tender must be accepted to have effect.',
    why: 'The section deals with exactly the offer that is not accepted.',
  },
  {
    id: 'may-add',
    text: 'A promisor may attach any condition that suits it to an offer of performance, and the offer remains a valid tender.',
    answer: false,
    reason: 'Under Section 38, an offer of performance must be unconditional.',
    mistake: 'Allowed a conditional tender.',
    why: 'A term the contract does not have spoils the tender.',
  },
  {
    id: 'no-inspect',
    text: 'When goods are offered, the promisee has no right to see that they are the goods promised before taking them.',
    answer: false,
    reason: 'Under Section 38, the promisee must have a reasonable opportunity of seeing that the thing offered is the thing promised.',
    mistake: 'Denied the chance to inspect.',
    why: 'Without that chance the tender is not valid.',
  },
  {
    id: 'any-hour',
    text: 'So long as the date is right, an offer of goods by {p} at the warehouse of {q} is a valid tender at any hour of the day or night.',
    answer: false,
    reason: 'Under Section 38, an offer of performance must be made at a proper time, and for a day fixed that means within the usual hours of business.',
    mistake: 'Looked only at the date.',
    why: 'A proper time means more than the right date.',
  },
];

export const TENDER_TF_KEY: Record<string, boolean> = {
  'not-liable': true,
  'keeps-rights': true,
  'joint-one': true,
  'whole-needed': true,
  'must-accept': false,
  'may-add': false,
  'no-inspect': false,
  'any-hour': false,
};

export const tfTenderTemplate = bankTf({
  id: 'L05.tf-tender',
  conceptId: 'c7',
  difficulty: 'easy',
  entries: TENDER_TF,
  key: TENDER_TF_KEY,
  hints: ['Section 38 sets the conditions of a valid tender and its effect when refused.'],
});

// ---------------------------------------------------------------- c7: the seven-mark case

const LOADS = [
  { goods: 'bags of rice', unit: 'bags' },
  { goods: 'drums of paint', unit: 'drums' },
  { goods: 'rolls of cable', unit: 'rolls' },
  { goods: 'crates of glassware', unit: 'crates' },
] as const;

export const longTenderCaseTemplate: Template<LongQuestion> = {
  ...meta('L05.long-tender-case', 'c7', 'long', 'complex', 7),
  generate(rng): Body<LongQuestion> {
    const [A = '', B = ''] = rng.shuffle(FIRMS);
    const { made, due } = pickDates(rng);
    const load = rng.pick(LOADS);
    const qty = rng.step(200, 900, 50);
    const part = qty - rng.step(50, 150, 50);
    const variant = rng.pick(['part', 'condition'] as const);
    const partB =
      variant === 'part'
        ? `(b) What would your answer be if ${A} had brought only ${part} ${load.unit} on ${dayText(due)}, promising the rest within a week?`
        : `(b) What would your answer be if ${A} had said on ${dayText(due)} that the goods would be unloaded only if ${B} paid a higher price?`;
    const variation =
      variant === 'part'
        ? `Variation: ${A} was not able and willing, there and then, to do the whole of what was promised, so the offer failed Section 38.`
        : `Variation: the offer carried a condition the contract does not have, so it was not unconditional and failed Section 38.`;
    const variationConclusion = `Variation conclusion: there is no valid tender, so ${B} was entitled to refuse, and ${A} remains responsible for non-performance.`;
    return {
      prompt: rich(
        `On ${dayText(made)}, ${A} agreed to deliver ${qty} ${load.goods} to the warehouse of ${B} on ${dayText(due)}. On that date, during business hours, ${A} brought all ${qty} ${load.unit} to the warehouse and gave ${B} every chance to check them. ${B} refused them without any reason, and now blames ${A} for non-delivery.

(a) Advise ${A}: is ${A} responsible for non-performance, and what is its position under the contract?
${partB}`,
      ),
      conventions: [ICA],
      hints: ['Start from Section 38: the effect of an offer that is not accepted, and the conditions it must meet.', 'For part (b), test the changed offer against each condition.'],
      working: [{ title: 'Plan the answer', text: 'Provision (Section 38 and its conditions) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
      explanation: `The offer of ${A} met every condition of Section 38, so it is a valid tender: ${A} is not responsible for non-performance and keeps its rights. On the changed facts: ${variationConclusion.replace(/^Variation conclusion: /, '')}`,
      steps: [
        {
          text: 'Provision: under Section 38, where a promisor has made an offer of performance and it has not been accepted, the promisor is not responsible for non-performance and does not lose its rights under the contract. The offer must be unconditional; it must be made at a proper time and place, in circumstances that give a reasonable opportunity of finding that the promisor is able and willing there and then to do the whole of what was promised; and, for goods, the promisee must have a reasonable opportunity of seeing that they are the goods promised.',
          marks: 2,
        },
        { text: `Facts applied: ${A} offered all ${qty} ${load.unit} unconditionally, at the agreed warehouse, on the agreed date and during business hours, and ${B} had every chance to check them. Each condition of Section 38 is met.`, marks: 2 },
        { text: `Conclusion: this is a valid tender. ${A} is not responsible for non-performance and keeps its rights under the contract against ${B}.`, marks: 1 },
        { text: variation, marks: 1 },
        { text: variationConclusion, marks: 1 },
      ],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const [made, due] = datesIn(t);
    const part = /brought only \d+ /.test(t);
    const condition = /unloaded only if/.test(t);
    if (made === undefined || due === undefined || !(made < due) || part === condition) return false;
    return (
      housePattern(q) &&
      /^Provision: under Section 38/.test(q.steps[0]?.text ?? '') &&
      /this is a valid tender/.test(q.steps[2]?.text ?? '') &&
      (part ? /the whole of what was promised/ : /not unconditional/).test(q.steps[3]?.text ?? '') &&
      /there is no valid tender/.test(q.steps[4]?.text ?? '')
    );
  },
};

export const dischargeTemplates: Template[] = [
  mcqDischargeModeTemplate,
  tfImpossibilityTemplate,
  mcqRestitutionTemplate,
  mcqAgreedDischargeTemplate,
  longNovationCaseTemplate,
  mcqValidTenderTemplate,
  tfTenderTemplate,
  longTenderCaseTemplate,
];
