import Link from 'next/link';

export interface Crumb {
  label: string;
  /** Where the crumb leads; the last crumb is the page itself and needs none. */
  href?: string;
}

/**
 * The trail from the top of a section to this page (paper › topic › level, Practice › Marathon), shown
 * from 1024 px and never printed. Every crumb but the last links to its page; the last is the page.
 */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="hidden print:hidden lg:block">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${i}-${item.label}`} className="flex min-w-0 items-center gap-1">
              {i > 0 ? (
                <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              ) : null}
              {last ? (
                <span aria-current="page" className="min-w-0 break-words font-medium text-fg">
                  {item.label}
                </span>
              ) : item.href ? (
                <Link href={item.href} className="inline-flex min-h-6 min-w-0 items-center break-words rounded-control font-medium text-accent underline-offset-4 hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span className="min-w-0 break-words text-muted">{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
