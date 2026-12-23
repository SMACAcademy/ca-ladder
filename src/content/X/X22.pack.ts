import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

const LAW = 'Answer under the Customs Tariff Act, 1975 as it stands for the May 2027 exam; rates are given in the question.';
const IGNORE = 'Social welfare surcharge is 10% of basic customs duty. Ignore compensation cess and agriculture cess. Round to the nearest rupee.';

export const { pack, templates } = defineGuide('X22', {
  summary: 'Compute basic duty, surcharge and IGST on imports, and apply safeguard, countervailing and anti-dumping duties.',
  under: LAW,
  concepts: [
    { id: 'c1', title: 'Basic customs duty and preference', oneLiner: 'The First Schedule gives the standard and preferential rates on imports; preference must be claimed and proved.', links: ['c2'] },
    { id: 'c2', title: 'Integrated tax on imports', oneLiner: 'IGST is charged on assessable value plus customs duties, at the rate for like goods in India.', links: ['c1', 'c3'] },
    { id: 'c3', title: 'Surcharge and agriculture cess', oneLiner: 'Social welfare surcharge is 10% of basic duty and like sums; some notified goods also bear agriculture cess.', links: ['c2'] },
    { id: 'c4', title: 'Additional duties and emergency powers', oneLiner: 'Excise-equal duty on a few goods, and power to raise export or import duty urgently.', links: ['c1'] },
    { id: 'c5', title: 'Safeguard measures', oneLiner: 'Used when a surge in imports seriously injures domestic industry, for 4 years, up to 10.', links: ['c6'] },
    { id: 'c6', title: 'Countervailing duty on subsidies', oneLiner: 'Not more than the foreign subsidy, for 5 years, extendable by up to 5.', links: ['c7'] },
    { id: 'c7', title: 'Anti-dumping duty', oneLiner: 'The lower of the dumping margin and the injury margin, for 5 years, extendable.', links: ['c6'] },
    { id: 'c8', title: 'Common limits and appeal', oneLiner: 'No double levy for one wrong; material injury must be shown; appeal lies to the CESTAT.', links: ['c6', 'c7'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'Imagine a toll gate with several counters. Every truck pays the **basic fee**. Then a small **surcharge** on the fee. Then the same **tax that shops in the country pay** on such goods. A few trucks also meet a special counter: a foreign seller is selling too cheaply, or a foreign government is paying for them, or too many are arriving at once.\n\nCustoms duty works the same way. The order of the counters matters, because each later figure is worked on the earlier ones.',
    },
    {
      type: 'table',
      table: {
        caption: 'The trade remedies compared',
        head: ['Point', 'Safeguard', 'Countervailing', 'Anti-dumping'],
        rows: [
          ['Trigger', 'Surge in imports, serious injury', 'Foreign subsidy', 'Price below normal value'],
          ['Ceiling', 'As the measure sets', 'Amount of subsidy', 'Margin of dumping, limited by injury margin'],
          ['Duration', '4 years, total up to 10', '5 years, extension up to 5', '5 years, extension up to 5'],
          ['Provisional', 'Up to 200 days', 'Pending the finding', 'Pending the finding'],
          ['EOU or SEZ unit', 'Not applied unless stated or cleared into India', 'Same', 'Same'],
        ],
      },
    },
    {
      type: 'example',
      title: 'Duty on an import, step by step',
      md: 'Assessable value ₹ 6,00,000, basic duty 15%, IGST 18%.\n\nBasic duty = ₹ 90,000. Surcharge 10% of it = ₹ 9,000. Value for IGST = 6,00,000 + 90,000 + 9,000 = ₹ 6,99,000. IGST = **₹ 1,25,820**. Total duty = 90,000 + 9,000 + 1,25,820 = **₹ 2,24,820**.\n\nIf anti-dumping duty of ₹ 50,000 applied, it would join the IGST value but not the surcharge base.',
    },
    {
      type: 'steps',
      title: 'The order of computation',
      steps: [
        { title: 'Assessable value', md: 'Start with the value under section 14.' },
        { title: 'Basic duty', md: 'Apply the standard rate, or the preferential rate if claimed and proved.' },
        { title: 'Surcharge', md: '10% of basic duty. Leave out safeguard, countervailing and anti-dumping duty.' },
        { title: 'Special duties', md: 'Add any safeguard, countervailing or anti-dumping duty.' },
        { title: 'IGST', md: 'Charge it on the value plus all the duties above.' },
        { title: 'Total', md: 'Add the duties and IGST; do not add the value itself.' },
      ],
    },
    { type: 'why', md: 'Basic duty raises revenue and protects industry. IGST puts imports on the same footing as local goods. Special duties answer unfair or sudden trade that the normal rate cannot handle.' },
  ],
  cards: [
    ['c1', 'Where are import and export rates set?', 'First Schedule for import, Second Schedule for export; classification is at 8 digits, aligned to the Harmonised System at 6.', 'Few goods carry export duty.', 'Looking for export rates in the First Schedule.'],
    ['c1', 'Conditions for a preferential rate?', 'Claim it at import, claim origin in the area, the area is notified, and origin follows the rules.', 'Goods from a notified trade partner.', 'Claiming it later without proof of origin.'],
    ['c2', 'What is the value for IGST on import?', 'Assessable value plus basic duty and any sum chargeable like a customs duty, excluding IGST and compensation cess.', 'Surcharge and safeguard duty are included.', 'Charging IGST only on the assessable value.'],
    ['c2', 'Value for IGST when warehoused goods are sold before clearance?', 'Higher of the value under section 3(8) and the sale value; with several sales, the last one.', 'Assessed ₹ 5 lakh, sold at ₹ 6 lakh: ₹ 6 lakh.', 'Using the first sale.'],
    ['c2', 'Who can take credit of IGST paid on import?', 'A registered importer using goods for manufacture or trading, as input tax credit under GST.', 'A trader takes credit of IGST at the port.', 'Claiming credit of basic duty too.'],
    ['c3', 'Social welfare surcharge: rate and base?', '10% of basic duty and like sums; excludes safeguard, countervailing and anti-dumping duty and the surcharge itself.', 'Basic ₹ 40,000: surcharge ₹ 4,000.', 'Charging it on the assessable value.'],
    ['c3', 'What is AIDC?', 'A cess on notified imports to finance farm infrastructure, valued like customs duty.', 'Gold and silver are among notified items.', 'Assuming it applies to all goods.'],
    ['c4', 'What does the additional duty under section 3(1) equal?', 'The excise duty on a like Indian article; now mainly petroleum and tobacco goods.', 'Imported tobacco products.', 'Applying it to all imports.'],
    ['c4', 'Ceiling for the special additional duty under section 3(5)?', '4% of the value, to balance local sales taxes.', 'Now of very limited use under GST.', 'Treating it as 4% of the duty.'],
    ['c4', 'Difference between section 8 and 8A emergency powers?', 'Section 8 raises export duty even on goods not in the schedule; 8A raises import duty only on scheduled goods.', 'Milk powder exports restricted by duty.', 'Using 8A for unlisted goods.'],
    ['c5', 'When may safeguard measures be imposed?', 'After inquiry, on increased imports causing or threatening serious injury to domestic industry: duty, tariff-rate quota or other measures.', 'A surge in a metal product.', 'Using it for low price alone.'],
    ['c5', 'Which developing country imports are spared?', 'A country with share up to 3%; several such countries together up to 9%.', 'Country share 2.5%: spared.', 'Sparing a country with 5% share.'],
    ['c5', 'Duration of safeguard measures?', '4 years, extendable to a total of 10; provisional measures up to 200 days.', 'Refunded if final finding is negative.', 'Adding 10 years on top of 4.'],
    ['c6', 'When does a subsidy draw countervailing duty?', 'If it relates to export performance, to use of domestic goods over imports, or goes to a limited number of persons.', 'A grant only for exporters.', 'Levying on a general subsidy.'],
    ['c6', 'How far back may countervailing or anti-dumping duty go?', 'Not beyond 90 days from the notification, in cases of massive imports and serious injury.', 'A flood of dumped goods before the notice.', 'Going back to the start of inquiry.'],
    ['c7', 'What is the dumping margin and the duty?', 'Normal value less export price; duty is the lower of this margin and the injury margin.', 'Dumping 30, injury 22: duty 22.', 'Taking the higher figure.'],
    ['c7', 'When may an export price be constructed?', 'When there is none or it is unreliable, from the first resale to an independent buyer or another reasonable basis.', 'Related exporter and importer.', 'Using the invoice between related firms.'],
    ['c7', 'What if anti-dumping duty paid is more than the actual margin?', 'The importer who proves it gets the excess refunded under s.9AA. Excess provisional duty is refunded under s.9A(2).', 'Duty paid 40 a unit, actual margin 32: refund 8.', 'Using s.9AA for provisional duty.'],
    ['c7', 'What is circumvention and absorption?', 'Avoiding the duty by changing description, form or origin; or cutting the export price so the duty has no effect.', 'Importing parts to assemble.', 'Thinking no remedy exists.'],
    ['c8', 'What does section 9B forbid?', 'Both countervailing and anti-dumping duty for the same situation; duties only for tax refunds or exemptions at origin.', 'One remedy for one wrong.', 'Adding both on one dumping.'],
    ['c8', 'Appeal against a dumping or subsidy determination?', 'To the CESTAT within 90 days, fee ₹ 15,000; heard by a Special Bench.', 'An exporter’s or importer’s appeal.', 'Appealing to the High Court first.'],
  ],
  questions: [
    mcq({
      c: 'c1', d: 'medium',
      ask: 'Leela imports goods from a notified preferential area but makes no claim for the lower rate and gives no proof of origin at import. Which rate applies?',
      right: 'The standard rate of basic customs duty',
      wrong: [
        ['The preferential rate, as the area is notified', 'Notification alone taken as enough', 'The importer must claim the rate and show origin.'],
        ['The average of the standard and lower rates', 'A middle rate invented', 'The law gives one rate or the other.'],
        ['No basic duty, as a trade agreement exists', 'Agreement read as full exemption', 'Preference lowers duty only on the stated conditions.'],
      ],
      hint: 'Who has to act to get the lower rate?',
      work: [['Conditions', 'Claim at import, claim origin, notified area, origin rules met']],
      why: 'If the importer does not meet the conditions, the standard rate applies.',
    }),
    calc({
      c: 'c3', d: 'easy',
      vars: { value: range(300000, 2000000, 100000), bcd: [7.5, 10, 15, 20] },
      ask: (v) => `Goods of assessable value ${inr(v.value)} are imported. Basic customs duty is ${v.bcd}%. What is the social welfare surcharge?`,
      unit: 'rupees',
      answer: (v) => (v.value * v.bcd) / 1000,
      check: (v) => ((v.value * v.bcd) / 100) * 0.1,
      wrong: [
        [(v) => v.value / 10, 'Surcharge on the value', 'The surcharge is on the duty, not on the value.'],
        [(v) => (v.value * v.bcd) / 100, 'Basic duty given', 'The surcharge is 10% of that duty.'],
        [(v) => ((v.value + (v.value * v.bcd) / 100) * 10) / 100, 'Value and duty taken together', 'Only the duty forms the base.'],
        [(v) => (v.value * v.bcd * 3) / 10000, 'A rate of 3% used', 'The rate is 10%.'],
      ],
      hint: 'It is a percentage of a duty.',
      work: (v) => [['Basic duty', inr((v.value * v.bcd) / 100)], ['Surcharge', `10% of ${inr((v.value * v.bcd) / 100)}`]],
      why: 'The surcharge is 10% of basic customs duty.',
      note: IGNORE,
    }),
    mcq({
      c: 'c4', d: 'easy',
      ask: 'On which imports does the excise-equal additional duty mainly apply today?',
      right: 'Petroleum products and tobacco goods',
      wrong: [
        ['All goods that bear IGST on import', 'IGST and excise-equal duty confused', 'Most goods moved to GST and no longer face it.'],
        ['Services received from abroad', 'Services treated as goods', 'Customs applies to goods.'],
        ['Only goods brought by passengers', 'Baggage confused with this duty', 'Baggage has its own rate.'],
      ],
      hint: 'Where does excise still survive?',
      work: [['Rule', 'Excise remains on a few goods']],
      why: 'Excise survives mainly on petroleum and tobacco goods, so the matching duty does too.',
    }),
    tf({
      c: 'c5', d: 'easy',
      ask: 'Safeguard measures can be continued for up to 14 years in all.',
      right: false,
      reason: 'They run 4 years and may be extended, but the total period cannot exceed 10 years.',
      slip: ['4 years added to 10', 'The limit of 10 years includes the first 4.'],
      hint: 'Is the 10 years on top of the first period?',
      work: [['Rule', 'Total not above 10 years']],
      why: 'The cap is a total of 10 years.',
    }),
    mcq({
      c: 'c8', d: 'easy',
      ask: 'Within what time is an appeal filed against a finding of dumping?',
      right: '90 days of the determination',
      wrong: [
        ['3 months from communication', 'GST appeal period used', 'This appeal has its own 90 day limit.'],
        ['180 days from the determination', 'High Court period used', 'The limit is 90 days.'],
        ['30 days from the notification', 'Advance ruling period used', 'The limit is 90 days.'],
      ],
      hint: 'The CESTAT limit for these findings.',
      work: [['Rule', 'Section 9C']],
      why: 'The appeal to the CESTAT is due in 90 days, with delay condonable for sufficient cause.',
    }),
    calc({
      c: 'c2', d: 'medium',
      vars: { value: range(400000, 2000000, 100000), bcd: [10, 15, 20], igst: [5, 18, 40] },
      ask: (v) => `Assessable value is ${inr(v.value)}. Basic customs duty is ${v.bcd}% and IGST ${v.igst}%. Find the total customs duty and IGST payable.`,
      unit: 'rupees',
      answer: (v) => {
        const b = (v.value * v.bcd) / 100;
        const s = b / 10;
        return b + s + ((v.value + b + s) * v.igst) / 100;
      },
      check: (v) => v.value * ((1 + (v.bcd * 1.1) / 100) * (1 + v.igst / 100) - 1),
      wrong: [
        [(v) => { const b = (v.value * v.bcd) / 100; return b * 1.1 + (v.value * v.igst) / 100; }, 'IGST on assessable value only', 'IGST is charged on value plus duties.'],
        [(v) => { const b = (v.value * v.bcd) / 100; return b + ((v.value + b) * v.igst) / 100; }, 'Surcharge left out', 'Surcharge of 10% applies to the basic duty.'],
        [(v) => (v.value * (v.bcd + v.igst)) / 100, 'Rates simply added', 'Each step builds on the one before.'],
        [(v) => { const b = (v.value * v.bcd) / 100; const s = b / 10; return v.value + b + s + ((v.value + b + s) * v.igst) / 100; }, 'Value added to the total', 'The value of goods is not duty.'],
      ],
      hint: ['Basic duty, then surcharge.', 'IGST goes on value plus both.'],
      work: (v) => {
        const b = (v.value * v.bcd) / 100;
        return [['Duty', `${inr(b)} + ${inr(b / 10)} surcharge`], ['IGST', `${v.igst}% of ${inr(v.value + b + b / 10)}`], ['Total', inr(b + b / 10 + ((v.value + b + b / 10) * v.igst) / 100)]];
      },
      why: 'Surcharge sits on basic duty; IGST sits on value plus both.',
      note: IGNORE,
    }),
    calc({
      c: 'c7', d: 'medium',
      vars: { normal: range(400, 900, 20), exp: range(250, 700, 10), injury: range(60, 260, 10), qty: range(1000, 4000, 500) },
      when: (v) => v.normal - v.exp > 40 && v.normal - v.exp < 300 && v.normal - v.exp !== v.injury,
      ask: (v) => `For an imported chemical, normal value is ${inr(v.normal)} a unit, export price is ${inr(v.exp)} a unit and injury margin is ${inr(v.injury)} a unit. ${v.qty.toLocaleString('en-IN')} units are imported. What anti-dumping duty applies?`,
      unit: 'rupees',
      answer: (v) => Math.min(v.normal - v.exp, v.injury) * v.qty,
      check: (v) => (v.normal - v.exp < v.injury ? (v.normal - v.exp) * v.qty : v.injury * v.qty),
      wrong: [
        [(v) => Math.max(v.normal - v.exp, v.injury) * v.qty, 'Higher margin taken', 'The duty is the lower of the two margins.'],
        [(v) => v.injury * v.qty + (v.normal - v.exp) * v.qty, 'Margins added together', 'Only one of them, the lower, is used.'],
        [(v) => v.normal * v.qty, 'Normal value taken as duty', 'The margin is a difference of prices.'],
        [(v) => Math.abs(v.injury - (v.normal - v.exp)) * v.qty, 'Difference of the two margins', 'The duty equals the smaller margin itself.'],
      ],
      hint: 'First find the dumping margin, then compare.',
      work: (v) => [['Dumping margin', `${inr(v.normal)} − ${inr(v.exp)} = ${inr(v.normal - v.exp)}`], ['Lower', inr(Math.min(v.normal - v.exp, v.injury))], ['Duty', `× ${v.qty.toLocaleString('en-IN')} units`]],
      why: 'Anti-dumping duty is limited to the lower of dumping and injury margins.',
      note: LAW,
    }),
    calc({
      c: 'c7', d: 'medium', as: 'numeric',
      vars: { exp: [250, 400, 500, 800, 1000], pct: [12, 16, 20, 24, 30] },
      ask: (v) => `The export price of a product is ${inr(v.exp)} and its normal value is ${inr(v.exp + (v.exp * v.pct) / 100)}. State the margin of dumping as a percentage of the export price.`,
      unit: 'percent',
      dp: 2,
      answer: (v) => (((v.exp * v.pct) / 100) / v.exp) * 100,
      check: (v) => ((v.exp + (v.exp * v.pct) / 100) / v.exp - 1) * 100,
      wrong: [
        [(v) => (((v.exp * v.pct) / 100) / (v.exp + (v.exp * v.pct) / 100)) * 100, 'Divided by normal value', 'The margin is expressed on the export price.'],
        [(v) => (v.exp * v.pct) / 100, 'Margin in rupees given', 'A percentage is asked.'],
        [(v) => 100 + v.pct, 'Ratio of prices given', 'Take the difference before dividing.'],
      ],
      hint: 'Difference divided by export price.',
      work: (v) => [['Margin', inr((v.exp * v.pct) / 100)], ['Percentage', `÷ ${inr(v.exp)} × 100 = ${v.pct}%`]],
      why: 'The margin of dumping is normally shown as a percentage of export price.',
      note: 'Give the answer to two decimal places.',
    }),
    calc({
      c: 'c5', d: 'complex',
      vars: { value: range(600000, 2400000, 200000), sg: [15, 20, 25], bcd: [10, 15], share: [5, 6, 8, 12] },
      ask: (v) => `Goods of assessable value ${inr(v.value)} are imported from a developing country whose share of India’s imports of the item is ${v.share}%. Basic duty is ${v.bcd}%, safeguard duty is ${v.sg}% of assessable value and IGST is 18%. Find the total of all duties and IGST.`,
      unit: 'rupees',
      answer: (v) => {
        const b = (v.value * v.bcd) / 100;
        const s = b / 10;
        const g = (v.value * v.sg) / 100;
        return b + s + g + ((v.value + b + s + g) * 18) / 100;
      },
      check: (v) => {
        const extra = v.value * ((v.bcd * 1.1 + v.sg) / 100);
        return extra + (v.value + extra) * 0.18;
      },
      wrong: [
        [(v) => { const b = (v.value * v.bcd) / 100; const s = b / 10; return b + s + (v.value + b + s) * 0.18; }, 'Safeguard duty dropped as a developing country', 'The spare limit is 3%; this share is higher.'],
        [(v) => { const b = (v.value * v.bcd) / 100; const g = (v.value * v.sg) / 100; const s = (b + g) / 10; return b + s + g + (v.value + b + s + g) * 0.18; }, 'Surcharge charged on safeguard duty', 'Safeguard duty is left out of the surcharge base.'],
        [(v) => { const b = (v.value * v.bcd) / 100; const s = b / 10; const g = (v.value * v.sg) / 100; return b + s + g + (v.value + b + s) * 0.18; }, 'Safeguard duty left out of IGST value', 'IGST is charged on value plus safeguard duty as well.'],
      ],
      hint: ['Is the share above 3%?', 'Surcharge ignores safeguard duty, IGST includes it.'],
      work: (v) => {
        const b = (v.value * v.bcd) / 100;
        const g = (v.value * v.sg) / 100;
        return [['Safeguard applies', `Share ${v.share}% is above 3%`], ['Duties', `${inr(b)} + ${inr(b / 10)} + ${inr(g)}`], ['IGST', `18% of ${inr(v.value + b + b / 10 + g)}`]];
      },
      why: 'Safeguard duty is in the IGST value but not in the surcharge base.',
      note: IGNORE,
    }),
    mcq({
      c: 'c2', d: 'medium',
      ask: 'Warehoused goods assessed at ₹ 7,00,000 for IGST are sold to Ravi for ₹ 7,80,000, then by Ravi to Sona for ₹ 7,50,000, before clearance. Which value is used for IGST?',
      right: '₹ 7,50,000',
      wrong: [
        ['₹ 7,80,000', 'Highest sale price used', 'With several sales, the last transaction value is used.'],
        ['₹ 7,00,000', 'Assessed value kept', 'The higher of assessed and sale value applies.'],
        ['₹ 15,30,000', 'Sale values added', 'Only one sale value is compared.'],
      ],
      hint: 'Take the last sale, then compare with the assessed value.',
      work: [['Last sale', '₹ 7,50,000'], ['Compare', 'Higher than ₹ 7,00,000']],
      why: 'The last transaction value is compared with the value under section 3(8), and the higher is used.',
    }),
    mcq({
      c: 'c6', d: 'medium',
      ask: 'Which subsidy can attract countervailing duty?',
      right: 'A grant given only to firms that export',
      wrong: [
        ['A power tariff relief open to every firm', 'Any state help thought to count', 'A general subsidy is not caught.'],
        ['A refund of tax on inputs at the origin', 'Tax refund treated as subsidy', 'Refund of duties borne by like goods is not a ground.'],
        ['A price cut a private firm offers on its own', 'Private discount treated as subsidy', 'There must be a contribution or support by a government.'],
      ],
      hint: 'Export performance is one of three tests.',
      work: [['Test', 'Linked to export, domestic use, or limited persons']],
      why: 'Subsidies tied to export performance can be countervailed.',
    }),
    caseSet({
      c: 'c7', d: 'complex',
      facts: 'An Indian maker of a resin complains that a foreign exporter sells into India below the price it charges at home. After inquiry, the normal value is ₹ 1,200 a unit and export price ₹ 900. The landed value is ₹ 990 and the non-injurious price of the Indian industry is ₹ 1,150. A foreign government subsidy is also alleged for the same low price.',
      parts: [
        {
          ask: 'What is the margin of dumping per unit?',
          right: '₹ 300',
          wrong: [
            ['₹ 160', 'Injury margin given', 'That compares the non-injurious price with the landed value.'],
            ['₹ 210', 'Landed value used for export price', 'Dumping compares export price with normal value.'],
            ['₹ 250', 'Non-injurious price used', 'That price serves the injury margin.'],
          ],
          why: '₹ 1,200 − ₹ 900 = ₹ 300.',
        },
        {
          ask: 'What anti-dumping duty per unit may be imposed?',
          right: '₹ 160',
          wrong: [
            ['₹ 300', 'Higher margin taken', 'The duty is limited to the lower margin.'],
            ['₹ 460', 'Both margins added', 'Only the lower one counts.'],
            ['₹ 140', 'Difference of the margins', 'The duty equals the lower margin itself.'],
          ],
          why: 'Lower of the dumping margin of ₹ 300 and injury margin of ₹ 160 (₹ 1,150 − ₹ 990).',
        },
        {
          ask: 'Can countervailing duty also be imposed for the same low price?',
          right: 'No, not for the same situation',
          wrong: [
            ['Yes, as the two laws are separate', 'Separate sections assumed to stack', 'Section 9B bars both for the same situation.'],
            ['Yes, up to the subsidy in full', 'Ceiling read as a right', 'The bar comes first.'],
            ['Only if the exporter agrees to it', 'Consent thought relevant', 'No consent rule exists.'],
          ],
          why: 'Section 9B forbids both duties for one situation.',
          c: 'c8',
        },
      ],
      hint: 'Two margins, then the bar on double levy.',
      work: [['Dumping', '1,200 − 900 = 300'], ['Injury', '1,150 − 990 = 160']],
      why: 'The remedy is only as large as needed.',
    }),
    caseSet({
      c: 'c5', d: 'medium',
      facts: 'Imports of a metal fitting have risen sharply. Country A, a developing country, supplies 2.6% of imports; country B, also developing, supplies 2.4%; country C, developing, 2.8%. Country D, developing, supplies 14%. A safeguard inquiry finds serious injury to the Indian makers.',
      parts: [
        {
          ask: 'Are countries A, B and C spared together?',
          right: 'Yes, their 7.8% total is within 9%',
          wrong: [
            ['No, because together they exceed 3%', 'Single country limit applied to the group', 'The group limit is 9%.'],
            ['No, developing countries are never spared', 'Relief thought not to exist', 'The law spares small suppliers.'],
            ['Yes, all developing countries are spared', 'Relief thought automatic', 'Only those within the limits.'],
          ],
          why: 'Each is up to 3% and together 7.8%, below 9%.',
        },
        {
          ask: 'Is country D spared?',
          right: 'No, its share is above 3%',
          wrong: [
            ['Yes, as D is a developing country', 'Status taken as enough', 'The share test must also be met.'],
            ['Yes, up to 9% of its share', 'Group limit given to one country', 'The 9% is for several small ones.'],
            ['No, developing countries get no relief', 'Relief denied wholly', 'Small suppliers are spared.'],
          ],
          why: 'D’s 14% exceeds the 3% limit.',
        },
        {
          ask: 'For how long may the measure first run?',
          right: '4 years',
          wrong: [
            ['10 years', 'Total limit taken as first term', 'Ten years includes extensions.'],
            ['5 years', 'Anti-dumping term used', 'That term is for other duties.'],
            ['200 days', 'Provisional limit used', 'That is for provisional measures.'],
          ],
          why: 'The first period is 4 years, extendable to a total of 10.',
        },
      ],
      hint: 'Check single shares, then the combined share.',
      work: [['Group', '2.6 + 2.4 + 2.8 = 7.8%'], ['D', '14% above 3%']],
      why: 'Relief protects only small developing suppliers.',
    }),
    long({
      c: 'c7', d: 'complex',
      ask: 'Explain how anti-dumping duty is levied, its limit, provisional duty, retrospective levy and duration.',
      steps: [
        ['It applies where goods are exported to India below normal value and cause or threaten material injury to domestic industry', 1],
        ['Duty not above the margin of dumping; the lower of dumping and injury margin is applied', 1],
        ['Provisional duty may be levied on estimates pending the final finding, with refund of any excess', 1],
        ['Retrospective levy where there is a history or awareness of dumping and massive imports, not beyond 90 days before notification', 2],
        ['It lapses after 5 years unless extended after review by up to 5 years; it may continue for up to 1 year pending a review', 1],
      ],
      hint: 'Trigger, ceiling, provisional, retrospective, life.',
      work: [['Section', '9A of the Customs Tariff Act']],
      why: 'Each step keeps the duty tied to proven injury.',
    }),
    long({
      c: 'c2', d: 'medium',
      ask: 'Compute, step by step, the duty on goods of assessable value ₹ 8,00,000 with basic duty 20%, safeguard duty 10% of assessable value and IGST 18%. Explain what goes into the IGST value.',
      steps: [
        ['Basic customs duty 20% of ₹ 8,00,000 = ₹ 1,60,000', 1],
        ['Surcharge 10% of basic duty = ₹ 16,000; safeguard duty is left out of its base', 1],
        ['Safeguard duty 10% of ₹ 8,00,000 = ₹ 80,000', 1],
        ['IGST value = 8,00,000 + 1,60,000 + 16,000 + 80,000 = ₹ 10,56,000; IGST = ₹ 1,90,080', 2],
        ['Total payable = 1,60,000 + 16,000 + 80,000 + 1,90,080 = ₹ 4,46,080', 1],
      ],
      hint: 'Surcharge and IGST use different bases.',
      work: [['Order', 'Basic, surcharge, safeguard, IGST']],
      why: 'IGST is charged on all duties, but surcharge only on basic duty.',
      note: IGNORE,
    }),
    mcq({
      c: 'c4', d: 'medium',
      ask: 'The Government wants to act at once on two items: put an export duty on a grain that is not in the Second Schedule, and raise the import duty on a toy that is in the First Schedule. What can it do by notification?',
      right: 'Do both under its emergency powers',
      wrong: [
        ['Only the toy, as the grain is not scheduled', 'Schedule condition applied to export duty', 'Section 8 covers export goods whether listed or not.'],
        ['Only the grain, as import rates need an Act', 'Import power missed', 'Section 8A lets it raise import duty on listed goods.'],
        ['Neither, as only Parliament may fix rates', 'Emergency powers missed', 'Parliament has given this limited power by law.'],
      ],
      hint: 'Check the schedule condition for each power.',
      work: [['Grain', 'Section 8: listed or not'], ['Toy', 'Section 8A: must be in the First Schedule']],
      why: 'Section 8 reaches unlisted export goods; section 8A raises import duty only on listed goods.',
    }),
    mcq({
      c: 'c7', d: 'medium',
      ask: 'A notification of 10 September 2027 imposes anti-dumping duty. The conditions for charging it for past imports are met, and there was no provisional duty. What is the earliest date from which it can apply?',
      right: '12 June 2027',
      wrong: [
        ['10 June 2027', '90 days read as three calendar months', 'The limit is stated in days.'],
        ['10 March 2027', 'A limit of six months used', 'The limit is 90 days.'],
        ['10 September 2027', 'Past levy thought impossible', 'The law allows it in cases of massive dumping.'],
      ],
      hint: 'Count 90 days back.',
      work: [['Back to 31 August', '10 days'], ['Back to 30 June', '10 + 31 + 31 = 72 days'], ['18 more days', '12 June 2027']],
      why: 'A past levy cannot go back more than 90 days from the notification.',
    }),
    calc({
      c: 'c5', d: 'medium',
      vars: { qty: range(2000, 6000, 500), rate: [30, 40, 60, 75], part: [20, 25, 30, 40] },
      ask: (v) => `An export oriented undertaking imports ${v.qty.toLocaleString('en-IN')} units of a fitting. Safeguard duty on it is ${inr(v.rate)} a unit, and the notification says nothing about such undertakings. It sells ${((v.qty * v.part) / 100).toLocaleString('en-IN')} units as such in India and uses the rest in goods that it exports. How much safeguard duty is payable?`,
      unit: 'rupees',
      answer: (v) => ((v.qty * v.part) / 100) * v.rate,
      check: (v) => v.qty * v.rate - v.qty * v.rate * (1 - v.part / 100),
      wrong: [
        [(v) => v.qty * v.rate, 'Duty charged on the whole import', 'Units used for export stay free of the duty.'],
        [() => 0, 'Full exemption assumed', 'The relief is lost on units cleared into India.'],
        [(v) => ((v.qty * (100 - v.part)) / 100) * v.rate, 'Duty charged on the exported part', 'It is the part cleared into India that bears the duty.'],
      ],
      hint: 'Which units ended up in India?',
      work: (v) => [['Units cleared into India', ((v.qty * v.part) / 100).toLocaleString('en-IN')], ['Duty', `× ${inr(v.rate)} = ${inr(((v.qty * v.part) / 100) * v.rate)}`]],
      why: 'For an export oriented undertaking, safeguard duty applies only to the part cleared into India, as such or in goods.',
      note: LAW,
    }),
  ],
  glossary: [
    ['Assessable value', 'The value on which customs duty is computed.'],
    ['Preferential rate', 'A lower rate for goods from a notified trade partner.'],
    ['Surcharge', 'A charge added on top of a duty.'],
    ['Safeguard measure', 'A remedy against a sudden surge of imports.'],
    ['Countervailing duty', 'A duty that offsets a foreign subsidy.'],
    ['Dumping', 'Exporting below the price charged in the home market.'],
    ['Injury margin', 'The gap between the non-injurious price and the landed value.'],
    ['Non-injurious price', 'The fair price the domestic industry should have been able to charge.'],
    ['CESTAT', 'The Customs, Excise and Service Tax Appellate Tribunal.'],
  ],
});
