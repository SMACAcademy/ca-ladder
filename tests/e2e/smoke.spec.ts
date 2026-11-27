import { expect, test, type Page } from '@playwright/test';
import { createLearner, firstTopicOf, greeting, isStatic, outlineTopicIds, readStore, STORAGE_WARNING } from './helpers';

/** The exam sitting stored for the (only) learner; null when not set. */
const storedSitting = async (page: Page) => (await readStore<{ examSitting?: string }>(page, 'learners'))[0]?.examSitting ?? null;

test.use({ colorScheme: 'light' });

test('creates a learner and lands on home', async ({ page }) => {
  await page.goto('/');
  await createLearner(page);

  const continueCard = page.getByRole('region', { name: 'Next step' });
  await expect(continueCard.getByRole('link', { name: 'Start' })).toHaveAttribute('href', `/play/?level=${outlineTopicIds('A')[0]}.L01`);
  await expect(page.getByRole('region', { name: 'Your papers' }).getByRole('button', { name: /^Accounting/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('progressbar', { name: /XP today/ })).toHaveAttribute('aria-valuemax', '50');
  await expect(page.getByText(STORAGE_WARNING)).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();

  // The learner is remembered: a reload stays on home.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
});

test('theme toggle persists after reload', async ({ page }) => {
  await page.goto('/');
  await createLearner(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings\/$/);
  await page.getByRole('radio', { name: 'Dark' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the exam sitting is kept after reload and can be cleared', async ({ page }) => {
  await page.goto('/');
  await createLearner(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings\/$/);
  const sitting = page.getByRole('main').getByRole('group', { name: 'Exam sitting' });
  await expect(sitting.getByRole('radio', { name: 'Not set' })).toBeChecked();

  await sitting.getByRole('radio', { name: 'January 2027 (3–9 January)' }).check();
  // Reload only once the choice is stored: a reload straight after the tap can cut the write short.
  await expect.poll(() => storedSitting(page)).toBe('jan-2027');
  await page.reload();
  await expect(sitting.getByRole('radio', { name: 'January 2027 (3–9 January)' })).toBeChecked();

  await sitting.getByRole('radio', { name: 'Not set' }).check();
  await expect.poll(() => storedSitting(page)).toBeNull();
  await page.reload();
  await expect(sitting.getByRole('radio', { name: 'Not set' })).toBeChecked();
  await expect(sitting.getByRole('radio', { name: 'May 2027 (dates to be announced)' })).not.toBeChecked();
});

test('the sound switch is off, cannot be changed and says it is coming soon', async ({ page }) => {
  await page.goto('/');
  await createLearner(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Settings' }).click();
  const sound = page.getByRole('switch', { name: 'Sound' });
  await expect(sound).toBeDisabled();
  await expect(sound).not.toBeChecked();
  await expect(sound).toHaveAccessibleDescription(/Coming soon/);
  await expect(page.getByText(/^Coming soon: sounds/)).toBeVisible();
});

test('settings offers no paper download where it cannot work', async ({ page }) => {
  // `next dev` writes no list of topic chunks, as a browser without service workers has no worker.
  test.skip(isStatic, 'The static export can download papers.');
  await page.goto('/');
  await createLearner(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Settings' }).click();
  const offline = page.getByRole('region', { name: 'Offline', exact: true });
  await expect(offline.getByText('Offline download is available in the installed app or a supporting browser.')).toBeVisible();
  await expect(offline.getByRole('button')).toHaveCount(0);
  await expect(offline.getByText(/Download a whole paper/)).toHaveCount(0);
});

test('storage warning shows when indexedDB is blocked', async ({ page }) => {
  await page.goto('/?__noidb=1');
  await createLearner(page, 'Ravi', 'Quantitative Aptitude');

  const warning = page.getByText(STORAGE_WARNING);
  await expect(warning).toBeVisible();
  const continueCard = page.getByRole('region', { name: 'Next step' });
  await expect(continueCard.getByRole('link', { name: 'Start' })).toHaveAttribute('href', `/play/?level=${firstTopicOf('Q').level.id}`);
});

test('a failed outline load offers Try again and then opens', async ({ page }) => {
  let failed = false;
  await page.route('**/outline.2.json', (route) => {
    if (failed) return route.continue();
    failed = true;
    return route.abort();
  });
  await page.goto('/');
  await expect(page.getByText('The topic list could not be loaded')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('The topic list could not be loaded')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
});
