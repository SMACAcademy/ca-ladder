import type { ExamId } from '../exams';

/**
 * The CA course as a student meets it: who can join, the exams, the training and what must be done by when.
 * Every rule here comes from docs/plans/three-levels/route-facts.md (with its source). The whole scheme is under
 * review since July 2026, so facts that can change live in this file and nowhere else.
 */
export const ROUTE_CHECKED = '23 December 2026';

export interface RouteStep {
  id: string;
  title: string;
  /** How long it takes, or when it is done. */
  time: string;
  /** What to do and the rules that matter, in order. */
  points: readonly string[];
  /** The exam the step prepares for, when it is one. */
  exam?: ExamId;
  /** What students often get wrong about the step. */
  watch?: string;
}

export const ROUTE: readonly RouteStep[] = [
  {
    id: 'join-foundation',
    title: 'Join CA Foundation',
    time: 'Any time after Class 10',
    points: [
      'Register on the Self Service Portal after passing Class 10.',
      'Sit the exam once you have been registered for 4 months and have passed or appeared in Class 12.',
      'Last dates to register: 1 January for May, 1 May for September, 1 September for the next January.',
      'A registration stays valid for 4 years.',
    ],
    watch: 'Graduates can skip this step. See “Direct entry” below.',
  },
  {
    id: 'foundation',
    title: 'Pass CA Foundation',
    time: 'January, May or September',
    exam: 'foundation',
    points: [
      'Four papers of 100 marks. Papers 1 and 2 are written, 3 hours each. Papers 3 and 4 are objective, 2 hours each.',
      'In Papers 3 and 4, a wrong answer loses a quarter of the question’s marks.',
      'To pass: 40% in every paper and 50% of the total, in one sitting. No paper can be carried forward.',
    ],
    watch: 'Many older charts still show June and December exams. The exam is now held in January, May and September.',
  },
  {
    id: 'join-intermediate',
    title: 'Join CA Intermediate',
    time: '8 months before the exam',
    points: [
      'Register for both groups after passing Foundation and Class 12.',
      'You need 8 months of study before your first exam. Last dates: 1 January for September, 1 May for the next January, 1 September for the next May.',
      'Direct entry, without Foundation: commerce graduates with 55%, other graduates with 60%, or those who have passed the intermediate level of the company secretary or cost accountant course.',
      'Final-year degree students may register for direct entry provisionally.',
      'A registration stays valid for 5 years and can be renewed once.',
    ],
  },
  {
    id: 'intermediate',
    title: 'Pass both groups of CA Intermediate',
    time: 'January, May or September',
    exam: 'intermediate',
    points: [
      'Six papers of 100 marks in two groups, 3 hours each. Take the groups together or one at a time.',
      'Each paper has 30 marks of case-scenario questions and 70 marks of written answers. A wrong answer loses nothing, so leave no question blank.',
      'To pass a group: 40% in every paper and 50% of the group’s total.',
      'If you fail a group but score 60% or more in a paper, you need not write that paper again for the next 3 exams.',
    ],
    watch: 'An exemption does not last for ever. After the 3 exams you get one chance to make it permanent, and the other papers then need 50% each.',
  },
  {
    id: 'icitss',
    title: 'Do the first office course (ICITSS)',
    time: 'About 4 weeks, before training',
    points: ['An information technology course of 15 days and an orientation course of 15 days.', 'Finish both before practical training starts.'],
  },
  {
    id: 'training',
    title: 'Complete practical training',
    time: '2 years',
    points: [
      'Train under a chartered accountant after passing both Intermediate groups. You get 12 days of leave a year.',
      'You may spend the last 9 to 12 months in industry. Tell your principal 3 months ahead.',
      'You are paid a monthly stipend. The amount depends on the size of the city and the year of training.',
      'Register for Final any time after both groups. Begin Financial Reporting and direct tax in the first year.',
    ],
    watch: 'Training starts after both groups, not after one, and lasts 2 years, not 3.',
  },
  {
    id: 'spom',
    title: 'Pass the four self-paced modules (SPOM)',
    time: 'During training',
    points: [
      'Set A: Corporate and Economic Laws. Set B: Strategic Cost and Performance Management. Both are compulsory.',
      'Set C: choose one of ten subjects, such as International Taxation, Forensic Accounting or Valuation. Set D: choose one of four, such as Entrepreneurship or the Constitution.',
      'Study online, then sit a computer test in each set. The pass mark is 50%, and you may try as often as you need.',
    ],
    watch: 'Sets A and B come back in the last Final paper, so keep your notes. The test centre closes for some days before exams: do not leave a set to the last week.',
  },
  {
    id: 'aicitss',
    title: 'Do the advanced course (AICITSS)',
    time: 'About 4 weeks, after training',
    points: ['Advanced information technology, with a computer test held every month, and management and communication skills.', 'Finish it before the cut-off date for your Final exam.'],
  },
  {
    id: 'final',
    title: 'Pass both groups of CA Final',
    time: 'May or November',
    exam: 'final',
    points: [
      'You may sit Final once 6 months have passed since your training ended, with all four modules and the advanced course done.',
      'Six papers of 100 marks in two groups. Papers 1 to 5 are 3 hours each, with 30 marks of case-scenario questions and 70 marks of written answers.',
      'Paper 6 is an open-book paper of 4 hours. It gives five case studies of 25 marks, and you answer any four. Each has 10 marks of objective questions and 15 marks of written answers.',
      'Passing and exemptions follow the same rules as Intermediate.',
    ],
    watch: 'Final has been held only twice a year, in May and November, since May 2026.',
  },
  {
    id: 'member',
    title: 'Become a member',
    time: 'After passing Final',
    points: ['Apply for membership. You can then use the letters CA before your name.', 'To practise on your own account you also need a certificate of practice.'],
  },
];

/** Dates that close soon, dropped from the page once they have passed. */
export const DEADLINES: readonly { date: string; what: string; expected?: true }[] = [
  { date: '2027-01-01', what: 'Last day to register for Foundation May 2027, or for Intermediate September 2027', expected: true },
  { date: '2027-03-03', what: 'Exam form for May 2027 opens' },
  { date: '2027-03-16', what: 'Exam form for May 2027 closes (19 March with a late fee)' },
  { date: '2027-05-01', what: 'Last day to register for Foundation September 2027, or for Intermediate January 2028', expected: true },
];

/** A year-by-year example: a student who passes everything the first time. */
export const EXAMPLE_ROUTE: readonly [when: string, what: string][] = [
  ['May 2027', 'Foundation'],
  ['September 2027', 'Register for Intermediate'],
  ['May 2028', 'Intermediate, both groups'],
  ['August 2028 to August 2030', 'Practical training, with the four modules and early Final study'],
  ['September to December 2030', 'Advanced course and full-time study'],
  ['May 2031', 'Final, both groups'],
];

/** Which law each exam tests, where a change matters. */
export const LAW_NOTES: readonly string[] = [
  'Income-tax: from May 2027, Intermediate and Final are examined on the Income-tax Act, 2025, for tax year 2026-27. The Intermediate exam of January 2027 is still on the Act of 1961. The tax topics here teach the 2025 Act.',
  'GST: check the statutory update published before each exam, because rates and notifications change through the year.',
  'Accounting: Intermediate uses the Accounting Standards (AS). Final uses Indian Accounting Standards (Ind AS).',
];

export interface LinkGroup {
  title: string;
  links: readonly { label: string; href: string; note?: string }[];
}

/** Official pages for students, each opened and checked on ROUTE_CHECKED. */
export const OFFICIAL_LINKS: readonly LinkGroup[] = [
  {
    title: 'Register, apply and check results',
    links: [
      { label: 'Self Service Portal', href: 'https://eservices.icai.org/', note: 'Registration, exam forms, admit cards and training forms' },
      { label: 'Announcements', href: 'https://www.icai.org/category/announcements', note: 'Exam dates and changes: look here first' },
      { label: 'Exam page', href: 'https://www.icai.org/post/exam', note: 'Fees, forms and guidance notes' },
      { label: 'Results', href: 'https://caresults.icai.org/' },
      { label: 'Student help desk', href: 'https://icai-call-sahayata.icai.org/' },
    ],
  },
  {
    title: 'Syllabus and official books',
    links: [
      { label: 'Syllabus', href: 'https://www.icai.org/post/syllabus-nset' },
      { label: 'Foundation books', href: 'https://www.icai.org/post/foundation-nset' },
      { label: 'Intermediate books and model papers', href: 'https://www.icai.org/post/intermediate-nset' },
      { label: 'Final books and model papers', href: 'https://www.icai.org/post/final-nset' },
      { label: 'Marks for each section', href: 'https://www.icai.org/post/section-wise-weightages-nset' },
      { label: 'Revision charts (Saransh)', href: 'https://www.icai.org/post/saransh-nset' },
      { label: 'Students’ journal', href: 'https://www.icai.org/post/students-journal-the-chartered-accountant-student' },
    ],
  },
  {
    title: 'Past papers, mocks and revision papers',
    links: [
      { label: 'Revision test papers, all levels', href: 'https://www.icai.org/post/revision-test-papers', note: 'Published before each exam, with changes in law' },
      { label: 'Mock test papers', href: 'https://boslive.icai.org/education_content.php?p=Mock%20Test%20Papers' },
      { label: 'Register for a mock test', href: 'https://bosmtp.icai.org/' },
      { label: 'Question papers, Intermediate', href: 'https://www.icai.org/post/question-papers-intermediate-course' },
      { label: 'Suggested answers, Intermediate', href: 'https://www.icai.org/post/suggested-answer-intermediate' },
      { label: 'Question papers, Final', href: 'https://www.icai.org/post/question-papers-final-course' },
      { label: 'Suggested answers, Final', href: 'https://www.icai.org/post/suggested-answer-final-course' },
      { label: 'Case-scenario booklets', href: 'https://www.icai.org/post/case-scenarios-booklet', note: 'Practice for the 30 marks of objective questions' },
      { label: 'Case studies for Final Paper 6', href: 'https://boslive.icai.org/sm_chapter_details.php?p_id=18&m_id=74' },
    ],
  },
  {
    title: 'Classes, courses and modules',
    links: [
      { label: 'Free live and recorded classes', href: 'https://boslive.icai.org/' },
      { label: 'Self-paced modules: books', href: 'https://www.icai.org/post/self-paced-online-modules-nset' },
      { label: 'Self-paced modules: learning site', href: 'https://lms.icai.org/' },
      { label: 'Self-paced modules: tests', href: 'https://spmt.icai.org/' },
      { label: 'Book ICITSS and AICITSS courses', href: 'https://www.icaionlineregistration.org/' },
      { label: 'Advanced IT test', href: 'https://advit.icai.org/' },
      { label: 'Student activities', href: 'https://bosactivities.icai.org/' },
    ],
  },
  {
    title: 'The law itself',
    links: [
      { label: 'India Code', href: 'https://indiacode.gov.in/', note: 'Every central Act, free' },
      { label: 'Income-tax department', href: 'https://www.incometaxindia.gov.in/', note: 'The Income-tax Act, 2025, rules and circulars' },
      { label: 'Income-tax e-filing', href: 'https://www.incometax.gov.in/' },
      { label: 'GST and customs law', href: 'https://taxinformation.cbic.gov.in/' },
      { label: 'GST portal', href: 'https://www.gst.gov.in/' },
      { label: 'Customs (ICEGATE)', href: 'https://www.icegate.gov.in/' },
      { label: 'Foreign trade (DGFT)', href: 'https://www.dgft.gov.in/' },
      { label: 'Ministry of Corporate Affairs', href: 'https://www.mca.gov.in/', note: 'Companies Act, LLP Act and Ind AS' },
      { label: 'Reserve Bank of India', href: 'https://www.rbi.org.in/' },
      { label: 'SEBI', href: 'https://www.sebi.gov.in/' },
      { label: 'Insolvency and Bankruptcy Board', href: 'https://ibbi.gov.in/' },
      { label: 'NFRA', href: 'https://nfra.gov.in/', note: 'Audit quality and inspection reports' },
    ],
  },
];
