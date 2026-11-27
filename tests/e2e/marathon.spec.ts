import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalScroll, seedLearner } from './helpers';

const TOPIC = 'Simple and compound interest';

/** A right answer on a topic a minute ago, so the topic counts as started. */
const started = (topicId: string, conceptId = 'c1') => ({
  type: 'attempt',
  at: Date.now() - 60_000,
  payload: {
    sessionId: 'seed-practice',
    levelId: `${topicId}.L04`,
    questionId: `gen:${topicId}.seed:1:1`,
    templateId: `${topicId}.seed`,
    topicId,
    conceptId,
    kind: 'mcq',
    difficulty: 'medium',
    response: { kind: 'mcq', option: 'a' },
    result: { correct: true, score: 1, maxScore: 1 },
    hintsUsed: 0,
    ms: 1000,
  },
});
const startedQ05 = started('Q05', 'c2');
const startedA09 = started('A09');

const question = (page: Page) => page.getByRole('heading', { level: 2, name: /^Question \d+/ });
/** The number in the heading of the question on screen (its marks are written beside it, in another element). */
async function expectQuestion(page: Page, n: number): Promise<void> {
  await expect.poll(() => question(page).evaluate((el) => el.firstChild?.textContent)).toBe(`Question ${n}`);
}
const result = (page: Page) => page.getByRole('region', { name: 'Marathon complete' });
const stop = (page: Page) => page.getByRole('button', { name: 'Stop', exact: true });

/** Picks the option test mode marks as correct, submits and waits for the feedback. */
async function answerCorrectly(page: Page): Promise<void> {
  await page.getByTestId('correct').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeVisible();
}

/** Answers `count` questions right, going on to the next after each but the last (which is left in feedback). */
async function answerRight(page: Page, count: number, firstNumber = 1): Promise<void> {
  for (let n = 0; n < count; n += 1) {
    await expectQuestion(page, firstNumber + n);
    await answerCorrectly(page);
    if (n < count - 1) await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
}

/** Opens the marathon picker from the Practice screen. */
async function openPicker(page: Page): Promise<void> {
  await page.goto('/practice/');
  await page.getByRole('main').getByRole('link', { name: 'Marathon', exact: true }).click();
  await expect(page).toHaveURL(/\/practice\/marathon\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Marathon' })).toBeVisible();
}

test('marathon runs until stopped and shows the best run', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q', events: [startedQ05] });
  await openPicker(page);
  await expect(page.getByRole('region', { name: 'Best run' })).toContainText('No runs yet for this choice.');
  await expect(page.getByRole('radio', { name: 'All started topics of Quantitative Aptitude' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Mixed' })).toBeChecked();
  const start = page.getByRole('link', { name: 'Start marathon' });
  await expect(start).toHaveAttribute('href', '/practice/play/?mode=marathon&scope=Q&difficulty=mixed');
  await start.click();

  // No total, a Stop button, and the questions keep coming past the first batch.
  await expect(page.getByRole('heading', { level: 1, name: 'Marathon: Quantitative Aptitude' })).toBeVisible();
  await expectQuestion(page, 1);
  await expect(stop(page)).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await expect(page.getByText('Net ', { exact: false })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Skip/ })).toHaveCount(0);
  await answerRight(page, 6);
  await expect(page.getByText('6 answered')).toBeVisible();
  // Feedback after the last of the batch still offers Next (the next batch is already there).
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
  await stop(page).click();

  await expect(page.getByRole('heading', { level: 2, name: 'Marathon complete' })).toBeFocused();
  await expect(result(page).getByText('6 answered', { exact: true })).toBeVisible();
  await expect(result(page).getByText('6 of 6 right')).toBeVisible();
  await expect(result(page).getByText(/^\+\d+ XP this time$/)).toBeVisible();
  await expect(result(page).getByText('Best run: 6 right of 6 answered')).toBeVisible();
  // The first run has nothing to beat.
  await expect(page.getByText('New best run')).toHaveCount(0);
  await expect(page.getByText(/Net /)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Back to practice' })).toHaveCount(1);

  // A shorter run does not take the place of the best; stopping mid-question drops that question.
  await page.getByRole('button', { name: 'Practise again' }).click();
  await expectQuestion(page, 1);
  await answerRight(page, 2);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expectQuestion(page, 3);
  await stop(page).click();
  await expect(result(page).getByText('2 of 2 right')).toBeVisible();
  await expect(result(page).getByText('Best run: 6 right of 6 answered')).toBeVisible();
  await expect(page.getByText('New best run')).toHaveCount(0);

  // A longer run beats it.
  await page.getByRole('button', { name: 'Practise again' }).click();
  await answerRight(page, 7);
  await stop(page).click();
  await expect(result(page).getByText('7 of 7 right')).toBeVisible();
  await expect(result(page).getByText('New best run')).toBeVisible();
  await expect(result(page).getByText('Best run: 7 right of 7 answered')).toBeVisible();

  // The picker shows it for the same choice, and it is the best of that choice only.
  await result(page).getByRole('link', { name: 'Back to practice' }).click();
  await page.getByRole('main').getByRole('link', { name: 'Marathon', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Best run' })).toContainText('Best run for this choice: 7 right of 7 answered');
  await page.getByRole('radio', { name: TOPIC }).check();
  await expect(page.getByRole('region', { name: 'Best run' })).toContainText('No runs yet for this choice.');

  // Practice never touches the ladder.
  await page.goto('/topic/Q05/');
  const ladder = page.getByRole('list', { name: `Levels in ${TOPIC}` });
  await expect(ladder.getByText('Passed', { exact: true })).toHaveCount(0);
});

test('a topic run keeps at least one sub-topic ticked and sends the ticks in the link', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q', events: [startedQ05] });
  await openPicker(page);
  await page.getByRole('radio', { name: TOPIC }).check();
  const boxes = page.getByRole('group', { name: 'Sub-topics' }).getByRole('checkbox');
  await expect(boxes.first()).toBeVisible();
  const count = await boxes.count();
  expect(count).toBeGreaterThan(1);
  for (let i = 0; i < count; i += 1) await expect(boxes.nth(i)).toBeChecked();
  const start = page.getByRole('link', { name: 'Start marathon' });
  await expect(start).toHaveAttribute('href', /^\/practice\/play\/\?mode=marathon&scope=Q05&difficulty=mixed$/);

  for (let i = 1; i < count; i += 1) await boxes.nth(i).uncheck();
  await expect(boxes.first()).toBeChecked();
  await expect(boxes.first()).toBeDisabled();
  await expect(start).toHaveAttribute('href', /scope=Q05&difficulty=mixed&concepts=c\d+$/);

  await page.getByRole('radio', { name: 'Medium' }).check();
  await expect(start).toHaveAttribute('href', /difficulty=medium&concepts=c\d+$/);
  await start.click();
  await expect(page.getByRole('heading', { level: 1, name: `Marathon: ${TOPIC}` })).toBeVisible();
  await expectQuestion(page, 1);
  await answerCorrectly(page);
});

test('negative mode shows the net score and skip', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q', events: [startedQ05] });
  await openPicker(page);
  const toggle = page.getByRole('switch', { name: 'Negative marking' });
  await expect(toggle).toBeEnabled();
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  const start = page.getByRole('link', { name: 'Start marathon' });
  await expect(start).toHaveAttribute('href', '/practice/play/?mode=marathon&scope=Q&difficulty=mixed&negative=1');
  // Its own level: the best run of a plain marathon is not shown here.
  await expect(page.getByRole('region', { name: 'Best run' })).toContainText('No runs yet for this choice.');
  await start.click();

  await expect(page.getByText('Net 0', { exact: true })).toBeVisible();
  await expectQuestion(page, 1);
  // A right answer: +1.
  await answerCorrectly(page);
  await expect(page.getByRole('region', { name: /^Feedback/ }).getByText('+1', { exact: true })).toBeVisible();
  await expect(page.getByText('Net +1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();

  // A skip: no mark lost.
  await expectQuestion(page, 2);
  await page.getByRole('button', { name: 'Skip (no mark lost)' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Skipped' })).toBeVisible();
  await expect(page.getByRole('region', { name: /^Feedback/ }).getByText('0', { exact: true })).toBeVisible();
  await expect(page.getByText('Net +1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();

  // A wrong answer: -1/4.
  await expectQuestion(page, 3);
  await page.locator('[role="radio"]:not([data-testid="correct"])').first().click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('region', { name: /^Feedback/ }).getByText('−¼', { exact: true })).toBeVisible();
  await expect(page.getByText('Net +0.75', { exact: true })).toBeVisible();
  await stop(page).click();

  await expect(page.getByRole('heading', { level: 2, name: 'Marathon complete' })).toBeFocused();
  await expect(result(page).getByText('2 answered', { exact: true })).toBeVisible();
  await expect(result(page).getByText('1 of 2 right')).toBeVisible();
  await expect(result(page).getByText('Net +0.75', { exact: true })).toBeVisible();
  await expect(result(page).getByText('Best run: Net +0.75, 1 right of 2 answered')).toBeVisible();
});

test('negative mode needs MCQs', async ({ page }) => {
  // Accounting has no negative marking at all: no switch, and a link asking for it is not a marathon.
  await seedLearner(page, { courseId: 'A', events: [startedA09] });
  await openPicker(page);
  await expect(page.getByRole('switch', { name: 'Negative marking' })).toHaveCount(0);
  await expect(page.getByText('Negative marking')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Start marathon' })).toHaveAttribute(
    'href',
    '/practice/play/?mode=marathon&scope=A&difficulty=mixed',
  );
  await page.goto('/practice/play/?mode=marathon&scope=A&difficulty=mixed&negative=1');
  await expect(page.getByRole('heading', { name: 'This practice is not available' })).toBeVisible();
  await page.goto('/practice/play/?mode=marathon&scope=A09&difficulty=nonsense');
  await expect(page.getByRole('heading', { name: 'This practice is not available' })).toBeVisible();
});

test('a paper with nothing started has no marathon yet', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/practice/');
  await expect(page.getByRole('region', { name: 'Ways to practise' }).getByRole('listitem').filter({ hasText: 'Marathon' })).toContainText(
    'Start a topic first',
  );
  await page.goto('/practice/marathon/');
  await expect(page.getByRole('heading', { level: 2, name: 'Start a topic first' })).toBeVisible();
});

/** No serious or critical accessibility problem on the page (the dev server's overlay is not the app). */
async function expectAccessible(page: Page, name: string): Promise<void> {
  const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
  const blocking = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 5) }));
  expect(blocking, `${name}: ${JSON.stringify(blocking, null, 2)}`).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} theme at 320 px`, () => {
    test.use({ colorScheme, viewport: { width: 320, height: 640 } });

    test('the marathon screens fit and pass an accessibility check', async ({ page }) => {
      await seedLearner(page, { courseId: 'Q', events: [startedQ05] });
      await openPicker(page);
      await page.getByRole('radio', { name: TOPIC }).check();
      await expect(page.getByRole('group', { name: 'Sub-topics' }).getByRole('checkbox').first()).toBeVisible();
      await page.getByRole('switch', { name: 'Negative marking' }).check();
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page, 'picker');

      await page.getByRole('link', { name: 'Start marathon' }).click();
      await expectQuestion(page, 1);
      await expect(page.getByRole('button', { name: 'Skip (no mark lost)' })).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page, 'question');
      await answerCorrectly(page);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page, 'feedback');
      await stop(page).click();
      await expect(page.getByRole('heading', { level: 2, name: 'Marathon complete' })).toBeVisible();
      await expect(result(page).getByText(/^Best run:/)).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page, 'result');
    });
  });
}
