import { expect, test } from '@playwright/test';
import { createLearner, greeting, passed, seedLearner } from './helpers';

test('switching learners switches progress', async ({ page }) => {
  await seedLearner(page, { events: [passed('A09.L01'), passed('A09.L02')] });
  await page.goto('/learners/');
  await page.getByRole('button', { name: 'Add a learner' }).click();
  await createLearner(page, 'Ravi');
  const accounting = page.getByRole('region', { name: 'Your papers' }).getByRole('button', { name: /^Accounting/ });
  await expect(accounting).toContainText('0 of 24 topics started');

  await page.goto('/learners/');
  await page.getByRole('button', { name: 'Switch to Asha' }).click();
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  await expect(accounting).toContainText('1 of 24 topics started');

  // The choice is remembered.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
});

test('delete learner requires typing nickname', async ({ page }) => {
  await seedLearner(page, { events: [passed('A09.L01')] });
  await page.goto('/learners/');
  await page.getByRole('button', { name: 'Add a learner' }).click();
  await createLearner(page, 'Ravi');

  await page.goto('/learners/');
  await page.getByRole('button', { name: 'Delete Asha' }).click();
  const sheet = page.getByRole('dialog', { name: 'Delete Asha?' });
  const confirm = sheet.getByRole('button', { name: 'Delete learner' });
  const typed = sheet.getByLabel('Type Asha to confirm');
  await expect(confirm).toBeDisabled();

  await typed.fill('Ash');
  await expect(confirm).toBeDisabled();
  await typed.fill('Ravi');
  await expect(confirm).toBeDisabled();
  await typed.fill('Asha');
  await expect(confirm).toBeEnabled();
  await confirm.click();

  await expect(page.getByText('Asha was deleted from this device.')).toBeVisible();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'Delete Asha' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Delete Ravi' })).toBeVisible();
});
