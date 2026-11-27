/**
 * L06 breach templates (concept c1): actual and anticipatory breach, the promisee's choice under
 * Section 39 on a refusal before the due date, and the risk of keeping the contract alive. Verdicts are
 * rebuilt from the printed dates and the words that describe the event.
 */
import type { CommonError, LongQuestion, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  GOODS,
  ICA,
  datesIn,
  dayText,
  err,
  firmSlots,
  mcqBody,
  mcqOk,
  meta,
  pickDates,
  pickNames,
  qtyText,
  FIRMS,
  stepMarks,
  tfTemplate,
  type Body,
  type TfPair,
} from './L06.shared';

// ---------------------------------------------------------------- c1: type of breach

export const BREACH = {
  express: 'Anticipatory breach, by an express refusal before the due date',
  implied: 'Anticipatory breach, implied from conduct that makes performance impossible',
  actual: 'Actual breach, on the date fixed for performance',
  none: 'No breach yet, because the date for delivery has not arrived',
} as const;

type BreachKind = 'express' | 'implied' | 'actual';

const BREACH_SLIPS: Record<BreachKind, CommonError<string>[]> = {
  express: [
    err(BREACH.none, 'Thought there can be no breach before the due date.', 'A refusal to perform made before the due date is itself a breach: an anticipatory breach.', true),
    err(BREACH.actual, 'Treated the refusal as an actual breach.', 'The refusal came before the date fixed for delivery, so the breach is anticipatory, not actual.'),
    err(BREACH.implied, 'Called a refusal in words a breach implied from conduct.', 'The seller said in writing that it would not deliver, which is an express refusal.'),
  ],
  implied: [
    err(BREACH.none, 'Thought there can be no breach before the due date.', 'By selling the very goods meant for the buyer, the seller disabled itself from performing before the due date, which is an anticipatory breach.', true),
    err(BREACH.express, 'Looked for a refusal in words.', 'No refusal was stated; the seller’s act made performance impossible, so the breach is implied from conduct.'),
    err(BREACH.actual, 'Treated it as an actual breach.', 'The act took place before the date fixed for delivery, so the breach is anticipatory.'),
  ],
  actual: [
    err(BREACH.express, 'Called a failure on the due date an anticipatory breach.', 'A breach is anticipatory only when it comes before the time fixed for performance; this failure happened on that date.', true),
    err(BREACH.implied, 'Called a failure on the due date a breach implied from conduct before that date.', 'Nothing happened before the due date; the seller simply did not perform when performance was due.'),
    err(BREACH.none, 'Thought the breach had not yet happened.', 'The date for delivery had arrived and passed without delivery, so the contract has been broken.'),
  ],
};

/** Read the kind of breach from a printed fact pattern: the dates decide anticipatory or actual, the words decide express or implied. */
export function readBreach(text: string): BreachKind | undefined {
  // Dates in order: the contract, the due date, the event.
  const [made, d, e] = datesIn(text);
  if (made === undefined || d === undefined || e === undefined || made >= d) return undefined;
  if (e < d) {
    if (/wrote to .+ that .+ would not deliver/.test(text)) return 'express';
    if (/sold .+ to another buyer/.test(text)) return 'implied';
    return undefined;
  }
  if (e === d && /failed to deliver/.test(text)) return 'actual';
  return undefined;
}

export const mcqTypeOfBreachTemplate: Template<McqQuestion> = {
  ...meta('L06.mcq-type-of-breach', 'c1', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const [S = '', B = ''] = pickNames(rng, FIRMS, 2);
    const g = rng.pick(GOODS);
    const qty = rng.step(g.qty[0], g.qty[1], g.qty[2]);
    const { made, mid, due } = pickDates(rng);
    const kind = rng.pick<BreachKind>(['express', 'implied', 'actual']);
    const event =
      kind === 'express'
        ? `On ${dayText(mid)}, ${S} wrote to ${B} that ${S} would not deliver the goods.`
        : kind === 'implied'
          ? `On ${dayText(mid)}, ${S} sold the whole lot of ${g.name} set aside for ${B} to another buyer, and had no other stock to deliver.`
          : `On ${dayText(due)}, ${S} failed to deliver the goods, without any lawful excuse.`;
    return mcqBody(rng, {
      prompt: rich(`On ${dayText(made)}, ${S} agreed to deliver ${qtyText(qty)} ${g.units} of ${g.name} to ${B} on ${dayText(due)}. ${event} How is the breach best described?`),
      conventions: [ICA],
      hints: ['Compare the date of the event with the date fixed for delivery.', 'Before the due date, ask whether the seller refused in words or made performance impossible by an act.'],
      working: [{ title: 'Classify', text: `${BREACH[kind]}.` }],
      explanation:
        kind === 'actual'
          ? 'The seller did not perform on the date fixed for performance, so the breach is actual.'
          : `The event came before the due date of ${dayText(due)}, so the breach is anticipatory; ${kind === 'express' ? 'it was a refusal in words' : 'the seller’s own act disabled it from performing'}.`,
      correct: BREACH[kind],
      errors: BREACH_SLIPS[kind],
    });
  },
  verify(q) {
    const kind = readBreach(q.prompt.text);
    return kind !== undefined && mcqOk(q, BREACH[kind]);
  },
};

// ---------------------------------------------------------------- c1: true/false on anticipatory breach

export const ANTICIPATORY_PAIRS: readonly TfPair[] = [
  {
    truth: 'When %A% refuses, before the due date, to perform its promise to %B% wholly, %B% may put an end to the contract at once.',
    lie: 'When %A% refuses, before the due date, to perform its promise to %B% wholly, %B% must wait until the due date before treating the contract as ended.',
    rule: 'Under Section 39, when a party refuses to perform its promise in its entirety, the promisee may put an end to the contract at once and claim compensation, without waiting for the due date.',
    slip: 'Thought a breach can only happen on the due date.',
    slipWhy: 'A refusal before the due date is an anticipatory breach, and Section 39 lets the promisee end the contract at once.',
  },
  {
    truth: 'If %B% keeps the contract alive after the refusal of %A% before the due date, and a later event makes performance unlawful before that date, %B% loses the right to claim damages.',
    lie: 'If %B% keeps the contract alive after the refusal of %A% before the due date, and a later event makes performance unlawful before that date, %B% can still claim damages for the earlier refusal.',
    rule: 'A promisee who does not accept an anticipatory refusal keeps the contract alive for both parties, so if performance later becomes unlawful the contract becomes void under Section 56 and no damages are due.',
    slip: 'Treated an unaccepted refusal as a completed breach.',
    slipWhy: 'Until the promisee accepts the refusal the contract goes on, and a later event that makes it void discharges both parties.',
  },
  {
    truth: 'Once %B% has signified, by words or conduct, acquiescence in the continuance of the contract after the refusal of %A%, %B% can no longer put an end to the contract because of that refusal.',
    lie: 'Even after %B% has signified, by words or conduct, acquiescence in the continuance of the contract after the refusal of %A%, %B% may still put an end to the contract because of that refusal.',
    rule: 'Section 39 lets the promisee put an end to the contract on a refusal unless the promisee has signified, by words or conduct, acquiescence in its continuance.',
    slip: 'Overlooked the acquiescence exception in Section 39.',
    slipWhy: 'Having agreed to the contract going on, the promisee cannot later end it on account of the same refusal.',
  },
  {
    truth: 'An anticipatory breach may be implied from conduct, as when %A% sells to a third person, before the due date, the specific goods it promised to %B%.',
    lie: 'An anticipatory breach arises only from a refusal in words, so %A% does not commit one by selling to a third person, before the due date, the specific goods it promised to %B%.',
    rule: 'Section 39 covers a party who has refused to perform or has disabled itself from performing its promise, so an act that makes performance impossible before the due date is an anticipatory breach.',
    slip: 'Thought only words of refusal amount to anticipatory breach.',
    slipWhy: 'Disabling oneself from performing, by an act such as selling the promised goods elsewhere, is also a breach before the due date.',
  },
];

export const tfAnticipatoryTemplate = tfTemplate({
  id: 'L06.tf-anticipatory-breach',
  conceptId: 'c1',
  difficulty: 'easy',
  pairs: ANTICIPATORY_PAIRS,
  slots: firmSlots,
  hints: ['Recall what Section 39 lets the promisee do when the other party refuses to perform wholly.'],
});

// ---------------------------------------------------------------- c1: the promisee's election

type Election = 'accept' | 'ban' | 'wait';

/** Read the promisee's position from the printed facts. */
export function readElection(text: string): 'damages' | 'void' | undefined {
  const all = datesIn(text);
  const due = all[1];
  const refusal = all[2];
  if (due === undefined || refusal === undefined || refusal >= due) return undefined;
  if (/at once accepted the refusal/.test(text)) return 'damages';
  if (/did not accept the refusal/.test(text)) {
    const later = all[3];
    if (later === undefined) return undefined;
    if (/government order prohibited/.test(text) && later < due) return 'void';
    if (/failed to deliver/.test(text) && later === due) return 'damages';
  }
  return undefined;
}

export const mcqAnticipatoryElectionTemplate: Template<McqQuestion> = {
  ...meta('L06.mcq-anticipatory-election', 'c1', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const [A = '', B = ''] = pickNames(rng, FIRMS, 2);
    const g = rng.pick(GOODS);
    const qty = rng.step(g.qty[0], g.qty[1], g.qty[2]);
    const { made, mid, mid2, due } = pickDates(rng);
    const branch = rng.pick<Election>(['accept', 'ban', 'wait']);
    const after =
      branch === 'accept'
        ? `${B} at once accepted the refusal as ending the contract and, on ${dayText(mid2)}, filed a suit for damages.`
        : branch === 'ban'
          ? `${B} did not accept the refusal and kept asking ${A} to perform. On ${dayText(mid2)}, a government order prohibited all sales of ${g.name} in the State until further notice.`
          : `${B} did not accept the refusal and kept asking ${A} to perform. On ${dayText(due)}, ${A} failed to deliver.`;
    const o = {
      damages: `${B} can claim damages from ${A} for breach of contract.`,
      void: `The contract became void when performance became unlawful, so ${B} cannot claim damages.`,
      wait: `${B} must wait until ${dayText(due)} before any claim for damages can be made.`,
      price: `${B} can claim the full contract value from ${A}, whatever the actual loss.`,
      early: `${B} can still claim damages, because ${A} refused before the order was made.`,
      lost: `${B} lost the right to damages by not accepting the refusal when it was made.`,
    };
    const price = err(o.price, 'Took the contract value as the measure of damages.', 'Compensation makes good the loss caused by the breach; it is not the whole value of the contract.');
    const notice = err(`${B} cannot claim damages, because ${A} only gave notice of a refusal and never failed on the due date.`, 'Thought a refusal before the due date is not itself a breach.', 'Under Section 39 a refusal to perform wholly before the due date is an anticipatory breach, and the promisee who accepts it may sue at once.');
    const excused = err(`${B} cannot claim damages, because ${A} gave notice of the refusal in advance.`, 'Thought advance notice of a refusal excuses the later failure.', 'Notice of a refusal excuses nothing; the contract was kept alive and then broken on the due date.');
    const errors: CommonError<string>[] =
      branch === 'accept'
        ? [
            err(o.wait, 'Thought the promisee must wait for the due date.', 'Under Section 39 the promisee may end the contract at once on a refusal and sue without waiting.', true),
            err(o.void, 'Assumed an event that made the contract void.', 'Nothing in the facts made performance impossible or unlawful.'),
            notice,
          ]
        : branch === 'ban'
          ? [
              err(o.early, 'Treated an unaccepted refusal as a completed breach.', 'By not accepting the refusal the promisee kept the contract alive, and the order then made it void under Section 56.', true),
              err(o.damages, 'Ignored the order that made performance unlawful.', 'The contract was still alive when the order came, so it became void and both parties were discharged.'),
              price,
            ]
          : [
              err(o.lost, 'Thought refusing to accept the repudiation gives up the claim.', 'The promisee may keep the contract alive; when the promisor then fails on the due date there is an actual breach, and damages follow.', true),
              err(o.void, 'Assumed an event that made the contract void.', 'Nothing in the facts made performance impossible or unlawful.'),
              excused,
            ];
    const correct = branch === 'ban' ? o.void : o.damages;
    return mcqBody(rng, {
      prompt: rich(
        `On ${dayText(made)}, ${A} agreed to deliver ${qtyText(qty)} ${g.units} of ${g.name} to ${B} on ${dayText(due)}. On ${dayText(mid)}, ${A} told ${B} in writing that ${A} would not deliver. ${after} What is the position of ${B}?`,
      ),
      conventions: [ICA],
      hints: ['Did the promisee accept the refusal, or keep the contract alive?', 'If the contract was kept alive, what happened before or on the due date?'],
      working: [
        {
          title: 'Apply Section 39',
          text:
            branch === 'accept'
              ? 'The refusal was accepted, so the contract ended at once and damages can be claimed without waiting.'
              : branch === 'ban'
                ? 'The contract was kept alive; the order made performance unlawful before the due date, so the contract became void under Section 56.'
                : 'The contract was kept alive; the failure on the due date is an actual breach, so damages can be claimed.',
        },
      ],
      explanation:
        branch === 'ban'
          ? 'A promisee who keeps the contract alive after an anticipatory refusal takes the risk of later events; the order discharged both parties.'
          : 'Either way the promisee has a claim: at once on accepting the refusal, or on the due date if the contract was kept alive and then broken.',
      correct,
      errors,
    });
  },
  verify(q) {
    const outcome = readElection(q.prompt.text);
    if (outcome === undefined) return false;
    const answer = q.options.find((o) => o.id === q.answer)?.text ?? '';
    const fits = outcome === 'void' ? /^The contract became void/.test(answer) : / can claim damages from .+ for breach of contract\.$/.test(answer);
    return fits && mcqOk(q, answer);
  },
};

// ---------------------------------------------------------------- c1: long case on anticipatory breach

export const longAnticipatoryCaseTemplate: Template<LongQuestion> = {
  ...meta('L06.long-anticipatory-breach-case', 'c1', 'long', 'complex', 7, 3),
  generate(rng): Body<LongQuestion> {
    const { A = '', B = '' } = firmSlots(rng);
    const g = rng.pick(GOODS);
    const qty = rng.step(g.qty[0], g.qty[1], g.qty[2]);
    const { made, mid, mid2, due } = pickDates(rng);
    const variant = rng.pick(['ban', 'fail'] as const);
    const partB =
      variant === 'ban'
        ? `(b) What would your answer be if ${B} had not accepted the letter, had kept the contract alive, and on ${dayText(mid2)} a government order had prohibited all sales of ${g.name} in the State until after ${dayText(due)}?`
        : `(b) What would your answer be if ${B} had not accepted the letter, had kept pressing for delivery, and ${A} had then failed to deliver on ${dayText(due)}?`;
    const variation =
      variant === 'ban'
        ? `Variation: ${B} kept the contract alive, so it continued for both parties; the order of ${dayText(mid2)} made delivery unlawful before ${dayText(due)}.`
        : `Variation: ${B} kept the contract alive, so it continued for both parties; ${A} then failed to perform on ${dayText(due)}, the date fixed for delivery.`;
    const variationConclusion =
      variant === 'ban'
        ? `Variation conclusion: The contract became void under Section 56 when delivery became unlawful, both parties were discharged, and ${B} cannot claim compensation.`
        : `Variation conclusion: There is an actual breach on ${dayText(due)}, and ${B} may claim compensation for the loss measured with reference to that date.`;
    return {
      prompt: rich(
        `On ${dayText(made)}, ${A} agreed to supply ${qtyText(qty)} ${g.units} of ${g.name} to ${B}, delivery on ${dayText(due)}. On ${dayText(mid)}, ${A} wrote to ${B} that ${A} would not supply the goods at all.

(a) Advise ${B}: may ${B} treat the contract as ended at once and claim compensation, or must ${B} wait until ${dayText(due)}?
${partB}`,
      ),
      conventions: [ICA],
      hints: ['Start from Section 39: what may the promisee do when the other party refuses to perform wholly?', 'For part (b), ask whether the contract was still alive when the later event happened.'],
      working: [{ title: 'Plan the answer', text: 'Provision (Section 39, anticipatory breach and the choice it gives) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
      explanation: `A refusal before the due date is an anticipatory breach, so ${B} may treat the contract as ended at once and claim compensation without waiting until ${dayText(due)}. On the changed facts: ${variationConclusion.replace(/^Variation conclusion: /, '')}`,
      steps: [
        {
          text: 'Provision: under Section 39, when a party to a contract has refused to perform, or disabled itself from performing, its promise in its entirety, the promisee may put an end to the contract, unless the promisee has signified, by words or conduct, acquiescence in its continuance. Such a refusal before the time fixed for performance is an anticipatory breach: the promisee may treat the contract as ended at once and claim compensation (Sections 73 and 75), or keep it alive until the due date, in which case it stays alive for both parties.',
          marks: 2,
        },
        {
          text: `Facts applied: the letter of ${A} dated ${dayText(mid)} refused performance wholly before the due date of ${dayText(due)}, so it is an anticipatory breach by express refusal, and ${B} has not acquiesced in the contract going on.`,
          marks: 2,
        },
        { text: `Conclusion: ${B} may treat the contract as ended at once and claim compensation from ${A}, without waiting until ${dayText(due)}.`, marks: 1 },
        { text: variation, marks: 1 },
        { text: variationConclusion, marks: 1 },
      ],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const [made, due, refusal] = datesIn(t);
    if (made === undefined || due === undefined || refusal === undefined || !(made < refusal && refusal < due)) return false;
    const ban = /government order had prohibited/.test(t);
    const banDate = ban ? datesIn(t.slice(t.indexOf('(b)')))[0] : undefined;
    if (ban && (banDate === undefined || banDate >= due)) return false;
    const expectB = ban ? /^Variation conclusion: The contract became void under Section 56/ : /^Variation conclusion: There is an actual breach on /;
    return (
      q.steps.length === 5 &&
      /^Provision: under Section 39/.test(q.steps[0]?.text ?? '') &&
      /^Facts applied: /.test(q.steps[1]?.text ?? '') &&
      /^Conclusion: .+ may treat the contract as ended at once/.test(q.steps[2]?.text ?? '') &&
      /^Variation: /.test(q.steps[3]?.text ?? '') &&
      expectB.test(q.steps[4]?.text ?? '') &&
      q.steps.map((s) => s.marks).join('/') === '2/2/1/1/1' &&
      stepMarks(q) === q.marks
    );
  },
};

export const breachTemplates: Template[] = [
  mcqTypeOfBreachTemplate,
  tfAnticipatoryTemplate,
  mcqAnticipatoryElectionTemplate,
  longAnticipatoryCaseTemplate,
] as Template[];
