'use client';

import { useId, useState, type FormEvent } from 'react';
import { EXAMS, type ExamId } from '@/content/exams';
import type { CourseId } from '@/content/types';
import type { Learner } from '@/storage';
import { Button } from '@/ui/components/Button';
import { ChoiceGroup, type Choice } from '@/ui/components/ChoiceGroup';
import { useToast } from '@/ui/components/Toast';
import { courseTitle } from '@/ui/outline';
import { createAndActivateLearner } from '@/ui/store/actions';
import { useRefresh, useStore } from '@/ui/store/StoreProvider';
import { checkNickname, GOAL_OPTIONS, goalXp, NICKNAME_MAX, type GoalValue } from './learnerFields';

const LEVELS: readonly Choice<ExamId>[] = EXAMS.map((e) => ({ value: e.id, label: e.title.replace('CA ', '') }));

export function CreateLearnerForm({ onCreated }: { onCreated: (learner: Learner) => void }) {
  const store = useStore();
  const refresh = useRefresh();
  const toast = useToast();
  const id = useId();
  const [nickname, setNickname] = useState('');
  const [examId, setExamId] = useState<ExamId>('foundation');
  const [courseId, setCourseId] = useState<CourseId>('A');
  const [goal, setGoal] = useState<GoalValue>('20');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const papers = EXAMS.find((e) => e.id === examId)?.papers ?? [];

  /** A new level starts on its first paper. */
  function pickExam(next: ExamId) {
    setExamId(next);
    setCourseId(EXAMS.find((e) => e.id === next)?.papers[0] ?? 'A');
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const checked = checkNickname(nickname);
    if (!checked.ok) {
      setError(checked.message);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const learner = await createAndActivateLearner(store, {
        nickname: checked.nickname,
        courseId,
        dailyGoalXp: goalXp(goal),
      });
      await refresh();
      onCreated(learner);
    } catch (err) {
      console.error(err);
      toast.show('The learner could not be saved. Try again.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-nick`} className="font-semibold">
          Nickname
        </label>
        <input
          id={`${id}-nick`}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={NICKNAME_MAX}
          autoComplete="off"
          autoCapitalize="words"
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-nick-hint${error ? ` ${id}-nick-error` : ''}`}
          className="min-h-11 rounded-xl border border-control bg-surface px-3 py-2 text-base"
        />
        <p id={`${id}-nick-hint`} className="text-sm text-muted">
          Up to {NICKNAME_MAX} characters. Shown only on this device.
        </p>
        {error ? (
          <p id={`${id}-nick-error`} className="text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>

      <ChoiceGroup legend="Level" options={LEVELS} value={examId} onChange={pickExam} columns={3} />

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-course`} className="font-semibold">
          Paper
        </label>
        <select
          id={`${id}-course`}
          value={courseId}
          onChange={(e) => setCourseId(e.target.value as CourseId)}
          aria-describedby={`${id}-course-hint`}
          className="min-h-11 rounded-xl border border-control bg-surface px-3 py-2 text-base"
        >
          {papers.map((c) => (
            <option key={c} value={c}>
              {courseTitle(c)}
            </option>
          ))}
        </select>
        <p id={`${id}-course-hint`} className="text-sm text-muted">
          The paper to start with. You can switch paper or level any time.
        </p>
      </div>

      <ChoiceGroup legend="Daily goal" options={GOAL_OPTIONS} value={goal} onChange={setGoal} columns={2} />

      <Button type="submit" block disabled={busy}>
        Create learner
      </Button>
    </form>
  );
}
