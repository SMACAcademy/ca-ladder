'use client';

import { useId, useState } from 'react';
import { Paragraphs } from './Paragraphs';

/** Worked steps as an accordion; the first step is open to begin with. */
export function BlockSteps({ title, steps }: { title: string; steps: { title: string; md: string }[] }) {
  const id = useId();
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const toggle = (i: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(i)) next.add(i);
      return next;
    });

  return (
    <section aria-labelledby={`${id}-title`} className="flex min-w-0 flex-col gap-2">
      <h2 id={`${id}-title`} className="text-lg font-semibold leading-snug">
        {title}
      </h2>
      <ol className="flex flex-col gap-2">
        {steps.map((step, i) => {
          const isOpen = open.has(i);
          return (
            <li key={i} className="min-w-0 rounded-xl border border-divider bg-surface">
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`${id}-panel-${i}`}
                  onClick={() => toggle(i)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left font-semibold"
                >
                  <span aria-hidden="true" className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm text-accent">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">{step.title}</span>
                  <span aria-hidden="true" className="shrink-0 text-muted">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
              </h3>
              <div id={`${id}-panel-${i}`} hidden={!isOpen} className="px-3 pb-3">
                <Paragraphs text={step.md} className="tabular-nums" />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
