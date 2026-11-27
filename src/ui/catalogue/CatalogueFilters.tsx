'use client';

import { useEffect, useId, useRef } from 'react';
import { typingInto } from '@/ui/components/typingInto';
import { STATUS_FILTERS, type StatusFilter } from './catalogueData';

export interface CatalogueFiltersProps {
  query: string;
  onQuery: (query: string) => void;
  status: StatusFilter;
  onStatus: (status: StatusFilter) => void;
}

/** The search box (the `/` key focuses it) and the status chips. */
export function CatalogueFilters({ query, onQuery, status, onStatus }: CatalogueFiltersProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || typingInto(e.target)) return;
      e.preventDefault();
      input.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-6">
      <div className="flex flex-col gap-1 lg:w-96">
        <label htmlFor={`${id}-search`} className="font-semibold">
          Search topics
        </label>
        <input
          ref={input}
          id={`${id}-search`}
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          aria-keyshortcuts="/"
          aria-describedby={`${id}-search-hint`}
          autoComplete="off"
          className="min-h-11 w-full min-w-0 rounded-xl border border-control bg-surface px-3 py-2 text-base"
        />
        <p id={`${id}-search-hint`} className="hidden text-sm text-muted sm:block">
          Press / to search from anywhere on this page.
        </p>
      </div>
      <div role="group" aria-label="Show topics" className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={status === f.value}
            onClick={() => onStatus(f.value)}
            className="fl-chip"
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
