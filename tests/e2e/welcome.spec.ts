import { expect, test } from '@playwright/test';
import { greeting, outlineTopicIds, seedLearner } from './helpers';

test('a first visit lands on the landing page, which leads on to making a learner', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/welcome\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Climb CA Foundation, one rung at a time' })).toBeVisible();
  // The landing page stands alone: none of the app's navigation.
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);
  // Its figures are counted from the syllabus at build time.
  const total = ['A', 'L', 'Q', 'E'].reduce((sum, id) => sum + outlineTopicIds(id).length, 0);
  await expect(page.getByRole('definition').first()).toHaveText(total.toLocaleString('en-IN'));
  await expect(page.getByRole('heading', { level: 3, name: 'Accounting' })).toBeVisible();

  await page.getByRole('link', { name: 'Start climbing' }).first().click();
  await expect(page).toHaveURL(/\/learners\/$/);
});

test('a learner opening the app goes to Home, not the landing page', async ({ page }) => {
  await seedLearner(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  await expect(page).not.toHaveURL(/\/welcome\//);
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('nothing on the landing page moves, and every figure shows its value', async ({ page }) => {
    await page.goto('/welcome/');
    const moving = await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === 'running' && !(a.effect as KeyframeEffect | null)?.target?.closest?.('nextjs-portal')).length,
    );
    expect(moving).toBe(0);
    const total = ['A', 'L', 'Q', 'E'].reduce((sum, id) => sum + outlineTopicIds(id).length, 0);
    await expect(page.getByRole('definition').first()).toHaveText(total.toLocaleString('en-IN'));
  });
});
