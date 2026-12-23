// Build-time only (page props in app/**): client code must not import this, or the whole file would travel in every page.
import type { ExamId } from '../exams';
import { SYLLABUS } from '../syllabus';
import type { CourseId } from '../types';
import chaptersJson from './chapters.json';
import studyJson from './study-path.json';

/** How to study a paper: the order to take its topics in, the time to plan, and how the exam asks it. */
export interface PaperPlan {
  /** Every topic of the paper, in the order to study them. */
  startWith: string[];
  why: string;
  /** Planned study hours, such as "200-250" (a coach's estimate). */
  hours: string;
  howItIsExamined: string;
  habit: string;
  trap: string;
}

/** One idea followed through the levels, with what changes in the way of thinking. */
export interface Thread {
  id: string;
  title: string;
  idea: string;
  steps: { topic: string; what: string }[];
  thinkDifferently: string;
  trap: string;
}

export interface PaperOrder {
  exam: ExamId;
  group: number;
  order: CourseId[];
  why: string;
}

export interface RevisionStep {
  exam: ExamId;
  weeksBefore: string;
  do: string;
}

const study = studyJson as unknown as {
  paperOrder: PaperOrder[];
  papers: Record<CourseId, PaperPlan>;
  prerequisites: Record<string, string[]>;
  threads: Thread[];
  revision: RevisionStep[];
  duringTraining: string[];
};

export const { paperOrder: PAPER_ORDER, papers: PAPER_PLANS, threads: THREADS, revision: REVISION, duringTraining: DURING_TRAINING } = study;
export const PREREQUISITES: Readonly<Record<string, readonly string[]>> = study.prerequisites;

const CHAPTER_BASE = 'https://resource.cdn.icai.org/';
const chapters = chaptersJson as unknown as Record<string, [title: string, file: string][]>;

/** The chapters of the official book a topic covers, each a PDF; none for Foundation (its books are linked from /path/links/). */
export function officialChapters(topicId: string): { title: string; href: string }[] {
  return (chapters[topicId] ?? []).map(([title, file]) => ({ title, href: CHAPTER_BASE + file }));
}

const titles = new Map(SYLLABUS.map((t) => [t.id, t.title]));

/** A topic to link to, with its title. */
export interface TopicRef {
  id: string;
  title: string;
}

export const topicRef = (id: string): TopicRef => ({ id, title: titles.get(id) ?? id });

/** What a topic page shows about the topic's place in the course. */
export interface TopicPlace {
  /** Topics to know first. */
  before: TopicRef[];
  /** The ideas that run through this topic, each with its steps at the levels. */
  threads: { id: string; title: string; steps: (TopicRef & { what: string })[]; thinkDifferently: string }[];
  /** The official chapters, as PDFs. */
  chapters: { title: string; href: string }[];
}

export function topicPlace(topicId: string): TopicPlace {
  return {
    before: (PREREQUISITES[topicId] ?? []).map(topicRef),
    threads: THREADS.filter((t) => t.steps.some((s) => s.topic === topicId)).map(({ id, title, steps, thinkDifferently }) => ({
      id,
      title,
      thinkDifferently,
      steps: steps.map((s) => ({ ...topicRef(s.topic), what: s.what })),
    })),
    chapters: officialChapters(topicId),
  };
}
