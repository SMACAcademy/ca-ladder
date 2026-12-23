import { createElement, Fragment, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CourseId } from '@/content/types';
import { deriveProgress, type Progress } from '@/learning/progress';
import type { DeviceSettings, Learner, Store, StoredEvent } from '@/storage';
import { StoreStateProvider, useProgress, useProgressByCourse, useProgressIn, type StoreStatus } from '@/ui/store/StoreProvider';

// Every derivation, from the hooks and from `createProgressByCourse`, goes through this spy.
vi.mock('@/learning/progress', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/learning/progress')>();
  return { ...actual, deriveProgress: vi.fn(actual.deriveProgress) };
});

const derive = vi.mocked(deriveProgress);
const NOW = Date.UTC(2026, 9, 19, 6, 0, 0);

const learner: Learner = { id: 'u1', nickname: 'Asha', courseId: 'A', createdAt: NOW - 86_400_000, dailyGoalXp: 50, avatar: 0 };

let nextId = 0;
const xp = (courseId: CourseId, amount: number): StoredEvent<'xp'> => ({
  id: ++nextId,
  learnerId: 'u1',
  courseId,
  type: 'xp',
  at: NOW - 1000,
  payload: { amount, reason: 'answer' },
});

function ready(events: StoredEvent[], readAt = NOW): StoreStatus {
  return {
    status: 'ready',
    snapshot: { store: {} as Store, learners: [learner], settings: {} as DeviceSettings, learner, events, readAt },
  };
}

/** Renders `children` against a fixed store state. */
function render(state: StoreStatus, children: ReactNode[]): string {
  const content = createElement(Fragment, null, ...children);
  return renderToString(createElement(StoreStateProvider, { state, refresh: () => Promise.resolve() }, content));
}

describe('shared progress', () => {
  beforeEach(() => {
    derive.mockClear();
  });

  it('derives the current paper once for every useProgress and useProgressIn(current paper) caller', () => {
    const seen: (Progress | null)[] = [];
    const Current = () => {
      seen.push(useProgress());
      return null;
    };
    const SamePaper = () => {
      seen.push(useProgressIn('A'));
      return null;
    };
    render(ready([xp('A', 10), xp('Q', 5)]), [createElement(Current, { key: 1 }), createElement(Current, { key: 2 }), createElement(Current, { key: 3 }), createElement(SamePaper, { key: 4 })]);
    expect(derive).toHaveBeenCalledTimes(1);
    expect(seen).toHaveLength(4);
    expect(seen[0]?.xpTotal).toBe(15);
    for (const p of seen) expect(p).toBe(seen[0]);
  });

  it('derives each used paper, and the unused ones together, once for every useProgressByCourse caller', () => {
    const seen: (Record<CourseId, Progress> | null)[] = [];
    const All = () => {
      seen.push(useProgressByCourse());
      return null;
    };
    render(ready([xp('A', 10), xp('Q', 5)]), [createElement(All, { key: 1 }), createElement(All, { key: 2 }), createElement(All, { key: 3 })]);
    expect(derive.mock.calls.map((c) => c[2]?.courseId).sort()).toEqual(['A', 'L', 'Q']);
    for (const p of seen) expect(p).toBe(seen[0]);
  });

  it('derives nothing when no caller asks', () => {
    render(ready([xp('A', 10)]), [createElement('p', { key: 1 }, 'no progress here')]);
    expect(derive).not.toHaveBeenCalled();
  });

  it('gives null without a learner', () => {
    const seen: unknown[] = [];
    const Both = () => {
      seen.push(useProgress(), useProgressByCourse());
      return null;
    };
    const state = ready([]);
    if (state.status === 'ready') state.snapshot.learner = null;
    render(state, [createElement(Both, { key: 1 })]);
    expect(seen).toEqual([null, null]);
    expect(derive).not.toHaveBeenCalled();
  });
});
