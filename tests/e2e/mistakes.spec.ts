import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalScroll, seedLearner } from './helpers';

const question = (page: Page) => page.getByRole('heading', { level: 2, name: /^Question \d+ of \d+/ });
const tileLink = (page: Page, title: string) => page.getByRole('main').getByRole('link', { name: title, exact: true });
const tile = (page: Page, title: string) =>
  page.getByRole('region', { name: 'Ways to practise' }).getByRole('listitem').filter({ has: page.getByRole('link', { name: title, exact: true }) });
const review = (page: Page) => page.getByRole('region', { name: 'Review' });

/** Picks the option test mode marks as correct (or any other one), submits and waits for the feedback. */
async function answer(page: Page, right: boolean): Promise<void> {
  if (right) await page.getByTestId('correct').click();
  else await page.locator('button[role="radio"]:not([data-testid="correct"])').first().click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: right ? 'Correct' : /^(Not quite|Partly right)$/ })).toBeVisible();
}

/** A wrong attempt on a question, as stored by an earlier session. */
function wrongAttempt(questionId: string, templateId: string, conceptId: string, at: number, extra: Record<string, unknown> = {}) {
  return {
    type: 'attempt',
    at,
    payload: {
      sessionId: 'seed-session',
      levelId: 'A09.L03',
      questionId,
      templateId,
      topicId: 'A09',
      conceptId,
      kind: 'tf',
      difficulty: 'easy',
      response: { kind: 'tf', value: true },
      result: { correct: false, score: 0, maxScore: 2, ...extra },
      hintsUsed: 0,
      ms: 1000,
    },
  };
}

test('a wrong answer appears on the mistakes screen and clears after review in a new session', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { courseId: 'Q' });

  // Session 1: the first question wrong, the rest right.
  await page.goto('/practice/play/?mode=topic&scope=Q05');
  await expect(question(page)).toContainText('Question 1 of 10');
  await answer(page, false);
  for (let n = 1; n <= 10; n += 1) {
    if (n > 1) {
      await expect(question(page)).toContainText(`Question ${n} of 10`);
      await answer(page, true);
    }
    await page.getByRole('button', { name: n < 10 ? 'Next' : 'See your result', exact: true }).click();
  }
  await expect(page.getByText('9 of 10 right')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Practise again' })).toBeEnabled();
  await page.getByRole('region', { name: 'Practice complete' }).getByRole('link', { name: 'Back to practice' }).click();

  // The hub's tile counts it and leads to the Mistakes screen.
  await expect(tile(page, 'Review mistakes')).toContainText('1 waiting');
  await tileLink(page, 'Review mistakes').click();
  await expect(page).toHaveURL(/\/mistakes\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Mistakes' })).toBeVisible();
  // Reached from the Practice screen, so Practice stays the current section.
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Practice', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(page.getByText('Corrected so far: 0')).toBeVisible();
  await expect(review(page)).toContainText('1 mistake waiting');
  const group = page.getByRole('region', { name: 'Simple and compound interest' });
  await expect(group.getByRole('listitem')).toHaveCount(1);
  await expect(group).toContainText('Your answer');
  const correct = group.getByText('Correct answer', { exact: true });
  await expect(correct).toBeHidden();
  await group.getByText('Show answer').click();
  await expect(correct).toBeVisible();
  await expectNoHorizontalScroll(page);

  // Session 2: the review serves that exact question again; a right answer puts it right.
  await review(page).getByRole('link', { name: 'Review mistakes' }).click();
  await expect(page).toHaveURL(/\/practice\/play\/\?mode=mistakes&scope=Q$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Review mistakes' })).toBeVisible();
  await expect(question(page)).toContainText('Question 1 of 1');
  await answer(page, true);
  await page.getByRole('button', { name: 'See your result', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Practice complete' })).toBeFocused();
  await expect(page.getByText('1 of 1 right')).toBeVisible();
  // 15 for a right first answer and 14 for the mistake put right.
  await expect(page.getByText('+29 XP this time')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Practice complete' }).getByRole('link', { name: 'Back to practice' })).toBeVisible();
  await expectNoHorizontalScroll(page);

  // Nothing is left to review, which the next run says plainly.
  await page.getByRole('button', { name: 'Practise again' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'No mistakes to review' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to mistakes' }).click();
  await expect(page).toHaveURL(/\/mistakes\/$/);
  await expect(page.getByText('Corrected so far: 1')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'No mistakes waiting' })).toBeVisible();
  await page.goto('/practice/');
  await expect(tile(page, 'Review mistakes')).toContainText('None waiting');
});

test('tag a miss and filter the mistakes screen by it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/practice/play/?mode=topic&scope=Q05');
  await expect(question(page)).toContainText('Question 1 of 10');
  await answer(page, false);

  // The chips are offered, optional, and never in the way of Next.
  const group = page.getByRole('radiogroup', { name: /^What went wrong\?/ });
  await expect(group.getByRole('radio')).toHaveCount(6);
  for (const box of await group.getByRole('radio').all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expectNoHorizontalScroll(page);
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeEnabled();

  // One tap chooses; another tap changes.
  await group.getByRole('radio', { name: 'Calculation slip' }).click();
  await expect(group.getByRole('radio', { name: 'Calculation slip' })).toHaveAttribute('aria-checked', 'true');
  await group.getByRole('radio', { name: 'Wrong rule or formula' }).click();
  await expect(group.getByRole('radio', { name: 'Wrong rule or formula' })).toHaveAttribute('aria-checked', 'true');
  await expect(group.getByRole('radio', { name: 'Calculation slip' })).toHaveAttribute('aria-checked', 'false');

  // Keyboard: arrows move between the chips, Space picks.
  await group.getByRole('radio', { name: 'Wrong rule or formula' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: 'Calculation slip' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(group.getByRole('radio', { name: 'Did not know the idea' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(group.getByRole('radio', { name: 'Wrong rule or formula' })).toHaveAttribute('aria-checked', 'true');

  // A right answer offers no chips.
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(question(page)).toContainText('Question 2 of 10');
  await answer(page, true);
  await expect(page.getByRole('radiogroup', { name: /^What went wrong\?/ })).toHaveCount(0);

  // The Mistakes screen counts and filters by the latest choice.
  await page.getByRole('link', { name: /^Back to/ }).first().click();
  await tileLink(page, 'Review mistakes').click();
  await expect(page).toHaveURL(/\/mistakes\/$/);
  const filters = page.getByRole('group', { name: 'Show mistakes' });
  await expect(filters.getByRole('button', { name: 'All (1)' })).toHaveAttribute('aria-pressed', 'true');
  await expect(filters.getByRole('button', { name: 'Did not know (0)' })).toBeVisible();
  await expect(filters.getByRole('button', { name: 'Slips (0)' })).toBeVisible();
  await expect(filters.getByRole('button', { name: 'Rule (1)' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await expect(page.getByText('Reason: Wrong rule or formula')).toBeVisible();
  await filters.getByRole('button', { name: 'Slips (0)' }).click();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(0);
  await expect(page.getByText(/None of your mistakes are tagged this way yet/)).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Showing' })).toHaveText('Showing 0 of 1 mistake');
  await filters.getByRole('button', { name: 'Rule (1)' }).click();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await expectNoHorizontalScroll(page);
});

test('a learner with nothing answered yet is told what the screen is for', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/mistakes/');
  await expect(page.getByRole('heading', { level: 2, name: 'No mistakes yet' })).toBeVisible();
  await expect(page.getByText('Wrong answers appear here so you can come back to them.')).toBeVisible();
  await expect(page.getByText(/Nicely done/)).toHaveCount(0);
});

const seeded = [
  wrongAttempt('gen:A09.no-longer-made:1:5', 'A09.no-longer-made', 'c2', Date.now() - 120_000),
  wrongAttempt('hw:A09:01', 'hw', 'c1', Date.now() - 60_000, {
    feedback: {
      mistake: 'Treated depreciation as the fall in the asset’s market price.',
      why: 'Depreciation shares cost over the years of use; changes in market price do not cancel it.',
    },
  }),
];

test('a question that has changed stays listed and is left out of the review', async ({ page }) => {
  await seedLearner(page, { courseId: 'A', events: seeded });
  await page.goto('/mistakes/');
  await expect(review(page)).toContainText('2 mistakes waiting');
  await expect(review(page)).toContainText('1 question has changed since and is left out of the review.');
  const group = page.getByRole('region', { name: 'Depreciation and amortisation' });
  const items = group.getByRole('listitem');
  // Newest first: the hand-written question, then the one that has changed.
  await expect(items).toHaveCount(2);
  await expect(items.nth(0).getByRole('heading', { level: 3 })).toHaveText('What depreciation is and the factors behind it');
  await expect(items.nth(0)).toContainText(/Your answer\s*True/);
  await expect(items.nth(0)).toContainText('What went wrong: Treated depreciation as the fall in the asset’s market price.');
  const disclosure = items.nth(0).locator('details');
  await expect(disclosure).not.toHaveAttribute('open');
  await items.nth(0).getByText('Show answer').click();
  await expect(disclosure).toHaveAttribute('open');
  await expect(items.nth(0)).toContainText(/Correct answer\s*False/);
  await expect(items.nth(1)).toContainText('This question has changed');

  await review(page).getByRole('link', { name: 'Review mistakes' }).click();
  await expect(question(page)).toContainText('Question 1 of 1');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });

    test('the what-went-wrong chips pass an accessibility check', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await seedLearner(page, { courseId: 'Q' });
      await page.goto('/practice/play/?mode=topic&scope=Q05');
      await answer(page, false);
      await page.getByRole('radio', { name: 'Careless' }).click();
      await expect(page.getByRole('radio', { name: 'Careless' })).toHaveAttribute('aria-checked', 'true');
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      const blocking = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 5) }));
      expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
      await expectNoHorizontalScroll(page);
    });

    test('the mistakes screen passes an accessibility check', async ({ page }) => {
      await seedLearner(page, { courseId: 'A', events: seeded });
      await page.goto('/mistakes/');
      await page.getByText('Show answer').click();
      await expect(page.getByText('Correct answer', { exact: true })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      const blocking = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 5) }));
      expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
    });
  });
}
