import { calc, caseSet, defineGuide, inr, long, mcq, pct, range, tf } from '../guide';

const TIMES = { unit: 'plain', dp: 2, suffix: 'times' } as const;
const TWO_DP = 'Leverages are in times, to two decimal places.';

export const { pack, templates } = defineGuide('F06', {
  summary: 'How fixed costs and fixed interest magnify a change in sales into a bigger change in profit and in earnings per share.',
  under: 'Fixed cost excludes interest unless the question says otherwise.',
  concepts: [
    { id: 'c1', title: 'Business risk and financial risk', oneLiner: 'Business risk is uncertainty in EBIT; financial risk is the extra uncertainty that debt puts on shareholders.', links: ['c2', 'c3'] },
    { id: 'c2', title: 'Operating leverage', oneLiner: 'Contribution ÷ EBIT: how many times a change in sales shows up in EBIT.', links: ['c5', 'c4'] },
    { id: 'c3', title: 'Financial leverage', oneLiner: 'EBIT ÷ EBT: how many times a change in EBIT shows up in EPS.', links: ['c6', 'c4'] },
    { id: 'c4', title: 'Combined leverage', oneLiner: 'Operating × financial leverage, or contribution ÷ EBT: sales straight through to EPS.', links: ['c2', 'c3'] },
    { id: 'c5', title: 'Break-even, margin of safety and leverage', oneLiner: 'Operating leverage is 1 ÷ margin of safety: the nearer to break-even, the higher the leverage.', links: ['c2'] },
    { id: 'c6', title: 'Trading on equity', oneLiner: 'Debt lifts EPS only while the business earns more on the money than the debt costs.', links: ['c3'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'A long lever moves a heavy stone with a small push. In a company, **fixed costs are the lever**. Sales move a little; because fixed costs do not move, profit moves a lot.\n\nThere are two levers, one after the other. **Operating fixed cost** (rent, salaries) sits between contribution and EBIT. **Interest** sits between EBIT and EBT.',
    },
    {
      type: 'table',
      table: {
        caption: 'One statement, three leverages',
        head: ['Line', 'Firm P (₹)', 'Leverage read from it'],
        rows: [
          ['Sales', '10,00,000', ''],
          ['Less: variable cost (60%)', '6,00,000', ''],
          ['Contribution', '4,00,000', 'Operating = 4,00,000 ÷ 1,60,000 = 2.5'],
          ['Less: fixed cost', '2,40,000', ''],
          ['EBIT', '1,60,000', 'Financial = 1,60,000 ÷ 1,00,000 = 1.6'],
          ['Less: interest', '60,000', ''],
          ['EBT', '1,00,000', 'Combined = 2.5 × 1.6 = 4'],
        ],
      },
    },
    {
      type: 'example',
      title: 'What the numbers promise',
      md: 'Firm P’s sales rise by 10%. EBIT then rises by 10% × 2.5 = **25%**, and EPS by 25% × 1.6 = **40%**.\n\nCheck it: contribution becomes ₹ 4,40,000, EBIT ₹ 2,00,000 (up 25%) and EBT ₹ 1,40,000 (up 40%). Tax takes the same share before and after, so EPS is also up 40%. A 10% fall would cut EPS by the same 40%.',
    },
    {
      type: 'steps',
      title: 'Working backwards when leverages are given',
      steps: [
        { title: 'Start at the bottom', md: 'Interest is usually the first rupee figure you can find: debt × rate.' },
        { title: 'Use financial leverage', md: 'If EBIT ÷ (EBIT − interest) = 1.5, then EBIT = 3 × interest.' },
        { title: 'Use operating leverage', md: 'Contribution = operating leverage × EBIT. Fixed cost is the difference between the two.' },
        { title: 'Finish with the ratio', md: 'Sales = contribution ÷ P/V ratio. Then write the whole statement from the top.' },
      ],
    },
    {
      type: 'table',
      table: {
        caption: 'Mixing the two risks',
        head: ['Operating', 'Financial', 'What it means'],
        rows: [
          ['High', 'High', 'Riskiest mix: a small fall in sales can wipe out EPS'],
          ['High', 'Low', 'Business is risky, so debt is kept low; little gain from debt'],
          ['Low', 'High', 'Usually the best mix: steady EBIT can carry debt safely'],
          ['Low', 'Low', 'Safe, but shareholders gain little from cheap debt'],
        ],
      },
    },
    {
      type: 'text',
      md: '**Below break-even.** If contribution is less than fixed cost, EBIT is a loss and operating leverage is **negative**. If EBIT is less than interest, financial leverage is negative too. At the break-even point itself the leverage has no finite value. A leverage is never between 0 and 1.\n\n**A double-edged sword.** Financial leverage cuts both ways. When the return on investment is above the cost of debt, it raises EPS. When the return is below that cost, it pulls EPS down and can lead to financial distress.',
    },
    { type: 'why', md: 'Leverage tells a manager how hard a bad year will hit. A firm with a combined leverage of 4 must ask what a 25% fall in sales does: it takes EPS to zero.' },
  ],
  cards: [
    ['c1', 'What is business risk?', 'The uncertainty in operating income (EBIT) that comes from the firm’s operations.', 'A hill-station hotel has full rooms in May and empty ones in August.', 'Linking it to debt. A firm with no debt still has business risk.'],
    ['c1', 'What is financial risk?', 'The extra risk that shareholders bear because the firm uses debt or preference capital.', 'Interest of ₹ 5 lakh is due even in a year when EBIT is ₹ 4 lakh.', 'Saying that it is the risk of low sales.'],
    ['c2', 'Formula for the degree of operating leverage (DOL)?', 'Contribution ÷ EBIT, which equals % change in EBIT ÷ % change in sales.', 'Contribution ₹ 6 lakh, EBIT ₹ 2 lakh: DOL is 3.', 'Dividing sales, not contribution, by EBIT.'],
    ['c2', 'What is DOL when there is no fixed cost?', 'Exactly 1: EBIT moves in step with sales, so there is no operating leverage.', 'Contribution and EBIT are both ₹ 3 lakh, so 3 ÷ 3 = 1.', 'Saying that it is 0.'],
    ['c3', 'Formula for the degree of financial leverage (DFL)?', 'EBIT ÷ EBT, which equals % change in EPS ÷ % change in EBIT.', 'EBIT ₹ 8 lakh, interest ₹ 3 lakh: DFL is 8 ÷ 5 = 1.6.', 'Putting EBT on top, which gives a figure below 1.'],
    ['c3', 'How do preference dividends enter DFL?', 'Take them off EBT after grossing up for tax: EBIT ÷ [EBIT − interest − DP ÷ (1 − t)].', 'Dividend ₹ 70,000 at 30% tax needs ₹ 1,00,000 of profit before tax.', 'Deducting the dividend as it stands, though it is paid out of profit after tax.'],
    ['c4', 'Two ways to find combined leverage?', 'DOL × DFL, or contribution ÷ EBT. EBIT cancels out.', 'DOL 3 × DFL 2 = 6: sales up 5% lift EPS by 30%.', 'Adding the two leverages.'],
    ['c4', 'Which risk does combined leverage measure?', 'Total risk: business risk and financial risk together.', 'At a combined leverage of 5, a 20% fall in sales takes EPS to nil.', 'Calling it financial risk because EPS appears in it.'],
    ['c5', 'How are DOL and margin of safety linked?', 'DOL = 1 ÷ margin of safety (as a share of sales).', 'A margin of safety of 25% means a DOL of 4.', 'Thinking that a higher margin of safety means higher leverage.'],
    ['c5', 'What happens to DOL at the break-even point?', 'EBIT is nil, so DOL has no finite value (it is infinitely large).', 'Contribution ₹ 5 lakh, fixed cost ₹ 5 lakh: 5 ÷ 0.', 'Writing it as 0.'],
    ['c5', 'What does a negative operating leverage mean?', 'The firm sells less than its break-even level: contribution does not cover fixed cost, so EBIT is a loss.', 'Contribution ₹ 4 lakh, fixed cost ₹ 6 lakh: 4 ÷ (−2) = −2.', 'Reading it as low risk because the figure is below 1.'],
    ['c6', 'Why is financial leverage called a double-edged sword?', 'It raises EPS when the return on investment is above the cost of debt, and lowers EPS when the return is below it.', 'With debt at 10%, a return of 14% helps owners and a return of 8% hurts them.', 'Giving only the good side.'],
    ['c6', 'What is trading on equity?', 'Using funds with a fixed cost, such as debt, to raise the earnings of equity shareholders.', 'Borrowing at 9% to earn 15% leaves the difference for shareholders.', 'Reading it as buying and selling shares.'],
    ['c6', 'When does financial leverage hurt shareholders?', 'When the return on investment is below the cost of the debt.', 'Earning 7% on money borrowed at 10% pulls EPS down.', 'Believing that debt always raises EPS because interest saves tax.'],
    ['c6', 'What is the financial break-even point?', 'The EBIT at which EPS is nil: interest + [preference dividend ÷ (1 − tax rate)].', 'Interest ₹ 2 lakh and no preference shares: EBIT of ₹ 2 lakh.', 'Mixing it up with the break-even point of sales.'],
  ],
  questions: [
    calc({
      c: 'c2', d: 'easy',
      vars: { units: range(4000, 12000, 1000), price: range(40, 90, 10), vc: range(15, 45, 5), fc: range(40000, 240000, 20000) },
      when: (v) => v.vc < v.price && v.units * (v.price - v.vc) > v.fc * 1.2 && v.units * (v.price - v.vc) < v.fc * 6,
      ask: (v) => `A company sells ${v.units.toLocaleString('en-IN')} lamps at ${inr(v.price)} each. Variable cost is ${inr(v.vc)} a lamp and fixed cost is ${inr(v.fc)} a year. Find the operating leverage.`,
      ...TIMES,
      answer: (v) => (v.units * (v.price - v.vc)) / (v.units * (v.price - v.vc) - v.fc),
      check: (v) => 1 / (1 - v.fc / (v.units * (v.price - v.vc))),
      wrong: [
        [(v) => (v.units * v.price) / (v.units * (v.price - v.vc) - v.fc), 'Sales divided by EBIT', 'The top line of operating leverage is contribution, not sales.'],
        [(v) => (v.units * (v.price - v.vc) - v.fc) / (v.units * (v.price - v.vc)), 'The fraction turned upside down', 'EBIT ÷ contribution is the margin of safety, the reciprocal of operating leverage.'],
        [(v) => (v.units * (v.price - v.vc)) / v.fc, 'Contribution divided by fixed cost', 'Fixed cost must be taken off contribution first; the divisor is EBIT.'],
      ],
      hint: 'Find contribution, then EBIT.',
      work: (v) => [
        ['Contribution', `${v.units.toLocaleString('en-IN')} × ${inr(v.price - v.vc)} = ${inr(v.units * (v.price - v.vc))}`],
        ['EBIT', `${inr(v.units * (v.price - v.vc))} − ${inr(v.fc)} = ${inr(v.units * (v.price - v.vc) - v.fc)}`],
        ['Operating leverage', 'Contribution ÷ EBIT'],
      ],
      why: 'Operating leverage is contribution divided by EBIT.',
      note: TWO_DP,
    }),
    calc({
      c: 'c3', d: 'easy',
      vars: { ebit: range(300000, 900000, 50000), debt: range(500000, 2500000, 250000), rate: [8, 9, 10, 12] },
      when: (v) => v.ebit > (v.debt * v.rate) / 100 + 60000,
      ask: (v) => `EBIT is ${inr(v.ebit)}. The company has ${inr(v.debt)} of ${v.rate}% debentures and no preference shares. Find the financial leverage.`,
      ...TIMES,
      answer: (v) => v.ebit / (v.ebit - (v.debt * v.rate) / 100),
      check: (v) => 1 + (v.debt * v.rate) / 100 / (v.ebit - (v.debt * v.rate) / 100),
      wrong: [
        [(v) => (v.ebit - (v.debt * v.rate) / 100) / v.ebit, 'EBT divided by EBIT', 'The larger figure, EBIT, goes on top. Leverage cannot lie between 0 and 1.'],
        [(v) => v.ebit / ((v.debt * v.rate) / 100), 'EBIT divided by interest', 'That is interest cover. Leverage divides by what is left after interest.'],
        [(v) => (v.ebit + (v.debt * v.rate) / 100) / v.ebit, 'Interest added to EBIT', 'EBIT is already the profit before interest; interest is deducted to reach EBT.'],
      ],
      hint: 'Interest comes off EBIT to give EBT.',
      work: (v) => [
        ['Interest', `${inr(v.debt)} × ${v.rate}% = ${inr((v.debt * v.rate) / 100)}`],
        ['EBT', `${inr(v.ebit)} − ${inr((v.debt * v.rate) / 100)} = ${inr(v.ebit - (v.debt * v.rate) / 100)}`],
        ['Financial leverage', 'EBIT ÷ EBT'],
      ],
      why: 'With no preference shares, financial leverage is EBIT divided by EBT. The tax rate does not matter.',
      note: TWO_DP,
    }),
    mcq({
      c: 'c1', d: 'easy',
      ask: 'A software firm has no borrowings and no preference shares. Its EBIT swings widely from year to year. Which risk do its shareholders face?',
      right: 'Business risk only',
      wrong: [
        ['Financial risk only', 'Swings in profit read as financial risk', 'Financial risk needs fixed financial charges, and this firm has none.'],
        ['Both business risk and financial risk', 'Financial risk assumed in every firm', 'Without debt or preference capital there is no financial risk.'],
        ['Neither, because nothing is owed to lenders', 'Risk thought to come only from debt', 'Uncertain operating income is itself a risk.'],
      ],
      hint: 'Which risk needs a fixed financial charge?',
      work: [['Business risk', 'EBIT is uncertain, so it is present.'], ['Financial risk', 'No interest and no preference dividend, so it is absent.']],
      why: 'Business risk comes from operations; financial risk is added only by fixed-charge funds.',
    }),
    tf({
      c: 'c2', d: 'easy',
      ask: 'A firm with no fixed operating cost has an operating leverage of zero.',
      right: false,
      reason: 'Contribution equals EBIT, so the ratio is 1. EBIT moves in the same proportion as sales.',
      slip: ['“No leverage” read as a figure of zero', 'No leverage effect shows as 1, not 0: the change is passed on without being magnified.'],
      hint: 'Put equal figures for contribution and EBIT in the formula.',
      work: [['Formula', 'Contribution ÷ EBIT, with fixed cost nil, is a figure divided by itself.'], ['Result', 'Operating leverage = 1']],
      why: 'Leverage of 1 means no magnification.',
    }),
    mcq({
      c: 'c4', d: 'easy',
      ask: 'Combined leverage shows the effect of a change in',
      right: 'sales on EPS',
      wrong: [
        ['sales on EBIT', 'Operating leverage described', 'That is only the first of the two steps.'],
        ['EBIT on EPS', 'Financial leverage described', 'That is only the second step.'],
        ['EPS on sales', 'Cause and effect turned round', 'Sales change first; EPS follows.'],
      ],
      hint: 'It joins the first step to the last.',
      work: [['Operating', 'Sales to EBIT'], ['Financial', 'EBIT to EPS'], ['Combined', 'Sales to EPS']],
      why: 'Combined leverage is operating leverage times financial leverage, so EBIT drops out of the middle.',
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { sales: range(1000000, 4000000, 250000), pv: [30, 35, 40, 45, 50], fc: range(150000, 700000, 50000), intr: range(40000, 200000, 20000) },
      when: (v) => (v.sales * v.pv) / 100 - v.fc - v.intr > 90000 && (v.sales * v.pv) / 100 - v.fc - v.intr < 700000 && (v.sales * v.pv) / 100 / ((v.sales * v.pv) / 100 - v.fc - v.intr) <= 8,
      ask: (v) => `Sales are ${inr(v.sales)}, the P/V ratio is ${v.pv}%, fixed cost is ${inr(v.fc)} and interest is ${inr(v.intr)}. Find the combined leverage.`,
      ...TIMES,
      answer: (v) => (v.sales * v.pv) / 100 / ((v.sales * v.pv) / 100 - v.fc - v.intr),
      check: (v) => {
        const c = (v.sales * v.pv) / 100;
        return (c / (c - v.fc)) * ((c - v.fc) / (c - v.fc - v.intr));
      },
      wrong: [
        [(v) => (v.sales * v.pv) / 100 / ((v.sales * v.pv) / 100 - v.fc) + ((v.sales * v.pv) / 100 - v.fc) / ((v.sales * v.pv) / 100 - v.fc - v.intr), 'The two leverages added', 'One change is magnified and then magnified again, so the two are multiplied.'],
        [(v) => (v.sales * v.pv) / 100 / ((v.sales * v.pv) / 100 - v.fc), 'Stopped at operating leverage', 'Interest has not been taken into account.'],
        [(v) => v.sales / ((v.sales * v.pv) / 100 - v.fc - v.intr), 'Sales used instead of contribution', 'Variable cost moves with sales, so the top line is contribution.'],
      ],
      hint: ['Contribution is sales × P/V ratio.', 'Contribution ÷ EBT gives the answer in one step.'],
      work: (v) => [
        ['Contribution', `${inr(v.sales)} × ${v.pv}% = ${inr((v.sales * v.pv) / 100)}`],
        ['EBT', `${inr((v.sales * v.pv) / 100)} − ${inr(v.fc)} − ${inr(v.intr)} = ${inr((v.sales * v.pv) / 100 - v.fc - v.intr)}`],
        ['Combined leverage', 'Contribution ÷ EBT'],
      ],
      why: 'Combined leverage is operating × financial leverage, which comes down to contribution ÷ EBT.',
      note: TWO_DP,
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { dol: [1.5, 2, 2.5, 3], dfl: [1.2, 1.25, 1.5, 1.6, 2], rise: [4, 5, 6, 8, 10] },
      ask: (v) => `Operating leverage is ${v.dol} and financial leverage is ${v.dfl}. Sales are expected to rise by ${v.rise}%. By how much will EPS rise?`,
      unit: 'percent',
      answer: (v) => v.rise * v.dol * v.dfl,
      check: (v) => {
        // From an EBT of 100: contribution is 100 × DFL × DOL, and only contribution moves with sales.
        const ebit = 100 * v.dfl;
        const contribution = ebit * v.dol;
        return ((contribution * (1 + v.rise / 100) - (contribution - ebit) - (ebit - 100) - 100) / 100) * 100;
      },
      wrong: [
        [(v) => v.rise * (v.dol + v.dfl), 'Leverages added', 'They are multiplied: the change in EBIT is itself magnified.'],
        [(v) => v.rise * v.dol, 'Rise in EBIT given', 'Operating leverage only takes you as far as EBIT.'],
        [(v) => v.rise * v.dfl, 'Financial leverage applied straight to sales', 'Financial leverage works on the change in EBIT, not in sales.'],
      ],
      hint: 'Go from sales to EBIT, then from EBIT to EPS.',
      work: (v) => [
        ['Rise in EBIT', `${v.rise}% × ${v.dol} = ${pct(v.rise * v.dol)}`],
        ['Rise in EPS', `${pct(v.rise * v.dol)} × ${v.dfl} = ${pct(v.rise * v.dol * v.dfl)}`],
      ],
      why: 'The percentage change in EPS is the percentage change in sales times combined leverage.',
      note: 'Price, variable cost per unit, fixed cost, interest and the tax rate do not change.',
    }),
    calc({
      c: 'c5', d: 'medium',
      vars: { mos: [12.5, 16, 20, 25, 30, 32, 40, 50, 62.5] },
      ask: (v) => `A company’s margin of safety is ${v.mos}% of its sales. What is its operating leverage?`,
      ...TIMES,
      answer: (v) => 100 / v.mos,
      check: (v) => 1 / (1 - (100 - v.mos) / 100),
      wrong: [
        [(v) => 100 / (100 - v.mos), 'Break-even share used', 'That divides by break-even sales as a share of sales. Use the margin of safety itself.'],
        [(v) => v.mos / 100, 'Margin of safety taken as the leverage', 'The two are reciprocals of each other.'],
        [(v) => 1 + v.mos / 100, 'Margin of safety added to 1', 'Leverage falls as the margin of safety rises, so they cannot move together.'],
      ],
      hint: 'EBIT ÷ contribution is the margin of safety. What is contribution ÷ EBIT?',
      work: (v) => [['Link', 'Operating leverage = 1 ÷ margin of safety'], ['Figures', `1 ÷ ${v.mos / 100}`]],
      why: 'The margin of safety is EBIT ÷ contribution, the reciprocal of operating leverage.',
      note: TWO_DP,
    }),
    calc({
      c: 'c6', d: 'medium', as: 'numeric',
      vars: { intr: range(120000, 480000, 20000), dp: range(35000, 210000, 35000), tax: [30] },
      ask: (v) => `Interest is ${inr(v.intr)} a year, the preference dividend is ${inr(v.dp)} and the tax rate is ${v.tax}%. At what EBIT is EPS nil?`,
      unit: 'rupees',
      answer: (v) => v.intr + v.dp / (1 - v.tax / 100),
      check: (v) => (v.intr * (100 - v.tax) + v.dp * 100) / (100 - v.tax),
      wrong: [
        [(v) => v.intr + v.dp, 'Preference dividend not grossed up', 'The dividend is paid from profit after tax, so more than the dividend must be earned before tax.'],
        [(v) => v.intr, 'Preference dividend left out', 'Equity shareholders get nothing until the preference dividend is covered too.'],
        [(v) => (v.intr + v.dp) / (1 - v.tax / 100), 'Interest grossed up as well', 'Interest is deducted before tax, so it is not grossed up.'],
      ],
      hint: 'Work up from EPS of nil: profit after tax must equal the preference dividend.',
      work: (v) => [
        ['Profit after tax needed', inr(v.dp)],
        ['Profit before tax needed', `${inr(v.dp)} ÷ ${pct(100 - v.tax)} = ${inr(v.dp / (1 - v.tax / 100))}`],
        ['EBIT', `Add interest of ${inr(v.intr)}`],
      ],
      why: 'The financial break-even point is interest plus the preference dividend grossed up for tax.',
      note: 'Answer in whole rupees.',
    }),
    calc({
      c: 'c3', d: 'complex',
      vars: { debt: range(1000000, 4000000, 500000), rate: [8, 10, 12], dfl: [1.25, 1.5, 2, 3], dol: [1.5, 2, 2.5, 3] },
      when: (v) => ((v.debt * v.rate) / 100) * (v.dfl / (v.dfl - 1)) % 1 === 0,
      ask: (v) => `A company has ${inr(v.debt)} of ${v.rate}% loans and no preference shares. Its financial leverage is ${v.dfl} and its operating leverage is ${v.dol}. Find its fixed cost.`,
      unit: 'rupees',
      answer: (v) => ((v.debt * v.rate) / 100) * (v.dfl / (v.dfl - 1)) * (v.dol - 1),
      check: (v) => {
        const ebt = (v.debt * v.rate) / 100 / (v.dfl - 1);
        const ebit = ebt + (v.debt * v.rate) / 100;
        return ebit * v.dol - ebit;
      },
      wrong: [
        [(v) => ((v.debt * v.rate) / 100) * (v.dfl / (v.dfl - 1)) * v.dol, 'Contribution given as the answer', 'Fixed cost is contribution less EBIT.'],
        [(v) => ((v.debt * v.rate) / 100) * v.dfl * (v.dol - 1), 'EBIT taken as interest × financial leverage', 'From EBIT ÷ (EBIT − interest), EBIT is interest × leverage ÷ (leverage − 1).'],
        [(v) => ((v.debt * v.rate) / 100) / (v.dfl - 1) * (v.dol - 1), 'EBT used in place of EBIT', 'Operating leverage is measured on EBIT, before interest.'],
        [(v) => ((v.debt * v.rate) / 100) * (v.dfl / (v.dfl - 1)), 'Stopped at EBIT', 'One more step is needed: contribution, then fixed cost.'],
      ],
      hint: ['Find EBIT from interest and the financial leverage.', 'Contribution is EBIT × operating leverage.'],
      work: (v) => {
        const i = (v.debt * v.rate) / 100;
        const ebit = i * (v.dfl / (v.dfl - 1));
        return [
          ['Interest', inr(i)],
          ['EBIT', `EBIT ÷ (EBIT − ${inr(i)}) = ${v.dfl}, so EBIT = ${inr(ebit)}`],
          ['Contribution', `${inr(ebit)} × ${v.dol} = ${inr(ebit * v.dol)}`],
          ['Fixed cost', 'Contribution − EBIT'],
        ];
      },
      why: 'Given leverages let you climb the income statement from interest up to contribution.',
      note: 'Fixed cost excludes interest. Answer in whole rupees.',
    }),
    mcq({
      c: 'c6', d: 'medium',
      ask: 'A company earns 11% on its investment. It can borrow at 13%. If it borrows more, what happens to the return on equity, before tax?',
      right: 'It falls, because the debt costs more than it earns',
      wrong: [
        ['It rises, because interest is tax deductible', 'Tax saving thought to outweigh the cost', 'Tax relief makes a loss on the spread smaller; it does not turn it into a gain.'],
        ['It rises, because fewer shares are needed', 'Fewer shares taken as always better', 'Each borrowed rupee still loses 2 paise, which the shareholders bear.'],
        ['It is unchanged, because lenders bear the loss', 'Loss placed on the wrong party', 'Lenders get their fixed interest; the shortfall falls on equity.'],
      ],
      hint: 'Compare the return on the money with its cost.',
      work: [['Return', '11%'], ['Cost', '13%'], ['Spread', '−2%, borne by shareholders']],
      why: 'Financial leverage is favourable only while the return on investment exceeds the cost of debt.',
    }),
    tf({
      c: 'c5', d: 'medium',
      ask: 'As a firm’s sales move further above the break-even point, its operating leverage falls towards 1.',
      right: true,
      reason: 'Fixed cost becomes a smaller part of contribution, so EBIT comes close to contribution.',
      slip: ['More sales thought to mean more leverage', 'Leverage is highest just above break-even, where EBIT is tiny, and falls from there.'],
      hint: 'Try fixed cost of ₹ 1 lakh with contribution of ₹ 1.25 lakh, then ₹ 5 lakh.',
      work: [['Near break-even', '1.25 ÷ 0.25 = 5'], ['Far above', '5 ÷ 4 = 1.25']],
      why: 'Operating leverage is the reciprocal of the margin of safety, which grows as sales grow.',
    }),
    caseSet({
      c: 'c4', d: 'medium',
      facts: 'Two companies make the same steel furniture and each has sales of ₹ 50 lakh. Anvil Ltd. owns automated machines. Birch Ltd. gives most of its work to small workshops and pays per piece. Both pay tax at the same rate and neither has preference shares.',
      table: {
        head: ['₹ lakh', 'Anvil Ltd.', 'Birch Ltd.'],
        rows: [
          ['Sales', '50', '50'],
          ['Variable cost', '20', '35'],
          ['Fixed cost', '20', '5'],
          ['Interest', '2', '5'],
        ],
      },
      parts: [
        {
          ask: 'The operating leverage of Anvil Ltd. is',
          right: '3.00',
          wrong: [
            ['5.00', 'Sales divided by EBIT', 'Contribution of ₹ 30 lakh, not sales of ₹ 50 lakh, is divided by EBIT of ₹ 10 lakh.'],
            ['1.50', 'Contribution divided by fixed cost', 'The divisor is EBIT, after fixed cost.'],
            ['0.33', 'Fraction turned round', 'EBIT ÷ contribution is the margin of safety.'],
          ],
          why: 'Contribution is ₹ 30 lakh and EBIT ₹ 10 lakh, so 30 ÷ 10 = 3.',
          c: 'c2',
        },
        {
          ask: 'The combined leverage of Birch Ltd. is',
          right: '3.00',
          wrong: [
            ['1.50', 'Operating leverage only', '15 ÷ 10 stops before interest is taken off.'],
            ['2.00', 'Financial leverage only', '10 ÷ 5 leaves out operating leverage.'],
            ['3.50', 'The two leverages added', '1.5 and 2 are multiplied, not added.'],
          ],
          why: 'Contribution of ₹ 15 lakh ÷ EBT of ₹ 5 lakh = 3.',
        },
        {
          ask: 'Sales of both companies fall by 10%. Which statement is right?',
          right: 'EPS falls more at Anvil Ltd.',
          wrong: [
            ['EPS falls more at Birch Ltd.', 'Only financial leverage compared', 'Combined leverage is 3.75 at Anvil (30 ÷ 8) and 3 at Birch.'],
            ['EPS falls by the same share', 'Equal sales taken as equal risk', 'The cost structures differ, so the falls differ.'],
            ['EPS falls by 10% at both', 'Fixed costs ignored', 'Fixed cost and interest do not fall, so EPS drops by more than sales.'],
          ],
          why: 'EPS falls by 37.5% at Anvil (10% × 3.75) and by 30% at Birch (10% × 3).',
        },
      ],
      hint: 'Write each company’s contribution, EBIT and EBT first.',
      work: [['Anvil Ltd.', 'Contribution 30, EBIT 10, EBT 8'], ['Birch Ltd.', 'Contribution 15, EBIT 10, EBT 5']],
      why: 'The same EBIT can hide very different risks: Anvil’s sits in its machines, Birch’s in its loans.',
      note: 'Figures are in ₹ lakh; leverages are to two decimal places.',
    }),
    caseSet({
      c: 'c6', d: 'complex',
      facts: 'Nilgiri Foods Ltd. needs ₹ 40 lakh for a new plant. It has 1,00,000 equity shares, no debt, and EBIT of ₹ 12 lakh. The plant will add ₹ 6 lakh to EBIT. Plan 1 is to issue 40,000 equity shares at ₹ 100 each. Plan 2 is to borrow the whole amount at 10%. The tax rate is 25%.',
      parts: [
        {
          ask: 'EPS under Plan 2 is',
          right: '₹ 10.50',
          wrong: [
            ['₹ 13.50', 'Interest left out', 'Interest of ₹ 4 lakh must come off EBIT of ₹ 18 lakh.'],
            ['₹ 7.50', 'New shares counted', 'No shares are issued under Plan 2; divide by 1,00,000.'],
            ['₹ 14.00', 'Tax left out', 'EPS is found on profit after tax.'],
          ],
          why: '(18 − 4) × 75% = ₹ 10.5 lakh, over 1,00,000 shares.',
        },
        {
          ask: 'EPS under Plan 1, to two decimal places, is',
          right: '₹ 9.64',
          wrong: [
            ['₹ 13.50', 'Old number of shares used', 'The new 40,000 shares also share the profit.'],
            ['₹ 12.86', 'Tax left out', '₹ 18 lakh is before tax.'],
            ['₹ 7.50', 'Interest deducted though nothing is borrowed', 'Plan 1 has no debt, so there is no interest.'],
          ],
          why: '18 × 75% = ₹ 13.5 lakh, over 1,40,000 shares.',
        },
        {
          ask: 'Why does the loan give the higher EPS?',
          right: 'Interest takes less profit than new shares would',
          wrong: [
            ['Interest is paid out of profit after tax', 'Order of deductions reversed', 'Interest is deducted before tax.'],
            ['A loan removes the business risk of the plant', 'Two risks mixed up', 'Business risk stays; the loan adds financial risk on top.'],
            ['A loan always beats an equity issue on EPS', 'A rule made from one case', 'If EBIT were below ₹ 14 lakh, the equity issue would give the higher EPS.'],
          ],
          why: 'Before tax, the loan takes ₹ 4 lakh. The new shares would take 40,000 of 1,40,000 parts of ₹ 18 lakh, which is ₹ 5.14 lakh. This is favourable trading on equity.',
        },
      ],
      hint: 'EBIT after expansion is ₹ 18 lakh under both plans.',
      work: [['Plan 1', '18 − 4.5 tax = 13.5; ÷ 1.4 lakh shares = ₹ 9.64'], ['Plan 2', '18 − 4 = 14; − 3.5 tax = 10.5; ÷ 1 lakh shares = ₹ 10.50']],
      why: 'Debt raises EPS here, and it also raises the financial leverage from 1 to 18 ÷ 14 = 1.29.',
      note: 'The plant works for a full year; issue expenses are ignored.',
    }),
    long({
      c: 'c4', d: 'complex',
      ask: 'Kaveri Tools Ltd. has sales of ₹ 60,00,000, a P/V ratio of 40% and fixed cost of ₹ 14,00,000. It has ₹ 25,00,000 of 8% debentures and 80,000 equity shares. Tax is 25%.\n\n(a) Prepare a statement showing EPS.\n(b) Find the three leverages.\n(c) Sales are expected to fall by 10%. Use the leverages to find the new EPS.',
      steps: [
        ['Contribution of ₹ 24,00,000 and EBIT of ₹ 10,00,000', 1],
        ['Interest ₹ 2,00,000, EBT ₹ 8,00,000, tax ₹ 2,00,000 and profit after tax ₹ 6,00,000', 1],
        ['EPS = 6,00,000 ÷ 80,000 = ₹ 7.50', 1],
        ['Operating leverage 24 ÷ 10 = 2.4 and financial leverage 10 ÷ 8 = 1.25', 1],
        ['Combined leverage 2.4 × 1.25 = 3', 1],
        ['EPS falls by 10% × 3 = 30%, to ₹ 5.25', 1],
      ],
      hint: 'Set out the statement from sales to EPS before touching the formulas.',
      work: [
        ['Statement', '24,00,000 − 14,00,000 = 10,00,000; − 2,00,000 = 8,00,000; − 2,00,000 = 6,00,000'],
        ['Check of part (c)', 'Contribution 21.6, EBIT 7.6, EBT 5.6, after tax 4.2 lakh; ÷ 80,000 = ₹ 5.25'],
      ],
      why: 'Leverages are a shortcut to the new EPS; the full statement gives the same figure.',
      note: 'Fixed cost excludes interest.',
    }),
    long({
      c: 'c1', d: 'medium',
      ask: '“A firm with high operating leverage should be careful about high financial leverage.” Explain the statement, and say which mix of the two is usually preferred.',
      steps: [
        ['High operating leverage means high fixed cost, so EBIT swings widely with sales (business risk)', 1],
        ['High financial leverage adds fixed interest, so EPS swings more than EBIT (financial risk)', 1],
        ['The two multiply: a small fall in sales can become a very large fall in EPS, or failure to pay interest', 1],
        ['Low operating with high financial leverage is usually preferred: a steady EBIT can support debt and shareholders gain from it', 1],
      ],
      hint: 'Take the two risks one at a time, then join them.',
      work: [['Example', 'Leverages of 4 and 2.5 make 10: a 10% fall in sales takes EPS to nil.']],
      why: 'Total risk is the product of the two leverages, so a risky business balances it with less debt.',
    }),
    mcq({
      c: 'c5', d: 'medium',
      ask: 'In a bad year a firm’s contribution is ₹ 6 lakh and its fixed cost is ₹ 8 lakh. What is its operating leverage, and what does it show?',
      right: '−3: it sells less than break-even',
      wrong: [
        ['3: it sells more than break-even', 'Sign of EBIT ignored', 'EBIT is a loss of ₹ 2 lakh, so the figure is negative.'],
        ['0.75: it has very little leverage', 'Contribution divided by fixed cost', 'The divisor is EBIT. Leverage never lies between 0 and 1.'],
        ['Nil: it has no leverage in a loss', 'Loss read as no leverage', 'It is nil only when contribution itself is nil.'],
      ],
      hint: 'Find EBIT first, with its sign.',
      work: [['EBIT', '6 − 8 = −₹ 2 lakh'], ['Operating leverage', '6 ÷ (−2) = −3']],
      why: 'Below the break-even point EBIT is a loss, and operating leverage is negative.',
    }),
  ],
  glossary: [
    ['EBIT', 'Earnings before interest and tax: contribution less fixed operating cost.'],
    ['EBT', 'Earnings before tax: EBIT less interest.'],
    ['Contribution', 'Sales less variable cost.'],
    ['Operating leverage', 'Contribution ÷ EBIT; it measures business risk.'],
    ['Financial leverage', 'EBIT ÷ EBT when there are no preference shares; it measures financial risk.'],
    ['Combined leverage', 'Operating leverage × financial leverage; it measures total risk.'],
    ['Trading on equity', 'Using fixed-cost funds to raise the return to equity shareholders.'],
    ['Financial break-even point', 'The EBIT at which EPS is nil.'],
  ],
});
