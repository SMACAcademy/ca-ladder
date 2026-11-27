/**
 * A09 numeric templates (part 1). Each computes its answer through the depreciation engine and
 * verifies it by a different route, reading the figures back from the prompt.
 */
import type { Difficulty, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import {
  amortisation,
  changeOfMethodProspective,
  disposal,
  revisedLifeCharge,
  schedule,
  slmAnnual,
  slmRateFromLife,
  wdvAnnual,
} from '@/engine/accounting/depreciation';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import {
  FY_END,
  MONTHS_IN_USE,
  PROSPECTIVE,
  PUT_TO_USE,
  SIGNED_RESULT,
  SLM,
  TOPIC,
  WHOLE_RUPEES,
  assetScenario,
  capital,
  costFor,
  costGrain,
  endOf,
  err,
  firstOf,
  fyLabel,
  fyOf,
  isRoadVehicle,
  isVehicle,
  ledgerOf,
  monthIndexIn,
  months,
  numericBody,
  pct,
  pickWhere,
  profitOrLoss,
  range,
  readAmount,
  residualCell,
  rupees,
  slmRateConvention,
  wdvConvention,
  yearEnd,
  yearIn,
  yearStart,
  years,
} from './A09.shared';

const MARKS: Record<Difficulty, number> = { easy: 2, medium: 3, complex: 4 };
const WDV_RATES = [10, 15, 20, 25] as const;

function meta(id: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind: 'numeric' as const, difficulty, version, marks: MARKS[difficulty] };
}

/**
 * Sale proceeds in thousands, drawn from `lo` to `hi` times the book value but kept below 90% of the
 * original cost, so a used asset never sells for about what it cost new.
 */
function cappedProceeds(rng: Parameters<typeof costFor>[0], book: number, cost: number, lo: number, hi: number, steps: number): number {
  const top = Math.min(book * hi, cost * 0.89);
  return Math.round((book * lo + ((top - book * lo) * rng.int(0, steps)) / steps) / 1000) * 1000;
}

/** Cells of row `r` of table `t`, read as numbers. */
function nums(q: NumericQuestion, r = 0, t = 0): number[] {
  return (q.prompt.tables?.[t]?.rows[r] ?? []).map(readAmount);
}

/** Cells of row `r` of table `t` as text. */
function cells(q: NumericQuestion, r = 0, t = 0): string[] {
  return q.prompt.tables?.[t]?.rows[r] ?? [];
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/**
 * A residual value in thousands, about 2% to 10% of cost, that makes both the full-year charge
 * (cost - residual) / life and the part-year charge (cost - residual) x m / (12 x life) whole, so a
 * working line never shows a rounded full-year figure.
 */
function residualFor(rng: Parameters<typeof costFor>[0], cost: number, life: number, monthsUsed = 12) {
  const from = Math.max(1000, Math.ceil(cost / 50 / 1000) * 1000);
  return pickWhere(rng, range(from, cost / 10, 1000), (r) => isWhole((cost - r) / life) && isWhole(((cost - r) * monthsUsed) / (12 * life)));
}

/** Latest year in which a story of `span` financial years may start so it ends by 31 March 2026. */
const startBy = (startYear: number, span: number) => Math.min(startYear, 2026 - span);

// ---------------------------------------------------------------- c1: SLM basics

export const slmAnnualTemplate: Template<NumericQuestion> = {
  ...meta('A09.slm-annual', 'c1', 'easy'),
  generate(rng) {
    const s = assetScenario(rng);
    const life = rng.int(4, 10);
    const cost = rng.step(50000, 2000000, 10000);
    const residual = residualFor(rng, cost, life);
    if (residual === null) return null;
    const annual = slmAnnual(cost, residual, life);
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${yearStart(s.startYear)}. It is expected to be used for ${years(life)} and then sold as scrap. Find the depreciation to be charged each year.`,
      `On ${yearStart(s.startYear)}, ${s.owner} put ${s.asset.a} into use. Using the figures below, work out the yearly depreciation charge.`,
      `${s.owner} has recorded ${s.asset.a} at the cost shown below. How much depreciation should be charged in each year of its useful life?`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Cost', 'Residual value', 'Useful life'], [[rupees(cost), residualCell(residual), years(life)]])]),
      conventions: [SLM, PUT_TO_USE, FY_END, WHOLE_RUPEES],
      hints: ['Take the residual value off the cost first.', 'The straight-line charge is the same amount every year.'],
      working: [
        { title: 'Depreciable amount', text: `${rupees(cost)} - ${rupees(residual)} = ${rupees(cost - residual)}` },
        { title: 'Spread over the life', text: `${rupees(cost - residual)} / ${life} = ${rupees(annual)} a year` },
      ],
      explanation: `Straight-line depreciation spreads cost less residual value evenly over the useful life: (${rupees(cost)} - ${rupees(residual)}) / ${life} = ${rupees(annual)} a year.`,
      answer: annual,
      errors: [
        err(cost / life, 'Ignored the residual value.', 'The residual value is recovered at the end of the life, so only cost less residual value is written off.', true),
        err((cost + residual) / life, 'Added the residual value to the cost.', 'The residual value is deducted from the cost, because that part is not used up.'),
        err(cost - residual, 'Gave the total depreciable amount.', 'That total is spread over the useful life; divide it by the number of years.'),
        ...(cost / life - residual > 0
          ? [err(cost / life - residual, 'Took the residual value off one year’s charge.', 'The residual value comes off the cost once, before dividing by the life.')]
          : []),
      ],
    });
  },
  verify(q) {
    const [cost, residual, life] = nums(q);
    if (cost === undefined || residual === undefined || life === undefined) return false;
    // Charging the answer every year for the whole life must leave exactly the residual value.
    let book = cost;
    for (let y = 0; y < life; y++) book -= q.answer;
    return near(book, residual) && q.display === rupees(q.answer);
  },
};

const RATE_PAIRS = [2, 3, 4, 5, 6, 8, 10].flatMap((rp) =>
  range(4, 10)
    .filter((life) => isWhole(((100 - rp) / life) * 100))
    .map((life) => ({ rp, life })),
);

export const slmRateFromLifeTemplate: Template<NumericQuestion> = {
  ...meta('A09.slm-rate-from-life', 'c1', 'easy'),
  generate(rng) {
    const s = assetScenario(rng);
    const { rp, life } = rng.pick(RATE_PAIRS);
    const cost = rng.step(50000, 2000000, 10000);
    const residual = (cost * rp) / 100;
    const rate = slmRateFromLife(cost, residual, life);
    const annual = slmAnnual(cost, residual, life);
    const text = rng.pick([
      `${s.owner} depreciates ${s.asset.a} on the straight-line method. Find the yearly rate of depreciation as a percentage of cost.`,
      `${s.owner} wants to express the straight-line depreciation on ${s.asset.a} as a rate on cost. What rate should be used?`,
      `The details of ${s.asset.a} owned by ${s.owner} are given below. What percentage of the cost is written off each year on the straight-line method?`,
    ]);
    return numericBody({
      unit: 'percent',
      prompt: rich(text, [table(['Cost', 'Residual value', 'Useful life'], [[rupees(cost), rupees(residual), years(life)]])]),
      conventions: [SLM, 'State the rate as a percentage of the original cost, to at most two decimal places.'],
      hints: ['Work out the yearly charge first: cost less residual value, divided by the life.', 'Then express that charge as a percentage of the cost.'],
      working: [
        { title: 'Yearly charge', text: `(${rupees(cost)} - ${rupees(residual)}) / ${life} = ${rupees(annual)}` },
        { title: 'As a rate on cost', text: `${rupees(annual)} / ${rupees(cost)} × 100 = ${pct(rate)}` },
      ],
      explanation: `The yearly charge is ${rupees(annual)}, which is ${pct(rate)} of the cost of ${rupees(cost)}.`,
      answer: rate,
      errors: [
        err(100 / life, 'Ignored the residual value.', 'Only cost less residual value is written off, so the rate on cost is less than 100 divided by the life.', true),
        err((100 + rp) / life, 'Added the residual value to the cost.', 'The residual value is deducted from the cost before spreading it over the life.'),
        err(rate / (1 - rate / 100), 'Measured the charge against the book value after one year.', 'A straight-line rate is a percentage of the original cost.'),
        ...(100 / life - rp > 0
          ? [err(100 / life - rp, 'Took the residual percentage off the rate.', 'The residual value comes off the cost once, not off each year’s rate.')]
          : []),
      ],
    });
  },
  verify(q) {
    const [cost, residual, life] = nums(q);
    if (cost === undefined || residual === undefined || life === undefined) return false;
    // Writing off the rate on cost for every year of the life must leave the residual value.
    return Math.abs(cost - (life * cost * q.answer) / 100 - residual) < 1e-6 * cost && q.display === pct(q.answer);
  },
};

// ---------------------------------------------------------------- c2: WDV

export const wdvAnnualTemplate: Template<NumericQuestion> = {
  ...meta('A09.wdv-annual', 'c2', 'easy'),
  generate(rng) {
    const s = assetScenario(rng);
    const rate = rng.pick(WDV_RATES);
    const k = rng.int(1, 2);
    const f = 1 - rate / 100;
    const cost = costFor(rng, [f ** k, (f ** k * rate) / 100, f ** (k - 1) * rate / 100]);
    if (cost === null) return null;
    const y = s.startYear + k;
    const lines = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: 12 }, 'wdv', k);
    const opening = lines.at(-1)?.closing ?? cost;
    const charge = wdvAnnual(opening, rate);
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${yearStart(s.startYear)}. Its book value on ${yearStart(y)} is shown below. Find the depreciation for the year ending ${yearEnd(y)}.`,
      `The ${s.asset.the} of ${s.owner} was bought on ${yearStart(s.startYear)} and has been depreciated every year since. How much depreciation is charged for the year ending ${yearEnd(y)}?`,
      `Using the figures below, work out the depreciation that ${s.owner} charges on its ${s.asset.the} for the year ending ${yearEnd(y)}. The asset was bought on ${yearStart(s.startYear)}.`,
    ]);
    return numericBody({
      prompt: rich(text, [
        table(['Original cost', `Book value on ${yearStart(y)}`, 'Rate (written-down value)'], [[rupees(cost), rupees(opening), `${rate}%`]]),
      ]),
      conventions: [wdvConvention(rate), PUT_TO_USE, FY_END, WHOLE_RUPEES],
      hints: ['On the written-down value method the rate applies to the book value at the start of the year.', 'The original cost is not needed for this year’s charge.'],
      working: [{ title: 'Rate on opening book value', text: `${rupees(opening)} × ${rate}% = ${rupees(charge)}` }],
      explanation: `Written-down value depreciation is the rate applied to the opening book value: ${rupees(opening)} × ${rate}% = ${rupees(charge)}.`,
      answer: charge,
      errors: [
        err((cost * rate) / 100, 'Charged the rate on the original cost.', 'On the written-down value method the rate applies to the book value at the start of the year, which falls every year.', true),
        err(opening - charge, 'Gave the closing book value.', 'The question asks for the depreciation, not the book value left after it.'),
        err(cost - opening + charge, 'Gave the total depreciation to date.', 'Only this year’s charge is asked; earlier years are already reflected in the opening book value.'),
        err(cost * f ** (k - 1) * (rate / 100), 'Repeated the previous year’s charge.', 'Each year’s charge is smaller, because the book value it is based on has fallen.'),
      ],
    });
  },
  verify(q) {
    const [cost, opening, rate] = nums(q);
    if (cost === undefined || opening === undefined || rate === undefined) return false;
    const f = 1 - rate / 100;
    // Closed form: find how many years separate cost and opening, then take the next year's fall.
    for (let k = 0; k <= 10; k++) {
      if (near(cost * f ** k, opening)) return near(q.answer, cost * f ** k - cost * f ** (k + 1));
    }
    return false;
  },
};

export const wdvSecondYearTemplate: Template<NumericQuestion> = {
  ...meta('A09.wdv-second-year', 'c2', 'medium'),
  generate(rng) {
    const s = assetScenario(rng);
    const rate = rng.pick(WDV_RATES);
    const f = 1 - rate / 100;
    const cost = costFor(rng, [(f * rate) / 100, f * f, rate / 100]);
    if (cost === null) return null;
    const lines = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: 12 }, 'wdv', 2);
    const [first, second] = lines as [(typeof lines)[0], (typeof lines)[0]];
    const charge = second.depreciation;
    const repairs = rng.bool() ? rng.step(2000, Math.max(2000, cost / 20), 500) : 0;
    const extra = repairs > 0 ? ` Repairs of ${rupees(repairs)} were also paid on it during the second year.` : '';
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${yearStart(s.startYear)}.${extra} Find the depreciation for the year ending ${yearEnd(s.startYear + 1)}.`,
      `On ${yearStart(s.startYear)}, ${s.owner} paid for ${s.asset.a} and put it into use the same day.${extra} How much depreciation is charged in its second year, ending ${yearEnd(s.startYear + 1)}?`,
      `${s.owner} records ${s.asset.a} bought on ${yearStart(s.startYear)} at the cost below.${extra} Work out the depreciation for the year ending ${yearEnd(s.startYear + 1)}.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Cost', 'Rate (written-down value)'], [[rupees(cost), `${rate}%`]])]),
      conventions: [wdvConvention(rate), PUT_TO_USE, FY_END, WHOLE_RUPEES],
      hints: ['Find the book value at the end of the first year.', 'Apply the rate to that book value for the second year.'],
      working: [
        { title: 'Year 1', text: `${rupees(cost)} × ${rate}% = ${rupees(first.depreciation)}; book value ${rupees(first.closing)}` },
        { title: 'Year 2', text: `${rupees(first.closing)} × ${rate}% = ${rupees(charge)}` },
      ],
      explanation: `The second year’s charge is on the book value after the first year: ${rupees(first.closing)} × ${rate}% = ${rupees(charge)}.${repairs > 0 ? ' Repairs are a separate expense and do not change the depreciation.' : ''}`,
      answer: charge,
      errors: [
        err(first.depreciation, 'Charged the rate on the cost again in the second year.', 'On the written-down value method the second year’s rate applies to the book value after the first year’s depreciation.', true),
        err(first.depreciation + charge, 'Gave the total depreciation of both years.', 'Only the second year’s charge is asked.'),
        err(second.closing, 'Gave the book value at the end of the second year.', 'The question asks for the depreciation, not the book value left.'),
        err(first.closing, 'Gave the book value at the start of the second year.', 'That is the base for the charge; the charge is the rate applied to it.'),
        ...(repairs > 0 ? [err(charge + repairs, 'Added the repairs to the depreciation.', 'Repairs are a revenue expense of their own and do not change the depreciation charge.')] : []),
      ],
    });
  },
  verify(q) {
    const [cost, rate] = nums(q);
    if (cost === undefined || rate === undefined) return false;
    // Closed form: depreciation in year 2 = cost × (1 - r) × r.
    return near(q.answer, cost * (1 - rate / 100) * (rate / 100));
  },
};

export const bookValueAfterNTemplate: Template<NumericQuestion> = {
  ...meta('A09.book-value-after-n', 'c2', 'medium'),
  generate(rng) {
    const s = assetScenario(rng);
    const n = rng.int(2, 4);
    const end = yearEnd(s.startYear + n - 1);
    const ask = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${yearStart(s.startYear)}. Find its book value on ${end}.`,
      `What is the book value on ${end} of the ${s.asset.the} that ${s.owner} bought on ${yearStart(s.startYear)}?`,
      `${s.owner} put ${s.asset.a} into use on ${yearStart(s.startYear)}. Work out the amount at which it is shown on ${end}, after that year’s depreciation.`,
    ]);
    const common = { hints: ['Count the financial years from the date of purchase to the date asked.', 'Book value is cost less all depreciation charged so far.'] };
    if (rng.bool()) {
      const life = rng.int(Math.max(5, n + 1), 10);
      const cost = rng.step(50000, 2000000, 10000);
      const residual = residualFor(rng, cost, life);
      if (residual === null) return null;
      const lines = schedule({ cost, residual, lifeYears: life, purchasedMonth: 12 }, 'slm', n);
      const annual = lines[0]?.depreciation ?? NaN;
      const book = lines.at(-1)?.closing ?? NaN;
      return numericBody({
        prompt: rich(ask, [table(['Cost', 'Residual value', 'Useful life'], [[rupees(cost), residualCell(residual), years(life)]])]),
        conventions: [SLM, PUT_TO_USE, FY_END, 'A full year of depreciation is charged in every year.', WHOLE_RUPEES],
        ...common,
        working: [
          { title: 'Yearly charge', text: `(${rupees(cost)} - ${rupees(residual)}) / ${life} = ${rupees(annual)}` },
          { title: `${n} years of depreciation`, text: `${rupees(annual)} × ${n} = ${rupees(annual * n)}` },
          { title: 'Book value', text: `${rupees(cost)} - ${rupees(annual * n)} = ${rupees(book)}` },
        ],
        explanation: `After ${n} years of ${rupees(annual)} each, the book value is ${rupees(cost)} - ${rupees(annual * n)} = ${rupees(book)}.`,
        answer: book,
        errors: [
          err(cost - (n * cost) / life, 'Ignored the residual value in the yearly charge.', 'The yearly charge is cost less residual value, divided by the life.', true),
          err(annual * n, 'Gave the total depreciation instead of the book value.', 'Book value is what remains: cost less the depreciation charged so far.'),
          err(cost - annual * (n - 1), 'Charged one year too few.', `Count every financial year from ${yearStart(s.startYear)} to ${end}: there are ${n}.`),
          err(book - residual, 'Deducted the residual value as well.', 'The residual value is not written off; it is what should remain at the end of the life.'),
        ],
      });
    }
    const rate = rng.pick(WDV_RATES);
    const f = 1 - rate / 100;
    const cost = costFor(rng, range(0, n).map((j) => f ** j * (rate / 100)));
    if (cost === null) return null;
    const lines = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: 12 }, 'wdv', n);
    const book = lines.at(-1)?.closing ?? NaN;
    return numericBody({
      prompt: rich(ask, [table(['Cost', 'Rate (written-down value)'], [[rupees(cost), `${rate}%`]])]),
      conventions: [wdvConvention(rate), PUT_TO_USE, FY_END, 'A full year of depreciation is charged in every year.', WHOLE_RUPEES],
      ...common,
      working: lines.map((l) => ({ title: `Year ${l.year}`, text: `${rupees(l.opening + l.addition)} × ${rate}% = ${rupees(l.depreciation)}; book value ${rupees(l.closing)}` })),
      explanation: `Each year the rate is applied to the book value at the start of that year; after ${n} years the book value is ${rupees(book)}.`,
      answer: book,
      errors: [
        err(cost * (1 - (n * rate) / 100), 'Charged the rate on the original cost every year.', 'On the written-down value method each year’s rate applies to the falling book value, not to the cost.', true),
        err(cost - book, 'Gave the total depreciation instead of the book value.', 'Book value is what remains after the depreciation, not the depreciation itself.'),
        err(cost * f ** (n - 1), 'Charged one year too few.', `Count every financial year from ${yearStart(s.startYear)} to ${end}: there are ${n}.`),
        err(cost * f ** (n + 1), 'Charged one year too many.', `Count every financial year from ${yearStart(s.startYear)} to ${end}: there are ${n}.`),
      ],
    });
  },
  verify(q) {
    const n = yearIn(/31 March (\d{4})/.exec(q.prompt.text)?.[0] ?? '') - yearIn(/1 April (\d{4})/.exec(q.prompt.text)?.[0] ?? '');
    if (!(n >= 2 && n <= 4)) return false;
    const head = q.prompt.tables?.[0]?.head ?? [];
    if (head.length === 3) {
      const [cost, residual, life] = nums(q);
      if (cost === undefined || residual === undefined || life === undefined) return false;
      // Remaining-life route: the residual value plus the depreciation still to come.
      return near(q.answer, residual + ((life - n) * (cost - residual)) / life);
    }
    const [cost, rate] = nums(q);
    if (cost === undefined || rate === undefined) return false;
    return near(q.answer, cost * (1 - rate / 100) ** n);
  },
};

// ---------------------------------------------------------------- c3: part-year charges

export const prorataPurchaseTemplate: Template<NumericQuestion> = {
  ...meta('A09.prorata-purchase', 'c3', 'medium', 3),
  generate(rng) {
    const s = assetScenario(rng);
    const i = rng.int(1, 11);
    const m = 12 - i;
    const date = firstOf(s.startYear, i);
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${date} and started using it the same day. Find the depreciation for the year ending ${yearEnd(s.startYear)}.`,
      `On ${date}, ${s.owner} ${isVehicle(s.asset) ? 'took delivery of' : 'installed'} ${s.asset.a}, ready for use that day. How much depreciation is charged for the year ending ${yearEnd(s.startYear)}?`,
      `Work out the depreciation that ${s.owner} charges for the year ending ${yearEnd(s.startYear)} on ${s.asset.a} bought and put to use on ${date}.`,
    ]);
    const slm = rng.bool();
    let cost: number;
    let residual = 0;
    let rate = 0;
    let life = 0;
    if (slm) {
      life = rng.int(4, 10);
      cost = rng.step(50000, 2000000, 10000);
      const r = residualFor(rng, cost, life, m);
      if (r === null) return null;
      residual = r;
    } else {
      rate = rng.pick(WDV_RATES);
      const c = costFor(rng, [(rate * m) / 1200]);
      if (c === null) return null;
      cost = c;
    }
    const asset = slm ? { cost, residual, lifeYears: life, purchasedMonth: m } : { cost, residual: 0, ratePct: rate, purchasedMonth: m };
    const charge = schedule(asset, slm ? 'slm' : 'wdv', 1)[0]?.depreciation ?? NaN;
    const annual = slm ? slmAnnual(cost, residual, life) : wdvAnnual(cost, rate);
    const errors = [
      err(annual, 'Charged a full year’s depreciation.', `The asset was in use for only ${months(m)} of this year, so charge ${m}/12 of the yearly amount.`, true),
      err((annual * (m - 1)) / 12, 'Left out the month of purchase.', 'The asset was bought on the first day of the month, so that month counts as a month in use.'),
      err((annual * i) / 12, 'Charged for the months before the purchase.', 'Count the months from the date of purchase to 31 March, not from 1 April to the purchase.'),
      ...(i <= 8
        ? [err((annual * (9 - i)) / 12, 'Counted the months only to 31 December.', 'The financial year ends on 31 March, so count the months up to 31 March.')]
        : []),
      ...(slm ? [err(((cost / life) * m) / 12, 'Ignored the residual value.', 'The yearly straight-line charge is cost less residual value, divided by the life.')] : []),
    ];
    return numericBody({
      prompt: rich(
        text,
        slm
          ? [table(['Date of purchase', 'Cost', 'Residual value', 'Useful life'], [[date, rupees(cost), residualCell(residual), years(life)]])]
          : [table(['Date of purchase', 'Cost', 'Rate (written-down value)'], [[date, rupees(cost), `${rate}%`]])],
      ),
      conventions: [slm ? SLM : wdvConvention(rate), MONTHS_IN_USE, FY_END, WHOLE_RUPEES],
      hints: [`Count the months from ${date} to ${yearEnd(s.startYear)}.`, 'Work out a full year’s charge, then take the fraction for the months in use.'],
      working: [
        { title: 'Full-year charge', text: slm ? `(${rupees(cost)} - ${rupees(residual)}) / ${life} = ${rupees(annual)}` : `${rupees(cost)} × ${rate}% = ${rupees(annual)}` },
        { title: 'Months in use', text: `${date} to ${yearEnd(s.startYear)} = ${months(m)}` },
        { title: 'Charge for the year', text: `${rupees(annual)} × ${m}/12 = ${rupees(charge)}` },
      ],
      explanation: `A full year’s charge would be ${rupees(annual)}; the asset was used for ${months(m)}, so the charge is ${rupees(annual)} × ${m}/12 = ${rupees(charge)}.`,
      answer: charge,
      errors,
    });
  },
  verify(q) {
    const row = cells(q);
    const m = 12 - monthIndexIn(row[0] ?? '');
    const [, cost, third, life] = nums(q);
    if (cost === undefined || third === undefined || !(m >= 1 && m <= 11)) return false;
    // Monthly route: one month's charge times the months in use.
    const monthly = row.length === 4 && life !== undefined ? (cost - third) / (life * 12) : (cost * third) / 100 / 12;
    return near(q.answer, monthly * m);
  },
};

export const prorataTwoAssetsTemplate: Template<NumericQuestion> = {
  ...meta('A09.prorata-two-assets', 'c3', 'complex', 2),
  generate(rng) {
    const s = assetScenario(rng);
    const y = s.startYear;
    const i = rng.int(1, 10);
    const m = 12 - i;
    const rate = rng.pick(WDV_RATES);
    const wdv = rng.bool();
    const costA = rng.step(50000, 1000000, 10000);
    const priceB = rng.step(50000, 1000000, 10000);
    const install = pickWhere(rng, range(Math.ceil(priceB / 50000) * 1000, Math.floor((priceB * 0.06) / 1000) * 1000, 1000), (x) =>
      isWhole(((priceB + x) * rate * m) / 1200),
    );
    if (install === null) return null;
    const upkeep = rng.step(Math.max(1000, Math.round(costA / 100 / 500) * 500), Math.max(1500, Math.round((costA * 3) / 100 / 500) * 500), 500);
    const costB = priceB + install;
    // The extra charge paid on the second asset: installation for plant and equipment, registration or carriage for vehicles.
    const charge = ledgerOf(s.other).charge;
    const method = wdv ? 'wdv' : 'slm';
    const depA = schedule({ cost: costA, residual: 0, ratePct: rate, purchasedMonth: 12 }, method, 1)[0]?.depreciation ?? NaN;
    const depB = schedule({ cost: costB, residual: 0, ratePct: rate, purchasedMonth: m }, method, 1)[0]?.depreciation ?? NaN;
    const total = depA + depB;
    const A = capital(s.asset.the);
    const B = capital(s.other.the);
    const text = rng.pick([
      `During ${fyLabel(y)}, ${s.owner} bought the two assets below. A maintenance contract for the ${s.asset.the} cost ${rupees(upkeep)} for the year. Find the total depreciation for the year ending ${yearEnd(y)}.`,
      `${s.owner} added two assets in the year ending ${yearEnd(y)}, as shown below. The business also paid ${rupees(upkeep)} for servicing the ${s.asset.the} during the year. What is the total depreciation on the two assets for that year?`,
      `The asset purchases of ${s.owner} for the year ending ${yearEnd(y)} are listed below. In addition, ${rupees(upkeep)} was spent on routine upkeep of the ${s.asset.the}. Calculate the depreciation to be charged on the two assets for the year.`,
    ]);
    return numericBody({
      prompt: rich(text, [
        table(
          ['Asset', 'Date bought and put to use', 'Price', capital(charge)],
          [
            [A, firstOf(y, 0), rupees(costA), 'Nil'],
            [B, firstOf(y, i), rupees(priceB), rupees(install)],
          ],
        ),
      ]),
      conventions: [wdv ? wdvConvention(rate) : slmRateConvention(rate), MONTHS_IN_USE, FY_END, WHOLE_RUPEES],
      hints: [`${capital(charge)} paid to bring an asset into use are part of its cost.`, `The ${s.other.the} was in use for only part of the year.`, 'Upkeep and servicing are expenses of the year, not part of cost.'],
      working: [
        { title: A, text: `${rupees(costA)} × ${rate}% = ${rupees(depA)} (12 months)` },
        { title: `${B}: cost`, text: `${rupees(priceB)} + ${rupees(install)} = ${rupees(costB)}` },
        { title: `${B}: charge`, text: `${rupees(costB)} × ${rate}% × ${m}/12 = ${rupees(depB)}` },
        { title: 'Total', text: `${rupees(depA)} + ${rupees(depB)} = ${rupees(total)}` },
      ],
      explanation: `The ${s.asset.the} carries a full year’s charge of ${rupees(depA)}. The ${s.other.the} costs ${rupees(costB)} including ${charge} and was used for ${months(m)}, so its charge is ${rupees(depB)}. Total ${rupees(total)}. The upkeep is a revenue expense.`,
      answer: total,
      errors: [
        err(depA + (costB * rate) / 100, `Charged a full year on the ${s.other.the}.`, `It was in use only from ${firstOf(y, i)}, so it carries ${m}/12 of a year’s charge.`, true),
        err(depA + (priceB * rate * m) / 1200, `Left out the ${charge}.`, `The ${charge} are paid to bring the asset into use, so they are part of its cost.`),
        err(((costA + upkeep) * rate) / 100 + depB, 'Added the upkeep to the cost.', 'Servicing keeps the asset running; it is a revenue expense of the year.'),
        err(depA + (costB * rate * (m - 1)) / 1200, 'Left out the month of purchase.', 'The asset was bought on the first day of the month, so that month counts.'),
      ],
    });
  },
  verify(q) {
    const rate = Number(/(\d+)% /.exec(q.conventions[0] ?? '')?.[1]);
    if (!(rate > 0)) return false;
    let total = 0;
    for (const r of [0, 1]) {
      const row = cells(q, r);
      const [, , price, install] = nums(q, r);
      if (price === undefined || install === undefined) return false;
      total += ((price + install) * rate) / 100 / 12 * (12 - monthIndexIn(row[1] ?? ''));
    }
    return near(q.answer, total);
  },
};

// ---------------------------------------------------------------- c1: residual

export const residualFromChargeTemplate: Template<NumericQuestion> = {
  ...meta('A09.residual-from-charge', 'c1', 'medium'),
  generate(rng) {
    const s = assetScenario(rng);
    const life = rng.int(4, 10);
    const cost = rng.step(50000, 2000000, 10000);
    const residual = residualFor(rng, cost, life);
    if (residual === null) return null;
    const annual = slmAnnual(cost, residual, life);
    const text = rng.pick([
      `${s.owner} charges straight-line depreciation on ${s.asset.a}. Using the figures below, find the residual value that has been assumed.`,
      `The yearly depreciation on ${s.asset.a} of ${s.owner} is shown below. What residual value must the business expect at the end of the useful life?`,
      `${s.owner} writes off the same amount on ${s.asset.a} every year. From the details below, work out the residual value built into that charge.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Cost', 'Yearly depreciation', 'Useful life'], [[rupees(cost), rupees(annual), years(life)]])]),
      conventions: [SLM, FY_END, WHOLE_RUPEES],
      hints: ['Total depreciation over the life is the yearly charge times the number of years.', 'Whatever is not written off by the end of the life is the residual value.'],
      working: [
        { title: 'Written off over the life', text: `${rupees(annual)} × ${life} = ${rupees(annual * life)}` },
        { title: 'Residual value', text: `${rupees(cost)} - ${rupees(annual * life)} = ${rupees(residual)}` },
      ],
      explanation: `Over ${years(life)} the business writes off ${rupees(annual * life)}, so ${rupees(cost)} - ${rupees(annual * life)} = ${rupees(residual)} is the expected residual value.`,
      answer: residual,
      errors: [
        err(annual * life, 'Gave the total depreciation over the life.', 'That is the amount written off; the residual value is what is left of the cost after it.', true),
        err(cost - annual, 'Took only one year’s charge off the cost.', 'The residual value is what remains at the end of the whole life, after every year’s charge.'),
        err(cost / life - annual, 'Worked out a residual value per year.', 'The residual value is a single amount at the end of the life; it is not divided by the years.'),
        err(cost - annual * (life - 1), 'Charged one year too few.', `The charge is made in each of the ${life} years.`),
      ],
    });
  },
  verify(q) {
    const [cost, annual, life] = nums(q);
    if (cost === undefined || annual === undefined || life === undefined) return false;
    // Year-by-year: what remains after the yearly charge has been made for every year.
    let book = cost;
    for (let y = 0; y < life; y++) book -= annual;
    return near(book, q.answer) && near(slmAnnual(cost, q.answer, life), annual);
  },
};

// ---------------------------------------------------------------- c4: disposal

export const disposalSlmProfitTemplate: Template<NumericQuestion> = {
  ...meta('A09.disposal-slm-profit', 'c4', 'medium', 2),
  generate(rng) {
    const s = assetScenario(rng);
    const life = rng.int(5, 10);
    const k = rng.int(2, Math.min(6, life - 1));
    s.startYear = startBy(s.startYear, k);
    const cost = rng.step(50000, 2000000, 10000);
    const residual = residualFor(rng, cost, life);
    if (residual === null) return null;
    const asset = { cost, residual, lifeYears: life, purchasedMonth: 12 };
    const book = disposal(asset, 'slm', k, 0, 0, false).bookValueAtSale;
    const proceeds = cappedProceeds(rng, book, cost, 0.75, 1.25, 50);
    if (proceeds <= 0 || proceeds === book || proceeds >= 0.9 * cost) return null;
    const result = disposal(asset, 'slm', k, 0, proceeds, false).profitOrLoss;
    const annual = slmAnnual(cost, residual, life);
    const sold = yearEnd(s.startYear + k - 1);
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${yearStart(s.startYear)} and sold it on ${sold}, after charging depreciation for that year. Find the profit or loss on the sale.`,
      `On ${sold}, ${s.owner} sold the ${s.asset.the} it had bought on ${yearStart(s.startYear)}. Depreciation for the year of sale had already been charged. What is the profit or loss on sale?`,
      `The ${s.asset.the} of ${s.owner}, bought on ${yearStart(s.startYear)}, was sold on ${sold} once that year’s depreciation had been charged. Work out the profit or loss on the sale.`,
    ]);
    return numericBody({
      prompt: rich(text, [
        table(
          ['Cost', 'Residual value', 'Useful life', 'Years used before sale', 'Sale proceeds'],
          [[rupees(cost), residualCell(residual), years(life), years(k), rupees(proceeds)]],
        ),
      ]),
      conventions: [SLM, PUT_TO_USE, FY_END, 'A full year of depreciation is charged in every year, including the year of sale.', SIGNED_RESULT, WHOLE_RUPEES],
      hints: ['Find the book value on the date of sale: cost less depreciation to date.', 'Compare the sale proceeds with that book value.'],
      working: [
        { title: 'Yearly charge', text: `(${rupees(cost)} - ${rupees(residual)}) / ${life} = ${rupees(annual)}` },
        { title: 'Book value at sale', text: `${rupees(cost)} - ${rupees(annual)} × ${k} = ${rupees(book)}` },
        { title: 'Result', text: `${rupees(proceeds)} - ${rupees(book)} = ${profitOrLoss(result)}` },
      ],
      explanation: `The book value on the date of sale is ${rupees(book)}. Sale proceeds of ${rupees(proceeds)} give a ${result > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(result))}.`,
      answer: result,
      display: profitOrLoss(result),
      errors: [
        err(proceeds - cost, 'Compared the sale proceeds with the original cost.', 'Profit or loss is measured against the book value on the date of sale, which is cost less depreciation to date.', true),
        err(proceeds - (book + annual), 'Left out the depreciation for the year of sale.', 'The question says that year’s depreciation was charged before the sale.'),
        err(proceeds - (cost - (k * cost) / life), 'Ignored the residual value in the yearly charge.', 'The yearly charge is cost less residual value, divided by the life.'),
        err(book - proceeds, 'Reversed the sign of the result.', 'Proceeds above book value give a profit (positive); proceeds below book value give a loss (negative).'),
      ],
    });
  },
  verify(q) {
    const [cost, residual, life, k, proceeds] = nums(q);
    if (cost === undefined || residual === undefined || life === undefined || k === undefined || proceeds === undefined) return false;
    // Remaining-life route: the book value is the residual plus the years of charge still to come.
    const book = residual + ((life - k) * (cost - residual)) / life;
    return near(q.answer, proceeds - book) && q.display === profitOrLoss(q.answer);
  },
};

const PURCHASE_MONTHS = [0, 3, 6, 9] as const; // April, July, October, January
const SALE_MONTHS = [2, 5, 8] as const; // ends of June, September, December

export const disposalWdvProrataTemplate: Template<NumericQuestion> = {
  ...meta('A09.disposal-wdv-prorata', 'c4', 'complex', 3),
  generate(rng) {
    const s = assetScenario(rng);
    const combos = rng.shuffle(
      WDV_RATES.flatMap((rate) => PURCHASE_MONTHS.flatMap((i1) => [1, 2, 3].flatMap((h) => SALE_MONTHS.map((js) => ({ rate, i1, h, js }))))),
    );
    // Pick a combination whose every yearly charge is a whole rupee for some cost in range.
    const grainOf = ({ rate, i1, h, js }: (typeof combos)[0]) => {
      const r = rate / 100;
      const f1 = 1 - (r * (12 - i1)) / 12;
      const factors = [(r * (12 - i1)) / 12, ...range(0, h - 2).map((j) => f1 * (1 - r) ** j * r), f1 * (1 - r) ** (h - 1) * ((r * (js + 1)) / 12)];
      return { factors, grain: costGrain(factors, 1000000) };
    };
    const pick = combos.find((c) => grainOf(c).grain !== null);
    if (pick === undefined) return null;
    const { rate, i1, h, js } = pick;
    const cost = costFor(rng, grainOf(pick).factors, 100000, 2000000);
    if (cost === null) return null;
    const m1 = 12 - i1;
    const ms = js + 1;
    const asset = { cost, residual: 0, ratePct: rate, purchasedMonth: m1 };
    const lines = schedule(asset, 'wdv', h);
    const bookStart = lines.at(-1)?.closing ?? cost;
    const atSale = disposal(asset, 'wdv', h, ms, 0, true);
    const book = atSale.bookValueAtSale;
    const proceeds = cappedProceeds(rng, book, cost, 0.7, 1.15, 45);
    if (proceeds <= 0 || proceeds === book || proceeds >= 0.9 * cost) return null;
    const result = proceeds - book;
    const install = rng.step(Math.max(2000, Math.round(cost / 40 / 1000) * 1000), Math.max(3000, Math.round(cost / 12 / 1000) * 1000), 1000);
    const bought = firstOf(s.startYear, i1);
    const sold = endOf(s.startYear + h, js);
    // Installation charges for plant and equipment; registration or carriage charges for vehicles.
    const charge = ledgerOf(s.asset).charge;
    const f = 1 - rate / 100;
    const f1 = 1 - (rate * m1) / 1200;
    const fs = 1 - (rate * ms) / 1200;
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${bought}, put it to use the same day, and sold it on ${sold}. The cost shown includes ${charge} of ${rupees(install)}, already debited to the asset account. Find the profit or loss on the sale.`,
      `On ${sold}, ${s.owner} sold the ${s.asset.the} it had bought and put to use on ${bought}. Its recorded cost already includes ${rupees(install)} paid as ${charge}. What is the profit or loss on sale?`,
      `The ${s.asset.the} of ${s.owner}, bought and put to use on ${bought}, was sold on ${sold}. ${capital(charge)} of ${rupees(install)} were added to its cost when it was bought. Work out the profit or loss on the sale.`,
    ]);
    return numericBody({
      prompt: rich(text, [
        table(['Date bought and put to use', `Cost (including ${charge})`, 'Date of sale', 'Sale proceeds'], [[bought, rupees(cost), sold, rupees(proceeds)]]),
      ]),
      conventions: [wdvConvention(rate), MONTHS_IN_USE, 'Depreciation is charged up to the date of sale in the year of sale.', FY_END, SIGNED_RESULT, WHOLE_RUPEES],
      hints: [`The ${charge} are already in the cost; do not add them again.`, 'Charge depreciation for the months in use in the first year and in the year of sale.', 'Compare the proceeds with the book value on the date of sale.'],
      working: [
        ...lines.map((l) => ({
          title: `Year ending ${yearEnd(s.startYear + l.year - 1)}`,
          text: `${rupees(l.opening + l.addition)} × ${rate}%${l.year === 1 && m1 < 12 ? ` × ${m1}/12` : ''} = ${rupees(l.depreciation)}; book value ${rupees(l.closing)}`,
        })),
        { title: `To ${sold}`, text: `${rupees(bookStart)} × ${rate}% × ${ms}/12 = ${rupees(atSale.depreciationToSale)}; book value ${rupees(book)}` },
        { title: 'Result', text: `${rupees(proceeds)} - ${rupees(book)} = ${profitOrLoss(result)}` },
      ],
      explanation: `After depreciation up to the date of sale, the book value is ${rupees(book)}. Proceeds of ${rupees(proceeds)} give a ${result > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(result))}.`,
      answer: result,
      display: profitOrLoss(result),
      errors: [
        err(proceeds - cost, 'Compared the sale proceeds with the original cost.', 'Profit or loss is measured against the book value on the date of sale, cost less depreciation to date.', true),
        err(proceeds - bookStart, 'Charged no depreciation for the year of sale.', `The asset was used for ${months(ms)} of the year of sale, so it carries depreciation for those months.`),
        err(proceeds - bookStart * f, 'Charged a full year in the year of sale.', `Only the ${months(ms)} up to ${sold} are charged.`),
        ...(m1 < 12 ? [err(proceeds - cost * f ** h * fs, 'Charged a full year in the year of purchase.', `The asset was used for only ${months(m1)} of its first year.`)] : []),
        err(proceeds - (cost + install) * f1 * f ** (h - 1) * fs, `Added the ${charge} again.`, `The cost shown already includes the ${charge}, so adding them again counts them twice.`),
        err(book - proceeds, 'Reversed the sign of the result.', 'Proceeds above book value give a profit (positive); proceeds below give a loss (negative).'),
      ],
    });
  },
  verify(q) {
    const rate = Number(/at (\d+)% a year/.exec(q.conventions[0] ?? '')?.[1]);
    const [bought, , sold] = cells(q);
    const [, cost, , proceeds] = nums(q);
    if (!(rate > 0) || bought === undefined || sold === undefined || cost === undefined || proceeds === undefined) return false;
    // Walk the financial years one by one, charging month by month.
    let book = cost;
    for (let fy = fyOf(bought); fy <= fyOf(sold); fy++) {
      const from = fy === fyOf(bought) ? monthIndexIn(bought) : 0;
      const to = fy === fyOf(sold) ? monthIndexIn(sold) + 1 : 12;
      book -= (book * rate) / 100 / 12 * (to - from);
    }
    return near(q.answer, proceeds - book);
  },
};

// ---------------------------------------------------------------- c5: change of method or life

export const changeMethodProspectiveTemplate: Template<NumericQuestion> = {
  ...meta('A09.change-method-prospective', 'c5', 'complex', 2),
  generate(rng) {
    const s = assetScenario(rng);
    const n = rng.int(3, 8);
    // Yearly charges in whole rupees and a book value in whole hundreds, so a residual in hundreds always fits.
    const factorsOf = (rate: number, k: number) => {
      const f = 1 - rate / 100;
      return [...range(0, k - 1).map((j) => f ** j * (rate / 100)), f ** k / 100];
    };
    const combo = rng.shuffle(WDV_RATES.flatMap((rate) => [2, 3].map((k) => ({ rate, k })))).find((c) => costGrain(factorsOf(c.rate, c.k), 1000000) !== null);
    if (combo === undefined) return null;
    const { rate, k } = combo;
    const cost = costFor(rng, factorsOf(rate, k), 100000);
    if (cost === null) return null;
    const lines = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: 12 }, 'wdv', k);
    const book = lines.at(-1)?.closing ?? NaN;
    const residual = pickWhere(rng, range(0, Math.min(cost / 10, book / 4), 100), (r) => isWhole((book - r) / n));
    if (residual === null) return null;
    const charge = changeOfMethodProspective(book, 'slm', { remainingLife: n, residual });
    const from = yearStart(s.startYear + k);
    // With no residual value the table shows 'Nil', so the working divides the book value alone.
    const spread = residual === 0 ? `${rupees(book)} / ${n}` : `(${rupees(book)} - ${rupees(residual)}) / ${n}`;
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${yearStart(s.startYear)} for the cost below and charged depreciation at ${rate}% a year on the written-down value method. From ${from}, the business decides that the straight-line method better reflects how the asset is used. When bought, its total useful life was estimated at ${years(k + n)}. Find the depreciation for the year ending ${yearEnd(s.startYear + k)}.`,
      `${s.owner} has depreciated its ${s.asset.the}, bought on ${yearStart(s.startYear)}, at ${rate}% a year on the written-down value method. With effect from ${from} it moves to the straight-line method because the benefits are now being used up evenly. The original estimate of total useful life was ${years(k + n)}. How much depreciation is charged for the year ending ${yearEnd(s.startYear + k)}?`,
      `On ${from}, ${s.owner} changes the depreciation method for ${s.asset.a} (bought on ${yearStart(s.startYear)}) from written-down value at ${rate}% a year to straight-line. The ${s.asset.the} was expected to last ${years(k + n)} in total. Work out the depreciation for the year ending ${yearEnd(s.startYear + k)}.`,
    ]);
    return numericBody({
      prompt: rich(text, [
        table(['Cost', 'Years on written-down value', 'Remaining useful life from the change', 'Residual value'], [[rupees(cost), years(k), years(n), residualCell(residual)]]),
      ]),
      conventions: [PROSPECTIVE, PUT_TO_USE, 'Depreciation is charged for a full year in every year.', FY_END, WHOLE_RUPEES],
      hints: ['Find the book value on the date of the change by running the written-down value method up to that date.', 'Spread that book value, less the residual value, over the remaining useful life.'],
      working: [
        ...lines.map((l) => ({ title: `Year ending ${yearEnd(s.startYear + l.year - 1)}`, text: `${rupees(l.opening + l.addition)} × ${rate}% = ${rupees(l.depreciation)}; book value ${rupees(l.closing)}` })),
        { title: 'Straight-line from the change', text: `${spread} = ${rupees(charge)}` },
      ],
      explanation: `The book value on ${from} is ${rupees(book)}. Applied prospectively, the straight-line charge is ${spread} = ${rupees(charge)} a year.`,
      answer: charge,
      errors: [
        err((cost - residual) / n, 'Spread the original cost instead of the book value.', 'The change starts from the book value on the date of change; the depreciation already charged stays as it is.', true),
        err((book - residual) / (k + n), 'Used the total useful life instead of the remaining life.', `Only the ${years(n)} left from the date of change are available to absorb the book value.`),
        err(book / n, 'Ignored the residual value.', 'The amount to spread is the book value less the expected residual value.'),
        err((book * rate) / 100, 'Carried on with the written-down value method.', 'The business has changed to the straight-line method from the date of change.'),
      ],
    });
  },
  verify(q) {
    const [cost, k, n, residual] = nums(q);
    const rate = Number(/at (\d+)% a year/.exec(q.prompt.text)?.[1]);
    if (cost === undefined || k === undefined || n === undefined || residual === undefined || !(rate > 0)) return false;
    // Closed-form book value on the date of change; the new charge must use it up over the remaining life.
    const book = cost * (1 - rate / 100) ** k;
    return near(q.answer * n + residual, book);
  },
};

export const revisedLifeTemplate: Template<NumericQuestion> = {
  ...meta('A09.revised-life', 'c5', 'complex', 2),
  generate(rng) {
    const s = assetScenario(rng);
    const life = rng.int(6, 10);
    const k = rng.int(2, Math.min(4, life - 2));
    s.startYear = startBy(s.startYear, k + 1);
    const left = life - k;
    // A technical review moves the remaining life by at most three years either way; the revised total stays within 12 years.
    const n = rng.pick(range(Math.max(2, left - 3), Math.min(12 - k, left + 3)).filter((x) => x !== left));
    const cost = rng.step(100000, 2000000, 10000);
    const residual = pickWhere(rng, range(1000, cost / 10, 1000), (r) => isWhole((cost - r) / life) && isWhole((((cost - r) / life) * left) / n));
    if (residual === null) return null;
    const annual = slmAnnual(cost, residual, life);
    const lines = schedule({ cost, residual, lifeYears: life, purchasedMonth: 12 }, 'slm', k);
    const book = lines.at(-1)?.closing ?? NaN;
    const charge = revisedLifeCharge(book, residual, n);
    const from = yearStart(s.startYear + k);
    const finding = n < left ? `can be used for only ${n} more years` : `will last for another ${n} years`;
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} on ${yearStart(s.startYear)} and has depreciated it on the straight-line method. On ${from}, a technical review finds that the ${s.asset.the} ${finding}. The residual value estimate is unchanged. Find the depreciation for the year ending ${yearEnd(s.startYear + k)}.`,
      `On ${from}, ${s.owner} revises the useful life of its ${s.asset.the} (bought on ${yearStart(s.startYear)}): it ${finding}. The expected residual value stays the same. What depreciation is charged for the year ending ${yearEnd(s.startYear + k)}?`,
      `The ${s.asset.the} of ${s.owner}, bought on ${yearStart(s.startYear)}, is depreciated on the straight-line method. A review on ${from} concludes that it ${finding}, with no change in residual value. Calculate the depreciation for the year ending ${yearEnd(s.startYear + k)}.`,
    ]);
    return numericBody({
      prompt: rich(text, [
        table(
          ['Cost', 'Residual value', 'Original useful life', 'Years used before the review', 'Revised remaining life'],
          [[rupees(cost), rupees(residual), years(life), years(k), years(n)]],
        ),
      ]),
      conventions: [SLM, PUT_TO_USE, 'A revised estimate of useful life is applied prospectively from the date of revision, as per AS 10.', FY_END, WHOLE_RUPEES],
      hints: ['Find the book value on the date of the review using the original estimate.', 'Spread that book value, less the residual value, over the revised remaining life.'],
      working: [
        { title: 'Original yearly charge', text: `(${rupees(cost)} - ${rupees(residual)}) / ${life} = ${rupees(annual)}` },
        { title: `Book value on ${from}`, text: `${rupees(cost)} - ${rupees(annual)} × ${k} = ${rupees(book)}` },
        { title: 'Revised charge', text: `(${rupees(book)} - ${rupees(residual)}) / ${n} = ${rupees(charge)}` },
      ],
      explanation: `A change in useful life is a change in estimate, so the book value of ${rupees(book)} on ${from}, less the residual value, is spread over the ${years(n)} left: ${rupees(charge)} a year.`,
      answer: charge,
      errors: [
        err((cost - residual) / (k + n), 'Spread the original depreciable amount over the revised total life.', 'The revision works forward from the book value on the date of review; earlier charges are not reworked.', true),
        err(annual, 'Kept the original yearly charge.', 'Once the life is revised, the remaining depreciable amount is spread over the revised remaining life.'),
        err((book - residual) / (k + n), 'Divided by the revised total life instead of the remaining life.', `Only the ${years(n)} still to come absorb the remaining amount.`),
        err(book / n, 'Ignored the residual value.', 'The amount to spread is the book value less the residual value.'),
      ],
    });
  },
  verify(q) {
    const [cost, residual, life, k, n] = nums(q);
    if (cost === undefined || residual === undefined || life === undefined || k === undefined || n === undefined) return false;
    // Year-by-year with the original charge, then the revised charge must use up the rest exactly.
    let book = cost;
    for (let y = 0; y < k; y++) book -= (cost - residual) / life;
    return near(q.answer * n, book - residual);
  },
};

// ---------------------------------------------------------------- c6: intangibles

const INTANGIBLES = [
  // A patent runs for 20 years from filing, so the protection left on a bought patent is kept below that.
  { a: 'a patent for a packaging process', legal: 'The patent has legal protection remaining for', short: 'patent', maxLegal: 16 },
  { a: 'a licence to use a manufacturing process', legal: 'The licence agreement runs for', short: 'licence', maxLegal: 20 },
  { a: 'an accounting software licence', legal: 'The vendor’s licence term is', short: 'software licence', maxLegal: 15 },
  { a: 'the right to use a set of training videos', legal: 'The right was assigned to the business for', short: 'right', maxLegal: 15 },
  { a: 'a franchise to run a branded outlet', legal: 'The franchise agreement runs for', short: 'franchise', maxLegal: 20 },
] as const;

export const amortiseIntangibleTemplate: Template<NumericQuestion> = {
  ...meta('A09.amortise-intangible', 'c6', 'easy', 2),
  generate(rng) {
    const s = assetScenario(rng);
    const item = rng.pick(INTANGIBLES);
    const life = rng.int(4, 10);
    const legal = rng.int(life + 2, Math.max(life + 2, item.maxLegal));
    const cost = costFor(rng, [1 / life]);
    if (cost === null) return null;
    const charge = amortisation(cost, life);
    const text = rng.pick([
      `${s.owner} acquired ${item.a} on ${yearStart(s.startYear)}. ${item.legal} ${years(legal)}, but the business expects to benefit from it for only ${years(life)}. Find the amortisation for the year ending ${yearEnd(s.startYear)}.`,
      `On ${yearStart(s.startYear)}, ${s.owner} paid for ${item.a}, available for use from that day. ${item.legal} ${years(legal)}; the business expects it to be useful for ${years(life)}. How much amortisation is charged for the year ending ${yearEnd(s.startYear)}?`,
      `${s.owner} records ${item.a}, acquired on ${yearStart(s.startYear)}, at the cost below. ${item.legal} ${years(legal)}, while its expected useful life to the business is ${years(life)}. Work out the amortisation for the year ending ${yearEnd(s.startYear)}.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Cost', 'Legal or contract period', 'Expected useful life'], [[rupees(cost), years(legal), years(life)]])]),
      conventions: ['Amortisation is charged on the straight-line basis with no residual value, as per AS 26.', FY_END, WHOLE_RUPEES],
      hints: ['An intangible asset is amortised over its useful life.', 'When the useful life is shorter than the legal period, the shorter useful life is used.'],
      working: [{ title: 'Spread over the useful life', text: `${rupees(cost)} / ${life} = ${rupees(charge)}` }],
      explanation: `The ${item.short} is amortised over the ${years(life)} the business expects to benefit, not the longer legal period: ${rupees(cost)} / ${life} = ${rupees(charge)}.`,
      answer: charge,
      errors: [
        err(cost / legal, 'Amortised over the legal period.', 'AS 26 spreads the cost over the useful life, which here is shorter than the legal period.', true),
        err(cost, 'Wrote off the whole cost in one year.', 'An intangible asset that benefits several years is amortised over those years.'),
        err(0, 'Charged no amortisation.', 'Intangible assets with a finite useful life are amortised, just as tangible assets are depreciated.'),
      ],
    });
  },
  verify(q) {
    const [cost, legal, life] = nums(q);
    if (cost === undefined || legal === undefined || life === undefined) return false;
    let left = cost;
    for (let y = 0; y < life; y++) left -= q.answer;
    return near(left, 0) && life < legal;
  },
};

// ---------------------------------------------------------------- c3: three assets

export const totalDepMixedAssetsTemplate: Template<NumericQuestion> = {
  ...meta('A09.total-dep-mixed-assets', 'c3', 'complex'),
  generate(rng) {
    const s = assetScenario(rng);
    const y = s.startYear + 3;
    // Asset A: straight-line with life and residual, bought kA years ago.
    const kA = rng.int(1, 3);
    const lifeA = rng.int(5, 10);
    const costA = rng.step(100000, 1500000, 10000);
    const resA = residualFor(rng, costA, lifeA);
    if (resA === null) return null;
    const depA = slmAnnual(costA, resA, lifeA);
    const bookA = costA - depA * kA;
    // Asset B: written-down value, bought kB years ago.
    const kB = rng.int(1, 2);
    const rateB = rng.pick(WDV_RATES);
    const fB = 1 - rateB / 100;
    const costB = costFor(rng, range(0, kB).map((j) => fB ** j * (rateB / 100)), 100000, 1500000);
    if (costB === null) return null;
    const bookB = schedule({ cost: costB, residual: 0, ratePct: rateB, purchasedMonth: 12 }, 'wdv', kB).at(-1)?.closing ?? NaN;
    const depB = wdvAnnual(bookB, rateB);
    // Asset C: bought during the year.
    const i = rng.int(1, 10);
    const m = 12 - i;
    const rateC = rng.pick([10, 15, 20]);
    const slmC = rng.bool();
    const costC = costFor(rng, [(rateC * m) / 1200, rateC / 100], 50000, 1000000);
    if (costC === null) return null;
    const depC = schedule({ cost: costC, residual: 0, ratePct: rateC, purchasedMonth: m }, slmC ? 'slm' : 'wdv', 1)[0]?.depreciation ?? NaN;
    const total = depA + depB + depC;
    const [nA, nB, nC] = [capital(s.asset.the), capital(s.other.the), capital(s.third.the)];
    const basisC = slmC ? `Straight-line at ${rateC}% of cost` : `Written-down value at ${rateC}%`;
    const text = rng.pick([
      `${s.owner} holds the three assets below. Find the total depreciation for the year ending ${yearEnd(y)}.`,
      `The asset register of ${s.owner} shows the details below. What is the total depreciation to be charged for the year ending ${yearEnd(y)}?`,
      `Work out the depreciation that ${s.owner} charges on all three assets below for the year ending ${yearEnd(y)}.`,
    ]);
    return numericBody({
      prompt: rich(text, [
        table(
          ['Asset', 'Bought and put to use on', 'Cost', `Book value on ${yearStart(y)}`, 'Basis'],
          [
            [nA, yearStart(y - kA), rupees(costA), rupees(bookA), `Straight-line, ${lifeA}-year life, residual ${rupees(resA)}`],
            [nB, yearStart(y - kB), rupees(costB), rupees(bookB), `Written-down value at ${rateB}%`],
            [nC, firstOf(y, i), rupees(costC), '—', basisC],
          ],
        ),
      ]),
      conventions: ['Each asset is depreciated on the basis shown against it.', MONTHS_IN_USE, FY_END, WHOLE_RUPEES],
      hints: ['Straight-line charges are worked out on cost; written-down value charges on the opening book value.', `The ${s.third.the} was in use for only part of the year.`],
      working: [
        { title: nA, text: `(${rupees(costA)} - ${rupees(resA)}) / ${lifeA} = ${rupees(depA)}` },
        { title: nB, text: `${rupees(bookB)} × ${rateB}% = ${rupees(depB)}` },
        { title: nC, text: `${rupees(costC)} × ${rateC}% × ${m}/12 = ${rupees(depC)}` },
        { title: 'Total', text: `${rupees(depA)} + ${rupees(depB)} + ${rupees(depC)} = ${rupees(total)}` },
      ],
      explanation: `The three charges are ${rupees(depA)}, ${rupees(depB)} and ${rupees(depC)} (the last for ${months(m)}), a total of ${rupees(total)}.`,
      answer: total,
      errors: [
        err(depA + depB + (costC * rateC) / 100, `Charged a full year on the ${s.third.the}.`, `It was in use only from ${firstOf(y, i)}, so it carries ${m}/12 of a year’s charge.`, true),
        err(depA + (costB * rateB) / 100 + depC, `Charged the written-down value rate on the cost of the ${s.other.the}.`, 'On the written-down value method the rate applies to the opening book value.'),
        err(costA / lifeA + depB + depC, `Ignored the residual value of the ${s.asset.the}.`, 'The straight-line charge is cost less residual value, divided by the life.'),
        err(depA + depB, 'Left out the asset bought during the year.', 'An asset bought during the year is depreciated for the months it was in use.'),
      ],
    });
  },
  verify(q) {
    const y = Number(/1 April (\d{4})/.exec(q.prompt.tables?.[0]?.head[3] ?? '')?.[1]);
    if (!(y > 2000)) return false;
    let total = 0;
    for (const r of [0, 1, 2]) {
      const [, bought = '', costCell, bookCell = '', basis = ''] = cells(q, r);
      const cost = readAmount(costCell);
      const used = fyOf(bought) === y ? 12 - monthIndexIn(bought) : 12;
      const life = /(\d+)-year life, residual (.+)$/.exec(basis);
      const wdv = /Written-down value at (\d+)%/.exec(basis);
      const slmRate = /Straight-line at (\d+)% of cost/.exec(basis);
      if (life) total += ((cost - readAmount(life[2])) / Number(life[1])) * (used / 12);
      else if (wdv) total += ((bookCell === '—' ? cost : readAmount(bookCell)) * Number(wdv[1])) / 100 * (used / 12);
      else if (slmRate) total += ((cost * Number(slmRate[1])) / 100) * (used / 12);
      else return false;
    }
    return near(q.answer, total);
  },
};

// ---------------------------------------------------------------- c1: cost of an asset

const CAPITAL_OUTLAYS = [
  { label: 'Freight and cartage to bring it to the site', lo: 1, hi: 3 },
  { label: 'Installation charges', lo: 2, hi: 5 },
  { label: 'Preparing the foundation for it', lo: 1, hi: 4 },
  { label: 'Test runs before it was ready for use', lo: 1, hi: 2 },
  { label: 'Fee of the engineer who supervised the installation', lo: 1, hi: 2 },
  { label: 'Customs duty paid on import (not refundable)', lo: 5, hi: 10 },
] as const;

const REVENUE_OUTLAYS = [
  { label: 'Insurance premium for its first year of use', lo: 1, hi: 2 },
  { label: 'Repairs after a breakdown in its third month of use', lo: 1, hi: 3 },
  { label: 'Annual maintenance contract for its first year of use', lo: 1, hi: 2 },
  { label: 'Wages of the operator after it started working', lo: 2, hi: 4 },
] as const;

/** Outlays for a vehicle, which is delivered (and, on the road, registered) rather than installed. */
const VEHICLE_CAPITAL_OUTLAYS = [
  { label: 'Delivery charges to bring it from the dealer', lo: 1, hi: 2 },
  { label: 'Attachments fitted before it was first used', lo: 1, hi: 3 },
  { label: 'Customs duty paid on import (not refundable)', lo: 5, hi: 10 },
] as const;
const ROAD_REGISTRATION = { label: 'Registration charges before it was first used', lo: 2, hi: 5 } as const;

const VEHICLE_REVENUE_OUTLAYS = [
  { label: 'Insurance premium for its first year of use', lo: 1, hi: 2 },
  { label: 'Repairs after a breakdown in its third month of use', lo: 1, hi: 3 },
  { label: 'Servicing contract for its first year of use', lo: 1, hi: 2 },
  { label: 'Wages of the driver after it started working', lo: 2, hi: 4 },
] as const;

/** Independent classifier used by verify: outlays after the asset is ready for use are revenue. */
const REVENUE_WORDS = /insurance|repairs|maintenance contract|servicing contract|wages/i;

export const costToCapitaliseTemplate: Template<NumericQuestion> = {
  ...meta('A09.cost-to-capitalise', 'c1', 'easy', 2),
  generate(rng) {
    const s = assetScenario(rng);
    const price = rng.step(100000, 1500000, 10000);
    const amountOf = (o: { lo: number; hi: number }) => rng.step(Math.round((price * o.lo) / 100 / 500) * 500, Math.round((price * o.hi) / 100 / 500) * 500, 500);
    const vehicle = isVehicle(s.asset);
    type Outlay = { label: string; lo: number; hi: number };
    const capitalPool: readonly Outlay[] = vehicle ? [...VEHICLE_CAPITAL_OUTLAYS, ...(isRoadVehicle(s.asset) ? [ROAD_REGISTRATION] : [])] : CAPITAL_OUTLAYS;
    const capitalItems = rng.shuffle(capitalPool).slice(0, 2).map((o) => ({ label: o.label, amount: amountOf(o) }));
    const revenuePool: readonly Outlay[] = vehicle ? VEHICLE_REVENUE_OUTLAYS : REVENUE_OUTLAYS;
    const revenueItems = rng.shuffle(revenuePool).slice(0, 2).map((o) => ({ label: o.label, amount: amountOf(o) }));
    const [cap1, cap2] = capitalItems as [{ label: string; amount: number }, { label: string; amount: number }];
    const [rev1] = revenueItems as [{ label: string; amount: number }];
    const rows = [{ label: 'Purchase price', amount: price }, ...rng.shuffle([...capitalItems, ...revenueItems])];
    const answer = price + cap1.amount + cap2.amount;
    const all = rows.reduce((sum, r) => sum + r.amount, 0);
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a}. The outlays below were paid in connection with it. Find the amount to be recorded as the cost of the ${s.asset.the}.`,
      `The following amounts were paid by ${s.owner} in connection with ${s.asset.a}. What amount should be debited to the asset account?`,
      `${s.owner} has paid the amounts below relating to ${s.asset.a}. Work out the cost at which the ${s.asset.the} is recorded, which is the amount that will later be depreciated.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Outlay', 'Amount'], rows.map((r) => [r.label, rupees(r.amount)]))]),
      conventions: ['Cost is measured as per AS 10, Property, Plant and Equipment.', WHOLE_RUPEES],
      hints: ['Cost includes everything needed to bring the asset to the place and condition for its intended use.', 'Spending after the asset is ready for use is an expense of the year.'],
      working: [
        { title: 'Include', text: `Purchase price ${rupees(price)}, ${cap1.label.toLowerCase()} ${rupees(cap1.amount)}, ${cap2.label.toLowerCase()} ${rupees(cap2.amount)}` },
        { title: 'Leave out', text: revenueItems.map((r) => `${r.label.toLowerCase()} ${rupees(r.amount)}`).join('; ') },
        { title: 'Cost of the asset', text: `${rupees(price)} + ${rupees(cap1.amount)} + ${rupees(cap2.amount)} = ${rupees(answer)}` },
      ],
      explanation: `The purchase price and the costs of bringing the ${s.asset.the} into working condition make up its cost: ${rupees(answer)}. Running costs after it is ready for use are revenue expenses.`,
      answer,
      errors: [
        err(all, 'Added every outlay to the cost.', 'Insurance, repairs and running costs after the asset is ready for use are revenue expenses of the year.', true),
        err(price, 'Took only the purchase price.', 'Costs needed to bring the asset to working condition and location are part of its cost under AS 10.'),
        err(price + cap1.amount, `Treated "${cap2.label.toLowerCase()}" as an expense.`, 'That cost was needed before the asset could be used, so it is part of the asset’s cost.'),
        err(answer + rev1.amount, `Added "${rev1.label.toLowerCase()}" to the cost.`, 'That outlay arose after the asset was ready for use, so it is a revenue expense.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const capitalTotal = rows.filter((r) => !REVENUE_WORDS.test(r[0] ?? '')).reduce((sum, r) => sum + readAmount(r[1]), 0);
    return rows.length === 5 && near(q.answer, capitalTotal);
  },
};

export const numericTemplates: Template[] = [
  slmAnnualTemplate,
  slmRateFromLifeTemplate,
  wdvAnnualTemplate,
  wdvSecondYearTemplate,
  bookValueAfterNTemplate,
  prorataPurchaseTemplate,
  prorataTwoAssetsTemplate,
  residualFromChargeTemplate,
  disposalSlmProfitTemplate,
  disposalWdvProrataTemplate,
  changeMethodProspectiveTemplate,
  revisedLifeTemplate,
  amortiseIntangibleTemplate,
  totalDepMixedAssetsTemplate,
  costToCapitaliseTemplate,
] as Template[];
