import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalScroll, outlineTopicIds, seedLearner, wayBack } from './helpers';

const TOPIC = 'Simple and compound interest';
/** Topics Paper Q offers, from the generated outline. */
const TOPIC_COUNT = outlineTopicIds('Q').length;

/** Picks the option test mode marks as correct, submits and waits for the feedback. */
async function answerCorrectly(page: Page): Promise<void> {
  await page.getByTestId('correct').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeVisible();
}

const question = (page: Page) => page.getByRole('heading', { level: 2, name: /^Question \d+ of \d+/ });
/** An open tile: its link is named by the title alone. */
const tileLink = (page: Page, title: string) => page.getByRole('main').getByRole('link', { name: title, exact: true });
const tile = (page: Page, title: string) =>
  page.getByRole('region', { name: 'Ways to practise' }).getByRole('listitem').filter({ has: page.getByRole('link', { name: title, exact: true }) });
const focusGroup = (page: Page) => page.getByRole('radiogroup', { name: 'Focus on' });
/** Chooses a "Focus on" chip (a radio drawn as a chip: the click lands on its label). */
const chooseFocus = (page: Page, name: string) => focusGroup(page).locator('label').filter({ hasText: name }).click();

/** Answers every question of a set of `count` right and opens the result. */
async function playSet(page: Page, count: number): Promise<void> {
  for (let n = 1; n <= count; n += 1) {
    await expect(question(page)).toContainText(`Question ${n} of ${count}`);
    await answerCorrectly(page);
    await page.getByRole('button', { name: n < count ? 'Next' : 'See your result', exact: true }).click();
  }
  await expect(page.getByRole('heading', { level: 2, name: 'Practice complete' })).toBeFocused();
  await expect(page.getByText(`${count} of ${count} right`)).toBeVisible();
  await expect(page.getByText(/^\+\d+ XP this time$/)).toBeVisible();
  // Practice is never passed or failed: no stars, no level result.
  await expect(page.getByText(/stars|Level passed|Not passed/)).toHaveCount(0);
}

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

test('topic practice from the hub', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page).toHaveURL(/\/practice\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Practice', exact: true })).toHaveAttribute('aria-current', 'page');

  // A new learner: one topic to choose, nothing started, nothing due.
  await expect(tile(page, 'Topic practice')).toContainText(`${TOPIC_COUNT} topics to choose from`);
  await expect(tile(page, 'Fresh questions')).toContainText('Start a topic first');
  await expect(tile(page, 'Revise cards')).toContainText('Nothing due');
  await expect(tile(page, 'Smart practice')).toContainText('Start a topic first');
  await expect(tile(page, 'Review mistakes')).toContainText('None waiting');
  await expect(tileLink(page, 'Review mistakes')).toHaveAttribute('href', '/mistakes/');
  // Marathon needs a started topic; the daily mission needs one too, the daily challenge is open to every learner.
  await expect(tile(page, 'Marathon')).toContainText('Start a topic first');
  await expect(tile(page, 'Daily mission')).toContainText('Start a topic first');
  await expect(tile(page, 'Daily challenge')).toContainText('Ready');
  await expect(tileLink(page, 'Daily mission')).toHaveAttribute('href', '/practice/mission/');
  await expect(tileLink(page, 'Daily challenge')).toHaveAttribute('href', '/practice/play/?mode=challenge&scope=Q');
  await expect(page.getByText(/M\d/)).toHaveCount(0);
  // A tile is named by its title; what it holds and what is waiting describe it.
  await expect(tileLink(page, 'Topic practice')).toHaveAccessibleName('Topic practice');
  await expect(tileLink(page, 'Topic practice')).toHaveAccessibleDescription(new RegExp(`at your level.*${TOPIC_COUNT} topics to choose from$`));
  await expect(focusGroup(page).getByRole('radio', { name: 'Quantitative Aptitude' })).toBeChecked();
  await expectNoHorizontalScroll(page);

  await tileLink(page, 'Topic practice').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Topic practice' })).toBeVisible();
  const pick = page.getByRole('list', { name: 'Topics to practise' }).getByRole('link', { name: new RegExp(`^${TOPIC}`) });
  await expect(pick).toContainText('Not started');
  await expect(pick.locator('.sr-only')).toHaveText(', mastery 0 percent');
  await expectNoHorizontalScroll(page);

  await pick.click();
  await expect(page).toHaveURL(/\/practice\/play\/\?mode=topic&scope=Q05$/);
  await expect(page.getByRole('heading', { level: 1, name: `Topic practice: ${TOPIC}` })).toBeVisible();
  await playSet(page, 10);
  await expectNoHorizontalScroll(page);

  // One way back: the result's own link (the header does not repeat it).
  await expect(page.getByRole('link', { name: 'Back to practice' })).toHaveCount(1);
  await page.getByRole('region', { name: 'Practice complete' }).getByRole('link', { name: 'Back to practice' }).click();
  await expect(page).toHaveURL(/\/practice\/$/);
  // The topic is started now: fresh questions draw on it, it can be focused on, its cards are due.
  await expect(tile(page, 'Fresh questions')).toContainText('10 questions from 1 topic');
  await expect(tile(page, 'Revise cards')).toContainText(/\d+ due/);
  await chooseFocus(page, TOPIC);
  await expect(focusGroup(page).getByRole('radio', { name: TOPIC })).toBeChecked();
  await expect(focusGroup(page).getByRole('radio', { name: 'Quantitative Aptitude' })).not.toBeChecked();
  await expectNoHorizontalScroll(page);
  // One tab stop; the arrow keys move the choice.
  await expect(focusGroup(page).getByRole('radio', { name: TOPIC })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(focusGroup(page).getByRole('radio', { name: 'Quantitative Aptitude' })).toBeChecked();
  await expect(tile(page, 'Topic practice')).toContainText(`${TOPIC_COUNT} topics to choose from`);
  await page.keyboard.press('ArrowRight');
  await expect(focusGroup(page).getByRole('radio', { name: TOPIC })).toBeChecked();
  await expect(tile(page, 'Topic practice')).toContainText(`10 questions on ${TOPIC}`);
  await expect(tileLink(page, 'Topic practice')).toHaveAttribute('href', '/practice/play/?mode=topic&scope=Q05');
  await expect(tileLink(page, 'Fresh questions')).toHaveAttribute('href', '/practice/play/?mode=fresh&scope=Q05');
  await expect(tile(page, 'Smart practice')).toContainText(`10 questions on ${TOPIC}`);
  await expect(tileLink(page, 'Smart practice')).toHaveAttribute('href', '/practice/play/?mode=smart&scope=Q05');

  await page.goto('/practice/topic/');
  await expect(pick).not.toContainText('Not started');
  await expect(pick.locator('.sr-only')).toHaveText(/^, mastery [1-9]\d* percent$/);

  // Practice never touches the ladder.
  await page.goto('/topic/Q05/');
  const ladder = page.getByRole('list', { name: `Levels in ${TOPIC}` });
  await expect(ladder.getByText('Passed', { exact: true })).toHaveCount(0);
  await expect(ladder.getByText('Resume', { exact: true })).toHaveCount(0);
});

test('the topic page starts topic practice on its topic', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/topic/Q05/');
  await page.getByRole('link', { name: 'Practise this topic' }).click();
  await expect(page).toHaveURL(/\/practice\/play\/\?mode=topic&scope=Q05$/);
  await expect(question(page)).toContainText('Question 1 of 10');
  await expect(wayBack(page, 'Back to practice', 'Practice')).toBeVisible();
});

test('fresh questions run and show a result', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q', events: [startedQ05] });
  await page.goto('/practice/');
  await expect(tile(page, 'Fresh questions')).toContainText('10 questions from 1 topic');
  await tileLink(page, 'Fresh questions').click();
  await expect(page).toHaveURL(/\/practice\/play\/\?mode=fresh&scope=Q$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Fresh questions' })).toBeVisible();
  await playSet(page, 10);
  await expect(page.getByRole('link', { name: 'Back to practice' })).toHaveCount(1);

  // Practise again starts a new set; leaving part-way just ends it.
  await page.getByRole('button', { name: 'Practise again' }).click();
  await expect(question(page)).toContainText('Question 1 of 10');
  await answerCorrectly(page);
  await wayBack(page, 'Back to practice', 'Practice').click();
  await expect(page).toHaveURL(/\/practice\/$/);

  await page.goto('/');
  await expect(page.getByText('Pick up where you left off')).toHaveCount(0);
});

test('smart practice runs from the hub', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q', events: [startedQ05] });
  await page.goto('/practice/');
  await expect(tile(page, 'Smart practice')).toContainText('10 questions from 1 topic');
  await tileLink(page, 'Smart practice').click();
  await expect(page).toHaveURL(/\/practice\/play\/\?mode=smart&scope=Q$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Smart practice' })).toBeVisible();
  await playSet(page, 10);
  await expect(page.getByRole('link', { name: 'Back to practice' })).toHaveCount(1);

  // Focused on a topic, it is that topic alone.
  await page.getByRole('region', { name: 'Practice complete' }).getByRole('link', { name: 'Back to practice' }).click();
  await chooseFocus(page, TOPIC);
  await tileLink(page, 'Smart practice').click();
  await expect(page).toHaveURL(/\/practice\/play\/\?mode=smart&scope=Q05$/);
  await expect(page.getByRole('heading', { level: 1, name: `Smart practice: ${TOPIC}` })).toBeVisible();
  await expect(question(page)).toContainText('Question 1 of 10');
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
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });

    test('the practice screens pass an accessibility check', async ({ page }) => {
      await seedLearner(page, { courseId: 'Q', events: [startedQ05] });
      await page.goto('/practice/');
      await expect(tile(page, 'Revise cards')).toContainText(/\d+ due/);
      await chooseFocus(page, TOPIC);
      await expect(focusGroup(page).getByRole('radio', { name: TOPIC })).toBeChecked();
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      await expectAccessible(page, 'hub');

      await page.goto('/practice/topic/');
      await expect(page.getByRole('heading', { level: 1, name: 'Topic practice' })).toBeVisible();
      await expectAccessible(page, 'topic picker');
    });
  });
}
