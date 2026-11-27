/**
 * A06 multiple-choice wording shared by the stand-alone templates and the sets: the effect of a
 * rectification on the net profit, the effect of an error on the trial balance, and the balance of the
 * Profit and Loss Adjustment Account.
 */
import type { CommonError, EntryLine } from '@/content/types';
import { AC, nextYearOf, profitEffect, suspenseIn, type BuiltError } from './A06.errors';
import { err, rupees, sumOf } from './A06.shared';

// ---------------------------------------------------------------- effect on the net profit

export const NO_PROFIT_EFFECT = 'No effect on the net profit';
export const profitPhrase = (n: number) => (n === 0 ? NO_PROFIT_EFFECT : n > 0 ? `Net profit increases by ${rupees(n)}` : `Net profit decreases by ${rupees(-n)}`);
/** The same effect seen from the error: a rectification that raises profit means the error understated it. */
export const errorPhrase = (n: number) => (n === 0 ? NO_PROFIT_EFFECT : n > 0 ? `Net profit was understated by ${rupees(n)}` : `Net profit was overstated by ${rupees(-n)}`);

/**
 * The amount by which the rectification corrects an account (the smallest line outside Suspense A/c): what a
 * learner who wrongly sees an effect would take as its size.
 */
export const correctionAmount = (rect: EntryLine[]) => Math.min(...rect.filter((l) => l.account !== AC.suspense).map((l) => l.amount));

/** Count of nominal-account lines in a rectification. */
const nominalLines = (rect: EntryLine[]) => rect.filter((l) => profitEffect([l]) !== 0).length;

/** Wrong options for the effect of rectifying `e` on the net profit, worded by `phrase`. */
export function profitErrors(e: BuiltError, phrase: (n: number) => string): CommonError<string>[] {
  const n = profitEffect(e.rectify);
  const viaSuspense = suspenseIn(e.rectify) !== 0;
  if (n === 0) {
    const c = correctionAmount(e.rectify);
    return [
      err(phrase(c), 'Treated the correction as a change in profit.', 'Only personal, real or suspense accounts are touched; no income or expense account changes, so the profit does not.', true),
      err(phrase(-c), 'Treated the correction as a loss.', 'Only personal, real or suspense accounts are touched; no income or expense account changes, so the profit does not.'),
      err(phrase(2 * c), 'Counted both sides of the correction as profit.', 'Neither side of the entry is an income or expense account.'),
    ];
  }
  return [
    err(phrase(-n), 'Read the effect the wrong way round.', 'A rectification that credits an income or expense account raises the profit; one that debits it lowers the profit. The error had the opposite effect.', true),
    err(NO_PROFIT_EFFECT, viaSuspense ? 'Thought a correction through Suspense A/c does not touch the profit.' : 'Thought the correction only moves an amount between accounts.', 'An income or expense account is corrected, so the profit changes.'),
    nominalLines(e.rectify) === 2 && e.group !== 'principle'
      ? err(phrase(n / 2), 'Counted only one of the two nominal accounts.', 'Both nominal accounts were wrong, so the profit moves by twice the amount.')
      : err(phrase(2 * n), 'Doubled the effect.', 'One nominal account is corrected once, so the profit moves by that amount once.'),
  ];
}

// ---------------------------------------------------------------- effect on the trial balance

export const TB_AGREES = 'It does not affect the agreement of the trial balance';
export const tbPhrase = (u: number) =>
  u === 0 ? TB_AGREES : u > 0 ? `The debit total exceeds the credit total by ${rupees(u)}` : `The credit total exceeds the debit total by ${rupees(-u)}`;

/** Wrong options for the effect of `e` on the trial balance; `u` is the suspense line of its rectification. */
export function tbErrors(e: BuiltError): CommonError<string>[] {
  const u = suspenseIn(e.rectify);
  if (u === 0) {
    const c = correctionAmount(e.rectify);
    return [
      err(tbPhrase(c), 'Thought every error shows up in the trial balance.', 'Equal debits and credits were posted, so the totals still agree even though accounts are wrong.', true),
      err(tbPhrase(-c), 'Thought every error shows up in the trial balance.', 'Equal debits and credits were posted, so the totals still agree even though accounts are wrong.'),
      err(tbPhrase(2 * c), 'Counted both accounts as wrong on the same side.', 'One account was debited and one credited with the same amount, so the totals agree.'),
    ];
  }
  const once = e.key === 'receipt-wrong-side' || e.key === 'payment-wrong-side';
  return [
    once
      ? err(tbPhrase(u / 2), 'Counted a posting on the wrong side once.', 'The right posting is missing and a wrong one is present, so that side is out by twice the amount.', true)
      : err(tbPhrase(-u), 'Read the difference on the wrong side.', 'Work out which side received too much or too little and compare the totals.', true),
    once ? err(tbPhrase(-u), 'Read the difference on the wrong side.', 'Work out which side received too much or too little and compare the totals.') : err(tbPhrase(2 * u), 'Doubled the difference.', 'The posting is on the right side; it is wrong only by the amount shown.'),
    err(TB_AGREES, 'Thought the error does not upset the trial balance.', 'Only one side of the entry is wrong (or the two sides differ), so the totals cannot agree.'),
  ];
}

// ---------------------------------------------------------------- Profit and Loss Adjustment Account

export const plaPhrase = (n: number) =>
  n > 0 ? `Debit balance of ${rupees(n)}, transferred to the debit of Capital A/c` : `Credit balance of ${rupees(-n)}, transferred to the credit of Capital A/c`;
const plaToPl = (n: number) =>
  n > 0 ? `Debit balance of ${rupees(n)}, transferred to this year’s Profit and Loss Account` : `Credit balance of ${rupees(-n)}, transferred to this year’s Profit and Loss Account`;

/** Signed Profit and Loss Adjustment A/c line of a next-year entry (debit positive). */
export const plaIn = (rect: EntryLine[]) => sumOf(rect.filter((l) => l.account === AC.pla).map((l) => (l.side === 'dr' ? l.amount : -l.amount)));

/** Net debit of Profit and Loss Adjustment A/c when `errors` are rectified in the next year. */
export const plaNet = (errors: BuiltError[]) => sumOf(errors.map((e) => plaIn(nextYearOf(e.rectify))));

export function plaErrors(errors: BuiltError[]): CommonError<string>[] {
  const n = plaNet(errors);
  const withoutSuspense = sumOf(errors.filter((e) => suspenseIn(e.rectify) === 0).map((e) => plaIn(nextYearOf(e.rectify))));
  const out: CommonError<string>[] = [
    err(plaPhrase(-n), 'Read the balance on the wrong side.', 'A debit to Profit and Loss Adjustment A/c is a loss of last year that lowers the capital; a credit is a gain that raises it.', true),
    err(plaToPl(n), 'Treated last year’s correction as this year’s profit or loss.', 'Last year’s profit is already in the capital, so the balance goes to Capital A/c, not to this year’s Profit and Loss Account.'),
  ];
  if (withoutSuspense !== 0 && withoutSuspense !== n) {
    out.push(err(plaPhrase(withoutSuspense), 'Left out the errors rectified through the Suspense Account.', 'A one-sided error in a nominal account also goes through Profit and Loss Adjustment A/c in the next year.'));
  }
  for (const e of errors.filter((x) => x.group === 'wrong-book')) {
    const half = n - plaIn(nextYearOf(e.rectify)) / 2;
    if (half !== 0) out.push(err(plaPhrase(half), 'Counted only one of the two nominal accounts in the wrong-book error.', 'Sales A/c and Purchases A/c were both wrong, so the adjustment is twice the amount.'));
  }
  return out;
}
