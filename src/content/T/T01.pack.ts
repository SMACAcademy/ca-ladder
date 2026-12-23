import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

/** Tax on slab-rate income under section 202(1), before rebate, surcharge and cess. */
const newTax = (x: number) =>
  Math.max(0, Math.min(x, 800000) - 400000) * 0.05 +
  Math.max(0, Math.min(x, 1200000) - 800000) * 0.1 +
  Math.max(0, Math.min(x, 1600000) - 1200000) * 0.15 +
  Math.max(0, Math.min(x, 2000000) - 1600000) * 0.2 +
  Math.max(0, Math.min(x, 2400000) - 2000000) * 0.25 +
  Math.max(0, x - 2400000) * 0.3;
/** The same tax worked as 5% more on every rupee past each further ₹ 4 lakh. */
const newTaxByStep = (x: number) => [400000, 800000, 1200000, 1600000, 2000000, 2400000].reduce((t, k) => t + Math.max(0, x - k) * 0.05, 0);
/** Tax in the optional regime, for a basic exemption limit of 2.5, 3 or 5 lakh. */
const oldTax = (x: number, limit: number) =>
  Math.max(0, Math.min(x, 500000) - limit) * 0.05 + Math.max(0, Math.min(x, 1000000) - 500000) * 0.2 + Math.max(0, x - 1000000) * 0.3;
const limitFor = (age: number) => (age >= 80 ? 500000 : age >= 60 ? 300000 : 250000);
const cess = (t: number) => Math.round(t * 1.04);

const TAX_NOTE = 'Income-tax Act, 2025, tax year 2026-27. Resident individual; all income is taxed at slab rates. Health and education cess is 4%.';
const CROPS = [
  { name: 'rubber products made from rubber plants grown in India', business: 35 },
  { name: 'coffee grown and cured in India', business: 25 },
  { name: 'coffee grown, cured, roasted and ground in India', business: 40 },
  { name: 'tea grown and manufactured in India', business: 40 },
] as const;
const crop = (i: number) => CROPS[i] ?? CROPS[0];

export const { pack, templates } = defineGuide('T01', {
  summary: 'Who pays income tax, on which income, for which year, and how to work the tax under either of the two regimes.',
  under: 'Income-tax Act, 2025, tax year 2026-27.',
  concepts: [
    { id: 'c1', title: 'The law and the charge', oneLiner: 'Section 4 charges tax on the total income of the tax year, at the rates given by the Finance Act or the Act itself.', links: ['c2', 'c5'] },
    { id: 'c2', title: 'Person, assessee, tax year and income', oneLiner: 'Every person is taxed on the income of the tax year, 1 April to 31 March; “income” is defined to include many receipts.', links: ['c1', 'c3'] },
    { id: 'c3', title: 'Agricultural income', oneLiner: 'Rent, farming, ordinary processing, farm buildings and nursery income from land in India are agricultural and exempt.', links: ['c8'] },
    { id: 'c4', title: 'From five heads to total income', oneLiner: 'Residential status, five heads, clubbing, set-off and then deductions give total income, rounded to ₹ 10.', links: ['c5'] },
    { id: 'c5', title: 'Two regimes and their rates', oneLiner: 'Section 202 is the default regime; a person may opt out and use the Finance Act slabs with more deductions.', links: ['c6', 'c7'] },
    { id: 'c6', title: 'Rebate under section 156', oneLiner: 'A resident individual gets up to ₹ 60,000 back if income is within ₹ 12 lakh (default), or ₹ 12,500 within ₹ 5 lakh (optional).', links: ['c5', 'c7'] },
    { id: 'c7', title: 'Surcharge, marginal relief and cess', oneLiner: 'Surcharge starts above a threshold, relief stops it taking more than the extra income, and 4% cess follows.', links: ['c6'] },
    { id: 'c8', title: 'Adding agricultural income for rate purposes', oneLiner: 'Tax = tax on (total income + net agricultural income) − tax on (net agricultural income + basic exemption limit).', links: ['c3', 'c5'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'Think of a toll road. The law says **who** must pay (every person), **on what** (total income), **for which stretch** (the tax year) and **how much** (the rates). Miss any one and the toll cannot be worked out.\n\nThe **Income-tax Act, 2025** has applied since 1 April 2026. The yearly **Finance Act** changes it and fixes rates. The **Income-tax Rules, 2026** fill in the details. **Circulars** bind the department, not the taxpayer. Court decisions explain the words.',
    },
    {
      type: 'table',
      table: {
        caption: 'Slab rates for tax year 2026-27',
        head: ['Total income (₹)', 'Default regime, s.202(1)', 'Total income (₹)', 'Optional regime, below 60'],
        rows: [
          ['Up to 4,00,000', 'Nil', 'Up to 2,50,000', 'Nil'],
          ['4,00,001 to 8,00,000', '5%', '2,50,001 to 5,00,000', '5%'],
          ['8,00,001 to 12,00,000', '10%', '5,00,001 to 10,00,000', '20%'],
          ['12,00,001 to 16,00,000', '15%', 'Above 10,00,000', '30%'],
          ['16,00,001 to 20,00,000', '20%', 'Resident aged 60 to 79', 'Nil up to 3,00,000'],
          ['20,00,001 to 24,00,000', '25%', 'Resident aged 80 or more', 'Nil up to 5,00,000'],
          ['Above 24,00,000', '30%', 'HUF, AOP, BOI', 'Nil up to 2,50,000'],
        ],
      },
    },
    {
      type: 'table',
      table: {
        caption: 'Surcharge on an individual’s income tax (test the 25% and 37% bands without dividend and those gains)',
        head: ['Total income', 'Default regime', 'Optional regime'],
        rows: [
          ['Above ₹ 50 lakh up to ₹ 1 crore', '10%', '10%'],
          ['Above ₹ 1 crore up to ₹ 2 crore', '15%', '15%'],
          ['Above ₹ 2 crore up to ₹ 5 crore', '25%', '25%'],
          ['Above ₹ 5 crore', '25%', '37%'],
          ['Above ₹ 2 crore only because of dividend or gains under ss.196, 197, 198', '15%', '15%'],
          ['On tax on dividend and on gains under ss.196, 197, 198', 'At most 15%', 'At most 15%'],
        ],
      },
    },
    {
      type: 'example',
      title: 'Just above ₹ 12 lakh',
      md: 'Ishaan, a resident, has ₹ 12,30,000 of income under the default regime.\n\nSlab tax: ₹ 20,000 + ₹ 40,000 + 15% of ₹ 30,000 = **₹ 64,500**. The income is only ₹ 30,000 over ₹ 12 lakh, so the tax should not be more than ₹ 30,000. Rebate = 64,500 − 30,000 = **₹ 34,500**. Tax ₹ 30,000, cess ₹ 1,200, total **₹ 31,200**.',
    },
    {
      type: 'steps',
      title: 'Working the tax in the right order',
      steps: [
        { title: 'Fix status and regime', md: 'State the tax year, the residential status, the age and the regime.' },
        { title: 'Build total income', md: 'Five heads, then clubbing, set-off and deductions. Round to the nearest ₹ 10 (s.516).' },
        { title: 'Split the income', md: 'Tax special-rate income at its own rate and the rest at slab rates.' },
        { title: 'Rebate or surcharge', md: 'A small income gets the rebate; a large one pays surcharge, with marginal relief.' },
        { title: 'Add cess and prepaid tax', md: 'Add 4% cess, take off tax deducted, collected and paid in advance, and round to ₹ 10.' },
      ],
    },
    {
      type: 'table',
      table: {
        caption: 'Agricultural or not?',
        head: ['Agricultural (exempt)', 'Not agricultural (taxable)'],
        rows: [
          ['Rent for farm land in India', 'Rent for farm land outside India'],
          ['Sale of crop after ordinary drying or threshing', 'Extra profit from manufacturing the crop'],
          ['Saplings or seedlings grown in a nursery', 'Dairy, poultry, fisheries, breeding livestock'],
          ['Flowers, creepers and bamboo grown on land', 'Trees that grew wild without cultivation'],
          ['Farm house used with rural farm land', 'Building let for residence or business'],
        ],
      },
    },
    { type: 'why', md: 'The default regime has low rates and few deductions; the optional regime has high rates and many. You cannot say which is cheaper until you have worked both.' },
  ],
  cards: [
    ['c1', 'What does section 4 charge?', 'Income tax on the total income of the tax year of every person, at the rates of the Finance Act or the Act, or both.', 'Salary earned in 2026-27 is charged for tax year 2026-27.', 'Saying that the Act alone fixes every rate.'],
    ['c1', 'Are circulars binding?', 'They bind the department. A taxpayer is not bound but may use a beneficial circular.', 'A circular that relaxes a condition can be relied on by Nisha.', 'Saying that circulars bind both sides.'],
    ['c2', 'Name the seven kinds of “person” (s.2(77)).', 'Individual, HUF, company, firm, AOP or BOI, local authority, artificial juridical person.', 'A university is an artificial juridical person.', 'Leaving out an AOP formed without a profit motive: it is still a person.'],
    ['c2', 'Who is an assessee (s.2(11))?', 'A person by whom tax or any sum is payable, or against whom proceedings are taken, or who is deemed an assessee or one in default.', 'A person who only claims a refund through a proceeding is an assessee.', 'Saying that every person is an assessee.'],
    ['c2', 'What is the tax year for a new business?', 'From the date of setting up (or the date the source arises) to the next 31 March.', 'A shop opened on 20 August 2026: tax year 20.8.2026 to 31.3.2027.', 'Running it for twelve months from the starting date.'],
    ['c2', 'When is income taxed in its own tax year?', 'Non-resident shipping, persons leaving India, short-lived AOP or BOI, transfer of assets to avoid tax, discontinued business.', 'Ss.316 to 320; for discontinued business it is at the Assessing Officer’s discretion.', 'Treating it as the normal rule.'],
    ['c2', 'Application of income versus diversion by overriding title?', 'Application: income reaches you and you then spend it; taxable. Diversion: it never belongs to you; not taxable.', 'Giving part of your salary to a parent is application.', 'Calling any payment out of income a diversion.'],
    ['c2', 'How do the two schools of Hindu law differ on family property?', 'Dayabhaga (West Bengal and Assam): no right by birth while the father lives. Mitakshara (rest of India): every child has a right by birth.', 'A child born into a joint family in Tamil Nadu gets a share at birth.', 'Applying one rule all over India.'],
    ['c3', 'Which urban farm land rules apply by population?', 'Inside a municipality of 10,000 or more; or within 2 km (above 10,000 to 1 lakh), 6 km (above 1 to 10 lakh), 8 km (above 10 lakh).', 'Land 1.5 km from a town of 60,000 is urban.', 'Measuring by road; the distance is aerial.'],
    ['c3', 'Give the business share under Rule 271.', 'Rubber 35%; coffee grown and cured 25%; coffee also roasted and ground 40%; tea 40%. The rest is agricultural.', 'Tea profit ₹ 10 lakh: ₹ 4 lakh is business income.', 'Swapping the agricultural and business shares.'],
    ['c4', 'Name the five heads of income (s.13).', 'Salaries; house property; business or profession; capital gains; other sources.', 'Bank interest of a salaried person is under other sources.', 'Creating a sixth head for exempt income.'],
    ['c4', 'What does section 14 disallow?', 'Expenditure incurred in relation to exempt income, even if no exempt income arose in that year.', 'Interest on money borrowed to earn exempt income.', 'Allowing it because nothing was received this year.'],
    ['c5', 'When is the option to leave section 202 made?', 'With business income: by the return due date, and it can be withdrawn only once. Others: with the return, year by year.', 'A salaried person may switch every year.', 'Letting a business owner switch in and out freely.'],
    ['c5', 'Give the special rates of ss.196, 197 and 198.', 's.196: 20% on listed-equity short-term gains. s.197: 12.5% long-term. s.198: 12.5% on equity gains above ₹ 1.25 lakh.', 'They apply in both regimes.', 'Putting these gains into the slabs.'],
    ['c5', 'What is the tax on unexplained income (s.195)?', '30% tax, 25% surcharge and 4% cess: 39%. No expense or loss set-off is allowed.', 'Unexplained cash credit of ₹ 1,00,000 costs ₹ 39,000.', 'Using the basic exemption limit against it.'],
    ['c6', 'State the rebate in both regimes.', 'Resident individual only. Default: income up to ₹ 12 lakh, up to ₹ 60,000. Optional: up to ₹ 5 lakh, up to ₹ 12,500.', 'A HUF never gets the rebate.', 'Giving marginal relief above ₹ 5 lakh in the optional regime.'],
    ['c7', 'What is marginal relief on surcharge?', 'Tax plus surcharge cannot exceed the tax on the threshold income (with any surcharge due at that level) plus the income above the threshold.', 'At ₹ 50.8 lakh: tax on ₹ 50 lakh + ₹ 80,000 is the ceiling.', 'Comparing after adding cess.'],
    ['c7', 'Surcharge for firms, domestic and foreign companies?', 'Firm, LLP, local authority: 12% above ₹ 1 crore. Domestic company: 7% then 12% above ₹ 10 crore. Foreign: 2% then 5%.', 'Companies opting under s.200 pay 10% at every level.', 'Using the individual table for a firm.'],
    ['c7', 'Base rates for firms and companies?', 'Firm, LLP, local authority 30%. Domestic company 25% if turnover of 2024-25 was up to ₹ 400 crore, else 30%; 22% under s.200. Foreign 35%.', 'All add 4% cess.', 'Testing the turnover of the current year.'],
    ['c8', 'When is agricultural income added for rates?', 'Individual, HUF, AOP, BOI or artificial juridical person, with net agricultural income above ₹ 5,000 and other income above the basic limit.', 'Companies and firms are never covered.', 'Adding it when other income is below the limit.'],
  ],
  questions: [
    mcq({
      c: 'c2', d: 'easy',
      ask: 'Meera, an architect, sets up practice on 10 November 2026. The first tax year of the practice runs from',
      right: '10 November 2026 to 31 March 2027',
      wrong: [
        ['1 April 2026 to 31 March 2027', 'Full financial year taken', 'A new profession’s first tax year starts on the day it is set up.'],
        ['10 November 2026 to 9 November 2027', 'Twelve months counted', 'The first tax year always ends with the financial year.'],
        ['1 January 2026 to 31 December 2026', 'Calendar year used', 'The tax year follows the financial year, not the calendar year.'],
      ],
      hint: 'Every tax year ends on 31 March.',
      work: [['Start', 'Date of setting up'], ['End', 'The next 31 March']],
      why: 'For a newly set up business or profession the tax year begins with the set-up date and ends with that financial year.',
    }),
    mcq({
      c: 'c1', d: 'easy',
      ask: 'Which provision of the Income-tax Act, 2025 is the charging section?',
      right: 'Section 4',
      wrong: [
        ['Section 2', 'Definitions taken as the charge', 'Section 2 defines terms; it does not levy tax.'],
        ['Section 13', 'Heads of income taken as the charge', 'Section 13 classifies income into heads.'],
        ['Section 202', 'Default rates taken as the charge', 'Section 202 gives concessional rates for some persons.'],
      ],
      hint: 'It comes right after the definition of the tax year.',
      work: [['Charge', 'Section 4 levies income tax on total income of the tax year']],
      why: 'Liability to tax springs from section 4.',
    }),
    mcq({
      c: 'c5', d: 'easy',
      ask: 'Arjun has only salary and bank interest. When may the optional tax regime be chosen?',
      right: 'Afresh each tax year, with the return',
      wrong: [
        ['Only once in a lifetime, by 1 April', 'Business restriction applied to salary', 'The once-only limit is for persons with business or professional income.'],
        ['Each month, by telling the employer', 'Deduction of tax at source confused with the option', 'The final choice is made in the return for the whole year.'],
        ['Never, because section 202 is compulsory', 'Default taken as compulsory', 'Default only means that it applies unless the person opts out.'],
      ],
      hint: 'There is no business income.',
      work: [['Test', 'Business income? No'], ['Rule', 'Option goes with the return under s.263(1) for that year']],
      why: 'A person without business or professional income may choose year by year.',
    }),
    tf({
      c: 'c6', d: 'easy',
      ask: 'A resident Hindu undivided family with total income of ₹ 4,80,000 under the optional regime can claim the rebate of section 156.',
      right: false,
      reason: 'The rebate is only for resident individuals.',
      slip: ['Slab rules for individuals and HUFs taken as the same for rebate', 'Both share slabs, but only an individual gets the rebate.'],
      hint: 'Who does section 156 name?',
      work: [['Condition', 'Assessee must be an individual resident in India']],
      why: 'A HUF is a person, but not an individual.',
    }),
    calc({
      c: 'c3', d: 'easy',
      vars: { k: [0, 1, 2, 3], sale: range(2000000, 5000000, 200000), cost: range(800000, 1800000, 100000) },
      when: (v) => v.sale - v.cost >= 400000,
      ask: (v) => `Sale of ${crop(v.k).name} fetched ${inr(v.sale)}. Total cost of growing and processing was ${inr(v.cost)}. How much is taxable as business income?`,
      unit: 'rupees',
      answer: (v) => ((v.sale - v.cost) * crop(v.k).business) / 100,
      check: (v) => v.sale - v.cost - ((v.sale - v.cost) * (100 - crop(v.k).business)) / 100,
      wrong: [
        [(v) => ((v.sale - v.cost) * (100 - crop(v.k).business)) / 100, 'Agricultural share taxed', 'That part is agricultural income and exempt.'],
        [(v) => v.sale - v.cost, 'Whole profit taxed', 'Only the prescribed share of the composite profit is business income.'],
        [(v) => (v.sale * crop(v.k).business) / 100, 'Share applied to sales', 'The split is made on income, after costs.'],
      ],
      hint: 'Find the profit first, then apply the Rule 271 share.',
      work: (v) => [
        ['Composite profit', `${inr(v.sale)} − ${inr(v.cost)} = ${inr(v.sale - v.cost)}`],
        ['Business share', `${crop(v.k).business}% = ${inr(((v.sale - v.cost) * crop(v.k).business) / 100)}`],
      ],
      why: 'Rule 271 computes the whole as business income and treats a fixed share as agricultural.',
      note: 'Income-tax Act, 2025, tax year 2026-27, Rule 271 of the Income-tax Rules, 2026.',
    }),
    calc({
      c: 'c5', d: 'medium',
      vars: { x: range(1300000, 4800000, 100000) },
      ask: (v) => `Kavya, aged 35, is resident in India. Total income is ${inr(v.x)}, all taxable at slab rates, under the default regime. Find the tax liability.`,
      unit: 'rupees',
      answer: (v) => cess(newTax(v.x)),
      check: (v) => Math.round(newTaxByStep(v.x) + newTaxByStep(v.x) * 0.04),
      wrong: [
        [(v) => Math.round(newTax(v.x)), 'Cess left out', 'Health and education cess of 4% is added to every taxpayer’s tax.'],
        [(v) => cess(Math.max(0, newTax(v.x) - 60000)), 'Rebate given above ₹ 12 lakh', 'At this income the rebate is not available.'],
        [(v) => cess(oldTax(v.x, 250000)), 'Optional regime slabs used', 'The question is under section 202(1).'],
        [(v) => cess(newTax(v.x) + 20000), 'First ₹ 4 lakh taxed at 5%', 'The first slab is nil.'],
      ],
      hint: 'Tax each ₹ 4 lakh slab separately, then add cess.',
      work: (v) => [
        ['Slab tax', `On ${inr(v.x)} the tax is ${inr(newTax(v.x))}`],
        ['Cess', `4% = ${inr(Math.round(newTax(v.x) * 0.04))}`],
        ['Liability', inr(cess(newTax(v.x)))],
      ],
      why: 'Slabs apply one after another; no rebate is due once income is well above ₹ 12 lakh.',
      note: TAX_NOTE,
    }),
    calc({
      c: 'c6', d: 'medium',
      vars: { x: range(1205000, 1265000, 5000) },
      ask: (v) => `Rahul is resident in India. Total income is ${inr(v.x)}, all taxable at slab rates, under the default regime. Find the tax liability.`,
      unit: 'rupees',
      answer: (v) => cess(v.x - 1200000),
      check: (v) => cess(newTax(v.x) - (newTax(v.x) - (v.x - 1200000))),
      wrong: [
        [(v) => cess(newTax(v.x)), 'Marginal relief missed', 'Tax cannot exceed the income above ₹ 12 lakh.'],
        [(v) => cess(newTax(v.x) - 60000), 'Full rebate of ₹ 60,000 taken', 'The full rebate is only for income up to ₹ 12 lakh.'],
        [(v) => v.x - 1200000, 'Cess left out', 'Cess is added after the rebate.'],
        [() => 0, 'Treated as within ₹ 12 lakh', 'The income is above ₹ 12 lakh.'],
      ],
      hint: 'Compare the slab tax with the amount by which income exceeds ₹ 12 lakh.',
      work: (v) => [
        ['Slab tax', inr(newTax(v.x))],
        ['Excess over ₹ 12 lakh', inr(v.x - 1200000)],
        ['Rebate', `${inr(newTax(v.x))} − ${inr(v.x - 1200000)} = ${inr(newTax(v.x) - (v.x - 1200000))}`],
        ['Add 4% cess', inr(cess(v.x - 1200000))],
      ],
      why: 'Marginal rebate limits the tax to the income above ₹ 12 lakh.',
      note: TAX_NOTE,
    }),
    calc({
      c: 'c5', d: 'medium',
      vars: { x: range(700000, 1800000, 100000), age: [38, 67, 84] },
      ask: (v) => `Mr. Iyer, aged ${v.age} and resident in India, has total income of ${inr(v.x)} taxable at slab rates. Mr. Iyer has opted out of section 202. Find the tax liability.`,
      unit: 'rupees',
      answer: (v) => cess(oldTax(v.x, limitFor(v.age))),
      check: (v) => {
        const l = limitFor(v.age);
        const onFirstTen = l === 500000 ? 100000 : l === 300000 ? 110000 : 112500;
        return cess(v.x > 1000000 ? onFirstTen + (v.x - 1000000) * 0.3 : onFirstTen - (1000000 - v.x) * 0.2);
      },
      wrong: [
        [(v) => Math.round(oldTax(v.x, limitFor(v.age))), 'Cess left out', 'Cess of 4% applies in both regimes.'],
        [(v) => cess(oldTax(v.x, v.age === 38 ? 300000 : 250000)), 'Wrong basic exemption limit for the age', 'The limit is ₹ 3 lakh from age 60 and ₹ 5 lakh from age 80.'],
        [(v) => cess(newTax(v.x)), 'Default slabs used', 'The option to leave section 202 has been used, so the Finance Act slabs apply.'],
        [(v) => cess(oldTax(v.x, 0)), 'No exemption limit allowed', 'Income up to the basic limit bears no tax.'],
      ],
      hint: 'First pick the exemption limit from the age.',
      work: (v) => [
        ['Basic limit', inr(limitFor(v.age))],
        ['Slab tax', inr(oldTax(v.x, limitFor(v.age)))],
        ['Add 4% cess', inr(cess(oldTax(v.x, limitFor(v.age))))],
      ],
      why: 'In the optional regime the basic exemption limit depends on the age of a resident individual.',
      note: TAX_NOTE,
    }),
    calc({
      c: 'c7', d: 'complex',
      vars: { d: range(20000, 140000, 10000) },
      ask: (v) => `Ms. Sen’s total income is ${inr(5000000 + v.d)}, all taxable at slab rates, under the default regime. Find the tax liability after marginal relief.`,
      unit: 'rupees',
      answer: (v) => cess(1080000 + v.d),
      check: (v) => {
        const tax = newTax(5000000 + v.d);
        const relief = tax * 1.1 - (newTax(5000000) + v.d);
        return cess(tax * 1.1 - relief);
      },
      wrong: [
        [(v) => cess(newTax(5000000 + v.d) * 1.1), 'Marginal relief not given', 'Surcharge cannot take more than the income above ₹ 50 lakh.'],
        [(v) => cess(newTax(5000000 + v.d)), 'Surcharge dropped altogether', 'Relief reduces the surcharge; it does not always remove it.'],
        [(v) => 1080000 + v.d, 'Cess left out', 'Cess is added after marginal relief.'],
        [(v) => cess(1080000 * 1.1 + v.d), 'Surcharge added on the tax of ₹ 50 lakh', 'At ₹ 50 lakh there is no surcharge.'],
      ],
      hint: 'Tax on ₹ 50 lakh is ₹ 10,80,000.',
      work: (v) => [
        ['With surcharge', `${inr(newTax(5000000 + v.d))} × 1.10 = ${inr(Math.round(newTax(5000000 + v.d) * 1.1))}`],
        ['Ceiling', `₹ 10,80,000 + ${inr(v.d)} = ${inr(1080000 + v.d)}`],
        ['Lower figure plus cess', inr(cess(1080000 + v.d))],
      ],
      why: 'The ceiling is the tax on ₹ 50 lakh plus the extra income.',
      note: TAX_NOTE,
    }),
    calc({
      c: 'c8', d: 'complex',
      vars: { x: range(1400000, 2000000, 100000), a: range(100000, 600000, 50000) },
      ask: (v) => `A resident individual has non-agricultural total income of ${inr(v.x)} and net agricultural income of ${inr(v.a)}. Find the tax liability under the default regime.`,
      unit: 'rupees',
      answer: (v) => cess(newTax(v.x + v.a) - newTax(v.a + 400000)),
      check: (v) => Math.round((newTaxByStep(v.x + v.a) - newTaxByStep(400000 + v.a)) * 1.04),
      wrong: [
        [(v) => cess(newTax(v.x)), 'Agricultural income ignored', 'It is added for rate purposes when both conditions are met.'],
        [(v) => cess(newTax(v.x + v.a)), 'Stopped at tax on the aggregate', 'Tax on agricultural income plus the basic limit must be taken off.'],
        [(v) => cess(newTax(v.x + v.a) - newTax(v.a)), 'Basic limit not added in the second step', 'The second figure is tax on agricultural income plus ₹ 4 lakh.'],
        [(v) => Math.round(newTax(v.x + v.a) - newTax(v.a + 400000)), 'Cess left out', 'Cess is added at the end.'],
      ],
      hint: 'Work two taxes and subtract.',
      work: (v) => [
        ['Tax on aggregate', `On ${inr(v.x + v.a)}: ${inr(newTax(v.x + v.a))}`],
        ['Tax on agricultural + ₹ 4 lakh', `On ${inr(v.a + 400000)}: ${inr(newTax(v.a + 400000))}`],
        ['Difference plus cess', inr(cess(newTax(v.x + v.a) - newTax(v.a + 400000)))],
      ],
      why: 'Agricultural income is not taxed, but it pushes other income into higher slabs.',
      note: TAX_NOTE,
    }),
    mcq({
      c: 'c3', d: 'medium',
      ask: 'A farm storehouse stands on land 7 km (aerially) from a municipality with a population of 12,00,000. The land is not assessed to land revenue or local rate. Income from the building is',
      right: 'not agricultural, as the land is urban',
      wrong: [
        ['agricultural, as the use is for farming', 'Use alone taken as enough', 'The building must also meet the land condition.'],
        ['agricultural, as the land is beyond 6 km', 'Wrong distance band used', 'For a population above 10 lakh the limit is 8 km.'],
        ['not agricultural, as buildings never count', 'Farm buildings excluded altogether', 'Income from a farm building can be agricultural.'],
      ],
      hint: 'Which distance goes with 12,00,000 people?',
      work: [['Band', 'Above 10 lakh: 8 km'], ['Result', '7 km is inside, so urban']],
      why: 'Unassessed land in an urban area does not give agricultural income from farm buildings.',
    }),
    tf({
      c: 'c4', d: 'medium',
      ask: 'Expenditure for earning exempt income is allowed against other income if no exempt income was received during the year.',
      right: false,
      reason: 'Section 14 disallows such expenditure even where the exempt income has not arisen or been received in the year.',
      slip: ['Disallowance tied to actual receipt', 'The test is the purpose of the expenditure, not the receipt.'],
      hint: 'Look at what the spending relates to.',
      work: [['Section 14', 'No deduction for expenditure in relation to exempt income']],
      why: 'Otherwise the cost of tax-free income would reduce taxable income.',
    }),
    caseSet({
      c: 'c3', d: 'medium',
      facts: 'Devika, who is resident and ordinarily resident in India, owns farm land in rural Tamil Nadu. In tax year 2026-27 Devika earned ₹ 2,00,000 by selling paddy after ordinary threshing and drying, ₹ 90,000 from saplings in a nursery, ₹ 60,000 from selling milk as a business and ₹ 1,50,000 as rent from farm land in Sri Lanka.',
      parts: [
        {
          ask: 'Devika’s agricultural income is',
          right: '₹ 2,90,000',
          wrong: [
            ['₹ 2,00,000', 'Nursery income left out', 'Income from saplings or seedlings grown in a nursery is agricultural.'],
            ['₹ 3,50,000', 'Milk sales included', 'Dairy business is not agriculture.'],
            ['₹ 4,40,000', 'Foreign land rent included', 'The land must be in India.'],
          ],
          why: 'Paddy ₹ 2,00,000 and nursery ₹ 90,000 qualify.',
        },
        {
          ask: 'How much of these receipts is taxable?',
          right: '₹ 2,10,000',
          wrong: [
            ['₹ 60,000', 'Foreign rent treated as exempt', 'Rent of land outside India is fully taxable.'],
            ['₹ 1,50,000', 'Milk income treated as agricultural', 'Sale of milk as a business is taxable.'],
            ['₹ 3,00,000', 'Nursery income taxed', 'Nursery income is agricultural by definition.'],
          ],
          why: 'Milk ₹ 60,000 and foreign rent ₹ 1,50,000.',
        },
        {
          ask: 'Why is the paddy income agricultural even after processing?',
          right: 'Threshing is ordinarily done to make it saleable',
          wrong: [
            ['Any processing by an owner is agriculture', 'Every process accepted', 'Only a process ordinarily used to make produce fit for market counts.'],
            ['Processed crops are exempt up to ₹ 5,000', 'Rate condition read as exemption', '₹ 5,000 is a condition for adding agricultural income for rates.'],
            ['Paddy is listed under the Rule 271 shares', 'Composite rule applied to paddy', 'Rule 271 covers rubber, coffee and tea.'],
          ],
          why: 'Ordinary processing keeps the income agricultural.',
        },
      ],
      hint: 'Test each receipt: land in India, agricultural operation, ordinary process or nursery.',
      work: [['Agricultural', '2,00,000 + 90,000 = 2,90,000'], ['Taxable', '60,000 + 1,50,000 = 2,10,000']],
      why: 'The source of the income and the place of the land decide.',
    }),
    caseSet({
      c: 'c6', d: 'medium',
      facts: 'Farah, aged 45 and resident in India, has interest and rental income (after deductions) of ₹ 9,00,000 and short-term capital gain taxable under section 196 of ₹ 1,00,000 in tax year 2026-27. Farah is in the default regime.',
      parts: [
        {
          ask: 'Tax on Farah’s slab-rate income before rebate is',
          right: '₹ 30,000',
          wrong: [
            ['₹ 40,000', 'Gain added to the slab income', 'The gain is taxed at its own rate.'],
            ['₹ 45,000', '5% charged on the whole ₹ 9 lakh', 'The first ₹ 4 lakh is nil and the last ₹ 1 lakh bears 10%.'],
            ['₹ 92,500', 'Optional slabs used', 'Farah has not opted out.'],
          ],
          why: '5% of ₹ 4 lakh plus 10% of ₹ 1 lakh.',
        },
        {
          ask: 'The rebate under section 156 is',
          right: '₹ 30,000',
          wrong: [
            ['₹ 50,000', 'Rebate set against the gain too', 'No rebate against tax under section 196 in the default regime.'],
            ['₹ 60,000', 'Maximum taken as a fixed amount', 'Rebate cannot exceed the slab tax.'],
            ['Nil', 'Special-rate income thought to bar the rebate', 'Total income is within ₹ 12 lakh, so slab tax gets the rebate.'],
          ],
          why: 'It covers the slab tax only.',
        },
        {
          ask: 'Farah’s tax liability is',
          right: '₹ 20,800',
          wrong: [
            ['Nil', 'Rebate applied to the whole tax', 'Tax on the gain remains payable.'],
            ['₹ 20,000', 'Cess left out', '4% cess applies to the remaining tax.'],
            ['₹ 52,000', 'No rebate given', 'The slab tax of ₹ 30,000 is rebated.'],
          ],
          why: '20% of ₹ 1,00,000 = ₹ 20,000, plus cess ₹ 800.',
        },
      ],
      hint: 'Keep the two kinds of income apart.',
      work: [['Slab tax', '30,000'], ['Gain', '20,000'], ['After rebate', '20,000 × 1.04 = 20,800']],
      why: 'Total income of ₹ 10 lakh qualifies for the rebate, but only slab tax is wiped out.',
    }),
    long({
      c: 'c8', d: 'complex',
      ask: 'Gurpreet, aged 70 and resident in India, has non-agricultural total income of ₹ 15,00,000 and net agricultural income of ₹ 2,00,000 for tax year 2026-27. Compute the tax under both regimes and advise. Assume that the total income is the same under both.',
      steps: [
        ['Conditions met in both regimes: agricultural income above ₹ 5,000 and other income above the basic limit', 1],
        ['Default: tax on ₹ 17,00,000 is ₹ 1,40,000; tax on ₹ 6,00,000 is ₹ 10,000; difference ₹ 1,30,000', 2],
        ['Default liability with 4% cess: ₹ 1,35,200', 1],
        ['Optional (limit ₹ 3 lakh): tax on ₹ 17,00,000 is ₹ 3,20,000; tax on ₹ 5,00,000 is ₹ 10,000; difference ₹ 3,10,000', 2],
        ['Optional liability with cess: ₹ 3,22,400, so the default regime saves ₹ 1,87,200', 1],
      ],
      hint: 'The basic limit differs between the regimes, so the second figure differs too.',
      work: [['Aggregate', '15,00,000 + 2,00,000 = 17,00,000'], ['Second figure', 'Default 2,00,000 + 4,00,000; optional 2,00,000 + 3,00,000']],
      why: 'Work each regime fully before comparing.',
      note: TAX_NOTE,
    }),
    long({
      c: 'c2', d: 'medium',
      ask: 'Income of a tax year is normally taxed after the year ends. State the cases in which it may be taxed during the same tax year, and explain why the law allows this.',
      steps: [
        ['Shipping business of a non-resident: 7.5% of the carriage amount is deemed income, taxed before the ship may leave (s.316)', 1],
        ['An individual likely to leave India with no present intention of returning (s.317)', 1],
        ['An AOP, BOI or artificial juridical person formed for an event and likely to be dissolved in or soon after that year (s.318)', 1],
        ['A person likely to part with assets to avoid a liability (s.319)', 1],
        ['A discontinued business or profession, at the Assessing Officer’s discretion (s.320)', 1],
        ['Reason: to protect revenue where the taxpayer or the property may not be available later', 1],
      ],
      hint: 'In each case, waiting would risk losing the tax.',
      work: [['Common thread', 'The person, body or asset may disappear before the usual time of assessment']],
      why: 'These are exceptions to the general rule, made to protect revenue.',
    }),
    calc({
      c: 'c7', d: 'complex',
      vars: { o: range(22000000, 40000000, 1000000), g: range(1000000, 5000000, 500000) },
      ask: (v) => `Total income of Mr. Bose, a resident, is ${inr(v.o)} taxable at slab rates and a long-term capital gain of ${inr(v.g)} taxable under section 197. Mr. Bose is in the default regime. The tax on these, before surcharge, is ${inr(newTax(v.o))} and ${inr(v.g / 8)}. Find the surcharge.`,
      unit: 'rupees',
      answer: (v) => Math.round(newTax(v.o) * 0.25 + (v.g / 8) * 0.15),
      check: (v) => Math.round((newTaxByStep(v.o) + v.g * 0.125) * 0.15 + newTaxByStep(v.o) * 0.1),
      wrong: [
        [(v) => Math.round((newTax(v.o) + v.g / 8) * 0.25), '25% charged on the gain’s tax too', 'Surcharge on tax under section 197 is at most 15%.'],
        [(v) => Math.round((newTax(v.o) + v.g / 8) * 0.15), '15% charged on the whole tax', 'Income other than the gain is itself above ₹ 2 crore, so its tax bears 25%.'],
        [(v) => Math.round(newTax(v.o) * 0.25), 'Tax on the gain left out', 'That tax also bears surcharge, at 15%.'],
        [(v) => Math.round(newTax(v.o) * 0.37 + (v.g / 8) * 0.15), 'Rate of 37% used', '37% is only for income above ₹ 5 crore in the optional regime.'],
      ],
      hint: 'Work the surcharge on the two taxes separately.',
      work: (v) => [
        ['On slab tax', `25% of ${inr(newTax(v.o))} = ${inr(newTax(v.o) * 0.25)}`],
        ['On tax on the gain', `15% of ${inr(v.g / 8)} = ${inr((v.g / 8) * 0.15)}`],
        ['Surcharge', inr(Math.round(newTax(v.o) * 0.25 + (v.g / 8) * 0.15))],
      ],
      why: 'A high surcharge rate never reaches the tax on dividend and on gains under sections 196, 197 and 198.',
      note: 'Income-tax Act, 2025, tax year 2026-27. The question stops at the surcharge; cess is not asked.',
    }),
    tf({
      c: 'c5', d: 'medium',
      ask: 'Salma, a resident, turns 80 on 1 April 2027. In the optional regime, the basic exemption limit of ₹ 5,00,000 is available to Salma for tax year 2026-27.',
      right: true,
      reason: 'A person born on 1 April is taken to reach the new age on 31 March, the day before the birthday.',
      slip: ['Age counted from the birthday itself', 'Here the age is reached on 31 March 2027, inside tax year 2026-27.'],
      hint: 'On which day is the age treated as reached?',
      work: [['Age of 80 reached', '31 March 2027'], ['Limit', '₹ 5,00,000 for tax year 2026-27']],
      why: 'Reaching the age at any time in the tax year is enough for the higher limit.',
    }),
  ],
  glossary: [
    ['Tax year', 'The twelve months from 1 April to 31 March whose income is taxed.'],
    ['Total income', 'Gross total income less the deductions allowed; the figure on which rates apply.'],
    ['Person', 'Anyone or any body that can be taxed, from an individual to a company or a deity.'],
    ['Assessee', 'A person from whom tax is payable or against whom proceedings are taken.'],
    ['Default regime', 'The concessional rates of section 202, which apply unless the person opts out.'],
    ['Rebate', 'A reduction of tax for resident individuals with modest total income.'],
    ['Surcharge', 'An extra percentage of the tax, charged on large incomes.'],
    ['Marginal relief', 'A cap so that extra tax does not exceed extra income above a threshold.'],
    ['Cess', 'A further 4% of tax and surcharge for health and education.'],
  ],
});
