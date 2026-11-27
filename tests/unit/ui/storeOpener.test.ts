import { describe, expect, it, vi } from 'vitest';
import { openStore, type Store } from '@/storage';
import { createStoreOpener } from '@/ui/store/storeOpener';

describe('createStoreOpener', () => {
  it('opens the store once and shares it', async () => {
    const open = vi.fn(() => openStore({ forceMemory: true }));
    const opener = createStoreOpener(open);
    const [a, b] = await Promise.all([opener(), opener()]);
    expect(a).toBe(b);
    expect(await opener()).toBe(a);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('forgets a failed open so the next call tries again', async () => {
    let calls = 0;
    const open = vi.fn(async (): Promise<Store> => {
      calls += 1;
      if (calls === 1) throw new Error('blocked');
      return openStore({ forceMemory: true });
    });
    const opener = createStoreOpener(open);
    await expect(opener()).rejects.toThrow('blocked');
    const store = await opener();
    expect(store.persistent).toBe(false);
    expect(open).toHaveBeenCalledTimes(2);
  });
});
