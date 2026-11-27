import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OUTLINE_FORMAT, packOutline } from '@/content/outlineWire';
import type { Outline } from '@/content/types';
import { courseById, loadOutline, OUTLINE_URL, setOutline, topicById, useOutline } from '@/ui/outline';

const FIXTURE: Outline = { generatedAt: 'content-test', courses: [] };
let saved: Outline | null = null;

function fetcher(body: unknown = packOutline(FIXTURE), ok = true) {
  return vi.fn(() => Promise.resolve({ ok, status: ok ? 200 : 500, json: () => Promise.resolve(body) } as Response)) as unknown as typeof fetch &
    ReturnType<typeof vi.fn>;
}

beforeEach(async () => {
  // Remember the outline the unit-test setup put in place, then start each test with none loaded.
  saved = (await import('@/ui/outline')).getOutline();
  setOutline(null);
});

afterEach(() => {
  setOutline(saved);
});

describe('outline loader', () => {
  it('fetches the outline once and shares the result', async () => {
    const f = fetcher();
    const [a, b] = await Promise.all([loadOutline(f), loadOutline(f)]);
    expect(a).toBe(b);
    expect(await loadOutline(f)).toBe(a);
    expect(f).toHaveBeenCalledTimes(1);
    expect(f).toHaveBeenCalledWith(OUTLINE_URL);
  });

  it('tries again after a failed request', async () => {
    await expect(loadOutline(fetcher(null, false))).rejects.toThrow('could not be loaded');
    const f = fetcher();
    await expect(loadOutline(f)).resolves.toEqual(FIXTURE);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('fails, offering another try, on a file in any other form', async () => {
    await expect(loadOutline(fetcher({ generatedAt: 'old', courses: [] }))).rejects.toThrow('expected form');
    await expect(loadOutline(fetcher({ format: OUTLINE_FORMAT, generatedAt: 'new', courses: [] }))).resolves.toEqual({ generatedAt: 'new', courses: [] });
  });

  it('helpers answer "not found" before the outline has loaded', () => {
    expect(courseById('A')).toBeUndefined();
    expect(topicById('A09')).toBeUndefined();
  });

  it('useOutline returns null before the load and the outline after it', async () => {
    const Probe = () => createElement('p', null, useOutline()?.generatedAt ?? 'none');
    expect(renderToString(createElement(Probe))).toContain('none');
    await loadOutline(fetcher());
    expect(renderToString(createElement(Probe))).toContain('content-test');
  });
});
