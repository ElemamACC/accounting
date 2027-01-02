import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const BASE = 'http://localhost:4173';
const ROUTES = [
  'dashboard', 'reference', 'archive', 'erp', 'packages', 'about',
  'managerial', 'analysis', 'feasibility', 'assets', 'toolbox',
  'treasury', 'trade', 'audit', 'readiness', 'library', 'practice',
  'sectors', 'cv'
];

const report = [];
const log = (line) => { console.log(line); report.push(line); };

log('# تقرير الفحص الآلي الموثق لأيقونات ومسارات منصة ElemamACC v2.0.0');
log(`تاريخ الفحص: ${new Date().toISOString()}\n`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const consoleErrors = [];
page.on('pageerror', (err) => consoleErrors.push(err.message));

await page.addInitScript(() => localStorage.setItem('elemamacc-welcome-tour-v2', 'complete'));
await page.goto(BASE, { waitUntil: 'networkidle' });

// 1. فحص أيقونات الشريط العلوي
log('## 1. فحص أيقونات الشريط العلوي (Topbar)');
const topButtons = page.locator('.app-header .topbar-control');
const topCount = await topButtons.count();
log(`- عدد أزرار التحكم في الشريط العلوي: ${topCount} (المتوقع: 3)`);
for (let i = 0; i < topCount; i++) {
  const btn = topButtons.nth(i);
  const label = await btn.getAttribute('aria-label');
  const box = await btn.boundingBox();
  const visible = await btn.isVisible();
  log(`  - زر ${i + 1} [${label}]: ظاهر=${visible}, العرض=${Math.round(box?.width ?? 0)}px, الارتفاع=${Math.round(box?.height ?? 0)}px`);
}

// 2. فحص البطاقات الـ 10 وأيقوناتها وأزرارها في الشاشة الرئيسية
log('\n## 2. فحص بطاقات Bento-Grid الـ 10 في الشاشة الرئيسية (1366x768)');
const cards = page.locator('.dashboard-experience .bento-card');
const cardCount = await cards.count();
log(`- إجمالي البطاقات المعروضة: ${cardCount} (المتوقع: 10)`);

for (let i = 0; i < cardCount; i++) {
  const card = cards.nth(i);
  const title = await card.locator('h3').textContent();
  const svgBox = await card.locator('svg').first().boundingBox();
  const btn = card.locator('button');
  const btnBox = await btn.boundingBox();
  const clipped = (btnBox?.width ?? 0) < 80;
  log(`  - [${i + 1}] ${title?.trim()}: أيقونة=${Math.round(svgBox?.width ?? 0)}x${Math.round(svgBox?.height ?? 0)}px | عرض الزر=${Math.round(btnBox?.width ?? 0)}px | مقصوص=${clipped ? 'نعم ❌' : 'لا ✅'}`);
}

// 3. اختبار النقر الفعلي على كل بطاقة من البطاقات الـ 10
log('\n## 3. اختبار التفاعل والنقر الفعلي على جميع البطاقات الـ 10');
for (let i = 0; i < cardCount; i++) {
  await page.addInitScript(() => localStorage.setItem('elemamacc-welcome-tour-v2', 'complete'));
await page.goto(BASE, { waitUntil: 'networkidle' });
  const card = page.locator('.dashboard-experience .bento-card').nth(i);
  const title = (await card.locator('h3').textContent())?.trim();
  await card.locator('button').click();
  await page.waitForTimeout(350);
  const currentHash = await page.evaluate(() => window.location.hash || '#dashboard');
  const hasContent = (await page.locator('#app').textContent())?.trim().length > 40;
  log(`  - النقر على "${title}" -> المسار: ${currentHash} | المحتوى محمّل: ${hasContent ? 'نعم ✅' : 'لا ❌'}`);
}

// 4. فحص جميع المسارات الـ 19 مباشرة
log('\n## 4. فحص جميع مسارات المنصة الـ 19 عبر الرابط المباشر (Hash Routing)');
for (const route of ROUTES) {
  await page.goto(`${BASE}/#${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const actualHash = await page.evaluate(() => window.location.hash);
  const cardsVisible = await page.locator('.card, .cv-builder').count();
  log(`  - المسار #${route}: مطابق=${actualHash === '#' + route ? '✅' : '❌ (' + actualHash + ')'} | عناصر الواجهة=${cardsVisible}`);
}

// 5. فحص الجوال 360x740 وأيقونات الشريط السفلي
log('\n## 5. فحص تجاوب الجوال (360x740) وأيقونات الشريط السفلي');
await page.setViewportSize({ width: 360, height: 740 });
await page.addInitScript(() => localStorage.setItem('elemamacc-welcome-tour-v2', 'complete'));
await page.goto(BASE, { waitUntil: 'networkidle' });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
const navTabs = page.locator('.bottom-navigation-tab');
const navCount = await navTabs.count();
log(`- التمرير الأفقي عند 360px: ${overflow ? 'يوجد تمرير أفقي ❌' : 'لا يوجد تمرير أفقي ✅'}`);
log(`- عدد أيقونات الشريط السفلي: ${navCount} (المتوقع: 4)`);
for (let i = 0; i < navCount; i++) {
  const tab = navTabs.nth(i);
  const label = await tab.getAttribute('aria-label');
  const box = await tab.boundingBox();
  log(`  - تبويب ${i + 1} [${label}]: العرض=${Math.round(box?.width ?? 0)}px, الارتفاع=${Math.round(box?.height ?? 0)}px`);
}

log(`\n## 6. أخطاء وحدة التحكم (Runtime Errors): ${consoleErrors.length}`);
for (const err of consoleErrors) log(`  - ❌ ${err}`);

await browser.close();
writeFileSync('audit-output/icons-and-routes-report.md', report.join('\n'), 'utf8');