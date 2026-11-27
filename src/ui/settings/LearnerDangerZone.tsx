'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Learner } from '@/storage';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { Sheet } from '@/ui/components/Sheet';
import { useToast } from '@/ui/components/Toast';
import { DeleteLearnerSheet } from '@/ui/learners/DeleteLearnerSheet';
import { routes } from '@/ui/routes';
import { resetProgress } from '@/ui/store/actions';
import { useRefresh, useStore } from '@/ui/store/StoreProvider';

/** Reset progress and delete learner, both behind a confirmation. */
export function LearnerDangerZone({ learner }: { learner: Learner }) {
  const store = useStore();
  const refresh = useRefresh();
  const toast = useToast();
  const router = useRouter();
  const [confirmReset, setConfirmReset] = useState(false);
  const [deleting, setDeleting] = useState<Learner | null>(null);
  const [busy, setBusy] = useState(false);

  async function reset() {
    setBusy(true);
    try {
      await resetProgress(store, learner.id);
      await refresh();
      setConfirmReset(false);
      toast.show(`${learner.nickname}’s progress was reset.`);
    } catch (err) {
      console.error(err);
      toast.show('Progress could not be reset. Nothing was changed.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Reset or delete">
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Button variant="secondary" onClick={() => setConfirmReset(true)}>
          Reset progress
        </Button>
        <Button variant="danger" onClick={() => setDeleting(learner)}>
          Delete learner
        </Button>
      </div>

      <Sheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title={`Reset ${learner.nickname}’s progress?`}
        description="XP, stars, streak, level results and card reviews in every paper are removed. The learner stays. This cannot be undone."
      >
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button variant="danger" disabled={busy} onClick={() => void reset()}>
            Reset progress
          </Button>
          <Button variant="secondary" onClick={() => setConfirmReset(false)}>
            Cancel
          </Button>
        </div>
      </Sheet>

      <DeleteLearnerSheet
        learner={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={(next) => {
          setDeleting(null);
          if (!next) router.replace(routes.learners);
        }}
      />
    </Card>
  );
}
