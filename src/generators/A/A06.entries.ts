/**
 * A06 entry templates: the rectifying entry for one error, in the same year after the trial balance
 * (through Suspense A/c where the trial balance was upset) or in the next year after the final accounts
 * (through Profit and Loss Adjustment A/c for nominal accounts). Each `verify` reads the error back from
 * the prompt and rebuilds the entry by netting, independent of the hand-written rectification.
 */
import type { CommonError, Difficulty, EntryLine, EntryQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { readError, rectifyFrom } from './A06.check';
import { AC, NOMINAL_ACCOUNTS, buildError, keysOf, nextYearOf, suspenseIn, touchesAsset, touchesNominal, type BuiltError } from './A06.errors';
import {
  AFTER_TB,
  FY_END,
  NEXT_YEAR,
  NO_DEPRECIATION,
  WHOLE,
  entryBody,
  entryOk,
  err,
  linesText,
  meta,
  pickFirm,
  pickYear,
  reversed,
  rupees,
  yearEnd,
  type Body,
} from './A06.shared';

export const ERROR_PREFIX = 'Error: ';

/** The printed error of a single-error prompt. */
export function errorLineOf(prompt: string): string {
  return prompt.split('\n').find((l) => l.startsWith(ERROR_PREFIX))?.slice(ERROR_PREFIX.length) ?? '';
}

/** One sentence on what the error did to the trial balance, from the suspense line of the rectification. */
export function trialBalanceNote(rect: EntryLine[]): string {
  const u = suspenseIn(rect);
  if (u === 0) return 'Equal debits and credits were posted, so the trial balance was not affected and Suspense A/c is not used.';
  return u > 0
    ? `The error made the debit total of the trial balance exceed the credit total by ${rupees(u)}, so Suspense A/c holds a credit balance of ${rupees(u)}; it is debited now.`
    : `The error made the credit total of the trial balance exceed the debit total by ${rupees(-u)}, so Suspense A/c holds a debit balance of ${rupees(-u)}; it is credited now.`;
}

/** Nominal accounts in a rectification, for the next-year note. */
const nominalIn = (rect: EntryLine[]) => [...new Set(rect.filter((l) => NOMINAL_ACCOUNTS.has(l.account)).map((l) => l.account))];

/** Conventions of a next-year entry: depreciation is ruled out wherever the entry corrects a fixed asset. */
export const nextYearConventions = (answer: EntryLine[]) => [NEXT_YEAR, ...(touchesAsset(answer) ? [NO_DEPRECIATION] : []), FY_END, WHOLE];

export const NEXT_YEAR_WHY ='Nominal accounts were closed to last year’s Profit and Loss Account, so in the next year Profit and Loss Adjustment A/c takes their place.';

/** Slips for the next-year entry: using the nominal accounts as if the year were still open is the key. */
export function nextYearSlips(e: BuiltError, answer: EntryLine[]): CommonError<EntryLine[]>[] {
  // With no nominal account the entry is the same in either year, and so are its slips.
  if (!touchesNominal(e.rectify)) return e.slips;
  return [
    err(e.rectify, 'Used the nominal account as if the year were still open.', NEXT_YEAR_WHY, true),
    err(reversed(answer), 'Corrected in the wrong direction.', 'Each account is put right on the side where it is short; Profit and Loss Adjustment A/c takes the side of the nominal account it replaces.'),
    ...e.slips.map((s) => err(nextYearOf(s.value), s.mistake, s.why)),
  ];
}

/** Accounts worth offering: the answer's, every slip's, and the usual suspects. */
export function offered(e: BuiltError, extra: string[] = []): string[] {
  return [...new Set([...e.slips.flatMap((s) => s.value.map((l) => l.account)), AC.suspense, AC.cash, AC.pla, ...extra])];
}

interface EntrySpec {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  keys: string[];
  stage: 'same-year' | 'next-year';
  hints: string[];
  version?: number;
}

function entryTemplate(p: EntrySpec): Template<EntryQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'entry', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<EntryQuestion> | null {
      const f = pickFirm(rng);
      const y = pickYear(rng);
      const e = buildError(rng, p.keys, { used: new Set(), owner: f.owner });
      if (e === null) return null;
      const next = p.stage === 'next-year';
      if (next && !touchesNominal(e.rectify)) return null;
      const answer = next ? nextYearOf(e.rectify) : e.rectify;
      const intro = next
        ? `The final accounts of ${f.firm} for the year ended ${yearEnd(y)} have been prepared. During the next year the error below is found. Pass the journal entry to rectify it.`
        : `The trial balance of ${f.firm} on ${yearEnd(y)} did not agree. Pass the journal entry to rectify the error below.`;
      const working = [
        { title: 'Effect on the trial balance', text: trialBalanceNote(e.rectify) },
        ...(next ? [{ title: 'Nominal accounts', text: `${nominalIn(e.rectify).join(', ')}: replaced by Profit and Loss Adjustment A/c. ${NEXT_YEAR_WHY}` }] : []),
        { title: 'Rectifying entry', text: linesText(answer) },
      ];
      return entryBody(rng, {
        prompt: rich(`${intro}\n\n${ERROR_PREFIX}${e.text}`),
        conventions: next ? nextYearConventions(answer) : [AFTER_TB, FY_END, WHOLE],
        hints: p.hints,
        working,
        explanation: `${trialBalanceNote(e.rectify)}${next ? ` ${NEXT_YEAR_WHY}` : ''} The rectifying entry is ${linesText(answer)}.`,
        answer,
        narration: `Being the error in the books rectified${next ? ' through Profit and Loss Adjustment A/c' : ''}.`,
        distractors: offered(e),
        errors: next ? nextYearSlips(e, answer) : e.slips,
      });
    },
    verify(q) {
      const r = readError(errorLineOf(q.prompt.text));
      if (r === null) return false;
      const next = q.conventions.includes(NEXT_YEAR);
      if (next === q.conventions.includes(AFTER_TB)) return false;
      const expected = rectifyFrom(r, next ? 'next-year' : 'same-year');
      // A next-year correction to a fixed asset must say how depreciation is treated.
      if (next && expected.some((l) => ['Furniture A/c', 'Machinery A/c', 'Buildings A/c', 'Office Equipment A/c'].includes(l.account)) && !q.conventions.includes(NO_DEPRECIATION)) return false;
      return entryOk(q, expected);
    },
  };
}

export const entryTwoSidedTemplate = entryTemplate({
  id: 'A06.entry-two-sided',
  conceptId: 'c5',
  difficulty: 'easy',
  keys: keysOf('two-sided'),
  stage: 'same-year',
  hints: ['Write down what should have been posted and what was posted.', 'Debit the account that is short of a debit (or carries a wrong credit) and credit the other.'],
});

export const entryPrincipleTemplate = entryTemplate({
  id: 'A06.entry-error-of-principle',
  conceptId: 'c5',
  difficulty: 'easy',
  keys: keysOf('principle'),
  stage: 'same-year',
  hints: ['Which account should have been debited or credited: an asset, an expense, drawings?', 'Move the amount out of the wrong account into the right one; the other party was posted correctly.'],
});

export const entryBookAmountTemplate = entryTemplate({
  id: 'A06.entry-wrong-figure-in-book',
  conceptId: 'c5',
  difficulty: 'medium',
  keys: keysOf('book-amount'),
  stage: 'same-year',
  hints: ['Both accounts were posted from the subsidiary book with the same wrong figure.', 'Correct both accounts by the difference only.'],
  version: 2,
});

export const entryWrongBookTemplate = entryTemplate({
  id: 'A06.entry-wrong-book',
  conceptId: 'c5',
  difficulty: 'medium',
  keys: [...keysOf('wrong-book'), ...keysOf('compensating')],
  stage: 'same-year',
  hints: ['Compare what should have been posted with what was posted, account by account.', 'An entry in the wrong book can leave the party’s account wrong by twice the amount.'],
  version: 2,
});

export const entryCastingTemplate = entryTemplate({
  id: 'A06.entry-casting',
  conceptId: 'c4',
  difficulty: 'easy',
  keys: keysOf('casting'),
  stage: 'same-year',
  hints: ['The subsidiary book’s total is posted to one ledger account; the parties were posted one by one and are right.', 'Only that ledger account is wrong, so the other side is Suspense A/c.'],
  version: 2,
});

export const entryPostingTemplate = entryTemplate({
  id: 'A06.entry-one-sided-posting',
  conceptId: 'c4',
  difficulty: 'medium',
  keys: keysOf('posting'),
  stage: 'same-year',
  hints: ['Only one account is wrong; find by how much and on which side.', 'A posting on the wrong side is out by twice the amount.', 'The other side of the entry is Suspense A/c.'],
});

export const entryMixedTemplate = entryTemplate({
  id: 'A06.entry-two-accounts-and-suspense',
  conceptId: 'c4',
  difficulty: 'complex',
  keys: keysOf('mixed'),
  stage: 'same-year',
  hints: ['Two accounts are wrong, and the amounts posted were not equal.', 'Correct each account, then let Suspense A/c take the difference.'],
});

export const entryNextYearTemplate = entryTemplate({
  id: 'A06.entry-next-year',
  conceptId: 'c6',
  difficulty: 'complex',
  keys: ['omit-sale', 'omit-purchase', 'sale-book-amount', 'purchase-book-amount', 'sale-in-purchases-book', 'purchase-in-sales-book', ...keysOf('principle'), 'casting', 'expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted', 'repairs-wrong-account-amount', 'discount-wrong-account', 'purchase-credited-to-sales', 'returns-wrong-account'],
  stage: 'next-year',
  hints: ['First write the entry you would pass before the final accounts.', 'Last year’s nominal accounts are closed: what takes their place now?'],
  version: 3,
});

export const entryTemplates: Template[] = [
  entryTwoSidedTemplate,
  entryPrincipleTemplate,
  entryBookAmountTemplate,
  entryWrongBookTemplate,
  entryCastingTemplate,
  entryPostingTemplate,
  entryMixedTemplate,
  entryNextYearTemplate,
];
