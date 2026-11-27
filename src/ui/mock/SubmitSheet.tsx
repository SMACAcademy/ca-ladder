'use client';

import { Button } from '@/ui/components/Button';
import { Sheet } from '@/ui/components/Sheet';
import { submitWarning } from './paletteState';

/** Asks before the paper is handed in: what is answered, marked and left, and a warning in words when anything is left. */
export function SubmitSheet({
  open,
  onClose,
  onSubmit,
  answered,
  marked,
  unanswered,
  notScored,
  submitting,
  failed,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: () => void;
  answered: number;
  marked: number;
  /** Questions that can be answered and have no answer. */
  unanswered: number;
  /** Questions that changed since the paper was set: they cannot be answered and are not scored. */
  notScored: number;
  /** True while the paper is being handed in. */
  submitting: boolean;
  /** True when the last hand-in failed. */
  failed: boolean;
}) {
  const warning = submitWarning(unanswered, marked);
  return (
    <Sheet open={open} onClose={onClose} title="Submit the paper?">
      <ul className="grid grid-cols-3 gap-2 text-center">
        {(
          [
            [answered, 'answered'],
            [marked, 'marked for review'],
            [unanswered, 'unanswered'],
          ] as const
        ).map(([n, label]) => (
          <li key={label} className="flex flex-col rounded-xl border border-divider px-2 py-3 text-sm text-muted">
            <span className="text-2xl font-bold tabular-nums text-fg">{n}</span> {label}
          </li>
        ))}
      </ul>
      {notScored > 0 ? <p className="text-sm text-muted">{notScored} not scored (changed since the paper was set).</p> : null}
      {failed ? (
        <p role="alert" className="rounded-xl border-2 border-danger px-3 py-2 text-sm">
          The paper could not be handed in just now. Your answers are kept. Try again.
        </p>
      ) : null}
      {warning ? (
        <p className="rounded-xl border-l-4 border-warning-fg bg-warning-bg px-3 py-2 text-sm text-warning-fg">{warning}</p>
      ) : (
        <p className="text-sm text-muted">Every question is answered. No answer can be changed once the paper is submitted.</p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button onClick={onSubmit} disabled={submitting}>
          {submitting ? 'Submitting…' : 'Submit paper'}
        </Button>
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Back to the paper
        </Button>
      </div>
    </Sheet>
  );
}
