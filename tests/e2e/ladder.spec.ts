import { expect, test, type Page } from '@playwright/test';
import { createLearner, outlineTopicIds, passed, seedLearner, topicSummary } from './helpers';

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test('course page lists A09 under its unit', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await createLearner(page);

  // The bottom navigation's Learn link resolves to the learner's course.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Learn' }).click();
  await expect(page).toHaveURL(/\/course\/A\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Accounting' })).toBeVisible();

  const unit = page.getByRole('region', { name: 'Depreciation and Amortisation' });
  const topic = unit.getByRole('link', { name: 'Depreciation and amortisation' });
  await expect(topic).toHaveAttribute('href', '/topic/A09/');
  await expect(unit.getByText('0 of 11 levels passed')).toBeVisible();
  await expect(unit.getByText('4–10 marks')).toBeVisible();
  await expect(unit.getByRole('progressbar', { name: 'Mastery' })).toHaveAttribute('aria-valuetext', '0 percent, Not started');
  await expectNoHorizontalScroll(page);

  await topic.click();
  await expect(page).toHaveURL(/\/topic\/A09\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible();
});

test('a paper with no topics written yet shows the being-written message and its syllabus', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await createLearner(page);

  // The message shows only while a paper has no topic pack yet.
  const beingWritten = 'Topics for this paper are being written. The full list is below.';
  await page.goto('/course/L/');
  await expect(page.getByRole('heading', { level: 1, name: 'Business Laws' })).toBeVisible();
  await expect(page.getByText(beingWritten)).toHaveCount(outlineTopicIds('L').length === 0 ? 1 : 0);
  await expect(page.getByText('Showing 20 of 20 topics')).toBeVisible();
  await expectNoHorizontalScroll(page);

  await page.goto('/course/E/');
  await expect(page.getByRole('heading', { level: 1, name: 'Business Economics' })).toBeVisible();
  await expect(page.getByText(beingWritten)).toHaveCount(outlineTopicIds('E').length === 0 ? 1 : 0);
});

test('first two levels are unlocked', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await createLearner(page);
  await page.goto('/topic/A09/');
  await expect(page.getByText(topicSummary('A09'))).toBeVisible();

  const ladder = page.getByRole('list', { name: 'Levels in Depreciation and amortisation' });
  const items = ladder.getByRole('listitem');
  await expect(items).toHaveCount(11);

  const first = items.nth(0).getByRole('link');
  const second = items.nth(1).getByRole('link');
  await expect(first).toHaveAttribute('href', '/play/?level=A09.L01');
  await expect(second).toHaveAttribute('href', '/play/?level=A09.L02');
  await expect(first).toContainText('Lesson');
  await expect(first).toContainText('Unlocked');
  await expect(second).toContainText('Cards');
  await expect(page.getByRole('link', { name: 'Back to Accounting' })).toHaveAttribute('href', '/course/A/');
  await expect(page.getByRole('link', { name: 'Open the quick sheet' })).toHaveAttribute('href', '/topic/A09/sheet/');
  await expect(page.getByText('Resume', { exact: true })).toHaveCount(0);
  await expectNoHorizontalScroll(page);
});

test('locked levels are not navigable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await createLearner(page);
  await page.goto('/topic/Q05/');

  const ladder = page.getByRole('list', { name: 'Levels in Simple and compound interest' });
  const items = ladder.getByRole('listitem');
  await expect(items).toHaveCount(10);
  await expect(ladder.getByRole('link')).toHaveCount(2);

  for (let i = 2; i < 10; i += 1) {
    const locked = items.nth(i);
    await expect(locked.getByRole('link')).toHaveCount(0);
    await expect(locked).toContainText('Locked: pass the previous level first');
  }

  // Tapping a locked rung goes nowhere.
  const url = page.url();
  await items.nth(2).click();
  await expect(page).toHaveURL(url);
  await expectNoHorizontalScroll(page);
});

test('ladder shows passed levels with their stars and the next unlocked', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { events: [passed('A09.L01'), passed('A09.L02'), passed('A09.L03', 2)] });
  await page.goto('/topic/A09/');

  const items = page.getByRole('list', { name: 'Levels in Depreciation and amortisation' }).getByRole('listitem');
  await expect(items).toHaveCount(11);
  // Lessons and cards earn one star; a question level earns up to three.
  for (const [i, stars] of ['1 of 1 star', '1 of 1 star', '2 of 3 stars'].entries()) {
    await expect(items.nth(i)).toContainText('Passed');
    await expect(items.nth(i)).toContainText(stars);
    await expect(items.nth(i).getByRole('link')).toHaveCount(1);
  }
  // The level after the last pass is open; the one beyond it is locked.
  await expect(items.nth(3).getByRole('link')).toHaveCount(1);
  await expect(items.nth(3)).not.toContainText('Passed');
  await expect(items.nth(4).getByRole('link')).toHaveCount(0);
  await expect(items.nth(4)).toContainText('Locked: pass the previous level first');
  await expectNoHorizontalScroll(page);
});
