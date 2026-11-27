'use client';

import { useId, useState, type RefObject } from 'react';
import type { Learner } from '@/storage';
import { Button } from '@/ui/components/Button';
import { Sheet } from '@/ui/components/Sheet';
import { useToast } from '@/ui/components/Toast';
import { deleteLearnerAndClear } from '@/ui/store/actions';
import { useRefresh, useStore } from '@/ui/store/StoreProvider';

export interface DeleteLearnerSheetProps {
  learner: Learner | null;
  onClose: () => void;
  /** Called after the delete with the learner now active (null when none is left). */
  onDeleted: (next: Learner | null) => void;
  /** Focus target after a delete removes the button that opened the sheet. */
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}

/** Deleting asks for the nickname to be typed, so it cannot happen by a stray tap. */
export function DeleteLearnerSheet({ learner, onClose, onDeleted, fallbackFocusRef }: DeleteLearnerSheetProps) {
  return (
    <Sheet
      open={learner !== null}
      onClose={onClose}
      title={learner ? `Delete ${learner.nickname}?` : 'Delete learner'}
      {...(fallbackFocusRef ? { fallbackFocusRef } : {})}
    >
      {learner ? <DeleteForm learner={learner} onClose={onClose} onDeleted={onDeleted} /> : null}
    </Sheet>
  );
}

function DeleteForm({ learner, onClose, onDeleted }: { learner: Learner } & Pick<DeleteLearnerSheetProps, 'onClose' | 'onDeleted'>) {
  const store = useStore();
  const refresh = useRefresh();
  const toast = useToast();
  const id = useId();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const matches = typed.trim() === learner.nickname;

  async function confirm() {
    setBusy(true);
    try {
      const next = await deleteLearnerAndClear(store, learner.id);
      await refresh();
      toast.show(`${learner.nickname} was deleted from this device.`);
      onDeleted(next);
    } catch (err) {
      console.error(err);
      toast.show('The learner could not be deleted. Try again.', 'error');
      setBusy(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (matches && !busy) void confirm();
      }}
    >
      <p>
        This removes {learner.nickname} and all of {learner.nickname}&rsquo;s progress from this device. It cannot be
        undone. Export a backup in Settings first if it might be needed again.
      </p>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-confirm`} className="font-semibold">
          Type {learner.nickname} to confirm
        </label>
        <input
          autoFocus
          id={`${id}-confirm`}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className="min-h-11 rounded-xl border border-control bg-surface px-3 py-2 text-base"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button type="submit" variant="danger" disabled={!matches || busy}>
          Delete learner
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
