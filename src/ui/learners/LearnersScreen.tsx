'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type ReactNode } from 'react';
import type { Learner } from '@/storage';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { useToast } from '@/ui/components/Toast';
import { courseTitle } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { usePageTitle } from '@/ui/shell/TopBar';
import { activateLearner } from '@/ui/store/actions';
import { useLearner, useLearners, useRefresh, useStore } from '@/ui/store/StoreProvider';
import { CreateLearnerForm } from './CreateLearnerForm';
import { DeleteLearnerSheet } from './DeleteLearnerSheet';
import { LearnerAvatar } from './LearnerAvatar';

export function LearnersScreen() {
  const learners = useLearners();
  const active = useLearner();
  const store = useStore();
  const refresh = useRefresh();
  const toast = useToast();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Learner | null>(null);
  /** Focus lands on the page heading after a delete removes the row that held the focus. */
  const headingRef = useRef<HTMLHeadingElement>(null);
  usePageTitle(learners.length === 0 ? 'Who is learning?' : 'Learners');

  const goHome = () => router.push(routes.home);
  // The sheet keeps one place in the tree, so it stays mounted (and returns focus) when
  // deleting the last learner switches the page to the first-run layout.
  const withSheet = (content: ReactNode) => (
    <>
      {content}
      <DeleteLearnerSheet
        learner={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
        fallbackFocusRef={headingRef}
      />
    </>
  );

  // A short list and a form, so the page keeps a reading width from 1024 px.
  if (learners.length === 0) {
    return withSheet(
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold focus:outline-none">
            Who is learning?
          </h1>
          <p className="text-muted">
            Create a learner to start. Progress stays on this device, and more learners can be added later.
          </p>
        </header>
        <Card>
          <CreateLearnerForm onCreated={goHome} />
        </Card>
      </div>,
    );
  }

  async function switchTo(learner: Learner) {
    try {
      await activateLearner(store, learner.id);
      await refresh();
      goHome();
    } catch (err) {
      console.error(err);
      toast.show('Could not switch learner. Try again.', 'error');
    }
  }

  return withSheet(
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6">
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold focus:outline-none">
        Learners
      </h1>
      {active === null ? <p className="text-muted">Choose who is learning on this device.</p> : null}

      <ul className="flex flex-col gap-3">
        {learners.map((l) => {
          const isActive = l.id === active?.id;
          return (
            <li
              key={l.id}
              className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                isActive ? 'border-accent bg-accent-soft' : 'border-divider bg-surface'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <LearnerAvatar learner={l} />
                <div className="min-w-0">
                  <p className="font-semibold">
                    {l.nickname}
                    {isActive ? <span className="ml-2 text-sm font-medium text-accent">(learning now)</span> : null}
                  </p>
                  <p className="text-sm text-muted">
                    {courseTitle(l.courseId)} · goal {l.dailyGoalXp} XP a day
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {isActive ? null : (
                  <Button variant="secondary" className="flex-1" onClick={() => void switchTo(l)} aria-label={`Switch to ${l.nickname}`}>
                    Switch
                  </Button>
                )}
                <Button variant="danger" onClick={() => setDeleting(l)} aria-label={`Delete ${l.nickname}`}>
                  Delete
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      {adding ? (
        <Card title="Add a learner">
          <div className="mt-4">
            <CreateLearnerForm onCreated={goHome} />
          </div>
        </Card>
      ) : (
        <Button variant="secondary" block onClick={() => setAdding(true)}>
          Add a learner
        </Button>
      )}
    </div>,
  );
}
