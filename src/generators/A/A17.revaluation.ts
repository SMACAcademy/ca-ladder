/**
 * A17 concepts c2 (revaluation of assets and liabilities) and c3 (reserves and accumulated profits or
 * losses). Each `verify` rebuilds the answer from the printed revaluation table and admission sentences.
 */
import type { CommonError, EntryLine, EntryQuestion, FormatQuestion, FormatRow, McqQuestion, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { frac, sharesOf, splitFloat, splitWhole } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { SIGNED_PROFIT_LOSS, WHOLE, WHOLE_RUPEES, andList, near, ratioText, readAmount, rupees, sumOf } from './partnership.shared';
import {
  FLUCTUATING,
  REVAL,
  REVAL_HEAD,
  RESERVES_CLEARED,
  REVALUED_IN_BOOKS,
  alternativesFor,
  answerText,
  capitalAc,
  capitalLines,
  castOf,
  dealSentence,
  effect,
  entryBody,
  entryOk,
  err,
  fracText,
  line,
  makeDeal,
  mcqBody,
  meta,
  multipleOf,
  numericBody,
  opening,
  profitOrLoss,
  readDeal,
  readRevaluation,
  revalAccount,
  revalEntry,
  revalItem,
  revalLabel,
  revalRow,
  sameRows,
  tfTemplate,
  tries,
  wholeRows,
  type Cast,
  type Deal,
  type RevalItem,
  type RevalKind,
  type TfItem,
} from './A17.shared';

const LOSS_LIKE: RevalKind[] = ['provision', 'newLiability'];
const GAINS: RevalKind[] = ['up', 'newAsset', 'liabilityDown'];
const ALL: RevalKind[] = ['up', 'down', 'revalue', 'provision', 'newLiability', 'newAsset', 'liabilityDown'];

/** `n` revaluation items of distinct kinds, always one loss on a provision or new liability and one gain. */
function itemsFor(rng: Rng, n: number): RevalItem[] {
  const kinds: RevalKind[] = [rng.pick(LOSS_LIKE), rng.pick(GAINS)];
  for (const k of rng.shuffle(ALL)) if (kinds.length < n && !kinds.includes(k)) kinds.push(k);
  return rng.shuffle(kinds).map((kind) => revalItem(rng, { kind }));
}

const revalTable = (items: RevalItem[]) => table(REVAL_HEAD, items.map(revalRow), 'Revaluation agreed on admission');

/** Net result read back from the prompt's revaluation table. */
function netFromPrompt(q: { prompt: { tables?: { head: string[]; rows: string[][] }[] } }, t = 0): number {
  const read = readRevaluation(q.prompt.tables?.[t]);
  return read === null ? NaN : sumOf(read.map((r) => r.effect));
}

const describe = (i: RevalItem) =>
  i.gain ? `the ${i.kind === 'liabilityDown' ? 'fall' : 'rise'} in ${i.name}` : i.kind === 'provision' ? 'the provision for doubtful debts' : `the ${i.book === null ? 'new liability' : 'fall'} for ${i.name}`;

const workingLine = (items: RevalItem[]) => items.map((i) => `${i.gain ? '+' : '-'} ${rupees(i.change)} (${i.name})`).join(' ');

// ---------------------------------------------------------------- c2: profit or loss on revaluation

export const revaluationResultTemplate: Template<NumericQuestion> = {
  ...meta('A17.revaluation-result', 'c2', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const items = itemsFor(rng, 3);
    const net = sumOf(items.map(effect));
    if (net === 0) return null;
    const lossLike = items.find((i) => LOSS_LIKE.includes(i.kind));
    const gain = items.find((i) => i.gain);
    const unrecorded = items.find((i) => i.book === null);
    if (lossLike === undefined || gain === undefined) return null;
    return numericBody({
      prompt: rich(
        `${andList(c.olds)} are partners in ${c.firm}. ${c.incoming} is admitted on 1 April ${c.year}, and on that date the items below are revalued. Find the profit or loss on revaluation.`,
        [revalTable(items)],
      ),
      conventions: [REVALUED_IN_BOOKS, SIGNED_PROFIT_LOSS, WHOLE_RUPEES],
      hints: ['A rise in an asset or a fall in a liability is a gain.', 'A fall in an asset, a new provision or a new liability is a loss.'],
      working: [
        { title: 'Changes', text: workingLine(items) },
        { title: 'Result', text: profitOrLoss(net) },
      ],
      explanation: `Gains total ${rupees(sumOf(items.filter((i) => i.gain).map((i) => i.change)))} and losses ${rupees(sumOf(items.filter((i) => !i.gain).map((i) => i.change)))}, so revaluation shows a ${net > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(net))}.`,
      answer: net,
      display: profitOrLoss(net),
      signed: true,
      errors: [
        err(net + 2 * lossLike.change, `Treated ${describe(lossLike)} as a gain.`, lossLike.kind === 'provision' ? 'A provision for doubtful debts reduces what the debtors are worth, so it is a loss.' : 'A liability not yet recorded will have to be paid, so recording it is a loss.', true),
        err(net - 2 * gain.change, `Treated ${describe(gain)} as a loss.`, gain.kind === 'liabilityDown' ? 'A liability that will not be paid makes the firm better off, so it is a gain.' : 'An asset worth more than its book value is a gain.'),
        err(unrecorded === undefined ? NaN : net - effect(unrecorded), `Left out the ${unrecorded?.name ?? ''} not yet in the books.`, 'Items brought into the books for the first time on admission go through the Revaluation Account too.'),
        err(sumOf(items.map((i) => i.change)), 'Added every change as a gain.', 'Each change is a gain or a loss; losses are deducted.'),
      ],
    });
  }),
  verify(q) {
    return near(q.answer, netFromPrompt(q)) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c2: a partner's share of the revaluation result

export const revaluationShareTemplate: Template<NumericQuestion> = {
  ...meta('A17.revaluation-partner-share', 'c2', 'numeric', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated', 'ownPart']);
    if (d === null) return null;
    const items = itemsFor(rng, rng.int(3, 4));
    const net = sumOf(items.map(effect));
    const parts = splitWhole(net, d.old);
    if (net === 0 || parts === null) return null;
    const i = rng.int(0, d.old.length - 1);
    const who = c.olds[i] ?? '';
    const answer = parts[i] ?? NaN;
    const lossLike = items.find((x) => LOSS_LIKE.includes(x.kind));
    const sac = d.sacRatio;
    return numericBody({
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} The assets and liabilities are revalued on admission as shown below. Find ${who}’s share of the profit or loss on revaluation.`, [revalTable(items)]),
      conventions: [REVALUED_IN_BOOKS, SIGNED_PROFIT_LOSS, WHOLE_RUPEES],
      hints: ['Work out the profit or loss on revaluation first.', 'Who owned the firm while the values changed?'],
      working: [
        { title: 'Revaluation result', text: `${workingLine(items)} = ${profitOrLoss(net)}` },
        { title: `${who}’s share`, text: `${profitOrLoss(net)} × ${fracText(sharesOf(d.old)[i] ?? frac(0))} (old ratio ${ratioText(d.old)}) = ${profitOrLoss(answer)}` },
      ],
      explanation: `The change in values arose before ${c.incoming} joined, so the ${net > 0 ? 'profit' : 'loss'} belongs to the old partners in their old ratio ${ratioText(d.old)}; ${who}’s share is ${rupees(Math.abs(answer))}.`,
      answer,
      display: profitOrLoss(answer),
      signed: true,
      errors: [
        err(net * (d.shares[i]?.toNumber() ?? NaN), `Shared the result in the new ratio, including ${c.incoming}.`, `${c.incoming} was not a partner when the values changed, so the result goes to the old partners only, in their old ratio.`, true),
        err(net / d.old.length, 'Shared the result equally between the old partners.', 'A ratio is agreed between the old partners, so their old ratio applies.'),
        err(sac === null || sac.length !== d.old.length || !Number.isInteger((net * (sac[i] ?? 0)) / sumOf(sac)) ? NaN : (net * (sac[i] ?? 0)) / sumOf(sac), 'Shared the result in the sacrificing ratio.', 'The sacrificing ratio is for goodwill; revaluation is shared in the old ratio.'),
        err(lossLike === undefined ? NaN : ((net + 2 * lossLike.change) * (d.old[i] ?? 0)) / sumOf(d.old), `Treated ${lossLike === undefined ? 'a loss' : describe(lossLike)} as a gain.`, 'A new provision or a new liability is a loss on revaluation.'),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const who = /Find ([A-Z][a-z]+)’s share/.exec(q.prompt.text)?.[1];
    if (d === null || who === undefined) return false;
    const i = d.olds.indexOf(who);
    return i >= 0 && near(q.answer, (netFromPrompt(q) * (d.old[i] ?? NaN)) / sumOf(d.old)) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c2: journal entry for one revaluation item

export const entryRevaluationItemTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-revaluation-item', 'c2', 'entry', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const item = revalItem(rng, { kind: rng.pick(ALL) });
    const answer = revalEntry(item);
    const reversed = answer.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }) as EntryLine);
    const revised = item.book === null ? null : item.book + (item.kind === 'liabilityDown' ? -item.change : item.gain ? item.change : -item.change);
    const errors: CommonError<EntryLine[]>[] = [
      err(reversed, item.gain ? 'Recorded the gain as a loss.' : 'Recorded the loss as a gain.', item.gain ? `${item.kind === 'liabilityDown' ? 'A fall in a liability' : 'A rise in an asset'} is a gain, credited to the ${REVAL}.` : `${item.kind === 'provision' ? 'A new provision' : item.book === null ? 'A new liability' : 'A fall in an asset'} is a loss, debited to the ${REVAL}.`, true),
      ...(item.kind === 'provision' ? [err([line(REVAL, 'dr', item.change), line('Sundry Debtors A/c', 'cr', item.change)], 'Credited Sundry Debtors A/c.', 'The debtors stay at their full amount; the doubtful part is credited to a Provision for Doubtful Debts A/c.')] : []),
      ...(revised !== null && item.kind !== 'provision' ? [err(revalEntry({ ...item, change: revised }), 'Recorded the revised figure instead of the change.', `Only the change of ${rupees(item.change)} is a gain or loss on revaluation.`)] : []),
    ];
    return entryBody(rng, {
      prompt: rich(`On the admission of ${c.incoming} to ${c.firm} on 1 April ${c.year}, the partners agree to the change below. Pass the journal entry to record it.`, [revalTable([item])]),
      conventions: [REVALUED_IN_BOOKS, WHOLE],
      hints: ['Is the change a gain or a loss to the old partners?', `Gains are credited to the ${REVAL}; losses are debited.`],
      working: [
        { title: 'Change', text: `${item.name}: ${item.detail.charAt(0).toLowerCase()}${item.detail.slice(1)} = ${rupees(item.change)} ${item.gain ? 'gain' : 'loss'}` },
        { title: 'Entry', text: answer.map((l) => `${l.side === 'dr' ? 'Debit' : 'Credit'} ${l.account}`).join('; ') },
      ],
      explanation: `The change of ${rupees(item.change)} is a ${item.gain ? 'gain' : 'loss'}, so the ${REVAL} is ${item.gain ? 'credited' : 'debited'} and ${revalAccount(item)} is ${item.gain ? 'debited' : 'credited'}.`,
      answer,
      narration: `Being ${item.name.toLowerCase()} revalued on the admission of ${c.incoming}.`,
      distractors: ['Sundry Debtors A/c', 'Bank A/c', capitalAc(c.olds[0] ?? ''), 'Profit and Loss Appropriation A/c'],
      errors,
    });
  }),
  verify(q) {
    const [read] = readRevaluation(q.prompt.tables?.[0]) ?? [];
    if (read === undefined) return false;
    const account = read.provision ? 'Provision for Doubtful Debts A/c' : `${read.name} A/c`;
    const amount = Math.abs(read.effect);
    const want = read.effect > 0 ? [line(account, 'dr', amount), line(REVAL, 'cr', amount)] : [line(REVAL, 'dr', amount), line(account, 'cr', amount)];
    return entryOk(q, want);
  },
};

// ---------------------------------------------------------------- c2: closing the revaluation account

/** A revaluation result in whole thousands that splits whole in the old ratio and in the new ratio. */
function resultFor(rng: Rng, d: Deal): number | null {
  const v = multipleOf(rng, [sumOf(d.old), sumOf(d.next), d.old.length], 6000, 240000, 100);
  return v === null ? null : rng.bool(0.6) ? v : -v;
}

export const entryRevaluationTransferTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-revaluation-transfer', 'c2', 'entry', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const v = resultFor(rng, d);
    const parts = v === null ? null : splitWhole(Math.abs(v), d.old);
    if (v === null || parts === null) return null;
    const amount = Math.abs(v);
    const profit = v > 0;
    const close = (names: string[], amounts: number[]) =>
      profit ? [line(REVAL, 'dr', amount), ...capitalLines(names, amounts, 'cr')] : [...capitalLines(names, amounts, 'dr'), line(REVAL, 'cr', amount)];
    const all = [...c.olds, c.incoming];
    const newParts = splitWhole(amount, d.next);
    const equal = splitWhole(amount, d.old.map(() => 1));
    const answer = close(c.olds, parts);
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} After the assets and liabilities are revalued, the Revaluation Account shows a ${profit ? 'profit' : 'loss'} of ${rupees(amount)}. Pass the journal entry to close the Revaluation Account.`),
      conventions: [FLUCTUATING, WHOLE],
      hints: ['The result of revaluation belongs to the partners who owned the firm while values changed.', profit ? 'A profit is credited to the capital accounts.' : 'A loss is debited to the capital accounts.'],
      working: [
        { title: 'Old ratio', text: ratioText(d.old) },
        { title: 'Shares', text: c.olds.map((n, i) => `${n} ${rupees(parts[i] ?? 0)}`).join(', ') },
      ],
      explanation: `The ${profit ? 'profit' : 'loss'} of ${rupees(amount)} arose before ${c.incoming} joined, so it goes to ${andList(c.olds)} in their old ratio ${ratioText(d.old)}.`,
      answer,
      narration: `Being the ${profit ? 'profit' : 'loss'} on revaluation transferred to the old partners’ capital accounts in their old ratio.`,
      distractors: [capitalAc(c.incoming), 'Profit and Loss A/c', 'General Reserve A/c'],
      errors: [
        err(newParts === null ? [] : close(all, newParts), `Shared the ${profit ? 'profit' : 'loss'} in the new ratio, including ${c.incoming}.`, `${c.incoming} was not a partner when the values changed.`, true),
        err(equal === null ? [] : close(c.olds, equal), 'Shared it equally between the old partners.', 'The old partners share it in their old ratio.'),
        err(answer.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }) as EntryLine), profit ? 'Debited the capital accounts with the profit.' : 'Credited the capital accounts with the loss.', profit ? 'A profit increases the partners’ capitals, so they are credited.' : 'A loss reduces the partners’ capitals, so they are debited.'),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const m = /Revaluation Account shows a (profit|loss) of (₹ [\d,]+)/.exec(q.prompt.text);
    if (d === null || m === null) return false;
    const amount = readAmount(m[2]);
    const shares = splitFloat(amount, d.old);
    const caps = d.olds.map((n, i) => line(capitalAc(n), m[1] === 'profit' ? 'cr' : 'dr', shares[i] ?? NaN));
    const want = m[1] === 'profit' ? [line(REVAL, 'dr', amount), ...caps] : [...caps, line(REVAL, 'cr', amount)];
    return entryOk(q, want);
  },
};

// ---------------------------------------------------------------- c2: the Revaluation Account

const dr = (label: string, n: number): FormatRow => ({ label, cells: [n, null] });
const cr = (label: string, n: number): FormatRow => ({ label, cells: [null, n] });

/** Rows of the Revaluation Account: losses and any profit transfer on the left, gains and any loss transfer on the right. */
export function revaluationRows(items: { label: string; amount: number; gain: boolean }[], partners: string[], parts: number[], net: number): FormatRow[] {
  const losses = items.filter((i) => !i.gain).map((i) => dr(i.label, i.amount));
  const gains = items.filter((i) => i.gain).map((i) => cr(i.label, i.amount));
  const transfer = partners.map((n, i) => (net > 0 ? dr(`To ${capitalAc(n)}`, parts[i] ?? 0) : cr(`By ${capitalAc(n)}`, Math.abs(parts[i] ?? 0))));
  const total = Math.max(sumOf(losses.map((r) => r.cells[0] ?? 0)), sumOf(gains.map((r) => r.cells[1] ?? 0)));
  return [...losses, ...(net > 0 ? transfer : []), ...gains, ...(net < 0 ? transfer : []), { label: 'Total', cells: [total, total], subtotal: true }];
}

/** Debits equal credits, and the Total row shows them. */
export function balances(rows: FormatRow[]): boolean {
  const body = rows.filter((r) => !r.subtotal);
  const total = rows.find((r) => r.subtotal);
  const d = sumOf(body.map((r) => r.cells[0] ?? 0));
  const k = sumOf(body.map((r) => r.cells[1] ?? 0));
  return near(d, k) && total !== undefined && near(total.cells[0] ?? NaN, d) && near(total.cells[1] ?? NaN, k);
}

export const REVAL_SYNONYMS: Record<string, string[]> = { Total: ['Totals'] };

export const formatRevaluationTemplate: Template<FormatQuestion> = {
  ...meta('A17.format-revaluation-account', 'c2', 'format', 'medium', 5),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const items = itemsFor(rng, rng.int(4, 5));
    const net = sumOf(items.map(effect));
    const parts = splitWhole(net, d.old);
    if (net === 0 || parts === null || parts.some((p) => p === 0)) return null;
    const answer = revaluationRows(items.map((i) => ({ label: revalLabel(i), amount: i.change, gain: i.gain })), c.olds, parts, net);
    if (!wholeRows(answer) || !balances(answer)) return null;
    const flipped = items.map((i) => `${i.gain ? 'To' : 'By'} ${revalAccount(i)}`);
    const provision = items.find((i) => i.kind === 'provision');
    const unrecorded = items.find((i) => i.book === null);
    const firstTransfer = answer.find((r) => r.label.includes(capitalAc(c.olds[0] ?? '')))?.label ?? 'Total';
    return {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} The partners agree to revalue the items below on admission. Prepare the Revaluation Account.`, [revalTable(items)]),
      conventions: [REVALUED_IN_BOOKS, 'Show each partner’s share of the result on its own row.', WHOLE],
      hints: ['Losses go on the debit side and gains on the credit side.', 'The balancing figure is the profit or loss, shared by the old partners in their old ratio.'],
      working: [
        { title: 'Changes', text: workingLine(items) },
        { title: 'Result', text: `${profitOrLoss(net)}, shared ${ratioText(d.old)}: ${c.olds.map((n, i) => `${n} ${rupees(Math.abs(parts[i] ?? 0))}`).join(', ')}` },
      ],
      explanation: `The Revaluation Account collects the gains and losses on revaluation; its ${net > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(net))} goes to ${andList(c.olds)} in their old ratio, since the values changed before ${c.incoming} joined.`,
      title: 'Revaluation Account',
      columns: ['Dr ₹', 'Cr ₹'],
      labels: rng.shuffle([...new Set([...answer.map((r) => r.label), ...flipped, net > 0 ? `To ${capitalAc(c.incoming)}` : `By ${capitalAc(c.incoming)}`])]),
      answer,
      alternatives: alternativesFor(answer, REVAL_SYNONYMS),
      errors: [
        err(firstTransfer, `Shared the ${net > 0 ? 'profit' : 'loss'} with ${c.incoming} in the new ratio.`, `${c.incoming} was not a partner when the values changed; the old partners share it in their old ratio.`, true),
        ...(provision ? [err(revalLabel(provision), 'Credited the provision for doubtful debts to the Revaluation Account.', 'A new provision lowers what the debtors are worth, so it is a loss and goes on the debit side.')] : []),
        ...(unrecorded ? [err(revalLabel(unrecorded), `Left out the ${unrecorded.name} not yet in the books.`, 'Items brought into the books on admission are recorded through the Revaluation Account.')] : []),
      ],
    };
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const read = readRevaluation(q.prompt.tables?.[0]);
    if (d === null || read === null) return false;
    const net = sumOf(read.map((r) => r.effect));
    const label = (r: (typeof read)[number]) => `${r.effect > 0 ? 'By' : 'To'} ${r.provision ? 'Provision for Doubtful Debts' : r.name} A/c`;
    const want = revaluationRows(read.map((r) => ({ label: label(r), amount: Math.abs(r.effect), gain: r.effect > 0 })), d.olds, splitFloat(net, d.old), net);
    return sameRows(q.answer, want) && balances(q.answer) && q.answer.every((r) => q.labels.includes(r.label));
  },
};

// ---------------------------------------------------------------- c2: mcq on the effect of one item

export const mcqRevaluationEffectTemplate: Template<McqQuestion> = {
  ...meta('A17.mcq-revaluation-effect', 'c2', 'mcq', 'easy', 1),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const item = revalItem(rng, { kind: rng.pick(['up', 'down', 'revalue', 'provision', 'liabilityDown'] as const) });
    if (item.book === null) return null;
    const revised = item.kind === 'provision' ? item.book - item.change : item.book + (item.kind === 'liabilityDown' || !item.gain ? -item.change : item.change);
    const side = (gain: boolean, n: number) => `${gain ? 'Credit' : 'Debit'} the Revaluation Account with ${rupees(n)}`;
    return mcqBody(rng, {
      prompt: rich(`On the admission of ${c.incoming} to ${c.firm}, the partners agree to the change below. How is it shown in the Revaluation Account?`, [revalTable([item])]),
      conventions: [REVALUED_IN_BOOKS],
      hints: ['Does the change make the old partners better off or worse off?', 'Only the change is recorded, not the new figure.'],
      working: [{ title: 'Change', text: `${rupees(item.change)}, a ${item.gain ? 'gain' : 'loss'}` }],
      explanation: `The change of ${rupees(item.change)} is a ${item.gain ? 'gain, so the Revaluation Account is credited' : 'loss, so the Revaluation Account is debited'}.`,
      correct: side(item.gain, item.change),
      errors: [
        err(side(!item.gain, item.change), item.gain ? 'Took the gain for a loss.' : 'Took the loss for a gain.', item.kind === 'provision' ? 'A provision for doubtful debts lowers what the debtors are worth, so it is a loss.' : item.kind === 'liabilityDown' ? 'A liability that falls makes the firm better off: a gain.' : item.gain ? 'An asset worth more than its book value is a gain.' : 'An asset worth less than its book value is a loss.', true),
        err(side(item.gain, revised), 'Recorded the revised figure instead of the change.', `Only the change of ${rupees(item.change)} is a gain or loss.`),
        err(side(!item.gain, revised), 'Recorded the revised figure on the wrong side.', `Only the change of ${rupees(item.change)} is recorded, as a ${item.gain ? 'gain' : 'loss'}.`),
        err(side(item.gain, item.book), 'Recorded the book value instead of the change.', `Only the change of ${rupees(item.change)} is recorded.`),
      ],
    });
  }),
  verify(q) {
    const [read] = readRevaluation(q.prompt.tables?.[0]) ?? [];
    if (read === undefined) return false;
    return answerText(q) === `${read.effect > 0 ? 'Credit' : 'Debit'} the Revaluation Account with ${rupees(Math.abs(read.effect))}` && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c2: true or false on revaluation

const tfRevalNewPartner = (c: Cast): TfItem => ({
  statement: `On the admission of ${c.incoming} to ${c.firm}, the profit on revaluation is shared by all the partners, ${c.incoming} included, in the new ratio.`,
  answer: false,
  reason: 'The values changed while the old partners owned the firm, so the profit or loss on revaluation is shared by the old partners alone, in their old ratio.',
  mistake: 'Shared the revaluation result in the new ratio.',
  why: 'The new partner has no claim to changes in value that happened before joining.',
  working: 'Revaluation result: old partners, old ratio.',
});

const tfRevalLiability = (c: Cast, rng: Rng): TfItem => {
  const amount = rng.step(3000, 30000, 1000);
  return {
    statement: `On the admission of ${c.incoming}, ${c.firm} finds an outstanding salary of ${rupees(amount)} that was never recorded. Recording it reduces the profit on revaluation by ${rupees(amount)}.`,
    answer: true,
    reason: 'A liability brought into the books is a loss to the old partners, so it is debited to the Revaluation Account and lowers the profit on revaluation.',
    mistake: 'Took a newly recorded liability as a gain.',
    why: 'A liability will have to be paid, so it makes the old partners worse off.',
    working: `${rupees(amount)} is debited to the Revaluation Account.`,
  };
};

const tfRevalProvision = (c: Cast, rng: Rng): TfItem => {
  const pct = rng.pick([2, 4, 5, 10]);
  return {
    statement: `When ${c.incoming} joins ${c.firm}, a ${pct}% provision for doubtful debts is created on the debtors. The provision is credited to the Revaluation Account.`,
    answer: false,
    reason: 'A new provision lowers what the debtors are worth, so it is a loss debited to the Revaluation Account and credited to the Provision for Doubtful Debts Account.',
    mistake: 'Took the provision as a gain.',
    why: 'Creating a provision makes the old partners worse off.',
    working: `Revaluation A/c is debited with the ${pct}% provision.`,
  };
};

const tfRevalLossOld = (c: Cast): TfItem => ({
  statement: `If revaluation on ${c.incoming}’s admission shows a loss, the loss is debited to the old partners’ capital accounts in their old ratio.`,
  answer: true,
  reason: 'A loss on revaluation, like a profit, belongs to the old partners in their old ratio, because it arose before the new partner joined.',
  mistake: 'Thought a loss is shared with the new partner.',
  why: 'Only changes after admission are shared in the new ratio.',
  working: 'Revaluation loss: old partners, old ratio, debited to capitals.',
});

export const tfRevaluationTemplate = tfTemplate({
  id: 'A17.tf-revaluation',
  conceptId: 'c2',
  difficulty: 'easy',
  items: [tfRevalNewPartner, tfRevalLiability, tfRevalProvision, tfRevalLossOld],
  hints: ['Who owned the firm when the values changed?', 'Gains are credited and losses debited to the Revaluation Account.'],
  conventions: [REVALUED_IN_BOOKS],
  judge(prompt) {
    if (/included, in the new ratio/.test(prompt)) return false;
    if (/never recorded\. Recording it reduces the profit on revaluation/.test(prompt)) return true;
    if (/provision for doubtful debts is created .* credited to the Revaluation Account/.test(prompt)) return false;
    if (/shows a loss, the loss is debited to the old partners’ capital accounts in their old ratio/.test(prompt)) return true;
    return undefined;
  },
});

// ---------------------------------------------------------------- c3: transferring reserves and accumulated profit

/** Reserve and (optional) accumulated profit amounts that split whole in the old ratio and the new ratio. */
function reservesFor(rng: Rng, d: Deal): { reserve: number; profit: number } | null {
  const ds = [sumOf(d.old), sumOf(d.next), d.old.length];
  const reserve = multipleOf(rng, ds, 20000, 300000, 1000);
  const profit = rng.bool(0.5) ? 0 : multipleOf(rng, ds, 5000, 120000, 1000);
  return reserve === null || profit === null ? null : { reserve, profit };
}

const RESERVE = 'General Reserve A/c';
const PL = 'Profit and Loss A/c';

export const entryReserveTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-reserve-transfer', 'c3', 'entry', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const r = reservesFor(rng, d);
    if (r === null) return null;
    const total = r.reserve + r.profit;
    const parts = splitWhole(total, d.old);
    const newParts = splitWhole(total, d.next);
    const equal = splitWhole(total, d.old.map(() => 1));
    const reserveOnly = splitWhole(r.reserve, d.old);
    if (parts === null) return null;
    const debits = [line(RESERVE, 'dr', r.reserve), ...(r.profit > 0 ? [line(PL, 'dr', r.profit)] : [])];
    const answer = [...debits, ...capitalLines(c.olds, parts, 'cr')];
    const extra = r.profit > 0 ? ` and a credit balance of ${rupees(r.profit)} in the Profit and Loss Account` : '';
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} Their balance sheet on 31 March ${c.year} shows a General Reserve of ${rupees(r.reserve)}${extra}. ${dealSentence(c, d)} Pass the journal entry on admission for the reserve${r.profit > 0 ? ' and the accumulated profit' : ''}.`),
      conventions: [RESERVES_CLEARED, FLUCTUATING, WHOLE],
      hints: ['Reserves and past profits were built up before the new partner joined.', 'Share them in the ratio the old partners used while they were built up.'],
      working: [
        { title: 'Amount to share', text: r.profit > 0 ? `${rupees(r.reserve)} + ${rupees(r.profit)} = ${rupees(total)}` : rupees(total) },
        { title: 'Old ratio', text: `${ratioText(d.old)}: ${c.olds.map((n, i) => `${n} ${rupees(parts[i] ?? 0)}`).join(', ')}` },
      ],
      explanation: `The reserve${r.profit > 0 ? ' and the accumulated profit' : ''} belong to the old partners, so ${rupees(total)} is credited to ${andList(c.olds)} in their old ratio ${ratioText(d.old)}.`,
      answer,
      narration: `Being the general reserve${r.profit > 0 ? ' and accumulated profit' : ''} transferred to the old partners’ capital accounts in their old ratio.`,
      distractors: [capitalAc(c.incoming), 'Revaluation A/c', 'Bank A/c'],
      errors: [
        err(newParts === null ? [] : [...debits, ...capitalLines([...c.olds, c.incoming], newParts, 'cr')], `Shared it in the new ratio, including ${c.incoming}.`, `The reserve was built up before ${c.incoming} joined, so ${c.incoming} has no share in it.`, true),
        err(equal === null ? [] : [...debits, ...capitalLines(c.olds, equal, 'cr')], 'Shared it equally between the old partners.', 'The old partners built it up in their old ratio.'),
        ...(r.profit > 0 && reserveOnly !== null ? [err([line(RESERVE, 'dr', r.reserve), ...capitalLines(c.olds, reserveOnly, 'cr')], 'Left out the accumulated profit.', 'The credit balance of the Profit and Loss Account is also an undistributed profit of the old partners.')] : []),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const reserve = readAmount(/General Reserve of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const profitText = /credit balance of (₹ [\d,]+) in the Profit and Loss Account/.exec(q.prompt.text)?.[1];
    const profit = profitText === undefined ? 0 : readAmount(profitText);
    if (d === null || !(reserve > 0)) return false;
    const shares = splitFloat(reserve + profit, d.old);
    return entryOk(q, [line(RESERVE, 'dr', reserve), ...(profit > 0 ? [line(PL, 'dr', profit)] : []), ...d.olds.map((n, i) => line(capitalAc(n), 'cr', shares[i] ?? NaN))]);
  },
};

export const entryAccumulatedLossTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-accumulated-loss', 'c3', 'entry', 'medium', 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const loss = multipleOf(rng, [sumOf(d.old), sumOf(d.next), d.old.length], 10000, 200000, 1000);
    if (loss === null) return null;
    const parts = splitWhole(loss, d.old);
    const newParts = splitWhole(loss, d.next);
    const equal = splitWhole(loss, d.old.map(() => 1));
    if (parts === null) return null;
    const answer = [...capitalLines(c.olds, parts, 'dr'), line(PL, 'cr', loss)];
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} Their balance sheet on 31 March ${c.year} shows a debit balance of ${rupees(loss)} in the Profit and Loss Account, on the assets side. ${dealSentence(c, d)} Pass the journal entry on admission for this accumulated loss.`),
      conventions: [RESERVES_CLEARED, FLUCTUATING, WHOLE],
      hints: ['A debit balance in the Profit and Loss Account is a past loss, not an asset.', 'It is borne by the partners who made it.'],
      working: [{ title: 'Old ratio', text: `${ratioText(d.old)}: ${c.olds.map((n, i) => `${n} ${rupees(parts[i] ?? 0)}`).join(', ')}` }],
      explanation: `The loss of ${rupees(loss)} was made before ${c.incoming} joined, so it is debited to ${andList(c.olds)} in their old ratio and the Profit and Loss Account is closed.`,
      answer,
      narration: 'Being the accumulated loss written off to the old partners’ capital accounts in their old ratio.',
      distractors: [capitalAc(c.incoming), 'Revaluation A/c', RESERVE],
      errors: [
        err([line(PL, 'dr', loss), ...capitalLines(c.olds, parts, 'cr')], 'Treated the debit balance as a profit.', 'A debit balance in the Profit and Loss Account is a loss; it reduces the old partners’ capitals.', true),
        err(newParts === null ? [] : [...capitalLines([...c.olds, c.incoming], newParts, 'dr'), line(PL, 'cr', loss)], `Shared the loss in the new ratio, including ${c.incoming}.`, `The loss was made before ${c.incoming} joined.`),
        err(equal === null ? [] : [...capitalLines(c.olds, equal, 'dr'), line(PL, 'cr', loss)], 'Shared the loss equally between the old partners.', 'The old partners bear it in their old ratio.'),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const loss = readAmount(/debit balance of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    if (d === null || !(loss > 0)) return false;
    const shares = splitFloat(loss, d.old);
    return entryOk(q, [...d.olds.map((n, i) => line(capitalAc(n), 'dr', shares[i] ?? NaN)), line(PL, 'cr', loss)]);
  },
};

// ---------------------------------------------------------------- c3: a partner's credit for reserves

export const reserveShareTemplate: Template<NumericQuestion> = {
  ...meta('A17.reserve-partner-share', 'c3', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const ds = [sumOf(d.old), sumOf(d.next), d.old.length];
    const reserve = multipleOf(rng, ds, 30000, 300000, 1000);
    const pl = multipleOf(rng, ds, 5000, 100000, 1000);
    if (reserve === null || pl === null) return null;
    const debit = rng.bool();
    if (debit && pl >= reserve) return null;
    const net = reserve + (debit ? -pl : pl);
    const i = rng.int(0, d.old.length - 1);
    const who = c.olds[i] ?? '';
    const share = (d.old[i] ?? 0) / sumOf(d.old);
    const answer = net * share;
    return numericBody({
      prompt: rich(
        `${opening(c, d.old)} Their balance sheet on 31 March ${c.year} shows a General Reserve of ${rupees(reserve)} and a ${debit ? 'debit' : 'credit'} balance of ${rupees(pl)} in the Profit and Loss Account. ${dealSentence(c, d)} By how much does ${who}’s capital account rise on admission because of these two items?`,
      ),
      conventions: [RESERVES_CLEARED, WHOLE_RUPEES],
      hints: [`A ${debit ? 'debit balance is a past loss and reduces' : 'credit balance is a past profit and adds to'} what the old partners receive.`, 'Share the net amount in the old ratio.'],
      working: [
        { title: 'Net amount', text: `${rupees(reserve)} ${debit ? '-' : '+'} ${rupees(pl)} = ${rupees(net)}` },
        { title: `${who}’s share`, text: `${rupees(net)} × ${fracText(sharesOf(d.old)[i] ?? frac(0))} = ${rupees(answer)}` },
      ],
      explanation: `The reserve ${debit ? 'less the accumulated loss' : 'and the accumulated profit'} belong to the old partners in their old ratio ${ratioText(d.old)}; ${who}’s share is ${rupees(answer)}.`,
      answer,
      errors: [
        err(net * (d.shares[i]?.toNumber() ?? NaN), `Shared the amount in the new ratio, including ${c.incoming}.`, `The reserve and past ${debit ? 'loss' : 'profit'} belong to the partners before ${c.incoming} joined.`, true),
        err(reserve * share, `Left out the ${debit ? 'debit' : 'credit'} balance of the Profit and Loss Account.`, `It is an accumulated ${debit ? 'loss' : 'profit'} of the old partners and is cleared on admission too.`),
        err((reserve + (debit ? pl : -pl)) * share, debit ? 'Added the debit balance as if it were a profit.' : 'Deducted the credit balance as if it were a loss.', debit ? 'A debit balance is a loss and reduces the amount credited.' : 'A credit balance is a profit and adds to the amount credited.'),
        err(net / d.old.length, 'Shared the amount equally between the old partners.', 'The old partners share it in their old ratio.'),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const reserve = readAmount(/General Reserve of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const m = /a (debit|credit) balance of (₹ [\d,]+)/.exec(q.prompt.text);
    const who = /does ([A-Z][a-z]+)’s capital account rise/.exec(q.prompt.text)?.[1];
    if (d === null || m === null || who === undefined) return false;
    const net = reserve + (m[1] === 'debit' ? -1 : 1) * readAmount(m[2]);
    const i = d.olds.indexOf(who);
    return i >= 0 && near(q.answer, (net * (d.old[i] ?? NaN)) / sumOf(d.old)) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c3: true or false on reserves

const tfReserveNew = (c: Cast, rng: Rng): TfItem => {
  const reserve = rng.step(20000, 200000, 10000);
  return {
    statement: `${c.firm} has a General Reserve of ${rupees(reserve)} when ${c.incoming} is admitted. ${c.incoming} is entitled to a share of this reserve in the new profit-sharing ratio.`,
    answer: false,
    reason: 'The reserve was built up out of profits earned before the admission, so it is credited to the old partners in their old ratio; the new partner gets no share of it.',
    mistake: 'Gave the new partner a share of a reserve that existed before admission.',
    why: 'Only profits earned after admission are shared in the new ratio.',
    working: 'Reserve at admission: old partners, old ratio.',
  };
};

const tfLossOld = (c: Cast): TfItem => ({
  statement: `A debit balance in the Profit and Loss Account of ${c.firm} at the time ${c.incoming} is admitted is written off to the old partners’ capital accounts in their old ratio.`,
  answer: true,
  reason: 'The accumulated loss was made by the old partners, so it is debited to their capital accounts in their old ratio before the new partner joins.',
  mistake: 'Thought the new partner shares the accumulated loss.',
  why: 'A loss made before admission belongs to the old partners alone.',
  working: 'Accumulated loss: old partners, old ratio.',
});

const tfReserveSacrifice = (c: Cast): TfItem => ({
  statement: `On ${c.incoming}’s admission to ${c.firm}, the general reserve is credited to the old partners in their sacrificing ratio.`,
  answer: false,
  reason: 'Reserves belong to the old partners in the ratio in which they shared profits when the reserve was built up, which is the old ratio; the sacrificing ratio is used for goodwill.',
  mistake: 'Used the sacrificing ratio for the reserve.',
  why: 'The sacrificing ratio compensates for the profit given up in future, which is a goodwill matter.',
  working: 'Reserve: old ratio. Goodwill: sacrificing ratio.',
});

export const tfReservesTemplate = tfTemplate({
  id: 'A17.tf-reserves',
  conceptId: 'c3',
  difficulty: 'easy',
  items: [tfReserveNew, tfLossOld, tfReserveSacrifice],
  hints: ['When was the reserve or the loss built up?', 'Which ratio did the partners use then?'],
  conventions: [RESERVES_CLEARED],
  judge(prompt) {
    if (/is entitled to a share of this reserve in the new profit-sharing ratio/.test(prompt)) return false;
    if (/debit balance in the Profit and Loss Account .* is written off to the old partners’ capital accounts in their old ratio/.test(prompt)) return true;
    if (/general reserve is credited to the old partners in their sacrificing ratio/.test(prompt)) return false;
    return undefined;
  },
});

export const revaluationTemplates: Template[] = [
  revaluationResultTemplate,
  revaluationShareTemplate,
  entryRevaluationItemTemplate,
  entryRevaluationTransferTemplate,
  formatRevaluationTemplate,
  mcqRevaluationEffectTemplate,
  tfRevaluationTemplate,
  entryReserveTemplate,
  entryAccumulatedLossTemplate,
  reserveShareTemplate,
  tfReservesTemplate,
] as Template[];
