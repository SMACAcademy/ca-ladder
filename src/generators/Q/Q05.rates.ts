/**
 * Q05 templates on effective and nominal rates (c4), the gap between compound and simple interest
 * (c5) and comparing loans that quote the same rate under different conventions (c7). Each verify
 * compounds ₹100 (or the principal) period by period, or works back from the answer to the data.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { compoundInterest, effectiveRate, simpleInterest, type Compounding } from '@/engine/finance/interest';
import { formatPercent, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  FREQUENCY,
  LENDERS,
  NEAREST_RUPEE,
  NO_WITHDRAWAL,
  PERCENT,
  PERIOD,
  RATE_2DP,
  RUPEES,
  TRADERS,
  answerText,
  capital,
  compounded,
  effectiveBy100,
  err,
  frequencyIn,
  growBySteps,
  mcqMeta,
  minimumGap,
  near,
  numericMcq,
  person,
  principalFor,
  range,
  readNumber,
  roundSafe,
  rowNumbers,
  rupees,
  rupeesIn,
  shows,
  textMcq,
  twoLenders,
  twoPeople,
  yearRate,
  years,
  withRetries,
  type McqBody,
} from './Q05.shared';

const pct2 = (x: number) => `${roundTo(x, 2).toFixed(2)}%`;
/** 'a regional rural bank' becomes 'the regional rural bank', for later mentions. */
const theOf = (lender: string) => lender.replace(/^an? /, 'the ');

// ---------------------------------------------------------------- c4: effective rate

function effectiveTemplate(name: string, m: 2 | 4, rates: number[]): Template<McqQuestion> {
  const other: Compounding = m === 2 ? 4 : 2;
  return {
    ...mcqMeta(name, 'c4', 'easy', 2),
    generate: withRetries((rng): McqBody | null => {
      const who = person(rng);
      const r = rng.pick(rates);
      const eff = roundSafe(effectiveRate(r, m), 2);
      if (eff === null) return null;
      const text = rng.pick([
        `${capital(rng.pick(LENDERS))} offers ${who} a deposit at the rate below, interest compounded ${FREQUENCY[m]}. What is the effective rate of interest a year?`,
        `A loan offered to ${rng.pick(TRADERS)} quotes the rate below, interest compounded ${FREQUENCY[m]}. What yearly rate, compounded once a year, would cost the same?`,
        `${who} compares deposits by their effective rates. Find the effective yearly rate of the deposit below, interest compounded ${FREQUENCY[m]}.`,
      ]);
      const perPeriod = r / m;
      return numericMcq(rng, {
        prompt: rich(text, [table(['Quoted (nominal) rate', 'Compounding'], [[yearRate(r), capital(FREQUENCY[m])]])]),
        conventions: [compounded(m), RATE_2DP],
        hints: [`Rate per ${PERIOD[m]} = ${formatPercent(r)} ÷ ${m}.`, `Grow ₹ 100 for ${m} ${PERIOD[m]}s; the interest earned is the effective rate.`],
        working: [
          { title: `Rate per ${PERIOD[m]}`, text: `${formatPercent(r)} ÷ ${m} = ${formatPercent(perPeriod, 4)}` },
          { title: 'Effective rate', text: `(1 + ${roundTo(perPeriod / 100, 6)})^${m} − 1 = ${roundTo(effectiveRate(r, m), 6)}%, which is ${pct2(eff)} to two decimal places` },
        ],
        explanation: `₹ 100 grows to ₹ ${roundTo(100 + effectiveRate(r, m), 4)} in a year, so the effective rate is ${pct2(eff)}.`,
        answer: eff,
        errors: [
          err(r, 'Took the nominal rate as the effective rate.', `Because interest is added ${m} times a year, interest earns interest within the year, so the effective rate is higher than ${formatPercent(r)}.`, true),
          err(perPeriod, `Gave the rate for one ${PERIOD[m]}.`, `That is the rate per conversion period; the effective rate covers a whole year.`),
          err(effectiveRate(r * m, m), `Did not divide the rate by ${m}.`, `Each ${PERIOD[m]} earns ${formatPercent(r)} ÷ ${m}, not ${formatPercent(r)}.`),
          err(effectiveRate(r, other), `Compounded ${FREQUENCY[other]} instead of ${FREQUENCY[m]}.`, `The interest is compounded ${FREQUENCY[m]}.`),
          err(
            m * ((1 + r / 100) ** (1 / m) - 1) * 100,
            `Worked the conversion backwards, as if ${formatPercent(r)} were the effective rate.`,
            `${formatPercent(r)} is the quoted (nominal) rate; the effective rate is found by compounding it, not by taking a root.`,
          ),
        ],
        format: PERCENT,
      });
    }),
    verify(q) {
      const r = rowNumbers(q)[0];
      if (r === undefined) return false;
      return shows(q, effectiveBy100(r, m));
    },
  };
}

export const effectiveHalfYearlyTemplate = effectiveTemplate('effective-rate-halfyearly', 2, range(4, 16, 0.5));
export const effectiveQuarterlyTemplate = effectiveTemplate('effective-rate-quarterly', 4, [4, 5, 6, 7, 8, 9, 10, 11, 12]);

// ---------------------------------------------------------------- c4: compare two offers

interface Offer {
  r: number;
  m: Compounding;
}

/**
 * Pairs of a higher quoted rate compounded less often (annually or half-yearly) and a lower quoted
 * rate compounded more often (quarterly or monthly), at least 0.02 apart in effective rate. In the
 * misleading pairs the lower quoted rate wins; in the plain pairs the higher quoted rate still wins,
 * so "the one that compounds more often" is not always the answer.
 */
function offerPairs(steps: number[], frequentWins: boolean): { high: Offer; low: Offer }[] {
  return range(6, 12, 0.25).flatMap((lowRate) =>
    steps.flatMap((step) =>
      ([1, 2] as Compounding[]).flatMap((mHigh) =>
        ([4, 12] as Compounding[]).flatMap((mLow) => {
          const high = { r: roundTo(lowRate + step, 2), m: mHigh };
          const low = { r: lowRate, m: mLow };
          const eHigh = roundTo(effectiveRate(high.r, high.m), 2);
          const eLow = roundTo(effectiveRate(low.r, low.m), 2);
          return (frequentWins ? eLow - eHigh : eHigh - eLow) >= 0.02 ? [{ high, low }] : [];
        }),
      ),
    ),
  );
}
const MISLEADING = offerPairs([0.25, 0.5], true);
const PLAIN = offerPairs([0.5, 0.75, 1], false);

const OFFER_RE = /Deposit ([XY]) pays ([\d.]+)% a year compounded (annually|half-yearly|quarterly|monthly)/g;

export const compareOffersTemplate: Template<McqQuestion> = {
  ...mcqMeta('effective-compare-two-offers', 'c4', 'medium', 4),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const misleading = rng.bool(0.6);
    const { high, low } = rng.pick(misleading ? MISLEADING : PLAIN);
    const [highLabel, lowLabel] = rng.shuffle(['X', 'Y']) as [string, string];
    const eHigh = effectiveRate(high.r, high.m);
    const eLow = effectiveRate(low.r, low.m);
    const [winLabel, loseLabel, eWin, eLose] = misleading ? [lowLabel, highLabel, eLow, eHigh] : [highLabel, lowLabel, eHigh, eLow];
    const opt = (label: string, rate: number) => `Deposit ${label}, ${pct2(rate)}`;
    const lines = rng.shuffle([
      `Deposit ${highLabel} pays ${formatPercent(high.r)} a year compounded ${FREQUENCY[high.m]}`,
      `Deposit ${lowLabel} pays ${formatPercent(low.r)} a year compounded ${FREQUENCY[low.m]}`,
    ]);
    const key = misleading
      ? err(opt(highLabel, eHigh), 'Compared the quoted rates instead of the effective rates.', `Deposit ${lowLabel} compounds more often, so its effective rate overtakes the higher quoted rate.`, true)
      : err(
          opt(lowLabel, eLow),
          'Assumed the deposit that compounds more often always gives more.',
          `Compounded ${FREQUENCY[low.m]}, ${formatPercent(low.r)} rises only to ${pct2(eLow)}, still below Deposit ${highLabel}’s ${pct2(eHigh)}.`,
          true,
        );
    // One more option for each deposit, so each label appears twice; the pair is chosen so the
    // correct rate is sometimes the highest of the four and sometimes not. Each extra keeps the
    // minimum gap from the correct answer and from the other option of its own deposit (the key
    // option, for the loser), and no rate is shown twice across the two deposits.
    const keyRate = misleading ? eHigh : eLow;
    const gap = minimumGap(eWin, 2);
    const tooClose = (a: number, b: number) => Math.abs(roundTo(a, 2) - roundTo(b, 2)) < gap - 1e-9;
    // Every wrong option, the key included, keeps the minimum gap from the correct answer.
    if (tooClose(keyRate, eWin)) return null;
    const winExtras = (
      misleading
        ? [
            err(low.r, 'Picked the right deposit but gave its quoted rate as the effective rate.', `Compounding ${FREQUENCY[low.m]} makes the effective rate higher than the quoted ${formatPercent(low.r)}.`),
            err(effectiveRate(low.r, 2), 'Picked the right deposit but compounded it half-yearly.', `Deposit ${lowLabel} compounds ${FREQUENCY[low.m]}.`),
            ...(low.m === 4 ? [err(effectiveRate(low.r, 12), 'Picked the right deposit but compounded it monthly.', `Deposit ${lowLabel} compounds quarterly.`)] : []),
          ]
        : [
            high.m === 2
              ? err(high.r, 'Picked the right deposit but gave its quoted rate as the effective rate.', `Compounding half-yearly makes the effective rate higher than the quoted ${formatPercent(high.r)}.`)
              : err(effectiveRate(high.r, 2), 'Picked the right deposit but compounded it half-yearly.', `Deposit ${highLabel} compounds annually, so its effective rate is its quoted rate.`),
            err(effectiveRate(high.r, low.m), `Picked the right deposit but gave it the ${FREQUENCY[low.m]} compounding of Deposit ${lowLabel}.`, `Deposit ${highLabel} compounds ${FREQUENCY[high.m]}.`),
          ]
    ).filter((e) => !tooClose(e.value, eWin));
    const loseExtras = (
      misleading
        ? [
            err(effectiveRate(high.r, low.m), `Gave Deposit ${highLabel} the ${FREQUENCY[low.m]} compounding of Deposit ${lowLabel}.`, `Deposit ${highLabel} compounds ${FREQUENCY[high.m]}; its effective rate is ${pct2(eHigh)}.`),
            high.m === 2
              ? err(high.r, 'Compared the quoted rates and gave a quoted rate as the answer.', 'Deposits with different compounding are compared by their effective rates.')
              : err(effectiveRate(high.r, 2), `Compared the deposits but compounded Deposit ${highLabel} half-yearly.`, `Deposit ${highLabel} compounds annually, so its effective rate is its quoted rate.`),
            ...(high.m === 1
              ? [err(low.r, `Mixed up the two quoted rates, giving Deposit ${highLabel} the ${formatPercent(low.r)} of Deposit ${lowLabel}.`, `Deposit ${highLabel} pays ${formatPercent(high.r)} compounded annually.`)]
              : []),
          ]
        : [
            err(low.r, `Picked Deposit ${lowLabel} because it compounds more often, and gave its quoted rate.`, `Compounded ${FREQUENCY[low.m]}, ${formatPercent(low.r)} is an effective ${pct2(eLow)}, still below Deposit ${highLabel}’s ${pct2(eHigh)}.`),
            err(high.r, `Mixed up the two quoted rates, giving Deposit ${lowLabel} the ${formatPercent(high.r)} of Deposit ${highLabel}.`, `Deposit ${lowLabel} pays ${formatPercent(low.r)} compounded ${FREQUENCY[low.m]}.`),
            ...(low.m === 4 ? [err(effectiveRate(low.r, 12), `Compounded Deposit ${lowLabel} monthly instead of quarterly.`, `Deposit ${lowLabel} compounds quarterly; its effective rate is ${pct2(eLow)}.`)] : []),
          ]
    ).filter((e) => !tooClose(e.value, keyRate) && !tooClose(e.value, eWin));
    const distinctRates = (w: number, l: number) => new Set([eWin, keyRate, w, l].map((x) => roundTo(x, 2))).size === 4;
    const pairs = winExtras.flatMap((w) => loseExtras.map((l) => [w, l] as const)).filter(([w, l]) => distinctRates(w.value, l.value));
    if (pairs.length === 0) return null;
    const below = (x: number) => roundTo(x, 2) < roundTo(eWin, 2);
    const rankOf = ([w, l]: readonly [{ value: number }, { value: number }]) => Number(below(keyRate)) + Number(below(w.value)) + Number(below(l.value));
    const rank = rng.pick([...new Set(pairs.map(rankOf))]);
    const [winSlip, loseSlip] = rng.pick(pairs.filter((pair) => rankOf(pair) === rank));
    const winPick = { ...winSlip, value: opt(winLabel, winSlip.value) };
    const losePick = { ...loseSlip, value: opt(loseLabel, loseSlip.value) };
    const text = rng.pick([
      `${who} has two deposit offers for one year. ${lines[0]}. ${lines[1]}. Which deposit gives more, and what is its effective rate a year?`,
      `For a one-year deposit, ${lines[0]}, while ${lines[1]}. Which should ${who} choose to earn more, and at what effective yearly rate?`,
    ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [RATE_2DP, NO_WITHDRAWAL],
      hints: ['Quoted rates with different compounding cannot be compared directly.', 'Find each effective rate by growing ₹ 100 for one year.'],
      working: [
        { title: `Deposit ${highLabel}`, text: `Effective rate = (1 + ${roundTo(high.r / high.m / 100, 6)})^${high.m} − 1 = ${pct2(eHigh)}` },
        { title: `Deposit ${lowLabel}`, text: `Effective rate = (1 + ${roundTo(low.r / low.m / 100, 6)})^${low.m} − 1 = ${pct2(eLow)}` },
        {
          title: 'Compare',
          text: misleading
            ? `${pct2(eWin)} is more than ${pct2(eLose)}, so Deposit ${winLabel} gives more although its quoted rate is lower.`
            : `${pct2(eWin)} is more than ${pct2(eLose)}, so Deposit ${winLabel} gives more: compounding ${FREQUENCY[low.m]} does not make up the gap between the quoted rates.`,
        },
      ],
      explanation: misleading
        ? `More frequent compounding lifts Deposit ${lowLabel} to ${pct2(eLow)} a year, above Deposit ${highLabel}’s ${pct2(eHigh)}.`
        : `Even compounded ${FREQUENCY[low.m]}, Deposit ${lowLabel} reaches only ${pct2(eLow)} a year, below Deposit ${highLabel}’s ${pct2(eHigh)}.`,
      correct: opt(winLabel, eWin),
      errors: [key, winPick, losePick],
    });
  }),
  verify(q) {
    const offers = [...q.prompt.text.matchAll(OFFER_RE)].map((m) => {
      const freq = { annually: 1, 'half-yearly': 2, quarterly: 4, monthly: 12 }[m[3] as 'annually'] as number;
      return { label: m[1] ?? '', eff: effectiveBy100(Number(m[2]), freq) };
    });
    if (offers.length !== 2) return false;
    const best = offers.reduce((x, y) => (y.eff > x.eff ? y : x));
    return answerText(q) === `Deposit ${best.label}, ${pct2(best.eff)}`;
  },
};

// ---------------------------------------------------------------- c4: nominal rate from an effective rate

export const nominalFromEffectiveTemplate: Template<McqQuestion> = {
  ...mcqMeta('nominal-from-effective', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.pick<2 | 4>([2, 2, 4]);
    const r = rng.pick(m === 2 ? [6, 7, 8, 9, 10, 11, 12, 14] : [4, 6, 8, 10, 12]);
    const effExact = effectiveRate(r, m);
    const eff = roundTo(effExact, 4);
    // The nominal rate worked back from the four-decimal effective rate must round to r.
    const back = m * ((1 + eff / 100) ** (1 / m) - 1) * 100;
    if (roundSafe(back, 2) !== r) return null;
    const effText = formatPercent(eff, 4);
    const text = rng.pick([
      `${who} wants a deposit with an effective rate of ${effText} a year. What nominal yearly rate, compounded ${FREQUENCY[m]}, gives this?`,
      `${capital(rng.pick(LENDERS))} advertises an effective yearly rate of ${effText} on a deposit whose interest is compounded ${FREQUENCY[m]}. What nominal rate a year does it quote?`,
    ]);
    const perPeriod = r / m;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [compounded(m), RATE_2DP],
      hints: [`(1 + i)^${m} = 1 + ${effText}, where i is the rate per ${PERIOD[m]}.`, `Nominal rate = i × ${m}.`],
      working: [
        { title: `Rate per ${PERIOD[m]}`, text: `(1 + ${roundTo(eff / 100, 6)})^(1/${m}) − 1 = ${roundTo(back / m / 100, 6)}, about ${formatPercent(perPeriod, 4)}` },
        { title: 'Nominal rate', text: `${formatPercent(perPeriod, 4)} × ${m} = ${pct2(r)}` },
      ],
      explanation: `${pct2(r)} compounded ${FREQUENCY[m]} gives an effective rate of ${effText}.`,
      answer: r,
      errors: [
        err(eff, 'Took the effective rate as the nominal rate.', 'The nominal rate is lower, because compounding within the year adds interest on interest.', true),
        err(perPeriod, `Gave the rate for one ${PERIOD[m]}.`, `Multiply the rate per ${PERIOD[m]} by ${m} to get the nominal yearly rate.`),
        err(effectiveRate(eff, m), 'Compounded the effective rate again instead of working back.', 'Working back means taking the root of (1 + effective rate), not compounding it.'),
        err(eff / m, `Divided the effective rate by ${m}.`, `That is neither the rate per ${PERIOD[m]} nor the nominal rate; take the root of 1 + ${effText} first.`),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const eff = readNumber(/effective (?:yearly )?rate of ([\d.]+)%/.exec(t)?.[1]);
    const m = frequencyIn(t);
    if (m === null) return false;
    // Compound ₹ 100 at the shown nominal rate and compare with the stated effective rate.
    return near(effectiveBy100(readNumber(answerText(q)), m), eff, 0.0002);
  },
};

// ---------------------------------------------------------------- c4: effective rate from a CI - SI gap

export const effectiveFromGapTemplate: Template<McqQuestion> = {
  ...mcqMeta('effective-rate-from-ci-minus-si', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([4, 5, 6, 8, 10, 12, 16]);
    const m = rng.pick<2 | 4>([2, 4]);
    const p = principalFor(rng, [(r / 100) ** 2]);
    if (p === null) return null;
    const gap = (p * r * r) / 10000;
    const eff = roundSafe(effectiveRate(r, m), 2);
    if (eff === null) return null;
    const text = `On ${rupees(p)}, the compound interest for 2 years, compounded annually, is ${rupees(gap)} more than the simple interest at the same yearly rate. ${who} is offered that same yearly rate with interest compounded ${FREQUENCY[m]}. What effective rate a year does that give?`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [RATE_2DP, 'The simple interest and the compound interest use the same yearly rate.'],
      hints: ['For 2 years, compound interest − simple interest = P × (r/100)².', `Then compound the rate ${FREQUENCY[m]}: (1 + r/${100 * m})^${m} − 1.`],
      working: [
        { title: 'Rate', text: `(r/100)² = ${rupees(gap)} ÷ ${rupees(p)} = ${roundTo(gap / p, 6)}, so r = ${r}%` },
        { title: 'Effective rate', text: `(1 + ${roundTo(r / m / 100, 6)})^${m} − 1 = ${pct2(eff)}` },
      ],
      explanation: `The gap gives a yearly rate of ${r}%; compounded ${FREQUENCY[m]} that is ${pct2(eff)} a year.`,
      answer: eff,
      errors: [
        err(r, 'Stopped at the nominal rate.', `The question asks for the effective rate when ${r}% is compounded ${FREQUENCY[m]}.`, true),
        err(effectiveRate(r * m, m), `Did not divide the rate by ${m}.`, `Each ${PERIOD[m]} earns ${r}% ÷ ${m}.`),
        err(r / m, `Gave the rate for one ${PERIOD[m]}.`, 'The effective rate covers a whole year.'),
        err(effectiveRate((gap * 100) / p, m), 'Did not take the square root of gap ÷ principal.', `The gap is P × (r/100)², so r/100 is the square root of gap ÷ principal; taking ${roundTo((gap * 100) / p, 4)}% as the rate and compounding it ${FREQUENCY[m]} gives this figure.`),
        err(effectiveRate(r, m === 2 ? 4 : 12), `Compounded ${m === 2 ? 'quarterly' : 'monthly'} instead of ${FREQUENCY[m]}.`, `The offer compounds ${FREQUENCY[m]}.`),
        err(((1 + r / 100) ** 2 - 1) * 100, 'Gave the growth over the 2 years at the yearly rate.', 'The question asks for the effective rate for one year of the new offer.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [p, gap] = rupeesIn(t);
    const m = frequencyIn(t.slice(t.indexOf('offered')));
    if (p === undefined || gap === undefined || m === null) return false;
    // Find the rate by trying whole and half percents until the two-year gap matches, then compound ₹ 100.
    const r = range(1, 30, 0.5).find((x) => near(growBySteps(p, x, 2) - p - (2 * p * x) / 100, gap, 1e-6));
    return r !== undefined && shows(q, effectiveBy100(r, m));
  },
};

// ---------------------------------------------------------------- c5: the first year

export const firstYearTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-vs-ci-first-year-equal', 'c5', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = twoPeople(rng);
    const r = rng.pick([6, 7, 8, 9, 10, 12]);
    const m = rng.pick<1 | 2>([1, 2]);
    const p = principalFor(rng, [(r / 100) ** 2, (r / 200) ** 2, (r / 400) ** 2], 10000, 500000, 1000);
    if (p === null) return null;
    const si = (p * r) / 100;
    const ci = growBySteps(p, r / m, m) - p;
    const diff = ci - si;
    const text = rng.pick([
      `${a} and ${b} each deposit ${rupees(p)} for one year at ${yearRate(r)}. ${a} earns simple interest; ${b}’s interest is compounded ${FREQUENCY[m]}. What is the difference between the interest they earn in the year?`,
      `${a} lends ${rupees(p)} for one year at ${yearRate(r)} simple interest, and ${b} lends the same sum for one year at ${yearRate(r)} compounded ${FREQUENCY[m]}. By how much do their interests differ?`,
    ]);
    const errors: CommonError<number>[] =
      m === 1
        ? [
            err((p * r * r) / 10000, 'Used the two-year gap formula P × (r/100)².', 'That gap comes from interest on the first year’s interest, which only starts in the second year.', true),
            err(si, 'Gave one year’s interest.', 'Both earn that interest; the question asks for the difference.'),
            err(((p * r * r) / 10000) * (3 + r / 100), 'Used the three-year gap formula.', 'The deposits run for one year only.'),
            err((p * r * r) / 40000, 'Used the half-yearly first-year gap P × (r/200)².', 'Interest here is added once a year, so nothing earns interest on interest within the first year.'),
          ]
        : [
            err(0, 'Assumed compound and simple interest are equal in the first year whatever the compounding.', 'They are equal only when interest is added once a year; added half-yearly, the second half-year earns interest on the first half-year’s interest.', true),
            err((p * r * r) / 10000, 'Used the yearly two-year gap formula.', 'Here the gap is P × (r/200)², from one half-year’s interest earning interest for one half-year.'),
            err(2 * diff, 'Counted interest on interest in both half-years.', 'In the first half-year there is no earlier interest to earn on.'),
            err(diff / 4, 'Used a quarter of the yearly rate in the gap: P × (r/400)².', `Interest is added every half-year at ${r / 2}%, so the gap is P × (${r / 2}/100)².`),
            err(ci, 'Gave the compound interest, not the difference.', 'Subtract the simple interest.'),
            err((p * r) / 200, 'Gave one half-year’s interest.', 'Only the interest on that half-year’s interest makes the difference.'),
          ];
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: m === 1 ? [compounded(1)] : [compounded(2), 'The simple interest is worked out on the principal for the whole year.'],
      hints: ['Simple interest for one year = P × r/100.', m === 1 ? 'With yearly compounding, when is interest first added to the balance?' : 'With half-yearly compounding, the second half-year earns interest on the first half-year’s interest.'],
      working:
        m === 1
          ? [
              { title: 'Simple interest', text: `${rupees(p)} × ${r}% = ${rupees(si)}` },
              { title: 'Compound interest', text: `Interest is first added at the end of the year, so the year’s interest is also ${rupees(si)}; the difference is ₹ 0.` },
            ]
          : [
              { title: 'Simple interest', text: `${rupees(p)} × ${r}% = ${rupees(si)}` },
              { title: 'Compound interest', text: `${rupees(p)} × (1 + ${r / 2}/100)² − ${rupees(p)} = ${rupees(ci)}` },
              { title: 'Difference', text: `${rupees(ci)} − ${rupees(si)} = ${rupees(diff)}, which is ${rupees(p)} × (${r / 2}/100)²` },
            ],
      explanation:
        m === 1
          ? 'With interest compounded once a year, the first year’s compound interest equals the simple interest, so the difference is ₹ 0.'
          : `Compounded half-yearly, the first half-year’s interest earns interest in the second half-year: the difference is ${rupees(diff)}.`,
      answer: diff,
      errors,
      format: RUPEES,
      allowZero: true,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const p = rupeesIn(t)[0];
    const r = readNumber(/at ([\d.]+)% a year/.exec(t)?.[1]);
    const m = frequencyIn(t);
    if (p === undefined || m === null) return false;
    // Step through the year one period at a time and compare with one year's simple interest.
    let balance = p;
    for (let i = 0; i < m; i++) balance += (balance * r) / (100 * m);
    return shows(q, balance - p - (p * r) / 100);
  },
};

// ---------------------------------------------------------------- c5: CI - SI over 2 and 3 years

/** Compound minus simple interest, found by stepping year by year. */
const gapBySteps = (p: number, r: number, n: number) => growBySteps(p, r, n) - p - (p * r * n) / 100;

export const gapTwoYearsTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-minus-si-2y', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([4, 5, 6, 8, 10, 12, 15]);
    const p = principalFor(rng, [(r / 100) ** 2, (1 + r / 100) ** 2, (r / 100) ** 3]);
    if (p === null) return null;
    const gap = (p * r * r) / 10000;
    const text = rng.pick([
      `${who} can invest ${rupees(p)} for 2 years at ${yearRate(r)}, either at simple interest or with interest compounded annually. How much more does the compound-interest option earn?`,
      `Find the difference between the compound interest, compounded annually, and the simple interest on ${rupees(p)} for 2 years at ${yearRate(r)}.`,
      `${rng.pick(TRADERS)} borrows ${rupees(p)} for 2 years at ${yearRate(r)}. How much more interest is paid if the interest is compounded annually rather than simple?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [compounded(1), 'The simple interest uses the same yearly rate.'],
      hints: ['The two methods give the same interest in the first year.', 'In the second year, compound interest also earns interest on the first year’s interest.'],
      working: [
        { title: 'First year’s interest', text: `${rupees(p)} × ${r}% = ${rupees((p * r) / 100)}` },
        { title: 'Interest on that interest in year 2', text: `${rupees((p * r) / 100)} × ${r}% = ${rupees(gap)}, the same as P × (r/100)²` },
      ],
      explanation: `For 2 years the gap is P × (r/100)² = ${rupees(p)} × (${r}/100)² = ${rupees(gap)}.`,
      answer: gap,
      errors: [
        err((2 * p * r * r) / 10000, 'Counted interest on interest in both years.', 'In the first year there is no earlier interest to earn on; only the second year adds interest on interest.', true),
        err(gap * (3 + r / 100), 'Used the three-year gap formula.', 'For 2 years the gap is P × (r/100)².'),
        err(gap * (1 + r / 100), 'Worked out the gap on the balance after one year.', 'The gap is the interest on the first year’s interest: P × (r/100) × (r/100).'),
        err((gap * r) / 100, 'Cubed the rate.', 'For 2 years the rate is squared: P × (r/100)².'),
        err(gap / 2, 'Spread the gap over the 2 years and gave one year’s share.', 'The whole gap arises in the second year; it is not shared between the years.'),
        err(compoundInterest(p, r, 2), 'Gave the compound interest, not the difference.', 'Subtract the simple interest to find how much more it is.'),
        err(simpleInterest(p, r, 2), 'Gave the simple interest.', 'The question asks for the gap between the two.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const p = rupeesIn(t)[0];
    const r = readNumber(/at ([\d.]+)% a year/.exec(t)?.[1]);
    return p !== undefined && shows(q, gapBySteps(p, r, 2));
  },
};

export const gapThreeYearsTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-minus-si-3y', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([4, 5, 6, 8, 10, 12, 15, 20]);
    const p = principalFor(rng, [((r / 100) ** 2) * (3 + r / 100), (1 + r / 100) ** 3, (r / 100) ** 3]);
    if (p === null) return null;
    const two = (p * r * r) / 10000;
    const gap = two * (3 + r / 100);
    const text = rng.pick([
      `${who} invests ${rupees(p)} for 3 years at ${yearRate(r)}. How much more is earned if the interest is compounded annually instead of simple?`,
      `Find the difference between the compound interest, compounded annually, and the simple interest on ${rupees(p)} for 3 years at ${yearRate(r)}.`,
      `${rng.pick(TRADERS)} borrows ${rupees(p)} for 3 years at ${yearRate(r)}. How much extra interest is paid if the interest is compounded annually rather than simple?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [compounded(1), 'The simple interest uses the same yearly rate.'],
      hints: ['For 3 years the gap is P × (r/100)² × (3 + r/100).', 'Or work out both interests in full and subtract.'],
      working: [
        { title: 'Two-year part', text: `${rupees(p)} × (${r}/100)² = ${rupees(two)}` },
        { title: 'Three-year gap', text: `${rupees(two)} × (3 + ${r}/100) = ${rupees(gap)}` },
      ],
      explanation: `Over 3 years compound interest exceeds simple interest by ${rupees(gap)}.`,
      answer: gap,
      errors: [
        err(two, 'Used the two-year gap formula for 3 years.', 'Over 3 years more interest is earned on interest: the gap is P × (r/100)² × (3 + r/100).', true),
        err(two * (2 + r / 100), 'Gave only the third year’s difference.', `Compound interest is ahead by ${rupees(two)} in year 2 as well; the gaps of years 2 and 3 add up.`),
        err(3 * two, 'Tripled the two-year gap.', 'The extra interest grows faster than in proportion to the years; use (3 + r/100).'),
        err(compoundInterest(p, r, 3), 'Gave the compound interest, not the difference.', 'Subtract the simple interest.'),
        err((p * r ** 3) / 1000000, 'Cubed the rate for 3 years.', 'The gap is P × (r/100)² × (3 + r/100), not P × (r/100)³.'),
        err(two * (3 + r), 'Used (3 + r) instead of (3 + r/100).', `The bracket is 3 + ${r}/100 = ${roundTo(3 + r / 100, 2)}.`),
        err(two * (3 + (3 * r) / 100), 'Multiplied r/100 by 3 inside the bracket.', `The bracket is 3 + ${r}/100, not 3 + 3 × ${r}/100.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const p = rupeesIn(t)[0];
    const r = readNumber(/at ([\d.]+)% a year/.exec(t)?.[1]);
    return p !== undefined && shows(q, gapBySteps(p, r, 3));
  },
};

// ---------------------------------------------------------------- c5: principal from a gap

type GapCase = 'two-years' | 'three-years' | 'half-yearly';

export const principalFromGapTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-difference-given-find-principal', 'c5', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const kind = rng.pick<GapCase>(['two-years', 'three-years', 'half-yearly']);
    const r = rng.pick(kind === 'half-yearly' ? [6, 8, 10, 12] : [4, 5, 6, 8, 10, 12, 15]);
    const k = r / 100;
    const factor = kind === 'two-years' ? k * k : kind === 'three-years' ? k * k * (3 + k) : (k / 2) ** 2;
    const p = principalFor(rng, [factor], 20000, 1000000, 5000);
    if (p === null) return null;
    const gap = p * factor;
    let text: string;
    let errors: CommonError<number>[];
    let formula: string;
    if (kind === 'two-years') {
      text = `For 2 years at ${yearRate(r)}, the compound interest on a sum, compounded annually, exceeds the simple interest on it by ${rupees(gap)}. ${who} wants to know the sum. What is it?`;
      formula = `P × (${r}/100)² = ${rupees(gap)}`;
      errors = [
        err(gap / (k * k * (3 + k)), 'Used the three-year gap formula.', 'For 2 years the gap is P × (r/100)².', true),
        err((gap * 100) / r, 'Treated the gap as one year’s simple interest on the sum.', 'The gap is the interest on one year’s interest: P × (r/100)², so divide by (r/100)².'),
        err(gap / (2 * k * k), 'Counted interest on interest in both years.', 'Only the second year earns interest on interest, so the gap is P × (r/100)².'),
        err(gap / (k / 2) ** 2, 'Used half the yearly rate in the gap formula: P × (r/200)².', 'The interest is compounded annually, so the gap is P × (r/100)² at the full yearly rate.'),
        err(gap / k ** 3, 'Cubed the rate.', 'For 2 years the gap is P × (r/100)².'),
      ];
    } else if (kind === 'three-years') {
      text = `${who} finds that on a certain sum at ${yearRate(r)}, compound interest for 3 years, compounded annually, is ${rupees(gap)} more than simple interest for the same 3 years. Find the sum.`;
      formula = `P × (${r}/100)² × (3 + ${r}/100) = ${rupees(gap)}`;
      errors = [
        err(gap / (k * k), 'Used the two-year gap formula.', 'For 3 years the gap is P × (r/100)² × (3 + r/100).', true),
        err(gap / (3 * k * k), 'Divided by three times the two-year factor.', 'The three-year gap is P × (r/100)² × (3 + r/100), not three two-year gaps.'),
        err(gap / k ** 3, 'Cubed the rate for 3 years.', 'The gap is P × (r/100)² × (3 + r/100).'),
        err(gap / (k * k * (1 + k)), 'Used (1 + r/100) in place of (3 + r/100).', 'For 3 years the bracket is (3 + r/100).'),
        err(gap / (k * k * (3 + r)), 'Used (3 + r) instead of (3 + r/100).', `The bracket is 3 + ${r}/100.`),
        err(gap / (k * k * (3 + 3 * k)), 'Multiplied r/100 by 3 inside the bracket.', `The bracket is 3 + ${r}/100, not 3 + 3 × ${r}/100.`),
      ];
    } else {
      text = `On a sum lent by ${who} for one year at ${yearRate(r)}, interest compounded half-yearly comes to ${rupees(gap)} more than simple interest for the year. What is the sum?`;
      formula = `P × (${r / 2}/100)² = ${rupees(gap)}`;
      errors = [
        err(gap / (k * k), 'Used the yearly rate in the gap formula.', `Interest is added every half-year at ${r / 2}%, so the gap is P × (${r / 2}/100)².`, true),
        err((gap * 200) / r, 'Treated the gap as one half-year’s interest on the sum.', 'The gap is only the interest on the first half-year’s interest.'),
        err((gap * 100) / r, 'Treated the gap as one year’s interest on the sum.', 'The gap is the interest earned on interest within the year.'),
        err(gap / (k / 4) ** 2, 'Used a quarter of the yearly rate in the gap formula: P × (r/400)².', `Half-yearly compounding uses ${r / 2}% a half-year, so the gap is P × (${r / 2}/100)².`),
        err(gap / (2 * (k / 2) ** 2), 'Counted interest on interest in both half-years.', 'Only the second half-year earns interest on interest.'),
        err(gap / ((k / 2) ** 2 * (3 + k / 2)), 'Used the three-period gap formula.', 'Within one year there are only two half-years.'),
      ];
    }
    return numericMcq(rng, {
      prompt: rich(text),
      conventions:
        kind === 'half-yearly'
          ? [compounded(2), 'The simple interest is worked out on the principal for the whole year.']
          : [compounded(1), 'The simple interest uses the same yearly rate.'],
      hints: [
        kind === 'three-years' ? 'For 3 years, the gap = P × (r/100)² × (3 + r/100).' : 'The gap is the interest earned on interest.',
        'Set the formula equal to the gap and solve for P.',
      ],
      working: [
        { title: 'Gap formula', text: formula },
        { title: 'Sum', text: `P = ${rupees(gap)} ÷ ${roundTo(factor, 8)} = ${rupees(p)}` },
      ],
      explanation: `A sum of ${rupees(p)} gives exactly the stated gap of ${rupees(gap)}.`,
      answer: p,
      errors,
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const gap = rupeesIn(t)[0];
    const r = readNumber(/at ([\d.]+)% a year/.exec(t)?.[1]);
    const p = readNumber(answerText(q));
    if (gap === undefined) return false;
    // Work forward from the shown sum, one period at a time.
    const found = /half-yearly/.test(t)
      ? growBySteps(p, r / 2, 2) - p - (p * r) / 100
      : gapBySteps(p, r, /3 years/.test(t) ? 3 : 2);
    return near(found, gap, 1e-6 * gap);
  },
};

// ---------------------------------------------------------------- c5: part at simple, part at compound interest

export const mixedInvestmentTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-ci-mixed-investment', 'c5', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    for (let tries = 0; tries < 40; tries++) {
      const total = rng.step(100000, 1000000, 50000);
      const r1 = rng.int(5, 12);
      const r2 = rng.pick([5, 6, 8, 10, 12, 15]);
      if (r1 === r2) continue;
      const x = rng.step(Math.round(total * 0.2), Math.round(total * 0.8), 5000);
      if (2 * x === total) continue;
      const b2 = (1 + r2 / 100) ** 2 - 1;
      const ciPart = (total - x) * b2;
      const interest = (2 * x * r1) / 100 + ciPart;
      if (Math.abs(ciPart - Math.round(ciPart)) > 1e-6) continue;
      const allSimple = (interest - (total * 2 * r2) / 100) / ((2 * r1) / 100 - (2 * r2) / 100);
      if (!(allSimple > 0 && allSimple < total) || Math.abs(allSimple - Math.round(allSimple)) > 1e-6) continue;
      const b1 = (1 + r1 / 100) ** 2 - 1;
      const allCompound = (interest - total * b2) / (b1 - b2);
      const text = rng.pick([
        `${who} invests ${rupees(total)} for 2 years: part in a scheme paying ${yearRate(r1)} simple interest, and the rest in a deposit paying ${yearRate(r2)} compounded annually. The total interest is ${rupees(interest)}. How much went into the simple-interest scheme?`,
        `Of ${rupees(total)}, ${who} lends one part for 2 years at ${yearRate(r1)} simple interest and deposits the rest for 2 years at ${yearRate(r2)} compounded annually. Together they earn ${rupees(interest)}. Find the part lent at simple interest.`,
      ]);
      return numericMcq(rng, {
        prompt: rich(text),
        conventions: [NO_WITHDRAWAL],
        hints: [
          `Let x be the simple-interest part: its interest is x × ${r1}% × 2.`,
          `The rest earns (${rupees(total)} − x) × [(1 + ${r2}/100)² − 1] = (${rupees(total)} − x) × ${roundTo(b2, 4)}.`,
        ],
        working: [
          { title: 'Equation', text: `x × ${roundTo((2 * r1) / 100, 4)} + (${rupees(total)} − x) × ${roundTo(b2, 4)} = ${rupees(interest)}` },
          {
            title: 'Solve',
            text: `x × (${roundTo((2 * r1) / 100, 4)} − ${roundTo(b2, 4)}) = ${rupees(interest)} − ${rupees(total * b2)}, so x = ${rupees(x)}`,
          },
          { title: 'Check', text: `${rupees((2 * x * r1) / 100)} + ${rupees(ciPart)} = ${rupees(interest)}` },
        ],
        explanation: `${rupees(x)} at simple interest and ${rupees(total - x)} at compound interest earn ${rupees(interest)} in all.`,
        answer: x,
        errors: [
          err(allSimple, 'Treated both parts as earning simple interest.', `The deposit at ${r2}% is compounded, so its 2-year interest is (1 + ${r2}/100)² − 1 of the sum, not 2 × ${r2}%.`, true),
          err(total - x, 'Gave the part at compound interest.', 'The question asks for the part in the simple-interest scheme.'),
          ...(allCompound > 0 && allCompound < total ? [err(allCompound, 'Treated both parts as earning compound interest.', `The ${r1}% scheme pays simple interest.`)] : []),
          err(total / 2, 'Split the sum equally.', 'Equal parts would earn a different total interest.'),
        ],
        format: RUPEES,
      });
    }
    return null;
  }),
  verify(q) {
    const t = q.prompt.text;
    const [total, interest] = rupeesIn(t);
    const r1 = readNumber(/([\d.]+)% a year simple interest/.exec(t)?.[1]);
    const r2 = readNumber(/([\d.]+)% a year compounded annually/.exec(t)?.[1]);
    if (total === undefined || interest === undefined) return false;
    const x = readNumber(answerText(q));
    return near((x * r1 * 2) / 100 + growBySteps(total - x, r2, 2) - (total - x), interest, 1e-6 * interest);
  },
};

// ---------------------------------------------------------------- c7: same quoted rate, different conventions

type Rival = 'simple' | Compounding;

export const equalRatesLoanTemplate: Template<McqQuestion> = {
  ...mcqMeta('loan-equal-rates-comparison', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const trader = rng.pick(TRADERS);
    const [lenderA, lenderB] = twoLenders(rng);
    const theA = theOf(lenderA);
    const theB = theOf(lenderB);
    const base = rng.pick<Rival>(['simple', 1]);
    const m = rng.pick<Compounding>([2, 4, 12]);
    const r = rng.pick(m === 12 ? [6, 9, 12, 15, 18] : m === 4 ? [6, 8, 10, 12, 14, 16] : range(6, 18));
    const t = rng.int(1, 3);
    const p = rng.step(20000, 1000000, 10000);
    // Each loan's interest is rounded to the rupee first; the answer is the difference of the rounded figures.
    const costA = roundSafe(base === 'simple' ? simpleInterest(p, r, t) : compoundInterest(p, r, t), 0);
    const costB = roundSafe(compoundInterest(p, r, t, m), 0);
    if (costA === null || costB === null || costB <= costA) return null;
    const extra = costB - costA;
    const misread: Compounding = m === 2 ? 4 : m === 4 ? 12 : 4;
    const termsA = base === 'simple' ? 'charges simple interest' : 'charges interest compounded annually';
    const termsB = `charges interest compounded ${FREQUENCY[m]}`;
    const text = rng.pick([
      `${trader} needs ${rupees(p)} for ${years(t)}. Both ${lenderA} and ${lenderB} quote ${yearRate(r)}. ${capital(theA)} ${termsA}; ${theB} ${termsB}. How much more interest does the dearer loan cost?`,
      `${trader} compares two loans of ${rupees(p)} for ${years(t)}, both quoted at ${yearRate(r)}: ${lenderA} ${termsA} and ${lenderB} ${termsB}. By how much does the interest on the two loans differ?`,
    ]);
    const errors: CommonError<number>[] = [
      err(0, 'Assumed the same quoted rate means the same cost.', 'The conventions differ: interest added more often earns interest on interest, so the loans cost different amounts.', true),
      err(costB, `Gave the interest charged by ${theB}, not the difference.`, 'The question asks how much more one loan costs than the other.'),
      err(compoundInterest(p, r * m, t, m) - costA, `Did not divide the rate by ${m} for ${theB}.`, `Each ${m === 2 ? 'half-year' : m === 4 ? 'quarter' : 'month'} is charged ${r}% ÷ ${m}.`),
      err(Math.round(compoundInterest(p, r, t, misread)) - costA, `Compounded ${theB}’s interest ${FREQUENCY[misread]} instead of ${FREQUENCY[m]}.`, `${capital(theB)} compounds ${FREQUENCY[m]}.`),
      err((p * r * r) / 10000, 'Used the two-year gap formula P × (r/100)².', 'That formula is for compound interest added once a year against simple interest over 2 years; work out both loans here.'),
      ...(t > 1
        ? [err(t * Math.round(compoundInterest(p, r, 1, m) - (base === 'simple' ? simpleInterest(p, r, 1) : compoundInterest(p, r, 1))), 'Multiplied the first year’s difference by the number of years.', 'Interest added in earlier years earns interest later, so the difference grows each year.')]
        : []),
      ...(base === 'simple' && t > 1
        ? [err(compoundInterest(p, r, t) - costA, `Compounded ${theB}’s interest once a year.`, `${capital(theB)} compounds ${FREQUENCY[m]}.`)]
        : []),
      ...(base === 1 ? [err(costB - Math.round(simpleInterest(p, r, t)), `Treated ${theA}’s loan as simple interest.`, `${capital(theA)} compounds annually.`)] : []),
    ];
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [NEAREST_RUPEE, NO_WITHDRAWAL],
      hints: ['Work out the interest on each loan in rupees.', `For ${theB}: rate per period ${roundTo(r / m, 4)}%, for ${t * m} periods.`],
      working: [
        {
          title: capital(theA),
          text: base === 'simple' ? `${rupees(p)} × ${r}% × ${t} = ${rupees(costA)}` : `${rupees(p)} × [(1 + ${r}/100)^${t} − 1] = ${rupees(costA)} (to the nearest rupee)`,
        },
        { title: capital(theB), text: `${rupees(p)} × [(1 + ${roundTo(r / m, 4)}/100)^${t * m} − 1] = ${rupees(costB)} (to the nearest rupee)` },
        { title: 'Difference', text: `${rupees(costB)} − ${rupees(costA)} = ${rupees(extra)}` },
      ],
      explanation: `A quoted rate means little without its convention: ${theB}’s loan costs ${rupees(extra)} more.`,
      answer: extra,
      errors,
      format: RUPEES,
      allowZero: true,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const p = rupeesIn(t)[0];
    const r = readNumber(/quote(?:d at)? ([\d.]+)% a year/.exec(t)?.[1]);
    const n = readNumber(/for (\d+) years?/.exec(t)?.[1]);
    if (p === undefined) return false;
    const freqs = [...t.matchAll(/charges (simple interest|interest compounded (annually|half-yearly|quarterly|monthly))/g)].map((m) =>
      m[2] === undefined ? 0 : ({ annually: 1, 'half-yearly': 2, quarterly: 4, monthly: 12 }[m[2] as 'annually'] as number),
    );
    if (freqs.length !== 2) return false;
    // Charge each loan period by period (simple interest: the same interest every year), rounding each to the rupee.
    const cost = (m: number) => Math.round(m === 0 ? ((p * r) / 100) * n : growBySteps(p, r / m, m * n) - p);
    return shows(q, Math.abs(cost(freqs[1] as number) - cost(freqs[0] as number)));
  },
};

