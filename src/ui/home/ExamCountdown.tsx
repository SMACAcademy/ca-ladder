'use client';

import Link from 'next/link';
import { EXAM_SITTINGS, examOf, sittingCountdown, type ExamId, type ExamSitting } from '@/content/exams';
import type { Learner } from '@/storage';
import { Icon } from '@/ui/components/Icon';
import { useLocalDay } from '@/ui/practice/daily/useDailyState';
import { routes } from '@/ui/routes';

/** What the countdown says: a sentence, then (when there is something to choose) words that link to Settings. */
export interface CountdownCopy {
  text: string;
  settingsLink: string | null;
}

/** The countdown's words for the learner's sitting of an exam on `today` ('YYYY-MM-DD', the local day). */
export function countdownCopy(sitting: ExamSitting | undefined, examId: ExamId, today: string): CountdownCopy {
  if (!sitting) return { text: '', settingsLink: 'Set your exam date' };
  const countdown = sittingCountdown(sitting, examId, today);
  const { label } = EXAM_SITTINGS[sitting];
  switch (countdown.kind) {
    case 'days':
      return { text: countdown.days === 1 ? '1 day to your exam' : `${countdown.days} days to your exam`, settingsLink: null };
    case 'now':
      return { text: 'Your exams are under way. Good luck.', settingsLink: null };
    case 'tba':
      return { text: `${label}: dates to be announced`, settingsLink: null };
    case 'not-held':
      return { text: '', settingsLink: 'Set your exam date' };
    case 'over':
      return { text: `${label} is over.`, settingsLink: 'Choose your next sitting.' };
  }
}

/** How far off the learner's exam sitting is, or a link to choose one in Settings. */
export function ExamCountdown({ learner }: { learner: Learner }) {
  const { text, settingsLink } = countdownCopy(learner.examSitting, examOf(learner.courseId).id, useLocalDay());
  const link = settingsLink ? (
    <Link href={routes.settings} className="font-semibold text-accent underline underline-offset-4">
      {settingsLink}
    </Link>
  ) : null;
  return (
    <p className="inline-flex items-center gap-2 text-sm font-medium">
      <span aria-hidden="true" className="text-accent">
        <Icon name="flag" size={16} />
      </span>
      {text && link ? (
        <span>
          {text} {link}
        </span>
      ) : text ? (
        <span>{text}</span>
      ) : (
        link
      )}
    </p>
  );
}
