import { test, expect } from '@playwright/test';

test('desktop navigation, hash routing, and offline library', async ({ page, context }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.addInitScript(()=>localStorage.setItem('elemamacc-welcome-tour-v2','complete'));
  await page.goto('http://localhost:4173/');
  await expect(page.locator('header')).toContainText('ElemamACC');

  // Verify the six actual source-defined tool cards and sector selection without clipping
  const cards = page.locator('.dashboard-experience .bento-card');
  await expect(cards).toHaveCount(6);

  // Verify direct hash navigation to CV and back button
  await page.goto('http://localhost:4173/#cv');
  await expect(page.locator('.cv-builder')).toBeVisible();
  await page.click('.container > .btn');
  await expect(page.locator('.dashboard-experience')).toBeVisible();

  // Switch language to English and verify LTR
  await page.click('#btn-toggle-lang');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  // Go offline and verify navigation remains interactive
  await page.evaluate(async()=>{await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller)await new Promise<void>(r=>navigator.serviceWorker.addEventListener('controllerchange',()=>r(),{once:true}));});
  await context.setOffline(true);
  await page.goto('http://localhost:4173/#erp');
  await expect(page.locator('.card').first()).toBeVisible();
});

test('mobile 360px layout has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addInitScript(()=>localStorage.setItem('elemamacc-welcome-tour-v2','complete'));
  await page.goto('http://localhost:4173/');
  await expect(page.locator('.bottom-navigation')).toBeVisible();

  const hasOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(hasOverflow).toBe(false);
});