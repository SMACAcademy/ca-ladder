/**
 * A18 templates (part 1): the gaining ratio, revaluation, goodwill and reserves when a partner retires
 * or dies. Each `generate` works with exact fractions of the firm's shares; each `verify` reads the
 * figures back from the printed prompt and recomputes the answer by plain arithmetic on the ratio terms.
 */
import type { CommonError, EntryLine, EntryQuestion, McqQuestion, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { Fraction } from '@/engine/math/fraction';
import { isWhole } from '@/engine/math/money';
import { ZERO, gains, lcm, ratioOfPair, reduced, sharesOf } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import {
  KEEP_OLD_RATIO,
  NO_GOODWILL_AC,
  RATIO_ANSWER,
  amount,
  byRules,
  capAc,
  entryBody,
  entryOk,
  err,
  fact,
  factAmount,
  factsTable,
  firm,
  keyFirst,
  firmSentence,
  leaver,
  line,
  meta,
  numericBody,
  others,
  outgoingFrom,
  ratioSum,
  ratioValue,
  share,
  signedRupees,
  stayers,
  tfItem,
  tfTemplate,
  type Firm,
  type TfItem,
} from './A18.shared';
import {
  FY_END,
  SIGNED_PROFIT_LOSS,
  WHOLE,
  WHOLE_RUPEES,
  near,
  ratioText,
  readAmount,
  rupees,
  rupeesIn,
  sumOf,
  yearEnd,
} from './partnership.shared';

// ---------------------------------------------------------------- readers for verify

/** The ratio agreed for future profits, written after "agree to share future profits in the ratio". */
const agreedIn = (text: string) => {
  const m = /agree to share future profits in the ratio (\d+):(\d+)/.exec(text);
  return m ? [Number(m[1]), Number(m[2])] : null;
};

/** Gains of the two continuing partners from old terms and new terms, by cross-multiplication. */
function gainsOf(ratio: number[], out: number, next: number[]): [number, number] {
  const [a, b] = others(out);
  const s = sumOf(ratio);
  const n = sumOf(next);
  return [(next[0] ?? 0) / n - (ratio[a] ?? 0) / s, (next[1] ?? 0) / n - (ratio[b] ?? 0) / s];
}

const NUM_MARKS = { easy: 2, medium: 3, complex: 4 } as const;

// ---------------------------------------------------------------- c1: gaining ratio, nothing agreed

export const gainingNoAgreementTemplate: Template<NumericQuestion> = {
  ...meta('A18.gaining-ratio-no-agreement', 'c1', 'numeric', 'easy', NUM_MARKS.easy),
  generate(rng) {
    const f = firm(rng, (r, out) => {
      const [a, b] = others(out);
      return r[a] !== r[b];
    });
    if (f === null) return null;
    const [a, b] = stayers(f);
    const [A, B, L] = [f.partners[a] ?? '', f.partners[b] ?? '', leaver(f)];
    const [ra, rb, ro] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0, f.ratio[f.out] ?? 0];
    const s = ratioSum(f);
    const [ga, gb] = reduced(ra, rb);
    const text = rng.pick([
      `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}. Find the ratio in which ${A} and ${B} gain ${L}’s share.`,
      `${firmSentence(f)} On ${yearEnd(f.startYear)}, ${L} retires and the other two carry on the business. In what ratio do ${A} and ${B} gain?`,
      `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}. Work out the gaining ratio of ${A} and ${B}.`,
    ]);
    return numericBody({
      prompt: rich(text),
      conventions: [KEEP_OLD_RATIO, RATIO_ANSWER],
      hints: [`New share of each continuing partner = old term ÷ (${ra} + ${rb}).`, 'Gain = new share − old share.'],
      working: [
        { title: 'New shares', text: `${A} ${ra}/${ra + rb}, ${B} ${rb}/${ra + rb}` },
        {
          title: 'Gains',
          text: `${A}: ${ra}/${ra + rb} − ${ra}/${s}; ${B}: ${rb}/${ra + rb} − ${rb}/${s}. Each gain is ${ro}/${s} of that partner’s new share, so they stand in the ratio ${ra}:${rb}${ga === ra ? "" : `, which is ${ga}:${gb}`}.`,
        },
      ],
      explanation: `With nothing agreed, ${A} and ${B} keep their old ratio between themselves, so they take over ${L}’s share in that same ratio: ${ga}:${gb}.`,
      answer: [ga, gb],
      errors: [
        err(1, 'Assumed the outgoing share is taken over equally.', 'With nothing agreed, the continuing partners go on sharing in their old ratio, so they take over the outgoing share in that ratio, not equally.', true),
        err(ratioValue(gb, ga), 'Wrote the ratio the wrong way round.', `The first term is ${A}’s gain and the second is ${B}’s.`),
        err(ratioValue(ra + ro, rb + ro), `Added ${L}’s whole ratio term to each partner’s term.`, `${L}’s share is divided between the two of them, not given to each in full.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null || !q.conventions.includes(KEEP_OLD_RATIO)) return false;
    const [a, b] = others(f.out);
    const [ga, gb] = gainsOf(f.ratio, f.out, [f.ratio[a] ?? 0, f.ratio[b] ?? 0]);
    return ga > 0 && gb > 0 && near(q.answer, ga / gb) && q.display === `${reduced(f.ratio[a] ?? 0, f.ratio[b] ?? 0).join(':')}`;
  },
};

// ---------------------------------------------------------------- c1: gaining ratio with a new ratio agreed

const NEW_RATIOS: [number, number][] = [
  [1, 1], [2, 1], [1, 2], [3, 2], [2, 3], [3, 1], [1, 3], [5, 3], [3, 5], [4, 3], [3, 4], [5, 2], [2, 5], [4, 1], [1, 4],
];

/** Gains of the two continuing partners when they agree to share p:q; a partner who gives up share has a negative gain. */
function gainsAt(f: Firm, [p, q]: readonly [number, number]): [Fraction, Fraction] {
  const [a, b] = stayers(f);
  const [ga = ZERO, gb = ZERO] = gains([share(f, a), share(f, b)], sharesOf([p, q]));
  return [ga, gb];
}

/** A firm and an agreed new ratio under which both continuing partners gain (or, for `sacrifice`, one gives up share). */
function withNewRatio(rng: Rng, sacrifice = false): { f: Firm; next: [number, number]; gainPair: [Fraction, Fraction] } | null {
  const f = firm(rng);
  if (f === null) return null;
  const [a, b] = stayers(f);
  const options = NEW_RATIOS.filter(([p, q]) => {
    const [ga, gb] = gainsAt(f, [p, q]);
    if (sacrifice) return (ga.numerator > 0 && gb.numerator < 0) || (ga.numerator < 0 && gb.numerator > 0);
    return ga.numerator > 0 && gb.numerator > 0 && !(p * (f.ratio[b] ?? 0) === q * (f.ratio[a] ?? 0));
  });
  if (options.length === 0) return null;
  const next = rng.pick(options);
  return { f, next, gainPair: gainsAt(f, next) };
}

export const gainingAgreedTemplate: Template<NumericQuestion> = {
  ...meta('A18.gaining-ratio-agreed', 'c1', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const pick = withNewRatio(rng);
    if (pick === null) return null;
    const { f, next, gainPair } = pick;
    const [a, b] = stayers(f);
    const [A, B, L] = [f.partners[a] ?? '', f.partners[b] ?? '', leaver(f)];
    const [p, q] = next;
    const [ga, gb] = gainPair;
    const g = ratioOfPair(ga, gb);
    const s = ratioSum(f);
    const [ra, rb] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    const text = rng.pick([
      `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}, and ${A} and ${B} agree to share future profits in the ratio ${p}:${q}. Find their gaining ratio.`,
      `${firmSentence(f)} On ${L}’s retirement on ${yearEnd(f.startYear)}, ${A} and ${B} agree to share future profits in the ratio ${p}:${q}. In what ratio do they gain?`,
    ]);
    return numericBody({
      prompt: rich(text),
      conventions: [RATIO_ANSWER],
      hints: ['Gain = new share − old share, for each continuing partner.', 'Put both gains over a common denominator before writing the ratio.'],
      working: [
        { title: `${A}’s gain`, text: `${p}/${p + q} − ${ra}/${s} = ${ga.toString()}` },
        { title: `${B}’s gain`, text: `${q}/${p + q} − ${rb}/${s} = ${gb.toString()}` },
        { title: 'Gaining ratio', text: `${ga.toString()} : ${gb.toString()} = ${g[0]}:${g[1]}` },
      ],
      explanation: `Each continuing partner gains the new share less the old share: ${A} ${ga.toString()} and ${B} ${gb.toString()}, so the gaining ratio is ${g[0]}:${g[1]}.`,
      answer: g,
      errors: [
        err(ratioValue(p, q), 'Gave the new ratio as the gaining ratio.', 'The new ratio is each partner’s whole future share; the gain is only the part added to the old share.', true),
        err(ratioValue(ra, rb), 'Used the old ratio of the continuing partners.', 'The gain equals the old ratio only when nothing new is agreed. Here a new ratio was agreed, so work out each gain.'),
        err(ratioValue(g[1], g[0]), 'Wrote the ratio the wrong way round.', `The first term is ${A}’s gain and the second is ${B}’s.`),
        ...(p - ra > 0 && q - rb > 0
          ? [err(ratioValue(p - ra, q - rb), 'Subtracted the ratio terms without a common denominator.', 'The terms of different ratios are parts of different totals; turn them into fractions first.')]
          : []),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const next = agreedIn(q.prompt.text);
    if (f === null || next === null) return false;
    const [ga, gb] = gainsOf(f.ratio, f.out, next);
    const [x, y] = (q.display.split(':').map(Number) as [number, number]);
    // The displayed terms must stand in the same proportion as the two gains.
    return ga > 0 && gb > 0 && near(x * gb, y * ga) && near(q.answer, x / y);
  },
};

// ---------------------------------------------------------------- c1: new ratio when the share is taken over

const TAKE_RATIOS: [number, number][] = [[1, 1], [2, 1], [1, 2], [3, 2], [2, 3], [3, 1], [1, 3]];

export const newRatioTakenOverTemplate: Template<NumericQuestion> = {
  ...meta('A18.new-ratio-taken-over', 'c1', 'numeric', 'medium', NUM_MARKS.medium, 2),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const [a, b] = stayers(f);
    const [A, B, L] = [f.partners[a] ?? '', f.partners[b] ?? '', leaver(f)];
    const [ra, rb, ro] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0, f.ratio[f.out] ?? 0];
    const s = ratioSum(f);
    const whole = rng.bool(0.35);
    const [m, n] = whole ? (rng.bool() ? [1, 0] : [0, 1]) : rng.pick(TAKE_RATIOS);
    const taken = new Fraction(ro, s);
    const na = share(f, a).add(taken.mul(new Fraction(m, m + n)));
    const nb = share(f, b).add(taken.mul(new Fraction(n, m + n)));
    const nr = ratioOfPair(na, nb);
    const taker = m === 1 && n === 0 ? A : B;
    const how = whole ? `${taker} takes over the whole of ${L}’s share` : `${A} and ${B} take over ${L}’s share in the ratio ${m}:${n}`;
    const text = rng.pick([
      `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)} and ${how}. Find the new profit-sharing ratio of ${A} and ${B}.`,
      `${firmSentence(f)} On ${yearEnd(f.startYear)}, ${L} retires; ${how}. What is the new ratio of ${A} and ${B}?`,
    ]);
    const other = taker === A ? B : A;
    const bothFull = err(
      ratioValue(ra + ro, rb + ro),
      `Added ${L}’s whole ratio term to each partner’s term.`,
      whole ? `Only ${taker} takes over ${L}’s share; ${other}’s share does not change.` : `${L}’s share is divided between the two of them, not given to each in full.`,
    );
    const errors: CommonError<number>[] = keyFirst(
      nr[0] / nr[1],
      whole
        ? [
            err(ratioValue(2 * ra + ro, 2 * rb + ro), `Shared ${L}’s share equally.`, `${taker} alone takes over the share, so all of it is added to ${taker}’s old share.`),
            err(ratioValue(ra, rb), 'Kept the old ratio of the continuing partners.', `Their shares change because ${taker} takes over ${L}’s share.`),
            err(m === 1 ? ratioValue(ra, rb + ro) : ratioValue(ra + ro, rb), 'Added the share to the wrong partner.', `The share goes to ${taker}.`),
            bothFull,
          ]
        : [
            err(ratioValue(ra + m, rb + n), 'Added the ratio terms directly.', `${L}’s share is ${ro}/${s} of the firm; split it ${m}:${n} as fractions, then add each part to the old share.`),
            err(ratioValue(m, n), 'Gave the ratio of taking over as the new ratio.', `${m}:${n} is the gaining ratio; the new share is the old share plus the part taken over.`),
            err(ratioValue(ra, rb), 'Kept the old ratio of the continuing partners.', 'Their shares change by the parts of the outgoing share each takes over.'),
            err(ratioValue(2 * ra + ro, 2 * rb + ro), `Shared ${L}’s share equally.`, `The share is taken over in the ratio ${m}:${n}, not equally.`),
            bothFull,
          ],
    );
    return numericBody({
      prompt: rich(text),
      conventions: [RATIO_ANSWER],
      hints: [`Write ${L}’s share as a fraction of the firm: ${ro}/${s}.`, 'New share = old share + the part of the outgoing share taken over.'],
      working: [
        { title: `${A}’s new share`, text: whole ? (m === 1 ? `${ra}/${s} + ${ro}/${s} = ${na.toString()}` : `${ra}/${s}, unchanged`) : `${ra}/${s} + ${ro}/${s} × ${m}/${m + n} = ${na.toString()}` },
        { title: `${B}’s new share`, text: whole ? (n === 1 ? `${rb}/${s} + ${ro}/${s} = ${nb.toString()}` : `${rb}/${s}, unchanged`) : `${rb}/${s} + ${ro}/${s} × ${n}/${m + n} = ${nb.toString()}` },
        { title: 'New ratio', text: `${na.toString()} : ${nb.toString()} = ${nr[0]}:${nr[1]}` },
      ],
      explanation: `Each continuing partner’s new share is the old share plus the part of ${L}’s ${ro}/${s} taken over, giving ${nr[0]}:${nr[1]}.`,
      answer: nr,
      errors,
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const [a, b] = others(f.out);
    const s = sumOf(f.ratio);
    const ro = (f.ratio[f.out] ?? 0) / s;
    const whole = /takes over the whole of/.exec(q.prompt.text);
    let parts: [number, number];
    if (whole) {
      const taker = /(\p{L}+) takes over the whole/u.exec(q.prompt.text)?.[1];
      parts = taker === f.partners[a] ? [1, 0] : [0, 1];
    } else {
      const r = /share in the ratio (\d+):(\d+)/.exec(q.prompt.text);
      if (!r) return false;
      const [m, n] = [Number(r[1]), Number(r[2])];
      parts = [m / (m + n), n / (m + n)];
    }
    const na = (f.ratio[a] ?? 0) / s + ro * parts[0];
    const nb = (f.ratio[b] ?? 0) / s + ro * parts[1];
    const [x, y] = q.display.split(':').map(Number) as [number, number];
    return near(x * nb, y * na) && near(q.answer, x / y) && near(na + nb, 1);
  },
};

// ---------------------------------------------------------------- c1: which ratio (mcq)

const OLD = 'Old ratio';
const NEW = 'New ratio';
const GAIN = 'Gaining ratio';
const SAC = 'Sacrificing ratio';

interface Situation {
  text: (f: Firm) => string;
  answer: string;
  /** Mistake and why for each wrong option; the key mistake is marked. */
  wrong: Record<string, [string, string, boolean?]>;
}

const SAC_WHY = 'A sacrificing ratio belongs to an admission, when old partners give up share; on a retirement the continuing partners gain share.';

const SITUATIONS: Situation[] = [
  {
    text: (f) => `The general reserve of ${rupees(90000)} in the balance sheet is to be distributed on ${leaver(f)}’s retirement. In which ratio?`,
    answer: OLD,
    wrong: {
      [NEW]: ['Shared the reserve in the new ratio.', 'The reserve was built up while the outgoing partner was a partner, so all the partners share it in the old ratio.', true],
      [GAIN]: ['Shared the reserve in the gaining ratio.', 'The gaining ratio is for the goodwill the continuing partners pay for; a reserve belongs to every partner who was there when it was built up.'],
      [SAC]: ['Used the sacrificing ratio.', SAC_WHY],
    },
  },
  {
    text: (f) => `The Revaluation Account shows a profit when ${leaver(f)} retires. In which ratio is the profit shared?`,
    answer: OLD,
    wrong: {
      [NEW]: ['Shared the revaluation profit in the new ratio.', 'The change in values happened before the retirement, so all the partners, the outgoing one included, share it in the old ratio.', true],
      [GAIN]: ['Shared the revaluation profit in the gaining ratio.', 'Only goodwill is adjusted in the gaining ratio; a revaluation profit belongs to all the partners in the old ratio.'],
      [SAC]: ['Used the sacrificing ratio.', SAC_WHY],
    },
  },
  {
    text: (f) => {
      const [a, b] = stayers(f);
      return `On ${leaver(f)}’s retirement, ${f.partners[a]} and ${f.partners[b]} agree on a new ratio between themselves. In which ratio are they debited with ${leaver(f)}’s share of goodwill?`;
    },
    answer: GAIN,
    wrong: {
      [OLD]: ['Debited the continuing partners in their old ratio.', 'They pay for the share each one gains, so the debit follows the gaining ratio; it equals their old ratio only when nothing new is agreed.', true],
      [NEW]: ['Debited the continuing partners in the new ratio.', 'The new ratio is each partner’s whole future share; the goodwill is paid for only the share gained.'],
      [SAC]: ['Used the sacrificing ratio.', SAC_WHY],
    },
  },
  {
    text: (f) => {
      const [a, b] = stayers(f);
      return `After ${leaver(f)} retires, ${f.partners[a]} and ${f.partners[b]} agree on a new ratio. In which ratio do they share the profits of later years?`;
    },
    answer: NEW,
    wrong: {
      [OLD]: ['Kept the old ratio although a new ratio was agreed.', 'Profits after the retirement are shared as the continuing partners have agreed.', true],
      [GAIN]: ['Shared future profits in the gaining ratio.', 'The gaining ratio measures only the share taken over; the whole of later profits is shared in the new ratio.'],
      [SAC]: ['Used the sacrificing ratio.', SAC_WHY],
    },
  },
  {
    text: (f) => `Goodwill of ${rupees(60000)} already appears in the balance sheet when ${leaver(f)} retires, and it is to be written off. In which ratio?`,
    answer: OLD,
    wrong: {
      [GAIN]: ['Wrote the goodwill off among the continuing partners only.', 'The goodwill in the books dates from when all the partners were in the firm, so all of them bear the write-off in the old ratio.', true],
      [NEW]: ['Wrote the goodwill off in the new ratio.', 'The write-off belongs to the time before the retirement, so it is shared by all the partners in the old ratio.'],
      [SAC]: ['Used the sacrificing ratio.', SAC_WHY],
    },
  },
  {
    text: (f) => `The Profit and Loss Account shows a debit balance (an accumulated loss) when ${leaver(f)} retires. In which ratio is it written off?`,
    answer: OLD,
    wrong: {
      [NEW]: ['Wrote the loss off in the new ratio.', 'The loss arose while the outgoing partner was a partner, so all the partners bear it in the old ratio.', true],
      [GAIN]: ['Wrote the loss off in the gaining ratio.', 'The gaining ratio is for goodwill; an accumulated loss belongs to all the partners in the old ratio.'],
      [SAC]: ['Used the sacrificing ratio.', SAC_WHY],
    },
  },
];

export const mcqWhichRatioTemplate: Template<McqQuestion> = {
  ...meta('A18.mcq-which-ratio', 'c1', 'mcq', 'easy', 1),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const sit = rng.pick(SITUATIONS);
    const errors = Object.entries(sit.wrong).map(([value, [mistake, why, key]]) => err(value, mistake, why, key ? true : undefined));
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, sit.answer, errors);
    return {
      prompt: rich(`${firmSentence(f)} ${sit.text(f)}`),
      conventions: [],
      hints: ['Ask whether the item belongs to the time before the change, or is paid for by the partners who gain.', 'Before the change: all partners, old ratio. Goodwill paid for: gaining ratio. After the change: new ratio.'],
      working: [{ title: 'Match the item to its ratio', text: `${sit.answer}: ${sit.answer === OLD ? 'the item arose while all the partners were in the firm.' : sit.answer === GAIN ? 'the continuing partners pay for the share each gains.' : 'profits after the change follow the agreed ratio.'}` }],
      explanation: `${sit.answer}. ${sit.answer === OLD ? 'Reserves, accumulated profits and losses, revaluation results and goodwill already in the books belong to all the partners, the outgoing one included.' : sit.answer === GAIN ? 'The outgoing partner’s share of goodwill is paid for by the partners who take over that share, in the ratio of what each gains.' : 'Once the partner has gone, profits are shared as the continuing partners have agreed.'}`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const rule = byRules([
      [/general reserve|Revaluation Account shows a profit|already appears in the balance sheet|debit balance \(an accumulated loss\)/, true],
      [/debited with .+ share of goodwill/, false],
    ]);
    const old = rule(q.prompt.text);
    const want = old === true ? OLD : old === false ? GAIN : /profits of later years/.test(q.prompt.text) ? NEW : undefined;
    const shown = q.options.find((o) => o.id === q.answer)?.text;
    return want !== undefined && shown === want && q.options.length === 4;
  },
};

// ---------------------------------------------------------------- c1: true/false on ratios

const ratioItems: ((f: Firm, rng: Rng) => TfItem | null)[] = [
  (f, rng) => {
    const [a, b] = stayers(f);
    const [A, B, L] = [f.partners[a] ?? '', f.partners[b] ?? '', leaver(f)];
    const right = reduced(f.ratio[a] ?? 0, f.ratio[b] ?? 0);
    // With equal old terms the gain is 1:1, the very figure the "taken over equally" slip gives.
    if (right[0] === right[1]) return null;
    const truth = rng.bool();
    const claim = truth ? right : [1, 1];
    return tfItem(
      `${firmSentence(f)} ${L} retires, and ${A} and ${B} go on sharing profits between themselves in their old ratio. They therefore gain ${L}’s share in the ratio ${claim[0]}:${claim[1]}.`,
      truth,
      `When the continuing partners keep their old ratio, each gains in proportion to the old term, so the gaining ratio is ${right[0]}:${right[1]}.`,
      truth ? 'Expected the outgoing share to be taken over equally.' : 'Assumed the outgoing share is taken over equally.',
      'Keeping the old ratio means each partner’s share grows in proportion to the old term, so the gains follow the old ratio.',
    );
  },
  (f, rng) => {
    const [a, b] = stayers(f);
    const [A, B, L] = [f.partners[a] ?? '', f.partners[b] ?? '', leaver(f)];
    const options = NEW_RATIOS.filter(([p, q]) => {
      const [ga, gb] = gainsAt(f, [p, q]);
      // An agreed ratio equal to the old one would make the gain equal the agreed ratio (the slip named).
      return ga.numerator > 0 && gb.numerator > 0 && p * (f.ratio[b] ?? 0) !== q * (f.ratio[a] ?? 0);
    });
    if (options.length === 0) return null;
    const [p, q] = rng.pick(options);
    const g = ratioOfPair(...gainsAt(f, [p, q]));
    const truth = rng.bool();
    const claim = truth ? g : [p, q];
    return tfItem(
      `${firmSentence(f)} ${L} retires, and ${A} and ${B} agree to share future profits in the ratio ${p}:${q}. Their gaining ratio is ${claim[0]}:${claim[1]}.`,
      truth,
      `Each gain is the new share less the old share; the gains stand in the ratio ${g[0]}:${g[1]}.`,
      truth ? 'Expected the gaining ratio to equal the agreed new ratio.' : 'Took the agreed new ratio as the gaining ratio.',
      'The gain is only the part of the new share that is added to the old share, so each old share must be taken off first.',
    );
  },
  (f) =>
    tfItem(
      `When ${leaver(f)} retires from ${f.name}, each continuing partner’s gain is found as the old share minus the new share.`,
      false,
      'On a retirement the gain is the new share minus the old share; old share minus new share is the sacrifice worked out on an admission.',
      'Used the sacrifice formula from admission.',
      'The continuing partners take over the outgoing share, so their shares grow: gain = new share − old share.',
    ),
  (f) =>
    tfItem(
      `When ${leaver(f)} retires from ${f.name} and nothing is agreed about the future ratio, the new ratio of the continuing partners and their gaining ratio are the same.`,
      true,
      'With nothing agreed, the continuing partners keep their old ratio, take over the outgoing share in that ratio, and so their new ratio and gaining ratio are both equal to their old ratio.',
      'Expected the gaining ratio to differ from the new ratio in every case.',
      'They differ only when a new ratio is agreed; when the old ratio is kept, both equal the old ratio of the continuing partners.',
    ),
];

function judgeRatios(text: string): boolean | undefined {
  if (/old share minus the new share/.test(text)) return false;
  if (/nothing is agreed about the future ratio/.test(text)) return true;
  const f = outgoingFrom(text);
  const claim = /in the ratio (\d+):(\d+)\.$|gaining ratio is (\d+):(\d+)\.$/.exec(text);
  if (f === null || !claim) return undefined;
  const [x, y] = claim[1] !== undefined ? [Number(claim[1]), Number(claim[2])] : [Number(claim[3]), Number(claim[4])];
  const [a, b] = others(f.out);
  const next = agreedIn(text) ?? [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
  const [ga, gb] = gainsOf(f.ratio, f.out, next);
  return near(x * gb, y * ga);
}

export const tfRatiosTemplate = tfTemplate({
  id: 'A18.tf-gaining-ratio',
  conceptId: 'c1',
  difficulty: 'easy',
  items: ratioItems,
  hints: ['Gain = new share − old share.', 'With nothing agreed, the continuing partners keep their old ratio between themselves.'],
  judge: judgeRatios,
  version: 2,
});

// ---------------------------------------------------------------- c2: revaluation changes

export type ChangeKind = 'asset-up' | 'asset-down' | 'provision' | 'unrecorded-liability' | 'unrecorded-asset' | 'creditors-down';

export interface Change {
  item: string;
  /** Ledger account debited or credited in the Revaluation Account. */
  account: string;
  kind: ChangeKind;
  amount: number;
  /** For a provision: the rate and the debtors it is worked on. */
  rate?: number;
  debtors?: number;
}

/** +1 for a gain on revaluation, -1 for a loss. */
export const signOf = (c: Change) => (c.kind === 'asset-up' || c.kind === 'unrecorded-asset' || c.kind === 'creditors-down' ? 1 : -1);
export const netOf = (cs: Change[]) => sumOf(cs.map((c) => signOf(c) * c.amount));

/** The change as printed in the prompt table. */
export function changeCell(c: Change): string {
  switch (c.kind) {
    case 'asset-up':
      return `Value increased by ${rupees(c.amount)}`;
    case 'asset-down':
      return `Value reduced by ${rupees(c.amount)}`;
    case 'provision':
      return `To be created at ${c.rate}% on debtors of ${rupees(c.debtors ?? 0)}`;
    case 'unrecorded-liability':
      return `Not yet recorded: ${rupees(c.amount)}`;
    case 'unrecorded-asset':
      return `Not recorded in the books; worth ${rupees(c.amount)}`;
    case 'creditors-down':
      return `Reduced by ${rupees(c.amount)}, an amount that will not have to be paid`;
  }
}

const ASSETS_UP = [
  ['Building', 'Building A/c'],
  ['Land', 'Land A/c'],
  ['Stock', 'Stock A/c'],
  ['Investments', 'Investments A/c'],
] as const;
const ASSETS_DOWN = [
  ['Machinery', 'Machinery A/c'],
  ['Furniture', 'Furniture A/c'],
  ['Stock', 'Stock A/c'],
  ['Motor van', 'Motor Van A/c'],
] as const;

/**
 * Four or five revaluation changes on distinct items, each a multiple of `grain`, with at least one
 * gain and one loss and one change on the liability side (a provision, an unrecorded liability or a
 * fall in creditors).
 */
export function revaluationChanges(rng: Rng, grain: number, count: number): Change[] {
  const used = new Set<string>();
  const out: Change[] = [];
  const add = (c: Change) => {
    if (used.has(c.item)) return;
    used.add(c.item);
    out.push(c);
  };
  const up = rng.pick(ASSETS_UP);
  add({ item: up[0], account: up[1], kind: 'asset-up', amount: grain * rng.int(3, 12) });
  const down = rng.pick(ASSETS_DOWN.filter((d) => d[0] !== up[0]));
  add({ item: down[0], account: down[1], kind: 'asset-down', amount: grain * rng.int(1, 6) });
  const liability = rng.pick(['provision', 'unrecorded-liability', 'creditors-down'] as const);
  const makeLiability = (kind: 'provision' | 'unrecorded-liability' | 'creditors-down'): Change => {
    if (kind === 'provision') {
      const rate = rng.pick([5, 10]);
      const k = rng.int(1, 3);
      return { item: 'Provision for doubtful debts', account: 'Provision for Doubtful Debts A/c', kind, amount: grain * k, rate, debtors: (grain * k * 100) / rate };
    }
    if (kind === 'unrecorded-liability') {
      const what = rng.pick([['Outstanding salary', 'Outstanding Salary A/c'], ['Outstanding rent', 'Outstanding Rent A/c'], ['Outstanding repair bill', 'Outstanding Repairs A/c']] as const);
      return { item: what[0], account: what[1], kind, amount: grain * rng.int(1, 3) };
    }
    return { item: 'Creditors', account: 'Creditors A/c', kind, amount: grain * rng.int(1, 3) };
  };
  add(makeLiability(liability));
  while (out.length < count) {
    const roll = rng.int(0, 3);
    if (roll === 0) {
      const u = rng.pick(ASSETS_UP);
      add({ item: u[0], account: u[1], kind: 'asset-up', amount: grain * rng.int(1, 8) });
    } else if (roll === 1) {
      const d = rng.pick(ASSETS_DOWN);
      add({ item: d[0], account: d[1], kind: 'asset-down', amount: grain * rng.int(1, 5) });
    } else if (roll === 2) {
      add({ item: 'Computer not recorded', account: 'Computer A/c', kind: 'unrecorded-asset', amount: grain * rng.int(1, 4) });
    } else {
      add(makeLiability(rng.pick(['provision', 'unrecorded-liability', 'creditors-down'] as const)));
    }
  }
  return out;
}

export const changesTable = (cs: Change[]) => table(['Item', 'Change agreed on revaluation'], cs.map((c) => [c.item, changeCell(c)]));

/** Net revaluation result read from a printed changes table (independent of the generator's flags). */
export function netFromTable(rows: string[][]): number {
  let net = 0;
  for (const [item = '', cell = ''] of rows) {
    const amt = rupeesIn(cell);
    if (/^To be created at (\d+)% on debtors of/.test(cell)) {
      const rate = Number(/at (\d+)%/.exec(cell)?.[1]);
      net -= ((amt[0] ?? NaN) * rate) / 100;
    } else if (/^Not yet recorded/.test(cell)) net -= amt[0] ?? NaN;
    else if (/^Not recorded in the books/.test(cell)) net += amt[0] ?? NaN;
    else if (item === 'Creditors' && /^Reduced by/.test(cell)) net += amt[0] ?? NaN;
    else if (/^Value increased by/.test(cell)) net += amt[0] ?? NaN;
    else if (/^Value reduced by/.test(cell)) net -= amt[0] ?? NaN;
    else return NaN;
  }
  return net;
}

/** A liability-side change whose sign learners most often get wrong. */
export const liabilitySide = (cs: Change[]) => cs.find((c) => c.kind === 'provision' || c.kind === 'unrecorded-liability' || c.kind === 'creditors-down');

export function flipWhy(c: Change): string {
  switch (c.kind) {
    case 'provision':
      return 'Creating a provision lowers the value of debtors, so it is a loss on revaluation.';
    case 'unrecorded-liability':
      return 'An unrecorded liability adds to what the firm owes, so bringing it in is a loss.';
    default:
      return 'A fall in a liability leaves the partners better off, so it is a gain on revaluation.';
  }
}

/** Grain that keeps every partner's share of a multiple of it whole. */
export const shareGrain = (f: Firm) => lcm(1000, ratioSum(f));

export const revaluationResultTemplate: Template<NumericQuestion> = {
  ...meta('A18.revaluation-result', 'c2', 'numeric', 'easy', NUM_MARKS.easy),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const cs = revaluationChanges(rng, shareGrain(f), 4);
    const net = netOf(cs);
    if (net === 0) return null;
    const flip = liabilitySide(cs) as Change;
    const absSum = sumOf(cs.map((c) => c.amount));
    const text = rng.pick([
      `${firmSentence(f)} On ${leaver(f)}’s retirement on ${yearEnd(f.startYear)}, the partners agree to the changes below. Find the profit or loss on revaluation.`,
      `${firmSentence(f)} ${leaver(f)} retires on ${yearEnd(f.startYear)}. Assets and liabilities are revalued as shown below. What is the result of the Revaluation Account?`,
    ]);
    return numericBody({
      prompt: rich(text, [changesTable(cs)]),
      conventions: [SIGNED_PROFIT_LOSS, WHOLE_RUPEES],
      hints: ['A rise in an asset or a fall in a liability is a gain; a fall in an asset or a new or higher liability is a loss.', 'A provision for doubtful debts is worked on the debtors at the stated rate.'],
      working: [
        ...cs.map((c) => ({ title: c.item, text: `${signOf(c) > 0 ? 'Gain' : 'Loss'} of ${rupees(c.amount)}` })),
        { title: 'Net result', text: `${net > 0 ? 'Profit' : 'Loss'} of ${rupees(Math.abs(net))}` },
      ],
      explanation: `Gains less losses on revaluation come to ${signedRupees(net)}, a ${net > 0 ? 'profit' : 'loss'} on revaluation.`,
      answer: net,
      errors: [
        err(net - 2 * signOf(flip) * flip.amount, `Treated the change in ${flip.item.toLowerCase()} the wrong way round.`, flipWhy(flip), true),
        err(absSum, 'Treated every change as a gain.', 'Falls in assets and new or higher liabilities reduce the partners’ claims, so they are losses.'),
        err(-net, 'Gave the result with the opposite sign.', 'Gains are credited and losses debited in the Revaluation Account; the balance is a profit when gains are larger.'),
        err(net - signOf(cs[0] as Change) * (cs[0] as Change).amount, `Left out the change in ${(cs[0] as Change).item.toLowerCase()}.`, 'Every agreed change is recorded in the Revaluation Account.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const net = netFromTable(rows);
    return rows.length === 4 && near(q.answer, net) && q.display === signedRupees(net);
  },
};

export const revaluationShareTemplate: Template<NumericQuestion> = {
  ...meta('A18.revaluation-share', 'c2', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const cs = revaluationChanges(rng, shareGrain(f), 5);
    const net = netOf(cs);
    if (net === 0) return null;
    const L = leaver(f);
    const so = share(f, f.out);
    const part = so.toNumber() * net;
    const flip = liabilitySide(cs) as Change;
    const text = rng.pick([
      `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}, and the assets and liabilities are revalued as shown below. Find the amount of the revaluation result to be taken to ${L}’s capital account.`,
      `${firmSentence(f)} On ${yearEnd(f.startYear)}, ${L} retires. Using the changes below, work out ${L}’s share of the profit or loss on revaluation.`,
    ]);
    return numericBody({
      prompt: rich(text, [changesTable(cs)]),
      conventions: [SIGNED_PROFIT_LOSS, WHOLE_RUPEES],
      hints: ['First find the net profit or loss on revaluation.', 'All the partners, the retiring one included, share it in the old ratio.'],
      working: [
        { title: 'Net result', text: `${net > 0 ? 'Profit' : 'Loss'} of ${rupees(Math.abs(net))}` },
        { title: `${L}’s share`, text: `${rupees(Math.abs(net))} × ${so.toString()} = ${rupees(Math.abs(part))} (${net > 0 ? 'credit' : 'debit'})` },
      ],
      explanation: `The revaluation ${net > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(net))} arose before the retirement, so ${L} takes ${so.toString()} of it: ${signedRupees(part)}.`,
      answer: part,
      errors: [
        err(net / 3, 'Shared the result equally among the three partners.', `Revaluation results are shared in the old ratio ${ratioText(f.ratio)}.`, true),
        err(net, `Took the whole result to ${L}’s account.`, `${L} bears only ${so.toString()} of the result.`),
        err(-part, 'Gave the share with the opposite sign.', 'A net gain is credited to the partners and a net loss is debited.'),
        err((net - 2 * signOf(flip) * flip.amount) * so.toNumber(), `Treated the change in ${flip.item.toLowerCase()} the wrong way round.`, flipWhy(flip)),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const net = netFromTable(q.prompt.tables?.[0]?.rows ?? []);
    const part = (net * (f.ratio[f.out] ?? 0)) / sumOf(f.ratio);
    return near(q.answer, part) && isWhole(part);
  },
};

// ---------------------------------------------------------------- c2: transferring the revaluation result

const REVAL = 'Revaluation A/c';

/** Lines sharing `total` among names in the given terms. */
export function shareLines(names: string[], terms: number[], total: number, side: 'dr' | 'cr'): EntryLine[] {
  const s = sumOf(terms);
  return names.map((n, i) => line(capAc(n), side, (total * (terms[i] ?? 0)) / s));
}

export const entryRevaluationTransferTemplate: Template<EntryQuestion> = {
  ...meta('A18.entry-revaluation-transfer', 'c2', 'entry', 'easy', 2),
  generate(rng) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const [a, b] = stayers(f);
    const grain = lcm(shareGrain(f), 1000 * ((f.ratio[a] ?? 0) + (f.ratio[b] ?? 0)));
    const total = amount(rng, 12000, 240000, grain);
    if (total === null) return null;
    const profit = rng.bool(0.6);
    const L = leaver(f);
    const names = [...f.partners];
    const side = profit ? 'cr' : 'dr';
    const reval = line(REVAL, profit ? 'dr' : 'cr', total);
    const answer = [reval, ...shareLines(names, f.ratio, total, side)];
    const contNames = [f.partners[a] ?? '', f.partners[b] ?? ''];
    const word = profit ? 'profit' : 'loss';
    const text = rng.pick([
      `${firmSentence(f)} On ${L}’s retirement on ${yearEnd(f.startYear)}, the Revaluation Account shows a ${word} of ${rupees(total)}. Pass the journal entry to close it.`,
      `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}. After the assets and liabilities are revalued, the Revaluation Account has a ${word} of ${rupees(total)}. Journalise its transfer.`,
    ]);
    return entryBody(rng, {
      prompt: rich(text),
      conventions: [WHOLE, FY_END],
      hints: ['Who was a partner when the values changed?', `A ${word} on revaluation is ${profit ? 'credited' : 'debited'} to the partners’ capital accounts.`],
      working: [
        { title: 'Shares in the old ratio', text: names.map((n, i) => `${n} ${rupees((total * (f.ratio[i] ?? 0)) / ratioSum(f))}`).join('; ') },
        { title: 'Entry', text: profit ? `Debit the ${REVAL}; credit each capital account.` : `Debit each capital account; credit the ${REVAL}.` },
      ],
      explanation: `The ${word} on revaluation belongs to all the partners, ${L} included, in the old ratio ${ratioText(f.ratio)}, so the ${REVAL} is closed to all three capital accounts.`,
      answer,
      narration: `Being the ${word} on revaluation transferred to the partners’ capital accounts in the old ratio.`,
      distractors: ['Profit and Loss A/c', 'General Reserve A/c'],
      errors: [
        err([reval, ...shareLines(contNames, [f.ratio[a] ?? 0, f.ratio[b] ?? 0], total, side)], `Left ${L} out.`, `The values changed while ${L} was a partner, so ${L} shares the ${word} in the old ratio.`, true),
        err([reval, ...shareLines(names, [1, 1, 1], total, side)], 'Shared the result equally.', `The old ratio ${ratioText(f.ratio)} applies.`),
        err([line(REVAL, profit ? 'cr' : 'dr', total), ...shareLines(names, f.ratio, total, profit ? 'dr' : 'cr')], 'Reversed the debit and the credit.', `A ${word} on revaluation ${profit ? 'adds to' : 'reduces'} the partners’ capitals, so their accounts are ${profit ? 'credited' : 'debited'}.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const m = /shows a (profit|loss) of|has a (profit|loss) of/.exec(q.prompt.text);
    const total = rupeesIn(q.prompt.text)[0];
    if (f === null || !m || total === undefined) return false;
    const profit = (m[1] ?? m[2]) === 'profit';
    const s = sumOf(f.ratio);
    const expected = [line(REVAL, profit ? 'dr' : 'cr', total), ...f.partners.map((n, i) => line(capAc(n), profit ? 'cr' : 'dr', (total * (f.ratio[i] ?? 0)) / s))];
    return entryOk(q, expected);
  },
};

// ---------------------------------------------------------------- c2: true/false on revaluation

const revaluationItems: ((f: Firm, rng: Rng) => TfItem | null)[] = [
  (f) =>
    tfItem(
      `When ${leaver(f)} retires from ${f.name}, the profit on revaluation is credited only to the continuing partners, in their new ratio.`,
      false,
      'The values changed while the retiring partner was still a partner, so the revaluation profit is shared by all the partners in the old ratio.',
      'Thought the revaluation result belongs to the partners who stay.',
      'A revaluation records gains and losses that arose before the change, so the outgoing partner shares them in the old ratio.',
    ),
  (f) =>
    tfItem(
      `On ${leaver(f)}’s retirement from ${f.name}, a provision for doubtful debts created for the first time is debited to the Revaluation Account.`,
      true,
      'A new provision lowers the value of debtors, which is a loss on revaluation, so it is debited to the Revaluation Account.',
      'Treated the new provision as a gain.',
      'A provision is set against debtors; creating it reduces the assets, which is a loss.',
    ),
  (f) =>
    tfItem(
      `On ${leaver(f)}’s retirement from ${f.name}, an outstanding expense not yet recorded in the books is credited to the Revaluation Account.`,
      false,
      'Bringing in an unrecorded liability adds to what the firm owes, which is a loss, so it is debited to the Revaluation Account.',
      'Treated the unrecorded liability as a gain.',
      'A liability brought into the books lowers the partners’ claims, so it is a loss on revaluation.',
    ),
  (f, rng) => {
    const grain = shareGrain(f);
    const up = grain * rng.int(4, 12);
    const down = grain * rng.int(1, 3);
    const net = up - down;
    const L = leaver(f);
    const so = share(f, f.out);
    const right = net * so.toNumber();
    const truth = rng.bool();
    const claim = truth ? right : right + (down * so.toNumber() * 2);
    return tfItem(
      `${firmSentence(f)} On ${L}’s retirement, the building is revalued upwards by ${rupees(up)} and the stock is reduced by ${rupees(down)}. ${L}’s share of the revaluation profit is ${rupees(claim)}.`,
      truth,
      `The revaluation profit is ${rupees(up)} − ${rupees(down)} = ${rupees(net)}, and ${L}’s share is ${so.toString()} of it, ${rupees(right)}.`,
      truth ? 'Added the fall in stock instead of deducting it.' : 'Added the fall in stock to the gain.',
      'A fall in the value of an asset is a loss on revaluation, so it is set off against the gain.',
    );
  },
];

function judgeRevaluation(text: string): boolean | undefined {
  if (/credited only to the continuing partners/.test(text)) return false;
  if (/provision for doubtful debts created for the first time is debited/.test(text)) return true;
  if (/outstanding expense not yet recorded .* is credited/.test(text)) return false;
  const f = outgoingFrom(text);
  const amts = rupeesIn(text);
  if (f === null || amts.length !== 3 || !/revalued upwards by .* stock is reduced by/.test(text)) return undefined;
  const [up = 0, down = 0, claim = 0] = amts;
  return near(((up - down) * (f.ratio[f.out] ?? 0)) / sumOf(f.ratio), claim);
}

export const tfRevaluationTemplate = tfTemplate({
  id: 'A18.tf-revaluation',
  conceptId: 'c2',
  difficulty: 'medium',
  items: revaluationItems,
  hints: ['Does the change make the partners better off (a gain) or worse off (a loss)?', 'Who was a partner when the values changed?'],
  judge: judgeRevaluation,
});

// ---------------------------------------------------------------- c3: goodwill amounts

export const goodwillAdjustmentTemplate: Template<NumericQuestion> = {
  ...meta('A18.goodwill-adjustment-amount', 'c3', 'numeric', 'easy', NUM_MARKS.easy, 2),
  generate(rng) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const [a, b] = stayers(f);
    const [ra, rb, ro] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0, f.ratio[f.out] ?? 0];
    const s = ratioSum(f);
    const goodwill = amount(rng, 60000, 900000, lcm(1000, s * (ra + rb)));
    if (goodwill === null) return null;
    const L = leaver(f);
    const credit = (goodwill * ro) / s;
    const debitOf = rng.bool();
    const i = rng.bool() ? a : b;
    const P = f.partners[i] ?? '';
    const ri = f.ratio[i] ?? 0;
    const facts = factsTable([
      ['Goodwill of the firm', rupees(goodwill)],
      ['Retiring partner', L],
    ]);
    if (!debitOf) {
      return numericBody({
        prompt: rich(`${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}. Find the amount credited to ${L}’s capital account for goodwill.`, [facts]),
        conventions: [KEEP_OLD_RATIO, NO_GOODWILL_AC, WHOLE_RUPEES],
        hints: [`${L} is paid for ${L}’s own share of the firm’s goodwill.`, `${L}’s share is ${ro}/${s}.`],
        working: [{ title: `${L}’s share of goodwill`, text: `${rupees(goodwill)} × ${ro}/${s} = ${rupees(credit)}` }],
        explanation: `${L} gives up a ${ro}/${s} share of the firm, so ${L}’s capital account is credited with ${ro}/${s} of the goodwill, ${rupees(credit)}, debited to the continuing partners.`,
        answer: credit,
        errors: [
          err(goodwill, 'Credited the whole goodwill of the firm.', `${L} is entitled only to ${L}’s own ${ro}/${s} share.`, true),
          err(goodwill / 3, 'Took an equal one-third share.', `Shares follow the old ratio ${ratioText(f.ratio)}.`),
          err((goodwill * (ra + rb)) / s, 'Took the continuing partners’ combined share.', `That is what stays with ${f.partners[a]} and ${f.partners[b]}; ${L}’s share is ${ro}/${s}.`),
        ],
      });
    }
    const debit = (credit * ri) / (ra + rb);
    const gr = reduced(ra, rb).join(':');
    return numericBody({
      prompt: rich(`${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}. Find the amount debited to ${P}’s capital account for goodwill.`, [facts]),
      conventions: [KEEP_OLD_RATIO, NO_GOODWILL_AC, WHOLE_RUPEES],
      hints: [`Find ${L}’s share of goodwill first.`, `The continuing partners pay for it in their gaining ratio, here ${gr}.`],
      working: [
        { title: `${L}’s share of goodwill`, text: `${rupees(goodwill)} × ${ro}/${s} = ${rupees(credit)}` },
        { title: `${P}’s part`, text: `${rupees(credit)} × ${ri}/${ra + rb} = ${rupees(debit)}` },
      ],
      explanation: `${L}’s share of goodwill, ${rupees(credit)}, is paid for by the continuing partners in their gaining ratio ${gr}; ${P} bears ${rupees(debit)}.`,
      answer: debit,
      errors: [
        err((goodwill * ri) / s, `Debited ${P} with ${P}’s own share of the firm’s goodwill.`, `${P} pays only for the part of ${L}’s share that ${P} gains.`, true),
        err(credit, `Debited ${P} with all of ${L}’s share.`, 'Both continuing partners gain, so the debit is split in the gaining ratio.'),
        err(credit / 2, 'Split the goodwill equally between the continuing partners.', `They gain in the ratio ${gr}, not equally.`),
        err((goodwill * ri) / (ra + rb), 'Shared the whole goodwill of the firm in the gaining ratio.', `Only ${L}’s ${ro}/${s} share is paid for.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const goodwill = factAmount(q, 'Goodwill of the firm');
    if (f === null || !(goodwill > 0)) return false;
    const s = sumOf(f.ratio);
    const credit = (goodwill * (f.ratio[f.out] ?? 0)) / s;
    const m = /debited to (\p{L}+)’s capital account/u.exec(q.prompt.text);
    if (!m) return near(q.answer, credit);
    const i = f.partners.indexOf(m[1] ?? '');
    const [a, b] = others(f.out);
    if (i !== a && i !== b) return false;
    // The partner pays the outgoing share times the fraction of it the partner takes over.
    const gain = (f.ratio[i] ?? 0) / ((f.ratio[a] ?? 0) + (f.ratio[b] ?? 0)) - (f.ratio[i] ?? 0) / s;
    return near(q.answer, goodwill * gain);
  },
};

export const goodwillValuedShareTemplate: Template<NumericQuestion> = {
  ...meta('A18.goodwill-valued-share', 'c3', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const L = leaver(f);
    const s = ratioSum(f);
    const ro = f.ratio[f.out] ?? 0;
    const purchase = rng.pick([1.5, 2]);
    const avg = amount(rng, 90000, 480000, lcm(2000, 1000 * s));
    if (avg === null) return null;
    const p1 = Math.round((avg * rng.int(70, 110)) / 100 / 1000) * 1000;
    const p2 = Math.round((avg * rng.int(85, 115)) / 100 / 1000) * 1000;
    const p3 = 3 * avg - p1 - p2;
    if (p3 <= 0 || p3 === avg) return null;
    const y = f.startYear;
    const goodwill = avg * purchase;
    const part = (goodwill * ro) / s;
    const yp = purchase === 1.5 ? 'one and a half years’' : 'two years’';
    return numericBody({
      prompt: rich(
        `${firmSentence(f)} ${L} retires on ${yearEnd(y)}. Goodwill is valued at ${yp} purchase of the average profit of the last three years, shown below. Find the amount credited to ${L}’s capital account for goodwill.`,
        [table(['Year ended', 'Profit'], [[yearEnd(y - 2), rupees(p1)], [yearEnd(y - 1), rupees(p2)], [yearEnd(y), rupees(p3)]])],
      ),
      conventions: [KEEP_OLD_RATIO, NO_GOODWILL_AC, 'The profits need no adjustment.', WHOLE_RUPEES],
      hints: ['Average the three profits first.', 'Goodwill = average profit × number of years’ purchase; then take the retiring partner’s share.'],
      working: [
        { title: 'Average profit', text: `(${rupees(p1)} + ${rupees(p2)} + ${rupees(p3)}) / 3 = ${rupees(avg)}` },
        { title: 'Goodwill of the firm', text: `${rupees(avg)} × ${purchase} = ${rupees(goodwill)}` },
        { title: `${L}’s share`, text: `${rupees(goodwill)} × ${ro}/${s} = ${rupees(part)}` },
      ],
      explanation: `Goodwill is ${rupees(goodwill)}; ${L}’s ${ro}/${s} share of it, ${rupees(part)}, is credited to ${L}’s capital account and debited to the continuing partners.`,
      answer: part,
      errors: [
        err((3 * avg * purchase * ro) / s, 'Used the total of the three profits instead of their average.', 'Goodwill is based on one year’s average profit, multiplied by the years’ purchase.', true),
        err(goodwill, 'Gave the goodwill of the whole firm.', `${L} is credited with ${L}’s own share only.`),
        err((avg * ro) / s, 'Left out the years’ purchase.', `The average profit is multiplied by ${purchase} to value goodwill.`),
        err((p3 * purchase * ro) / s, 'Used only the last year’s profit.', 'The question values goodwill on the average of three years.'),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const profits = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    const purchase = /one and a half years’ purchase/.test(q.prompt.text) ? 1.5 : /two years’ purchase/.test(q.prompt.text) ? 2 : NaN;
    if (f === null || profits.length !== 3) return false;
    return near(q.answer, ((sumOf(profits) / 3) * purchase * (f.ratio[f.out] ?? 0)) / sumOf(f.ratio));
  },
};

export const hiddenGoodwillTemplate: Template<NumericQuestion> = {
  ...meta('A18.hidden-goodwill', 'c3', 'numeric', 'medium', NUM_MARKS.medium, 2),
  generate(rng) {
    const f = firm(rng, (r, out) => {
      const [a, b] = others(out);
      return r[a] !== r[b];
    });
    if (f === null) return null;
    const [a, b] = stayers(f);
    const [ra, rb, ro] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0, f.ratio[f.out] ?? 0];
    const s = ratioSum(f);
    const L = leaver(f);
    const due = amount(rng, 150000, 900000, 1000);
    const excess = amount(rng, 15000, 150000, lcm(1000 * (ra + rb), 1000 * ro));
    if (due === null || excess === null) return null;
    const paid = due + excess;
    const askFirm = rng.bool();
    const i = rng.bool() ? a : b;
    const P = f.partners[i] ?? '';
    const ri = f.ratio[i] ?? 0;
    const facts = factsTable([
      [`Balance of ${L}’s capital account after all adjustments`, rupees(due)],
      [`Paid to ${L} in full settlement`, rupees(paid)],
    ]);
    const intro = `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}. The capital account has been adjusted for reserves and revaluation but not for goodwill, which is not recorded.`;
    if (askFirm) {
      const whole = (excess * s) / ro;
      return numericBody({
        prompt: rich(`${intro} The partners agree a lump sum, shown below, in full settlement. Find the value of the goodwill of the whole firm implied by the payment.`, [facts]),
        conventions: [KEEP_OLD_RATIO, WHOLE_RUPEES],
        hints: ['The excess of the payment over the balance is the retiring partner’s share of goodwill.', `That share is ${ro}/${s} of the firm’s goodwill.`],
        working: [
          { title: `${L}’s share of goodwill`, text: `${rupees(paid)} − ${rupees(due)} = ${rupees(excess)}` },
          { title: 'Goodwill of the firm', text: `${rupees(excess)} × ${s}/${ro} = ${rupees(whole)}` },
        ],
        explanation: `The continuing partners pay ${rupees(excess)} more than the balance due, which is ${L}’s ${ro}/${s} share of goodwill; the whole goodwill is ${rupees(whole)}.`,
        answer: whole,
        errors: [
          err(excess, `Gave only ${L}’s share of goodwill.`, `The excess is ${L}’s ${ro}/${s} share; divide by that share for the whole firm.`, true),
          err((paid * s) / ro, 'Treated the whole payment as goodwill.', 'Most of the payment settles the capital balance; only the excess is for goodwill.'),
          err((excess * s) / (ra + rb), 'Grossed up by the continuing partners’ share.', `The excess is ${L}’s share, so divide by ${ro}/${s}.`),
        ],
      });
    }
    const debit = (excess * ri) / (ra + rb);
    const gr = reduced(ra, rb).join(':');
    return numericBody({
      prompt: rich(`${intro} The partners agree a lump sum, shown below, in full settlement. Find the amount debited to ${P}’s capital account for goodwill.`, [facts]),
      conventions: [KEEP_OLD_RATIO, NO_GOODWILL_AC, WHOLE_RUPEES],
      hints: ['The excess of the payment over the balance is hidden goodwill.', `The continuing partners bear it in their gaining ratio, here ${gr}.`],
      working: [
        { title: 'Hidden goodwill', text: `${rupees(paid)} − ${rupees(due)} = ${rupees(excess)}` },
        { title: `${P}’s part`, text: `${rupees(excess)} × ${ri}/${ra + rb} = ${rupees(debit)}` },
      ],
      explanation: `The ${rupees(excess)} paid over the balance due is ${L}’s share of goodwill; ${P} bears ${ri}/${ra + rb} of it, ${rupees(debit)}.`,
      answer: debit,
      errors: [
        err(excess, `Debited ${P} with the whole excess.`, 'Both continuing partners gain, so they share the excess in the gaining ratio.', true),
        err(excess / 2, 'Split the excess equally.', `The gaining ratio is ${gr}.`),
        err((paid * ri) / (ra + rb), 'Shared the whole payment in the gaining ratio.', 'Only the excess over the balance due is goodwill; the rest settles the capital balance.'),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const vals = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    const [due = NaN, paid = NaN] = vals;
    const excess = paid - due;
    const s = sumOf(f.ratio);
    const m = /debited to (\p{L}+)’s capital account/u.exec(q.prompt.text);
    if (!m) return near(q.answer * ((f.ratio[f.out] ?? 0) / s), excess);
    const [a, b] = others(f.out);
    const i = f.partners.indexOf(m[1] ?? '');
    return (i === a || i === b) && near(q.answer, (excess * (f.ratio[i] ?? 0)) / ((f.ratio[a] ?? 0) + (f.ratio[b] ?? 0)));
  },
};

// ---------------------------------------------------------------- c3: goodwill entries

export const entryGoodwillGainingTemplate: Template<EntryQuestion> = {
  ...meta('A18.entry-goodwill-gaining', 'c3', 'entry', 'medium', 3),
  generate(rng) {
    const pick = withNewRatio(rng);
    if (pick === null) return null;
    const { f, next, gainPair } = pick;
    const [a, b] = stayers(f);
    const [A, B, L] = [f.partners[a] ?? '', f.partners[b] ?? '', leaver(f)];
    const so = share(f, f.out);
    const [ra0, rb0] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    // Whole rupees for the answer and for every wrong entry (new-ratio, old-ratio and raised-goodwill splits).
    const grain = lcm(1000, gainPair[0].denominator, gainPair[1].denominator, so.denominator * (next[0] + next[1]), so.denominator * (ra0 + rb0), ratioSum(f));
    const goodwill = amount(rng, 60000, 1200000, grain);
    if (goodwill === null) return null;
    const credit = goodwill * so.toNumber();
    const [da, db] = [goodwill * gainPair[0].toNumber(), goodwill * gainPair[1].toNumber()];
    const [p, q] = next;
    const cr = line(capAc(L), 'cr', credit);
    const [ra, rb] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    return entryBody(rng, {
      prompt: rich(
        `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}, and ${A} and ${B} agree to share future profits in the ratio ${p}:${q}. Pass the journal entry for goodwill.`,
        [factsTable([['Goodwill of the firm', rupees(goodwill)]])],
      ),
      conventions: [NO_GOODWILL_AC, WHOLE],
      hints: ['Work out each continuing partner’s gain: new share − old share.', `${L} is credited with ${L}’s share of goodwill; the partners who gain are debited.`],
      working: [
        { title: 'Gains', text: `${A}: ${p}/${p + q} − ${ra}/${ratioSum(f)} = ${gainPair[0].toString()}; ${B}: ${q}/${p + q} − ${rb}/${ratioSum(f)} = ${gainPair[1].toString()}` },
        { title: 'Amounts', text: `${A} ${rupees(da)}, ${B} ${rupees(db)}; ${L} ${rupees(goodwill)} × ${so.toString()} = ${rupees(credit)}` },
      ],
      explanation: `${A} and ${B} pay for what each gains: ${rupees(da)} and ${rupees(db)}, together ${rupees(credit)}, which is credited to ${L} for ${L}’s ${so.toString()} share of goodwill.`,
      answer: [line(capAc(A), 'dr', da), line(capAc(B), 'dr', db), cr],
      narration: `Being ${L}’s share of goodwill adjusted through the capital accounts of the gaining partners.`,
      distractors: ['Goodwill A/c', 'Revaluation A/c'],
      errors: [
        err([line(capAc(A), 'dr', (credit * p) / (p + q)), line(capAc(B), 'dr', (credit * q) / (p + q)), cr], 'Debited the continuing partners in the new ratio.', 'They pay only for the share each gains, so the debit follows the gaining ratio.', true),
        err([line(capAc(A), 'dr', (credit * ra) / (ra + rb)), line(capAc(B), 'dr', (credit * rb) / (ra + rb)), cr], 'Debited the continuing partners in their old ratio.', 'A new ratio has been agreed, so the gains are not in the old ratio.'),
        err([line('Goodwill A/c', 'dr', goodwill), ...f.partners.map((n, i) => line(capAc(n), 'cr', (goodwill * (f.ratio[i] ?? 0)) / ratioSum(f)))], 'Raised a Goodwill Account in the books.', 'Goodwill is not to appear in the books, so it is adjusted through the capital accounts.'),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const next = agreedIn(q.prompt.text);
    const goodwill = factAmount(q, 'Goodwill of the firm');
    if (f === null || next === null || !(goodwill > 0)) return false;
    const [a, b] = others(f.out);
    const [ga, gb] = gainsOf(f.ratio, f.out, next);
    const credit = (goodwill * (f.ratio[f.out] ?? 0)) / sumOf(f.ratio);
    return (
      ga > 0 &&
      gb > 0 &&
      near(goodwill * (ga + gb), credit) &&
      entryOk(q, [
        line(capAc(f.partners[a] ?? ''), 'dr', Math.round(goodwill * ga)),
        line(capAc(f.partners[b] ?? ''), 'dr', Math.round(goodwill * gb)),
        line(capAc(f.partners[f.out] ?? ''), 'cr', Math.round(credit)),
      ]) &&
      isWhole(goodwill * ga)
    );
  },
};

export const entryGoodwillWriteOffTemplate: Template<EntryQuestion> = {
  ...meta('A18.entry-goodwill-written-off', 'c3', 'entry', 'easy', 2),
  generate(rng) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const [a, b] = stayers(f);
    const [ra, rb] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    const value = amount(rng, 30000, 300000, lcm(shareGrain(f), 1000 * (ra + rb)));
    if (value === null) return null;
    const L = leaver(f);
    const names = [...f.partners];
    const cr = line('Goodwill A/c', 'cr', value);
    return entryBody(rng, {
      prompt: rich(
        rng.pick([
          `${firmSentence(f)} The balance sheet on ${yearEnd(f.startYear)}, the day ${L} retires, shows goodwill of ${rupees(value)}. The partners decide to write it off. Pass the journal entry.`,
          `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}, when goodwill of ${rupees(value)} appears in the books. Journalise writing it off.`,
        ]),
      ),
      conventions: ['The goodwill in the books is written off before the retirement is recorded.', WHOLE],
      hints: ['When was this goodwill brought into the books: before or after the retirement?', 'Every partner who was there then bears a share.'],
      working: [{ title: 'Shares in the old ratio', text: names.map((n, i) => `${n} ${rupees((value * (f.ratio[i] ?? 0)) / ratioSum(f))}`).join('; ') }],
      explanation: `Goodwill already in the books belongs to the old firm, so all the partners, ${L} included, are debited in the old ratio ${ratioText(f.ratio)} and the Goodwill A/c is credited.`,
      answer: [...shareLines(names, f.ratio, value, 'dr'), cr],
      narration: 'Being the goodwill in the books written off among all the partners in the old ratio.',
      distractors: ['Revaluation A/c', 'Profit and Loss A/c'],
      errors: [
        err([...shareLines([f.partners[a] ?? '', f.partners[b] ?? ''], [ra, rb], value, 'dr'), cr], 'Wrote the goodwill off among the continuing partners only.', `The goodwill dates from before ${L} left, so ${L} bears a share in the old ratio.`, true),
        err([...shareLines(names, [1, 1, 1], value, 'dr'), cr], 'Wrote the goodwill off equally.', `The old ratio ${ratioText(f.ratio)} applies.`),
        err([line('Goodwill A/c', 'dr', value), ...shareLines(names, f.ratio, value, 'cr')], 'Reversed the debit and the credit.', 'Writing off an asset reduces the partners’ capitals, so their accounts are debited and the Goodwill A/c is credited.'),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const value = rupeesIn(q.prompt.text)[0];
    if (f === null || value === undefined) return false;
    const s = sumOf(f.ratio);
    return entryOk(q, [...f.partners.map((n, i) => line(capAc(n), 'dr', (value * (f.ratio[i] ?? 0)) / s)), line('Goodwill A/c', 'cr', value)]);
  },
};

export const entryGoodwillSacrificeTemplate: Template<EntryQuestion> = {
  ...meta('A18.entry-goodwill-with-sacrifice', 'c3', 'entry', 'complex', 4),
  generate(rng) {
    const pick = withNewRatio(rng, true);
    if (pick === null) return null;
    const { f, next, gainPair } = pick;
    const [a, b] = stayers(f);
    const [p, q] = next;
    const gainerIdx = gainPair[0].numerator > 0 ? 0 : 1;
    const [G, S] = gainerIdx === 0 ? [f.partners[a] ?? '', f.partners[b] ?? ''] : [f.partners[b] ?? '', f.partners[a] ?? ''];
    const gain = gainPair[gainerIdx] as Fraction;
    const sac = (gainPair[1 - gainerIdx] as Fraction).mul(new Fraction(-1, 1));
    const L = leaver(f);
    const so = share(f, f.out);
    const grain = lcm(1000, gain.denominator, sac.denominator, so.denominator * (p + q));
    const goodwill = amount(rng, 60000, 1200000, grain);
    if (goodwill === null) return null;
    const [dG, cL, cS] = [goodwill * gain.toNumber(), goodwill * so.toNumber(), goodwill * sac.toNumber()];
    const [A, B] = [f.partners[a] ?? '', f.partners[b] ?? ''];
    return entryBody(rng, {
      prompt: rich(
        `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}, and ${A} and ${B} agree to share future profits in the ratio ${p}:${q}. Pass a single journal entry for goodwill.`,
        [factsTable([['Goodwill of the firm', rupees(goodwill)]])],
      ),
      conventions: [NO_GOODWILL_AC, WHOLE],
      hints: ['Work out new share − old share for both continuing partners; one result is negative.', 'A partner whose share falls has sacrificed and is credited, like the partner who leaves.'],
      working: [
        { title: `${G}’s gain`, text: `${gain.toString()} × ${rupees(goodwill)} = ${rupees(dG)}` },
        { title: `${S}’s sacrifice`, text: `${sac.toString()} × ${rupees(goodwill)} = ${rupees(cS)}` },
        { title: `${L}’s share`, text: `${so.toString()} × ${rupees(goodwill)} = ${rupees(cL)}` },
      ],
      explanation: `${G} gains ${gain.toString()} of the firm and pays ${rupees(dG)}. That pays ${L} for ${L}’s ${so.toString()} share (${rupees(cL)}) and ${S} for the ${sac.toString()} share given up (${rupees(cS)}).`,
      answer: [line(capAc(G), 'dr', dG), line(capAc(L), 'cr', cL), line(capAc(S), 'cr', cS)],
      narration: `Being goodwill adjusted: ${G} pays for the share gained from ${L} and ${S}.`,
      distractors: ['Goodwill A/c', 'Revaluation A/c'],
      errors: [
        err([line(capAc(G), 'dr', cL), line(capAc(L), 'cr', cL)], `Credited only ${L}.`, `${S}’s share also falls, by ${sac.toString()}, so ${S} is compensated too.`, true),
        err([line(capAc(A), 'dr', (cL * p) / (p + q)), line(capAc(B), 'dr', (cL * q) / (p + q)), line(capAc(L), 'cr', cL)], 'Debited both continuing partners in the new ratio.', `${S} gives up share, so ${S} is credited, not debited.`),
        err([line(capAc(G), 'dr', dG), line(capAc(L), 'cr', dG)], `Credited the whole debit to ${L}.`, `Part of what ${G} pays is for the share ${S} gives up.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const next = agreedIn(q.prompt.text);
    const goodwill = factAmount(q, 'Goodwill of the firm');
    if (f === null || next === null || !(goodwill > 0)) return false;
    const [a, b] = others(f.out);
    const [ga, gb] = gainsOf(f.ratio, f.out, next);
    if (!(ga * gb < 0)) return false;
    const credit = (goodwill * (f.ratio[f.out] ?? 0)) / sumOf(f.ratio);
    const [gi, si, g, sc] = ga > 0 ? [a, b, ga, -gb] : [b, a, gb, -ga];
    const expected = [
      line(capAc(f.partners[gi] ?? ''), 'dr', Math.round(goodwill * g)),
      line(capAc(f.partners[f.out] ?? ''), 'cr', Math.round(credit)),
      line(capAc(f.partners[si] ?? ''), 'cr', Math.round(goodwill * sc)),
    ];
    return isWhole(goodwill * g) && isWhole(goodwill * sc) && entryOk(q, expected);
  },
};

// ---------------------------------------------------------------- c3: true/false on goodwill

const goodwillItems: ((f: Firm, rng: Rng) => TfItem | null)[] = [
  (f) =>
    tfItem(
      `When ${leaver(f)} retires from ${f.name}, goodwill already shown in the balance sheet is written off among the continuing partners only.`,
      false,
      'Goodwill already in the books belongs to the old firm, so it is written off among all the partners, the retiring one included, in the old ratio.',
      'Thought the goodwill in the books belongs to the partners who stay.',
      'Goodwill already recorded dates from when the retiring partner was a partner, so that partner bears a share of the write-off.',
    ),
  (f) =>
    tfItem(
      `When ${leaver(f)} retires from ${f.name}, ${leaver(f)}’s share of goodwill is debited to the continuing partners in their gaining ratio.`,
      true,
      'The continuing partners take over the retiring partner’s share, so they pay for it in the ratio of what each gains.',
      'Expected the goodwill to be debited in the new ratio.',
      'Each continuing partner pays only for the share taken over, which is measured by the gaining ratio.',
    ),
  (f) =>
    tfItem(
      `When ${leaver(f)} retires from ${f.name} and one continuing partner’s share falls under the new ratio, that partner is credited with goodwill for the share given up.`,
      true,
      'A continuing partner whose share falls has sacrificed, so that partner is compensated like the retiring partner, by the partner who gains.',
      'Expected only the retiring partner to be credited with goodwill.',
      'Goodwill is paid by the partners who gain share to every partner who gives up share.',
    ),
  (f, rng) => {
    const [a, b] = stayers(f);
    const [ra, rb, ro] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0, f.ratio[f.out] ?? 0];
    const s = ratioSum(f);
    const goodwill = amount(rng, 60000, 600000, lcm(1000, s * (ra + rb)));
    // When the outgoing partner holds half the firm (ro = ra + rb) the right debit equals the slip's figure.
    if (goodwill === null || ra === rb || ro === ra + rb) return null;
    const A = f.partners[a] ?? '';
    const L = leaver(f);
    const right = (((goodwill * ro) / s) * ra) / (ra + rb);
    const wrong = (goodwill * ra) / s;
    const truth = rng.bool();
    const claim = truth ? right : wrong;
    return tfItem(
      `${firmSentence(f)} ${L} retires, the goodwill of the firm is valued at ${rupees(goodwill)}, and the other two keep their old ratio between themselves. ${A}’s capital account is debited with ${rupees(claim)} for goodwill.`,
      truth,
      `${L}’s share of goodwill is ${rupees((goodwill * ro) / s)}; ${A} pays ${ra}/${ra + rb} of it, ${rupees(right)}.`,
      truth ? `Expected ${A} to be debited with ${A}’s own share of the whole goodwill.` : `Debited ${A} with ${A}’s own share of the whole goodwill.`,
      'The continuing partner pays only for the part of the outgoing share taken over.',
    );
  },
];

function judgeGoodwill(text: string): boolean | undefined {
  if (/already shown in the balance sheet is written off among the continuing partners only/.test(text)) return false;
  if (/is debited to the continuing partners in their gaining ratio/.test(text)) return true;
  if (/is credited with goodwill for the share given up/.test(text)) return true;
  const f = outgoingFrom(text);
  const amts = rupeesIn(text);
  const who = /(\p{L}+)’s capital account is debited with/u.exec(text)?.[1];
  if (f === null || amts.length !== 2 || who === undefined) return undefined;
  const [goodwill = 0, claim = 0] = amts;
  const [a, b] = others(f.out);
  const i = f.partners.indexOf(who);
  const s = sumOf(f.ratio);
  const gain = (f.ratio[i] ?? 0) / ((f.ratio[a] ?? 0) + (f.ratio[b] ?? 0)) - (f.ratio[i] ?? 0) / s;
  return near(goodwill * gain, claim);
}

export const tfGoodwillTemplate = tfTemplate({
  id: 'A18.tf-goodwill',
  conceptId: 'c3',
  difficulty: 'medium',
  items: goodwillItems,
  hints: ['Who gains share, and who gives it up?', 'Goodwill already in the books belongs to the old firm.'],
  judge: judgeGoodwill,
  version: 2,
});

// ---------------------------------------------------------------- c4: reserves and accumulated profits

export const reserveShareTemplate: Template<NumericQuestion> = {
  ...meta('A18.reserve-share', 'c4', 'numeric', 'easy', NUM_MARKS.easy, 2),
  generate(rng) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const grain = shareGrain(f);
    const reserve = amount(rng, 30000, 360000, grain);
    const pl = amount(rng, 6000, 120000, grain);
    if (reserve === null || pl === null) return null;
    const debit = rng.bool(0.4);
    const L = leaver(f);
    const so = share(f, f.out);
    const net = reserve + (debit ? -pl : pl);
    // The question asks for the net amount credited and states no sign rule, so the net is always a credit.
    if (net <= 0) return null;
    const part = net * so.toNumber();
    const plCell = `${rupees(pl)} (${debit ? 'debit' : 'credit'} balance)`;
    return numericBody({
      prompt: rich(
        `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}, when the balance sheet shows the balances below. Find the net amount credited to ${L}’s capital account for these balances.`,
        [factsTable([['General Reserve', rupees(reserve)], ['Profit and Loss Account', plCell]])],
      ),
      conventions: ['The balances are distributed and written off on the retirement.', WHOLE_RUPEES],
      hints: [`A ${debit ? 'debit balance of the Profit and Loss Account is an accumulated loss' : 'credit balance of the Profit and Loss Account is an undistributed profit'}.`, 'All the partners share these balances in the old ratio.'],
      working: [
        { title: 'Net balance to share', text: `${rupees(reserve)} ${debit ? '−' : '+'} ${rupees(pl)} = ${rupees(net)}` },
        { title: `${L}’s share`, text: `${rupees(net)} × ${so.toString()} = ${rupees(part)}` },
      ],
      explanation: `The reserve ${debit ? 'less the accumulated loss' : 'and the undistributed profit'} belong to all the partners in the old ratio; ${L}’s ${so.toString()} share is ${rupees(part)}.`,
      answer: part,
      errors: debit
        ? [
            err((reserve + pl) * so.toNumber(), 'Added the debit balance of the Profit and Loss Account as if it were a profit.', 'A debit balance is an accumulated loss; it reduces what the partners are credited with.', true),
            err(reserve * so.toNumber(), 'Left out the debit balance of the Profit and Loss Account.', 'The accumulated loss is written off among all the partners as well.'),
            err(net / 3, 'Shared the balances equally.', `The old ratio ${ratioText(f.ratio)} applies.`),
            err(net, `Took the whole balance to ${L}’s account.`, `${L} takes only ${so.toString()}.`),
          ]
        : [
            err(reserve * so.toNumber(), 'Left out the credit balance of the Profit and Loss Account.', 'Undistributed profit belongs to all the partners, just like the reserve.', true),
            err((reserve - pl) * so.toNumber(), 'Treated the credit balance of the Profit and Loss Account as a loss.', 'A credit balance is an undistributed profit; it adds to what the partners are credited with.'),
            err(net / 3, 'Shared the balances equally.', `The old ratio ${ratioText(f.ratio)} applies.`),
            err(net, `Took the whole balance to ${L}’s account.`, `${L} takes only ${so.toString()}.`),
          ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const reserve = factAmount(q, 'General Reserve');
    const plCell = fact(q, 'Profit and Loss Account') ?? '';
    if (f === null || !(reserve > 0)) return false;
    const pl = readAmount(plCell) * (/debit balance/.test(plCell) ? -1 : /credit balance/.test(plCell) ? 1 : NaN);
    return near(q.answer, ((reserve + pl) * (f.ratio[f.out] ?? 0)) / sumOf(f.ratio));
  },
};

export const reserveSpecialTemplate: Template<NumericQuestion> = {
  ...meta('A18.reserve-share-special', 'c4', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    if (f === null) return null;
    const grain = shareGrain(f);
    const general = amount(rng, 30000, 240000, grain);
    const wcr = amount(rng, 30000, 120000, grain);
    const ifr = amount(rng, 20000, 90000, grain);
    if (general === null || wcr === null || ifr === null) return null;
    const claim = amount(rng, grain, wcr - grain, grain);
    const fall = amount(rng, grain, ifr - grain, grain);
    if (claim === null || fall === null) return null;
    const book = amount(rng, Math.max(ifr * 2, 100000), 600000, 10000);
    if (book === null) return null;
    const L = leaver(f);
    const so = share(f, f.out);
    const free = general + (wcr - claim) + (ifr - fall);
    const part = free * so.toNumber();
    return numericBody({
      prompt: rich(
        `${firmSentence(f)} ${L} retires on ${yearEnd(f.startYear)}. The balance sheet and the facts known on that day are given below. Find ${L}’s share of the reserves to be credited to ${L}’s capital account.`,
        [
          factsTable([
            ['General Reserve', rupees(general)],
            ['Workmen Compensation Reserve', rupees(wcr)],
            ['Claim for workmen compensation', rupees(claim)],
            ['Investment Fluctuation Reserve', rupees(ifr)],
            ['Investments at book value', rupees(book)],
            ['Market value of the investments', rupees(book - fall)],
          ]),
        ],
      ),
      conventions: ['The investments are brought down to market value. The claim is kept in the books as a liability.', WHOLE_RUPEES],
      hints: ['Meet the claim out of the Workmen Compensation Reserve and the fall in investments out of the Investment Fluctuation Reserve.', 'Only what is left of each reserve is shared, in the old ratio.'],
      working: [
        { title: 'Workmen Compensation Reserve left', text: `${rupees(wcr)} − ${rupees(claim)} = ${rupees(wcr - claim)}` },
        { title: 'Investment Fluctuation Reserve left', text: `${rupees(ifr)} − ${rupees(fall)} = ${rupees(ifr - fall)}` },
        { title: 'Free reserves', text: `${rupees(general)} + ${rupees(wcr - claim)} + ${rupees(ifr - fall)} = ${rupees(free)}` },
        { title: `${L}’s share`, text: `${rupees(free)} × ${so.toString()} = ${rupees(part)}` },
      ],
      explanation: `The claim and the fall in investments are met from the reserves set aside for them. The free reserves of ${rupees(free)} are shared in the old ratio, so ${L} is credited with ${rupees(part)}.`,
      answer: part,
      errors: [
        err((general + wcr + ifr) * so.toNumber(), 'Shared the whole of both special reserves.', 'The claim and the fall in the value of investments are met first; only the balance of each reserve is free to share.', true),
        err((general + wcr + ifr - fall) * so.toNumber(), 'Ignored the claim for workmen compensation.', 'The claim is a liability met out of the Workmen Compensation Reserve.'),
        err((general + wcr - claim + ifr) * so.toNumber(), 'Ignored the fall in the value of investments.', 'The fall is met out of the Investment Fluctuation Reserve before it is shared.'),
        err(free, `Took all the free reserves to ${L}’s account.`, `${L} takes only ${so.toString()}.`),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    if (f === null) return false;
    const v = (label: string) => factAmount(q, label);
    const free =
      v('General Reserve') +
      v('Workmen Compensation Reserve') -
      v('Claim for workmen compensation') +
      v('Investment Fluctuation Reserve') -
      (v('Investments at book value') - v('Market value of the investments'));
    return near(q.answer, (free * (f.ratio[f.out] ?? 0)) / sumOf(f.ratio));
  },
};

export const entryReservesTemplate: Template<EntryQuestion> = {
  ...meta('A18.entry-reserves', 'c4', 'entry', 'easy', 2),
  generate(rng) {
    const f = firm(rng, (r, out) => (r[out] ?? 0) * 3 !== sumOf(r));
    if (f === null) return null;
    const [a, b] = stayers(f);
    const [ra, rb] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    const grain = lcm(shareGrain(f), 1000 * (ra + rb));
    const reserve = amount(rng, 30000, 300000, grain);
    const withPl = rng.bool();
    const pl = withPl ? amount(rng, grain, 90000, grain) : 0;
    if (reserve === null || pl === null) return null;
    const L = leaver(f);
    const names = [...f.partners];
    const total = reserve + pl;
    const debits = [line('General Reserve A/c', 'dr', reserve), ...(pl > 0 ? [line('Profit and Loss A/c', 'dr', pl)] : [])];
    const balances = pl > 0 ? `a General Reserve of ${rupees(reserve)} and a credit balance of ${rupees(pl)} in the Profit and Loss Account` : `a General Reserve of ${rupees(reserve)}`;
    return entryBody(rng, {
      prompt: rich(`${firmSentence(f)} On ${yearEnd(f.startYear)}, when ${L} retires, the balance sheet shows ${balances}. Pass the journal entry to distribute ${pl > 0 ? 'them' : 'it'}.`),
      conventions: [WHOLE, FY_END],
      hints: ['A reserve and an undistributed profit belong to the partners who were there when they were built up.', 'Credit the capital accounts in the old ratio.'],
      working: [{ title: 'Shares in the old ratio', text: names.map((n, i) => `${n} ${rupees((total * (f.ratio[i] ?? 0)) / ratioSum(f))}`).join('; ') }],
      explanation: `${pl > 0 ? 'The reserve and the undistributed profit' : 'The reserve'} of ${rupees(total)} ${pl > 0 ? 'are' : 'is'} credited to all three partners, ${L} included, in the old ratio ${ratioText(f.ratio)}.`,
      answer: [...debits, ...shareLines(names, f.ratio, total, 'cr')],
      narration: 'Being the accumulated profits distributed among all the partners in the old ratio.',
      distractors: ['Revaluation A/c', ...(pl > 0 ? [] : ['Profit and Loss A/c'])],
      errors: [
        err([...debits, ...shareLines([f.partners[a] ?? '', f.partners[b] ?? ''], [ra, rb], total, 'cr')], `Left ${L} out.`, `${L} was a partner while the profits were set aside, so ${L} shares them in the old ratio.`, true),
        err([...debits, ...shareLines(names, [1, 1, 1], total, 'cr')], 'Shared the balances equally.', `The old ratio ${ratioText(f.ratio)} applies.`),
        err([...debits.map((l) => ({ ...l, side: 'cr' as const })), ...shareLines(names, f.ratio, total, 'dr')], 'Reversed the debit and the credit.', 'Distributing a reserve adds to the partners’ capitals, so the capital accounts are credited.'),
      ],
    });
  },
  verify(q) {
    const f = outgoingFrom(q.prompt.text);
    const amts = rupeesIn(q.prompt.text);
    if (f === null || amts.length < 1) return false;
    const [reserve = 0, pl = 0] = amts;
    const s = sumOf(f.ratio);
    return entryOk(q, [
      line('General Reserve A/c', 'dr', reserve),
      ...(pl > 0 ? [line('Profit and Loss A/c', 'dr', pl)] : []),
      ...f.partners.map((n, i) => line(capAc(n), 'cr', ((reserve + pl) * (f.ratio[i] ?? 0)) / s)),
    ]);
  },
};

// ---------------------------------------------------------------- export

export const reconstitutionTemplates: Template[] = [
  gainingNoAgreementTemplate,
  gainingAgreedTemplate,
  newRatioTakenOverTemplate,
  mcqWhichRatioTemplate,
  tfRatiosTemplate,
  revaluationResultTemplate,
  revaluationShareTemplate,
  entryRevaluationTransferTemplate,
  tfRevaluationTemplate,
  goodwillAdjustmentTemplate,
  goodwillValuedShareTemplate,
  hiddenGoodwillTemplate,
  entryGoodwillGainingTemplate,
  entryGoodwillWriteOffTemplate,
  entryGoodwillSacrificeTemplate,
  tfGoodwillTemplate,
  reserveShareTemplate,
  reserveSpecialTemplate,
  entryReservesTemplate,
];
