'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { conceptKey } from '@/learning/conceptKey';
import { marathonLevelId, negativeMarkingOffered, scopeConcepts, scopeHasMcq, type MarathonDifficulty } from '@/learning/marathon';
import type { Progress } from '@/learning/progress';
import type { Learner, Store } from '@/storage';
import { ButtonLink } from '@/ui/components/Button';
import { ChoiceGroup } from '@/ui/components/ChoiceGroup';
import { EmptyState } from '@/ui/components/EmptyState';
import { Toggle } from '@/ui/components/Toggle';
import { courseTitle, paperLine, topicById } from '@/ui/outline';
import { RunStartError } from '@/ui/play/RunStartError';
import { routes } from '@/ui/routes';
import { Breadcrumbs } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useStore } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { freshTopicIds } from '../practiceTopics';
import { runText } from './BestRunText';
import { MARATHON_DIFFICULTIES, marathonHref } from './marathonQuery';
import { useBestRun } from './useBestRun';
import { useScopePacks } from './useScopePacks';

/** The scope that is the whole paper (every started topic of it). */
const PAPER = 'paper';

function Picker({ learner, progress, store }: { learner: Learner; progress: Progress; store: Store }) {
  const conceptsId = useId();
  const courseId = learner.courseId;
  const started = freshTopicIds(courseId, progress);
  const [scope, setScope] = useState<string>(PAPER);
  const [difficulty, setDifficulty] = useState<MarathonDifficulty>('mixed');
  const [wantsNegative, setWantsNegative] = useState(false);
  /** The ticked concept ids of a one-topic run; null is all of them. */
  const [ticked, setTicked] = useState<string[] | null>(null);

  const topic = scope === PAPER ? undefined : topicById(scope);
  const topicIds = topic ? [topic.id] : started;
  const offered = negativeMarkingOffered(courseId);
  // The topics' code is needed for the sub-topics of one topic, and to see whether the choice has any MCQ.
  const needsPacks = topic !== undefined || offered;
  const { load, retry } = useScopePacks(topicIds, needsPacks);
  const packs = load.status === 'ready' ? load.packs : null;
  const loadedTopic = topic ? packs?.find((p) => p.pack.topic.id === topic.id) : undefined;

  // Negative marking serves only MCQs, so the sub-topics offered are those that have one.
  const negativeWanted = offered && wantsNegative;
  // A topic with no MCQ at all cannot run with negative marking, so its sub-topics are not narrowed to MCQs.
  const topicHasMcq = loadedTopic !== undefined && scopeHasMcq({ topicIds: [loadedTopic.pack.topic.id], conceptKeys: null }, [loadedTopic]);
  const visible = loadedTopic ? scopeConcepts(loadedTopic, negativeWanted && topicHasMcq) : [];
  const chosen = ticked === null ? visible : visible.filter((c) => ticked.includes(c.id));
  // At least one stays ticked: a pick left with none (after switching to MCQs only) means all.
  const effective = (chosen.length > 0 ? chosen : visible).map((c) => c.id);
  const concepts = topic && loadedTopic && effective.length < visible.length ? effective : null;

  const hasMcq =
    packs !== null &&
    scopeHasMcq({ topicIds, conceptKeys: topic && concepts !== null ? concepts.map((id) => conceptKey(topic.id, id)) : null }, packs);
  const negative = negativeWanted && hasMcq;

  const levelId = marathonLevelId({ courseId, topicIds: topic ? [topic.id] : [], negative });
  const best = useBestRun(store, learner, levelId, negative, null, started.length > 0);

  if (started.length === 0) {
    return (
      <EmptyState title="Start a topic first" action={<ButtonLink href={routes.course(courseId)}>Go to {courseTitle(courseId)}</ButtonLink>}>
        <p>A marathon draws on the topics you have started.</p>
      </EmptyState>
    );
  }
  if (load.status === 'error') {
    return <RunStartError title="This choice could not be loaded" topicNotLoaded back={{ href: routes.practice, label: 'Back to practice' }} onRetry={retry} />;
  }

  const ready = !needsPacks || load.status === 'ready';
  const negativeText =
    load.status === 'ready' && !hasMcq
      ? 'This choice has no multiple-choice questions'
      : 'Only multiple-choice questions. Right +1, wrong −¼, skip 0.';

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <ChoiceGroup
        legend="What to practise"
        options={[
          { value: PAPER, label: `All started topics of ${courseTitle(courseId)}` },
          ...started.map((id) => ({ value: id, label: topicById(id)?.title ?? id })),
        ]}
        value={scope}
        onChange={(value) => {
          setScope(value);
          setTicked(null);
        }}
      />

      {topic ? (
        <fieldset className="min-w-0" aria-describedby={`${conceptsId}-hint`}>
          <legend className="mb-1 font-semibold">Sub-topics</legend>
          <p id={`${conceptsId}-hint`} className="mb-2 text-sm text-muted">
            At least one stays ticked.
          </p>
          {loadedTopic ? (
            <ul className="flex flex-col gap-2">
              {visible.map((c) => {
                const on = effective.includes(c.id);
                return (
                  <li key={c.id}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-control bg-surface px-3 py-2 has-disabled:cursor-not-allowed has-disabled:opacity-70 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={on && effective.length === 1}
                        onChange={() =>
                          setTicked(
                            on ? effective.filter((id) => id !== c.id) : visible.map((v) => v.id).filter((id) => id === c.id || effective.includes(id)),
                          )
                        }
                        className="size-5 shrink-0 accent-[var(--accent)] focus-visible:outline-none"
                      />
                      <span className="min-w-0 break-words">{c.title}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p role="status" className="text-muted">
              Getting the sub-topics…
            </p>
          )}
        </fieldset>
      ) : null}

      <ChoiceGroup
        legend="Difficulty"
        options={MARATHON_DIFFICULTIES.map((d) => ({ value: d.value, label: d.label }))}
        value={difficulty}
        columns={4}
        onChange={setDifficulty}
      />

      {offered ? (
        <Toggle label="Negative marking" description={negativeText} checked={ready ? negative : negativeWanted} disabled={!ready || !hasMcq} onChange={setWantsNegative} />
      ) : null}

      <section aria-label="Best run" className="fl-card fl-card-hued fl-hue-challenge px-4 py-3 pt-4">
        {best.status === 'ready' && best.best ? (
          <p>
            <span className="font-semibold">Best run for this choice:</span> {runText(best.best, negative)}
          </p>
        ) : (
          <p className="text-muted">{best.status === 'ready' ? 'No runs yet for this choice.' : 'Looking for your best run…'}</p>
        )}
      </section>

      {ready ? (
        <ButtonLink href={marathonHref({ scope: topic ? topic.id : courseId, concepts, difficulty, negative })} block>
          Start marathon
        </ButtonLink>
      ) : (
        <p role="status" className="text-muted">
          Getting the questions ready…
        </p>
      )}
    </div>
  );
}

/** The marathon setup: what to practise, the difficulty, negative marking where the paper has it, and the best run so far. */
export function MarathonPicker() {
  const active = useRequiredLearner();
  const store = useStore();
  usePageTitle('Marathon', active ? paperLine(active.learner.courseId) : undefined);
  if (!active) return <LoadingState label="Getting things ready…" />;
  const { learner, progress } = active;
  return (
    // A form, so it keeps a reading width from 1024 px.
    <div className="mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-4">
      <Breadcrumbs items={[{ label: 'Practice', href: routes.practice }, { label: 'Marathon' }]} />
      <Link
        href={routes.practice}
        className="inline-flex min-h-11 items-center self-start text-sm font-medium text-accent underline underline-offset-4 lg:hidden"
      >
        Back to practice
      </Link>
      <header>
        <h1 className="text-2xl font-bold">Marathon</h1>
        <p className="mt-1 text-muted">
          Questions keep coming until you stop. Every few questions, the next ones are picked from how you have been doing.
        </p>
      </header>
      {/* A new paper starts the choice again. */}
      <Picker key={learner.courseId} learner={learner} progress={progress} store={store} />
    </div>
  );
}
