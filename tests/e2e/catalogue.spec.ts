import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalScroll, firstTopicOf, openSession, outlineTopicIds, passed, readStore, seedLearner } from './helpers';

const storedCourses = async (page: Page) => (await readStore<{ courseId: string }>(page, 'learners')).map((l) => l.courseId);
const switchesStored = async (page: Page) =>
  (await readStore<{ type: string }>(page, 'events')).filter((e) => e.type === 'course_switched').length;

test('switch paper from home', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, {
    courseId: 'A',
    events: [passed('A09.L01'), openSession('A09.L03', ['q1', 'q2', 'q3'])],
  });
  await page.goto('/');

  const papers = page.getByRole('region', { name: 'Your papers' });
  const accounting = papers.getByRole('button', { name: /^Accounting/ });
  const quant = papers.getByRole('button', { name: /^Quantitative Aptitude/ });
  await expect(papers.getByRole('button')).toHaveCount(4);
  await expect(accounting).toHaveAttribute('aria-pressed', 'true');
  await expect(accounting).toContainText('1 of 24 topics started');
  await expect(quant).toHaveAttribute('aria-pressed', 'false');
  await expect(quant).toContainText('0 of 26 topics started');
  await expect(quant).toContainText('0% mastery');
  await expect(page.getByText('Pick up where you left off')).toBeVisible();
  await expectNoHorizontalScroll(page);

  // One tap switches paper and stays on Home.
  await quant.click();
  await expect(quant).toHaveAttribute('aria-pressed', 'true');
  await expect(accounting).toHaveAttribute('aria-pressed', 'false');
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
  await expect(page.getByRole('region', { name: 'Next step' })).toContainText(firstTopicOf('Q').title);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Learn' }).click();
  await expect(page).toHaveURL(/\/course\/Q\/$/);

  // Back on Accounting, the unfinished run is still there to resume.
  await page.goto('/');
  await papers.getByRole('button', { name: /^Accounting/ }).click();
  await expect(papers.getByRole('button', { name: /^Accounting/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Pick up where you left off')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Resume' })).toHaveAttribute('href', '/play/?level=A09.L03');

  // A quick double tap (to Quantitative Aptitude and straight back) ends on Accounting.
  await quant.click();
  await papers.getByRole('button', { name: /^Accounting/ }).click();
  await expect(papers.getByRole('button', { name: /^Accounting/ })).toHaveAttribute('aria-pressed', 'true');
  // The tiles update at once; wait until both queued switches are stored before reloading.
  await expect.poll(() => switchesStored(page)).toBe(4);
  expect(await storedCourses(page)).toEqual(['A']);
  await page.reload();
  await expect(papers.getByRole('button', { name: /^Accounting/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', { name: 'Resume' })).toHaveAttribute('href', '/play/?level=A09.L03');
});

test("another paper's topic shows that paper's progress", async ({ page }) => {
  // Q05's lesson was passed on Quantitative Aptitude; the learner is now on Accounting.
  await seedLearner(page, { courseId: 'A', events: [{ ...passed('Q05.L01', 1), courseId: 'Q' }] });

  await page.goto('/course/Q/');
  const unit = page.getByRole('region', { name: 'Mathematics of Finance' });
  await expect(unit.getByText('1 of 10 levels passed')).toBeVisible();

  await page.goto('/topic/Q05/');
  const rungs = page.getByRole('list', { name: 'Levels in Simple and compound interest' }).getByRole('listitem');
  await expect(rungs.nth(0)).toContainText('Passed');
  await expect(rungs.nth(0)).toContainText('1 of 1 star');
});

test('catalogue search finds depreciation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { events: [passed('A09.L01')] });
  await page.goto('/course/A/');
  await expect(page.getByRole('heading', { level: 1, name: 'Accounting' })).toBeVisible();
  await expect(page.getByText('Showing 24 of 24 topics')).toBeVisible();

  // The / key focuses the search box.
  const search = page.getByRole('searchbox', { name: 'Search topics' });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await page.keyboard.type('depreciation');
  await expect(search).toHaveValue('depreciation');

  await expect(page.getByText('Showing 1 of 24 topics')).toBeVisible();
  const unit = page.getByRole('region', { name: 'Depreciation and Amortisation' });
  await expect(unit.getByRole('link', { name: 'Depreciation and amortisation' })).toHaveAttribute('href', '/topic/A09/');
  await expect(unit.getByText('1 of 11 levels passed')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Theoretical Framework' })).toHaveCount(0);

  // A09 is started, so "Not started" hides it.
  const filters = page.getByRole('group', { name: 'Show topics' });
  await filters.getByRole('button', { name: 'Not started' }).click();
  await expect(filters.getByRole('button', { name: 'Not started' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'No topics match' })).toBeVisible();
  await page.getByRole('button', { name: 'Show all topics' }).click();
  await expect(search).toHaveValue('');
  await expect(page.getByText('Showing 24 of 24 topics')).toBeVisible();

  await filters.getByRole('button', { name: 'In progress' }).click();
  await expect(page.getByText('Showing 1 of 24 topics')).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('coming-soon topics are not links', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page);
  await page.goto('/course/A/');

  // Theoretical Framework holds A01 and A02; counts follow whichever of them have a pack.
  const frameworkPacks = outlineTopicIds('A').filter((id) => id === 'A01' || id === 'A02').length;
  const framework = page.getByRole('region', { name: 'Theoretical Framework' });
  await expect(framework.getByRole('listitem')).toHaveCount(2);
  await expect(framework.getByText('Coming soon')).toHaveCount(2 - frameworkPacks);
  await expect(framework.getByRole('link')).toHaveCount(frameworkPacks);
  await expect(framework.getByText('12–16 marks, shared by 2 topics')).toHaveCount(2);

  // Only topics with a pack link to a ladder.
  const main = page.locator('main');
  await expect(main.locator('li.fl-card a[href^="/topic/"]')).toHaveCount(outlineTopicIds('A').length);

  await page.goto('/course/L/');
  await expect(page.getByRole('heading', { level: 1, name: 'Business Laws' })).toBeVisible();
  await expect(page.getByText('Coming soon')).toHaveCount(20 - outlineTopicIds('L').length);
  await expect(main.locator('li.fl-card a[href^="/topic/"]')).toHaveCount(outlineTopicIds('L').length);
  await expectNoHorizontalScroll(page);
});
