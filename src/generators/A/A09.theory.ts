/**
 * A09 true/false and multiple-choice templates (part 1). True/false verdicts are re-derived by an
 * independent rule list (`judge`) over the prompt text; multiple-choice answers by an independent
 * classifier or by recomputing figures from the prompt.
 */
import type { CommonError, McqQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import { schedule, slmAnnual, wdvAnnual } from '@/engine/accounting/depreciation';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import {
  PROSPECTIVE,
  PUT_TO_USE,
  TOPIC,
  assetScenario,
  capital,
  costFor,
  err,
  firstOf,
  pct,
  readAmount,
  rupees,
  rupeesIn,
  tfTemplate,
  yearEnd,
  yearStart,
  years,
  type AssetScenario,
  type TfItem,
} from './A09.shared';

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** First rule that matches decides; undefined when no rule matches. */
function byRules(rules: [RegExp, boolean | ((text: string) => boolean)][]) {
  return (text: string): boolean | undefined => {
    for (const [re, verdict] of rules) if (re.test(text)) return typeof verdict === 'function' ? verdict(text) : verdict;
    return undefined;
  };
}

const item = (statement: string, answer: boolean, reason: string, mistake: string, why: string, working = reason): TfItem => ({
  statement,
  answer,
  reason,
  mistake,
  why,
  working,
});

const INTANGIBLES = [
  'a patent for a packaging process',
  'a licence to use a manufacturing process',
  'an accounting software licence',
  'a fixed-term right to use a set of training videos',
  'a franchise to run a branded outlet',
] as const;

// ---------------------------------------------------------------- tf: WDV and repairs (c2)

const wdvRepairItems = [
  (s: AssetScenario) =>
    item(
      `${s.owner} expects the repair bills on its ${s.asset.the} to grow as it ages. On the written-down value method, the falling depreciation and the rising repairs together tend to put a fairly even burden on profit each year.`,
      true,
      'Under the written-down value method the charge is largest in the early years and falls as the book value falls, so it offsets repair costs that rise with age.',
      'Thought the written-down value charge stays the same every year.',
      'The rate applies to a book value that falls every year, so the charge falls and balances the rising repairs.',
    ),
  (s: AssetScenario) =>
    item(
      `On the written-down value method, ${s.owner} will charge the same amount of depreciation on its ${s.asset.the} every year.`,
      false,
      'The rate is applied to the opening book value, which falls every year, so the charge falls every year.',
      'Mixed up the written-down value method with the straight-line method.',
      'A fixed amount every year is the straight-line pattern; a fixed rate on a falling balance gives a falling charge.',
    ),
  (s: AssetScenario) =>
    item(
      `${s.owner} uses the straight-line method for its ${s.asset.the}, and the repair costs on it rise every year. The total of depreciation and repairs charged to profit will therefore rise over the years.`,
      true,
      'The straight-line charge is the same every year, so adding repairs that keep rising makes the total rise.',
      'Thought the straight-line method evens out the total of depreciation and repairs.',
      'An equal charge plus a rising repair bill gives a rising total; only a falling charge can offset rising repairs.',
    ),
  (s: AssetScenario) =>
    item(
      `Because the straight-line method charges the same depreciation every year, it keeps the combined cost of depreciation and repairs on the ${s.asset.the} of ${s.owner} level, even as repairs grow.`,
      false,
      'Equal depreciation plus growing repairs gives a growing total; it is the falling written-down value charge that offsets rising repairs.',
      'Thought an equal yearly charge keeps the combined cost level.',
      'When repairs grow, an unchanged depreciation charge cannot hold the total steady.',
    ),
  (s: AssetScenario) =>
    item(
      `On the written-down value method, the depreciation on the ${s.asset.the} of ${s.owner} rises each year, in step with its repair bills.`,
      false,
      'The written-down value charge falls each year, because the book value it is worked out on falls.',
      'Thought the written-down value charge grows over time.',
      'A fixed rate on a shrinking book value gives a shrinking charge.',
    ),
  (s: AssetScenario, rng: Rng) => {
    const rate = rng.pick([10, 15, 20, 25]);
    const f = 1 - rate / 100;
    const cost = costFor(rng, [rate / 100, (f * rate) / 100]);
    if (cost === null) return null;
    const [y1, y2] = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: 12 }, 'wdv', 2);
    if (!y1 || !y2) return null;
    const truth = rng.bool();
    const claimed = truth ? y2.depreciation : y1.depreciation;
    return item(
      `${s.owner} bought its ${s.asset.the} for ${rupees(cost)} and depreciates it at ${rate}% a year on the written-down value method, under which the charge falls each year. The depreciation for the second year is ${rupees(claimed)}.`,
      truth,
      truth
        ? `The second year’s charge is on the book value after the first year: ${rupees(y1.closing)} × ${rate}% = ${rupees(y2.depreciation)}.`
        : `${rupees(claimed)} is the first year’s charge on cost. The second year’s charge is ${rupees(y1.closing)} × ${rate}% = ${rupees(y2.depreciation)}.`,
      truth ? 'Expected the second year’s charge to be worked out on cost.' : 'Accepted the first year’s charge for the second year.',
      'On the written-down value method each year’s charge is the rate applied to the opening book value of that year.',
    );
  },
];

const judgeWdvRepairs = byRules([
  [/falling depreciation and the rising repairs together/, true],
  [/written-down value method, .* will charge the same amount/, false],
  [/total of depreciation and repairs charged to profit will therefore rise/, true],
  [/keeps the combined cost of depreciation and repairs .* level/, false],
  [/rises each year, in step with its repair bills/, false],
  [
    /depreciation for the second year is/,
    (t) => {
      const [cost, claimed] = rupeesIn(t);
      const rate = Number(/at (\d+)% a year/.exec(t)?.[1]);
      return cost !== undefined && claimed !== undefined && near(claimed, cost * (1 - rate / 100) * (rate / 100));
    },
  ],
]);

export const tfWdvUniformChargeTemplate = tfTemplate({
  id: 'A09.tf-wdv-uniform-charge',
  conceptId: 'c2',
  difficulty: 'easy',
  items: wdvRepairItems,
  hints: ['Ask how each method’s yearly charge changes over the life of the asset.', 'Repairs usually grow as an asset gets older.'],
  judge: judgeWdvRepairs,
});

// ---------------------------------------------------------------- tf: land (c1)

const QUARRY_OWNERS = ['Aravalli Stone Crushers', 'Deccan Granite Works', 'Satpura Building Stones'] as const;

const landItems = [
  (s: AssetScenario) =>
    item(
      `${s.owner} bought a plot of freehold land for its new premises. Because the land will be used for many years, it should be depreciated over its expected period of use.`,
      false,
      'Freehold land has an unlimited useful life, so it is not depreciated.',
      'Assumed that every fixed asset must be depreciated.',
      'Land does not wear out or get used up, so there is no limited life over which to spread its cost.',
    ),
  (s: AssetScenario, rng: Rng) => {
    const total = rng.step(1000000, 2000000, 100000);
    const land = Math.round((total * rng.int(30, 60)) / 100 / 50000) * 50000;
    const truth = rng.bool();
    const base = truth ? total - land : total;
    return item(
      `${s.owner} bought freehold land with a building on it for ${rupees(total)}, of which ${rupees(land)} relates to the land. The depreciation on the building will be worked out on ${rupees(base)}.`,
      truth,
      truth
        ? `Land and buildings are separate assets. Only the building part, ${rupees(total - land)}, is depreciated; the land is not.`
        : `Only the building part, ${rupees(total - land)}, is depreciated. The ${rupees(land)} for the land has an unlimited useful life.`,
      truth ? 'Expected the whole price, land included, to be depreciated.' : 'Depreciated the land along with the building.',
      'Land and buildings are accounted for separately even when bought together; land is not depreciated.',
    );
  },
  (s: AssetScenario) =>
    item(
      `The office building of ${s.owner} stands on freehold land. Since the land is not depreciated, the building is not depreciated either.`,
      false,
      'Land and buildings are separate assets. The building has a limited useful life and is depreciated, even though the land under it is not.',
      'Treated the building and the land under it as one asset.',
      'A building wears out and is depreciated; only the land beneath it has an unlimited life.',
    ),
  (s: AssetScenario) =>
    item(
      `The freehold land owned by ${s.owner} is not depreciated because its useful life is unlimited, and this does not depend on whether its market value goes up or down.`,
      true,
      'Freehold land is not depreciated because it has an unlimited useful life; depreciation is not a measure of market value.',
      'Thought land escapes depreciation only because its price tends to rise.',
      'The reason is the unlimited useful life, not the movement in its price.',
    ),
  (s: AssetScenario) =>
    item(
      `${s.owner} should depreciate its freehold land because land prices in the area fell this year.`,
      false,
      'Depreciation spreads the cost of an asset over its useful life; it does not track market prices. Freehold land has an unlimited life and is not depreciated.',
      'Treated depreciation as a fall in market value.',
      'Depreciation allocates cost over the useful life; a change in price is not depreciation.',
    ),
  (s: AssetScenario) =>
    item(
      `The warehouse that ${s.owner} built on its freehold land is depreciated over its useful life, even though the land itself is not.`,
      true,
      'Land and buildings are separate assets: the building has a limited useful life and is depreciated, while the freehold land under it has an unlimited life.',
      'Thought a building on land that is not depreciated escapes depreciation too.',
      'A building wears out over time whatever the land beneath it does.',
    ),
  // A quarry belongs to a business that works one, whatever the scenario's own business is.
  (_s: AssetScenario, rng: Rng) =>
    item(
      `Unlike its freehold office plot, the land that ${rng.pick(QUARRY_OWNERS)} holds as a stone quarry is depreciated as the stone is extracted, because the quarry has a limited useful life.`,
      true,
      'Land usually has an unlimited useful life, but land such as a quarry is used up as material is extracted, so its cost is written off over that limited life.',
      'Thought no land can ever be depreciated.',
      'The rule that land is not depreciated rests on its unlimited life; a quarry’s life is limited.',
    ),
];

const judgeLand = byRules([
  [/it should be depreciated over its expected period of use/, false],
  [
    /depreciation on the building will be worked out on/,
    (t) => {
      const [total, land, base] = rupeesIn(t);
      return total !== undefined && land !== undefined && base === total - land;
    },
  ],
  [/the building is not depreciated either/, false],
  [/because its useful life is unlimited, and this does not depend/, true],
  [/should depreciate its freehold land because land prices/, false],
  [/is depreciated over its useful life, even though the land itself is not/, true],
  [/as a stone quarry is depreciated as the stone is extracted/, true],
]);

export const tfLandNotDepreciatedTemplate = tfTemplate({
  id: 'A09.tf-land-not-depreciated',
  conceptId: 'c1',
  difficulty: 'easy',
  version: 2,
  items: landItems,
  hints: ['Ask whether the asset has a limited useful life.', 'Land and buildings are separate assets, even when bought together.'],
  judge: judgeLand,
});

// ---------------------------------------------------------------- tf: change of method (c5)

const changeItems = [
  (s: AssetScenario) =>
    item(
      `${s.owner} moves its ${s.asset.the} from the written-down value method to the straight-line method because the benefits from it are now being used up evenly. Under AS 10 this is treated as a change in an accounting estimate.`,
      true,
      'AS 10 treats a change in the depreciation method as a change in an accounting estimate, dealt with from the date of the change.',
      'Did not see a change of method as a change in estimate.',
      'Under AS 10 the method is an estimate of how the benefits are used up, so changing it is a change in estimate.',
    ),
  (s: AssetScenario) =>
    item(
      `AS 10 requires ${s.owner} to review the depreciation method of its ${s.asset.the} at least at each financial year-end.`,
      true,
      'AS 10 requires the method to be reviewed at least at each financial year-end and changed if the expected pattern of use has changed significantly.',
      'Thought the method, once chosen, is never reviewed.',
      'The method must keep matching how the benefits are used up, so it is reviewed every year.',
    ),
  (s: AssetScenario) =>
    item(
      `${s.owner} may switch the depreciation method of its ${s.asset.the} every year if doing so shows a smoother profit.`,
      false,
      'The method is changed only when the expected pattern of using up the asset’s benefits has changed significantly, not to manage profit.',
      'Thought the method can be changed at will.',
      'A change of method must reflect a real change in how the asset’s benefits are used up.',
    ),
  (s: AssetScenario, rng: Rng) => {
    const n = rng.int(3, 7);
    const total = n + rng.int(2, 4);
    const book = n * total * rng.int(4, 40) * 500;
    const cost = n * 1000 * Math.ceil((book * (1.3 + rng.int(0, 60) / 100)) / (n * 1000));
    const variant = rng.pick(['true', 'cost', 'total'] as const);
    const claimed = variant === 'true' ? book / n : variant === 'cost' ? cost / n : book / total;
    const date = firstOf(s.startYear + 2, 0);
    return item(
      `${s.owner} changes the method for its ${s.asset.the} from written-down value to straight-line on ${date}. On that date the book value is ${rupees(book)}, against an original cost of ${rupees(cost)}. The total useful life was estimated at ${years(total)} when bought, and the remaining useful life is ${years(n)}, with no residual value expected. The yearly charge from that date is ${rupees(claimed)}.`,
      variant === 'true',
      variant === 'true'
        ? `Applied prospectively, the book value on the date of change is spread over the remaining life: ${rupees(book)} / ${n} = ${rupees(book / n)}.`
        : `The charge is the book value on the date of change spread over the remaining life: ${rupees(book)} / ${n} = ${rupees(book / n)}, not ${rupees(claimed)}.`,
      variant === 'true'
        ? 'Expected the original cost or the total life to be used.'
        : variant === 'cost'
          ? 'Accepted a charge based on the original cost.'
          : 'Accepted a charge spread over the total useful life.',
      'The new method starts from the book value on the date of change and spreads it over the remaining useful life.',
    );
  },
  (s: AssetScenario) =>
    item(
      `When ${s.owner} changes the depreciation method of its ${s.asset.the}, the new yearly charge is found by spreading the book value on the date of change over the total useful life counted from the date of purchase.`,
      false,
      'The book value on the date of change is spread over the remaining useful life, not the total life from purchase.',
      'Used the total useful life instead of the remaining life.',
      'The years already used are behind the asset; only the remaining years absorb the book value.',
    ),
  (s: AssetScenario) =>
    item(
      `After a change from the written-down value method to the straight-line method, ${s.owner} depreciates the book value of its ${s.asset.the} on the date of change, less any residual value, over the remaining useful life.`,
      true,
      'That is how the new method is applied prospectively: book value less residual value, spread over the remaining useful life.',
      'Thought the new charge starts again from the original cost.',
      'The change works forward from the book value on the date of change.',
    ),
];

const judgeChange = byRules([
  [/this is treated as a change in an accounting estimate/, true],
  [/review the depreciation method .* at least at each financial year-end/, true],
  [/every year if doing so shows a smoother profit/, false],
  [
    /The yearly charge from that date is/,
    (t) => {
      const [book, , claimed] = rupeesIn(t);
      const n = Number(/remaining useful life is (\d+) years/.exec(t)?.[1]);
      return book !== undefined && claimed !== undefined && near(claimed * n, book);
    },
  ],
  [/over the total useful life counted from the date of purchase/, false],
  [/less any residual value, over the remaining useful life/, true],
]);

export const tfChangeMethodEstimateTemplate = tfTemplate({
  id: 'A09.tf-change-method-estimate',
  conceptId: 'c5',
  difficulty: 'medium',
  items: changeItems,
  conventions: [PROSPECTIVE],
  hints: ['AS 10 treats the depreciation method as an estimate of how the benefits are used up.', 'A change works forward from the book value on the date of change.'],
  judge: judgeChange,
});

// ---------------------------------------------------------------- tf: depreciation and cash (c1)

const charge = (rng: Rng) => rng.step(10000, 300000, 1000);

const cashItems = [
  (s: AssetScenario, rng: Rng) => {
    const x = charge(rng);
    return item(
      `When ${s.owner} records depreciation of ${rupees(x)} on its ${s.asset.the}, its bank balance goes down by ${rupees(x)}.`,
      false,
      'Depreciation is a book entry (Depreciation Account debited, asset or provision credited); no cash leaves the business when it is charged.',
      'Treated depreciation as a cash payment.',
      'The cash was paid when the asset was bought; the yearly charge only spreads that cost.',
    );
  },
  (s: AssetScenario, rng: Rng) => {
    const x = charge(rng);
    return item(
      `Charging depreciation of ${rupees(x)} on its ${s.asset.the} reduces the profit of ${s.owner} for the year, but no cash is paid out when the charge is recorded.`,
      true,
      'Depreciation is an expense that lowers profit, but recording it involves no payment of cash.',
      'Thought every expense must involve a payment in the same year.',
      'Depreciation is a non-cash expense: the payment happened when the asset was bought.',
    );
  },
  (s: AssetScenario) =>
    item(
      `Charging depreciation on its ${s.asset.the} brings fresh cash into ${s.owner}.`,
      false,
      'Charging depreciation brings in no cash; it only lowers the profit figure, which may keep more of the cash earned from sales inside the business instead of being withdrawn.',
      'Thought a depreciation entry produces cash.',
      'The entry moves amounts between accounts in the books; no cash comes in.',
    ),
  (s: AssetScenario) =>
    item(
      `Recording depreciation on its ${s.asset.the} automatically sets aside cash with ${s.owner} to replace the asset when it wears out.`,
      false,
      'A depreciation entry lowers profit but sets aside no cash; money for a replacement exists only if the business separately invests it.',
      'Thought the depreciation entry builds up a cash fund.',
      'Nothing leaves or enters the bank account when depreciation is recorded.',
    ),
  (s: AssetScenario) =>
    item(
      `The cash outflow for the ${s.asset.the} of ${s.owner} took place when it was paid for; the yearly depreciation spreads that cost over the years of use without any further payment.`,
      true,
      'The only cash outflow is the purchase; depreciation allocates that cost over the useful life without any new payment.',
      'Thought depreciation is paid out each year.',
      'Depreciation is an allocation of a cost already paid.',
    ),
  (s: AssetScenario) =>
    item(
      `In a year when ${s.owner} pays nothing at all for its ${s.asset.the}, depreciation is still charged on it.`,
      true,
      'Depreciation spreads the cost paid earlier over every year of use, so it is charged in each year of use whether or not any payment is made that year.',
      'Thought depreciation is charged only in a year when money is spent on the asset.',
      'The charge follows the use of the asset, not the timing of payments.',
    ),
];

const judgeCash = byRules([
  [/its bank balance goes down by/, false],
  [/no cash is paid out when the charge is recorded/, true],
  [/brings fresh cash into/, false],
  [/automatically sets aside cash/, false],
  [/without any further payment/, true],
  [/pays nothing at all for its .*, depreciation is still charged/, true],
]);

export const tfDepreciationCashTemplate = tfTemplate({
  id: 'A09.tf-depreciation-cash',
  conceptId: 'c1',
  difficulty: 'easy',
  items: cashItems,
  hints: ['Think about the journal entry for depreciation: which accounts does it touch?', 'When was the cash for the asset actually paid?'],
  judge: judgeCash,
});

// ---------------------------------------------------------------- tf: amortisation (c6)

const amortItems = [
  (s: AssetScenario, rng: Rng) =>
    item(
      `Spreading the cost of ${rng.pick(INTANGIBLES)} acquired by ${s.owner} over its useful life is called amortisation, the counterpart of depreciation for tangible assets.`,
      true,
      'Amortisation is the systematic allocation of the cost of an intangible asset over its useful life, as depreciation is for tangible assets.',
      'Thought amortisation means something other than spreading the cost of an intangible asset.',
      'Amortisation and depreciation do the same job for different kinds of assets.',
    ),
  (s: AssetScenario) =>
    item(
      `Amortisation applies only to tangible assets such as the ${s.asset.the} of ${s.owner}.`,
      false,
      `Amortisation is the term for intangible assets; for a tangible asset like a ${s.asset.the} the term is depreciation.`,
      'Swapped the terms depreciation and amortisation.',
      'Depreciation is for tangible assets; amortisation is for intangible assets.',
    ),
  (s: AssetScenario, rng: Rng) => {
    const life = rng.int(4, 10);
    const cost = rng.int(3, 40) * life * 5000;
    return item(
      `${s.owner} paid ${rupees(cost)} for ${rng.pick(INTANGIBLES)} that will benefit the business for ${years(life)}. The whole ${rupees(cost)} should be written off in the year of purchase.`,
      false,
      `An intangible asset with a finite useful life is amortised over that life: ${rupees(cost)} / ${life} = ${rupees(cost / life)} a year.`,
      'Treated the cost of an intangible asset as an expense of one year.',
      'The asset benefits several years, so its cost is spread over them.',
    );
  },
  (s: AssetScenario, rng: Rng) => {
    const life = rng.int(4, 10);
    const cost = rng.int(3, 40) * life * 5000;
    return item(
      `${s.owner} paid ${rupees(cost)} for ${rng.pick(INTANGIBLES)} with a useful life of ${years(life)} and no residual value. Amortisation on the straight-line basis is ${rupees(cost / life)} a year.`,
      true,
      `${rupees(cost)} spread evenly over ${years(life)} is ${rupees(cost / life)} a year.`,
      'Expected the intangible asset not to be amortised.',
      'An intangible asset with a finite useful life is amortised over that life.',
    );
  },
  (s: AssetScenario, rng: Rng) =>
    item(
      `Since ${rng.pick(INTANGIBLES)} cannot wear out physically, ${s.owner} does not need to amortise it.`,
      false,
      'An intangible asset loses its usefulness through expiry of rights, obsolescence or the passing of time; one with a finite useful life is amortised.',
      'Thought only physical wear justifies writing off an asset.',
      'Time, expiry of rights and obsolescence also use up an asset’s benefits.',
    ),
  (s: AssetScenario, rng: Rng) =>
    item(
      `Both depreciation on the ${s.asset.the} and amortisation of ${rng.pick(INTANGIBLES)} reduce the profit of ${s.owner} for the year.`,
      true,
      'Both are expenses charged to the profit and loss account, so both reduce profit.',
      'Thought amortisation does not pass through the profit and loss account.',
      'Amortisation is charged against profit in the same way as depreciation.',
    ),
];

const judgeAmort = byRules([
  [/is called amortisation, the counterpart of depreciation/, true],
  [/Amortisation applies only to tangible assets/, false],
  [/should be written off in the year of purchase/, false],
  [
    /Amortisation on the straight-line basis is/,
    (t) => {
      const [cost, yearly] = rupeesIn(t);
      const life = Number(/useful life of (\d+) years/.exec(t)?.[1]);
      return cost !== undefined && yearly !== undefined && near(yearly * life, cost);
    },
  ],
  [/does not need to amortise it/, false],
  [/reduce the profit of/, true],
]);

export const tfAmortisationVsDepreciationTemplate = tfTemplate({
  id: 'A09.tf-amortisation-vs-depreciation',
  conceptId: 'c6',
  difficulty: 'easy',
  items: amortItems,
  hints: ['Depreciation is the word for tangible assets; amortisation for intangible ones.', 'Both spread a cost over the years that benefit from it.'],
  judge: judgeAmort,
});

// ---------------------------------------------------------------- tf: provision account (c7)

const provisionNumbers = (rng: Rng) => {
  const life = rng.int(5, 10);
  const cost = rng.int(10, 200) * life * 1000;
  return { cost, yearly: slmAnnual(cost, 0, life), k: rng.int(2, Math.min(4, life - 1)) };
};

const provisionItems = [
  (s: AssetScenario) =>
    item(
      `${s.owner} credits the yearly depreciation on its ${s.asset.the} to a Provision for Depreciation Account. The asset account therefore continues to show the ${s.asset.the} at its original cost.`,
      true,
      'Under the provision method the depreciation is credited to the provision account, so the asset account stays at original cost.',
      'Thought the asset account is reduced even when a provision account is used.',
      'With a provision account, the credit for depreciation goes to the provision, not to the asset.',
    ),
  (s: AssetScenario) =>
    item(
      `When ${s.owner} uses a Provision for Depreciation Account, the yearly depreciation on its ${s.asset.the} is credited to the asset account.`,
      false,
      'Under the provision method the credit goes to the Provision for Depreciation Account; the asset account stays at cost.',
      'Mixed up the provision method with charging depreciation directly to the asset account.',
      'Crediting the asset account is the direct method; the provision method credits the provision account.',
    ),
  (s: AssetScenario, rng: Rng) => {
    const { cost, yearly, k } = provisionNumbers(rng);
    const truth = rng.bool();
    const shown = truth ? cost : cost - yearly * k;
    return item(
      `${s.owner} bought its ${s.asset.the} for ${rupees(cost)} and charges ${rupees(yearly)} a year as depreciation, credited to a Provision for Depreciation Account. After ${years(k)}, the asset account shows ${rupees(shown)}.`,
      truth,
      truth
        ? `The asset account stays at cost, ${rupees(cost)}; the ${rupees(yearly * k)} of depreciation sits in the provision account.`
        : `The asset account stays at cost, ${rupees(cost)}; the ${rupees(yearly * k)} of depreciation sits in the provision account, not in the asset account.`,
      truth ? 'Expected the asset account to be reduced by the depreciation.' : 'Reduced the asset account although a provision account is used.',
      'Under the provision method the asset account keeps showing the original cost.',
    );
  },
  (s: AssetScenario, rng: Rng) => {
    const { cost, yearly, k } = provisionNumbers(rng);
    const truth = rng.bool();
    const shown = truth ? yearly * k : yearly;
    return item(
      `${s.owner} bought its ${s.asset.the} for ${rupees(cost)} and charges ${rupees(yearly)} a year as depreciation, credited to a Provision for Depreciation Account. After ${years(k)}, the provision account has a balance of ${rupees(shown)}.`,
      truth,
      truth
        ? `The provision builds up each year: ${rupees(yearly)} × ${k} = ${rupees(yearly * k)}.`
        : `The provision builds up each year: ${rupees(yearly)} × ${k} = ${rupees(yearly * k)}, not just one year’s charge.`,
      truth ? 'Expected the provision to hold only the latest year’s charge.' : 'Took only one year’s charge as the provision balance.',
      'The Provision for Depreciation Account accumulates every year’s charge until the asset is sold or scrapped.',
    );
  },
  (s: AssetScenario) =>
    item(
      `Using a Provision for Depreciation Account for its ${s.asset.the}, instead of crediting the asset account, increases the depreciation that ${s.owner} charges to the profit and loss account.`,
      false,
      'The charge to profit is the same under both methods; only the account credited differs.',
      'Thought the provision method changes the amount charged.',
      'The yearly charge depends on the method and rate, not on which account is credited.',
    ),
  (s: AssetScenario) =>
    item(
      `When ${s.owner} sells its ${s.asset.the}, the depreciation accumulated on it is transferred from the Provision for Depreciation Account to the asset account (or an asset disposal account).`,
      true,
      'On sale, the accumulated depreciation on the asset sold is taken out of the provision and set against the asset’s cost to find the book value.',
      'Thought the provision on a sold asset stays in the books.',
      'Once the asset leaves the business, its accumulated depreciation must leave the provision account too.',
    ),
];

const judgeProvision = byRules([
  [/continues to show the .* at its original cost/, true],
  [/the yearly depreciation on its .* is credited to the asset account/, false],
  [
    /the asset account shows/,
    (t) => {
      const [cost, , shown] = rupeesIn(t);
      return cost !== undefined && shown === cost;
    },
  ],
  [
    /the provision account has a balance of/,
    (t) => {
      const [, yearly, shown] = rupeesIn(t);
      const k = Number(/After (\d+) years/.exec(t)?.[1]);
      return yearly !== undefined && shown === yearly * k;
    },
  ],
  [/increases the depreciation that/, false],
  [/is transferred from the Provision for Depreciation Account/, true],
]);

export const tfProvisionAccountTemplate = tfTemplate({
  id: 'A09.tf-provision-account-asset-at-cost',
  conceptId: 'c7',
  difficulty: 'medium',
  items: provisionItems,
  hints: ['Which account is credited with depreciation under each method?', 'Under the provision method, where does the accumulated depreciation sit?'],
  judge: judgeProvision,
});

// ---------------------------------------------------------------- mcq helpers

type McqBody = Omit<McqQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

function mcqMeta(id: string, conceptId: string, difficulty: Template['difficulty'], version = 1) {
  return { id, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

// ---------------------------------------------------------------- mcq: identify the method (c2)

export const mcqIdentifyMethodTemplate: Template<McqQuestion> = {
  ...mcqMeta('A09.mcq-identify-method', 'c2', 'easy'),
  generate(rng): McqBody | null {
    const s = assetScenario(rng);
    const rate = rng.pick([10, 15, 20, 25]);
    const f = 1 - rate / 100;
    const wdv = rng.bool();
    const cost = wdv ? costFor(rng, [rate / 100, (f * rate) / 100, (f * f * rate) / 100]) : rng.step(50000, 2000000, 10000);
    if (cost === null) return null;
    const charges = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: 12 }, wdv ? 'wdv' : 'slm', 3).map((l) => l.depreciation);
    const [d1, d2, d3] = charges as [number, number, number];
    const SLM = (r: number) => `Straight-line method at ${pct(r)}`;
    const WDV = (r: number) => `Written-down value method at ${pct(r)}`;
    const correct = wdv ? WDV(rate) : SLM(rate);
    const errors: CommonError<string>[] = wdv
      ? [
          err(SLM(rate), 'Looked only at the first year’s charge.', 'Under the straight-line method every year’s charge would equal the first; here the charge falls each year.', true),
          err(WDV((d2 / cost) * 100), 'Measured the second year’s charge against the original cost.', 'On the written-down value method each charge is a percentage of that year’s opening book value.'),
          err(SLM(((d1 + d2 + d3) / 3 / cost) * 100), 'Averaged the charges as a rate on cost.', 'Falling charges point to the written-down value method; an average hides that pattern.'),
          err(WDV(100 - rate), 'Took the share of book value kept each year as the rate.', 'The rate is the share written off each year, not the share that remains.'),
        ]
      : [
          err(WDV(rate), 'Took any fixed percentage to mean the written-down value method.', 'On the written-down value method the charge falls every year as the book value falls; equal charges show the straight-line method.', true),
          err(SLM((d1 / (cost - d1)) * 100), 'Measured the second year’s charge against that year’s opening book value.', 'A straight-line rate is a percentage of the original cost.'),
          err(SLM(rate * 3), 'Added the three years’ charges together.', 'The rate is the share of cost written off in one year.'),
          err(WDV((d1 / (cost - d1)) * 100), 'Read the second year’s charge as a rate on its opening book value.', 'Equal charges on a falling book value are not a fixed rate on book value.'),
        ];
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
    const y = s.startYear;
    const text = rng.pick([
      `${s.owner} bought ${s.asset.a} for ${rupees(cost)} on ${yearStart(y)}. The depreciation charged in its first three years is shown below. Which method and rate were used?`,
      `The depreciation on the ${s.asset.the} of ${s.owner}, which cost ${rupees(cost)} on ${yearStart(y)}, is shown below for three years. Identify the method and rate.`,
      `From the charges below, work out how ${s.owner} depreciates its ${s.asset.the}, bought on ${yearStart(y)} for ${rupees(cost)}.`,
    ]);
    return {
      prompt: rich(text, [table(['Year ending', 'Depreciation'], [d1, d2, d3].map((d, i) => [yearEnd(y + i), rupees(d)]))]),
      conventions: [PUT_TO_USE, 'The asset was used for the whole of each year.'],
      hints: ['Are the charges equal, or do they fall?', 'Express the first charge as a percentage of cost.'],
      working: [
        { title: 'Pattern', text: wdv ? `The charges fall: ${rupees(d1)}, ${rupees(d2)}, ${rupees(d3)}.` : `The charges are equal: ${rupees(d1)} each year.` },
        {
          title: 'Rate',
          text: wdv
            ? `${rupees(d1)} / ${rupees(cost)} = ${rate}%; and ${rupees(d2)} / ${rupees(cost - d1)} = ${rate}%, so the same rate applies to the falling book value.`
            : `${rupees(d1)} / ${rupees(cost)} = ${rate}% of cost each year.`,
        },
      ],
      explanation: wdv
        ? `Each charge is ${rate}% of the opening book value, so the written-down value method at ${rate}% was used.`
        : `An equal charge of ${rate}% of cost every year is the straight-line method.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const cost = rupeesIn(q.prompt.text)[0];
    const charges = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    const [d1, d2] = charges;
    if (cost === undefined || d1 === undefined || d2 === undefined) return false;
    const equal = charges.every((c) => near(c, d1));
    const expected = equal ? `Straight-line method at ${pct((d1 / cost) * 100)}` : `Written-down value method at ${pct((1 - d2 / d1) * 100)}`;
    return answerText(q) === expected;
  },
};

// ---------------------------------------------------------------- mcq: factors (c1)

const RELEVANT = [
  { text: 'The cost of the asset, including the costs of bringing it into use', why: 'Cost is the starting point; depreciation spreads it over the useful life.' },
  { text: 'The expected residual value', why: 'The residual value is deducted from cost to find the amount to be written off.', key: true as const },
  { text: 'The expected useful life', why: 'The useful life is the period over which the amount is spread.' },
  { text: 'The expected pattern in which its benefits will be used up', why: 'The pattern of use decides the method, straight-line or written-down value.' },
] as const;

const IRRELEVANT = [
  { text: 'The current market price of the asset', mistake: 'Treated depreciation as a fall in market value.', why: 'Depreciation allocates cost over the useful life; it is not a valuation of the asset.', key: true as const },
  { text: 'The expected price of a replacement asset', mistake: 'Thought depreciation must provide for the cost of a replacement.', why: 'Depreciation is based on the cost actually incurred, not on a future replacement price.' },
  { text: 'The rate of income tax the business pays', mistake: 'Linked the depreciation in the accounts to the tax rate.', why: 'The tax rate decides the tax payable; the depreciation charge depends on cost, residual value, useful life and the pattern of use.' },
  { text: 'The profit earned by the business this year', mistake: 'Thought depreciation depends on the year’s profit.', why: 'Depreciation is charged whether the business makes a profit or a loss.' },
] as const;

/** Independent classifier for verify: the four measurement factors. */
const FACTOR_WORDS = /cost of the asset|residual value|useful life|pattern in which/i;

export const mcqFactorNotRelevantTemplate: Template<McqQuestion> = {
  ...mcqMeta('A09.mcq-factor-not-relevant', 'c1', 'easy', 2),
  generate(rng): McqBody {
    const s = assetScenario(rng);
    const askNot = rng.bool(0.65);
    let correct: string;
    let errors: CommonError<string>[];
    if (askNot) {
      correct = rng.pick(IRRELEVANT).text;
      errors = RELEVANT.map((r) => err(r.text, 'Picked a factor that does affect the charge.', r.why, 'key' in r ? r.key : undefined));
    } else {
      correct = rng.pick(RELEVANT).text;
      errors = IRRELEVANT.map((r) => err(r.text, r.mistake, r.why, 'key' in r ? r.key : undefined));
    }
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
    const text = askNot
      ? rng.pick([
          `${s.owner} is working out the depreciation on its ${s.asset.the}. Which of these is **not** taken into account in measuring the depreciation charge?`,
          `Which of the following does **not** affect the amount of depreciation that ${s.owner} charges on its ${s.asset.the}?`,
          `The accountant of ${s.owner} is setting the depreciation charge for ${s.asset.a}. Which item below is **not** needed?`,
        ])
      : rng.pick([
          `${s.owner} is working out the depreciation on its ${s.asset.the}. Which of these is taken into account in measuring the depreciation charge?`,
          `Which of the following affects the amount of depreciation that ${s.owner} charges on its ${s.asset.the}?`,
          `The accountant of ${s.owner} is setting the depreciation charge for ${s.asset.a}. Which item below is needed?`,
        ]);
    return {
      prompt: rich(text),
      conventions: ['The asset is carried at cost less depreciation (the cost model), not revalued.'],
      hints: ['Depreciation spreads cost less residual value over the useful life, in the pattern the benefits are used up.'],
      working: [{ title: 'The measurement factors', text: 'Cost, residual value, useful life and the pattern of use (which decides the method) determine the charge. Market prices, replacement prices, the tax rate and the year’s profit do not.' }],
      explanation: askNot ? `"${correct}" does not enter the calculation; the charge depends on cost, residual value, useful life and the pattern of use.` : `"${correct}" is one of the factors that determine the depreciation charge.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const askNot = q.prompt.text.includes('**not**');
    return FACTOR_WORDS.test(answerText(q)) !== askNot;
  },
};

// ---------------------------------------------------------------- mcq: effect on profit (c7)

const effect = (dir: 'overstated' | 'understated', profit: number | null, asset: number | null) =>
  `${profit === null ? 'No effect on net profit' : `Net profit ${dir} by ${rupees(profit)}`}; ${asset === null ? 'no effect on the book value of the asset' : `book value of the asset ${dir} by ${rupees(asset)}`}`;

const flip = (dir: 'overstated' | 'understated') => (dir === 'overstated' ? 'understated' : 'overstated');

export const mcqEffectOnProfitTemplate: Template<McqQuestion> = {
  ...mcqMeta('A09.mcq-effect-on-profit', 'c7', 'medium', 2),
  generate(rng): McqBody | null {
    const s = assetScenario(rng);
    const kind = rng.pick(['omitted', 'twice', 'on-cost'] as const);
    const y = s.startYear + 2;
    let dir: 'overstated' | 'understated';
    let amount: number;
    let text: string;
    let tables: Table[];
    let wrongAmount: { value: number; mistake: string; why: string } | null = null;
    let workingText: string;
    if (kind === 'on-cost') {
      const rate = rng.pick([10, 15, 20, 25]);
      const f = 1 - rate / 100;
      const cost = costFor(rng, [rate / 100, (f * f * rate) / 100, f * f]);
      if (cost === null) return null;
      const book = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: 12 }, 'wdv', 2).at(-1)?.closing ?? NaN;
      const right = wdvAnnual(book, rate);
      const charged = (cost * rate) / 100;
      amount = charged - right;
      dir = 'understated';
      text = rng.pick([
        `${s.owner} depreciates its ${s.asset.the} at ${rate}% a year on the written-down value method. For the year ending ${yearEnd(y)}, the accountant applied the rate to the original cost by mistake. What is the effect of this error?`,
        `For the year ending ${yearEnd(y)}, the depreciation on the ${s.asset.the} of ${s.owner}, which is depreciated at ${rate}% a year on the written-down value method, was worked out on the original cost by mistake. How are the accounts affected?`,
        `The accountant of ${s.owner} charged ${rate}% on the original cost of its ${s.asset.the} by mistake for the year ending ${yearEnd(y)}, although the business uses the written-down value method at that rate. What is the effect on the accounts?`,
      ]);
      tables = [table(['Original cost', `Book value on ${yearStart(y)}`, 'Rate (written-down value)'], [[rupees(cost), rupees(book), `${rate}%`]])];
      wrongAmount = { value: charged, mistake: 'Took the whole charge made as the error.', why: 'Only the excess over the correct charge is an error.' };
      workingText = `Charged ${rupees(cost)} × ${rate}% = ${rupees(charged)}; correct ${rupees(book)} × ${rate}% = ${rupees(right)}; excess ${rupees(amount)}.`;
    } else {
      amount = slmAnnual(rng.step(50000, 2000000, 10000), 0, rng.pick([4, 5, 8, 10]));
      tables = [table(['Asset', `Depreciation for the year ending ${yearEnd(y)}`], [[capital(s.asset.the), rupees(amount)]])];
      if (kind === 'omitted') {
        dir = 'overstated';
        text = rng.pick([
          `${s.owner} forgot to record the depreciation on its ${s.asset.the} for the year. What is the effect on the accounts?`,
          `The depreciation on the ${s.asset.the} of ${s.owner} was not recorded for the year. What is the effect of the omission?`,
        ]);
        workingText = `A missing expense of ${rupees(amount)} leaves profit ${rupees(amount)} too high, and the asset is not reduced, so it is also ${rupees(amount)} too high.`;
      } else {
        dir = 'understated';
        text = rng.pick([
          `${s.owner} recorded the depreciation on its ${s.asset.the} for the year twice by mistake. What is the effect on the accounts?`,
          `The depreciation on the ${s.asset.the} of ${s.owner} for the year was entered twice. What is the effect of the error?`,
        ]);
        wrongAmount = { value: amount * 2, mistake: 'Counted both charges as the error.', why: 'One of the two charges was correct; only the extra charge is an error.' };
        workingText = `The extra charge of ${rupees(amount)} makes profit ${rupees(amount)} too low and reduces the asset by ${rupees(amount)} too much.`;
      }
    }
    const correct = effect(dir, amount, amount);
    const errors: CommonError<string>[] = [
      err(effect(flip(dir), amount, amount), 'Reversed the direction of the error.', dir === 'overstated' ? 'An expense left out makes profit too high, and an asset not written down stays too high.' : 'An extra expense makes profit too low and writes the asset down too far.', true),
      err(effect(dir, amount, null), 'Thought only the profit and loss account is affected.', 'The same entry credits the asset account, so the asset’s book value is wrong by the same amount.'),
      err(effect(dir, null, amount), 'Thought only the asset is affected.', 'Depreciation is an expense, so profit is affected as well.'),
      ...(wrongAmount ? [err(effect(dir, wrongAmount.value, wrongAmount.value), wrongAmount.mistake, wrongAmount.why)] : []),
    ];
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
    return {
      prompt: rich(text, tables),
      conventions: ['Depreciation is credited directly to the asset account.', 'The error was not corrected before the final accounts were prepared.'],
      hints: ['Depreciation is debited to the Depreciation Account and credited to the asset account.', 'Ask whether the error makes the expense too low or too high.'],
      working: [{ title: 'Effect of the error', text: workingText }],
      explanation: `${correct}.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const row = q.prompt.tables?.[0]?.rows[0] ?? [];
    let expected: string;
    if (/original cost/.test(t)) {
      const [cost, book, rate] = row.map(readAmount);
      if (cost === undefined || book === undefined || rate === undefined) return false;
      const excess = ((cost - book) * rate) / 100;
      expected = `Net profit understated by ${rupees(excess)}; book value of the asset understated by ${rupees(excess)}`;
    } else {
      const x = readAmount(row[1]);
      const dir = /twice/.test(t) ? 'understated' : 'overstated';
      expected = `Net profit ${dir} by ${rupees(x)}; book value of the asset ${dir} by ${rupees(x)}`;
    }
    return answerText(q) === expected;
  },
};

// ---------------------------------------------------------------- mcq: causes (c1)

const CAUSES = [
  { text: 'Wear and tear from regular use', why: 'Using an asset wears it out, so it is a cause of depreciation.' },
  { text: 'Newer technology making it out of date', why: 'An asset that still works can lose its usefulness when better technology arrives.', key: true as const },
  { text: 'The passing of time, even when it is not used', why: 'Many assets deteriorate with age even when idle.' },
] as const;

const NON_CAUSES = [
  { text: 'Repayment of the loan taken to buy it', mistake: 'Mixed up how the asset was financed with its use.', why: 'Repaying a loan settles a liability; it does not use up the asset.', key: true as const },
  { text: 'A loss made by the business during the year', mistake: 'Thought depreciation depends on the year’s results.', why: 'Depreciation arises from use, time and obsolescence, whatever the profit or loss.' },
  { text: 'A rise in the price of new assets of the same type', mistake: 'Linked depreciation to replacement prices.', why: 'Depreciation spreads the cost incurred; the price of new assets does not cause it.' },
  { text: 'The insurance premium paid on it', mistake: 'Mixed up a running expense with depreciation.', why: 'Insurance is a separate expense; it does not use up the asset.' },
] as const;

/** Independent classifier for verify. */
const CAUSE_WORDS = /wear and tear|out of date|passing of time/i;

export const mcqCauseOfDepreciationTemplate: Template<McqQuestion> = {
  ...mcqMeta('A09.mcq-cause-of-depreciation', 'c1', 'easy'),
  generate(rng): McqBody {
    const s = assetScenario(rng);
    const askNot = rng.bool(0.4);
    let correct: string;
    let errors: CommonError<string>[];
    if (askNot) {
      correct = rng.pick(NON_CAUSES).text;
      errors = CAUSES.map((c) =>
        err(c.text, 'key' in c ? 'Thought only physical wear causes depreciation.' : 'Picked a genuine cause of depreciation.', c.why, 'key' in c ? c.key : undefined),
      );
    } else {
      correct = rng.pick(CAUSES).text;
      errors = NON_CAUSES.map((c) => err(c.text, c.mistake, c.why, 'key' in c ? c.key : undefined));
    }
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
    const text = askNot
      ? rng.pick([
          `Which of these is **not** a cause of depreciation of the ${s.asset.the} owned by ${s.owner}?`,
          `${s.owner} lists reasons why its ${s.asset.the} loses value to the business over time. Which one is **not** a cause of depreciation?`,
          `Pick the item that is **not** a cause of depreciation of ${s.asset.a} used by ${s.owner}.`,
        ])
      : rng.pick([
          `Which of these is a cause of depreciation of the ${s.asset.the} owned by ${s.owner}?`,
          `${s.owner} wants to explain why its ${s.asset.the} is depreciated. Which of these is a cause of depreciation?`,
          `Pick the item that is a cause of depreciation of ${s.asset.a} used by ${s.owner}.`,
        ]);
    return {
      prompt: rich(text),
      conventions: [],
      hints: ['Depreciation comes from use, the passing of time and obsolescence.'],
      working: [{ title: 'Causes of depreciation', text: 'Wear and tear, the passing of time and obsolescence use up an asset. Financing, profits, insurance and replacement prices do not.' }],
      explanation: askNot ? `"${correct}" does not use up the asset, so it is not a cause of depreciation.` : `"${correct}" uses up the asset’s service potential, so it causes depreciation.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const askNot = q.prompt.text.includes('**not**');
    return CAUSE_WORDS.test(answerText(q)) !== askNot;
  },
};

// ---------------------------------------------------------------- mcq: method suits asset (c2)

const WDV_SITUATIONS = [
  (s: AssetScenario) => `${s.owner} expects its ${s.asset.the} to need more repairs each year as it ages, and to be most productive in its early years.`,
  (s: AssetScenario) => `The ${s.asset.the} of ${s.owner} gives most of its useful output in the first few years and needs more repairs each year as it ages.`,
  (s: AssetScenario) => `${s.owner} finds that its ${s.asset.the} is most productive in its early years, while repair bills climb as it gets older.`,
];

const SLM_SITUATIONS = [
  (s: AssetScenario) => `${s.owner} has paid a lump-sum premium for a ten-year lease of a godown. The godown serves the business equally in every year of the lease and needs no repairs from the business.`,
  (s: AssetScenario) => `${s.owner} has bought office furniture that will be used to the same extent every year of its life, with very little repair cost.`,
  (s: AssetScenario) => `${s.owner} has fitted out its office with steel storage racks that will be used to the same extent every year, with almost no repairs.`,
];

/** Independent classifier for verify: rising repairs or early productivity suit the falling charge. */
const WDV_SIGNS = /more repairs|most productive|repair bills climb/;

export const mcqMethodSuitsAssetTemplate: Template<McqQuestion> = {
  ...mcqMeta('A09.mcq-method-suits-asset', 'c2', 'medium'),
  generate(rng): McqBody {
    const s = assetScenario(rng);
    const wdv = rng.bool();
    const situation = rng.pick(wdv ? WDV_SITUATIONS : SLM_SITUATIONS)(s);
    const WDV_REASON = 'the charge is highest in the early years and falls as repairs rise';
    const EVEN_REASON = 'the benefit is used up evenly over the years';
    const correct = wdv ? `Written-down value method, because ${WDV_REASON}` : `Straight-line method, because ${EVEN_REASON}`;
    const errors: CommonError<string>[] = wdv
      ? [
          err(`Straight-line method, because ${WDV_REASON}`, 'Mixed up the two methods.', 'Under the straight-line method the charge is the same every year; the falling charge belongs to the written-down value method.', true),
          err('Straight-line method, because it is the simplest to calculate', 'Chose the method for convenience.', 'AS 10 requires the method to reflect the pattern in which the asset’s benefits are used up.'),
          err('Written-down value method, because it writes the asset off to nil by the end of its life', 'Thought the written-down value method reaches nil.', 'A fixed rate on a falling balance never brings the book value down to nil.'),
          err('Straight-line method, because it gives the highest charge in the first year', 'Gave the straight-line method a feature of the written-down value method.', 'Under the straight-line method every year’s charge is the same.'),
        ]
      : [
          err(`Written-down value method, because ${EVEN_REASON}`, 'Mixed up the two methods.', 'Benefit used up evenly matches an equal charge each year, which is the straight-line method.', true),
          err('Written-down value method, because it writes the asset off to nil by the end of the period', 'Thought the written-down value method reaches nil.', 'A fixed rate on a falling balance never brings the book value down to nil.'),
          err('Written-down value method, because the charge rises in later years', 'Thought the written-down value charge rises over time.', 'On the written-down value method the charge falls every year.'),
          err('Straight-line method, because it gives the highest charge in the first year', 'Gave the straight-line method a feature of the written-down value method.', 'Under the straight-line method every year’s charge is the same.'),
        ];
    const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
    return {
      prompt: rich(`${situation} Which depreciation method suits this asset best, and why?`),
      conventions: ['The method should reflect the pattern in which the asset’s benefits are used up, as per AS 10.'],
      hints: ['Match the method to how the benefits from the asset are used up.', 'Under one method the charge is equal every year; under the other it falls.'],
      working: [
        {
          title: 'Match the pattern',
          text: wdv
            ? 'Benefits are greatest early and repairs rise later, so a charge that starts high and falls fits: the written-down value method.'
            : 'The benefit is the same every year, so an equal charge each year fits: the straight-line method.',
        },
      ],
      explanation: `${correct}.`,
      options,
      answer,
      errors: optionErrors,
    };
  },
  verify(q) {
    const expectWdv = WDV_SIGNS.test(q.prompt.text);
    const text = answerText(q);
    return expectWdv
      ? text.startsWith('Written-down value method') && text.includes('falls as repairs rise')
      : text.startsWith('Straight-line method') && text.includes('used up evenly');
  },
};

export const theoryTemplates: Template[] = [
  tfWdvUniformChargeTemplate,
  tfLandNotDepreciatedTemplate,
  tfChangeMethodEstimateTemplate,
  tfDepreciationCashTemplate,
  tfAmortisationVsDepreciationTemplate,
  tfProvisionAccountTemplate,
  mcqIdentifyMethodTemplate,
  mcqFactorNotRelevantTemplate,
  mcqEffectOnProfitTemplate,
  mcqCauseOfDepreciationTemplate,
  mcqMethodSuitsAssetTemplate,
] as Template[];
