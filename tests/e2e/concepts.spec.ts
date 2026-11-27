import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { atLocalNoon, expectNoHorizontalScroll, seedLearner } from './helpers';

const CONCEPT = 'Interest words and simple interest';

/** Picks the option test mode marks as correct, submits and waits for the feedback. */
async function answerCorrectly(page: Page): Promise<void> {
  await page.getByTestId('correct').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeVisible();
}

const conceptLink = (page: Page, title: string) => page.getByRole('link', { name: new RegExp(`^${title}`) });
const question = (page: Page) => page.getByRole('heading', { level: 2, name: /^Question \d+ of \d+/ });

test('trying again for the practice links keeps focus in place, then moves it to the first concept', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q' });
  // The topic's code fails to arrive the first time (as offline), then arrives.
  let blocked = true;
  await page.route('**/_next/static/chunks/**', async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (blocked && body.includes('__topicModule:Q05')) return route.abort();
    return route.fulfill({ response, body });
  });
  await page.goto('/topic/Q05/');
  const concepts = page.getByRole('region', { name: 'Concepts' });
  const retry = concepts.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeVisible();
  await expect(concepts.getByRole('link')).toHaveCount(0);

  blocked = false;
  await retry.focus();
  await page.keyboard.press('Enter');
  const first = concepts.getByRole('link').first();
  await expect(first).toBeVisible();
  await expect(first).toBeFocused();
  await expect(concepts.getByRole('button')).toHaveCount(0);
});

test('tapping a concept starts practice on it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/topic/Q05/');

  await expect(page.getByRole('heading', { level: 2, name: 'Concepts' })).toBeVisible();
  await expect(conceptLink(page, CONCEPT)).toContainText('Not started');
  await expect(conceptLink(page, CONCEPT).locator('.sr-only')).toHaveText(', mastery 0 percent');
  await expectNoHorizontalScroll(page);

  await conceptLink(page, CONCEPT).click();
  await expect(page).toHaveURL(/\/practice\/play\/\?mode=concept&scope=Q05%3Ac1$/);
  await expect(page.getByRole('heading', { level: 1, name: `Concept practice: ${CONCEPT}` })).toBeVisible();

  for (let n = 1; n <= 8; n += 1) {
    await expect(question(page)).toContainText(`Question ${n} of 8`);
    await answerCorrectly(page);
    await page.getByRole('button', { name: n < 8 ? 'Next' : 'See your result', exact: true }).click();
  }

  await expect(page.getByRole('heading', { level: 2, name: 'Practice complete' })).toBeFocused();
  await expect(page.getByText('8 of 8 right')).toBeVisible();
  await expect(page.getByText(/^\+\d+ XP this time$/)).toBeVisible();
  // Practice is never passed or failed: no stars, no level result.
  await expect(page.getByText(/stars|Level passed|Not passed/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Practise again' })).toBeEnabled();
  await expectNoHorizontalScroll(page);

  // Practise again starts a new set of the same concept.
  await page.getByRole('button', { name: 'Practise again' }).click();
  await expect(question(page)).toContainText('Question 1 of 8');
  await answerCorrectly(page);

  // Leaving part-way just ends the set: the topic shows the new mastery, the ladder is unchanged.
  await page.getByRole('link', { name: 'Back to Simple and compound interest' }).click();
  await expect(page).toHaveURL(/\/topic\/Q05\/$/);
  await expect(conceptLink(page, CONCEPT)).not.toContainText('Not started');
  // The figure written out for screen readers (the ring itself is hidden from them).
  await expect(conceptLink(page, CONCEPT).locator('.sr-only')).toHaveText(/^, mastery [1-9]\d* percent$/);
  await expect(conceptLink(page, 'Finding rate, time or principal')).toContainText('Not started');
  const ladder = page.getByRole('list', { name: 'Levels in Simple and compound interest' });
  await expect(ladder.getByText('Passed', { exact: true })).toHaveCount(0);
  await expect(ladder.getByText('Resume', { exact: true })).toHaveCount(0);

  // Nothing is offered to resume on the home screen.
  await page.goto('/');
  await expect(page.getByText('Pick up where you left off')).toHaveCount(0);
});

/** A right answer on a Q05 concept, at noon `days` ago. */
function oldAnswer(conceptId: string, days: number, n: number) {
  return {
    type: 'attempt',
    at: atLocalNoon(days) + n,
    payload: {
      sessionId: 'seed-practice',
      levelId: 'Q05.L04',
      questionId: `gen:Q05.seed:1:${n}`,
      templateId: 'Q05.seed',
      topicId: 'Q05',
      conceptId,
      kind: 'mcq',
      difficulty: 'medium',
      response: { kind: 'mcq', option: 'a' },
      result: { correct: true, score: 1, maxScore: 1 },
      hintsUsed: 0,
      ms: 1000,
    },
  };
}

test.describe('dark theme', () => {
  test.use({ colorScheme: 'dark' });

  test('the concept map marks fading concepts and passes an accessibility check', async ({ page }) => {
    // c2 practised a month ago is fading; c3 practised today is not.
    await seedLearner(page, {
      courseId: 'Q',
      events: [1, 2, 3, 4].flatMap((n) => [oldAnswer('c2', 30, n), oldAnswer('c3', 0, 10 + n)]),
    });
    await page.goto('/topic/Q05/');
    await expect(page.getByRole('heading', { level: 2, name: 'Concepts' })).toBeVisible();
    await expect(conceptLink(page, 'Finding rate, time or principal')).toContainText('Fading');
    await expect(conceptLink(page, 'Compound interest and how often it is added')).not.toContainText('Fading');
    await expect(conceptLink(page, 'Compound interest and how often it is added')).toContainText('Familiar');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
    const blocking = results.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 5) }));
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
  });
});
