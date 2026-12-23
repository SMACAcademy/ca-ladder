import type { CourseId } from './types';

/**
 * The topics of CA Intermediate and CA Final, in the order of their papers. A unit is [its title, then the id,
 * title and marks of each topic]; its id is the paper's letter and its place, as in the
 * Foundation papers. src/content/syllabus.ts turns these into syllabus topics.
 *
 * Marks: the papers are out of 100 (50 for each half of a split paper). The weightings are published by section, not by
 * topic (docs/plans/three-levels/route-facts.md, section 6); each topic's range is this app's own share of its section.
 */
export type HigherUnit = [title: string, ...topics: [id: string, title: string, marks: string][]];

export const HIGHER_UNITS: readonly [CourseId, readonly HigherUnit[]][] = [
  // ------------------------------------------------------------------ Intermediate
  // Paper 1: Advanced Accounting
  [
    'B',
    [
      ['Framework of Accounting Standards', ['B01', 'Accounting Standards: purpose, framework and applicability', '2–3']],
      [
        'Presentation and Disclosure Standards',
        ['B02', 'AS 1: disclosure of accounting policies', '2–3'],
        ['B03', 'AS 3: cash flow statement', '2–3'],
        ['B04', 'AS 17 and AS 18: segments and related parties', '2–3'],
        ['B05', 'AS 20: earnings per share', '2–3'],
        ['B06', 'AS 24 and AS 25: discontinuing operations and interim reporting', '2–3'],
      ],
      [
        'Asset Standards',
        ['B07', 'AS 2: valuation of inventories', '2–3'],
        ['B08', 'AS 10: property, plant and equipment', '2–3'],
        ['B09', 'AS 13: accounting for investments', '2–3'],
        ['B10', 'AS 16: borrowing costs', '2–3'],
        ['B11', 'AS 19: leases', '2–3'],
        ['B12', 'AS 26: intangible assets', '2–3'],
        ['B13', 'AS 28: impairment of assets', '2–3'],
      ],
      [
        'Liability Standards',
        ['B14', 'AS 15: employee benefits', '2–3'],
        ['B15', 'AS 29: provisions, contingent liabilities and contingent assets', '2–3'],
      ],
      [
        'Standards on Items Affecting the Statements',
        ['B16', 'AS 4 and AS 5: events after the balance sheet date, prior period items and changes', '2–3'],
        ['B17', 'AS 11: effects of changes in foreign exchange rates', '2–3'],
        ['B18', 'AS 22: accounting for taxes on income', '2–3'],
      ],
      [
        'Revenue and Grants',
        ['B19', 'AS 7: construction contracts', '2–3'],
        ['B20', 'AS 9: revenue recognition', '2–3'],
        ['B21', 'AS 12: government grants', '2–3'],
      ],
      [
        'Consolidation',
        ['B22', 'AS 21: consolidated financial statements', '2–3'],
        ['B23', 'AS 23 and AS 27: associates and joint ventures', '2–3'],
      ],
      [
        'Company Accounts',
        ['B24', 'Financial statements of companies', '7–9'],
        ['B25', 'Buyback of securities', '7–9'],
        ['B26', 'Amalgamation of companies, with AS 14', '7–9'],
        ['B27', 'Internal reconstruction', '7–9'],
      ],
      ['Branch Accounts', ['B28', 'Branch accounts, including foreign branches', '5–10']],
    ],
  ],
  // Paper 2: Corporate and Other Laws
  [
    'C',
    [
      [
        'Company Formation and Capital',
        ['C01', 'Companies Act: definitions and kinds of company', '4–5'],
        ['C02', 'Incorporation of a company', '4–5'],
        ['C03', 'Prospectus and allotment of securities', '4–5'],
        ['C04', 'Share capital and debentures', '4–5'],
        ['C05', 'Acceptance of deposits', '4–5'],
        ['C06', 'Registration of charges', '4–5'],
      ],
      [
        'Running a Company',
        ['C07', 'Registers of members, annual return and beneficial ownership', '4–5'],
        ['C08', 'General meetings, notices, voting and resolutions', '4–5'],
        ['C09', 'Declaration and payment of dividend', '5–6'],
        ['C10', 'Accounts, board’s report and corporate social responsibility', '5–6'],
        ['C11', 'Audit and auditors', '5–6'],
        ['C12', 'Companies incorporated outside India', '5–6'],
      ],
      ['Limited Liability Partnership', ['C13', 'The Limited Liability Partnership Act, 2008', '10–14']],
      [
        'Other Laws',
        ['C14', 'The General Clauses Act, 1897', '8–12'],
        ['C15', 'Interpretation of statutes', '8–12'],
        ['C16', 'The Foreign Exchange Management Act, 1999', '8–12'],
      ],
    ],
  ],
  // Paper 3A: Income-tax Law
  [
    'T',
    [
      [
        'Basic Concepts and Residence',
        ['T01', 'Basic concepts, rates of tax and the two regimes', '3–5'],
        ['T02', 'Residential status and scope of total income', '3–5'],
      ],
      [
        'Heads of Income',
        ['T03', 'Salaries', '2–3'],
        ['T04', 'Income from house property', '2–3'],
        ['T05', 'Business or profession: computation and allowable deductions', '2–3'],
        ['T06', 'Business or profession: depreciation, disallowances and presumptive income', '2–3'],
        ['T07', 'Capital gains', '2–3'],
        ['T08', 'Income from other sources', '2–3'],
      ],
      [
        'From Gross Total Income to Total Income',
        ['T09', 'Clubbing: income of other persons', '2–4'],
        ['T10', 'Set-off and carry forward of losses', '2–4'],
        ['T11', 'Deductions from gross total income', '2–4'],
      ],
      [
        'Paying Tax and Filing the Return',
        ['T12', 'Tax deducted and collected at source', '4–5'],
        ['T13', 'Advance tax, returns and self-assessment', '4–5'],
        ['T14', 'Total income and tax liability: full computations', '10–12'],
      ],
    ],
  ],
  // Paper 3B: Goods and Services Tax
  [
    'G',
    [
      [
        'Levy of GST',
        ['G01', 'GST in India: an introduction', '0–2'],
        ['G02', 'Supply under GST', '4–6'],
        ['G03', 'Charge of GST: rates, reverse charge and composition', '4–6'],
        ['G04', 'Place of supply', '4–6'],
        ['G05', 'Exemptions from GST', '4–6'],
      ],
      [
        'Computing GST',
        ['G06', 'Time of supply', '4–6'],
        ['G07', 'Value of supply', '4–6'],
        ['G08', 'Input tax credit', '4–6'],
      ],
      [
        'GST Procedures',
        ['G09', 'Registration', '2–5'],
        ['G10', 'Tax invoice, credit notes and debit notes', '2–5'],
        ['G11', 'Accounts, records and e-way bill', '2–5'],
        ['G12', 'Payment of tax, TDS and TCS', '2–5'],
        ['G13', 'Returns', '2–5'],
      ],
    ],
  ],
  // Paper 4: Cost and Management Accounting
  [
    'K',
    [
      [
        'Cost Ascertainment',
        ['K01', 'Introduction to cost and management accounting', '2–4'],
        ['K02', 'Material cost', '7–8'],
        ['K03', 'Employee cost and direct expenses', '7–8'],
        ['K04', 'Overheads: absorption costing', '7–8'],
        ['K05', 'Activity based costing', '7–8'],
      ],
      ['Cost Sheet and Cost Books', ['K06', 'Cost sheet', '8–11'], ['K07', 'Cost accounting systems and reconciliation', '7–8']],
      [
        'Methods of Costing',
        ['K08', 'Unit, batch and job costing', '5–6'],
        ['K09', 'Process and operation costing', '5–6'],
        ['K10', 'Joint products and by-products', '5–6'],
        ['K11', 'Service costing', '5–6'],
      ],
      [
        'Cost Control and Decisions',
        ['K12', 'Standard costing and variance analysis', '8–10'],
        ['K13', 'Marginal costing and break-even analysis', '8–10'],
        ['K14', 'Budgets and budgetary control', '8–10'],
      ],
    ],
  ],
  // Paper 5: Auditing and Ethics
  [
    'U',
    [
      [
        'Starting an Audit',
        ['U01', 'Nature, objective and scope of audit', '4–6'],
        ['U02', 'Audit strategy, planning and programme', '8–12'],
        ['U03', 'Risk assessment and internal control', '8–12'],
      ],
      [
        'Gathering Evidence',
        ['U04', 'Audit evidence, assertions and sampling', '4–6'],
        ['U05', 'Special evidence: confirmations, related parties, analytical procedures and others’ work', '4–6'],
        ['U06', 'Audit of items of financial statements', '12–20'],
        ['U07', 'Audit documentation', '4–6'],
      ],
      [
        'Concluding and Reporting',
        ['U08', 'Completion and review', '8–12'],
        ['U09', 'The audit report: opinions, emphasis and key audit matters', '4–6'],
        ['U10', 'Reporting duties under the Companies Act, with CARO 2020', '4–6'],
      ],
      ['Audit of Different Entities', ['U11', 'Audit of different types of entity', '6–9'], ['U12', 'Audit of banks', '6–9']],
      ['Ethics', ['U13', 'Ethics and terms of audit engagements', '8–10']],
    ],
  ],
  // Paper 6A: Financial Management
  [
    'F',
    [
      [
        'Finance Function and Sources',
        ['F01', 'Scope and objectives of financial management', '1–2'],
        ['F02', 'Types of financing', '5–7'],
        ['F03', 'Financial analysis: ratios', '4–6'],
      ],
      [
        'Financing Decisions',
        ['F04', 'Cost of capital', '5–7'],
        ['F05', 'Capital structure', '5–7'],
        ['F06', 'Leverages', '5–7'],
      ],
      ['Investment and Dividend Decisions', ['F07', 'Investment decisions', '6–7'], ['F08', 'Dividend decisions', '4–6']],
      [
        'Working Capital Management',
        ['F09', 'Working capital: estimating and financing', '2–4'],
        ['F10', 'Cash and treasury management', '2–4'],
        ['F11', 'Receivables, payables and inventory', '2–4'],
      ],
    ],
  ],
  // Paper 6B: Strategic Management
  [
    'S',
    [
      ['Introduction to Strategy', ['S01', 'Introduction to strategic management', '8–12']],
      ['Strategic Analysis', ['S02', 'External environment', '8–12'], ['S03', 'Internal environment', '8–12']],
      ['Strategic Choices', ['S04', 'Strategic choices', '8–12']],
      ['Implementation and Evaluation', ['S05', 'Strategy implementation', '4–6'], ['S06', 'Strategic control, evaluation and digital change', '4–6']],
    ],
  ],
  // ------------------------------------------------------------------ Final
  // Paper 1: Financial Reporting
  [
    'R',
    [
      [
        'Framework',
        ['R01', 'Indian Accounting Standards: introduction and roadmap', '1–2'],
        ['R02', 'Conceptual framework for financial reporting', '1–2'],
      ],
      [
        'Presentation of Financial Statements',
        ['R03', 'Ind AS 1 and Schedule III Division II', '1–2'],
        ['R04', 'Ind AS 34: interim financial reporting', '1–2'],
        ['R05', 'Ind AS 7: statement of cash flows', '1–2'],
      ],
      [
        'Measurement Based on Accounting Policies',
        ['R06', 'Ind AS 8: policies, estimates and errors', '1–2'],
        ['R07', 'Ind AS 10: events after the reporting period', '1–2'],
        ['R08', 'Ind AS 113: fair value measurement', '1–2'],
      ],
      [
        'Assets',
        ['R09', 'Ind AS 2: inventories', '1–3'],
        ['R10', 'Ind AS 16: property, plant and equipment', '1–3'],
        ['R11', 'Ind AS 23: borrowing costs', '1–3'],
        ['R12', 'Ind AS 36: impairment of assets', '1–3'],
        ['R13', 'Ind AS 38: intangible assets', '1–3'],
        ['R14', 'Ind AS 40: investment property', '1–3'],
        ['R15', 'Ind AS 105: assets held for sale and discontinued operations', '1–3'],
        ['R16', 'Ind AS 116: leases', '1–3'],
      ],
      [
        'Liabilities and Items Affecting the Statements',
        ['R17', 'Ind AS 19: employee benefits', '1–3'],
        ['R18', 'Ind AS 37: provisions and contingencies', '1–3'],
        ['R19', 'Ind AS 12: income taxes', '2–4'],
        ['R20', 'Ind AS 21: foreign exchange', '2–4'],
      ],
      [
        'Disclosures',
        ['R21', 'Ind AS 24 and Ind AS 108: related parties and operating segments', '2–4'],
        ['R22', 'Ind AS 33: earnings per share', '2–4'],
      ],
      [
        'Revenue and Other Standards',
        ['R23', 'Ind AS 115: revenue from contracts with customers', '5–10'],
        ['R24', 'Ind AS 41 and Ind AS 20: agriculture and government grants', '2–4'],
        ['R25', 'Ind AS 102: share based payment', '2–4'],
      ],
      [
        'Financial Instruments',
        ['R26', 'Financial assets: scope, classification, measurement and impairment', '3–5'],
        ['R27', 'Equity, financial liabilities and derecognition', '3–5'],
        ['R28', 'Derivatives, hedge accounting and disclosures', '3–5'],
      ],
      [
        'Group Accounting',
        ['R29', 'Ind AS 103: business combinations', '3–7'],
        ['R30', 'Ind AS 110: consolidated financial statements', '3–7'],
        ['R31', 'Associates, joint arrangements and separate statements', '3–7'],
      ],
      [
        'First-Time Adoption, Analysis, Ethics and Technology',
        ['R32', 'Ind AS 101: first-time adoption', '2–5'],
        ['R33', 'Analysis of financial statements', '2–5'],
        ['R34', 'Professional and ethical duty in reporting', '2–5'],
        ['R35', 'Accounting and technology', '2–5'],
      ],
    ],
  ],
  // Paper 2: Advanced Financial Management
  [
    'M',
    [
      [
        'Strategy, Risk and Capital Budgeting',
        ['M01', 'Financial policy and corporate strategy', '1–3'],
        ['M02', 'Risk management', '1–3'],
        ['M03', 'Advanced capital budgeting decisions', '6–9'],
      ],
      [
        'Securities and Portfolios',
        ['M04', 'Security analysis', '4–6'],
        ['M05', 'Security valuation', '7–11'],
        ['M06', 'Portfolio management', '9–13'],
        ['M07', 'Securitisation', '2–4'],
        ['M08', 'Mutual funds', '5–8'],
      ],
      [
        'Derivatives, Currency and Interest Rates',
        ['M09', 'Derivatives: futures and options', '13–18'],
        ['M10', 'Foreign exchange exposure and risk management', '12–15'],
        ['M11', 'International financial management', '3–5'],
        ['M12', 'Interest rate risk management', '5–6'],
      ],
      [
        'Valuation, Deals and Start-ups',
        ['M13', 'Business valuation', '5–7'],
        ['M14', 'Mergers, acquisitions and restructuring', '5–8'],
        ['M15', 'Start-up finance', '2–5'],
      ],
    ],
  ],
  // Paper 3: Advanced Auditing, Assurance and Professional Ethics
  [
    'V',
    [
      [
        'Quality and Responsibilities',
        ['V01', 'Quality control', '3–5'],
        ['V02', 'General principles, fraud, laws and those charged with governance', '3–5'],
      ],
      [
        'Planning, Risk and Evidence',
        ['V03', 'Audit planning, strategy and execution', '3–5'],
        ['V04', 'Materiality, risk assessment and internal control', '3–5'],
        ['V05', 'Audit evidence', '3–5'],
        ['V06', 'Completion and review', '3–5'],
      ],
      [
        'Reporting',
        ['V07', 'Reporting: opinions, key audit matters and other information', '3–5'],
        ['V08', 'Reporting under the Companies Act and CARO 2020', '3–5'],
      ],
      [
        'Other Assurance and Related Services',
        ['V09', 'Specialised areas', '3–5'],
        ['V10', 'Related services', '3–5'],
        ['V11', 'Review of financial information', '3–5'],
        ['V12', 'Prospective information and other assurance', '3–5'],
      ],
      [
        'Digital, Group and Sector Audits',
        ['V13', 'Digital auditing and assurance', '3–6'],
        ['V14', 'Group audits', '3–4'],
        ['V15', 'Audit of banks', '3–4'],
        ['V16', 'Audit of non-banking financial companies', '3–4'],
        ['V17', 'Audit of public sector undertakings', '3–4'],
      ],
      [
        'Internal Audit, Investigation and Sustainability',
        ['V18', 'Internal audit', '3–4'],
        ['V19', 'Due diligence, investigation and forensic accounting', '3–4'],
        ['V20', 'Sustainability and ESG assurance', '3–6'],
      ],
      [
        'Professional Ethics',
        ['V21', 'Code of Ethics: principles, threats and independence', '8–12'],
        ['V22', 'Professional misconduct and liabilities of auditors', '8–12'],
      ],
    ],
  ],
  // Paper 4: Direct Tax Laws and International Taxation
  [
    'D',
    [
      [
        'Computing Income',
        ['D01', 'Basic concepts', '3–4'],
        ['D02', 'Incomes that do not form part of total income', '3–4'],
        ['D03', 'Profits and gains of business or profession', '3–4'],
        ['D04', 'Capital gains', '3–4'],
        ['D05', 'Income from other sources', '3–4'],
        ['D06', 'Clubbing, set-off and carry forward', '3–4'],
        ['D07', 'Deductions from gross total income', '3–4'],
      ],
      [
        'Entities',
        ['D08', 'Assessment of companies', '3–4'],
        ['D09', 'Assessment of firms, associations and other entities', '3–4'],
        ['D10', 'Trusts, institutions and political parties', '4–5'],
      ],
      [
        'Planning and Digital Transactions',
        ['D11', 'Tax planning, avoidance and evasion', '4–5'],
        ['D12', 'Taxation of digital transactions', '4–5'],
      ],
      [
        'Collection, Assessment and Disputes',
        ['D13', 'Deduction, collection and recovery of tax', '3–4'],
        ['D14', 'Income tax authorities', '3–4'],
        ['D15', 'Assessment procedure', '3–4'],
        ['D16', 'Appeals, revision and dispute resolution', '3–4'],
        ['D17', 'Miscellaneous provisions', '3–4'],
        ['D18', 'Provisions against unethical tax practices', '3–4'],
        ['D19', 'Tax audit and ethical compliance', '3–4'],
      ],
      [
        'International Taxation',
        ['D20', 'Taxation of non-residents', '5–6'],
        ['D21', 'Double taxation relief and advance rulings', '5–6'],
        ['D22', 'Transfer pricing', '5–6'],
        ['D23', 'Fundamentals of BEPS', '5–6'],
        ['D24', 'Tax treaties and model conventions', '5–6'],
        ['D25', 'Latest developments in international taxation', '5–6'],
      ],
    ],
  ],
  // Paper 5: Indirect Tax Laws
  [
    'X',
    [
      [
        'Levy and Computation of GST',
        ['X01', 'Supply under GST', '5–8'],
        ['X02', 'Charge of GST', '5–8'],
        ['X03', 'Place of supply', '5–8'],
        ['X04', 'Exemptions from GST', '5–8'],
        ['X05', 'Time of supply', '5–8'],
        ['X06', 'Value of supply', '5–8'],
        ['X07', 'Input tax credit', '5–8'],
      ],
      [
        'GST Compliance',
        ['X08', 'Registration', '1–3'],
        ['X09', 'Invoices, accounts, records and e-way bill', '1–3'],
        ['X10', 'Payment of tax', '1–3'],
        ['X11', 'Electronic commerce transactions', '1–3'],
        ['X12', 'Returns', '1–3'],
      ],
      [
        'Cross-Border GST, Refunds and Job Work',
        ['X13', 'Import and export under GST', '1–3'],
        ['X14', 'Refunds', '1–3'],
        ['X15', 'Job work', '1–3'],
      ],
      [
        'GST Assessment, Demands and Disputes',
        ['X16', 'Assessment, audit, inspection, search and arrest', '1–2'],
        ['X17', 'Demands, recovery and liability in certain cases', '4–8'],
        ['X18', 'Offences, penalties and ethical aspects', '4–8'],
        ['X19', 'Appeals, revision and advance ruling', '4–8'],
        ['X20', 'Miscellaneous provisions of GST', '1–2'],
      ],
      [
        'Customs and Foreign Trade Policy',
        ['X21', 'Levy of and exemptions from customs duty', '2–3'],
        ['X22', 'Types of duty', '2–3'],
        ['X23', 'Classification of goods', '2–3'],
        ['X24', 'Valuation under the Customs Act', '2–3'],
        ['X25', 'Importation and exportation procedures', '2–5'],
        ['X26', 'Warehousing and refund', '2–5'],
        ['X27', 'Foreign Trade Policy', '2–4'],
      ],
    ],
  ],
  // Paper 6: Integrated Business Solutions
  [
    'I',
    [
      [
        'Working a Case',
        ['I01', 'How an open-book case study paper works', '10–15'],
        ['I02', 'Reading a case: facts, issues and evidence', '10–15'],
      ],
      [
        'Integrated Cases',
        ['I03', 'Reporting and direct tax together', '10–15'],
        ['I04', 'Valuation, deals and financing cases', '10–15'],
        ['I05', 'Audit, ethics and governance cases', '10–15'],
        ['I06', 'Strategy, risk and cost decision cases', '10–15'],
        ['I07', 'GST, customs and cross-border cases', '10–15'],
      ],
      ['Full Case Rehearsal', ['I08', 'Full integrated case rehearsal', '10–15']],
    ],
  ],
];
