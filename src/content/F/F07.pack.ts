import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

const RS = 'Answer in whole rupees.';
const YEARS = 'Cash flows arise evenly through each year. Payback is in years to two decimal places.';

export const { pack, templates } = defineGuide('F07', {
  summary: 'Work out the after-tax cash flows of a long-term project and decide whether to accept it, using the main appraisal methods.',
  under: 'Use the tax rate, discount factors and depreciation method given in the question.',
  concepts: [
    { id: 'c1', title: 'Capital budgeting and its decisions', oneLiner: 'Plan, evaluate, select, implement, control and review long-term investments that are large and hard to reverse.', links: ['c2', 'c5'] },
    { id: 'c2', title: 'Relevant cash flows', oneLiner: 'Count only after-tax incremental cash: add opportunity costs and working capital; leave out sunk costs, allocations and financing costs.', links: ['c3', 'c5'] },
    { id: 'c3', title: 'Depreciation, disposal and replacement', oneLiner: 'Depreciation is not cash, but the tax it saves is; sale proceeds and their tax effect belong in the cash flows.', links: ['c2', 'c8'] },
    { id: 'c4', title: 'Payback and accounting rate of return', oneLiner: 'Payback is the time to recover the outlay; ARR is average profit after tax ÷ investment.', links: ['c5'] },
    { id: 'c5', title: 'Net present value and profitability index', oneLiner: 'Accept if NPV = PV of inflows − PV of outflows is not negative, which is the same as PI of 1 or more.', links: ['c6', 'c7'] },
    { id: 'c6', title: 'Internal and modified rates of return', oneLiner: 'IRR is the discount rate at which NPV is nil; MIRR reinvests inflows at the cost of capital first.', links: ['c5'] },
    { id: 'c7', title: 'Capital rationing', oneLiner: 'With limited funds, rank divisible projects by NPV per rupee; for indivisible ones find the combination with the highest total NPV.', links: ['c5'] },
    { id: 'c8', title: 'Projects with unequal lives', oneLiner: 'Compare over a common life, or turn each NPV into a yearly figure: NPV ÷ annuity factor.', links: ['c5', 'c3'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'Think of buying an auto-rickshaw to earn a living. You pay a large sum today. The money comes back slowly, over years, and you cannot easily undo the purchase. You ask: **what goes out, what comes in, and when?**\n\nA company asks the same about a new machine or plant. This is **capital budgeting**. Its steps are planning, evaluation, selection, implementation, control and review.\n\nDecisions can be **accept or reject** (independent projects), **mutually exclusive** (choosing one rules out the others) or **contingent** (one needs another, such as a ferry service that needs a jetty).',
    },
    {
      type: 'table',
      table: {
        caption: 'What goes into the cash flows',
        head: ['Item', 'Treatment'],
        rows: [
          ['Cost of asset and installation', 'Outflow at the start; part of the depreciable cost'],
          ['Extra working capital', 'Outflow when needed; inflow when released; never depreciated'],
          ['Sunk cost (already spent)', 'Ignore'],
          ['Opportunity cost (rent or sale given up)', 'Include'],
          ['Head office overhead only shared out', 'Ignore; include only an actual increase'],
          ['Interest and dividends', 'Ignore: the discount rate already charges for them'],
          ['Depreciation', 'Deduct to find tax, then add back'],
          ['Sale of an asset', 'Inflow, adjusted for the tax effect'],
        ],
      },
    },
    {
      type: 'example',
      title: 'From profit to net present value',
      md: 'A machine costs ₹ 6,00,000, lasts 3 years and has no scrap value. It earns ₹ 3,50,000 a year before depreciation and tax. Tax is 30% and the cost of capital is 10%.\n\nDepreciation is ₹ 2,00,000. Profit before tax is ₹ 1,50,000, tax ₹ 45,000, profit after tax ₹ 1,05,000. **Cash flow after tax = 1,05,000 + 2,00,000 = ₹ 3,05,000.**\n\nWith an annuity factor of 2.487, present value = ₹ 7,58,535. **NPV = ₹ 1,58,535**, PI = 1.26. Payback = 6,00,000 ÷ 3,05,000 = 1.97 years. ARR on the initial investment = 1,05,000 ÷ 6,00,000 = 17.50%. Accept.',
    },
    {
      type: 'table',
      table: {
        caption: 'The methods side by side',
        head: ['Method', 'Rule to accept', 'Main weakness'],
        rows: [
          ['Payback', 'Within the longest time allowed', 'Ignores time value and later flows'],
          ['Discounted payback', 'Within the longest time allowed', 'Still ignores later flows'],
          ['ARR', 'At least the minimum rate', 'Uses profit, ignores time value'],
          ['NPV', 'NPV ≥ 0', 'Ignores size when ranking'],
          ['PI', 'PI ≥ 1', 'Fails for indivisible projects under rationing'],
          ['IRR', 'IRR ≥ cost of capital', 'Scale, timing and multiple answers'],
          ['MIRR', 'MIRR ≥ cost of capital', 'A rate, so it still ignores size'],
        ],
      },
    },
    {
      type: 'steps',
      title: 'Solving a project question',
      steps: [
        { title: 'Time 0', md: 'Asset cost + installation + working capital. For a replacement, subtract the sale value of the old asset and adjust for tax on the sale.' },
        { title: 'Each year', md: '(Extra profit before depreciation − extra depreciation) × (1 − tax rate) + extra depreciation.' },
        { title: 'Last year', md: 'Add sale value, its tax effect and the working capital released.' },
        { title: 'Discount and decide', md: 'Multiply by the factors, find NPV, and say in one sentence whether to accept and why.' },
      ],
    },
    { type: 'why', md: 'NPV measures the rupees added to the owners’ wealth after paying for the funds used. That is why it wins when methods disagree: owners can spend rupees, not percentages.' },
  ],
  cards: [
    ['c1', 'Why are capital budgeting decisions important?', 'They need large sums, work over many years, are hard to reverse and rest on uncertain forecasts.', 'A cement kiln once built cannot be returned for a refund.', 'Treating them like day-to-day spending.'],
    ['c1', 'What is a contingent decision?', 'A proposal that requires investment in another proposal as well.', 'A wind farm is of use only if a power line to the grid is also built.', 'Calling it mutually exclusive, which is the opposite idea: one rules the other out.'],
    ['c2', 'What is a sunk cost and how is it treated?', 'Money already spent that no decision can recover. It is left out.', 'A feasibility report paid for last year.', 'Adding it to the initial outlay.'],
    ['c2', 'What is an opportunity cost and how is it treated?', 'The benefit given up by using a resource for the project. It is included.', 'Own land that could be sold for ₹ 50 lakh is used for a godown.', 'Ignoring it because no cash is paid.'],
    ['c2', 'Why is interest left out of project cash flows?', 'The cost of funds is already in the discount rate, so deducting interest counts it twice.', 'If interest was deducted from profit, add back interest × (1 − tax rate).', 'Deducting interest and also discounting at WACC.'],
    ['c3', 'Formula for cash flow after tax (CFAT)?', 'Profit after tax + depreciation (and other non-cash charges).', 'Profit after tax ₹ 3 lakh and depreciation ₹ 2 lakh give ₹ 5 lakh.', 'Discounting profit after tax itself.'],
    ['c3', 'Sale of the only asset in a tax block, on written down value?', 'The block ends: no depreciation that year; the gap between WDV and sale value is a short-term capital loss or gain.', 'WDV ₹ 3,00,000, sale ₹ 1,80,000, tax 25%: tax saved is ₹ 30,000.', 'Charging depreciation in the year of sale.'],
    ['c3', 'Sale of one asset while the block continues?', 'Deduct the sale value from the block’s WDV and charge depreciation on what remains.', 'WDV ₹ 9,00,000 less sale ₹ 1,50,000 leaves ₹ 7,50,000 to depreciate.', 'Claiming the whole gap as a loss at once.'],
    ['c4', 'Payback reciprocal: when is it a fair guess of IRR?', 'When yearly inflows are equal and the life is at least twice the payback period.', 'Outlay ₹ 40,000, ₹ 10,000 a year for 15 years: about 25%.', 'Using it for a short-lived project.'],
    ['c4', 'What is average investment for ARR?', '½ (initial investment − salvage) + salvage + any additional working capital.', 'Cost ₹ 10 lakh, salvage ₹ 2 lakh: ₹ 6 lakh.', 'Subtracting salvage and not adding it back.'],
    ['c5', 'How are NPV and PI linked?', 'PI = PV of inflows ÷ PV of outflows. PI is above 1 exactly when NPV is positive.', 'PV in ₹ 6 lakh, outlay ₹ 5 lakh: NPV ₹ 1 lakh, PI 1.2.', 'Dividing NPV by outlay and calling it PI.'],
    ['c6', 'IRR interpolation formula?', 'Lower rate + NPV at lower ÷ (NPV at lower − NPV at higher) × (higher − lower).', 'NPVs of +9,000 at 12% and −3,000 at 16% give 15%.', 'Subtracting a negative NPV wrongly in the divisor.'],
    ['c6', 'What does each method assume about reinvestment?', 'NPV: inflows earn the discount rate. IRR: inflows earn the IRR itself.', 'A project with 40% IRR assumes that its inflows earn 40% again.', 'Saying both assume the same rate.'],
    ['c6', 'When can there be more than one IRR?', 'When the signs of the cash flows change more than once.', 'Pay at the start, earn, then pay a large closing-down cost.', 'Picking one of the rates and applying the usual rule.'],
    ['c6', 'How is MIRR found?', 'Compound all inflows to the last year at the cost of capital, then find the rate linking that total to the outlay.', 'Terminal value ₹ 1,21,000 after 2 years on ₹ 1,00,000 gives 10%.', 'Discounting the inflows at the IRR.'],
    ['c7', 'Ranking under rationing with divisible projects?', 'By NPV per rupee invested (or PI), taking a part of the last project if needed.', 'NPV ₹ 24,000 on ₹ 60,000 ranks above ₹ 30,000 on ₹ 1,00,000.', 'Ranking by total NPV.'],
    ['c7', 'Ranking under rationing with indivisible projects?', 'Test the combinations that fit the budget and take the one with the highest total NPV.', 'Two small projects may together beat one large one.', 'Taking the highest PI first and leaving funds idle.'],
    ['c8', 'What is the equivalent annualised criterion?', 'NPV ÷ annuity factor for the project’s own life. Choose the higher yearly benefit (or lower yearly cost).', 'NPV ₹ 6 lakh over 4 years at 10% (factor 3.169) is about ₹ 1.89 lakh a year.', 'Comparing raw NPVs of 3-year and 6-year projects.'],
  ],
  questions: [
    calc({
      c: 'c4', d: 'easy',
      vars: { cost: range(400000, 1500000, 50000), flow: range(100000, 400000, 20000) },
      when: (v) => v.cost / v.flow > 2 && v.cost / v.flow < 7,
      ask: (v) => `A project costs ${inr(v.cost)} and returns a cash flow after tax of ${inr(v.flow)} every year for 8 years. Find the payback period.`,
      unit: 'years',
      dp: 2,
      answer: (v) => v.cost / v.flow,
      check: (v) => {
        const full = Math.floor(v.cost / v.flow);
        return full + (v.cost - full * v.flow) / v.flow;
      },
      wrong: [
        [(v) => (v.flow / v.cost) * 100, 'Payback reciprocal given', 'Flow ÷ cost is a rate of return in percent, not a number of years.'],
        [(v) => Math.floor(v.cost / v.flow), 'Part of a year dropped', 'The outlay is not yet recovered at the end of that year.'],
        [(v) => Math.ceil(v.cost / v.flow), 'Rounded up to a full year', 'Cash comes in through the year, so take the fraction.'],
        [(v) => v.cost / (v.flow + v.cost / 8), 'Depreciation added again', 'The cash flow after tax already includes depreciation.'],
      ],
      hint: 'How many yearly inflows make up the outlay?',
      work: (v) => [['Formula', 'Outlay ÷ yearly cash flow'], ['Figures', `${inr(v.cost)} ÷ ${inr(v.flow)}`]],
      why: 'With equal inflows, payback is the outlay divided by the yearly cash flow.',
      note: YEARS,
    }),
    calc({
      c: 'c5', d: 'easy',
      vars: { cost: range(500000, 1200000, 50000), flow: range(150000, 420000, 10000) },
      when: (v) => v.flow * 3.791 > v.cost * 1.05 && v.flow * 3.791 < v.cost * 1.8,
      ask: (v) => `A project costs ${inr(v.cost)} now and brings ${inr(v.flow)} after tax at the end of each of the next 5 years. The 5-year annuity factor at 10% is 3.791. Find the NPV.`,
      unit: 'rupees',
      answer: (v) => v.flow * 3.791 - v.cost,
      check: (v) => (v.flow * 3791 - v.cost * 1000) / 1000,
      wrong: [
        [(v) => v.flow * 5 - v.cost, 'Inflows not discounted', 'A rupee received in year 5 is worth less than a rupee today.'],
        [(v) => v.flow * 3.791, 'Outlay not deducted', 'That is the present value of inflows, not the net figure.'],
        [(v) => v.flow * 0.621 * 5 - v.cost, 'Year 5 factor used for every year', 'Each year has its own factor; their total is the annuity factor.'],
      ],
      hint: 'Present value of the inflows, then take off the outlay.',
      work: (v) => [['PV of inflows', `${inr(v.flow)} × 3.791 = ${inr(v.flow * 3.791)}`], ['NPV', `${inr(v.flow * 3.791)} − ${inr(v.cost)}`]],
      why: 'NPV is the present value of the inflows less the outlay. It is positive, so the project adds value.',
      note: RS,
    }),
    mcq({
      c: 'c2', d: 'easy',
      ask: 'Meghna Foods paid ₹ 80,000 last month for a market survey on a new snack. It is now deciding whether to launch. The survey fee is',
      right: 'left out, being already spent',
      wrong: [
        ['added to the initial outlay', 'Every project cost counted', 'The money is gone whether the snack is launched or not.'],
        ['spread over the project life', 'Treated like an asset', 'It does not change any future cash flow.'],
        ['deducted as an opportunity cost', 'Two ideas confused', 'An opportunity cost is a benefit still to be given up.'],
      ],
      hint: 'Would the fee change if the answer were no?',
      work: [['Test', 'Cash flows count only if the decision changes them'], ['Result', 'A sunk cost']],
      why: 'Sunk costs are irrelevant to the decision.',
    }),
    tf({
      c: 'c2', d: 'easy',
      ask: 'When cash flows are discounted at the weighted average cost of capital, interest on the project loan should also be deducted as a cash outflow.',
      right: false,
      reason: 'The discount rate already includes the cost of debt, so deducting interest counts that cost twice.',
      slip: ['Every cash payment thought to be relevant', 'Interest is paid, but it is a financing flow that the discount rate already covers.'],
      hint: 'What does the discount rate already charge for?',
      work: [['WACC', 'Includes cost of debt and equity'], ['Cash flows', 'Exclude interest and dividends']],
      why: 'This is the principle of excluding financing costs.',
    }),
    mcq({
      c: 'c1', d: 'easy',
      ask: 'A firm owns one vacant plot. It can build either a cold store or a packing unit on it. This is a',
      right: 'mutually exclusive decision',
      wrong: [
        ['contingent decision', 'One needing the other confused with one ruling it out', 'Neither building needs the other.'],
        ['accept or reject decision', 'Treated as independent projects', 'Independent projects do not compete; these two do.'],
        ['capital rationing decision', 'Space read as a limit on funds', 'Rationing is a shortage of money across projects.'],
      ],
      hint: 'Can the firm do both?',
      work: [['Only one fits', 'Choosing one rejects the other']],
      why: 'Proposals that are alternatives to each other are mutually exclusive.',
    }),
    calc({
      c: 'c3', d: 'medium',
      vars: { cost: range(800000, 2400000, 200000), salv: range(0, 200000, 50000), life: [4, 5], pbdt: range(300000, 900000, 50000), tax: [25, 30] },
      when: (v) => v.pbdt > (v.cost - v.salv) / v.life + 50000,
      ask: (v) => `A machine costs ${inr(v.cost)}, lasts ${v.life} years and has a salvage value of ${inr(v.salv)}. It adds ${inr(v.pbdt)} a year to profit before depreciation and tax. Depreciation is on the straight line method and tax is ${v.tax}%. Find the yearly cash flow after tax, leaving out the salvage.`,
      unit: 'rupees',
      answer: (v) => (v.pbdt - (v.cost - v.salv) / v.life) * (1 - v.tax / 100) + (v.cost - v.salv) / v.life,
      check: (v) => v.pbdt * (1 - v.tax / 100) + ((v.cost - v.salv) / v.life) * (v.tax / 100),
      wrong: [
        [(v) => (v.pbdt - (v.cost - v.salv) / v.life) * (1 - v.tax / 100), 'Depreciation not added back', 'Depreciation is not paid in cash.'],
        [(v) => v.pbdt * (1 - v.tax / 100), 'Tax saved on depreciation missed', 'Depreciation lowers the tax bill even though it is not cash.'],
        [(v) => (v.pbdt - v.cost / v.life) * (1 - v.tax / 100) + v.cost / v.life, 'Salvage value ignored in depreciation', 'Depreciate only cost less salvage.'],
        [(v) => v.pbdt, 'Tax left out', 'Project cash flows are after tax.'],
      ],
      hint: 'Deduct depreciation to find the tax, then add it back.',
      work: (v) => {
        const d = (v.cost - v.salv) / v.life;
        return [
          ['Depreciation', `(${inr(v.cost)} − ${inr(v.salv)}) ÷ ${v.life} = ${inr(d)}`],
          ['Profit after tax', `(${inr(v.pbdt)} − ${inr(d)}) × ${100 - v.tax}%`],
          ['Cash flow', 'Add back depreciation'],
        ];
      },
      why: 'Cash flow after tax is profit after tax plus depreciation.',
      note: RS,
    }),
    calc({
      c: 'c3', d: 'medium',
      vars: { wdv: range(200000, 600000, 25000), sale: range(50000, 700000, 25000), wc: range(50000, 250000, 25000), tax: [25, 30] },
      when: (v) => Math.abs(v.wdv - v.sale) >= 50000,
      ask: (v) => `At the end of a project the only machine in its tax block is sold for ${inr(v.sale)}. The written down value at the start of that year is ${inr(v.wdv)}. Working capital of ${inr(v.wc)} is released. Capital gains and losses are taxed or relieved at ${v.tax}%. Find the terminal cash flow, leaving out operating profit.`,
      unit: 'rupees',
      answer: (v) => v.sale + ((v.wdv - v.sale) * v.tax) / 100 + v.wc,
      check: (v) => v.sale * (1 - v.tax / 100) + (v.wdv * v.tax) / 100 + v.wc,
      wrong: [
        [(v) => v.sale + v.wc, 'Tax on the gain or loss left out', 'The difference between written down value and sale value changes the tax bill.'],
        [(v) => v.sale - ((v.wdv - v.sale) * v.tax) / 100 + v.wc, 'Tax effect taken the wrong way', 'A loss saves tax and adds cash; a gain costs tax.'],
        [(v) => v.sale + ((v.wdv - v.sale) * v.tax) / 100, 'Working capital release missed', 'Working capital tied up comes back at the end.'],
        [(v) => (v.sale + v.wc) * (1 - v.tax / 100), 'Whole receipt taxed', 'Only the gain is taxed, and working capital is not taxed at all.'],
      ],
      hint: 'Sale value, then the tax effect of (WDV − sale value), then working capital.',
      work: (v) => [
        [v.wdv > v.sale ? 'Short-term capital loss' : 'Short-term capital gain', inr(Math.abs(v.wdv - v.sale))],
        [v.wdv > v.sale ? 'Tax saved' : 'Tax payable', inr((Math.abs(v.wdv - v.sale) * v.tax) / 100)],
        ['Terminal cash flow', `${inr(v.sale)} ${v.wdv > v.sale ? '+' : '−'} tax effect + ${inr(v.wc)}`],
      ],
      why: 'The block ceases, so no depreciation is charged in the year and the gap becomes a capital loss or gain.',
      note: RS,
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { cost: range(500000, 2000000, 100000), salv: range(50000, 200000, 50000), profit: range(80000, 300000, 10000) },
      ask: (v) => `A project needs a machine costing ${inr(v.cost)} with a salvage value of ${inr(v.salv)}. Average yearly profit after tax and depreciation is ${inr(v.profit)}. Find the accounting rate of return on average investment.`,
      unit: 'percent',
      answer: (v) => (v.profit / ((v.cost - v.salv) / 2 + v.salv)) * 100,
      check: (v) => (200 * v.profit) / (v.cost + v.salv),
      wrong: [
        [(v) => (v.profit / v.cost) * 100, 'Initial investment used', 'The question asks for the return on average investment.'],
        [(v) => (v.profit / ((v.cost - v.salv) / 2)) * 100, 'Salvage not added back', 'Salvage stays locked in the asset for the whole life.'],
        [(v) => (v.profit / (v.cost - v.salv)) * 100, 'Depreciable amount used', 'That is cost less salvage, not the average amount invested.'],
      ],
      hint: 'Average investment = half of (cost − salvage) + salvage.',
      work: (v) => [['Average investment', inr((v.cost - v.salv) / 2 + v.salv)], ['ARR', `${inr(v.profit)} ÷ average investment × 100`]],
      why: 'ARR divides average accounting profit by the investment.',
      note: 'Percentage to two decimal places. No additional working capital.',
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { cost: range(200000, 290000, 5000), flow: [100000, 110000, 120000] },
      when: (v) => v.cost > v.flow * 1.736 && v.cost < v.flow * 2.487,
      ask: (v) => `A project costs ${inr(v.cost)} and returns ${inr(v.flow)} a year for 4 years. Discount factors at 10% for years 1 to 4 are 0.909, 0.826, 0.751 and 0.683. Find the discounted payback period.`,
      unit: 'years',
      dp: 2,
      answer: (v) => 2 + (v.cost - v.flow * (0.909 + 0.826)) / (v.flow * 0.751),
      check: (v) => 3 - (v.flow * (0.909 + 0.826 + 0.751) - v.cost) / (v.flow * 0.751),
      wrong: [
        [(v) => v.cost / v.flow, 'Simple payback given', 'The inflows must be discounted first.'],
        [() => 3, 'Rounded up to a full year', 'Take only the fraction of year 3 that is needed.'],
        [(v) => 2 + (v.cost - v.flow * 1.735) / v.flow, 'Balance divided by the undiscounted inflow', 'Year 3 brings in only its present value.'],
      ],
      hint: 'Add present values year by year until the outlay is covered.',
      work: (v) => [
        ['Present values', `Year 1 ${inr(v.flow * 0.909)}, year 2 ${inr(v.flow * 0.826)}, year 3 ${inr(v.flow * 0.751)}`],
        ['Still to recover after 2 years', inr(v.cost - v.flow * 1.735)],
        ['Payback', '2 years + balance ÷ year 3 present value'],
      ],
      why: 'Discounted payback counts present values, so it is longer than simple payback.',
      note: YEARS,
    }),
    calc({
      c: 'c5', d: 'medium',
      vars: { cost: range(400000, 1000000, 50000), wc: range(50000, 150000, 25000), flow: range(150000, 420000, 10000) },
      when: (v) => (v.flow * 2.487 + v.wc * 0.751) / (v.cost + v.wc) > 1.02 && (v.flow * 2.487) / (v.cost + v.wc) < 1.7,
      ask: (v) => `A 3-year project needs equipment of ${inr(v.cost)} (no salvage) and working capital of ${inr(v.wc)}, both now. Working capital is released at the end of year 3. Cash flow after tax is ${inr(v.flow)} a year. At 10% the 3-year annuity factor is 2.487 and the year 3 factor is 0.751. Find the profitability index.`,
      unit: 'plain',
      answer: (v) => (v.flow * 2.487 + v.wc * 0.751) / (v.cost + v.wc),
      check: (v) => 1 + (v.flow * 2.487 + v.wc * 0.751 - v.cost - v.wc) / (v.cost + v.wc),
      wrong: [
        [(v) => (v.flow * 2.487) / (v.cost + v.wc), 'Working capital release missed', 'The money comes back in year 3.'],
        [(v) => (v.flow * 2.487 + v.wc * 0.751 - v.cost - v.wc) / (v.cost + v.wc), 'NPV divided by outlay', 'PI puts the whole present value of inflows on top.'],
        [(v) => (v.flow * 3 + v.wc) / (v.cost + v.wc), 'No discounting', 'PI uses present values.'],
        [(v) => (v.flow * 2.487 + v.wc) / (v.cost + v.wc), 'Release not discounted', 'It arrives after three years.'],
      ],
      hint: 'PI = present value of all inflows ÷ present value of all outflows.',
      work: (v) => [['PV of inflows', `${inr(v.flow)} × 2.487 + ${inr(v.wc)} × 0.751`], ['PV of outflows', inr(v.cost + v.wc)]],
      why: 'A PI above 1 means a positive NPV.',
      note: 'PI to two decimal places.',
    }),
    calc({
      c: 'c6', d: 'medium',
      vars: { low: [10, 12, 14], gap: [2, 4, 5], up: range(6000, 36000, 3000), down: range(3000, 24000, 3000) },
      ask: (v) => `A project has an NPV of ${inr(v.up)} at ${v.low}% and of −${inr(v.down)} at ${v.low + v.gap}%. Estimate its internal rate of return by interpolation.`,
      unit: 'percent',
      answer: (v) => v.low + (v.up / (v.up + v.down)) * v.gap,
      check: (v) => v.low + v.gap - (v.down / (v.up + v.down)) * v.gap,
      wrong: [
        [(v) => v.low + (v.down / (v.up + v.down)) * v.gap, 'Wrong NPV on top', 'The NPV at the lower rate goes in the numerator.'],
        [(v) => v.low + v.gap / 2, 'Midpoint taken', 'The rate lies nearer to the one whose NPV is closer to nil.'],
        [(v) => v.low + v.up / (v.up + v.down), 'Gap between the rates left out', 'The fraction must be multiplied by the difference in rates.'],
      ],
      hint: 'IRR lies between the two rates.',
      work: (v) => [
        ['Total swing in NPV', inr(v.up + v.down)],
        ['Share to move from the lower rate', `${inr(v.up)} ÷ ${inr(v.up + v.down)}`],
        ['IRR', `${v.low}% + share × ${v.gap}`],
      ],
      why: 'Interpolation assumes a straight line between the two NPVs.',
      note: 'Percentage to two decimal places.',
    }),
    calc({
      c: 'c8', d: 'medium',
      vars: { cost: range(600000, 1800000, 100000), run: range(100000, 300000, 20000) },
      ask: (v) => `A generator costs ${inr(v.cost)} now and ${inr(v.run)} a year after tax to run for 4 years. It has no salvage value. The 4-year annuity factor at 12% is 3.037. Find its equivalent annual cost.`,
      unit: 'rupees',
      answer: (v) => (v.cost + v.run * 3.037) / 3.037,
      check: (v) => v.run + v.cost / 3.037,
      wrong: [
        [(v) => v.run + v.cost / 4, 'Capital cost simply divided by the life', 'That ignores the return the money could earn.'],
        [(v) => v.cost + v.run * 3.037, 'Present value of costs given', 'That is the total; spread it over the years with the annuity factor.'],
        [(v) => (v.cost + v.run * 4) / 4, 'Plain average of all costs', 'Costs at different times cannot be added without discounting.'],
        [(v) => v.cost / 3.037, 'Running cost left out', 'Both cost streams belong in the yearly figure.'],
      ],
      hint: 'Present value of all costs ÷ annuity factor.',
      work: (v) => [['PV of costs', `${inr(v.cost)} + ${inr(v.run)} × 3.037 = ${inr(v.cost + v.run * 3.037)}`], ['Yearly equivalent', '÷ 3.037']],
      why: 'The equivalent annual cost lets machines with different lives be compared year for year.',
      note: RS,
    }),
    calc({
      c: 'c7', d: 'complex',
      vars: { n1: range(30000, 45000, 1000), n2: range(16000, 26000, 1000), n3: range(8000, 15000, 1000), budget: [110000, 120000, 130000] },
      when: (v) => v.n1 / 100000 > v.n3 / 40000 + 0.01 && v.n2 / 50000 > v.n1 / 100000 + 0.01,
      ask: (v) => `Funds are limited to ${inr(v.budget)}. Three independent, divisible projects are open: P needs ₹ 1,00,000 (NPV ${inr(v.n1)}), Q needs ₹ 50,000 (NPV ${inr(v.n2)}) and R needs ₹ 40,000 (NPV ${inr(v.n3)}). Find the highest total NPV.`,
      unit: 'rupees',
      answer: (v) => v.n2 + (v.n1 * Math.min(v.budget - 50000, 100000)) / 100000 + (v.n3 * Math.max(0, v.budget - 150000)) / 40000,
      check: (v) => {
        const items = [[100000, v.n1], [50000, v.n2], [40000, v.n3]];
        const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
        return Math.max(
          ...orders.map((o) => {
            let left = v.budget;
            let total = 0;
            for (const i of o) {
              const [cost, npv] = items[i] as [number, number];
              const share = Math.min(1, left / cost);
              total += share * npv;
              left -= share * cost;
            }
            return total;
          }),
        );
      },
      wrong: [
        [(v) => v.n1 + (v.n2 * (v.budget - 100000)) / 50000, 'Ranked by total NPV', 'P has the largest NPV but not the most NPV for each rupee.'],
        [(v) => v.n2 + v.n3, 'P skipped because it does not fit whole', 'The projects are divisible, so part of P can be taken with the money left over.'],
        [(v) => v.n1 + v.n2 + v.n3, 'Budget ignored', 'The three together need ₹ 1,90,000.'],
        [(v) => v.n2 + v.n1, 'Whole of P taken', 'Only the money left after Q can go into P.'],
      ],
      hint: 'Find NPV for each rupee invested, then fill the budget in that order.',
      work: (v) => [
        ['NPV per rupee', `P ${(v.n1 / 100000).toFixed(2)}, Q ${(v.n2 / 50000).toFixed(2)}, R ${(v.n3 / 40000).toFixed(2)}`],
        ['Order', 'Q first, then P, then R'],
        ['Money left for P', inr(v.budget - 50000)],
      ],
      why: 'With divisible projects, the budget goes first where each rupee earns the most NPV.',
      note: RS,
    }),
    calc({
      c: 'c6', d: 'complex',
      vars: { cost: range(150000, 225000, 25000), a: range(80000, 140000, 10000), b: range(100000, 200000, 10000), k: [8, 10, 12] },
      when: (v) => (v.a * (1 + v.k / 100) + v.b) / v.cost > 1.2 && (v.a * (1 + v.k / 100) + v.b) / v.cost < 1.7,
      ask: (v) => `A project costs ${inr(v.cost)} and returns ${inr(v.a)} at the end of year 1 and ${inr(v.b)} at the end of year 2. The cost of capital is ${v.k}%. Find the modified internal rate of return.`,
      unit: 'percent',
      answer: (v) => (Math.sqrt((v.a * (1 + v.k / 100) + v.b) / v.cost) - 1) * 100,
      check: (v) => (Math.exp(Math.log((v.a * (100 + v.k) + v.b * 100) / (v.cost * 100)) / 2) - 1) * 100,
      wrong: [
        [(v) => (Math.sqrt((v.a + v.b) / v.cost) - 1) * 100, 'Inflows not compounded', 'The year 1 inflow earns for one more year.'],
        [(v) => (((v.a * (1 + v.k / 100) + v.b) / v.cost - 1) / 2) * 100, 'Total return halved', 'A yearly rate compounds, so take the square root.'],
        [(v) => ((v.a * (1 + v.k / 100) + v.b) / v.cost - 1) * 100, 'Return for two years given', 'MIRR is a rate for one year.'],
      ],
      hint: 'Carry year 1 forward to year 2 first.',
      work: (v) => [
        ['Terminal value', `${inr(v.a)} × ${1 + v.k / 100} + ${inr(v.b)} = ${inr(v.a * (1 + v.k / 100) + v.b)}`],
        ['Growth over 2 years', `Terminal value ÷ ${inr(v.cost)}`],
        ['MIRR', 'Square root of the growth, less 1'],
      ],
      why: 'MIRR replaces the assumption of reinvestment at IRR with reinvestment at the cost of capital.',
      note: 'Percentage to two decimal places.',
    }),
    caseSet({
      c: 'c2', d: 'medium',
      facts: 'Sagar Dairy plans a paneer line. The machine costs ₹ 30,00,000 and installation ₹ 2,00,000. Working capital of ₹ 4,00,000 is needed at the start and returns at the end of year 5. A consultant’s fee of ₹ 1,50,000 has already been paid. The line will use a shed that would otherwise earn rent of ₹ 1,80,000 a year. It earns ₹ 9,00,000 a year before depreciation, tax and that lost rent. Head office will charge it ₹ 90,000 of existing overheads. A loan will cost ₹ 3,00,000 interest a year. Depreciation is straight line over 5 years with no salvage. Tax is 30%.',
      parts: [
        {
          ask: 'The initial cash outflow is',
          right: '₹ 36,00,000',
          wrong: [
            ['₹ 37,50,000', 'Consultant’s fee included', 'The fee is sunk.'],
            ['₹ 32,00,000', 'Working capital left out', 'Working capital is cash tied up at the start.'],
            ['₹ 34,00,000', 'Installation left out', 'Installation is part of the cost of the asset.'],
          ],
          why: '30,00,000 + 2,00,000 + 4,00,000.',
        },
        {
          ask: 'The yearly operating cash flow after tax is',
          right: '₹ 6,96,000',
          wrong: [
            ['₹ 8,22,000', 'Lost rent ignored', 'Rent given up is an opportunity cost.'],
            ['₹ 6,33,000', 'Shared overhead deducted', 'The overhead exists with or without the line.'],
            ['₹ 4,86,000', 'Interest deducted', 'Financing costs sit in the discount rate.'],
          ],
          why: '9,00,000 − 1,80,000 − 6,40,000 = 80,000; less tax 24,000 = 56,000; add back 6,40,000.',
          c: 'c3',
        },
        {
          ask: 'At the end of year 5, the working capital is',
          right: 'an untaxed inflow of ₹ 4,00,000',
          wrong: [
            ['an inflow of ₹ 2,80,000 after tax', 'Release taxed as income', 'Getting your own money back is not profit.'],
            ['ignored, as it was never depreciated', 'Release linked to depreciation', 'It is never depreciated, yet it does come back.'],
            ['a second outflow of ₹ 4,00,000', 'Direction reversed', 'Release frees cash.'],
          ],
          why: 'Unless told otherwise, working capital is recovered in full.',
        },
      ],
      hint: 'Ask of each item: does the decision change this cash?',
      work: [['Depreciation', '32,00,000 ÷ 5 = 6,40,000'], ['Outlay', '36,00,000'], ['Yearly flow', '6,96,000']],
      why: 'Relevant cash flows are incremental, after tax and free of financing costs.',
    }),
    caseSet({
      c: 'c6', d: 'complex',
      facts: 'Deccan Tools must pick one of two one-year projects. S costs ₹ 4,00,000 now and returns ₹ 5,60,000 after a year. L costs ₹ 12,00,000 now and returns ₹ 15,60,000 after a year. Money is freely available at 10%, and the one-year discount factor is 0.909.',
      parts: [
        {
          ask: 'Which project should be chosen?',
          right: 'L, as its NPV is higher',
          wrong: [
            ['S, as its IRR is higher', 'Rate preferred to rupees', 'S earns 40% but on far less money.'],
            ['S, as its PI is higher', 'Relative measure used for exclusive projects', 'PI ignores size.'],
            ['Both, as both have positive NPV', 'Exclusivity ignored', 'Only one can be taken.'],
          ],
          why: 'NPV of L is ₹ 2,18,040 against ₹ 1,09,040 for S.',
          c: 'c5',
        },
        {
          ask: 'The IRR on the extra investment in L over S is',
          right: '25%',
          wrong: [
            ['10%', 'Difference of the two IRRs taken', '40% − 30% is not a return on any sum.'],
            ['30%', 'IRR of L alone', 'Look only at the extra money and extra return.'],
            ['35%', 'Average of the two IRRs', 'Averaging rates on different sums is meaningless.'],
          ],
          why: 'Extra ₹ 8,00,000 returns ₹ 10,00,000, which is 25% and above 10%.',
        },
        {
          ask: 'The profitability index of S is about',
          right: '1.27',
          wrong: [
            ['0.27', 'NPV ÷ outlay', 'PI uses the full present value of inflows.'],
            ['1.40', 'Inflow not discounted', '5,60,000 ÷ 4,00,000 ignores time.'],
            ['1.18', 'Project L worked instead', 'That is the PI of L.'],
          ],
          why: '5,09,040 ÷ 4,00,000 = 1.27.',
          c: 'c5',
        },
      ],
      hint: 'Work NPV for each, then look at the difference between them.',
      work: [['S', '5,60,000 × 0.909 − 4,00,000 = 1,09,040'], ['L', '15,60,000 × 0.909 − 12,00,000 = 2,18,040']],
      why: 'When NPV and IRR disagree on exclusive projects, follow NPV.',
    }),
    long({
      c: 'c5', d: 'complex',
      ask: 'Narmada Plastics can buy a moulding machine for ₹ 20,00,000 with a life of 4 years and salvage of ₹ 2,00,000. Working capital of ₹ 3,00,000 is needed now and is released at the end. Profit before depreciation and tax rises by ₹ 8,00,000 a year. Depreciation is straight line, tax is 25% on profits, and there is no gain or loss on the sale. Discount factors at 10% are 0.909, 0.826, 0.751 and 0.683. Find the NPV and PI and advise.',
      steps: [
        ['Initial outflow ₹ 23,00,000, including working capital', 1],
        ['Depreciation (20,00,000 − 2,00,000) ÷ 4 = ₹ 4,50,000', 1],
        ['Yearly cash flow after tax = 3,50,000 × 75% + 4,50,000 = ₹ 7,12,500', 2],
        ['Terminal inflow of ₹ 5,00,000 (salvage and working capital)', 1],
        ['PV of inflows = 7,12,500 × 3.169 + 5,00,000 × 0.683 = ₹ 25,99,413', 1],
        ['NPV = ₹ 2,99,413 and PI = 1.13', 1],
        ['Accept, because NPV is positive and PI is above 1', 1],
      ],
      hint: 'Time 0, years 1 to 4, then the extra flows of year 4.',
      work: [['Annuity factor', '0.909 + 0.826 + 0.751 + 0.683 = 3.169'], ['Result', '22,57,913 + 3,41,500 − 23,00,000 = 2,99,413']],
      why: 'A full answer shows the outlay, the yearly flow, the terminal flow and a decision.',
      note: 'Cash flows arise at year ends. Round rupees to whole figures.',
    }),
    long({
      c: 'c6', d: 'medium',
      ask: 'Explain why NPV and IRR can rank two mutually exclusive projects differently, and say which ranking should be followed and why.',
      steps: [
        ['Difference in size: IRR is a percentage and ignores the amount of money earned', 1],
        ['Difference in timing of inflows: early-flow projects are favoured by IRR', 1],
        ['Difference in lives of the projects', 1],
        ['NPV assumes reinvestment at the cost of capital; IRR assumes reinvestment at the IRR', 1],
        ['Follow NPV, as it shows the addition to shareholders’ wealth on a realistic assumption', 1],
        ['Remedies: equivalent annual value for unequal lives, MIRR for the reinvestment problem', 1],
      ],
      hint: 'Think of size, timing and life.',
      work: [['Plan', 'Name the three causes, then the assumption, then the choice.']],
      why: 'The conflict comes from what each method measures and assumes.',
    }),
    calc({
      c: 'c3', d: 'complex',
      vars: { cost: range(600000, 1400000, 100000), old: [120000, 160000, 240000, 280000], save: range(180000, 480000, 20000), tax: [25, 30] },
      when: (v) => {
        const net = v.cost - v.old;
        const npv = (v.save * (1 - v.tax / 100) + ((net / 4) * v.tax) / 100) * 3.169 - net;
        return npv > 10000 && npv < net * 0.7;
      },
      ask: (v) => `An old machine can be sold today for ${inr(v.old)}, which is also its value for tax. Kept, it would last 4 more years. A new machine costs ${inr(v.cost)}, lasts 4 years and cuts cash running costs by ${inr(v.save)} a year. Neither has any scrap value at the end. Depreciation is straight line and tax is ${v.tax}%. The 4-year annuity factor at 10% is 3.169. Find the NPV of replacing the old machine.`,
      unit: 'rupees',
      answer: (v) => (v.save * (1 - v.tax / 100) + (((v.cost - v.old) / 4) * v.tax) / 100) * 3.169 - (v.cost - v.old),
      check: (v) => {
        const extraDep = v.cost / 4 - v.old / 4;
        const profitAfterTax = ((v.save - extraDep) * (100 - v.tax)) / 100;
        return (profitAfterTax + extraDep) * 3.169 - v.cost + v.old;
      },
      wrong: [
        [(v) => (v.save * (1 - v.tax / 100) + ((v.cost / 4) * v.tax) / 100) * 3.169 - (v.cost - v.old), 'Full depreciation of the new machine used', 'Only the extra depreciation counts: the old machine would have been depreciated too.'],
        [(v) => (v.save * (1 - v.tax / 100) + (((v.cost - v.old) / 4) * v.tax) / 100) * 3.169 - v.cost, 'Sale of the old machine left out', 'Its sale value lowers the money needed today.'],
        [(v) => v.save * (1 - v.tax / 100) * 3.169 - (v.cost - v.old), 'Tax saved on depreciation missed', 'Extra depreciation lowers the tax bill each year.'],
        [(v) => v.save * 3.169 - (v.cost - v.old), 'Tax left out', 'The saving in cost raises taxable profit.'],
      ],
      hint: ['Work only with differences between the new and the old machine.', 'Net outlay, extra depreciation, extra cash flow after tax.'],
      work: (v) => {
        const net = v.cost - v.old;
        const flow = v.save * (1 - v.tax / 100) + ((net / 4) * v.tax) / 100;
        return [
          ['Net outlay', `${inr(v.cost)} − ${inr(v.old)} = ${inr(net)}`],
          ['Extra depreciation', `${inr(net)} ÷ 4 = ${inr(net / 4)}`],
          ['Extra cash flow after tax', `(${inr(v.save)} − ${inr(net / 4)}) × ${100 - v.tax}% + ${inr(net / 4)} = ${inr(flow)}`],
          ['NPV', `${inr(flow)} × 3.169 − ${inr(net)}`],
        ];
      },
      why: 'A replacement is judged on the extra outlay and the extra cash flows only. Here the NPV is positive, so replace.',
      note: ['The sale gives no gain or loss for tax.', RS],
    }),
  ],
  glossary: [
    ['Capital budgeting', 'Choosing long-term investments by comparing their costs and returns.'],
    ['Incremental cash flow', 'The change in cash caused by taking up the project.'],
    ['Sunk cost', 'Money already spent that the decision cannot change.'],
    ['Opportunity cost', 'The benefit given up by choosing one use of a resource.'],
    ['Tax shield', 'The tax saved because depreciation or another charge lowers taxable profit.'],
    ['Net present value', 'Present value of inflows less present value of outflows.'],
    ['Internal rate of return', 'The discount rate that makes NPV nil.'],
    ['Profitability index', 'Present value of inflows divided by present value of outflows.'],
    ['Capital rationing', 'A limit on funds that stops some worthwhile projects being taken up.'],
  ],
});
