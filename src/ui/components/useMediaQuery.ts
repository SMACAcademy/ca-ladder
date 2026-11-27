'use client';

import { useCallback, useSyncExternalStore } from 'react';

const noSubscribe = () => () => undefined;

/**
 * True while `query` (a CSS media query) matches. The server and the first render (hydration) say false;
 * the browser's answer follows straight after, and every change of it after that.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** False on the server and during hydration, true from the render after it. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}
