/**
 * A17 concept c1: the new profit-sharing ratio and the sacrificing ratio. Answers come from the fraction
 * engine; each `verify` reads the admission back from the prompt with `readDeal` (floating point, worked
 * straight from the wording) and checks the answer against it.
 */
import type { CommonError, McqQuestion, NumericQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import {
  frac,
  newSharesEqual,
  newSharesOldRatio,
  newSharesSurrenderOwn,
  newSharesSurrenderWhole,
  ratioOf,
  sharesOf,
  sumFrac,
} from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { WHOLE_RUPEES, andList, near, ratioText, rupees, rupeesIn, sumOf } from './partnership.shared';
import {
  OLD2,
  RATIO_FORM,
  answerText,
  castOf,
  dealSentence,
  err,
  floatShares,
  fracText,
  makeDeal,
  mcqBody,
  meta,
  numericBody,
  opening,
  pickWhere,
  ratioIn,
  ratioValue,
  readDeal,
  sameSplit,
  tfTemplate,
  tries,
  type Cast,
  type TfItem,
} from './A17.shared';

/** A list of shares as a ratio option ('5:3:2'), or null when a share is not positive. */
function option(shares: Fraction[]): string | null {
  if (shares.some((s) => s.numerator <= 0)) return null;
  const terms = ratioOf(shares);
  return terms === null ? null : ratioText(terms);
}

/** Ratio errors whose shares are all positive, as option texts. */
function ratioErrors(list: [Fraction[], string, string, true?][]): CommonError<string>[] {
  return list.flatMap(([shares, mistake, why, key]) => {
    const text = option(shares);
    return text === null ? [] : [err(text, mistake, why, key)];
  });
}

/** The option marked correct describes the same split as the shares read back from the prompt. */
function newRatioOk(q: McqQuestion): boolean {
  const d = readDeal(q.prompt.text);
  const terms = ratioIn(answerText(q));
  if (d === null || terms === null || terms.length !== d.shares.length) return false;
  const want = floatShares(terms);
  return want.every((x, i) => near(x, d.shares[i] ?? NaN)) && q.errors.every((e) => e.value !== q.answer);
}

const NEW_RATIO_HINTS = [
  'Write each old partner’s share as a fraction first.',
  'Take away what each old partner gives up, then put all the new shares over one denominator.',
];

const askNewRatio = (c: Cast) =>
  `What is the new profit-sharing ratio of ${andList([...c.olds, c.incoming])}, in that order?`;

const shareLine = (names: string[], shares: Fraction[]) =>
  names.map((n, i) => `${n} ${fracText(shares[i] ?? frac(0))}`).join(', ');

// ---------------------------------------------------------------- mcq: new ratio, old ratio given up

export const mcqNewRatioOldRatioTemplate: Template<McqQuestion> = {
  ...meta('A17.mcq-new-ratio-old-ratio', 'c1', 'mcq', 'easy', 1),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio']);
    if (d === null) return null;
    const correct = ratioText(d.next);
    const old = sharesOf(d.old);
    const [first = frac(0), ...rest] = old;
    const remaining = frac(1).sub(d.s);
    const errors = ratioErrors([
      [[...old, d.s], 'Left the old shares unchanged and added the new share.', 'The old partners give up the new share, so their own shares fall; all the new shares together must add to one.', true],
      [newSharesEqual(d.old, d.s), 'Took the new share equally from the old partners.', 'The share is given up in the old ratio, so the partner with the larger share gives up more.'],
      [[first.sub(d.s), ...rest, d.s], `Took the whole new share from ${c.olds[0] ?? ''} alone.`, 'Every old partner gives up part of the new share, in the old ratio.'],
      [[...d.old.map(() => remaining.div(frac(d.old.length))), d.s], 'Split what is left equally between the old partners.', 'The old partners keep sharing what is left in their old ratio, not equally.'],
    ]);
    const kept = d.old.map((_, i) => (old[i] ?? frac(0)).mul(remaining));
    return mcqBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} ${askNewRatio(c)}`),
      conventions: [],
      hints: NEW_RATIO_HINTS,
      working: [
        { title: 'Share left for the old partners', text: `1 - ${fracText(d.s)} = ${fracText(remaining)}` },
        { title: 'Old partners’ new shares', text: shareLine(c.olds, kept) },
        { title: 'New ratio', text: `${shareLine([...c.olds, c.incoming], d.shares)}, which is ${correct}.` },
      ],
      explanation: `The old partners share the remaining ${fracText(remaining)} in their old ratio ${ratioText(d.old)}, and ${c.incoming} takes ${fracText(d.s)}, giving ${correct}.`,
      correct,
      errors,
    });
  }),
  verify: newRatioOk,
};

// ---------------------------------------------------------------- mcq: new ratio, share given up equally

export const mcqNewRatioEqualTemplate: Template<McqQuestion> = {
  ...meta('A17.mcq-new-ratio-equal', 'c1', 'mcq', 'medium', 1),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['equal']);
    if (d === null || d.old.every((t) => t === d.old[0])) return null;
    const correct = ratioText(d.next);
    const old = sharesOf(d.old);
    const each = d.s.div(frac(d.old.length));
    const errors = ratioErrors([
      [newSharesOldRatio(d.old, d.s), 'Took the new share from the old partners in their old ratio.', 'Here each old partner gives up the same part of the profit, so the sacrifices are equal.', true],
      [[...old, d.s], 'Left the old shares unchanged and added the new share.', 'The old partners give up the new share, so their own shares fall.'],
      [[...old.map((x) => x.sub(d.s)), d.s], `Took the whole ${fracText(d.s)} from each old partner.`, `The ${fracText(d.s)} is given up between them, so each gives up only ${fracText(each)}.`],
      [[...d.old.map(() => frac(1).sub(d.s).div(frac(d.old.length))), d.s], 'Gave the old partners equal new shares.', 'Each gives up an equal amount, but they started with different shares, so their new shares still differ.'],
    ]);
    return mcqBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} ${askNewRatio(c)}`),
      conventions: [],
      hints: [`Each old partner gives up ${d.old.length === 2 ? 'half' : 'a third'} of the new partner’s share.`, ...NEW_RATIO_HINTS.slice(1)],
      working: [
        { title: 'Given up by each old partner', text: `${fracText(d.s)} ÷ ${d.old.length} = ${fracText(each)}` },
        { title: 'Old partners’ new shares', text: c.olds.map((n, i) => `${n} ${fracText(old[i] ?? frac(0))} - ${fracText(each)} = ${fracText(d.shares[i] ?? frac(0))}`).join('; ') },
        { title: 'New ratio', text: `${shareLine([...c.olds, c.incoming], d.shares)}, which is ${correct}.` },
      ],
      explanation: `Each old partner gives up ${fracText(each)}, so the new shares are ${shareLine([...c.olds, c.incoming], d.shares)}: ${correct}.`,
      correct,
      errors,
    });
  }),
  verify: newRatioOk,
};

// ---------------------------------------------------------------- mcq: new ratio from what each partner surrenders

export const mcqNewRatioSurrenderTemplate: Template<McqQuestion> = {
  ...meta('A17.mcq-new-ratio-surrender', 'c1', 'mcq', 'medium', 1),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.75) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['ownPart', 'wholePart']);
    if (d === null || d.parts === undefined) return null;
    const parts = d.parts;
    const correct = ratioText(d.next);
    const old = sharesOf(d.old);
    const own = d.kind === 'ownPart';
    const given = own ? old.map((x, i) => x.mul(parts[i] ?? frac(0))) : parts;
    const [g0 = frac(0)] = given;
    const errors = ratioErrors([
      own
        ? [newSharesSurrenderWhole(d.old, parts), 'Took each fraction as a share of the firm’s whole profit.', 'Each partner gives up a fraction of that partner’s own share, so multiply it by the old share first.', true]
        : [newSharesSurrenderOwn(d.old, parts), 'Took each fraction as a part of the partner’s own share.', 'Each fraction given up here is a share of the firm’s whole profit; take it straight off the old share.', true],
      [[...old, sumFrac(given)], 'Left the old shares unchanged and added the new share.', 'What the new partner gets is exactly what the old partners give up, so their shares fall.'],
      [[old[0]?.sub(g0) ?? frac(0), ...old.slice(1), g0], `Counted only what ${c.olds[0] ?? ''} gives up.`, 'Every old partner who gives up a share adds to the new partner’s share.'],
      ...(own ? ([[[...d.shares.slice(0, -1), sumFrac(parts)], 'Added the fractions given up to get the new partner’s share.', 'Each fraction is of a different partner’s share; convert each to a share of the whole profit before adding.']] as [Fraction[], string, string][]) : []),
    ]);
    return mcqBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} ${askNewRatio(c)}`),
      conventions: [],
      hints: own
        ? ['A fraction of a partner’s own share must be multiplied by that share.', 'The new partner’s share is the total given up.']
        : ['Each fraction given up is already a share of the whole profit.', 'The new partner’s share is the total given up.'],
      working: [
        { title: 'Given up', text: c.olds.map((n, i) => (own ? `${n} ${fracText(old[i] ?? frac(0))} × ${fracText(parts[i] ?? frac(0))} = ${fracText(given[i] ?? frac(0))}` : `${n} ${fracText(given[i] ?? frac(0))}`)).join('; ') },
        { title: 'New shares', text: shareLine([...c.olds, c.incoming], d.shares) },
        { title: 'New ratio', text: correct },
      ],
      explanation: `${c.incoming} gets ${fracText(d.s)}, the total given up, and each old partner keeps the old share less what was given up: ${correct}.`,
      correct,
      errors,
    });
  }),
  verify: newRatioOk,
};

// ---------------------------------------------------------------- numeric: sacrificing ratio from a stated new ratio

/** Sacrificing ratio of two old partners as worked from the prompt (floats), as a number a/b. */
function sacValueFromPrompt(q: NumericQuestion): number {
  const d = readDeal(q.prompt.text);
  if (d === null || d.sac.length !== 2) return NaN;
  const [a = NaN, b = NaN] = d.sac;
  return a > 0 && b > 0 ? a / b : NaN;
}

export const sacrificingRatioStatedTemplate: Template<NumericQuestion> = {
  ...meta('A17.sacrificing-ratio-stated', 'c1', 'numeric', 'medium', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = makeDeal(rng, 2, ['stated']);
    if (d === null || d.sacRatio === null || d.sacRatio.some((t) => t === 0) || sameSplit(d.sacRatio, d.old)) return null;
    const [A = '', B = ''] = c.olds;
    const [o0 = 0, o1 = 0] = d.old;
    const [n0 = 0, n1 = 0] = d.next;
    const [s0 = frac(0), s1 = frac(0)] = d.sac;
    const old = sharesOf(d.old);
    const nw = sharesOf(d.next);
    return numericBody({
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} Calculate the sacrificing ratio of ${A} and ${B}.`),
      conventions: [RATIO_FORM],
      hints: ['Sacrifice = old share - new share, for each old partner.', 'Put both shares over a common denominator before subtracting.'],
      working: [
        { title: 'Old shares', text: `${A} ${fracText(old[0] ?? frac(0))}, ${B} ${fracText(old[1] ?? frac(0))}` },
        { title: 'New shares', text: `${A} ${fracText(nw[0] ?? frac(0))}, ${B} ${fracText(nw[1] ?? frac(0))}` },
        { title: 'Sacrifices', text: `${A} ${fracText(s0)}, ${B} ${fracText(s1)}, so the ratio is ${ratioText(d.sacRatio)}.` },
      ],
      explanation: `${A} gives up ${fracText(s0)} and ${B} gives up ${fracText(s1)}, so they sacrifice in the ratio ${ratioText(d.sacRatio)}.`,
      unit: 'ratio',
      terms: d.sacRatio,
      answer: ratioValue(d.sacRatio),
      errors: [
        err(o0 / o1, 'Used the old ratio as the sacrificing ratio.', 'The old ratio is the sacrificing ratio only when the new share is given up in the old ratio; here the new ratio was agreed separately.', true),
        err(n0 / n1, 'Used the old partners’ terms of the new ratio.', 'The sacrificing ratio compares what each partner gives up, not what each keeps.'),
        err(o0 > n0 && o1 > n1 ? (o0 - n0) / (o1 - n1) : NaN, 'Subtracted the ratio terms without a common denominator.', 'The old and new ratios have different totals, so turn each into a fraction of the whole profit first.'),
        err(s1.toNumber() / s0.toNumber(), 'Wrote the ratio in the reverse order.', `The question asks for ${A} first, then ${B}.`),
      ],
    });
  }),
  verify(q) {
    return near(q.answer, sacValueFromPrompt(q)) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- numeric: sacrificing ratio from what each surrenders

export const sacrificingRatioSurrenderTemplate: Template<NumericQuestion> = {
  ...meta('A17.sacrificing-ratio-surrender', 'c1', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = makeDeal(rng, 2, ['ownPart', 'ownPart', 'ownPart', 'wholePart']);
    if (d === null || d.parts === undefined || d.sacRatio === null || sameSplit(d.sacRatio, d.old)) return null;
    const [A = '', B = ''] = c.olds;
    const [o0 = 0, o1 = 0] = d.old;
    const [f0 = frac(0), f1 = frac(0)] = d.parts;
    const [s0 = frac(0), s1 = frac(0)] = d.sac;
    const old = sharesOf(d.old);
    const own = d.kind === 'ownPart';
    const asOwn = own ? NaN : ((old[0]?.toNumber() ?? NaN) * f0.toNumber()) / ((old[1]?.toNumber() ?? NaN) * f1.toNumber());
    return numericBody({
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} Calculate the sacrificing ratio of ${A} and ${B}.`),
      conventions: [RATIO_FORM],
      hints: own
        ? ['A partner who gives up a fraction of an own share sacrifices that fraction of the old share.', 'Compare the two sacrifices.']
        : ['Each fraction given up is already a share of the whole profit.', 'Compare the two sacrifices.'],
      working: [
        {
          title: 'Sacrifices',
          text: own
            ? `${A} ${fracText(old[0] ?? frac(0))} × ${fracText(f0)} = ${fracText(s0)}; ${B} ${fracText(old[1] ?? frac(0))} × ${fracText(f1)} = ${fracText(s1)}`
            : `${A} ${fracText(s0)}; ${B} ${fracText(s1)}`,
        },
        { title: 'Ratio', text: `${fracText(s0)} : ${fracText(s1)} = ${ratioText(d.sacRatio)}` },
      ],
      explanation: `The sacrificing ratio compares what each old partner gives up: ${fracText(s0)} and ${fracText(s1)}, or ${ratioText(d.sacRatio)}.`,
      unit: 'ratio',
      terms: d.sacRatio,
      answer: ratioValue(d.sacRatio),
      errors: [
        own
          ? err(f0.toNumber() / f1.toNumber(), 'Took the fractions given up as the ratio.', 'Each fraction is of a different partner’s own share, so multiply it by that share first.', true)
          : err(asOwn, 'Multiplied each fraction by the partner’s old share.', 'Here each fraction is already a share of the firm’s whole profit.', true),
        err(o0 / o1, 'Used the old ratio as the sacrificing ratio.', 'The partners give up different parts, so the sacrifices are not in the old ratio.'),
        err(s1.toNumber() / s0.toNumber(), 'Wrote the ratio in the reverse order.', `The question asks for ${A} first, then ${B}.`),
        err(own ? (1 - f0.toNumber()) / (1 - f1.toNumber()) : NaN, 'Compared the fractions of their own shares that the partners keep.', 'The sacrificing ratio compares the parts given up.'),
      ],
    });
  }),
  verify(q) {
    return near(q.answer, sacValueFromPrompt(q)) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- numeric: a partner's share of the first year's profit

export const newRatioProfitShareTemplate: Template<NumericQuestion> = {
  ...meta('A17.new-ratio-profit-share', 'c1', 'numeric', 'medium', 3, 2),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'ownPart', 'wholePart']);
    if (d === null) return null;
    const n = d.old.length;
    const total = sumOf(d.next);
    // Profit is a multiple of every denominator in play, so each share comes out in whole rupees.
    const grain = pickWhere(rng, [1000, 2000, 3000, 5000, 6000, 10000, 12000], (g) => (total * g) % (sumOf(d.old) * (n + 1)) === 0) ?? null;
    if (grain === null) return null;
    const k = rng.int(Math.ceil(200000 / (total * grain)), Math.max(1, Math.floor(2400000 / (total * grain))));
    const profit = total * grain * k;
    if (profit < 200000 || profit > 2400000) return null;
    const i = rng.int(0, n - 1);
    const who = c.olds[i] ?? '';
    const share = d.shares[i] ?? frac(0);
    const answer = share.toNumber() * profit;
    const old = sharesOf(d.old)[i]?.toNumber() ?? NaN;
    const alt =
      d.kind === 'oldRatio' ? newSharesEqual(d.old, d.s)
        : d.kind === 'equal' ? newSharesOldRatio(d.old, d.s)
          : d.kind === 'ownPart' ? newSharesSurrenderWhole(d.old, d.parts ?? [])
            : newSharesSurrenderOwn(d.old, d.parts ?? []);
    const altMistake: Record<typeof d.kind, [string, string]> = {
      oldRatio: ['Took the new share equally from the old partners.', 'The new share is given up in the old ratio.'],
      equal: ['Took the new share from the old partners in their old ratio.', 'Here the old partners give up the new share equally.'],
      ownPart: ['Took each fraction given up as a share of the whole profit.', 'Each fraction is of the partner’s own share.'],
      wholePart: ['Took each fraction given up as a part of the partner’s own share.', 'Each fraction here is a share of the whole profit.'],
      stated: ['Misread the agreed ratio.', 'Use the agreed ratio as it stands.'],
    };
    return numericBody({
      prompt: rich(
        `${opening(c, d.old)} ${dealSentence(c, d)} In the first year after the admission the firm earns a profit of ${rupees(profit)}. How much of it is ${who}’s share?`,
      ),
      conventions: [WHOLE_RUPEES],
      hints: ['Work out the new profit-sharing ratio first.', `Then take ${who}’s new share of the profit.`],
      working: [
        { title: 'New shares', text: shareLine([...c.olds, c.incoming], d.shares) },
        { title: `${who}’s share`, text: `${rupees(profit)} × ${fracText(share)} = ${rupees(answer)}` },
      ],
      explanation: `After the admission profits are shared in the new ratio ${ratioText(d.next)}, so ${who} gets ${fracText(share)} of ${rupees(profit)}, which is ${rupees(answer)}.`,
      answer,
      errors: [
        err(old * profit, 'Used the old ratio.', 'Profit earned after the admission is shared in the new ratio.', true),
        err(profit / (n + 1), 'Shared the profit equally between all partners.', 'The partners have agreed how profits are shared after the admission, so the Partnership Act’s rule of equal sharing does not apply.'),
        err((alt[i]?.toNumber() ?? NaN) > 0 ? (alt[i]?.toNumber() ?? NaN) * profit : NaN, ...altMistake[d.kind]),
        err(d.s.toNumber() * profit, `Gave ${who} the new partner’s share.`, `${c.incoming} takes ${fracText(d.s)}; ${who} keeps a different share.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const profit = rupeesIn(q.prompt.text)[0];
    const who = /How much of it is ([A-Z][a-z]+)’s share/.exec(q.prompt.text)?.[1];
    if (d === null || profit === undefined || who === undefined) return false;
    const i = d.olds.indexOf(who);
    return i >= 0 && near(q.answer, profit * (d.shares[i] ?? NaN)) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- tf: sacrificing ratio

const tfOldRatio = (cast: Cast, rng: Rng): TfItem | null => {
  const c = { ...cast, olds: cast.olds.slice(0, 2) };
  const old = pickWhere(rng, OLD2, (r) => r[0] !== r[1]) ?? [3, 2];
  const d = makeDeal(rng, 2, ['oldRatio'], old);
  if (d === null) return null;
  const [A = '', B = ''] = c.olds;
  return {
    statement: `${opening(c, d.old)} ${dealSentence(c, d)} The sacrificing ratio of ${A} and ${B} is ${ratioText(d.old)}.`,
    answer: true,
    reason: 'When the new share is given up in the old ratio, each old partner sacrifices in proportion to the old share, so the sacrificing ratio equals the old ratio.',
    mistake: 'Thought the sacrificing ratio always differs from the old ratio.',
    why: 'It differs only when the partners agree to give up the new share in some other way.',
    working: `Each partner gives up ${fracText(d.s)} of that partner’s own share, so the sacrifices stand in the old ratio ${ratioText(d.old)}.`,
  };
};

const tfEqual = (cast: Cast, rng: Rng): TfItem | null => {
  const c = { ...cast, olds: cast.olds.slice(0, 2) };
  const old = pickWhere(rng, OLD2, (r) => r[0] !== r[1]) ?? [3, 2];
  const d = makeDeal(rng, 2, ['equal'], old);
  if (d === null) return null;
  const [A = '', B = ''] = c.olds;
  return {
    statement: `${opening(c, d.old)} ${dealSentence(c, d)} The sacrificing ratio of ${A} and ${B} is ${ratioText(d.old)}.`,
    answer: false,
    reason: 'Each old partner gives up the same part of the profit, so the sacrificing ratio is 1:1, not the old ratio.',
    mistake: 'Took the old ratio as the sacrificing ratio in every case.',
    why: 'The sacrificing ratio follows how the new share is actually given up.',
    working: `Each gives up ${fracText(d.s.div(frac(2)))}, so the sacrifices are equal: 1:1.`,
  };
};

const tfDefinition = (c: Cast): TfItem => ({
  statement: `When ${c.incoming} is admitted to ${c.firm}, each old partner’s sacrifice is that partner’s old share less the new share.`,
  answer: true,
  reason: 'A sacrifice is the part of the profit a partner gives up, which is the old share minus the new share.',
  mistake: 'Took the sacrifice as the new share less the old share.',
  why: 'That gives a negative figure for every partner who gives something up.',
  working: 'Sacrifice = old share - new share.',
});

const tfAlwaysOld = (c: Cast): TfItem => ({
  statement: `When ${c.incoming} joins ${c.firm}, the old partners must give up the new share in their old ratio, whatever they agree.`,
  answer: false,
  reason: 'The old partners may agree to give up the new share in any proportion; the old ratio applies only when nothing else is agreed.',
  mistake: 'Treated the old ratio as a fixed rule.',
  why: 'Partners are free to agree how the new share is found.',
  working: 'The old ratio is the fall-back, not a requirement.',
});

export const tfSacrificingRatioTemplate = tfTemplate({
  id: 'A17.tf-sacrificing-ratio',
  conceptId: 'c1',
  difficulty: 'easy',
  items: [tfOldRatio, tfEqual, tfDefinition, tfAlwaysOld],
  hints: ['Ask how the new share is given up.', 'Sacrifice = old share - new share.'],
  judge(prompt) {
    if (prompt.includes('less the new share')) return true;
    if (prompt.includes('whatever they agree')) return false;
    const d = readDeal(prompt);
    const claimed = ratioIn(prompt, 'The sacrificing ratio of');
    if (d === null || claimed === null) return undefined;
    const [a = NaN, b = NaN] = d.sac;
    return sameSplit(claimed, [a, b]);
  },
});

export const ratioTemplates: Template[] = [
  mcqNewRatioOldRatioTemplate,
  mcqNewRatioEqualTemplate,
  mcqNewRatioSurrenderTemplate,
  sacrificingRatioStatedTemplate,
  sacrificingRatioSurrenderTemplate,
  newRatioProfitShareTemplate,
  tfSacrificingRatioTemplate,
] as Template[];
