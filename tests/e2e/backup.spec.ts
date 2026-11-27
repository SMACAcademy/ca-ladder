import { readFileSync } from 'node:fs';
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test';
import { failNextWrite, greeting, passed, seedLearner } from './helpers';

/** A new browser context with this project's viewport and device, and so empty storage. */
async function freshContext(browser: Browser, testInfo: TestInfo) {
  const { baseURL, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = testInfo.project.use;
  return browser.newContext({
    ...(baseURL ? { baseURL } : {}),
    ...(viewport ? { viewport } : {}),
    ...(userAgent ? { userAgent } : {}),
    ...(deviceScaleFactor ? { deviceScaleFactor } : {}),
    ...(isMobile ? { isMobile } : {}),
    ...(hasTouch ? { hasTouch } : {}),
  });
}

/** Presses Export backup and returns the saved file's path. */
async function exportTo(page: Page, testInfo: TestInfo): Promise<string> {
  await page.goto('/settings/');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^foundation-ladder-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const path = testInfo.outputPath(file.suggestedFilename());
  await file.saveAs(path);
  await expect(page.getByText('Backup file ready. Keep it somewhere safe.')).toBeVisible();
  return path;
}

const SEEDED = { events: [passed('A09.L01'), passed('A09.L02')] };

test('export then restore on fresh profile restores stars', async ({ page, browser }, testInfo) => {
  await seedLearner(page, SEEDED);
  await page.goto('/course/A/');
  await expect(page.getByText('2 of 11 levels passed')).toBeVisible();
  const path = await exportTo(page, testInfo);

  const fresh = await freshContext(browser, testInfo);
  try {
    const other = await fresh.newPage();
    await other.goto('/settings/');
    await expect(other.getByText('No learner is chosen on this device yet.')).toBeVisible();
    await other.getByLabel('Backup file').setInputFiles(path);

    const sheet = other.getByRole('dialog', { name: 'Restore this backup?' });
    await expect(sheet.getByText('Asha', { exact: true })).toBeVisible();
    await sheet.getByRole('button', { name: 'Merge with this device' }).click();
    await sheet.getByRole('button', { name: 'Yes, merge' }).click();
    await expect(other.getByText('Backup merged: 1 learner and')).toBeVisible();
    await expect(sheet).toBeHidden();

    // The learner is chosen again and the stars are back.
    await other.goto('/course/A/');
    await expect(other.getByText('2 of 11 levels passed')).toBeVisible();
    await other.goto('/');
    await expect(other.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  } finally {
    await fresh.close();
  }
});

test('restore preview shows learner and event count', async ({ page }, testInfo) => {
  await seedLearner(page, SEEDED);
  const path = await exportTo(page, testInfo);
  const backup = JSON.parse(readFileSync(path, 'utf8')) as { events: unknown[] };
  expect(backup.events.length).toBeGreaterThanOrEqual(2);

  await page.getByLabel('Backup file').setInputFiles(path);
  const sheet = page.getByRole('dialog', { name: 'Restore this backup?' });
  await expect(sheet.getByRole('heading', { level: 3, name: '1 learner in this backup' })).toBeVisible();
  const row = sheet.getByRole('listitem');
  await expect(row).toContainText('Asha');
  await expect(row).toContainText(`Accounting · ${backup.events.length} records`);

  // Cancelling changes nothing and closes the sheet.
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet).toBeHidden();
  await page.goto('/learners/');
  await expect(page.getByRole('button', { name: /^Delete / })).toHaveCount(1);
});

test('invalid file is rejected', async ({ page }) => {
  await seedLearner(page, SEEDED);
  await page.goto('/settings/');
  const input = page.getByLabel('Backup file');
  const alert = page.getByRole('alert').filter({ hasText: 'Nothing was changed.' });

  await input.setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('this is not json') });
  await expect(alert).toContainText('could not be read as JSON. Nothing was changed.');

  await input.setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":"world"}') });
  await expect(alert).toContainText('This backup cannot be restored.');
  await expect(alert).toContainText('Nothing was changed.');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Still the same learner with the same stars.
  await page.goto('/learners/');
  await expect(page.getByRole('button', { name: /^Delete / })).toHaveCount(1);
  await page.goto('/course/A/');
  await expect(page.getByText('2 of 11 levels passed')).toBeVisible();
});

test('restore that fails while writing says nothing was changed and changes nothing', async ({ page }, testInfo) => {
  await seedLearner(page, SEEDED);
  const path = await exportTo(page, testInfo);

  // A second learner with different progress, so a restore that replaced the device would be visible.
  await seedLearner(page, { nickname: 'Ravi', events: [passed('A09.L01')] });
  await page.goto('/settings/');
  await failNextWrite(page);
  await page.getByLabel('Backup file').setInputFiles(path);

  const sheet = page.getByRole('dialog', { name: 'Restore this backup?' });
  await sheet.getByRole('button', { name: 'Replace this device' }).click();
  await sheet.getByRole('button', { name: 'Yes, replace' }).click();

  await expect(page.getByText('The backup could not be restored. Nothing was changed.', { exact: true })).toBeVisible();
  await expect(sheet).toBeHidden();

  // Both learners are still here and Ravi is still the one learning, with one star.
  await page.goto('/learners/');
  await expect(page.getByRole('button', { name: 'Delete Asha' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete Ravi' })).toBeVisible();
  await page.goto('/course/A/');
  await expect(page.getByText('1 of 11 levels passed')).toBeVisible();
});
