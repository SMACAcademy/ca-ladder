import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

const WHOLE = 'Answer in whole rupees.';
const LAW = 'Income-tax Act, 2025, tax year 2026-27.';

type Band = readonly [number, number];
const DEFAULT_BANDS: Band[] = [[400000, 5], [800000, 10], [1200000, 15], [1600000, 20], [2000000, 25], [2400000, 30]];
const bandTax = (ti: number, bands: Band[]) =>
  bands.reduce((sum, [from, rate], i) => {
    const to = i + 1 < bands.length ? bands[i + 1]![0] : Infinity;
    return sum + (Math.max(0, Math.min(ti, to) - from) * rate) / 100;
  }, 0);
const defTax = (ti: number) => bandTax(ti, DEFAULT_BANDS);
const optTax = (ti: number, exempt = 250000) => bandTax(ti, [[exempt, 5], [500000, 20], [1000000, 30]]);
const cess = (tax: number) => (tax * 104) / 100;
const ten = (n: number) => Math.round(n / 10) * 10;

export const { pack, templates } = defineGuide('T14', {
  summary: 'Putting all five heads together: total income, slab and special rates, rebate, surcharge, cess, alternate minimum tax and the choice of regime.',
  under: LAW,
  concepts: [
    { id: 'c1', title: 'The route to total income', oneLiner: 'Status, heads, clubbing, losses, gross total income, Chapter VIII deductions, then round to ₹ 10.', links: ['c2', 'c3'] },
    { id: 'c2', title: 'Income earned in different capacities', oneLiner: 'Partner’s salary and interest are business income; share of profit and of HUF income is exempt; some income of others is clubbed.', links: ['c1'] },
    { id: 'c3', title: 'Slab rates and special rates', oneLiner: 'Apply special rates to lottery and capital gains and slab rates to the balance; a resident may use any unused exemption against gains.', links: ['c4', 'c5'] },
    { id: 'c4', title: 'Rebate and marginal relief', oneLiner: 'A resident individual gets up to ₹ 60,000 (default) or ₹ 12,500 (optional), with relief just above ₹ 12 lakh.', links: ['c3'] },
    { id: 'c5', title: 'Surcharge and cess', oneLiner: 'Surcharge starts above ₹ 50 lakh with marginal relief; cess of 4% is added last.', links: ['c3', 'c6'] },
    { id: 'c6', title: 'Alternate minimum tax', oneLiner: 'Optional-regime taxpayers claiming certain deductions pay at least 18.5% of adjusted total income when it exceeds ₹ 20 lakh.', links: ['c7'] },
    { id: 'c7', title: 'Choosing the regime and settling tax', oneLiner: 'Compare both regimes, deduct tax at source and advance tax, and round the balance to ₹ 10.', links: ['c1', 'c6'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'Think of a recipe. Each head of income is one ingredient, prepared by its own rules. Only when all are ready do you mix them, take out the deductions and then put the tax on top. A mistake in the order spoils the dish.\n\nThis topic is the whole dish: **residential status, five heads, clubbing, set-off, deductions, total income, tax, credits**. Before any figure, note three things: the **tax year**, the **residential status** and the **tax regime**.',
    },
    {
      type: 'steps',
      title: 'The order of a full computation',
      steps: [
        { title: 'Residential status', md: 'It decides which income counts.' },
        { title: 'Five heads', md: 'Salaries, house property, business or profession, capital gains, other sources. Apply each head’s own deductions.' },
        { title: 'Clubbing', md: 'Add income of spouse, son’s wife or minor child where the law says so.' },
        { title: 'Set-off of losses', md: 'Within a head, then across heads, then carry forward.' },
        { title: 'Gross total income and deductions', md: 'Take off Chapter VIII deductions to get total income; round to the nearest ₹ 10.' },
        { title: 'Tax', md: 'Special rates on special income, slabs on the rest; then rebate or surcharge, then cess.' },
        { title: 'Credits', md: 'Deduct tax at source, tax collected and advance tax. Round the balance or refund to the nearest ₹ 10.' },
      ],
    },
    {
      type: 'table',
      table: {
        caption: 'Slab rates, tax year 2026-27',
        head: ['Default regime', 'Rate', 'Optional regime (below 60)', 'Rate'],
        rows: [
          ['Up to ₹ 4 lakh', 'Nil', 'Up to ₹ 2.5 lakh', 'Nil'],
          ['₹ 4 to 8 lakh', '5%', '₹ 2.5 to 5 lakh', '5%'],
          ['₹ 8 to 12 lakh', '10%', '₹ 5 to 10 lakh', '20%'],
          ['₹ 12 to 16 lakh', '15%', 'Above ₹ 10 lakh', '30%'],
          ['₹ 16 to 20 lakh', '20%', 'Resident aged 60 to 79: up to ₹ 3 lakh', 'Nil'],
          ['₹ 20 to 24 lakh', '25%', 'Resident aged 80 or more: up to ₹ 5 lakh', 'Nil'],
          ['Above ₹ 24 lakh', '30%', '', ''],
        ],
      },
    },
    {
      type: 'table',
      table: {
        caption: 'Surcharge and rebate',
        head: ['Total income', 'Surcharge on tax', 'Note'],
        rows: [
          ['Above ₹ 50 lakh up to ₹ 1 crore', '10%', 'Both regimes'],
          ['Above ₹ 1 crore up to ₹ 2 crore', '15%', 'Both regimes'],
          ['Above ₹ 2 crore up to ₹ 5 crore', '25%', 'Counted without dividend and gains under 196 to 198; the rate on those stays at most 15%'],
          ['Above ₹ 5 crore', '25% default, 37% optional', 'Same test and same 15% cap; if only dividend or such gains take income past ₹ 2 crore, 15% on all'],
          ['Rebate, default regime', 'Up to ₹ 60,000', 'Total income up to ₹ 12 lakh, then marginal relief'],
          ['Rebate, optional regime', 'Up to ₹ 12,500', 'Total income up to ₹ 5 lakh'],
        ],
      },
    },
    {
      type: 'example',
      title: 'Two computations side by side',
      md: 'Asha, a resident in the default regime, has total income of ₹ 14,00,000. Tax: ₹ 20,000 + ₹ 40,000 + ₹ 30,000 = ₹ 90,000. Cess ₹ 3,600. Total **₹ 93,600**.\n\nVikram has ₹ 12,30,000. Slab tax is ₹ 64,500, but income above ₹ 12 lakh is only ₹ 30,000. Rebate ₹ 34,500 leaves ₹ 30,000, and cess makes **₹ 31,200**.',
    },
    { type: 'why', md: 'A full computation carries the most marks and uses every earlier topic. Marks go to steps, so show each head, the deductions allowed in the regime, and the tax in layers. The commonest slip is giving a deduction that the chosen regime does not permit.' },
  ],
  cards: [
    ['c1', 'What is total income?', 'Gross total income less deductions under Chapter VIII, rounded to the nearest multiple of ₹ 10.', '₹ 8,43,217 becomes ₹ 8,43,220.', 'Rounding each head.'],
    ['c1', 'Which Chapter VIII deductions survive the default regime?', 'Employer’s pension scheme share under section 124(1) and (2), the Agniveer fund share under section 125(2), and new employee deduction under section 146.', 'PPF gives nothing in the default regime.', 'Allowing section 123 in the default regime.'],
    ['c1', 'Is interest on a self-occupied house loan allowed?', 'Optional regime: up to ₹ 2 lakh, as a loss. Default regime: not at all, and a house property loss is not set off against other heads.', 'A ₹ 2,35,000 interest bill gives a ₹ 2 lakh loss in the optional regime.', 'Setting off the loss in the default regime.'],
    ['c2', 'How are partner’s receipts from a firm taxed?', 'Salary, bonus and interest on capital are business income to the extent the firm was allowed them; share of profit is exempt.', 'Salary ₹ 6 lakh is taxable; share ₹ 3 lakh is exempt.', 'Taxing partner’s salary under Salaries.'],
    ['c2', 'What about share in HUF income and clubbed income?', 'A member’s share of HUF income is exempt. Income of spouse, son’s wife and minor child is added where section 99 applies.', 'Minor’s interest goes to the higher-income parent.', 'Adding it to the lower-income parent.'],
    ['c2', 'Which exemption applies to a clubbed minor’s income?', 'Up to ₹ 1,500 per child, in the optional regime only.', '₹ 40,000 interest is clubbed as ₹ 38,500.', 'Giving the ₹ 1,500 in the default regime.'],
    ['c3', 'How is income split for tax?', 'Lottery, game and online winnings at 30%, long-term gains at 12.5% (above ₹ 1.25 lakh for listed shares), short-term listed share gains at 20%, and the balance at slab rates.', 'A ₹ 5 lakh lottery is taxed at 30% flat.', 'Adding the lottery to slab income.'],
    ['c3', 'Who may use the unused basic exemption against gains?', 'A resident individual, in either regime, against gains under sections 196, 197 and 198, not against lottery.', 'Use it first against the higher-rate gain.', 'Giving it to a non-resident.'],
    ['c4', 'Default regime rebate?', 'Resident individual: tax or ₹ 60,000, whichever is less, up to ₹ 12 lakh; above that, tax cannot exceed the excess over ₹ 12 lakh.', '₹ 12,30,000 pays ₹ 30,000 before cess.', 'Giving it to a non-resident.'],
    ['c4', 'Where does the rebate not apply?', 'Default: not against special-rate tax such as gains under sections 196 to 198. Optional: not against section 198 tax only.', 'Tax on 196 gains can be rebated in the optional regime.', 'Treating both regimes alike.'],
    ['c5', 'Marginal relief on surcharge?', 'Extra tax with surcharge from crossing a limit cannot exceed the income above the limit.', 'At ₹ 50,10,000, tax with surcharge is capped at tax on ₹ 50 lakh plus ₹ 10,000.', 'Applying cess before the relief.'],
    ['c5', 'Where does cess apply?', 'At 4% on tax plus surcharge, after rebate, for every assessee.', '₹ 1,00,000 tax becomes ₹ 1,04,000.', 'Charging cess before rebate.'],
    ['c6', 'When does alternate minimum tax apply?', 'A non-company in the optional regime claiming section 46 or an income-based deduction, such as section 144, with adjusted total income above ₹ 20 lakh.', 'A SEZ unit owner in the optional regime.', 'Applying it in the default regime.'],
    ['c6', 'Adjusted total income?', 'Total income plus the deductions claimed under Chapter VIII Part C (not section 149) and section 46, less depreciation that would have been allowed on the section 46 asset.', '₹ 30 lakh + ₹ 8 lakh + ₹ 20 lakh − ₹ 2 lakh.', 'Forgetting the depreciation.'],
    ['c6', 'AMT rate and credit?', '18.5% plus surcharge and cess; the excess over regular tax is a credit carried forward up to 15 tax years.', 'Set off when regular tax later exceeds AMT.', 'Carrying it for 8 years.'],
    ['c7', 'Can a salaried person switch regimes each year?', 'Yes, with no business or professional income the choice can be made each year. With business income, opting out continues, and may be withdrawn only once.', 'A trader who opts out and returns cannot opt out again while in business.', 'Treating traders like employees.'],
    ['c7', 'What comes off the tax before payment?', 'Tax deducted at source, tax collected at source and advance tax; the balance or refund is rounded to ₹ 10.', 'Tax ₹ 1,87,200 less advance ₹ 1,50,000 leaves ₹ 37,200.', 'Forgetting tax at source.'],
  ],
  questions: [
    calc({
      c: 'c3', d: 'easy',
      vars: { ti: range(1300000, 3900000, 10000) },
      ask: (v) => `Kavya, a resident aged 34, has total income of ${inr(v.ti)}, all from salary and interest, in the default regime. Find the total tax payable, including cess.`,
      unit: 'rupees',
      answer: (v) => cess(defTax(v.ti)),
      check: (v) => {
        const x = v.ti;
        const t = x <= 1600000 ? 60000 + (x - 1200000) * 0.15 : x <= 2000000 ? 120000 + (x - 1600000) * 0.2 : x <= 2400000 ? 200000 + (x - 2000000) * 0.25 : 300000 + (x - 2400000) * 0.3;
        return Math.round(t * 1.04);
      },
      wrong: [
        [(v) => defTax(v.ti), 'Cess left out', '4% cess is added to the tax.'],
        [(v) => cess(optTax(v.ti)), 'Optional regime slabs used', 'The default regime has its own bands.'],
        [(v) => cess(Math.max(0, defTax(v.ti) - 60000)), 'Rebate given above ₹ 12 lakh', 'No rebate at this level of income.'],
        [(v) => cess(((v.ti - 400000) * 30) / 100), 'One rate on all income above the exemption', 'Each band has its own rate.'],
      ],
      hint: 'Work band by band, then add 4%.',
      work: (v) => [['Slab tax', inr(defTax(v.ti))], ['With 4% cess', inr(cess(defTax(v.ti)))]],
      why: 'Slab tax on each band, then cess at 4%.',
      note: `${LAW} ${WHOLE}`,
    }),
    calc({
      c: 'c3', d: 'medium',
      vars: { ti: range(600000, 1800000, 10000), age: [62, 65, 70, 76] },
      ask: (v) => `Iyer, a resident aged ${v.age}, has total income of ${inr(v.ti)} and has opted out of the default regime. Find the total tax payable, including cess.`,
      unit: 'rupees',
      answer: (v) => cess(optTax(v.ti, 300000)),
      check: (v) => {
        const t = v.ti <= 1000000 ? 10000 + (v.ti - 500000) * 0.2 : 110000 + (v.ti - 1000000) * 0.3;
        return Math.round(t * 1.04);
      },
      wrong: [
        [(v) => cess(optTax(v.ti, 250000)), 'Below-60 exemption used', 'At 60 to 80 the exemption is ₹ 3 lakh.'],
        [(v) => optTax(v.ti, 300000), 'Cess left out', '4% cess is added.'],
        [(v) => cess(defTax(v.ti)), 'Default slabs used', 'This taxpayer has opted out.'],
        [(v) => cess(((v.ti - 300000) * 20) / 100), 'One rate on all income', 'The bands carry 5%, 20% and 30%.'],
      ],
      hint: 'A resident senior has a ₹ 3 lakh nil band.',
      work: (v) => [['Nil band', '₹ 3,00,000'], ['Slab tax', inr(optTax(v.ti, 300000))], ['With cess', inr(cess(optTax(v.ti, 300000)))]],
      why: 'Resident seniors aged 60 to under 80 get a ₹ 3 lakh nil band in the optional regime.',
      note: `${LAW} ${WHOLE}`,
    }),
    calc({
      c: 'c4', d: 'complex',
      vars: { ti: range(1205000, 1265000, 5000) },
      ask: (v) => `Farhan, a resident, has total income of ${inr(v.ti)}, all salary and interest, in the default regime. Find the tax payable, including cess.`,
      unit: 'rupees',
      answer: (v) => cess(Math.min(defTax(v.ti), v.ti - 1200000)),
      check: (v) => {
        const b = defTax(v.ti);
        const a = v.ti - 1200000;
        const rebate = b > a ? b - a : 0;
        return Math.round((b - rebate) * 1.04);
      },
      wrong: [
        [(v) => cess(defTax(v.ti)), 'Marginal relief missed', 'Tax cannot exceed the income above ₹ 12 lakh.'],
        [(v) => cess(defTax(v.ti) - 60000), 'Flat ₹ 60,000 rebate', 'Above ₹ 12 lakh the flat rebate is not given.'],
        [(v) => v.ti - 1200000, 'Cess left out', 'Cess is added on the tax after rebate.'],
        [() => 0, 'Full rebate given', 'Total income exceeds ₹ 12 lakh.'],
      ],
      hint: 'Compare slab tax with the excess over ₹ 12 lakh.',
      work: (v) => [
        ['Slab tax', inr(defTax(v.ti))],
        ['Excess over ₹ 12 lakh', inr(v.ti - 1200000)],
        ['Tax after relief, with cess', inr(cess(v.ti - 1200000))],
      ],
      why: 'Marginal relief limits the tax to the income above ₹ 12 lakh, then cess is added.',
      note: `${LAW} ${WHOLE}`,
    }),
    calc({
      c: 'c3', d: 'complex',
      vars: { other: range(200000, 380000, 10000), gain: range(420000, 900000, 20000) },
      ask: (v) => `Geeta, a resident aged 40 in the default regime, has interest income of ${inr(v.other)} and long-term capital gain of ${inr(v.gain)} taxable under section 197. Find the tax payable, including cess.`,
      unit: 'rupees',
      answer: (v) => cess(((v.gain - (400000 - v.other)) * 125) / 1000),
      check: (v) => Math.round((v.gain + v.other - 400000) * 0.125 * 1.04),
      wrong: [
        [(v) => cess((v.gain * 125) / 1000), 'Unused exemption not set off', 'A resident may set the unused nil band against the gain.'],
        [(v) => ((v.gain - (400000 - v.other)) * 125) / 1000, 'Cess left out', '4% cess is added.'],
        [(v) => cess(((v.gain - 400000) * 125) / 1000), 'Full exemption deducted from gain', 'Only the unused part is left for the gain.'],
        [(v) => cess(((v.gain - (400000 - v.other)) * 20) / 100), '20% used', 'Section 197 gains are taxed at 12.5%.'],
      ],
      hint: 'How much of the ₹ 4 lakh nil band is left after interest?',
      work: (v) => [
        ['Unused nil band', inr(400000 - v.other)],
        ['Taxable gain', inr(v.gain - (400000 - v.other))],
        ['12.5% plus cess', inr(cess(((v.gain - (400000 - v.other)) * 125) / 1000))],
      ],
      why: 'The unused basic exemption reduces the gain before the 12.5% rate, and the rebate does not apply to this tax.',
      note: `${LAW} ${WHOLE}`,
    }),
    calc({
      c: 'c5', d: 'medium',
      vars: { ti: range(5200000, 9900000, 100000) },
      ask: (v) => `A resident individual in the default regime has total income of ${inr(v.ti)} from business. Find the total tax payable, including surcharge and cess, rounded to the nearest ₹ 10.`,
      unit: 'rupees',
      answer: (v) => ten(cess((defTax(v.ti) * 110) / 100)),
      check: (v) => ten((300000 + (v.ti - 2400000) * 0.3) * 1.1 * 1.04),
      wrong: [
        [(v) => ten(cess(defTax(v.ti))), 'Surcharge left out', '10% surcharge applies above ₹ 50 lakh.'],
        [(v) => ten((defTax(v.ti) * 110) / 100), 'Cess left out', 'Cess is added on tax and surcharge.'],
        [(v) => ten(cess((defTax(v.ti) * 115) / 100)), '15% surcharge used', '15% starts above ₹ 1 crore.'],
        [(v) => ten(defTax(v.ti) * 1.14), 'Surcharge and cess added together', 'Cess is charged on tax plus surcharge.'],
      ],
      hint: 'Tax, then surcharge on tax, then cess on both.',
      work: (v) => [
        ['Slab tax', inr(defTax(v.ti))],
        ['Add 10% surcharge', inr((defTax(v.ti) * 110) / 100)],
        ['Add 4% cess', inr(ten(cess((defTax(v.ti) * 110) / 100)))],
      ],
      why: 'Above ₹ 50 lakh and up to ₹ 1 crore the surcharge is 10% of tax; cess follows.',
      note: `${LAW} ${WHOLE}`,
    }),
    calc({
      c: 'c5', d: 'complex',
      vars: { ti: range(5010000, 5150000, 10000) },
      ask: (v) => `A resident individual in the default regime has total income of ${inr(v.ti)}, none of it at special rates. Find the tax including cess, after any marginal relief.`,
      unit: 'rupees',
      answer: (v) => cess(1080000 + (v.ti - 5000000)),
      check: (v) => Math.round(Math.min(defTax(v.ti) * 1.1, defTax(5000000) + v.ti - 5000000) * 1.04),
      wrong: [
        [(v) => cess((defTax(v.ti) * 110) / 100), 'Marginal relief missed', 'The extra tax cannot exceed the income above ₹ 50 lakh.'],
        [(v) => cess(defTax(v.ti)), 'No surcharge at all', 'The limit is crossed; relief only caps the surcharge.'],
        [(v) => 1080000 + (v.ti - 5000000), 'Cess left out', 'Cess is added after the relief.'],
        [() => cess(1080000), 'Income above the limit left untaxed', 'The cap is tax on ₹ 50 lakh plus the excess.'],
      ],
      hint: 'Compare tax with surcharge against tax on ₹ 50 lakh plus the excess.',
      work: (v) => [
        ['Tax on ₹ 50 lakh', '₹ 10,80,000'],
        ['Cap', `₹ 10,80,000 + ${inr(v.ti - 5000000)} = ${inr(1080000 + v.ti - 5000000)}`],
        ['With cess', inr(cess(1080000 + v.ti - 5000000))],
      ],
      why: 'Marginal relief keeps tax with surcharge to tax on ₹ 50 lakh plus the extra income.',
      note: `${LAW} ${WHOLE}`,
    }),
    calc({
      c: 'c6', d: 'complex',
      vars: { ti: range(800000, 2000000, 100000), ded: range(400000, 2500000, 100000) },
      when: (v) => v.ti + v.ded > 2000000 && v.ti + v.ded <= 5000000,
      ask: (v) => `Nitin, aged 45, runs a unit in a special economic zone and has opted out of the default regime. Total income is ${inr(v.ti)} after a deduction of ${inr(v.ded)} under section 144. No other adjustment arises. What is the tax payable, including cess?`,
      unit: 'rupees',
      answer: (v) => Math.max(cess(optTax(v.ti)), cess(((v.ti + v.ded) * 185) / 1000)),
      check: (v) => {
        const regular = optTax(v.ti);
        const amt = 0.185 * (v.ti + v.ded);
        return Math.round((regular > amt ? regular : amt) * 1.04);
      },
      wrong: [
        [(v) => Math.min(cess(optTax(v.ti)), cess(((v.ti + v.ded) * 185) / 1000)), 'Lower figure taken', 'The higher of regular tax and AMT is paid.'],
        [(v) => cess(optTax(v.ti + v.ded)), 'Slab rates on adjusted income', 'AMT is a flat 18.5% of adjusted total income.'],
        [(v) => cess((v.ti * 185) / 1000), 'Deduction not added back', 'Adjusted total income includes the section 144 deduction.'],
        [(v) => cess(optTax(v.ti)) + cess(((v.ti + v.ded) * 185) / 1000), 'Both taxes added', 'Only one of them is paid.'],
      ],
      hint: 'Work regular tax and AMT separately, then take the higher.',
      work: (v) => [
        ['Regular tax with cess', inr(cess(optTax(v.ti)))],
        ['Adjusted total income', inr(v.ti + v.ded)],
        ['AMT 18.5% with cess', inr(cess(((v.ti + v.ded) * 185) / 1000))],
      ],
      why: 'With adjusted total income above ₹ 20 lakh, the tax is the higher of regular tax and AMT.',
      note: `${LAW} ${WHOLE}`,
    }),
    calc({
      c: 'c1', d: 'medium',
      vars: { salary: range(900000, 1800000, 25000), loan: range(150000, 260000, 10000), ppf: range(100000, 200000, 10000), health: range(18000, 35000, 1000) },
      ask: (v) => `Latha, aged 38, has gross salary of ${inr(v.salary)}. Latha paid ${inr(v.loan)} interest on a loan for a self-occupied house, put ${inr(v.ppf)} into savings listed for section 123 and paid ${inr(v.health)} health insurance premium for self by cheque. Find the total income under the optional regime.`,
      unit: 'rupees',
      answer: (v) => v.salary - 50000 - Math.min(v.loan, 200000) - Math.min(v.ppf, 150000) - Math.min(v.health, 25000),
      check: (v) => {
        const gti = v.salary - 50000 + -Math.min(200000, v.loan);
        const ded = (v.ppf > 150000 ? 150000 : v.ppf) + (v.health > 25000 ? 25000 : v.health);
        return gti - ded;
      },
      wrong: [
        [(v) => v.salary - 75000 - Math.min(v.loan, 200000) - Math.min(v.ppf, 150000) - Math.min(v.health, 25000), 'Default standard deduction used', 'The optional regime allows ₹ 50,000.'],
        [(v) => v.salary - 50000 - Math.min(v.ppf, 150000) - Math.min(v.health, 25000), 'Interest loss ignored', 'Up to ₹ 2 lakh is set off against salary.'],
        [(v) => v.salary - 50000 - v.loan - v.ppf - v.health, 'No limits applied', 'Each item has a ceiling.'],
        [(v) => v.salary - 50000 - Math.min(v.loan, 200000), 'Chapter VIII deductions missed', 'The optional regime allows them.'],
      ],
      hint: 'Apply each ceiling: ₹ 2 lakh, ₹ 1.5 lakh and ₹ 25,000.',
      work: (v) => [
        ['Salary after ₹ 50,000', inr(v.salary - 50000)],
        ['House property loss', inr(Math.min(v.loan, 200000))],
        ['Deductions', inr(Math.min(v.ppf, 150000) + Math.min(v.health, 25000))],
      ],
      why: 'The optional regime allows the house loss up to ₹ 2 lakh and the Chapter VIII deductions within limits.',
      note: `${LAW} ${WHOLE}`,
    }),
    calc({
      c: 'c7', d: 'medium',
      vars: { gross: range(1500000, 2300000, 50000), intr: range(20000, 100000, 10000), tds: range(40000, 120000, 5000) },
      when: (v) => cess(defTax(v.gross - 75000)) > v.tds + 15000,
      ask: (v) => `Sandeep, a resident in the default regime, has gross salary of ${inr(v.gross)} and fixed deposit interest of ${inr(v.intr)}. Tax of ${inr(v.tds)} has been deducted at source. Find the balance tax payable, rounded to the nearest ₹ 10.`,
      unit: 'rupees',
      answer: (v) => ten(cess(defTax(v.gross - 75000 + v.intr)) - v.tds),
      check: (v) => {
        const ti = v.gross + v.intr - 75000;
        const t = ti <= 1600000 ? 60000 + (ti - 1200000) * 0.15 : ti <= 2000000 ? 120000 + (ti - 1600000) * 0.2 : 200000 + (ti - 2000000) * 0.25;
        return ten(t + t * 0.04 - v.tds);
      },
      wrong: [
        [(v) => ten(cess(defTax(v.gross - 75000 + v.intr))), 'Tax at source not deducted', 'Credit is given for tax already deducted.'],
        [(v) => ten(cess(defTax(v.gross - 50000 + v.intr)) - v.tds), 'Old standard deduction used', 'The default regime allows ₹ 75,000.'],
        [(v) => ten(defTax(v.gross - 75000 + v.intr) - v.tds), 'Cess left out', '4% cess is added.'],
        [(v) => ten(cess(defTax(v.gross - 75000)) - v.tds), 'Interest left out', 'Deposit interest is income from other sources.'],
      ],
      hint: 'Total income first, then tax, then credit.',
      work: (v) => [
        ['Total income', inr(v.gross - 75000 + v.intr)],
        ['Tax with cess', inr(cess(defTax(v.gross - 75000 + v.intr)))],
        ['Less tax at source', inr(v.tds)],
      ],
      why: 'Total income is salary after the standard deduction plus interest; tax at source is credited.',
      note: `${LAW} ${WHOLE}`,
    }),
    mcq({
      c: 'c4', d: 'easy',
      ask: 'Which of these gets the rebate under section 156?',
      right: 'A resident individual with income of ₹ 4,80,000',
      wrong: [
        ['A non-resident with income of ₹ 4,80,000', 'Residence ignored', 'The rebate is only for resident individuals.'],
        ['A resident firm with income of ₹ 4,80,000', 'Firm treated as individual', 'The rebate is only for individuals.'],
        ['A non-resident with income of ₹ 9,00,000', 'Default limit used for anyone', 'A non-resident gets no rebate.'],
      ],
      hint: 'Two words: resident, individual.',
      work: [['Eligibility', 'Resident individual within the income limit']],
      why: 'Section 156 gives the rebate to resident individuals only.',
    }),
    mcq({
      c: 'c2', d: 'easy',
      ask: 'A partner receives salary, interest on capital (both allowed to the firm) and a share of profit. Which part is exempt in the partner’s hands?',
      right: 'The share of profit in the firm',
      wrong: [
        ['The salary paid by the firm', 'Salary thought to be exempt', 'It is taxed as business income.'],
        ['The interest paid on capital', 'Interest thought to be exempt', 'It is taxed as business income.'],
        ['All three receipts are exempt', 'Firm’s tax taken to cover all', 'Only the share of profit is exempt.'],
      ],
      hint: 'What has the firm already borne tax on?',
      work: [['Exempt', 'Share of profit']],
      why: 'Share of profit is exempt; salary and interest allowed to the firm are business income.',
    }),
    tf({
      c: 'c6', d: 'easy',
      ask: 'A person taxed under the default regime is liable to alternate minimum tax when adjusted total income exceeds ₹ 20 lakh.',
      right: false,
      reason: 'Alternate minimum tax does not apply where tax is computed under section 202(1), whatever the adjusted total income.',
      slip: ['Income limit taken as the only test', 'The regime matters first.'],
      hint: 'Does the levy reach tax worked under section 202(1)?',
      work: [['Default regime', 'AMT not applicable']],
      why: 'Anyone taxed under section 202(1) is outside AMT, even with a section 146 deduction, which the default regime allows.',
    }),
    tf({
      c: 'c3', d: 'medium',
      ask: 'A non-resident individual can set the unused basic exemption limit against long-term capital gain.',
      right: false,
      reason: 'Only a resident individual can adjust the unused exemption against gains under sections 196, 197 and 198.',
      slip: ['Residence condition missed', 'Non-residents are taxed on the whole gain.'],
      hint: 'Who is allowed the adjustment?',
      work: [['Non-resident', 'No adjustment']],
      why: 'The adjustment is a benefit for resident individuals only.',
    }),
    mcq({
      c: 'c7', d: 'medium',
      ask: 'A doctor with a practice opts out of the default regime for one year and later returns to it. What follows?',
      right: 'The option to opt out is lost while the practice lasts',
      wrong: [
        ['The doctor may switch again in any later year', 'Salaried rule used', 'Yearly switching is for those without business income.'],
        ['The return to the default regime is not allowed', 'Withdrawal thought barred', 'It may be withdrawn once.'],
        ['The option may be used again after five years', 'Waiting period invented', 'No such waiting period exists.'],
      ],
      hint: 'Business or professional income changes the rule.',
      work: [['Withdrawal', 'Only once'], ['Afterwards', 'No further option while business income exists']],
      why: 'With business or professional income the option can be withdrawn only once.',
    }),
    caseSet({
      c: 'c7', d: 'complex',
      facts: 'Rohit, a resident aged 36, has gross salary of ₹ 15,75,000. Rohit pays ₹ 2,40,000 interest on a loan for a self-occupied house, puts ₹ 1,50,000 in a public provident fund and pays ₹ 25,000 health insurance premium for self by cheque. There is no other income.',
      parts: [
        {
          ask: 'Total income under the default regime is',
          right: '₹ 15,00,000',
          c: 'c1',
          wrong: [
            ['₹ 15,25,000', 'Optional standard deduction used', 'The default regime allows ₹ 75,000.'],
            ['₹ 13,00,000', 'House loss set off', 'No self-occupied interest in the default regime.'],
            ['₹ 13,25,000', 'Deductions given in default regime', 'Section 123 and 126 are not allowed.'],
          ],
          why: '₹ 15,75,000 − ₹ 75,000.',
        },
        {
          ask: 'Total income under the optional regime is',
          right: '₹ 11,50,000',
          c: 'c1',
          wrong: [
            ['₹ 11,10,000', 'Full interest set off', 'The loss is capped at ₹ 2 lakh.'],
            ['₹ 11,25,000', 'Default standard deduction used', 'The optional regime allows ₹ 50,000.'],
            ['₹ 13,25,000', 'Deductions left out', 'PPF and premium are deductible.'],
          ],
          why: '₹ 15,25,000 − ₹ 2,00,000 − ₹ 1,50,000 − ₹ 25,000.',
        },
        {
          ask: 'Which regime gives the lower tax, and by how much?',
          right: 'Default regime, lower by ₹ 54,600',
          wrong: [
            ['Optional regime, lower by ₹ 54,600', 'Regimes swapped', 'Default tax is ₹ 1,09,200 and optional ₹ 1,63,800.'],
            ['Default regime, lower by ₹ 52,500', 'Cess left out', 'The difference includes cess.'],
            ['Optional regime, lower by ₹ 52,500', 'Deductions assumed to win, cess left out', 'Lower total income does not mean lower tax.'],
          ],
          why: 'Default ₹ 1,09,200; optional ₹ 1,63,800.',
        },
      ],
      hint: 'Compute each total income, then each tax with cess.',
      work: [
        ['Default tax', '₹ 1,05,000 + cess = ₹ 1,09,200'],
        ['Optional tax', '₹ 1,57,500 + cess = ₹ 1,63,800'],
      ],
      why: 'A smaller total income can still carry more tax because the optional slabs are steeper.',
      note: LAW,
    }),
    caseSet({
      c: 'c2', d: 'medium',
      facts: 'Meera, a resident in the optional regime, is a partner in a firm. From the firm Meera receives salary ₹ 6,00,000 and interest on capital ₹ 1,00,000 (both allowed to the firm) and a profit share of ₹ 3,00,000. Meera also gets ₹ 50,000 from the family HUF income. A minor daughter of Meera earns bank interest of ₹ 40,000. Meera’s income is higher than the spouse’s. There is nothing else.',
      parts: [
        {
          ask: 'Income under business or profession is',
          right: '₹ 7,00,000',
          wrong: [
            ['₹ 6,00,000', 'Interest left out', 'Interest on capital is business income too.'],
            ['₹ 10,00,000', 'Profit share added', 'The share is exempt.'],
            ['₹ 1,00,000', 'Salary taken under Salaries', 'Partner’s salary is business income.'],
          ],
          why: 'Salary and interest only.',
        },
        {
          ask: 'The daughter’s interest added to Meera’s income is',
          right: '₹ 38,500',
          wrong: [
            ['₹ 40,000', 'Exemption missed', 'Up to ₹ 1,500 is exempt per child in the optional regime.'],
            ['Nil', 'Minor treated as separate', 'It is clubbed with the parent.'],
            ['₹ 20,000', 'Halved between parents', 'It goes wholly to the higher-income parent.'],
          ],
          why: '₹ 40,000 − ₹ 1,500.',
        },
        {
          ask: 'Meera’s gross total income is',
          right: '₹ 7,38,500',
          wrong: [
            ['₹ 7,88,500', 'HUF share added', 'The share of HUF income is exempt.'],
            ['₹ 10,38,500', 'Profit share added', 'The share of profit is exempt.'],
            ['₹ 7,40,000', 'No exemption for the minor', 'Deduct ₹ 1,500.'],
          ],
          why: '₹ 7,00,000 + ₹ 38,500.',
        },
      ],
      hint: 'Separate exempt receipts, business receipts and clubbed income.',
      work: [['Business', '₹ 7,00,000'], ['Clubbed', '₹ 38,500'], ['Exempt', 'Profit share and HUF share']],
      why: 'Each receipt is placed by the capacity in which it is earned.',
      note: LAW,
    }),
    long({
      c: 'c1', d: 'medium',
      ask: 'Set out the steps in computing the total income and net tax payable of an individual.',
      steps: [
        ['Determine residential status, which fixes the scope of income', 1],
        ['Compute income under the five heads with their own deductions for the chosen regime', 1],
        ['Add clubbed income and set off and carry forward losses', 1],
        ['Aggregate to gross total income, deduct Chapter VIII amounts and round to ₹ 10', 1],
        ['Apply special and slab rates, then rebate or surcharge, then 4% cess', 1],
        ['Deduct tax at source, tax collected and advance tax and round the balance or refund to ₹ 10', 1],
      ],
      hint: 'Follow the money from each source to the final challan.',
      work: [['Order', 'Status, heads, adjustments, deductions, tax, credits']],
      why: 'A fixed order stops items being missed or deducted twice.',
    }),
    long({
      c: 'c7', d: 'complex',
      ask: 'Devika, a resident aged 46, is an architect whose accounts are audited. Net profit in the income and expenditure account is ₹ 14,20,000. **Credited** in it: dividend ₹ 30,000 (gross), lottery prize ₹ 50,000 (gross) and rent of a let-out flat ₹ 2,40,000. **Debited** in it: municipal tax paid on the flat ₹ 20,000, family travel ₹ 60,000 and depreciation ₹ 45,000. Depreciation allowed under the Act is ₹ 60,000. Devika also put ₹ 1,50,000 in a public provident fund and paid ₹ 22,000 health insurance premium for self by cheque.\n\nCompute total income and tax under both regimes and advise Devika.',
      steps: [
        ['Profession: 14,20,000 − 30,000 − 50,000 − 2,40,000 + 20,000 + 60,000 + 45,000 − 60,000 = ₹ 11,65,000', 2],
        ['House property: net annual value ₹ 2,20,000 less 30% (₹ 66,000) = ₹ 1,54,000', 1],
        ['Other sources: dividend ₹ 30,000 and lottery ₹ 50,000; gross total income ₹ 13,99,000 in both regimes', 1],
        ['Default regime: no deduction for the two payments; total income ₹ 13,99,000', 1],
        ['Default tax: lottery 30% = ₹ 15,000; slab tax on ₹ 13,49,000 = ₹ 82,350; with cess ₹ 1,01,244, rounded to ₹ 1,01,240', 1],
        ['Optional regime: deductions ₹ 1,50,000 (section 123) and ₹ 22,000 (section 126); total income ₹ 12,27,000', 1],
        ['Optional tax: lottery ₹ 15,000; slab tax on ₹ 11,77,000 = ₹ 1,65,600; with cess ₹ 1,87,824, rounded to ₹ 1,87,820', 1],
        ['Advice: stay in the default regime and save ₹ 86,580', 1],
      ],
      hint: ['Move each item of the account to its own head first.', 'Tax the lottery prize at 30% apart from the slabs.'],
      work: [
        ['Gross total income', '11,65,000 + 1,54,000 + 80,000 = 13,99,000'],
        ['Default slab tax', '60,000 + 15% of 1,49,000 = 82,350'],
        ['Optional slab tax', '12,500 + 1,00,000 + 30% of 1,77,000 = 1,65,600'],
      ],
      why: 'The heads give the same gross total income here; the regimes differ in the deductions and the slabs.',
    }),
    long({
      c: 'c6', d: 'complex',
      ask: 'Explain alternate minimum tax for an individual: when it applies, adjusted total income, the rate and the credit.',
      steps: [
        ['Applies to a non-company claiming section 46 or deductions under Chapter VIII Part C other than section 149, where regular tax is less than AMT', 2],
        ['Not for those taxed under section 202(1), nor individuals whose adjusted total income is ₹ 20 lakh or less', 1],
        ['Adjusted total income adds back those deductions, with section 46 reduced by depreciation otherwise allowable', 1],
        ['Rate 18.5% plus surcharge and cess; adjusted total income is treated as total income', 1],
        ['Excess of AMT over regular tax is carried forward up to 15 tax years and set off when regular tax is higher', 1],
      ],
      hint: 'Who, on what, how much and what later.',
      work: [['Test', 'Regular tax against AMT']],
      why: 'AMT makes sure that heavy deductions do not remove tax altogether.',
    }),
  ],
  glossary: [
    ['Gross total income', 'The total of the five heads after clubbing and set-off of losses.'],
    ['Total income', 'Gross total income less Chapter VIII deductions, rounded to ₹ 10.'],
    ['Special rate', 'A fixed rate for certain income, applied instead of slab rates.'],
    ['Rebate', 'A reduction of tax for resident individuals with modest income.'],
    ['Surcharge', 'An extra charge on tax for high incomes.'],
    ['Marginal relief', 'A cap so that crossing a limit does not cost more than the extra income.'],
    ['Cess', 'A 4% levy on tax and surcharge for health and education.'],
    ['Adjusted total income', 'Total income with certain deductions added back, used for alternate minimum tax.'],
  ],
});
