import { expect, test, type Page } from '@playwright/test';
import { PAGES_BASE } from '../../playwright.pages.config';

/**
 * The app as GitHub Pages serves it: under PAGES_BASE, with nothing at the domain's root. Paths here are relative
 * (no leading "/"), so they resolve under the base path; anything the app asks for at the root fails the test.
 */

type Bridge = { __fl?: { seedLearner: (fixture: unknown) => Promise<string> } };

const passed = (levelId: string) => ({
  type: 'level_result',
  payload: { sessionId: `seed:${levelId}`, levelId, score: 1, max: 1, passed: true, stars: 3, questionIds: [] },
});

/** Opens the app, waits for the test bridge and seeds a learner (see src/test/seed.ts). */
async function seedLearner(page: Page, events: unknown[] = []): Promise<void> {
  await page.goto('learners/');
  await page.waitForFunction(() => Boolean((window as unknown as Bridge).__fl));
  await page.evaluate((e) => (window as unknown as Required<Bridge>).__fl.seedLearner({ events: e }), events);
}

/**
 * A segment prefetch file. In a static export Next's client asks for `__next.<segments>.txt` while the build writes
 * `__next.<segment>/__PAGE__.txt`, at the root as under a base path; the prefetch then fails and navigation falls
 * back to the page's own payload. Not caused by the base path, so not counted here.
 */
const SEGMENT_PREFETCH = /\/__next\.[^/]+\.txt$/;

/** Every same-origin request that failed or left the base path, collected while `run` goes. */
async function strayRequests(page: Page, run: () => Promise<void>): Promise<string[]> {
  const stray: string[] = [];
  const onResponse = (response: { url: () => string; status: () => number }) => {
    const url = new URL(response.url());
    if (url.origin !== new URL(page.url() || 'http://localhost').origin) return;
    if (response.status() === 404 && SEGMENT_PREFETCH.test(url.pathname)) return;
    if (!url.pathname.startsWith(`${PAGES_BASE}/`) || response.status() >= 400) stray.push(`${response.status()} ${url.pathname}`);
  };
  page.on('response', onResponse);
  try {
    await run();
  } finally {
    page.off('response', onResponse);
  }
  return stray;
}

const heading = (page: Page, name: string | RegExp) => page.getByRole('heading', { level: 1, name });

test('a new visitor sees the landing page, then makes a learner, under the base path, and nothing is asked for outside it', async ({ page }) => {
  const stray = await strayRequests(page, async () => {
    await page.goto('');
    // A first visit lands on the landing page, which leads on to the form.
    await expect(page).toHaveURL(new RegExp(`${PAGES_BASE}/welcome/$`));
    await page.getByRole('link', { name: 'Start climbing' }).first().click();
    await expect(page).toHaveURL(new RegExp(`${PAGES_BASE}/learners/$`));
    await page.getByLabel('Nickname').fill('Asha');
    await page.getByLabel('Paper').selectOption({ label: 'Accounting' });
    await page.getByRole('radio', { name: '50 XP' }).check();
    await page.getByRole('button', { name: 'Create learner' }).click();
    await expect(page).toHaveURL(new RegExp(`${PAGES_BASE}/$`));
    await expect(heading(page, /^Good (morning|afternoon|evening), Asha$/)).toBeVisible();
    // The outline came from the base path: the paper's topics are listed.
    await page.goto('course/A/');
    await expect(page.getByRole('link', { name: 'Depreciation and amortisation' })).toBeVisible();
  });
  expect(stray).toEqual([]);
});

test('a level plays, and the topic page and its quick sheet open', async ({ page }) => {
  await seedLearner(page, [passed('A09.L01'), passed('A09.L02')]);
  const stray = await strayRequests(page, async () => {
    await page.goto('play/?level=A09.L03');
    await expect(page.getByRole('heading', { level: 2, name: /^Question 1 of 10/ })).toBeVisible();
    await page.getByTestId('correct').click();
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeVisible();
    await page.goto('topic/A09/');
    await expect(heading(page, 'Depreciation and amortisation')).toBeVisible();
    // The cheat sheet links carry the base path, and the PDF is there.
    const sheet = page.getByRole('link', { name: /^Sheet 3 of 8: / });
    await expect(sheet).toHaveAttribute('href', `${PAGES_BASE}/cheat-sheets/accounting/accounting-cheat-sheet-3-of-8.pdf`);
    const pdf = await page.request.get(`${PAGES_BASE}/cheat-sheets/accounting/accounting-cheat-sheet-3-of-8.pdf`);
    expect(pdf.status()).toBe(200);
    await page.goto('topic/A09/sheet/');
    await expect(heading(page, 'Quick sheet: Depreciation and amortisation')).toBeVisible();
  });
  expect(stray).toEqual([]);
});

test('the manifest, its icons and the Keypad Coach are found under the base path', async ({ page, request }) => {
  await seedLearner(page);
  await page.goto('practice/');
  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestHref).toBe(`${PAGES_BASE}/manifest.webmanifest`);
  const manifest = await (await request.get('manifest.webmanifest')).json();
  // Relative entries resolve against the manifest's own URL, so they stay under the base path.
  for (const entry of [manifest.start_url, manifest.scope, ...manifest.icons.map((i: { src: string }) => i.src)]) {
    const url = new URL(entry, new URL(`${PAGES_BASE}/manifest.webmanifest`, 'http://localhost'));
    expect(url.pathname.startsWith(`${PAGES_BASE}/`), entry).toBe(true);
    expect((await request.get(url.pathname.slice(PAGES_BASE.length + 1))).status(), entry).toBe(200);
  }

  const coach = page.getByRole('link', { name: 'Calculator practice' }).first();
  await expect(coach).toHaveAttribute('href', `${PAGES_BASE}/numpad/`);
  await coach.click();
  await expect(page).toHaveURL(new RegExp(`${PAGES_BASE}/numpad/$`));
  // A wide and a narrow "Back to the app" exist; only one shows at a time. The Keypad Coach greets a first visit
  // with a dialog that can open over it at any moment, and only the link's target is under test, so the link is
  // followed by a DOM click, which no overlay can intercept.
  await page.getByRole('link', { name: 'Back to the app' }).filter({ visible: true }).evaluate((link: HTMLAnchorElement) => link.click());
  await expect(page).toHaveURL(new RegExp(`${PAGES_BASE}/$`));
});

test('a shared link shows a preview: full addresses to the picture, which is served', async ({ request }) => {
  const live = `https://smacacademy.github.io${PAGES_BASE}`;
  for (const path of ['', 'welcome/']) {
    // Other sites read the built HTML without running it, so the tags must be there, with the live address.
    const html = await (await request.get(path)).text();
    const meta = (key: string) => new RegExp(`<meta (property|name)="${key}" content="([^"]*)"`).exec(html)?.[2];
    expect(meta('og:image')).toBe(`${live}/share/ca-ladder.png`);
    expect(meta('og:image:width')).toBe('1200');
    expect(meta('og:url')).toBe(`${live}/`);
    expect(meta('og:title')).toMatch(/^CA Ladder/);
    expect(meta('twitter:card')).toBe('summary_large_image');
  }
  const picture = await request.get('share/ca-ladder.png');
  expect(picture.status()).toBe(200);
  expect(picture.headers()['content-type']).toBe('image/png');
});

test('the worker controls the app under the base path, and a downloaded paper plays offline', async ({ page, context }) => {
  await seedLearner(page, [passed('A09.L01'), passed('A09.L02')]);
  await page.goto('?__sw=1');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(new URL(scope).pathname).toBe(`${PAGES_BASE}/`);

  await page.goto('course/A/');
  const card = page.getByRole('region', { name: 'Offline use', exact: true });
  await card.getByRole('button', { name: 'Download Accounting for offline use' }).click();
  // 224 files: allow for a busy machine.
  await expect(card.getByRole('status')).toHaveText('Downloaded. Accounting works on this device without a connection.', { timeout: 30_000 });

  await context.setOffline(true);
  await page.goto('');
  await expect(heading(page, /^Good (morning|afternoon|evening)/)).toBeVisible();
  // Never opened online: the topic page and its level can only come from the download.
  await page.goto('topic/A09/');
  await expect(heading(page, 'Depreciation and amortisation')).toBeVisible();
  await page.goto('play/?level=A09.L03');
  await expect(page.getByRole('heading', { level: 2, name: /^Question 1 of 10/ })).toBeVisible();
  // A page never saved shows the offline page, served under the base path too.
  await page.goto('never-visited/');
  await expect(heading(page, 'You are offline')).toBeVisible();
  await context.setOffline(false);
});
