import type { HigherCourseId } from './exams';

export type { HigherCourseId } from './exams';

/** A section of a paper as the institute weights it: the middle of its printed range, as marks of 100. */
export interface HigherSection {
  title: string;
  weight: number;
  topicIds: readonly string[];
}

/** The written questions of a paper: one that must be answered, and equal ones of which any `answer` are. */
export interface WrittenShape {
  compulsory: number;
  optional: number;
  set: number;
  answer: number;
}

export interface HigherPaper {
  /** 100, or 50 for each half of a paper set as two (3A and 3B, 6A and 6B at Intermediate). */
  marks: number;
  /** Marks of multiple-choice questions, nearly all on case scenarios. No mark is lost for a wrong one. */
  objective: number;
  msPerMark: number;
  /** Null for Integrated Business Solutions, whose questions are whole case studies. */
  written: WrittenShape | null;
  /** The same for a half paper; null where the paper is already a half. */
  half: WrittenShape | null;
  sections: readonly HigherSection[];
}

/** 'B' and 1, 5 give B01 to B05. */
const run = (paper: string, from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_, i) => `${paper}${String(from + i).padStart(2, '0')}`);

/** Three hours for 100 marks. */
const PACE = 108_000;
/** Four hours for 100 marks: the open-book paper. */
const OPEN_BOOK_PACE = 144_000;

const whole = (compulsory: number, optional: number, half: [number, number], sections: HigherSection[]): HigherPaper => ({
  marks: 100,
  objective: 30,
  msPerMark: PACE,
  written: { compulsory, optional, set: 5, answer: 4 },
  half: { compulsory: half[0], optional: half[1], set: 3, answer: 2 },
  sections,
});
const fifty = (compulsory: number, optional: number, sections: HigherSection[]): HigherPaper => ({
  marks: 50,
  objective: 15,
  msPerMark: PACE,
  written: { compulsory, optional, set: 3, answer: 2 },
  half: null,
  sections,
});

/**
 * How each paper of Intermediate and Final is set: 30% multiple choice and 70% written. The sections and their
 * weights are the institute's (docs/plans/three-levels/route-facts.md, section 6; Final Paper 4 as from May 2027).
 * The marks of the written questions differ a little from paper to paper because they are made up from the long
 * answers of the topics: every shape adds up to the exam's 70 (35 for a half), with a choice as in the exam.
 */
export const HIGHER_BLUEPRINT: Record<HigherCourseId, HigherPaper> = {
  B: whole(14, 14, [7, 14], [
    { title: 'Accounting standards', weight: 60, topicIds: run('B', 1, 23) },
    { title: 'Company accounts', weight: 32.5, topicIds: run('B', 24, 27) },
    { title: 'Branch accounts', weight: 7.5, topicIds: ['B28'] },
  ]),
  C: whole(10, 15, [5, 15], [
    { title: 'Company formation and capital', weight: 17.5, topicIds: run('C', 1, 4) },
    { title: 'Deposits, charges and management', weight: 17.5, topicIds: run('C', 5, 8) },
    { title: 'Dividend, accounts and audit', weight: 22.5, topicIds: run('C', 9, 12) },
    { title: 'Limited liability partnership', weight: 12.5, topicIds: ['C13'] },
    { title: 'Other laws', weight: 30, topicIds: run('C', 14, 16) },
  ]),
  T: fifty(11, 12, [
    { title: 'Basic concepts and residence', weight: 15, topicIds: run('T', 1, 2) },
    { title: 'Heads of income', weight: 27.5, topicIds: run('T', 3, 8) },
    { title: 'Clubbing, losses and deductions', weight: 17.5, topicIds: run('T', 9, 11) },
    { title: 'Tax deducted, advance tax and returns', weight: 17.5, topicIds: run('T', 12, 13) },
    { title: 'Total income and tax', weight: 22.5, topicIds: ['T14'] },
  ]),
  G: fifty(11, 12, [
    { title: 'Introduction', weight: 2.5, topicIds: ['G01'] },
    { title: 'Levy, supply, value and input tax credit', weight: 65, topicIds: run('G', 2, 8) },
    { title: 'Registration, invoices, payment and returns', weight: 32.5, topicIds: run('G', 9, 13) },
  ]),
  K: whole(14, 14, [7, 14], [
    { title: 'Overview and cost sheet', weight: 12.5, topicIds: ['K01', 'K06'] },
    { title: 'Cost elements and cost books', weight: 37.5, topicIds: ['K02', 'K03', 'K04', 'K05', 'K07'] },
    { title: 'Methods of costing', weight: 22.5, topicIds: run('K', 8, 11) },
    { title: 'Cost control and decisions', weight: 27.5, topicIds: run('K', 12, 14) },
  ]),
  U: whole(22, 12, [11, 12], [
    { title: 'Nature of audit and planning', weight: 15, topicIds: run('U', 1, 2) },
    { title: 'Risk and internal control', weight: 10, topicIds: ['U03'] },
    { title: 'Evidence and documentation', weight: 15, topicIds: ['U04', 'U05', 'U07'] },
    { title: 'Items of financial statements', weight: 16, topicIds: ['U06'] },
    { title: 'Completion and reporting', weight: 20, topicIds: run('U', 8, 10) },
    { title: 'Special entities and banks', weight: 15, topicIds: run('U', 11, 12) },
    { title: 'Ethics', weight: 9, topicIds: ['U13'] },
  ]),
  F: fifty(15, 10, [
    { title: 'Introduction and ratios', weight: 12.5, topicIds: ['F01', 'F03'] },
    { title: 'Sources, cost of capital, structure and leverage', weight: 47.5, topicIds: ['F02', 'F04', 'F05', 'F06'] },
    { title: 'Investment and dividend decisions', weight: 22.5, topicIds: run('F', 7, 8) },
    { title: 'Working capital', weight: 17.5, topicIds: run('F', 9, 11) },
  ]),
  S: fifty(11, 12, [
    { title: 'Introduction to strategy', weight: 20, topicIds: ['S01'] },
    { title: 'External environment', weight: 20, topicIds: ['S02'] },
    { title: 'Internal environment', weight: 20, topicIds: ['S03'] },
    { title: 'Strategic choices', weight: 20, topicIds: ['S04'] },
    { title: 'Implementation and evaluation', weight: 20, topicIds: run('S', 5, 6) },
  ]),
  R: whole(14, 14, [7, 14], [
    { title: 'Framework, presentation and measurement', weight: 12.5, topicIds: run('R', 1, 8) },
    { title: 'Revenue', weight: 7.5, topicIds: ['R23'] },
    { title: 'Assets and liabilities', weight: 20, topicIds: run('R', 9, 18) },
    { title: 'Items affecting the statements', weight: 17.5, topicIds: ['R19', 'R20', 'R21', 'R22', 'R24', 'R25'] },
    { title: 'Financial instruments', weight: 12.5, topicIds: run('R', 26, 28) },
    { title: 'Group accounting', weight: 15, topicIds: run('R', 29, 31) },
    { title: 'First-time adoption and analysis', weight: 7.5, topicIds: run('R', 32, 33) },
    { title: 'Ethics and technology', weight: 7.5, topicIds: run('R', 34, 35) },
  ]),
  M: whole(14, 14, [7, 14], [
    { title: 'Policy, risk and capital budgeting', weight: 11.5, topicIds: run('M', 1, 3) },
    { title: 'Securities and portfolios', weight: 25, topicIds: run('M', 4, 6) },
    { title: 'Securitisation, mutual funds and derivatives', weight: 25, topicIds: run('M', 7, 9) },
    { title: 'Foreign exchange and interest rates', weight: 22.5, topicIds: run('M', 10, 12) },
    { title: 'Valuation and restructuring', weight: 12.5, topicIds: run('M', 13, 14) },
    { title: 'Start-up finance', weight: 3.5, topicIds: ['M15'] },
  ]),
  V: whole(18, 13, [11, 12], [
    { title: 'Quality control, standards and other assurance', weight: 50, topicIds: run('V', 1, 12) },
    { title: 'Digital audit', weight: 4.5, topicIds: ['V13'] },
    { title: 'Groups, sectors and investigation', weight: 20.5, topicIds: run('V', 14, 19) },
    { title: 'Sustainability assurance', weight: 4.5, topicIds: ['V20'] },
    { title: 'Professional ethics', weight: 20.5, topicIds: run('V', 21, 22) },
  ]),
  D: whole(14, 14, [7, 14], [
    { title: 'Computing income and tax of entities', weight: 28.5, topicIds: run('D', 1, 9) },
    { title: 'Trusts, tax planning and digital transactions', weight: 14, topicIds: run('D', 10, 12) },
    { title: 'Collection, assessment and disputes', weight: 25, topicIds: run('D', 13, 19) },
    { title: 'International taxation', weight: 32.5, topicIds: run('D', 20, 25) },
  ]),
  X: whole(22, 12, [11, 12], [
    { title: 'Levy, supply, value and input tax credit', weight: 44, topicIds: run('X', 1, 7) },
    { title: 'GST procedures and refunds', weight: 16, topicIds: run('X', 8, 15) },
    { title: 'GST assessment, demands and disputes', weight: 20, topicIds: run('X', 16, 20) },
    { title: 'Customs duty, classification and valuation', weight: 10.5, topicIds: run('X', 21, 24) },
    { title: 'Customs procedures and trade policy', weight: 9.5, topicIds: run('X', 25, 27) },
  ]),
  I: {
    marks: 100,
    objective: 20,
    msPerMark: OPEN_BOOK_PACE,
    written: null,
    half: null,
    sections: [
      { title: 'Working a case', weight: 20, topicIds: run('I', 1, 2) },
      { title: 'Integrated cases', weight: 80, topicIds: run('I', 3, 7) },
      { title: 'Full case studies', weight: 0, topicIds: ['I08'] },
    ],
  },
};

/** The topic whose cases, each followed by its written part, are the open-book paper's case studies. */
export const CASE_STUDY_TOPIC = 'I08';
/** The case studies a learner answers: four of the five in a full paper, both in a half. */
export const CASE_STUDIES = { full: { set: 5, answer: 4 }, half: { set: 2, answer: 2 } } as const;
/** Marks of one case study: 10 multiple choice and 15 written. */
export const CASE_STUDY_MARKS = 25;
