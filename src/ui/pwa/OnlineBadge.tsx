'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

export const OFFLINE_ANNOUNCEMENT = 'You are offline. Progress is still saved on this device.';
export const ONLINE_ANNOUNCEMENT = 'You are back online.';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** `navigator.onLine`, kept current by the online and offline events; true while rendering on the server. */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

/**
 * A text pill ("Offline", so it does not rely on colour) shown while the device has no connection.
 * The always-present live region announces each change politely, but not the state at page load.
 */
export function OnlineBadge() {
  const online = useOnline();
  const [announcement, setAnnouncement] = useState('');
  const previous = useRef(online);

  useEffect(() => {
    if (previous.current === online) return;
    previous.current = online;
    setAnnouncement(online ? ONLINE_ANNOUNCEMENT : OFFLINE_ANNOUNCEMENT);
  }, [online]);

  return (
    <>
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>
      {online ? null : (
        <div className="border-b border-divider bg-surface-2 text-fg">
          <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-2 text-sm">
            <span className="rounded-full border border-control bg-surface px-3 py-1 font-semibold">Offline</span>
            <span className="text-muted">Progress is still saved on this device.</span>
          </div>
        </div>
      )}
    </>
  );
}
