import type { CourseId } from '@/content/types';
import type { PracticeMode } from '@/learning/practiceId';

/** Every in-app URL (static export with trailing slashes). */
export const routes = {
  home: '/',
  learners: '/learners/',
  /** The landing page: what the app is, for a first visit (no learner yet). It has no app chrome. */
  welcome: '/welcome/',
  settings: '/settings/',
  offline: '/offline/',
  /** The CA path: every step from joining to membership, with dates and deadlines. */
  path: '/path/',
  /** One idea followed through the levels, and what changes in the way of thinking. */
  compare: '/path/compare/',
  /** How to study each paper, the order of the topics, and revision by the week. */
  plan: '/path/plan/',
  /** Official pages for students. */
  links: '/path/links/',
  cards: '/cards/',
  practice: '/practice/',
  /** Open mistakes and how many have been put right; reached from the Practice screen. */
  mistakes: '/mistakes/',
  /** Topic practice: the list of topics to choose from. */
  practiceTopics: '/practice/topic/',
  /** Marathon: choose what to practise, then run until stopped. */
  marathon: '/practice/marathon/',
  /** The daily mission: cards to revise, then questions picked for today. */
  mission: '/practice/mission/',
  /** Totals, per-paper figures and recent activity. */
  progress: '/progress/',
  /** Mock papers: the exam-style rehearsals of the objective papers and their history. */
  mocks: '/mock/',
  /** The mock papers hub with a paper chosen. */
  mockPaper: (courseId: CourseId) => `/mock/?paper=${courseId}`,
  /**
   * Keypad Coach, the number pad and calculator trainer: a static page (public/numpad/index.html) outside the
   * Next router. Link to it with a plain <a href>, never <Link>; see needsFullLoad.
   */
  numpad: '/numpad/',
  course: (courseId: CourseId) => `/course/${courseId}/`,
  topic: (topicId: string) => `/topic/${topicId}/`,
  /** The printable quick sheet of a topic. */
  topicSheet: (topicId: string) => `/topic/${topicId}/sheet/`,
  play: (levelId: string) => `/play/?level=${encodeURIComponent(levelId)}`,
  /** A practice set: `scope` is a topic id, a concept key (`<topicId>:<conceptId>`) or a paper, by mode (mistakes: the paper). */
  practicePlay: (mode: PracticeMode, scope: string) => `/practice/play/?mode=${mode}&scope=${encodeURIComponent(scope)}`,
  /** A mock paper being sat. */
  mockRun: (mockId: string) => `/mock/run/?id=${encodeURIComponent(mockId)}`,
  /** A handed-in mock paper's result. */
  mockResult: (mockId: string) => `/mock/result/?id=${encodeURIComponent(mockId)}`,
} as const;

/** True for addresses served as static files outside the Next router, which need a full page load to open. */
export function needsFullLoad(href: string): boolean {
  return href === routes.numpad || href.startsWith(routes.numpad);
}

/** '/settings/' and '/settings' compare equal. */
export function samePath(a: string, b: string): boolean {
  const strip = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
  return strip(a) === strip(b);
}
