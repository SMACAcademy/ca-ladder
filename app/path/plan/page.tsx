import { EXAMS, paperNumber } from '@/content/exams';
import { COURSES } from '@/content/pack';
import { DURING_TRAINING, PAPER_ORDER, PAPER_PLANS, REVISION } from '@/content/path/study';
import { Card } from '@/ui/components/Card';
import { ButtonLink } from '@/ui/components/Button';
import { PathNav } from '@/ui/path/PathNav';
import { routes } from '@/ui/routes';
import { PageTitle } from '@/ui/shell/PageTitle';
import { paperHue } from '@/ui/theme/hues';

const titleOf = (id: string) => COURSES.find((c) => c.id === id)?.title ?? id;

/** How to study: which paper first and why, how each paper is asked, and what to do in the last weeks. */
export default function PlanPage() {
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <PageTitle title="What to study first, and how" />
      <PathNav here={routes.plan} />
      <header>
        <h1 className="text-2xl font-bold">What to study first, and how</h1>
        <p className="mt-1 max-w-prose text-muted">
          The order of the papers, how each one is asked, and a plan for the last weeks. Open a paper to see its topics in study order. The hours are a coach’s estimate for a first full
          study with practice, so adjust them to your own pace.
        </p>
      </header>
      {EXAMS.map((exam) => (
        <section key={exam.id} aria-labelledby={`plan-${exam.id}`} className="flex flex-col gap-3">
          <h2 id={`plan-${exam.id}`} className="text-xl font-bold">
            {exam.title}
          </h2>
          {exam.groups.map((group, g) => {
            const plan = PAPER_ORDER.find((o) => o.exam === exam.id && o.group === g + 1);
            const papers = plan?.order ?? group.papers;
            return (
              <div key={group.title} className="flex flex-col gap-3">
                {exam.groups.length > 1 ? <h3 className="font-semibold">{group.title}</h3> : null}
                {plan ? <p className="max-w-prose">{plan.why}</p> : null}
                <ol className="grid gap-3 lg:grid-cols-2">
                  {papers.map((id) => {
                    const p = PAPER_PLANS[id];
                    const PaperTitle = exam.groups.length > 1 ? 'h4' : 'h3';
                    return (
                      <li key={id} className={`fl-card fl-card-hued ${paperHue(id)} flex flex-col gap-2 p-4 pt-5`}>
                        <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                          Paper {paperNumber(id)} · about {p.hours.replace('-', '–')} hours
                        </p>
                        <PaperTitle className="font-semibold leading-snug">{titleOf(id)}</PaperTitle>
                        <p className="text-sm">{p.howItIsExamined}</p>
                        <p className="text-sm">
                          <strong>Daily habit:</strong> {p.habit}
                        </p>
                        <p className="text-sm">
                          <strong>Common trap:</strong> {p.trap}
                        </p>
                        <ButtonLink href={routes.course(id)} variant="secondary" className="mt-auto self-start px-3 text-sm">
                          Topics in study order<span className="sr-only"> for {titleOf(id)}</span>
                        </ButtonLink>
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
          <Card title={`The last weeks before ${exam.title}`} level={3}>
            <dl className="mt-2 flex flex-col gap-2">
              {REVISION.filter((r) => r.exam === exam.id).map((r) => (
                <div key={r.weeksBefore} className="flex flex-col sm:flex-row sm:gap-3">
                  <dt className="shrink-0 font-semibold sm:w-36">
                    {/^[\d-]+$/.test(r.weeksBefore) ? `${r.weeksBefore.replace('-', ' to ')} ${r.weeksBefore === '1' ? 'week' : 'weeks'} before` : r.weeksBefore}
                  </dt>
                  <dd>{r.do}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </section>
      ))}
      <Card title="Studying during practical training">
        <ul className="mt-2 flex max-w-prose list-disc flex-col gap-1 pl-5">
          {DURING_TRAINING.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
