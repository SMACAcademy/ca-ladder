import Link from 'next/link';
import { routes } from '@/ui/routes';

const PAGES = [
  { href: routes.path, label: 'CA path' },
  { href: routes.plan, label: 'Study plan' },
  { href: routes.compare, label: 'One idea, three levels' },
  { href: routes.links, label: 'Official links' },
] as const;

/** The four pages about the whole course, as chips across the top of each. */
export function PathNav({ here }: { here: (typeof PAGES)[number]['href'] }) {
  return (
    <nav aria-label="The course" className="flex flex-wrap gap-2 print:hidden">
      {PAGES.map((p) => (
        <Link key={p.href} href={p.href} aria-current={p.href === here ? 'page' : undefined} className="fl-chip">
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
