import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { COMBINATIONS, greeting, passed, saveLook, seedLearner } from './helpers';

/** Opens Home with a learner who has started A09, and waits for it. */
async function openHome(page: Page): Promise<void> {
  await seedLearner(page, { events: [passed('A09.L01')] });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
}

/** The palette's key on this device: ⌘ K on Apple devices (the iPad project), Ctrl K elsewhere. */
async function paletteKey(page: Page): Promise<string> {
  const apple = await page.evaluate(() => /mac|iphone|ipad|ipod/i.test(navigator.platform) || /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent));
  return apple ? 'Meta+k' : 'Control+k';
}

/** Presses the palette's key. */
const openPalette = async (page: Page) => page.keyboard.press(await paletteKey(page));

const palette = (page: Page) => page.getByRole('dialog', { name: 'Go to' });
/** Waits for the sheet's rise to end, so axe reads its colours at full opacity. */
const settled = (page: Page) =>
  page.waitForFunction(() =>
    (document.querySelector('dialog[open]')?.getAnimations({ subtree: true }) ?? []).every((a) => a.playState !== 'running'),
  );
const mainNav = (page: Page) => page.getByRole('navigation', { name: 'Main' }).filter({ visible: true });

test('Ctrl K opens "Go to"; typing a topic and Enter goes there', async ({ page }) => {
  await openHome(page);
  await openPalette(page);
  const dialog = palette(page);
  await expect(dialog).toBeVisible();
  const box = dialog.getByRole('combobox');
  await expect(box).toBeFocused();
  // It opens on the pages and ways of practising.
  await expect(dialog.getByRole('option', { name: 'Home' })).toBeVisible();
  await expect(dialog.getByRole('option', { name: 'Marathon' })).toBeVisible();

  await page.keyboard.type('depr');
  await expect(dialog.getByRole('option').first()).toHaveText(/Depreciation and amortisation/);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/topic\/A09\/$/);
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible();
  // Focus is on the new page's content, not back on what was focused before.
  await expect(page.getByRole('main')).toBeFocused();
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('MAIN');
});

test('the other modifier does nothing, and a click on a result goes there', async ({ page }) => {
  await openHome(page);
  const other = (await paletteKey(page)) === 'Meta+k' ? 'Control+k' : 'Meta+k';
  await page.keyboard.press(other);
  await expect(palette(page)).toBeHidden();
  await openPalette(page);
  const dialog = palette(page);
  await expect(dialog).toBeVisible();
  await page.keyboard.type('Progress');
  // "Progress" also matches topics such as "Arithmetic and geometric progressions"; the page is listed first.
  await dialog.getByRole('option', { name: /^Progress/ }).first().click();
  await expect(page).toHaveURL(/\/progress\/$/);
  await expect(page.getByRole('main')).toBeFocused();
});

test('Enter and the arrows while an IME composes do not move or go', async ({ page }) => {
  await openHome(page);
  await openPalette(page);
  const dialog = palette(page);
  const box = dialog.getByRole('combobox');
  await page.keyboard.type('depr');
  const first = await dialog.getByRole('option').first().getAttribute('id');
  await expect(box).toHaveAttribute('aria-activedescendant', first ?? 'missing');

  const composing = (key: string) =>
    box.evaluate((el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, isComposing: true, bubbles: true, cancelable: true })), key);
  expect(await composing('Enter')).toBe(true);
  await composing('ArrowDown');
  await composing('ArrowUp');
  // Give a navigation the chance to start, then check none did.
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
  await expect(dialog).toBeVisible();
  await expect(box).toHaveAttribute('aria-activedescendant', first ?? 'missing');

  // Once the composition ends, Enter goes.
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/topic\/A09\/$/);
});

test('the arrow keys move the active result', async ({ page }) => {
  await openHome(page);
  await openPalette(page);
  const dialog = palette(page);
  const box = dialog.getByRole('combobox');
  const options = dialog.getByRole('option');
  const idOf = (i: number) => options.nth(i).getAttribute('id');

  await expect(box).toHaveAttribute('aria-activedescendant', (await idOf(0)) ?? 'missing');
  await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(box).toHaveAttribute('aria-activedescendant', (await idOf(1)) ?? 'missing');
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');
  await page.keyboard.press('ArrowUp');
  await expect(box).toHaveAttribute('aria-activedescendant', (await idOf(0)) ?? 'missing');
  // Up from the first wraps to the last.
  await page.keyboard.press('ArrowUp');
  await expect(box).toHaveAttribute('aria-activedescendant', (await idOf((await options.count()) - 1)) ?? 'missing');

  // Nothing found: no active result, and Enter stays put.
  await box.fill('zzz');
  await expect(dialog.getByText('Nothing found')).toBeVisible();
  await expect(box).not.toHaveAttribute('aria-activedescendant');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
});

test('Escape closes it and gives focus back', async ({ page }) => {
  await openHome(page);
  const settings = mainNav(page).getByRole('link', { name: 'Settings' });
  await settings.focus();
  await openPalette(page);
  await expect(palette(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(palette(page)).toBeHidden();
  await expect(settings).toBeFocused();
});

test('"?" opens the keyboard shortcuts, but not while typing', async ({ page }) => {
  await openHome(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('?');
  const sheet = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('row', { name: /^(Ctrl K|⌘ K) Go to a page, paper or topic$/ })).toBeVisible();
  await expect(sheet.getByRole('row', { name: '/ Search topics in a paper' })).toBeVisible();
  await expect(sheet.getByRole('row', { name: '? Show these shortcuts' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  // In a text field "?" is just typed; Ctrl K still opens the palette.
  await page.goto('/course/A/');
  const search = page.getByRole('searchbox', { name: 'Search topics' });
  await search.click();
  await page.keyboard.type('?');
  await expect(search).toHaveValue('?');
  await expect(sheet).toBeHidden();
  await openPalette(page);
  await expect(palette(page)).toBeVisible();
});

test('the "/" key still focuses the catalogue search', async ({ page }) => {
  await openHome(page);
  await page.goto('/course/A/');
  const search = page.getByRole('searchbox', { name: 'Search topics' });
  await expect(search).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the sidebar "Go to…" button opens the palette', async ({ page }) => {
  test.skip(test.info().project.name !== 'laptop', 'The sidebar shows from 1024 px.');
  await openHome(page);
  const button = mainNav(page).getByRole('button', { name: 'Go to…' });
  await expect(button).toContainText(/Ctrl K|⌘ K/);
  await button.click();
  await expect(palette(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
});

test('on a phone the palette opens from Ctrl K, and its places are reachable by tapping', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone', 'The phone layout.');
  await openHome(page);
  await openPalette(page);
  await expect(palette(page)).toBeVisible();
  await page.keyboard.press('Escape');
  // Its pages are in the bottom navigation, or one tap away from Home.
  const nav = mainNav(page);
  for (const name of ['Home', 'Learn', 'Cards', 'Practice', 'Settings']) await expect(nav.getByRole('link', { name })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Your progress' })).toHaveAttribute('href', '/progress/');
  await expect(nav.getByRole('button', { name: 'Go to…' })).toHaveCount(0);
});

test('axe is clean with the palette and the shortcuts open', async ({ page }) => {
  await openHome(page);
  await openPalette(page);
  await expect(palette(page)).toBeVisible();
  await page.keyboard.type('a');
  await expect(palette(page).getByRole('option').first()).toBeVisible();
  await settled(page);
  const open = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
  expect(open.violations).toEqual([]);

  await page.keyboard.press('Escape');
  await expect(palette(page)).toBeHidden();
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  await settled(page);
  const sheet = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
  expect(sheet.violations).toEqual([]);
});

for (const { skin, theme } of COMBINATIONS) {
  test(`the palette and the shortcuts pass axe at 1280 and 320 px (${skin} ${theme})`, async ({ page }) => {
    test.skip(test.info().project.name !== 'laptop', 'The widths are set here; one project is enough.');
    await saveLook(page, skin, theme, { events: [passed('A09.L01')] });
    for (const size of [{ width: 1280, height: 800 }, { width: 320, height: 640 }]) {
      await page.setViewportSize(size);
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await openPalette(page);
      await page.keyboard.type('dep');
      await expect(palette(page).getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
      await settled(page);
      const open = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      expect(open.violations, `palette at ${size.width} px`).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(palette(page)).toBeHidden();
      await page.keyboard.press('?');
      await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
      await settled(page);
      const sheet = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      expect(sheet.violations, `shortcuts at ${size.width} px`).toEqual([]);
    }
  });
}
