'use client';

import { useState } from 'react';

/** What a change handler may return: a promise that resolves to false when the save failed. */
export type SaveResult = void | boolean | Promise<void | boolean>;

/**
 * Shows a picked value straight away while it is being saved. The pick is shown until the
 * saved `value` changes, or dropped if the save reports failure.
 */
export function useOptimisticValue<T>(value: T): [T, (next: T, save: () => SaveResult) => void] {
  const [pending, setPending] = useState<{ from: T; to: T } | null>(null);
  // Once the saved value moves on, the pick has done its job (adjusting state while rendering).
  if (pending !== null && !Object.is(pending.from, value)) setPending(null);
  const shown = pending !== null && Object.is(pending.from, value) ? pending.to : value;

  function pick(next: T, save: () => SaveResult) {
    setPending({ from: value, to: next });
    void Promise.resolve(save()).then(
      (ok) => {
        if (ok === false) setPending(null);
      },
      () => setPending(null),
    );
  }

  return [shown, pick];
}
