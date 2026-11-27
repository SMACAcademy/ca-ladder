import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, seedLearner } from './helpers';

test('quick sheet opens from the topic page and prints without navigation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/topic/Q05/');
  await page.getByRole('link', { name: 'Open the quick sheet' }).click();
  await expect(page).toHaveURL(/\/topic\/Q05\/sheet\/$/);

  await expect(page.getByRole('heading', { level: 1, name: /^Quick sheet: / })).toBeVisible();
  const sections = page.getByRole('heading', { level: 2 });
  await expect(sections.first()).toBeVisible();
  await expect(page.getByText('Watch out:').first()).toBeVisible();
  // The glossary comes last.
  const headings = await sections.allTextContents();
  expect(headings).toContain('Glossary');
  expect(headings.at(-1)).toBe('Glossary');
  await expectNoHorizontalScroll(page);

  // The Print button asks the browser to print and does not navigate.
  await page.evaluate(() => {
    (window as unknown as { __printed: number }).__printed = 0;
    window.print = () => {
      (window as unknown as { __printed: number }).__printed += 1;
    };
  });
  await page.getByRole('button', { name: 'Print' }).click();
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
  await expect(page).toHaveURL(/\/topic\/Q05\/sheet\/$/);

  // In print, the app chrome and the buttons are hidden and the text is black on white; at laptop width
  // that chrome is the sidebar and the top bar.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole('banner')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(page.locator('nav[aria-label="Main"]:visible')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Print' })).toBeHidden();
  await expect(page.getByRole('link', { name: /^Back to / })).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).color])).toEqual([
    'rgb(255, 255, 255)',
    'rgb(0, 0, 0)',
  ]);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`quick sheet has no accessibility violations (${scheme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ colorScheme: scheme });
    await seedLearner(page, { courseId: 'L' });
    await page.goto('/topic/L02/sheet/');
    await expect(page.getByRole('heading', { level: 1, name: /^Quick sheet: / })).toBeVisible();
    await expect(page.getByText('Watch out:').first()).toBeVisible();
    await expectNoHorizontalScroll(page);
    const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
    expect(results.violations).toEqual([]);
  });
}
