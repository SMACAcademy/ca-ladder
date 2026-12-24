import { z } from 'zod';
import { SITTING_IDS } from '@/content/exams';
import { COURSE_IDS, type CourseId, type Response } from '@/content/types';
import { omitId } from './events';
import type { DeviceSettings, Learner, Store, StoredEvent } from './types';

export interface BackupFile {
  app: 'foundation-ladder';
  schemaVersion: 1;
  exportedAt: string;
  learners: Learner[];
  events: StoredEvent[];
  settings: DeviceSettings;
}

export type BackupValidation =
  | {
      ok: true;
      file: BackupFile;
      preview: { learners: { nickname: string; courseId: CourseId; events: number; xp: number }[]; exportedAt: string };
    }
  | { ok: false; reason: string };

const SCHEMA_VERSION = 1;
/** Largest magnitude a JavaScript Date accepts, in milliseconds. */
const MAX_TIME = 8.64e15;

// --- Schemas -------------------------------------------------------------------------

const courseId = z.enum(COURSE_IDS);
const optionId = z.enum(['a', 'b', 'c', 'd']);
const entryLine = z.object({ account: z.string(), side: z.enum(['dr', 'cr']), amount: z.number() });

const response: z.ZodType<Response> = z.lazy(() =>
  z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('mcq'), option: optionId }),
    z.object({ kind: z.literal('tf'), value: z.boolean() }),
    z.object({ kind: z.literal('numeric'), text: z.string() }),
    z.object({ kind: z.literal('entry'), lines: z.array(entryLine) }),
    z.object({
      kind: z.literal('format'),
      rows: z.array(z.object({ label: z.string(), cells: z.array(z.number().nullable()) })),
    }),
    z.object({ kind: z.literal('set'), items: z.array(response) }),
    z.object({ kind: z.literal('long'), tickedSteps: z.array(z.number()) }),
    z.object({ kind: z.literal('timeout') }),
    z.object({ kind: z.literal('skip') }),
  ]),
);

const markResult = z.object({
  correct: z.boolean(),
  score: z.number(),
  maxScore: z.number(),
  feedback: z.object({ mistake: z.string(), why: z.string() }).optional(),
  cells: z.array(z.array(z.boolean())).optional(),
});

const learner = z.object({
  id: z.string().min(1),
  nickname: z.string(),
  courseId,
  createdAt: z.number(),
  dailyGoalXp: z.union([z.literal(20), z.literal(50), z.literal(100), z.literal(200)]),
  avatar: z.number(),
  // Added after the first backups were made; absent means no sitting is chosen.
  examSitting: z.enum(SITTING_IDS).optional(),
});

const stars = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

const settings = z.object({
  // Added after the first backups were made; without it QuantMaster applies.
  skin: z.enum(['quantmaster', 'lumen']).optional(),
  theme: z.enum(['light', 'dark', 'system']),
  reducedMotion: z.enum(['system', 'on']),
  celebrations: z.boolean(),
  sound: z.boolean(),
  challengeTimer: z.boolean(),
  unlockAll: z.boolean(),
  activeLearnerId: z.string().nullable(),
  storageWarningSeen: z.boolean(),
  // Added after the first backups were made, so older files may lack it.
  installHintDismissed: z.boolean().default(false),
});

/** A timestamp a Date can represent. */
const timestamp = z
  .number()
  .min(-MAX_TIME, 'is not a valid time')
  .max(MAX_TIME, 'is not a valid time');

/** One event shape: the common envelope plus the payload for `type`. */
function event<T extends string, P extends z.ZodType>(type: T, payload: P) {
  return z.object({
    id: z.number().int().min(1).optional(),
    learnerId: z.string(),
    courseId,
    type: z.literal(type),
    at: timestamp,
    payload,
  });
}

const storedEvent = z.discriminatedUnion('type', [
  event('learner_created', learner),
  event('learner_updated', learner.partial()),
  event('learner_deleted', z.object({})),
  event('course_switched', z.object({ from: courseId, to: courseId })),
  event(
    'attempt',
    z.object({
      sessionId: z.string(),
      levelId: z.string(),
      questionId: z.string(),
      templateId: z.string(),
      topicId: z.string().optional(),
      conceptId: z.string(),
      kind: z.enum(['mcq', 'tf', 'numeric', 'entry', 'format', 'set', 'long']),
      difficulty: z.enum(['easy', 'medium', 'complex']),
      response,
      result: markResult,
      hintsUsed: z.number(),
      ms: z.number(),
    }),
  ),
  event(
    'level_result',
    z.object({
      sessionId: z.string(),
      levelId: z.string(),
      score: z.number(),
      max: z.number(),
      passed: z.boolean(),
      stars,
      questionIds: z.array(z.string()),
    }),
  ),
  event(
    'card_review',
    z.object({
      cardId: z.string(),
      topicId: z.string(),
      grade: z.enum(['again', 'good', 'easy']),
      nextDue: z.number(),
      interval: z.number(),
      state: z.enum(['new', 'learning', 'known']),
    }),
  ),
  event(
    'xp',
    z.object({
      amount: z.number(),
      reason: z.enum(['answer', 'first_try', 'level_pass', 'challenge_pass', 'hint', 'daily_goal', 'card', 'mistake_fixed', 'mission_bonus', 'challenge_bonus']),
    }),
  ),
  event(
    'session_started',
    z.object({ sessionId: z.string(), levelId: z.string(), seed: z.string(), questionIds: z.array(z.string()) }),
  ),
  event('session_abandoned', z.object({ sessionId: z.string() })),
  event(
    'mistake_tagged',
    z.object({
      sessionId: z.string(),
      questionId: z.string(),
      tag: z.enum(['concept', 'rule', 'calculation', 'misread', 'careless', 'rushed']),
    }),
  ),
  // Mock papers: added after the first backups were made, so older files simply have none.
  event(
    'mock_started',
    z.object({
      mockId: z.string(),
      kind: z.enum(['full', 'half', 'sprint', 'topic']),
      courseId,
      topicId: z.string().optional(),
      seed: z.string(),
      questionIds: z.array(z.string()),
      startedAt: timestamp.finite(),
      deadline: timestamp.finite(),
      isFull: z.boolean(),
      // Only on papers of Intermediate and Final.
      paper: z
        .object({
          marks: z.number().positive().finite(),
          groups: z.array(z.object({ label: z.string(), ids: z.array(z.string()), compulsory: z.boolean() })),
          answerAny: z.number().int().nonnegative(),
        })
        .optional(),
    }),
  ),
  event(
    'mock_answer',
    z.object({
      mockId: z.string(),
      questionId: z.string(),
      option: z.string().nullable(),
      marked: z.boolean(),
      msSpent: z.number().nonnegative().finite(),
    }),
  ),
  event('mock_submitted', z.object({ mockId: z.string(), reason: z.enum(['submit', 'time']), at: timestamp })),
  event(
    'mock_marked',
    z.object({ mockId: z.string(), questionId: z.string(), ticked: z.array(z.number().int().nonnegative()), score: z.number().nonnegative().finite() }),
  ),
]);

const backupFile = z
  .object({
    app: z.literal('foundation-ladder'),
    schemaVersion: z.literal(SCHEMA_VERSION),
    exportedAt: z.string(),
    learners: z.array(learner),
    events: z.array(storedEvent),
    settings,
  })
  .superRefine((file, ctx) => {
    const learnerIds = new Set<string>();
    file.learners.forEach((l, i) => {
      if (learnerIds.has(l.id)) {
        ctx.addIssue({ code: 'custom', path: ['learners', i, 'id'], message: `duplicate learner id ${l.id}` });
      }
      learnerIds.add(l.id);
    });
    const eventIds = new Set<number>();
    file.events.forEach((e, i) => {
      if (!learnerIds.has(e.learnerId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['events', i, 'learnerId'],
          message: `refers to learner ${e.learnerId}, which is not in the file`,
        });
      }
      if (e.id === undefined) return;
      if (eventIds.has(e.id)) {
        ctx.addIssue({ code: 'custom', path: ['events', i, 'id'], message: `duplicate event id ${e.id}` });
      }
      eventIds.add(e.id);
    });
  });

// --- Validation ----------------------------------------------------------------------

/** 'events[3].payload.amount' style path. */
function formatPath(path: PropertyKey[]): string {
  return path.reduce<string>(
    (out, part) => (typeof part === 'number' ? `${out}[${part}]` : out ? `${out}.${String(part)}` : String(part)),
    '',
  );
}

function newerVersionReason(json: unknown): string | null {
  if (typeof json !== 'object' || json === null) return null;
  const { app, schemaVersion } = json as Record<string, unknown>;
  if (app === 'foundation-ladder' && typeof schemaVersion === 'number' && schemaVersion > SCHEMA_VERSION) {
    return `This backup was made by a newer version of the app (backup format ${schemaVersion}; this app reads format ${SCHEMA_VERSION}). Update the app and try again.`;
  }
  return null;
}

/** Checks the whole file. Nothing is read into the app unless this returns ok. */
export function validateBackup(json: unknown): BackupValidation {
  const newer = newerVersionReason(json);
  if (newer) return { ok: false, reason: newer };

  const parsed = backupFile.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue ? formatPath(issue.path) : '';
    const what = issue?.message ?? 'Invalid input';
    return { ok: false, reason: where ? `${where}: ${what}` : what };
  }

  // The schema's output and the app's event union describe the same data.
  const file = parsed.data as unknown as BackupFile;
  const learners = file.learners.map((l) => {
    const own = file.events.filter((e) => e.learnerId === l.id);
    const xp = own.reduce((sum, e) => (e.type === 'xp' ? sum + (e as StoredEvent<'xp'>).payload.amount : sum), 0);
    return { nickname: l.nickname, courseId: l.courseId, events: own.length, xp: Math.max(0, xp) };
  });
  return { ok: true, file, preview: { learners, exportedAt: file.exportedAt } };
}

// --- Export and import -----------------------------------------------------------------

export async function exportBackup(store: Store): Promise<BackupFile> {
  const { learners, events, settings: current } = await store.dump();
  return {
    app: 'foundation-ladder',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    learners,
    events,
    settings: current,
  };
}

/** JSON with object keys sorted at every level, so equal content gives equal text. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/**
 * Identifies an event across devices by its whole content (ids are local to each device's
 * log). Equal events are matched one for one, so genuine repeats are not collapsed.
 */
function dedupeKey(e: StoredEvent): string {
  return canonical({ learnerId: e.learnerId, courseId: e.courseId, type: e.type, at: e.at, payload: e.payload });
}

/**
 * `replace` swaps everything on this device for the file. `merge` adds the learners and
 * events this device does not have yet and never deletes or changes anything else: it only
 * appends (new learner rows plus new events, in one transaction), so the existing log keeps
 * its ids, the settings stay, and an event written while the merge runs is never dropped.
 * Either way the store is written once, so a failure leaves it as it was.
 */
export async function importBackup(
  store: Store,
  file: BackupFile,
  mode: 'replace' | 'merge',
): Promise<{ learnersAdded: number; eventsAdded: number }> {
  if (mode === 'replace') {
    const active = file.settings.activeLearnerId;
    const activeLearnerId =
      active !== null && file.learners.some((l) => l.id === active) ? active : (file.learners[0]?.id ?? null);
    await store.replaceAll({
      learners: file.learners,
      events: file.events,
      settings: { ...file.settings, activeLearnerId },
    });
    return { learnersAdded: file.learners.length, eventsAdded: file.events.length };
  }

  const current = await store.dump();
  const knownLearners = new Set(current.learners.map((l) => l.id));
  const newLearners = file.learners.filter((l) => !knownLearners.has(l.id));
  const onDevice = new Map<string, number>();
  for (const e of current.events) {
    const key = dedupeKey(e);
    onDevice.set(key, (onDevice.get(key) ?? 0) + 1);
  }
  const newEvents = file.events
    .filter((e) => {
      const key = dedupeKey(e);
      const left = onDevice.get(key) ?? 0;
      if (left === 0) return true;
      onDevice.set(key, left - 1);
      return false;
    })
    .map(omitId);
  await store.addLearners(newLearners, newEvents);
  return { learnersAdded: newLearners.length, eventsAdded: newEvents.length };
}
