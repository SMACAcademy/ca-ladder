'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import type { Concept } from '@/content/types';
import { conceptKey } from '@/learning/conceptKey';
import { conceptsByFirstLevel } from '@/learning/ladder';
import type { LoadedTopic } from '@/learning/load';
import { masteryLabel } from '@/learning/mastery';
import { conceptHasPractice } from '@/learning/practice';
import type { Progress } from '@/learning/progress';
import { Button } from '@/ui/components/Button';
import { ProgressRing } from '@/ui/components/ProgressRing';
import type { OutlineTopic } from '@/ui/outline';
import { useLoadedTopic } from '@/ui/play/useLoadedTopic';
import { NOT_ON_DEVICE_MESSAGE } from '@/ui/pwa/offlinePacks';
import { useOnline } from '@/ui/pwa/OnlineBadge';
import { routes } from '@/ui/routes';

/**
 * One concept with its mastery ring, label and a "Fading" tag: a link that starts practice on it,
 * or plain text when it has nothing to practise. `practisable` is null while that is not known yet
 * (the topic has not loaded): the concept then shows as plain text without a remark.
 */
function ConceptNode({
  topicId,
  concept,
  progress,
  practisable,
}: {
  topicId: string;
  concept: Pick<Concept, 'id' | 'title'>;
  progress: Progress;
  practisable: boolean | null;
}) {
  const key = conceptKey(topicId, concept.id);
  const m = progress.conceptMastery[key];
  const value = Math.round(m?.value ?? 0);
  const label = masteryLabel(m?.value ?? 0, m?.attempts ?? 0);
  const body = (
    <>
      {/* The ring repeats the figure written out below, so screen readers skip it. */}
      <span aria-hidden="true" className="inline-flex">
        <ProgressRing value={value} max={100} size={44} stroke={5} label="Mastery">
          <span className="text-xs font-bold leading-none">{value}%</span>
        </ProgressRing>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="break-words font-semibold leading-snug">{concept.title}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="font-medium">{label}</span>
          <span className="sr-only">, mastery {value} percent</span>
          {m?.fading ? (
            <span className="rounded-full bg-warning-bg px-2 py-0.5 text-xs font-semibold text-warning-fg">Fading</span>
          ) : null}
          {practisable === false ? <span>Nothing to practise yet</span> : null}
        </span>
      </span>
    </>
  );
  const base = 'flex min-h-14 items-center gap-3 rounded-card border border-divider px-4 py-3';
  if (practisable === null) return <li className={`${base} fl-card text-fg`}>{body}</li>;
  if (!practisable) return <li className={`${base} bg-surface-2 text-muted`}>{body}</li>;
  return (
    <li>
      <Link href={routes.practicePlay('concept', key)} className={`${base} fl-card fl-card-interactive text-fg`}>
        {body}
      </Link>
    </li>
  );
}

function Groups({ topicId, loaded, progress }: { topicId: string; loaded: LoadedTopic; progress: Progress }) {
  const groups = useMemo(() => conceptsByFirstLevel(loaded.pack, loaded.templates), [loaded]);
  return (
    <div className="flex flex-col gap-4">
      {groups.map(({ level, concepts }) => {
        const heading = level ? `From ${level.title}` : 'Other concepts';
        return (
          <div key={level?.id ?? 'other'} className="flex flex-col gap-2">
            <h3 className="text-base font-semibold">{heading}</h3>
            <ul aria-label={heading} className="flex flex-col gap-2">
              {concepts.map((c) => (
                <ConceptNode
                  key={c.id}
                  topicId={topicId}
                  concept={c}
                  progress={progress}
                  practisable={conceptHasPractice(loaded.pack, loaded.templates, c.id)}
                />
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** The concepts in pack order with their rings, from the outline: shown at once, before the topic's pack has loaded. */
function Plain({ topic, progress }: { topic: OutlineTopic; progress: Progress }) {
  return (
    <ul aria-label="Concepts" className="flex flex-col gap-2">
      {topic.concepts.map((c) => (
        <ConceptNode key={c.id} topicId={topic.id} concept={c} progress={progress} practisable={null} />
      ))}
    </ul>
  );
}

/**
 * The topic's concepts with their mastery, shown from the outline at once. When the topic's pack has
 * loaded they are grouped by the first level that asks about them and tapping one starts practice on
 * it; until then (or offline, when the pack is not on the device) they are shown without those links.
 *
 * Nothing focusable is swapped out from under the learner: "Try again" stays in place (busy) while
 * the try runs, and when the links arrive after it was pressed, focus moves to the first of them.
 */
export function ConceptMap({ topic, progress }: { topic: OutlineTopic; progress: Progress }) {
  const id = useId();
  const { load, retry } = useLoadedTopic(topic.id);
  const online = useOnline();
  const sectionRef = useRef<HTMLElement>(null);
  // The topic whose "Try again" was pressed: its button stays while that try is loading.
  const [retriedTopic, setRetriedTopic] = useState<string | null>(null);
  const retrying = retriedTopic === topic.id && load.status === 'loading';
  const focusOnLinks = useRef(false);

  useEffect(() => {
    if (load.status === 'loading' || !focusOnLinks.current) return;
    // A try that ended in an error leaves focus on "Try again"; a later load must not move it.
    focusOnLinks.current = false;
    if (load.status === 'ready') sectionRef.current?.querySelector<HTMLElement>('a[href]')?.focus();
  }, [load.status]);

  const onRetry = (event: MouseEvent<HTMLButtonElement>) => {
    if (retrying) return;
    focusOnLinks.current = document.activeElement === event.currentTarget;
    setRetriedTopic(topic.id);
    retry();
  };

  return (
    <section ref={sectionRef} aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      <div>
        <h2 id={`${id}-title`} className="text-lg font-semibold">
          Concepts
        </h2>
        <p className="text-sm text-muted">{load.status === 'ready' ? 'Tap a concept to practise it.' : 'Your mastery of each concept.'}</p>
      </div>
      {load.status === 'ready' ? (
        <Groups topicId={topic.id} loaded={load.loaded} progress={progress} />
      ) : (
        <>
          <Plain topic={topic} progress={progress} />
          {load.status === 'loading' && !retrying ? (
            <p role="status" className="text-sm text-muted">
              Loading practice links…
            </p>
          ) : (
            <div className="flex flex-col items-start gap-2">
              <p role="status">{retrying ? 'Loading practice links…' : online ? 'The practice links could not be loaded.' : NOT_ON_DEVICE_MESSAGE}</p>
              <Button variant="secondary" onClick={onRetry} aria-disabled={retrying || undefined}>
                {retrying ? 'Trying again…' : 'Try again'}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
