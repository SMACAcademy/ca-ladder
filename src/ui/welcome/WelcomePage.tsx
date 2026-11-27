import Link from 'next/link';
import type { ReactNode } from 'react';
import type { CourseId } from '@/content/types';
import { DISCLAIMER_SHORT, DISCLAIMER_URL, REPO_URL, reportMistakeUrl } from '@/ui/about';
import { routes } from '@/ui/routes';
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

/** Exam scraps that drift up behind the hero: one from each paper. */
const DRIFT = ['₹ 1,20,000', 'Dr  Cash A/c', 'Section 138', 'x̄ = 42.5', 'MPC = 0.8', 'Cr  Sales A/c', 'nCr', 'P = MC', '−¼', 'Balance c/d'];

/**
 * The landing page (route /welcome/): what Foundation Ladder is, for a first visit. Everything is rendered at build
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
          Foundation Ladder
        </span>
        <Link href={routes.learners} className={s.barCta}>
          Open the app
        </Link>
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
            <p className={s.kicker}>CA Foundation · all four papers</p>
            <h1 id="welcome-title" className={s.title}>
              Climb CA Foundation, <span className={s.shine}>one rung at a time</span>
            </h1>
            <p className={s.lede}>
              Short lessons, fresh questions on every attempt and exam-style mocks for Accounting, Business Laws,
              Quantitative Aptitude and Business Economics. Free, open source, no sign-in, and it works offline.
            </p>
            <div className={s.ctas}>
              <Link href={routes.learners} className={s.primary}>
                Start climbing <span aria-hidden="true">→</span>
              </Link>
              <a href="#papers" className={s.secondary}>
                See the four papers
              </a>
            </div>
            <dl className={s.stats}>
              <Stat value={stats.topics} label="topics across the syllabus" />
              <Stat value={stats.levels} label="levels to climb" />
              <Stat value={stats.templates} label="question generators, new numbers every time" />
              <Stat value={stats.cards} label="revision cards" />
            </dl>
          </div>
          <HeroLadder />
        </section>

        <section id="papers" className={s.section} aria-labelledby="papers-title">
          <p className={s.eyebrow}>Four papers, one ladder</p>
          <h2 id="papers-title" className={s.h2}>
            Every rung is a topic you can finish today
          </h2>

          <Paper
            hue="a"
            number={1}
            name="Accounting"
            topics={stats.topicsByPaper.A}
            headline="Entries that balance, and formats marked line by line"
            points={[
              'Journal to final accounts, partnerships, company accounts and more',
              'Ledgers, statements and entries checked cell by cell',
              'The exact slip named when an answer is off',
            ]}
            demo={<LedgerDemo />}
          />
          <Paper
            hue="l"
            number={2}
            name="Business Laws"
            topics={stats.topicsByPaper.L}
            headline="Read the facts, find the section, reach the answer"
            points={[
              'Contracts, sale of goods, partnerships, LLPs, companies and negotiable instruments',
              'Case questions answered the way examiners mark them',
              'Sections and limits kept to the law in force',
            ]}
            demo={<CaseDemo />}
            flip
          />
          <Paper
            hue="q"
            number={3}
            name="Quantitative Aptitude"
            topics={stats.topicsByPaper.Q}
            headline="Maths, reasoning and statistics, against the clock"
            points={[
              'From ratios and interest to calculus, series, seating and blood relations',
              'Practise with −¼ negative marking, as in the exam',
              'A calculator coach for the simple calculator you may take in',
            ]}
            demo={<ChartDemo />}
          />
          <Paper
            hue="e"
            number={4}
            name="Business Economics"
            topics={stats.topicsByPaper.E}
            headline="See the curve move before you learn the rule"
            points={[
              'Demand, costs, markets, national income, money, trade and the Indian economy',
              'Schedules and curves read in words and tables',
              'Mixed mocks that weight each chapter as the exam does',
            ]}
            demo={<CurveDemo />}
            flip
          />
        </section>

        <section className={s.section} aria-labelledby="how-title">
          <p className={s.eyebrow}>How the ladder works</p>
          <h2 id="how-title" className={s.h2}>
            Learn it, practise it, prove it
          </h2>
          <ol className={s.steps}>
            <Step n="01" title="Learn" text="A short lesson with a worked example, then a quick check that it stuck." />
            <Step n="02" title="Practise" text="Climb the levels. Every question is generated afresh, so you cannot learn the answers by heart." />
            <Step n="03" title="Rehearse" text="Full and half mocks for Papers 3 and 4 on the real clock, with a coach that says when to skip." />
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
          <Link href={routes.learners} className={s.primary}>
            Start climbing <span aria-hidden="true">→</span>
          </Link>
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
  number,
  name,
  topics,
  headline,
  points,
  demo,
  flip = false,
}: {
  hue: 'a' | 'l' | 'q' | 'e';
  number: number;
  name: string;
  topics: number;
  headline: string;
  points: string[];
  demo: ReactNode;
  flip?: boolean;
}) {
  return (
    <article className={`${s.paper} ${s[`hue-${hue}`]} ${flip ? s.flip : ''} ${s.reveal}`} aria-labelledby={`paper-${hue}`}>
      <div className={s.paperText}>
        <p className={s.paperTag}>
          Paper {number} · {topics} topics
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

/** The hero: a ladder whose four rungs light up in turn as a climber steps up them, one rung per paper. */
function HeroLadder() {
  const rungs = [
    { y: 262, label: 'Accounting', hue: 'a' },
    { y: 194, label: 'Business Laws', hue: 'l' },
    { y: 126, label: 'Quantitative Aptitude', hue: 'q' },
    { y: 58, label: 'Business Economics', hue: 'e' },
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
