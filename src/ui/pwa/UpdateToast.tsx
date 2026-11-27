'use client';

import { useEffect, useReducer } from 'react';
import { Button } from '@/ui/components/Button';
import { registerServiceWorker } from './register';
import { INITIAL_UPDATE_NOTICE, isNoticeVisible, updateNoticeReducer } from './updateNotice';

/**
 * Registers the service worker and, when a new version is saved and waiting, offers to reload.
 * It is a strip (not a timed toast) so it stays until the learner chooses; the page never reloads
 * on its own while a lesson is open. "Later" hides it until a newer version arrives.
 */
export function UpdateToast() {
  const [notice, dispatch] = useReducer(updateNoticeReducer, INITIAL_UPDATE_NOTICE);

  useEffect(() => registerServiceWorker((apply) => dispatch({ type: 'ready', apply })), []);

  return (
    <div role="status" aria-live="polite">
      {isNoticeVisible(notice) && notice.apply ? (
        <div className="border-b border-divider bg-accent-soft text-fg">
          <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
            <p className="min-w-0 flex-1 text-sm font-medium">A new version is ready</p>
            <Button onClick={notice.apply}>Reload</Button>
            <Button variant="ghost" onClick={() => dispatch({ type: 'later' })}>
              Later
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
