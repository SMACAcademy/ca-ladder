'use client';

import { useMemo } from 'react';
import { examOf, type Exam } from '@/content/exams';
import type { CourseId } from '@/content/types';
import type { StoredEvent } from '@/storage';
import { useToast } from '@/ui/components/Toast';
import { serialSwitcher } from './actions';
import { useSnapshot, useStore } from './StoreProvider';

/** The paper to open an exam on: the one of its papers the learner worked in last, else its first paper. */
export function paperToOpen(exam: Exam, events: readonly StoredEvent[]): CourseId {
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const courseId = events[i]?.courseId;
    if (courseId && exam.papers.includes(courseId)) return courseId;
  }
  return exam.papers[0] as CourseId;
}

/**
 * The exam in use, which is the exam of the learner's paper, and a way to change it: `choose` makes the
 * paper last used in that exam the learner's paper. Null without a learner. `choose` says how it went in a
 * toast and resolves to whether the exam was switched.
 */
export function useExamChoice(): { exam: Exam; choose: (exam: Exam) => Promise<boolean> } | null {
  const store = useStore();
  const toast = useToast();
  const { learner, events } = useSnapshot();
  const switchTo = useMemo(() => serialSwitcher(store), [store]);
  if (!learner) return null;
  const current = examOf(learner.courseId);
  return {
    exam: current,
    choose: async (exam) => {
      if (exam.id === current.id) return true;
      try {
        await switchTo(learner, paperToOpen(exam, events));
        toast.show(`Switched to ${exam.title}.`);
        return true;
      } catch (err) {
        console.error(err);
        toast.show('The exam could not be switched. Try again.', 'error');
        return false;
      }
    },
  };
}
