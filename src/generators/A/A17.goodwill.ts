/**
 * A17 concepts c4 (goodwill on admission: premium brought in cash or not) and c5 (hidden goodwill).
 * Goodwill is never raised in the books (AS 26): the new partner's share is adjusted through the capital
 * accounts and credited to the old partners in their sacrificing ratio. Each `verify` rebuilds the answer
 * from the printed admission (shares read back as floats with `readDeal`).
 */
import type { CommonError, EntryLine, EntryQuestion, McqQuestion, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import { frac, hiddenGoodwill, splitWhole, wholeOf } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { WHOLE, WHOLE_RUPEES, andList, near, ratioText, readAmount, rupees, sumOf } from './partnership.shared';
import {
  BY_BANK,
  FLUCTUATING,
  NO_GOODWILL_ACCOUNT,
  PREMIUM_ACCOUNT,
  RESERVES_CLEARED,
  answerText,
  capitalAc,
  capitalLines,
  castOf,
  dealSentence,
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
  readDeal,
  sameSplit,
  tfTemplate,
  tries,
  type Cast,
  type Deal,
  type TfItem,
} from './A17.shared';

const PREMIUM = 'Premium for Goodwill A/c';
const BANK = 'Bank A/c';
const GOODWILL = 'Goodwill A/c';

/** Deals in which the sacrificing ratio differs from the old ratio, so the two cannot be confused unseen. */
const SAC_DIFFERS = ['equal', 'stated', 'ownPart', 'wholePart'] as const;

/** A deal whose sacrificing ratio is not the old ratio. */
function differingDeal(rng: Rng, nOld: number): Deal | null {
  const d = makeDeal(rng, nOld, SAC_DIFFERS);
  if (d === null || d.sacRatio === null || d.sac.some((x) => x.numerator === 0) || sameSplit(d.sacRatio, d.old)) return null;
  return d;
}

/**
 * Firm's goodwill such that every old partner's compensation (goodwill x sacrifice) is a whole rupee, and so
 * is the premium split in the old ratio, the new ratio or equally (the named mistakes).
 */
function goodwillFor(rng: Rng, d: Deal, min = 60000, max = 900000): number | null {
  const q = d.s.denominator;
  return multipleOf(rng, [...d.sac.map((x) => x.denominator), q * sumOf(d.old), q * sumOf(d.next), q * d.old.length], min, max, 1000);
}

/** Each old partner's credit for goodwill: firm's goodwill x that partner's sacrifice. */
const credits = (g: number, d: Deal) => d.sac.map((x) => wholeOf(g, x) ?? NaN);

const sacLine = (c: Cast, d: Deal) => c.olds.map((n, i) => `${n} ${fracText(d.sac[i] ?? frac(0))}`).join(', ');

/** Goodwill of the firm read back from the prompt. */
const goodwillIn = (text: string) => readAmount(/goodwill of the firm is valued at (₹ [\d,]+)/.exec(text)?.[1]);

// ---------------------------------------------------------------- c4: the premium the new partner brings

export const premiumAmountTemplate: Template<NumericQuestion> = {
  ...meta('A17.premium-amount', 'c4', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated', 'ownPart', 'wholePart']);
    if (d === null) return null;
    const g = multipleOf(rng, [d.s.denominator, d.old.length + 1], 60000, 900000, 1000);
    if (g === null) return null;
    const answer = wholeOf(g, d.s);
    if (answer === null) return null;
    return numericBody({
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} The goodwill of the firm is valued at ${rupees(g)}. How much must ${c.incoming} bring in cash as premium for goodwill?`),
      conventions: [NO_GOODWILL_ACCOUNT, WHOLE_RUPEES],
      hints: [`Find ${c.incoming}’s share of profit first.`, 'The premium is the new partner’s share of the firm’s goodwill.'],
      working: [
        { title: `${c.incoming}’s share`, text: d.kind === 'oldRatio' || d.kind === 'equal' ? fracText(d.s) : `${fracText(d.s)} (from the new ratio ${ratioText(d.next)})` },
        { title: 'Premium', text: `${rupees(g)} × ${fracText(d.s)} = ${rupees(answer)}` },
      ],
      explanation: `${c.incoming} buys a ${fracText(d.s)} share of future profits, so ${c.incoming} pays for ${fracText(d.s)} of the goodwill: ${rupees(answer)}.`,
      answer,
      errors: [
        err(g - answer, 'Took the old partners’ combined share of goodwill.', `${c.incoming} pays only for the ${fracText(d.s)} share being bought.`, true),
        err(g, 'Charged the whole of the firm’s goodwill.', `${c.incoming} buys only a ${fracText(d.s)} share, so pays for that share of goodwill.`),
        err(g / (d.old.length + 1), 'Divided the goodwill equally between all the partners.', `The premium follows ${c.incoming}’s share of profit, not the number of partners.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const g = goodwillIn(q.prompt.text);
    return d !== null && near(q.answer, g * (d.shares[d.shares.length - 1] ?? NaN)) && q.errors.some((e) => e.key === true);
  },
};

export const premiumCreditTemplate: Template<NumericQuestion> = {
  ...meta('A17.premium-credit', 'c4', 'numeric', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = differingDeal(rng, c.olds.length);
    if (d === null) return null;
    const g = goodwillFor(rng, d);
    if (g === null) return null;
    const premium = wholeOf(g, d.s) ?? NaN;
    const cr = credits(g, d);
    const i = rng.int(0, d.old.length - 1);
    const who = c.olds[i] ?? '';
    const oldShare = (d.old[i] ?? 0) / sumOf(d.old);
    const newOld = d.shares.slice(0, -1).map((x) => x.toNumber());
    return numericBody({
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} The goodwill of the firm is valued at ${rupees(g)}, and ${c.incoming} brings the share of goodwill in cash. How much of this premium is credited to ${who}’s capital account?`),
      conventions: [NO_GOODWILL_ACCOUNT, WHOLE_RUPEES],
      hints: ['The premium compensates the old partners for the profit they give up.', 'Share it in the sacrificing ratio.'],
      working: [
        { title: 'Premium', text: `${rupees(g)} × ${fracText(d.s)} = ${rupees(premium)}` },
        { title: 'Sacrifices', text: `${sacLine(c, d)}${d.sacRatio ? `, a ratio of ${ratioText(d.sacRatio)}` : ''}` },
        { title: `${who}’s credit`, text: `${rupees(g)} × ${fracText(d.sac[i] ?? frac(0))} = ${rupees(cr[i] ?? NaN)}` },
      ],
      explanation: `Each old partner is paid for the share of profit given up, so the premium of ${rupees(premium)} is shared in the sacrificing ratio ${ratioText(d.sacRatio ?? [])}; ${who} gets ${rupees(cr[i] ?? NaN)}.`,
      answer: cr[i] ?? NaN,
      errors: [
        err(premium * oldShare, 'Shared the premium in the old ratio.', 'The premium pays for the profit each partner gives up, so it is shared in the sacrificing ratio, which differs from the old ratio here.', true),
        err((premium * (newOld[i] ?? NaN)) / sumOf(newOld), 'Shared the premium in the old partners’ new ratio.', 'The new ratio shows what each partner keeps; the premium follows what each gives up.'),
        err(premium / d.old.length, 'Shared the premium equally between the old partners.', 'The partners do not give up equal shares here.'),
        err(g * oldShare, 'Shared the firm’s whole goodwill in the old ratio.', `${c.incoming} brings only ${fracText(d.s)} of the goodwill.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const who = /credited to ([A-Z][a-z]+)’s capital account/.exec(q.prompt.text)?.[1];
    if (d === null || who === undefined) return false;
    const i = d.olds.indexOf(who);
    return i >= 0 && near(q.answer, goodwillIn(q.prompt.text) * (d.sac[i] ?? NaN)) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c4: entries for goodwill

/** Capital brought in, in whole ₹ 10,000s. */
const capitalFor = (rng: Rng) => rng.step(100000, 800000, 10000);

export const entryPremiumCashTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-capital-and-premium', 'c4', 'entry', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const g = multipleOf(rng, [d.s.denominator], 60000, 900000, 1000);
    const premium = g === null ? null : wholeOf(g, d.s);
    if (g === null || premium === null) return null;
    const k = capitalFor(rng);
    const answer = [line(BANK, 'dr', k + premium), line(capitalAc(c.incoming), 'cr', k), line(PREMIUM, 'cr', premium)];
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} The goodwill of the firm is valued at ${rupees(g)}. ${c.incoming} brings ${rupees(k)} as capital and the share of goodwill in cash. Pass the journal entry for the cash brought in.`),
      conventions: [PREMIUM_ACCOUNT, NO_GOODWILL_ACCOUNT, BY_BANK, WHOLE],
      hints: [`Premium = goodwill × ${c.incoming}’s share.`, 'Capital and premium are credited to different accounts.'],
      working: [
        { title: 'Premium', text: `${rupees(g)} × ${fracText(d.s)} = ${rupees(premium)}` },
        { title: 'Cash brought in', text: `${rupees(k)} + ${rupees(premium)} = ${rupees(k + premium)}` },
      ],
      explanation: `The bank receives ${rupees(k + premium)}: the capital of ${rupees(k)} is credited to ${capitalAc(c.incoming)} and the premium of ${rupees(premium)} to the ${PREMIUM}, from which it will go to the old partners.`,
      answer,
      narration: `Being capital and premium for goodwill brought in by ${c.incoming}.`,
      distractors: [GOODWILL, capitalAc(c.olds[0] ?? ''), 'Cash A/c'],
      errors: [
        err([line(BANK, 'dr', k + premium), line(capitalAc(c.incoming), 'cr', k + premium)], `Credited the premium to ${capitalAc(c.incoming)}.`, `The premium is not ${c.incoming}’s capital; it is paid for goodwill and belongs to the old partners.`, true),
        err([line(BANK, 'dr', k), line(capitalAc(c.incoming), 'cr', k)], 'Recorded the capital only.', 'The premium is brought in cash too and must be recorded.'),
        err([line(BANK, 'dr', k + g), line(capitalAc(c.incoming), 'cr', k), line(PREMIUM, 'cr', g)], 'Took the firm’s whole goodwill as the premium.', `${c.incoming} pays only for a ${fracText(d.s)} share of goodwill.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const k = readAmount(/brings (₹ [\d,]+) as capital/.exec(q.prompt.text)?.[1]);
    if (d === null || !(k > 0)) return false;
    const premium = goodwillIn(q.prompt.text) * (d.shares[d.shares.length - 1] ?? NaN);
    return entryOk(q, [line(BANK, 'dr', k + premium), line(capitalAc(d.incoming), 'cr', k), line(PREMIUM, 'cr', premium)]);
  },
};

export const entryPremiumDistributionTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-premium-distribution', 'c4', 'entry', 'medium', 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = differingDeal(rng, c.olds.length);
    if (d === null) return null;
    const g = goodwillFor(rng, d);
    if (g === null) return null;
    const premium = wholeOf(g, d.s) ?? NaN;
    const cr = credits(g, d);
    const oldSplit = splitWhole(premium, d.old);
    const newSplit = splitWhole(premium, d.next);
    const answer = [line(PREMIUM, 'dr', premium), ...capitalLines(c.olds, cr, 'cr')];
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} The goodwill of the firm is valued at ${rupees(g)}. ${c.incoming} has brought the share of goodwill in cash, and it stands to the credit of the ${PREMIUM}. Pass the journal entry to transfer the premium.`),
      conventions: [PREMIUM_ACCOUNT, NO_GOODWILL_ACCOUNT, FLUCTUATING, WHOLE],
      hints: ['The premium compensates the partners who give up profit.', 'Use the sacrificing ratio.'],
      working: [
        { title: 'Premium', text: `${rupees(g)} × ${fracText(d.s)} = ${rupees(premium)}` },
        { title: 'Sacrifices', text: sacLine(c, d) },
        { title: 'Credits', text: c.olds.map((n, i) => `${n} ${rupees(cr[i] ?? NaN)}`).join(', ') },
      ],
      explanation: `The ${PREMIUM} is closed by crediting the old partners in their sacrificing ratio ${ratioText(d.sacRatio ?? [])}, the ratio in which they give up profit to ${c.incoming}.`,
      answer,
      narration: 'Being the premium for goodwill credited to the sacrificing partners.',
      distractors: [capitalAc(c.incoming), GOODWILL, BANK],
      errors: [
        err(oldSplit === null ? [] : [line(PREMIUM, 'dr', premium), ...capitalLines(c.olds, oldSplit, 'cr')], 'Shared the premium in the old ratio.', 'The premium follows what each partner gives up: the sacrificing ratio, which differs from the old ratio here.', true),
        err(newSplit === null ? [] : [line(PREMIUM, 'dr', premium), ...capitalLines([...c.olds, c.incoming], newSplit, 'cr')], `Shared the premium in the new ratio, including ${c.incoming}.`, `${c.incoming} paid the premium and cannot be compensated by it.`),
        err(answer.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }) as EntryLine), 'Reversed the debit and the credit.', `The ${PREMIUM} has a credit balance, so it is debited to close it.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    if (d === null) return false;
    const g = goodwillIn(q.prompt.text);
    const premium = g * (d.shares[d.shares.length - 1] ?? NaN);
    return entryOk(q, [line(PREMIUM, 'dr', premium), ...d.olds.map((n, i) => line(capitalAc(n), 'cr', g * (d.sac[i] ?? NaN)))]);
  },
};

export const entryGoodwillNotBroughtTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-goodwill-not-brought', 'c4', 'entry', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = differingDeal(rng, c.olds.length);
    if (d === null) return null;
    const g = goodwillFor(rng, d);
    if (g === null) return null;
    const share = wholeOf(g, d.s) ?? NaN;
    const cr = credits(g, d);
    const n = capitalAc(c.incoming);
    const oldSplit = splitWhole(share, d.old);
    const wholeSplit = splitWhole(g, d.sac);
    const answer = [line(n, 'dr', share), ...capitalLines(c.olds, cr, 'cr')];
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} The goodwill of the firm is valued at ${rupees(g)}. ${c.incoming} brings capital in cash but cannot bring any premium for goodwill. Pass the journal entry for goodwill.`),
      conventions: [NO_GOODWILL_ACCOUNT, FLUCTUATING, WHOLE],
      hints: [`${c.incoming} still owes the old partners for the share of goodwill.`, `Charge it to ${c.incoming}’s capital account and credit the sacrificing partners.`],
      working: [
        { title: `${c.incoming}’s share of goodwill`, text: `${rupees(g)} × ${fracText(d.s)} = ${rupees(share)}` },
        { title: 'Sacrifices', text: sacLine(c, d) },
        { title: 'Credits', text: c.olds.map((x, i) => `${x} ${rupees(cr[i] ?? NaN)}`).join(', ') },
      ],
      explanation: `${c.incoming}’s capital account is debited with ${rupees(share)}, the share of goodwill not paid in cash, and the old partners are credited in their sacrificing ratio ${ratioText(d.sacRatio ?? [])}.`,
      answer,
      narration: `Being ${c.incoming}’s share of goodwill adjusted through the capital accounts.`,
      distractors: [GOODWILL, PREMIUM, BANK],
      errors: [
        err(oldSplit === null ? [] : [line(n, 'dr', share), ...capitalLines(c.olds, oldSplit, 'cr')], 'Credited the old partners in their old ratio.', 'Goodwill compensates each partner for the profit given up, so the sacrificing ratio applies; here it differs from the old ratio.', true),
        err(wholeSplit === null ? [] : [line(n, 'dr', g), ...capitalLines(c.olds, wholeSplit, 'cr')], `Debited ${c.incoming} with the firm’s whole goodwill.`, `${c.incoming} pays only for the ${fracText(d.s)} share acquired.`),
        err(answer.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }) as EntryLine), 'Reversed the debit and the credit.', `${c.incoming} owes the goodwill, so ${c.incoming}’s capital is debited.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    if (d === null) return false;
    const g = goodwillIn(q.prompt.text);
    return entryOk(q, [line(capitalAc(d.incoming), 'dr', g * (d.shares[d.shares.length - 1] ?? NaN)), ...d.olds.map((n, i) => line(capitalAc(n), 'cr', g * (d.sac[i] ?? NaN)))]);
  },
};

const PAID: [number, number][] = [[1, 2], [2, 5], [3, 5], [1, 4], [3, 4], [1, 3], [2, 3]];

export const entryGoodwillPartlyTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-goodwill-partly-brought', 'c4', 'entry', 'complex', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = differingDeal(rng, 2);
    if (d === null) return null;
    const g = goodwillFor(rng, d);
    if (g === null) return null;
    const share = wholeOf(g, d.s) ?? NaN;
    const [p, q] = rng.pick(PAID);
    const paid = wholeOf(share, frac(p, q));
    if (paid === null || paid % 1000 !== 0) return null;
    const owed = share - paid;
    const cr = credits(g, d);
    const n = capitalAc(c.incoming);
    const answer = [line(PREMIUM, 'dr', paid), line(n, 'dr', owed), ...capitalLines(c.olds, cr, 'cr')];
    const cashOnly = splitWhole(paid, d.sac);
    const oldSplit = splitWhole(share, d.old);
    const doubled = splitWhole(paid + share, d.sac);
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} The goodwill of the firm is valued at ${rupees(g)}. ${c.incoming} can bring only ${rupees(paid)} of the share of goodwill in cash; this amount stands to the credit of the ${PREMIUM}. Pass the single journal entry that adjusts goodwill.`),
      conventions: [PREMIUM_ACCOUNT, NO_GOODWILL_ACCOUNT, FLUCTUATING, WHOLE],
      hints: [`Find ${c.incoming}’s full share of goodwill.`, `The part not brought in cash is charged to ${c.incoming}’s capital account.`, 'The old partners receive the full share, in their sacrificing ratio.'],
      working: [
        { title: `${c.incoming}’s share of goodwill`, text: `${rupees(g)} × ${fracText(d.s)} = ${rupees(share)}` },
        { title: 'Not brought in cash', text: `${rupees(share)} - ${rupees(paid)} = ${rupees(owed)}` },
        { title: 'Credits (sacrificing ratio)', text: c.olds.map((x, i) => `${x} ${rupees(cr[i] ?? NaN)}`).join(', ') },
      ],
      explanation: `The ${PREMIUM} is cleared with ${rupees(paid)}, ${c.incoming}’s capital is debited with the unpaid ${rupees(owed)}, and the old partners are credited with the full ${rupees(share)} in their sacrificing ratio.`,
      answer,
      narration: `Being goodwill adjusted, part in cash and part through ${c.incoming}’s capital account.`,
      distractors: [GOODWILL, BANK],
      errors: [
        err(cashOnly === null ? [] : [line(PREMIUM, 'dr', paid), ...capitalLines(c.olds, cashOnly, 'cr')], 'Credited the old partners with the cash brought in only.', `${c.incoming} owes the full share of goodwill; the unpaid ${rupees(owed)} is charged to ${c.incoming}’s capital account.`, true),
        err(oldSplit === null ? [] : [line(PREMIUM, 'dr', paid), line(n, 'dr', owed), ...capitalLines(c.olds, oldSplit, 'cr')], 'Credited the old partners in their old ratio.', 'Goodwill is shared in the sacrificing ratio, which differs from the old ratio here.'),
        err(doubled === null ? [] : [line(PREMIUM, 'dr', paid), line(n, 'dr', share), ...capitalLines(c.olds, doubled, 'cr')], `Charged ${c.incoming}’s capital with the full share as well as taking the cash.`, 'The cash brought in already settles part of the share; only the rest is charged to capital.'),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const paid = readAmount(/can bring only (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    if (d === null || !(paid > 0)) return false;
    const g = goodwillIn(q.prompt.text);
    const share = g * (d.shares[d.shares.length - 1] ?? NaN);
    return entryOk(q, [line(PREMIUM, 'dr', paid), line(capitalAc(d.incoming), 'dr', share - paid), ...d.olds.map((n, i) => line(capitalAc(n), 'cr', g * (d.sac[i] ?? NaN)))]);
  },
};

export const entryExistingGoodwillTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-existing-goodwill', 'c4', 'entry', 'medium', 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = differingDeal(rng, c.olds.length);
    if (d === null) return null;
    const amount = multipleOf(rng, [sumOf(d.old), sumOf(d.next), ...d.sac.map((x) => x.denominator), d.s.denominator], 20000, 300000, 1000);
    if (amount === null) return null;
    const parts = splitWhole(amount, d.old);
    const newSplit = splitWhole(amount, d.next);
    const sacSplit = splitWhole(amount, d.sac);
    if (parts === null) return null;
    const answer = [...capitalLines(c.olds, parts, 'dr'), line(GOODWILL, 'cr', amount)];
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} Their balance sheet on 31 March ${c.year} shows Goodwill of ${rupees(amount)}. ${dealSentence(c, d)} Pass the journal entry to write off the goodwill already in the books.`),
      conventions: ['Goodwill already in the books is written off on admission.', FLUCTUATING, WHOLE],
      hints: ['The goodwill in the books was recorded while the old partners owned the firm.', 'Write it off in the ratio they then shared profits.'],
      working: [{ title: 'Old ratio', text: `${ratioText(d.old)}: ${c.olds.map((n, i) => `${n} ${rupees(parts[i] ?? 0)}`).join(', ')}` }],
      explanation: `The existing goodwill of ${rupees(amount)} is written off to ${andList(c.olds)} in their old ratio ${ratioText(d.old)}.`,
      answer,
      narration: 'Being existing goodwill written off to the old partners in their old ratio.',
      distractors: [capitalAc(c.incoming), PREMIUM, 'Revaluation A/c'],
      errors: [
        err(newSplit === null ? [] : [...capitalLines([...c.olds, c.incoming], newSplit, 'dr'), line(GOODWILL, 'cr', amount)], `Wrote it off in the new ratio, including ${c.incoming}.`, `The goodwill was recorded before ${c.incoming} joined; ${c.incoming} bears none of it.`, true),
        err(sacSplit === null ? [] : [...capitalLines(c.olds, sacSplit, 'dr'), line(GOODWILL, 'cr', amount)], 'Wrote it off in the sacrificing ratio.', 'Existing goodwill belongs to the old partners in their old ratio; the sacrificing ratio is for the new partner’s premium.'),
        err([line(GOODWILL, 'dr', amount), ...capitalLines(c.olds, parts, 'cr')], 'Credited the capital accounts.', 'Writing off an asset reduces the capitals, so they are debited.'),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const amount = readAmount(/shows Goodwill of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    if (d === null || !(amount > 0)) return false;
    return entryOk(q, [...d.olds.map((n, i) => line(capitalAc(n), 'dr', (amount * (d.old[i] ?? NaN)) / sumOf(d.old))), line(GOODWILL, 'cr', amount)]);
  },
};

// ---------------------------------------------------------------- c4: mcq on the treatment of goodwill

const T = {
  premiumSac: 'Credit the premium to the old partners’ capital accounts in their sacrificing ratio',
  premiumOld: 'Credit the premium to the old partners’ capital accounts in their old ratio',
  premiumNew: 'Credit the premium to all the partners’ capital accounts in the new ratio',
  chargeSac: 'Debit the new partner’s capital account with that share of goodwill and credit the old partners in their sacrificing ratio',
  chargeOld: 'Debit the new partner’s capital account with that share of goodwill and credit the old partners in their old ratio',
  noEntry: 'Pass no entry in the firm’s books',
  writeOffOld: 'Write it off to the old partners’ capital accounts in their old ratio',
  writeOffNew: 'Write it off to all the partners’ capital accounts in the new ratio',
  writeOffSac: 'Write it off to the old partners’ capital accounts in their sacrificing ratio',
} as const;

type Scenario = 'cash' | 'capital' | 'private' | 'existing';

const SCENES: Record<Scenario, { text: (c: Cast) => string; correct: string; errors: CommonError<string>[] }> = {
  cash: {
    text: (c) => `${c.incoming} joins ${c.firm} and brings the share of goodwill in cash, which is credited to a Premium for Goodwill Account. How is the premium then treated?`,
    correct: T.premiumSac,
    errors: [
      err(T.premiumOld, 'Shared the premium in the old ratio.', 'The premium pays for profit given up, so it follows the sacrificing ratio.', true),
      err(T.premiumNew, 'Shared the premium with the new partner.', 'The new partner paid the premium and cannot be compensated by it.'),
      err(T.noEntry, 'Thought a premium needs no entry.', 'Cash brought into the firm is always recorded.'),
    ],
  },
  capital: {
    text: (c) => `${c.incoming} joins ${c.firm} but cannot bring the share of goodwill in cash. How is goodwill adjusted?`,
    correct: T.chargeSac,
    errors: [
      err(T.noEntry, 'Thought no entry is needed when no cash comes in.', 'The new partner still owes the old partners for goodwill; it is adjusted through the capital accounts.', true),
      err(T.chargeOld, 'Credited the old partners in their old ratio.', 'Goodwill compensates for profit given up, so the sacrificing ratio applies.'),
      err(T.premiumNew, 'Shared goodwill with the new partner.', 'The new partner is the one paying for goodwill.'),
    ],
  },
  private: {
    text: (c) => `${c.incoming} joins ${c.firm} and pays the share of goodwill privately to the old partners, outside the business. What entry is passed in the firm’s books?`,
    correct: T.noEntry,
    errors: [
      err(T.premiumSac, 'Recorded a payment made outside the firm.', 'The money never passes through the firm, so its books record nothing.', true),
      err(T.chargeSac, 'Charged the new partner’s capital for goodwill already paid.', 'The old partners have been paid in full privately.'),
      err(T.premiumOld, 'Recorded a payment made outside the firm, in the old ratio.', 'The firm’s books are not affected by a private payment.'),
    ],
  },
  existing: {
    text: (c) => `When ${c.incoming} is admitted, goodwill already appears in the balance sheet of ${c.firm}, and the partners decide to write it off. How is it written off?`,
    correct: T.writeOffOld,
    errors: [
      err(T.writeOffNew, 'Wrote it off in the new ratio.', 'The goodwill arose before the admission, so only the old partners bear it, in their old ratio.', true),
      err(T.writeOffSac, 'Wrote it off in the sacrificing ratio.', 'The sacrificing ratio is for the new partner’s premium; existing goodwill follows the old ratio.'),
      err(T.noEntry, 'Left the goodwill in the books.', 'The partners have decided to write it off, which needs an entry.'),
    ],
  },
};

export const mcqGoodwillTreatmentTemplate: Template<McqQuestion> = {
  ...meta('A17.mcq-goodwill-treatment', 'c4', 'mcq', 'easy', 1),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const key = rng.pick(['cash', 'capital', 'private', 'existing'] as const);
    const s = SCENES[key];
    return mcqBody(rng, {
      prompt: rich(s.text(c)),
      conventions: [NO_GOODWILL_ACCOUNT, FLUCTUATING],
      hints: ['Does cash come into the firm?', 'Whose profit share is being bought?'],
      working: [{ title: 'Treatment', text: s.correct }],
      explanation: `${s.correct}.`,
      correct: s.correct,
      errors: s.errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const want = t.includes('pays the share of goodwill privately')
      ? T.noEntry
      : t.includes('cannot bring the share of goodwill')
        ? T.chargeSac
        : t.includes('goodwill already appears')
          ? T.writeOffOld
          : t.includes('credited to a Premium for Goodwill Account')
            ? T.premiumSac
            : '';
    return answerText(q) === want && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c4: true or false on goodwill

const tfPremiumOld = (c: Cast): TfItem => ({
  statement: `${c.incoming} brings a premium for goodwill on joining ${c.firm}. The premium is always credited to the old partners in their old ratio.`,
  answer: false,
  reason: 'The premium compensates each old partner for the profit given up, so it is credited in the sacrificing ratio; that equals the old ratio only when the new share is given up in the old ratio.',
  mistake: 'Took the old ratio as the rule for the premium.',
  why: 'The premium follows the sacrifice each partner makes.',
  working: 'Premium: sacrificing ratio.',
});

const tfCharge = (c: Cast): TfItem => ({
  statement: `${c.incoming} cannot bring a premium for goodwill on joining ${c.firm}. ${c.incoming}’s capital account is debited with ${c.incoming}’s share of goodwill and the sacrificing partners are credited.`,
  answer: true,
  reason: 'Goodwill is not raised in the books, so the new partner’s share of goodwill is adjusted through the capital accounts: the new partner’s capital is debited and the sacrificing partners are credited.',
  mistake: 'Thought no entry is needed when no premium is brought.',
  why: 'The new partner still owes the old partners for goodwill.',
  working: `Debit ${capitalAc(c.incoming)}; credit the sacrificing partners.`,
});

const tfPrivate = (c: Cast): TfItem => ({
  statement: `${c.incoming} pays the share of goodwill to the old partners of ${c.firm} privately. The payment is recorded through the Premium for Goodwill Account.`,
  answer: false,
  reason: 'A premium paid privately never enters the firm, so no entry is made in the firm’s books.',
  mistake: 'Recorded a payment made outside the firm.',
  why: 'The firm’s books record only what passes through the firm.',
  working: 'Private payment: no entry.',
});

export const tfGoodwillTemplate = tfTemplate({
  id: 'A17.tf-goodwill',
  conceptId: 'c4',
  difficulty: 'medium',
  items: [tfPremiumOld, tfCharge, tfPrivate],
  hints: ['Is cash coming into the firm?', 'Goodwill compensates for profit given up.'],
  conventions: [NO_GOODWILL_ACCOUNT, FLUCTUATING],
  judge(prompt) {
    if (/always credited to the old partners in their old ratio/.test(prompt)) return false;
    if (/cannot bring a premium .* capital account is debited with .* share of goodwill and the sacrificing partners are credited/.test(prompt)) return true;
    if (/privately\. The payment is recorded/.test(prompt)) return false;
    return undefined;
  },
});

// ---------------------------------------------------------------- c5: hidden goodwill

const PROPORTION = (c: Cast) => `${c.incoming} brings capital but no premium for goodwill, and the capital is to be in proportion to ${c.incoming}’s share of profit.`;

interface Hidden {
  d: Deal;
  k: number;
  caps: number[];
  hidden: number;
}

/** A capital for the new partner and old capitals that leave a positive hidden goodwill in whole thousands. */
function hiddenFor(rng: Rng, d: Deal, needWhole: Fraction[] = []): Hidden | null {
  const k = multipleOf(rng, [d.s.numerator], 60000, 600000, 10000);
  if (k === null) return null;
  const implied = frac(k).div(d.s).toNumber();
  const room = implied - k; // old capitals must total less than this
  if (room < 60000 * d.old.length) return null;
  const caps = d.old.map(() => rng.step(40000, Math.max(40000, Math.floor((room * 0.85) / d.old.length / 10000) * 10000), 10000));
  const h = hiddenGoodwill(caps, k, d.s);
  if (h.denominator !== 1 || h.numerator <= 0 || h.numerator % 1000 !== 0) return null;
  if (!needWhole.every((f) => frac(h.numerator).mul(f).denominator === 1)) return null;
  return { d, k, caps, hidden: h.numerator };
}

const capTable = (c: Cast, caps: number[], head: string) => table(['Partner', head], c.olds.map((n, i) => [n, rupees(caps[i] ?? 0)]));

export const hiddenGoodwillTemplate: Template<NumericQuestion> = {
  ...meta('A17.hidden-goodwill', 'c5', 'numeric', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const h = hiddenFor(rng, d);
    if (h === null) return null;
    const implied = frac(h.k).div(d.s).toNumber();
    const total = sumOf(h.caps) + h.k;
    return numericBody({
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} ${PROPORTION(c)} ${c.incoming} brings ${rupees(h.k)}. The old partners’ capitals after all adjustments are shown below. Calculate the hidden goodwill of the firm.`, [capTable(c, h.caps, 'Capital after adjustments')]),
      conventions: [NO_GOODWILL_ACCOUNT, WHOLE_RUPEES],
      hints: [`${c.incoming}’s capital ÷ ${c.incoming}’s share gives the whole capital the firm should have.`, 'Deduct the capital the partners actually have, the new partner’s included.'],
      working: [
        { title: 'Total capital implied', text: `${rupees(h.k)} ÷ ${fracText(d.s)} = ${rupees(implied)}` },
        { title: 'Actual capital', text: `${h.caps.map(rupees).join(' + ')} + ${rupees(h.k)} = ${rupees(total)}` },
        { title: 'Hidden goodwill', text: `${rupees(implied)} - ${rupees(total)} = ${rupees(h.hidden)}` },
      ],
      explanation: `${c.incoming}’s capital values the whole firm at ${rupees(implied)}; the partners’ capitals come to only ${rupees(total)}, so the difference of ${rupees(h.hidden)} is goodwill not shown in the books.`,
      answer: h.hidden,
      errors: [
        err(implied - sumOf(h.caps), `Left ${c.incoming}’s own capital out of the actual capital.`, `The actual capital of the new firm includes the ${rupees(h.k)} that ${c.incoming} brings.`, true),
        err(h.hidden * d.s.toNumber(), `Gave ${c.incoming}’s share of the goodwill.`, 'The question asks for the goodwill of the whole firm.'),
        err(implied, 'Took the implied total capital as the goodwill.', 'Goodwill is only the part of that total not covered by actual capital.'),
        err((sumOf(h.caps) / (1 - d.s.toNumber())) - total, 'Worked out the total capital from the old partners’ capitals.', `Here ${c.incoming}’s capital fixes the total: divide it by ${c.incoming}’s share.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const k = readAmount(/brings (₹ [\d,]+)\./.exec(q.prompt.text)?.[1]);
    const caps = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    if (d === null || !(k > 0) || caps.length !== d.olds.length) return false;
    const s = d.shares[d.shares.length - 1] ?? NaN;
    return near(q.answer, k / s - sumOf(caps) - k) && q.errors.some((e) => e.key === true);
  },
};

export const hiddenGoodwillShareTemplate: Template<NumericQuestion> = {
  ...meta('A17.hidden-goodwill-share', 'c5', 'numeric', 'complex', 4, 2),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = makeDeal(rng, 2, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const h = hiddenFor(rng, d, [d.s]);
    if (h === null) return null;
    // Split each adjusted capital into a balance-sheet capital plus the reserve and revaluation profit credited to it.
    const reserve = multipleOf(rng, [sumOf(d.old)], 10000, 120000, 1000);
    const reval = multipleOf(rng, [sumOf(d.old)], 6000, 90000, 1000);
    if (reserve === null || reval === null) return null;
    const rParts = splitWhole(reserve, d.old) ?? [];
    const vParts = splitWhole(reval, d.old) ?? [];
    const before = h.caps.map((x, i) => x - (rParts[i] ?? 0) - (vParts[i] ?? 0));
    if (before.some((x) => x < 30000)) return null;
    const answer = wholeOf(h.hidden, d.s);
    if (answer === null) return null;
    const implied = frac(h.k).div(d.s).toNumber();
    const s = d.s.toNumber();
    return numericBody({
      prompt: rich(
        `${opening(c, d.old)} Their balance sheet on 31 March ${c.year} shows the capitals below and a General Reserve of ${rupees(reserve)}. ${dealSentence(c, d)} Revaluation on admission shows a profit of ${rupees(reval)}. ${PROPORTION(c)} ${c.incoming} brings ${rupees(h.k)}. With what amount is ${c.incoming}’s capital account debited for goodwill?`,
        [capTable(c, before, 'Capital in the balance sheet')],
      ),
      conventions: [RESERVES_CLEARED, NO_GOODWILL_ACCOUNT, FLUCTUATING, WHOLE_RUPEES],
      hints: ['Adjust the old capitals for the reserve and the revaluation profit first.', 'Find the hidden goodwill of the whole firm.', `${c.incoming} is charged only with ${c.incoming}’s share of it.`],
      working: [
        { title: 'Old capitals after adjustments', text: `${before.map(rupees).join(' + ')} + ${rupees(reserve)} + ${rupees(reval)} = ${rupees(sumOf(h.caps))}` },
        { title: 'Hidden goodwill', text: `${rupees(h.k)} ÷ ${fracText(d.s)} - (${rupees(sumOf(h.caps))} + ${rupees(h.k)}) = ${rupees(implied)} - ${rupees(sumOf(h.caps) + h.k)} = ${rupees(h.hidden)}` },
        { title: `${c.incoming}’s share`, text: `${rupees(h.hidden)} × ${fracText(d.s)} = ${rupees(answer)}` },
      ],
      explanation: `The firm’s hidden goodwill is ${rupees(h.hidden)}; ${c.incoming} pays for a ${fracText(d.s)} share of it through the capital account, ${rupees(answer)}, which is credited to the sacrificing partners.`,
      answer,
      errors: [
        err((implied - sumOf(before) - h.k) * s, 'Used the capitals before the reserve and revaluation profit.', 'The reserve and the revaluation profit belong to the old partners and are added to their capitals first.', true),
        err(h.hidden, 'Charged the firm’s whole hidden goodwill.', `${c.incoming} pays only for the ${fracText(d.s)} share acquired.`),
        err((implied - sumOf(h.caps)) * s, `Left ${c.incoming}’s own capital out of the actual capital.`, `The actual capital includes ${c.incoming}’s ${rupees(h.k)}.`),
        err((implied - sumOf(before) - reserve - h.k) * s, 'Added the reserve but left out the revaluation profit.', 'The revaluation profit is credited to the old partners too, before goodwill is worked out.'),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const reserve = readAmount(/General Reserve of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const reval = readAmount(/shows a profit of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const k = readAmount(/brings (₹ [\d,]+)\./.exec(q.prompt.text)?.[1]);
    const caps = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    if (d === null || !(k > 0)) return false;
    const s = d.shares[d.shares.length - 1] ?? NaN;
    return near(q.answer, (k / s - (sumOf(caps) + reserve + reval + k)) * s) && q.errors.some((e) => e.key === true);
  },
};

export const entryHiddenGoodwillTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-hidden-goodwill', 'c5', 'entry', 'complex', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = differingDeal(rng, 2);
    if (d === null) return null;
    const h = hiddenFor(rng, d, [d.s, ...d.sac]);
    if (h === null) return null;
    const share = wholeOf(h.hidden, d.s) ?? NaN;
    const cr = d.sac.map((x) => wholeOf(h.hidden, x) ?? NaN);
    const n = capitalAc(c.incoming);
    const implied = frac(h.k).div(d.s).toNumber();
    const answer = [line(n, 'dr', share), ...capitalLines(c.olds, cr, 'cr')];
    const wholeSac = splitWhole(h.hidden, d.sac);
    const oldSplit = splitWhole(share, d.old);
    const noK = implied - sumOf(h.caps);
    const noKShare = noK * d.s.toNumber();
    const noKSplit = d.sac.map((x) => noK * x.toNumber());
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} ${PROPORTION(c)} ${c.incoming} brings ${rupees(h.k)}. The old partners’ capitals after all adjustments are shown below. Pass the journal entry for goodwill.`, [capTable(c, h.caps, 'Capital after adjustments')]),
      conventions: [NO_GOODWILL_ACCOUNT, FLUCTUATING, WHOLE],
      hints: ['Work out the hidden goodwill of the whole firm first.', `${c.incoming} is charged with ${c.incoming}’s share; the sacrificing partners are credited.`],
      working: [
        { title: 'Hidden goodwill', text: `${rupees(h.k)} ÷ ${fracText(d.s)} - (${rupees(sumOf(h.caps))} + ${rupees(h.k)}) = ${rupees(h.hidden)}` },
        { title: `${c.incoming}’s share`, text: `${rupees(h.hidden)} × ${fracText(d.s)} = ${rupees(share)}` },
        { title: 'Credits (sacrificing ratio)', text: c.olds.map((x, i) => `${x} ${rupees(cr[i] ?? NaN)}`).join(', ') },
      ],
      explanation: `${c.incoming}’s capital is debited with ${rupees(share)}, the share of the hidden goodwill of ${rupees(h.hidden)}, and the old partners are credited in their sacrificing ratio ${ratioText(d.sacRatio ?? [])}.`,
      answer,
      narration: `Being ${c.incoming}’s share of hidden goodwill adjusted through the capital accounts.`,
      distractors: [GOODWILL, PREMIUM, BANK],
      errors: [
        err(wholeSac === null ? [] : [line(n, 'dr', h.hidden), ...capitalLines(c.olds, wholeSac, 'cr')], `Charged ${c.incoming} with the firm’s whole hidden goodwill.`, `${c.incoming} pays only for the ${fracText(d.s)} share acquired.`, true),
        err(oldSplit === null ? [] : [line(n, 'dr', share), ...capitalLines(c.olds, oldSplit, 'cr')], 'Credited the old partners in their old ratio.', 'Goodwill follows the sacrificing ratio, which differs from the old ratio here.'),
        err([line(n, 'dr', noKShare), ...capitalLines(c.olds, noKSplit, 'cr')], `Left ${c.incoming}’s own capital out of the actual capital.`, `The actual capital includes the ${rupees(h.k)} ${c.incoming} brings.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const k = readAmount(/brings (₹ [\d,]+)\./.exec(q.prompt.text)?.[1]);
    const caps = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    if (d === null || !(k > 0)) return false;
    const s = d.shares[d.shares.length - 1] ?? NaN;
    const hidden = k / s - sumOf(caps) - k;
    return entryOk(q, [line(capitalAc(d.incoming), 'dr', hidden * s), ...d.olds.map((n, i) => line(capitalAc(n), 'cr', hidden * (d.sac[i] ?? NaN)))]);
  },
};

const tfHiddenWhen = (c: Cast): TfItem => ({
  statement: `${c.incoming} joins ${c.firm} and brings capital, but nothing is said about the capital being in proportion to ${c.incoming}’s share. Hidden goodwill must still be worked out from ${c.incoming}’s capital.`,
  answer: false,
  reason: 'Hidden goodwill is inferred from the new partner’s capital only when that capital is agreed to be in proportion to the profit share; otherwise the capital says nothing about the firm’s value.',
  mistake: 'Inferred goodwill from any capital the new partner brings.',
  why: 'Without the proportion, the capital is just an amount agreed between the partners.',
  working: 'No proportion stated: no hidden goodwill.',
});

const tfHiddenNumbers = (cast: Cast, rng: Rng): TfItem | null => {
  const c = { ...cast, olds: cast.olds.slice(0, 2) };
  const d = makeDeal(rng, 2, ['oldRatio']);
  if (d === null) return null;
  const h = hiddenFor(rng, d);
  if (h === null) return null;
  const implied = frac(h.k).div(d.s).toNumber();
  const right = rng.bool();
  const claimed = right ? h.hidden : implied - sumOf(h.caps);
  return {
    statement: `${opening(c, d.old)} ${dealSentence(c, d)} ${PROPORTION(c)} ${c.incoming} brings ${rupees(h.k)}, and the old partners’ capitals after all adjustments total ${rupees(sumOf(h.caps))}. The hidden goodwill of the firm is ${rupees(claimed)}.`,
    answer: right,
    reason: right
      ? `${rupees(h.k)} ÷ ${fracText(d.s)} = ${rupees(implied)}, less the actual capital of ${rupees(sumOf(h.caps) + h.k)}, leaves ${rupees(h.hidden)}.`
      : `The actual capital includes ${c.incoming}’s ${rupees(h.k)}: ${rupees(implied)} - ${rupees(sumOf(h.caps) + h.k)} = ${rupees(h.hidden)}, not ${rupees(claimed)}.`,
    mistake: right ? `Thought ${c.incoming}’s capital should not be deducted.` : `Left ${c.incoming}’s capital out of the actual capital.`,
    why: 'Hidden goodwill = capital implied by the new partner - (old partners’ adjusted capitals + new partner’s capital).',
    working: `${rupees(implied)} - ${rupees(sumOf(h.caps) + h.k)} = ${rupees(h.hidden)}`,
  };
};

export const tfHiddenGoodwillTemplate = tfTemplate({
  id: 'A17.tf-hidden-goodwill',
  conceptId: 'c5',
  difficulty: 'medium',
  items: [tfHiddenWhen, tfHiddenNumbers, tfHiddenNumbers],
  hints: ['Is the new partner’s capital tied to the profit share?', 'Implied total capital - actual total capital = hidden goodwill.'],
  conventions: [NO_GOODWILL_ACCOUNT],
  judge(prompt) {
    if (/nothing is said about the capital being in proportion/.test(prompt)) return false;
    const d = readDeal(prompt);
    const m = /brings (₹ [\d,]+), and the old partners’ capitals after all adjustments total (₹ [\d,]+)\. The hidden goodwill of the firm is (₹ [\d,]+)\./.exec(prompt);
    if (d === null || m === null) return undefined;
    const s = d.shares[d.shares.length - 1] ?? NaN;
    const k = readAmount(m[1]);
    return near(k / s - readAmount(m[2]) - k, readAmount(m[3]));
  },
});

export const goodwillTemplates: Template[] = [
  premiumAmountTemplate,
  premiumCreditTemplate,
  entryPremiumCashTemplate,
  entryPremiumDistributionTemplate,
  entryGoodwillNotBroughtTemplate,
  entryGoodwillPartlyTemplate,
  entryExistingGoodwillTemplate,
  mcqGoodwillTreatmentTemplate,
  tfGoodwillTemplate,
  hiddenGoodwillTemplate,
  hiddenGoodwillShareTemplate,
  entryHiddenGoodwillTemplate,
  tfHiddenGoodwillTemplate,
] as Template[];
