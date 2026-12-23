import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, seedLearner } from './helpers';

const PAGES = [
  { path: '/path/', heading: 'Your path to becoming a chartered accountant' },
  { path: '/path/plan/', heading: 'What to study first, and how' },
  { path: '/path/compare/', heading: 'One idea, three levels' },
  { path: '/path/links/', heading: 'Official links for CA students' },
];

test('the course pages open without a learner, fit the screen and have no accessibility problems', async ({ page }) => {
  for (const { path, heading } of PAGES) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expectNoHorizontalScroll(page);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  }
});

test('a sheet leads from one level to the next, and the topic leads back', async ({ page }) => {
  await seedLearner(page);
  await page.goto('/path/compare/');
  const sheet = page.getByRole('article', { name: 'Fixed assets: from one depreciation rate to parts, revaluation and sale' });
  await expect(sheet.getByText('Think differently:')).toBeVisible();
  await sheet.getByRole('link', { name: 'Depreciation and amortisation' }).click();
  await expect(page).toHaveURL(/\/topic\/A09\/$/);
  await expect(page.getByRole('main').getByRole('region', { name: /^Fixed assets: from one depreciation rate/ }).getByRole('link', { name: 'Open the whole sheet' })).toHaveAttribute('href', '/path/compare/#property-plant-equipment');
});

test('choosing another exam shows its papers', async ({ page }) => {
  await seedLearner(page);
  await page.goto('/');
  const papers = page.getByRole('main').getByRole('region', { name: 'Your papers' });
  // The choice is saved before it shows, so click and wait rather than check().
  await papers.getByText('Final', { exact: true }).click();
  await expect(papers.getByRole('radio', { name: 'Final' })).toBeChecked();
  await expect(papers.getByText('Integrated Business Solutions').first()).toBeVisible();
  await papers.getByText('Foundation', { exact: true }).click();
  await expect(papers.getByRole('radio', { name: 'Foundation' })).toBeChecked();
  await expect(papers.getByText('Business Economics').first()).toBeVisible();
});
