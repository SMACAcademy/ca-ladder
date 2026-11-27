import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { atLocalNoon, COMBINATIONS, expectNoHorizontalScroll, greeting, firstTopicOf, handedInFullMock, outlineTopicIds, passed, readStore, saveLook, seedLearner } from './helpers';

/** The first written topics of Papers 3 and 2, where a learner new to the paper starts. */
const FIRST_Q = firstTopicOf('Q');
const FIRST_L = firstTopicOf('L');

/** An xp event at noon `daysBack` days ago. */
const xpOn = (daysBack: number, amount = 12) => ({ type: 'xp', at: atLocalNoon(daysBack), payload: { amount, reason: 'answer' } });

test('home shows freezes, the week chart and the rank', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  // 14 days in a row earns two freezes; 14 x 12 xp = 168 xp.
  await seedLearner(page, { courseId: 'A', events: Array.from({ length: 14 }, (_, i) => xpOn(i + 1)) });
  await page.goto('/');
  const today = page.getByRole('region', { name: 'Today' });
  await expect(today.getByText('days in a row')).toBeVisible();
  await expect(today.getByText('14', { exact: true })).toBeVisible();
  await expect(today.getByText('2 freezes saved')).toBeVisible();
  await expect(today.getByText('Aspirant')).toBeVisible();
  await expect(today.getByText('332 XP to Foundation learner')).toBeVisible();
  await expect(today.getByRole('progressbar', { name: 'Progress to Foundation learner' })).toBeVisible();
  const table = today.getByRole('table', { name: 'XP in the last 7 days' });
  await expect(table.getByRole('row')).toHaveCount(8);
  await expect(table.getByRole('row').nth(6)).toContainText('12');
  await expect(table.getByRole('row').nth(7)).toContainText(new Date().toLocaleDateString('en-US', { weekday: 'short' }));
  await expect(today.getByText('This week: 72 XP')).toBeVisible();
  await expectNoHorizontalScroll(page);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('home offers to repair a streak that broke', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  // Five days in a row that ended nine days ago: more days missed than the freeze covers.
  await seedLearner(page, { courseId: 'A', events: [9, 8, 7, 6, 5].map((n) => xpOn(n)) });
  await page.goto('/');
  const today = page.getByRole('region', { name: 'Today' });
  await expect(today.getByText('No streak yet.')).toBeVisible();
  await expect(today.getByText('Answer 15 questions today to repair your 5-day streak (15 to go).')).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('the week chart in dark mode at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { courseId: 'A', events: Array.from({ length: 14 }, (_, i) => xpOn(i + 1)) });
  await page.goto('/');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const today = page.getByRole('region', { name: 'Today' });
  await expect(today.getByText('This week: 72 XP')).toBeVisible();
  await expect(today.getByRole('table', { name: 'XP in the last 7 days' }).getByRole('row').nth(7)).toContainText('Today');
  await expectNoHorizontalScroll(page);
  const results = await new AxeBuilder({ page }).include('main').analyze();
  expect(results.violations).toEqual([]);
});

/** A wrong attempt on a question of the depreciation topic, as stored by an earlier session. */
const wrong = (n: number) => ({
  type: 'attempt',
  at: Date.now() - n * 60_000,
  payload: {
    sessionId: 'seed-session',
    levelId: 'A09.L03',
    questionId: `hw:A09:0${n}`,
    templateId: 'hw',
    topicId: 'A09',
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    response: { kind: 'tf', value: true },
    result: { correct: false, score: 0, maxScore: 2 },
    hintsUsed: 0,
    ms: 1000,
  },
});

test('home shows the next step for mistakes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { courseId: 'A', events: [wrong(1), wrong(2), wrong(3), wrong(4)] });
  await page.goto('/');
  const next = page.getByRole('region', { name: 'Next step' });
  await expect(next).toContainText('4 mistakes waiting. Put them right while they are fresh.');
  await expect(next.getByRole('link')).toHaveCount(1);
  await next.getByRole('link', { name: 'Review mistakes' }).click();
  await expect(page).toHaveURL(/\/mistakes\/$/);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the next step card at 320 px in ${scheme} mode`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await seedLearner(page, { courseId: 'A', events: [wrong(1), wrong(2), wrong(3), wrong(4)] });
    await page.goto('/');
    await page.emulateMedia({ colorScheme: scheme });
    await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
    const next = page.getByRole('region', { name: 'Next step' });
    await expect(next).toContainText('4 mistakes waiting');
    await expectNoHorizontalScroll(page);
    const results = await new AxeBuilder({ page }).include('[aria-labelledby]').analyze();
    expect(results.violations).toEqual([]);
  });
}

/** An answer to a question of `topicId` in `courseId`, as stored by an earlier session. */
const answer = (courseId: 'A' | 'L' | 'Q', topicId: string, n: number, correct: boolean) => ({
  type: 'attempt',
  courseId,
  at: Date.now() - (10 - n) * 60_000,
  payload: {
    sessionId: `seed-${topicId}`,
    levelId: `${topicId}.L03`,
    questionId: `hw:${topicId}:0${n}`,
    templateId: 'hw',
    topicId,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    response: { kind: 'tf', value: true },
    result: { correct, score: correct ? 2 : 0, maxScore: 2 },
    hintsUsed: 0,
    ms: 1000,
  },
});

/** Answers in Accounting and Quantitative Aptitude, a level passed in Accounting and two open mistakes in Business Laws. */
const DASHBOARD = [
  answer('A', 'A06', 1, true),
  answer('Q', 'Q05', 2, true),
  answer('L', 'L02', 3, false),
  answer('L', 'L02', 4, false),
  { ...passed('A06.L03', 2), at: Date.now() - 60_000 },
];

type Watched = { __watch: { plays: number; sawSwitch: boolean } };

/**
 * From now on, counts the history entries pushed or replaced towards a level, and notes whether
 * "Switch your paper" is ever shown.
 */
async function watchNavigation(page: Page): Promise<void> {
  await page.evaluate(() => {
    const watch = { plays: 0, sawSwitch: false };
    (window as unknown as Watched).__watch = watch;
    for (const method of ['pushState', 'replaceState'] as const) {
      const original = history[method].bind(history);
      history[method] = (data, unused, url) => {
        if (String(url ?? '').includes('/play/')) watch.plays += 1;
        original(data, unused, url);
      };
    }
    new MutationObserver(() => {
      if (document.body.innerText.includes('Switch your paper')) watch.sawSwitch = true;
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
}

/**
 * Holds a write transaction on the app's database for `ms`, so a paper switch started meanwhile is
 * stored only afterwards: what the page does while a switch is still running shows.
 */
async function holdStore(page: Page, ms: number): Promise<void> {
  await page.evaluate(
    (hold) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('foundation-ladder');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const until = Date.now() + hold;
          const learners = open.result.transaction(['learners', 'events'], 'readwrite').objectStore('learners');
          const spin = () => {
            if (Date.now() < until) learners.count().onsuccess = spin;
          };
          spin();
          resolve();
        };
      }),
    ms,
  );
}

const switchesStored = async (page: Page) =>
  (await readStore<{ type: string }>(page, 'events')).filter((e) => e.type === 'course_switched').length;

const PAPERS = ['Paper 1 · Accounting', 'Paper 2 · Business Laws', 'Paper 3 · Quantitative Aptitude', 'Paper 4 · Business Economics'] as const;

test.describe('home as a wide dashboard', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'laptop', 'The wide dashboard is laid out from 1024 px.');
  });

  test('greets, sums up and shows every paper with what is waiting', async ({ page }) => {
    await seedLearner(page, { courseId: 'A', events: DASHBOARD });
    await page.goto('/');
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();

    await expect(main.getByRole('term')).toHaveText(['XP', 'Day streak', 'Questions', 'Accuracy', 'Avg mastery']);
    await expect(main.getByRole('definition').nth(2)).toHaveText('4');
    await expect(main.getByRole('definition').nth(3)).toHaveText('50%');

    const papers = main.getByRole('region', { name: 'Your papers' });
    await expect(papers.getByRole('article')).toHaveCount(4);
    for (const name of PAPERS) await expect(papers.getByRole('article', { name, exact: true })).toBeVisible();
    await expect(papers.getByRole('article', { name: PAPERS[1] })).toContainText('2 mistakes');
    await expect(papers.getByRole('article', { name: PAPERS[0] })).toContainText('Current paper');
    await expect(papers.getByRole('article', { name: PAPERS[2] })).not.toContainText('Current paper');
    // A paper with no topics written says so; which papers have topics comes from the outline (ruling R2).
    await expect(papers.getByRole('article', { name: PAPERS[3] })).toContainText(outlineTopicIds('E').length === 0 ? 'Topics coming soon' : 'topics started');

    await expect(main.getByRole('region', { name: 'Next step' })).toBeVisible();
    await expect(main.getByRole('region', { name: 'Today' })).toContainText('Daily mission');
    await expect(main.getByRole('region', { name: 'Quick actions' }).getByRole('link')).toHaveCount(6);
    await expect(main.getByRole('region', { name: 'This week' })).toBeVisible();
    const recent = main.getByRole('region', { name: 'Recent activity' });
    await expect(recent.getByRole('listitem').first()).toContainText('Rectification of errors · What kind of error is it?');
    await expect(main.getByRole('link', { name: 'Your progress' })).toHaveAttribute('href', '/progress/');
  });

  test('says when nothing is answered yet', async ({ page }) => {
    await seedLearner(page, { courseId: 'A' });
    await page.goto('/');
    const main = page.getByRole('main');
    await expect(main.getByRole('definition').nth(3)).toHaveText('—');
    await expect(main.getByRole('region', { name: 'Recent activity' })).toContainText(
      'Nothing yet. Your finished levels and practice sets will show here.',
    );
    await expect(main.getByRole('region', { name: 'Your papers' }).getByRole('article')).toHaveCount(4);
  });

  test('Continue on another paper makes it current and opens its next level', async ({ page }) => {
    await seedLearner(page, { courseId: 'A', events: DASHBOARD });
    await page.goto('/');
    const papers = page.getByRole('main').getByRole('region', { name: 'Your papers' });
    await papers.getByRole('article', { name: PAPERS[2] }).getByRole('link', { name: /^Continue/ }).click();
    await expect(page).toHaveURL(`/play/?level=${FIRST_Q.level.id}`);
    await page.goto('/');
    await expect(papers.getByRole('button', { name: /^Quantitative Aptitude/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(papers.getByRole('button', { name: /^Accounting/ })).toHaveAttribute('aria-pressed', 'false');
  });

  test('a double click on Continue switches once and opens the level once', async ({ page }) => {
    await seedLearner(page, { courseId: 'A', events: DASHBOARD });
    await page.goto('/');
    const papers = page.getByRole('main').getByRole('region', { name: 'Your papers' });
    await expect(papers.getByRole('article')).toHaveCount(4);
    await watchNavigation(page);
    await holdStore(page, 1500);
    await papers.getByRole('article', { name: PAPERS[2] }).getByRole('link', { name: /^Continue/ }).dblclick();
    await expect(page).toHaveURL(`/play/?level=${FIRST_Q.level.id}`);
    await expect(page.getByRole('heading', { level: 1, name: FIRST_Q.level.title })).toBeVisible();
    expect(await switchesStored(page)).toBe(1);
    expect(await page.evaluate(() => (window as unknown as Watched).__watch)).toEqual({ plays: 1, sawSwitch: false });
  });

  test('Continue on one paper and then quickly on another opens only the last', async ({ page }) => {
    await seedLearner(page, { courseId: 'A', events: DASHBOARD });
    await page.goto('/');
    const papers = page.getByRole('main').getByRole('region', { name: 'Your papers' });
    await expect(papers.getByRole('article')).toHaveCount(4);
    await watchNavigation(page);
    // Both clicks land before the first switch is stored.
    await holdStore(page, 1500);
    const continueOn = (name: string) => papers.getByRole('article', { name }).getByRole('link', { name: /^Continue/ });
    const quant = await continueOn(PAPERS[2]).elementHandle();
    const laws = await continueOn(PAPERS[1]).elementHandle();
    await page.evaluate(([q, l]) => {
      (q as HTMLElement).click();
      (l as HTMLElement).click();
    }, [quant, laws] as const);
    await expect(page).toHaveURL(`/play/?level=${FIRST_L.level.id}`);
    await expect(page.getByRole('heading', { level: 1, name: FIRST_L.level.title })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as Watched).__watch)).toEqual({ plays: 1, sawSwitch: false });
    expect((await readStore<{ courseId: string }>(page, 'learners')).map((l) => l.courseId)).toEqual(['L']);
  });

  test('counts down to the chosen exam sitting', async ({ page }) => {
    await seedLearner(page, { courseId: 'A' });
    await page.goto('/');
    const main = page.getByRole('main');
    const setDate = main.getByRole('link', { name: 'Set your exam date' });
    await expect(setDate).toHaveAttribute('href', '/settings/');
    await setDate.click();
    await expect(page).toHaveURL(/\/settings\/$/);
    const january = main.getByRole('group', { name: 'Exam sitting' }).getByRole('radio', { name: 'January 2027 (3–9 January)' });
    await january.check();
    await expect(january).toBeChecked();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click();
    await expect(main.getByText(/^\d+ days? to your exam$/)).toBeVisible();
  });

  test('at 1100 px the papers sit in two columns without horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await seedLearner(page, { courseId: 'A', events: DASHBOARD });
    await page.goto('/');
    const articles = page.getByRole('main').getByRole('region', { name: 'Your papers' }).getByRole('article');
    await expect(articles).toHaveCount(4);
    const lefts = await articles.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(2);
    expect(lefts[0]).toBe(lefts[2]);
    expect(lefts[1]).toBe(lefts[3]);
    await expectNoHorizontalScroll(page);
  });

  for (const { skin, theme } of COMBINATIONS) {
    test(`the dashboard passes axe (${skin} ${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await saveLook(page, skin, theme, { courseId: 'A', events: DASHBOARD });
      await page.goto('/');
      await expect(page.getByRole('main').getByRole('region', { name: 'Recent activity' }).getByRole('listitem').first()).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expectNoHorizontalScroll(page);
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      expect(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) }))).toEqual([]);
    });
  }
});

test('on a phone, home links to your progress', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedLearner(page, { courseId: 'A', events: DASHBOARD });
  await page.goto('/');
  const link = page.getByRole('main').getByRole('link', { name: 'Your progress' });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', '/progress/');
  await expectNoHorizontalScroll(page);
});

/** A Paper 3 full mock with 90 of 100 right (on track) and a Paper 4 one with 70 (close to the line), both yesterday. */
const READINESS = [...handedInFullMock('Q', 90), ...handedInFullMock('E', 70)];

test('home shows a readiness band for every paper, its status in words', async ({ page }) => {
  await seedLearner(page, { courseId: 'A', events: READINESS });
  await page.goto('/');
  const readiness = page.getByRole('main').getByRole('region', { name: 'Exam readiness' });
  await expect(readiness).toContainText('An indicator, not a prediction');
  const papers = readiness.getByRole('listitem');
  await expect(papers).toHaveCount(4);
  // No mastery yet: 0–8. A recent full mock moves the centre to 60% of its net share: 54 and 42.
  for (const [i, paper, words, band] of [
    [0, 'Paper 1', 'Below the pass line', 'Band 0–8 of 100'],
    [1, 'Paper 2', 'Below the pass line', 'Band 0–8 of 100'],
    [2, 'Paper 3', 'On track', 'Band 46–62 of 100'],
    [3, 'Paper 4', 'Close to the pass line', 'Band 34–50 of 100'],
  ] as const) {
    await expect(papers.nth(i)).toContainText(paper);
    await expect(papers.nth(i)).toContainText(words);
    await expect(papers.nth(i)).toContainText(band);
  }
  // Home leaves the coverage to the progress page.
  await expect(readiness).not.toContainText('Topics ready');
});

test.describe('readiness at 320 px passes axe', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'laptop', 'The width is set here; one project is enough.');
  });

  for (const { skin, theme } of COMBINATIONS) {
    test(`home and progress (${skin} ${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await saveLook(page, skin, theme, { courseId: 'A', events: READINESS });
      for (const path of ['/', '/progress/']) {
        await page.goto(path);
        const readiness = page.getByRole('main').getByRole('region', { name: 'Exam readiness' });
        await expect(readiness.getByRole('listitem').nth(2)).toContainText('On track');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expectNoHorizontalScroll(page);
        const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
        expect(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) }))).toEqual([]);
      }
    });
  }
});
