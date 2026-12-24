import { test, expect } from '@playwright/test';

test('works offline and switches language cleanly', async ({ page, context }) => {
  await page.goto('http://localhost:4173/');
  await expect(page.locator('header')).toContainText('ElemamACC');

  // Switch language to English and verify LTR
  await page.click('#btn-toggle-lang');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  // Go offline and verify UI remains interactive
  await context.setOffline(true);
  await page.click('[data-tab="learn"]');
  await expect(page.locator('table')).toBeVisible();
});
