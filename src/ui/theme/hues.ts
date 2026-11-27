import type { CourseId } from '@/content/types';

/** The class that gives a card (and everything in it) a paper's hue: --hue and --hue-soft. */
export const paperHue = (courseId: CourseId): string => `fl-hue-paper-${courseId.toLowerCase()}`;
