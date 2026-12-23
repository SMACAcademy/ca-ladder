import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { atLocalNoon, COMBINATIONS, expectNoHorizontalScroll, greeting, saveLook, seedLearner } from './helpers';

/** An xp event at noon `daysBack` days ago. */
const xpOn = (daysBack: number, amount = 12) => ({ type: 'xp', at: atLocalNoon(daysBack), payload: { amount, reason: 'answer' } });
/** 14 days in a row ending yesterday: 168 XP, two freezes saved, and nothing earned today. */
const FORTNIGHT = Array.from({ length: 14 }, (_, i) => xpOn(i + 1));

const LAPTOP = { width: 1280, height: 800 };

const mainNav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

async function openHome(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
}

test.describe('at 1280 px', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(LAPTOP);
  });

  test('the sidebar lists every place in its groups, with the exam and the rank', async ({ page }) => {
    await seedLearner(page, { courseId: 'A', events: FORTNIGHT });
    await openHome(page);
    const nav = mainNav(page);
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole('link')).toHaveText([
      // The brand, leading to the landing page.
      /^CA Ladder/,
      /^Home$/,
      /^Learn$/,
      /^Cards/,
      /^Practice$/,
      /^Mock papers$/,
      /^Smart practice$/,
      /^Marathon$/,
      /^Daily mission$/,
      /^Daily challenge$/,
      /^Calculator practice$/,
      /^Mistakes/,
      /^CA path$/,
      /^Study plan$/,
      /^One idea, three levels$/,
      /^Official links$/,
      /^Progress$/,
      /^Settings$/,
    ]);
    for (const group of ['Study', 'Practise', 'The course', 'You']) await expect(nav.getByText(group, { exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Learn' })).toHaveAttribute('href', '/course/A/');
    await expect(nav.getByRole('link', { name: 'Smart practice' })).toHaveAttribute('href', '/practice/play/?mode=smart&scope=A');
    await expect(nav.getByRole('link', { name: 'Daily challenge' })).toHaveAttribute('href', '/practice/play/?mode=challenge&scope=A');
    await expect(nav.getByRole('link', { name: 'Progress' })).toHaveAttribute('href', '/progress/');
    await expect(nav.getByRole('link', { name: 'Calculator practice' })).toHaveAttribute('href', '/numpad/');
    await expect(nav.getByRole('link', { name: 'Mock papers' })).toHaveAttribute('href', '/mock/');

    // The exam switcher: the three exams, the current one ticked.
    const exam = nav.getByRole('button', { name: 'Exam: CA Foundation' });
    await expect(exam).toHaveAttribute('aria-expanded', 'false');
    await exam.click();
    await expect(exam).toHaveAttribute('aria-expanded', 'true');
    await expect(nav.getByRole('button', { name: /^CA Foundation/ })).toHaveAttribute('aria-current', 'true');
    for (const title of ['CA Intermediate', 'CA Final']) {
      await expect(nav.getByRole('button', { name: new RegExp(`^${title}`) })).not.toHaveAttribute('aria-current');
    }
    await page.keyboard.press('Escape');
    await expect(nav.getByRole('button', { name: /^CA Final/ })).toBeHidden();
    await expect(exam).toBeFocused();

    // The rank card.
    await expect(nav.getByText('Aspirant', { exact: true })).toBeVisible();
    await expect(nav.getByText('332 XP to Foundation learner')).toBeVisible();
  });

  test('the sidebar counts open mistakes across papers and shows the top rank', async ({ page }) => {
    // A wrong answer stored by an earlier session, in Accounting and in Business Laws.
    const wrong = (courseId: 'A' | 'L', topicId: string) => ({
      type: 'attempt',
      courseId,
      payload: {
        sessionId: `seed-${courseId}`,
        levelId: `${topicId}.L01`,
        questionId: `hw:${topicId}:01`,
        templateId: 'hw',
        topicId,
        conceptId: 'c1',
        kind: 'tf',
        difficulty: 'easy',
        response: { kind: 'tf', value: true },
        result: { correct: false, score: 0, maxScore: 2 },
        hintsUsed: 0,
        ms: 1000,
      },
    });
    await seedLearner(page, { courseId: 'A', events: [xpOn(0, 12_000), wrong('A', 'A09'), wrong('L', 'L02')] });
    await openHome(page);
    const nav = mainNav(page);
    await expect(nav.getByText('Topper', { exact: true })).toBeVisible();
    await expect(nav.getByText('Top rank')).toBeVisible();
    // Named by its place alone; the count is its description.
    await expect(nav.getByRole('link', { name: 'Mistakes', exact: true })).toHaveAccessibleDescription('2 open');
  });

  test('the top bar shows the title, the figures, the theme toggle and the learner menu', async ({ page }) => {
    await seedLearner(page, { courseId: 'A', events: FORTNIGHT, settings: { theme: 'light' } });
    await openHome(page);
    const bar = page.getByRole('banner');
    await expect(bar).toBeVisible();
    await expect(bar.getByText('Home', { exact: true })).toBeVisible();
    const pills = bar.locator('.fl-stat-pill');
    await expect(pills.filter({ hasText: 'XP' })).toContainText('168');
    const streak = pills.filter({ hasText: 'days' });
    await expect(streak).toContainText('14');
    // Nothing earned yet today: the streak is cold.
    await expect(streak).toHaveClass(/is-cold/);
    await expect(pills.filter({ hasText: 'freezes saved' })).toContainText('2');

    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');
    const toggle = bar.getByRole('button', { name: 'Dark theme' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    // Saved like the Settings choice, mirror included, so it holds after a reload.
    await expect.poll(() => page.evaluate(() => localStorage.getItem('fl-theme'))).toBe('dark');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');

    const learner = page.getByRole('banner').getByRole('button', { name: 'Learner: Asha' });
    await learner.click();
    await expect(learner).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('banner').getByRole('link', { name: 'Switch learner' })).toHaveAttribute('href', '/learners/');
    await page.getByRole('banner').getByRole('link', { name: 'Settings' }).click();
    await expect(page).toHaveURL(/\/settings\/$/);
    await expect(page.getByRole('banner').getByRole('link', { name: 'Switch learner' })).toBeHidden();
  });

  test('a streak with XP today is not cold, and with no freezes left there is no freeze pill', async ({ page }) => {
    await seedLearner(page, { courseId: 'A', events: [xpOn(0)] });
    await openHome(page);
    const pills = page.getByRole('banner').locator('.fl-stat-pill');
    await expect(pills.filter({ hasText: 'day' })).not.toHaveClass(/is-cold/);
    // A first streak starts with one freeze in hand.
    await expect(pills.filter({ hasText: 'freeze saved' })).toContainText('1');

    // A day missed after a 3-day run spends that freeze.
    await seedLearner(page, { courseId: 'A', events: [xpOn(5), xpOn(4), xpOn(3), xpOn(1), xpOn(0)] });
    await openHome(page);
    await expect(pills.filter({ hasText: 'days' })).toContainText('5');
    await expect(pills).toHaveCount(2);
  });

  test('Tab goes from the skip link to the sidebar before the page', async ({ page }) => {
    await seedLearner(page);
    await openHome(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    let reached: string | null = null;
    for (let i = 0; i < 10 && reached === null; i += 1) {
      await page.keyboard.press('Tab');
      reached = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return null;
        if (document.getElementById('main')?.contains(el)) return 'main';
        return el.closest('nav[aria-label="Main"]') && el.textContent === 'Home' ? 'home' : null;
      });
    }
    expect(reached).toBe('home');
  });

  test('on a practice mode, the mode is the page and Practice is its section', async ({ page }) => {
    await seedLearner(page);
    await page.goto('/practice/marathon/');
    await expect(page.getByRole('heading', { level: 1, name: 'Marathon' })).toBeVisible();
    const nav = mainNav(page);
    await expect(nav.getByRole('link', { name: 'Marathon' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Practice', exact: true })).toHaveAttribute('aria-current', 'true');
    await expect(nav.getByRole('link', { name: 'Daily mission' })).not.toHaveAttribute('aria-current', /./);
    await expect(nav.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current', /./);
    // The top bar names the page itself.
    await expect(page.getByRole('banner').getByText('Marathon', { exact: true })).toBeVisible();
  });
});

test('exactly one Main navigation is shown at any width, and resizing keeps the page', async ({ page }) => {
  await seedLearner(page);
  await page.setViewportSize({ width: 390, height: 800 });
  await openHome(page);
  await expect(mainNav(page)).toHaveCount(1);
  await expect(page.getByRole('banner')).toBeHidden();

  await page.setViewportSize(LAPTOP);
  await expect(mainNav(page)).toHaveCount(1);
  await expect(mainNav(page).getByRole('link', { name: 'Daily mission' })).toBeVisible();
  const url = page.url();

  await page.setViewportSize({ width: 800, height: 800 });
  await expect(mainNav(page)).toHaveCount(1);
  await expect(mainNav(page).getByRole('link', { name: 'Daily mission' })).toHaveCount(0);
  expect(page.url()).toBe(url);
});

test('no horizontal scroll at 1024, 1100 and 1280 px', async ({ page }) => {
  await seedLearner(page, { courseId: 'A', events: FORTNIGHT });
  for (const width of [1024, 1100, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/practice/marathon/']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoHorizontalScroll(page);
    }
  }
});

for (const { skin, theme } of COMBINATIONS) {
  test(`the sidebar and top bar pass axe at 1280 px (${skin} ${theme})`, async ({ page }) => {
    await page.setViewportSize(LAPTOP);
    await saveLook(page, skin, theme, { courseId: 'A', events: FORTNIGHT });
    await openHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-skin', skin);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const check = async (state: string) => {
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      expect(
        results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) })),
        state,
      ).toEqual([]);
    };
    await check('closed');
    // With each popover open, so its items are checked too.
    await mainNav(page).getByRole('button', { name: 'Exam: CA Foundation' }).click();
    await expect(mainNav(page).getByRole('button', { name: /^CA Final/ })).toBeVisible();
    await check('exam list open');
    await page.getByRole('banner').getByRole('button', { name: 'Learner: Asha' }).click();
    await expect(page.getByRole('banner').getByRole('link', { name: 'Switch learner' })).toBeVisible();
    await check('learner menu open');
  });
}
