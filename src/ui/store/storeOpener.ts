import type { Store } from '@/storage';

/**
 * Wraps a store opener so every caller shares one open store. A failed open is forgotten,
 * so the next call (for example "Try again") opens afresh.
 */
export function createStoreOpener(open: () => Promise<Store>): () => Promise<Store> {
  let opening: Promise<Store> | null = null;
  return () => {
    if (!opening) {
      const attempt = open();
      opening = attempt;
      attempt.catch(() => {
        if (opening === attempt) opening = null;
      });
    }
    return opening;
  };
}
