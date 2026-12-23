import { expect, test } from '@playwright/test';
import { COURSE_IDS } from '../../src/content/types';
import { greeting, outlineTopicIds, seedLearner } from './helpers';

test('a first visit lands on the landing page, which leads on to making a learner', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/welcome\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Climb the CA course, one rung at a time' })).toBeVisible();
  // The landing page stands alone: none of the app's navigation.
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);
  // Its figures are counted from the syllabus at build time.
  const total = COURSE_IDS.reduce((sum, id) => sum + outlineTopicIds(id).length, 0);
  await expect(page.getByRole('definition').first()).toHaveText(total.toLocaleString('en-IN'));
  await expect(page.getByRole('heading', { level: 3, name: 'CA Final' })).toBeVisible();

  await page.getByRole('link', { name: 'Start climbing' }).first().click();
  await expect(page).toHaveURL(/\/learners\/$/);
});

test('a learner opening the app goes to Home, not the landing page', async ({ page }) => {
  await seedLearner(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  await expect(page).not.toHaveURL(/\/welcome\//);
});

test('the brand at the top left leads to the landing page, which offers Continue to the learner', async ({ page }) => {
  await seedLearner(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  // The sidebar's brand from 1024 px, the one above the greeting on phones: whichever is shown.
  await page.getByRole('link', { name: 'CA Ladder' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/welcome\/$/);
  await expect(page.getByRole('link', { name: 'Choose another learner' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Start climbing' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Continue as Asha' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('nothing on the landing page moves, and every figure shows its value', async ({ page }) => {
    await page.goto('/welcome/');
    const moving = await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === 'running' && !(a.effect as KeyframeEffect | null)?.target?.closest?.('nextjs-portal')).length,
    );
    expect(moving).toBe(0);
    const total = COURSE_IDS.reduce((sum, id) => sum + outlineTopicIds(id).length, 0);
    await expect(page.getByRole('definition').first()).toHaveText(total.toLocaleString('en-IN'));
  });
});
