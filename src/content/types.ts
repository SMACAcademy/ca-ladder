/**
 * A paper (or half of a split paper), by its letter; a topic id is the letter and two digits.
 * Foundation: A Accounting, L Business Laws, Q Quantitative Aptitude, E Business Economics.
 * Intermediate: B Advanced Accounting, C Corporate and Other Laws, T Income-tax, G GST, K Costing, U Auditing,
 * F Financial Management, S Strategic Management.
 * Final: R Financial Reporting, M Advanced Financial Management, V Advanced Auditing, D Direct Tax, X Indirect Tax,
 * I Integrated Business Solutions.
 */
export const COURSE_IDS = ['A', 'L', 'Q', 'E', 'B', 'C', 'T', 'G', 'K', 'U', 'F', 'S', 'R', 'M', 'V', 'D', 'X', 'I'] as const;
export type CourseId = (typeof COURSE_IDS)[number];
export type Difficulty = 'easy' | 'medium' | 'complex';
export type QuestionKind = 'mcq' | 'tf' | 'numeric' | 'entry' | 'format' | 'set' | 'long';

export interface Table {
  caption?: string;
  head: string[];
  rows: string[][];
}

/** `text` uses **bold** and \n only. */
export interface RichText {
  text: string;
  tables?: Table[];
}

export interface WorkingStep {
  title: string;
  text: string;
}

export interface CommonError<V> {
  value: V;
  mistake: string;
  why: string;
  key?: true;
}

export interface QuestionBase {
  id: string;
  templateId: string;
  topicId: string;
  conceptId: string;
  kind: QuestionKind;
  difficulty: Difficulty;
  marks: number;
  prompt: RichText;
  conventions: string[];
  hints: string[];
  working: WorkingStep[];
  explanation: string;
}

export type OptionId = 'a' | 'b' | 'c' | 'd';

export interface McqQuestion extends QuestionBase {
  kind: 'mcq';
  options: { id: OptionId; text: string }[];
  answer: OptionId;
  errors: CommonError<OptionId>[];
}

export interface TfQuestion extends QuestionBase {
  kind: 'tf';
  answer: boolean;
  reason: string;
  errors: CommonError<boolean>[];
}

export type NumericUnit = 'rupees' | 'percent' | 'ratio' | 'count' | 'years' | 'months' | 'plain';

export interface NumericQuestion extends QuestionBase {
  kind: 'numeric';
  unit: NumericUnit;
  answer: number;
  tolerance: number;
  display: string;
  errors: CommonError<number>[];
}

export interface EntryLine {
  account: string;
  side: 'dr' | 'cr';
  amount: number;
}

export interface EntryQuestion extends QuestionBase {
  kind: 'entry';
  accounts: string[];
  answer: EntryLine[];
  narration: string;
  errors: CommonError<EntryLine[]>[];
}

export interface FormatRow {
  label: string;
  cells: (number | null)[];
  given?: boolean;
  subtotal?: boolean;
}

export interface FormatQuestion extends QuestionBase {
  kind: 'format';
  title: string;
  columns: string[];
  labels: string[];
  answer: FormatRow[];
  alternatives: Record<string, string[]>;
  errors: CommonError<string>[];
}

export interface SetQuestion extends QuestionBase {
  kind: 'set';
  items: Exclude<Question, SetQuestion>[];
}

export interface LongQuestion extends QuestionBase {
  kind: 'long';
  steps: { text: string; marks: number }[];
}

export type Question =
  | McqQuestion
  | TfQuestion
  | NumericQuestion
  | EntryQuestion
  | FormatQuestion
  | SetQuestion
  | LongQuestion;

export type Response =
  | { kind: 'mcq'; option: OptionId }
  | { kind: 'tf'; value: boolean }
  | { kind: 'numeric'; text: string }
  | { kind: 'entry'; lines: EntryLine[] }
  | { kind: 'format'; rows: { label: string; cells: (number | null)[] }[] }
  | { kind: 'set'; items: Response[] }
  | { kind: 'long'; tickedSteps: number[] }
  | { kind: 'timeout' }
  | { kind: 'skip' };

export interface MarkResult {
  correct: boolean;
  score: number;
  maxScore: number;
  feedback?: { mistake: string; why: string };
  /** Format questions only: per answer row, per cell; given rows and unscored (blank) cells are true. */
  cells?: boolean[][];
}

export interface Concept {
  id: string;
  title: string;
  oneLiner: string;
  /** Ids of related concepts in the same pack. */
  links: string[];
}

export type LessonBlock =
  | { type: 'text'; md: string }
  | { type: 'example'; title: string; md: string; table?: Table }
  | { type: 'steps'; title: string; steps: { title: string; md: string }[] }
  | { type: 'table'; table: Table }
  | { type: 'diagram'; svg: string; alt: string }
  | { type: 'check'; question: Question }
  | { type: 'why'; md: string };

export interface Card {
  id: string;
  conceptId: string;
  front: string;
  back: string;
  example: string;
  usualMistake: string;
}

export type LevelKind =
  | 'lesson'
  | 'cards'
  | 'recognition'
  | 'practice'
  | 'guided'
  | 'medium'
  | 'complex'
  | 'mixed'
  | 'challenge'
  | 'lookback'
  | 'long';

export interface QuestionSource {
  templateIds?: string[];
  difficulty?: Difficulty[];
  kinds?: QuestionKind[];
  conceptIds?: string[];
  handwrittenIds?: string[];
  /** Lookback levels draw from these earlier topics. */
  topicIds?: string[];
}

export interface LevelSpec {
  id: string;
  kind: LevelKind;
  title: string;
  count: number;
  passMark: number;
  source: QuestionSource;
  hintsOpen?: boolean;
  /** Per-question timer override for challenge levels, in seconds. */
  timerSeconds?: number;
}

export interface TopicPack {
  topic: {
    id: string;
    courseId: CourseId;
    unitId: string;
    unitTitle: string;
    title: string;
    summary: string;
    order: number;
    /** Theory-heavy topic: needs at least 15 cards (always true for courseId 'L'). */
    theory?: boolean;
  };
  concepts: Concept[];
  lesson: LessonBlock[];
  cards: Card[];
  handwritten: Question[];
  ladder: LevelSpec[];
  glossary: { term: string; definition: string }[];
}

export interface OutlineTopicEntry {
  id: string;
  title: string;
  order: number;
  levels: { id: string; kind: LevelKind; title: string }[];
  /** The topic's concepts (id and title), in pack order: enough to draw the concept map before the topic loads. */
  concepts: { id: string; title: string }[];
  counts: { concepts: number; cards: number; handwritten: number; templates: number };
}

/** The outline as the app holds it at runtime (public/outline.2.json, unpacked by src/content/outlineWire.ts). */
export interface Outline<Topic = OutlineTopicEntry> {
  generatedAt: string;
  courses: {
    id: CourseId;
    title: string;
    units: {
      id: string;
      title: string;
      topics: Topic[];
    }[];
  }[];
}

/** Shape of src/generated/outline.json. A summary reaches only its own topic's page, at build time. */
export type GeneratedOutline = Outline<OutlineTopicEntry & { summary: string }>;
