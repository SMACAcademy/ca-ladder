import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { atLocalNoon, COMBINATIONS, expectNoHorizontalScroll, handedInFullMock, isStatic, outlineTopicIds, passed, readStore, saveLook, seedLearner } from './helpers';

const DAY = 86_400_000;
const HOUR = 3_600_000;

/** An xp event at noon `daysBack` days ago. */
const xpOn = (daysBack: number, amount: number) => ({ type: 'xp', at: atLocalNoon(daysBack), payload: { amount, reason: 'answer' } });

/** An answer on a concept of the depreciation topic, in a ladder level or a practice set. */
const answer = (conceptId: string, n: number, correct: boolean, at: number, levelId = 'A09.L03', sessionId = 'seed-session') => ({
  type: 'attempt',
  at,
  payload: {
    sessionId,
    levelId,
    questionId: `hw:A09:${conceptId}-${n}`,
    templateId: 'hw',
    topicId: 'A09',
    conceptId,
    kind: 'tf',
    difficulty: 'easy',
    response: { kind: 'tf', value: true },
    result: { correct, score: correct ? 2 : 0, maxScore: 2 },
    hintsUsed: 0,
    ms: 1000,
  },
});

/** Three wrong answers on each of six concepts (all weak), long ago enough to be before the runs below. */
const WEAK = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].flatMap((c, i) => [1, 2, 3].map((n) => answer(c, n, false, Date.now() - 5 * HOUR - (i * 3 + n) * 60_000)));

/**
 * 20 answers (1 right), two ladder levels passed and a practice set (newest), and XP on four of the
 * last five days: the day three days back is missed and covered by the starting freeze.
 */
const SEEDED = [
  ...WEAK,
  { ...passed('A06.L03', 2), at: Date.now() - 3 * HOUR },
  { ...passed('A09.L03', 3), at: Date.now() - 2 * HOUR },
  answer('c7', 1, true, Date.now() - 31 * 60_000, 'practice:topic:A09', 'seed-practice'),
  answer('c7', 2, false, Date.now() - 30 * 60_000, 'practice:topic:A09', 'seed-practice'),
  xpOn(4, 12),
  xpOn(2, 12),
  xpOn(1, 12),
  xpOn(0, 40),
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Mon 19 Oct" for the local day `daysBack` days ago (the browser runs in this machine's timezone). */
function dayName(daysBack: number): string {
  const d = new Date(Date.now() - daysBack * DAY);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

const PAPERS = ['Paper 1 · Accounting', 'Paper 2 · Business Laws', 'Paper 3 · Quantitative Aptitude', 'Paper 4 · Business Economics'] as const;

async function openProgress(page: Page): Promise<void> {
  await page.goto('/progress/');
  await expect(page.getByRole('heading', { level: 1, name: 'Your progress' })).toBeVisible();
}

test('progress shows totals, every paper, units, weakest ideas, the calendar and activity', async ({ page }) => {
  await seedLearner(page, { courseId: 'A', events: SEEDED });
  await openProgress(page);
  const main = page.getByRole('main');

  const totals = main.getByRole('region', { name: 'Totals' });
  await expect(totals.getByRole('term')).toHaveText(['XP', 'Questions', 'Accuracy', 'Mistakes put right', 'Cards known']);
  await expect(totals.getByRole('definition')).toHaveText(['76', '20', '5%', '0', '0']);

  const papers = main.getByRole('region', { name: 'Your papers' });
  await expect(papers.getByRole('article')).toHaveCount(4);
  for (const name of PAPERS) await expect(papers.getByRole('article', { name, exact: true })).toBeVisible();
  await expect(papers.getByRole('article', { name: PAPERS[0] })).toContainText('2 of 24 topics started');
  await expect(papers.getByRole('article', { name: PAPERS[0] })).toContainText(/2 of \d+ levels passed/);
  await expect(papers.getByRole('article', { name: PAPERS[0] })).toContainText('5% accuracy');
  await expect(papers.getByRole('article', { name: PAPERS[1] })).toContainText('No answers yet');

  const weakest = main.getByRole('region', { name: 'Weakest ideas' });
  const practise = weakest.getByRole('link', { name: /^Practise/ });
  await expect(practise).toHaveCount(5);
  await expect(weakest.getByRole('listitem').first()).toContainText('What depreciation is and the factors behind it');
  await expect(practise.first()).toHaveAttribute('href', '/practice/play/?mode=concept&scope=A09%3Ac1');

  const calendar = main.getByRole('table', { name: 'XP on each day of the last 12 weeks' });
  await expect(calendar.locator('tbody tr')).toHaveCount(12);
  await expect(calendar.locator('tbody tr').last().getByRole('cell', { name: new RegExp(`^Today, ${dayName(0)}: 40 XP$`) })).toBeVisible();
  await expect(calendar.getByRole('cell', { name: `${dayName(2)}: 12 XP`, exact: true })).toBeVisible();
  await expect(calendar.getByRole('cell', { name: `${dayName(3)}: 0 XP, streak frozen`, exact: true })).toBeVisible();

  const activity = main.getByRole('region', { name: 'Recent activity' }).getByRole('listitem');
  await expect(activity).toHaveCount(3);
  await expect(activity.nth(0)).toContainText('Topic practice · Depreciation and amortisation');
  await expect(activity.nth(0)).toContainText('1 of 2');
  await expect(activity.nth(1)).toContainText('Depreciation and amortisation · Spot the idea');
  await expect(activity.nth(2)).toContainText('Rectification of errors · What kind of error is it?');
});

test('the paper select changes the units shown, not the learner’s paper', async ({ page }) => {
  await seedLearner(page, { courseId: 'A', events: SEEDED });
  await openProgress(page);
  const units = page.getByRole('main').getByRole('region', { name: 'By unit' });
  const select = units.getByRole('combobox', { name: 'Paper' });
  await expect(select).toHaveValue('A');
  await expect(units.getByRole('listitem').first()).toContainText('Theoretical Framework');
  await expect(units.getByRole('progressbar', { name: 'Depreciation and Amortisation: 0% mastery' })).toBeVisible();
  await select.selectOption({ label: 'Quantitative Aptitude' });
  await expect(units.getByRole('listitem').first()).toContainText('Ratio, Proportion, Indices and Logarithms');
  await expect(units.getByRole('listitem').first()).toContainText('0 of 2 topics started');
  await select.selectOption({ label: 'Business Economics' });
  // Until its first topic is written, the paper says its topics are coming.
  if (outlineTopicIds('E').length === 0) await expect(units).toContainText('Topics for this paper are coming soon.');
  else await expect(units.getByRole('listitem').first()).toContainText(/0 of \d+ topics? started/);
  expect((await readStore<{ courseId: string }>(page, 'learners')).map((l) => l.courseId)).toEqual(['A']);
});

test('progress with nothing done says so', async ({ page }) => {
  await seedLearner(page, { courseId: 'A' });
  await openProgress(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('region', { name: 'Totals' })).toContainText('No answers yet');
  await expect(main.getByRole('region', { name: 'Totals' }).getByRole('definition').nth(2)).toHaveText('—');
  await expect(main.getByRole('region', { name: 'Weakest ideas' })).toContainText('No answers yet');
  await expect(main.getByRole('region', { name: 'Recent activity' })).toContainText(
    'Nothing yet. Your finished levels and practice sets will show here.',
  );
  await expect(main.getByRole('table', { name: 'XP on each day of the last 12 weeks' }).locator('tbody tr')).toHaveCount(12);
});

test('settings links to your progress', async ({ page }) => {
  await seedLearner(page, { courseId: 'A' });
  await page.goto('/settings/');
  const link = page.getByRole('main').getByRole('link', { name: 'Your progress' });
  await expect(link).toHaveAttribute('href', '/progress/');
  await link.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your progress' })).toBeVisible();
});

for (const width of [390, 1280]) {
  test(`progress has no horizontal scroll at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await seedLearner(page, { courseId: 'A', events: SEEDED });
    await openProgress(page);
    await expect(page.getByRole('main').getByRole('region', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(3);
    await expectNoHorizontalScroll(page);
  });
}

test('a day of 1,250 XP fits its cell at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await seedLearner(page, { courseId: 'A', events: [xpOn(1, 1250), xpOn(0, 40)] });
  await openProgress(page);
  const calendar = page.getByRole('main').getByRole('table', { name: 'XP on each day of the last 12 weeks' });
  await expect(calendar.getByRole('cell', { name: `${dayName(1)}: 1250 XP`, exact: true })).toBeAttached();
  await expectNoHorizontalScroll(page);
  const overflowing = await calendar.locator('td > span[aria-hidden]').evaluateAll((els) =>
    els.filter((el) => el.scrollWidth > el.clientWidth || el.getBoundingClientRect().right > (el.parentElement?.getBoundingClientRect().right ?? 0) + 0.5).length,
  );
  expect(overflowing).toBe(0);
});

test('the activity list shows 20 runs, then 20 more on Show more', async ({ page }) => {
  const runs = Array.from({ length: 25 }, (_, i) => ({ ...passed('A09.L03'), at: Date.now() - (i + 1) * 60_000 }));
  await seedLearner(page, { courseId: 'A', events: runs });
  await openProgress(page);
  const activity = page.getByRole('main').getByRole('region', { name: 'Recent activity' });
  await expect(activity.getByRole('listitem')).toHaveCount(20);
  await activity.getByRole('button', { name: 'Show more' }).click();
  await expect(activity.getByRole('listitem')).toHaveCount(25);
  await expect(activity.getByRole('listitem').nth(20)).toBeFocused();
  await expect(activity.getByRole('button', { name: 'Show more' })).toHaveCount(0);
});

test.describe('progress passes axe', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'laptop', 'Both widths are set here; one project is enough.');
  });

  for (const width of [1280, 320]) {
    for (const { skin, theme } of COMBINATIONS) {
      test(`at ${width} px (${skin} ${theme})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await saveLook(page, skin, theme, { courseId: 'A', events: SEEDED });
        await openProgress(page);
        await expect(page.getByRole('main').getByRole('region', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(3);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expectNoHorizontalScroll(page);
        const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
        expect(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) }))).toEqual([]);
      });
    }
  }
});

/** The contrast ratio of an element's text on its own background (both opaque), from their computed colours. */
async function textContrast(page: Page, selector: string): Promise<number> {
  return page.locator(selector).first().evaluate((el) => {
    const channels = (css: string): number[] => {
      const srgb = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/.exec(css);
      if (srgb) return srgb.slice(1, 4).map(Number);
      const rgb = /^rgba?\((\d+(?:\.\d+)?),? (\d+(?:\.\d+)?),? (\d+(?:\.\d+)?)/.exec(css);
      if (rgb) return rgb.slice(1, 4).map((c) => Number(c) / 255);
      throw new Error(`Unread colour: ${css}`);
    };
    const luminance = (css: string) => {
      const [r = 0, g = 0, b = 0] = channels(css).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(el);
    const [a, b] = [luminance(style.color), luminance(style.backgroundColor)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
}

test.describe('the calendar’s middle shade passes axe at 1280 px', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'laptop', 'The width is set here; one project is enough.');
  });

  for (const { skin, theme } of COMBINATIONS) {
    test(`${skin} ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      // 25 XP yesterday on a 50 XP goal: half the goal, the middle shade.
      await saveLook(page, skin, theme, { courseId: 'A', dailyGoalXp: 50, events: [xpOn(1, 25)] });
      await openProgress(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const calendar = page.getByRole('main').getByRole('table', { name: 'XP on each day of the last 12 weeks' });
      const cell = calendar.locator('span.fl-heat-2');
      await expect(cell).toHaveCount(1);
      await expect(cell).toHaveText('25');
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      expect(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) }))).toEqual([]);
      // The figure is hidden from assistive technology (the cell's text says it), so axe may pass over it: check it too.
      expect(await textContrast(page, 'main table span.fl-heat-2')).toBeGreaterThanOrEqual(4.5);
    });
  }
});

test('progress opens offline once the shell is installed', async ({ page, context }) => {
  test.skip(!isStatic, 'The service worker is not registered by `next dev`; run with BASE=static.');
  await seedLearner(page, { courseId: 'A', events: SEEDED });
  await page.goto('/?__sw=1');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.goto('/progress/');
  await expect(page.getByRole('heading', { level: 1, name: 'Your progress' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('region', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(3);
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  await context.setOffline(false);
});

test('progress shows every paper’s readiness band with its coverage and the aggregate rule', async ({ page }) => {
  await seedLearner(page, { courseId: 'A', events: [...handedInFullMock('Q', 90), ...handedInFullMock('E', 70)] });
  await openProgress(page);
  const readiness = page.getByRole('main').getByRole('region', { name: 'Exam readiness' });
  await expect(readiness).toContainText('An indicator, not a prediction');
  const papers = readiness.getByRole('listitem');
  await expect(papers).toHaveCount(4);
  for (const [i, words, band] of [
    [0, 'Below the pass line', 'Band 0–8 of 100'],
    [1, 'Below the pass line', 'Band 0–8 of 100'],
    [2, 'On track', 'Band 46–62 of 100'],
    [3, 'Close to the pass line', 'Band 34–50 of 100'],
  ] as const) {
    await expect(papers.nth(i)).toContainText(words);
    await expect(papers.nth(i)).toContainText(band);
    // The share of the paper's marks whose topics are written (from the outline, ruling R2).
    await expect(papers.nth(i)).toContainText(/Topics ready: \d+% of the paper’s marks/);
  }
  await expect(papers.nth(0)).not.toContainText('Takes in your mock paper');
  await expect(papers.nth(2)).toContainText('Takes in your mock paper of');
  await expect(papers.nth(3)).toContainText('Takes in your mock paper of');
  await expect(readiness).toContainText('50% of all the marks together, in one sitting');
});
