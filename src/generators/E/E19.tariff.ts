/**
 * E19 tariffs: the forms of tariff and the duty each one collects (c6), and what a tariff does to
 * prices, output, imports and revenue (c7). Duty questions print one consignment; effect questions
 * print a demand and supply schedule. Every wrong figure is the exact result of one named slip, and
 * each verify recomputes from the printed question by a different route.
 */
import { rich, table } from '@/content/rich';
import type { McqQuestion, TfQuestion } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { categoryTemplate, fixedMcqTemplate, pickTemplate, termTemplate, tfStatementTemplate } from './E01.shared';
import type { Category, FixedMcq, Sided, Statement, Term } from './E01.shared';
import { RUPEES, PERCENT } from '../shared/objective';
import {
  DUTY_BASE,
  TWO_DP,
  WORLD_PRICE_FIXED,
  count,
  err,
  mcqMeta,
  numericMcq,
  own,
  readNumber,
  rupees,
  rupeesIn,
  shows,
  unitsFormat,
  withRetries,
  type McqBody,
} from './E19.shared';

// ---------------------------------------------------------------- imported goods

interface Import {
  name: string;
  /** Singular of the unit, as in 'per bale'. */
  unit: string;
  units: string;
  prices: readonly number[];
}

const IMPORTS: readonly Import[] = [
  { name: 'mobile chargers', unit: 'charger', units: 'chargers', prices: [200, 250, 300, 400] },
  { name: 'cotton yarn', unit: 'bale', units: 'bales', prices: [8000, 10000, 12000, 15000] },
  { name: 'olive oil', unit: 'tin', units: 'tins', prices: [1200, 1500, 1800, 2000] },
  { name: 'ceiling fans', unit: 'fan', units: 'fans', prices: [1000, 1200, 1500, 1600] },
  { name: 'copper wire', unit: 'coil', units: 'coils', prices: [2000, 2500, 3000, 4000] },
  { name: 'wrist watches', unit: 'watch', units: 'watches', prices: [800, 1000, 1500, 2000] },
];

/** '300 bales of cotton yarn', or '300 ceiling fans' for a good counted in its own name. */
const consignmentNoun = (good: Import) => (['cotton yarn', 'olive oil', 'copper wire'].includes(good.name) ? `${good.units} of ${good.name}` : good.name);

const FIRMS = ['Kaveri Imports', 'Sahyadri Traders', 'Godavari Overseas', 'Konark Impex', 'Teesta Trading Co.', 'Nilgiri Exim'] as const;

// ---------------------------------------------------------------- c6 easy: forms of tariff by name

export const TARIFF_TERMS: Term[] = [
  { term: 'Specific tariff', definition: 'A duty of a fixed amount of money on each physical unit, or on the weight or measure, of the good.', confused: 'Ad valorem tariff' },
  { term: 'Ad valorem tariff', definition: 'A duty charged as a fixed percentage of the value of the good.', confused: 'Specific tariff' },
  { term: 'Mixed tariff', definition: 'A duty stated both as a percentage of value and as an amount per unit, with only one of the two charged, for example whichever gives more.', confused: 'Compound tariff' },
  { term: 'Compound tariff', definition: 'A duty worked out on both value and quantity, with the percentage duty and the per-unit duty added together.', confused: 'Mixed tariff' },
  { term: 'Technical tariff', definition: 'A duty worked out on the specific contents of the imported good, that is, on its components or related items.', confused: 'Compound tariff' },
  { term: 'Tariff rate quota', definition: 'A lower duty on imports up to a set quantity and a much higher duty on imports beyond it.', confused: 'Prohibitive tariff' },
  { term: 'Bound tariff', definition: 'A legal commitment by a WTO member not to raise the duty on a product above a stated level.', confused: 'Applied tariff' },
  { term: 'Applied tariff', definition: 'The duty actually charged on imports on a most-favoured-nation basis, which cannot exceed the committed ceiling.', confused: 'Bound tariff' },
  { term: 'Preferential tariff', definition: 'A duty lower than the most-favoured-nation rate, charged on goods from a partner under a trade agreement or a special scheme.', confused: 'Most-favoured-nation tariff' },
  { term: 'Most-favoured-nation tariff', definition: 'The duty a country promises to charge on imports from other WTO members, unless a preferential agreement applies.', confused: 'Preferential tariff' },
  { term: 'Escalated tariff', definition: 'A duty structure in which the rate rises as a product moves along the value chain, so finished goods pay more than raw materials.', confused: 'Variable tariff' },
  { term: 'Variable tariff', definition: 'A duty set so as to bring the price of an imported good up to the domestic support price.', confused: 'Escalated tariff' },
  { term: 'Prohibitive tariff', definition: 'A duty set so high that no imports can enter.', confused: 'Tariff rate quota' },
  { term: 'Import subsidy', definition: 'A payment per unit, or a percentage of value, made for importing a good; in effect a negative tariff.', confused: 'Preferential tariff' },
];

export const tariffTermTemplate = own(
  termTemplate({
    name: 'tariff-form',
    conceptId: 'c6',
    difficulty: 'easy',
    terms: TARIFF_TERMS,
    noun: 'form of tariff',
    hint: 'Ask how the duty is worked out: on quantity, on value, on both, or by a rule such as a ceiling or a quota.',
  }),
);

// ---------------------------------------------------------------- c6 easy: ad valorem duty

export const adValoremTemplate: Template<McqQuestion> = {
  ...mcqMeta('ad-valorem-duty', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(IMPORTS);
    const firm = rng.pick(FIRMS);
    const price = rng.pick(good.prices);
    const n = rng.step(20, 200, 20);
    const rate = rng.pick([15, 20, 25, 30, 40]);
    const value = n * price;
    const duty = (value * rate) / 100;
    return numericMcq(rng, {
      prompt: rich(`${firm} imports ${count(n)} ${consignmentNoun(good)}, valued at ${rupees(price)} each. The ad valorem tariff is ${rate}%. How much duty is payable on the consignment?`),
      conventions: [DUTY_BASE],
      hints: ['An ad valorem tariff is a percentage of value, so find the value of the whole consignment first.'],
      working: [
        { title: 'Value', text: `${count(n)} × ${rupees(price)} = ${rupees(value)}` },
        { title: 'Duty', text: `${rate}% of ${rupees(value)} = ${rupees(duty)}` },
      ],
      explanation: `The duty is ${rate}% of the value of ${rupees(value)}, which is ${rupees(duty)}.`,
      answer: duty,
      errors: [
        err(value + duty, 'Added the duty to the value.', 'That is the cost of the consignment with duty; the question asks for the duty alone.', true),
        err(n * rate, 'Treated the rate as rupees per unit, as in a specific tariff.', `${rate}% is a share of value, not ${rupees(rate)} on each unit.`),
        err((value * rate) / (100 + rate), 'Treated the stated value as already including the duty.', 'The rate is charged on the stated value itself.'),
        err((price * rate) / 100, 'Worked out the duty on one unit only.', 'The consignment has more than one unit.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [price] = rupeesIn(q.prompt.text);
    const n = readNumber(q.prompt.text.split(' imports ')[1]);
    const rate = readNumber(/tariff is ([\d.]+)%/.exec(q.prompt.text)?.[1]);
    if (price === undefined) return false;
    return shows(q, (n / 100) * rate * price);
  },
};

// ---------------------------------------------------------------- c6 medium: mixed and compound

export const mixedTemplate: Template<McqQuestion> = {
  ...mcqMeta('mixed-duty', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(IMPORTS);
    const firm = rng.pick(FIRMS);
    const price = rng.pick(good.prices);
    const n = rng.step(50, 400, 50);
    const rate = rng.pick([5, 8, 10, 12, 15, 20]);
    const perUnit = (price * rng.pick([6, 8, 10, 12, 15, 18])) / 100;
    const higher = rng.bool();
    const av = (n * price * rate) / 100;
    const sp = n * perUnit;
    if (av === sp || !Number.isInteger(av) || !Number.isInteger(perUnit)) return null;
    const answer = higher ? Math.max(av, sp) : Math.min(av, sp);
    const other = higher ? Math.min(av, sp) : Math.max(av, sp);
    const word = higher ? 'higher' : 'lower';
    return numericMcq(rng, {
      prompt: rich(`${firm} imports ${count(n)} ${consignmentNoun(good)}, valued at ${rupees(price)} each. The tariff is ${rate}% ad valorem or ${rupees(perUnit)} per ${good.unit}, whichever is ${word}. How much duty is payable on the consignment?`),
      conventions: [DUTY_BASE],
      hints: ['A mixed tariff is worked out both ways, and then only one of the two is charged.'],
      working: [
        { title: 'Ad valorem basis', text: `${rate}% of ${rupees(n * price)} = ${rupees(av)}` },
        { title: 'Specific basis', text: `${count(n)} × ${rupees(perUnit)} = ${rupees(sp)}` },
        { title: `The ${word}`, text: rupees(answer) },
      ],
      explanation: `The two bases give ${rupees(av)} and ${rupees(sp)}. The ${word} of the two, ${rupees(answer)}, is charged.`,
      answer,
      errors: [
        err(av + sp, 'Added the two duties, as in a compound tariff.', 'A mixed tariff charges one basis or the other, never both.', true),
        err(other, `Took the ${higher ? 'lower' : 'higher'} of the two.`, `The tariff says whichever is ${word}.`),
        err((av + sp) / 2, 'Took the average of the two duties.', 'Only one of the two figures is charged.'),
        err(n * price + answer, 'Added the value of the goods to the duty.', 'The question asks for the duty alone.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [price, perUnit] = rupeesIn(q.prompt.text);
    const n = readNumber(q.prompt.text.split(' imports ')[1]);
    const rate = readNumber(/The tariff is ([\d.]+)%/.exec(q.prompt.text)?.[1]);
    if (price === undefined || perUnit === undefined) return false;
    // Duty per unit on each basis, chosen before multiplying by the units.
    const each = [(price * rate) / 100, perUnit];
    const pick = q.prompt.text.includes('whichever is higher') ? Math.max(...each) : Math.min(...each);
    return shows(q, pick * n);
  },
};

export const compoundTemplate: Template<McqQuestion> = {
  ...mcqMeta('compound-duty', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(IMPORTS);
    const firm = rng.pick(FIRMS);
    const price = rng.pick(good.prices);
    const n = rng.step(50, 400, 50);
    const rate = rng.pick([5, 8, 10, 12, 15, 20]);
    const perUnit = (price * rng.pick([5, 8, 10, 12])) / 100;
    const av = (n * price * rate) / 100;
    const sp = n * perUnit;
    if (av === sp || !Number.isInteger(av) || !Number.isInteger(perUnit)) return null;
    const total = av + sp;
    return numericMcq(rng, {
      prompt: rich(`${firm} imports ${count(n)} ${consignmentNoun(good)}, valued at ${rupees(price)} each. The compound tariff is ${rate}% ad valorem plus ${rupees(perUnit)} per ${good.unit}. How much duty is payable on the consignment?`),
      conventions: [DUTY_BASE],
      hints: ['A compound tariff charges both parts, so work out each and add them.'],
      working: [
        { title: 'Ad valorem part', text: `${rate}% of ${rupees(n * price)} = ${rupees(av)}` },
        { title: 'Specific part', text: `${count(n)} × ${rupees(perUnit)} = ${rupees(sp)}` },
        { title: 'Total', text: `${rupees(av)} + ${rupees(sp)} = ${rupees(total)}` },
      ],
      explanation: `A compound tariff adds the percentage duty and the per-unit duty, which gives ${rupees(total)}.`,
      answer: total,
      errors: [
        err(Math.max(av, sp), 'Took the higher of the two parts, as in a mixed tariff.', 'A compound tariff charges both parts together.', true),
        err(Math.min(av, sp), 'Took only the lower part.', 'A compound tariff charges both parts together.'),
        err(sp + (price * rate) / 100, 'Charged the percentage on the value of one unit only.', 'The percentage applies to the value of the whole consignment.'),
        err(n * price + total, 'Added the value of the goods to the duty.', 'The question asks for the duty alone.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [price, perUnit] = rupeesIn(q.prompt.text);
    const n = readNumber(q.prompt.text.split(' imports ')[1]);
    const rate = readNumber(/tariff is ([\d.]+)%/.exec(q.prompt.text)?.[1]);
    if (price === undefined || perUnit === undefined) return false;
    return shows(q, n * ((price * rate) / 100 + perUnit));
  },
};

// ---------------------------------------------------------------- c6 medium: specific tariff as prices rise

export const specificProtectionTemplate: Template<McqQuestion> = {
  ...mcqMeta('specific-duty-as-share', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(IMPORTS);
    const p1 = rng.pick(good.prices);
    const share = rng.pick([10, 15, 20, 25, 30]);
    const duty = (p1 * share) / 100;
    const p2 = p1 * rng.pick([1.25, 1.5, 2]);
    if (!Number.isInteger(duty) || !Number.isInteger(p2)) return null;
    const after = (duty / p2) * 100;
    return numericMcq(rng, {
      prompt: rich(`A country charges a specific tariff of ${rupees(duty)} per ${good.unit} on ${good.name}. The world price then rises from ${rupees(p1)} to ${rupees(p2)} per ${good.unit}, and the tariff stays as it is. What is the duty now, as a percentage of the price?`),
      conventions: ['The percentage is the duty per unit ÷ the world price per unit.', TWO_DP],
      hints: ['A specific tariff is a fixed amount of money, so it does not rise with the price.'],
      working: [
        { title: 'Before', text: `${rupees(duty)} ÷ ${rupees(p1)} = ${share}%` },
        { title: 'After', text: `${rupees(duty)} ÷ ${rupees(p2)} = ${roundTo(after, 2).toFixed(2)}%` },
      ],
      explanation: `The duty stays at ${rupees(duty)} while the price rises, so its protective value falls from ${share}% to ${roundTo(after, 2).toFixed(2)}% of the price.`,
      answer: after,
      errors: [
        err(share, 'Kept the old percentage.', 'A specific tariff is fixed in rupees, so as a share of a higher price it falls.', true),
        err((duty / (p2 + duty)) * 100, 'Divided by the price plus the duty.', 'The percentage is measured on the world price.'),
        err(share - after, 'Gave the fall in the percentage.', 'The question asks for the percentage now.'),
        err((share * p2) / p1, 'Raised the percentage in line with the price.', 'That is how the rupee duty of an ad valorem tariff moves; a specific tariff does not move.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const [duty, , p2] = rupeesIn(q.prompt.text);
    if (duty === undefined || p2 === undefined) return false;
    return shows(q, 100 / (p2 / duty));
  },
};

// ---------------------------------------------------------------- c6 medium: responses to distortions

export const TRIGGER_RESPONSES: Category[] = [
  {
    name: 'Anti-dumping duty',
    meaning: 'An extra import duty that offsets a foreign firm’s unfair price advantage when it sells abroad below its home price or below its full average cost.',
    confused: 'Countervailing duty',
    scenes: [
      'A foreign tyre maker sells tyres in India well below the price it charges at home, and Indian tyre makers are seriously hurt. India adds a duty to bring the price advantage to an end.',
      'A foreign exporter of glass sheets prices them in its export market below its own full average cost, in order to drive the local makers out. The importing country adds a duty to offset this.',
    ],
  },
  {
    name: 'Countervailing duty',
    meaning: 'An import duty that offsets artificially low prices made possible by export subsidies or tax concessions from the exporter’s own government.',
    confused: 'Anti-dumping duty',
    scenes: [
      'A foreign government pays its fertiliser makers a cash grant on every tonne they export, so their prices abroad are low. The importing country adds a duty equal to the benefit.',
      'Exporters of ceramic tiles in another country get a tax concession from their government on export sales. To remove the benefit, the importing country charges an extra duty.',
    ],
  },
  {
    name: 'Safeguard measure',
    meaning: 'A temporary, non-discriminatory restriction on imports of a product when a surge in those imports injures, or threatens serious injury to, the domestic industry.',
    confused: 'Anti-dumping duty',
    scenes: [
      'Imports of a kitchen appliance jump sharply in one year at normal market prices, and domestic makers face serious injury. The country limits the imports from all sources for a limited period.',
      'A sudden surge of imports threatens a country’s bicycle makers, although no exporter is underpricing or subsidised. For two years, the country restricts these imports from every source.',
    ],
  },
  {
    name: 'Prohibitive tariff',
    meaning: 'A duty set so high that no imports can enter.',
    confused: 'Safeguard measure',
    scenes: ['A country charges a duty on imported marble so high that importers cannot sell at any price buyers will pay, and imports stop altogether.', 'After a new duty on foreign toys, not one toy is imported, because the price with duty is above what any buyer would pay.'],
  },
  {
    name: 'Variable tariff',
    meaning: 'A duty fixed so as to bring the price of an imported commodity up to the domestic support price.',
    confused: 'Safeguard measure',
    scenes: ['The duty on imported maize is reset whenever its world price moves, so that imported maize always reaches the price at which the government supports local farmers.', 'A country adjusts its duty on imported soybeans each month by exactly the gap between the landed price and the domestic support price.'],
  },
];

export const triggerResponseTemplate = own(
  categoryTemplate({
    name: 'response-to-distortion',
    conceptId: 'c6',
    difficulty: 'medium',
    categories: TRIGGER_RESPONSES,
    ask: 'Which measure is this?',
    hint: 'Ask what the measure answers: a low price set by the exporting firm, a low price paid for by a foreign government, a sudden surge, a support price to be reached, or a level that stops imports altogether.',
  }),
);

// ---------------------------------------------------------------- c6 complex: tariff rate quota

export const tariffRateQuotaTemplate: Template<McqQuestion> = {
  ...mcqMeta('tariff-rate-quota', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(IMPORTS);
    const firm = rng.pick(FIRMS);
    const price = rng.pick(good.prices);
    const quota = rng.step(200, 600, 100);
    const extra = rng.step(50, 300, 50);
    const low = rng.pick([0, 5, 10]);
    const high = rng.pick([30, 40, 50, 60]);
    const total = quota + extra;
    const inside = (quota * price * low) / 100;
    const outside = (extra * price * high) / 100;
    const duty = inside + outside;
    const lowText = low === 0 ? 'free of duty' : `at ${low}% ad valorem`;
    return numericMcq(rng, {
      prompt: rich(`Under a tariff rate quota, the first ${count(quota)} ${consignmentNoun(good)} imported in a year enter ${lowText}, and any more pay ${high}% ad valorem. ${firm} is the only importer this year and brings in ${count(total)} ${good.units}, valued at ${rupees(price)} each. How much duty is payable in total?`),
      conventions: [DUTY_BASE],
      hints: ['Split the imports at the quota: each part pays its own rate.'],
      working: [
        { title: 'Within the quota', text: `${count(quota)} × ${rupees(price)} × ${low}% = ${rupees(inside)}` },
        { title: 'Above the quota', text: `${count(extra)} × ${rupees(price)} × ${high}% = ${rupees(outside)}` },
        { title: 'Total', text: `${rupees(inside)} + ${rupees(outside)} = ${rupees(duty)}` },
      ],
      explanation: `The rate above the quota applies only to the ${count(extra)} ${good.units} beyond it, so the total duty is ${rupees(duty)}.`,
      answer: duty,
      errors: [
        err((total * price * high) / 100, 'Charged the higher rate on all the imports.', 'The higher rate applies only to imports above the quota.', true),
        err((total * price * low) / 100, 'Charged the lower rate on all the imports.', 'Imports above the quota pay the higher rate.'),
        err((quota * price * high) / 100 + (extra * price * low) / 100, 'Swapped the two rates.', 'The lower rate is for imports within the quota.'),
        err((quota * price * high) / 100, 'Charged the higher rate on the quota quantity.', 'The higher rate is charged on the quantity above the quota.'),
        err(total * price + duty, 'Added the value of the goods to the duty.', 'The question asks for the duty alone.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const nums = [...q.prompt.text.matchAll(/(\d[\d,]*)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const quota = nums[0] ?? NaN;
    const high = Number(/pay (\d+)% ad valorem/.exec(q.prompt.text)?.[1]);
    const low = q.prompt.text.includes('free of duty') ? 0 : Number(/at (\d+)% ad valorem/.exec(q.prompt.text)?.[1]);
    const total = Number(/brings in ([\d,]+) /.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
    const [price] = rupeesIn(q.prompt.text);
    if (price === undefined) return false;
    // The whole quantity at the high rate, less the rebate earned by the quota units.
    return shows(q, price * ((total * high) / 100 - (quota * (high - low)) / 100));
  },
};

// ---------------------------------------------------------------- c6 complex: reasoning about tariff forms

export const TARIFF_CASES: FixedMcq[] = [
  {
    prompt: 'A country’s bound tariff on tyres is 40% and it charges 25% today. Which of these can it do without negotiating with its trading partners?',
    correct: 'Raise the charged rate to 35%.',
    wrong: [
      err('Raise the charged rate to 45%.', 'Thought the charged rate can go above the bound rate.', 'The bound rate is the ceiling; going above it needs negotiation and compensation for partners.', true),
      err('Do nothing: the charged rate must always equal the bound rate.', 'Thought applied and bound rates must be equal.', 'A member is free to charge any rate up to the bound level.'),
      err('Withdraw the binding by announcing it at home.', 'Thought a binding can be dropped alone.', 'Once bound, a rate can be raised only after negotiating with and compensating trading partners.'),
    ],
    working: 'The applied rate may be anything up to the bound rate. 35% is within 40%; 45% is not.',
    explanation: 'The bound tariff is a ceiling, and the applied tariff can move freely below it.',
  },
  {
    prompt: 'Country D charges 2% on raw cocoa beans, 8% on cocoa paste and 20% on chocolate. What is the likely effect on a cocoa-growing developing country?',
    correct: 'It stays a supplier of raw beans, because adding value at home makes its goods face higher duties.',
    wrong: [
      err('It is encouraged to set up chocolate factories, because chocolate pays the highest duty.', 'Thought a high duty on a finished good helps those who export it.', 'The high duty falls on the exporter of chocolate, so it discourages manufacturing in the exporting country.', true),
      err('It is not affected, because each stage pays a different rate.', 'Missed the pattern of the rates.', 'Rates that rise with processing are what discriminate against value addition in the exporting country.'),
      err('It pays no duty on any stage, because these are preferential rates.', 'Took a rising rate structure for a preference.', 'Every stage pays a duty; the rates simply rise along the value chain.'),
    ],
    working: 'The rates rise from raw material to finished good: an escalated tariff structure.',
    explanation: 'An escalated tariff protects manufacturing in the importing country and keeps the exporter a supplier of raw materials with little value addition.',
  },
  {
    prompt: 'During a long inflation, a government wants the protection given by its tariff on imported pumps to keep pace with their rising prices. Which form suits this aim better, and what is the drawback of that form?',
    correct: 'Ad valorem; its drawback is the temptation to undervalue goods on invoices.',
    wrong: [
      err('Specific; its drawback is the need to value the goods.', 'Thought a specific tariff keeps pace with prices.', 'A specific tariff is a fixed amount, so its protective value falls as prices rise, and it needs no customs valuation.', true),
      err('Ad valorem; its drawback is that its protective value falls as prices rise.', 'Gave ad valorem the drawback of a specific tariff.', 'An ad valorem tariff keeps its protective value because it rises with the price.'),
      err('Specific; its drawback is the temptation to undervalue goods on invoices.', 'Gave a specific tariff the drawback of an ad valorem tariff.', 'Undervaluing does not reduce a duty fixed per unit.'),
    ],
    working: 'A percentage of value rises with the price; a fixed sum does not. A duty based on value rewards understating the value.',
    explanation: 'An ad valorem tariff preserves its protective value, but it gives importers a reason to understate the value of the goods.',
  },
  {
    prompt: 'A WTO member charges 18% on a good from most members, but 6% on the same good from a partner in a free trade agreement. How are the two rates best described?',
    correct: '18% is the most-favoured-nation rate and 6% is a preferential rate.',
    wrong: [
      err('6% is the most-favoured-nation rate, because the favoured partner pays it.', 'Took most-favoured to mean the lowest rate of all.', 'Despite its name, the MFN rate is the general rate for members; rates under preferential agreements are lower.', true),
      err('18% is a bound rate and 6% is an applied rate.', 'Took the two rates for a ceiling and a charged rate.', 'Both rates are charged here; they differ by the source of the good, not as a ceiling and a charged rate.'),
      err('18% is a compound rate and 6% is a specific rate.', 'Named forms that are about how a duty is calculated.', 'Both are percentages of value; they differ by the source of the good.'),
    ],
    working: 'Members in general pay the MFN rate. A lower rate for a partner under an agreement is preferential.',
    explanation: 'The MFN rate is what members charge one another unless an agreement gives something better, so in practice it is the highest rate between members.',
  },
  {
    prompt: 'A country imposes a countervailing duty on subsidised imports. Why is this called a trigger-price response rather than ordinary protection?',
    correct: 'It is a quick tariff response set off once an unfair distortion in foreign trade is confirmed.',
    wrong: [
      err('It starts whenever imports are cheaper than home goods.', 'Thought lower prices alone justify the response.', 'A lower price from a real comparative advantage is no distortion; the response needs an unfair practice to be confirmed.', true),
      err('It is a ban that takes effect when the price reaches a set level.', 'Took it for a ban.', 'It is a tariff added to offset the distortion; the imports can still enter.'),
      err('It is a subsidy paid to the foreign exporter.', 'Confused the response with the distortion.', 'The subsidy is the distortion; the duty offsets it.'),
    ],
    working: 'Anti-dumping and countervailing duties answer specific unfair practices once they are confirmed.',
    explanation: 'Trigger-price mechanisms are tariff responses that come into play to offset a confirmed trade distortion such as dumping or an export subsidy.',
  },
];

export const tariffReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'tariff-reasoning',
    conceptId: 'c6',
    difficulty: 'complex',
    items: TARIFF_CASES,
    hint: 'Ask how the duty works, who pays it, and what limit or pattern is involved.',
  }),
);

// ---------------------------------------------------------------- c7 easy: what rises, what falls

export const RISES = 'Rises';
export const FALLS = 'Falls';

export const TARIFF_EFFECTS: Sided[] = [
  { text: 'The price of the good in the importing country', side: RISES, why: 'The duty is added to the price at the border, and home producers can charge more as well.', mistake: 'Thought a tariff lowers the home price.' },
  { text: 'The output of home firms that compete with the imports', side: RISES, why: 'The higher home price makes more output worthwhile, and new firms may enter.', mistake: 'Thought home firms make less under a tariff.' },
  { text: 'Employment in the protected home industry', side: RISES, why: 'More home output brings more jobs in that industry.', mistake: 'Thought protection reduces jobs in the protected industry.' },
  { text: 'The surplus of home producers of the good', side: RISES, why: 'They sell more and at a higher price.', mistake: 'Thought home producers lose from a tariff on their rivals.', trap: true },
  { text: 'Government revenue in the importing country', side: RISES, why: 'The government collects the duty on each unit that still comes in.', mistake: 'Thought a tariff lowers the importing government’s revenue.', trap: true },
  { text: 'The volume of the good imported', side: FALLS, why: 'A higher price means less demand and more home output, so fewer imports.', mistake: 'Thought a tariff raises imports.' },
  { text: 'The quantity of the good that home consumers buy', side: FALLS, why: 'They face a higher price, so they buy less.', mistake: 'Thought consumers buy more at a higher price.' },
  { text: 'The surplus of home consumers of the good', side: FALLS, why: 'They pay more and consume less, so they lose consumer surplus.', mistake: 'Thought consumers gain from protection.', trap: true },
  { text: 'The access of foreign exporters to the home market', side: FALLS, why: 'A tariff is an obstacle, so the exporting country’s market access worsens.', mistake: 'Thought a tariff widens exporters’ market access.' },
];

export const tariffEffectTemplate = own(
  pickTemplate({
    name: 'tariff-rises-or-falls',
    conceptId: 'c7',
    difficulty: 'easy',
    asks: { [RISES]: 'Which of these rises as a result?', [FALLS]: 'Which of these falls as a result?' },
    leads: [(c) => `${c.who} reads that the government has put a new import tariff on a good.`, () => 'A country imposes a tariff on an imported good, and the world price stays the same.', (c) => `A class in ${c.town} is tracing what follows when a country imposes an import tariff.`],
    items: TARIFF_EFFECTS,
    hints: ['Start with the price: a tariff raises the home price. Then follow what producers, consumers, the government and importers each do.'],
  }),
);

// ---------------------------------------------------------------- c7 medium: true or false

export const TARIFF_TF: Statement[] = [
  { text: 'A tariff raises the domestic price of an imported good while leaving its world market price unaffected.', truth: true, reason: 'The duty is charged at the border of the importing country, so only the price inside that country rises.', mistake: 'Thought the world price rises along with the home price.', why: 'The duty changes the price in the importing country, not the world market price.' },
  { text: 'A tariff can protect home producers and raise government revenue at the same time.', truth: true, reason: 'Home firms get a higher price, and the government collects the duty on the imports that still come in.', mistake: 'Thought a tariff can do only one of the two.', why: 'Unless the tariff is prohibitive, some imports stay and pay duty.' },
  { text: 'A tariff can encourage inefficient production at home and discourage efficient production abroad.', truth: true, reason: 'By disregarding comparative advantage, it keeps output in the home country that could be made at lower cost elsewhere.', mistake: 'Thought tariffs always improve efficiency.', why: 'A tariff distorts trade away from comparative advantage.' },
  { text: 'Domestic consumers lose consumer surplus when a tariff is imposed.', truth: true, reason: 'They pay a higher price and consume a smaller quantity than under free trade.', mistake: 'Thought consumers are unaffected by a tariff.', why: 'The higher price applies to what they buy from every source.' },
  { text: 'A prohibitive tariff gives the government the largest possible tariff revenue.', truth: false, reason: 'A prohibitive tariff stops all imports, so no duty is collected on them.', mistake: 'Thought the highest rate brings the most revenue.', why: 'Revenue is the duty times the imports, and here the imports are zero.' },
  { text: 'A tariff raises the volume of international trade, because importers must pay more.', truth: false, reason: 'A tariff is an obstacle to trade: it reduces the volume of imports and hence of international trade.', mistake: 'Thought a higher payment means more trade.', why: 'The higher price cuts imports.' },
  { text: 'A tariff benefits home consumers, because they buy from protected home firms.', truth: false, reason: 'Consumers pay more and buy less under a tariff; it is home producers who gain.', mistake: 'Mixed up the gain to producers with a gain to consumers.', why: 'Protection raises the price that consumers pay.' },
  { text: 'A tariff raises government revenue by more than the total duty it charges.', truth: false, reason: 'Government revenue rises by exactly the duty collected on the imports, and by no more.', mistake: 'Thought the revenue gain exceeds the duty.', why: 'Tariff revenue is the duty charged and nothing else.' },
];

export const tfTariffTemplate: Template<TfQuestion> = own(
  tfStatementTemplate({
    name: 'tf-tariff-effects',
    conceptId: 'c7',
    difficulty: 'medium',
    leads: [() => 'Here is a statement about the effects of an import tariff.', (c) => `${c.who} writes this sentence in a revision note on tariffs.`],
    statements: TARIFF_TF,
    hints: ['Follow the higher home price through to consumers, producers, the government and foreign exporters.'],
  }),
);

// ---------------------------------------------------------------- c7 complex: a tariff on a schedule

const SCHEDULE_GOODS = ['table fans', 'pressure cookers', 'electric kettles', 'solar lamps'] as const;

type Ask = 'revenue' | 'imports' | 'output';
const ASK_TEXT: Record<Ask, string> = {
  revenue: 'How much tariff revenue does the government collect?',
  imports: 'By how many units do imports fall because of the tariff?',
  output: 'By how many units does domestic output rise because of the tariff?',
};

export const tariffScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('tariff-on-a-schedule', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(SCHEDULE_GOODS);
    const world = rng.pick([400, 500, 600, 800]);
    const tariff = rng.pick([50, 100, 150]);
    const d0 = rng.step(9000, 14000, 1000);
    const dd = rng.pick([400, 500, 600]);
    const s0 = rng.step(1000, 3000, 500);
    const ds = rng.pick([200, 300, 400]);
    const rows = [0, 1, 2, 3, 4].map((i) => {
      const p = world + 50 * i;
      return { p, d: d0 - dd * i, s: s0 + ds * i };
    });
    const before = rows[0];
    const after = rows.find((r) => r.p === world + tariff);
    if (before === undefined || after === undefined) return null;
    const m0 = before.d - before.s;
    const m1 = after.d - after.s;
    if (m1 <= 0) return null;
    const ask = rng.pick<Ask>(['revenue', 'imports', 'output']);
    const prompt = rich(`The table gives the home market for ${good}. The world price is ${rupees(world)}, and the country imposes a specific tariff of ${rupees(tariff)} per unit. ${ASK_TEXT[ask]}`, [
      table(
        ['Price', 'Quantity demanded (units)', 'Quantity supplied at home (units)'],
        rows.map((r) => [rupees(r.p), count(r.d), count(r.s)]),
      ),
    ]);
    const conventions = [WORLD_PRICE_FIXED, 'Imports = quantity demanded − quantity supplied at home.'];
    const hints = [`The home price becomes ${rupees(world)} + ${rupees(tariff)}. Read both rows of the table.`];
    const working = [
      { title: 'Free trade', text: `At ${rupees(before.p)}: imports = ${count(before.d)} − ${count(before.s)} = ${count(m0)} units` },
      { title: 'With the tariff', text: `At ${rupees(after.p)}: imports = ${count(after.d)} − ${count(after.s)} = ${count(m1)} units` },
    ];
    if (ask === 'revenue') {
      return numericMcq(rng, {
        prompt,
        conventions,
        hints,
        working: [...working, { title: 'Revenue', text: `${rupees(tariff)} × ${count(m1)} = ${rupees(tariff * m1)}` }],
        explanation: `The duty is collected only on the ${count(m1)} units still imported, so the revenue is ${rupees(tariff * m1)}.`,
        answer: tariff * m1,
        errors: [
          err(tariff * m0, 'Charged the tariff on the imports of free trade.', 'Imports fall once the tariff is imposed; the duty is collected on the new, smaller imports.', true),
          err(tariff * after.d, 'Charged the tariff on everything consumed.', 'Home output pays no import duty.'),
          err(after.p * m1, 'Multiplied imports by the home price.', 'The government collects only the tariff, not the whole price.'),
          err(world * m1, 'Multiplied imports by the world price.', 'The world price goes to the foreign seller; the government collects the tariff.'),
        ],
        format: RUPEES,
      });
    }
    if (ask === 'imports') {
      const fall = m0 - m1;
      return numericMcq(rng, {
        prompt,
        conventions,
        hints,
        working: [...working, { title: 'Fall in imports', text: `${count(m0)} − ${count(m1)} = ${count(fall)} units` }],
        explanation: `Consumers buy less and home firms make more, so imports fall by ${count(fall)} units.`,
        answer: fall,
        errors: [
          err(m1, 'Gave the imports after the tariff.', 'The question asks for the fall, so the new imports are taken from the old.', true),
          err(before.d - after.d, 'Counted only the fall in demand.', 'Home output also replaces imports.'),
          err(after.s - before.s, 'Counted only the rise in home output.', 'Consumers also buy less.'),
          err(m0, 'Gave the imports of free trade.', 'The question asks for the fall, not the original level.'),
        ],
        format: unitsFormat,
      });
    }
    const rise = after.s - before.s;
    return numericMcq(rng, {
      prompt,
      conventions,
      hints,
      working: [...working, { title: 'Rise in home output', text: `${count(after.s)} − ${count(before.s)} = ${count(rise)} units` }],
      explanation: `The higher home price lifts home supply from ${count(before.s)} to ${count(after.s)} units.`,
      answer: rise,
      errors: [
        err(m0 - m1, 'Gave the fall in imports.', 'Part of the fall in imports comes from consumers buying less, so it is larger than the rise in home output.', true),
        err(before.d - after.d, 'Gave the fall in demand.', 'The question is about what home firms supply.'),
        err(after.s, 'Gave the new home output.', 'The question asks for the rise.'),
        err(m1, 'Gave the imports after the tariff.', 'Imports are not home output.'),
      ],
      format: unitsFormat,
    });
  }),
  verify(q) {
    const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => r.map(readNumber));
    const [world, tariff] = rupeesIn(q.prompt.text);
    if (world === undefined || tariff === undefined) return false;
    const at = (p: number) => rows.find((r) => r[0] === p);
    const before = at(world);
    const after = at(world + tariff);
    if (before === undefined || after === undefined) return false;
    const [, d0 = NaN, s0 = NaN] = before;
    const [, d1 = NaN, s1 = NaN] = after;
    if (q.prompt.text.endsWith(ASK_TEXT.revenue)) return shows(q, tariff * d1 - tariff * s1);
    if (q.prompt.text.endsWith(ASK_TEXT.imports)) return shows(q, d0 - d1 + (s1 - s0));
    if (q.prompt.text.endsWith(ASK_TEXT.output)) return shows(q, s1 - s0);
    return false;
  },
};
