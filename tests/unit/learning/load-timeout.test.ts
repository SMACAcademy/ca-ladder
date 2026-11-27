import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/learning/config';
import { loadTopic, TopicLoadError } from '@/learning/load';

// Topics whose code never arrives, as when it is not saved on the device and the request hangs,
// and one whose code fails to load.
vi.mock('@/generated/catalogue', () => {
  const never = () => new Promise<never>(() => {});
  const broken = () => Promise.reject(new Error('chunk failed'));
  return {
    catalogue: { A09: { pack: never, templates: never }, Q05: { pack: never, templates: never }, A10: { pack: broken, templates: broken } },
    allTopicIds: ['A09', 'A10', 'Q05'],
  };
});

afterEach(() => {
  vi.useRealTimers();
});

/** Advances fake time and reports whether `promise` has settled. */
async function settledAfter(promise: Promise<unknown>, ms: number): Promise<boolean> {
  let settled = false;
  promise.then(
    () => (settled = true),
    () => (settled = true),
  );
  await vi.advanceTimersByTimeAsync(ms);
  return settled;
}

describe('loadTopic: a topic that never arrives', () => {
  it('rejects after the offline limit when the device is offline, and can be tried again', async () => {
    vi.useFakeTimers();
    const first = loadTopic('A09', () => false);
    expect(await settledAfter(first, CONFIG.topicLoadTimeoutMs.offline - 1)).toBe(false);
    expect(await settledAfter(first, 1)).toBe(true);
    await expect(first).rejects.toThrow(/A09.*did not load/);
    await expect(first).rejects.toBeInstanceOf(TopicLoadError);

    // A failed load is forgotten, so the next call starts a new one.
    const again = loadTopic('A09', () => false);
    expect(again).not.toBe(first);
    again.catch(() => {});
    await vi.advanceTimersByTimeAsync(CONFIG.topicLoadTimeoutMs.offline);
  });

  it('waits for the longer online limit when the device is online', async () => {
    vi.useFakeTimers();
    const load = loadTopic('Q05', () => true);
    expect(await settledAfter(load, CONFIG.topicLoadTimeoutMs.offline)).toBe(false);
    expect(await settledAfter(load, CONFIG.topicLoadTimeoutMs.online - CONFIG.topicLoadTimeoutMs.offline - 1)).toBe(false);
    expect(await settledAfter(load, 1)).toBe(true);
    await expect(load).rejects.toBeInstanceOf(TopicLoadError);
  });

  it('gives up within 10 seconds offline and allows slow connections more time', () => {
    expect(CONFIG.topicLoadTimeoutMs.offline).toBeLessThanOrEqual(10_000);
    expect(CONFIG.topicLoadTimeoutMs.online).toBeGreaterThan(CONFIG.topicLoadTimeoutMs.offline);
  });
});

describe('loadTopic: a topic whose code fails to load', () => {
  it('rejects with a TopicLoadError carrying the cause', async () => {
    const error = await loadTopic('A10', () => true).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TopicLoadError);
    expect((error as Error).cause).toEqual(new Error('chunk failed'));
  });

  it('keeps a plain error for an unknown topic', async () => {
    const error = await loadTopic('Z99').catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(TopicLoadError);
  });
});
