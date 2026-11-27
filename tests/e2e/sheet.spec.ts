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

for (const width of [320, 1280]) {
  test(`the topic page links to the cheat sheets that cover it, and each PDF is served (${width} px)`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 800 });
    await seedLearner(page, { courseId: 'A' });
    await page.goto('/topic/A09/');
    const card = page.getByRole('region', { name: 'Cheat sheet' });
    await expect(card).toBeVisible();
    const sheets = card.getByRole('link', { name: /^Sheet \d+ of 8: / });
    await expect(sheets).toHaveCount(2);
    await expect(sheets.nth(0)).toHaveText(/^Sheet 3 of 8: Rectification of errors, bank reconciliation, inventories, depreciation \(PDF\)$/);
    await expect(sheets.nth(1)).toHaveText(/^Sheet 4 of 8: Bills of exchange; final accounts and adjustments; Module 1 traps \(PDF\)$/);
    const whole = card.getByRole('link', { name: 'The whole Accounting cheat sheet, 8 sheets (PDF)' });
    const links = [sheets.nth(0), sheets.nth(1), whole];
    const hrefs = await Promise.all(links.map((l) => l.getAttribute('href')));
    expect(hrefs).toEqual([
      '/cheat-sheets/accounting/accounting-cheat-sheet-3-of-8.pdf',
      '/cheat-sheets/accounting/accounting-cheat-sheet-4-of-8.pdf',
      '/cheat-sheets/accounting/accounting-cheat-sheet.pdf',
    ]);
    for (const link of links) await expect(link).toHaveAttribute('target', '_blank');
    for (const href of hrefs) {
      const response = await request.get(href!);
      expect(response.status(), href!).toBe(200);
      expect(response.headers()['content-type'], href!).toMatch(/^application\/pdf/);
      expect((await response.body()).subarray(0, 5).toString('latin1')).toBe('%PDF-');
    }
    // Each link is a full touch target, and its long name wraps instead of widening the page.
    for (const link of links) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expectNoHorizontalScroll(page);
    const results = await new AxeBuilder({ page }).include('main').analyze();
    expect(results.violations).toEqual([]);
  });
}
