import type { Learner, MissTag, Store } from '@/storage';

/** The tag chosen for each answered question of a run, keyed by the answer's place in the run (so a question asked again starts clean). */
export type TagMap = Record<number, MissTag>;

type SetTags = (update: (t: TagMap) => TagMap) => void;

/**
 * Shows `tag` for answer `key` at once and writes the `mistake_tagged` event. When the write fails the
 * choice goes back to `previous` - but only if it is still the choice on show (a quick second tap
 * that is saving fine is kept) - and `onFailed` is told.
 */
export function chooseMissTag({
  store,
  learner,
  sessionId,
  questionId,
  key,
  tag,
  previous,
  setTags,
  onFailed,
}: {
  store: Store;
  learner: Learner;
  sessionId: string;
  questionId: string;
  key: number;
  tag: MissTag;
  previous: MissTag | undefined;
  setTags: SetTags;
  onFailed: () => void;
}): Promise<void> {
  setTags((t) => ({ ...t, [key]: tag }));
  return store
    .appendEvents([{ learnerId: learner.id, courseId: learner.courseId, type: 'mistake_tagged', at: Date.now(), payload: { sessionId, questionId, tag } }])
    .catch(() => {
      setTags((t) => {
        if (t[key] !== tag) return t;
        const rest = { ...t };
        if (previous) rest[key] = previous;
        else delete rest[key];
        return rest;
      });
      onFailed();
    });
}
