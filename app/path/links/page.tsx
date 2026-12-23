import { OFFICIAL_LINKS, ROUTE_CHECKED } from '@/content/path/route';
import { Card } from '@/ui/components/Card';
import { PathNav } from '@/ui/path/PathNav';
import { routes } from '@/ui/routes';
import { PageTitle } from '@/ui/shell/PageTitle';

/** Every official page a CA student needs, in one place. */
export default function LinksPage() {
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <PageTitle title="Official links for CA students" />
      <PathNav here={routes.links} />
      <header>
        <h1 className="text-2xl font-bold">Official links for CA students</h1>
        <p className="mt-1 max-w-prose text-muted">
          Registration, books, past papers, results and the law, all from the official sources. Each opens in a new tab and needs a connection. This app is independent of these sites. Addresses
          were checked on {ROUTE_CHECKED}.
        </p>
      </header>
      <div className="lg:columns-2 lg:gap-6">
        {OFFICIAL_LINKS.map((group) => (
          <Card key={group.title} title={group.title} className="mb-4 break-inside-avoid lg:mb-6">
            <ul className="mt-2 flex flex-col">
              {group.links.map((l) => (
                <li key={l.href} className="py-1">
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center font-medium text-accent underline underline-offset-4">
                    {l.label}
                  </a>
                  {l.note ? <span className="block text-sm text-muted">{l.note}</span> : null}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
