/**
 * L06 remedies templates: a sum named for breach under Section 74 (concept c4), quantum meruit (c5),
 * specific performance and injunction (c6), and rescission with compensation under Section 75 (c7).
 */
import type { CommonError, LongQuestion, McqQuestion, NumericQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { drawSale, readQty } from './L06.damages';
import {
  FIRMS,
  ICA,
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
  numericBody,
  peopleSlots,
  pickDates,
  pickNames,
  qtyText,
  rupees,
  rupeesIn,
  stepMarks,
  sumOf,
  tfBody,
  tfTemplate,
  type Body,
  type Slots,
  type TfPair,
} from './L06.shared';

// ---------------------------------------------------------------- c4: Section 74 in figures

const WORKS = [
  { task: 'build a warehouse for %B%', short: 'hand over the warehouse' },
  { task: 'supply and install a cold-storage plant for %B%', short: 'complete the installation' },
  { task: 'deliver and set up 40 power looms at the factory of %B%', short: 'set up the looms' },
  { task: 'complete the interior work of a new showroom of %B%', short: 'complete the work' },
] as const;

/** A sum named for breach and a loss on the other side of it, both in whole thousands. */
function drawPenalty(rng: Rng): { named: number; loss: number } | null {
  const named = rng.step(100000, 800000, 25000);
  const loss = named + rng.step(-80000, 80000, 5000);
  if (loss === named || loss <= 0) return null;
  return { named, loss };
}

function penaltyFacts(rng: Rng, named: number, loss: number) {
  const [A = '', B = ''] = pickNames(rng, FIRMS, 2);
  const w = rng.pick(WORKS);
  const { made, due } = pickDates(rng);
  return {
    A,
    B,
    text: `On ${dayText(made)}, ${A} agreed to ${fill(w.task, { B })} by ${dayText(due)}. The contract provides that if ${A} fails to ${w.short} by that date, ${A} shall pay ${B} ${rupees(named)}. ${A} failed to ${w.short} by ${dayText(due)}. ${B} proves an actual loss of ${rupees(loss)} from the delay, which the court accepts as reasonable compensation.`,
  };
}

const S74_CONVENTION = 'The contract is an ordinary commercial contract, not a bond for the performance of a public duty.';

export const numStipulatedSumTemplate: Template<NumericQuestion> = {
  ...meta('L06.num-stipulated-sum', 'c4', 'numeric', 'medium', 3),
  generate(rng): Body<NumericQuestion> | null {
    const p = drawPenalty(rng);
    if (p === null) return null;
    const { named, loss } = p;
    const f = penaltyFacts(rng, named, loss);
    const answer = Math.min(named, loss);
    const errors: CommonError<number>[] =
      loss < named
        ? [
            err(named, 'Awarded the whole sum named in the contract.', 'Section 74 allows reasonable compensation not exceeding the sum named; the named sum is a ceiling, not an automatic award.', true),
            err(named + loss, 'Added the named sum to the loss.', 'The named sum is the limit of the compensation, not an extra penalty on top of it.'),
          ]
        : [
            err(loss, 'Awarded the whole loss beyond the sum named.', 'Section 74 caps the compensation at the sum named in the contract.', true),
            err(named + loss, 'Added the named sum to the loss.', 'The named sum is the limit of the compensation, not an extra penalty on top of it.'),
          ];
    return numericBody({
      prompt: rich(`${f.text} How much can ${f.B} recover from ${f.A}?`),
      conventions: [ICA, S74_CONVENTION, WHOLE_ANSWER],
      hints: ['Under Section 74 the court allows reasonable compensation, but never more than the sum named.'],
      working: [{ title: 'Reasonable compensation, capped', text: `Lower of ${rupees(loss)} (reasonable compensation) and ${rupees(named)} (sum named) = ${rupees(answer)}` }],
      explanation: `Section 74 gives reasonable compensation not exceeding the amount named, whether the clause is called liquidated damages or a penalty: ${rupees(answer)}.`,
      answer,
      errors,
    });
  },
  verify(q) {
    const [named, loss] = rupeesIn(q.prompt.text);
    if (named === undefined || loss === undefined) return false;
    return Math.abs(q.answer - (named + loss - Math.abs(named - loss)) / 2) < 1e-6;
  },
};

// ---------------------------------------------------------------- c4: Section 74 situations

export const S74 = {
  capped: 'Reasonable compensation, not exceeding the sum named',
  whole: 'The whole sum named, whether or not it is reasonable',
  nothing: 'Nothing, because a clause naming a sum payable on breach is void',
  beyond: 'The actual loss in full, even if it exceeds the sum named',
} as const;

export const S74_INTEREST = {
  penalty: 'The higher rate may be a penalty; the court allows only reasonable compensation',
  full: 'Interest at the higher rate from the date of default, in full, as agreed',
  none: 'No interest at all after the default, because the clause is void',
  backdated: 'Interest at the higher rate for the whole period of the loan, from the first day',
} as const;

interface S74Case {
  id: 'ordinary' | 'bond' | 'interest';
  text: string;
  correct: string;
  errors: CommonError<string>[];
}

const S74_CASES: readonly S74Case[] = [
  {
    id: 'ordinary',
    text: '%A% agreed to supply machinery to %B%, and the contract says that %A% shall pay %B% %S% if delivery is late. Delivery was late, and the loss of %B% is well below %S%. Under Section 74, what can %B% recover from %A%?',
    correct: S74.capped,
    errors: [
      err(S74.whole, 'Awarded the named sum automatically.', 'Section 74 allows reasonable compensation up to the named sum, not the named sum as of right.', true),
      err(S74.nothing, 'Thought a clause naming a sum for breach is void.', 'The clause is valid; it fixes the upper limit of the compensation.'),
      err(S74.beyond, 'Ignored the cap.', 'The compensation cannot exceed the sum named in the contract.'),
    ],
  },
  {
    id: 'bond',
    text: 'As required by law, %A% gave the State Government a bond for the performance of a public duty in which the public are interested, promising to pay %S% if the duty was not performed. %A% failed to perform it. Under Section 74, what can the Government recover from %A%?',
    correct: S74.whole,
    errors: [
      err(S74.capped, 'Applied the general rule to a bond for a public duty.', 'The Exception to Section 74 makes a person who gives a bond for a public duty liable for the whole sum named.', true),
      err(S74.nothing, 'Thought a clause naming a sum for breach is void.', 'The bond is valid and the whole sum is payable on breach.'),
      err(S74.beyond, 'Looked to the actual loss.', 'Under the Exception the whole sum named in the bond is payable, no more and no less.'),
    ],
  },
  {
    id: 'interest',
    text: '%B% lent money to %A% at 12% a year. The loan agreement says that from the date of any default, interest will be charged at 36% a year. %A% defaulted on a repayment. What is the position of %B% under Section 74?',
    correct: S74_INTEREST.penalty,
    errors: [
      err(S74_INTEREST.full, 'Enforced the higher rate as agreed.', 'The Explanation to Section 74 says a stipulation for increased interest from the date of default may be a penalty.', true),
      err(S74_INTEREST.none, 'Thought the clause wipes out all interest.', 'Interest at the agreed rate stays payable; only the increase may be cut down to reasonable compensation.'),
      err(S74_INTEREST.backdated, 'Applied the higher rate from the start of the loan.', 'Even as written, the clause raises the rate only from the date of default.'),
    ],
  },
];

export const mcqSection74Template: Template<McqQuestion> = {
  ...meta('L06.mcq-section-74', 'c4', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const c = rng.pick(S74_CASES);
    const slots: Slots = { ...firmSlots(rng), S: rupees(rng.step(100000, 900000, 50000)) };
    return mcqBody(rng, {
      prompt: rich(fill(c.text, slots)),
      conventions: [ICA],
      hints: ['Section 74 gives reasonable compensation up to the sum named; its Exception and Explanation deal with public-duty bonds and increased interest.'],
      working: [{ title: 'Apply Section 74', text: `${c.correct}.` }],
      explanation:
        c.id === 'ordinary'
          ? 'In India a sum named for breach, called liquidated damages or a penalty, only sets the ceiling; the court awards reasonable compensation up to it.'
          : c.id === 'bond'
            ? 'A person who gives a bond for the performance of a public duty is liable on breach for the whole sum named.'
            : 'A stipulation for increased interest from the date of default may be a stipulation by way of penalty, so the court may allow only reasonable compensation.',
      correct: c.correct,
      errors: c.errors,
    });
  },
  verify(q) {
    const c = S74_CASES.find((x) => fills(x.text, q.prompt.text));
    return c !== undefined && mcqOk(q, c.correct);
  },
};

export const S74_PAIRS: readonly TfPair[] = [
  {
    truth: 'Whether the clause in the contract between %A% and %B% calls the sum named liquidated damages or a penalty, the compensation under Section 74 cannot exceed that sum.',
    lie: 'If the clause in the contract between %A% and %B% calls the sum named liquidated damages it is always awarded in full, but if it calls it a penalty it is ignored completely.',
    rule: 'Section 74 treats liquidated damages and penalties alike: the party complaining of the breach gets reasonable compensation not exceeding the sum named.',
    slip: 'Drew a sharp line between liquidated damages and a penalty.',
    slipWhy: 'Section 74 does not turn on the label; in both cases reasonable compensation up to the named sum is allowed.',
  },
  {
    truth: 'A term in the loan from %B% to %A% that raises the rate of interest from the date of default may be a stipulation by way of penalty.',
    lie: 'A term in the loan from %B% to %A% that raises the rate of interest from the date of default is always enforced at the higher rate.',
    rule: 'The Explanation to Section 74 says that a stipulation for increased interest from the date of default may be a stipulation by way of penalty.',
    slip: 'Enforced an increased rate of interest automatically.',
    slipWhy: 'The increase may be a penalty, and the court then allows only reasonable compensation.',
  },
  {
    truth: 'As required by law, %A% gave the Government a bond for the performance of a public duty in which the public are interested; on breach, %A% is liable to pay the whole sum named in the bond.',
    lie: 'As required by law, %A% gave the Government a bond for the performance of a public duty in which the public are interested; on breach, %A% is liable only for reasonable compensation not exceeding the sum named in the bond.',
    rule: 'Under the Exception to Section 74, a person who gives a bond for the performance of a public duty is liable, on breach, to pay the whole sum mentioned in it.',
    slip: 'Applied the general rule to a public-duty bond.',
    slipWhy: 'The Exception to Section 74 makes the whole sum payable on such a bond.',
  },
  {
    truth: 'Even if the breach by %A% caused %B% a loss larger than the sum named in their contract for that breach, %B% cannot recover more than that sum.',
    lie: 'If the breach by %A% caused %B% a loss larger than the sum named in their contract for that breach, %B% recovers the full loss.',
    rule: 'Section 74 allows reasonable compensation not exceeding the amount named in the contract, so the named sum is a ceiling even when the loss is greater.',
    slip: 'Ignored the ceiling in Section 74.',
    slipWhy: 'Having named a sum for the breach, the parties are held to it as the limit of compensation.',
  },
];

export const tfSection74Template = tfTemplate({
  id: 'L06.tf-section-74',
  conceptId: 'c4',
  difficulty: 'medium',
  pairs: S74_PAIRS,
  slots: firmSlots,
  hints: ['Recall Section 74, its Explanation on increased interest and its Exception for public-duty bonds.'],
  version: 3,
});

// ---------------------------------------------------------------- c4: set on a penalty clause

const SET_PENALTY_VERSION = 3;

export const setPenaltyClauseTemplate: Template<SetQuestion> = {
  ...meta('L06.set-penalty-clause', 'c4', 'set', 'complex', 5, SET_PENALTY_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const p = drawPenalty(rng);
    if (p === null) return null;
    const { named, loss } = p;
    const f = penaltyFacts(rng, named, loss);
    const answer = Math.min(named, loss);
    const id = (n: number) => `gen:L06.set-penalty-clause:${SET_PENALTY_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: 'L06.set-penalty-clause', topicId: 'L06', conceptId: 'c4', difficulty: 'complex' as const, conventions: [], hints: [], working: [] };
    const ordinary = S74_CASES[0];
    if (ordinary === undefined) return null;
    const mcq = mcqBody(rng, {
      prompt: rich(`(a) What does the clause entitle ${f.B} to?`),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'Section 74 gives reasonable compensation not exceeding the sum named.',
      correct: S74.capped,
      errors: ordinary.errors,
    });
    const num = numericBody({
      prompt: rich(`(b) How much can ${f.B} recover from ${f.A}?`),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `The lower of ${rupees(loss)} and ${rupees(named)}: ${rupees(answer)}.`,
      answer,
      errors:
        loss < named
          ? [err(named, 'Awarded the whole sum named.', 'The named sum is a ceiling, not an automatic award.', true), err(named + loss, 'Added the named sum to the loss.', 'The named sum is the limit, not an extra.')]
          : [err(loss, 'Awarded the loss beyond the sum named.', 'The compensation cannot exceed the sum named.', true), err(named + loss, 'Added the named sum to the loss.', 'The named sum is the limit, not an extra.')],
    });
    if (mcq === null || num === null) return null;
    const pair = rng.pick(S74_PAIRS.slice(1, 3));
    const tf = tfBody(pair, { A: f.A, B: f.B }, rng.bool(), ['Recall the Explanation and the Exception to Section 74.']);
    return {
      prompt: rich(`${f.text} Answer each part.`),
      conventions: [ICA, S74_CONVENTION],
      hints: ['Section 74 allows reasonable compensation, never more than the sum named.', 'Part (c) turns on the Explanation or the Exception to Section 74.'],
      working: [{ title: 'Reasonable compensation, capped', text: `Lower of ${rupees(loss)} and ${rupees(named)} = ${rupees(answer)}` }],
      explanation: 'Section 74 sets the named sum as the ceiling of reasonable compensation, with special rules for increased interest and public-duty bonds.',
      items: [
        { ...base, ...mcq, id: id(1), kind: 'mcq', marks: 1 } as McqQuestion,
        { ...base, ...num, id: id(2), kind: 'numeric', marks: 2 } as NumericQuestion,
        { ...base, ...tf, prompt: rich(`(c) ${tf.prompt.text}`), id: id(3), kind: 'tf', marks: 2, conventions: [], hints: [], working: [] } as TfQuestion,
      ],
    };
  },
  verify(q) {
    const [named, loss] = rupeesIn(q.prompt.text);
    const [a, b, c] = q.items;
    if (named === undefined || loss === undefined || q.items.length !== 3 || a?.kind !== 'mcq' || b?.kind !== 'numeric' || c?.kind !== 'tf') return false;
    const statement = c.prompt.text.replace(/^\(c\) /, '').slice(TF_ASK.length + 2);
    return (
      mcqOk(a, S74.capped) &&
      Math.abs(b.answer - (named < loss ? named : loss)) < 1e-6 &&
      judgeStatement(S74_PAIRS, statement) === c.answer &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c5: quantum meruit

export const QM = {
  prevented: '%B% wrongfully stopped %A% from finishing a building contract after %A% had done part of the work',
  void: '%A% supplied goods to %B% under an agreement later found to be void, and %B% kept and used the goods',
  noPrice: '%A% did work for %B% at the request of %B%, no price was fixed, and %B% accepted the work',
  abandoned: '%A% abandoned, halfway and without any fault of %B%, a lump-sum contract to paint the office of %B%',
  gratuitous: '%A% did work for %B% intending it as a free favour, and said so at the time',
  paid: '%A% completed work for %B% at a fixed price, and %B% has paid that price in full',
} as const;

const QM_RIGHT = ['prevented', 'void', 'noPrice'] as const;

export const mcqQuantumMeruitTemplate: Template<McqQuestion> = {
  ...meta('L06.mcq-quantum-meruit', 'c5', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const slots = peopleSlots(rng);
    const right = rng.pick(QM_RIGHT);
    const f = (k: keyof typeof QM) => fill(QM[k], slots);
    return mcqBody(rng, {
      prompt: rich(`In which one of these situations can ${slots.A} claim payment from ${slots.B} on a quantum meruit?`),
      conventions: [ICA],
      hints: ['Quantum meruit is a claim for the reasonable value of what has been done, by a party who is not in default.', 'Ask: was the work meant to be paid for, and is the claimant the one at fault?'],
      working: [{ title: 'The situation', text: `${f(right)}: a reasonable sum for what was done is due.` }],
      explanation:
        right === 'prevented'
          ? 'When one party prevents the other from completing the work, the party not in default can claim for the work done.'
          : right === 'void'
            ? 'When an agreement is discovered to be void, a party who received an advantage under it must pay for or restore it.'
            : 'Where work is done at request, not as a gift, and no price is fixed, a reasonable sum is payable for it.',
      correct: f(right),
      errors: [
        err(f('abandoned'), 'Let the party in default of an indivisible contract claim.', 'A party who abandons a lump-sum contract without fault of the other cannot claim on a quantum meruit for the part done.', true),
        err(f('gratuitous'), 'Allowed a claim for work done as a free favour.', 'A claim arises only for work not meant to be gratuitous.'),
        err(f('paid'), 'Allowed a claim where the agreed price has been paid.', 'Nothing more is due once the fixed price for completed work has been paid.'),
      ],
    });
  },
  verify(q) {
    const kinds = q.options.map((o) => (Object.keys(QM) as (keyof typeof QM)[]).find((k) => fills(QM[k], o.text)));
    const ok = kinds.map((k) => (QM_RIGHT as readonly string[]).includes(k ?? ''));
    const at = q.options.findIndex((o) => o.id === q.answer);
    return kinds.every((k) => k !== undefined) && ok.filter(Boolean).length === 1 && ok[at] === true && mcqOk(q, q.options[at]?.text ?? '');
  },
};

const QM_TASKS = [
  { task: 'paint %N% flats in a housing block', things: 'flats' },
  { task: 'lay %N% kilometres of a village road', things: 'kilometres' },
  { task: 'fit out %N% classrooms of a school', things: 'classrooms' },
  { task: 'build %N% cottages at a resort', things: 'cottages' },
] as const;

export const numQuantumMeruitTemplate: Template<NumericQuestion> = {
  ...meta('L06.num-quantum-meruit', 'c5', 'numeric', 'medium', 3),
  generate(rng): Body<NumericQuestion> | null {
    const [A = '', B = ''] = pickNames(rng, FIRMS, 2);
    const t = rng.pick(QM_TASKS);
    const n = rng.int(8, 30);
    const done = rng.int(2, n - 2);
    const rate = rng.step(40000, 300000, 5000);
    const lump = rate * n;
    const answer = rate * done;
    return numericBody({
      prompt: rich(
        `${A} agreed to ${t.task.replace('%N%', String(n))} for ${B} for a lump sum of ${rupees(lump)}. After ${A} had completed ${done} of the ${n} ${t.things}, ${B} wrongfully refused to let ${A} go on with the work. How much can ${A} claim from ${B} on a quantum meruit for the work done?`,
      ),
      conventions: [ICA, 'The reasonable value of the work done is the same share of the lump sum as the part completed.', WHOLE_ANSWER],
      hints: ['Quantum meruit means “as much as is earned”: value the part actually done.'],
      working: [{ title: 'Value of work done', text: `${rupees(lump)} × ${done} / ${n} = ${rupees(answer)}` }],
      explanation: `${B} prevented completion, so ${A}, who is not in default, can claim the reasonable value of the work done: ${rupees(answer)}.`,
      answer,
      errors: [
        err(lump, 'Claimed the whole lump sum.', 'Quantum meruit pays for what has been earned, not for work that was never done.', true),
        err(lump - answer, 'Valued the part left undone.', 'The claim is for the work actually completed.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const m = /completed (\d+) of the (\d+) /.exec(t);
    const [lump] = rupeesIn(t);
    if (!m || lump === undefined) return false;
    return Math.abs(q.answer * Number(m[2]) - lump * Number(m[1])) < 1e-6;
  },
};

export const QM_PAIRS: readonly TfPair[] = [
  {
    truth: 'A claim by %A% against %B% on a quantum meruit is a claim for the reasonable value of the work %A% has actually done.',
    lie: 'A claim by %A% against %B% on a quantum meruit is a claim for the whole contract price, whether or not %A% has finished the work.',
    rule: 'Quantum meruit means “as much as is earned”: the claim is for a reasonable sum for what has actually been done.',
    slip: 'Took quantum meruit to mean the whole price.',
    slipWhy: 'The claim is limited to the value of the work done.',
  },
  {
    truth: '%A%, who abandons halfway an indivisible lump-sum contract with %B% without any fault of %B%, cannot claim on a quantum meruit for the part done.',
    lie: '%A%, who abandons halfway an indivisible lump-sum contract with %B% without any fault of %B%, can claim on a quantum meruit for the part done.',
    rule: 'Quantum meruit is available to the party not in default; a party who abandons an indivisible contract without fault of the other cannot claim for the part done.',
    slip: 'Let the party in default claim.',
    slipWhy: 'The remedy protects the innocent party, not the one who broke an entire contract.',
  },
  {
    truth: 'When %B% wrongfully prevents %A% from completing the work, %A% may claim on a quantum meruit for the work already done.',
    lie: 'When %B% wrongfully prevents %A% from completing the work, %A% can claim nothing for the work already done, because the contract was never completed.',
    rule: 'Where one party prevents the other from completing performance, the party not in default may claim a reasonable sum for the work done.',
    slip: 'Required completion even when the other party prevented it.',
    slipWhy: 'The party who caused the non-completion cannot rely on it to avoid paying for work done.',
  },
  {
    truth: 'Where a contract is divisible and %B% has enjoyed the benefit of the part %A% performed, %A% can claim payment for that part.',
    lie: 'Where a contract is divisible and %B% has enjoyed the benefit of the part %A% performed, %A% can claim nothing until every part is performed.',
    rule: 'Under a divisible contract, a party who has performed a part, the benefit of which the other has enjoyed, may claim a reasonable sum for that part.',
    slip: 'Treated a divisible contract as entire.',
    slipWhy: 'Each part of a divisible contract can be paid for when its benefit has been received.',
  },
];

export const tfQuantumMeruitTemplate = tfTemplate({
  id: 'L06.tf-quantum-meruit',
  conceptId: 'c5',
  difficulty: 'easy',
  pairs: QM_PAIRS,
  slots: firmSlots,
  hints: ['Quantum meruit pays a party not in default for what has been earned.'],
});

// ---------------------------------------------------------------- c6: specific performance and injunction

export const REMEDY = {
  sp: 'Specific performance',
  inj: 'Injunction',
  dam: 'Damages only',
  qm: 'A claim on quantum meruit',
} as const;
type Remedy = keyof typeof REMEDY;

interface RemedyCase {
  text: string;
  remedy: Remedy;
  key: Remedy;
  why: Record<Remedy, string>;
}

const QM_WHY = 'Quantum meruit pays for work done; here the question is about a promise not yet performed.';

export const REMEDY_CASES: readonly RemedyCase[] = [
  {
    text: '%A% agreed to sell a particular plot of land to %B% and received part of the price, but now refuses to sign the sale deed. %B% wants the land itself.',
    remedy: 'sp',
    key: 'dam',
    why: { sp: '', inj: 'An injunction restrains an act; here the buyer needs a positive act, the sale deed.', dam: 'Each plot of land is unique, so money is not a true substitute; the court may order the sale deed to be signed.', qm: QM_WHY },
  },
  {
    text: '%A% agreed to sell %B% a rare eighteenth-century painting, the only one of its kind, and now refuses to hand it over. %B% wants the painting itself.',
    remedy: 'sp',
    key: 'dam',
    why: { sp: '', inj: 'An injunction restrains an act; here the buyer needs the painting handed over.', dam: 'A unique article cannot be bought elsewhere, so the court may order its delivery.', qm: QM_WHY },
  },
  {
    text: '%A%, a well-known singer, agreed to sing only at the auditorium of %B% during the festival season and not to sing anywhere else in that season. %A% has now agreed to sing at a rival hall during the season, and %B% wants to stop this.',
    remedy: 'inj',
    key: 'sp',
    why: { sp: 'A court will not compel a person to sing, as the contract depends on personal skill; it can only restrain breach of the negative promise.', inj: '', dam: 'The promise not to sing elsewhere can be enforced by restraining its breach.', qm: QM_WHY },
  },
  {
    text: '%A% let a shop to %B%, a chemist, promising not to let any other part of the same building to another chemist. %A% is about to let a shop in the building to a rival chemist, and %B% wants to stop this.',
    remedy: 'inj',
    key: 'dam',
    why: { sp: 'Nothing positive is to be done; the promise is not to let to a rival.', inj: '', dam: 'The breach has not yet happened and can be prevented by restraining it.', qm: QM_WHY },
  },
  {
    text: '%A%, a portrait painter, agreed to paint a portrait of %B% for a fee and now refuses. %B% asks the court to order %A% to paint it.',
    remedy: 'dam',
    key: 'sp',
    why: { sp: 'A contract that depends on the personal skill of a party is not specifically enforced.', inj: 'There is no negative promise to restrain.', dam: '', qm: QM_WHY },
  },
];

export const mcqEquitableRemedyTemplate: Template<McqQuestion> = {
  ...meta('L06.mcq-equitable-remedy', 'c6', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const c = rng.pick(REMEDY_CASES);
    const slots = peopleSlots(rng);
    const errors = (Object.keys(REMEDY) as Remedy[])
      .filter((r) => r !== c.remedy)
      .map((r) => err(REMEDY[r], `Chose ${REMEDY[r].toLowerCase()}.`, c.why[r], r === c.key ? true : undefined));
    return mcqBody(rng, {
      prompt: rich(`${fill(c.text, slots)} Which remedy is the court most likely to grant to ${slots.B}?`),
      conventions: [ICA, 'The Specific Relief Act, 1963 governs specific performance and injunctions.'],
      hints: ['Specific performance orders a positive act; an injunction restrains an act.', 'A contract that depends on personal skill is not specifically enforced.'],
      working: [{ title: 'The remedy', text: `${REMEDY[c.remedy]}.` }],
      explanation:
        c.remedy === 'sp'
          ? 'The subject matter is unique, so the court may order the party in breach to perform the promise.'
          : c.remedy === 'inj'
            ? 'The promise is a negative one, so the court can restrain its breach by an injunction.'
            : 'Performance depends on personal skill, so the court will not order it; the remedy is compensation in money.',
      correct: REMEDY[c.remedy],
      errors,
    });
  },
  verify(q) {
    const scenario = q.prompt.text.replace(/ Which remedy is the court most likely to grant to .+\?$/, '');
    const c = REMEDY_CASES.find((x) => fills(x.text, scenario));
    return c !== undefined && mcqOk(q, REMEDY[c.remedy]);
  },
};

export const EQUITABLE_PAIRS: readonly TfPair[] = [
  {
    truth: 'A court will not order %A%, an artist, to specifically perform a promise to paint a portrait of %B%, because the contract depends on the personal skill of %A%.',
    lie: 'A court will order %A%, an artist, to specifically perform a promise to paint a portrait of %B%, because every contract can be specifically enforced.',
    rule: 'A contract so dependent on the personal qualifications of a party that the court cannot enforce its material terms is not specifically enforced; the remedy is damages.',
    slip: 'Thought every contract can be specifically enforced.',
    slipWhy: 'Contracts that depend on personal skill are an established exception.',
  },
  {
    truth: 'An injunction is an order of the court restraining %A% from doing an act that %A% promised %B% not to do.',
    lie: 'An injunction is an order of the court directing %A% to pay %B% the loss caused by the breach.',
    rule: 'An injunction restrains a party from doing an act, typically one it promised not to do; money for the loss is damages, a different remedy.',
    slip: 'Confused an injunction with damages.',
    slipWhy: 'An injunction stops an act; it does not award money.',
  },
  {
    truth: 'Where %A% refuses to complete the sale of a particular plot of land to %B%, the court may order %A% to execute the sale deed.',
    lie: 'Where %A% refuses to complete the sale of a particular plot of land to %B%, the only remedy of %B% is damages, as a court never orders a party to perform a contract.',
    rule: 'Specific performance is a court order to carry out the promise itself, and is typically granted for contracts to transfer land or unique articles.',
    slip: 'Thought damages are the only remedy for breach.',
    slipWhy: 'For land and unique articles the court may order performance itself.',
  },
  {
    truth: 'A court will not order specific performance of the promise of %A% to manage the hotel of %B% for five years, because that would need continuous supervision by the court.',
    lie: 'A court will order specific performance of the promise of %A% to manage the hotel of %B% for five years, and will supervise the management throughout.',
    rule: 'A contract whose performance involves a continuous duty that the court cannot supervise is not specifically enforced.',
    slip: 'Ignored the limits on what a court can supervise.',
    slipWhy: 'Courts do not order performance that they would have to oversee day by day.',
  },
];

export const tfEquitableRemediesTemplate = tfTemplate({
  id: 'L06.tf-equitable-remedies',
  conceptId: 'c6',
  difficulty: 'medium',
  pairs: EQUITABLE_PAIRS,
  slots: peopleSlots,
  hints: ['Specific performance orders a positive act; an injunction restrains one. Think about which contracts a court will not order to be performed.'],
  conventions: [ICA, 'The Specific Relief Act, 1963 governs specific performance and injunctions.'],
});

// ---------------------------------------------------------------- c7: rescission and compensation

export const numRescissionTemplate: Template<NumericQuestion> = {
  ...meta('L06.num-rescission-compensation', 'c7', 'numeric', 'complex', 4),
  generate(rng): Body<NumericQuestion> | null {
    const s = drawSale(rng);
    const { made, due } = pickDates(rng);
    const market = s.price + s.g.step * rng.int(2, 12);
    const value = s.price * s.qty;
    const advance = Math.round((value * rng.int(10, 30)) / 100 / 1000) * 1000;
    if (advance <= 0) return null;
    const diff = (market - s.price) * s.qty;
    const answer = advance + diff;
    return numericBody({
      prompt: rich(
        `On ${dayText(made)}, ${s.B} agreed to buy ${qtyText(s.qty)} ${s.g.units} of ${s.g.name} from ${s.S} at ${rupees(s.price)} per ${s.g.unit}, delivery on ${dayText(due)}, and paid ${rupees(advance)} in advance. ${s.S} failed to deliver on ${dayText(due)}. ${s.B} rightly rescinded the contract that day and bought the same quantity in the market at ${rupees(market)} per ${s.g.unit}, the market price on ${dayText(due)}. How much can ${s.B} recover in all from ${s.S}?`,
      ),
      conventions: [ICA, 'No other loss arose.', WHOLE_ANSWER],
      hints: ['Rescission frees the buyer and entitles it to its money back.', 'Section 75: a party who rightly rescinds is also entitled to compensation for the damage.'],
      working: [
        { title: 'Compensation', text: `(${rupees(market)} - ${rupees(s.price)}) × ${qtyText(s.qty)} = ${rupees(diff)}` },
        { title: 'Add the advance', text: `${rupees(advance)} + ${rupees(diff)} = ${rupees(answer)}` },
      ],
      explanation: `Rescinding does not cost ${s.B} the claim: under Section 75 a party who rightly rescinds is entitled to compensation, and the advance paid for goods never delivered comes back too, ${rupees(answer)} in all.`,
      answer,
      errors: [
        err(advance, 'Thought rescinding gives up the claim to compensation.', 'Section 75 says a person who rightly rescinds a contract is entitled to compensation for damage sustained through its non-fulfilment.', true),
        err(diff, 'Left out the advance.', 'Money paid for goods that were never delivered must be returned once the contract is rescinded.'),
        err(advance + market * s.qty, 'Took the whole cost of the substitute goods.', 'The buyer would have paid the contract price anyway; only the extra is a loss.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const [price, advance, market] = rupeesIn(t);
    const qty = readQty(t);
    if (price === undefined || advance === undefined || market === undefined) return false;
    return Math.abs(q.answer - advance - qty * (market - price)) < 1e-6 && /rightly rescinded/.test(t);
  },
};

export const RESCISSION_PAIRS: readonly TfPair[] = [
  {
    truth: 'When %B% rightly rescinds the contract because of the breach by %A%, %B% is entitled to compensation for the damage sustained through its non-fulfilment.',
    lie: 'When %B% rightly rescinds the contract because of the breach by %A%, %B% gives up all claim to compensation for the damage.',
    rule: 'Under Section 75, a person who rightly rescinds a contract is entitled to compensation for any damage sustained through the non-fulfilment of the contract.',
    slip: 'Thought rescission and compensation cannot go together.',
    slipWhy: 'Section 75 expressly gives compensation to the party who rightly rescinds.',
  },
  {
    truth: 'After %B% rightly rescinds the contract because of the breach by %A%, %B% need not perform the promises of %B% still due under it.',
    lie: 'After %B% rightly rescinds the contract because of the breach by %A%, %B% must still perform the promises of %B% still due under it.',
    rule: 'Rescission puts an end to the contract, so the innocent party is released from its own remaining obligations.',
    slip: 'Kept the innocent party bound after rescission.',
    slipWhy: 'Once the contract is put to an end, the promises under it no longer have to be performed.',
  },
  {
    truth: 'For a breach by %A%, the remedies open to %B% include rescission, damages, a sum named in the contract, quantum meruit, specific performance and injunction.',
    lie: 'For a breach by %A%, the only remedy open to %B% is a suit for damages.',
    rule: 'The aggrieved party may rescind, sue for damages or the named sum, claim on a quantum meruit, or seek specific performance or an injunction, as the facts allow.',
    slip: 'Thought damages are the only remedy.',
    slipWhy: 'The law offers several remedies, and the right one depends on the facts.',
  },
];

export const tfRescissionTemplate = tfTemplate({
  id: 'L06.tf-rescission',
  conceptId: 'c7',
  difficulty: 'medium',
  pairs: RESCISSION_PAIRS,
  slots: firmSlots,
  hints: ['Recall what Section 75 gives a party who rightly rescinds.'],
});

// ---------------------------------------------------------------- c7: short note on remedies

const NOTE_PROMPTS = [
  (s: Slots) => `${s.A} has broken a contract with ${s.B}. Briefly explain the remedies the law offers ${s.B}.`,
  () => 'Explain the remedies available to the aggrieved party when a contract is broken.',
  (s: Slots) => `${s.B} asks what can be done now that ${s.A} has broken their contract. Write a short note on the remedies for breach of contract.`,
];

const NOTE_STEPS: [RegExp, string][] = [
  [/^Rescission:/, 'Rescission: the aggrieved party may treat the contract as ended and is freed from its own obligations; under Section 75, a party who rightly rescinds is entitled to compensation for the damage sustained through non-fulfilment.'],
  [/^Damages under Section 73:/, 'Damages under Section 73: compensation for loss arising naturally in the usual course of things, or known to both parties when contracting to be likely to result; nothing for remote or indirect loss, and the means of remedying the loss are taken into account.'],
  [/^Sum named under Section 74:/, 'Sum named under Section 74: where the contract names a sum payable on breach, reasonable compensation not exceeding that sum, whether it is called liquidated damages or a penalty.'],
  [/^Quantum meruit:/, 'Quantum meruit: a reasonable sum for work done, open to the party not in default, for example where the other party prevents completion or the agreement is found void.'],
  [/^Specific performance and injunction:/, 'Specific performance and injunction: the court may order the party in breach to perform the promise itself (as for land or a unique article), or restrain it from breaking a negative promise.'],
];

export const longRemediesNoteTemplate: Template<LongQuestion> = {
  ...meta('L06.long-remedies-note', 'c7', 'long', 'medium', 5),
  generate(rng): Body<LongQuestion> {
    const slots = firmSlots(rng);
    return {
      prompt: rich(rng.pick(NOTE_PROMPTS)(slots)),
      conventions: [ICA],
      hints: ['Five remedies: rescission, damages, a sum named, quantum meruit, and the court orders of specific performance and injunction.'],
      working: [{ title: 'Plan the answer', text: 'One short paragraph per remedy, each with its section where the Contract Act gives one.' }],
      explanation: 'The remedy depends on the facts: money for loss, release from the contract, payment for work done, or a court order to perform or to refrain.',
      steps: NOTE_STEPS.map(([, text]) => ({ text, marks: 1 })),
    };
  },
  verify(q) {
    return q.steps.length === NOTE_STEPS.length && q.steps.every((s, i) => s.marks === 1 && (NOTE_STEPS[i]?.[0].test(s.text) ?? false)) && stepMarks(q) === q.marks;
  },
};

export const remediesTemplates: Template[] = [
  numStipulatedSumTemplate,
  mcqSection74Template,
  tfSection74Template,
  setPenaltyClauseTemplate,
  mcqQuantumMeruitTemplate,
  numQuantumMeruitTemplate,
  tfQuantumMeruitTemplate,
  mcqEquitableRemedyTemplate,
  tfEquitableRemediesTemplate,
  numRescissionTemplate,
  tfRescissionTemplate,
  longRemediesNoteTemplate,
] as Template[];

