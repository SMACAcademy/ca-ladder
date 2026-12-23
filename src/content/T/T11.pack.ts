import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

const WHOLE = 'Answer in whole rupees.';
const OPTED = 'Income-tax Act, 2025, tax year 2026-27. The assessee has opted out of the default tax regime.';

export const { pack, templates } = defineGuide('T11', {
  summary: 'Which deductions come off gross total income, who may claim them under each tax regime, and how every limit is worked.',
  under: 'Income-tax Act, 2025, tax year 2026-27. The assessee has opted out of the default tax regime unless the question says otherwise.',
  concepts: [
    { id: 'c1', title: 'Ground rules for every deduction', oneLiner: 'Deductions cannot exceed gross total income, cannot use income taxed at special rates, and in the default regime only three survive.', links: ['c2', 'c6'] },
    { id: 'c2', title: 'Savings, pension and Agniveer contributions', oneLiner: 'Section 123 gives up to ₹ 1,50,000 for listed savings; sections 124 and 125 cover pension scheme and Agniveer Corpus Fund money.', links: ['c1', 'c3'] },
    { id: 'c3', title: 'Health, illness and disability', oneLiner: 'Sections 126, 127, 128 and 154: health cover, a disabled dependant, specified illnesses and the assessee’s own disability.', links: ['c2'] },
    { id: 'c4', title: 'Loan interest and rent', oneLiner: 'Sections 129 to 132 allow interest on education, house and electric vehicle loans; section 134 allows rent where no HRA is received.', links: ['c1', 'c7'] },
    { id: 'c5', title: 'Donations and political contributions', oneLiner: 'Section 133 allows 100% or 50%, some within 10% of adjusted gross total income; sections 135 to 137 cover research and political gifts.', links: ['c1'] },
    { id: 'c6', title: 'Deductions tied to income or employment', oneLiner: 'SEZ profits (144), new employees (146), writers’ royalty (151) and patent royalty (152).', links: ['c1'] },
    { id: 'c7', title: 'Interest on deposits', oneLiner: 'Up to ₹ 10,000 of savings account interest, or ₹ 50,000 of any deposit interest for a senior citizen.', links: ['c4'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'Think of a shop bill. First the total is added up. Then the **discount coupons** come off. Gross total income is that total: the five heads, after clubbing and set-off of losses. The coupons are the **deductions of Chapter VIII**. What is left is total income, on which tax is found.\n\nAn **exempt** income never enters the total. A deducted amount enters first and comes off later.\n\nEach coupon has its own conditions. And in the **default tax regime** (section 202(1)) almost all coupons are refused. Only the employer’s pension contribution (section 124(1)/(2)), the Government’s Agniveer contribution (section 125(2)) and new employee cost (section 146) survive.',
    },
    {
      type: 'table',
      table: {
        caption: 'Limits to copy into revision notes',
        head: ['Section', 'For', 'Limit'],
        rows: [
          ['123', 'Listed savings and payments (individual, HUF)', '₹ 1,50,000'],
          ['124(1)', 'Employer’s pension contribution', '14% of salary for Government or default regime; else 10%'],
          ['124(3), (4)', 'Own or minor child’s pension scheme', '₹ 50,000 together'],
          ['126', 'Health cover: family; parents', '₹ 25,000 each; ₹ 50,000 if a senior citizen'],
          ['127 / 154', 'Disabled dependant / own disability', '₹ 75,000; severe ₹ 1,25,000 (127: at most; 154: flat)'],
          ['128', 'Specified disease', '₹ 40,000; senior ₹ 1,00,000'],
          ['129', 'Education loan interest', 'No limit; 8 tax years'],
          ['130 / 131', 'House loan interest (old sanctions)', '₹ 50,000 / ₹ 1,50,000'],
          ['132', 'Electric vehicle loan interest', '₹ 1,50,000'],
          ['134', 'Rent, no HRA', '₹ 5,000 a month at most'],
          ['151 / 152', 'Writer’s royalty / patent royalty', '₹ 3,00,000 each'],
          ['153', 'Deposit interest', '₹ 10,000; senior ₹ 50,000'],
        ],
      },
    },
    {
      type: 'example',
      title: 'Three coupons on one bill',
      md: 'Farida, aged 35, has gross total income of ₹ 9,00,000, including ₹ 13,000 savings account interest. Farida opts out of the default regime. Farida puts ₹ 1,10,000 into the Public Provident Fund and ₹ 60,000 into National Savings Certificates, and pays ₹ 28,000 by cheque for own health insurance.\n\nSection 123 allows **₹ 1,50,000**, not ₹ 1,70,000. Section 126 allows **₹ 25,000**. Section 153 allows **₹ 10,000**. Total income = ₹ 9,00,000 − ₹ 1,85,000 = **₹ 7,15,000**.\n\nIn the default regime none of the three is allowed.',
    },
    {
      type: 'steps',
      title: 'Solving a deductions question',
      steps: [
        { title: 'Fix the regime', md: 'Write it in the first line. It decides which deductions exist at all.' },
        { title: 'Build gross total income', md: 'Set aside long-term gains, short-term gains under section 196 and lottery winnings. Deductions cannot touch them.' },
        { title: 'Check each payment', md: 'Who paid, for whom, how (cash or not) and in which tax year.' },
        { title: 'Apply each limit', md: 'Restrict item by item, then section by section.' },
        { title: 'Keep donations for last', md: 'The limit for section 133 needs all other deductions first.' },
        { title: 'Cap the total', md: 'It cannot exceed gross total income without the special-rate incomes.' },
      ],
    },
    {
      type: 'table',
      table: {
        caption: 'Section 133: four groups of donation',
        head: ['Group', 'Examples'],
        rows: [
          ['100%, no ceiling', 'National Defence Fund, PM National Relief Fund, PM CARES, National Children’s Fund, Chief Minister’s Relief Fund'],
          ['100%, within ceiling', 'Government or approved body for family planning; a company’s gift to the Indian Olympic Association'],
          ['50%, no ceiling', 'PM Drought Relief Fund'],
          ['50%, within ceiling', 'Approved charitable institution; Government or local authority for other charity; notified places of worship (repair)'],
        ],
      },
    },
    {
      type: 'text',
      md: 'Four deductions look at **income or jobs**, not at payments. All four need a return filed in time.\n\n**SEZ unit (144)**: eligible profit = profit of the unit × export turnover ÷ total turnover of the unit. Allow 100% for the first 5 tax years, 50% for the next 5, and up to 50% moved to a reinvestment reserve for the last 5. Export money must reach India in foreign exchange within 6 months from the end of the tax year. Freight and insurance for delivery abroad leave both turnovers.\n\n**New jobs (146)**: 30% of additional employee cost for 3 tax years.\n\n**Writer (151) and patentee (152)**: up to ₹ 3,00,000 each, for a resident individual. A writer’s royalty that is not a lump sum counts only up to 15% of the value of books sold; expenses are then taken off.',
    },
    { type: 'why', md: 'A deduction is the law’s way of nudging people to save, insure, study and give. In the exam, marks are lost less on the limits than on the conditions: wrong regime, cash payment, wrong relative or a late return.' },
  ],
  cards: [
    ['c1', 'What is gross total income?', 'Total income worked under the Act before any Chapter VIII deduction, after clubbing and set-off of losses.', 'Heads add to ₹ 8 lakh and a brought forward loss of ₹ 1 lakh is set off: GTI is ₹ 7 lakh.', 'Taking deductions before setting off losses.'],
    ['c1', 'Which deductions survive in the default regime?', 'Section 124(1)/(2) employer’s pension contribution, section 125(2) and section 146.', 'A PPF deposit earns no deduction in the default regime.', 'Allowing section 123 or 126 under section 202(1).'],
    ['c1', 'Can deductions exceed gross total income or use special-rate income?', 'No. They stop at gross total income, leaving out income under sections 196, 197, 198 and lottery winnings.', 'GTI ₹ 3 lakh with ₹ 1 lakh lottery: deductions stop at ₹ 2 lakh.', 'Creating a loss or deducting from a lottery prize.'],
    ['c1', 'What happens to income-linked deductions if the return is late?', 'They are lost. The return must be filed by the due date under section 263(1) and must make the claim.', 'A writer who files late loses the section 151 deduction.', 'Thinking a belated return keeps them.'],
    ['c2', 'Which life insurance premium counts under section 123?', 'On self, spouse or any child, up to 20% of sum assured (policy to 31 March 2012), else 10%; 15% for a disabled or specified-ailment life insured from April 2013.', 'A 2022 policy of ₹ 2 lakh: at most ₹ 20,000.', 'Counting premium on the life of a parent.'],
    ['c2', 'What does section 123 refuse among similar payments?', 'Development fees or donations to a school, foreign tuition, fees for a third child, renovation of a house after completion.', 'Tuition of ₹ 40,000 counts; a ₹ 15,000 building fee does not.', 'Allowing all money paid to a school.'],
    ['c2', 'Limits on own contribution to the pension scheme?', 'Section 123: 10% of salary (employee) or 20% of GTI (others), inside ₹ 1,50,000. Section 124(3): a further ₹ 50,000 on a different rupee.', 'Salary ₹ 8 lakh: up to ₹ 80,000 fits section 123.', 'Claiming the same rupee under both.'],
    ['c2', 'When is a section 123 benefit taken back?', 'Insurance ended before 2 years’ premiums (single premium: within 2 years); ULIP before 5 years; house sold within 5 years from the end of the tax year of possession; eligible shares or debentures sold within 3 years.', 'Flat sold in year 3 after possession: earlier principal deductions are taxed.', 'Thinking a claim once allowed is safe.'],
    ['c2', 'What does section 125 allow for an Agniveer?', 'Own contribution (only if opted out) and the whole Government contribution (in either regime).', 'The Government’s share is salary, then deducted in full.', 'Treating both halves alike in the default regime.'],
    ['c3', 'Preventive health check-up under section 126?', 'At most ₹ 5,000 in all, inside the ₹ 25,000 or ₹ 50,000 limits. Cash is allowed for this item only.', '₹ 4,000 for self and ₹ 4,000 for parents: only ₹ 5,000 counts.', 'Giving ₹ 5,000 extra above the limit.'],
    ['c3', 'When does medical spending qualify under section 126?', 'For a senior citizen with no health insurance, within ₹ 50,000.', 'Bills of ₹ 30,000 for an uninsured father aged 70.', 'Allowing bills of an insured parent or a young child.'],
    ['c3', 'How do sections 127 and 154 differ?', '127 is for a resident individual or HUF looking after a disabled dependant; 154 is for a resident individual’s own disability and is a flat amount.', 'A blind employee claims 154. A person who supports a disabled brother claims 127.', 'Claiming both for the same disabled person.'],
    ['c3', 'Who is a dependant under section 127?', 'Individual: spouse, children, parents, brothers, sisters, mainly dependent. HUF: a dependent member.', 'A dependent grandfather does not qualify.', 'Including grandparents.'],
    ['c4', 'Conditions of sections 130, 131 and 132?', '130: loan sanctioned in 2016-17, up to ₹ 35 lakh, house up to ₹ 50 lakh. 131: April 2019 to March 2022, stamp value up to ₹ 45 lakh. 132: April 2019 to March 2023. For 130 and 131 the person owns no house on the sanction date.', 'A vehicle loan sanctioned in March 2019 gets nothing.', 'Applying them to any new home loan.'],
    ['c4', 'Section 134 rent formula?', 'Least of: rent − 10% of total income; 25% of total income; ₹ 5,000 a month.', 'Total income here is after all other deductions, before this one.', 'Using gross total income or allowing it with HRA.'],
    ['c4', 'For how long is section 129 allowed?', 'The first year interest is paid and seven more, or until interest is paid off, whichever is earlier.', 'Self, spouse, children or a ward; any course after Class XII, in India or abroad.', 'Deducting the principal repaid.'],
    ['c5', 'Rules on cash and kind for donations?', 'Only money qualifies. A donation above ₹ 2,000 in cash gets nothing.', 'Blankets given to a charity: no deduction.', 'Allowing the first ₹ 2,000 of a larger cash gift.'],
    ['c5', 'Who can use sections 135, 136 and 137?', '135: a donor with no business income, for research. 136: an Indian company. 137: other persons. Political gifts in cash never qualify.', 'A salaried person gives ₹ 5,000 by cheque to a party: section 137.', 'Allowing 135 to a trader.'],
    ['c6', 'Conditions of section 146?', 'Tax audit applies; 30% of additional employee cost for 3 tax years; pay up to ₹ 25,000 a month; 240 days (150 for apparel, footwear, leather); in the recognised provident fund; paid through bank.', 'Ten new hands at ₹ 20,000 for a full year: 30% of ₹ 24 lakh.', 'Counting hires that only replace leavers.'],
    ['c7', 'Section 153 for seniors and others?', 'Below 60 and HUF: savings account interest up to ₹ 10,000. Resident age 60 or more: any deposit interest up to ₹ 50,000.', 'A person aged 40 gets nothing on fixed deposit interest.', 'Allowing fixed deposit interest to a non-senior.'],
  ],
  questions: [
    calc({
      c: 'c2', d: 'easy',
      vars: { sa: range(150000, 400000, 50000), prem: range(24000, 60000, 6000), ppf: range(60000, 100000, 10000), fee: range(20000, 50000, 5000) },
      when: (v) => v.prem > v.sa / 10 && v.ppf + v.sa / 10 + v.fee < 150000,
      ask: (v) => `Arun pays ${inr(v.prem)} premium on Arun’s own life policy, taken in 2021 for a sum assured of ${inr(v.sa)}. Arun also deposits ${inr(v.ppf)} in the Public Provident Fund and pays ${inr(v.fee)} as tuition fees for one child’s full-time study at a school in Pune. Find the deduction under section 123.`,
      unit: 'rupees',
      answer: (v) => Math.min(v.sa * 0.1, v.prem) + v.ppf + v.fee,
      check: (v) => v.prem + v.ppf + v.fee - (v.prem - v.sa / 10),
      wrong: [
        [(v) => v.prem + v.ppf + v.fee, 'Premium not restricted', 'For a policy issued after March 2013 only 10% of the sum assured counts.'],
        [(v) => Math.min(v.sa * 0.2, v.prem) + v.ppf + v.fee, 'The 20% limit used', 'The 20% limit is for policies issued up to 31 March 2012.'],
        [(v) => Math.min(v.sa * 0.1, v.prem) + v.ppf, 'Tuition fee left out', 'Full-time tuition fees in India for up to two children qualify.'],
        [(v) => v.ppf + v.fee, 'Premium left out altogether', 'The premium qualifies up to 10% of the sum assured.'],
      ],
      hint: 'Restrict the premium first, then add.',
      work: (v) => [
        ['Premium allowed', `10% of ${inr(v.sa)} = ${inr(v.sa / 10)}`],
        ['Total', `${inr(v.sa / 10)} + ${inr(v.ppf)} + ${inr(v.fee)} = ${inr(v.sa / 10 + v.ppf + v.fee)}`],
        ['Ceiling', 'Within ₹ 1,50,000'],
      ],
      why: 'Each payment is restricted by its own rule, and the total by ₹ 1,50,000.',
      note: `${OPTED} ${WHOLE}`,
    }),
    calc({
      c: 'c2', d: 'easy',
      vars: { basic: range(600000, 1800000, 100000), da: range(100000, 500000, 100000), rate: [15, 16, 18] },
      ask: (v) => `Meena works for a private company. Basic salary is ${inr(v.basic)} a year and dearness allowance, which counts for retirement benefits, is ${inr(v.da)}. The employer pays ${v.rate}% of basic salary into Meena’s pension scheme account. Meena is in the default tax regime. Find the deduction under section 124(1).`,
      unit: 'rupees',
      answer: (v) => Math.min((v.basic * v.rate) / 100, ((v.basic + v.da) * 14) / 100),
      check: (v) => (v.basic * v.rate) / 100 - Math.max(0, (v.basic * v.rate) / 100 - 0.14 * (v.basic + v.da)),
      wrong: [
        [(v) => Math.min((v.basic * v.rate) / 100, (v.basic + v.da) / 10), 'The 10% limit used', 'In the default regime the limit for any employer is 14% of salary.'],
        [(v) => (v.basic * v.rate) / 100, 'Whole contribution allowed', 'The deduction is capped at a percentage of salary.'],
        [(v) => (v.basic * 14) / 100, 'Dearness allowance left out of salary', 'Dearness allowance that counts for retirement is part of salary.'],
        [() => 0, 'Deduction refused in the default regime', 'The employer’s contribution is one of the three deductions that survive.'],
        [() => 50000, 'The ₹ 50,000 limit used', 'That limit is for the employee’s own contribution under section 124(3).'],
      ],
      hint: 'Salary here is basic plus dearness allowance that counts for retirement.',
      work: (v) => [
        ['Salary', `${inr(v.basic)} + ${inr(v.da)} = ${inr(v.basic + v.da)}`],
        ['Limit', `14% = ${inr(((v.basic + v.da) * 14) / 100)}`],
        ['Contribution', `${v.rate}% of basic = ${inr((v.basic * v.rate) / 100)}; allow the lower`],
      ],
      why: 'The employer’s contribution is allowed up to 14% of salary in the default regime.',
      note: `Income-tax Act, 2025, tax year 2026-27. ${WHOLE}`,
    }),
    calc({
      c: 'c3', d: 'easy',
      vars: { spent: range(30000, 180000, 10000), ins: range(10000, 60000, 5000), age: [45, 52, 64, 71] },
      when: (v) => v.spent > v.ins,
      ask: (v) => `Kiran, a resident, spends ${inr(v.spent)} on treatment of a specified disease for a dependent parent aged ${v.age}. An insurer pays back ${inr(v.ins)}. Find the deduction under section 128.`,
      unit: 'rupees',
      answer: (v) => Math.max(0, Math.min(v.spent, v.age >= 60 ? 100000 : 40000) - v.ins),
      check: (v) => {
        const limit = v.age < 60 ? 40000 : 100000;
        const base = v.spent > limit ? limit : v.spent;
        return base > v.ins ? base - v.ins : 0;
      },
      wrong: [
        [(v) => Math.min(v.spent, v.age >= 60 ? 100000 : 40000), 'Insurance receipt ignored', 'The deduction is reduced by money received from an insurer or employer.'],
        [(v) => Math.min(Math.max(0, v.spent - v.ins), v.age >= 60 ? 100000 : 40000), 'Receipt taken off the spending first', 'The receipt reduces the deduction, which is already limited.'],
        [(v) => Math.max(0, Math.min(v.spent, v.age >= 60 ? 40000 : 100000) - v.ins), 'The other age limit used', 'The limit is ₹ 1,00,000 for a senior citizen and ₹ 40,000 otherwise.'],
        [(v) => v.spent - v.ins, 'No ceiling applied', 'The deduction has a ceiling that depends on the patient’s age.'],
        [(v) => v.spent, 'Whole spending allowed', 'Both the ceiling and the insurance receipt apply.'],
      ],
      hint: 'Limit the spending first, then take off the insurance money.',
      work: (v) => [
        ['Limit for age ' + v.age, inr(v.age >= 60 ? 100000 : 40000)],
        ['Lower of spending and limit', inr(Math.min(v.spent, v.age >= 60 ? 100000 : 40000))],
        ['Less insurance', inr(v.ins)],
        ['Deduction', inr(Math.max(0, Math.min(v.spent, v.age >= 60 ? 100000 : 40000) - v.ins))],
      ],
      why: 'Section 128 allows the lower of actual cost and the limit, reduced by any insurance or employer reimbursement.',
      note: `${OPTED} If the result is below zero the deduction is nil. ${WHOLE}`,
    }),
    calc({
      c: 'c3', d: 'medium',
      vars: { own: range(20000, 24000, 1000), check: range(5000, 8000, 1000), par: range(40000, 49000, 1000), pcheck: range(2000, 7000, 1000) },
      when: (v) => v.own < 25000 && v.own + v.check > 25000 && v.par < 50000,
      ask: (v) => `Sunil, aged 42, pays by cheque ${inr(v.own)} health insurance premium for self and spouse, and ${inr(v.par)} for a parent aged 68. Sunil also pays ${inr(v.check)} for preventive check-ups of self and spouse and ${inr(v.pcheck)} for the parent’s. Find the total deduction under section 126.`,
      unit: 'rupees',
      answer: (v) => {
        const a = Math.min(25000, v.own + Math.min(v.check, 5000));
        const used = Math.min(5000, a - v.own);
        return a + Math.min(50000, v.par + Math.min(v.pcheck, 5000 - used));
      },
      check: (v) => {
        const first = Math.min(v.check, 25000 - v.own, 5000);
        const second = Math.min(v.pcheck, 5000 - first, 50000 - v.par);
        return v.own + first + v.par + second;
      },
      wrong: [
        [(v) => Math.min(25000, v.own + v.check) + Math.min(50000, v.par + v.pcheck), '₹ 5,000 ceiling forgotten', 'All check-ups together cannot exceed ₹ 5,000.'],
        [(v) => v.own + v.par + Math.min(5000, v.check + v.pcheck), 'Check-up added over the group limit', 'Check-up cost sits inside the ₹ 25,000 and ₹ 50,000 limits, not above them.'],
        [(v) => v.own + v.par, 'Check-ups left out', 'Preventive check-ups qualify up to ₹ 5,000 in all.'],
        [(v) => 25000 + Math.min(25000, v.par + v.pcheck), 'Parent’s limit kept at ₹ 25,000', 'A senior citizen parent raises the limit to ₹ 50,000.'],
      ],
      hint: ['Do self and spouse first, within ₹ 25,000.', 'Then the parent within ₹ 50,000, with whatever is left of the ₹ 5,000 for check-ups.'],
      work: (v) => {
        const first = Math.min(v.check, 25000 - v.own, 5000);
        const second = Math.min(v.pcheck, 5000 - first, 50000 - v.par);
        return [
          ['Self and spouse', `${inr(v.own)} + check-up ${inr(first)} = ${inr(v.own + first)}`],
          ['Parent', `${inr(v.par)} + check-up ${inr(second)} = ${inr(v.par + second)}`],
          ['Total', inr(v.own + first + v.par + second)],
        ];
      },
      why: 'The two groups have separate limits, but share one ₹ 5,000 ceiling for preventive check-ups.',
      note: `${OPTED} ${WHOLE}`,
    }),
    calc({
      c: 'c7', d: 'easy',
      vars: { sav: range(6000, 24000, 1000), fd: range(20000, 70000, 2000), age: [34, 47, 61, 68] },
      ask: (v) => `A resident aged ${v.age} earns ${inr(v.sav)} interest on a bank savings account and ${inr(v.fd)} on a bank fixed deposit. Find the deduction under section 153.`,
      unit: 'rupees',
      answer: (v) => (v.age >= 60 ? Math.min(50000, v.sav + v.fd) : Math.min(10000, v.sav)),
      check: (v) => {
        const senior = v.age >= 60;
        const eligible = v.sav + (senior ? v.fd : 0);
        const limit = senior ? 50000 : 10000;
        return eligible < limit ? eligible : limit;
      },
      wrong: [
        [(v) => (v.age >= 60 ? Math.min(10000, v.sav) : Math.min(50000, v.sav + v.fd)), 'The two age rules swapped', 'Fixed deposit interest and the ₹ 50,000 limit belong to senior citizens only.'],
        [(v) => v.sav + v.fd, 'All interest deducted', 'There is a ceiling in both cases.'],
        [(v) => Math.min(10000, v.sav + v.fd), 'Fixed deposit counted within ₹ 10,000', 'A non-senior counts savings interest only; a senior has a ₹ 50,000 limit.'],
        [(v) => v.sav, 'Savings interest taken in full', 'The ceiling must be applied, and a senior also counts fixed deposit interest.'],
        [(v) => Math.min(50000, v.fd), 'Only fixed deposit interest counted', 'Savings interest is the basic item of this section.'],
      ],
      hint: 'Is the person a senior citizen?',
      work: (v) => [
        ['Eligible interest', v.age >= 60 ? `Both: ${inr(v.sav + v.fd)}` : `Savings only: ${inr(v.sav)}`],
        ['Limit', inr(v.age >= 60 ? 50000 : 10000)],
      ],
      why: 'Below 60 only savings account interest counts, up to ₹ 10,000; from 60 any deposit interest, up to ₹ 50,000.',
      note: `${OPTED} ${WHOLE}`,
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { loan: [3000000, 3500000, 4000000, 4200000], rate: [8, 8.5, 9, 9.5, 10] },
      ask: (v) => `Neha, who owned no house earlier, bought a flat to live in, with a stamp duty value of ₹ 44,00,000. A housing finance company sanctioned a loan of ${inr(v.loan)} at ${v.rate}% in June 2021. No principal is yet repaid. Find the deduction under section 131 for the tax year.`,
      unit: 'rupees',
      answer: (v) => Math.min(150000, Math.max(0, (v.loan * v.rate) / 100 - 200000)),
      check: (v) => {
        const spare = (v.loan * v.rate) / 100 - 200000;
        return spare <= 0 ? 0 : spare >= 150000 ? 150000 : spare;
      },
      wrong: [
        [(v) => Math.min(150000, (v.loan * v.rate) / 100), 'Section 22 amount not taken off first', 'The first ₹ 2,00,000 of interest is used under section 22.'],
        [(v) => (v.loan * v.rate) / 100 - 200000, 'Ceiling of ₹ 1,50,000 not applied', 'Section 131 stops at ₹ 1,50,000.'],
        [(v) => Math.min(50000, (v.loan * v.rate) / 100 - 200000), 'Section 130 limit used', '₹ 50,000 is the limit for loans sanctioned in 2016-17.'],
        [(v) => (v.loan * v.rate) / 100, 'Whole interest given', 'Only interest not allowed elsewhere can come under section 131.'],
        [() => 200000, 'Section 22 figure given', 'That is the deduction under the house property head.'],
      ],
      hint: 'A self-occupied house first gets ₹ 2,00,000 under the house property head.',
      work: (v) => [
        ['Interest', inr((v.loan * v.rate) / 100)],
        ['Under section 22', '₹ 2,00,000'],
        ['Balance under section 131, up to ₹ 1,50,000', inr(Math.min(150000, (v.loan * v.rate) / 100 - 200000))],
      ],
      why: 'Interest cannot be deducted twice, so section 131 takes what section 22 could not, up to ₹ 1,50,000.',
      note: `${OPTED} ${WHOLE}`,
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { ti: range(140000, 900000, 20000), rent: [5000, 6000, 8000, 10000, 12000, 15000] },
      when: (v) => v.rent * 12 > v.ti * 0.1 + 12000,
      ask: (v) => `Imran runs a business, gets no house rent allowance, and nobody in the family owns a house. Rent for the home Imran lives in is ${inr(v.rent)} a month for the full year. Total income after all other deductions, but before section 134, is ${inr(v.ti)}. Find the deduction under section 134.`,
      unit: 'rupees',
      answer: (v) => Math.min(v.rent * 12 - v.ti / 10, v.ti / 4, 60000),
      check: (v) => {
        const a = 12 * v.rent - 0.1 * v.ti;
        const low = a < 0.25 * v.ti ? a : 0.25 * v.ti;
        return low < 5000 * 12 ? low : 5000 * 12;
      },
      wrong: [
        [(v) => v.rent * 12 - v.ti / 10, 'First limb taken alone', 'The deduction is the least of three amounts.'],
        [(v) => v.ti / 4, '25% of income taken alone', 'Compare it with the other two amounts.'],
        [() => 60000, '₹ 5,000 a month taken alone', 'That is only the ceiling.'],
        [(v) => v.rent * 12, 'Full rent allowed', 'Rent is first reduced by 10% of total income and then capped.'],
        [(v) => Math.min(v.rent * 12, v.ti / 4, 60000), '10% of income not taken off rent', 'The first limb is rent minus 10% of total income.'],
      ],
      hint: 'Write all three amounts, then pick the smallest.',
      work: (v) => [
        ['Rent − 10% of income', inr(v.rent * 12 - v.ti / 10)],
        ['25% of income', inr(v.ti / 4)],
        ['₹ 5,000 × 12', '₹ 60,000'],
      ],
      why: 'Section 134 gives the least of the three amounts.',
      note: `${OPTED} ${WHOLE}`,
    }),
    calc({
      c: 'c5', d: 'complex',
      vars: { adj: range(600000, 1600000, 100000), relief: range(10000, 40000, 5000), fp: range(20000, 60000, 5000), charity: range(80000, 200000, 20000) },
      when: (v) => v.fp < v.adj / 10 && v.fp + v.charity > v.adj / 10,
      ask: (v) => `Adjusted gross total income is ${inr(v.adj)}. Donations by cheque: Prime Minister’s National Relief Fund ${inr(v.relief)}; an approved body for family planning ${inr(v.fp)}; an approved charitable institution ${inr(v.charity)}. Find the deduction under section 133.`,
      unit: 'rupees',
      answer: (v) => v.relief + v.fp + (v.adj / 10 - v.fp) / 2,
      check: (v) => {
        const cap = 0.1 * v.adj;
        const full = Math.min(v.fp, cap);
        const half = Math.min(v.charity, cap - full) * 0.5;
        return v.relief + full + half;
      },
      wrong: [
        [(v) => v.relief + v.fp + v.charity / 2, 'Qualifying limit ignored', 'Family planning and charity gifts together stop at 10% of adjusted income.'],
        [(v) => v.relief + v.adj / 10, 'Limit given in full', 'The charity share of the limit earns only 50%.'],
        [(v) => v.relief + (v.adj / 10) / 2, 'Half of the whole limit taken', 'The family planning gift uses the limit first and gets 100%.'],
        [(v) => (v.adj / 10 - v.fp) / 2 + v.fp, 'Relief Fund gift left out', 'It is deductible in full and is outside the limit.'],
        [(v) => v.relief + v.fp + v.charity, 'All gifts taken at 100%', 'The charity gift earns 50% and is limited.'],
      ],
      hint: ['The limit is 10% of adjusted gross total income.', 'Use the limit for the 100% gift first.'],
      work: (v) => [
        ['No-limit gift', `Relief Fund ${inr(v.relief)} in full`],
        ['Qualifying limit', inr(v.adj / 10)],
        ['100% gift within limit', inr(v.fp)],
        ['50% gift', `50% of (${inr(v.adj / 10)} − ${inr(v.fp)}) = ${inr((v.adj / 10 - v.fp) / 2)}`],
      ],
      why: 'Gifts with a ceiling share one limit; the 100% gifts are set against it first.',
      note: `${OPTED} ${WHOLE}`,
    }),
    calc({
      c: 'c6', d: 'medium', as: 'numeric',
      vars: { a: range(10, 40, 5), pay: [18000, 20000, 22000, 24000], b: range(4, 20, 4), hi: [28000, 30000, 35000] },
      ask: (v) => `A firm liable to tax audit, making electrical goods, raised its staff strength in the tax year. On 1 April it hired ${v.a} workers at ${inr(v.pay)} a month and ${v.b} supervisors at ${inr(v.hi)} a month. All are in the recognised provident fund, are paid through bank and stayed all year. No one left. Find the deduction under section 146 for the year.`,
      unit: 'rupees',
      answer: (v) => v.a * v.pay * 12 * 0.3,
      check: (v) => (v.a * v.pay * 36) / 10,
      wrong: [
        [(v) => (v.a * v.pay + v.b * v.hi) * 12 * 0.3, 'Staff above ₹ 25,000 a month counted', 'An employee whose pay exceeds ₹ 25,000 a month is not an additional employee.'],
        [(v) => v.a * v.pay * 12, 'Whole cost deducted', 'Only 30% of the additional employee cost is allowed each year.'],
        [(v) => v.a * v.pay * 0.3, 'One month only', 'The cost is the emoluments of the whole tax year.'],
      ],
      hint: 'Which hires are paid ₹ 25,000 a month or less?',
      work: (v) => [
        ['Eligible hires', `${v.a} workers; supervisors are above ₹ 25,000`],
        ['Additional employee cost', `${v.a} × ${inr(v.pay)} × 12 = ${inr(v.a * v.pay * 12)}`],
        ['Deduction', `30% = ${inr(v.a * v.pay * 12 * 0.3)}`],
      ],
      why: 'The deduction is 30% of the cost of qualifying additional employees, for three tax years.',
      note: `Income-tax Act, 2025, tax year 2026-27. ${WHOLE}`,
    }),
    mcq({
      c: 'c1', d: 'medium',
      ask: 'Gross total income is ₹ 4,20,000, of which ₹ 1,50,000 is a lottery prize. Payments that qualify under Chapter VIII add to ₹ 3,00,000. How much can be deducted?',
      right: '₹ 2,70,000',
      wrong: [
        ['₹ 3,00,000', 'Only the gross total income ceiling checked', 'Deductions cannot be set against a lottery prize.'],
        ['₹ 4,20,000', 'Whole gross total income taken', 'The claim is ₹ 3,00,000 and the lottery part is closed to it.'],
        ['₹ 1,50,000', 'Lottery amount taken as the limit', 'The limit is the income other than the lottery prize.'],
      ],
      hint: 'Take the lottery out before applying the ceiling.',
      work: [['Income open to deduction', '₹ 4,20,000 − ₹ 1,50,000 = ₹ 2,70,000'], ['Deduction', 'Lower of ₹ 3,00,000 and ₹ 2,70,000']],
      why: 'Deductions are limited to gross total income reduced by special-rate incomes such as lottery winnings.',
    }),
    tf({
      c: 'c4', d: 'medium',
      ask: 'Interest on an education loan taken for a course in a foreign university cannot be deducted under section 129.',
      right: false,
      reason: 'Higher education means any recognised course after Class XII or its equivalent, in India or abroad.',
      slip: ['The India-only rule of tuition fees applied', 'Only the section 123 tuition fee rule is limited to institutions in India.'],
      hint: 'Which rule insists on India, tuition fees or loan interest?',
      work: [['Section 129', 'Recognised higher study after Class XII'], ['Place', 'No restriction to India']],
      why: 'Section 129 covers interest for higher study abroad too.',
    }),
    tf({
      c: 'c5', d: 'easy',
      ask: 'A donation of ₹ 5,000 paid in cash to the National Children’s Fund is deductible up to ₹ 2,000.',
      right: false,
      reason: 'A donation above ₹ 2,000 is allowed only if paid otherwise than in cash. The whole ₹ 5,000 is lost.',
      slip: ['Limit read as a part allowance', 'The rule is a condition on the whole payment, not a slab.'],
      hint: 'Is ₹ 2,000 a slice that is allowed, or a test for the whole gift?',
      work: [['Rule', 'Over ₹ 2,000 must be non-cash'], ['Result', 'Nil']],
      why: 'A cash donation exceeding ₹ 2,000 gets no deduction at all.',
    }),
    mcq({
      c: 'c6', d: 'medium',
      ask: 'A resident writer of a novel receives ₹ 4,80,000 royalty at 20% of the value of copies sold, not as a lump sum. There are no expenses and all of it is earned in India. The deduction under section 151 is',
      right: '₹ 3,00,000',
      wrong: [
        ['₹ 3,60,000', 'Ceiling of ₹ 3,00,000 forgotten', 'The 15% restriction gives ₹ 3,60,000, but the ceiling is ₹ 3,00,000.'],
        ['₹ 4,80,000', 'Whole royalty deducted', 'Both the 15% rule and the ceiling apply.'],
        ['₹ 72,000', '15% of the royalty taken', 'The 15% is of the value of books sold, so royalty counts as 15 ÷ 20 of it.'],
      ],
      hint: 'First cut the royalty to 15% of sales value, then apply the ceiling.',
      work: [['At 15%', '₹ 4,80,000 × 15 ÷ 20 = ₹ 3,60,000'], ['Ceiling', '₹ 3,00,000']],
      why: 'Royalty above 15% of sales value is ignored unless paid as a lump sum, and the deduction stops at ₹ 3,00,000.',
    }),
    mcq({
      c: 'c6', d: 'easy',
      ask: 'Which receipt of a resident patentee can qualify under section 152?',
      right: 'Royalty for letting another firm use the patent',
      wrong: [
        ['Profit on selling goods made with the patent', 'Product sales read as royalty', 'Sale of goods made by using a patent is excluded.'],
        ['Capital gain on the sale of an asset', 'Capital receipts included', 'Income chargeable as capital gains is excluded.'],
        ['Royalty on a patent registered in the year 2001', 'Registration date ignored', 'The patent must be registered on or after 1 April 2003.'],
      ],
      hint: 'The section rewards royalty, not trading.',
      work: [['Eligible', 'Royalty and fees for use, information or related services'], ['Limit', '₹ 3,00,000']],
      why: 'Section 152 allows patent royalty up to ₹ 3,00,000 to the true and first inventor recorded as patentee.',
    }),
    mcq({
      c: 'c6', d: 'medium',
      ask: 'A unit in a Special Economic Zone began production in tax year 2018-19. What share of its export profit is deductible under section 144 for tax year 2026-27?',
      right: '50% of export profit',
      wrong: [
        ['100% of export profit', 'Five-year full holiday stretched', 'The 100% stage covers only the first 5 tax years.'],
        ['Nil, as the period is over', 'Period cut to eight years', 'The benefit can run for 15 tax years in all.'],
        ['50% of total turnover', 'Turnover used instead of profit', 'The deduction is a share of profit from exports.'],
      ],
      hint: 'Count the tax years from 2018-19.',
      work: [['Year number', '2018-19 is year 1, so 2026-27 is year 9'], ['Stage', 'Years 6 to 10: 50%']],
      why: 'Years 1 to 5 get 100%, years 6 to 10 get 50%, and years 11 to 15 need a reinvestment reserve.',
      note: 'Income-tax Act, 2025, tax year 2026-27. The assessee is eligible under section 144.',
    }),
    mcq({
      c: 'c3', d: 'medium',
      ask: 'Ravi, a resident who has opted out of the default regime, has a certified disability of 85%. Ravi also spends ₹ 90,000 in the year on treatment of a dependent sister with a certified disability of 45%, who claims nothing. The deductions under sections 127 and 154 total',
      right: '₹ 2,00,000',
      wrong: [
        ['₹ 1,50,000', 'Severe disability missed', 'At 80% or more the section 154 deduction is ₹ 1,25,000.'],
        ['₹ 2,15,000', 'Whole spending on the sister allowed', 'Section 127 stops at ₹ 75,000 when the disability is not severe.'],
        ['₹ 1,25,000', 'Only one section allowed', 'The two sections cover two different persons, so both apply.'],
      ],
      hint: 'Treat Ravi and the sister separately.',
      work: [['Own disability, section 154', 'Severe: ₹ 1,25,000'], ['Sister, section 127', '₹ 90,000, at most ₹ 75,000'], ['Total', '₹ 2,00,000']],
      why: 'Section 154 is for the assessee’s own disability and section 127 for a dependant’s; each has its own limit.',
    }),
    caseSet({
      c: 'c2', d: 'medium',
      facts: 'Leela, a resident aged 63, has opted out of the default regime. Gross total income is ₹ 6,59,000: taxable pension ₹ 5,92,000, savings account interest ₹ 9,000 and fixed deposit interest ₹ 58,000. In the year Leela deposits ₹ 90,000 in the Public Provident Fund and ₹ 80,000 in the Senior Citizens Savings Scheme. By cheque Leela pays ₹ 32,000 health insurance premium on own health, and ₹ 6,000 for a preventive health check-up.',
      parts: [
        {
          ask: 'The deduction under section 123 is',
          right: '₹ 1,50,000',
          wrong: [
            ['₹ 1,70,000', 'Ceiling not applied', 'Section 123 stops at ₹ 1,50,000.'],
            ['₹ 90,000', 'Savings scheme deposit left out', 'The Senior Citizens Savings Scheme also qualifies.'],
            ['₹ 2,02,000', 'Health premium added here', 'Health premium falls under section 126.'],
          ],
          why: '₹ 90,000 + ₹ 80,000 = ₹ 1,70,000, restricted to ₹ 1,50,000.',
        },
        {
          ask: 'The deduction under section 126 is',
          right: '₹ 37,000',
          c: 'c3',
          wrong: [
            ['₹ 38,000', 'Full check-up cost allowed', 'A preventive check-up is allowed up to ₹ 5,000.'],
            ['₹ 25,000', 'Ordinary limit used', 'Leela is a senior citizen, so the limit is ₹ 50,000.'],
            ['₹ 32,000', 'Check-up left out', 'Up to ₹ 5,000 of check-up cost is allowed.'],
          ],
          why: '₹ 32,000 + ₹ 5,000 = ₹ 37,000, within ₹ 50,000.',
        },
        {
          ask: 'The deduction under section 153 is',
          right: '₹ 50,000',
          c: 'c7',
          wrong: [
            ['₹ 9,000', 'Fixed deposit interest refused', 'A senior citizen may count interest on any deposit.'],
            ['₹ 67,000', 'Ceiling forgotten', 'The senior citizen limit is ₹ 50,000.'],
            ['₹ 10,000', 'Non-senior limit used', 'From age 60 the limit is ₹ 50,000.'],
          ],
          why: '₹ 9,000 + ₹ 58,000 = ₹ 67,000, restricted to ₹ 50,000.',
        },
        {
          ask: 'Leela’s total income is',
          right: '₹ 4,22,000',
          c: 'c1',
          wrong: [
            ['₹ 4,62,000', 'Deposit interest deduction missed', 'Section 153 takes off ₹ 50,000, not ₹ 10,000.'],
            ['₹ 4,02,000', 'PPF and scheme deducted in full', 'Section 123 is capped at ₹ 1,50,000.'],
            ['₹ 6,59,000', 'All deductions refused', 'Leela has opted out of the default regime.'],
          ],
          why: '₹ 6,59,000 − ₹ 1,50,000 − ₹ 37,000 − ₹ 50,000 = ₹ 4,22,000.',
        },
      ],
      hint: 'Note Leela’s age before applying any limit.',
      work: [['123', '₹ 1,50,000'], ['126', '₹ 37,000'], ['153', '₹ 50,000'], ['Total income', '₹ 6,59,000 − ₹ 2,37,000 = ₹ 4,22,000']],
      why: 'A senior citizen gets higher limits for health cover and deposit interest, but not for section 123.',
    }),
    caseSet({
      c: 'c6', d: 'complex',
      facts: 'Sagar, an individual in the default regime, runs a plastics factory whose accounts need a tax audit. Its staff strength rose during tax year 2026-27. Sagar hired 40 workers on 1 April 2026 at ₹ 22,000 a month, 10 managers on the same day at ₹ 30,000 a month, and 20 workers on 1 October 2026 at ₹ 20,000 a month. All are in the recognised provident fund, are paid through bank and stayed all through 2027-28.',
      parts: [
        {
          ask: 'How many of the hires are additional employees for tax year 2026-27?',
          right: '40',
          wrong: [
            ['60', 'Days of employment ignored', 'October hires served under 240 days in 2026-27.'],
            ['50', 'Pay ceiling ignored', 'Managers are above ₹ 25,000 a month.'],
            ['70', 'Every hire counted', 'Both the pay ceiling and the 240-day test apply.'],
          ],
          why: 'Only the April workers meet both tests.',
        },
        {
          ask: 'The deduction under section 146 for tax year 2026-27 is',
          right: '₹ 31,68,000',
          wrong: [
            ['₹ 1,05,60,000', 'Whole cost deducted', 'Only 30% is allowed.'],
            ['₹ 38,88,000', 'October hires included', 'They do not reach 240 days in the year.'],
            ['₹ 0', 'Default regime thought to bar it', 'Section 146 is available in either regime.'],
          ],
          why: '40 × ₹ 22,000 × 12 = ₹ 1,05,60,000; 30% = ₹ 31,68,000.',
        },
        {
          ask: 'What happens to the 20 workers hired on 1 October 2026?',
          right: 'They count as additional employees of 2027-28',
          wrong: [
            ['They can never count for the deduction', 'Carry-over rule missed', 'Completing the days in the next year brings them in.'],
            ['They count in 2026-27 for six months', 'Time apportioned', 'The law shifts them to the next year; it does not split them.'],
            ['They count only if paid above ₹ 25,000', 'Pay rule reversed', 'Pay above ₹ 25,000 would disqualify them.'],
          ],
          why: 'A worker who misses the days in the year of hire but completes them in the next year is treated as additional in that next year.',
        },
        {
          ask: 'Which step is essential to claim the deduction?',
          right: 'Accountant’s report and the return filed on time',
          wrong: [
            ['Approval of the employees by the tax officer', 'Approval rule invented', 'No prior approval is needed.'],
            ['Opting out of the default tax regime first', 'Regime condition invented', 'Section 146 survives in the default regime.'],
            ['Paying the staff in cash against receipts', 'Payment rule reversed', 'Cash payment makes the employee cost nil.'],
          ],
          why: 'The report is due one month before the return due date, and a late return loses the deduction.',
        },
      ],
      hint: 'Apply the pay ceiling and the days test to each batch.',
      work: [['April workers', '40 qualify'], ['Cost', '₹ 1,05,60,000'], ['30%', '₹ 31,68,000']],
      why: 'Section 146 rewards new jobs that are modestly paid and lasting.',
      note: 'Income-tax Act, 2025, tax year 2026-27. It is an existing business with no split-up or takeover.',
    }),
    long({
      c: 'c2', d: 'complex',
      ask: 'Arvind, a resident aged 45, opts out of the default regime. Gross total income is ₹ 12,76,000, including salary and ₹ 16,000 savings account interest. Salary for pension purposes is ₹ 9,00,000. The employer put ₹ 1,08,000 into Arvind’s pension scheme account (already in gross total income). Arvind paid: ₹ 90,000 own pension contribution; ₹ 80,000 PPF; ₹ 22,000 own health premium by cheque; ₹ 38,000 by cheque for medical bills of an uninsured parent aged 70; ₹ 45,000 interest on a bank loan for a daughter’s degree.\n\nCompute total income. Then state what Chapter VIII would allow in the default regime.',
      steps: [
        ['Sections 123 and 124(3) together allow ₹ 1,70,000: PPF ₹ 80,000 and own pension ₹ 90,000, splitting it so section 123 stays within ₹ 1,50,000 and no rupee is used twice', 2],
        ['Section 124(1): employer’s contribution limited to 10% of salary, ₹ 90,000', 1],
        ['Section 126: ₹ 22,000 for self plus ₹ 38,000 for the parent = ₹ 60,000', 1],
        ['Section 129: ₹ 45,000 of interest, with no ceiling', 1],
        ['Section 153: ₹ 10,000', 1],
        ['Total deductions ₹ 3,75,000 and total income ₹ 9,01,000', 1],
        ['Default regime: only section 124(1), and ₹ 1,08,000 is allowed in full as it is within 14% (₹ 1,26,000)', 1],
      ],
      hint: 'Go section by section and write each limit beside the figure.',
      work: [
        ['Own pension', '10% of salary is ₹ 90,000 for section 123; ₹ 50,000 room under section 124(3) covers any excess over ₹ 1,50,000'],
        ['Total', '1,70,000 + 90,000 + 60,000 + 45,000 + 10,000 = 3,75,000'],
      ],
      why: 'The same payments give very different results in the two regimes.',
      note: 'Income-tax Act, 2025, tax year 2026-27.',
    }),
    long({
      c: 'c1', d: 'medium',
      ask: 'State the general restrictions that apply to deductions under Chapter VIII, including the extra ones for deductions tied to particular profits and income.',
      steps: [
        ['Deductions cannot exceed gross total income, so they never create a loss', 1],
        ['No deduction against income under sections 196, 197, 198 or lottery winnings', 1],
        ['In the default regime only sections 124(1)/(2), 125(2) and 146 are available', 1],
        ['For income-linked deductions the return must be filed by the due date under section 263(1) and the claim made in it', 1],
        ['Profits allowed under these provisions are not deducted again elsewhere, and the deduction cannot exceed the profits of that business', 1],
        ['Transfers between the eligible business and other businesses are valued at market value', 1],
        ['The deduction is worked on net income computed under the Act, not on gross receipts', 1],
      ],
      hint: 'Start with the limits for everyone, then those for profit-linked claims.',
      work: [['Order', 'Ceiling, excluded incomes, regime, filing, no double claim, market value, net income']],
      why: 'These rules stop a deduction from being inflated or claimed twice.',
    }),
  ],
  glossary: [
    ['Gross total income', 'Income from all heads after clubbing and set-off, before Chapter VIII deductions.'],
    ['Total income', 'Gross total income less Chapter VIII deductions.'],
    ['Default tax regime', 'The section 202(1) regime with lower slab rates and very few deductions.'],
    ['Senior citizen', 'A resident individual aged 60 or more during the tax year.'],
    ['Actual capital sum assured', 'The least amount payable under a life policy on the insured event, ignoring bonus and returned premiums.'],
    ['Qualifying limit', '10% of adjusted gross total income, the ceiling for some donations.'],
    ['Adjusted gross total income', 'Gross total income less other deductions, special-rate capital gains and untaxed income.'],
    ['Additional employee', 'A new hire who raises staff strength and meets the pay, days and provident fund tests.'],
  ],
});
