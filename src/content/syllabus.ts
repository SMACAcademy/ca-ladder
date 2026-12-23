import { HIGHER_UNITS } from './syllabusHigher';
import type { CourseId } from './types';

/** One topic of the full syllabus, whether or not its pack is written yet. */
export interface SyllabusTopic {
  id: string;
  courseId: CourseId;
  unitId: string;
  unitTitle: string;
  title: string;
  /** Exam weight as shown to the learner, e.g. "15–20 marks" or "8–10 questions". */
  weight: string;
}

interface SyllabusUnit {
  courseId: CourseId;
  unitId: string;
  unitTitle: string;
  /** Id, title and weight of each topic, in syllabus order. */
  topics: [id: string, title: string, weight: string][];
}

/** "8–12 marks"; a range from zero reads "Up to 6 marks". */
const weight = (range: string, unit: 'marks' | 'questions') =>
  range.startsWith('0–') ? `Up to ${range.slice(2)} ${unit}` : `${range} ${unit}`;
const marks = (range: string) => weight(range, 'marks');
const questions = (range: string) => weight(range, 'questions');
/** A mark range the paper sets for a group of topics together. */
const sharedMarks = (range: string, topics: number) => `${range} marks, shared by ${topics} topics`;

const UNITS: SyllabusUnit[] = [
  // Paper 1: Accounting
  {
    courseId: 'A',
    unitId: 'A-U1',
    unitTitle: 'Theoretical Framework',
    topics: [
      ['A01', 'Meaning and scope of accounting; concepts, principles and conventions', sharedMarks('12–16', 2)],
      [
        'A02',
        'Capital and revenue; contingent assets and liabilities; accounting policies; measurement and estimates; accounting standards',
        sharedMarks('12–16', 2),
      ],
    ],
  },
  {
    courseId: 'A',
    unitId: 'A-U2',
    unitTitle: 'Accounting Process',
    topics: [
      ['A03', 'Journal entries and the accounting equation, including GST', sharedMarks('5–10', 3)],
      ['A04', 'Ledger and trial balance', sharedMarks('5–10', 3)],
      ['A05', 'Subsidiary books and cash book including petty cash', sharedMarks('5–10', 3)],
      ['A06', 'Rectification of errors', marks('8–12')],
    ],
  },
  {
    courseId: 'A',
    unitId: 'A-U3',
    unitTitle: 'Bank Reconciliation Statement',
    topics: [['A07', 'Bank reconciliation statement', marks('8–12')]],
  },
  { courseId: 'A', unitId: 'A-U4', unitTitle: 'Inventories', topics: [['A08', 'Inventories', marks('4–8')]] },
  {
    courseId: 'A',
    unitId: 'A-U5',
    unitTitle: 'Depreciation and Amortisation',
    topics: [['A09', 'Depreciation and amortisation', marks('4–10')]],
  },
  {
    courseId: 'A',
    unitId: 'A-U6',
    unitTitle: 'Bills of Exchange and Promissory Notes',
    topics: [['A10', 'Bills of exchange and promissory notes', marks('4–10')]],
  },
  {
    courseId: 'A',
    unitId: 'A-U7',
    unitTitle: 'Final Accounts of Sole Proprietors',
    topics: [
      ['A11', 'Final accounts of non-manufacturing entities', marks('15–20')],
      ['A12', 'Final accounts of manufacturing entities', marks('5')],
    ],
  },
  {
    courseId: 'A',
    unitId: 'A-U8',
    unitTitle: 'Financial Statements of Not-for-Profit Organisations',
    topics: [['A13', 'Financial statements of not-for-profit organisations', marks('8–12')]],
  },
  {
    courseId: 'A',
    unitId: 'A-U9',
    unitTitle: 'Accounts from Incomplete Records',
    topics: [['A14', 'Accounts from incomplete records', marks('8–12')]],
  },
  {
    courseId: 'A',
    unitId: 'A-U10',
    unitTitle: 'Partnership and LLP Accounts',
    topics: [
      ['A15', 'Partnership basics and profit appropriation; LLP accounts', sharedMarks('15–22', 5)],
      ['A16', 'Goodwill in partnership', sharedMarks('15–22', 5)],
      ['A17', 'Admission of a partner', sharedMarks('15–22', 5)],
      ['A18', 'Retirement and death of a partner', sharedMarks('15–22', 5)],
      ['A19', 'Dissolution of firms and LLPs including piecemeal distribution', sharedMarks('15–22', 5)],
    ],
  },
  {
    courseId: 'A',
    unitId: 'A-U11',
    unitTitle: 'Company Accounts',
    topics: [
      ['A20', 'Company accounts: introduction; issue, forfeiture and re-issue of shares', sharedMarks('10–20', 5)],
      ['A21', 'Issue of debentures', sharedMarks('10–20', 5)],
      ['A22', 'Bonus issue and rights issue', sharedMarks('10–20', 5)],
      ['A23', 'Redemption of preference shares', sharedMarks('10–20', 5)],
      ['A24', 'Redemption of debentures', sharedMarks('10–20', 5)],
    ],
  },

  // Paper 2: Business Laws
  {
    courseId: 'L',
    unitId: 'L-U1',
    unitTitle: 'Indian Regulatory Framework',
    topics: [['L01', 'Indian regulatory framework', marks('0–6')]],
  },
  {
    courseId: 'L',
    unitId: 'L-U2',
    unitTitle: 'The Indian Contract Act, 1872',
    topics: [
      ['L02', 'Nature of contracts: offer and acceptance', sharedMarks('28–36', 9)],
      ['L03', 'Consideration', sharedMarks('28–36', 9)],
      ['L04', 'Capacity, free consent, legality and void agreements', sharedMarks('28–36', 9)],
      ['L05', 'Performance of contract', sharedMarks('28–36', 9)],
      ['L06', 'Breach and remedies', sharedMarks('28–36', 9)],
      ['L07', 'Contingent and quasi contracts', sharedMarks('28–36', 9)],
      ['L08', 'Indemnity and guarantee', sharedMarks('28–36', 9)],
      ['L09', 'Bailment and pledge', sharedMarks('28–36', 9)],
      ['L10', 'Agency', sharedMarks('28–36', 9)],
    ],
  },
  {
    courseId: 'L',
    unitId: 'L-U3',
    unitTitle: 'The Sale of Goods Act, 1930',
    topics: [
      ['L11', 'Sale of goods: formation of the contract', sharedMarks('13–20', 4)],
      ['L12', 'Conditions and warranties', sharedMarks('13–20', 4)],
      ['L13', 'Transfer of ownership and delivery', sharedMarks('13–20', 4)],
      ['L14', 'Unpaid seller and auction sale', sharedMarks('13–20', 4)],
    ],
  },
  {
    courseId: 'L',
    unitId: 'L-U4',
    unitTitle: 'The Indian Partnership Act, 1932',
    topics: [
      ['L15', 'Partnership: general nature', sharedMarks('13–20', 3)],
      ['L16', 'Relations of partners', sharedMarks('13–20', 3)],
      ['L17', 'Registration and dissolution', sharedMarks('13–20', 3)],
    ],
  },
  {
    courseId: 'L',
    unitId: 'L-U5',
    unitTitle: 'The Limited Liability Partnership Act, 2008',
    topics: [['L18', 'Limited Liability Partnership Act, 2008', marks('5–7')]],
  },
  {
    courseId: 'L',
    unitId: 'L-U6',
    unitTitle: 'The Companies Act, 2013',
    topics: [['L19', 'Companies Act, 2013', marks('13–20')]],
  },
  {
    courseId: 'L',
    unitId: 'L-U7',
    unitTitle: 'The Negotiable Instruments Act, 1881',
    topics: [['L20', 'Negotiable Instruments Act, 1881', marks('6–7')]],
  },

  // Paper 3: Quantitative Aptitude
  {
    courseId: 'Q',
    unitId: 'Q-U1',
    unitTitle: 'Ratio, Proportion, Indices and Logarithms',
    topics: [
      ['Q01', 'Ratio and proportion', questions('3–4')],
      ['Q02', 'Indices and logarithms', questions('2–3')],
    ],
  },
  { courseId: 'Q', unitId: 'Q-U2', unitTitle: 'Equations', topics: [['Q03', 'Equations', questions('2–4')]] },
  {
    courseId: 'Q',
    unitId: 'Q-U3',
    unitTitle: 'Linear Inequalities',
    topics: [['Q04', 'Linear inequalities', questions('2–3')]],
  },
  {
    courseId: 'Q',
    unitId: 'Q-U4',
    unitTitle: 'Mathematics of Finance',
    topics: [
      ['Q05', 'Simple and compound interest; effective rate', questions('4–5')],
      ['Q06', 'Annuities, present and future value, sinking funds, perpetuity, NPV', questions('5–7')],
      ['Q07', 'Bonds, EMI, returns and CAGR', questions('2–3')],
    ],
  },
  {
    courseId: 'Q',
    unitId: 'Q-U5',
    unitTitle: 'Permutations and Combinations',
    topics: [
      ['Q08', 'Permutations', questions('2–3')],
      ['Q09', 'Combinations', questions('2')],
    ],
  },
  {
    courseId: 'Q',
    unitId: 'Q-U6',
    unitTitle: 'Sequence and Series',
    topics: [['Q10', 'Arithmetic and geometric progressions', questions('3–5')]],
  },
  {
    courseId: 'Q',
    unitId: 'Q-U7',
    unitTitle: 'Sets, Relations, Functions, Limits and Continuity',
    topics: [
      ['Q11', 'Sets, relations and functions', questions('3–4')],
      ['Q12', 'Limits and continuity', questions('1–2')],
    ],
  },
  {
    courseId: 'Q',
    unitId: 'Q-U8',
    unitTitle: 'Differential and Integral Calculus',
    topics: [
      ['Q13', 'Differential calculus and applications', questions('2–3')],
      ['Q14', 'Integral calculus and applications', questions('2')],
    ],
  },
  {
    courseId: 'Q',
    unitId: 'Q-U9',
    unitTitle: 'Number Series, Coding-Decoding and Odd Man Out',
    topics: [['Q15', 'Number series, coding-decoding, odd man out', questions('5')]],
  },
  { courseId: 'Q', unitId: 'Q-U10', unitTitle: 'Direction Tests', topics: [['Q16', 'Direction tests', questions('4–5')]] },
  {
    courseId: 'Q',
    unitId: 'Q-U11',
    unitTitle: 'Seating Arrangements',
    topics: [['Q17', 'Seating arrangements', questions('5–6')]],
  },
  { courseId: 'Q', unitId: 'Q-U12', unitTitle: 'Blood Relations', topics: [['Q18', 'Blood relations', questions('5')]] },
  {
    courseId: 'Q',
    unitId: 'Q-U13',
    unitTitle: 'Statistical Description of Data and Sampling',
    topics: [['Q19', 'Statistical description of data and sampling', questions('7–9')]],
  },
  {
    courseId: 'Q',
    unitId: 'Q-U14',
    unitTitle: 'Measures of Central Tendency and Dispersion',
    topics: [
      ['Q20', 'Measures of central tendency', questions('5')],
      ['Q21', 'Measures of dispersion', questions('5')],
    ],
  },
  { courseId: 'Q', unitId: 'Q-U15', unitTitle: 'Probability', topics: [['Q22', 'Probability', questions('6–8')]] },
  {
    courseId: 'Q',
    unitId: 'Q-U16',
    unitTitle: 'Theoretical Distributions',
    topics: [['Q23', 'Theoretical distributions', questions('4–6')]],
  },
  {
    courseId: 'Q',
    unitId: 'Q-U17',
    unitTitle: 'Correlation and Regression',
    topics: [
      ['Q24', 'Correlation', questions('2–4')],
      ['Q25', 'Regression', questions('2–3')],
    ],
  },
  { courseId: 'Q', unitId: 'Q-U18', unitTitle: 'Index Numbers', topics: [['Q26', 'Index numbers', questions('5–6')]] },

  // Paper 4: Business Economics
  {
    courseId: 'E',
    unitId: 'E-U1',
    unitTitle: 'Nature and Scope of Business Economics',
    topics: [
      ['E01', 'Nature and scope of business economics', questions('2–3')],
      ['E02', 'Basic problems and price mechanism', questions('2–3')],
    ],
  },
  {
    courseId: 'E',
    unitId: 'E-U2',
    unitTitle: 'Theory of Demand and Supply',
    topics: [
      ['E03', 'Demand and elasticity', questions('8–10')],
      ['E04', 'Consumer behaviour', questions('4–5')],
      ['E05', 'Supply and market equilibrium', questions('4–5')],
    ],
  },
  {
    courseId: 'E',
    unitId: 'E-U3',
    unitTitle: 'Theory of Production and Cost',
    topics: [
      ['E06', 'Theory of production', questions('4–5')],
      ['E07', 'Theory of cost', questions('4–5')],
    ],
  },
  {
    courseId: 'E',
    unitId: 'E-U4',
    unitTitle: 'Price Determination in Different Markets',
    topics: [
      ['E08', 'Markets, revenue concepts and price determination', questions('3–4')],
      ['E09', 'Perfect competition', questions('2–3')],
      ['E10', 'Monopoly', questions('2–3')],
      ['E11', 'Monopolistic competition and oligopoly', questions('2–3')],
    ],
  },
  { courseId: 'E', unitId: 'E-U5', unitTitle: 'Business Cycles', topics: [['E12', 'Business cycles', questions('4–5')]] },
  {
    courseId: 'E',
    unitId: 'E-U6',
    unitTitle: 'Determination of National Income',
    topics: [
      ['E13', 'National income accounting', questions('5–6')],
      ['E14', 'Keynesian determination of national income', questions('4–6')],
    ],
  },
  {
    courseId: 'E',
    unitId: 'E-U7',
    unitTitle: 'Public Finance',
    topics: [
      ['E15', 'Fiscal functions and market failure', questions('6–8')],
      ['E16', 'Budget, public debt and fiscal policy', questions('6–8')],
    ],
  },
  {
    courseId: 'E',
    unitId: 'E-U8',
    unitTitle: 'Money Market',
    topics: [
      ['E17', 'Demand for money', questions('3–4')],
      ['E18', 'Money supply and monetary policy', questions('6–8')],
    ],
  },
  {
    courseId: 'E',
    unitId: 'E-U9',
    unitTitle: 'International Trade',
    topics: [
      ['E19', 'Trade theories and trade policy instruments', questions('4–5')],
      ['E20', 'Trade negotiations', questions('2')],
      ['E21', 'Exchange rates', questions('2–3')],
      ['E22', 'International capital movements', questions('2')],
    ],
  },
  { courseId: 'E', unitId: 'E-U10', unitTitle: 'Indian Economy', topics: [['E23', 'Indian economy', questions('3–6')]] },
];

/** The Intermediate and Final units in the same form. */
const HIGHER: SyllabusUnit[] = HIGHER_UNITS.flatMap(([courseId, units]) =>
  units.map(([unitTitle, ...topics], i) => ({
    courseId,
    unitId: `${courseId}-U${i + 1}`,
    unitTitle,
    topics: topics.map(([id, title, range]): [string, string, string] => [id, title, marks(range)]),
  })),
);

/** Every topic of every paper, paper by paper, in syllabus order. */
export const SYLLABUS: readonly SyllabusTopic[] = [...UNITS, ...HIGHER].flatMap(({ courseId, unitId, unitTitle, topics }) =>
  topics.map(([id, title, weight]) => ({ id, courseId, unitId, unitTitle, title, weight })),
);

/** The topics of one paper in syllabus order. */
export function syllabusOf(courseId: CourseId): SyllabusTopic[] {
  return SYLLABUS.filter((t) => t.courseId === courseId);
}
