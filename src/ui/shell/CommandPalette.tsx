'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { examOf } from '@/content/exams';
import { Icon } from '@/ui/components/Icon';
import { Sheet } from '@/ui/components/Sheet';
import { courseById, useOutline } from '@/ui/outline';
import { practiceLinks } from '@/ui/practice/practiceLinks';
import { needsFullLoad } from '@/ui/routes';
import { useProgress, useSnapshot, useStoreStatus } from '@/ui/store/StoreProvider';
import { paletteItems, searchPalette, type PaletteItem } from './paletteItems';

/** What each result says it is, beside its name. */
const KIND: Record<PaletteItem['group'], string> = { Pages: 'Page', Practice: 'Practice', Papers: 'Paper', Topics: 'Topic' };

/**
 * "Go to…": a search box over the app's places (pages, ways of practising, papers and topics), in a modal
 * sheet. The arrow keys move through the results, Enter goes to the one marked (focus moves to the page's
 * content), Escape closes it and focus goes back where it was.
 */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  /** The content of the page gone to, focused as the sheet closes; empty when it closes without going anywhere. */
  const arrival = useRef<HTMLElement | null>(null);
  const router = useRouter();
  useEffect(() => {
    if (open) arrival.current = null;
  }, [open]);
  const go = (href: string) => {
    if (needsFullLoad(href)) {
      // A static page outside the router (Keypad Coach): the browser loads it in full.
      onClose();
      window.location.assign(href);
      return;
    }
    arrival.current = document.getElementById('main');
    onClose();
    router.push(href);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Go to" initialFocusRef={input} focusOnCloseRef={arrival}>
      <Places inputRef={input} onGo={go} />
    </Sheet>
  );
}

/** The places on offer: the pages alone until the store is open. */
function Places(props: SearchProps) {
  const status = useStoreStatus();
  if (status.status !== 'ready') return <Search {...props} items={paletteItems({ courses: [], practice: null })} />;
  return <LearnerPlaces {...props} />;
}

function LearnerPlaces(props: SearchProps) {
  const { learner, readAt } = useSnapshot();
  const progress = useProgress();
  const outline = useOutline();
  const items = useMemo(() => {
    const courses = outline && learner ? examOf(learner.courseId).papers.flatMap((id) => courseById(id) ?? []) : [];
    const practice = learner && progress ? practiceLinks({ learner, progress, focusTopic: null, daily: null, now: readAt }) : null;
    return paletteItems({ courses, practice });
  }, [outline, learner, progress, readAt]);
  return <Search {...props} items={items} />;
}

interface SearchProps {
  inputRef: RefObject<HTMLInputElement | null>;
  onGo: (href: string) => void;
}

function Search({ inputRef, onGo, items }: SearchProps & { items: PaletteItem[] }) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const results = useMemo(() => searchPalette(items, query), [items, query]);
  const current = results.length > 0 ? Math.min(active, results.length - 1) : -1;
  const optionId = (i: number) => `${id}-option-${i}`;

  // The marked result stays in view as the arrow keys move it.
  useEffect(() => {
    if (current >= 0) document.getElementById(optionId(current))?.scrollIntoView({ block: 'nearest' });
  });

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    // While an IME composes text, Enter and the arrows belong to the composition.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const n = results.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (n > 0) setActive((current + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = results[current];
      if (chosen) onGo(chosen.href);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <label htmlFor={`${id}-input`} className="sr-only">
          Find a page, paper or topic
        </label>
        <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
          <Icon name="search" size={18} />
        </span>
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={current >= 0 ? optionId(current) : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder="Find a page, paper or topic"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="min-h-11 w-full min-w-0 rounded-xl border border-control bg-surface py-2 pr-3 pl-10 text-base"
        />
      </div>
      {results.length > 0 ? (
        <ul id={`${id}-list`} role="listbox" aria-label="Places" className="-mx-1 flex max-h-[min(24rem,50dvh)] flex-col gap-0.5 overflow-y-auto px-1">
          {results.map((item, i) => (
            <li
              key={item.id}
              id={optionId(i)}
              role="option"
              aria-selected={i === current}
              onClick={() => onGo(item.href)}
              onPointerMove={() => {
                if (i !== current) setActive(i);
              }}
              className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control px-3 text-sm ${
                i === current ? 'bg-accent-soft font-semibold text-accent' : 'font-medium text-fg'
              }`}
            >
              <span className="min-w-0 break-words">{item.label}</span>
              <span className="shrink-0 text-xs text-muted">{KIND[item.group]}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p role="status" className={results.length > 0 ? 'sr-only' : 'px-1 py-3 text-muted'}>
        {results.length > 0 ? `${results.length} ${results.length === 1 ? 'place' : 'places'}` : 'Nothing found'}
      </p>
      <p className="hidden text-xs text-muted sm:block">Up and down arrows to move, Enter to go, Esc to close.</p>
    </div>
  );
}
