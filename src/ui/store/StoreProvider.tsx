'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CourseId } from '@/content/types';
import { deriveProgress, type Progress } from '@/learning/progress';
import { openStore, type DeviceSettings, type Learner, type Store, type StoreChange, type StoredEvent } from '@/storage';
import { shouldForceMemoryStore } from '@/test/testMode';
import { applyChange } from './applyChange';
import { createProgressByCourse } from './progressByCourse';
import { createStoreOpener } from './storeOpener';

/** Everything the screens read, refreshed after every write. */
export interface StoreSnapshot {
  store: Store;
  learners: Learner[];
  settings: DeviceSettings;
  /** The active learner, or null when none is chosen. */
  learner: Learner | null;
  /** All of the active learner's events, in log order. */
  events: StoredEvent[];
  /** When this snapshot was read; the "now" for day-based figures. */
  readAt: number;
}

export type StoreStatus =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; snapshot: StoreSnapshot };

interface StoreContextValue {
  state: StoreStatus;
  /** Re-reads the snapshot; resolves once the screens can see the latest writes. */
  refresh: () => Promise<void>;
  /** The active learner's progress in the current paper, derived at most once per snapshot and shared. */
  progress: () => Progress | null;
  /** The active learner's progress in every paper, derived at most once per snapshot and shared. */
  progressByCourse: () => Record<CourseId, Progress> | null;
}

const StoreContext = createContext<StoreContextValue | null>(null);

/** Hands in, for time, any mock paper of the active learner whose deadline passed while the app was away. */
function settleMocks(store: Store): void {
  void (async () => {
    const [settings, learners] = await Promise.all([store.getSettings(), store.listLearners()]);
    const learner = learners.find((l) => l.id === settings.activeLearnerId);
    if (!learner) return;
    const events = await store.eventsFor(learner.id);
    // A cheap pre-check only, so the mock code stays out of the shell: `settleExpiredMocks` (mockActions)
    // is the source of truth for which papers are expired and how they are handed in; it reads the log
    // again inside the mock lock and decides by the mock clock. Keep this check no stricter than it.
    // The mock code is loaded only when a paper is open past its deadline (by the device clock or the log).
    const now = events.reduce((max, e) => Math.max(max, e.at), Date.now());
    const handedIn = new Set(events.flatMap((e) => (e.type === 'mock_submitted' ? [(e as StoredEvent<'mock_submitted'>).payload.mockId] : [])));
    const expired = events.some((e) => {
      if (e.type !== 'mock_started') return false;
      const { mockId, deadline } = (e as StoredEvent<'mock_started'>).payload;
      return !handedIn.has(mockId) && deadline < now;
    });
    if (!expired) return;
    const { settleExpiredMocks } = await import('./mockActions');
    await settleExpiredMocks(store, learner, now);
  })().catch((error: unknown) => {
    console.error('Could not hand in a mock paper whose time ran out.', error);
  });
}

/** One store per page load (also across React's development double mount); a failed open is retried. */
const getStore = createStoreOpener(() => openStore({ forceMemory: shouldForceMemoryStore() }));

async function readSnapshot(store: Store): Promise<StoreSnapshot> {
  const [learners, settings] = await Promise.all([store.listLearners(), store.getSettings()]);
  const learner = learners.find((l) => l.id === settings.activeLearnerId) ?? null;
  const events = learner ? await store.eventsFor(learner.id) : [];
  return { store, learners, settings, learner, events, readAt: Date.now() };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreStatus>({ status: 'loading' });
  const storeRef = useRef<Store | null>(null);
  /** Only the newest read may land. */
  const readSeq = useRef(0);
  /** Full reads started and not yet landed or dropped; an append is not applied while one is running. */
  const readsInFlight = useRef(0);
  /** The snapshot the screens currently see; the base that appended events are added to. */
  const snapshotRef = useRef<StoreSnapshot | null>(null);

  const unsubscribeRef = useRef<() => void>(() => {});
  const mounted = useRef(false);

  const reload = useCallback(async (): Promise<void> => {
    const store = storeRef.current;
    if (!store) return;
    const seq = ++readSeq.current;
    readsInFlight.current += 1;
    try {
      const snapshot = await readSnapshot(store);
      if (seq === readSeq.current) {
        snapshotRef.current = snapshot;
        setState({ status: 'ready', snapshot });
      }
    } catch (error) {
      console.error('Could not read progress from this device.', error);
      if (seq === readSeq.current) {
        snapshotRef.current = null;
        setState({ status: 'error' });
      }
    } finally {
      readsInFlight.current -= 1;
    }
  }, []);

  /** Adds appended events to the snapshot in memory; anything else (or any doubt) re-reads the log. */
  const onChange = useCallback(
    (change: StoreChange): void => {
      const current = snapshotRef.current;
      if (!current || !current.learner || readsInFlight.current > 0) {
        void reload();
        return;
      }
      const events = applyChange(current.events, change, current.learner.id);
      if (events === 'reload') {
        void reload();
      } else if (events !== current.events) {
        const snapshot = { ...current, events, readAt: Date.now() };
        snapshotRef.current = snapshot;
        setState({ status: 'ready', snapshot });
      }
    },
    [reload],
  );

  /** Opens the store (or reuses the open one), listens for writes and reads the first snapshot. */
  const connect = useCallback(async (): Promise<void> => {
    let store: Store;
    try {
      store = await getStore();
    } catch (error) {
      console.error('Could not open storage on this device.', error);
      if (mounted.current) setState({ status: 'error' });
      return;
    }
    if (!mounted.current) return;
    if (storeRef.current !== store) {
      unsubscribeRef.current();
      storeRef.current = store;
      unsubscribeRef.current = store.subscribe(onChange);
      settleMocks(store);
    }
    await reload();
  }, [reload, onChange]);

  /** Re-reads the snapshot, or retries opening the store if that failed. */
  const refresh = useCallback(
    (): Promise<void> => (storeRef.current ? reload() : connect()),
    [reload, connect],
  );

  useEffect(() => {
    mounted.current = true;
    void connect();
    // Day-based figures (xp today, streak) move on when the app comes back after a while, and a mock
    // paper whose time ran out meanwhile is handed in.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void reload();
      if (storeRef.current) settleMocks(storeRef.current);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      mounted.current = false;
      unsubscribeRef.current();
      unsubscribeRef.current = () => {};
      storeRef.current = null;
      snapshotRef.current = null;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [connect, reload]);

  return (
    <StoreStateProvider state={state} refresh={refresh}>
      {children}
    </StoreStateProvider>
  );
}

/** A value worked out on first use, then kept. */
function once<T>(compute: () => T): () => T {
  let done = false;
  let value: T;
  return () => {
    if (!done) {
      value = compute();
      done = true;
    }
    return value;
  };
}

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * Gives the store hooks the store's state, and the progress derived from it: the current paper's and every
 * paper's, each worked out once per snapshot, on first use, and shared by every screen and the app chrome.
 * StoreProvider fills it from the device's store; tests can give it a fixed state.
 */
export function StoreStateProvider({ state, refresh, children }: { state: StoreStatus; refresh: () => Promise<void>; children?: ReactNode }) {
  const snapshot = state.status === 'ready' ? state.snapshot : null;
  const events = snapshot?.events;
  const readAt = snapshot?.readAt ?? 0;
  const courseId = snapshot?.learner?.courseId ?? null;
  const learnerId = snapshot?.learner?.id ?? null;

  const progress = useMemo(
    () => once(() => (events && courseId ? deriveProgress(events, readAt, { courseId, tz: timeZone() }) : null)),
    [courseId, events, readAt],
  );
  // Each paper is derived from its own events only, and only when they changed (see `createProgressByCourse`).
  const [deriveByCourse] = useState(() => createProgressByCourse());
  const progressByCourse = useMemo(
    () => once(() => (events && learnerId !== null ? deriveByCourse(learnerId, events, readAt, timeZone()) : null)),
    [deriveByCourse, learnerId, events, readAt],
  );

  const value = useMemo(() => ({ state, refresh, progress, progressByCourse }), [state, refresh, progress, progressByCourse]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function useStoreContext(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error('Store hooks must be used inside <StoreProvider>.');
  return context;
}

/** The store's status; safe outside the loading gate. */
export function useStoreStatus(): StoreStatus {
  return useStoreContext().state;
}

/** The latest snapshot. Only for components rendered inside <StoreGate>. */
export function useSnapshot(): StoreSnapshot {
  const { state } = useStoreContext();
  if (state.status !== 'ready') throw new Error('useSnapshot() used before the store is ready.');
  return state.snapshot;
}

export function useStore(): Store {
  return useSnapshot().store;
}

/** Resolves once the screens can see the latest writes; await it before navigating. */
export function useRefresh(): () => Promise<void> {
  return useStoreContext().refresh;
}

export function useSettings(): DeviceSettings {
  return useSnapshot().settings;
}

export function useLearners(): Learner[] {
  return useSnapshot().learners;
}

export function useLearner(): Learner | null {
  return useSnapshot().learner;
}

/** Progress of the active learner in the learner's current course, or null without a learner; one derivation shared by every caller. */
export function useProgress(): Progress | null {
  const context = useStoreContext();
  useSnapshot();
  return context.progress();
}

/** Progress of the active learner in `courseId` (any course, not only the current one), or null without a learner. */
export function useProgressIn(courseId: CourseId | null): Progress | null {
  const context = useStoreContext();
  const { learner, events, readAt } = useSnapshot();
  // The current paper's progress is the shared one; another paper's is derived here.
  const shared = learner !== null && learner.courseId === courseId;
  const own = useMemo(() => {
    if (shared || learner === null || !courseId) return null;
    return deriveProgress(events, readAt, { courseId, tz: timeZone() });
  }, [shared, learner, courseId, events, readAt]);
  return shared ? context.progress() : own;
}

/** Progress of the active learner in every course, or null without a learner; one derivation shared by every caller. */
export function useProgressByCourse(): Record<CourseId, Progress> | null {
  const context = useStoreContext();
  useSnapshot();
  return context.progressByCourse();
}
