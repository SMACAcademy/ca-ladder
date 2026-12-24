import type { ExamSitting } from '@/content/exams';
import type { CourseId, Difficulty, MarkResult, QuestionKind, Response } from '@/content/types';

export interface Learner {
  id: string;
  nickname: string;
  courseId: CourseId;
  createdAt: number;
  dailyGoalXp: 20 | 50 | 100 | 200;
  avatar: number;
  /**
   * The sitting the learner is aiming for; absent means not set (and on learners from before it could
   * be chosen). `undefined` in an `updateLearner` patch clears it.
   */
  examSitting?: ExamSitting | undefined;
}

/** Why a question was missed, as the learner chose after the miss. */
export type MissTag = 'concept' | 'rule' | 'calculation' | 'misread' | 'careless' | 'rushed';

export type EventType =
  | 'learner_created'
  | 'learner_updated'
  | 'learner_deleted'
  | 'course_switched'
  | 'attempt'
  | 'level_result'
  | 'card_review'
  | 'xp'
  | 'session_started'
  | 'session_abandoned'
  | 'mistake_tagged'
  | 'mock_started'
  | 'mock_answer'
  | 'mock_submitted'
  | 'mock_marked';

/** A mock paper set: its questions and its deadline (`startedAt` plus the paper's time). */
/**
 * How a mock of CA Intermediate or CA Final is set. Its multiple-choice questions come first, one id each: a question
 * of a case has its case's id with `#1`, `#2`... after it. The written questions follow, in `groups`.
 */
export interface WrittenPaper {
  /** The most the paper can earn: the marks of everything that must be answered. */
  marks: number;
  /** The numbered questions (or case studies), each with the ids of its parts. */
  groups: { label: string; ids: string[]; compulsory: boolean }[];
  /** How many of the groups that are not compulsory are to be answered. */
  answerAny: number;
}

export interface MockStartedPayload {
  mockId: string;
  /** A full paper, half of one, a short sprint, or one topic (`MockKind`). */
  kind: 'full' | 'half' | 'sprint' | 'topic';
  courseId: CourseId;
  /** The topic of a topic test. */
  topicId?: string;
  seed: string;
  questionIds: string[];
  startedAt: number;
  deadline: number;
  /** A full paper with every chapter live. */
  isFull: boolean;
  /** Only on a paper of CA Intermediate or CA Final. */
  paper?: WrittenPaper;
}

/** A change to one answer of a mock; the latest per question counts. */
export interface MockAnswerPayload {
  mockId: string;
  questionId: string;
  /** The option chosen, or 'done' for a written answer finished on paper; null when the answer was cleared. */
  option: string | null;
  marked: boolean;
  /** Time spent on the question so far, in all (not since the last change). */
  msSpent: number;
}

/** A mock handed in by the learner (`submit`) or when its time ran out (`time`, at the deadline). */
export interface MockSubmittedPayload {
  mockId: string;
  reason: 'submit' | 'time';
  at: number;
}

/** The learner's own marking of a written answer of a handed-in mock; the latest per question counts. */
export interface MockMarkedPayload {
  mockId: string;
  questionId: string;
  /** The steps of the marking scheme the answer made. */
  ticked: number[];
  /** The marks of those steps. */
  score: number;
}

export interface EventPayload {
  attempt: {
    sessionId: string;
    levelId: string;
    questionId: string;
    templateId: string;
    /** Absent on attempts saved before concepts were keyed per topic. */
    topicId?: string;
    conceptId: string;
    kind: QuestionKind;
    difficulty: Difficulty;
    response: Response;
    result: MarkResult;
    hintsUsed: number;
    ms: number;
  };
  level_result: {
    sessionId: string;
    levelId: string;
    score: number;
    max: number;
    passed: boolean;
    stars: 0 | 1 | 2 | 3;
    questionIds: string[];
  };
  card_review: {
    cardId: string;
    topicId: string;
    grade: 'again' | 'good' | 'easy';
    nextDue: number;
    /** Days until the next review. */
    interval: number;
    state: 'new' | 'learning' | 'known';
  };
  xp: {
    amount: number;
    reason: 'answer' | 'first_try' | 'level_pass' | 'challenge_pass' | 'hint' | 'daily_goal' | 'card' | 'mistake_fixed' | 'mission_bonus' | 'challenge_bonus';
  };
  session_started: { sessionId: string; levelId: string; seed: string; questionIds: string[] };
  session_abandoned: { sessionId: string };
  /** The learner's reason for a miss; the latest tag per question counts. */
  mistake_tagged: { sessionId: string; questionId: string; tag: MissTag };
  learner_created: Learner;
  learner_updated: Partial<Learner>;
  learner_deleted: Record<string, never>;
  course_switched: { from: CourseId; to: CourseId };
  mock_started: MockStartedPayload;
  mock_answer: MockAnswerPayload;
  mock_submitted: MockSubmittedPayload;
  mock_marked: MockMarkedPayload;
}

/**
 * What a committed write changed. `appended`: only these events were added to the log (as stored,
 * with their assigned ids, in commit order) and nothing else changed. `reset`: anything else
 * (learner rows, settings, removals, a restore) - readers must re-read.
 */
export type StoreChange = { kind: 'appended'; events: StoredEvent[] } | { kind: 'reset' };

export interface StoredEvent<T extends EventType = EventType> {
  id?: number;
  learnerId: string;
  courseId: CourseId;
  type: T;
  at: number;
  payload: EventPayload[T];
}

/** The look of the app: colours, fonts and surfaces. Light or dark is chosen separately. */
export type Skin = 'quantmaster' | 'lumen';

export interface DeviceSettings {
  /** Absent on devices and backups from before the look could be chosen: QuantMaster applies. */
  skin?: Skin;
  theme: 'light' | 'dark' | 'system';
  reducedMotion: 'system' | 'on';
  celebrations: boolean;
  sound: boolean;
  challengeTimer: boolean;
  unlockAll: boolean;
  activeLearnerId: string | null;
  storageWarningSeen: boolean;
  /** The learner closed the install hint; it is not offered again on this device. */
  installHintDismissed: boolean;
}

export interface StoreDump {
  learners: Learner[];
  events: StoredEvent[];
  settings: DeviceSettings;
}

/** The only storage API the rest of the app sees. */
export interface Store {
  /** One transaction: every event is written, or none is. Throws UnknownLearnerError. */
  appendEvents(events: StoredEvent[]): Promise<void>;
  /** Insertion order (ascending id). `since` keeps events with `at >= since`. */
  eventsFor(learnerId: string, opts?: { courseId?: CourseId; since?: number }): Promise<StoredEvent[]>;
  /** Oldest learner first. */
  listLearners(): Promise<Learner[]>;
  /** Writes the learner and its `learner_created` event in one transaction. */
  createLearner(l: Omit<Learner, 'id' | 'createdAt'>): Promise<Learner>;
  /** Writes the change and a `learner_updated` event in one transaction. Throws UnknownLearnerError. */
  updateLearner(id: string, patch: Partial<Learner>): Promise<void>;
  /** Removes the learner and all its events in one transaction. Unknown ids are a no-op. */
  deleteLearner(id: string): Promise<void>;
  /**
   * Removes the learner's events whose type is not in `keepTypes`, in one transaction, and
   * returns how many were removed. Other learners' events and every remaining event id are
   * untouched. Throws UnknownLearnerError (nothing removed). Notifies only when something was removed.
   */
  deleteEventsFor(learnerId: string, keepTypes: EventType[]): Promise<number>;
  /**
   * One transaction: inserts `learners` exactly as given (their ids and createdAt are kept; an id
   * already on this device, or repeated in the list, throws) and appends `events`, which may name
   * these or existing learners. All or nothing; nothing already stored is changed or removed.
   * Used by the backup merge. With nothing to write it is a no-op that does not notify.
   */
  addLearners(learners: Learner[], events?: StoredEvent[]): Promise<void>;
  getSettings(): Promise<DeviceSettings>;
  setSettings(patch: Partial<DeviceSettings>): Promise<DeviceSettings>;
  dump(): Promise<StoreDump>;
  /** Clears learners, events and settings and writes `d` in one transaction. */
  replaceAll(d: StoreDump): Promise<void>;
  /** Called after every committed write, with what changed. Returns an unsubscribe function. */
  subscribe(listener: (change: StoreChange) => void): () => void;
  readonly persistent: boolean;
}

/** Thrown when an event or update names a learner that does not exist. Nothing is written. */
export class UnknownLearnerError extends Error {
  readonly learnerId: string;
  constructor(learnerId: string) {
    super(`Unknown learner: ${learnerId}`);
    this.name = 'UnknownLearnerError';
    this.learnerId = learnerId;
  }
}
