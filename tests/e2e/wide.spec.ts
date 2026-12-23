import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { COMBINATIONS, expectNoHorizontalScroll, greeting, passed, saveLook, seedLearner, type Fixture } from './helpers';

const LAPTOP = { width: 1280, height: 800 };

/** A wrong answer stored by an earlier session: one open mistake in the depreciation topic. */
const WRONG = {
  type: 'attempt',
  payload: {
    sessionId: 'seed-wrong',
    levelId: 'A09.L03',
    questionId: 'hw:A09:01',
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
};

/** The depreciation topic started (so cards are due) and one open mistake. */
const SEEDED: Fixture = { courseId: 'A', events: [passed('A09.L01'), passed('A09.L02'), WRONG] };

const PAPER = 'Paper 1 · Accounting';
const TOPIC = 'Depreciation and amortisation';
const LESSON = 'Lesson: sharing the cost of an asset';

/** Every screen, its h1 and the small line above the top bar's title (none on pages not tied to a paper). */
const SCREENS: { path: string; heading: string | RegExp; eyebrow: string | null }[] = [
  { path: '/', heading: greeting(), eyebrow: null },
  { path: '/course/A/', heading: 'Accounting', eyebrow: 'CA Foundation · Paper 1' },
  { path: '/topic/A09/', heading: TOPIC, eyebrow: PAPER },
  { path: '/topic/A09/sheet/', heading: `Quick sheet: ${TOPIC}`, eyebrow: PAPER },
  { path: '/play/?level=A09.L01', heading: LESSON, eyebrow: PAPER },
  { path: '/play/?level=A09.L03', heading: 'Spot the idea', eyebrow: PAPER },
  { path: '/practice/', heading: 'Practice', eyebrow: PAPER },
  { path: '/practice/topic/', heading: 'Topic practice', eyebrow: PAPER },
  { path: '/practice/marathon/', heading: 'Marathon', eyebrow: PAPER },
  { path: '/practice/mission/', heading: 'Daily mission', eyebrow: PAPER },
  { path: '/practice/play/?mode=topic&scope=A09', heading: `Topic practice: ${TOPIC}`, eyebrow: PAPER },
  { path: '/mistakes/', heading: 'Mistakes', eyebrow: PAPER },
  { path: '/cards/', heading: 'Cards', eyebrow: PAPER },
  { path: '/path/', heading: 'Your path to becoming a chartered accountant', eyebrow: null },
  { path: '/path/plan/', heading: 'What to study first, and how', eyebrow: null },
  { path: '/path/compare/', heading: 'One idea, three levels', eyebrow: null },
  { path: '/path/links/', heading: 'Official links for CA students', eyebrow: null },
  { path: '/progress/', heading: 'Your progress', eyebrow: null },
  { path: '/settings/', heading: 'Settings', eyebrow: null },
  { path: '/learners/', heading: 'Learners', eyebrow: null },
];

/** `text` as a regular expression that matches it literally. */
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const main = (page: Page) => page.getByRole('main');
const crumbs = (page: Page) => page.getByRole('navigation', { name: 'Breadcrumb' });

async function open(page: Page, path: string, heading: string | RegExp): Promise<void> {
  await page.goto(path);
  await expect(main(page).getByRole('heading', { level: 1, name: heading })).toBeVisible();
}

/** How many different left edges the elements have, i.e. how many columns they sit in. */
async function columns(items: Locator): Promise<number> {
  const xs = await items.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().x)));
  return new Set(xs).size;
}

/** The breadcrumb trail: every crumb but the last links to its page; the last is the page itself. */
async function expectTrail(page: Page, trail: { label: string; href?: string }[]): Promise<void> {
  const nav = crumbs(page);
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('listitem')).toHaveText(trail.map((c) => c.label));
  const links = trail.slice(0, -1);
  await expect(nav.getByRole('link')).toHaveText(links.map((c) => c.label));
  for (const c of links) await expect(nav.getByRole('link', { name: c.label, exact: true })).toHaveAttribute('href', c.href ?? '');
  const last = trail.at(-1)?.label ?? '';
  await expect(nav.locator('[aria-current="page"]')).toHaveText(last);
}

test.describe('at 1280 px', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(test.info().project.name !== 'laptop', 'Every width is set here; one project is enough.');
    await page.setViewportSize(LAPTOP);
  });

  test('lists use the width: catalogue, Practice hub and Settings sit in columns', async ({ page }) => {
    await seedLearner(page, SEEDED);
    await open(page, '/course/A/', 'Accounting');
    expect(await columns(main(page).locator('li.fl-card'))).toBeGreaterThanOrEqual(2);

    await open(page, '/practice/', 'Practice');
    expect(await columns(main(page).getByRole('region', { name: 'Ways to practise' }).getByRole('listitem'))).toBe(3);

    await open(page, '/settings/', 'Settings');
    expect(await columns(main(page).locator('section.fl-card'))).toBe(2);
  });

  test('reading screens keep a narrow column', async ({ page }) => {
    await seedLearner(page, SEEDED);
    for (const { path, heading } of [
      { path: '/play/?level=A09.L01', heading: LESSON },
      { path: '/play/?level=A09.L03', heading: 'Spot the idea' },
      { path: '/practice/play/?mode=topic&scope=A09', heading: `Topic practice: ${TOPIC}` },
      { path: '/topic/A09/sheet/', heading: `Quick sheet: ${TOPIC}` },
    ]) {
      await open(page, path, heading);
      const box = await main(page).getByRole('heading', { level: 1 }).boundingBox();
      expect(box?.width ?? 0, path).toBeGreaterThan(400);
      expect(box?.width ?? 0, path).toBeLessThanOrEqual(800);
    }
  });

  test('deep screens show breadcrumbs that link back up', async ({ page }) => {
    await seedLearner(page, SEEDED);
    await open(page, '/topic/A09/', TOPIC);
    await expectTrail(page, [{ label: 'Accounting', href: '/course/A/' }, { label: TOPIC }]);

    await open(page, '/play/?level=A09.L01', LESSON);
    await expectTrail(page, [{ label: 'Accounting', href: '/course/A/' }, { label: TOPIC, href: '/topic/A09/' }, { label: LESSON }]);

    await open(page, '/practice/marathon/', 'Marathon');
    await expectTrail(page, [{ label: 'Practice', href: '/practice/' }, { label: 'Marathon' }]);

    // A crumb goes to its page.
    await crumbs(page).getByRole('link', { name: 'Practice' }).click();
    await expect(page).toHaveURL(/\/practice\/$/);
    await expect(main(page).getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
  });

  test('the breadcrumbs take the place of the "Back to" links', async ({ page }) => {
    await seedLearner(page, SEEDED);
    for (const { path, heading } of [
      { path: '/topic/A09/', heading: TOPIC },
      { path: '/topic/A09/sheet/', heading: `Quick sheet: ${TOPIC}` },
      { path: '/play/?level=A09.L01', heading: LESSON },
      { path: '/play/?level=A09.L03', heading: 'Spot the idea' },
      { path: '/practice/topic/', heading: 'Topic practice' },
      { path: '/practice/marathon/', heading: 'Marathon' },
      { path: '/practice/mission/', heading: 'Daily mission' },
      { path: '/mistakes/', heading: 'Mistakes' },
    ]) {
      await open(page, path, heading);
      await expect(crumbs(page), path).toBeVisible();
      await expect(main(page).getByRole('link', { name: /^Back to / }), path).toHaveCount(0);
    }
    // Below 1024 px the link is back, and the trail is gone.
    await page.setViewportSize({ width: 1000, height: 800 });
    await expect(main(page).getByRole('link', { name: 'Back to practice' })).toBeVisible();
    await expect(crumbs(page)).toBeHidden();
  });

  test('the switch-paper and not-available states keep the trail and the reading column', async ({ page }) => {
    await seedLearner(page, SEEDED);
    const column = async () => (await crumbs(page).locator('..').boundingBox())?.width ?? 0;

    await page.goto('/play/?level=Q05.L03');
    await expect(main(page).getByText('This level is in Quantitative Aptitude. Switch your paper to play it.')).toBeVisible();
    await expectTrail(page, [
      { label: 'Quantitative Aptitude', href: '/course/Q/' },
      { label: 'Simple and compound interest', href: '/topic/Q05/' },
      { label: 'Spot the idea' },
    ]);
    expect(await column()).toBeLessThanOrEqual(760);

    await page.goto('/play/?level=nope');
    await expect(main(page).getByRole('heading', { name: 'This level is not available' })).toBeVisible();
    await expectTrail(page, [{ label: 'Home', href: '/' }, { label: 'Level not available' }]);
    expect(await column()).toBeLessThanOrEqual(760);

    await page.goto('/practice/play/?mode=topic&scope=Q05');
    await expect(main(page).getByText('This practice set is in Quantitative Aptitude. Switch your paper to play it.')).toBeVisible();
    await expectTrail(page, [{ label: 'Practice', href: '/practice/' }, { label: 'Topic practice: Simple and compound interest' }]);
    expect(await column()).toBeLessThanOrEqual(760);

    await page.goto('/practice/play/?mode=nope&scope=A09');
    await expect(main(page).getByRole('heading', { name: 'This practice is not available' })).toBeVisible();
    await expectTrail(page, [{ label: 'Practice', href: '/practice/' }, { label: 'Practice not available' }]);
    expect(await column()).toBeLessThanOrEqual(760);
  });

  test('breadcrumbs are not shown below 1024 px', async ({ page }) => {
    await seedLearner(page, SEEDED);
    await page.setViewportSize({ width: 1000, height: 800 });
    await open(page, '/topic/A09/', TOPIC);
    await expect(crumbs(page)).toBeHidden();
  });

  test('the top bar repeats each page’s heading, with the paper above it on pages tied to one', async ({ page }) => {
    await seedLearner(page, SEEDED);
    const bar = page.getByRole('banner');
    for (const { path, heading, eyebrow } of SCREENS) {
      if (path === '/') continue; // Home's top bar says "Home"; its heading greets the learner.
      await open(page, path, heading);
      const h1 = (await main(page).getByRole('heading', { level: 1 }).textContent())?.trim() ?? '';
      // The title is the bar's own line, not the learner menu's (hidden) Settings link.
      await expect(bar.locator('p').filter({ hasText: new RegExp(`^${escape(h1)}$`) }), path).toBeVisible();
      if (eyebrow) await expect(bar.getByText(eyebrow, { exact: true }), path).toBeVisible();
      else await expect(bar, path).not.toContainText('Paper');
    }
  });

  test('printing the quick sheet hides the sidebar, the top bar and the breadcrumbs', async ({ page }) => {
    await seedLearner(page, SEEDED);
    await open(page, '/topic/A09/sheet/', `Quick sheet: ${TOPIC}`);
    await expect(crumbs(page)).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    await expect(page.getByRole('banner')).toBeHidden();
    await expect(crumbs(page)).toBeHidden();
    await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('sidebar links are named by their place alone, with the counts as their description', async ({ page }) => {
    await seedLearner(page, SEEDED);
    await open(page, '/', greeting());
    const nav = page.getByRole('navigation', { name: 'Main' });
    const cards = nav.getByRole('link', { name: 'Cards', exact: true });
    await expect(cards).toBeVisible();
    await expect(cards).toHaveAccessibleDescription(/^\d+ due$/);
    const mistakes = nav.getByRole('link', { name: 'Mistakes', exact: true });
    await expect(mistakes).toBeVisible();
    await expect(mistakes).toHaveAccessibleDescription('1 open');
  });

  test('toasts sit near the bottom edge, with no bottom navigation to clear', async ({ page }) => {
    await seedLearner(page, SEEDED);
    await open(page, '/settings/', 'Settings');
    await main(page).getByLabel('Nickname').fill('Asha R');
    await main(page).getByRole('button', { name: 'Save', exact: true }).click();
    const toast = page.getByText('Nickname saved.');
    await expect(toast).toBeVisible();
    const box = await toast.boundingBox();
    expect(LAPTOP.height - ((box?.y ?? 0) + (box?.height ?? 0))).toBeLessThan(48);
  });
});

test('the top bar lines up with the content on a very wide screen', async ({ page }) => {
  test.skip(test.info().project.name !== 'laptop', 'The width is set here; one project is enough.');
  await page.setViewportSize({ width: 1600, height: 900 });
  await seedLearner(page, SEEDED);
  await open(page, '/practice/', 'Practice');
  const title = await page.getByRole('banner').getByText('Practice', { exact: true }).boundingBox();
  const heading = await main(page).getByRole('heading', { level: 1 }).boundingBox();
  expect(Math.abs((title?.x ?? 0) - (heading?.x ?? -100))).toBeLessThanOrEqual(1);
  const learner = await page.getByRole('banner').getByRole('button', { name: 'Learner: Asha' }).boundingBox();
  const content = await main(page).boundingBox();
  // The learner menu ends where the content column's padding starts (32 px inside its edge).
  expect(Math.abs((learner?.x ?? 0) + (learner?.width ?? 0) - ((content?.x ?? 0) + (content?.width ?? 0) - 32))).toBeLessThanOrEqual(1);
});

test('the sidebar and the top bar are mounted from 1024 px only, with one Main navigation shown through a resize', async ({ page }) => {
  test.skip(test.info().project.name !== 'laptop', 'The widths are set here; one project is enough.');
  await page.setViewportSize(LAPTOP);
  await seedLearner(page, SEEDED);
  await open(page, '/', greeting());
  const navs = page.locator('nav[aria-label="Main"]');
  const shown = navs.filter({ visible: true });
  await expect(shown).toHaveCount(1);
  await expect(shown.getByRole('link', { name: 'Smart practice' })).toBeVisible();
  await expect(page.getByRole('banner')).toBeVisible();

  await page.setViewportSize({ width: 1000, height: 800 });
  // Only the bottom navigation is left in the page.
  await expect(navs).toHaveCount(1);
  await expect(shown).toHaveCount(1);
  await expect(shown.getByRole('link', { name: 'Smart practice' })).toHaveCount(0);
  await expect(page.getByRole('banner', { includeHidden: true })).toHaveCount(0);

  await page.setViewportSize(LAPTOP);
  await expect(shown).toHaveCount(1);
  await expect(shown.getByRole('link', { name: 'Smart practice' })).toBeVisible();
  await expect(page.getByRole('banner')).toBeVisible();
});

test('the brand shows in full in the narrow sidebar', async ({ page }) => {
  test.skip(test.info().project.name !== 'laptop', 'The width is set here; one project is enough.');
  await page.setViewportSize({ width: 1024, height: 800 });
  await seedLearner(page, SEEDED);
  await open(page, '/', greeting());
  const brand = page.getByRole('navigation', { name: 'Main' }).getByText('CA Ladder', { exact: true });
  await expect(brand).toBeVisible();
  expect(await brand.evaluate((el) => el.scrollWidth <= el.clientWidth && getComputedStyle(el).textOverflow !== 'ellipsis')).toBe(true);
});

test('no horizontal scroll at 1024 and 1280 px on any screen', async ({ page }) => {
  test.skip(test.info().project.name !== 'laptop', 'Every width is set here; one project is enough.');
  test.setTimeout(120_000);
  await seedLearner(page, SEEDED);
  for (const width of [1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const { path, heading } of SCREENS) {
      await open(page, path, heading);
      await expectNoHorizontalScroll(page);
    }
  }
});

for (const { skin, theme } of COMBINATIONS) {
  test(`wide screens pass axe at 1280 px (${skin} ${theme})`, async ({ page }) => {
    test.skip(test.info().project.name !== 'laptop', 'The width is set here; one project is enough.');
    test.setTimeout(180_000);
    await page.setViewportSize(LAPTOP);
    await saveLook(page, skin, theme, SEEDED);
    for (const { path, heading } of SCREENS) {
      await open(page, path, heading);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      expect(
        results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) })),
        path,
      ).toEqual([]);
    }
  });
}
