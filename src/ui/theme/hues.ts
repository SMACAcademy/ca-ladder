import type { CourseId } from '@/content/types';

/**
 * A subject keeps its colour from Foundation to Final: accounts, law and audit, numbers and finance,
 * economics and strategy, and tax.
 */
const HUE: Record<CourseId, string> = {
  A: 'paper-a',
  B: 'paper-a',
  R: 'paper-a',
  L: 'paper-l',
  C: 'paper-l',
  U: 'paper-l',
  V: 'paper-l',
  Q: 'paper-q',
  K: 'paper-q',
  F: 'paper-q',
  M: 'paper-q',
  E: 'paper-e',
  S: 'paper-e',
  I: 'paper-e',
  T: 'learn',
  G: 'learn',
  D: 'learn',
  X: 'learn',
};

/** The class that gives a card (and everything in it) a paper's hue: --hue and --hue-soft. */
export const paperHue = (courseId: CourseId): string => `fl-hue-${HUE[courseId]}`;
