'use client';

import { useState } from 'react';
import type { Learner } from '@/storage';
import { Button, ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { courseTitle, type OutlineCourse } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { switchCourse } from '@/ui/store/actions';
import { useRefresh, useStore } from '@/ui/store/StoreProvider';

/** Offers to switch the learner's course to `course`, where the thing to play (`what`, e.g. "level") lives. */
export function SwitchCourse({ course, learner, title, what }: { course: OutlineCourse; learner: Learner; title: string; what: string }) {
  const store = useStore();
  const refresh = useRefresh();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function onSwitch() {
    setBusy(true);
    setFailed(false);
    try {
      await switchCourse(store, learner, course.id);
      await refresh();
    } catch (error) {
      console.error('Could not switch course.', error);
      setFailed(true);
      setBusy(false);
    }
  }
  return (
    <EmptyState
      title={title}
      action={
        <div className="flex flex-col items-center gap-2">
          <Button onClick={() => void onSwitch()} disabled={busy}>
            Switch to {course.title}
          </Button>
          <ButtonLink href={routes.home} variant="ghost">
            Stay on {courseTitle(learner.courseId)}
          </ButtonLink>
        </div>
      }
    >
      <p>
        This {what} is in {course.title}. Switch your paper to play it.
      </p>
      {failed ? <p role="alert" className="mt-2 font-medium text-danger">The paper could not be switched. Try again.</p> : null}
    </EmptyState>
  );
}
