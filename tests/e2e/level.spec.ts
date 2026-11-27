import { expect, test, type Page } from '@playwright/test';
import { openSession, passed, seedLearner, wayBack } from './helpers';

const QUESTION = /^Question \d+ of \d+/;

function questionHeading(page: Page) {
  return page.getByRole('heading', { level: 2, name: QUESTION });
}

/** Picks the option test mode marks as correct, submits and waits for the feedback. */
async function answerCorrectly(page: Page): Promise<void> {
  await page.getByTestId('correct').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeVisible();
}

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

const ladder = (page: Page) => page.getByRole('list', { name: 'Levels in Depreciation and amortisation' });

test('completes the A09 recognition level on phone', async ({ page }) => {
  await seedLearner(page, { events: [passed('A09.L01'), passed('A09.L02')] });
  await page.goto('/topic/A09/');
  await ladder(page).getByRole('link', { name: /Spot the idea/ }).click();
  await expect(page).toHaveURL(/\/play\/\?level=A09\.L03$/);

  for (let n = 1; n <= 10; n += 1) {
    await expect(questionHeading(page)).toContainText(`Question ${n} of 10`);
    // Focus moves to the question heading for each question, then to the feedback heading.
    await expect(questionHeading(page)).toBeFocused();
    await answerCorrectly(page);
    await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeFocused();
    await page.getByRole('button', { name: n < 10 ? 'Next' : 'See your result', exact: true }).click();
  }

  await expect(page.getByRole('heading', { level: 2, name: 'Level passed' })).toBeVisible();
  await expect(page.getByText('3 of 3 stars')).toBeVisible();
  await expect(page.getByText(/^(\d+) of \1 marks \(100%\)$/)).toBeVisible();
  // True/false questions are in the mix, so there is no negative-marking figure.
  await expect(page.getByText(/negative marking/)).toHaveCount(0);
  // Ten answers right first time (15 each), the first-pass bonus (50) and the daily goal bonus (25).
  await expect(page.getByText('+225 XP this time')).toBeVisible();
  await expectNoHorizontalScroll(page);

  await page.getByRole('link', { name: 'Back to topic' }).click();
  const rung = ladder(page).getByRole('listitem').nth(2);
  await expect(rung).toContainText('Passed');
  await expect(rung).toContainText('3 of 3 stars');
});

test('persists mid-level progress across reload', async ({ page }) => {
  await seedLearner(page, { events: [passed('A09.L01'), passed('A09.L02')] });
  await page.goto('/play/?level=A09.L03');
  for (let n = 1; n <= 2; n += 1) {
    await expect(questionHeading(page)).toContainText(`Question ${n} of 10`);
    await answerCorrectly(page);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await expect(questionHeading(page)).toContainText('Question 3 of 10');
  const before = await page.getByRole('main').getByRole('paragraph').first().textContent();

  await page.reload();
  await expect(questionHeading(page)).toContainText('Question 3 of 10');
  // The same question comes back, and the two answers still count.
  await expect(page.getByRole('main').getByRole('paragraph').first()).toHaveText(before ?? '');
  await expect(page.getByRole('progressbar', { name: 'Questions answered' })).toHaveAttribute('aria-valuenow', '2');
});

test('format input gives part credit', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, {
    settings: { unlockAll: true },
    events: [openSession('A09.L06', ['gen:A09.format-asset-account-one-year:1:101'])],
  });
  await page.goto('/play/?level=A09.L06');
  await expect(questionHeading(page)).toContainText('Question 1 of 1');

  const rows = page.getByRole('table').filter({ has: page.locator('select') }).locator('tbody tr');
  await expect(rows).toHaveCount(6);
  // The given opening balance is printed and cannot be edited.
  await expect(rows.nth(0)).toContainText('To Balance b/d');
  await expect(rows.nth(0)).toContainText('given');
  await expect(rows.nth(0).locator('input, select')).toHaveCount(0);
  await expectNoHorizontalScroll(page);

  // Two of the five rows to fill are answered correctly (typed in Indian grouping); the rest stay blank.
  for (const r of [1, 2]) {
    const row = rows.nth(r);
    const select = row.locator('select');
    await select.selectOption(String(await select.getAttribute('data-correct')));
    for (const cell of await row.locator('input').all()) {
      const value = (await cell.getAttribute('data-correct')) ?? '';
      if (value) await cell.fill(Number(value).toLocaleString('en-IN'));
    }
  }
  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(page.getByRole('heading', { level: 2, name: 'Partly right' })).toBeVisible();
  await expect(page.getByText('1.33 of 4 marks', { exact: true })).toBeVisible();
  const review = page.getByRole('table', { name: /^Correct / });
  await expect(review.getByText('you had this')).toHaveCount(2);
  await expect(review.getByText('you missed this')).toHaveCount(4);
  await expectNoHorizontalScroll(page);
});

test('challenge timeout shows the answer', async ({ page }) => {
  await page.clock.install();
  await seedLearner(page, {
    settings: { unlockAll: true },
    events: [openSession('A09.L10', ['gen:A09.mcq-method-suits-asset:1:101'])],
  });
  await page.goto('/play/?level=A09.L10');
  await expect(questionHeading(page)).toContainText('Question 1 of 1');
  await expect(page.getByRole('timer')).toHaveAttribute('aria-label', /^Time left: 4\d seconds$/);
  await expect(page.getByRole('button', { name: 'Skip (scores 0)' })).toBeVisible();

  await page.clock.fastForward('00:50');

  await expect(page.getByRole('heading', { level: 2, name: 'Time is up' })).toBeVisible();
  await expect(page.getByText(/^0 of \d+ marks?$/)).toBeVisible();
  await expect(page.getByText('Correct answer')).toBeVisible();
  // Screen readers hear a one-line summary, not the whole feedback.
  await expect(page.locator('main p.sr-only[aria-live="polite"]')).toHaveText(/^Time is up, 0 of \d+ marks?$/);
  await page.getByRole('button', { name: 'See your result' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Not passed yet' })).toBeVisible();
  // An MCQ-only level shows the exam figure; a timed-out question is unanswered, not wrong.
  await expect(page.getByText('With exam negative marking: 0 out of 1')).toBeVisible();
});

test('resume chip appears on the ladder after leaving mid-level', async ({ page }) => {
  await seedLearner(page, { events: [passed('A09.L01'), passed('A09.L02')] });
  await page.goto('/play/?level=A09.L03');
  await answerCorrectly(page);
  await wayBack(page, 'Back to Depreciation and amortisation', 'Depreciation and amortisation').click();

  await expect(ladder(page).getByRole('listitem').nth(2)).toContainText('Resume');
  await ladder(page).getByRole('link', { name: /Spot the idea/ }).click();
  await expect(questionHeading(page)).toContainText('Question 2 of 10');
  await expect(page.getByRole('progressbar', { name: 'Questions answered' })).toHaveAttribute('aria-valuenow', '1');
});

test('level from another course asks to switch', async ({ page }) => {
  await seedLearner(page, { courseId: 'A', settings: { unlockAll: true } });
  await page.goto('/play/?level=Q05.L03');
  await expect(page.getByText('This level is in Quantitative Aptitude. Switch your paper to play it.')).toBeVisible();
  await page.getByRole('button', { name: 'Switch to Quantitative Aptitude' }).click();
  await expect(questionHeading(page)).toContainText('Question 1 of');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Learn' }).click();
  await expect(page).toHaveURL(/\/course\/Q\/$/);
});
