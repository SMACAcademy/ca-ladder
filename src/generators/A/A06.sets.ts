/**
 * A06 sets: eight errors with their rectifying entries and the Suspense Account (exam-length, 12 marks),
 * the effect of five rectifications on the net profit with the corrected profit, and five errors of last
 * year rectified in the next year with the balance of the Profit and Loss Adjustment Account. Each
 * `verify` reads the errors back from the printed table and rebuilds every part by netting.
 */
import type { EntryLine, EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { profitChange, rectifyFrom, type ReadError } from './A06.check';
import { NEXT_YEAR_WHY, nextYearConventions, nextYearSlips, offered } from './A06.entries';
import { buildErrors, keysOf, nextYearOf, profitEffect, suspenseIn, touchesAsset, type BuiltError } from './A06.errors';
import {
  DIFFERENCE_CR,
  DIFFERENCE_DR,
  EXPENSE_ONE_SIDED,
  ONLY_ERRORS,
  PERSONAL_ALL,
  PERSONAL_ONE_SIDED,
  SUSPENSE_ALTERNATIVES,
  WRONG_SIDE,
  effectText,
  errorTable,
  readTable,
  suspenseFormatErrors,
  suspenseRows,
} from './A06.numeric';
import { plaErrors, plaNet, plaPhrase, profitErrors, profitPhrase } from './A06.options';
import {
  AFTER_TB,
  DR_CR,
  FY_END,
  NEXT_YEAR,
  NO_DEPRECIATION,
  STOCK_RIGHT,
  TOPIC,
  WHOLE,
  WHOLE_ANSWER,
  entryBody,
  entryOk,
  err,
  formatBody,
  formatOk,
  linesText,
  mcqBody,
  mcqOk,
  meta,
  near,
  numericBody,
  partLabel,
  pickFirm,
  pickYear,
  rupees,
  sumOf,
  yearEnd,
} from './A06.shared';
import type { Rng } from '../rng';

type Item = Exclude<Question, SetQuestion>;

/** Stamp the static fields of a set item. */
function stamp<Q extends Item>(body: Omit<Q, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>, p: { setId: string; version: number; seed: number; n: number; conceptId: string; kind: Q['kind']; marks: number }): Q {
  return { ...body, id: `gen:${p.setId}:${p.version}:${p.seed}#${p.n}`, templateId: p.setId, topicId: TOPIC, conceptId: p.conceptId, kind: p.kind, difficulty: 'complex', marks: p.marks } as Q;
}

/** An entry item rectifying error `i`, in the same year or the next. */
function entryItem(rng: Rng, e: BuiltError, i: number, stage: 'same-year' | 'next-year') {
  const next = stage === 'next-year';
  const answer = next ? nextYearOf(e.rectify) : e.rectify;
  return entryBody(rng, {
    prompt: rich(`${partLabel(i)} Pass the journal entry to rectify error ${partLabel(i)}.`),
    conventions: next ? nextYearConventions(answer) : [AFTER_TB, FY_END, WHOLE],
    hints: [],
    working: [],
    explanation: `${linesText(answer)}.${next && answer.some((l) => l.account === 'Profit and Loss Adjustment A/c') ? ` ${NEXT_YEAR_WHY}` : ''}`,
    answer,
    narration: `Being error ${partLabel(i)} rectified.`,
    distractors: offered(e),
    errors: next ? nextYearSlips(e, answer) : e.slips,
  });
}

// ---------------------------------------------------------------- c4: eight errors and the Suspense Account

const EIGHT_ID = 'A06.set-eight-errors-suspense';
const EIGHT_VERSION = 3;

export const setEightErrorsTemplate: Template<SetQuestion> = {
  ...meta(EIGHT_ID, 'c4', 'set', 'complex', 12, EIGHT_VERSION),
  generate(rng, ctx) {
    const f = pickFirm(rng);
    const y = pickYear(rng);
    const lists = rng.shuffle([['casting'], WRONG_SIDE, PERSONAL_ONE_SIDED, PERSONAL_ONE_SIDED, EXPENSE_ONE_SIDED, keysOf('two-sided'), keysOf('principle'), keysOf('book-amount', 'wrong-book')]);
    const errors = buildErrors(rng, lists, f.owner);
    if (errors === null) return null;
    const rows = suspenseRows(errors.map((e) => e.rectify));
    if (rows === null) return null;
    const items: Item[] = [];
    for (let i = 0; i < errors.length; i++) {
      const body = entryItem(rng, errors[i] as BuiltError, i, 'same-year');
      if (body === null) return null;
      items.push(stamp<EntryQuestion>(body, { setId: EIGHT_ID, version: EIGHT_VERSION, seed: ctx.seed, n: i + 1, conceptId: 'c4', kind: 'entry', marks: 1 }));
    }
    const ws = errors.find((e) => WRONG_SIDE.includes(e.key));
    const wsLine = ws?.rectify.find((l) => l.account !== 'Suspense A/c');
    const wsLabel = wsLine ? `${wsLine.side === 'cr' ? 'To' : 'By'} ${wsLine.account}` : undefined;
    const format = formatBody(rng, {
      prompt: rich(`${partLabel(errors.length)} Prepare the Suspense Account, showing the difference in the trial balance as its first entry.`),
      conventions: [AFTER_TB, ONLY_ERRORS, 'Name each entry after the account on the other side of its rectifying entry.', WHOLE],
      hints: [],
      working: [],
      explanation: `Only the rectifications through Suspense A/c are posted to it; the difference in the trial balance closes the account at ${rupees(rows.at(-1)?.cells[0] ?? 0)} on each side.`,
      title: 'Suspense Account',
      columns: DR_CR,
      answer: rows,
      alternatives: Object.fromEntries(Object.entries(SUSPENSE_ALTERNATIVES).filter(([k]) => rows.some((r) => r.label === k))),
      distractors: [DIFFERENCE_DR, DIFFERENCE_CR, ...errors.flatMap((e) => e.rectify.filter((l) => l.account !== 'Suspense A/c').map((l) => `${l.side === 'dr' ? 'By' : 'To'} ${l.account}`))].slice(0, 14),
      errors: suspenseFormatErrors(rows, rows.some((r) => r.label === wsLabel) ? wsLabel : undefined),
    });
    if (format === null) return null;
    items.push(stamp<FormatQuestion>(format, { setId: EIGHT_ID, version: EIGHT_VERSION, seed: ctx.seed, n: errors.length + 1, conceptId: 'c4', kind: 'format', marks: 4 }));
    const opening = rows[0];
    return {
      prompt: rich(
        `The trial balance of ${f.firm} on ${yearEnd(y)} did not agree, and the difference was placed in a Suspense Account. Before the final accounts were prepared, the errors below were found. Pass the journal entries to rectify them and prepare the Suspense Account.`,
        [errorTable(errors)],
      ),
      conventions: [AFTER_TB, ONLY_ERRORS, FY_END, WHOLE],
      hints: [
        'Decide first whether each error upsets the trial balance: only those go through Suspense A/c.',
        'A posting on the wrong side is out by twice the amount; an entry in the wrong book may need twice the amount in the party’s account.',
        'The difference in the trial balance is the figure that closes Suspense A/c.',
      ],
      working: [
        { title: 'Rectifying entries', text: errors.map((e, i) => `${partLabel(i)} ${linesText(e.rectify)}`).join('\n') },
        { title: 'Difference in the trial balance', text: `${opening?.label ?? ''} ${rupees((opening?.cells[0] ?? opening?.cells[1]) as number)}` },
      ],
      explanation: `${errors.filter((e) => suspenseIn(e.rectify) !== 0).length} of the 8 errors upset the trial balance and are rectified through Suspense A/c; the others are put right between the accounts concerned. The Suspense Account closes once all are rectified.`,
      items,
    };
  },
  verify(q) {
    const rs = readTable(q.prompt.tables?.[0]);
    if (rs === null || rs.length !== 8 || q.items.length !== 9) return false;
    const rects = rs.map((r) => rectifyFrom(r, 'same-year'));
    const rows = suspenseRows(rects);
    const format = q.items[8];
    return (
      rows !== null &&
      q.items.slice(0, 8).every((item, i) => item.kind === 'entry' && entryOk(item, rects[i] ?? null)) &&
      format?.kind === 'format' &&
      formatOk(format, rows) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c7: effect on the net profit

const PROFIT_ID = 'A06.set-effect-on-profit';
const PROFIT_VERSION = 2;

export const setEffectOnProfitTemplate: Template<SetQuestion> = {
  ...meta(PROFIT_ID, 'c7', 'set', 'complex', 8, PROFIT_VERSION),
  generate(rng, ctx) {
    const f = pickFirm(rng);
    const y = pickYear(rng);
    const lists = rng.shuffle([['casting'], keysOf('principle'), keysOf('wrong-book'), [...PERSONAL_ALL, 'receipt-wrong-person', 'sale-wrong-person'], [...EXPENSE_ONE_SIDED, 'discount-wrong-account', 'returns-wrong-account']]);
    const errors = buildErrors(rng, lists, f.owner);
    if (errors === null) return null;
    const p = rng.step(150000, 900000, 1000);
    const effects = errors.map((e) => profitEffect(e.rectify));
    const corrected = p + sumOf(effects);
    const items: Item[] = [];
    for (let i = 0; i < errors.length; i++) {
      const e = errors[i] as BuiltError;
      const n = effects[i] ?? 0;
      const body = mcqBody(rng, {
        prompt: rich(`${partLabel(i)} What is the effect on the net profit of rectifying error ${partLabel(i)}?`),
        conventions: [],
        hints: [],
        working: [],
        explanation: `${linesText(e.rectify)}: ${n === 0 ? 'no income or expense account is touched' : n > 0 ? 'the credit to a nominal account raises the profit' : 'the debit to a nominal account lowers the profit'}.`,
        correct: profitPhrase(n),
        errors: profitErrors(e, profitPhrase),
      });
      if (body === null) return null;
      items.push(stamp<McqQuestion>(body, { setId: PROFIT_ID, version: PROFIT_VERSION, seed: ctx.seed, n: i + 1, conceptId: 'c7', kind: 'mcq', marks: 1 }));
    }
    const viaSuspense = sumOf(errors.map((e, i) => (suspenseIn(e.rectify) !== 0 ? (effects[i] ?? 0) : 0)));
    const numeric = numericBody({
      prompt: rich(`${partLabel(errors.length)} What is the corrected net profit?`),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `${rupees(p)} ${effects.filter((n) => n !== 0).map((n) => effectText(n)).join(' ')} = ${rupees(corrected)}.`,
      answer: corrected,
      errors: [
        err(p - sumOf(effects), 'Took each effect the wrong way round.', 'A rectification that credits an income or expense account raises the profit; one that debits it lowers the profit.', true),
        err(corrected - viaSuspense, 'Left out the errors rectified through the Suspense Account.', 'A one-sided error in an income or expense account changes the profit even though its other side is Suspense A/c.'),
      ],
    });
    if (numeric === null) return null;
    items.push(stamp<NumericQuestion>(numeric, { setId: PROFIT_ID, version: PROFIT_VERSION, seed: ctx.seed, n: errors.length + 1, conceptId: 'c7', kind: 'numeric', marks: 3 }));
    return {
      prompt: rich(
        `The draft Profit and Loss Account of ${f.firm} for the year ended ${yearEnd(y)} shows a net profit of ${rupees(p)}. The trial balance had not agreed and the difference was placed in a Suspense Account. Before the final accounts are completed, the errors below are found. Show the effect of rectifying each error on the net profit, and find the corrected net profit.`,
        [errorTable(errors)],
      ),
      conventions: [AFTER_TB, FY_END, NO_DEPRECIATION, STOCK_RIGHT, WHOLE],
      hints: [
        'Write each rectifying entry and look only at its nominal accounts.',
        'A credit to an income or expense account raises the profit; a debit lowers it.',
        'Corrections between personal, real or suspense accounts do not change the profit.',
      ],
      working: [
        { title: 'Effect of each rectification', text: errors.map((e, i) => `${partLabel(i)} ${linesText(e.rectify)}: ${effectText(effects[i] ?? 0)}`).join('\n') },
        { title: 'Corrected net profit', text: `${rupees(p)} ${effects.filter((n) => n !== 0).map((n) => effectText(n)).join(' ')} = ${rupees(corrected)}` },
      ],
      explanation: `The corrected net profit is ${rupees(corrected)}. Only the nominal accounts in each rectifying entry change the profit, whether the other side is a personal account or Suspense A/c.`,
      items,
    };
  },
  verify(q) {
    const rs = readTable(q.prompt.tables?.[0]);
    const m = /shows a net profit of ₹ ([\d,]+)\./.exec(q.prompt.text);
    if (rs === null || m === null || rs.length !== 5 || q.items.length !== 6) return false;
    const p = Number((m[1] ?? '').replace(/,/g, ''));
    const last = q.items[5];
    return (
      q.items.slice(0, 5).every((item, i) => item.kind === 'mcq' && mcqOk(item, profitPhrase(profitChange(rs[i] as ReadError)))) &&
      last?.kind === 'numeric' &&
      near(last.answer, p + sumOf(rs.map(profitChange))) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c6: rectification in the next year

const NEXT_ID = 'A06.set-next-year';
const NEXT_VERSION = 3;

/** Error lists for next-year rectification: four with a nominal account and one between personal accounts. */
export const NEXT_YEAR_LISTS: string[][] = [['casting'], keysOf('principle'), EXPENSE_ONE_SIDED, ['omit-sale', 'omit-purchase', ...keysOf('book-amount', 'wrong-book')], PERSONAL_ALL];

export const setNextYearTemplate: Template<SetQuestion> = {
  ...meta(NEXT_ID, 'c6', 'set', 'complex', 6, NEXT_VERSION),
  generate(rng, ctx) {
    const f = pickFirm(rng);
    const y = pickYear(rng);
    const errors = buildErrors(rng, rng.shuffle(NEXT_YEAR_LISTS), f.owner);
    if (errors === null) return null;
    const n = plaNet(errors);
    if (n === 0) return null;
    const items: Item[] = [];
    for (let i = 0; i < errors.length; i++) {
      const body = entryItem(rng, errors[i] as BuiltError, i, 'next-year');
      if (body === null) return null;
      items.push(stamp<EntryQuestion>(body, { setId: NEXT_ID, version: NEXT_VERSION, seed: ctx.seed, n: i + 1, conceptId: 'c6', kind: 'entry', marks: 1 }));
    }
    const mcq = mcqBody(rng, {
      prompt: rich(`${partLabel(errors.length)} What is the balance of the Profit and Loss Adjustment Account, and how is it closed?`),
      conventions: [],
      hints: [],
      working: [],
      explanation: `Profit and Loss Adjustment A/c is debited with ${rupees(sumOf(errors.map((e) => nextYearOf(e.rectify)).flat().filter((l) => l.account === 'Profit and Loss Adjustment A/c' && l.side === 'dr').map((l) => l.amount)))} and credited with ${rupees(sumOf(errors.map((e) => nextYearOf(e.rectify)).flat().filter((l) => l.account === 'Profit and Loss Adjustment A/c' && l.side === 'cr').map((l) => l.amount)))}; the balance is transferred to Capital A/c.`,
      correct: plaPhrase(n),
      errors: plaErrors(errors),
    });
    if (mcq === null) return null;
    items.push(stamp<McqQuestion>(mcq, { setId: NEXT_ID, version: NEXT_VERSION, seed: ctx.seed, n: errors.length + 1, conceptId: 'c6', kind: 'mcq', marks: 1 }));
    return {
      prompt: rich(
        `The final accounts of ${f.firm} for the year ended ${yearEnd(y)} were prepared with a balance in the Suspense Account. During the next year the errors below are found. Pass the journal entries to rectify them, and state the balance of the Profit and Loss Adjustment Account.`,
        [errorTable(errors)],
      ),
      conventions: [NEXT_YEAR, NO_DEPRECIATION, STOCK_RIGHT, FY_END, WHOLE],
      hints: [
        'Write each entry as you would before the final accounts, then replace every nominal account by Profit and Loss Adjustment A/c.',
        'Personal and real accounts, and Suspense A/c, are corrected directly.',
        'The balance of Profit and Loss Adjustment A/c goes to the capital account.',
      ],
      working: [
        { title: 'Rectifying entries', text: errors.map((e, i) => `${partLabel(i)} ${linesText(nextYearOf(e.rectify))}`).join('\n') },
        { title: 'Profit and Loss Adjustment A/c', text: plaPhrase(n) },
      ],
      explanation: `Last year’s nominal accounts are closed, so their corrections go to Profit and Loss Adjustment A/c, which ends with a ${n > 0 ? 'debit' : 'credit'} balance of ${rupees(Math.abs(n))} and is closed to Capital A/c.`,
      items,
    };
  },
  verify(q) {
    const rs = readTable(q.prompt.tables?.[0]);
    if (rs === null || rs.length !== 5 || q.items.length !== 6) return false;
    const rects = rs.map((r) => rectifyFrom(r, 'next-year'));
    const n = sumOf(rects.flat().filter((l: EntryLine) => l.account === 'Profit and Loss Adjustment A/c').map((l) => (l.side === 'dr' ? l.amount : -l.amount)));
    const last = q.items[5];
    return (
      n !== 0 &&
      q.conventions.includes(NO_DEPRECIATION) &&
      q.conventions.includes(STOCK_RIGHT) &&
      q.items.slice(0, 5).every((item, i) => item.kind === 'entry' && entryOk(item, rects[i] ?? null) && (!touchesAsset(rects[i] ?? []) || item.conventions.includes(NO_DEPRECIATION))) &&
      last?.kind === 'mcq' &&
      mcqOk(last, plaPhrase(n)) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

export const setTemplates: Template[] = [setEightErrorsTemplate, setEffectOnProfitTemplate, setNextYearTemplate];

