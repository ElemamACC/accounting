import {test,expect} from '@playwright/test';
test('persistent shell and mutual exam exclusion in two tabs',async({page,context})=>{
 await context.addInitScript(()=>localStorage.setItem('elemamacc-welcome-tour-v2','complete'));
 await page.goto('/');
 await expect(page.locator('.active-course-panel')).toBeVisible();
 await page.locator('header').evaluate(el=>el.setAttribute('data-persistent-test','yes'));
 const other=await context.newPage();await other.goto('/');
 await expect(other.locator('.active-course-panel')).toBeVisible();
 await page.locator('.active-course-panel button').last().click();
 await expect(page.locator('.active-course-panel')).toHaveCount(0);
 await expect(page.locator('header')).toHaveAttribute('data-persistent-test','yes');
 await expect(other.getByRole('button',{name:'استئناف الاختبار المفتوح'})).toBeVisible();
 await other.getByRole('button',{name:'استئناف الاختبار المفتوح'}).click();
 await expect(other.getByRole('button',{name:'استئناف الاختبار المفتوح'})).toBeVisible();
 await other.evaluate(()=>location.hash='#reference');
 await expect(other).toHaveURL(/#dashboard$/);
});
