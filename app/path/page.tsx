import { EXAMS, paperNumber } from '@/content/exams';
import { COURSES } from '@/content/pack';
import { DEADLINES, EXAMPLE_ROUTE, LAW_NOTES, ROUTE, ROUTE_CHECKED } from '@/content/path/route';
import { ButtonLink } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { Deadlines, HereBadge, SittingDates } from '@/ui/path/PathLive';
import { PathNav } from '@/ui/path/PathNav';
import { routes } from '@/ui/routes';
import { PageTitle } from '@/ui/shell/PageTitle';
import { paperHue } from '@/ui/theme/hues';

const titleOf = (id: string) => COURSES.find((c) => c.id === id)?.title ?? id;

/** The CA path: what to do, in order, from joining the course to becoming a member. */
export default function PathPage() {
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <PageTitle title="Your path to becoming a chartered accountant" />
      <PathNav here={routes.path} />
      <header>
        <h1 className="text-2xl font-bold">Your path to becoming a chartered accountant</h1>
        <p className="mt-1 max-w-prose text-muted">
          Three exams, two years of training and four short online modules. Here is the order, what each step needs, and what to do next. A student who passes
          everything the first time takes a little over four years after Class 12.
        </p>
      </header>

      <Card title="Dates to act on" tone="accent">
        <Deadlines items={DEADLINES} />
      </Card>

      <ol className="flex flex-col">
        {ROUTE.map((step, i) => {
          const exam = EXAMS.find((e) => e.id === step.exam);
          return (
            <li key={step.id} id={step.id} className="relative flex gap-3 pb-4 lg:gap-5">
              {/* The rail joins the steps like a ladder's side. */}
              {i < ROUTE.length - 1 ? <span aria-hidden="true" className="absolute top-9 bottom-0 left-[17px] w-0.5 bg-divider" /> : null}
              <span
                aria-hidden="true"
                className={`z-10 flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${
                  exam ? 'border-accent bg-accent text-accent-fg' : 'border-control bg-surface text-fg'
                }`}
              >
                {i + 1}
              </span>
              <div className="fl-card min-w-0 flex-1 p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="text-lg font-semibold leading-snug">{step.title}</h2>
                  {step.exam ? <HereBadge exam={step.exam} /> : null}
                </div>
                <p className="text-sm font-medium text-muted">{step.time}</p>
                <ul className="mt-2 flex max-w-prose list-disc flex-col gap-1 pl-5">
                  {step.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                {exam ? (
                  <>
                    <SittingDates exam={exam.id} />
                    <div className="mt-3 flex flex-col gap-2">
                      {exam.groups.map((g) => (
                        <div key={g.title}>
                          {exam.groups.length > 1 ? <h3 className="text-sm font-semibold text-muted">{g.title}</h3> : null}
                          <ul className="mt-1 flex flex-wrap gap-2">
                            {g.papers.map((id) => (
                              <li key={id} className={paperHue(id)}>
                                <ButtonLink href={routes.course(id)} variant="secondary" className="px-3 text-left text-sm">
                                  {paperNumber(id)} · {titleOf(id)}
                                </ButtonLink>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}
                {step.watch ? (
                  <p className="mt-3 max-w-prose rounded-control bg-surface-2 px-3 py-2 text-sm">
                    <strong>Watch out:</strong> {step.watch}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <Card title="An example, passing everything first time">
          <dl className="mt-2 flex flex-col gap-2">
            {EXAMPLE_ROUTE.map(([when, what]) => (
              <div key={when} className="flex flex-col sm:flex-row sm:gap-3">
                <dt className="shrink-0 font-semibold sm:w-56">{when}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card title="Which law your exam tests">
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
            {LAW_NOTES.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Card>
      </div>
      <p className="max-w-prose text-sm text-muted">
        Checked against the official pages on {ROUTE_CHECKED}. The whole course is under official review, so rules and dates can change. Before you register, pay or plan leave, check the{' '}
        <a href="https://www.icai.org/category/announcements" target="_blank" rel="noopener noreferrer" className="font-medium text-accent underline underline-offset-4">
          official announcements
        </a>
        .
      </p>
    </div>
  );
}
