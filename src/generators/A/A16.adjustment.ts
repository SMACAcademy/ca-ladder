/**
 * A16 concepts c6 to c8: hidden goodwill, sacrificing and gaining ratios, and adjusting goodwill through the
 * capital accounts on admission, change in ratio, and retirement or death; plus the balance sheet and the
 * exam-length sets. Goodwill is never raised in the books. Each `verify` works from the printed ratios
 * in floats, a different route from the exact fractions in `generate`.
 */
import type { CommonError, EntryLine, EntryQuestion, FormatQuestion, FormatRow, NumericQuestion, SetQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { frac, hiddenGoodwill, ratioOf, sharesOf, splitWhole, wholeOf } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { entryBody, entryOk, err, formatBody, formatOk, line, numericBody } from '../shared/accountsBody';
import { WHOLE, WHOLE_RUPEES, FY_END, andList, near, ratioText, readAmount, rupees, sumOf } from './partnership.shared';
import {
  ANNUITY,
  BY_BANK,
  FLUCTUATING,
  NORMAL_RATE,
  NO_GOODWILL_AC,
  PREMIUM_DIRECT,
  RATIO_FORM,
  ROUND_RUPEE,
  SIGNED_CREDIT,
  WRITE_OFF,
  YEARS_SUPER,
  amountAfter,
  aroundAverage,
  average,
  capitalAc,
  castOf,
  entryItem,
  meta,
  multipleOf,
  numericItem,
  oldRatios,
  opening,
  profitTable,
  profitsIn,
  rateIn,
  factorText,
  ratioAfter,
  ratioBody,
  sameSplit,
  shareFloats,
  statedAdmission,
  tries,
  yearsIn,
  type Admission,
} from './A16.shared';

const GOODWILL = 'Goodwill A/c';
const BANK = 'Bank A/c';
const PREMIUM = 'Premium for Goodwill A/c';
const keyed = (q: { errors: { key?: true }[] }) => q.errors.some((e) => e.key === true);
const flip = (ls: EntryLine[]): EntryLine[] => ls.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }));
const amountsOf = (names: readonly string[], xs: readonly number[], side: 'dr' | 'cr') => names.flatMap((n, i) => (near(xs[i] ?? 0, 0) ? [] : [line(capitalAc(n), side, xs[i] ?? 0)]));
const money = (t: string, before: string) => amountAfter(t, before);

// ---------------------------------------------------------------- c6: hidden goodwill

const SHARES: [number, number][] = [[1, 3], [1, 4], [1, 5], [1, 6], [2, 7], [3, 10]];

export const hiddenGoodwillTemplate: Template<NumericQuestion> = {
  ...meta('A16.hidden-goodwill', 'c6', 'numeric', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const [p, q] = rng.pick(SHARES);
    const s = frac(p, q);
    const k = multipleOf(rng, [p], 60000, 500000, 10000);
    if (k === null) return null;
    const whole = frac(k).div(s).toNumber();
    if (!Number.isInteger(whole)) return null;
    const room = whole - k;
    const caps = [0, 1].map(() => rng.step(40000, Math.max(40000, Math.floor((room * 0.42) / 10000) * 10000), 10000));
    const h = hiddenGoodwill(caps, k, s).toNumber();
    if (h <= 0 || !Number.isInteger(h)) return null;
    const [a = '', b = '', n = ''] = c.names;
    const actual = sumOf(caps) + k;
    return numericBody({
      prompt: rich(`${a} and ${b} are partners in ${c.firm} with capitals of ${rupees(caps[0] ?? 0)} and ${rupees(caps[1] ?? 0)} after all adjustments. ${n} is admitted for a ${p}/${q} share and brings ${rupees(k)} as capital. The capital is to be in proportion to the share, and no premium for goodwill is brought. Calculate the hidden goodwill of the firm.`),
      conventions: [NO_GOODWILL_AC, WHOLE_RUPEES],
      hints: [`${n}’s capital ÷ ${n}’s share gives the capital the whole firm should have.`, 'Deduct the capital all three partners actually have.'],
      working: [
        { title: 'Capital of the whole firm', text: `${rupees(k)} ÷ ${p}/${q} = ${rupees(whole)}` },
        { title: 'Actual capital', text: `${rupees(caps[0] ?? 0)} + ${rupees(caps[1] ?? 0)} + ${rupees(k)} = ${rupees(actual)}` },
        { title: 'Hidden goodwill', text: `${rupees(whole)} - ${rupees(actual)} = ${rupees(h)}` },
      ],
      explanation: `${n}’s capital implies a whole capital of ${rupees(whole)}; the partners have ${rupees(actual)}, so ${rupees(h)} of the firm’s value is not shown in the books.`,
      answer: h,
      errors: [
        err(whole - sumOf(caps), `Left ${n}’s own capital out of the actual capital.`, `The actual capital includes the ${rupees(k)} ${n} brings.`, true),
        err((h * p) / q, `Gave ${n}’s share of the goodwill.`, 'The question asks for the goodwill of the whole firm.'),
        err(whole, 'Took the implied capital as the goodwill.', 'Goodwill is the part not covered by actual capital.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /capitals of (₹ [\d,]+) and (₹ [\d,]+) after/.exec(t);
    const sh = /for a (\d+)\/(\d+) share/.exec(t);
    const k = money(t, 'and brings');
    const a = readAmount(m?.[1]);
    const b = readAmount(m?.[2]);
    return near(q.answer, (k * Number(sh?.[2])) / Number(sh?.[1]) - a - b - k) && keyed(q);
  },
};

// ---------------------------------------------------------------- c7: sacrificing and gaining ratios

export const sacrificingRatioTemplate: Template<NumericQuestion> = {
  ...meta('A16.sacrificing-ratio', 'c7', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const d = statedAdmission(rng, 2);
    if (d === null || sameSplit(d.sacRatio, d.old)) return null;
    const [a = '', b = '', n = ''] = c.names;
    const [x = 1, y = 1] = d.sacRatio;
    const [o0 = 0, o1 = 0] = d.old;
    const [n0 = 0, n1 = 0] = d.next;
    return ratioBody({
      prompt: rich(`${a} and ${b} share profits in the ratio ${ratioText(d.old)}. ${n} is admitted, and the new ratio of ${a}, ${b} and ${n} is ${ratioText(d.next)}. Calculate the sacrificing ratio of ${a} and ${b}.`),
      conventions: [RATIO_FORM],
      hints: ['Sacrifice = old share - new share.', 'Put the fractions over a common denominator.'],
      working: [
        { title: a, text: `${o0}/${o0 + o1} - ${n0}/${sumOf(d.next)} = ${d.sac[0]?.toString()}` },
        { title: b, text: `${o1}/${o0 + o1} - ${n1}/${sumOf(d.next)} = ${d.sac[1]?.toString()}` },
        { title: 'Ratio', text: `${x}:${y}` },
      ],
      explanation: `${a} gives up ${d.sac[0]?.toString()} and ${b} gives up ${d.sac[1]?.toString()}, so the sacrificing ratio is ${x}:${y}.`,
      terms: [x, y],
      errors: [
        err(o0 / o1, 'Used the old ratio.', 'A new ratio is stated, so the sacrifices must be worked out.', true),
        err(n0 / n1, 'Used the new terms of the two partners.', 'The sacrificing ratio compares what each gives up, not what each keeps.'),
        err(y / x, 'Wrote the ratio in the reverse order.', `${a} comes first.`),
      ],
    });
  }),
  verify(q) {
    const old = shareFloats(ratioAfter(q.prompt.text, 'in the ratio'));
    const next = shareFloats(ratioAfter(q.prompt.text, 'the new ratio'));
    const r = ((old[0] ?? 0) - (next[0] ?? 0)) / ((old[1] ?? 0) - (next[1] ?? 0));
    return near(q.answer, r) && keyed(q);
  },
};

/** Three partners, one leaving and a stated ratio for the other two in which both gain, other than their old ratio. */
function departure(rng: Rng) {
  const old = rng.pick(oldRatios(3));
  const out = rng.int(0, 2);
  const stay = [0, 1, 2].filter((i) => i !== out) as [number, number];
  const [t0 = 1, t1 = 1] = rng.pick([[1, 1], [3, 2], [2, 1], [5, 3], [4, 3], [3, 1], [5, 4], [7, 5]]);
  const next = rng.bool() ? [t0, t1] : [t1, t0];
  const shares = sharesOf(old);
  const after = sharesOf(next);
  const gains = stay.map((i, j) => (after[j] ?? frac(0)).sub(shares[i] ?? frac(0)));
  if (gains.some((g) => g.numerator <= 0)) return null;
  const ratio = ratioOf(gains);
  const stayOld = stay.map((i) => old[i] ?? 0);
  if (ratio === null || sameSplit(ratio, stayOld)) return null;
  return { old, out, stay, next, gains, ratio, stayOld, outShare: shares[out] ?? frac(0) };
}

export const gainingRatioTemplate: Template<NumericQuestion> = {
  ...meta('A16.gaining-ratio', 'c7', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const d = departure(rng);
    if (d === null) return null;
    const [a = '', b = ''] = d.stay.map((i) => c.names[i] ?? '');
    const leaver = c.names[d.out] ?? '';
    const [x = 1, y = 1] = d.ratio;
    return ratioBody({
      prompt: rich(`${opening(c, d.old)} ${leaver} retires, and ${a} and ${b} agree to share profits in the ratio ${ratioText(d.next)}. Calculate the gaining ratio of ${a} and ${b}.`),
      conventions: [RATIO_FORM],
      hints: ['Gain = new share - old share.', 'Put the fractions over a common denominator.'],
      working: [
        { title: a, text: `gain ${d.gains[0]?.toString()}` },
        { title: b, text: `gain ${d.gains[1]?.toString()}` },
        { title: 'Ratio', text: `${x}:${y}` },
      ],
      explanation: `${a} gains ${d.gains[0]?.toString()} and ${b} gains ${d.gains[1]?.toString()}, so the gaining ratio is ${x}:${y}.`,
      terms: [x, y],
      errors: [
        err((d.next[0] ?? 0) / (d.next[1] ?? 1), 'Used the new ratio.', 'The gaining ratio compares what each gains, not what each ends up with.', true),
        err((d.stayOld[0] ?? 0) / (d.stayOld[1] ?? 1), 'Used the old ratio of the two partners.', 'A new ratio is agreed, so the gains must be worked out.'),
        err(y / x, 'Wrote the ratio in the reverse order.', `${a} comes first.`),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const names = (/([A-Z][a-z]+) retires, and ([A-Z][a-z]+) and ([A-Z][a-z]+) agree/.exec(t) ?? []).slice(1);
    const all = (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const next = shareFloats(ratioAfter(t, 'agree to share'));
    const gain = (i: number) => (next[i] ?? 0) - (old[all.indexOf(names[i + 1] ?? '')] ?? NaN);
    return near(q.answer, gain(0) / gain(1)) && keyed(q);
  },
};

// ---------------------------------------------------------------- c8: entries

const CHANGES: [number[], number[]][] = [
  [[3, 2, 1], [2, 2, 1]], [[1, 1, 1], [3, 2, 1]], [[5, 3, 2], [2, 2, 1]], [[4, 3, 2], [1, 1, 1]], [[4, 3, 3], [2, 2, 1]],
  [[2, 2, 1], [1, 1, 1]], [[5, 3, 2], [4, 4, 2]], [[3, 3, 2], [2, 3, 3]], [[2, 1, 1], [3, 3, 2]], [[5, 4, 3], [2, 1, 1]],
];

/** Each partner's new share less old share; a gain is positive. */
const changeOf = (old: number[], next: number[]) => {
  const [o, n] = [sharesOf(old), sharesOf(next)];
  return n.map((x, i) => x.sub(o[i] ?? frac(0)));
};

export const entryChangeTemplate: Template<EntryQuestion> = {
  ...meta('A16.entry-change-in-ratio', 'c8', 'entry', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const [old, next] = rng.pick(CHANGES);
    const diff = changeOf(old, next);
    const g = multipleOf(rng, diff.map((d) => d.denominator), 60000, 900000, 1000);
    if (g === null) return null;
    const amt = diff.map((d) => d.toNumber() * g);
    const drs = amountsOf(c.names, amt.map((x) => Math.max(x, 0)), 'dr');
    const crs = amountsOf(c.names, amt.map((x) => Math.max(-x, 0)), 'cr');
    const answer = [...drs, ...crs];
    const total = sumOf(drs.map((l) => l.amount));
    const equal = (ls: EntryLine[]) => ls.map((l) => ({ ...l, amount: total / ls.length }));
    return entryBody(rng, {
      prompt: rich(`${opening(c, old)} They agree to share profits in the ratio ${ratioText(next)} from now on. The goodwill of the firm is valued at ${rupees(g)}. Pass the journal entry for goodwill.`),
      conventions: [NO_GOODWILL_AC, FLUCTUATING, WHOLE],
      hints: ['Find each partner’s new share less old share.', 'A partner who gains pays; a partner who gives up is paid; a partner with no change has no entry.'],
      working: [
        { title: 'Change in share', text: c.names.map((n, i) => `${n} ${diff[i]?.toString()}`).join(', ') },
        { title: 'Amounts', text: c.names.map((n, i) => `${n} ${rupees(Math.abs(amt[i] ?? 0))}`).join(', ') },
      ],
      explanation: `The partners who gain compensate those who give up, each for ${rupees(g)} × the change in share. No Goodwill Account is opened.`,
      answer,
      narration: 'Being goodwill adjusted through the capital accounts on the change in the profit-sharing ratio.',
      distractors: [...c.names.map(capitalAc), GOODWILL, BANK],
      errors: [
        err(flip(answer), 'Debited the partners who give up.', 'The partner who gives up a share is paid for it, so that capital is credited.', true),
        err([...equal(drs), ...crs], 'Charged the gaining partners equally.', 'Each pays for what that partner gains.'),
        err([...drs, ...equal(crs)], 'Paid the sacrificing partners equally.', 'Each is paid for what that partner gives up.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const names = (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const next = shareFloats(ratioAfter(t, 'They agree'));
    const g = money(t, 'valued at');
    const lines = names.flatMap((n, i) => {
      const v = ((next[i] ?? NaN) - (old[i] ?? NaN)) * g;
      return Math.abs(v) < 1e-6 ? [] : [line(capitalAc(n), v > 0 ? 'dr' : 'cr', Math.round(Math.abs(v)))];
    });
    return entryOk(q, lines);
  },
};

const admissionCredits = (d: Admission, g: number) => d.sac.map((x) => wholeOf(g, x) ?? NaN);

export const entryAdmissionCapitalTemplate: Template<EntryQuestion> = {
  ...meta('A16.entry-admission-capital', 'c8', 'entry', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 4);
    const d = statedAdmission(rng, 3, rng.bool());
    if (d === null || sameSplit(d.sacRatio, d.old)) return null;
    const g = multipleOf(rng, [...d.sac.map((x) => x.denominator), d.s.denominator * sumOf(d.old)], 60000, 900000, 1000);
    if (g === null) return null;
    const olds = c.names.slice(0, 3);
    const n = c.names[3] ?? '';
    const share = wholeOf(g, d.s) ?? NaN;
    const cr = admissionCredits(d, g);
    const inOld = splitWhole(share, d.old);
    const whole = splitWhole(g, d.sac);
    if (whole === null) return null;
    const answer = [line(capitalAc(n), 'dr', share), ...amountsOf(olds, cr, 'cr')];
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${n} is admitted, and the new ratio of ${andList(c.names)} is ${ratioText(d.next)}. The goodwill of the firm is valued at ${rupees(g)}. ${n} brings no cash for goodwill. Pass the journal entry for goodwill.`),
      conventions: [NO_GOODWILL_AC, FLUCTUATING, WHOLE],
      hints: [`${n} pays for the share of goodwill through capital.`, 'Work out what each old partner gives up. A partner who gives up nothing is not credited.'],
      working: [
        { title: `${n}’s share of goodwill`, text: `${rupees(g)} × ${d.s.toString()} = ${rupees(share)}` },
        { title: 'Sacrifices', text: olds.map((x, i) => `${x} ${d.sac[i]?.toString()}`).join(', ') },
        { title: 'Credits', text: olds.map((x, i) => `${x} ${rupees(cr[i] ?? 0)}`).join(', ') },
      ],
      explanation: `${n}’s capital is debited with ${rupees(share)}, and only the partners who give up a share are credited, each for ${rupees(g)} × that partner’s sacrifice.`,
      answer,
      narration: `Being ${n}’s share of goodwill adjusted through the capital accounts.`,
      distractors: [...olds.map(capitalAc), GOODWILL, PREMIUM, BANK],
      errors: [
        err(inOld === null ? [] : [line(capitalAc(n), 'dr', share), ...amountsOf(olds, inOld, 'cr')], 'Credited the old partners in their old ratio.', 'A new ratio is stated, so the credits follow the sacrifices.', true),
        err(flip(answer), 'Reversed the debit and the credits.', `${n} owes for goodwill, so ${n}’s capital is debited.`),
        err([line(capitalAc(n), 'dr', g), ...amountsOf(olds, whole, 'cr')], `Charged ${n} with the firm’s whole goodwill.`, `${n} pays only for the ${d.s.toString()} share taken.`),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const next = shareFloats(ratioAfter(t, 'the new ratio'));
    const g = money(t, 'valued at');
    const names = (/the new ratio of (.+?) is /.exec(t)?.[1] ?? '').split(/, | and /);
    const n = names[3] ?? '';
    const lines = [line(capitalAc(n), 'dr', Math.round(g * (next[3] ?? NaN))), ...names.slice(0, 3).flatMap((x, i) => {
      const v = ((old[i] ?? NaN) - (next[i] ?? NaN)) * g;
      return Math.abs(v) < 1e-6 ? [] : [line(capitalAc(x), 'cr', Math.round(v))];
    })];
    return entryOk(q, lines);
  },
};

const OLD_RATIO_SHARES: [number, number][] = [[1, 3], [1, 4], [1, 5], [1, 6], [1, 8], [1, 10]];

export const entryCashDirectTemplate: Template<EntryQuestion> = {
  ...meta('A16.entry-cash-direct', 'c8', 'entry', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const old = rng.pick(oldRatios(2));
    const [p, q] = rng.pick(OLD_RATIO_SHARES);
    const g = multipleOf(rng, [q, sumOf(old) * q, 2 * q], 60000, 900000, 1000);
    if (g === null) return null;
    const premium = (g * p) / q;
    const parts = splitWhole(premium, old);
    if (parts === null) return null;
    const k = rng.step(100000, 600000, 10000);
    const [a = '', b = '', n = ''] = c.names;
    const olds = [a, b];
    const answer = [line(BANK, 'dr', k + premium), line(capitalAc(n), 'cr', k), ...amountsOf(olds, parts, 'cr')];
    return entryBody(rng, {
      prompt: rich(`${opening(c, old)} ${n} is admitted for a ${p}/${q} share, given up by the old partners in their old ratio. The goodwill of the firm is valued at ${rupees(g)}. ${n} brings ${rupees(k)} as capital and the share of goodwill in cash. Pass the journal entry.`),
      conventions: [PREMIUM_DIRECT, BY_BANK, FLUCTUATING, WHOLE],
      hints: [`${n}’s share of goodwill = ${rupees(g)} × ${p}/${q}.`, 'The sacrificing ratio is the old ratio here, because the share is given up in that ratio.'],
      working: [
        { title: 'Premium', text: `${rupees(g)} × ${p}/${q} = ${rupees(premium)}` },
        { title: 'Credits', text: `${ratioText(old)}: ${a} ${rupees(parts[0] ?? 0)}, ${b} ${rupees(parts[1] ?? 0)}` },
      ],
      explanation: `The bank receives ${rupees(k + premium)}. The capital goes to ${n}, and the premium to ${a} and ${b}, who give up the share.`,
      answer,
      narration: `Being capital and premium for goodwill brought in by ${n}.`,
      distractors: [GOODWILL, 'Cash A/c'],
      errors: [
        err([line(BANK, 'dr', k + premium), line(capitalAc(n), 'cr', k + premium)], `Credited the premium to ${capitalAc(n)}.`, `The premium pays the old partners; it is not ${n}’s capital.`, true),
        err([line(BANK, 'dr', k), line(capitalAc(n), 'cr', k)], 'Recorded the capital only.', 'The premium also comes in cash, so it is recorded.'),
        err([line(BANK, 'dr', k + premium), line(capitalAc(n), 'cr', k), ...amountsOf(olds, [premium / 2, premium / 2], 'cr')], 'Shared the premium equally.', 'The partners give up the share in their old ratio.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const m = /([A-Z][a-z]+) is admitted for a (\d+)\/(\d+) share/.exec(t);
    const names = (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
    const premium = (money(t, 'valued at') * Number(m?.[2])) / Number(m?.[3]);
    const k = money(t, ' brings ');
    return entryOk(q, [line(BANK, 'dr', k + premium), line(capitalAc(m?.[1] ?? ''), 'cr', k), ...names.map((n, i) => line(capitalAc(n), 'cr', Math.round(premium * (old[i] ?? NaN))))]);
  },
};

const outgoingWord = (dies: boolean) => (dies ? 'dies' : 'retires');

export const entryRetireDeathTemplate: Template<EntryQuestion> = {
  ...meta('A16.entry-retire-or-death', 'c8', 'entry', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const d = departure(rng);
    if (d === null) return null;
    const g = multipleOf(rng, [...d.gains.map((x) => x.denominator), d.outShare.denominator, sumOf(d.next) * d.outShare.denominator, sumOf(d.stayOld) * d.outShare.denominator], 60000, 900000, 1000);
    if (g === null) return null;
    const dies = rng.bool(0.4);
    const stay = d.stay.map((i) => c.names[i] ?? '');
    const [a = '', b = ''] = stay;
    const leaver = c.names[d.out] ?? '';
    const share = wholeOf(g, d.outShare) ?? NaN;
    const dr = d.gains.map((x) => wholeOf(g, x) ?? NaN);
    const answer = [...amountsOf(stay, dr, 'dr'), line(capitalAc(leaver), 'cr', share)];
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${leaver} ${outgoingWord(dies)}, and ${a} and ${b} will share profits in the ratio ${ratioText(d.next)}. The goodwill of the firm is valued at ${rupees(g)}. Pass the journal entry for goodwill.`),
      conventions: [NO_GOODWILL_AC, FLUCTUATING, WHOLE],
      hints: [`${leaver} is credited with ${leaver}’s share of goodwill.`, 'The partners who continue pay in their gaining ratio, new share less old share.'],
      working: [
        { title: `${leaver}’s share`, text: `${rupees(g)} × ${d.outShare.toString()} = ${rupees(share)}` },
        { title: 'Gains', text: stay.map((x, i) => `${x} ${d.gains[i]?.toString()}`).join(', ') },
        { title: 'Debits', text: stay.map((x, i) => `${x} ${rupees(dr[i] ?? 0)}`).join(', ') },
      ],
      explanation: `${leaver}’s capital is credited with ${rupees(share)}, and ${a} and ${b} are debited in their gaining ratio ${ratioText(d.ratio)}.`,
      answer,
      narration: `Being ${leaver}’s share of goodwill adjusted through the capital accounts of the partners who gain.`,
      distractors: [GOODWILL, BANK, PREMIUM],
      errors: [
        err([...amountsOf(stay, splitWhole(share, d.next) ?? [], 'dr'), line(capitalAc(leaver), 'cr', share)], 'Debited the partners in their new ratio.', 'Each pays for what that partner gains, so the gaining ratio applies.', true),
        err([...amountsOf(stay, splitWhole(share, d.stayOld) ?? [], 'dr'), line(capitalAc(leaver), 'cr', share)], 'Debited the partners in their old ratio.', 'A new ratio is agreed, so the gains differ from the old ratio.'),
        err(flip(answer), 'Reversed the debits and the credit.', 'The outgoing partner is owed for goodwill, so that capital is credited.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /([A-Z][a-z]+) (?:retires|dies), and ([A-Z][a-z]+) and ([A-Z][a-z]+) will share/.exec(t);
    const all = (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const next = shareFloats(ratioAfter(t, 'will share'));
    const g = money(t, 'valued at');
    const leaver = m?.[1] ?? '';
    const lines = [m?.[2] ?? '', m?.[3] ?? ''].map((n, i) => line(capitalAc(n), 'dr', Math.round(g * ((next[i] ?? NaN) - (old[all.indexOf(n)] ?? NaN)))));
    return entryOk(q, [...lines, line(capitalAc(leaver), 'cr', Math.round(g * (old[all.indexOf(leaver)] ?? NaN)))]);
  },
};

export const entryExistingTemplate: Template<EntryQuestion> = {
  ...meta('A16.entry-existing-goodwill', 'c8', 'entry', 'medium', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const old = rng.pick(oldRatios(3));
    const newer = rng.pick(oldRatios(3).filter((r) => !sameSplit(r, old)));
    const e = multipleOf(rng, [sumOf(old), sumOf(newer), 3], 30000, 300000, 1000);
    if (e === null) return null;
    const parts = splitWhole(e, old);
    const inNew = splitWhole(e, newer);
    if (parts === null) return null;
    const answer = [...amountsOf(c.names, parts, 'dr'), line(GOODWILL, 'cr', e)];
    return entryBody(rng, {
      prompt: rich(`${opening(c, old)} Their balance sheet shows Goodwill of ${rupees(e)}. They agree to change their ratio to ${ratioText(newer)}. Pass the journal entry to write off the goodwill in the books.`),
      conventions: [WRITE_OFF, FLUCTUATING, WHOLE],
      hints: ['This goodwill was on the books before the change.', 'Write it off in the ratio in force when it stood there.'],
      working: [{ title: 'Old ratio', text: `${ratioText(old)}: ${c.names.map((n, i) => `${n} ${rupees(parts[i] ?? 0)}`).join(', ')}` }],
      explanation: `The goodwill belongs to the partners as they stood before the change, so it is written off in the old ratio ${ratioText(old)}.`,
      answer,
      narration: 'Being goodwill in the books written off to the partners in their old ratio.',
      distractors: [PREMIUM, BANK, 'Profit and Loss Appropriation A/c'],
      errors: [
        err(inNew === null ? [] : [...amountsOf(c.names, inNew, 'dr'), line(GOODWILL, 'cr', e)], 'Wrote it off in the new ratio.', 'The new ratio applies only from the date of the change.', true),
        err(flip(answer), 'Reversed the debit and the credits.', 'Writing off an asset reduces the capitals, so they are debited.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const names = (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const e = money(t, 'shows Goodwill of');
    return entryOk(q, [...names.map((n, i) => line(capitalAc(n), 'dr', Math.round(e * (old[i] ?? NaN)))), line(GOODWILL, 'cr', e)]);
  },
};

export const entryRetireAndAdmitTemplate: Template<EntryQuestion> = {
  ...meta('A16.entry-retire-and-admit', 'c8', 'entry', 'complex', 4),
  generate: tries((rng) => {
    const c = castOf(rng, 4);
    const [a = '', b = '', out = '', n = ''] = c.names;
    const old = rng.pick(oldRatios(3));
    const next = rng.pick([[2, 2, 1], [3, 2, 1], [4, 3, 3], [2, 3, 1], [3, 4, 3], [2, 3, 3], [3, 3, 2], [5, 3, 2], [1, 2, 1]]);
    const [o0 = frac(0), o1 = frac(0), o2 = frac(0)] = sharesOf(old);
    const [n0 = frac(0), n1 = frac(0), n2 = frac(0)] = sharesOf(next);
    const diff = [n0.sub(o0), n1.sub(o1)]; // positive: a gain
    if (!diff.some((x) => x.numerator > 0) || o2.numerator === 0) return null;
    const g = multipleOf(rng, [...diff.map((x) => x.denominator), o2.denominator, n2.denominator], 60000, 900000, 1000);
    if (g === null) return null;
    const pay = [...diff.map((x) => Math.max(x.toNumber() * g, 0)), n2.toNumber() * g];
    const get = [...diff.map((x) => Math.max(-x.toNumber() * g, 0)), o2.toNumber() * g];
    const payers = [a, b, n];
    const getters = [a, b, out];
    const answer = [...amountsOf(payers, pay, 'dr'), ...amountsOf(getters, get, 'cr')];
    const total = sumOf(get);
    return entryBody(rng, {
      prompt: rich(`${opening({ ...c, names: [a, b, out] }, old)} On 1 April ${c.year} ${out} retires and ${n} is admitted. The new ratio of ${a}, ${b} and ${n} is ${ratioText(next)}. The goodwill of the firm is valued at ${rupees(g)}. Pass one journal entry for goodwill.`),
      conventions: [NO_GOODWILL_AC, FLUCTUATING, WHOLE],
      hints: ['Compare old and new shares for all four partners.', `${out} has a new share of nil and ${n} an old share of nil.`, 'Everyone who gains pays; everyone who gives up is paid.'],
      working: [
        { title: 'Change in share', text: `${a} ${diff[0]?.toString()}, ${b} ${diff[1]?.toString()}, ${out} -${o2.toString()}, ${n} ${n2.toString()}` },
        { title: 'Debits', text: payers.map((x, i) => `${x} ${rupees(pay[i] ?? 0)}`).join(', ') },
        { title: 'Credits', text: getters.map((x, i) => `${x} ${rupees(get[i] ?? 0)}`).join(', ') },
      ],
      explanation: `Each partner is taken on the change in share. ${n} and any continuing partner who gains are debited; ${out} and any continuing partner who gives up are credited. The two sides come to ${rupees(total)}.`,
      answer,
      narration: 'Being goodwill adjusted through the capital accounts on the retirement and the admission.',
      distractors: [capitalAc(a), capitalAc(b), GOODWILL, PREMIUM, BANK],
      errors: [
        err([line(capitalAc(n), 'dr', total), ...amountsOf(getters, get, 'cr')], `Charged all the compensation to ${n}.`, 'A continuing partner whose share rises also gains and must pay.', true),
        err(flip(answer), 'Reversed the debits and the credits.', 'The partner who gains pays, so that capital is debited.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const names = (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
    const [a = '', b = '', out = ''] = names;
    const n = /and ([A-Z][a-z]+) is admitted/.exec(t)?.[1] ?? '';
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const next = shareFloats(ratioAfter(t, 'is admitted. The new ratio'));
    const g = money(t, 'valued at');
    const signed: [string, number][] = [[a, (next[0] ?? 0) - (old[0] ?? 0)], [b, (next[1] ?? 0) - (old[1] ?? 0)], [out, -(old[2] ?? 0)], [n, next[2] ?? 0]];
    return entryOk(q, signed.flatMap(([x, v]) => (Math.abs(v) < 1e-9 ? [] : [line(capitalAc(x), v > 0 ? 'dr' : 'cr', Math.round(Math.abs(v) * g))])));
  },
};

// ---------------------------------------------------------------- c8: two stages left unrecorded

export const unrecordedStagesTemplate: Template<NumericQuestion> = {
  ...meta('A16.unrecorded-stages', 'c8', 'numeric', 'complex', 5),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const [a = '', b = '', n = ''] = c.names;
    const d = statedAdmission(rng, 2);
    if (d === null) return null;
    const later = rng.pick([[2, 2, 1], [3, 2, 1], [1, 1, 1], [2, 1, 1], [3, 3, 2], [5, 3, 2], [4, 3, 2]]);
    if (sameSplit(later, d.next)) return null;
    const after = sharesOf(later);
    const before = [...sharesOf(d.old), frac(0)];
    const s1 = before.map((x, i) => x.sub(d.shares[i] ?? frac(0)));
    const s2 = d.shares.map((x, i) => x.sub(after[i] ?? frac(0)));
    const g1 = multipleOf(rng, s1.map((x) => x.denominator), 60000, 400000, 1000);
    const g2 = multipleOf(rng, s2.map((x) => x.denominator), 200000, 900000, 1000);
    if (g1 === null || g2 === null || g2 <= g1) return null;
    const i = rng.int(0, 2);
    const who = c.names[i] ?? '';
    const p1 = (s1[i]?.toNumber() ?? NaN) * g1;
    const p2 = (s2[i]?.toNumber() ?? NaN) * g2;
    const net = p1 + p2;
    if (near(net, 0) || near(p1, 0) || near(p2, 0)) return null;
    const signed = (v: number) => `${v < 0 ? 'debit' : 'credit'} of ${rupees(Math.abs(v))}`;
    return numericBody({
      prompt: rich(`${a} and ${b} shared profits in the ratio ${ratioText(d.old)}. On 1 April ${c.year - 1} ${n} was admitted, the new ratio of ${a}, ${b} and ${n} being ${ratioText(d.next)}, with goodwill agreed at ${rupees(g1)}. On 1 April ${c.year} they changed their ratio to ${ratioText(later)}, with goodwill agreed at ${rupees(g2)}. No entry for goodwill was passed on either date. Both are now put right in one adjustment through the capital accounts. Calculate the net amount for ${who}.`),
      conventions: [NO_GOODWILL_AC, SIGNED_CREDIT, WHOLE_RUPEES],
      hints: ['Work each date on its own, with the goodwill agreed on that date.', 'For each date, a sacrifice earns a credit and a gain costs a debit.', 'Add the two results.'],
      working: [
        { title: `1 April ${c.year - 1}`, text: `${rupees(g1)} × ${s1[i]?.toString()} = ${signed(p1)}` },
        { title: `1 April ${c.year}`, text: `${rupees(g2)} × ${s2[i]?.toString()} = ${signed(p2)}` },
        { title: 'Net', text: signed(net) },
      ],
      explanation: `Each change is valued at the goodwill agreed on its own date, and the two results are added: a net ${signed(net)} for ${who}.`,
      answer: net,
      signed: true,
      display: `${net < 0 ? 'Debit' : 'Credit'} of ${rupees(Math.abs(net))}`,
      errors: [
        err((s1[i]?.toNumber() ?? 0) * g2 + p2, 'Used the later goodwill for both dates.', 'Each change is valued on its own date.', true),
        err(p2, 'Adjusted the later date only.', 'Neither date has been recorded, so both are put right.'),
        err(p1, 'Adjusted the earlier date only.', 'Neither date has been recorded, so both are put right.'),
        err(-net, 'Reversed the sign.', 'A sacrifice earns a credit; a gain costs a debit.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const names = (/the new ratio of (.+?) being/.exec(t)?.[1] ?? '').split(/, | and /);
    const i = names.indexOf(/net amount for ([A-Z][a-z]+)\./.exec(t)?.[1] ?? '');
    const o = shareFloats(ratioAfter(t, 'shared profits in the ratio'));
    const m = shareFloats(ratioAfter(t, ' being '));
    const l = shareFloats(ratioAfter(t, 'changed their ratio to'));
    const g1 = money(t, 'goodwill agreed at');
    const g2 = money(t.slice(t.indexOf('changed their ratio')), 'goodwill agreed at');
    return near(q.answer, g1 * ((o[i] ?? 0) - (m[i] ?? NaN)) + g2 * ((m[i] ?? NaN) - (l[i] ?? NaN))) && keyed(q);
  },
};

// ---------------------------------------------------------------- c8: balance sheet after admission

type Mode = 'capital' | 'cash' | 'withdrawn' | 'private';

const MODE_TEXT: Record<Mode, (n: string) => string> = {
  capital: (n) => `${n} brings no cash for goodwill, so it is adjusted through the capital accounts.`,
  cash: (n) => `${n} also brings the share of goodwill in cash, and the cash stays in the business.`,
  withdrawn: (n) => `${n} also brings the share of goodwill in cash, and the old partners withdraw the amounts credited to them.`,
  private: (n) => `${n} pays the share of goodwill privately to the old partners, outside the business.`,
};

const BANK_SLIP: Record<Mode, [string, string]> = {
  capital: ['Added a premium to the bank.', 'No cash is brought for goodwill, so the bank gains only the capital.'],
  cash: ['Left the premium out of the bank.', 'The premium stays in the business, so the bank gains the capital and the premium.'],
  withdrawn: ['Left the premium in the bank.', 'The old partners withdraw it, so only the capital stays in the bank.'],
  private: ['Added the premium to the bank.', 'A premium paid privately never reaches the firm.'],
};

/** Goodwill's effect on the balance sheet: capitals of the old partners and the new partner, and bank. */
function afterGoodwill(mode: Mode, caps: number[], k: number, bank: number, credits: number[], premium: number) {
  const add = mode === 'capital' || mode === 'cash' ? credits : credits.map(() => 0);
  return {
    olds: caps.map((x, i) => x + (add[i] ?? 0)),
    incoming: mode === 'capital' ? k - premium : k,
    bank: bank + k + (mode === 'cash' ? premium : 0),
  };
}

export const formatBalanceSheetTemplate: Template<FormatQuestion> = {
  ...meta('A16.format-balance-sheet', 'c8', 'format', 'complex', 5),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const [a = '', b = '', n = ''] = c.names;
    const d = statedAdmission(rng, 2);
    if (d === null) return null;
    const g = multipleOf(rng, [...d.sac.map((x) => x.denominator), d.s.denominator], 60000, 600000, 1000);
    if (g === null) return null;
    const premium = wholeOf(g, d.s) ?? NaN;
    const credits = d.sac.map((x) => wholeOf(g, x) ?? NaN);
    const k = rng.step(Math.ceil((2 * premium) / 10000) * 10000 + 10000, Math.ceil((2 * premium) / 10000) * 10000 + 300000, 10000);
    const caps = [rng.step(200000, 700000, 10000), rng.step(150000, 600000, 10000)];
    const payables = rng.step(60000, 240000, 10000);
    const bankOld = rng.step(40000, 200000, 10000);
    const assets = sumOf(caps) + payables - bankOld;
    if (assets < 200000) return null;
    const mode = rng.pick(['capital', 'cash', 'withdrawn', 'private'] as const);
    const r = afterGoodwill(mode, caps, k, bankOld, credits, premium);
    const [o0 = 0, o1 = 0] = r.olds;
    const total = payables + o0 + o1 + r.incoming;
    const rows: FormatRow[] = [
      { label: 'Trade Payables', cells: [payables, null] },
      { label: `${a}'s Capital`, cells: [o0, null] },
      { label: `${b}'s Capital`, cells: [o1, null] },
      { label: `${n}'s Capital`, cells: [r.incoming, null] },
      { label: 'Cash at Bank', cells: [null, r.bank] },
      { label: 'Sundry Assets', cells: [null, assets] },
      { label: 'Total', cells: [total, total], subtotal: true },
    ];
    const noChange = mode === 'withdrawn' || mode === 'private';
    return formatBody(rng, {
      prompt: rich(
        `${opening(c, d.old)} Their balance sheet on 31 March ${c.year} is shown below. On that date ${n} is admitted and brings ${rupees(k)} as capital. The new ratio of ${a}, ${b} and ${n} is ${ratioText(d.next)}, and the goodwill of the firm is valued at ${rupees(g)}. ${MODE_TEXT[mode](n)} Prepare the balance sheet after the admission.`,
        [table(['Liabilities', '₹', 'Assets', '₹'], [['Trade Payables', rupees(payables), 'Cash at Bank', rupees(bankOld)], [`${a}'s Capital`, rupees(caps[0] ?? 0), 'Sundry Assets', rupees(assets)], [`${b}'s Capital`, rupees(caps[1] ?? 0), '—', '—'], ['Total', rupees(sumOf(caps) + payables), 'Total', rupees(sumOf(caps) + payables)]])],
      ),
      conventions: [mode === 'capital' ? NO_GOODWILL_AC : 'Goodwill is not to be raised in the books.', FLUCTUATING, WHOLE],
      hints: [`${n}’s share of goodwill = ${rupees(g)} × ${d.s.toString()} = ${rupees(premium)}.`, 'Share it between the old partners in the sacrificing ratio.', 'Ask whether any goodwill cash stays in the bank.'],
      working: [
        { title: 'Sacrifices', text: `${a} ${d.sac[0]?.toString()}, ${b} ${d.sac[1]?.toString()}` },
        { title: 'Goodwill credits', text: `${a} ${rupees(credits[0] ?? 0)}, ${b} ${rupees(credits[1] ?? 0)}` },
        { title: 'Effect', text: noChange ? 'The old capitals finish where they began, and the bank gains only the capital brought in.' : mode === 'cash' ? 'The old capitals rise by the credits, and the bank gains capital and premium.' : `The old capitals rise by the credits, and ${n}’s capital falls by the share of goodwill.` },
      ],
      explanation: `Goodwill never appears in the balance sheet. The new total is ${rupees(total)}.`,
      title: `Balance sheet of ${c.firm} after the admission`,
      columns: ['Liabilities ₹', 'Assets ₹'],
      answer: rows,
      distractors: ['Goodwill', 'Premium for Goodwill', 'Reserve'],
      errors: [
        err(`${n}'s Capital`, mode === 'capital' ? `Left ${n}’s capital unchanged.` : `Added the premium to ${n}’s capital.`, mode === 'capital' ? 'The share of goodwill is charged to that capital.' : 'The premium belongs to the old partners.', true),
        err('Cash at Bank', ...BANK_SLIP[mode]),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const [a = '', b = ''] = (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
    const n = /([A-Z][a-z]+) is admitted/.exec(t)?.[1] ?? '';
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const next = shareFloats(ratioAfter(t, 'The new ratio'));
    const g = money(t, 'valued at');
    const k = money(t, 'brings');
    const cap = [readAmount(rows[1]?.[1]), readAmount(rows[2]?.[1])];
    const [pay, bank, assets] = [readAmount(rows[0]?.[1]), readAmount(rows[0]?.[3]), readAmount(rows[1]?.[3])];
    const mode: Mode = t.includes('privately') ? 'private' : t.includes('withdraw') ? 'withdrawn' : t.includes('stays in the business') ? 'cash' : 'capital';
    const credits = [0, 1].map((i) => Math.round(g * ((old[i] ?? NaN) - (next[i] ?? NaN))));
    const r = afterGoodwill(mode, cap, k, bank, credits, Math.round(g * (next[2] ?? NaN)));
    const total = pay + sumOf(r.olds) + r.incoming;
    return formatOk(q, [
      { label: 'Trade Payables', cells: [pay, null] },
      { label: `${a}'s Capital`, cells: [r.olds[0] ?? NaN, null] },
      { label: `${b}'s Capital`, cells: [r.olds[1] ?? NaN, null] },
      { label: `${n}'s Capital`, cells: [r.incoming, null] },
      { label: 'Cash at Bank', cells: [null, r.bank] },
      { label: 'Sundry Assets', cells: [null, assets] },
      { label: 'Total', cells: [total, total], subtotal: true },
    ]);
  },
};

// ---------------------------------------------------------------- sets

const THREE_ID = 'A16.set-value-three-ways';

export const setThreeWaysTemplate: Template<SetQuestion> = {
  ...meta(THREE_ID, 'c5', 'set', 'complex', 10),
  generate(rng, ctx) {
    return tries((r: Rng) => {
      const c = castOf(r, 3);
      const [a = '', b = '', n = ''] = c.names;
      const d = statedAdmission(r, 2);
      if (d === null) return null;
      const rate = r.pick([10, 12, 15, 20] as const);
      // The same number of years in (b) and (c), so the two figures show what discounting takes off.
      const y = r.pick([3, 4, 5] as const);
      const yrs = y;
      const f = ANNUITY[rate]?.[yrs] ?? NaN;
      const sp = multipleOf(r, [...d.sac.map((x) => x.denominator), d.s.denominator], 30000, 120000, 1000);
      if (sp === null || !Number.isInteger((sp * 100) / rate)) return null;
      const ce = r.step(600000, 1800000, 10000);
      const normal = (ce * rate) / 100;
      const avg = sp + normal;
      if (sp > 0.45 * avg || sp < 0.1 * avg) return null;
      const xs = aroundAverage(r, avg, 4);
      const purchase = sp * y;
      const annuity = Math.round(sp * f);
      const cap = (sp * 100) / rate;
      if (Math.max(purchase, cap) > 2.5 * avg) return null;
      const premium = wholeOf(purchase, d.s);
      const cr = d.sac.map((x) => wholeOf(purchase, x) ?? NaN);
      if (premium === null || cr.some((x) => !Number.isInteger(x))) return null;
      const num = (i: number, marks: number, concept: string, text: string, conventions: string[], answer: number, explanation: string, errors: CommonError<number>[]) =>
        numericItem(THREE_ID, ctx.seed, i, concept, marks, { prompt: rich(text), conventions, explanation, answer, errors });
      const answer = [line(capitalAc(n), 'dr', premium), ...amountsOf([a, b], cr, 'cr')];
      const inOld = splitWhole(premium, d.old);
      const items = [
        num(1, 2, 'c4', '(a) Calculate the super profit on the simple average profit of the four years.', [NORMAL_RATE, WHOLE_RUPEES], sp, `${rupees(avg)} less ${rupees(normal)} is ${rupees(sp)}.`, [
          err(avg, 'Stopped at the average profit.', 'Deduct the normal profit.', true),
          err(normal, 'Gave the normal profit.', 'Super profit is the excess over normal profit.'),
          err(sumOf(xs) - normal, 'Deducted the normal profit from the total of the four years.', 'Super profit is worked on one year’s average profit.'),
        ]),
        num(2, 2, 'c4', `(b) Value goodwill at ${y} years’ purchase of the super profit.`, [WHOLE_RUPEES], purchase, `${rupees(sp)} × ${y} = ${rupees(purchase)}.`, [
          err(avg * y, 'Applied the years’ purchase to the average profit.', 'This method values only the super profit.', true),
          err(sp, 'Stopped at the super profit.', 'Multiply by the years’ purchase.'),
          err(normal * y, 'Applied the years’ purchase to the normal profit.', 'Goodwill rests on the excess over normal.'),
        ]),
        num(3, 2, 'c5', `(c) Value goodwill by the annuity method for ${yrs} years, the present value of an annuity of ₹ 1 for ${yrs} years at ${rate}% being ${factorText(f)}.`, [ROUND_RUPEE], annuity, `${rupees(sp)} × ${factorText(f)} = ${rupees(annuity)}.`, [
          err(sp * yrs, 'Multiplied by the number of years.', 'The annuity factor allows for the time value of money.', true),
          err(avg * f, 'Applied the factor to the average profit.', 'The factor applies to the super profit.'),
          err(sp, 'Stopped at the super profit.', 'Goodwill is its present value.'),
        ]),
        num(4, 2, 'c5', '(d) Value goodwill by capitalising the super profit.', [WHOLE_RUPEES], cap, `${rupees(sp)} ÷ ${rate}% = ${rupees(cap)}.`, [
          err((avg * 100) / rate, 'Capitalised the whole average profit.', 'Only the super profit is capitalised here.', true),
          err((sp * rate) / 100, 'Multiplied by the rate.', 'Capitalising divides by the rate.'),
          err(sp, 'Stopped at the super profit.', 'The super profit is capitalised.'),
        ]),
        entryItem(THREE_ID, ctx.seed, 5, 'c8', 2, entryBody(r, {
          prompt: rich(`(e) ${n} is admitted and the new ratio of ${a}, ${b} and ${n} is ${ratioText(d.next)}. ${n} brings no cash for goodwill. Using the value in (b), pass the journal entry for goodwill.`),
          conventions: [NO_GOODWILL_AC, FLUCTUATING, WHOLE],
          hints: [],
          working: [],
          explanation: `${n} is charged ${rupees(premium)}, credited in the sacrificing ratio ${ratioText(d.sacRatio)}.`,
          answer,
          narration: `Being ${n}’s share of goodwill adjusted through the capital accounts.`,
          distractors: [GOODWILL, PREMIUM],
          errors: [
            err(inOld === null || sameSplit(d.sacRatio, d.old) ? flip(answer) : [line(capitalAc(n), 'dr', premium), ...amountsOf([a, b], inOld, 'cr')], inOld === null || sameSplit(d.sacRatio, d.old) ? 'Reversed the debit and the credits.' : 'Credited the old partners in their old ratio.', inOld === null || sameSplit(d.sacRatio, d.old) ? `${n} pays for the share of goodwill, so ${n}’s capital is debited.` : 'A new ratio is stated, so the credits follow what each partner gives up.', true),
          ],
        })),
      ];
      if (items.some((x) => x === null)) return null;
      return {
        prompt: rich(`${opening(c, d.old)} The profits of ${c.firm} are shown below. Capital employed is ${rupees(ce)} and the normal rate of return is ${rate}%.`, [profitTable(c.year, xs)]),
        conventions: [FY_END, NORMAL_RATE, NO_GOODWILL_AC, FLUCTUATING],
        hints: ['Find the average profit and the normal profit first.', 'All three values start from the same super profit.', 'The entry uses the sacrificing ratio.'],
        working: [
          { title: 'Super profit', text: `${rupees(avg)} - ${rupees(normal)} = ${rupees(sp)}` },
          { title: 'Three values', text: `Purchase ${rupees(purchase)}; annuity ${rupees(annuity)}; capitalisation ${rupees(cap)}` },
        ],
        explanation: `The same super profit of ${rupees(sp)} gives ${rupees(purchase)} by years’ purchase, ${rupees(annuity)} by annuity and ${rupees(cap)} by capitalisation. The entry uses the first of these.`,
        items: items as SetQuestion['items'],
      };
    }, 60)(rng);
  },
  verify(q) {
    const t = q.prompt.text;
    const avg = average(profitsIn(q.prompt.tables?.[0]));
    const r = rateIn(t);
    const sp = avg - (money(t, 'Capital employed is') * r) / 100;
    const [a, b, c, d, e] = q.items;
    if (a?.kind !== 'numeric' || b?.kind !== 'numeric' || c?.kind !== 'numeric' || d?.kind !== 'numeric' || e?.kind !== 'entry') return false;
    const y = yearsIn(b.prompt.text);
    const f = Number(/being ([\d.]+)\./.exec(c.prompt.text)?.[1]);
    const g = sp * y;
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const next = shareFloats(ratioAfter(e.prompt.text, 'the new ratio'));
    const names = (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
    const n = /\(e\) ([A-Z][a-z]+) is admitted/.exec(e.prompt.text)?.[1] ?? '';
    const lines = [line(capitalAc(n), 'dr', Math.round(g * (next[2] ?? NaN))), ...names.flatMap((x, i) => {
      const v = g * ((old[i] ?? NaN) - (next[i] ?? NaN));
      return Math.abs(v) < 1e-6 ? [] : [line(capitalAc(x), 'cr', Math.round(v))];
    })];
    return near(a.answer, sp) && near(b.answer, g) && c.answer === Math.round(sp * f) && near(d.answer, (sp * 100) / r) && entryOk(e, lines) && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

const RETIRE_ID = 'A16.set-goodwill-on-retirement';

export const setRetirementTemplate: Template<SetQuestion> = {
  ...meta(RETIRE_ID, 'c8', 'set', 'complex', 8),
  generate(rng, ctx) {
    return tries((r: Rng) => {
      const c = castOf(r, 3);
      const d = departure(r);
      if (d === null) return null;
      const y = r.pick([1.5, 2, 2.5] as const);
      const g = multipleOf(r, [...d.gains.map((x) => x.denominator), d.outShare.denominator, sumOf(d.next) * d.outShare.denominator], 90000, 700000, 1000);
      if (g === null) return null;
      const adj = g / y;
      if (!Number.isInteger(adj)) return null;
      const ce = r.step(400000, 900000, 10000);
      const rate = r.pick([8, 10, 12]);
      const m = r.step(2000, 5000, 500);
      const interest = (ce * rate) / 100;
      const pay = 36 * m;
      const avg = adj + interest + pay;
      const xs = aroundAverage(r, avg, 4);
      const stay = d.stay.map((i) => c.names[i] ?? '');
      const leaver = c.names[d.out] ?? '';
      const share = wholeOf(g, d.outShare) ?? NaN;
      const dr = d.gains.map((x) => wholeOf(g, x) ?? NaN);
      const num = (i: number, marks: number, concept: string, text: string, answer: number, explanation: string, errors: CommonError<number>[]) =>
        numericItem(RETIRE_ID, ctx.seed, i, concept, marks, { prompt: rich(text), conventions: [WHOLE_RUPEES], explanation, answer, errors });
      const answer = [...amountsOf(stay, dr, 'dr'), line(capitalAc(leaver), 'cr', share)];
      const items = [
        num(1, 3, 'c3', '(a) Calculate the adjusted average profit.', adj, `${rupees(avg)} - ${rupees(interest)} - ${rupees(pay)} = ${rupees(adj)}.`, [
          err(avg - interest - 12 * m, 'Deducted remuneration for one partner only.', 'All three partners are paid.', true),
          err(avg - pay, 'Left out the interest on capital.', 'Both charges are deducted.'),
          err(avg, 'Made no deductions.', 'The profits are stated before both charges.'),
        ]),
        num(2, 1, 'c2', `(b) Calculate the value of goodwill.`, g, `${rupees(adj)} × ${y} = ${rupees(g)}.`, [
          err(avg * y, 'Applied the years’ purchase to the unadjusted average.', 'The adjusted average is used.', true),
          err(adj, 'Stopped at the adjusted average.', 'Multiply by the years’ purchase.'),
          err(((xs[3] ?? 0) - interest - pay) * y, 'Used the latest year’s profit.', 'The deed uses the average of the four years.'),
        ]),
        num(3, 2, 'c8', `(c) Calculate ${leaver}’s share of goodwill.`, share, `${rupees(g)} × ${d.outShare.toString()} = ${rupees(share)}.`, [
          err(g, 'Gave the whole goodwill.', `${leaver} owns only a ${d.outShare.toString()} share.`, true),
          err(g - share, 'Gave the share of the other two partners.', `The share of ${leaver} is wanted.`),
          err(g / 3, 'Divided goodwill equally.', 'Goodwill follows the old ratio.'),
        ]),
        entryItem(RETIRE_ID, ctx.seed, 4, 'c8', 2, entryBody(r, {
          prompt: rich(`(d) Pass the journal entry for goodwill, ${stay[0]} and ${stay[1]} going on to share profits in the ratio ${ratioText(d.next)}.`),
          conventions: [NO_GOODWILL_AC, FLUCTUATING, WHOLE],
          hints: [],
          working: [],
          explanation: `The continuing partners are debited in their gaining ratio ${ratioText(d.ratio)}.`,
          answer,
          narration: `Being ${leaver}’s share of goodwill adjusted through the capital accounts of the partners who gain.`,
          distractors: [GOODWILL, BANK],
          errors: [err([...amountsOf(stay, splitWhole(share, d.next) ?? [], 'dr'), line(capitalAc(leaver), 'cr', share)], 'Debited the partners in their new ratio.', 'Each pays for what that partner gains.', true)],
        })),
      ];
      if (items.some((x) => x === null)) return null;
      return {
        prompt: rich(`${opening(c, d.old)} ${leaver} retires on 1 April ${c.year}. Under the deed, goodwill is ${y} years’ purchase of the average profit of the last four years, after deducting interest at ${rate}% a year on capital employed of ${rupees(ce)} and remuneration of ${rupees(m)} a month to each of the three partners. The profits below are before these charges.`, [profitTable(c.year, xs)]),
        conventions: [FY_END, NO_GOODWILL_AC, FLUCTUATING],
        hints: ['Average first, then deduct both charges.', `${leaver} is paid for ${leaver}’s old share.`, 'The gaining ratio is new share less old share.'],
        working: [
          { title: 'Adjusted average', text: `${rupees(avg)} - ${rupees(interest)} - ${rupees(pay)} = ${rupees(adj)}` },
          { title: 'Goodwill', text: `${rupees(adj)} × ${y} = ${rupees(g)}` },
          { title: `${leaver}’s share`, text: `${rupees(g)} × ${d.outShare.toString()} = ${rupees(share)}` },
        ],
        explanation: `Goodwill of ${rupees(g)} gives ${leaver} ${rupees(share)}, paid by ${stay[0]} and ${stay[1]} in their gaining ratio ${ratioText(d.ratio)}.`,
        items: items as SetQuestion['items'],
      };
    }, 60)(rng);
  },
  verify(q) {
    const t = q.prompt.text;
    const all = (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
    const leaver = /([A-Z][a-z]+) retires on/.exec(t)?.[1] ?? '';
    const [a, b, c, e] = q.items;
    if (a?.kind !== 'numeric' || b?.kind !== 'numeric' || c?.kind !== 'numeric' || e?.kind !== 'entry') return false;
    const adj = average(profitsIn(q.prompt.tables?.[0])) - (money(t, 'capital employed of') * Number(/interest at (\d+)%/.exec(t)?.[1])) / 100 - 36 * money(t, 'remuneration of');
    const g = adj * yearsIn(t);
    const old = shareFloats(ratioAfter(t, 'in the ratio'));
    const m = /\(d\).*goodwill, ([A-Z][a-z]+) and ([A-Z][a-z]+) going on/.exec(e.prompt.text);
    const next = shareFloats(ratioAfter(e.prompt.text, 'in the ratio'));
    const stay = [m?.[1] ?? '', m?.[2] ?? ''];
    const share = g * (old[all.indexOf(leaver)] ?? NaN);
    const lines = [...stay.map((n, i) => line(capitalAc(n), 'dr', Math.round(g * ((next[i] ?? NaN) - (old[all.indexOf(n)] ?? NaN))))), line(capitalAc(leaver), 'cr', Math.round(share))];
    return near(a.answer, adj) && near(b.answer, g) && near(c.answer, share) && entryOk(e, lines) && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

export const adjustmentTemplates: Template[] = [
  hiddenGoodwillTemplate,
  sacrificingRatioTemplate,
  gainingRatioTemplate,
  entryChangeTemplate,
  entryAdmissionCapitalTemplate,
  entryCashDirectTemplate,
  entryRetireDeathTemplate,
  entryExistingTemplate,
  entryRetireAndAdmitTemplate,
  unrecordedStagesTemplate,
  formatBalanceSheetTemplate,
  setThreeWaysTemplate,
  setRetirementTemplate,
] as Template[];

