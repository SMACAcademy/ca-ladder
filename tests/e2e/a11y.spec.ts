import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalScroll, greeting, openSession, passed, seedLearner } from './helpers';

const PASSED_TWO = [passed('A09.L01'), passed('A09.L02')];
const MCQ_QUESTION = 'gen:A09.mcq-method-suits-asset:1:101';

/** The answer buttons of the question on screen. */
const options = (page: Page) => page.getByRole('radiogroup').getByRole('radio');

test('keyboard-only completes an mcq question', async ({ page }) => {
  await seedLearner(page, {
    settings: { unlockAll: true, challengeTimer: false },
    events: [openSession('A09.L10', [MCQ_QUESTION])],
  });
  await page.goto('/play/?level=A09.L10');
  const heading = page.getByRole('heading', { level: 2, name: /^Question 1 of 1/ });
  await expect(heading).toBeFocused();

  // Which option is right (test mode marks it), so the keyboard can choose it by its letter.
  const correctIndex = await options(page).evaluateAll((els) => els.findIndex((el) => el.getAttribute('data-testid') === 'correct'));
  expect(correctIndex).toBeGreaterThanOrEqual(0);

  // Tab reaches the answer group as a single stop; its letter key selects the option.
  const first = options(page).first();
  for (let i = 0; i < 10 && !(await first.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(first).toBeFocused();
  // Move the selection to an option that is not the right one, so the letter key must change it.
  await page.keyboard.press('ArrowDown');
  let selected = 1;
  if (correctIndex === selected) {
    await page.keyboard.press('ArrowDown');
    selected = 2;
  }
  await expect(options(page).nth(selected)).toBeChecked();
  expect(selected).not.toBe(correctIndex);
  await page.keyboard.press(String.fromCharCode(97 + correctIndex));
  await expect(options(page).nth(selected)).not.toBeChecked();
  await expect(options(page).nth(correctIndex)).toBeChecked();
  await expect(options(page).nth(correctIndex)).toBeFocused();

  // Tab moves on to Submit, and Enter marks the answer.
  const submit = page.getByRole('button', { name: 'Submit' });
  for (let i = 0; i < 6 && !(await submit.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(submit).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeFocused();

  // The result is reached from the keyboard too.
  const next = page.getByRole('button', { name: 'See your result' });
  for (let i = 0; i < 10 && !(await next.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(next).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 2, name: /^Level passed|^Not passed yet/ })).toBeVisible();
});

test('escape closes a sheet and returns focus', async ({ page }) => {
  await seedLearner(page, { events: PASSED_TWO });
  await page.goto('/settings/');
  const opener = page.getByRole('button', { name: 'Reset progress' });
  await opener.focus();
  await page.keyboard.press('Enter');

  const sheet = page.getByRole('dialog', { name: /^Reset .* progress\?$/ });
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(opener).toBeFocused();

  // Nothing was reset by closing it.
  await page.goto('/course/A/');
  await expect(page.getByText('2 of 11 levels passed')).toBeVisible();
});

/** The transition length of an answer button, which is animated unless motion is reduced. */
async function answerTransition(page: Page): Promise<string> {
  await page.goto('/play/?level=A09.L03');
  await expect(options(page).first()).toBeVisible();
  return options(page).first().evaluate((el) => getComputedStyle(el).transitionDuration);
}

test.describe('reduced motion', () => {
  test('reduced motion removes transitions', async ({ page }) => {
    await seedLearner(page, { events: PASSED_TWO });

    // Baseline: the buttons animate (so the check below means something).
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    expect(await answerTransition(page)).not.toBe('0s');

    // The device preference removes the transition.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => answerTransition(page)).toBe('0s');
  });

  test('the motion setting removes transitions without the device preference', async ({ page }) => {
    await seedLearner(page, { events: PASSED_TWO, settings: { reducedMotion: 'on' } });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    expect(await answerTransition(page)).toBe('0s');
    await expect(page.locator('html')).toHaveClass(/reduce-motion/);
  });
});

test('no horizontal scroll at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { events: PASSED_TWO });

  const screens: { path: string; ready: () => Promise<void> }[] = [
    { path: '/', ready: () => expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible() },
    { path: '/course/A/', ready: () => expect(page.getByRole('heading', { level: 1, name: 'Accounting' })).toBeVisible() },
    {
      path: '/topic/A09/',
      ready: () => expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible(),
    },
    { path: '/play/?level=A09.L03', ready: () => expect(page.getByRole('heading', { level: 2, name: /^Question 1 of/ })).toBeVisible() },
    { path: '/cards/', ready: () => expect(page.getByText(/cards to go through today/)).toBeVisible() },
    { path: '/settings/', ready: () => expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible() },
    { path: '/learners/', ready: () => expect(page.getByRole('heading', { level: 1, name: 'Learners' })).toBeVisible() },
  ];
  for (const screen of screens) {
    await page.goto(screen.path);
    await screen.ready();
    expect(await page.evaluate(() => window.innerWidth), screen.path).toBe(320);
    await expectNoHorizontalScroll(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), screen.path).toBeLessThanOrEqual(320);
  }
});

test.describe('dark theme', () => {
  test.use({ colorScheme: 'dark' });

  test('dark theme contrast smoke', async ({ page }, testInfo) => {
    await seedLearner(page, { events: PASSED_TWO });

    const pages = [
      { name: 'home', path: '/', ready: () => expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible() },
      { name: 'play', path: '/play/?level=A09.L03', ready: () => expect(page.getByRole('heading', { level: 2, name: /^Question 1 of/ })).toBeVisible() },
    ];
    for (const { name, path, ready } of pages) {
      await page.goto(path);
      await ready();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

      // The dev server's own overlay is not the app.
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      const summary = results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 5),
      }));
      for (const v of summary.filter((s) => s.impact === 'moderate' || s.impact === 'minor')) {
        testInfo.annotations.push({ type: `axe-${v.impact}`, description: `${name}: ${v.id} (${v.nodes.join(', ')})` });
      }
      const blocking = summary.filter((s) => s.impact === 'serious' || s.impact === 'critical');
      expect(blocking, `${name}: ${JSON.stringify(blocking, null, 2)}`).toEqual([]);
    }
  });
});
