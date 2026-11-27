/**
 * A06 theory templates: multiple choice, true/false with reason and long answers on the types of
 * errors, their effect on the trial balance, one-sided and two-sided errors, the Suspense Account, the
 * stages of rectification, the Profit and Loss Adjustment Account and the effect on profit. Verdicts and
 * answers are rebuilt from the printed error by the netting rules of A06.check.ts.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { accountsTouched, profitChange, readError, rectifyFrom, trialBalanceGap } from './A06.check';
import { ERROR_PREFIX, NEXT_YEAR_WHY, errorLineOf } from './A06.entries';
import { TYPE_NAME, buildError, buildErrors, isOneSided, keysOf, nextYearOf, profitEffect, suspenseIn, type BuiltError, type Ctx, type ErrorType } from './A06.errors';
import { errorTable, readTable } from './A06.numeric';
import { errorPhrase, plaErrors, plaNet, plaPhrase, profitErrors, profitPhrase, tbErrors, tbPhrase } from './A06.options';
import { NEXT_YEAR_LISTS } from './A06.sets';
import {
  AFTER_TB,
  FY_END,
  NEXT_YEAR,
  NO_DEPRECIATION,
  STOCK_RIGHT,
  err,
  linesText,
  longTemplate,
  mcqBody,
  mcqOk,
  meta,
  optionText,
  pickFirm,
  pickYear,
  reversed,
  rupees,
  sumOf,
  tfTemplate,
  yearEnd,
  type Body,
  type Firm,
  type TfItem,
} from './A06.shared';

const ALONE = 'Apart from this error, the books are correct.';

const NOT_DISCLOSED = keysOf('two-sided', 'principle', 'book-amount', 'wrong-book', 'compensating');
const DISCLOSED = keysOf('casting', 'posting', 'mixed');
const ONE_SIDED = keysOf('casting', 'posting');
const TWO_SIDED_ACCOUNTS = keysOf('two-sided', 'principle', 'book-amount', 'wrong-book', 'mixed');
const TYPED = ['omit-sale', 'omit-purchase', 'receipt-wrong-person', 'sale-wrong-person', 'sale-book-amount', 'purchase-book-amount', ...keysOf('principle'), 'compensating', 'casting', ...keysOf('posting')];
const NO_COMPENSATING = keysOf('two-sided', 'principle', 'book-amount', 'wrong-book', 'casting', 'posting', 'mixed');
const NOMINAL_ONE_SIDED = ['casting', 'expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted'];

const freshCtx = (f: Firm): Ctx => ({ used: new Set(), owner: f.owner });

/** Build an error from `keys`, retrying a few times on an awkward draw. */
function errorFrom(rng: Rng, keys: readonly string[], ctx: Ctx): BuiltError | null {
  for (let i = 0; i < 5; i++) {
    const e = buildError(rng, keys, ctx);
    if (e !== null) return e;
  }
  return null;
}

/** Build an error from a scenario not yet in `seen`, so no two options of one question tell the same story. */
function freshError(rng: Rng, keys: readonly string[], ctx: Ctx, seen: Set<string>): BuiltError | null {
  const left = keys.filter((k) => !seen.has(k));
  if (left.length === 0) return null;
  const e = errorFrom(rng, left, ctx);
  if (e !== null) seen.add(e.key);
  return e;
}

// ---------------------------------------------------------------- c2: does it affect the trial balance?

export const mcqTrialBalanceTemplate: Template<McqQuestion> = {
  ...meta('A06.mcq-affects-trial-balance', 'c2', 'mcq', 'easy', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const f = pickFirm(rng);
    const e = errorFrom(rng, rng.bool() ? NOT_DISCLOSED : DISCLOSED, freshCtx(f));
    if (e === null) return null;
    const u = suspenseIn(e.rectify);
    return mcqBody(rng, {
      prompt: rich(`The error below was made in the books of ${f.firm}. What is its effect on the trial balance?\n\n${ERROR_PREFIX}${e.text}`),
      conventions: [ALONE],
      hints: ['Write what should have been posted and what was posted.', 'Compare the total debits and total credits actually posted.'],
      working: [{ title: 'Rectifying entry', text: `${linesText(e.rectify)}${u === 0 ? ': no Suspense A/c, so the trial balance agrees.' : `: Suspense A/c ${u > 0 ? 'Dr' : 'Cr'} ${rupees(Math.abs(u))}.`}` }],
      explanation: u === 0 ? 'Equal debits and credits were posted, so the trial balance still agrees even though the books are wrong.' : `${tbPhrase(u)}. The difference is what the rectifying entry takes out of Suspense A/c.`,
      correct: tbPhrase(u),
      errors: tbErrors(e),
    });
  },
  verify(q) {
    const r = readError(errorLineOf(q.prompt.text));
    return r !== null && mcqOk(q, tbPhrase(-trialBalanceGap(r)));
  },
};

// ---------------------------------------------------------------- c2: which error is (not) disclosed?

export const mcqDisclosedTemplate: Template<McqQuestion> = {
  ...meta('A06.mcq-disclosed-by-trial-balance', 'c2', 'mcq', 'easy', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const f = pickFirm(rng);
    const askNot = rng.bool();
    const ctx = freshCtx(f);
    const rightKeys = askNot ? NOT_DISCLOSED : DISCLOSED;
    const keyWrong = askNot ? keysOf('mixed') : keysOf('book-amount', 'wrong-book');
    const otherWrong = askNot ? ONE_SIDED : keysOf('two-sided', 'principle');
    const seen = new Set<string>();
    const right = freshError(rng, rightKeys, ctx, seen);
    const trap = freshError(rng, keyWrong, ctx, seen);
    const w1 = freshError(rng, otherWrong, ctx, seen);
    const w2 = freshError(rng, otherWrong, ctx, seen);
    if (!right || !trap || !w1 || !w2) return null;
    const errors: CommonError<string>[] = askNot
      ? [
          err(trap.text, 'Took an error in two accounts as one the trial balance cannot show.', 'The amounts posted to the two accounts do not balance, so the totals differ.', true),
          err(w1.text, 'Chose an error in one account only.', 'A wrong posting to one account makes the totals differ.'),
          err(w2.text, 'Chose an error in one account only.', 'A wrong posting to one account makes the totals differ.'),
        ]
      : [
          trap.group === 'wrong-book'
            ? err(trap.text, 'Took an entry in the wrong book as an error the trial balance shows.', 'Equal amounts went to a debit and a credit, though to the wrong accounts, so the totals still agree.', true)
            : err(trap.text, 'Took a wrong figure in both accounts as an error the trial balance shows.', 'The same wrong figure went to the debit and the credit, so the totals still agree.', true),
          err(w1.text, 'Chose an error with equal debits and credits.', 'Equal debits and credits keep the totals equal, however wrong the accounts.'),
          err(w2.text, 'Chose an error with equal debits and credits.', 'Equal debits and credits keep the totals equal, however wrong the accounts.'),
        ];
    return mcqBody(rng, {
      prompt: rich(`Which of these errors in the books of ${f.firm} will ${askNot ? 'not be disclosed' : 'be disclosed'} by the trial balance?`),
      conventions: ['Each error is the only error in the books.'],
      hints: ['For each error, add up what was posted to the debit and to the credit.', 'The trial balance shows an error only when those totals differ.'],
      working: [{ title: 'The answer', text: `${right.text} Rectification: ${linesText(right.rectify)}.` }],
      explanation: askNot
        ? 'In the error chosen, equal debits and credits were posted, so the trial balance agrees and cannot reveal it.'
        : 'In the error chosen, the debits and credits posted are unequal, so the trial balance does not agree.',
      correct: right.text,
      errors,
    });
  },
  verify(q) {
    const askNot = /will not be disclosed by the trial balance\?$/.test(q.prompt.text);
    const shows = (text: string) => {
      const r = readError(text);
      return r === null ? undefined : trialBalanceGap(r) !== 0;
    };
    const fits = q.options.filter((o) => shows(o.text) === !askNot);
    return q.options.every((o) => shows(o.text) !== undefined) && fits.length === 1 && fits[0]?.id === q.answer && mcqOk(q, optionText(q, q.answer));
  },
};

// ---------------------------------------------------------------- c1: type of error

const TYPE_ORDER: ErrorType[] = ['omission', 'commission', 'principle', 'compensating'];

/** Why a wrong classification does not fit, for each actual type. */
function typeSlip(actual: ErrorType, chosen: ErrorType): CommonError<string> {
  const key = (actual === 'principle' && chosen === 'commission') || (actual === 'commission' && chosen === 'omission') || (actual === 'omission' && chosen === 'commission') || (actual === 'compensating' && chosen === 'commission');
  const why: Record<ErrorType, string> = {
    omission: 'The transaction was recorded; nothing was left out of the books.',
    commission:
      actual === 'principle'
        ? 'The amount went to an account of a different class, which breaks a principle of accounting; a slip within the same class would be commission.'
        : actual === 'omission'
          ? 'The transaction, or one side of it, was left out rather than posted wrongly.'
          : 'Two errors cancel each other’s effect on the trial balance, which makes them compensating errors.',
    principle: 'No capital and revenue items, or business and private items, were confused; it is a clerical slip.',
    compensating: 'There is a single error here, so nothing is cancelled out.',
  };
  const mistake: Record<ErrorType, string> = {
    omission: 'Called it an error of omission.',
    commission: 'Called it an error of commission.',
    principle: 'Called it an error of principle.',
    compensating: 'Called it a compensating error.',
  };
  return err(TYPE_NAME[chosen], mistake[chosen], why[chosen], key ? true : undefined);
}

export const mcqTypeTemplate: Template<McqQuestion> = {
  ...meta('A06.mcq-type-of-error', 'c1', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const f = pickFirm(rng);
    const e = errorFrom(rng, rng.bool(0.2) ? ['compensating'] : TYPED, freshCtx(f));
    if (e === null || e.type === null) return null;
    const actual = e.type;
    return mcqBody(rng, {
      prompt: rich(`Classify the error below, made in the books of ${f.firm}.\n\n${ERROR_PREFIX}${e.text}`),
      conventions: [],
      hints: ['Was anything left out? Was a wrong amount, account, side or total used? Was a capital or private item treated as revenue (or the reverse)?', 'Do two errors cancel each other?'],
      working: [{ title: 'Classify', text: `${TYPE_NAME[actual]}.` }],
      explanation: TYPE_REASON[actual],
      correct: TYPE_NAME[actual],
      errors: TYPE_ORDER.filter((t) => t !== actual).map((t) => typeSlip(actual, t)),
    });
  },
  verify(q) {
    const r = readError(errorLineOf(q.prompt.text));
    return r !== null && r.type !== null && mcqOk(q, TYPE_NAME[r.type]) && q.options.length === 4;
  },
};

export const TYPE_REASON: Record<ErrorType, string> = {
  omission: 'A transaction left out of the books, wholly or in part, is an error of omission.',
  commission: 'A transaction recorded with a wrong amount, account, side or total, within the right class of account, is an error of commission.',
  principle: 'Recording an item in the wrong class of account, such as a capital item as revenue or a private payment as a business expense, is an error of principle.',
  compensating: 'Errors whose effects cancel each other in the trial balance are compensating errors.',
};

// ---------------------------------------------------------------- c3: one-sided or two-sided

export const mcqOneSidedTemplate: Template<McqQuestion> = {
  ...meta('A06.mcq-one-sided-or-two-sided', 'c3', 'mcq', 'easy', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const f = pickFirm(rng);
    const askOne = rng.bool();
    const ctx = freshCtx(f);
    const seen = new Set<string>();
    const right = freshError(rng, askOne ? ONE_SIDED : TWO_SIDED_ACCOUNTS, ctx, seen);
    const trap = freshError(rng, askOne ? keysOf('mixed') : ['receipt-wrong-side', 'payment-wrong-side'], ctx, seen);
    const others = askOne ? keysOf('two-sided', 'principle', 'wrong-book') : ['casting', 'sale-not-posted', 'purchase-not-posted', 'expense-posted-twice', 'expense-not-posted'];
    const w1 = freshError(rng, others, ctx, seen);
    const w2 = freshError(rng, others, ctx, seen);
    if (!right || !trap || !w1 || !w2) return null;
    const errors = askOne
      ? [
          err(trap.text, 'Took an error that upsets the trial balance as one-sided.', 'It upsets the trial balance, but two accounts are wrong, so it is two-sided.', true),
          err(w1.text, 'Chose an error in two accounts.', 'Both accounts named in the error were posted wrongly.'),
          err(w2.text, 'Chose an error in two accounts.', 'Both accounts named in the error were posted wrongly.'),
        ]
      : [
          err(trap.text, 'Took a posting on the wrong side as two-sided.', 'Only one account is wrong, even though it is out by twice the amount.', true),
          err(w1.text, 'Chose an error in one account only.', 'Only one account was posted wrongly; the other side was right.'),
          err(w2.text, 'Chose an error in one account only.', 'Only one account was posted wrongly; the other side was right.'),
        ];
    return mcqBody(rng, {
      prompt: rich(`Which of these errors in the books of ${f.firm} is a ${askOne ? 'one-sided' : 'two-sided'} error?`),
      conventions: [],
      hints: ['For each error, ask how many accounts were posted wrongly.', 'A one-sided error affects one account only; a two-sided error affects two or more.'],
      working: [{ title: 'The answer', text: `${right.text} Rectification: ${linesText(right.rectify)}.` }],
      explanation: askOne
        ? 'In the error chosen only one account was posted wrongly; the other side of the transaction was right.'
        : 'In the error chosen two or more accounts are wrong, so the correction touches each of them.',
      correct: right.text,
      errors,
    });
  },
  verify(q) {
    const askOne = /is a one-sided error\?$/.test(q.prompt.text);
    const one = (text: string) => {
      const r = readError(text);
      return r === null ? undefined : accountsTouched(r).length === 1;
    };
    const fits = q.options.filter((o) => one(o.text) === askOne);
    return q.options.every((o) => one(o.text) !== undefined) && fits.length === 1 && fits[0]?.id === q.answer && mcqOk(q, optionText(q, q.answer));
  },
};

// ---------------------------------------------------------------- c5: how the error is rectified at each stage

type Stage = 'before-tb' | 'after-tb' | 'next-year';
const STAGE_WHEN: Record<Stage, string> = {
  'before-tb': 'before preparing the trial balance',
  'after-tb': 'after preparing the trial balance, whose difference was placed in a Suspense Account, but before the final accounts',
  'next-year': 'in the next year, after the final accounts were prepared with a balance in the Suspense Account',
};

const noteText = (l: { account: string; side: 'dr' | 'cr'; amount: number }) => `No journal entry: post ${rupees(l.amount)} to the ${l.side === 'dr' ? 'debit' : 'credit'} of ${l.account} with a note`;
const journalText = (lines: { account: string; side: 'dr' | 'cr'; amount: number }[]) => `Journal entry: ${linesText(lines)}`;

export const mcqStageTemplate: Template<McqQuestion> = {
  ...meta('A06.mcq-rectification-stage', 'c5', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const f = pickFirm(rng);
    const e = errorFrom(rng, NOMINAL_ONE_SIDED, freshCtx(f));
    if (e === null) return null;
    const stage = rng.pick<Stage>(['before-tb', 'after-tb', 'next-year']);
    const own = e.rectify.find((l) => l.account !== 'Suspense A/c');
    if (own === undefined) return null;
    const note = noteText(own);
    const same = journalText(e.rectify);
    const next = journalText(nextYearOf(e.rectify));
    const rev = journalText(reversed(e.rectify));
    const REV = err(rev, 'Corrected in the wrong direction.', `${own.account} is short on the ${own.side === 'dr' ? 'debit' : 'credit'} side, so it is ${own.side === 'dr' ? 'debited' : 'credited'}.`);
    const byStage: Record<Stage, { correct: string; errors: CommonError<string>[]; why: string }> = {
      'before-tb': {
        correct: note,
        why: 'Before the trial balance there is no Suspense A/c; a one-sided error is put right in the account itself, with a note.',
        errors: [
          err(same, 'Used Suspense A/c before any trial balance was drawn up.', 'Before the trial balance there is no Suspense A/c; a one-sided error is put right in the account itself.', true),
          err(next, 'Used Suspense A/c and Profit and Loss Adjustment A/c before the trial balance.', 'Before the trial balance there is no Suspense A/c, and Profit and Loss Adjustment A/c is used only after the final accounts are prepared.'),
          err(rev, 'Used Suspense A/c before the trial balance, and corrected in the wrong direction.', `Before the trial balance there is no Suspense A/c, and ${own.account} is short on the ${own.side === 'dr' ? 'debit' : 'credit'} side, so it is ${own.side === 'dr' ? 'debited' : 'credited'}.`),
        ],
      },
      'after-tb': {
        correct: same,
        why: 'The difference is already in Suspense A/c, so a journal entry corrects the account and clears the Suspense A/c.',
        errors: [
          err(note, 'Put the error right only in the account.', 'The difference sits in Suspense A/c, so a journal entry through it is needed to clear it.', true),
          err(next, 'Used Profit and Loss Adjustment A/c before the final accounts.', 'The year is still open, so the nominal account itself is corrected.'),
          REV,
        ],
      },
      'next-year': {
        correct: next,
        why: NEXT_YEAR_WHY,
        errors: [
          err(same, 'Used the nominal account as if the year were still open.', NEXT_YEAR_WHY, true),
          err(note, 'Put the error right only in the account.', 'Last year’s books are closed; a journal entry in the new year is needed.'),
          err(rev, 'Corrected in the wrong direction and used the nominal account.', NEXT_YEAR_WHY),
        ],
      },
    };
    const s = byStage[stage];
    return mcqBody(rng, {
      prompt: rich(`${f.firm} finds the error below ${STAGE_WHEN[stage]}. How is it rectified?\n\n${ERROR_PREFIX}${e.text}`),
      conventions: [stage === 'next-year' ? NEXT_YEAR : stage === 'after-tb' ? AFTER_TB : 'The error was found before the trial balance was prepared.'],
      hints: ['Is the error one-sided?', 'Has a trial balance been drawn up, and have the final accounts been prepared?'],
      working: [{ title: 'Stage', text: s.why }],
      explanation: `${s.why} So: ${s.correct}.`,
      correct: s.correct,
      errors: s.errors,
    });
  },
  verify(q) {
    const r = readError(errorLineOf(q.prompt.text));
    if (r === null || accountsTouched(r).length !== 1) return false;
    const stage = (Object.keys(STAGE_WHEN) as Stage[]).find((k) => q.prompt.text.includes(` ${STAGE_WHEN[k]}. How is it rectified?`));
    if (stage === undefined) return false;
    const same = rectifyFrom(r, 'same-year');
    const own = same.find((l) => l.account !== 'Suspense A/c');
    if (own === undefined) return false;
    const expected = stage === 'before-tb' ? noteText(own) : stage === 'after-tb' ? journalText(same) : journalText(rectifyFrom(r, 'next-year'));
    return mcqOk(q, expected);
  },
};

// ---------------------------------------------------------------- c7: effect on the net profit

export const mcqProfitTemplate: Template<McqQuestion> = {
  ...meta('A06.mcq-effect-on-profit', 'c7', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const f = pickFirm(rng);
    const e = errorFrom(rng, NO_COMPENSATING, freshCtx(f));
    if (e === null) return null;
    const ofError = rng.bool();
    const phrase = ofError ? errorPhrase : profitPhrase;
    const n = profitEffect(e.rectify);
    return mcqBody(rng, {
      prompt: rich(`The error below is found in the books of ${f.firm} before the final accounts are prepared. ${ofError ? 'What was the effect of the error on the net profit?' : 'What is the effect of rectifying it on the net profit?'}\n\n${ERROR_PREFIX}${e.text}`),
      conventions: [AFTER_TB, NO_DEPRECIATION, STOCK_RIGHT],
      hints: ['Write the rectifying entry.', 'Only its income and expense accounts matter: a credit to one raises the profit, a debit lowers it.', 'The error had the opposite effect to its rectification.'],
      working: [{ title: 'Rectifying entry', text: `${linesText(e.rectify)}: ${profitPhrase(n).toLowerCase()} on rectification.` }],
      explanation: n === 0 ? 'The rectifying entry touches no income or expense account, so the profit is not affected.' : `Rectifying the error ${n > 0 ? 'raises' : 'lowers'} the net profit by ${rupees(Math.abs(n))}, so the error had ${n > 0 ? 'understated' : 'overstated'} the profit by the same amount.`,
      correct: phrase(n),
      errors: profitErrors(e, phrase),
    });
  },
  verify(q) {
    const r = readError(errorLineOf(q.prompt.text));
    if (r === null) return false;
    const phrase = q.prompt.text.includes('effect of the error on the net profit?') ? errorPhrase : profitPhrase;
    return mcqOk(q, phrase(profitChange(r)));
  },
};

// ---------------------------------------------------------------- c6: Profit and Loss Adjustment Account

export const mcqPlaTemplate: Template<McqQuestion> = {
  ...meta('A06.mcq-pl-adjustment-balance', 'c6', 'mcq', 'complex', 2, 2),
  generate(rng): Body<McqQuestion> | null {
    const f = pickFirm(rng);
    const y = pickYear(rng);
    const errors = buildErrors(rng, rng.shuffle(NEXT_YEAR_LISTS).slice(0, 4), f.owner);
    if (errors === null) return null;
    const n = plaNet(errors);
    if (n === 0) return null;
    return mcqBody(rng, {
      prompt: rich(
        `The final accounts of ${f.firm} for the year ended ${yearEnd(y)} were prepared with a balance in the Suspense Account. In the next year the errors below are found and rectified. What is the balance of the Profit and Loss Adjustment Account, and how is it closed?`,
        [errorTable(errors)],
      ),
      conventions: [NEXT_YEAR, NO_DEPRECIATION, STOCK_RIGHT, FY_END],
      hints: ['Write each rectifying entry, replacing every nominal account by Profit and Loss Adjustment A/c.', 'Personal and real accounts, and Suspense A/c, are corrected directly.'],
      working: [
        { title: 'Rectifying entries', text: errors.map((e, i) => `(${String.fromCharCode(97 + i)}) ${linesText(nextYearOf(e.rectify))}`).join('\n') },
        { title: 'Balance', text: plaPhrase(n) },
      ],
      explanation: `The nominal corrections leave Profit and Loss Adjustment A/c with a ${n > 0 ? 'debit' : 'credit'} balance of ${rupees(Math.abs(n))}. It is last year’s ${n > 0 ? 'loss' : 'gain'}, so it is transferred to Capital A/c.`,
      correct: plaPhrase(n),
      errors: plaErrors(errors),
    });
  },
  verify(q) {
    const rs = readTable(q.prompt.tables?.[0]);
    if (rs === null) return false;
    const n = sumOf(rs.flatMap((r) => rectifyFrom(r, 'next-year')).filter((l) => l.account === 'Profit and Loss Adjustment A/c').map((l) => (l.side === 'dr' ? l.amount : -l.amount)));
    return n !== 0 && q.conventions.includes(NO_DEPRECIATION) && q.conventions.includes(STOCK_RIGHT) && mcqOk(q, plaPhrase(n));
  },
};

// ---------------------------------------------------------------- true/false

/** 'In the books of Arora Garments: <error> <claim>' → [error, claim]. */
function split(statement: string, claims: RegExp): [string, RegExpExecArray] | null {
  const m = /^In the books of [^:]+: (.+)$/.exec(statement);
  if (m === null) return null;
  const rest = m[1] ?? '';
  const c = claims.exec(rest);
  if (c === null) return null;
  return [rest.slice(0, c.index).trimEnd(), c];
}

const TB_REASON = (e: BuiltError): string => {
  const u = suspenseIn(e.rectify);
  if (u !== 0) return `The amounts posted to the debit and the credit are unequal, so the totals of the trial balance differ by ${rupees(Math.abs(u))}.`;
  if (e.key === 'omit-sale' || e.key === 'omit-purchase') return 'The transaction was left out altogether, so neither total of the trial balance is affected.';
  if (e.key === 'compensating') return 'The two errors cancel each other, so the totals of the trial balance still agree.';
  return 'Equal amounts were posted to the debit and the credit, though not in the right accounts or for the right figure, so the totals still agree.';
};

export const tfTrialBalanceTemplate = tfTemplate({
  id: 'A06.tf-trial-balance',
  conceptId: 'c2',
  difficulty: 'easy',
  hints: ['Compare the debits and credits actually posted.'],
  make(rng, f, truth): TfItem | null {
    const e = errorFrom(rng, rng.bool() ? NOT_DISCLOSED : DISCLOSED, freshCtx(f));
    if (e === null) return null;
    const affects = suspenseIn(e.rectify) !== 0;
    const claimAffects = truth ? affects : !affects;
    return {
      statement: `In the books of ${f.firm}: ${e.text} This error ${claimAffects ? 'affects' : 'does not affect'} the agreement of the trial balance.`,
      answer: truth,
      reason: TB_REASON(e),
      mistake: affects ? 'Thought the error leaves the totals equal.' : 'Thought every error shows up in the trial balance.',
      why: affects ? 'Only one side is wrong, or the two sides differ, so the totals cannot agree.' : 'A trial balance checks only that debits equal credits; equal wrong postings pass unnoticed.',
      working: `Rectification: ${linesText(e.rectify)}${affects ? ', through Suspense A/c' : ', without Suspense A/c'}.`,
    };
  },
  judge(statement) {
    const s = split(statement, /This error (affects|does not affect) the agreement of the trial balance\.$/);
    if (s === null) return undefined;
    const r = readError(s[0]);
    if (r === null) return undefined;
    return (trialBalanceGap(r) !== 0) === (s[1][1] === 'affects');
  },
});

const ARTICLE: Record<ErrorType, string> = {
  omission: 'an error of omission',
  commission: 'an error of commission',
  principle: 'an error of principle',
  compensating: 'a compensating error',
};

export const tfTypesTemplate = tfTemplate({
  id: 'A06.tf-types-of-errors',
  conceptId: 'c1',
  difficulty: 'easy',
  hints: ['Was something left out, posted wrongly, put in the wrong class of account, or cancelled by another error?'],
  make(rng, f, truth): TfItem | null {
    const e = errorFrom(rng, rng.bool(0.15) ? ['compensating'] : TYPED, freshCtx(f));
    if (e === null || e.type === null) return null;
    const actual = e.type;
    const claim = truth ? actual : rng.pick(TYPE_ORDER.filter((t) => t !== actual));
    return {
      statement: `In the books of ${f.firm}: ${e.text} This is ${ARTICLE[claim]}.`,
      answer: truth,
      reason: truth ? TYPE_REASON[actual] : `It is ${ARTICLE[actual]}, not ${ARTICLE[claim]}. ${TYPE_REASON[actual]}`,
      mistake: truth ? `Did not recognise ${ARTICLE[actual]}.` : `Took ${ARTICLE[actual]} for ${ARTICLE[claim]}.`,
      why: TYPE_REASON[actual],
      working: `Classify: ${ARTICLE[actual]}.`,
    };
  },
  judge(statement) {
    const s = split(statement, /This is (an error of omission|an error of commission|an error of principle|a compensating error)\.$/);
    if (s === null) return undefined;
    const r = readError(s[0]);
    if (r === null || r.type === null) return undefined;
    return ARTICLE[r.type] === s[1][1];
  },
});

export const tfOneSidedTemplate = tfTemplate({
  id: 'A06.tf-one-or-two-sided',
  conceptId: 'c3',
  difficulty: 'easy',
  hints: ['Count the accounts that were posted wrongly.'],
  make(rng, f, truth): TfItem | null {
    const e = errorFrom(rng, rng.bool() ? ONE_SIDED : TWO_SIDED_ACCOUNTS, freshCtx(f));
    if (e === null) return null;
    const one = isOneSided(e.rectify);
    const claimOne = truth ? one : !one;
    const wrong = [...new Set(e.rectify.filter((l) => l.account !== 'Suspense A/c').map((l) => l.account))];
    return {
      statement: `In the books of ${f.firm}: ${e.text} This is a ${claimOne ? 'one-sided' : 'two-sided'} error.`,
      answer: truth,
      reason: one
        ? `Only ${wrong[0] ?? ''} is wrong, so the correction touches one account and its other side goes to Suspense A/c.`
        : `${wrong.join(' and ')} are wrong, so the correction touches more than one account.`,
      mistake: one ? 'Took the error as two-sided because the transaction has two sides.' : e.group === 'mixed' ? 'Took an error that upsets the trial balance as one-sided.' : 'Looked at only one of the accounts.',
      why: one ? 'Only one account was posted wrongly; the other side was right.' : 'More than one account was posted wrongly, so the error is two-sided.',
      working: `Rectification: ${linesText(e.rectify)}.`,
    };
  },
  judge(statement) {
    const s = split(statement, /This is a (one-sided|two-sided) error\.$/);
    if (s === null) return undefined;
    const r = readError(s[0]);
    if (r === null) return undefined;
    return (accountsTouched(r).length === 1) === (s[1][1] === 'one-sided');
  },
});

export const tfSuspenseTemplate = tfTemplate({
  id: 'A06.tf-suspense',
  conceptId: 'c4',
  difficulty: 'medium',
  hints: ['The difference is placed on the side of the trial balance that is short.', 'Only errors that upset the trial balance go through Suspense A/c.'],
  make(rng, f, truth): TfItem | null {
    const x = rupees(rng.step(500, 25000, 100));
    const form = rng.pick(['side', 'side', 'error', 'error', 'close'] as const);
    if (form === 'side') {
      const short = rng.pick(['debit', 'credit'] as const);
      const other = short === 'debit' ? 'credit' : 'debit';
      const placed = truth ? short : other;
      return {
        statement: `The ${short} total of the trial balance of ${f.firm} is ${x} less than the ${other} total. The difference is placed on the ${placed} side of a Suspense Account.`,
        answer: truth,
        reason: `The difference makes up the side that is short, so a short ${short} side gives Suspense A/c a ${short} balance of ${x}.`,
        mistake: truth ? 'Put the difference on the side that is larger.' : 'Put the difference on the side that is larger.',
        why: 'The Suspense Account is opened on the side that is short, to make the totals agree.',
        working: `The ${short} side is short by ${x}, so Suspense A/c is opened with a ${short} balance.`,
      };
    }
    if (form === 'close') {
      return truth
        ? {
            statement: `${f.firm} places the difference of ${x} in its trial balance in a Suspense Account. The account is closed once every error that upset the trial balance has been rectified.`,
            answer: true,
            reason: 'Each rectification of an error that upset the trial balance passes through Suspense A/c, so once all are found its balance is nil.',
            mistake: 'Thought the Suspense Account stays open for good.',
            why: 'It is a temporary account that holds the difference only until the errors are found.',
            working: 'Every one-sided correction clears part of the difference.',
          }
        : {
            statement: `Opening a Suspense Account for a difference of ${x} in the trial balance of ${f.firm} corrects the errors that caused it.`,
            answer: false,
            reason: 'A Suspense Account only holds the difference so that the trial balance agrees; the errors stay in the books until each is found and rectified.',
            mistake: 'Took the Suspense Account as a remedy for the errors.',
            why: 'It only parks the difference; every error still has to be traced.',
            working: 'Suspense A/c makes the totals agree but leaves every wrong account as it is.',
          };
    }
    const e = errorFrom(rng, truth ? DISCLOSED : NOT_DISCLOSED, freshCtx(f));
    if (e === null) return null;
    const through = suspenseIn(e.rectify) !== 0;
    return {
      statement: `After the trial balance of ${f.firm} is prepared, this error is found: ${e.text} It is rectified through the Suspense Account.`,
      answer: truth,
      reason: through ? `The error upset the trial balance, so its rectification passes through Suspense A/c: ${linesText(e.rectify)}.` : `Equal debits and credits were posted, so the trial balance was not upset and Suspense A/c is not used: ${linesText(e.rectify)}.`,
      mistake: through ? 'Thought the error leaves the trial balance in agreement.' : 'Thought every error found after the trial balance goes through Suspense A/c.',
      why: 'Only errors that upset the agreement of the trial balance pass through Suspense A/c.',
      working: `Rectification: ${linesText(e.rectify)}.`,
    };
  },
  judge(statement) {
    const side = /^The (debit|credit) total of the trial balance of .+? is ₹ [\d,]+ less than the (debit|credit) total\. The difference is placed on the (debit|credit) side of a Suspense Account\.$/.exec(statement);
    if (side) return side[1] !== side[2] ? side[3] === side[1] : undefined;
    if (/^.+ places the difference of ₹ [\d,]+ in its trial balance in a Suspense Account\. The account is closed once every error that upset the trial balance has been rectified\.$/.test(statement)) return true;
    if (/^Opening a Suspense Account for a difference of ₹ [\d,]+ in the trial balance of .+ corrects the errors that caused it\.$/.test(statement)) return false;
    const m = /^After the trial balance of .+? is prepared, this error is found: (.+) It is rectified through the Suspense Account\.$/.exec(statement);
    if (m === null) return undefined;
    const r = readError(m[1] ?? '');
    return r === null ? undefined : trialBalanceGap(r) !== 0;
  },
});

export const tfStageTemplate = tfTemplate({
  id: 'A06.tf-rectification-stage',
  conceptId: 'c6',
  difficulty: 'medium',
  hints: ['After the final accounts, only nominal accounts give way to Profit and Loss Adjustment A/c.', 'Before the trial balance there is no Suspense A/c.'],
  make(rng, f, truth): TfItem | null {
    const form = rng.pick(['pla', 'pla', 'note', 'note', 'capital'] as const);
    if (form === 'capital') {
      const x = rupees(rng.step(1000, 40000, 100));
      const side = rng.pick(['debit', 'credit'] as const);
      return truth
        ? {
            statement: `The Profit and Loss Adjustment Account of ${f.firm} shows a ${side} balance of ${x}. It is transferred to the capital account.`,
            answer: true,
            reason: 'The account collects corrections of last year’s profit, which has already been added to the capital, so its balance goes to the capital account.',
            mistake: 'Thought the balance belongs to this year’s profit.',
            why: 'The corrections relate to a year already closed into capital.',
            working: `A ${side} balance is ${side === 'debit' ? 'a loss of last year, deducted from' : 'a gain of last year, added to'} the capital.`,
          }
        : {
            statement: `The Profit and Loss Adjustment Account of ${f.firm} shows a ${side} balance of ${x}. It is carried forward to the next year in the same account.`,
            answer: false,
            reason: 'The balance corrects last year’s profit, which is already in the capital, so it is transferred to the capital account at once.',
            mistake: 'Treated the adjustment account like an asset or liability.',
            why: 'It is closed to the capital account; nothing is carried forward in it.',
            working: 'Profit and Loss Adjustment A/c is closed to Capital A/c.',
          };
    }
    if (form === 'pla') {
      const nominal = truth;
      const e = errorFrom(rng, nominal ? [...NOMINAL_ONE_SIDED, ...keysOf('principle')] : ['sale-not-posted', 'purchase-not-posted', 'receipt-wrong-side', 'payment-wrong-side', 'receipt-wrong-person', 'sale-wrong-person'], freshCtx(f));
      if (e === null) return null;
      const next = nextYearOf(e.rectify);
      return {
        statement: `${f.firm} finds this error after the final accounts for last year were prepared: ${e.text} It is rectified through Profit and Loss Adjustment A/c.`,
        answer: truth,
        reason: nominal ? `A nominal account is involved, and it was closed to last year’s Profit and Loss Account, so Profit and Loss Adjustment A/c takes its place: ${linesText(next)}.` : `No nominal account is involved; personal accounts and Suspense A/c are corrected directly: ${linesText(next)}.`,
        mistake: nominal ? 'Corrected the nominal account as if last year were still open.' : 'Thought every error of last year goes through Profit and Loss Adjustment A/c.',
        why: 'Only nominal accounts give way to Profit and Loss Adjustment A/c in the next year.',
        working: `Next-year entry: ${linesText(next)}.`,
      };
    }
    const one = truth;
    const e = errorFrom(rng, one ? ONE_SIDED : keysOf('two-sided', 'principle'), freshCtx(f));
    if (e === null) return null;
    return {
      statement: `${f.firm} finds this error before preparing its trial balance: ${e.text} It is put right by a note in the account concerned, without a journal entry.`,
      answer: truth,
      reason: one ? 'Only one account is wrong and no Suspense A/c exists yet, so the account is corrected directly with a note.' : `Two accounts are wrong, so a journal entry is needed even before the trial balance: ${linesText(e.rectify)}.`,
      mistake: one ? 'Thought every correction needs a journal entry.' : 'Treated a two-sided error like a one-sided one.',
      why: 'Before the trial balance, only a one-sided error is put right without a journal entry.',
      working: one ? 'One-sided error, no trial balance yet: corrected in the account itself.' : `Two-sided error: ${linesText(e.rectify)}.`,
    };
  },
  judge(statement) {
    if (/^The Profit and Loss Adjustment Account of .+ shows a (debit|credit) balance of ₹ [\d,]+\. It is transferred to the capital account\.$/.test(statement)) return true;
    if (/^The Profit and Loss Adjustment Account of .+ shows a (debit|credit) balance of ₹ [\d,]+\. It is carried forward to the next year in the same account\.$/.test(statement)) return false;
    const pla = /^.+? finds this error after the final accounts for last year were prepared: (.+) It is rectified through Profit and Loss Adjustment A\/c\.$/.exec(statement);
    if (pla) {
      const r = readError(pla[1] ?? '');
      return r === null ? undefined : rectifyFrom(r, 'next-year').some((l) => l.account === 'Profit and Loss Adjustment A/c');
    }
    const note = /^.+? finds this error before preparing its trial balance: (.+) It is put right by a note in the account concerned, without a journal entry\.$/.exec(statement);
    if (note) {
      const r = readError(note[1] ?? '');
      return r === null ? undefined : accountsTouched(r).length === 1;
    }
    return undefined;
  },
});

export const tfProfitTemplate = tfTemplate({
  id: 'A06.tf-effect-on-profit',
  conceptId: 'c7',
  difficulty: 'medium',
  conventions: [AFTER_TB, NO_DEPRECIATION, STOCK_RIGHT],
  hints: ['Write the rectifying entry and look only at its income and expense accounts.'],
  make(rng, f, truth): TfItem | null {
    const e = errorFrom(rng, NO_COMPENSATING, freshCtx(f));
    if (e === null) return null;
    const n = profitEffect(e.rectify);
    let claim: number;
    if (truth) claim = n;
    else if (n === 0) claim = rng.bool() ? e.amount : -e.amount;
    else claim = rng.bool() ? -n : 0;
    const claimText = claim === 0 ? 'will not change the net profit' : `will ${claim > 0 ? 'raise' : 'reduce'} the net profit by ${rupees(Math.abs(claim))}`;
    return {
      statement: `In the books of ${f.firm}: ${e.text} Rectifying this error ${claimText}.`,
      answer: truth,
      reason: `The rectifying entry is ${linesText(e.rectify)}; ${n === 0 ? 'it touches no income or expense account, so the profit does not change' : n > 0 ? `its nominal side raises the profit by ${rupees(n)}` : `its nominal side lowers the profit by ${rupees(-n)}`}.`,
      mistake: n === 0 ? 'Treated a correction between personal, real or suspense accounts as a change in profit.' : claim === 0 && !truth ? 'Thought the correction does not touch the profit.' : 'Read the effect the wrong way round.',
      why: 'A credit to an income or expense account raises the profit; a debit lowers it; other accounts leave it alone.',
      working: `Rectification: ${linesText(e.rectify)}.`,
    };
  },
  judge(statement) {
    const s = split(statement, /Rectifying this error (will not change the net profit|will (raise|reduce) the net profit by ₹ ([\d,]+))\.$/);
    if (s === null) return undefined;
    const r = readError(s[0]);
    if (r === null) return undefined;
    const claim = s[1][2] === undefined ? 0 : (s[1][2] === 'raise' ? 1 : -1) * Number((s[1][3] ?? '').replace(/,/g, ''));
    return profitChange(r) === claim;
  },
});

// ---------------------------------------------------------------- long answers

export const longTypesTemplate = longTemplate({
  id: 'A06.long-types-of-errors',
  conceptId: 'c1',
  difficulty: 'easy',
  prompts: [
    (f) => `The accountant of ${f.firm} explains to ${f.owner} the kinds of errors that can creep into the books. Describe the four types of errors, with an example of each.`,
    (f) => `What are the different types of errors in accounts? Explain each with an example from the books of ${f.firm}.`,
  ],
  steps: [
    'Errors of omission: a transaction is left out of the books wholly (not recorded at all) or partly (recorded in the book of original entry but not posted to one account); for example, a credit sale not recorded at all.',
    'Errors of commission: a transaction is recorded with a wrong amount, in the wrong account of the right class, on the wrong side, or with a wrong total or balance; for example, the sales book undercast.',
    'Errors of principle: an item is recorded in the wrong class of account, against the principles of accounting, such as capital expenditure treated as revenue or a private payment treated as a business expense; for example, furniture bought debited to Purchases A/c.',
    'Compensating errors: two or more errors whose effects cancel each other, so the trial balance still agrees; for example, the purchases book and the sales book both undercast by the same amount.',
  ],
  checks: [/^Errors of omission: .*wholly.*partly/, /^Errors of commission: .*wrong amount/, /^Errors of principle: .*capital expenditure/, /^Compensating errors: .*cancel/],
  hints: ['Take the four types in turn: omission, commission, principle, compensating.'],
  working: 'Four types, each with its meaning and one example.',
  explanation: 'Errors are of omission, commission or principle, and two or more of them may compensate each other; only some of them upset the trial balance.',
});

export const longNotDisclosedTemplate = longTemplate({
  id: 'A06.long-errors-not-disclosed',
  conceptId: 'c2',
  difficulty: 'medium',
  prompts: [
    (f) => `The trial balance of ${f.firm} agrees, and ${f.owner} concludes that the books are free from errors. Explain four kinds of errors that a trial balance does not disclose.`,
    (f) => `"A trial balance that agrees is not proof that the books are correct." Explain with four kinds of errors, using the books of ${f.firm} for examples.`,
  ],
  steps: [
    'Errors of principle: an item is recorded in the wrong class of account, such as a capital expense debited to a revenue account; the debit and the credit are still equal.',
    'Errors of complete omission: a transaction left out of the books altogether touches neither the debit total nor the credit total.',
    'Compensating errors: two or more errors cancel each other, such as an excess debit in one account offset by an equal excess credit in another.',
    'Errors of commission that keep both sides equal: posting to the wrong account on the right side, or entering a wrong amount in the book of original entry so that both accounts carry the same wrong figure.',
  ],
  checks: [/^Errors of principle: .*capital.*revenue/, /^Errors of complete omission: /, /^Compensating errors: .*cancel/, /^Errors of commission .*wrong account.*book of original entry/],
  hints: ['A trial balance checks only that total debits equal total credits.', 'Think of errors that change debits and credits by equal amounts, or not at all.'],
  working: 'Four kinds of error, each with why the totals still agree.',
  explanation: 'A trial balance proves only that debits equal credits; errors of principle, complete omissions, compensating errors and some errors of commission leave the totals equal.',
});

export const longStagesTemplate = longTemplate({
  id: 'A06.long-stages-of-rectification',
  conceptId: 'c5',
  difficulty: 'medium',
  prompts: [
    (f) => `Errors are found in the books of ${f.firm} at different times of the year. Explain how errors are rectified at each stage.`,
    (f) => `Explain how the rectification of errors in the books of ${f.firm} differs before the trial balance, after the trial balance, and after the final accounts.`,
  ],
  steps: [
    'Before the trial balance: a one-sided error is put right by posting the amount on the correct side of the account concerned, with a note, without a journal entry; a two-sided error needs a journal entry.',
    'After the trial balance but before the final accounts: the difference has been placed in a Suspense Account, so a one-sided error is rectified by a journal entry whose other side is Suspense A/c; a two-sided error by a journal entry between the accounts concerned.',
    'After the final accounts, in the next year: nominal accounts have been closed, so Profit and Loss Adjustment A/c is used in their place; personal and real accounts and Suspense A/c are corrected directly.',
    'Closing: the balance of Profit and Loss Adjustment A/c is transferred to the capital account, and Suspense A/c closes once every error that upset the trial balance has been rectified.',
  ],
  checks: [/^Before the trial balance: .*note.*without a journal entry/, /^After the trial balance but before the final accounts: .*Suspense/, /^After the final accounts, in the next year: .*Profit and Loss Adjustment/, /^Closing: .*capital/],
  hints: ['Three stages: before the trial balance, after it, and after the final accounts.'],
  working: 'Three stages and how the accounts are closed afterwards.',
  explanation: 'Before the trial balance one-sided errors need no journal entry; after it they go through Suspense A/c; after the final accounts nominal accounts give way to Profit and Loss Adjustment A/c, which is closed to capital.',
});

export const longSuspenseTemplate = longTemplate({
  id: 'A06.long-suspense-account',
  conceptId: 'c4',
  difficulty: 'medium',
  prompts: [
    (f) => `The trial balance of ${f.firm} does not agree and the accountant opens a Suspense Account. Explain what a Suspense Account is and how it is used.`,
    (f) => `${f.owner} asks whether opening a Suspense Account has corrected the errors in the books of ${f.firm}. Explain the nature and use of a Suspense Account.`,
  ],
  steps: [
    'Meaning: a Suspense Account is a temporary account that holds the difference in the trial balance so that the trial balance agrees and the final accounts can be prepared.',
    'Opening: the difference is placed on the side of the trial balance that is short, so a short debit side gives Suspense A/c a debit balance.',
    'Clearing: as each error that upset the trial balance is found, its rectifying entry passes through Suspense A/c, which closes once all such errors are rectified.',
    'Limits: it is not a remedy for errors; errors that do not upset the trial balance never pass through it, and any balance not traced by the year end is carried forward until the errors are found.',
  ],
  checks: [/^Meaning: .*temporary account/, /^Opening: .*short/, /^Clearing: .*closes/, /^Limits: .*not a remedy/],
  hints: ['Cover what it is, which side it is opened on, how it is cleared and what it cannot do.'],
  working: 'Four points: meaning, opening, clearing, limits.',
  explanation: 'A Suspense Account is a temporary home for the difference in the trial balance; it is cleared as the errors that caused the difference are rectified, and it corrects nothing by itself.',
});

export const theoryTemplates: Template[] = [
  mcqTrialBalanceTemplate,
  mcqDisclosedTemplate,
  mcqTypeTemplate,
  mcqOneSidedTemplate,
  mcqStageTemplate,
  mcqProfitTemplate,
  mcqPlaTemplate,
  tfTrialBalanceTemplate,
  tfTypesTemplate,
  tfOneSidedTemplate,
  tfSuspenseTemplate,
  tfStageTemplate,
  tfProfitTemplate,
  longTypesTemplate,
  longNotDisclosedTemplate,
  longStagesTemplate,
  longSuspenseTemplate,
];

