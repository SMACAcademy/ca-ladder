import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalScroll, seedLearner } from './helpers';

/** A right answer on a Q05 concept a minute ago, so the topic counts as started. */
const startedQ05 = {
  type: 'attempt',
  at: Date.now() - 60_000,
  payload: {
    sessionId: 'seed-practice',
    levelId: 'Q05.L04',
    questionId: 'gen:Q05.seed:1:1',
    templateId: 'Q05.seed',
    topicId: 'Q05',
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'medium',
    response: { kind: 'mcq', option: 'a' },
    result: { correct: true, score: 1, maxScore: 1 },
    hintsUsed: 0,
    ms: 1000,
  },
};

/** The daily goal bonus already paid today, so the bonus xp under test is the only one besides the answers' own. */
const goalPaid = { type: 'xp', at: Date.now() - 30_000, payload: { amount: 25, reason: 'daily_goal' } };

const question = (page: Page) => page.getByRole('heading', { level: 2, name: /^Question \d+ of \d+/ });
const tileLink = (page: Page, title: string) => page.getByRole('main').getByRole('link', { name: title, exact: true });
const tile = (page: Page, title: string) =>
  page.getByRole('region', { name: 'Ways to practise' }).getByRole('listitem').filter({ has: page.getByRole('link', { name: title, exact: true }) });

/** Answers the question on screen the way test mode marks right (a number is typed, a choice is picked), submits it. */
async function answerCorrectly(page: Page): Promise<void> {
  const numeric = page.locator('input[data-correct]');
  if ((await numeric.count()) > 0) await numeric.fill((await numeric.getAttribute('data-correct')) ?? '');
  else await page.getByTestId('correct').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeVisible();
}

/** Answers every question of a set of `count` right and opens the result. */
async function playSet(page: Page, count: number): Promise<void> {
  for (let n = 1; n <= count; n += 1) {
    await expect(question(page)).toContainText(`Question ${n} of ${count}`);
    await answerCorrectly(page);
    await page.getByRole('button', { name: n < count ? 'Next' : 'See your result', exact: true }).click();
  }
  await expect(page.getByRole('heading', { level: 2, name: 'Practice complete' })).toBeFocused();
  await expect(page.getByText(`${count} of ${count} right`)).toBeVisible();
}

test('daily mission pays its bonus once', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { courseId: 'Q', events: [startedQ05, goalPaid] });
  await page.goto('/practice/');
  await expect(tile(page, 'Daily mission')).toContainText('Ready');
  await tileLink(page, 'Daily mission').click();
  await expect(page).toHaveURL(/\/practice\/mission\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Daily mission' })).toBeVisible();

  // Step 1: five cards, graded here and saved.
  await expect(page.getByRole('heading', { level: 2, name: 'Revise 5 cards' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: '10 questions' })).toBeVisible();
  await expectNoHorizontalScroll(page);
  for (let n = 1; n <= 5; n += 1) {
    await expect(page.getByText(`Card ${n} of 5`)).toBeVisible();
    await page.getByRole('button', { name: /Tap to show the answer/ }).click();
    await page.getByRole('button', { name: 'Good', exact: true }).click();
  }
  await expect(page.getByText('You revised 5 cards. +10 XP')).toBeVisible();
  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);

  // Step 2: ten questions; answers (10 x 15) and the mission bonus (50).
  await page.getByRole('link', { name: 'Start the questions' }).click();
  await expect(page).toHaveURL(/\/practice\/play\/\?mode=mission&scope=Q$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Daily mission' })).toBeVisible();
  await playSet(page, 10);
  await expect(page.getByText('+200 XP this time')).toBeVisible();

  // The same day again: the answers pay, the bonus does not.
  await page.getByRole('button', { name: 'Practise again' }).click();
  await playSet(page, 10);
  await expect(page.getByText('+150 XP this time')).toBeVisible();

  // The tile and the mission screen say it is done.
  await page.getByRole('link', { name: 'Back to practice' }).click();
  await expect(tile(page, 'Daily mission')).toContainText('Done today');
  await expect(tile(page, 'Daily challenge')).toContainText('Ready');
  await tileLink(page, 'Daily mission').click();
  await expect(page.getByText(/^Done today\./)).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('daily challenge shows done today', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { courseId: 'Q', events: [goalPaid] });
  await page.goto('/practice/');
  // Nothing needs to be started: the challenge is drawn from the whole paper.
  await expect(tile(page, 'Daily challenge')).toContainText('Ready');
  await expect(tile(page, 'Daily mission')).toContainText('Start a topic first');
  await tileLink(page, 'Daily challenge').click();
  await expect(page).toHaveURL(/\/practice\/play\/\?mode=challenge&scope=Q$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Daily challenge' })).toBeVisible();

  // Five answers (5 x 15) and the challenge bonus (30).
  await playSet(page, 5);
  await expect(page.getByText('+105 XP this time')).toBeVisible();
  await expectNoHorizontalScroll(page);

  // Run again: the same questions, answers only.
  await page.getByRole('button', { name: 'Practise again' }).click();
  await playSet(page, 5);
  await expect(page.getByText('+75 XP this time')).toBeVisible();

  await page.getByRole('link', { name: 'Back to practice' }).click();
  await expect(tile(page, 'Daily challenge')).toContainText('Done today');
  // The challenge answers started the topic, so the mission has something to draw on now.
  await expect(tile(page, 'Daily mission')).toContainText('Ready');
});
