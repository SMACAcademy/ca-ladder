import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

const NOTE = 'Income-tax Act, 2025, tax year 2026-27.';
const OPTIONAL = 'Income-tax Act, 2025, tax year 2026-27. The owner has opted out of section 202 (optional regime).';

type Vac = Record<'mv' | 'fr' | 'sr' | 'r' | 'k', number>;
const expected = (v: { mv: number; fr: number; sr: number }) => Math.min(Math.max(v.mv, v.fr), v.sr);
/** Annual value of a let property with `k` vacant months: actual rent stands only if vacancy caused the shortfall. */
const vacantGav = (v: Vac) => {
  const actual = v.r * (12 - v.k);
  if (actual >= expected(v)) return actual;
  return v.r * 12 >= expected(v) ? actual : expected(v);
};

export const { pack, templates } = defineGuide('T04', {
  summary: 'Find the annual value of a building, take the two deductions and arrive at income or loss from house property.',
  under: 'Income-tax Act, 2025, tax year 2026-27.',
  concepts: [
    { id: 'c1', title: 'When the head applies and who is the owner', oneLiner: 'The annual value of buildings and attached land is taxed in the owner’s hands, except parts used for the owner’s own business.', links: ['c2', 'c8'] },
    { id: 'c2', title: 'Composite rent', oneLiner: 'Services are split off; letting of other assets that cannot be separated takes the whole rent out of this head.', links: ['c1'] },
    { id: 'c3', title: 'Annual value of let property', oneLiner: 'The higher of expected rent and actual rent, but actual rent if only vacancy made it lower; less municipal tax paid.', links: ['c5'] },
    { id: 'c4', title: 'Self-occupied, deemed let out and stock', oneLiner: 'Two self-occupied houses have nil value; further ones are deemed let out at expected rent.', links: ['c3', 'c6'] },
    { id: 'c5', title: 'The two deductions', oneLiner: '30% of net annual value and interest on money borrowed for the property, including one-fifth of pre-construction interest.', links: ['c3', 'c6'] },
    { id: 'c6', title: 'Regimes, interest limits and losses', oneLiner: 'Self-occupied interest (₹ 2 lakh or ₹ 30,000) and loss set-off against other heads need the optional regime.', links: ['c4', 'c5'] },
    { id: 'c7', title: 'Arrears and unrealised rent received later', oneLiner: 'Taxed in the year received, less 30%, whether or not the property is still owned.', links: ['c3'] },
    { id: 'c8', title: 'Co-owned property', oneLiner: 'Co-owners with definite shares are taxed separately, each on their share.', links: ['c1', 'c6'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'This head does not tax the rent as such. It taxes what a building **can earn** for its owner, called the annual value. That is why an empty spare house can still be taxed, and why a shop that the owner trades from is not (its profit is already business income).\n\nThree tests: there is a **building** (with attached land), the taxpayer is the **owner**, and the owner does not use it for their own business or profession. Rent from a bare plot falls elsewhere.',
    },
    {
      type: 'table',
      table: {
        caption: 'Annual value by kind of property (s.21)',
        head: ['Property', 'Gross annual value', 'Municipal tax paid'],
        rows: [
          ['Let all year', 'Higher of expected rent and actual rent', 'Deducted'],
          ['Let, partly vacant', 'Actual rent, if vacancy alone made it lower than expected rent', 'Deducted'],
          ['Self-occupied or unoccupied (up to two)', 'Nil', 'Not deducted'],
          ['Third and later such house', 'Expected rent (deemed let out)', 'Deducted'],
          ['Part of year let, part self-occupied', 'Higher of whole-year expected rent and rent for the let period', 'Whole year’s payment'],
          ['One portion let, another self-occupied', 'Each portion worked apart; expected rent shared by area', 'Let portion’s share only'],
          ['Stock-in-trade not let during the year', 'Nil for 2 years from the end of the financial year of the completion certificate', 'None'],
        ],
      },
    },
    {
      type: 'steps',
      title: 'Computing a let-out property',
      steps: [
        { title: 'Expected rent', md: 'Take the higher of municipal value and fair rent, then cap it at the standard rent.' },
        { title: 'Actual rent', md: 'Rent for the let period, less unrealised rent that meets the conditions.' },
        { title: 'Gross annual value', md: 'Take the higher of the two, unless vacancy explains the shortfall.' },
        { title: 'Net annual value', md: 'Deduct municipal tax borne and actually paid by the owner this year.' },
        { title: 'Two deductions', md: 'Deduct 30% of net annual value and the interest on borrowed money.' },
      ],
    },
    {
      type: 'table',
      table: {
        caption: 'Interest on borrowed money',
        head: ['Property', 'Default regime', 'Optional regime'],
        rows: [
          ['Let out or deemed let out', 'No ceiling', 'No ceiling'],
          ['Self-occupied: bought or built within 5 years, with lender’s certificate', 'Nil', 'Up to ₹ 2,00,000'],
          ['Self-occupied: repairs, renewal, or the conditions not met', 'Nil', 'Up to ₹ 30,000'],
          ['Both kinds of self-occupied loan together', 'Nil', 'Not above ₹ 2,00,000 in all'],
          ['Loss set off against other heads', 'Not allowed', 'Up to ₹ 2,00,000; rest carried forward 8 years'],
        ],
      },
    },
    {
      type: 'example',
      title: 'Vacancy or low rent?',
      md: 'Expected rent of a flat is ₹ 4,80,000. It was vacant for one month.\n\nLet at ₹ 41,000 a month, actual rent is ₹ 4,51,000. A full year would have given ₹ 4,92,000, above the expected rent, so **vacancy** caused the fall: value ₹ 4,51,000.\n\nLet at ₹ 39,000 a month, actual rent is ₹ 4,29,000. Even a full year gives only ₹ 4,68,000, so the low rent is also to blame: value = expected rent ₹ 4,80,000.',
    },
    { type: 'why', md: 'The 30% deduction is fixed whatever the owner spends, so repairs, insurance and ground rent are never deducted separately. Get the annual value right and the rest is short arithmetic.' },
  ],
  cards: [
    ['c1', 'State the three conditions for this head (s.20).', 'A building or attached land; the assessee is the owner; not used for the owner’s own taxable business or profession.', 'A garden and garage go with the house.', 'Taxing rent of a vacant plot here.'],
    ['c1', 'Who is a deemed owner (s.25)?', 'Transferor to spouse or minor child without adequate consideration, impartible estate holder, society member allotted a flat, part-performance buyer, long-term right holder (12 years or more).', 'A buyer in possession under an agreement to sell.', 'Looking only for a registered sale deed.'],
    ['c1', 'When is a transferor not deemed owner?', 'Transfer to a spouse under an agreement to live apart, or to a minor married daughter. A lease of up to one year or month to month gives no ownership.', 'A separation settlement moves ownership to the spouse.', 'Applying the rule to an adult child.'],
    ['c1', 'Is rent from sub-letting taxed under this head?', 'No. A tenant who sub-lets is not the owner, so it is business or other sources. An owner whose business is letting commercial property has business income.', 'Harish rents a floor and sub-lets one room of it.', 'Taxing every rent under house property.'],
    ['c2', 'How is composite rent with services treated?', 'Split it: rent of the building is house property; charges for lifts, security or power are business or other sources.', '₹ 30,000 rent + ₹ 5,000 for security.', 'Taxing the whole as house property.'],
    ['c2', 'Building and furniture let together: the test?', 'Inseparable lettings: whole rent is business or other sources. Separable: building here, assets elsewhere.', 'A furnished hall that cannot be taken bare.', 'Deciding by whether the rents are stated separately.'],
    ['c3', 'What is expected rent?', 'The higher of municipal value and fair rent, but not more than the standard rent.', 'MV 9,000, FR 8,000, SR 8,500: ₹ 8,500.', 'Raising it up to a higher standard rent.'],
    ['c3', 'Conditions for leaving out unrealised rent (Rule 21).', 'Genuine tenancy; tenant has left or steps taken to evict; tenant holds no other property of the owner; legal steps taken or shown to be useless.', 'A case filed against a tenant who left.', 'Deducting it merely because it is unpaid.'],
    ['c3', 'When is municipal tax deducted?', 'Only if borne by the owner and actually paid in the year, including arrears paid now. Service taxes such as water and sewerage count.', 'Tax paid by the tenant is not deducted.', 'Deducting tax that is only due.'],
    ['c4', 'How many houses can have nil value?', 'Two, chosen by an individual or HUF, self-occupied or unoccupied and never let or used for any benefit. The choice may change each year.', 'Three houses used: one is deemed let out.', 'Allowing nil value to a company.'],
    ['c4', 'How is a deemed let-out house valued?', 'Gross annual value is the expected rent; municipal tax paid, 30% and full interest are deducted.', 'No allowance for vacancy or unrealised rent.', 'Using actual rent.'],
    ['c5', 'What is the standard deduction of this head?', '30% of net annual value, whatever the real spending. Nil when the annual value is nil.', 'NAV ₹ 2,00,000: ₹ 60,000.', 'Applying 30% to gross annual value.'],
    ['c5', 'How is pre-construction interest deducted?', 'Interest up to 31 March before the year of completion or purchase, in 5 equal instalments from that year.', 'Loan 1 October 2023, built August 2026: interest to 31 March 2026.', 'Running the period up to the date of completion.'],
    ['c5', 'Which interest is allowed?', 'Payable basis, on loans to buy, build, repair, renew or rebuild, and on a fresh loan repaying them. Not interest on unpaid interest.', 'Unpaid price with interest counts as borrowed capital.', 'Allowing only interest actually paid.'],
    ['c5', 'When is interest payable abroad disallowed?', 'When tax has not been paid or deducted on it and there is no agent of the lender in India.', 'A foreign lender paid without tax deduction.', 'Disallowing all foreign loan interest.'],
    ['c6', 'Conditions for the ₹ 2,00,000 limit?', 'Optional regime; loan to acquire or construct; completed within 5 years from the end of the tax year of borrowing; lender’s certificate.', 'Otherwise the limit is ₹ 30,000.', 'Giving ₹ 2,00,000 for a repair loan.'],
    ['c6', 'How is a house property loss used?', 'Default regime: not against other heads. Optional: up to ₹ 2,00,000 against other heads; balance carried forward 8 years.', 'Loss ₹ 2,60,000: ₹ 60,000 goes forward.', 'Setting off the whole loss against salary.'],
    ['c7', 'Arrears or unrealised rent received later (s.23)?', 'Taxed in the year of receipt under this head, less 30%, even if the property has been sold.', '₹ 1,00,000 received: ₹ 70,000 taxable.', 'Taxing it in the old year.'],
    ['c8', 'How is co-owned property taxed (s.24)?', 'Not as an AOP. Let property: compute as one owner, then split by share. Self-occupied: each co-owner has nil value and a separate interest limit.', 'Two equal owners living there: each may claim up to ₹ 2,00,000.', 'Sharing one ₹ 2,00,000 limit between them.'],
    ['c8', 'Property abroad: who is taxed?', 'A resident and ordinarily resident always; a non-resident or not ordinarily resident only if the income is received in India.', 'Dubai rent of an ordinarily resident.', 'Excluding it because it is not remitted.'],
  ],
  questions: [
    mcq({
      c: 'c1', d: 'easy',
      ask: 'Gopal lets out a vacant plot of land for parking. The rent is taxed as',
      right: 'other sources or business income',
      wrong: [
        ['income from house property', 'Land treated like a building', 'There is no building, so this head does not apply.'],
        ['capital gains on the land', 'Rent confused with sale', 'Nothing has been transferred.'],
        ['exempt agricultural income', 'All land rent thought agricultural', 'The land is not used for agriculture.'],
      ],
      hint: 'Is there a building?',
      work: [['Condition', 'Building or land attached to it'], ['Result', 'A bare plot is outside']],
      why: 'Only buildings and appurtenant land are covered.',
    }),
    mcq({
      c: 'c2', d: 'easy',
      ask: 'A tenant will rent a hall only together with its fitted equipment. The combined rent is taxed',
      right: 'wholly as business or other sources',
      wrong: [
        ['wholly as house property income', 'Building treated as the main item', 'Inseparable letting takes the whole rent out of this head.'],
        ['split between the two heads', 'Separable rule applied', 'Splitting applies only when one can be let without the other.'],
        ['as house property if stated apart', 'Separate figures taken as decisive', 'Separate rents do not matter if the lettings cannot be separated.'],
      ],
      hint: 'Would the tenant take the hall alone?',
      work: [['Test', 'Inseparable'], ['Result', 'Whole rent outside house property']],
      why: 'Separability, not the billing, decides.',
    }),
    tf({
      c: 'c3', d: 'easy',
      ask: 'Municipal tax of the current year that the owner has not yet paid can be deducted from gross annual value.',
      right: false,
      reason: 'Municipal tax is deducted only in the year in which the owner actually pays it.',
      slip: ['Due basis applied', 'Interest is allowed when payable, but municipal tax only when paid.'],
      hint: 'Due or paid?',
      work: [['Rule', 'Borne by the owner and actually paid in the year']],
      why: 'The deduction follows payment.',
    }),
    calc({
      c: 'c7', d: 'easy',
      vars: { a: range(40000, 120000, 5000), u: range(10000, 30000, 2500) },
      ask: (v) => `In 2026-27 Latha received arrears of rent of ${inr(v.a)} and unrealised rent of ${inr(v.u)} of earlier years. The house was sold in 2025. What is chargeable under house property?`,
      unit: 'rupees',
      answer: (v) => (v.a + v.u) * 0.7,
      check: (v) => v.a + v.u - (v.a + v.u) * 0.3,
      wrong: [
        [(v) => v.a + v.u, '30% deduction missed', 'Section 23 allows 30% of the sum received.'],
        [() => 0, 'Sold property thought to escape tax', 'Ownership in the year of receipt is not needed.'],
        [(v) => v.a * 0.7, 'Unrealised rent left out', 'Both receipts are taxed.'],
        [(v) => v.a * 0.7 + v.u, 'Deduction only on arrears', 'The 30% applies to unrealised rent too.'],
      ],
      hint: 'Total the two, then take 30% off.',
      work: (v) => [['Total received', inr(v.a + v.u)], ['Less 30%', inr((v.a + v.u) * 0.3)], ['Chargeable', inr((v.a + v.u) * 0.7)]],
      why: 'Both are taxed in the year of receipt with a 30% deduction.',
      note: NOTE,
    }),
    calc({
      c: 'c3', d: 'medium',
      vars: { mv: range(240000, 360000, 20000), fr: range(250000, 370000, 20000), sr: range(260000, 350000, 15000), r: range(20000, 34000, 1000), k: [1, 2, 3] },
      ask: (v) => `A shop has municipal value ${inr(v.mv)}, fair rent ${inr(v.fr)} and standard rent ${inr(v.sr)}. It was let at ${inr(v.r)} a month and stood vacant for ${v.k} month(s). No rent was unrealised. Find the gross annual value.`,
      unit: 'rupees',
      answer: (v) => vacantGav(v),
      check: (v) => {
        const er = expected(v);
        const full = 12 * v.r;
        const got = full - v.k * v.r;
        return full >= er ? got : er;
      },
      wrong: [
        [(v) => Math.max(expected(v), v.r * (12 - v.k)), 'Higher figure taken without asking why rent is low', 'If vacancy alone caused the shortfall, the actual rent is the value.'],
        [(v) => Math.max(expected(v), 12 * v.r), 'Vacancy ignored', 'Rent for vacant months is not received.'],
        [(v) => (vacantGav(v) === expected(v) ? v.r * (12 - v.k) : expected(v)), 'Vacancy test applied the wrong way', 'Check whether a full year’s rent would reach the expected rent.'],
        [(v) => Math.max(v.mv, v.fr), 'Standard rent cap ignored', 'Expected rent cannot exceed the standard rent.'],
        [(v) => v.r * (12 - v.k) - v.r, 'One month too many removed', 'Count only the vacant months.'],
      ],
      hint: 'Compare a full year’s rent with the expected rent.',
      work: (v) => [
        ['Expected rent', inr(expected(v))],
        ['Actual and full-year rent', `${inr(v.r * (12 - v.k))} and ${inr(12 * v.r)}`],
        ['Gross annual value', inr(vacantGav(v))],
      ],
      why: 'Actual rent is accepted when the property would have earned the expected rent but for the vacancy.',
      note: NOTE,
    }),
    calc({
      c: 'c5', d: 'medium',
      vars: { mv: range(200000, 300000, 20000), r: range(26000, 40000, 2000), pct: [8, 10, 12], intr: range(40000, 120000, 10000) },
      ask: (v) => `A house was let all year at ${inr(v.r)} a month. Municipal value and fair rent are both ${inr(v.mv)}; there is no standard rent. The owner paid municipal tax of ${v.pct}% of municipal value. Interest on the loan to buy it was ${inr(v.intr)}. Find income from house property.`,
      unit: 'rupees',
      answer: (v) => (12 * v.r - (v.mv * v.pct) / 100) * 0.7 - v.intr,
      check: (v) => 12 * v.r - (v.mv * v.pct) / 100 - (12 * v.r - (v.mv * v.pct) / 100) * 0.3 - v.intr,
      wrong: [
        [(v) => 12 * v.r * 0.7 - (v.mv * v.pct) / 100 - v.intr, '30% taken on gross annual value', 'Deduct municipal tax first, then 30%.'],
        [(v) => 12 * v.r * 0.7 - v.intr, 'Municipal tax left out', 'Tax paid by the owner reduces the annual value.'],
        [(v) => (12 * v.r - (v.mv * v.pct) / 100) * 0.7, 'Interest left out', 'Interest on a let property is fully deductible.'],
        [(v) => (v.mv - (v.mv * v.pct) / 100) * 0.7 - v.intr, 'Municipal value used as annual value', 'The higher actual rent is the gross value.'],
      ],
      hint: 'GAV, less tax paid, less 30%, less interest.',
      work: (v) => [
        ['Gross annual value', `12 × ${inr(v.r)} = ${inr(12 * v.r)}`],
        ['Net annual value', inr(12 * v.r - (v.mv * v.pct) / 100)],
        ['Less 30%', inr((12 * v.r - (v.mv * v.pct) / 100) * 0.3)],
        ['Less interest', inr(v.intr)],
      ],
      why: 'The order is tax first, then 30% of what remains, then interest.',
      note: NOTE,
    }),
    calc({
      c: 'c6', d: 'complex',
      vars: { loan: range(1000000, 1800000, 100000), rate: [8, 9, 10], m: [4, 7, 10] },
      ask: (v) => `Nisha borrowed ${inr(v.loan)} at ${v.rate}% on 1 ${v.m === 4 ? 'April' : v.m === 7 ? 'July' : 'October'} 2024 to build a house, completed in June 2026 and self-occupied since. Nothing has been repaid and the lender’s certificate is given. Find the interest deductible for 2026-27.`,
      unit: 'rupees',
      answer: (v) => Math.min((v.loan * v.rate) / 100 + (v.loan * v.rate * (24 - (v.m - 4))) / 100 / 12 / 5, 200000),
      check: (v) => {
        const year = (v.loan * v.rate) / 100;
        const months = v.m === 4 ? 24 : v.m === 7 ? 21 : 18;
        const total = year + (year * months) / 60;
        return total > 200000 ? 200000 : total;
      },
      wrong: [
        [(v) => Math.min((v.loan * v.rate) / 100, 200000), 'Pre-construction interest left out', 'One-fifth of it is added from the year of completion.'],
        [(v) => (v.loan * v.rate) / 100 + (v.loan * v.rate * (24 - (v.m - 4))) / 100 / 12 / 5, 'Limit of ₹ 2,00,000 ignored', 'The total is capped for a self-occupied house.'],
        [(v) => Math.min((v.loan * v.rate) / 100 + (v.loan * v.rate * (24 - (v.m - 4))) / 100 / 12, 200000), 'Whole past interest taken in one year', 'It is spread over five years.'],
        [() => 30000, 'Repair limit used', 'A construction loan completed within 5 years gets the higher limit.'],
        [(v) => Math.min((v.loan * v.rate) / 100 + (v.loan * v.rate * (26 - (v.m - 4))) / 100 / 12 / 5, 200000), 'Past period run up to completion', 'It ends on 31 March 2026.'],
      ],
      hint: 'Past interest runs only to 31 March 2026.',
      work: (v) => [
        ['This year', inr((v.loan * v.rate) / 100)],
        ['Pre-construction months', String(24 - (v.m - 4))],
        ['One-fifth', inr((v.loan * v.rate * (24 - (v.m - 4))) / 100 / 12 / 5)],
        ['Allowed (cap ₹ 2,00,000)', inr(Math.min((v.loan * v.rate) / 100 + (v.loan * v.rate * (24 - (v.m - 4))) / 100 / 12 / 5, 200000))],
      ],
      why: 'Current interest plus one-fifth of earlier interest, within the limit.',
      note: OPTIONAL,
    }),
    calc({
      c: 'c6', d: 'medium',
      vars: { a: range(110000, 160000, 5000), b: range(35000, 60000, 2500) },
      ask: (v) => `Vivek has two self-occupied houses. Interest for the year is ${inr(v.a)} on a purchase loan for the first (all conditions met) and ${inr(v.b)} on a repair loan for the second. What total interest is deductible?`,
      unit: 'rupees',
      answer: (v) => Math.min(Math.min(v.a, 200000) + Math.min(v.b, 30000), 200000),
      check: (v) => {
        const first = v.a > 200000 ? 200000 : v.a;
        const second = v.b > 30000 ? 30000 : v.b;
        return first + second > 200000 ? 200000 : first + second;
      },
      wrong: [
        [(v) => Math.min(v.a + v.b, 200000), 'Repair limit of ₹ 30,000 missed', 'The repair loan is capped first.'],
        [() => 200000, 'Overall ceiling taken as the answer', 'It is a ceiling, not a fixed deduction.'],
        [(v) => v.a, 'Second house ignored', 'Its interest counts within its own limit.'],
        [() => 30000, 'Repair limit applied to both loans', 'The purchase loan has the higher limit.'],
        [(v) => v.a + v.b, 'No limits applied', 'Self-occupied interest is capped.'],
      ],
      hint: 'Cap each, then cap the total.',
      work: (v) => [
        ['First house', inr(Math.min(v.a, 200000))],
        ['Second house', inr(Math.min(v.b, 30000))],
        ['Total, not above ₹ 2,00,000', inr(Math.min(Math.min(v.a, 200000) + Math.min(v.b, 30000), 200000))],
      ],
      why: 'Each loan has its own limit and the two together have one overall limit.',
      note: OPTIONAL,
    }),
    calc({
      c: 'c8', d: 'medium',
      vars: { r: range(30000, 60000, 5000), mt: range(12000, 36000, 4000), intr: range(60000, 120000, 20000), s: [25, 40, 60] },
      ask: (v) => `A flat co-owned by Ritu (${v.s}%) and a cousin was let all year at ${inr(v.r)} a month, above its expected rent. Municipal tax paid was ${inr(v.mt)} and interest on the joint purchase loan ${inr(v.intr)}. Find Ritu’s income from house property.`,
      unit: 'rupees',
      answer: (v) => (((12 * v.r - v.mt) * 0.7 - v.intr) * v.s) / 100,
      check: (v) => {
        const nav = (12 * v.r * v.s - v.mt * v.s) / 100;
        return nav - (nav * 30) / 100 - (v.intr * v.s) / 100;
      },
      wrong: [
        [(v) => (12 * v.r - v.mt) * 0.7 - v.intr, 'Whole income given to one owner', 'Split it in the ratio of ownership.'],
        [(v) => (12 * v.r - v.mt) * 0.7 * (v.s / 100) - v.intr, 'Whole interest taken against one share', 'Interest is shared too.'],
        [(v) => ((12 * v.r * 0.7 - v.intr) * v.s) / 100, 'Municipal tax missed', 'Tax paid is deducted before the 30%.'],
        [(v) => (((12 * v.r - v.mt) * 0.7 - v.intr) * (100 - v.s)) / 100, 'Other owner’s share taken', 'Use Ritu’s percentage.'],
      ],
      hint: 'Compute the whole, then take the share.',
      work: (v) => [
        ['Net annual value', inr(12 * v.r - v.mt)],
        ['Income of the property', inr((12 * v.r - v.mt) * 0.7 - v.intr)],
        ['Share', `${v.s}% = ${inr((((12 * v.r - v.mt) * 0.7 - v.intr) * v.s) / 100)}`],
      ],
      why: 'A let property is computed once and then divided.',
      note: NOTE,
    }),
    mcq({
      c: 'c6', d: 'medium',
      ask: 'Under the default regime, a let house shows a loss of ₹ 90,000 after interest. The owner also has salary. The loss',
      right: 'cannot be set off against salary',
      wrong: [
        ['is set off against salary in full', 'Optional rule applied', 'The default regime bars set-off against another head.'],
        ['is set off up to ₹ 30,000 only', 'Interest limit used as set-off limit', '₹ 30,000 is an interest ceiling for self-occupied houses.'],
        ['is ignored as interest is not allowed', 'Let and self-occupied rules mixed', 'Interest on a let house is fully allowed.'],
      ],
      hint: 'Which regime is it?',
      work: [['Interest', 'Allowed on a let house'], ['Set-off', 'Not against other heads in the default regime']],
      why: 'The default regime keeps a house property loss within its own head.',
    }),
    tf({
      c: 'c4', d: 'medium',
      ask: 'A builder’s unsold flat held as stock and not let has nil annual value for two years from the date of the completion certificate itself.',
      right: false,
      reason: 'The two years run from the end of the financial year in which the certificate is obtained.',
      slip: ['Period counted from the certificate date', 'The law starts the period at the end of that financial year.'],
      hint: 'From which day does the period start?',
      work: [['Certificate in May 2026', 'Nil value up to 31 March 2029']],
      why: 'The relief lasts up to two years after the end of that financial year.',
    }),
    caseSet({
      c: 'c4', d: 'complex',
      facts: 'Dinesh uses three houses for the family’s own stay. Figures for 2026-27 (standard rent does not apply) are in the table. Interest is on a loan to buy House C; all conditions for the higher limit are met.',
      table: {
        head: ['₹', 'House A', 'House B', 'House C'],
        rows: [
          ['Expected rent', '3,00,000', '2,40,000', '3,60,000'],
          ['Municipal tax paid', '20,000', '10,000', '30,000'],
          ['Interest', 'Nil', 'Nil', '1,50,000'],
        ],
      },
      parts: [
        {
          ask: 'If House C is deemed let out, its income is',
          right: '₹ 81,000',
          wrong: [
            ['₹ 2,31,000', 'Interest left out', 'Interest on a deemed let-out house is allowed in full.'],
            ['₹ 72,000', '30% taken before municipal tax', 'Deduct the tax first.'],
            ['₹ 1,02,000', 'Tax not deducted', 'Net annual value is ₹ 3,30,000.'],
          ],
          why: '(3,60,000 − 30,000) × 70% − 1,50,000 = 81,000.',
          c: 'c5',
        },
        {
          ask: 'Under the default regime, which two should be self-occupied?',
          right: 'A and B, giving income of ₹ 81,000',
          wrong: [
            ['A and C, giving income of ₹ 11,000', 'Optional regime interest used', 'No interest is allowed on a self-occupied house here.'],
            ['B and C, giving income of ₹ 46,000', 'Optional regime interest used', 'No interest is allowed on a self-occupied house here.'],
            ['A and C, giving income of ₹ 1,61,000', 'Options not compared', 'A and B give a lower figure.'],
          ],
          why: 'Options: C deemed 81,000; B deemed 1,61,000; A deemed 1,96,000.',
        },
        {
          ask: 'Under the optional regime, the lowest income from the three is',
          right: '₹ 11,000, with A and C self-occupied',
          wrong: [
            ['₹ 81,000, with A and B self-occupied', 'Default choice kept', 'Self-occupied interest changes the answer.'],
            ['₹ 46,000, with B and C self-occupied', 'Only one option checked', 'A and C is lower still.'],
            ['₹ 1,61,000, with A and C self-occupied', 'Interest on House C left out', 'It is deductible from nil value up to ₹ 2,00,000.'],
          ],
          why: 'B deemed 1,61,000 less C interest 1,50,000 = 11,000.',
          c: 'c6',
        },
      ],
      hint: 'Work each house as deemed let out first: A 1,96,000, B 1,61,000, C 81,000.',
      work: [['Deemed incomes', 'A 1,96,000; B 1,61,000; C 81,000'], ['Optional, A and C self', '1,61,000 − 1,50,000']],
      why: 'The best choice can differ between the regimes.',
    }),
    caseSet({
      c: 'c3', d: 'medium',
      facts: 'Meena lived in a house from April to June 2026 and let it at ₹ 35,000 a month from July 2026 to March 2027. Municipal value is ₹ 3,60,000, fair rent ₹ 4,00,000 and standard rent ₹ 3,80,000. Municipal tax of ₹ 30,000 was paid for the year. Interest on a repair loan was ₹ 40,000 for the year.',
      parts: [
        {
          ask: 'The gross annual value is',
          right: '₹ 3,80,000',
          wrong: [
            ['₹ 3,15,000', 'Actual rent taken', 'The fall is due to own use, not vacancy.'],
            ['₹ 4,00,000', 'Standard rent cap ignored', 'Expected rent is capped at ₹ 3,80,000.'],
            ['₹ 2,85,000', 'Expected rent for nine months', 'Expected rent is taken for the whole year.'],
          ],
          why: 'Higher of expected ₹ 3,80,000 and actual ₹ 3,15,000.',
        },
        {
          ask: 'The 30% deduction is',
          right: '₹ 1,05,000',
          wrong: [
            ['₹ 1,14,000', '30% of gross value', 'Deduct municipal tax first.'],
            ['₹ 94,500', '30% of actual rent', 'Use net annual value.'],
            ['₹ 78,750', 'Restricted to nine months', 'The 30% is on the whole net annual value.'],
          ],
          why: '30% of ₹ 3,50,000.',
          c: 'c5',
        },
        {
          ask: 'Income from house property is',
          right: '₹ 2,05,000',
          wrong: [
            ['₹ 2,45,000', 'Interest left out', 'Interest is deductible.'],
            ['₹ 2,15,000', 'Interest limited to ₹ 30,000', 'The unit was let in the year, so the self-occupied limit does not apply.'],
            ['₹ 1,59,500', 'Actual rent used', 'Gross value is ₹ 3,80,000.'],
          ],
          why: '3,50,000 − 1,05,000 − 40,000.',
          c: 'c5',
        },
      ],
      hint: 'A unit let for part of a year is treated as let out.',
      work: [['NAV', '3,80,000 − 30,000 = 3,50,000'], ['Income', '3,50,000 − 1,05,000 − 40,000 = 2,05,000']],
      why: 'Expected rent for the whole year meets actual rent for the let months.',
      note: NOTE,
    }),
    long({
      c: 'c3', d: 'complex',
      ask: 'A house has municipal value ₹ 2,40,000, fair rent ₹ 2,70,000 and standard rent ₹ 2,64,000. It was let at ₹ 25,000 a month, vacant for 1 month, and 1 month’s rent was unrealised (Rule 21 conditions met). Municipal tax of ₹ 30,000 was due, of which the owner paid ₹ 24,000. Interest for the year is ₹ 90,000 and pre-construction interest totals ₹ 1,50,000 (first instalment this year). Compute the income.',
      steps: [
        ['Expected rent: higher of 2,40,000 and 2,70,000, capped at ₹ 2,64,000', 1],
        ['Actual rent: 25,000 × 11 − 25,000 = ₹ 2,50,000', 1],
        ['A full year’s let (2,75,000 after the unpaid month) would exceed expected rent, so vacancy explains the fall: GAV ₹ 2,50,000', 2],
        ['Net annual value: 2,50,000 − 24,000 = ₹ 2,26,000', 1],
        ['30% = ₹ 67,800; interest 90,000 + 30,000 = ₹ 1,20,000', 2],
        ['Income from house property = ₹ 38,200', 1],
      ],
      hint: 'Unrealised rent first, then the vacancy test.',
      work: [['Check', '2,26,000 − 67,800 − 1,20,000 = 38,200']],
      why: 'Each adjustment has its own place in the order of working.',
      note: NOTE,
    }),
    long({
      c: 'c1', d: 'medium',
      ask: 'Explain when a person who is not the registered owner of a house is still treated as its owner for this head.',
      steps: [
        ['Transferor to a spouse without adequate consideration, except under an agreement to live apart', 1],
        ['Transferor to a minor child without adequate consideration, except a married minor daughter', 1],
        ['Holder of an impartible estate', 1],
        ['Member of a co-operative society or company allotted a building under a house building scheme', 1],
        ['Buyer in possession in part performance of a contract of the kind in s.53A of the Transfer of Property Act', 1],
        ['Person with rights by a lease of 12 years or more, or an arrangement giving enjoyment; not leases up to one year or month to month', 1],
      ],
      hint: 'Think of family transfers, society flats and possession without a deed.',
      work: [['Section', '25: deemed owners']],
      why: 'The law follows the real enjoyment of the property and stops family transfers from moving income.',
    }),
    calc({
      c: 'c4', d: 'complex',
      vars: { r: range(14000, 22000, 2000), t: range(12000, 30000, 6000), i: range(60000, 90000, 10000), s: [40, 50, 60] },
      ask: (v) => `Omkar lives in one portion of a house and lets the other portion, ${v.s}% of the area, all year at ${inr(v.r)} a month, above that portion’s expected rent. Municipal tax paid for the whole house was ${inr(v.t)} and interest on the loan to buy it was ${inr(v.i)}. Omkar is in the default regime. Find income from house property.`,
      unit: 'rupees',
      answer: (v) => ((12 * v.r * 100 - v.t * v.s) * 7) / 1000 - (v.i * v.s) / 100,
      check: (v) => {
        const share = v.s / 100;
        const nav = 12 * v.r - v.t * share;
        return nav - nav * 0.3 - v.i * share;
      },
      wrong: [
        [(v) => ((12 * v.r * 100 - v.t * v.s) * 7) / 1000 - v.i, 'Interest on the self-occupied portion deducted too', 'In the default regime no interest is allowed on a self-occupied portion.'],
        [(v) => ((12 * v.r - v.t) * 7) / 10 - (v.i * v.s) / 100, 'Whole municipal tax deducted', 'Only the let portion’s share of the tax is deducted.'],
        [(v) => ((12 * v.r * 100 - v.t * v.s) * 7) / 1000, 'Interest left out', 'The let portion’s share of interest is deductible in full.'],
        [(v) => (12 * v.r * 7) / 10 - (v.i * v.s) / 100, 'Municipal tax missed', 'The let portion’s share of tax paid comes off before the 30%.'],
      ],
      hint: 'Treat the two portions as two properties and share the common costs by area.',
      work: (v) => [
        ['Net annual value, let portion', `${inr(12 * v.r)} − ${v.s}% of ${inr(v.t)} = ${inr(12 * v.r - (v.t * v.s) / 100)}`],
        ['Less 30%', inr(((12 * v.r * 100 - v.t * v.s) * 3) / 1000)],
        ['Less interest', `${v.s}% of ${inr(v.i)} = ${inr((v.i * v.s) / 100)}`],
        ['Self-occupied portion', 'Nil value and no interest in the default regime'],
      ],
      why: 'A let portion and a self-occupied portion are computed separately, with common figures shared by area.',
      note: NOTE,
    }),
  ],
  glossary: [
    ['Annual value', 'The yearly figure a property is taken to earn, after municipal tax.'],
    ['Municipal value', 'The value the local body uses to levy property tax.'],
    ['Fair rent', 'The rent a similar property in the area would fetch.'],
    ['Standard rent', 'The highest rent allowed under a rent control law.'],
    ['Unrealised rent', 'Rent due that the owner could not collect.'],
    ['Deemed let out', 'A house taxed as if let, though it is not.'],
    ['Pre-construction interest', 'Interest for the period before the tax year of purchase or completion, ending on 31 March.'],
    ['Composite rent', 'One payment covering a building together with services or other assets.'],
  ],
});
