import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { passed, seedLearner } from './helpers';

const LESSON_URL = '/play/?level=A09.L01';
const CARDS_URL = '/play/?level=A09.L02';
const outline = JSON.parse(readFileSync('src/generated/outline.json', 'utf8')) as {
  courses: { id: string; units: { topics: { id: string; counts: { cards: number } }[] }[] }[];
};
const A09_CARDS = outline.courses.flatMap((c) => c.units.flatMap((u) => u.topics)).find((t) => t.id === 'A09')?.counts.cards ?? 0;

const ladder = (page: Page) => page.getByRole('list', { name: 'Levels in Depreciation and amortisation' });

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

/** Turns the card on screen over and grades it. */
async function gradeCard(page: Page, grade: 'Again' | 'Good' | 'Easy'): Promise<void> {
  await page.getByRole('button', { name: /Tap to show the answer/ }).click();
  await page.getByRole('button', { name: grade, exact: true }).click();
}

test('lesson completes and unlocks cards', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page);
  await page.goto('/topic/A09/');
  await ladder(page).getByRole('link', { name: /Lesson: sharing the cost of an asset/ }).click();
  await expect(page).toHaveURL(/\/play\/\?level=A09\.L01$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Lesson: sharing the cost of an asset' })).toBeVisible();
  await expectNoHorizontalScroll(page);

  // The steps are an accordion: the first step is open, the others open on request.
  const first = page.getByRole('button', { name: 'The facts' });
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  const second = page.getByRole('button', { name: /^Working note 1/ });
  await expect(second).toHaveAttribute('aria-expanded', 'false');
  await second.click();
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await second.click();
  await expect(second).toHaveAttribute('aria-expanded', 'false');

  // Checks are marked in place, with feedback, and each right answer earns xp.
  const checks = page.getByRole('heading', { level: 2, name: /^Quick check \d of 2/ });
  await expect(checks).toHaveCount(2);
  const numeric = page.locator('input[data-correct]');
  await numeric.fill((await numeric.getAttribute('data-correct')) ?? '');
  await page.getByRole('button', { name: 'Check answer' }).first().click();
  await expect(page.getByRole('heading', { level: 3, name: 'Correct' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Correct' })).toBeFocused();
  await expect(page.getByText('+10 XP', { exact: true })).toBeVisible();

  await page.getByTestId('correct').click();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByRole('heading', { level: 3, name: 'Correct' })).toHaveCount(2);
  await expectNoHorizontalScroll(page);

  await page.getByRole('button', { name: 'Finish lesson' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Lesson complete' })).toBeFocused();
  await expect(page.getByText('1 of 1 star')).toBeVisible();
  // Two checks (10 each), the first-pass bonus (50) and the daily goal bonus (25).
  await expect(page.getByText('+95 XP this time')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Next level' })).toHaveAttribute('href', '/play/?level=A09.L02');

  await page.getByRole('link', { name: 'Back to topic' }).click();
  const rung = ladder(page).getByRole('listitem').nth(0);
  await expect(rung).toContainText('Passed');
  await expect(rung).toContainText('1 of 1 star');
  // Finishing the lesson left no unfinished run behind.
  await expect(page.getByText('Resume', { exact: true })).toHaveCount(0);

  await ladder(page).getByRole('link', { name: /Cards: rules, formats and shortcuts/ }).click();
  await expect(page.getByText(`Card 1 of ${A09_CARDS}`)).toBeVisible();
});

test('lesson checks do not stop the lesson being finished', async ({ page }) => {
  await seedLearner(page);
  await page.goto(LESSON_URL);
  await page.getByRole('button', { name: 'Finish lesson' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Lesson complete' })).toBeVisible();
  // Pass bonus only; no check was answered.
  await expect(page.getByText(/^\+(50|75) XP this time$/)).toBeVisible();
});

test('"Read it again" right after finishing starts a run with a new id and no second pass bonus', async ({ page }) => {
  await seedLearner(page);
  await page.goto(LESSON_URL);
  await page.getByRole('button', { name: 'Finish lesson' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Lesson complete' })).toBeVisible();
  await page.getByRole('button', { name: 'Read it again' }).click();
  await page.getByRole('button', { name: 'Finish lesson' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Lesson complete' })).toBeVisible();

  const results = await page.evaluate(
    () =>
      new Promise<{ sessionIds: string[]; passBonuses: number }>((resolve, reject) => {
        const open = indexedDB.open('foundation-ladder');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction('events').objectStore('events').getAll();
          all.onerror = () => reject(all.error);
          all.onsuccess = () => {
            const events = all.result as { type: string; payload: { sessionId?: string; reason?: string } }[];
            resolve({
              sessionIds: events.filter((e) => e.type === 'level_result').map((e) => e.payload.sessionId ?? ''),
              passBonuses: events.filter((e) => e.type === 'xp' && e.payload.reason === 'level_pass').length,
            });
          };
        };
      }),
  );
  expect(results.sessionIds).toHaveLength(2);
  expect(new Set(results.sessionIds).size).toBe(2);
  expect(results.passBonuses).toBe(1);
});

test('lesson diagram is exposed as an image with alt text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page);
  await page.goto(LESSON_URL);

  const diagram = page.getByRole('img', { name: /^Line chart of the van/ });
  await expect(diagram).toBeVisible();
  // Inline drawing, scaled to the screen, drawn in the text colour.
  const svg = diagram.locator('svg');
  await expect(svg).toHaveCount(1);
  await expect(svg).not.toHaveAttribute('role', /./);
  await expect(svg).not.toHaveAttribute('width', /./);
  await svg.scrollIntoViewIfNeeded();
  const box = await svg.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(200);
  expect(box?.width ?? 0).toBeLessThanOrEqual(320);
  await expectNoHorizontalScroll(page);
});

test('grading cards schedules reviews', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page);
  await page.goto(CARDS_URL);
  await expect(page.getByRole('heading', { level: 1, name: 'Cards: rules, formats and shortcuts' })).toBeVisible();

  for (let n = 1; n <= A09_CARDS; n += 1) {
    await expect(page.getByText(`Card ${n} of ${A09_CARDS}`)).toBeVisible();
    // The grades appear only once the card is turned over.
    await expect(page.getByRole('button', { name: 'Easy', exact: true })).toHaveCount(0);
    const front = page.getByRole('button', { name: /^Front / });
    await expect(front).toHaveAttribute('aria-expanded', 'false');
    // Focus returns to the front of each new card after the first.
    if (n > 1) await expect(front).toBeFocused();
    await front.press('Enter');
    await expect(page.getByTestId('card-back')).toContainText('Usual mistake:');
    await expect(front).toHaveAttribute('aria-expanded', 'true');
    await expectNoHorizontalScroll(page);
    await page.getByRole('button', { name: 'Easy', exact: true }).click();
  }

  await expect(page.getByRole('heading', { level: 2, name: 'Cards complete' })).toBeFocused();
  await expect(page.getByText(`You went through all ${A09_CARDS} cards.`)).toBeVisible();
  // Every card (2 each), the first-pass bonus (50) and the daily goal bonus (25).
  await expect(page.getByText(`+${A09_CARDS * 2 + 75} XP this time`)).toBeVisible();
  await page.getByRole('link', { name: 'Back to topic' }).click();
  await expect(ladder(page).getByRole('listitem').nth(1)).toContainText('Passed');

  // Easy puts every card days away, so nothing from this course is due.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Cards' }).click();
  await expect(page).toHaveURL(/\/cards\/$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Nothing due — come back tomorrow' })).toBeVisible();
});

test('a card marked Again comes back at the end of the run', async ({ page }) => {
  await seedLearner(page);
  await page.goto(CARDS_URL);

  await gradeCard(page, 'Again');
  for (let n = 2; n <= A09_CARDS; n += 1) {
    await expect(page.getByText(`Card ${n} of ${A09_CARDS}`)).toBeVisible();
    await gradeCard(page, 'Good');
  }
  await expect(page.getByText(`Card ${A09_CARDS} of ${A09_CARDS}`)).toBeVisible();
  await expect(page.getByText('Going over the cards you marked Again. 1 left.')).toBeVisible();
  await gradeCard(page, 'Easy');
  await expect(page.getByRole('heading', { level: 2, name: 'Cards complete' })).toBeVisible();

  // Good leaves a card due tomorrow, so the review page has nothing for today either.
  await page.goto('/cards/');
  await expect(page.getByRole('heading', { level: 2, name: 'Nothing due — come back tomorrow' })).toBeVisible();
});

test('cards page shows the empty state when nothing is due', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const later = Date.now() + 3 * 86_400_000;
  await seedLearner(page, {
    events: Array.from({ length: A09_CARDS }, (_, i) => ({
      type: 'card_review',
      payload: {
        cardId: `A09.card-${String(i + 1).padStart(2, '0')}`,
        topicId: 'A09',
        grade: 'easy',
        nextDue: later,
        interval: 3,
        state: 'known',
      },
    })),
  });
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Cards' }).click();
  await expect(page).toHaveURL(/\/cards\/$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Nothing due — come back tomorrow' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to Accounting' })).toHaveAttribute('href', '/course/A/');
  await expectNoHorizontalScroll(page);
});

test('cards review runs the due cards without a level result', async ({ page }) => {
  // Cards come only from topics the learner has started: here A09, by its lesson.
  await seedLearner(page, { events: [passed('A09.L01', 1)] });
  await page.goto('/cards/');

  // A new learner meets at most ten new cards at a time.
  const count = Math.min(10, A09_CARDS);
  await expect(page.getByText(`${count} cards to go through today.`)).toBeVisible();
  for (let n = 1; n <= count; n += 1) {
    await expect(page.getByText(`Card ${n} of ${count}`)).toBeVisible();
    await gradeCard(page, 'Easy');
  }
  await expect(page.getByRole('heading', { level: 2, name: 'All caught up' })).toBeFocused();
  await expect(page.getByText(`You reviewed ${count} cards.`)).toBeVisible();
  // Cards reviewed here do not pass the cards level.
  await page.goto('/topic/A09/');
  await expect(ladder(page).getByRole('listitem').nth(1)).not.toContainText('Passed');
});

test('cards page has nothing to review before any topic is started', async ({ page }) => {
  await seedLearner(page);
  await page.goto('/cards/');
  await expect(page.getByRole('heading', { level: 2, name: 'Nothing due — come back tomorrow' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to Accounting' })).toHaveAttribute('href', '/course/A/');
});
