import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

/** Tax on total income under the default regime of section 202. */
const newSlabs = (x: number) =>
  [400000, 800000, 1200000, 1600000, 2000000, 2400000].reduce((sum, floor) => sum + Math.max(0, x - floor) * 0.05, 0);

/** Tax for a resident aged 60 or more but below 80 who has opted out. */
const seniorSlabs = (x: number) =>
  Math.max(0, Math.min(x, 500000) - 300000) * 0.05 + Math.max(0, Math.min(x, 1000000) - 500000) * 0.2 + Math.max(0, x - 1000000) * 0.3;

export const { pack, templates } = defineGuide('D01', {
  summary: 'Read the charge to tax, sort receipts, fix the right year and compute tax with rebate, surcharge, marginal relief and cess.',
  under: 'Income-tax Act, 2025, tax year 2026-27.',
  concepts: [
    { id: 'c1', title: 'Sources of the law and reading it', oneLiner: 'Act, Finance Act, Rules, circulars and case law; courts read charging and penal words strictly and reliefs liberally.', links: ['c2'] },
    { id: 'c2', title: 'Charge, person and company', oneLiner: 'Section 4 charges the total income of the tax year of every person.', links: ['c1', 'c6'] },
    { id: 'c3', title: 'Capital and revenue receipts', oneLiner: 'Revenue receipts are income; capital receipts are taxed only where the Act brings them in.', links: ['c4'] },
    { id: 'c4', title: 'Diversion and application of income', oneLiner: 'Income diverted by an overriding title before it reaches a person is not that person’s income; applying it afterwards changes nothing.', links: ['c3'] },
    { id: 'c5', title: 'Tax year and early assessment', oneLiner: 'Income of a tax year is assessed after it ends, except in five cases where it is assessed in the year itself.', links: ['c2'] },
    { id: 'c6', title: 'Slab rates and rebate', oneLiner: 'The default slabs of section 202 apply unless the person opts out; section 156 gives a rebate to residents.', links: ['c7'] },
    { id: 'c7', title: 'Surcharge, marginal relief and cess', oneLiner: 'Surcharge rises with income, relief stops it costing more than the extra income, and cess is 4%.', links: ['c6', 'c8'] },
    { id: 'c8', title: 'Other persons and special rates', oneLiner: 'Firms, co-operatives and companies have their own rates; some incomes bear a fixed rate whatever the regime.', links: ['c7'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'At Intermediate you learnt the five heads of income and the slabs. **Here the question turns on judgement:** is a receipt income at all, is it this person’s income, and which rate applies to each slice of it?\n\nThe law is now the Income-tax Act, 2025, in force from 1 April 2026. It has 536 sections in 23 chapters and 16 schedules. Section 536 repeals the 1961 Act, but proceedings and rights for earlier tax years continue under the old one.\n\nA “tax year” is the financial year from 1 April. For a new business or new source it starts on the date it begins and ends on 31 March.',
    },
    {
      type: 'table',
      table: {
        caption: 'Default regime (section 202) and the optional slabs',
        head: ['Default: total income', 'Rate', 'Optional: total income (below 60)', 'Rate'],
        rows: [
          ['Up to ₹ 4,00,000', 'Nil', 'Up to ₹ 2,50,000', 'Nil'],
          ['₹ 4,00,001 to 8,00,000', '5%', '₹ 2,50,001 to 5,00,000', '5%'],
          ['₹ 8,00,001 to 12,00,000', '10%', '₹ 5,00,001 to 10,00,000', '20%'],
          ['₹ 12,00,001 to 16,00,000', '15%', 'Above ₹ 10,00,000', '30%'],
          ['₹ 16,00,001 to 20,00,000', '20%', 'Resident aged 60 to 79: nil limit ₹ 3,00,000', ''],
          ['₹ 20,00,001 to 24,00,000', '25%', 'Resident aged 80 or more: nil limit ₹ 5,00,000', ''],
          ['Above ₹ 24,00,000', '30%', 'Default slabs do not change with age', ''],
        ],
      },
    },
    {
      type: 'table',
      table: {
        caption: 'Surcharge for individuals, HUFs, AOPs, BOIs and artificial juridical persons',
        head: ['Total income', 'Surcharge on tax'],
        rows: [
          ['Above ₹ 50 lakh up to ₹ 1 crore', '10%'],
          ['Above ₹ 1 crore up to ₹ 2 crore', '15%'],
          ['Other income (excluding dividend and gains of sections 196 to 198) above ₹ 2 crore', '25%'],
          ['Such other income above ₹ 5 crore, optional regime only', '37%'],
          ['Total above ₹ 2 crore only because of dividend or those gains', '15%'],
          ['Tax on dividend and on those gains', 'Never more than 15%'],
        ],
      },
    },
    {
      type: 'steps',
      title: 'Computing the tax in order',
      steps: [
        { title: 'Split the income', md: 'Separate incomes with special rates from those taxed at slab rates.' },
        { title: 'Tax each part', md: 'Slabs on the normal income; the fixed rate on each special income.' },
        { title: 'Rebate', md: 'For a resident individual within the limit, deduct the rebate of section 156.' },
        { title: 'Surcharge and marginal relief', md: 'Add surcharge. Compare with tax plus surcharge at the threshold **plus** the income above it, and take the lower.' },
        { title: 'Cess', md: 'Add health and education cess of 4% on tax and surcharge.' },
      ],
    },
    {
      type: 'example',
      title: 'Income just past the rebate limit',
      md: 'Lata, a resident, has total income of ₹ 12,25,000 taxed under section 202.\n\nSlab tax is ₹ 63,750. The income above ₹ 12,00,000 is only ₹ 25,000. So the rebate is ₹ 63,750 − ₹ 25,000 = ₹ 38,750. Tax is ₹ 25,000, and with 4% cess **₹ 26,000**.',
    },
    { type: 'why', md: 'A wrong first step spoils everything after it. If a receipt is capital, or belongs to someone else, no rate applies to it at all.' },
  ],
  cards: [
    ['c1', 'What are the parts of income-tax law?', 'The Act, the annual Finance Act, the Rules, circulars and notifications, and decisions of courts.', 'The Finance Act, 2026 gives the rates for tax year 2026-27.', 'Reading the Act without the Rules where it says “prescribed”.'],
    ['c1', 'Are CBDT circulars binding?', 'They bind the department’s officers, not the appellate authorities, courts or taxpayer; a taxpayer may use a helpful one.', 'A circular easing a condition can be relied on by the taxpayer.', 'Treating a circular as binding on a court.'],
    ['c1', 'What does the mischief rule ask?', 'What the law was before, the defect in it, the remedy Parliament gave and its purpose.', 'Reading an amendment in the light of the gap it closed.', 'Using it when the words are plain.'],
    ['c1', 'How are charging, penal and relief provisions read?', 'Charging and penal provisions strictly, with doubt on a penalty going to the taxpayer; reliefs and refunds liberally.', 'A doubtful penalty clause is read for the taxpayer.', 'Applying one rule to every provision.'],
    ['c2', 'Name the persons recognised by the Act.', 'Individual, HUF, company, firm, AOP or BOI, local authority and artificial juridical person.', 'A university may be an artificial juridical person.', 'Treating a firm and its partners as one person.'],
    ['c2', 'How does a BOI differ from an AOP?', 'A BOI has only individuals; an AOP may have any person and arises from joining for a common purpose.', 'A company and a person building together form an AOP.', 'Calling such a venture a BOI.'],
    ['c3', 'Fixed or circulating capital: what follows?', 'A receipt tied to fixed capital is capital; one tied to circulating capital is revenue.', 'Sale of a factory building against sale of stock.', 'Judging by the size of the sum.'],
    ['c3', 'Nature of compensation for losing one of many agencies?', 'Revenue, as it arises in the ordinary course of business. Loss of the only source is capital, though taxed by a special provision.', 'A trader with twelve agencies loses one.', 'Calling all such compensation capital.'],
    ['c3', 'Damages for late supply of a plant: capital or revenue?', 'Capital, as they are tied to getting the profit-making asset.', 'Damages from a machinery supplier for delay.', 'Treating them as trading receipts.'],
    ['c4', 'What is the test for diversion of income?', 'Whether the obligation attaches to the source, so that the amount never reaches the person as that person’s own income.', 'A charge on a business taken over by sale deed.', 'Looking only at who receives the cash.'],
    ['c5', 'Name the five cases of assessment within the tax year.', 'Non-resident’s shipping, persons leaving India, short-lived AOP, BOI or artificial juridical person, transfer of assets to avoid tax, and discontinued business (at the officer’s discretion).', 'An association formed only to run one trade fair.', 'Thinking discontinuance makes it compulsory.'],
    ['c6', 'State the rebate under the default regime.', 'Resident individual with total income up to ₹ 12,00,000: the tax or ₹ 60,000, whichever is less. Just above, tax is limited to the income above ₹ 12,00,000.', 'Income of ₹ 11,00,000: tax nil.', 'Allowing it against tax on gains of sections 196 to 198.'],
    ['c6', 'State the rebate under the optional regime.', 'Total income up to ₹ 5,00,000: the tax or ₹ 12,500, whichever is less; not against tax on section 198 gains.', 'Income of ₹ 4,80,000: tax nil.', 'Denying it against section 196 tax.'],
    ['c7', 'What is marginal relief?', 'It limits tax plus surcharge to the amount at the threshold plus the income above the threshold.', 'Income of ₹ 50,10,000: the rise in tax cannot exceed ₹ 10,000 before cess.', 'Computing it after adding cess.'],
    ['c8', 'Surcharge for a firm or local authority?', '12% where total income exceeds ₹ 1 crore, with marginal relief.', 'A firm with ₹ 1.3 crore pays 30% tax plus 12% of it.', 'Using the individual table.'],
    ['c8', 'Surcharge for a domestic company?', '7% above ₹ 1 crore up to ₹ 10 crore and 12% above ₹ 10 crore; a flat 10% under section 200 or 201 with no threshold.', 'A section 200 company with ₹ 5 lakh pays 10% surcharge.', 'Giving marginal relief to a section 200 company.'],
    ['c8', 'Rates for domestic companies?', '25% if turnover of tax year 2024-25 is up to ₹ 400 crore; 22% under section 200; 15% for eligible manufacturers under section 201; otherwise 30%.', 'Turnover of ₹ 250 crore in 2024-25: 25%.', 'Testing the turnover of the current year.'],
    ['c8', 'What rate applies to unexplained income?', '30% under section 195, with surcharge of 25% and cess of 4%, in all 39%. No deduction or set-off is allowed.', 'Unexplained cash of ₹ 1 lakh costs ₹ 39,000.', 'Using the basic exemption limit.'],
    ['c8', 'Rate and surcharge for a foreign company?', '35%, with surcharge of 2% above ₹ 1 crore up to ₹ 10 crore and 5% above ₹ 10 crore, subject to marginal relief. Special rates apply to some incomes.', 'Income of ₹ 4 crore: 35% plus 2% of the tax, then cess.', 'Using the domestic surcharge of 7% or 12%.'],
    ['c6', 'On what day does a person born on 1 April reach 60 or 80?', 'On 31 March, the day before the birthday, so the higher basic limit of the optional regime starts in the year then ending.', 'A 60th birthday on 1 April 2027: senior citizen for tax year 2026-27.', 'Waiting for the next tax year.'],
  ],
  questions: [
    mcq({
      c: 'c1', d: 'easy',
      ask: 'Two views of a charging provision are equally possible. Which view do courts ordinarily adopt?',
      right: 'The view favouring the taxpayer',
      wrong: [
        ['The view favouring the revenue', 'Public purpose put first', 'Doubt in a charge is not resolved against the taxpayer.'],
        ['The view the officer has already taken', 'Officer’s view treated as law', 'Courts read the statute for themselves.'],
        ['The view yielding the higher collection', 'Yield used as a test', 'Revenue yield is not a rule of reading.'],
      ],
      hint: 'A tax needs clear words.',
      work: [['Rule', 'Strict reading of charging words; benefit of doubt']],
      why: 'A person is taxed only when the words clearly reach that person.',
    }),
    mcq({
      c: 'c1', d: 'medium',
      ask: 'A circular of the Board takes a stricter view of a provision than a High Court has taken. Before an appellate authority within that High Court’s area, the taxpayer',
      right: 'may rely on the High Court, as the circular does not bind the authority',
      wrong: [
        ['must follow the circular, as it comes from the Board', 'Circular ranked above the court', 'A circular cannot override the court’s reading.'],
        ['has no remedy until the circular is withdrawn', 'Withdrawal treated as needed', 'The court’s decision applies at once.'],
        ['may rely on neither until the Supreme Court decides', 'High Court decisions ignored', 'A High Court ruling is law within its area.'],
      ],
      hint: 'Ask whom circulars bind.',
      work: [['Circular', 'Binds the department’s officers'], ['High Court', 'Binding within the State']],
      why: 'The appellate authority follows the jurisdictional High Court.',
    }),
    mcq({
      c: 'c2', d: 'easy',
      ask: 'Which section is the charging section of the Income-tax Act, 2025?',
      right: 'Section 4',
      wrong: [
        ['Section 2', 'Definitions taken as the charge', 'Section 2 defines terms.'],
        ['Section 3', 'Tax year section taken as the charge', 'Section 3 defines the tax year.'],
        ['Section 536', 'Repeal section taken as the charge', 'It repeals the 1961 Act and saves earlier matters.'],
      ],
      hint: 'It is among the first few sections.',
      work: [['Charge', 'Section 4: total income of the tax year of every person']],
      why: 'Tax liability springs from section 4.',
    }),
    tf({
      c: 'c4', d: 'easy',
      ask: 'An employee who asks the employer to pay part of the salary straight to a bank, to clear a cousin’s loan, is not taxed on that part.',
      right: false,
      reason: 'The salary has accrued to the employee; the direct payment only applies the income.',
      slip: ['Direct payment read as diversion', 'The route of payment does not create an overriding title.'],
      hint: 'Did the bank have a right to the salary itself?',
      work: [['Test', 'Is there an overriding title over the source?'], ['Answer', 'No: an application of income']],
      why: 'A payment a person chooses to make out of income does not reduce it.',
    }),
    mcq({
      c: 'c5', d: 'easy',
      ask: 'A consultant sets up a practice on 17 September 2026. The first tax year for that source is',
      right: '17 September 2026 to 31 March 2027',
      wrong: [
        ['1 April 2026 to 31 March 2027', 'Full financial year used', 'A new source starts on the date it comes into being.'],
        ['17 September 2026 to 16 September 2027', 'Twelve months counted from setting up', 'The tax year ends on 31 March.'],
        ['1 April 2027 to 31 March 2028', 'First year postponed', 'Income earned in 2026-27 belongs to that year.'],
      ],
      hint: 'It ends with the financial year.',
      work: [['Start', 'Date of setting up'], ['End', '31 March']],
      why: 'Section 3 makes the first period run from setting up to the end of the financial year.',
    }),
    mcq({
      c: 'c3', d: 'easy',
      ask: 'Which receipt is of a capital nature?',
      right: 'Damages for delay in supplying a new plant',
      wrong: [
        ['Sale proceeds of goods held as stock-in-trade', 'Trading receipt called capital', 'Stock is circulating capital.'],
        ['Compensation for loss of one of many agencies', 'All compensation called capital', 'With many agencies it is an ordinary business receipt.'],
        ['Profit of a share dealer on shares dealt in', 'Shares assumed always capital', 'For a dealer they are stock-in-trade.'],
      ],
      hint: 'Which is tied to the profit-making apparatus?',
      work: [['Test', 'Fixed or circulating capital']],
      why: 'The damages relate to acquiring a capital asset.',
    }),
    calc({
      c: 'c8', d: 'easy',
      vars: { x: range(125000, 975000, 25000) },
      ask: (v) => `Cash of ${inr(v.x)} found with a trader is not recorded in the books and is not explained. It is deemed to be income of tax year 2026-27. What is the total tax on it, including surcharge and cess?`,
      unit: 'rupees',
      answer: (v) => v.x * 0.39,
      check: (v) => {
        const tax = (v.x * 30) / 100;
        const sur = tax / 4;
        return tax + sur + ((tax + sur) * 4) / 100;
      },
      wrong: [
        [(v) => v.x * 0.312, 'Surcharge left out', 'This rate carries a surcharge of 25% whatever the income.'],
        [(v) => v.x * 0.78, 'Old 60% base rate used', 'The rate is now 30%.'],
        [(v) => v.x * 0.375, 'Cess left out', 'Cess of 4% applies on tax and surcharge.'],
        [(v) => v.x * 0.3, 'Only the base rate', 'Surcharge and cess must be added.'],
      ],
      work: (v) => [
        ['Tax', `30% of ${inr(v.x)} = ${inr(v.x * 0.3)}`],
        ['Surcharge', `25% of tax = ${inr(v.x * 0.075)}`],
        ['Cess', `4% on both; total ${inr(v.x * 0.39)}`],
      ],
      why: 'Section 195 taxes such income at an effective 39%.',
      note: 'Sections 195 and 102 to 106. Amounts are multiples of ₹ 25,000, so no rounding is needed.',
      hint: 'The surcharge does not depend on total income here.',
    }),
    calc({
      c: 'c6', d: 'medium',
      vars: { x: range(1205000, 1265000, 5000) },
      when: (v) => v.x !== 1215000 && v.x !== 1230000,
      ask: (v) => `Gautam, a resident aged 36, has total income of ${inr(v.x)} from salary and interest, taxed under section 202. What is the tax payable including cess?`,
      unit: 'rupees',
      answer: (v) => Math.min(newSlabs(v.x), v.x - 1200000) * 1.04,
      check: (v) => {
        const tax = 60000 + (v.x - 1200000) * 0.15;
        const rebate = tax - (v.x - 1200000);
        return ((tax - rebate) * 104) / 100;
      },
      wrong: [
        [(v) => newSlabs(v.x) * 1.04, 'Marginal rebate ignored', 'Just above ₹ 12,00,000 the tax is limited to the excess income.'],
        [(v) => (newSlabs(v.x) - 60000) * 1.04, 'Flat rebate of ₹ 60,000 allowed', 'The flat rebate stops at ₹ 12,00,000.'],
        [(v) => v.x - 1200000, 'Cess left out', 'Cess of 4% is added after the rebate.'],
        [() => 0, 'Whole tax rebated', 'Income is above ₹ 12,00,000.'],
      ],
      work: (v) => [
        ['Slab tax', inr(newSlabs(v.x))],
        ['Excess income', `${inr(v.x)} − ₹ 12,00,000 = ${inr(v.x - 1200000)}`],
        ['Rebate', `${inr(newSlabs(v.x))} − ${inr(v.x - 1200000)} = ${inr(newSlabs(v.x) - (v.x - 1200000))}`],
        ['With cess', inr((v.x - 1200000) * 1.04)],
      ],
      why: 'The rebate keeps the tax from exceeding the income above ₹ 12,00,000.',
      note: 'Section 156, default regime.',
      hint: 'Compare the slab tax with the income above ₹ 12,00,000.',
    }),
    calc({
      c: 'c6', d: 'medium',
      vars: { x: range(650000, 2250000, 50000) },
      when: (v) => v.x !== 1600000,
      ask: (v) => `Kamala, a resident aged 67, has total income of ${inr(v.x)} from pension and interest. Kamala has opted out of section 202. What is the tax payable including cess?`,
      unit: 'rupees',
      answer: (v) => seniorSlabs(v.x) * 1.04,
      check: (v) => {
        const tax = v.x <= 1000000 ? 10000 + (v.x - 500000) * 0.2 : 110000 + (v.x - 1000000) * 0.3;
        return (tax * 104) / 100;
      },
      wrong: [
        [(v) => (seniorSlabs(v.x) + 2500) * 1.04, 'Basic limit of ₹ 2,50,000 used', 'A resident of 60 to 79 has a limit of ₹ 3,00,000.'],
        [(v) => (seniorSlabs(v.x) - 10000) * 1.04, 'Limit of ₹ 5,00,000 used', 'That limit is for those aged 80 or more.'],
        [(v) => seniorSlabs(v.x), 'Cess left out', 'Add 4% cess.'],
        [(v) => newSlabs(v.x) * 1.04, 'Default slabs used', 'Kamala has opted out.'],
      ],
      work: (v) => [
        ['Slabs', `Nil to ₹ 3,00,000, 5% to ₹ 5,00,000, 20% to ₹ 10,00,000, then 30%: ${inr(seniorSlabs(v.x))}`],
        ['Cess', `4% added: ${inr(seniorSlabs(v.x) * 1.04)}`],
      ],
      why: 'Age raises the basic limit only in the optional regime.',
      note: 'Finance Act, 2026 rates for the optional regime. No surcharge arises at this level.',
      hint: 'Which basic limit fits an age of 67?',
    }),
    calc({
      c: 'c7', d: 'complex',
      vars: { x: range(5020000, 5140000, 10000) },
      when: (v) => v.x !== 5100000,
      ask: (v) => `Farhan, aged 45, has total income of ${inr(v.x)} made up of salary and interest, taxed under section 202. What is the tax payable after marginal relief, including cess?`,
      unit: 'rupees',
      answer: (v) => Math.min(newSlabs(v.x) * 1.1, newSlabs(5000000) + (v.x - 5000000)) * 1.04,
      check: (v) => {
        const over = v.x - 5000000;
        const full = (1080000 + over * 0.3) * 1.1;
        const relief = Math.max(0, full - (1080000 + over));
        return ((full - relief) * 104) / 100;
      },
      wrong: [
        [(v) => newSlabs(v.x) * 1.1 * 1.04, 'Marginal relief ignored', 'The rise in tax may not exceed the rise in income above ₹ 50 lakh.'],
        [(v) => newSlabs(v.x) * 1.04, 'Surcharge left out entirely', 'Income above ₹ 50 lakh attracts surcharge, subject to relief.'],
        [(v) => newSlabs(5000000) + (v.x - 5000000), 'Cess left out', 'Cess is added after the relief.'],
        [(v) => (newSlabs(5000000) * 1.1 + (v.x - 5000000)) * 1.04, 'Surcharge added to the threshold tax as well', 'At ₹ 50,00,000 itself no surcharge applies.'],
      ],
      work: (v) => [
        ['Tax with surcharge', `${inr(newSlabs(v.x))} + 10% = ${inr(newSlabs(v.x) * 1.1)}`],
        ['Cap', `Tax on ₹ 50,00,000 (₹ 10,80,000) + ${inr(v.x - 5000000)} = ${inr(1080000 + v.x - 5000000)}`],
        ['Lower figure', inr(1080000 + v.x - 5000000)],
        ['With cess', inr((1080000 + v.x - 5000000) * 1.04)],
      ],
      why: 'Marginal relief limits tax and surcharge to the threshold amount plus the excess income.',
      note: 'Default regime. Cess is computed after marginal relief.',
      hint: 'First find the tax on exactly ₹ 50,00,000.',
    }),
    calc({
      c: 'c8', d: 'complex',
      vars: { x: range(10040000, 10220000, 20000) },
      when: (v) => v.x !== 10100000,
      ask: (v) => `Bhumi Tools Ltd., a domestic company not under section 200 or 201, has total income of ${inr(v.x)} for tax year 2026-27. Its turnover in tax year 2024-25 was ₹ 180 crore. The income has no capital gains. What is the tax payable including cess?`,
      unit: 'rupees',
      answer: (v) => Math.min(v.x * 0.25 * 1.07, 2500000 + (v.x - 10000000)) * 1.04,
      check: (v) => {
        const full = (v.x * 26.75) / 100;
        const relief = Math.max(0, full - (v.x - 7500000));
        return (full - relief) * 1.04;
      },
      wrong: [
        [(v) => v.x * 0.25 * 1.07 * 1.04, 'Marginal relief ignored', 'The extra tax may not exceed the income above ₹ 1 crore.'],
        [(v) => Math.min(v.x * 0.3 * 1.07, 3000000 + (v.x - 10000000)) * 1.04, 'Rate of 30% used', 'Turnover in 2024-25 is within ₹ 400 crore, so 25% applies.'],
        [(v) => v.x * 0.25 * 1.04, 'Surcharge dropped altogether', 'Surcharge applies, limited by relief.'],
        [(v) => 2500000 + (v.x - 10000000), 'Cess left out', 'Cess of 4% follows.'],
      ],
      work: (v) => [
        ['Tax with 7% surcharge', `25% × ${inr(v.x)} × 1.07 = ${inr(v.x * 0.25 * 1.07)}`],
        ['Cap', `₹ 25,00,000 + ${inr(v.x - 10000000)} = ${inr(v.x - 7500000)}`],
        ['Lower figure with cess', inr((v.x - 7500000) * 1.04)],
      ],
      why: 'At ₹ 1 crore no surcharge applies, so only the excess income may be added.',
      note: 'Rounded to the nearest rupee.',
      hint: 'The threshold for company surcharge is ₹ 1 crore.',
    }),
    calc({
      c: 'c8', d: 'medium',
      vars: { plain: range(1600000, 4000000, 200000), indexed: range(400000, 2400000, 200000) },
      when: (v) => v.indexed < v.plain && v.indexed * 0.2 !== v.plain * 0.125,
      ask: (v) => `Joseph, a resident individual, sells land bought in 2015. The long-term gain is ${inr(v.plain)} without indexation and ${inr(v.indexed)} with indexation. What tax does section 197 allow to stand on the gain, before surcharge and cess? Assume other income already uses the basic exemption limit.`,
      unit: 'rupees',
      answer: (v) => Math.min(v.plain * 0.125, v.indexed * 0.2),
      check: (v) => {
        const a = v.plain / 8;
        const b = v.indexed / 5;
        return a - Math.max(0, a - b);
      },
      wrong: [
        [(v) => Math.max(v.plain * 0.125, v.indexed * 0.2), 'Higher figure taken', 'The excess of the 12.5% tax over the 20% tax is ignored, never added.'],
        [(v) => v.indexed * 0.125, 'Indexed gain at 12.5%', 'Indexed gain goes with the 20% rate in the comparison.'],
        [(v) => v.plain * 0.2, 'Plain gain at 20%', '20% applies to the indexed gain.'],
        [(v) => Math.abs(v.plain * 0.125 - v.indexed * 0.2), 'Difference taken as tax', 'The difference is what may be ignored.'],
      ],
      work: (v) => [
        ['A', `12.5% × ${inr(v.plain)} = ${inr(v.plain * 0.125)}`],
        ['B', `20% × ${inr(v.indexed)} = ${inr(v.indexed * 0.2)}`],
        ['Allowed', `The lower: ${inr(Math.min(v.plain * 0.125, v.indexed * 0.2))}`],
      ],
      why: 'For land or a building acquired before 23 July 2024, a resident individual or HUF does not pay the excess over 20% with indexation.',
      note: 'Section 197.',
      hint: 'Compute both and see which the law lets stand.',
    }),
    mcq({
      c: 'c4', d: 'medium',
      ask: 'By a deed, a firm took over a going business on condition that 10% of its profits, charged on the business, is paid to the seller’s mother. The amount paid to the mother is',
      right: 'diverted by overriding title, not the firm’s income',
      wrong: [
        ['applied by the firm after it earned the income', 'Charge on source overlooked', 'The obligation is attached to the source.'],
        ['a capital payment the firm adds to asset cost', 'Purchase link read as cost', 'The question is whose income it is.'],
        ['the firm’s income, deductible as a gift made', 'Gift theory applied', 'A binding charge is not a gift.'],
      ],
      hint: 'Does the duty attach to the business itself or only to the income after it arrives?',
      work: [['Obligation', 'Charged on the business taken over'], ['Result', 'Diversion at source']],
      why: 'The amount never becomes the firm’s own income.',
    }),
    tf({
      c: 'c5', d: 'medium',
      ask: 'When a business is discontinued during a tax year, the Assessing Officer must tax the income up to that date in the same year.',
      right: false,
      reason: 'Section 320 gives discretion: the officer may tax it in that year or wait until the year ends.',
      slip: ['Discretion read as duty', 'The word used is “may”.'],
      hint: 'Is this exception compulsory?',
      work: [['Section 320', 'Discretionary']],
      why: 'This differs from the other early assessment provisions, which charge the income in the current year.',
    }),
    caseSet({
      c: 'c7', d: 'complex',
      facts: 'Three residents, all taxed under section 202, have these total incomes. Anita: salary ₹ 2.70 crore and dividend ₹ 12 lakh. Bhaskar: salary ₹ 1.45 crore and long-term gains taxable under section 198 of ₹ 85 lakh. Chitra: salary ₹ 64 lakh and short-term gains taxable under section 196 of ₹ 9 lakh.',
      parts: [
        {
          ask: 'What surcharge applies to Anita?',
          right: '25% on tax on salary, 15% on tax on dividend',
          wrong: [
            ['25% on tax on both salary and dividend', 'Cap on dividend forgotten', 'Surcharge on dividend tax cannot exceed 15%.'],
            ['15% on tax on both salary and dividend', 'Cap applied to all income', 'The cap covers only dividend and specified gains.'],
            ['37% on tax on salary, 15% on tax on dividend', 'Optional regime rate used', 'In the default regime the top rate is 25%.'],
          ],
          why: 'Other income exceeds ₹ 2 crore, so 25% applies to it; dividend is capped at 15%.',
        },
        {
          ask: 'What surcharge applies to Bhaskar?',
          right: '15% on the whole of the tax',
          wrong: [
            ['25% on salary tax and 15% on gains tax', 'Total income tested for the 25% slab', 'Income other than these gains does not exceed ₹ 2 crore.'],
            ['10% on the whole of the tax', 'Only salary tested against ₹ 1 crore', 'Total income including gains decides the slab.'],
            ['25% on the whole of the tax', 'Slab of 25% applied on total', 'The 25% slab looks only at other income.'],
          ],
          why: 'Total income exceeds ₹ 2 crore only because of the gains, so 15% applies.',
        },
        {
          ask: 'What surcharge applies to Chitra?',
          right: '10% on the whole of the tax',
          wrong: [
            ['No surcharge, as salary is below ₹ 1 crore', 'Threshold taken as ₹ 1 crore', 'Surcharge starts above ₹ 50 lakh.'],
            ['15% on the whole of the tax', 'Next slab used', 'Total income does not exceed ₹ 1 crore.'],
            ['10% on salary tax and 15% on gains tax', 'Cap read as a rate', '15% is a ceiling, not a rate to be applied.'],
          ],
          why: 'Total income of ₹ 73 lakh falls in the 10% slab.',
        },
      ],
      hint: 'Test total income first, then income without dividend and specified gains.',
      work: [['Anita', 'Other income above ₹ 2 crore'], ['Bhaskar', 'Above ₹ 2 crore only with gains'], ['Chitra', 'Between ₹ 50 lakh and ₹ 1 crore']],
      why: 'Which incomes are counted changes from slab to slab.',
    }),
    caseSet({
      c: 'c3', d: 'medium',
      facts: 'Orbit Ceramics Ltd. ordered a kiln. The supplier delivered nine months late and paid ₹ 56 lakh as damages. In the same year Orbit lost one of its eight dealership agencies and got ₹ 15 lakh. It also earned ₹ 8 lakh from selling shares that its share-trading division held as stock.',
      parts: [
        {
          ask: 'The ₹ 56 lakh is',
          right: 'a capital receipt',
          wrong: [
            ['a revenue receipt from business', 'Delay damages read as lost profit', 'They relate to acquiring the profit-making asset.'],
            ['salary in lieu of profit', 'Wrong head', 'No employment is involved.'],
            ['unexplained income', 'Unrelated deeming rule', 'Its source is fully known.'],
          ],
          why: 'The damages are directly linked with getting a capital asset.',
        },
        {
          ask: 'The ₹ 15 lakh is',
          right: 'a revenue receipt',
          wrong: [
            ['a capital receipt not taxable', 'Single loss treated as loss of source', 'Seven agencies remain.'],
            ['a gift without consideration', 'Compensation read as gift', 'It is paid for ending a contract.'],
            ['a reduction in the cost of the kiln', 'Unrelated receipt netted', 'It has no link with the kiln.'],
          ],
          why: 'Exploiting agencies is the ordinary course of this business.',
        },
        {
          ask: 'The ₹ 8 lakh is taxable as',
          right: 'business income',
          wrong: [
            ['capital gains', 'All share profits treated as gains', 'These shares are stock-in-trade.'],
            ['other sources', 'Residual head used', 'The sale is part of a business.'],
            ['nothing, being capital', 'Securities taken as investments', 'Stock-in-trade yields revenue receipts.'],
          ],
          why: 'Profit on trading stock is revenue.',
        },
      ],
      hint: 'Ask whether each receipt touches fixed capital or circulating capital.',
      work: [['Kiln', 'Fixed capital'], ['Agency', 'Ordinary course'], ['Shares', 'Stock']],
      why: 'The nature of the receipt decides, not its size or name.',
    }),
    long({
      c: 'c4', d: 'medium',
      ask: 'Distinguish between diversion of income by overriding title and application of income, giving the test and an example of each.',
      steps: [
        ['Diversion: income is taken away at source by an overriding title before it reaches the person', 1],
        ['Application: income reaches the person, who then uses it to meet an obligation', 1],
        ['Test: the nature of the obligation; whether it attaches to the source and the amount is never the person’s own income', 1],
        ['Effect: diverted income is left out; applied income is taxed (clubbing provisions can still apply)', 1],
        ['Example of each, such as a charge on a business taken over, and salary sent to a lender at the employee’s request', 1],
      ],
      hint: 'Start with when the obligation bites.',
      work: [['Order', 'Meaning, test, effect, examples']],
      why: 'Only diversion takes the amount out of total income.',
    }),
    long({
      c: 'c7', d: 'complex',
      ask: 'Sigma & Co., a firm, has total income of ₹ 1,03,00,000 for tax year 2026-27, with no capital gains. Compute its tax liability.',
      steps: [
        ['Income-tax at 30%: ₹ 30,90,000', 1],
        ['Surcharge at 12% as income exceeds ₹ 1 crore: ₹ 3,70,800, giving ₹ 34,60,800', 1],
        ['Cap: tax on ₹ 1 crore ₹ 30,00,000 plus excess income ₹ 3,00,000 = ₹ 33,00,000', 2],
        ['Marginal relief ₹ 1,60,800, so tax and surcharge are ₹ 33,00,000', 1],
        ['Cess at 4% ₹ 1,32,000; total ₹ 34,32,000', 1],
      ],
      hint: 'Compare with tax on exactly ₹ 1 crore.',
      work: [['Tax', '30% then 12% surcharge'], ['Relief', 'Cap at ₹ 33,00,000'], ['Cess', '4%']],
      why: 'Marginal relief applies to firms just above ₹ 1 crore.',
    }),
  ],
  glossary: [
    ['Assessee', 'A person who owes any sum under the Act or against whom a proceeding has been taken.'],
    ['Charging section', 'The provision that creates the liability to tax.'],
    ['Overriding title', 'A right over income that takes effect before the income reaches the person who earns it.'],
    ['Application of income', 'Spending or passing on income after it has become one’s own.'],
    ['Marginal relief', 'A limit that stops surcharge or tax from exceeding the income above a threshold.'],
    ['Cess', 'An extra charge of 4% on tax and surcharge for health and education.'],
    ['Stock-in-trade', 'Goods or securities held for sale in the course of business.'],
    ['Maximum marginal rate', 'The rate, with surcharge, on the highest slab for an individual, AOP or BOI.'],
  ],
});
