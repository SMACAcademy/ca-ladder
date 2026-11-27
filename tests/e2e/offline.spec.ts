import { expect, test, type Page } from '@playwright/test';
import { greeting, isStatic, passed, seedLearner, topicSummary } from './helpers';

// The worker is registered by production builds only, so these run against the static export.
test.skip(!isStatic, 'The service worker is not registered by `next dev`; run with BASE=static.');

/** Visits the app with the worker switched on and waits until it controls the page. */
async function visitUntilControlled(page: Page): Promise<void> {
  await page.goto('/?__sw=1');
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/** The page was answered by the worker (so a pass cannot come from the browser's HTTP cache alone). */
async function expectControlled(page: Page): Promise<void> {
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
}

const NOT_ON_DEVICE = "This topic isn't on this device yet. Connect once, or download this paper for offline use.";

test('reload offline after first visit works', async ({ page, context }) => {
  await seedLearner(page, { events: [passed('A09.L01'), passed('A09.L02')] });
  await visitUntilControlled(page);
  // The install saves the app shell; a topic's own code is kept once the topic has been opened.
  await page.goto('/play/?level=A09.L03');
  await expect(page.getByRole('heading', { level: 2, name: /^Question 1 of 10/ })).toBeVisible();
  // A topic page is not part of the shell either: opening it online keeps it.
  await page.goto('/topic/A09/');
  await expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();

  await context.setOffline(true);

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  await expectControlled(page);
  await expect(page.getByText('Offline', { exact: true })).toBeVisible();

  await page.goto('/topic/A09/');
  await expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Levels in Depreciation and amortisation' }).getByRole('listitem')).toHaveCount(11);
  await expectControlled(page);

  // A level can be played and answered without a connection.
  await page.goto('/play/?level=A09.L03');
  await expect(page.getByRole('heading', { level: 2, name: /^Question 1 of 10/ })).toBeVisible();
  await expectControlled(page);
  await page.getByTestId('correct').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeVisible();

  await context.setOffline(false);
});

test('offline page shows for uncached route', async ({ page, context }) => {
  await seedLearner(page);
  await visitUntilControlled(page);

  await context.setOffline(true);

  await page.goto('/never-visited/');
  await expect(page.getByRole('heading', { level: 1, name: 'You are offline' })).toBeVisible();
  await expectControlled(page);
  await page.getByRole('link', { name: 'Go to Home' }).click();
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  await expectControlled(page);

  await context.setOffline(false);
});

test('download a paper then play its topic offline', async ({ page, context }) => {
  await seedLearner(page, { events: [passed('A09.L01'), passed('A09.L02')] });
  await visitUntilControlled(page);

  await page.goto('/course/A/');
  const card = page.getByRole('region', { name: 'Offline use', exact: true });
  await expect(card.getByRole('status')).toHaveText(/^Accounting is not on this device yet/);
  await card.getByRole('button', { name: 'Download Accounting for offline use' }).click();
  await expect(card.getByRole('status')).toHaveText('Downloaded. Accounting works on this device without a connection.');
  await expect(card.getByRole('button')).toHaveCount(0);

  await context.setOffline(true);

  // The topic was never opened, so its code can only come from the download.
  await page.goto('/play/?level=A09.L03');
  await expect(page.getByRole('heading', { level: 2, name: /^Question 1 of 10/ })).toBeVisible();
  await expectControlled(page);
  await page.getByTestId('correct').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeVisible();

  // The summary comes with the topic's page.
  await page.goto('/topic/A09/');
  await expect(page.getByText(topicSummary('A09'))).toBeVisible();

  await page.goto('/settings/');
  const settings = page.getByRole('region', { name: 'Offline', exact: true });
  await expect(settings.getByText('Downloaded. Accounting works on this device without a connection.')).toBeVisible();
  await expect(settings.getByRole('button', { name: 'Download Quantitative Aptitude for offline use' })).toBeVisible();

  await context.setOffline(false);
});

test('a topic page reached only by client navigation opens offline on a full load', async ({ page, context }) => {
  await seedLearner(page, { events: [passed('A09.L01')] });
  await visitUntilControlled(page);

  // Reached only by clicking through: the browser fetches the page's payload files, never the page itself.
  await page.goto('/course/A/');
  await page.getByRole('link', { name: 'Depreciation and amortisation' }).click();
  await expect(page).toHaveURL(/\/topic\/A09\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible();
  // The worker saves the page alongside its payload; wait until it is there.
  await expect
    .poll(() =>
      page.evaluate(async () => {
        for (const name of await caches.keys()) {
          if (await (await caches.open(name)).match('/topic/A09/index.html')) return true;
        }
        return false;
      }),
    )
    .toBe(true);

  await context.setOffline(true);

  await page.goto('/topic/A09/');
  await expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Levels in Depreciation and amortisation' }).getByRole('listitem')).toHaveCount(11);
  await expectControlled(page);

  await context.setOffline(false);
});

test("downloaded paper's topic page opens offline", async ({ page, context }) => {
  await seedLearner(page, { events: [passed('A09.L01'), passed('A09.L02')] });
  await visitUntilControlled(page);

  await page.goto('/course/A/');
  const card = page.getByRole('region', { name: 'Offline use', exact: true });
  await card.getByRole('button', { name: 'Download Accounting for offline use' }).click();
  await expect(card.getByRole('status')).toHaveText('Downloaded. Accounting works on this device without a connection.');

  await context.setOffline(true);

  // Reached by clicking through from the paper's page (client-side navigation fetches payload files).
  await page.goto('/course/A/');
  await page.getByRole('link', { name: 'Depreciation and amortisation' }).click();
  await expect(page).toHaveURL(/\/topic\/A09\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Levels in Depreciation and amortisation' }).getByRole('listitem')).toHaveCount(11);

  // The topic page was never opened, so it can only come from the download.
  await page.goto('/topic/A09/');
  await expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Levels in Depreciation and amortisation' }).getByRole('listitem')).toHaveCount(11);
  await expectControlled(page);

  // The topic's quick sheet is part of the download too.
  await page.goto('/topic/A09/sheet/');
  await expect(page.getByRole('heading', { level: 1, name: 'Quick sheet: Depreciation and amortisation' })).toBeVisible();
  await expect(page.getByText('Watch out:').first()).toBeVisible();
  await expectControlled(page);

  // A topic of a paper that was not downloaded and never opened shows the offline page.
  await page.goto('/topic/Q05/');
  await expect(page.getByRole('heading', { level: 1, name: 'You are offline' })).toBeVisible();
  await expectControlled(page);

  await context.setOffline(false);
});

test("downloaded paper opens offline with the skin's fonts", async ({ page, context }) => {
  await seedLearner(page, { events: [passed('A09.L01')], settings: { skin: 'lumen', theme: 'dark' } });
  await page.waitForFunction(() => localStorage.getItem('fl-skin') === 'lumen');
  await visitUntilControlled(page);

  await page.goto('/course/A/');
  const card = page.getByRole('region', { name: 'Offline use', exact: true });
  await card.getByRole('button', { name: 'Download Accounting for offline use' }).click();
  await expect(card.getByRole('status')).toHaveText('Downloaded. Accounting works on this device without a connection.');

  await context.setOffline(true);

  // The topic page was never opened, so it comes from the download, and its fonts from the shell.
  await page.goto('/topic/A09/');
  const heading = page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' });
  await expect(heading).toBeVisible();
  await expectControlled(page);
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'lumen');
  expect(await heading.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^outfit/i);
  // The heading's face really loaded (from the cache), rather than falling back. Only the self-hosted face
  // counts: next/font also declares an "outfit Fallback" face on local(Arial), which errors where Arial is
  // not installed (as on the Linux CI runner).
  const outfit = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => /^["']?outfit["']?$/i.test(f.family)).map((f) => f.status);
  });
  expect(outfit).toContain('loaded');
  expect(outfit).not.toContain('error');

  await context.setOffline(false);
});

test('undownloaded topic offline shows a clear message', async ({ page, context }) => {
  await seedLearner(page, { events: [passed('A09.L01'), passed('A09.L02')] });
  await visitUntilControlled(page);

  await context.setOffline(true);

  await page.goto('/play/?level=A09.L03');
  await expect(page.getByRole('heading', { level: 2, name: 'This level could not be opened' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(NOT_ON_DEVICE)).toBeVisible();
  await expectControlled(page);

  // Once connected, trying again opens the level.
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Question 1 of 10/ })).toBeVisible();
});
