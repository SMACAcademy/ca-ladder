import type { StoreChange } from './types';

/** Listener registry shared by both stores. A throwing listener never affects the others or the write. */
export function createNotifier(): {
  subscribe(listener: (change: StoreChange) => void): () => void;
  notify(change: StoreChange): void;
} {
  const listeners = new Set<(change: StoreChange) => void>();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    notify(change) {
      for (const listener of [...listeners]) {
        try {
          listener(change);
        } catch (error) {
          console.error('Storage listener failed', error);
        }
      }
    },
  };
}
