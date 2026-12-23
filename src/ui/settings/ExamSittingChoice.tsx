'use client';

import { EXAM_SITTINGS, sittingsOf, type ExamId, type ExamSitting, type SittingDates } from '@/content/exams';
import { ChoiceGroup, type Choice } from '@/ui/components/ChoiceGroup';
import type { SaveResult } from '@/ui/components/useOptimisticValue';

type SittingValue = ExamSitting | 'not-set';

/** "3–9 January": the first and last papers, which fall in one month. */
function datesText({ firstPaper, lastPaper }: SittingDates): string {
  const last = new Date(`${lastPaper}T00:00:00Z`);
  return `${Number(firstPaper.slice(-2))}–${last.getUTCDate()} ${last.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })}`;
}

function optionsFor(examId: ExamId): Choice<SittingValue>[] {
  const sittings = sittingsOf(examId).map((id): Choice<SittingValue> => {
    const { label, exams } = EXAM_SITTINGS[id];
    const dates = exams[examId];
    return { value: id, label: `${label} (${dates ? datesText(dates) : 'dates to be announced'})` };
  });
  return [...sittings, { value: 'not-set', label: 'Not set' }];
}

/** The sitting of `examId` the learner is aiming for; "Not set" hands back `undefined`, which clears it. */
export function ExamSittingChoice({
  examId,
  value,
  onChange,
}: {
  examId: ExamId;
  value: ExamSitting | undefined;
  onChange: (sitting: ExamSitting | undefined) => SaveResult;
}) {
  // A sitting chosen for another exam (Final is not held in January) shows as not set.
  const held = value !== undefined && EXAM_SITTINGS[value].exams[examId] !== undefined;
  return (
    <ChoiceGroup
      legend="Exam sitting"
      options={optionsFor(examId)}
      value={held ? value : 'not-set'}
      onChange={(v) => onChange(v === 'not-set' ? undefined : v)}
    />
  );
}
