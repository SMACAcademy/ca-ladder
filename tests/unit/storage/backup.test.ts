import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, openStore } from '@/storage';
import { mockStates } from '@/learning/mockState';
import { exportBackup, importBackup, validateBackup, type BackupFile } from '@/storage/backup';
import type { Store, StoredEvent } from '@/storage/types';

afterEach(() => {
  vi.restoreAllMocks();
});

let counter = 0;
const memory = () => openStore({ forceMemory: true });
const dexie = () => openStore({ dbName: `backup-test-${Date.now()}-${counter++}` });

function attemptEvent(
  learnerId: string,
  at: number,
  sessionId: string,
  questionId: string,
  topicId?: string,
): StoredEvent<'attempt'> {
  return {
    learnerId,
    courseId: 'A',
    type: 'attempt',
    at,
    payload: {
      sessionId,
      levelId: 'A01-L1',
      questionId,
      templateId: 't1',
      ...(topicId === undefined ? {} : { topicId }),
      conceptId: 'c1',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: 'b' },
      result: { correct: true, score: 1, maxScore: 1 },
      hintsUsed: 0,
      ms: 1200,
    },
  };
}

function xpEvent(learnerId: string, at: number, amount: number): StoredEvent<'xp'> {
  return { learnerId, courseId: 'A', type: 'xp', at, payload: { amount, reason: 'answer' } };
}

async function seed(store: Store, nickname = 'Asha') {
  const learner = await store.createLearner({ nickname, courseId: 'A', dailyGoalXp: 50, avatar: 2 });
  await store.appendEvents([
    attemptEvent(learner.id, 1000, 's1', 'q1'),
    attemptEvent(learner.id, 2000, 's1', 'q2'),
    xpEvent(learner.id, 2100, 10),
    xpEvent(learner.id, 2200, 5),
  ]);
  await store.setSettings({ activeLearnerId: learner.id, theme: 'dark' });
  return learner;
}

/** A valid file, cloned so each test can break its own copy. */
async function sampleFile(): Promise<BackupFile> {
  const store = await memory();
  await seed(store);
  return structuredClone(await exportBackup(store));
}

describe('exportBackup and validateBackup', () => {
  it('exportBackup round-trips through validateBackup', async () => {
    const store = await memory();
    await seed(store);
    const file = await exportBackup(store);
    expect(file.app).toBe('foundation-ladder');
    expect(file.schemaVersion).toBe(1);
    expect(Number.isNaN(Date.parse(file.exportedAt))).toBe(false);

    // Through real JSON, as it would be when saved and re-opened.
    const result = validateBackup(JSON.parse(JSON.stringify(file)));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file).toEqual(file);
    expect(result.preview).toEqual({
      exportedAt: file.exportedAt,
      learners: [{ nickname: 'Asha', courseId: 'A', events: 5, xp: 15 }],
    });
  });

  it('round-trips attempts with and without topicId', async () => {
    const store = await memory();
    const learner = await store.createLearner({ nickname: 'Asha', courseId: 'A', dailyGoalXp: 50, avatar: 2 });
    await store.appendEvents([
      attemptEvent(learner.id, 1000, 's1', 'q1', 'A09'),
      attemptEvent(learner.id, 2000, 's1', 'q2'),
    ]);
    const file = await exportBackup(store);
    const result = validateBackup(JSON.parse(JSON.stringify(file)));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const attempts = result.file.events.filter((e) => e.type === 'attempt') as StoredEvent<'attempt'>[];
    expect(attempts.map((e) => e.payload.topicId)).toEqual(['A09', undefined]);
    expect('topicId' in attempts[1]!.payload).toBe(false);
    expect(result.file).toEqual(file);
  });

  it('round-trips the mistake-fixed xp reason', async () => {
    const store = await memory();
    const learner = await store.createLearner({ nickname: 'Asha', courseId: 'A', dailyGoalXp: 50, avatar: 2 });
    await store.appendEvents([xpEvent(learner.id, 1000, 10), { ...xpEvent(learner.id, 2000, 14), payload: { amount: 14, reason: 'mistake_fixed' } }]);
    const file = await exportBackup(store);
    const result = validateBackup(JSON.parse(JSON.stringify(file)));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const xp = result.file.events.filter((e) => e.type === 'xp') as StoredEvent<'xp'>[];
    expect(xp.map((e) => e.payload.reason)).toEqual(['answer', 'mistake_fixed']);
    expect(result.preview.learners[0]?.xp).toBe(24);
  });

  it('round-trips the daily mission and challenge bonus xp reasons', async () => {
    const store = await memory();
    const learner = await store.createLearner({ nickname: 'Asha', courseId: 'A', dailyGoalXp: 50, avatar: 2 });
    await store.appendEvents([
      { ...xpEvent(learner.id, 1000, 50), payload: { amount: 50, reason: 'mission_bonus' } },
      { ...xpEvent(learner.id, 2000, 30), payload: { amount: 30, reason: 'challenge_bonus' } },
    ]);
    const result = validateBackup(JSON.parse(JSON.stringify(await exportBackup(store))));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const xp = result.file.events.filter((e) => e.type === 'xp') as StoredEvent<'xp'>[];
    expect(xp.map((e) => e.payload.reason)).toEqual(['mission_bonus', 'challenge_bonus']);
  });

  it('backup round-trips mistake_tagged and restores a backup without it', async () => {
    const store = await memory();
    const learner = await store.createLearner({ nickname: 'Asha', courseId: 'A', dailyGoalXp: 50, avatar: 2 });
    await store.appendEvents([
      attemptEvent(learner.id, 1000, 's1', 'q1', 'A01'),
      { learnerId: learner.id, courseId: 'A', type: 'mistake_tagged', at: 2000, payload: { sessionId: 's1', questionId: 'q1', tag: 'calculation' } },
    ]);
    const file = JSON.parse(JSON.stringify(await exportBackup(store)));
    const result = validateBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const tags = result.file.events.filter((e) => e.type === 'mistake_tagged') as StoredEvent<'mistake_tagged'>[];
    expect(tags.map((e) => e.payload.tag)).toEqual(['calculation']);
    // A tag that is not one of the six is refused.
    file.events.find((e: { type: string }) => e.type === 'mistake_tagged').payload.tag = 'lazy';
    expect(validateBackup(file).ok).toBe(false);

    // A backup made before tags existed restores unchanged.
    const old = JSON.parse(JSON.stringify(await exportBackup(store)));
    old.events = old.events.filter((e: { type: string }) => e.type !== 'mistake_tagged');
    const oldResult = validateBackup(old);
    expect(oldResult.ok).toBe(true);
    if (!oldResult.ok) return;
    const target = await memory();
    await importBackup(target, oldResult.file, 'replace');
    expect((await target.dump()).events.filter((e) => e.type === 'attempt')).toHaveLength(1);
  });

  it('round-trips the three mock events', async () => {
    const store = await memory();
    const learner = await store.createLearner({ nickname: 'Asha', courseId: 'Q', dailyGoalXp: 50, avatar: 2 });
    const common = { learnerId: learner.id, courseId: 'Q' as const };
    await store.appendEvents([
      {
        ...common,
        type: 'mock_started',
        at: 1000,
        payload: { mockId: 'm1', kind: 'topic', courseId: 'Q', topicId: 'Q06', seed: 's', questionIds: ['gen:Q06.a:1:5'], startedAt: 1000, deadline: 73_000, isFull: false },
      },
      { ...common, type: 'mock_started', at: 1500, payload: { mockId: 'm2', kind: 'full', courseId: 'Q', seed: 't', questionIds: [], startedAt: 1500, deadline: 1500, isFull: true } },
      { ...common, type: 'mock_answer', at: 2000, payload: { mockId: 'm1', questionId: 'gen:Q06.a:1:5', option: 'b', marked: true, msSpent: 900 } },
      { ...common, type: 'mock_answer', at: 2500, payload: { mockId: 'm1', questionId: 'gen:Q06.a:1:5', option: null, marked: false, msSpent: 1400 } },
      { ...common, type: 'mock_submitted', at: 3000, payload: { mockId: 'm1', reason: 'submit', at: 3000 } },
      { ...common, type: 'mock_submitted', at: 4000, payload: { mockId: 'm2', reason: 'time', at: 1500 } },
    ]);
    const file = await exportBackup(store);
    const result = validateBackup(JSON.parse(JSON.stringify(file)));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file).toEqual(file);
    expect(result.file.events.map((e) => e.type)).toEqual([
      'learner_created',
      'mock_started',
      'mock_started',
      'mock_answer',
      'mock_answer',
      'mock_submitted',
      'mock_submitted',
    ]);

    const target = await memory();
    await importBackup(target, result.file, 'replace');
    expect(mockStates((await target.dump()).events).map((m) => [m.started.mockId, m.submitted?.reason])).toEqual([
      ['m2', 'time'],
      ['m1', 'submit'],
    ]);
  });

  it('a backup made before mock papers existed restores', async () => {
    // The shape of a file written before M3: no mock events, settings without the look or the install hint.
    const file = {
      app: 'foundation-ladder',
      schemaVersion: 1,
      exportedAt: '2026-10-01T10:00:00.000Z',
      learners: [{ id: 'l1', nickname: 'Asha', courseId: 'A', createdAt: 500, dailyGoalXp: 50, avatar: 2 }],
      events: [
        { id: 1, learnerId: 'l1', courseId: 'A', type: 'learner_created', at: 500, payload: { id: 'l1', nickname: 'Asha', courseId: 'A', createdAt: 500, dailyGoalXp: 50, avatar: 2 } },
        { id: 2, ...attemptEvent('l1', 1000, 's1', 'q1') },
        { id: 3, ...xpEvent('l1', 1100, 15) },
      ],
      settings: {
        theme: 'system',
        reducedMotion: 'system',
        celebrations: true,
        sound: false,
        challengeTimer: true,
        unlockAll: false,
        activeLearnerId: 'l1',
        storageWarningSeen: false,
      },
    };
    const result = validateBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const target = await memory();
    await importBackup(target, result.file, 'replace');
    const dump = await target.dump();
    expect(dump.events).toHaveLength(3);
    expect(mockStates(dump.events)).toEqual([]);
  });

  it('a mock answer naming an unknown mock passes validation and is ignored by mockStates', async () => {
    const store = await memory();
    const learner = await store.createLearner({ nickname: 'Asha', courseId: 'Q', dailyGoalXp: 50, avatar: 2 });
    await store.appendEvents([
      { learnerId: learner.id, courseId: 'Q', type: 'mock_answer', at: 2000, payload: { mockId: 'nowhere', questionId: 'gen:Q06.a:1:5', option: 'a', marked: false, msSpent: 10 } },
      { learnerId: learner.id, courseId: 'Q', type: 'mock_submitted', at: 3000, payload: { mockId: 'nowhere', reason: 'submit', at: 3000 } },
    ]);
    const file = JSON.parse(JSON.stringify(await exportBackup(store)));
    expect(() => validateBackup(file)).not.toThrow();
    const result = validateBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(mockStates(result.file.events)).toEqual([]);
  });

  it('rejects a mock event with an unknown kind or reason', async () => {
    const file = await sampleFile();
    const learnerId = file.learners[0]!.id;
    const bad = structuredClone(file);
    bad.events.push({ learnerId, courseId: 'Q', type: 'mock_submitted', at: 1, payload: { mockId: 'm', reason: 'bored', at: 1 } } as never);
    expect(validateBackup(JSON.parse(JSON.stringify(bad)))).toMatchObject({ ok: false });
    const worse = structuredClone(file);
    worse.events.push({
      learnerId,
      courseId: 'Q',
      type: 'mock_started',
      at: 1,
      payload: { mockId: 'm', kind: 'quiz', courseId: 'Q', seed: 's', questionIds: [], startedAt: 1, deadline: 2, isFull: false },
    } as never);
    expect(validateBackup(JSON.parse(JSON.stringify(worse)))).toMatchObject({ ok: false });
    const negative = structuredClone(file);
    negative.events.push({ learnerId, courseId: 'Q', type: 'mock_answer', at: 1, payload: { mockId: 'm', questionId: 'q', option: 'a', marked: false, msSpent: -5 } } as never);
    expect(validateBackup(JSON.parse(JSON.stringify(negative)))).toMatchObject({ ok: false });
  });

  it('accepts a backup made before the install hint setting existed', async () => {
    const store = await memory();
    await seed(store);
    const file = JSON.parse(JSON.stringify(await exportBackup(store)));
    delete file.settings.installHintDismissed;

    const result = validateBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file.settings.installHintDismissed).toBe(false);
  });

  it('rejects things that are not a backup', () => {
    expect(validateBackup(null)).toMatchObject({ ok: false });
    expect(validateBackup('text')).toMatchObject({ ok: false });
    expect(validateBackup({ app: 'something-else', schemaVersion: 1 })).toMatchObject({ ok: false });
  });

  it('rejects backup with higher schemaVersion', async () => {
    const file = { ...(await sampleFile()), schemaVersion: 2 };
    const result = validateBackup(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toMatch(/newer version/i);
  });

  it('rejects backup with invalid event', async () => {
    const file = await sampleFile();
    const events = file.events as unknown as Record<string, unknown>[];
    events[1] = { ...events[1], type: 'teleport' };
    const result = validateBackup(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain('events[1]');
  });

  it('rejects an event whose payload has the wrong shape', async () => {
    const file = await sampleFile();
    const events = file.events as unknown as { payload: Record<string, unknown> }[];
    const xp = events.find((e) => 'amount' in e.payload);
    if (!xp) throw new Error('no xp event');
    xp.payload.amount = 'ten';
    const result = validateBackup(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain('payload');
    expect(result.reason).toContain('amount');
  });

  it('rejects backup whose event references a missing learner', async () => {
    const file = await sampleFile();
    file.events.push(xpEvent('ghost', 5000, 10));
    const result = validateBackup(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain('ghost');
    expect(result.reason).toContain('events[');
  });

  it('rejects backup with non-integer event id', async () => {
    const file = await sampleFile();
    const first = file.events[0];
    if (!first) throw new Error('no events');
    first.id = 1.5;
    const result = validateBackup(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain('events[0].id');
  });

  it('rejects duplicate event ids and duplicate learner ids', async () => {
    const dupEvents = await sampleFile();
    const [e0, e1] = dupEvents.events;
    if (!e0 || !e1) throw new Error('no events');
    e1.id = e0.id ?? 1;
    e0.id = e1.id;
    expect(validateBackup(dupEvents)).toMatchObject({ ok: false });

    const dupLearners = await sampleFile();
    const learner = dupLearners.learners[0];
    if (!learner) throw new Error('no learner');
    dupLearners.learners.push({ ...learner });
    expect(validateBackup(dupLearners)).toMatchObject({ ok: false });
  });

  it('rejects an event time outside the range a date can hold', async () => {
    for (const at of [9e15, -9e15]) {
      const file = await sampleFile();
      const first = file.events[0];
      if (!first) throw new Error('no events');
      first.at = at;
      const result = validateBackup(file);
      expect(result.ok).toBe(false);
      if (result.ok) continue;
      expect(result.reason).toContain('events[0].at');
      expect(result.reason).toContain('not a valid time');
    }
  });

  it('rejects an invalid daily goal or course', async () => {
    const badGoal = await sampleFile();
    const learner = badGoal.learners[0];
    if (!learner) throw new Error('no learner');
    (learner as unknown as Record<string, unknown>).dailyGoalXp = 30;
    expect(validateBackup(badGoal)).toMatchObject({ ok: false });

    const badCourse = await sampleFile();
    const event = badCourse.events[0];
    if (!event) throw new Error('no events');
    (event as unknown as Record<string, unknown>).courseId = 'Z';
    expect(validateBackup(badCourse)).toMatchObject({ ok: false });
  });

  it('floors the preview xp at zero', async () => {
    const file = await sampleFile();
    const learnerId = file.learners[0]?.id ?? '';
    file.events = [xpEvent(learnerId, 1, -50)];
    const result = validateBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.preview.learners[0]).toMatchObject({ events: 1, xp: 0 });
  });
});

describe.each([
  { name: 'memory store', open: memory },
  { name: 'dexie store', open: dexie },
])('importBackup on the $name', ({ open }) => {
  it('replace import overwrites', async () => {
    const source = await memory();
    const learner = await seed(source, 'Ravi');
    const file = await exportBackup(source);

    const target = await open();
    await seed(target, 'Old');
    const counts = await importBackup(target, file, 'replace');
    expect(counts).toEqual({ learnersAdded: 1, eventsAdded: file.events.length });

    const dump = await target.dump();
    expect(dump.learners.map((l) => l.nickname)).toEqual(['Ravi']);
    expect(dump.learners[0]?.id).toBe(learner.id);
    expect(dump.events).toEqual(file.events);
    expect(dump.settings).toEqual(file.settings);
  });

  it('replace import falls back activeLearnerId', async () => {
    const source = await memory();
    const learner = await seed(source);
    const file = await exportBackup(source);
    file.settings = { ...file.settings, activeLearnerId: 'not-in-file' };

    const target = await open();
    await importBackup(target, file, 'replace');
    expect((await target.getSettings()).activeLearnerId).toBe(learner.id);

    const empty: BackupFile = { ...file, learners: [], events: [] };
    await importBackup(target, empty, 'replace');
    expect((await target.getSettings()).activeLearnerId).toBeNull();
  });

  it('merge import does not duplicate events', async () => {
    const source = await memory();
    await seed(source);
    const file = await exportBackup(source);

    const target = await open();
    const first = await importBackup(target, file, 'merge');
    expect(first).toEqual({ learnersAdded: 1, eventsAdded: file.events.length });
    const again = await importBackup(target, file, 'merge');
    expect(again).toEqual({ learnersAdded: 0, eventsAdded: 0 });

    const dump = await target.dump();
    expect(dump.learners).toHaveLength(1);
    expect(dump.events).toHaveLength(file.events.length);
  });

  it('merge import adds only what is new, keeps current settings and deletes nothing', async () => {
    const target = await open();
    const mine = await seed(target, 'Mine');
    await target.setSettings({ theme: 'light' });

    // The same learner on another device, with two further events plus a second learner.
    const file = await exportBackup(target);
    const extra = [attemptEvent(mine.id, 3000, 's2', 'q9'), xpEvent(mine.id, 3100, 20)];
    file.events = [...file.events, ...extra];
    file.learners = [...file.learners, { id: 'other', nickname: 'Other', courseId: 'L', createdAt: 5, dailyGoalXp: 20, avatar: 1 }];
    file.events.push({ ...xpEvent('other', 4000, 7), courseId: 'L' });
    file.settings = { ...DEFAULT_SETTINGS, theme: 'dark', activeLearnerId: 'other' };

    const before = await target.dump();
    const counts = await importBackup(target, file, 'merge');
    expect(counts).toEqual({ learnersAdded: 1, eventsAdded: 3 });

    const after = await target.dump();
    expect(after.learners.map((l) => l.id).sort()).toEqual([mine.id, 'other'].sort());
    expect(after.events).toHaveLength(before.events.length + 3);
    expect(after.events.slice(0, before.events.length)).toEqual(before.events);
    expect(after.settings).toEqual(before.settings);
    const ids = after.events.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('merge keeps same-time events that differ in content and skips only the ones already held', async () => {
    const target = await open();
    const learner = await seed(target);
    const sameTime = (amount: number, reason: 'answer' | 'first_try' | 'hint'): StoredEvent<'xp'> => ({
      learnerId: learner.id,
      courseId: 'A',
      type: 'xp',
      at: 9000,
      payload: { amount, reason },
    });
    await target.appendEvents([sameTime(10, 'answer')]);
    const file = await exportBackup(target);
    file.events = [...file.events, sameTime(5, 'first_try'), sameTime(2, 'hint')];

    const before = await target.dump();
    const counts = await importBackup(target, file, 'merge');
    expect(counts).toEqual({ learnersAdded: 0, eventsAdded: 2 });
    const after = await target.dump();
    expect(after.events).toHaveLength(before.events.length + 2);
    expect(after.events.filter((e) => e.at === 9000).map((e) => (e as StoredEvent<'xp'>).payload.amount).sort((a, b) => a - b)).toEqual([2, 5, 10]);
  });

  it('merge only appends: existing events keep their ids and the log is never rewritten', async () => {
    const target = await open();
    const mine = await seed(target, 'Mine');
    const file = await exportBackup(target);
    file.events = [...file.events, xpEvent(mine.id, 8000, 9)];
    const before = await target.dump();
    const replaceAll = vi.spyOn(target, 'replaceAll');

    expect(await importBackup(target, file, 'merge')).toEqual({ learnersAdded: 0, eventsAdded: 1 });

    expect(replaceAll).not.toHaveBeenCalled();
    const after = await target.dump();
    expect(after.events.slice(0, before.events.length)).toEqual(before.events);
    expect(after.events.slice(before.events.length)).toMatchObject([{ at: 8000, payload: { amount: 9 } }]);
  });

  it('merge keeps an event written after it read the device and before it wrote', async () => {
    const target = await open();
    const mine = await seed(target, 'Mine');
    const file = await exportBackup(target);
    file.learners = [...file.learners, { id: 'other', nickname: 'Other', courseId: 'L', createdAt: 5, dailyGoalXp: 20, avatar: 1 }];
    file.events = [...file.events, { ...xpEvent('other', 4000, 7), courseId: 'L' }];
    const before = await target.dump();

    // A lesson writes its answer while the merge is between its read and its write.
    const concurrent = xpEvent(mine.id, 6000, 11);
    const read = target.dump.bind(target);
    vi.spyOn(target, 'dump').mockImplementationOnce(async () => {
      const snapshot = await read();
      await target.appendEvents([concurrent]);
      return snapshot;
    });

    expect(await importBackup(target, file, 'merge')).toEqual({ learnersAdded: 1, eventsAdded: 1 });

    const after = await target.dump();
    expect(after.events.slice(0, before.events.length)).toEqual(before.events);
    expect(after.events).toHaveLength(before.events.length + 2);
    expect(after.events.filter((e) => e.at === 6000)).toMatchObject([{ learnerId: mine.id, payload: { amount: 11 } }]);
    expect(after.events.filter((e) => e.learnerId === 'other')).toHaveLength(1);
    expect(after.learners.map((l) => l.id).sort()).toEqual([mine.id, 'other'].sort());
    expect(after.settings).toEqual(before.settings);
  });

  it('merge that fails while writing changes nothing', async () => {
    const target = await open();
    await seed(target, 'Mine');
    const file = await exportBackup(target);
    file.learners = [...file.learners, { id: 'other', nickname: 'Other', courseId: 'L', createdAt: 5, dailyGoalXp: 20, avatar: 1 }];
    file.events = [...file.events, { ...xpEvent('other', 4000, 7), courseId: 'L' }];
    const before = await target.dump();
    // The learner appears on the device between the read and the write (another tab merged first).
    const read = target.dump.bind(target);
    vi.spyOn(target, 'dump').mockImplementationOnce(async () => {
      const snapshot = await read();
      await target.addLearners([file.learners[1]!]);
      return snapshot;
    });
    await expect(importBackup(target, file, 'merge')).rejects.toThrow();
    const after = await target.dump();
    expect(after.events).toEqual(before.events);
    expect(after.settings).toEqual(before.settings);
  });

  it('merge counts identical events: two in the file against one on the device adds one', async () => {
    const target = await open();
    const learner = await seed(target);
    const twin = xpEvent(learner.id, 9500, 4);
    await target.appendEvents([twin]);
    const file = await exportBackup(target);
    file.events = [...file.events, { ...twin }];

    const counts = await importBackup(target, file, 'merge');
    expect(counts).toEqual({ learnersAdded: 0, eventsAdded: 1 });
    expect((await target.dump()).events.filter((e) => e.at === 9500)).toHaveLength(2);
  });

  it('merging the same file twice adds nothing the second time', async () => {
    const source = await memory();
    const learner = await seed(source);
    await source.appendEvents([xpEvent(learner.id, 7000, 3), xpEvent(learner.id, 7000, 3)]);
    const file = await exportBackup(source);

    const target = await open();
    const first = await importBackup(target, file, 'merge');
    expect(first.eventsAdded).toBe(file.events.length);
    expect(await importBackup(target, file, 'merge')).toEqual({ learnersAdded: 0, eventsAdded: 0 });
    expect((await target.dump()).events).toHaveLength(file.events.length);
  });

  it('backup without skin restores and defaults to QuantMaster', async () => {
    const source = await memory();
    await seed(source);
    const file = JSON.parse(JSON.stringify(await exportBackup(source)));
    // A backup made before the look could be chosen.
    delete file.settings.skin;
    const result = validateBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const target = await open();
    await target.setSettings({ skin: 'lumen' });
    await importBackup(target, result.file, 'replace');
    expect((await target.getSettings()).skin).toBe('quantmaster');
  });

  it('backup round-trips skin', async () => {
    const source = await memory();
    await seed(source);
    await source.setSettings({ skin: 'lumen' });
    const result = validateBackup(JSON.parse(JSON.stringify(await exportBackup(source))));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file.settings.skin).toBe('lumen');

    const target = await open();
    await importBackup(target, result.file, 'replace');
    expect((await target.getSettings()).skin).toBe('lumen');
  });

  it('rejects a backup with an unknown skin', async () => {
    const source = await memory();
    await seed(source);
    const file = JSON.parse(JSON.stringify(await exportBackup(source)));
    file.settings.skin = 'neon';
    const result = validateBackup(file);
    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.reason).toMatch(/^settings\.skin: /);
  });

  it('backup round-trips the exam sitting', async () => {
    const source = await memory();
    const learner = await seed(source);
    await source.updateLearner(learner.id, { examSitting: 'jan-2027' });
    const result = validateBackup(JSON.parse(JSON.stringify(await exportBackup(source))));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file.learners[0]?.examSitting).toBe('jan-2027');

    const target = await open();
    await importBackup(target, result.file, 'replace');
    expect((await target.listLearners())[0]?.examSitting).toBe('jan-2027');
  });

  it('a backup made before the exam sitting existed restores without one', async () => {
    const source = await memory();
    await seed(source);
    const file = JSON.parse(JSON.stringify(await exportBackup(source)));
    expect('examSitting' in file.learners[0]).toBe(false);
    const result = validateBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const target = await open();
    await importBackup(target, result.file, 'replace');
    expect((await target.listLearners())[0]?.examSitting).toBeUndefined();
  });

  it('clearing the exam sitting leaves it unset, after a reload and through a backup', async () => {
    const store = await open();
    const learner = await seed(store);
    await store.updateLearner(learner.id, { examSitting: 'jan-2027' });
    await store.updateLearner(learner.id, { examSitting: undefined });
    expect((await store.listLearners())[0]?.examSitting).toBeUndefined();

    const file = JSON.parse(JSON.stringify(await exportBackup(store)));
    expect('examSitting' in file.learners[0]).toBe(false);
    const result = validateBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const target = await open();
    await importBackup(target, result.file, 'replace');
    expect((await target.listLearners())[0]?.examSitting).toBeUndefined();
  });

  it('rejects a backup with an unknown exam sitting', async () => {
    const source = await memory();
    await seed(source);
    const file = JSON.parse(JSON.stringify(await exportBackup(source)));
    file.learners[0].examSitting = 'nov-2030';
    const result = validateBackup(file);
    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.reason).toMatch(/^learners\[0\]\.examSitting: /);
  });

  it('round-trips a backup of the same store through replace unchanged', async () => {
    const store = await open();
    await seed(store);
    const before = await store.dump();
    const file = await exportBackup(store);
    const result = validateBackup(JSON.parse(JSON.stringify(file)));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    await importBackup(store, result.file, 'replace');
    expect(await store.dump()).toEqual(before);
  });
});
