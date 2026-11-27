/**
 * L08 case templates: sets of linked questions over one fact situation (events that may discharge a
 * surety; contribution between co-sureties) and 7-mark law cases laid out as provision, facts applied,
 * conclusion, variation and variation conclusion. Also a 6-mark answer distinguishing indemnity from
 * guarantee.
 */
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { amountText, coSuretySlips, levelShare, ROUND_SHARE } from './L08.amounts';
import { amountOf, ACT, err, first, lawCaseTemplate, mcqFromErrorsSafe, mcqOk, meta, pickParties, readsAs, rupees, rupeesIn, TF_ASK, WHOLE, type Body, type LawCase, type Parties } from './L08.shared';

// ---------------------------------------------------------------- c5: set of events that may discharge the surety

export interface DischargeEvent {
  text: (p: Parties) => string;
  discharged: boolean;
  reason: string;
  mistake: string;
  why: string;
}

export const EVENTS: DischargeEvent[] = [
  {
    text: (p) => `${p.creditor} and ${p.debtor} agreed in writing, without ${p.surety}’s consent, to extend the repayment date by one year.`,
    discharged: true,
    reason: 'Under Section 135 a contract between the creditor and the principal debtor to give time discharges the surety unless the surety assents.',
    mistake: 'Thought giving the debtor time leaves the surety bound.',
    why: 'A binding extension agreed with the principal debtor without consent discharges the surety.',
  },
  {
    text: (p) => `${p.creditor} agreed with ${p.other}, a relative of ${p.debtor}, to give ${p.debtor} more time to repay.`,
    discharged: false,
    reason: 'Under Section 136 a contract to give time made with a third person, and not with the principal debtor, does not discharge the surety.',
    mistake: 'Applied Section 135 to an agreement with a third person.',
    why: 'Section 135 needs a contract with the principal debtor.',
  },
  {
    text: (p) => `${p.creditor} did not sue ${p.debtor} for eighteen months after the default, and made no agreement with anyone about the delay.`,
    discharged: false,
    reason: 'Under Section 137 mere forbearance to sue the principal debtor does not discharge the surety.',
    mistake: 'Treated delay in suing as giving time.',
    why: 'Only a contract to give time discharges the surety; forbearance alone does not.',
  },
  {
    text: (p) => `${p.creditor} and ${p.debtor} agreed, without ${p.surety}’s consent, to raise the rate of interest on the loan.`,
    discharged: true,
    reason: 'Under Section 133 a variance in the terms of the contract made without the surety’s consent discharges the surety as to later transactions.',
    mistake: 'Thought a change in the rate of interest is not a variance.',
    why: 'A higher rate changes the terms the surety agreed to secure.',
  },
  {
    text: (p) => `${p.creditor} accepted part of the loan from ${p.debtor} in full settlement and released ${p.debtor} from the balance.`,
    discharged: true,
    reason: 'Under Section 134 a contract between the creditor and the principal debtor by which the principal debtor is released discharges the surety.',
    mistake: 'Thought the surety still answers for the balance.',
    why: 'Once the principal debtor is released there is nothing left for the surety to answer for.',
  },
  {
    text: (p) => `${p.creditor} released ${p.fourth}, who had guaranteed the same loan as a co-surety.`,
    discharged: false,
    reason: 'Under Section 138 the release of one co-surety does not discharge the others.',
    mistake: 'Treated the co-sureties as falling together.',
    why: 'Section 138 keeps the other co-sureties bound.',
  },
  {
    text: (p) => `${p.creditor} and ${p.debtor} extended the repayment date with ${p.surety}’s written consent.`,
    discharged: false,
    reason: 'Section 135 discharges the surety only where the surety has not assented; here the surety consented.',
    mistake: 'Ignored the surety’s consent.',
    why: 'A surety who assents to the extension stays bound.',
  },
  {
    text: (p) => `Without ${p.surety}’s consent, ${p.creditor} returned to ${p.debtor} a fixed deposit receipt it held as security for the loan when the guarantee was given, worth more than the whole amount owed.`,
    discharged: true,
    reason: 'Under Section 141 the surety is discharged to the extent of the value of a security parted with without consent, and here that value exceeds the whole debt.',
    mistake: 'Ignored the surety’s right to the creditor’s securities.',
    why: 'Section 141 gives the surety the benefit of every security the creditor held when the guarantee was given.',
  },
];

const LETTERS = ['a', 'b', 'c'] as const;
export const EVENT_INTRO = 'Consider each event below separately, as if it were the only thing that happened after the guarantee was given.';
const eventClaim = (letter: string, surety: string) => `Event (${letter}) alone discharges ${surety} from the guarantee.`;

export const setDischargeTemplate: Template<SetQuestion> = {
  ...meta('L08.set-discharge-events', 'c5', 'set', 'complex', 6),
  generate(rng, ctx): Body<SetQuestion> | null {
    const p = pickParties(rng);
    const picked = rng.shuffle(EVENTS).slice(0, 3);
    if (picked.every((e) => e.discharged) || picked.every((e) => !e.discharged)) return null;
    const id = 'L08.set-discharge-events';
    const items: TfQuestion[] = picked.map((e, n) => {
      const letter = LETTERS[n] ?? 'a';
      return {
        id: `gen:${id}:1:${ctx.seed}#${n + 1}`,
        templateId: id,
        topicId: 'L08',
        conceptId: 'c5',
        kind: 'tf',
        difficulty: 'complex',
        marks: 2,
        prompt: { text: `${TF_ASK}\n\n${eventClaim(letter, p.surety)}` },
        conventions: [ACT],
        hints: [],
        working: [],
        explanation: `${e.discharged ? 'True' : 'False'}. ${e.reason}`,
        answer: e.discharged,
        reason: e.reason,
        errors: [err(!e.discharged, e.mistake, e.why, true)],
      };
    });
    const list = picked.map((e, n) => `(${LETTERS[n]}) ${e.text(p)}`).join('\n');
    return {
      prompt: rich(`${p.surety} guaranteed a loan by ${p.creditor} to ${p.debtor}. ${p.debtor} later defaulted. ${EVENT_INTRO}\n\n${list}`),
      conventions: [ACT],
      hints: ['Who made the agreement: the principal debtor or someone else?', 'Did the surety consent, and did the creditor do anything binding?'],
      working: picked.map((e, n) => ({ title: `Event (${LETTERS[n]})`, text: `${e.discharged ? 'Discharged' : 'Not discharged'}. ${e.reason}` })),
      explanation: 'Sections 133 to 141 decide each event: a binding variance, release or extension with the principal debtor, or the loss of a security, discharges the surety; forbearance, an arrangement with a third person or the release of a co-surety does not.',
      items,
    };
  },
  verify(q) {
    const [, list] = q.prompt.text.split('\n\n');
    const lines = (list ?? '').split('\n');
    if (lines.length !== 3 || q.items.length !== 3) return false;
    return (
      lines.every((line, n) => {
        const text = line.replace(/^\([abc]\) /, '');
        const hits = EVENTS.filter((e) => readsAs(e.text, text));
        const item = q.items[n];
        return hits.length === 1 && item?.kind === 'tf' && item.answer === hits[0]?.discharged && item.prompt.text.includes(`Event (${LETTERS[n]}) alone`);
      }) && q.items.reduce((s, i) => s + i.marks, 0) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c7: set on contribution between co-sureties

export const RELEASE_CLAIM = 'would have been discharged as well.';

export const setCoSuretiesTemplate: Template<SetQuestion> = {
  ...meta('L08.set-co-sureties', 'c7', 'set', 'complex', 5),
  generate(rng, ctx): Body<SetQuestion> | null {
    const p = pickParties(rng);
    const limits = rng.shuffle([rng.step(50000, 150000, 10000), rng.step(160000, 300000, 10000), rng.step(310000, 500000, 10000)]);
    const total = limits.reduce((a, b) => a + b, 0);
    const smallest = Math.min(...limits);
    const loss = rng.step(3 * smallest + 30000, total - 30000, 30000);
    if (loss <= 3 * smallest || loss >= total) return null;
    const names = [p.surety, p.other, p.fourth];
    const id = 'L08.set-co-sureties';
    const base = (n: number) => ({ id: `gen:${id}:1:${ctx.seed}#${n}`, templateId: id, topicId: 'L08', conceptId: 'c7', difficulty: 'complex' as const, hints: [], working: [] });
    const mcqs: McqQuestion[] = [];
    for (let i = 0; i < 3; i++) {
      const answer = levelShare(limits, loss, i);
      const slips = coSuretySlips(limits, loss, i).filter((e) => {
        const n = amountOf(e.value);
        return Number.isFinite(n) && n > 0 && Number.isInteger(n) && n !== answer;
      });
      const built = mcqFromErrorsSafe(rng, amountText(answer), slips.slice(0, 3));
      if (built === null || !slips.slice(0, 3).some((e) => e.key === true)) return null;
      mcqs.push({
        ...base(i + 1),
        kind: 'mcq',
        marks: 1,
        prompt: { text: `As between the co-sureties, how much must ${names[i]} finally bear?` },
        conventions: [ACT, WHOLE, ROUND_SHARE],
        explanation: `Under Section 147 ${names[i]} bears ${amountText(answer)}.`,
        ...built,
      });
    }
    const release: TfQuestion = {
      ...base(4),
      kind: 'tf',
      marks: 2,
      prompt: { text: `${TF_ASK}\n\nIf ${p.creditor} had released ${names[0]} from the guarantee before the default, ${names[1]} and ${names[2]} ${RELEASE_CLAIM}` },
      conventions: [ACT],
      explanation: 'False. Under Section 138 the release of one co-surety does not discharge the others.',
      answer: false,
      reason: 'Under Section 138 the release of one co-surety by the creditor does not discharge the others, nor free the released co-surety from responsibility to them.',
      errors: [err(true, 'Treated the co-sureties as falling together.', 'Section 138 keeps the other co-sureties bound.', true)],
    };
    const items: Question[] = [...mcqs, release];
    return {
      prompt: rich(
        `${names[0]}, ${names[1]} and ${names[2]} are co-sureties for a loan by ${p.creditor} to ${p.debtor}, each by a separate guarantee limited to the sum shown. ${p.debtor} defaulted, leaving ${rupees(loss)} unpaid, which the co-sureties have paid to ${p.creditor}. There is no agreement between the co-sureties about sharing.`,
        [table(['Co-surety', 'Limit of guarantee'], names.map((n, k) => [n, rupees(limits[k] ?? 0)]))],
      ),
      conventions: [ACT, WHOLE, ROUND_SHARE],
      hints: ['Start from equal shares (Section 146).', 'Cap each share at the limit and spread the excess equally over the rest (Section 147).'],
      working: [
        { title: 'Equal share', text: `${rupees(loss)} / 3 = ${rupees(loss / 3)}, more than the smallest limit.` },
        { title: 'Shares', text: names.map((n, k) => `${n}: ${amountText(levelShare(limits, loss, k))}`).join('; ') },
      ],
      explanation: 'Co-sureties bound in different sums pay equally as far as their limits permit (Section 147); releasing one co-surety would not have freed the others (Section 138).',
      items: items as SetQuestion['items'],
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const limits = rows.map((r) => rupeesIn(r[1] ?? '')[0] ?? NaN);
    const loss = rupeesIn(q.prompt.text)[0];
    if (loss === undefined || rows.length !== 3 || q.items.length !== 4) return false;
    const sharesOk = rows.every((r, i) => {
      const item = q.items[i];
      return item?.kind === 'mcq' && item.prompt.text.includes(`${r[0]} finally bear`) && mcqOk(item, amountText(levelShare(limits, loss, i)));
    });
    const last = q.items[3];
    return sharesOk && last?.kind === 'tf' && last.answer === false && q.items.reduce((s, i) => s + i.marks, 0) === q.marks;
  },
};

// ---------------------------------------------------------------- c5: law case on discharge

export const DISCHARGE_CASES: LawCase[] = [
  {
    facts: (p) => `${p.creditor} lent money to ${p.debtor}, repayable in one year, on the written guarantee of ${p.surety}. When ${p.debtor} could not repay on time, ${p.creditor} and ${p.debtor} signed an agreement extending the repayment date by eight months. ${p.surety} knew nothing of it. ${p.debtor} defaulted again, and ${p.creditor} now sues ${p.surety}.`,
    ask: (p) => `Is ${p.surety} liable to ${p.creditor}? What would be your answer if the extension had been agreed between ${p.creditor} and ${p.other}, a friend of ${p.debtor}, and not with ${p.debtor}?`,
    provision: 'Under Section 135, a contract between the creditor and the principal debtor by which the creditor gives time to the principal debtor discharges the surety, unless the surety assents. Under Section 136, where such a contract to give time is made with a third person and not with the principal debtor, the surety is not discharged.',
    applied: (p) => `${p.creditor} (the creditor) and ${p.debtor} (the principal debtor) made a binding agreement to give ${first(p.debtor)} eight more months, and ${p.surety} (the surety) did not assent to it.`,
    conclusion: (p) => `${p.surety} is discharged and is not liable to ${p.creditor}.`,
    variation: (p) => `If the extension was agreed with ${p.other}, a third person, the contract to give time was not made with the principal debtor, so Section 136 applies.`,
    variationConclusion: (p) => `${p.surety} is not discharged and remains liable to ${p.creditor}.`,
    hints: ['Who made the agreement to give time?', 'Section 135 and Section 136 answer the two limbs.'],
  },
  {
    facts: (p) => `${p.surety} guaranteed a loan by ${p.creditor} to ${p.debtor} at 9% interest a year, repayable in three years. A year later ${p.creditor} and ${p.debtor} agreed to raise the rate to 12% a year and to shorten the repayment period to two years. ${p.surety} was not consulted. ${p.debtor} has now defaulted.`,
    ask: (p) => `Can ${p.creditor} recover the loan from ${p.surety}? What would be your answer if ${p.surety} had agreed in writing to the new terms?`,
    provision: 'Under Section 133, any variance made without the surety’s consent in the terms of the contract between the principal debtor and the creditor discharges the surety as to transactions after the variance.',
    applied: (p) => `The rate of interest and the repayment period are terms of the loan. ${p.creditor} and ${p.debtor} changed both, and ${p.surety} did not consent. The guarantee covers this one loan, so the variance discharges ${p.surety} from it.`,
    conclusion: (p) => `${p.surety} is discharged by the variance, so ${p.creditor} cannot recover the loan from ${p.surety}.`,
    variation: (p) => `If ${p.surety} consented in writing to the new terms, the variance was not made without the surety’s consent, so Section 133 does not apply.`,
    variationConclusion: (p) => `${p.surety} is not discharged and ${p.creditor} can recover from ${p.surety} on the varied terms.`,
    hints: ['Is a change in the rate and the period a variance in the terms?', 'Section 133 turns on the surety’s consent.'],
  },
  {
    facts: (p) => `${p.debtor} defaulted on a loan from ${p.creditor} guaranteed by ${p.surety}. For two years ${p.creditor} took no step against ${p.debtor}, though it could have sued at any time, and gave no promise to anyone about the delay. ${p.creditor} now sues ${p.surety}, who argues that the delay has discharged the guarantee.`,
    ask: (p) => `Is the argument of ${p.surety} sound? What would be your answer if ${p.creditor} had promised ${p.debtor}, in return for a fee, not to sue ${p.debtor} for two years?`,
    provision: 'Under Section 137, mere forbearance on the part of the creditor to sue the principal debtor or to enforce any other remedy does not discharge the surety, unless the guarantee provides otherwise. Under Section 135, a contract between the creditor and the principal debtor by which the creditor promises not to sue the principal debtor discharges the surety, unless the surety assents.',
    applied: (p) => `${p.creditor} merely held back from suing ${p.debtor}; it made no binding promise to ${first(p.debtor)} or anyone else.`,
    conclusion: (p) => `The argument is not sound: ${p.surety} is not discharged and remains liable.`,
    variation: (p) => `A promise to ${p.debtor}, given for a fee, not to sue for two years is a contract between the creditor and the principal debtor not to sue, made without the surety’s assent.`,
    variationConclusion: (p) => `${p.surety} would be discharged under Section 135.`,
    hints: ['Is there a binding promise, or only forbearance?', 'Section 137 and Section 135 answer the two limbs.'],
  },
];

export const longDischargeTemplate = lawCaseTemplate({ id: 'L08.long-discharge-case', conceptId: 'c5', difficulty: 'complex', cases: DISCHARGE_CASES, version: 2 });

// ---------------------------------------------------------------- c2: law case on the indemnity holder

export const INDEMNITY_CASES: LawCase[] = [
  {
    facts: (p) => `${p.surety} promised in writing to indemnify ${p.debtor} against any claim arising from goods ${p.debtor} had stored for ${p.surety}. ${p.other} sued ${p.debtor} over those goods. ${p.surety} wrote to ${p.debtor} advising against a defence and asking ${p.debtor} to settle, but ${p.debtor} defended the suit, lost, and paid both the damages awarded and the costs of the defence.`,
    ask: (p) => `What can ${p.debtor} recover from ${p.surety}? What would be your answer if ${p.debtor} had defended the suit prudently and without going against any instruction of ${p.surety}?`,
    provision: 'Under Section 125, an indemnity holder acting within the scope of the authority may recover from the indemnifier (1) all damages compelled to be paid in any suit in respect of a matter to which the promise applies; (2) all costs of bringing or defending such a suit, if the indemnity holder did not contravene the indemnifier’s orders and acted prudently, or the indemnifier authorised the suit; and (3) all sums paid under a prudent compromise of such a suit not contrary to the indemnifier’s orders, or authorised by the indemnifier.',
    applied: (p) => `The suit concerned the goods covered by the promise, so the damages fall within it. But ${p.debtor} defended against ${p.surety}’s written instruction to settle, so the condition for costs is not met.`,
    conclusion: (p) => `${p.debtor} can recover the damages from ${p.surety} but not the costs of the defence.`,
    variation: (p) => `If ${p.debtor} defended prudently and did not contravene any instruction, the condition in Section 125 for costs is met.`,
    variationConclusion: (p) => `${p.debtor} can recover both the damages and the costs of the defence from ${p.surety}.`,
    hints: ['Section 125 treats damages, costs and compromises differently.', 'Did the indemnity holder obey the indemnifier?'],
  },
  {
    facts: (p) => `${p.surety} promised to indemnify ${p.debtor}, a builder, against claims by neighbours arising from work on ${p.surety}’s house. ${p.other}, a neighbour, sued ${p.debtor} for damage to a wall. Acting prudently, and without any instruction from ${p.surety} to the contrary, ${p.debtor} settled the suit by paying ${p.other} a reasonable sum.`,
    ask: (p) => `Can ${p.debtor} recover the sum paid in settlement from ${p.surety}? What would be your answer if ${p.surety} had expressly told ${p.debtor} not to settle but to defend the suit?`,
    provision: 'Under Section 125, an indemnity holder may recover from the indemnifier all sums paid under the compromise of a suit in respect of a matter covered by the promise, if the compromise was not contrary to the indemnifier’s orders and was one a prudent person would make without any indemnity, or if the indemnifier authorised it.',
    applied: (p) => `The claim arose from the building work covered by the promise. ${p.debtor} compromised prudently and not against any order of ${p.surety}.`,
    conclusion: (p) => `${p.debtor} can recover the settlement sum from ${p.surety}.`,
    variation: (p) => `If ${p.surety} had expressly ordered ${p.debtor} not to settle, the compromise would be contrary to the indemnifier’s orders.`,
    variationConclusion: (p) => `${p.debtor} could not recover the settlement sum from ${p.surety}.`,
    hints: ['Is the claim within the matter the promise covers?', 'A compromise is recoverable only if prudent and not against orders, or authorised.'],
  },
];

export const longIndemnityTemplate = lawCaseTemplate({ id: 'L08.long-indemnity-case', conceptId: 'c2', difficulty: 'complex', cases: INDEMNITY_CASES });

// ---------------------------------------------------------------- c4: law case on continuing guarantees

export const CONTINUING_CASES: LawCase[] = [
  {
    facts: (p) => `${p.surety} gave ${p.supplier} a guarantee for all goods ${p.supplier} might supply to ${p.debtor} on credit over the next two years. After eight months ${p.surety} gave ${p.supplier} written notice revoking the guarantee. ${p.supplier} had supplied goods before the notice and went on supplying after it, and ${p.debtor} has paid for none of them.`,
    ask: (p) => `How far is ${p.surety} liable to ${p.supplier}? What would be your answer if, instead of giving notice, ${p.surety} had died after eight months, the guarantee saying nothing about death?`,
    provision: 'Under Section 129, a guarantee which extends to a series of transactions is a continuing guarantee. Under Section 130, a continuing guarantee may be revoked by the surety at any time, as to future transactions, by notice to the creditor. Under Section 131, the death of the surety, in the absence of a contract to the contrary, revokes a continuing guarantee as to future transactions.',
    applied: () => `The guarantee covered a series of supplies, so it is a continuing guarantee. The notice revoked it only for supplies made after the notice.`,
    conclusion: (p) => `${p.surety} is liable for the goods supplied before the notice, but not for those supplied after it.`,
    variation: (p) => `The death of ${p.surety}, with no contract to the contrary, revokes the continuing guarantee as to transactions after the death.`,
    variationConclusion: (p) => `The estate of ${p.surety} is liable for the goods supplied before the death, but not for those supplied after it.`,
    hints: ['First decide whether the guarantee is continuing.', 'Revocation acts only on future transactions.'],
  },
  {
    facts: (p) => `${p.creditor} lent ${p.debtor} money to buy a tractor, repayable in thirty-six monthly instalments, and ${p.surety} guaranteed repayment of that loan. After ten instalments had been paid, ${p.surety} gave ${p.creditor} notice revoking the guarantee. ${p.debtor} later stopped paying.`,
    ask: (p) => `Is ${p.surety} still liable for the instalments that fall due after the notice? What would be your answer if the guarantee had instead covered all loans ${p.creditor} might make to ${p.debtor} from time to time, and ${p.creditor} made a fresh loan after the notice?`,
    provision: 'Under Section 129, a guarantee which extends to a series of transactions is a continuing guarantee; a guarantee for one debt is a specific guarantee. Under Section 130, only a continuing guarantee may be revoked, as to future transactions, by notice to the creditor; a specific guarantee cannot be revoked once the debt is incurred.',
    applied: () => `The guarantee secures a single loan; the instalments are parts of that one debt, so it is a specific guarantee and the debt was incurred before the notice.`,
    conclusion: (p) => `The notice is ineffective and ${p.surety} remains liable for the unpaid instalments.`,
    variation: () => `A guarantee for all loans made from time to time is a continuing guarantee, and a loan made after the notice is a future transaction.`,
    variationConclusion: (p) => `${p.surety} would not be liable for the fresh loan made after the notice, though still liable for loans made before it.`,
    hints: ['Are instalments a series of transactions?', 'Section 130 applies only to a continuing guarantee.'],
  },
];

export const longContinuingTemplate = lawCaseTemplate({ id: 'L08.long-continuing-case', conceptId: 'c4', difficulty: 'complex', cases: CONTINUING_CASES });

// ---------------------------------------------------------------- c6: law case on the surety's rights

export const RIGHTS_CASES: LawCase[] = [
  {
    facts: (p) => `${p.surety} guaranteed a loan of ₹ 8,00,000 by ${p.creditor} to ${p.debtor}. When the guarantee was given, ${p.creditor} also held ${p.debtor}’s gold coins worth ₹ 3,00,000 as security. Later, without informing ${p.surety}, ${p.creditor} returned the coins to ${p.debtor}. ${p.debtor} defaulted with the whole loan unpaid, and ${p.creditor} sues ${p.surety} for ₹ 8,00,000.`,
    ask: (p) => `Decide the claim. What would be your answer if ${p.surety} had agreed in writing to the return of the coins?`,
    provision: 'Under Section 141, a surety is entitled to the benefit of every security the creditor has against the principal debtor when the guarantee is entered into, whether or not the surety knows of it; if the creditor loses the security, or parts with it without the surety’s consent, the surety is discharged to the extent of the value of the security.',
    applied: (p) => `The coins were a security held when the guarantee was given, and ${p.creditor} parted with them without ${p.surety}’s consent.`,
    conclusion: (p) => `${p.surety} is discharged to the extent of ₹ 3,00,000 and is liable for only ₹ 5,00,000.`,
    variation: (p) => `If ${p.surety} consented in writing to the return of the coins, the creditor did not part with the security without the surety’s consent.`,
    variationConclusion: (p) => `${p.surety} is not discharged and is liable for the full ₹ 8,00,000.`,
    hints: ['Section 141 gives the surety the benefit of the creditor’s securities.', 'The discharge is measured by the value of the security.'],
  },
  {
    facts: (p) => `${p.surety} guaranteed a debt that ${p.debtor} owed ${p.supplier}, which ${p.supplier} had secured by a charge on ${p.debtor}’s delivery van. ${p.debtor} defaulted, and ${p.surety} paid ${p.supplier} the whole amount due. ${p.debtor} had never expressly promised to repay ${p.surety}.`,
    ask: (p) => `What rights does ${p.surety} have against ${p.debtor}? What would be your answer as to the costs if, before paying, ${p.surety} had defended a suit by ${p.supplier} without any reasonable ground and had to pay its costs?`,
    provision: 'Under Section 140, a surety who pays all that the surety is liable for is invested with all the rights the creditor had against the principal debtor. Under Section 145, there is an implied promise by the principal debtor to indemnify the surety, and the surety may recover whatever sum has been rightfully paid under the guarantee, but no sum paid wrongfully.',
    applied: (p) => `${p.surety} paid the whole debt, so ${p.surety} steps into the place of ${p.supplier}, the creditor, including the charge on the van, and the payment was rightfully made under the guarantee.`,
    conclusion: (p) => `${p.surety} may recover the amount paid from ${p.debtor} under the implied promise and may enforce the charge on the van, though no express promise was made.`,
    variation: () => `Costs of a defence made without any reasonable ground are not sums rightfully paid under Section 145.`,
    variationConclusion: (p) => `${p.surety} could recover the debt paid but not those costs from ${p.debtor}.`,
    hints: ['Section 140 puts the paying surety in the creditor’s place.', 'Section 145 lets the surety recover only sums rightfully paid.'],
  },
];

export const longRightsTemplate = lawCaseTemplate({ id: 'L08.long-surety-rights-case', conceptId: 'c6', difficulty: 'complex', cases: RIGHTS_CASES, version: 2 });

// ---------------------------------------------------------------- c1: distinguish indemnity from guarantee

export const DISTINCTIONS = [
  'Parties: an indemnity has two parties (indemnifier and indemnity holder); a guarantee has three (surety, principal debtor and creditor).',
  'Number of contracts: an indemnity is one contract; a guarantee involves three (creditor and principal debtor, creditor and surety, and the implied promise of the principal debtor to the surety).',
  'Nature of liability: the indemnifier’s liability is primary; the surety’s liability is secondary and arises only on the principal debtor’s default.',
  'Purpose: an indemnity saves the indemnity holder from loss (Section 124); a guarantee secures the performance or liability of a third person (Section 126).',
  'Existing liability: an indemnity needs no existing debt; a guarantee presupposes a liability of the principal debtor, present or future, which it secures.',
  'Rights after paying: a surety who pays steps into the creditor’s shoes against the principal debtor (Section 140); an indemnifier cannot sue third parties in the indemnifier’s own name unless the rights are assigned.',
] as const;

const DISTINGUISH_PROMPTS = [
  (p: Parties) => `${p.debtor} says that a contract of indemnity and a contract of guarantee are the same thing, because in each one person promises to pay if something goes wrong. Distinguish the two contracts on six points.`,
  (p: Parties) => `${p.surety} has been asked to sign one document as an indemnifier and another as a surety. Explain to ${p.surety}, on six points, how a contract of indemnity differs from a contract of guarantee.`,
  (p: Parties) => `${p.creditor} trains new staff on loan documents. Set out six differences between a contract of indemnity and a contract of guarantee for that training.`,
];

export const longDistinguishTemplate: Template<LongQuestion> = {
  ...meta('L08.long-distinguish', 'c1', 'long', 'medium', 6),
  generate(rng): Body<LongQuestion> {
    const p = pickParties(rng);
    return {
      prompt: { text: rng.pick(DISTINGUISH_PROMPTS)(p) },
      conventions: [ACT],
      hints: ['Think of parties, contracts, liability, purpose, existing debt and rights after paying.'],
      working: [{ title: 'Plan the answer', text: 'One mark for each point, stating the position in both contracts.' }],
      explanation: 'An indemnity is a two-party promise to make good a loss, with primary liability; a guarantee is a three-party arrangement securing a third person’s liability, with secondary liability and subrogation for the paying surety.',
      steps: DISTINCTIONS.map((text) => ({ text, marks: 1 })),
    };
  },
  verify(q) {
    return (
      q.steps.length === DISTINCTIONS.length &&
      q.steps.every((s, i) => s.text === DISTINCTIONS[i] && s.marks === 1) &&
      q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks &&
      DISTINGUISH_PROMPTS.some((render) => readsAs(render, q.prompt.text))
    );
  },
};

export const caseTemplates: Template[] = [
  setDischargeTemplate,
  setCoSuretiesTemplate,
  longDischargeTemplate,
  longIndemnityTemplate,
  longContinuingTemplate,
  longRightsTemplate,
  longDistinguishTemplate,
];
