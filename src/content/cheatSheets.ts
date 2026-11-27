import type { CourseId } from './types';

/**
 * The revision cheat sheets: one PDF a paper, of A4 sheets, each sheet also as its own PDF (split by
 * scripts/split-cheat-sheets.py). Files: public/cheat-sheets/<slug>/; HTML sources and how to update them:
 * docs/cheat-sheets/. Every sheet lists the topics it covers, main sections first, then the topics its traps
 * or memory boxes touch. A unit test checks the sheet counts against the PDFs and every topic id against the
 * syllabus.
 */
export interface CheatSheetPaper {
  courseId: CourseId;
  /** Folder and file-name stem under public/cheat-sheets/. */
  slug: string;
  /** The paper's name as the sheets print it. */
  name: string;
  /** In order: sheets[0] is sheet 1. */
  sheets: readonly CheatSheet[];
}

export interface CheatSheet {
  /** What the sheet covers, in a few words. */
  title: string;
  /** Topic ids, main sections first. */
  topics: readonly string[];
}

export const CHEAT_SHEETS: readonly CheatSheetPaper[] = [
  {
    courseId: 'A',
    slug: 'accounting',
    name: 'Accounting',
    sheets: [
      { title: 'Paper map, how marks are given, the accounting equation and the rules of debit and credit', topics: ['A03'] },
      {
        title: 'Concepts and conventions; capital and revenue; the accounting cycle, ledger, trial balance and subsidiary books',
        topics: ['A01', 'A02', 'A03', 'A04', 'A05'],
      },
      { title: 'Rectification of errors, bank reconciliation, inventories, depreciation', topics: ['A06', 'A07', 'A08', 'A09'] },
      { title: 'Bills of exchange; final accounts and adjustments; Module 1 traps', topics: ['A10', 'A11', 'A12', 'A07', 'A09'] },
      { title: 'Not-for-profit organisations, incomplete records, partnership basics, goodwill', topics: ['A13', 'A14', 'A15', 'A16'] },
      { title: 'Admission, retirement and death of a partner; dissolution; issue, forfeiture and re-issue of shares', topics: ['A17', 'A18', 'A19', 'A20'] },
      { title: 'Debentures; bonus and rights issues; redemption of preference shares and of debentures', topics: ['A21', 'A22', 'A23', 'A24'] },
      { title: 'Module 2 traps; which reserve gets what', topics: ['A13', 'A15', 'A17', 'A20', 'A23', 'A24'] },
    ],
  },
  {
    courseId: 'L',
    slug: 'business-laws',
    name: 'Business Laws',
    sheets: [
      { title: 'Paper map, how a case-study answer is marked, and corrections to common slips in notes', topics: ['L01', 'L02', 'L04'] },
      { title: 'Indian regulatory framework: sources of law, how a Bill becomes an Act, regulators, courts', topics: ['L01'] },
      { title: 'Contract Act: definitions, essentials, offer and acceptance, consideration, capacity', topics: ['L02', 'L03', 'L04'] },
      {
        title: 'Contract Act: free consent, void agreements, performance, discharge, remedies, contingent and quasi contracts, indemnity and guarantee',
        topics: ['L04', 'L05', 'L06', 'L07', 'L08', 'L02'],
      },
      { title: 'Contract Act: bailment, pledge, agency; case-law list and traps', topics: ['L09', 'L10', 'L02', 'L03', 'L04', 'L05', 'L06'] },
      { title: 'Sale of Goods Act: contract of sale, conditions and warranties, transfer of property', topics: ['L11', 'L12', 'L13'] },
      { title: 'Sale of Goods Act: delivery, unpaid seller, auction; Partnership Act: nature, partners, minors', topics: ['L13', 'L14', 'L15', 'L11'] },
      { title: 'Partnership Act: rights and duties, implied authority, reconstitution, registration, dissolution', topics: ['L16', 'L17', 'L15'] },
      { title: 'LLP Act; Companies Act: features and lifting the corporate veil', topics: ['L18', 'L19'] },
      { title: 'Companies Act: classes of companies, share capital, incorporation, memorandum and articles', topics: ['L19'] },
      { title: 'Companies Act: indoor management; Negotiable Instruments Act: instruments, crossing, holder in due course', topics: ['L19', 'L20'] },
      { title: 'Negotiable Instruments Act: negotiation, presentment, maturity, dishonour, compensation', topics: ['L20'] },
    ],
  },
  {
    courseId: 'Q',
    slug: 'quantitative-aptitude',
    name: 'Quantitative Aptitude',
    sheets: [
      { title: 'Paper map, MCQ strategy and calculator methods', topics: ['Q02', 'Q05', 'Q06', 'Q20', 'Q21'] },
      { title: 'Ratio and proportion, indices, logarithms, equations, linear inequalities', topics: ['Q01', 'Q02', 'Q03', 'Q04'] },
      {
        title: 'Interest, annuities, EMI and NPV; permutations and combinations; sequences and series; sets',
        topics: ['Q05', 'Q06', 'Q07', 'Q08', 'Q09', 'Q10', 'Q11'],
      },
      { title: 'Relations and functions, limits and continuity, calculus; Part A traps', topics: ['Q11', 'Q12', 'Q13', 'Q14', 'Q02', 'Q05', 'Q06', 'Q08'] },
      { title: 'Number series, coding-decoding, directions, seating arrangements, blood relations', topics: ['Q15', 'Q16', 'Q17', 'Q18'] },
      { title: 'Describing data, sampling, central tendency, dispersion', topics: ['Q19', 'Q20', 'Q21'] },
      { title: 'Probability, theoretical distributions, correlation, regression, index numbers', topics: ['Q22', 'Q23', 'Q24', 'Q25', 'Q26'] },
      { title: 'Tests of index numbers; Part C traps', topics: ['Q26', 'Q19', 'Q20', 'Q21', 'Q22', 'Q23', 'Q24'] },
    ],
  },
  {
    courseId: 'E',
    slug: 'business-economics',
    name: 'Business Economics',
    sheets: [
      { title: 'Paper map, MCQ strategy and the economists to know', topics: ['E01', 'E04', 'E11', 'E12', 'E14', 'E15', 'E17', 'E19'] },
      { title: 'Scope, basic problems and economic systems, demand and elasticity', topics: ['E01', 'E02', 'E03'] },
      { title: 'Consumer behaviour, supply, production and cost', topics: ['E04', 'E05', 'E06', 'E07'] },
      { title: 'Revenue, market forms and their results; Part A traps', topics: ['E08', 'E09', 'E10', 'E11', 'E03', 'E06', 'E07'] },
      { title: 'Business cycles, national income, Keynesian theory, public finance', topics: ['E12', 'E13', 'E14', 'E15'] },
      { title: 'Budget and fiscal policy, demand for money, money supply, monetary policy', topics: ['E16', 'E17', 'E18'] },
      {
        title: 'International trade, trade policy, exchange rates and capital flows, the Indian economy; Part B traps',
        topics: ['E19', 'E20', 'E21', 'E22', 'E23', 'E13', 'E14', 'E16', 'E17', 'E18'],
      },
    ],
  },
];

/** Root path of a paper's whole cheat sheet. */
export function cheatSheetFile(paper: CheatSheetPaper): string {
  return `/cheat-sheets/${paper.slug}/${paper.slug}-cheat-sheet.pdf`;
}

/** Root path of one sheet (1-based) of a paper's cheat sheet. */
export function cheatSheetSheetFile(paper: CheatSheetPaper, sheet: number): string {
  return `/cheat-sheets/${paper.slug}/${paper.slug}-cheat-sheet-${sheet}-of-${paper.sheets.length}.pdf`;
}

/** A topic's cheat sheet links, as the topic page shows them. */
export interface TopicCheatSheets {
  /** The paper's name, e.g. "Accounting". */
  paper: string;
  /** Root path of the whole PDF. */
  whole: string;
  /** How many sheets the whole PDF has. */
  total: number;
  /** The sheets that cover the topic, in sheet order. */
  sheets: { sheet: number; title: string; href: string }[];
}

/** The sheets that cover a topic, or null when no sheet does. */
export function cheatSheetsForTopic(topicId: string): TopicCheatSheets | null {
  for (const paper of CHEAT_SHEETS) {
    const sheets = paper.sheets.flatMap((s, i) =>
      s.topics.includes(topicId) ? [{ sheet: i + 1, title: s.title, href: cheatSheetSheetFile(paper, i + 1) }] : [],
    );
    if (sheets.length > 0) return { paper: paper.name, whole: cheatSheetFile(paper), total: paper.sheets.length, sheets };
  }
  return null;
}
