import type { ReactNode } from 'react';
import { EXAMS, paperNumber } from '@/content/exams';
import { COURSES } from '@/content/pack';
import type { CourseId } from '@/content/types';
import { DISCLAIMER_SHORT, DISCLAIMER_URL, REPO_URL, reportMistakeUrl } from '@/ui/about';
import { BarEntryLink, EntryLink, SwitchLearnerNote } from './WelcomeEntry';
import { WelcomeMotion } from './WelcomeMotion';
import s from './welcome.module.css';

export interface LandingStats {
  papers: number;
  topics: number;
  levels: number;
  templates: number;
  cards: number;
  topicsByPaper: Record<CourseId, number>;
}

const grouped = (n: number) => n.toLocaleString('en-IN');

/** Exam scraps that drift up behind the hero, from papers of every level. */
const DRIFT = ['₹ 1,20,000', 'Dr  Cash A/c', 'Section 138', 'NPV > 0', 'Ind AS 116', 'Cr  Sales A/c', 'SA 700', 'P = MC', '−¼', 'Balance c/d'];

/**
 * The landing page (route /welcome/): what CA Ladder is, for a first visit. Everything is rendered at build
 * time; the motion is CSS (scroll reveals use scroll-driven animations where the browser has them) plus the small
 * WelcomeMotion script for counting the figures up. All of it stops for reduced motion.
 */
export function WelcomePage({ stats }: { stats: LandingStats }) {
  return (
    <div className={s.page}>
      <WelcomeMotion />
      <a href="#welcome-main" className={s.skip}>
        Skip to content
      </a>
      <header className={s.bar}>
        <span className={s.brand}>
          <LadderMark />
          CA Ladder
        </span>
        <BarEntryLink className={s.barCta} />
      </header>

      <main id="welcome-main" tabIndex={-1} className={s.main}>
        <section className={s.hero} aria-labelledby="welcome-title">
          <div className={s.drift} aria-hidden="true">
            {DRIFT.map((text, i) => (
              <span key={text} className={s.chip} style={{ '--i': i } as React.CSSProperties}>
                {text}
              </span>
            ))}
          </div>
          <div className={s.heroText}>
            <p className={s.kicker}>Foundation · Intermediate · Final</p>
            <h1 id="welcome-title" className={s.title}>
              Climb the CA course, <span className={s.shine}>one rung at a time</span>
            </h1>
            <p className={s.lede}>
              Every paper of all three exams: short lessons, revision cards, case scenarios and questions that change on every attempt. Plus the whole path,
              from registration to membership. Free, open source, no sign-in, and it works offline.
            </p>
            <div className={s.ctas}>
              <EntryLink className={s.primary} firstVisit="Start climbing" />
              <a href="#levels" className={s.secondary}>
                See all three levels
              </a>
            </div>
            <SwitchLearnerNote className={s.switchNote} linkClassName={s.footLink} />
            <dl className={s.stats}>
              <Stat value={stats.topics} label="topics, Foundation to Final" />
              <Stat value={stats.levels} label="rungs to climb" />
              <Stat value={stats.templates} label="question makers, many with new figures each time" />
              <Stat value={stats.cards} label="revision cards" />
            </dl>
          </div>
          <HeroLadder />
        </section>

        <section id="levels" className={s.section} aria-labelledby="levels-title">
          <p className={s.eyebrow}>One place for the whole course</p>
          <h2 id="levels-title" className={s.h2}>
            Three exams, every paper
          </h2>
          <div className={s.levels}>
            {EXAMS.map((exam) => (
              <article key={exam.id} className={`${s.level} ${s.reveal}`} aria-labelledby={`level-${exam.id}`}>
                <h3 id={`level-${exam.id}`} className={s.levelName}>
                  {exam.title}
                </h3>
                <p className={s.levelCount}>{exam.papers.reduce((sum, id) => sum + (stats.topicsByPaper[id] ?? 0), 0)} topics</p>
                <ul className={s.levelPapers}>
                  {exam.papers.map((id) => (
                    <li key={id}>
                      <span className={s.levelNumber}>{paperNumber(id)}</span> {COURSES.find((c) => c.id === id)?.title}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className={s.pathLine}>
            <strong>And everything between the exams:</strong> who can register and by when, the two years of training, the online modules, the order to study in, and every official link.
          </p>
        </section>

        <section id="papers" className={s.section} aria-labelledby="papers-title">
          <p className={s.eyebrow}>Subjects that climb with you</p>
          <h2 id="papers-title" className={s.h2}>
            Every rung is a topic you can finish today
          </h2>

          <Paper
            hue="a"
            papers="Accounting → Advanced Accounting → Financial Reporting"
            name="Accounts"
            headline="Entries that balance, and formats marked line by line"
            points={[
              'From the first journal entry to consolidation under Ind AS',
              'Ledgers, statements and entries checked cell by cell',
              'The exact slip named when an answer is off',
            ]}
            demo={<LedgerDemo />}
          />
          <Paper
            hue="l"
            papers="Business Laws → Corporate Laws → Audit and Ethics"
            name="Law and audit"
            headline="Read the facts, find the section, reach the answer"
            points={[
              'Contracts and companies first, then audit evidence, reports and professional ethics',
              'Case questions answered the way examiners mark them',
              'Sections and limits kept to the law in force',
            ]}
            demo={<CaseDemo />}
            flip
          />
          <Paper
            hue="q"
            papers="Quantitative Aptitude → Costing and Finance → Advanced Finance"
            name="Numbers and finance"
            headline="Work the figures, then make the decision"
            points={[
              'From ratios and interest to cost sheets, project appraisal, portfolios and derivatives',
              'Foundation mocks with −¼ negative marking, as in the exam',
              'A calculator coach for the simple calculator you may take in',
            ]}
            demo={<ChartDemo />}
          />
          <Paper
            hue="e"
            papers="Business Economics → Strategy → Integrated cases"
            name="Economics and strategy"
            headline="See how a market moves, then choose where to stand"
            points={[
              'Demand, markets and national income first, then strategy and full business cases',
              'Schedules and curves read in words and tables',
              'One case, many subjects: practice for the open-book final paper',
            ]}
            demo={<CurveDemo />}
            flip
          />
          <Paper
            hue="t"
            papers="Income-tax and GST → Direct and Indirect Tax"
            name="Tax"
            headline="The law in force, worked line by line"
            points={[
              'The Income-tax Act, 2025, as the exams test it from May 2027',
              'GST from supply and credit to refunds, demands and appeals',
              'Customs, foreign trade and international taxation at Final',
            ]}
            demo={<TaxDemo />}
          />
        </section>

        <section className={s.section} aria-labelledby="how-title">
          <p className={s.eyebrow}>How the ladder works</p>
          <h2 id="how-title" className={s.h2}>
            Learn it, practise it, prove it
          </h2>
          <ol className={s.steps}>
            <Step n="01" title="Learn" text="A short lesson with a worked example, then a quick check that it stuck." />
            <Step n="02" title="Practise" text="Climb the levels. Figures change on every attempt, so you learn the method and not the answer." />
            <Step n="03" title="Rehearse" text="Full mocks on the real clock: objective papers at Foundation, and case scenarios with written answers at Intermediate and Final." />
            <Step n="04" title="Review" text="Mistakes come back until they stick, and a quick sheet sums up each topic for the last days." />
          </ol>
        </section>

        <section className={s.section} aria-labelledby="extras-title">
          <p className={s.eyebrow}>Built for the way you study</p>
          <h2 id="extras-title" className={s.h2}>
            Light enough for a phone, ready for exam week
          </h2>
          <ul className={s.extras}>
            <Extra icon="⤓" title="Works offline" text="Download a paper once and study on the bus, with no connection." />
            <Extra icon="◎" title="No sign-in" text="Progress stays on your device. Export a backup from Settings any time." />
            <Extra icon="⌘" title="Free and open source" text="No fees and no adverts. The code is public on GitHub." />
            <Extra icon="⌗" title="Calculator coach" text="Train your fingers on the number pad and the exam calculator." />
            <Extra icon="★" title="Streaks and missions" text="A daily goal, a mission and a challenge keep the habit going." />
            <Extra icon="⏱" title="Exam countdown" text="Pick your sitting, and the app paces the topics left." />
          </ul>
        </section>

        <section className={s.final} aria-labelledby="final-title">
          <h2 id="final-title" className={s.finalTitle}>
            The first rung takes five minutes.
          </h2>
          <p className={s.lede}>Pick a paper, make a learner and start with the first lesson. Nothing to install, nothing to pay.</p>
          <EntryLink className={s.primary} firstVisit="Start climbing" />
        </section>
      </main>

      <footer className={s.footer}>
        <p>{DISCLAIMER_SHORT}</p>
        <p className={s.footLinks}>
          <a href={reportMistakeUrl()} className={s.footLink}>
            Report a mistake
          </a>
          <a href={DISCLAIMER_URL} className={s.footLink}>
            Disclaimer
          </a>
          <a href={REPO_URL} className={s.footLink}>
            Source code and licences
          </a>
        </p>
      </footer>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className={s.stat}>
      <dt className={s.statLabel}>{label}</dt>
      <dd className={s.statValue} data-count={value}>
        {grouped(value)}
      </dd>
    </div>
  );
}

function Paper({
  hue,
  papers,
  name,
  headline,
  points,
  demo,
  flip = false,
}: {
  hue: 'a' | 'l' | 'q' | 'e' | 't';
  /** The papers the subject runs through, Foundation first. */
  papers: string;
  name: string;
  headline: string;
  points: string[];
  demo: ReactNode;
  flip?: boolean;
}) {
  return (
    <article className={`${s.paper} ${s[`hue-${hue}`]} ${flip ? s.flip : ''} ${s.reveal}`} aria-labelledby={`paper-${hue}`}>
      <div className={s.paperText}>
        <p className={s.paperTag}>
          {papers}
        </p>
        <h3 id={`paper-${hue}`} className={s.paperName}>
          {name}
        </h3>
        <p className={s.paperHeadline}>{headline}</p>
        <ul className={s.points}>
          {points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
      <div className={s.demo} aria-hidden="true">
        {demo}
      </div>
    </article>
  );
}

function Step({ n, title, text }: { n: string; title: string; text: string }) {
  return (
    <li className={`${s.step} ${s.reveal}`}>
      <span className={s.stepN} aria-hidden="true">
        {n}
      </span>
      <h3 className={s.stepTitle}>{title}</h3>
      <p className={s.stepText}>{text}</p>
    </li>
  );
}

function Extra({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <li className={`${s.extra} ${s.reveal}`}>
      <span className={s.extraIcon} aria-hidden="true">
        {icon}
      </span>
      <h3 className={s.extraTitle}>{title}</h3>
      <p className={s.extraText}>{text}</p>
    </li>
  );
}

function LadderMark() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className={s.mark}>
      <path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** The hero: a ladder whose four rungs light up in turn as a climber steps up them, one rung for each stage of the course. */
function HeroLadder() {
  const rungs = [
    { y: 262, label: 'Foundation', hue: 'a' },
    { y: 194, label: 'Intermediate', hue: 'l' },
    { y: 126, label: 'Training', hue: 'q' },
    { y: 58, label: 'Final', hue: 'e' },
  ] as const;
  return (
    <div className={s.ladderWrap} aria-hidden="true">
      <svg viewBox="0 0 360 320" className={s.ladder}>
        <defs>
          <linearGradient id="rail" gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="24">
            <stop offset="0" stopColor="#6366f1" stopOpacity="0.2" />
            <stop offset="1" stopColor="#a5b4fc" />
          </linearGradient>
        </defs>
        <line x1="40" y1="300" x2="40" y2="24" stroke="url(#rail)" strokeWidth="6" strokeLinecap="round" className={s.railLine} />
        <line x1="156" y1="300" x2="156" y2="24" stroke="url(#rail)" strokeWidth="6" strokeLinecap="round" className={s.railLine} />
        {rungs.map((r, i) => (
          <g key={r.label} className={`${s.rung} ${s[`hue-${r.hue}`]}`} style={{ '--i': i } as React.CSSProperties}>
            <line x1="40" y1={r.y} x2="156" y2={r.y} strokeWidth="7" strokeLinecap="round" />
            <text x="174" y={r.y + 4} textAnchor="start">
              {r.label}
            </text>
          </g>
        ))}
        <circle cx="98" cy="262" r="11" className={s.climber} />
        <g className={s.flag}>
          <path d="M98 24v-18l26 9z" />
        </g>
      </svg>
    </div>
  );
}

/** Paper 1: a journal entry that writes itself and balances. */
function LedgerDemo() {
  return (
    <div className={`${s.card} ${s.ledger}`}>
      <div className={s.ledgerHead}>
        <span>Particulars</span>
        <span>Dr ₹</span>
        <span>Cr ₹</span>
      </div>
      <div className={`${s.ledgerRow} ${s.l1}`}>
        <span>Machinery A/c</span>
        <span>2,40,000</span>
        <span />
      </div>
      <div className={`${s.ledgerRow} ${s.l2}`}>
        <span className={s.indent}>To Bank A/c</span>
        <span />
        <span>2,40,000</span>
      </div>
      <div className={`${s.ledgerTotal} ${s.l3}`}>
        <span>Totals</span>
        <span>2,40,000</span>
        <span>2,40,000</span>
      </div>
      <span className={s.stamp}>Balanced ✓</span>
    </div>
  );
}

/** Paper 2: a case answered step by step. */
function CaseDemo() {
  return (
    <div className={`${s.card} ${s.case}`}>
      <p className={s.caseFacts}>A promise to pay, with nothing given in return…</p>
      <ol className={s.caseSteps}>
        <li className={s.c1}>Provision</li>
        <li className={s.c2}>Facts applied</li>
        <li className={s.c3}>Conclusion</li>
      </ol>
      <span className={s.verdict}>Void: no consideration</span>
    </div>
  );
}

/** Tax: output tax less credit, the tax to pay. */
function TaxDemo() {
  return (
    <div className={`${s.card} ${s.ledger}`}>
      <div className={s.ledgerHead}>
        <span>GST for the month</span>
        <span />
        <span>₹</span>
      </div>
      <div className={`${s.ledgerRow} ${s.l1}`}>
        <span>Tax on sales</span>
        <span />
        <span>1,80,000</span>
      </div>
      <div className={`${s.ledgerRow} ${s.l2}`}>
        <span>Less: credit on purchases</span>
        <span />
        <span>1,26,000</span>
      </div>
      <div className={`${s.ledgerTotal} ${s.l3}`}>
        <span>Pay in cash</span>
        <span />
        <span>54,000</span>
      </div>
      <span className={s.stamp}>On time ✓</span>
    </div>
  );
}

/** Paper 3: a chart that draws itself, and a clock. */
function ChartDemo() {
  return (
    <div className={`${s.card} ${s.chart}`}>
      <svg viewBox="0 0 220 120">
        {[18, 34, 26, 48, 40, 62].map((h, i) => (
          <rect key={i} x={14 + i * 34} y={110 - h} width="20" height={h} rx="4" className={s.bar} style={{ '--i': i } as React.CSSProperties} />
        ))}
        <polyline points="24,88 58,72 92,80 126,56 160,64 194,40" className={s.trend} />
      </svg>
      <span className={s.clock}>
        <span className={s.clockHand} /> 72 s a question
      </span>
    </div>
  );
}

/** Paper 4: demand and supply cross at the equilibrium. */
function CurveDemo() {
  return (
    <div className={`${s.card} ${s.curves}`}>
      <svg viewBox="0 0 220 140">
        <path d="M20 10 V125 H210" className={s.axes} />
        <path d="M30 20 Q 110 70 200 118" className={s.demand} />
        <path d="M30 118 Q 110 70 200 22" className={s.supply} />
        <circle cx="113" cy="69" r="6" className={s.eq} />
        <text x="122" y="64" className={s.eqLabel}>
          P*
        </text>
        <text x="196" y="112" className={s.curveLabel}>
          D
        </text>
        <text x="196" y="36" className={s.curveLabel}>
          S
        </text>
      </svg>
    </div>
  );
}
